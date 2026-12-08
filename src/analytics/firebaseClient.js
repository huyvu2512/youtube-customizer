// ==========================================================================
// LIGHTWEIGHT TELEMETRY COLLECTOR — ROUTES STRICTLY THROUGH /API/COLLECT
// ==========================================================================
import { APP_VERSION } from '../core/constants.js';
import { currentConfig, DEFAULT_CONFIG } from '../core/config.js';
import { nativeSetTimeout, nativeClearTimeout } from '../core/nativeTimers.js';

const DEFAULT_COLLECT_API = 'https://youtube.huyvu2512.io.vn/api/sync';
const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;
const GUEST_ID_STORAGE_KEY = 'ytc_guest_profile_id';
const IDB_NAME = 'ytc_db';
const IDB_STORE = 'meta';
const IDB_GUEST_KEY = 'guest_profile_id';
const FLUSH_DEBOUNCE_MS = 2500;
const MAX_BATCH_SIZE = 20;

const PLACEHOLDER_DISPLAY_NAMES = new Set([
    'youtube user',
    'người dùng youtube',
    'guest',
    'avatar image',
    'ảnh đại diện',
    'hình ảnh đại diện',
    'profile image',
    'profile photo',
    'unknown',
    'browser',
    'viewer'
]);

let collectApiOverride = null;
let flushTimer = null;
let pendingEvents = [];
let lifecycleBound = false;
let accountMenuSpyInstalled = false;
let navSyncBound = false;
let sessionStartedKey = null;
let activeProfileState = null;
let inFlightAccountFetch = null;
let inFlightSessionSync = null;

const ALLOWED_CONFIG_KEYS = new Set(Object.keys(DEFAULT_CONFIG));

export function getTelemetryApiUrl() {
    return collectApiOverride !== null ? collectApiOverride : DEFAULT_COLLECT_API;
}

export function setTelemetryApiUrlForTest(url) {
    collectApiOverride = url === null ? null : String(url);
}

export function isTelemetryConfigured() {
    return Boolean(getTelemetryApiUrl());
}

export function resetTelemetryRuntimeForTest() {
    if (flushTimer !== null) {
        nativeClearTimeout(flushTimer);
        flushTimer = null;
    }
    pendingEvents = [];
    sessionStartedKey = null;
    activeProfileState = null;
    inFlightAccountFetch = null;
    inFlightSessionSync = null;
}

function cleanNullableStr(val, maxLen = 128) {
    if (val === null || val === undefined) return null;
    const trimmed = String(val).trim();
    return trimmed ? trimmed.slice(0, maxLen) : null;
}

