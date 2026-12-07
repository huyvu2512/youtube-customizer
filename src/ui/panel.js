// ==========================================================================
// SETTINGS PANEL UI & MASTHEAD GEAR OBSERVER
// ==========================================================================
import { currentConfig, saveConfig, applyConfigToRoot } from '../core/config.js';
import { safeHTML, setElementHTML, whenElement, rafThrottle, hasLiveOrChatSupport } from '../core/utils.js';
import { nativeSetTimeout, nativeSetInterval, nativeClearInterval } from '../core/nativeTimers.js';
import {
    APP_VERSION,
    GEAR_SVG,
    GRID_SVG,
    SHORTS_SVG,
    GAMEPAD_SVG,
    YOUTUBE_SVG,
    SEARCH_SVG,
    KEYBOARD_SVG,
    CROWN_SVG,
    COMPASS_SVG,
    LAYOUT_TAB_SVG,
    SHIELD_TAB_SVG,
    PLAYER_TAB_SVG,
    POST_SVG,
    ENDSCREEN_SVG,
    BELL_OFF_SVG,
    WATERMARK_SVG,
    REWIND_SVG,
    MESSAGE_SVG,
    RADIO_SVG,
    CHAT_OFF_SVG,
    EMOJI_OFF_SVG,
    OPTIMIZE_TAB_SVG,
    CPU_SVG,
    BROOM_SVG,
    HEADPHONES_SVG,
    INFINITY_SVG,
    CHAPTERS_OFF_SVG,
    SPONSOR_SKIP_SVG,
    SPEED_GAUGE_SVG,
    SHIELD_CHECK_SVG,
    PLAYLIST_SVG,
    QUALITY_SVG,
    INFO_TAB_SVG,
    REFRESH_SVG,
    UPDATE_SVG,
    USER_SVG,
    BUG_SVG,
    GIFT_SVG,
    EXTERNAL_LINK_SVG,
    SHOPPING_SVG,
    GLOBE_SVG,
    AMBIENT_LIGHT_SVG,
    SUBTITLES_TAB_SVG,
    TTS_SVG,
    KEY_SVG
} from '../core/constants.js';
import { SUPPORTED_LANGUAGES, getLanguageInfo, t } from '../core/i18n.js';
import { syncPanelState } from './sync.js';
import { setupOnboardingAndUpdates, isNewerVersion, fetchRemotePackage, openUpdatePage } from './notifier.js';
import { startPerfMonitoring, stopPerfMonitoring } from './perfMonitor.js';
import {
    SUBTITLE_TARGET_LANGUAGES,
    resolveDefaultTargetLang,
    hasSubtitleSupport,
    getSubtitleCapabilityState,
    getTtsUiContext,
    getAvailableCaptionTracks,
    getLiveSpeechLanguageChoices,
    getVoicesForLanguage,
    getSubtitleStatus,
    onSubtitleStatusChange,
    startFullSubtitleTranslation,
    stopSubtitleTranslation,
    refreshSubtitleDisplay,
    stopTtsPlayback,
    syncNativeCaptionTtsMode,
    syncActiveTtsPlaybackRate,
    applyAudioDucking
} from '../subtitles/subtitleEngine.js';
import { isAiConfigured, testAiConnection } from '../subtitles/aiClient.js';

export function updatePanelLanguage(targetPanel) {
    const panel = targetPanel || document.getElementById('ytc-settings-panel');
    if (!panel) return;

    panel.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (!key) return;
        const translated = t(key);
        el.textContent = translated;
    });

    panel.querySelectorAll('[data-i18n-title]').forEach((el) => {
        const key = el.getAttribute('data-i18n-title');
        if (key) el.setAttribute('title', t(key));
    });

    const labelEl = document.getElementById('ytc-lang-current-label');
    const selectedCode = currentConfig.language || 'auto';
    const langInfo = getLanguageInfo(selectedCode);
    if (labelEl) labelEl.textContent = selectedCode === 'auto' ? t('quality_auto') : langInfo.name;

    const autoLangItem = document.querySelector('#ytc-lang-menu .ytc-dropdown-item[data-code="auto"]');
    if (autoLangItem) autoLangItem.textContent = t('quality_auto');

    const qualityBadge = panel.querySelector('.ytc-quality-badge');
    if (qualityBadge) {
        const q = currentConfig.preferredQuality || 'auto';
        if (q === 'auto') qualityBadge.textContent = t('quality_auto').toUpperCase();
        else if (q === 'max') qualityBadge.textContent = t('quality_max').toUpperCase();
        else qualityBadge.textContent = q.toUpperCase();
    }

    if (typeof panel._syncAiCardUI === 'function') {
        panel._syncAiCardUI();
    }
    syncSubtitlesTabUI(panel);
}

let selectedSubSourceKey = '';

const FLOATING_MENU_IDS = [
    'ytc-lang-menu',
    'ytc-sub-source-menu',
    'ytc-sub-target-menu',
    'ytc-sub-voice-menu',
    'ytc-ai-provider-menu'
];

function getAiProviders() {
    return [
        { id: 'off', label: t('api_provider_off') },
        { id: 'gemini', label: 'Gemini' },
        { id: 'openai', label: 'OpenAI' },
        { id: 'custom', label: t('api_provider_custom') }
    ];
}

export function closeAllFloatingMenus(exceptId = '') {
    for (const id of FLOATING_MENU_IDS) {
        if (id === exceptId) continue;
        const menu = document.getElementById(id);
        if (menu) menu.classList.remove('open');
        const triggerId = id.replace('-menu', '-trigger');
        const trigger = document.getElementById(triggerId);
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }
}

function positionFloatingMenu(trigger, menu, alignRight = false) {
    const rect = trigger.getBoundingClientRect();
    menu.style.position = 'fixed';
    menu.style.zIndex = '10000000';
    if (alignRight) {
        menu.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
        menu.style.left = 'auto';
        menu.style.width = '';
    } else {
        menu.style.width = `${Math.max(160, Math.round(rect.width))}px`;
        menu.style.left = `${Math.max(8, Math.round(rect.left))}px`;
        menu.style.right = 'auto';
    }
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 240 && rect.top > 240) {
        menu.style.top = 'auto';
        menu.style.bottom = `${window.innerHeight - rect.top + 4}px`;
    } else {
        menu.style.top = `${rect.bottom + 4}px`;
        menu.style.bottom = 'auto';
    }
}

function ensureFloatingSubMenu(id) {
    let menu = document.getElementById(id);
    if (!menu) {
        menu = document.createElement('div');
        menu.id = id;
        menu.className = 'ytc-floating-dropdown-menu';
        menu.setAttribute('role', 'listbox');
        (document.body || document.documentElement).appendChild(menu);
    }
    return menu;
}

