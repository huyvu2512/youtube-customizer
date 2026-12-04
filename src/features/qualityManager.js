// ===========================================================================
// VIDEO QUALITY: APPLY THE SAVED PREFERENCE ONCE PER VIDEO
// ===========================================================================
import { currentConfig } from '../core/config.js';
import { nativeSetTimeout, nativeClearTimeout } from '../core/nativeTimers.js';
import { isWatchOrLivePath, extractVideoIdFromUrl, hasExplicitVideoTimestamp } from '../core/utils.js';

let applyTimeoutId = null;
let applyGeneration = 0;
let lastAppliedQualityKey = null;
let isQualityManagerInitialized = false;
let lockedQualityVideoId = null;
let userSeekedVideoId = null;
let startupDriftRecoveredVideoId = null;
let activeDriftGuardCleanup = null;
const startupInitialTimeByVideo = new Map();

const QUALITY_NUMBERS = {
    highres: 4320, hd2880: 2880, hd2160: 2160, hd1440: 1440,
    hd1080: 1080, hd720: 720, large: 480, medium: 360,
    small: 240, tiny: 144
};

const STORAGE_LEVEL_BY_PREF = {
    max: 'highres',
    '1440p': 'hd1440',
    '1080p': 'hd1080',
    '720p': 'hd720'
};

function releaseQualityRangeForManualSelection(event) {
    const menuItem = event.target?.closest?.('#movie_player .ytp-settings-menu .ytp-menuitem');
    if (!menuItem || !lockedQualityVideoId) return;
    // Resolution labels are numeric across YouTube interface languages.
    // Release before YouTube's own click handler applies the user's choice.
    if (!/\b(?:4320|2880|2160|1440|1080|720|480|360|240|144)p\b|\bAuto\b|Tự động|Automático|Automatique|Automatisch|Авто|Автоматически|自動|自动/i.test(menuItem.textContent || '')) return;
    const player = getPlayer();
    try { player?.setPlaybackQualityRange?.('auto', 'default'); } catch (e) {}
    lockedQualityVideoId = null;
}

function getPlayer() {
    return document.getElementById('movie_player') || document.querySelector('.html5-video-player');
}

function getVideoId(player = getPlayer()) {
    try {
        const id = player?.getVideoData?.()?.video_id;
        if (id) return id;
    } catch (e) {}
    return extractVideoIdFromUrl(window.location.href) || '';
}

function getPreferenceKey(videoId) {
    return `${videoId || 'watch'}:${currentConfig.audioOnlyMode ? 'audio-only' : (currentConfig.preferredQuality || 'auto')}`;
}

function syncQualityToLocalStorage(target) {
    try {
        const qualityNum = QUALITY_NUMBERS[target];
        if (!qualityNum) return;
        const now = Date.now();
        localStorage.setItem('yt-player-quality', JSON.stringify({
            data: JSON.stringify({ quality: qualityNum, previousQuality: qualityNum }),
            creation: now,
            expiration: now + 2592000000
        }));
    } catch (e) {}
}

/** Pre-seed YouTube's player quality preference before initial low-res segments are fetched. */
function preseedConfiguredQualityStorage() {
    if (currentConfig.audioOnlyMode) return;
    const level = STORAGE_LEVEL_BY_PREF[currentConfig.preferredQuality || 'auto'];
    if (level) syncQualityToLocalStorage(level);
}

function recordStartupInitialTime(videoId, video) {
    if (!videoId || !video || startupInitialTimeByVideo.has(videoId)) return;
    if (startupInitialTimeByVideo.size >= 12) {
        const oldest = startupInitialTimeByVideo.keys().next().value;
        if (oldest !== undefined) startupInitialTimeByVideo.delete(oldest);
    }
    const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    startupInitialTimeByVideo.set(videoId, cur);
}

function clearStartupDriftGuard() {
    if (activeDriftGuardCleanup) {
        activeDriftGuardCleanup();
        activeDriftGuardCleanup = null;
    }
}

function seekVideoToZero(player, video) {
    try {
        if (typeof player?.seekTo === 'function') {
            player.seekTo(0, true);
            return;
        }
    } catch (e) {}
    try {
        if (video) video.currentTime = 0;
    } catch (e) {}
}

