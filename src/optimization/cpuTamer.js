// ==========================================================================
// YOUTUBE CPU TAMER BY ANIMATION FRAME (GOM NHỊP TIMER NATIVE KHI PHÁT VIDEO)
// - Mặc định tắt; khi bật chỉ gom các timer bắn dày (< 800ms) trong lúc đang phát
// - Giữ nguyên timer nội bộ của YouTube Customizer qua nativeTimers.js
// - Tự nhường nếu phát hiện người dùng đã cài script CPU Tamer rời bên ngoài
// - Dọn sạch listener, SVG tick & watchdog 125ms ngay khi tắt (0% CPU khi OFF)
// ==========================================================================
import { currentConfig, onConfigChange } from '../core/config.js';
import {
    nativeSetTimeout,
    nativeClearTimeout,
    nativeSetInterval,
    nativeClearInterval,
    nativeRequestAnimationFrame
} from '../core/nativeTimers.js';

const TICK_ELEMENT_ID = 'ytc-af-tick';
const WATCHDOG_INTERVAL_MS = 125;
const COALESCE_WINDOW_MS = 800;

let isHooked = false;
let isRuntimeActive = false;
let listenersRegistered = false;
let deferredExternal = false;
let cleanIframeUpgraded = false;
let lastPlaybackTime = 0;

let refSetTimeout = nativeSetTimeout;
let refSetInterval = nativeSetInterval;
let refClearTimeout = nativeClearTimeout;
let refClearInterval = nativeClearInterval;
let refRaf = nativeRequestAnimationFrame;

let tickElement = null;
let pendingFrameResolve = null;
let lastWatchdogResolve = null;
let watchdogIntervalId = null;
let frameTokenCounter = 0;
let activeFramePromise = null;

const pendingTimerIds = new Set();

/** Phát hiện script YouTube CPU Tamer rời bên ngoài (CY Fung). */
export function hasExternalCpuTamer(win = typeof window !== 'undefined' ? window : globalThis) {
    if (!win) return false;
    return !!(win.nzsxclvflluv || (typeof win.__j6YiAc__ === 'number' && !win.__ytcCpuTamerActive));
}

/** Điều kiện thuần quyết định có nên gom timer theo nhịp khung hình hay cho chạy thẳng. */
export function shouldCoalesceTimer(nowMs, playbackMs, lastCallMs, windowMs = COALESCE_WINDOW_MS) {
    if (!Number.isFinite(nowMs) || !Number.isFinite(playbackMs) || !Number.isFinite(lastCallMs)) {
        return false;
    }
    return playbackMs > 0 && (nowMs - playbackMs) < windowMs && (nowMs - lastCallMs) < windowMs;
}

function onPlaybackTimeUpdate() {
    lastPlaybackTime = Date.now();
}

function ensureTickElement() {
    if (typeof document === 'undefined' || !document.documentElement) return null;
    if (tickElement && tickElement.isConnected) return tickElement;

    const existing = document.getElementById(TICK_ELEMENT_ID);
    if (existing) {
        tickElement = existing;
        return existing;
    }

    const el = document.createElementNS('http://www.w3.org/2000/svg', 'ytcframe');
    if (!('onanimationiteration' in el)) return null;
    el.id = TICK_ELEMENT_ID;
    el.onanimationiteration = null;
    document.documentElement.insertBefore(el, document.documentElement.firstChild);
    tickElement = el;
    return el;
}

function triggerPendingFrame() {
    const resolve = pendingFrameResolve;
    if (!resolve) return;
    pendingFrameResolve = null;
    lastWatchdogResolve = null;
    if (tickElement) tickElement.onanimationiteration = null;
    frameTokenCounter = (frameTokenCounter + 1) & 0x3fffffff;
    resolve(frameTokenCounter);
}

function waitForNextFrame() {
    if (activeFramePromise) return activeFramePromise;

    activeFramePromise = new Promise((resolve) => {
        const done = (token) => {
            activeFramePromise = null;
            resolve(token);
        };
        pendingFrameResolve = done;

        const el = ensureTickElement();
        if (el) {
            el.onanimationiteration = triggerPendingFrame;
        } else {
            refRaf(() => {
                if (pendingFrameResolve === done) {
                    pendingFrameResolve = null;
                    frameTokenCounter = (frameTokenCounter + 1) & 0x3fffffff;
                    done(frameTokenCounter);
                }
            });
        }
    });

    return activeFramePromise;
}

function upgradeNativeTimersFromCleanIframe(win) {
    if (typeof document === 'undefined' || !win || deferredExternal) return;
    try {
        const frameId = 'ytc-clean-timers-frame';
        if (document.getElementById(frameId)) return;

        const frame = document.createElement('iframe');
        frame.id = frameId;
        frame.sandbox = 'allow-same-origin';
        const holder = document.createElement('noscript');
        holder.appendChild(frame);

        const attach = () => {
            const root = document.documentElement;
            if (!root || deferredExternal) return;
            root.appendChild(holder);
            try {
                const fc = frame.contentWindow;
                if (fc && typeof fc.setTimeout === 'function' && typeof fc.setInterval === 'function') {
                    refSetTimeout = fc.setTimeout.bind(win);
                    refSetInterval = fc.setInterval.bind(win);
                    refClearTimeout = fc.clearTimeout.bind(win);
                    refClearInterval = fc.clearInterval.bind(win);
                    if (typeof fc.requestAnimationFrame === 'function') {
                        refRaf = fc.requestAnimationFrame.bind(win);
                    }
                }
            } catch (e) {}
            const removeHolder = () => {
                try { holder.remove(); } catch (e) {}
            };
            if (document.readyState !== 'loading') {
                nativeSetTimeout(removeHolder, 200);
            } else {
                win.addEventListener('DOMContentLoaded', () => nativeSetTimeout(removeHolder, 200), { once: true });
            }
        };

        if (document.documentElement) {
            attach();
        } else {
            win.addEventListener('DOMContentLoaded', attach, { once: true });
        }
    } catch (e) {}
}

