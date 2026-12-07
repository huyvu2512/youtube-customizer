// ==========================================================================
// FIREBASE TELEMETRY, USER IDENTITY, STREAK & 7D/MONTHLY COMPACTION ENGINE
// ==========================================================================
import { APP_VERSION } from '../core/constants.js';
import { currentConfig } from '../core/config.js';
import { nativeSetTimeout, nativeClearTimeout } from '../core/nativeTimers.js';

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;
const COMPACTION_CHECK_KEY = 'ytc_last_compaction_day_v1';
const GUEST_ID_STORAGE_KEY = 'ytc_guest_profile_id';
const IDB_NAME = 'ytc_db';
const IDB_STORE = 'meta';
const IDB_GUEST_KEY = 'guest_profile_id';
const CACHE_TTL_MS = 5 * 60 * 1000;
const FLUSH_DEBOUNCE_MS = 2500;
const MAX_BATCH_SIZE = 20;

let runtimeConfigOverride = null;
let flushTimer = null;
let pendingEvents = [];
let lifecycleBound = false;
let accountMenuSpyInstalled = false;
let sessionStartedKey = null;
let activeProfileState = null;
let leaderboardCache = { ts: 0, data: null };
let trafficCache = { ts: 0, data: null };

export function getFirebaseConfig() {
    if (runtimeConfigOverride) return runtimeConfigOverride;
    return {
        projectId: typeof __YTC_FIREBASE_PROJECT_ID__ !== 'undefined' ? __YTC_FIREBASE_PROJECT_ID__ : ''
    };
}

export function setFirebaseConfigForTest(cfg) {
    runtimeConfigOverride = cfg ? Object.assign({}, cfg) : null;
}

export function isFirebaseConfigured() {
    const cfg = getFirebaseConfig();
    return Boolean(cfg && cfg.projectId);
}

export function resetTelemetryRuntimeForTest() {
    if (flushTimer !== null) {
        nativeClearTimeout(flushTimer);
        flushTimer = null;
    }
    pendingEvents = [];
    sessionStartedKey = null;
    activeProfileState = null;
    leaderboardCache = { ts: 0, data: null };
    trafficCache = { ts: 0, data: null };
}

// ==========================================================================
// 1. TIMEZONE (VN UTC+7) & DATE HELPERS
// ==========================================================================

