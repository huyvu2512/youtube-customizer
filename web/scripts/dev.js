import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import healthHandler from '../api/health.js';
import versionHandler from '../api/version.js';
import downloadHandler from '../api/download.js';
import statsHandler from '../api/stats.js';
import leaderboardHandler from '../api/leaderboard.js';
import trafficHandler from '../api/traffic.js';
import logsHandler from '../api/logs.js';
import syncHandler from '../api/sync.js';
import reportHandler from '../api/report.js';
import shadowrocketHandler from '../api/shadowrocket.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(webDir, '..');
const distDir = path.join(webDir, 'dist');

// Nạp .env vào process.env cho local server /api/*
try {
    const envPath = path.join(rootDir, '.env');
    if (fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eq = trimmed.indexOf('=');
            if (eq <= 0) continue;
            const k = trimmed.slice(0, eq).trim();
            const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
            if (!(k in process.env)) process.env[k] = v;
        }
    }
} catch (e) {}

const API_ROUTES = {
    '/api': healthHandler,
    '/api/health': healthHandler,
    '/api/version': versionHandler,
    '/api/download': downloadHandler,
    '/download': downloadHandler,
    '/dowload': downloadHandler,
    '/tampermonkey.user.js': (req, res) => {
        req.url = '/tampermonkey.user.js?mode=raw';
        return downloadHandler(req, res);
    },
    '/shadowrocket.sgmodule': (req, res) => {
        req.url = '/shadowrocket.sgmodule?mode=module';
        return shadowrocketHandler(req, res);
    },
    '/shadowrocket-inject.js': (req, res) => {
        req.url = '/shadowrocket-inject.js?mode=inject';
        return shadowrocketHandler(req, res);
    },
    '/api/stats': statsHandler,
    '/api/leaderboard': leaderboardHandler,
    '/api/traffic': trafficHandler,
    '/api/logs': logsHandler,
    '/api/sync': syncHandler,
    '/api/collect': syncHandler,
    '/api/report': reportHandler
};

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8'
};

const PORT = Number(process.env.PORT || 4173);

const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const cleanPath = reqUrl.pathname.replace(/\/+$/, '') || '/';
    if (cleanPath in API_ROUTES) {
        await API_ROUTES[cleanPath](req, res);
        return;
    }
    if (cleanPath.startsWith('/api/')) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: `Unknown API route: ${cleanPath}` }));
        return;
    }

    let relPath = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
    if (relPath === 'stats') relPath = 'stats.html';
    if (relPath === 'guide') relPath = 'guide.html';
    const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(distDir, safePath);
    if (!fs.existsSync(filePath) && fs.existsSync(`${filePath}.html`)) {
        filePath = `${filePath}.html`;
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    const stat = fs.statSync(filePath);
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);
    if (ext === '.png' || ext === '.jpg' || ext === '.svg' || ext === '.ico') {
        res.setHeader('Cache-Control', 'public, max-age=300');
    } else {
        res.setHeader('Cache-Control', 'no-cache');
    }
    fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
    console.log(`[YouTube Customizer Web] Preview running at http://localhost:${PORT}/ (APIs: /api/stats, /api/collect, ...)`);
});
