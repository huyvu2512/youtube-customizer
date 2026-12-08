// ==========================================================================
// SUBTITLE ENGINE: FULL TRACK TRANSLATOR & LIVE CAPTION TRANSLATOR
// ==========================================================================
import { currentConfig } from '../core/config.js';
import { nativeSetInterval, nativeClearInterval, nativeSetTimeout, nativeClearTimeout } from '../core/nativeTimers.js';
import { extractVideoIdFromUrl } from '../core/utils.js';
import {
    isAiConfigured,
    cleanCaptionNoise,
    extractVideoContextPack,
    translateBatchWithAI
} from './aiClient.js';
import { parseSubtitleFile } from './subtitleParser.js';

export { parseSubtitleFile };

export const SUBTITLE_TARGET_LANGUAGES = [
    { code: 'auto', label: 'Auto' },
    { code: 'vi', label: 'Tiếng Việt (vi)' },
    { code: 'en', label: 'English (en)' },
    { code: 'ja', label: '日本語 (ja)' },
    { code: 'ko', label: '한국어 (ko)' },
    { code: 'zh-CN', label: '中文 简体 (zh-CN)' },
    { code: 'zh-TW', label: '中文 繁體 (zh-TW)' },
    { code: 'es', label: 'Español (es)' },
    { code: 'fr', label: 'Français (fr)' },
    { code: 'de', label: 'Deutsch (de)' },
    { code: 'pt', label: 'Português (pt)' },
    { code: 'ru', label: 'Русский (ru)' },
    { code: 'th', label: 'ไทย (th)' },
    { code: 'id', label: 'Bahasa Indonesia (id)' },
    { code: 'hi', label: 'हिन्दी (hi)' }
];

export const LIVE_SPEECH_LANGUAGES = [
    { key: 'speech:en-US', lang: 'en-US', label: 'English (en-US)' },
    { key: 'speech:ja-JP', lang: 'ja-JP', label: '日本語 (ja-JP)' },
    { key: 'speech:ko-KR', lang: 'ko-KR', label: '한국어 (ko-KR)' },
    { key: 'speech:zh-CN', lang: 'zh-CN', label: '中文 简体 (zh-CN)' },
    { key: 'speech:zh-TW', lang: 'zh-TW', label: '中文 繁體 (zh-TW)' },
    { key: 'speech:es-ES', lang: 'es-ES', label: 'Español (es-ES)' },
    { key: 'speech:fr-FR', lang: 'fr-FR', label: 'Français (fr-FR)' },
    { key: 'speech:de-DE', lang: 'de-DE', label: 'Deutsch (de-DE)' },
    { key: 'speech:ru-RU', lang: 'ru-RU', label: 'Русский (ru-RU)' },
    { key: 'speech:pt-BR', lang: 'pt-BR', label: 'Português (pt-BR)' },
    { key: 'speech:vi-VN', lang: 'vi-VN', label: 'Tiếng Việt (vi-VN)' },
    { key: 'speech:th-TH', lang: 'th-TH', label: 'ไทย (th-TH)' },
    { key: 'speech:id-ID', lang: 'id-ID', label: 'Bahasa Indonesia (id-ID)' },
    { key: 'speech:hi-IN', lang: 'hi-IN', label: 'हिन्दी (hi-IN)' }
];

const GOOGLE_TRANSLATE_URL = 'https://translate.googleapis.com/translate_a/single';
const MAX_BATCH_CHARS = 3200;
const MAX_CONCURRENCY = 3;

// Bộ nhớ đệm bắt từ /api/timedtext của chính YouTube (kèm trọn vẹn PO Token & tham số hợp lệ)
const capturedPotByVideo = new Map();
const capturedTimedtextUrlByVideo = new Map();
const capturedCuesByKey = new Map();
const translatedTracksCache = new Map();
const livePhraseCache = new Map();
const pendingTimedtextWaiters = new Set();

let interceptorInstalled = false;
let activeVideoId = null;
let activeTranslatedCues = null;
let activeTargetLang = 'vi';
let activeSourceKey = '';
let activeStatus = 'idle'; // 'idle' | 'fetching' | 'translating' | 'ready' | 'live' | 'error'
let activeProgress = 0;
let activeError = '';
let statusListeners = new Set();

let playbackTimer = null;
let lastRenderedCueIdx = -1;
let lastRenderedTextKey = '';
let activeSourceIsAsr = false;
let activeAbortController = null;
let liveDomObserver = null;
let liveDebounceTimer = null;
let liveAutoHideTimer = null;
let rollupAnimTimer = null;
let liveRollupLines = [];
let liveRollupWidthPx = 0;
let measureTextCtx = null;
let lastLiveRawText = '';
let livePendingSince = 0;
let liveRequestSeq = 0;

let errorResetTimer = null;
let externalSubtitleFile = null;
let externalSubIsTranslated = false;
const liveSpeechState = {
    active: false,
    gen: 0,
    recognition: null,
    restartTimer: null,
    flushTimer: null,
    displayTimer: null,
    revealTimer: null,
    videoEl: null,
    onVideoPlay: null,
    onVideoPause: null,
    useLocal: false,
    lang: 'en-US'
};

function notifyStatus() {
    if (errorResetTimer) {
        nativeClearTimeout(errorResetTimer);
        errorResetTimer = null;
    }
    const snapshot = getSubtitleStatus();
    for (const fn of statusListeners) {
        try { fn(snapshot); } catch (e) {}
    }
    if (activeStatus === 'error') {
        errorResetTimer = nativeSetTimeout(() => {
            errorResetTimer = null;
            if (activeStatus === 'error') {
                activeStatus = 'idle';
                activeError = '';
                notifyStatus();
            }
        }, 3000);
    }
}

export function onSubtitleStatusChange(fn) {
    if (typeof fn === 'function') statusListeners.add(fn);
    return () => statusListeners.delete(fn);
}

export function getSubtitleStatus() {
    return {
        videoId: activeVideoId,
        status: activeStatus,
        progress: activeProgress,
        error: activeError,
        cueCount: activeTranslatedCues ? activeTranslatedCues.length : 0,
        sourceKey: activeSourceKey,
        targetLang: activeTargetLang,
        isActive: !!(activeTranslatedCues?.length || activeStatus === 'live'),
        externalFile: externalSubtitleFile
            ? {
                key: externalSubtitleFile.key,
                name: externalSubtitleFile.name,
                cueCount: externalSubtitleFile.cues.length,
                isTranslated: externalSubIsTranslated
            }
            : null
    };
}

export function getExternalSubtitleInfo() {
    return externalSubtitleFile
        ? {
            key: externalSubtitleFile.key,
            name: externalSubtitleFile.name,
            cueCount: externalSubtitleFile.cues.length,
            isTranslated: externalSubIsTranslated
        }
        : null;
}

export function loadExternalSubtitleFile(rawText, filename = 'subtitle.srt') {
    const cues = parseSubtitleFile(rawText, filename);
    if (!cues || cues.length === 0) {
        return { ok: false, error: 'empty_file', cueCount: 0 };
    }
    const vid = getCurrentWatchVideoId();
    stopSubtitleTranslation();
    activeVideoId = vid;

    const cleanName = String(filename || 'subtitle.srt').trim() || 'subtitle.srt';
    const fileKey = `file:${cleanName}`;
    externalSubtitleFile = { key: fileKey, name: cleanName, cues };
    externalSubIsTranslated = false;

    const readyCues = cues.map(c => ({ ...c, transText: c.origText }));
    activeSourceKey = fileKey;
    activeTargetLang = resolveDefaultTargetLang();
    activeTranslatedCues = readyCues;
    activeStatus = 'ready';
    activeProgress = 100;
    activeError = '';
    notifyStatus();
    startPlaybackSyncLoop();
    return { ok: true, key: fileKey, name: cleanName, cueCount: readyCues.length };
}

export function replayExternalSubtitleFile() {
    if (!externalSubtitleFile || !externalSubtitleFile.cues?.length) return false;
    const vid = getCurrentWatchVideoId();
    stopSubtitleTranslation();
    activeVideoId = vid;
    activeSourceKey = externalSubtitleFile.key;
    activeTargetLang = resolveDefaultTargetLang();
    activeTranslatedCues = externalSubtitleFile.cues.map(c => ({ ...c, transText: c.origText }));
    externalSubIsTranslated = false;
    activeStatus = 'ready';
    activeProgress = 100;
    activeError = '';
    notifyStatus();
    startPlaybackSyncLoop();
    return true;
}

export function clearExternalSubtitleFile() {
    const prevKey = externalSubtitleFile?.key || '';
    externalSubtitleFile = null;
    externalSubIsTranslated = false;
    if (prevKey && activeSourceKey === prevKey) {
        activeSourceKey = '';
        stopSubtitleTranslation();
    } else {
        notifyStatus();
    }
}

export function normalizeLangCode(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed || trimmed === 'auto') return '';
    const lower = trimmed.toLowerCase().replace('_', '-');
    if (lower === 'zh-cn' || lower === 'zh-hans' || lower === 'zh-sg') return 'zh-CN';
    if (lower === 'zh-tw' || lower === 'zh-hant' || lower === 'zh-hk') return 'zh-TW';
    return lower.split('-')[0];
}

export function resolveDefaultTargetLang(config = currentConfig, nav = typeof navigator !== 'undefined' ? navigator : null) {
    const explicit = normalizeLangCode(config?.subtitleTargetLang);
    if (explicit) return explicit;

    const uiLang = normalizeLangCode(config?.language);
    if (uiLang) return uiLang;

    const browserLang = normalizeLangCode(nav?.language || (Array.isArray(nav?.languages) ? nav.languages[0] : ''));
    return browserLang || 'vi';
}

