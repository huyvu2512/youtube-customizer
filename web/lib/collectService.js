// ==========================================================================
// SERVER-SIDE TELEMETRY COLLECTION, STREAKS & 7-DAY / MONTHLY COMPACTION
// ==========================================================================
import {
    getVietnamDateMeta,
    getVietnamTimeStr,
    diffDaysYmd,
    addDaysYmd,
    monthIdToParts,
    resolveEnvFirebaseConfig,
    toFirestoreFields,
    getDocFullName,
    fetchDoc,
    queryDocs,
    commitWrites
} from './db.js';
import {
    cleanNullableString,
    sanitizeDisplayName,
    sanitizeUsername,
    sanitizeAvatarUrl,
    sanitizeLinkedGuestId,
    sanitizeConfigMap,
    extractUserData,
    buildNestedUserPayload
} from './userHelper.js';

const USER_ID_RE = /^(yt_[a-f0-9]{12,32}|guest_[a-zA-Z0-9_-]{8,48})$/;
const VALID_EVENTS = new Set(['session_start', 'toggle_on', 'toggle_off', 'action']);
const VALID_FEATURE_KEYS = new Set([
    'youtube_session',
    'columns',
    'hideShorts',
    'hidePlayables',
    'hideMembersOnly',
    'hideMixes',
    'hideExploreTopics',
    'hideCommunity',
    'hideEndscreen',
    'hideWatermark',
    'unlockLiveDvr',
    'chatOverlay',
    'chatOverlayHideOnRewind',
    'autoDismissPromos',
    'autoLiveSync',
    'hideShopping',
    'premiumLogo',
    'cleanSearch',
    'keyboardControls',
    'hideNativeLiveChat',
    'hideChatEmojis',
    'blockAv1',
    'chatMemoryGc',
    'audioOnlyMode',
    'preventAutoPause',
    'disableChapters',
    'sponsorBlock',
    'cpuTamer',
    'preferredQuality',
    'lockElapsedTime',
    'ambientLighting',
    'subtitleTargetLang',
    'subtitleDisplayMode',
    'subtitle_translate_full',
    'subtitleUpload',
    'aiProvider',
    'language',
    'autoUpdate'
]);

let lastTelemetryWriteMs = 0;

export function getLastTelemetryWriteMs() {
    return lastTelemetryWriteMs;
}

export function computeNextStreak(prev, todayYmd) {
    const prevDate = prev?.lastActiveDate ?? prev?.last_active_date ?? null;
    const prevCurRaw = prev?.current ?? prev?.currentStreak ?? prev?.current_streak ?? 1;
    const prevBestRaw = prev?.best ?? prev?.bestStreak ?? prev?.best_streak ?? 1;

    if (!prev || !prevDate) {
        return {
            currentStreak: 1,
            bestStreak: Math.max(1, Number(prevBestRaw) || 1),
            lastActiveDate: todayYmd
        };
    }

    const diff = diffDaysYmd(prevDate, todayYmd);
    const prevCurrent = Math.max(1, Number(prevCurRaw) || 1);
    const prevBest = Math.max(prevCurrent, Number(prevBestRaw) || 1);

    if (diff === null || diff >= 2) {
        return { currentStreak: 1, bestStreak: prevBest, lastActiveDate: todayYmd };
    }
    if (diff <= 0) {
        return {
            currentStreak: prevCurrent,
            bestStreak: prevBest,
            lastActiveDate: diff < 0 ? prevDate : todayYmd
        };
    }
    const nextCurrent = Math.min(3650, prevCurrent + 1);
    return {
        currentStreak: nextCurrent,
        bestStreak: Math.max(prevBest, nextCurrent),
        lastActiveDate: todayYmd
    };
}

function createLogDocId(logDate, uid, eventType = 'action', featureKey = 'item') {
    const cleanDate = String(logDate || '').replace(/[^0-9]/g, '').slice(0, 8) || '00000000';
    const shortUid = String(uid || 'guest').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    const shortFeat = String(featureKey || 'item').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'item';
    if (eventType === 'session_start') return `s_${cleanDate}_${shortUid}`;
    if (eventType === 'toggle_on' || eventType === 'toggle_off') return `t_${cleanDate}_${shortUid}_${shortFeat}`;
    return `a_${cleanDate}_${shortUid}_${shortFeat}`;
}

