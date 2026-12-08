import { getAppVersion, sendJson, enforceApiGuards } from '../lib/http.js';
import { getClientIp, consumeRateLimit } from '../lib/rateLimit.js';
import { getFullStatsSnapshot } from '../lib/statsService.js';
import { recordUserActivity } from '../lib/activityTracker.js';

export default async function handler(req, res) {
    if (enforceApiGuards(req, res, { allowedMethod: 'GET', bucket: 'stats_ip', windowMs: 60000, max: 45, checkOrigin: true })) return;
    try {
        const uidHeader = req.headers?.['x-uids'] || req.query?.uids;
        if (uidHeader) {
            const uids = String(uidHeader).split(',').map(s => s.trim()).filter(Boolean).slice(0, 25);
            if (uids.length > 0) await recordUserActivity(uids).catch(() => {});
        }
        const reqUrl = new URL(req.url || '/api/stats', 'http://localhost');
        const wantsRefresh = reqUrl.searchParams.get('refresh') === '1';
        let forceRefresh = false;
        if (wantsRefresh) {
            const ip = getClientIp(req);
            forceRefresh = consumeRateLimit('stats_refresh_ip', ip, { windowMs: 10000, max: 2 }).allowed;
        }
        const snapshot = await getFullStatsSnapshot(null, { forceRefresh });
        sendJson(
            res,
            200,
            { version: getAppVersion(), ...snapshot },
            forceRefresh ? { cacheSeconds: 0 } : { cacheSeconds: 15, staleSeconds: 30 }
        );
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
}
