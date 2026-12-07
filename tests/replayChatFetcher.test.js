import test from 'node:test';
import assert from 'node:assert/strict';
import { currentConfig } from '../src/core/config.js';
import { seenMessageIds } from '../src/chat/chatState.js';
import {
    extractReplayContinuation,
    parseReplayChatResponse,
    startReplayChatFetcher,
    seekReplayChatFetcher,
    stopReplayChatFetcher,
    isReplayChatFetcherActive
} from '../src/chat/replayChatFetcher.js';

test('extractReplayContinuation and parseReplayChatResponse parse text, superchat, badges, emojis, bots, and nextContinuation', () => {
    const token = extractReplayContinuation({
        continuations: [{ reloadContinuationData: { continuation: 'rep_tok_1' } }]
    });
    assert.equal(token, 'rep_tok_1');

    const sampleJson = {
        continuationContents: {
            liveChatContinuation: {
                continuations: [{ liveChatReplayContinuationData: { continuation: 'rep_tok_2' } }],
                actions: [
                    {
                        replayChatItemAction: {
                            videoOffsetTimeMsec: '125000',
                            actions: [{
                                addChatItemAction: {
                                    item: {
                                        liveChatTextMessageRenderer: {
                                            id: 'msg-1',
                                            authorName: { simpleText: '@Viewer1' },
                                            authorBadges: [{
                                                liveChatAuthorBadgeRenderer: {
                                                    icon: { iconType: 'MODERATOR' },
                                                    tooltip: 'Moderator'
                                                }
                                            }],
                                            message: {
                                                runs: [
                                                    { text: 'Hello ' },
                                                    { emoji: { emojiId: ':fire:', shortcuts: [':fire:'], image: { thumbnails: [{ url: 'https://yt3.ggpht.com/fire.png' }] } } }
                                                ]
                                            }
                                        }
                                    }
                                }
                            }]
                        }
                    },
                    {
                        replayChatItemAction: {
                            videoOffsetTimeMsec: '126000',
                            actions: [{
                                addChatItemAction: {
                                    item: {
                                        liveChatTextMessageRenderer: {
                                            id: 'msg-bot',
                                            authorName: { simpleText: 'Nightbot' },
                                            authorBadges: [{
                                                liveChatAuthorBadgeRenderer: {
                                                    icon: { iconType: 'MODERATOR' },
                                                    tooltip: 'Moderator'
                                                }
                                            }],
                                            message: { runs: [{ text: 'Bot command' }] }
                                        }
                                    }
                                }
                            }]
                        }
                    },
                    {
                        replayChatItemAction: {
                            videoOffsetTimeMsec: '120000',
                            actions: [{
                                addChatItemAction: {
                                    item: {
                                        liveChatPaidMessageRenderer: {
                                            id: 'msg-paid',
                                            authorName: { simpleText: '@Supporter' },
                                            purchaseAmountText: { simpleText: '₫50,000' },
                                            message: { runs: [{ text: 'Donate!' }] }
                                        }
                                    }
                                }
                            }]
                        }
                    }
                ]
            }
        }
    };

    const parsed = parseReplayChatResponse(sampleJson, false);
    assert.equal(parsed.nextContinuation, 'rep_tok_2');
    assert.equal(parsed.items.length, 2); // Nightbot filtered out
    // Sorted ascending by offsetMs
    assert.equal(parsed.items[0].offsetMs, 120000);
    assert.equal(parsed.items[0].payload.id, 'msg-paid');
    assert.equal(parsed.items[0].payload.messageHtml.includes('₫50,000'), true);
    assert.equal(parsed.items[1].offsetMs, 125000);
    assert.equal(parsed.items[1].payload.authorClass, 'mod');
    assert.equal(parsed.items[1].payload.messageHtml.includes('<img class="emoji"'), true);

    const parsedNoEmoji = parseReplayChatResponse(sampleJson, true);
    assert.equal(parsedNoEmoji.items[1].payload.messageHtml.includes('<img class="emoji"'), false);
    assert.equal(parsedNoEmoji.items[1].payload.messageHtml, 'Hello');
});

