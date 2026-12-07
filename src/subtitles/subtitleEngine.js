// ==========================================================================
// SUBTITLE ENGINE: FULL TRACK TRANSLATOR, LIVE CAPTION TRANSLATOR & TTS DUBBING
// ==========================================================================
import { currentConfig } from '../core/config.js';
import { nativeSetInterval, nativeClearInterval, nativeSetTimeout, nativeClearTimeout } from '../core/nativeTimers.js';
import { extractVideoIdFromUrl } from '../core/utils.js';
import {
    AI_PROVIDER_VOICES,
    isAiConfigured,
    cleanCaptionNoise,
    extractVideoContextPack,
    translateBatchWithAI,
    fetchAiTtsBlob
} from './aiClient.js';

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
const GOOGLE_TTS_URL = 'https://translate.googleapis.com/translate_tts';
const SOUNDOFTEXT_API_URL = 'https://api.soundoftext.com/sounds';
export const EDGE_TTS_WORKER_URL = 'https://youtube-customizer.quanghuy25121995.workers.dev';
const MAX_BATCH_CHARS = 3200;
const MAX_CONCURRENCY = 3;

const SOUNDOFTEXT_VOICE_MAP = {
    vi: 'vi-VN',
    en: 'en-US',
    ja: 'ja-JP',
    ko: 'ko-KR',
    'zh-CN': 'zh-CN',
    'zh-TW': 'zh-TW',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    pt: 'pt-BR',
    ru: 'ru-RU',
    th: 'th-TH',
    id: 'id-ID',
    hi: 'hi-IN',
    it: 'it-IT'
};

// Danh sách giọng AI Neural miễn phí qua Cloudflare Worker Edge TTS (chạy mọi trình duyệt, 315+ giọng chuẩn bản ngữ)
const BUILTIN_TTS_VOICES = {
    vi: [
        { id: 'edge:vi-VN-HoaiMyNeural', voice: 'vi-VN-HoaiMyNeural', name: 'Hoài My (Nữ)', lang: 'vi', engine: 'edge' },
        { id: 'edge:vi-VN-NamMinhNeural', voice: 'vi-VN-NamMinhNeural', name: 'Nam Minh (Nam)', lang: 'vi', engine: 'edge' },
        { id: 'google:vi', voice: 'vi', name: 'Google Tiếng Việt (Nữ)', lang: 'vi', engine: 'google' }
    ],
    en: [
        { id: 'edge:en-US-EmmaMultilingualNeural', voice: 'en-US-EmmaMultilingualNeural', name: 'Emma (Female US)', lang: 'en', engine: 'edge' },
        { id: 'edge:en-US-AndrewMultilingualNeural', voice: 'en-US-AndrewMultilingualNeural', name: 'Andrew (Male US)', lang: 'en', engine: 'edge' },
        { id: 'edge:en-US-AvaMultilingualNeural', voice: 'en-US-AvaMultilingualNeural', name: 'Ava (Female US)', lang: 'en', engine: 'edge' },
        { id: 'edge:en-US-BrianMultilingualNeural', voice: 'en-US-BrianMultilingualNeural', name: 'Brian (Male US)', lang: 'en', engine: 'edge' },
        { id: 'edge:en-GB-SoniaNeural', voice: 'en-GB-SoniaNeural', name: 'Sonia (Female UK)', lang: 'en', engine: 'edge' },
        { id: 'edge:en-GB-RyanNeural', voice: 'en-GB-RyanNeural', name: 'Ryan (Male UK)', lang: 'en', engine: 'edge' },
        { id: 'google:en', voice: 'en', name: 'Google English', lang: 'en', engine: 'google' }
    ],
    ja: [
        { id: 'edge:ja-JP-NanamiNeural', voice: 'ja-JP-NanamiNeural', name: 'Nanami (女性)', lang: 'ja', engine: 'edge' },
        { id: 'edge:ja-JP-KeitaNeural', voice: 'ja-JP-KeitaNeural', name: 'Keita (男性)', lang: 'ja', engine: 'edge' },
        { id: 'google:ja', voice: 'ja', name: 'Google 日本語', lang: 'ja', engine: 'google' }
    ],
    ko: [
        { id: 'edge:ko-KR-SunHiNeural', voice: 'ko-KR-SunHiNeural', name: 'SunHi (여성)', lang: 'ko', engine: 'edge' },
        { id: 'edge:ko-KR-InJoonNeural', voice: 'ko-KR-InJoonNeural', name: 'InJoon (남성)', lang: 'ko', engine: 'edge' },
        { id: 'google:ko', voice: 'ko', name: 'Google 한국어', lang: 'ko', engine: 'google' }
    ],
    'zh-CN': [
        { id: 'edge:zh-CN-XiaoxiaoNeural', voice: 'zh-CN-XiaoxiaoNeural', name: 'Xiaoxiao (女)', lang: 'zh-CN', engine: 'edge' },
        { id: 'edge:zh-CN-YunxiNeural', voice: 'zh-CN-YunxiNeural', name: 'Yunxi (男)', lang: 'zh-CN', engine: 'edge' },
        { id: 'edge:zh-CN-YunjianNeural', voice: 'zh-CN-YunjianNeural', name: 'Yunjian (男 2)', lang: 'zh-CN', engine: 'edge' },
        { id: 'google:zh-CN', voice: 'zh-CN', name: 'Google 中文 简体', lang: 'zh-CN', engine: 'google' }
    ],
    'zh-TW': [
        { id: 'edge:zh-TW-HsiaoChenNeural', voice: 'zh-TW-HsiaoChenNeural', name: 'HsiaoChen (女)', lang: 'zh-TW', engine: 'edge' },
        { id: 'edge:zh-TW-YunJheNeural', voice: 'zh-TW-YunJheNeural', name: 'YunJhe (男)', lang: 'zh-TW', engine: 'edge' },
        { id: 'google:zh-TW', voice: 'zh-TW', name: 'Google 中文 繁體', lang: 'zh-TW', engine: 'google' }
    ],
    es: [
        { id: 'edge:es-ES-ElviraNeural', voice: 'es-ES-ElviraNeural', name: 'Elvira (F)', lang: 'es', engine: 'edge' },
        { id: 'edge:es-ES-AlvaroNeural', voice: 'es-ES-AlvaroNeural', name: 'Alvaro (M)', lang: 'es', engine: 'edge' },
        { id: 'edge:es-MX-DaliaNeural', voice: 'es-MX-DaliaNeural', name: 'Dalia (F MX)', lang: 'es', engine: 'edge' },
        { id: 'google:es', voice: 'es', name: 'Google Español', lang: 'es', engine: 'google' }
    ],
    fr: [
        { id: 'edge:fr-FR-DeniseNeural', voice: 'fr-FR-DeniseNeural', name: 'Denise (F)', lang: 'fr', engine: 'edge' },
        { id: 'edge:fr-FR-HenriNeural', voice: 'fr-FR-HenriNeural', name: 'Henri (M)', lang: 'fr', engine: 'edge' },
        { id: 'google:fr', voice: 'fr', name: 'Google Français', lang: 'fr', engine: 'google' }
    ],
    de: [
        { id: 'edge:de-DE-KatjaNeural', voice: 'de-DE-KatjaNeural', name: 'Katja (F)', lang: 'de', engine: 'edge' },
        { id: 'edge:de-DE-ConradNeural', voice: 'de-DE-ConradNeural', name: 'Conrad (M)', lang: 'de', engine: 'edge' },
        { id: 'google:de', voice: 'de', name: 'Google Deutsch', lang: 'de', engine: 'google' }
    ],
    pt: [
        { id: 'edge:pt-BR-FranciscaNeural', voice: 'pt-BR-FranciscaNeural', name: 'Francisca (F BR)', lang: 'pt', engine: 'edge' },
        { id: 'edge:pt-BR-AntonioNeural', voice: 'pt-BR-AntonioNeural', name: 'Antonio (M BR)', lang: 'pt', engine: 'edge' },
        { id: 'google:pt', voice: 'pt', name: 'Google Português', lang: 'pt', engine: 'google' }
    ],
    ru: [
        { id: 'edge:ru-RU-SvetlanaNeural', voice: 'ru-RU-SvetlanaNeural', name: 'Svetlana (Ж)', lang: 'ru', engine: 'edge' },
        { id: 'edge:ru-RU-DmitryNeural', voice: 'ru-RU-DmitryNeural', name: 'Dmitry (М)', lang: 'ru', engine: 'edge' },
        { id: 'google:ru', voice: 'ru', name: 'Google Русский', lang: 'ru', engine: 'google' }
    ],
    th: [
        { id: 'edge:th-TH-PremwadeeNeural', voice: 'th-TH-PremwadeeNeural', name: 'Premwadee (หญิง)', lang: 'th', engine: 'edge' },
        { id: 'edge:th-TH-NiwatNeural', voice: 'th-TH-NiwatNeural', name: 'Niwat (ชาย)', lang: 'th', engine: 'edge' },
        { id: 'google:th', voice: 'th', name: 'Google ไทย', lang: 'th', engine: 'google' }
    ],
    id: [
        { id: 'edge:id-ID-GadisNeural', voice: 'id-ID-GadisNeural', name: 'Gadis (P)', lang: 'id', engine: 'edge' },
        { id: 'edge:id-ID-ArdiNeural', voice: 'id-ID-ArdiNeural', name: 'Ardi (L)', lang: 'id', engine: 'edge' },
        { id: 'google:id', voice: 'id', name: 'Google Indonesia', lang: 'id', engine: 'google' }
    ],
    hi: [
        { id: 'edge:hi-IN-SwaraNeural', voice: 'hi-IN-SwaraNeural', name: 'Swara (F)', lang: 'hi', engine: 'edge' },
        { id: 'edge:hi-IN-MadhurNeural', voice: 'hi-IN-MadhurNeural', name: 'Madhur (M)', lang: 'hi', engine: 'edge' },
        { id: 'google:hi', voice: 'hi', name: 'Google हिन्दी', lang: 'hi', engine: 'google' }
    ],
    it: [
        { id: 'edge:it-IT-ElsaNeural', voice: 'it-IT-ElsaNeural', name: 'Elsa (F)', lang: 'it', engine: 'edge' },
        { id: 'edge:it-IT-DiegoNeural', voice: 'it-IT-DiegoNeural', name: 'Diego (M)', lang: 'it', engine: 'edge' },
        { id: 'google:it', voice: 'it', name: 'Google Italiano', lang: 'it', engine: 'google' }
    ]
};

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
let lastSpokenCueKey = '';
let activeAbortController = null;
let liveDomObserver = null;
let liveDebounceTimer = null;
let lastLiveRawText = '';