function attachStartupDriftGuard(player, video, videoId) {
    clearStartupDriftGuard();
    if (!video || !videoId) return;

    const handleLoadedPlayback = () => {
        if (startupDriftRecoveredVideoId === videoId || userSeekedVideoId === videoId || getVideoId(player) !== videoId) {
            clearStartupDriftGuard();
            return;
        }
        if (video.paused) return;
        const cur = video.currentTime;
        if (cur > 1.2 && cur <= 12) {
            startupDriftRecoveredVideoId = videoId;
            clearStartupDriftGuard();
            seekVideoToZero(player, video);
            return;
        }
        if (video.readyState >= 3) {
            clearStartupDriftGuard();
        }
    };

    const expireTimer = nativeSetTimeout(clearStartupDriftGuard, 6000);
    video.addEventListener('playing', handleLoadedPlayback);
    video.addEventListener('canplay', handleLoadedPlayback);

    activeDriftGuardCleanup = () => {
        nativeClearTimeout(expireTimer);
        video.removeEventListener('playing', handleLoadedPlayback);
        video.removeEventListener('canplay', handleLoadedPlayback);
    };

    // If currentTime has already ticked slightly ahead before switching quality at 0:00, snap back once immediately.
    if (video.currentTime > 0.35 && video.currentTime <= 12) {
        startupDriftRecoveredVideoId = videoId;
        clearStartupDriftGuard();
        seekVideoToZero(player, video);
    }
}

function pickTargetQuality(available, pref) {
    if (!available?.length) return null;
    if (currentConfig.audioOnlyMode) return available.includes('tiny') ? 'tiny' : available[available.length - 1];
    if (pref === 'max') return available[0];

    const orderByPreference = {
        '1440p': ['hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'],
        '1080p': ['hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'],
        '720p': ['hd720', 'large', 'medium', 'small', 'tiny']
    };
    const order = orderByPreference[pref];
    return order ? (order.find(level => available.includes(level)) || available[available.length - 1]) : null;
}

function hasEnoughStartupBuffer(player, video, attempts) {
    if (!video) return attempts >= 2;
    // Metadata ready is enough to lock quality range early before low-res playback advances the playhead.
    if (video.readyState >= 1) return true;
    return attempts >= 15;
}

function applyTargetOnce(player, target, videoId, preferenceKey, options = {}) {
    const current = typeof player.getPlaybackQuality === 'function' ? player.getPlaybackQuality() : null;
    const vid = videoId || getVideoId(player);
    let isActiveLive = false;

    if (target === 'auto') {
        // A previous fixed-quality choice can leave YouTube's player range
        // constrained. Restore the adaptive range before asking for Auto.
        if (typeof player.setPlaybackQualityRange === 'function') {
            player.setPlaybackQualityRange('auto', 'default');
        }
        if (typeof player.setPlaybackQuality === 'function') {
            player.setPlaybackQuality('auto');
        }
        try { localStorage.removeItem('yt-player-quality'); } catch (e) {}
    } else {
        // Match YouTube's native manual-quality behavior: keep the selected
        // startup rung until the user explicitly chooses a different rung.
        // Trên luồng Live, tránh khóa dải cứng thừa nếu player đã đạt đúng mức mong muốn.
        try {
            const vd = player.getVideoData?.();
            isActiveLive = !!(vd?.isLive && !vd?.isPostLiveDvr);
        } catch (e) {}

        const video = player.querySelector?.('video.html5-main-video, video');
        recordStartupInitialTime(vid, video);
        const initialTime = startupInitialTimeByVideo.has(vid) ? startupInitialTimeByVideo.get(vid) : (video?.currentTime ?? 0);
        const shouldRecoverStartupDrift = !options.force &&
            !isActiveLive &&
            !currentConfig.audioOnlyMode &&
            current !== target &&
            vid &&
            startupDriftRecoveredVideoId !== vid &&
            userSeekedVideoId !== vid &&
            initialTime <= 1.2 &&
            !hasExplicitVideoTimestamp(window.location.href);

        if (!isActiveLive) {
            try { player.setPlaybackQualityRange?.(target, target); } catch (e) {}
            lockedQualityVideoId = vid;
        }
        if (current !== target && typeof player.setPlaybackQuality === 'function') {
            player.setPlaybackQuality(target);
        }
        if (shouldRecoverStartupDrift && video) {
            attachStartupDriftGuard(player, video, vid);
        }
    }
    if (target !== 'auto' && !currentConfig.audioOnlyMode) syncQualityToLocalStorage(target);
    lastAppliedQualityKey = preferenceKey || getPreferenceKey(vid);
}

/** Applies the configured quality once immediately, for explicit user actions. */
export function applyPreferredQuality() {
    if (!isWatchOrLivePath(window.location.pathname)) return false;
    const player = getPlayer();
    if (!player || typeof player.getAvailableQualityLevels !== 'function') return false;

    try {
        const videoId = getVideoId(player);
        const pref = currentConfig.preferredQuality || 'auto';
        if (!currentConfig.audioOnlyMode && pref === 'auto') {
            applyTargetOnce(player, 'auto', videoId, getPreferenceKey(videoId), { force: true });
            return true;
        }
        const levels = player.getAvailableQualityLevels();
        const available = Array.isArray(levels) ? levels.filter(level => level && level !== 'auto') : [];
        const target = pickTargetQuality(available, pref);
        if (!target) return false;
        applyTargetOnce(player, target, videoId, getPreferenceKey(videoId), { force: true });
        return true;
    } catch (e) {
        return false;
    }
}