function decodeHtmlEntities(str) {
    return String(str || '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
        .replace(/\s+/g, ' ')
        .trim();
}

/** Phân tích JSON3 hoặc XML/TTML từ `/api/timedtext` thành mảng cue chuẩn. */
export function parseTimedtextPayload(rawText) {
    if (!rawText || typeof rawText !== 'string') return [];
    const trimmed = rawText.trim();
    if (!trimmed) return [];

    const rawCues = [];

    if (trimmed.startsWith('{')) {
        try {
            const json = JSON.parse(trimmed);
            const events = Array.isArray(json?.events) ? json.events : [];
            for (const ev of events) {
                if (!Array.isArray(ev?.segs) || typeof ev.tStartMs !== 'number') continue;
                const text = ev.segs
                    .map(s => (typeof s?.utf8 === 'string' ? s.utf8 : ''))
                    .join('')
                    .replace(/\n+/g, ' ')
                    .replace(/\s{2,}/g, ' ')
                    .trim();
                if (!text) continue;
                const startMs = Math.max(0, Math.floor(ev.tStartMs));
                const durMs = Math.max(800, Math.floor(ev.dDurationMs || 2500));
                rawCues.push({ startMs, endMs: startMs + durMs, text });
            }
        } catch (e) {
            return [];
        }
    } else if (trimmed.startsWith('<')) {
        // XML format 1: <text start="1.23" dur="2.5">...</text>
        const textRegex = /<text\b[^>]*start="([\d.]+)"(?:[^>]*dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/gi;
        let m;
        while ((m = textRegex.exec(trimmed)) !== null) {
            const startMs = Math.round(parseFloat(m[1]) * 1000);
            const durMs = Math.round((parseFloat(m[2]) || 2.5) * 1000);
            const text = decodeHtmlEntities(m[3].replace(/<[^>]+>/g, ' '));
            if (Number.isFinite(startMs) && text) {
                rawCues.push({ startMs, endMs: startMs + Math.max(800, durMs), text });
            }
        }
        // XML format 2 (srv3): <p t="1230" d="2500"><s>...</s></p>
        if (rawCues.length === 0) {
            const pRegex = /<p\b[^>]*t="(\d+)"(?:[^>]*d="(\d+)")?[^>]*>([\s\S]*?)<\/p>/gi;
            while ((m = pRegex.exec(trimmed)) !== null) {
                const startMs = parseInt(m[1], 10);
                const durMs = parseInt(m[2], 10) || 2500;
                const text = decodeHtmlEntities(m[3].replace(/<[^>]+>/g, ' '));
                if (Number.isFinite(startMs) && text) {
                    rawCues.push({ startMs, endMs: startMs + Math.max(800, durMs), text });
                }
            }
        }
    }

    return mergeRawCues(rawCues);
}

/** Gộp các mảnh ASR quá ngắn thành từng câu gọn (<= 115 ký tự, <= 6s) để dịch tự nhiên & nhanh gấp 3 lần. */
export function mergeRawCues(rawCues) {
    if (!Array.isArray(rawCues) || rawCues.length === 0) return [];
    const sorted = [...rawCues].sort((a, b) => a.startMs - b.startMs);
    const merged = [];

    for (const cue of sorted) {
        const text = cleanCaptionNoise(cue.text || '');
        if (!text) continue;
        const prev = merged[merged.length - 1];
        if (!prev) {
            merged.push({ startMs: cue.startMs, endMs: cue.endMs, origText: text });
            continue;
        }
        if (prev.origText === text && cue.startMs - prev.startMs < 1500) {
            prev.endMs = Math.max(prev.endMs, cue.endMs);
            continue;
        }
        const gapMs = cue.startMs - prev.endMs;
        const combinedLen = prev.origText.length + 1 + text.length;
        const combinedDur = cue.endMs - prev.startMs;
        const prevEndsSentence = /[.?!。？！]$/.test(prev.origText);

        if (!prevEndsSentence && gapMs <= 650 && combinedLen <= 115 && combinedDur <= 6000) {
            prev.origText = `${prev.origText} ${text}`.replace(/\s{2,}/g, ' ').trim();
            prev.endMs = Math.max(prev.endMs, cue.endMs);
        } else {
            // Đảm bảo cue trước không đè sang cue sau
            if (prev.endMs > cue.startMs) {
                prev.endMs = cue.startMs;
            }
            merged.push({ startMs: cue.startMs, endMs: cue.endMs, origText: text });
        }
    }
    return merged;
}

/** Tìm kiếm nhị phân O(log N) câu phụ đề đang khớp mốc `timeMs`. */
export function findCueAtTime(cues, timeMs) {
    if (!Array.isArray(cues) || cues.length === 0) return -1;
    let lo = 0;
    let hi = cues.length - 1;
    let candidate = -1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (cues[mid].startMs <= timeMs) {
            candidate = mid;
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    if (candidate >= 0 && timeMs <= cues[candidate].endMs + 250) {
        return candidate;
    }
    return -1;
}

/**
 * Tái sử dụng phần phụ đề YouTube đã dịch tự động (&tlang=...) cho track ASR
 * và chỉ trả về các câu còn thiếu (ví dụ mấy tiếng cuối video dài) để dịch bổ sung.
 */
export function mergeYouTubeAutoTranslatedCues(rawCues = [], ytTransCues = []) {
    if (!Array.isArray(rawCues) || rawCues.length === 0) {
        return { coveredCues: [], missingCues: [] };
    }
    if (!Array.isArray(ytTransCues) || ytTransCues.length === 0) {
        return { coveredCues: [], missingCues: rawCues };
    }

    const covered = new Uint8Array(rawCues.length);
    const coveredCues = [];
    let scanStart = 0;

    for (let j = 0; j < ytTransCues.length; j++) {
        const yt = ytTransCues[j];
        const ytText = String(yt?.origText || '').trim();
        if (!ytText) continue;

        while (scanStart < rawCues.length && rawCues[scanStart].endMs < yt.startMs - 400) {
            scanStart++;
        }

        const matchedOrig = [];
        for (let i = scanStart; i < rawCues.length; i++) {
            const raw = rawCues[i];
            if (raw.startMs > yt.endMs + 400) break;

            const overlapMs = Math.min(raw.endMs, yt.endMs) - Math.max(raw.startMs, yt.startMs);
            const rawMid = (raw.startMs + raw.endMs) / 2;
            const midInside = rawMid >= yt.startMs - 300 && rawMid <= yt.endMs + 300;
            if (overlapMs > 150 || midInside) {
                covered[i] = 1;
                if (raw.origText) matchedOrig.push(raw.origText);
            }
        }

        coveredCues.push({
            startMs: yt.startMs,
            endMs: yt.endMs,
            origText: matchedOrig.length > 0 ? matchedOrig.join(' ') : ytText,
            transText: ytText
        });
    }

    if (coveredCues.length === 0) {
        return { coveredCues: [], missingCues: rawCues };
    }

    // Kiểm tra an toàn: nếu YouTube bỏ qua tlang và trả nguyên bản gốc tiếng Anh -> dịch bình thường
    let sampled = 0;
    let identical = 0;
    const step = Math.max(1, Math.floor(coveredCues.length / 12));
    for (let k = 0; k < coveredCues.length && sampled < 12; k += step) {
        const origNorm = coveredCues[k].origText.toLowerCase().replace(/\s+/g, ' ').trim();
        const transNorm = coveredCues[k].transText.toLowerCase().replace(/\s+/g, ' ').trim();
        if (origNorm.length >= 12) {
            sampled++;
            if (origNorm === transNorm) identical++;
        }
    }
    if (sampled >= 3 && identical / sampled >= 0.85) {
        return { coveredCues: [], missingCues: rawCues };
    }

    const missingCues = [];
    for (let i = 0; i < rawCues.length; i++) {
        if (!covered[i]) missingCues.push(rawCues[i]);
    }
    return { coveredCues, missingCues };
}

/** Chia danh sách cue thành các lô <= MAX_BATCH_CHARS ký tự để dịch hàng loạt nhanh. */
export function buildTranslationBatches(cues, maxChars = MAX_BATCH_CHARS) {
    const batches = [];
    let current = [];
    let currentLen = 0;

    for (let i = 0; i < cues.length; i++) {
        const text = (cues[i].origText || '').replace(/\r?\n/g, ' ').trim();
        const estimated = text.length + 16;
        if (current.length > 0 && currentLen + estimated > maxChars) {
            batches.push(current);
            current = [];
            currentLen = 0;
        }
        current.push({ index: i, text });
        currentLen += estimated;
    }
    if (current.length > 0) batches.push(current);
    return batches;
}

function recordTimedtextResponse(urlStr, responseText) {
    try {
        const u = new URL(urlStr, typeof location !== 'undefined' ? location.origin : 'https://www.youtube.com');
        const vid = u.searchParams.get('v') || getCurrentWatchVideoId();
        const lang = u.searchParams.get('lang') || '';
        const kind = u.searchParams.get('kind') || '';
        const tlang = u.searchParams.get('tlang') || '';
        const pot = u.searchParams.get('pot') || '';

        const isPartialSegment = u.searchParams.has('sq') || u.searchParams.has('start') || u.searchParams.has('range');
        if (vid && u.pathname.includes('/api/timedtext')) {
            const cleanUrl = new URL(u.toString());
            cleanUrl.searchParams.delete('sq');
            cleanUrl.searchParams.delete('start');
            cleanUrl.searchParams.delete('dur');
            cleanUrl.searchParams.delete('range');
            cleanUrl.searchParams.delete('offset');
            cleanUrl.searchParams.delete('t');
            capturedTimedtextUrlByVideo.set(vid, cleanUrl.toString());
        }
        if (vid && pot) {
            capturedPotByVideo.set(vid, pot);
        }
        // Chỉ lưu bản gốc ĐẦY ĐỦ từ 00:00 (không lưu phân đoạn cục bộ sq/start và không lưu bản tlang tự dịch cắt ở 6h)
        if (vid && lang && !tlang && !isPartialSegment && responseText && responseText.length > 20) {
            const cues = parseTimedtextPayload(responseText);
            if (cues.length > 0) {
                const key = `${vid}:${lang}:${kind}`;
                const prev = capturedCuesByKey.get(key);
                if (!prev || cues.length >= prev.length) {
                    capturedCuesByKey.set(key, cues);
                    capturedCuesByKey.set(`${vid}:${lang}:`, cues);
                }
                for (const waiter of [...pendingTimedtextWaiters]) {
                    if (waiter.videoId === vid && (!waiter.lang || waiter.lang === lang)) {
                        pendingTimedtextWaiters.delete(waiter);
                        waiter.resolve(cues);
                    }
                }
            }
        }
    } catch (e) {}
}

/** Cài đặt hook nhẹ ở document-start để tự bắt dữ liệu `/api/timedtext` (kèm PO Token) của YouTube. */
export function initSubtitleInterceptor() {
    if (interceptorInstalled || typeof window === 'undefined') return;
    interceptorInstalled = true;

    if (typeof window.fetch === 'function') {
        const origFetch = window.fetch;
        window.fetch = function (...args) {
            const urlStr = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
            const promise = origFetch.apply(this, args);
            if (urlStr && urlStr.includes('/api/timedtext')) {
                promise.then((res) => {
                    if (res && res.ok) {
                        res.clone().text().then(txt => recordTimedtextResponse(urlStr, txt)).catch(() => {});
                    }
                }).catch(() => {});
            }
            return promise;
        };
    }

    if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype) {
        const origOpen = XMLHttpRequest.prototype.open;
        const origSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (method, url, ...rest) {
            this._ytcUrl = typeof url === 'string' ? url : String(url || '');
            return origOpen.call(this, method, url, ...rest);
        };
        XMLHttpRequest.prototype.send = function (...args) {
            if (this._ytcUrl && this._ytcUrl.includes('/api/timedtext')) {
                this.addEventListener('load', () => {
                    try {
                        if (this.status >= 200 && this.status < 300) {
                            let text = '';
                            const rt = this.responseType || '';
                            if (rt === '' || rt === 'text') {
                                text = this.responseText || '';
                            } else if (rt === 'json' && this.response) {
                                text = JSON.stringify(this.response);
                            } else if (rt === 'arraybuffer' && this.response && typeof TextDecoder === 'function') {
                                text = new TextDecoder('utf-8').decode(this.response);
                            }
                            if (text) recordTimedtextResponse(this._ytcUrl, text);
                        }
                    } catch (e) {}
                }, { once: true });
            }
            return origSend.apply(this, args);
        };
    }
}

function findTimedtextUrlFromPerformanceEntries(videoId) {
    if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') return '';
    try {
        const entries = performance.getEntriesByType('resource') || [];
        for (let i = entries.length - 1; i >= 0; i--) {
            const name = entries[i]?.name || '';
            if (!name.includes('/api/timedtext')) continue;
            const u = new URL(name);
            const v = u.searchParams.get('v');
            if (!videoId || !v || v === videoId) {
                return u.toString();
            }
        }
    } catch (e) {}
    return '';
}

function buildTimedtextFetchUrl(baseOrCapturedUrl, track, videoId, tlang = '') {
    const u = new URL(baseOrCapturedUrl, typeof location !== 'undefined' ? location.origin : 'https://www.youtube.com');
    u.searchParams.set('fmt', 'json3');
    if (tlang) {
        u.searchParams.set('tlang', tlang);
    } else {
        u.searchParams.delete('tlang');
    }
    // Xóa mọi tham số cắt đoạn theo mốc hiện tại để LUÔN tải trọn phụ đề từ 00:00 đến hết video
    u.searchParams.delete('sq');
    u.searchParams.delete('start');
    u.searchParams.delete('dur');
    u.searchParams.delete('range');
    u.searchParams.delete('offset');
    u.searchParams.delete('t');
    if (track?.languageCode) {
        u.searchParams.set('lang', track.languageCode);
    }
    if (track?.kind) {
        u.searchParams.set('kind', track.kind);
    } else {
        u.searchParams.delete('kind');
    }
    const pot = capturedPotByVideo.get(videoId);
    if (pot && !u.searchParams.has('pot')) {
        u.searchParams.set('pot', pot);
    }
    return u.toString();
}

export function getCurrentWatchVideoId() {
    if (typeof location === 'undefined') return '';
    return extractVideoIdFromUrl(location.href) || '';
}

function getWatchPlayer() {
    if (typeof document === 'undefined') return null;
    return document.querySelector('#movie_player:not(#inline-preview-player)');
}

function getWatchVideo() {
    const player = getWatchPlayer();
    return player?.querySelector?.('video.html5-main-video') || player?.querySelector?.('video') || null;
}

export function isActiveLiveStream() {
    const player = getWatchPlayer();
    if (player && typeof player.getVideoData === 'function') {
        try {
            const vd = player.getVideoData();
            if (vd && vd.isLive && !vd.isPostLiveDvr) return true;
        } catch (e) {}
    }
    return false;
}

export function isLiveOrPostLiveDvr() {
    if (isActiveLiveStream()) return true;
    const player = getWatchPlayer();
    if (player && typeof player.getVideoData === 'function') {
        try {
            const vd = player.getVideoData();
            if (vd && (vd.isLive || vd.isPostLiveDvr)) return true;
        } catch (e) {}
    }
    if (player && typeof player.getPlayerResponse === 'function') {
        try {
            const resp = player.getPlayerResponse();
            const vid = getCurrentWatchVideoId();
            if (resp?.videoDetails && (!vid || resp.videoDetails.videoId === vid)) {
                if (resp.videoDetails.isLive || resp.videoDetails.isLiveContent) return true;
            }
        } catch (e) {}
    }
    if (typeof document !== 'undefined' && document.querySelector('#movie_player .ytp-caption-window-rollup')) {
        return true;
    }
    return false;
}

export function getChromiumMajorVersion(
    ua = typeof navigator !== 'undefined' ? navigator.userAgent : '',
    uaData = typeof navigator !== 'undefined' ? navigator.userAgentData : null
) {
    const brands = Array.isArray(uaData?.brands) ? uaData.brands : [];
    for (const b of brands) {
        if (/Google Chrome|Chromium|Microsoft Edge/i.test(String(b?.brand || ''))) {
            const ver = parseInt(String(b?.version || ''), 10);
            if (Number.isFinite(ver) && ver > 0) return ver;
        }
    }
    const uaStr = String(ua || '');
    if (!uaStr || /(?:Firefox|FxiOS)\//i.test(uaStr)) return 0;
    const match = uaStr.match(/(?:Chrome|CriOS|Edg|EdgA|EdgBiOS)\/(\d+)/i);
    return match ? (parseInt(match[1], 10) || 0) : 0;
}

export function getLiveSpeechCapability({
    win = typeof window !== 'undefined' ? window : null,
    nav = typeof navigator !== 'undefined' ? navigator : null
} = {}) {
    const SpeechRecognitionCtor = win?.SpeechRecognition || win?.webkitSpeechRecognition || null;
    const chromiumMajor = getChromiumMajorVersion(nav?.userAgent, nav?.userAgentData);
    const hasLocalFeatureApi = Boolean(
        SpeechRecognitionCtor &&
        ((SpeechRecognitionCtor.prototype && 'processLocally' in SpeechRecognitionCtor.prototype) ||
            typeof SpeechRecognitionCtor.available === 'function')
    );
    const hasMediaCapture = typeof HTMLMediaElement === 'undefined'
        ? Boolean(SpeechRecognitionCtor)
        : Boolean('captureStream' in HTMLMediaElement.prototype || 'mozCaptureStream' in HTMLMediaElement.prototype);
    const supportsTrackInput = Boolean(SpeechRecognitionCtor && (chromiumMajor >= 135 || hasLocalFeatureApi));
    const supportsLocalSoda = Boolean(SpeechRecognitionCtor && (chromiumMajor >= 139 || hasLocalFeatureApi));
    return {
        SpeechRecognitionCtor,
        chromiumMajor,
        hasMediaCapture,
        hasLocalFeatureApi,
        supportsTrackInput,
        supportsLocalSoda,
        supported: Boolean(supportsTrackInput && hasMediaCapture)
    };
}

export function hasNativeCaptions() {
    if (getAvailableCaptionTracks().length > 0) return true;
    const player = getWatchPlayer();
    const vid = getCurrentWatchVideoId();
    // Nếu playerResponse của video hiện tại đã có nhưng không có captionTracks nào -> chắc chắn video/live KHÔNG có CC gốc (bỏ qua nút CC giả trong DOM)
    if (player && typeof player.getPlayerResponse === 'function') {
        try {
            const resp = player.getPlayerResponse();
            if (resp?.videoDetails?.videoId && (!vid || resp.videoDetails.videoId === vid)) {
                return false;
            }
        } catch (e) {}
    }
    const ccBtn = player?.querySelector?.('.ytp-subtitles-button');
    if (ccBtn && !ccBtn.disabled && ccBtn.getAttribute('aria-disabled') !== 'true') {
        const styleDisplay = (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function')
            ? window.getComputedStyle(ccBtn).display
            : ccBtn.style?.display;
        const hint = `${ccBtn.getAttribute?.('data-title-no-tooltip') || ''} ${ccBtn.title || ''}`;
        if (styleDisplay !== 'none' && !/unavailable|không khả dụng/i.test(hint)) {
            return true;
        }
    }
    return false;
}

export function getSubtitleCapabilityState({ win, nav } = {}) {
    if (typeof location === 'undefined') return 'unavailable';
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return 'unavailable';
    if (hasNativeCaptions()) return 'native';
    const speechCap = getLiveSpeechCapability({ win, nav });
    return speechCap.supported ? 'speech' : 'browser_unsupported';
}

export function hasSubtitleSupport() {
    const state = getSubtitleCapabilityState();
    return state === 'native' || state === 'speech';
}

export function getLiveSpeechLanguageChoices() {
    let defaultLang = '';
    try {
        const player = getWatchPlayer();
        const resp = player?.getPlayerResponse?.() || (typeof window !== 'undefined' ? window.ytInitialPlayerResponse : null);
        const audioTracks = resp?.captions?.playerCaptionsTracklistRenderer?.audioTracks;
        const captionTracks = resp?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
        const defIdx = audioTracks?.[0]?.defaultCaptionTrackIndex;
        if (typeof defIdx === 'number' && captionTracks?.[defIdx]?.languageCode) {
            defaultLang = normalizeLangCode(captionTracks[defIdx].languageCode);
        } else if (typeof player?.getAudioTrack === 'function') {
            defaultLang = normalizeLangCode(player.getAudioTrack()?.languageCode || '');
        }
    } catch (e) {}

    if (!defaultLang) return LIVE_SPEECH_LANGUAGES.slice();
    const preferred = [];
    const rest = [];
    for (const item of LIVE_SPEECH_LANGUAGES) {
        if (normalizeLangCode(item.lang) === defaultLang) preferred.push(item);
        else rest.push(item);
    }
    return preferred.concat(rest);
}

/** Lấy danh sách track phụ đề gốc có sẵn trên video YouTube hiện tại. */
export function getAvailableCaptionTracks() {
    const vid = getCurrentWatchVideoId();
    const player = getWatchPlayer();
    let rawTracks = null;

    if (player && typeof player.getPlayerResponse === 'function') {
        try {
            const resp = player.getPlayerResponse();
            if (!vid || resp?.videoDetails?.videoId === vid) {
                rawTracks = resp?.captions?.playerCaptionsTracklistRenderer?.captionTracks || null;
            }
        } catch (e) {}
    }

    if (!rawTracks && typeof window !== 'undefined' && window.ytInitialPlayerResponse) {
        const resp = window.ytInitialPlayerResponse;
        if (!vid || resp?.videoDetails?.videoId === vid) {
            rawTracks = resp?.captions?.playerCaptionsTracklistRenderer?.captionTracks || null;
        }
    }

    if (!rawTracks && player && typeof player.getOption === 'function') {
        try {
            const list = player.getOption('captions', 'tracklist');
            if (Array.isArray(list) && list.length > 0) {
                rawTracks = list.map(t => ({
                    languageCode: t.languageCode,
                    kind: t.kind || '',
                    name: { simpleText: t.displayName || t.languageName || t.languageCode },
                    baseUrl: ''
                }));
            }
        } catch (e) {}
    }

    if (!Array.isArray(rawTracks) || rawTracks.length === 0) return [];

    const seen = new Set();
    const result = [];
    for (const track of rawTracks) {
        const lang = track.languageCode || '';
        if (!lang) continue;
        const kind = track.kind || '';
        const key = `${lang}:${kind}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const label =
            track.name?.simpleText ||
            (Array.isArray(track.name?.runs) ? track.name.runs.map(r => r.text || '').join('') : '') ||
            lang.toUpperCase();

        result.push({
            key,
            languageCode: lang,
            kind,
            isAsr: kind === 'asr',
            name: label,
            baseUrl: track.baseUrl || ''
        });
    }

    // Ưu tiên phụ đề chuẩn do chủ kênh thêm (kind !== 'asr') lên trước;
    // trong nhóm chủ kênh ưu tiên đúng ngôn ngữ gốc video / tiếng Anh chuẩn, sau đó mới tới sub tự động YouTube (ASR)
    const defaultAudioLang = (() => {
        try {
            const resp = player?.getPlayerResponse?.() || (typeof window !== 'undefined' ? window.ytInitialPlayerResponse : null);
            const audioTracks = resp?.captions?.playerCaptionsTracklistRenderer?.audioTracks;
            const defIdx = audioTracks?.[0]?.defaultCaptionTrackIndex;
            if (typeof defIdx === 'number' && rawTracks[defIdx]?.languageCode) {
                return normalizeLangCode(rawTracks[defIdx].languageCode);
            }
        } catch (e) {}
        return '';
    })();

    const scoreTrack = (tr) => {
        let score = tr.isAsr ? 100 : 0; // Sub chủ kênh (0) luôn xếp trước sub tự động YouTube (100)
        const norm = normalizeLangCode(tr.languageCode);
        if (!tr.isAsr) {
            if (defaultAudioLang && norm === defaultAudioLang) score -= 20;
            else if (norm === 'en') score -= 10;
        }
        return score;
    };

    result.sort((a, b) => scoreTrack(a) - scoreTrack(b));
    return result;
}

async function fetchTextFromGoogleTranslate(text, sourceLang, targetLang, signal) {
    const sl = normalizeLangCode(sourceLang) || 'auto';
    const tl = normalizeLangCode(targetLang) || 'vi';
    const params = new URLSearchParams({
        client: 'gtx',
        sl,
        tl,
        dt: 't',
        q: text
    });

    const res = await fetch(`${GOOGLE_TRANSLATE_URL}?${params.toString()}`, {
        method: 'GET',
        signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data?.[0])) return '';
    return data[0].map(part => (typeof part?.[0] === 'string' ? part[0] : '')).join('');
}

async function translateBatch(batch, sourceLang, targetLang, signal) {
    if (batch.length === 1) {
        const translated = await fetchTextFromGoogleTranslate(batch[0].text, sourceLang, targetLang, signal);
        return [{ index: batch[0].index, transText: translated.trim() || batch[0].text }];
    }

    // Ghép bằng dòng mới '\n' — Google Translate giữ nguyên số dòng cực kỳ ổn định
    const joined = batch.map(item => item.text).join('\n');
    const translatedJoined = await fetchTextFromGoogleTranslate(joined, sourceLang, targetLang, signal);
    const lines = translatedJoined.split(/\r?\n/);

    if (lines.length === batch.length) {
        return batch.map((item, idx) => ({
            index: item.index,
            transText: (lines[idx] || '').trim() || item.text
        }));
    }

    // Fallback: nếu Google gộp/tách dòng lệch, chia đôi batch và dịch lại
    const mid = Math.ceil(batch.length / 2);
    const left = await translateBatch(batch.slice(0, mid), sourceLang, targetLang, signal);
    const right = await translateBatch(batch.slice(mid), sourceLang, targetLang, signal);
    return left.concat(right);
}

function waitForInterceptedTimedtext(videoId, lang, timeoutMs = 4000) {
    return new Promise((resolve) => {
        const waiter = { videoId, lang, resolve: null };
        const timer = nativeSetTimeout(() => {
            pendingTimedtextWaiters.delete(waiter);
            resolve(null);
        }, timeoutMs);
        waiter.resolve = (cues) => {
            nativeClearTimeout(timer);
            resolve(cues);
        };
        pendingTimedtextWaiters.add(waiter);
    });
}

async function tryFetchTimedtextCues(url, videoId, track, signal) {
    if (!url) return [];
    try {
        const res = await fetch(url, { credentials: 'same-origin', signal });
        if (!res.ok) return [];
        const txt = await res.text();
        const parsed = parseTimedtextPayload(txt);
        if (parsed.length > 0) {
            capturedCuesByKey.set(`${videoId}:${track.languageCode}:${track.kind}`, parsed);
            return parsed;
        }
    } catch (e) {
        if (signal?.aborted) throw e;
    }
    return [];
}

async function fetchYouTubeAutoTranslatedCues(videoId, track, targetLang, signal) {
    if (!track || !track.isAsr || !targetLang) return [];
    const candidates = [
        capturedTimedtextUrlByVideo.get(videoId),
        findTimedtextUrlFromPerformanceEntries(videoId),
        track.baseUrl
    ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);

    for (const baseUrl of candidates) {
        try {
            const url = buildTimedtextFetchUrl(baseUrl, track, videoId, targetLang);
            const res = await fetch(url, { credentials: 'same-origin', signal });
            if (!res.ok) continue;
            const txt = await res.text();
            const parsed = parseTimedtextPayload(txt);
            if (parsed.length > 0) return parsed;
        } catch (e) {
            if (signal?.aborted) throw e;
        }
    }
    return [];
}

async function acquireFullTrackCues(videoId, track, signal) {
    // 1. Đã bắt được trực tiếp từ response /api/timedtext của chính player YouTube
    const cached =
        capturedCuesByKey.get(`${videoId}:${track.languageCode}:${track.kind}`) ||
        capturedCuesByKey.get(`${videoId}:${track.languageCode}:`);
    if (cached && cached.length > 0) return cached;

    // 2. Nhân bản chính URL /api/timedtext đầy đủ (giữ nguyên toàn bộ pot/potc/c/cver/xorb/signature của YouTube)
    const knownFullUrl = capturedTimedtextUrlByVideo.get(videoId) || findTimedtextUrlFromPerformanceEntries(videoId);
    if (knownFullUrl) {
        capturedTimedtextUrlByVideo.set(videoId, knownFullUrl);
        const cloned = await tryFetchTimedtextCues(buildTimedtextFetchUrl(knownFullUrl, track, videoId), videoId, track, signal);
        if (cloned.length > 0) return cloned;
    }

    // 3. Thử fetch trực tiếp track.baseUrl (cho video không ép PO Token)
    if (track.baseUrl) {
        const direct = await tryFetchTimedtextCues(buildTimedtextFetchUrl(track.baseUrl, track, videoId), videoId, track, signal);
        if (direct.length > 0) return direct;
    }

    // 4. Kích hoạt YouTube player nạp track gốc (kèm PO Token chuẩn) và bắt qua interceptor / Performance API
    const player = getWatchPlayer();
    if (player) {
        const waitMs = isLiveOrPostLiveDvr() ? 1400 : 4500;
        const waitPromise = waitForInterceptedTimedtext(videoId, track.languageCode, waitMs);
        try {
            if (typeof player.loadModule === 'function') player.loadModule('captions');
            const ccBtn = player.querySelector?.('.ytp-subtitles-button');
            if (ccBtn && ccBtn.getAttribute('aria-pressed') === 'false') {
                ccBtn.click();
            }
            if (typeof player.setOption === 'function') {
                player.setOption('captions', 'track', {
                    languageCode: track.languageCode,
                    kind: track.kind || undefined
                });
            }
        } catch (e) {}

        const intercepted = await waitPromise;
        if (intercepted && intercepted.length > 0) {
            return intercepted;
        }

        const lateFullUrl = capturedTimedtextUrlByVideo.get(videoId) || findTimedtextUrlFromPerformanceEntries(videoId);
        if (lateFullUrl) {
            const fromLate = await tryFetchTimedtextCues(buildTimedtextFetchUrl(lateFullUrl, track, videoId), videoId, track, signal);
            if (fromLate.length > 0) return fromLate;
        }
    }

    return [];
}

const CAPTION_NAMED_COLORS = {
    black: [8, 8, 8],
    white: [255, 255, 255],
    yellow: [255, 255, 0],
    green: [0, 255, 0],
    cyan: [0, 255, 255],
    blue: [0, 0, 255],
    magenta: [255, 0, 255],
    red: [255, 0, 0]
};

function colorToRgba(rawColor, alpha = 1) {
    const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    if (a === 0) return 'rgba(8, 8, 8, 0)';
    const str = String(rawColor || '').trim();
    const lower = str.toLowerCase();

    if (CAPTION_NAMED_COLORS[lower]) {
        const [r, g, b] = CAPTION_NAMED_COLORS[lower];
        return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    const hex3 = lower.match(/^#([0-9a-f]{3})$/);
    if (hex3) {
        const [r, g, b] = hex3[1].split('').map(ch => parseInt(ch + ch, 16));
        return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    const hex6 = lower.match(/^#([0-9a-f]{6})$/);
    if (hex6) {
        const r = parseInt(hex6[1].slice(0, 2), 16);
        const g = parseInt(hex6[1].slice(2, 4), 16);
        const b = parseInt(hex6[1].slice(4, 6), 16);
        return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    const rgbMatch = lower.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
    if (rgbMatch) {
        const r = Math.round(parseFloat(rgbMatch[1]));
        const g = Math.round(parseFloat(rgbMatch[2]));
        const b = Math.round(parseFloat(rgbMatch[3]));
        return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    return str || `rgba(8, 8, 8, ${a})`;
}

function resolveCaptionFontFamily(fontVal) {
    if (typeof fontVal === 'string' && /[a-zA-Z]/.test(fontVal) && !/^\d+$/.test(fontVal.trim())) {
        return fontVal;
    }
    switch (Number(fontVal)) {
        case 1: return '"Courier New", Courier, "Nimbus Mono L", "Cutive Mono", monospace';
        case 2: return '"Times New Roman", Times, Georgia, Cambria, "PT Serif Caption", serif';
        case 3: return '"DejaVu Sans Mono", "Lucida Console", Monaco, Consolas, "PT Mono", monospace';
        case 5: return '"Comic Sans MS", Impact, Handlee, fantasy';
        case 6: return '"Monotype Corsiva", "URW Chancery L", "Apple Chancery", "Dancing Script", cursive';
        case 7: return '"Arial Narrow", Arial, sans-serif';
        case 0:
        case 4:
        default:
            return '"YouTube Noto", Roboto, Arial, Helvetica, Verdana, "PT Sans Caption", sans-serif';
    }
}

function resolveCaptionEdgeShadow(edgeStyle) {
    const key = String(edgeStyle ?? '').toLowerCase();
    if (key === '1' || key === 'dropshadow') {
        return 'rgb(34, 34, 34) 1.5px 1.5px 2px, rgb(34, 34, 34) 1.5px 1.5px 3px';
    }
    if (key === '2' || key === 'raised') {
        return 'rgb(34, 34, 34) 1px 1px 0px, rgb(34, 34, 34) 2px 2px 1px';
    }
    if (key === '3' || key === 'depressed') {
        return 'rgb(34, 34, 34) -1px -1px 0px, rgb(34, 34, 34) 1px 1px 1px';
    }
    if (key === '4' || key === 'outline' || key === 'uniform') {
        return 'rgb(34, 34, 34) 0px 0px 2px, rgb(34, 34, 34) 0px 0px 2px, rgb(34, 34, 34) 0px 0px 2px, rgb(34, 34, 34) 0px 0px 2px';
    }
    return '';
}

function normalizeCaptionOpacity(val, fallback) {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return val > 1 ? Math.min(1, val / 100) : Math.max(0, val);
}

function readYouTubeCaptionDisplaySettings(player) {
    try {
        if (typeof player?.getOption === 'function') {
            const opt = player.getOption('captions', 'displaySettings');
            if (opt && typeof opt === 'object' && Object.keys(opt).length > 0) return opt;
        }
    } catch (e) {}
    if (typeof localStorage !== 'undefined') {
        const keys = [
            'yt-html5-player-modules::subtitlesModuleData::display-settings',
            'yt-player-caption-display-settings'
        ];
        for (const key of keys) {
            try {
                const raw = localStorage.getItem(key);
                if (!raw) continue;
                const parsed = JSON.parse(raw);
                const data = typeof parsed?.data === 'string' ? JSON.parse(parsed.data) : (parsed?.data || parsed);
                if (data && typeof data === 'object') return data;
            } catch (e) {}
        }
    }
    return null;
}

function resolveYouTubeCaptionStyles(player) {
    const data = readYouTubeCaptionDisplaySettings(player);
    const fontScale = typeof data?.fontSizeIncrement === 'number'
        ? Math.max(0.5, 1 + data.fontSizeIncrement * 0.25)
        : 1;

    // 1. Ưu tiên đọc trực tiếp màu nền/chữ/viền từ .ytp-caption-segment & .caption-window đang hiển thị trên YouTube
    if (typeof document !== 'undefined' && typeof window !== 'undefined') {
        const nativeContainer = document.querySelector('#movie_player .ytp-caption-window-container:not(.ytc-sub-overlay)');
        const nativeSeg = nativeContainer?.querySelector?.('.ytp-caption-segment');
        const nativeWin = nativeContainer?.querySelector?.('.caption-window');
        if (nativeSeg) {
            try {
                const s = nativeSeg.style;
                const cs = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(nativeSeg) : null;
                const fontSize = s?.fontSize || cs?.fontSize || '';
                const fontFamily = s?.fontFamily || cs?.fontFamily || '';
                if (fontSize && fontSize !== '0px' && fontFamily) {
                    const bg = s?.background || s?.backgroundColor || cs?.backgroundColor || 'rgba(8, 8, 8, 0.75)';
                    const color = s?.color || cs?.color || 'rgb(255, 255, 255)';
                    const fill = s?.fill || color;
                    const shadow = s?.textShadow || (cs?.textShadow && cs.textShadow !== 'none' ? cs.textShadow : '');
                    const parts = [
                        'display:inline-block',
                        'white-space:pre-wrap',
                        `background:${bg}`,
                        `font-size:${fontSize}`,
                        `color:${color}`,
                        `fill:${fill}`,
                        `font-family:${fontFamily}`
                    ];
                    if (shadow) parts.push(`text-shadow:${shadow}`);
                    const winBg = nativeWin?.style?.backgroundColor || '';
                    return { segStyle: parts.join(';'), winBg, fontScale };
                }
            } catch (e) {}
        }
    }

    // 2. Đọc cài đặt gốc từ YouTube player / localStorage để dựng đúng rgba(), tỷ lệ chữ & nền cửa sổ
    const playerH = player?.getBoundingClientRect?.()?.height || player?.clientHeight || 0;
    const fontSize = playerH > 60
        ? `${(Math.max(12, playerH * 0.036) * fontScale).toFixed(2)}px`
        : `${(2.2 * fontScale).toFixed(2)}em`;

    const bgHex = data?.background || data?.backgroundColor || '#080808';
    const bgOp = normalizeCaptionOpacity(data?.backgroundOpacity, 0.75);
    const fgHex = data?.color || '#ffffff';
    const fgOp = normalizeCaptionOpacity(data?.textOpacity, 1);
    const winHex = data?.windowColor || '#080808';
    const winOp = normalizeCaptionOpacity(data?.windowOpacity, 0);
    const fontFamily = resolveCaptionFontFamily(data?.fontFamily);
    const shadow = resolveCaptionEdgeShadow(data?.charEdgeStyle);

    const fgRgba = colorToRgba(fgHex, fgOp);
    const parts = [
        'display:inline-block',
        'white-space:pre-wrap',
        `background:${colorToRgba(bgHex, bgOp)}`,
        `font-size:${fontSize}`,
        `color:${fgRgba}`,
        `fill:${fgRgba}`,
        `font-family:${fontFamily}`
    ];
    if (Number(data?.fontFamily) === 7) parts.push('font-variant:small-caps');
    if (shadow) parts.push(`text-shadow:${shadow}`);

    return {
        segStyle: parts.join(';'),
        winBg: winOp > 0 ? colorToRgba(winHex, winOp) : '',
        fontScale
    };
}

/**
 * Chia 1 câu phụ đề thành tối đa 2 dòng cân đối (không bao giờ tràn xuống 3 dòng).
 */
export function splitTextIntoBalancedLines(text = '', maxCharsPerLine = 68) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    if (clean.length <= maxCharsPerLine) return [clean];

    const mid = Math.floor(clean.length / 2);
    let splitIdx = -1;
    let bestDist = Infinity;
    for (let i = 1; i < clean.length - 1; i++) {
        if (clean[i] === ' ') {
            const dist = Math.abs(i - mid);
            if (dist < bestDist) {
                bestDist = dist;
                splitIdx = i;
            }
        }
    }
    if (splitIdx <= 0) return [clean];
    const first = clean.slice(0, splitIdx).trim();
    const second = clean.slice(splitIdx + 1).trim();
    return second ? [first, second] : [first];
}

/**
 * Tính danh sách dòng phụ đề đang chạy dần từng từ khớp với mốc thời gian âm thanh (chuẩn phụ đề tự động YouTube).
 * - Trải đều các từ trong ~78% thời lượng câu (~195ms/từ) để chữ chạy khớp giọng nói và vẫn còn ~22% thời lượng cuối đọc trọn câu.
 */
export function computeProgressiveSubtitleLines(text = '', elapsedMs = 0, durationMs = 0, { maxCharsPerLine = 68 } = {}) {
    const fullLines = splitTextIntoBalancedLines(text, maxCharsPerLine);
    if (fullLines.length === 0) return [];
    if (!(durationMs > 0) || elapsedMs < 0) return fullLines;

    const lineWordLists = fullLines.map(l => l.split(/\s+/).filter(Boolean));
    const totalWords = lineWordLists.reduce((sum, arr) => sum + arr.length, 0);
    if (totalWords <= 1) return fullLines;

    const idealRevealMs = Math.min(durationMs * 0.78, Math.max(420, totalWords * 195));
    const ratio = idealRevealMs > 0 ? Math.min(1, Math.max(0, elapsedMs) / idealRevealMs) : 1;
    const visibleCount = Math.max(1, Math.min(totalWords, Math.ceil(ratio * totalWords)));
    if (visibleCount >= totalWords) return fullLines;

    const out = [];
    let remaining = visibleCount;
    for (const words of lineWordLists) {
        if (remaining <= 0) break;
        if (remaining >= words.length) {
            out.push(words.join(' '));
            remaining -= words.length;
        } else {
            out.push(words.slice(0, remaining).join(' '));
            remaining = 0;
        }
    }
    return out;
}

function clearRollupAnimationState() {
    if (rollupAnimTimer) {
        nativeClearTimeout(rollupAnimTimer);
        rollupAnimTimer = null;
    }
    liveRollupLines = [];
    liveRollupWidthPx = 0;
}

function measureProgressiveBoxWidthPx(lines, fontScale = 1, player = null) {
    const validLines = (Array.isArray(lines) ? lines : [lines])
        .map(l => String(l || '').trim())
        .filter(Boolean);
    if (validLines.length === 0) return 0;

    const rect = player?.getBoundingClientRect?.();
    const playerW = rect?.width || player?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0) || 1000;
    const playerH = rect?.height || player?.clientHeight || Math.round(playerW * 9 / 16);
    const maxAllowedW = Math.max(160, Math.floor(playerW * 0.86));
    const fontPx = Math.max(14, Math.min(playerH * 0.042, playerW * 0.025)) * (Number(fontScale) || 1);

    let maxLineW = 0;
    try {
        if (!measureTextCtx && typeof document !== 'undefined') {
            const canvas = document.createElement('canvas');
            if (canvas && typeof canvas.getContext === 'function') {
                measureTextCtx = canvas.getContext('2d');
            }
        }
        if (measureTextCtx) {
            measureTextCtx.font = `${fontPx.toFixed(2)}px "YouTube Noto", Roboto, Arial, sans-serif`;
            for (const line of validLines) {
                const w = measureTextCtx.measureText(line).width;
                if (w > maxLineW) maxLineW = w;
            }
        }
    } catch (e) {}

    if (!(maxLineW > 0)) {
        for (const line of validLines) {
            const est = line.length * fontPx * 0.56;
            if (est > maxLineW) maxLineW = est;
        }
    }

    // Cộng padding 0.25em mỗi bên + đệm nhỏ chống gãy từ cuối
    const padded = Math.ceil(maxLineW + fontPx * 0.85);
    return Math.min(maxAllowedW, Math.max(48, padded));
}

function removeCustomCaptionWindow() {
    clearRollupAnimationState();
    if (typeof document === 'undefined') return;
    document.querySelectorAll('#movie_player .ytc-sub-overlay, #movie_player .ytc-sub-window').forEach(el => el.remove());
    document.querySelectorAll('#movie_player .ytc-sub-dual-line').forEach(el => el.remove());
    const player = getWatchPlayer();
    if (player) player.classList.remove('ytc-sub-override-native');
    const container = document.querySelector('#movie_player .ytp-caption-window-container');
    if (container) container.classList.remove('ytc-sub-override-native');
}

function renderCueInYouTubeStyle(origText, transText, { rollup = false, progressiveLines = null, replaceLastRollup = false, fullLinesForWidth = null } = {}) {
    if (typeof document === 'undefined') return;
    const player = getWatchPlayer();
    const nativeContainer = document.querySelector('#movie_player .ytp-caption-window-container');
    const host = player || nativeContainer;
    if (!host) return;

    const { segStyle, winBg, fontScale } = resolveYouTubeCaptionStyles(player);
    const displayMode = currentConfig.subtitleDisplayMode || 'replace';

    // Ẩn trực quan cửa sổ phụ đề gốc của YouTube bằng class trên #movie_player & container,
    // đặt phụ đề dịch trong .ytc-sub-overlay ngang hàng trong #movie_player để không bị xóa khi YouTube re-render
    if (player) player.classList.add('ytc-sub-override-native');
    if (nativeContainer) nativeContainer.classList.add('ytc-sub-override-native');

    let overlay = host.querySelector?.('.ytc-sub-overlay');
    if (!transText && !origText) {
        clearRollupAnimationState();
        if (overlay) overlay.style.display = 'none';
        return;
    }

    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'ytp-caption-window-container ytc-sub-overlay';
        host.appendChild(overlay);
    }
    overlay.style.display = '';
    if (typeof overlay.style?.setProperty === 'function') {
        overlay.style.setProperty('--ytc-sub-font-scale', String(fontScale));
    }

    let customWin = overlay.querySelector?.('.ytc-sub-window');
    if (!customWin) {
        customWin = document.createElement('div');
        customWin.className = 'caption-window ytp-caption-window-bottom ytp-caption-window-rollup ytc-sub-window';
        customWin.setAttribute('dir', 'ltr');
        customWin.style.bottom = '2%';
        overlay.appendChild(customWin);
    }

    customWin.style.display = '';
    const isProgressiveMode = Boolean((rollup || (Array.isArray(progressiveLines) && progressiveLines.length > 0)) && displayMode !== 'dual');
    customWin.classList?.toggle?.('ytc-sub-progressive', isProgressiveMode);
    if (!isProgressiveMode) {
        customWin.style.width = '';
    }
    customWin.style.backgroundColor = winBg || '';
    if (winBg) {
        customWin.style.padding = '4px 8px';
        customWin.style.borderRadius = '4px';
    } else {
        customWin.style.padding = '';
        customWin.style.borderRadius = '';
    }

    let captionsText = customWin.querySelector?.('.captions-text');
    if (!captionsText) {
        captionsText = document.createElement('span');
        captionsText.className = 'captions-text';
        captionsText.style.overflowWrap = 'normal';
        captionsText.style.display = 'block';
        customWin.appendChild(captionsText);
    }

    const scaleFontSize = (styleStr, factor) => {
        return styleStr.replace(/font-size\s*:\s*([\d.]+)(px|em|rem|%)/i, (_, num, unit) => {
            const scaled = (parseFloat(num) * factor).toFixed(2).replace(/\.00$/, '');
            return `font-size:${scaled}${unit}`;
        });
    };

    const makeLine = (text, extraClass = '') => {
        const line = document.createElement('span');
        line.className = `caption-visual-line${extraClass ? ' ' + extraClass : ''}`;
        line.style.display = 'block';
        const seg = document.createElement('span');
        seg.className = 'ytp-caption-segment ytc-sub-seg';
        seg.setAttribute('style', extraClass === 'ytc-sub-orig-line' ? scaleFontSize(segStyle, 0.82) : segStyle);
        if (extraClass === 'ytc-sub-orig-line') {
            seg.style.color = 'rgba(235, 240, 245, 0.9)';
        }
        seg.textContent = text;
        line.appendChild(seg);
        return line;
    };

    // Chế độ cuộn 2 dòng theo trang cho sub trực tiếp:
    // Dòng 1 -> trượt êm lên thêm dòng 2 (0.433s cubic-bezier(0,0,.2,1)); hết 2 dòng thì làm mới lại từ dòng 1
    // Hỗ trợ replaceLastRollup để chạy từng từ mượt mà ngay trên dòng hiện tại không nhấp nháy DOM
    if (rollup && displayMode !== 'dual') {
        const cleanLine = String(transText || origText || '').replace(/\s+/g, ' ').trim();
        if (!cleanLine) return;

        if (replaceLastRollup && liveRollupLines.length > 0 && captionsText.children.length === liveRollupLines.length) {
            liveRollupLines[liveRollupLines.length - 1] = cleanLine;
            const lastNode = captionsText.children[captionsText.children.length - 1];
            const lastSeg = lastNode?.firstChild;
            if (lastSeg) {
                lastSeg.textContent = cleanLine;
                return;
            }
        }

        if (liveRollupLines.length > 0 && liveRollupLines[liveRollupLines.length - 1] === cleanLine) return;

        if (rollupAnimTimer) {
            nativeClearTimeout(rollupAnimTimer);
            rollupAnimTimer = null;
        }

        captionsText.style.transition = 'none';
        captionsText.style.transform = 'none';
        customWin.style.height = '';

        // Đang trống hoặc đã đủ 2 dòng -> làm mới lại trang mới bắt đầu từ dòng 1
        if (liveRollupLines.length === 0 || liveRollupLines.length >= 2) {
            liveRollupLines = [cleanLine];
            const targetW = measureProgressiveBoxWidthPx(fullLinesForWidth || [cleanLine], fontScale, player);
            liveRollupWidthPx = targetW;
            customWin.style.width = targetW > 0 ? `${targetW}px` : '';
            captionsText.replaceChildren();
            captionsText.appendChild(makeLine(cleanLine, 'ytc-sub-trans-line'));
            return;
        }

        // Đang có đúng 1 dòng -> thêm dòng 2 bên dưới và trượt êm dòng 1 lên đúng 1 dòng
        liveRollupLines.push(cleanLine);
        const line2W = measureProgressiveBoxWidthPx(fullLinesForWidth || [cleanLine], fontScale, player);
        const targetW = Math.max(liveRollupWidthPx || 0, line2W);
        liveRollupWidthPx = targetW;
        customWin.style.width = targetW > 0 ? `${targetW}px` : '';
        captionsText.replaceChildren();
        const line1Node = makeLine(liveRollupLines[0], 'ytc-sub-trans-line');
        const line2Node = makeLine(liveRollupLines[1], 'ytc-sub-trans-line');
        captionsText.appendChild(line1Node);
        captionsText.appendChild(line2Node);

        const line2H = line2Node?.offsetHeight || line1Node?.offsetHeight || 26;
        if (line2H > 0) {
            captionsText.style.transform = `translateY(${line2H}px)`;
            void captionsText.offsetHeight;
            captionsText.style.transition = 'transform 0.433s cubic-bezier(0, 0, 0.2, 1)';
            captionsText.style.transform = 'translateY(0)';
            rollupAnimTimer = nativeSetTimeout(() => {
                rollupAnimTimer = null;
                captionsText.style.transition = 'none';
                captionsText.style.transform = 'none';
            }, 440);
        }
        return;
    }

    // Chế độ chạy từng từ khớp âm thanh cho phụ đề tự động YouTube (ASR) đã dịch
    if (Array.isArray(progressiveLines) && progressiveLines.length > 0 && displayMode !== 'dual') {
        const targetW = measureProgressiveBoxWidthPx(fullLinesForWidth || progressiveLines, fontScale, player);
        if (targetW > 0) customWin.style.width = `${targetW}px`;
        const prevChildren = captionsText.children || [];
        // Cùng số dòng -> cập nhật textContent tại chỗ (0 nhấp nháy DOM)
        if (prevChildren.length === progressiveLines.length) {
            let updatedInPlace = true;
            for (let i = 0; i < progressiveLines.length; i++) {
                const seg = prevChildren[i]?.firstChild;
                if (seg) {
                    if (seg.textContent !== progressiveLines[i]) seg.textContent = progressiveLines[i];
                } else {
                    updatedInPlace = false;
                    break;
                }
            }
            if (updatedInPlace) return;
        }

        // Chuyển từ 1 dòng -> 2 dòng trong cùng câu: chạy hiệu ứng trượt êm 0.433s như YouTube
        if (prevChildren.length === 1 && progressiveLines.length === 2) {
            if (rollupAnimTimer) {
                nativeClearTimeout(rollupAnimTimer);
                rollupAnimTimer = null;
            }
            const seg1 = prevChildren[0]?.firstChild;
            if (seg1 && seg1.textContent !== progressiveLines[0]) seg1.textContent = progressiveLines[0];
            const line2Node = makeLine(progressiveLines[1], 'ytc-sub-trans-line');
            captionsText.appendChild(line2Node);
            const line2H = line2Node?.offsetHeight || prevChildren[0]?.offsetHeight || 26;
            if (line2H > 0) {
                captionsText.style.transition = 'none';
                captionsText.style.transform = `translateY(${line2H}px)`;
                void captionsText.offsetHeight;
                captionsText.style.transition = 'transform 0.433s cubic-bezier(0, 0, 0.2, 1)';
                captionsText.style.transform = 'translateY(0)';
                rollupAnimTimer = nativeSetTimeout(() => {
                    rollupAnimTimer = null;
                    captionsText.style.transition = 'none';
                    captionsText.style.transform = 'none';
                }, 440);
            }
            return;
        }

        clearRollupAnimationState();
        captionsText.style.transition = 'none';
        captionsText.style.transform = 'none';
        customWin.style.height = '';
        captionsText.replaceChildren();
        for (const vl of progressiveLines.slice(0, 2)) {
            captionsText.appendChild(makeLine(vl, 'ytc-sub-trans-line'));
        }
        return;
    }

    // Chế độ tiêu chuẩn (VOD / file sub / song ngữ): luôn giới hạn gọn tối đa 2 dòng cân đối
    clearRollupAnimationState();
    captionsText.style.transition = 'none';
    captionsText.style.transform = 'none';
    customWin.style.height = '';
    captionsText.replaceChildren();

    if (displayMode === 'dual' && origText && transText && origText !== transText) {
        captionsText.appendChild(makeLine(origText, 'ytc-sub-orig-line'));
        captionsText.appendChild(makeLine(transText, 'ytc-sub-trans-line'));
    } else {
        const displayStr = String(transText || origText || '');
        const explicitLines = displayStr.split('\n').map(l => l.trim()).filter(Boolean);
        const visualLines = explicitLines.length > 1
            ? explicitLines.slice(-2)
            : splitTextIntoBalancedLines(displayStr, 68);
        if (visualLines.length === 0) {
            captionsText.appendChild(makeLine(displayStr, 'ytc-sub-trans-line'));
        } else {
            for (const vl of visualLines) {
                captionsText.appendChild(makeLine(vl, 'ytc-sub-trans-line'));
            }
        }
    }
}

// --------------------------------------------------------------------------
// --------------------------------------------------------------------------
// ĐỒNG BỘ PHÁT PHỤ ĐỀ ĐÃ DỊCH (0 API CALLS KHI XEM / TUA)
// --------------------------------------------------------------------------
function onSubtitlePlaybackTick() {
    if (!activeTranslatedCues || activeTranslatedCues.length === 0) return;
    const video = getWatchVideo();
    if (!video) return;

    const nowMs = Math.max(0, Math.floor((video.currentTime || 0) * 1000));
    const idx = findCueAtTime(activeTranslatedCues, nowMs);

    if (idx < 0) {
        if (lastRenderedCueIdx !== -1 || lastRenderedTextKey !== '') {
            lastRenderedCueIdx = -1;
            lastRenderedTextKey = '';
            renderCueInYouTubeStyle('', '');
        }
        return;
    }

    const cue = activeTranslatedCues[idx];
    const displayMode = currentConfig.subtitleDisplayMode || 'replace';

    // Phụ đề tự động YouTube (ASR) -> chạy dần từng từ khớp với video.currentTime
    if (activeSourceIsAsr && displayMode !== 'dual') {
        const isNewCue = idx !== lastRenderedCueIdx;
        if (isNewCue) {
            lastRenderedCueIdx = idx;
            lastRenderedTextKey = '';
            // Xóa trạng thái câu cũ để câu mới bắt đầu sạch từ dòng 1
            const capText = getWatchPlayer()?.querySelector?.('.ytc-sub-overlay .captions-text');
            if (typeof capText?.replaceChildren === 'function') capText.replaceChildren();
        }
        const elapsedMs = Math.max(0, nowMs - cue.startMs);
        const durationMs = Math.max(400, cue.endMs - cue.startMs);
        const fullLinesForWidth = splitTextIntoBalancedLines(cue.transText, 68);
        const progressiveLines = computeProgressiveSubtitleLines(cue.transText, elapsedMs, durationMs);
        const renderKey = `${idx}:${progressiveLines.join('\n')}`;
        if (renderKey !== lastRenderedTextKey) {
            lastRenderedTextKey = renderKey;
            renderCueInYouTubeStyle(cue.origText, cue.transText, { progressiveLines, fullLinesForWidth });
        }
        return;
    }

    if (idx !== lastRenderedCueIdx) {
        lastRenderedCueIdx = idx;
        lastRenderedTextKey = `${idx}:full`;
        renderCueInYouTubeStyle(cue.origText, cue.transText);
    }
}

function startPlaybackSyncLoop() {
    if (playbackTimer !== null) return;
    lastRenderedCueIdx = -1;
    lastRenderedTextKey = '';
    onSubtitlePlaybackTick();
    playbackTimer = nativeSetInterval(onSubtitlePlaybackTick, 100);
}

function clearLiveAutoHide() {
    if (liveAutoHideTimer) {
        nativeClearTimeout(liveAutoHideTimer);
        liveAutoHideTimer = null;
    }
}

function renderLiveCueWithAutoHide(origText, transText, { rollup = false, replaceLastRollup = false, fullLinesForWidth = null } = {}) {
    renderCueInYouTubeStyle(origText, transText, { rollup, replaceLastRollup, fullLinesForWidth });
    clearLiveAutoHide();
    if (!transText && !origText) return;
    const contentLen = String(transText || origText).length;
    const hideDelayMs = Math.min(6000, Math.max(3500, 2200 + contentLen * 45));
    liveAutoHideTimer = nativeSetTimeout(() => {
        liveAutoHideTimer = null;
        if (activeStatus === 'live') {
            renderCueInYouTubeStyle('', '');
        }
    }, hideDelayMs);
}

// --------------------------------------------------------------------------
// CHẾ ĐỘ PHỤ ĐỀ LIVE TRỰC TIẾP (KHI XEM LIVESTREAM HOẶC POST-LIVE CÓ CC)
// --------------------------------------------------------------------------
function ensureNativeCaptionsActive(chosenTrack = null) {
    const player = getWatchPlayer();
    if (!player) return;
    try {
        if (typeof player.loadModule === 'function') player.loadModule('captions');
        const ccBtn = player.querySelector?.('.ytp-subtitles-button');
        if (ccBtn && ccBtn.getAttribute('aria-pressed') === 'false') {
            ccBtn.click();
        }
        if (chosenTrack?.languageCode && typeof player.setOption === 'function') {
            player.setOption('captions', 'track', {
                languageCode: chosenTrack.languageCode,
                kind: chosenTrack.kind || undefined
            });
        }
    } catch (e) {}
}

function startLiveDomTranslation(targetLang, chosenTrack = null) {
    stopLiveDomTranslation();
    ensureNativeCaptionsActive(chosenTrack);
    const container = document.querySelector('#movie_player .ytp-caption-window-container:not(.ytc-sub-overlay)');
    if (!container) return false;

    activeStatus = 'live';
    activeTargetLang = targetLang;
    if (chosenTrack?.key) activeSourceKey = chosenTrack.key;
    notifyStatus();

    const liveVideoContext = extractVideoContextPack(getWatchPlayer());
    const recentLiveTranslated = [];
    const MAX_WAIT_MS = 650;
    const TRAILING_MS = 220;

    const dispatchLiveTranslation = async (rawText) => {
        livePendingSince = 0;
        const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : 'free';
        const cacheKey = `${targetLang}:${aiTag}:${rawText}`;
        if (livePhraseCache.has(cacheKey)) {
            if (activeStatus === 'live') {
                renderLiveCueWithAutoHide(rawText, livePhraseCache.get(cacheKey));
            }
            return;
        }
        const seq = ++liveRequestSeq;
        try {
            let trans = '';
            if (isAiConfigured(currentConfig)) {
                try {
                    const res = await translateBatchWithAI({
                        batch: [{ index: 0, text: rawText }],
                        prevContextLines: recentLiveTranslated,
                        videoContext: liveVideoContext,
                        targetLang,
                        config: currentConfig
                    });
                    trans = res?.[0]?.transText || '';
                } catch (e) {}
            }
            if (!trans) {
                trans = await fetchTextFromGoogleTranslate(rawText, 'auto', targetLang);
            }
            if (trans) {
                recentLiveTranslated.push(trans);
                if (recentLiveTranslated.length > 6) recentLiveTranslated.shift();
                if (livePhraseCache.size > 300) {
                    const firstKey = livePhraseCache.keys().next().value;
                    livePhraseCache.delete(firstKey);
                }
                livePhraseCache.set(cacheKey, trans);
                if (activeStatus === 'live' && seq === liveRequestSeq) {
                    renderLiveCueWithAutoHide(rawText, trans);
                }
            }
        } catch (e) {}
    };

    const handleLiveCaptionChange = () => {
        const segs = Array.from(container.querySelectorAll('.caption-window:not(.ytc-sub-window) .ytp-caption-segment'));
        const rawText = cleanCaptionNoise(segs.map(s => (s.textContent || '').trim()).filter(Boolean).join(' '));
        if (!rawText) {
            lastLiveRawText = '';
            return;
        }
        if (rawText === lastLiveRawText) return;
        lastLiveRawText = rawText;

        const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : 'free';
        const cacheKey = `${targetLang}:${aiTag}:${rawText}`;
        if (livePhraseCache.has(cacheKey)) {
            livePendingSince = 0;
            renderLiveCueWithAutoHide(rawText, livePhraseCache.get(cacheKey));
            return;
        }

        const now = Date.now();
        if (!livePendingSince) livePendingSince = now;
        const elapsed = now - livePendingSince;
        const endsSentence = /[.!?。！？…]$/.test(rawText);

        if (liveDebounceTimer) {
            nativeClearTimeout(liveDebounceTimer);
            liveDebounceTimer = null;
        }

        if (endsSentence || elapsed >= MAX_WAIT_MS) {
            dispatchLiveTranslation(rawText);
            return;
        }

        const delayMs = Math.max(60, Math.min(TRAILING_MS, MAX_WAIT_MS - elapsed));
        liveDebounceTimer = nativeSetTimeout(() => {
            liveDebounceTimer = null;
            dispatchLiveTranslation(lastLiveRawText || rawText);
        }, delayMs);
    };

    liveDomObserver = new MutationObserver(handleLiveCaptionChange);
    liveDomObserver.observe(container, { childList: true, subtree: true, characterData: true });
    handleLiveCaptionChange();
    return true;
}

function stopLiveDomTranslation() {
    clearLiveAutoHide();
    if (liveDomObserver) {
        liveDomObserver.disconnect();
        liveDomObserver = null;
    }
    if (liveDebounceTimer) {
        nativeClearTimeout(liveDebounceTimer);
        liveDebounceTimer = null;
    }
    lastLiveRawText = '';
    livePendingSince = 0;
    liveRequestSeq++;
}

/**
 * Giữ trọn vẹn cả câu (~tối đa 2 dòng: <= 22 từ / <= 115 ký tự) trong khi đang nghe SpeechRecognition;
 * chỉ cuộn sang trang 2 dòng mới khi hết câu (isFinal / dấu ngắt câu) hoặc nói liên tục quá dài.
 */
export function extractSpeechClauseToCommit(transcript = '', committedLen = 0, {
    isFinal = false,
    maxWords = 22,
    maxChars = 115
} = {}) {
    const full = String(transcript || '');
    let safeStart = Math.max(0, Math.min(full.length, Number(committedLen) || 0));

    const findTokens = (str) => {
        const list = [];
        const wordRegex = /\S+/g;
        let match;
        while ((match = wordRegex.exec(str)) !== null) {
            list.push({ word: match[0], index: match.index, end: match.index + match[0].length });
        }
        return list;
    };

    // Nếu câu trước trong cùng kết quả đã kết thúc bằng dấu ngắt câu và phía sau đã có >= 3 từ mới -> chuyển sang câu mới
    while (!isFinal) {
        const currentSlice = full.slice(safeStart);
        const tokens = findTokens(currentSlice);
        if (tokens.length === 0) break;
        let sentenceBreakIdx = -1;
        for (let i = 0; i < tokens.length - 3; i++) {
            if (/[.!?。？！]$/.test(tokens[i].word)) {
                sentenceBreakIdx = i;
                break;
            }
        }
        if (sentenceBreakIdx >= 0) {
            safeStart += tokens[sentenceBreakIdx].end;
        } else {
            break;
        }
    }

    const tail = full.slice(safeStart);
    const trimmed = tail.trim();
    if (!trimmed) {
        return { text: '', displayText: '', nextCommittedLen: safeStart, previewText: '', isComplete: false };
    }

    if (isFinal) {
        return {
            text: trimmed,
            displayText: trimmed,
            nextCommittedLen: full.length,
            previewText: '',
            isComplete: true
        };
    }

    const tokens = findTokens(tail);
    if (tokens.length === 0) {
        return { text: '', displayText: '', nextCommittedLen: safeStart, previewText: '', isComplete: false };
    }

    // Nếu câu hiện tại vẫn gói gọn trong ~2 dòng -> giữ NGUYÊN safeStart để không bao giờ mất đoạn đầu câu
    if (tokens.length <= maxWords && trimmed.length <= maxChars) {
        return {
            text: trimmed,
            displayText: trimmed,
            nextCommittedLen: safeStart,
            previewText: '',
            isComplete: false
        };
    }

    // Nói liên tục quá dài (> 2 dòng) mà chưa dừng/ngắt câu -> chốt trang 2 dòng vừa qua và cuộn trang mới mượt mà
    let cutIdx = Math.min(tokens.length - 2, Math.max(8, maxWords - 3));
    const firstTokenStart = tokens[0].index;
    while (cutIdx > 6 && (tokens[cutIdx].end - firstTokenStart) > maxChars) {
        cutIdx--;
    }
    const cutEndInTail = tokens[cutIdx].end;
    const committedText = tail.slice(0, cutEndInTail).trim();
    const nextLen = safeStart + cutEndInTail;
    const nextPageText = full.slice(nextLen).trim();
    return {
        text: committedText,
        displayText: nextPageText || committedText,
        nextCommittedLen: nextLen,
        previewText: nextPageText,
        isComplete: false
    };
}

function captureVideoAudioTrack(video) {
    if (!video) return Promise.resolve(null);
    const getLiveTrack = (stream) => {
        const tracks = stream?.getAudioTracks?.() || [];
        return tracks.find(tr => tr && tr.readyState === 'live') || null;
    };

    let stream = null;
    try {
        stream = typeof video.captureStream === 'function'
            ? video.captureStream()
            : (typeof video.mozCaptureStream === 'function' ? video.mozCaptureStream() : null);
    } catch (e) {
        stream = null;
    }

    const immediate = getLiveTrack(stream);
    if (immediate) return Promise.resolve(immediate);

    return new Promise((resolve) => {
        let done = false;
        let timer = null;
        const finish = (track) => {
            if (done) return;
            done = true;
            if (timer) nativeClearTimeout(timer);
            try { stream?.removeEventListener?.('addtrack', onCheck); } catch (e) {}
            try { video.removeEventListener('playing', onCheck); } catch (e) {}
            resolve(track || null);
        };
        const onCheck = () => {
            try {
                if (!stream) {
                    stream = typeof video.captureStream === 'function'
                        ? video.captureStream()
                        : (typeof video.mozCaptureStream === 'function' ? video.mozCaptureStream() : null);
                }
                const tr = getLiveTrack(stream);
                if (tr) finish(tr);
            } catch (e) {
                finish(null);
            }
        };
        stream?.addEventListener?.('addtrack', onCheck);
        video.addEventListener('playing', onCheck);
        timer = nativeSetTimeout(() => finish(getLiveTrack(stream)), 4000);
    });
}

/**
 * Tính thời gian giữ tối thiểu (ms) cho 1 câu phụ đề trực tiếp theo chuẩn đọc ~20 ký tự/giây:
 * - Bình thường: 1.45s – 2.8s để mắt đọc trọn câu không bị chớp.
 * - Khi người nói quá nhanh (hàng đợi >= 2 câu): tự rút còn 0.95s – 1.35s để bám sát âm thanh gốc.
 */
export function computeLiveCueDwellMs(text = '', backlogCount = 0) {
    const len = String(text || '').trim().length;
    if (backlogCount >= 2) {
        return Math.min(1350, Math.max(950, 650 + len * 14));
    }
    return Math.min(2800, Math.max(1450, 950 + len * 26));
}

export function stopLiveSpeechTranslation() {
    clearLiveAutoHide();
    liveSpeechState.gen++;
    liveSpeechState.active = false;
    if (liveSpeechState.restartTimer) {
        nativeClearTimeout(liveSpeechState.restartTimer);
        liveSpeechState.restartTimer = null;
    }
    if (liveSpeechState.flushTimer) {
        nativeClearTimeout(liveSpeechState.flushTimer);
        liveSpeechState.flushTimer = null;
    }
    if (liveSpeechState.displayTimer) {
        nativeClearTimeout(liveSpeechState.displayTimer);
        liveSpeechState.displayTimer = null;
    }
    if (liveSpeechState.revealTimer) {
        nativeClearTimeout(liveSpeechState.revealTimer);
        liveSpeechState.revealTimer = null;
    }
    if (liveSpeechState.videoEl) {
        try {
            if (liveSpeechState.onVideoPlay) liveSpeechState.videoEl.removeEventListener('play', liveSpeechState.onVideoPlay);
            if (liveSpeechState.onVideoPause) liveSpeechState.videoEl.removeEventListener('pause', liveSpeechState.onVideoPause);
        } catch (e) {}
    }
    liveSpeechState.videoEl = null;
    liveSpeechState.onVideoPlay = null;
    liveSpeechState.onVideoPause = null;
    if (liveSpeechState.recognition) {
        const sr = liveSpeechState.recognition;
        liveSpeechState.recognition = null;
        try { sr.onresult = null; sr.onerror = null; sr.onend = null; sr.abort(); } catch (e) {}
    }
}

async function startLiveSpeechTranslation(speechLang, targetLang) {
    stopLiveSpeechTranslation();
    const cap = getLiveSpeechCapability();
    if (!cap.supported || !cap.SpeechRecognitionCtor) {
        activeStatus = 'error';
        activeError = 'speech_unsupported';
        notifyStatus();
        return false;
    }

    const video = getWatchVideo();
    if (!video) {
        activeStatus = 'error';
        activeError = 'no_video';
        notifyStatus();
        return false;
    }

    const myGen = ++liveSpeechState.gen;
    const cleanSpeechLang = speechLang || 'en-US';
    liveSpeechState.active = true;
    liveSpeechState.lang = cleanSpeechLang;
    liveSpeechState.useLocal = false;

    activeStatus = 'fetching';
    activeSourceKey = `speech:${cleanSpeechLang}`;
    activeTargetLang = targetLang;
    activeError = '';
    notifyStatus();

    const SR = cap.SpeechRecognitionCtor;
    if (cap.hasLocalFeatureApi && typeof SR.available === 'function') {
        try {
            const avail = await SR.available({ langs: [cleanSpeechLang], processLocally: true });
            if (myGen !== liveSpeechState.gen) return false;
            if (avail === 'available') {
                liveSpeechState.useLocal = true;
            } else if ((avail === 'downloadable' || avail === 'downloading') && typeof SR.install === 'function') {
                const ok = await SR.install({ langs: [cleanSpeechLang] }).catch(() => false);
                if (myGen !== liveSpeechState.gen) return false;
                if (ok) liveSpeechState.useLocal = true;
            }
        } catch (e) {}
    }

    if (video.paused) {
        try { video.play?.().catch?.(() => {}); } catch (e) {}
    }
    const audioTrack = await captureVideoAudioTrack(video);
    if (myGen !== liveSpeechState.gen) return false;
    if (!audioTrack) {
        liveSpeechState.active = false;
        activeStatus = 'error';
        activeError = 'speech_no_audio';
        notifyStatus();
        return false;
    }

    activeStatus = 'live';
    notifyStatus();

    const liveVideoContext = extractVideoContextPack(getWatchPlayer());
    const recentTranslated = [];
    const speechTransCache = new Map();
    let restartDelayMs = 180;
    let currentTrack = audioTrack;
    let committedLenByIdx = new Map();
    let lastCommittedSource = '';
    let isTranslatingSpeech = false;
    const translateQueue = [];
    const displayQueue = [];
    let currentDisplayedAt = 0;
    let currentMinDwellMs = 0;

    const pumpDisplayQueue = () => {
        if (myGen !== liveSpeechState.gen || !liveSpeechState.active || activeStatus !== 'live') return;
        if (displayQueue.length === 0) return;

        const now = Date.now();
        // Bỏ bớt câu quá cũ (> 5.5s) hoặc vượt quá 3 câu chờ để không bao giờ bị trễ dồn so với âm thanh gốc
        while (displayQueue.length > 2 && (now - displayQueue[0].createdAt > 5500 || displayQueue.length > 3)) {
            displayQueue.shift();
        }

        const effectiveDwell = displayQueue.length >= 2
            ? Math.min(currentMinDwellMs, computeLiveCueDwellMs('', displayQueue.length))
            : currentMinDwellMs;
        const elapsed = currentDisplayedAt ? (now - currentDisplayedAt) : effectiveDwell;

        if (elapsed < effectiveDwell) {
            if (liveSpeechState.displayTimer) nativeClearTimeout(liveSpeechState.displayTimer);
            liveSpeechState.displayTimer = nativeSetTimeout(() => {
                liveSpeechState.displayTimer = null;
                pumpDisplayQueue();
            }, Math.max(60, effectiveDwell - elapsed));
            return;
        }

        const nextItem = displayQueue.shift();
        if (!nextItem) return;

        if (liveSpeechState.revealTimer) {
            nativeClearTimeout(liveSpeechState.revealTimer);
            liveSpeechState.revealTimer = null;
        }

        currentDisplayedAt = Date.now();
        currentMinDwellMs = computeLiveCueDwellMs(nextItem.transText, displayQueue.length);

        const words = String(nextItem.transText || '').trim().split(/\s+/).filter(Boolean);
        const displayMode = currentConfig.subtitleDisplayMode || 'replace';
        if (words.length <= 2 || displayMode === 'dual') {
            renderLiveCueWithAutoHide(nextItem.origText, nextItem.transText, {
                rollup: true,
                fullLinesForWidth: [nextItem.transText]
            });
        } else {
            // Chạy chữ mượt từng từ ngay sau khi đã dịch trọn câu (khóa độ rộng cân giữa theo cả câu trước khi chạy)
            const stepMs = Math.max(75, Math.min(165, Math.floor((currentMinDwellMs * 0.62) / words.length)));
            let shownWords = 1;
            renderLiveCueWithAutoHide(nextItem.origText, words[0], {
                rollup: true,
                replaceLastRollup: false,
                fullLinesForWidth: [nextItem.transText]
            });
            const revealNextWord = () => {
                liveSpeechState.revealTimer = null;
                if (myGen !== liveSpeechState.gen || !liveSpeechState.active || activeStatus !== 'live') return;
                shownWords++;
                if (shownWords <= words.length) {
                    renderLiveCueWithAutoHide(nextItem.origText, words.slice(0, shownWords).join(' '), {
                        rollup: true,
                        replaceLastRollup: true
                    });
                    if (shownWords < words.length) {
                        liveSpeechState.revealTimer = nativeSetTimeout(revealNextWord, stepMs);
                    }
                }
            };
            liveSpeechState.revealTimer = nativeSetTimeout(revealNextWord, stepMs);
        }

        if (displayQueue.length > 0) {
            if (liveSpeechState.displayTimer) nativeClearTimeout(liveSpeechState.displayTimer);
            liveSpeechState.displayTimer = nativeSetTimeout(() => {
                liveSpeechState.displayTimer = null;
                pumpDisplayQueue();
            }, currentMinDwellMs);
        }
    };

    const enqueueDisplayCue = (origClause, transClause) => {
        if (!transClause) return;
        const lastQueued = displayQueue[displayQueue.length - 1];
        if (lastQueued && lastQueued.transText === transClause) return;
        displayQueue.push({ origText: origClause, transText: transClause, createdAt: Date.now() });
        if (displayQueue.length > 4) {
            displayQueue.splice(0, displayQueue.length - 2);
        }
        pumpDisplayQueue();
    };

    const runTranslationLoop = async () => {
        if (isTranslatingSpeech) return;
        isTranslatingSpeech = true;
        try {
            while (translateQueue.length > 0 && myGen === liveSpeechState.gen && liveSpeechState.active) {
                const job = translateQueue.shift();
                const cleaned = cleanCaptionNoise(job?.text || '');
                if (!cleaned) continue;

                const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : 'free';
                const cacheKey = `${targetLang}:${aiTag}:${cleaned}`;
                let trans = speechTransCache.get(cacheKey) || '';
                if (!trans) {
                    if (isAiConfigured(currentConfig)) {
                        try {
                            const res = await translateBatchWithAI({
                                batch: [{ index: 0, text: cleaned }],
                                prevContextLines: recentTranslated,
                                videoContext: liveVideoContext,
                                targetLang,
                                config: currentConfig
                            });
                            trans = res?.[0]?.transText || '';
                        } catch (e) {}
                    }
                    if (!trans) {
                        trans = await fetchTextFromGoogleTranslate(cleaned, normalizeLangCode(cleanSpeechLang) || 'auto', targetLang);
                    }
                    if (trans) {
                        if (speechTransCache.size > 300) {
                            const oldest = speechTransCache.keys().next().value;
                            speechTransCache.delete(oldest);
                        }
                        speechTransCache.set(cacheKey, trans);
                        recentTranslated.push(trans);
                        if (recentTranslated.length > 6) recentTranslated.shift();
                    }
                }
                if (trans && myGen === liveSpeechState.gen && activeStatus === 'live') {
                    enqueueDisplayCue(cleaned, trans);
                }
            }
        } finally {
            isTranslatingSpeech = false;
        }
    };

    const commitCompletedClause = (rawText) => {
        const cleaned = cleanCaptionNoise(rawText);
        if (!cleaned || cleaned === lastCommittedSource) return;
        lastCommittedSource = cleaned;
        translateQueue.push({ text: cleaned });
        // Giới hạn tối đa 3 câu chờ dịch để luôn bám sát timeline gốc khi nói rất nhanh
        if (translateQueue.length > 3) {
            translateQueue.splice(0, translateQueue.length - 2);
        }
        runTranslationLoop();
    };

    const schedulePauseCommit = (rawText, { immediate = false } = {}) => {
        const cleaned = cleanCaptionNoise(rawText);
        if (!cleaned) return;

        if (liveSpeechState.flushTimer) {
            nativeClearTimeout(liveSpeechState.flushTimer);
            liveSpeechState.flushTimer = null;
        }

        if (immediate) {
            commitCompletedClause(cleaned);
            return;
        }

        // Chờ trọn câu: chỉ dịch khi người nói ngừng nhẹ (>= 950ms) hoặc đã hết câu / đủ mệnh đề hoàn chỉnh
        liveSpeechState.flushTimer = nativeSetTimeout(() => {
            liveSpeechState.flushTimer = null;
            if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
            commitCompletedClause(cleaned);
        }, 950);
    };

    const launchRecognition = async () => {
        if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
        if (video.paused) return;

        if (!currentTrack || currentTrack.readyState !== 'live') {
            currentTrack = await captureVideoAudioTrack(video);
            if (myGen !== liveSpeechState.gen || !liveSpeechState.active || !currentTrack) return;
        }

        if (liveSpeechState.recognition) {
            try { liveSpeechState.recognition.onresult = null; liveSpeechState.recognition.onerror = null; liveSpeechState.recognition.onend = null; liveSpeechState.recognition.abort(); } catch (e) {}
            liveSpeechState.recognition = null;
        }

        const sr = new SR();
        liveSpeechState.recognition = sr;
        committedLenByIdx = new Map();
        sr.lang = cleanSpeechLang;
        sr.continuous = true;
        sr.interimResults = true;
        sr.maxAlternatives = 1;
        if (liveSpeechState.useLocal) {
            try { sr.processLocally = true; } catch (e) {}
        }

        sr.onstart = () => {
            restartDelayMs = 180;
        };

        sr.onresult = (event) => {
            if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
            const startIdx = Math.max(0, event.resultIndex || 0);
            for (let i = startIdx; i < event.results.length; i++) {
                const res = event.results[i];
                const transcript = res?.[0]?.transcript || '';
                const prevLen = committedLenByIdx.get(i) || 0;
                const isFinal = Boolean(res?.isFinal);
                if (isFinal && prevLen >= transcript.length) continue;

                const clause = extractSpeechClauseToCommit(transcript, prevLen, { isFinal, maxWords: 13, maxChars: 68 });
                committedLenByIdx.set(i, clause.nextCommittedLen);
                const rolledOver = clause.nextCommittedLen > prevLen && !isFinal;
                const toDisplay = rolledOver ? (clause.text || clause.displayText) : (clause.displayText || clause.text);
                if (toDisplay) {
                    const hasSentenceEnd = /[.!?。？！]$/.test(toDisplay) && (toDisplay.match(/\S+/g) || []).length >= 3;
                    const readyNow = isFinal || rolledOver || hasSentenceEnd;
                    schedulePauseCommit(toDisplay, { immediate: readyNow });
                }
            }
        };

        sr.onerror = (event) => {
            if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
            const code = String(event?.error || '');
            if (code === 'language-not-supported' && liveSpeechState.useLocal) {
                liveSpeechState.useLocal = false;
                return;
            }
            if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture' || code === 'language-not-supported') {
                stopLiveSpeechTranslation();
                activeStatus = 'error';
                activeError = code || 'speech_error';
                notifyStatus();
                return;
            }
            if (code === 'network') {
                restartDelayMs = Math.min(3000, Math.max(800, restartDelayMs * 2));
            }
        };

        sr.onend = () => {
            if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
            if (liveSpeechState.recognition === sr) liveSpeechState.recognition = null;
            if (video.paused) return;
            if (liveSpeechState.restartTimer) nativeClearTimeout(liveSpeechState.restartTimer);
            liveSpeechState.restartTimer = nativeSetTimeout(() => {
                liveSpeechState.restartTimer = null;
                launchRecognition();
            }, restartDelayMs);
        };

        try {
            sr.start(currentTrack);
        } catch (err) {
            if (liveSpeechState.useLocal) {
                liveSpeechState.useLocal = false;
                try {
                    sr.processLocally = false;
                    sr.start(currentTrack);
                    return;
                } catch (e2) {}
            }
            stopLiveSpeechTranslation();
            activeStatus = 'error';
            activeError = err?.message || 'speech_start_failed';
            notifyStatus();
        }
    };

    liveSpeechState.videoEl = video;
    liveSpeechState.onVideoPlay = () => {
        if (myGen === liveSpeechState.gen && liveSpeechState.active && !liveSpeechState.recognition) {
            launchRecognition();
        }
    };
    liveSpeechState.onVideoPause = () => {
        if (liveSpeechState.recognition) {
            try { liveSpeechState.recognition.stop(); } catch (e) {}
        }
    };
    video.addEventListener('play', liveSpeechState.onVideoPlay);
    video.addEventListener('pause', liveSpeechState.onVideoPause);

    launchRecognition();
    return true;
}

// --------------------------------------------------------------------------
// API ĐIỀU KHIỂN CHÍNH CHO UI TAB PHỤ ĐỀ
// --------------------------------------------------------------------------
export function stopSubtitleTranslation() {
    if (activeAbortController) {
        try { activeAbortController.abort(); } catch (e) {}
        activeAbortController = null;
    }
    if (playbackTimer !== null) {
        nativeClearInterval(playbackTimer);
        playbackTimer = null;
    }
    stopLiveDomTranslation();
    stopLiveSpeechTranslation();
    removeCustomCaptionWindow();

    activeTranslatedCues = null;
    externalSubIsTranslated = false;
    activeSourceIsAsr = false;
    lastRenderedCueIdx = -1;
    lastRenderedTextKey = '';
    activeStatus = 'idle';
    activeProgress = 0;
    activeError = '';
    notifyStatus();
}

export function refreshSubtitleDisplay() {
    if (activeTranslatedCues && activeTranslatedCues.length > 0) {
        lastRenderedCueIdx = -1;
        onSubtitlePlaybackTick();
    }
}

/** Dịch 1 lần toàn bộ phụ đề video (hoặc kích hoạt dịch Live nếu đang xem Livestream). */
export async function startFullSubtitleTranslation({ sourceKey, targetLang } = {}) {
    const vid = getCurrentWatchVideoId();
    if (!vid) {
        activeStatus = 'error';
        activeError = 'no_video';
        notifyStatus();
        return false;
    }

    stopSubtitleTranslation();
    activeVideoId = vid;

    const tl = normalizeLangCode(targetLang) || resolveDefaultTargetLang();
    activeTargetLang = tl;

    const useExternalFile = Boolean(
        externalSubtitleFile &&
        (sourceKey === externalSubtitleFile.key || (!sourceKey && activeSourceKey === externalSubtitleFile.key))
    );

    if (!useExternalFile) {
        const tracks = getAvailableCaptionTracks();
        const nativeCc = hasNativeCaptions();
        const isExplicitSpeech = typeof sourceKey === 'string' && sourceKey.startsWith('speech:');

        // Ưu tiên tuyệt đối khi người dùng chủ động chọn Nghe trực tiếp (Google/Chrome Speech)
        if (isExplicitSpeech || (tracks.length === 0 && !nativeCc)) {
            const chosenSpeech = getLiveSpeechLanguageChoices().find(c => c.key === sourceKey)
                || getLiveSpeechLanguageChoices()[0];
            return startLiveSpeechTranslation(chosenSpeech?.lang || 'en-US', tl);
        }

        const chosenTrack = tracks.find(t => t.key === sourceKey) || tracks[0];

        // Nếu đang xem Livestream có phụ đề gốc -> dịch cuốn chiếu DOM trực tiếp
        if (isActiveLiveStream() && nativeCc) {
            return startLiveDomTranslation(tl, chosenTrack || null);
        }

        if (!chosenTrack) {
            activeStatus = 'error';
            activeError = 'no_tracks';
            notifyStatus();
            return false;
        }
        var chosenSource = chosenTrack;
    } else {
        var chosenSource = {
            key: externalSubtitleFile.key,
            languageCode: 'auto',
            isExternalFile: true,
            cues: externalSubtitleFile.cues
        };
    }

    activeSourceKey = chosenSource.key;
    activeSourceIsAsr = Boolean(chosenSource.isAsr && !chosenSource.isExternalFile);
    const useAi = isAiConfigured(currentConfig);
    const cacheKey = `${vid}:${chosenSource.key}:${tl}:${useAi ? currentConfig.aiProvider : 'free'}`;

    // Nếu đã dịch sẵn cho video + cặp ngôn ngữ này -> dùng ngay 0ms, 0 API call
    if (translatedTracksCache.has(cacheKey)) {
        activeTranslatedCues = translatedTracksCache.get(cacheKey);
        if (chosenSource.isExternalFile) externalSubIsTranslated = true;
        activeStatus = 'ready';
        activeProgress = 100;
        notifyStatus();
        startPlaybackSyncLoop();
        return true;
    }

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    activeAbortController = ctrl;
    activeStatus = chosenSource.isExternalFile ? 'translating' : 'fetching';
    activeProgress = chosenSource.isExternalFile ? 1 : 0;
    activeError = '';
    notifyStatus();

    try {
        const rawCues = chosenSource.isExternalFile
            ? chosenSource.cues
            : await acquireFullTrackCues(vid, chosenSource, ctrl?.signal);
        if (ctrl?.signal?.aborted) return false;

        if (!rawCues || rawCues.length === 0) {
            if (!chosenSource.isExternalFile) {
                const liveStarted = startLiveDomTranslation(tl, chosenSource);
                if (liveStarted) return true;
            }
            activeStatus = 'error';
            activeError = 'empty_track';
            notifyStatus();
            return false;
        }

        // Nếu ngôn ngữ gốc trùng ngôn ngữ đích -> không cần gọi API dịch
        if (!chosenSource.isExternalFile && normalizeLangCode(chosenSource.languageCode) === tl) {
            const sameCues = rawCues.map(c => ({ ...c, transText: c.origText }));
            translatedTracksCache.set(cacheKey, sameCues);
            activeTranslatedCues = sameCues;
            activeStatus = 'ready';
            activeProgress = 100;
            notifyStatus();
            startPlaybackSyncLoop();
            return true;
        }

        // Nếu chọn track tự động của YouTube (ASR) -> tận dụng sẵn bản dịch tự động (&tlang=...) của YouTube
        // và chỉ dịch bổ sung các đoạn còn thiếu (ví dụ mấy tiếng cuối trên video/VOD dài)
        let coveredCues = [];
        let cuesToTranslate = rawCues;
        if (!chosenSource.isExternalFile && chosenSource.isAsr) {
            const ytTransCues = await fetchYouTubeAutoTranslatedCues(vid, chosenSource, tl, ctrl?.signal);
            if (ctrl?.signal?.aborted) return false;
            if (ytTransCues.length > 0) {
                const merged = mergeYouTubeAutoTranslatedCues(rawCues, ytTransCues);
                coveredCues = merged.coveredCues;
                cuesToTranslate = merged.missingCues;
            }
        }

        let translatedMissingCues = [];
        if (cuesToTranslate.length > 0) {
            // Dịch phần còn thiếu: nếu có AI API Key -> ưu tiên dịch theo ngữ cảnh (kèm bối cảnh video + gối đầu 4 câu trước),
            // lỗi bất kỳ lô nào tự fallback sang Google Translate miễn phí để không bao giờ gián đoạn
            activeStatus = 'translating';
            activeProgress = coveredCues.length > 0
                ? Math.min(95, Math.max(1, Math.round((coveredCues.length / rawCues.length) * 100)))
                : 1;
            notifyStatus();

            const translatedTexts = new Array(cuesToTranslate.length);
            const basePct = coveredCues.length > 0 ? Math.min(90, Math.round((coveredCues.length / rawCues.length) * 100)) : 0;
            const remainPct = Math.max(1, 100 - basePct);

            if (useAi) {
                const videoContext = extractVideoContextPack(getWatchPlayer());
                const aiBatches = buildTranslationBatches(cuesToTranslate, 2200);
                let prevContextLines = coveredCues.slice(-4).map(c => c.transText).filter(Boolean);
                for (let bIdx = 0; bIdx < aiBatches.length; bIdx++) {
                    if (ctrl?.signal?.aborted) return false;
                    const batch = aiBatches[bIdx];
                    let results = null;
                    try {
                        results = await translateBatchWithAI({
                            batch,
                            prevContextLines,
                            videoContext,
                            targetLang: tl,
                            config: currentConfig,
                            signal: ctrl?.signal
                        });
                    } catch (e) {
                        if (ctrl?.signal?.aborted) return false;
                        // Fallback tự động sang Google Translate miễn phí cho lô bị lỗi
                        results = await translateBatch(batch, chosenSource.languageCode, tl, ctrl?.signal);
                    }
                    for (const r of results) {
                        translatedTexts[r.index] = r.transText;
                    }
                    prevContextLines = results.slice(-4).map(r => r.transText).filter(Boolean);
                    activeProgress = Math.min(99, basePct + Math.round(((bIdx + 1) / aiBatches.length) * remainPct));
                    notifyStatus();
                }
            } else {
                const batches = buildTranslationBatches(cuesToTranslate);
                let completedBatches = 0;
                let nextBatchIdx = 0;

                const worker = async () => {
                    while (nextBatchIdx < batches.length) {
                        if (ctrl?.signal?.aborted) return;
                        const myIdx = nextBatchIdx++;
                        const batch = batches[myIdx];
                        const results = await translateBatch(batch, chosenSource.languageCode, tl, ctrl?.signal);
                        for (const r of results) {
                            translatedTexts[r.index] = r.transText;
                        }
                        completedBatches++;
                        activeProgress = Math.min(99, basePct + Math.round((completedBatches / batches.length) * remainPct));
                        notifyStatus();
                    }
                };

                const workers = [];
                for (let w = 0; w < Math.min(MAX_CONCURRENCY, batches.length); w++) {
                    workers.push(worker());
                }
                await Promise.all(workers);
            }

            if (ctrl?.signal?.aborted) return false;

            translatedMissingCues = cuesToTranslate.map((c, idx) => ({
                startMs: c.startMs,
                endMs: c.endMs,
                origText: c.origText,
                transText: translatedTexts[idx] || c.origText
            }));
        }

        const finalCues = coveredCues.length > 0
            ? coveredCues.concat(translatedMissingCues).sort((a, b) => a.startMs - b.startMs)
            : translatedMissingCues;

        translatedTracksCache.set(cacheKey, finalCues);
        activeTranslatedCues = finalCues;
        if (chosenSource.isExternalFile) externalSubIsTranslated = true;
        activeStatus = 'ready';
        activeProgress = 100;
        notifyStatus();
        startPlaybackSyncLoop();
        return true;
    } catch (err) {
        if (ctrl?.signal?.aborted) return false;
        activeStatus = 'error';
        activeError = err?.message || 'translate_failed';
        notifyStatus();
        return false;
    } finally {
        if (activeAbortController === ctrl) activeAbortController = null;
    }
}

export function resetSubtitleStateOnNavigate() {
    const newVid = getCurrentWatchVideoId();
    if (newVid !== activeVideoId) {
        externalSubtitleFile = null;
        externalSubIsTranslated = false;
        stopSubtitleTranslation();
        activeVideoId = newVid;
        activeSourceKey = '';
    }
}
