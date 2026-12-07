// ==========================================================================
// SERVER-SIDE TELEMETRY COLLECTION, STREAKS & 7-DAY / MONTHLY COMPACTION
// ==========================================================================
import {
    getVnDateMeta,
    diffDaysYmd,
    addDaysYmd,
    monthIdToParts,
    resolveEnvFirebaseConfig,
    toFirestoreFields,
    getDocFullName,
    fetchDoc,
    queryDocs,
    commitWrites
} from './firestoreRest.js';

const USER_ID_RE = /^(yt_[a-f0-9]{12,32}|guest_[a-zA-Z0-9_-]{8,48})$/;
const VALID_EVENTS = new Set(['session_start', 'toggle_on', 'toggle_off', 'action']);

export function computeNextStreak(prev, todayYmd) {
    if (!prev || !prev.last_active_date) {
        return {
            current_streak: 1,
            best_streak: Math.max(1, Number(prev?.best_streak) || 1),
            last_active_date: todayYmd
        };
    }
    const diff = diffDaysYmd(prev.last_active_date, todayYmd);
    const prevCurrent = Math.max(1, Number(prev.current_streak) || 1);
    const prevBest = Math.max(prevCurrent, Number(prev.best_streak) || 1);

    if (diff === null || diff >= 2) {
        return { current_streak: 1, best_streak: prevBest, last_active_date: todayYmd };
    }
    if (diff <= 0) {
        return {
            current_streak: prevCurrent,
            best_streak: prevBest,
            last_active_date: diff < 0 ? prev.last_active_date : todayYmd
        };
    }
    const nextCurrent = Math.min(3650, prevCurrent + 1);
    return {
        current_streak: nextCurrent,
        best_streak: Math.max(prevBest, nextCurrent),
        last_active_date: todayYmd
    };
}

