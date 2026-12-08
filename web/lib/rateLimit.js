// ==========================================================================
// SHARED ANTI-SPAM, ORIGIN GUARD & SLIDING-WINDOW RATE LIMITER
// ==========================================================================

const buckets = new Map();
const ALLOWED_ORIGIN_RE = /^https:\/\/((www|m)\.youtube\.com|youtube\.huyvu2512\.io\.vn)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/i;

export function clearRateLimitsForTest() {
    buckets.clear();
}

export function getClientIp(req) {
    const fwd = req?.headers?.['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) {
        return fwd.split(',')[0].trim();
    }
    const real = req?.headers?.['x-real-ip'];
    if (typeof real === 'string' && real.trim()) {
        return real.trim();
    }
    return req?.socket?.remoteAddress || 'unknown';
}

export function isAllowedBrowserOrigin(req) {
    const origin = req?.headers?.origin;
    if (typeof origin !== 'string' || !origin.trim()) return true;
    return ALLOWED_ORIGIN_RE.test(origin.trim());
}

function getBucketMap(name) {
    let map = buckets.get(name);
    if (!map) {
        map = new Map();
        buckets.set(name, map);
    }
    return map;
}

export function consumeRateLimit(bucketName, key, { windowMs = 60000, max = 30, nowMs = Date.now() } = {}) {
    const map = getBucketMap(bucketName);
    const id = String(key || 'anon');
    const prev = map.get(id) || [];
    const active = prev.filter((ts) => nowMs - ts < windowMs);

    if (active.length >= max) {
        map.set(id, active);
        const oldest = active[0] || nowMs;
        const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
        return { allowed: false, remaining: 0, retryAfterSec };
    }

    active.push(nowMs);
    map.set(id, active);

    if (map.size > 500) {
        for (const [k, stamps] of map.entries()) {
            if (!stamps.some((ts) => nowMs - ts < windowMs)) {
                map.delete(k);
            }
        }
    }

    return {
        allowed: true,
        remaining: Math.max(0, max - active.length),
        retryAfterSec: 0
    };
}

export function isRecentDuplicate(bucketName, key, { ttlMs = 5000, nowMs = Date.now(), record = true } = {}) {
    const map = getBucketMap(bucketName);
    const id = String(key || '');
    const lastMs = map.get(id) || 0;
    if (lastMs && (nowMs - lastMs) < ttlMs) {
        return true;
    }
    if (record) {
        map.set(id, nowMs);
        if (map.size > 500) {
            for (const [k, ts] of map.entries()) {
                if ((nowMs - ts) >= ttlMs) map.delete(k);
            }
        }
    }
    return false;
}
