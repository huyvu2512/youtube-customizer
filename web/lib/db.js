// ==========================================================================
// SERVER-SIDE CLOUD FIRESTORE CLIENT (ADMIN SERVICE ACCOUNT OR API KEY REST)
// ==========================================================================
import crypto from 'node:crypto';

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;

let cachedAccessToken = null;
let cachedTokenExpiryMs = 0;

export function getVietnamDateMeta(nowMs = Date.now()) {
    const vnMs = Number(nowMs) + VN_OFFSET_MS;
    const vn = new Date(vnMs);
    const iso = vn.toISOString();
    const year = vn.getUTCFullYear();
    const monthNum = vn.getUTCMonth() + 1;
    const epochDay = Math.floor(vnMs / DAY_MS);
    return {
        day: iso.slice(0, 10),
        month: iso.slice(0, 7),
        year,
        monthNum,
        monthIndex: year * 12 + monthNum,
        epochDay,
        daySlot: ((epochDay % 7) + 7) % 7
    };
}

export function getVietnamTimeStr(nowMs = Date.now()) {
    const vnMs = Number(nowMs) + VN_OFFSET_MS;
    const iso = new Date(vnMs).toISOString();
    return `${iso.slice(0, 10)} ${iso.slice(11, 19)}`;
}

export function diffDaysYmd(fromYmd, toYmd) {
    if (!fromYmd || !toYmd) return null;
    const a = Date.parse(`${fromYmd}T00:00:00.000Z`);
    const b = Date.parse(`${toYmd}T00:00:00.000Z`);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    return Math.round((b - a) / DAY_MS);
}

export function addDaysYmd(ymd, deltaDays) {
    const base = Date.parse(`${ymd}T00:00:00.000Z`);
    if (!Number.isFinite(base)) return ymd;
    return new Date(base + deltaDays * DAY_MS).toISOString().slice(0, 10);
}

export function monthIdToParts(monthId) {
    const m = String(monthId || '').match(/^(\d{4})-(\d{2})$/);
    if (!m) return { year: 2026, monthNum: 1, monthIndex: 2026 * 12 + 1 };
    const year = Number(m[1]);
    const monthNum = Number(m[2]);
    return { year, monthNum, monthIndex: year * 12 + monthNum };
}

export function resolveEnvFirebaseConfig(override = null) {
    if (override && override.projectId) return override;
    const env = typeof process !== 'undefined' && process.env ? process.env : {};
    const rawPrivateKey = env.FIREBASE_PRIVATE_KEY || env.YTC_FIREBASE_PRIVATE_KEY || '';
    return {
        apiKey: env.YTC_FIREBASE_API_KEY || env.FIREBASE_API_KEY || '',
        projectId: env.FIREBASE_PROJECT_ID || env.YTC_FIREBASE_PROJECT_ID || 'customizer-3b75d',
        clientEmail: env.FIREBASE_CLIENT_EMAIL || env.YTC_FIREBASE_CLIENT_EMAIL || '',
        privateKey: rawPrivateKey ? rawPrivateKey.replace(/\\n/g, '\n') : ''
    };
}

export function isDbConfigured(override = null) {
    const cfg = resolveEnvFirebaseConfig(override);
    return Boolean(cfg.projectId && (cfg.apiKey || (cfg.clientEmail && cfg.privateKey)));
}

async function resolveServiceAccountAccessToken(cfg, fetchImpl = fetch) {
    if (!cfg?.clientEmail || !cfg?.privateKey) return '';
    const nowMs = Date.now();
    if (cachedAccessToken && cachedTokenExpiryMs - 60000 > nowMs) {
        return cachedAccessToken;
    }

    const iat = Math.floor(nowMs / 1000);
    const exp = iat + 3600;
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claims = Buffer.from(JSON.stringify({
        iss: cfg.clientEmail,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: 'https://oauth2.googleapis.com/token',
        iat,
        exp
    })).toString('base64url');

    const unsigned = `${header}.${claims}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsigned);
    const signature = signer.sign(cfg.privateKey).toString('base64url');
    const assertion = `${unsigned}.${signature}`;

    try {
        const res = await fetchImpl('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(assertion)}`
        });
        if (!res.ok) return '';
        const json = await res.json();
        if (json?.access_token) {
            cachedAccessToken = json.access_token;
            cachedTokenExpiryMs = nowMs + (Number(json.expires_in) || 3500) * 1000;
            return cachedAccessToken;
        }
    } catch (e) {}
    return '';
}

