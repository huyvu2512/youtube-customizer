// ==========================================================================
// NESTED MAPS USER SCHEMA HELPERS
// ==========================================================================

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

const UNKNOWN_PLATFORM_LABELS = new Set([
    'unknown',
    'browser',
    'other',
    'undefined',
    'null'
]);

export function cleanNullableString(val, maxLen = 128) {
    if (val === null || val === undefined) return null;
    const trimmed = String(val).trim();
    if (!trimmed) return null;
    return trimmed.slice(0, maxLen);
}

export function sanitizeDisplayName(val) {
    const clean = cleanNullableString(val, 100);
    if (!clean) return null;
    const lower = clean.toLowerCase();
    if (PLACEHOLDER_DISPLAY_NAMES.has(lower)) return null;
    if (/^guest\s*#\s*[a-z0-9]{3,8}$/i.test(clean)) return null;
    return clean;
}

export function sanitizeUsername(val) {
    const clean = cleanNullableString(val, 80);
    if (!clean) return null;
    const compact = clean.replace(/\s+/g, '');
    if (!compact || compact === '@') return null;
    return compact.startsWith('@') ? compact : `@${compact}`;
}

export function sanitizeAvatarUrl(val) {
    const clean = cleanNullableString(val, 400);
    if (!clean || !clean.startsWith('https://')) return null;
    try {
        const parsed = new URL(clean);
        if (/(^|\.)(ggpht\.com|googleusercontent\.com)$/i.test(parsed.hostname)) {
            return clean;
        }
    } catch (e) {}
    return null;
}

export function sanitizePlatform(val) {
    const clean = cleanNullableString(val, 64);
    if (!clean) return null;
    if (UNKNOWN_PLATFORM_LABELS.has(clean.toLowerCase())) return null;
    return clean;
}

export function sanitizeLinkedGuestId(val) {
    const clean = cleanNullableString(val, 64);
    if (!clean) return null;
    return /^guest_[a-zA-Z0-9_-]{8,48}$/.test(clean) ? clean : null;
}

export function sanitizeConfigMap(input) {
    let source = input;
    if (typeof source === 'string') {
        const trimmed = source.trim();
        if (!trimmed || trimmed === '{}') return null;
        try {
            source = JSON.parse(trimmed);
        } catch (e) {
            return null;
        }
    }
    if (!source || typeof source !== 'object' || Array.isArray(source)) return null;

    const clean = {};
    let count = 0;
    for (const [k, v] of Object.entries(source)) {
        if (!k || k.length > 48) continue;
        if (k === 'aiApiKey' || k === 'aiCustomBaseUrl' || k === 'aiCustomModel' || k === 'chatOverlay') {
            continue;
        }
        if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) {
            clean[k] = v;
            count++;
        } else if (typeof v === 'string') {
            clean[k] = v.slice(0, 48);
            count++;
        }
        if (count >= 64) break;
    }
    return count > 0 ? clean : null;
}

export function maskUserAlias(userId) {
    const id = String(userId || '');
    if (id.startsWith('yt_')) return `YT-${id.slice(3, 7).toUpperCase()}`;
    if (id.startsWith('guest_')) return `Guest-${id.slice(-4).toUpperCase()}`;
    return 'Viewer';
}

/**
 * Extract normalized user fields from Firestore doc (supports both Nested Maps & legacy flat docs).
 */
