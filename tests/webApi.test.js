import test from 'node:test';
import assert from 'node:assert/strict';
import {
    maskUserAlias,
    aggregateLogInsights,
    deduplicateDailyLogDocs,
    getFullStatsSnapshot,
    clearStatsCacheForTest
} from '../web/lib/statsService.js';
import { toFirestoreFields } from '../web/lib/db.js';
import healthHandler from '../web/api/health.js';
import versionHandler, { fetchLatestGitHubVersion, clearVersionCacheForTest } from '../web/api/version.js';
import downloadHandler from '../web/api/download.js';
import statsHandler from '../web/api/stats.js';
import syncHandler from '../web/api/sync.js';
import reportHandler, { createReportIssue, clearReportRateLimitForTest } from '../web/api/report.js';
import shadowrocketHandler from '../web/api/shadowrocket.js';
import { formatCompactNumber, formatSettingsLogAction } from '../web/src/i18n.js';
import { computeYAxisScale } from '../web/src/charts.js';
import { clearRateLimitsForTest, isAllowedBrowserOrigin, consumeRateLimit } from '../web/lib/rateLimit.js';
import { collectTelemetryPayload } from '../web/lib/collectService.js';

function createMockRes() {
    const headers = {};
    return {
        statusCode: 200,
        headers,
        body: '',
        setHeader(k, v) { headers[k.toLowerCase()] = v; },
        end(chunk = '') { this.body = String(chunk); }
    };
}

test('web statsService masks raw user IDs and aggregates feature & version insights', () => {
    assert.equal(maskUserAlias('yt_abcdef1234567890'), 'YT-ABCD');
    assert.equal(maskUserAlias('guest_9988aabbcc'), 'Guest-BBCC');

    const insights = aggregateLogInsights(
        [
            { featureKey: 'youtube_session', eventType: 'session_start', appVersion: '3.9.88' },
            { featureKey: 'hideShorts', eventType: 'toggle_on', appVersion: '3.9.88' },
            { featureKey: 'hideShorts', eventType: 'toggle_off', appVersion: '3.9.88' },
            { featureKey: 'sponsorBlock', eventType: 'toggle_on', appVersion: '3.9.87' }
        ],
        [
            { platform: 'Chrome 136', appVersion: '3.9.88' },
            { platform: 'Edge 135', appVersion: '3.9.88' }
        ]
    );

    assert.equal(insights.features[0].feature_key, 'hideShorts');
    assert.equal(insights.features[0].total, 2);
    assert.equal(insights.features[0].toggle_on, 1);
    assert.equal(insights.features[0].toggle_off, 1);
    assert.equal(insights.versions[0].version, '3.9.88');
    assert.equal(insights.versions[0].count, 2);
    assert.equal(insights.platforms.length, 2);
});