export function stopCpuTamerRuntime() {
    isRuntimeActive = false;
    if (typeof document !== 'undefined') {
        document.removeEventListener('timeupdate', onPlaybackTimeUpdate, true);
    }
    if (watchdogIntervalId !== null) {
        refClearInterval(watchdogIntervalId);
        watchdogIntervalId = null;
    }
    if (tickElement) {
        tickElement.onanimationiteration = null;
        try { tickElement.remove(); } catch (e) {}
        tickElement = null;
    }
    triggerPendingFrame();
    pendingTimerIds.clear();
    lastWatchdogResolve = null;
    try {
        if (typeof window !== 'undefined') delete window.__ytcCpuTamerActive;
    } catch (e) {}
}

export function syncCpuTamerState() {
    const win = typeof window !== 'undefined' ? window : globalThis;
    if (!currentConfig.cpuTamer || deferredExternal || hasExternalCpuTamer(win)) {
        if (hasExternalCpuTamer(win)) deferredExternal = true;
        stopCpuTamerRuntime();
        return;
    }

    if (isRuntimeActive) return;
    isRuntimeActive = true;
    if (!cleanIframeUpgraded) {
        cleanIframeUpgraded = true;
        upgradeNativeTimersFromCleanIframe(win);
    }
    try {
        if (win) win.__ytcCpuTamerActive = true;
    } catch (e) {}

    if (typeof document !== 'undefined') {
        document.addEventListener('timeupdate', onPlaybackTimeUpdate, true);
    }
    ensureTickElement();

    if (watchdogIntervalId === null) {
        watchdogIntervalId = refSetInterval(() => {
            if (!isRuntimeActive) {
                stopCpuTamerRuntime();
                return;
            }
            if (lastWatchdogResolve === pendingFrameResolve) {
                if (lastWatchdogResolve !== null) {
                    triggerPendingFrame();
                }
            } else {
                lastWatchdogResolve = pendingFrameResolve;
            }
        }, WATCHDOG_INTERVAL_MS);
    }
}

export function initCpuTamer() {
    const win = typeof window !== 'undefined' ? window : globalThis;
    if (!win) return;

    if (!listenersRegistered) {
        listenersRegistered = true;
        onConfigChange(syncCpuTamerState);
    }

    if (hasExternalCpuTamer(win)) {
        deferredExternal = true;
        stopCpuTamerRuntime();
        return;
    }

    if (!isHooked) {
        isHooked = true;

        async function runCoalesced(handler, store) {
            const now = Date.now();
            if (isRuntimeActive && shouldCoalesceTimer(now, lastPlaybackTime, store.lastRunTime)) {
                const cid = store.cid;
                pendingTimerIds.add(cid);
                const token = await waitForNextFrame();
                const stillPending = pendingTimerIds.delete(cid);
                if (!stillPending) return;
                if (isRuntimeActive && token === store.lastFrameToken) return;
                store.lastFrameToken = token;
            }
            store.lastRunTime = Date.now();
            handler();
        }

        const wrapScheduler = (nativeFn) => function (fn, ms = 0, ...args) {
            if (!isRuntimeActive || deferredExternal || typeof fn !== 'function') {
                return nativeFn(fn, ms, ...args);
            }
            const store = { lastRunTime: Date.now(), lastFrameToken: -1, cid: 0 };
            const boundFn = args.length > 0 ? fn.bind(null, ...args) : fn;
            store.cid = nativeFn(runCoalesced, ms, boundFn, store);
            return store.cid;
        };

        const wrapClear = (nativeClearFn) => function (cid) {
            if (cid) pendingTimerIds.delete(cid);
            return nativeClearFn(cid);
        };

        const wrappedSetTimeout = wrapScheduler((...a) => refSetTimeout(...a));
        const wrappedSetInterval = wrapScheduler((...a) => refSetInterval(...a));
        const wrappedClearTimeout = wrapClear((cid) => refClearTimeout(cid));
        const wrappedClearInterval = wrapClear((cid) => refClearInterval(cid));

        try {
            wrappedSetTimeout.toString = nativeSetTimeout.toString.bind(nativeSetTimeout);
            wrappedSetInterval.toString = nativeSetInterval.toString.bind(nativeSetInterval);
            wrappedClearTimeout.toString = nativeClearTimeout.toString.bind(nativeClearTimeout);
            wrappedClearInterval.toString = nativeClearInterval.toString.bind(nativeClearInterval);
        } catch (e) {}

        try {
            win.setTimeout = wrappedSetTimeout;
            win.setInterval = wrappedSetInterval;
            win.clearTimeout = wrappedClearTimeout;
            win.clearInterval = wrappedClearInterval;
        } catch (e) {}
    }

    syncCpuTamerState();
}
