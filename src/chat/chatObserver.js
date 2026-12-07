// ==========================================================================
// CHAT OBSERVER, BACKGROUND SYNC & IFRAME CONTROLLER
// ==========================================================================
import { currentConfig } from '../core/config.js';
import { t } from '../core/i18n.js';
import {
    nativeSetTimeout,
    nativeClearTimeout,
    nativeSetInterval,
    nativeClearInterval
} from '../core/nativeTimers.js';
import { whenElement, hasLiveOrChatSupport, hasLiveChatReplaySupport, getPageLiveChatRenderer, rafThrottle } from '../core/utils.js';
import {
    chatOverlayInitialized,
    setChatOverlayInitialized,
    danmakuContainer,
    streamerBox,
    seenMessageIds,
    isNativeChatHiddenByScript,
    setNativeChatHiddenState,
    syncPlayerFullscreenSize,
    ensureChatOverlayContainers,
    removeChatOverlayContainers
} from './chatState.js';
import { getBackgroundChatRetryAction } from './backgroundChatRetry.js';
import { applyChatBoxPos, showInitialBox, setupChatBoxInteractions, disconnectChatBoxObservers } from './streamerBox.js';
import {
    danmakuQueue,
    laneNextAvailableTime,
    setLastDanmakuSpawnTime,
    setLastSpawnedLane,
    startDanmakuScheduler,
    stopDanmakuScheduler,
    preserveDanmakuAnimations
} from './danmaku.js';
import { extractMessageData, displayChatMessage } from './chatParser.js';
import {
    startReplayChatFetcher,
    stopReplayChatFetcher,
    seekReplayChatFetcher,
    resetVisualOverlayForSeek,
    isReplayChatFetcherActive
} from './replayChatFetcher.js';

export let userManuallyOpenedChat = false;
export let hasAutoCollapsedChatForCurrentVideo = false;

export function setUserManuallyOpenedChat(v) {
    userManuallyOpenedChat = v;
    try { window.userManuallyOpenedChat = v; } catch (e) {}
}

export function setHasAutoCollapsedChatForCurrentVideo(v) {
    hasAutoCollapsedChatForCurrentVideo = v;
    try { window.hasAutoCollapsedChatForCurrentVideo = v; } catch (e) {}
}

export function getReplayChatUiPolicy() {
    // Replay chat chạy độc lập hoàn toàn qua InnerTube API (replayChatFetcher),
    // không bao giờ chiếm dụng hay ẩn khung Live Chat / #panels-full-bleed-container của YouTube gốc.
    return { keepReplayFrameAlive: false, hideReplayNativeUi: false };
}

function isReplayChatOverlayActive() {
    return !!(currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off' && hasLiveChatReplaySupport());
}

function isReplayKeepAliveActive() {
    return false;
}

let chatAutoCloseObserver = null;
let chatAutoCloseTimeout = null;
let autoCloseDebounceTimer = null;
let replayNativeOpenRequestedVideoId = null;
let replayNativeOpenRequestedAt = 0;
let replayNativeOpenAttempts = 0;
let replayNativeClosedByUser = false;
let lastReplayHiddenUiState = null;
let chatSessionGen = 0;
const MAX_REPLAY_OPEN_ATTEMPTS = 3;
const REPLAY_OPEN_COOLDOWN_MS = 2500;
const sessionTimeouts = new Set();
const observedChatDocs = new WeakSet();
const unavailableChatVideoIds = new Set();
let activeObservedChatItems = null;
let preSeekDomNodes = new WeakSet();
const seekRefreshTimers = new Set();
let replaySeekGen = 0;
let replayMessagesDisplayedSinceSeek = 0;
let pendingReplayPlaybackRefresh = false;

function clearSeekRefreshTimers() {
    replaySeekGen++;
    for (const id of seekRefreshTimers) {
        nativeClearTimeout(id);
    }
    seekRefreshTimers.clear();
}

function clearSessionTimeouts() {
    chatSessionGen++;
    for (const id of sessionTimeouts) {
        nativeClearTimeout(id);
    }
    sessionTimeouts.clear();
}

function scheduleSessionTimeout(fn, delay) {
    const gen = chatSessionGen;
    const id = nativeSetTimeout(() => {
        sessionTimeouts.delete(id);
        if (gen !== chatSessionGen) return;
        fn();
    }, delay);
    sessionTimeouts.add(id);
    return id;
}

function isPlayerFullscreen() {
    return !!(document.fullscreenElement || document.querySelector('#movie_player.ytp-fullscreen'));
}

function syncReplayNativeChatPresentation() {
    try { window.ytcKeepReplayFrameAlive = false; } catch (e) {}
    const root = document.documentElement;
    const body = document.body;
    root?.removeAttribute('data-ytc-replay-bg');
    body?.removeAttribute('data-ytc-replay-bg');
    root?.classList.remove('ytc-hide-replay-native-chat', 'ytc-fs-nonchat-panel');
    body?.classList.remove('ytc-hide-replay-native-chat', 'ytc-fs-nonchat-panel');
    lastReplayHiddenUiState = false;
}

export function resetChatCollapseState() {
    clearSessionTimeouts();
    clearSeekRefreshTimers();
    stopReplayChatFetcher();
    setUserManuallyOpenedChat(false);
    setHasAutoCollapsedChatForCurrentVideo(false);
    replayNativeOpenRequestedVideoId = null;
    replayNativeOpenRequestedAt = 0;
    replayNativeOpenAttempts = 0;
    replayNativeClosedByUser = false;
    activeObservedChatItems = null;
    preSeekDomNodes = new WeakSet();
    replayMessagesDisplayedSinceSeek = 0;
    pendingReplayPlaybackRefresh = false;
    try { window.ytcKeepReplayFrameAlive = false; } catch (e) {}
    document.documentElement?.removeAttribute('data-ytc-replay-bg');
    document.body?.removeAttribute('data-ytc-replay-bg');
    document.documentElement?.classList.remove('ytc-hide-replay-native-chat');
    document.body?.classList.remove('ytc-hide-replay-native-chat');
    document.documentElement?.classList.remove('ytc-fs-nonchat-panel');
    document.body?.classList.remove('ytc-fs-nonchat-panel');
    lastReplayHiddenUiState = null;

    if (chatAutoCloseObserver) {
        chatAutoCloseObserver.disconnect();
        chatAutoCloseObserver = null;
    }
    if (chatAutoCloseTimeout) {
        nativeClearTimeout(chatAutoCloseTimeout);
        chatAutoCloseTimeout = null;
    }
    if (autoCloseDebounceTimer) {
        nativeClearTimeout(autoCloseDebounceTimer);
        autoCloseDebounceTimer = null;
    }
}

// Chặn sớm dữ liệu InnerTube ngay từ khi YouTube tải trang để khung chat khởi tạo ở trạng thái đóng
// Kể cả video Live Replay khi chưa bật Overlay của script (khi đang bật Overlay Replay sẽ giữ sống để đọc chat)
function hookInnerTubeDataForChat(data) {
    if (!currentConfig.hideNativeLiveChat || userManuallyOpenedChat || isReplayKeepAliveActive()) return;
    try {
        const watchNext = data?.contents?.twoColumnWatchNextResults ||
                          data?.response?.contents?.twoColumnWatchNextResults ||
                          data?.contents?.singleColumnWatchNextResults ||
                          data?.response?.contents?.singleColumnWatchNextResults;
        const conversationBar = watchNext?.conversationBar;
        const liveChatRenderer = conversationBar?.liveChatRenderer || conversationBar?.conversationBarRenderer?.liveChatRenderer;
        if (liveChatRenderer) {
            liveChatRenderer.initialDisplayState = 'LIVE_CHAT_DISPLAY_STATE_COLLAPSED';
            const toggleButtonRenderer = liveChatRenderer.showHideButton?.toggleButtonRenderer;
            if (toggleButtonRenderer) {
                toggleButtonRenderer.isToggled = false;
            }
        }
    } catch (e) {}
}

if (typeof window !== 'undefined' && window.self === window.top && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('yt-page-data-fetched', (evt) => {
        hookInnerTubeDataForChat(evt.detail?.pageData);
        if (currentConfig.hideNativeLiveChat && !userManuallyOpenedChat && !isReplayKeepAliveActive()) {
            autoCollapseNativeChatIfOpen();
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 50);
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 200);
        }
    });

    document.addEventListener('yt-page-data-updated', () => {
        if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
        syncReplayNativeChatPresentation();
        if (currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off') {
            ensureBackgroundLiveChat();
        } else if (currentConfig.hideNativeLiveChat && !userManuallyOpenedChat && !isReplayKeepAliveActive()) {
            autoCollapseNativeChatIfOpen();
        }
    });

    document.addEventListener('yt-navigate-finish', () => {
        clearSeekRefreshTimers();
        replayNativeOpenRequestedVideoId = null;
        replayNativeOpenRequestedAt = 0;
        replayNativeOpenAttempts = 0;
        replayNativeClosedByUser = false;
        activeObservedChatItems = null;
        preSeekDomNodes = new WeakSet();
        replayMessagesDisplayedSinceSeek = 0;
        pendingReplayPlaybackRefresh = false;
        syncReplayNativeChatPresentation();
        if (currentConfig.hideNativeLiveChat && !userManuallyOpenedChat && !isReplayKeepAliveActive()) {
            autoCollapseNativeChatIfOpen();
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 100);
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 300);
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 800);
        }
    });

    if (window.ytInitialData) {
        hookInnerTubeDataForChat(window.ytInitialData);
    }
}