test('getFullStatsSnapshot aggregates Nested Maps Firestore docs and caches 30s cleanly', async () => {
    clearStatsCacheForTest();
    const prevFetch = globalThis.fetch;
    let queryCount = 0;

    globalThis.fetch = async (url, init = {}) => {
        if (url.includes('/traffic_daily/2026-02-01')) {
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    name: 'projects/p/databases/(default)/documents/traffic_daily/2026-02-01',
                    fields: toFirestoreFields({
                        day: '2026-02-01', month: '2026-02', year: 2026,
                        activeUsers: 12, guestUsers: 5, loggedUsers: 7, sessions: 19, eventsCount: 42
                    })
                })
            };
        }
        if (url.includes(':runQuery')) {
            queryCount++;
            const q = JSON.parse(init.body).structuredQuery;
            const col = q.from[0].collectionId;
            if (col === 'traffic_daily') {
                return {
                    ok: true,
                    json: async () => [{
                        document: {
                            name: 'projects/p/databases/(default)/documents/traffic_daily/2026-02-01',
                            fields: toFirestoreFields({ day: '2026-02-01', month: '2026-02', activeUsers: 12, guestUsers: 5, loggedUsers: 7, sessions: 19, eventsCount: 42 })
                        }
                    }]
                };
            }
            if (col === 'traffic_monthly') {
                return {
                    ok: true,
                    json: async () => [{
                        document: {
                            name: 'projects/p/databases/(default)/documents/traffic_monthly/2026-02',
                            fields: toFirestoreFields({ month: '2026-02', year: 2026, mau: 35, avgDau: 12, peakDau: 12, totalSessions: 100, totalEvents: 240, finalized: false })
                        }
                    }]
                };
            }
            if (col === 'users') {
                return {
                    ok: true,
                    json: async () => [{
                        document: {
                            name: 'projects/p/databases/(default)/documents/users/yt_1234567890abcdef',
                            fields: toFirestoreFields({
                                uid: 'yt_1234567890abcdef',
                                profile: { displayName: 'Huy Vu', username: '@huyvu2512', platform: 'Chrome 136', avatarUrl: null },
                                identity: { isGuest: false, linkedGuestId: null },
                                streak: { current: 9, best: 14, totalSessions: 3, totalToggles: 8, lastActiveDate: '2026-02-01' },
                                config: { appVersion: '3.9.88', lastConfig: { hideShorts: true } },
                                flags: { hideOnLeaderboard: false }
                            })
                        }
                    }]
                };
            }
            if (col === 'feature_logs') {
                return {
                    ok: true,
                    json: async () => [{
                        document: {
                            name: 'projects/p/databases/(default)/documents/feature_logs/log_1',
                            fields: toFirestoreFields({
                                uid: 'yt_1234567890abcdef', logDate: '2026-02-01', daySlot: 0,
                                eventType: 'toggle_on', featureKey: 'ambientLighting', detailValue: null, appVersion: '3.9.88'
                            })
                        }
                    }]
                };
            }
        }
        return { ok: false, status: 404, json: async () => ({}) };
    };

    try {
        const t0 = Date.parse('2026-02-01T05:00:00.000Z');
        const snap = await getFullStatsSnapshot({ projectId: 'p' }, { nowMs: t0 });
        assert.equal(snap.ok, true);
        assert.equal(snap.cached, false);
        assert.equal(snap.traffic.today.active_users, 12);
        assert.equal(snap.traffic.month.mau, 35);
        assert.equal(snap.leaderboard.length, 1);
        assert.equal(snap.leaderboard[0].display_name, 'Huy Vu');
        assert.equal(snap.leaderboard[0].username, '@huyvu2512');
        assert.equal(snap.leaderboard[0].alias, 'YT-1234');
        assert.equal(snap.recentLogs.length, 1);
        assert.equal(snap.recentLogs[0].detail_value, null);
        assert.equal(snap.recentLogs[0].user_alias, 'YT-1234');
        assert.equal('user_id' in snap.recentLogs[0], false);

        const prevQueryCount = queryCount;
        const snapCached = await getFullStatsSnapshot({ projectId: 'p' }, { nowMs: t0 + 10000 });
        assert.equal(snapCached.cached, true);
        assert.equal(queryCount, prevQueryCount);

        const snapFresh = await getFullStatsSnapshot({ projectId: 'p' }, { nowMs: t0 + 10000, forceRefresh: true });
        assert.equal(snapFresh.cached, false);
        assert.ok(queryCount > prevQueryCount);
    } finally {
        clearStatsCacheForTest();
        globalThis.fetch = prevFetch;
    }
});

