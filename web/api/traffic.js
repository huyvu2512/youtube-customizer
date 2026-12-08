import { sendJson, enforceApiGuards } from '../lib/http.js';
import { getTrafficData } from '../lib/statsService.js';

export default async function handler(req, res) {
    if (enforceApiGuards(req, res, { allowedMethod: 'GET', bucket: 'traffic_ip', windowMs: 60000, max: 45 })) return;
    try {
        const data = await getTrafficData();
        sendJson(res, 200, { ok: true, ...data }, { cacheSeconds: 60 });
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
}
