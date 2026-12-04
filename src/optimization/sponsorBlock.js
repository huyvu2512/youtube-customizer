// ==========================================================================
// SPONSORBLOCK (TỰ ĐỘNG BỎ QUA / TẮT TIẾNG ĐOẠN TÀI TRỢ AN TOÀN & RIÊNG TƯ)
// - Chỉ truy vấn bằng 4 ký tự đầu SHA-256 videoId (ẩn danh, không lộ video đang xem)
// - Không đụng playbackRate người dùng; dùng event timeupdate (0% CPU khi pause/rời Watch)
// ==========================================================================
import { currentConfig, onConfigChange } from '../core/config.js';
import { t } from '../core/i18n.js';
import { showToast, extractVideoIdFromUrl } from '../core/utils.js';

const SB_API_BASE = 'https://sponsor.ajay.app/api/skipSegments';
export const DEFAULT_SPONSOR_CATEGORIES = ['sponsor', 'selfpromo', 'interaction', 'intro', 'outro'];
const SB_ACTION_TYPES = ['skip', 'mute'];
const SB_CACHE_TTL_MS = 5 * 60 * 1000;
const SB_CACHE_MAX_ENTRIES = 20;
const SB_SKIP_COOLDOWN_MS = 2500;
const SB_VIDEO_EVENTS = ['timeupdate', 'seeking', 'emptied'];

const segmentCache = new Map();
const recentlySkipped = new Map();

let initialized = false;
let currentVideoId = '';
let currentSegments = [];
let boundVideo = null;
let mutedBySegmentUuid = null;
let savedPreMuteState = null;
let fetchGeneration = 0;
let activeAbortController = null;
let lastVideoTime = 0;

/** Trích xuất videoId 11 ký tự từ URL Watch, Live hoặc Shorts. */
export function extractWatchVideoIdFromUrl(href = (typeof location !== 'undefined' ? location.href : '')) {
    return extractVideoIdFromUrl(href);
}

/** Tính 4 ký tự hex đầu của SHA-256 videoId để tra cứu k-anonymity trên SponsorBlock. */
export async function computeSha256Prefix(videoId, prefixLen = 4) {
    const cryptoObj = globalThis.crypto;
    if (!videoId || !cryptoObj?.subtle || typeof TextEncoder === 'undefined') return null;
    try {
        const digest = await cryptoObj.subtle.digest('SHA-256', new TextEncoder().encode(videoId));
        return Array.from(new Uint8Array(digest))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('')
            .slice(0, prefixLen);
    } catch (e) {
        return null;
    }
}

/** Chuẩn hóa dữ liệu segment từ endpoint hash hoặc direct của SponsorBlock. */
export function normalizeSponsorSegmentsPayload(payload, targetVideoId) {
    if (!Array.isArray(payload) || payload.length === 0) return [];
    let rawSegments = [];
    if (payload[0] && Array.isArray(payload[0].segments)) {
        const match = payload.find(item => item && item.videoID === targetVideoId);
        rawSegments = match?.segments || [];
    } else if (payload[0] && Array.isArray(payload[0].segment)) {
        rawSegments = payload;
    }

    return rawSegments
        .filter(item =>
            item &&
            Array.isArray(item.segment) &&
            item.segment.length >= 2 &&
            Number.isFinite(Number(item.segment[0])) &&
            Number.isFinite(Number(item.segment[1])) &&
            Number(item.segment[1]) > Number(item.segment[0])
        )
        .map(item => ({
            start: Number(item.segment[0]),
            end: Number(item.segment[1]),
            category: String(item.category || 'sponsor'),
            actionType: item.actionType === 'mute' ? 'mute' : 'skip',
            uuid: String(item.UUID || `${item.segment[0]}-${item.segment[1]}`)
        }))
        .sort((a, b) => a.start - b.start);
}

/**
 * Xác định hành động SponsorBlock tại thời điểm currentTime.
 * Hỗ trợ skip (có cooldown tránh kẹt khi tua tay) và mute/unmute có trạng thái.
 */
export function evaluateSponsorPlayback(currentTime, segments, options = {}) {
    const {
        mutedUuid = null,
        cooldownMap = recentlySkipped,
        now = Date.now()
    } = options;

    if (!Number.isFinite(currentTime) || !Array.isArray(segments) || segments.length === 0) {
        return mutedUuid ? { type: 'unmute' } : null;
    }

    let activeMuteSeg = null;
    for (const seg of segments) {
        if (seg.actionType === 'mute') {
            if (currentTime >= seg.start && currentTime < seg.end - 0.15) {
                activeMuteSeg = seg;
                break;
            }
            continue;
        }
        if (currentTime >= seg.start && currentTime < seg.end - 0.25) {
            const skipUntil = cooldownMap?.get?.(seg.uuid) || 0;
            if (skipUntil > now) continue;
            return { type: 'skip', segment: seg };
        }
    }

    if (activeMuteSeg) {
        if (mutedUuid !== activeMuteSeg.uuid) {
            return { type: 'mute', segment: activeMuteSeg };
        }
        return null;
    }

    if (mutedUuid) {
        return { type: 'unmute' };
    }
    return null;
}

