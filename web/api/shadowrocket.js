import { setCorsHeaders } from '../lib/http.js';

function getOrigin(req) {
    const proto = String(req?.headers?.['x-forwarded-proto'] || 'https').split(',')[0].trim() || 'https';
    const host = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || 'youtube.huyvu2512.io.vn')
        .split(',')[0]
        .trim();
    return `${proto}://${host}`;
}

export default async function handler(req, res) {
    if (req.method === 'OPTIONS') {
        setCorsHeaders(res, 'GET, HEAD, OPTIONS');
        res.statusCode = 204;
        res.end();
        return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
        setCorsHeaders(res, 'GET, HEAD, OPTIONS');
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
        return;
    }

    const reqUrl = String(req?.url || '');
    const origin = getOrigin(req);
    setCorsHeaders(res, 'GET, HEAD, OPTIONS');

    if (reqUrl.includes('inject') || reqUrl.includes('mode=inject')) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.end(
`// YouTube Customizer — Shadowrocket HTTP Response Injector
const headers = Object.assign({}, ($response && $response.headers) || {});
delete headers['Content-Security-Policy'];
delete headers['content-security-policy'];
let body = $response && $response.body;
if (typeof body === 'string' && body.includes('</body>')) {
    body = body.replace(
        '</body>',
        '<script defer src="https://cdn.jsdelivr.net/gh/huyvu2512/youtube-customizer@main/youtube_customizer.js"></script></body>'
    );
    $done({ headers, body });
} else {
    $done({});
}
`
        );
        return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.end(
`#!name=YouTube Customizer
#!desc=Chèn tự động YouTube Customizer vào youtube.com trên Safari iOS/iPadOS (cần bật HTTPS Decryption & Request Desktop Website).

[MITM]
hostname = %APPEND% www.youtube.com

[Script]
youtube-customizer = type=http-response,pattern=^https:\\/\\/www\\.youtube\\.com\\/($|watch|shorts|@|channel|results|feed),requires-body=1,max-size=5242880,timeout=10,script-path=${origin}/shadowrocket-inject.js
`
    );
}
