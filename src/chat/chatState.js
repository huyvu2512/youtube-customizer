// ==========================================================================
// CHAT OVERLAY STATE & CONTAINER MANAGEMENT
// ==========================================================================
import { currentConfig } from '../core/config.js';
import { setElementHTML } from '../core/utils.js';
import { nativeSetTimeout } from '../core/nativeTimers.js';

export const CHATBOX_POS_KEY = 'ytc_chatbox_pos';

export let chatOverlayInitialized = false;
export function setChatOverlayInitialized(v) { chatOverlayInitialized = v; }

export let danmakuContainer = null;
export let streamerBox = null;
export let streamerMessages = null;

// Bộ nhớ đệm khử trùng lặp tin nhắn
export const seenMessageIds = new Set();
export function isDuplicateMessage(id, author, text) {
    if (id) {
        if (seenMessageIds.has(id)) return true;
        seenMessageIds.add(id);
        if (seenMessageIds.size > 600) {
            const first = seenMessageIds.values().next().value;
            seenMessageIds.delete(first);
        }
        return false;
    }
    const key = `${author}:${text}`;
    if (seenMessageIds.has(key)) return true;
    seenMessageIds.add(key);
    nativeSetTimeout(() => seenMessageIds.delete(key), 3500);
    return false;
}

export let isNativeChatHiddenByScript = false;
let isSyncingPlayerSize = false;

export function setNativeChatHiddenState(hidden) {
    const next = !!hidden;
    if (isNativeChatHiddenByScript === next) return;
    isNativeChatHiddenByScript = next;
    const root = document.documentElement;
    const body = document.body;
    if (next) {
        root.setAttribute('data-ytc-chat-hidden', 'true');
        if (body) body.setAttribute('data-ytc-chat-hidden', 'true');
    } else {
        root.removeAttribute('data-ytc-chat-hidden');
        if (body) body.removeAttribute('data-ytc-chat-hidden');
    }
    syncPlayerFullscreenSize();
}

export function syncPlayerFullscreenSize() {
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
    if (isSyncingPlayerSize) return;
    isSyncingPlayerSize = true;
    try {
        const player = document.querySelector('#movie_player:not(#inline-preview-player)');
        if (!player) return;
        const video = player.querySelector('video.html5-main-video') || player.querySelector('video');
        if (video && video.dataset.ytcOverridden) {
            delete video.dataset.ytcOverridden;
            video.style.width = '';
            video.style.height = '';
            video.style.left = '';
            video.style.top = '';
        }
        if (typeof player.setInternalSize === 'function') {
            try { player.setInternalSize(); } catch (e) {}
        }
    } catch (e) {
    } finally {
        isSyncingPlayerSize = false;
    }
}

export function removeChatOverlayContainers() {
    const dContainer = document.getElementById('ytc-danmaku-container') || danmakuContainer;
    if (dContainer) dContainer.remove();
    danmakuContainer = null;

    const sBox = document.getElementById('ytc-streamer-box') || streamerBox;
    if (sBox) sBox.remove();
    streamerBox = null;
    streamerMessages = null;
}

export function ensureChatOverlayContainers() {
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/live')) return;
    const mode = currentConfig.chatOverlay || 'off';
    if (mode === 'off') {
        removeChatOverlayContainers();
        return;
    }

    const player = document.querySelector('#movie_player:not(#inline-preview-player)');
    if (!player) return;

    if (mode === 'danmaku') {
        const sBox = document.getElementById('ytc-streamer-box') || streamerBox;
        if (sBox) sBox.remove();
        streamerBox = null;
        streamerMessages = null;

        let dContainer = document.getElementById('ytc-danmaku-container');
        if (!dContainer) {
            dContainer = document.createElement('div');
            dContainer.id = 'ytc-danmaku-container';
            player.appendChild(dContainer);
        } else if (dContainer.parentElement !== player) {
            player.appendChild(dContainer);
        }
        danmakuContainer = dContainer;
        return;
    }

    if (mode === 'streamer') {
        const dContainer = document.getElementById('ytc-danmaku-container') || danmakuContainer;
        if (dContainer) dContainer.remove();
        danmakuContainer = null;

        let sBox = document.getElementById('ytc-streamer-box');
        if (!sBox) {
            sBox = document.createElement('div');
            sBox.id = 'ytc-streamer-box';
            setElementHTML(sBox, `
                <div class="ytc-box-header">
                    <span class="ytc-box-title">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" style="flex-shrink:0;"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
                        Live Chat
                    </span>
                    <button class="ytc-box-close" title="Ẩn khung chat" aria-label="Ẩn khung chat">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                <div class="ytc-box-messages"></div>
                <div class="ytc-box-resize" title="Kéo để thay đổi kích thước"></div>
            `);
            player.appendChild(sBox);

            const closeBtn = sBox.querySelector('.ytc-box-close');
            if (closeBtn) {
                closeBtn.onclick = (e) => {
                    e.stopPropagation();
                    sBox.style.display = 'none';
                    window.dispatchEvent(new CustomEvent('ytc-close-streamer-box'));
                };
            }
        } else if (sBox.parentElement !== player) {
            player.appendChild(sBox);
        }
        streamerBox = sBox;
        streamerMessages = sBox.querySelector('.ytc-box-messages');
    }
}