export function syncSubtitlesTabUI(targetPanel) {
    const panel = targetPanel || document.getElementById('ytc-settings-panel');
    if (!panel) return;

    const mainCard = panel.querySelector('#ytc-sub-main-card');
    const sourceTrigger = panel.querySelector('#ytc-sub-source-trigger');
    const sourceLabel = panel.querySelector('#ytc-sub-source-label');
    const targetTrigger = panel.querySelector('#ytc-sub-target-trigger');
    const targetLabel = panel.querySelector('#ytc-sub-target-label');
    const voiceTrigger = panel.querySelector('#ytc-sub-voice-trigger');
    const voiceLabel = panel.querySelector('#ytc-sub-voice-label');
    const translateBtn = panel.querySelector('#ytc-sub-translate-btn');
    const stopBtn = panel.querySelector('#ytc-sub-stop-btn');
    const status = getSubtitleStatus();
    const capState = getSubtitleCapabilityState();
    const subSupported = capState === 'native' || capState === 'speech';
    const ttsCtx = getTtsUiContext();
    const displayModeEnabled = Boolean(status.isActive);
    const ttsEnabled = Boolean(ttsCtx.enabled);
    const modeRow = panel.querySelector('#ytc-row-sub-mode');
    const ttsRow = panel.querySelector('#ytc-row-sub-tts');
    const ttsBox = panel.querySelector('#ytc-sub-tts-box');
    const ttsCheckbox = panel.querySelector('#ytc-chk-sub-tts');

    if (mainCard) {
        mainCard.classList.toggle('ytc-disabled', !subSupported);
    }
    if (modeRow) {
        modeRow.classList.toggle('ytc-disabled', !displayModeEnabled);
        modeRow.querySelectorAll('.ytc-sub-mode-btn').forEach(btn => {
            btn.disabled = !displayModeEnabled;
        });
    }
    if (ttsRow) {
        ttsRow.classList.toggle('ytc-disabled', !ttsEnabled);
    }
    if (ttsBox) {
        ttsBox.classList.toggle('ytc-disabled', !ttsEnabled);
    }
    if (ttsCheckbox) {
        ttsCheckbox.disabled = !ttsEnabled;
        ttsCheckbox.checked = Boolean(ttsEnabled && currentConfig.subtitleTts);
    }

    // 1. Nạp danh sách phụ đề gốc (hoặc danh sách Ngôn ngữ nói trực tiếp nếu video/live không có CC và trình duyệt >= Chrome 135)
    const tracks = getAvailableCaptionTracks();
    const sourceMenu = ensureFloatingSubMenu('ytc-sub-source-menu');
    sourceMenu.replaceChildren();
    if (tracks.length === 0) {
        if (capState === 'speech') {
            const speechChoices = getLiveSpeechLanguageChoices();
            if (!selectedSubSourceKey || !speechChoices.some(c => c.key === selectedSubSourceKey)) {
                selectedSubSourceKey = (status.sourceKey && speechChoices.some(c => c.key === status.sourceKey))
                    ? status.sourceKey
                    : speechChoices[0].key;
            }
            const activeSpeech = speechChoices.find(c => c.key === selectedSubSourceKey) || speechChoices[0];
            if (sourceLabel) sourceLabel.textContent = `🎙️ ${activeSpeech.label}`;
            if (sourceTrigger) {
                sourceTrigger.disabled = false;
                sourceTrigger.classList.remove('ytc-dropdown-single');
            }
            for (const sc of speechChoices) {
                const item = document.createElement('div');
                item.className = `ytc-dropdown-item${sc.key === selectedSubSourceKey ? ' active' : ''}`;
                item.setAttribute('data-value', sc.key);
                item.textContent = `🎙️ ${sc.label}`;
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selectedSubSourceKey = sc.key;
                    closeAllFloatingMenus();
                    syncSubtitlesTabUI(panel);
                });
                sourceMenu.appendChild(item);
            }
        } else {
            selectedSubSourceKey = '';
            if (sourceLabel) {
                sourceLabel.textContent = capState === 'browser_unsupported'
                    ? t('sub_speech_unsupported')
                    : t('sub_no_tracks');
            }
            if (sourceTrigger) {
                sourceTrigger.disabled = true;
                sourceTrigger.classList.add('ytc-dropdown-single');
            }
        }
    } else {
        if (!selectedSubSourceKey || !tracks.some(tr => tr.key === selectedSubSourceKey)) {
            selectedSubSourceKey = (status.sourceKey && tracks.some(tr => tr.key === status.sourceKey))
                ? status.sourceKey
                : tracks[0].key;
        }
        const activeTrack = tracks.find(tr => tr.key === selectedSubSourceKey) || tracks[0];
        if (sourceLabel) sourceLabel.textContent = activeTrack.name;
        const isSingleSource = tracks.length <= 1;
        if (sourceTrigger) {
            sourceTrigger.disabled = !subSupported || isSingleSource;
            sourceTrigger.classList.toggle('ytc-dropdown-single', isSingleSource);
        }
        for (const tr of tracks) {
            const item = document.createElement('div');
            item.className = `ytc-dropdown-item${tr.key === selectedSubSourceKey ? ' active' : ''}`;
            item.setAttribute('data-value', tr.key);
            item.textContent = tr.name;
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                selectedSubSourceKey = tr.key;
                closeAllFloatingMenus();
                syncSubtitlesTabUI(panel);
            });
            sourceMenu.appendChild(item);
        }
    }

    // 2. Nạp danh sách ngôn ngữ đích (mặc định: "Tự động (Tiếng Việt)")
    const resolvedTarget = resolveDefaultTargetLang();
    const resolvedLangEntry = SUBTITLE_TARGET_LANGUAGES.find(l => l.code === resolvedTarget);
    const resolvedLangName = resolvedLangEntry
        ? resolvedLangEntry.label.replace(/\s*\([^)]+\)\s*$/, '')
        : resolvedTarget.toUpperCase();
    const selectedTarget = currentConfig.subtitleTargetLang || 'auto';
    const targetMenu = ensureFloatingSubMenu('ytc-sub-target-menu');
    targetMenu.replaceChildren();
    let targetDisplayText = `${t('quality_auto')} (${resolvedLangName})`;
    for (const lang of SUBTITLE_TARGET_LANGUAGES) {
        const text = lang.code === 'auto'
            ? `${t('quality_auto')} (${resolvedLangName})`
            : lang.label;
        if (lang.code === selectedTarget) targetDisplayText = text;
        const item = document.createElement('div');
        item.className = `ytc-dropdown-item${lang.code === selectedTarget ? ' active' : ''}`;
        item.setAttribute('data-value', lang.code);
        item.textContent = text;
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            currentConfig.subtitleTargetLang = lang.code;
            saveConfig(currentConfig);
            closeAllFloatingMenus();
            syncSubtitlesTabUI(panel);
        });
        targetMenu.appendChild(item);
    }
    if (targetLabel) targetLabel.textContent = targetDisplayText;
    if (targetTrigger) {
        targetTrigger.disabled = !subSupported;
        targetTrigger.classList.remove('ytc-dropdown-single');
    }

    // 3. Nạp danh sách giọng đọc TTS CHỈ KHỚP NGÔN NGỮ ĐANG CHỌN (bản dịch hoặc CC gốc trên video)
    const voiceLang = ttsCtx.lang || resolvedTarget;
    const langVoices = ttsEnabled ? getVoicesForLanguage(voiceLang) : [];
    const selectedVoice = currentConfig.subtitleTtsVoice || '';
    const voiceMenu = ensureFloatingSubMenu('ytc-sub-voice-menu');
    voiceMenu.replaceChildren();
    if (!ttsEnabled || langVoices.length <= 1) {
        const only = ttsEnabled ? langVoices[0] : null;
        if (voiceLabel) voiceLabel.textContent = only ? only.name : t('sub_tts_voice_auto');
        if (voiceTrigger) {
            voiceTrigger.disabled = true;
            voiceTrigger.classList.add('ytc-dropdown-single');
        }
    } else {
        let voiceDisplayText = t('sub_tts_voice_auto');
        const addVoiceItem = (val, label) => {
            const isActive = val === selectedVoice;
            if (isActive) voiceDisplayText = label;
            const item = document.createElement('div');
            item.className = `ytc-dropdown-item${isActive ? ' active' : ''}`;
            item.setAttribute('data-value', val);
            item.textContent = label;
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                currentConfig.subtitleTtsVoice = val;
                saveConfig(currentConfig);
                closeAllFloatingMenus();
                syncSubtitlesTabUI(panel);
                if (currentConfig.subtitleTts) {
                    stopTtsPlayback();
                    syncNativeCaptionTtsMode();
                }
            });
            voiceMenu.appendChild(item);
        };
        addVoiceItem('', t('sub_tts_voice_auto'));
        for (const v of langVoices.slice(0, 25)) {
            addVoiceItem(v.id, v.name);
        }
        const hasSelected = selectedVoice && langVoices.some(v => v.id === selectedVoice);
        if (voiceLabel) voiceLabel.textContent = hasSelected ? voiceDisplayText : t('sub_tts_voice_auto');
        if (voiceTrigger) {
            voiceTrigger.disabled = false;
            voiceTrigger.classList.remove('ytc-dropdown-single');
        }
    }

    // 4. Gộp trạng thái & tiến độ trực tiếp vào nút Dịch toàn bộ (đổi ngôn ngữ -> quay về nút xanh dương để bấm lại)
    const isBusy = status.status === 'fetching' || status.status === 'translating';
    const currentEffectiveTarget = resolvedTarget;
    const isSameSelectionAsTranslated =
        (status.status === 'ready' && status.targetLang === currentEffectiveTarget && (!selectedSubSourceKey || status.sourceKey === selectedSubSourceKey)) ||
        (status.status === 'live' && status.targetLang === currentEffectiveTarget && (!selectedSubSourceKey || !status.sourceKey || status.sourceKey === selectedSubSourceKey));

    if (translateBtn) {
        translateBtn.classList.remove('is-ready', 'is-error', 'is-busy');
        translateBtn.disabled = !subSupported || isBusy;

        if (status.status === 'fetching') {
            translateBtn.classList.add('is-busy');
            translateBtn.textContent = t('sub_status_fetching');
        } else if (status.status === 'translating') {
            translateBtn.classList.add('is-busy');
            translateBtn.textContent = `${t('sub_status_translating')}${status.progress}%`;
        } else if (isSameSelectionAsTranslated && status.status === 'ready') {
            translateBtn.classList.add('is-ready');
            translateBtn.textContent = `${t('sub_status_ready')} (${status.cueCount})`;
        } else if (isSameSelectionAsTranslated && status.status === 'live') {
            translateBtn.classList.add('is-ready');
            translateBtn.textContent = t('sub_status_live');
        } else if (status.status === 'error') {
            translateBtn.classList.add('is-error');
            translateBtn.textContent = t('sub_status_error');
        } else {
            const baseBtnText = capState === 'speech' ? t('sub_btn_live_listen') : t('sub_btn_translate');
            translateBtn.textContent = isAiConfigured(currentConfig)
                ? `${baseBtnText} (AI)`
                : baseBtnText;
        }
    }
    if (stopBtn) {
        stopBtn.disabled = !subSupported || (!status.isActive && !isBusy);
    }

    // 5. Đồng bộ các nút chọn chế độ hiển thị, tốc độ đọc & âm lượng gốc khi lồng tiếng
    const curMode = currentConfig.subtitleDisplayMode || 'replace';
    panel.querySelectorAll('.ytc-sub-mode-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-sub-mode') === curMode);
    });
    const rawRate = Number(currentConfig.subtitleTtsRate);
    const curRate = [1, 1.15, 1.35, 1.6].includes(rawRate) ? rawRate : 1.15;
    panel.querySelectorAll('.ytc-sub-rate-btn').forEach(btn => {
        btn.classList.toggle('active', Number(btn.getAttribute('data-rate')) === curRate);
    });
    const rawDuck = Number(currentConfig.subtitleTtsDuckVolume);
    const curDuck = [0, 15, 30, 50].includes(rawDuck) ? rawDuck : 50;
    panel.querySelectorAll('.ytc-sub-duck-btn').forEach(btn => {
        btn.classList.toggle('active', Number(btn.getAttribute('data-duck')) === curDuck);
    });
}

