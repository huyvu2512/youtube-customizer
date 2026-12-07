// ==========================================================================
// SHARED FIRESTORE TELEMETRY AGGREGATOR FOR WEB & /API ENDPOINTS
// ==========================================================================

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;

export function getVnDateMeta(nowMs = Date.now()) {
    const vn = new Date(Number(nowMs) + VN_OFFSET_MS);
    const iso = vn.toISOString();
    return {
        day: iso.slice(0, 10),
        month: iso.slice(0, 7),
        year: vn.getUTCFullYear(),
        epochDay: Math.floor((Number(nowMs) + VN_OFFSET_MS) / DAY_MS)
    };
}

export function decodeFirestoreValue(v) {
    if (!v || typeof v !== 'object') return null;
    if ('nullValue' in v) return null;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('stringValue' in v) return String(v.stringValue);
    if ('timestampValue' in v) return String(v.timestampValue);
    if ('arrayValue' in v) return (v.arrayValue?.values || []).map(decodeFirestoreValue);
    if ('mapValue' in v) {
        const out = {};
        for (const [k, fv] of Object.entries(v.mapValue?.fields || {})) {
            out[k] = decodeFirestoreValue(fv);
        }
        return out;
    }
    return null;
}

export function decodeFirestoreDoc(doc) {
    if (!doc || typeof doc !== 'object') return null;
    const out = { _id: typeof doc.name === 'string' ? doc.name.split('/').pop() : '' };
    for (const [k, fv] of Object.entries(doc.fields || {})) {
        out[k] = decodeFirestoreValue(fv);
    }
    return out;
}

export function resolveEnvFirebaseConfig(override = null) {
    if (override && override.projectId) return override;
    const env = typeof process !== 'undefined' && process.env ? process.env : {};
    return {
        apiKey: env.YTC_FIREBASE_API_KEY || env.FIREBASE_API_KEY || '',
        projectId: env.YTC_FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID || ''
    };
}

