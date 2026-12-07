import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handlePreflight, setCorsHeaders } from '../lib/http.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPSTREAM_USER_JS = 'https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js';

function readLocalUserscriptFallback() {
    const candidates = [
        path.resolve(__dirname, '..', '..', 'tampermonkey.user.js'),
        path.resolve(__dirname, '..', 'tampermonkey.user.js')
    ];
    for (const p of candidates) {
        try {
            if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
        } catch (e) {}
    }
    return '';
}

export async function resolveUserscriptSource({ fetchImpl = fetch } = {}) {
    try {
        const res = await fetchImpl(`${UPSTREAM_USER_JS}?t=${Date.now()}`, {
            headers: { 'User-Agent': 'youtube-customizer-web' }
        });
        if (res && res.ok) {
            const text = await res.text();
            if (text && text.includes('==UserScript==')) return text;
        }
    } catch (e) {}
    return readLocalUserscriptFallback();
}

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'GET')) return;

    const reqUrl = new URL(req.url || '/download', 'http://localhost');
    const mode = reqUrl.searchParams.get('mode') || '';

    // Redirect clean /download or /dowload paths to /tampermonkey.user.js on our own domain
    // so Tampermonkey intercepts .user.js cleanly without exposing raw GitHub URLs.
    if (mode !== 'raw' && !reqUrl.pathname.endsWith('.user.js')) {
        res.statusCode = 302;
        setCorsHeaders(res, 'GET, OPTIONS');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Location', '/tampermonkey.user.js');
        res.end();
        return;
    }

    const scriptBody = await resolveUserscriptSource();
    if (!scriptBody) {
        res.statusCode = 502;
        setCorsHeaders(res, 'GET, OPTIONS');
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end('Unable to load userscript.');
        return;
    }

    res.statusCode = 200;
    setCorsHeaders(res, 'GET, OPTIONS');
    res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.end(scriptBody);
}
