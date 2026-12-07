// ==========================================================================
// PURE INNERTUBE REPLAY CHAT FETCHER (0 IFRAME, 0 UI COLLISION, 0 LAG)
// Lấy trực tiếp dữ liệu Live Chat Replay qua youtubei/v1/live_chat/get_live_chat_replay
// đồng bộ theo video.currentTime mà hoàn toàn không đụng vào giao diện YouTube gốc.
// ==========================================================================
import { currentConfig } from '../core/config.js';
import { t } from '../core/i18n.js';
import { nativeSetInterval, nativeClearInterval } from '../core/nativeTimers.js';
import { getPageLiveChatRenderer } from '../core/utils.js';
import { isLiveChatBotAuthor } from './botFilter.js';
import { displayChatMessage } from './chatParser.js';
import { seenMessageIds, streamerBox } from './chatState.js';
import { danmakuQueue, laneNextAvailableTime } from './danmaku.js';

const UNICODE_EMOJI_REGEX = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{200D}\u{FE0F}]/gu;

const TICK_INTERVAL_MS = 250;
const MIN_FETCH_GAP_MS = 1500;
const PREFETCH_AHEAD_MS = 8000;
const SEEK_JUMP_THRESHOLD_MS = 4000;

let active = false;
let currentVideoId = null;
let initialContinuation = '';
let nextContinuation = '';
let seekContinuation = '';
let sessionGen = 0;
let tickTimer = null;
let activeAbortController = null;
let isFetching = false;
let lastFetchAt = 0;
let lastTickMs = null;
let lastFetchedOffsetMs = -1;
let lastSeekAt = 0;
let lastSeekOffsetMs = -1;
let pendingPausedSeekFlush = false;
let replayQueue = [];
let queueCursor = 0;

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
}

export function extractReplayContinuation(renderer) {
    if (!renderer || typeof renderer !== 'object') return '';
    const conts = Array.isArray(renderer.continuations) ? renderer.continuations : [];
    for (const c of conts) {
        const token =
            c?.liveChatReplayContinuationData?.continuation ||
            c?.reloadContinuationData?.continuation ||
            c?.invalidationContinuationData?.continuation ||
            c?.timedContinuationData?.continuation;
        if (token) return token;
    }
    return '';
}

function getActiveReplayContinuation() {
    const pageRenderer = getPageLiveChatRenderer();
    const fromPage = extractReplayContinuation(pageRenderer);
    if (fromPage) return fromPage;

    if (typeof document !== 'undefined') {
        const chatFrame = document.querySelector('ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame');
        const fromFrame = extractReplayContinuation(chatFrame?.data?.liveChatRenderer);
        if (fromFrame) return fromFrame;
    }
    return '';
}

function getInnerTubeConfig() {
    let apiKey = '';
    let clientVersion = '2.20260101.00.00';
    try {
        const cfg = typeof window !== 'undefined' ? window.ytcfg : null;
        apiKey = cfg?.get?.('INNERTUBE_API_KEY') || cfg?.data_?.INNERTUBE_API_KEY || '';
        clientVersion = cfg?.get?.('INNERTUBE_CLIENT_VERSION') || cfg?.data_?.INNERTUBE_CLIENT_VERSION || clientVersion;
    } catch (e) {}
    return { apiKey, clientVersion };
}

function renderMessageRuns(runs, hideEmojis) {
    if (!Array.isArray(runs) || runs.length === 0) return { html: '', textOnly: '' };
    const htmlParts = [];
    const textParts = [];

    for (const run of runs) {
        if (!run) continue;
        if (typeof run.text === 'string') {
            const cleaned = hideEmojis ? run.text.replace(UNICODE_EMOJI_REGEX, '') : run.text;
            if (cleaned) {
                htmlParts.push(escapeHtml(cleaned));
                textParts.push(cleaned);
            }
        } else if (run.emoji && !hideEmojis) {
            const thumbs = run.emoji.image?.thumbnails;
            const url = thumbs?.[thumbs.length - 1]?.url || thumbs?.[0]?.url || '';
            const alt = run.emoji.shortcuts?.[0] || run.emoji.emojiId || '';
            if (url) {
                htmlParts.push(`<img class="emoji" src="${escapeAttr(url)}" alt="${escapeAttr(alt)}">`);
            } else if (alt) {
                htmlParts.push(escapeHtml(alt));
                textParts.push(alt);
            }
        }
    }

    return {
        html: htmlParts.join('').replace(/\s{2,}/g, ' ').trim(),
        textOnly: textParts.join('').replace(/\s{2,}/g, ' ').trim()
    };
}

