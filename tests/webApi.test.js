import test from 'node:test';
import assert from 'node:assert/strict';
import {
    maskUserAlias,
    aggregateLogInsights,
    getFullStatsSnapshot,
    clearStatsCacheForTest
} from '../web/lib/statsService.js';
import { toFirestoreFields } from '../web/lib/db.js';
import healthHandler from '../web/api/health.js';
import versionHandler, { fetchLatestGitHubVersion, clearVersionCacheForTest } from '../web/api/version.js';
import downloadHandler from '../web/api/download.js';
import statsHandler from '../web/api/stats.js';
import collectHandler from '../web/api/collect.js';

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
    assert.ok(healthJson.endpoints.includes('/api/collect'));

    const resStatsPost = createMockRes();
    await statsHandler({ method: 'POST', url: '/api/stats' }, resStatsPost);
    assert.equal(resStatsPost.statusCode, 405);

    const resCollectGet = createMockRes();
    await collectHandler({ method: 'GET', url: '/api/collect' }, resCollectGet);
    assert.equal(resCollectGet.statusCode, 405);

    const resCollectBad = createMockRes();
    await collectHandler({ method: 'POST', url: '/api/collect', body: { user: { user_id: 'bad' } } }, resCollectBad);
    assert.equal(resCollectBad.statusCode, 400);

    const resDownloadRedirect = createMockRes();
    await downloadHandler({ method: 'GET', url: '/download' }, resDownloadRedirect);
    assert.equal(resDownloadRedirect.statusCode, 302);
    assert.equal(resDownloadRedirect.headers.location, '/tampermonkey.user.js');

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