export function findNativeChatCloseButton() {
    // 1. Kiểm tra trên top window (engagement panel header hoặc live chat header)
    const topSelectors = [
        // ytd-live-chat-frame (khung chat chính khi đang mở)
        'ytd-live-chat-frame:not([collapsed]) #show-hide-button yt-button-shape button',
        'ytd-live-chat-frame:not([collapsed]) #show-hide-button button',
        'ytd-live-chat-frame:not([collapsed]) #show-hide-button ytd-button-renderer button',
        'ytd-live-chat-frame:not([collapsed]) #show-hide-button ytd-toggle-button-renderer button',
        'ytd-live-chat-frame:not([collapsed]) #show-hide-button',
        'ytd-live-chat-frame:not([collapsed]) #collapse-button button',
        'ytd-live-chat-frame:not([collapsed]) #collapse-button yt-button-shape button',
        'ytd-live-chat-frame:not([collapsed]) #close-button button',
        'ytd-live-chat-frame:not([collapsed]) [aria-label*="Ẩn cuộc trò chuyện" i]',
        'ytd-live-chat-frame:not([collapsed]) [aria-label*="Ẩn trò chuyện" i]',
        'ytd-live-chat-frame:not([collapsed]) [aria-label*="Thu gọn" i]',
        'ytd-live-chat-frame:not([collapsed]) [aria-label*="Hide chat" i]',
        'ytd-live-chat-frame:not([collapsed]) [aria-label*="Collapse" i]',

        // Engagement panels (khi mở dạng panel)
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] #visibility-button button',
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] #close-button button',
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] [aria-label*="Đóng" i]',
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] [aria-label*="Close" i]',
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] [aria-label*="Ẩn" i]',
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"] [aria-label*="Hide" i]',
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i] #visibility-button button',
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i] #close-button button',
        '#panels-full-bleed-container [target-id*="chat" i] #visibility-button button',
        '#panels-full-bleed-container [target-id*="chat" i] #close-button button',

        // Header renderer nếu xuất hiện trên top
        'yt-live-chat-header-renderer #close-button button',
        'yt-live-chat-header-renderer #close-button yt-icon-button',
        'yt-live-chat-header-renderer #close-button yt-button-shape button',
        'yt-live-chat-header-renderer #collapse-button button',
        'yt-live-chat-header-renderer [aria-label*="Ẩn" i]',
        'yt-live-chat-header-renderer [aria-label*="Hide" i]'
    ];

    for (const sel of topSelectors) {
        const btn = document.querySelector(sel);
        if (btn && btn.offsetParent !== null) {
            return btn;
        }
    }

    // 2. Kiểm tra bên trong iframe chat gốc (nếu same-origin truy cập được)
    const nativeFrames = document.querySelectorAll(
        'iframe#chatframe:not(#ytc-bg-live-chat), ' +
        'ytd-live-chat-frame iframe:not(#ytc-bg-live-chat), ' +
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i] iframe:not(#ytc-bg-live-chat)'
    );

    const iframeSelectors = [
        'yt-live-chat-header-renderer #close-button button',
        'yt-live-chat-header-renderer #close-button yt-icon-button',
        'yt-live-chat-header-renderer #close-button yt-button-shape button',
        'yt-live-chat-header-renderer #collapse-button button',
        'yt-live-chat-header-renderer #collapse-button yt-icon-button',
        '#close-button yt-button-renderer button',
        '#close-button yt-icon-button',
        '#close-button button',
        '#collapse-button button',
        'yt-button-shape button[aria-label*="Ẩn" i]',
        'yt-button-shape button[aria-label*="Thu gọn" i]',
        'yt-button-shape button[aria-label*="Hide" i]',
        'yt-button-shape button[aria-label*="Collapse" i]',
        'yt-button-shape button[aria-label*="Close" i]',
        'yt-button-shape button[aria-label*="Đóng" i]',
        'button[aria-label*="Ẩn" i]',
        'button[aria-label*="Thu gọn" i]',
        'button[aria-label*="Hide" i]',
        'button[aria-label*="Collapse" i]',
        'button[aria-label*="Close" i]',
        'button[aria-label*="Đóng" i]'
    ];

    for (const frame of nativeFrames) {
        try {
            const doc = frame.contentDocument || frame.contentWindow?.document;
            if (doc) {
                for (const sel of iframeSelectors) {
                    const btn = doc.querySelector(sel);
                    if (btn && btn.offsetParent !== null) {
                        return btn;
                    }
                }
            }
        } catch (e) {}
    }

    return null;
}

function getNativeReplayFrameReady() {
    const chatFrame = document.querySelector('ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame');
    const isExpanded = !!(chatFrame && !chatFrame.hasAttribute('collapsed') && chatFrame.collapsed !== true);
    const frames = document.querySelectorAll('iframe#chatframe:not(#ytc-bg-live-chat), ytd-live-chat-frame iframe:not(#ytc-bg-live-chat)');
    for (const frame of frames) {
        try {
            const src = frame.src || frame.getAttribute('src') || frame.contentWindow?.location?.href || '';
            const doc = frame.contentDocument || frame.contentWindow?.document;
            if (doc?.querySelector('yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer')) {
                return true;
            }
            if (src.includes('/live_chat_replay') && (doc?.body?.childElementCount > 0 || isExpanded)) {
                return true;
            }
        } catch (e) {}
    }
    return false;
}

export function openNativeChatForReplayOverlay(precomputedIsReplay) {
    const overlayActive = !!(currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off');
    if (!overlayActive) return false;
    const isReplay = typeof precomputedIsReplay === 'boolean' ? precomputedIsReplay : hasLiveChatReplaySupport();
    if (!isReplay) return false;

    const videoId = getCurrentLiveVideoId();
    if (videoId && unavailableChatVideoIds.has(videoId)) return false;

    setNativeChatHiddenState(false);
    syncReplayNativeChatPresentation(true);
    if (chatAutoCloseObserver) {
        chatAutoCloseObserver.disconnect();
        chatAutoCloseObserver = null;
    }

    const chatFrame = document.querySelector('ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame');
    if (getNativeReplayFrameReady()) {
        return true;
    }

    if (replayNativeOpenRequestedVideoId !== videoId) {
        replayNativeOpenRequestedVideoId = videoId;
        replayNativeOpenRequestedAt = 0;
        replayNativeOpenAttempts = 0;
    }
    if (replayNativeOpenAttempts >= MAX_REPLAY_OPEN_ATTEMPTS) {
        return false;
    }
    if (replayNativeOpenRequestedAt > 0 && Date.now() - replayNativeOpenRequestedAt < REPLAY_OPEN_COOLDOWN_MS) {
        return true;
    }

    const isCollapsed = !!(chatFrame && (chatFrame.hasAttribute('collapsed') || chatFrame.collapsed === true));
    const isUsableExpandBtn = (btn) => !!(
        btn &&
        !btn.disabled &&
        !btn.hasAttribute?.('disabled') &&
        btn.getAttribute?.('aria-disabled') !== 'true' &&
        !btn.closest?.('ytd-live-chat-frame[hidden]')
    );
    const isVisibleBtn = (btn) => !!(
        isUsableExpandBtn(btn) &&
        btn.offsetParent !== null &&
        (!btn.getClientRects || btn.getClientRects().length > 0)
    );

    // #teaser-carousel ("Mở bảng điều khiển") có thể nằm ngoài #chat-container trong DOM YouTube hiện đại
    // và có thể đang bị CSS ytc-hide-replay-native-chat ẩn tạm thời nên không yêu cầu getClientRects() > 0.
    const teaserBtn = document.querySelector(
        '#teaser-carousel button:not([disabled]), ' +
        '#chat-container #teaser-carousel button:not([disabled]), ' +
        'ytd-live-chat-frame #teaser-carousel button:not([disabled])'
    );
    const ariaOpenBtn = chatFrame?.querySelector(
        '[aria-label*="Hiện" i], [aria-label*="Show" i], [aria-label*="Mở" i], [aria-label*="Open" i], [aria-label*="phát lại" i], [aria-label*="replay" i]'
    );
    const showHideBtn =
        chatFrame?.querySelector('#show-hide-button yt-button-shape button, #show-hide-button button') ||
        document.querySelector('#chat-container #show-hide-button yt-button-shape button, #chat-container #show-hide-button button');

    const rawCandidates = [teaserBtn, ariaOpenBtn, showHideBtn].filter(Boolean);
    const expandTargets = [
        ...rawCandidates.filter(isVisibleBtn),
        ...rawCandidates.filter(btn => isUsableExpandBtn(btn) && !isVisibleBtn(btn))
    ];

    let triggeredOpen = false;
    for (const btn of expandTargets) {
        try {
            btn.click();
            triggeredOpen = true;
            break;
        } catch (e) {}
    }

    if (!triggeredOpen && chatFrame && getPageLiveChatRenderer()) {
        try {
            if (typeof chatFrame.expand === 'function') chatFrame.expand();
            chatFrame.collapsed = false;
            chatFrame.removeAttribute('collapsed');
            triggeredOpen = true;
        } catch (e) {}
    }

    if (!triggeredOpen && chatFrame && isCollapsed && getPageLiveChatRenderer()) {
        const playerChatButton = document.querySelector('.ytp-live-chat-button, .ytp-chat-button');
        if (playerChatButton && !playerChatButton.disabled && (!playerChatButton.getClientRects || playerChatButton.getClientRects().length)) {
            try {
                playerChatButton.click();
                triggeredOpen = true;
            } catch (e) {}
        }
    }

    replayNativeOpenRequestedVideoId = videoId;
    replayNativeOpenRequestedAt = Date.now();
    replayNativeOpenAttempts++;

    if (triggeredOpen) {
        [350, 1200, 2500].forEach(delay => scheduleSessionTimeout(() => {
            findAndObserveItems();
            requestExistingMessages();
        }, delay));
        return true;
    }
    return false;
}

function isVisibleNativeCloseTarget(btn) {
    if (!btn || btn.disabled) return false;
    if (btn.offsetParent === null) return false;
    if (typeof btn.getClientRects === 'function' && btn.getClientRects().length === 0) return false;
    return true;
}

function isChatFrameBodyVisible(chatFrame) {
    if (!chatFrame) return false;
    const innerFrame = chatFrame.querySelector?.('iframe#chatframe');
    if (!innerFrame) return false;
    if (innerFrame.offsetParent !== null) return true;
    const rects = innerFrame.getClientRects?.().length || 0;
    const height = innerFrame.getBoundingClientRect?.().height || 0;
    return rects > 0 && height > 10;
}

export function autoCollapseNativeChatIfOpen(force = false) {
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return false;
    if (!currentConfig.hideNativeLiveChat || isReplayKeepAliveActive()) return false;
    if (!force && (hasAutoCollapsedChatForCurrentVideo || userManuallyOpenedChat)) return false;
    // Tuyệt đối không tự đóng panel khi đang ở Fullscreen để không làm kẹt #panels-full-bleed-container
    // (gây khung đen 402px không hiện Bình luận hoặc tự tắt Live Chat gốc vừa bật sau 1s)
    if (!force && (isPlayerFullscreen() || isNonChatPanelOpenInFullscreen())) return false;

    let clickedRealClose = false;

    // 1. Ưu tiên bấm nút Đóng thật sự đang hiển thị (kể cả #close-button bên trong iframe#chatframe ở Live Replay)
    const visibleCloseBtn = findNativeChatCloseButton();
    if (visibleCloseBtn) {
        try {
            visibleCloseBtn.click();
            clickedRealClose = true;
        } catch (e) {}
    }

    // 2. Thu gọn WebComponent ytd-live-chat-frame (trên desktop & phát lại)
    const chatFrame = document.querySelector('ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame');
    let frameCollapsedCleanly = false;
    if (chatFrame) {
        const wasAlreadyCollapsed = chatFrame.hasAttribute('collapsed') || chatFrame.collapsed === true;
        if (!wasAlreadyCollapsed) {
            const collapseBtn = chatFrame.querySelector(
                '#show-hide-button yt-button-shape button, ' +
                '#show-hide-button button, ' +
                '#show-hide-button ytd-button-renderer button, ' +
                '#show-hide-button ytd-toggle-button-renderer button, ' +
                '#collapse-button button, ' +
                '#collapse-button yt-button-shape button, ' +
                '#close-button button'
            );
            if (isVisibleNativeCloseTarget(collapseBtn)) {
                try {
                    collapseBtn.click();
                    clickedRealClose = true;
                } catch (e) {}
            }
            if (!isPlayerFullscreen() && !chatFrame.closest?.('#panels-full-bleed-container')) {
                chatFrame.setAttribute('collapsed', '');
                chatFrame.collapsed = true;
                if (typeof chatFrame.collapse === 'function') {
                    try { chatFrame.collapse(); } catch (e) {}
                }
            }
            if (chatFrame.data?.liveChatRenderer) {
                chatFrame.data.liveChatRenderer.initialDisplayState = 'LIVE_CHAT_DISPLAY_STATE_COLLAPSED';
            }
        }
        const nowCollapsed = chatFrame.hasAttribute('collapsed') || chatFrame.collapsed === true;
        const hydrated = !!(chatFrame.data?.liveChatRenderer || getPageLiveChatRenderer());
        frameCollapsedCleanly = !!(nowCollapsed && !isChatFrameBodyVisible(chatFrame) && ((wasAlreadyCollapsed && hydrated) || clickedRealClose));
    }

    // 3. Tác động vào engagement panel nếu đang mở dạng panel
    const engagementPanel = document.querySelector(
        'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"], ' +
        '#panels-full-bleed-container ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility*="EXPANDED"]'
    );
    if (engagementPanel) {
        const panelCloseBtn = engagementPanel.querySelector(
            '#visibility-button button, ' +
            '#close-button button, ' +
            '[aria-label*="Đóng" i], ' +
            '[aria-label*="Close" i], ' +
            '[aria-label*="Ẩn" i], ' +
            '[aria-label*="Hide" i]'
        );
        if (isVisibleNativeCloseTarget(panelCloseBtn)) {
            try {
                panelCloseBtn.click();
                clickedRealClose = true;
            } catch (e) {}
        } else if (!isPlayerFullscreen() && typeof engagementPanel.setPanelVisibility === 'function') {
            try { engagementPanel.setPanelVisibility('ENGAGEMENT_PANEL_VISIBILITY_HIDDEN'); } catch (e) {}
        }
    }

    // 4. Gửi message cho iframe chat gốc tự đóng #close-button nếu cần (chỉ ngoài Fullscreen)
    if (!isPlayerFullscreen()) {
        const nativeFrames = document.querySelectorAll(
            'iframe#chatframe:not(#ytc-bg-live-chat), ' +
            'ytd-live-chat-frame iframe:not(#ytc-bg-live-chat)'
        );
        nativeFrames.forEach(frame => {
            try { frame.contentWindow?.postMessage({ type: 'YTC_CLOSE_NATIVE_CHAT' }, '*'); } catch (e) {}
        });
    }

    // Luôn gắn lắng nghe sự kiện load của iframe chat gốc đề phòng iframe nạp chậm sau quảng cáo (chỉ khi chưa tự thu gọn lần đầu & không ở Fullscreen)
    const nativeFrame = document.querySelector('iframe#chatframe:not(#ytc-bg-live-chat)');
    if (nativeFrame && !nativeFrame._ytcAutoCloseBound) {
        nativeFrame._ytcAutoCloseBound = true;
        nativeFrame.addEventListener('load', () => {
            if (!userManuallyOpenedChat && !hasAutoCollapsedChatForCurrentVideo && !isPlayerFullscreen() && currentConfig.hideNativeLiveChat && !isReplayKeepAliveActive()) {
                scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 50);
                scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 250);
                scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 700);
            }
        });
    }

    // Chỉ xác nhận đã tắt hoàn toàn khi nút Đóng thực sự đã được bấm hoặc khung đã hydrate ở trạng thái đóng
    if (clickedRealClose || (frameCollapsedCleanly && !engagementPanel)) {
        setHasAutoCollapsedChatForCurrentVideo(true);
        if (chatAutoCloseObserver) {
            chatAutoCloseObserver.disconnect();
            chatAutoCloseObserver = null;
        }
        return true;
    }

    return false;
}

