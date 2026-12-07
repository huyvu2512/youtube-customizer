import test from 'node:test';
import assert from 'node:assert/strict';
import { currentConfig, DEFAULT_CONFIG } from '../src/core/config.js';
import {
    resolveDefaultTargetLang,
    parseTimedtextPayload,
    findCueAtTime,
    buildTranslationBatches,
    getAvailableCaptionTracks,
    getVoicesForLanguage,
    computeTimelineAdaptiveRate,
    computeRollingPrefetchRange,
    splitTtsChunks,
    startFullSubtitleTranslation,
    stopSubtitleTranslation,
    getSubtitleStatus,
    getChromiumMajorVersion,
    getLiveSpeechCapability,
    hasNativeCaptions,
    getSubtitleCapabilityState,
    getActiveNativeCaptionInfo,
    getTtsUiContext,
    extractSpeechClauseToCommit
} from '../src/subtitles/subtitleEngine.js';
import { t, SUPPORTED_LANGUAGES } from '../src/core/i18n.js';
import {
    cleanCaptionNoise,
    parseAiTranslationResponse,
    isAiConfigured
} from '../src/subtitles/aiClient.js';

test('resolveDefaultTargetLang prefers explicit target, then script language, then browser language', () => {
    assert.equal(resolveDefaultTargetLang({ subtitleTargetLang: 'ja', language: 'vi' }, { language: 'en-US' }), 'ja');
    assert.equal(resolveDefaultTargetLang({ subtitleTargetLang: 'auto', language: 'ko' }, { language: 'en-US' }), 'ko');
    assert.equal(resolveDefaultTargetLang({ subtitleTargetLang: 'auto', language: 'auto' }, { language: 'vi-VN' }), 'vi');
    assert.equal(resolveDefaultTargetLang({ subtitleTargetLang: 'auto', language: 'auto' }, { language: 'zh-TW' }), 'zh-TW');
    assert.equal(resolveDefaultTargetLang({ subtitleTargetLang: 'auto', language: 'auto' }, {}), 'vi');
});

