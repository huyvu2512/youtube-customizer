// ==========================================================================
// CORE UTILITIES (DOM, TRUSTED TYPES, TIMING)
// ==========================================================================
import { nativeSetTimeout, nativeClearTimeout, nativeRequestAnimationFrame } from './nativeTimers.js';

let ytcPolicy = null;
if (typeof window !== 'undefined' && window.trustedTypes) {
    if (!window.trustedTypes.defaultPolicy) {
        try {
            ytcPolicy = window.trustedTypes.createPolicy('default', {
                createHTML: (html) => html,
                createScript: (script) => script,
                createScriptURL: (url) => url,
            });
        } catch (e) {}
    }
    if (!ytcPolicy) {
        try {
            ytcPolicy = window.trustedTypes.createPolicy('youtubeCustomizer', {
                createHTML: (html) => html,
            });
        } catch (e) {
            try {
                ytcPolicy = window.trustedTypes.defaultPolicy;
            } catch (err) {}
        }
    }
}

export function safeHTML(html) {
    if (!html) return '';
    try {
        if (ytcPolicy) return ytcPolicy.createHTML(html);
        if (window.trustedTypes?.defaultPolicy) return window.trustedTypes.defaultPolicy.createHTML(html);
        return html;
    } catch (e) {
        return html;
    }
}

/**
 * Gán nội dung HTML an toàn 100% không bao giờ bị chặn bởi Content Security Policy (Trusted Types).
 * Sử dụng DOMParser + replaceChildren nếu Trusted Types không khả dụng (hoàn toàn miễn nhiễm CSP sink check).
 */
export function setElementHTML(element, htmlString) {
    if (!element) return;
    const str = htmlString != null ? String(htmlString) : '';

    // Cách 1: Thử gán bằng TrustedHTML nếu có policy
    try {
        if (ytcPolicy) {
            element.innerHTML = ytcPolicy.createHTML(str);
            return;
        }
        if (window.trustedTypes?.defaultPolicy) {
            element.innerHTML = window.trustedTypes.defaultPolicy.createHTML(str);
            return;
        }
    } catch (e) {}

    // Cách 2: Phân tích cú pháp qua DOMParser và gắn node (KHÔNG kích hoạt sink Trusted Types)
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(str, 'text/html');
        element.replaceChildren(...doc.body.childNodes);
        return;
    } catch (e) {}

    // Cách 3: Fallback gán chuỗi trực tiếp
    try {
        element.innerHTML = str;
    } catch (e) {}
}

export function rafThrottle(fn) {
    let scheduled = 0;
    return function(...args) {
        if (scheduled) return;
        scheduled = requestAnimationFrame(() => {
            scheduled = 0;
            fn.apply(this, args);
        });
    };
}

export function whenElement(selector, callback, timeout = 5000) {
    const found = document.querySelector(selector);
    if (found) {
        callback(found);
        return;
    }
    let timer = null;
    const observer = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) {
            nativeClearTimeout(timer);
            observer.disconnect();
            callback(el);
        }
    });
    const root = document.querySelector('ytd-app') || document.documentElement || document;
    observer.observe(root, { childList: true, subtree: true });
    if (timeout > 0) {
        timer = nativeSetTimeout(() => observer.disconnect(), timeout);
    }
}

let cachedWatchPageData = null;

export function isWatchOrLivePath(pathname = (typeof location !== 'undefined' ? location.pathname : '')) {
    return pathname.startsWith('/watch') || pathname.startsWith('/live');
}

