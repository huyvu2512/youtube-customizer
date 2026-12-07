import { getAppVersion, sendJson, handlePreflight } from '../lib/http.js';
import { getFullStatsSnapshot } from '../lib/statsService.js';
import { recordUserActivity } from '../lib/activityTracker.js';

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'GET')) return;
    try {
        const uidHeader = req.headers?.['x-uids'] || req.query?.uids;
        if (uidHeader) {
            const uids = String(uidHeader).split(',').map(s => s.trim()).filter(Boolean).slice(0, 25);
            if (uids.length > 0) await recordUserActivity(uids).catch(() => {});
        }
        const snapshot = await getFullStatsSnapshot();
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        sendJson(res, 200, { version: getAppVersion(), ...snapshot });
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
}