function getCachedSegments(videoId, now = Date.now()) {
    const entry = segmentCache.get(videoId);
    if (!entry) return null;
    if (now - entry.ts > SB_CACHE_TTL_MS) {
        segmentCache.delete(videoId);
        return null;
    }
    return entry.segments;
}

function setCachedSegments(videoId, segments, now = Date.now()) {
    if (segmentCache.size >= SB_CACHE_MAX_ENTRIES) {
        const oldestKey = segmentCache.keys().next().value;
        if (oldestKey !== undefined) segmentCache.delete(oldestKey);
    }
    segmentCache.set(videoId, { ts: now, segments });
}

function isLiveStreamPlayer() {
    try {
        const player = document.querySelector('#movie_player:not(#inline-preview-player)') || document.getElementById('movie_player');
        if (!player) return false;
        const vd = player.getVideoData?.();
        if (vd && vd.isLive === true && !vd.isPostLiveDvr) return true;
        return player.classList.contains('ytp-live') && !!player.querySelector('.ytp-live-badge');
    } catch (e) {
        return false;
    }
}

function buildSponsorQueryUrl(prefix, videoId, categories = DEFAULT_SPONSOR_CATEGORIES) {
    const params = new URLSearchParams();
    categories.forEach(c => params.append('category', c));
    SB_ACTION_TYPES.forEach(a => params.append('actionType', a));
    if (prefix) {
        return `${SB_API_BASE}/${encodeURIComponent(prefix)}?${params.toString()}`;
    }
    params.set('videoID', videoId);
    return `${SB_API_BASE}?${params.toString()}`;
}

export async function fetchSponsorSegments(videoId, generationOverride = null) {
    if (!videoId || !currentConfig.sponsorBlock) return [];
    const generation = generationOverride !== null ? generationOverride : ++fetchGeneration;
    const cached = getCachedSegments(videoId);
    if (cached !== null) return cached;

    if (activeAbortController) {
        try { activeAbortController.abort(); } catch (e) {}
        activeAbortController = null;
    }

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    activeAbortController = ctrl;

    try {
        const prefix = await computeSha256Prefix(videoId, 4);
        if (generation !== fetchGeneration || !currentConfig.sponsorBlock) return [];

        const url = buildSponsorQueryUrl(prefix, videoId);
        const res = await fetch(url, { signal: ctrl ? ctrl.signal : undefined });
        if (generation !== fetchGeneration || !currentConfig.sponsorBlock) return [];

        if (res.status === 404) {
            setCachedSegments(videoId, []);
            return [];
        }
        if (!res.ok) return [];

        const data = await res.json();
        const normalized = normalizeSponsorSegmentsPayload(data, videoId);
        setCachedSegments(videoId, normalized);
        return normalized;
    } catch (e) {
        return [];
    } finally {
        if (activeAbortController === ctrl) activeAbortController = null;
    }
}

function restorePreMuteState(video = boundVideo) {
    if (mutedBySegmentUuid !== null && video) {
        try {
            video.muted = savedPreMuteState !== null ? savedPreMuteState : false;
        } catch (e) {}
    }
    mutedBySegmentUuid = null;
    savedPreMuteState = null;
}

function onVideoTimeUpdate() {
    if (!currentConfig.sponsorBlock || !boundVideo || boundVideo.paused || !currentSegments.length) return;
    if (isLiveStreamPlayer()) {
        stopSponsorBlock();
        return;
    }

    const currentTime = boundVideo.currentTime;
    lastVideoTime = currentTime;
    const action = evaluateSponsorPlayback(currentTime, currentSegments, {
        mutedUuid: mutedBySegmentUuid,
        cooldownMap: recentlySkipped
    });
    if (!action) return;

    if (action.type === 'skip') {
        const seg = action.segment;
        recentlySkipped.set(seg.uuid, Date.now() + SB_SKIP_COOLDOWN_MS);
        try {
            boundVideo.currentTime = seg.end;
        } catch (e) {}
        showToast(`${t('sb_skipped')} (${seg.category})`);
    } else if (action.type === 'mute') {
        if (mutedBySegmentUuid === null) {
            savedPreMuteState = !!boundVideo.muted;
        }
        mutedBySegmentUuid = action.segment.uuid;
        try {
            boundVideo.muted = true;
        } catch (e) {}
        showToast(`${t('sb_muted')} (${action.segment.category})`);
    } else if (action.type === 'unmute') {
        restorePreMuteState(boundVideo);
    }
}