export function toFirestoreValue(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') {
        if (!Number.isFinite(val)) return { integerValue: '0' };
        return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    }
    if (typeof val === 'string') return { stringValue: val };
    if (val instanceof Date) return { timestampValue: val.toISOString() };
    if (Array.isArray(val)) return { arrayValue: { values: val.map(toFirestoreValue) } };
    if (typeof val === 'object') {
        if (val.__timestampValue) return { timestampValue: String(val.__timestampValue) };
        const fields = {};
        for (const [k, v] of Object.entries(val)) {
            if (v !== undefined) fields[k] = toFirestoreValue(v);
        }
        return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
}

export function toFirestoreFields(obj) {
    const fields = {};
    for (const [k, v] of Object.entries(obj || {})) {
        if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return fields;
}

export function decodeFirestoreValue(v) {
    if (!v || typeof v !== 'object') return null;
    if ('nullValue' in v) return null;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('stringValue' in v) return String(v.stringValue);
    if ('timestampValue' in v) return String(v.timestampValue);
    if ('arrayValue' in v) return (v.arrayValue?.values || []).map(decodeFirestoreValue);
    if ('mapValue' in v) {
        const out = {};
        for (const [k, fv] of Object.entries(v.mapValue?.fields || {})) {
            out[k] = decodeFirestoreValue(fv);
        }
        return out;
    }
    return null;
}

export function decodeFirestoreDoc(doc) {
    if (!doc || typeof doc !== 'object') return null;
    const out = { _id: typeof doc.name === 'string' ? doc.name.split('/').pop() : '' };
    for (const [k, fv] of Object.entries(doc.fields || {})) {
        out[k] = decodeFirestoreValue(fv);
    }
    return out;
}

export function getDocsBaseUrl(cfg) {
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents`;
}

export function getDocFullName(cfg, collection, docId) {
    return `projects/${cfg.projectId}/databases/(default)/documents/${collection}/${docId}`;
}

async function buildAuthorizedRequest(url, cfg, fetchImpl = fetch, init = {}) {
    const headers = { ...(init.headers || {}) };
    const token = await resolveServiceAccountAccessToken(cfg, fetchImpl);
    if (token) {
        headers.Authorization = `Bearer ${token}`;
        return { url, init: { ...init, headers } };
    }
    const finalUrl = cfg?.apiKey
        ? `${url}${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(cfg.apiKey)}`
        : url;
    return { url: finalUrl, init: { ...init, headers } };
}

export async function fetchDoc(cfg, collection, docId, fetchImpl = fetch) {
    const rawUrl = `${getDocsBaseUrl(cfg)}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`;
    const req = await buildAuthorizedRequest(rawUrl, cfg, fetchImpl);
    const res = await fetchImpl(req.url, req.init);
    if (!res.ok) return null;
    return decodeFirestoreDoc(await res.json());
}

export async function queryDocs(cfg, structuredQuery, fetchImpl = fetch) {
    const rawUrl = `${getDocsBaseUrl(cfg)}:runQuery`;
    const req = await buildAuthorizedRequest(rawUrl, cfg, fetchImpl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery })
    });
    const res = await fetchImpl(req.url, req.init);
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    return rows.filter(r => r && r.document).map(r => decodeFirestoreDoc(r.document));
}

export async function commitWrites(cfg, writes, fetchImpl = fetch) {
    if (!Array.isArray(writes) || writes.length === 0) return { ok: true };
    const rawUrl = `${getDocsBaseUrl(cfg)}:commit`;
    const req = await buildAuthorizedRequest(rawUrl, cfg, fetchImpl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes })
    });
    const res = await fetchImpl(req.url, req.init);
    return res.json();
}