// Chỉ lưu các thuộc tính chữ/màu/nền an toàn của .ytp-caption-segment (KHÔNG bao giờ copy width/left của .caption-window)
let capturedSegmentStyle = '';

// Trạng thái Audio Ducking, phát âm thanh TTS tuần tự & đồng bộ âm lượng/tốc độ theo YouTube
let savedVideoVolume = null;
let savedPlayerVolume = null;
let isDucked = false;
let isApplyingDucking = false;
let lastAppliedDuckPlayerVol = null;
let lastAppliedDuckVideoVol = null;
let activeTtsAudio = null;
let activeTtsBlobUrl = '';
let activeTtsJobMeta = null;
let isTtsSpeaking = false;
let pendingTtsJob = null;
let ttsPlaybackGen = 0;
let ttsQueueEpoch = 0;
let edgeTtsBlobCache = new Map();
let edgeTtsInFlight = new Map();
let edgeActiveRequests = 0;
const edgeWaitQueue = [];
let speechWatchdogTimer = null;
let errorResetTimer = null;
let lastLiveSpokenEntry = null;
let googlePreloadedAudioCache = new Map();
let aiTtsBlobCache = new Map();
let soundOfTextUrlCache = new Map();
let activeTtsIsPooledAudio = false;
let activeTtsCueEndMs = 0;
let activeTtsMaxEndMs = 0;
let ttsPrefetchBatchEnd = -1;
let ttsPrefetchContextKey = '';
let noRefTtsIframe = null;
let boundSyncVideo = null;
let nativeTtsObserver = null;
let nativeTtsDebounceTimer = null;
let lastNativeTtsText = '';
let nativeCcBtnObserver = null;
let watchedCcButton = null;
const liveSpeechState = {
    active: false,
    gen: 0,
    recognition: null,
    restartTimer: null,
    flushTimer: null,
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
        isActive: !!(activeTranslatedCues?.length || activeStatus === 'live')
    };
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

function buildTimedtextFetchUrl(baseOrCapturedUrl, track, videoId) {
    const u = new URL(baseOrCapturedUrl, typeof location !== 'undefined' ? location.origin : 'https://www.youtube.com');
    u.searchParams.set('fmt', 'json3');
    u.searchParams.delete('tlang');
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

function disconnectNativeCcWatcher() {
    if (nativeCcBtnObserver) {
        try { nativeCcBtnObserver.disconnect(); } catch (e) {}
        nativeCcBtnObserver = null;
    }
    watchedCcButton = null;
}

function ensureNativeCcStateWatcher() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    const player = getWatchPlayer();
    const ccBtn = player?.querySelector?.('.ytp-subtitles-button');
    if (!ccBtn || watchedCcButton === ccBtn) return;
    disconnectNativeCcWatcher();
    watchedCcButton = ccBtn;
    nativeCcBtnObserver = new MutationObserver(() => {
        const status = getSubtitleStatus();
        if (!status.isActive) {
            const info = getActiveNativeCaptionInfo();
            if (!info.active && currentConfig.subtitleTts) {
                currentConfig.subtitleTts = false;
                stopTtsPlayback();
            }
        }
        notifyStatus();
    });
    nativeCcBtnObserver.observe(ccBtn, {
        attributes: true,
        attributeFilter: ['aria-pressed', 'aria-disabled']
    });
}

export function getActiveNativeCaptionInfo() {
    if (typeof location === 'undefined' || (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live'))) {
        return { active: false, lang: '' };
    }
    const player = getWatchPlayer();
    if (!player) return { active: false, lang: '' };
    ensureNativeCcStateWatcher();

    const ccBtn = player.querySelector?.('.ytp-subtitles-button');
    const isPressed = ccBtn?.getAttribute?.('aria-pressed') === 'true';
    const ccExplicitlyOff = ccBtn && ccBtn.getAttribute?.('aria-pressed') === 'false';

    let trackLang = '';
    if (typeof player.getOption === 'function') {
        try {
            const track = player.getOption('captions', 'track');
            trackLang = normalizeLangCode(track?.translationLanguage?.languageCode || track?.languageCode);
        } catch (e) {}
    }

    if (ccExplicitlyOff || (!isPressed && !trackLang)) {
        return { active: false, lang: '' };
    }

    if (!trackLang) {
        const tracks = getAvailableCaptionTracks();
        trackLang = normalizeLangCode(tracks[0]?.languageCode || '');
    }

    if (!trackLang && !hasNativeCaptions()) {
        return { active: false, lang: '' };
    }

    return {
        active: Boolean(trackLang || (isPressed && hasNativeCaptions())),
        lang: trackLang || resolveDefaultTargetLang()
    };
}

export function getTtsUiContext() {
    const status = getSubtitleStatus();
    if (status.isActive) {
        return {
            enabled: true,
            mode: 'translated',
            lang: normalizeLangCode(status.targetLang) || resolveDefaultTargetLang()
        };
    }
    const nativeInfo = getActiveNativeCaptionInfo();
    if (nativeInfo.active && nativeInfo.lang) {
        return {
            enabled: true,
            mode: 'native_cc',
            lang: nativeInfo.lang
        };
    }
    return {
        enabled: false,
        mode: 'none',
        lang: ''
    };
}

export function getSubtitleCapabilityState({ win, nav } = {}) {
    if (typeof location === 'undefined') return 'unavailable';
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return 'unavailable';
    ensureNativeCcStateWatcher();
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
        const waitPromise = waitForInterceptedTimedtext(videoId, track.languageCode, 4500);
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

function captureNativeCaptionStyle() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const seg = document.querySelector('#movie_player .ytp-caption-window-container:not(.ytc-sub-overlay) .ytp-caption-segment');
    if (!seg) return;
    try {
        const cs = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(seg) : null;
        if (cs && cs.fontFamily && cs.fontSize && cs.fontSize !== '0px') {
            const parts = [
                'display:inline-block',
                'white-space:pre-wrap',
                `font-family:${cs.fontFamily}`,
                `font-size:${cs.fontSize}`,
                `color:${cs.color || 'rgb(255,255,255)'}`,
                `background:${cs.backgroundColor || 'rgba(8,8,8,0.75)'}`
            ];
            if (cs.textShadow && cs.textShadow !== 'none') parts.push(`text-shadow:${cs.textShadow}`);
            capturedSegmentStyle = parts.join(';');
        }
    } catch (e) {}
}

function getFallbackSegmentStyle() {
    if (capturedSegmentStyle) return capturedSegmentStyle;
    // Đọc cài đặt phụ đề gốc của người dùng trong YouTube localStorage nếu có
    try {
        const raw = localStorage.getItem('yt-player-caption-display-settings');
        if (raw) {
            const parsed = JSON.parse(raw);
            const data = typeof parsed?.data === 'string' ? JSON.parse(parsed.data) : parsed?.data;
            if (data) {
                const parts = ['display:inline-block', 'white-space:pre-wrap'];
                if (data.color) parts.push(`color:${data.color}`);
                else parts.push('color:rgb(255,255,255)');
                const bg = data.background || '#080808';
                const op = typeof data.backgroundOpacity === 'number' ? data.backgroundOpacity : 0.75;
                parts.push(`background:${bg}`);
                if (op < 1) parts.push(`opacity:${op}`);
                if (typeof data.fontSizeIncrement === 'number') {
                    const scale = 1 + data.fontSizeIncrement * 0.25;
                    parts.push(`font-size:${(2.2 * scale).toFixed(2)}em`);
                }
                return parts.join(';');
            }
        }
    } catch (e) {}
    return 'display:inline-block;white-space:pre-wrap;background:rgba(8,8,8,0.75);font-size:2.2em;color:rgb(255,255,255);fill:rgb(255,255,255);font-family:"YouTube Noto",Roboto,Arial,Helvetica,sans-serif;';
}

function removeCustomCaptionWindow() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('#movie_player .ytc-sub-overlay, #movie_player .ytc-sub-window').forEach(el => el.remove());
    document.querySelectorAll('#movie_player .ytc-sub-dual-line').forEach(el => el.remove());
    const player = getWatchPlayer();
    if (player) player.classList.remove('ytc-sub-override-native');
    const container = document.querySelector('#movie_player .ytp-caption-window-container');
    if (container) container.classList.remove('ytc-sub-override-native');
}

function renderCueInYouTubeStyle(origText, transText) {
    if (typeof document === 'undefined') return;
    const player = getWatchPlayer();
    const nativeContainer = document.querySelector('#movie_player .ytp-caption-window-container');
    const host = player || nativeContainer;
    if (!host) return;

    captureNativeCaptionStyle();
    const displayMode = currentConfig.subtitleDisplayMode || 'replace';

    // Ẩn cửa sổ phụ đề gốc của YouTube bằng class trên #movie_player & container,
    // còn khung phụ đề dịch đặt trong #ytc-subtitle-overlay ngang hàng trong #movie_player
    // để YouTube KHÔNG BAO GIỜ xóa mất khi re-render caption!
    if (player) player.classList.add('ytc-sub-override-native');
    if (nativeContainer) nativeContainer.classList.add('ytc-sub-override-native');

    let overlay = host.querySelector?.('.ytc-sub-overlay');
    if (!transText && !origText) {
        if (overlay) overlay.style.display = 'none';
        return;
    }

    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'ytp-caption-window-container ytc-sub-overlay';
        host.appendChild(overlay);
    }
    overlay.style.display = '';

    let customWin = overlay.querySelector?.('.ytc-sub-window');
    if (!customWin) {
        customWin = document.createElement('div');
        customWin.className = 'caption-window ytp-caption-window-bottom ytc-sub-window';
        customWin.setAttribute('dir', 'ltr');
        overlay.appendChild(customWin);
    }

    // KHÔNG bao giờ copy inline width/left của .caption-window gốc YouTube (gây ép thành gạch dọc 1px!)
    customWin.style.display = '';

    let captionsText = customWin.querySelector?.('.captions-text');
    if (!captionsText) {
        captionsText = document.createElement('span');
        captionsText.className = 'captions-text';
        captionsText.style.overflowWrap = 'normal';
        captionsText.style.display = 'block';
        customWin.appendChild(captionsText);
    }

    const segStyle = getFallbackSegmentStyle();
    captionsText.replaceChildren();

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

    if (displayMode === 'dual' && origText && transText && origText !== transText) {
        captionsText.appendChild(makeLine(origText, 'ytc-sub-orig-line'));
        captionsText.appendChild(makeLine(transText, 'ytc-sub-trans-line'));
    } else {
        captionsText.appendChild(makeLine(transText || origText, 'ytc-sub-trans-line'));
    }
}

