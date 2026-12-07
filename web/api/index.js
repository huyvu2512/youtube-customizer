import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    resolveEnvFirebaseConfig,
    getFullStatsSnapshot,
    getLeaderboardData,
    getTrafficData,
    getRecentLogsData,
    aggregateLogInsights
} from '../lib/statsService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getAppVersion() {
    const candidates = [
        path.resolve(__dirname, '..', '..', 'package.json'),
        path.resolve(__dirname, '..', 'package.json')
    ];
    for (const p of candidates) {
        try {
            if (fs.existsSync(p)) {
                const v = JSON.parse(fs.readFileSync(p, 'utf8')).version;
                if (v) return v;
            }
        } catch (e) {}
    }
    return '3.9.85';
}

function sendJson(res, statusCode, payload, { cacheSeconds = 60 } = {}) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (statusCode === 200 && cacheSeconds > 0) {
        res.setHeader('Cache-Control', `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 5}`);
    } else {
        res.setHeader('Cache-Control', 'no-store');
    }
    res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
    if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.end();
        return;
    }

    if (req.method !== 'GET') {
        sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { cacheSeconds: 0 });
        return;
    }

    const reqUrl = new URL(req.url || '/api', 'http://localhost');
    const routeParam = req.query?.route || reqUrl.searchParams.get('route') || reqUrl.pathname.replace(/^\/api\/?/, '');
    const route = String(Array.isArray(routeParam) ? routeParam[0] : routeParam).replace(/^\/+|\/+$/g, '').toLowerCase();
    const cfg = resolveEnvFirebaseConfig();

    try {
        if (!route || route === 'health' || route === 'index') {
            sendJson(res, 200, {
                ok: true,
                service: 'youtube-customizer-api',
                version: getAppVersion(),
                firebaseConfigured: Boolean(cfg.projectId),
                endpoints: ['/api/health', '/api/stats', '/api/leaderboard', '/api/traffic', '/api/logs']
            }, { cacheSeconds: 30 });
            return;
        }

        if (!cfg.projectId) {
            sendJson(res, 503, {
                ok: false,
                configured: false,
                error: 'Missing YTC_FIREBASE_PROJECT_ID environment variable on server.'
            }, { cacheSeconds: 0 });
            return;
        }

        if (route === 'stats') {
            const snapshot = await getFullStatsSnapshot(cfg);
            sendJson(res, 200, { version: getAppVersion(), ...snapshot }, { cacheSeconds: 60 });
            return;
        }

        if (route === 'leaderboard') {
            const limit = Number(reqUrl.searchParams.get('limit') || 5);
            const data = await getLeaderboardData(cfg, { limit });
            sendJson(res, 200, { ok: true, ...data }, { cacheSeconds: 60 });
            return;
        }

        if (route === 'traffic') {
            const data = await getTrafficData(cfg);
            sendJson(res, 200, { ok: true, ...data }, { cacheSeconds: 60 });
            return;
        }

        if (route === 'logs') {
            const limit = Number(reqUrl.searchParams.get('limit') || 50);
            const eventType = reqUrl.searchParams.get('type') || 'all';
            const data = await getRecentLogsData(cfg, { limit, eventType });
            const insights = aggregateLogInsights(data.rawDocs || [], []);
            sendJson(res, 200, {
                ok: true,
                configured: data.configured,
                rawCount: data.rawCount,
                items: data.items,
                insights
            }, { cacheSeconds: 30 });
            return;
        }

        sendJson(res, 404, { ok: false, error: `Unknown API route: /api/${route}` }, { cacheSeconds: 0 });
    } catch (err) {
        sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' }, { cacheSeconds: 0 });
    }
}