/**
 * Waits for usable video data, then applies the preference once. Subsequent
 * player events do not reapply it, so manual quality changes remain untouched.
 */
export function scheduleApplyQuality(options = {}) {
    const force = options === true || !!options.force;
    if (force) clearStartupDriftGuard();
    if (applyTimeoutId !== null) {
        nativeClearTimeout(applyTimeoutId);
        applyTimeoutId = null;
    }
    const generation = ++applyGeneration;
    if (!isWatchOrLivePath(window.location.pathname)) return;

    preseedConfiguredQualityStorage();

    const initialPlayer = getPlayer();
    const expectedVideoId = extractVideoIdFromUrl(window.location.href) || getVideoId(initialPlayer);
    const preferenceKey = getPreferenceKey(expectedVideoId);
    if (!force && lastAppliedQualityKey === preferenceKey) return;

    let attempts = 0;
    const maxAttempts = 40;
    const tryApply = () => {
        if (generation !== applyGeneration) return;
        attempts++;

        // The preference may have changed while this startup wait was pending.
        if (getPreferenceKey(expectedVideoId) !== preferenceKey) return;

        const player = getPlayer();
        const playerVideoId = getVideoId(player);
        if (!player || (expectedVideoId && playerVideoId && playerVideoId !== expectedVideoId)) {
            scheduleRetry();
            return;
        }

        try {
            const video = player.querySelector('video.html5-main-video, video');
            recordStartupInitialTime(playerVideoId || expectedVideoId, video);
            if (!hasEnoughStartupBuffer(player, video, attempts)) {
                scheduleRetry();
                return;
            }

            const pref = currentConfig.preferredQuality || 'auto';
            if (!currentConfig.audioOnlyMode && pref === 'auto') {
                applyTargetOnce(player, 'auto', playerVideoId || expectedVideoId, preferenceKey, { force });
                applyTimeoutId = null;
                return;
            }

            const levels = typeof player.getAvailableQualityLevels === 'function'
                ? player.getAvailableQualityLevels()
                : [];
            const available = Array.isArray(levels) ? levels.filter(level => level && level !== 'auto') : [];
            const target = pickTargetQuality(available, pref);
            if (!target) {
                scheduleRetry();
                return;
            }

            applyTargetOnce(player, target, playerVideoId || expectedVideoId, preferenceKey, { force });
            applyTimeoutId = null;
        } catch (e) {
            scheduleRetry();
        }
    };

    function scheduleRetry() {
        if (attempts < maxAttempts && generation === applyGeneration) {
            applyTimeoutId = nativeSetTimeout(tryApply, 120);
        } else {
            applyTimeoutId = null;
        }
    }

    applyTimeoutId = nativeSetTimeout(tryApply, 60);
}

export function initQualityManager() {
    if (isQualityManagerInitialized) return;
    isQualityManagerInitialized = true;

    preseedConfiguredQualityStorage();

    // If the user opens/selects a native player menu during startup, stop the
    // temporary preference lock immediately so manual quality stays theirs.
    document.addEventListener('click', releaseQualityRangeForManualSelection, true);

    // Track explicit user seeks on the progress bar or seek keys so startup drift guard never overrides them.
    document.addEventListener('pointerdown', (event) => {
        if (event.target?.closest?.('#movie_player .ytp-progress-bar, #movie_player .ytp-scrubber-container')) {
            const vid = getVideoId();
            if (vid) userSeekedVideoId = vid;
            clearStartupDriftGuard();
        }
    }, true);
    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const tag = event.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target?.isContentEditable) return;
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'j', 'l', 'J', 'L'].includes(event.key) || (event.key >= '0' && event.key <= '9')) {
            const vid = getVideoId();
            if (vid) userSeekedVideoId = vid;
            clearStartupDriftGuard();
        }
    }, true);

    window.addEventListener('yt-navigate-start', () => {
        applyGeneration++;
        clearStartupDriftGuard();
        if (applyTimeoutId !== null) nativeClearTimeout(applyTimeoutId);
        lockedQualityVideoId = null;
        applyTimeoutId = null;
        lastAppliedQualityKey = null;
        userSeekedVideoId = null;
        startupDriftRecoveredVideoId = null;
        preseedConfiguredQualityStorage();
    });
    window.addEventListener('yt-navigate-finish', () => scheduleApplyQuality());
    window.addEventListener('yt-page-data-updated', () => scheduleApplyQuality());
    document.addEventListener('loadedmetadata', event => {
        const video = event.target;
        if (video?.tagName === 'VIDEO' && video.closest?.('#movie_player:not(#inline-preview-player)')) {
            const vid = getVideoId();
            recordStartupInitialTime(vid, video);
            scheduleApplyQuality();
        }
    }, true);

    if (isWatchOrLivePath(window.location.pathname)) scheduleApplyQuality();
}