// --------------------------------------------------------------------------
// LỒNG TIẾNG PHỤ ĐỀ (GOOGLE TTS + WEB SPEECH API LỌC CHẶT NGÔN NGỮ + DUCKING)
// --------------------------------------------------------------------------
export function splitTtsChunks(text, maxLen = 175) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    if (clean.length <= maxLen) return [clean];

    const chunks = [];
    let rest = clean;
    while (rest.length > maxLen) {
        let cut = -1;
        for (const sep of ['. ', '? ', '! ', '; ', ', ', ' ']) {
            const idx = rest.lastIndexOf(sep, maxLen);
            if (idx > Math.floor(maxLen * 0.45)) {
                cut = idx + sep.length;
                break;
            }
        }
        if (cut <= 0) cut = maxLen;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
    }
    if (rest) chunks.push(rest);
    return chunks.filter(Boolean);
}

export function getAvailableTtsVoices(targetLang) {
    if (typeof window === 'undefined' || !window.speechSynthesis) return [];
    const voices = window.speechSynthesis.getVoices() || [];
    if (!targetLang) return voices;
    const norm = normalizeLangCode(targetLang).toLowerCase();
    return voices.filter(v => {
        const vLang = (v.lang || '').toLowerCase().replace('_', '-');
        if (norm === 'zh-cn') return vLang.startsWith('zh-cn') || vLang.startsWith('zh-hans') || vLang === 'zh';
        if (norm === 'zh-tw') return vLang.startsWith('zh-tw') || vLang.startsWith('zh-hant') || vLang.startsWith('zh-hk');
        return vLang === norm || vLang.startsWith(`${norm}-`);
    });
}

/**
 * Trả về danh sách giọng đọc ĐÚNG NGÔN NGỮ ĐANG CHỌN (tuyệt đối không trộn ngoại ngữ khác):
 * - Giọng TikTok TTS miễn phí (có cả Nữ & Nam cho Tiếng Việt, Anh, Nhật, Hàn...) chạy trực tiếp trên mọi trình duyệt
 * - Cộng thêm giọng trình duyệt/OS (vd Microsoft HoaiMy / NamMinh trên Edge) khớp đúng ngôn ngữ
 */
export function getVoicesForLanguage(targetLang) {
    const norm = normalizeLangCode(targetLang) || 'vi';
    const list = [];

    // 1. Nếu người dùng đã cấu hình AI API (OpenAI / Gemini / Custom) -> ưu tiên đưa dàn giọng AI lên đầu
    if (isAiConfigured(currentConfig)) {
        const aiVoices = AI_PROVIDER_VOICES[currentConfig.aiProvider] || [];
        for (const v of aiVoices) {
            list.push({ ...v, lang: norm });
        }
    }

    // 2. Giọng miễn phí chuẩn bản ngữ (Google Tiếng Việt / TikTok cho Anh, Nhật, Hàn...)
    const builtins = BUILTIN_TTS_VOICES[norm] || [];
    for (const b of builtins) {
        list.push({ ...b });
    }

    // 3. Giọng trình duyệt/OS (vd Microsoft HoaiMy / NamMinh trên Edge) khớp đúng ngôn ngữ
    const nativeVoices = getAvailableTtsVoices(norm);
    const sortedNative = [...nativeVoices].sort((a, b) => {
        const aNat = /natural|online|hoaimy|namminh/i.test(a.name) ? 0 : 1;
        const bNat = /natural|online|hoaimy|namminh/i.test(b.name) ? 0 : 1;
        return aNat - bNat;
    });

    for (const v of sortedNative) {
        let prettyName = v.name;
        if (/hoaimy/i.test(v.name) && !/\(nữ\)/i.test(v.name)) prettyName = 'Microsoft Hoài My (Nữ)';
        else if (/namminh/i.test(v.name) && !/\(nam\)/i.test(v.name)) prettyName = 'Microsoft Nam Minh (Nam)';
        else if (/microsoft an\b/i.test(v.name) && !/\(nam\)/i.test(v.name)) prettyName = 'Microsoft An (Nam)';
        list.push({
            id: v.voiceURI || v.name,
            name: prettyName,
            lang: v.lang,
            engine: 'speech',
            voiceObj: v
        });
    }

    return list;
}

function selectVoiceEntry(targetLang) {
    const list = getVoicesForLanguage(targetLang);
    if (list.length === 0) return null;

    if (currentConfig.subtitleTtsVoice) {
        const exact = list.find(v => v.id === currentConfig.subtitleTtsVoice || v.name === currentConfig.subtitleTtsVoice);
        if (exact) return exact;
    }

    // Mặc định tự động: ưu tiên 1 giọng DUY NHẤT ổn định 100% & không trễ (AI nếu có Key -> Edge OS Natural -> Google bản ngữ)
    const aiVoice = list.find(v => v.engine === 'ai');
    if (aiVoice) return aiVoice;
    const naturalNative = list.find(v => v.engine === 'speech' && /natural|online|hoaimy|namminh/i.test(v.voiceObj?.name || v.name));
    if (naturalNative) return naturalNative;
    const googleVoice = list.find(v => v.engine === 'google');
    return googleVoice || list[0];
}

const EDGE_TTS_CONCURRENCY = 3;

function flushStaleEdgeQueue() {
    for (let i = edgeWaitQueue.length - 1; i >= 0; i--) {
        if (edgeWaitQueue[i].epoch !== ttsQueueEpoch) {
            const [stale] = edgeWaitQueue.splice(i, 1);
            try { stale.resolve(null); } catch (e) {}
        }
    }
}

function drainEdgeWaitQueue() {
    flushStaleEdgeQueue();
    while (edgeActiveRequests < EDGE_TTS_CONCURRENCY && edgeWaitQueue.length > 0) {
        const nextItem = edgeWaitQueue.shift();
        if (!nextItem) continue;
        if (nextItem.epoch !== ttsQueueEpoch) {
            try { nextItem.resolve(null); } catch (e) {}
            continue;
        }
        nextItem.exec();
    }
}

function runWithEdgeSlot(taskFn, { urgent = false, epoch = ttsQueueEpoch } = {}) {
    return new Promise((resolve, reject) => {
        if (epoch !== ttsQueueEpoch) {
            resolve(null);
            return;
        }
        const exec = () => {
            if (epoch !== ttsQueueEpoch) {
                resolve(null);
                drainEdgeWaitQueue();
                return;
            }
            edgeActiveRequests++;
            Promise.resolve()
                .then(taskFn)
                .then(resolve, reject)
                .finally(() => {
                    edgeActiveRequests--;
                    drainEdgeWaitQueue();
                });
        };
        if (edgeActiveRequests < EDGE_TTS_CONCURRENCY) {
            exec();
        } else {
            const entry = { exec, resolve, epoch };
            if (urgent) {
                edgeWaitQueue.unshift(entry);
            } else {
                edgeWaitQueue.push(entry);
            }
        }
    });
}

async function fetchEdgeWorkerBlobCached(text, voiceCode, { urgent = false } = {}) {
    const cacheKey = `${voiceCode}:${text}`;
    if (edgeTtsBlobCache.has(cacheKey)) {
        return edgeTtsBlobCache.get(cacheKey);
    }
    if (edgeTtsInFlight.has(cacheKey)) {
        return edgeTtsInFlight.get(cacheKey);
    }
    const myEpoch = ttsQueueEpoch;
    const promise = runWithEdgeSlot(async () => {
        try {
            const params = new URLSearchParams({ voice: voiceCode, text });
            for (let attempt = 0; attempt < 3; attempt++) {
                if (myEpoch !== ttsQueueEpoch) return null;
                if (attempt > 0) {
                    await new Promise(r => nativeSetTimeout(r, 120 * attempt));
                    if (myEpoch !== ttsQueueEpoch) return null;
                }
                try {
                    const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
                        ? AbortSignal.timeout(4500)
                        : undefined;
                    const res = await fetch(`${EDGE_TTS_WORKER_URL}/tts?${params.toString()}`, signal ? { signal } : undefined);
                    if (!res.ok) continue;
                    const blob = await res.blob();
                    if (blob && blob.size > 0) {
                        if (edgeTtsBlobCache.size > 240) {
                            const first = edgeTtsBlobCache.keys().next().value;
                            edgeTtsBlobCache.delete(first);
                        }
                        edgeTtsBlobCache.set(cacheKey, blob);
                        return blob;
                    }
                } catch (e) {}
            }
            return null;
        } finally {
            edgeTtsInFlight.delete(cacheKey);
        }
    }, { urgent, epoch: myEpoch });
    edgeTtsInFlight.set(cacheKey, promise);
    return promise;
}

function buildGoogleTtsUrl(text, langCode) {
    const tl = normalizeLangCode(langCode) || 'vi';
    const params = new URLSearchParams({
        ie: 'UTF-8',
        client: 'gtx',
        tl,
        q: text
    });
    return `${GOOGLE_TTS_URL}?${params.toString()}`;
}

function getNoReferrerTtsDoc() {
    if (typeof document === 'undefined') return null;
    try {
        if (!noRefTtsIframe || !noRefTtsIframe.isConnected) {
            const iframe = document.createElement('iframe');
            iframe.id = 'ytc-tts-noref-frame';
            iframe.setAttribute('aria-hidden', 'true');
            iframe.tabIndex = -1;
            iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none;left:-9999px;top:-9999px;';
            (document.body || document.documentElement).appendChild(iframe);
            noRefTtsIframe = iframe;
        }
        const doc = noRefTtsIframe.contentDocument;
        if (doc && doc.head && !doc.head.querySelector('meta[name="referrer"]')) {
            const meta = doc.createElement('meta');
            meta.name = 'referrer';
            meta.content = 'no-referrer';
            doc.head.appendChild(meta);
        }
        return doc || null;
    } catch (e) {
        return null;
    }
}

function createNoReferrerAudioElement(url) {
    const doc = getNoReferrerTtsDoc();
    if (doc) {
        try {
            const audio = doc.createElement('audio');
            audio.preload = 'auto';
            audio.src = url;
            if (doc.body && !audio.isConnected) {
                doc.body.appendChild(audio);
            }
            try { audio.load(); } catch (e) {}
            return audio;
        } catch (e) {}
    }
    if (typeof Audio !== 'undefined') {
        const audio = new Audio(url);
        audio.preload = 'auto';
        return audio;
    }
    return null;
}