test('dedicated /api handlers validate HTTP methods and expose clean endpoints', async () => {
    const resHealth = createMockRes();
    await healthHandler({ method: 'GET', url: '/api/health' }, resHealth);
    assert.equal(resHealth.statusCode, 200);
    const healthJson = JSON.parse(resHealth.body);
    assert.equal(healthJson.ok, true);
    assert.ok(healthJson.endpoints.includes('/api/stats'));
    assert.ok(healthJson.endpoints.includes('/api/version'));
    assert.ok(healthJson.endpoints.includes('/api/download'));
    assert.ok(healthJson.endpoints.includes('/api/sync'));

    const resStatsPost = createMockRes();
    await statsHandler({ method: 'POST', url: '/api/stats' }, resStatsPost);
    assert.equal(resStatsPost.statusCode, 405);

    const resSyncGet = createMockRes();
    await syncHandler({ method: 'GET', url: '/api/sync' }, resSyncGet);
    assert.equal(resSyncGet.statusCode, 405);

    const resSyncBad = createMockRes();
    await syncHandler({ method: 'POST', url: '/api/sync', body: { user: { user_id: 'bad' } } }, resSyncBad);
    assert.equal(resSyncBad.statusCode, 400);

    const resDownloadRedirect = createMockRes();
    await downloadHandler({ method: 'GET', url: '/download' }, resDownloadRedirect);
    assert.equal(resDownloadRedirect.statusCode, 302);
    assert.equal(resDownloadRedirect.headers.location, '/tampermonkey.user.js');

    const resModule = createMockRes();
    await shadowrocketHandler({ method: 'GET', url: '/shadowrocket.sgmodule', headers: { host: 'youtube.huyvu2512.io.vn' } }, resModule);
    assert.equal(resModule.statusCode, 200);
    assert.ok(resModule.body.includes('[MITM]'));
    assert.ok(resModule.body.includes('/shadowrocket-inject.js'));

    const resInject = createMockRes();
    await shadowrocketHandler({ method: 'GET', url: '/shadowrocket-inject.js' }, resInject);
    assert.equal(resInject.statusCode, 200);
    assert.ok(resInject.body.includes('youtube_customizer.js'));

    const resTypoRedirect = createMockRes();
    await downloadHandler({ method: 'GET', url: '/dowload' }, resTypoRedirect);
    assert.equal(resTypoRedirect.statusCode, 302);
    assert.equal(resTypoRedirect.headers.location, '/tampermonkey.user.js');
});

test('/api/version fetches latest version & commit metadata from GitHub cleanly', async () => {
    clearVersionCacheForTest();
    const prevFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
        if (String(url).includes('raw.githubusercontent.com')) {
            return { ok: true, json: async () => ({ version: '3.9.99' }) };
        }
        if (String(url).includes('api.github.com')) {
            return {
                ok: true,
                json: async () => ({
                    sha: '1234567890abcdef',
                    html_url: 'https://github.com/huyvu2512/youtube-customizer/commit/1234567890abcdef',
                    commit: { message: 'release(v3.9.99): test', committer: { date: '2026-12-08T01:00:00Z' } }
                })
            };
        }
        return { ok: false };
    };

    try {
        const verData = await fetchLatestGitHubVersion({ nowMs: 1000000 });
        assert.equal(verData.ok, true);
        assert.equal(verData.source, 'github');
        assert.equal(verData.latestVersion, '3.9.99');
        assert.equal(verData.hasUpdate, true);
        assert.equal(verData.latestCommit.shortSha, '1234567');
        assert.equal(verData.downloadPath, '/download');

        const cachedRes = createMockRes();
        await versionHandler({ method: 'GET', url: '/api/version' }, cachedRes);
        assert.equal(cachedRes.statusCode, 200);
        const parsed = JSON.parse(cachedRes.body);
        assert.equal(parsed.latestVersion, '3.9.99');
    } finally {
        clearVersionCacheForTest();
        globalThis.fetch = prevFetch;
    }
});

test('formatCompactNumber abbreviates K/M/B with locale decimal separator', () => {
    assert.equal(formatCompactNumber(8, 'vi'), '8');
    assert.equal(formatCompactNumber(1000, 'vi'), '1K');
    assert.equal(formatCompactNumber(1600, 'vi'), '1,6K');
    assert.equal(formatCompactNumber(1600, 'en'), '1.6K');
    assert.equal(formatCompactNumber(1500000, 'vi'), '1,5M');
    assert.equal(formatCompactNumber(999999, 'vi'), '1M');
    assert.equal(formatCompactNumber(2300000000, 'en'), '2.3B');
});

