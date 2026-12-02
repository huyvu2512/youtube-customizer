// ==========================================================================
// NATIVE TIMER REFERENCES (CAPTURED BEFORE CPU TAMER WRAPS WINDOW TIMERS)
// ==========================================================================

const timerScope = typeof window !== 'undefined' ? window : globalThis;

export const nativeSetTimeout = typeof timerScope.setTimeout === 'function'
    ? timerScope.setTimeout.bind(timerScope)
    : (...args) => setTimeout(...args);

export const nativeClearTimeout = typeof timerScope.clearTimeout === 'function'
    ? timerScope.clearTimeout.bind(timerScope)
    : (id) => clearTimeout(id);

export const nativeSetInterval = typeof timerScope.setInterval === 'function'
    ? timerScope.setInterval.bind(timerScope)
    : (...args) => setInterval(...args);

export const nativeClearInterval = typeof timerScope.clearInterval === 'function'
    ? timerScope.clearInterval.bind(timerScope)
    : (id) => clearInterval(id);

export const nativeRequestAnimationFrame = typeof timerScope.requestAnimationFrame === 'function'
    ? timerScope.requestAnimationFrame.bind(timerScope)
    : (cb) => nativeSetTimeout(() => cb(Date.now()), 16);
