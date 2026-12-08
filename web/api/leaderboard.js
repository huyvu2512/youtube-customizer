import { sendJson, enforceApiGuards } from '../lib/http.js';
import { getLeaderboardData } from '../lib/statsService.js';

export default async function handler(req, res) {
    if (enforceApiGuards(req, res, { allowedMethod: 'GET', bucket: 'leaderboard_ip', windowMs: 60000, max: 45 })) return;
    try {
        const reqUrl = new URL(req.url || '/api/leaderboard', 'http://localhost');
        const limit = Number(reqUrl.searchParams.get('limit') || 5);
        const data = await getLeaderboardData(null, { limit });
        sendJson(res, 200, { ok: true, ...data }, { cacheSeconds: 60 });
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
}