function parseReplayRenderer(item, hideEmojis) {
    if (!item || typeof item !== 'object') return null;

    const textMsg = item.liveChatTextMessageRenderer;
    const paidMsg = item.liveChatPaidMessageRenderer;
    const memberMsg = item.liveChatMembershipItemRenderer;
    const stickerMsg = item.liveChatPaidStickerRenderer;

    if (stickerMsg && hideEmojis) return null;

    const renderer = textMsg || paidMsg || memberMsg || stickerMsg;
    if (!renderer) return null;

    const rawAuthor =
        renderer.authorName?.simpleText ||
        (Array.isArray(renderer.authorName?.runs) ? renderer.authorName.runs.map(r => r.text || '').join('') : '') ||
        '';
    const plainAuthor = rawAuthor.replace(/^@+/, '').trim();

    let isMod = false;
    let isOwner = false;
    let isMember = false;
    const streamerBadges = [];

    const badges = Array.isArray(renderer.authorBadges) ? renderer.authorBadges : [];
    for (const b of badges) {
        const br = b?.liveChatAuthorBadgeRenderer;
        if (!br) continue;
        const iconType = (br.icon?.iconType || '').toUpperCase();
        const label = (br.tooltip || br.accessibility?.accessibilityData?.label || '').toLowerCase();
        if (iconType === 'MODERATOR' || label.includes('moderator') || label.includes('điều hành') || label.includes('kiểm duyệt')) {
            isMod = true;
        } else if (iconType === 'OWNER' || label.includes('owner') || label.includes('chủ sở hữu')) {
            isOwner = true;
        } else if (br.customThumbnail?.thumbnails?.length) {
            isMember = true;
            const badgeUrl = br.customThumbnail.thumbnails[0]?.url || '';
            if (badgeUrl) {
                streamerBadges.push(`<span class="ytc-box-badge ytc-badge-member" title="${escapeAttr(br.tooltip || 'Hội viên')}"><img src="${escapeAttr(badgeUrl)}" alt=""></span>`);
            }
        }
    }

    if (isLiveChatBotAuthor(plainAuthor, isMod)) return null;

    if (isMod) {
        streamerBadges.unshift(`<span class="ytc-box-badge ytc-badge-mod" title="Người kiểm duyệt"><svg class="ytc-mod-icon" viewBox="0 0 16 16" width="10" height="10"><path fill="#3ea6ff" d="M8 1.5L2.5 3.8v4.2c0 3.8 2.3 7.3 5.5 8.5 3.2-1.2 5.5-4.7 5.5-8.5V3.8L8 1.5z"/></svg></span>`);
    } else if (isOwner) {
        streamerBadges.unshift(`<span class="ytc-box-badge ytc-badge-owner" title="Chủ sở hữu"><svg class="ytc-owner-icon" viewBox="0 0 16 16" width="10" height="10"><path fill="#ffd600" d="M2.5 13h11v1.5h-11zm1.2-8.5l2.8 3.5 2.5-4 2.5 4 2.8-3.5 1.7 7h-14z"/></svg></span>`);
    }

    const purchaseAmount = renderer.purchaseAmountText?.simpleText || '';
    const headerSubtext = Array.isArray(renderer.headerSubtext?.runs)
        ? renderer.headerSubtext.runs.map(r => r.text || '').join('').trim()
        : (renderer.headerSubtext?.simpleText || '');
    const isPaid = !!(purchaseAmount || headerSubtext);

    const parsedMsg = renderMessageRuns(renderer.message?.runs, hideEmojis);
    if (hideEmojis && !parsedMsg.textOnly && !isPaid) return null;

    let messageHtml = parsedMsg.html;
    if (purchaseAmount) {
        messageHtml = `<strong>[${escapeHtml(purchaseAmount)}]</strong> ${messageHtml}`.trim();
    }
    if (headerSubtext) {
        messageHtml = `<em>${escapeHtml(headerSubtext)}</em> ${messageHtml}`.trim();
    }
    if (!messageHtml && !plainAuthor) return null;

    const photoThumbs = renderer.authorPhoto?.thumbnails;
    const avatarSrc = photoThumbs?.[photoThumbs.length - 1]?.url || photoThumbs?.[0]?.url || '';
    const authorClass = isMod ? 'mod' : (isMember ? 'member' : (isOwner ? 'owner' : ''));

    return {
        id: renderer.id || '',
        author: escapeHtml(plainAuthor || 'Ẩn danh'),
        authorClass,
        avatarEl: null,
        avatarSrc,
        streamerBadgeHtml: streamerBadges.join(''),
        messageHtml: messageHtml || '...'
    };
}