function cleanDisplayName(val) {
    const clean = cleanNullableStr(val, 100);
    if (!clean) return null;
    if (PLACEHOLDER_DISPLAY_NAMES.has(clean.toLowerCase())) return null;
    if (/^guest\s*#\s*[a-z0-9]{3,8}$/i.test(clean)) return null;
    return clean;
}

function cleanHandle(val) {
    const clean = cleanNullableStr(val, 80);
    if (!clean) return null;
    const compact = clean.replace(/\s+/g, '');
    if (!compact || compact === '@') return null;
    return compact.startsWith('@') ? compact : `@${compact}`;
}

function cleanAvatarUrl(val) {
    const clean = cleanNullableStr(val, 400);
    if (!clean || !clean.startsWith('https://')) return null;
    try {
        const parsed = new URL(clean);
        if (/(^|\.)(ggpht\.com|googleusercontent\.com)$/i.test(parsed.hostname)) {
            return clean;
        }
    } catch (e) {}
    return null;
}

// ==========================================================================
// 1. TIMEZONE (VN UTC+7) & DATE HELPERS
// ==========================================================================

export function getVietnamDateParts(nowMs = Date.now()) {
    const vnMs = Number(nowMs) + VN_OFFSET_MS;
    const vnDate = new Date(vnMs);
    const iso = vnDate.toISOString();
    const year = vnDate.getUTCFullYear();
    const monthNum = vnDate.getUTCMonth() + 1;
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

// ==========================================================================
// 2. USER IDENTITY & FIRST-VISIT YOUTUBE ACCOUNT PROFILE RESOLUTION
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

async function sha1Hex(input) {
    try {
        if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
            const bytes = new TextEncoder().encode(String(input || ''));
            const buf = await crypto.subtle.digest('SHA-1', bytes);
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
    } catch (e) {}
    return '';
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
    if (localId && !/^guest_[a-zA-Z0-9_-]{8,48}$/.test(localId)) localId = null;
    let idbId = await readIdbGuestId();
    if (idbId && !/^guest_[a-zA-Z0-9_-]{8,48}$/.test(idbId)) idbId = null;

    const resolved = localId || idbId || `guest_${generateUuid()}`;
    if (localId !== resolved) safeWriteLocal(GUEST_ID_STORAGE_KEY, resolved);
    if (idbId !== resolved) await writeIdbGuestId(resolved);
    return resolved;
}

function readTextRunField(field) {
    if (!field || typeof field !== 'object') return '';
    if (typeof field.simpleText === 'string') return field.simpleText.trim();
    if (Array.isArray(field.runs)) return field.runs.map(r => r?.text || '').join('').trim();
    return '';
}

function readThumbnailUrl(photoObj) {
    const thumbs = photoObj?.thumbnails;
    if (!Array.isArray(thumbs) || thumbs.length === 0) return null;
    const best = thumbs[thumbs.length - 1]?.url || thumbs[0]?.url || '';
    return cleanAvatarUrl(best);
}

function parseAccountHeaderObj(header) {
    if (!header || typeof header !== 'object') return null;
    const displayName = cleanDisplayName(
        readTextRunField(header.accountName) ||
        readTextRunField(header.name) ||
        readTextRunField(header.title)
    );
    const username = cleanHandle(readTextRunField(header.channelHandle));
    const avatarUrl = readThumbnailUrl(header.accountPhoto || header.thumbnail);
    if (displayName || username || avatarUrl) {
        return { displayName, username, avatarUrl };
    }
    return null;
}

export function extractAccountInfoFromMenuPayload(payload) {
    if (!payload || typeof payload !== 'object') return null;
    try {
        const directHeader = payload?.header?.activeAccountHeaderRenderer || payload?.activeAccountHeaderRenderer;
        const fromDirect = parseAccountHeaderObj(directHeader);
        if (fromDirect) return fromDirect;

        const candidates = [];
        const actions = Array.isArray(payload.actions) ? payload.actions : [];
        for (const act of actions) {
            const menu = act?.openPopupAction?.popup?.multiPageMenuRenderer;
            if (!menu) continue;
            const headerRenderer =
                menu.header?.activeAccountHeaderRenderer ||
                menu.header?.googleAccountHeaderRenderer;
            const fromHeader = parseAccountHeaderObj(headerRenderer);
            if (fromHeader) return fromHeader;
            if (Array.isArray(menu.sections)) candidates.push(...menu.sections);
        }

        if (Array.isArray(payload.sections)) candidates.push(...payload.sections);
        for (const sec of candidates) {
            const items = sec?.multiPageMenuSectionRenderer?.items || sec?.accountSectionListRenderer?.contents || [];
            for (const item of items) {
                const subContents = item?.accountItemSectionRenderer?.contents || [item];
                for (const sub of subContents) {
                    const accItem = sub?.accountItemRenderer;
                    if (accItem && accItem.isSelected === true) {
                        const parsed = parseAccountHeaderObj(accItem);
                        if (parsed) return parsed;
                    }
                }
            }
        }
    } catch (e) {}
    return null;
}

function readCookieValue(name) {
    try {
        if (typeof document === 'undefined' || !document.cookie) return '';
        const parts = document.cookie.split(';');
        for (const rawPart of parts) {
            const eq = rawPart.indexOf('=');
            if (eq <= 0) continue;
            const k = rawPart.slice(0, eq).trim();
            if (k === name) return decodeURIComponent(rawPart.slice(eq + 1).trim());
        }
    } catch (e) {}
    return '';
}

/**
 * Compute standard same-origin YouTube SAPISIDHASH Authorization header in memory only.
 * Never transmits cookies or tokens outside youtube.com.
 */
async function buildSameOriginSapisidHeader(origin) {
    const ts = Math.floor(Date.now() / 1000);
    const schemes = [
        ['SAPISIDHASH', readCookieValue('SAPISID') || readCookieValue('__Secure-3PAPISID')],
        ['SAPISID1PHASH', readCookieValue('__Secure-1PAPISID')],
        ['SAPISID3PHASH', readCookieValue('__Secure-3PAPISID')]
    ];
    const parts = [];
    for (const [label, secret] of schemes) {
        if (!secret) continue;
        const digest = await sha1Hex(`${ts} ${secret} ${origin}`);
        if (digest) parts.push(`${label} ${ts}_${digest}`);
    }
    return parts.join(' ');
}

export async function fetchYouTubeAccountProfile(ytcfgInput = null, fetchImpl = typeof fetch === 'function' ? fetch : null) {
    if (typeof window === 'undefined' || typeof fetchImpl !== 'function') return null;
    if (inFlightAccountFetch) return inFlightAccountFetch;

    inFlightAccountFetch = (async () => {
        try {
            const ytcfg = ytcfgInput || window.ytcfg;
            const isLoggedIn = Boolean(ytcfg?.get?.('LOGGED_IN'));
            if (!isLoggedIn) return null;

            const origin = (typeof location !== 'undefined' && /^https:\/\/[^/]*youtube\.com$/i.test(location.origin))
                ? location.origin
                : 'https://www.youtube.com';

            const apiKey = ytcfg?.get?.('INNERTUBE_API_KEY') || ytcfg?.data_?.INNERTUBE_API_KEY || '';
            const clientVersion = ytcfg?.get?.('INNERTUBE_CLIENT_VERSION') || ytcfg?.data_?.INNERTUBE_CLIENT_VERSION || '2.20260101.00.00';
            const context = ytcfg?.get?.('INNERTUBE_CONTEXT') || {
                client: {
                    clientName: 'WEB',
                    clientVersion
                }
            };
            const authUser = String(ytcfg?.get?.('SESSION_INDEX') ?? '0');
            const pageId = ytcfg?.get?.('DELEGATED_SESSION_ID') || '';

            const headers = {
                'Content-Type': 'application/json',
                'X-Origin': origin,
                'X-Youtube-Client-Name': '1',
                'X-Youtube-Client-Version': clientVersion,
                'X-Goog-AuthUser': authUser
            };
            if (pageId) headers['X-Goog-PageId'] = String(pageId);

            const authHeader = await buildSameOriginSapisidHeader(origin);
            if (authHeader) headers.Authorization = authHeader;

            const endpoint = `${origin}/youtubei/v1/account/account_menu?prettyPrint=false${apiKey ? `&key=${encodeURIComponent(apiKey)}` : ''}`;
            const res = await fetchImpl(endpoint, {
                method: 'POST',
                credentials: 'include',
                headers,
                body: JSON.stringify({
                    context,
                    deviceTheme: 'DEVICE_THEME_SUPPORTED',
                    userInterfaceTheme: 'USER_INTERFACE_THEME_DARK'
                })
            });
            if (!res || !res.ok) return null;
            const json = await res.json();
            return extractAccountInfoFromMenuPayload(json);
        } catch (e) {
            return null;
        } finally {
            inFlightAccountFetch = null;
        }
    })();

    return inFlightAccountFetch;
}

function readDomYouTubeAccountInfo() {
    if (typeof document === 'undefined') return { displayName: null, username: null, avatarUrl: null };
    let displayName = null;
    let username = null;
    let avatarUrl = null;
    try {
        const header = document.querySelector('ytd-active-account-header-renderer');
        if (header) {
            const nameEl = header.querySelector('#account-name');
            if (nameEl?.textContent) displayName = cleanDisplayName(nameEl.textContent);
            const handleEl = header.querySelector('#channel-handle');
            if (handleEl?.textContent) username = cleanHandle(handleEl.textContent);
            const imgEl = header.querySelector('#avatar img[src], yt-img-shadow img[src]');
            if (imgEl?.getAttribute('src')) avatarUrl = cleanAvatarUrl(imgEl.getAttribute('src'));
        }
    } catch (e) {}
    return { displayName, username, avatarUrl };
}

function readInitialDataAccountInfo() {
    if (typeof window === 'undefined' || !window.ytInitialData) return null;
    return extractAccountInfoFromMenuPayload(window.ytInitialData);
}

function cacheYtAccountProfile(userId, info) {
    if (!userId || !info) return;
    const clean = {
        displayName: cleanDisplayName(info.displayName),
        username: cleanHandle(info.username),
        avatarUrl: cleanAvatarUrl(info.avatarUrl)
    };
    if (!clean.displayName && !clean.username && !clean.avatarUrl) return;
    safeWriteLocal(`ytc_yt_profile_${userId}`, JSON.stringify(clean));
    if (activeProfileState && activeProfileState.user_id === userId) {
        if (clean.displayName) activeProfileState.display_name = clean.displayName;
        if (clean.username) activeProfileState.username = clean.username;
        if (clean.avatarUrl) activeProfileState.avatar_url = clean.avatarUrl;
    }
}

function readCachedYtAccountProfile(userId) {
    try {
        const raw = safeReadLocal(`ytc_yt_profile_${userId}`);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return {
            displayName: cleanDisplayName(parsed?.displayName),
            username: cleanHandle(parsed?.username),
            avatarUrl: cleanAvatarUrl(parsed?.avatarUrl)
        };
    } catch (e) {
        return {};
    }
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
                if (!res || !res.ok) return;
                res.clone().json().then((json) => {
                    const info = extractAccountInfoFromMenuPayload(json);
                    if (info && activeProfileState && !activeProfileState.is_guest) {
                        const neededPatch = (!activeProfileState.display_name && info.displayName) ||
                            (!activeProfileState.username && info.username) ||
                            (!activeProfileState.avatar_url && info.avatarUrl);
                        cacheYtAccountProfile(activeProfileState.user_id, info);
                        if (neededPatch) {
                            syncProfileUpdate(activeProfileState.user_id, info).catch(() => {});
                        }
                    }
                }).catch(() => {});
            }).catch(() => {});
        }
        return p;
    };
}

