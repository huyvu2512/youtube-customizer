// ==========================================================================
// SHARED FIRESTORE TELEMETRY AGGREGATOR FOR WEB /API ENDPOINTS
// ==========================================================================
import {
    getVietnamDateMeta,
    resolveEnvFirebaseConfig,
    fetchDoc,
    queryDocs
} from './db.js';
import { extractUserData, maskUserAlias, cleanNullableString } from './userHelper.js';
import { getLastActivityWriteMs } from './activityTracker.js';
import { getLastTelemetryWriteMs } from './collectService.js';

export { getVietnamDateMeta, resolveEnvFirebaseConfig, maskUserAlias };

export function sanitizeLeaderboardEntry(rawDoc, rank) {
    const u = extractUserData(rawDoc, rawDoc._id);
    return {
        rank,
        alias: maskUserAlias(u.uid || rawDoc._id),
        display_name: u.displayName,
        username: u.username,
        avatar_url: u.avatarUrl,
        is_guest: u.isGuest,
        current_streak: u.currentStreak,
        best_streak: u.bestStreak,
        total_sessions: u.totalSessions,
        total_toggles: u.totalToggles,
        app_version: u.appVersion,
        platform: u.platform,
        last_active_date: u.lastActiveDate
    };
}

export function sanitizeFeatureLogEntry(doc) {
    const uid = doc.uid || doc.user_id || '';
    const logDate = cleanNullableString(doc.logDate ?? doc.log_date, 16);
    const eventType = cleanNullableString(doc.eventType ?? doc.event_type, 24) || 'action';
    const featureKey = cleanNullableString(doc.featureKey ?? doc.feature_key, 64) || '';
    const detailValue = cleanNullableString(doc.detailValue ?? doc.detail_value, 128);
    const appVersion = cleanNullableString(doc.appVersion ?? doc.app_version, 24);
    const createdAt = cleanNullableString(doc.createdAt ?? doc.created_at, 40);

    return {
        id: doc._id || '',
        user_alias: maskUserAlias(uid),
        log_date: logDate,
        day_slot: Number(doc.daySlot ?? doc.day_slot) || 0,
        event_type: eventType,
        feature_key: featureKey,
        detail_value: detailValue,
        app_version: appVersion,
        created_at: createdAt
    };
}

export function aggregateLogInsights(rawLogs, usersList = []) {
    const featureMap = new Map();
    const versionMap = new Map();
    const platformMap = new Map();

    for (const log of rawLogs || []) {
        const key = String(log.featureKey ?? log.feature_key ?? '').trim();
        const evType = log.eventType ?? log.event_type;
        if (key && key !== 'youtube_session') {
            if (!featureMap.has(key)) {
                featureMap.set(key, { feature_key: key, toggle_on: 0, toggle_off: 0, actions: 0, total: 0 });
            }
            const weight = Math.max(1, Number(log.aggregatedHits ?? log.hitCount ?? log.hit_count) || 1);
            const entry = featureMap.get(key);
            if (evType === 'toggle_on') entry.toggle_on += weight;
            else if (evType === 'toggle_off') entry.toggle_off += weight;
            else entry.actions += weight;
            entry.total += weight;
        }
    }

    for (const u of usersList || []) {
        const plat = cleanNullableString(u.platform, 64);
        if (plat) platformMap.set(plat, (platformMap.get(plat) || 0) + 1);
        const ver = cleanNullableString(u.appVersion ?? u.app_version, 24);
        if (ver) versionMap.set(ver, (versionMap.get(ver) || 0) + 1);
    }

    if (versionMap.size === 0) {
        const seenUidVer = new Set();
        for (const log of rawLogs || []) {
            const ver = cleanNullableString(log.appVersion ?? log.app_version, 24);
            const uidKey = String(log.uid || log.user_alias || '');
            const pair = `${uidKey}:${ver}`;
            if (ver && !seenUidVer.has(pair)) {
                seenUidVer.add(pair);
                versionMap.set(ver, (versionMap.get(ver) || 0) + 1);
            }
        }
    }

    return {
        features: Array.from(featureMap.values()).sort((a, b) => b.total - a.total).slice(0, 12),
        versions: Array.from(versionMap.entries()).map(([version, count]) => ({ version, count })).sort((a, b) => b.count - a.count).slice(0, 6),
        platforms: Array.from(platformMap.entries()).map(([platform, count]) => ({ platform, count })).sort((a, b) => b.count - a.count).slice(0, 6)
    };
}

