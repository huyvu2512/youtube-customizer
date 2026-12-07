import test from 'node:test';
import assert from 'node:assert/strict';
import {
    setFirebaseConfigForTest,
    resetTelemetryRuntimeForTest,
    isFirebaseConfigured,
    getVietnamDateParts,
    diffDaysYmd,
    addDaysYmd,
    toFirestoreFields,
    fromFirestoreDoc,
    computeNextStreak,
    buildSanitizedConfigJson,
    getOrCreatePersistentGuestId,
    resolveUserIdentity,
    extractAccountInfoFromMenuPayload,
    syncSessionStart,
    trackFeatureEvent,
    flushTelemetryQueue,
    runCompactionIfNeeded,
    fetchLeaderboardTop5,
    fetchTrafficOverview
} from '../src/analytics/firebaseClient.js';

function createMemoryStorage() {
    const store = new Map();
    return {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(String(k), String(v)); },
        removeItem(k) { store.delete(String(k)); },
        clear() { store.clear(); }
    };
}

function createMockIndexedDb() {
    const dbStore = new Map();
    return {
        open() {
            const req = {
                result: {
                    objectStoreNames: { contains: () => true },
                    createObjectStore() {},
                    close() {},
                    transaction() {
                        const tx = {
                            oncomplete: null,
                            onerror: null,
                            objectStore() {
                                return {
                                    get(key) {
                                        const getReq = { result: dbStore.get(key) ?? null, onsuccess: null, onerror: null };
                                        queueMicrotask(() => getReq.onsuccess?.());
                                        return getReq;
                                    },
                                    put(val, key) {
                                        dbStore.set(key, val);
                                        queueMicrotask(() => tx.oncomplete?.());
                                    }
                                };
                            }
                        };
                        return tx;
                    }
                },
                onupgradeneeded: null,
                onsuccess: null,
                onerror: null
            };
            queueMicrotask(() => req.onsuccess?.());
            return req;
        },
        _dump: dbStore
    };
}

test('Vietnam UTC+7 date conversion and 7-day slot rotation align accurately', () => {
    // 2026-12-07 17:05:00 UTC === 2026-12-08 00:05:00 VN
    const utcMs = Date.parse('2026-12-07T17:05:00.000Z');
    const parts = getVietnamDateParts(utcMs);
    assert.equal(parts.day, '2026-12-08');
    assert.equal(parts.month, '2026-12');
    assert.equal(parts.year, 2026);
    assert.equal(parts.monthNum, 12);
    assert.equal(parts.monthIndex, 2026 * 12 + 12);

    const sevenDaysLater = getVietnamDateParts(utcMs + 7 * 86400 * 1000);
    assert.equal(sevenDaysLater.day, '2026-12-15');
    // Day 8 wraps cleanly back onto Day 1's slot
    assert.equal(sevenDaysLater.daySlot, parts.daySlot);

    assert.equal(diffDaysYmd('2026-12-07', '2026-12-08'), 1);
    assert.equal(diffDaysYmd('2026-12-06', '2026-12-08'), 2);
    assert.equal(addDaysYmd('2026-12-08', -6), '2026-12-02');
});

test('computeNextStreak tracks same day, consecutive day, and gaps properly', () => {
    const first = computeNextStreak(null, '2026-12-08');
    assert.deepEqual(first, { current_streak: 1, best_streak: 1, last_active_date: '2026-12-08' });

    const sameDay = computeNextStreak({ current_streak: 4, best_streak: 7, last_active_date: '2026-12-08' }, '2026-12-08');
    assert.deepEqual(sameDay, { current_streak: 4, best_streak: 7, last_active_date: '2026-12-08' });

    const nextDay = computeNextStreak({ current_streak: 7, best_streak: 7, last_active_date: '2026-12-08' }, '2026-12-09');
    assert.deepEqual(nextDay, { current_streak: 8, best_streak: 8, last_active_date: '2026-12-09' });

    const broken = computeNextStreak({ current_streak: 8, best_streak: 10, last_active_date: '2026-12-09' }, '2026-12-11');
    assert.deepEqual(broken, { current_streak: 1, best_streak: 10, last_active_date: '2026-12-11' });
});

