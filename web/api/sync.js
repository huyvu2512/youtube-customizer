import { sendJson, enforceApiGuards, readJsonBody } from '../lib/http.js';
import { consumeRateLimit, isRecentDuplicate } from '../lib/rateLimit.js';
import { collectTelemetryPayload } from '../lib/collectService.js';
import { clearStatsCacheForTest } from '../lib/statsService.js';

export default async function handler(req, res) {
    // Chống bot spam dồn dập trong vài giây, vẫn thoáng cho người dùng thao tác liên tục
    if (enforceApiGuards(req, res, { allowedMethod: 'POST', bucket: 'sync_ip_burst', windowMs: 10000, max: 15, checkOrigin: true })) return;
    if (enforceApiGuards(req, res, { allowedMethod: 'POST', bucket: 'sync_ip', windowMs: 60000, max: 120, checkOrigin: false })) return;
    try {
        const payload = await readJsonBody(req, 16384);
        const uid = String(payload?.user?.uid || payload?.user?.user_id || '').trim();
        if (uid) {
            const burstRate = consumeRateLimit('sync_uid_burst', uid, { windowMs: 10000, max: 8 });
            if (!burstRate.allowed) {
                sendJson(res, 429, { ok: false, error: 'Too many requests in a short burst.' }, { retryAfterSec: burstRate.retryAfterSec });
                return;
            }
            const uidRate = consumeRateLimit('sync_uid', uid, { windowMs: 60000, max: 60 });
            if (!uidRate.allowed) {
                sendJson(res, 429, { ok: false, error: 'Too many requests for user.' }, { retryAfterSec: uidRate.retryAfterSec });
                return;
            }
            if (payload?.type === 'session_start' && isRecentDuplicate('sync_session_burst', uid, { ttlMs: 4000 })) {
                sendJson(res, 200, { ok: true, throttled: true });
                return;
            }
        }
        const result = await collectTelemetryPayload(payload);
        if (result.ok) clearStatsCacheForTest();
        sendJson(res, result.status || 200, result);
    } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || 'Bad Request' });
    }
}
