import { getAppVersion, sendJson, handlePreflight } from '../lib/http.js';
import { isDbConfigured } from '../lib/db.js';

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'GET')) return;
    sendJson(res, 200, {
        ok: true,
        service: 'youtube-customizer-api',
        version: getAppVersion(),
        configured: isDbConfigured(),
        endpoints: ['/api/health', '/api/version', '/api/download', '/api/stats', '/api/leaderboard', '/api/traffic', '/api/logs', '/api/collect']
    }, { cacheSeconds: 30 });
}
