import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { currentConfig } from '../src/core/config.js';
import {
    extractVideoIdFromUrl,
    getPageLiveChatRenderer,
    hasLiveChatReplaySupport
} from '../src/core/utils.js';
import {
    patchResponse,
    isLiveDvrPatchedVideo,
    clearLiveDvrPatchedVideos
} from '../src/player/liveDvr.js';
import {
    hasExplicitLiveTimestamp,
    resolveLiveEdgeTime,
    shouldSnapOnInitialEntry,
    snapToLive
} from '../src/player/autoLive.js';
import { getReplayChatUiPolicy } from '../src/chat/chatObserver.js';
import { createUpdateReturnWatcher } from '../src/ui/notifier.js';

test('liveDvr leaves DVR-enabled under-12h live streams untouched and preserves serverPlaybackStartConfig', () => {
    const prevDvr = currentConfig.unlockLiveDvr;
    clearLiveDvrPatchedVideos();
    currentConfig.unlockLiveDvr = true;
    try {
        const nativeDvrResponse = {
            videoDetails: { videoId: 'liveNative1', isLive: true, isLiveDvrEnabled: true },
            playerConfig: {
                mediaCommonConfig: {
                    useServerDrivenAbr: true,
                    serverPlaybackStartConfig: { enable: true }
                }
            },
            streamingData: {
                serverAbrStreamingUrl: 'https://example.com/sabr',
                hlsManifestUrl: 'https://example.com/hls.m3u8'
            }
        };
        assert.equal(patchResponse(nativeDvrResponse), false);
        assert.equal(nativeDvrResponse.playerConfig.mediaCommonConfig.useServerDrivenAbr, true);
        assert.equal(nativeDvrResponse.playerConfig.mediaCommonConfig.serverPlaybackStartConfig.enable, true);
        assert.equal(nativeDvrResponse.streamingData.serverAbrStreamingUrl, 'https://example.com/sabr');
        assert.equal(isLiveDvrPatchedVideo('liveNative1'), false);

        const lockedResponse = [{
            playerResponse: {
                videoDetails: { videoId: 'liveLocked1', isLive: true, isLiveDvrEnabled: false },
                playerConfig: {
                    mediaCommonConfig: {
                        useServerDrivenAbr: true,
                        serverPlaybackStartConfig: { enable: true }
                    }
                },
                streamingData: {
                    serverAbrStreamingUrl: 'https://example.com/sabr',
                    dashManifestUrl: 'https://example.com/dash.mpd'
                }
            }
        }];
        assert.equal(patchResponse(lockedResponse), true);
        assert.equal(lockedResponse[0].playerResponse.videoDetails.isLiveDvrEnabled, true);
        assert.equal(lockedResponse[0].playerResponse.playerConfig.mediaCommonConfig.useServerDrivenAbr, false);
        assert.equal(lockedResponse[0].playerResponse.playerConfig.mediaCommonConfig.serverPlaybackStartConfig.enable, true);
        assert.equal(lockedResponse[0].playerResponse.streamingData.serverAbrStreamingUrl, undefined);
        assert.equal(isLiveDvrPatchedVideo('liveLocked1'), true);
    } finally {
        currentConfig.unlockLiveDvr = prevDvr;
        clearLiveDvrPatchedVideos();
    }
});