function getBaseUrl(cfg) {
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents`;
}

function withOptionalKey(url, cfg) {
    if (!cfg.apiKey) return url;
    return `${url}${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(cfg.apiKey)}`;
}

async function fetchDoc(cfg, collection, docId, fetchImpl = fetch) {
    const url = withOptionalKey(`${getBaseUrl(cfg)}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`, cfg);
    const res = await fetchImpl(url);
    if (!res.ok) return null;
    const json = await res.json();
    return decodeFirestoreDoc(json);
}

async function queryDocs(cfg, structuredQuery, fetchImpl = fetch) {
    const url = withOptionalKey(`${getBaseUrl(cfg)}:runQuery`, cfg);
    const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery })
    });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    const docs = [];
    for (const row of rows) {
        if (row && row.document) docs.push(decodeFirestoreDoc(row.document));
    }
    return docs;
}

export function maskUserAlias(userId) {
    const id = String(userId || '');
    if (id.startsWith('yt_')) return `YT-${id.slice(3, 7).toUpperCase()}`;
    if (id.startsWith('guest_')) return `Guest-${id.slice(-4).toUpperCase()}`;
    return 'Viewer';
}

export function sanitizeLeaderboardEntry(doc, rank) {
    const isGuest = Boolean(doc.is_guest);
    return {
        rank,
        alias: maskUserAlias(doc.user_id || doc._id),
        display_name: doc.display_name || (isGuest ? 'Guest' : 'YouTube User'),
        username: doc.username || '',
        is_guest: isGuest,
        current_streak: Number(doc.current_streak) || 1,
        best_streak: Number(doc.best_streak) || 1,
        total_sessions: Number(doc.total_sessions) || 1,
        total_toggles: Number(doc.total_toggles) || 0,
        app_version: doc.app_version || '',
        platform: doc.platform || '',
        last_active_date: doc.last_active_date || ''
    };
}

export function sanitizeFeatureLogEntry(doc) {
    return {
        id: doc._id || '',
        user_alias: maskUserAlias(doc.user_id),
        log_date: doc.log_date || '',
        day_slot: Number(doc.day_slot) || 0,
        event_type: doc.event_type || 'action',
        feature_key: doc.feature_key || '',
        detail_value: doc.detail_value || '',
        app_version: doc.app_version || '',
        created_at: doc.created_at || ''
    };
}

export function aggregateLogInsights(rawLogs, topUsers) {
    const featureMap = new Map();
    const versionMap = new Map();
    const platformMap = new Map();

    for (const log of rawLogs) {
        const key = String(log.feature_key || '').trim();
        if (key && key !== 'youtube_session') {
            if (!featureMap.has(key)) {
                featureMap.set(key, { feature_key: key, toggle_on: 0, toggle_off: 0, actions: 0, total: 0 });
            }
            const entry = featureMap.get(key);
            if (log.event_type === 'toggle_on') entry.toggle_on++;
            else if (log.event_type === 'toggle_off') entry.toggle_off++;
            else entry.actions++;
            entry.total++;
        }
        const ver = String(log.app_version || '').trim();
        if (ver) versionMap.set(ver, (versionMap.get(ver) || 0) + 1);
    }

    for (const u of topUsers) {
        const plat = String(u.platform || '').trim();
        if (plat) platformMap.set(plat, (platformMap.get(plat) || 0) + 1);
        const ver = String(u.app_version || '').trim();
        if (ver && !versionMap.has(ver)) versionMap.set(ver, 1);
    }

    const features = Array.from(featureMap.values())
        .sort((a, b) => b.total - a.total)
        .slice(0, 12);

    const versions = Array.from(versionMap.entries())
        .map(([version, count]) => ({ version, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

    const platforms = Array.from(platformMap.entries())
        .map(([platform, count]) => ({ platform, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

    return { features, versions, platforms };
}

export async function getLeaderboardData(cfgInput = null, { limit = 5, fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    if (!cfg.projectId) {
        return { configured: false, items: [] };
    }
    const cappedLimit = Math.max(1, Math.min(10, Number(limit) || 5));
    const docs = await queryDocs(cfg, {
        from: [{ collectionId: 'users' }],
        where: {
            fieldFilter: {
                field: { fieldPath: 'hide_on_leaderboard' },
                op: 'EQUAL',
                value: { booleanValue: false }
            }
        },
        orderBy: [
            { field: { fieldPath: 'current_streak' }, direction: 'DESCENDING' },
            { field: { fieldPath: 'best_streak' }, direction: 'DESCENDING' }
        ],
        limit: cappedLimit
    }, fetchImpl);

    return {
        configured: true,
        items: docs.map((d, idx) => sanitizeLeaderboardEntry(d, idx + 1))
    };
}

export async function getTrafficData(cfgInput = null, { nowMs = Date.now(), fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const meta = getVnDateMeta(nowMs);
    if (!cfg.projectId) {
        return {
            configured: false,
            today: { day: meta.day, active_users: 0, guest_users: 0, logged_users: 0, sessions: 0, events_count: 0 },
            month: { month: meta.month, mau: 0, avg_dau: 0, peak_dau: 0, total_sessions: 0, total_events: 0 },
            year: { year: meta.year, total_sessions: 0, total_events: 0, months_recorded: 0 },
            daily: [],
            monthly: []
        };
    }

    const [todayDoc, dailyDocs, monthlyDocs] = await Promise.all([
        fetchDoc(cfg, 'traffic_daily', meta.day, fetchImpl),
        queryDocs(cfg, {
            from: [{ collectionId: 'traffic_daily' }],
            orderBy: [{ field: { fieldPath: 'day' }, direction: 'ASCENDING' }],
            limit: 35
        }, fetchImpl),
        queryDocs(cfg, {
            from: [{ collectionId: 'traffic_monthly' }],
            orderBy: [{ field: { fieldPath: 'month' }, direction: 'DESCENDING' }],
            limit: 24
        }, fetchImpl)
    ]);

    const sortedMonthly = monthlyDocs.slice().sort((a, b) => String(a.month).localeCompare(String(b.month)));
    const currentMonthDoc = sortedMonthly.find(m => m.month === meta.month) || null;
    const yearMonths = sortedMonthly.filter(m => Number(m.year) === meta.year);

    let yearlySessions = 0;
    let yearlyEvents = 0;
    let peakMonthDau = 0;
    for (const m of yearMonths) {
        yearlySessions += Number(m.total_sessions) || 0;
        yearlyEvents += Number(m.total_events) || 0;
        if ((Number(m.peak_dau) || 0) > peakMonthDau) peakMonthDau = Number(m.peak_dau) || 0;
    }

    // Tính trung bình & đỉnh DAU hiện tại nếu tháng hiện tại chưa finalized
    const currentMonthDailies = dailyDocs.filter(d => d.month === meta.month);
    let sumMonthDau = 0;
    let maxMonthDau = 0;
    for (const d of currentMonthDailies) {
        const val = Number(d.active_users) || 0;
        sumMonthDau += val;
        if (val > maxMonthDau) maxMonthDau = val;
    }

    return {
        configured: true,
        today: {
            day: meta.day,
            active_users: Number(todayDoc?.active_users) || 0,
            guest_users: Number(todayDoc?.guest_users) || 0,
            logged_users: Number(todayDoc?.logged_users) || 0,
            sessions: Number(todayDoc?.sessions) || 0,
            events_count: Number(todayDoc?.events_count) || 0
        },
        month: {
            month: meta.month,
            mau: Number(currentMonthDoc?.mau) || 0,
            avg_dau: currentMonthDailies.length > 0 ? Math.round(sumMonthDau / currentMonthDailies.length) : (Number(currentMonthDoc?.avg_dau) || 0),
            peak_dau: Math.max(maxMonthDau, Number(currentMonthDoc?.peak_dau) || 0),
            total_sessions: Number(currentMonthDoc?.total_sessions) || 0,
            total_events: Number(currentMonthDoc?.total_events) || 0,
            finalized: Boolean(currentMonthDoc?.finalized)
        },
        year: {
            year: meta.year,
            total_sessions: yearlySessions,
            total_events: yearlyEvents,
            months_recorded: yearMonths.length,
            peak_dau: peakMonthDau
        },
        daily: dailyDocs.map(d => ({
            day: d.day,
            month: d.month,
            active_users: Number(d.active_users) || 0,
            guest_users: Number(d.guest_users) || 0,
            logged_users: Number(d.logged_users) || 0,
            sessions: Number(d.sessions) || 0,
            events_count: Number(d.events_count) || 0
        })),
        monthly: sortedMonthly.map(m => ({
            month: m.month,
            year: Number(m.year) || 2026,
            mau: Number(m.mau) || 0,
            avg_dau: Number(m.avg_dau) || 0,
            peak_dau: Number(m.peak_dau) || 0,
            total_sessions: Number(m.total_sessions) || 0,
            total_events: Number(m.total_events) || 0,
            finalized: Boolean(m.finalized)
        }))
    };
}

export async function getRecentLogsData(cfgInput = null, { limit = 60, eventType = 'all', fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    if (!cfg.projectId) {
        return { configured: false, rawCount: 0, items: [], insights: { features: [], versions: [], platforms: [] } };
    }
    const rawDocs = await queryDocs(cfg, {
        from: [{ collectionId: 'feature_logs' }],
        orderBy: [{ field: { fieldPath: 'log_date' }, direction: 'DESCENDING' }],
        limit: 200
    }, fetchImpl);

    const sorted = rawDocs.slice().sort((a, b) => String(b.created_at || b.log_date).localeCompare(String(a.created_at || a.log_date)));
    const filtered = eventType && eventType !== 'all'
        ? sorted.filter(d => d.event_type === eventType)
        : sorted;
    const capped = Math.max(1, Math.min(100, Number(limit) || 60));

    return {
        configured: true,
        rawCount: rawDocs.length,
        rawDocs,
        items: filtered.slice(0, capped).map(sanitizeFeatureLogEntry)
    };
}

export async function getFullStatsSnapshot(cfgInput = null, { nowMs = Date.now(), fetchImpl = fetch } = {}) {
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const meta = getVnDateMeta(nowMs);
    if (!cfg.projectId) {
        return {
            ok: false,
            configured: false,
            generatedAt: new Date(nowMs).toISOString(),
            traffic: await getTrafficData(cfg, { nowMs, fetchImpl }),
            leaderboard: [],
            insights: { features: [], versions: [], platforms: [] },
            recentLogs: []
        };
    }

    const [traffic, lbRes, logsRes] = await Promise.all([
        getTrafficData(cfg, { nowMs, fetchImpl }),
        getLeaderboardData(cfg, { limit: 10, fetchImpl }),
        getRecentLogsData(cfg, { limit: 50, fetchImpl })
    ]);

    const insights = aggregateLogInsights(logsRes.rawDocs || [], lbRes.items || []);

    return {
        ok: true,
        configured: true,
        generatedAt: new Date(nowMs).toISOString(),
        vnDate: meta.day,
        traffic,
        leaderboard: (lbRes.items || []).slice(0, 5),
        insights,
        recentLogs: logsRes.items || []
    };
}