async function upsertTrafficDaily(cfg, todayParts, { isNewDauToday, isGuest, sessionDelta = 1, eventDelta = 1 }, fetchImpl = fetch) {
    const existing = await fetchDoc(cfg, 'traffic_daily', todayParts.day, fetchImpl);
    const docName = getDocFullName(cfg, 'traffic_daily', todayParts.day);

    if (!existing) {
        const activeDelta = isNewDauToday ? 1 : 0;
        const res = await commitWrites(cfg, [{
            currentDocument: { exists: false },
            update: {
                name: docName,
                fields: toFirestoreFields({
                    day: todayParts.day,
                    month: todayParts.month,
                    year: todayParts.year,
                    monthIndex: todayParts.monthIndex,
                    activeUsers: activeDelta,
                    guestUsers: isNewDauToday && isGuest ? 1 : 0,
                    loggedUsers: isNewDauToday && !isGuest ? 1 : 0,
                    sessions: sessionDelta,
                    eventsCount: eventDelta
                })
            },
            updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
        }], fetchImpl);
        if (res && !res.error) {
            return { res, todayActiveUsers: activeDelta };
        }
    }

    const currentExisting = existing || await fetchDoc(cfg, 'traffic_daily', todayParts.day, fetchImpl) || {};
    const prevActive = Number(currentExisting.activeUsers ?? currentExisting.active_users) || 0;
    const prevGuests = Number(currentExisting.guestUsers ?? currentExisting.guest_users) || 0;
    const prevLogged = Number(currentExisting.loggedUsers ?? currentExisting.logged_users) || 0;
    const shouldCountDau = Boolean(isNewDauToday || prevActive === 0);

    const transforms = [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }];
    if (shouldCountDau) {
        transforms.push({ fieldPath: 'activeUsers', increment: { integerValue: '1' } });
        if ((prevGuests + prevLogged) === 0 || isNewDauToday) {
            transforms.push({ fieldPath: isGuest ? 'guestUsers' : 'loggedUsers', increment: { integerValue: '1' } });
        }
    }
    if (sessionDelta > 0) transforms.push({ fieldPath: 'sessions', increment: { integerValue: String(sessionDelta) } });
    if (eventDelta > 0) transforms.push({ fieldPath: 'eventsCount', increment: { integerValue: String(eventDelta) } });

    const res = await commitWrites(cfg, [{
        currentDocument: { exists: true },
        update: { name: docName, fields: {} },
        updateMask: { fieldPaths: [] },
        updateTransforms: transforms
    }], fetchImpl);

    return {
        res,
        todayActiveUsers: prevActive + (shouldCountDau ? 1 : 0)
    };
}

