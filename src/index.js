// ==========================================================================
// YOUTUBE CUSTOMIZER - KHỞI TẠO, CẤU HÌNH & ĐIỀU PHỐI VÒNG ĐỜI (ENTRYPOINT)
// ==========================================================================
import styles from './styles.css';
import {
    CONFIG_KEY,
    DEFAULT_CONFIG,
    loadConfig,
    saveConfig,
    currentConfig,
    applyConfigToRoot,
    onConfigChange
} from './core/config.js';
import { whenElement, isWatchOrLivePath } from './core/utils.js';
import { nativeSetInterval, nativeClearInterval } from './core/nativeTimers.js';
import {
    applyHomeGridColumns,
    setupLogoObserver,
    syncLogoObserver,
    invalidateFeedScan,
    hasActiveFeedFilters,
    needsFeedObserver,
    setupFeedShelvesObserver,
    syncFeedObserver,
    dismissPromoBanners,
    setupPromoObserver,
    isHomeFeedPath,
    initMixFilter,
    initQualityManager
} from './features/index.js';
import {
    bindGlobalKeys,
    setWatchLoading,
    setupFullscreenLock,
    initLetterboxBackdrop,
    initAutoLiveSync,
    resetAutoLiveState,
    checkInitialLiveSnap,
    initLiveDvrHook,
    initTimeLock,
    normalizeTimeDisplay,
    initAmbientLight,
    applyAmbientLightingState
} from './player/index.js';
import {
    initChatOverlay,
    updateChatOverlayVisibility,
    initIframeChatSender,
    resetChatCollapseState,
    autoCollapseNativeChatIfOpen,
    setupAutoCloseObserver
} from './chat/index.js';
import {
    ensureSettingsElements,
    setupSettingsObserver,
    syncPanelState,
    checkAndAutoUpdate
} from './ui/index.js';
import {
    initCodecBlocker,
    initDisableChaptersHook,
    syncDisableChaptersUI,
    initSponsorBlock,
    initCpuTamer,
    initOptimization,
    applyAudioOnlyState
} from './optimization/index.js';
import {
    initSubtitleInterceptor,
    resetSubtitleStateOnNavigate
} from './subtitles/subtitleEngine.js';
import { initTelemetry } from './analytics/firebaseClient.js';

// Re-export for compatibility
export { CONFIG_KEY, DEFAULT_CONFIG, loadConfig, saveConfig, currentConfig, applyConfigToRoot };

// Khởi chạy hook CPU Tamer, Codec Blocker, Live DVR và Tắt chia đoạn ngay từ đầu trong top window
if (window.self === window.top) {
    initCpuTamer();
    initCodecBlocker();
    initDisableChaptersHook();
    initLiveDvrHook();
    initSubtitleInterceptor();
}

// --------------------------------------------------------------------------
// NẠP STYLESHEET
// --------------------------------------------------------------------------
function injectStyles(css) {
    const style = document.createElement('style');
    style.id = 'yt-customizer-styles';
    style.textContent = css;

    const target = document.head || document.documentElement;
    if (target) {
        target.appendChild(style);
    } else {
        const docObserver = new MutationObserver(() => {
            const t = document.head || document.documentElement;
            if (t) {
                docObserver.disconnect();
                if (!document.getElementById('yt-customizer-styles')) {
                    t.appendChild(style);
                }
            }
        });
        docObserver.observe(document, { childList: true });
    }
}