export function setupAutoCloseObserver() {
    if (isReplayKeepAliveActive()) {
        if (chatAutoCloseObserver) chatAutoCloseObserver.disconnect();
        chatAutoCloseObserver = null;
        return;
    }
    if (!currentConfig.hideNativeLiveChat) return;
    if (hasAutoCollapsedChatForCurrentVideo || userManuallyOpenedChat) return;
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;

    if (chatAutoCloseObserver) {
        chatAutoCloseObserver.disconnect();
        chatAutoCloseObserver = null;
    }
    if (chatAutoCloseTimeout) {
        nativeClearTimeout(chatAutoCloseTimeout);
        chatAutoCloseTimeout = null;
    }

    // Thử đóng ngay
    if (autoCollapseNativeChatIfOpen()) {
        return;
    }

    // Chuỗi retry để bắt kịp tiến trình hydrate Polymer & khi hết quảng cáo đầu video
    const retryDelays = [150, 500, 1200, 2500];
    retryDelays.forEach(delay => {
        scheduleSessionTimeout(() => {
            if (!hasAutoCollapsedChatForCurrentVideo && !userManuallyOpenedChat && currentConfig.hideNativeLiveChat && !isReplayKeepAliveActive()) {
                autoCollapseNativeChatIfOpen();
            }
        }, delay);
    });

    chatAutoCloseObserver = new MutationObserver(() => {
        if (hasAutoCollapsedChatForCurrentVideo || userManuallyOpenedChat || !currentConfig.hideNativeLiveChat || isReplayKeepAliveActive()) {
            if (chatAutoCloseObserver) {
                chatAutoCloseObserver.disconnect();
                chatAutoCloseObserver = null;
            }
            return;
        }

        if (autoCloseDebounceTimer) return;
        autoCloseDebounceTimer = scheduleSessionTimeout(() => {
            autoCloseDebounceTimer = null;
            if (autoCollapseNativeChatIfOpen()) {
                if (chatAutoCloseObserver) {
                    chatAutoCloseObserver.disconnect();
                    chatAutoCloseObserver = null;
                }
            }
        }, 100);
    });

    const targets = Array.from(document.querySelectorAll('#chat-container, #panels-full-bleed-container'));
    const observeList = targets.length > 0
        ? targets
        : [document.querySelector('#panels, ytd-watch-flexy') || document.body || document.documentElement];
    for (const target of observeList) {
        chatAutoCloseObserver.observe(target, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['visibility', 'collapsed', 'panels-open', 'has-active-panel']
        });
    }

    chatAutoCloseTimeout = nativeSetTimeout(() => {
        if (chatAutoCloseObserver) {
            chatAutoCloseObserver.disconnect();
            chatAutoCloseObserver = null;
        }
        chatAutoCloseTimeout = null;
    }, 15000);
}

export function isNonChatPanelOpenInFullscreen() {
    if (!isPlayerFullscreen()) return false;
    const expandedPanels = document.querySelectorAll(
        '#panels-full-bleed-container ytd-engagement-panel-section-list-renderer[visibility*="EXPANDED"], ' +
        'ytd-watch-flexy[fullscreen] ytd-engagement-panel-section-list-renderer[visibility*="EXPANDED"]'
    );
    for (const panel of expandedPanels) {
        const targetId = (panel.getAttribute?.('target-id') || '').toLowerCase();
        if (!targetId.includes('chat')) {
            return true;
        }
    }
    return false;
}

function syncFullscreenNonChatPanelClass() {
    const nonChatOpen = isNonChatPanelOpenInFullscreen();
    document.documentElement?.classList.toggle('ytc-fs-nonchat-panel', nonChatOpen);
    document.body?.classList.toggle('ytc-fs-nonchat-panel', nonChatOpen);
    return nonChatOpen;
}

export function isNativeChatOpenInFullscreen() {
    // 1. Kiểm tra class trên player (control bar button hoặc theme cũ)
    const player = document.querySelector('#movie_player:not(#inline-preview-player)');
    if (player && player.classList.contains('ytp-chat-open')) {
        return true;
    }

    // 2. Chỉ kiểm tra engagement panel của Live Chat (không nhận nhầm panel Bình luận / Mô tả)
    const expandedChatPanel = document.querySelector(
        '#panels-full-bleed-container ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility*="EXPANDED"], ' +
        'ytd-watch-flexy[fullscreen] ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility*="EXPANDED"]'
    );
    if (expandedChatPanel) {
        return true;
    }

    // 3. Kiểm tra live-chat-frame trong full-bleed-container hoặc chat-container
    const chatFrame = document.querySelector(
        '#panels-full-bleed-container ytd-live-chat-frame#chat, ' +
        '#panels-full-bleed-container #chat.ytd-watch-flexy, ' +
        'ytd-watch-flexy[fullscreen] #panels-full-bleed-container ytd-live-chat-frame'
    );
    if (chatFrame && !chatFrame.hasAttribute('collapsed') && !chatFrame.hidden) {
        return true;
    }

    return false;
}

function shouldHideNativeChatInFullscreen() {
    // Không bao giờ ép ẩn #panels-full-bleed-container bằng CSS để không xung đột với Bình luận
    // hay nút Live Chat gốc trong Fullscreen; hideNativeLiveChat tự thu gọn chat gốc khi mới vào video.
    return false;
}

export function syncNativeChatFullscreenState() {
    const isFs = isPlayerFullscreen();
    syncReplayNativeChatPresentation();
    syncFullscreenNonChatPanelClass();
    if (!isFs) {
        setNativeChatHiddenState(false);
        return;
    }
    setNativeChatHiddenState(shouldHideNativeChatInFullscreen());
}

// Vô hiệu hóa các observer diện rộng để tránh vòng lặp đệ quy 100% CPU làm treo tab
export function observePlayerChatState() {}
export function observeFullscreenChatPanels() {}