export function extractUserData(rawDoc = {}, docId = '') {
    const p = (rawDoc.profile && typeof rawDoc.profile === 'object') ? rawDoc.profile : {};
    const idn = (rawDoc.identity && typeof rawDoc.identity === 'object') ? rawDoc.identity : {};
    const s = (rawDoc.streak && typeof rawDoc.streak === 'object') ? rawDoc.streak : {};
    const c = (rawDoc.config && typeof rawDoc.config === 'object') ? rawDoc.config : {};
    const f = (rawDoc.flags && typeof rawDoc.flags === 'object') ? rawDoc.flags : {};

    const uid = String(rawDoc.uid || rawDoc.user_id || docId || rawDoc._id || '').trim();
    const isGuest = Boolean(idn.isGuest ?? rawDoc.is_guest ?? uid.startsWith('guest_'));

    const displayName = sanitizeDisplayName(p.displayName ?? rawDoc.display_name);
    const username = sanitizeUsername(p.username ?? rawDoc.username);
    const avatarUrl = sanitizeAvatarUrl(p.avatarUrl ?? rawDoc.avatar_url);
    const platform = sanitizePlatform(p.platform ?? rawDoc.platform);
    const uiLanguage = cleanNullableString(p.uiLanguage ?? rawDoc.ui_language, 16);
    const firstSeenAt = p.firstSeenAt ?? rawDoc.first_seen_at ?? null;
    const lastSeenAt = p.lastSeenAt ?? rawDoc.last_seen_at ?? null;
    const lastActiveAt = p.lastActiveAt ?? rawDoc.last_active_at ?? null;

    const linkedGuestId = isGuest ? null : sanitizeLinkedGuestId(idn.linkedGuestId ?? rawDoc.linked_guest_id);

    const currentStreak = Math.max(1, Number(s.current ?? rawDoc.current_streak) || 1);
    const bestStreak = Math.max(currentStreak, Number(s.best ?? rawDoc.best_streak) || 1);
    const lastActiveDate = cleanNullableString(s.lastActiveDate ?? rawDoc.last_active_date, 16);
    const totalSessions = Math.max(1, Number(s.totalSessions ?? rawDoc.total_sessions) || 1);
    const totalToggles = Math.max(0, Number(s.totalToggles ?? rawDoc.total_toggles) || 0);

    const appVersion = cleanNullableString(c.appVersion ?? rawDoc.app_version, 24);
    const lastConfig = sanitizeConfigMap(c.lastConfig ?? rawDoc.last_config_json);
    const hideOnLeaderboard = Boolean(f.hideOnLeaderboard ?? rawDoc.hide_on_leaderboard ?? false);

    return {
        uid,
        isGuest,
        displayName,
        username,
        avatarUrl,
        platform,
        uiLanguage,
        firstSeenAt,
        lastSeenAt,
        lastActiveAt,
        linkedGuestId,
        currentStreak,
        bestStreak,
        lastActiveDate,
        totalSessions,
        totalToggles,
        appVersion,
        lastConfig,
        hideOnLeaderboard,
        updatedAt: rawDoc.updatedAt ?? null
    };
}

/**
 * Build clean Nested Maps document payload for Firestore `users/{uid}` (strict null for absent optional fields).
 */
export function buildNestedUserPayload(incoming = {}, existingRaw = {}, { nowIso = new Date().toISOString() } = {}) {
    const prev = existingRaw && Object.keys(existingRaw).length > 0 ? extractUserData(existingRaw, incoming.uid) : null;
    const uid = String(incoming.uid || prev?.uid || '').trim();
    const isGuest = Boolean(incoming.isGuest ?? prev?.isGuest ?? uid.startsWith('guest_'));

    const nextDisplayName = isGuest ? null : (sanitizeDisplayName(incoming.displayName) ?? prev?.displayName ?? null);
    const nextUsername = isGuest ? null : (sanitizeUsername(incoming.username) ?? prev?.username ?? null);
    const nextAvatarUrl = isGuest ? null : (sanitizeAvatarUrl(incoming.avatarUrl) ?? prev?.avatarUrl ?? null);
    const nextPlatform = sanitizePlatform(incoming.platform) ?? prev?.platform ?? null;
    const nextUiLanguage = cleanNullableString(incoming.uiLanguage, 16) ?? prev?.uiLanguage ?? null;
    const nextLinkedGuestId = isGuest ? null : (sanitizeLinkedGuestId(incoming.linkedGuestId) ?? prev?.linkedGuestId ?? null);

    const nextLastConfig = sanitizeConfigMap(incoming.lastConfig) ?? prev?.lastConfig ?? null;
    const nextAppVersion = cleanNullableString(incoming.appVersion, 24) ?? prev?.appVersion ?? null;

    const current = Math.max(1, Number(incoming.currentStreak ?? prev?.currentStreak) || 1);
    const best = Math.max(current, Number(incoming.bestStreak ?? prev?.bestStreak) || 1);
    const totalSessions = Math.max(1, Number(incoming.totalSessions ?? prev?.totalSessions) || 1);
    const totalToggles = Math.max(0, Number(incoming.totalToggles ?? prev?.totalToggles) || 0);

    return {
        uid,
        profile: {
            displayName: nextDisplayName,
            username: nextUsername,
            avatarUrl: nextAvatarUrl,
            platform: nextPlatform,
            uiLanguage: nextUiLanguage,
            firstSeenAt: prev?.firstSeenAt ? (typeof prev.firstSeenAt === 'string' ? { __timestampValue: prev.firstSeenAt } : prev.firstSeenAt) : { __timestampValue: nowIso },
            lastSeenAt: { __timestampValue: nowIso },
            lastActiveAt: incoming.lastActiveAt ?? prev?.lastActiveAt ?? null
        },
        identity: {
            isGuest,
            linkedGuestId: nextLinkedGuestId
        },
        streak: {
            current,
            best,
            lastActiveDate: cleanNullableString(incoming.lastActiveDate ?? prev?.lastActiveDate, 16) || nowIso.slice(0, 10),
            totalSessions,
            totalToggles
        },
        config: {
            appVersion: nextAppVersion,
            lastConfig: nextLastConfig
        },
        flags: {
            hideOnLeaderboard: Boolean(incoming.hideOnLeaderboard ?? prev?.hideOnLeaderboard ?? false)
        },
        updatedAt: nowIso
    };
}