async function waitForYtCfgReady(maxWaitMs = 4000) {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
        const cfg = window.ytcfg;
        if (cfg?.get && (cfg.get('INNERTUBE_API_KEY') || cfg.get('DATASYNC_ID') || cfg.get('DELEGATED_SESSION_ID'))) {
            return;
        }
        await new Promise(resolve => nativeSetTimeout(resolve, 120));
    }
}

export async function resolveUserIdentity({ skipActiveFetch = false } = {}) {
    await waitForYtCfgReady();

    const ytcfg = typeof window !== 'undefined' ? window.ytcfg : null;
    const isLoggedIn = Boolean(ytcfg?.get?.('LOGGED_IN'));
    const guestId = await getOrCreatePersistentGuestId();

    if (isLoggedIn) {
        const rawKey =
            ytcfg?.get?.('DELEGATED_SESSION_ID') ||
            ytcfg?.get?.('CHANNEL_ID') ||
            ytcfg?.get?.('DATASYNC_ID') ||
            'logged_fallback';
        const userId = `yt_${await sha256Hex16(rawKey)}`;
        const domInfo = readDomYouTubeAccountInfo();
        const initInfo = readInitialDataAccountInfo() || {};
        const cached = readCachedYtAccountProfile(userId);

        let displayName = cleanDisplayName(domInfo.displayName || initInfo.displayName || cached.displayName);
        let username = cleanHandle(domInfo.username || initInfo.username || cached.username);
        let avatarUrl = cleanAvatarUrl(domInfo.avatarUrl || initInfo.avatarUrl || cached.avatarUrl);

        if (!skipActiveFetch && (!displayName || !username)) {
            const fetched = await fetchYouTubeAccountProfile(ytcfg);
            if (fetched) {
                displayName = cleanDisplayName(displayName || fetched.displayName);
                username = cleanHandle(username || fetched.username);
                avatarUrl = cleanAvatarUrl(avatarUrl || fetched.avatarUrl);
            }
        }

        if (displayName || username || avatarUrl) {
            cacheYtAccountProfile(userId, { displayName, username, avatarUrl });
        }

        return {
            user_id: userId,
            is_guest: false,
            display_name: displayName,
            username,
            avatar_url: avatarUrl,
            linked_guest_id: guestId
        };
    }

    return {
        user_id: guestId,
        is_guest: true,
        display_name: null,
        username: null,
        avatar_url: null,
        linked_guest_id: null
    };
}