function getOrPreloadGoogleAudio(text, langCode) {
    const tl = normalizeLangCode(langCode) || 'vi';
    const key = `${tl}:${text}`;
    const existing = googlePreloadedAudioCache.get(key);
    if (existing) {
        return existing;
    }
    const audio = createNoReferrerAudioElement(buildGoogleTtsUrl(text, tl));
    if (audio) {
        if (googlePreloadedAudioCache.size >= 100) {
            const firstKey = googlePreloadedAudioCache.keys().next().value;
            const old = googlePreloadedAudioCache.get(firstKey);
            googlePreloadedAudioCache.delete(firstKey);
            if (old && old !== activeTtsAudio) {
                try { old.pause(); old.src = ''; old.remove?.(); } catch (e) {}
            }
        }
        googlePreloadedAudioCache.set(key, audio);
    }
    return audio;
}

async function fetchSoundOfTextUrl(text, langCode) {
    const norm = normalizeLangCode(langCode) || 'vi';
    const voice = SOUNDOFTEXT_VOICE_MAP[norm] || 'vi-VN';
    const cacheKey = `${voice}:${text}`;
    if (soundOfTextUrlCache.has(cacheKey)) {
        return soundOfTextUrlCache.get(cacheKey);
    }
    const postRes = await fetch(SOUNDOFTEXT_API_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ engine: 'Google', data: { text, voice } })
    });
    if (!postRes.ok) return '';
    const postJson = await postRes.json();
    const id = postJson?.success && postJson?.id ? postJson.id : '';
    if (!id) return '';

    for (let attempt = 0; attempt < 5; attempt++) {
        if (attempt > 0) {
            await new Promise(r => nativeSetTimeout(r, 220));
        }
        const getRes = await fetch(`${SOUNDOFTEXT_API_URL}/${id}`);
        if (!getRes.ok) continue;
        const getJson = await getRes.json();
        if (getJson?.status === 'Done' && getJson?.location) {
            if (soundOfTextUrlCache.size > 120) {
                const first = soundOfTextUrlCache.keys().next().value;
                soundOfTextUrlCache.delete(first);
            }
            soundOfTextUrlCache.set(cacheKey, getJson.location);
            return getJson.location;
        }
        if (getJson?.status === 'Error') return '';
    }
    return '';
}

async function fetchAiTtsBlobCached(text, voice, provider) {
    const cacheKey = `${provider}:${voice}:${text}`;
    if (aiTtsBlobCache.has(cacheKey)) {
        return aiTtsBlobCache.get(cacheKey);
    }
    const blob = await fetchAiTtsBlob({ text, voice, provider, config: currentConfig });
    if (blob) {
        if (aiTtsBlobCache.size > 80) {
            const first = aiTtsBlobCache.keys().next().value;
            aiTtsBlobCache.delete(first);
        }
        aiTtsBlobCache.set(cacheKey, blob);
    }
    return blob;
}

const TTS_PREFETCH_BATCH_SIZE = 30;
const TTS_PREFETCH_REFILL_THRESHOLD = 20; // Nạp lô 30 câu một lúc; còn <= 20 câu (tức vào câu ~10 của lô) là gọi nạp sẵn ngay lô 30 câu tiếp theo

export function computeRollingPrefetchRange(fromIdx, totalCues, batchEndIdx, batchSize = TTS_PREFETCH_BATCH_SIZE, refillThreshold = TTS_PREFETCH_REFILL_THRESHOLD) {
    if (!Number.isFinite(fromIdx) || fromIdx < 0 || !Number.isFinite(totalCues) || totalCues <= 0 || fromIdx >= totalCues) {
        return null;
    }
    // Chưa nạp hoặc người dùng vừa tua nhảy ra ngoài cửa sổ hiện tại -> nạp ngay lô 30 câu từ vị trí hiện tại
    if (batchEndIdx < 0 || fromIdx >= batchEndIdx || fromIdx < batchEndIdx - batchSize) {
        const end = Math.min(totalCues - 1, fromIdx + batchSize - 1);
        return { start: fromIdx, end, nextBatchEnd: end + 1 };
    }
    // Đã bắt đầu lồng tiếng sang lô mới (còn <= 20 câu trong lô 30) -> nạp cuốn chiếu ngay lô 30 câu kế tiếp
    if (batchEndIdx < totalCues && (batchEndIdx - fromIdx) <= refillThreshold) {
        const start = batchEndIdx;
        const end = Math.min(totalCues - 1, start + batchSize - 1);
        return { start, end, nextBatchEnd: end + 1 };
    }
    return null;
}

function preloadCueIntoEngine(cueText, chosen, targetLang) {
    const cleaned = cleanTextForTts(cueText);
    if (!cleaned) return;
    const chunks = splitTtsChunks(cleaned, chosen.engine === 'google' ? 170 : 220);
    for (const chunk of chunks) {
        if (chosen.engine === 'google') {
            getOrPreloadGoogleAudio(chunk, chosen.voice || targetLang);
        } else if (chosen.engine === 'edge') {
            fetchEdgeWorkerBlobCached(chunk, chosen.voice).catch(() => {});
        } else if (chosen.engine === 'ai') {
            fetchAiTtsBlobCached(chunk, chosen.voice, chosen.provider).catch(() => {});
        }
    }
}

function prefetchUpcomingTtsCues(cues, fromIdx, targetLang) {
    if (!currentConfig.subtitleTts || !Array.isArray(cues) || cues.length === 0) return;
    const chosen = selectVoiceEntry(targetLang);
    if (!chosen || chosen.engine === 'speech') return;

    const ctxKey = `${activeVideoId || ''}:${targetLang}:${chosen.id}`;
    if (ctxKey !== ttsPrefetchContextKey) {
        ttsPrefetchContextKey = ctxKey;
        ttsPrefetchBatchEnd = -1;
    }

    const range = computeRollingPrefetchRange(fromIdx, cues.length, ttsPrefetchBatchEnd);
    if (!range) return;
    ttsPrefetchBatchEnd = range.nextBatchEnd;

    for (let idx = range.start; idx <= range.end; idx++) {
        const cue = cues[idx];
        if (cue?.transText) {
            preloadCueIntoEngine(cue.transText, chosen, targetLang);
        }
    }
}

function cleanTextForTts(text) {
    return String(text || '')
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\([^)]*\)/g, ' ')
        .replace(/♪+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function base64ToAudioBlobUrl(b64) {
    if (typeof atob !== 'function' || typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        return `data:audio/mpeg;base64,${b64}`;
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'audio/mpeg' });
    return URL.createObjectURL(blob);
}

function releaseActiveTtsAudio() {
    if (activeTtsAudio) {
        try {
            activeTtsAudio.onplay = null;
            activeTtsAudio.onloadedmetadata = null;
            activeTtsAudio.onended = null;
            activeTtsAudio.onerror = null;
            activeTtsAudio.pause();
            if (activeTtsIsPooledAudio) {
                activeTtsAudio.currentTime = 0;
            } else {
                activeTtsAudio.src = '';
            }
        } catch (e) {}
        activeTtsAudio = null;
    }
    activeTtsIsPooledAudio = false;
    if (activeTtsBlobUrl && activeTtsBlobUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(activeTtsBlobUrl); } catch (e) {}
    }
    activeTtsBlobUrl = '';
    activeTtsJobMeta = null;
}

function getEffectiveDubVolume() {
    const video = getWatchVideo();
    if (video && video.muted) return 0;
    if (savedPlayerVolume !== null) return Math.max(0, Math.min(1, savedPlayerVolume / 100));
    if (savedVideoVolume !== null) return Math.max(0, Math.min(1, savedVideoVolume));
    const player = getWatchPlayer();
    if (player && typeof player.getVolume === 'function') {
        try { return Math.max(0, Math.min(1, player.getVolume() / 100)); } catch (e) {}
    }
    return video ? Math.max(0, Math.min(1, video.volume ?? 1)) : 1;
}

export function syncActiveTtsPlaybackRate() {
    if (!currentConfig.subtitleTts || !activeTtsAudio || !activeTtsJobMeta) return;
    const video = getWatchVideo();
    const vRate = video?.playbackRate || 1;
    const rawDuration = Number.isFinite(activeTtsAudio.duration) && activeTtsAudio.duration > 0 ? activeTtsAudio.duration : 0;
    const playedSec = Number.isFinite(activeTtsAudio.currentTime) && activeTtsAudio.currentTime > 0 ? activeTtsAudio.currentTime : 0;
    const actualSec = rawDuration > 0 ? Math.max(0.25, rawDuration - playedSec) : 0;
    const curNowMs = video ? Math.floor((video.currentTime || 0) * 1000) : 0;
    const liveWindowMs = (activeTtsJobMeta.nextCueStartMs && curNowMs > 0)
        ? Math.max(350, activeTtsJobMeta.nextCueStartMs - curNowMs)
        : activeTtsJobMeta.availableWindowMs;
    const nextRate = computeTimelineAdaptiveRate({
        text: activeTtsJobMeta.text,
        cueDurationMs: activeTtsJobMeta.cueDurationMs,
        availableWindowMs: liveWindowMs,
        nextCueDurationMs: activeTtsJobMeta.nextCueDurationMs || 0,
        actualAudioSec: actualSec,
        videoPlaybackRate: vRate,
        baseRate: currentConfig.subtitleTtsRate
    });
    try { activeTtsAudio.playbackRate = nextRate; } catch (e) {}
}

function onVideoRateChange() {
    syncActiveTtsPlaybackRate();
}

function onVideoVolumeChange() {
    if (!currentConfig.subtitleTts || !isDucked || isApplyingDucking) return;
    const video = getWatchVideo();
    const player = getWatchPlayer();
    if (!video) return;

    if (video.muted) {
        if (activeTtsAudio) {
            try { activeTtsAudio.volume = 0; } catch (e) {}
        }
        return;
    }

    let curPlayerVol = Math.round((video.volume ?? 1) * 100);
    if (player && typeof player.getVolume === 'function') {
        try { curPlayerVol = Math.round(player.getVolume()); } catch (e) {}
    }

    // Chỉ coi là người dùng tự kéo thanh âm lượng khi giá trị khác mức duck ta vừa đặt
    const diffFromDuck = lastAppliedDuckPlayerVol !== null
        ? Math.abs(curPlayerVol - lastAppliedDuckPlayerVol)
        : 100;
    if (diffFromDuck < 2) return;

    savedPlayerVolume = Math.max(0, Math.min(100, curPlayerVol));
    savedVideoVolume = savedPlayerVolume / 100;
    if (activeTtsAudio) {
        try { activeTtsAudio.volume = getEffectiveDubVolume(); } catch (e) {}
    }
    applyAudioDucking(true);
}