export function getVietnamDateParts(nowMs = Date.now()) {
    const vnMs = Number(nowMs) + VN_OFFSET_MS;
    const vnDate = new Date(vnMs);
    const iso = vnDate.toISOString();
    const day = iso.slice(0, 10);
    const month = iso.slice(0, 7);
    const year = vnDate.getUTCFullYear();
    const monthNum = vnDate.getUTCMonth() + 1;
    const monthIndex = year * 12 + monthNum;
    const epochDay = Math.floor(vnMs / DAY_MS);
    const daySlot = ((epochDay % 7) + 7) % 7;
    return { day, month, year, monthNum, monthIndex, epochDay, daySlot };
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

// ==========================================================================
// 2. FIRESTORE REST SERIALIZATION HELPERS
// ==========================================================================

export function toFirestoreValue(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') {
        if (!Number.isFinite(val)) return { integerValue: '0' };
        return Number.isInteger(val)
            ? { integerValue: String(val) }
            : { doubleValue: val };
    }
    if (typeof val === 'string') return { stringValue: val };
    if (val instanceof Date) return { timestampValue: val.toISOString() };
    if (Array.isArray(val)) {
        return { arrayValue: { values: val.map(toFirestoreValue) } };
    }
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

export function fromFirestoreValue(v) {
    if (!v || typeof v !== 'object') return null;
    if ('nullValue' in v) return null;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('stringValue' in v) return String(v.stringValue);
    if ('timestampValue' in v) return String(v.timestampValue);
    if ('arrayValue' in v) {
        const values = v.arrayValue?.values || [];
        return values.map(fromFirestoreValue);
    }
    if ('mapValue' in v) {
        const out = {};
        const fields = v.mapValue?.fields || {};
        for (const [k, fv] of Object.entries(fields)) {
            out[k] = fromFirestoreValue(fv);
        }
        return out;
    }
    return null;
}

export function fromFirestoreDoc(doc) {
    if (!doc || typeof doc !== 'object') return null;
    const out = {};
    if (typeof doc.name === 'string') {
        out._id = doc.name.split('/').pop();
    }
    const fields = doc.fields || {};
    for (const [k, fv] of Object.entries(fields)) {
        out[k] = fromFirestoreValue(fv);
    }
    return out;
}

function getDocsBaseUrl() {
    const cfg = getFirebaseConfig();
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents`;
}

function getDocFullName(collection, docId) {
    const cfg = getFirebaseConfig();
    return `projects/${cfg.projectId}/databases/(default)/documents/${collection}/${docId}`;
}

async function firestoreRequest(pathSuffix, options = {}) {
    const cfg = getFirebaseConfig();
    if (!cfg.projectId || typeof fetch !== 'function') return null;
    const sep = pathSuffix.includes('?') ? '&' : '?';
    const keyQuery = cfg.apiKey ? `${sep}key=${encodeURIComponent(cfg.apiKey)}` : '';
    const url = `${getDocsBaseUrl()}${pathSuffix}${keyQuery}`;
    const res = await fetch(url, {
        method: options.method || 'GET',
        headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
        body: options.body ? JSON.stringify(options.body) : undefined,
        keepalive: Boolean(options.keepalive)
    });
    if (res.status === 404) return { notFound: true, status: 404, data: null };
    let data = null;
    try {
        data = await res.json();
    } catch (e) {}
    if (!res.ok) {
        return { error: true, status: res.status, data };
    }
    return { ok: true, status: res.status, data };
}

async function getDocument(collection, docId) {
    const res = await firestoreRequest(`/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}`);
    if (!res || res.notFound || res.error || !res.data) return null;
    return fromFirestoreDoc(res.data);
}

async function commitWrites(writes, { keepalive = false } = {}) {
    if (!Array.isArray(writes) || writes.length === 0) return { ok: true, empty: true };
    return firestoreRequest(':commit', {
        method: 'POST',
        body: { writes },
        keepalive
    });
}

async function runQuery(structuredQuery) {
    const res = await firestoreRequest(':runQuery', {
        method: 'POST',
        body: { structuredQuery }
    });
    if (!res || res.error || !Array.isArray(res.data)) return [];
    const docs = [];
    for (const row of res.data) {
        if (row && row.document) {
            docs.push(fromFirestoreDoc(row.document));
        }
    }
    return docs;
}

// ==========================================================================
// 3. USER IDENTITY & PERSISTENT CHROME PROFILE GUEST ID (NO COOKIES/TOKENS)
// ==========================================================================

export async function sha256Hex16(input) {
    const text = String(input || '');
    try {
        if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
            const bytes = new TextEncoder().encode(text);
            const buf = await crypto.subtle.digest('SHA-256', bytes);
            const arr = Array.from(new Uint8Array(buf));
            return arr.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
        }
    } catch (e) {}
    // Fallback deterministic 64-bit FNV-1a mix (always 16 hex chars)
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        h1 ^= c;
        h1 = Math.imul(h1, 0x01000193) >>> 0;
        h2 ^= (c + i);
        h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

function generateUuid() {
    try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '');
        }
    } catch (e) {}
    return (
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 10) +
        Math.random().toString(36).slice(2, 8)
    ).slice(0, 24);
}

function safeReadLocal(key) {
    try {
        return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch (e) {
        return null;
    }
}

function safeWriteLocal(key, val) {
    try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(key, val);
    } catch (e) {}
}

async function readIdbGuestId() {
    if (typeof indexedDB === 'undefined') return null;
    return new Promise((resolve) => {
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE);
                }
            };
            req.onsuccess = () => {
                try {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(IDB_STORE)) {
                        db.close();
                        resolve(null);
                        return;
                    }
                    const tx = db.transaction(IDB_STORE, 'readonly');
                    const getReq = tx.objectStore(IDB_STORE).get(IDB_GUEST_KEY);
                    getReq.onsuccess = () => {
                        const val = typeof getReq.result === 'string' ? getReq.result : null;
                        db.close();
                        resolve(val);
                    };
                    getReq.onerror = () => { db.close(); resolve(null); };
                } catch (e) {
                    resolve(null);
                }
            };
            req.onerror = () => resolve(null);
        } catch (e) {
            resolve(null);
        }
    });
}

async function writeIdbGuestId(guestId) {
    if (typeof indexedDB === 'undefined' || !guestId) return false;
    return new Promise((resolve) => {
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE);
                }
            };
            req.onsuccess = () => {
                try {
                    const db = req.result;
                    const tx = db.transaction(IDB_STORE, 'readwrite');
                    tx.objectStore(IDB_STORE).put(guestId, IDB_GUEST_KEY);
                    tx.oncomplete = () => { db.close(); resolve(true); };
                    tx.onerror = () => { db.close(); resolve(false); };
                } catch (e) {
                    resolve(false);
                }
            };
            req.onerror = () => resolve(false);
        } catch (e) {
            resolve(false);
        }
    });
}

export async function getOrCreatePersistentGuestId() {
    let localId = safeReadLocal(GUEST_ID_STORAGE_KEY);
    if (localId && !/^guest_[a-zA-Z0-9_-]{8,48}$/.test(localId)) {
        localId = null;
    }
    let idbId = await readIdbGuestId();
    if (idbId && !/^guest_[a-zA-Z0-9_-]{8,48}$/.test(idbId)) {
        idbId = null;
    }

    const resolved = localId || idbId || `guest_${generateUuid()}`;
    if (localId !== resolved) safeWriteLocal(GUEST_ID_STORAGE_KEY, resolved);
    if (idbId !== resolved) await writeIdbGuestId(resolved);
    return resolved;
}

export function extractAccountInfoFromMenuPayload(payload) {
    try {
        const actions = payload?.actions || [];
        for (const act of actions) {
            const popup = act?.openPopupAction?.popup?.multiPageMenuRenderer;
            const header = popup?.header?.activeAccountHeaderRenderer;
            if (header) {
                const nameRuns = header.accountName?.runs || [];
                const displayName = (header.accountName?.simpleText || nameRuns.map(r => r.text).join('') || '').trim();
                const handleRuns = header.channelHandle?.runs || [];
                const username = (header.channelHandle?.simpleText || handleRuns.map(r => r.text).join('') || '').trim();
                if (displayName || username) {
                    return { displayName, username };
                }
            }
        }
    } catch (e) {}
    return null;
}

export function installAccountMenuSpy() {
    if (accountMenuSpyInstalled || typeof window === 'undefined' || typeof window.fetch !== 'function') {
        return;
    }
    accountMenuSpyInstalled = true;
    const prevFetch = window.fetch;
    window.fetch = function (...args) {
        const reqUrl = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
        const p = prevFetch.apply(this, args);
        if (reqUrl && reqUrl.includes('/youtubei/v1/account/account_menu')) {
            p.then((res) => {
                try {
                    if (!res || !res.ok) return;
                    res.clone().json().then((json) => {
                        const info = extractAccountInfoFromMenuPayload(json);
                        if (info && activeProfileState && !activeProfileState.is_guest) {
                            cacheYtAccountProfile(activeProfileState.user_id, info);
                        }
                    }).catch(() => {});
                } catch (e) {}
            }).catch(() => {});
        }
        return p;
    };
}

function cacheYtAccountProfile(userId, info) {
    if (!userId || !info) return;
    const clean = {
        displayName: String(info.displayName || '').slice(0, 100),
        username: String(info.username || '').slice(0, 80)
    };
    safeWriteLocal(`ytc_yt_profile_${userId}`, JSON.stringify(clean));
    if (activeProfileState && activeProfileState.user_id === userId) {
        if (clean.displayName) activeProfileState.display_name = clean.displayName;
        if (clean.username) activeProfileState.username = clean.username;
    }
}

function readCachedYtAccountProfile(userId) {
    try {
        const raw = safeReadLocal(`ytc_yt_profile_${userId}`);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

function readDomYouTubeAccountInfo() {
    if (typeof document === 'undefined') return { displayName: '', username: '' };
    let displayName = '';
    let username = '';
    try {
        const nameEl = document.querySelector('ytd-active-account-header-renderer #account-name');
        if (nameEl?.textContent) displayName = nameEl.textContent.trim();
        const handleEl = document.querySelector('ytd-active-account-header-renderer #channel-handle');
        if (handleEl?.textContent) username = handleEl.textContent.trim();

        if (!displayName) {
            const avatarImg = document.querySelector('#avatar-btn img[alt]');
            const alt = avatarImg?.getAttribute('alt')?.trim() || '';
            if (alt && !/^(Avatar image|Ảnh đại diện|Profile image)$/i.test(alt)) {
                displayName = alt;
            }
        }
    } catch (e) {}
    return {
        displayName: displayName.slice(0, 100),
        username: username.slice(0, 80)
    };
}

export async function resolveUserIdentity() {
    const ytcfg = typeof window !== 'undefined' ? window.ytcfg : null;
    const isLoggedIn = Boolean(ytcfg?.get?.('LOGGED_IN'));
    const guestId = await getOrCreatePersistentGuestId();

    if (isLoggedIn) {
        const rawKey =
            ytcfg?.get?.('DELEGATED_SESSION_ID') ||
            ytcfg?.get?.('CHANNEL_ID') ||
            ytcfg?.get?.('DATASYNC_ID') ||
            'logged_fallback';
        const hash16 = await sha256Hex16(rawKey);
        const userId = `yt_${hash16}`;
        const domInfo = readDomYouTubeAccountInfo();
        const cached = readCachedYtAccountProfile(userId) || {};
        const displayName = domInfo.displayName || cached.displayName || 'YouTube User';
        const username = domInfo.username || cached.username || '';
        if (domInfo.displayName || domInfo.username) {
            cacheYtAccountProfile(userId, { displayName, username });
        }
        return {
            user_id: userId,
            is_guest: false,
            display_name: displayName.slice(0, 100),
            username: username.slice(0, 80),
            linked_guest_id: guestId
        };
    }

    return {
        user_id: guestId,
        is_guest: true,
        display_name: `Guest #${guestId.slice(-4).toUpperCase()}`,
        username: '',
        linked_guest_id: ''
    };
}