// ==========================================================================
// 3. SANITIZED CONFIG & PLATFORM METADATA
// ==========================================================================

export function buildSanitizedConfigObject(cfg = currentConfig) {
    const clean = {};
    let count = 0;
    for (const [k, v] of Object.entries(cfg || {})) {
        if (
            !ALLOWED_CONFIG_KEYS.has(k) ||
            k === 'aiApiKey' ||
            k === 'aiCustomBaseUrl' ||
            k === 'aiCustomModel' ||
            k === 'chatOverlay'
        ) {
            continue;
        }
        if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'string') {
            clean[k] = typeof v === 'string' ? v.slice(0, 32) : v;
            count++;
        }
        if (count >= 64) break;
    }
    return count > 0 ? clean : null;
}

export function buildSanitizedConfigJson(cfg = currentConfig) {
    const obj = buildSanitizedConfigObject(cfg);
    if (!obj) return '{}';
    const json = JSON.stringify(obj);
    return json.length <= 2000 ? json : json.slice(0, 2000);
}

export function detectBrowserPlatform() {
    if (typeof navigator === 'undefined') return null;
    const ua = navigator.userAgent || '';
    const edg = ua.match(/Edg\/(\d+)/);
    if (edg) return `Edge ${edg[1]}`;
    const opr = ua.match(/(?:OPR|Opera)\/(\d+)/);
    if (opr) return `Opera ${opr[1]}`;
    const chr = ua.match(/Chrome\/(\d+)/);
    if (chr) return `Chrome ${chr[1]}`;
    const ff = ua.match(/Firefox\/(\d+)/);
    if (ff) return `Firefox ${ff[1]}`;
    const saf = ua.match(/Version\/(\d+).*Safari/);
    if (saf) return `Safari ${saf[1]}`;
    return null;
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
    if (userId && state) safeWriteLocal(`ytc_streak_${userId}`, JSON.stringify(state));
}