function onVideoSeeked() {
    if (!currentConfig.subtitleTts) return;
    // Khi người dùng tua video: ngắt ngay câu cũ, nạp & đọc khớp ngay mốc thời gian mới
    ttsPlaybackGen++;
    isTtsSpeaking = false;
    pendingTtsJob = null;
    activeTtsCueEndMs = 0;
    activeTtsMaxEndMs = 0;
    releaseActiveTtsAudio();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    lastSpokenCueKey = '';
    lastRenderedCueIdx = -1;
    if (activeTranslatedCues?.length) {
        onSubtitlePlaybackTick();
    }
}

function bindVideoSyncListeners() {
    const video = getWatchVideo();
    if (!video || boundSyncVideo === video) return;
    unbindVideoSyncListeners();
    boundSyncVideo = video;
    video.addEventListener('ratechange', onVideoRateChange);
    video.addEventListener('volumechange', onVideoVolumeChange);
    video.addEventListener('seeked', onVideoSeeked);
}

function unbindVideoSyncListeners() {
    if (boundSyncVideo) {
        try {
            boundSyncVideo.removeEventListener('ratechange', onVideoRateChange);
            boundSyncVideo.removeEventListener('volumechange', onVideoVolumeChange);
            boundSyncVideo.removeEventListener('seeked', onVideoSeeked);
        } catch (e) {}
        boundSyncVideo = null;
    }
}

export function applyAudioDucking(enable) {
    const player = getWatchPlayer();
    const video = getWatchVideo();
    if (!player && !video) return;

    const duckPercent = typeof currentConfig.subtitleTtsDuckVolume === 'number'
        ? Math.max(0, Math.min(100, currentConfig.subtitleTtsDuckVolume))
        : 50;

    if (enable) {
        if (!isDucked) {
            if (player && typeof player.getVolume === 'function') {
                try { savedPlayerVolume = player.getVolume(); } catch (e) {}
            }
            if (video) {
                savedVideoVolume = video.volume;
            }
            isDucked = true;
        }
        bindVideoSyncListeners();
        const basePlayerVol = savedPlayerVolume !== null ? savedPlayerVolume : 100;
        const baseVideoVol = savedVideoVolume !== null ? savedVideoVolume : 1;
        const rawTargetPlayerVol = Math.round(basePlayerVol * (duckPercent / 100));
        const rawTargetVideoVol = Math.max(0, Math.min(1, baseVideoVol * (duckPercent / 100)));
        const targetPlayerVol = liveSpeechState.active && duckPercent === 0 ? Math.max(2, rawTargetPlayerVol) : rawTargetPlayerVol;
        const targetVideoVol = liveSpeechState.active ? Math.max(0.02, rawTargetVideoVol) : rawTargetVideoVol;

        isApplyingDucking = true;
        lastAppliedDuckPlayerVol = targetPlayerVol;
        lastAppliedDuckVideoVol = targetVideoVol;
        try {
            if (player && typeof player.setVolume === 'function') {
                try { player.setVolume(targetPlayerVol); } catch (e) {}
            }
            if (video) {
                try { video.volume = targetVideoVol; } catch (e) {}
            }
        } finally {
            nativeSetTimeout(() => { isApplyingDucking = false; }, 60);
        }

        if (activeTtsAudio) {
            try { activeTtsAudio.volume = getEffectiveDubVolume(); } catch (e) {}
        }
    } else if (isDucked) {
        unbindVideoSyncListeners();
        isDucked = false;
        const restorePlayer = savedPlayerVolume;
        const restoreVideo = savedVideoVolume;
        savedPlayerVolume = null;
        savedVideoVolume = null;
        lastAppliedDuckPlayerVol = null;
        lastAppliedDuckVideoVol = null;
        isApplyingDucking = true;
        try {
            if (player && restorePlayer !== null && typeof player.setVolume === 'function') {
                try { player.setVolume(restorePlayer); } catch (e) {}
            }
            if (video && restoreVideo !== null) {
                try { video.volume = restoreVideo; } catch (e) {}
            }
        } finally {
            nativeSetTimeout(() => { isApplyingDucking = false; }, 60);
        }
    }
}

export function stopTtsPlayback() {
    ttsPlaybackGen++;
    ttsQueueEpoch++;
    isTtsSpeaking = false;
    pendingTtsJob = null;
    activeTtsCueEndMs = 0;
    activeTtsMaxEndMs = 0;
    ttsPrefetchBatchEnd = -1;
    ttsPrefetchContextKey = '';
    if (speechWatchdogTimer) {
        nativeClearTimeout(speechWatchdogTimer);
        speechWatchdogTimer = null;
    }
    flushStaleEdgeQueue();
    releaseActiveTtsAudio();
    unbindVideoSyncListeners();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    applyAudioDucking(false);
    lastSpokenCueKey = '';
}

/**
 * Tốc độ đọc thích ứng theo nhịp phụ đề video + hệ số cài đặt của người dùng:
 * - Nếu sub chạy chậm / khoảng trống rộng: giữ tốc độ bình thường (1.0x * YouTube rate), không kéo dài thêm.
 * - Nếu sub chạy nhanh liên tục / timeline ngắn: tự động tăng tốc để đọc xong trước tối đa +0.5 câu tiếp theo.
 * - Mức Tốc độ đọc trong Settings (0.85x, 1.0x, 1.25x, 1.5x) nhân trực tiếp trên tốc độ tự động đó.
 */
export function computeTimelineAdaptiveRate({
    text = '',
    cueDurationMs = 2500,
    availableWindowMs = 0,
    nextCueDurationMs = 0,
    actualAudioSec = 0,
    videoPlaybackRate = 1,
    baseRate = null
} = {}) {
    const vRate = Math.max(0.5, Math.min(2.5, Number(videoPlaybackRate) || 1));
    const configuredMul = baseRate !== null && baseRate !== undefined
        ? Number(baseRate)
        : Number(currentConfig?.subtitleTtsRate);
    const userMul = Math.max(0.75, Math.min(2.0, Number.isFinite(configuredMul) && configuredMul > 0 ? configuredMul : 1));

    const naturalAutoRate = Math.max(1.0, vRate);

    const baseSpanMs = Math.max(450, Number(availableWindowMs) || Number(cueDurationMs) || 2500);
    const nextDurMs = Number(nextCueDurationMs) > 0 ? Number(nextCueDurationMs) : 0;
    const maxDeadlineMs = baseSpanMs + Math.round(nextDurMs * 0.5);

    const wallBaseSec = Math.max(0.35, (baseSpanMs / 1000) / vRate);
    const wallDeadlineSec = Math.max(0.4, (maxDeadlineMs / 1000) / vRate);

    let speechSec = Number(actualAudioSec) || 0;
    if (!Number.isFinite(speechSec) || speechSec <= 0) {
        const words = String(text || '').split(/\s+/).filter(Boolean).length;
        speechSec = Math.max(0.65, words / 2.4);
    }

    let autoRate = naturalAutoRate;
    if (speechSec / naturalAutoRate > wallBaseSec * 0.96) {
        const rateForBase = speechSec / (wallBaseSec * 0.95);
        const rateForHalfNext = speechSec / (wallDeadlineSec * 0.95);
        const targetAuto = rateForBase <= 1.75
            ? rateForBase
            : Math.max(rateForHalfNext, Math.min(rateForBase, 2.2));
        autoRate = Math.max(naturalAutoRate, Math.min(2.8, targetAuto));
    }

    const finalRate = autoRate * userMul;
    return Number(Math.max(0.7, Math.min(3.5, finalRate)).toFixed(2));
}

function getAvailableWindowMs(cues, idx, nowMs = null) {
    const cue = cues?.[idx];
    if (!cue) return 3000;
    const nextCue = cues[idx + 1];
    const targetEndMs = (nextCue && typeof nextCue.startMs === 'number' && nextCue.startMs > cue.startMs)
        ? Math.max(cue.endMs || 0, nextCue.startMs)
        : (cue.endMs || 0) + 1200;
    const baseMs = (typeof nowMs === 'number' && nowMs > cue.startMs) ? nowMs : cue.startMs;
    return Math.max(400, targetEndMs - baseMs);
}

function getCueHardDeadlineMs(cues, idx) {
    const cue = cues?.[idx];
    if (!cue) return 0;
    const nextCue = cues[idx + 1];
    if (nextCue && typeof nextCue.startMs === 'number') {
        const nextDur = Math.max(400, (nextCue.endMs || 0) - nextCue.startMs);
        const anchorMs = Math.max(cue.endMs || 0, nextCue.startMs);
        return anchorMs + Math.round(nextDur * 0.5);
    }
    const cueDur = Math.max(600, (cue.endMs || 0) - (cue.startMs || 0));
    return (cue.endMs || 0) + Math.round(cueDur * 0.5);
}

function finishCurrentTtsJob(myGen) {
    if (myGen !== ttsPlaybackGen) return;
    if (speechWatchdogTimer) {
        nativeClearTimeout(speechWatchdogTimer);
        speechWatchdogTimer = null;
    }
    isTtsSpeaking = false;
    activeTtsCueEndMs = 0;
    activeTtsMaxEndMs = 0;
    releaseActiveTtsAudio();
    if (pendingTtsJob && currentConfig.subtitleTts) {
        const nextJob = pendingTtsJob;
        pendingTtsJob = null;
        const video = getWatchVideo();
        const nowMs = video ? Math.floor((video.currentTime || 0) * 1000) : 0;
        // Nếu câu chờ đã quá hạn > 0.5 câu kế tiếp -> bỏ qua câu cũ và đọc thẳng câu hiện tại trên video
        if (nextJob.maxAllowedEndMs > 0 && nowMs > nextJob.maxAllowedEndMs) {
            onSubtitlePlaybackTick();
            return;
        }
        runTtsJob(nextJob);
    }
}