// --------------------------------------------------------------------------
// ĐIỀU PHỐI VÒNG ĐỜI ỨNG DỤNG (TOP WINDOW VS IFRAME)
// --------------------------------------------------------------------------
if (window.self !== window.top) {
    if (location.pathname.includes('live_chat')) {
        initIframeChatSender();
    }
} else {
    injectStyles(styles);

    // Đăng ký đồng bộ layout & overlay mỗi khi config thay đổi
    onConfigChange(() => {
        applyHomeGridColumns();
        syncLogoObserver();
        syncFeedObserver();
        invalidateFeedScan(document);
        applyAmbientLightingState();
        updateChatOverlayVisibility();
        applyAudioOnlyState();
        syncDisableChaptersUI();
        if (currentConfig.autoDismissPromos) {
            dismissPromoBanners(document);
        }
        if (!currentConfig.autoLiveSync) {
            resetAutoLiveState();
        }
    });

    applyConfigToRoot(false);
    bindGlobalKeys();
    checkAndAutoUpdate();
    initTelemetry();

    function onNavigate() {
        // Chuyển video khác hoặc về trang chủ: BẮT BUỘC TẮT LUÔN Live Chat
        currentConfig.chatOverlay = 'off';
        resetChatCollapseState();
        resetSubtitleStateOnNavigate();
        updateChatOverlayVisibility();

        applyConfigToRoot(false);
        syncLogoObserver();
        syncFeedObserver();
        ensureSettingsElements();
        syncPanelState();
        bindGlobalKeys();
        setupFullscreenLock();
        initLetterboxBackdrop();
        dismissPromoBanners(document);
        initChatOverlay();
        initOptimization();
        if (currentConfig.hideNativeLiveChat) {
            setupAutoCloseObserver();
        }
        initAutoLiveSync();
        resetAutoLiveState();
        checkInitialLiveSnap();
        normalizeTimeDisplay();
        applyAmbientLightingState();
        syncDisableChaptersUI();

        if (isWatchOrLivePath()) {
            setWatchLoading(true);
        }
        applyHomeGridColumns();
        if (isHomeFeedPath() || hasActiveFeedFilters()) {
            invalidateFeedScan(document);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', onNavigate, { once: true });
    } else {
        onNavigate();
    }

    document.addEventListener('yt-navigate-start', () => {
        currentConfig.chatOverlay = 'off';
        resetChatCollapseState();
        resetSubtitleStateOnNavigate();
        updateChatOverlayVisibility();
        applyConfigToRoot(false);
        syncPanelState();
        if (isWatchOrLivePath()) {
            setWatchLoading(true);
        }
    });

    window.addEventListener('popstate', () => {
        resetSubtitleStateOnNavigate();
        applyConfigToRoot(false);
        if (!isWatchOrLivePath()) {
            currentConfig.chatOverlay = 'off';
            updateChatOverlayVisibility();
            syncPanelState();
        }
    });

    document.addEventListener('yt-page-data-updated', () => {
        if (!isWatchOrLivePath()) {
            currentConfig.chatOverlay = 'off';
            updateChatOverlayVisibility();
            syncPanelState();
        } else {
            syncPanelState();
        }
        applyConfigToRoot(false);
        syncDisableChaptersUI();
        applyHomeGridColumns();
        syncFeedObserver();
        if (needsFeedObserver()) {
            invalidateFeedScan(document);
        }
    });

    document.addEventListener('yt-navigate-finish', onNavigate);
    window.addEventListener('resize', applyHomeGridColumns);

    // Kích hoạt các observer bền bỉ
    setupLogoObserver();
    setupSettingsObserver();
    setupFeedShelvesObserver();
    setupPromoObserver();
    setupFullscreenLock();
    initLetterboxBackdrop();
    initChatOverlay();
    initAutoLiveSync();
    initMixFilter();
    initQualityManager();
    initTimeLock();
    initAmbientLight();

    if (isWatchOrLivePath()) {
        setWatchLoading(true);
    }

    if (isHomeFeedPath()) {
        whenElement('ytd-rich-grid-renderer', applyHomeGridColumns);

        let gridRetryCount = 0;
        const gridRetryInterval = nativeSetInterval(() => {
            if (!isHomeFeedPath()) {
                nativeClearInterval(gridRetryInterval);
                return;
            }
            gridRetryCount++;
            applyHomeGridColumns();
            if ((currentConfig.columns || 3) === 3 || document.querySelector('ytd-rich-grid-renderer ytd-rich-item-renderer') || gridRetryCount >= 10) {
                nativeClearInterval(gridRetryInterval);
            }
        }, 250);
    }
}
