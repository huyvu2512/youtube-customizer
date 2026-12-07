// ==========================================================================
// LIGHTWEIGHT TELEMETRY COLLECTOR — ROUTES STRICTLY THROUGH /API/COLLECT
// ==========================================================================
import { APP_VERSION } from '../core/constants.js';
import { currentConfig } from '../core/config.js';
import { nativeSetTimeout, nativeClearTimeout } from '../core/nativeTimers.js';

const DEFAULT_COLLECT_API = 'https://youtube.huyvu2512.io.vn/api/collect';
const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;
const GUEST_ID_STORAGE_KEY = 'ytc_guest_profile_id';
const IDB_NAME = 'ytc_db';
const IDB_STORE = 'meta';
const IDB_GUEST_KEY = 'guest_profile_id';
const FLUSH_DEBOUNCE_MS = 2500;
const MAX_BATCH_SIZE = 20;

let collectApiOverride = null;
let flushTimer = null;
let pendingEvents = [];
let lifecycleBound = false;
let accountMenuSpyInstalled = false;
let sessionStartedKey = null;
let activeProfileState = null;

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
// 2. USER IDENTITY & PERSISTENT CHROME PROFILE GUEST ID (NO COOKIES/TOKENS)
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

export function extractAccountInfoFromMenuPayload(payload) {
    try {
        const actions = payload?.actions || [];
        for (const act of actions) {
            const header = act?.openPopupAction?.popup?.multiPageMenuRenderer?.header?.activeAccountHeaderRenderer;
            if (header) {
                const nameRuns = header.accountName?.runs || [];
                const displayName = (header.accountName?.simpleText || nameRuns.map(r => r.text).join('') || '').trim();
                const handleRuns = header.channelHandle?.runs || [];
                const username = (header.channelHandle?.simpleText || handleRuns.map(r => r.text).join('') || '').trim();
                if (displayName || username) return { displayName, username };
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
                if (!res || !res.ok) return;
                res.clone().json().then((json) => {
                    const info = extractAccountInfoFromMenuPayload(json);
                    if (info && activeProfileState && !activeProfileState.is_guest) {
                        cacheYtAccountProfile(activeProfileState.user_id, info);
                    }
                }).catch(() => {});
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
        return raw ? JSON.parse(raw) : null;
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
    return { displayName: displayName.slice(0, 100), username: username.slice(0, 80) };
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
        const userId = `yt_${await sha256Hex16(rawKey)}`;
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
// 3. SANITIZED CONFIG & PLATFORM METADATA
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
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            keepalive: Boolean(keepalive)
        });
        if (!res.ok) return null;
        return await res.json();
    } catch (e) {
        return null;
    }
}

export async function syncSessionStart(nowMs = Date.now()) {
    if (!isTelemetryConfigured()) return null;

    const identity = await resolveUserIdentity();
    if (sessionStartedKey === identity.user_id && activeProfileState) {
        return activeProfileState;
    }
    sessionStartedKey = identity.user_id;

    const todayParts = getVietnamDateParts(nowMs);
    const localStreak = readLocalStreakCache(identity.user_id);
    const seenDauDay = safeReadLocal(`ytc_dau_day_${identity.user_id}`) || '';
    const seenMauMonth = safeReadLocal(`ytc_mau_month_${identity.user_id}`) || '';

    const userPayload = {
        user_id: identity.user_id,
        is_guest: identity.is_guest,
        display_name: identity.display_name,
        username: identity.username,
        app_version: APP_VERSION,
        ui_language: String(currentConfig.language || 'auto').slice(0, 16),
        platform: detectBrowserPlatform(),
        linked_guest_id: identity.linked_guest_id,
        last_config_json: buildSanitizedConfigJson(currentConfig)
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
}

export function trackFeatureEvent(eventType, featureKey, detailValue = '', nowMs = Date.now()) {
    if (!isTelemetryConfigured() || !featureKey) return;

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
            userPayload = { ...identity, app_version: APP_VERSION };
        } catch (e) {
            return false;
        }
    }

    const res = await postCollectApi({
        type: 'events_batch',
        user: {
            user_id: userPayload.user_id,
            app_version: APP_VERSION,
            last_config_json: buildSanitizedConfigJson(currentConfig)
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

    nativeSetTimeout(() => {
        syncSessionStart().catch(() => {});
    }, 1500);
}