// ==========================================================================
// 4. SANITIZED CONFIG & PLATFORM METADATA
// ==========================================================================

export function buildSanitizedConfigJson(cfg = currentConfig) {
    const clean = {};
    for (const [k, v] of Object.entries(cfg || {})) {
        if (k === 'aiApiKey' || k === 'aiCustomBaseUrl' || k === 'aiCustomModel' || k === 'chatOverlay') {
            continue;
        }
        if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') {
            clean[k] = typeof v === 'string' ? v.slice(0, 32) : v;
        }
    }
    const json = JSON.stringify(clean);
    return json.length <= 2000 ? json : json.slice(0, 2000);
}

export function detectBrowserPlatform() {
    if (typeof navigator === 'undefined') return 'Unknown';
    const ua = navigator.userAgent || '';
    const edg = ua.match(/Edg\/(\d+)/);
    if (edg) return `Edge ${edg[1]}`;
    const chr = ua.match(/Chrome\/(\d+)/);
    if (chr) return `Chrome ${chr[1]}`;
    const ff = ua.match(/Firefox\/(\d+)/);
    if (ff) return `Firefox ${ff[1]}`;
    return 'Browser';
}

// ==========================================================================
// 5. STREAK ENGINE
// ==========================================================================

export function computeNextStreak(prev, todayYmd) {
    if (!prev || !prev.last_active_date) {
        return {
            current_streak: 1,
            best_streak: Math.max(1, Number(prev?.best_streak) || 1),
            last_active_date: todayYmd
        };
    }
    const diff = diffDaysYmd(prev.last_active_date, todayYmd);
    const prevCurrent = Math.max(1, Number(prev.current_streak) || 1);
    const prevBest = Math.max(prevCurrent, Number(prev.best_streak) || 1);

    if (diff === null || diff >= 2) {
        return {
            current_streak: 1,
            best_streak: prevBest,
            last_active_date: todayYmd
        };
    }
    if (diff <= 0) {
        return {
            current_streak: prevCurrent,
            best_streak: prevBest,
            last_active_date: diff < 0 ? prev.last_active_date : todayYmd
        };
    }
    // diff === 1 -> consecutive day!
    const nextCurrent = Math.min(3650, prevCurrent + 1);
    return {
        current_streak: nextCurrent,
        best_streak: Math.max(prevBest, nextCurrent),
        last_active_date: todayYmd
    };
}