function speakWithBrowserSpeech(text, targetLang, cueDurationMs, availableWindowMs, voiceObj, myGen) {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
        finishCurrentTtsJob(myGen);
        return;
    }
    try {
        window.speechSynthesis.cancel();
        const video = getWatchVideo();
        const utter = new SpeechSynthesisUtterance(text);
        if (voiceObj) {
            utter.voice = voiceObj;
            utter.lang = voiceObj.lang;
        } else {
            utter.lang = normalizeLangCode(targetLang) || 'vi';
        }
        utter.volume = getEffectiveDubVolume();
        utter.rate = Math.min(2.5, computeTimelineAdaptiveRate({
            text,
            cueDurationMs,
            availableWindowMs,
            nextCueDurationMs: Number(utter._nextCueDurMs) || 0,
            videoPlaybackRate: video?.playbackRate || 1
        }));
        utter.onend = () => finishCurrentTtsJob(myGen);
        utter.onerror = () => finishCurrentTtsJob(myGen);
        if (speechWatchdogTimer) nativeClearTimeout(speechWatchdogTimer);
        const maxWaitMs = Math.max(4500, Math.min(18000, Math.round((text.length * 140) / Math.max(0.8, utter.rate))));
        speechWatchdogTimer = nativeSetTimeout(() => finishCurrentTtsJob(myGen), maxWaitMs);
        window.speechSynthesis.speak(utter);
    } catch (e) {
        finishCurrentTtsJob(myGen);
    }
}

async function runTtsJob(job) {
    if (!currentConfig.subtitleTts || !job?.text) return;
    const video = getWatchVideo();
    if (video && video.paused) return;

    const cleaned = cleanTextForTts(job.text);
    if (!cleaned) return;

    const chosen = selectVoiceEntry(job.targetLang);
    if (!chosen) return;

    const myGen = ++ttsPlaybackGen;
    isTtsSpeaking = true;
    activeTtsCueEndMs = job.cueEndMs || 0;
    activeTtsMaxEndMs = job.maxAllowedEndMs || 0;
    applyAudioDucking(true);

    const cueDur = job.durationMs || 2500;
    const nextCueDur = job.nextCueDurationMs || 0;
    const liveNowMs = video ? Math.floor((video.currentTime || 0) * 1000) : 0;
    const availWindow = (job.nextCueStartMs && liveNowMs > 0)
        ? Math.max(350, job.nextCueStartMs - liveNowMs)
        : (job.availableWindowMs || cueDur);

    if (chosen.engine === 'speech') {
        speakWithBrowserSpeech(cleaned, job.targetLang, cueDur, availWindow, chosen.voiceObj, myGen);
        return;
    }

    if (typeof Audio === 'undefined') {
        speakWithBrowserSpeech(cleaned, job.targetLang, cueDur, availWindow, null, myGen);
        return;
    }

    const chunks = splitTtsChunks(cleaned, chosen.engine === 'google' ? 170 : 190);
    const totalLen = Math.max(1, cleaned.length);

    const attachAudioAndPlay = async (audio, chunkText, chunkWindowMs, onNext, onFail, isPooled = false) => {
        activeTtsAudio = audio;
        activeTtsIsPooledAudio = isPooled;
        const chunkNextDur = chunks.length === 1 ? nextCueDur : Math.round(nextCueDur * (chunkText.length / totalLen));
        activeTtsJobMeta = {
            text: chunkText,
            cueDurationMs: cueDur,
            availableWindowMs: chunkWindowMs,
            nextCueStartMs: chunks.length === 1 ? job.nextCueStartMs : 0,
            nextCueDurationMs: chunkNextDur
        };
        audio.volume = getEffectiveDubVolume();
        const applyRate = () => {
            const v = getWatchVideo();
            const rawDuration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
            const playedSec = Number.isFinite(audio.currentTime) && audio.currentTime > 0 ? audio.currentTime : 0;
            const actualSec = rawDuration > 0 ? Math.max(0.25, rawDuration - playedSec) : 0;
            const curNowMs = v ? Math.floor((v.currentTime || 0) * 1000) : 0;
            const liveWindowMs = (job.nextCueStartMs && curNowMs > 0 && chunks.length === 1)
                ? Math.max(350, job.nextCueStartMs - curNowMs)
                : chunkWindowMs;
            const r = computeTimelineAdaptiveRate({
                text: chunkText,
                cueDurationMs: cueDur,
                availableWindowMs: liveWindowMs,
                nextCueDurationMs: chunkNextDur,
                actualAudioSec: actualSec,
                videoPlaybackRate: v?.playbackRate || 1
            });
            try { audio.playbackRate = r; } catch (e) {}
        };
        applyRate();
        audio.onloadedmetadata = applyRate;
        audio.onended = onNext;
        audio.onerror = onFail;
        await audio.play();
    };

    const playChunk = async (idx) => {
        if (myGen !== ttsPlaybackGen || !currentConfig.subtitleTts) return;
        const v = getWatchVideo();
        if (v && v.paused) {
            isTtsSpeaking = false;
            releaseActiveTtsAudio();
            return;
        }
        if (idx >= chunks.length) {
            finishCurrentTtsJob(myGen);
            return;
        }

        const chunkText = chunks[idx];
        const chunkWindowMs = Math.max(900, Math.round(availWindow * (chunkText.length / totalLen)));

        try {
            const playGoogleFallbackChunk = async () => {
                releaseActiveTtsAudio();
                const gAudio = getOrPreloadGoogleAudio(chunkText, job.targetLang);
                if (!gAudio) {
                    speakWithBrowserSpeech(chunks.slice(idx).join(' '), job.targetLang, cueDur, availWindow, null, myGen);
                    return;
                }
                try { gAudio.currentTime = 0; } catch (e) {}
                let retriedSoundOfText = false;
                const handleGoogleFail = async () => {
                    if (myGen !== ttsPlaybackGen || !currentConfig.subtitleTts) return;
                    if (!retriedSoundOfText) {
                        retriedSoundOfText = true;
                        try {
                            const sotUrl = await fetchSoundOfTextUrl(chunkText, job.targetLang);
                            if (myGen !== ttsPlaybackGen || !currentConfig.subtitleTts) return;
                            if (sotUrl) {
                                releaseActiveTtsAudio();
                                const fallbackAudio = new Audio(sotUrl);
                                await attachAudioAndPlay(
                                    fallbackAudio,
                                    chunkText,
                                    chunkWindowMs,
                                    () => playChunk(idx + 1),
                                    () => playChunk(idx + 1),
                                    false
                                );
                                return;
                            }
                        } catch (e) {}
                    }
                    playChunk(idx + 1);
                };
                await attachAudioAndPlay(gAudio, chunkText, chunkWindowMs, () => playChunk(idx + 1), handleGoogleFail, true);
            };

            if (chosen.engine === 'ai') {
                const blob = await fetchAiTtsBlobCached(chunkText, chosen.voice, chosen.provider).catch(() => null);
                if (myGen !== ttsPlaybackGen || !currentConfig.subtitleTts) return;
                if (!blob || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
                    // AI TTS lỗi / hết quota -> tự rơi về giọng Google Tiếng Việt miễn phí để không bao giờ mất tiếng
                    await playGoogleFallbackChunk();
                    return;
                }
                releaseActiveTtsAudio();
                const blobUrl = URL.createObjectURL(blob);
                activeTtsBlobUrl = blobUrl;
                const audio = new Audio(blobUrl);
                await attachAudioAndPlay(audio, chunkText, chunkWindowMs, () => playChunk(idx + 1), playGoogleFallbackChunk);
                return;
            }

            if (chosen.engine === 'google') {
                await playGoogleFallbackChunk();
                return;
            }

            // Engine Cloudflare Worker Edge Neural TTS (ưu tiên hàng đầu cho câu đang phát ngay)
            const edgeBlob = await fetchEdgeWorkerBlobCached(chunkText, chosen.voice, { urgent: true }).catch(() => null);
            if (myGen !== ttsPlaybackGen || !currentConfig.subtitleTts) return;
            if (!edgeBlob || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
                await playGoogleFallbackChunk();
                return;
            }
            releaseActiveTtsAudio();
            const blobUrl = URL.createObjectURL(edgeBlob);
            activeTtsBlobUrl = blobUrl;
            const audio = new Audio(blobUrl);
            await attachAudioAndPlay(audio, chunkText, chunkWindowMs, () => playChunk(idx + 1), playGoogleFallbackChunk);
        } catch (e) {
            if (myGen === ttsPlaybackGen) {
                speakWithBrowserSpeech(chunks.slice(idx).join(' '), job.targetLang, cueDur, availWindow, null, myGen);
            }
        }
    };

    playChunk(0);
}

function speakCueText(text, targetLang, durationMs = 3000, availableWindowMs = 0, meta = null) {
    if (!currentConfig.subtitleTts || !text) return;
    const video = getWatchVideo();
    if (video && video.paused) return;

    const job = {
        text,
        targetLang,
        durationMs,
        availableWindowMs: availableWindowMs || durationMs,
        cueEndMs: meta?.cueEndMs || 0,
        nextCueStartMs: meta?.nextCueStartMs || 0,
        nextCueDurationMs: meta?.nextCueDurationMs || 0,
        maxAllowedEndMs: meta?.maxAllowedEndMs || 0
    };

    if (isTtsSpeaking) {
        const nowMs = video ? Math.floor((video.currentTime || 0) * 1000) : 0;
        const isPlayingAudio = Boolean(activeTtsAudio && !activeTtsAudio.paused && activeTtsAudio.readyState >= 2);
        // Nếu đã quá ngưỡng tối đa (câu đang đọc + 0.5 câu sau) -> ngắt ngay để bắt kịp câu hiện tại
        const deadlineMs = activeTtsMaxEndMs > 0
            ? activeTtsMaxEndMs
            : (activeTtsCueEndMs > 0 ? activeTtsCueEndMs + (isPlayingAudio ? 600 : 1800) : 0);
        if (deadlineMs > 0 && nowMs > deadlineMs) {
            pendingTtsJob = null;
            runTtsJob(job);
            return;
        }
        pendingTtsJob = job;
        return;
    }
    runTtsJob(job);
}

function detectActiveNativeCaptionLang() {
    return getActiveNativeCaptionInfo().lang || resolveDefaultTargetLang();
}

