import { sendJson, handlePreflight, readJsonBody } from '../lib/http.js';
import { collectTelemetryPayload } from '../lib/collectService.js';
import { clearStatsCacheForTest } from '../lib/statsService.js';

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'POST')) return;
    try {
        const payload = await readJsonBody(req);
        const result = await collectTelemetryPayload(payload);
        if (result.ok) clearStatsCacheForTest();
        sendJson(res, result.status || 200, result);
    } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || 'Bad Request' });
    }
}