function readLocalStreakCache(userId) {
    try {
        const raw = safeReadLocal(`ytc_streak_${userId}`);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function writeLocalStreakCache(userId, state) {
    if (!userId || !state) return;
    safeWriteLocal(`ytc_streak_${userId}`, JSON.stringify(state));
}

export function getLocalTelemetryProfile() {
    if (activeProfileState) return Object.assign({}, activeProfileState);
    const guestId = safeReadLocal(GUEST_ID_STORAGE_KEY);
    if (guestId) {
        const streak = readLocalStreakCache(guestId);
        return {
            user_id: guestId,
            is_guest: true,
            display_name: `Guest #${guestId.slice(-4).toUpperCase()}`,
            username: '',
            current_streak: streak?.current_streak || 1,
            best_streak: streak?.best_streak || 1,
            total_sessions: streak?.total_sessions || 1,
            app_version: APP_VERSION
        };
    }
    return null;
}

// ==========================================================================
// 6. STARTUP SYNC (USERS + TRAFFIC_DAILY + TRAFFIC_MONTHLY)
// ==========================================================================

function createLogDocId(logDate, userId) {
    const cleanDate = String(logDate).replace(/[^0-9]/g, '');
    const shortUid = String(userId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
    const rand = Math.random().toString(36).slice(2, 8);
    return `${cleanDate}_${shortUid}_${Date.now().toString(36)}${rand}`.slice(0, 90);
}

async function upsertTrafficDaily(todayParts, { isNewDauToday, isGuest, sessionDelta = 1, eventDelta = 1 }) {
    const existing = await getDocument('traffic_daily', todayParts.day);
    const docName = getDocFullName('traffic_daily', todayParts.day);

    if (!existing) {
        const write = {
            currentDocument: { exists: false },
            update: {
                name: docName,
                fields: toFirestoreFields({
                    day: todayParts.day,
                    month: todayParts.month,
                    year: todayParts.year,
                    month_index: todayParts.monthIndex,
                    active_users: isNewDauToday ? 1 : 0,
                    guest_users: isNewDauToday && isGuest ? 1 : 0,
                    logged_users: isNewDauToday && !isGuest ? 1 : 0,
                    sessions: sessionDelta,
                    events_count: eventDelta
                })
            },
            updateTransforms: [
                { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
            ]
        };
        const res = await commitWrites([write]);
        if (res && !res.error) return res;
        // Handle create race condition: fall through to update
    }

    const transforms = [
        { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
    ];
    if (isNewDauToday) {
        transforms.push({ fieldPath: 'active_users', increment: { integerValue: '1' } });
        transforms.push({
            fieldPath: isGuest ? 'guest_users' : 'logged_users',
            increment: { integerValue: '1' }
        });
    }
    if (sessionDelta > 0) {
        transforms.push({ fieldPath: 'sessions', increment: { integerValue: String(sessionDelta) } });
    }
    if (eventDelta > 0) {
        transforms.push({ fieldPath: 'events_count', increment: { integerValue: String(eventDelta) } });
    }

    return commitWrites([{
        currentDocument: { exists: true },
        update: { name: docName, fields: {} },
        updateMask: { fieldPaths: [] },
        updateTransforms: transforms
    }]);
}

async function upsertTrafficMonthlyLive(todayParts, { isNewMauThisMonth, isGuest, sessionDelta = 1, eventDelta = 1 }) {
    const existing = await getDocument('traffic_monthly', todayParts.month);
    const docName = getDocFullName('traffic_monthly', todayParts.month);

    if (!existing) {
        const write = {
            currentDocument: { exists: false },
            update: {
                name: docName,
                fields: toFirestoreFields({
                    month: todayParts.month,
                    year: todayParts.year,
                    mau: isNewMauThisMonth ? 1 : 0,
                    avg_dau: isNewMauThisMonth ? 1 : 0,
                    peak_dau: isNewMauThisMonth ? 1 : 0,
                    guest_users: isNewMauThisMonth && isGuest ? 1 : 0,
                    logged_users: isNewMauThisMonth && !isGuest ? 1 : 0,
                    total_sessions: sessionDelta,
                    total_events: eventDelta,
                    days_recorded: 1,
                    finalized: false
                })
            },
            updateTransforms: [
                { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
            ]
        };
        const res = await commitWrites([write]);
        if (res && !res.error) return res;
    }

    const transforms = [
        { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
    ];
    if (isNewMauThisMonth) {
        transforms.push({ fieldPath: 'mau', increment: { integerValue: '1' } });
        transforms.push({
            fieldPath: isGuest ? 'guest_users' : 'logged_users',
            increment: { integerValue: '1' }
        });
    }
    if (sessionDelta > 0) {
        transforms.push({ fieldPath: 'total_sessions', increment: { integerValue: String(sessionDelta) } });
    }
    if (eventDelta > 0) {
        transforms.push({ fieldPath: 'total_events', increment: { integerValue: String(eventDelta) } });
    }

    return commitWrites([{
        currentDocument: { exists: true },
        update: { name: docName, fields: {} },
        updateMask: { fieldPaths: [] },
        updateTransforms: transforms
    }]);
}

export async function syncSessionStart(nowMs = Date.now()) {
    if (!isFirebaseConfigured()) return null;

    const identity = await resolveUserIdentity();
    if (sessionStartedKey === identity.user_id && activeProfileState) {
        return activeProfileState;
    }
    sessionStartedKey = identity.user_id;

    const todayParts = getVietnamDateParts(nowMs);
    const localStreak = readLocalStreakCache(identity.user_id);
    const remoteUser = await getDocument('users', identity.user_id);

    // Chọn state mới nhất giữa remote & local
    const prevBase = remoteUser || localStreak || null;
    const nextStreak = computeNextStreak(prevBase, todayParts.day);
    const totalSessions = Math.max(1, (Number(remoteUser?.total_sessions) || Number(localStreak?.total_sessions) || 0) + 1);
    const totalToggles = Number(remoteUser?.total_toggles) || Number(localStreak?.total_toggles) || 0;

    const localLastDauDay = safeReadLocal(`ytc_dau_day_${identity.user_id}`);
    const isNewDauToday =
        remoteUser?.last_active_date !== todayParts.day &&
        localLastDauDay !== todayParts.day;

    const remoteMonth = typeof remoteUser?.last_active_date === 'string'
        ? remoteUser.last_active_date.slice(0, 7)
        : '';
    const localLastMauMonth = safeReadLocal(`ytc_mau_month_${identity.user_id}`);
    const isNewMauThisMonth =
        remoteMonth !== todayParts.month &&
        localLastMauMonth !== todayParts.month;

    const profileDoc = {
        user_id: identity.user_id,
        is_guest: identity.is_guest,
        display_name: identity.display_name,
        username: identity.username,
        app_version: APP_VERSION,
        ui_language: String(currentConfig.language || 'auto').slice(0, 16),
        platform: detectBrowserPlatform(),
        last_active_date: nextStreak.last_active_date,
        current_streak: nextStreak.current_streak,
        best_streak: nextStreak.best_streak,
        total_sessions: totalSessions,
        total_toggles: totalToggles,
        linked_guest_id: identity.linked_guest_id || remoteUser?.linked_guest_id || '',
        hide_on_leaderboard: Boolean(currentConfig.hideOnLeaderboard),
        last_config_json: buildSanitizedConfigJson(currentConfig)
    };

    const userDocName = getDocFullName('users', identity.user_id);
    let writeResult = null;
    if (!remoteUser) {
        writeResult = await commitWrites([{
            currentDocument: { exists: false },
            update: {
                name: userDocName,
                fields: toFirestoreFields(profileDoc)
            },
            updateTransforms: [
                { fieldPath: 'first_seen_at', setToServerValue: 'REQUEST_TIME' },
                { fieldPath: 'last_seen_at', setToServerValue: 'REQUEST_TIME' }
            ]
        }]);
    }
    if (remoteUser || (writeResult && writeResult.error)) {
        const updateFieldPaths = Object.keys(profileDoc);
        writeResult = await commitWrites([{
            currentDocument: { exists: true },
            update: {
                name: userDocName,
                fields: toFirestoreFields(profileDoc)
            },
            updateMask: { fieldPaths: updateFieldPaths },
            updateTransforms: [
                { fieldPath: 'last_seen_at', setToServerValue: 'REQUEST_TIME' }
            ]
        }]);
    }

    activeProfileState = {
        ...profileDoc,
        first_seen_at: remoteUser?.first_seen_at || new Date(nowMs).toISOString(),
        remote_synced: Boolean(writeResult && !writeResult.error)
    };

    writeLocalStreakCache(identity.user_id, {
        current_streak: nextStreak.current_streak,
        best_streak: nextStreak.best_streak,
        last_active_date: nextStreak.last_active_date,
        total_sessions: totalSessions,
        total_toggles: totalToggles
    });
    safeWriteLocal(`ytc_dau_day_${identity.user_id}`, todayParts.day);
    safeWriteLocal(`ytc_mau_month_${identity.user_id}`, todayParts.month);

    // Song song cập nhật traffic_daily, traffic_monthly và ghi log session_start
    const sessionLogId = createLogDocId(todayParts.day, identity.user_id);
    await Promise.allSettled([
        upsertTrafficDaily(todayParts, {
            isNewDauToday,
            isGuest: identity.is_guest,
            sessionDelta: 1,
            eventDelta: 1
        }),
        upsertTrafficMonthlyLive(todayParts, {
            isNewMauThisMonth,
            isGuest: identity.is_guest,
            sessionDelta: 1,
            eventDelta: 1
        }),
        commitWrites([{
            currentDocument: { exists: false },
            update: {
                name: getDocFullName('feature_logs', sessionLogId),
                fields: toFirestoreFields({
                    user_id: identity.user_id,
                    log_date: todayParts.day,
                    day_slot: todayParts.daySlot,
                    event_type: 'session_start',
                    feature_key: 'youtube_session',
                    detail_value: identity.is_guest ? 'guest' : 'youtube_account',
                    app_version: APP_VERSION
                })
            },
            updateTransforms: [
                { fieldPath: 'created_at', setToServerValue: 'REQUEST_TIME' }
            ]
        }])
    ]);

    return activeProfileState;
}

// ==========================================================================
// 7. DEBOUNCED TOGGLE / FEATURE LOGGING (7-DAY ROLLING)
// ==========================================================================

export function trackFeatureEvent(eventType, featureKey, detailValue = '', nowMs = Date.now()) {
    if (!isFirebaseConfigured()) return;
    if (!featureKey) return;

    const todayParts = getVietnamDateParts(nowMs);
    pendingEvents.push({
        event_type: String(eventType || 'action'),
        feature_key: String(featureKey).slice(0, 64),
        detail_value: String(detailValue ?? '').slice(0, 128),
        log_date: todayParts.day,
        day_slot: todayParts.daySlot,
        app_version: APP_VERSION
    });

    if (pendingEvents.length >= MAX_BATCH_SIZE) {
        flushTelemetryQueue();
        return;
    }

    if (flushTimer !== null) {
        nativeClearTimeout(flushTimer);
    }
    flushTimer = nativeSetTimeout(() => {
        flushTimer = null;
        flushTelemetryQueue();
    }, FLUSH_DEBOUNCE_MS);
}

export async function flushTelemetryQueue({ keepalive = false } = {}) {
    if (flushTimer !== null) {
        nativeClearTimeout(flushTimer);
        flushTimer = null;
    }
    if (!isFirebaseConfigured() || pendingEvents.length === 0) return false;

    const batch = pendingEvents.splice(0, MAX_BATCH_SIZE);
    let profile = activeProfileState;
    if (!profile) {
        try {
            const identity = await resolveUserIdentity();
            profile = { user_id: identity.user_id, remote_synced: false };
        } catch (e) {
            return false;
        }
    }

    const writes = [];
    let toggleDelta = 0;
    const countsByDay = new Map();

    for (const ev of batch) {
        if (ev.event_type === 'toggle_on' || ev.event_type === 'toggle_off') {
            toggleDelta++;
        }
        countsByDay.set(ev.log_date, (countsByDay.get(ev.log_date) || 0) + 1);
        const logId = createLogDocId(ev.log_date, profile.user_id);
        writes.push({
            currentDocument: { exists: false },
            update: {
                name: getDocFullName('feature_logs', logId),
                fields: toFirestoreFields({
                    user_id: profile.user_id,
                    log_date: ev.log_date,
                    day_slot: ev.day_slot,
                    event_type: ev.event_type,
                    feature_key: ev.feature_key,
                    detail_value: ev.detail_value,
                    app_version: ev.app_version
                })
            },
            updateTransforms: [
                { fieldPath: 'created_at', setToServerValue: 'REQUEST_TIME' }
            ]
        });
    }

    if (activeProfileState?.remote_synced) {
        const userTransforms = [{ fieldPath: 'last_seen_at', setToServerValue: 'REQUEST_TIME' }];
        if (toggleDelta > 0) {
            userTransforms.push({ fieldPath: 'total_toggles', increment: { integerValue: String(toggleDelta) } });
            activeProfileState.total_toggles = (activeProfileState.total_toggles || 0) + toggleDelta;
        }
        writes.push({
            currentDocument: { exists: true },
            update: {
                name: getDocFullName('users', profile.user_id),
                fields: toFirestoreFields({
                    hide_on_leaderboard: Boolean(currentConfig.hideOnLeaderboard),
                    last_config_json: buildSanitizedConfigJson(currentConfig)
                })
            },
            updateMask: { fieldPaths: ['hide_on_leaderboard', 'last_config_json'] },
            updateTransforms: userTransforms
        });
    }

    // Increment daily & monthly event counters in batch (if not keepalive race, ok if doc missing on brand new day)
    for (const [dayStr, count] of countsByDay.entries()) {
        writes.push({
            currentDocument: { exists: true },
            update: { name: getDocFullName('traffic_daily', dayStr), fields: {} },
            updateMask: { fieldPaths: [] },
            updateTransforms: [
                { fieldPath: 'events_count', increment: { integerValue: String(count) } },
                { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
            ]
        });
    }

    const res = await commitWrites(writes, { keepalive });
    if (res && res.error && !keepalive && pendingEvents.length === 0) {
        // Fallback: send log creates only without existing-doc preconditions if traffic_daily/users wasn't ready
        const logOnlyWrites = writes.filter(w => w.update?.name?.includes('/feature_logs/'));
        if (logOnlyWrites.length > 0) {
            await commitWrites(logOnlyWrites);
        }
    }
    return Boolean(res && !res.error);
}

// ==========================================================================
// 8. 7-DAY LOG ROTATION & MONTH-END DAILY->MONTHLY ROLLOVER COMPACTION
// ==========================================================================

export async function runCompactionIfNeeded(nowMs = Date.now(), { force = false } = {}) {
    if (!isFirebaseConfigured()) return { skipped: true, reason: 'unconfigured' };
    const todayParts = getVietnamDateParts(nowMs);

    if (!force && safeReadLocal(COMPACTION_CHECK_KEY) === todayParts.day) {
        return { skipped: true, reason: 'checked_today_locally' };
    }

    let meta = await getDocument('stats', 'compaction_meta');
    if (!meta) {
        meta = { last_log_cleanup_date: '', last_rolled_month: todayParts.month };
        await commitWrites([{
            currentDocument: { exists: false },
            update: {
                name: getDocFullName('stats', 'compaction_meta'),
                fields: toFirestoreFields(meta)
            },
            updateTransforms: [
                { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
            ]
        }]);
    }

    let deletedLogs = 0;
    let rolledMonths = 0;
    let deletedDailyDocs = 0;

    // 8a. Xóa log quá 7 ngày (log_date < today - 6 days) để xoay vòng đúng 7 ngày (slot 0..6)
    if (!meta.last_log_cleanup_date || meta.last_log_cleanup_date < todayParts.day) {
        const cutoffYmd = addDaysYmd(todayParts.day, -6);
        const staleLogs = await runQuery({
            from: [{ collectionId: 'feature_logs' }],
            where: {
                fieldFilter: {
                    field: { fieldPath: 'log_date' },
                    op: 'LESS_THAN',
                    value: { stringValue: cutoffYmd }
                }
            },
            orderBy: [{ field: { fieldPath: 'log_date' }, direction: 'ASCENDING' }],
            limit: 200
        });

        if (staleLogs.length > 0) {
            const delWrites = staleLogs.map(doc => ({
                delete: getDocFullName('feature_logs', doc._id)
            }));
            const delRes = await commitWrites(delWrites);
            if (delRes && !delRes.error) {
                deletedLogs = staleLogs.length;
            }
        }
    }

    // 8b. Sang tháng mới: tổng hợp toàn bộ ngày của các tháng cũ -> 1 bản ghi traffic_monthly & xóa log ngày cũ
    if (!meta.last_rolled_month || meta.last_rolled_month < todayParts.month) {
        const oldDailyDocs = await runQuery({
            from: [{ collectionId: 'traffic_daily' }],
            where: {
                fieldFilter: {
                    field: { fieldPath: 'month_index' },
                    op: 'LESS_THAN',
                    value: { integerValue: String(todayParts.monthIndex) }
                }
            },
            orderBy: [{ field: { fieldPath: 'month_index' }, direction: 'ASCENDING' }],
            limit: 65
        });

        if (oldDailyDocs.length > 0) {
            const grouped = new Map();
            for (const d of oldDailyDocs) {
                if (!d.month) continue;
                if (!grouped.has(d.month)) grouped.set(d.month, []);
                grouped.get(d.month).push(d);
            }

            const writes = [];
            for (const [monthKey, rows] of grouped.entries()) {
                const { year } = monthIdToParts(monthKey);
                const existingMonthly = await getDocument('traffic_monthly', monthKey);

                let sumDau = 0;
                let peakDau = 0;
                let sumGuests = 0;
                let sumLogged = 0;
                let sumSessions = 0;
                let sumEvents = 0;

                for (const r of rows) {
                    const dau = Number(r.active_users) || 0;
                    sumDau += dau;
                    if (dau > peakDau) peakDau = dau;
                    sumGuests += Number(r.guest_users) || 0;
                    sumLogged += Number(r.logged_users) || 0;
                    sumSessions += Number(r.sessions) || 0;
                    sumEvents += Number(r.events_count) || 0;
                }

                const daysRecorded = Math.min(31, Math.max(Number(existingMonthly?.days_recorded) || 0, rows.length));
                const nextPeakDau = Math.max(Number(existingMonthly?.peak_dau) || 0, peakDau);
                const avgDau = Math.min(nextPeakDau, rows.length > 0 ? Math.round(sumDau / rows.length) : 0);
                const mau = Math.max(Number(existingMonthly?.mau) || 0, nextPeakDau);

                if (existingMonthly?.finalized !== true) {
                    writes.push({
                        currentDocument: existingMonthly ? { exists: true } : { exists: false },
                        update: {
                            name: getDocFullName('traffic_monthly', monthKey),
                            fields: toFirestoreFields({
                                month: monthKey,
                                year: Number(existingMonthly?.year) || year,
                                mau,
                                avg_dau: avgDau,
                                peak_dau: nextPeakDau,
                                guest_users: Math.max(Number(existingMonthly?.guest_users) || 0, sumGuests),
                                logged_users: Math.max(Number(existingMonthly?.logged_users) || 0, sumLogged),
                                total_sessions: Math.max(Number(existingMonthly?.total_sessions) || 0, sumSessions),
                                total_events: Math.max(Number(existingMonthly?.total_events) || 0, sumEvents),
                                days_recorded: daysRecorded,
                                finalized: true
                            })
                        },
                        updateTransforms: [
                            { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
                        ]
                    });
                }

                for (const r of rows) {
                    writes.push({ delete: getDocFullName('traffic_daily', r._id) });
                }
                rolledMonths++;
                deletedDailyDocs += rows.length;
            }

            if (writes.length > 0) {
                await commitWrites(writes);
            }
        }
    }

    // Cập nhật mốc compaction_meta để các user khác trong ngày không chạy lặp
    if (
        meta.last_log_cleanup_date !== todayParts.day ||
        meta.last_rolled_month !== todayParts.month
    ) {
        await commitWrites([{
            update: {
                name: getDocFullName('stats', 'compaction_meta'),
                fields: toFirestoreFields({
                    last_log_cleanup_date: todayParts.day,
                    last_rolled_month: todayParts.month
                })
            },
            updateTransforms: [
                { fieldPath: 'updated_at', setToServerValue: 'REQUEST_TIME' }
            ]
        }]);
    }

    safeWriteLocal(COMPACTION_CHECK_KEY, todayParts.day);
    return { skipped: false, deletedLogs, rolledMonths, deletedDailyDocs };
}

// ==========================================================================
// 9. TOP 5 LEADERBOARD & TRAFFIC OVERVIEW READERS (ON-DEMAND + 5M CACHE)
// ==========================================================================

export async function fetchLeaderboardTop5({ force = false } = {}) {
    if (!isFirebaseConfigured()) return [];
    const now = Date.now();
    if (!force && leaderboardCache.data && now - leaderboardCache.ts < CACHE_TTL_MS) {
        return leaderboardCache.data;
    }

    const docs = await runQuery({
        from: [{ collectionId: 'users' }],
        where: {
            fieldFilter: {
                field: { fieldPath: 'hide_on_leaderboard' },
                op: 'EQUAL',
                value: { booleanValue: false }
            }
        },
        orderBy: [
            { field: { fieldPath: 'current_streak' }, direction: 'DESCENDING' },
            { field: { fieldPath: 'best_streak' }, direction: 'DESCENDING' }
        ],
        limit: 5
    });

    const formatted = docs.map((d, idx) => ({
        rank: idx + 1,
        user_id: d.user_id || d._id || '',
        is_guest: Boolean(d.is_guest),
        display_name: d.display_name || (d.is_guest ? 'Guest' : 'YouTube User'),
        username: d.username || '',
        current_streak: Number(d.current_streak) || 1,
        best_streak: Number(d.best_streak) || 1,
        app_version: d.app_version || ''
    }));
    leaderboardCache = { ts: now, data: formatted };
    return formatted;
}

export async function fetchTrafficOverview(nowMs = Date.now(), { force = false } = {}) {
    if (!isFirebaseConfigured()) return null;
    const now = Date.now();
    if (!force && trafficCache.data && now - trafficCache.ts < CACHE_TTL_MS) {
        return trafficCache.data;
    }

    const todayParts = getVietnamDateParts(nowMs);
    const [todayDoc, monthlyDocs] = await Promise.all([
        getDocument('traffic_daily', todayParts.day),
        runQuery({
            from: [{ collectionId: 'traffic_monthly' }],
            where: {
                fieldFilter: {
                    field: { fieldPath: 'year' },
                    op: 'EQUAL',
                    value: { integerValue: String(todayParts.year) }
                }
            },
            orderBy: [{ field: { fieldPath: 'month' }, direction: 'ASCENDING' }],
            limit: 12
        })
    ]);

    const currentMonthDoc = monthlyDocs.find(m => m.month === todayParts.month) || null;
    let yearlySessions = 0;
    let yearlyEvents = 0;
    for (const m of monthlyDocs) {
        yearlySessions += Number(m.total_sessions) || 0;
        yearlyEvents += Number(m.total_events) || 0;
    }

    const result = {
        today: {
            day: todayParts.day,
            active_users: Number(todayDoc?.active_users) || 0,
            sessions: Number(todayDoc?.sessions) || 0
        },
        month: {
            month: todayParts.month,
            mau: Number(currentMonthDoc?.mau) || 0,
            total_sessions: Number(currentMonthDoc?.total_sessions) || 0
        },
        year: {
            year: todayParts.year,
            total_sessions: yearlySessions,
            total_events: yearlyEvents
        }
    };
    trafficCache = { ts: now, data: result };
    return result;
}

// ==========================================================================
// 10. INIT & PAGE LIFECYCLE BINDINGS (0% IDLE OVERHEAD)
// ==========================================================================

export function initTelemetry() {
    if (!isFirebaseConfigured()) return;

    installAccountMenuSpy();

    if (!lifecycleBound && typeof window !== 'undefined' && typeof document !== 'undefined') {
        lifecycleBound = true;
        const onFlushUnload = () => {
            flushTelemetryQueue({ keepalive: true });
        };
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                flushTelemetryQueue({ keepalive: true });
            }
        });
        window.addEventListener('pagehide', onFlushUnload);
    }

    // Trì hoãn nhẹ để không ảnh hưởng thời gian khởi chạy phát video của YouTube
    nativeSetTimeout(() => {
        syncSessionStart()
            .then(() => {
                nativeSetTimeout(() => {
                    runCompactionIfNeeded().catch(() => {});
                }, 2500);
            })
            .catch(() => {});
    }, 1500);
}