let menuDismissBound = false;
export function bindGlobalMenuDismiss() {
    if (menuDismissBound) return;
    menuDismissBound = true;

    // Dùng capture phase (true) để click vào bất kỳ chỗ nào ngoài menu (kể cả nút/tab bên trong panel gọi stopPropagation) đều đóng sạch menu nổi!
    document.addEventListener('click', (e) => {
        const inFloatingMenu = !!e.target?.closest?.('#ytc-lang-menu, .ytc-floating-dropdown-menu');
        const inTrigger = !!e.target?.closest?.('.ytc-dropdown-trigger');
        if (!inFloatingMenu && !inTrigger) {
            closeAllFloatingMenus();
        }

        const panel = document.getElementById('ytc-settings-panel');
        if (panel && panel.classList.contains('open')) {
            if (!e.target?.closest?.('#ytc-settings-panel') && !e.target?.closest?.('#ytc-settings-btn') && !inFloatingMenu) {
                panel.classList.remove('open');
                closeAllFloatingMenus();
                stopPerfMonitoring();
            }
        }
    }, true);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllFloatingMenus();
            const panel = document.getElementById('ytc-settings-panel');
            if (panel && panel.classList.contains('open')) {
                panel.classList.remove('open');
                stopPerfMonitoring();
            }
        }
    });

    document.addEventListener('yt-navigate-start', () => closeAllFloatingMenus());
    window.addEventListener('popstate', () => closeAllFloatingMenus());

    window.addEventListener('resize', () => {
        const panel = document.getElementById('ytc-settings-panel');
        const btn = document.getElementById('ytc-settings-btn');
        if (panel && panel.classList.contains('open') && btn) {
            const rect = btn.getBoundingClientRect();
            panel.style.top = (rect.bottom + 8) + 'px';
            panel.style.right = Math.max(12, window.innerWidth - rect.right - 10) + 'px';
        }
        closeAllFloatingMenus();
    }, { passive: true });
}