test('autoLive detects timestamps, resolves live edge, and never calls seekToStreamTime(Infinity)', () => {
    assert.equal(hasExplicitLiveTimestamp('https://www.youtube.com/watch?v=abc12345678&t=90s'), true);
    assert.equal(hasExplicitLiveTimestamp('https://www.youtube.com/live/abc12345678?start=30'), true);
    assert.equal(hasExplicitLiveTimestamp('https://www.youtube.com/live/abc12345678#t=15'), true);
    assert.equal(hasExplicitLiveTimestamp('https://www.youtube.com/watch?v=abc12345678'), false);

    const mockVideo = {
        currentTime: 2,
        seekable: { length: 1, start: () => 0, end: () => 1800 }
    };
    assert.equal(resolveLiveEdgeTime({}, mockVideo), 1800);
    assert.equal(resolveLiveEdgeTime({ getDuration: () => 950 }, null), 950);

    assert.equal(shouldSnapOnInitialEntry({
        autoLiveSync: false,
        isPatchedDvr: true,
        atLiveEdge: false,
        hasExplicitTimestamp: false,
        userIsRewound: false,
        delay: 1798,
        currentTime: 2,
        seekableSpan: 1800
    }), true);

    assert.equal(shouldSnapOnInitialEntry({
        autoLiveSync: true,
        isPatchedDvr: false,
        atLiveEdge: false,
        hasExplicitTimestamp: true,
        userIsRewound: false,
        delay: 180,
        currentTime: 5,
        seekableSpan: 300
    }), false);

    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    let seekToArgs = null;
    let seekToStreamTimeCalled = false;
    globalThis.location = { pathname: '/watch' };
    globalThis.document = { querySelector: () => null };
    try {
        const player = {
            getVideoData: () => ({ isLive: true, isPostLiveDvr: false }),
            seekToStreamTime: () => { seekToStreamTimeCalled = true; },
            seekTo: (...args) => { seekToArgs = args; },
            querySelector: (sel) => (sel === 'video' ? mockVideo : null)
        };
        snapToLive(player);
        assert.equal(seekToStreamTimeCalled, false);
        assert.deepEqual(seekToArgs, [1799.5, true]);
    } finally {
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
    }
});

