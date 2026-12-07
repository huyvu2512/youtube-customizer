import test from 'node:test';
import assert from 'node:assert/strict';
import {
    setTelemetryApiUrlForTest,
    resetTelemetryRuntimeForTest,
    isTelemetryConfigured,
    getVietnamDateParts,
    diffDaysYmd,
    addDaysYmd,
    buildSanitizedConfigJson,
    getOrCreatePersistentGuestId,
    resolveUserIdentity,
    extractAccountInfoFromMenuPayload,
    syncSessionStart,
    trackFeatureEvent,
    flushTelemetryQueue
} from '../src/analytics/firebaseClient.js';
import {
    toFirestoreFields,
    decodeFirestoreDoc
} from '../web/lib/firestoreRest.js';
import {
    computeNextStreak,
    collectTelemetryPayload,
    runCompactionIfNeeded
} from '../web/lib/collectService.js';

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
        }
    };
}

test('Vietnam UTC+7 date conversion and 7-day slot rotation align accurately', () => {
    const utcMs = Date.parse('2026-12-07T17:05:00.000Z');
    const parts = getVietnamDateParts(utcMs);
    assert.equal(parts.day, '2026-12-08');
    assert.equal(parts.month, '2026-12');
    assert.equal(parts.year, 2026);
    assert.equal(parts.monthNum, 12);
    assert.equal(parts.monthIndex, 2026 * 12 + 12);

    const sevenDaysLater = getVietnamDateParts(utcMs + 7 * 86400 * 1000);
    assert.equal(sevenDaysLater.day, '2026-12-15');
    assert.equal(sevenDaysLater.daySlot, parts.daySlot);

    assert.equal(diffDaysYmd('2026-12-07', '2026-12-08'), 1);
    assert.equal(diffDaysYmd('2026-12-06', '2026-12-08'), 2);
    assert.equal(addDaysYmd('2026-12-08', -6), '2026-12-02');
});