// ==========================================================================
// 4. WEB /API/COLLECT TRANSPORT
// ==========================================================================

async function postCollectApi(body, { keepalive = false } = {}) {
    const apiUrl = getTelemetryApiUrl();
    if (!apiUrl || typeof fetch !== 'function') return null;
    try {
        const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify(body),
            keepalive: Boolean(keepalive)
        });
        if (!res.ok) return null;
        return await res.json();
    } catch (e) {
        return null;
    }
}

async function syncProfileUpdate(userId, info) {
    if (!isTelemetryConfigured() || !userId || userId.startsWith('guest_')) return null;
    return postCollectApi({
        type: 'profile_update',
        user: {
            uid: userId,
            displayName: cleanDisplayName(info?.displayName),
            username: cleanHandle(info?.username),
            avatarUrl: cleanAvatarUrl(info?.avatarUrl)
        }
    });
}

export async function syncSessionStart(nowMs = Date.now()) {
    if (!isTelemetryConfigured()) return null;
    if (inFlightSessionSync) return inFlightSessionSync;

    inFlightSessionSync = (async () => {
        const identity = await resolveUserIdentity();
        const todayParts = getVietnamDateParts(nowMs);
        const sessionDayKey = `${identity.user_id}:${todayParts.day}`;
        if (sessionStartedKey === sessionDayKey && activeProfileState) {
            if (!identity.is_guest && (
                (!activeProfileState.display_name && identity.display_name) ||
                (!activeProfileState.username && identity.username)
            )) {
                await syncProfileUpdate(identity.user_id, {
                    displayName: identity.display_name,
                    username: identity.username,
                    avatarUrl: identity.avatar_url
                });
                activeProfileState.display_name = identity.display_name || activeProfileState.display_name;
                activeProfileState.username = identity.username || activeProfileState.username;
            }
            return activeProfileState;
        }
        sessionStartedKey = sessionDayKey;

        const localStreak = readLocalStreakCache(identity.user_id);
        const seenDauDay = safeReadLocal(`ytc_dau_day_${identity.user_id}`) || null;
        const seenMauMonth = safeReadLocal(`ytc_mau_month_${identity.user_id}`) || null;

        const userPayload = {
            uid: identity.user_id,
            user_id: identity.user_id,
            isGuest: identity.is_guest,
            is_guest: identity.is_guest,
            displayName: identity.display_name,
            display_name: identity.display_name,
            username: identity.username,
            avatarUrl: identity.avatar_url,
            appVersion: APP_VERSION,
            uiLanguage: cleanNullableStr(currentConfig.language, 16),
            platform: detectBrowserPlatform(),
            linkedGuestId: identity.linked_guest_id,
            lastConfig: buildSanitizedConfigObject(currentConfig)
        };

        const res = await postCollectApi({
            type: 'session_start',
            user: userPayload,
            local_streak: localStreak,
            seen_dau_day: seenDauDay,
            seen_mau_month: seenMauMonth
        });

        if (res && res.ok && res.profile) {
            activeProfileState = res.profile;
            writeLocalStreakCache(identity.user_id, {
                current_streak: res.profile.current_streak,
                best_streak: res.profile.best_streak,
                last_active_date: res.profile.last_active_date,
                total_sessions: res.profile.total_sessions,
                total_toggles: res.profile.total_toggles
            });
            safeWriteLocal(`ytc_dau_day_${identity.user_id}`, res.profile.day || todayParts.day);
            safeWriteLocal(`ytc_mau_month_${identity.user_id}`, res.profile.month || todayParts.month);
        } else {
            activeProfileState = userPayload;
        }
        return activeProfileState;
    })();

    try {
        return await inFlightSessionSync;
    } finally {
        inFlightSessionSync = null;
    }
}