export function extractVideoIdFromUrl(href = (typeof location !== 'undefined' ? location.href : '')) {
    if (!href || typeof href !== 'string') return '';
    return (
        href.match(/[?&]v=([^&#]{11})/)?.[1] ||
        href.match(/\/live\/([^?&#/]{11})/)?.[1] ||
        href.match(/\/shorts\/([^?&#/]{11})/)?.[1] ||
        ''
    );
}

function extractPageDataVideoId(data) {
    if (!data || typeof data !== 'object') return '';
    return (
        data?.currentVideoEndpoint?.watchEndpoint?.videoId ||
        data?.playerResponse?.videoDetails?.videoId ||
        data?.response?.currentVideoEndpoint?.watchEndpoint?.videoId ||
        ''
    );
}

function getCurrentWatchVideoId() {
    if (typeof location !== 'undefined') {
        const fromUrl = extractVideoIdFromUrl(location.href);
        if (fromUrl) return fromUrl;
    }
    if (typeof document !== 'undefined') {
        const player = document.querySelector('#movie_player:not(#inline-preview-player)');
        try {
            const id = player?.getVideoData?.()?.video_id;
            if (id) return id;
        } catch (e) {}
        const flexyVid = document.querySelector('ytd-watch-flexy')?.getAttribute?.('video-id');
        if (flexyVid) return flexyVid;
    }
    return '';
}

function getSafeIframeHref(frame) {
    if (!frame) return '';
    try {
        const attr = frame.getAttribute?.('src');
        if (attr) return attr;
    } catch (e) {}
    try {
        if (frame.src) return frame.src;
    } catch (e) {}
    try {
        const winHref = frame.contentWindow?.location?.href;
        if (winHref && winHref !== 'about:blank') return winHref;
    } catch (e) {}
    return '';
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('yt-page-data-fetched', (evt) => {
        const pageData = evt?.detail?.pageData;
        if (pageData && typeof pageData === 'object') {
            cachedWatchPageData = {
                videoId: extractPageDataVideoId(pageData) || getCurrentWatchVideoId(),
                data: pageData
            };
        }
    }, true);

    document.addEventListener('yt-navigate-start', () => {
        cachedWatchPageData = null;
    }, true);
}

export function getPageLiveChatRenderer(pageData) {
    const resolveFrom = (data) => {
        if (!data || typeof data !== 'object') return null;
        const watchNext = data?.contents?.twoColumnWatchNextResults ||
            data?.response?.contents?.twoColumnWatchNextResults ||
            data?.contents?.singleColumnWatchNextResults ||
            data?.response?.contents?.singleColumnWatchNextResults;
        const conversationBar = watchNext?.conversationBar;
        return conversationBar?.liveChatRenderer || conversationBar?.conversationBarRenderer?.liveChatRenderer || null;
    };

    if (pageData !== undefined) {
        return resolveFrom(pageData);
    }

    const currentVid = getCurrentWatchVideoId();
    if (cachedWatchPageData?.data && (!currentVid || !cachedWatchPageData.videoId || cachedWatchPageData.videoId === currentVid)) {
        const r = resolveFrom(cachedWatchPageData.data);
        if (r) return r;
    }

    if (typeof document !== 'undefined') {
        const flexy = document.querySelector('ytd-watch-flexy');
        const flexyData = flexy?.data || flexy?.playerData;
        if (flexyData) {
            const flexyVid = flexy.getAttribute?.('video-id') || extractPageDataVideoId(flexyData);
            if (!currentVid || !flexyVid || flexyVid === currentVid) {
                const r = resolveFrom(flexyData);
                if (r) return r;
            }
        }
    }

    if (typeof window !== 'undefined' && window.ytInitialData) {
        const initVid = extractPageDataVideoId(window.ytInitialData);
        if (!currentVid || !initVid || initVid === currentVid) {
            return resolveFrom(window.ytInitialData);
        }
    }

    return null;
}

function hasReplayContinuation(data) {
    const pending = Array.isArray(data) ? [...data] : [data];
    const seen = new Set();
    while (pending.length) {
        const value = pending.pop();
        if (!value || typeof value !== 'object' || seen.has(value)) continue;
        seen.add(value);
        if (value.liveChatReplayContinuationData?.continuation) return true;
        pending.push(...Object.values(value));
    }
    return false;
}

export function hasLiveChatReplaySupport(pageData) {
    if (typeof document !== 'undefined') {
        const player = document.querySelector('#movie_player:not(#inline-preview-player)');
        try {
            const vd = player?.getVideoData?.();
            if (vd?.isPostLiveDvr === true) return true;
        } catch (e) {}
    }

    const chatFrameEl = typeof document !== 'undefined'
        ? document.querySelector('ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame')
        : null;
    const renderer = getPageLiveChatRenderer(pageData) || chatFrameEl?.data?.liveChatRenderer;
    if (hasReplayContinuation(renderer)) return true;

    if (typeof document === 'undefined') return false;

    const frames = document.querySelectorAll('iframe[src], iframe#chatframe, ytd-live-chat-frame iframe');
    for (const frame of frames) {
        try {
            const href = getSafeIframeHref(frame);
            if (href && new URL(href, location.href).pathname.includes('/live_chat_replay')) return true;
        } catch (e) {}
    }

    if (chatFrameEl?.hasAttribute?.('is-replay')) return true;

    let isLive = false;
    try { isLive = !!document.querySelector('#movie_player:not(#inline-preview-player)')?.getVideoData?.()?.isLive; } catch (e) {}
    if (isLive) return false;

    if (chatFrameEl) {
        const hasShowBtn = !!chatFrameEl.querySelector('#show-hide-button button, #show-hide-button yt-button-shape button, button');
        if (hasShowBtn) return true;
    }

    return false;
}

/** True only when YouTube exposes an actual live chat or replay for this video. */
export function hasLiveOrChatSupport() {
    if (typeof location === 'undefined' || !isWatchOrLivePath(location.pathname)) return false;
    if (location.pathname.startsWith('/live')) return true;

    const player = document.querySelector('#movie_player:not(#inline-preview-player)');
    try {
        const videoData = player?.getVideoData?.();
        if (videoData && (videoData.isLive || videoData.isPostLiveDvr)) return true;
        if (typeof player?.isLive === 'function' && player.isLive()) return true;
    } catch (e) {}

    if (getPageLiveChatRenderer() || hasLiveChatReplaySupport()) return true;

    const frames = document.querySelectorAll(
        'iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"]'
    );
    for (const frame of frames) {
        try {
            const href = getSafeIframeHref(frame);
            if (href && new URL(href, location.href).pathname.includes('/live_chat')) return true;
        } catch (e) {}
    }

    const chatFrameEl = document.querySelector('ytd-live-chat-frame#chat, ytd-live-chat-frame');
    if (chatFrameEl?.data?.liveChatRenderer) return true;

    const chatTeaser = document.querySelector('#chat-teaser, ytd-live-chat-frame #teaser, ytd-live-chat-frame #show-hide-button button');
    if (chatTeaser && (chatTeaser.getClientRects().length || chatFrameEl)) return true;

    const chatButton = document.querySelector('.ytp-live-chat-button, .ytp-chat-button');
    return !!(chatButton && chatButton.getClientRects().length);
}

let toastTimer = null;
/**
 * Hiển thị thông báo Toast nhẹ nhàng ở giữa cạnh dưới màn hình
 */
export function showToast(message, duration = 3000) {
    if (!document.body) return;
    let toast = document.getElementById('ytc-toast-notification');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'ytc-toast-notification';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('ytc-toast-show');
    nativeClearTimeout(toastTimer);
    toastTimer = nativeSetTimeout(() => {
        toast.classList.remove('ytc-toast-show');
    }, duration);
}