export function createSettingsPanel() {
    let panel = document.getElementById('ytc-settings-panel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'ytc-settings-panel';
        setElementHTML(panel, `
            <div class="ytc-header">
                <span>YouTube Customizer</span>
                <span class="ytc-header-badge">v${APP_VERSION}</span>
            </div>

            <div class="ytc-tabs">
                <button class="ytc-tab-btn active" data-tab="layout" data-i18n-title="tab_layout">
                    ${LAYOUT_TAB_SVG}
                    <span data-i18n="tab_layout">Giao diện</span>
                </button>
                <button class="ytc-tab-btn" data-tab="subtitles" data-i18n-title="tab_subtitles">
                    ${SUBTITLES_TAB_SVG}
                    <span data-i18n="tab_subtitles">Phụ đề</span>
                </button>
                <button class="ytc-tab-btn" data-tab="filter" data-i18n-title="tab_filter">
                    ${SHIELD_TAB_SVG}
                    <span data-i18n="tab_filter">Lọc</span>
                </button>
                <button class="ytc-tab-btn" data-tab="player" data-i18n-title="tab_player">
                    ${PLAYER_TAB_SVG}
                    <span data-i18n="tab_player">Trình phát</span>
                </button>
                <button class="ytc-tab-btn" data-tab="optimize" data-i18n-title="tab_optimize">
                    ${OPTIMIZE_TAB_SVG}
                    <span data-i18n="tab_optimize">Tối Ưu</span>
                </button>
                <button class="ytc-tab-btn" data-tab="info" data-i18n-title="tab_info">
                    ${INFO_TAB_SVG}
                    <span data-i18n="tab_info">Thông tin</span>
                </button>
            </div>

            <!-- TAB 1: GIAO DIỆN & BỐ CỤC -->
            <div class="ytc-tab-pane active" id="ytc-pane-layout">
                <div class="ytc-item" id="ytc-row-cols" data-i18n-title="home_cols">
                    <div class="ytc-item-left">
                        ${GRID_SVG}
                        <span data-i18n="home_cols">Số cột trang chủ</span>
                    </div>
                    <div class="ytc-cols-group">
                        <button class="ytc-col-btn ${currentConfig.columns === 3 ? 'active' : ''}" data-cols="3" title="3">3</button>
                        <button class="ytc-col-btn ${currentConfig.columns === 4 ? 'active' : ''}" data-cols="4" title="4">4</button>
                        <button class="ytc-col-btn ${currentConfig.columns === 5 ? 'active' : ''}" data-cols="5" title="5">5</button>
                    </div>
                </div>

                <div class="ytc-item" data-toggle="premiumLogo" data-i18n-title="premium_logo">
                    <div class="ytc-item-left">
                        ${YOUTUBE_SVG}
                        <span data-i18n="premium_logo">Logo Premium</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-logo">
                        <input type="checkbox" id="ytc-chk-logo" name="premiumLogo" aria-label="Logo Premium" ${currentConfig.premiumLogo ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="ambientLighting" data-i18n-title="ambient_lighting">
                    <div class="ytc-item-left">
                        ${AMBIENT_LIGHT_SVG}
                        <span data-i18n="ambient_lighting">Ánh sáng phòng (Ambilight)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-ambient-light">
                        <input type="checkbox" id="ytc-chk-ambient-light" name="ambientLighting" aria-label="Ánh sáng phòng (Ambilight)" ${currentConfig.ambientLighting ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <!-- CHỌN NGÔN NGỮ GIAO DIỆN SCRIPT -->
                <div class="ytc-item ytc-item-lang" id="ytc-row-language" data-i18n-title="script_language">
                    <div class="ytc-item-left">
                        ${GLOBE_SVG}
                        <span data-i18n="script_language">${t('script_language')}</span>
                    </div>
                    <div class="ytc-dropdown" id="ytc-lang-dropdown">
                        <button type="button" class="ytc-dropdown-trigger" id="ytc-lang-trigger" aria-haspopup="listbox" aria-expanded="false" data-i18n-title="script_language">
                            <span id="ytc-lang-current-label">${(currentConfig.language || 'auto') === 'auto' ? t('quality_auto') : ((getLanguageInfo(currentConfig.language) || {}).name || t('quality_auto'))}</span>
                            <span class="ytc-dropdown-arrow">▾</span>
                        </button>
                    </div>
                </div>

                <div class="ytc-item" id="ytc-row-chatoverlay" data-i18n-title="live_chat">
                    <div class="ytc-item-left">
                        ${MESSAGE_SVG}
                        <span data-i18n="live_chat">Live Chat</span>
                    </div>
                    <div class="ytc-mode-group">
                        <button class="ytc-mode-btn ${(!currentConfig.chatOverlay || currentConfig.chatOverlay === 'off') ? 'active' : ''}" data-overlay="off" data-i18n="chat_off">Tắt</button>
                        <button class="ytc-mode-btn ${currentConfig.chatOverlay === 'danmaku' ? 'active' : ''}" data-overlay="danmaku" data-i18n="chat_danmaku">Ngang</button>
                        <button class="ytc-mode-btn ${currentConfig.chatOverlay === 'streamer' ? 'active' : ''}" data-overlay="streamer" data-i18n="chat_streamer">Nổi</button>
                    </div>
                </div>

                <!-- THÔNG SỐ HIỆU NĂNG (BUFFER, FPS, HTTP LATENCY, TỐC ĐỘ ƯỚC TÍNH) -->
                <div class="ytc-perf-card" id="ytc-perf-monitor">
                    <div class="ytc-perf-grid">
                        <div class="ytc-perf-item">
                            <span class="ytc-perf-label" data-i18n="perf_ram">RAM Video</span>
                            <span class="ytc-perf-value ytc-stat-accent" id="ytc-stat-ram">—</span>
                        </div>
                        <div class="ytc-perf-item">
                            <span class="ytc-perf-label" data-i18n="perf_fps">FPS Video</span>
                            <span class="ytc-perf-value ytc-stat-green" id="ytc-stat-fps">—</span>
                        </div>
                        <div class="ytc-perf-item">
                            <span class="ytc-perf-label" data-i18n="perf_ping">Độ trễ (Ping)</span>
                            <span class="ytc-perf-value" id="ytc-stat-ping">—</span>
                        </div>
                        <div class="ytc-perf-item">
                            <span class="ytc-perf-label" data-i18n="perf_speed">Tốc độ tải</span>
                            <span class="ytc-perf-value" id="ytc-stat-speed">—</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TAB 2: LỌC NỘI DUNG SẠCH -->
            <div class="ytc-tab-pane" id="ytc-pane-filter">
                <div class="ytc-item" data-toggle="hideShorts" data-i18n-title="hide_shorts">
                    <div class="ytc-item-left">
                        ${SHORTS_SVG}
                        <span data-i18n="hide_shorts">Ẩn mục Shorts</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-shorts">
                        <input type="checkbox" id="ytc-chk-shorts" name="hideShorts" aria-label="Ẩn mục Shorts" ${currentConfig.hideShorts ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hidePlayables" data-i18n-title="hide_playables">
                    <div class="ytc-item-left">
                        ${GAMEPAD_SVG}
                        <span data-i18n="hide_playables">Ẩn mục Chơi game</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-playables">
                        <input type="checkbox" id="ytc-chk-playables" name="hidePlayables" aria-label="Ẩn mục Chơi game" ${currentConfig.hidePlayables ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideMembersOnly" data-i18n-title="hide_members">
                    <div class="ytc-item-left">
                        ${CROWN_SVG}
                        <span data-i18n="hide_members">Ẩn video Hội viên</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-members">
                        <input type="checkbox" id="ytc-chk-members" name="hideMembersOnly" aria-label="Ẩn video Hội viên" ${currentConfig.hideMembersOnly ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideCommunity" data-i18n-title="hide_community">
                    <div class="ytc-item-left">
                        ${POST_SVG}
                        <span data-i18n="hide_community">Ẩn bài đăng cộng đồng</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-community">
                        <input type="checkbox" id="ytc-chk-community" name="hideCommunity" aria-label="Ẩn bài đăng cộng đồng" ${currentConfig.hideCommunity ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="cleanSearch" data-i18n-title="clean_search">
                    <div class="ytc-item-left">
                        ${SEARCH_SVG}
                        <span data-i18n="clean_search">Lọc tìm kiếm sạch</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-search">
                        <input type="checkbox" id="ytc-chk-search" name="cleanSearch" aria-label="Lọc tìm kiếm sạch" ${currentConfig.cleanSearch ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideExploreTopics" data-i18n-title="hide_explore">
                    <div class="ytc-item-left">
                        ${COMPASS_SVG}
                        <span data-i18n="hide_explore">Ẩn Khám phá chủ đề</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-explore">
                        <input type="checkbox" id="ytc-chk-explore" name="hideExploreTopics" aria-label="Ẩn Khám phá chủ đề" ${currentConfig.hideExploreTopics ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideShopping" data-i18n-title="hide_shopping">
                    <div class="ytc-item-left">
                        ${SHOPPING_SVG}
                        <span data-i18n="hide_shopping">Ẩn sản phẩm gắn thẻ</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-shopping">
                        <input type="checkbox" id="ytc-chk-shopping" name="hideShopping" aria-label="Ẩn sản phẩm gắn thẻ" ${currentConfig.hideShopping ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideMixes" data-i18n-title="hide_mixes">
                    <div class="ytc-item-left">
                        ${PLAYLIST_SVG}
                        <span data-i18n="hide_mixes">Ẩn Danh sách phát & Mix</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-mixes">
                        <input type="checkbox" id="ytc-chk-mixes" name="hideMixes" aria-label="Ẩn Danh sách phát & Mix" ${currentConfig.hideMixes ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="sponsorBlock" data-i18n-title="sponsor_block">
                    <div class="ytc-item-left">
                        ${SPONSOR_SKIP_SVG}
                        <span data-i18n="sponsor_block">Bỏ qua tài trợ (SponsorBlock)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-sponsorblock">
                        <input type="checkbox" id="ytc-chk-sponsorblock" name="sponsorBlock" aria-label="Bỏ qua tài trợ (SponsorBlock)" ${currentConfig.sponsorBlock ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>
            </div>

            <!-- TAB 3: TRÌNH PHÁT & VIDEO -->
            <div class="ytc-tab-pane" id="ytc-pane-player">
                <div class="ytc-item" data-toggle="hideEndscreen" data-i18n-title="hide_endscreen">
                    <div class="ytc-item-left">
                        ${ENDSCREEN_SVG}
                        <span data-i18n="hide_endscreen">Ẩn thẻ kết thúc/chú thích</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-endscreen">
                        <input type="checkbox" id="ytc-chk-endscreen" name="hideEndscreen" aria-label="Ẩn thẻ kết thúc/chú thích" ${currentConfig.hideEndscreen ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideWatermark" data-i18n-title="hide_watermark">
                    <div class="ytc-item-left">
                        ${WATERMARK_SVG}
                        <span data-i18n="hide_watermark">Ẩn logo góc video</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-watermark">
                        <input type="checkbox" id="ytc-chk-watermark" name="hideWatermark" aria-label="Ẩn logo góc video" ${currentConfig.hideWatermark ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="autoDismissPromos" data-i18n-title="auto_dismiss">
                    <div class="ytc-item-left">
                        ${BELL_OFF_SVG}
                        <span data-i18n="auto_dismiss">Tự đóng banner & thông báo</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-promos">
                        <input type="checkbox" id="ytc-chk-promos" name="autoDismissPromos" aria-label="Tự đóng banner & thông báo" ${currentConfig.autoDismissPromos ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideNativeLiveChat" data-i18n-title="hide_native_chat">
                    <div class="ytc-item-left">
                        ${CHAT_OFF_SVG}
                        <span data-i18n="hide_native_chat">Tắt trò chuyện trực tiếp</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-hidenativechat">
                        <input type="checkbox" id="ytc-chk-hidenativechat" name="hideNativeLiveChat" aria-label="Tắt trò chuyện trực tiếp" ${currentConfig.hideNativeLiveChat ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="autoLiveSync" data-i18n-title="auto_live_sync">
                    <div class="ytc-item-left">
                        ${RADIO_SVG}
                        <span data-i18n="auto_live_sync">Tự động trực tiếp (Auto Live)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-autolive">
                        <input type="checkbox" id="ytc-chk-autolive" name="autoLiveSync" aria-label="Tự động trực tiếp (Auto Live)" ${currentConfig.autoLiveSync ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="unlockLiveDvr" data-i18n-title="unlock_live_dvr">
                    <div class="ytc-item-left">
                        ${REWIND_SVG}
                        <span data-i18n="unlock_live_dvr">Mở khóa tua Live Stream</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-livedvr">
                        <input type="checkbox" id="ytc-chk-livedvr" name="unlockLiveDvr" aria-label="Mở khóa tua Live Stream" ${currentConfig.unlockLiveDvr ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideChatEmojis" data-i18n-title="hide_chat_emojis">
                    <div class="ytc-item-left">
                        ${EMOJI_OFF_SVG}
                        <span data-i18n="hide_chat_emojis">Ẩn biểu tượng trong Live Chat</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-hidechatemojis">
                        <input type="checkbox" id="ytc-chk-hidechatemojis" name="hideChatEmojis" aria-label="Ẩn biểu tượng trong Live Chat" ${currentConfig.hideChatEmojis ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="disableChapters" data-i18n-title="disable_chapters">
                    <div class="ytc-item-left">
                        ${CHAPTERS_OFF_SVG}
                        <span data-i18n="disable_chapters">Tắt chia đoạn video</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-chapters">
                        <input type="checkbox" id="ytc-chk-chapters" name="disableChapters" aria-label="Tắt chia đoạn video" ${currentConfig.disableChapters ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item ytc-item-link" id="ytc-btn-ublock" data-i18n-title="ublock_title">
                    <div class="ytc-item-left">
                        ${SHIELD_CHECK_SVG}
                        <span data-i18n="ublock_name">Chặn quảng cáo (uBlock)</span>
                    </div>
                    <div class="ytc-link-badge">
                        <span data-i18n="ublock_badge">Mở trang</span>
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
                    </div>
                </div>
            </div>

            <!-- TAB 4: TỐI ƯU HIỆU NĂNG & TIỆN ÍCH -->
            <div class="ytc-tab-pane" id="ytc-pane-optimize">
                <div class="ytc-item ytc-item-vertical" id="ytc-row-quality" data-i18n-title="video_quality">
                    <div class="ytc-item-header">
                        <div class="ytc-item-left">
                            ${QUALITY_SVG}
                            <span data-i18n="video_quality">Độ phân giải video</span>
                        </div>
                        <span class="ytc-quality-badge">${currentConfig.preferredQuality === 'auto' ? 'TỰ ĐỘNG' : (currentConfig.preferredQuality === 'max' ? 'CAO NHẤT' : currentConfig.preferredQuality.toUpperCase())}</span>
                    </div>
                    <div class="ytc-mode-group ytc-quality-group">
                        <button class="ytc-quality-btn ${(!currentConfig.preferredQuality || currentConfig.preferredQuality === 'auto') ? 'active' : ''}" data-quality="auto" data-i18n="quality_auto">Tự động</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === 'max' ? 'active' : ''}" data-quality="max" data-i18n="quality_max">Cao nhất</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === '1440p' ? 'active' : ''}" data-quality="1440p">2K</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === '1080p' ? 'active' : ''}" data-quality="1080p">1080p</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === '720p' ? 'active' : ''}" data-quality="720p">720p</button>
                    </div>
                </div>

                <div class="ytc-item" data-toggle="preventAutoPause" data-i18n-title="prevent_auto_pause">
                    <div class="ytc-item-left">
                        ${INFINITY_SVG}
                        <span data-i18n="prevent_auto_pause">Chặn tự dừng video</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-autopause">
                        <input type="checkbox" id="ytc-chk-autopause" name="preventAutoPause" aria-label="Chặn tự dừng video" ${currentConfig.preventAutoPause ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="chatMemoryGc" data-i18n-title="chat_memory_gc">
                    <div class="ytc-item-left">
                        ${BROOM_SVG}
                        <span data-i18n="chat_memory_gc">Dọn rác bộ nhớ Live Chat</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-chatgc">
                        <input type="checkbox" id="ytc-chk-chatgc" name="chatMemoryGc" aria-label="Dọn rác bộ nhớ Live Chat" ${currentConfig.chatMemoryGc ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="keyboardControls" data-i18n-title="keyboard_controls">
                    <div class="ytc-item-left">
                        ${KEYBOARD_SVG}
                        <span data-i18n="keyboard_controls">Phím tắt (A-S-D, Numpad)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-keys">
                        <input type="checkbox" id="ytc-chk-keys" name="keyboardControls" aria-label="Phím tắt điều khiển" ${currentConfig.keyboardControls ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="audioOnlyMode" data-i18n-title="audio_only">
                    <div class="ytc-item-left">
                        ${HEADPHONES_SVG}
                        <span data-i18n="audio_only">Chỉ phát âm thanh (Radio)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-audioonly">
                        <input type="checkbox" id="ytc-chk-audioonly" name="audioOnlyMode" aria-label="Chỉ phát âm thanh" ${currentConfig.audioOnlyMode ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="blockAv1" data-i18n-title="block_av1">
                    <div class="ytc-item-left">
                        ${CPU_SVG}
                        <span data-i18n="block_av1">Chặn AV1 / Ép Codec H.264</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-blockav1">
                        <input type="checkbox" id="ytc-chk-blockav1" name="blockAv1" aria-label="Chặn AV1 / Ép Codec H.264" ${currentConfig.blockAv1 ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="cpuTamer" data-i18n-title="cpu_tamer">
                    <div class="ytc-item-left">
                        ${SPEED_GAUGE_SVG}
                        <span data-i18n="cpu_tamer">Giảm tải Timer YouTube (CPU Tamer)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-cputamer">
                        <input type="checkbox" id="ytc-chk-cputamer" name="cpuTamer" aria-label="Giảm tải Timer YouTube (CPU Tamer)" ${currentConfig.cpuTamer ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>
            </div>

            <!-- TAB PHỤ ĐỀ: DỊCH FULL VIDEO, LIVE & LỒNG TIẾNG -->
            <div class="ytc-tab-pane" id="ytc-pane-subtitles">
                <div class="ytc-sub-card" id="ytc-sub-main-card">
                    <div class="ytc-sub-field">
                        <span class="ytc-sub-label" data-i18n="sub_source_lang">Phụ đề gốc (YouTube)</span>
                        <button type="button" class="ytc-dropdown-trigger ytc-sub-dropdown-trigger" id="ytc-sub-source-trigger" aria-haspopup="listbox" aria-expanded="false">
                            <span class="ytc-sub-dropdown-label" id="ytc-sub-source-label">---</span>
                            <span class="ytc-dropdown-arrow">▼</span>
                        </button>
                    </div>
                    <div class="ytc-sub-field">
                        <span class="ytc-sub-label" data-i18n="sub_target_lang">Dịch sang ngôn ngữ</span>
                        <button type="button" class="ytc-dropdown-trigger ytc-sub-dropdown-trigger" id="ytc-sub-target-trigger" aria-haspopup="listbox" aria-expanded="false">
                            <span class="ytc-sub-dropdown-label" id="ytc-sub-target-label">---</span>
                            <span class="ytc-dropdown-arrow">▼</span>
                        </button>
                    </div>
                    <div class="ytc-sub-actions">
                        <button class="ytc-sub-primary-btn" id="ytc-sub-translate-btn" data-i18n="sub_btn_translate">Dịch toàn bộ</button>
                        <button class="ytc-sub-stop-btn" id="ytc-sub-stop-btn" data-i18n="sub_btn_stop">Tắt</button>
                    </div>
                </div>

                <div class="ytc-item" id="ytc-row-sub-mode">
                    <div class="ytc-item-left">
                        ${SUBTITLES_TAB_SVG}
                        <span data-i18n="sub_display_mode">Kiểu hiển thị</span>
                    </div>
                    <div class="ytc-mode-group">
                        <button class="ytc-sub-mode-btn ${(currentConfig.subtitleDisplayMode || 'replace') === 'replace' ? 'active' : ''}" data-sub-mode="replace" data-i18n="sub_mode_replace">Đè bản gốc</button>
                        <button class="ytc-sub-mode-btn ${currentConfig.subtitleDisplayMode === 'dual' ? 'active' : ''}" data-sub-mode="dual" data-i18n="sub_mode_dual">Song ngữ</button>
                    </div>
                </div>

                <div class="ytc-item" id="ytc-row-sub-tts" data-toggle="subtitleTts" data-i18n-title="sub_tts_enable">
                    <div class="ytc-item-left">
                        ${TTS_SVG}
                        <span data-i18n="sub_tts_enable">Lồng tiếng phụ đề (TTS)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-sub-tts">
                        <input type="checkbox" id="ytc-chk-sub-tts" name="subtitleTts" aria-label="Lồng tiếng phụ đề" ${currentConfig.subtitleTts ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-sub-card ytc-sub-tts-box" id="ytc-sub-tts-box">
                    <div class="ytc-sub-field">
                        <span class="ytc-sub-label" data-i18n="sub_tts_voice">Giọng đọc</span>
                        <button type="button" class="ytc-dropdown-trigger ytc-sub-dropdown-trigger" id="ytc-sub-voice-trigger" aria-haspopup="listbox" aria-expanded="false">
                            <span class="ytc-sub-dropdown-label" id="ytc-sub-voice-label">${t('sub_tts_voice_auto')}</span>
                            <span class="ytc-dropdown-arrow">▼</span>
                        </button>
                    </div>
                    <div class="ytc-sub-inline-row">
                        <span class="ytc-sub-label" data-i18n="sub_tts_rate">Tốc độ đọc</span>
                        <div class="ytc-mode-group">
                            <button class="ytc-sub-rate-btn ${Number(currentConfig.subtitleTtsRate) === 1 ? 'active' : ''}" data-rate="1">1.0x</button>
                            <button class="ytc-sub-rate-btn ${![1, 1.35, 1.6].includes(Number(currentConfig.subtitleTtsRate)) ? 'active' : ''}" data-rate="1.15">1.15x</button>
                            <button class="ytc-sub-rate-btn ${Number(currentConfig.subtitleTtsRate) === 1.35 ? 'active' : ''}" data-rate="1.35">1.35x</button>
                            <button class="ytc-sub-rate-btn ${Number(currentConfig.subtitleTtsRate) === 1.6 ? 'active' : ''}" data-rate="1.6">1.6x</button>
                        </div>
                    </div>
                    <div class="ytc-sub-inline-row">
                        <span class="ytc-sub-label" data-i18n="sub_tts_duck">Âm thanh gốc</span>
                        <div class="ytc-mode-group">
                            <button class="ytc-sub-duck-btn ${Number(currentConfig.subtitleTtsDuckVolume) === 0 ? 'active' : ''}" data-duck="0">0%</button>
                            <button class="ytc-sub-duck-btn ${Number(currentConfig.subtitleTtsDuckVolume) === 15 ? 'active' : ''}" data-duck="15">15%</button>
                            <button class="ytc-sub-duck-btn ${Number(currentConfig.subtitleTtsDuckVolume) === 30 ? 'active' : ''}" data-duck="30">30%</button>
                            <button class="ytc-sub-duck-btn ${![0, 15, 30].includes(Number(currentConfig.subtitleTtsDuckVolume)) ? 'active' : ''}" data-duck="50">50%</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TAB 5: THÔNG TIN & HỖ TRỢ -->
            <div class="ytc-tab-pane" id="ytc-pane-info">
                <!-- Thông tin nhà phát triển -->
                <div class="ytc-item ytc-item-link" id="ytc-btn-dev" title="Ghé thăm website cá nhân của Huy Vũ">
                    <div class="ytc-item-left">
                        ${USER_SVG}
                        <div class="ytc-item-text-group">
                            <span class="ytc-item-main-text">Huy Vũ</span>
                            <span class="ytc-item-sub-text">huyvu2512.io.vn • <span data-i18n="author">Tác giả</span></span>
                        </div>
                    </div>
                    <div class="ytc-link-badge">
                        <span>Website</span>
                        ${EXTERNAL_LINK_SVG}
                    </div>
                </div>

                <!-- Báo cáo sự cố / Góp ý -->
                <div class="ytc-item ytc-item-link" id="ytc-btn-report" data-i18n-title="report_bug">
                    <div class="ytc-item-left">
                        ${BUG_SVG}
                        <div class="ytc-item-text-group">
                            <span class="ytc-item-main-text" data-i18n="report_bug">Báo cáo & Góp ý</span>
                            <span class="ytc-item-sub-text" data-i18n="sub_report">Báo lỗi hoặc đề xuất ý tưởng</span>
                        </div>
                    </div>
                    <div class="ytc-link-badge">
                        <span data-i18n="btn_report">Báo cáo</span>
                        ${EXTERNAL_LINK_SVG}
                    </div>
                </div>

                <!-- Tặng quà / Ủng hộ -->
                <div class="ytc-item ytc-item-link" id="ytc-btn-donate" data-i18n-title="donate">
                    <div class="ytc-item-left">
                        ${GIFT_SVG}
                        <div class="ytc-item-text-group">
                            <span class="ytc-item-main-text" data-i18n="donate">Tặng quà & Ủng hộ</span>
                            <span class="ytc-item-sub-text" data-i18n="sub_donate">Ủng hộ 1 ly cà phê tiếp thêm động lực</span>
                        </div>
                    </div>
                    <div class="ytc-link-badge">
                        <span data-i18n="donate">Ủng hộ</span>
                        ${EXTERNAL_LINK_SVG}
                    </div>
                </div>

                <!-- Cấu hình AI API -->
                <div class="ytc-ai-card" id="ytc-ai-config-card">
                    <div class="ytc-ai-card-head">
                        <div class="ytc-item-left">
                            ${KEY_SVG}
                            <span class="ytc-ai-card-title" data-i18n="api_title">${t('api_title')}</span>
                        </div>
                    </div>
                    <button type="button" class="ytc-dropdown-trigger ytc-sub-dropdown-trigger" id="ytc-ai-provider-trigger" aria-haspopup="listbox" aria-expanded="false">
                        <span class="ytc-sub-dropdown-label" id="ytc-ai-provider-label">${(getAiProviders().find(p => p.id === (currentConfig.aiProvider || 'off')) || getAiProviders()[0]).label}</span>
                        <span class="ytc-dropdown-arrow">▼</span>
                    </button>
                    <div class="ytc-ai-key-row ${(currentConfig.aiProvider || 'off') === 'off' ? 'ytc-hidden' : ''}" id="ytc-ai-key-row">
                        <div class="ytc-ai-input-wrap">
                            <input type="password" class="ytc-ai-input" id="ytc-ai-key-input" placeholder="API Key" autocomplete="off" spellcheck="false">
                            <button type="button" class="ytc-ai-eye-btn" id="ytc-ai-key-toggle">${t('api_show')}</button>
                            <button type="button" class="ytc-ai-test-btn" id="ytc-ai-test-btn">${t('api_test')}</button>
                        </div>
                    </div>
                    <div class="ytc-ai-custom-fields ${currentConfig.aiProvider === 'custom' ? '' : 'ytc-hidden'}" id="ytc-ai-custom-fields">
                        <input type="text" class="ytc-ai-input" id="ytc-ai-baseurl-input" placeholder="Base URL" autocomplete="off" spellcheck="false">
                        <input type="text" class="ytc-ai-input" id="ytc-ai-model-input" placeholder="Model" autocomplete="off" spellcheck="false">
                    </div>
                </div>

                <!-- Thẻ kiểm tra cập nhật tinh gọn -->
                <div class="ytc-info-card">
                    <div class="ytc-info-title-wrap">
                        <span class="ytc-info-title" data-i18n="check_update">Kiểm tra cập nhật</span>
                    </div>
                    <button class="ytc-update-btn" id="ytc-btn-update" data-i18n-title="check_update">
                        ${UPDATE_SVG}
                        <span id="ytc-update-btn-text" data-i18n="btn_check">Kiểm tra</span>
                    </button>
                </div>

                <!-- Công tắc gạt Tự động cập nhật -->
                <div class="ytc-item" data-toggle="autoUpdate" data-i18n-title="auto_update">
                    <div class="ytc-item-left">
                        ${UPDATE_SVG}
                        <div class="ytc-item-text-group">
                            <span class="ytc-item-main-text" data-i18n="auto_update">Tự động cập nhật</span>
                            <span class="ytc-item-sub-text" data-i18n="sub_autoupdate">Tự gọi API và trỏ sang link cài bản mới khi vào YouTube</span>
                        </div>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-autoupdate">
                        <input type="checkbox" id="ytc-chk-autoupdate" name="autoUpdate" aria-label="Tự động cập nhật" ${currentConfig.autoUpdate ? 'checked' : ''}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>
            </div>
        `);
        (document.body || document.documentElement).appendChild(panel);
        updatePanelLanguage(panel);

        // Chuyển Tab trong Menu
        panel.querySelectorAll('.ytc-tab-btn').forEach((tabBtn) => {
            tabBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeAllFloatingMenus();
                const tabKey = tabBtn.getAttribute('data-tab');
                panel.querySelectorAll('.ytc-tab-btn').forEach(b => b.classList.remove('active'));
                panel.querySelectorAll('.ytc-tab-pane').forEach(p => p.classList.remove('active'));

                tabBtn.classList.add('active');
                const targetPane = panel.querySelector(`#ytc-pane-${tabKey}`);
                if (targetPane) targetPane.classList.add('active');
                if (tabKey === 'subtitles') {
                    syncSubtitlesTabUI(panel);
                }
            });
        });

        // ------------------------------------------------------------------
        // SỰ KIỆN TAB PHỤ ĐỀ (DỊCH FULL TRACK, LIVE & LỒNG TIẾNG)
        // ------------------------------------------------------------------
        const bindSubDropdown = (triggerId, menuId) => {
            const trigger = panel.querySelector(`#${triggerId}`);
            if (!trigger) return;
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                if (trigger.disabled || trigger.classList.contains('ytc-dropdown-single')) return;
                syncSubtitlesTabUI(panel);
                const menu = ensureFloatingSubMenu(menuId);
                if (menu.children.length <= 1) return;
                closeAllFloatingMenus(menuId);
                const isOpen = menu.classList.toggle('open');
                trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                if (isOpen) positionFloatingMenu(trigger, menu, false);
            });
        };
        bindSubDropdown('ytc-sub-source-trigger', 'ytc-sub-source-menu');
        bindSubDropdown('ytc-sub-target-trigger', 'ytc-sub-target-menu');
        bindSubDropdown('ytc-sub-voice-trigger', 'ytc-sub-voice-menu');

        const subTranslateBtn = panel.querySelector('#ytc-sub-translate-btn');
        const subStopBtn = panel.querySelector('#ytc-sub-stop-btn');

        if (subTranslateBtn) {
            subTranslateBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeAllFloatingMenus();
                const targetLang = currentConfig.subtitleTargetLang || 'auto';
                startFullSubtitleTranslation({ sourceKey: selectedSubSourceKey, targetLang });
            });
        }

        if (subStopBtn) {
            subStopBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeAllFloatingMenus();
                stopSubtitleTranslation();
            });
        }

        panel.querySelectorAll('.ytc-sub-mode-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const mode = btn.getAttribute('data-sub-mode') || 'replace';
                currentConfig.subtitleDisplayMode = mode;
                saveConfig(currentConfig);
                panel.querySelectorAll('.ytc-sub-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
                refreshSubtitleDisplay();
            });
        });

        panel.addEventListener('scroll', () => closeAllFloatingMenus(), { passive: true });

        panel.querySelectorAll('.ytc-sub-rate-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const rate = parseFloat(btn.getAttribute('data-rate'));
                currentConfig.subtitleTtsRate = Number.isFinite(rate) ? rate : 1.15;
                saveConfig(currentConfig);
                panel.querySelectorAll('.ytc-sub-rate-btn').forEach(b => b.classList.toggle('active', b === btn));
                if (currentConfig.subtitleTts) {
                    syncActiveTtsPlaybackRate();
                }
            });
        });

        panel.querySelectorAll('.ytc-sub-duck-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const duck = parseInt(btn.getAttribute('data-duck'), 10);
                currentConfig.subtitleTtsDuckVolume = Number.isFinite(duck) ? duck : 50;
                saveConfig(currentConfig);
                panel.querySelectorAll('.ytc-sub-duck-btn').forEach(b => b.classList.toggle('active', b === btn));
                if (currentConfig.subtitleTts) {
                    applyAudioDucking(true);
                }
            });
        });

        onSubtitleStatusChange(() => {
            syncSubtitlesTabUI(panel);
        });
        if (typeof window !== 'undefined' && window.speechSynthesis) {
            try {
                window.speechSynthesis.addEventListener?.('voiceschanged', () => syncSubtitlesTabUI(panel));
            } catch (e) {}
        }

        // ------------------------------------------------------------------
        // SỰ KIỆN CẤU HÌNH AI API (TAB THÔNG TIN)
        // ------------------------------------------------------------------
        const aiProviderTrigger = panel.querySelector('#ytc-ai-provider-trigger');
        const aiProviderLabel = panel.querySelector('#ytc-ai-provider-label');
        const aiKeyRow = panel.querySelector('#ytc-ai-key-row');
        const aiKeyInput = panel.querySelector('#ytc-ai-key-input');
        const aiKeyToggle = panel.querySelector('#ytc-ai-key-toggle');
        const aiTestBtn = panel.querySelector('#ytc-ai-test-btn');
        const aiCustomFields = panel.querySelector('#ytc-ai-custom-fields');
        const aiBaseUrlInput = panel.querySelector('#ytc-ai-baseurl-input');
        const aiModelInput = panel.querySelector('#ytc-ai-model-input');

        if (aiKeyInput) aiKeyInput.value = currentConfig.aiApiKey || '';
        if (aiBaseUrlInput) aiBaseUrlInput.value = currentConfig.aiCustomBaseUrl || '';
        if (aiModelInput) aiModelInput.value = currentConfig.aiCustomModel || '';

        const stopYouTubeKeyHijack = (el) => {
            if (!el) return;
            el.addEventListener('keydown', (e) => e.stopPropagation());
            el.addEventListener('keyup', (e) => e.stopPropagation());
            el.addEventListener('keypress', (e) => e.stopPropagation());
            el.addEventListener('click', (e) => e.stopPropagation());
        };
        stopYouTubeKeyHijack(aiKeyInput);
        stopYouTubeKeyHijack(aiBaseUrlInput);
        stopYouTubeKeyHijack(aiModelInput);

        const syncAiCardUI = () => {
            const providers = getAiProviders();
            const prov = currentConfig.aiProvider || 'off';
            const found = providers.find(p => p.id === prov) || providers[0];
            if (aiProviderLabel) aiProviderLabel.textContent = found.label;
            if (aiKeyRow) aiKeyRow.classList.toggle('ytc-hidden', prov === 'off');
            if (aiCustomFields) aiCustomFields.classList.toggle('ytc-hidden', prov !== 'custom');
            if (aiKeyToggle && aiKeyInput) {
                aiKeyToggle.textContent = aiKeyInput.type === 'password' ? t('api_show') : t('api_hide');
            }
            if (aiTestBtn && !aiTestBtn.classList.contains('is-ok') && !aiTestBtn.classList.contains('is-err')) {
                aiTestBtn.textContent = t('api_test');
            }
            const provMenu = ensureFloatingSubMenu('ytc-ai-provider-menu');
            provMenu.replaceChildren();
            for (const p of providers) {
                const item = document.createElement('div');
                item.className = `ytc-dropdown-item${p.id === prov ? ' active' : ''}`;
                item.setAttribute('data-value', p.id);
                item.textContent = p.label;
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    currentConfig.aiProvider = p.id;
                    currentConfig.subtitleTtsVoice = '';
                    saveConfig(currentConfig);
                    closeAllFloatingMenus();
                    if (aiTestBtn) aiTestBtn.classList.remove('is-ok', 'is-err');
                    syncAiCardUI();
                    syncSubtitlesTabUI(panel);
                });
                provMenu.appendChild(item);
            }
        };
        panel._syncAiCardUI = syncAiCardUI;
        syncAiCardUI();

        if (aiProviderTrigger) {
            aiProviderTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                syncAiCardUI();
                const menu = ensureFloatingSubMenu('ytc-ai-provider-menu');
                closeAllFloatingMenus('ytc-ai-provider-menu');
                const isOpen = menu.classList.toggle('open');
                aiProviderTrigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                if (isOpen) positionFloatingMenu(aiProviderTrigger, menu, false);
            });
        }

        if (aiKeyInput) {
            aiKeyInput.addEventListener('input', () => {
                currentConfig.aiApiKey = aiKeyInput.value.trim();
                saveConfig(currentConfig);
                if (aiTestBtn) {
                    aiTestBtn.classList.remove('is-ok', 'is-err');
                    aiTestBtn.textContent = t('api_test');
                }
                syncSubtitlesTabUI(panel);
            });
        }
        if (aiBaseUrlInput) {
            aiBaseUrlInput.addEventListener('input', () => {
                currentConfig.aiCustomBaseUrl = aiBaseUrlInput.value.trim();
                saveConfig(currentConfig);
                syncSubtitlesTabUI(panel);
            });
        }
        if (aiModelInput) {
            aiModelInput.addEventListener('input', () => {
                currentConfig.aiCustomModel = aiModelInput.value.trim();
                saveConfig(currentConfig);
            });
        }
        if (aiKeyToggle && aiKeyInput) {
            aiKeyToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                const isPwd = aiKeyInput.type === 'password';
                aiKeyInput.type = isPwd ? 'text' : 'password';
                aiKeyToggle.textContent = isPwd ? t('api_hide') : t('api_show');
            });
        }
        if (aiTestBtn) {
            aiTestBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                aiTestBtn.disabled = true;
                aiTestBtn.classList.remove('is-ok', 'is-err');
                aiTestBtn.textContent = '...';
                const res = await testAiConnection(currentConfig);
                aiTestBtn.disabled = false;
                if (res.ok) {
                    aiTestBtn.classList.add('is-ok');
                    aiTestBtn.textContent = t('api_valid');
                    aiTestBtn.title = res.model || '';
                } else {
                    aiTestBtn.classList.add('is-err');
                    aiTestBtn.textContent = t('api_invalid');
                    aiTestBtn.title = res.error || '';
                }
            });
        }

        // Chọn số cột
        panel.querySelectorAll('.ytc-col-btn').forEach((colBtn) => {
            colBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const cols = parseInt(colBtn.getAttribute('data-cols'), 10) || 4;
                currentConfig.columns = cols;
                saveConfig(currentConfig);

                panel.querySelectorAll('.ytc-col-btn').forEach(b => b.classList.remove('active'));
                colBtn.classList.add('active');

                applyConfigToRoot();
            });
        });

        // Xử lý Floating Dropdown Ngôn ngữ Giao diện (Nổi tự do ngoài khung, không bị cắt)
        let langMenu = document.getElementById('ytc-lang-menu');
        if (!langMenu) {
            langMenu = document.createElement('div');
            langMenu.id = 'ytc-lang-menu';
            langMenu.setAttribute('role', 'listbox');
            const selectedCode = currentConfig.language || 'auto';
            for (const lang of SUPPORTED_LANGUAGES) {
                const item = document.createElement('div');
                const isSelected = selectedCode === lang.code;
                item.className = `ytc-dropdown-item${isSelected ? ' active' : ''}`;
                item.setAttribute('data-code', lang.code);
                item.setAttribute('role', 'option');
                item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
                item.textContent = lang.code === 'auto' ? t('quality_auto') : lang.name;
                langMenu.appendChild(item);
            }
            (document.body || document.documentElement).appendChild(langMenu);
        }

        const langTrigger = panel.querySelector('#ytc-lang-trigger');
        if (langTrigger && langMenu) {
            langTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                closeAllFloatingMenus('ytc-lang-menu');
                const isOpen = langMenu.classList.toggle('open');
                langTrigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                if (isOpen) {
                    positionFloatingMenu(langTrigger, langMenu, true);
                }
            });

            langMenu.querySelectorAll('.ytc-dropdown-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const code = item.getAttribute('data-code') || 'auto';
                    currentConfig.language = code;
                    saveConfig(currentConfig);

                    langMenu.querySelectorAll('.ytc-dropdown-item').forEach(it => {
                        it.classList.toggle('active', it.getAttribute('data-code') === code);
                    });

                    updatePanelLanguage(panel);

                    langMenu.classList.remove('open');
                    langTrigger.setAttribute('aria-expanded', 'false');
                });
            });

            panel.addEventListener('scroll', () => {
                if (langMenu.classList.contains('open')) {
                    langMenu.classList.remove('open');
                    langTrigger.setAttribute('aria-expanded', 'false');
                }
            }, { passive: true });
        }

        // Chọn chế độ Chat Overlay (Tắt / Ngang / Nổi)
        panel.querySelectorAll('#ytc-row-chatoverlay .ytc-mode-btn').forEach((modeBtn) => {
            modeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const mode = modeBtn.getAttribute('data-overlay') || 'off';
                if (mode !== 'off' && !hasLiveOrChatSupport()) {
                    return;
                }
                currentConfig.chatOverlay = mode;
                saveConfig(currentConfig);

                panel.querySelectorAll('#ytc-row-chatoverlay .ytc-mode-btn').forEach(b => b.classList.remove('active'));
                modeBtn.classList.add('active');

                applyConfigToRoot();
                import('../chat/index.js').then(m => {
                    if (m && typeof m.updateChatOverlayVisibility === 'function') {
                        m.updateChatOverlayVisibility();
                    }
                }).catch(() => {});
            });
        });

        // Chọn độ phân giải ưu tiên (Tự động / Cao nhất / 2K / 1080p / 720p)
        panel.querySelectorAll('.ytc-quality-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const quality = btn.getAttribute('data-quality') || 'auto';
                currentConfig.preferredQuality = quality;
                saveConfig(currentConfig);

                panel.querySelectorAll('.ytc-quality-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const labelBadge = panel.querySelector('.ytc-quality-badge');
                if (labelBadge) {
                    const labels = {
                        auto: t('quality_auto').toUpperCase(),
                        max: t('quality_max').toUpperCase(),
                        '1440p': '2K',
                        '1080p': '1080P',
                        '720p': '720P'
                    };
                    labelBadge.textContent = labels[quality] || quality.toUpperCase();
                }

                import('../features/qualityManager.js').then(m => {
                    if (m && typeof m.scheduleApplyQuality === 'function') {
                        m.scheduleApplyQuality({ force: true });
                    }
                }).catch(() => {});
            });
        });

        // Bật/tắt Toggle Switch
        panel.querySelectorAll('.ytc-item[data-toggle]').forEach((item) => {
            const key = item.getAttribute('data-toggle');
            const checkbox = item.querySelector('input[type="checkbox"]');
            if (!checkbox) return;

            checkbox.addEventListener('change', () => {
                currentConfig[key] = checkbox.checked;
                saveConfig(currentConfig);
                applyConfigToRoot();
                if (key === 'hideNativeLiveChat') {
                    import('../chat/index.js').then(m => {
                        if (checkbox.checked) {
                            if (m && typeof m.resetChatCollapseState === 'function') {
                                m.resetChatCollapseState();
                            }
                            if (m && typeof m.autoCollapseNativeChatIfOpen === 'function') {
                                m.autoCollapseNativeChatIfOpen(true);
                            }
                            if (m && typeof m.setupAutoCloseObserver === 'function') {
                                m.setupAutoCloseObserver();
                            }
                            nativeSetTimeout(() => m.autoCollapseNativeChatIfOpen?.(true), 100);
                            nativeSetTimeout(() => m.autoCollapseNativeChatIfOpen?.(true), 300);
                            nativeSetTimeout(() => m.autoCollapseNativeChatIfOpen?.(true), 700);
                        } else {
                            if (m && typeof m.setUserManuallyOpenedChat === 'function') {
                                m.setUserManuallyOpenedChat(false);
                            }
                            if (m && typeof m.setNativeChatHiddenState === 'function') {
                                m.setNativeChatHiddenState(false);
                            }
                            if (m && typeof m.syncNativeChatState === 'function') {
                                m.syncNativeChatState();
                            }
                        }
                        if (m && typeof m.syncPlayerFullscreenSize === 'function') {
                            m.syncPlayerFullscreenSize();
                        }
                        if (m && typeof m.updateChatOverlayVisibility === 'function') {
                            m.updateChatOverlayVisibility();
                        }
                    }).catch(() => {});
                    window.dispatchEvent(new Event('resize'));
                }
                if (key === 'ambientLighting') {
                    import('../player/ambientLight.js').then(m => {
                        if (m && typeof m.applyAmbientLightingState === 'function') {
                            m.applyAmbientLightingState();
                        }
                    }).catch(() => {});
                }
                if (key === 'audioOnlyMode') {
                    import('../player/ambientLight.js').then(m => {
                        if (m && typeof m.applyAmbientLightingState === 'function') {
                            m.applyAmbientLightingState();
                        }
                    }).catch(() => {});
                }
                if (key === 'subtitleTts') {
                    syncNativeCaptionTtsMode();
                }
                if (key === 'chatMemoryGc' && checkbox.checked) {
                    import('../optimization/chatMemoryGc.js').then(m => {
                        if (m && typeof m.performChatMemoryGc === 'function') {
                            m.performChatMemoryGc();
                        }
                    }).catch(() => {});
                }
                if (key === 'hideMixes') {
                    import('../features/mixFilter.js').then(m => {
                        if (checkbox.checked) {
                            if (typeof m.cleanMixUrl === 'function') m.cleanMixUrl();
                            if (typeof m.tagWatchMixPanel === 'function') m.tagWatchMixPanel();
                        }
                    }).catch(() => {});
                    import('../features/feedFilter.js').then(m => {
                        if (m && typeof m.scheduleFeedScan === 'function') {
                            m.scheduleFeedScan(document);
                        }
                    }).catch(() => {});
                }
                if (key === 'hideShopping' && checkbox.checked) {
                    import('../features/shoppingFilter.js').then(m => {
                        if (m && typeof m.dismissShoppingPanels === 'function') {
                            m.dismissShoppingPanels(document);
                        }
                    }).catch(() => {});
                }
                if (key === 'unlockLiveDvr') {
                    // Chỉ tự động F5 khi đang xem luồng Live trực tiếp (tránh làm gián đoạn video VOD thường)
                    if (location.pathname.startsWith('/watch') || location.pathname.startsWith('/live')) {
                        const player = document.querySelector('#movie_player:not(#inline-preview-player)');
                        let isLiveStream = location.pathname.startsWith('/live');
                        try {
                            const vd = player?.getVideoData?.();
                            if (vd && vd.isLive === true && !vd.isPostLiveDvr) isLiveStream = true;
                            else if (player?.classList?.contains('ytp-live')) isLiveStream = true;
                        } catch (e) {}
                        if (isLiveStream) {
                            nativeSetTimeout(() => {
                                location.reload();
                            }, 250);
                        }
                    }
                }
                if (key === 'autoUpdate' && checkbox.checked) {
                    import('./notifier.js').then(m => {
                        if (m && typeof m.checkAndAutoUpdate === 'function') {
                            m.checkAndAutoUpdate(true);
                        }
                    }).catch(() => {});
                }
            });

            item.addEventListener('click', (e) => {
                if (item.classList.contains('ytc-disabled') || checkbox.disabled) return;
                if (!e.target.closest('.ytc-switch')) {
                    checkbox.checked = !checkbox.checked;
                    checkbox.dispatchEvent(new Event('change'));
                }
            });
        });

        // Nút mở trang uBlock Origin
        const ublockBtn = panel.querySelector('#ytc-btn-ublock');
        if (ublockBtn) {
            ublockBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.open('https://ublockorigin.com/', '_blank', 'noopener,noreferrer');
            });
        }

        // Tab 5: Chỉ mở trang cập nhật sau thao tác kiểm tra rõ ràng.
        const updateBtn = panel.querySelector('#ytc-btn-update');
        const updateBtnText = panel.querySelector('#ytc-update-btn-text');
        if (updateBtn) {
            let isChecking = false;

            updateBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (isChecking) return;
                isChecking = true;

                updateBtn.disabled = true;
                updateBtn.classList.remove('ytc-btn-success', 'ytc-btn-has-update');
                updateBtn.classList.add('ytc-btn-loading');
                if (updateBtnText) updateBtnText.textContent = t('btn_checking') || 'Đang kiểm tra...';

                // Xóa cache kiểm tra phiên bản để luôn lấy trực tiếp bản mới nhất từ remote
                try { localStorage.removeItem('ytc_remote_ver_cache'); } catch (e) {}

                try {
                    const pkg = await fetchRemotePackage();

                    if (pkg && pkg.version) {
                        if (isNewerVersion(pkg.version, APP_VERSION)) {
                            const newVersionUrl = `https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=${pkg.version}`;
                            const opened = openUpdatePage(newVersionUrl);
                            updateBtn.classList.remove('ytc-btn-loading');
                            updateBtn.disabled = false;
                            isChecking = false;
                            if (opened) {
                                updateBtn.classList.add('ytc-btn-has-update');
                                updateBtn.title = `${t('update_opened_btn')} v${pkg.version}`;
                                if (updateBtnText) updateBtnText.textContent = `${t('update_opened_btn')} v${pkg.version}`;
                                nativeSetTimeout(() => {
                                    updateBtn.classList.remove('ytc-btn-has-update');
                                    updateBtn.title = '';
                                    if (updateBtnText) updateBtnText.textContent = t('btn_check');
                                }, 8000);
                            } else {
                                window.open('https://github.com/huyvu2512/youtube-customizer/releases', '_blank');
                                if (updateBtnText) updateBtnText.textContent = t('btn_check');
                            }
                            return;
                        } else {
                            // Đang ở phiên bản mới nhất -> Hiển thị "Đã cập nhật"
                            updateBtn.classList.remove('ytc-btn-loading');
                            updateBtn.classList.add('ytc-btn-success');
                            if (updateBtnText) updateBtnText.textContent = t('btn_updated');
                            nativeSetTimeout(() => {
                                updateBtn.classList.remove('ytc-btn-success');
                                if (updateBtnText) updateBtnText.textContent = t('btn_check');
                                updateBtn.disabled = false;
                                isChecking = false;
                            }, 2500);
                            return;
                        }
                    } else {
                        window.open('https://github.com/huyvu2512/youtube-customizer/releases', '_blank');
                    }
                } catch (err) {
                    window.open('https://github.com/huyvu2512/youtube-customizer/releases', '_blank');
                }

                nativeSetTimeout(() => {
                    updateBtn.classList.remove('ytc-btn-loading', 'ytc-btn-has-update');
                    if (updateBtnText) updateBtnText.textContent = t('btn_check');
                    updateBtn.disabled = false;
                    isChecking = false;
                }, 3000);
            });
        }

        // Tab 5: Thông tin nhà phát triển (Huy Vũ - huyvu2512.io.vn)
        const devBtn = panel.querySelector('#ytc-btn-dev');
        if (devBtn) {
            devBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.open('https://huyvu2512.io.vn', '_blank', 'noopener,noreferrer');
            });
        }

        // Tab 5: Báo cáo & Góp ý
        const reportBtn = panel.querySelector('#ytc-btn-report');
        if (reportBtn) {
            reportBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.open('https://github.com/huyvu2512/youtube-customizer/issues', '_blank', 'noopener,noreferrer');
            });
        }

        // Tab 5: Mở link Tặng quà & Ủng hộ
        const donateBtn = panel.querySelector('#ytc-btn-donate');
        if (donateBtn) {
            donateBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.open('https://vietqr.app/img?acc=0886308216&bank=MoMo&fullacc=true&holder=VU+QUANG+HUY&template=standee', '_blank', 'noopener,noreferrer');
            });
        }

        panel.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    }

    return panel;
}