test('computeNextStreak tracks same day, consecutive day, and gaps properly', () => {
    assert.deepEqual(computeNextStreak(null, '2026-12-08'), {
        current_streak: 1, best_streak: 1, last_active_date: '2026-12-08'
    });
    assert.deepEqual(computeNextStreak({ current_streak: 4, best_streak: 7, last_active_date: '2026-12-08' }, '2026-12-08'), {
        current_streak: 4, best_streak: 7, last_active_date: '2026-12-08'
    });
    assert.deepEqual(computeNextStreak({ current_streak: 7, best_streak: 7, last_active_date: '2026-12-08' }, '2026-12-09'), {
        current_streak: 8, best_streak: 8, last_active_date: '2026-12-09'
    });
    assert.deepEqual(computeNextStreak({ current_streak: 8, best_streak: 10, last_active_date: '2026-12-09' }, '2026-12-11'), {
        current_streak: 1, best_streak: 10, last_active_date: '2026-12-11'
    });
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
    globalThis.window = { ytcfg: { get: () => false } };

    try {
        const g1 = await getOrCreatePersistentGuestId();
        assert.match(g1, /^guest_[a-zA-Z0-9_-]{8,48}$/);

        globalThis.localStorage.clear();
        const g2 = await getOrCreatePersistentGuestId();
        assert.equal(g2, g1);

        const guestIdentity = await resolveUserIdentity();
        assert.equal(guestIdentity.is_guest, true);
        assert.equal(guestIdentity.user_id, g1);

        globalThis.window = {
            ytcfg: { get: (k) => ({ LOGGED_IN: true, DATASYNC_ID: 'channel_datasync_12345' }[k] ?? null) }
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

test('Userscript telemetry client posts exclusively to web /api/collect with zero direct DB URLs', async () => {
    const prevLS = globalThis.localStorage;
    const prevIdb = globalThis.indexedDB;
    const prevWin = globalThis.window;
    const prevFetch = globalThis.fetch;

    globalThis.localStorage = createMemoryStorage();
    globalThis.indexedDB = createMockIndexedDb();
    globalThis.window = { ytcfg: { get: () => false } };

    const postedUrls = [];
    const payloads = [];
    globalThis.fetch = async (url, init = {}) => {
        postedUrls.push(url);
        payloads.push(JSON.parse(init.body));
        return {
            ok: true,
            status: 200,
            json: async () => ({
                ok: true,
                profile: {
                    user_id: payloads[payloads.length - 1]?.user?.user_id,
                    is_guest: true,
                    display_name: 'Guest',
                    username: '',
                    current_streak: 3,
                    best_streak: 5,
                    last_active_date: '2026-02-01',
                    total_sessions: 4,
                    total_toggles: 2,
                    day: '2026-02-01',
                    month: '2026-02'
                }
            })
        };
    };

    try {
        resetTelemetryRuntimeForTest();
        setTelemetryApiUrlForTest('https://youtube.huyvu2512.io.vn/api/collect');
        assert.equal(isTelemetryConfigured(), true);

        const feb1VnMs = Date.parse('2026-01-31T17:10:00.000Z');
        const profile = await syncSessionStart(feb1VnMs);
        assert.equal(profile.current_streak, 3);

        trackFeatureEvent('toggle_on', 'hideShorts', '1', feb1VnMs);
        trackFeatureEvent('action', 'columns', '4', feb1VnMs);
        const flushed = await flushTelemetryQueue();
        assert.equal(flushed, true);

        assert.equal(postedUrls.length, 2);
        assert.ok(postedUrls.every(u => u === 'https://youtube.huyvu2512.io.vn/api/collect'));
        assert.equal(payloads[0].type, 'session_start');
        assert.equal(payloads[1].type, 'events_batch');
        assert.equal(payloads[1].events.length, 2);
    } finally {
        resetTelemetryRuntimeForTest();
        setTelemetryApiUrlForTest(null);
        globalThis.localStorage = prevLS;
        globalThis.indexedDB = prevIdb;
        globalThis.window = prevWin;
        globalThis.fetch = prevFetch;
    }
});

test('Server collectService handles session upsert, event batches, 7-day rotation, and month rollover', async () => {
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

    mockDb.feature_logs.set('old_log_1', {
        name: 'projects/test-proj/databases/(default)/documents/feature_logs/old_log_1',
        fields: toFirestoreFields({ log_date: '2026-01-20', day_slot: 0, feature_key: 'hideShorts' })
    });
    mockDb.feature_logs.set('recent_log_1', {
        name: 'projects/test-proj/databases/(default)/documents/feature_logs/recent_log_1',
        fields: toFirestoreFields({ log_date: '2026-01-30', day_slot: 3, feature_key: 'hideShorts' })
    });

    const mockFetch = async (url, init = {}) => {
        const body = init.body ? JSON.parse(init.body) : null;
        if (url.includes(':commit')) {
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
                        prevDoc ? decodeFirestoreDoc(prevDoc) : {},
                        decodeFirestoreDoc({ fields: w.update.fields || {} })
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
            if (colId === 'feature_logs') {
                const cutoff = q.where.fieldFilter.value.stringValue;
                const matched = docs.filter(d => d.fields.log_date.stringValue < cutoff);
                return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
            }
            if (colId === 'traffic_daily') {
                const targetIdx = Number(q.where.fieldFilter.value.integerValue);
                const matched = docs.filter(d => Number(d.fields.month_index.integerValue) < targetIdx);
                return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
            }
            return { ok: true, status: 200, json: async () => [] };
        }
        const docMatch = url.match(/documents\/([^/]+)\/([^?]+)/);
        if (docMatch) {
            const doc = mockDb[docMatch[1]]?.get(decodeURIComponent(docMatch[2]));
            if (!doc) return { ok: false, status: 404, json: async () => ({}) };
            return { ok: true, status: 200, json: async () => doc };
        }
        return { ok: false, status: 404, json: async () => ({}) };
    };

    const feb1VnMs = Date.parse('2026-01-31T17:10:00.000Z');
    const cfg = { projectId: 'test-proj' };

    const sessionRes = await collectTelemetryPayload({
        type: 'session_start',
        user: {
            user_id: 'guest_abc123456789',
            is_guest: true,
            display_name: 'Guest #6789',
            username: '',
            app_version: '3.9.87',
            platform: 'Chrome 158',
            last_config_json: '{}'
        }
    }, cfg, { nowMs: feb1VnMs, fetchImpl: mockFetch });

    assert.equal(sessionRes.ok, true);
    assert.equal(sessionRes.profile.current_streak, 1);
    assert.equal(mockDb.users.size, 1);
    assert.equal(mockDb.traffic_daily.has('2026-02-01'), true);
    assert.equal(mockDb.feature_logs.has('old_log_1'), false);
    assert.equal(mockDb.feature_logs.has('recent_log_1'), true);
    assert.equal(mockDb.traffic_daily.has('2026-01-01'), false);
    assert.equal(mockDb.traffic_daily.has('2026-01-31'), false);

    const janSummary = decodeFirestoreDoc(mockDb.traffic_monthly.get('2026-01'));
    assert.equal(janSummary.finalized, true);
    assert.equal(janSummary.avg_dau, 15);
    assert.equal(janSummary.peak_dau, 20);
    assert.equal(janSummary.total_sessions, 40);
    assert.equal(janSummary.total_events, 100);

    const batchRes = await collectTelemetryPayload({
        type: 'events_batch',
        user: { user_id: 'guest_abc123456789', last_config_json: '{"hideShorts":true}' },
        events: [{ event_type: 'toggle_on', feature_key: 'hideShorts', detail_value: '1', log_date: '2026-02-01', day_slot: 0 }]
    }, cfg, { nowMs: feb1VnMs, fetchImpl: mockFetch });

    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.toggleDelta, 1);
    const savedUser = decodeFirestoreDoc(mockDb.users.get('guest_abc123456789'));
    assert.equal(savedUser.total_toggles, 1);
});