export function trackFeatureEvent(eventType, featureKey, detailValue = null, nowMs = Date.now()) {
    if (!isTelemetryConfigured() || !featureKey) return;

    const todayParts = getVietnamDateParts(nowMs);
    pendingEvents.push({
        eventType: String(eventType || 'action'),
        featureKey: String(featureKey).slice(0, 64),
        detailValue: cleanNullableStr(detailValue, 128),
        logDate: todayParts.day,
        daySlot: todayParts.daySlot,
        appVersion: APP_VERSION
    });

    if (pendingEvents.length >= MAX_BATCH_SIZE) {
        flushTelemetryQueue();
        return;
    }

    if (flushTimer !== null) nativeClearTimeout(flushTimer);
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
    if (!isTelemetryConfigured() || pendingEvents.length === 0) return false;

    const batch = pendingEvents.splice(0, MAX_BATCH_SIZE);
    let userPayload = activeProfileState;
    if (!userPayload) {
        try {
            const identity = await resolveUserIdentity();
            userPayload = { ...identity, appVersion: APP_VERSION };
        } catch (e) {
            return false;
        }
    }

    const batchDay = batch[0]?.logDate || getVietnamDateParts(Date.now()).day;
    const uidForDay = userPayload.user_id || userPayload.uid;
    if (uidForDay && sessionStartedKey && sessionStartedKey !== `${uidForDay}:${batchDay}`) {
        syncSessionStart().catch(() => {});
    }

    const res = await postCollectApi({
        type: 'events_batch',
        user: {
            uid: userPayload.user_id || userPayload.uid,
            appVersion: APP_VERSION,
            lastConfig: buildSanitizedConfigObject(currentConfig)
        },
        events: batch
    }, { keepalive });

    return Boolean(res && res.ok);
}

export function initTelemetry() {
    if (!isTelemetryConfigured()) return;

    installAccountMenuSpy();

    if (!lifecycleBound && typeof window !== 'undefined' && typeof document !== 'undefined') {
        lifecycleBound = true;
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                flushTelemetryQueue({ keepalive: true });
            }
        });
        window.addEventListener('pagehide', () => {
            flushTelemetryQueue({ keepalive: true });
        });
    }

    if (!navSyncBound && typeof document !== 'undefined') {
        navSyncBound = true;
        document.addEventListener('yt-navigate-finish', () => {
            nativeSetTimeout(() => {
                syncSessionStart().catch(() => {});
            }, 600);
        });
    }

    nativeSetTimeout(() => {
        syncSessionStart().catch(() => {});
    }, 800);
}
