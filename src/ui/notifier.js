// ==========================================================================
// NOTIFICATIONS: ONBOARDING & REMOTE UPDATE CHECKER
// ==========================================================================
import { APP_VERSION } from '../core/constants.js';
import { currentConfig } from '../core/config.js';
import { t } from '../core/i18n.js';
import { safeHTML, setElementHTML } from '../core/utils.js';
import {
    nativeSetTimeout,
    nativeClearTimeout,
    nativeSetInterval,
    nativeClearInterval
} from '../core/nativeTimers.js';

const ONBOARDING_KEY = `ytc_onboarding_v${APP_VERSION.replace(/\./g, '_')}`;
let updateCheckInitiated = false;
let activeUpdateWatcherCleanup = null;

export function isNewerVersion(remote, current) {
    if (!remote || !current) return false;
    const r = remote.split('.').map(x => parseInt(x, 10) || 0);
    const c = current.split('.').map(x => parseInt(x, 10) || 0);
    for (let i = 0; i < Math.max(r.length, c.length); i++) {
        const rPart = r[i] || 0;
        const cPart = c[i] || 0;
        if (rPart > cPart) return true;
        if (rPart < cPart) return false;
    }
    return false;
}

/**
 * Theo dõi thao tác rời sang Tampermonkey rồi quay lại tab YouTube để tự F5 nạp bản mới.
 * Bao phủ cả 2 cơ chế: chuyển tab (visibilitychange) và cửa sổ cài đặt/popup rời (blur/focus/updateTab.closed).
 */
export function createUpdateReturnWatcher({
    win = typeof window !== 'undefined' ? window : null,
    doc = typeof document !== 'undefined' ? document : null,
    updateTab = null,
    onReload = () => win?.location?.reload?.(),
    minAwayMs = 300,
    reloadDelayMs = 650,
    expireMs = 5 * 60 * 1000
} = {}) {
    if (!win || !doc) return () => {};

    const openedAt = Date.now();
    let leftYouTube = false;
    let leftAt = 0;
    let completed = false;
    let reloadTimer = null;
    let checkTimer = null;
    let expireTimer = null;

    const markLeft = () => {
        if (leftYouTube || completed) return;
        leftYouTube = true;
        leftAt = Date.now();
    };

    const cleanup = () => {
        if (completed) return;
        completed = true;
        doc.removeEventListener('visibilitychange', onVisibilityChange);
        win.removeEventListener('blur', onBlur);
        win.removeEventListener('focus', onFocus);
        win.removeEventListener('pageshow', onFocus);
        nativeClearInterval(checkTimer);
        nativeClearTimeout(expireTimer);
        nativeClearTimeout(reloadTimer);
        if (activeUpdateWatcherCleanup === cleanup) {
            activeUpdateWatcherCleanup = null;
        }
    };

    const triggerReloadIfReturned = () => {
        if (completed || reloadTimer !== null || !leftYouTube) return;
        if (Date.now() - leftAt < minAwayMs) return;
        if (doc.visibilityState === 'hidden') return;

        doc.removeEventListener('visibilitychange', onVisibilityChange);
        win.removeEventListener('blur', onBlur);
        win.removeEventListener('focus', onFocus);
        win.removeEventListener('pageshow', onFocus);
        nativeClearInterval(checkTimer);
        nativeClearTimeout(expireTimer);

        // Chờ ngắn để Tampermonkey kịp ghi bản userscript mới trước khi reload
        reloadTimer = nativeSetTimeout(() => {
            completed = true;
            if (activeUpdateWatcherCleanup === cleanup) {
                activeUpdateWatcherCleanup = null;
            }
            onReload();
        }, reloadDelayMs);
    };

    const onBlur = () => {
        markLeft();
    };

    const onVisibilityChange = () => {
        if (doc.visibilityState === 'hidden') {
            markLeft();
            return;
        }
        if (doc.visibilityState === 'visible') {
            triggerReloadIfReturned();
        }
    };

    const onFocus = () => {
        triggerReloadIfReturned();
    };

    doc.addEventListener('visibilitychange', onVisibilityChange);
    win.addEventListener('blur', onBlur);
    win.addEventListener('focus', onFocus);
    win.addEventListener('pageshow', onFocus);

    checkTimer = nativeSetInterval(() => {
        if (completed || reloadTimer !== null) return;
        const hasFocus = typeof doc.hasFocus === 'function' ? doc.hasFocus() : true;
        let isTabClosed = false;
        try { isTabClosed = !!updateTab?.closed; } catch (e) {}

        if (doc.visibilityState === 'hidden' || !hasFocus || (isTabClosed && Date.now() - openedAt >= 200)) {
            markLeft();
        }
        if (leftYouTube && doc.visibilityState !== 'hidden' && hasFocus && (!updateTab || isTabClosed)) {
            triggerReloadIfReturned();
        }
    }, 350);

    expireTimer = nativeSetTimeout(cleanup, expireMs);
    return cleanup;
}

