import { sendJson, enforceApiGuards } from '../lib/http.js';
import { getRecentLogsData, aggregateLogInsights } from '../lib/statsService.js';

export default async function handler(req, res) {
    if (enforceApiGuards(req, res, { allowedMethod: 'GET', bucket: 'logs_ip', windowMs: 60000, max: 45 })) return;
    try {
        const reqUrl = new URL(req.url || '/api/logs', 'http://localhost');
        const limit = Number(reqUrl.searchParams.get('limit') || 50);
        const eventType = reqUrl.searchParams.get('type') || 'all';
        const data = await getRecentLogsData(null, { limit, eventType });
        const insights = aggregateLogInsights(data.rawDocs || [], []);
        sendJson(res, 200, {
            ok: true,
            configured: data.configured,
            rawCount: data.rawCount,
            items: data.items,
            insights
        }, { cacheSeconds: 30 });
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
}