function scheduleNativeReplayChatHydrationNudge() {
    if (!hasLiveChatReplaySupport()) return;
    const nudgeOnce = (allowMenuReload) => {
        const video = document.querySelector('#movie_player:not(#inline-preview-player) video');
        const currentTime = video?.currentTime || 0;
        const nativeFrame = document.querySelector(
            '#panels-full-bleed-container iframe#chatframe:not(#ytc-bg-live-chat), ' +
            'iframe#chatframe:not(#ytc-bg-live-chat), ' +
            'ytd-live-chat-frame iframe:not(#ytc-bg-live-chat)'
        );
        if (!nativeFrame || !nativeFrame.contentWindow) return;

        // Nếu khung chat gốc đã có tin nhắn rồi thì dừng ngay
        try {
            const doc = nativeFrame.contentDocument || nativeFrame.contentWindow.document;
            if (doc?.querySelector('yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer')) {
                return;
            }
        } catch (e) {}

        // Bước 1: Gửi lại mốc thời gian video chuẩn của YouTube cho iframe chat replay
        if (currentTime > 0) {
            try {
                nativeFrame.contentWindow.postMessage({ 'yt-player-video-progress': currentTime }, '*');
            } catch (e) {}
        }

        // Bước 2 (nếu sau ~1.3s vẫn trắng): kích hoạt reload lại mục "Phát lại các tin nhắn hàng đầu" đang chọn trong iframe
        if (allowMenuReload) {
            try {
                nativeFrame.contentWindow.postMessage({
                    type: 'YTC_NUDGE_NATIVE_REPLAY_HYDRATE',
                    currentTime
                }, '*');
            } catch (e) {}
        }
    };

    scheduleSessionTimeout(() => nudgeOnce(false), 600);
    scheduleSessionTimeout(() => nudgeOnce(true), 1300);
    scheduleSessionTimeout(() => nudgeOnce(true), 2400);
}

let chatToggleListenersBound = false;
export function setupChatToggleListeners() {
    if (chatToggleListenersBound) return;
    chatToggleListenersBound = true;

    document.addEventListener('click', (e) => {
        if (!e.isTrusted) return;
        if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;

        // Trong Fullscreen, mọi thao tác bấm nút quick-actions trên player (Bình luận, Live Chat...)
        // đều khóa ngay cơ chế tự thu gọn để không bao giờ đóng nhầm khung người dùng vừa mở
        if (isPlayerFullscreen() && e.target?.closest?.('.ytp-fullscreen-quick-actions, .ytp-live-chat-button, .ytp-chat-button, #movie_player button')) {
            setHasAutoCollapsedChatForCurrentVideo(true);
            if (chatAutoCloseObserver) {
                chatAutoCloseObserver.disconnect();
                chatAutoCloseObserver = null;
            }
            const clickedQuickChat = !!e.target.closest(
                '.ytp-fullscreen-quick-actions, .ytp-live-chat-button, .ytp-chat-button, ' +
                'button[data-tooltip-target-id*="chat" i], button[aria-label*="chat" i], button[aria-label*="trò chuyện" i]'
            );
            if (clickedQuickChat) {
                setUserManuallyOpenedChat(true);
                scheduleNativeReplayChatHydrationNudge();
            }
        }

        // Thoát ngay lập tức nếu click không nằm trong khu vực chat hoặc nút chat player — KHÔNG làm chậm bất kỳ nút nào khác
        const inChatArea = e.target.closest(
            '#chat, ytd-live-chat-frame, #chat-container, ' +
            'ytd-engagement-panel-section-list-renderer[target-id*="chat" i], ' +
            '#panels-full-bleed-container, .ytp-live-chat-button, .ytp-chat-button, ' +
            '.ytp-fullscreen-quick-actions, #show-hide-button, #collapse-button, #close-button, #teaser, #chat-teaser, #teaser-carousel'
        );
        if (!inChatArea) return;

        // 1. Nút ĐÓNG / ẨN CHAT (X hoặc nút thu gọn):
        const isCloseBtn = !!e.target.closest(
            '#close-button, #visibility-button, #collapse-button, ' +
            '[aria-label*="Đóng" i], [aria-label*="Close" i], [aria-label*="Ẩn" i], [aria-label*="Hide" i], [aria-label*="Thu gọn" i]'
        );

        if (isCloseBtn) {
            setUserManuallyOpenedChat(false);
            setHasAutoCollapsedChatForCurrentVideo(true);
            setNativeChatHiddenState(false);
            return;
        }

        // 2. Click vào nút để BẬT / MỞ Live Chat (gồm cả nút "Mở bảng điều khiển" trên #teaser-carousel):
        const isExplicitOpenBtn = !!e.target.closest(
            '#show-hide-button, #teaser, #chat-teaser, #teaser-carousel, ' +
            '[aria-label*="Hiện" i], [aria-label*="Show" i], [aria-label*="Mở" i], [aria-label*="Open" i]'
        );

        const isPlayerChatToggle = !!e.target.closest('.ytp-live-chat-button, .ytp-chat-button, button[data-tooltip-target-id*="chat" i]');

        if (isExplicitOpenBtn || isPlayerChatToggle) {
            setUserManuallyOpenedChat(true);
            setHasAutoCollapsedChatForCurrentVideo(true);
            replayNativeClosedByUser = false;
            if (chatAutoCloseObserver) {
                chatAutoCloseObserver.disconnect();
                chatAutoCloseObserver = null;
            }
            setNativeChatHiddenState(false);
            syncReplayNativeChatPresentation();
            scheduleNativeReplayChatHydrationNudge();
        }

        // Chỉ đồng bộ lại khi đang ở Fullscreen (có debounce 1 lần duy nhất)
        const isFs = !!(document.fullscreenElement || document.querySelector('#movie_player.ytp-fullscreen'));
        if (isFs) {
            scheduleSessionTimeout(syncNativeChatFullscreenState, 120);
        }
    }, true);
}

export function syncNativeChatState() {
    syncReplayNativeChatPresentation();
    syncFullscreenNonChatPanelClass();
    if (currentConfig.hideNativeLiveChat && !isReplayKeepAliveActive()) {
        autoCollapseNativeChatIfOpen();
    }

    if ((!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') && !currentConfig.hideNativeLiveChat) {
        setNativeChatHiddenState(false);
        return;
    }

    if (isPlayerFullscreen()) {
        setNativeChatHiddenState(shouldHideNativeChatInFullscreen());
    } else {
        // Giao diện thường: không bao giờ set data-ytc-chat-hidden="true" để người dùng mở/đóng bình thường
        setNativeChatHiddenState(false);
    }
}

export const ensureNativeLiveChatRunning = syncNativeChatState;

export function onTheaterModeChanged(isTheater) {
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
    syncReplayNativeChatPresentation();

    const mode = currentConfig.chatOverlay || 'off';
    if (mode === 'off') return;

    // 1. Đồng bộ lại container overlay trên movie_player
    ensureChatOverlayContainers();
    const player = document.querySelector('#movie_player:not(#inline-preview-player)');
    if (player && streamerBox && mode === 'streamer') {
        applyChatBoxPos(streamerBox, player);
    }

    // 2. Đồng bộ luồng Live Chat Overlay đang bật (giữ nguyên các tin đang bay, chống dồn mép phải chạy lại)
    if (mode === 'danmaku') {
        preserveDanmakuAnimations();
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => preserveDanmakuAnimations());
        }
        startDanmakuScheduler();
    }

    scheduleSessionTimeout(() => {
        if ((currentConfig.chatOverlay || 'off') === 'off') return;
        ensureChatOverlayContainers();
        const p = document.querySelector('#movie_player:not(#inline-preview-player)');
        if (p && streamerBox && currentConfig.chatOverlay === 'streamer') applyChatBoxPos(streamerBox, p);
        if (currentConfig.chatOverlay === 'danmaku') preserveDanmakuAnimations();
        findAndObserveItems();
    }, 80);
    scheduleSessionTimeout(() => {
        if ((currentConfig.chatOverlay || 'off') === 'off') return;
        ensureChatOverlayContainers();
        const p = document.querySelector('#movie_player:not(#inline-preview-player)');
        if (p && streamerBox && currentConfig.chatOverlay === 'streamer') applyChatBoxPos(streamerBox, p);
        if (currentConfig.chatOverlay === 'danmaku') preserveDanmakuAnimations();
        findAndObserveItems();
    }, 450);

    ensureBackgroundLiveChat();
}

let theaterObserver = null;
let theaterObserverTarget = null;
let theaterKeyListenerBound = false;
export function setupTheaterModeObserver() {
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;

    const attach = (watchFlexy) => {
        if (!watchFlexy) return;
        let lastTheater = watchFlexy.hasAttribute('theater');
        if (theaterObserverTarget !== watchFlexy) {
            if (theaterObserver) theaterObserver.disconnect();
            theaterObserverTarget = watchFlexy;
            theaterObserver = new MutationObserver(() => {
                const isTheater = watchFlexy.hasAttribute('theater');
                if (isTheater !== lastTheater) {
                    lastTheater = isTheater;
                    onTheaterModeChanged(isTheater);
                }
            });
            theaterObserver.observe(watchFlexy, { attributes: true, attributeFilter: ['theater'] });
        }

        if (!theaterKeyListenerBound) {
            theaterKeyListenerBound = true;
            document.addEventListener('keydown', (e) => {
                if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return;
                const tag = e.target?.tagName;
                if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
                if (e.key === 't' || e.key === 'T' || e.code === 'KeyT') {
                    nativeSetTimeout(() => {
                        const activeFlexy = document.querySelector('ytd-watch-flexy');
                        if (!activeFlexy) return;
                        const cur = activeFlexy.hasAttribute('theater');
                        if (cur !== lastTheater) {
                            lastTheater = cur;
                            onTheaterModeChanged(cur);
                        }
                    }, 80);
                }
            }, true);
        }
    };

    const watchFlexy = document.querySelector('ytd-watch-flexy');
    if (watchFlexy) {
        attach(watchFlexy);
    } else {
        whenElement('ytd-watch-flexy', attach);
    }
}

function getAllChatElements(scope) {
    const root = scope || document;
    return root.querySelectorAll(
        'yt-live-chat-text-message-renderer, ' +
        'yt-live-chat-paid-message-renderer, ' +
        'yt-live-chat-membership-item-renderer, ' +
        'yt-live-chat-paid-sticker-renderer'
    );
}