test('formatSettingsLogAction renders exact script UI feature names and actions', () => {
    assert.deepEqual(
        formatSettingsLogAction({ event_type: 'action', feature_key: 'chatOverlay', detail_value: 'danmaku' }, 'vi'),
        { verb: 'vừa bật', feature: 'Live Chat', detail: 'Ngang' }
    );
    assert.deepEqual(
        formatSettingsLogAction({ event_type: 'action', feature_key: 'chatOverlay', detail_value: 'streamer' }, 'vi'),
        { verb: 'vừa bật', feature: 'Live Chat', detail: 'Nổi' }
    );
    assert.deepEqual(
        formatSettingsLogAction({ event_type: 'toggle_on', feature_key: 'premiumLogo' }, 'vi'),
        { verb: 'vừa bật', feature: 'Logo Premium', detail: '' }
    );
    assert.deepEqual(
        formatSettingsLogAction({ event_type: 'toggle_off', feature_key: 'premiumLogo' }, 'vi'),
        { verb: 'vừa tắt', feature: 'Logo Premium', detail: '' }
    );
    assert.deepEqual(
        formatSettingsLogAction({ event_type: 'action', feature_key: 'language', detail_value: 'vi' }, 'vi'),
        { verb: 'vừa đổi', feature: 'Tiếng Việt', detail: '' }
    );
});

test('computeYAxisScale avoids duplicate integer ticks for small user counts', () => {
    assert.deepEqual(computeYAxisScale(1), { yMax: 1, ticks: [0, 1] });
    assert.deepEqual(computeYAxisScale(2), { yMax: 2, ticks: [0, 1, 2] });
    assert.deepEqual(computeYAxisScale(3), { yMax: 3, ticks: [0, 1, 2, 3] });
    assert.deepEqual(computeYAxisScale(1600), { yMax: 2000, ticks: [0, 1000, 2000] });
});

test('/api/report creates structured GitHub issues cleanly and retries without labels on 422', async () => {
    clearReportRateLimitForTest();

    const missingTok = await createReportIssue({ title: 'Bug', description: 'Details' }, { token: '' });
    assert.equal(missingTok.status, 500);
    assert.equal(missingTok.payload.ok, false);

    const emptyRes = await createReportIssue({ title: '  ', description: '' }, { token: 'ghp_test_token' });
    assert.equal(emptyRes.status, 400);

    const requests = [];
    const okRes = await createReportIssue(
        {
            title: 'Live Chat overlap',
            description: 'Floating box clips header',
            contact: '@huy',
            appVersion: '3.9.90',
            platform: 'Chrome 138',
            pagePath: '/watch'
        },
        {
            token: 'ghp_test_token',
            fetchImpl: async (url, init) => {
                requests.push({ url, init, parsed: JSON.parse(init.body) });
                if (requests.length === 1) {
                    return { ok: false, status: 422, json: async () => ({ message: 'Label not writable' }) };
                }
                return {
                    ok: true,
                    status: 201,
                    json: async () => ({ number: 42, html_url: 'https://github.com/huyvu2512/youtube-customizer/issues/42' })
                };
            }
        }
    );

    assert.equal(okRes.status, 201);
    assert.equal(okRes.payload.ok, true);
    assert.equal(okRes.payload.number, 42);
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[0].parsed.labels, ['user-report']);
    assert.equal('labels' in requests[1].parsed, false);
    assert.match(requests[1].parsed.body, /\*\*Contact:\*\* @huy/);
    assert.match(requests[1].parsed.body, /\*\*Version:\*\* v3\.9\.90/);

    const methodRes = createMockRes();
    await reportHandler({ method: 'GET', headers: {} }, methodRes);
    assert.equal(methodRes.statusCode, 405);
});

