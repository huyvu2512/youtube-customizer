// ==========================================================================
// THROTTLED USER ACTIVITY TRACKER
// ==========================================================================
import {
    getVietnamTimeStr,
    getDocFullName,
    fetchDoc,
    commitWrites,
    resolveEnvFirebaseConfig
} from './db.js';

const THROTTLE_MS = 30 * 60 * 1000;
const activityThrottle = new Map();
let lastActivityWriteMs = 0;

export function getLastActivityWriteMs() {
    return lastActivityWriteMs;
}

export async function recordUserActivity(uidOrUids, cfgInput = null, { nowMs = Date.now(), fetchImpl = fetch } = {}) {
    if (!uidOrUids) return { updated: false, count: 0 };
    const cfg = resolveEnvFirebaseConfig(cfgInput);
    const rawUids = Array.isArray(uidOrUids) ? uidOrUids : [uidOrUids];
    const uids = Array.from(new Set(
        rawUids
            .filter(u => typeof u === 'string')
            .map(u => u.trim())
            .filter(u => /^(yt_[a-f0-9]{12,32}|guest_[a-zA-Z0-9_-]{8,48})$/.test(u))
    ));
    if (uids.length === 0) return { updated: false, count: 0 };

    const uidsToUpdate = [];
    const prevThrottle = new Map();
    for (const uid of uids) {
        const last = activityThrottle.get(uid) || 0;
        if (nowMs - last >= THROTTLE_MS) {
            uidsToUpdate.push(uid);
            prevThrottle.set(uid, last);
            activityThrottle.set(uid, nowMs);
        }
    }
    if (uidsToUpdate.length === 0) return { updated: false, count: 0 };

    const vnTimeStr = getVietnamTimeStr(nowMs);
    const isoTimeStr = new Date(nowMs).toISOString();

    try {
        const writes = [];
        for (const uid of uidsToUpdate) {
            const doc = await fetchDoc(cfg, 'users', uid, fetchImpl);
            if (!doc) continue;
            writes.push({
                currentDocument: { exists: true },
                update: {
                    name: getDocFullName(cfg, 'users', uid),
                    fields: {
                        'profile': {
                            mapValue: {
                                fields: {
                                    lastActiveAt: { stringValue: vnTimeStr }
                                }
                            }
                        },
                        updatedAt: { stringValue: isoTimeStr }
                    }
                },
                updateMask: { fieldPaths: ['profile.lastActiveAt', 'updatedAt'] }
            });
        }
        if (writes.length === 0) return { updated: false, count: 0 };
        const res = await commitWrites(cfg, writes, fetchImpl);
        if (res && res.error) throw new Error(res.error.message || 'Activity commit failed');
        lastActivityWriteMs = nowMs;
        return { updated: true, count: writes.length, time: vnTimeStr };
    } catch (e) {
        for (const [uid, prev] of prevThrottle.entries()) {
            if (prev) activityThrottle.set(uid, prev);
            else activityThrottle.delete(uid);
        }
        return { updated: false, count: 0 };
    }
}