async function upsertTrafficMonthlyLive(cfg, todayParts, { isNewMauThisMonth, isGuest, todayActiveUsers = 1, sessionDelta = 1, eventDelta = 1 }, fetchImpl = fetch) {
    const existing = await fetchDoc(cfg, 'traffic_monthly', todayParts.month, fetchImpl);
    const docName = getDocFullName(cfg, 'traffic_monthly', todayParts.month);
    if (existing?.finalized === true) return { ok: true, finalized: true };

    const dailyRows = await queryDocs(cfg, {
        from: [{ collectionId: 'traffic_daily' }],
        where: {
            fieldFilter: {
                field: { fieldPath: 'month' },
                op: 'EQUAL',
                value: { stringValue: todayParts.month }
            }
        },
        limit: 35
    }, fetchImpl);

    const dailyByDay = new Map();
    for (const r of dailyRows || []) {
        const dayKey = String(r.day || r._id || '').trim();
        if (!dayKey) continue;
        const dauVal = Number(r.activeUsers ?? r.active_users) || 0;
        dailyByDay.set(dayKey, Math.max(dailyByDay.get(dayKey) || 0, dauVal));
    }
    dailyByDay.set(todayParts.day, Math.max(dailyByDay.get(todayParts.day) || 0, Number(todayActiveUsers) || 1));

    let sumDau = 0;
    let maxDau = 0;
    for (const dau of dailyByDay.values()) {
        sumDau += dau;
        if (dau > maxDau) maxDau = dau;
    }
    const dayCount = Math.min(31, Math.max(1, dailyByDay.size));
    const computedAvgDau = Math.max(1, Math.round(sumDau / dayCount));

    if (!existing) {
        const initialPeak = Math.max(1, maxDau);
        const res = await commitWrites(cfg, [{
            currentDocument: { exists: false },
            update: {
                name: docName,
                fields: toFirestoreFields({
                    month: todayParts.month,
                    year: todayParts.year,
                    mau: initialPeak,
                    avgDau: Math.min(initialPeak, computedAvgDau),
                    peakDau: initialPeak,
                    guestUsers: isGuest ? 1 : 0,
                    loggedUsers: isGuest ? 0 : 1,
                    totalSessions: sessionDelta,
                    totalEvents: eventDelta,
                    daysRecorded: dayCount,
                    finalized: false
                })
            },
            updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
        }], fetchImpl);
        if (res && !res.error) return res;
    }

    const currentExisting = existing || await fetchDoc(cfg, 'traffic_monthly', todayParts.month, fetchImpl) || {};
    if (currentExisting.finalized === true) return { ok: true, finalized: true };

    const prevMau = Number(currentExisting.mau) || 0;
    const prevPeak = Number(currentExisting.peakDau ?? currentExisting.peak_dau) || 0;
    const prevDays = Number(currentExisting.daysRecorded ?? currentExisting.days_recorded) || 0;
    const prevGuests = Number(currentExisting.guestUsers ?? currentExisting.guest_users) || 0;
    const prevLogged = Number(currentExisting.loggedUsers ?? currentExisting.logged_users) || 0;

    const nextPeakDau = Math.max(prevPeak, maxDau, 1);
    const nextDaysRecorded = Math.min(31, Math.max(prevDays, dayCount, 1));
    const nextAvgDau = Math.min(nextPeakDau, computedAvgDau);
    const shouldCountMau = Boolean(isNewMauThisMonth || prevMau === 0);

    const transforms = [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }];
    if (shouldCountMau) {
        const mauDelta = Math.max(1, nextPeakDau - prevMau);
        transforms.push({ fieldPath: 'mau', increment: { integerValue: String(mauDelta) } });
        if ((prevGuests + prevLogged) === 0 || isNewMauThisMonth) {
            transforms.push({ fieldPath: isGuest ? 'guestUsers' : 'loggedUsers', increment: { integerValue: '1' } });
        }
    } else if (prevMau < nextPeakDau) {
        transforms.push({ fieldPath: 'mau', increment: { integerValue: String(nextPeakDau - prevMau) } });
    }
    if (sessionDelta > 0) transforms.push({ fieldPath: 'totalSessions', increment: { integerValue: String(sessionDelta) } });
    if (eventDelta > 0) transforms.push({ fieldPath: 'totalEvents', increment: { integerValue: String(eventDelta) } });

    return commitWrites(cfg, [{
        currentDocument: { exists: true },
        update: {
            name: docName,
            fields: toFirestoreFields({
                peakDau: nextPeakDau,
                avgDau: nextAvgDau,
                daysRecorded: nextDaysRecorded
            })
        },
        updateMask: { fieldPaths: ['peakDau', 'avgDau', 'daysRecorded'] },
        updateTransforms: transforms
    }], fetchImpl);
}

