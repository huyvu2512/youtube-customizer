import test from 'node:test';
import assert from 'node:assert/strict';
import {
    setTelemetryApiUrlForTest,
    resetTelemetryRuntimeForTest,
    isTelemetryConfigured,
    getVietnamDateParts,
    diffDaysYmd,
    addDaysYmd,
    buildSanitizedConfigObject,
    buildSanitizedConfigJson,
    getOrCreatePersistentGuestId,
    resolveUserIdentity,
    extractAccountInfoFromMenuPayload,
    detectBrowserPlatform,
    syncSessionStart,
    trackFeatureEvent,
    flushTelemetryQueue
} from '../src/analytics/firebaseClient.js';
import {
    toFirestoreFields,
    decodeFirestoreDoc
} from '../web/lib/db.js';
import {
    extractUserData,
    sanitizeDisplayName,
    sanitizeUsername,
    sanitizePlatform
} from '../web/lib/userHelper.js';
import {
    computeNextStreak,
    collectTelemetryPayload,
    runCompactionIfNeeded
} from '../web/lib/collectService.js';
import { fetchRemotePackage } from '../src/ui/notifier.js';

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
        currentStreak: 1, bestStreak: 1, lastActiveDate: '2026-12-08'
    });
    assert.deepEqual(computeNextStreak({ current: 4, best: 7, lastActiveDate: '2026-12-08' }, '2026-12-08'), {
        currentStreak: 4, bestStreak: 7, lastActiveDate: '2026-12-08'
    });
    assert.deepEqual(computeNextStreak({ current: 7, best: 7, lastActiveDate: '2026-12-08' }, '2026-12-09'), {
        currentStreak: 8, bestStreak: 8, lastActiveDate: '2026-12-09'
    });
    assert.deepEqual(computeNextStreak({ current: 8, best: 10, lastActiveDate: '2026-12-09' }, '2026-12-11'), {
        currentStreak: 1, bestStreak: 10, lastActiveDate: '2026-12-11'
    });
});

