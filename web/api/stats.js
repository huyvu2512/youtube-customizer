import { getAppVersion, sendJson, handlePreflight } from '../lib/http.js';
import { getFullStatsSnapshot } from '../lib/statsService.js';

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'GET')) return;
    try {
        const snapshot = await getFullStatsSnapshot();
        sendJson(res, 200, { version: getAppVersion(), ...snapshot }, { cacheSeconds: 60 });
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
}
