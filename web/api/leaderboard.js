import { sendJson, handlePreflight } from '../lib/http.js';
import { getLeaderboardData } from '../lib/statsService.js';

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'GET')) return;
    try {
        const reqUrl = new URL(req.url || '/api/leaderboard', 'http://localhost');
        const limit = Number(reqUrl.searchParams.get('limit') || 5);
        const data = await getLeaderboardData(null, { limit });
        sendJson(res, 200, { ok: true, ...data }, { cacheSeconds: 60 });
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
}