/** Bóc tách mảng tin nhắn có timestamp `offsetMs` và token `nextContinuation` từ JSON `get_live_chat_replay`. */
export function parseReplayChatResponse(json, hideEmojis = !!currentConfig.hideChatEmojis) {
    const continuationObj = json?.continuationContents?.liveChatContinuation;
    const actions = Array.isArray(continuationObj?.actions) ? continuationObj.actions : [];
    const items = [];

    for (const action of actions) {
        const replayAction = action?.replayChatItemAction;
        if (!replayAction) continue;
        const offsetMs = Number(replayAction.videoOffsetTimeMsec);
        if (!Number.isFinite(offsetMs)) continue;

        const innerActions = Array.isArray(replayAction.actions) ? replayAction.actions : [];
        for (const inner of innerActions) {
            const addItem = inner?.addChatItemAction?.item;
            if (!addItem) continue;
            const payload = parseReplayRenderer(addItem, hideEmojis);
            if (payload) {
                items.push({ offsetMs, payload });
            }
        }
    }

    items.sort((a, b) => a.offsetMs - b.offsetMs);

    const nextConts = Array.isArray(continuationObj?.continuations) ? continuationObj.continuations : [];
    let nextToken = '';
    let seekToken = '';
    for (const c of nextConts) {
        if (!nextToken) {
            nextToken =
                c?.liveChatReplayContinuationData?.continuation ||
                c?.reloadContinuationData?.continuation ||
                '';
        }
        if (!seekToken && c?.playerSeekContinuationData?.continuation) {
            seekToken = c.playerSeekContinuationData.continuation;
        }
    }
    if (!nextToken && seekToken) nextToken = seekToken;

    return { items, nextContinuation: nextToken, seekContinuation: seekToken };
}

function abortInFlightFetch() {
    if (activeAbortController) {
        try { activeAbortController.abort(); } catch (e) {}
        activeAbortController = null;
    }
    isFetching = false;
}

function getWatchVideo() {
    if (typeof document === 'undefined') return null;
    const player = document.querySelector('#movie_player:not(#inline-preview-player)');
    return player?.querySelector?.('video') || null;
}

