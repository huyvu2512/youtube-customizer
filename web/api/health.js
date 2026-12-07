import { getAppVersion, sendJson, handlePreflight } from '../lib/http.js';
import { resolveEnvFirebaseConfig } from '../lib/firestoreRest.js';

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'GET')) return;
    const cfg = resolveEnvFirebaseConfig();
    sendJson(res, 200, {
        ok: true,
        service: 'youtube-customizer-api',
        version: getAppVersion(),
        configured: Boolean(cfg.projectId),
        endpoints: ['/api/health', '/api/stats', '/api/leaderboard', '/api/traffic', '/api/logs', '/api/collect']
    }, { cacheSeconds: 30 });
}