test('getVoicesForLanguage strictly filters by target language, uses genuine Vietnamese Google voice + OS Neural voices, and never leaks foreign voices', () => {
    const prevWin = globalThis.window;
    globalThis.window = {
        speechSynthesis: {
            getVoices: () => [
                { name: 'Google Nederlands', lang: 'nl-NL', voiceURI: 'Google Nederlands' },
                { name: 'Google US English', lang: 'en-US', voiceURI: 'Google US English' },
                { name: 'Microsoft HoaiMy Online (Natural)', lang: 'vi-VN', voiceURI: 'hoaimy' },
                { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', voiceURI: 'namminh' }
            ]
        }
    };
    try {
        const viVoices = getVoicesForLanguage('vi');
        assert.equal(viVoices.some(v => v.id === 'edge:vi-VN-HoaiMyNeural' && v.engine === 'edge'), true);
        assert.equal(viVoices.some(v => v.id === 'edge:vi-VN-NamMinhNeural' && v.engine === 'edge'), true);
        assert.equal(viVoices.some(v => v.id === 'google:vi' && v.engine === 'google'), true);
        assert.equal(viVoices.some(v => v.lang === 'nl-NL' || v.lang === 'en-US'), false);

        const jaVoices = getVoicesForLanguage('ja');
        assert.equal(jaVoices.length, 3);
        assert.equal(jaVoices[0].id, 'edge:ja-JP-NanamiNeural');

        const longText = 'Đây là một câu tiếng Việt khá dài để kiểm tra bộ tách đoạn giọng đọc sao cho không bao giờ bị cắt giữa từ hay vượt quá giới hạn ký tự khi phát âm thanh liên tục.';
        const chunks = splitTtsChunks(longText, 90);
        assert.equal(chunks.length >= 2, true);
        assert.equal(chunks.every(c => c.length <= 90), true);
    } finally {
        globalThis.window = prevWin;
    }
});

test('computeTimelineAdaptiveRate adapts speed to fast/slow subtitles (+0.5 next cue limit) and multiplies by user setting (0.85x-1.5x)', () => {
    assert.equal(DEFAULT_CONFIG.subtitleTtsDuckVolume, 50);
    assert.equal(DEFAULT_CONFIG.subtitleTtsRate, 1);

    // 1s tight cue with 1.5s audio & 1s next cue -> speeds up cleanly so it finishes before next cue / +0.5 next cue
    const tightRate = computeTimelineAdaptiveRate({
        cueDurationMs: 1000,
        availableWindowMs: 1000,
        nextCueDurationMs: 1000,
        actualAudioSec: 1.5,
        videoPlaybackRate: 1,
        baseRate: 1
    });
    assert.equal(tightRate >= 1.5 && tightRate <= 1.8, true);

    // Same fast sub + user picks fastest setting (1.5x) -> multiplies on top of adaptive speed for super-fast reading
    const superFastRate = computeTimelineAdaptiveRate({
        cueDurationMs: 1000,
        availableWindowMs: 1000,
        nextCueDurationMs: 1000,
        actualAudioSec: 1.5,
        videoPlaybackRate: 1,
        baseRate: 1.5
    });
    assert.equal(superFastRate > 2.2 && superFastRate > tightRate, true);

    // Wide 5s gap -> normal 1.0x speed (never slows down or drags out)
    const wideRate = computeTimelineAdaptiveRate({
        cueDurationMs: 1000,
        availableWindowMs: 5000,
        actualAudioSec: 1.5,
        videoPlaybackRate: 1,
        baseRate: 1
    });
    assert.equal(wideRate, 1);

    // Slow YouTube playback (0.75x) with normal gap -> stays at 1.0x baseline
    const slowYtRate = computeTimelineAdaptiveRate({
        cueDurationMs: 1000,
        availableWindowMs: 5000,
        actualAudioSec: 1.5,
        videoPlaybackRate: 0.75,
        baseRate: 1
    });
    assert.equal(slowYtRate, 1);

    // User setting 0.85x scales proportionally from baseline
    const slowerSettingRate = computeTimelineAdaptiveRate({
        cueDurationMs: 1000,
        availableWindowMs: 5000,
        actualAudioSec: 1.5,
        videoPlaybackRate: 1,
        baseRate: 0.85
    });
    assert.equal(slowerSettingRate, 0.85);

    // YouTube playback speed 1.5x -> baseline follows 1.5x automatically
    const fastYtRate = computeTimelineAdaptiveRate({
        cueDurationMs: 1000,
        availableWindowMs: 5000,
        actualAudioSec: 1.5,
        videoPlaybackRate: 1.5,
        baseRate: 1
    });
    assert.equal(fastYtRate, 1.5);
});

test('cleanCaptionNoise strips YouTube ASR artifacts and AI client unlocks AI voices when configured', () => {
    assert.equal(cleanCaptionNoise('>> [Music] Hello << world ___ ♪'), 'Hello world');
    assert.equal(cleanCaptionNoise('[âm nhạc] >>> Xin chào __ các bạn'), 'Xin chào các bạn');

    const batch = [{ index: 0, text: 'Hello' }, { index: 1, text: 'World' }];
    const parsedJson = parseAiTranslationResponse('```json\n{"translations":[{"i":0,"t":"Xin chào"},{"i":1,"t":"Thế giới"}]}\n```', batch);
    assert.equal(parsedJson?.length, 2);
    assert.equal(parsedJson[0].transText, 'Xin chào');
    assert.equal(parsedJson[1].transText, 'Thế giới');

    const prevProv = currentConfig.aiProvider;
    const prevKey = currentConfig.aiApiKey;
    try {
        currentConfig.aiProvider = 'off';
        currentConfig.aiApiKey = '';
        assert.equal(isAiConfigured(currentConfig), false);
        assert.equal(getVoicesForLanguage('vi').some(v => v.engine === 'ai'), false);

        currentConfig.aiProvider = 'openai';
        currentConfig.aiApiKey = 'sk-test-123';
        assert.equal(isAiConfigured(currentConfig), true);
        const openaiVoices = getVoicesForLanguage('vi');
        assert.equal(openaiVoices[0].engine, 'ai');
        assert.equal(openaiVoices[0].id, 'ai:openai:coral');

        currentConfig.aiProvider = 'gemini';
        currentConfig.aiApiKey = 'AIza-test-123';
        const geminiVoices = getVoicesForLanguage('vi');
        assert.equal(geminiVoices[0].engine, 'ai');
        assert.equal(geminiVoices[0].id, 'ai:gemini:Aoede');

        // Kiểm chứng bộ đệm cuốn chiếu 30 câu (nạp 0..29, tới câu 10 nạp sẵn tiếp 30..59)
        const b1 = computeRollingPrefetchRange(0, 100, -1);
        assert.deepEqual(b1, { start: 0, end: 29, nextBatchEnd: 30 });
        assert.equal(computeRollingPrefetchRange(5, 100, 30), null);
        assert.equal(computeRollingPrefetchRange(9, 100, 30), null);
        const b2 = computeRollingPrefetchRange(10, 100, 30);
        assert.deepEqual(b2, { start: 30, end: 59, nextBatchEnd: 60 });
        const jump = computeRollingPrefetchRange(65, 100, 60);
        assert.deepEqual(jump, { start: 65, end: 94, nextBatchEnd: 95 });
    } finally {
        currentConfig.aiProvider = prevProv;
        currentConfig.aiApiKey = prevKey;
    }
});

test('parseTimedtextPayload parses both JSON3 (including >6h timestamps) and XML timedtext and merges short ASR cues', () => {
    const json3 = JSON.stringify({
        events: [
            { tStartMs: 29899000, dDurationMs: 1200, segs: [{ utf8: 'Yo, that\'s' }] },
            { tStartMs: 29900200, dDurationMs: 1400, segs: [{ utf8: 'Bruce Lee.' }] },
            { tStartMs: 29903000, dDurationMs: 2000, segs: [{ utf8: 'Oh, speed up!' }] }
        ]
    });
    const cues = parseTimedtextPayload(json3);
    assert.equal(cues.length, 2);
    assert.equal(cues[0].origText, "Yo, that's Bruce Lee.");
    assert.equal(cues[0].startMs, 29899000);
    assert.equal(cues[1].origText, 'Oh, speed up!');

    assert.equal(findCueAtTime(cues, 29899500), 0);
    assert.equal(findCueAtTime(cues, 29903500), 1);
    assert.equal(findCueAtTime(cues, 1000), -1);

    const xml = '<transcript><text start="10.5" dur="2.0">Hello &amp; welcome</text><text start="20.0" dur="3.0">Second line</text></transcript>';
    const xmlCues = parseTimedtextPayload(xml);
    assert.equal(xmlCues.length, 2);
    assert.equal(xmlCues[0].origText, 'Hello & welcome');
    assert.equal(xmlCues[0].startMs, 10500);

    const batches = buildTranslationBatches(xmlCues, 20);
    assert.equal(batches.length, 2);
});

test('startFullSubtitleTranslation translates full track once, caches result, and renders into native caption container', async () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevFetch = globalThis.fetch;
    const prevMode = currentConfig.subtitleDisplayMode;
    const prevTts = currentConfig.subtitleTts;

    let translateCalls = 0;
    const classes = new Set();
    const appendedChildren = [];
    const makeEl = (tag) => {
        const el = {
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            textContent: '',
            children: [],
            attrs: new Map(),
            classList: {
                add: (c) => classes.add(c),
                remove: (c) => classes.delete(c),
                contains: (c) => classes.has(c)
            },
            setAttribute(k, v) { this.attrs.set(k, v); },
            getAttribute(k) { return this.attrs.get(k) || null; },
            appendChild(child) { this.children.push(child); appendedChildren.push(child); return child; },
            replaceChildren(...nodes) { this.children = [...nodes]; },
            querySelector(sel) {
                if (sel === '.ytc-sub-overlay') return this.children.find(c => c.className.includes('ytc-sub-overlay')) || null;
                if (sel === '.ytc-sub-window') return this.children.find(c => c.className.includes('ytc-sub-window')) || null;
                if (sel === '.captions-text') return this.children.find(c => c.className.includes('captions-text')) || null;
                return null;
            },
            remove() {}
        };
        return el;
    };

    const captionContainer = makeEl('div');
    const mockVideo = { paused: false, currentTime: 29899.5, volume: 1 };
    const mockPlayer = makeEl('div');
    mockPlayer.getVideoData = () => ({ video_id: 'oNS8PHxWdp8', isLive: false, isPostLiveDvr: true });
    mockPlayer.getPlayerResponse = () => ({
        videoDetails: { videoId: 'oNS8PHxWdp8' },
        captions: {
            playerCaptionsTracklistRenderer: {
                captionTracks: [
                    {
                        languageCode: 'en',
                        kind: 'asr',
                        name: { simpleText: 'English (auto-generated)' },
                        baseUrl: 'https://www.youtube.com/api/timedtext?v=oNS8PHxWdp8&lang=en&kind=asr'
                    },
                    {
                        languageCode: 'en',
                        kind: '',
                        name: { simpleText: 'English' },
                        baseUrl: 'https://www.youtube.com/api/timedtext?v=oNS8PHxWdp8&lang=en'
                    }
                ]
            }
        }
    });
    const origPlayerQs = mockPlayer.querySelector.bind(mockPlayer);
    mockPlayer.querySelector = (sel) => (sel.includes('video') ? mockVideo : origPlayerQs(sel));

    globalThis.location = { href: 'https://www.youtube.com/watch?v=oNS8PHxWdp8&t=29899s', origin: 'https://www.youtube.com', pathname: '/watch', search: '?v=oNS8PHxWdp8&t=29899s' };
    globalThis.window = { location: globalThis.location };
    globalThis.document = {
        createElement: makeEl,
        querySelector: (sel) => {
            if (sel.includes('#movie_player') && sel.includes('.ytp-caption-window-container')) return captionContainer;
            if (sel.includes('#movie_player')) return mockPlayer;
            return null;
        },
        querySelectorAll: () => []
    };
    globalThis.fetch = async (url) => {
        if (String(url).includes('/api/timedtext')) {
            return {
                ok: true,
                text: async () => JSON.stringify({
                    events: [
                        { tStartMs: 29899000, dDurationMs: 2500, segs: [{ utf8: 'Yo, that is Bruce Lee.' }] },
                        { tStartMs: 29903000, dDurationMs: 2500, segs: [{ utf8: 'Speed up!' }] }
                    ]
                })
            };
        }
        if (String(url).includes('translate.googleapis.com')) {
            translateCalls++;
            return {
                ok: true,
                json: async () => [[['Này, đó là Lý Tiểu Long.\nTăng tốc lên!']]]
            };
        }
        throw new Error('Unexpected fetch: ' + url);
    };

    try {
        stopSubtitleTranslation();
        currentConfig.subtitleDisplayMode = 'dual';
        currentConfig.subtitleTts = false;

        // Channel-uploaded manual track ('en:') must rank before YouTube auto-generated ('en:asr')
        const orderedTracks = getAvailableCaptionTracks();
        assert.equal(orderedTracks[0].key, 'en:');
        assert.equal(orderedTracks[1].key, 'en:asr');

        const ok = await startFullSubtitleTranslation({ sourceKey: 'en:', targetLang: 'vi' });
        assert.equal(ok, true);
        assert.equal(translateCalls, 1);

        const status = getSubtitleStatus();
        assert.equal(status.status, 'ready');
        assert.equal(status.cueCount, 2);
        assert.equal(classes.has('ytc-sub-override-native'), true);

        const overlay = mockPlayer.querySelector('.ytc-sub-overlay');
        const subWin = overlay?.querySelector('.ytc-sub-window');
        const capText = subWin?.querySelector('.captions-text');
        assert.equal(capText?.children.length, 2); // Dual mode: original + translated line
        assert.equal(capText.children[1].children[0].textContent, 'Này, đó là Lý Tiểu Long.');

        // Re-running same video + language uses memory cache -> 0 additional translate calls
        const okCached = await startFullSubtitleTranslation({ sourceKey: 'en:', targetLang: 'vi' });
        assert.equal(okCached, true);
        assert.equal(translateCalls, 1);
    } finally {
        stopSubtitleTranslation();
        currentConfig.subtitleDisplayMode = prevMode;
        currentConfig.subtitleTts = prevTts;
        globalThis.fetch = prevFetch;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('getChromiumMajorVersion, getLiveSpeechCapability, and getSubtitleCapabilityState detect Chrome 135+/139+ vs unsupported browsers cleanly', () => {
    const prevWin = globalThis.window;
    const prevDoc = globalThis.document;
    const prevLoc = globalThis.location;
    const prevHtmlMedia = globalThis.HTMLMediaElement;

    function MockSpeechRec() {}
    function MockLocalSpeechRec() {}
    MockLocalSpeechRec.prototype.processLocally = false;
    MockLocalSpeechRec.available = async () => 'available';

    try {
        assert.equal(getChromiumMajorVersion('Mozilla/5.0 Chrome/134.0.0.0 Safari/537.36', null), 134);
        assert.equal(getChromiumMajorVersion('Mozilla/5.0 Chrome/135.0.0.0 Safari/537.36', null), 135);
        assert.equal(getChromiumMajorVersion('Mozilla/5.0 Firefox/136.0', null), 0);
        assert.equal(getChromiumMajorVersion('', { brands: [{ brand: 'Chromium', version: '139' }] }), 139);

        globalThis.HTMLMediaElement = class {};
        globalThis.HTMLMediaElement.prototype.captureStream = () => ({});

        const oldCap = getLiveSpeechCapability({
            win: { SpeechRecognition: MockSpeechRec },
            nav: { userAgent: 'Mozilla/5.0 Chrome/134.0.0.0 Safari/537.36' }
        });
        assert.equal(oldCap.supported, false);

        const cap135 = getLiveSpeechCapability({
            win: { webkitSpeechRecognition: MockSpeechRec },
            nav: { userAgent: 'Mozilla/5.0 Chrome/135.0.0.0 Safari/537.36' }
        });
        assert.equal(cap135.supported, true);
        assert.equal(cap135.supportsLocalSoda, false);

        const cap139 = getLiveSpeechCapability({
            win: { SpeechRecognition: MockLocalSpeechRec },
            nav: { userAgent: 'Mozilla/5.0 Chrome/139.0.0.0 Safari/537.36' }
        });
        assert.equal(cap139.supported, true);
        assert.equal(cap139.supportsLocalSoda, true);

        // Capability state on watch page without CC reflects browser support
        globalThis.location = { pathname: '/watch', search: '?v=liveNoCc123', href: 'https://www.youtube.com/watch?v=liveNoCc123' };
        globalThis.document = { querySelector: () => null };
        assert.equal(
            getSubtitleCapabilityState({
                win: { SpeechRecognition: MockSpeechRec },
                nav: { userAgent: 'Mozilla/5.0 Firefox/138.0' }
            }),
            'browser_unsupported'
        );
        assert.equal(
            getSubtitleCapabilityState({
                win: { SpeechRecognition: MockLocalSpeechRec },
                nav: { userAgent: 'Mozilla/5.0 Chrome/139.0.0.0 Safari/537.36' }
            }),
            'speech'
        );

        // Dummy .ytp-subtitles-button on uncaptioned livestream must NOT block 'speech' mode when playerResponse has 0 captionTracks
        const dummyCcBtn = {
            disabled: false,
            style: { display: '' },
            title: 'Subtitles/closed captions',
            getAttribute: () => null
        };
        const mockLivePlayer = {
            getPlayerResponse: () => ({ videoDetails: { videoId: 'liveNoCc123' } }),
            querySelector: (sel) => (sel.includes('.ytp-subtitles-button') ? dummyCcBtn : null)
        };
        globalThis.document = {
            querySelector: (sel) => (sel.includes('#movie_player') ? mockLivePlayer : null)
        };
        assert.equal(hasNativeCaptions(), false);
        assert.equal(
            getSubtitleCapabilityState({
                win: { SpeechRecognition: MockLocalSpeechRec },
                nav: { userAgent: 'Mozilla/5.0 Chrome/139.0.0.0 Safari/537.36' }
            }),
            'speech'
        );

        // All 20 UI languages must carry their own localized sub_speech_unsupported & sub_btn_live_listen
        const prevLang = currentConfig.language;
        try {
            currentConfig.language = 'vi';
            const viMsg = t('sub_speech_unsupported');
            const viLiveBtn = t('sub_btn_live_listen');
            assert.equal(Boolean(viMsg) && viMsg !== 'sub_speech_unsupported', true);
            assert.equal(Boolean(viLiveBtn) && viLiveBtn !== 'sub_btn_live_listen', true);
            for (const lang of SUPPORTED_LANGUAGES) {
                if (lang.code === 'auto') continue;
                currentConfig.language = lang.code;
                const localized = t('sub_speech_unsupported');
                const liveBtn = t('sub_btn_live_listen');
                assert.equal(Boolean(localized) && localized !== 'sub_speech_unsupported', true, `Missing sub_speech_unsupported in ${lang.code}`);
                assert.equal(Boolean(liveBtn) && liveBtn !== 'sub_btn_live_listen', true, `Missing sub_btn_live_listen in ${lang.code}`);
                if (lang.code !== 'vi') {
                    assert.notEqual(localized, viMsg, `Untranslated fallback in ${lang.code}`);
                    assert.notEqual(liveBtn, viLiveBtn, `Untranslated sub_btn_live_listen in ${lang.code}`);
                }
            }
        } finally {
            currentConfig.language = prevLang;
        }
    } finally {
        globalThis.window = prevWin;
        globalThis.document = prevDoc;
        globalThis.location = prevLoc;
        globalThis.HTMLMediaElement = prevHtmlMedia;
    }
});

test('extractSpeechClauseToCommit segments non-stop live speech cleanly without cutting mid-word or dropping words', () => {
    // Long uninterrupted stream (>= 10 words) holds back last partial word and advances exact offset
    const stream1 = 'yo chat what is going on today we are playin';
    const c1 = extractSpeechClauseToCommit(stream1, 0, { isFinal: false, elapsedMs: 1200 });
    assert.equal(c1.text, 'yo chat what is going on today we are');
    assert.equal(c1.previewText, 'playin');

    // Subsequent final result continues seamlessly from nextCommittedLen with zero duplication
    const stream2 = 'yo chat what is going on today we are playing Minecraft right now';
    const c2 = extractSpeechClauseToCommit(stream2, c1.nextCommittedLen, { isFinal: true });
    assert.equal(c2.text, 'playing Minecraft right now');
    assert.equal(c2.nextCommittedLen, stream2.length);
});

test('subtitle error state auto-resets back to idle after brief display timeout', async () => {
    const prevLoc = globalThis.location;
    try {
        globalThis.location = { href: 'https://www.youtube.com/', pathname: '/', search: '' };
        stopSubtitleTranslation();
        const ok = await startFullSubtitleTranslation({ targetLang: 'vi' });
        assert.equal(ok, false);
        assert.equal(getSubtitleStatus().status, 'error');
        await new Promise(r => setTimeout(r, 3150));
        assert.equal(getSubtitleStatus().status, 'idle');
    } finally {
        stopSubtitleTranslation();
        globalThis.location = prevLoc;
    }
});

test('getTtsUiContext requires active translation for Display Mode and allows TTS only when native CC is on (matching CC lang) or translation is active', async () => {
    const prevFetch = globalThis.fetch;
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;

    let ccPressed = 'false';
    let ccTrack = {};
    const ccBtn = {
        disabled: false,
        style: { display: '' },
        getAttribute: (name) => (name === 'aria-pressed' ? ccPressed : null)
    };
    const mockPlayer = {
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        getOption: (mod, opt) => (mod === 'captions' && opt === 'track' ? ccTrack : null),
        getPlayerResponse: () => ({
            videoDetails: { videoId: 'ttsCtxVid01' },
            captions: {
                playerCaptionsTracklistRenderer: {
                    captionTracks: [
                        { languageCode: 'en', kind: 'asr', name: { simpleText: 'English (auto)' }, baseUrl: 'https://www.youtube.com/api/timedtext?v=ttsCtxVid01&lang=en&kind=asr' }
                    ]
                }
            }
        }),
        querySelector: (sel) => (sel.includes('.ytp-subtitles-button') ? ccBtn : null)
    };

    const makeEl = (tag) => ({
        tagName: tag.toUpperCase(),
        style: {},
        className: '',
        children: [],
        attributes: {},
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        setAttribute(k, v) { this.attributes[k] = v; },
        getAttribute(k) { return this.attributes[k]; },
        appendChild(c) { this.children.push(c); return c; },
        replaceChildren(...nodes) { this.children = nodes; },
        querySelector: () => null,
        querySelectorAll: () => [],
        remove() {}
    });

    globalThis.location = { href: 'https://www.youtube.com/watch?v=ttsCtxVid01', pathname: '/watch', search: '?v=ttsCtxVid01' };
    globalThis.window = { location: globalThis.location };
    globalThis.document = {
        createElement: makeEl,
        querySelector: (sel) => (sel.includes('#movie_player') ? mockPlayer : null),
        querySelectorAll: () => []
    };
    globalThis.fetch = async (url) => {
        if (String(url).includes('/api/timedtext')) {
            return {
                ok: true,
                text: async () => JSON.stringify({
                    events: [{ tStartMs: 0, dDurationMs: 2000, segs: [{ utf8: 'Hello world' }] }]
                })
            };
        }
        if (String(url).includes('translate.googleapis.com')) {
            return {
                ok: true,
                json: async () => [[['Xin chào thế giới']]]
            };
        }
        throw new Error('Unexpected fetch');
    };

    try {
        stopSubtitleTranslation();

        // Neither native CC enabled nor translated -> TTS disabled, Display Mode disabled
        assert.equal(getSubtitleStatus().isActive, false);
        assert.deepEqual(getActiveNativeCaptionInfo(), { active: false, lang: '' });
        assert.deepEqual(getTtsUiContext(), { enabled: false, mode: 'none', lang: '' });

        // Case 1: Native CC toggled ON in English -> TTS enabled with English voices, Display Mode still inactive
        ccPressed = 'true';
        ccTrack = { languageCode: 'en' };
        assert.equal(getSubtitleStatus().isActive, false);
        assert.deepEqual(getTtsUiContext(), { enabled: true, mode: 'native_cc', lang: 'en' });
        assert.equal(getVoicesForLanguage('en').every(v => v.lang === 'en' || String(v.lang).startsWith('en-')), true);

        // Case 1 with YouTube's built-in auto-translate to Japanese -> follows Japanese voices
        ccTrack = { languageCode: 'en', translationLanguage: { languageCode: 'ja' } };
        assert.deepEqual(getTtsUiContext(), { enabled: true, mode: 'native_cc', lang: 'ja' });

        // Case 2: After full translation to Vietnamese -> both Display Mode and TTS enabled in Vietnamese
        ccPressed = 'false';
        ccTrack = {};
        const ok = await startFullSubtitleTranslation({ sourceKey: 'en:asr', targetLang: 'vi' });
        assert.equal(ok, true);
        assert.equal(getSubtitleStatus().isActive, true);
        assert.deepEqual(getTtsUiContext(), { enabled: true, mode: 'translated', lang: 'vi' });
    } finally {
        stopSubtitleTranslation();
        globalThis.fetch = prevFetch;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});
