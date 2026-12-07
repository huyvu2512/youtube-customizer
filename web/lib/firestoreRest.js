// ==========================================================================
// SERVER-ONLY CLOUD FIRESTORE REST CLIENT (HIDDEN BEHIND /API/*)
// ==========================================================================

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;

export function getVnDateMeta(nowMs = Date.now()) {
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
    return {
        apiKey: env.YTC_FIREBASE_API_KEY || env.FIREBASE_API_KEY || '',
        projectId: env.YTC_FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID || 'customizer-3b75d'
    };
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

export function withOptionalKey(url, cfg) {
    if (!cfg.apiKey) return url;
    return `${url}${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(cfg.apiKey)}`;
}

export async function fetchDoc(cfg, collection, docId, fetchImpl = fetch) {
    const url = withOptionalKey(`${getDocsBaseUrl(cfg)}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`, cfg);
    const res = await fetchImpl(url);
    if (!res.ok) return null;
    return decodeFirestoreDoc(await res.json());
}

export async function queryDocs(cfg, structuredQuery, fetchImpl = fetch) {
    const url = withOptionalKey(`${getDocsBaseUrl(cfg)}:runQuery`, cfg);
    const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery })
    });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    const docs = [];
    for (const row of rows) {
        if (row && row.document) docs.push(decodeFirestoreDoc(row.document));
    }
    return docs;
}

export async function commitWrites(cfg, writes, fetchImpl = fetch) {
    if (!Array.isArray(writes) || writes.length === 0) return { ok: true, empty: true };
    const url = withOptionalKey(`${getDocsBaseUrl(cfg)}:commit`, cfg);
    const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes })
    });
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) return { error: true, status: res.status, data };
    return { ok: true, status: res.status, data };
}