/** Open the userscript update page only after an explicit user action.
 * Reload YouTube when the user returns from Tampermonkey.
 */
export function openUpdatePage(url) {
    const updateTab = window.open(url, '_blank');
    if (!updateTab) return false;

    if (activeUpdateWatcherCleanup) {
        activeUpdateWatcherCleanup();
        activeUpdateWatcherCleanup = null;
    }
    activeUpdateWatcherCleanup = createUpdateReturnWatcher({ updateTab });
    return true;
}

export function showTipCard(btn, { badge, badgeBg, title, desc, btnText, onAction, onClose, tipId = 'ytc-onboarding-tip' }) {
    if (!btn || document.getElementById(tipId)) return;

    const tip = document.createElement('div');
    tip.id = tipId;
    setElementHTML(tip, `
        <div class="ytc-onboarding-arrow"></div>
        <div class="ytc-onboarding-header">
            <span class="ytc-onboarding-badge"${badgeBg ? ` style="background:${badgeBg};"` : ''}></span>
            <button class="ytc-onboarding-close" title="${t('btn_close')}">✕</button>
        </div>
        <div class="ytc-onboarding-content">
            <div class="ytc-onboarding-title"></div>
            <div class="ytc-onboarding-desc"></div>
        </div>
        <div class="ytc-onboarding-footer">
            <button class="ytc-onboarding-btn"></button>
        </div>
    `);
    const badgeEl = tip.querySelector('.ytc-onboarding-badge');
    const titleEl = tip.querySelector('.ytc-onboarding-title');
    const descEl = tip.querySelector('.ytc-onboarding-desc');
    const btnEl = tip.querySelector('.ytc-onboarding-btn');
    if (badgeEl) badgeEl.textContent = badge || '';
    if (titleEl) titleEl.textContent = title || '';
    if (descEl) descEl.textContent = desc || '';
    if (btnEl) btnEl.textContent = btnText || '';

    document.body.appendChild(tip);

    const updateTipPos = () => {
        const targetBtn = document.getElementById('ytc-settings-btn') || btn;
        if (!targetBtn || !targetBtn.isConnected || !tip.isConnected) return;
        const rect = targetBtn.getBoundingClientRect();
        if (rect.width === 0 || rect.bottom === 0) return;
        tip.style.top = `${rect.bottom + 12}px`;
        tip.style.right = `${Math.max(10, window.innerWidth - rect.right - 10)}px`;
    };

    updateTipPos();
    window.addEventListener('resize', updateTipPos);
    const tipTimers = [
        nativeSetTimeout(updateTipPos, 200),
        nativeSetTimeout(updateTipPos, 600),
        nativeSetTimeout(updateTipPos, 1500)
    ];

    const dismissTip = () => {
        tipTimers.forEach(id => nativeClearTimeout(id));
        window.removeEventListener('resize', updateTipPos);
        tip.remove();
    };

    const actionBtn = tip.querySelector('.ytc-onboarding-btn');
    if (actionBtn) {
        actionBtn.addEventListener('click', () => {
            if (onAction) onAction();
            dismissTip();
        });
    }

    const closeBtn = tip.querySelector('.ytc-onboarding-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            if (onClose) onClose();
            dismissTip();
        });
    }

    btn.addEventListener('click', dismissTip, { once: true });
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? nativeSetTimeout(() => controller.abort(), timeoutMs) : null;
    try {
        return await fetch(url, {
            ...options,
            ...(controller ? { signal: controller.signal } : {})
        });
    } finally {
        if (timer !== null) nativeClearTimeout(timer);
    }
}

/**
 * Kiểm tra phiên bản mới trực tiếp từ GitHub (miễn phí, không tốn quota Vercel):
 * 1. api.github.com
 * 2. raw.githubusercontent.com (fallback)
 * 3. cdn.jsdelivr.net (fallback)
 */
export async function fetchRemotePackage() {
    const now = Date.now();

    // 1. Ưu tiên: GitHub API (không bị cache 5 phút của Fastly CDN)
    try {
        const apiRes = await fetchJsonWithTimeout(`https://api.github.com/repos/huyvu2512/youtube-customizer/contents/package.json?ref=main&_t=${now}`, {
            headers: { 'Accept': 'application/vnd.github.v3+json' },
            cache: 'no-store'
        });
        if (apiRes.ok) {
            const data = await apiRes.json();
            if (data && data.version) {
                return data;
            } else if (data && data.content && data.encoding === 'base64') {
                try {
                    const parsed = JSON.parse(decodeURIComponent(escape(atob(data.content.replace(/\s/g, '')))));
                    if (parsed && parsed.version) return parsed;
                } catch (err) {}
            }
        }
    } catch (e) {}

    // 2. Dự phòng: raw.githubusercontent.com trực tiếp
    try {
        const rawRes = await fetchJsonWithTimeout(`https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/package.json?_t=${now}`, {
            cache: 'no-store'
        });
        if (rawRes.ok) {
            const data = await rawRes.json();
            if (data && data.version) return data;
        }
    } catch (e) {}

    // 3. Dự phòng jsDelivr CDN
    try {
        const jsdelivrRes = await fetchJsonWithTimeout(`https://cdn.jsdelivr.net/gh/huyvu2512/youtube-customizer@main/package.json?_t=${now}`, {
            cache: 'no-store'
        });
        if (jsdelivrRes.ok) {
            const data = await jsdelivrRes.json();
            if (data && data.version) return data;
        }
    } catch (e) {}

    return null;
}