function queryAllLiveChatMessages() {
    const msgs = [];
    const mainEls = getAllChatElements(document);
    if (mainEls && mainEls.length) {
        mainEls.forEach(el => msgs.push(el));
    }

    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"]');
    frames.forEach(frame => {
        try {
            const doc = frame.contentDocument || frame.contentWindow?.document;
            if (doc) {
                const iframeEls = getAllChatElements(doc);
                if (iframeEls && iframeEls.length) {
                    iframeEls.forEach(el => msgs.push(el));
                }
            }
        } catch (e) {}
    });

    return msgs;
}

export function requestExistingMessages(options = {}) {
    const {
        ignoreNodes = null,
        allowPaused = false,
        skipRetries = false
    } = options || {};

    function doFetch() {
        const rawExisting = queryAllLiveChatMessages();
        const allExisting = ignoreNodes
            ? rawExisting.filter(node => !ignoreNodes.has(node))
            : rawExisting;

        if (allExisting && allExisting.length > 0) {
            const player = document.querySelector('#movie_player:not(#inline-preview-player)');
            const video = player?.querySelector?.('video');
            if (currentConfig.chatOverlay === 'streamer') {
                // Nạp tối đa 6 tin gần nhất cho khung nổi
                const recent = allExisting.slice(-6);
                let anyShown = false;
                recent.forEach((node, i) => {
                    const data = extractMessageData(node);
                    if (data) {
                        data.isBacklog = true;
                        anyShown = true;
                        scheduleSessionTimeout(() => {
                            if (displayChatMessage(data, true, { allowPaused })) {
                                replayMessagesDisplayedSinceSeek++;
                            }
                        }, i * 80);
                    }
                });
                return anyShown;
            } else if (currentConfig.chatOverlay === 'danmaku') {
                if (video && video.paused) return false;
                // Danmaku ngang: chỉ lấy 4 tin mới nhất, giãn cách thời gian để trôi êm ái chống dính chùm
                const recent = allExisting.slice(-4);
                let anyShown = false;
                recent.forEach((node, i) => {
                    const data = extractMessageData(node);
                    if (data) {
                        data.isBacklog = true;
                        anyShown = true;
                        scheduleSessionTimeout(() => {
                            if (displayChatMessage(data, true)) {
                                replayMessagesDisplayedSinceSeek++;
                            }
                        }, i * 500);
                    }
                });
                return anyShown;
            }
        }
        return false;
    }

    const found = doFetch();
    if (!found && !skipRetries) {
        scheduleSessionTimeout(doFetch, 500);
        scheduleSessionTimeout(doFetch, 1500);
    }

    if (!ignoreNodes || found) {
        const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"]');
        frames.forEach(frame => {
            if (frame.contentWindow) {
                try {
                    frame.contentWindow.postMessage({ type: 'YTC_REQUEST_EXISTING_MSGS' }, '*');
                } catch (e) {}
            }
        });
    }
    return found;
}

export function handleReplaySeekStart() {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return false;
    if (!hasLiveChatReplaySupport()) return false;

    if (isReplayChatFetcherActive()) {
        // Chỉ dọn sạch hàng đợi & chữ đang bay lúc bắt đầu kéo thanh tua;
        // gọi fetch duy nhất 1 lần khi thả chuột (seeked) để tránh đè 2 luồng
        resetVisualOverlayForSeek();
        return true;
    }

    clearSeekRefreshTimers();
    const snapshot = new WeakSet();
    const currentMsgs = queryAllLiveChatMessages();
    for (const node of currentMsgs) {
        snapshot.add(node);
    }
    preSeekDomNodes = snapshot;
    replayMessagesDisplayedSinceSeek = 0;
    pendingReplayPlaybackRefresh = true;

    seenMessageIds.clear();
    danmakuQueue.length = 0;
    laneNextAvailableTime.fill(0);

    if (currentConfig.chatOverlay === 'streamer') {
        const msgs = streamerBox?.querySelector?.('.ytc-box-messages') || document.querySelector('#ytc-streamer-box .ytc-box-messages');
        if (msgs) {
            const loading = document.createElement('div');
            loading.className = 'ytc-box-item ytc-box-loading';
            loading.style.cssText = 'padding:8px;text-align:center;color:#fff;font-size:12px;font-style:italic;';
            loading.textContent = t('chat_connecting');
            msgs.replaceChildren(loading);
        }
    }
    return true;
}

export function handleReplaySeekComplete() {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return false;
    if (!hasLiveChatReplaySupport()) return false;

    if (isReplayChatFetcherActive()) {
        return seekReplayChatFetcher();
    }

    clearSeekRefreshTimers();
    const myGen = replaySeekGen;
    const ignoreSnapshot = preSeekDomNodes;
    let refreshed = false;

    const attemptSync = () => {
        if (refreshed || myGen !== replaySeekGen) return;
        if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return;
        if (replayMessagesDisplayedSinceSeek > 0) {
            refreshed = true;
            pendingReplayPlaybackRefresh = false;
            clearSeekRefreshTimers();
            return;
        }
        findAndObserveItems();
        if (requestExistingMessages({ ignoreNodes: ignoreSnapshot, allowPaused: true, skipRetries: true })) {
            refreshed = true;
            pendingReplayPlaybackRefresh = false;
            clearSeekRefreshTimers();
        }
    };

    [350, 850, 1600, 2800].forEach((delay) => {
        const id = nativeSetTimeout(() => {
            seekRefreshTimers.delete(id);
            attemptSync();
        }, delay);
        seekRefreshTimers.add(id);
    });
    return true;
}

// --------------------------------------------------------------------------
// CHẠY NGẦM LIVE CHAT QUA IFRAME CHUYÊN BIỆT
// --------------------------------------------------------------------------
let bgChatIframe = null;
let currentBgVideoId = null;
let bgChatIframeStartedAt = 0;
let bgChatIframeAttempts = 0;
let bgChatIframeReady = false;

const BACKGROUND_CHAT_RETRY_MS = 10000;
const MAX_BACKGROUND_CHAT_ATTEMPTS = 3;

function clearBackgroundChatState() {
    if (bgChatIframe) bgChatIframe.remove();
    bgChatIframe = null;
    currentBgVideoId = null;
    bgChatIframeStartedAt = 0;
    bgChatIframeAttempts = 0;
    bgChatIframeReady = false;
}

function getBackgroundChatItems(frame) {
    try {
        const doc = frame?.contentDocument || frame?.contentWindow?.document;
        return doc?.querySelector('yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #chat #items, #items') || null;
    } catch (e) {
        return null;
    }
}

export function getCurrentLiveVideoId() {
    const loc = (typeof location !== 'undefined' ? location : null) || window?.location;
    const params = new URLSearchParams(loc?.search || '');
    const v = params.get('v');
    if (v) return v;

    const liveMatch = (loc?.pathname || '').match(/\/live\/([a-zA-Z0-9_-]+)/);
    if (liveMatch) return liveMatch[1];

    const player = document.querySelector('#movie_player');
    if (player && typeof player.getVideoData === 'function') {
        const data = player.getVideoData();
        if (data && data.video_id) return data.video_id;
    }

    return null;
}

export function ensureBackgroundLiveChat() {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') {
        clearBackgroundChatState();
        stopReplayChatFetcher();
        return;
    }

    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) {
        return;
    }

    const videoId = getCurrentLiveVideoId();
    if (!videoId || unavailableChatVideoIds.has(videoId)) {
        clearBackgroundChatState();
        stopReplayChatFetcher();
        return;
    }

    if (!hasLiveOrChatSupport()) {
        clearBackgroundChatState();
        stopReplayChatFetcher();
        return;
    }

    // Chat replay chạy hoàn toàn độc lập bằng InnerTube API (0 iframe, 0 đụng vào khung YouTube gốc).
    const isReplay = hasLiveChatReplaySupport();
    if (isReplay) {
        clearBackgroundChatState();
        syncReplayNativeChatPresentation();
        startReplayChatFetcher(videoId);
        return;
    }
    stopReplayChatFetcher();

    if (currentBgVideoId !== videoId) {
        clearBackgroundChatState();
        currentBgVideoId = videoId;
    }

    if (bgChatIframe && currentBgVideoId === videoId && document.body.contains(bgChatIframe)) {
        const hasItems = !!getBackgroundChatItems(bgChatIframe);
        const retryAction = getBackgroundChatRetryAction({
            ready: bgChatIframeReady || hasItems,
            elapsedMs: Date.now() - bgChatIframeStartedAt,
            attempts: bgChatIframeAttempts,
            retryAfterMs: BACKGROUND_CHAT_RETRY_MS,
            maxAttempts: MAX_BACKGROUND_CHAT_ATTEMPTS
        });
        if (retryAction === 'keep') {
            bgChatIframeReady = true;
            return;
        }
        // A present-but-unresponsive iframe is not proof that Live Chat is connected.
        if (retryAction !== 'retry') return;
        bgChatIframe.remove();
        bgChatIframe = null;
    }
    if (bgChatIframe && !document.body.contains(bgChatIframe)) {
        bgChatIframe = null;
        bgChatIframeReady = false;
    }
    if (bgChatIframeAttempts >= MAX_BACKGROUND_CHAT_ATTEMPTS) return;

    const attempt = bgChatIframeAttempts;
    bgChatIframe = document.createElement('iframe');
    bgChatIframe.id = 'ytc-bg-live-chat';

    // Ưu tiên URL của khung YouTube gốc (có thể chứa continuation cho chat phát lại).
    const nativeFrame = document.querySelector(
        'iframe#chatframe:not(#ytc-bg-live-chat), ' +
        'ytd-live-chat-frame iframe:not(#ytc-bg-live-chat), ' +
        'iframe[src*="/live_chat"]:not(#ytc-bg-live-chat)'
    );
    let targetSrc = `https://www.youtube.com/live_chat?v=${videoId}&embed_domain=${encodeURIComponent(location.hostname)}`;
    if (attempt === 0 && nativeFrame && nativeFrame.src && nativeFrame.src.includes('live_chat')) {
        targetSrc = nativeFrame.src;
    } else if (attempt > 1) {
        targetSrc += '&is_popout=1';
    }
    targetSrc += `${targetSrc.includes('?') ? '&' : '?'}ytc_bg=1`;
    bgChatIframe.src = targetSrc;
    // Giữ kích thước desktop chuẩn trong viewport nhưng ẩn hoàn toàn phía sau để tránh wrap reflow 2px làm lag video
    bgChatIframe.style.cssText = 'position:fixed !important;bottom:0 !important;right:0 !important;width:360px !important;height:400px !important;opacity:0.001 !important;pointer-events:none !important;z-index:-9999 !important;border:none !important;';

    bgChatIframe.addEventListener('load', () => {
        scheduleSessionTimeout(findAndObserveItems, 200);
        scheduleSessionTimeout(findAndObserveItems, 800);
    });

    bgChatIframeStartedAt = Date.now();
    bgChatIframeAttempts++;
    bgChatIframeReady = false;
    document.body.appendChild(bgChatIframe);
}

