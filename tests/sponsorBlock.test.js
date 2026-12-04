import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { currentConfig, DEFAULT_CONFIG } from '../src/core/config.js';
import { t, SUPPORTED_LANGUAGES } from '../src/core/i18n.js';
import {
    DEFAULT_SPONSOR_CATEGORIES,
    extractWatchVideoIdFromUrl,
    computeSha256Prefix,
    normalizeSponsorSegmentsPayload,
    computeSponsorBarSegments,
    evaluateSponsorPlayback,
    fetchSponsorSegments,
    renderSponsorTimeline,
    stopSponsorBlock
} from '../src/optimization/sponsorBlock.js';
import { showToast } from '../src/core/utils.js';

test('extractWatchVideoIdFromUrl parses Watch, Live, and Shorts IDs safely', () => {
    assert.equal(extractWatchVideoIdFromUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'), 'dQw4w9WgXcQ');
    assert.equal(extractWatchVideoIdFromUrl('https://www.youtube.com/live/18LYH40wv3Y?si=test'), '18LYH40wv3Y');
    assert.equal(extractWatchVideoIdFromUrl('https://www.youtube.com/shorts/AbCdEfGhIjK?feature=share'), 'AbCdEfGhIjK');
    assert.equal(extractWatchVideoIdFromUrl('https://www.youtube.com/'), '');
});

test('computeSha256Prefix returns 4 lowercase hex characters for privacy-preserving lookup', async () => {
    const prefix = await computeSha256Prefix('dQw4w9WgXcQ', 4);
    assert.equal(typeof prefix, 'string');
    assert.match(prefix, /^[0-9a-f]{4}$/);
});

test('normalizeSponsorSegmentsPayload handles hash-prefix responses and direct responses', () => {
    const hashPayload = [
        { videoID: 'otherVideo1', segments: [{ segment: [1, 5], category: 'sponsor', UUID: 'u0' }] },
        {
            videoID: 'dQw4w9WgXcQ',
            segments: [
                { segment: [45, 60], category: 'outro', actionType: 'skip', UUID: 'u2' },
                { segment: [10, 22], category: 'sponsor', actionType: 'skip', UUID: 'u1' },
                { segment: [25, 25], category: 'intro', actionType: 'skip', UUID: 'bad' }
            ]
        }
    ];
    const normalized = normalizeSponsorSegmentsPayload(hashPayload, 'dQw4w9WgXcQ');
    assert.equal(normalized.length, 2);
    assert.equal(normalized[0].uuid, 'u1');
    assert.equal(normalized[1].uuid, 'u2');

    const directNormalized = normalizeSponsorSegmentsPayload([
        { segment: [5, 12], category: 'selfpromo', actionType: 'mute', UUID: 'm1' }
    ], 'dQw4w9WgXcQ');
    assert.equal(directNormalized.length, 1);
    assert.equal(directNormalized[0].actionType, 'mute');
});

test('evaluateSponsorPlayback skips once per cooldown and toggles mute/unmute accurately', () => {
    const segs = [
        { start: 10, end: 25, category: 'sponsor', actionType: 'skip', uuid: 's1' },
        { start: 40, end: 50, category: 'selfpromo', actionType: 'mute', uuid: 'm1' }
    ];
    const cooldown = new Map();

    const skipAct = evaluateSponsorPlayback(12, segs, { mutedUuid: null, cooldownMap: cooldown, now: 1000 });
    assert.equal(skipAct?.type, 'skip');
    assert.equal(skipAct?.segment.uuid, 's1');

    cooldown.set('s1', 3500);
    const suppressedAct = evaluateSponsorPlayback(12, segs, { mutedUuid: null, cooldownMap: cooldown, now: 2000 });
    assert.equal(suppressedAct, null);

    const muteAct = evaluateSponsorPlayback(42, segs, { mutedUuid: null, cooldownMap: cooldown, now: 5000 });
    assert.equal(muteAct?.type, 'mute');
    assert.equal(muteAct?.segment.uuid, 'm1');

    const stayMuted = evaluateSponsorPlayback(45, segs, { mutedUuid: 'm1', cooldownMap: cooldown, now: 5000 });
    assert.equal(stayMuted, null);

    const unmuteAct = evaluateSponsorPlayback(51, segs, { mutedUuid: 'm1', cooldownMap: cooldown, now: 5000 });
    assert.equal(unmuteAct?.type, 'unmute');
});

test('fetchSponsorSegments queries hash-prefix URL and caches empty 404 results cleanly', async () => {
    const prevEnabled = currentConfig.sponsorBlock;
    const prevFetch = globalThis.fetch;
    let calls = 0;
    let lastUrl = '';

    globalThis.fetch = async (url) => {
        calls++;
        lastUrl = String(url);
        return { ok: false, status: 404, json: async () => [] };
    };

    try {
        currentConfig.sponsorBlock = true;
        const first = await fetchSponsorSegments('TestVid1234');
        const second = await fetchSponsorSegments('TestVid1234');
        assert.deepEqual(first, []);
        assert.deepEqual(second, []);
        assert.equal(calls, 1);
        assert.match(lastUrl, /\/api\/skipSegments\/[0-9a-f]{4}\?/);
    } finally {
        currentConfig.sponsorBlock = prevEnabled;
        globalThis.fetch = prevFetch;
    }
});

test('sponsorBlock defaults off, sits in Filter tab, and translates across all 20 languages', () => {
    assert.equal(DEFAULT_CONFIG.sponsorBlock, false);

    const prevLang = currentConfig.language;
    try {
        for (const lang of SUPPORTED_LANGUAGES) {
            if (lang.code === 'auto') continue;
            currentConfig.language = lang.code;
            for (const key of ['sponsor_block', 'sb_skipped', 'sb_muted', 'perf_paused', 'perf_measuring', 'perf_unsupported', 'audio_only_active_title', 'audio_only_active_sub', 'btn_close']) {
                const value = t(key);
                assert.notEqual(value, key);
                assert.ok(value.length > 0);
            }
        }
    } finally {
        currentConfig.language = prevLang;
    }

    const audioSrc = fs.readFileSync(new URL('../src/optimization/audioOnly.js', import.meta.url), 'utf8');
    const panelSrc = fs.readFileSync(new URL('../src/ui/panel.js', import.meta.url), 'utf8');
    const chatObsSrc = fs.readFileSync(new URL('../src/chat/chatObserver.js', import.meta.url), 'utf8');
    const filterStart = panelSrc.indexOf('id="ytc-pane-filter"');
    const playerStart = panelSrc.indexOf('id="ytc-pane-player"');
    const sbPos = panelSrc.indexOf('data-toggle="sponsorBlock"', filterStart);
    assert.equal(audioSrc.includes('.innerHTML'), false);
    assert.equal(panelSrc.includes('langMenu.innerHTML'), false);
    assert.equal(chatObsSrc.includes('danmaku.innerHTML ='), false);
    assert.equal(chatObsSrc.includes('msgs.innerHTML ='), false);
    assert.ok(filterStart !== -1 && playerStart > filterStart);
    assert.ok(sbPos > filterStart && sbPos < playerStart);
});

test('sponsorBlock defaults to sponsor-only category, computes yellow timeline segments, and omits bottom toasts', async () => {
    assert.deepEqual(DEFAULT_SPONSOR_CATEGORIES, ['sponsor']);

    const bars = computeSponsorBarSegments([
        { uuid: 'a', category: 'sponsor', actionType: 'skip', start: 0, end: 10 },
        { uuid: 'b', category: 'sponsor', actionType: 'skip', start: 199.8, end: 205 }
    ], 200);
    assert.equal(bars.length, 2);
    assert.equal(bars[0].leftPct, 0);
    assert.equal(bars[0].widthPct, 5);
    assert.ok(bars[1].leftPct > 99);
    assert.ok(bars[1].leftPct + bars[1].widthPct <= 100);

    const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
    assert.equal(css.includes('.ytc-sb-bar'), true);
    assert.equal(css.includes('#ffd600'), true);
    assert.equal(css.includes('#ytc-toast-notification'), false);

    const sbSrc = fs.readFileSync(new URL('../src/optimization/sponsorBlock.js', import.meta.url), 'utf8');
    const panelSrc = fs.readFileSync(new URL('../src/ui/panel.js', import.meta.url), 'utf8');
    assert.equal(sbSrc.includes('showToast('), false);
    assert.equal(panelSrc.includes('showToast('), false);

    // showToast remains a silent no-op without creating DOM nodes
    const prevDoc = globalThis.document;
    let appended = 0;
    globalThis.document = {
        body: { appendChild() { appended++; } },
        getElementById: () => null,
        createElement: () => ({ id: '', classList: { add() {}, remove() {} } }),
        querySelectorAll: () => []
    };
    try {
        showToast('silent test');
        assert.equal(appended, 0);
        renderSponsorTimeline();
        stopSponsorBlock();
    } finally {
        globalThis.document = prevDoc;
    }
});