test('buildSanitizedConfigJson excludes personal AI API keys and URLs', () => {
    const json = buildSanitizedConfigJson({
        hideShorts: true,
        columns: 4,
        aiProvider: 'gemini',
        aiApiKey: 'AIzaSecretPersonalKey999',
        aiCustomBaseUrl: 'https://private-proxy.internal/v1',
        aiCustomModel: 'secret-model',
        chatOverlay: 'danmaku'
    });
    assert.equal(json.includes('AIzaSecretPersonalKey999'), false);
    assert.equal(json.includes('private-proxy.internal'), false);
    assert.equal(json.includes('secret-model'), false);
    assert.equal(json.includes('chatOverlay'), false);
    assert.equal(JSON.parse(json).hideShorts, true);
    assert.equal(JSON.parse(json).columns, 4);
});

test('Guest identity persists across localStorage & IndexedDB, and YouTube login links guest without cookies', async () => {
    const prevLS = globalThis.localStorage;
    const prevIdb = globalThis.indexedDB;
    const prevWin = globalThis.window;

    globalThis.localStorage = createMemoryStorage();
    globalThis.indexedDB = createMockIndexedDb();
    globalThis.window = { ytcfg: { get: (k) => (k === 'LOGGED_IN' ? false : null) } };

    try {
        const g1 = await getOrCreatePersistentGuestId();
        assert.match(g1, /^guest_[a-zA-Z0-9_-]{8,48}$/);

        // Simulate clearing localStorage only -> IndexedDB recovers the exact same guest ID
        globalThis.localStorage.clear();
        const g2 = await getOrCreatePersistentGuestId();
        assert.equal(g2, g1);

        // Logged-out identity uses guest profile
        const guestIdentity = await resolveUserIdentity();
        assert.equal(guestIdentity.is_guest, true);
        assert.equal(guestIdentity.user_id, g1);

        // Signed-in YouTube account produces stable yt_<hex16> ID and links prior guest ID
        globalThis.window = {
            ytcfg: {
                get: (k) => ({ LOGGED_IN: true, DATASYNC_ID: 'channel_datasync_12345' }[k] ?? null)
            }
        };
        const ytIdentity = await resolveUserIdentity();
        assert.equal(ytIdentity.is_guest, false);
        assert.match(ytIdentity.user_id, /^yt_[a-f0-9]{16}$/);
        assert.equal(ytIdentity.linked_guest_id, g1);

        const extracted = extractAccountInfoFromMenuPayload({
            actions: [{
                openPopupAction: {
                    popup: {
                        multiPageMenuRenderer: {
                            header: {
                                activeAccountHeaderRenderer: {
                                    accountName: { simpleText: 'Huy Vu' },
                                    channelHandle: { runs: [{ text: '@huyvu2512' }] }
                                }
                            }
                        }
                    }
                }
            }]
        });
        assert.deepEqual(extracted, { displayName: 'Huy Vu', username: '@huyvu2512' });
    } finally {
        globalThis.localStorage = prevLS;
        globalThis.indexedDB = prevIdb;
        globalThis.window = prevWin;
    }
});