test('utils ignores stale ytInitialData across SPA navigation and detects replay via flexy data or iframe window href', () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;

    globalThis.location = { href: 'https://www.youtube.com/watch?v=FisMc08ycSo', pathname: '/watch', search: '?v=FisMc08ycSo' };
    globalThis.window = {
        ytInitialData: {
            currentVideoEndpoint: { watchEndpoint: { videoId: '18LYH40wv3Y' } },
            contents: {
                twoColumnWatchNextResults: {
                    conversationBar: {
                        liveChatRenderer: {
                            continuations: [{ reloadContinuationData: { continuation: 'live_old' } }]
                        }
                    }
                }
            }
        }
    };
    const replayFlexy = {
        getAttribute: (k) => (k === 'video-id' ? 'FisMc08ycSo' : null),
        data: {
            currentVideoEndpoint: { watchEndpoint: { videoId: 'FisMc08ycSo' } },
            contents: {
                twoColumnWatchNextResults: {
                    conversationBar: {
                        liveChatRenderer: {
                            continuations: [{ liveChatReplayContinuationData: { continuation: 'replay_new' } }]
                        }
                    }
                }
            }
        }
    };
    globalThis.document = {
        querySelector: (sel) => {
            if (sel === 'ytd-watch-flexy') return replayFlexy;
            return null;
        },
        querySelectorAll: () => []
    };

    try {
        assert.equal(extractVideoIdFromUrl('https://www.youtube.com/live/FisMc08ycSo'), 'FisMc08ycSo');
        const renderer = getPageLiveChatRenderer();
        assert.equal(renderer?.continuations?.[0]?.liveChatReplayContinuationData?.continuation, 'replay_new');
        assert.equal(hasLiveChatReplaySupport(), true);

        // Even when flexy data lacks continuation and iframe has no HTML src attr,
        // contentWindow.location.href still reveals /live_chat_replay.
        replayFlexy.data = null;
        const noSrcReplayFrame = {
            getAttribute: () => null,
            src: '',
            contentWindow: { location: { href: 'https://www.youtube.com/live_chat_replay?continuation=abc' } }
        };
        globalThis.document.querySelectorAll = (sel) => (sel.includes('iframe#chatframe') ? [noSrcReplayFrame] : []);
        assert.equal(hasLiveChatReplaySupport(), true);
    } finally {
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('getReplayChatUiPolicy hides native replay UI in background portal without black fullscreen column', () => {
    // Hidden native chat + replay overlay: hide native panel everywhere while keeping replay iframe alive
    assert.deepEqual(
        getReplayChatUiPolicy({
            overlayActive: true,
            isReplay: true,
            isFullscreen: false,
            hideNativeLiveChat: true,
            userOpenedInFs: false,
            userClosedReplayNative: false
        }),
        { keepReplayFrameAlive: true, hideReplayNativeUi: true }
    );

    // Fullscreen replay overlay without hideNativeLiveChat still hides huge right panel unless user opened it
    assert.deepEqual(
        getReplayChatUiPolicy({
            overlayActive: true,
            isReplay: true,
            isFullscreen: true,
            hideNativeLiveChat: false,
            userOpenedInFs: false,
            userClosedReplayNative: false
        }),
        { keepReplayFrameAlive: true, hideReplayNativeUi: true }
    );

    // Fullscreen user explicitly opened native chat while hideNativeLiveChat is OFF
    assert.deepEqual(
        getReplayChatUiPolicy({
            overlayActive: true,
            isReplay: true,
            isFullscreen: true,
            hideNativeLiveChat: false,
            userOpenedInFs: true,
            userClosedReplayNative: false
        }),
        { keepReplayFrameAlive: true, hideReplayNativeUi: false }
    );

    // CSS collapses panels-full-bleed-container width to 0 and expands player-full-bleed-container to 100%
    const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
    assert.equal(css.includes('html[data-ytc-chat-hidden="true"] ytd-watch-flexy[fullscreen] #panels-full-bleed-container'), true);
    assert.equal(css.includes('html.ytc-hide-replay-native-chat #panels-full-bleed-container'), true);
    assert.equal(css.includes('html.ytc-hide-replay-native-chat ytd-live-chat-frame#chat #chatframe'), true);
});

test('createUpdateReturnWatcher reloads on both blur/focus popup return and visibilitychange tab return', async () => {
    const createMockTarget = () => {
        const listeners = new Map();
        return {
            addEventListener(type, fn) {
                if (!listeners.has(type)) listeners.set(type, new Set());
                listeners.get(type).add(fn);
            },
            removeEventListener(type, fn) {
                listeners.get(type)?.delete(fn);
            },
            emit(type) {
                for (const fn of [...(listeners.get(type) || [])]) fn();
            }
        };
    };

    // Case 1: Tampermonkey popup window causes blur -> focus without visibilityState ever turning hidden
    const win1 = createMockTarget();
    const doc1 = {
        ...createMockTarget(),
        visibilityState: 'visible',
        hasFocus: () => true
    };
    let reloadCount1 = 0;
    const stop1 = createUpdateReturnWatcher({
        win: win1,
        doc: doc1,
        onReload: () => { reloadCount1++; },
        minAwayMs: 25,
        reloadDelayMs: 20,
        expireMs: 5000
    });
    try {
        win1.emit('blur');
        await new Promise(r => setTimeout(r, 40));
        win1.emit('focus');
        await new Promise(r => setTimeout(r, 50));
        assert.equal(reloadCount1, 1);
    } finally {
        stop1();
    }

    // Case 2: Standard tab switch hidden -> visible
    const win2 = createMockTarget();
    const doc2 = {
        ...createMockTarget(),
        visibilityState: 'visible',
        hasFocus: () => false
    };
    let reloadCount2 = 0;
    const stop2 = createUpdateReturnWatcher({
        win: win2,
        doc: doc2,
        onReload: () => { reloadCount2++; },
        minAwayMs: 25,
        reloadDelayMs: 20,
        expireMs: 5000
    });
    try {
        doc2.visibilityState = 'hidden';
        doc2.emit('visibilitychange');
        await new Promise(r => setTimeout(r, 40));
        doc2.visibilityState = 'visible';
        doc2.hasFocus = () => true;
        doc2.emit('visibilitychange');
        await new Promise(r => setTimeout(r, 50));
        assert.equal(reloadCount2, 1);
    } finally {
        stop2();
    }
});