export function stopAllLiveChatIfDisabled() {
    const isOverlayOn = currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off';

    // Khi người dùng tắt Live Chat Overlay: dọn dẹp cả iframe chạy ngầm lẫn replay fetcher để giải phóng 100% tài nguyên
    if (!isOverlayOn) {
        clearBackgroundChatState();
        stopReplayChatFetcher();
    }
}

export function restoreNativeLiveChatIfSaved() {
    // Không làm gì nếu không có trạng thái lưu
}

let chatKeepAliveTimer = null;
function syncChatKeepAliveInterval() {
    const mode = currentConfig.chatOverlay || 'off';
    if (mode === 'off') {
        if (chatKeepAliveTimer !== null) {
            nativeClearInterval(chatKeepAliveTimer);
            chatKeepAliveTimer = null;
        }
        return;
    }
    if (chatKeepAliveTimer === null) {
        chatKeepAliveTimer = nativeSetInterval(() => {
            if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') {
                syncChatKeepAliveInterval();
                return;
            }
            if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
            if (isReplayChatFetcherActive()) return;
            if (hasLiveChatReplaySupport()) {
                ensureBackgroundLiveChat();
                return;
            }
            const itemsReady = !!(activeObservedChatItems && activeObservedChatItems.isConnected);
            if (!itemsReady) {
                findAndObserveItems();
            }
            ensureNativeLiveChatRunning();
            if (!itemsReady || !bgChatIframeReady) {
                ensureBackgroundLiveChat();
            }
        }, 2500);
    }
}

let lastAppliedChatOverlayMode = null;

export function updateChatOverlayVisibility() {
    const mode = currentConfig.chatOverlay || 'off';
    const modeChanged = mode !== lastAppliedChatOverlayMode;
    lastAppliedChatOverlayMode = mode;

    syncChatKeepAliveInterval();
    if (mode === 'off') {
        replayNativeOpenRequestedVideoId = null;
        replayNativeOpenRequestedAt = 0;
        replayNativeOpenAttempts = 0;
        replayNativeClosedByUser = false;
        activeObservedChatItems = null;
    }
    syncReplayNativeChatPresentation();

    if (mode !== 'streamer') {
        disconnectChatBoxObservers();
    }
    if (mode === 'off') {
        if (theaterObserver) {
            theaterObserver.disconnect();
            theaterObserver = null;
            theaterObserverTarget = null;
        }
        stopDanmakuScheduler();
        danmakuQueue.length = 0;
        laneNextAvailableTime.fill(0);
        removeChatOverlayContainers();
    } else {
        setupTheaterModeObserver();
        ensureChatOverlayContainers();
    }

    const danmaku = document.getElementById('ytc-danmaku-container') || danmakuContainer;
    const streamer = document.getElementById('ytc-streamer-box') || streamerBox;
    const player = document.querySelector('#movie_player:not(#inline-preview-player)');

    const showDanmaku = mode === 'danmaku';
    const showStreamer = mode === 'streamer';

    if (!showDanmaku) {
        stopDanmakuScheduler();
        danmakuQueue.length = 0;
        laneNextAvailableTime.fill(0);
    }

    if (danmaku) {
        danmaku.style.display = showDanmaku ? 'block' : 'none';
        if (modeChanged) {
            danmaku.replaceChildren();
            setLastDanmakuSpawnTime(Date.now() + 400);
            setLastSpawnedLane(-1);
        }
        if (showDanmaku) {
            startDanmakuScheduler();
        }
    }
    if (streamer) {
        streamer.style.display = showStreamer ? 'flex' : 'none';
        if (modeChanged) {
            const msgs = streamer.querySelector('.ytc-box-messages');
            if (msgs) {
                msgs.replaceChildren();
                if (showStreamer) {
                    const loading = document.createElement('div');
                    loading.className = 'ytc-box-item ytc-box-loading';
                    loading.style.cssText = 'padding:8px;text-align:center;color:#fff;font-size:12px;font-style:italic;';
                    loading.textContent = t('chat_connecting');
                    msgs.appendChild(loading);
                }
            }
        }

        if (showStreamer && player) {
            setupChatBoxInteractions(streamer, player);
            applyChatBoxPos(streamer, player);
            showInitialBox(streamer);
        }
    }

    if (mode !== 'off') {
        const isReplay = hasLiveChatReplaySupport();
        ensureBackgroundLiveChat();
        if (modeChanged) {
            seenMessageIds.clear();
            if (!isReplay) {
                ensureNativeLiveChatRunning();
                requestExistingMessages();
            }
        }
    } else {
        setNativeChatHiddenState(false);
        stopAllLiveChatIfDisabled();
        if (currentConfig.hideNativeLiveChat && !userManuallyOpenedChat) {
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(true), 100);
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(true), 450);
            setupAutoCloseObserver();
        }
    }
}

// --------------------------------------------------------------------------
// KHỞI CHẠY BÊN TRONG IFRAME LIVE CHAT
// --------------------------------------------------------------------------
const UNICODE_EMOJI_REGEX = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{200D}\u{FE0F}]/gu;