export function ensureSettingsElements() {
    const endContainer = document.querySelector('ytd-masthead #end, #masthead #end, #end.ytd-masthead');
    if (!endContainer) return;

    let btn = document.getElementById('ytc-settings-btn');
    const isBtnInPlace = btn && btn.parentElement === endContainer && btn === endContainer.firstElementChild;
    const isPanelExisting = !!document.getElementById('ytc-settings-panel');

    if (isBtnInPlace && isPanelExisting) {
        return;
    }

    if (!btn) {
        btn = document.createElement('button');
        btn.id = 'ytc-settings-btn';
        btn.title = 'YouTube Customizer';
        setElementHTML(btn, GEAR_SVG);
    }

    if (btn.parentElement !== endContainer || btn !== endContainer.firstElementChild) {
        endContainer.insertBefore(btn, endContainer.firstElementChild);
    }

    const panel = createSettingsPanel();
    syncPanelState(panel, { force: true });
    bindGlobalMenuDismiss();
    setupOnboardingAndUpdates(btn);

    if (!btn._ytcBound) {
        btn._ytcBound = true;

        const updatePosition = () => {
            const rect = btn.getBoundingClientRect();
            panel.style.top = (rect.bottom + 8) + 'px';
            panel.style.right = Math.max(12, window.innerWidth - rect.right - 10) + 'px';
        };

        btn.addEventListener('mouseenter', updatePosition, { passive: true });

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            syncPanelState(panel, { force: true });
            updatePosition();
            const isOpen = panel.classList.toggle('open');
            if (isOpen) {
                startPerfMonitoring();
            } else {
                stopPerfMonitoring();
            }
        });
    }
}

