// ==========================================================================
// CHAT DOM MEMORY CLEANER (CAPS CHAT DOM MESSAGES AT ~100 TO PREVENT RAM LEAKS)
// ==========================================================================
import { currentConfig, onConfigChange } from '../core/config.js';
import { nativeSetInterval, nativeClearInterval } from '../core/nativeTimers.js';

let gcInterval = null;
let gcInitialized = false;
const MAX_CHAT_ITEMS = 100;

function isWatchRoute() {
    return location.pathname.startsWith('/watch') || location.pathname.startsWith('/live');
}

function cleanChatContainer(itemsContainer) {
    if (!itemsContainer || !itemsContainer.children) return;
    const count = itemsContainer.children.length;
    if (count <= 120) return;

    const toRemove = count - MAX_CHAT_ITEMS;
    for (let i = 0; i < toRemove; i++) {
        if (itemsContainer.firstElementChild) {
            itemsContainer.firstElementChild.remove();
        }
    }
}

export function performChatMemoryGc() {
    if (!currentConfig.chatMemoryGc) return;
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;

    // 1. Quét container chat trên top window
    const topItems = document.querySelectorAll(
        'yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items'
    );
    topItems.forEach(cleanChatContainer);

    // 2. Quét bên trong các iframe chat (bao gồm iframe gốc và iframe chạy ngầm)
    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"]');
    frames.forEach(frame => {
        try {
            const doc = frame.contentDocument || frame.contentWindow?.document;
            if (doc) {
                const iframeItems = doc.querySelectorAll(
                    'yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items'
                );
                iframeItems.forEach(cleanChatContainer);
            }
        } catch (e) {}
    });
}

export function initChatMemoryGc() {
    if (!gcInitialized) {
        gcInitialized = true;
        onConfigChange(syncChatMemoryGcTimer);
        document.addEventListener('yt-navigate-start', stopChatMemoryGc);
        document.addEventListener('yt-navigate-finish', syncChatMemoryGcTimer);
        window.addEventListener('popstate', syncChatMemoryGcTimer);
    }

    syncChatMemoryGcTimer();
}

function syncChatMemoryGcTimer() {
    if (currentConfig.chatMemoryGc && isWatchRoute()) {
        if (!gcInterval) gcInterval = nativeSetInterval(performChatMemoryGc, 10000);
        return;
    }

    stopChatMemoryGc();
}

export function stopChatMemoryGc() {
    if (gcInterval) {
        nativeClearInterval(gcInterval);
        gcInterval = null;
    }
}