test('startReplayChatFetcher and seekReplayChatFetcher fetch InnerTube replay JSON at seek offset without touching native chat UI', async () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const prevFetch = globalThis.fetch;
    const prevOverlay = currentConfig.chatOverlay;

    const fetchedOffsets = [];
    const fetchedContinuations = [];
    const appendedMsgs = [];
    let danmakuClearedCount = 0;
    const mockMsgBox = {
        children: [],
        querySelector: () => null,
        replaceChildren(...nodes) {
            appendedMsgs.length = 0;
            this.children.length = 0;
            nodes.forEach(n => { appendedMsgs.push(n); this.children.push(n); });
        },
        appendChild(el) {
            appendedMsgs.push(el);
            this.children.push(el);
        }
    };
    const mockDanmakuEl = {
        replaceChildren() { danmakuClearedCount++; }
    };

    const mockVideo = { paused: false, currentTime: 120 };
    const flexyData = {
        currentVideoEndpoint: { watchEndpoint: { videoId: 'FisMc08ycSo' } },
        contents: {
            twoColumnWatchNextResults: {
                conversationBar: {
                    liveChatRenderer: {
                        isReplay: true,
                        continuations: [{ reloadContinuationData: { continuation: 'init_replay_tok' } }]
                    }
                }
            }
        }
    };

    globalThis.location = { href: 'https://www.youtube.com/watch?v=FisMc08ycSo', pathname: '/watch', search: '?v=FisMc08ycSo' };
    globalThis.window = {
        location: globalThis.location,
        ytInitialData: flexyData,
        ytcfg: { get: (k) => (k === 'INNERTUBE_API_KEY' ? 'test_key' : '2.20260101.00.00') }
    };
    globalThis.document = {
        createElement: (tag) => ({
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            textContent: '',
            innerHTML: '',
            children: [],
            appendChild() {},
            replaceChildren() {},
            remove() {}
        }),
        getElementById: (id) => {
            if (id === 'ytc-streamer-box') return { style: {}, querySelector: () => mockMsgBox };
            if (id === 'ytc-danmaku-container') return mockDanmakuEl;
            return null;
        },
        querySelector: (sel) => {
            if (sel === 'ytd-watch-flexy') return { getAttribute: () => 'FisMc08ycSo', data: flexyData };
            if (sel.includes('#movie_player')) return { querySelector: (s) => (s === 'video' ? mockVideo : null) };
            if (sel.includes('.ytc-box-messages')) return mockMsgBox;
            return null;
        },
        querySelectorAll: () => []
    };
    globalThis.fetch = async (_url, opts) => {
        const body = JSON.parse(opts.body);
        const offsetMs = Number(body.currentPlayerState.playerOffsetMs);
        fetchedOffsets.push(offsetMs);
        fetchedContinuations.push(body.continuation);
        const msgId = offsetMs >= 600000 ? 'msg-min10' : 'msg-min2';
        return {
            ok: true,
            json: async () => ({
                continuationContents: {
                    liveChatContinuation: {
                        continuations: [
                            { liveChatReplayContinuationData: { continuation: `next_${offsetMs}` } },
                            { playerSeekContinuationData: { continuation: `seek_tok_${offsetMs}` } }
                        ],
                        actions: [
                            // Stale 0s message that reloadContinuationData sometimes leaks on seek
                            {
                                replayChatItemAction: {
                                    videoOffsetTimeMsec: '0',
                                    actions: [{
                                        addChatItemAction: {
                                            item: {
                                                liveChatTextMessageRenderer: {
                                                    id: 'msg-0s-stale',
                                                    authorName: { simpleText: '@EarlyViewer' },
                                                    message: { runs: [{ text: 'First!' }] }
                                                }
                                            }
                                        }
                                    }]
                                }
                            },
                            {
                                replayChatItemAction: {
                                    videoOffsetTimeMsec: String(offsetMs),
                                    actions: [{
                                        addChatItemAction: {
                                            item: {
                                                liveChatTextMessageRenderer: {
                                                    id: msgId,
                                                    authorName: { simpleText: '@Tester' },
                                                    message: { runs: [{ text: `Chat at ${offsetMs}` }] }
                                                }
                                            }
                                        }
                                    }]
                                }
                            }
                        ]
                    }
                }
            })
        };
    };

    try {
        stopReplayChatFetcher();
        seenMessageIds.clear();
        currentConfig.chatOverlay = 'streamer';

        assert.equal(startReplayChatFetcher('FisMc08ycSo'), true);
        assert.equal(isReplayChatFetcherActive(), true);
        await new Promise(r => setTimeout(r, 30));
        assert.deepEqual(fetchedOffsets, [120000]);
        assert.equal(seenMessageIds.has('msg-min2'), true);
        assert.equal(seenMessageIds.has('msg-0s-stale'), false);

        // Seek to minute 10 (600s) -> must use playerSeekContinuationData, clear Danmaku DOM, and drop 0s stale messages
        mockVideo.currentTime = 600;
        assert.equal(seekReplayChatFetcher(600000), true);
        await new Promise(r => setTimeout(r, 30));
        assert.deepEqual(fetchedOffsets, [120000, 600000]);
        assert.equal(fetchedContinuations[1], 'seek_tok_120000');
        assert.equal(danmakuClearedCount >= 1, true);
        assert.equal(seenMessageIds.has('msg-min2'), false);
        assert.equal(seenMessageIds.has('msg-0s-stale'), false);
        assert.equal(seenMessageIds.has('msg-min10'), true);
    } finally {
        stopReplayChatFetcher();
        assert.equal(isReplayChatFetcherActive(), false);
        currentConfig.chatOverlay = prevOverlay;
        globalThis.fetch = prevFetch;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
        globalThis.window = prevWin;
    }
});