function onVideoSeeking() {
    if (!boundVideo) return;
    // Nếu người dùng tua thủ công ngược vào giữa đoạn đã skip gần đây, cho phép xem lại trong 2.5s
    const tNow = boundVideo.currentTime;
    if (Math.abs(tNow - lastVideoTime) > 1.2) {
        const now = Date.now();
        for (const seg of currentSegments) {
            if (seg.actionType === 'skip' && tNow >= seg.start && tNow < seg.end) {
                recentlySkipped.set(seg.uuid, now + SB_SKIP_COOLDOWN_MS);
            }
        }
    }
    lastVideoTime = tNow;
}

function onVideoEmptied() {
    restorePreMuteState();
    recentlySkipped.clear();
}

function attachVideoListeners(video) {
    if (!video || video === boundVideo) return;
    detachVideoListeners();
    boundVideo = video;
    lastVideoTime = video.currentTime || 0;
    boundVideo.addEventListener('timeupdate', onVideoTimeUpdate, { passive: true });
    boundVideo.addEventListener('seeking', onVideoSeeking, { passive: true });
    boundVideo.addEventListener('emptied', onVideoEmptied, { passive: true });
}

function detachVideoListeners() {
    if (!boundVideo) return;
    restorePreMuteState(boundVideo);
    SB_VIDEO_EVENTS.forEach(evt => {
        if (evt === 'timeupdate') boundVideo.removeEventListener(evt, onVideoTimeUpdate);
        else if (evt === 'seeking') boundVideo.removeEventListener(evt, onVideoSeeking);
        else if (evt === 'emptied') boundVideo.removeEventListener(evt, onVideoEmptied);
    });
    boundVideo = null;
}

function findActiveWatchVideo() {
    const player = document.querySelector('#movie_player:not(#inline-preview-player)') || document.getElementById('movie_player');
    return player?.querySelector?.('video.html5-main-video, video') || null;
}

export function stopSponsorBlock() {
    fetchGeneration++;
    if (activeAbortController) {
        try { activeAbortController.abort(); } catch (e) {}
        activeAbortController = null;
    }
    detachVideoListeners();
    currentVideoId = '';
    currentSegments = [];
    recentlySkipped.clear();
}

export async function syncSponsorBlock() {
    if (!currentConfig.sponsorBlock || typeof location === 'undefined') {
        stopSponsorBlock();
        return;
    }

    const vid = extractWatchVideoIdFromUrl(location.href);
    if (!vid || isLiveStreamPlayer()) {
        stopSponsorBlock();
        return;
    }

    const video = findActiveWatchVideo();
    if (video) attachVideoListeners(video);

    if (vid === currentVideoId && currentSegments.length > 0) return;

    const prevVid = currentVideoId;
    currentVideoId = vid;
    if (prevVid !== vid) {
        currentSegments = [];
        recentlySkipped.clear();
        restorePreMuteState();
    }

    const myGen = ++fetchGeneration;
    const segments = await fetchSponsorSegments(vid, myGen);
    // Kiểm tra lại video hiện tại sau khi fetch xong để tránh race khi chuyển tab nhanh
    if (!currentConfig.sponsorBlock || extractWatchVideoIdFromUrl(location.href) !== vid || fetchGeneration !== myGen || isLiveStreamPlayer()) {
        return;
    }
    currentVideoId = vid;
    currentSegments = segments;
    const activeVideo = findActiveWatchVideo();
    if (activeVideo) attachVideoListeners(activeVideo);
}

export function initSponsorBlock() {
    if (!initialized) {
        initialized = true;
        onConfigChange(syncSponsorBlock);
        document.addEventListener('yt-navigate-start', () => {
            restorePreMuteState();
            recentlySkipped.clear();
            currentSegments = [];
            currentVideoId = '';
        });
        document.addEventListener('yt-navigate-finish', syncSponsorBlock);
        document.addEventListener('yt-page-data-updated', syncSponsorBlock);
        document.addEventListener('loadedmetadata', (event) => {
            if (!currentConfig.sponsorBlock) return;
            const v = event.target;
            if (v?.tagName === 'VIDEO' && v.closest?.('#movie_player:not(#inline-preview-player)')) {
                attachVideoListeners(v);
                syncSponsorBlock();
            }
        }, true);
    }
    syncSponsorBlock();
}
