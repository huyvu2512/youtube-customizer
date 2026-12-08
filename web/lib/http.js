import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getClientIp, isAllowedBrowserOrigin, consumeRateLimit } from './rateLimit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getAppVersion() {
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
    return '3.9.91';
}

export function setCorsHeaders(res, methods = 'GET, POST, OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function sendJson(res, statusCode, payload, { cacheSeconds = 0, staleSeconds = null, methods = 'GET, POST, OPTIONS', retryAfterSec = 0 } = {}) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    setCorsHeaders(res, methods);
    if (retryAfterSec > 0) {
        res.setHeader('Retry-After', String(retryAfterSec));
    }
    if (statusCode === 200 && cacheSeconds > 0) {
        const swr = Number.isFinite(staleSeconds) ? staleSeconds : cacheSeconds * 5;
        res.setHeader('Cache-Control', `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${swr}`);
    } else {
        res.setHeader('Cache-Control', 'no-store');
    }
    res.end(JSON.stringify(payload));
}

export function handlePreflight(req, res, allowedMethod = 'GET') {
    if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        setCorsHeaders(res);
        res.end();
        return true;
    }
    if (req.method !== allowedMethod) {
        sendJson(res, 405, { ok: false, error: `Method ${req.method} not allowed` });
        return true;
    }
    return false;
}

export function enforceApiGuards(req, res, { allowedMethod = 'GET', bucket = '', windowMs = 60000, max = 45, checkOrigin = false } = {}) {
    if (handlePreflight(req, res, allowedMethod)) return true;
    if (checkOrigin && !isAllowedBrowserOrigin(req)) {
        sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
        return true;
    }
    if (bucket && max > 0) {
        const ip = getClientIp(req);
        const rate = consumeRateLimit(bucket, ip, { windowMs, max });
        if (!rate.allowed) {
            sendJson(res, 429, { ok: false, error: 'Too many requests. Please slow down.' }, { retryAfterSec: rate.retryAfterSec });
            return true;
        }
    }
    return false;
}

export async function readJsonBody(req, maxBytes = 65536) {
    if (req.body && typeof req.body === 'object') return req.body;
    if (typeof req.body === 'string') return JSON.parse(req.body);
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > maxBytes) {
                reject(new Error('Payload too large'));
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            try {
                const raw = Buffer.concat(chunks).toString('utf8').trim();
                resolve(raw ? JSON.parse(raw) : {});
            } catch (e) {
                reject(new Error('Invalid JSON body'));
            }
        });
        req.on('error', reject);
    });
}
