// ==========================================================================
// CORE CONFIGURATION & STORAGE
// ==========================================================================
export { CONFIG_KEY } from './constants.js';
import { CONFIG_KEY } from './constants.js';

export const DEFAULT_CONFIG = {
    columns: 3,             // 3, 4 hoặc 5 cột (mặc định 3 theo chuẩn YouTube)
    hideShorts: false,      // Ẩn Shorts hoàn toàn (mặc định tắt)
    hidePlayables: false,   // Ẩn Chơi game (Playables) (mặc định tắt)
    hideMembersOnly: false, // Ẩn mục video Hội viên (mặc định tắt)
    hideMixes: false,       // Ẩn Danh sách phát & Mix (Playlists / Radio) (mặc định tắt)
    hideExploreTopics: false,// Ẩn Khám phá các chủ đề khác (mặc định tắt)
    hideCommunity: false,   // Ẩn bài đăng cộng đồng (mặc định tắt)
    hideEndscreen: false,   // Ẩn thẻ kết thúc & chú thích (mặc định tắt)
    hideWatermark: false,   // Ẩn logo hình mờ kênh ở góc video (mặc định tắt)
    unlockLiveDvr: false,   // Mở khóa tua lại Live Stream (mặc định tắt)
    chatOverlay: 'off',     // 'off', 'danmaku', 'streamer' (luôn mặc định tắt)
    chatOverlayHideOnRewind: false, // Tự động ẩn khi tua về quá khứ (mặc định tắt)
    autoDismissPromos: false,// Tự động đóng banner khuyến mại & thông báo gián đoạn (mặc định tắt)
    autoLiveSync: false,    // Tự động giữ mốc trực tiếp khi xem Live Stream (mặc định tắt)
    hideShopping: false,    // Ẩn bảng sản phẩm gắn thẻ (YouTube Shopping), nút túi xách mua sắm (mặc định tắt)
    premiumLogo: false,     // Logo YouTube Premium (mặc định tắt)
    cleanSearch: false,     // Ẩn video tài trợ / quảng cáo tìm kiếm (mặc định tắt)
    keyboardControls: false,// Phím tắt A-S-D & Numpad (mặc định tắt)
    hideNativeLiveChat: false, // Tự động tắt khung trò chuyện trực tiếp khi mở video (mặc định tắt)
    hideChatEmojis: false,     // Ẩn biểu tượng cảm xúc (Emoji/Sticker) trong Live Chat (mặc định tắt)
    blockAv1: false,           // Chặn AV1 / Ép bộ giải mã phần cứng H.264 & VP9 (mặc định tắt)
    chatMemoryGc: false,       // Dọn dẹp DOM tin nhắn Live Chat chống tràn RAM (mặc định tắt)
    audioOnlyMode: false,      // Chế độ Radio / Chỉ phát âm thanh, ngắt render video (mặc định tắt)
    preventAutoPause: false,   // Chặn tự dừng video "Bạn vẫn đang xem chứ?" (mặc định tắt)
    disableChapters: false,    // Tắt chia đoạn video trên thanh tiến trình (mặc định tắt)
    sponsorBlock: false,       // Tự động bỏ qua / tắt tiếng đoạn tài trợ SponsorBlock (mặc định tắt)
    cpuTamer: false,           // Gom nhịp timer YouTube theo AnimationFrame để giảm tải CPU (mặc định tắt)
    preferredQuality: 'auto',  // Ưu tiên độ phân giải video: 'auto', 'max', '1440p', '1080p', '720p'
    lockElapsedTime: true,     // Cố định thời gian đã phát, chống tự nhảy sang thời gian còn lại (mặc định bật)
    ambientLighting: false,    // Hiệu ứng ánh sáng phòng (Ambilight) phản chiếu viền video (mặc định tắt)
    subtitleTargetLang: 'auto',// Ngôn ngữ dịch phụ đề ('auto' theo language script hoặc ngôn ngữ trình duyệt)
    subtitleDisplayMode: 'replace', // 'replace' (đè bản gốc) hoặc 'dual' (song ngữ)
    subtitleTts: false,        // Lồng tiếng phụ đề (mặc định tự động theo timeline, không trễ quá 0.5 câu sau)
    subtitleTtsVoice: '',      // Giọng đọc TTS ('' = tự chọn giọng tự nhiên nhất)
    subtitleTtsRate: 1,        // Hệ số tốc độ đọc nhân thêm trên mức tự động (0.85x, 1.0x, 1.25x, 1.5x)
    subtitleTtsDuckVolume: 50, // Tỷ lệ âm lượng video gốc khi bật lồng tiếng (0%, 15%, 30%, 50%)
    aiProvider: 'off',         // 'off' | 'gemini' | 'openai' | 'custom'
    aiApiKey: '',              // API Key AI lưu cục bộ trong localStorage máy người dùng
    aiCustomBaseUrl: '',       // Base URL chuẩn OpenAI (vd https://api.groq.com/openai/v1 hoặc http://localhost:5050/v1)
    aiCustomModel: '',         // Tên model tùy chỉnh (vd llama-3.3-70b-versatile)
    language: 'auto',          // Ngôn ngữ hiển thị giao diện của Script (mặc định 'auto' theo YouTube/trình duyệt)
    autoUpdate: false,         // Tự động kiểm tra phiên bản; không tự mở trang cập nhật (mặc định tắt)
};