export function initIframeChatSender() {
    let iframeConfig = currentConfig;

    function injectIframeEmojiStyle() {
        let style = document.getElementById('ytc-iframe-emoji-style');
        if (!style) {
            style = document.createElement('style');
            style.id = 'ytc-iframe-emoji-style';
            style.textContent = `
                html.ytc-hide-chat-emojis img.emoji,
                html.ytc-hide-chat-emojis img.yt-emoji,
                html.ytc-hide-chat-emojis .emoji,
                html.ytc-hide-chat-emojis yt-live-chat-paid-sticker-renderer {
                    display: none !important;
                }
                html.ytc-hide-chat-emojis .ytc-emoji-only-msg {
                    display: none !important;
                }
            `;
            (document.head || document.documentElement).appendChild(style);
        }
    }

    function filterSingleMessageNode(node, hideEmojis) {
        if (!node || node.nodeType !== 1) return;
        if (!hideEmojis) {
            node.classList.remove('ytc-emoji-only-msg');
            return;
        }
        if (node.tagName && node.tagName.toLowerCase().includes('sticker')) {
            node.classList.add('ytc-emoji-only-msg');
            return;
        }
        const msgEl = node.querySelector('#message');
        if (msgEl) {
            const clone = msgEl.cloneNode(true);
            const images = clone.querySelectorAll('img');
            images.forEach(img => img.remove());
            let textOnly = (clone.textContent || '').replace(UNICODE_EMOJI_REGEX, '').trim();
            if (textOnly.length === 0) {
                node.classList.add('ytc-emoji-only-msg');
            } else {
                node.classList.remove('ytc-emoji-only-msg');
            }
        }
    }

    function filterAllIframeMessages(hideEmojis) {
        const all = getAllChatElements(document);
        all.forEach(el => filterSingleMessageNode(el, hideEmojis));
    }

    function updateIframeEmojiState(cfg) {
        iframeConfig = cfg || iframeConfig;
        const hide = !!iframeConfig.hideChatEmojis;
        document.documentElement.classList.toggle('ytc-hide-chat-emojis', hide);
        if (document.body) {
            document.body.classList.toggle('ytc-hide-chat-emojis', hide);
        }
        filterAllIframeMessages(hide);
    }

    injectIframeEmojiStyle();
    updateIframeEmojiState(currentConfig);

    function handleNode(node) {
        if (!node || node.nodeType !== 1) return;
        filterSingleMessageNode(node, !!iframeConfig.hideChatEmojis);
        const selector = 'yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer';
        if (node.matches && node.matches(selector)) {
            const data = extractMessageData(node);
            if (data) {
                try { window.top.postMessage({ type: 'YTC_LIVE_CHAT_MSG', payload: data }, '*'); } catch (e) {}
            }
            return;
        }
        if (node.querySelectorAll) {
            const targets = node.querySelectorAll(selector);
            targets.forEach(t => {
                filterSingleMessageNode(t, !!iframeConfig.hideChatEmojis);
                const data = extractMessageData(t);
                if (data) {
                    try { window.top.postMessage({ type: 'YTC_LIVE_CHAT_MSG', payload: data }, '*'); } catch (e) {}
                }
            });
        }
    }

    function sendExisting(items) {
        const existing = getAllChatElements(items);
        if (existing && existing.length) {
            existing.forEach(node => filterSingleMessageNode(node, !!iframeConfig.hideChatEmojis));
            // Khi quét tin có sẵn lúc đầu: chỉ lấy 4 tin mới nhất để chống đè và dính chùm
            const recent = Array.from(existing).slice(-4);
            recent.forEach((node) => {
                const data = extractMessageData(node);
                if (data) {
                    data.isBacklog = true;
                    try { window.top.postMessage({ type: 'YTC_LIVE_CHAT_MSG', payload: data, isBacklog: true }, '*'); } catch (e) {}
                }
            });
        }
    }

    const isBgFrame = (window.frameElement && window.frameElement.id === 'ytc-bg-live-chat') ||
                      location.href.includes('ytc_bg=1');
    let bgScrollTimer = null;
    function startBgAutoScroll() {
        if (!isBgFrame || bgScrollTimer !== null) return;
        bgScrollTimer = nativeSetInterval(() => {
            try {
                if (isUserInteractingWithChatMenu(document)) return;

                const showMoreBtn = document.querySelector('#show-more:not([hidden]) button, #show-more button');
                if (showMoreBtn && showMoreBtn.offsetParent !== null) {
                    const rect = showMoreBtn.getBoundingClientRect();
                    if (rect.width > 0 && rect.height > 0) {
                        showMoreBtn.click();
                    }
                }

                const scroller = document.querySelector('#item-scroller, yt-live-chat-item-list-renderer #item-scroller');
                if (scroller) {
                    const distFromBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
                    if (distFromBottom > 50) {
                        scroller.scrollTop = scroller.scrollHeight;
                    }
                }
            } catch (e) {}
        }, 2000);
    }

    function attach(items) {
        if (!items || items._ytcBoundIframe) return;
        items._ytcBoundIframe = true;

        startBgAutoScroll();
        sendExisting(items);

        const obs = new MutationObserver((mutations) => {
            const selector = 'yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer';
            const newNodes = [];

            for (const m of mutations) {
                for (const node of m.addedNodes) {
                    if (!node || node.nodeType !== 1) continue;
                    if (node.matches && node.matches(selector)) {
                        filterSingleMessageNode(node, !!iframeConfig.hideChatEmojis);
                        newNodes.push(node);
                    } else if (node.querySelectorAll) {
                        const targets = node.querySelectorAll(selector);
                        targets.forEach(t => {
                            filterSingleMessageNode(t, !!iframeConfig.hideChatEmojis);
                            newNodes.push(t);
                        });
                    }
                }
            }

            if (newNodes.length === 0) return;

            // Nếu phát hiện đợt nạp hàng loạt (10-20 tin dính chùm lúc khởi tạo): chỉ lấy 4 tin mới nhất!
            const nodesToProcess = (newNodes.length > 5) ? newNodes.slice(-4) : newNodes;

            nodesToProcess.forEach(node => {
                const data = extractMessageData(node);
                if (data) {
                    try { window.top.postMessage({ type: 'YTC_LIVE_CHAT_MSG', payload: data }, '*'); } catch (e) {}
                }
            });
        });
        obs.observe(items, { childList: true });
    }

    function tryFindItems() {
        const items = document.querySelector('yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #chat #items, #items');
        if (items) {
            attach(items);
            try { window.top.postMessage({ type: 'YTC_LIVE_CHAT_READY' }, '*'); } catch (e) {}
            return 'ready';
        }
        if (document.querySelector('yt-live-chat-unavailable-message-renderer')) {
            try { window.top.postMessage({ type: 'YTC_LIVE_CHAT_UNAVAILABLE' }, '*'); } catch (e) {}
            return 'unavailable';
        }
        return 'pending';
    }

    if (tryFindItems() === 'pending') {
        let pollTimer = null;
        const obs = new MutationObserver(() => {
            const state = tryFindItems();
            if (state !== 'pending') {
                obs.disconnect();
                if (pollTimer !== null) nativeClearInterval(pollTimer);
            }
        });
        obs.observe(document.documentElement || document.body, { childList: true, subtree: true });
        nativeSetTimeout(() => obs.disconnect(), 20000);

        pollTimer = nativeSetInterval(() => {
            const state = tryFindItems();
            if (state !== 'pending') {
                nativeClearInterval(pollTimer);
                obs.disconnect();
            }
        }, 500);
        nativeSetTimeout(() => nativeClearInterval(pollTimer), 20000);
    }

    let didClickIframeClose = false;
    let iframeCloseObs = null;
    function tryClickIframeClose() {
        if (isBgFrame || didClickIframeClose || !iframeConfig.hideNativeLiveChat) return false;
        if (isReplayKeepAliveActive()) return true;
        try {
            if (window.top?.userManuallyOpenedChat || window.top?.hasAutoCollapsedChatForCurrentVideo) return true;
            if (window.top?.document?.fullscreenElement || window.top?.document?.querySelector?.('#movie_player.ytp-fullscreen')) return true;
        } catch (e) {}

        const closeBtn = document.querySelector(
            'yt-live-chat-header-renderer #close-button button, ' +
            'yt-live-chat-header-renderer #close-button yt-icon-button, ' +
            'yt-live-chat-header-renderer #close-button yt-button-shape button, ' +
            'yt-live-chat-header-renderer #collapse-button button, ' +
            'yt-live-chat-header-renderer #collapse-button yt-icon-button, ' +
            '#close-button yt-button-renderer button, ' +
            '#close-button yt-icon-button, ' +
            '#close-button button, ' +
            '#collapse-button button, ' +
            'yt-button-shape button[aria-label*="Ẩn" i], ' +
            'yt-button-shape button[aria-label*="Thu gọn" i], ' +
            'yt-button-shape button[aria-label*="Hide" i], ' +
            'yt-button-shape button[aria-label*="Collapse" i], ' +
            'yt-button-shape button[aria-label*="Close" i], ' +
            'yt-button-shape button[aria-label*="Đóng" i], ' +
            'button[aria-label*="Ẩn" i], ' +
            'button[aria-label*="Thu gọn" i], ' +
            'button[aria-label*="Hide" i], ' +
            'button[aria-label*="Collapse" i], ' +
            'button[aria-label*="Close" i], ' +
            'button[aria-label*="Đóng" i]'
        );
        if (closeBtn && closeBtn.offsetParent !== null) {
            didClickIframeClose = true;
            closeBtn.click();
            try {
                if (window.top) window.top.hasAutoCollapsedChatForCurrentVideo = true;
                window.top?.postMessage({ type: 'YTC_NATIVE_CHAT_CLOSED_SUCCESS' }, '*');
            } catch (e) {}
            return true;
        }
        return false;
    }

    function ensureIframeAutoCloseObserver() {
        if (isBgFrame || !iframeConfig.hideNativeLiveChat) return;
        if (!tryClickIframeClose() && !iframeCloseObs) {
            iframeCloseObs = new MutationObserver(() => {
                if (tryClickIframeClose()) {
                    iframeCloseObs.disconnect();
                    iframeCloseObs = null;
                }
            });
            iframeCloseObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
            nativeSetTimeout(() => {
                if (iframeCloseObs) {
                    iframeCloseObs.disconnect();
                    iframeCloseObs = null;
                }
            }, 15000);
        }
    }

    window.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'YTC_CONFIG_UPDATED' && e.data.config) {
            const prevHide = !!iframeConfig.hideNativeLiveChat;
            updateIframeEmojiState(e.data.config);
            if (!prevHide && iframeConfig.hideNativeLiveChat) {
                didClickIframeClose = false;
                ensureIframeAutoCloseObserver();
            }
        }
        if (e.data && e.data.type === 'YTC_REQUEST_EXISTING_MSGS') {
            const items = document.querySelector('yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #chat #items, #items') || document;
            if (items) sendExisting(items);
        }
        if (e.data && e.data.type === 'YTC_NUDGE_NATIVE_REPLAY_HYDRATE') {
            if (isBgFrame) return;
            const hasAnyMsg = !!document.querySelector(
                'yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer'
            );
            if (hasAnyMsg) return;
            const activeItem = document.querySelector(
                '#view-selector a[aria-selected="true"], ' +
                'yt-dropdown-menu a[aria-selected="true"], ' +
                'tp-yt-paper-listbox a[aria-selected="true"], ' +
                '#view-selector tp-yt-paper-item[aria-selected="true"], ' +
                '#view-selector tp-yt-paper-listbox a'
            );
            if (activeItem) {
                try { activeItem.click(); } catch (err) {}
            }
        }
        if (e.data && e.data.type === 'YTC_CLOSE_NATIVE_CHAT') {
            if (isReplayKeepAliveActive()) return;
            try {
                if (window.top?.userManuallyOpenedChat || window.top?.hasAutoCollapsedChatForCurrentVideo) return;
                if (window.top?.document?.fullscreenElement || window.top?.document?.querySelector?.('#movie_player.ytp-fullscreen')) return;
            } catch (err) {}
            const btn = document.querySelector(
                'yt-live-chat-header-renderer #close-button button, ' +
                'yt-live-chat-header-renderer #close-button yt-icon-button, ' +
                'yt-live-chat-header-renderer #close-button yt-button-shape button, ' +
                'yt-live-chat-header-renderer #collapse-button button, ' +
                'yt-live-chat-header-renderer #collapse-button yt-icon-button, ' +
                '#close-button yt-button-renderer button, ' +
                '#close-button yt-icon-button, ' +
                '#close-button button, ' +
                '#collapse-button button, ' +
                'yt-button-shape button[aria-label*="Ẩn" i], ' +
                'yt-button-shape button[aria-label*="Thu gọn" i], ' +
                'yt-button-shape button[aria-label*="Hide" i], ' +
                'yt-button-shape button[aria-label*="Collapse" i], ' +
                'yt-button-shape button[aria-label*="Close" i], ' +
                'yt-button-shape button[aria-label*="Đóng" i], ' +
                'button[aria-label*="Ẩn" i], ' +
                'button[aria-label*="Thu gọn" i], ' +
                'button[aria-label*="Hide" i], ' +
                'button[aria-label*="Collapse" i], ' +
                'button[aria-label*="Close" i], ' +
                'button[aria-label*="Đóng" i]'
            );
            if (btn && btn.offsetParent !== null) {
                didClickIframeClose = true;
                btn.click();
                try {
                    window.top?.postMessage({ type: 'YTC_NATIVE_CHAT_CLOSED_SUCCESS' }, '*');
                } catch (err) {}
            }
        }
    });

    // Tự động đóng từ bên trong iframe nếu là khung chat gốc (không phải iframe chạy ngầm)
    ensureIframeAutoCloseObserver();

    document.addEventListener('click', (e) => {
        if (!e.isTrusted) return;
        const isClose = !!e.target.closest(
            '#close-button, ' +
            '#collapse-button, ' +
            '[aria-label*="Ẩn" i], ' +
            '[aria-label*="Thu gọn" i], ' +
            '[aria-label*="Hide" i], ' +
            '[aria-label*="Collapse" i], ' +
            '[aria-label*="Close" i], ' +
            '[aria-label*="Đóng" i]'
        );
        if (isClose) {
            try {
                window.top.postMessage({ type: 'YTC_NATIVE_CHAT_CLOSED_BY_USER' }, '*');
            } catch (err) {}
        }
    }, true);
}

function isUserInteractingWithChatMenu(doc) {
    const root = doc || document;
    const popups = root.querySelectorAll('tp-yt-iron-dropdown, iron-dropdown, ytd-menu-popup-renderer, tp-yt-paper-listbox');
    for (const popup of popups) {
        if (popup.offsetParent !== null && !popup.hasAttribute('aria-hidden') && popup.style.display !== 'none') {
            return true;
        }
    }
    return false;
}

function processChatNode(node) {
    if (!node || node.nodeType !== 1) return;
    const selector = 'yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer';

    if (node.matches && node.matches(selector)) {
        const data = extractMessageData(node);
        if (data) displayChatMessage(data);
        return;
    }

    if (node.querySelectorAll) {
        const targets = node.querySelectorAll(selector);
        targets.forEach(t => {
            const data = extractMessageData(t);
            if (data) displayChatMessage(data);
        });
    }
}

