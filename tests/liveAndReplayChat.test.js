import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { currentConfig } from '../src/core/config.js';
import {
    extractVideoIdFromUrl,
    getPageLiveChatRenderer,
    hasLiveChatReplaySupport,
    hasLiveOrChatSupport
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
import {
    getReplayChatUiPolicy,
    openNativeChatForReplayOverlay,
    findNativeChatCloseButton,
    autoCollapseNativeChatIfOpen,
    hasAutoCollapsedChatForCurrentVideo,
    isNonChatPanelOpenInFullscreen,
    syncNativeChatState,
    handleReplaySeekStart,
    handleReplaySeekComplete,
    requestExistingMessages,
    resetChatCollapseState
} from '../src/chat/chatObserver.js';
import { danmakuQueue, preserveDanmakuAnimations } from '../src/chat/danmaku.js';
import { seenMessageIds } from '../src/chat/chatState.js';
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

test('getReplayChatUiPolicy keeps replay overlay completely decoupled from native YouTube chat UI & fullscreen panels', () => {
    assert.deepEqual(
        getReplayChatUiPolicy({
            overlayActive: true,
            isReplay: true,
            isFullscreen: false,
            hideNativeLiveChat: true,
            userOpenedInFs: false,
            userClosedReplayNative: false
        }),
        { keepReplayFrameAlive: false, hideReplayNativeUi: false }
    );

    assert.deepEqual(
        getReplayChatUiPolicy({
            overlayActive: true,
            isReplay: true,
            isFullscreen: true,
            hideNativeLiveChat: false,
            userOpenedInFs: false,
            userClosedReplayNative: false
        }),
        { keepReplayFrameAlive: false, hideReplayNativeUi: false }
    );

    // CSS must never collapse #panels-full-bleed-container or override fullscreen panel widths with width: auto
    const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
    assert.equal(css.includes('html[data-ytc-chat-hidden="true"] ytd-watch-flexy[fullscreen] #panels-full-bleed-container'), false);
    assert.equal(css.includes('html.ytc-hide-replay-native-chat #panels-full-bleed-container'), false);
    assert.equal(css.includes('ytc-fs-nonchat-panel'), false);
});

test('hasLiveOrChatSupport and hasLiveChatReplaySupport distinguish no-chat VODs, replay VODs, premieres, and upcoming streams', () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;

    const createDom = ({ videoId, pathname = '/watch', search = `?v=${videoId}`, isLive = false, isPostLiveDvr = false, flexyData = null, teaserBtn = null, chatFrameEl = null } = {}) => {
        globalThis.location = { href: `https://www.youtube.com${pathname}${search}`, pathname, search };
        globalThis.window = { ytInitialData: flexyData };
        const player = { getVideoData: () => ({ video_id: videoId, isLive, isPostLiveDvr }) };
        const flexy = flexyData ? { getAttribute: (k) => (k === 'video-id' ? videoId : null), data: flexyData } : null;
        globalThis.document = {
            documentElement: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
            body: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
            querySelector(sel) {
                if (sel.includes('#movie_player')) return player;
                if (sel === 'ytd-watch-flexy') return flexy;
                if (sel.includes('ytd-live-chat-frame')) return chatFrameEl;
                if (sel.includes('#teaser-carousel')) return teaserBtn;
                return null;
            },
            querySelectorAll() { return []; }
        };
    };

    try {
        // 1. Old live VOD WITHOUT live chat (XX3wIdAyIEc): availabilityMessage + isPostLiveDvr + collapsed empty shell
        const collapsedEmptyShell = {
            hasAttribute: (a) => a === 'collapsed',
            collapsed: true,
            querySelector: () => ({ disabled: false, getClientRects: () => [] })
        };
        createDom({
            videoId: 'XX3wIdAyIEc',
            isPostLiveDvr: true,
            chatFrameEl: collapsedEmptyShell,
            flexyData: {
                currentVideoEndpoint: { watchEndpoint: { videoId: 'XX3wIdAyIEc' } },
                contents: {
                    twoColumnWatchNextResults: {
                        conversationBar: {
                            conversationBarRenderer: {
                                availabilityMessage: { messageRenderer: { text: { runs: [{ text: 'Disabled' }] } } }
                            }
                        }
                    }
                }
            }
        });
        assert.equal(hasLiveChatReplaySupport(), false);
        assert.equal(hasLiveOrChatSupport(), false);

        // Even on /live/<id> URL, no-chat archived VOD stays disabled
        globalThis.location = { href: 'https://www.youtube.com/live/XX3wIdAyIEc', pathname: '/live/XX3wIdAyIEc', search: '' };
        assert.equal(hasLiveOrChatSupport(), false);

        // 2. Old live VOD WITH Replay Chat (FisMc08ycSo): isReplay: true + reloadContinuationData
        createDom({
            videoId: 'FisMc08ycSo',
            isPostLiveDvr: true,
            flexyData: {
                currentVideoEndpoint: { watchEndpoint: { videoId: 'FisMc08ycSo' } },
                contents: {
                    twoColumnWatchNextResults: {
                        conversationBar: {
                            liveChatRenderer: {
                                isReplay: true,
                                initialDisplayState: 'LIVE_CHAT_DISPLAY_STATE_EXPANDED',
                                continuations: [{ reloadContinuationData: { continuation: 'replay_reload_tok' } }]
                            }
                        }
                    }
                }
            }
        });
        assert.equal(hasLiveChatReplaySupport(), true);
        assert.equal(hasLiveOrChatSupport(), true);

        // 3. Finished Premiere WITH collapsed Replay Chat (6-SBO5VRlOw)
        createDom({
            videoId: '6-SBO5VRlOw',
            isPostLiveDvr: false,
            flexyData: {
                currentVideoEndpoint: { watchEndpoint: { videoId: '6-SBO5VRlOw' } },
                contents: {
                    twoColumnWatchNextResults: {
                        conversationBar: {
                            liveChatRenderer: {
                                isReplay: true,
                                initialDisplayState: 'LIVE_CHAT_DISPLAY_STATE_COLLAPSED',
                                continuations: [{ reloadContinuationData: { continuation: 'premiere_tok' } }]
                            }
                        }
                    }
                }
            }
        });
        assert.equal(hasLiveChatReplaySupport(), true);
        assert.equal(hasLiveOrChatSupport(), true);

        // 4. Upcoming Stream (FWJVFJXMqPU): liveChatRenderer without isReplay
        createDom({
            videoId: 'FWJVFJXMqPU',
            isLive: true,
            isPostLiveDvr: false,
            flexyData: {
                currentVideoEndpoint: { watchEndpoint: { videoId: 'FWJVFJXMqPU' } },
                contents: {
                    twoColumnWatchNextResults: {
                        conversationBar: {
                            liveChatRenderer: {
                                initialDisplayState: 'LIVE_CHAT_DISPLAY_STATE_EXPANDED',
                                continuations: [{ reloadContinuationData: { continuation: 'upcoming_tok' } }]
                            }
                        }
                    }
                }
            }
        });
        assert.equal(hasLiveChatReplaySupport(), false);
        assert.equal(hasLiveOrChatSupport(), true);

        // 5. Regular VOD (no conversationBar, not live)
        createDom({ videoId: 'regularVod1', isLive: false, isPostLiveDvr: false, flexyData: { currentVideoEndpoint: { watchEndpoint: { videoId: 'regularVod1' } } } });
        assert.equal(hasLiveChatReplaySupport(), false);
        assert.equal(hasLiveOrChatSupport(), false);
    } finally {
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('openNativeChatForReplayOverlay expands premiere teaser button and stops after attempt cap', () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevOverlay = currentConfig.chatOverlay;
    const prevNow = Date.now;

    let teaserClicks = 0;
    let fakeNow = 10000;
    Date.now = () => fakeNow;

    const flexyData = {
        currentVideoEndpoint: { watchEndpoint: { videoId: '6-SBO5VRlOw' } },
        contents: {
            twoColumnWatchNextResults: {
                conversationBar: {
                    liveChatRenderer: {
                        isReplay: true,
                        continuations: [{ reloadContinuationData: { continuation: 'prem_tok' } }]
                    }
                }
            }
        }
    };
    const teaserBtn = {
        disabled: false,
        getClientRects: () => [{ width: 120, height: 36 }],
        click: () => { teaserClicks++; }
    };
    const collapsedFrame = {
        hasAttribute: (a) => a === 'collapsed',
        collapsed: true,
        querySelector: () => null,
        removeAttribute() {}
    };

    globalThis.location = { href: 'https://www.youtube.com/watch?v=6-SBO5VRlOw', pathname: '/watch', search: '?v=6-SBO5VRlOw' };
    globalThis.window = { location: globalThis.location, ytInitialData: flexyData, dispatchEvent() {} };
    globalThis.document = {
        fullscreenElement: null,
        documentElement: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        body: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        querySelector(sel) {
            if (sel === 'ytd-watch-flexy') return { getAttribute: () => '6-SBO5VRlOw', data: flexyData };
            if (sel.includes('#teaser-carousel')) return teaserBtn;
            if (sel.includes('ytd-live-chat-frame')) return collapsedFrame;
            if (sel.includes('#movie_player')) return { getVideoData: () => ({ video_id: '6-SBO5VRlOw', isLive: false }) };
            return null;
        },
        querySelectorAll() { return []; }
    };

    try {
        resetChatCollapseState();
        currentConfig.chatOverlay = 'danmaku';

        // Attempt 1 triggers teaser click
        assert.equal(openNativeChatForReplayOverlay(true), true);
        assert.equal(teaserClicks, 1);

        // Within cooldown: does not re-click
        fakeNow += 500;
        assert.equal(openNativeChatForReplayOverlay(true), true);
        assert.equal(teaserClicks, 1);

        // Attempts 2 & 3 allowed after cooldown; attempt 4+ blocked by MAX_REPLAY_OPEN_ATTEMPTS
        fakeNow += 3000;
        assert.equal(openNativeChatForReplayOverlay(true), true);
        assert.equal(teaserClicks, 2);

        fakeNow += 3000;
        assert.equal(openNativeChatForReplayOverlay(true), true);
        assert.equal(teaserClicks, 3);

        fakeNow += 3000;
        assert.equal(openNativeChatForReplayOverlay(true), false);
        assert.equal(teaserClicks, 3);
    } finally {
        resetChatCollapseState();
        currentConfig.chatOverlay = prevOverlay;
        Date.now = prevNow;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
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

test('autoCollapseNativeChatIfOpen waits for visible close control on Replay and clicks iframe #close-button', () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevHide = currentConfig.hideNativeLiveChat;
    const prevOverlay = currentConfig.chatOverlay;

    let closeClicks = 0;
    let iframeCloseBtn = null;
    const attrs = new Set();
    const hiddenShowHideBtn = { offsetParent: null, disabled: false, getClientRects: () => [] };
    const visibleChatIframe = {
        offsetParent: {},
        getClientRects: () => [{ width: 340, height: 590 }],
        getBoundingClientRect: () => ({ height: 590 }),
        contentDocument: {
            querySelector: (sel) => (sel.includes('#close-button') ? iframeCloseBtn : null)
        }
    };
    const replayRenderer = {
        isReplay: true,
        continuations: [{ reloadContinuationData: { continuation: 'rep1' } }]
    };
    const chatFrame = {
        data: { liveChatRenderer: replayRenderer },
        hasAttribute: (k) => attrs.has(k),
        setAttribute: (k) => attrs.add(k),
        removeAttribute: (k) => attrs.delete(k),
        collapsed: false,
        querySelector: (sel) => {
            if (sel.includes('iframe#chatframe')) return visibleChatIframe;
            if (sel.includes('#show-hide-button')) return hiddenShowHideBtn;
            return null;
        }
    };

    globalThis.location = { href: 'https://www.youtube.com/watch?v=FisMc08ycSo', pathname: '/watch', search: '?v=FisMc08ycSo' };
    globalThis.window = { location: globalThis.location, ytInitialData: null, dispatchEvent() {} };
    globalThis.document = {
        fullscreenElement: null,
        documentElement: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        body: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        querySelector: (sel) => {
            if (sel === 'ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame') return chatFrame;
            return null;
        },
        querySelectorAll: (sel) => (sel.includes('iframe#chatframe') ? [visibleChatIframe] : [])
    };

    try {
        resetChatCollapseState();
        currentConfig.hideNativeLiveChat = true;
        currentConfig.chatOverlay = 'off';

        // Phase 1: #chatframe body is still open and #close-button inside iframe is not hydrated yet ->
        // does NOT falsely lock hasAutoCollapsedChatForCurrentVideo = true
        assert.equal(autoCollapseNativeChatIfOpen(), false);
        assert.equal(hasAutoCollapsedChatForCurrentVideo, false);

        // Phase 2: YouTube re-opens collapsed attr, #close-button inside #chatframe renders visible ->
        // clicks real #close-button and confirms collapse
        attrs.delete('collapsed');
        chatFrame.collapsed = false;
        iframeCloseBtn = { offsetParent: {}, click: () => { closeClicks++; } };
        assert.equal(autoCollapseNativeChatIfOpen(), true);
        assert.equal(closeClicks, 1);
        assert.equal(hasAutoCollapsedChatForCurrentVideo, true);
    } finally {
        resetChatCollapseState();
        currentConfig.hideNativeLiveChat = prevHide;
        currentConfig.chatOverlay = prevOverlay;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('handleReplaySeekStart snapshots old nodes, clears stale overlay queue, and refreshes post-seek minute messages', async () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevOverlay = currentConfig.chatOverlay;

    const createChatNode = (id, author, text) => ({
        nodeType: 1,
        id,
        classList: { contains: () => false },
        getAttribute: () => null,
        querySelector(sel) {
            if (sel === '#author-name') return { textContent: author };
            if (sel === '#message') return { innerHTML: text, textContent: text };
            return null;
        },
        querySelectorAll: () => []
    });

    const min2Node = createChatNode('m2-1', '@user2', 'minute 2 chat');
    const min10Node = createChatNode('m10-1', '@user10', 'minute 10 chat');
    let iframeChatNodes = [min2Node];

    const appendedMsgs = [];
    const mockMsgBox = {
        children: [],
        querySelector: () => null,
        replaceChildren(...nodes) {
            appendedMsgs.length = 0;
            this.children.length = 0;
            nodes.forEach(n => {
                appendedMsgs.push(n);
                this.children.push(n);
            });
        },
        appendChild(el) {
            appendedMsgs.push(el);
            this.children.push(el);
        }
    };
    const flexyData = {
        currentVideoEndpoint: { watchEndpoint: { videoId: 'FisMc08ycSo' } },
        contents: {
            twoColumnWatchNextResults: {
                conversationBar: {
                    liveChatRenderer: {
                        isReplay: true,
                        continuations: [{ reloadContinuationData: { continuation: 'rep1' } }]
                    }
                }
            }
        }
    };

    const mockPlayer = {
        offsetWidth: 960,
        offsetHeight: 540,
        getVideoData: () => ({ video_id: 'FisMc08ycSo', isLive: false }),
        querySelector: (sel) => (sel === 'video' ? { paused: true, currentTime: 600 } : null),
        appendChild() {}
    };

    globalThis.location = { href: 'https://www.youtube.com/watch?v=FisMc08ycSo', pathname: '/watch', search: '?v=FisMc08ycSo' };
    globalThis.window = { location: globalThis.location, ytInitialData: flexyData, innerWidth: 1280, innerHeight: 800 };
    globalThis.document = {
        createElement: (tag) => ({
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            textContent: '',
            innerHTML: '',
            children: [],
            querySelector: (s) => (s === '.ytc-box-messages' ? mockMsgBox : null),
            querySelectorAll: () => [],
            addEventListener() {},
            appendChild() {},
            replaceChildren() {},
            remove() {}
        }),
        getElementById: (id) => (id === 'ytc-streamer-box' ? { style: {}, querySelector: () => mockMsgBox } : null),
        documentElement: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        body: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        querySelector: (sel) => {
            if (sel === 'ytd-watch-flexy') return { getAttribute: () => 'FisMc08ycSo', data: flexyData };
            if (sel.includes('#movie_player')) return mockPlayer;
            if (sel.includes('.ytc-box-messages')) return mockMsgBox;
            return null;
        },
        querySelectorAll: (sel) => (sel.includes('yt-live-chat-text-message-renderer') ? iframeChatNodes : [])
    };

    try {
        resetChatCollapseState();
        currentConfig.chatOverlay = 'streamer';
        seenMessageIds.add('m2-1');
        danmakuQueue.push({ id: 'old', messageHtml: 'stale' });

        // 1. Seek starts at minute 2 -> clears queue & seenMessageIds, snapshots min2Node
        assert.equal(handleReplaySeekStart(), true);
        assert.equal(danmakuQueue.length, 0);
        assert.equal(seenMessageIds.has('m2-1'), false);

        // Before YouTube replaces DOM, minute-2 nodes are ignored
        assert.equal(requestExistingMessages({ ignoreNodes: new WeakSet([min2Node]), allowPaused: true, skipRetries: true }), false);

        // 2. YouTube repopulates minute 10 node after seek; even while temporarily paused, streamer box refreshes
        iframeChatNodes = [min10Node];
        handleReplaySeekComplete();
        await new Promise(r => setTimeout(r, 420));
        assert.equal(seenMessageIds.has('m10-1'), true);
        assert.equal(mockMsgBox.children.length > 0, true);
    } finally {
        resetChatCollapseState();
        currentConfig.chatOverlay = prevOverlay;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('openNativeChatForReplayOverlay clicks hidden #teaser-carousel button and audio-only badge scales via container queries', () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevOverlay = currentConfig.chatOverlay;
    const prevHide = currentConfig.hideNativeLiveChat;

    let teaserClicks = 0;
    const flexyData = {
        currentVideoEndpoint: { watchEndpoint: { videoId: 'FisMc08ycSo' } },
        contents: {
            twoColumnWatchNextResults: {
                conversationBar: {
                    liveChatRenderer: {
                        isReplay: true,
                        continuations: [{ reloadContinuationData: { continuation: 'rep_tok' } }]
                    }
                }
            }
        }
    };
    // Hidden by ytc-hide-replay-native-chat (0 rects, offsetParent null) and located outside #chat-container
    const hiddenTeaserBtn = {
        disabled: false,
        offsetParent: null,
        hasAttribute: () => false,
        getAttribute: () => null,
        getClientRects: () => [],
        click: () => { teaserClicks++; }
    };
    const emptyShellFrame = {
        hasAttribute: () => false,
        collapsed: false,
        querySelector: (sel) => (sel === 'iframe#chatframe' ? { src: '' } : null),
        removeAttribute() {}
    };

    globalThis.location = { href: 'https://www.youtube.com/watch?v=FisMc08ycSo', pathname: '/watch', search: '?v=FisMc08ycSo' };
    globalThis.window = { location: globalThis.location, ytInitialData: flexyData, dispatchEvent() {} };
    globalThis.document = {
        fullscreenElement: null,
        documentElement: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        body: { setAttribute() {}, removeAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } },
        querySelector(sel) {
            if (sel === 'ytd-watch-flexy') return { getAttribute: () => 'FisMc08ycSo', data: flexyData };
            if (sel.includes('#teaser-carousel button')) return hiddenTeaserBtn;
            if (sel.includes('ytd-live-chat-frame')) return emptyShellFrame;
            if (sel.includes('#movie_player')) return { getVideoData: () => ({ video_id: 'FisMc08ycSo', isLive: false }) };
            return null;
        },
        querySelectorAll: () => []
    };

    try {
        resetChatCollapseState();
        currentConfig.hideNativeLiveChat = true;
        currentConfig.chatOverlay = 'danmaku';
        assert.equal(openNativeChatForReplayOverlay(true), true);
        assert.equal(teaserClicks, 1);

        const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
        const audioBlock = css.slice(css.indexOf('#ytc-audio-only-badge'), css.indexOf('TẮT CHIA ĐOẠN VIDEO'));
        assert.equal(audioBlock.includes('container-type: inline-size;'), true);
        assert.equal(audioBlock.includes('cqi'), true);
        assert.equal(audioBlock.includes('ytp-player-minimized'), true);
    } finally {
        resetChatCollapseState();
        currentConfig.chatOverlay = prevOverlay;
        currentConfig.hideNativeLiveChat = prevHide;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('syncNativeChatState never hides fullscreen comments on normal VODs or when comments panel is open on live streams', () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevHide = currentConfig.hideNativeLiveChat;
    const prevOverlay = currentConfig.chatOverlay;

    const rootAttrs = new Map();
    const rootClasses = new Set();
    let expandedPanels = [];
    let flexyData = null;

    globalThis.location = { href: 'https://www.youtube.com/watch?v=regularVid9', pathname: '/watch', search: '?v=regularVid9' };
    globalThis.window = { location: globalThis.location, ytInitialData: null, dispatchEvent() {} };
    globalThis.document = {
        fullscreenElement: {},
        documentElement: {
            setAttribute: (k, v) => rootAttrs.set(k, v),
            removeAttribute: (k) => rootAttrs.delete(k),
            classList: {
                toggle: (c, f) => (f ? rootClasses.add(c) : rootClasses.delete(c)),
                remove: (c) => rootClasses.delete(c),
                add: (c) => rootClasses.add(c)
            }
        },
        body: {
            setAttribute() {},
            removeAttribute() {},
            classList: { toggle() {}, remove() {}, add() {} }
        },
        querySelector: (sel) => {
            if (sel === 'ytd-watch-flexy') return flexyData ? { getAttribute: () => 'regularVid9', data: flexyData } : null;
            if (sel.includes('#movie_player')) return { getVideoData: () => ({ video_id: 'regularVid9', isLive: false }), querySelector: () => null };
            return null;
        },
        querySelectorAll: (sel) => (sel.includes('ytd-engagement-panel-section-list-renderer') ? expandedPanels : [])
    };

    try {
        resetChatCollapseState();
        currentConfig.hideNativeLiveChat = true;
        currentConfig.chatOverlay = 'off';

        // 1. Normal VOD (no live chat) in fullscreen: must NEVER set data-ytc-chat-hidden="true"
        syncNativeChatState();
        assert.equal(rootAttrs.get('data-ytc-chat-hidden'), undefined);

        // 2. Live stream in fullscreen with Comments panel open: must yield #panels-full-bleed-container
        flexyData = {
            currentVideoEndpoint: { watchEndpoint: { videoId: 'regularVid9' } },
            contents: {
                twoColumnWatchNextResults: {
                    conversationBar: {
                        liveChatRenderer: { continuations: [{ reloadContinuationData: { continuation: 'live_tok' } }] }
                    }
                }
            }
        };
        expandedPanels = [{ getAttribute: (k) => (k === 'target-id' ? 'engagement-panel-comments-section' : null) }];
        assert.equal(isNonChatPanelOpenInFullscreen(), true);
        syncNativeChatState();
        assert.equal(rootAttrs.get('data-ytc-chat-hidden'), undefined);
        assert.equal(rootClasses.has('ytc-fs-nonchat-panel'), true);

        // 3. Even when Comments panel closes on a live stream, data-ytc-chat-hidden stays unset
        // so native Live Chat / Comments fullscreen buttons remain 100% under YouTube's control
        expandedPanels = [];
        syncNativeChatState();
        assert.equal(rootAttrs.get('data-ytc-chat-hidden'), undefined);
        assert.equal(rootClasses.has('ytc-fs-nonchat-panel'), false);

        // 4. In Fullscreen, autoCollapseNativeChatIfOpen must never close user-opened Live Chat or Comments,
        // and findNativeChatCloseButton must never match unscoped #close-button on non-chat panels
        assert.equal(autoCollapseNativeChatIfOpen(), false);
        assert.equal(findNativeChatCloseButton(), null);
    } finally {
        resetChatCollapseState();
        currentConfig.hideNativeLiveChat = prevHide;
        currentConfig.chatOverlay = prevOverlay;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});

test('preserveDanmakuAnimations restores animation progress on reparent/zoom and container queries keep subtitle/danmaku smooth', () => {
    const prevDoc = globalThis.document;
    let removedExpired = false;
    const now = Date.now();
    const activeAnim = { currentTime: 0 };
    const activeItem = {
        _ytcSpawnAt: now - 3200,
        style: {},
        getAnimations: () => [activeAnim],
        remove() {}
    };
    const expiredItem = {
        _ytcSpawnAt: now - 9000,
        style: {},
        getAnimations: () => [],
        remove() { removedExpired = true; }
    };
    globalThis.document = {
        getElementById: (id) => (id === 'ytc-danmaku-container' ? { children: [activeItem, expiredItem] } : null)
    };
    try {
        preserveDanmakuAnimations();
        assert.equal(removedExpired, true);
        assert.equal(activeAnim.currentTime >= 3100 && activeAnim.currentTime <= 3400, true);

        const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
        assert.equal(css.includes('font-size: 18px;'), true);
        assert.equal(css.includes('font-size: 25px !important;'), true);
        assert.equal(css.includes('calc(max(12px, min(3.6cqh, 2.025cqw)) * var(--ytc-sub-font-scale, 1))'), true);
    } finally {
        globalThis.document = prevDoc;
    }
});