test('Firestore telemetry sync, debounced batch logging, 7-day rotation, and month rollover work end-to-end', async () => {
    const prevLS = globalThis.localStorage;
    const prevIdb = globalThis.indexedDB;
    const prevWin = globalThis.window;
    const prevFetch = globalThis.fetch;

    globalThis.localStorage = createMemoryStorage();
    globalThis.indexedDB = createMockIndexedDb();
    globalThis.window = { ytcfg: { get: () => false } };

    // In-memory mock Firestore store
    const mockDb = {
        users: new Map(),
        feature_logs: new Map(),
        traffic_daily: new Map([
            ['2026-01-01', {
                name: 'projects/test-proj/databases/(default)/documents/traffic_daily/2026-01-01',
                fields: toFirestoreFields({
                    day: '2026-01-01', month: '2026-01', year: 2026, month_index: 2026 * 12 + 1,
                    active_users: 10, guest_users: 4, logged_users: 6, sessions: 14, events_count: 35
                })
            }],
            ['2026-01-31', {
                name: 'projects/test-proj/databases/(default)/documents/traffic_daily/2026-01-31',
                fields: toFirestoreFields({
                    day: '2026-01-31', month: '2026-01', year: 2026, month_index: 2026 * 12 + 1,
                    active_users: 20, guest_users: 8, logged_users: 12, sessions: 26, events_count: 65
                })
            }]
        ]),
        traffic_monthly: new Map(),
        stats: new Map([
            ['compaction_meta', {
                name: 'projects/test-proj/databases/(default)/documents/stats/compaction_meta',
                fields: toFirestoreFields({ last_log_cleanup_date: '2026-01-31', last_rolled_month: '2026-01' })
            }]
        ])
    };

    // Seed old feature logs from > 7 days ago and recent logs within 7 days
    mockDb.feature_logs.set('old_log_1', {
        name: 'projects/test-proj/databases/(default)/documents/feature_logs/old_log_1',
        fields: toFirestoreFields({ log_date: '2026-01-20', day_slot: 0, feature_key: 'hideShorts' })
    });
    mockDb.feature_logs.set('recent_log_1', {
        name: 'projects/test-proj/databases/(default)/documents/feature_logs/recent_log_1',
        fields: toFirestoreFields({ log_date: '2026-01-30', day_slot: 3, feature_key: 'hideShorts' })
    });

    const commits = [];
    globalThis.fetch = async (url, init = {}) => {
        const body = init.body ? JSON.parse(init.body) : null;

        if (url.includes(':commit')) {
            commits.push(body);
            for (const w of body.writes || []) {
                if (w.delete) {
                    const [, col, id] = w.delete.match(/documents\/([^/]+)\/([^/]+)$/) || [];
                    mockDb[col]?.delete(id);
                } else if (w.update) {
                    const [, col, id] = w.update.name.match(/documents\/([^/]+)\/([^/]+)$/) || [];
                    const prevDoc = mockDb[col]?.get(id);
                    if (w.currentDocument?.exists === true && !prevDoc) {
                        return { ok: false, status: 400, json: async () => ({ error: { status: 'FAILED_PRECONDITION' } }) };
                    }
                    if (w.currentDocument?.exists === false && prevDoc) {
                        return { ok: false, status: 409, json: async () => ({ error: { status: 'ALREADY_EXISTS' } }) };
                    }
                    const merged = Object.assign(
                        {},
                        prevDoc ? fromFirestoreDoc(prevDoc) : {},
                        fromFirestoreDoc({ fields: w.update.fields || {} })
                    );
                    delete merged._id;
                    for (const tr of w.updateTransforms || []) {
                        if (tr.increment) {
                            merged[tr.fieldPath] = (Number(merged[tr.fieldPath]) || 0) + Number(tr.increment.integerValue || 0);
                        } else if (tr.setToServerValue) {
                            merged[tr.fieldPath] = { __timestampValue: '2026-02-01T00:05:00.000Z' };
                        }
                    }
                    mockDb[col]?.set(id, { name: w.update.name, fields: toFirestoreFields(merged) });
                }
            }
            return { ok: true, status: 200, json: async () => ({ writeResults: [] }) };
        }

        if (url.includes(':runQuery')) {
            const q = body.structuredQuery;
            const colId = q.from[0].collectionId;
            const docs = Array.from(mockDb[colId]?.values() || []);
            if (colId === 'feature_logs' && q.where?.fieldFilter?.op === 'LESS_THAN') {
                const cutoff = q.where.fieldFilter.value.stringValue;
                const matched = docs.filter(d => d.fields.log_date.stringValue < cutoff);
                return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
            }
            if (colId === 'traffic_daily' && q.where?.fieldFilter?.op === 'LESS_THAN') {
                const targetIdx = Number(q.where.fieldFilter.value.integerValue);
                const matched = docs.filter(d => Number(d.fields.month_index.integerValue) < targetIdx);
                return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
            }
            if (colId === 'users') {
                const matched = docs
                    .filter(d => d.fields.hide_on_leaderboard?.booleanValue === false)
                    .sort((a, b) => Number(b.fields.current_streak.integerValue) - Number(a.fields.current_streak.integerValue))
                    .slice(0, q.limit || 5);
                return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
            }
            if (colId === 'traffic_monthly') {
                const targetYear = Number(q.where.fieldFilter.value.integerValue);
                const matched = docs.filter(d => Number(d.fields.year.integerValue) === targetYear);
                return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
            }
            return { ok: true, status: 200, json: async () => [] };
        }

        const docMatch = url.match(/documents\/([^/]+)\/([^?]+)/);
        if (docMatch) {
            const col = docMatch[1];
            const id = decodeURIComponent(docMatch[2]);
            const doc = mockDb[col]?.get(id);
            if (!doc) return { ok: false, status: 404, json: async () => ({ error: { code: 404 } }) };
            return { ok: true, status: 200, json: async () => doc };
        }

        return { ok: false, status: 404, json: async () => ({}) };
    };

    try {
        resetTelemetryRuntimeForTest();
        setFirebaseConfigForTest({ apiKey: 'test-key', projectId: 'test-proj' });
        assert.equal(isFirebaseConfigured(), true);

        // Day 2026-02-01 VN morning (2026-01-31 17:10 UTC)
        const feb1VnMs = Date.parse('2026-01-31T17:10:00.000Z');
        const profile = await syncSessionStart(feb1VnMs);
        assert.ok(profile);
        assert.equal(profile.current_streak, 1);
        assert.equal(mockDb.users.size, 1);
        assert.equal(mockDb.traffic_daily.has('2026-02-01'), true);

        // Toggle events batched & flushed on 2026-02-01
        trackFeatureEvent('toggle_on', 'hideShorts', '1', feb1VnMs);
        trackFeatureEvent('action', 'columns', '4', feb1VnMs);
        const flushed = await flushTelemetryQueue();
        assert.equal(flushed, true);
        assert.equal(profile.total_toggles, 1);

        // Run compaction: deletes >7d log ('old_log_1'), rolls up 2026-01 daily docs into traffic_monthly/2026-01, deletes 2026-01 daily docs
        const compRes = await runCompactionIfNeeded(feb1VnMs, { force: true });
        assert.equal(compRes.deletedLogs, 1);
        assert.equal(mockDb.feature_logs.has('old_log_1'), false);
        assert.equal(mockDb.feature_logs.has('recent_log_1'), true);

        assert.equal(compRes.rolledMonths, 1);
        assert.equal(compRes.deletedDailyDocs, 2);
        assert.equal(mockDb.traffic_daily.has('2026-01-01'), false);
        assert.equal(mockDb.traffic_daily.has('2026-01-31'), false);
        assert.equal(mockDb.traffic_daily.has('2026-02-01'), true);

        const janSummary = fromFirestoreDoc(mockDb.traffic_monthly.get('2026-01'));
        assert.equal(janSummary.finalized, true);
        assert.equal(janSummary.avg_dau, 15);
        assert.equal(janSummary.peak_dau, 20);
        assert.equal(janSummary.total_sessions, 40);
        assert.equal(janSummary.total_events, 100);

        const top5 = await fetchLeaderboardTop5({ force: true });
        assert.equal(top5.length, 1);
        assert.equal(top5[0].current_streak, 1);

        const overview = await fetchTrafficOverview(feb1VnMs, { force: true });
        assert.equal(overview.today.day, '2026-02-01');
        assert.equal(overview.today.active_users, 1);
        assert.equal(overview.year.year, 2026);
        assert.ok(overview.year.total_sessions >= 40);
    } finally {
        resetTelemetryRuntimeForTest();
        setFirebaseConfigForTest(null);
        globalThis.localStorage = prevLS;
        globalThis.indexedDB = prevIdb;
        globalThis.window = prevWin;
        globalThis.fetch = prevFetch;
    }
});