export async function runCompactionIfNeeded(cfgInput = null, nowMs = Date.now(), fetchImpl = fetch) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const todayParts = getVietnamDateMeta(nowMs);
    let meta = await fetchDoc(cfg, 'stats', 'compaction_meta', fetchImpl);

    const lastCleanup = meta?.lastLogCleanupDate ?? meta?.last_log_cleanup_date ?? null;
    const lastRolled = meta?.lastRolledMonth ?? meta?.last_rolled_month ?? todayParts.month;

    if (meta && lastCleanup === todayParts.day && lastRolled === todayParts.month) {
        return { skipped: true, deletedLogs: 0, rolledMonths: 0, deletedDailyDocs: 0 };
    }

    if (!meta) {
        meta = { lastLogCleanupDate: null, lastRolledMonth: todayParts.month };
        await commitWrites(cfg, [{
            currentDocument: { exists: false },
            update: {
                name: getDocFullName(cfg, 'stats', 'compaction_meta'),
                fields: toFirestoreFields(meta)
            },
            updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
        }], fetchImpl);
    }

    let deletedLogs = 0;
    let rolledMonths = 0;
    let deletedDailyDocs = 0;

    if (!lastCleanup || lastCleanup < todayParts.day) {
        const cutoffYmd = addDaysYmd(todayParts.day, -6);
        const staleLogs = await queryDocs(cfg, {
            from: [{ collectionId: 'feature_logs' }],
            where: {
                fieldFilter: {
                    field: { fieldPath: 'logDate' },
                    op: 'LESS_THAN',
                    value: { stringValue: cutoffYmd }
                }
            },
            orderBy: [{ field: { fieldPath: 'logDate' }, direction: 'ASCENDING' }],
            limit: 200
        }, fetchImpl);

        if (staleLogs.length > 0) {
            const delRes = await commitWrites(
                cfg,
                staleLogs.map(doc => ({ delete: getDocFullName(cfg, 'feature_logs', doc._id) })),
                fetchImpl
            );
            if (delRes && !delRes.error) deletedLogs = staleLogs.length;
        }
    }

    if (!lastRolled || lastRolled < todayParts.month) {
        const oldDailyDocs = await queryDocs(cfg, {
            from: [{ collectionId: 'traffic_daily' }],
            where: {
                fieldFilter: {
                    field: { fieldPath: 'monthIndex' },
                    op: 'LESS_THAN',
                    value: { integerValue: String(todayParts.monthIndex) }
                }
            },
            orderBy: [{ field: { fieldPath: 'monthIndex' }, direction: 'ASCENDING' }],
            limit: 65
        }, fetchImpl);

        if (oldDailyDocs.length > 0) {
            const grouped = new Map();
            for (const d of oldDailyDocs) {
                if (!d.month) continue;
                if (!grouped.has(d.month)) grouped.set(d.month, []);
                grouped.get(d.month).push(d);
            }

            const writes = [];
            for (const [monthKey, rows] of grouped.entries()) {
                const { year } = monthIdToParts(monthKey);
                const existingMonthly = await fetchDoc(cfg, 'traffic_monthly', monthKey, fetchImpl);

                let sumDau = 0;
                let peakDau = 0;
                let sumGuests = 0;
                let sumLogged = 0;
                let sumSessions = 0;
                let sumEvents = 0;

                for (const r of rows) {
                    const dau = Number(r.activeUsers ?? r.active_users) || 0;
                    sumDau += dau;
                    if (dau > peakDau) peakDau = dau;
                    sumGuests += Number(r.guestUsers ?? r.guest_users) || 0;
                    sumLogged += Number(r.loggedUsers ?? r.logged_users) || 0;
                    sumSessions += Number(r.sessions) || 0;
                    sumEvents += Number(r.eventsCount ?? r.events_count) || 0;
                }

                const prevDays = Number(existingMonthly?.daysRecorded ?? existingMonthly?.days_recorded) || 0;
                const prevPeak = Number(existingMonthly?.peakDau ?? existingMonthly?.peak_dau) || 0;
                const prevMau = Number(existingMonthly?.mau) || 0;
                const daysRecorded = Math.min(31, Math.max(prevDays, rows.length));
                const nextPeakDau = Math.max(prevPeak, peakDau);
                const avgDau = Math.min(nextPeakDau, rows.length > 0 ? Math.round(sumDau / rows.length) : 0);
                const mau = Math.max(prevMau, nextPeakDau);

                if (existingMonthly?.finalized !== true) {
                    writes.push({
                        currentDocument: existingMonthly ? { exists: true } : { exists: false },
                        update: {
                            name: getDocFullName(cfg, 'traffic_monthly', monthKey),
                            fields: toFirestoreFields({
                                month: monthKey,
                                year: Number(existingMonthly?.year) || year,
                                mau,
                                avgDau,
                                peakDau: nextPeakDau,
                                guestUsers: Math.max(Number(existingMonthly?.guestUsers ?? existingMonthly?.guest_users) || 0, sumGuests),
                                loggedUsers: Math.max(Number(existingMonthly?.loggedUsers ?? existingMonthly?.logged_users) || 0, sumLogged),
                                totalSessions: Math.max(Number(existingMonthly?.totalSessions ?? existingMonthly?.total_sessions) || 0, sumSessions),
                                totalEvents: Math.max(Number(existingMonthly?.totalEvents ?? existingMonthly?.total_events) || 0, sumEvents),
                                daysRecorded,
                                finalized: true
                            })
                        },
                        updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
                    });
                }

                for (const r of rows) {
                    writes.push({ delete: getDocFullName(cfg, 'traffic_daily', r._id) });
                }
                rolledMonths++;
                deletedDailyDocs += rows.length;
            }

            if (writes.length > 0) await commitWrites(cfg, writes, fetchImpl);
        }
    }

    await commitWrites(cfg, [{
        update: {
            name: getDocFullName(cfg, 'stats', 'compaction_meta'),
            fields: toFirestoreFields({
                lastLogCleanupDate: todayParts.day,
                lastRolledMonth: todayParts.month
            })
        },
        updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
    }], fetchImpl);

    return { skipped: false, deletedLogs, rolledMonths, deletedDailyDocs };
}