export async function getLeaderboardData(cfgInput = null, { limit = 5, fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const cappedLimit = Math.max(1, Math.min(10, Number(limit) || 5));

    // Simple collection scan avoids composite index dependency for Nested Maps
    const rawDocs = await queryDocs(cfg, {
        from: [{ collectionId: 'users' }],
        limit: 200
    }, fetchImpl);

    const allUsers = rawDocs.map(d => extractUserData(d, d._id));
    let totalLoggedUsers = 0;
    let totalGuestUsers = 0;
    let bestStreakRecord = 0;
    let bestRecordHolder = null;
    for (const u of allUsers) {
        if (u.isGuest) totalGuestUsers++;
        else totalLoggedUsers++;
        if (u.bestStreak > bestStreakRecord) {
            bestStreakRecord = u.bestStreak;
            bestRecordHolder = u.displayName || u.username || null;
        }
    }

    const normalized = allUsers
        .filter(u => !u.hideOnLeaderboard)
        .sort((a, b) => {
            if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
            if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
            return b.totalSessions - a.totalSessions;
        })
        .slice(0, cappedLimit);

    const recentMembers = allUsers
        .slice()
        .sort((a, b) => {
            const ta = String(a.firstSeenAt || a.updatedAt || '');
            const tb = String(b.firstSeenAt || b.updatedAt || '');
            return tb.localeCompare(ta);
        })
        .slice(0, 20)
        .map(u => ({
            alias: maskUserAlias(u.uid),
            display_name: u.displayName,
            username: u.username,
            is_guest: u.isGuest,
            app_version: u.appVersion,
            joined_at: u.firstSeenAt || u.updatedAt || null
        }));

    return {
        configured: true,
        summary: {
            total_users: allUsers.length,
            logged_users: totalLoggedUsers,
            guest_users: totalGuestUsers,
            best_streak: bestStreakRecord,
            best_holder: bestRecordHolder
        },
        recentMembers,
        envUsers: allUsers.map(u => ({
            app_version: u.appVersion,
            platform: u.platform
        })),
        items: normalized.map((u, idx) => ({
            rank: idx + 1,
            alias: maskUserAlias(u.uid),
            display_name: u.displayName,
            username: u.username,
            avatar_url: u.avatarUrl,
            is_guest: u.isGuest,
            current_streak: u.currentStreak,
            best_streak: u.bestStreak,
            total_sessions: u.totalSessions,
            total_toggles: u.totalToggles,
            app_version: u.appVersion,
            platform: u.platform,
            last_active_date: u.lastActiveDate
        }))
    };
}

export async function getTrafficData(cfgInput = null, { nowMs = Date.now(), fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const meta = getVietnamDateMeta(nowMs);

    const [todayDoc, dailyDocs, monthlyDocs] = await Promise.all([
        fetchDoc(cfg, 'traffic_daily', meta.day, fetchImpl),
        queryDocs(cfg, {
            from: [{ collectionId: 'traffic_daily' }],
            orderBy: [{ field: { fieldPath: 'day' }, direction: 'DESCENDING' }],
            limit: 35
        }, fetchImpl),
        queryDocs(cfg, {
            from: [{ collectionId: 'traffic_monthly' }],
            orderBy: [{ field: { fieldPath: 'month' }, direction: 'DESCENDING' }],
            limit: 24
        }, fetchImpl)
    ]);

    const sortedDaily = dailyDocs.slice().sort((a, b) => String(a.day).localeCompare(String(b.day)));
    const sortedMonthly = monthlyDocs.slice().sort((a, b) => String(a.month).localeCompare(String(b.month)));
    const currentMonthDoc = sortedMonthly.find(m => m.month === meta.month) || null;
    const yearMonths = sortedMonthly.filter(m => Number(m.year) === meta.year);

    let yearlySessions = 0;
    let yearlyEvents = 0;
    let peakMonthDau = 0;
    for (const m of yearMonths) {
        yearlySessions += Number(m.totalSessions ?? m.total_sessions) || 0;
        yearlyEvents += Number(m.totalEvents ?? m.total_events) || 0;
        const pDau = Number(m.peakDau ?? m.peak_dau) || 0;
        if (pDau > peakMonthDau) peakMonthDau = pDau;
    }

    const currentMonthDailies = dailyDocs.filter(d => d.month === meta.month);
    let sumMonthDau = 0;
    let maxMonthDau = 0;
    for (const d of currentMonthDailies) {
        const val = Number(d.activeUsers ?? d.active_users) || 0;
        sumMonthDau += val;
        if (val > maxMonthDau) maxMonthDau = val;
    }

    return {
        configured: true,
        today: {
            day: meta.day,
            active_users: Number(todayDoc?.activeUsers ?? todayDoc?.active_users) || 0,
            guest_users: Number(todayDoc?.guestUsers ?? todayDoc?.guest_users) || 0,
            logged_users: Number(todayDoc?.loggedUsers ?? todayDoc?.logged_users) || 0,
            sessions: Number(todayDoc?.sessions) || 0,
            events_count: Number(todayDoc?.eventsCount ?? todayDoc?.events_count) || 0
        },
        month: {
            month: meta.month,
            mau: Number(currentMonthDoc?.mau) || 0,
            avg_dau: currentMonthDailies.length > 0
                ? Math.round(sumMonthDau / currentMonthDailies.length)
                : (Number(currentMonthDoc?.avgDau ?? currentMonthDoc?.avg_dau) || 0),
            peak_dau: Math.max(maxMonthDau, Number(currentMonthDoc?.peakDau ?? currentMonthDoc?.peak_dau) || 0),
            total_sessions: Number(currentMonthDoc?.totalSessions ?? currentMonthDoc?.total_sessions) || 0,
            total_events: Number(currentMonthDoc?.totalEvents ?? currentMonthDoc?.total_events) || 0,
            finalized: Boolean(currentMonthDoc?.finalized)
        },
        year: {
            year: meta.year,
            total_sessions: yearlySessions,
            total_events: yearlyEvents,
            months_recorded: yearMonths.length,
            peak_dau: peakMonthDau
        },
        daily: sortedDaily.map(d => ({
            day: d.day,
            month: d.month,
            active_users: Number(d.activeUsers ?? d.active_users) || 0,
            guest_users: Number(d.guestUsers ?? d.guest_users) || 0,
            logged_users: Number(d.loggedUsers ?? d.logged_users) || 0,
            sessions: Number(d.sessions) || 0,
            events_count: Number(d.eventsCount ?? d.events_count) || 0
        })),
        monthly: sortedMonthly.map(m => ({
            month: m.month,
            year: Number(m.year) || 2026,
            mau: Number(m.mau) || 0,
            avg_dau: Number(m.avgDau ?? m.avg_dau) || 0,
            peak_dau: Number(m.peakDau ?? m.peak_dau) || 0,
            total_sessions: Number(m.totalSessions ?? m.total_sessions) || 0,
            total_events: Number(m.totalEvents ?? m.total_events) || 0,
            finalized: Boolean(m.finalized)
        }))
    };
}

function getDailyLogDedupKey(doc) {
    const uid = String(doc?.uid || doc?.user_id || doc?._id || 'anon').trim();
    const logDate = cleanNullableString(doc?.logDate ?? doc?.log_date, 16) || 'unknown';
    const evType = cleanNullableString(doc?.eventType ?? doc?.event_type, 24) || 'action';
    const featKey = cleanNullableString(doc?.featureKey ?? doc?.feature_key, 64) || 'item';
    if (evType === 'session_start') return `s:${logDate}:${uid}`;
    if (evType === 'toggle_on' || evType === 'toggle_off') return `t:${logDate}:${uid}:${featKey}`;
    return `a:${logDate}:${uid}:${featKey}`;
}

export function deduplicateDailyLogDocs(docs = []) {
    const sorted = (docs || []).slice().sort((a, b) => {
        const ta = String(a?.createdAt || a?.created_at || a?.logDate || a?.log_date || '');
        const tb = String(b?.createdAt || b?.created_at || b?.logDate || b?.log_date || '');
        return tb.localeCompare(ta);
    });
    const byKey = new Map();
    for (const doc of sorted) {
        const key = getDailyLogDedupKey(doc);
        const docHits = Math.max(1, Number(doc?.hitCount ?? doc?.hit_count) || 1);
        const existing = byKey.get(key);
        if (!existing) {
            byKey.set(key, { ...doc, aggregatedHits: docHits });
        } else {
            existing.aggregatedHits += docHits;
        }
    }
    return Array.from(byKey.values());
}

export async function getRecentLogsData(cfgInput = null, { limit = 60, eventType = 'all', fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const rawDocs = await queryDocs(cfg, {
        from: [{ collectionId: 'feature_logs' }],
        orderBy: [{ field: { fieldPath: 'logDate' }, direction: 'DESCENDING' }],
        limit: 200
    }, fetchImpl);

    const uniqueDocs = deduplicateDailyLogDocs(rawDocs);
    const filtered = eventType && eventType !== 'all'
        ? uniqueDocs.filter(d => (d.eventType ?? d.event_type) === eventType)
        : uniqueDocs;
    const capped = Math.max(1, Math.min(100, Number(limit) || 60));

    return {
        configured: true,
        rawCount: uniqueDocs.length,
        rawDocs: uniqueDocs,
        items: filtered.slice(0, capped).map(sanitizeFeatureLogEntry)
    };
}

let cachedSnapshot = null;
let lastSnapshotAtMs = 0;
const STATS_CACHE_MS = 30 * 1000;

export function clearStatsCacheForTest() {
    cachedSnapshot = null;
    lastSnapshotAtMs = 0;
}

export async function getFullStatsSnapshot(cfgInput = null, { nowMs = Date.now(), fetchImpl = fetch, forceRefresh = false } = {}) {
    const staleByWrite = Math.max(getLastActivityWriteMs(), getLastTelemetryWriteMs()) > lastSnapshotAtMs;
    const minForceRefreshGapPassed = (nowMs - lastSnapshotAtMs) >= 3000;
    const allowRefresh = Boolean(forceRefresh && minForceRefreshGapPassed);
    if (!allowRefresh && cachedSnapshot && !staleByWrite && (nowMs - lastSnapshotAtMs < STATS_CACHE_MS)) {
        return { ...cachedSnapshot, cached: true };
    }

    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const meta = getVietnamDateMeta(nowMs);

    const [traffic, lbRes, logsRes] = await Promise.all([
        getTrafficData(cfg, { nowMs, fetchImpl }),
        getLeaderboardData(cfg, { limit: 10, fetchImpl }),
        getRecentLogsData(cfg, { limit: 100, fetchImpl })
    ]);

    const userProfileByAlias = new Map();
    for (const u of (lbRes.items || [])) {
        if (u?.alias) {
            userProfileByAlias.set(u.alias, {
                display_name: u.display_name || null,
                username: u.username || null
            });
        }
    }

    const enrichedLogs = (logsRes.items || []).map((item) => {
        const metaUser = userProfileByAlias.get(item.user_alias);
        return {
            ...item,
            user_display: metaUser?.display_name || metaUser?.username || item.user_alias,
            user_handle: metaUser?.username || null
        };
    });

    const snapshot = {
        ok: true,
        cached: false,
        configured: true,
        generatedAt: new Date(nowMs).toISOString(),
        vnDate: meta.day,
        overview: lbRes.summary || {
            total_users: (lbRes.items || []).length,
            logged_users: 0,
            guest_users: 0,
            best_streak: 0,
            best_holder: null
        },
        traffic,
        leaderboard: (lbRes.items || []).slice(0, 5),
        recentMembers: Array.isArray(lbRes.recentMembers) ? lbRes.recentMembers : [],
        insights: aggregateLogInsights(logsRes.rawDocs || [], lbRes.envUsers || lbRes.items || []),
        recentLogs: enrichedLogs
    };

    cachedSnapshot = snapshot;
    lastSnapshotAtMs = nowMs;
    return snapshot;
}
