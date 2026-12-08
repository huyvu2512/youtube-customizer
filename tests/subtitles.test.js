import test from 'node:test';
import assert from 'node:assert/strict';
import { currentConfig, DEFAULT_CONFIG } from '../src/core/config.js';
import {
    resolveDefaultTargetLang,
    parseTimedtextPayload,
    findCueAtTime,
    buildTranslationBatches,
    mergeYouTubeAutoTranslatedCues,
    getAvailableCaptionTracks,
    startFullSubtitleTranslation,
    stopSubtitleTranslation,
    getSubtitleStatus,
    getChromiumMajorVersion,
    getLiveSpeechCapability,
    isLiveOrPostLiveDvr,
    hasNativeCaptions,
    getSubtitleCapabilityState,
    extractSpeechClauseToCommit,
    computeLiveCueDwellMs,
    splitTextIntoBalancedLines,
    computeProgressiveSubtitleLines,
    parseSubtitleFile,
    loadExternalSubtitleFile,
    replayExternalSubtitleFile,
    clearExternalSubtitleFile
} from '../src/subtitles/subtitleEngine.js';
import { decodeSubtitleBuffer } from '../src/subtitles/subtitleParser.js';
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

test('cleanCaptionNoise strips YouTube ASR artifacts and AI client configuration toggles cleanly', () => {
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

        currentConfig.aiProvider = 'openai';
        currentConfig.aiApiKey = 'sk-test-123';
        assert.equal(isAiConfigured(currentConfig), true);

        currentConfig.aiProvider = 'gemini';
        currentConfig.aiApiKey = 'AIza-test-123';
        assert.equal(isAiConfigured(currentConfig), true);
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

test('extractSpeechClauseToCommit keeps full 2-line sentence together and only rolls over when sentence completes or exceeds 2 lines', () => {
    // Mid-sentence <= 22 words / 115 chars keeps full sentence intact without dropping early words
    const stream1 = 'yo chat what is going on today we are playing Minecraft';
    const c1 = extractSpeechClauseToCommit(stream1, 0, { isFinal: false });
    assert.equal(c1.displayText, stream1);
    assert.equal(c1.nextCommittedLen, 0);

    // Growing sentence completes cleanly on isFinal with entire sentence intact
    const stream2 = 'yo chat what is going on today we are playing Minecraft with everyone right now';
    const c2 = extractSpeechClauseToCommit(stream2, c1.nextCommittedLen, { isFinal: true });
    assert.equal(c2.displayText, stream2);
    assert.equal(c2.nextCommittedLen, stream2.length);
    assert.equal(c2.isComplete, true);

    // Punctuated first sentence followed by >= 3 words of next sentence transitions cleanly
    const twoSentences = 'First sentence is done. Now the second sentence begins';
    const c3 = extractSpeechClauseToCommit(twoSentences, 0, { isFinal: false });
    assert.equal(c3.displayText, 'Now the second sentence begins');
    assert.equal(c3.nextCommittedLen, 'First sentence is done.'.length);

    // Continuous non-stop ramble exceeding 2 lines (~115 chars / 22 words) rolls forward cleanly
    const longRamble = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo twentythree twentyfour';
    const c4 = extractSpeechClauseToCommit(longRamble, 0, { isFinal: false });
    assert.equal(c4.nextCommittedLen > 0, true);
    assert.equal(c4.displayText.length > 0, true);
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

test('parseSubtitleFile parses SRT, VTT, ASS/SSA, SBV, SUB (MicroDVD & SubViewer), LRC, TTML/DFXP, SMI, JSON3, and TXT timestamps', () => {
    // 1. SRT with HTML tags & ASS override
    const srt = '1\n00:00:01,500 --> 00:00:04,250\n<i>{\\an8}Hello</i> <b>world</b>!\n\n2\n00:00:05,000 --> 00:00:07,000\nSecond line\nHere';
    const srtCues = parseSubtitleFile(srt, 'movie.srt');
    assert.equal(srtCues.length, 2);
    assert.deepEqual(srtCues[0], { startMs: 1500, endMs: 4250, origText: 'Hello world!' });
    assert.equal(srtCues[1].origText, 'Second line Here');

    // 2. WebVTT with NOTE, STYLE, short MM:SS.mmm & settings
    const vtt = 'WEBVTT\n\nSTYLE\n::cue { color: white; }\n\nNOTE ignore me\n\n01:02.500 --> 01:05.000 align:start\n<v Alice><01:02.600>Hi <c.yellow>there</c>';
    const vttCues = parseSubtitleFile(vtt, 'clip.vtt');
    assert.equal(vttCues.length, 1);
    assert.deepEqual(vttCues[0], { startMs: 62500, endMs: 65000, origText: 'Hi there' });

    // 3. ASS / SSA with dynamic Format order & drawing skip
    const ass = '[Script Info]\nTitle: Test\n\n[Events]\nFormat: Start, End, Text\nDialogue: 0:00:10.50,0:00:13.25,{\\pos(100,200)}Line 1\\NLine 2\nDialogue: 0:00:14.00,0:00:15.00,{\\p1}m 0 0 l 10 10';
    const assCues = parseSubtitleFile(ass, 'anime.ass');
    assert.equal(assCues.length, 1);
    assert.deepEqual(assCues[0], { startMs: 10500, endMs: 13250, origText: 'Line 1 Line 2' });

    // 4. YouTube .sbv & SubViewer .sub
    const sbv = '0:00:02.100,0:00:05.400\nFirst SBV\n\n0:00:06.000,0:00:08.000\nSecond SBV';
    assert.equal(parseSubtitleFile(sbv, 'yt.sbv').length, 2);
    const subViewer = '[SUBTITLE]\n00:00:01.00,00:00:03.50\nHello[br]SubViewer';
    assert.deepEqual(parseSubtitleFile(subViewer, 'sv.sub')[0], { startMs: 1000, endMs: 3500, origText: 'Hello SubViewer' });

    // 5. MicroDVD .sub with FPS header
    const mdvd = '{1}{1}25\n{25}{75}At one to three seconds';
    assert.deepEqual(parseSubtitleFile(mdvd, 'film.sub')[0], { startMs: 1000, endMs: 3000, origText: 'At one to three seconds' });

    // 6. LRC with offset + dual tags
    const lrc = '[ti:Song]\n[offset:500]\n[00:10.00][00:30.00]Chorus line\n[00:15.00]Next line';
    const lrcCues = parseSubtitleFile(lrc, 'song.lrc');
    assert.equal(lrcCues.length, 3);
    assert.equal(lrcCues[0].startMs, 10500);
    assert.equal(lrcCues[0].endMs, 15500);

    // 7. TTML / DFXP (ticks + seconds) & SAMI
    const ttml = '<tt xmlns:ttp="http://www.w3.org/ns/ttml#parameter" ttp:tickRate="10000000"><body><div><p begin="20000000t" end="50000000t">Tick cue</p><p begin="6.5s" dur="2s">Second cue</p></div></body></tt>';
    const ttmlCues = parseSubtitleFile(ttml, 'stream.ttml');
    assert.equal(ttmlCues.length, 2);
    assert.deepEqual(ttmlCues[0], { startMs: 2000, endMs: 5000, origText: 'Tick cue' });
    assert.deepEqual(ttmlCues[1], { startMs: 6500, endMs: 8500, origText: 'Second cue' });

    const smi = '<SAMI><BODY><SYNC Start=1000><P>Korean sub</P><SYNC Start=4000><P>&nbsp;</P></BODY></SAMI>';
    assert.deepEqual(parseSubtitleFile(smi, 'drama.smi')[0], { startMs: 1000, endMs: 4000, origText: 'Korean sub' });

    // 8. Generic JSON cue array + TXT YouTube transcript timestamps
    const jsonArr = JSON.stringify([{ start: 1.5, dur: 2.5, text: 'JSON cue' }]);
    assert.deepEqual(parseSubtitleFile(jsonArr, 'subs.json')[0], { startMs: 1500, endMs: 4000, origText: 'JSON cue' });

    const txt = '[00:05] Intro line\n01:10 Second topic';
    const txtCues = parseSubtitleFile(txt, 'transcript.txt');
    assert.equal(txtCues.length, 2);
    assert.deepEqual(txtCues[0], { startMs: 5000, endMs: 15000, origText: 'Intro line' });
    assert.equal(txtCues[1].startMs, 70000);

    // 9. UTF-16LE BOM buffer decoding
    const text = '1\n00:00:01,000 --> 00:00:02,000\nXin chào';
    const utf16 = new Uint8Array(2 + text.length * 2);
    utf16[0] = 0xFF; utf16[1] = 0xFE;
    for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);
        utf16[2 + i * 2] = code & 0xFF;
        utf16[3 + i * 2] = code >> 8;
    }
    assert.equal(parseSubtitleFile(decodeSubtitleBuffer(utf16), 'vi.srt')[0].origText, 'Xin chào');
});

test('external subtitle file loads immediately, renders with exact YouTube rgba() caption setting, and can be translated', async () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevFetch = globalThis.fetch;
    const prevStorage = globalThis.localStorage;
    const prevLang = currentConfig.language;

    const captionContainer = {
        className: 'ytp-caption-window-container',
        children: [],
        style: {},
        classList: { add() {}, remove() {}, contains: () => false }
    };
    const makeEl = (tag) => ({
        tagName: tag.toUpperCase(),
        className: '',
        style: {},
        textContent: '',
        children: [],
        attrs: new Map(),
        classList: { add() {}, remove() {}, contains: () => false },
        setAttribute(k, v) { this.attrs.set(k, v); },
        getAttribute(k) { return this.attrs.get(k) || null; },
        appendChild(child) { this.children.push(child); return child; },
        replaceChildren(...nodes) { this.children = [...nodes]; },
        querySelector(sel) {
            if (sel === '.ytc-sub-overlay') return this.children.find(c => c.className.includes('ytc-sub-overlay')) || null;
            if (sel === '.ytc-sub-window') return this.children.find(c => c.className.includes('ytc-sub-window')) || null;
            if (sel === '.captions-text') return this.children.find(c => c.className.includes('captions-text')) || null;
            return null;
        },
        remove() {}
    });

    const mockVideo = { paused: false, currentTime: 2.0 };
    const mockPlayer = makeEl('div');
    mockPlayer.clientHeight = 588;
    const origQs = mockPlayer.querySelector.bind(mockPlayer);
    mockPlayer.querySelector = (sel) => (sel.includes('video') ? mockVideo : origQs(sel));

    globalThis.location = { href: 'https://www.youtube.com/watch?v=extSubTest1', pathname: '/watch', search: '?v=extSubTest1' };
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
    // Simulate YouTube newer caption display setting with 25% black background opacity
    globalThis.localStorage = {
        getItem: (key) => (key === 'yt-html5-player-modules::subtitlesModuleData::display-settings'
            ? JSON.stringify({ data: JSON.stringify({ background: '#080808', backgroundOpacity: 0.25, color: '#ffffff', fontSizeIncrement: 0 }) })
            : null)
    };
    globalThis.fetch = async (url) => {
        if (String(url).includes('translate.googleapis.com')) {
            return { ok: true, json: async () => [[['Xin chào từ tệp ngoài']]] };
        }
        throw new Error('Unexpected fetch');
    };

    try {
        clearExternalSubtitleFile();
        stopSubtitleTranslation();

        const srt = '1\n00:00:01,000 --> 00:00:05,000\nHello from external file';
        const res = loadExternalSubtitleFile(srt, 'movie_en.srt');
        assert.equal(res.ok, true);
        assert.equal(res.cueCount, 1);

        const statusAfterLoad = getSubtitleStatus();
        assert.equal(statusAfterLoad.isActive, true);
        assert.equal(statusAfterLoad.externalFile?.name, 'movie_en.srt');
        assert.equal(statusAfterLoad.externalFile?.isTranslated, false);

        // Verify rgba(8, 8, 8, 0.25) background (NO element opacity property fading the text!)
        const overlay = mockPlayer.querySelector('.ytc-sub-overlay');
        const subWin = overlay?.querySelector('.ytc-sub-window');
        const seg = subWin?.querySelector('.captions-text')?.children?.[0]?.children?.[0];
        const segStyleAttr = seg?.getAttribute('style') || '';
        assert.equal(segStyleAttr.includes('background:rgba(8, 8, 8, 0.25)'), true);
        assert.equal(/(^|;)opacity\s*:/.test(segStyleAttr), false);
        assert.equal(seg?.textContent, 'Hello from external file');

        // Translate loaded external file cleanly into Vietnamese
        const translatedOk = await startFullSubtitleTranslation({ sourceKey: 'file:movie_en.srt', targetLang: 'vi' });
        assert.equal(translatedOk, true);
        assert.equal(getSubtitleStatus().externalFile?.isTranslated, true);
        const segTrans = mockPlayer.querySelector('.ytc-sub-overlay')?.querySelector('.ytc-sub-window')?.querySelector('.captions-text')?.children?.[0]?.children?.[0];
        assert.equal(segTrans?.textContent, 'Xin chào từ tệp ngoài');

        // Replay untranslated file + clear completely
        assert.equal(replayExternalSubtitleFile(), true);
        assert.equal(getSubtitleStatus().externalFile?.isTranslated, false);
        clearExternalSubtitleFile();
        assert.equal(getSubtitleStatus().externalFile, null);
        assert.equal(getSubtitleStatus().isActive, false);

        // Check all 20 languages have sub_file_drop & sub_file_on
        for (const lang of SUPPORTED_LANGUAGES) {
            if (lang.code === 'auto') continue;
            currentConfig.language = lang.code;
            const dropTxt = t('sub_file_drop');
            const onTxt = t('sub_file_on');
            assert.equal(Boolean(dropTxt) && dropTxt !== 'sub_file_drop', true, `Missing sub_file_drop in ${lang.code}`);
            assert.equal(Boolean(onTxt) && onTxt !== 'sub_file_on', true, `Missing sub_file_on in ${lang.code}`);
        }
    } finally {
        clearExternalSubtitleFile();
        stopSubtitleTranslation();
        currentConfig.language = prevLang;
        globalThis.fetch = prevFetch;
        globalThis.localStorage = prevStorage;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('isLiveOrPostLiveDvr detects active live, post-live DVR, and rollup captions while explicit speech overrides native live CC', async () => {
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevLoc = globalThis.location;
    const prevMO = globalThis.MutationObserver;
    const prevFetch = globalThis.fetch;

    try {
        let videoData = { isLive: false, isPostLiveDvr: true };
        let ccPressed = 'false';
        let ccClicked = 0;
        let selectedTrack = null;
        const captionSegments = [{ textContent: 'Hello world.' }];
        let moCallback = null;

        const mockContainer = {
            classList: { add() {}, remove() {} },
            querySelectorAll(sel) {
                if (sel.includes('.ytp-caption-segment')) return captionSegments;
                return [];
            }
        };
        const mockCcBtn = {
            getAttribute(attr) { return attr === 'aria-pressed' ? ccPressed : ''; },
            click() { ccClicked++; ccPressed = 'true'; }
        };
        const mockPlayer = {
            classList: { add() {}, remove() {} },
            getVideoData() { return videoData; },
            getPlayerResponse() {
                return {
                    videoDetails: { videoId: 'DsT5ukdmwcs', isLiveContent: true },
                    captions: {
                        playerCaptionsTracklistRenderer: {
                            captionTracks: [{ languageCode: 'en', kind: 'asr', name: { simpleText: 'English' }, baseUrl: '' }]
                        }
                    }
                };
            },
            setOption(_m, _k, v) { selectedTrack = v; },
            querySelector(sel) {
                if (sel.includes('.ytp-subtitles-button')) return mockCcBtn;
                if (sel.includes('.ytp-caption-window-container')) return mockContainer;
                if (sel.includes('video')) return null;
                return null;
            },
            appendChild() {}
        };

        globalThis.location = { href: 'https://www.youtube.com/watch?v=DsT5ukdmwcs', pathname: '/watch', search: '?v=DsT5ukdmwcs' };
        globalThis.window = {
            location: globalThis.location,
            getComputedStyle: () => ({ display: 'block', fontSize: '18px', fontFamily: 'Roboto', color: '#fff', backgroundColor: 'rgba(8,8,8,0.75)' })
        };
        globalThis.document = {
            querySelector(sel) {
                if (sel.includes('#movie_player .ytp-caption-window-container')) return mockContainer;
                if (sel.includes('#movie_player .ytp-caption-window-rollup')) return null;
                if (sel.includes('#movie_player')) return mockPlayer;
                return null;
            },
            querySelectorAll() { return []; },
            createElement() {
                return {
                    className: '',
                    style: { setProperty() {} },
                    children: [],
                    setAttribute() {},
                    getAttribute() { return ''; },
                    replaceChildren() { this.children = []; },
                    appendChild(c) { this.children.push(c); },
                    querySelector() { return null; }
                };
            }
        };
        globalThis.MutationObserver = class {
            constructor(cb) { moCallback = cb; }
            observe() {}
            disconnect() {}
        };

        let translateCalls = 0;
        globalThis.fetch = async (url) => {
            if (String(url).includes('translate.googleapis.com')) {
                translateCalls++;
                return { ok: true, json: async () => [[['Xin chào thế giới.', 'Hello world.']]] };
            }
            return { ok: false, text: async () => '' };
        };

        // Post-live DVR detected cleanly
        assert.equal(isLiveOrPostLiveDvr(), true);

        // Active livestream with YouTube CC auto-clicks CC button & translates punctuated rollup cue immediately without 280ms starvation
        videoData = { isLive: true, isPostLiveDvr: false };
        const started = await startFullSubtitleTranslation({ sourceKey: 'en:asr', targetLang: 'vi' });
        assert.equal(started, true);
        assert.equal(ccClicked, 1);
        assert.equal(selectedTrack?.languageCode, 'en');
        assert.equal(getSubtitleStatus().status, 'live');
        assert.equal(getSubtitleStatus().sourceKey, 'en:asr');
        assert.equal(translateCalls >= 1, true);
        assert.equal(typeof moCallback, 'function');

        stopSubtitleTranslation();
    } finally {
        stopSubtitleTranslation();
        globalThis.fetch = prevFetch;
        globalThis.MutationObserver = prevMO;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('mergeYouTubeAutoTranslatedCues and ASR startFullSubtitleTranslation reuse YouTube auto-translated cues and only translate missing tail', async () => {
    // 1. Pure merge test: YouTube auto-translated hours 0..6, missed hour 7+
    const raw = [
        { startMs: 1000, endMs: 4000, origText: 'Welcome back to the stream everyone' },
        { startMs: 5000, endMs: 8000, origText: 'Today we are exploring Tokyo together' },
        { startMs: 25200000, endMs: 25204000, origText: 'Seven hours later and we are still live' }
    ];
    const ytVi = [
        { startMs: 1000, endMs: 4000, origText: 'Chào mừng mọi người quay lại buổi phát trực tiếp' },
        { startMs: 5000, endMs: 8000, origText: 'Hôm nay chúng ta cùng khám phá Tokyo' }
    ];
    const merged = mergeYouTubeAutoTranslatedCues(raw, ytVi);
    assert.equal(merged.coveredCues.length, 2);
    assert.equal(merged.coveredCues[0].origText, 'Welcome back to the stream everyone');
    assert.equal(merged.coveredCues[0].transText, 'Chào mừng mọi người quay lại buổi phát trực tiếp');
    assert.equal(merged.missingCues.length, 1);
    assert.equal(merged.missingCues[0].startMs, 25200000);

    // Sanity guard: if YouTube ignores tlang and returns identical English text, fall back to translating all cues
    const untranslated = raw.slice(0, 3).map(c => ({ ...c }));
    const fallback = mergeYouTubeAutoTranslatedCues(raw, untranslated);
    assert.equal(fallback.coveredCues.length, 0);
    assert.equal(fallback.missingCues.length, 3);

    // 2. End-to-end ASR translation calls Google Translate ONLY for the missing hour-7 cue
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevLoc = globalThis.location;
    const prevFetch = globalThis.fetch;

    try {
        const videoEl = { currentTime: 25201 };
        const mockPlayer = {
            classList: { add() {}, remove() {} },
            getVideoData() { return { isLive: false, isPostLiveDvr: false }; },
            getPlayerResponse() {
                return {
                    videoDetails: { videoId: 'speedVod999', isLiveContent: false },
                    captions: {
                        playerCaptionsTracklistRenderer: {
                            captionTracks: [{
                                languageCode: 'en',
                                kind: 'asr',
                                name: { simpleText: 'English (auto-generated)' },
                                baseUrl: 'https://www.youtube.com/api/timedtext?v=speedVod999&lang=en&kind=asr'
                            }]
                        }
                    }
                };
            },
            querySelector(sel) {
                if (sel.includes('video')) return videoEl;
                return null;
            },
            appendChild() {}
        };

        globalThis.location = { href: 'https://www.youtube.com/watch?v=speedVod999', origin: 'https://www.youtube.com', pathname: '/watch', search: '?v=speedVod999' };
        globalThis.window = {
            location: globalThis.location,
            getComputedStyle: () => ({ display: 'block', fontSize: '18px', fontFamily: 'Roboto', color: '#fff', backgroundColor: 'rgba(8,8,8,0.75)' })
        };
        globalThis.document = {
            querySelector(sel) {
                if (sel.includes('#movie_player')) return mockPlayer;
                return null;
            },
            querySelectorAll() { return []; },
            createElement() {
                return {
                    className: '',
                    style: { setProperty() {} },
                    children: [],
                    setAttribute() {},
                    getAttribute() { return ''; },
                    replaceChildren() { this.children = []; },
                    appendChild(c) { this.children.push(c); },
                    querySelector() { return null; }
                };
            }
        };

        const translatedQueries = [];
        let tlangRequested = false;
        globalThis.fetch = async (url) => {
            const s = String(url);
            if (s.includes('/api/timedtext')) {
                if (s.includes('tlang=vi')) {
                    tlangRequested = true;
                    return {
                        ok: true,
                        text: async () => JSON.stringify({
                            events: [
                                { tStartMs: 1000, dDurationMs: 3000, segs: [{ utf8: 'Chào mừng mọi người quay lại.' }] },
                                { tStartMs: 5000, dDurationMs: 3000, segs: [{ utf8: 'Hôm nay chúng ta đi Tokyo.' }] }
                            ]
                        })
                    };
                }
                return {
                    ok: true,
                    text: async () => JSON.stringify({
                        events: [
                            { tStartMs: 1000, dDurationMs: 3000, segs: [{ utf8: 'Welcome back everyone.' }] },
                            { tStartMs: 5000, dDurationMs: 3000, segs: [{ utf8: 'Today we go to Tokyo.' }] },
                            { tStartMs: 25200000, dDurationMs: 4000, segs: [{ utf8: 'Seven hours later still live.' }] }
                        ]
                    })
                };
            }
            if (s.includes('translate.googleapis.com')) {
                const q = new URL(s).searchParams.get('q') || '';
                translatedQueries.push(q);
                return { ok: true, json: async () => [[['Bảy tiếng sau vẫn đang phát trực tiếp.', q]]] };
            }
            return { ok: false, text: async () => '' };
        };

        const ok = await startFullSubtitleTranslation({ sourceKey: 'en:asr', targetLang: 'vi' });
        assert.equal(ok, true);
        assert.equal(tlangRequested, true);
        assert.deepEqual(translatedQueries, ['Seven hours later still live.']);
        assert.equal(getSubtitleStatus().cueCount, 3);
    } finally {
        stopSubtitleTranslation();
        globalThis.fetch = prevFetch;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('computeLiveCueDwellMs paces normal reading comfortably and catches up when backlog builds', () => {
    const shortNormal = computeLiveCueDwellMs('Chào mọi người!', 0);
    const longNormal = computeLiveCueDwellMs('Hôm nay chúng ta sẽ cùng nhau đi khám phá khắp thành phố Hàng Châu nhé mọi người.', 0);
    const catchUp = computeLiveCueDwellMs('Hôm nay chúng ta sẽ cùng nhau đi khám phá khắp thành phố Hàng Châu nhé mọi người.', 2);

    assert.equal(shortNormal >= 1450 && shortNormal <= 1600, true);
    assert.equal(longNormal >= 2500 && longNormal <= 2800, true);
    assert.equal(catchUp >= 950 && catchUp <= 1350, true);
    assert.equal(catchUp < longNormal, true);

    assert.deepEqual(splitTextIntoBalancedLines('Xin chào các bạn', 68), ['Xin chào các bạn']);
    const twoLines = splitTextIntoBalancedLines('Hôm nay chúng ta sẽ cùng nhau đi khám phá khắp thành phố Hàng Châu và gặp rất nhiều người bạn mới nhé mọi người.', 68);
    assert.equal(twoLines.length, 2);
    assert.equal(twoLines.every(l => l.length > 0), true);

    const longSentence = 'Hôm nay chúng ta sẽ cùng nhau đi khám phá khắp thành phố Hàng Châu và gặp rất nhiều người bạn mới nhé mọi người.';
    const early = computeProgressiveSubtitleLines(longSentence, 100, 5000);
    const mid = computeProgressiveSubtitleLines(longSentence, 2400, 5000);
    const done = computeProgressiveSubtitleLines(longSentence, 4500, 5000);
    assert.equal(early.length, 1);
    assert.equal(early[0].split(/\s+/).length < twoLines[0].split(/\s+/).length, true);
    assert.equal(mid.length, 2);
    assert.deepEqual(done, twoLines);
});