export async function collectTelemetryPayload(payload, cfgInput = null, { nowMs = Date.now(), fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const user = payload?.user || {};
    const uid = String(user.uid || user.user_id || '').trim();
    if (!USER_ID_RE.test(uid)) {
        return { ok: false, status: 400, error: 'Invalid user_id' };
    }

    const type = String(payload?.type || 'events_batch');
    const todayParts = getVietnamDateMeta(nowMs);
    const nowIso = new Date(nowMs).toISOString();
    const vnTimeStr = getVietnamTimeStr(nowMs);
    const appVersion = cleanNullableString(user.appVersion ?? user.app_version, 24);

    if (type === 'session_start') {
        const remoteRaw = await fetchDoc(cfg, 'users', uid, fetchImpl);
        const remoteUser = remoteRaw ? extractUserData(remoteRaw, uid) : null;
        const prevBase = remoteUser || payload?.local_streak || null;
        const nextStreak = computeNextStreak(prevBase, todayParts.day);
        const totalSessions = Math.max(1, (Number(remoteUser?.totalSessions) || Number(payload?.local_streak?.total_sessions) || 0) + 1);
        const totalToggles = Number(remoteUser?.totalToggles) || Number(payload?.local_streak?.total_toggles) || 0;

        const isGuest = Boolean(user.isGuest ?? user.is_guest ?? uid.startsWith('guest_'));
        const prevDate = remoteUser?.lastActiveDate || null;
        // Chỉ dựa vào dữ liệu server (lastActiveDate), không tin seen_dau_day/seen_mau_month từ đồng hồ máy khách
        const isNewDauToday = prevDate !== todayParts.day;
        const remoteMonth = typeof prevDate === 'string' ? prevDate.slice(0, 7) : '';
        const isNewMauThisMonth = remoteMonth !== todayParts.month;

        const nestedDoc = buildNestedUserPayload({
            uid,
            isGuest,
            displayName: user.displayName ?? user.display_name,
            username: user.username,
            avatarUrl: user.avatarUrl ?? user.avatar_url,
            platform: user.platform,
            uiLanguage: user.uiLanguage ?? user.ui_language,
            linkedGuestId: user.linkedGuestId ?? user.linked_guest_id,
            appVersion,
            lastConfig: user.lastConfig ?? user.last_config_json,
            currentStreak: nextStreak.currentStreak,
            bestStreak: nextStreak.bestStreak,
            lastActiveDate: nextStreak.lastActiveDate,
            totalSessions,
            totalToggles,
            lastActiveAt: vnTimeStr,
            hideOnLeaderboard: false
        }, remoteRaw || {}, { nowIso });

        const userDocName = getDocFullName(cfg, 'users', uid);
        let writeRes = null;
        if (!remoteRaw) {
            writeRes = await commitWrites(cfg, [{
                currentDocument: { exists: false },
                update: { name: userDocName, fields: toFirestoreFields(nestedDoc) },
                updateTransforms: [
                    { fieldPath: 'profile.firstSeenAt', setToServerValue: 'REQUEST_TIME' },
                    { fieldPath: 'profile.lastSeenAt', setToServerValue: 'REQUEST_TIME' }
                ]
            }], fetchImpl);
        }
        if (remoteRaw || (writeRes && writeRes.error)) {
            const transforms = [{ fieldPath: 'profile.lastSeenAt', setToServerValue: 'REQUEST_TIME' }];
            if (!remoteUser?.firstSeenAt) {
                transforms.push({ fieldPath: 'profile.firstSeenAt', setToServerValue: 'REQUEST_TIME' });
            }
            writeRes = await commitWrites(cfg, [{
                currentDocument: { exists: true },
                update: { name: userDocName, fields: toFirestoreFields(nestedDoc) },
                updateTransforms: transforms
            }], fetchImpl);
        }

        const logId = createLogDocId(todayParts.day, uid, 'session_start', 'youtube_session');
        const dailyRes = await upsertTrafficDaily(
            cfg,
            todayParts,
            { isNewDauToday, isGuest, sessionDelta: 1, eventDelta: 1 },
            fetchImpl
        );
        const todayActiveUsers = Number(dailyRes?.todayActiveUsers) || 1;
        await Promise.allSettled([
            upsertTrafficMonthlyLive(
                cfg,
                todayParts,
                { isNewMauThisMonth, isGuest, todayActiveUsers, sessionDelta: 1, eventDelta: 1 },
                fetchImpl
            ),
            commitWrites(cfg, [{
                update: {
                    name: getDocFullName(cfg, 'feature_logs', logId),
                    fields: toFirestoreFields({
                        uid,
                        logDate: todayParts.day,
                        daySlot: todayParts.daySlot,
                        eventType: 'session_start',
                        featureKey: 'youtube_session',
                        detailValue: isGuest ? 'guest' : 'youtube_account',
                        appVersion
                    })
                },
                updateMask: {
                    fieldPaths: ['uid', 'logDate', 'daySlot', 'eventType', 'featureKey', 'detailValue', 'appVersion']
                },
                updateTransforms: [
                    { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
                    { fieldPath: 'hitCount', increment: { integerValue: '1' } }
                ]
            }], fetchImpl),
            runCompactionIfNeeded(cfg, nowMs, fetchImpl)
        ]);

        lastTelemetryWriteMs = nowMs;

        return {
            ok: Boolean(writeRes && !writeRes.error),
            status: 200,
            profile: {
                user_id: uid,
                is_guest: isGuest,
                display_name: nestedDoc.profile.displayName,
                username: nestedDoc.profile.username,
                avatar_url: nestedDoc.profile.avatarUrl,
                app_version: appVersion,
                current_streak: nextStreak.currentStreak,
                best_streak: nextStreak.bestStreak,
                last_active_date: nextStreak.lastActiveDate,
                total_sessions: totalSessions,
                total_toggles: totalToggles,
                day: todayParts.day,
                month: todayParts.month
            }
        };
    }

    if (type === 'profile_update') {
        if (uid.startsWith('guest_')) {
            return { ok: true, status: 200, updated: false };
        }
        const displayName = sanitizeDisplayName(user.displayName ?? user.display_name);
        const username = sanitizeUsername(user.username);
        const avatarUrl = sanitizeAvatarUrl(user.avatarUrl ?? user.avatar_url);
        const linkedGuestId = sanitizeLinkedGuestId(user.linkedGuestId ?? user.linked_guest_id);

        if (!displayName && !username && !avatarUrl && !linkedGuestId) {
            return { ok: true, status: 200, updated: false };
        }

        const remoteRaw = await fetchDoc(cfg, 'users', uid, fetchImpl);
        if (!remoteRaw) {
            return { ok: false, status: 404, error: 'Profile not initialized yet' };
        }

        const nestedDoc = buildNestedUserPayload({
            uid,
            isGuest: false,
            displayName,
            username,
            avatarUrl,
            linkedGuestId,
            lastActiveAt: vnTimeStr
        }, remoteRaw, { nowIso });

        const writeRes = await commitWrites(cfg, [{
            currentDocument: { exists: true },
            update: {
                name: getDocFullName(cfg, 'users', uid),
                fields: toFirestoreFields({
                    profile: nestedDoc.profile,
                    identity: nestedDoc.identity,
                    updatedAt: nowIso
                })
            },
            updateMask: {
                fieldPaths: [
                    'profile.displayName',
                    'profile.username',
                    'profile.avatarUrl',
                    'profile.lastActiveAt',
                    'identity.linkedGuestId',
                    'updatedAt'
                ]
            },
            updateTransforms: [{ fieldPath: 'profile.lastSeenAt', setToServerValue: 'REQUEST_TIME' }]
        }], fetchImpl);

        lastTelemetryWriteMs = nowMs;
        return {
            ok: Boolean(writeRes && !writeRes.error),
            status: 200,
            updated: true,
            profile: {
                user_id: uid,
                display_name: nestedDoc.profile.displayName,
                username: nestedDoc.profile.username,
                avatar_url: nestedDoc.profile.avatarUrl
            }
        };
    }

    // Batch feature events
    const rawEvents = Array.isArray(payload?.events) ? payload.events.slice(0, 20) : [];
    if (rawEvents.length === 0) {
        return { ok: true, status: 200, accepted: 0 };
    }

    const logStatsById = new Map();
    let toggleDelta = 0;
    const countsByDay = new Map();
    const countsByMonth = new Map();

    for (const rawEv of rawEvents) {
        const rawType = rawEv?.eventType ?? rawEv?.event_type;
        const evType = VALID_EVENTS.has(rawType) ? rawType : 'action';
        const featKey = String(rawEv?.featureKey ?? rawEv?.feature_key ?? '').trim().slice(0, 64);
        if (!featKey || !VALID_FEATURE_KEYS.has(featKey)) continue;
        if (evType === 'toggle_on' || evType === 'toggle_off') toggleDelta++;

        // Luôn dùng ngày/slot theo giờ VN trên server, không tin đồng hồ/múi giờ máy khách
        const logDate = todayParts.day;
        const daySlot = todayParts.daySlot;

        countsByDay.set(logDate, (countsByDay.get(logDate) || 0) + 1);
        const logMonth = logDate.slice(0, 7);
        countsByMonth.set(logMonth, (countsByMonth.get(logMonth) || 0) + 1);

        const logId = createLogDocId(logDate, uid, evType, featKey);
        const prevEntry = logStatsById.get(logId) || { hits: 0, fields: null };
        prevEntry.hits += 1;
        prevEntry.fields = {
            uid,
            logDate,
            daySlot,
            eventType: evType,
            featureKey: featKey,
            detailValue: cleanNullableString(rawEv?.detailValue ?? rawEv?.detail_value, 128),
            appVersion: cleanNullableString(rawEv?.appVersion ?? rawEv?.app_version, 24) || appVersion
        };
        logStatsById.set(logId, prevEntry);
    }

    if (logStatsById.size === 0) {
        return { ok: true, status: 200, accepted: 0, toggleDelta: 0 };
    }

    const writes = Array.from(logStatsById.entries()).map(([logId, entry]) => ({
        update: {
            name: getDocFullName(cfg, 'feature_logs', logId),
            fields: toFirestoreFields(entry.fields)
        },
        updateMask: {
            fieldPaths: ['uid', 'logDate', 'daySlot', 'eventType', 'featureKey', 'detailValue', 'appVersion']
        },
        updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'hitCount', increment: { integerValue: String(entry.hits) } }
        ]
    }));

    const nextConfig = sanitizeConfigMap(user.lastConfig ?? user.last_config_json);
    const userTransforms = [{ fieldPath: 'profile.lastSeenAt', setToServerValue: 'REQUEST_TIME' }];
    if (toggleDelta > 0) userTransforms.push({ fieldPath: 'streak.totalToggles', increment: { integerValue: String(toggleDelta) } });

    const userMaskPaths = ['flags.hideOnLeaderboard', 'profile.lastActiveAt', 'updatedAt'];
    const userPatch = {
        flags: { hideOnLeaderboard: false },
        profile: { lastActiveAt: vnTimeStr },
        updatedAt: nowIso
    };
    if (nextConfig) {
        userPatch.config = { appVersion, lastConfig: nextConfig };
        userMaskPaths.push('config.appVersion', 'config.lastConfig');
    }

    // Nếu người dùng mở cùng 1 tab YouTube qua mốc 00:00 rồi thao tác cài đặt -> cập nhật streak TRƯỚC khi tăng DAU
    // để tránh cộng trùng 2 lần nếu commit batch bị lỗi hoặc có request song song.
    let crossedMidnightDau = false;
    let streakPreCommitted = false;
    const isGuest = uid.startsWith('guest_');
    try {
        const remoteRaw = await fetchDoc(cfg, 'users', uid, fetchImpl);
        const remoteUser = remoteRaw ? extractUserData(remoteRaw, uid) : null;
        if (remoteUser && remoteUser.lastActiveDate !== todayParts.day) {
            const nextStreak = computeNextStreak(remoteUser, todayParts.day);
            const preStreakPatch = {
                streak: {
                    current: nextStreak.currentStreak,
                    best: nextStreak.bestStreak,
                    lastActiveDate: nextStreak.lastActiveDate
                },
                profile: { lastActiveAt: vnTimeStr },
                updatedAt: nowIso
            };
            const preRes = await commitWrites(cfg, [{
                currentDocument: { exists: true },
                update: {
                    name: getDocFullName(cfg, 'users', uid),
                    fields: toFirestoreFields(preStreakPatch)
                },
                updateMask: {
                    fieldPaths: ['streak.current', 'streak.best', 'streak.lastActiveDate', 'profile.lastActiveAt', 'updatedAt']
                },
                updateTransforms: [{ fieldPath: 'profile.lastSeenAt', setToServerValue: 'REQUEST_TIME' }]
            }], fetchImpl);
            if (preRes && !preRes.error) {
                crossedMidnightDau = true;
                streakPreCommitted = true;
            }
        }
    } catch (e) {}

    writes.push({
        currentDocument: { exists: true },
        update: {
            name: getDocFullName(cfg, 'users', uid),
            fields: toFirestoreFields(userPatch)
        },
        updateMask: { fieldPaths: userMaskPaths },
        updateTransforms: userTransforms
    });

    if (crossedMidnightDau && streakPreCommitted) {
        const dailyRollRes = await upsertTrafficDaily(
            cfg,
            todayParts,
            { isNewDauToday: true, isGuest, sessionDelta: 0, eventDelta: 0 },
            fetchImpl
        );
        const todayActiveUsers = Number(dailyRollRes?.todayActiveUsers) || 1;
        await upsertTrafficMonthlyLive(
            cfg,
            todayParts,
            { isNewMauThisMonth: false, isGuest, todayActiveUsers, sessionDelta: 0, eventDelta: 0 },
            fetchImpl
        );
    }

    for (const [dayStr, count] of countsByDay.entries()) {
        writes.push({
            currentDocument: { exists: true },
            update: { name: getDocFullName(cfg, 'traffic_daily', dayStr), fields: {} },
            updateMask: { fieldPaths: [] },
            updateTransforms: [
                { fieldPath: 'eventsCount', increment: { integerValue: String(count) } },
                { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
            ]
        });
    }

    for (const [monthStr, count] of countsByMonth.entries()) {
        writes.push({
            currentDocument: { exists: true },
            update: { name: getDocFullName(cfg, 'traffic_monthly', monthStr), fields: {} },
            updateMask: { fieldPaths: [] },
            updateTransforms: [
                { fieldPath: 'totalEvents', increment: { integerValue: String(count) } },
                { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }
            ]
        });
    }

    const res = await commitWrites(cfg, writes, fetchImpl);
    if (res && res.error) {
        const logOnlyWrites = writes.filter(w => w.update?.name?.includes('/feature_logs/'));
        if (logOnlyWrites.length > 0) await commitWrites(cfg, logOnlyWrites, fetchImpl);
        const isGuest = uid.startsWith('guest_');
        for (const [dayStr, count] of countsByDay.entries()) {
            const parts = getVietnamDateMeta(Date.parse(`${dayStr}T12:00:00+07:00`) || nowMs);
            const dailyFallbackRes = await upsertTrafficDaily(
                cfg,
                { ...parts, day: dayStr },
                { isNewDauToday: false, isGuest, sessionDelta: 0, eventDelta: count },
                fetchImpl
            );
            await upsertTrafficMonthlyLive(
                cfg,
                { ...parts, day: dayStr },
                { isNewMauThisMonth: false, isGuest, todayActiveUsers: Number(dailyFallbackRes?.todayActiveUsers) || 0, sessionDelta: 0, eventDelta: count },
                fetchImpl
            );
        }
    }

    lastTelemetryWriteMs = nowMs;
    return { ok: true, status: 200, accepted: countsByDay.size ? rawEvents.length : 0, toggleDelta };
}