async function fetchReplayBatch(continuationToken, offsetMs, gen, isSeekBatch = false) {
    if (!continuationToken || isFetching || gen !== sessionGen || !active) return;

    const { apiKey, clientVersion } = getInnerTubeConfig();
    const url = apiKey
        ? `https://www.youtube.com/youtubei/v1/live_chat/get_live_chat_replay?key=${encodeURIComponent(apiKey)}`
        : 'https://www.youtube.com/youtubei/v1/live_chat/get_live_chat_replay';

    isFetching = true;
    lastFetchAt = Date.now();
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    activeAbortController = ctrl;

    try {
        const res = await fetch(url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            signal: ctrl ? ctrl.signal : undefined,
            body: JSON.stringify({
                context: {
                    client: {
                        clientName: 'WEB',
                        clientVersion
                    }
                },
                continuation: continuationToken,
                currentPlayerState: {
                    playerOffsetMs: String(Math.max(0, Math.floor(offsetMs)))
                }
            })
        });
        if (gen !== sessionGen || !active || !res.ok) return;

        const json = await res.json();
        if (gen !== sessionGen || !active) return;

        const { items, nextContinuation: nextToken, seekContinuation: seekToken } = parseReplayChatResponse(json, !!currentConfig.hideChatEmojis);
        if (nextToken) {
            nextContinuation = nextToken;
        } else {
            nextContinuation = '';
        }
        if (seekToken) {
            seekContinuation = seekToken;
        }

        // Lọc bỏ tin nhắn mốc 0s / quá cũ so với mốc tua (tránh reloadContinuationData trả kèm chat đầu live)
        const minAllowedOffsetMs = isSeekBatch ? Math.max(0, offsetMs - 15000) : 0;
        const filteredItems = isSeekBatch && offsetMs > 15000
            ? items.filter(it => it.offsetMs >= minAllowedOffsetMs)
            : items;

        if (filteredItems.length > 0) {
            if (isSeekBatch || replayQueue.length === 0) {
                replayQueue = filteredItems;
                queueCursor = 0;
            } else {
                // Giữ gọn queue bằng cách cắt phần đã phát
                if (queueCursor > 0) {
                    replayQueue = replayQueue.slice(queueCursor);
                    queueCursor = 0;
                }
                const lastExisting = replayQueue.length ? replayQueue[replayQueue.length - 1].offsetMs : -Infinity;
                for (const item of filteredItems) {
                    if (item.offsetMs >= lastExisting) {
                        replayQueue.push(item);
                    }
                }
            }
            lastFetchedOffsetMs = filteredItems[filteredItems.length - 1].offsetMs;
            if (isSeekBatch) {
                pendingPausedSeekFlush = true;
                const v = getWatchVideo();
                if (v) {
                    const currentNowMs = Math.max(0, Math.floor((v.currentTime || 0) * 1000));
                    flushDueMessages(currentNowMs, !!v.paused);
                }
            }
        }
    } catch (e) {
        // Bỏ qua AbortError hoặc lỗi mạng tạm thời
    } finally {
        if (activeAbortController === ctrl) activeAbortController = null;
        isFetching = false;
    }
}

function flushDueMessages(nowMs, isPaused) {
    if (queueCursor >= replayQueue.length) return;

    const due = [];
    while (queueCursor < replayQueue.length && replayQueue[queueCursor].offsetMs <= nowMs) {
        due.push(replayQueue[queueCursor]);
        queueCursor++;
    }
    if (due.length === 0) return;

    const mode = currentConfig.chatOverlay || 'off';
    if (mode === 'off') return;

    // Bỏ qua các tin quá cũ so với mốc hiện tại (chống xả tin cũ từ đầu live / trước khi tua)
    const maxAgeMs = isPaused ? 15000 : (mode === 'streamer' ? 12000 : 8000);
    const freshDue = due.filter(item => nowMs - item.offsetMs <= maxAgeMs);
    if (freshDue.length === 0) return;

    if (isPaused) {
        if (pendingPausedSeekFlush && mode === 'streamer') {
            pendingPausedSeekFlush = false;
            const recent = freshDue.slice(-6);
            recent.forEach(item => displayChatMessage(item.payload, true, { allowPaused: true }));
        }
        return;
    }

    pendingPausedSeekFlush = false;
    const isBurst = freshDue.length > 5;
    const limit = mode === 'streamer' ? 6 : 4;
    const toEmit = isBurst ? freshDue.slice(-limit) : freshDue;
    toEmit.forEach(item => displayChatMessage(item.payload, isBurst));
}

function onReplayTick() {
    if (!active || !currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') {
        stopReplayChatFetcher();
        return;
    }

    const video = getWatchVideo();
    if (!video) return;

    const nowMs = Math.max(0, Math.floor((video.currentTime || 0) * 1000));
    if (lastTickMs !== null && Math.abs(nowMs - lastTickMs) > SEEK_JUMP_THRESHOLD_MS) {
        seekReplayChatFetcher(nowMs);
        lastTickMs = nowMs;
        return;
    }
    lastTickMs = nowMs;

    flushDueMessages(nowMs, !!video.paused);

    // Tải trước lô kế tiếp khi sắp hết hàng đợi
    const remaining = replayQueue.length - queueCursor;
    const needsMore =
        !!nextContinuation &&
        !isFetching &&
        Date.now() - lastFetchAt >= MIN_FETCH_GAP_MS &&
        (remaining <= 8 || (lastFetchedOffsetMs >= 0 && nowMs >= lastFetchedOffsetMs - PREFETCH_AHEAD_MS));

    if (needsMore) {
        fetchReplayBatch(nextContinuation, nowMs, sessionGen, false);
    }
}