let settingsMastheadObserver = null;
let settingsMastheadTarget = null;
let settingsRetryInterval = null;

export function setupSettingsObserver() {
    ensureSettingsElements();

    const throttledEnsure = rafThrottle(ensureSettingsElements);

    const attach = (masthead) => {
        if (!masthead) return;
        throttledEnsure();
        if (settingsMastheadTarget === masthead && settingsMastheadObserver) return;
        if (settingsMastheadObserver) settingsMastheadObserver.disconnect();
        settingsMastheadTarget = masthead;
        settingsMastheadObserver = new MutationObserver(() => {
            const btn = document.getElementById('ytc-settings-btn');
            if (btn && btn.isConnected) return;
            throttledEnsure();
        });
        settingsMastheadObserver.observe(masthead, { childList: true, subtree: true });
    };

    const masthead = document.querySelector('ytd-masthead');
    if (masthead) attach(masthead);
    else whenElement('ytd-masthead', attach);

    if (settingsRetryInterval !== null) {
        nativeClearInterval(settingsRetryInterval);
        settingsRetryInterval = null;
    }
    let retryCount = 0;
    settingsRetryInterval = nativeSetInterval(() => {
        retryCount++;
        ensureSettingsElements();
        if ((retryCount >= 6 && document.getElementById('ytc-settings-btn')) || retryCount >= 12) {
            nativeClearInterval(settingsRetryInterval);
            settingsRetryInterval = null;
        }
    }, 500);
}