export function loadConfig() {
    try {
        const stored = localStorage.getItem(CONFIG_KEY)
            || localStorage.getItem('ytc_config_v2')
            || localStorage.getItem('ytc_config_persistent')
            || localStorage.getItem('ytc_config_v3');
        if (stored) {
            const parsed = JSON.parse(stored);
            const cfg = Object.assign({}, DEFAULT_CONFIG, parsed);
            cfg.chatOverlay = 'off'; // Chat luôn tắt khi mới vào trang / F5
            cfg.subtitleTts = false; // Lồng tiếng luôn tắt khi mới vào trang / F5
            const rawRate = Number(cfg.subtitleTtsRate);
            if (rawRate === 1.15) cfg.subtitleTtsRate = 1;
            else if (rawRate === 1.35) cfg.subtitleTtsRate = 1.25;
            else if (rawRate === 1.6) cfg.subtitleTtsRate = 1.5;
            else if (![0.85, 1, 1.25, 1.5].includes(rawRate)) cfg.subtitleTtsRate = 1;
            if (![0, 15, 30, 50].includes(Number(cfg.subtitleTtsDuckVolume))) {
                cfg.subtitleTtsDuckVolume = 50; // Chuẩn hóa cấu hình cũ (vd 25%, 100%) về mặc định 50%
            }
            return cfg;
        }
    } catch (e) {}
    return Object.assign({}, DEFAULT_CONFIG);
}

export function saveConfig(cfg) {
    try {
        const toSave = Object.assign({}, cfg, { chatOverlay: 'off', subtitleTts: false });
        const json = JSON.stringify(toSave);
        localStorage.setItem(CONFIG_KEY, json);
        localStorage.setItem('ytc_config_v2', json);
    } catch (e) {}
}

export const currentConfig = loadConfig();

const configListeners = [];
export function onConfigChange(fn) {
    if (typeof fn === 'function' && !configListeners.includes(fn)) {
        configListeners.push(fn);
    }
}

export function isCommunityPostsPath(pathname) {
    const p = typeof pathname === 'string'
        ? pathname
        : (typeof location !== 'undefined' ? location.pathname : '');
    if (!p) return false;
    return /^\/post(?:\/|$)/i.test(p) || /\/(?:posts|community)(?:\/|$)/i.test(p);
}