export function syncNativeCaptionTtsMode() {
    if (nativeTtsObserver) {
        nativeTtsObserver.disconnect();
        nativeTtsObserver = null;
    }
    if (nativeTtsDebounceTimer) {
        nativeClearTimeout(nativeTtsDebounceTimer);
        nativeTtsDebounceTimer = null;
    }
    lastNativeTtsText = '';

    // Nếu tắt lồng tiếng -> dừng ngay và trả lại âm lượng video gốc
    if (!currentConfig.subtitleTts) {
        stopTtsPlayback();
        return;
    }

    // Hạ âm lượng video gốc ngay khi bật lồng tiếng (luôn nhỏ hơn giọng lồng tiếng)
    applyAudioDucking(true);

    // Nếu đang có bản dịch toàn bộ -> đọc ngay câu hiện tại bằng giọng mới trước (ưu tiên) & nạp trước ngay lô 30 câu tiếp theo
    if (activeTranslatedCues?.length) {
        ttsPrefetchBatchEnd = -1;
        ttsPrefetchContextKey = '';
        lastSpokenCueKey = '';
        const video = getWatchVideo();
        const nowMs = video ? Math.max(0, Math.floor((video.currentTime || 0) * 1000)) : 0;
        let idx = findCueAtTime(activeTranslatedCues, nowMs);
        if (idx < 0) {
            idx = activeTranslatedCues.findIndex(c => c.endMs >= nowMs);
            if (idx < 0) idx = 0;
        }
        if (video && !video.paused) {
            const cue = activeTranslatedCues[idx];
            if (cue && nowMs >= cue.startMs - 250 && nowMs <= cue.endMs + 450) {
                lastSpokenCueKey = `${idx}:${cue.transText}`;
                const nextCue = activeTranslatedCues[idx + 1];
                const nextStart = nextCue?.startMs || (cue.endMs + 1200);
                const nextDur = nextCue ? Math.max(400, (nextCue.endMs || 0) - nextCue.startMs) : 0;
                speakCueText(
                    cue.transText,
                    activeTargetLang,
                    cue.endMs - cue.startMs,
                    getAvailableWindowMs(activeTranslatedCues, idx, nowMs),
                    {
                        cueEndMs: cue.endMs,
                        nextCueStartMs: nextStart,
                        nextCueDurationMs: nextDur,
                        maxAllowedEndMs: getCueHardDeadlineMs(activeTranslatedCues, idx)
                    }
                );
            }
        }
        prefetchUpcomingTtsCues(activeTranslatedCues, idx, activeTargetLang);
        return;
    }
    if (activeStatus === 'live') {
        if (lastLiveSpokenEntry?.text) {
            lastSpokenCueKey = '';
            speakCueText(lastLiveSpokenEntry.text, activeTargetLang || lastLiveSpokenEntry.targetLang, 2800);
        }
        return;
    }
    if (typeof document === 'undefined') return;

    const player = getWatchPlayer();
    if (!player) return;

    const handleNativeCaption = () => {
        if (!currentConfig.subtitleTts || activeTranslatedCues?.length || activeStatus === 'live') return;
        const container = player.querySelector?.('.ytp-caption-window-container:not(.ytc-sub-overlay)');
        if (!container) return;
        const segs = Array.from(container.querySelectorAll('.ytp-caption-segment'));
        const text = segs.map(s => (s.textContent || '').trim()).filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
        if (!text || text === lastNativeTtsText) return;

        if (nativeTtsDebounceTimer) nativeClearTimeout(nativeTtsDebounceTimer);
        nativeTtsDebounceTimer = nativeSetTimeout(() => {
            if (!currentConfig.subtitleTts || activeTranslatedCues?.length || activeStatus === 'live') return;
            lastNativeTtsText = text;
            const lang = detectActiveNativeCaptionLang();
            speakCueText(text, lang, 3200, 3800);
        }, 160);
    };

    nativeTtsObserver = new MutationObserver(handleNativeCaption);
    nativeTtsObserver.observe(player, { childList: true, subtree: true, characterData: true });
    handleNativeCaption();
}

// --------------------------------------------------------------------------
// ĐỒNG BỘ PHÁT PHỤ ĐỀ ĐÃ DỊCH (0 API CALLS KHI XEM / TUA, LOOKAHEAD 250MS CHỐNG TRỄ TTS)
// --------------------------------------------------------------------------
function onSubtitlePlaybackTick() {
    if (!activeTranslatedCues || activeTranslatedCues.length === 0) return;
    const video = getWatchVideo();
    if (!video) return;

    const nowMs = Math.max(0, Math.floor((video.currentTime || 0) * 1000));
    const idx = findCueAtTime(activeTranslatedCues, nowMs);

    if (idx !== lastRenderedCueIdx) {
        lastRenderedCueIdx = idx;
        if (idx < 0) {
            renderCueInYouTubeStyle('', '');
        } else {
            const cue = activeTranslatedCues[idx];
            renderCueInYouTubeStyle(cue.origText, cue.transText);
        }
    }

    if (video.paused) {
        if (savedVideoVolume !== null && isTtsSpeaking) {
            stopTtsPlayback();
        }
        return;
    }

    if (!currentConfig.subtitleTts) return;

    // Giới hạn cứng: không cho phép đọc trễ sang quá nửa câu tiếp theo (+0.5 câu sau)
    if (isTtsSpeaking && activeTtsMaxEndMs > 0 && nowMs > activeTtsMaxEndMs) {
        pendingTtsJob = null;
        ttsPlaybackGen++;
        isTtsSpeaking = false;
        activeTtsCueEndMs = 0;
        activeTtsMaxEndMs = 0;
        releaseActiveTtsAudio();
        if (typeof window !== 'undefined' && window.speechSynthesis) {
            try { window.speechSynthesis.cancel(); } catch (e) {}
        }
        lastSpokenCueKey = '';
    }

    // Kích hoạt TTS sớm 250ms (lookahead) so với mốc phụ đề để giọng lồng khớp sát tiếng gốc, không bị đọc sau sub!
    const ttsIdx = findCueAtTime(activeTranslatedCues, nowMs + 250);
    if (ttsIdx >= 0) {
        const ttsCue = activeTranslatedCues[ttsIdx];
        const speakKey = `${ttsIdx}:${ttsCue.transText}`;
        if (speakKey !== lastSpokenCueKey) {
            lastSpokenCueKey = speakKey;
            const nextCue = activeTranslatedCues[ttsIdx + 1];
            const nextStart = nextCue?.startMs || (ttsCue.endMs + 1200);
            const nextDur = nextCue ? Math.max(400, (nextCue.endMs || 0) - nextCue.startMs) : 0;
            speakCueText(
                ttsCue.transText,
                activeTargetLang,
                ttsCue.endMs - ttsCue.startMs,
                getAvailableWindowMs(activeTranslatedCues, ttsIdx, nowMs),
                {
                    cueEndMs: ttsCue.endMs,
                    nextCueStartMs: nextStart,
                    nextCueDurationMs: nextDur,
                    maxAllowedEndMs: getCueHardDeadlineMs(activeTranslatedCues, ttsIdx)
                }
            );
            prefetchUpcomingTtsCues(activeTranslatedCues, ttsIdx, activeTargetLang);
        }
    }
}

function startPlaybackSyncLoop() {
    if (playbackTimer !== null) return;
    lastRenderedCueIdx = -1;
    onSubtitlePlaybackTick();
    playbackTimer = nativeSetInterval(onSubtitlePlaybackTick, 100);
}

// --------------------------------------------------------------------------
// CHẾ ĐỘ PHỤ ĐỀ LIVE TRỰC TIẾP (KHI XEM LIVESTREAM ĐANG PHÁT CÓ CC)
// --------------------------------------------------------------------------
function startLiveDomTranslation(targetLang) {
    stopLiveDomTranslation();
    const container = document.querySelector('#movie_player .ytp-caption-window-container:not(.ytc-sub-overlay)');
    if (!container) return false;

    activeStatus = 'live';
    activeTargetLang = targetLang;
    notifyStatus();

    const liveVideoContext = extractVideoContextPack(getWatchPlayer());
    const recentLiveTranslated = [];

    const handleLiveCaptionChange = () => {
        const segs = Array.from(container.querySelectorAll('.caption-window:not(.ytc-sub-window) .ytp-caption-segment'));
        const rawText = cleanCaptionNoise(segs.map(s => (s.textContent || '').trim()).filter(Boolean).join(' '));
        if (!rawText || rawText === lastLiveRawText) return;
        lastLiveRawText = rawText;

        const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : 'free';
        const cacheKey = `${targetLang}:${aiTag}:${rawText}`;
        if (livePhraseCache.has(cacheKey)) {
            const trans = livePhraseCache.get(cacheKey);
            renderCueInYouTubeStyle(rawText, trans);
            lastLiveSpokenEntry = { text: trans, targetLang };
            if (currentConfig.subtitleTts && cacheKey !== lastSpokenCueKey) {
                lastSpokenCueKey = cacheKey;
                speakCueText(trans, targetLang, 3000);
            }
            return;
        }

        if (liveDebounceTimer) nativeClearTimeout(liveDebounceTimer);
        liveDebounceTimer = nativeSetTimeout(async () => {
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
                    if (activeStatus === 'live') {
                        renderCueInYouTubeStyle(rawText, trans);
                        lastLiveSpokenEntry = { text: trans, targetLang };
                        if (currentConfig.subtitleTts && cacheKey !== lastSpokenCueKey) {
                            lastSpokenCueKey = cacheKey;
                            speakCueText(trans, targetLang, 3000);
                        }
                    }
                }
            } catch (e) {}
        }, 280);
    };

    liveDomObserver = new MutationObserver(handleLiveCaptionChange);
    liveDomObserver.observe(container, { childList: true, subtree: true, characterData: true });
    handleLiveCaptionChange();
    return true;
}

function stopLiveDomTranslation() {
    if (liveDomObserver) {
        liveDomObserver.disconnect();
        liveDomObserver = null;
    }
    if (liveDebounceTimer) {
        nativeClearTimeout(liveDebounceTimer);
        liveDebounceTimer = null;
    }
    lastLiveRawText = '';
}

