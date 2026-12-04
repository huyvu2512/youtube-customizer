import test from 'node:test';
import assert from 'node:assert/strict';
import { currentConfig } from '../src/core/config.js';
import { scheduleApplyQuality } from '../src/features/qualityManager.js';

function createMockVideo({ readyState = 1, currentTime = 0, paused = false } = {}) {
    const listeners = new Map();
    return {
        tagName: 'VIDEO',
        readyState,
        currentTime,
        paused,
        buffered: { length: 0, start: () => 0, end: () => 0 },
        addEventListener(type, fn) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type).add(fn);
        },
        removeEventListener(type, fn) {
            listeners.get(type)?.delete(fn);
        },
        emit(type) {
            for (const fn of [...(listeners.get(type) || [])]) fn();
        },
        closest(sel) {
            return sel.includes('#movie_player') ? {} : null;
        }
    };
}

test('scheduleApplyQuality pre-seeds localStorage and applies target at readyState=1 without waiting for 1.5s buffer', async () => {
    const prevPref = currentConfig.preferredQuality;
    const prevAudio = currentConfig.audioOnlyMode;
    const prevWin = globalThis.window;
    const prevDoc = globalThis.document;
    const prevLS = globalThis.localStorage;

    const storage = new Map();
    globalThis.localStorage = {
        setItem: (k, v) => storage.set(k, v),
        getItem: (k) => storage.get(k) ?? null,
        removeItem: (k) => storage.delete(k)
    };

    const video = createMockVideo({ readyState: 1, currentTime: 0, paused: false });
    let appliedRange = null;
    let appliedQuality = null;
    let seekCalls = [];
    const player = {
        getVideoData: () => ({ video_id: 'vod2minVid1', isLive: false, isPostLiveDvr: false }),
        getAvailableQualityLevels: () => ['hd2160', 'hd1440', 'hd1080', 'hd720', 'medium'],
        getPlaybackQuality: () => 'medium',
        setPlaybackQualityRange: (min, max) => { appliedRange = [min, max]; },
        setPlaybackQuality: (q) => { appliedQuality = q; },
        seekTo: (t, allow) => {
            seekCalls.push([t, allow]);
            video.currentTime = t;
        },
        querySelector: (sel) => (sel.includes('video') ? video : null)
    };

    const listeners = new Map();
    const loc = { href: 'https://www.youtube.com/watch?v=vod2minVid1', pathname: '/watch', search: '?v=vod2minVid1' };
    globalThis.window = {
        location: loc,
        addEventListener(type, fn) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type).add(fn);
        }
    };
    globalThis.document = {
        getElementById: (id) => (id === 'movie_player' ? player : null),
        querySelector: (sel) => (sel.includes('movie_player') ? player : null),
        addEventListener(type, fn) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type).add(fn);
        }
    };

    try {
        currentConfig.preferredQuality = '1440p';
        currentConfig.audioOnlyMode = false;

        scheduleApplyQuality();

        // LocalStorage pre-seeded synchronously before waiting for video playback
        const seeded = JSON.parse(storage.get('yt-player-quality'));
        assert.equal(JSON.parse(seeded.data).quality, 1440);

        await new Promise(r => setTimeout(r, 90));
        assert.deepEqual(appliedRange, ['hd1440', 'hd1440']);
        assert.equal(appliedQuality, 'hd1440');
        assert.equal(seekCalls.length, 0);

        // Simulate 2K buffering stall causing video clock to drift to 5.2s before playing event settles
        video.currentTime = 5.2;
        video.emit('playing');
        assert.deepEqual(seekCalls, [[0, true]]);
        assert.equal(video.currentTime, 0);

        // One-shot guard does not fire twice on subsequent playing events
        video.currentTime = 4.0;
        video.emit('playing');
        assert.equal(seekCalls.length, 1);
    } finally {
        currentConfig.preferredQuality = prevPref;
        currentConfig.audioOnlyMode = prevAudio;
        globalThis.window = prevWin;
        globalThis.document = prevDoc;
        globalThis.localStorage = prevLS;
    }
});

test('scheduleApplyQuality startup drift guard never rewinds Watch History resume, explicit timestamps, or Live streams', async () => {
    const prevPref = currentConfig.preferredQuality;
    const prevAudio = currentConfig.audioOnlyMode;
    const prevWin = globalThis.window;
    const prevDoc = globalThis.document;
    const prevLS = globalThis.localStorage;

    globalThis.localStorage = { setItem() {}, getItem: () => null, removeItem() {} };

    let seekCalls = 0;
    const videoResume = createMockVideo({ readyState: 1, currentTime: 48, paused: false });
    const playerResume = {
        getVideoData: () => ({ video_id: 'resumeVid11', isLive: false }),
        getAvailableQualityLevels: () => ['hd1440', 'hd1080', 'medium'],
        getPlaybackQuality: () => 'medium',
        setPlaybackQualityRange() {},
        setPlaybackQuality() {},
        seekTo() { seekCalls++; },
        querySelector: () => videoResume
    };

    const loc = { href: 'https://www.youtube.com/watch?v=resumeVid11', pathname: '/watch', search: '?v=resumeVid11' };
    globalThis.window = { location: loc, addEventListener() {} };
    globalThis.document = {
        getElementById: () => playerResume,
        querySelector: () => playerResume,
        addEventListener() {}
    };

    try {
        currentConfig.preferredQuality = '1440p';
        currentConfig.audioOnlyMode = false;

        // Note: initialTime = 48s (> 1.2s Watch History resume) -> never reset to 0
        scheduleApplyQuality();
        await new Promise(r => setTimeout(r, 90));
        videoResume.emit('playing');
        assert.equal(seekCalls, 0);
    } finally {
        currentConfig.preferredQuality = prevPref;
        currentConfig.audioOnlyMode = prevAudio;
        globalThis.window = prevWin;
        globalThis.document = prevDoc;
        globalThis.localStorage = prevLS;
    }
});