function observeItemsElement(items) {
    if (!items) return;
    activeObservedChatItems = items;
    if (items._ytcBoundTop) return;
    items._ytcBoundTop = true;

    const obs = new MutationObserver((mutations) => {
        if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return;
        const selector = 'yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer';
        const newNodes = [];

        for (const m of mutations) {
            for (const node of m.addedNodes) {
                if (!node || node.nodeType !== 1) continue;
                if (node.matches && node.matches(selector)) {
                    newNodes.push(node);
                } else if (node.querySelectorAll) {
                    const targets = node.querySelectorAll(selector);
                    targets.forEach(t => newNodes.push(t));
                }
            }
        }

        if (newNodes.length === 0) return;

        // Nếu phát hiện nạp hàng loạt (10-20 tin dính chùm): chỉ lấy 4 tin mới nhất để chống đè
        const nodesToProcess = (newNodes.length > 5) ? newNodes.slice(-4) : newNodes;

        if (newNodes.length > 5) {
            const discarded = newNodes.slice(0, -4);
            discarded.forEach(n => {
                if (n.id) seenMessageIds.add(n.id);
            });
        }

        nodesToProcess.forEach(node => {
            const data = extractMessageData(node);
            if (data && displayChatMessage(data)) {
                replayMessagesDisplayedSinceSeek++;
            }
        });
    });
    obs.observe(items, { childList: true });
}

function findAndObserveItems() {
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
    if (isReplayChatFetcherActive() || hasLiveChatReplaySupport()) return;
    const mainItems = document.querySelectorAll('yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items');
    mainItems.forEach(items => observeItemsElement(items));

    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"], iframe#ytc-bg-live-chat');
    frames.forEach(frame => {
        if (!frame._ytcLoadBound) {
            frame._ytcLoadBound = true;
            frame.addEventListener('load', () => {
                scheduleSessionTimeout(findAndObserveItems, 200);
                scheduleSessionTimeout(findAndObserveItems, 800);
                scheduleSessionTimeout(findAndObserveItems, 1500);
            });
        }
        try {
            const doc = frame.contentDocument || frame.contentWindow?.document;
            if (doc && (doc.location?.href !== 'about:blank' || doc.querySelector('yt-live-chat-item-list-renderer #items, #items'))) {
                let docStyle = doc.getElementById('ytc-iframe-emoji-style');
                if (!docStyle) {
                    docStyle = doc.createElement('style');
                    docStyle.id = 'ytc-iframe-emoji-style';
                    docStyle.textContent = `
                        html.ytc-hide-chat-emojis img.emoji,
                        html.ytc-hide-chat-emojis img.yt-emoji,
                        html.ytc-hide-chat-emojis .emoji,
                        html.ytc-hide-chat-emojis yt-live-chat-paid-sticker-renderer {
                            display: none !important;
                        }
                        html.ytc-hide-chat-emojis .ytc-emoji-only-msg {
                            display: none !important;
                        }
                    `;
                    (doc.head || doc.documentElement).appendChild(docStyle);
                }
                const hideEmojis = !!currentConfig.hideChatEmojis;
                if (doc._ytcHideEmojis !== hideEmojis) {
                    doc._ytcHideEmojis = hideEmojis;
                    doc.documentElement.classList.toggle('ytc-hide-chat-emojis', hideEmojis);
                    if (doc.body) {
                        doc.body.classList.toggle('ytc-hide-chat-emojis', hideEmojis);
                    }
                }
                const iframeItems = doc.querySelectorAll('yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #items');
                if (iframeItems.length > 0) {
                    if (frame.id === 'ytc-bg-live-chat') bgChatIframeReady = true;
                    iframeItems.forEach(items => observeItemsElement(items));
                } else if (!observedChatDocs.has(doc)) {
                    observedChatDocs.add(doc);
                    const docObs = new MutationObserver(() => {
                        const lateItems = doc.querySelectorAll('yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #items');
                        if (lateItems.length > 0) {
                            lateItems.forEach(items => observeItemsElement(items));
                            docObs.disconnect();
                        }
                    });
                    docObs.observe(doc.documentElement || doc.body, { childList: true, subtree: true });
                    nativeSetTimeout(() => docObs.disconnect(), 20000);
                }
            }
        } catch (e) {}
    });
}

// --------------------------------------------------------------------------
// KHỞI CHẠY ĐIỀU PHỐI CHAT CHÍNH (TOP WINDOW)
// --------------------------------------------------------------------------
export function initChatOverlay() {
    if (chatOverlayInitialized) return;
    setChatOverlayInitialized(true);

    setupChatToggleListeners();
    observePlayerChatState();
    observeFullscreenChatPanels();

    document.addEventListener('fullscreenchange', () => {
        const isFs = isPlayerFullscreen();
        const isOpen = isNativeChatOpenInFullscreen();

        if (!isFs) {
            setNativeChatHiddenState(false);
        } else if ((isOpen || userManuallyOpenedChat) && !currentConfig.hideNativeLiveChat && !replayNativeClosedByUser) {
            setUserManuallyOpenedChat(true);
            setNativeChatHiddenState(false);
        } else {
            setNativeChatHiddenState(shouldHideNativeChatInFullscreen());
        }
        syncReplayNativeChatPresentation();
        syncFullscreenNonChatPanelClass();
        syncPlayerFullscreenSize();
        if (currentConfig.chatOverlay === 'danmaku') {
            preserveDanmakuAnimations();
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => preserveDanmakuAnimations());
            }
        }
    });
    let windowResizeTimer = null;
    window.addEventListener('resize', () => {
        if (currentConfig.chatOverlay === 'danmaku') {
            preserveDanmakuAnimations();
        }
        nativeClearTimeout(windowResizeTimer);
        windowResizeTimer = nativeSetTimeout(() => {
            syncPlayerFullscreenSize();
            syncReplayNativeChatPresentation();
            if (currentConfig.chatOverlay === 'danmaku') {
                preserveDanmakuAnimations();
            }
        }, 150);
    });

    window.addEventListener('ytc-close-streamer-box', () => {
        currentConfig.chatOverlay = 'off';
        updateChatOverlayVisibility();
        import('../ui/sync.js').then(m => m.syncPanelState()).catch(() => {});
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            if (currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off') {
                if (currentConfig.chatOverlay === 'danmaku') {
                    startDanmakuScheduler();
                }
                if (!isReplayChatFetcherActive()) {
                    requestExistingMessages();
                }
            }
        }
    });

    document.addEventListener('seeking', (e) => {
        if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return;
        if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
        const v = e.target;
        if (v?.tagName === 'VIDEO' && v.closest?.('#movie_player:not(#inline-preview-player)')) {
            handleReplaySeekStart();
        }
    }, true);

    document.addEventListener('seeked', (e) => {
        if (!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return;
        if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
        const v = e.target;
        if (v?.tagName === 'VIDEO' && v.closest?.('#movie_player:not(#inline-preview-player)')) {
            handleReplaySeekComplete();
        }
    }, true);

    document.addEventListener('playing', (e) => {
        if (!pendingReplayPlaybackRefresh || !currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') return;
        if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
        const v = e.target;
        if (v?.tagName === 'VIDEO' && v.closest?.('#movie_player:not(#inline-preview-player)')) {
            pendingReplayPlaybackRefresh = false;
            if (!isReplayChatFetcherActive() && replayMessagesDisplayedSinceSeek === 0 && hasLiveChatReplaySupport()) {
                findAndObserveItems();
                requestExistingMessages({ ignoreNodes: preSeekDomNodes, allowPaused: true, skipRetries: true });
            }
        }
    }, true);

    window.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'YTC_LIVE_CHAT_READY' && bgChatIframe && e.source === bgChatIframe.contentWindow) {
            bgChatIframeReady = true;
        }
        if (e.data && e.data.type === 'YTC_LIVE_CHAT_UNAVAILABLE') {
            const isFromBg = !!(bgChatIframe && e.source === bgChatIframe.contentWindow);
            const isFromNative = !isFromBg && Array.from(document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe'))
                .some(f => {
                    try { return f.contentWindow === e.source; } catch (err) { return false; }
                });
            if (isFromBg || isFromNative) {
                const vid = (isFromBg ? currentBgVideoId : null) || getCurrentLiveVideoId();
                if (vid) unavailableChatVideoIds.add(vid);
                if (isFromBg) clearBackgroundChatState();
            }
        }
        if (e.data && e.data.type === 'YTC_LIVE_CHAT_MSG' && e.data.payload) {
            // Khi Replay API Fetcher đang chạy, bỏ qua postMessage từ iframe chat gốc
            // để tuyệt đối không bị 2 luồng tin nhắn (mốc cũ + mốc mới) đè lên nhau!
            if (isReplayChatFetcherActive()) return;
            const isBacklog = !!e.data.isBacklog || !!e.data.payload.isBacklog;
            if (displayChatMessage(e.data.payload, isBacklog)) {
                replayMessagesDisplayedSinceSeek++;
            }
        }
        if (e.data && e.data.type === 'YTC_NATIVE_CHAT_CLOSED_BY_USER') {
            setUserManuallyOpenedChat(false);
            setHasAutoCollapsedChatForCurrentVideo(true);
            if (isReplayChatOverlayActive()) {
                replayNativeClosedByUser = true;
                syncReplayNativeChatPresentation();
            }
        }
        if (e.data && e.data.type === 'YTC_NATIVE_CHAT_CLOSED_SUCCESS') {
            setHasAutoCollapsedChatForCurrentVideo(true);
            if (chatAutoCloseObserver) {
                chatAutoCloseObserver.disconnect();
                chatAutoCloseObserver = null;
            }
        }
    });

    if (currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off') {
        findAndObserveItems();
    }
    if (currentConfig.hideNativeLiveChat && !isReplayKeepAliveActive()) {
        setupAutoCloseObserver();
        autoCollapseNativeChatIfOpen();
        scheduleSessionTimeout(autoCollapseNativeChatIfOpen, 300);
        scheduleSessionTimeout(autoCollapseNativeChatIfOpen, 800);
        scheduleSessionTimeout(autoCollapseNativeChatIfOpen, 1500);
    }
    if (currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off') {
        setupTheaterModeObserver();
    }
    syncChatKeepAliveInterval();

    if (location.pathname.startsWith('/watch') || location.pathname.startsWith('/live')) {
        whenElement('#movie_player:not(#inline-preview-player)', () => {
            observePlayerChatState();
            observeFullscreenChatPanels();
            if (currentConfig.chatOverlay && currentConfig.chatOverlay !== 'off') {
                ensureChatOverlayContainers();
                ensureBackgroundLiveChat();
                ensureNativeLiveChatRunning();
            } else {
                disconnectChatBoxObservers();
                removeChatOverlayContainers();
                if (currentConfig.hideNativeLiveChat) {
                    stopAllLiveChatIfDisabled();
                }
            }
        });
    }
}