/** Tách cụm câu cần dịch ngay trong luồng SpeechRecognition (không đợi streamer nói liền 15s mới ngắt). */
export function extractSpeechClauseToCommit(transcript = '', committedLen = 0, {
    isFinal = false,
    elapsedMs = 0,
    minWords = 10,
    maxWaitWords = 6,
    maxWaitMs = 2000
} = {}) {
    const full = String(transcript || '');
    const safeStart = Math.max(0, Math.min(full.length, Number(committedLen) || 0));
    const tail = full.slice(safeStart);
    const trimmed = tail.trim();
    if (!trimmed) {
        return { text: '', nextCommittedLen: safeStart, previewText: '' };
    }

    if (isFinal) {
        return { text: trimmed, nextCommittedLen: full.length, previewText: '' };
    }

    const tokens = [];
    const wordRegex = /\S+/g;
    let match;
    while ((match = wordRegex.exec(tail)) !== null) {
        tokens.push({ word: match[0], end: match.index + match[0].length });
    }
    if (tokens.length === 0) {
        return { text: '', nextCommittedLen: safeStart, previewText: '' };
    }

    let cutTokenIdx = -1;
    for (let i = 3; i < tokens.length; i++) {
        if (/[.!?。！？]$/.test(tokens[i].word)) {
            cutTokenIdx = i;
            break;
        }
    }

    if (cutTokenIdx < 0) {
        if (tokens.length >= minWords || (tokens.length >= maxWaitWords && elapsedMs >= maxWaitMs)) {
            // Giữ lại từ cuối cùng đang phát âm dở để tránh cắt ngang từ khi người nói chưa dứt
            cutTokenIdx = tokens.length - 2;
        }
    }

    if (cutTokenIdx >= 0) {
        const cutEndInTail = tokens[cutTokenIdx].end;
        const committedText = tail.slice(0, cutEndInTail).trim();
        const nextLen = safeStart + cutEndInTail;
        return {
            text: committedText,
            nextCommittedLen: nextLen,
            previewText: full.slice(nextLen).trim()
        };
    }

    return { text: '', nextCommittedLen: safeStart, previewText: trimmed };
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

export function stopLiveSpeechTranslation() {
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
    let translateQueue = Promise.resolve();
    let lastCommitAt = Date.now();
    let restartDelayMs = 180;
    let currentTrack = audioTrack;
    let activeResultsRef = null;
    let committedLenByIdx = new Map();

    const enqueueClauseTranslation = (rawClause) => {
        const cleaned = cleanCaptionNoise(rawClause);
        if (!cleaned) return;
        const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : 'free';
        const cacheKey = `${targetLang}:${aiTag}:${cleaned}`;

        translateQueue = translateQueue.then(async () => {
            if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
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
            if (!trans || myGen !== liveSpeechState.gen || activeStatus !== 'live') return;
            renderCueInYouTubeStyle(cleaned, trans);
            lastLiveSpokenEntry = { text: trans, targetLang };
            if (currentConfig.subtitleTts) {
                const speakKey = `${cacheKey}:${lastCommitAt}`;
                if (speakKey !== lastSpokenCueKey) {
                    lastSpokenCueKey = speakKey;
                    speakCueText(trans, targetLang, 2800);
                }
            }
        }).catch(() => {});
    };

    const scheduleTailFlush = () => {
        if (liveSpeechState.flushTimer) nativeClearTimeout(liveSpeechState.flushTimer);
        liveSpeechState.flushTimer = nativeSetTimeout(() => {
            if (myGen !== liveSpeechState.gen || !liveSpeechState.active || !activeResultsRef) return;
            for (let i = 0; i < activeResultsRef.length; i++) {
                const res = activeResultsRef[i];
                if (!res || res.isFinal) continue;
                const transcript = String(res[0]?.transcript || '');
                const prevLen = committedLenByIdx.get(i) || 0;
                const tail = transcript.slice(prevLen).trim();
                if (tail.length >= 2) {
                    committedLenByIdx.set(i, transcript.length);
                    lastCommitAt = Date.now();
                    enqueueClauseTranslation(tail);
                }
            }
        }, 1050);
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
        activeResultsRef = null;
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
            activeResultsRef = event.results;
            let hasPendingTail = false;
            const startIdx = Math.max(0, event.resultIndex || 0);
            for (let i = startIdx; i < event.results.length; i++) {
                const res = event.results[i];
                const transcript = res?.[0]?.transcript || '';
                const prevLen = committedLenByIdx.get(i) || 0;
                const clause = extractSpeechClauseToCommit(transcript, prevLen, {
                    isFinal: Boolean(res?.isFinal),
                    elapsedMs: Date.now() - lastCommitAt
                });
                if (clause.text) {
                    committedLenByIdx.set(i, clause.nextCommittedLen);
                    lastCommitAt = Date.now();
                    enqueueClauseTranslation(clause.text);
                }
                if (!res?.isFinal && clause.previewText) {
                    hasPendingTail = true;
                }
            }
            if (hasPendingTail) {
                scheduleTailFlush();
            } else if (liveSpeechState.flushTimer) {
                nativeClearTimeout(liveSpeechState.flushTimer);
                liveSpeechState.flushTimer = null;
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
    currentConfig.subtitleTts = false;
    stopTtsPlayback();
    removeCustomCaptionWindow();

    activeTranslatedCues = null;
    lastRenderedCueIdx = -1;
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

    // Nếu đang có phụ đề gốc trên Livestream -> dùng dịch cuốn chiếu DOM
    const nativeCc = hasNativeCaptions();
    if (isActiveLiveStream() && nativeCc) {
        const player = getWatchPlayer();
        const ccBtn = player?.querySelector?.('.ytp-subtitles-button');
        if (ccBtn && ccBtn.getAttribute('aria-pressed') === 'false') {
            try { ccBtn.click(); } catch (e) {}
        }
        return startLiveDomTranslation(tl);
    }

    const tracks = getAvailableCaptionTracks();
    const isExplicitSpeech = typeof sourceKey === 'string' && sourceKey.startsWith('speech:');
    if (isExplicitSpeech || (tracks.length === 0 && !nativeCc)) {
        const chosenSpeech = getLiveSpeechLanguageChoices().find(c => c.key === sourceKey)
            || getLiveSpeechLanguageChoices()[0];
        return startLiveSpeechTranslation(chosenSpeech?.lang || 'en-US', tl);
    }

    const chosenTrack = tracks.find(t => t.key === sourceKey) || tracks[0];
    if (!chosenTrack) {
        activeStatus = 'error';
        activeError = 'no_tracks';
        notifyStatus();
        return false;
    }

    activeSourceKey = chosenTrack.key;
    const useAi = isAiConfigured(currentConfig);
    const cacheKey = `${vid}:${chosenTrack.key}:${tl}:${useAi ? currentConfig.aiProvider : 'free'}`;

    // Nếu đã dịch sẵn cho video + cặp ngôn ngữ này -> dùng ngay 0ms, 0 API call
    if (translatedTracksCache.has(cacheKey)) {
        activeTranslatedCues = translatedTracksCache.get(cacheKey);
        activeStatus = 'ready';
        activeProgress = 100;
        notifyStatus();
        startPlaybackSyncLoop();
        if (currentConfig.subtitleTts) syncNativeCaptionTtsMode();
        return true;
    }

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    activeAbortController = ctrl;
    activeStatus = 'fetching';
    activeProgress = 0;
    activeError = '';
    notifyStatus();

    try {
        const rawCues = await acquireFullTrackCues(vid, chosenTrack, ctrl?.signal);
        if (ctrl?.signal?.aborted) return false;

        if (!rawCues || rawCues.length === 0) {
            // Fallback sang dịch trực tiếp từ DOM phụ đề YouTube nếu không lấy được file full
            const liveStarted = startLiveDomTranslation(tl);
            if (!liveStarted) {
                activeStatus = 'error';
                activeError = 'empty_track';
                notifyStatus();
            }
            return liveStarted;
        }

        // Nếu ngôn ngữ gốc trùng ngôn ngữ đích -> không cần gọi API dịch
        if (normalizeLangCode(chosenTrack.languageCode) === tl) {
            const sameCues = rawCues.map(c => ({ ...c, transText: c.origText }));
            translatedTracksCache.set(cacheKey, sameCues);
            activeTranslatedCues = sameCues;
            activeStatus = 'ready';
            activeProgress = 100;
            notifyStatus();
            startPlaybackSyncLoop();
            if (currentConfig.subtitleTts) syncNativeCaptionTtsMode();
            return true;
        }

        // Dịch toàn bộ: nếu có AI API Key -> ưu tiên dịch theo ngữ cảnh (kèm bối cảnh video + gối đầu 4 câu trước),
        // lỗi bất kỳ lô nào tự fallback sang Google Translate miễn phí để không bao giờ gián đoạn
        activeStatus = 'translating';
        activeProgress = 1;
        notifyStatus();

        const translatedTexts = new Array(rawCues.length);
        if (useAi) {
            const videoContext = extractVideoContextPack(getWatchPlayer());
            const aiBatches = buildTranslationBatches(rawCues, 2200);
            let prevContextLines = [];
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
                    results = await translateBatch(batch, chosenTrack.languageCode, tl, ctrl?.signal);
                }
                for (const r of results) {
                    translatedTexts[r.index] = r.transText;
                }
                prevContextLines = results.slice(-4).map(r => r.transText).filter(Boolean);
                activeProgress = Math.min(99, Math.round(((bIdx + 1) / aiBatches.length) * 100));
                notifyStatus();
            }
        } else {
            const batches = buildTranslationBatches(rawCues);
            let completedBatches = 0;
            let nextBatchIdx = 0;

            const worker = async () => {
                while (nextBatchIdx < batches.length) {
                    if (ctrl?.signal?.aborted) return;
                    const myIdx = nextBatchIdx++;
                    const batch = batches[myIdx];
                    const results = await translateBatch(batch, chosenTrack.languageCode, tl, ctrl?.signal);
                    for (const r of results) {
                        translatedTexts[r.index] = r.transText;
                    }
                    completedBatches++;
                    activeProgress = Math.min(99, Math.round((completedBatches / batches.length) * 100));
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

        const finalCues = rawCues.map((c, idx) => ({
            startMs: c.startMs,
            endMs: c.endMs,
            origText: c.origText,
            transText: translatedTexts[idx] || c.origText
        }));

        translatedTracksCache.set(cacheKey, finalCues);
        activeTranslatedCues = finalCues;
        activeStatus = 'ready';
        activeProgress = 100;
        notifyStatus();
        startPlaybackSyncLoop();
        if (currentConfig.subtitleTts) syncNativeCaptionTtsMode();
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
        currentConfig.subtitleTts = false;
        if (nativeTtsObserver) {
            nativeTtsObserver.disconnect();
            nativeTtsObserver = null;
        }
        disconnectNativeCcWatcher();
        stopSubtitleTranslation();
        lastLiveSpokenEntry = null;
        activeVideoId = newVid;
        activeSourceKey = '';
    }
}