test('deduplicateDailyLogDocs keeps only latest log per user, day, and feature while preserving total hit counts', () => {
    const docs = [
        { _id: 's_20261208_yt_abc', uid: 'yt_abc', logDate: '2026-12-08', eventType: 'session_start', featureKey: 'youtube_session', createdAt: '2026-12-08T08:08:29.000Z' },
        { _id: '20261208_yt_abc_mxeh3', uid: 'yt_abc', logDate: '2026-12-08', eventType: 'session_start', featureKey: 'youtube_session', createdAt: '2026-12-08T09:04:20.000Z' },
        { _id: '20261208_yt_abc_off', uid: 'yt_abc', logDate: '2026-12-08', eventType: 'toggle_off', featureKey: 'premiumLogo', createdAt: '2026-12-08T08:17:10.000Z' },
        { _id: '20261208_yt_abc_on', uid: 'yt_abc', logDate: '2026-12-08', eventType: 'toggle_on', featureKey: 'premiumLogo', createdAt: '2026-12-08T08:17:19.000Z' },
        { _id: 'a_20261208_yt_abc_chat', uid: 'yt_abc', logDate: '2026-12-08', eventType: 'action', featureKey: 'chatOverlay', hitCount: 3, createdAt: '2026-12-08T08:08:29.000Z' }
    ];
    const deduped = deduplicateDailyLogDocs(docs);
    assert.equal(deduped.length, 3);
    assert.equal(deduped[0]._id, '20261208_yt_abc_mxeh3');
    assert.equal(deduped[1]._id, '20261208_yt_abc_on');
    assert.equal(deduped[1].aggregatedHits, 2);
    assert.equal(deduped[2]._id, 'a_20261208_yt_abc_chat');

    const insights = aggregateLogInsights(deduped, []);
    const chatFeat = insights.features.find(f => f.feature_key === 'chatOverlay');
    const logoFeat = insights.features.find(f => f.feature_key === 'premiumLogo');
    assert.equal(chatFeat.total, 3);
    assert.equal(logoFeat.total, 2);
});

test('API anti-spam guards enforce Origin whitelist, IP/UID rate limits, burst throttling, and feature whitelist', async () => {
    clearRateLimitsForTest();
    try {
        assert.equal(isAllowedBrowserOrigin({ headers: { origin: 'https://www.youtube.com' } }), true);
        assert.equal(isAllowedBrowserOrigin({ headers: { origin: 'https://youtube.huyvu2512.io.vn' } }), true);
        assert.equal(isAllowedBrowserOrigin({ headers: { origin: 'https://evil-spam.example' } }), false);

        const resEvilOrigin = createMockRes();
        await syncHandler({ method: 'POST', url: '/api/sync', headers: { origin: 'https://evil-spam.example' } }, resEvilOrigin);
        assert.equal(resEvilOrigin.statusCode, 403);

        // Sliding-window rate limit returns retryAfterSec when exceeded
        for (let i = 0; i < 3; i++) {
            assert.equal(consumeRateLimit('test_bucket', '1.2.3.4', { windowMs: 60000, max: 3, nowMs: 1000 }).allowed, true);
        }
        const blocked = consumeRateLimit('test_bucket', '1.2.3.4', { windowMs: 60000, max: 3, nowMs: 2000 });
        assert.equal(blocked.allowed, false);
        assert.ok(blocked.retryAfterSec >= 1);

        // Burst session_start from same uid is safely throttled within 5s before hitting DB
        await syncHandler({
            method: 'POST',
            url: '/api/sync',
            headers: { 'x-forwarded-for': '203.0.113.10' },
            body: { type: 'session_start', user: { uid: 'bad_format' } }
        }, createMockRes());
        const throttleRes = createMockRes();
        await syncHandler({
            method: 'POST',
            url: '/api/sync',
            headers: { 'x-forwarded-for': '203.0.113.10' },
            body: { type: 'session_start', user: { uid: 'bad_format' } }
        }, throttleRes);
        assert.equal(throttleRes.statusCode, 200);
        assert.equal(JSON.parse(throttleRes.body).throttled, true);

        // Reject arbitrary spoofed feature keys
        let fetchCalled = false;
        const spamRes = await collectTelemetryPayload(
            {
                type: 'events_batch',
                user: { uid: 'yt_1234567890abcdef' },
                events: [{ eventType: 'toggle_on', featureKey: 'fake_spam_key_999', logDate: '2026-12-08', daySlot: 2 }]
            },
            { projectId: 'p' },
            {
                fetchImpl: async () => {
                    fetchCalled = true;
                    return { ok: true, json: async () => ({}) };
                }
            }
        );
        assert.equal(spamRes.accepted, 0);
        assert.equal(fetchCalled, false);
    } finally {
        clearRateLimitsForTest();
    }
});