export function resetVisualOverlayForSeek() {
    seenMessageIds.clear();
    danmakuQueue.length = 0;
    laneNextAvailableTime.fill(0);

    if (typeof document !== 'undefined') {
        // Dọn sạch các chữ Danmaku cũ đang bay dở để không đè lên chat ở mốc tua mới
        const danmakuEl = document.getElementById('ytc-danmaku-container');
        if (danmakuEl && typeof danmakuEl.replaceChildren === 'function') {
            danmakuEl.replaceChildren();
        }
    }

    if (currentConfig.chatOverlay === 'streamer' && typeof document !== 'undefined') {
        const msgs = streamerBox?.querySelector?.('.ytc-box-messages') || document.querySelector('#ytc-streamer-box .ytc-box-messages');
        if (msgs) {
            const loading = document.createElement('div');
            loading.className = 'ytc-box-item ytc-box-loading';
            loading.style.cssText = 'padding:8px;text-align:center;color:#fff;font-size:12px;font-style:italic;';
            loading.textContent = t('chat_connecting');
            msgs.replaceChildren(loading);
        }
    }
}

export function isReplayChatFetcherActive() {
    return active;
}

export function seekReplayChatFetcher(targetOffsetMs) {
    if (!active) return false;
    // Ưu tiên playerSeekContinuationData (trả đúng mốc tua, không kèm tin nhắn 0:00 đầu live)
    const cont = seekContinuation || initialContinuation || getActiveReplayContinuation();
    if (!cont) return false;

    const video = getWatchVideo();
    const offsetMs = Number.isFinite(targetOffsetMs)
        ? Math.max(0, Math.floor(targetOffsetMs))
        : Math.max(0, Math.floor((video?.currentTime || 0) * 1000));

    // Chống gọi trùng liên tiếp (seeking + seeked hoặc tick cùng mốc)
    const now = Date.now();
    if (now - lastSeekAt < 200 && Math.abs(offsetMs - lastSeekOffsetMs) < 1500) {
        return true;
    }
    lastSeekAt = now;
    lastSeekOffsetMs = offsetMs;

    sessionGen++;
    abortInFlightFetch();
    replayQueue = [];
    queueCursor = 0;
    nextContinuation = cont;
    lastFetchedOffsetMs = -1;
    lastTickMs = offsetMs;
    pendingPausedSeekFlush = true;

    resetVisualOverlayForSeek();
    fetchReplayBatch(cont, offsetMs, sessionGen, true);
    return true;
}

export function startReplayChatFetcher(videoId) {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') {
        stopReplayChatFetcher();
        return false;
    }

    const cont = getActiveReplayContinuation();
    if (!cont) return false;

    if (active && currentVideoId === videoId && initialContinuation === cont) {
        return true;
    }

    stopReplayChatFetcher();
    active = true;
    currentVideoId = videoId || '';
    initialContinuation = cont;
    nextContinuation = cont;
    sessionGen++;

    const video = getWatchVideo();
    const offsetMs = Math.max(0, Math.floor((video?.currentTime || 0) * 1000));
    lastTickMs = offsetMs;
    pendingPausedSeekFlush = true;

    fetchReplayBatch(cont, offsetMs, sessionGen, true);

    if (tickTimer === null) {
        tickTimer = nativeSetInterval(onReplayTick, TICK_INTERVAL_MS);
    }
    return true;
}

export function stopReplayChatFetcher() {
    active = false;
    sessionGen++;
    abortInFlightFetch();
    if (tickTimer !== null) {
        nativeClearInterval(tickTimer);
        tickTimer = null;
    }
    currentVideoId = null;
    initialContinuation = '';
    nextContinuation = '';
    seekContinuation = '';
    replayQueue = [];
    queueCursor = 0;
    lastTickMs = null;
    lastFetchedOffsetMs = -1;
    lastSeekAt = 0;
    lastSeekOffsetMs = -1;
    pendingPausedSeekFlush = false;
}