export function applyConfigToRoot(notify = true) {
    const root = document.documentElement;
    if (!root) return;

    const hideCommunityActive = !!currentConfig.hideCommunity && !isCommunityPostsPath();

    root.classList.toggle('ytc-hide-shorts', !!currentConfig.hideShorts);
    root.classList.toggle('ytc-hide-playables', !!currentConfig.hidePlayables);
    root.classList.toggle('ytc-hide-members', !!currentConfig.hideMembersOnly);
    root.classList.toggle('ytc-hide-mixes', !!currentConfig.hideMixes);
    root.classList.toggle('ytc-hide-explore', !!currentConfig.hideExploreTopics);
    root.classList.toggle('ytc-hide-community', hideCommunityActive);
    root.classList.toggle('ytc-hide-endscreen', !!currentConfig.hideEndscreen);
    root.classList.toggle('ytc-hide-watermark', !!currentConfig.hideWatermark);
    root.classList.toggle('ytc-hide-shopping', !!currentConfig.hideShopping);
    root.classList.toggle('ytc-auto-dismiss', !!currentConfig.autoDismissPromos);
    root.classList.toggle('ytc-premium-logo', !!currentConfig.premiumLogo);
    root.classList.toggle('ytc-clean-search', !!currentConfig.cleanSearch);
    root.classList.toggle('ytc-hide-native-chat', !!currentConfig.hideNativeLiveChat);
    root.classList.toggle('ytc-hide-chat-emojis', !!currentConfig.hideChatEmojis);
    root.classList.toggle('ytc-audio-only', !!currentConfig.audioOnlyMode);
    root.classList.toggle('ytc-disable-chapters', !!currentConfig.disableChapters);
    root.classList.toggle('ytc-ambient-lighting', !!currentConfig.ambientLighting);
    root.setAttribute('data-ytc-cols', String(currentConfig.columns || 3));
    root.setAttribute('data-ytc-chat', currentConfig.chatOverlay || 'off');

    if (document.body) {
        document.body.classList.toggle('ytc-hide-shorts', !!currentConfig.hideShorts);
        document.body.classList.toggle('ytc-hide-playables', !!currentConfig.hidePlayables);
        document.body.classList.toggle('ytc-hide-members', !!currentConfig.hideMembersOnly);
        document.body.classList.toggle('ytc-hide-mixes', !!currentConfig.hideMixes);
        document.body.classList.toggle('ytc-hide-explore', !!currentConfig.hideExploreTopics);
        document.body.classList.toggle('ytc-hide-community', hideCommunityActive);
        document.body.classList.toggle('ytc-hide-endscreen', !!currentConfig.hideEndscreen);
        document.body.classList.toggle('ytc-hide-watermark', !!currentConfig.hideWatermark);
        document.body.classList.toggle('ytc-hide-shopping', !!currentConfig.hideShopping);
        document.body.classList.toggle('ytc-auto-dismiss', !!currentConfig.autoDismissPromos);
        document.body.classList.toggle('ytc-premium-logo', !!currentConfig.premiumLogo);
        document.body.classList.toggle('ytc-clean-search', !!currentConfig.cleanSearch);
        document.body.classList.toggle('ytc-hide-native-chat', !!currentConfig.hideNativeLiveChat);
        document.body.classList.toggle('ytc-hide-chat-emojis', !!currentConfig.hideChatEmojis);
        document.body.classList.toggle('ytc-audio-only', !!currentConfig.audioOnlyMode);
        document.body.classList.toggle('ytc-disable-chapters', !!currentConfig.disableChapters);
        document.body.classList.toggle('ytc-ambient-lighting', !!currentConfig.ambientLighting);
        document.body.setAttribute('data-ytc-cols', String(currentConfig.columns || 3));
        document.body.setAttribute('data-ytc-chat', currentConfig.chatOverlay || 'off');
    }

    if (notify) {
        broadcastConfigToIframes(currentConfig);

        configListeners.forEach(fn => {
            try { fn(currentConfig); } catch (e) {}
        });
    }
}

export function broadcastConfigToIframes(cfg = currentConfig) {
    if (typeof window === 'undefined') return;
    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe#ytc-bg-live-chat, iframe[src*="live_chat"]');
    frames.forEach(frame => {
        try {
            if (frame.contentWindow) {
                frame.contentWindow.postMessage({ type: 'YTC_CONFIG_UPDATED', config: cfg }, '*');
            }
        } catch (e) {}
    });
}