function createLogDocId(logDate, userId) {
    const cleanDate = String(logDate).replace(/[^0-9]/g, '');
    const shortUid = String(userId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
    const rand = Math.random().toString(36).slice(2, 8);
    return `${cleanDate}_${shortUid}_${Date.now().toString(36)}${rand}`.slice(0, 90);
}

async function upsertTrafficDaily(cfg, todayParts, { isNewDauToday, isGuest, sessionDelta = 1, eventDelta = 1 }, fetchImpl = fetch) {
    const existing = await fetchDoc(cfg, 'traffic_daily', todayParts.day, fetchImpl);
    const docName = getDocFullName(cfg, 'traffic_daily', todayParts.day);

    if (!existing) {
        const res = await commitWrites(cfg, [{
            currentDocument: { exists: false },
            update: {
                name: docName,
                fields: toFirestoreFields({
                    day: todayParts.day,
                    month: todayParts.month,
                    year: todayParts.year,
                    month_index: todayParts.monthIndex,
                    active_users: isNewDauToday ? 1 : 0,
                    guest_users: isNewDauToday && isGuest ? 1 : 0,
                    logged_users: isNewDauToday && !isGuest ? 1 : 0,
                    sessions: sessionDelta,
                    events_count: eventDelta
                })
            },
            updateTransforms: [{ fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }]
        }], fetchImpl);
        if (res && !res.error) return res;
    }

    const transforms = [{ fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }];
    if (isNewDauToday) {
        transforms.push({ fieldPath: 'active_users', increment: { integerValue: '1' } });
        transforms.push({ fieldPath: isGuest ? 'guest_users' : 'logged_users', increment: { integerValue: '1' } });
    }
    if (sessionDelta > 0) transforms.push({ fieldPath: 'sessions', increment: { integerValue: String(sessionDelta) } });
    if (eventDelta > 0) transforms.push({ fieldPath: 'events_count', increment: { integerValue: String(eventDelta) } });

    return commitWrites(cfg, [{
        currentDocument: { exists: true },
        update: { name: docName, fields: {} },
        updateMask: { fieldPaths: [] },
        updateTransforms: transforms
    }], fetchImpl);
}

async function upsertTrafficMonthlyLive(cfg, todayParts, { isNewMauThisMonth, isGuest, sessionDelta = 1, eventDelta = 1 }, fetchImpl = fetch) {
    const existing = await fetchDoc(cfg, 'traffic_monthly', todayParts.month, fetchImpl);
    const docName = getDocFullName(cfg, 'traffic_monthly', todayParts.month);

    if (!existing) {
        const res = await commitWrites(cfg, [{
            currentDocument: { exists: false },
            update: {
                name: docName,
                fields: toFirestoreFields({
                    month: todayParts.month,
                    year: todayParts.year,
                    mau: isNewMauThisMonth ? 1 : 0,
                    avg_dau: isNewMauThisMonth ? 1 : 0,
                    peak_dau: isNewMauThisMonth ? 1 : 0,
                    guest_users: isNewMauThisMonth && isGuest ? 1 : 0,
                    logged_users: isNewMauThisMonth && !isGuest ? 1 : 0,
                    total_sessions: sessionDelta,
                    total_events: eventDelta,
                    days_recorded: 1,
                    finalized: false
                })
            },
            updateTransforms: [{ fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }]
        }], fetchImpl);
        if (res && !res.error) return res;
    }

    if (existing?.finalized === true) return { ok: true, finalized: true };

    const transforms = [{ fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }];
    if (isNewMauThisMonth) {
        transforms.push({ fieldPath: 'mau', increment: { integerValue: '1' } });
        transforms.push({ fieldPath: isGuest ? 'guest_users' : 'logged_users', increment: { integerValue: '1' } });
    }
    if (sessionDelta > 0) transforms.push({ fieldPath: 'total_sessions', increment: { integerValue: String(sessionDelta) } });
    if (eventDelta > 0) transforms.push({ fieldPath: 'total_events', increment: { integerValue: String(eventDelta) } });

    return commitWrites(cfg, [{
        currentDocument: { exists: true },
        update: { name: docName, fields: {} },
        updateMask: { fieldPaths: [] },
        updateTransforms: transforms
    }], fetchImpl);
}

export async function runCompactionIfNeeded(cfgInput = null, nowMs = Date.now(), fetchImpl = fetch) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const todayParts = getVnDateMeta(nowMs);
    let meta = await fetchDoc(cfg, 'stats', 'compaction_meta', fetchImpl);

    if (meta && meta.last_log_cleanup_date === todayParts.day && meta.last_rolled_month === todayParts.month) {
        return { skipped: true, deletedLogs: 0, rolledMonths: 0, deletedDailyDocs: 0 };
    }

    if (!meta) {
        meta = { last_log_cleanup_date: '', last_rolled_month: todayParts.month };
        await commitWrites(cfg, [{
            currentDocument: { exists: false },
            update: {
                name: getDocFullName(cfg, 'stats', 'compaction_meta'),
                fields: toFirestoreFields(meta)
            },
            updateTransforms: [{ fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }]
        }], fetchImpl);
    }

    let deletedLogs = 0;
    let rolledMonths = 0;
    let deletedDailyDocs = 0;

    if (!meta.last_log_cleanup_date || meta.last_log_cleanup_date < todayParts.day) {
        const cutoffYmd = addDaysYmd(todayParts.day, -6);
        const staleLogs = await queryDocs(cfg, {
            from: [{ collectionId: 'feature_logs' }],
            where: {
                fieldFilter: {
                    field: { fieldPath: 'log_date' },
                    op: 'LESS_THAN',
                    value: { stringValue: cutoffYmd }
                }
            },
            orderBy: [{ field: { fieldPath: 'log_date' }, direction: 'ASCENDING' }],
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

    if (!meta.last_rolled_month || meta.last_rolled_month < todayParts.month) {
        const oldDailyDocs = await queryDocs(cfg, {
            from: [{ collectionId: 'traffic_daily' }],
            where: {
                fieldFilter: {
                    field: { fieldPath: 'month_index' },
                    op: 'LESS_THAN',
                    value: { integerValue: String(todayParts.monthIndex) }
                }
            },
            orderBy: [{ field: { fieldPath: 'month_index' }, direction: 'ASCENDING' }],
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
                    const dau = Number(r.active_users) || 0;
                    sumDau += dau;
                    if (dau > peakDau) peakDau = dau;
                    sumGuests += Number(r.guest_users) || 0;
                    sumLogged += Number(r.logged_users) || 0;
                    sumSessions += Number(r.sessions) || 0;
                    sumEvents += Number(r.events_count) || 0;
                }

                const daysRecorded = Math.min(31, Math.max(Number(existingMonthly?.days_recorded) || 0, rows.length));
                const nextPeakDau = Math.max(Number(existingMonthly?.peak_dau) || 0, peakDau);
                const avgDau = Math.min(nextPeakDau, rows.length > 0 ? Math.round(sumDau / rows.length) : 0);
                const mau = Math.max(Number(existingMonthly?.mau) || 0, nextPeakDau);

                if (existingMonthly?.finalized !== true) {
                    writes.push({
                        currentDocument: existingMonthly ? { exists: true } : { exists: false },
                        update: {
                            name: getDocFullName(cfg, 'traffic_monthly', monthKey),
                            fields: toFirestoreFields({
                                month: monthKey,
                                year: Number(existingMonthly?.year) || year,
                                mau,
                                avg_dau: avgDau,
                                peak_dau: nextPeakDau,
                                guest_users: Math.max(Number(existingMonthly?.guest_users) || 0, sumGuests),
                                logged_users: Math.max(Number(existingMonthly?.logged_users) || 0, sumLogged),
                                total_sessions: Math.max(Number(existingMonthly?.total_sessions) || 0, sumSessions),
                                total_events: Math.max(Number(existingMonthly?.total_events) || 0, sumEvents),
                                days_recorded: daysRecorded,
                                finalized: true
                            })
                        },
                        updateTransforms: [{ fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }]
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
                last_log_cleanup_date: todayParts.day,
                last_rolled_month: todayParts.month
            })
        },
        updateTransforms: [{ fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }]
    }], fetchImpl);

    return { skipped: false, deletedLogs, rolledMonths, deletedDailyDocs };
}

export async function collectTelemetryPayload(payload, cfgInput = null, { nowMs = Date.now(), fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const user = payload?.user || {};
    const userId = String(user.user_id || '').trim();
    if (!USER_ID_RE.test(userId)) {
        return { ok: false, status: 400, error: 'Invalid user_id' };
    }

    const type = String(payload?.type || 'events_batch');
    const todayParts = getVnDateMeta(nowMs);
    const appVersion = String(user.app_version || '3.9.87').slice(0, 24);
    const lastConfigJson = String(user.last_config_json || '{}').slice(0, 2000);

    if (type === 'session_start') {
        const remoteUser = await fetchDoc(cfg, 'users', userId, fetchImpl);
        const prevBase = remoteUser || payload?.local_streak || null;
        const nextStreak = computeNextStreak(prevBase, todayParts.day);
        const totalSessions = Math.max(1, (Number(remoteUser?.total_sessions) || Number(payload?.local_streak?.total_sessions) || 0) + 1);
        const totalToggles = Number(remoteUser?.total_toggles) || Number(payload?.local_streak?.total_toggles) || 0;

        const isGuest = Boolean(user.is_guest);
        const isNewDauToday = remoteUser?.last_active_date !== todayParts.day && payload?.seen_dau_day !== todayParts.day;
        const remoteMonth = typeof remoteUser?.last_active_date === 'string' ? remoteUser.last_active_date.slice(0, 7) : '';
        const isNewMauThisMonth = remoteMonth !== todayParts.month && payload?.seen_mau_month !== todayParts.month;

        const profileDoc = {
            user_id: userId,
            is_guest: isGuest,
            display_name: String(user.display_name || (isGuest ? 'Guest' : 'YouTube User')).slice(0, 100),
            username: String(user.username || '').slice(0, 80),
            app_version: appVersion,
            ui_language: String(user.ui_language || 'auto').slice(0, 16),
            platform: String(user.platform || 'Unknown').slice(0, 64),
            last_active_date: nextStreak.last_active_date,
            current_streak: nextStreak.current_streak,
            best_streak: nextStreak.best_streak,
            total_sessions: totalSessions,
            total_toggles: totalToggles,
            linked_guest_id: String(user.linked_guest_id || remoteUser?.linked_guest_id || '').slice(0, 64),
            hide_on_leaderboard: false,
            last_config_json: lastConfigJson
        };

        const userDocName = getDocFullName(cfg, 'users', userId);
        let writeRes = null;
        if (!remoteUser) {
            writeRes = await commitWrites(cfg, [{
                currentDocument: { exists: false },
                update: { name: userDocName, fields: toFirestoreFields(profileDoc) },
                updateTransforms: [
                    { fieldPath: 'first_seen_at', setToServerValue: 'REQUEST_TIME' },
                    { fieldPath: 'last_seen_at', setToServerValue: 'REQUEST_TIME' }
                ]
            }], fetchImpl);
        }
        if (remoteUser || (writeRes && writeRes.error)) {
            writeRes = await commitWrites(cfg, [{
                currentDocument: { exists: true },
                update: { name: userDocName, fields: toFirestoreFields(profileDoc) },
                updateMask: { fieldPaths: Object.keys(profileDoc) },
                updateTransforms: [{ fieldPath: 'last_seen_at', setToServerValue: 'REQUEST_TIME' }]
            }], fetchImpl);
        }

        const logId = createLogDocId(todayParts.day, userId);
        await Promise.allSettled([
            upsertTrafficDaily(cfg, todayParts, { isNewDauToday, isGuest, sessionDelta: 1, eventDelta: 1 }, fetchImpl),
            upsertTrafficMonthlyLive(cfg, todayParts, { isNewMauThisMonth, isGuest, sessionDelta: 1, eventDelta: 1 }, fetchImpl),
            commitWrites(cfg, [{
                currentDocument: { exists: false },
                update: {
                    name: getDocFullName(cfg, 'feature_logs', logId),
                    fields: toFirestoreFields({
                        user_id: userId,
                        log_date: todayParts.day,
                        day_slot: todayParts.daySlot,
                        event_type: 'session_start',
                        feature_key: 'youtube_session',
                        detail_value: isGuest ? 'guest' : 'youtube_account',
                        app_version: appVersion
                    })
                },
                updateTransforms: [{ fieldPath: 'created_at', setToServerValue: 'REQUEST_TIME' }]
            }], fetchImpl),
            runCompactionIfNeeded(cfg, nowMs, fetchImpl)
        ]);

        return {
            ok: Boolean(writeRes && !writeRes.error),
            status: 200,
            profile: {
                user_id: userId,
                is_guest: isGuest,
                display_name: profileDoc.display_name,
                username: profileDoc.username,
                app_version: appVersion,
                current_streak: nextStreak.current_streak,
                best_streak: nextStreak.best_streak,
                last_active_date: nextStreak.last_active_date,
                total_sessions: totalSessions,
                total_toggles: totalToggles,
                day: todayParts.day,
                month: todayParts.month
            }
        };
    }

    // Batch events write
    const rawEvents = Array.isArray(payload?.events) ? payload.events.slice(0, 20) : [];
    if (rawEvents.length === 0) {
        return { ok: true, status: 200, accepted: 0 };
    }

    const writes = [];
    let toggleDelta = 0;
    const countsByDay = new Map();

    for (const rawEv of rawEvents) {
        const evType = VALID_EVENTS.has(rawEv?.event_type) ? rawEv.event_type : 'action';
        const featKey = String(rawEv?.feature_key || '').slice(0, 64);
        if (!featKey) continue;
        if (evType === 'toggle_on' || evType === 'toggle_off') toggleDelta++;

        const logDate = /^\d{4}-\d{2}-\d{2}$/.test(String(rawEv?.log_date || '')) ? rawEv.log_date : todayParts.day;
        const daySlot = Number.isInteger(rawEv?.day_slot) && rawEv.day_slot >= 0 && rawEv.day_slot <= 6
            ? rawEv.day_slot
            : todayParts.daySlot;
        countsByDay.set(logDate, (countsByDay.get(logDate) || 0) + 1);

        writes.push({
            currentDocument: { exists: false },
            update: {
                name: getDocFullName(cfg, 'feature_logs', createLogDocId(logDate, userId)),
                fields: toFirestoreFields({
                    user_id: userId,
                    log_date: logDate,
                    day_slot: daySlot,
                    event_type: evType,
                    feature_key: featKey,
                    detail_value: String(rawEv?.detail_value ?? '').slice(0, 128),
                    app_version: String(rawEv?.app_version || appVersion).slice(0, 24)
                })
            },
            updateTransforms: [{ fieldPath: 'created_at', setToServerValue: 'REQUEST_TIME' }]
        });
    }

    const userTransforms = [{ fieldPath: 'last_seen_at', setToServerValue: 'REQUEST_TIME' }];
    if (toggleDelta > 0) userTransforms.push({ fieldPath: 'total_toggles', increment: { integerValue: String(toggleDelta) } });
    writes.push({
        currentDocument: { exists: true },
        update: {
            name: getDocFullName(cfg, 'users', userId),
            fields: toFirestoreFields({ hide_on_leaderboard: false, last_config_json: lastConfigJson })
        },
        updateMask: { fieldPaths: ['hide_on_leaderboard', 'last_config_json'] },
        updateTransforms: userTransforms
    });

    for (const [dayStr, count] of countsByDay.entries()) {
        writes.push({
            currentDocument: { exists: true },
            update: { name: getDocFullName(cfg, 'traffic_daily', dayStr), fields: {} },
            updateMask: { fieldPaths: [] },
            updateTransforms: [
                { fieldPath: 'events_count', increment: { integerValue: String(count) } },
                { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
            ]
        });
    }

    const res = await commitWrites(cfg, writes, fetchImpl);
    if (res && res.error) {
        const logOnlyWrites = writes.filter(w => w.update?.name?.includes('/feature_logs/'));
        if (logOnlyWrites.length > 0) await commitWrites(cfg, logOnlyWrites, fetchImpl);
    }

    return { ok: true, status: 200, accepted: countsByDay.size ? rawEvents.length : 0, toggleDelta };
}
