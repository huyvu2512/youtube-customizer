import test from 'node:test';
import assert from 'node:assert/strict';
import {
    maskUserAlias,
    aggregateLogInsights,
    getFullStatsSnapshot
} from '../web/lib/statsService.js';
import { toFirestoreFields } from '../web/lib/firestoreRest.js';
import healthHandler from '../web/api/health.js';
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
            { feature_key: 'youtube_session', event_type: 'session_start', app_version: '3.9.87' },
            { feature_key: 'hideShorts', event_type: 'toggle_on', app_version: '3.9.87' },
            { feature_key: 'hideShorts', event_type: 'toggle_off', app_version: '3.9.87' },
            { feature_key: 'sponsorBlock', event_type: 'toggle_on', app_version: '3.9.86' }
        ],
        [
            { platform: 'Chrome 136', app_version: '3.9.87' },
            { platform: 'Edge 135', app_version: '3.9.87' }
        ]
    );

    assert.equal(insights.features[0].feature_key, 'hideShorts');
    assert.equal(insights.features[0].total, 2);
    assert.equal(insights.features[0].toggle_on, 1);
    assert.equal(insights.features[0].toggle_off, 1);
    assert.equal(insights.versions[0].version, '3.9.87');
    assert.equal(insights.platforms.length, 2);
});

test('getFullStatsSnapshot aggregates Firestore REST responses cleanly', async () => {
    const prevFetch = globalThis.fetch;
    globalThis.fetch = async (url, init = {}) => {
        if (url.includes('/traffic_daily/2026-02-01')) {
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    name: 'projects/p/databases/(default)/documents/traffic_daily/2026-02-01',
                    fields: toFirestoreFields({
                        day: '2026-02-01', month: '2026-02', year: 2026,
                        active_users: 12, guest_users: 5, logged_users: 7, sessions: 19, events_count: 42
                    })
                })
            };
        }
        if (url.includes(':runQuery')) {
            const q = JSON.parse(init.body).structuredQuery;
            const col = q.from[0].collectionId;
            if (col === 'traffic_daily') {
                return {
                    ok: true,
                    json: async () => [{
                        document: {
                            name: 'projects/p/databases/(default)/documents/traffic_daily/2026-02-01',
                            fields: toFirestoreFields({ day: '2026-02-01', month: '2026-02', active_users: 12, guest_users: 5, logged_users: 7, sessions: 19, events_count: 42 })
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
                            fields: toFirestoreFields({ month: '2026-02', year: 2026, mau: 35, avg_dau: 12, peak_dau: 12, total_sessions: 100, total_events: 240, finalized: false })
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
                            fields: toFirestoreFields({ user_id: 'yt_1234567890abcdef', display_name: 'Huy Vu', username: '@huyvu2512', is_guest: false, current_streak: 9, best_streak: 14, platform: 'Chrome 136', app_version: '3.9.87' })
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
                            fields: toFirestoreFields({ user_id: 'yt_1234567890abcdef', log_date: '2026-02-01', day_slot: 0, event_type: 'toggle_on', feature_key: 'ambientLighting', detail_value: '1', app_version: '3.9.87' })
                        }
                    }]
                };
            }
        }
        return { ok: false, status: 404, json: async () => ({}) };
    };

    try {
        const snap = await getFullStatsSnapshot(
            { projectId: 'p' },
            { nowMs: Date.parse('2026-02-01T05:00:00.000Z') }
        );
        assert.equal(snap.ok, true);
        assert.equal(snap.traffic.today.active_users, 12);
        assert.equal(snap.traffic.month.mau, 35);
        assert.equal(snap.leaderboard.length, 1);
        assert.equal(snap.leaderboard[0].alias, 'YT-1234');
        assert.equal(snap.recentLogs.length, 1);
        assert.equal(snap.recentLogs[0].user_alias, 'YT-1234');
        assert.equal('user_id' in snap.recentLogs[0], false);
    } finally {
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
});