export function checkForUpdates(btn) {
    if (updateCheckInitiated) return;
    const targetBtn = document.getElementById('ytc-settings-btn') || btn;
    if (!targetBtn) return;
    updateCheckInitiated = true;

    const CACHE_KEY = 'ytc_remote_ver_cache';
    const now = Date.now();

    const renderUpdateNotification = (remoteVer) => {
        if (!remoteVer || !isNewerVersion(remoteVer, APP_VERSION)) return false;

        const dismissedKey = `ytc_dismiss_ver_${remoteVer.replace(/\./g, '_')}`;
        try {
            if (localStorage.getItem(dismissedKey) === 'true') return false;
        } catch (e) {}

        const oldTip = document.getElementById('ytc-onboarding-tip');
        if (oldTip) oldTip.remove();

        const currentBtn = document.getElementById('ytc-settings-btn') || btn;
        showTipCard(currentBtn, {
            badge: t('update_new_badge'),
            title: `${t('update_available_title')} v${remoteVer}`,
            desc: `YouTube Customizer v${remoteVer} — ${t('update_available_desc')}`,
            btnText: t('update_now_btn'),
            onAction: () => {
                const updateUrl = `https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=${remoteVer}`;
                if (!openUpdatePage(updateUrl)) {
                    window.open('https://github.com/huyvu2512/youtube-customizer/releases', '_blank');
                }
                try { localStorage.setItem(dismissedKey, 'true'); } catch (e) {}
            },
            onClose: () => {
                try { localStorage.setItem(dismissedKey, 'true'); } catch (e) {}
            }
        });
        return true;
    };

    try {
        const cachedRaw = localStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (cached && cached.version && (now - cached.time < 30 * 60 * 1000)) {
                renderUpdateNotification(cached.version);
                return;
            }
        }
    } catch (e) {}

    fetchRemotePackage()
        .then(data => {
            if (data && data.version) {
                try {
                    localStorage.setItem(CACHE_KEY, JSON.stringify({ version: data.version, time: Date.now() }));
                } catch (e) {}
                renderUpdateNotification(data.version);
            }
        })
        .catch(() => {
            updateCheckInitiated = false;
        });
}

export function setupOnboardingAndUpdates(btn) {
    if (!btn) return;

    if (document.getElementById('ytc-onboarding-tip')) {
        const existingTip = document.getElementById('ytc-onboarding-tip');
        if (existingTip && btn.isConnected) {
            const rect = btn.getBoundingClientRect();
            if (rect.width > 0 && rect.bottom > 0) {
                existingTip.style.top = `${rect.bottom + 12}px`;
                existingTip.style.right = `${Math.max(10, window.innerWidth - rect.right - 10)}px`;
            }
        }
        return;
    }

    checkForUpdates(btn);

    nativeSetTimeout(() => {
        if (document.getElementById('ytc-onboarding-tip')) return;
        try {
            if (localStorage.getItem(ONBOARDING_KEY) === 'true') return;
        } catch (e) { return; }

        showTipCard(btn, {
            badge: `${t('onboarding_badge_prefix')} v${APP_VERSION}`,
            title: t('onboarding_title'),
            desc: t('onboarding_desc'),
            btnText: t('onboarding_done'),
            onAction: () => {
                try { localStorage.setItem(ONBOARDING_KEY, 'true'); } catch (e) {}
            },
            onClose: () => {
                try { localStorage.setItem(ONBOARDING_KEY, 'true'); } catch (e) {}
            }
        });
    }, 600);
}

/**
 * Kiểm tra phiên bản nền; không tự mở trang cập nhật hoặc tải lại YouTube.
 */
export async function checkAndAutoUpdate(force = false) {
    if (!currentConfig.autoUpdate && !force) return;
    if (window.self !== window.top) return;

    if (window.__ytc_auto_update_checked && !force) return;
    window.__ytc_auto_update_checked = true;

    try {
        const pkg = await fetchRemotePackage();
        if (pkg && pkg.version && isNewerVersion(pkg.version, APP_VERSION)) {
            console.info(`[YouTube Customizer] Có phiên bản mới v${pkg.version}; hãy dùng nút Kiểm tra cập nhật để mở Tampermonkey.`);
        }
    } catch (err) {
        console.warn('[YouTube Customizer] Tự động kiểm tra cập nhật thất bại:', err);
    }
}