test('Sanitizers convert placeholder and missing values strictly to null', () => {
    assert.equal(sanitizeDisplayName('YouTube User'), null);
    assert.equal(sanitizeDisplayName('Hình ảnh đại diện'), null);
    assert.equal(sanitizeDisplayName('Ảnh đại diện'), null);
    assert.equal(sanitizeDisplayName('Avatar image'), null);
    assert.equal(sanitizeDisplayName('Guest #1234'), null);
    assert.equal(sanitizeDisplayName(''), null);
    assert.equal(sanitizeDisplayName('Huy Vu'), 'Huy Vu');

    assert.equal(sanitizeUsername(''), null);
    assert.equal(sanitizeUsername('@'), null);
    assert.equal(sanitizeUsername('huyvu2512'), '@huyvu2512');
    assert.equal(sanitizeUsername('@huyvu2512'), '@huyvu2512');

    assert.equal(sanitizePlatform('Unknown'), null);
    assert.equal(sanitizePlatform('Browser'), null);
    assert.equal(sanitizePlatform('Chrome 158'), 'Chrome 158');
    assert.equal(detectBrowserPlatform(), null);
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

test('First-visit YouTube login actively fetches account_menu name and handle, while guests return strict nulls', async () => {
    const prevLS = globalThis.localStorage;
    const prevIdb = globalThis.indexedDB;
    const prevWin = globalThis.window;
    const prevFetch = globalThis.fetch;

    globalThis.localStorage = createMemoryStorage();
    globalThis.indexedDB = createMockIndexedDb();
    globalThis.window = { ytcfg: { get: () => false } };

    let menuFetchCalls = 0;
    globalThis.fetch = async (url) => {
        if (String(url).includes('/youtubei/v1/account/account_menu')) {
            menuFetchCalls++;
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    actions: [{
                        openPopupAction: {
                            popup: {
                                multiPageMenuRenderer: {
                                    header: {
                                        activeAccountHeaderRenderer: {
                                            accountName: { simpleText: 'Huy Vu Channel' },
                                            channelHandle: { runs: [{ text: '@huyvu2512' }] },
                                            accountPhoto: {
                                                thumbnails: [{ url: 'https://yt3.ggpht.com/avatar123=s88' }]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }]
                })
            };
        }
        return { ok: false, status: 404 };
    };

    try {
        const g1 = await getOrCreatePersistentGuestId();
        assert.match(g1, /^guest_[a-zA-Z0-9_-]{8,48}$/);

        globalThis.localStorage.clear();
        const g2 = await getOrCreatePersistentGuestId();
        assert.equal(g2, g1);

        const guestIdentity = await resolveUserIdentity();
        assert.equal(guestIdentity.is_guest, true);
        assert.equal(guestIdentity.user_id, g1);
        assert.equal(guestIdentity.display_name, null);
        assert.equal(guestIdentity.username, null);
        assert.equal(guestIdentity.linked_guest_id, null);

        globalThis.window = {
            ytcfg: {
                get: (k) => ({
                    LOGGED_IN: true,
                    INNERTUBE_API_KEY: 'yt_public_key',
                    INNERTUBE_CLIENT_VERSION: '2.20261208.00.00',
                    DATASYNC_ID: 'channel_datasync_12345'
                }[k] ?? null)
            }
        };

        const ytIdentity = await resolveUserIdentity();
        assert.equal(menuFetchCalls, 1);
        assert.equal(ytIdentity.is_guest, false);
        assert.match(ytIdentity.user_id, /^yt_[a-f0-9]{16}$/);
        assert.equal(ytIdentity.display_name, 'Huy Vu Channel');
        assert.equal(ytIdentity.username, '@huyvu2512');
        assert.equal(ytIdentity.avatar_url, 'https://yt3.ggpht.com/avatar123=s88');
        assert.equal(ytIdentity.linked_guest_id, g1);

        // Selected accountItemRenderer fallback when header lacks handle
        const extracted = extractAccountInfoFromMenuPayload({
            sections: [{
                multiPageMenuSectionRenderer: {
                    items: [{
                        accountItemRenderer: {
                            isSelected: true,
                            accountName: { simpleText: 'Huy Vu' }
                        }
                    }]
                }
            }]
        });
        assert.deepEqual(extracted, { displayName: 'Huy Vu', username: null, avatarUrl: null });
    } finally {
        globalThis.localStorage = prevLS;
        globalThis.indexedDB = prevIdb;
        globalThis.window = prevWin;
        globalThis.fetch = prevFetch;
    }
});

test('Userscript telemetry client posts exclusively to web /api/sync with zero direct DB URLs', async () => {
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
                    user_id: payloads[payloads.length - 1]?.user?.uid,
                    is_guest: true,
                    display_name: null,
                    username: null,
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
        setTelemetryApiUrlForTest('https://youtube.huyvu2512.io.vn/api/sync');
        assert.equal(isTelemetryConfigured(), true);

        const feb1VnMs = Date.parse('2026-01-31T17:10:00.000Z');
        const profile = await syncSessionStart(feb1VnMs);
        assert.equal(profile.current_streak, 3);

        trackFeatureEvent('toggle_on', 'hideShorts', '1', feb1VnMs);
        trackFeatureEvent('action', 'columns', '', feb1VnMs);
        const flushed = await flushTelemetryQueue();
        assert.equal(flushed, true);

        assert.equal(postedUrls.length, 2);
        assert.ok(postedUrls.every(u => u === 'https://youtube.huyvu2512.io.vn/api/sync'));
        assert.equal(payloads[0].type, 'session_start');
        assert.equal(payloads[0].user.displayName, null);
        assert.equal(payloads[0].user.username, null);
        assert.equal(payloads[1].type, 'events_batch');
        assert.equal(payloads[1].events[1].detailValue, null);
    } finally {
        resetTelemetryRuntimeForTest();
        setTelemetryApiUrlForTest(null);
        globalThis.localStorage = prevLS;
        globalThis.indexedDB = prevIdb;
        globalThis.window = prevWin;
        globalThis.fetch = prevFetch;
    }
});

test('Server collectService stores Nested Maps, null optional fields, 7-day rotation, and month rollover', async () => {
    const mockDb = {
        users: new Map(),
        feature_logs: new Map(),
        traffic_daily: new Map([
            ['2026-01-01', {
                name: 'projects/test-proj/databases/(default)/documents/traffic_daily/2026-01-01',
                fields: toFirestoreFields({
                    day: '2026-01-01', month: '2026-01', year: 2026, monthIndex: 2026 * 12 + 1,
                    activeUsers: 10, guestUsers: 4, loggedUsers: 6, sessions: 14, eventsCount: 35
                })
            }],
            ['2026-01-31', {
                name: 'projects/test-proj/databases/(default)/documents/traffic_daily/2026-01-31',
                fields: toFirestoreFields({
                    day: '2026-01-31', month: '2026-01', year: 2026, monthIndex: 2026 * 12 + 1,
                    activeUsers: 20, guestUsers: 8, loggedUsers: 12, sessions: 26, eventsCount: 65
                })
            }]
        ]),
        traffic_monthly: new Map(),
        stats: new Map([
            ['compaction_meta', {
                name: 'projects/test-proj/databases/(default)/documents/stats/compaction_meta',
                fields: toFirestoreFields({ lastLogCleanupDate: '2026-01-31', lastRolledMonth: '2026-01' })
            }]
        ])
    };

    mockDb.feature_logs.set('old_log_1', {
        name: 'projects/test-proj/databases/(default)/documents/feature_logs/old_log_1',
        fields: toFirestoreFields({ logDate: '2026-01-20', daySlot: 0, featureKey: 'hideShorts' })
    });
    mockDb.feature_logs.set('recent_log_1', {
        name: 'projects/test-proj/databases/(default)/documents/feature_logs/recent_log_1',
        fields: toFirestoreFields({ logDate: '2026-01-30', daySlot: 3, featureKey: 'hideShorts' })
    });

    function setByPath(target, pathStr, value) {
        const parts = pathStr.split('.');
        let cur = target;
        for (let i = 0; i < parts.length - 1; i++) {
            if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
            cur = cur[parts[i]];
        }
        cur[parts[parts.length - 1]] = value;
    }

    function getByPath(target, pathStr) {
        let cur = target;
        for (const p of pathStr.split('.')) {
            cur = cur?.[p];
        }
        return cur;
    }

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
                    const incoming = decodeFirestoreDoc({ fields: w.update.fields || {} });
                    delete incoming._id;
                    let merged;
                    if (w.updateMask && Array.isArray(w.updateMask.fieldPaths)) {
                        merged = prevDoc ? decodeFirestoreDoc(prevDoc) : {};
                        delete merged._id;
                        for (const p of w.updateMask.fieldPaths) {
                            setByPath(merged, p, getByPath(incoming, p) ?? null);
                        }
                    } else {
                        merged = incoming;
                    }
                    for (const tr of w.updateTransforms || []) {
                        if (tr.increment) {
                            const prevVal = Number(getByPath(merged, tr.fieldPath)) || 0;
                            setByPath(merged, tr.fieldPath, prevVal + Number(tr.increment.integerValue || 0));
                        } else if (tr.setToServerValue) {
                            setByPath(merged, tr.fieldPath, { __timestampValue: '2026-02-01T00:05:00.000Z' });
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
                const matched = docs.filter(d => d.fields.logDate.stringValue < cutoff);
                return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
            }
            if (colId === 'traffic_daily') {
                const fPath = q.where?.fieldFilter?.field?.fieldPath;
                if (fPath === 'month') {
                    const targetMonth = q.where.fieldFilter.value.stringValue;
                    const matched = docs.filter(d => d.fields.month?.stringValue === targetMonth);
                    return { ok: true, status: 200, json: async () => matched.map(document => ({ document })) };
                }
                const targetIdx = Number(q.where.fieldFilter.value.integerValue);
                const matched = docs.filter(d => Number(d.fields.monthIndex.integerValue) < targetIdx);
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
            uid: 'guest_abc123456789',
            isGuest: true,
            displayName: 'YouTube User',
            username: '',
            appVersion: '3.9.88',
            platform: 'Unknown',
            lastConfig: { hideShorts: true, aiApiKey: 'secret_should_strip' }
        }
    }, cfg, { nowMs: feb1VnMs, fetchImpl: mockFetch });

    assert.equal(sessionRes.ok, true);
    assert.equal(sessionRes.profile.display_name, null);
    assert.equal(sessionRes.profile.username, null);
    assert.equal(mockDb.users.size, 1);

    const savedUserRaw = decodeFirestoreDoc(mockDb.users.get('guest_abc123456789'));
    assert.equal(savedUserRaw.profile.displayName, null);
    assert.equal(savedUserRaw.profile.username, null);
    assert.equal(savedUserRaw.profile.platform, null);
    assert.equal(savedUserRaw.identity.linkedGuestId, null);
    assert.equal(savedUserRaw.config.lastConfig.hideShorts, true);
    assert.equal('aiApiKey' in savedUserRaw.config.lastConfig, false);
    assert.equal(extractUserData(savedUserRaw).currentStreak, 1);

    assert.equal(mockDb.traffic_daily.has('2026-02-01'), true);
    assert.equal(mockDb.feature_logs.has('old_log_1'), false);
    assert.equal(mockDb.feature_logs.has('recent_log_1'), true);
    assert.equal(mockDb.traffic_daily.has('2026-01-01'), false);
    assert.equal(mockDb.traffic_daily.has('2026-01-31'), false);

    const janSummary = decodeFirestoreDoc(mockDb.traffic_monthly.get('2026-01'));
    assert.equal(janSummary.finalized, true);
    assert.equal(janSummary.avgDau, 15);
    assert.equal(janSummary.peakDau, 20);
    assert.equal(janSummary.totalSessions, 40);
    assert.equal(janSummary.totalEvents, 100);

    const batchRes = await collectTelemetryPayload({
        type: 'events_batch',
        user: { uid: 'guest_abc123456789', lastConfig: { hideShorts: false } },
        events: [{ eventType: 'toggle_on', featureKey: 'hideShorts', detailValue: '', logDate: '2026-02-01', daySlot: 0 }]
    }, cfg, { nowMs: feb1VnMs, fetchImpl: mockFetch });

    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.toggleDelta, 1);
    const updatedUser = extractUserData(decodeFirestoreDoc(mockDb.users.get('guest_abc123456789')));
    assert.equal(updatedUser.totalToggles, 1);
    assert.equal(updatedUser.lastConfig.hideShorts, false);
});

test('Regression: concurrent syncSessionStart deduplicates, obsolete config keys stripped, zero DAU/MAU recovers live', async () => {
    // 1. Whitelist strips obsolete config keys not in DEFAULT_CONFIG
    const sanitized = buildSanitizedConfigObject({
        hideShorts: true,
        columns: 4,
        aiApiKey: 'secret',
        subtitleTts: true,
        bgTabSaver: true,
        livePreview: true,
        autoSubtitles: false
    });
    assert.deepEqual(sanitized, { hideShorts: true, columns: 4 });

    // 2. Concurrent syncSessionStart awaits single in-flight request
    const prevLS = globalThis.localStorage;
    const prevIdb = globalThis.indexedDB;
    const prevWin = globalThis.window;
    const prevFetch = globalThis.fetch;

    globalThis.localStorage = createMemoryStorage();
    globalThis.indexedDB = createMockIndexedDb();
    globalThis.window = {
        ytcfg: {
            get: (k) => ({
                LOGGED_IN: true,
                INNERTUBE_API_KEY: 'k',
                INNERTUBE_CLIENT_VERSION: '2.0',
                CHANNEL_ID: 'UC_concurrent_test'
            }[k] ?? null)
        }
    };

    let syncPosts = 0;
    let menuCalls = 0;
    globalThis.fetch = async (url) => {
        if (String(url).includes('account/account_menu')) {
            menuCalls++;
            await new Promise(r => setTimeout(r, 25));
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    actions: [{
                        openPopupAction: {
                            popup: {
                                multiPageMenuRenderer: {
                                    header: {
                                        activeAccountHeaderRenderer: {
                                            accountName: { simpleText: 'Tester' },
                                            channelHandle: { simpleText: '@tester' }
                                        }
                                    }
                                }
                            }
                        }
                    }]
                })
            };
        }
        syncPosts++;
        return {
            ok: true,
            status: 200,
            json: async () => ({
                ok: true,
                profile: { user_id: 'yt_mock', day: '2026-12-08', month: '2026-12' }
            })
        };
    };

    try {
        resetTelemetryRuntimeForTest();
        setTelemetryApiUrlForTest('https://youtube.huyvu2512.io.vn/api/sync');
        const [p1, p2] = await Promise.all([syncSessionStart(), syncSessionStart()]);
        assert.equal(menuCalls, 1);
        assert.equal(syncPosts, 1);
        assert.equal(p1.user_id, p2.user_id);
    } finally {
        resetTelemetryRuntimeForTest();
        setTelemetryApiUrlForTest(null);
        globalThis.localStorage = prevLS;
        globalThis.indexedDB = prevIdb;
        globalThis.window = prevWin;
        globalThis.fetch = prevFetch;
    }

    // 3. Server DAU/MAU recovery when seen_dau_day === today or existing counters are 0
    const mockDb = {
        users: new Map(),
        feature_logs: new Map(),
        traffic_daily: new Map([
            ['2026-12-07', {
                name: 'projects/test-proj/databases/(default)/documents/traffic_daily/2026-12-07',
                fields: toFirestoreFields({
                    day: '2026-12-07', month: '2026-12', year: 2026, monthIndex: 2026 * 12 + 12,
                    activeUsers: 3, guestUsers: 1, loggedUsers: 2, sessions: 5, eventsCount: 10
                })
            }],
            ['2026-12-08', {
                name: 'projects/test-proj/databases/(default)/documents/traffic_daily/2026-12-08',
                fields: toFirestoreFields({
                    day: '2026-12-08', month: '2026-12', year: 2026, monthIndex: 2026 * 12 + 12,
                    activeUsers: 0, guestUsers: 0, loggedUsers: 0, sessions: 1, eventsCount: 1
                })
            }]
        ]),
        traffic_monthly: new Map([
            ['2026-12', {
                name: 'projects/test-proj/databases/(default)/documents/traffic_monthly/2026-12',
                fields: toFirestoreFields({
                    month: '2026-12', year: 2026, mau: 0, avgDau: 0, peakDau: 0,
                    guestUsers: 0, loggedUsers: 0, totalSessions: 1, totalEvents: 1,
                    daysRecorded: 1, finalized: false
                })
            }]
        ]),
        stats: new Map([
            ['compaction_meta', {
                name: 'projects/test-proj/databases/(default)/documents/stats/compaction_meta',
                fields: toFirestoreFields({ lastLogCleanupDate: '2026-12-08', lastRolledMonth: '2026-12' })
            }]
        ])
    };

    function setByPath(target, pathStr, value) {
        const parts = pathStr.split('.');
        let cur = target;
        for (let i = 0; i < parts.length - 1; i++) {
            if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
            cur = cur[parts[i]];
        }
        cur[parts[parts.length - 1]] = value;
    }

    function getByPath(target, pathStr) {
        let cur = target;
        for (const p of pathStr.split('.')) cur = cur?.[p];
        return cur;
    }

    const dbFetch = async (url, init = {}) => {
        const body = init.body ? JSON.parse(init.body) : null;
        if (url.includes(':commit')) {
            for (const w of body.writes || []) {
                if (w.update) {
                    const [, col, id] = w.update.name.match(/documents\/([^/]+)\/([^/]+)$/) || [];
                    const prevDoc = mockDb[col]?.get(id);
                    if (w.currentDocument?.exists === false && prevDoc) {
                        return { ok: false, status: 409, json: async () => ({ error: { status: 'ALREADY_EXISTS' } }) };
                    }
                    const incoming = decodeFirestoreDoc({ fields: w.update.fields || {} });
                    delete incoming._id;
                    let merged;
                    if (w.updateMask && Array.isArray(w.updateMask.fieldPaths)) {
                        merged = prevDoc ? decodeFirestoreDoc(prevDoc) : {};
                        delete merged._id;
                        for (const p of w.updateMask.fieldPaths) setByPath(merged, p, getByPath(incoming, p) ?? null);
                    } else {
                        merged = incoming;
                    }
                    for (const tr of w.updateTransforms || []) {
                        if (tr.increment) {
                            const prevVal = Number(getByPath(merged, tr.fieldPath)) || 0;
                            setByPath(merged, tr.fieldPath, prevVal + Number(tr.increment.integerValue || 0));
                        } else if (tr.setToServerValue) {
                            setByPath(merged, tr.fieldPath, { __timestampValue: '2026-12-08T01:00:00.000Z' });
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
            if (colId === 'traffic_daily' && q.where?.fieldFilter?.field?.fieldPath === 'month') {
                const m = q.where.fieldFilter.value.stringValue;
                return {
                    ok: true,
                    status: 200,
                    json: async () => docs.filter(d => d.fields.month?.stringValue === m).map(document => ({ document }))
                };
            }
            return { ok: true, status: 200, json: async () => [] };
        }
        const docMatch = url.match(/documents\/([^/]+)\/([^?]+)/);
        if (docMatch) {
            const doc = mockDb[docMatch[1]]?.get(decodeURIComponent(docMatch[2]));
            return doc ? { ok: true, status: 200, json: async () => doc } : { ok: false, status: 404, json: async () => ({}) };
        }
        return { ok: false, status: 404, json: async () => ({}) };
    };

    const dec8Ms = Date.parse('2026-12-07T18:50:00.000Z');
    await collectTelemetryPayload({
        type: 'session_start',
        user: { uid: 'yt_0123456789abcdef', isGuest: false, displayName: 'Huy' },
        seen_dau_day: '2026-12-08',
        seen_mau_month: '2026-12'
    }, { projectId: 'test-proj' }, { nowMs: dec8Ms, fetchImpl: dbFetch });

    const dailyDec8 = decodeFirestoreDoc(mockDb.traffic_daily.get('2026-12-08'));
    const monthlyDec = decodeFirestoreDoc(mockDb.traffic_monthly.get('2026-12'));
    assert.equal(dailyDec8.activeUsers, 1);
    assert.equal(dailyDec8.loggedUsers, 1);
    assert.equal(monthlyDec.mau, 3);
    assert.equal(monthlyDec.peakDau, 3);
    assert.equal(monthlyDec.avgDau, 2);
    assert.equal(monthlyDec.daysRecorded, 2);
    assert.equal(monthlyDec.loggedUsers, 1);

    // 4. Deterministic daily log upsert keeps 1 entry per day+user+feature and rolls over cleanly next day
    await collectTelemetryPayload({
        type: 'session_start',
        user: { uid: 'yt_0123456789abcdef', isGuest: false, displayName: 'Huy', appVersion: '3.9.90' }
    }, { projectId: 'test-proj' }, { nowMs: dec8Ms + 5000, fetchImpl: dbFetch });
    assert.equal(mockDb.feature_logs.size, 1);
    assert.equal(mockDb.feature_logs.has('s_20261208_yt_0123456789abcdef'), true);

    await collectTelemetryPayload({
        type: 'events_batch',
        user: { uid: 'yt_0123456789abcdef', appVersion: '3.9.90' },
        events: [
            { eventType: 'toggle_on', featureKey: 'hideShorts', logDate: '2026-12-08', daySlot: 2 },
            { eventType: 'toggle_off', featureKey: 'hideShorts', logDate: '2026-12-08', daySlot: 2 },
            { eventType: 'toggle_on', featureKey: 'premiumLogo', logDate: '2026-12-08', daySlot: 2 }
        ]
    }, { projectId: 'test-proj' }, { nowMs: dec8Ms + 8000, fetchImpl: dbFetch });
    assert.equal(mockDb.feature_logs.size, 3);
    const hideShortsLog = decodeFirestoreDoc(mockDb.feature_logs.get('t_20261208_yt_0123456789abcdef_hideShorts'));
    assert.equal(hideShortsLog.eventType, 'toggle_off');
    assert.equal(hideShortsLog.hitCount, 2);
    assert.equal(mockDb.feature_logs.has('t_20261208_yt_0123456789abcdef_premiumLogo'), true);

    // Next day creates a separate daily log entry while compaction continues cleaning >7d logs
    const dec9Ms = Date.parse('2026-12-08T18:50:00.000Z');
    await collectTelemetryPayload({
        type: 'session_start',
        user: { uid: 'yt_0123456789abcdef', isGuest: false, displayName: 'Huy', appVersion: '3.9.90' }
    }, { projectId: 'test-proj' }, { nowMs: dec9Ms, fetchImpl: dbFetch });
    assert.equal(mockDb.feature_logs.size, 4);
    assert.equal(mockDb.feature_logs.has('s_20261209_yt_0123456789abcdef'), true);
});

test('fetchRemotePackage uses GitHub sources directly without hitting Vercel /api/version', async () => {
    const prevFetch = globalThis.fetch;
    const seenUrls = [];
    try {
        globalThis.fetch = async (url) => {
            seenUrls.push(url);
            if (url.startsWith('https://api.github.com/')) {
                return { ok: false, status: 403 };
            }
            if (url.startsWith('https://raw.githubusercontent.com/')) {
                return {
                    ok: true,
                    json: async () => ({ version: '3.9.91' })
                };
            }
            return { ok: false };
        };

        const pkg = await fetchRemotePackage();
        assert.equal(pkg.version, '3.9.91');
        assert.equal(seenUrls.length, 2);
        assert.equal(seenUrls.some(u => u.includes('youtube.huyvu2512.io.vn')), false);
        assert.match(seenUrls[0], /^https:\/\/api\.github\.com\//);
        assert.match(seenUrls[1], /^https:\/\/raw\.githubusercontent\.com\//);
    } finally {
        globalThis.fetch = prevFetch;
    }
});
