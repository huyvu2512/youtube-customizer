// ==UserScript==
// @name         YouTube Customizer
// @name:vi      YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.10.0
// @description  YouTube Customizer v3.10.0 — Customize YouTube UI, filter Shorts/ads, optimize playback, translate subtitles with AI, and control videos effortlessly.
// @description:vi YouTube Customizer v3.10.0 — Tùy biến giao diện YouTube, lọc sạch nội dung, tối ưu hiệu năng, dịch phụ đề AI và điều khiển video thông minh.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://youtube.huyvu2512.io.vn/favicon-96x96.png
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.10.0 — Tự cập nhật phiên hoạt động & chuỗi ngày (Streak) khi dùng YouTube qua mốc 00:00.
 * v3.9.99 — Tự đo độ rộng thực tế từng câu để căn giữa khung cân đối trước khi chạy chữ từ trái sang phải.
 * v3.9.98 — Khóa mép trái khung chạy chữ (68%, canh trái) như phụ đề gốc YouTube, hết giật ngang.
 * v3.9.97 — Bổ sung hiệu ứng chạy chữ từng từ mượt khớp nhịp âm thanh cho sub tự động (ASR) & sub trực tiếp.
 * v3.9.96 — Trượt êm từ dòng 1 sang dòng 2 và tự làm mới trang sau mỗi 2 dòng sub trực tiếp.
 * v3.9.95 — Sửa lỗi khung phụ đề co hẹp 3 dòng, chuẩn hóa tối đa 2 dòng & hiệu ứng trượt rollup 0.433s như YouTube.
 * v3.9.94 — Dịch trọn câu & hàng đợi hiển thị đều nhịp tự bám timeline cho sub trực tiếp Google.
 * v3.9.93 — Tận dụng bản dịch tự động YouTube (ASR), chỉ dịch phần thiếu & hiển thị sub Google 2 dòng mượt kiểu YouTube.
 * v3.9.92 — Chọn nguồn sub Live YouTube/Google, sửa trễ sub trực tiếp, gọn form báo lỗi & tăng cỡ logo.
 * v3.9.91 — Thay logo mới toàn hệ thống, gửi báo cáo GitHub trong script, đủ telemetry phụ đề/AI.
 * ============================================================================
 */
(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/core/constants.js
  function createBrandLogoSvg(prefix = "ytc") {
    const safePrefix = String(prefix || "ytc").replace(/[^a-zA-Z0-9_-]/g, "");
    const clipId = `${safePrefix}-sq`;
    const maskId = `${safePrefix}-cut`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="${clipId}"><rect x="4" y="4" width="56" height="56" rx="15"/></clipPath><mask id="${maskId}"><rect width="64" height="64" fill="#fff"/><path d="M26.5 21.8L43 32L26.5 42.2Z" fill="#000" stroke="#000" stroke-width="4.8" stroke-linejoin="round"/></mask></defs><g clip-path="url(#${clipId})" mask="url(#${maskId})"><rect x="4" y="4" width="56" height="56" fill="currentColor"/><polygon points="15,60 60,60 60,15" fill="#ff2e4c"/></g></svg>`;
  }
  var APP_VERSION, CONFIG_KEY, CHAT_OFF_SVG, EMOJI_OFF_SVG, BRAND_LOGO_SVG, GRID_SVG, SHORTS_SVG, GAMEPAD_SVG, YOUTUBE_SVG, SEARCH_SVG, KEYBOARD_SVG, CROWN_SVG, COMPASS_SVG, LAYOUT_TAB_SVG, SHIELD_TAB_SVG, PLAYER_TAB_SVG, POST_SVG, ENDSCREEN_SVG, BELL_OFF_SVG, WATERMARK_SVG, REWIND_SVG, MESSAGE_SVG, RADIO_SVG, OPTIMIZE_TAB_SVG, CPU_SVG, BROOM_SVG, HEADPHONES_SVG, INFINITY_SVG, CHAPTERS_OFF_SVG, SPONSOR_SKIP_SVG, SPEED_GAUGE_SVG, SHIELD_CHECK_SVG, PLAYLIST_SVG, AMBIENT_LIGHT_SVG, QUALITY_SVG, INFO_TAB_SVG, UPDATE_SVG, BUG_SVG, GIFT_SVG, EXTERNAL_LINK_SVG, SHOPPING_SVG, GLOBE_SVG, SUBTITLES_TAB_SVG, KEY_SVG, UPLOAD_FILE_SVG;
  var init_constants = __esm({
    "src/core/constants.js"() {
      APP_VERSION = "3.10.0";
      CONFIG_KEY = "ytc_config";
      CHAT_OFF_SVG = `<svg viewBox="0 0 24 24"><path d="M20 4v10.59l2 2V4c0-1.1-.9-2-2-2H5.41l2 2H20zM2.81 2.81L1.39 4.22l2.61 2.61V22l4-4h8.59l3.18 3.19 1.41-1.41L2.81 2.81zM8.83 16l-2.83 2.83V8.83L16 16H8.83z"/></svg>`;
      EMOJI_OFF_SVG = `<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8 0-1.85.63-3.55 1.69-4.9L16.9 18.31C15.55 19.37 13.85 20 12 20zm6.31-3.1L7.1 5.69C8.45 4.63 10.15 4 12 4c4.41 0 8 3.59 8 8 0 1.85-.63 3.55-1.69 4.9z"/><circle cx="8.5" cy="9.5" r="1.5"/><circle cx="15.5" cy="9.5" r="1.5"/><path d="M12 17.5c2.1 0 3.88-1.2 4.6-3h-9.2c.72 1.8 2.5 3 4.6 3z"/></svg>`;
      BRAND_LOGO_SVG = createBrandLogoSvg("ytc");
      GRID_SVG = `<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4V4zm0 9h7v7H4v-7zm9-9h7v7h-7V4zm0 9h7v7h-7v-7z"/></svg>`;
      SHORTS_SVG = `<svg viewBox="0 0 24 24"><path d="M17.77 10.32l-1.2-.5L18 9.06c1.84-.96 2.53-3.23 1.56-5.06s-3.24-2.53-5.07-1.56L6 6.94c-1.29.68-2.07 2.04-2 3.49.07 1.42.93 2.67 2.22 3.25.03.01 1.2.5 1.2.5L6 14.93c-1.83.97-2.53 3.24-1.56 5.07.97 1.83 3.24 2.53 5.07 1.56l8.5-4.5c1.29-.68 2.06-2.04 1.99-3.49-.07-1.42-.94-2.68-2.23-3.25zM10 14.5v-5l4.5 2.5-4.5 2.5z"/></svg>`;
      GAMEPAD_SVG = `<svg viewBox="0 0 24 24"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S20.17 9 21 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>`;
      YOUTUBE_SVG = `<svg viewBox="0 0 24 24"><path d="M21.58 7.19c-.23-.86-.91-1.54-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42c-.86.23-1.54.91-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81c.23.86.91 1.54 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42c.86-.23 1.54-.91 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z"/></svg>`;
      SEARCH_SVG = `<svg viewBox="0 0 24 24"><path d="M20.87 20.17l-5.59-5.59C16.35 13.35 17 11.75 17 10c0-3.87-3.13-7-7-7s-7 3.13-7 7 3.13 7 7 7c1.75 0 3.35-.65 4.58-1.71l5.59 5.59.7-.71zM10 16c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/></svg>`;
      KEYBOARD_SVG = `<svg viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>`;
      CROWN_SVG = `<svg viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1s.45-1 1-1h12c.55 0 1 .45 1 1z"/></svg>`;
      COMPASS_SVG = `<svg viewBox="0 0 24 24"><path d="M12 10.9c-.61 0-1.1.49-1.1 1.1s.49 1.1 1.1 1.1 1.1-.49 1.1-1.1-.49-1.1-1.1-1.1zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19z"/></svg>`;
      LAYOUT_TAB_SVG = `<svg viewBox="0 0 24 24"><path d="M4 4h16v4H4V4zm0 6h7v10H4V10zm9 0h7v10h-7V10z"/></svg>`;
      SHIELD_TAB_SVG = `<svg viewBox="0 0 24 24"><path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"/></svg>`;
      PLAYER_TAB_SVG = `<svg viewBox="0 0 24 24"><path d="M10 8.64L15.27 12 10 15.36V8.64M8 5v14l11-7L8 5z"/></svg>`;
      POST_SVG = `<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>`;
      ENDSCREEN_SVG = `<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14H6v-4h6v4zm6 0h-5v-4h5v4zm0-6H6V7h12v4z"/></svg>`;
      BELL_OFF_SVG = `<svg viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"/></svg>`;
      WATERMARK_SVG = `<svg viewBox="0 0 24 24"><path d="M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zm-7-6h5v4h-5v-4z"/></svg>`;
      REWIND_SVG = `<svg viewBox="0 0 24 24"><path d="M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>`;
      MESSAGE_SVG = `<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12zm-9-5h2v2h-2zm-4 0h2v2H7zm8 0h2v2h-2z"/></svg>`;
      RADIO_SVG = `<svg viewBox="0 0 24 24"><path d="M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-2.18-1.36a4.5 4.5 0 0 0 0 6.72l-1.42 1.42a6.5 6.5 0 0 1 0-9.56l1.42 1.42zm4.36 0l1.42-1.42a6.5 6.5 0 0 1 0 9.56l-1.42-1.42a4.5 4.5 0 0 0 0-6.72zM7 5.82a8.5 8.5 0 0 0 0 12.36l-1.42 1.42a10.5 10.5 0 0 1 0-15.2L7 5.82zm10 0l1.42-1.42a10.5 10.5 0 0 1 0 15.2L17 18.18a8.5 8.5 0 0 0 0-12.36z"/></svg>`;
      OPTIMIZE_TAB_SVG = `<svg viewBox="0 0 24 24"><path d="M13 2L3 14h7v8l10-12h-7l3-8z"/></svg>`;
      CPU_SVG = `<svg viewBox="0 0 24 24"><path d="M4 7h2v10H4zm14 0h2v10h-2zm-9-3h2v2H9zm4 0h2v2h-2zM9 18h2v2H9zm4 0h2v2h-2zM7 6h10v12H7z"/></svg>`;
      BROOM_SVG = `<svg viewBox="0 0 24 24"><path d="M19.36 2.72l1.42 1.42-4.95 4.95-1.41-1.42 4.94-4.95zm-6.36 6.36l1.41 1.42-2.12 2.12-1.41-1.41 2.12-2.13zm-3.54 3.54l1.41 1.41L5 19.83V22h2.17l5.79-5.79 1.42 1.42L7.59 24H3v-4.59l7.46-7.33z"/></svg>`;
      HEADPHONES_SVG = `<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1a7 7 0 0 1 14 0v1h-4v8h4c1.1 0 2-.9 2-2v-7a9 9 0 0 0-9-9z"/></svg>`;
      INFINITY_SVG = `<svg viewBox="0 0 24 24"><path d="M18.6 6.62c-1.44 0-2.8.56-3.77 1.53L12 10.98l-2.83-2.83A5.33 5.33 0 0 0 5.4 6.62C2.42 6.62 0 9.04 0 12s2.42 5.38 5.4 5.38c1.44 0 2.8-.56 3.77-1.53L12 13.02l2.83 2.83c.97.97 2.33 1.53 3.77 1.53 2.98 0 5.4-2.42 5.4-5.38s-2.42-5.38-5.4-5.38zm-13.2 8.78c-1.87 0-3.4-1.53-3.4-3.4s1.53-3.4 3.4-3.4c.91 0 1.77.36 2.38.97l2.43 2.43-2.43 2.43c-.61.61-1.47.97-2.38.97zm13.2 0c-.91 0-1.77-.36-2.38-.97L13.79 12l2.43-2.43c.61-.61 1.47-.97 2.38-.97 1.87 0 3.4 1.53 3.4 3.4s-1.53 3.4-3.4 3.4z"/></svg>`;
      CHAPTERS_OFF_SVG = `<svg viewBox="0 0 24 24"><path d="M3 10h18v4H3v-4zm0-5h12v2H3V5zm0 12h12v2H3v-2z"/></svg>`;
      SPONSOR_SKIP_SVG = `<svg viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>`;
      SPEED_GAUGE_SVG = `<svg viewBox="0 0 24 24"><path d="M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83z"/></svg>`;
      SHIELD_CHECK_SVG = `<svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>`;
      PLAYLIST_SVG = `<svg viewBox="0 0 24 24"><path d="M4 10h12v2H4zm0-4h12v2H4zm0 8h8v2H4zm10 0v6l5-3z"/></svg>`;
      AMBIENT_LIGHT_SVG = `<svg viewBox="0 0 24 24"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7zm2.85 11.1l-.85.6V16h-4v-2.3l-.85-.6A4.997 4.997 0 0 1 7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.63-.8 3.16-2.15 4.1z"/></svg>`;
      QUALITY_SVG = `<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM8 15h2v-2h1v2h1.5v-6H11v2.5h-1V9H8v6zm6.5-6h-3v6h3c.83 0 1.5-.67 1.5-1.5v-3c0-.83-.67-1.5-1.5-1.5zm0 4.5h-1.5v-3h1.5v3z"/></svg>`;
      INFO_TAB_SVG = `<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`;
      UPDATE_SVG = `<svg viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>`;
      BUG_SVG = `<svg viewBox="0 0 24 24"><path d="M20 8h-2.81c-.45-.78-1.07-1.45-1.82-1.96L17 4.41 15.59 3l-2.17 2.17C12.96 5.06 12.49 5 12 5c-.49 0-.96.06-1.41.17L8.41 3 7 4.41l1.62 1.63C7.88 6.55 7.26 7.22 6.81 8H4v2h2.09c-.05.33-.09.66-.09 1v1H4v2h2v1c0 .34.04.67.09 1H4v2h2.81c1.04 1.79 2.97 3 5.19 3s4.15-1.21 5.19-3H20v-2h-2.09c.05-.33.09-.66.09-1v-1h2v-2h-2v-1c0-.34-.04-.67-.09-1H20V8zm-6 8h-4v-2h4v2zm0-4h-4v-2h4v2z"/></svg>`;
      GIFT_SVG = `<svg viewBox="0 0 24 24"><path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.65-.5-.65C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1h-2.22l.8-1.07C13.86 4.38 14.4 4 15 4zM9 4c.6 0 1.14.38 1.42.93L11.22 6H9c-.55 0-1-.45-1-1s.45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76V14h2V8.76L15.38 12 17 10.83 14.92 8H20v6z"/></svg>`;
      EXTERNAL_LINK_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>`;
      SHOPPING_SVG = `<svg viewBox="0 0 24 24"><path d="M19 6h-2c0-2.76-2.24-5-5-5S7 3.24 7 6H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-7-3c1.66 0 3 1.34 3 3H9c0-1.66 1.34-3 3-3zm7 17H5V8h14v12zm-7-8c-1.66 0-3-1.34-3-3H7c0 2.76 2.24 5 5 5s5-2.24 5-5h-2c0 1.66-1.34 3-3 3z"/></svg>`;
      GLOBE_SVG = `<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>`;
      SUBTITLES_TAB_SVG = `<svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V6h16v12zM6 10h2v2H6v-2zm0 4h8v2H6v-2zm10 0h2v2h-2v-2zm-6-4h8v2h-8v-2z"/></svg>`;
      KEY_SVG = `<svg viewBox="0 0 24 24"><path d="M12.65 10A5.99 5.99 0 0 0 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6a5.99 5.99 0 0 0 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>`;
      UPLOAD_FILE_SVG = `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 15.01l1.41 1.41L11 14.84V19h2v-4.16l1.59 1.59L16 15.01 12.01 11 8 15.01z"/></svg>`;
    }
  });

  // src/core/config.js
  function loadConfig() {
    try {
      const stored = localStorage.getItem(CONFIG_KEY) || localStorage.getItem("ytc_config_v2") || localStorage.getItem("ytc_config_persistent") || localStorage.getItem("ytc_config_v3");
      if (stored) {
        const parsed = JSON.parse(stored);
        const cfg = Object.assign({}, DEFAULT_CONFIG, parsed);
        cfg.chatOverlay = "off";
        return cfg;
      }
    } catch (e) {
    }
    return Object.assign({}, DEFAULT_CONFIG);
  }
  function saveConfig(cfg) {
    try {
      const toSave = Object.assign({}, cfg, { chatOverlay: "off" });
      const json = JSON.stringify(toSave);
      localStorage.setItem(CONFIG_KEY, json);
      localStorage.setItem("ytc_config_v2", json);
    } catch (e) {
    }
  }
  function onConfigChange(fn) {
    if (typeof fn === "function" && !configListeners.includes(fn)) {
      configListeners.push(fn);
    }
  }
  function isCommunityPostsPath(pathname) {
    const p = typeof pathname === "string" ? pathname : typeof location !== "undefined" ? location.pathname : "";
    if (!p) return false;
    return /^\/post(?:\/|$)/i.test(p) || /\/(?:posts|community)(?:\/|$)/i.test(p);
  }
  function applyConfigToRoot(notify = true) {
    const root = document.documentElement;
    if (!root) return;
    const hideCommunityActive = !!currentConfig.hideCommunity && !isCommunityPostsPath();
    root.classList.toggle("ytc-hide-shorts", !!currentConfig.hideShorts);
    root.classList.toggle("ytc-hide-playables", !!currentConfig.hidePlayables);
    root.classList.toggle("ytc-hide-members", !!currentConfig.hideMembersOnly);
    root.classList.toggle("ytc-hide-mixes", !!currentConfig.hideMixes);
    root.classList.toggle("ytc-hide-explore", !!currentConfig.hideExploreTopics);
    root.classList.toggle("ytc-hide-community", hideCommunityActive);
    root.classList.toggle("ytc-hide-endscreen", !!currentConfig.hideEndscreen);
    root.classList.toggle("ytc-hide-watermark", !!currentConfig.hideWatermark);
    root.classList.toggle("ytc-hide-shopping", !!currentConfig.hideShopping);
    root.classList.toggle("ytc-auto-dismiss", !!currentConfig.autoDismissPromos);
    root.classList.toggle("ytc-premium-logo", !!currentConfig.premiumLogo);
    root.classList.toggle("ytc-clean-search", !!currentConfig.cleanSearch);
    root.classList.toggle("ytc-hide-native-chat", !!currentConfig.hideNativeLiveChat);
    root.classList.toggle("ytc-hide-chat-emojis", !!currentConfig.hideChatEmojis);
    root.classList.toggle("ytc-audio-only", !!currentConfig.audioOnlyMode);
    root.classList.toggle("ytc-disable-chapters", !!currentConfig.disableChapters);
    root.classList.toggle("ytc-ambient-lighting", !!currentConfig.ambientLighting);
    root.setAttribute("data-ytc-cols", String(currentConfig.columns || 3));
    root.setAttribute("data-ytc-chat", currentConfig.chatOverlay || "off");
    if (document.body) {
      document.body.classList.toggle("ytc-hide-shorts", !!currentConfig.hideShorts);
      document.body.classList.toggle("ytc-hide-playables", !!currentConfig.hidePlayables);
      document.body.classList.toggle("ytc-hide-members", !!currentConfig.hideMembersOnly);
      document.body.classList.toggle("ytc-hide-mixes", !!currentConfig.hideMixes);
      document.body.classList.toggle("ytc-hide-explore", !!currentConfig.hideExploreTopics);
      document.body.classList.toggle("ytc-hide-community", hideCommunityActive);
      document.body.classList.toggle("ytc-hide-endscreen", !!currentConfig.hideEndscreen);
      document.body.classList.toggle("ytc-hide-watermark", !!currentConfig.hideWatermark);
      document.body.classList.toggle("ytc-hide-shopping", !!currentConfig.hideShopping);
      document.body.classList.toggle("ytc-auto-dismiss", !!currentConfig.autoDismissPromos);
      document.body.classList.toggle("ytc-premium-logo", !!currentConfig.premiumLogo);
      document.body.classList.toggle("ytc-clean-search", !!currentConfig.cleanSearch);
      document.body.classList.toggle("ytc-hide-native-chat", !!currentConfig.hideNativeLiveChat);
      document.body.classList.toggle("ytc-hide-chat-emojis", !!currentConfig.hideChatEmojis);
      document.body.classList.toggle("ytc-audio-only", !!currentConfig.audioOnlyMode);
      document.body.classList.toggle("ytc-disable-chapters", !!currentConfig.disableChapters);
      document.body.classList.toggle("ytc-ambient-lighting", !!currentConfig.ambientLighting);
      document.body.setAttribute("data-ytc-cols", String(currentConfig.columns || 3));
      document.body.setAttribute("data-ytc-chat", currentConfig.chatOverlay || "off");
    }
    if (notify) {
      broadcastConfigToIframes(currentConfig);
      configListeners.forEach((fn) => {
        try {
          fn(currentConfig);
        } catch (e) {
        }
      });
    }
  }
  function broadcastConfigToIframes(cfg = currentConfig) {
    if (typeof window === "undefined") return;
    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe#ytc-bg-live-chat, iframe[src*="live_chat"]');
    frames.forEach((frame) => {
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: "YTC_CONFIG_UPDATED", config: cfg }, "*");
        }
      } catch (e) {
      }
    });
  }
  var DEFAULT_CONFIG, currentConfig, configListeners;
  var init_config = __esm({
    "src/core/config.js"() {
      init_constants();
      init_constants();
      DEFAULT_CONFIG = {
        columns: 3,
        // 3, 4 hoặc 5 cột (mặc định 3 theo chuẩn YouTube)
        hideShorts: false,
        // Ẩn Shorts hoàn toàn (mặc định tắt)
        hidePlayables: false,
        // Ẩn Chơi game (Playables) (mặc định tắt)
        hideMembersOnly: false,
        // Ẩn mục video Hội viên (mặc định tắt)
        hideMixes: false,
        // Ẩn Danh sách phát & Mix (Playlists / Radio) (mặc định tắt)
        hideExploreTopics: false,
        // Ẩn Khám phá các chủ đề khác (mặc định tắt)
        hideCommunity: false,
        // Ẩn bài đăng cộng đồng (mặc định tắt)
        hideEndscreen: false,
        // Ẩn thẻ kết thúc & chú thích (mặc định tắt)
        hideWatermark: false,
        // Ẩn logo hình mờ kênh ở góc video (mặc định tắt)
        unlockLiveDvr: false,
        // Mở khóa tua lại Live Stream (mặc định tắt)
        chatOverlay: "off",
        // 'off', 'danmaku', 'streamer' (luôn mặc định tắt)
        chatOverlayHideOnRewind: false,
        // Tự động ẩn khi tua về quá khứ (mặc định tắt)
        autoDismissPromos: false,
        // Tự động đóng banner khuyến mại & thông báo gián đoạn (mặc định tắt)
        autoLiveSync: false,
        // Tự động giữ mốc trực tiếp khi xem Live Stream (mặc định tắt)
        hideShopping: false,
        // Ẩn bảng sản phẩm gắn thẻ (YouTube Shopping), nút túi xách mua sắm (mặc định tắt)
        premiumLogo: false,
        // Logo YouTube Premium (mặc định tắt)
        cleanSearch: false,
        // Ẩn video tài trợ / quảng cáo tìm kiếm (mặc định tắt)
        keyboardControls: false,
        // Phím tắt A-S-D & Numpad (mặc định tắt)
        hideNativeLiveChat: false,
        // Tự động tắt khung trò chuyện trực tiếp khi mở video (mặc định tắt)
        hideChatEmojis: false,
        // Ẩn biểu tượng cảm xúc (Emoji/Sticker) trong Live Chat (mặc định tắt)
        blockAv1: false,
        // Chặn AV1 / Ép bộ giải mã phần cứng H.264 & VP9 (mặc định tắt)
        chatMemoryGc: false,
        // Dọn dẹp DOM tin nhắn Live Chat chống tràn RAM (mặc định tắt)
        audioOnlyMode: false,
        // Chế độ Radio / Chỉ phát âm thanh, ngắt render video (mặc định tắt)
        preventAutoPause: false,
        // Chặn tự dừng video "Bạn vẫn đang xem chứ?" (mặc định tắt)
        disableChapters: false,
        // Tắt chia đoạn video trên thanh tiến trình (mặc định tắt)
        sponsorBlock: false,
        // Tự động bỏ qua / tắt tiếng đoạn tài trợ SponsorBlock (mặc định tắt)
        cpuTamer: false,
        // Gom nhịp timer YouTube theo AnimationFrame để giảm tải CPU (mặc định tắt)
        preferredQuality: "auto",
        // Ưu tiên độ phân giải video: 'auto', 'max', '1440p', '1080p', '720p'
        lockElapsedTime: true,
        // Cố định thời gian đã phát, chống tự nhảy sang thời gian còn lại (mặc định bật)
        ambientLighting: false,
        // Hiệu ứng ánh sáng phòng (Ambilight) phản chiếu viền video (mặc định tắt)
        subtitleTargetLang: "auto",
        // Ngôn ngữ dịch phụ đề ('auto' theo language script hoặc ngôn ngữ trình duyệt)
        subtitleDisplayMode: "replace",
        // 'replace' (đè bản gốc) hoặc 'dual' (song ngữ)
        aiProvider: "off",
        // 'off' | 'gemini' | 'openai' | 'custom'
        aiApiKey: "",
        // API Key AI lưu cục bộ trong localStorage máy người dùng
        aiCustomBaseUrl: "",
        // Base URL chuẩn OpenAI (vd https://api.groq.com/openai/v1 hoặc http://localhost:5050/v1)
        aiCustomModel: "",
        // Tên model tùy chỉnh (vd llama-3.3-70b-versatile)
        language: "auto",
        // Ngôn ngữ hiển thị giao diện của Script (mặc định 'auto' theo YouTube/trình duyệt)
        autoUpdate: false
        // Tự động kiểm tra phiên bản; không tự mở trang cập nhật (mặc định tắt)
      };
      currentConfig = loadConfig();
      configListeners = [];
    }
  });

  // src/core/nativeTimers.js
  var timerScope, nativeSetTimeout, nativeClearTimeout, nativeSetInterval, nativeClearInterval, nativeRequestAnimationFrame;
  var init_nativeTimers = __esm({
    "src/core/nativeTimers.js"() {
      timerScope = typeof window !== "undefined" ? window : globalThis;
      nativeSetTimeout = typeof timerScope.setTimeout === "function" ? timerScope.setTimeout.bind(timerScope) : (...args) => setTimeout(...args);
      nativeClearTimeout = typeof timerScope.clearTimeout === "function" ? timerScope.clearTimeout.bind(timerScope) : (id) => clearTimeout(id);
      nativeSetInterval = typeof timerScope.setInterval === "function" ? timerScope.setInterval.bind(timerScope) : (...args) => setInterval(...args);
      nativeClearInterval = typeof timerScope.clearInterval === "function" ? timerScope.clearInterval.bind(timerScope) : (id) => clearInterval(id);
      nativeRequestAnimationFrame = typeof timerScope.requestAnimationFrame === "function" ? timerScope.requestAnimationFrame.bind(timerScope) : (cb) => nativeSetTimeout(() => cb(Date.now()), 16);
    }
  });

  // src/core/utils.js
  function setElementHTML(element, htmlString) {
    if (!element) return;
    const str = htmlString != null ? String(htmlString) : "";
    try {
      if (ytcPolicy) {
        element.innerHTML = ytcPolicy.createHTML(str);
        return;
      }
      if (window.trustedTypes?.defaultPolicy) {
        element.innerHTML = window.trustedTypes.defaultPolicy.createHTML(str);
        return;
      }
    } catch (e) {
    }
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(str, "text/html");
      element.replaceChildren(...doc.body.childNodes);
      return;
    } catch (e) {
    }
    try {
      element.innerHTML = str;
    } catch (e) {
    }
  }
  function rafThrottle(fn) {
    let scheduled = 0;
    return function(...args) {
      if (scheduled) return;
      scheduled = requestAnimationFrame(() => {
        scheduled = 0;
        fn.apply(this, args);
      });
    };
  }
  function whenElement(selector, callback, timeout = 5e3) {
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
    const root = document.querySelector("ytd-app") || document.documentElement || document;
    observer.observe(root, { childList: true, subtree: true });
    if (timeout > 0) {
      timer = nativeSetTimeout(() => observer.disconnect(), timeout);
    }
  }
  function isWatchOrLivePath(pathname = typeof location !== "undefined" ? location.pathname : "") {
    return pathname.startsWith("/watch") || pathname.startsWith("/live");
  }
  function hasExplicitVideoTimestamp(href = typeof location !== "undefined" ? location.href : "") {
    if (!href || typeof href !== "string") return false;
    try {
      const u = new URL(href, "https://www.youtube.com");
      if (u.searchParams.has("t") || u.searchParams.has("start") || u.searchParams.has("time_continue")) return true;
      return /(?:^|&)t=\d+/i.test((u.hash || "").replace(/^#/, ""));
    } catch (e) {
      return false;
    }
  }
  function extractVideoIdFromUrl(href = typeof location !== "undefined" ? location.href : "") {
    if (!href || typeof href !== "string") return "";
    return href.match(/[?&]v=([^&#]{11})/)?.[1] || href.match(/\/live\/([^?&#/]{11})/)?.[1] || href.match(/\/shorts\/([^?&#/]{11})/)?.[1] || "";
  }
  function extractPageDataVideoId(data) {
    if (!data || typeof data !== "object") return "";
    return data?.currentVideoEndpoint?.watchEndpoint?.videoId || data?.playerResponse?.videoDetails?.videoId || data?.response?.currentVideoEndpoint?.watchEndpoint?.videoId || "";
  }
  function getCurrentWatchVideoId() {
    if (typeof location !== "undefined") {
      const fromUrl = extractVideoIdFromUrl(location.href);
      if (fromUrl) return fromUrl;
    }
    if (typeof document !== "undefined") {
      const player = document.querySelector("#movie_player:not(#inline-preview-player)");
      try {
        const id = player?.getVideoData?.()?.video_id;
        if (id) return id;
      } catch (e) {
      }
      const flexyVid = document.querySelector("ytd-watch-flexy")?.getAttribute?.("video-id");
      if (flexyVid) return flexyVid;
    }
    return "";
  }
  function getSafeIframeHref(frame) {
    if (!frame) return "";
    try {
      const attr = frame.getAttribute?.("src");
      if (attr) return attr;
    } catch (e) {
    }
    try {
      if (frame.src) return frame.src;
    } catch (e) {
    }
    try {
      const winHref = frame.contentWindow?.location?.href;
      if (winHref && winHref !== "about:blank") return winHref;
    } catch (e) {
    }
    return "";
  }
  function resolveConversationBar(data) {
    if (!data || typeof data !== "object") return null;
    const watchNext = data?.contents?.twoColumnWatchNextResults || data?.response?.contents?.twoColumnWatchNextResults || data?.contents?.singleColumnWatchNextResults || data?.response?.contents?.singleColumnWatchNextResults;
    return watchNext?.conversationBar || data?.conversationBar || null;
  }
  function getPageConversationBar(pageData) {
    if (pageData !== void 0) {
      return resolveConversationBar(pageData);
    }
    const currentVid = getCurrentWatchVideoId();
    const candidates = [];
    if (cachedWatchPageData?.data && (!currentVid || !cachedWatchPageData.videoId || cachedWatchPageData.videoId === currentVid)) {
      candidates.push(cachedWatchPageData.data);
    }
    if (typeof document !== "undefined") {
      const flexy = document.querySelector("ytd-watch-flexy");
      const flexyData = flexy?.data || flexy?.playerData;
      if (flexyData) {
        const flexyVid = flexy.getAttribute?.("video-id") || extractPageDataVideoId(flexyData);
        if (!currentVid || !flexyVid || flexyVid === currentVid) {
          candidates.push(flexyData);
        }
      }
    }
    if (typeof window !== "undefined" && window.ytInitialData) {
      const initVid = extractPageDataVideoId(window.ytInitialData);
      if (!currentVid || !initVid || initVid === currentVid) {
        candidates.push(window.ytInitialData);
      }
    }
    for (const candidate of candidates) {
      const bar = resolveConversationBar(candidate);
      if (bar) return bar;
    }
    return null;
  }
  function hasUnavailableChatBar(pageData) {
    const bar = getPageConversationBar(pageData);
    if (!bar) return false;
    if (bar.liveChatRenderer || bar.conversationBarRenderer?.liveChatRenderer) return false;
    return !!(bar.conversationBarRenderer?.availabilityMessage || bar.availabilityMessage);
  }
  function getPageLiveChatRenderer(pageData) {
    const bar = getPageConversationBar(pageData);
    return bar?.liveChatRenderer || bar?.conversationBarRenderer?.liveChatRenderer || null;
  }
  function hasReplayContinuation(data) {
    if (!data || typeof data !== "object") return false;
    if (replayDataCache.has(data)) return replayDataCache.get(data);
    if (data.isReplay === true || data.liveChatReplayContinuationData?.continuation) {
      replayDataCache.set(data, true);
      return true;
    }
    if (Array.isArray(data.continuations)) {
      for (const item of data.continuations) {
        if (item?.liveChatReplayContinuationData?.continuation) {
          replayDataCache.set(data, true);
          return true;
        }
      }
      if ("isReplay" in data && data.isReplay !== true) {
        replayDataCache.set(data, false);
        return false;
      }
    }
    const pending = Array.isArray(data) ? [...data] : [data];
    const seen = /* @__PURE__ */ new Set();
    let found = false;
    while (pending.length) {
      const value = pending.pop();
      if (!value || typeof value !== "object" || seen.has(value)) continue;
      seen.add(value);
      if (value.isReplay === true || value.liveChatReplayContinuationData?.continuation) {
        found = true;
        break;
      }
      for (const [k, v] of Object.entries(value)) {
        if (k === "emojis" || k === "actionPanel" || k === "participantsList" || k === "popoutMessage") continue;
        if (v && typeof v === "object") pending.push(v);
      }
    }
    replayDataCache.set(data, found);
    return found;
  }
  function hasLiveChatReplaySupport(pageData) {
    const chatFrameEl = typeof document !== "undefined" && pageData === void 0 ? document.querySelector("ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame") : null;
    const renderer = getPageLiveChatRenderer(pageData) || chatFrameEl?.data?.liveChatRenderer || null;
    if (renderer) {
      return hasReplayContinuation(renderer);
    }
    if (hasUnavailableChatBar(pageData)) return false;
    if (pageData !== void 0 || typeof document === "undefined") return false;
    const frames = document.querySelectorAll("iframe[src], iframe#chatframe, ytd-live-chat-frame iframe");
    for (const frame of frames) {
      try {
        const href = getSafeIframeHref(frame);
        if (href && new URL(href, location.href).pathname.includes("/live_chat_replay")) return true;
      } catch (e) {
      }
    }
    if (chatFrameEl?.hasAttribute?.("is-replay")) return true;
    return false;
  }
  function hasLiveOrChatSupport() {
    if (typeof location === "undefined" || !isWatchOrLivePath(location.pathname)) return false;
    if (hasUnavailableChatBar()) return false;
    if (getPageLiveChatRenderer() || hasLiveChatReplaySupport()) return true;
    if (typeof document === "undefined") return false;
    const chatFrameEl = document.querySelector("ytd-live-chat-frame#chat, ytd-live-chat-frame");
    if (chatFrameEl?.data?.liveChatRenderer) return true;
    const frames = document.querySelectorAll(
      'iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"]'
    );
    for (const frame of frames) {
      try {
        const doc = frame.contentDocument || frame.contentWindow?.document;
        if (doc?.querySelector?.("yt-live-chat-unavailable-message-renderer") && !doc?.querySelector?.("yt-live-chat-item-list-renderer #items")) {
          return false;
        }
      } catch (e) {
      }
      try {
        const href = getSafeIframeHref(frame);
        if (href && href !== "about:blank" && new URL(href, location.href).pathname.includes("/live_chat")) {
          return true;
        }
      } catch (e) {
      }
    }
    const visibleChatToggle = document.querySelector(
      "#chat-container #show-hide-button button, #chat-container #teaser-carousel button:not([disabled]), ytd-live-chat-frame #show-hide-button button"
    );
    if (visibleChatToggle && !visibleChatToggle.disabled && visibleChatToggle.getClientRects?.().length) {
      return true;
    }
    const chatButton = document.querySelector(".ytp-live-chat-button, .ytp-chat-button");
    if (chatButton && chatButton.getClientRects?.().length) return true;
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    try {
      const videoData = player?.getVideoData?.();
      if (videoData && videoData.isLive === true && videoData.isPostLiveDvr !== true && !getPageConversationBar()) {
        return true;
      }
      if (!videoData && typeof player?.isLive === "function" && player.isLive() && !getPageConversationBar()) {
        return true;
      }
    } catch (e) {
    }
    return false;
  }
  var ytcPolicy, cachedWatchPageData, replayDataCache;
  var init_utils = __esm({
    "src/core/utils.js"() {
      init_nativeTimers();
      ytcPolicy = null;
      if (typeof window !== "undefined" && window.trustedTypes) {
        if (!window.trustedTypes.defaultPolicy) {
          try {
            ytcPolicy = window.trustedTypes.createPolicy("default", {
              createHTML: (html) => html,
              createScript: (script) => script,
              createScriptURL: (url) => url
            });
          } catch (e) {
          }
        }
        if (!ytcPolicy) {
          try {
            ytcPolicy = window.trustedTypes.createPolicy("youtubeCustomizer", {
              createHTML: (html) => html
            });
          } catch (e) {
            try {
              ytcPolicy = window.trustedTypes.defaultPolicy;
            } catch (err) {
            }
          }
        }
      }
      cachedWatchPageData = null;
      if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("yt-page-data-fetched", (evt) => {
          const pageData = evt?.detail?.pageData;
          if (pageData && typeof pageData === "object") {
            cachedWatchPageData = {
              videoId: extractPageDataVideoId(pageData) || getCurrentWatchVideoId(),
              data: pageData
            };
          }
        }, true);
        document.addEventListener("yt-navigate-start", () => {
          cachedWatchPageData = null;
        }, true);
      }
      replayDataCache = /* @__PURE__ */ new WeakMap();
    }
  });

  // src/features/grid.js
  function isHomeFeedPath(pathname = typeof location !== "undefined" ? location.pathname : "") {
    return pathname === "/" || pathname.startsWith("/feed") || pathname.startsWith("/@") || pathname.startsWith("/channel");
  }
  function applyHomeGridColumns() {
    const isFeed = isHomeFeedPath();
    if (document.documentElement) {
      document.documentElement.classList.toggle("ytc-feed-page", isFeed);
    }
    if (!isFeed) return;
    const cols = currentConfig.columns || 3;
    const colStr = String(cols);
    const grids = document.querySelectorAll("ytd-rich-grid-renderer");
    grids.forEach((grid) => {
      if (!grid.classList.contains("ytc-grid")) {
        grid.classList.add("ytc-grid");
      }
      if (grid.style.getPropertyValue("--ytd-rich-grid-items-per-row") !== colStr) {
        grid.style.setProperty("--ytd-rich-grid-items-per-row", colStr, "important");
      }
      if (grid.style.getPropertyValue("--ytd-rich-grid-posts-per-row") !== colStr) {
        grid.style.setProperty("--ytd-rich-grid-posts-per-row", colStr, "important");
      }
      if (grid.style.getPropertyValue("--ytd-rich-grid-item-max-width") !== "none") {
        grid.style.setProperty("--ytd-rich-grid-item-max-width", "none", "important");
      }
    });
  }
  var init_grid = __esm({
    "src/features/grid.js"() {
      init_config();
    }
  });

  // src/features/shoppingFilter.js
  var shoppingFilter_exports = {};
  __export(shoppingFilter_exports, {
    dismissShoppingPanels: () => dismissShoppingPanels
  });
  function dismissShoppingPanels(scope) {
    if (!currentConfig.hideShopping) return;
    const root = scope && scope.querySelectorAll ? scope : document;
    const shoppingPanels = root.querySelectorAll(
      'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-shopping-panel"],ytd-engagement-panel-section-list-renderer[target-id*="shopping"],ytd-engagement-panel-section-list-renderer[target-id*="product"]'
    );
    shoppingPanels.forEach((panel) => {
      const isExpanded = panel.getAttribute("visibility") === "ENGAGEMENT_PANEL_VISIBILITY_EXPANDED" || panel.hasAttribute("opened");
      if (isExpanded) {
        const closeBtn = panel.querySelector('#visibility-button button, button[aria-label*="Đóng"], button[aria-label*="Close"], #visibility-button');
        if (closeBtn) {
          try {
            closeBtn.click();
          } catch (e) {
          }
        }
      }
      panel.style.setProperty("display", "none", "important");
      panel.style.setProperty("opacity", "0", "important");
      panel.style.setProperty("pointer-events", "none", "important");
    });
    const shoppingBtns = new Set(root.querySelectorAll(
      '.ytp-shopping-button, .ytp-featured-product-banner, .ytp-suggested-action-badge[aria-label*="sản phẩm" i], .ytp-suggested-action-badge[aria-label*="product" i], .ytp-suggested-action-badge[aria-label*="shopping" i]'
    ));
    root.querySelectorAll(".ytp-suggested-action-badge").forEach((badge) => {
      if (badge.querySelector('svg path[d*="M19 6"]')) {
        shoppingBtns.add(badge);
      }
    });
    shoppingBtns.forEach((btn) => {
      btn.style.setProperty("display", "none", "important");
      btn.style.setProperty("opacity", "0", "important");
      btn.style.setProperty("pointer-events", "none", "important");
    });
  }
  var init_shoppingFilter = __esm({
    "src/features/shoppingFilter.js"() {
      init_config();
    }
  });

  // src/features/feedFilter.js
  var feedFilter_exports = {};
  __export(feedFilter_exports, {
    getScanRoots: () => getScanRoots,
    hasActiveFeedFilters: () => hasActiveFeedFilters,
    hasActiveWatchCardFilters: () => hasActiveWatchCardFilters,
    invalidateFeedScan: () => invalidateFeedScan,
    needsFeedObserver: () => needsFeedObserver,
    scanAndTagFeedContent: () => scanAndTagFeedContent,
    scheduleFeedScan: () => scheduleFeedScan,
    setupFeedShelvesObserver: () => setupFeedShelvesObserver,
    syncFeedObserver: () => syncFeedObserver
  });
  function syncClass(el, className, enabled) {
    const shouldHave = !!enabled;
    if (el.classList.contains(className) !== shouldHave) {
      el.classList.toggle(className, shouldHave);
    }
  }
  function clearClasses(el, classes) {
    for (const cls of classes) {
      if (el.classList.contains(cls)) {
        el.classList.remove(cls);
      }
    }
  }
  function queryAllIncluding(root, selector) {
    const list = Array.from(root.querySelectorAll(selector));
    if (root.matches?.(selector)) {
      list.unshift(root);
    }
    return list;
  }
  function getActiveFilterSignature() {
    const mask = (currentConfig.hideShorts ? "S" : "") + (currentConfig.hidePlayables ? "P" : "") + (currentConfig.hideMembersOnly ? "M" : "") + (currentConfig.hideMixes ? "X" : "") + (currentConfig.hideExploreTopics ? "E" : "") + (currentConfig.hideCommunity ? "C" : "") + (currentConfig.cleanSearch ? "A" : "") + (currentConfig.autoDismissPromos ? "D" : "");
    return `${feedScanGeneration}_${mask}`;
  }
  function hasActiveFeedFilters() {
    return !!(currentConfig.hideShorts || currentConfig.hidePlayables || currentConfig.hideMembersOnly || currentConfig.hideMixes || currentConfig.hideExploreTopics || currentConfig.hideCommunity || currentConfig.cleanSearch);
  }
  function hasActiveWatchCardFilters() {
    return !!(currentConfig.hideMembersOnly || currentConfig.hideMixes);
  }
  function needsFeedObserver(pathname = typeof location !== "undefined" ? location.pathname : "/") {
    if (pathname.startsWith("/shorts")) return false;
    if (pathname.startsWith("/watch") || pathname.startsWith("/live")) {
      return hasActiveWatchCardFilters();
    }
    return hasActiveFeedFilters() || isHomeFeedPath(pathname) && (currentConfig.columns || 3) !== 3;
  }
  function isWatchRoute() {
    const p = location.pathname;
    return p.startsWith("/watch") || p.startsWith("/live");
  }
  function tagGuideEntries(doc) {
    if (!doc || !doc.querySelectorAll) return;
    if (currentConfig.hideShorts) {
      doc.querySelectorAll("ytd-guide-entry-renderer:not([data-ytc-sh-guide]), ytd-mini-guide-entry-renderer:not([data-ytc-sh-guide])").forEach((entry) => {
        entry.setAttribute("data-ytc-sh-guide", "1");
        if (entry.querySelector('a[href^="/shorts"]')) {
          entry.classList.add("ytc-guide-shorts");
        }
      });
    }
    if (currentConfig.hidePlayables) {
      doc.querySelectorAll("ytd-guide-entry-renderer:not([data-ytc-pl-guide]), ytd-mini-guide-entry-renderer:not([data-ytc-pl-guide])").forEach((entry) => {
        entry.setAttribute("data-ytc-pl-guide", "1");
        if (entry.querySelector('a[href*="/playables"], a[href*="playables"]')) {
          entry.classList.add("ytc-guide-playables");
        }
      });
    }
  }
  function getScanRoots(scope) {
    if (isWatchRoute()) {
      if (scope && scope !== document && scope.nodeType === 1) {
        if (scope.closest?.("#panels, #panels-full-bleed-container, ytd-engagement-panel-section-list-renderer, #chat, ytd-live-chat-frame")) {
          return [];
        }
        if (scope.matches?.(WATCH_FEED_ROOT_SELECTOR) || scope.closest?.(WATCH_FEED_ROOT_SELECTOR)) {
          return [scope];
        }
        return Array.from(scope.querySelectorAll?.(WATCH_FEED_ROOT_SELECTOR) || []);
      }
      return Array.from(document.querySelectorAll(WATCH_FEED_ROOT_SELECTOR));
    }
    if (scope && scope !== document && scope.nodeType === 1 && !scope.matches("#page-manager, ytd-page-manager, ytd-app")) {
      if (scope.closest?.("ytd-browse[hidden], ytd-search[hidden]")) return [];
      return [scope];
    }
    const activeContainers = Array.from(document.querySelectorAll("ytd-browse:not([hidden]), ytd-search:not([hidden])"));
    if (activeContainers.length > 0) return activeContainers;
    return scope && scope.querySelectorAll ? [scope] : [document];
  }
  function hasAnyBadgeText(card, phrases) {
    const badgeAreas = card.querySelectorAll("#badges, ytd-badge-supported-renderer, #metadata-line, yt-badge-view-model");
    for (const area of badgeAreas) {
      const text = area.textContent || "";
      for (const phrase of phrases) {
        if (text.includes(phrase)) return true;
      }
    }
    return false;
  }
  function isMembersSection(sec) {
    if (sec.querySelector('.badge-style-type-members-only, .badge-style-type-members-first, [badge-style="MEMBERS_FIRST"], [badge-style="MEMBERS_ONLY"], a[href*="/membership"], a[href*="/memberships"]')) {
      return true;
    }
    const text = sec.textContent || "";
    return text.includes("lợi ích từ hội viên") || text.includes("Ưu tiên hội viên") || text.includes("ưu tiên hội viên") || text.includes("hội viên") && text.includes("YouTube chọn lọc") || text.includes("Get more from memberships") || text.includes("Members only") || text.includes("Members first");
  }
  function isExploreSection(sec) {
    if (sec.querySelector("#chips, yt-chip-cloud-chip-renderer, yt-chip-cloud-renderer, ytd-feed-filter-chip-bar-renderer")) {
      return true;
    }
    const text = sec.textContent || "";
    return text.includes("Khám phá các chủ đề") || text.includes("Explore other topics") || text.includes("Explore topics");
  }
  function isMixSection(sec) {
    const titleEl = sec.querySelector("#title, #title-container, yt-formatted-string#title");
    const titleText = (titleEl ? titleEl.textContent : "") || "";
    return titleText.includes("Danh sách kết hợp") || titleText.includes("Mixes") || titleText.includes("YouTube tạo danh sách phát này");
  }
  function isMembersCard(card) {
    if (card.querySelector('.badge-style-type-members-only, .badge-style-type-members-first, [badge-style="MEMBERS_FIRST"], [badge-style="MEMBERS_ONLY"], [aria-label*="hội viên" i], [aria-label*="Members" i]')) {
      return true;
    }
    return hasAnyBadgeText(card, MEMBERS_TEXT_PHRASES);
  }
  function hasVideoDurationBadge(card) {
    if (card.querySelector("ytd-thumbnail-overlay-time-status-renderer, span.ytd-thumbnail-overlay-time-status-renderer")) {
      return true;
    }
    const badges = card.querySelectorAll(DURATION_BADGE_SELECTOR);
    for (const badge of badges) {
      const text = (badge.textContent || "").trim();
      if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(text)) {
        return true;
      }
    }
    return false;
  }
  function isMixCard(card) {
    const tag = card.tagName ? card.tagName.toLowerCase() : "";
    if (tag === "ytd-radio-renderer" || tag === "ytd-compact-radio-renderer" || tag === "ytd-grid-radio-renderer" || tag === "ytd-playlist-renderer" || tag === "ytd-compact-playlist-renderer") {
      return true;
    }
    if (card.matches?.(MIX_EXPLICIT_SELECTOR) || card.querySelector(MIX_EXPLICIT_SELECTOR)) {
      return true;
    }
    if (hasVideoDurationBadge(card)) {
      return false;
    }
    const isModernLockup = tag === "yt-lockup-view-model" || !!card.querySelector("yt-lockup-view-model");
    if (!isModernLockup && card.querySelector('a[href*="list=RD"], a[href*="list=PL"], a[href*="list=OLAK5uy_"], a[href*="list=CL"]')) {
      return true;
    }
    const titleEl = card.querySelector("#video-title, #title, .yt-lockup-metadata-view-model__title, h3");
    const titleText = (titleEl ? titleEl.textContent : "") || "";
    if (titleText.startsWith("Mix - ") || titleText.startsWith("Mix – ") || titleText.startsWith("Mix • ")) {
      return true;
    }
    const titleOrBadge = card.querySelector("#video-title, #title, #metadata, yt-lockup-metadata-view-model") || card;
    const text = titleOrBadge.textContent || "";
    return text.includes("Danh sách kết hợp") || text.includes("YouTube tạo danh sách phát này") || text.includes("Xem toàn bộ danh sách phát") || text.includes("View full playlist") || text.includes("Xem toàn bộ khoá học") || text.includes("Xem toàn bộ khóa học");
  }
  function isItemHiddenByActiveFilter(item) {
    return currentConfig.hideMembersOnly && item.classList.contains("ytc-item-members") || currentConfig.hideMixes && item.classList.contains("ytc-item-mix") || currentConfig.cleanSearch && item.classList.contains("ytc-item-ad") || currentConfig.hidePlayables && item.classList.contains("ytc-item-playables") || currentConfig.hideCommunity && !isCommunityPostsPath() && item.classList.contains("ytc-item-community") || currentConfig.autoDismissPromos && item.classList.contains("ytc-item-promo");
  }
  function isShelfEmptiedByFilters(sec, sig) {
    const shelfItems = sec.querySelectorAll("ytd-rich-item-renderer");
    if (!shelfItems.length) return false;
    for (const item of shelfItems) {
      if (item.getAttribute("data-ytc-feed-sig") !== sig || !isItemHiddenByActiveFilter(item)) {
        return false;
      }
    }
    return true;
  }
  function isSectionHydrated(sec) {
    return !!sec.querySelector(HYDRATED_SECTION_SELECTOR);
  }
  function isCardHydrated(card) {
    const tag = card.tagName ? card.tagName.toLowerCase() : "";
    if (tag === "ytd-rich-item-renderer") {
      if (card.querySelector("ytd-ghost-grid-renderer")) return false;
      if (!card.querySelector(HYDRATED_RICH_ITEM_SELECTOR)) return false;
      if (card.querySelector("yt-lockup-view-model") && !card.querySelector("ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, .badge-style-type-ad") && !card.querySelector(LOCKUP_CONTENT_SELECTOR)) {
        return false;
      }
      return true;
    }
    if (tag === "yt-lockup-view-model") {
      return !!card.querySelector(LOCKUP_CONTENT_SELECTOR);
    }
    return true;
  }
  function evaluateSection(sec, sig) {
    if (!isSectionHydrated(sec)) {
      clearClasses(sec, SECTION_HIDE_CLASSES);
      return;
    }
    syncClass(sec, "ytc-shelf-shorts", currentConfig.hideShorts && sec.querySelector("ytd-rich-shelf-renderer[is-shorts], ytd-reel-shelf-renderer, [is-shorts]"));
    syncClass(sec, "ytc-shelf-playables", currentConfig.hidePlayables && sec.querySelector('[is-mini-game-card-shelf], ytd-mini-game-card-view-model, a[href*="playables"]'));
    syncClass(sec, "ytc-shelf-ad", currentConfig.cleanSearch && sec.querySelector("ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, ytd-brand-video-singleton-renderer"));
    syncClass(sec, "ytc-shelf-members", currentConfig.hideMembersOnly && isMembersSection(sec));
    syncClass(sec, "ytc-shelf-explore", currentConfig.hideExploreTopics && isExploreSection(sec));
    syncClass(sec, "ytc-shelf-community", currentConfig.hideCommunity && !isCommunityPostsPath() && sec.querySelector("ytd-post-renderer, ytd-backstage-post-renderer, ytd-backstage-post-thread-renderer, ytd-post-multi-image-renderer, ytd-poll-renderer"));
    syncClass(sec, "ytc-shelf-mix", currentConfig.hideMixes && isMixSection(sec));
    syncClass(sec, "ytc-shelf-promo", currentConfig.autoDismissPromos && sec.querySelector("ytd-in-feed-survey-renderer, ytd-single-option-survey-renderer, ytd-inline-survey-renderer, ytd-mealbar-promo-renderer, yt-mealbar-promo-renderer"));
    syncClass(sec, "ytc-shelf-empty", isShelfEmptiedByFilters(sec, sig));
    sec.setAttribute("data-ytc-feed-sig", sig);
  }
  function evaluateCard(card, sig) {
    const outerRichItem = card.tagName && card.tagName.toLowerCase() !== "ytd-rich-item-renderer" ? card.closest?.("ytd-rich-item-renderer") : null;
    if (outerRichItem) {
      clearClasses(card, ITEM_HIDE_CLASSES);
      if (outerRichItem.getAttribute("data-ytc-feed-sig") === sig) {
        card.setAttribute("data-ytc-feed-sig", sig);
      }
      return;
    }
    if (!isCardHydrated(card)) {
      clearClasses(card, ITEM_HIDE_CLASSES);
      return;
    }
    syncClass(card, "ytc-item-members", currentConfig.hideMembersOnly && isMembersCard(card));
    syncClass(card, "ytc-item-mix", currentConfig.hideMixes && isMixCard(card));
    syncClass(card, "ytc-item-ad", currentConfig.cleanSearch && card.querySelector("ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, .badge-style-type-ad"));
    syncClass(card, "ytc-item-playables", currentConfig.hidePlayables && card.querySelector('[is-mini-game-card-shelf], ytd-mini-game-card-view-model, a[href*="playables"]'));
    syncClass(card, "ytc-item-community", currentConfig.hideCommunity && !isCommunityPostsPath() && card.querySelector("ytd-post-renderer, ytd-backstage-post-renderer, ytd-backstage-post-thread-renderer"));
    syncClass(card, "ytc-item-promo", currentConfig.autoDismissPromos && card.querySelector("ytd-in-feed-survey-renderer, ytd-single-option-survey-renderer, ytd-mealbar-promo-renderer, yt-mealbar-promo-renderer"));
    card.setAttribute("data-ytc-feed-sig", sig);
  }
  function scanAndTagFeedContent(scope) {
    if (!hasActiveFeedFilters()) return;
    if (currentConfig.hideShorts || currentConfig.hidePlayables) {
      tagGuideEntries(document);
    }
    if (isWatchRoute() && !hasActiveWatchCardFilters()) return;
    const roots = getScanRoots(scope);
    if (!roots.length) return;
    const sig = getActiveFilterSignature();
    const staleSigSelector = `:not([data-ytc-feed-sig="${sig}"])`;
    for (const root of roots) {
      if (!root || !root.querySelectorAll) continue;
      const richItems = queryAllIncluding(root, `ytd-rich-item-renderer${staleSigSelector}`);
      richItems.forEach((card) => evaluateCard(card, sig));
      const sections = queryAllIncluding(root, `ytd-rich-section-renderer${staleSigSelector}`);
      sections.forEach((sec) => evaluateSection(sec, sig));
      const standaloneSelector = `ytd-video-renderer${staleSigSelector}, ytd-compact-video-renderer${staleSigSelector}, yt-lockup-view-model${staleSigSelector}, ytd-radio-renderer${staleSigSelector}, ytd-compact-radio-renderer${staleSigSelector}, ytd-grid-radio-renderer${staleSigSelector}, ytd-playlist-renderer${staleSigSelector}, ytd-compact-playlist-renderer${staleSigSelector}`;
      const standaloneCards = queryAllIncluding(root, standaloneSelector);
      standaloneCards.forEach((card) => evaluateCard(card, sig));
      if (currentConfig.hideMixes) {
        queryAllIncluding(root, `ytd-shelf-renderer${staleSigSelector}`).forEach((shelf) => {
          const titleEl = shelf.querySelector("#title, #title-container");
          const titleText = (titleEl ? titleEl.textContent : "") || "";
          syncClass(shelf, "ytc-shelf-mix", titleText.includes("Danh sách kết hợp") || titleText.includes("Mixes"));
          shelf.setAttribute("data-ytc-feed-sig", sig);
        });
        queryAllIncluding(root, `yt-chip-cloud-chip-renderer${staleSigSelector}`).forEach((chip) => {
          const text = chip.textContent || "";
          syncClass(chip, "ytc-chip-mix", text.includes("Danh sách kết hợp") || text.includes("Mixes"));
          chip.setAttribute("data-ytc-feed-sig", sig);
        });
      }
    }
  }
  function invalidateFeedScan(scope = document) {
    feedScanGeneration++;
    if (needsFeedObserver()) {
      scheduleFeedScan(scope);
    } else {
      applyHomeGridColumns();
    }
  }
  function markWrapperDirty(el) {
    if (!el || !el.closest) return;
    const wrapper = el.closest(FEED_WRAPPER_SELECTOR);
    if (!wrapper) return;
    wrapper.removeAttribute("data-ytc-feed-sig");
    const outerRich = wrapper.parentElement?.closest?.("ytd-rich-section-renderer, ytd-rich-item-renderer");
    if (outerRich && outerRich !== wrapper) {
      outerRich.removeAttribute("data-ytc-feed-sig");
    }
  }
  function attachFeedObserver(container) {
    if (!container) return;
    if (feedObserver && feedObserverTarget === container) {
      scheduleFeedScan(container);
      return;
    }
    if (feedObserver) {
      feedObserver.disconnect();
      feedObserver = null;
      feedObserverTarget = null;
    }
    scheduleFeedScan(container);
    feedObserverTarget = container;
    feedObserver = new MutationObserver((mutations) => {
      if (!needsFeedObserver()) {
        syncFeedObserver();
        return;
      }
      let hasRelevantChanges = false;
      for (const mutation of mutations) {
        const target = mutation.target;
        if (target?.id && FAST_SKIP_FEED_IDS.has(target.id)) {
          continue;
        }
        if (target?.closest && target.closest(IGNORED_FEED_ZONE)) {
          continue;
        }
        if (mutation.type === "attributes") {
          const attr = mutation.attributeName;
          const targetTag = target?.tagName ? target.tagName.toUpperCase() : "";
          if (attr === "continuation-is-reloading" && !target.hasAttribute("continuation-is-reloading")) {
            feedScanGeneration++;
            hasRelevantChanges = true;
          } else if (attr === "hidden" && !target.hasAttribute("hidden")) {
            if (targetTag === "YTD-BROWSE" || targetTag === "YTD-SEARCH") {
              feedScanGeneration++;
            } else {
              markWrapperDirty(target);
            }
            hasRelevantChanges = true;
          } else if (attr === "is-shorts" || attr === "is-mini-game-card-shelf" || attr === "is-post") {
            markWrapperDirty(target);
            hasRelevantChanges = true;
          }
          continue;
        }
        if (mutation.addedNodes.length || mutation.removedNodes.length) {
          const insideWrapper = target?.closest?.(FEED_WRAPPER_SELECTOR);
          if (insideWrapper) {
            markWrapperDirty(target);
            hasRelevantChanges = true;
            continue;
          }
        }
        for (const node of mutation.addedNodes) {
          if (node.nodeType === 1) {
            const tag = node.tagName ? node.tagName.toUpperCase() : "";
            if (RELEVANT_FEED_TAGS.has(tag)) {
              hasRelevantChanges = true;
              break;
            }
            if (node.firstElementChild && node.querySelector && node.querySelector(RELEVANT_DESCENDANT_SELECTOR)) {
              hasRelevantChanges = true;
              break;
            }
          }
        }
      }
      if (hasRelevantChanges) {
        scheduleFeedScan(container);
      }
    });
    feedObserver.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["continuation-is-reloading", "hidden", "is-shorts", "is-mini-game-card-shelf", "is-post"]
    });
  }
  function syncFeedObserver() {
    if (!needsFeedObserver()) {
      if (feedObserver) {
        feedObserver.disconnect();
        feedObserver = null;
        feedObserverTarget = null;
      }
      return;
    }
    if (isWatchRoute()) {
      const secondary = document.getElementById("secondary") || document.querySelector("ytd-watch-next-secondary-results-renderer, #related");
      if (secondary) attachFeedObserver(secondary);
      else whenElement("#secondary", () => {
        if (needsFeedObserver() && isWatchRoute()) {
          attachFeedObserver(document.getElementById("secondary"));
        }
      });
      return;
    }
    const target = document.getElementById("page-manager") || document.querySelector("ytd-page-manager") || document.body;
    if (target) attachFeedObserver(target);
    else whenElement("#page-manager", (el) => {
      if (needsFeedObserver() && !isWatchRoute()) attachFeedObserver(el);
    });
  }
  function setupFeedShelvesObserver() {
    syncFeedObserver();
  }
  var feedObserver, feedObserverTarget, feedScanGeneration, SECTION_HIDE_CLASSES, ITEM_HIDE_CLASSES, HYDRATED_SECTION_SELECTOR, HYDRATED_RICH_ITEM_SELECTOR, LOCKUP_CONTENT_SELECTOR, FEED_WRAPPER_SELECTOR, WATCH_FEED_ROOT_SELECTOR, MEMBERS_TEXT_PHRASES, MIX_EXPLICIT_SELECTOR, DURATION_BADGE_SELECTOR, scheduleFeedScan, RELEVANT_FEED_TAGS, RELEVANT_DESCENDANT_SELECTOR, FAST_SKIP_FEED_IDS, IGNORED_FEED_ZONE;
  var init_feedFilter = __esm({
    "src/features/feedFilter.js"() {
      init_utils();
      init_config();
      init_grid();
      feedObserver = null;
      feedObserverTarget = null;
      feedScanGeneration = 0;
      SECTION_HIDE_CLASSES = [
        "ytc-shelf-shorts",
        "ytc-shelf-playables",
        "ytc-shelf-ad",
        "ytc-shelf-members",
        "ytc-shelf-explore",
        "ytc-shelf-community",
        "ytc-shelf-mix",
        "ytc-shelf-promo",
        "ytc-shelf-empty"
      ];
      ITEM_HIDE_CLASSES = [
        "ytc-item-members",
        "ytc-item-mix",
        "ytc-item-ad",
        "ytc-item-community",
        "ytc-item-playables",
        "ytc-item-promo"
      ];
      HYDRATED_SECTION_SELECTOR = "ytd-rich-shelf-renderer, ytd-reel-shelf-renderer, grid-shelf-view-model, ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, ytd-brand-video-singleton-renderer, ytd-post-renderer, ytd-backstage-post-renderer, ytd-backstage-post-thread-renderer, ytd-post-multi-image-renderer, ytd-poll-renderer, yt-chip-cloud-renderer, ytd-feed-filter-chip-bar-renderer, ytd-in-feed-survey-renderer, ytd-single-option-survey-renderer, ytd-inline-survey-renderer, ytd-mealbar-promo-renderer, yt-mealbar-promo-renderer, ytd-shelf-renderer, ytd-mini-game-card-view-model, yt-card-view-model, ytd-feed-nudge-renderer, ytd-item-section-renderer, ytd-rich-item-renderer, a[href]";
      HYDRATED_RICH_ITEM_SELECTOR = "yt-lockup-view-model, ytd-rich-grid-media, ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, ytd-post-renderer, ytd-backstage-post-renderer, ytd-backstage-post-thread-renderer, ytd-radio-renderer, ytd-compact-radio-renderer, ytd-grid-radio-renderer, ytd-playlist-renderer, ytd-compact-playlist-renderer, ytd-mini-game-card-view-model, ytd-feed-nudge-renderer, ytd-in-feed-survey-renderer, ytd-single-option-survey-renderer, ytd-mealbar-promo-renderer, yt-mealbar-promo-renderer, a#thumbnail, a[href]";
      LOCKUP_CONTENT_SELECTOR = "a[href], #video-title, #title, #metadata, yt-lockup-metadata-view-model, .yt-lockup-metadata-view-model__title, yt-badge-view-model, ytd-badge-supported-renderer";
      FEED_WRAPPER_SELECTOR = "ytd-rich-section-renderer, ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, yt-lockup-view-model, ytd-shelf-renderer, yt-chip-cloud-chip-renderer, ytd-radio-renderer, ytd-compact-radio-renderer, ytd-grid-radio-renderer, ytd-playlist-renderer, ytd-compact-playlist-renderer";
      WATCH_FEED_ROOT_SELECTOR = "#related, ytd-watch-next-secondary-results-renderer, #playlist, ytd-playlist-panel-renderer";
      MEMBERS_TEXT_PHRASES = [
        "Ưu tiên hội viên",
        "ưu tiên hội viên",
        "Chỉ dành cho hội viên",
        "chỉ dành cho hội viên",
        "Members first",
        "Members only",
        "Members-only",
        "Early access"
      ];
      MIX_EXPLICIT_SELECTOR = 'ytd-radio-renderer, ytd-compact-radio-renderer, ytd-playlist-renderer, ytd-compact-playlist-renderer, ytd-playlist-thumbnail, ytd-playlist-custom-thumbnail-renderer, yt-collection-thumbnail-view-model, a[href*="/playlist?list="], [class*="CollectionStack"], [class*="collection-stack"], [class*="content-id-RD"], [class*="content-id-PL"], [class*="content-id-OLAK5uy_"], [class*="content-id-CL"]';
      DURATION_BADGE_SELECTOR = "ytd-thumbnail-overlay-time-status-renderer, span.ytd-thumbnail-overlay-time-status-renderer, yt-thumbnail-view-model badge-shape, yt-thumbnail-overlay-badge-view-model badge-shape";
      scheduleFeedScan = rafThrottle((root) => {
        scanAndTagFeedContent(root);
        applyHomeGridColumns();
      });
      RELEVANT_FEED_TAGS = /* @__PURE__ */ new Set([
        "YTD-RICH-GRID-ROW",
        "YTD-RICH-GRID-RENDERER",
        "YTD-RICH-ITEM-RENDERER",
        "YTD-RICH-SECTION-RENDERER",
        "YTD-CONTINUATION-ITEM-RENDERER",
        "YTD-VIDEO-RENDERER",
        "YTD-COMPACT-VIDEO-RENDERER",
        "YT-LOCKUP-VIEW-MODEL",
        "YTD-RICH-GRID-MEDIA",
        "YTD-RICH-SHELF-RENDERER",
        "YTD-REEL-SHELF-RENDERER",
        "YTD-SHELF-RENDERER",
        "YTD-AD-SLOT-RENDERER",
        "YTD-IN-FEED-AD-LAYOUT-RENDERER",
        "YTD-MINI-GAME-CARD-VIEW-MODEL",
        "YTD-POST-RENDERER",
        "YTD-BACKSTAGE-POST-RENDERER",
        "YTD-BACKSTAGE-POST-THREAD-RENDERER",
        "YTD-IN-FEED-SURVEY-RENDERER",
        "YTD-SINGLE-OPTION-SURVEY-RENDERER",
        "YTD-INLINE-SURVEY-RENDERER",
        "YTD-PLAYLIST-PANEL-RENDERER",
        "YTD-BADGE-SUPPORTED-RENDERER",
        "YT-BADGE-VIEW-MODEL",
        "GRID-SHELF-VIEW-MODEL"
      ]);
      RELEVANT_DESCENDANT_SELECTOR = "ytd-rich-grid-row, ytd-rich-item-renderer, ytd-rich-section-renderer, ytd-compact-video-renderer, yt-lockup-view-model, ytd-ad-slot-renderer, ytd-rich-shelf-renderer, ytd-reel-shelf-renderer, ytd-post-renderer";
      FAST_SKIP_FEED_IDS = /* @__PURE__ */ new Set([
        "preview",
        "inline-preview-player",
        "movie_player",
        "ytc-streamer-box",
        "ytc-danmaku-container",
        "comments",
        "below",
        "panels",
        "panels-full-bleed-container",
        "chat",
        "chat-container",
        "masthead"
      ]);
      IGNORED_FEED_ZONE = "#preview, ytd-video-preview, #inline-preview-player, #movie_player, .html5-video-player, #mouseover-overlay, #hover-overlays, yt-interaction, tp-yt-paper-ripple, tp-yt-paper-tooltip, yt-img-shadow, yt-image, #ytc-streamer-box, #ytc-danmaku-container, ytd-moving-thumbnail-renderer, #comments, ytd-comments, #below, ytd-watch-metadata, #panels, #panels-full-bleed-container, ytd-engagement-panel-section-list-renderer, ytd-transcript-renderer, ytd-macro-markers-list-renderer, #chat, #chat-container, ytd-live-chat-frame, ytd-browse[hidden]";
    }
  });

  // src/features/mixFilter.js
  var mixFilter_exports = {};
  __export(mixFilter_exports, {
    cleanMixUrl: () => cleanMixUrl,
    initMixFilter: () => initMixFilter,
    tagWatchMixPanel: () => tagWatchMixPanel
  });
  function isRdMixList(listId) {
    return typeof listId === "string" && listId.startsWith("RD");
  }
  function cleanMixUrl() {
    if (!currentConfig.hideMixes) return;
    if (!window.location.pathname.startsWith("/watch")) return;
    try {
      const url = new URL(window.location.href);
      const list = url.searchParams.get("list");
      if (isRdMixList(list)) {
        url.searchParams.delete("list");
        url.searchParams.delete("index");
        url.searchParams.delete("start_radio");
        const clean = url.pathname + (url.searchParams.toString() ? "?" + url.searchParams.toString() : "");
        window.history.replaceState(window.history.state, "", clean);
      }
    } catch (e) {
    }
  }
  function isCurrentPageMix() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (isRdMixList(urlParams.get("list"))) return true;
    } catch (e) {
    }
    const playlist = document.querySelector("ytd-playlist-panel-renderer, #playlist");
    if (!playlist) return false;
    if (playlist.classList.contains("ytc-item-mix")) return true;
    if (playlist.querySelector('a[href*="list=RD"]')) return true;
    const text = playlist.textContent || "";
    if (text.includes("Danh sách kết hợp") || text.includes("YouTube tạo danh sách phát này") || text.includes("Mixes")) {
      return true;
    }
    return false;
  }
  function handleVideoEnded() {
    if (!currentConfig.hideMixes) return;
    if (!window.location.pathname.startsWith("/watch")) return;
    if (!isCurrentPageMix()) return;
    const autonavBtn = document.querySelector(".ytp-autonav-toggle-button");
    if (autonavBtn && autonavBtn.getAttribute("aria-checked") === "false") {
      return;
    }
    const scheduledGen = mixNavGen;
    nativeSetTimeout(() => {
      if (scheduledGen !== mixNavGen || !currentConfig.hideMixes || !window.location.pathname.startsWith("/watch")) {
        return;
      }
      const candidateLinks = document.querySelectorAll(
        "#related ytd-compact-video-renderer:not(.ytc-item-mix) a#thumbnail, ytd-watch-next-secondary-results-renderer ytd-compact-video-renderer:not(.ytc-item-mix) a#thumbnail"
      );
      for (const link of candidateLinks) {
        if (!link || !link.href) continue;
        try {
          const u = new URL(link.href, window.location.origin);
          const list = u.searchParams.get("list");
          if (!isRdMixList(list)) {
            link.click();
            return;
          }
        } catch (e) {
        }
      }
    }, 400);
  }
  function bindVideoEndedEvent() {
    const video = document.querySelector("#movie_player video, video.html5-main-video");
    if (!video || video === boundVideoEl) return;
    if (boundVideoEl) {
      boundVideoEl.removeEventListener("ended", handleVideoEnded);
    }
    boundVideoEl = video;
    boundVideoEl.addEventListener("ended", handleVideoEnded);
  }
  function handleLinkClick(e) {
    if (!currentConfig.hideMixes) return;
    const anchor = e.target.closest && e.target.closest('a[href*="list="]');
    if (!anchor || !anchor.href) return;
    try {
      const u = new URL(anchor.href, window.location.origin);
      const list = u.searchParams.get("list");
      if (isRdMixList(list)) {
        u.searchParams.delete("list");
        u.searchParams.delete("index");
        u.searchParams.delete("start_radio");
        anchor.href = u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "");
        if (anchor.data && anchor.data.navigationEndpoint && anchor.data.navigationEndpoint.watchEndpoint) {
          delete anchor.data.navigationEndpoint.watchEndpoint.playlistId;
          delete anchor.data.navigationEndpoint.watchEndpoint.index;
          delete anchor.data.navigationEndpoint.watchEndpoint.params;
        }
      }
    } catch (err) {
    }
  }
  function handleYtNavigateStart(e) {
    mixNavGen++;
    if (!currentConfig.hideMixes) return;
    if (e && e.detail) {
      if (e.detail.url && e.detail.url.includes("list=RD")) {
        try {
          const u = new URL(e.detail.url, window.location.origin);
          const list = u.searchParams.get("list");
          if (isRdMixList(list)) {
            u.searchParams.delete("list");
            u.searchParams.delete("index");
            u.searchParams.delete("start_radio");
            e.detail.url = u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "");
          }
        } catch (err) {
        }
      }
      if (e.detail.endpoint && e.detail.endpoint.watchEndpoint) {
        const ep = e.detail.endpoint.watchEndpoint;
        if (isRdMixList(ep.playlistId)) {
          delete ep.playlistId;
          delete ep.index;
          delete ep.params;
        }
      }
    }
  }
  function tagWatchMixPanel() {
    if (!currentConfig.hideMixes) return;
    const panel = document.querySelector("ytd-playlist-panel-renderer, #playlist");
    if (!panel) return;
    const listParam = new URLSearchParams(window.location.search).get("list");
    if (isRdMixList(listParam) || panel.querySelector('a[href*="list=RD"]')) {
      panel.classList.add("ytc-item-mix");
    } else {
      const text = panel.textContent || "";
      if (text.includes("Danh sách kết hợp") || text.includes("YouTube tạo danh sách phát này") || text.includes("Mixes")) {
        panel.classList.add("ytc-item-mix");
      }
    }
  }
  function initMixFilter() {
    if (isMixFilterInitialized) return;
    isMixFilterInitialized = true;
    document.addEventListener("click", handleLinkClick, true);
    document.addEventListener("yt-navigate-start", handleYtNavigateStart, true);
    document.addEventListener("yt-navigate-finish", () => {
      cleanMixUrl();
      tagWatchMixPanel();
      bindVideoEndedEvent();
    });
    window.addEventListener("popstate", () => {
      cleanMixUrl();
      tagWatchMixPanel();
      bindVideoEndedEvent();
    });
    cleanMixUrl();
    tagWatchMixPanel();
    bindVideoEndedEvent();
    whenElement("#movie_player video, video.html5-main-video", () => {
      bindVideoEndedEvent();
    });
  }
  var isMixFilterInitialized, boundVideoEl, mixNavGen;
  var init_mixFilter = __esm({
    "src/features/mixFilter.js"() {
      init_config();
      init_utils();
      init_nativeTimers();
      isMixFilterInitialized = false;
      boundVideoEl = null;
      mixNavGen = 0;
    }
  });

  // src/features/qualityManager.js
  var qualityManager_exports = {};
  __export(qualityManager_exports, {
    applyPreferredQuality: () => applyPreferredQuality,
    initQualityManager: () => initQualityManager,
    scheduleApplyQuality: () => scheduleApplyQuality
  });
  function releaseQualityRangeForManualSelection(event) {
    const menuItem = event.target?.closest?.("#movie_player .ytp-settings-menu .ytp-menuitem");
    if (!menuItem || !lockedQualityVideoId) return;
    if (!/\b(?:4320|2880|2160|1440|1080|720|480|360|240|144)p\b|\bAuto\b|Tự động|Automático|Automatique|Automatisch|Авто|Автоматически|自動|自动/i.test(menuItem.textContent || "")) return;
    const player = getPlayer();
    try {
      player?.setPlaybackQualityRange?.("auto", "default");
    } catch (e) {
    }
    lockedQualityVideoId = null;
  }
  function getPlayer() {
    return document.getElementById("movie_player") || document.querySelector(".html5-video-player");
  }
  function getVideoId(player = getPlayer()) {
    try {
      const id = player?.getVideoData?.()?.video_id;
      if (id) return id;
    } catch (e) {
    }
    return extractVideoIdFromUrl(window.location.href) || "";
  }
  function getPreferenceKey(videoId) {
    return `${videoId || "watch"}:${currentConfig.audioOnlyMode ? "audio-only" : currentConfig.preferredQuality || "auto"}`;
  }
  function syncQualityToLocalStorage(target) {
    try {
      const qualityNum = QUALITY_NUMBERS[target];
      if (!qualityNum) return;
      const now = Date.now();
      localStorage.setItem("yt-player-quality", JSON.stringify({
        data: JSON.stringify({ quality: qualityNum, previousQuality: qualityNum }),
        creation: now,
        expiration: now + 2592e6
      }));
    } catch (e) {
    }
  }
  function preseedConfiguredQualityStorage() {
    if (currentConfig.audioOnlyMode) return;
    const level = STORAGE_LEVEL_BY_PREF[currentConfig.preferredQuality || "auto"];
    if (level) syncQualityToLocalStorage(level);
  }
  function recordStartupInitialTime(videoId, video) {
    if (!videoId || !video || startupInitialTimeByVideo.has(videoId)) return;
    if (startupInitialTimeByVideo.size >= 12) {
      const oldest = startupInitialTimeByVideo.keys().next().value;
      if (oldest !== void 0) startupInitialTimeByVideo.delete(oldest);
    }
    const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    startupInitialTimeByVideo.set(videoId, cur);
  }
  function clearStartupDriftGuard() {
    if (activeDriftGuardCleanup) {
      activeDriftGuardCleanup();
      activeDriftGuardCleanup = null;
    }
  }
  function seekVideoToZero(player, video) {
    try {
      if (typeof player?.seekTo === "function") {
        player.seekTo(0, true);
        return;
      }
    } catch (e) {
    }
    try {
      if (video) video.currentTime = 0;
    } catch (e) {
    }
  }
  function attachStartupDriftGuard(player, video, videoId) {
    clearStartupDriftGuard();
    if (!video || !videoId) return;
    const handleLoadedPlayback = () => {
      if (startupDriftRecoveredVideoId === videoId || userSeekedVideoId === videoId || getVideoId(player) !== videoId) {
        clearStartupDriftGuard();
        return;
      }
      if (video.paused) return;
      const cur = video.currentTime;
      if (cur > 1.2 && cur <= 12) {
        startupDriftRecoveredVideoId = videoId;
        clearStartupDriftGuard();
        seekVideoToZero(player, video);
        return;
      }
      if (video.readyState >= 3) {
        clearStartupDriftGuard();
      }
    };
    const expireTimer = nativeSetTimeout(clearStartupDriftGuard, 6e3);
    video.addEventListener("playing", handleLoadedPlayback);
    video.addEventListener("canplay", handleLoadedPlayback);
    activeDriftGuardCleanup = () => {
      nativeClearTimeout(expireTimer);
      video.removeEventListener("playing", handleLoadedPlayback);
      video.removeEventListener("canplay", handleLoadedPlayback);
    };
    if (video.currentTime > 0.35 && video.currentTime <= 12) {
      startupDriftRecoveredVideoId = videoId;
      clearStartupDriftGuard();
      seekVideoToZero(player, video);
    }
  }
  function pickTargetQuality(available, pref) {
    if (!available?.length) return null;
    if (currentConfig.audioOnlyMode) return available.includes("tiny") ? "tiny" : available[available.length - 1];
    if (pref === "max") return available[0];
    const orderByPreference = {
      "1440p": ["hd1440", "hd1080", "hd720", "large", "medium", "small", "tiny"],
      "1080p": ["hd1080", "hd720", "large", "medium", "small", "tiny"],
      "720p": ["hd720", "large", "medium", "small", "tiny"]
    };
    const order = orderByPreference[pref];
    return order ? order.find((level) => available.includes(level)) || available[available.length - 1] : null;
  }
  function hasEnoughStartupBuffer(player, video, attempts) {
    if (!video) return attempts >= 2;
    if (video.readyState >= 1) return true;
    return attempts >= 15;
  }
  function applyTargetOnce(player, target, videoId, preferenceKey, options = {}) {
    const current = typeof player.getPlaybackQuality === "function" ? player.getPlaybackQuality() : null;
    const vid = videoId || getVideoId(player);
    let isActiveLive = false;
    if (target === "auto") {
      if (typeof player.setPlaybackQualityRange === "function") {
        player.setPlaybackQualityRange("auto", "default");
      }
      if (typeof player.setPlaybackQuality === "function") {
        player.setPlaybackQuality("auto");
      }
      try {
        localStorage.removeItem("yt-player-quality");
      } catch (e) {
      }
    } else {
      try {
        const vd = player.getVideoData?.();
        isActiveLive = !!(vd?.isLive && !vd?.isPostLiveDvr);
      } catch (e) {
      }
      const video = player.querySelector?.("video.html5-main-video, video");
      recordStartupInitialTime(vid, video);
      const initialTime = startupInitialTimeByVideo.has(vid) ? startupInitialTimeByVideo.get(vid) : video?.currentTime ?? 0;
      const shouldRecoverStartupDrift = !options.force && !isActiveLive && !currentConfig.audioOnlyMode && current !== target && vid && startupDriftRecoveredVideoId !== vid && userSeekedVideoId !== vid && initialTime <= 1.2 && !hasExplicitVideoTimestamp(window.location.href);
      if (!isActiveLive) {
        try {
          player.setPlaybackQualityRange?.(target, target);
        } catch (e) {
        }
        lockedQualityVideoId = vid;
      }
      if (current !== target && typeof player.setPlaybackQuality === "function") {
        player.setPlaybackQuality(target);
      }
      if (shouldRecoverStartupDrift && video) {
        attachStartupDriftGuard(player, video, vid);
      }
    }
    if (target !== "auto" && !currentConfig.audioOnlyMode) syncQualityToLocalStorage(target);
    lastAppliedQualityKey = preferenceKey || getPreferenceKey(vid);
  }
  function applyPreferredQuality() {
    if (!isWatchOrLivePath(window.location.pathname)) return false;
    const player = getPlayer();
    if (!player || typeof player.getAvailableQualityLevels !== "function") return false;
    try {
      const videoId = getVideoId(player);
      const pref = currentConfig.preferredQuality || "auto";
      if (!currentConfig.audioOnlyMode && pref === "auto") {
        applyTargetOnce(player, "auto", videoId, getPreferenceKey(videoId), { force: true });
        return true;
      }
      const levels = player.getAvailableQualityLevels();
      const available = Array.isArray(levels) ? levels.filter((level) => level && level !== "auto") : [];
      const target = pickTargetQuality(available, pref);
      if (!target) return false;
      applyTargetOnce(player, target, videoId, getPreferenceKey(videoId), { force: true });
      return true;
    } catch (e) {
      return false;
    }
  }
  function scheduleApplyQuality(options = {}) {
    const force = options === true || !!options.force;
    if (force) clearStartupDriftGuard();
    if (applyTimeoutId !== null) {
      nativeClearTimeout(applyTimeoutId);
      applyTimeoutId = null;
    }
    const generation = ++applyGeneration;
    if (!isWatchOrLivePath(window.location.pathname)) return;
    preseedConfiguredQualityStorage();
    const initialPlayer = getPlayer();
    const expectedVideoId = extractVideoIdFromUrl(window.location.href) || getVideoId(initialPlayer);
    const preferenceKey = getPreferenceKey(expectedVideoId);
    if (!force && lastAppliedQualityKey === preferenceKey) return;
    let attempts = 0;
    const maxAttempts = 40;
    const tryApply = () => {
      if (generation !== applyGeneration) return;
      attempts++;
      if (getPreferenceKey(expectedVideoId) !== preferenceKey) return;
      const player = getPlayer();
      const playerVideoId = getVideoId(player);
      if (!player || expectedVideoId && playerVideoId && playerVideoId !== expectedVideoId) {
        scheduleRetry();
        return;
      }
      try {
        const video = player.querySelector("video.html5-main-video, video");
        recordStartupInitialTime(playerVideoId || expectedVideoId, video);
        if (!hasEnoughStartupBuffer(player, video, attempts)) {
          scheduleRetry();
          return;
        }
        const pref = currentConfig.preferredQuality || "auto";
        if (!currentConfig.audioOnlyMode && pref === "auto") {
          applyTargetOnce(player, "auto", playerVideoId || expectedVideoId, preferenceKey, { force });
          applyTimeoutId = null;
          return;
        }
        const levels = typeof player.getAvailableQualityLevels === "function" ? player.getAvailableQualityLevels() : [];
        const available = Array.isArray(levels) ? levels.filter((level) => level && level !== "auto") : [];
        const target = pickTargetQuality(available, pref);
        if (!target) {
          scheduleRetry();
          return;
        }
        applyTargetOnce(player, target, playerVideoId || expectedVideoId, preferenceKey, { force });
        applyTimeoutId = null;
      } catch (e) {
        scheduleRetry();
      }
    };
    function scheduleRetry() {
      if (attempts < maxAttempts && generation === applyGeneration) {
        applyTimeoutId = nativeSetTimeout(tryApply, 120);
      } else {
        applyTimeoutId = null;
      }
    }
    applyTimeoutId = nativeSetTimeout(tryApply, 60);
  }
  function initQualityManager() {
    if (isQualityManagerInitialized) return;
    isQualityManagerInitialized = true;
    preseedConfiguredQualityStorage();
    document.addEventListener("click", releaseQualityRangeForManualSelection, true);
    document.addEventListener("pointerdown", (event) => {
      if (event.target?.closest?.("#movie_player .ytp-progress-bar, #movie_player .ytp-scrubber-container")) {
        const vid = getVideoId();
        if (vid) userSeekedVideoId = vid;
        clearStartupDriftGuard();
      }
    }, true);
    document.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || event.target?.isContentEditable) return;
      if (["ArrowLeft", "ArrowRight", "Home", "End", "j", "l", "J", "L"].includes(event.key) || event.key >= "0" && event.key <= "9") {
        const vid = getVideoId();
        if (vid) userSeekedVideoId = vid;
        clearStartupDriftGuard();
      }
    }, true);
    window.addEventListener("yt-navigate-start", () => {
      applyGeneration++;
      clearStartupDriftGuard();
      if (applyTimeoutId !== null) nativeClearTimeout(applyTimeoutId);
      lockedQualityVideoId = null;
      applyTimeoutId = null;
      lastAppliedQualityKey = null;
      userSeekedVideoId = null;
      startupDriftRecoveredVideoId = null;
      preseedConfiguredQualityStorage();
    });
    window.addEventListener("yt-navigate-finish", () => scheduleApplyQuality());
    window.addEventListener("yt-page-data-updated", () => scheduleApplyQuality());
    document.addEventListener("loadedmetadata", (event) => {
      const video = event.target;
      if (video?.tagName === "VIDEO" && video.closest?.("#movie_player:not(#inline-preview-player)")) {
        const vid = getVideoId();
        recordStartupInitialTime(vid, video);
        scheduleApplyQuality();
      }
    }, true);
    if (isWatchOrLivePath(window.location.pathname)) scheduleApplyQuality();
  }
  var applyTimeoutId, applyGeneration, lastAppliedQualityKey, isQualityManagerInitialized, lockedQualityVideoId, userSeekedVideoId, startupDriftRecoveredVideoId, activeDriftGuardCleanup, startupInitialTimeByVideo, QUALITY_NUMBERS, STORAGE_LEVEL_BY_PREF;
  var init_qualityManager = __esm({
    "src/features/qualityManager.js"() {
      init_config();
      init_nativeTimers();
      init_utils();
      applyTimeoutId = null;
      applyGeneration = 0;
      lastAppliedQualityKey = null;
      isQualityManagerInitialized = false;
      lockedQualityVideoId = null;
      userSeekedVideoId = null;
      startupDriftRecoveredVideoId = null;
      activeDriftGuardCleanup = null;
      startupInitialTimeByVideo = /* @__PURE__ */ new Map();
      QUALITY_NUMBERS = {
        highres: 4320,
        hd2880: 2880,
        hd2160: 2160,
        hd1440: 1440,
        hd1080: 1080,
        hd720: 720,
        large: 480,
        medium: 360,
        small: 240,
        tiny: 144
      };
      STORAGE_LEVEL_BY_PREF = {
        max: "highres",
        "1440p": "hd1440",
        "1080p": "hd1080",
        "720p": "hd720"
      };
    }
  });

  // src/player/ambientLight.js
  var ambientLight_exports = {};
  __export(ambientLight_exports, {
    applyAmbientLightingState: () => applyAmbientLightingState,
    initAmbientLight: () => initAmbientLight
  });
  function isFullscreenActive() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.querySelector("#movie_player.ytp-fullscreen, ytd-watch-flexy[fullscreen]"));
  }
  function isAmbientEnabled() {
    return !!currentConfig.ambientLighting && !currentConfig.audioOnlyMode && !isShortsPage();
  }
  function isShortsPage() {
    return location.pathname.startsWith("/shorts");
  }
  function findActivePlayer() {
    return document.querySelector("#movie_player:not(#inline-preview-player)") || document.getElementById("movie_player") || document.querySelector(".html5-video-player");
  }
  function syncResizeObserver(activePlayer2) {
    if (!window.ResizeObserver || !activePlayer2) return;
    if (!ambientResizeObserver) {
      ambientResizeObserver = new ResizeObserver(() => {
        rectsDirty = true;
      });
    }
    if (observedResizeTarget !== activePlayer2) {
      ambientResizeObserver.disconnect();
      ambientResizeObserver.observe(activePlayer2);
      if (ambientWrapper) ambientResizeObserver.observe(ambientWrapper);
      observedResizeTarget = activePlayer2;
    }
  }
  function updateCachedRects(force = false) {
    if (!force && !rectsDirty && cachedPlayerRect && cachedWrapperRect && cachedVideoRect) return;
    const activePlayer2 = findActivePlayer();
    if (!activePlayer2 || !ambientWrapper) return;
    cachedPlayerRect = activePlayer2.getBoundingClientRect();
    cachedWrapperRect = ambientWrapper.getBoundingClientRect();
    const video = findActiveVideo();
    if (video) {
      cachedVideoRect = video.getBoundingClientRect();
      const videoStyle = window.getComputedStyle(video);
      cachedObjectFit = videoStyle.objectFit || "contain";
      cachedObjectPosition = videoStyle.objectPosition || "50% 50%";
    }
    cachedMediaRect = null;
    rectsDirty = false;
    syncResizeObserver(activePlayer2);
  }
  function getObjectPositionOffset(availableSpace, position) {
    const value = String(position || "50%").trim().toLowerCase();
    if (value === "left" || value === "top") return 0;
    if (value === "right" || value === "bottom") return availableSpace;
    if (value === "center") return availableSpace / 2;
    if (value.endsWith("%")) {
      const percent = Number.parseFloat(value);
      return Number.isFinite(percent) ? availableSpace * percent / 100 : availableSpace / 2;
    }
    if (value.endsWith("px")) {
      const pixels = Number.parseFloat(value);
      return Number.isFinite(pixels) ? pixels : availableSpace / 2;
    }
    return availableSpace / 2;
  }
  function findActiveVideo() {
    const activePlayer2 = findActivePlayer();
    if (activePlayer2) {
      const v = activePlayer2.querySelector("video.html5-main-video") || activePlayer2.querySelector("video");
      if (v && (!v.closest || !v.closest("#inline-preview-player, #preview, ytd-video-preview"))) return v;
    }
    return null;
  }
  function ensureAmbientCanvas() {
    if (!isAmbientEnabled()) {
      if (ambientWrapper) {
        ambientWrapper.style.display = "none";
        ambientWrapper.classList.remove("ytc-ambient-active");
      }
      return false;
    }
    const watchFlexy = document.querySelector("ytd-watch-flexy");
    const activePlayer2 = findActivePlayer();
    if (!watchFlexy && !activePlayer2) return false;
    const targetParent = watchFlexy || (activePlayer2 ? activePlayer2.parentElement : null);
    if (!targetParent) return false;
    if (!ambientWrapper || !ambientWrapper.isConnected || ambientWrapper.parentElement !== targetParent) {
      const existing = document.getElementById("ytc-ambient-wrapper");
      if (existing && existing !== ambientWrapper) {
        existing.remove();
      }
      if (!ambientWrapper) {
        ambientWrapper = document.createElement("div");
        ambientWrapper.id = "ytc-ambient-wrapper";
        ambientWrapper.setAttribute("aria-hidden", "true");
        ambientSpreadCanvas = document.createElement("canvas");
        ambientSpreadCanvas.id = "ytc-ambient-spread-canvas";
        ambientSpreadCanvas.width = CANVAS_WIDTH2;
        ambientSpreadCanvas.height = CANVAS_HEIGHT2;
        ambientWrapper.appendChild(ambientSpreadCanvas);
      }
      ambientWrapper.style.display = "";
      if (watchFlexy) {
        watchFlexy.insertBefore(ambientWrapper, watchFlexy.firstChild);
      } else {
        targetParent.insertBefore(ambientWrapper, targetParent.firstChild);
      }
      ambientSpreadCtx = ambientSpreadCanvas.getContext("2d", {
        alpha: true,
        willReadFrequently: false
      });
      if (ambientSpreadCtx) {
        ambientSpreadCtx.imageSmoothingEnabled = true;
        ambientSpreadCtx.imageSmoothingQuality = "medium";
        ambientFadeGrad = ambientSpreadCtx.createLinearGradient(0, Math.round(CANVAS_HEIGHT2 * 0.56), 0, CANVAS_HEIGHT2);
        ambientFadeGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
        ambientFadeGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.45)");
        ambientFadeGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      }
      if (!ambientSampleCanvas) {
        ambientSampleCanvas = document.createElement("canvas");
        ambientSampleCanvas.width = SAMPLE_WIDTH;
        ambientSampleCanvas.height = SAMPLE_HEIGHT;
        ambientSampleCtx = ambientSampleCanvas.getContext("2d", {
          alpha: true,
          willReadFrequently: false
        });
        if (ambientSampleCtx) {
          ambientSampleCtx.imageSmoothingEnabled = true;
          ambientSampleCtx.imageSmoothingQuality = "low";
        }
      }
      if (!ambientEdgeCanvas) {
        ambientEdgeCanvas = document.createElement("canvas");
        ambientEdgeCanvas.width = SAMPLE_WIDTH;
        ambientEdgeCanvas.height = SAMPLE_HEIGHT;
        ambientEdgeCtx = ambientEdgeCanvas.getContext("2d", {
          alpha: false,
          willReadFrequently: false
        });
        if (ambientEdgeCtx) {
          ambientEdgeCtx.imageSmoothingEnabled = true;
          ambientEdgeCtx.imageSmoothingQuality = "low";
        }
      }
    }
    return !!(ambientSpreadCtx && ambientSampleCtx && ambientEdgeCtx);
  }
  function getRenderedMediaRect(vW, vH, videoRect, boxW, boxH) {
    let sourceX = 0, sourceY = 0, sourceW = vW, sourceH = vH;
    let displayW = boxW, displayH = boxH;
    const fit = cachedObjectFit;
    if (fit === "contain" || fit === "scale-down") {
      let scale = Math.min(boxW / vW, boxH / vH);
      if (fit === "scale-down") scale = Math.min(1, scale);
      displayW = Math.min(boxW, vW * scale);
      displayH = Math.min(boxH, vH * scale);
      const positions = cachedObjectPosition.trim().split(/\s+/);
      const offsetX = getObjectPositionOffset(boxW - displayW, positions[0]);
      const offsetY = getObjectPositionOffset(boxH - displayH, positions[1] || "50%");
      return {
        sourceX,
        sourceY,
        sourceW,
        sourceH,
        mediaRect: {
          left: videoRect.left + offsetX,
          top: videoRect.top + offsetY,
          width: displayW,
          height: displayH
        }
      };
    }
    if (fit === "cover") {
      const coverScale = Math.max(boxW / vW, boxH / vH);
      const renderedW = vW * coverScale;
      const renderedH = vH * coverScale;
      const positions = cachedObjectPosition.trim().split(/\s+/);
      const offsetX = getObjectPositionOffset(boxW - renderedW, positions[0]);
      const offsetY = getObjectPositionOffset(boxH - renderedH, positions[1] || "50%");
      sourceX = Math.max(0, Math.min(vW, -offsetX / coverScale));
      sourceY = Math.max(0, Math.min(vH, -offsetY / coverScale));
      sourceW = Math.max(1, Math.min(vW - sourceX, boxW / coverScale));
      sourceH = Math.max(1, Math.min(vH - sourceY, boxH / coverScale));
    }
    return { sourceX, sourceY, sourceW, sourceH, mediaRect: videoRect };
  }
  function drawFrame2(video) {
    if (!isAmbientEnabled()) {
      stopLoop();
      return;
    }
    if (!video) return;
    if (!ensureAmbientCanvas()) return;
    if (!ambientSpreadCtx) return;
    const activePlayer2 = findActivePlayer();
    if (!activePlayer2 || activePlayer2.classList.contains("ytp-scrubbing")) return;
    try {
      const vW = video.videoWidth;
      const vH = video.videoHeight;
      if (!vW || !vH || vW < 10 || vH < 10) return;
      const dimensions = `${vW}x${vH}`;
      if (dimensions !== lastVideoDimensions) {
        cachedPlayerRect = null;
        cachedVideoRect = null;
        cachedMediaRect = null;
        rectsDirty = true;
        lastVideoDimensions = dimensions;
      }
      if (rectsDirty || !cachedPlayerRect || !cachedWrapperRect || !cachedVideoRect) {
        updateCachedRects(true);
      }
      const playerRect = cachedPlayerRect;
      const wrapperRect = cachedWrapperRect;
      const videoRect = cachedVideoRect;
      if (!playerRect || !wrapperRect || !videoRect) return;
      const pW = playerRect.width;
      const pH = playerRect.height;
      if (pW < 10 || pH < 10) return;
      const wrapW = wrapperRect.width || window.innerWidth || 1920;
      const wrapH = wrapperRect.height || 1150;
      const boxW = videoRect.width || pW;
      const boxH = videoRect.height || pH;
      if (boxW < 10 || boxH < 10) return;
      if (!cachedMediaRect) {
        cachedMediaRect = getRenderedMediaRect(vW, vH, videoRect, boxW, boxH);
      }
      const { sourceX, sourceY, sourceW, sourceH, mediaRect } = cachedMediaRect;
      const scaleX = SAMPLE_WIDTH / wrapW;
      const scaleY = SAMPLE_HEIGHT / wrapH;
      const cvX = Math.round((mediaRect.left - wrapperRect.left) * scaleX);
      const cvY = Math.round((mediaRect.top - wrapperRect.top) * scaleY);
      const cvW = Math.round(mediaRect.width * scaleX);
      const cvH = Math.round(mediaRect.height * scaleY);
      const sX = Math.round(sourceX);
      const sY = Math.round(sourceY);
      const sW = Math.max(1, Math.round(sourceW));
      const sH = Math.max(1, Math.round(sourceH));
      ambientEdgeCtx.drawImage(video, sX, sY, sW, sH, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
      const edgeW = Math.max(1, Math.round(SAMPLE_WIDTH * 0.05));
      const edgeH = Math.max(1, Math.round(SAMPLE_HEIGHT * 0.05));
      const bleedX = Math.round(cvW * 0.04);
      const bleedY = Math.round(cvH * 0.04);
      ambientSampleCtx.clearRect(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
      ambientSampleCtx.globalAlpha = 0.88;
      ambientSampleCtx.drawImage(
        ambientEdgeCanvas,
        0,
        0,
        SAMPLE_WIDTH,
        SAMPLE_HEIGHT,
        Math.max(0, cvX - bleedX),
        Math.max(0, cvY - bleedY),
        cvW + bleedX * 2,
        cvH + bleedY * 2
      );
      ambientSampleCtx.globalAlpha = 1;
      const rightW = Math.max(0, SAMPLE_WIDTH - (cvX + cvW));
      const bottomY = cvY + cvH;
      const bottomH = Math.max(0, SAMPLE_HEIGHT - bottomY);
      if (rightW > 0 && cvH > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, SAMPLE_WIDTH - edgeW, 0, edgeW, SAMPLE_HEIGHT, cvX + cvW - 1, cvY, rightW + 1, cvH);
      }
      if (cvX > 0 && cvH > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, 0, 0, edgeW, SAMPLE_HEIGHT, 0, cvY, cvX + 1, cvH);
      }
      if (cvY > 0 && cvW > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, 0, 0, SAMPLE_WIDTH, edgeH, cvX, 0, cvW, cvY + 1);
      }
      if (bottomH > 0 && cvW > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, 0, SAMPLE_HEIGHT - edgeH, SAMPLE_WIDTH, edgeH, cvX, bottomY - 1, cvW, bottomH + 1);
      }
      if (cvX > 0 && cvY > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, 0, 0, edgeW, edgeH, 0, 0, cvX + 1, cvY + 1);
      }
      if (rightW > 0 && cvY > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, SAMPLE_WIDTH - edgeW, 0, edgeW, edgeH, cvX + cvW - 1, 0, rightW + 1, cvY + 1);
      }
      if (cvX > 0 && bottomH > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, 0, SAMPLE_HEIGHT - edgeH, edgeW, edgeH, 0, bottomY - 1, cvX + 1, bottomH + 1);
      }
      if (rightW > 0 && bottomH > 0) {
        ambientSampleCtx.drawImage(ambientEdgeCanvas, SAMPLE_WIDTH - edgeW, SAMPLE_HEIGHT - edgeH, edgeW, edgeH, cvX + cvW - 1, bottomY - 1, rightW + 1, bottomH + 1);
      }
      const isDark = document.documentElement.hasAttribute("dark");
      ambientSpreadCtx.globalCompositeOperation = "source-over";
      ambientSpreadCtx.clearRect(0, 0, CANVAS_WIDTH2, CANVAS_HEIGHT2);
      if ("filter" in ambientSpreadCtx) {
        ambientSpreadCtx.filter = isDark ? "none" : "saturate(165%) contrast(108%) brightness(98%)";
      }
      ambientSpreadCtx.drawImage(ambientSampleCanvas, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT, 0, 0, CANVAS_WIDTH2, CANVAS_HEIGHT2);
      if ("filter" in ambientSpreadCtx) {
        ambientSpreadCtx.filter = "none";
      }
      if (ambientFadeGrad) {
        ambientSpreadCtx.globalCompositeOperation = "destination-in";
        ambientSpreadCtx.fillStyle = ambientFadeGrad;
        ambientSpreadCtx.fillRect(0, 0, CANVAS_WIDTH2, CANVAS_HEIGHT2);
        ambientSpreadCtx.globalCompositeOperation = "source-over";
      }
      if (isAmbientEnabled()) {
        if (!hasDrawnFirstFrame) {
          hasDrawnFirstFrame = true;
          if (ambientWrapper) ambientWrapper.classList.add("ytc-ambient-active");
          document.documentElement.classList.add("ytc-ambient-lighting");
          document.documentElement.classList.add("ytc-ambient-ready");
        }
      }
    } catch (e) {
    }
  }
  function detachCurrentVideo() {
    if (!currentVideo) return;
    VIDEO_ACTIVITY_EVENTS.forEach((evt) => currentVideo.removeEventListener(evt, handleVideoActivity));
    currentVideo = null;
  }
  function scheduleNextTick() {
    if (!isRunning || loopTimeoutId !== null) return;
    loopTimeoutId = nativeSetTimeout(() => {
      loopTimeoutId = null;
      if (!isRunning || document.hidden || isFullscreenActive() || !isAmbientEnabled()) {
        stopLoop();
        return;
      }
      animFrameId = requestAnimationFrame(renderLoop);
    }, TARGET_INTERVAL);
  }
  function renderLoop() {
    animFrameId = null;
    if (!isRunning || document.hidden || isFullscreenActive() || !isAmbientEnabled()) {
      stopLoop();
      return;
    }
    const video = currentVideo || findActiveVideo();
    if (!video) {
      scheduleNextTick();
      return;
    }
    if (video !== currentVideo) {
      attachVideo(video);
    }
    if (video.seeking || document.getElementById("movie_player")?.classList.contains("ytp-scrubbing")) {
      scheduleNextTick();
      return;
    }
    if (video.paused || video.ended) {
      if (!isPausedAndDrawn && video.readyState >= 2 && video.videoWidth > 0) {
        drawFrame2(video);
        isPausedAndDrawn = true;
      }
      stopLoop();
      return;
    }
    isPausedAndDrawn = false;
    if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
      drawFrame2(video);
    }
    scheduleNextTick();
  }
  function startLoop() {
    if (!isAmbientEnabled() || document.hidden || isFullscreenActive()) {
      stopLoop();
      return;
    }
    if (isRunning) return;
    isRunning = true;
    animFrameId = requestAnimationFrame(renderLoop);
  }
  function stopLoop() {
    isRunning = false;
    if (loopTimeoutId !== null) {
      nativeClearTimeout(loopTimeoutId);
      loopTimeoutId = null;
    }
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }
  function handleVideoActivity() {
    if (!isAmbientEnabled()) {
      stopLoop();
      return;
    }
    isPausedAndDrawn = false;
    if (!isRunning) {
      startLoop();
    }
  }
  function attachVideo(video) {
    if (!isAmbientEnabled()) {
      detachCurrentVideo();
      return;
    }
    if (!video || video === currentVideo) return;
    if (video.closest && video.closest("#inline-preview-player, #preview, ytd-video-preview")) return;
    detachCurrentVideo();
    currentVideo = video;
    VIDEO_ACTIVITY_EVENTS.forEach((evt) => currentVideo.addEventListener(evt, handleVideoActivity, { passive: true }));
    startLoop();
  }
  function handleVisibilityChange() {
    if (document.hidden) {
      stopLoop();
    } else {
      if (!isAmbientEnabled()) {
        stopLoop();
        return;
      }
      isPausedAndDrawn = false;
      startLoop();
    }
  }
  function handleScroll() {
    if (!isAmbientEnabled()) {
      if (lastMastheadScrolled) {
        lastMastheadScrolled = false;
        document.documentElement.classList.remove("ytc-masthead-scrolled");
      }
      return;
    }
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const isScrolled = scrollY > 60;
    if (isScrolled !== lastMastheadScrolled) {
      lastMastheadScrolled = isScrolled;
      document.documentElement.classList.toggle("ytc-masthead-scrolled", isScrolled);
    }
  }
  function syncScrollListener(enabled) {
    if (enabled && !scrollListenerBound) {
      scrollListenerBound = true;
      window.addEventListener("scroll", handleScroll, { passive: true });
    } else if (!enabled && scrollListenerBound) {
      scrollListenerBound = false;
      window.removeEventListener("scroll", handleScroll);
    }
  }
  function handleNavigation() {
    ambientNavGen++;
    if (!isAmbientEnabled()) {
      applyAmbientLightingState();
      return;
    }
    const isWatchPage = location.pathname.startsWith("/watch") || location.pathname.startsWith("/live") || document.querySelector("ytd-watch-flexy") !== null;
    if (!isWatchPage) {
      stopLoop();
      hasDrawnFirstFrame = false;
      document.documentElement.classList.remove("ytc-ambient-ready");
      if (ambientWrapper) {
        ambientWrapper.classList.remove("ytc-ambient-active", "ytc-ambient-shorts");
      }
      detachCurrentVideo();
      return;
    }
    isPausedAndDrawn = false;
    cachedPlayerRect = null;
    cachedWrapperRect = null;
    cachedVideoRect = null;
    cachedMediaRect = null;
    rectsDirty = true;
    const myGen = ambientNavGen;
    nativeSetTimeout(() => {
      if (myGen !== ambientNavGen || !isAmbientEnabled()) return;
      ensureAmbientCanvas();
      updateCachedRects(true);
      const v = findActiveVideo();
      if (v) attachVideo(v);
      startLoop();
    }, 200);
    nativeSetTimeout(() => {
      if (myGen !== ambientNavGen || !isAmbientEnabled()) return;
      updateCachedRects(true);
      const v = findActiveVideo();
      if (v && isRunning) drawFrame2(v);
    }, 700);
  }
  function syncAmbientObserver(enabled) {
    if (!enabled) {
      if (ambientObserver) {
        ambientObserver.disconnect();
        ambientObserver = null;
      }
      return;
    }
    if (ambientObserver) return;
    ambientObserver = new MutationObserver((mutations) => {
      if (!isAmbientEnabled() || isFullscreenActive()) return;
      if (currentVideo && currentVideo.isConnected) return;
      let hasAdded = false;
      for (const mutation of mutations) {
        if (mutation.addedNodes.length) {
          hasAdded = true;
          break;
        }
      }
      if (!hasAdded) return;
      const video = findActiveVideo();
      if (video && video !== currentVideo) {
        attachVideo(video);
      }
    });
    const target = document.getElementById("page-manager") || document.querySelector("ytd-app") || document.documentElement;
    if (target) {
      ambientObserver.observe(target, { childList: true, subtree: true });
    }
  }
  function applyAmbientLightingState() {
    if (!isAmbientEnabled()) {
      stopLoop();
      syncAmbientObserver(false);
      syncScrollListener(false);
      if (ambientResizeObserver) {
        ambientResizeObserver.disconnect();
        observedResizeTarget = null;
      }
      hasDrawnFirstFrame = false;
      isPausedAndDrawn = false;
      lastMastheadScrolled = null;
      cachedPlayerRect = null;
      cachedWrapperRect = null;
      cachedVideoRect = null;
      cachedMediaRect = null;
      rectsDirty = true;
      document.documentElement.classList.remove("ytc-ambient-lighting");
      document.documentElement.classList.remove("ytc-ambient-ready");
      document.documentElement.classList.remove("ytc-masthead-scrolled");
      if (document.body) {
        document.body.classList.remove("ytc-ambient-lighting");
      }
      if (ambientWrapper) {
        ambientWrapper.classList.remove("ytc-ambient-active", "ytc-ambient-shorts");
        ambientWrapper.style.display = "none";
      }
      const existing = document.getElementById("ytc-ambient-wrapper");
      if (existing) {
        existing.classList.remove("ytc-ambient-active", "ytc-ambient-shorts");
        existing.style.display = "none";
      }
      if (ambientSpreadCtx) {
        ambientSpreadCtx.clearRect(0, 0, CANVAS_WIDTH2, CANVAS_HEIGHT2);
      }
      document.querySelectorAll("ytd-reel-video-renderer.ytc-ambient-shorts-host").forEach((el) => {
        el.classList.remove("ytc-ambient-shorts-host");
      });
      detachCurrentVideo();
      return;
    }
    document.documentElement.classList.add("ytc-ambient-lighting");
    if (document.body) {
      document.body.classList.add("ytc-ambient-lighting");
    }
    if (ambientWrapper) {
      ambientWrapper.style.display = "";
    }
    ensureAmbientCanvas();
    syncAmbientObserver(true);
    syncScrollListener(true);
    const video = findActiveVideo();
    if (video) {
      attachVideo(video);
    }
    startLoop();
  }
  function initAmbientLight() {
    if (ambientInitialized) return;
    ambientInitialized = true;
    const handleFullscreenChange = () => {
      if (!isAmbientEnabled()) return;
      if (isFullscreenActive()) {
        stopLoop();
        return;
      }
      cachedPlayerRect = null;
      cachedWrapperRect = null;
      cachedVideoRect = null;
      cachedMediaRect = null;
      rectsDirty = true;
      isPausedAndDrawn = false;
      updateCachedRects(true);
      startLoop();
      const v = findActiveVideo();
      if (v && isRunning && !v.seeking) drawFrame2(v);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("resize", () => {
      if (!isAmbientEnabled() || isFullscreenActive()) return;
      rectsDirty = true;
      updateCachedRects(true);
      const v = findActiveVideo();
      if (v && isRunning && !v.seeking) drawFrame2(v);
    }, { passive: true });
    document.addEventListener("fullscreenchange", handleFullscreenChange, { passive: true });
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange, { passive: true });
    window.addEventListener("yt-navigate-finish", handleNavigation);
    window.addEventListener("yt-page-data-updated", handleNavigation);
    window.addEventListener("popstate", handleNavigation);
    applyAmbientLightingState();
  }
  var ambientWrapper, ambientSpreadCanvas, ambientSpreadCtx, ambientSampleCanvas, ambientSampleCtx, ambientEdgeCanvas, ambientEdgeCtx, ambientFadeGrad, animFrameId, loopTimeoutId, isRunning, currentVideo, hasDrawnFirstFrame, isPausedAndDrawn, lastMastheadScrolled, scrollListenerBound, ambientResizeObserver, observedResizeTarget, rectsDirty, ambientNavGen, CANVAS_WIDTH2, CANVAS_HEIGHT2, SAMPLE_WIDTH, SAMPLE_HEIGHT, TARGET_INTERVAL, cachedPlayerRect, cachedWrapperRect, cachedVideoRect, cachedMediaRect, cachedObjectFit, cachedObjectPosition, lastVideoDimensions, VIDEO_ACTIVITY_EVENTS, ambientObserver, ambientInitialized;
  var init_ambientLight = __esm({
    "src/player/ambientLight.js"() {
      init_config();
      init_nativeTimers();
      ambientWrapper = null;
      ambientSpreadCanvas = null;
      ambientSpreadCtx = null;
      ambientSampleCanvas = null;
      ambientSampleCtx = null;
      ambientEdgeCanvas = null;
      ambientEdgeCtx = null;
      ambientFadeGrad = null;
      animFrameId = null;
      loopTimeoutId = null;
      isRunning = false;
      currentVideo = null;
      hasDrawnFirstFrame = false;
      isPausedAndDrawn = false;
      lastMastheadScrolled = null;
      scrollListenerBound = false;
      ambientResizeObserver = null;
      observedResizeTarget = null;
      rectsDirty = true;
      ambientNavGen = 0;
      CANVAS_WIDTH2 = 128;
      CANVAS_HEIGHT2 = 160;
      SAMPLE_WIDTH = 40;
      SAMPLE_HEIGHT = 50;
      TARGET_INTERVAL = 100;
      cachedPlayerRect = null;
      cachedWrapperRect = null;
      cachedVideoRect = null;
      cachedMediaRect = null;
      cachedObjectFit = "contain";
      cachedObjectPosition = "50% 50%";
      lastVideoDimensions = "";
      VIDEO_ACTIVITY_EVENTS = ["play", "playing", "canplay", "loadeddata", "seeked", "ratechange"];
      ambientObserver = null;
      ambientInitialized = false;
    }
  });

  // src/chat/chatState.js
  function setChatOverlayInitialized(v) {
    chatOverlayInitialized = v;
  }
  function isDuplicateMessage(id, author, text) {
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
  function setNativeChatHiddenState(hidden) {
    const next = !!hidden;
    if (isNativeChatHiddenByScript === next) return;
    isNativeChatHiddenByScript = next;
    const root = document.documentElement;
    const body = document.body;
    if (next) {
      root.setAttribute("data-ytc-chat-hidden", "true");
      if (body) body.setAttribute("data-ytc-chat-hidden", "true");
    } else {
      root.removeAttribute("data-ytc-chat-hidden");
      if (body) body.removeAttribute("data-ytc-chat-hidden");
    }
    syncPlayerFullscreenSize();
  }
  function syncPlayerFullscreenSize() {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    if (isSyncingPlayerSize) return;
    isSyncingPlayerSize = true;
    try {
      const player = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (!player) return;
      const video = player.querySelector("video.html5-main-video") || player.querySelector("video");
      if (video && video.dataset.ytcOverridden) {
        delete video.dataset.ytcOverridden;
        video.style.width = "";
        video.style.height = "";
        video.style.left = "";
        video.style.top = "";
      }
      if (typeof player.setInternalSize === "function") {
        try {
          player.setInternalSize();
        } catch (e) {
        }
      }
    } catch (e) {
    } finally {
      isSyncingPlayerSize = false;
    }
  }
  function removeChatOverlayContainers() {
    const dContainer = document.getElementById("ytc-danmaku-container") || danmakuContainer;
    if (dContainer) dContainer.remove();
    danmakuContainer = null;
    const sBox = document.getElementById("ytc-streamer-box") || streamerBox;
    if (sBox) sBox.remove();
    streamerBox = null;
    streamerMessages = null;
  }
  function ensureChatOverlayContainers() {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    const mode = currentConfig.chatOverlay || "off";
    if (mode === "off") {
      removeChatOverlayContainers();
      return;
    }
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (!player) return;
    if (mode === "danmaku") {
      const sBox = document.getElementById("ytc-streamer-box") || streamerBox;
      if (sBox) sBox.remove();
      streamerBox = null;
      streamerMessages = null;
      let dContainer = document.getElementById("ytc-danmaku-container");
      if (!dContainer) {
        dContainer = document.createElement("div");
        dContainer.id = "ytc-danmaku-container";
        player.appendChild(dContainer);
      } else if (dContainer.parentElement !== player) {
        player.appendChild(dContainer);
      }
      danmakuContainer = dContainer;
      return;
    }
    if (mode === "streamer") {
      const dContainer = document.getElementById("ytc-danmaku-container") || danmakuContainer;
      if (dContainer) dContainer.remove();
      danmakuContainer = null;
      let sBox = document.getElementById("ytc-streamer-box");
      if (!sBox) {
        sBox = document.createElement("div");
        sBox.id = "ytc-streamer-box";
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
        const closeBtn = sBox.querySelector(".ytc-box-close");
        if (closeBtn) {
          closeBtn.onclick = (e) => {
            e.stopPropagation();
            sBox.style.display = "none";
            window.dispatchEvent(new CustomEvent("ytc-close-streamer-box"));
          };
        }
      } else if (sBox.parentElement !== player) {
        player.appendChild(sBox);
      }
      streamerBox = sBox;
      streamerMessages = sBox.querySelector(".ytc-box-messages");
    }
  }
  var CHATBOX_POS_KEY, chatOverlayInitialized, danmakuContainer, streamerBox, streamerMessages, seenMessageIds, isNativeChatHiddenByScript, isSyncingPlayerSize;
  var init_chatState = __esm({
    "src/chat/chatState.js"() {
      init_config();
      init_utils();
      init_nativeTimers();
      CHATBOX_POS_KEY = "ytc_chatbox_pos";
      chatOverlayInitialized = false;
      danmakuContainer = null;
      streamerBox = null;
      streamerMessages = null;
      seenMessageIds = /* @__PURE__ */ new Set();
      isNativeChatHiddenByScript = false;
      isSyncingPlayerSize = false;
    }
  });

  // src/chat/streamerBox.js
  function disconnectChatBoxObservers() {
    if (chatBoxResizeObserver) {
      chatBoxResizeObserver.disconnect();
    }
    chatBoxObservedPlayer = null;
    activeChatBox = null;
    activeChatPlayer = null;
  }
  function bindGlobalChatBoxListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;
    window.addEventListener("resize", () => {
      if ((currentConfig.chatOverlay || "off") !== "streamer") return;
      if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
      const p = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (activeChatBox && activeChatBox.isConnected && p) applyChatBoxPos(activeChatBox, p);
      syncPlayerFullscreenSize();
    });
    document.addEventListener("fullscreenchange", () => {
      if ((currentConfig.chatOverlay || "off") !== "streamer") return;
      if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
      const p = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (activeChatBox && activeChatBox.isConnected && p) {
        applyChatBoxPos(activeChatBox, p);
      }
    });
  }
  function getSavedChatBoxPos() {
    try {
      const stored = localStorage.getItem(CHATBOX_POS_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
    }
    return null;
  }
  function saveChatBoxPos(data) {
    try {
      const existing = getSavedChatBoxPos() || {};
      localStorage.setItem(CHATBOX_POS_KEY, JSON.stringify({ ...existing, ...data }));
    } catch (e) {
    }
  }
  function centerChatBox(box, player) {
    if (!box) return;
    const p = player || document.querySelector("#movie_player:not(#inline-preview-player)");
    const pWidth = p ? p.offsetWidth || p.clientWidth : window.innerWidth;
    const pHeight = p ? p.offsetHeight || p.clientHeight : window.innerHeight;
    const boxW = Math.min(340, Math.max(260, Math.round(pWidth * 0.32)));
    const boxH = Math.min(300, Math.max(160, Math.round(pHeight * 0.4)));
    box.style.left = "50%";
    box.style.top = "50%";
    box.style.right = "auto";
    box.style.bottom = "auto";
    box.style.transform = "translate(-50%, -50%)";
    box.style.width = `${boxW}px`;
    box.style.height = `${boxH}px`;
    saveChatBoxPos({
      isCentered: true,
      anchorX: "left",
      anchorY: "bottom",
      offsetX: 10,
      offsetY: 40,
      width: box.style.width,
      height: box.style.height
    });
  }
  function applyChatBoxPos(box, player) {
    if (!box) return;
    const p = player || document.querySelector("#movie_player:not(#inline-preview-player)");
    if (!p) return;
    const pos = getSavedChatBoxPos();
    if (!pos) {
      centerChatBox(box, p);
      return;
    }
    if (pos.isCentered) {
      box.style.left = "50%";
      box.style.top = "50%";
      box.style.right = "auto";
      box.style.bottom = "auto";
      box.style.transform = "translate(-50%, -50%)";
      if (pos.width) box.style.width = pos.width;
      if (pos.height) box.style.height = pos.height;
      return;
    }
    box.style.transform = "none";
    if (pos.width) box.style.width = pos.width;
    if (pos.height) box.style.height = pos.height;
    const pW = p.offsetWidth || p.clientWidth || window.innerWidth;
    const pH = p.offsetHeight || p.clientHeight || window.innerHeight;
    const bW = box.offsetWidth || 300;
    const bH = box.offsetHeight || 200;
    if (pos.anchorX === "right") {
      const rightVal = Math.min(pos.offsetX || 0, Math.max(0, pW - bW));
      box.style.right = `${rightVal}px`;
      box.style.left = "auto";
    } else {
      const leftVal = Math.min(pos.offsetX || 0, Math.max(0, pW - bW));
      box.style.left = `${leftVal}px`;
      box.style.right = "auto";
    }
    if (pos.anchorY === "top") {
      const topVal = Math.min(pos.offsetY || 0, Math.max(0, pH - bH));
      box.style.top = `${topVal}px`;
      box.style.bottom = "auto";
    } else {
      const bottomVal = Math.min(pos.offsetY || 0, Math.max(0, pH - bH));
      box.style.bottom = `${bottomVal}px`;
      box.style.top = "auto";
    }
  }
  function showInitialBox(box) {
    if (!box) return;
    box.classList.add("ytc-box-initial");
    let hasEntered = false;
    const onEnter = () => {
      hasEntered = true;
    };
    const onLeave = () => {
      if (hasEntered) {
        box.classList.remove("ytc-box-initial");
        box.removeEventListener("mouseenter", onEnter);
        box.removeEventListener("mouseleave", onLeave);
      }
    };
    box.addEventListener("mouseenter", onEnter);
    box.addEventListener("mouseleave", onLeave);
  }
  function setupChatBoxInteractions(box, player) {
    if (!box) return;
    activeChatBox = box;
    activeChatPlayer = player;
    bindGlobalChatBoxListeners();
    if (window.ResizeObserver && player) {
      if (!chatBoxResizeObserver) {
        chatBoxResizeObserver = new ResizeObserver(() => {
          if ((currentConfig.chatOverlay || "off") !== "streamer") return;
          if (activeChatBox && activeChatBox.isConnected && activeChatPlayer) {
            applyChatBoxPos(activeChatBox, activeChatPlayer);
          }
        });
      }
      if (chatBoxObservedPlayer !== player) {
        chatBoxResizeObserver.disconnect();
        chatBoxResizeObserver.observe(player);
        chatBoxObservedPlayer = player;
      }
    }
    if (box.dataset.ytcBound === "true") return;
    box.dataset.ytcBound = "true";
    const header = box.querySelector(".ytc-box-header");
    const resizeHandle = box.querySelector(".ytc-box-resize");
    if (header) {
      header.addEventListener("dblclick", (e) => {
        e.preventDefault();
        e.stopPropagation();
        centerChatBox(box, activeChatPlayer || player);
      });
      header.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        if (e.target.closest(".ytc-box-close")) return;
        e.preventDefault();
        e.stopPropagation();
        const pRect = player.getBoundingClientRect();
        const bRect = box.getBoundingClientRect();
        const shiftX = e.clientX - bRect.left;
        const shiftY = e.clientY - bRect.top;
        const boxW = box.offsetWidth || bRect.width;
        const boxH = box.offsetHeight || bRect.height;
        const maxLeft = Math.max(0, pRect.width - boxW);
        const maxTop = Math.max(0, pRect.height - boxH);
        box.classList.add("ytc-dragging");
        let rafId = null;
        let currentClientX = e.clientX;
        let currentClientY = e.clientY;
        function updatePosition() {
          rafId = null;
          let newLeft = Math.max(0, Math.min(currentClientX - pRect.left - shiftX, maxLeft));
          let newTop = Math.max(0, Math.min(currentClientY - pRect.top - shiftY, maxTop));
          box.style.left = `${newLeft}px`;
          box.style.top = `${newTop}px`;
          box.style.right = "auto";
          box.style.bottom = "auto";
          box.style.transform = "none";
        }
        function onMouseMove(moveEvent) {
          currentClientX = moveEvent.clientX;
          currentClientY = moveEvent.clientY;
          if (!rafId) {
            rafId = requestAnimationFrame(updatePosition);
          }
        }
        function onMouseUp() {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          box.classList.remove("ytc-dragging");
          document.removeEventListener("mousemove", onMouseMove);
          document.removeEventListener("mouseup", onMouseUp);
          const currentPRect = player.getBoundingClientRect();
          const currentBRect = box.getBoundingClientRect();
          const distLeft = Math.max(0, currentBRect.left - currentPRect.left);
          const distRight = Math.max(0, currentPRect.right - currentBRect.right);
          const distTop = Math.max(0, currentBRect.top - currentPRect.top);
          const distBottom = Math.max(0, currentPRect.bottom - currentBRect.bottom);
          const anchorX = distLeft <= distRight ? "left" : "right";
          const anchorY = distTop <= distBottom ? "top" : "bottom";
          const offsetX = anchorX === "left" ? distLeft : distRight;
          const offsetY = anchorY === "top" ? distTop : distBottom;
          if (anchorX === "left") {
            box.style.left = `${Math.round(offsetX)}px`;
            box.style.right = "auto";
          } else {
            box.style.right = `${Math.round(offsetX)}px`;
            box.style.left = "auto";
          }
          if (anchorY === "top") {
            box.style.top = `${Math.round(offsetY)}px`;
            box.style.bottom = "auto";
          } else {
            box.style.bottom = `${Math.round(offsetY)}px`;
            box.style.top = "auto";
          }
          saveChatBoxPos({
            isCentered: false,
            anchorX,
            anchorY,
            offsetX: Math.round(offsetX),
            offsetY: Math.round(offsetY),
            width: box.style.width,
            height: box.style.height
          });
        }
        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
      });
    }
    if (resizeHandle) {
      resizeHandle.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = box.offsetWidth;
        const startH = box.offsetHeight;
        const maxW = (player.offsetWidth || window.innerWidth) * 0.8;
        const maxH = (player.offsetHeight || window.innerHeight) * 0.8;
        box.classList.add("ytc-dragging");
        let rafId = null;
        let currentClientX = e.clientX;
        let currentClientY = e.clientY;
        function updateResize() {
          rafId = null;
          const newW = Math.max(200, Math.min(startW + (currentClientX - startX), maxW));
          const newH = Math.max(100, Math.min(startH + (currentClientY - startY), maxH));
          box.style.width = `${newW}px`;
          box.style.height = `${newH}px`;
        }
        function onMouseMove(moveEvent) {
          currentClientX = moveEvent.clientX;
          currentClientY = moveEvent.clientY;
          if (!rafId) {
            rafId = requestAnimationFrame(updateResize);
          }
        }
        function onMouseUp() {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          box.classList.remove("ytc-dragging");
          document.removeEventListener("mousemove", onMouseMove);
          document.removeEventListener("mouseup", onMouseUp);
          saveChatBoxPos({
            width: box.style.width,
            height: box.style.height
          });
        }
        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
      });
    }
  }
  var chatBoxResizeObserver, chatBoxObservedPlayer, activeChatBox, activeChatPlayer, globalListenersBound;
  var init_streamerBox = __esm({
    "src/chat/streamerBox.js"() {
      init_config();
      init_utils();
      init_chatState();
      chatBoxResizeObserver = null;
      chatBoxObservedPlayer = null;
      activeChatBox = null;
      activeChatPlayer = null;
      globalListenersBound = false;
    }
  });

  // src/chat/danmaku.js
  function setLastDanmakuSpawnTime(t2) {
    lastDanmakuSpawnTime = t2;
  }
  function setLastSpawnedLane(l) {
    lastSpawnedLane = l;
  }
  function getAvailableLane(now) {
    const freeLanes = [];
    for (let i = 0; i < TOTAL_LANES; i++) {
      if (laneNextAvailableTime[i] <= now) {
        freeLanes.push(i);
      }
    }
    if (freeLanes.length === 0) return -1;
    const differentLanes = freeLanes.filter((l) => l !== lastSpawnedLane);
    const candidates = differentLanes.length > 0 ? differentLanes : freeLanes;
    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
  }
  function spawnDanmakuItem(data, laneIndex) {
    let container = danmakuContainer || document.getElementById("ytc-danmaku-container");
    if (!container) {
      const player = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (player) {
        container = document.createElement("div");
        container.id = "ytc-danmaku-container";
        container.style.display = "block";
        player.appendChild(container);
      }
    }
    if (!container || !data || !data.messageHtml) return;
    if (container.style.display === "none") container.style.display = "block";
    const item = document.createElement("div");
    item.className = "ytc-danmaku-item";
    item._ytcSpawnAt = Date.now();
    const topPercent = 6 + laneIndex * 8.2;
    item.style.top = `${topPercent}%`;
    setElementHTML(item, `
        <span class="ytc-chat-text ${data.authorClass || ""}">${data.messageHtml}</span>
    `);
    container.appendChild(item);
    const plainText = (data.messageHtml || "").replace(/<[^>]*>/g, "");
    const textLen = plainText.length || 8;
    const busyDuration = Math.min(5500, Math.max(3200, textLen * 110 + 2e3));
    laneNextAvailableTime[laneIndex] = Date.now() + busyDuration;
    item.addEventListener("animationend", () => item.remove());
    nativeSetTimeout(() => {
      if (item.isConnected) item.remove();
    }, 12e3);
  }
  function processDanmakuQueue() {
    if (document.hidden) return;
    if (danmakuQueue.length === 0) {
      if (danmakuSchedulerTimer) {
        nativeClearInterval(danmakuSchedulerTimer);
        danmakuSchedulerTimer = null;
      }
      return;
    }
    const now = Date.now();
    if (now - lastDanmakuSpawnTime < MIN_GLOBAL_INTERVAL) {
      return;
    }
    const lane = getAvailableLane(now);
    if (lane !== -1) {
      const nextData = danmakuQueue.shift();
      lastDanmakuSpawnTime = now;
      lastSpawnedLane = lane;
      spawnDanmakuItem(nextData, lane);
    }
    if (danmakuQueue.length > 6) {
      while (danmakuQueue.length > 5) {
        const idx = danmakuQueue.findIndex((d) => !d.authorClass && !d.messageHtml.includes("purchase-amount"));
        if (idx !== -1) {
          danmakuQueue.splice(idx, 1);
        } else {
          danmakuQueue.shift();
        }
      }
    }
  }
  function startDanmakuScheduler() {
    if (!danmakuSchedulerTimer) {
      danmakuSchedulerTimer = nativeSetInterval(processDanmakuQueue, 50);
    }
  }
  function preserveDanmakuAnimations() {
    const container = danmakuContainer || (typeof document !== "undefined" ? document.getElementById("ytc-danmaku-container") : null);
    if (!container || !container.children || container.children.length === 0) return;
    const now = Date.now();
    for (const item of Array.from(container.children)) {
      const spawnAt = item._ytcSpawnAt;
      if (!spawnAt) continue;
      const elapsed = now - spawnAt;
      if (elapsed >= DANMAKU_DURATION_MS) {
        item.remove();
        continue;
      }
      const anims = typeof item.getAnimations === "function" ? item.getAnimations() : null;
      if (anims && anims.length > 0) {
        for (const anim of anims) {
          if (Math.abs((Number(anim.currentTime) || 0) - elapsed) > 120) {
            try {
              anim.currentTime = elapsed;
            } catch (e) {
            }
          }
        }
      } else {
        item.style.animationDelay = `-${elapsed}ms`;
      }
    }
  }
  function stopDanmakuScheduler() {
    if (danmakuSchedulerTimer) {
      nativeClearInterval(danmakuSchedulerTimer);
      danmakuSchedulerTimer = null;
    }
    danmakuQueue.length = 0;
    laneNextAvailableTime.fill(0);
    lastDanmakuSpawnTime = 0;
    lastSpawnedLane = -1;
  }
  var TOTAL_LANES, laneNextAvailableTime, danmakuQueue, danmakuSchedulerTimer, lastDanmakuSpawnTime, lastSpawnedLane, MIN_GLOBAL_INTERVAL, DANMAKU_DURATION_MS;
  var init_danmaku = __esm({
    "src/chat/danmaku.js"() {
      init_utils();
      init_nativeTimers();
      init_chatState();
      TOTAL_LANES = 10;
      laneNextAvailableTime = new Array(TOTAL_LANES).fill(0);
      danmakuQueue = [];
      danmakuSchedulerTimer = null;
      lastDanmakuSpawnTime = 0;
      lastSpawnedLane = -1;
      MIN_GLOBAL_INTERVAL = 480;
      DANMAKU_DURATION_MS = 8500;
    }
  });

  // src/chat/botFilter.js
  function normalizeChatAuthor(rawAuthor) {
    if (typeof rawAuthor !== "string") return "";
    return rawAuthor.replace(INVISIBLE_CHAR_REGEX, "").trim().replace(/^@+/, "").trim();
  }
  function isLiveChatBotAuthor(rawAuthor, isMod = false) {
    const clean = normalizeChatAuthor(rawAuthor);
    if (!clean) return false;
    const compactKey = clean.toLowerCase().replace(/[\s._\-]+/g, "");
    if (KNOWN_BOT_KEYS.has(compactKey)) {
      return true;
    }
    if (!isMod) {
      return false;
    }
    if (MOD_ONLY_BOT_KEYS.has(compactKey)) {
      return true;
    }
    return MOD_BOT_BOUNDARY_REGEX.test(clean) || MOD_BOT_CAMEL_REGEX.test(clean) || MOD_BOT_FUNCTIONAL_REGEX.test(compactKey);
  }
  var INVISIBLE_CHAR_REGEX, KNOWN_BOT_KEYS, MOD_ONLY_BOT_KEYS, MOD_BOT_BOUNDARY_REGEX, MOD_BOT_CAMEL_REGEX, MOD_BOT_FUNCTIONAL_REGEX;
  var init_botFilter = __esm({
    "src/chat/botFilter.js"() {
      INVISIBLE_CHAR_REGEX = /[\u200B-\u200D\uFEFF]/g;
      KNOWN_BOT_KEYS = /* @__PURE__ */ new Set([
        "nightbot",
        "nightbottv",
        "streamelements",
        "streamelementsbot",
        "streamlabs",
        "streamlabsbot",
        "streamlabscloudbot",
        "streamlabschatbot",
        "fossabot",
        "botrix",
        "casterlabs",
        "botisimo",
        "restreambot",
        "phantombot",
        "moobot",
        "wizebot",
        "coebot",
        "deepbot",
        "ohbot",
        "scorpbot",
        "ankhbot",
        "stayhydratedbot",
        "streamerdotbot",
        "aleshaai"
      ]);
      MOD_ONLY_BOT_KEYS = /* @__PURE__ */ new Set([
        "cloudbot",
        "soundalerts",
        "blerp",
        "streamloots",
        "streamerbot",
        "mixitup",
        "mixitupapp",
        "own3d",
        "own3dpro",
        "restream",
        "restreamio",
        "truffle"
      ]);
      MOD_BOT_BOUNDARY_REGEX = /^(?:\[?bot\]?[\s._\-:]|.*[\s._\-\[\(]bot(?:[\s._\-\]\)\d]|$))/i;
      MOD_BOT_CAMEL_REGEX = /[a-z0-9]Bot\d*$/;
      MOD_BOT_FUNCTIONAL_REGEX = /(?:^|(?:stream|chat|mod|auto|timer|alert|song|music|live|donate|help|helper|notice|news|rule|rules))bot\d*$/i;
    }
  });

  // src/chat/chatParser.js
  function filterEmojisFromMessage(messageEl) {
    if (!messageEl) return { html: "", text: "", isEmpty: true };
    const clone = messageEl.cloneNode(true);
    const images = clone.querySelectorAll("img");
    images.forEach((img) => img.remove());
    let cleanedHtml = clone.innerHTML;
    let textOnly = clone.textContent || "";
    cleanedHtml = cleanedHtml.replace(UNICODE_EMOJI_REGEX, "").trim();
    textOnly = textOnly.replace(UNICODE_EMOJI_REGEX, "").trim();
    cleanedHtml = cleanedHtml.replace(/\s{2,}/g, " ");
    textOnly = textOnly.replace(/\s{2,}/g, " ");
    return {
      html: cleanedHtml,
      text: textOnly,
      isEmpty: textOnly.length === 0
    };
  }
  function getFallbackAvatar(authorClass, author) {
    let bg = "#606060";
    const text = (author || "U").charAt(0).toUpperCase();
    let isSvgIcon = false;
    let iconPath = "";
    if (authorClass === "mod") {
      bg = "#1a73e8";
      isSvgIcon = true;
      iconPath = '<path fill="%23fff" d="M16 6.5l-7 3v6c0 4.8 3 9.3 7 10.8 4-1.5 7-6 7-10.8v-6l-7-3z"/>';
    } else if (authorClass === "owner") {
      bg = "#e6a100";
      isSvgIcon = true;
      iconPath = '<path fill="%23fff" d="M5 21h22v3H5zm2.4-13.6l4.6 5.8 4-6.4 4 6.4 4.6-5.8 2.4 11.2H5z"/>';
    } else if (authorClass === "member") {
      bg = "#1e7e34";
    }
    if (isSvgIcon && iconPath) {
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="${encodeURIComponent(bg)}"/>${iconPath}</svg>`;
    }
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="${encodeURIComponent(bg)}"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="central" fill="%23fff" font-family="-apple-system,BlinkMacSystemFont,Roboto,sans-serif" font-weight="bold" font-size="16">${encodeURIComponent(text)}</text></svg>`;
  }
  function extractMessageData(node) {
    if (!node || node.nodeType !== 1) return null;
    if (currentConfig.hideChatEmojis && node.tagName && node.tagName.toLowerCase().includes("sticker")) {
      return null;
    }
    const authorEl = node.querySelector("#author-name");
    const rawAuthor = authorEl ? authorEl.textContent.trim() : "";
    const plainAuthor = rawAuthor.replace(/^@+/, "").trim();
    const isMod = !!node.querySelector('yt-live-chat-author-badge-renderer[type="moderator"], yt-live-chat-author-badge-renderer[aria-label*="điều hành" i], yt-live-chat-author-badge-renderer[aria-label*="kiểm duyệt" i], yt-live-chat-author-badge-renderer[aria-label*="moderator" i], [type="moderator"], .moderator') || !!node.classList?.contains("author-type-moderator") || node.getAttribute?.("author-type") === "moderator";
    if (isLiveChatBotAuthor(plainAuthor, isMod)) {
      return null;
    }
    let author = plainAuthor.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const isMember = !!node.querySelector('yt-live-chat-author-badge-renderer[type="member"], yt-live-chat-author-badge-renderer[aria-label*="hội viên" i], yt-live-chat-author-badge-renderer[aria-label*="member" i], [type="member"], .member') || !!node.classList?.contains("author-type-member");
    const isOwner = !!node.querySelector('yt-live-chat-author-badge-renderer[type="owner"], yt-live-chat-author-badge-renderer[aria-label*="chủ sở hữu" i], yt-live-chat-author-badge-renderer[aria-label*="owner" i], [type="owner"], .owner') || !!node.classList?.contains("author-type-owner");
    const avatarEl = node.querySelector(
      '#author-photo img, yt-img-shadow#author-photo img, #author-photo #img, yt-avatar-shape img, [id="author-photo"] img, yt-img-shadow img, img#img'
    ) || node.querySelector("#author-photo")?.shadowRoot?.querySelector("img");
    let avatarSrc = "";
    if (avatarEl) {
      const rawSrc = avatarEl.currentSrc || avatarEl.src || avatarEl.getAttribute("src") || "";
      const dataSrc = avatarEl.getAttribute("data-src") || "";
      if (rawSrc.startsWith("data:image/svg+xml") || rawSrc.startsWith("data:image/gif")) {
        avatarSrc = dataSrc || "";
      } else {
        avatarSrc = rawSrc || dataSrc;
      }
    }
    let streamerBadges = [];
    if (isMod) {
      streamerBadges.push(`<span class="ytc-box-badge ytc-badge-mod" title="Người kiểm duyệt"><svg class="ytc-mod-icon" viewBox="0 0 16 16" width="10" height="10"><path fill="#3ea6ff" d="M8 1.5L2.5 3.8v4.2c0 3.8 2.3 7.3 5.5 8.5 3.2-1.2 5.5-4.7 5.5-8.5V3.8L8 1.5z"/></svg></span>`);
    } else if (isOwner) {
      streamerBadges.push(`<span class="ytc-box-badge ytc-badge-owner" title="Chủ sở hữu"><svg class="ytc-owner-icon" viewBox="0 0 16 16" width="10" height="10"><path fill="#ffd600" d="M2.5 13h11v1.5h-11zm1.2-8.5l2.8 3.5 2.5-4 2.5 4 2.8-3.5 1.7 7h-14z"/></svg></span>`);
    }
    const badgeEls = Array.from(node.querySelectorAll("#chat-badges yt-live-chat-author-badge-renderer"));
    for (const b of badgeEls) {
      const type = (b.getAttribute("type") || "").toLowerCase();
      const aria = (b.getAttribute("aria-label") || "").toLowerCase();
      if (type === "moderator" || aria.includes("moderator") || aria.includes("điều hành") || aria.includes("kiểm duyệt") || type === "owner" || aria.includes("owner") || aria.includes("chủ sở hữu")) {
        continue;
      }
      const img = b.querySelector("img");
      if (img && img.src) {
        streamerBadges.push(`<span class="ytc-box-badge ytc-badge-member" title="${aria || "Hội viên"}"><img src="${img.src}" alt=""></span>`);
      }
    }
    const streamerBadgeHtml = streamerBadges.join("");
    const messageEl = node.querySelector("#message");
    let messageHtml = messageEl ? messageEl.innerHTML : "";
    const purchaseEl = node.querySelector("#purchase-amount");
    const headerSubtext = node.querySelector("#header-subtext");
    const isPaid = !!(purchaseEl && purchaseEl.textContent.trim() || headerSubtext && headerSubtext.textContent.trim());
    if (currentConfig.hideChatEmojis && messageEl) {
      const filtered = filterEmojisFromMessage(messageEl);
      if (filtered.isEmpty && !isPaid) {
        return null;
      }
      messageHtml = filtered.html;
    }
    if (purchaseEl && purchaseEl.textContent.trim()) {
      const amount = purchaseEl.textContent.trim();
      messageHtml = `<strong>[${amount}]</strong> ${messageHtml}`;
    }
    if (headerSubtext && headerSubtext.textContent.trim()) {
      messageHtml = `<em>${headerSubtext.textContent.trim()}</em> ${messageHtml}`;
    }
    if (!messageHtml && !author) return null;
    const authorClass = isMod ? "mod" : isMember ? "member" : isOwner ? "owner" : "";
    const id = node.id || "";
    return {
      id,
      author: author || "Ẩn danh",
      authorClass,
      avatarEl,
      avatarSrc,
      streamerBadgeHtml,
      messageHtml: messageHtml || "..."
    };
  }
  function displayChatMessage(data, isBacklog = false, options = {}) {
    if (!data || !currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return false;
    if (isLiveChatBotAuthor(data.author, data.authorClass === "mod")) return false;
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    const video = player ? player.querySelector("video") : null;
    const showStreamer = currentConfig.chatOverlay === "streamer";
    if (video && video.paused && !(options.allowPaused && showStreamer)) return false;
    const msgIsBacklog = isBacklog || data.isBacklog || false;
    if (isDuplicateMessage(data.id, data.author, data.messageHtml)) return false;
    ensureChatOverlayContainers();
    const showDanmaku = currentConfig.chatOverlay === "danmaku";
    const dContainer = danmakuContainer || document.getElementById("ytc-danmaku-container");
    if (showDanmaku && dContainer) {
      if (msgIsBacklog && danmakuQueue.length >= 4) return;
      if (danmakuQueue.length >= 6) {
        const idx = danmakuQueue.findIndex((d) => !d.authorClass && !d.messageHtml.includes("purchase-amount"));
        if (idx !== -1) {
          danmakuQueue.splice(idx, 1);
        } else {
          danmakuQueue.shift();
        }
      }
      danmakuQueue.push(data);
      startDanmakuScheduler();
    }
    if (showStreamer) {
      const msgContainer = streamerMessages || document.querySelector("#ytc-streamer-box .ytc-box-messages");
      if (!msgContainer) return false;
      if (msgIsBacklog && msgContainer.children.length >= 8) return false;
      const loading = msgContainer.querySelector(".ytc-box-loading");
      if (loading) loading.remove();
      const item = document.createElement("div");
      item.className = "ytc-box-item";
      const finalAvatar = data.avatarSrc || getFallbackAvatar(data.authorClass, data.author);
      const avatarMarkup = `<img class="ytc-box-avatar" src="${finalAvatar}" alt="">`;
      const badgeMarkup = data.streamerBadgeHtml ? `${data.streamerBadgeHtml} ` : "";
      setElementHTML(item, `
            ${avatarMarkup}
            <div class="ytc-box-content">
                <span class="ytc-chat-author ${data.authorClass || ""}">@${data.author}:</span> ${badgeMarkup}<span class="ytc-chat-text">${data.messageHtml}</span>
            </div>
        `);
      if (data.avatarEl && !data.avatarSrc) {
        const onAvatarLoaded = () => {
          const newSrc = data.avatarEl.currentSrc || data.avatarEl.src || data.avatarEl.getAttribute("src");
          if (newSrc && !newSrc.startsWith("data:image/svg+xml") && !newSrc.startsWith("data:image/gif")) {
            const img = item.querySelector(".ytc-box-avatar");
            if (img) img.src = newSrc;
          }
        };
        data.avatarEl.addEventListener("load", onAvatarLoaded, { once: true });
      }
      msgContainer.appendChild(item);
      msgContainer.scrollTop = msgContainer.scrollHeight;
      while (msgContainer.children.length > 60) {
        msgContainer.firstElementChild.remove();
      }
      nativeSetTimeout(() => {
        if (item.isConnected) {
          item.style.transition = "opacity 0.6s ease";
          item.style.opacity = "0";
          nativeSetTimeout(() => item.remove(), 600);
        }
      }, 45e3);
      return true;
    }
    return !!(showDanmaku && dContainer);
  }
  var UNICODE_EMOJI_REGEX;
  var init_chatParser = __esm({
    "src/chat/chatParser.js"() {
      init_config();
      init_utils();
      init_chatState();
      init_danmaku();
      init_botFilter();
      init_nativeTimers();
      UNICODE_EMOJI_REGEX = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{200D}\u{FE0F}]/gu;
    }
  });

  // src/core/i18n.js
  function getActiveLanguage() {
    const cfg = currentConfig.language || "auto";
    if (cfg !== "auto") return cfg;
    if (typeof document === "undefined") return "vi";
    const navLang = (document.documentElement?.lang || (typeof navigator !== "undefined" ? navigator.language : "") || "vi").toLowerCase();
    if (navLang.startsWith("vi")) return "vi";
    if (navLang.startsWith("ja")) return "ja";
    if (navLang.startsWith("ko")) return "ko";
    if (navLang.startsWith("zh-tw") || navLang.startsWith("zh-hk")) return "zh-TW";
    if (navLang.startsWith("zh")) return "zh-CN";
    if (navLang.startsWith("es")) return "es";
    if (navLang.startsWith("fr")) return "fr";
    if (navLang.startsWith("de")) return "de";
    if (navLang.startsWith("ru")) return "ru";
    if (navLang.startsWith("pt")) return "pt";
    if (navLang.startsWith("it")) return "it";
    if (navLang.startsWith("id")) return "id";
    if (navLang.startsWith("th")) return "th";
    if (navLang.startsWith("hi")) return "hi";
    if (navLang.startsWith("ar")) return "ar";
    if (navLang.startsWith("tr")) return "tr";
    if (navLang.startsWith("pl")) return "pl";
    if (navLang.startsWith("nl")) return "nl";
    if (navLang.startsWith("fil")) return "fil";
    if (navLang.startsWith("en")) return "en";
    return "vi";
  }
  function t(key) {
    const lang = getActiveLanguage();
    if (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) {
      return TRANSLATIONS[lang][key];
    }
    if (TRANSLATIONS["en"] && TRANSLATIONS["en"][key]) {
      return TRANSLATIONS["en"][key];
    }
    if (TRANSLATIONS["vi"] && TRANSLATIONS["vi"][key]) {
      return TRANSLATIONS["vi"][key];
    }
    return key;
  }
  function getLanguageInfo(code) {
    return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
  }
  var SUPPORTED_LANGUAGES, TRANSLATIONS, EXTRA_I18N, SUB_FILE_I18N;
  var init_i18n = __esm({
    "src/core/i18n.js"() {
      init_config();
      SUPPORTED_LANGUAGES = [
        { code: "auto", name: "Tự động" },
        { code: "vi", name: "Tiếng Việt" },
        { code: "en", name: "English" },
        { code: "ja", name: "日本語" },
        { code: "ko", name: "한국어" },
        { code: "zh-CN", name: "简体中文" },
        { code: "zh-TW", name: "繁體中文" },
        { code: "es", name: "Español" },
        { code: "fr", name: "Français" },
        { code: "de", name: "Deutsch" },
        { code: "ru", name: "Русский" },
        { code: "pt", name: "Português" },
        { code: "it", name: "Italiano" },
        { code: "id", name: "Bahasa Indonesia" },
        { code: "th", name: "ไทย" },
        { code: "hi", name: "हिन्दी" },
        { code: "ar", name: "العربية" },
        { code: "tr", name: "Türkçe" },
        { code: "pl", name: "Polski" },
        { code: "nl", name: "Nederlands" },
        { code: "fil", name: "Filipino" }
      ];
      TRANSLATIONS = {
        vi: {
          tab_layout: "Giao diện",
          tab_filter: "Lọc",
          tab_player: "Trình phát",
          tab_subtitles: "Phụ đề",
          tab_optimize: "Tối Ưu",
          tab_info: "Thông tin",
          home_cols: "Số cột trang chủ",
          premium_logo: "Logo Premium",
          unlock_live_dvr: "Mở khóa tua Live Stream",
          auto_live_sync: "Tự động trực tiếp (Auto Live)",
          ambient_lighting: "Ánh sáng phòng (Ambilight)",
          script_language: "Ngôn ngữ",
          live_chat: "Live Chat",
          chat_off: "Tắt",
          chat_danmaku: "Ngang",
          chat_streamer: "Nổi",
          hide_shorts: "Ẩn mục Shorts",
          hide_playables: "Ẩn mục Chơi game",
          hide_members: "Ẩn video Hội viên",
          hide_community: "Ẩn bài đăng cộng đồng",
          clean_search: "Lọc tìm kiếm sạch",
          hide_explore: "Ẩn Khám phá chủ đề",
          hide_shopping: "Ẩn sản phẩm gắn thẻ",
          hide_mixes: "Ẩn Danh sách phát & Mix",
          hide_endscreen: "Ẩn thẻ kết thúc/chú thích",
          hide_watermark: "Ẩn logo góc video",
          auto_dismiss: "Tự đóng banner & thông báo",
          hide_native_chat: "Tắt trò chuyện trực tiếp",
          hide_chat_emojis: "Ẩn biểu tượng trong Live Chat",
          ublock_name: "Chặn quảng cáo (uBlock)",
          ublock_title: "Mở trang uBlock Origin — Trình chặn quảng cáo số 1",
          ublock_badge: "Mở trang",
          video_quality: "Độ phân giải video",
          quality_auto: "Tự động",
          quality_max: "Cao nhất",
          prevent_auto_pause: "Chặn tự dừng video",
          disable_chapters: "Tắt chia đoạn video",
          chat_memory_gc: "Dọn rác bộ nhớ Live Chat",
          keyboard_controls: "Phím tắt (A-S-D, Numpad)",
          block_av1: "Chặn AV1 / Ép Codec H.264",
          audio_only: "Chỉ phát âm thanh (Radio)",
          lock_elapsed_time: "Cố định hiển thị thời gian đã phát",
          auto_update: "Tự động cập nhật",
          sub_autoupdate: "Tự gọi API và trỏ sang link cài bản mới khi vào YouTube",
          check_update: "Kiểm tra cập nhật",
          btn_check: "Kiểm tra",
          btn_checking: "Đang kiểm tra...",
          btn_updated: "Đã cập nhật",
          author: "Tác giả",
          report_bug: "Báo cáo & Góp ý",
          sub_report: "Báo lỗi hoặc đề xuất ý tưởng",
          btn_report: "Báo cáo",
          donate: "Tặng quà & Ủng hộ",
          sub_donate: "Ủng hộ 1 ly cà phê tiếp thêm động lực",
          special_feature: "Tính năng đặc biệt nổi bật",
          toast_lang: "Đã đổi ngôn ngữ: ",
          chat_tip_disabled: "Chỉ khả dụng khi xem Live Stream hoặc video có khung trò chuyện",
          chat_tip_off: "Tắt chat trên video",
          chat_tip_danmaku: "Chữ chạy ngang màn hình dạng Danmaku",
          chat_tip_streamer: "Khung chat nổi của streamer, kéo thả và co giãn tự do",
          perf_ram: "Buffer video",
          perf_fps: "FPS Video",
          perf_ping: "Trễ HTTP",
          perf_speed: "Tốc độ tải ước tính",
          btn_close: "Đóng",
          perf_paused: "Tạm dừng",
          perf_unsupported: "Không hỗ trợ",
          perf_measuring: "Đang đo...",
          audio_only_active_title: "Đang phát ở Chế độ Chỉ Âm Thanh",
          audio_only_active_sub: "Đã tắt video để tiết kiệm tài nguyên",
          sponsor_block: "Bỏ qua tài trợ (SponsorBlock)",
          sb_skipped: "Đã bỏ qua đoạn tài trợ",
          sb_muted: "Đã tắt tiếng đoạn tài trợ",
          cpu_tamer: "Giảm tải Timer YouTube (CPU Tamer)",
          chat_connecting: "💬 Đang kết nối Live Chat...",
          chat_live_only: "⚠️ Live Chat chỉ khả dụng khi xem Live Stream hoặc video có khung trò chuyện!",
          update_new_badge: "BẢN MỚI",
          update_available_title: "Đã có bản cập nhật mới",
          update_available_desc: "Đã sẵn sàng trên GitHub với các tính năng mới và bản sửa lỗi tối ưu.",
          update_now_btn: "Cập nhật ngay",
          onboarding_badge_prefix: "PHIÊN BẢN",
          onboarding_title: "Cài đặt YouTube Customizer ở đây",
          onboarding_desc: "Nhấp vào biểu tượng bánh răng này để bật/tắt các tính năng tùy biến theo nhu cầu của bạn.",
          onboarding_done: "Đã hiểu",
          update_opened_btn: "Đã mở",
          update_opened_toast: "Đã mở Tampermonkey để cập nhật. YouTube chỉ tải lại khi bạn quay lại tab này.",
          update_popup_blocked: "Không mở được tab cập nhật. Hãy cho phép cửa sổ bật lên rồi thử lại.",
          sub_source_lang: "Phụ đề gốc (YouTube)",
          sub_target_lang: "Dịch sang ngôn ngữ",
          sub_auto_target: "Tự động (theo cài đặt)",
          sub_no_tracks: "Video chưa có phụ đề gốc",
          sub_speech_unsupported: "Cần Chrome 135+ (chưa có phụ đề)",
          sub_btn_translate: "Dịch toàn bộ",
          sub_btn_live_listen: "Nghe & Dịch trực tiếp",
          sub_btn_stop: "Tắt",
          sub_display_mode: "Kiểu hiển thị",
          sub_mode_replace: "Đè bản gốc",
          sub_mode_dual: "Song ngữ",
          sub_status_idle: "Chọn ngôn ngữ gốc và bấm Dịch toàn bộ (1 lần dùng cả video, vượt giới hạn 6h).",
          sub_status_fetching: "Đang nạp toàn bộ phụ đề gốc...",
          sub_status_translating: "Đang dịch toàn bộ: ",
          sub_status_ready: "Đã dịch xong toàn bộ",
          sub_status_live: "Đang dịch phụ đề Live trực tiếp...",
          sub_status_no_video: "Hãy mở một video YouTube để dịch phụ đề.",
          sub_status_no_tracks: "Video này không có phụ đề gốc từ YouTube.",
          sub_status_error: "Không thể dịch phụ đề, hãy thử lại.",
          report_modal_title: "Báo cáo & Góp ý",
          report_field_title: "Tiêu đề",
          report_field_title_ph: "Tóm tắt lỗi hoặc góp ý...",
          report_field_desc: "Mô tả",
          report_field_desc_ph: "Chi tiết lỗi hoặc tính năng mong muốn...",
          report_guest_contact: "Tài khoản khách",
          report_btn_send: "Gửi báo cáo",
          report_btn_sending: "Đang gửi...",
          report_btn_close: "Đóng",
          report_err_empty: "Vui lòng nhập tiêu đề hoặc mô tả chi tiết.",
          report_err_fail: "Không gửi được trực tiếp. Bạn có thể thử lại hoặc gửi qua GitHub.",
          report_sent_ok: "Đã gửi báo cáo thành công! Cảm ơn đóng góp của bạn.",
          report_open_github: "Mở GitHub Issues"
        },
        en: {
          tab_layout: "Interface",
          tab_filter: "Filter",
          tab_player: "Player",
          tab_subtitles: "Subtitles",
          tab_optimize: "Optimize",
          tab_info: "About",
          home_cols: "Home Grid Columns",
          premium_logo: "Premium Logo",
          unlock_live_dvr: "Unlock Live DVR",
          auto_live_sync: "Auto Live Sync",
          ambient_lighting: "Ambient Light (Cinema)",
          script_language: "Language",
          live_chat: "Live Chat",
          chat_off: "Off",
          chat_danmaku: "Danmaku",
          chat_streamer: "Float",
          hide_shorts: "Hide Shorts",
          hide_playables: "Hide Playables",
          hide_members: "Hide Members-Only",
          hide_community: "Hide Community Posts",
          clean_search: "Clean Search Ads",
          hide_explore: "Hide Explore Shelves",
          hide_shopping: "Hide YouTube Shopping",
          hide_mixes: "Hide Mixes & Playlists",
          hide_endscreen: "Hide Endscreen Cards",
          hide_watermark: "Hide Channel Watermark",
          auto_dismiss: "Dismiss Promo Banners",
          hide_native_chat: "Auto-collapse Live Chat",
          hide_chat_emojis: "Hide Emojis in Live Chat",
          ublock_name: "Adblocker (uBlock)",
          ublock_title: "Get uBlock Origin — Best Adblocker in the World",
          ublock_badge: "Open Page",
          video_quality: "Preferred Video Quality",
          quality_auto: "Auto",
          quality_max: "Max Quality",
          prevent_auto_pause: "Prevent Auto-Pause",
          disable_chapters: "Disable Video Chapters",
          chat_memory_gc: "Live Chat Memory GC",
          keyboard_controls: "Shortcuts (A-S-D, Numpad)",
          block_av1: "Block AV1 / Force H.264 & VP9",
          audio_only: "Audio-Only Mode (Radio)",
          lock_elapsed_time: "Lock Elapsed Time Display",
          auto_update: "Auto Update",
          sub_autoupdate: "Automatically checks for updates on YouTube",
          check_update: "Check for Updates",
          btn_check: "Check",
          btn_checking: "Checking...",
          btn_updated: "Up to date",
          author: "Developer",
          report_bug: "Report Bug / Feedback",
          sub_report: "Report issues or suggest features",
          btn_report: "Report",
          donate: "Donate / Support",
          sub_donate: "Buy me a coffee to support development",
          special_feature: "Featured special capability",
          toast_lang: "Language changed: ",
          chat_tip_disabled: "Only available during Live Streams or videos with chat",
          chat_tip_off: "Turn off chat overlay",
          chat_tip_danmaku: "Horizontal flying Danmaku comments",
          chat_tip_streamer: "Floating streamer chat window, resizable and draggable",
          perf_ram: "Video Buffer",
          perf_fps: "Video FPS",
          perf_ping: "HTTP Latency",
          perf_speed: "Est. Download Speed",
          btn_close: "Close",
          perf_paused: "Paused",
          perf_unsupported: "Unsupported",
          perf_measuring: "Measuring...",
          audio_only_active_title: "Playing in Audio-Only Mode",
          audio_only_active_sub: "Video rendering disabled to save resources",
          sponsor_block: "SponsorBlock (Skip Sponsors)",
          sb_skipped: "Skipped sponsor segment",
          sub_source_lang: "Source Subtitles (YouTube)",
          sub_target_lang: "Translate To",
          sub_auto_target: "Auto (follow script/browser)",
          sub_no_tracks: "No captions found on this video",
          sub_speech_unsupported: "Requires Chrome 135+ (no captions)",
          sub_btn_translate: "Translate Full",
          sub_btn_live_listen: "Listen & Translate Live",
          sub_btn_stop: "Stop",
          sub_display_mode: "Display Mode",
          sub_mode_replace: "Replace",
          sub_mode_dual: "Dual",
          sub_status_idle: "Pick source track & click Translate Full (translates once, bypasses 6h limit).",
          sub_status_fetching: "Loading full original captions...",
          sub_status_translating: "Translating full track: ",
          sub_status_ready: "Full subtitles translated",
          sub_status_live: "Translating live captions in real time...",
          sub_status_no_video: "Open a YouTube video to translate subtitles.",
          sub_status_no_tracks: "This video has no YouTube caption tracks.",
          sub_status_error: "Failed to translate subtitles. Please try again.",
          sb_muted: "Muted sponsor segment",
          cpu_tamer: "YouTube CPU Tamer (Throttle Timers)",
          chat_connecting: "💬 Connecting to Live Chat...",
          chat_live_only: "⚠️ Live Chat is only available during Live Streams or videos with a chat panel!",
          update_new_badge: "NEW",
          update_available_title: "New update available",
          update_available_desc: "Ready on GitHub with new features and optimizations.",
          update_now_btn: "Update now",
          onboarding_badge_prefix: "VERSION",
          onboarding_title: "YouTube Customizer settings are here",
          onboarding_desc: "Click this gear icon to customize features to your preference.",
          onboarding_done: "Got it",
          update_opened_btn: "Opened",
          update_opened_toast: "Opened Tampermonkey to update. YouTube will reload when you return to this tab.",
          update_popup_blocked: "Could not open update tab. Allow popups and try again.",
          report_modal_title: "Report Bug / Feedback",
          report_field_title: "Title",
          report_field_title_ph: "Brief summary...",
          report_field_desc: "Description",
          report_field_desc_ph: "Bug details or feature idea...",
          report_guest_contact: "Guest account",
          report_btn_send: "Send Report",
          report_btn_sending: "Sending...",
          report_btn_close: "Close",
          report_err_empty: "Please enter a title or description.",
          report_err_fail: "Direct send failed. You can retry or open GitHub Issues.",
          report_sent_ok: "Report submitted! Thank you for the feedback.",
          report_open_github: "Open GitHub Issues"
        },
        ja: {
          tab_layout: "画面",
          tab_filter: "フィルター",
          tab_player: "プレーヤー",
          tab_optimize: "最適化",
          tab_info: "情報",
          home_cols: "ホームグリッド列数",
          premium_logo: "Premiumロゴ",
          unlock_live_dvr: "ライブ巻き戻し解除",
          auto_live_sync: "自動リアルタイム同期",
          ambient_lighting: "アンビエントライト (Cinema)",
          script_language: "言語設定",
          live_chat: "チャット表示",
          chat_off: "オフ",
          chat_danmaku: "弾幕",
          chat_streamer: "フロート",
          hide_shorts: "Shortsを非表示",
          hide_playables: "プレイアブルを非表示",
          hide_members: "メンバー限定を非表示",
          hide_community: "コミュニティを非表示",
          clean_search: "検索広告を除去",
          hide_explore: "おすすめ枠を非表示",
          hide_shopping: "ショッピング枠を非表示",
          hide_mixes: "ミックス・再生リスト非表示",
          hide_endscreen: "終了画面カードを非表示",
          hide_watermark: "透かしロゴを非表示",
          auto_dismiss: "プロモ通知を自動閉じる",
          hide_native_chat: "チャット枠を自動格納",
          hide_chat_emojis: "チャット絵文字を非表示",
          ublock_name: "広告ブロック (uBlock)",
          ublock_title: "uBlock Originを開く",
          ublock_badge: "開く",
          video_quality: "画質設定",
          quality_auto: "自動",
          quality_max: "最高画質",
          prevent_auto_pause: "自動停止を防止",
          disable_chapters: "チャプター分割をオフ",
          chat_memory_gc: "チャットメモリ解放",
          keyboard_controls: "ショートカット (A-S-D)",
          block_av1: "AV1無効 / H.264強制",
          audio_only: "ラジオモード (音声のみ)",
          lock_elapsed_time: "経過時間を固定表示",
          auto_update: "自動アップデート",
          sub_autoupdate: "YouTube読み込み時に最新版を自動確認",
          check_update: "更新を確認",
          btn_check: "確認",
          author: "開発者",
          report_bug: "不具合報告・フィードバック",
          sub_report: "バグ報告や機能提案はこちら",
          btn_report: "報告",
          donate: "開発者を応援",
          sub_donate: "コーヒー1杯で開発を応援",
          special_feature: "注目の特別機能",
          toast_lang: "言語を変更しました: ",
          chat_tip_disabled: "ライブ配信またはチャット欄がある動画でのみ利用可能",
          chat_tip_off: "チャットオーバーレイをオフ",
          chat_tip_danmaku: "弾幕コメント（画面を横切る文字）",
          chat_tip_streamer: "配信者風フローティングチャット",
          btn_close: "閉じる",
          perf_paused: "一時停止",
          perf_unsupported: "非対応",
          perf_measuring: "計測中...",
          audio_only_active_title: "ラジオモードで再生中",
          audio_only_active_sub: "負荷軽減のため映像を非表示にしています",
          sponsor_block: "SponsorBlock (提供スキップ)",
          sb_skipped: "スポンサー区間をスキップしました",
          sb_muted: "スポンサー区間をミュートしました",
          cpu_tamer: "YouTube CPU Tamer (タイマー軽減)"
        },
        ko: {
          tab_layout: "화면",
          tab_filter: "필터",
          tab_player: "플레이어",
          tab_optimize: "최적화",
          tab_info: "정보",
          home_cols: "홈 그리드 열 수",
          premium_logo: "프리미엄 로고",
          unlock_live_dvr: "라이브 되감기 잠금해제",
          auto_live_sync: "실시간 자동 동기화",
          ambient_lighting: "앰비언트 라이트 (Cinema)",
          script_language: "언어 설정",
          live_chat: "라이브 채팅",
          chat_off: "끄기",
          chat_danmaku: "흘림",
          chat_streamer: "플로팅",
          hide_shorts: "Shorts 숨기기",
          hide_playables: "플레이어블 숨기기",
          hide_members: "멤버십 전용 숨기기",
          hide_community: "커뮤니티 글 숨기기",
          clean_search: "검색 광고 숨기기",
          hide_explore: "탐색 선반 숨기기",
          hide_shopping: "쇼핑 선반 숨기기",
          hide_mixes: "믹스/재생목록 숨기기",
          hide_endscreen: "최종 화면 카드 숨기기",
          hide_watermark: "워터마크 숨기기",
          auto_dismiss: "프로모션 배너 자동 닫기",
          hide_native_chat: "기본 채팅창 자동 숨김",
          hide_chat_emojis: "채팅 이모지 숨기기",
          ublock_name: "광고 차단 (uBlock)",
          ublock_title: "uBlock Origin 열기",
          ublock_badge: "열기",
          video_quality: "화질 우선 설정",
          quality_auto: "자동",
          quality_max: "최고 화질",
          prevent_auto_pause: "자동 일시정지 방지",
          disable_chapters: "영상 챕터 구분 끄기",
          chat_memory_gc: "채팅 메모리 최적화",
          keyboard_controls: "단축키 제어 (A-S-D)",
          block_av1: "AV1 차단 / 하드웨어 코덱",
          audio_only: "오디오 전용 모드",
          lock_elapsed_time: "재생 시간 고정 표시",
          auto_update: "자동 업데이트",
          sub_autoupdate: "접속 시 최신 버전 자동 감지",
          check_update: "업데이트 확인",
          btn_check: "확인",
          author: "개발자",
          report_bug: "버그 제보 & 피드백",
          sub_report: "버그 제보 또는 아이디어 제안",
          btn_report: "제보",
          donate: "개발자 후원",
          sub_donate: "커피 한 잔으로 개발 후원하기",
          special_feature: "주목할 만한 특별 기능",
          toast_lang: "언어가 변경되었습니다: ",
          chat_tip_disabled: "라이브 스트리밍 또는 채팅이 있는 영상에서만 가능",
          chat_tip_off: "화면 채팅 끄기",
          chat_tip_danmaku: "가로 탄막 자막",
          chat_tip_streamer: "스트리머 플로팅 채팅창",
          btn_close: "닫기",
          perf_paused: "일시정지",
          perf_unsupported: "지원 안 함",
          perf_measuring: "측정 중...",
          audio_only_active_title: "오디오 전용 모드로 재생 중",
          audio_only_active_sub: "리소스 절약을 위해 영상을 껐습니다",
          sponsor_block: "SponsorBlock (스폰서 건너뛰기)",
          sb_skipped: "스폰서 구간을 건너뛰었습니다",
          sb_muted: "스폰서 구간을 음소거했습니다",
          cpu_tamer: "YouTube CPU Tamer (타이머 부하 감소)"
        },
        "zh-CN": {
          tab_layout: "界面",
          tab_filter: "过滤",
          tab_player: "播放",
          tab_optimize: "优化",
          tab_info: "关于",
          home_cols: "首页网格列数",
          premium_logo: "Premium 标志",
          unlock_live_dvr: "解锁直播倒带",
          auto_live_sync: "自动同步直播",
          ambient_lighting: "流光溢彩 (Cinema)",
          script_language: "界面语言",
          live_chat: "弹幕/聊天",
          chat_off: "关闭",
          chat_danmaku: "横向",
          chat_streamer: "浮窗",
          hide_shorts: "隐藏 Shorts 短视频",
          hide_playables: "隐藏小游戏",
          hide_members: "隐藏会员专享",
          hide_community: "隐藏社区动态",
          clean_search: "净化搜索广告",
          hide_explore: "隐藏探索栏",
          hide_shopping: "隐藏购物推荐",
          hide_mixes: "隐藏合辑/播放列表",
          hide_endscreen: "隐藏片尾推荐卡片",
          hide_watermark: "隐藏频道水印",
          auto_dismiss: "自动关闭弹窗",
          hide_native_chat: "自动收起原生聊天",
          hide_chat_emojis: "隐藏聊天表情",
          ublock_name: "广告拦截 (uBlock)",
          ublock_title: "获取 uBlock Origin",
          ublock_badge: "打开",
          video_quality: "首选画质",
          quality_auto: "自动",
          quality_max: "最高画质",
          prevent_auto_pause: "防止自动暂停",
          disable_chapters: "关闭视频分段章节",
          chat_memory_gc: "聊天内存清理",
          keyboard_controls: "键盘快捷键 (A-S-D)",
          block_av1: "禁用 AV1 / 强制硬件解码",
          audio_only: "纯音频模式 (广播)",
          lock_elapsed_time: "锁定已播放时间",
          auto_update: "自动更新",
          sub_autoupdate: "进入 YouTube 时自动检测最新版本",
          check_update: "检查更新",
          btn_check: "检查",
          author: "开发者",
          report_bug: "反馈问题 & 建议",
          sub_report: "提交 Bug 或新功能建议",
          btn_report: "反馈",
          donate: "赞助开发者",
          sub_donate: "请作者喝杯咖啡支持后续开发",
          special_feature: "重点特色功能",
          toast_lang: "已更改语言：",
          chat_tip_disabled: "仅在直播或有聊天室的视频中可用",
          chat_tip_off: "关闭弹幕与浮窗",
          chat_tip_danmaku: "横向滚动弹幕",
          chat_tip_streamer: "主播风格悬浮聊天框",
          btn_close: "关闭",
          perf_paused: "已暂停",
          perf_unsupported: "不支持",
          perf_measuring: "检测中...",
          audio_only_active_title: "正在以纯音频模式播放",
          audio_only_active_sub: "已关闭画面渲染以节省资源",
          sponsor_block: "SponsorBlock (跳过赞助片段)",
          sb_skipped: "已跳过赞助片段",
          sb_muted: "已静音赞助片段",
          cpu_tamer: "YouTube CPU Tamer (降低定时器负载)"
        },
        "zh-TW": {
          tab_layout: "介面",
          tab_filter: "過濾",
          tab_player: "播放器",
          tab_optimize: "最佳化",
          tab_info: "資訊",
          home_cols: "首頁格線欄數",
          premium_logo: "Premium 標誌",
          unlock_live_dvr: "解鎖直播倒帶",
          auto_live_sync: "自動同步直播",
          ambient_lighting: "劇院環形光 (Ambilight)",
          script_language: "介面語言",
          live_chat: "即時聊天",
          chat_off: "關閉",
          chat_danmaku: "橫向彈幕",
          chat_streamer: "浮動視窗",
          hide_shorts: "隱藏 Shorts 短影片",
          hide_playables: "隱藏小遊戲",
          hide_members: "隱藏會員專屬",
          hide_community: "隱藏社群動態",
          clean_search: "清除搜尋廣告",
          hide_explore: "隱藏探索專區",
          hide_shopping: "隱藏購物推薦",
          hide_mixes: "隱藏合輯/播放清單",
          hide_endscreen: "隱藏片尾推薦卡片",
          hide_watermark: "隱藏頻道浮水印",
          auto_dismiss: "自動關閉橫幅",
          hide_native_chat: "自動收起原生聊天",
          hide_chat_emojis: "隱藏聊天表情符號",
          ublock_name: "廣告攔截 (uBlock)",
          ublock_title: "取得 uBlock Origin",
          ublock_badge: "開啟",
          video_quality: "偏好畫質",
          quality_auto: "自動",
          quality_max: "最高畫質",
          prevent_auto_pause: "防止自動暫停",
          disable_chapters: "關閉影片分段章節",
          chat_memory_gc: "釋放聊天記憶體",
          keyboard_controls: "鍵盤快速鍵 (A-S-D)",
          block_av1: "禁用 AV1 / 強制硬體解碼",
          audio_only: "純音訊模式 (廣播)",
          lock_elapsed_time: "固定播放時間",
          auto_update: "自動更新",
          sub_autoupdate: "進入 YouTube 時自動檢查最新版本",
          check_update: "檢查更新",
          btn_check: "檢查",
          author: "開發者",
          report_bug: "回報問題 & 建議",
          sub_report: "回報錯誤或提出新點子",
          btn_report: "回報",
          donate: "贊助作者",
          sub_donate: "請作者喝杯咖啡支持開發",
          special_feature: "精選特別功能",
          toast_lang: "已更改語言：",
          chat_tip_disabled: "僅在直播或有聊天室的影片中可用",
          chat_tip_off: "關閉彈幕",
          chat_tip_danmaku: "橫向飛過彈幕",
          chat_tip_streamer: "實況主風格浮動聊天窗",
          btn_close: "關閉",
          perf_paused: "已暫停",
          perf_unsupported: "不支援",
          perf_measuring: "偵測中...",
          audio_only_active_title: "正以純音訊模式播放",
          audio_only_active_sub: "已關閉影像渲染以節省資源",
          sponsor_block: "SponsorBlock (跳過贊助片段)",
          sb_skipped: "已跳過贊助片段",
          sb_muted: "已靜音贊助片段",
          cpu_tamer: "YouTube CPU Tamer (降低計時器負載)"
        },
        es: {
          tab_layout: "Interfaz",
          tab_filter: "Filtros",
          tab_player: "Reproductor",
          tab_optimize: "Optimizar",
          tab_info: "Información",
          home_cols: "Columnas de inicio",
          premium_logo: "Logo Premium",
          unlock_live_dvr: "Desbloquear retroceso en vivo",
          auto_live_sync: "Sincronizar en vivo",
          ambient_lighting: "Luz ambiental (Ambilight)",
          script_language: "Idioma de interfaz",
          live_chat: "Chat en vivo",
          chat_off: "Desactivado",
          chat_danmaku: "Danmaku",
          chat_streamer: "Flotante",
          hide_shorts: "Ocultar Shorts",
          hide_playables: "Ocultar Juegos",
          hide_members: "Ocultar Miembros",
          hide_community: "Ocultar Comunidad",
          clean_search: "Limpiar anuncios de búsqueda",
          hide_explore: "Ocultar Explorar",
          hide_shopping: "Ocultar Compras",
          hide_mixes: "Ocultar Mixes y Listas",
          hide_endscreen: "Ocultar pantallas finales",
          hide_watermark: "Ocultar marca de agua",
          auto_dismiss: "Cerrar avisos molestos",
          hide_native_chat: "Colapsar chat nativo",
          hide_chat_emojis: "Ocultar emojis de chat",
          ublock_name: "Bloqueador (uBlock)",
          ublock_title: "Abrir uBlock Origin",
          ublock_badge: "Abrir",
          video_quality: "Calidad de video preferida",
          quality_auto: "Automático",
          quality_max: "Máxima",
          prevent_auto_pause: "Evitar pausa automática",
          disable_chapters: "Desactivar capítulos",
          chat_memory_gc: "Limpiar memoria de chat",
          keyboard_controls: "Atajos (A-S-D, teclado numérico)",
          block_av1: "Bloquear AV1 / Forzar H.264",
          audio_only: "Solo audio (Radio)",
          lock_elapsed_time: "Fijar tiempo reproducido",
          auto_update: "Actualización automática",
          sub_autoupdate: "Comprueba actualizaciones automáticamente en YouTube",
          check_update: "Buscar actualizaciones",
          btn_check: "Buscar",
          author: "Autor",
          report_bug: "Reportar error / Sugerencias",
          sub_report: "Informar de fallos o proponer ideas",
          btn_report: "Reportar",
          donate: "Apoyar al creador",
          sub_donate: "Invítame a un café para apoyar el desarrollo",
          special_feature: "Característica destacada",
          toast_lang: "Idioma cambiado: ",
          chat_tip_disabled: "Solo disponible en transmisiones en vivo con chat",
          chat_tip_off: "Desactivar chat",
          chat_tip_danmaku: "Comentarios voladores horizontales Danmaku",
          chat_tip_streamer: "Ventana flotante de streamer",
          btn_close: "Cerrar",
          perf_paused: "Pausado",
          perf_unsupported: "No compatible",
          perf_measuring: "Midiendo...",
          audio_only_active_title: "Reproduciendo en modo solo audio",
          audio_only_active_sub: "Video desactivado para ahorrar recursos",
          sponsor_block: "SponsorBlock (Saltar patrocinios)",
          sb_skipped: "Segmento patrocinado omitido",
          sb_muted: "Segmento patrocinado silenciado",
          cpu_tamer: "YouTube CPU Tamer (Reducir carga)"
        },
        fr: {
          tab_layout: "Interface",
          tab_filter: "Filtres",
          tab_player: "Lecteur",
          tab_optimize: "Optimiser",
          tab_info: "Infos",
          home_cols: "Colonnes accueil",
          premium_logo: "Logo Premium",
          unlock_live_dvr: "Débloquer retour en direct",
          auto_live_sync: "Synchro directe automatique",
          ambient_lighting: "Lumière ambiante (Ambilight)",
          script_language: "Langue de l'interface",
          live_chat: "Chat en direct",
          chat_off: "Désactivé",
          chat_danmaku: "Danmaku",
          chat_streamer: "Flottant",
          hide_shorts: "Masquer Shorts",
          hide_playables: "Masquer Jeux",
          hide_members: "Masquer Membres",
          hide_community: "Masquer Communauté",
          clean_search: "Nettoyer pubs recherche",
          hide_explore: "Masquer Explorer",
          hide_shopping: "Masquer Shopping",
          hide_mixes: "Masquer Mix et Playlists",
          hide_endscreen: "Masquer fiches de fin",
          hide_watermark: "Masquer filigrane chaîne",
          auto_dismiss: "Fermer bannières promos",
          hide_native_chat: "Réduire chat natif",
          hide_chat_emojis: "Masquer émojis du chat",
          ublock_name: "Bloqueur (uBlock)",
          ublock_title: "Ouvrir uBlock Origin",
          ublock_badge: "Ouvrir",
          video_quality: "Qualité vidéo préférée",
          quality_auto: "Auto",
          quality_max: "Maximale",
          prevent_auto_pause: "Empêcher pause automatique",
          disable_chapters: "Désactiver les chapitres",
          chat_memory_gc: "Nettoyage mémoire chat",
          keyboard_controls: "Raccourcis (A-S-D, Pavé num.)",
          block_av1: "Bloquer AV1 / Forcer H.264",
          audio_only: "Audio uniquement (Radio)",
          lock_elapsed_time: "Verrouiller temps écoulé",
          auto_update: "Mise à jour auto",
          sub_autoupdate: "Vérification automatique des mises à jour sur YouTube",
          check_update: "Vérifier mise à jour",
          btn_check: "Vérifier",
          author: "Auteur",
          report_bug: "Signaler bug / Retours",
          sub_report: "Signaler un problème ou suggérer une idée",
          btn_report: "Signaler",
          donate: "Soutenir l'auteur",
          sub_donate: "Offrez-moi un café pour encourager le projet",
          special_feature: "Fonctionnalité spéciale",
          toast_lang: "Langue changée : ",
          chat_tip_disabled: "Disponible uniquement pendant les streams avec chat",
          chat_tip_off: "Désactiver le chat",
          chat_tip_danmaku: "Commentaires défilants Danmaku",
          chat_tip_streamer: "Fenêtre flottante de streamer",
          btn_close: "Fermer",
          perf_paused: "En pause",
          perf_unsupported: "Non pris en charge",
          perf_measuring: "Mesure...",
          audio_only_active_title: "Lecture en mode audio uniquement",
          audio_only_active_sub: "Rendu vidéo désactivé pour économiser les ressources",
          sponsor_block: "SponsorBlock (Ignorer les sponsors)",
          sb_skipped: "Segment sponsorisé ignoré",
          sb_muted: "Segment sponsorisé coupé",
          cpu_tamer: "YouTube CPU Tamer (Alléger les minuteurs)"
        },
        de: {
          tab_layout: "Layout",
          tab_filter: "Filter",
          tab_player: "Player",
          tab_optimize: "Optimieren",
          tab_info: "Info",
          home_cols: "Spalten auf Startseite",
          premium_logo: "Premium Logo",
          unlock_live_dvr: "Live-Zurückspulen entsperren",
          auto_live_sync: "Automatisch Live bleiben",
          ambient_lighting: "Umgebungslicht (Ambilight)",
          script_language: "Oberflächensprache",
          live_chat: "Live-Chat",
          chat_off: "Aus",
          chat_danmaku: "Danmaku",
          chat_streamer: "Schwebend",
          hide_shorts: "Shorts ausblenden",
          hide_playables: "Spiele ausblenden",
          hide_members: "Mitglieder-Inhalte ausblenden",
          hide_community: "Community-Beiträge ausblenden",
          clean_search: "Suchwerbung entfernen",
          hide_explore: "Entdecken ausblenden",
          hide_shopping: "Shopping ausblenden",
          hide_mixes: "Mixe & Playlists ausblenden",
          hide_endscreen: "Abspannkarten ausblenden",
          hide_watermark: "Wasserzeichen ausblenden",
          auto_dismiss: "Promo-Banner schließen",
          hide_native_chat: "Natives Chatfenster einklappen",
          hide_chat_emojis: "Chat-Emojis ausblenden",
          ublock_name: "Werbeblocker (uBlock)",
          ublock_title: "uBlock Origin öffnen",
          ublock_badge: "Öffnen",
          video_quality: "Bevorzugte Videoqualität",
          quality_auto: "Automatisch",
          quality_max: "Maximal",
          prevent_auto_pause: "Auto-Pause verhindern",
          disable_chapters: "Videokapitel deaktivieren",
          chat_memory_gc: "Chat-Speicher bereinigen",
          keyboard_controls: "Tastenkürzel (A-S-D, Ziffernblock)",
          block_av1: "AV1 blockieren / H.264 erzwingen",
          audio_only: "Nur Audio (Radio)",
          lock_elapsed_time: "Verstrichene Zeit fixieren",
          auto_update: "Automatische Updates",
          sub_autoupdate: "Prüft automatisch auf Updates beim Laden von YouTube",
          check_update: "Auf Updates prüfen",
          btn_check: "Prüfen",
          author: "Entwickler",
          report_bug: "Fehler melden / Feedback",
          sub_report: "Probleme melden oder Ideen vorschlagen",
          btn_report: "Melden",
          donate: "Entwickler unterstützen",
          sub_donate: "Spende einen Kaffee zur Unterstützung",
          special_feature: "Besonderes Feature",
          toast_lang: "Sprache geändert: ",
          chat_tip_disabled: "Nur bei Livestreams mit Chat verfügbar",
          chat_tip_off: "Chat ausschalten",
          chat_tip_danmaku: "Horizontal fliegende Danmaku-Nachrichten",
          chat_tip_streamer: "Schwebendes Streamer-Chatfenster",
          btn_close: "Schließen",
          perf_paused: "Pausiert",
          perf_unsupported: "Nicht unterstützt",
          perf_measuring: "Wird gemessen...",
          audio_only_active_title: "Wiedergabe im Nur-Audio-Modus",
          audio_only_active_sub: "Videowiedergabe deaktiviert, um Ressourcen zu sparen",
          sponsor_block: "SponsorBlock (Sponsoren überspringen)",
          sb_skipped: "Sponsor-Abschnitt übersprungen",
          sb_muted: "Sponsor-Abschnitt stummgeschaltet",
          cpu_tamer: "YouTube CPU Tamer (Timer drosseln)"
        },
        ru: {
          tab_layout: "Интерфейс",
          tab_filter: "Фильтр",
          tab_player: "Плеер",
          tab_optimize: "Оптимизация",
          tab_info: "О скрипте",
          home_cols: "Колонки на главной",
          premium_logo: "Логотип Premium",
          unlock_live_dvr: "Разблокировать перемотку стрима",
          auto_live_sync: "Автосинхронизация прямого эфира",
          ambient_lighting: "Подсветка видео (Ambilight)",
          script_language: "Язык интерфейса",
          live_chat: "Чат трансляции",
          chat_off: "Выкл",
          chat_danmaku: "Бегущая строка",
          chat_streamer: "Плавающий",
          hide_shorts: "Скрыть Shorts",
          hide_playables: "Скрыть Игры",
          hide_members: "Скрыть видео для спонсоров",
          hide_community: "Скрыть записи сообщества",
          clean_search: "Очистить рекламу в поиске",
          hide_explore: "Скрыть Навигатор",
          hide_shopping: "Скрыть Покупки",
          hide_mixes: "Скрыть Миксы и плейлисты",
          hide_endscreen: "Скрыть конечные заставки",
          hide_watermark: "Скрыть водяной знак канала",
          auto_dismiss: "Закрывать промо-баннеры",
          hide_native_chat: "Сворачивать стандартный чат",
          hide_chat_emojis: "Скрыть эмодзи в чате",
          ublock_name: "Блокировщик (uBlock)",
          ublock_title: "Открыть uBlock Origin",
          ublock_badge: "Открыть",
          video_quality: "Предпочитаемое качество",
          quality_auto: "Авто",
          quality_max: "Максимальное",
          prevent_auto_pause: "Блокировать автопаузу",
          disable_chapters: "Отключить разделение на главы",
          chat_memory_gc: "Очистка памяти чата",
          keyboard_controls: "Горячие клавиши (A-S-D, Numpad)",
          block_av1: "Блокировать AV1 / Аппаратный H.264",
          audio_only: "Только звук (Радио)",
          lock_elapsed_time: "Фиксировать время просмотра",
          auto_update: "Автообновление",
          sub_autoupdate: "Автоматическая проверка обновлений при открытии YouTube",
          check_update: "Проверить обновления",
          btn_check: "Проверить",
          author: "Разработчик",
          report_bug: "Сообщить об ошибке / Отзыв",
          sub_report: "Сообщить о баге или предложить идею",
          btn_report: "Отчет",
          donate: "Поддержать автора",
          sub_donate: "Угостите автора кофе для поддержки проекта",
          special_feature: "Особая функция",
          toast_lang: "Язык изменен: ",
          chat_tip_disabled: "Доступно только во время стримов с чатом",
          chat_tip_off: "Отключить чат",
          chat_tip_danmaku: "Бегущие комментарии Данмаку",
          chat_tip_streamer: "Плавающее окно чата стримера",
          btn_close: "Закрыть",
          perf_paused: "Пауза",
          perf_unsupported: "Не поддерживается",
          perf_measuring: "Измерение...",
          audio_only_active_title: "Воспроизведение в режиме «Только звук»",
          audio_only_active_sub: "Видео отключено для экономии ресурсов",
          sponsor_block: "SponsorBlock (Пропуск спонсоров)",
          sb_skipped: "Спонсорский фрагмент пропущен",
          sb_muted: "Спонсорский фрагмент заглушён",
          cpu_tamer: "YouTube CPU Tamer (Снизить нагрузку таймеров)"
        },
        pt: {
          tab_layout: "Interface",
          tab_filter: "Filtros",
          tab_player: "Reprodutor",
          tab_optimize: "Otimizar",
          tab_info: "Sobre",
          home_cols: "Colunas da página inicial",
          premium_logo: "Logo Premium",
          unlock_live_dvr: "Desbloquear retrocesso ao vivo",
          auto_live_sync: "Sincronizar ao vivo",
          ambient_lighting: "Luz ambiente (Ambilight)",
          script_language: "Idioma da interface",
          live_chat: "Chat ao vivo",
          chat_off: "Desligado",
          chat_danmaku: "Danmaku",
          chat_streamer: "Flutuante",
          hide_shorts: "Ocultar Shorts",
          hide_playables: "Ocultar Jogos",
          hide_members: "Ocultar Membros",
          hide_community: "Ocultar Comunidade",
          clean_search: "Limpar anúncios de pesquisa",
          hide_explore: "Ocultar Explorar",
          hide_shopping: "Ocultar Compras",
          hide_mixes: "Ocultar Mixes e Playlists",
          hide_endscreen: "Ocultar telas finais",
          hide_watermark: "Ocultar marca d'água",
          auto_dismiss: "Fechar avisos promocionais",
          hide_native_chat: "Recolher chat padrão",
          hide_chat_emojis: "Ocultar emojis do chat",
          ublock_name: "Bloqueador (uBlock)",
          ublock_title: "Abrir uBlock Origin",
          ublock_badge: "Abrir",
          video_quality: "Qualidade de vídeo preferida",
          quality_auto: "Automático",
          quality_max: "Máxima",
          prevent_auto_pause: "Evitar pausa automática",
          disable_chapters: "Desativar capítulos do vídeo",
          chat_memory_gc: "Limpeza de memória do chat",
          keyboard_controls: "Atalhos (A-S-D, Teclado numérico)",
          block_av1: "Bloquear AV1 / Forçar H.264",
          audio_only: "Apenas áudio (Rádio)",
          lock_elapsed_time: "Fixar tempo decorrido",
          auto_update: "Atualização automática",
          sub_autoupdate: "Verifica atualizações automaticamente no YouTube",
          check_update: "Verificar atualizações",
          btn_check: "Verificar",
          author: "Autor",
          report_bug: "Relatar erro / Sugestões",
          sub_report: "Reportar problemas ou sugerir melhorias",
          btn_report: "Relatar",
          donate: "Apoiar o criador",
          sub_donate: "Pague-me um café para apoiar o desenvolvimento",
          special_feature: "Recurso especial em destaque",
          toast_lang: "Idioma alterado: ",
          chat_tip_disabled: "Disponível apenas em transmissões com chat",
          chat_tip_off: "Desativar chat",
          chat_tip_danmaku: "Comentários horizontais Danmaku",
          chat_tip_streamer: "Janela flutuante de streamer",
          btn_close: "Fechar",
          perf_paused: "Pausado",
          perf_unsupported: "Não suportado",
          perf_measuring: "Medindo...",
          audio_only_active_title: "Reproduzindo no modo Apenas áudio",
          audio_only_active_sub: "Vídeo desativado para economizar recursos",
          sponsor_block: "SponsorBlock (Pular patrocínios)",
          sb_skipped: "Trecho patrocinado ignorado",
          sb_muted: "Trecho patrocinado silenciado",
          cpu_tamer: "YouTube CPU Tamer (Reduzir timers)"
        },
        it: {
          tab_layout: "Interfaccia",
          tab_filter: "Filtri",
          tab_player: "Player",
          tab_optimize: "Ottimizza",
          tab_info: "Informazioni",
          home_cols: "Colonne home page",
          premium_logo: "Logo Premium",
          unlock_live_dvr: "Sblocca riavvolgimento live",
          auto_live_sync: "Sincronizzazione live automatica",
          ambient_lighting: "Luce ambientale (Ambilight)",
          script_language: "Lingua interfaccia",
          live_chat: "Live Chat",
          chat_off: "Off",
          chat_danmaku: "Danmaku",
          chat_streamer: "Fluttuante",
          hide_shorts: "Nascondi Shorts",
          hide_playables: "Nascondi Giochi",
          hide_members: "Nascondi Abbonati",
          hide_community: "Nascondi Post Community",
          clean_search: "Pulisci annunci di ricerca",
          hide_explore: "Nascondi Esplora",
          hide_shopping: "Nascondi Shopping",
          hide_mixes: "Nascondi Mix e Playlist",
          hide_endscreen: "Nascondi schermate finali",
          hide_watermark: "Nascondi filigrana canale",
          auto_dismiss: "Chiudi banner promozionali",
          hide_native_chat: "Riduci chat nativa",
          hide_chat_emojis: "Nascondi emoji della chat",
          ublock_name: "Blocco annunci (uBlock)",
          ublock_title: "Apri uBlock Origin",
          ublock_badge: "Apri",
          video_quality: "Qualità video preferita",
          quality_auto: "Automatico",
          quality_max: "Massima",
          prevent_auto_pause: "Previeni pausa automatica",
          disable_chapters: "Disattiva capitoli video",
          chat_memory_gc: "Pulizia memoria chat",
          keyboard_controls: "Scorciatoie (A-S-D, Tastierino)",
          block_av1: "Blocca AV1 / Forza H.264",
          audio_only: "Solo audio (Radio)",
          lock_elapsed_time: "Blocca tempo trascorso",
          auto_update: "Aggiornamento automatico",
          sub_autoupdate: "Verifica aggiornamenti automaticamente all'avvio",
          check_update: "Verifica aggiornamenti",
          btn_check: "Verifica",
          author: "Sviluppatore",
          report_bug: "Segnala bug / Suggerimenti",
          sub_report: "Segnala problemi o suggerisci idee",
          btn_report: "Segnala",
          donate: "Supporta l'autore",
          sub_donate: "Offrimi un caffè per sostenere lo sviluppo",
          special_feature: "Funzionalità speciale in primo piano",
          toast_lang: "Lingua modificata: ",
          chat_tip_disabled: "Disponibile solo durante live stream con chat",
          chat_tip_off: "Disattiva overlay chat",
          chat_tip_danmaku: "Messaggi Danmaku scorrevoli",
          chat_tip_streamer: "Finestra chat fluttuante",
          btn_close: "Chiudi",
          perf_paused: "In pausa",
          perf_unsupported: "Non supportato",
          perf_measuring: "Misurazione...",
          audio_only_active_title: "Riproduzione in modalità Solo audio",
          audio_only_active_sub: "Rendering video disattivato per risparmiare risorse",
          sponsor_block: "SponsorBlock (Salta sponsor)",
          sb_skipped: "Segmento sponsorizzato saltato",
          sb_muted: "Segmento sponsorizzato silenziato",
          cpu_tamer: "YouTube CPU Tamer (Riduci carico timer)"
        },
        id: {
          tab_layout: "Tampilan",
          tab_filter: "Filter",
          tab_player: "Pemutar",
          tab_optimize: "Optimasi",
          tab_info: "Tentang",
          home_cols: "Kolom beranda",
          premium_logo: "Logo Premium",
          unlock_live_dvr: "Buka mundur siaran langsung",
          auto_live_sync: "Sinkronisasi siaran langsung",
          ambient_lighting: "Pencahayaan sekitar (Ambilight)",
          script_language: "Bahasa antarmuka",
          live_chat: "Live Chat",
          chat_off: "Mati",
          chat_danmaku: "Danmaku",
          chat_streamer: "Melayang",
          hide_shorts: "Sembunyikan Shorts",
          hide_playables: "Sembunyikan Game",
          hide_members: "Sembunyikan Khusus Member",
          hide_community: "Sembunyikan Postingan",
          clean_search: "Bersihkan iklan pencarian",
          hide_explore: "Sembunyikan Jelajahi",
          hide_shopping: "Sembunyikan Belanja",
          hide_mixes: "Sembunyikan Campuran & Playlist",
          hide_endscreen: "Sembunyikan kartu akhir",
          hide_watermark: "Sembunyikan watermark channel",
          auto_dismiss: "Tutup banner promo otomatis",
          hide_native_chat: "Tutup chat bawaan",
          hide_chat_emojis: "Sembunyikan emoji chat",
          ublock_name: "Pemblokir iklan (uBlock)",
          ublock_title: "Buka uBlock Origin",
          ublock_badge: "Buka",
          video_quality: "Kualitas video pilihan",
          quality_auto: "Otomatis",
          quality_max: "Tertinggi",
          prevent_auto_pause: "Cegah jeda otomatis",
          disable_chapters: "Nonaktifkan bab video",
          chat_memory_gc: "Bersihkan RAM live chat",
          keyboard_controls: "Pintasan (A-S-D, Numpad)",
          block_av1: "Blokir AV1 / Paksa H.264",
          audio_only: "Mode audio saja (Radio)",
          lock_elapsed_time: "Kunci tampilan durasi",
          auto_update: "Pembaruan otomatis",
          sub_autoupdate: "Cek pembaruan otomatis saat membuka YouTube",
          check_update: "Cek pembaruan",
          btn_check: "Cek",
          author: "Pengembang",
          report_bug: "Laporkan bug / Masukan",
          sub_report: "Laporkan kendala atau ajukan ide",
          btn_report: "Lapor",
          donate: "Dukung pengembang",
          sub_donate: "Beri kopi untuk mendukung pengembangan",
          special_feature: "Fitur unggulan istimewa",
          toast_lang: "Bahasa diubah: ",
          chat_tip_disabled: "Hanya tersedia saat siaran langsung dengan chat",
          chat_tip_off: "Matikan tampilan chat",
          chat_tip_danmaku: "Komentar melayang horizontal Danmaku",
          chat_tip_streamer: "Jendela chat melayang gaya streamer",
          btn_close: "Tutup",
          perf_paused: "Dijeda",
          perf_unsupported: "Tidak didukung",
          perf_measuring: "Mengukur...",
          audio_only_active_title: "Memutar dalam Mode Audio Saja",
          audio_only_active_sub: "Render video dimatikan untuk menghemat sumber daya",
          sponsor_block: "SponsorBlock (Lewati Sponsor)",
          sb_skipped: "Segmen sponsor dilewati",
          sb_muted: "Segmen sponsor dibisukan",
          cpu_tamer: "YouTube CPU Tamer (Hemat Timer)"
        },
        th: {
          tab_layout: "หน้าตา",
          tab_filter: "ตัวกรอง",
          tab_player: "เครื่องเล่น",
          tab_optimize: "เพิ่มประสิทธิภาพ",
          tab_info: "เกี่ยวกับ",
          home_cols: "จำนวนคอลัมน์หน้าแรก",
          premium_logo: "โลโก้ Premium",
          unlock_live_dvr: "ปลดล็อกกรอไลฟ์สตรีม",
          auto_live_sync: "ซิงค์สดอัตโนมัติ",
          ambient_lighting: "แสงรอบข้าง (Ambilight)",
          script_language: "ภาษาของสคริปต์",
          live_chat: "แชทสด",
          chat_off: "ปิด",
          chat_danmaku: "วิ่งผ่านจอ",
          chat_streamer: "ลอยตัว",
          hide_shorts: "ซ่อน Shorts",
          hide_playables: "ซ่อนเกม",
          hide_members: "ซ่อนเฉพาะสมาชิก",
          hide_community: "ซ่อนโพสต์ชุมชน",
          clean_search: "ล้างโฆษณาการค้นหา",
          hide_explore: "ซ่อนแถบสำรวจ",
          hide_shopping: "ซ่อนแถบช้อปปิ้ง",
          hide_mixes: "ซ่อนมิกซ์และเพลย์ลิสต์",
          hide_endscreen: "ซ่อนการ์ดตอนท้าย",
          hide_watermark: "ซ่อนลายน้ำช่อง",
          auto_dismiss: "ปิดแบนเนอร์โปรโมชันอัตโนมัติ",
          hide_native_chat: "ย่อแชทเริ่มต้นอัตโนมัติ",
          hide_chat_emojis: "ซ่อนอิโมจิในแชท",
          ublock_name: "ตัวบล็อกโฆษณา (uBlock)",
          ublock_title: "เปิดหน้า uBlock Origin",
          ublock_badge: "เปิด",
          video_quality: "คุณภาพวิดีโอที่ต้องการ",
          quality_auto: "อัตโนมัติ",
          quality_max: "สูงสุด",
          prevent_auto_pause: "ป้องกันการหยุดวิดีโออัตโนมัติ",
          disable_chapters: "ปิดการแบ่งช่วงวิดีโอ",
          chat_memory_gc: "ล้างแรมประวัติแชท",
          keyboard_controls: "ปุ่มลัด (A-S-D, แป้นตัวเลข)",
          block_av1: "บล็อก AV1 / บังคับใช้ H.264",
          audio_only: "โหมดฟังเสียงเท่านั้น (วิทยุ)",
          lock_elapsed_time: "ตรึงเวลาที่เล่นไปแล้ว",
          auto_update: "อัปเดตอัตโนมัติ",
          sub_autoupdate: "ตรวจสอบเวอร์ชันใหม่อัตโนมัติเมื่อเข้า YouTube",
          check_update: "ตรวจหาอัปเดต",
          btn_check: "ตรวจหา",
          author: "ผู้พัฒนา",
          report_bug: "รายงานปัญหา / ข้อเสนอแนะ",
          sub_report: "แจ้งข้อผิดพลาดหรือเสนอแนะฟีเจอร์",
          btn_report: "รายงาน",
          donate: "สนับสนุนผู้พัฒนา",
          sub_donate: "เลี้ยงกาแฟเพื่อสนับสนุนการพัฒนา",
          special_feature: "ฟีเจอร์พิเศษโดดเด่น",
          toast_lang: "เปลี่ยนภาษาแล้ว: ",
          chat_tip_disabled: "ใช้ได้เฉพาะไลฟ์สตรีมที่มีแชทเท่านั้น",
          chat_tip_off: "ปิดการแสดงผลแชท",
          chat_tip_danmaku: "ข้อความวิ่งข้ามหน้าจอแบบดันมาคุ",
          chat_tip_streamer: "หน้าต่างแชทลอยสไตล์สตรีมเมอร์",
          btn_close: "ปิด",
          perf_paused: "หยุดชั่วคราว",
          perf_unsupported: "ไม่รองรับ",
          perf_measuring: "กำลังวัด...",
          audio_only_active_title: "กำลังเล่นในโหมดเสียงเท่านั้น",
          audio_only_active_sub: "ปิดการแสดงผลวิดีโอเพื่อประหยัดทรัพยากร",
          sponsor_block: "SponsorBlock (ข้ามช่วงสปอนเซอร์)",
          sb_skipped: "ข้ามช่วงสปอนเซอร์แล้ว",
          sb_muted: "ปิดเสียงช่วงสปอนเซอร์แล้ว",
          cpu_tamer: "YouTube CPU Tamer (ลดภาระไทเมอร์)"
        },
        hi: {
          tab_layout: "इंटरफ़ेस",
          tab_filter: "फ़िल्टर",
          tab_player: "प्लेयर",
          tab_optimize: "अनुकूलन",
          tab_info: "जानकारी",
          home_cols: "होम ग्रिड कॉलम",
          premium_logo: "प्रीमियम लोगो",
          unlock_live_dvr: "लाइव रिवाइंड अनलॉक करें",
          auto_live_sync: "ऑटो लाइव सिंक",
          ambient_lighting: "एम्बिएंट लाइट (Ambilight)",
          script_language: "इंटरफ़ेस भाषा",
          live_chat: "लाइव चैट",
          chat_off: "बंद",
          chat_danmaku: "दानमाकू",
          chat_streamer: "फ़्लोटिंग",
          hide_shorts: "Shorts छुपाएं",
          hide_playables: "गेम्स छुपाएं",
          hide_members: "केवल सदस्य वीडियो छुपाएं",
          hide_community: "कम्युनिटी पोस्ट छुपाएं",
          clean_search: "खोज विज्ञापन साफ़ करें",
          hide_explore: "एक्सप्लोर छुपाएं",
          hide_shopping: "शॉपिंग छुपाएं",
          hide_mixes: "मिक्स और प्लेलिस्ट छुपाएं",
          hide_endscreen: "एंडस्क्रीन कार्ड छुपाएं",
          hide_watermark: "वॉटरमार्क छुपाएं",
          auto_dismiss: "प्रोमो बैनर स्वतः बंद करें",
          hide_native_chat: "मूल चैट स्वतः बंद करें",
          hide_chat_emojis: "चैट इमोजी छुपाएं",
          ublock_name: "विज्ञापन अवरोधक (uBlock)",
          ublock_title: "uBlock Origin खोलें",
          ublock_badge: "खोलें",
          video_quality: "पसंदीदा वीडियो गुणवत्ता",
          quality_auto: "स्वतः",
          quality_max: "सर्वोच्च",
          prevent_auto_pause: "स्वतः पॉज़ रोकें",
          disable_chapters: "वीडियो अध्याय बंद करें",
          chat_memory_gc: "चैट मेमोरी साफ़ करें",
          keyboard_controls: "शॉर्टकट (A-S-D, नम्पैड)",
          block_av1: "AV1 ब्लॉक करें / H.264 लागू करें",
          audio_only: "केवल ऑडियो मोड (रेडियो)",
          lock_elapsed_time: "बीता हुआ समय स्थिर रखें",
          auto_update: "स्वतः अपडेट",
          sub_autoupdate: "YouTube पर स्वतः नए संस्करण की जांच करें",
          check_update: "अपडेट जांचें",
          btn_check: "जांचें",
          author: "डेवलपर",
          report_bug: "बग रिपोर्ट / प्रतिक्रिया",
          sub_report: "समस्या की रिपोर्ट करें या विचार साझा करें",
          btn_report: "रिपोर्ट",
          donate: "सपोर्ट करें",
          sub_donate: "विकास में सहयोग के लिए कॉफी भेंट करें",
          special_feature: "विशेष चुनिंदा सुविधा",
          toast_lang: "भाषा बदल दी गई: ",
          chat_tip_disabled: "केवल लाइव स्ट्रीम या चैट वाले वीडियो में उपलब्ध",
          chat_tip_off: "चैट ओवरले बंद करें",
          chat_tip_danmaku: "क्षैतिज उड़ती हुई टिप्पणियाँ",
          chat_tip_streamer: "स्ट्रीमर फ्लोटिंग चैट विंडो",
          btn_close: "बंद करें",
          perf_paused: "रुका हुआ",
          perf_unsupported: "समर्थित नहीं",
          perf_measuring: "मापा जा रहा है...",
          audio_only_active_title: "केवल ऑडियो मोड में चल रहा है",
          audio_only_active_sub: "संसाधन बचाने के लिए वीडियो बंद है",
          sponsor_block: "SponsorBlock (स्पॉन्सर छोड़ें)",
          sb_skipped: "स्पॉन्सर भाग छोड़ा गया",
          sb_muted: "स्पॉन्सर भाग म्यूट किया गया",
          cpu_tamer: "YouTube CPU Tamer (टाइमर लोड कम करें)"
        },
        ar: {
          tab_layout: "الواجهة",
          tab_filter: "التصفية",
          tab_player: "المشغل",
          tab_optimize: "التحسين",
          tab_info: "حول",
          home_cols: "أعمدة الصفحة الرئيسية",
          premium_logo: "شعار Premium",
          unlock_live_dvr: "فتح ترجيع البث المباشر",
          auto_live_sync: "مزامنة البث المباشر تلقائياً",
          ambient_lighting: "الإضاءة المحيطية (Ambilight)",
          script_language: "لغة الواجهة",
          live_chat: "الدردشة المباشرة",
          chat_off: "إيقاف",
          chat_danmaku: "دانماكو",
          chat_streamer: "عائم",
          hide_shorts: "إخفاء Shorts",
          hide_playables: "إخفاء الألعاب",
          hide_members: "إخفاء فيديوهات الأعضاء فقط",
          hide_community: "إخفاء منشورات المنتدى",
          clean_search: "تنظيف إعلانات البحث",
          hide_explore: "إخفاء الاستكشاف",
          hide_shopping: "إخفاء التسوق",
          hide_mixes: "إخفاء الخلطات وقوائم التشغيل",
          hide_endscreen: "إخفاء بطاقات النهاية",
          hide_watermark: "إخفاء العلامة المائية للقناة",
          auto_dismiss: "إغلاق الإعلانات الترويجية تلقائياً",
          hide_native_chat: "طي الدردشة الأصلية تلقائياً",
          hide_chat_emojis: "إخفاء الرموز التعبيرية في الدردشة",
          ublock_name: "مانع الإعلانات (uBlock)",
          ublock_title: "فتح uBlock Origin",
          ublock_badge: "فتح",
          video_quality: "جودة الفيديو المفضلة",
          quality_auto: "تلقائي",
          quality_max: "الأعلى",
          prevent_auto_pause: "منع الإيقاف التلقائي",
          disable_chapters: "تعطيل تقسيم فصول الفيديو",
          chat_memory_gc: "تنظيف ذاكرة الدردشة",
          keyboard_controls: "اختصارات (A-S-D، لوحة الأرقام)",
          block_av1: "حظر AV1 / فرض H.264",
          audio_only: "وضع الصوت فقط (راديو)",
          lock_elapsed_time: "تثبيت عرض الوقت المنقضي",
          auto_update: "تحديث تلقائي",
          sub_autoupdate: "فحص التحديثات تلقائياً عند فتح YouTube",
          check_update: "التحقق من التحديثات",
          btn_check: "فحص",
          author: "المطور",
          report_bug: "الإبلاغ عن خطأ / اقتراحات",
          sub_report: "أبلغ عن خطأ أو اقترح ميزة جديدة",
          btn_report: "إبلاغ",
          donate: "دعم المطور",
          sub_donate: "تبرع بكوب قهوة لدعم استمرار التطوير",
          special_feature: "ميزة خاصة ومميزة",
          toast_lang: "تم تغيير اللغة: ",
          chat_tip_disabled: "متاح فقط أثناء البث المباشر الذي يحتوي على دردشة",
          chat_tip_off: "إيقاف الدردشة",
          chat_tip_danmaku: "تعليقات طائرة أفقية دانماكو",
          chat_tip_streamer: "نافذة دردشة عائمة للمذيعين",
          btn_close: "إغلاق",
          perf_paused: "متوقف مؤقتاً",
          perf_unsupported: "غير مدعوم",
          perf_measuring: "جاري القياس...",
          audio_only_active_title: "التشغيل في وضع الصوت فقط",
          audio_only_active_sub: "تم إيقاف عرض الفيديو لتوفير الموارد",
          sponsor_block: "SponsorBlock (تخطي الرعاة)",
          sb_skipped: "تم تخطي المقطع الدعائي",
          sb_muted: "تم كتم صوت المقطع الدعائي",
          cpu_tamer: "YouTube CPU Tamer (تخفيف المؤقتات)"
        },
        tr: {
          tab_layout: "Arayüz",
          tab_filter: "Filtre",
          tab_player: "Oynatıcı",
          tab_optimize: "Optimizasyon",
          tab_info: "Hakkında",
          home_cols: "Ana Sayfa Sütunları",
          premium_logo: "Premium Logosu",
          unlock_live_dvr: "Canlı Yayını Geri Sarmayı Aç",
          auto_live_sync: "Otomatik Canlı Senkronizasyon",
          ambient_lighting: "Ortam Işığı (Ambilight)",
          script_language: "Arayüz Dili",
          live_chat: "Canlı Sohbet",
          chat_off: "Kapalı",
          chat_danmaku: "Kayan Yazı",
          chat_streamer: "Kayan Pencere",
          hide_shorts: "Shorts'ları Gizle",
          hide_playables: "Oyunları Gizle",
          hide_members: "Üyelere Özel İçerikleri Gizle",
          hide_community: "Topluluk Gönderilerini Gizle",
          clean_search: "Arama Reklamlarını Temizle",
          hide_explore: "Keşfet Raflarını Gizle",
          hide_shopping: "Alışveriş Raflarını Gizle",
          hide_mixes: "Karışımları ve Oynatma Listelerini Gizle",
          hide_endscreen: "Bitiş Kartlarını Gizle",
          hide_watermark: "Kanal Filigranını Gizle",
          auto_dismiss: "Promosyon Bildirimlerini Kapat",
          hide_native_chat: "Yerel Sohbeti Daralt",
          hide_chat_emojis: "Sohbet Emojilerini Gizle",
          ublock_name: "Reklam Engelleyici (uBlock)",
          ublock_title: "uBlock Origin'i Aç",
          ublock_badge: "Aç",
          video_quality: "Tercih Edilen Kalite",
          quality_auto: "Otomatik",
          quality_max: "En Yüksek",
          prevent_auto_pause: "Otomatik Duraklatmayı Engelle",
          disable_chapters: "Video bölümlerini kapat",
          chat_memory_gc: "Sohbet Belleğini Temizle",
          keyboard_controls: "Kısayollar (A-S-D, Numpad)",
          block_av1: "AV1 Engelle / H.264 Zorla",
          audio_only: "Yalnızca Ses Modu (Radyo)",
          lock_elapsed_time: "Geçen Süreyi Sabitle",
          auto_update: "Otomatik Güncelleme",
          sub_autoupdate: "YouTube açıldığında güncellemeleri otomatik kontrol et",
          check_update: "Güncellemeleri Denetle",
          btn_check: "Denetle",
          author: "Geliştirici",
          report_bug: "Hata Bildir / Geri Bildirim",
          sub_report: "Hata bildirin veya yeni fikirler önerin",
          btn_report: "Bildir",
          donate: "Geliştiriciye Destek Ol",
          sub_donate: "Geliştirmeyi desteklemek için bir kahve ısmarla",
          special_feature: "Öne çıkan özel yetenek",
          toast_lang: "Dil değiştirildi: ",
          chat_tip_disabled: "Yalnızca sohbet içeren canlı yayınlarda kullanılabilir",
          chat_tip_off: "Sohbet katmanını kapat",
          chat_tip_danmaku: "Ekranda kayan Danmaku yorumları",
          chat_tip_streamer: "Yayıncı tarzı kayan sohbet penceresi",
          btn_close: "Kapat",
          perf_paused: "Duraklatıldı",
          perf_unsupported: "Desteklenmiyor",
          perf_measuring: "Ölçülüyor...",
          audio_only_active_title: "Yalnızca Ses Modunda Oynatılıyor",
          audio_only_active_sub: "Kaynak tasarrufu için video kapatıldı",
          sponsor_block: "SponsorBlock (Sponsorları Atla)",
          sb_skipped: "Sponsorlu bölüm atlandı",
          sb_muted: "Sponsorlu bölüm sessize alındı",
          cpu_tamer: "YouTube CPU Tamer (Zamanlayıcı Yükünü Azalt)"
        },
        pl: {
          tab_layout: "Interfejs",
          tab_filter: "Filtry",
          tab_player: "Odtwarzacz",
          tab_optimize: "Optymalizacja",
          tab_info: "O skrypcie",
          home_cols: "Kolumny na stronie głównej",
          premium_logo: "Logo Premium",
          unlock_live_dvr: "Odblokuj przewijanie transmisji",
          auto_live_sync: "Automatyczna synchronizacja live",
          ambient_lighting: "Światło otoczenia (Ambilight)",
          script_language: "Język interfejsu",
          live_chat: "Czat na żywo",
          chat_off: "Wyłączony",
          chat_danmaku: "Danmaku",
          chat_streamer: "Pływający",
          hide_shorts: "Ukryj Shorts",
          hide_playables: "Ukryj Gry",
          hide_members: "Ukryj filmy dla wspierających",
          hide_community: "Ukryj posty społeczności",
          clean_search: "Usuń reklamy z wyszukiwania",
          hide_explore: "Ukryj Odkrywaj",
          hide_shopping: "Ukryj Zakupy",
          hide_mixes: "Ukryj Miksy i playlisty",
          hide_endscreen: "Ukryj ekrany końcowe",
          hide_watermark: "Ukryj znak wodny kanału",
          auto_dismiss: "Zamykaj banery promocyjne",
          hide_native_chat: "Zwiń domyślny czat",
          hide_chat_emojis: "Ukryj emoji na czacie",
          ublock_name: "Bloker reklam (uBlock)",
          ublock_title: "Otwórz uBlock Origin",
          ublock_badge: "Otwórz",
          video_quality: "Preferowana jakość wideo",
          quality_auto: "Automatyczna",
          quality_max: "Najwyższa",
          prevent_auto_pause: "Blokuj automatyczne zatrzymywanie",
          disable_chapters: "Wyłącz podział na rozdziały",
          chat_memory_gc: "Czyszczenie pamięci RAM czatu",
          keyboard_controls: "Skróty (A-S-D, klawiatura numeryczna)",
          block_av1: "Blokuj AV1 / Wymuś H.264",
          audio_only: "Tylko dźwięk (Radio)",
          lock_elapsed_time: "Zablokuj wyświetlanie czasu",
          auto_update: "Automatyczna aktualizacja",
          sub_autoupdate: "Automatycznie sprawdza aktualizacje na YouTube",
          check_update: "Sprawdź aktualizacje",
          btn_check: "Sprawdź",
          author: "Autor",
          report_bug: "Zgłoś błąd / Opinie",
          sub_report: "Zgłoś problem lub zaproponuj pomysł",
          btn_report: "Zgłoś",
          donate: "Wesprzyj autora",
          sub_donate: "Postaw kawę, aby wesprzeć rozwój projektu",
          special_feature: "Wyróżniona funkcja specjalna",
          toast_lang: "Zmieniono język: ",
          chat_tip_disabled: "Dostępne tylko podczas transmisji z czatem",
          chat_tip_off: "Wyłącz czat na wideo",
          chat_tip_danmaku: "Latające komentarze Danmaku",
          chat_tip_streamer: "Pływające okno czatu streamera",
          btn_close: "Zamknij",
          perf_paused: "Wstrzymano",
          perf_unsupported: "Nieobsługiwane",
          perf_measuring: "Pomiar...",
          audio_only_active_title: "Odtwarzanie w trybie Tylko dźwięk",
          audio_only_active_sub: "Wyłączono obraz, aby oszczędzać zasoby",
          sponsor_block: "SponsorBlock (Pomijaj sponsorów)",
          sb_skipped: "Pominięto fragment sponsorowany",
          sb_muted: "Wyciszono fragment sponsorowany",
          cpu_tamer: "YouTube CPU Tamer (Odciążenie timerów)"
        },
        nl: {
          tab_layout: "Interface",
          tab_filter: "Filters",
          tab_player: "Speler",
          tab_optimize: "Optimalisatie",
          tab_info: "Over",
          home_cols: "Kolommen startpagina",
          premium_logo: "Premium Logo",
          unlock_live_dvr: "Live terugspoelen ontgrendelen",
          auto_live_sync: "Automatisch live synchroniseren",
          ambient_lighting: "Omgevingsverlichting (Ambilight)",
          script_language: "Interfacetaal",
          live_chat: "Live Chat",
          chat_off: "Uit",
          chat_danmaku: "Danmaku",
          chat_streamer: "Zwevend",
          hide_shorts: "Shorts verbergen",
          hide_playables: "Games verbergen",
          hide_members: "Alleen voor leden verbergen",
          hide_community: "Community-berichten verbergen",
          clean_search: "Zoekadvertenties opschonen",
          hide_explore: "Verkennen verbergen",
          hide_shopping: "Shopping verbergen",
          hide_mixes: "Mixen & afspeellijsten verbergen",
          hide_endscreen: "Eindschermen verbergen",
          hide_watermark: "Kanaalwatermerk verbergen",
          auto_dismiss: "Promotiebanners sluiten",
          hide_native_chat: "Standaardchat inklappen",
          hide_chat_emojis: "Chat-emoji's verbergen",
          ublock_name: "Advertentieblokkering (uBlock)",
          ublock_title: "Open uBlock Origin",
          ublock_badge: "Openen",
          video_quality: "Voorkeurskwaliteit",
          quality_auto: "Automatisch",
          quality_max: "Hoogste",
          prevent_auto_pause: "Automatisch pauzeren voorkomen",
          disable_chapters: "Videohoofdstukken uitschakelen",
          chat_memory_gc: "Chatgeheugen opschonen",
          keyboard_controls: "Sneltoetsen (A-S-D, numeriek blok)",
          block_av1: "AV1 blokkeren / H.264 forceren",
          audio_only: "Alleen audio (Radio)",
          lock_elapsed_time: "Verstreken tijd vastzetten",
          auto_update: "Automatisch bijwerken",
          sub_autoupdate: "Controleert automatisch op updates bij openen",
          check_update: "Controleren op updates",
          btn_check: "Controleren",
          author: "Ontwikkelaar",
          report_bug: "Bug melden / Feedback",
          sub_report: "Meld een probleem of stel een idee voor",
          btn_report: "Melden",
          donate: "Ondersteun ontwikkelaar",
          sub_donate: "Koop een koffie om de ontwikkeling te steunen",
          special_feature: "Uitgelichte speciale functie",
          toast_lang: "Taal gewijzigd: ",
          chat_tip_disabled: "Alleen beschikbaar tijdens livestreams met chat",
          chat_tip_off: "Chatoverlay uitschakelen",
          chat_tip_danmaku: "Horizontaal vliegende Danmaku-opmerkingen",
          chat_tip_streamer: "Zwevend streamervenster",
          btn_close: "Sluiten",
          perf_paused: "Gepauzeerd",
          perf_unsupported: "Niet ondersteund",
          perf_measuring: "Meten...",
          audio_only_active_title: "Afspelen in Alleen-audio-modus",
          audio_only_active_sub: "Videoweergave uitgeschakeld om resources te besparen",
          sponsor_block: "SponsorBlock (Sponsors overslaan)",
          sb_skipped: "Gesponsord segment overgeslagen",
          sb_muted: "Gesponsord segment gedempt",
          cpu_tamer: "YouTube CPU Tamer (Timers verlichten)"
        },
        fil: {
          tab_layout: "Hitsura",
          tab_filter: "Filter",
          tab_player: "Player",
          tab_subtitles: "Subtitles",
          tab_optimize: "Optimize",
          tab_info: "Tungkol",
          home_cols: "Mga Kolum sa Home",
          premium_logo: "Logo ng Premium",
          unlock_live_dvr: "I-unlock ang Live Rewind",
          auto_live_sync: "Auto Live Sync",
          ambient_lighting: "Ambient Light (Ambilight)",
          script_language: "Wika ng Interface",
          live_chat: "Live Chat",
          chat_off: "Patay",
          chat_danmaku: "Danmaku",
          chat_streamer: "Lumulutang",
          hide_shorts: "Itago ang Shorts",
          hide_playables: "Itago ang Mga Laro",
          hide_members: "Itago ang Para sa Miyembro Lamang",
          hide_community: "Itago ang Mga Post sa Komunidad",
          clean_search: "Linisin ang Ads sa Paghahanap",
          hide_explore: "Itago ang Explore",
          hide_shopping: "Itago ang Shopping",
          hide_mixes: "Itago ang Mga Mix at Playlist",
          hide_endscreen: "Itago ang Endscreen Cards",
          hide_watermark: "Itago ang Watermark ng Channel",
          auto_dismiss: "Isara ang Promo Banners",
          hide_native_chat: "I-collapse ang Default Chat",
          hide_chat_emojis: "Itago ang Emojis sa Chat",
          ublock_name: "Adblocker (uBlock)",
          ublock_title: "Buksan ang uBlock Origin",
          ublock_badge: "Buksan",
          video_quality: "Gustong Kalidad ng Video",
          quality_auto: "Awtomatiko",
          quality_max: "Pinakamataas",
          prevent_auto_pause: "Pigilan ang Auto-Pause",
          disable_chapters: "I-off ang mga kabanata ng video",
          chat_memory_gc: "Linisin ang RAM ng Chat",
          keyboard_controls: "Mga Shortcut (A-S-D, Numpad)",
          block_av1: "I-block ang AV1 / Pilitin ang H.264",
          audio_only: "Audio Lamang (Radyo)",
          lock_elapsed_time: "I-lock ang Lumipas na Oras",
          auto_update: "Awtomatikong Update",
          sub_autoupdate: "Awtomatikong sumusuri ng updates pagbukas ng YouTube",
          check_update: "Suriin ang Updates",
          btn_check: "Suriin",
          author: "May-akda",
          report_bug: "Mag-ulat ng Bug / Feedback",
          sub_report: "I-ulat ang problema o magmungkahi ng ideya",
          btn_report: "I-ulat",
          donate: "Suportahan ang May-akda",
          sub_donate: "Bumili ng kape para suportahan ang pag-develop",
          special_feature: "Espesyal na itinatampok na feature",
          toast_lang: "Pinalitan ang wika: ",
          chat_tip_disabled: "Magagamit lamang sa mga Live Stream na may chat",
          chat_tip_off: "I-off ang chat overlay",
          chat_tip_danmaku: "Pahalang na lumilipad na komento (Danmaku)",
          chat_tip_streamer: "Lumulutang na window ng chat",
          btn_close: "Isara",
          perf_paused: "Naka-pause",
          perf_unsupported: "Hindi suportado",
          perf_measuring: "Sinusukat...",
          audio_only_active_title: "Nagpe-play sa Audio-Only Mode",
          audio_only_active_sub: "Pinatay ang video upang makatipid ng resources",
          sponsor_block: "SponsorBlock (Laktawan ang Sponsor)",
          sb_skipped: "Nilaktawan ang sponsor segment",
          sb_muted: "Na-mute ang sponsor segment",
          cpu_tamer: "YouTube CPU Tamer (Bawasan ang Timers)"
        }
      };
      EXTRA_I18N = {
        vi: {
          script_language: "Ngôn ngữ",
          tab_subtitles: "Phụ đề",
          sub_source_lang: "Phụ đề gốc (YouTube)",
          sub_target_lang: "Dịch sang ngôn ngữ",
          sub_no_tracks: "Video chưa có phụ đề gốc",
          sub_speech_unsupported: "Cần Chrome 135+ (chưa có phụ đề)",
          sub_btn_translate: "Dịch toàn bộ",
          sub_btn_live_listen: "Nghe & Dịch trực tiếp",
          sub_btn_stop: "Tắt",
          sub_display_mode: "Kiểu hiển thị",
          sub_mode_replace: "Đè bản gốc",
          sub_mode_dual: "Song ngữ",
          sub_status_fetching: "Đang nạp phụ đề...",
          sub_status_translating: "Đang dịch: ",
          sub_status_ready: "Đã dịch xong",
          sub_status_live: "Đang dịch Live...",
          sub_status_error: "Lỗi dịch, thử lại",
          api_title: "Cấu hình API",
          api_provider_off: "Tắt",
          api_provider_custom: "Tùy chỉnh",
          api_show: "Hiện",
          api_hide: "Ẩn",
          api_test: "Kiểm tra",
          api_valid: "Hợp lệ ✓",
          api_invalid: "Lỗi ✕"
        },
        en: {
          script_language: "Language",
          tab_subtitles: "Subtitles",
          sub_source_lang: "Source Subtitles",
          sub_target_lang: "Translate To",
          sub_no_tracks: "No captions available",
          sub_speech_unsupported: "Requires Chrome 135+ (no captions)",
          sub_btn_translate: "Translate All",
          sub_btn_live_listen: "Listen & Translate Live",
          sub_btn_stop: "Stop",
          sub_display_mode: "Display Mode",
          sub_mode_replace: "Replace",
          sub_mode_dual: "Bilingual",
          sub_status_fetching: "Loading captions...",
          sub_status_translating: "Translating: ",
          sub_status_ready: "Translated",
          sub_status_live: "Live translating...",
          sub_status_error: "Failed, retry",
          api_title: "API Settings",
          api_provider_off: "Off",
          api_provider_custom: "Custom",
          api_show: "Show",
          api_hide: "Hide",
          api_test: "Test",
          api_valid: "Valid ✓",
          api_invalid: "Error ✕"
        },
        ja: {
          script_language: "言語",
          tab_subtitles: "字幕",
          sub_source_lang: "元の字幕",
          sub_target_lang: "翻訳先言語",
          sub_no_tracks: "字幕がありません",
          sub_speech_unsupported: "Chrome 135以降が必要（字幕なし）",
          sub_btn_translate: "すべて翻訳",
          sub_btn_live_listen: "音声認識・ライブ翻訳",
          sub_btn_stop: "停止",
          sub_display_mode: "表示モード",
          sub_mode_replace: "置換",
          sub_mode_dual: "二言語",
          sub_status_fetching: "字幕を取得中...",
          sub_status_translating: "翻訳中: ",
          sub_status_ready: "翻訳完了",
          sub_status_live: "ライブ翻訳中...",
          sub_status_error: "エラー・再試行",
          api_title: "API設定",
          api_provider_off: "オフ",
          api_provider_custom: "カスタム",
          api_show: "表示",
          api_hide: "隠す",
          api_test: "テスト",
          api_valid: "有効 ✓",
          api_invalid: "エラー ✕"
        },
        ko: {
          script_language: "언어",
          tab_subtitles: "자막",
          sub_source_lang: "원본 자막",
          sub_target_lang: "번역 언어",
          sub_no_tracks: "자막 없음",
          sub_speech_unsupported: "Chrome 135+ 필요 (자막 없음)",
          sub_btn_translate: "전체 번역",
          sub_btn_live_listen: "음성 인식 및 실시간 번역",
          sub_btn_stop: "중지",
          sub_display_mode: "표시 모드",
          sub_mode_replace: "대체",
          sub_mode_dual: "이중 자막",
          sub_status_fetching: "자막 불러오는 중...",
          sub_status_translating: "번역 중: ",
          sub_status_ready: "번역 완료",
          sub_status_live: "실시간 번역 중...",
          sub_status_error: "오류, 재시도",
          api_title: "API 설정",
          api_provider_off: "끄기",
          api_provider_custom: "사용자 지정",
          api_show: "보기",
          api_hide: "숨기기",
          api_test: "테스트",
          api_valid: "유효 ✓",
          api_invalid: "오류 ✕"
        },
        "zh-CN": {
          script_language: "语言",
          tab_subtitles: "字幕",
          sub_source_lang: "原始字幕",
          sub_target_lang: "翻译目标",
          sub_no_tracks: "暂无可用字幕",
          sub_speech_unsupported: "需 Chrome 135+（无原字幕）",
          sub_btn_translate: "全部翻译",
          sub_btn_live_listen: "听音实时翻译",
          sub_btn_stop: "停止",
          sub_display_mode: "显示模式",
          sub_mode_replace: "替换原字幕",
          sub_mode_dual: "双语",
          sub_status_fetching: "加载字幕中...",
          sub_status_translating: "翻译中: ",
          sub_status_ready: "翻译完成",
          sub_status_live: "实时翻译中...",
          sub_status_error: "失败，重试",
          api_title: "API 设置",
          api_provider_off: "关闭",
          api_provider_custom: "自定义",
          api_show: "显示",
          api_hide: "隐藏",
          api_test: "测试",
          api_valid: "有效 ✓",
          api_invalid: "错误 ✕"
        },
        "zh-TW": {
          script_language: "語言",
          tab_subtitles: "字幕",
          sub_source_lang: "原始字幕",
          sub_target_lang: "翻譯目標",
          sub_no_tracks: "無可用字幕",
          sub_speech_unsupported: "需 Chrome 135+（無原字幕）",
          sub_btn_translate: "全部翻譯",
          sub_btn_live_listen: "聽音即時翻譯",
          sub_btn_stop: "停止",
          sub_display_mode: "顯示模式",
          sub_mode_replace: "取代原字幕",
          sub_mode_dual: "雙語",
          sub_status_fetching: "載入字幕中...",
          sub_status_translating: "翻譯中: ",
          sub_status_ready: "翻譯完成",
          sub_status_live: "即時翻譯中...",
          sub_status_error: "失敗，重試",
          api_title: "API 設定",
          api_provider_off: "關閉",
          api_provider_custom: "自訂",
          api_show: "顯示",
          api_hide: "隱藏",
          api_test: "測試",
          api_valid: "有效 ✓",
          api_invalid: "錯誤 ✕"
        },
        es: {
          script_language: "Idioma",
          tab_subtitles: "Subtítulos",
          sub_source_lang: "Subtítulos originales",
          sub_target_lang: "Traducir a",
          sub_no_tracks: "Sin subtítulos",
          sub_speech_unsupported: "Requiere Chrome 135+ (sin subtítulos)",
          sub_btn_translate: "Traducir todo",
          sub_btn_live_listen: "Escuchar y Traducir en vivo",
          sub_btn_stop: "Detener",
          sub_display_mode: "Modo de vista",
          sub_mode_replace: "Reemplazar",
          sub_mode_dual: "Bilingüe",
          sub_status_fetching: "Cargando...",
          sub_status_translating: "Traduciendo: ",
          sub_status_ready: "Traducido",
          sub_status_live: "Traducción en vivo...",
          sub_status_error: "Error, reintentar",
          api_title: "Ajustes API",
          api_provider_off: "Desactivado",
          api_provider_custom: "Personalizado",
          api_show: "Ver",
          api_hide: "Ocultar",
          api_test: "Probar",
          api_valid: "Válido ✓",
          api_invalid: "Error ✕"
        },
        fr: {
          script_language: "Langue",
          tab_subtitles: "Sous-titres",
          sub_source_lang: "Sous-titres source",
          sub_target_lang: "Traduire en",
          sub_no_tracks: "Aucun sous-titre",
          sub_speech_unsupported: "Chrome 135+ requis (sans sous-titres)",
          sub_btn_translate: "Tout traduire",
          sub_btn_live_listen: "Écouter et Traduire en direct",
          sub_btn_stop: "Arrêter",
          sub_display_mode: "Affichage",
          sub_mode_replace: "Remplacer",
          sub_mode_dual: "Bilingue",
          sub_status_fetching: "Chargement...",
          sub_status_translating: "Traduction : ",
          sub_status_ready: "Traduit",
          sub_status_live: "Traduction en direct...",
          sub_status_error: "Erreur, réessayer",
          api_title: "Paramètres API",
          api_provider_off: "Désactivé",
          api_provider_custom: "Personnalisé",
          api_show: "Afficher",
          api_hide: "Masquer",
          api_test: "Tester",
          api_valid: "Valide ✓",
          api_invalid: "Erreur ✕"
        },
        de: {
          script_language: "Sprache",
          tab_subtitles: "Untertitel",
          sub_source_lang: "Original-Untertitel",
          sub_target_lang: "Übersetzen in",
          sub_no_tracks: "Keine Untertitel",
          sub_speech_unsupported: "Chrome 135+ erforderlich (ohne Untertitel)",
          sub_btn_translate: "Alle übersetzen",
          sub_btn_live_listen: "Live zuhören & übersetzen",
          sub_btn_stop: "Stopp",
          sub_display_mode: "Anzeigemodus",
          sub_mode_replace: "Ersetzen",
          sub_mode_dual: "Zweisprachig",
          sub_status_fetching: "Wird geladen...",
          sub_status_translating: "Übersetze: ",
          sub_status_ready: "Übersetzt",
          sub_status_live: "Live-Übersetzung...",
          sub_status_error: "Fehler, erneut",
          api_title: "API-Einstellungen",
          api_provider_off: "Aus",
          api_provider_custom: "Benutzerdefiniert",
          api_show: "Zeigen",
          api_hide: "Verbergen",
          api_test: "Testen",
          api_valid: "Gültig ✓",
          api_invalid: "Fehler ✕"
        },
        ru: {
          script_language: "Язык",
          tab_subtitles: "Субтитры",
          sub_source_lang: "Исходные субтитры",
          sub_target_lang: "Перевести на",
          sub_no_tracks: "Нет субтитров",
          sub_speech_unsupported: "Нужен Chrome 135+ (нет субтитров)",
          sub_btn_translate: "Перевести всё",
          sub_btn_live_listen: "Слушать и переводить Live",
          sub_btn_stop: "Стоп",
          sub_display_mode: "Режим показа",
          sub_mode_replace: "Заменить",
          sub_mode_dual: "Двуязычный",
          sub_status_fetching: "Загрузка...",
          sub_status_translating: "Перевод: ",
          sub_status_ready: "Переведено",
          sub_status_live: "Перевод Live...",
          sub_status_error: "Ошибка",
          api_title: "Настройки API",
          api_provider_off: "Выкл",
          api_provider_custom: "Свой",
          api_show: "Показать",
          api_hide: "Скрыть",
          api_test: "Тест",
          api_valid: "Ок ✓",
          api_invalid: "Ошибка ✕"
        },
        pt: {
          script_language: "Idioma",
          tab_subtitles: "Legendas",
          sub_source_lang: "Legendas originais",
          sub_target_lang: "Traduzir para",
          sub_no_tracks: "Sem legendas",
          sub_speech_unsupported: "Requer Chrome 135+ (sem legendas)",
          sub_btn_translate: "Traduzir tudo",
          sub_btn_live_listen: "Ouvir e Traduzir ao vivo",
          sub_btn_stop: "Parar",
          sub_display_mode: "Exibição",
          sub_mode_replace: "Substituir",
          sub_mode_dual: "Bilíngue",
          sub_status_fetching: "Carregando...",
          sub_status_translating: "Traduzindo: ",
          sub_status_ready: "Traduzido",
          sub_status_live: "Traduzindo ao vivo...",
          sub_status_error: "Erro, tentar",
          api_title: "Configurar API",
          api_provider_off: "Desligado",
          api_provider_custom: "Personalizado",
          api_show: "Mostrar",
          api_hide: "Ocultar",
          api_test: "Testar",
          api_valid: "Válido ✓",
          api_invalid: "Erro ✕"
        },
        it: {
          script_language: "Lingua",
          tab_subtitles: "Sottotitoli",
          sub_source_lang: "Sottotitoli originali",
          sub_target_lang: "Traduci in",
          sub_no_tracks: "Nessun sottotitolo",
          sub_speech_unsupported: "Richiede Chrome 135+ (nessun sottotitolo)",
          sub_btn_translate: "Traduci tutto",
          sub_btn_live_listen: "Ascolta e Traduci dal vivo",
          sub_btn_stop: "Stop",
          sub_display_mode: "Modalità",
          sub_mode_replace: "Sostituisci",
          sub_mode_dual: "Bilingue",
          sub_status_fetching: "Caricamento...",
          sub_status_translating: "Traduzione: ",
          sub_status_ready: "Tradotto",
          sub_status_live: "Traduzione live...",
          sub_status_error: "Errore, riprova",
          api_title: "Impostazioni API",
          api_provider_off: "Spento",
          api_provider_custom: "Personalizzato",
          api_show: "Mostra",
          api_hide: "Nascondi",
          api_test: "Test",
          api_valid: "Valido ✓",
          api_invalid: "Errore ✕"
        },
        id: {
          script_language: "Bahasa",
          tab_subtitles: "Subtitle",
          sub_source_lang: "Subtitle Asli",
          sub_target_lang: "Terjemahkan ke",
          sub_no_tracks: "Tidak ada subtitle",
          sub_speech_unsupported: "Butuh Chrome 135+ (tanpa subtitle)",
          sub_btn_translate: "Terjemahkan Semua",
          sub_btn_live_listen: "Dengar & Terjemah Live",
          sub_btn_stop: "Berhenti",
          sub_display_mode: "Mode Tampilan",
          sub_mode_replace: "Ganti",
          sub_mode_dual: "Dwibahasa",
          sub_status_fetching: "Memuat...",
          sub_status_translating: "Menerjemahkan: ",
          sub_status_ready: "Selesai",
          sub_status_live: "Terjemahan Live...",
          sub_status_error: "Gagal, coba lagi",
          api_title: "Pengaturan API",
          api_provider_off: "Mati",
          api_provider_custom: "Kustom",
          api_show: "Tampil",
          api_hide: "Sembunyi",
          api_test: "Uji",
          api_valid: "Valid ✓",
          api_invalid: "Gagal ✕"
        },
        th: {
          script_language: "ภาษา",
          tab_subtitles: "คำบรรยาย",
          sub_source_lang: "คำบรรยายต้นฉบับ",
          sub_target_lang: "แปลเป็นภาษา",
          sub_no_tracks: "ไม่มีคำบรรยาย",
          sub_speech_unsupported: "ต้องใช้ Chrome 135+ (ไม่มีคำบรรยาย)",
          sub_btn_translate: "แปลทั้งหมด",
          sub_btn_live_listen: "ฟังและแปลสด",
          sub_btn_stop: "หยุด",
          sub_display_mode: "การแสดงผล",
          sub_mode_replace: "แทนที่",
          sub_mode_dual: "สองภาษา",
          sub_status_fetching: "กำลังโหลด...",
          sub_status_translating: "กำลังแปล: ",
          sub_status_ready: "แปลเสร็จแล้ว",
          sub_status_live: "กำลังแปลสด...",
          sub_status_error: "ผิดพลาด ลองใหม่",
          api_title: "ตั้งค่า API",
          api_provider_off: "ปิด",
          api_provider_custom: "กำหนดเอง",
          api_show: "แสดง",
          api_hide: "ซ่อน",
          api_test: "ทดสอบ",
          api_valid: "ใช้งานได้ ✓",
          api_invalid: "ผิดพลาด ✕"
        },
        hi: {
          script_language: "भाषा",
          tab_subtitles: "उपशीर्षक",
          sub_source_lang: "मूल उपशीर्षक",
          sub_target_lang: "अनुवाद भाषा",
          sub_no_tracks: "कोई उपशीर्षक नहीं",
          sub_speech_unsupported: "Chrome 135+ आवश्यक (कैप्शन नहीं)",
          sub_btn_translate: "सभी अनुवाद करें",
          sub_btn_live_listen: "सुनें और लाइव अनुवाद करें",
          sub_btn_stop: "रोकें",
          sub_display_mode: "प्रदर्शन मोड",
          sub_mode_replace: "बदलें",
          sub_mode_dual: "द्विभाषी",
          sub_status_fetching: "लोड हो रहा है...",
          sub_status_translating: "अनुवाद: ",
          sub_status_ready: "अनुवाद पूर्ण",
          sub_status_live: "लाइव अनुवाद...",
          sub_status_error: "त्रुटि, पुनः प्रयास",
          api_title: "API सेटिंग्स",
          api_provider_off: "बंद",
          api_provider_custom: "कस्टम",
          api_show: "दिखाएं",
          api_hide: "छिपाएं",
          api_test: "जांचें",
          api_valid: "सही ✓",
          api_invalid: "त्रुटि ✕"
        },
        ar: {
          script_language: "اللغة",
          tab_subtitles: "الترجمة",
          sub_source_lang: "الترجمة الأصلية",
          sub_target_lang: "ترجمة إلى",
          sub_no_tracks: "لا توجد ترجمة",
          sub_speech_unsupported: "يتطلب Chrome 135+ (بدون ترجمة)",
          sub_btn_translate: "ترجمة الكل",
          sub_btn_live_listen: "استمع وترجم مباشرة",
          sub_btn_stop: "إيقاف",
          sub_display_mode: "وضع العرض",
          sub_mode_replace: "استبدال",
          sub_mode_dual: "ثنائي اللغة",
          sub_status_fetching: "جاري التحميل...",
          sub_status_translating: "جاري الترجمة: ",
          sub_status_ready: "تمت الترجمة",
          sub_status_live: "ترجمة مباشرة...",
          sub_status_error: "خطأ، أعد المحاولة",
          api_title: "إعدادات API",
          api_provider_off: "إيقاف",
          api_provider_custom: "مخصص",
          api_show: "إظهار",
          api_hide: "إخفاء",
          api_test: "اختبار",
          api_valid: "صالح ✓",
          api_invalid: "خطأ ✕"
        },
        tr: {
          script_language: "Dil",
          tab_subtitles: "Altyazı",
          sub_source_lang: "Kaynak Altyazı",
          sub_target_lang: "Çeviri Dili",
          sub_no_tracks: "Altyazı yok",
          sub_speech_unsupported: "Chrome 135+ gerekli (altyazı yok)",
          sub_btn_translate: "Tümünü Çevir",
          sub_btn_live_listen: "Dinle ve Canlı Çevir",
          sub_btn_stop: "Durdur",
          sub_display_mode: "Görünüm",
          sub_mode_replace: "Değiştir",
          sub_mode_dual: "Çift Dil",
          sub_status_fetching: "Yükleniyor...",
          sub_status_translating: "Çevriliyor: ",
          sub_status_ready: "Çevrildi",
          sub_status_live: "Canlı çeviri...",
          sub_status_error: "Hata, tekrar",
          api_title: "API Ayarları",
          api_provider_off: "Kapalı",
          api_provider_custom: "Özel",
          api_show: "Göster",
          api_hide: "Gizle",
          api_test: "Test",
          api_valid: "Geçerli ✓",
          api_invalid: "Hata ✕"
        },
        pl: {
          script_language: "Język",
          tab_subtitles: "Napisy",
          sub_source_lang: "Napisy źródłowe",
          sub_target_lang: "Przetłumacz na",
          sub_no_tracks: "Brak napisów",
          sub_speech_unsupported: "Wymaga Chrome 135+ (brak napisów)",
          sub_btn_translate: "Przetłumacz",
          sub_btn_live_listen: "Słuchaj i tłumacz na żywo",
          sub_btn_stop: "Stop",
          sub_display_mode: "Tryb wyświetlania",
          sub_mode_replace: "Zastąp",
          sub_mode_dual: "Dwujęzyczny",
          sub_status_fetching: "Ładowanie...",
          sub_status_translating: "Tłumaczenie: ",
          sub_status_ready: "Przetłumaczono",
          sub_status_live: "Tłumaczenie na żywo...",
          sub_status_error: "Błąd, ponów",
          api_title: "Ustawienia API",
          api_provider_off: "Wył.",
          api_provider_custom: "Własny",
          api_show: "Pokaż",
          api_hide: "Ukryj",
          api_test: "Test",
          api_valid: "OK ✓",
          api_invalid: "Błąd ✕"
        },
        nl: {
          script_language: "Taal",
          tab_subtitles: "Ondertitels",
          sub_source_lang: "Bronondertitels",
          sub_target_lang: "Vertalen naar",
          sub_no_tracks: "Geen ondertitels",
          sub_speech_unsupported: "Chrome 135+ vereist (geen ondertitels)",
          sub_btn_translate: "Alles vertalen",
          sub_btn_live_listen: "Luister en vertaal live",
          sub_btn_stop: "Stop",
          sub_display_mode: "Weergave",
          sub_mode_replace: "Vervangen",
          sub_mode_dual: "Tweetalig",
          sub_status_fetching: "Laden...",
          sub_status_translating: "Vertalen: ",
          sub_status_ready: "Vertaald",
          sub_status_live: "Live vertalen...",
          sub_status_error: "Fout, opnieuw",
          api_title: "API-instellingen",
          api_provider_off: "Uit",
          api_provider_custom: "Aangepast",
          api_show: "Toon",
          api_hide: "Verberg",
          api_test: "Test",
          api_valid: "Geldig ✓",
          api_invalid: "Fout ✕"
        },
        fil: {
          script_language: "Wika",
          tab_subtitles: "Subtitle",
          sub_source_lang: "Orihinal na Subtitle",
          sub_target_lang: "Isalin sa",
          sub_no_tracks: "Walang subtitle",
          sub_speech_unsupported: "Kailangan ng Chrome 135+ (walang subtitle)",
          sub_btn_translate: "Isalin Lahat",
          sub_btn_live_listen: "Makinig at Isalin nang Live",
          sub_btn_stop: "Ihinto",
          sub_display_mode: "Display Mode",
          sub_mode_replace: "Palitan",
          sub_mode_dual: "Dalawang Wika",
          sub_status_fetching: "Naglo-load...",
          sub_status_translating: "Isinasalin: ",
          sub_status_ready: "Naisalin na",
          sub_status_live: "Live na pagsasalin...",
          sub_status_error: "Error, ulitin",
          api_title: "Mga Setting ng API",
          api_provider_off: "Patay",
          api_provider_custom: "Custom",
          api_show: "Ipakita",
          api_hide: "Itago",
          api_test: "Subukan",
          api_valid: "Wasto ✓",
          api_invalid: "Error ✕"
        }
      };
      for (const [langCode, entries] of Object.entries(EXTRA_I18N)) {
        if (TRANSLATIONS[langCode]) {
          Object.assign(TRANSLATIONS[langCode], entries);
        }
      }
      SUB_FILE_I18N = {
        vi: {
          sub_file_drop: "Chọn / thả file sub",
          sub_file_hint: "Hỗ trợ .srt, .vtt, .ass, .ssa, .sbv, .sub, .lrc, .ttml, .xml, .json, .txt",
          sub_file_cues: "câu",
          sub_file_invalid: "File không hợp lệ",
          sub_file_on: "Bật"
        },
        en: {
          sub_file_drop: "Pick / drop sub file",
          sub_file_hint: "Supports .srt, .vtt, .ass, .ssa, .sbv, .sub, .lrc, .ttml, .xml, .json, .txt",
          sub_file_cues: "cues",
          sub_file_invalid: "Invalid sub file",
          sub_file_on: "On"
        },
        ja: { sub_file_drop: "字幕ファイルを選択/ドロップ", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT 対応", sub_file_cues: "行", sub_file_invalid: "無効な字幕ファイル", sub_file_on: "オン" },
        ko: { sub_file_drop: "자막 파일 선택/드롭", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT 지원", sub_file_cues: "줄", sub_file_invalid: "잘못된 자막 파일", sub_file_on: "켜기" },
        "zh-CN": { sub_file_drop: "选择/拖放字幕文件", sub_file_hint: "支持 SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "条", sub_file_invalid: "字幕文件无效", sub_file_on: "开启" },
        "zh-TW": { sub_file_drop: "選擇/拖放字幕檔案", sub_file_hint: "支援 SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "則", sub_file_invalid: "字幕檔案無效", sub_file_on: "開啟" },
        es: { sub_file_drop: "Elegir / soltar subtítulos", sub_file_hint: "Soporta SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "líneas", sub_file_invalid: "Archivo inválido", sub_file_on: "Activar" },
        fr: { sub_file_drop: "Choisir / déposer sous-titres", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "lignes", sub_file_invalid: "Fichier invalide", sub_file_on: "Activer" },
        de: { sub_file_drop: "Untertitel wählen / ablegen", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "Zeilen", sub_file_invalid: "Ungültige Datei", sub_file_on: "Ein" },
        ru: { sub_file_drop: "Выбрать / перетащить субтитры", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "строк", sub_file_invalid: "Неверный файл", sub_file_on: "Вкл" },
        pt: { sub_file_drop: "Escolher / soltar legenda", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "linhas", sub_file_invalid: "Arquivo inválido", sub_file_on: "Ligar" },
        it: { sub_file_drop: "Scegli / rilascia sottotitoli", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "righe", sub_file_invalid: "File non valido", sub_file_on: "Attiva" },
        id: { sub_file_drop: "Pilih / seret file sub", sub_file_hint: "Dukung SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "baris", sub_file_invalid: "File tidak valid", sub_file_on: "Aktif" },
        th: { sub_file_drop: "เลือก / วางไฟล์ซับ", sub_file_hint: "รองรับ SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "บรรทัด", sub_file_invalid: "ไฟล์ไม่ถูกต้อง", sub_file_on: "เปิด" },
        hi: { sub_file_drop: "सबटाइटल फ़ाइल चुनें/छोड़ें", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT समर्थित", sub_file_cues: "पंक्तियाँ", sub_file_invalid: "अमान्य फ़ाइल", sub_file_on: "चालू" },
        ar: { sub_file_drop: "اختر / أسقط ملف ترجمة", sub_file_hint: "يدعم SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "سطر", sub_file_invalid: "ملف غير صالح", sub_file_on: "تشغيل" },
        tr: { sub_file_drop: "Altyazı seç / sürükle", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "satır", sub_file_invalid: "Geçersiz dosya", sub_file_on: "Aç" },
        pl: { sub_file_drop: "Wybierz / upuść napisy", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "linii", sub_file_invalid: "Nieprawidłowy plik", sub_file_on: "Włącz" },
        nl: { sub_file_drop: "Kies / sleep ondertitels", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "regels", sub_file_invalid: "Ongeldig bestand", sub_file_on: "Aan" },
        tl: { sub_file_drop: "Pumili / i-drop ang sub", sub_file_hint: "SRT, VTT, ASS, SSA, SBV, SUB, LRC, TTML, XML, JSON, TXT", sub_file_cues: "linya", sub_file_invalid: "Hindi wastong file", sub_file_on: "I-on" }
      };
      for (const [langCode, entries] of Object.entries(SUB_FILE_I18N)) {
        if (TRANSLATIONS[langCode]) {
          Object.assign(TRANSLATIONS[langCode], entries);
        }
      }
    }
  });

  // src/chat/backgroundChatRetry.js
  function getBackgroundChatRetryAction({ ready, elapsedMs, attempts, retryAfterMs, maxAttempts }) {
    if (ready) return "keep";
    if (attempts >= maxAttempts) return "stop";
    if (elapsedMs < retryAfterMs) return "wait";
    return "retry";
  }
  var init_backgroundChatRetry = __esm({
    "src/chat/backgroundChatRetry.js"() {
    }
  });

  // src/chat/replayChatFetcher.js
  function escapeHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, "&quot;");
  }
  function extractReplayContinuation(renderer) {
    if (!renderer || typeof renderer !== "object") return "";
    const conts = Array.isArray(renderer.continuations) ? renderer.continuations : [];
    for (const c of conts) {
      const token = c?.liveChatReplayContinuationData?.continuation || c?.reloadContinuationData?.continuation || c?.invalidationContinuationData?.continuation || c?.timedContinuationData?.continuation;
      if (token) return token;
    }
    return "";
  }
  function getActiveReplayContinuation() {
    const pageRenderer = getPageLiveChatRenderer();
    const fromPage = extractReplayContinuation(pageRenderer);
    if (fromPage) return fromPage;
    if (typeof document !== "undefined") {
      const chatFrame = document.querySelector("ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame");
      const fromFrame = extractReplayContinuation(chatFrame?.data?.liveChatRenderer);
      if (fromFrame) return fromFrame;
    }
    return "";
  }
  function getInnerTubeConfig() {
    let apiKey = "";
    let clientVersion = "2.20260101.00.00";
    try {
      const cfg = typeof window !== "undefined" ? window.ytcfg : null;
      apiKey = cfg?.get?.("INNERTUBE_API_KEY") || cfg?.data_?.INNERTUBE_API_KEY || "";
      clientVersion = cfg?.get?.("INNERTUBE_CLIENT_VERSION") || cfg?.data_?.INNERTUBE_CLIENT_VERSION || clientVersion;
    } catch (e) {
    }
    return { apiKey, clientVersion };
  }
  function renderMessageRuns(runs, hideEmojis) {
    if (!Array.isArray(runs) || runs.length === 0) return { html: "", textOnly: "" };
    const htmlParts = [];
    const textParts = [];
    for (const run of runs) {
      if (!run) continue;
      if (typeof run.text === "string") {
        const cleaned = hideEmojis ? run.text.replace(UNICODE_EMOJI_REGEX2, "") : run.text;
        if (cleaned) {
          htmlParts.push(escapeHtml(cleaned));
          textParts.push(cleaned);
        }
      } else if (run.emoji && !hideEmojis) {
        const thumbs = run.emoji.image?.thumbnails;
        const url = thumbs?.[thumbs.length - 1]?.url || thumbs?.[0]?.url || "";
        const alt = run.emoji.shortcuts?.[0] || run.emoji.emojiId || "";
        if (url) {
          htmlParts.push(`<img class="emoji" src="${escapeAttr(url)}" alt="${escapeAttr(alt)}">`);
        } else if (alt) {
          htmlParts.push(escapeHtml(alt));
          textParts.push(alt);
        }
      }
    }
    return {
      html: htmlParts.join("").replace(/\s{2,}/g, " ").trim(),
      textOnly: textParts.join("").replace(/\s{2,}/g, " ").trim()
    };
  }
  function parseReplayRenderer(item, hideEmojis) {
    if (!item || typeof item !== "object") return null;
    const textMsg = item.liveChatTextMessageRenderer;
    const paidMsg = item.liveChatPaidMessageRenderer;
    const memberMsg = item.liveChatMembershipItemRenderer;
    const stickerMsg = item.liveChatPaidStickerRenderer;
    if (stickerMsg && hideEmojis) return null;
    const renderer = textMsg || paidMsg || memberMsg || stickerMsg;
    if (!renderer) return null;
    const rawAuthor = renderer.authorName?.simpleText || (Array.isArray(renderer.authorName?.runs) ? renderer.authorName.runs.map((r) => r.text || "").join("") : "") || "";
    const plainAuthor = rawAuthor.replace(/^@+/, "").trim();
    let isMod = false;
    let isOwner = false;
    let isMember = false;
    const streamerBadges = [];
    const badges = Array.isArray(renderer.authorBadges) ? renderer.authorBadges : [];
    for (const b of badges) {
      const br = b?.liveChatAuthorBadgeRenderer;
      if (!br) continue;
      const iconType = (br.icon?.iconType || "").toUpperCase();
      const label = (br.tooltip || br.accessibility?.accessibilityData?.label || "").toLowerCase();
      if (iconType === "MODERATOR" || label.includes("moderator") || label.includes("điều hành") || label.includes("kiểm duyệt")) {
        isMod = true;
      } else if (iconType === "OWNER" || label.includes("owner") || label.includes("chủ sở hữu")) {
        isOwner = true;
      } else if (br.customThumbnail?.thumbnails?.length) {
        isMember = true;
        const badgeUrl = br.customThumbnail.thumbnails[0]?.url || "";
        if (badgeUrl) {
          streamerBadges.push(`<span class="ytc-box-badge ytc-badge-member" title="${escapeAttr(br.tooltip || "Hội viên")}"><img src="${escapeAttr(badgeUrl)}" alt=""></span>`);
        }
      }
    }
    if (isLiveChatBotAuthor(plainAuthor, isMod)) return null;
    if (isMod) {
      streamerBadges.unshift(`<span class="ytc-box-badge ytc-badge-mod" title="Người kiểm duyệt"><svg class="ytc-mod-icon" viewBox="0 0 16 16" width="10" height="10"><path fill="#3ea6ff" d="M8 1.5L2.5 3.8v4.2c0 3.8 2.3 7.3 5.5 8.5 3.2-1.2 5.5-4.7 5.5-8.5V3.8L8 1.5z"/></svg></span>`);
    } else if (isOwner) {
      streamerBadges.unshift(`<span class="ytc-box-badge ytc-badge-owner" title="Chủ sở hữu"><svg class="ytc-owner-icon" viewBox="0 0 16 16" width="10" height="10"><path fill="#ffd600" d="M2.5 13h11v1.5h-11zm1.2-8.5l2.8 3.5 2.5-4 2.5 4 2.8-3.5 1.7 7h-14z"/></svg></span>`);
    }
    const purchaseAmount = renderer.purchaseAmountText?.simpleText || "";
    const headerSubtext = Array.isArray(renderer.headerSubtext?.runs) ? renderer.headerSubtext.runs.map((r) => r.text || "").join("").trim() : renderer.headerSubtext?.simpleText || "";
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
    const avatarSrc = photoThumbs?.[photoThumbs.length - 1]?.url || photoThumbs?.[0]?.url || "";
    const authorClass = isMod ? "mod" : isMember ? "member" : isOwner ? "owner" : "";
    return {
      id: renderer.id || "",
      author: escapeHtml(plainAuthor || "Ẩn danh"),
      authorClass,
      avatarEl: null,
      avatarSrc,
      streamerBadgeHtml: streamerBadges.join(""),
      messageHtml: messageHtml || "..."
    };
  }
  function parseReplayChatResponse(json, hideEmojis = !!currentConfig.hideChatEmojis) {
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
    let nextToken = "";
    let seekToken = "";
    for (const c of nextConts) {
      if (!nextToken) {
        nextToken = c?.liveChatReplayContinuationData?.continuation || c?.reloadContinuationData?.continuation || "";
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
      try {
        activeAbortController.abort();
      } catch (e) {
      }
      activeAbortController = null;
    }
    isFetching = false;
  }
  function getWatchVideo() {
    if (typeof document === "undefined") return null;
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    return player?.querySelector?.("video") || null;
  }
  async function fetchReplayBatch(continuationToken, offsetMs, gen, isSeekBatch = false) {
    if (!continuationToken || isFetching || gen !== sessionGen || !active) return;
    const { apiKey, clientVersion } = getInnerTubeConfig();
    const url = apiKey ? `https://www.youtube.com/youtubei/v1/live_chat/get_live_chat_replay?key=${encodeURIComponent(apiKey)}` : "https://www.youtube.com/youtubei/v1/live_chat/get_live_chat_replay";
    isFetching = true;
    lastFetchAt = Date.now();
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    activeAbortController = ctrl;
    try {
      const res = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        signal: ctrl ? ctrl.signal : void 0,
        body: JSON.stringify({
          context: {
            client: {
              clientName: "WEB",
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
        nextContinuation = "";
      }
      if (seekToken) {
        seekContinuation = seekToken;
      }
      const minAllowedOffsetMs = isSeekBatch ? Math.max(0, offsetMs - 15e3) : 0;
      const filteredItems = isSeekBatch && offsetMs > 15e3 ? items.filter((it) => it.offsetMs >= minAllowedOffsetMs) : items;
      if (filteredItems.length > 0) {
        if (isSeekBatch || replayQueue.length === 0) {
          replayQueue = filteredItems;
          queueCursor = 0;
        } else {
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
            const currentNowMs = Math.max(0, Math.floor((v.currentTime || 0) * 1e3));
            flushDueMessages(currentNowMs, !!v.paused);
          }
        }
      }
    } catch (e) {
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
    const mode = currentConfig.chatOverlay || "off";
    if (mode === "off") return;
    const maxAgeMs = isPaused ? 15e3 : mode === "streamer" ? 12e3 : 8e3;
    const freshDue = due.filter((item) => nowMs - item.offsetMs <= maxAgeMs);
    if (freshDue.length === 0) return;
    if (isPaused) {
      if (pendingPausedSeekFlush && mode === "streamer") {
        pendingPausedSeekFlush = false;
        const recent = freshDue.slice(-6);
        recent.forEach((item) => displayChatMessage(item.payload, true, { allowPaused: true }));
      }
      return;
    }
    pendingPausedSeekFlush = false;
    const isBurst = freshDue.length > 5;
    const limit = mode === "streamer" ? 6 : 4;
    const toEmit = isBurst ? freshDue.slice(-limit) : freshDue;
    toEmit.forEach((item) => displayChatMessage(item.payload, isBurst));
  }
  function onReplayTick() {
    if (!active || !currentConfig.chatOverlay || currentConfig.chatOverlay === "off") {
      stopReplayChatFetcher();
      return;
    }
    const video = getWatchVideo();
    if (!video) return;
    const nowMs = Math.max(0, Math.floor((video.currentTime || 0) * 1e3));
    if (lastTickMs !== null && Math.abs(nowMs - lastTickMs) > SEEK_JUMP_THRESHOLD_MS) {
      seekReplayChatFetcher(nowMs);
      lastTickMs = nowMs;
      return;
    }
    lastTickMs = nowMs;
    flushDueMessages(nowMs, !!video.paused);
    const remaining = replayQueue.length - queueCursor;
    const needsMore = !!nextContinuation && !isFetching && Date.now() - lastFetchAt >= MIN_FETCH_GAP_MS && (remaining <= 8 || lastFetchedOffsetMs >= 0 && nowMs >= lastFetchedOffsetMs - PREFETCH_AHEAD_MS);
    if (needsMore) {
      fetchReplayBatch(nextContinuation, nowMs, sessionGen, false);
    }
  }
  function resetVisualOverlayForSeek() {
    seenMessageIds.clear();
    danmakuQueue.length = 0;
    laneNextAvailableTime.fill(0);
    if (typeof document !== "undefined") {
      const danmakuEl = document.getElementById("ytc-danmaku-container");
      if (danmakuEl && typeof danmakuEl.replaceChildren === "function") {
        danmakuEl.replaceChildren();
      }
    }
    if (currentConfig.chatOverlay === "streamer" && typeof document !== "undefined") {
      const msgs = streamerBox?.querySelector?.(".ytc-box-messages") || document.querySelector("#ytc-streamer-box .ytc-box-messages");
      if (msgs) {
        const loading = document.createElement("div");
        loading.className = "ytc-box-item ytc-box-loading";
        loading.style.cssText = "padding:8px;text-align:center;color:#fff;font-size:12px;font-style:italic;";
        loading.textContent = t("chat_connecting");
        msgs.replaceChildren(loading);
      }
    }
  }
  function isReplayChatFetcherActive() {
    return active;
  }
  function seekReplayChatFetcher(targetOffsetMs) {
    if (!active) return false;
    const cont = seekContinuation || initialContinuation || getActiveReplayContinuation();
    if (!cont) return false;
    const video = getWatchVideo();
    const offsetMs = Number.isFinite(targetOffsetMs) ? Math.max(0, Math.floor(targetOffsetMs)) : Math.max(0, Math.floor((video?.currentTime || 0) * 1e3));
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
  function startReplayChatFetcher(videoId) {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") {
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
    currentVideoId = videoId || "";
    initialContinuation = cont;
    nextContinuation = cont;
    sessionGen++;
    const video = getWatchVideo();
    const offsetMs = Math.max(0, Math.floor((video?.currentTime || 0) * 1e3));
    lastTickMs = offsetMs;
    pendingPausedSeekFlush = true;
    fetchReplayBatch(cont, offsetMs, sessionGen, true);
    if (tickTimer === null) {
      tickTimer = nativeSetInterval(onReplayTick, TICK_INTERVAL_MS);
    }
    return true;
  }
  function stopReplayChatFetcher() {
    active = false;
    sessionGen++;
    abortInFlightFetch();
    if (tickTimer !== null) {
      nativeClearInterval(tickTimer);
      tickTimer = null;
    }
    currentVideoId = null;
    initialContinuation = "";
    nextContinuation = "";
    seekContinuation = "";
    replayQueue = [];
    queueCursor = 0;
    lastTickMs = null;
    lastFetchedOffsetMs = -1;
    lastSeekAt = 0;
    lastSeekOffsetMs = -1;
    pendingPausedSeekFlush = false;
  }
  var UNICODE_EMOJI_REGEX2, TICK_INTERVAL_MS, MIN_FETCH_GAP_MS, PREFETCH_AHEAD_MS, SEEK_JUMP_THRESHOLD_MS, active, currentVideoId, initialContinuation, nextContinuation, seekContinuation, sessionGen, tickTimer, activeAbortController, isFetching, lastFetchAt, lastTickMs, lastFetchedOffsetMs, lastSeekAt, lastSeekOffsetMs, pendingPausedSeekFlush, replayQueue, queueCursor;
  var init_replayChatFetcher = __esm({
    "src/chat/replayChatFetcher.js"() {
      init_config();
      init_i18n();
      init_nativeTimers();
      init_utils();
      init_botFilter();
      init_chatParser();
      init_chatState();
      init_danmaku();
      UNICODE_EMOJI_REGEX2 = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{200D}\u{FE0F}]/gu;
      TICK_INTERVAL_MS = 250;
      MIN_FETCH_GAP_MS = 1500;
      PREFETCH_AHEAD_MS = 8e3;
      SEEK_JUMP_THRESHOLD_MS = 4e3;
      active = false;
      currentVideoId = null;
      initialContinuation = "";
      nextContinuation = "";
      seekContinuation = "";
      sessionGen = 0;
      tickTimer = null;
      activeAbortController = null;
      isFetching = false;
      lastFetchAt = 0;
      lastTickMs = null;
      lastFetchedOffsetMs = -1;
      lastSeekAt = 0;
      lastSeekOffsetMs = -1;
      pendingPausedSeekFlush = false;
      replayQueue = [];
      queueCursor = 0;
    }
  });

  // src/ui/notifier.js
  var notifier_exports = {};
  __export(notifier_exports, {
    checkAndAutoUpdate: () => checkAndAutoUpdate,
    checkForUpdates: () => checkForUpdates,
    createUpdateReturnWatcher: () => createUpdateReturnWatcher,
    fetchRemotePackage: () => fetchRemotePackage,
    isNewerVersion: () => isNewerVersion,
    openUpdatePage: () => openUpdatePage,
    setupOnboardingAndUpdates: () => setupOnboardingAndUpdates,
    showTipCard: () => showTipCard
  });
  function isNewerVersion(remote, current) {
    if (!remote || !current) return false;
    const r = remote.split(".").map((x) => parseInt(x, 10) || 0);
    const c = current.split(".").map((x) => parseInt(x, 10) || 0);
    for (let i = 0; i < Math.max(r.length, c.length); i++) {
      const rPart = r[i] || 0;
      const cPart = c[i] || 0;
      if (rPart > cPart) return true;
      if (rPart < cPart) return false;
    }
    return false;
  }
  function createUpdateReturnWatcher({
    win = typeof window !== "undefined" ? window : null,
    doc = typeof document !== "undefined" ? document : null,
    updateTab = null,
    onReload = () => win?.location?.reload?.(),
    minAwayMs = 300,
    reloadDelayMs = 650,
    expireMs = 5 * 60 * 1e3
  } = {}) {
    if (!win || !doc) return () => {
    };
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
      doc.removeEventListener("visibilitychange", onVisibilityChange);
      win.removeEventListener("blur", onBlur);
      win.removeEventListener("focus", onFocus);
      win.removeEventListener("pageshow", onFocus);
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
      if (doc.visibilityState === "hidden") return;
      doc.removeEventListener("visibilitychange", onVisibilityChange);
      win.removeEventListener("blur", onBlur);
      win.removeEventListener("focus", onFocus);
      win.removeEventListener("pageshow", onFocus);
      nativeClearInterval(checkTimer);
      nativeClearTimeout(expireTimer);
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
      if (doc.visibilityState === "hidden") {
        markLeft();
        return;
      }
      if (doc.visibilityState === "visible") {
        triggerReloadIfReturned();
      }
    };
    const onFocus = () => {
      triggerReloadIfReturned();
    };
    doc.addEventListener("visibilitychange", onVisibilityChange);
    win.addEventListener("blur", onBlur);
    win.addEventListener("focus", onFocus);
    win.addEventListener("pageshow", onFocus);
    checkTimer = nativeSetInterval(() => {
      if (completed || reloadTimer !== null) return;
      const hasFocus = typeof doc.hasFocus === "function" ? doc.hasFocus() : true;
      let isTabClosed = false;
      try {
        isTabClosed = !!updateTab?.closed;
      } catch (e) {
      }
      if (doc.visibilityState === "hidden" || !hasFocus || isTabClosed && Date.now() - openedAt >= 200) {
        markLeft();
      }
      if (leftYouTube && doc.visibilityState !== "hidden" && hasFocus && (!updateTab || isTabClosed)) {
        triggerReloadIfReturned();
      }
    }, 350);
    expireTimer = nativeSetTimeout(cleanup, expireMs);
    return cleanup;
  }
  function openUpdatePage(url) {
    const updateTab = window.open(url, "_blank");
    if (!updateTab) return false;
    if (activeUpdateWatcherCleanup) {
      activeUpdateWatcherCleanup();
      activeUpdateWatcherCleanup = null;
    }
    activeUpdateWatcherCleanup = createUpdateReturnWatcher({ updateTab });
    return true;
  }
  function showTipCard(btn, { badge, badgeBg, title, desc, btnText, onAction, onClose, tipId = "ytc-onboarding-tip" }) {
    if (!btn || document.getElementById(tipId)) return;
    const tip = document.createElement("div");
    tip.id = tipId;
    setElementHTML(tip, `
        <div class="ytc-onboarding-arrow"></div>
        <div class="ytc-onboarding-header">
            <span class="ytc-onboarding-badge"${badgeBg ? ` style="background:${badgeBg};"` : ""}></span>
            <button class="ytc-onboarding-close" title="${t("btn_close")}">✕</button>
        </div>
        <div class="ytc-onboarding-content">
            <div class="ytc-onboarding-title"></div>
            <div class="ytc-onboarding-desc"></div>
        </div>
        <div class="ytc-onboarding-footer">
            <button class="ytc-onboarding-btn"></button>
        </div>
    `);
    const badgeEl = tip.querySelector(".ytc-onboarding-badge");
    const titleEl = tip.querySelector(".ytc-onboarding-title");
    const descEl = tip.querySelector(".ytc-onboarding-desc");
    const btnEl = tip.querySelector(".ytc-onboarding-btn");
    if (badgeEl) badgeEl.textContent = badge || "";
    if (titleEl) titleEl.textContent = title || "";
    if (descEl) descEl.textContent = desc || "";
    if (btnEl) btnEl.textContent = btnText || "";
    document.body.appendChild(tip);
    const updateTipPos = () => {
      const targetBtn = document.getElementById("ytc-settings-btn") || btn;
      if (!targetBtn || !targetBtn.isConnected || !tip.isConnected) return;
      const rect = targetBtn.getBoundingClientRect();
      if (rect.width === 0 || rect.bottom === 0) return;
      tip.style.top = `${rect.bottom + 12}px`;
      tip.style.right = `${Math.max(10, window.innerWidth - rect.right - 10)}px`;
    };
    updateTipPos();
    window.addEventListener("resize", updateTipPos);
    const tipTimers = [
      nativeSetTimeout(updateTipPos, 200),
      nativeSetTimeout(updateTipPos, 600),
      nativeSetTimeout(updateTipPos, 1500)
    ];
    const dismissTip = () => {
      tipTimers.forEach((id) => nativeClearTimeout(id));
      window.removeEventListener("resize", updateTipPos);
      tip.remove();
    };
    const actionBtn = tip.querySelector(".ytc-onboarding-btn");
    if (actionBtn) {
      actionBtn.addEventListener("click", () => {
        if (onAction) onAction();
        dismissTip();
      });
    }
    const closeBtn = tip.querySelector(".ytc-onboarding-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        if (onClose) onClose();
        dismissTip();
      });
    }
    btn.addEventListener("click", dismissTip, { once: true });
  }
  async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? nativeSetTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      return await fetch(url, {
        ...options,
        ...controller ? { signal: controller.signal } : {}
      });
    } finally {
      if (timer !== null) nativeClearTimeout(timer);
    }
  }
  async function fetchRemotePackage() {
    const now = Date.now();
    try {
      const apiRes = await fetchJsonWithTimeout(`https://api.github.com/repos/huyvu2512/youtube-customizer/contents/package.json?ref=main&_t=${now}`, {
        headers: { "Accept": "application/vnd.github.v3+json" },
        cache: "no-store"
      });
      if (apiRes.ok) {
        const data = await apiRes.json();
        if (data && data.version) {
          return data;
        } else if (data && data.content && data.encoding === "base64") {
          try {
            const parsed = JSON.parse(decodeURIComponent(escape(atob(data.content.replace(/\s/g, "")))));
            if (parsed && parsed.version) return parsed;
          } catch (err) {
          }
        }
      }
    } catch (e) {
    }
    try {
      const rawRes = await fetchJsonWithTimeout(`https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/package.json?_t=${now}`, {
        cache: "no-store"
      });
      if (rawRes.ok) {
        const data = await rawRes.json();
        if (data && data.version) return data;
      }
    } catch (e) {
    }
    try {
      const jsdelivrRes = await fetchJsonWithTimeout(`https://cdn.jsdelivr.net/gh/huyvu2512/youtube-customizer@main/package.json?_t=${now}`, {
        cache: "no-store"
      });
      if (jsdelivrRes.ok) {
        const data = await jsdelivrRes.json();
        if (data && data.version) return data;
      }
    } catch (e) {
    }
    return null;
  }
  function checkForUpdates(btn) {
    if (updateCheckInitiated) return;
    const targetBtn = document.getElementById("ytc-settings-btn") || btn;
    if (!targetBtn) return;
    updateCheckInitiated = true;
    const CACHE_KEY = "ytc_remote_ver_cache";
    const now = Date.now();
    const renderUpdateNotification = (remoteVer) => {
      if (!remoteVer || !isNewerVersion(remoteVer, APP_VERSION)) return false;
      const dismissedKey = `ytc_dismiss_ver_${remoteVer.replace(/\./g, "_")}`;
      try {
        if (localStorage.getItem(dismissedKey) === "true") return false;
      } catch (e) {
      }
      const oldTip = document.getElementById("ytc-onboarding-tip");
      if (oldTip) oldTip.remove();
      const currentBtn = document.getElementById("ytc-settings-btn") || btn;
      showTipCard(currentBtn, {
        badge: t("update_new_badge"),
        title: `${t("update_available_title")} v${remoteVer}`,
        desc: `YouTube Customizer v${remoteVer} — ${t("update_available_desc")}`,
        btnText: t("update_now_btn"),
        onAction: () => {
          const updateUrl = `https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=${remoteVer}`;
          if (!openUpdatePage(updateUrl)) {
            window.open("https://github.com/huyvu2512/youtube-customizer/releases", "_blank");
          }
          try {
            localStorage.setItem(dismissedKey, "true");
          } catch (e) {
          }
        },
        onClose: () => {
          try {
            localStorage.setItem(dismissedKey, "true");
          } catch (e) {
          }
        }
      });
      return true;
    };
    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.version && now - cached.time < 30 * 60 * 1e3) {
          renderUpdateNotification(cached.version);
          return;
        }
      }
    } catch (e) {
    }
    fetchRemotePackage().then((data) => {
      if (data && data.version) {
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ version: data.version, time: Date.now() }));
        } catch (e) {
        }
        renderUpdateNotification(data.version);
      }
    }).catch(() => {
      updateCheckInitiated = false;
    });
  }
  function setupOnboardingAndUpdates(btn) {
    if (!btn) return;
    if (document.getElementById("ytc-onboarding-tip")) {
      const existingTip = document.getElementById("ytc-onboarding-tip");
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
      if (document.getElementById("ytc-onboarding-tip")) return;
      try {
        if (localStorage.getItem(ONBOARDING_KEY) === "true") return;
      } catch (e) {
        return;
      }
      showTipCard(btn, {
        badge: `${t("onboarding_badge_prefix")} v${APP_VERSION}`,
        title: t("onboarding_title"),
        desc: t("onboarding_desc"),
        btnText: t("onboarding_done"),
        onAction: () => {
          try {
            localStorage.setItem(ONBOARDING_KEY, "true");
          } catch (e) {
          }
        },
        onClose: () => {
          try {
            localStorage.setItem(ONBOARDING_KEY, "true");
          } catch (e) {
          }
        }
      });
    }, 600);
  }
  async function checkAndAutoUpdate(force = false) {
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
      console.warn("[YouTube Customizer] Tự động kiểm tra cập nhật thất bại:", err);
    }
  }
  var ONBOARDING_KEY, updateCheckInitiated, activeUpdateWatcherCleanup;
  var init_notifier = __esm({
    "src/ui/notifier.js"() {
      init_constants();
      init_config();
      init_i18n();
      init_utils();
      init_nativeTimers();
      ONBOARDING_KEY = `ytc_onboarding_v${APP_VERSION.replace(/\./g, "_")}`;
      updateCheckInitiated = false;
      activeUpdateWatcherCleanup = null;
    }
  });

  // src/ui/perfMonitor.js
  async function measureRealPing() {
    if (isPinging) return;
    isPinging = true;
    try {
      const t0 = performance.now();
      await fetch(`/generate_204?ytc=${Date.now()}`, {
        method: "GET",
        cache: "no-store"
      });
      currentPing = Math.max(1, Math.round(performance.now() - t0));
    } catch (e) {
      currentPing = null;
    } finally {
      isPinging = false;
    }
    try {
      const entries = performance.getEntriesByType("resource");
      for (let i = entries.length - 1; i >= Math.max(0, entries.length - 25); i--) {
        const entry = entries[i];
        if (entry.name && entry.name.includes("videoplayback") && entry.transferSize > 0 && entry.duration > 30) {
          const mbps = entry.transferSize * 8 / (entry.duration / 1e3) / 1e6;
          if (mbps > 0 && mbps < 1e3) {
            currentSpeed = mbps >= 10 ? Math.round(mbps) : Number(mbps.toFixed(1));
            currentSpeedTime = performance.now();
            break;
          }
        }
      }
    } catch (e) {
    }
  }
  function updatePerfStats() {
    const pane = document.getElementById("ytc-pane-layout");
    if (!pane) return;
    const video = document.querySelector("#movie_player video.html5-main-video") || document.querySelector("video");
    const elRam = document.getElementById("ytc-stat-ram");
    if (elRam) {
      if (video) {
        let bufferSec = 0;
        try {
          const cur = video.currentTime;
          if (video.buffered && video.buffered.length > 0) {
            for (let i = 0; i < video.buffered.length; i++) {
              if (video.buffered.start(i) <= cur && cur <= video.buffered.end(i)) {
                bufferSec = video.buffered.end(i) - cur;
                break;
              }
            }
          }
        } catch (e) {
        }
        elRam.textContent = `${bufferSec.toFixed(1)} s`;
        if (bufferSec >= 30) {
          elRam.className = "ytc-perf-value ytc-stat-green";
        } else if (bufferSec >= 10) {
          elRam.className = "ytc-perf-value ytc-stat-yellow";
        } else {
          elRam.className = "ytc-perf-value ytc-stat-red";
        }
      } else {
        elRam.textContent = "—";
        elRam.className = "ytc-perf-value";
      }
    }
    const elFps = document.getElementById("ytc-stat-fps");
    if (elFps) {
      if (!video) {
        elFps.textContent = "—";
        elFps.className = "ytc-perf-value";
      } else if (video.paused || video.ended) {
        lastVideoFrames = null;
        lastFrameTime = null;
        lastVideoIdentity = null;
        currentVideoFps = null;
        elFps.textContent = t("perf_paused");
        elFps.className = "ytc-perf-value";
      } else if (typeof video.getVideoPlaybackQuality === "function") {
        const q = video.getVideoPlaybackQuality();
        const now2 = performance.now();
        const identity = `${video.currentSrc || video.src}|${video.videoWidth}x${video.videoHeight}`;
        const frames = q.totalVideoFrames;
        if (!Number.isFinite(frames)) {
          elFps.textContent = t("perf_unsupported");
          elFps.className = "ytc-perf-value";
        } else {
          if (identity !== lastVideoIdentity || lastFrameTime === null || frames < lastVideoFrames) {
            lastVideoIdentity = identity;
            lastFrameTime = now2;
            lastVideoFrames = frames;
            currentVideoFps = null;
          } else if (now2 > lastFrameTime) {
            const dt = (now2 - lastFrameTime) / 1e3;
            const df = frames - lastVideoFrames;
            if (dt >= 0.7) {
              const measuredFps = df / dt;
              currentVideoFps = measuredFps <= 240 ? Math.round(measuredFps) : null;
              lastVideoFrames = frames;
              lastFrameTime = now2;
            }
          }
          if (currentVideoFps === null) {
            elFps.textContent = t("perf_measuring");
            elFps.className = "ytc-perf-value";
          } else {
            const fps = currentVideoFps;
            elFps.textContent = `${fps} FPS`;
            if (fps >= 50) {
              elFps.className = "ytc-perf-value ytc-stat-green";
            } else if (fps >= 24) {
              elFps.className = "ytc-perf-value ytc-stat-yellow";
            } else {
              elFps.className = "ytc-perf-value ytc-stat-red";
            }
          }
        }
      } else {
        elFps.textContent = t("perf_unsupported");
        elFps.className = "ytc-perf-value";
      }
    }
    const now = performance.now();
    if (now - lastPingTime >= 1500) {
      lastPingTime = now;
      measureRealPing();
    }
    const elPing = document.getElementById("ytc-stat-ping");
    if (elPing) {
      if (currentPing !== null) {
        elPing.textContent = `${currentPing} ms`;
        if (currentPing <= 50) {
          elPing.className = "ytc-perf-value ytc-stat-green";
        } else if (currentPing <= 100) {
          elPing.className = "ytc-perf-value ytc-stat-yellow";
        } else {
          elPing.className = "ytc-perf-value ytc-stat-red";
        }
      } else {
        elPing.textContent = t("perf_measuring");
        elPing.className = "ytc-perf-value";
      }
    }
    const elSpeed = document.getElementById("ytc-stat-speed");
    if (elSpeed) {
      let speedVal = currentSpeed && now - currentSpeedTime < 15e3 ? currentSpeed : null;
      if (speedVal === null) {
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (conn && conn.downlink) speedVal = conn.downlink;
      }
      if (speedVal) {
        elSpeed.textContent = `${speedVal} Mbps`;
        const numSpeed = parseFloat(speedVal) || 0;
        if (numSpeed >= 20) {
          elSpeed.className = "ytc-perf-value ytc-stat-green";
        } else if (numSpeed >= 5) {
          elSpeed.className = "ytc-perf-value ytc-stat-yellow";
        } else {
          elSpeed.className = "ytc-perf-value ytc-stat-red";
        }
      } else {
        elSpeed.textContent = t("perf_measuring");
        elSpeed.className = "ytc-perf-value";
      }
    }
  }
  function startPerfMonitoring() {
    if (monitorInterval) return;
    lastFrameTime = null;
    lastVideoFrames = null;
    lastVideoIdentity = null;
    currentVideoFps = null;
    lastPingTime = 0;
    measureRealPing();
    updatePerfStats();
    monitorInterval = nativeSetInterval(updatePerfStats, 1e3);
  }
  function stopPerfMonitoring() {
    if (monitorInterval) {
      nativeClearInterval(monitorInterval);
      monitorInterval = null;
    }
    lastFrameTime = null;
    lastVideoFrames = null;
    lastVideoIdentity = null;
    currentVideoFps = null;
  }
  var monitorInterval, lastVideoFrames, lastFrameTime, lastVideoIdentity, currentVideoFps, lastPingTime, currentPing, currentSpeed, currentSpeedTime, isPinging;
  var init_perfMonitor = __esm({
    "src/ui/perfMonitor.js"() {
      init_i18n();
      init_nativeTimers();
      monitorInterval = null;
      lastVideoFrames = null;
      lastFrameTime = null;
      lastVideoIdentity = null;
      currentVideoFps = null;
      lastPingTime = 0;
      currentPing = null;
      currentSpeed = null;
      currentSpeedTime = 0;
      isPinging = false;
    }
  });

  // src/subtitles/aiClient.js
  function isAiConfigured(config = currentConfig) {
    const provider = config?.aiProvider || "off";
    if (provider === "off") return false;
    const key = String(config?.aiApiKey || "").trim();
    if (provider === "custom") {
      const base = String(config?.aiCustomBaseUrl || "").trim();
      return Boolean(base);
    }
    return Boolean(key);
  }
  function cleanCaptionNoise(rawText) {
    let text = String(rawText || "");
    if (!text) return "";
    text = text.replace(/[\u266a\u266b\u266c\u2669]+/g, " ").replace(/<{2,}|>{2,}/g, " ").replace(/_{2,}/g, " ").replace(/\[(?:music|applause|laughter|cheering|âm nhạc|nhạc|vỗ tay|tiếng cười|hò reo|silence|im lặng)\]/gi, " ").replace(/^\s*[-–—•]+\s*/g, "").replace(/\s{2,}/g, " ").trim();
    return text;
  }
  function extractVideoContextPack(player) {
    const ctx = { title: "", author: "", description: "", isLive: false };
    try {
      const resp = (player && typeof player.getPlayerResponse === "function" ? player.getPlayerResponse() : null) || (typeof window !== "undefined" ? window.ytInitialPlayerResponse : null);
      const details = resp?.videoDetails;
      if (details) {
        ctx.title = String(details.title || "").trim();
        ctx.author = String(details.author || "").trim();
        ctx.description = String(details.shortDescription || "").replace(/\s+/g, " ").trim().slice(0, 360);
        ctx.isLive = Boolean(details.isLiveContent || details.isLive);
      }
    } catch (e) {
    }
    if (!ctx.title && typeof document !== "undefined") {
      ctx.title = String(document.title || "").replace(/\s*-\s*YouTube\s*$/i, "").trim();
    }
    return ctx;
  }
  function buildSubtitleTranslationPrompts({ batch, prevContextLines, videoContext, targetLang }) {
    const targetName = LANG_NAME_MAP[targetLang] || targetLang || "Vietnamese";
    const systemPrompt = [
      `You are a professional YouTube subtitle translator translating into natural, idiomatic ${targetName}.`,
      "Rules:",
      "1. Use the video context and previous lines to keep pronouns, speaker tone, slang, names, and terminology consistent.",
      "2. Translate naturally like a human subtitler (concise, fluent, never word-for-word robotic).",
      '3. Remove YouTube ASR noise/artifacts such as ">>", "<<", "___", stray symbols, or filler tags.',
      '4. Preserve the exact number of items and their original index "i". Never merge or skip items.',
      '5. Return STRICT JSON only: {"translations":[{"i":0,"t":"..."}, ...]}'
    ].join("\n");
    const ctxParts = [];
    if (videoContext?.title) ctxParts.push(`Video title: ${videoContext.title}`);
    if (videoContext?.author) ctxParts.push(`Channel: ${videoContext.author}`);
    if (videoContext?.isLive) ctxParts.push("Format: Livestream");
    if (videoContext?.description) ctxParts.push(`Description: ${videoContext.description}`);
    if (Array.isArray(prevContextLines) && prevContextLines.length > 0) {
      ctxParts.push(`Recent translated lines for continuity:
${prevContextLines.slice(-4).join("\n")}`);
    }
    const payloadItems = batch.map((item, localIdx) => ({
      i: localIdx,
      text: item.text
    }));
    const userPrompt = [
      ctxParts.length > 0 ? `CONTEXT:
${ctxParts.join("\n")}
` : "",
      `Translate these ${payloadItems.length} subtitle lines to ${targetName}:`,
      JSON.stringify(payloadItems)
    ].filter(Boolean).join("\n");
    return { systemPrompt, userPrompt };
  }
  function parseAiTranslationResponse(rawContent, batch) {
    const text = String(rawContent || "").trim();
    if (!text) return null;
    const unfenced = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    try {
      const parsed = JSON.parse(unfenced);
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.translations) ? parsed.translations : null;
      if (arr && arr.length === batch.length) {
        const byLocalIdx = /* @__PURE__ */ new Map();
        for (let k = 0; k < arr.length; k++) {
          const entry = arr[k];
          if (typeof entry === "string") {
            byLocalIdx.set(k, entry);
          } else if (entry && typeof entry === "object") {
            const idxKey = typeof entry.i === "number" ? entry.i : k;
            const transVal = typeof entry.t === "string" ? entry.t : typeof entry.text === "string" ? entry.text : "";
            byLocalIdx.set(idxKey, transVal);
          }
        }
        if (byLocalIdx.size === batch.length) {
          return batch.map((item, localIdx) => ({
            index: item.index,
            transText: cleanCaptionNoise(byLocalIdx.get(localIdx) || "") || item.text
          }));
        }
      }
    } catch (e) {
    }
    const lines = unfenced.split(/\r?\n/).map((l) => l.replace(/^\s*\[?\d+\]?\s*[:.-]\s*/, "").trim()).filter(Boolean);
    if (lines.length === batch.length) {
      return batch.map((item, localIdx) => ({
        index: item.index,
        transText: cleanCaptionNoise(lines[localIdx]) || item.text
      }));
    }
    return null;
  }
  function normalizeCustomBaseUrl(rawUrl) {
    return String(rawUrl || "").trim().replace(/\/+$/, "");
  }
  async function callGeminiChat(systemPrompt, userPrompt, apiKey, signal) {
    const url = `${GEMINI_API_BASE}/models/${GEMINI_CHAT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: "application/json"
        }
      }),
      signal
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Gemini HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ""}`);
    }
    const json = await res.json();
    return json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }
  async function callOpenAiCompatibleChat({ baseUrl, model, apiKey, systemPrompt, userPrompt, useJsonMode, signal }) {
    const headers = { "content-type": "application/json" };
    if (apiKey) headers.authorization = `Bearer ${apiKey}`;
    const body = {
      model,
      temperature: 0.25,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    };
    if (useJsonMode) {
      body.response_format = { type: "json_object" };
    }
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`AI HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ""}`);
    }
    const json = await res.json();
    return json?.choices?.[0]?.message?.content || "";
  }
  async function translateBatchWithAI({
    batch,
    prevContextLines = [],
    videoContext = null,
    targetLang = "vi",
    config = currentConfig,
    signal
  }) {
    if (!isAiConfigured(config)) {
      throw new Error("AI API not configured");
    }
    const provider = config.aiProvider;
    const apiKey = String(config.aiApiKey || "").trim();
    const { systemPrompt, userPrompt } = buildSubtitleTranslationPrompts({
      batch,
      prevContextLines,
      videoContext,
      targetLang
    });
    let rawContent = "";
    if (provider === "gemini") {
      rawContent = await callGeminiChat(systemPrompt, userPrompt, apiKey, signal);
    } else if (provider === "openai") {
      rawContent = await callOpenAiCompatibleChat({
        baseUrl: OPENAI_API_BASE,
        model: OPENAI_CHAT_MODEL,
        apiKey,
        systemPrompt,
        userPrompt,
        useJsonMode: true,
        signal
      });
    } else if (provider === "custom") {
      const baseUrl = normalizeCustomBaseUrl(config.aiCustomBaseUrl);
      const model = String(config.aiCustomModel || "").trim() || OPENAI_CHAT_MODEL;
      rawContent = await callOpenAiCompatibleChat({
        baseUrl,
        model,
        apiKey,
        systemPrompt,
        userPrompt,
        useJsonMode: false,
        signal
      });
    } else {
      throw new Error("Unsupported AI provider");
    }
    const parsed = parseAiTranslationResponse(rawContent, batch);
    if (!parsed) {
      throw new Error("AI returned malformed translation JSON");
    }
    return parsed;
  }
  async function testAiConnection(config = currentConfig) {
    if (!isAiConfigured(config)) {
      return { ok: false, error: "Chưa nhập API Key" };
    }
    try {
      const provider = config.aiProvider;
      const apiKey = String(config.aiApiKey || "").trim();
      if (provider === "gemini") {
        await callGeminiChat('Reply with JSON {"ok":true}', "Ping", apiKey);
        return { ok: true, model: GEMINI_CHAT_MODEL };
      }
      if (provider === "openai") {
        await callOpenAiCompatibleChat({
          baseUrl: OPENAI_API_BASE,
          model: OPENAI_CHAT_MODEL,
          apiKey,
          systemPrompt: 'Reply with JSON {"ok":true}',
          userPrompt: "Ping",
          useJsonMode: true
        });
        return { ok: true, model: OPENAI_CHAT_MODEL };
      }
      if (provider === "custom") {
        const baseUrl = normalizeCustomBaseUrl(config.aiCustomBaseUrl);
        const model = String(config.aiCustomModel || "").trim() || OPENAI_CHAT_MODEL;
        await callOpenAiCompatibleChat({
          baseUrl,
          model,
          apiKey,
          systemPrompt: "Reply OK",
          userPrompt: "Ping",
          useJsonMode: false
        });
        return { ok: true, model };
      }
      return { ok: false, error: "Nhà cung cấp không hợp lệ" };
    } catch (err) {
      return { ok: false, error: err?.message || "Lỗi kết nối" };
    }
  }
  var GEMINI_API_BASE, GEMINI_CHAT_MODEL, OPENAI_API_BASE, OPENAI_CHAT_MODEL, LANG_NAME_MAP;
  var init_aiClient = __esm({
    "src/subtitles/aiClient.js"() {
      init_config();
      GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
      GEMINI_CHAT_MODEL = "gemini-2.5-flash";
      OPENAI_API_BASE = "https://api.openai.com/v1";
      OPENAI_CHAT_MODEL = "gpt-4o-mini";
      LANG_NAME_MAP = {
        vi: "Vietnamese",
        en: "English",
        ja: "Japanese",
        ko: "Korean",
        "zh-CN": "Simplified Chinese",
        "zh-TW": "Traditional Chinese",
        es: "Spanish",
        fr: "French",
        de: "German",
        pt: "Portuguese",
        ru: "Russian",
        th: "Thai",
        id: "Indonesian",
        hi: "Hindi",
        it: "Italian"
      };
    }
  });

  // src/subtitles/subtitleParser.js
  function decodeHtmlText(str) {
    return String(str || "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/?(?:p|div|li|tr)>/gi, "\n").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&nbsp;/gi, " ").replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    }).replace(/&#(\d+);/g, (_, n) => {
      const code = parseInt(n, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
  }
  function stripCueMarkup(str) {
    return decodeHtmlText(String(str || "")).replace(/\{\\[^}]*\}/g, "").replace(/<\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?>/g, "").replace(/<\/?[a-zA-Z][^>]*>/g, "").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  }
  function decodeSubtitleBuffer(buffer) {
    if (!buffer) return "";
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (bytes.length >= 2) {
      if (bytes[0] === 255 && bytes[1] === 254) {
        return new TextDecoder("utf-16le").decode(bytes.subarray(2));
      }
      if (bytes[0] === 254 && bytes[1] === 255) {
        return new TextDecoder("utf-16be").decode(bytes.subarray(2));
      }
    }
    if (bytes.length >= 3 && bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191) {
      return new TextDecoder("utf-8").decode(bytes.subarray(3));
    }
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (e) {
      try {
        return new TextDecoder("windows-1252").decode(bytes);
      } catch (e2) {
        return new TextDecoder("utf-8").decode(bytes);
      }
    }
  }
  function parseFlexibleTimestampMs(raw, { tickRate = 1e7, frameRate = 25 } = {}) {
    if (typeof raw === "number" && Number.isFinite(raw)) {
      return Math.max(0, Math.round(raw));
    }
    const str = String(raw || "").trim();
    if (!str) return null;
    const tickMatch = str.match(/^([\d.]+)\s*t$/i);
    if (tickMatch) {
      return Math.max(0, Math.round(parseFloat(tickMatch[1]) / tickRate * 1e3));
    }
    const msMatch = str.match(/^([\d.]+)\s*ms$/i);
    if (msMatch) {
      return Math.max(0, Math.round(parseFloat(msMatch[1])));
    }
    const secMatch = str.match(/^([\d.]+)\s*s$/i);
    if (secMatch) {
      return Math.max(0, Math.round(parseFloat(secMatch[1]) * 1e3));
    }
    const minMatch = str.match(/^([\d.]+)\s*m$/i);
    if (minMatch) {
      return Math.max(0, Math.round(parseFloat(minMatch[1]) * 6e4));
    }
    const hrMatch = str.match(/^([\d.]+)\s*h$/i);
    if (hrMatch) {
      return Math.max(0, Math.round(parseFloat(hrMatch[1]) * 36e5));
    }
    const frameTimeMatch = str.match(/^(\d+):(\d{1,2}):(\d{1,2}):(\d{1,3})$/);
    if (frameTimeMatch) {
      const h = parseInt(frameTimeMatch[1], 10);
      const m = parseInt(frameTimeMatch[2], 10);
      const s = parseInt(frameTimeMatch[3], 10);
      const f = parseInt(frameTimeMatch[4], 10);
      return Math.max(0, (h * 3600 + m * 60 + s) * 1e3 + Math.round(f / frameRate * 1e3));
    }
    const hmsMatch = str.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,:](\d{1,6}))?$/);
    if (hmsMatch) {
      const h = hmsMatch[1] ? parseInt(hmsMatch[1], 10) : 0;
      const m = parseInt(hmsMatch[2], 10);
      const s = parseInt(hmsMatch[3], 10);
      let ms = 0;
      if (hmsMatch[4]) {
        const frac = hmsMatch[4].slice(0, 3);
        ms = parseInt(frac.padEnd(3, "0"), 10);
      }
      if (m >= 60 || s >= 60) return null;
      return Math.max(0, (h * 3600 + m * 60 + s) * 1e3 + ms);
    }
    if (/^\d+(?:\.\d+)?$/.test(str)) {
      return Math.max(0, Math.round(parseFloat(str) * 1e3));
    }
    return null;
  }
  function finalizeCues(rawCues) {
    if (!Array.isArray(rawCues) || rawCues.length === 0) return [];
    const cleaned = [];
    for (const cue of rawCues) {
      const startMs = Math.max(0, Math.floor(Number(cue.startMs)));
      let endMs = Math.floor(Number(cue.endMs));
      if (!Number.isFinite(startMs)) continue;
      if (!Number.isFinite(endMs) || endMs <= startMs) {
        endMs = startMs + 3e3;
      }
      const text = cleanCaptionNoise(String(cue.text ?? cue.origText ?? "").replace(/\n+/g, " "));
      if (!text) continue;
      cleaned.push({ startMs, endMs, origText: text });
    }
    cleaned.sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
    const out = [];
    for (const cue of cleaned) {
      const prev = out[out.length - 1];
      if (!prev) {
        out.push(cue);
        continue;
      }
      if (Math.abs(cue.startMs - prev.startMs) <= 120) {
        if (prev.origText !== cue.origText) {
          prev.origText = `${prev.origText} ${cue.origText}`.replace(/\s{2,}/g, " ").trim();
        }
        prev.endMs = Math.max(prev.endMs, cue.endMs);
        continue;
      }
      if (prev.endMs > cue.startMs) {
        prev.endMs = cue.startMs;
      }
      out.push(cue);
    }
    return out;
  }
  function parseSrtOrVtt(normalized) {
    const lines = normalized.split("\n");
    const cues = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();
      if (i === 0 && /^WEBVTT\b/i.test(line)) {
        while (i < lines.length && lines[i].trim() !== "") i++;
        i++;
        continue;
      }
      if (/^(STYLE|REGION|NOTE)\b/i.test(line)) {
        while (i < lines.length && lines[i].trim() !== "") i++;
        i++;
        continue;
      }
      const arrowMatch = line.match(/^((?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,6})?)\s*-->\s*((?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,6})?)(?:\s+.*)?$/);
      if (arrowMatch) {
        const startMs = parseFlexibleTimestampMs(arrowMatch[1]);
        const endMs = parseFlexibleTimestampMs(arrowMatch[2]);
        i++;
        const textLines = [];
        while (i < lines.length && lines[i].trim() !== "") {
          if (/^(?:(?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,6})?)\s*-->/.test(lines[i].trim())) break;
          textLines.push(lines[i]);
          i++;
        }
        const text = stripCueMarkup(textLines.join("\n"));
        if (startMs !== null && text) {
          cues.push({ startMs, endMs: endMs ?? startMs + 3e3, text });
        }
        continue;
      }
      i++;
    }
    return cues;
  }
  function parseSbvOrSubViewer(normalized) {
    const lines = normalized.split("\n");
    const cues = [];
    let i = 0;
    const rangeRegex = /^(\d+:\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)\s*,\s*(\d+:\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)\s*$/;
    while (i < lines.length) {
      const line = lines[i].trim();
      const m = line.match(rangeRegex);
      if (m) {
        const startMs = parseFlexibleTimestampMs(m[1]);
        const endMs = parseFlexibleTimestampMs(m[2]);
        i++;
        const textLines = [];
        while (i < lines.length && lines[i].trim() !== "" && !rangeRegex.test(lines[i].trim())) {
          textLines.push(lines[i].replace(/\[br\]/gi, "\n"));
          i++;
        }
        const text = stripCueMarkup(textLines.join("\n"));
        if (startMs !== null && text) {
          cues.push({ startMs, endMs: endMs ?? startMs + 3e3, text });
        }
        continue;
      }
      i++;
    }
    return cues;
  }
  function parseMicroDvd(normalized) {
    const lines = normalized.split("\n");
    let fps = 23.976;
    const cues = [];
    const mdvdRegex = /^\{(\d+)\}\{(\d*)\}(.*)$/;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      const m = line.match(mdvdRegex);
      if (!m) continue;
      const fStart = parseInt(m[1], 10);
      const fEnd = m[2] ? parseInt(m[2], 10) : fStart + Math.round(fps * 3);
      const body = m[3].trim();
      if (fStart <= 1 && fEnd <= 1 && /^\d+(?:[.,]\d+)?$/.test(body)) {
        const parsedFps = parseFloat(body.replace(",", "."));
        if (parsedFps > 5 && parsedFps < 240) {
          fps = parsedFps;
          continue;
        }
      }
      const startMs = Math.round(fStart / fps * 1e3);
      const endMs = Math.round(Math.max(fStart + 1, fEnd) / fps * 1e3);
      const text = stripCueMarkup(
        body.replace(/\|/g, "\n").replace(/\{[^}]*\}/g, "")
      );
      if (text) cues.push({ startMs, endMs, text });
    }
    return cues;
  }
  function parseAssOrSsa(normalized) {
    const lines = normalized.split("\n");
    let inEvents = false;
    let formatCols = ["layer", "start", "end", "style", "name", "marginl", "marginr", "marginv", "effect", "text"];
    const cues = [];
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith(";")) continue;
      if (/^\[(.+)\]$/.test(line)) {
        inEvents = /^\[events\]$/i.test(line);
        continue;
      }
      if (!inEvents) continue;
      if (/^Format:/i.test(line)) {
        formatCols = line.slice(line.indexOf(":") + 1).split(",").map((c) => c.trim().toLowerCase());
        continue;
      }
      if (/^Dialogue:/i.test(line)) {
        const payload = line.slice(line.indexOf(":") + 1).trim();
        const textIdx = formatCols.indexOf("text");
        const startIdx = formatCols.indexOf("start");
        const endIdx = formatCols.indexOf("end");
        const maxSplit = textIdx >= 0 ? textIdx : formatCols.length - 1;
        const parts = [];
        let cursor = 0;
        for (let k = 0; k < maxSplit; k++) {
          const comma = payload.indexOf(",", cursor);
          if (comma === -1) break;
          parts.push(payload.slice(cursor, comma).trim());
          cursor = comma + 1;
        }
        parts.push(payload.slice(cursor));
        const startMs = parseFlexibleTimestampMs(parts[startIdx >= 0 ? startIdx : 1]);
        const endMs = parseFlexibleTimestampMs(parts[endIdx >= 0 ? endIdx : 2]);
        let rawText = parts[textIdx >= 0 ? textIdx : parts.length - 1] || "";
        if (/\{\\p[1-9]\d*\}/.test(rawText)) continue;
        rawText = rawText.replace(/\\N/g, "\n").replace(/\\n/g, "\n").replace(/\\h/g, " ");
        const text = stripCueMarkup(rawText);
        if (startMs !== null && text) {
          cues.push({ startMs, endMs: endMs ?? startMs + 3e3, text });
        }
      }
    }
    return cues;
  }
  function parseLrc(normalized) {
    const lines = normalized.split("\n");
    let offsetMs = 0;
    const rawEntries = [];
    const tagRegex = /\[(\d{1,3}:\d{2}(?:[.:]\d{1,3})?)\]/g;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      const offMatch = line.match(/^\[offset\s*:\s*([+-]?\d+)\s*\]$/i);
      if (offMatch) {
        offsetMs = parseInt(offMatch[1], 10) || 0;
        continue;
      }
      const timestamps = [];
      let lastEnd = 0;
      let m;
      tagRegex.lastIndex = 0;
      while ((m = tagRegex.exec(line)) !== null) {
        const ms = parseFlexibleTimestampMs(m[1].replace(/:/g, (ch, idx, s) => idx > 2 ? "." : ch));
        if (ms !== null) timestamps.push(ms);
        lastEnd = tagRegex.lastIndex;
      }
      if (timestamps.length === 0) continue;
      const lyric = stripCueMarkup(line.slice(lastEnd));
      if (!lyric) continue;
      for (const t2 of timestamps) {
        rawEntries.push({ startMs: Math.max(0, t2 + offsetMs), text: lyric });
      }
    }
    rawEntries.sort((a, b) => a.startMs - b.startMs);
    return rawEntries.map((entry, idx) => {
      const nextStart = rawEntries[idx + 1]?.startMs;
      const endMs = nextStart && nextStart > entry.startMs ? Math.min(entry.startMs + 8e3, nextStart) : entry.startMs + 4e3;
      return { startMs: entry.startMs, endMs, text: entry.text };
    });
  }
  function parseXmlOrTtmlOrSami(trimmed) {
    const cues = [];
    let m;
    const textRegex = /<text\b[^>]*\bstart=["']([\d.]+)["'](?:[^>]*\bdur=["']([\d.]+)["'])?[^>]*>([\s\S]*?)<\/text>/gi;
    while ((m = textRegex.exec(trimmed)) !== null) {
      const startMs = Math.round(parseFloat(m[1]) * 1e3);
      const durMs = Math.round((parseFloat(m[2]) || 2.5) * 1e3);
      const text = stripCueMarkup(m[3]);
      if (Number.isFinite(startMs) && text) cues.push({ startMs, endMs: startMs + durMs, text });
    }
    if (cues.length > 0) return cues;
    const srvRegex = /<p\b[^>]*\bt=["'](\d+)["'](?:[^>]*\bd=["'](\d+)["'])?[^>]*>([\s\S]*?)<\/p>/gi;
    while ((m = srvRegex.exec(trimmed)) !== null) {
      const startMs = parseInt(m[1], 10);
      const durMs = parseInt(m[2], 10) || 2500;
      const text = stripCueMarkup(m[3]);
      if (Number.isFinite(startMs) && text) cues.push({ startMs, endMs: startMs + durMs, text });
    }
    if (cues.length > 0) return cues;
    const tickMatch = trimmed.match(/ttp:tickRate=["'](\d+)["']/i);
    const fpsMatch = trimmed.match(/ttp:frameRate=["'](\d+(?:\.\d+)?)["']/i);
    const opts = {
      tickRate: tickMatch ? parseInt(tickMatch[1], 10) : 1e7,
      frameRate: fpsMatch ? parseFloat(fpsMatch[1]) : 25
    };
    const ttmlRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    while ((m = ttmlRegex.exec(trimmed)) !== null) {
      const attrs = m[1];
      const beginMatch = attrs.match(/\bbegin=["']([^"']+)["']/i);
      if (!beginMatch) continue;
      const endMatch = attrs.match(/\bend=["']([^"']+)["']/i);
      const durMatch = attrs.match(/\bdur=["']([^"']+)["']/i);
      const startMs = parseFlexibleTimestampMs(beginMatch[1], opts);
      if (startMs === null) continue;
      let endMs = endMatch ? parseFlexibleTimestampMs(endMatch[1], opts) : null;
      if (endMs === null && durMatch) {
        const durMs = parseFlexibleTimestampMs(durMatch[1], opts);
        if (durMs !== null) endMs = startMs + durMs;
      }
      const text = stripCueMarkup(m[2]);
      if (text) cues.push({ startMs, endMs: endMs ?? startMs + 3e3, text });
    }
    if (cues.length > 0) return cues;
    const syncRegex = /<sync\b[^>]*start=["']?(\d+)["']?[^>]*>([\s\S]*?)(?=<sync\b|<\/body>|$)/gi;
    const samiRaw = [];
    while ((m = syncRegex.exec(trimmed)) !== null) {
      const startMs = parseInt(m[1], 10);
      const text = stripCueMarkup(m[2]);
      if (Number.isFinite(startMs)) {
        samiRaw.push({ startMs, text });
      }
    }
    for (let idx = 0; idx < samiRaw.length; idx++) {
      if (!samiRaw[idx].text) continue;
      const nextStart = samiRaw[idx + 1]?.startMs;
      const endMs = nextStart && nextStart > samiRaw[idx].startMs ? nextStart : samiRaw[idx].startMs + 3e3;
      cues.push({ startMs: samiRaw[idx].startMs, endMs, text: samiRaw[idx].text });
    }
    return cues;
  }
  function parseJsonSubtitles(trimmed) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed?.events)) {
        const out = [];
        for (const ev of parsed.events) {
          if (!Array.isArray(ev?.segs) || typeof ev.tStartMs !== "number") continue;
          const text = stripCueMarkup(ev.segs.map((s) => typeof s?.utf8 === "string" ? s.utf8 : "").join(""));
          if (!text) continue;
          const startMs = Math.max(0, Math.floor(ev.tStartMs));
          const durMs = Math.max(500, Math.floor(ev.dDurationMs || 2500));
          out.push({ startMs, endMs: startMs + durMs, text });
        }
        return out;
      }
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.cues) ? parsed.cues : null;
      if (arr) {
        const out = [];
        for (const item of arr) {
          if (!item || typeof item !== "object") continue;
          const rawStart = item.startMs ?? item.start ?? item.startTime ?? item.from;
          const rawEnd = item.endMs ?? item.end ?? item.endTime ?? item.to;
          const rawDur = item.durMs ?? item.dur ?? item.duration;
          let startMs = typeof rawStart === "number" ? item.startMs !== void 0 ? rawStart : rawStart < 1e5 && (item.start !== void 0 || item.startTime !== void 0) ? rawStart * 1e3 : rawStart : parseFlexibleTimestampMs(rawStart);
          if (startMs === null || !Number.isFinite(startMs)) continue;
          let endMs = rawEnd !== void 0 ? typeof rawEnd === "number" ? item.endMs !== void 0 ? rawEnd : rawEnd < 1e5 && (item.end !== void 0 || item.endTime !== void 0) ? rawEnd * 1e3 : rawEnd : parseFlexibleTimestampMs(rawEnd) : null;
          if (endMs === null && rawDur !== void 0) {
            const dMs = typeof rawDur === "number" ? item.durMs !== void 0 ? rawDur : rawDur * 1e3 : parseFlexibleTimestampMs(rawDur);
            if (dMs !== null) endMs = startMs + dMs;
          }
          const text = stripCueMarkup(item.transText || item.origText || item.text || item.content || "");
          if (text) out.push({ startMs, endMs: endMs ?? startMs + 3e3, text });
        }
        return out;
      }
    } catch (e) {
    }
    return [];
  }
  function parseTimestampedTxt(normalized) {
    const lines = normalized.split("\n");
    const entries = [];
    const inlineTs = /^\[?((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]?(?:\s+[-–—:]?\s*|\t+)(.+)$/;
    const soloTs = /^\[?((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]?$/;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const mInline = line.match(inlineTs);
      if (mInline) {
        const startMs = parseFlexibleTimestampMs(mInline[1]);
        const text = stripCueMarkup(mInline[2]);
        if (startMs !== null && text) entries.push({ startMs, text });
        continue;
      }
      const mSolo = line.match(soloTs);
      if (mSolo) {
        const startMs = parseFlexibleTimestampMs(mSolo[1]);
        const textLines = [];
        let j = i + 1;
        while (j < lines.length && lines[j].trim() !== "" && !soloTs.test(lines[j].trim()) && !inlineTs.test(lines[j].trim())) {
          textLines.push(lines[j]);
          j++;
        }
        const text = stripCueMarkup(textLines.join("\n"));
        if (startMs !== null && text) {
          entries.push({ startMs, text });
          i = j - 1;
        }
      }
    }
    entries.sort((a, b) => a.startMs - b.startMs);
    return entries.map((entry, idx) => {
      const nextStart = entries[idx + 1]?.startMs;
      const endMs = nextStart && nextStart > entry.startMs ? Math.min(entry.startMs + 1e4, nextStart) : entry.startMs + 4e3;
      return { startMs: entry.startMs, endMs, text: entry.text };
    });
  }
  function parseSubtitleFile(rawContent, filename = "") {
    if (!rawContent || typeof rawContent !== "string") return [];
    const normalized = rawContent.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const trimmed = normalized.trim();
    if (!trimmed) return [];
    const ext = String(filename || "").trim().toLowerCase().split(".").pop();
    let rawCues = [];
    if (ext === "json" || ext === "json3" || trimmed.startsWith("{") || trimmed.startsWith("[")) {
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        rawCues = parseJsonSubtitles(trimmed);
        if (rawCues.length > 0) return finalizeCues(rawCues);
      }
    }
    if (ext === "xml" || ext === "ttml" || ext === "dfxp" || ext === "srv1" || ext === "srv2" || ext === "srv3" || ext === "smi" || ext === "sami" || trimmed.startsWith("<")) {
      if (trimmed.includes("<")) {
        rawCues = parseXmlOrTtmlOrSami(trimmed);
        if (rawCues.length > 0) return finalizeCues(rawCues);
      }
    }
    if (ext === "ass" || ext === "ssa" || /\[Script Info\]/i.test(trimmed) || /^Dialogue:/im.test(trimmed)) {
      rawCues = parseAssOrSsa(normalized);
      if (rawCues.length > 0) return finalizeCues(rawCues);
    }
    if (ext === "srt" || ext === "vtt" || /^WEBVTT\b/i.test(trimmed) || /-->/.test(trimmed)) {
      rawCues = parseSrtOrVtt(normalized);
      if (rawCues.length > 0) return finalizeCues(rawCues);
    }
    if (/^\{\d+\}\{\d*\}/m.test(trimmed)) {
      rawCues = parseMicroDvd(normalized);
      if (rawCues.length > 0) return finalizeCues(rawCues);
    }
    if (ext === "sbv" || ext === "sub" || /^\d+:\d{1,2}:\d{1,2}[.,]\d{1,3}\s*,\s*\d+:\d{1,2}:\d{1,2}/m.test(trimmed)) {
      rawCues = parseSbvOrSubViewer(normalized);
      if (rawCues.length > 0) return finalizeCues(rawCues);
    }
    if (ext === "lrc" || /^\[\d{1,3}:\d{2}[.:]\d{1,3}\]/m.test(trimmed)) {
      rawCues = parseLrc(normalized);
      if (rawCues.length > 0) return finalizeCues(rawCues);
    }
    rawCues = parseTimestampedTxt(normalized);
    return finalizeCues(rawCues);
  }
  var SUPPORTED_SUBTITLE_EXTENSIONS;
  var init_subtitleParser = __esm({
    "src/subtitles/subtitleParser.js"() {
      init_aiClient();
      SUPPORTED_SUBTITLE_EXTENSIONS = [
        ".srt",
        ".vtt",
        ".ass",
        ".ssa",
        ".sbv",
        ".sub",
        ".lrc",
        ".ttml",
        ".dfxp",
        ".xml",
        ".srv1",
        ".srv2",
        ".srv3",
        ".smi",
        ".sami",
        ".json",
        ".json3",
        ".txt"
      ];
    }
  });

  // src/subtitles/subtitleEngine.js
  function notifyStatus() {
    if (errorResetTimer) {
      nativeClearTimeout(errorResetTimer);
      errorResetTimer = null;
    }
    const snapshot = getSubtitleStatus();
    for (const fn of statusListeners) {
      try {
        fn(snapshot);
      } catch (e) {
      }
    }
    if (activeStatus === "error") {
      errorResetTimer = nativeSetTimeout(() => {
        errorResetTimer = null;
        if (activeStatus === "error") {
          activeStatus = "idle";
          activeError = "";
          notifyStatus();
        }
      }, 3e3);
    }
  }
  function onSubtitleStatusChange(fn) {
    if (typeof fn === "function") statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  }
  function getSubtitleStatus() {
    return {
      videoId: activeVideoId,
      status: activeStatus,
      progress: activeProgress,
      error: activeError,
      cueCount: activeTranslatedCues ? activeTranslatedCues.length : 0,
      sourceKey: activeSourceKey,
      targetLang: activeTargetLang,
      isActive: !!(activeTranslatedCues?.length || activeStatus === "live"),
      externalFile: externalSubtitleFile ? {
        key: externalSubtitleFile.key,
        name: externalSubtitleFile.name,
        cueCount: externalSubtitleFile.cues.length,
        isTranslated: externalSubIsTranslated
      } : null
    };
  }
  function loadExternalSubtitleFile(rawText, filename = "subtitle.srt") {
    const cues = parseSubtitleFile(rawText, filename);
    if (!cues || cues.length === 0) {
      return { ok: false, error: "empty_file", cueCount: 0 };
    }
    const vid = getCurrentWatchVideoId2();
    stopSubtitleTranslation();
    activeVideoId = vid;
    const cleanName = String(filename || "subtitle.srt").trim() || "subtitle.srt";
    const fileKey = `file:${cleanName}`;
    externalSubtitleFile = { key: fileKey, name: cleanName, cues };
    externalSubIsTranslated = false;
    const readyCues = cues.map((c) => ({ ...c, transText: c.origText }));
    activeSourceKey = fileKey;
    activeTargetLang = resolveDefaultTargetLang();
    activeTranslatedCues = readyCues;
    activeStatus = "ready";
    activeProgress = 100;
    activeError = "";
    notifyStatus();
    startPlaybackSyncLoop();
    return { ok: true, key: fileKey, name: cleanName, cueCount: readyCues.length };
  }
  function replayExternalSubtitleFile() {
    if (!externalSubtitleFile || !externalSubtitleFile.cues?.length) return false;
    const vid = getCurrentWatchVideoId2();
    stopSubtitleTranslation();
    activeVideoId = vid;
    activeSourceKey = externalSubtitleFile.key;
    activeTargetLang = resolveDefaultTargetLang();
    activeTranslatedCues = externalSubtitleFile.cues.map((c) => ({ ...c, transText: c.origText }));
    externalSubIsTranslated = false;
    activeStatus = "ready";
    activeProgress = 100;
    activeError = "";
    notifyStatus();
    startPlaybackSyncLoop();
    return true;
  }
  function normalizeLangCode(raw) {
    if (!raw || typeof raw !== "string") return "";
    const trimmed = raw.trim();
    if (!trimmed || trimmed === "auto") return "";
    const lower = trimmed.toLowerCase().replace("_", "-");
    if (lower === "zh-cn" || lower === "zh-hans" || lower === "zh-sg") return "zh-CN";
    if (lower === "zh-tw" || lower === "zh-hant" || lower === "zh-hk") return "zh-TW";
    return lower.split("-")[0];
  }
  function resolveDefaultTargetLang(config = currentConfig, nav = typeof navigator !== "undefined" ? navigator : null) {
    const explicit = normalizeLangCode(config?.subtitleTargetLang);
    if (explicit) return explicit;
    const uiLang = normalizeLangCode(config?.language);
    if (uiLang) return uiLang;
    const browserLang = normalizeLangCode(nav?.language || (Array.isArray(nav?.languages) ? nav.languages[0] : ""));
    return browserLang || "vi";
  }
  function decodeHtmlEntities(str) {
    return String(str || "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();
  }
  function parseTimedtextPayload(rawText) {
    if (!rawText || typeof rawText !== "string") return [];
    const trimmed = rawText.trim();
    if (!trimmed) return [];
    const rawCues = [];
    if (trimmed.startsWith("{")) {
      try {
        const json = JSON.parse(trimmed);
        const events = Array.isArray(json?.events) ? json.events : [];
        for (const ev of events) {
          if (!Array.isArray(ev?.segs) || typeof ev.tStartMs !== "number") continue;
          const text = ev.segs.map((s) => typeof s?.utf8 === "string" ? s.utf8 : "").join("").replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim();
          if (!text) continue;
          const startMs = Math.max(0, Math.floor(ev.tStartMs));
          const durMs = Math.max(800, Math.floor(ev.dDurationMs || 2500));
          rawCues.push({ startMs, endMs: startMs + durMs, text });
        }
      } catch (e) {
        return [];
      }
    } else if (trimmed.startsWith("<")) {
      const textRegex = /<text\b[^>]*start="([\d.]+)"(?:[^>]*dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/gi;
      let m;
      while ((m = textRegex.exec(trimmed)) !== null) {
        const startMs = Math.round(parseFloat(m[1]) * 1e3);
        const durMs = Math.round((parseFloat(m[2]) || 2.5) * 1e3);
        const text = decodeHtmlEntities(m[3].replace(/<[^>]+>/g, " "));
        if (Number.isFinite(startMs) && text) {
          rawCues.push({ startMs, endMs: startMs + Math.max(800, durMs), text });
        }
      }
      if (rawCues.length === 0) {
        const pRegex = /<p\b[^>]*t="(\d+)"(?:[^>]*d="(\d+)")?[^>]*>([\s\S]*?)<\/p>/gi;
        while ((m = pRegex.exec(trimmed)) !== null) {
          const startMs = parseInt(m[1], 10);
          const durMs = parseInt(m[2], 10) || 2500;
          const text = decodeHtmlEntities(m[3].replace(/<[^>]+>/g, " "));
          if (Number.isFinite(startMs) && text) {
            rawCues.push({ startMs, endMs: startMs + Math.max(800, durMs), text });
          }
        }
      }
    }
    return mergeRawCues(rawCues);
  }
  function mergeRawCues(rawCues) {
    if (!Array.isArray(rawCues) || rawCues.length === 0) return [];
    const sorted = [...rawCues].sort((a, b) => a.startMs - b.startMs);
    const merged = [];
    for (const cue of sorted) {
      const text = cleanCaptionNoise(cue.text || "");
      if (!text) continue;
      const prev = merged[merged.length - 1];
      if (!prev) {
        merged.push({ startMs: cue.startMs, endMs: cue.endMs, origText: text });
        continue;
      }
      if (prev.origText === text && cue.startMs - prev.startMs < 1500) {
        prev.endMs = Math.max(prev.endMs, cue.endMs);
        continue;
      }
      const gapMs = cue.startMs - prev.endMs;
      const combinedLen = prev.origText.length + 1 + text.length;
      const combinedDur = cue.endMs - prev.startMs;
      const prevEndsSentence = /[.?!。？！]$/.test(prev.origText);
      if (!prevEndsSentence && gapMs <= 650 && combinedLen <= 115 && combinedDur <= 6e3) {
        prev.origText = `${prev.origText} ${text}`.replace(/\s{2,}/g, " ").trim();
        prev.endMs = Math.max(prev.endMs, cue.endMs);
      } else {
        if (prev.endMs > cue.startMs) {
          prev.endMs = cue.startMs;
        }
        merged.push({ startMs: cue.startMs, endMs: cue.endMs, origText: text });
      }
    }
    return merged;
  }
  function findCueAtTime(cues, timeMs) {
    if (!Array.isArray(cues) || cues.length === 0) return -1;
    let lo = 0;
    let hi = cues.length - 1;
    let candidate = -1;
    while (lo <= hi) {
      const mid = lo + hi >> 1;
      if (cues[mid].startMs <= timeMs) {
        candidate = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (candidate >= 0 && timeMs <= cues[candidate].endMs + 250) {
      return candidate;
    }
    return -1;
  }
  function mergeYouTubeAutoTranslatedCues(rawCues = [], ytTransCues = []) {
    if (!Array.isArray(rawCues) || rawCues.length === 0) {
      return { coveredCues: [], missingCues: [] };
    }
    if (!Array.isArray(ytTransCues) || ytTransCues.length === 0) {
      return { coveredCues: [], missingCues: rawCues };
    }
    const covered = new Uint8Array(rawCues.length);
    const coveredCues = [];
    let scanStart = 0;
    for (let j = 0; j < ytTransCues.length; j++) {
      const yt = ytTransCues[j];
      const ytText = String(yt?.origText || "").trim();
      if (!ytText) continue;
      while (scanStart < rawCues.length && rawCues[scanStart].endMs < yt.startMs - 400) {
        scanStart++;
      }
      const matchedOrig = [];
      for (let i = scanStart; i < rawCues.length; i++) {
        const raw = rawCues[i];
        if (raw.startMs > yt.endMs + 400) break;
        const overlapMs = Math.min(raw.endMs, yt.endMs) - Math.max(raw.startMs, yt.startMs);
        const rawMid = (raw.startMs + raw.endMs) / 2;
        const midInside = rawMid >= yt.startMs - 300 && rawMid <= yt.endMs + 300;
        if (overlapMs > 150 || midInside) {
          covered[i] = 1;
          if (raw.origText) matchedOrig.push(raw.origText);
        }
      }
      coveredCues.push({
        startMs: yt.startMs,
        endMs: yt.endMs,
        origText: matchedOrig.length > 0 ? matchedOrig.join(" ") : ytText,
        transText: ytText
      });
    }
    if (coveredCues.length === 0) {
      return { coveredCues: [], missingCues: rawCues };
    }
    let sampled = 0;
    let identical = 0;
    const step = Math.max(1, Math.floor(coveredCues.length / 12));
    for (let k = 0; k < coveredCues.length && sampled < 12; k += step) {
      const origNorm = coveredCues[k].origText.toLowerCase().replace(/\s+/g, " ").trim();
      const transNorm = coveredCues[k].transText.toLowerCase().replace(/\s+/g, " ").trim();
      if (origNorm.length >= 12) {
        sampled++;
        if (origNorm === transNorm) identical++;
      }
    }
    if (sampled >= 3 && identical / sampled >= 0.85) {
      return { coveredCues: [], missingCues: rawCues };
    }
    const missingCues = [];
    for (let i = 0; i < rawCues.length; i++) {
      if (!covered[i]) missingCues.push(rawCues[i]);
    }
    return { coveredCues, missingCues };
  }
  function buildTranslationBatches(cues, maxChars = MAX_BATCH_CHARS) {
    const batches = [];
    let current = [];
    let currentLen = 0;
    for (let i = 0; i < cues.length; i++) {
      const text = (cues[i].origText || "").replace(/\r?\n/g, " ").trim();
      const estimated = text.length + 16;
      if (current.length > 0 && currentLen + estimated > maxChars) {
        batches.push(current);
        current = [];
        currentLen = 0;
      }
      current.push({ index: i, text });
      currentLen += estimated;
    }
    if (current.length > 0) batches.push(current);
    return batches;
  }
  function recordTimedtextResponse(urlStr, responseText) {
    try {
      const u = new URL(urlStr, typeof location !== "undefined" ? location.origin : "https://www.youtube.com");
      const vid = u.searchParams.get("v") || getCurrentWatchVideoId2();
      const lang = u.searchParams.get("lang") || "";
      const kind = u.searchParams.get("kind") || "";
      const tlang = u.searchParams.get("tlang") || "";
      const pot = u.searchParams.get("pot") || "";
      const isPartialSegment = u.searchParams.has("sq") || u.searchParams.has("start") || u.searchParams.has("range");
      if (vid && u.pathname.includes("/api/timedtext")) {
        const cleanUrl = new URL(u.toString());
        cleanUrl.searchParams.delete("sq");
        cleanUrl.searchParams.delete("start");
        cleanUrl.searchParams.delete("dur");
        cleanUrl.searchParams.delete("range");
        cleanUrl.searchParams.delete("offset");
        cleanUrl.searchParams.delete("t");
        capturedTimedtextUrlByVideo.set(vid, cleanUrl.toString());
      }
      if (vid && pot) {
        capturedPotByVideo.set(vid, pot);
      }
      if (vid && lang && !tlang && !isPartialSegment && responseText && responseText.length > 20) {
        const cues = parseTimedtextPayload(responseText);
        if (cues.length > 0) {
          const key = `${vid}:${lang}:${kind}`;
          const prev = capturedCuesByKey.get(key);
          if (!prev || cues.length >= prev.length) {
            capturedCuesByKey.set(key, cues);
            capturedCuesByKey.set(`${vid}:${lang}:`, cues);
          }
          for (const waiter of [...pendingTimedtextWaiters]) {
            if (waiter.videoId === vid && (!waiter.lang || waiter.lang === lang)) {
              pendingTimedtextWaiters.delete(waiter);
              waiter.resolve(cues);
            }
          }
        }
      }
    } catch (e) {
    }
  }
  function initSubtitleInterceptor() {
    if (interceptorInstalled || typeof window === "undefined") return;
    interceptorInstalled = true;
    if (typeof window.fetch === "function") {
      const origFetch = window.fetch;
      window.fetch = function(...args) {
        const urlStr = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
        const promise = origFetch.apply(this, args);
        if (urlStr && urlStr.includes("/api/timedtext")) {
          promise.then((res) => {
            if (res && res.ok) {
              res.clone().text().then((txt) => recordTimedtextResponse(urlStr, txt)).catch(() => {
              });
            }
          }).catch(() => {
          });
        }
        return promise;
      };
    }
    if (typeof XMLHttpRequest !== "undefined" && XMLHttpRequest.prototype) {
      const origOpen = XMLHttpRequest.prototype.open;
      const origSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        this._ytcUrl = typeof url === "string" ? url : String(url || "");
        return origOpen.call(this, method, url, ...rest);
      };
      XMLHttpRequest.prototype.send = function(...args) {
        if (this._ytcUrl && this._ytcUrl.includes("/api/timedtext")) {
          this.addEventListener("load", () => {
            try {
              if (this.status >= 200 && this.status < 300) {
                let text = "";
                const rt = this.responseType || "";
                if (rt === "" || rt === "text") {
                  text = this.responseText || "";
                } else if (rt === "json" && this.response) {
                  text = JSON.stringify(this.response);
                } else if (rt === "arraybuffer" && this.response && typeof TextDecoder === "function") {
                  text = new TextDecoder("utf-8").decode(this.response);
                }
                if (text) recordTimedtextResponse(this._ytcUrl, text);
              }
            } catch (e) {
            }
          }, { once: true });
        }
        return origSend.apply(this, args);
      };
    }
  }
  function findTimedtextUrlFromPerformanceEntries(videoId) {
    if (typeof performance === "undefined" || typeof performance.getEntriesByType !== "function") return "";
    try {
      const entries = performance.getEntriesByType("resource") || [];
      for (let i = entries.length - 1; i >= 0; i--) {
        const name = entries[i]?.name || "";
        if (!name.includes("/api/timedtext")) continue;
        const u = new URL(name);
        const v = u.searchParams.get("v");
        if (!videoId || !v || v === videoId) {
          return u.toString();
        }
      }
    } catch (e) {
    }
    return "";
  }
  function buildTimedtextFetchUrl(baseOrCapturedUrl, track, videoId, tlang = "") {
    const u = new URL(baseOrCapturedUrl, typeof location !== "undefined" ? location.origin : "https://www.youtube.com");
    u.searchParams.set("fmt", "json3");
    if (tlang) {
      u.searchParams.set("tlang", tlang);
    } else {
      u.searchParams.delete("tlang");
    }
    u.searchParams.delete("sq");
    u.searchParams.delete("start");
    u.searchParams.delete("dur");
    u.searchParams.delete("range");
    u.searchParams.delete("offset");
    u.searchParams.delete("t");
    if (track?.languageCode) {
      u.searchParams.set("lang", track.languageCode);
    }
    if (track?.kind) {
      u.searchParams.set("kind", track.kind);
    } else {
      u.searchParams.delete("kind");
    }
    const pot = capturedPotByVideo.get(videoId);
    if (pot && !u.searchParams.has("pot")) {
      u.searchParams.set("pot", pot);
    }
    return u.toString();
  }
  function getCurrentWatchVideoId2() {
    if (typeof location === "undefined") return "";
    return extractVideoIdFromUrl(location.href) || "";
  }
  function getWatchPlayer() {
    if (typeof document === "undefined") return null;
    return document.querySelector("#movie_player:not(#inline-preview-player)");
  }
  function getWatchVideo2() {
    const player = getWatchPlayer();
    return player?.querySelector?.("video.html5-main-video") || player?.querySelector?.("video") || null;
  }
  function isActiveLiveStream() {
    const player = getWatchPlayer();
    if (player && typeof player.getVideoData === "function") {
      try {
        const vd = player.getVideoData();
        if (vd && vd.isLive && !vd.isPostLiveDvr) return true;
      } catch (e) {
      }
    }
    return false;
  }
  function isLiveOrPostLiveDvr() {
    if (isActiveLiveStream()) return true;
    const player = getWatchPlayer();
    if (player && typeof player.getVideoData === "function") {
      try {
        const vd = player.getVideoData();
        if (vd && (vd.isLive || vd.isPostLiveDvr)) return true;
      } catch (e) {
      }
    }
    if (player && typeof player.getPlayerResponse === "function") {
      try {
        const resp = player.getPlayerResponse();
        const vid = getCurrentWatchVideoId2();
        if (resp?.videoDetails && (!vid || resp.videoDetails.videoId === vid)) {
          if (resp.videoDetails.isLive || resp.videoDetails.isLiveContent) return true;
        }
      } catch (e) {
      }
    }
    if (typeof document !== "undefined" && document.querySelector("#movie_player .ytp-caption-window-rollup")) {
      return true;
    }
    return false;
  }
  function getChromiumMajorVersion(ua = typeof navigator !== "undefined" ? navigator.userAgent : "", uaData = typeof navigator !== "undefined" ? navigator.userAgentData : null) {
    const brands = Array.isArray(uaData?.brands) ? uaData.brands : [];
    for (const b of brands) {
      if (/Google Chrome|Chromium|Microsoft Edge/i.test(String(b?.brand || ""))) {
        const ver = parseInt(String(b?.version || ""), 10);
        if (Number.isFinite(ver) && ver > 0) return ver;
      }
    }
    const uaStr = String(ua || "");
    if (!uaStr || /(?:Firefox|FxiOS)\//i.test(uaStr)) return 0;
    const match = uaStr.match(/(?:Chrome|CriOS|Edg|EdgA|EdgBiOS)\/(\d+)/i);
    return match ? parseInt(match[1], 10) || 0 : 0;
  }
  function getLiveSpeechCapability({
    win = typeof window !== "undefined" ? window : null,
    nav = typeof navigator !== "undefined" ? navigator : null
  } = {}) {
    const SpeechRecognitionCtor = win?.SpeechRecognition || win?.webkitSpeechRecognition || null;
    const chromiumMajor = getChromiumMajorVersion(nav?.userAgent, nav?.userAgentData);
    const hasLocalFeatureApi = Boolean(
      SpeechRecognitionCtor && (SpeechRecognitionCtor.prototype && "processLocally" in SpeechRecognitionCtor.prototype || typeof SpeechRecognitionCtor.available === "function")
    );
    const hasMediaCapture = typeof HTMLMediaElement === "undefined" ? Boolean(SpeechRecognitionCtor) : Boolean("captureStream" in HTMLMediaElement.prototype || "mozCaptureStream" in HTMLMediaElement.prototype);
    const supportsTrackInput = Boolean(SpeechRecognitionCtor && (chromiumMajor >= 135 || hasLocalFeatureApi));
    const supportsLocalSoda = Boolean(SpeechRecognitionCtor && (chromiumMajor >= 139 || hasLocalFeatureApi));
    return {
      SpeechRecognitionCtor,
      chromiumMajor,
      hasMediaCapture,
      hasLocalFeatureApi,
      supportsTrackInput,
      supportsLocalSoda,
      supported: Boolean(supportsTrackInput && hasMediaCapture)
    };
  }
  function hasNativeCaptions() {
    if (getAvailableCaptionTracks().length > 0) return true;
    const player = getWatchPlayer();
    const vid = getCurrentWatchVideoId2();
    if (player && typeof player.getPlayerResponse === "function") {
      try {
        const resp = player.getPlayerResponse();
        if (resp?.videoDetails?.videoId && (!vid || resp.videoDetails.videoId === vid)) {
          return false;
        }
      } catch (e) {
      }
    }
    const ccBtn = player?.querySelector?.(".ytp-subtitles-button");
    if (ccBtn && !ccBtn.disabled && ccBtn.getAttribute("aria-disabled") !== "true") {
      const styleDisplay = typeof window !== "undefined" && typeof window.getComputedStyle === "function" ? window.getComputedStyle(ccBtn).display : ccBtn.style?.display;
      const hint = `${ccBtn.getAttribute?.("data-title-no-tooltip") || ""} ${ccBtn.title || ""}`;
      if (styleDisplay !== "none" && !/unavailable|không khả dụng/i.test(hint)) {
        return true;
      }
    }
    return false;
  }
  function getSubtitleCapabilityState({ win, nav } = {}) {
    if (typeof location === "undefined") return "unavailable";
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return "unavailable";
    if (hasNativeCaptions()) return "native";
    const speechCap = getLiveSpeechCapability({ win, nav });
    return speechCap.supported ? "speech" : "browser_unsupported";
  }
  function getLiveSpeechLanguageChoices() {
    let defaultLang = "";
    try {
      const player = getWatchPlayer();
      const resp = player?.getPlayerResponse?.() || (typeof window !== "undefined" ? window.ytInitialPlayerResponse : null);
      const audioTracks = resp?.captions?.playerCaptionsTracklistRenderer?.audioTracks;
      const captionTracks = resp?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
      const defIdx = audioTracks?.[0]?.defaultCaptionTrackIndex;
      if (typeof defIdx === "number" && captionTracks?.[defIdx]?.languageCode) {
        defaultLang = normalizeLangCode(captionTracks[defIdx].languageCode);
      } else if (typeof player?.getAudioTrack === "function") {
        defaultLang = normalizeLangCode(player.getAudioTrack()?.languageCode || "");
      }
    } catch (e) {
    }
    if (!defaultLang) return LIVE_SPEECH_LANGUAGES.slice();
    const preferred = [];
    const rest = [];
    for (const item of LIVE_SPEECH_LANGUAGES) {
      if (normalizeLangCode(item.lang) === defaultLang) preferred.push(item);
      else rest.push(item);
    }
    return preferred.concat(rest);
  }
  function getAvailableCaptionTracks() {
    const vid = getCurrentWatchVideoId2();
    const player = getWatchPlayer();
    let rawTracks = null;
    if (player && typeof player.getPlayerResponse === "function") {
      try {
        const resp = player.getPlayerResponse();
        if (!vid || resp?.videoDetails?.videoId === vid) {
          rawTracks = resp?.captions?.playerCaptionsTracklistRenderer?.captionTracks || null;
        }
      } catch (e) {
      }
    }
    if (!rawTracks && typeof window !== "undefined" && window.ytInitialPlayerResponse) {
      const resp = window.ytInitialPlayerResponse;
      if (!vid || resp?.videoDetails?.videoId === vid) {
        rawTracks = resp?.captions?.playerCaptionsTracklistRenderer?.captionTracks || null;
      }
    }
    if (!rawTracks && player && typeof player.getOption === "function") {
      try {
        const list = player.getOption("captions", "tracklist");
        if (Array.isArray(list) && list.length > 0) {
          rawTracks = list.map((t2) => ({
            languageCode: t2.languageCode,
            kind: t2.kind || "",
            name: { simpleText: t2.displayName || t2.languageName || t2.languageCode },
            baseUrl: ""
          }));
        }
      } catch (e) {
      }
    }
    if (!Array.isArray(rawTracks) || rawTracks.length === 0) return [];
    const seen = /* @__PURE__ */ new Set();
    const result = [];
    for (const track of rawTracks) {
      const lang = track.languageCode || "";
      if (!lang) continue;
      const kind = track.kind || "";
      const key = `${lang}:${kind}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const label = track.name?.simpleText || (Array.isArray(track.name?.runs) ? track.name.runs.map((r) => r.text || "").join("") : "") || lang.toUpperCase();
      result.push({
        key,
        languageCode: lang,
        kind,
        isAsr: kind === "asr",
        name: label,
        baseUrl: track.baseUrl || ""
      });
    }
    const defaultAudioLang = (() => {
      try {
        const resp = player?.getPlayerResponse?.() || (typeof window !== "undefined" ? window.ytInitialPlayerResponse : null);
        const audioTracks = resp?.captions?.playerCaptionsTracklistRenderer?.audioTracks;
        const defIdx = audioTracks?.[0]?.defaultCaptionTrackIndex;
        if (typeof defIdx === "number" && rawTracks[defIdx]?.languageCode) {
          return normalizeLangCode(rawTracks[defIdx].languageCode);
        }
      } catch (e) {
      }
      return "";
    })();
    const scoreTrack = (tr) => {
      let score = tr.isAsr ? 100 : 0;
      const norm = normalizeLangCode(tr.languageCode);
      if (!tr.isAsr) {
        if (defaultAudioLang && norm === defaultAudioLang) score -= 20;
        else if (norm === "en") score -= 10;
      }
      return score;
    };
    result.sort((a, b) => scoreTrack(a) - scoreTrack(b));
    return result;
  }
  async function fetchTextFromGoogleTranslate(text, sourceLang, targetLang, signal) {
    const sl = normalizeLangCode(sourceLang) || "auto";
    const tl = normalizeLangCode(targetLang) || "vi";
    const params = new URLSearchParams({
      client: "gtx",
      sl,
      tl,
      dt: "t",
      q: text
    });
    const res = await fetch(`${GOOGLE_TRANSLATE_URL}?${params.toString()}`, {
      method: "GET",
      signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data?.[0])) return "";
    return data[0].map((part) => typeof part?.[0] === "string" ? part[0] : "").join("");
  }
  async function translateBatch(batch, sourceLang, targetLang, signal) {
    if (batch.length === 1) {
      const translated = await fetchTextFromGoogleTranslate(batch[0].text, sourceLang, targetLang, signal);
      return [{ index: batch[0].index, transText: translated.trim() || batch[0].text }];
    }
    const joined = batch.map((item) => item.text).join("\n");
    const translatedJoined = await fetchTextFromGoogleTranslate(joined, sourceLang, targetLang, signal);
    const lines = translatedJoined.split(/\r?\n/);
    if (lines.length === batch.length) {
      return batch.map((item, idx) => ({
        index: item.index,
        transText: (lines[idx] || "").trim() || item.text
      }));
    }
    const mid = Math.ceil(batch.length / 2);
    const left = await translateBatch(batch.slice(0, mid), sourceLang, targetLang, signal);
    const right = await translateBatch(batch.slice(mid), sourceLang, targetLang, signal);
    return left.concat(right);
  }
  function waitForInterceptedTimedtext(videoId, lang, timeoutMs = 4e3) {
    return new Promise((resolve) => {
      const waiter = { videoId, lang, resolve: null };
      const timer = nativeSetTimeout(() => {
        pendingTimedtextWaiters.delete(waiter);
        resolve(null);
      }, timeoutMs);
      waiter.resolve = (cues) => {
        nativeClearTimeout(timer);
        resolve(cues);
      };
      pendingTimedtextWaiters.add(waiter);
    });
  }
  async function tryFetchTimedtextCues(url, videoId, track, signal) {
    if (!url) return [];
    try {
      const res = await fetch(url, { credentials: "same-origin", signal });
      if (!res.ok) return [];
      const txt = await res.text();
      const parsed = parseTimedtextPayload(txt);
      if (parsed.length > 0) {
        capturedCuesByKey.set(`${videoId}:${track.languageCode}:${track.kind}`, parsed);
        return parsed;
      }
    } catch (e) {
      if (signal?.aborted) throw e;
    }
    return [];
  }
  async function fetchYouTubeAutoTranslatedCues(videoId, track, targetLang, signal) {
    if (!track || !track.isAsr || !targetLang) return [];
    const candidates = [
      capturedTimedtextUrlByVideo.get(videoId),
      findTimedtextUrlFromPerformanceEntries(videoId),
      track.baseUrl
    ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);
    for (const baseUrl of candidates) {
      try {
        const url = buildTimedtextFetchUrl(baseUrl, track, videoId, targetLang);
        const res = await fetch(url, { credentials: "same-origin", signal });
        if (!res.ok) continue;
        const txt = await res.text();
        const parsed = parseTimedtextPayload(txt);
        if (parsed.length > 0) return parsed;
      } catch (e) {
        if (signal?.aborted) throw e;
      }
    }
    return [];
  }
  async function acquireFullTrackCues(videoId, track, signal) {
    const cached = capturedCuesByKey.get(`${videoId}:${track.languageCode}:${track.kind}`) || capturedCuesByKey.get(`${videoId}:${track.languageCode}:`);
    if (cached && cached.length > 0) return cached;
    const knownFullUrl = capturedTimedtextUrlByVideo.get(videoId) || findTimedtextUrlFromPerformanceEntries(videoId);
    if (knownFullUrl) {
      capturedTimedtextUrlByVideo.set(videoId, knownFullUrl);
      const cloned = await tryFetchTimedtextCues(buildTimedtextFetchUrl(knownFullUrl, track, videoId), videoId, track, signal);
      if (cloned.length > 0) return cloned;
    }
    if (track.baseUrl) {
      const direct = await tryFetchTimedtextCues(buildTimedtextFetchUrl(track.baseUrl, track, videoId), videoId, track, signal);
      if (direct.length > 0) return direct;
    }
    const player = getWatchPlayer();
    if (player) {
      const waitMs = isLiveOrPostLiveDvr() ? 1400 : 4500;
      const waitPromise = waitForInterceptedTimedtext(videoId, track.languageCode, waitMs);
      try {
        if (typeof player.loadModule === "function") player.loadModule("captions");
        const ccBtn = player.querySelector?.(".ytp-subtitles-button");
        if (ccBtn && ccBtn.getAttribute("aria-pressed") === "false") {
          ccBtn.click();
        }
        if (typeof player.setOption === "function") {
          player.setOption("captions", "track", {
            languageCode: track.languageCode,
            kind: track.kind || void 0
          });
        }
      } catch (e) {
      }
      const intercepted = await waitPromise;
      if (intercepted && intercepted.length > 0) {
        return intercepted;
      }
      const lateFullUrl = capturedTimedtextUrlByVideo.get(videoId) || findTimedtextUrlFromPerformanceEntries(videoId);
      if (lateFullUrl) {
        const fromLate = await tryFetchTimedtextCues(buildTimedtextFetchUrl(lateFullUrl, track, videoId), videoId, track, signal);
        if (fromLate.length > 0) return fromLate;
      }
    }
    return [];
  }
  function colorToRgba(rawColor, alpha = 1) {
    const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    if (a === 0) return "rgba(8, 8, 8, 0)";
    const str = String(rawColor || "").trim();
    const lower = str.toLowerCase();
    if (CAPTION_NAMED_COLORS[lower]) {
      const [r, g, b] = CAPTION_NAMED_COLORS[lower];
      return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    const hex3 = lower.match(/^#([0-9a-f]{3})$/);
    if (hex3) {
      const [r, g, b] = hex3[1].split("").map((ch) => parseInt(ch + ch, 16));
      return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    const hex6 = lower.match(/^#([0-9a-f]{6})$/);
    if (hex6) {
      const r = parseInt(hex6[1].slice(0, 2), 16);
      const g = parseInt(hex6[1].slice(2, 4), 16);
      const b = parseInt(hex6[1].slice(4, 6), 16);
      return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    const rgbMatch = lower.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
    if (rgbMatch) {
      const r = Math.round(parseFloat(rgbMatch[1]));
      const g = Math.round(parseFloat(rgbMatch[2]));
      const b = Math.round(parseFloat(rgbMatch[3]));
      return a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    return str || `rgba(8, 8, 8, ${a})`;
  }
  function resolveCaptionFontFamily(fontVal) {
    if (typeof fontVal === "string" && /[a-zA-Z]/.test(fontVal) && !/^\d+$/.test(fontVal.trim())) {
      return fontVal;
    }
    switch (Number(fontVal)) {
      case 1:
        return '"Courier New", Courier, "Nimbus Mono L", "Cutive Mono", monospace';
      case 2:
        return '"Times New Roman", Times, Georgia, Cambria, "PT Serif Caption", serif';
      case 3:
        return '"DejaVu Sans Mono", "Lucida Console", Monaco, Consolas, "PT Mono", monospace';
      case 5:
        return '"Comic Sans MS", Impact, Handlee, fantasy';
      case 6:
        return '"Monotype Corsiva", "URW Chancery L", "Apple Chancery", "Dancing Script", cursive';
      case 7:
        return '"Arial Narrow", Arial, sans-serif';
      case 0:
      case 4:
      default:
        return '"YouTube Noto", Roboto, Arial, Helvetica, Verdana, "PT Sans Caption", sans-serif';
    }
  }
  function resolveCaptionEdgeShadow(edgeStyle) {
    const key = String(edgeStyle ?? "").toLowerCase();
    if (key === "1" || key === "dropshadow") {
      return "rgb(34, 34, 34) 1.5px 1.5px 2px, rgb(34, 34, 34) 1.5px 1.5px 3px";
    }
    if (key === "2" || key === "raised") {
      return "rgb(34, 34, 34) 1px 1px 0px, rgb(34, 34, 34) 2px 2px 1px";
    }
    if (key === "3" || key === "depressed") {
      return "rgb(34, 34, 34) -1px -1px 0px, rgb(34, 34, 34) 1px 1px 1px";
    }
    if (key === "4" || key === "outline" || key === "uniform") {
      return "rgb(34, 34, 34) 0px 0px 2px, rgb(34, 34, 34) 0px 0px 2px, rgb(34, 34, 34) 0px 0px 2px, rgb(34, 34, 34) 0px 0px 2px";
    }
    return "";
  }
  function normalizeCaptionOpacity(val, fallback) {
    if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
    return val > 1 ? Math.min(1, val / 100) : Math.max(0, val);
  }
  function readYouTubeCaptionDisplaySettings(player) {
    try {
      if (typeof player?.getOption === "function") {
        const opt = player.getOption("captions", "displaySettings");
        if (opt && typeof opt === "object" && Object.keys(opt).length > 0) return opt;
      }
    } catch (e) {
    }
    if (typeof localStorage !== "undefined") {
      const keys = [
        "yt-html5-player-modules::subtitlesModuleData::display-settings",
        "yt-player-caption-display-settings"
      ];
      for (const key of keys) {
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          const data = typeof parsed?.data === "string" ? JSON.parse(parsed.data) : parsed?.data || parsed;
          if (data && typeof data === "object") return data;
        } catch (e) {
        }
      }
    }
    return null;
  }
  function resolveYouTubeCaptionStyles(player) {
    const data = readYouTubeCaptionDisplaySettings(player);
    const fontScale = typeof data?.fontSizeIncrement === "number" ? Math.max(0.5, 1 + data.fontSizeIncrement * 0.25) : 1;
    if (typeof document !== "undefined" && typeof window !== "undefined") {
      const nativeContainer = document.querySelector("#movie_player .ytp-caption-window-container:not(.ytc-sub-overlay)");
      const nativeSeg = nativeContainer?.querySelector?.(".ytp-caption-segment");
      const nativeWin = nativeContainer?.querySelector?.(".caption-window");
      if (nativeSeg) {
        try {
          const s = nativeSeg.style;
          const cs = typeof window.getComputedStyle === "function" ? window.getComputedStyle(nativeSeg) : null;
          const fontSize2 = s?.fontSize || cs?.fontSize || "";
          const fontFamily2 = s?.fontFamily || cs?.fontFamily || "";
          if (fontSize2 && fontSize2 !== "0px" && fontFamily2) {
            const bg = s?.background || s?.backgroundColor || cs?.backgroundColor || "rgba(8, 8, 8, 0.75)";
            const color = s?.color || cs?.color || "rgb(255, 255, 255)";
            const fill = s?.fill || color;
            const shadow2 = s?.textShadow || (cs?.textShadow && cs.textShadow !== "none" ? cs.textShadow : "");
            const parts2 = [
              "display:inline-block",
              "white-space:pre-wrap",
              `background:${bg}`,
              `font-size:${fontSize2}`,
              `color:${color}`,
              `fill:${fill}`,
              `font-family:${fontFamily2}`
            ];
            if (shadow2) parts2.push(`text-shadow:${shadow2}`);
            const winBg = nativeWin?.style?.backgroundColor || "";
            return { segStyle: parts2.join(";"), winBg, fontScale };
          }
        } catch (e) {
        }
      }
    }
    const playerH = player?.getBoundingClientRect?.()?.height || player?.clientHeight || 0;
    const fontSize = playerH > 60 ? `${(Math.max(12, playerH * 0.036) * fontScale).toFixed(2)}px` : `${(2.2 * fontScale).toFixed(2)}em`;
    const bgHex = data?.background || data?.backgroundColor || "#080808";
    const bgOp = normalizeCaptionOpacity(data?.backgroundOpacity, 0.75);
    const fgHex = data?.color || "#ffffff";
    const fgOp = normalizeCaptionOpacity(data?.textOpacity, 1);
    const winHex = data?.windowColor || "#080808";
    const winOp = normalizeCaptionOpacity(data?.windowOpacity, 0);
    const fontFamily = resolveCaptionFontFamily(data?.fontFamily);
    const shadow = resolveCaptionEdgeShadow(data?.charEdgeStyle);
    const fgRgba = colorToRgba(fgHex, fgOp);
    const parts = [
      "display:inline-block",
      "white-space:pre-wrap",
      `background:${colorToRgba(bgHex, bgOp)}`,
      `font-size:${fontSize}`,
      `color:${fgRgba}`,
      `fill:${fgRgba}`,
      `font-family:${fontFamily}`
    ];
    if (Number(data?.fontFamily) === 7) parts.push("font-variant:small-caps");
    if (shadow) parts.push(`text-shadow:${shadow}`);
    return {
      segStyle: parts.join(";"),
      winBg: winOp > 0 ? colorToRgba(winHex, winOp) : "",
      fontScale
    };
  }
  function splitTextIntoBalancedLines(text = "", maxCharsPerLine = 68) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    if (clean.length <= maxCharsPerLine) return [clean];
    const mid = Math.floor(clean.length / 2);
    let splitIdx = -1;
    let bestDist = Infinity;
    for (let i = 1; i < clean.length - 1; i++) {
      if (clean[i] === " ") {
        const dist = Math.abs(i - mid);
        if (dist < bestDist) {
          bestDist = dist;
          splitIdx = i;
        }
      }
    }
    if (splitIdx <= 0) return [clean];
    const first = clean.slice(0, splitIdx).trim();
    const second = clean.slice(splitIdx + 1).trim();
    return second ? [first, second] : [first];
  }
  function computeProgressiveSubtitleLines(text = "", elapsedMs = 0, durationMs = 0, { maxCharsPerLine = 68 } = {}) {
    const fullLines = splitTextIntoBalancedLines(text, maxCharsPerLine);
    if (fullLines.length === 0) return [];
    if (!(durationMs > 0) || elapsedMs < 0) return fullLines;
    const lineWordLists = fullLines.map((l) => l.split(/\s+/).filter(Boolean));
    const totalWords = lineWordLists.reduce((sum, arr) => sum + arr.length, 0);
    if (totalWords <= 1) return fullLines;
    const idealRevealMs = Math.min(durationMs * 0.78, Math.max(420, totalWords * 195));
    const ratio = idealRevealMs > 0 ? Math.min(1, Math.max(0, elapsedMs) / idealRevealMs) : 1;
    const visibleCount = Math.max(1, Math.min(totalWords, Math.ceil(ratio * totalWords)));
    if (visibleCount >= totalWords) return fullLines;
    const out = [];
    let remaining = visibleCount;
    for (const words of lineWordLists) {
      if (remaining <= 0) break;
      if (remaining >= words.length) {
        out.push(words.join(" "));
        remaining -= words.length;
      } else {
        out.push(words.slice(0, remaining).join(" "));
        remaining = 0;
      }
    }
    return out;
  }
  function clearRollupAnimationState() {
    if (rollupAnimTimer) {
      nativeClearTimeout(rollupAnimTimer);
      rollupAnimTimer = null;
    }
    liveRollupLines = [];
    liveRollupWidthPx = 0;
  }
  function measureProgressiveBoxWidthPx(lines, fontScale = 1, player = null) {
    const validLines = (Array.isArray(lines) ? lines : [lines]).map((l) => String(l || "").trim()).filter(Boolean);
    if (validLines.length === 0) return 0;
    const rect = player?.getBoundingClientRect?.();
    const playerW = rect?.width || player?.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 0) || 1e3;
    const playerH = rect?.height || player?.clientHeight || Math.round(playerW * 9 / 16);
    const maxAllowedW = Math.max(160, Math.floor(playerW * 0.86));
    const fontPx = Math.max(14, Math.min(playerH * 0.042, playerW * 0.025)) * (Number(fontScale) || 1);
    let maxLineW = 0;
    try {
      if (!measureTextCtx && typeof document !== "undefined") {
        const canvas2 = document.createElement("canvas");
        if (canvas2 && typeof canvas2.getContext === "function") {
          measureTextCtx = canvas2.getContext("2d");
        }
      }
      if (measureTextCtx) {
        measureTextCtx.font = `${fontPx.toFixed(2)}px "YouTube Noto", Roboto, Arial, sans-serif`;
        for (const line of validLines) {
          const w = measureTextCtx.measureText(line).width;
          if (w > maxLineW) maxLineW = w;
        }
      }
    } catch (e) {
    }
    if (!(maxLineW > 0)) {
      for (const line of validLines) {
        const est = line.length * fontPx * 0.56;
        if (est > maxLineW) maxLineW = est;
      }
    }
    const padded = Math.ceil(maxLineW + fontPx * 0.85);
    return Math.min(maxAllowedW, Math.max(48, padded));
  }
  function removeCustomCaptionWindow() {
    clearRollupAnimationState();
    if (typeof document === "undefined") return;
    document.querySelectorAll("#movie_player .ytc-sub-overlay, #movie_player .ytc-sub-window").forEach((el) => el.remove());
    document.querySelectorAll("#movie_player .ytc-sub-dual-line").forEach((el) => el.remove());
    const player = getWatchPlayer();
    if (player) player.classList.remove("ytc-sub-override-native");
    const container = document.querySelector("#movie_player .ytp-caption-window-container");
    if (container) container.classList.remove("ytc-sub-override-native");
  }
  function renderCueInYouTubeStyle(origText, transText, { rollup = false, progressiveLines = null, replaceLastRollup = false, fullLinesForWidth = null } = {}) {
    if (typeof document === "undefined") return;
    const player = getWatchPlayer();
    const nativeContainer = document.querySelector("#movie_player .ytp-caption-window-container");
    const host = player || nativeContainer;
    if (!host) return;
    const { segStyle, winBg, fontScale } = resolveYouTubeCaptionStyles(player);
    const displayMode = currentConfig.subtitleDisplayMode || "replace";
    if (player) player.classList.add("ytc-sub-override-native");
    if (nativeContainer) nativeContainer.classList.add("ytc-sub-override-native");
    let overlay = host.querySelector?.(".ytc-sub-overlay");
    if (!transText && !origText) {
      clearRollupAnimationState();
      if (overlay) overlay.style.display = "none";
      return;
    }
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "ytp-caption-window-container ytc-sub-overlay";
      host.appendChild(overlay);
    }
    overlay.style.display = "";
    if (typeof overlay.style?.setProperty === "function") {
      overlay.style.setProperty("--ytc-sub-font-scale", String(fontScale));
    }
    let customWin = overlay.querySelector?.(".ytc-sub-window");
    if (!customWin) {
      customWin = document.createElement("div");
      customWin.className = "caption-window ytp-caption-window-bottom ytp-caption-window-rollup ytc-sub-window";
      customWin.setAttribute("dir", "ltr");
      customWin.style.bottom = "2%";
      overlay.appendChild(customWin);
    }
    customWin.style.display = "";
    const isProgressiveMode = Boolean((rollup || Array.isArray(progressiveLines) && progressiveLines.length > 0) && displayMode !== "dual");
    customWin.classList?.toggle?.("ytc-sub-progressive", isProgressiveMode);
    if (!isProgressiveMode) {
      customWin.style.width = "";
    }
    customWin.style.backgroundColor = winBg || "";
    if (winBg) {
      customWin.style.padding = "4px 8px";
      customWin.style.borderRadius = "4px";
    } else {
      customWin.style.padding = "";
      customWin.style.borderRadius = "";
    }
    let captionsText = customWin.querySelector?.(".captions-text");
    if (!captionsText) {
      captionsText = document.createElement("span");
      captionsText.className = "captions-text";
      captionsText.style.overflowWrap = "normal";
      captionsText.style.display = "block";
      customWin.appendChild(captionsText);
    }
    const scaleFontSize = (styleStr, factor) => {
      return styleStr.replace(/font-size\s*:\s*([\d.]+)(px|em|rem|%)/i, (_, num, unit) => {
        const scaled = (parseFloat(num) * factor).toFixed(2).replace(/\.00$/, "");
        return `font-size:${scaled}${unit}`;
      });
    };
    const makeLine = (text, extraClass = "") => {
      const line = document.createElement("span");
      line.className = `caption-visual-line${extraClass ? " " + extraClass : ""}`;
      line.style.display = "block";
      const seg = document.createElement("span");
      seg.className = "ytp-caption-segment ytc-sub-seg";
      seg.setAttribute("style", extraClass === "ytc-sub-orig-line" ? scaleFontSize(segStyle, 0.82) : segStyle);
      if (extraClass === "ytc-sub-orig-line") {
        seg.style.color = "rgba(235, 240, 245, 0.9)";
      }
      seg.textContent = text;
      line.appendChild(seg);
      return line;
    };
    if (rollup && displayMode !== "dual") {
      const cleanLine = String(transText || origText || "").replace(/\s+/g, " ").trim();
      if (!cleanLine) return;
      if (replaceLastRollup && liveRollupLines.length > 0 && captionsText.children.length === liveRollupLines.length) {
        liveRollupLines[liveRollupLines.length - 1] = cleanLine;
        const lastNode = captionsText.children[captionsText.children.length - 1];
        const lastSeg = lastNode?.firstChild;
        if (lastSeg) {
          lastSeg.textContent = cleanLine;
          return;
        }
      }
      if (liveRollupLines.length > 0 && liveRollupLines[liveRollupLines.length - 1] === cleanLine) return;
      if (rollupAnimTimer) {
        nativeClearTimeout(rollupAnimTimer);
        rollupAnimTimer = null;
      }
      captionsText.style.transition = "none";
      captionsText.style.transform = "none";
      customWin.style.height = "";
      if (liveRollupLines.length === 0 || liveRollupLines.length >= 2) {
        liveRollupLines = [cleanLine];
        const targetW2 = measureProgressiveBoxWidthPx(fullLinesForWidth || [cleanLine], fontScale, player);
        liveRollupWidthPx = targetW2;
        customWin.style.width = targetW2 > 0 ? `${targetW2}px` : "";
        captionsText.replaceChildren();
        captionsText.appendChild(makeLine(cleanLine, "ytc-sub-trans-line"));
        return;
      }
      liveRollupLines.push(cleanLine);
      const line2W = measureProgressiveBoxWidthPx(fullLinesForWidth || [cleanLine], fontScale, player);
      const targetW = Math.max(liveRollupWidthPx || 0, line2W);
      liveRollupWidthPx = targetW;
      customWin.style.width = targetW > 0 ? `${targetW}px` : "";
      captionsText.replaceChildren();
      const line1Node = makeLine(liveRollupLines[0], "ytc-sub-trans-line");
      const line2Node = makeLine(liveRollupLines[1], "ytc-sub-trans-line");
      captionsText.appendChild(line1Node);
      captionsText.appendChild(line2Node);
      const line2H = line2Node?.offsetHeight || line1Node?.offsetHeight || 26;
      if (line2H > 0) {
        captionsText.style.transform = `translateY(${line2H}px)`;
        void captionsText.offsetHeight;
        captionsText.style.transition = "transform 0.433s cubic-bezier(0, 0, 0.2, 1)";
        captionsText.style.transform = "translateY(0)";
        rollupAnimTimer = nativeSetTimeout(() => {
          rollupAnimTimer = null;
          captionsText.style.transition = "none";
          captionsText.style.transform = "none";
        }, 440);
      }
      return;
    }
    if (Array.isArray(progressiveLines) && progressiveLines.length > 0 && displayMode !== "dual") {
      const targetW = measureProgressiveBoxWidthPx(fullLinesForWidth || progressiveLines, fontScale, player);
      if (targetW > 0) customWin.style.width = `${targetW}px`;
      const prevChildren = captionsText.children || [];
      if (prevChildren.length === progressiveLines.length) {
        let updatedInPlace = true;
        for (let i = 0; i < progressiveLines.length; i++) {
          const seg = prevChildren[i]?.firstChild;
          if (seg) {
            if (seg.textContent !== progressiveLines[i]) seg.textContent = progressiveLines[i];
          } else {
            updatedInPlace = false;
            break;
          }
        }
        if (updatedInPlace) return;
      }
      if (prevChildren.length === 1 && progressiveLines.length === 2) {
        if (rollupAnimTimer) {
          nativeClearTimeout(rollupAnimTimer);
          rollupAnimTimer = null;
        }
        const seg1 = prevChildren[0]?.firstChild;
        if (seg1 && seg1.textContent !== progressiveLines[0]) seg1.textContent = progressiveLines[0];
        const line2Node = makeLine(progressiveLines[1], "ytc-sub-trans-line");
        captionsText.appendChild(line2Node);
        const line2H = line2Node?.offsetHeight || prevChildren[0]?.offsetHeight || 26;
        if (line2H > 0) {
          captionsText.style.transition = "none";
          captionsText.style.transform = `translateY(${line2H}px)`;
          void captionsText.offsetHeight;
          captionsText.style.transition = "transform 0.433s cubic-bezier(0, 0, 0.2, 1)";
          captionsText.style.transform = "translateY(0)";
          rollupAnimTimer = nativeSetTimeout(() => {
            rollupAnimTimer = null;
            captionsText.style.transition = "none";
            captionsText.style.transform = "none";
          }, 440);
        }
        return;
      }
      clearRollupAnimationState();
      captionsText.style.transition = "none";
      captionsText.style.transform = "none";
      customWin.style.height = "";
      captionsText.replaceChildren();
      for (const vl of progressiveLines.slice(0, 2)) {
        captionsText.appendChild(makeLine(vl, "ytc-sub-trans-line"));
      }
      return;
    }
    clearRollupAnimationState();
    captionsText.style.transition = "none";
    captionsText.style.transform = "none";
    customWin.style.height = "";
    captionsText.replaceChildren();
    if (displayMode === "dual" && origText && transText && origText !== transText) {
      captionsText.appendChild(makeLine(origText, "ytc-sub-orig-line"));
      captionsText.appendChild(makeLine(transText, "ytc-sub-trans-line"));
    } else {
      const displayStr = String(transText || origText || "");
      const explicitLines = displayStr.split("\n").map((l) => l.trim()).filter(Boolean);
      const visualLines = explicitLines.length > 1 ? explicitLines.slice(-2) : splitTextIntoBalancedLines(displayStr, 68);
      if (visualLines.length === 0) {
        captionsText.appendChild(makeLine(displayStr, "ytc-sub-trans-line"));
      } else {
        for (const vl of visualLines) {
          captionsText.appendChild(makeLine(vl, "ytc-sub-trans-line"));
        }
      }
    }
  }
  function onSubtitlePlaybackTick() {
    if (!activeTranslatedCues || activeTranslatedCues.length === 0) return;
    const video = getWatchVideo2();
    if (!video) return;
    const nowMs = Math.max(0, Math.floor((video.currentTime || 0) * 1e3));
    const idx = findCueAtTime(activeTranslatedCues, nowMs);
    if (idx < 0) {
      if (lastRenderedCueIdx !== -1 || lastRenderedTextKey !== "") {
        lastRenderedCueIdx = -1;
        lastRenderedTextKey = "";
        renderCueInYouTubeStyle("", "");
      }
      return;
    }
    const cue = activeTranslatedCues[idx];
    const displayMode = currentConfig.subtitleDisplayMode || "replace";
    if (activeSourceIsAsr && displayMode !== "dual") {
      const isNewCue = idx !== lastRenderedCueIdx;
      if (isNewCue) {
        lastRenderedCueIdx = idx;
        lastRenderedTextKey = "";
        const capText = getWatchPlayer()?.querySelector?.(".ytc-sub-overlay .captions-text");
        if (typeof capText?.replaceChildren === "function") capText.replaceChildren();
      }
      const elapsedMs = Math.max(0, nowMs - cue.startMs);
      const durationMs = Math.max(400, cue.endMs - cue.startMs);
      const fullLinesForWidth = splitTextIntoBalancedLines(cue.transText, 68);
      const progressiveLines = computeProgressiveSubtitleLines(cue.transText, elapsedMs, durationMs);
      const renderKey = `${idx}:${progressiveLines.join("\n")}`;
      if (renderKey !== lastRenderedTextKey) {
        lastRenderedTextKey = renderKey;
        renderCueInYouTubeStyle(cue.origText, cue.transText, { progressiveLines, fullLinesForWidth });
      }
      return;
    }
    if (idx !== lastRenderedCueIdx) {
      lastRenderedCueIdx = idx;
      lastRenderedTextKey = `${idx}:full`;
      renderCueInYouTubeStyle(cue.origText, cue.transText);
    }
  }
  function startPlaybackSyncLoop() {
    if (playbackTimer !== null) return;
    lastRenderedCueIdx = -1;
    lastRenderedTextKey = "";
    onSubtitlePlaybackTick();
    playbackTimer = nativeSetInterval(onSubtitlePlaybackTick, 100);
  }
  function clearLiveAutoHide() {
    if (liveAutoHideTimer) {
      nativeClearTimeout(liveAutoHideTimer);
      liveAutoHideTimer = null;
    }
  }
  function renderLiveCueWithAutoHide(origText, transText, { rollup = false, replaceLastRollup = false, fullLinesForWidth = null } = {}) {
    renderCueInYouTubeStyle(origText, transText, { rollup, replaceLastRollup, fullLinesForWidth });
    clearLiveAutoHide();
    if (!transText && !origText) return;
    const contentLen = String(transText || origText).length;
    const hideDelayMs = Math.min(6e3, Math.max(3500, 2200 + contentLen * 45));
    liveAutoHideTimer = nativeSetTimeout(() => {
      liveAutoHideTimer = null;
      if (activeStatus === "live") {
        renderCueInYouTubeStyle("", "");
      }
    }, hideDelayMs);
  }
  function ensureNativeCaptionsActive(chosenTrack = null) {
    const player = getWatchPlayer();
    if (!player) return;
    try {
      if (typeof player.loadModule === "function") player.loadModule("captions");
      const ccBtn = player.querySelector?.(".ytp-subtitles-button");
      if (ccBtn && ccBtn.getAttribute("aria-pressed") === "false") {
        ccBtn.click();
      }
      if (chosenTrack?.languageCode && typeof player.setOption === "function") {
        player.setOption("captions", "track", {
          languageCode: chosenTrack.languageCode,
          kind: chosenTrack.kind || void 0
        });
      }
    } catch (e) {
    }
  }
  function startLiveDomTranslation(targetLang, chosenTrack = null) {
    stopLiveDomTranslation();
    ensureNativeCaptionsActive(chosenTrack);
    const container = document.querySelector("#movie_player .ytp-caption-window-container:not(.ytc-sub-overlay)");
    if (!container) return false;
    activeStatus = "live";
    activeTargetLang = targetLang;
    if (chosenTrack?.key) activeSourceKey = chosenTrack.key;
    notifyStatus();
    const liveVideoContext = extractVideoContextPack(getWatchPlayer());
    const recentLiveTranslated = [];
    const MAX_WAIT_MS = 650;
    const TRAILING_MS = 220;
    const dispatchLiveTranslation = async (rawText) => {
      livePendingSince = 0;
      const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : "free";
      const cacheKey = `${targetLang}:${aiTag}:${rawText}`;
      if (livePhraseCache.has(cacheKey)) {
        if (activeStatus === "live") {
          renderLiveCueWithAutoHide(rawText, livePhraseCache.get(cacheKey));
        }
        return;
      }
      const seq = ++liveRequestSeq;
      try {
        let trans = "";
        if (isAiConfigured(currentConfig)) {
          try {
            const res = await translateBatchWithAI({
              batch: [{ index: 0, text: rawText }],
              prevContextLines: recentLiveTranslated,
              videoContext: liveVideoContext,
              targetLang,
              config: currentConfig
            });
            trans = res?.[0]?.transText || "";
          } catch (e) {
          }
        }
        if (!trans) {
          trans = await fetchTextFromGoogleTranslate(rawText, "auto", targetLang);
        }
        if (trans) {
          recentLiveTranslated.push(trans);
          if (recentLiveTranslated.length > 6) recentLiveTranslated.shift();
          if (livePhraseCache.size > 300) {
            const firstKey = livePhraseCache.keys().next().value;
            livePhraseCache.delete(firstKey);
          }
          livePhraseCache.set(cacheKey, trans);
          if (activeStatus === "live" && seq === liveRequestSeq) {
            renderLiveCueWithAutoHide(rawText, trans);
          }
        }
      } catch (e) {
      }
    };
    const handleLiveCaptionChange = () => {
      const segs = Array.from(container.querySelectorAll(".caption-window:not(.ytc-sub-window) .ytp-caption-segment"));
      const rawText = cleanCaptionNoise(segs.map((s) => (s.textContent || "").trim()).filter(Boolean).join(" "));
      if (!rawText) {
        lastLiveRawText = "";
        return;
      }
      if (rawText === lastLiveRawText) return;
      lastLiveRawText = rawText;
      const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : "free";
      const cacheKey = `${targetLang}:${aiTag}:${rawText}`;
      if (livePhraseCache.has(cacheKey)) {
        livePendingSince = 0;
        renderLiveCueWithAutoHide(rawText, livePhraseCache.get(cacheKey));
        return;
      }
      const now = Date.now();
      if (!livePendingSince) livePendingSince = now;
      const elapsed = now - livePendingSince;
      const endsSentence = /[.!?。！？…]$/.test(rawText);
      if (liveDebounceTimer) {
        nativeClearTimeout(liveDebounceTimer);
        liveDebounceTimer = null;
      }
      if (endsSentence || elapsed >= MAX_WAIT_MS) {
        dispatchLiveTranslation(rawText);
        return;
      }
      const delayMs = Math.max(60, Math.min(TRAILING_MS, MAX_WAIT_MS - elapsed));
      liveDebounceTimer = nativeSetTimeout(() => {
        liveDebounceTimer = null;
        dispatchLiveTranslation(lastLiveRawText || rawText);
      }, delayMs);
    };
    liveDomObserver = new MutationObserver(handleLiveCaptionChange);
    liveDomObserver.observe(container, { childList: true, subtree: true, characterData: true });
    handleLiveCaptionChange();
    return true;
  }
  function stopLiveDomTranslation() {
    clearLiveAutoHide();
    if (liveDomObserver) {
      liveDomObserver.disconnect();
      liveDomObserver = null;
    }
    if (liveDebounceTimer) {
      nativeClearTimeout(liveDebounceTimer);
      liveDebounceTimer = null;
    }
    lastLiveRawText = "";
    livePendingSince = 0;
    liveRequestSeq++;
  }
  function extractSpeechClauseToCommit(transcript = "", committedLen = 0, {
    isFinal = false,
    maxWords = 22,
    maxChars = 115
  } = {}) {
    const full = String(transcript || "");
    let safeStart = Math.max(0, Math.min(full.length, Number(committedLen) || 0));
    const findTokens = (str) => {
      const list = [];
      const wordRegex = /\S+/g;
      let match;
      while ((match = wordRegex.exec(str)) !== null) {
        list.push({ word: match[0], index: match.index, end: match.index + match[0].length });
      }
      return list;
    };
    while (!isFinal) {
      const currentSlice = full.slice(safeStart);
      const tokens2 = findTokens(currentSlice);
      if (tokens2.length === 0) break;
      let sentenceBreakIdx = -1;
      for (let i = 0; i < tokens2.length - 3; i++) {
        if (/[.!?。？！]$/.test(tokens2[i].word)) {
          sentenceBreakIdx = i;
          break;
        }
      }
      if (sentenceBreakIdx >= 0) {
        safeStart += tokens2[sentenceBreakIdx].end;
      } else {
        break;
      }
    }
    const tail = full.slice(safeStart);
    const trimmed = tail.trim();
    if (!trimmed) {
      return { text: "", displayText: "", nextCommittedLen: safeStart, previewText: "", isComplete: false };
    }
    if (isFinal) {
      return {
        text: trimmed,
        displayText: trimmed,
        nextCommittedLen: full.length,
        previewText: "",
        isComplete: true
      };
    }
    const tokens = findTokens(tail);
    if (tokens.length === 0) {
      return { text: "", displayText: "", nextCommittedLen: safeStart, previewText: "", isComplete: false };
    }
    if (tokens.length <= maxWords && trimmed.length <= maxChars) {
      return {
        text: trimmed,
        displayText: trimmed,
        nextCommittedLen: safeStart,
        previewText: "",
        isComplete: false
      };
    }
    let cutIdx = Math.min(tokens.length - 2, Math.max(8, maxWords - 3));
    const firstTokenStart = tokens[0].index;
    while (cutIdx > 6 && tokens[cutIdx].end - firstTokenStart > maxChars) {
      cutIdx--;
    }
    const cutEndInTail = tokens[cutIdx].end;
    const committedText = tail.slice(0, cutEndInTail).trim();
    const nextLen = safeStart + cutEndInTail;
    const nextPageText = full.slice(nextLen).trim();
    return {
      text: committedText,
      displayText: nextPageText || committedText,
      nextCommittedLen: nextLen,
      previewText: nextPageText,
      isComplete: false
    };
  }
  function captureVideoAudioTrack(video) {
    if (!video) return Promise.resolve(null);
    const getLiveTrack = (stream2) => {
      const tracks = stream2?.getAudioTracks?.() || [];
      return tracks.find((tr) => tr && tr.readyState === "live") || null;
    };
    let stream = null;
    try {
      stream = typeof video.captureStream === "function" ? video.captureStream() : typeof video.mozCaptureStream === "function" ? video.mozCaptureStream() : null;
    } catch (e) {
      stream = null;
    }
    const immediate = getLiveTrack(stream);
    if (immediate) return Promise.resolve(immediate);
    return new Promise((resolve) => {
      let done = false;
      let timer = null;
      const finish = (track) => {
        if (done) return;
        done = true;
        if (timer) nativeClearTimeout(timer);
        try {
          stream?.removeEventListener?.("addtrack", onCheck);
        } catch (e) {
        }
        try {
          video.removeEventListener("playing", onCheck);
        } catch (e) {
        }
        resolve(track || null);
      };
      const onCheck = () => {
        try {
          if (!stream) {
            stream = typeof video.captureStream === "function" ? video.captureStream() : typeof video.mozCaptureStream === "function" ? video.mozCaptureStream() : null;
          }
          const tr = getLiveTrack(stream);
          if (tr) finish(tr);
        } catch (e) {
          finish(null);
        }
      };
      stream?.addEventListener?.("addtrack", onCheck);
      video.addEventListener("playing", onCheck);
      timer = nativeSetTimeout(() => finish(getLiveTrack(stream)), 4e3);
    });
  }
  function computeLiveCueDwellMs(text = "", backlogCount = 0) {
    const len = String(text || "").trim().length;
    if (backlogCount >= 2) {
      return Math.min(1350, Math.max(950, 650 + len * 14));
    }
    return Math.min(2800, Math.max(1450, 950 + len * 26));
  }
  function stopLiveSpeechTranslation() {
    clearLiveAutoHide();
    liveSpeechState.gen++;
    liveSpeechState.active = false;
    if (liveSpeechState.restartTimer) {
      nativeClearTimeout(liveSpeechState.restartTimer);
      liveSpeechState.restartTimer = null;
    }
    if (liveSpeechState.flushTimer) {
      nativeClearTimeout(liveSpeechState.flushTimer);
      liveSpeechState.flushTimer = null;
    }
    if (liveSpeechState.displayTimer) {
      nativeClearTimeout(liveSpeechState.displayTimer);
      liveSpeechState.displayTimer = null;
    }
    if (liveSpeechState.revealTimer) {
      nativeClearTimeout(liveSpeechState.revealTimer);
      liveSpeechState.revealTimer = null;
    }
    if (liveSpeechState.videoEl) {
      try {
        if (liveSpeechState.onVideoPlay) liveSpeechState.videoEl.removeEventListener("play", liveSpeechState.onVideoPlay);
        if (liveSpeechState.onVideoPause) liveSpeechState.videoEl.removeEventListener("pause", liveSpeechState.onVideoPause);
      } catch (e) {
      }
    }
    liveSpeechState.videoEl = null;
    liveSpeechState.onVideoPlay = null;
    liveSpeechState.onVideoPause = null;
    if (liveSpeechState.recognition) {
      const sr = liveSpeechState.recognition;
      liveSpeechState.recognition = null;
      try {
        sr.onresult = null;
        sr.onerror = null;
        sr.onend = null;
        sr.abort();
      } catch (e) {
      }
    }
  }
  async function startLiveSpeechTranslation(speechLang, targetLang) {
    stopLiveSpeechTranslation();
    const cap = getLiveSpeechCapability();
    if (!cap.supported || !cap.SpeechRecognitionCtor) {
      activeStatus = "error";
      activeError = "speech_unsupported";
      notifyStatus();
      return false;
    }
    const video = getWatchVideo2();
    if (!video) {
      activeStatus = "error";
      activeError = "no_video";
      notifyStatus();
      return false;
    }
    const myGen = ++liveSpeechState.gen;
    const cleanSpeechLang = speechLang || "en-US";
    liveSpeechState.active = true;
    liveSpeechState.lang = cleanSpeechLang;
    liveSpeechState.useLocal = false;
    activeStatus = "fetching";
    activeSourceKey = `speech:${cleanSpeechLang}`;
    activeTargetLang = targetLang;
    activeError = "";
    notifyStatus();
    const SR = cap.SpeechRecognitionCtor;
    if (cap.hasLocalFeatureApi && typeof SR.available === "function") {
      try {
        const avail = await SR.available({ langs: [cleanSpeechLang], processLocally: true });
        if (myGen !== liveSpeechState.gen) return false;
        if (avail === "available") {
          liveSpeechState.useLocal = true;
        } else if ((avail === "downloadable" || avail === "downloading") && typeof SR.install === "function") {
          const ok = await SR.install({ langs: [cleanSpeechLang] }).catch(() => false);
          if (myGen !== liveSpeechState.gen) return false;
          if (ok) liveSpeechState.useLocal = true;
        }
      } catch (e) {
      }
    }
    if (video.paused) {
      try {
        video.play?.().catch?.(() => {
        });
      } catch (e) {
      }
    }
    const audioTrack = await captureVideoAudioTrack(video);
    if (myGen !== liveSpeechState.gen) return false;
    if (!audioTrack) {
      liveSpeechState.active = false;
      activeStatus = "error";
      activeError = "speech_no_audio";
      notifyStatus();
      return false;
    }
    activeStatus = "live";
    notifyStatus();
    const liveVideoContext = extractVideoContextPack(getWatchPlayer());
    const recentTranslated = [];
    const speechTransCache = /* @__PURE__ */ new Map();
    let restartDelayMs = 180;
    let currentTrack = audioTrack;
    let committedLenByIdx = /* @__PURE__ */ new Map();
    let lastCommittedSource = "";
    let isTranslatingSpeech = false;
    const translateQueue = [];
    const displayQueue = [];
    let currentDisplayedAt = 0;
    let currentMinDwellMs = 0;
    const pumpDisplayQueue = () => {
      if (myGen !== liveSpeechState.gen || !liveSpeechState.active || activeStatus !== "live") return;
      if (displayQueue.length === 0) return;
      const now = Date.now();
      while (displayQueue.length > 2 && (now - displayQueue[0].createdAt > 5500 || displayQueue.length > 3)) {
        displayQueue.shift();
      }
      const effectiveDwell = displayQueue.length >= 2 ? Math.min(currentMinDwellMs, computeLiveCueDwellMs("", displayQueue.length)) : currentMinDwellMs;
      const elapsed = currentDisplayedAt ? now - currentDisplayedAt : effectiveDwell;
      if (elapsed < effectiveDwell) {
        if (liveSpeechState.displayTimer) nativeClearTimeout(liveSpeechState.displayTimer);
        liveSpeechState.displayTimer = nativeSetTimeout(() => {
          liveSpeechState.displayTimer = null;
          pumpDisplayQueue();
        }, Math.max(60, effectiveDwell - elapsed));
        return;
      }
      const nextItem = displayQueue.shift();
      if (!nextItem) return;
      if (liveSpeechState.revealTimer) {
        nativeClearTimeout(liveSpeechState.revealTimer);
        liveSpeechState.revealTimer = null;
      }
      currentDisplayedAt = Date.now();
      currentMinDwellMs = computeLiveCueDwellMs(nextItem.transText, displayQueue.length);
      const words = String(nextItem.transText || "").trim().split(/\s+/).filter(Boolean);
      const displayMode = currentConfig.subtitleDisplayMode || "replace";
      if (words.length <= 2 || displayMode === "dual") {
        renderLiveCueWithAutoHide(nextItem.origText, nextItem.transText, {
          rollup: true,
          fullLinesForWidth: [nextItem.transText]
        });
      } else {
        const stepMs = Math.max(75, Math.min(165, Math.floor(currentMinDwellMs * 0.62 / words.length)));
        let shownWords = 1;
        renderLiveCueWithAutoHide(nextItem.origText, words[0], {
          rollup: true,
          replaceLastRollup: false,
          fullLinesForWidth: [nextItem.transText]
        });
        const revealNextWord = () => {
          liveSpeechState.revealTimer = null;
          if (myGen !== liveSpeechState.gen || !liveSpeechState.active || activeStatus !== "live") return;
          shownWords++;
          if (shownWords <= words.length) {
            renderLiveCueWithAutoHide(nextItem.origText, words.slice(0, shownWords).join(" "), {
              rollup: true,
              replaceLastRollup: true
            });
            if (shownWords < words.length) {
              liveSpeechState.revealTimer = nativeSetTimeout(revealNextWord, stepMs);
            }
          }
        };
        liveSpeechState.revealTimer = nativeSetTimeout(revealNextWord, stepMs);
      }
      if (displayQueue.length > 0) {
        if (liveSpeechState.displayTimer) nativeClearTimeout(liveSpeechState.displayTimer);
        liveSpeechState.displayTimer = nativeSetTimeout(() => {
          liveSpeechState.displayTimer = null;
          pumpDisplayQueue();
        }, currentMinDwellMs);
      }
    };
    const enqueueDisplayCue = (origClause, transClause) => {
      if (!transClause) return;
      const lastQueued = displayQueue[displayQueue.length - 1];
      if (lastQueued && lastQueued.transText === transClause) return;
      displayQueue.push({ origText: origClause, transText: transClause, createdAt: Date.now() });
      if (displayQueue.length > 4) {
        displayQueue.splice(0, displayQueue.length - 2);
      }
      pumpDisplayQueue();
    };
    const runTranslationLoop = async () => {
      if (isTranslatingSpeech) return;
      isTranslatingSpeech = true;
      try {
        while (translateQueue.length > 0 && myGen === liveSpeechState.gen && liveSpeechState.active) {
          const job = translateQueue.shift();
          const cleaned = cleanCaptionNoise(job?.text || "");
          if (!cleaned) continue;
          const aiTag = isAiConfigured(currentConfig) ? currentConfig.aiProvider : "free";
          const cacheKey = `${targetLang}:${aiTag}:${cleaned}`;
          let trans = speechTransCache.get(cacheKey) || "";
          if (!trans) {
            if (isAiConfigured(currentConfig)) {
              try {
                const res = await translateBatchWithAI({
                  batch: [{ index: 0, text: cleaned }],
                  prevContextLines: recentTranslated,
                  videoContext: liveVideoContext,
                  targetLang,
                  config: currentConfig
                });
                trans = res?.[0]?.transText || "";
              } catch (e) {
              }
            }
            if (!trans) {
              trans = await fetchTextFromGoogleTranslate(cleaned, normalizeLangCode(cleanSpeechLang) || "auto", targetLang);
            }
            if (trans) {
              if (speechTransCache.size > 300) {
                const oldest = speechTransCache.keys().next().value;
                speechTransCache.delete(oldest);
              }
              speechTransCache.set(cacheKey, trans);
              recentTranslated.push(trans);
              if (recentTranslated.length > 6) recentTranslated.shift();
            }
          }
          if (trans && myGen === liveSpeechState.gen && activeStatus === "live") {
            enqueueDisplayCue(cleaned, trans);
          }
        }
      } finally {
        isTranslatingSpeech = false;
      }
    };
    const commitCompletedClause = (rawText) => {
      const cleaned = cleanCaptionNoise(rawText);
      if (!cleaned || cleaned === lastCommittedSource) return;
      lastCommittedSource = cleaned;
      translateQueue.push({ text: cleaned });
      if (translateQueue.length > 3) {
        translateQueue.splice(0, translateQueue.length - 2);
      }
      runTranslationLoop();
    };
    const schedulePauseCommit = (rawText, { immediate = false } = {}) => {
      const cleaned = cleanCaptionNoise(rawText);
      if (!cleaned) return;
      if (liveSpeechState.flushTimer) {
        nativeClearTimeout(liveSpeechState.flushTimer);
        liveSpeechState.flushTimer = null;
      }
      if (immediate) {
        commitCompletedClause(cleaned);
        return;
      }
      liveSpeechState.flushTimer = nativeSetTimeout(() => {
        liveSpeechState.flushTimer = null;
        if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
        commitCompletedClause(cleaned);
      }, 950);
    };
    const launchRecognition = async () => {
      if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
      if (video.paused) return;
      if (!currentTrack || currentTrack.readyState !== "live") {
        currentTrack = await captureVideoAudioTrack(video);
        if (myGen !== liveSpeechState.gen || !liveSpeechState.active || !currentTrack) return;
      }
      if (liveSpeechState.recognition) {
        try {
          liveSpeechState.recognition.onresult = null;
          liveSpeechState.recognition.onerror = null;
          liveSpeechState.recognition.onend = null;
          liveSpeechState.recognition.abort();
        } catch (e) {
        }
        liveSpeechState.recognition = null;
      }
      const sr = new SR();
      liveSpeechState.recognition = sr;
      committedLenByIdx = /* @__PURE__ */ new Map();
      sr.lang = cleanSpeechLang;
      sr.continuous = true;
      sr.interimResults = true;
      sr.maxAlternatives = 1;
      if (liveSpeechState.useLocal) {
        try {
          sr.processLocally = true;
        } catch (e) {
        }
      }
      sr.onstart = () => {
        restartDelayMs = 180;
      };
      sr.onresult = (event) => {
        if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
        const startIdx = Math.max(0, event.resultIndex || 0);
        for (let i = startIdx; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = res?.[0]?.transcript || "";
          const prevLen = committedLenByIdx.get(i) || 0;
          const isFinal = Boolean(res?.isFinal);
          if (isFinal && prevLen >= transcript.length) continue;
          const clause = extractSpeechClauseToCommit(transcript, prevLen, { isFinal, maxWords: 13, maxChars: 68 });
          committedLenByIdx.set(i, clause.nextCommittedLen);
          const rolledOver = clause.nextCommittedLen > prevLen && !isFinal;
          const toDisplay = rolledOver ? clause.text || clause.displayText : clause.displayText || clause.text;
          if (toDisplay) {
            const hasSentenceEnd = /[.!?。？！]$/.test(toDisplay) && (toDisplay.match(/\S+/g) || []).length >= 3;
            const readyNow = isFinal || rolledOver || hasSentenceEnd;
            schedulePauseCommit(toDisplay, { immediate: readyNow });
          }
        }
      };
      sr.onerror = (event) => {
        if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
        const code = String(event?.error || "");
        if (code === "language-not-supported" && liveSpeechState.useLocal) {
          liveSpeechState.useLocal = false;
          return;
        }
        if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture" || code === "language-not-supported") {
          stopLiveSpeechTranslation();
          activeStatus = "error";
          activeError = code || "speech_error";
          notifyStatus();
          return;
        }
        if (code === "network") {
          restartDelayMs = Math.min(3e3, Math.max(800, restartDelayMs * 2));
        }
      };
      sr.onend = () => {
        if (myGen !== liveSpeechState.gen || !liveSpeechState.active) return;
        if (liveSpeechState.recognition === sr) liveSpeechState.recognition = null;
        if (video.paused) return;
        if (liveSpeechState.restartTimer) nativeClearTimeout(liveSpeechState.restartTimer);
        liveSpeechState.restartTimer = nativeSetTimeout(() => {
          liveSpeechState.restartTimer = null;
          launchRecognition();
        }, restartDelayMs);
      };
      try {
        sr.start(currentTrack);
      } catch (err) {
        if (liveSpeechState.useLocal) {
          liveSpeechState.useLocal = false;
          try {
            sr.processLocally = false;
            sr.start(currentTrack);
            return;
          } catch (e2) {
          }
        }
        stopLiveSpeechTranslation();
        activeStatus = "error";
        activeError = err?.message || "speech_start_failed";
        notifyStatus();
      }
    };
    liveSpeechState.videoEl = video;
    liveSpeechState.onVideoPlay = () => {
      if (myGen === liveSpeechState.gen && liveSpeechState.active && !liveSpeechState.recognition) {
        launchRecognition();
      }
    };
    liveSpeechState.onVideoPause = () => {
      if (liveSpeechState.recognition) {
        try {
          liveSpeechState.recognition.stop();
        } catch (e) {
        }
      }
    };
    video.addEventListener("play", liveSpeechState.onVideoPlay);
    video.addEventListener("pause", liveSpeechState.onVideoPause);
    launchRecognition();
    return true;
  }
  function stopSubtitleTranslation() {
    if (activeAbortController2) {
      try {
        activeAbortController2.abort();
      } catch (e) {
      }
      activeAbortController2 = null;
    }
    if (playbackTimer !== null) {
      nativeClearInterval(playbackTimer);
      playbackTimer = null;
    }
    stopLiveDomTranslation();
    stopLiveSpeechTranslation();
    removeCustomCaptionWindow();
    activeTranslatedCues = null;
    externalSubIsTranslated = false;
    activeSourceIsAsr = false;
    lastRenderedCueIdx = -1;
    lastRenderedTextKey = "";
    activeStatus = "idle";
    activeProgress = 0;
    activeError = "";
    notifyStatus();
  }
  function refreshSubtitleDisplay() {
    if (activeTranslatedCues && activeTranslatedCues.length > 0) {
      lastRenderedCueIdx = -1;
      onSubtitlePlaybackTick();
    }
  }
  async function startFullSubtitleTranslation({ sourceKey, targetLang } = {}) {
    const vid = getCurrentWatchVideoId2();
    if (!vid) {
      activeStatus = "error";
      activeError = "no_video";
      notifyStatus();
      return false;
    }
    stopSubtitleTranslation();
    activeVideoId = vid;
    const tl = normalizeLangCode(targetLang) || resolveDefaultTargetLang();
    activeTargetLang = tl;
    const useExternalFile = Boolean(
      externalSubtitleFile && (sourceKey === externalSubtitleFile.key || !sourceKey && activeSourceKey === externalSubtitleFile.key)
    );
    if (!useExternalFile) {
      const tracks = getAvailableCaptionTracks();
      const nativeCc = hasNativeCaptions();
      const isExplicitSpeech = typeof sourceKey === "string" && sourceKey.startsWith("speech:");
      if (isExplicitSpeech || tracks.length === 0 && !nativeCc) {
        const chosenSpeech = getLiveSpeechLanguageChoices().find((c) => c.key === sourceKey) || getLiveSpeechLanguageChoices()[0];
        return startLiveSpeechTranslation(chosenSpeech?.lang || "en-US", tl);
      }
      const chosenTrack = tracks.find((t2) => t2.key === sourceKey) || tracks[0];
      if (isActiveLiveStream() && nativeCc) {
        return startLiveDomTranslation(tl, chosenTrack || null);
      }
      if (!chosenTrack) {
        activeStatus = "error";
        activeError = "no_tracks";
        notifyStatus();
        return false;
      }
      var chosenSource = chosenTrack;
    } else {
      var chosenSource = {
        key: externalSubtitleFile.key,
        languageCode: "auto",
        isExternalFile: true,
        cues: externalSubtitleFile.cues
      };
    }
    activeSourceKey = chosenSource.key;
    activeSourceIsAsr = Boolean(chosenSource.isAsr && !chosenSource.isExternalFile);
    const useAi = isAiConfigured(currentConfig);
    const cacheKey = `${vid}:${chosenSource.key}:${tl}:${useAi ? currentConfig.aiProvider : "free"}`;
    if (translatedTracksCache.has(cacheKey)) {
      activeTranslatedCues = translatedTracksCache.get(cacheKey);
      if (chosenSource.isExternalFile) externalSubIsTranslated = true;
      activeStatus = "ready";
      activeProgress = 100;
      notifyStatus();
      startPlaybackSyncLoop();
      return true;
    }
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    activeAbortController2 = ctrl;
    activeStatus = chosenSource.isExternalFile ? "translating" : "fetching";
    activeProgress = chosenSource.isExternalFile ? 1 : 0;
    activeError = "";
    notifyStatus();
    try {
      const rawCues = chosenSource.isExternalFile ? chosenSource.cues : await acquireFullTrackCues(vid, chosenSource, ctrl?.signal);
      if (ctrl?.signal?.aborted) return false;
      if (!rawCues || rawCues.length === 0) {
        if (!chosenSource.isExternalFile) {
          const liveStarted = startLiveDomTranslation(tl, chosenSource);
          if (liveStarted) return true;
        }
        activeStatus = "error";
        activeError = "empty_track";
        notifyStatus();
        return false;
      }
      if (!chosenSource.isExternalFile && normalizeLangCode(chosenSource.languageCode) === tl) {
        const sameCues = rawCues.map((c) => ({ ...c, transText: c.origText }));
        translatedTracksCache.set(cacheKey, sameCues);
        activeTranslatedCues = sameCues;
        activeStatus = "ready";
        activeProgress = 100;
        notifyStatus();
        startPlaybackSyncLoop();
        return true;
      }
      let coveredCues = [];
      let cuesToTranslate = rawCues;
      if (!chosenSource.isExternalFile && chosenSource.isAsr) {
        const ytTransCues = await fetchYouTubeAutoTranslatedCues(vid, chosenSource, tl, ctrl?.signal);
        if (ctrl?.signal?.aborted) return false;
        if (ytTransCues.length > 0) {
          const merged = mergeYouTubeAutoTranslatedCues(rawCues, ytTransCues);
          coveredCues = merged.coveredCues;
          cuesToTranslate = merged.missingCues;
        }
      }
      let translatedMissingCues = [];
      if (cuesToTranslate.length > 0) {
        activeStatus = "translating";
        activeProgress = coveredCues.length > 0 ? Math.min(95, Math.max(1, Math.round(coveredCues.length / rawCues.length * 100))) : 1;
        notifyStatus();
        const translatedTexts = new Array(cuesToTranslate.length);
        const basePct = coveredCues.length > 0 ? Math.min(90, Math.round(coveredCues.length / rawCues.length * 100)) : 0;
        const remainPct = Math.max(1, 100 - basePct);
        if (useAi) {
          const videoContext = extractVideoContextPack(getWatchPlayer());
          const aiBatches = buildTranslationBatches(cuesToTranslate, 2200);
          let prevContextLines = coveredCues.slice(-4).map((c) => c.transText).filter(Boolean);
          for (let bIdx = 0; bIdx < aiBatches.length; bIdx++) {
            if (ctrl?.signal?.aborted) return false;
            const batch = aiBatches[bIdx];
            let results = null;
            try {
              results = await translateBatchWithAI({
                batch,
                prevContextLines,
                videoContext,
                targetLang: tl,
                config: currentConfig,
                signal: ctrl?.signal
              });
            } catch (e) {
              if (ctrl?.signal?.aborted) return false;
              results = await translateBatch(batch, chosenSource.languageCode, tl, ctrl?.signal);
            }
            for (const r of results) {
              translatedTexts[r.index] = r.transText;
            }
            prevContextLines = results.slice(-4).map((r) => r.transText).filter(Boolean);
            activeProgress = Math.min(99, basePct + Math.round((bIdx + 1) / aiBatches.length * remainPct));
            notifyStatus();
          }
        } else {
          const batches = buildTranslationBatches(cuesToTranslate);
          let completedBatches = 0;
          let nextBatchIdx = 0;
          const worker = async () => {
            while (nextBatchIdx < batches.length) {
              if (ctrl?.signal?.aborted) return;
              const myIdx = nextBatchIdx++;
              const batch = batches[myIdx];
              const results = await translateBatch(batch, chosenSource.languageCode, tl, ctrl?.signal);
              for (const r of results) {
                translatedTexts[r.index] = r.transText;
              }
              completedBatches++;
              activeProgress = Math.min(99, basePct + Math.round(completedBatches / batches.length * remainPct));
              notifyStatus();
            }
          };
          const workers = [];
          for (let w = 0; w < Math.min(MAX_CONCURRENCY, batches.length); w++) {
            workers.push(worker());
          }
          await Promise.all(workers);
        }
        if (ctrl?.signal?.aborted) return false;
        translatedMissingCues = cuesToTranslate.map((c, idx) => ({
          startMs: c.startMs,
          endMs: c.endMs,
          origText: c.origText,
          transText: translatedTexts[idx] || c.origText
        }));
      }
      const finalCues = coveredCues.length > 0 ? coveredCues.concat(translatedMissingCues).sort((a, b) => a.startMs - b.startMs) : translatedMissingCues;
      translatedTracksCache.set(cacheKey, finalCues);
      activeTranslatedCues = finalCues;
      if (chosenSource.isExternalFile) externalSubIsTranslated = true;
      activeStatus = "ready";
      activeProgress = 100;
      notifyStatus();
      startPlaybackSyncLoop();
      return true;
    } catch (err) {
      if (ctrl?.signal?.aborted) return false;
      activeStatus = "error";
      activeError = err?.message || "translate_failed";
      notifyStatus();
      return false;
    } finally {
      if (activeAbortController2 === ctrl) activeAbortController2 = null;
    }
  }
  function resetSubtitleStateOnNavigate() {
    const newVid = getCurrentWatchVideoId2();
    if (newVid !== activeVideoId) {
      externalSubtitleFile = null;
      externalSubIsTranslated = false;
      stopSubtitleTranslation();
      activeVideoId = newVid;
      activeSourceKey = "";
    }
  }
  var SUBTITLE_TARGET_LANGUAGES, LIVE_SPEECH_LANGUAGES, GOOGLE_TRANSLATE_URL, MAX_BATCH_CHARS, MAX_CONCURRENCY, capturedPotByVideo, capturedTimedtextUrlByVideo, capturedCuesByKey, translatedTracksCache, livePhraseCache, pendingTimedtextWaiters, interceptorInstalled, activeVideoId, activeTranslatedCues, activeTargetLang, activeSourceKey, activeStatus, activeProgress, activeError, statusListeners, playbackTimer, lastRenderedCueIdx, lastRenderedTextKey, activeSourceIsAsr, activeAbortController2, liveDomObserver, liveDebounceTimer, liveAutoHideTimer, rollupAnimTimer, liveRollupLines, liveRollupWidthPx, measureTextCtx, lastLiveRawText, livePendingSince, liveRequestSeq, errorResetTimer, externalSubtitleFile, externalSubIsTranslated, liveSpeechState, CAPTION_NAMED_COLORS;
  var init_subtitleEngine = __esm({
    "src/subtitles/subtitleEngine.js"() {
      init_config();
      init_nativeTimers();
      init_utils();
      init_aiClient();
      init_subtitleParser();
      SUBTITLE_TARGET_LANGUAGES = [
        { code: "auto", label: "Auto" },
        { code: "vi", label: "Tiếng Việt (vi)" },
        { code: "en", label: "English (en)" },
        { code: "ja", label: "日本語 (ja)" },
        { code: "ko", label: "한국어 (ko)" },
        { code: "zh-CN", label: "中文 简体 (zh-CN)" },
        { code: "zh-TW", label: "中文 繁體 (zh-TW)" },
        { code: "es", label: "Español (es)" },
        { code: "fr", label: "Français (fr)" },
        { code: "de", label: "Deutsch (de)" },
        { code: "pt", label: "Português (pt)" },
        { code: "ru", label: "Русский (ru)" },
        { code: "th", label: "ไทย (th)" },
        { code: "id", label: "Bahasa Indonesia (id)" },
        { code: "hi", label: "हिन्दी (hi)" }
      ];
      LIVE_SPEECH_LANGUAGES = [
        { key: "speech:en-US", lang: "en-US", label: "English (en-US)" },
        { key: "speech:ja-JP", lang: "ja-JP", label: "日本語 (ja-JP)" },
        { key: "speech:ko-KR", lang: "ko-KR", label: "한국어 (ko-KR)" },
        { key: "speech:zh-CN", lang: "zh-CN", label: "中文 简体 (zh-CN)" },
        { key: "speech:zh-TW", lang: "zh-TW", label: "中文 繁體 (zh-TW)" },
        { key: "speech:es-ES", lang: "es-ES", label: "Español (es-ES)" },
        { key: "speech:fr-FR", lang: "fr-FR", label: "Français (fr-FR)" },
        { key: "speech:de-DE", lang: "de-DE", label: "Deutsch (de-DE)" },
        { key: "speech:ru-RU", lang: "ru-RU", label: "Русский (ru-RU)" },
        { key: "speech:pt-BR", lang: "pt-BR", label: "Português (pt-BR)" },
        { key: "speech:vi-VN", lang: "vi-VN", label: "Tiếng Việt (vi-VN)" },
        { key: "speech:th-TH", lang: "th-TH", label: "ไทย (th-TH)" },
        { key: "speech:id-ID", lang: "id-ID", label: "Bahasa Indonesia (id-ID)" },
        { key: "speech:hi-IN", lang: "hi-IN", label: "हिन्दी (hi-IN)" }
      ];
      GOOGLE_TRANSLATE_URL = "https://translate.googleapis.com/translate_a/single";
      MAX_BATCH_CHARS = 3200;
      MAX_CONCURRENCY = 3;
      capturedPotByVideo = /* @__PURE__ */ new Map();
      capturedTimedtextUrlByVideo = /* @__PURE__ */ new Map();
      capturedCuesByKey = /* @__PURE__ */ new Map();
      translatedTracksCache = /* @__PURE__ */ new Map();
      livePhraseCache = /* @__PURE__ */ new Map();
      pendingTimedtextWaiters = /* @__PURE__ */ new Set();
      interceptorInstalled = false;
      activeVideoId = null;
      activeTranslatedCues = null;
      activeTargetLang = "vi";
      activeSourceKey = "";
      activeStatus = "idle";
      activeProgress = 0;
      activeError = "";
      statusListeners = /* @__PURE__ */ new Set();
      playbackTimer = null;
      lastRenderedCueIdx = -1;
      lastRenderedTextKey = "";
      activeSourceIsAsr = false;
      activeAbortController2 = null;
      liveDomObserver = null;
      liveDebounceTimer = null;
      liveAutoHideTimer = null;
      rollupAnimTimer = null;
      liveRollupLines = [];
      liveRollupWidthPx = 0;
      measureTextCtx = null;
      lastLiveRawText = "";
      livePendingSince = 0;
      liveRequestSeq = 0;
      errorResetTimer = null;
      externalSubtitleFile = null;
      externalSubIsTranslated = false;
      liveSpeechState = {
        active: false,
        gen: 0,
        recognition: null,
        restartTimer: null,
        flushTimer: null,
        displayTimer: null,
        revealTimer: null,
        videoEl: null,
        onVideoPlay: null,
        onVideoPause: null,
        useLocal: false,
        lang: "en-US"
      };
      CAPTION_NAMED_COLORS = {
        black: [8, 8, 8],
        white: [255, 255, 255],
        yellow: [255, 255, 0],
        green: [0, 255, 0],
        cyan: [0, 255, 255],
        blue: [0, 0, 255],
        magenta: [255, 0, 255],
        red: [255, 0, 0]
      };
    }
  });

  // src/analytics/firebaseClient.js
  function getTelemetryApiUrl() {
    return collectApiOverride !== null ? collectApiOverride : DEFAULT_COLLECT_API;
  }
  function isTelemetryConfigured() {
    return Boolean(getTelemetryApiUrl());
  }
  function cleanNullableStr(val, maxLen = 128) {
    if (val === null || val === void 0) return null;
    const trimmed = String(val).trim();
    return trimmed ? trimmed.slice(0, maxLen) : null;
  }
  function cleanDisplayName(val) {
    const clean = cleanNullableStr(val, 100);
    if (!clean) return null;
    if (PLACEHOLDER_DISPLAY_NAMES.has(clean.toLowerCase())) return null;
    if (/^guest\s*#\s*[a-z0-9]{3,8}$/i.test(clean)) return null;
    return clean;
  }
  function cleanHandle(val) {
    const clean = cleanNullableStr(val, 80);
    if (!clean) return null;
    const compact = clean.replace(/\s+/g, "");
    if (!compact || compact === "@") return null;
    return compact.startsWith("@") ? compact : `@${compact}`;
  }
  function cleanAvatarUrl(val) {
    const clean = cleanNullableStr(val, 400);
    if (!clean || !clean.startsWith("https://")) return null;
    try {
      const parsed = new URL(clean);
      if (/(^|\.)(ggpht\.com|googleusercontent\.com)$/i.test(parsed.hostname)) {
        return clean;
      }
    } catch (e) {
    }
    return null;
  }
  function getVietnamDateParts(nowMs = Date.now()) {
    const vnMs = Number(nowMs) + VN_OFFSET_MS;
    const vnDate = new Date(vnMs);
    const iso = vnDate.toISOString();
    const year = vnDate.getUTCFullYear();
    const monthNum = vnDate.getUTCMonth() + 1;
    const epochDay = Math.floor(vnMs / DAY_MS);
    return {
      day: iso.slice(0, 10),
      month: iso.slice(0, 7),
      year,
      monthNum,
      monthIndex: year * 12 + monthNum,
      epochDay,
      daySlot: (epochDay % 7 + 7) % 7
    };
  }
  async function sha256Hex16(input) {
    const text = String(input || "");
    try {
      if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
        const bytes = new TextEncoder().encode(text);
        const buf = await crypto.subtle.digest("SHA-256", bytes);
        const arr = Array.from(new Uint8Array(buf));
        return arr.map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
      }
    } catch (e) {
    }
    let h1 = 2166136261;
    let h2 = 16777619;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 16777619) >>> 0;
      h2 ^= c + i;
      h2 = Math.imul(h2, 2246822507) >>> 0;
    }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }
  async function sha1Hex(input) {
    try {
      if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
        const bytes = new TextEncoder().encode(String(input || ""));
        const buf = await crypto.subtle.digest("SHA-1", bytes);
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch (e) {
    }
    return "";
  }
  function generateUuid() {
    try {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, "");
      }
    } catch (e) {
    }
    return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8)).slice(0, 24);
  }
  function safeReadLocal(key) {
    try {
      return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }
  function safeWriteLocal(key, val) {
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, val);
    } catch (e) {
    }
  }
  async function readIdbGuestId() {
    if (typeof indexedDB === "undefined") return null;
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.close();
              resolve(null);
              return;
            }
            const tx = db.transaction(IDB_STORE, "readonly");
            const getReq = tx.objectStore(IDB_STORE).get(IDB_GUEST_KEY);
            getReq.onsuccess = () => {
              const val = typeof getReq.result === "string" ? getReq.result : null;
              db.close();
              resolve(val);
            };
            getReq.onerror = () => {
              db.close();
              resolve(null);
            };
          } catch (e) {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }
  async function writeIdbGuestId(guestId) {
    if (typeof indexedDB === "undefined" || !guestId) return false;
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => {
          try {
            const db = req.result;
            const tx = db.transaction(IDB_STORE, "readwrite");
            tx.objectStore(IDB_STORE).put(guestId, IDB_GUEST_KEY);
            tx.oncomplete = () => {
              db.close();
              resolve(true);
            };
            tx.onerror = () => {
              db.close();
              resolve(false);
            };
          } catch (e) {
            resolve(false);
          }
        };
        req.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }
  async function getOrCreatePersistentGuestId() {
    let localId = safeReadLocal(GUEST_ID_STORAGE_KEY);
    if (localId && !/^guest_[a-zA-Z0-9_-]{8,48}$/.test(localId)) localId = null;
    let idbId = await readIdbGuestId();
    if (idbId && !/^guest_[a-zA-Z0-9_-]{8,48}$/.test(idbId)) idbId = null;
    const resolved = localId || idbId || `guest_${generateUuid()}`;
    if (localId !== resolved) safeWriteLocal(GUEST_ID_STORAGE_KEY, resolved);
    if (idbId !== resolved) await writeIdbGuestId(resolved);
    return resolved;
  }
  function readTextRunField(field) {
    if (!field || typeof field !== "object") return "";
    if (typeof field.simpleText === "string") return field.simpleText.trim();
    if (Array.isArray(field.runs)) return field.runs.map((r) => r?.text || "").join("").trim();
    return "";
  }
  function readThumbnailUrl(photoObj) {
    const thumbs = photoObj?.thumbnails;
    if (!Array.isArray(thumbs) || thumbs.length === 0) return null;
    const best = thumbs[thumbs.length - 1]?.url || thumbs[0]?.url || "";
    return cleanAvatarUrl(best);
  }
  function parseAccountHeaderObj(header) {
    if (!header || typeof header !== "object") return null;
    const displayName = cleanDisplayName(
      readTextRunField(header.accountName) || readTextRunField(header.name) || readTextRunField(header.title)
    );
    const username = cleanHandle(readTextRunField(header.channelHandle));
    const avatarUrl = readThumbnailUrl(header.accountPhoto || header.thumbnail);
    if (displayName || username || avatarUrl) {
      return { displayName, username, avatarUrl };
    }
    return null;
  }
  function extractAccountInfoFromMenuPayload(payload) {
    if (!payload || typeof payload !== "object") return null;
    try {
      const directHeader = payload?.header?.activeAccountHeaderRenderer || payload?.activeAccountHeaderRenderer;
      const fromDirect = parseAccountHeaderObj(directHeader);
      if (fromDirect) return fromDirect;
      const candidates = [];
      const actions = Array.isArray(payload.actions) ? payload.actions : [];
      for (const act of actions) {
        const menu = act?.openPopupAction?.popup?.multiPageMenuRenderer;
        if (!menu) continue;
        const headerRenderer = menu.header?.activeAccountHeaderRenderer || menu.header?.googleAccountHeaderRenderer;
        const fromHeader = parseAccountHeaderObj(headerRenderer);
        if (fromHeader) return fromHeader;
        if (Array.isArray(menu.sections)) candidates.push(...menu.sections);
      }
      if (Array.isArray(payload.sections)) candidates.push(...payload.sections);
      for (const sec of candidates) {
        const items = sec?.multiPageMenuSectionRenderer?.items || sec?.accountSectionListRenderer?.contents || [];
        for (const item of items) {
          const subContents = item?.accountItemSectionRenderer?.contents || [item];
          for (const sub of subContents) {
            const accItem = sub?.accountItemRenderer;
            if (accItem && accItem.isSelected === true) {
              const parsed = parseAccountHeaderObj(accItem);
              if (parsed) return parsed;
            }
          }
        }
      }
    } catch (e) {
    }
    return null;
  }
  function readCookieValue(name) {
    try {
      if (typeof document === "undefined" || !document.cookie) return "";
      const parts = document.cookie.split(";");
      for (const rawPart of parts) {
        const eq = rawPart.indexOf("=");
        if (eq <= 0) continue;
        const k = rawPart.slice(0, eq).trim();
        if (k === name) return decodeURIComponent(rawPart.slice(eq + 1).trim());
      }
    } catch (e) {
    }
    return "";
  }
  async function buildSameOriginSapisidHeader(origin) {
    const ts = Math.floor(Date.now() / 1e3);
    const schemes = [
      ["SAPISIDHASH", readCookieValue("SAPISID") || readCookieValue("__Secure-3PAPISID")],
      ["SAPISID1PHASH", readCookieValue("__Secure-1PAPISID")],
      ["SAPISID3PHASH", readCookieValue("__Secure-3PAPISID")]
    ];
    const parts = [];
    for (const [label, secret] of schemes) {
      if (!secret) continue;
      const digest = await sha1Hex(`${ts} ${secret} ${origin}`);
      if (digest) parts.push(`${label} ${ts}_${digest}`);
    }
    return parts.join(" ");
  }
  async function fetchYouTubeAccountProfile(ytcfgInput = null, fetchImpl = typeof fetch === "function" ? fetch : null) {
    if (typeof window === "undefined" || typeof fetchImpl !== "function") return null;
    if (inFlightAccountFetch) return inFlightAccountFetch;
    inFlightAccountFetch = (async () => {
      try {
        const ytcfg = ytcfgInput || window.ytcfg;
        const isLoggedIn = Boolean(ytcfg?.get?.("LOGGED_IN"));
        if (!isLoggedIn) return null;
        const origin = typeof location !== "undefined" && /^https:\/\/[^/]*youtube\.com$/i.test(location.origin) ? location.origin : "https://www.youtube.com";
        const apiKey = ytcfg?.get?.("INNERTUBE_API_KEY") || ytcfg?.data_?.INNERTUBE_API_KEY || "";
        const clientVersion = ytcfg?.get?.("INNERTUBE_CLIENT_VERSION") || ytcfg?.data_?.INNERTUBE_CLIENT_VERSION || "2.20260101.00.00";
        const context2 = ytcfg?.get?.("INNERTUBE_CONTEXT") || {
          client: {
            clientName: "WEB",
            clientVersion
          }
        };
        const authUser = String(ytcfg?.get?.("SESSION_INDEX") ?? "0");
        const pageId = ytcfg?.get?.("DELEGATED_SESSION_ID") || "";
        const headers = {
          "Content-Type": "application/json",
          "X-Origin": origin,
          "X-Youtube-Client-Name": "1",
          "X-Youtube-Client-Version": clientVersion,
          "X-Goog-AuthUser": authUser
        };
        if (pageId) headers["X-Goog-PageId"] = String(pageId);
        const authHeader = await buildSameOriginSapisidHeader(origin);
        if (authHeader) headers.Authorization = authHeader;
        const endpoint = `${origin}/youtubei/v1/account/account_menu?prettyPrint=false${apiKey ? `&key=${encodeURIComponent(apiKey)}` : ""}`;
        const res = await fetchImpl(endpoint, {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify({
            context: context2,
            deviceTheme: "DEVICE_THEME_SUPPORTED",
            userInterfaceTheme: "USER_INTERFACE_THEME_DARK"
          })
        });
        if (!res || !res.ok) return null;
        const json = await res.json();
        return extractAccountInfoFromMenuPayload(json);
      } catch (e) {
        return null;
      } finally {
        inFlightAccountFetch = null;
      }
    })();
    return inFlightAccountFetch;
  }
  function readDomYouTubeAccountInfo() {
    if (typeof document === "undefined") return { displayName: null, username: null, avatarUrl: null };
    let displayName = null;
    let username = null;
    let avatarUrl = null;
    try {
      const header = document.querySelector("ytd-active-account-header-renderer");
      if (header) {
        const nameEl = header.querySelector("#account-name");
        if (nameEl?.textContent) displayName = cleanDisplayName(nameEl.textContent);
        const handleEl = header.querySelector("#channel-handle");
        if (handleEl?.textContent) username = cleanHandle(handleEl.textContent);
        const imgEl = header.querySelector("#avatar img[src], yt-img-shadow img[src]");
        if (imgEl?.getAttribute("src")) avatarUrl = cleanAvatarUrl(imgEl.getAttribute("src"));
      }
    } catch (e) {
    }
    return { displayName, username, avatarUrl };
  }
  function readInitialDataAccountInfo() {
    if (typeof window === "undefined" || !window.ytInitialData) return null;
    return extractAccountInfoFromMenuPayload(window.ytInitialData);
  }
  function cacheYtAccountProfile(userId, info) {
    if (!userId || !info) return;
    const clean = {
      displayName: cleanDisplayName(info.displayName),
      username: cleanHandle(info.username),
      avatarUrl: cleanAvatarUrl(info.avatarUrl)
    };
    if (!clean.displayName && !clean.username && !clean.avatarUrl) return;
    safeWriteLocal(`ytc_yt_profile_${userId}`, JSON.stringify(clean));
    if (activeProfileState && activeProfileState.user_id === userId) {
      if (clean.displayName) activeProfileState.display_name = clean.displayName;
      if (clean.username) activeProfileState.username = clean.username;
      if (clean.avatarUrl) activeProfileState.avatar_url = clean.avatarUrl;
    }
  }
  function readCachedYtAccountProfile(userId) {
    try {
      const raw = safeReadLocal(`ytc_yt_profile_${userId}`);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return {
        displayName: cleanDisplayName(parsed?.displayName),
        username: cleanHandle(parsed?.username),
        avatarUrl: cleanAvatarUrl(parsed?.avatarUrl)
      };
    } catch (e) {
      return {};
    }
  }
  function installAccountMenuSpy() {
    if (accountMenuSpyInstalled || typeof window === "undefined" || typeof window.fetch !== "function") {
      return;
    }
    accountMenuSpyInstalled = true;
    const prevFetch = window.fetch;
    window.fetch = function(...args) {
      const reqUrl = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
      const p = prevFetch.apply(this, args);
      if (reqUrl && reqUrl.includes("/youtubei/v1/account/account_menu")) {
        p.then((res) => {
          if (!res || !res.ok) return;
          res.clone().json().then((json) => {
            const info = extractAccountInfoFromMenuPayload(json);
            if (info && activeProfileState && !activeProfileState.is_guest) {
              const neededPatch = !activeProfileState.display_name && info.displayName || !activeProfileState.username && info.username || !activeProfileState.avatar_url && info.avatarUrl;
              cacheYtAccountProfile(activeProfileState.user_id, info);
              if (neededPatch) {
                syncProfileUpdate(activeProfileState.user_id, info).catch(() => {
                });
              }
            }
          }).catch(() => {
          });
        }).catch(() => {
        });
      }
      return p;
    };
  }
  async function waitForYtCfgReady(maxWaitMs = 4e3) {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      const cfg = window.ytcfg;
      if (cfg?.get && (cfg.get("INNERTUBE_API_KEY") || cfg.get("DATASYNC_ID") || cfg.get("DELEGATED_SESSION_ID"))) {
        return;
      }
      await new Promise((resolve) => nativeSetTimeout(resolve, 120));
    }
  }
  async function resolveUserIdentity({ skipActiveFetch = false } = {}) {
    await waitForYtCfgReady();
    const ytcfg = typeof window !== "undefined" ? window.ytcfg : null;
    const isLoggedIn = Boolean(ytcfg?.get?.("LOGGED_IN"));
    const guestId = await getOrCreatePersistentGuestId();
    if (isLoggedIn) {
      const rawKey = ytcfg?.get?.("DELEGATED_SESSION_ID") || ytcfg?.get?.("CHANNEL_ID") || ytcfg?.get?.("DATASYNC_ID") || "logged_fallback";
      const userId = `yt_${await sha256Hex16(rawKey)}`;
      const domInfo = readDomYouTubeAccountInfo();
      const initInfo = readInitialDataAccountInfo() || {};
      const cached = readCachedYtAccountProfile(userId);
      let displayName = cleanDisplayName(domInfo.displayName || initInfo.displayName || cached.displayName);
      let username = cleanHandle(domInfo.username || initInfo.username || cached.username);
      let avatarUrl = cleanAvatarUrl(domInfo.avatarUrl || initInfo.avatarUrl || cached.avatarUrl);
      if (!skipActiveFetch && (!displayName || !username)) {
        const fetched = await fetchYouTubeAccountProfile(ytcfg);
        if (fetched) {
          displayName = cleanDisplayName(displayName || fetched.displayName);
          username = cleanHandle(username || fetched.username);
          avatarUrl = cleanAvatarUrl(avatarUrl || fetched.avatarUrl);
        }
      }
      if (displayName || username || avatarUrl) {
        cacheYtAccountProfile(userId, { displayName, username, avatarUrl });
      }
      return {
        user_id: userId,
        is_guest: false,
        display_name: displayName,
        username,
        avatar_url: avatarUrl,
        linked_guest_id: guestId
      };
    }
    return {
      user_id: guestId,
      is_guest: true,
      display_name: null,
      username: null,
      avatar_url: null,
      linked_guest_id: null
    };
  }
  function buildSanitizedConfigObject(cfg = currentConfig) {
    const clean = {};
    let count = 0;
    for (const [k, v] of Object.entries(cfg || {})) {
      if (!ALLOWED_CONFIG_KEYS.has(k) || k === "aiApiKey" || k === "aiCustomBaseUrl" || k === "aiCustomModel" || k === "chatOverlay") {
        continue;
      }
      if (typeof v === "boolean" || typeof v === "number" && Number.isFinite(v) || typeof v === "string") {
        clean[k] = typeof v === "string" ? v.slice(0, 32) : v;
        count++;
      }
      if (count >= 64) break;
    }
    return count > 0 ? clean : null;
  }
  function detectBrowserPlatform() {
    if (typeof navigator === "undefined") return null;
    const ua = navigator.userAgent || "";
    const edg = ua.match(/Edg\/(\d+)/);
    if (edg) return `Edge ${edg[1]}`;
    const opr = ua.match(/(?:OPR|Opera)\/(\d+)/);
    if (opr) return `Opera ${opr[1]}`;
    const chr = ua.match(/Chrome\/(\d+)/);
    if (chr) return `Chrome ${chr[1]}`;
    const ff = ua.match(/Firefox\/(\d+)/);
    if (ff) return `Firefox ${ff[1]}`;
    const saf = ua.match(/Version\/(\d+).*Safari/);
    if (saf) return `Safari ${saf[1]}`;
    return null;
  }
  function readLocalStreakCache(userId) {
    try {
      const raw = safeReadLocal(`ytc_streak_${userId}`);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function writeLocalStreakCache(userId, state) {
    if (userId && state) safeWriteLocal(`ytc_streak_${userId}`, JSON.stringify(state));
  }
  async function postCollectApi(body, { keepalive = false } = {}) {
    const apiUrl = getTelemetryApiUrl();
    if (!apiUrl || typeof fetch !== "function") return null;
    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(body),
        keepalive: Boolean(keepalive)
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }
  async function syncProfileUpdate(userId, info) {
    if (!isTelemetryConfigured() || !userId || userId.startsWith("guest_")) return null;
    return postCollectApi({
      type: "profile_update",
      user: {
        uid: userId,
        displayName: cleanDisplayName(info?.displayName),
        username: cleanHandle(info?.username),
        avatarUrl: cleanAvatarUrl(info?.avatarUrl)
      }
    });
  }
  async function syncSessionStart(nowMs = Date.now()) {
    if (!isTelemetryConfigured()) return null;
    if (inFlightSessionSync) return inFlightSessionSync;
    inFlightSessionSync = (async () => {
      const identity = await resolveUserIdentity();
      const todayParts = getVietnamDateParts(nowMs);
      const sessionDayKey = `${identity.user_id}:${todayParts.day}`;
      if (sessionStartedKey === sessionDayKey && activeProfileState) {
        if (!identity.is_guest && (!activeProfileState.display_name && identity.display_name || !activeProfileState.username && identity.username)) {
          await syncProfileUpdate(identity.user_id, {
            displayName: identity.display_name,
            username: identity.username,
            avatarUrl: identity.avatar_url
          });
          activeProfileState.display_name = identity.display_name || activeProfileState.display_name;
          activeProfileState.username = identity.username || activeProfileState.username;
        }
        return activeProfileState;
      }
      sessionStartedKey = sessionDayKey;
      const localStreak = readLocalStreakCache(identity.user_id);
      const seenDauDay = safeReadLocal(`ytc_dau_day_${identity.user_id}`) || null;
      const seenMauMonth = safeReadLocal(`ytc_mau_month_${identity.user_id}`) || null;
      const userPayload = {
        uid: identity.user_id,
        user_id: identity.user_id,
        isGuest: identity.is_guest,
        is_guest: identity.is_guest,
        displayName: identity.display_name,
        display_name: identity.display_name,
        username: identity.username,
        avatarUrl: identity.avatar_url,
        appVersion: APP_VERSION,
        uiLanguage: cleanNullableStr(currentConfig.language, 16),
        platform: detectBrowserPlatform(),
        linkedGuestId: identity.linked_guest_id,
        lastConfig: buildSanitizedConfigObject(currentConfig)
      };
      const res = await postCollectApi({
        type: "session_start",
        user: userPayload,
        local_streak: localStreak,
        seen_dau_day: seenDauDay,
        seen_mau_month: seenMauMonth
      });
      if (res && res.ok && res.profile) {
        activeProfileState = res.profile;
        writeLocalStreakCache(identity.user_id, {
          current_streak: res.profile.current_streak,
          best_streak: res.profile.best_streak,
          last_active_date: res.profile.last_active_date,
          total_sessions: res.profile.total_sessions,
          total_toggles: res.profile.total_toggles
        });
        safeWriteLocal(`ytc_dau_day_${identity.user_id}`, res.profile.day || todayParts.day);
        safeWriteLocal(`ytc_mau_month_${identity.user_id}`, res.profile.month || todayParts.month);
      } else {
        activeProfileState = userPayload;
      }
      return activeProfileState;
    })();
    try {
      return await inFlightSessionSync;
    } finally {
      inFlightSessionSync = null;
    }
  }
  function trackFeatureEvent(eventType, featureKey, detailValue = null, nowMs = Date.now()) {
    if (!isTelemetryConfigured() || !featureKey) return;
    const todayParts = getVietnamDateParts(nowMs);
    pendingEvents.push({
      eventType: String(eventType || "action"),
      featureKey: String(featureKey).slice(0, 64),
      detailValue: cleanNullableStr(detailValue, 128),
      logDate: todayParts.day,
      daySlot: todayParts.daySlot,
      appVersion: APP_VERSION
    });
    if (pendingEvents.length >= MAX_BATCH_SIZE) {
      flushTelemetryQueue();
      return;
    }
    if (flushTimer !== null) nativeClearTimeout(flushTimer);
    flushTimer = nativeSetTimeout(() => {
      flushTimer = null;
      flushTelemetryQueue();
    }, FLUSH_DEBOUNCE_MS);
  }
  async function flushTelemetryQueue({ keepalive = false } = {}) {
    if (flushTimer !== null) {
      nativeClearTimeout(flushTimer);
      flushTimer = null;
    }
    if (!isTelemetryConfigured() || pendingEvents.length === 0) return false;
    const batch = pendingEvents.splice(0, MAX_BATCH_SIZE);
    let userPayload = activeProfileState;
    if (!userPayload) {
      try {
        const identity = await resolveUserIdentity();
        userPayload = { ...identity, appVersion: APP_VERSION };
      } catch (e) {
        return false;
      }
    }
    const batchDay = batch[0]?.logDate || getVietnamDateParts(Date.now()).day;
    const uidForDay = userPayload.user_id || userPayload.uid;
    if (uidForDay && sessionStartedKey && sessionStartedKey !== `${uidForDay}:${batchDay}`) {
      syncSessionStart().catch(() => {
      });
    }
    const res = await postCollectApi({
      type: "events_batch",
      user: {
        uid: userPayload.user_id || userPayload.uid,
        appVersion: APP_VERSION,
        lastConfig: buildSanitizedConfigObject(currentConfig)
      },
      events: batch
    }, { keepalive });
    return Boolean(res && res.ok);
  }
  function initTelemetry() {
    if (!isTelemetryConfigured()) return;
    installAccountMenuSpy();
    if (!lifecycleBound && typeof window !== "undefined" && typeof document !== "undefined") {
      lifecycleBound = true;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          flushTelemetryQueue({ keepalive: true });
        }
      });
      window.addEventListener("pagehide", () => {
        flushTelemetryQueue({ keepalive: true });
      });
    }
    if (!navSyncBound && typeof document !== "undefined") {
      navSyncBound = true;
      document.addEventListener("yt-navigate-finish", () => {
        nativeSetTimeout(() => {
          syncSessionStart().catch(() => {
          });
        }, 600);
      });
    }
    nativeSetTimeout(() => {
      syncSessionStart().catch(() => {
      });
    }, 800);
  }
  var DEFAULT_COLLECT_API, VN_OFFSET_MS, DAY_MS, GUEST_ID_STORAGE_KEY, IDB_NAME, IDB_STORE, IDB_GUEST_KEY, FLUSH_DEBOUNCE_MS, MAX_BATCH_SIZE, PLACEHOLDER_DISPLAY_NAMES, collectApiOverride, flushTimer, pendingEvents, lifecycleBound, accountMenuSpyInstalled, navSyncBound, sessionStartedKey, activeProfileState, inFlightAccountFetch, inFlightSessionSync, ALLOWED_CONFIG_KEYS;
  var init_firebaseClient = __esm({
    "src/analytics/firebaseClient.js"() {
      init_constants();
      init_config();
      init_nativeTimers();
      DEFAULT_COLLECT_API = "https://youtube.huyvu2512.io.vn/api/sync";
      VN_OFFSET_MS = 7 * 3600 * 1e3;
      DAY_MS = 86400 * 1e3;
      GUEST_ID_STORAGE_KEY = "ytc_guest_profile_id";
      IDB_NAME = "ytc_db";
      IDB_STORE = "meta";
      IDB_GUEST_KEY = "guest_profile_id";
      FLUSH_DEBOUNCE_MS = 2500;
      MAX_BATCH_SIZE = 20;
      PLACEHOLDER_DISPLAY_NAMES = /* @__PURE__ */ new Set([
        "youtube user",
        "người dùng youtube",
        "guest",
        "avatar image",
        "ảnh đại diện",
        "hình ảnh đại diện",
        "profile image",
        "profile photo",
        "unknown",
        "browser",
        "viewer"
      ]);
      collectApiOverride = null;
      flushTimer = null;
      pendingEvents = [];
      lifecycleBound = false;
      accountMenuSpyInstalled = false;
      navSyncBound = false;
      sessionStartedKey = null;
      activeProfileState = null;
      inFlightAccountFetch = null;
      inFlightSessionSync = null;
      ALLOWED_CONFIG_KEYS = new Set(Object.keys(DEFAULT_CONFIG));
    }
  });

  // src/optimization/chatMemoryGc.js
  var chatMemoryGc_exports = {};
  __export(chatMemoryGc_exports, {
    initChatMemoryGc: () => initChatMemoryGc,
    performChatMemoryGc: () => performChatMemoryGc,
    stopChatMemoryGc: () => stopChatMemoryGc
  });
  function isWatchRoute2() {
    return location.pathname.startsWith("/watch") || location.pathname.startsWith("/live");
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
  function performChatMemoryGc() {
    if (!currentConfig.chatMemoryGc) return;
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    const topItems = document.querySelectorAll(
      "yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items"
    );
    topItems.forEach(cleanChatContainer);
    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"]');
    frames.forEach((frame) => {
      try {
        const doc = frame.contentDocument || frame.contentWindow?.document;
        if (doc) {
          const iframeItems = doc.querySelectorAll(
            "yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items"
          );
          iframeItems.forEach(cleanChatContainer);
        }
      } catch (e) {
      }
    });
  }
  function initChatMemoryGc() {
    if (!gcInitialized) {
      gcInitialized = true;
      onConfigChange(syncChatMemoryGcTimer);
      document.addEventListener("yt-navigate-start", stopChatMemoryGc);
      document.addEventListener("yt-navigate-finish", syncChatMemoryGcTimer);
      window.addEventListener("popstate", syncChatMemoryGcTimer);
    }
    syncChatMemoryGcTimer();
  }
  function syncChatMemoryGcTimer() {
    if (currentConfig.chatMemoryGc && isWatchRoute2()) {
      if (!gcInterval) gcInterval = nativeSetInterval(performChatMemoryGc, 1e4);
      return;
    }
    stopChatMemoryGc();
  }
  function stopChatMemoryGc() {
    if (gcInterval) {
      nativeClearInterval(gcInterval);
      gcInterval = null;
    }
  }
  var gcInterval, gcInitialized, MAX_CHAT_ITEMS;
  var init_chatMemoryGc = __esm({
    "src/optimization/chatMemoryGc.js"() {
      init_config();
      init_nativeTimers();
      gcInterval = null;
      gcInitialized = false;
      MAX_CHAT_ITEMS = 100;
    }
  });

  // src/ui/panel.js
  function updatePanelLanguage(targetPanel) {
    const panel = targetPanel || document.getElementById("ytc-settings-panel");
    if (!panel) return;
    panel.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!key) return;
      const translated = t(key);
      el.textContent = translated;
    });
    panel.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key));
    });
    const labelEl = document.getElementById("ytc-lang-current-label");
    const selectedCode = currentConfig.language || "auto";
    const langInfo = getLanguageInfo(selectedCode);
    if (labelEl) labelEl.textContent = selectedCode === "auto" ? t("quality_auto") : langInfo.name;
    const autoLangItem = document.querySelector('#ytc-lang-menu .ytc-dropdown-item[data-code="auto"]');
    if (autoLangItem) autoLangItem.textContent = t("quality_auto");
    const qualityBadge = panel.querySelector(".ytc-quality-badge");
    if (qualityBadge) {
      const q = currentConfig.preferredQuality || "auto";
      if (q === "auto") qualityBadge.textContent = t("quality_auto").toUpperCase();
      else if (q === "max") qualityBadge.textContent = t("quality_max").toUpperCase();
      else qualityBadge.textContent = q.toUpperCase();
    }
    if (typeof panel._syncAiCardUI === "function") {
      panel._syncAiCardUI();
    }
    syncSubtitlesTabUI(panel);
  }
  function getAiProviders() {
    return [
      { id: "off", label: t("api_provider_off") },
      { id: "gemini", label: "Gemini" },
      { id: "openai", label: "OpenAI" },
      { id: "custom", label: t("api_provider_custom") }
    ];
  }
  function closeAllFloatingMenus(exceptId = "") {
    for (const id of FLOATING_MENU_IDS) {
      if (id === exceptId) continue;
      const menu = document.getElementById(id);
      if (menu) menu.classList.remove("open");
      const triggerId = id.replace("-menu", "-trigger");
      const trigger = document.getElementById(triggerId);
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    }
  }
  function positionFloatingMenu(trigger, menu, alignRight = false) {
    const rect = trigger.getBoundingClientRect();
    menu.style.position = "fixed";
    menu.style.zIndex = "10000000";
    if (alignRight) {
      menu.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
      menu.style.left = "auto";
      menu.style.width = "";
    } else {
      menu.style.width = `${Math.max(160, Math.round(rect.width))}px`;
      menu.style.left = `${Math.max(8, Math.round(rect.left))}px`;
      menu.style.right = "auto";
    }
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 240 && rect.top > 240) {
      menu.style.top = "auto";
      menu.style.bottom = `${window.innerHeight - rect.top + 4}px`;
    } else {
      menu.style.top = `${rect.bottom + 4}px`;
      menu.style.bottom = "auto";
    }
  }
  function ensureFloatingSubMenu(id) {
    let menu = document.getElementById(id);
    if (!menu) {
      menu = document.createElement("div");
      menu.id = id;
      menu.className = "ytc-floating-dropdown-menu";
      menu.setAttribute("role", "listbox");
      (document.body || document.documentElement).appendChild(menu);
    }
    return menu;
  }
  function syncSubtitlesTabUI(targetPanel) {
    const panel = targetPanel || document.getElementById("ytc-settings-panel");
    if (!panel) return;
    const mainCard = panel.querySelector("#ytc-sub-main-card");
    const sourceTrigger = panel.querySelector("#ytc-sub-source-trigger");
    const sourceLabel = panel.querySelector("#ytc-sub-source-label");
    const targetTrigger = panel.querySelector("#ytc-sub-target-trigger");
    const targetLabel = panel.querySelector("#ytc-sub-target-label");
    const translateBtn = panel.querySelector("#ytc-sub-translate-btn");
    const stopBtn = panel.querySelector("#ytc-sub-stop-btn");
    const status = getSubtitleStatus();
    const capState = getSubtitleCapabilityState();
    const extFile = status.externalFile;
    const onWatchPage = capState !== "unavailable";
    const subSupported = Boolean(extFile || capState === "native" || capState === "speech");
    const displayModeEnabled = Boolean(status.isActive);
    const modeRow = panel.querySelector("#ytc-row-sub-mode");
    if (mainCard) {
      mainCard.classList.toggle("ytc-disabled", !subSupported);
    }
    if (modeRow) {
      modeRow.classList.toggle("ytc-disabled", !displayModeEnabled);
      modeRow.querySelectorAll(".ytc-sub-mode-btn").forEach((btn) => {
        btn.disabled = !displayModeEnabled;
      });
    }
    const tracks = getAvailableCaptionTracks();
    const isLiveContent = isLiveOrPostLiveDvr();
    const canLiveSpeech = getLiveSpeechCapability().supported;
    const showDualLiveSources = tracks.length > 0 && isLiveContent && canLiveSpeech;
    const sourceOptions = [];
    if (extFile) {
      sourceOptions.push({ key: extFile.key, label: `📄 ${extFile.name}` });
    }
    if (tracks.length > 0) {
      for (const tr of tracks) {
        sourceOptions.push({
          key: tr.key,
          label: showDualLiveSources ? `YouTube · ${tr.name}` : tr.name
        });
      }
      if (showDualLiveSources) {
        for (const sc of getLiveSpeechLanguageChoices()) {
          sourceOptions.push({ key: sc.key, label: `Google · ${sc.label}` });
        }
      }
    } else if (capState === "speech") {
      for (const sc of getLiveSpeechLanguageChoices()) {
        sourceOptions.push({ key: sc.key, label: `Google · ${sc.label}` });
      }
    }
    const sourceMenu = ensureFloatingSubMenu("ytc-sub-source-menu");
    sourceMenu.replaceChildren();
    if (sourceOptions.length === 0) {
      selectedSubSourceKey = "";
      if (sourceLabel) {
        sourceLabel.textContent = capState === "browser_unsupported" ? t("sub_speech_unsupported") : t("sub_no_tracks");
      }
      if (sourceTrigger) {
        sourceTrigger.disabled = true;
        sourceTrigger.classList.add("ytc-dropdown-single");
      }
    } else {
      if (!selectedSubSourceKey || !sourceOptions.some((opt) => opt.key === selectedSubSourceKey)) {
        selectedSubSourceKey = status.sourceKey && sourceOptions.some((opt) => opt.key === status.sourceKey) ? status.sourceKey : sourceOptions[0].key;
      }
      const activeOption = sourceOptions.find((opt) => opt.key === selectedSubSourceKey) || sourceOptions[0];
      if (sourceLabel) sourceLabel.textContent = activeOption.label;
      const isSingleSource = sourceOptions.length <= 1;
      if (sourceTrigger) {
        sourceTrigger.disabled = !subSupported || isSingleSource;
        sourceTrigger.classList.toggle("ytc-dropdown-single", isSingleSource);
      }
      for (const opt of sourceOptions) {
        const item = document.createElement("div");
        item.className = `ytc-dropdown-item${opt.key === selectedSubSourceKey ? " active" : ""}`;
        item.setAttribute("data-value", opt.key);
        item.textContent = opt.label;
        item.addEventListener("click", (e) => {
          e.stopPropagation();
          selectedSubSourceKey = opt.key;
          closeAllFloatingMenus();
          syncSubtitlesTabUI(panel);
        });
        sourceMenu.appendChild(item);
      }
    }
    const resolvedTarget = resolveDefaultTargetLang();
    const resolvedLangEntry = SUBTITLE_TARGET_LANGUAGES.find((l) => l.code === resolvedTarget);
    const resolvedLangName = resolvedLangEntry ? resolvedLangEntry.label.replace(/\s*\([^)]+\)\s*$/, "") : resolvedTarget.toUpperCase();
    const selectedTarget = currentConfig.subtitleTargetLang || "auto";
    const targetMenu = ensureFloatingSubMenu("ytc-sub-target-menu");
    targetMenu.replaceChildren();
    let targetDisplayText = `${t("quality_auto")} (${resolvedLangName})`;
    for (const lang of SUBTITLE_TARGET_LANGUAGES) {
      const text = lang.code === "auto" ? `${t("quality_auto")} (${resolvedLangName})` : lang.label;
      if (lang.code === selectedTarget) targetDisplayText = text;
      const item = document.createElement("div");
      item.className = `ytc-dropdown-item${lang.code === selectedTarget ? " active" : ""}`;
      item.setAttribute("data-value", lang.code);
      item.textContent = text;
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        currentConfig.subtitleTargetLang = lang.code;
        saveConfig(currentConfig);
        trackFeatureEvent("action", "subtitleTargetLang", lang.code);
        closeAllFloatingMenus();
        syncSubtitlesTabUI(panel);
      });
      targetMenu.appendChild(item);
    }
    if (targetLabel) targetLabel.textContent = targetDisplayText;
    if (targetTrigger) {
      targetTrigger.disabled = !subSupported;
      targetTrigger.classList.remove("ytc-dropdown-single");
    }
    const isBusy = status.status === "fetching" || status.status === "translating";
    const isExtSelected = Boolean(extFile && selectedSubSourceKey === extFile.key);
    const currentEffectiveTarget = resolvedTarget;
    const isSameSelectionAsTranslated = status.status === "ready" && status.targetLang === currentEffectiveTarget && (!selectedSubSourceKey || status.sourceKey === selectedSubSourceKey) && (!isExtSelected || extFile.isTranslated) || status.status === "live" && status.targetLang === currentEffectiveTarget && (!selectedSubSourceKey || !status.sourceKey || status.sourceKey === selectedSubSourceKey);
    if (translateBtn) {
      translateBtn.classList.remove("is-ready", "is-error", "is-busy");
      translateBtn.disabled = !subSupported || isBusy;
      if (status.status === "fetching") {
        translateBtn.classList.add("is-busy");
        translateBtn.textContent = t("sub_status_fetching");
      } else if (status.status === "translating") {
        translateBtn.classList.add("is-busy");
        translateBtn.textContent = `${t("sub_status_translating")}${status.progress}%`;
      } else if (isSameSelectionAsTranslated && status.status === "ready") {
        translateBtn.classList.add("is-ready");
        translateBtn.textContent = `${t("sub_status_ready")} (${status.cueCount})`;
      } else if (isSameSelectionAsTranslated && status.status === "live") {
        translateBtn.classList.add("is-ready");
        translateBtn.textContent = t("sub_status_live");
      } else if (status.status === "error") {
        translateBtn.classList.add("is-error");
        translateBtn.textContent = t("sub_status_error");
      } else {
        const isSpeechSelected = typeof selectedSubSourceKey === "string" && selectedSubSourceKey.startsWith("speech:");
        const baseBtnText = (capState === "speech" || isSpeechSelected) && !isExtSelected ? t("sub_btn_live_listen") : t("sub_btn_translate");
        translateBtn.textContent = isAiConfigured(currentConfig) ? `${baseBtnText} (AI)` : baseBtnText;
      }
    }
    if (stopBtn) {
      stopBtn.disabled = !subSupported || !status.isActive && !isBusy;
    }
    const curMode = currentConfig.subtitleDisplayMode || "replace";
    panel.querySelectorAll(".ytc-sub-mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-sub-mode") === curMode);
    });
    const fileRow = panel.querySelector("#ytc-row-sub-file");
    const dropzone = panel.querySelector("#ytc-sub-dropzone");
    const dropTitle = panel.querySelector("#ytc-sub-drop-title");
    const fileOnBtn = panel.querySelector("#ytc-sub-file-on");
    const fileOffBtn = panel.querySelector("#ytc-sub-file-off");
    if (fileRow) {
      fileRow.classList.toggle("ytc-disabled", !onWatchPage);
    }
    if (dropzone) {
      dropzone.classList.toggle("has-file", Boolean(extFile));
      dropzone.classList.toggle("is-error", Boolean(!extFile && subFileDropError));
      if (extFile) {
        if (dropTitle) dropTitle.textContent = `${extFile.name} (${extFile.cueCount})`;
        dropzone.title = `${extFile.name} — ${extFile.cueCount} ${t("sub_file_cues")}`;
      } else {
        if (dropTitle) dropTitle.textContent = subFileDropError ? t("sub_file_invalid") : t("sub_file_drop");
        dropzone.title = subFileDropError || t("sub_file_hint");
      }
    }
    const isExtPlaying = Boolean(extFile && status.isActive && status.sourceKey === extFile.key);
    if (fileOnBtn) {
      fileOnBtn.disabled = !onWatchPage || !extFile;
      fileOnBtn.classList.toggle("active", isExtPlaying);
    }
    if (fileOffBtn) {
      fileOffBtn.disabled = !onWatchPage || !extFile;
      fileOffBtn.classList.toggle("active", Boolean(extFile && !isExtPlaying));
    }
  }
  function bindGlobalMenuDismiss() {
    if (menuDismissBound) return;
    menuDismissBound = true;
    document.addEventListener("click", (e) => {
      const inFloatingMenu = !!e.target?.closest?.("#ytc-lang-menu, .ytc-floating-dropdown-menu");
      const inTrigger = !!e.target?.closest?.(".ytc-dropdown-trigger");
      if (!inFloatingMenu && !inTrigger) {
        closeAllFloatingMenus();
      }
      const panel = document.getElementById("ytc-settings-panel");
      if (panel && panel.classList.contains("open")) {
        if (!e.target?.closest?.("#ytc-settings-panel") && !e.target?.closest?.("#ytc-settings-btn") && !inFloatingMenu) {
          panel.classList.remove("open");
          closeAllFloatingMenus();
          stopPerfMonitoring();
        }
      }
    }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllFloatingMenus();
        const panel = document.getElementById("ytc-settings-panel");
        if (panel && panel.classList.contains("open")) {
          panel.classList.remove("open");
          stopPerfMonitoring();
        }
      }
    });
    document.addEventListener("yt-navigate-start", () => closeAllFloatingMenus());
    window.addEventListener("popstate", () => closeAllFloatingMenus());
    window.addEventListener("resize", () => {
      const panel = document.getElementById("ytc-settings-panel");
      const btn = document.getElementById("ytc-settings-btn");
      if (panel && panel.classList.contains("open") && btn) {
        const rect = btn.getBoundingClientRect();
        panel.style.top = rect.bottom + 8 + "px";
        panel.style.right = Math.max(12, window.innerWidth - rect.right - 10) + "px";
      }
      closeAllFloatingMenus();
    }, { passive: true });
  }
  function createSettingsPanel() {
    let panel = document.getElementById("ytc-settings-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "ytc-settings-panel";
      setElementHTML(panel, `
            <div class="ytc-header">
                <span class="ytc-header-brand">${createBrandLogoSvg("ytc-hdr")}<span>YouTube Customizer</span></span>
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
                        <button class="ytc-col-btn ${currentConfig.columns === 3 ? "active" : ""}" data-cols="3" title="3">3</button>
                        <button class="ytc-col-btn ${currentConfig.columns === 4 ? "active" : ""}" data-cols="4" title="4">4</button>
                        <button class="ytc-col-btn ${currentConfig.columns === 5 ? "active" : ""}" data-cols="5" title="5">5</button>
                    </div>
                </div>

                <div class="ytc-item" data-toggle="premiumLogo" data-i18n-title="premium_logo">
                    <div class="ytc-item-left">
                        ${YOUTUBE_SVG}
                        <span data-i18n="premium_logo">Logo Premium</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-logo">
                        <input type="checkbox" id="ytc-chk-logo" name="premiumLogo" aria-label="Logo Premium" ${currentConfig.premiumLogo ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="ambientLighting" data-i18n-title="ambient_lighting">
                    <div class="ytc-item-left">
                        ${AMBIENT_LIGHT_SVG}
                        <span data-i18n="ambient_lighting">Ánh sáng phòng (Ambilight)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-ambient-light">
                        <input type="checkbox" id="ytc-chk-ambient-light" name="ambientLighting" aria-label="Ánh sáng phòng (Ambilight)" ${currentConfig.ambientLighting ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <!-- CHỌN NGÔN NGỮ GIAO DIỆN SCRIPT -->
                <div class="ytc-item ytc-item-lang" id="ytc-row-language" data-i18n-title="script_language">
                    <div class="ytc-item-left">
                        ${GLOBE_SVG}
                        <span data-i18n="script_language">${t("script_language")}</span>
                    </div>
                    <div class="ytc-dropdown" id="ytc-lang-dropdown">
                        <button type="button" class="ytc-dropdown-trigger" id="ytc-lang-trigger" aria-haspopup="listbox" aria-expanded="false" data-i18n-title="script_language">
                            <span id="ytc-lang-current-label">${(currentConfig.language || "auto") === "auto" ? t("quality_auto") : (getLanguageInfo(currentConfig.language) || {}).name || t("quality_auto")}</span>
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
                        <button class="ytc-mode-btn ${!currentConfig.chatOverlay || currentConfig.chatOverlay === "off" ? "active" : ""}" data-overlay="off" data-i18n="chat_off">Tắt</button>
                        <button class="ytc-mode-btn ${currentConfig.chatOverlay === "danmaku" ? "active" : ""}" data-overlay="danmaku" data-i18n="chat_danmaku">Ngang</button>
                        <button class="ytc-mode-btn ${currentConfig.chatOverlay === "streamer" ? "active" : ""}" data-overlay="streamer" data-i18n="chat_streamer">Nổi</button>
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
                        <input type="checkbox" id="ytc-chk-shorts" name="hideShorts" aria-label="Ẩn mục Shorts" ${currentConfig.hideShorts ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hidePlayables" data-i18n-title="hide_playables">
                    <div class="ytc-item-left">
                        ${GAMEPAD_SVG}
                        <span data-i18n="hide_playables">Ẩn mục Chơi game</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-playables">
                        <input type="checkbox" id="ytc-chk-playables" name="hidePlayables" aria-label="Ẩn mục Chơi game" ${currentConfig.hidePlayables ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideMembersOnly" data-i18n-title="hide_members">
                    <div class="ytc-item-left">
                        ${CROWN_SVG}
                        <span data-i18n="hide_members">Ẩn video Hội viên</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-members">
                        <input type="checkbox" id="ytc-chk-members" name="hideMembersOnly" aria-label="Ẩn video Hội viên" ${currentConfig.hideMembersOnly ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideCommunity" data-i18n-title="hide_community">
                    <div class="ytc-item-left">
                        ${POST_SVG}
                        <span data-i18n="hide_community">Ẩn bài đăng cộng đồng</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-community">
                        <input type="checkbox" id="ytc-chk-community" name="hideCommunity" aria-label="Ẩn bài đăng cộng đồng" ${currentConfig.hideCommunity ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="cleanSearch" data-i18n-title="clean_search">
                    <div class="ytc-item-left">
                        ${SEARCH_SVG}
                        <span data-i18n="clean_search">Lọc tìm kiếm sạch</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-search">
                        <input type="checkbox" id="ytc-chk-search" name="cleanSearch" aria-label="Lọc tìm kiếm sạch" ${currentConfig.cleanSearch ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideExploreTopics" data-i18n-title="hide_explore">
                    <div class="ytc-item-left">
                        ${COMPASS_SVG}
                        <span data-i18n="hide_explore">Ẩn Khám phá chủ đề</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-explore">
                        <input type="checkbox" id="ytc-chk-explore" name="hideExploreTopics" aria-label="Ẩn Khám phá chủ đề" ${currentConfig.hideExploreTopics ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideShopping" data-i18n-title="hide_shopping">
                    <div class="ytc-item-left">
                        ${SHOPPING_SVG}
                        <span data-i18n="hide_shopping">Ẩn sản phẩm gắn thẻ</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-shopping">
                        <input type="checkbox" id="ytc-chk-shopping" name="hideShopping" aria-label="Ẩn sản phẩm gắn thẻ" ${currentConfig.hideShopping ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideMixes" data-i18n-title="hide_mixes">
                    <div class="ytc-item-left">
                        ${PLAYLIST_SVG}
                        <span data-i18n="hide_mixes">Ẩn Danh sách phát & Mix</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-mixes">
                        <input type="checkbox" id="ytc-chk-mixes" name="hideMixes" aria-label="Ẩn Danh sách phát & Mix" ${currentConfig.hideMixes ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="sponsorBlock" data-i18n-title="sponsor_block">
                    <div class="ytc-item-left">
                        ${SPONSOR_SKIP_SVG}
                        <span data-i18n="sponsor_block">Bỏ qua tài trợ (SponsorBlock)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-sponsorblock">
                        <input type="checkbox" id="ytc-chk-sponsorblock" name="sponsorBlock" aria-label="Bỏ qua tài trợ (SponsorBlock)" ${currentConfig.sponsorBlock ? "checked" : ""}>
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
                        <input type="checkbox" id="ytc-chk-endscreen" name="hideEndscreen" aria-label="Ẩn thẻ kết thúc/chú thích" ${currentConfig.hideEndscreen ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideWatermark" data-i18n-title="hide_watermark">
                    <div class="ytc-item-left">
                        ${WATERMARK_SVG}
                        <span data-i18n="hide_watermark">Ẩn logo góc video</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-watermark">
                        <input type="checkbox" id="ytc-chk-watermark" name="hideWatermark" aria-label="Ẩn logo góc video" ${currentConfig.hideWatermark ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="autoDismissPromos" data-i18n-title="auto_dismiss">
                    <div class="ytc-item-left">
                        ${BELL_OFF_SVG}
                        <span data-i18n="auto_dismiss">Tự đóng banner & thông báo</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-promos">
                        <input type="checkbox" id="ytc-chk-promos" name="autoDismissPromos" aria-label="Tự đóng banner & thông báo" ${currentConfig.autoDismissPromos ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideNativeLiveChat" data-i18n-title="hide_native_chat">
                    <div class="ytc-item-left">
                        ${CHAT_OFF_SVG}
                        <span data-i18n="hide_native_chat">Tắt trò chuyện trực tiếp</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-hidenativechat">
                        <input type="checkbox" id="ytc-chk-hidenativechat" name="hideNativeLiveChat" aria-label="Tắt trò chuyện trực tiếp" ${currentConfig.hideNativeLiveChat ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="autoLiveSync" data-i18n-title="auto_live_sync">
                    <div class="ytc-item-left">
                        ${RADIO_SVG}
                        <span data-i18n="auto_live_sync">Tự động trực tiếp (Auto Live)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-autolive">
                        <input type="checkbox" id="ytc-chk-autolive" name="autoLiveSync" aria-label="Tự động trực tiếp (Auto Live)" ${currentConfig.autoLiveSync ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="unlockLiveDvr" data-i18n-title="unlock_live_dvr">
                    <div class="ytc-item-left">
                        ${REWIND_SVG}
                        <span data-i18n="unlock_live_dvr">Mở khóa tua Live Stream</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-livedvr">
                        <input type="checkbox" id="ytc-chk-livedvr" name="unlockLiveDvr" aria-label="Mở khóa tua Live Stream" ${currentConfig.unlockLiveDvr ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="hideChatEmojis" data-i18n-title="hide_chat_emojis">
                    <div class="ytc-item-left">
                        ${EMOJI_OFF_SVG}
                        <span data-i18n="hide_chat_emojis">Ẩn biểu tượng trong Live Chat</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-hidechatemojis">
                        <input type="checkbox" id="ytc-chk-hidechatemojis" name="hideChatEmojis" aria-label="Ẩn biểu tượng trong Live Chat" ${currentConfig.hideChatEmojis ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="disableChapters" data-i18n-title="disable_chapters">
                    <div class="ytc-item-left">
                        ${CHAPTERS_OFF_SVG}
                        <span data-i18n="disable_chapters">Tắt chia đoạn video</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-chapters">
                        <input type="checkbox" id="ytc-chk-chapters" name="disableChapters" aria-label="Tắt chia đoạn video" ${currentConfig.disableChapters ? "checked" : ""}>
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
                        <span class="ytc-quality-badge">${currentConfig.preferredQuality === "auto" ? "TỰ ĐỘNG" : currentConfig.preferredQuality === "max" ? "CAO NHẤT" : currentConfig.preferredQuality.toUpperCase()}</span>
                    </div>
                    <div class="ytc-mode-group ytc-quality-group">
                        <button class="ytc-quality-btn ${!currentConfig.preferredQuality || currentConfig.preferredQuality === "auto" ? "active" : ""}" data-quality="auto" data-i18n="quality_auto">Tự động</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === "max" ? "active" : ""}" data-quality="max" data-i18n="quality_max">Cao nhất</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === "1440p" ? "active" : ""}" data-quality="1440p">2K</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === "1080p" ? "active" : ""}" data-quality="1080p">1080p</button>
                        <button class="ytc-quality-btn ${currentConfig.preferredQuality === "720p" ? "active" : ""}" data-quality="720p">720p</button>
                    </div>
                </div>

                <div class="ytc-item" data-toggle="preventAutoPause" data-i18n-title="prevent_auto_pause">
                    <div class="ytc-item-left">
                        ${INFINITY_SVG}
                        <span data-i18n="prevent_auto_pause">Chặn tự dừng video</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-autopause">
                        <input type="checkbox" id="ytc-chk-autopause" name="preventAutoPause" aria-label="Chặn tự dừng video" ${currentConfig.preventAutoPause ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="chatMemoryGc" data-i18n-title="chat_memory_gc">
                    <div class="ytc-item-left">
                        ${BROOM_SVG}
                        <span data-i18n="chat_memory_gc">Dọn rác bộ nhớ Live Chat</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-chatgc">
                        <input type="checkbox" id="ytc-chk-chatgc" name="chatMemoryGc" aria-label="Dọn rác bộ nhớ Live Chat" ${currentConfig.chatMemoryGc ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="keyboardControls" data-i18n-title="keyboard_controls">
                    <div class="ytc-item-left">
                        ${KEYBOARD_SVG}
                        <span data-i18n="keyboard_controls">Phím tắt (A-S-D, Numpad)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-keys">
                        <input type="checkbox" id="ytc-chk-keys" name="keyboardControls" aria-label="Phím tắt điều khiển" ${currentConfig.keyboardControls ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="audioOnlyMode" data-i18n-title="audio_only">
                    <div class="ytc-item-left">
                        ${HEADPHONES_SVG}
                        <span data-i18n="audio_only">Chỉ phát âm thanh (Radio)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-audioonly">
                        <input type="checkbox" id="ytc-chk-audioonly" name="audioOnlyMode" aria-label="Chỉ phát âm thanh" ${currentConfig.audioOnlyMode ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="blockAv1" data-i18n-title="block_av1">
                    <div class="ytc-item-left">
                        ${CPU_SVG}
                        <span data-i18n="block_av1">Chặn AV1 / Ép Codec H.264</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-blockav1">
                        <input type="checkbox" id="ytc-chk-blockav1" name="blockAv1" aria-label="Chặn AV1 / Ép Codec H.264" ${currentConfig.blockAv1 ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>

                <div class="ytc-item" data-toggle="cpuTamer" data-i18n-title="cpu_tamer">
                    <div class="ytc-item-left">
                        ${SPEED_GAUGE_SVG}
                        <span data-i18n="cpu_tamer">Giảm tải Timer YouTube (CPU Tamer)</span>
                    </div>
                    <label class="ytc-switch" for="ytc-chk-cputamer">
                        <input type="checkbox" id="ytc-chk-cputamer" name="cpuTamer" aria-label="Giảm tải Timer YouTube (CPU Tamer)" ${currentConfig.cpuTamer ? "checked" : ""}>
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
                        <button class="ytc-sub-mode-btn ${(currentConfig.subtitleDisplayMode || "replace") === "replace" ? "active" : ""}" data-sub-mode="replace" data-i18n="sub_mode_replace">Đè bản gốc</button>
                        <button class="ytc-sub-mode-btn ${currentConfig.subtitleDisplayMode === "dual" ? "active" : ""}" data-sub-mode="dual" data-i18n="sub_mode_dual">Song ngữ</button>
                    </div>
                </div>

                <div class="ytc-item ytc-sub-file-row" id="ytc-row-sub-file">
                    <div class="ytc-sub-file-picker" id="ytc-sub-dropzone" role="button" tabindex="0" title="${t("sub_file_hint")}">
                        ${UPLOAD_FILE_SVG}
                        <span class="ytc-sub-file-name" id="ytc-sub-drop-title" data-i18n="sub_file_drop">${t("sub_file_drop")}</span>
                    </div>
                    <div class="ytc-mode-group ytc-sub-file-toggle" id="ytc-sub-file-toggle">
                        <button type="button" class="ytc-sub-file-toggle-btn is-on" id="ytc-sub-file-on" data-i18n="sub_file_on">${t("sub_file_on")}</button>
                        <button type="button" class="ytc-sub-file-toggle-btn is-off" id="ytc-sub-file-off" data-i18n="sub_btn_stop">${t("sub_btn_stop")}</button>
                    </div>
                    <input type="file" class="ytc-sub-file-input" id="ytc-sub-file-input" accept="${SUPPORTED_SUBTITLE_EXTENSIONS.join(",")}">
                </div>
            </div>

            <!-- TAB 5: THÔNG TIN & HỖ TRỢ -->
            <div class="ytc-tab-pane" id="ytc-pane-info">
                <!-- Trang web chính thức -->
                <div class="ytc-item ytc-item-link" id="ytc-btn-dev" title="https://youtube.huyvu2512.io.vn">
                    <div class="ytc-item-left">
                        ${createBrandLogoSvg("ytc-info")}
                        <div class="ytc-item-text-group">
                            <span class="ytc-item-main-text">YouTube Customizer</span>
                            <span class="ytc-item-sub-text">youtube.huyvu2512.io.vn</span>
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
                            <span class="ytc-ai-card-title" data-i18n="api_title">${t("api_title")}</span>
                        </div>
                    </div>
                    <button type="button" class="ytc-dropdown-trigger ytc-sub-dropdown-trigger" id="ytc-ai-provider-trigger" aria-haspopup="listbox" aria-expanded="false">
                        <span class="ytc-sub-dropdown-label" id="ytc-ai-provider-label">${(getAiProviders().find((p) => p.id === (currentConfig.aiProvider || "off")) || getAiProviders()[0]).label}</span>
                        <span class="ytc-dropdown-arrow">▼</span>
                    </button>
                    <div class="ytc-ai-key-row ${(currentConfig.aiProvider || "off") === "off" ? "ytc-hidden" : ""}" id="ytc-ai-key-row">
                        <div class="ytc-ai-input-wrap">
                            <input type="password" class="ytc-ai-input" id="ytc-ai-key-input" placeholder="API Key" autocomplete="off" spellcheck="false">
                            <button type="button" class="ytc-ai-eye-btn" id="ytc-ai-key-toggle">${t("api_show")}</button>
                            <button type="button" class="ytc-ai-test-btn" id="ytc-ai-test-btn">${t("api_test")}</button>
                        </div>
                    </div>
                    <div class="ytc-ai-custom-fields ${currentConfig.aiProvider === "custom" ? "" : "ytc-hidden"}" id="ytc-ai-custom-fields">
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
                        <input type="checkbox" id="ytc-chk-autoupdate" name="autoUpdate" aria-label="Tự động cập nhật" ${currentConfig.autoUpdate ? "checked" : ""}>
                        <span class="ytc-slider"></span>
                    </label>
                </div>
            </div>
        `);
      (document.body || document.documentElement).appendChild(panel);
      updatePanelLanguage(panel);
      panel.querySelectorAll(".ytc-tab-btn").forEach((tabBtn) => {
        tabBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllFloatingMenus();
          const tabKey = tabBtn.getAttribute("data-tab");
          panel.querySelectorAll(".ytc-tab-btn").forEach((b) => b.classList.remove("active"));
          panel.querySelectorAll(".ytc-tab-pane").forEach((p) => p.classList.remove("active"));
          tabBtn.classList.add("active");
          const targetPane = panel.querySelector(`#ytc-pane-${tabKey}`);
          if (targetPane) targetPane.classList.add("active");
          if (tabKey === "subtitles") {
            syncSubtitlesTabUI(panel);
          }
        });
      });
      const bindSubDropdown = (triggerId, menuId) => {
        const trigger = panel.querySelector(`#${triggerId}`);
        if (!trigger) return;
        trigger.addEventListener("click", (e) => {
          e.stopPropagation();
          if (trigger.disabled || trigger.classList.contains("ytc-dropdown-single")) return;
          syncSubtitlesTabUI(panel);
          const menu = ensureFloatingSubMenu(menuId);
          if (menu.children.length <= 1) return;
          closeAllFloatingMenus(menuId);
          const isOpen = menu.classList.toggle("open");
          trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
          if (isOpen) positionFloatingMenu(trigger, menu, false);
        });
      };
      bindSubDropdown("ytc-sub-source-trigger", "ytc-sub-source-menu");
      bindSubDropdown("ytc-sub-target-trigger", "ytc-sub-target-menu");
      const subTranslateBtn = panel.querySelector("#ytc-sub-translate-btn");
      const subStopBtn = panel.querySelector("#ytc-sub-stop-btn");
      if (subTranslateBtn) {
        subTranslateBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllFloatingMenus();
          const targetLang = currentConfig.subtitleTargetLang || "auto";
          trackFeatureEvent("action", "subtitle_translate_full", targetLang);
          startFullSubtitleTranslation({ sourceKey: selectedSubSourceKey, targetLang });
        });
      }
      if (subStopBtn) {
        subStopBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllFloatingMenus();
          trackFeatureEvent("action", "subtitle_translate_full", "off");
          stopSubtitleTranslation();
        });
      }
      panel.querySelectorAll(".ytc-sub-mode-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const mode = btn.getAttribute("data-sub-mode") || "replace";
          currentConfig.subtitleDisplayMode = mode;
          saveConfig(currentConfig);
          trackFeatureEvent("action", "subtitleDisplayMode", mode);
          panel.querySelectorAll(".ytc-sub-mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
          refreshSubtitleDisplay();
        });
      });
      const subFileRow = panel.querySelector("#ytc-row-sub-file");
      const subDropzone = panel.querySelector("#ytc-sub-dropzone");
      const subFileInput = panel.querySelector("#ytc-sub-file-input");
      const subFileOn = panel.querySelector("#ytc-sub-file-on");
      const subFileOff = panel.querySelector("#ytc-sub-file-off");
      const handleExternalSubtitleFile = async (file) => {
        if (!file) return;
        try {
          let rawText = "";
          if (typeof file.arrayBuffer === "function") {
            const buf = await file.arrayBuffer();
            rawText = decodeSubtitleBuffer(buf);
          } else if (typeof file.text === "function") {
            rawText = await file.text();
          }
          const res = loadExternalSubtitleFile(rawText, file.name);
          if (res.ok) {
            subFileDropError = "";
            if (subFileErrTimer) {
              clearTimeout(subFileErrTimer);
              subFileErrTimer = null;
            }
            selectedSubSourceKey = res.key;
            trackFeatureEvent("action", "subtitleUpload", "on");
            syncSubtitlesTabUI(panel);
          } else {
            subFileDropError = file.name;
            syncSubtitlesTabUI(panel);
            if (subFileErrTimer) clearTimeout(subFileErrTimer);
            subFileErrTimer = setTimeout(() => {
              subFileErrTimer = null;
              subFileDropError = "";
              syncSubtitlesTabUI(panel);
            }, 3e3);
          }
        } catch (e) {
          subFileDropError = file.name || "";
          syncSubtitlesTabUI(panel);
        }
      };
      if (subDropzone && subFileInput) {
        subDropzone.addEventListener("click", (e) => {
          e.stopPropagation();
          if (subFileRow?.classList.contains("ytc-disabled")) return;
          subFileInput.click();
        });
        subDropzone.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            if (!subFileRow?.classList.contains("ytc-disabled")) subFileInput.click();
          }
        });
        subFileInput.addEventListener("change", (e) => {
          const file = e.target?.files?.[0];
          if (file) handleExternalSubtitleFile(file);
          subFileInput.value = "";
        });
        subDropzone.addEventListener("dragenter", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!subFileRow?.classList.contains("ytc-disabled")) subDropzone.classList.add("is-dragover");
        });
        subDropzone.addEventListener("dragover", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!subFileRow?.classList.contains("ytc-disabled")) subDropzone.classList.add("is-dragover");
        });
        subDropzone.addEventListener("dragleave", (e) => {
          e.stopPropagation();
          if (!subDropzone.contains(e.relatedTarget)) {
            subDropzone.classList.remove("is-dragover");
          }
        });
        subDropzone.addEventListener("drop", (e) => {
          e.preventDefault();
          e.stopPropagation();
          subDropzone.classList.remove("is-dragover");
          if (subFileRow?.classList.contains("ytc-disabled")) return;
          const file = e.dataTransfer?.files?.[0];
          if (file) handleExternalSubtitleFile(file);
        });
      }
      if (subFileOn) {
        subFileOn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (replayExternalSubtitleFile()) {
            trackFeatureEvent("action", "subtitleUpload", "on");
            syncSubtitlesTabUI(panel);
          }
        });
      }
      if (subFileOff) {
        subFileOff.addEventListener("click", (e) => {
          e.stopPropagation();
          trackFeatureEvent("action", "subtitleUpload", "off");
          stopSubtitleTranslation();
          syncSubtitlesTabUI(panel);
        });
      }
      panel.addEventListener("scroll", () => closeAllFloatingMenus(), { passive: true });
      onSubtitleStatusChange(() => {
        syncSubtitlesTabUI(panel);
      });
      const aiProviderTrigger = panel.querySelector("#ytc-ai-provider-trigger");
      const aiProviderLabel = panel.querySelector("#ytc-ai-provider-label");
      const aiKeyRow = panel.querySelector("#ytc-ai-key-row");
      const aiKeyInput = panel.querySelector("#ytc-ai-key-input");
      const aiKeyToggle = panel.querySelector("#ytc-ai-key-toggle");
      const aiTestBtn = panel.querySelector("#ytc-ai-test-btn");
      const aiCustomFields = panel.querySelector("#ytc-ai-custom-fields");
      const aiBaseUrlInput = panel.querySelector("#ytc-ai-baseurl-input");
      const aiModelInput = panel.querySelector("#ytc-ai-model-input");
      if (aiKeyInput) aiKeyInput.value = currentConfig.aiApiKey || "";
      if (aiBaseUrlInput) aiBaseUrlInput.value = currentConfig.aiCustomBaseUrl || "";
      if (aiModelInput) aiModelInput.value = currentConfig.aiCustomModel || "";
      const stopYouTubeKeyHijack = (el) => {
        if (!el) return;
        el.addEventListener("keydown", (e) => e.stopPropagation());
        el.addEventListener("keyup", (e) => e.stopPropagation());
        el.addEventListener("keypress", (e) => e.stopPropagation());
        el.addEventListener("click", (e) => e.stopPropagation());
      };
      stopYouTubeKeyHijack(aiKeyInput);
      stopYouTubeKeyHijack(aiBaseUrlInput);
      stopYouTubeKeyHijack(aiModelInput);
      const syncAiCardUI = () => {
        const providers = getAiProviders();
        const prov = currentConfig.aiProvider || "off";
        const found = providers.find((p) => p.id === prov) || providers[0];
        if (aiProviderLabel) aiProviderLabel.textContent = found.label;
        if (aiKeyRow) aiKeyRow.classList.toggle("ytc-hidden", prov === "off");
        if (aiCustomFields) aiCustomFields.classList.toggle("ytc-hidden", prov !== "custom");
        if (aiKeyToggle && aiKeyInput) {
          aiKeyToggle.textContent = aiKeyInput.type === "password" ? t("api_show") : t("api_hide");
        }
        if (aiTestBtn && !aiTestBtn.classList.contains("is-ok") && !aiTestBtn.classList.contains("is-err")) {
          aiTestBtn.textContent = t("api_test");
        }
        const provMenu = ensureFloatingSubMenu("ytc-ai-provider-menu");
        provMenu.replaceChildren();
        for (const p of providers) {
          const item = document.createElement("div");
          item.className = `ytc-dropdown-item${p.id === prov ? " active" : ""}`;
          item.setAttribute("data-value", p.id);
          item.textContent = p.label;
          item.addEventListener("click", (e) => {
            e.stopPropagation();
            currentConfig.aiProvider = p.id;
            saveConfig(currentConfig);
            trackFeatureEvent("action", "aiProvider", p.id);
            closeAllFloatingMenus();
            if (aiTestBtn) aiTestBtn.classList.remove("is-ok", "is-err");
            syncAiCardUI();
            syncSubtitlesTabUI(panel);
          });
          provMenu.appendChild(item);
        }
      };
      panel._syncAiCardUI = syncAiCardUI;
      syncAiCardUI();
      if (aiProviderTrigger) {
        aiProviderTrigger.addEventListener("click", (e) => {
          e.stopPropagation();
          syncAiCardUI();
          const menu = ensureFloatingSubMenu("ytc-ai-provider-menu");
          closeAllFloatingMenus("ytc-ai-provider-menu");
          const isOpen = menu.classList.toggle("open");
          aiProviderTrigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
          if (isOpen) positionFloatingMenu(aiProviderTrigger, menu, false);
        });
      }
      if (aiKeyInput) {
        aiKeyInput.addEventListener("input", () => {
          currentConfig.aiApiKey = aiKeyInput.value.trim();
          saveConfig(currentConfig);
          if (aiTestBtn) {
            aiTestBtn.classList.remove("is-ok", "is-err");
            aiTestBtn.textContent = t("api_test");
          }
          syncSubtitlesTabUI(panel);
        });
      }
      if (aiBaseUrlInput) {
        aiBaseUrlInput.addEventListener("input", () => {
          currentConfig.aiCustomBaseUrl = aiBaseUrlInput.value.trim();
          saveConfig(currentConfig);
          syncSubtitlesTabUI(panel);
        });
      }
      if (aiModelInput) {
        aiModelInput.addEventListener("input", () => {
          currentConfig.aiCustomModel = aiModelInput.value.trim();
          saveConfig(currentConfig);
        });
      }
      if (aiKeyToggle && aiKeyInput) {
        aiKeyToggle.addEventListener("click", (e) => {
          e.stopPropagation();
          const isPwd = aiKeyInput.type === "password";
          aiKeyInput.type = isPwd ? "text" : "password";
          aiKeyToggle.textContent = isPwd ? t("api_hide") : t("api_show");
        });
      }
      if (aiTestBtn) {
        aiTestBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          aiTestBtn.disabled = true;
          aiTestBtn.classList.remove("is-ok", "is-err");
          aiTestBtn.textContent = "...";
          const res = await testAiConnection(currentConfig);
          aiTestBtn.disabled = false;
          if (res.ok) {
            aiTestBtn.classList.add("is-ok");
            aiTestBtn.textContent = t("api_valid");
            aiTestBtn.title = res.model || "";
          } else {
            aiTestBtn.classList.add("is-err");
            aiTestBtn.textContent = t("api_invalid");
            aiTestBtn.title = res.error || "";
          }
        });
      }
      panel.querySelectorAll(".ytc-col-btn").forEach((colBtn) => {
        colBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const cols = parseInt(colBtn.getAttribute("data-cols"), 10) || 4;
          currentConfig.columns = cols;
          saveConfig(currentConfig);
          trackFeatureEvent("action", "columns", String(cols));
          panel.querySelectorAll(".ytc-col-btn").forEach((b) => b.classList.remove("active"));
          colBtn.classList.add("active");
          applyConfigToRoot();
        });
      });
      let langMenu = document.getElementById("ytc-lang-menu");
      if (!langMenu) {
        langMenu = document.createElement("div");
        langMenu.id = "ytc-lang-menu";
        langMenu.setAttribute("role", "listbox");
        const selectedCode = currentConfig.language || "auto";
        for (const lang of SUPPORTED_LANGUAGES) {
          const item = document.createElement("div");
          const isSelected = selectedCode === lang.code;
          item.className = `ytc-dropdown-item${isSelected ? " active" : ""}`;
          item.setAttribute("data-code", lang.code);
          item.setAttribute("role", "option");
          item.setAttribute("aria-selected", isSelected ? "true" : "false");
          item.textContent = lang.code === "auto" ? t("quality_auto") : lang.name;
          langMenu.appendChild(item);
        }
        (document.body || document.documentElement).appendChild(langMenu);
      }
      const langTrigger = panel.querySelector("#ytc-lang-trigger");
      if (langTrigger && langMenu) {
        langTrigger.addEventListener("click", (e) => {
          e.stopPropagation();
          closeAllFloatingMenus("ytc-lang-menu");
          const isOpen = langMenu.classList.toggle("open");
          langTrigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
          if (isOpen) {
            positionFloatingMenu(langTrigger, langMenu, true);
          }
        });
        langMenu.querySelectorAll(".ytc-dropdown-item").forEach((item) => {
          item.addEventListener("click", (e) => {
            e.stopPropagation();
            const code = item.getAttribute("data-code") || "auto";
            currentConfig.language = code;
            saveConfig(currentConfig);
            trackFeatureEvent("action", "language", code);
            langMenu.querySelectorAll(".ytc-dropdown-item").forEach((it) => {
              it.classList.toggle("active", it.getAttribute("data-code") === code);
            });
            updatePanelLanguage(panel);
            langMenu.classList.remove("open");
            langTrigger.setAttribute("aria-expanded", "false");
          });
        });
        panel.addEventListener("scroll", () => {
          if (langMenu.classList.contains("open")) {
            langMenu.classList.remove("open");
            langTrigger.setAttribute("aria-expanded", "false");
          }
        }, { passive: true });
      }
      panel.querySelectorAll("#ytc-row-chatoverlay .ytc-mode-btn").forEach((modeBtn) => {
        modeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const mode = modeBtn.getAttribute("data-overlay") || "off";
          if (mode !== "off" && !hasLiveOrChatSupport()) {
            return;
          }
          currentConfig.chatOverlay = mode;
          saveConfig(currentConfig);
          trackFeatureEvent("action", "chatOverlay", mode);
          panel.querySelectorAll("#ytc-row-chatoverlay .ytc-mode-btn").forEach((b) => b.classList.remove("active"));
          modeBtn.classList.add("active");
          applyConfigToRoot();
          Promise.resolve().then(() => (init_chat(), chat_exports)).then((m) => {
            if (m && typeof m.updateChatOverlayVisibility === "function") {
              m.updateChatOverlayVisibility();
            }
          }).catch(() => {
          });
        });
      });
      panel.querySelectorAll(".ytc-quality-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const quality = btn.getAttribute("data-quality") || "auto";
          currentConfig.preferredQuality = quality;
          saveConfig(currentConfig);
          trackFeatureEvent("action", "preferredQuality", quality);
          panel.querySelectorAll(".ytc-quality-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const labelBadge = panel.querySelector(".ytc-quality-badge");
          if (labelBadge) {
            const labels = {
              auto: t("quality_auto").toUpperCase(),
              max: t("quality_max").toUpperCase(),
              "1440p": "2K",
              "1080p": "1080P",
              "720p": "720P"
            };
            labelBadge.textContent = labels[quality] || quality.toUpperCase();
          }
          Promise.resolve().then(() => (init_qualityManager(), qualityManager_exports)).then((m) => {
            if (m && typeof m.scheduleApplyQuality === "function") {
              m.scheduleApplyQuality({ force: true });
            }
          }).catch(() => {
          });
        });
      });
      panel.querySelectorAll(".ytc-item[data-toggle]").forEach((item) => {
        const key = item.getAttribute("data-toggle");
        const checkbox = item.querySelector('input[type="checkbox"]');
        if (!checkbox) return;
        checkbox.addEventListener("change", () => {
          currentConfig[key] = checkbox.checked;
          saveConfig(currentConfig);
          applyConfigToRoot();
          trackFeatureEvent(checkbox.checked ? "toggle_on" : "toggle_off", key, checkbox.checked ? "1" : "0");
          if (key === "hideNativeLiveChat") {
            Promise.resolve().then(() => (init_chat(), chat_exports)).then((m) => {
              if (checkbox.checked) {
                if (m && typeof m.resetChatCollapseState === "function") {
                  m.resetChatCollapseState();
                }
                if (m && typeof m.autoCollapseNativeChatIfOpen === "function") {
                  m.autoCollapseNativeChatIfOpen(true);
                }
                if (m && typeof m.setupAutoCloseObserver === "function") {
                  m.setupAutoCloseObserver();
                }
                nativeSetTimeout(() => m.autoCollapseNativeChatIfOpen?.(true), 100);
                nativeSetTimeout(() => m.autoCollapseNativeChatIfOpen?.(true), 300);
                nativeSetTimeout(() => m.autoCollapseNativeChatIfOpen?.(true), 700);
              } else {
                if (m && typeof m.setUserManuallyOpenedChat === "function") {
                  m.setUserManuallyOpenedChat(false);
                }
                if (m && typeof m.setNativeChatHiddenState === "function") {
                  m.setNativeChatHiddenState(false);
                }
                if (m && typeof m.syncNativeChatState === "function") {
                  m.syncNativeChatState();
                }
              }
              if (m && typeof m.syncPlayerFullscreenSize === "function") {
                m.syncPlayerFullscreenSize();
              }
              if (m && typeof m.updateChatOverlayVisibility === "function") {
                m.updateChatOverlayVisibility();
              }
            }).catch(() => {
            });
            window.dispatchEvent(new Event("resize"));
          }
          if (key === "ambientLighting") {
            Promise.resolve().then(() => (init_ambientLight(), ambientLight_exports)).then((m) => {
              if (m && typeof m.applyAmbientLightingState === "function") {
                m.applyAmbientLightingState();
              }
            }).catch(() => {
            });
          }
          if (key === "audioOnlyMode") {
            Promise.resolve().then(() => (init_ambientLight(), ambientLight_exports)).then((m) => {
              if (m && typeof m.applyAmbientLightingState === "function") {
                m.applyAmbientLightingState();
              }
            }).catch(() => {
            });
          }
          if (key === "chatMemoryGc" && checkbox.checked) {
            Promise.resolve().then(() => (init_chatMemoryGc(), chatMemoryGc_exports)).then((m) => {
              if (m && typeof m.performChatMemoryGc === "function") {
                m.performChatMemoryGc();
              }
            }).catch(() => {
            });
          }
          if (key === "hideMixes") {
            Promise.resolve().then(() => (init_mixFilter(), mixFilter_exports)).then((m) => {
              if (checkbox.checked) {
                if (typeof m.cleanMixUrl === "function") m.cleanMixUrl();
                if (typeof m.tagWatchMixPanel === "function") m.tagWatchMixPanel();
              }
            }).catch(() => {
            });
            Promise.resolve().then(() => (init_feedFilter(), feedFilter_exports)).then((m) => {
              if (m && typeof m.scheduleFeedScan === "function") {
                m.scheduleFeedScan(document);
              }
            }).catch(() => {
            });
          }
          if (key === "hideShopping" && checkbox.checked) {
            Promise.resolve().then(() => (init_shoppingFilter(), shoppingFilter_exports)).then((m) => {
              if (m && typeof m.dismissShoppingPanels === "function") {
                m.dismissShoppingPanels(document);
              }
            }).catch(() => {
            });
          }
          if (key === "unlockLiveDvr") {
            if (location.pathname.startsWith("/watch") || location.pathname.startsWith("/live")) {
              const player = document.querySelector("#movie_player:not(#inline-preview-player)");
              let isLiveStream = location.pathname.startsWith("/live");
              try {
                const vd = player?.getVideoData?.();
                if (vd && vd.isLive === true && !vd.isPostLiveDvr) isLiveStream = true;
                else if (player?.classList?.contains("ytp-live")) isLiveStream = true;
              } catch (e) {
              }
              if (isLiveStream) {
                nativeSetTimeout(() => {
                  location.reload();
                }, 250);
              }
            }
          }
          if (key === "autoUpdate" && checkbox.checked) {
            Promise.resolve().then(() => (init_notifier(), notifier_exports)).then((m) => {
              if (m && typeof m.checkAndAutoUpdate === "function") {
                m.checkAndAutoUpdate(true);
              }
            }).catch(() => {
            });
          }
        });
        item.addEventListener("click", (e) => {
          if (item.classList.contains("ytc-disabled") || checkbox.disabled) return;
          if (!e.target.closest(".ytc-switch")) {
            checkbox.checked = !checkbox.checked;
            checkbox.dispatchEvent(new Event("change"));
          }
        });
      });
      const ublockBtn = panel.querySelector("#ytc-btn-ublock");
      if (ublockBtn) {
        ublockBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          window.open("https://ublockorigin.com/", "_blank", "noopener,noreferrer");
        });
      }
      const updateBtn = panel.querySelector("#ytc-btn-update");
      const updateBtnText = panel.querySelector("#ytc-update-btn-text");
      if (updateBtn) {
        let isChecking = false;
        updateBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (isChecking) return;
          isChecking = true;
          updateBtn.disabled = true;
          updateBtn.classList.remove("ytc-btn-success", "ytc-btn-has-update");
          updateBtn.classList.add("ytc-btn-loading");
          if (updateBtnText) updateBtnText.textContent = t("btn_checking") || "Đang kiểm tra...";
          try {
            localStorage.removeItem("ytc_remote_ver_cache");
          } catch (e2) {
          }
          try {
            const pkg = await fetchRemotePackage();
            if (pkg && pkg.version) {
              if (isNewerVersion(pkg.version, APP_VERSION)) {
                const newVersionUrl = `https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=${pkg.version}`;
                const opened = openUpdatePage(newVersionUrl);
                updateBtn.classList.remove("ytc-btn-loading");
                updateBtn.disabled = false;
                isChecking = false;
                if (opened) {
                  updateBtn.classList.add("ytc-btn-has-update");
                  updateBtn.title = `${t("update_opened_btn")} v${pkg.version}`;
                  if (updateBtnText) updateBtnText.textContent = `${t("update_opened_btn")} v${pkg.version}`;
                  nativeSetTimeout(() => {
                    updateBtn.classList.remove("ytc-btn-has-update");
                    updateBtn.title = "";
                    if (updateBtnText) updateBtnText.textContent = t("btn_check");
                  }, 8e3);
                } else {
                  window.open("https://github.com/huyvu2512/youtube-customizer/releases", "_blank");
                  if (updateBtnText) updateBtnText.textContent = t("btn_check");
                }
                return;
              } else {
                updateBtn.classList.remove("ytc-btn-loading");
                updateBtn.classList.add("ytc-btn-success");
                if (updateBtnText) updateBtnText.textContent = t("btn_updated");
                nativeSetTimeout(() => {
                  updateBtn.classList.remove("ytc-btn-success");
                  if (updateBtnText) updateBtnText.textContent = t("btn_check");
                  updateBtn.disabled = false;
                  isChecking = false;
                }, 2500);
                return;
              }
            } else {
              window.open("https://github.com/huyvu2512/youtube-customizer/releases", "_blank");
            }
          } catch (err) {
            window.open("https://github.com/huyvu2512/youtube-customizer/releases", "_blank");
          }
          nativeSetTimeout(() => {
            updateBtn.classList.remove("ytc-btn-loading", "ytc-btn-has-update");
            if (updateBtnText) updateBtnText.textContent = t("btn_check");
            updateBtn.disabled = false;
            isChecking = false;
          }, 3e3);
        });
      }
      const devBtn = panel.querySelector("#ytc-btn-dev");
      if (devBtn) {
        devBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          window.open("https://youtube.huyvu2512.io.vn", "_blank", "noopener,noreferrer");
        });
      }
      const reportBtn = panel.querySelector("#ytc-btn-report");
      if (reportBtn) {
        reportBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          panel.classList.remove("open");
          stopPerfMonitoring();
          openReportModal();
        });
      }
      const donateBtn = panel.querySelector("#ytc-btn-donate");
      if (donateBtn) {
        donateBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          window.open("https://buymeacoffee.com/huyvu2512", "_blank", "noopener,noreferrer");
        });
      }
      panel.addEventListener("click", (e) => {
        e.stopPropagation();
      });
    }
    return panel;
  }
  function ensureSettingsElements() {
    const endContainer = document.querySelector("ytd-masthead #end, #masthead #end, #end.ytd-masthead");
    if (!endContainer) return;
    let btn = document.getElementById("ytc-settings-btn");
    const isBtnInPlace = btn && btn.parentElement === endContainer && btn === endContainer.firstElementChild;
    const isPanelExisting = !!document.getElementById("ytc-settings-panel");
    if (isBtnInPlace && isPanelExisting) {
      return;
    }
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "ytc-settings-btn";
      btn.title = "YouTube Customizer";
      setElementHTML(btn, createBrandLogoSvg("ytc-btn"));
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
        panel.style.top = rect.bottom + 8 + "px";
        panel.style.right = Math.max(12, window.innerWidth - rect.right - 10) + "px";
      };
      btn.addEventListener("mouseenter", updatePosition, { passive: true });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        syncPanelState(panel, { force: true });
        updatePosition();
        const isOpen = panel.classList.toggle("open");
        if (isOpen) {
          startPerfMonitoring();
        } else {
          stopPerfMonitoring();
        }
      });
    }
  }
  async function resolveSilentReportContact() {
    try {
      const identity = await resolveUserIdentity({ skipActiveFetch: false });
      if (identity && !identity.is_guest) {
        const name = String(identity.display_name || "").trim();
        const handle = String(identity.username || "").trim();
        if (name && handle) return `${name} (${handle})`;
        if (name) return name;
        if (handle) return handle;
      }
    } catch (e) {
    }
    return t("report_guest_contact");
  }
  function buildGitHubIssueFallbackUrl(title, description, contact) {
    const bodyLines = [
      description || "(No details provided)",
      "",
      "---",
      `- **Contact:** ${contact || "Anonymous"}`,
      `- **Version:** v${APP_VERSION}`
    ];
    const plat = detectBrowserPlatform();
    if (plat) bodyLines.push(`- **Browser:** ${plat}`);
    const params = new URLSearchParams({
      title: title || "User Feedback",
      body: bodyLines.join("\n")
    });
    return `https://github.com/huyvu2512/youtube-customizer/issues/new?${params.toString()}`;
  }
  function openReportModal() {
    let backdrop = document.getElementById("ytc-report-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "ytc-report-backdrop";
      backdrop.hidden = true;
      setElementHTML(backdrop, `
            <div id="ytc-report-modal" role="dialog" aria-modal="true" aria-labelledby="ytc-report-heading">
                <div class="ytc-report-head">
                    <span id="ytc-report-heading"></span>
                    <button type="button" class="ytc-report-x" id="ytc-report-x" aria-label="Close">×</button>
                </div>
                <div class="ytc-report-field">
                    <label for="ytc-report-title" id="ytc-lbl-report-title"></label>
                    <input type="text" id="ytc-report-title" maxlength="120" autocomplete="off">
                </div>
                <div class="ytc-report-field">
                    <label for="ytc-report-desc" id="ytc-lbl-report-desc"></label>
                    <textarea id="ytc-report-desc" rows="4" maxlength="4000"></textarea>
                </div>
                <div class="ytc-report-status" id="ytc-report-status"></div>
                <div class="ytc-report-actions">
                    <button type="button" class="ytc-report-btn ytc-report-btn-primary" id="ytc-report-send"></button>
                    <button type="button" class="ytc-report-btn ytc-report-btn-ghost" id="ytc-report-close"></button>
                </div>
            </div>
        `);
      document.body.appendChild(backdrop);
      const modal = backdrop.querySelector("#ytc-report-modal");
      const closeModal = () => {
        backdrop.hidden = true;
      };
      ["keydown", "keyup", "keypress"].forEach((evtName) => {
        modal.addEventListener(evtName, (ev) => {
          if (evtName === "keydown" && ev.key === "Escape") {
            ev.stopPropagation();
            closeModal();
            return;
          }
          ev.stopPropagation();
        });
      });
      backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) closeModal();
      });
      backdrop.querySelector("#ytc-report-x")?.addEventListener("click", closeModal);
      backdrop.querySelector("#ytc-report-close")?.addEventListener("click", closeModal);
      const sendBtn = backdrop.querySelector("#ytc-report-send");
      sendBtn?.addEventListener("click", async () => {
        const titleEl = backdrop.querySelector("#ytc-report-title");
        const descEl = backdrop.querySelector("#ytc-report-desc");
        const statusEl2 = backdrop.querySelector("#ytc-report-status");
        const title = String(titleEl?.value || "").trim();
        const description = String(descEl?.value || "").trim();
        if (!title && !description) {
          if (statusEl2) {
            statusEl2.className = "ytc-report-status is-visible is-error";
            statusEl2.textContent = t("report_err_empty");
          }
          return;
        }
        sendBtn.disabled = true;
        sendBtn.textContent = t("report_btn_sending");
        if (statusEl2) {
          statusEl2.className = "ytc-report-status";
          statusEl2.textContent = "";
        }
        const contact = await resolveSilentReportContact();
        try {
          const res = await fetch(WEB_REPORT_API, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              description,
              contact,
              appVersion: APP_VERSION,
              platform: detectBrowserPlatform() || "",
              pagePath: location.pathname || "/"
            })
          });
          const json = await res.json().catch(() => ({}));
          if (res.ok && json?.ok) {
            if (statusEl2) {
              statusEl2.className = "ytc-report-status is-visible is-ok";
              const issueSuffix = json.number ? ` (#${json.number})` : "";
              statusEl2.textContent = `${t("report_sent_ok")}${issueSuffix}`;
            }
            if (titleEl) titleEl.value = "";
            if (descEl) descEl.value = "";
            nativeSetTimeout(() => {
              if (!backdrop.hidden) closeModal();
            }, 1800);
          } else {
            throw new Error(json?.error || `HTTP ${res.status}`);
          }
        } catch (err) {
          if (statusEl2) {
            statusEl2.className = "ytc-report-status is-visible is-error";
            statusEl2.textContent = "";
            const msgSpan = document.createElement("span");
            msgSpan.textContent = t("report_err_fail");
            const fallbackLink = document.createElement("a");
            fallbackLink.className = "ytc-report-fallback-link";
            fallbackLink.href = buildGitHubIssueFallbackUrl(title, description, contact);
            fallbackLink.target = "_blank";
            fallbackLink.rel = "noopener noreferrer";
            fallbackLink.textContent = `${t("report_open_github")} ↗`;
            statusEl2.append(msgSpan, fallbackLink);
          }
        } finally {
          sendBtn.disabled = false;
          sendBtn.textContent = t("report_btn_send");
        }
      });
    }
    const setTxt = (id, txt) => {
      const el = backdrop.querySelector(id);
      if (el) el.textContent = txt;
    };
    const setPh = (id, ph) => {
      const el = backdrop.querySelector(id);
      if (el) el.placeholder = ph;
    };
    setTxt("#ytc-report-heading", t("report_modal_title"));
    setTxt("#ytc-lbl-report-title", t("report_field_title"));
    setPh("#ytc-report-title", t("report_field_title_ph"));
    setTxt("#ytc-lbl-report-desc", t("report_field_desc"));
    setPh("#ytc-report-desc", t("report_field_desc_ph"));
    setTxt("#ytc-report-send", t("report_btn_send"));
    setTxt("#ytc-report-close", t("report_btn_close"));
    const statusEl = backdrop.querySelector("#ytc-report-status");
    if (statusEl) {
      statusEl.className = "ytc-report-status";
      statusEl.textContent = "";
    }
    backdrop.hidden = false;
    backdrop.querySelector("#ytc-report-title")?.focus();
  }
  function setupSettingsObserver() {
    ensureSettingsElements();
    const throttledEnsure = rafThrottle(ensureSettingsElements);
    const attach = (masthead2) => {
      if (!masthead2) return;
      throttledEnsure();
      if (settingsMastheadTarget === masthead2 && settingsMastheadObserver) return;
      if (settingsMastheadObserver) settingsMastheadObserver.disconnect();
      settingsMastheadTarget = masthead2;
      settingsMastheadObserver = new MutationObserver(() => {
        const btn = document.getElementById("ytc-settings-btn");
        if (btn && btn.isConnected) return;
        throttledEnsure();
      });
      settingsMastheadObserver.observe(masthead2, { childList: true, subtree: true });
    };
    const masthead = document.querySelector("ytd-masthead");
    if (masthead) attach(masthead);
    else whenElement("ytd-masthead", attach);
    if (settingsRetryInterval !== null) {
      nativeClearInterval(settingsRetryInterval);
      settingsRetryInterval = null;
    }
    let retryCount = 0;
    settingsRetryInterval = nativeSetInterval(() => {
      retryCount++;
      ensureSettingsElements();
      if (retryCount >= 6 && document.getElementById("ytc-settings-btn") || retryCount >= 12) {
        nativeClearInterval(settingsRetryInterval);
        settingsRetryInterval = null;
      }
    }, 500);
  }
  var WEB_REPORT_API, selectedSubSourceKey, subFileDropError, subFileErrTimer, FLOATING_MENU_IDS, menuDismissBound, settingsMastheadObserver, settingsMastheadTarget, settingsRetryInterval;
  var init_panel = __esm({
    "src/ui/panel.js"() {
      init_config();
      init_utils();
      init_nativeTimers();
      init_constants();
      init_i18n();
      init_sync();
      init_notifier();
      init_perfMonitor();
      init_subtitleEngine();
      init_subtitleParser();
      init_aiClient();
      init_firebaseClient();
      WEB_REPORT_API = "https://youtube.huyvu2512.io.vn/api/report";
      selectedSubSourceKey = "";
      subFileDropError = "";
      subFileErrTimer = null;
      FLOATING_MENU_IDS = [
        "ytc-lang-menu",
        "ytc-sub-source-menu",
        "ytc-sub-target-menu",
        "ytc-ai-provider-menu"
      ];
      menuDismissBound = false;
      settingsMastheadObserver = null;
      settingsMastheadTarget = null;
      settingsRetryInterval = null;
    }
  });

  // src/ui/sync.js
  var sync_exports = {};
  __export(sync_exports, {
    syncPanelState: () => syncPanelState
  });
  function syncPanelState(targetPanel, options = {}) {
    const panel = targetPanel || document.getElementById("ytc-settings-panel");
    if (!panel) return;
    if (!options.force && !panel.classList.contains("open")) return;
    updatePanelLanguage(panel);
    const hasChat = hasLiveOrChatSupport();
    const chatRow = panel.querySelector("#ytc-row-chatoverlay");
    if (chatRow) {
      chatRow.classList.toggle("ytc-disabled", !hasChat);
      const allBtns = chatRow.querySelectorAll(".ytc-mode-btn");
      allBtns.forEach((btn) => {
        if (!hasChat) {
          btn.setAttribute("disabled", "disabled");
          btn.setAttribute("title", t("chat_tip_disabled"));
        } else {
          btn.removeAttribute("disabled");
          const overlayMode = btn.getAttribute("data-overlay");
          if (overlayMode === "off") {
            btn.setAttribute("title", t("chat_tip_off"));
          } else if (overlayMode === "danmaku") {
            btn.setAttribute("title", t("chat_tip_danmaku"));
          } else if (overlayMode === "streamer") {
            btn.setAttribute("title", t("chat_tip_streamer"));
          }
        }
      });
    }
    const currentMode = currentConfig.chatOverlay || "off";
    panel.querySelectorAll(".ytc-mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-overlay") === currentMode);
    });
    panel.querySelectorAll(".ytc-item[data-toggle]").forEach((item) => {
      const key = item.getAttribute("data-toggle");
      const checkbox = item.querySelector('input[type="checkbox"]');
      if (checkbox && key in currentConfig) {
        checkbox.checked = !!currentConfig[key];
      }
    });
    panel.querySelectorAll(".ytc-col-btn").forEach((colBtn) => {
      const cols = parseInt(colBtn.getAttribute("data-cols"), 10);
      colBtn.classList.toggle("active", cols === currentConfig.columns);
    });
    const currentQuality = currentConfig.preferredQuality || "auto";
    panel.querySelectorAll(".ytc-quality-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-quality") === currentQuality);
    });
    const qualityBadge = panel.querySelector(".ytc-quality-badge");
    if (qualityBadge) {
      if (currentQuality === "auto") qualityBadge.textContent = t("quality_auto").toUpperCase();
      else if (currentQuality === "max") qualityBadge.textContent = t("quality_max").toUpperCase();
      else qualityBadge.textContent = currentQuality.toUpperCase();
    }
    const currentLangCode = currentConfig.language || "auto";
    const langInfo = getLanguageInfo(currentLangCode);
    const labelEl = document.getElementById("ytc-lang-current-label");
    if (labelEl) labelEl.textContent = langInfo.name;
    const langMenu = document.getElementById("ytc-lang-menu");
    if (langMenu) {
      langMenu.querySelectorAll(".ytc-dropdown-item").forEach((item) => {
        const isMatch = item.getAttribute("data-code") === currentLangCode;
        item.classList.toggle("active", isMatch);
        item.setAttribute("aria-selected", isMatch ? "true" : "false");
      });
    }
    syncSubtitlesTabUI(panel);
  }
  var init_sync = __esm({
    "src/ui/sync.js"() {
      init_config();
      init_utils();
      init_i18n();
      init_panel();
    }
  });

  // src/chat/chatObserver.js
  function setUserManuallyOpenedChat(v) {
    userManuallyOpenedChat = v;
    try {
      window.userManuallyOpenedChat = v;
    } catch (e) {
    }
  }
  function setHasAutoCollapsedChatForCurrentVideo(v) {
    hasAutoCollapsedChatForCurrentVideo = v;
    try {
      window.hasAutoCollapsedChatForCurrentVideo = v;
    } catch (e) {
    }
  }
  function getReplayChatUiPolicy() {
    return { keepReplayFrameAlive: false, hideReplayNativeUi: false };
  }
  function isReplayChatOverlayActive() {
    return !!(currentConfig.chatOverlay && currentConfig.chatOverlay !== "off" && hasLiveChatReplaySupport());
  }
  function isReplayKeepAliveActive() {
    return false;
  }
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
  function isPlayerFullscreen2() {
    return !!(document.fullscreenElement || document.querySelector("#movie_player.ytp-fullscreen"));
  }
  function syncReplayNativeChatPresentation() {
    try {
      window.ytcKeepReplayFrameAlive = false;
    } catch (e) {
    }
    const root = document.documentElement;
    const body = document.body;
    root?.removeAttribute("data-ytc-replay-bg");
    body?.removeAttribute("data-ytc-replay-bg");
    root?.classList.remove("ytc-hide-replay-native-chat", "ytc-fs-nonchat-panel");
    body?.classList.remove("ytc-hide-replay-native-chat", "ytc-fs-nonchat-panel");
    lastReplayHiddenUiState = false;
  }
  function resetChatCollapseState() {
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
    preSeekDomNodes = /* @__PURE__ */ new WeakSet();
    replayMessagesDisplayedSinceSeek = 0;
    pendingReplayPlaybackRefresh = false;
    try {
      window.ytcKeepReplayFrameAlive = false;
    } catch (e) {
    }
    document.documentElement?.removeAttribute("data-ytc-replay-bg");
    document.body?.removeAttribute("data-ytc-replay-bg");
    document.documentElement?.classList.remove("ytc-hide-replay-native-chat");
    document.body?.classList.remove("ytc-hide-replay-native-chat");
    document.documentElement?.classList.remove("ytc-fs-nonchat-panel");
    document.body?.classList.remove("ytc-fs-nonchat-panel");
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
  function hookInnerTubeDataForChat(data) {
    if (!currentConfig.hideNativeLiveChat || userManuallyOpenedChat || isReplayKeepAliveActive()) return;
    try {
      const watchNext = data?.contents?.twoColumnWatchNextResults || data?.response?.contents?.twoColumnWatchNextResults || data?.contents?.singleColumnWatchNextResults || data?.response?.contents?.singleColumnWatchNextResults;
      const conversationBar = watchNext?.conversationBar;
      const liveChatRenderer = conversationBar?.liveChatRenderer || conversationBar?.conversationBarRenderer?.liveChatRenderer;
      if (liveChatRenderer) {
        liveChatRenderer.initialDisplayState = "LIVE_CHAT_DISPLAY_STATE_COLLAPSED";
        const toggleButtonRenderer = liveChatRenderer.showHideButton?.toggleButtonRenderer;
        if (toggleButtonRenderer) {
          toggleButtonRenderer.isToggled = false;
        }
      }
    } catch (e) {
    }
  }
  function findNativeChatCloseButton() {
    const topSelectors = [
      // ytd-live-chat-frame (khung chat chính khi đang mở)
      "ytd-live-chat-frame:not([collapsed]) #show-hide-button yt-button-shape button",
      "ytd-live-chat-frame:not([collapsed]) #show-hide-button button",
      "ytd-live-chat-frame:not([collapsed]) #show-hide-button ytd-button-renderer button",
      "ytd-live-chat-frame:not([collapsed]) #show-hide-button ytd-toggle-button-renderer button",
      "ytd-live-chat-frame:not([collapsed]) #show-hide-button",
      "ytd-live-chat-frame:not([collapsed]) #collapse-button button",
      "ytd-live-chat-frame:not([collapsed]) #collapse-button yt-button-shape button",
      "ytd-live-chat-frame:not([collapsed]) #close-button button",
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
      "yt-live-chat-header-renderer #close-button button",
      "yt-live-chat-header-renderer #close-button yt-icon-button",
      "yt-live-chat-header-renderer #close-button yt-button-shape button",
      "yt-live-chat-header-renderer #collapse-button button",
      'yt-live-chat-header-renderer [aria-label*="Ẩn" i]',
      'yt-live-chat-header-renderer [aria-label*="Hide" i]'
    ];
    for (const sel of topSelectors) {
      const btn = document.querySelector(sel);
      if (btn && btn.offsetParent !== null) {
        return btn;
      }
    }
    const nativeFrames = document.querySelectorAll(
      'iframe#chatframe:not(#ytc-bg-live-chat), ytd-live-chat-frame iframe:not(#ytc-bg-live-chat), ytd-engagement-panel-section-list-renderer[target-id*="chat" i] iframe:not(#ytc-bg-live-chat)'
    );
    const iframeSelectors = [
      "yt-live-chat-header-renderer #close-button button",
      "yt-live-chat-header-renderer #close-button yt-icon-button",
      "yt-live-chat-header-renderer #close-button yt-button-shape button",
      "yt-live-chat-header-renderer #collapse-button button",
      "yt-live-chat-header-renderer #collapse-button yt-icon-button",
      "#close-button yt-button-renderer button",
      "#close-button yt-icon-button",
      "#close-button button",
      "#collapse-button button",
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
      } catch (e) {
      }
    }
    return null;
  }
  function getNativeReplayFrameReady() {
    const chatFrame = document.querySelector("ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame");
    const isExpanded = !!(chatFrame && !chatFrame.hasAttribute("collapsed") && chatFrame.collapsed !== true);
    const frames = document.querySelectorAll("iframe#chatframe:not(#ytc-bg-live-chat), ytd-live-chat-frame iframe:not(#ytc-bg-live-chat)");
    for (const frame of frames) {
      try {
        const src = frame.src || frame.getAttribute("src") || frame.contentWindow?.location?.href || "";
        const doc = frame.contentDocument || frame.contentWindow?.document;
        if (doc?.querySelector("yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer")) {
          return true;
        }
        if (src.includes("/live_chat_replay") && (doc?.body?.childElementCount > 0 || isExpanded)) {
          return true;
        }
      } catch (e) {
      }
    }
    return false;
  }
  function openNativeChatForReplayOverlay(precomputedIsReplay) {
    const overlayActive = !!(currentConfig.chatOverlay && currentConfig.chatOverlay !== "off");
    if (!overlayActive) return false;
    const isReplay = typeof precomputedIsReplay === "boolean" ? precomputedIsReplay : hasLiveChatReplaySupport();
    if (!isReplay) return false;
    const videoId = getCurrentLiveVideoId();
    if (videoId && unavailableChatVideoIds.has(videoId)) return false;
    setNativeChatHiddenState(false);
    syncReplayNativeChatPresentation(true);
    if (chatAutoCloseObserver) {
      chatAutoCloseObserver.disconnect();
      chatAutoCloseObserver = null;
    }
    const chatFrame = document.querySelector("ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame");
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
    const isCollapsed = !!(chatFrame && (chatFrame.hasAttribute("collapsed") || chatFrame.collapsed === true));
    const isUsableExpandBtn = (btn) => !!(btn && !btn.disabled && !btn.hasAttribute?.("disabled") && btn.getAttribute?.("aria-disabled") !== "true" && !btn.closest?.("ytd-live-chat-frame[hidden]"));
    const isVisibleBtn = (btn) => !!(isUsableExpandBtn(btn) && btn.offsetParent !== null && (!btn.getClientRects || btn.getClientRects().length > 0));
    const teaserBtn = document.querySelector(
      "#teaser-carousel button:not([disabled]), #chat-container #teaser-carousel button:not([disabled]), ytd-live-chat-frame #teaser-carousel button:not([disabled])"
    );
    const ariaOpenBtn = chatFrame?.querySelector(
      '[aria-label*="Hiện" i], [aria-label*="Show" i], [aria-label*="Mở" i], [aria-label*="Open" i], [aria-label*="phát lại" i], [aria-label*="replay" i]'
    );
    const showHideBtn = chatFrame?.querySelector("#show-hide-button yt-button-shape button, #show-hide-button button") || document.querySelector("#chat-container #show-hide-button yt-button-shape button, #chat-container #show-hide-button button");
    const rawCandidates = [teaserBtn, ariaOpenBtn, showHideBtn].filter(Boolean);
    const expandTargets = [
      ...rawCandidates.filter(isVisibleBtn),
      ...rawCandidates.filter((btn) => isUsableExpandBtn(btn) && !isVisibleBtn(btn))
    ];
    let triggeredOpen = false;
    for (const btn of expandTargets) {
      try {
        btn.click();
        triggeredOpen = true;
        break;
      } catch (e) {
      }
    }
    if (!triggeredOpen && chatFrame && getPageLiveChatRenderer()) {
      try {
        if (typeof chatFrame.expand === "function") chatFrame.expand();
        chatFrame.collapsed = false;
        chatFrame.removeAttribute("collapsed");
        triggeredOpen = true;
      } catch (e) {
      }
    }
    if (!triggeredOpen && chatFrame && isCollapsed && getPageLiveChatRenderer()) {
      const playerChatButton = document.querySelector(".ytp-live-chat-button, .ytp-chat-button");
      if (playerChatButton && !playerChatButton.disabled && (!playerChatButton.getClientRects || playerChatButton.getClientRects().length)) {
        try {
          playerChatButton.click();
          triggeredOpen = true;
        } catch (e) {
        }
      }
    }
    replayNativeOpenRequestedVideoId = videoId;
    replayNativeOpenRequestedAt = Date.now();
    replayNativeOpenAttempts++;
    if (triggeredOpen) {
      [350, 1200, 2500].forEach((delay) => scheduleSessionTimeout(() => {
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
    if (typeof btn.getClientRects === "function" && btn.getClientRects().length === 0) return false;
    return true;
  }
  function isChatFrameBodyVisible(chatFrame) {
    if (!chatFrame) return false;
    const innerFrame = chatFrame.querySelector?.("iframe#chatframe");
    if (!innerFrame) return false;
    if (innerFrame.offsetParent !== null) return true;
    const rects = innerFrame.getClientRects?.().length || 0;
    const height = innerFrame.getBoundingClientRect?.().height || 0;
    return rects > 0 && height > 10;
  }
  function autoCollapseNativeChatIfOpen(force = false) {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return false;
    if (!currentConfig.hideNativeLiveChat || isReplayKeepAliveActive()) return false;
    if (!force && (hasAutoCollapsedChatForCurrentVideo || userManuallyOpenedChat)) return false;
    if (!force && (isPlayerFullscreen2() || isNonChatPanelOpenInFullscreen())) return false;
    let clickedRealClose = false;
    const visibleCloseBtn = findNativeChatCloseButton();
    if (visibleCloseBtn) {
      try {
        visibleCloseBtn.click();
        clickedRealClose = true;
      } catch (e) {
      }
    }
    const chatFrame = document.querySelector("ytd-live-chat-frame#chat, #chat.ytd-watch-flexy, #chat-container ytd-live-chat-frame");
    let frameCollapsedCleanly = false;
    if (chatFrame) {
      const wasAlreadyCollapsed = chatFrame.hasAttribute("collapsed") || chatFrame.collapsed === true;
      if (!wasAlreadyCollapsed) {
        const collapseBtn = chatFrame.querySelector(
          "#show-hide-button yt-button-shape button, #show-hide-button button, #show-hide-button ytd-button-renderer button, #show-hide-button ytd-toggle-button-renderer button, #collapse-button button, #collapse-button yt-button-shape button, #close-button button"
        );
        if (isVisibleNativeCloseTarget(collapseBtn)) {
          try {
            collapseBtn.click();
            clickedRealClose = true;
          } catch (e) {
          }
        }
        if (!isPlayerFullscreen2() && !chatFrame.closest?.("#panels-full-bleed-container")) {
          chatFrame.setAttribute("collapsed", "");
          chatFrame.collapsed = true;
          if (typeof chatFrame.collapse === "function") {
            try {
              chatFrame.collapse();
            } catch (e) {
            }
          }
        }
        if (chatFrame.data?.liveChatRenderer) {
          chatFrame.data.liveChatRenderer.initialDisplayState = "LIVE_CHAT_DISPLAY_STATE_COLLAPSED";
        }
      }
      const nowCollapsed = chatFrame.hasAttribute("collapsed") || chatFrame.collapsed === true;
      const hydrated = !!(chatFrame.data?.liveChatRenderer || getPageLiveChatRenderer());
      frameCollapsedCleanly = !!(nowCollapsed && !isChatFrameBodyVisible(chatFrame) && (wasAlreadyCollapsed && hydrated || clickedRealClose));
    }
    const engagementPanel = document.querySelector(
      'ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"], #panels-full-bleed-container ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility*="EXPANDED"]'
    );
    if (engagementPanel) {
      const panelCloseBtn = engagementPanel.querySelector(
        '#visibility-button button, #close-button button, [aria-label*="Đóng" i], [aria-label*="Close" i], [aria-label*="Ẩn" i], [aria-label*="Hide" i]'
      );
      if (isVisibleNativeCloseTarget(panelCloseBtn)) {
        try {
          panelCloseBtn.click();
          clickedRealClose = true;
        } catch (e) {
        }
      } else if (!isPlayerFullscreen2() && typeof engagementPanel.setPanelVisibility === "function") {
        try {
          engagementPanel.setPanelVisibility("ENGAGEMENT_PANEL_VISIBILITY_HIDDEN");
        } catch (e) {
        }
      }
    }
    if (!isPlayerFullscreen2()) {
      const nativeFrames = document.querySelectorAll(
        "iframe#chatframe:not(#ytc-bg-live-chat), ytd-live-chat-frame iframe:not(#ytc-bg-live-chat)"
      );
      nativeFrames.forEach((frame) => {
        try {
          frame.contentWindow?.postMessage({ type: "YTC_CLOSE_NATIVE_CHAT" }, "*");
        } catch (e) {
        }
      });
    }
    const nativeFrame = document.querySelector("iframe#chatframe:not(#ytc-bg-live-chat)");
    if (nativeFrame && !nativeFrame._ytcAutoCloseBound) {
      nativeFrame._ytcAutoCloseBound = true;
      nativeFrame.addEventListener("load", () => {
        if (!userManuallyOpenedChat && !hasAutoCollapsedChatForCurrentVideo && !isPlayerFullscreen2() && currentConfig.hideNativeLiveChat && !isReplayKeepAliveActive()) {
          scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 50);
          scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 250);
          scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 700);
        }
      });
    }
    if (clickedRealClose || frameCollapsedCleanly && !engagementPanel) {
      setHasAutoCollapsedChatForCurrentVideo(true);
      if (chatAutoCloseObserver) {
        chatAutoCloseObserver.disconnect();
        chatAutoCloseObserver = null;
      }
      return true;
    }
    return false;
  }
  function setupAutoCloseObserver() {
    if (isReplayKeepAliveActive()) {
      if (chatAutoCloseObserver) chatAutoCloseObserver.disconnect();
      chatAutoCloseObserver = null;
      return;
    }
    if (!currentConfig.hideNativeLiveChat) return;
    if (hasAutoCollapsedChatForCurrentVideo || userManuallyOpenedChat) return;
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    if (chatAutoCloseObserver) {
      chatAutoCloseObserver.disconnect();
      chatAutoCloseObserver = null;
    }
    if (chatAutoCloseTimeout) {
      nativeClearTimeout(chatAutoCloseTimeout);
      chatAutoCloseTimeout = null;
    }
    if (autoCollapseNativeChatIfOpen()) {
      return;
    }
    const retryDelays = [150, 500, 1200, 2500];
    retryDelays.forEach((delay) => {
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
    const targets = Array.from(document.querySelectorAll("#chat-container, #panels-full-bleed-container"));
    const observeList = targets.length > 0 ? targets : [document.querySelector("#panels, ytd-watch-flexy") || document.body || document.documentElement];
    for (const target of observeList) {
      chatAutoCloseObserver.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["visibility", "collapsed", "panels-open", "has-active-panel"]
      });
    }
    chatAutoCloseTimeout = nativeSetTimeout(() => {
      if (chatAutoCloseObserver) {
        chatAutoCloseObserver.disconnect();
        chatAutoCloseObserver = null;
      }
      chatAutoCloseTimeout = null;
    }, 15e3);
  }
  function isNonChatPanelOpenInFullscreen() {
    if (!isPlayerFullscreen2()) return false;
    const expandedPanels = document.querySelectorAll(
      '#panels-full-bleed-container ytd-engagement-panel-section-list-renderer[visibility*="EXPANDED"], ytd-watch-flexy[fullscreen] ytd-engagement-panel-section-list-renderer[visibility*="EXPANDED"]'
    );
    for (const panel of expandedPanels) {
      const targetId = (panel.getAttribute?.("target-id") || "").toLowerCase();
      if (!targetId.includes("chat")) {
        return true;
      }
    }
    return false;
  }
  function syncFullscreenNonChatPanelClass() {
    const nonChatOpen = isNonChatPanelOpenInFullscreen();
    document.documentElement?.classList.toggle("ytc-fs-nonchat-panel", nonChatOpen);
    document.body?.classList.toggle("ytc-fs-nonchat-panel", nonChatOpen);
    return nonChatOpen;
  }
  function isNativeChatOpenInFullscreen() {
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (player && player.classList.contains("ytp-chat-open")) {
      return true;
    }
    const expandedChatPanel = document.querySelector(
      '#panels-full-bleed-container ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility*="EXPANDED"], ytd-watch-flexy[fullscreen] ytd-engagement-panel-section-list-renderer[target-id*="chat" i][visibility*="EXPANDED"]'
    );
    if (expandedChatPanel) {
      return true;
    }
    const chatFrame = document.querySelector(
      "#panels-full-bleed-container ytd-live-chat-frame#chat, #panels-full-bleed-container #chat.ytd-watch-flexy, ytd-watch-flexy[fullscreen] #panels-full-bleed-container ytd-live-chat-frame"
    );
    if (chatFrame && !chatFrame.hasAttribute("collapsed") && !chatFrame.hidden) {
      return true;
    }
    return false;
  }
  function shouldHideNativeChatInFullscreen() {
    return false;
  }
  function syncNativeChatFullscreenState() {
    const isFs = isPlayerFullscreen2();
    syncReplayNativeChatPresentation();
    syncFullscreenNonChatPanelClass();
    if (!isFs) {
      setNativeChatHiddenState(false);
      return;
    }
    setNativeChatHiddenState(shouldHideNativeChatInFullscreen());
  }
  function observePlayerChatState() {
  }
  function observeFullscreenChatPanels() {
  }
  function scheduleNativeReplayChatHydrationNudge() {
    if (!hasLiveChatReplaySupport()) return;
    const nudgeOnce = (allowMenuReload) => {
      const video = document.querySelector("#movie_player:not(#inline-preview-player) video");
      const currentTime = video?.currentTime || 0;
      const nativeFrame = document.querySelector(
        "#panels-full-bleed-container iframe#chatframe:not(#ytc-bg-live-chat), iframe#chatframe:not(#ytc-bg-live-chat), ytd-live-chat-frame iframe:not(#ytc-bg-live-chat)"
      );
      if (!nativeFrame || !nativeFrame.contentWindow) return;
      try {
        const doc = nativeFrame.contentDocument || nativeFrame.contentWindow.document;
        if (doc?.querySelector("yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer")) {
          return;
        }
      } catch (e) {
      }
      if (currentTime > 0) {
        try {
          nativeFrame.contentWindow.postMessage({ "yt-player-video-progress": currentTime }, "*");
        } catch (e) {
        }
      }
      if (allowMenuReload) {
        try {
          nativeFrame.contentWindow.postMessage({
            type: "YTC_NUDGE_NATIVE_REPLAY_HYDRATE",
            currentTime
          }, "*");
        } catch (e) {
        }
      }
    };
    scheduleSessionTimeout(() => nudgeOnce(false), 600);
    scheduleSessionTimeout(() => nudgeOnce(true), 1300);
    scheduleSessionTimeout(() => nudgeOnce(true), 2400);
  }
  function setupChatToggleListeners() {
    if (chatToggleListenersBound) return;
    chatToggleListenersBound = true;
    document.addEventListener("click", (e) => {
      if (!e.isTrusted) return;
      if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
      if (isPlayerFullscreen2() && e.target?.closest?.(".ytp-fullscreen-quick-actions, .ytp-live-chat-button, .ytp-chat-button, #movie_player button")) {
        setHasAutoCollapsedChatForCurrentVideo(true);
        if (chatAutoCloseObserver) {
          chatAutoCloseObserver.disconnect();
          chatAutoCloseObserver = null;
        }
        const clickedQuickChat = !!e.target.closest(
          '.ytp-fullscreen-quick-actions, .ytp-live-chat-button, .ytp-chat-button, button[data-tooltip-target-id*="chat" i], button[aria-label*="chat" i], button[aria-label*="trò chuyện" i]'
        );
        if (clickedQuickChat) {
          setUserManuallyOpenedChat(true);
          scheduleNativeReplayChatHydrationNudge();
        }
      }
      const inChatArea = e.target.closest(
        '#chat, ytd-live-chat-frame, #chat-container, ytd-engagement-panel-section-list-renderer[target-id*="chat" i], #panels-full-bleed-container, .ytp-live-chat-button, .ytp-chat-button, .ytp-fullscreen-quick-actions, #show-hide-button, #collapse-button, #close-button, #teaser, #chat-teaser, #teaser-carousel'
      );
      if (!inChatArea) return;
      const isCloseBtn = !!e.target.closest(
        '#close-button, #visibility-button, #collapse-button, [aria-label*="Đóng" i], [aria-label*="Close" i], [aria-label*="Ẩn" i], [aria-label*="Hide" i], [aria-label*="Thu gọn" i]'
      );
      if (isCloseBtn) {
        setUserManuallyOpenedChat(false);
        setHasAutoCollapsedChatForCurrentVideo(true);
        setNativeChatHiddenState(false);
        return;
      }
      const isExplicitOpenBtn = !!e.target.closest(
        '#show-hide-button, #teaser, #chat-teaser, #teaser-carousel, [aria-label*="Hiện" i], [aria-label*="Show" i], [aria-label*="Mở" i], [aria-label*="Open" i]'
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
      const isFs = !!(document.fullscreenElement || document.querySelector("#movie_player.ytp-fullscreen"));
      if (isFs) {
        scheduleSessionTimeout(syncNativeChatFullscreenState, 120);
      }
    }, true);
  }
  function syncNativeChatState() {
    syncReplayNativeChatPresentation();
    syncFullscreenNonChatPanelClass();
    if (currentConfig.hideNativeLiveChat && !isReplayKeepAliveActive()) {
      autoCollapseNativeChatIfOpen();
    }
    if ((!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") && !currentConfig.hideNativeLiveChat) {
      setNativeChatHiddenState(false);
      return;
    }
    if (isPlayerFullscreen2()) {
      setNativeChatHiddenState(shouldHideNativeChatInFullscreen());
    } else {
      setNativeChatHiddenState(false);
    }
  }
  function onTheaterModeChanged(isTheater) {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    syncReplayNativeChatPresentation();
    const mode = currentConfig.chatOverlay || "off";
    if (mode === "off") return;
    ensureChatOverlayContainers();
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (player && streamerBox && mode === "streamer") {
      applyChatBoxPos(streamerBox, player);
    }
    if (mode === "danmaku") {
      preserveDanmakuAnimations();
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => preserveDanmakuAnimations());
      }
      startDanmakuScheduler();
    }
    scheduleSessionTimeout(() => {
      if ((currentConfig.chatOverlay || "off") === "off") return;
      ensureChatOverlayContainers();
      const p = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (p && streamerBox && currentConfig.chatOverlay === "streamer") applyChatBoxPos(streamerBox, p);
      if (currentConfig.chatOverlay === "danmaku") preserveDanmakuAnimations();
      findAndObserveItems();
    }, 80);
    scheduleSessionTimeout(() => {
      if ((currentConfig.chatOverlay || "off") === "off") return;
      ensureChatOverlayContainers();
      const p = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (p && streamerBox && currentConfig.chatOverlay === "streamer") applyChatBoxPos(streamerBox, p);
      if (currentConfig.chatOverlay === "danmaku") preserveDanmakuAnimations();
      findAndObserveItems();
    }, 450);
    ensureBackgroundLiveChat();
  }
  function setupTheaterModeObserver() {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    const attach = (watchFlexy2) => {
      if (!watchFlexy2) return;
      let lastTheater = watchFlexy2.hasAttribute("theater");
      if (theaterObserverTarget !== watchFlexy2) {
        if (theaterObserver) theaterObserver.disconnect();
        theaterObserverTarget = watchFlexy2;
        theaterObserver = new MutationObserver(() => {
          const isTheater = watchFlexy2.hasAttribute("theater");
          if (isTheater !== lastTheater) {
            lastTheater = isTheater;
            onTheaterModeChanged(isTheater);
          }
        });
        theaterObserver.observe(watchFlexy2, { attributes: true, attributeFilter: ["theater"] });
      }
      if (!theaterKeyListenerBound) {
        theaterKeyListenerBound = true;
        document.addEventListener("keydown", (e) => {
          if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return;
          const tag = e.target?.tagName;
          if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return;
          if (e.key === "t" || e.key === "T" || e.code === "KeyT") {
            nativeSetTimeout(() => {
              const activeFlexy = document.querySelector("ytd-watch-flexy");
              if (!activeFlexy) return;
              const cur = activeFlexy.hasAttribute("theater");
              if (cur !== lastTheater) {
                lastTheater = cur;
                onTheaterModeChanged(cur);
              }
            }, 80);
          }
        }, true);
      }
    };
    const watchFlexy = document.querySelector("ytd-watch-flexy");
    if (watchFlexy) {
      attach(watchFlexy);
    } else {
      whenElement("ytd-watch-flexy", attach);
    }
  }
  function getAllChatElements(scope) {
    const root = scope || document;
    return root.querySelectorAll(
      "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer"
    );
  }
  function queryAllLiveChatMessages() {
    const msgs = [];
    const mainEls = getAllChatElements(document);
    if (mainEls && mainEls.length) {
      mainEls.forEach((el) => msgs.push(el));
    }
    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"]');
    frames.forEach((frame) => {
      try {
        const doc = frame.contentDocument || frame.contentWindow?.document;
        if (doc) {
          const iframeEls = getAllChatElements(doc);
          if (iframeEls && iframeEls.length) {
            iframeEls.forEach((el) => msgs.push(el));
          }
        }
      } catch (e) {
      }
    });
    return msgs;
  }
  function requestExistingMessages(options = {}) {
    const {
      ignoreNodes = null,
      allowPaused = false,
      skipRetries = false
    } = options || {};
    function doFetch() {
      const rawExisting = queryAllLiveChatMessages();
      const allExisting = ignoreNodes ? rawExisting.filter((node) => !ignoreNodes.has(node)) : rawExisting;
      if (allExisting && allExisting.length > 0) {
        const player = document.querySelector("#movie_player:not(#inline-preview-player)");
        const video = player?.querySelector?.("video");
        if (currentConfig.chatOverlay === "streamer") {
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
        } else if (currentConfig.chatOverlay === "danmaku") {
          if (video && video.paused) return false;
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
      frames.forEach((frame) => {
        if (frame.contentWindow) {
          try {
            frame.contentWindow.postMessage({ type: "YTC_REQUEST_EXISTING_MSGS" }, "*");
          } catch (e) {
          }
        }
      });
    }
    return found;
  }
  function handleReplaySeekStart() {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return false;
    if (!hasLiveChatReplaySupport()) return false;
    if (isReplayChatFetcherActive()) {
      resetVisualOverlayForSeek();
      return true;
    }
    clearSeekRefreshTimers();
    const snapshot = /* @__PURE__ */ new WeakSet();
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
    if (currentConfig.chatOverlay === "streamer") {
      const msgs = streamerBox?.querySelector?.(".ytc-box-messages") || document.querySelector("#ytc-streamer-box .ytc-box-messages");
      if (msgs) {
        const loading = document.createElement("div");
        loading.className = "ytc-box-item ytc-box-loading";
        loading.style.cssText = "padding:8px;text-align:center;color:#fff;font-size:12px;font-style:italic;";
        loading.textContent = t("chat_connecting");
        msgs.replaceChildren(loading);
      }
    }
    return true;
  }
  function handleReplaySeekComplete() {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return false;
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
      if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return;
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
      return doc?.querySelector("yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #chat #items, #items") || null;
    } catch (e) {
      return null;
    }
  }
  function getCurrentLiveVideoId() {
    const loc = (typeof location !== "undefined" ? location : null) || window?.location;
    const params = new URLSearchParams(loc?.search || "");
    const v = params.get("v");
    if (v) return v;
    const liveMatch = (loc?.pathname || "").match(/\/live\/([a-zA-Z0-9_-]+)/);
    if (liveMatch) return liveMatch[1];
    const player = document.querySelector("#movie_player");
    if (player && typeof player.getVideoData === "function") {
      const data = player.getVideoData();
      if (data && data.video_id) return data.video_id;
    }
    return null;
  }
  function ensureBackgroundLiveChat() {
    if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") {
      clearBackgroundChatState();
      stopReplayChatFetcher();
      return;
    }
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) {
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
      if (retryAction === "keep") {
        bgChatIframeReady = true;
        return;
      }
      if (retryAction !== "retry") return;
      bgChatIframe.remove();
      bgChatIframe = null;
    }
    if (bgChatIframe && !document.body.contains(bgChatIframe)) {
      bgChatIframe = null;
      bgChatIframeReady = false;
    }
    if (bgChatIframeAttempts >= MAX_BACKGROUND_CHAT_ATTEMPTS) return;
    const attempt = bgChatIframeAttempts;
    bgChatIframe = document.createElement("iframe");
    bgChatIframe.id = "ytc-bg-live-chat";
    const nativeFrame = document.querySelector(
      'iframe#chatframe:not(#ytc-bg-live-chat), ytd-live-chat-frame iframe:not(#ytc-bg-live-chat), iframe[src*="/live_chat"]:not(#ytc-bg-live-chat)'
    );
    let targetSrc = `https://www.youtube.com/live_chat?v=${videoId}&embed_domain=${encodeURIComponent(location.hostname)}`;
    if (attempt === 0 && nativeFrame && nativeFrame.src && nativeFrame.src.includes("live_chat")) {
      targetSrc = nativeFrame.src;
    } else if (attempt > 1) {
      targetSrc += "&is_popout=1";
    }
    targetSrc += `${targetSrc.includes("?") ? "&" : "?"}ytc_bg=1`;
    bgChatIframe.src = targetSrc;
    bgChatIframe.style.cssText = "position:fixed !important;bottom:0 !important;right:0 !important;width:360px !important;height:400px !important;opacity:0.001 !important;pointer-events:none !important;z-index:-9999 !important;border:none !important;";
    bgChatIframe.addEventListener("load", () => {
      scheduleSessionTimeout(findAndObserveItems, 200);
      scheduleSessionTimeout(findAndObserveItems, 800);
    });
    bgChatIframeStartedAt = Date.now();
    bgChatIframeAttempts++;
    bgChatIframeReady = false;
    document.body.appendChild(bgChatIframe);
  }
  function stopAllLiveChatIfDisabled() {
    const isOverlayOn = currentConfig.chatOverlay && currentConfig.chatOverlay !== "off";
    if (!isOverlayOn) {
      clearBackgroundChatState();
      stopReplayChatFetcher();
    }
  }
  function restoreNativeLiveChatIfSaved() {
  }
  function syncChatKeepAliveInterval() {
    const mode = currentConfig.chatOverlay || "off";
    if (mode === "off") {
      if (chatKeepAliveTimer !== null) {
        nativeClearInterval(chatKeepAliveTimer);
        chatKeepAliveTimer = null;
      }
      return;
    }
    if (chatKeepAliveTimer === null) {
      chatKeepAliveTimer = nativeSetInterval(() => {
        if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") {
          syncChatKeepAliveInterval();
          return;
        }
        if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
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
  function updateChatOverlayVisibility() {
    const mode = currentConfig.chatOverlay || "off";
    const modeChanged = mode !== lastAppliedChatOverlayMode;
    lastAppliedChatOverlayMode = mode;
    syncChatKeepAliveInterval();
    if (mode === "off") {
      replayNativeOpenRequestedVideoId = null;
      replayNativeOpenRequestedAt = 0;
      replayNativeOpenAttempts = 0;
      replayNativeClosedByUser = false;
      activeObservedChatItems = null;
    }
    syncReplayNativeChatPresentation();
    if (mode !== "streamer") {
      disconnectChatBoxObservers();
    }
    if (mode === "off") {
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
    const danmaku = document.getElementById("ytc-danmaku-container") || danmakuContainer;
    const streamer = document.getElementById("ytc-streamer-box") || streamerBox;
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    const showDanmaku = mode === "danmaku";
    const showStreamer = mode === "streamer";
    if (!showDanmaku) {
      stopDanmakuScheduler();
      danmakuQueue.length = 0;
      laneNextAvailableTime.fill(0);
    }
    if (danmaku) {
      danmaku.style.display = showDanmaku ? "block" : "none";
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
      streamer.style.display = showStreamer ? "flex" : "none";
      if (modeChanged) {
        const msgs = streamer.querySelector(".ytc-box-messages");
        if (msgs) {
          msgs.replaceChildren();
          if (showStreamer) {
            const loading = document.createElement("div");
            loading.className = "ytc-box-item ytc-box-loading";
            loading.style.cssText = "padding:8px;text-align:center;color:#fff;font-size:12px;font-style:italic;";
            loading.textContent = t("chat_connecting");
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
    if (mode !== "off") {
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
  function initIframeChatSender() {
    let iframeConfig = currentConfig;
    function injectIframeEmojiStyle() {
      let style = document.getElementById("ytc-iframe-emoji-style");
      if (!style) {
        style = document.createElement("style");
        style.id = "ytc-iframe-emoji-style";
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
        node.classList.remove("ytc-emoji-only-msg");
        return;
      }
      if (node.tagName && node.tagName.toLowerCase().includes("sticker")) {
        node.classList.add("ytc-emoji-only-msg");
        return;
      }
      const msgEl = node.querySelector("#message");
      if (msgEl) {
        const clone = msgEl.cloneNode(true);
        const images = clone.querySelectorAll("img");
        images.forEach((img) => img.remove());
        let textOnly = (clone.textContent || "").replace(UNICODE_EMOJI_REGEX3, "").trim();
        if (textOnly.length === 0) {
          node.classList.add("ytc-emoji-only-msg");
        } else {
          node.classList.remove("ytc-emoji-only-msg");
        }
      }
    }
    function filterAllIframeMessages(hideEmojis) {
      const all = getAllChatElements(document);
      all.forEach((el) => filterSingleMessageNode(el, hideEmojis));
    }
    function updateIframeEmojiState(cfg) {
      iframeConfig = cfg || iframeConfig;
      const hide = !!iframeConfig.hideChatEmojis;
      document.documentElement.classList.toggle("ytc-hide-chat-emojis", hide);
      if (document.body) {
        document.body.classList.toggle("ytc-hide-chat-emojis", hide);
      }
      filterAllIframeMessages(hide);
    }
    injectIframeEmojiStyle();
    updateIframeEmojiState(currentConfig);
    function handleNode(node) {
      if (!node || node.nodeType !== 1) return;
      filterSingleMessageNode(node, !!iframeConfig.hideChatEmojis);
      const selector = "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer";
      if (node.matches && node.matches(selector)) {
        const data = extractMessageData(node);
        if (data) {
          try {
            window.top.postMessage({ type: "YTC_LIVE_CHAT_MSG", payload: data }, "*");
          } catch (e) {
          }
        }
        return;
      }
      if (node.querySelectorAll) {
        const targets = node.querySelectorAll(selector);
        targets.forEach((t2) => {
          filterSingleMessageNode(t2, !!iframeConfig.hideChatEmojis);
          const data = extractMessageData(t2);
          if (data) {
            try {
              window.top.postMessage({ type: "YTC_LIVE_CHAT_MSG", payload: data }, "*");
            } catch (e) {
            }
          }
        });
      }
    }
    function sendExisting(items) {
      const existing = getAllChatElements(items);
      if (existing && existing.length) {
        existing.forEach((node) => filterSingleMessageNode(node, !!iframeConfig.hideChatEmojis));
        const recent = Array.from(existing).slice(-4);
        recent.forEach((node) => {
          const data = extractMessageData(node);
          if (data) {
            data.isBacklog = true;
            try {
              window.top.postMessage({ type: "YTC_LIVE_CHAT_MSG", payload: data, isBacklog: true }, "*");
            } catch (e) {
            }
          }
        });
      }
    }
    const isBgFrame = window.frameElement && window.frameElement.id === "ytc-bg-live-chat" || location.href.includes("ytc_bg=1");
    let bgScrollTimer = null;
    function startBgAutoScroll() {
      if (!isBgFrame || bgScrollTimer !== null) return;
      bgScrollTimer = nativeSetInterval(() => {
        try {
          if (isUserInteractingWithChatMenu(document)) return;
          const showMoreBtn = document.querySelector("#show-more:not([hidden]) button, #show-more button");
          if (showMoreBtn && showMoreBtn.offsetParent !== null) {
            const rect = showMoreBtn.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              showMoreBtn.click();
            }
          }
          const scroller = document.querySelector("#item-scroller, yt-live-chat-item-list-renderer #item-scroller");
          if (scroller) {
            const distFromBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
            if (distFromBottom > 50) {
              scroller.scrollTop = scroller.scrollHeight;
            }
          }
        } catch (e) {
        }
      }, 2e3);
    }
    function attach(items) {
      if (!items || items._ytcBoundIframe) return;
      items._ytcBoundIframe = true;
      startBgAutoScroll();
      sendExisting(items);
      const obs = new MutationObserver((mutations) => {
        const selector = "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer";
        const newNodes = [];
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (!node || node.nodeType !== 1) continue;
            if (node.matches && node.matches(selector)) {
              filterSingleMessageNode(node, !!iframeConfig.hideChatEmojis);
              newNodes.push(node);
            } else if (node.querySelectorAll) {
              const targets = node.querySelectorAll(selector);
              targets.forEach((t2) => {
                filterSingleMessageNode(t2, !!iframeConfig.hideChatEmojis);
                newNodes.push(t2);
              });
            }
          }
        }
        if (newNodes.length === 0) return;
        const nodesToProcess = newNodes.length > 5 ? newNodes.slice(-4) : newNodes;
        nodesToProcess.forEach((node) => {
          const data = extractMessageData(node);
          if (data) {
            try {
              window.top.postMessage({ type: "YTC_LIVE_CHAT_MSG", payload: data }, "*");
            } catch (e) {
            }
          }
        });
      });
      obs.observe(items, { childList: true });
    }
    function tryFindItems() {
      const items = document.querySelector("yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #chat #items, #items");
      if (items) {
        attach(items);
        try {
          window.top.postMessage({ type: "YTC_LIVE_CHAT_READY" }, "*");
        } catch (e) {
        }
        return "ready";
      }
      if (document.querySelector("yt-live-chat-unavailable-message-renderer")) {
        try {
          window.top.postMessage({ type: "YTC_LIVE_CHAT_UNAVAILABLE" }, "*");
        } catch (e) {
        }
        return "unavailable";
      }
      return "pending";
    }
    if (tryFindItems() === "pending") {
      let pollTimer = null;
      const obs = new MutationObserver(() => {
        const state = tryFindItems();
        if (state !== "pending") {
          obs.disconnect();
          if (pollTimer !== null) nativeClearInterval(pollTimer);
        }
      });
      obs.observe(document.documentElement || document.body, { childList: true, subtree: true });
      nativeSetTimeout(() => obs.disconnect(), 2e4);
      pollTimer = nativeSetInterval(() => {
        const state = tryFindItems();
        if (state !== "pending") {
          nativeClearInterval(pollTimer);
          obs.disconnect();
        }
      }, 500);
      nativeSetTimeout(() => nativeClearInterval(pollTimer), 2e4);
    }
    let didClickIframeClose = false;
    let iframeCloseObs = null;
    function tryClickIframeClose() {
      if (isBgFrame || didClickIframeClose || !iframeConfig.hideNativeLiveChat) return false;
      if (isReplayKeepAliveActive()) return true;
      try {
        if (window.top?.userManuallyOpenedChat || window.top?.hasAutoCollapsedChatForCurrentVideo) return true;
        if (window.top?.document?.fullscreenElement || window.top?.document?.querySelector?.("#movie_player.ytp-fullscreen")) return true;
      } catch (e) {
      }
      const closeBtn = document.querySelector(
        'yt-live-chat-header-renderer #close-button button, yt-live-chat-header-renderer #close-button yt-icon-button, yt-live-chat-header-renderer #close-button yt-button-shape button, yt-live-chat-header-renderer #collapse-button button, yt-live-chat-header-renderer #collapse-button yt-icon-button, #close-button yt-button-renderer button, #close-button yt-icon-button, #close-button button, #collapse-button button, yt-button-shape button[aria-label*="Ẩn" i], yt-button-shape button[aria-label*="Thu gọn" i], yt-button-shape button[aria-label*="Hide" i], yt-button-shape button[aria-label*="Collapse" i], yt-button-shape button[aria-label*="Close" i], yt-button-shape button[aria-label*="Đóng" i], button[aria-label*="Ẩn" i], button[aria-label*="Thu gọn" i], button[aria-label*="Hide" i], button[aria-label*="Collapse" i], button[aria-label*="Close" i], button[aria-label*="Đóng" i]'
      );
      if (closeBtn && closeBtn.offsetParent !== null) {
        didClickIframeClose = true;
        closeBtn.click();
        try {
          if (window.top) window.top.hasAutoCollapsedChatForCurrentVideo = true;
          window.top?.postMessage({ type: "YTC_NATIVE_CHAT_CLOSED_SUCCESS" }, "*");
        } catch (e) {
        }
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
        }, 15e3);
      }
    }
    window.addEventListener("message", (e) => {
      if (e.data && e.data.type === "YTC_CONFIG_UPDATED" && e.data.config) {
        const prevHide = !!iframeConfig.hideNativeLiveChat;
        updateIframeEmojiState(e.data.config);
        if (!prevHide && iframeConfig.hideNativeLiveChat) {
          didClickIframeClose = false;
          ensureIframeAutoCloseObserver();
        }
      }
      if (e.data && e.data.type === "YTC_REQUEST_EXISTING_MSGS") {
        const items = document.querySelector("yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #chat #items, #items") || document;
        if (items) sendExisting(items);
      }
      if (e.data && e.data.type === "YTC_NUDGE_NATIVE_REPLAY_HYDRATE") {
        if (isBgFrame) return;
        const hasAnyMsg = !!document.querySelector(
          "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer"
        );
        if (hasAnyMsg) return;
        const activeItem = document.querySelector(
          '#view-selector a[aria-selected="true"], yt-dropdown-menu a[aria-selected="true"], tp-yt-paper-listbox a[aria-selected="true"], #view-selector tp-yt-paper-item[aria-selected="true"], #view-selector tp-yt-paper-listbox a'
        );
        if (activeItem) {
          try {
            activeItem.click();
          } catch (err) {
          }
        }
      }
      if (e.data && e.data.type === "YTC_CLOSE_NATIVE_CHAT") {
        if (isReplayKeepAliveActive()) return;
        try {
          if (window.top?.userManuallyOpenedChat || window.top?.hasAutoCollapsedChatForCurrentVideo) return;
          if (window.top?.document?.fullscreenElement || window.top?.document?.querySelector?.("#movie_player.ytp-fullscreen")) return;
        } catch (err) {
        }
        const btn = document.querySelector(
          'yt-live-chat-header-renderer #close-button button, yt-live-chat-header-renderer #close-button yt-icon-button, yt-live-chat-header-renderer #close-button yt-button-shape button, yt-live-chat-header-renderer #collapse-button button, yt-live-chat-header-renderer #collapse-button yt-icon-button, #close-button yt-button-renderer button, #close-button yt-icon-button, #close-button button, #collapse-button button, yt-button-shape button[aria-label*="Ẩn" i], yt-button-shape button[aria-label*="Thu gọn" i], yt-button-shape button[aria-label*="Hide" i], yt-button-shape button[aria-label*="Collapse" i], yt-button-shape button[aria-label*="Close" i], yt-button-shape button[aria-label*="Đóng" i], button[aria-label*="Ẩn" i], button[aria-label*="Thu gọn" i], button[aria-label*="Hide" i], button[aria-label*="Collapse" i], button[aria-label*="Close" i], button[aria-label*="Đóng" i]'
        );
        if (btn && btn.offsetParent !== null) {
          didClickIframeClose = true;
          btn.click();
          try {
            window.top?.postMessage({ type: "YTC_NATIVE_CHAT_CLOSED_SUCCESS" }, "*");
          } catch (err) {
          }
        }
      }
    });
    ensureIframeAutoCloseObserver();
    document.addEventListener("click", (e) => {
      if (!e.isTrusted) return;
      const isClose = !!e.target.closest(
        '#close-button, #collapse-button, [aria-label*="Ẩn" i], [aria-label*="Thu gọn" i], [aria-label*="Hide" i], [aria-label*="Collapse" i], [aria-label*="Close" i], [aria-label*="Đóng" i]'
      );
      if (isClose) {
        try {
          window.top.postMessage({ type: "YTC_NATIVE_CHAT_CLOSED_BY_USER" }, "*");
        } catch (err) {
        }
      }
    }, true);
  }
  function isUserInteractingWithChatMenu(doc) {
    const root = doc || document;
    const popups = root.querySelectorAll("tp-yt-iron-dropdown, iron-dropdown, ytd-menu-popup-renderer, tp-yt-paper-listbox");
    for (const popup of popups) {
      if (popup.offsetParent !== null && !popup.hasAttribute("aria-hidden") && popup.style.display !== "none") {
        return true;
      }
    }
    return false;
  }
  function observeItemsElement(items) {
    if (!items) return;
    activeObservedChatItems = items;
    if (items._ytcBoundTop) return;
    items._ytcBoundTop = true;
    const obs = new MutationObserver((mutations) => {
      if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return;
      const selector = "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer";
      const newNodes = [];
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!node || node.nodeType !== 1) continue;
          if (node.matches && node.matches(selector)) {
            newNodes.push(node);
          } else if (node.querySelectorAll) {
            const targets = node.querySelectorAll(selector);
            targets.forEach((t2) => newNodes.push(t2));
          }
        }
      }
      if (newNodes.length === 0) return;
      const nodesToProcess = newNodes.length > 5 ? newNodes.slice(-4) : newNodes;
      if (newNodes.length > 5) {
        const discarded = newNodes.slice(0, -4);
        discarded.forEach((n) => {
          if (n.id) seenMessageIds.add(n.id);
        });
      }
      nodesToProcess.forEach((node) => {
        const data = extractMessageData(node);
        if (data && displayChatMessage(data)) {
          replayMessagesDisplayedSinceSeek++;
        }
      });
    });
    obs.observe(items, { childList: true });
  }
  function findAndObserveItems() {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    if (isReplayChatFetcherActive() || hasLiveChatReplaySupport()) return;
    const mainItems = document.querySelectorAll("yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items");
    mainItems.forEach((items) => observeItemsElement(items));
    const frames = document.querySelectorAll('iframe#chatframe, ytd-live-chat-frame iframe, iframe[src*="/live_chat"], iframe#ytc-bg-live-chat');
    frames.forEach((frame) => {
      if (!frame._ytcLoadBound) {
        frame._ytcLoadBound = true;
        frame.addEventListener("load", () => {
          scheduleSessionTimeout(findAndObserveItems, 200);
          scheduleSessionTimeout(findAndObserveItems, 800);
          scheduleSessionTimeout(findAndObserveItems, 1500);
        });
      }
      try {
        const doc = frame.contentDocument || frame.contentWindow?.document;
        if (doc && (doc.location?.href !== "about:blank" || doc.querySelector("yt-live-chat-item-list-renderer #items, #items"))) {
          let docStyle = doc.getElementById("ytc-iframe-emoji-style");
          if (!docStyle) {
            docStyle = doc.createElement("style");
            docStyle.id = "ytc-iframe-emoji-style";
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
            doc.documentElement.classList.toggle("ytc-hide-chat-emojis", hideEmojis);
            if (doc.body) {
              doc.body.classList.toggle("ytc-hide-chat-emojis", hideEmojis);
            }
          }
          const iframeItems = doc.querySelectorAll("yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #items");
          if (iframeItems.length > 0) {
            if (frame.id === "ytc-bg-live-chat") bgChatIframeReady = true;
            iframeItems.forEach((items) => observeItemsElement(items));
          } else if (!observedChatDocs.has(doc)) {
            observedChatDocs.add(doc);
            const docObs = new MutationObserver(() => {
              const lateItems = doc.querySelectorAll("yt-live-chat-item-list-renderer #items, #items.yt-live-chat-item-list-renderer, #item-scroller #items, #items");
              if (lateItems.length > 0) {
                lateItems.forEach((items) => observeItemsElement(items));
                docObs.disconnect();
              }
            });
            docObs.observe(doc.documentElement || doc.body, { childList: true, subtree: true });
            nativeSetTimeout(() => docObs.disconnect(), 2e4);
          }
        }
      } catch (e) {
      }
    });
  }
  function initChatOverlay() {
    if (chatOverlayInitialized) return;
    setChatOverlayInitialized(true);
    setupChatToggleListeners();
    observePlayerChatState();
    observeFullscreenChatPanels();
    document.addEventListener("fullscreenchange", () => {
      const isFs = isPlayerFullscreen2();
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
      if (currentConfig.chatOverlay === "danmaku") {
        preserveDanmakuAnimations();
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => preserveDanmakuAnimations());
        }
      }
    });
    let windowResizeTimer = null;
    window.addEventListener("resize", () => {
      if (currentConfig.chatOverlay === "danmaku") {
        preserveDanmakuAnimations();
      }
      nativeClearTimeout(windowResizeTimer);
      windowResizeTimer = nativeSetTimeout(() => {
        syncPlayerFullscreenSize();
        syncReplayNativeChatPresentation();
        if (currentConfig.chatOverlay === "danmaku") {
          preserveDanmakuAnimations();
        }
      }, 150);
    });
    window.addEventListener("ytc-close-streamer-box", () => {
      currentConfig.chatOverlay = "off";
      updateChatOverlayVisibility();
      Promise.resolve().then(() => (init_sync(), sync_exports)).then((m) => m.syncPanelState()).catch(() => {
      });
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        if (currentConfig.chatOverlay && currentConfig.chatOverlay !== "off") {
          if (currentConfig.chatOverlay === "danmaku") {
            startDanmakuScheduler();
          }
          if (!isReplayChatFetcherActive()) {
            requestExistingMessages();
          }
        }
      }
    });
    document.addEventListener("seeking", (e) => {
      if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return;
      if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
      const v = e.target;
      if (v?.tagName === "VIDEO" && v.closest?.("#movie_player:not(#inline-preview-player)")) {
        handleReplaySeekStart();
      }
    }, true);
    document.addEventListener("seeked", (e) => {
      if (!currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return;
      if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
      const v = e.target;
      if (v?.tagName === "VIDEO" && v.closest?.("#movie_player:not(#inline-preview-player)")) {
        handleReplaySeekComplete();
      }
    }, true);
    document.addEventListener("playing", (e) => {
      if (!pendingReplayPlaybackRefresh || !currentConfig.chatOverlay || currentConfig.chatOverlay === "off") return;
      if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
      const v = e.target;
      if (v?.tagName === "VIDEO" && v.closest?.("#movie_player:not(#inline-preview-player)")) {
        pendingReplayPlaybackRefresh = false;
        if (!isReplayChatFetcherActive() && replayMessagesDisplayedSinceSeek === 0 && hasLiveChatReplaySupport()) {
          findAndObserveItems();
          requestExistingMessages({ ignoreNodes: preSeekDomNodes, allowPaused: true, skipRetries: true });
        }
      }
    }, true);
    window.addEventListener("message", (e) => {
      if (e.data && e.data.type === "YTC_LIVE_CHAT_READY" && bgChatIframe && e.source === bgChatIframe.contentWindow) {
        bgChatIframeReady = true;
      }
      if (e.data && e.data.type === "YTC_LIVE_CHAT_UNAVAILABLE") {
        const isFromBg = !!(bgChatIframe && e.source === bgChatIframe.contentWindow);
        const isFromNative = !isFromBg && Array.from(document.querySelectorAll("iframe#chatframe, ytd-live-chat-frame iframe")).some((f) => {
          try {
            return f.contentWindow === e.source;
          } catch (err) {
            return false;
          }
        });
        if (isFromBg || isFromNative) {
          const vid = (isFromBg ? currentBgVideoId : null) || getCurrentLiveVideoId();
          if (vid) unavailableChatVideoIds.add(vid);
          if (isFromBg) clearBackgroundChatState();
        }
      }
      if (e.data && e.data.type === "YTC_LIVE_CHAT_MSG" && e.data.payload) {
        if (isReplayChatFetcherActive()) return;
        const isBacklog = !!e.data.isBacklog || !!e.data.payload.isBacklog;
        if (displayChatMessage(e.data.payload, isBacklog)) {
          replayMessagesDisplayedSinceSeek++;
        }
      }
      if (e.data && e.data.type === "YTC_NATIVE_CHAT_CLOSED_BY_USER") {
        setUserManuallyOpenedChat(false);
        setHasAutoCollapsedChatForCurrentVideo(true);
        if (isReplayChatOverlayActive()) {
          replayNativeClosedByUser = true;
          syncReplayNativeChatPresentation();
        }
      }
      if (e.data && e.data.type === "YTC_NATIVE_CHAT_CLOSED_SUCCESS") {
        setHasAutoCollapsedChatForCurrentVideo(true);
        if (chatAutoCloseObserver) {
          chatAutoCloseObserver.disconnect();
          chatAutoCloseObserver = null;
        }
      }
    });
    if (currentConfig.chatOverlay && currentConfig.chatOverlay !== "off") {
      findAndObserveItems();
    }
    if (currentConfig.hideNativeLiveChat && !isReplayKeepAliveActive()) {
      setupAutoCloseObserver();
      autoCollapseNativeChatIfOpen();
      scheduleSessionTimeout(autoCollapseNativeChatIfOpen, 300);
      scheduleSessionTimeout(autoCollapseNativeChatIfOpen, 800);
      scheduleSessionTimeout(autoCollapseNativeChatIfOpen, 1500);
    }
    if (currentConfig.chatOverlay && currentConfig.chatOverlay !== "off") {
      setupTheaterModeObserver();
    }
    syncChatKeepAliveInterval();
    if (location.pathname.startsWith("/watch") || location.pathname.startsWith("/live")) {
      whenElement("#movie_player:not(#inline-preview-player)", () => {
        observePlayerChatState();
        observeFullscreenChatPanels();
        if (currentConfig.chatOverlay && currentConfig.chatOverlay !== "off") {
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
  var userManuallyOpenedChat, hasAutoCollapsedChatForCurrentVideo, chatAutoCloseObserver, chatAutoCloseTimeout, autoCloseDebounceTimer, replayNativeOpenRequestedVideoId, replayNativeOpenRequestedAt, replayNativeOpenAttempts, replayNativeClosedByUser, lastReplayHiddenUiState, chatSessionGen, MAX_REPLAY_OPEN_ATTEMPTS, REPLAY_OPEN_COOLDOWN_MS, sessionTimeouts, observedChatDocs, unavailableChatVideoIds, activeObservedChatItems, preSeekDomNodes, seekRefreshTimers, replaySeekGen, replayMessagesDisplayedSinceSeek, pendingReplayPlaybackRefresh, chatToggleListenersBound, ensureNativeLiveChatRunning, theaterObserver, theaterObserverTarget, theaterKeyListenerBound, bgChatIframe, currentBgVideoId, bgChatIframeStartedAt, bgChatIframeAttempts, bgChatIframeReady, BACKGROUND_CHAT_RETRY_MS, MAX_BACKGROUND_CHAT_ATTEMPTS, chatKeepAliveTimer, lastAppliedChatOverlayMode, UNICODE_EMOJI_REGEX3;
  var init_chatObserver = __esm({
    "src/chat/chatObserver.js"() {
      init_config();
      init_i18n();
      init_nativeTimers();
      init_utils();
      init_chatState();
      init_backgroundChatRetry();
      init_streamerBox();
      init_danmaku();
      init_chatParser();
      init_replayChatFetcher();
      userManuallyOpenedChat = false;
      hasAutoCollapsedChatForCurrentVideo = false;
      chatAutoCloseObserver = null;
      chatAutoCloseTimeout = null;
      autoCloseDebounceTimer = null;
      replayNativeOpenRequestedVideoId = null;
      replayNativeOpenRequestedAt = 0;
      replayNativeOpenAttempts = 0;
      replayNativeClosedByUser = false;
      lastReplayHiddenUiState = null;
      chatSessionGen = 0;
      MAX_REPLAY_OPEN_ATTEMPTS = 3;
      REPLAY_OPEN_COOLDOWN_MS = 2500;
      sessionTimeouts = /* @__PURE__ */ new Set();
      observedChatDocs = /* @__PURE__ */ new WeakSet();
      unavailableChatVideoIds = /* @__PURE__ */ new Set();
      activeObservedChatItems = null;
      preSeekDomNodes = /* @__PURE__ */ new WeakSet();
      seekRefreshTimers = /* @__PURE__ */ new Set();
      replaySeekGen = 0;
      replayMessagesDisplayedSinceSeek = 0;
      pendingReplayPlaybackRefresh = false;
      if (typeof window !== "undefined" && window.self === window.top && typeof document !== "undefined" && typeof document.addEventListener === "function") {
        document.addEventListener("yt-page-data-fetched", (evt) => {
          hookInnerTubeDataForChat(evt.detail?.pageData);
          if (currentConfig.hideNativeLiveChat && !userManuallyOpenedChat && !isReplayKeepAliveActive()) {
            autoCollapseNativeChatIfOpen();
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 50);
            scheduleSessionTimeout(() => autoCollapseNativeChatIfOpen(), 200);
          }
        });
        document.addEventListener("yt-page-data-updated", () => {
          if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
          syncReplayNativeChatPresentation();
          if (currentConfig.chatOverlay && currentConfig.chatOverlay !== "off") {
            ensureBackgroundLiveChat();
          } else if (currentConfig.hideNativeLiveChat && !userManuallyOpenedChat && !isReplayKeepAliveActive()) {
            autoCollapseNativeChatIfOpen();
          }
        });
        document.addEventListener("yt-navigate-finish", () => {
          clearSeekRefreshTimers();
          replayNativeOpenRequestedVideoId = null;
          replayNativeOpenRequestedAt = 0;
          replayNativeOpenAttempts = 0;
          replayNativeClosedByUser = false;
          activeObservedChatItems = null;
          preSeekDomNodes = /* @__PURE__ */ new WeakSet();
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
      chatToggleListenersBound = false;
      ensureNativeLiveChatRunning = syncNativeChatState;
      theaterObserver = null;
      theaterObserverTarget = null;
      theaterKeyListenerBound = false;
      bgChatIframe = null;
      currentBgVideoId = null;
      bgChatIframeStartedAt = 0;
      bgChatIframeAttempts = 0;
      bgChatIframeReady = false;
      BACKGROUND_CHAT_RETRY_MS = 1e4;
      MAX_BACKGROUND_CHAT_ATTEMPTS = 3;
      chatKeepAliveTimer = null;
      lastAppliedChatOverlayMode = null;
      UNICODE_EMOJI_REGEX3 = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{200D}\u{FE0F}]/gu;
    }
  });

  // src/chat/index.js
  var chat_exports = {};
  __export(chat_exports, {
    CHATBOX_POS_KEY: () => CHATBOX_POS_KEY,
    KNOWN_BOT_KEYS: () => KNOWN_BOT_KEYS,
    MOD_ONLY_BOT_KEYS: () => MOD_ONLY_BOT_KEYS,
    TOTAL_LANES: () => TOTAL_LANES,
    applyChatBoxPos: () => applyChatBoxPos,
    autoCollapseNativeChatIfOpen: () => autoCollapseNativeChatIfOpen,
    centerChatBox: () => centerChatBox,
    chatOverlayInitialized: () => chatOverlayInitialized,
    danmakuContainer: () => danmakuContainer,
    danmakuQueue: () => danmakuQueue,
    disconnectChatBoxObservers: () => disconnectChatBoxObservers,
    displayChatMessage: () => displayChatMessage,
    ensureBackgroundLiveChat: () => ensureBackgroundLiveChat,
    ensureChatOverlayContainers: () => ensureChatOverlayContainers,
    ensureNativeLiveChatRunning: () => ensureNativeLiveChatRunning,
    extractMessageData: () => extractMessageData,
    filterEmojisFromMessage: () => filterEmojisFromMessage,
    findNativeChatCloseButton: () => findNativeChatCloseButton,
    getCurrentLiveVideoId: () => getCurrentLiveVideoId,
    getFallbackAvatar: () => getFallbackAvatar,
    getReplayChatUiPolicy: () => getReplayChatUiPolicy,
    getSavedChatBoxPos: () => getSavedChatBoxPos,
    handleReplaySeekComplete: () => handleReplaySeekComplete,
    handleReplaySeekStart: () => handleReplaySeekStart,
    hasAutoCollapsedChatForCurrentVideo: () => hasAutoCollapsedChatForCurrentVideo,
    initChatOverlay: () => initChatOverlay,
    initIframeChatSender: () => initIframeChatSender,
    isDuplicateMessage: () => isDuplicateMessage,
    isLiveChatBotAuthor: () => isLiveChatBotAuthor,
    isNativeChatHiddenByScript: () => isNativeChatHiddenByScript,
    isNativeChatOpenInFullscreen: () => isNativeChatOpenInFullscreen,
    isNonChatPanelOpenInFullscreen: () => isNonChatPanelOpenInFullscreen,
    laneNextAvailableTime: () => laneNextAvailableTime,
    lastDanmakuSpawnTime: () => lastDanmakuSpawnTime,
    lastSpawnedLane: () => lastSpawnedLane,
    normalizeChatAuthor: () => normalizeChatAuthor,
    observeFullscreenChatPanels: () => observeFullscreenChatPanels,
    observePlayerChatState: () => observePlayerChatState,
    onTheaterModeChanged: () => onTheaterModeChanged,
    openNativeChatForReplayOverlay: () => openNativeChatForReplayOverlay,
    preserveDanmakuAnimations: () => preserveDanmakuAnimations,
    removeChatOverlayContainers: () => removeChatOverlayContainers,
    requestExistingMessages: () => requestExistingMessages,
    resetChatCollapseState: () => resetChatCollapseState,
    restoreNativeLiveChatIfSaved: () => restoreNativeLiveChatIfSaved,
    saveChatBoxPos: () => saveChatBoxPos,
    seenMessageIds: () => seenMessageIds,
    setChatOverlayInitialized: () => setChatOverlayInitialized,
    setHasAutoCollapsedChatForCurrentVideo: () => setHasAutoCollapsedChatForCurrentVideo,
    setLastDanmakuSpawnTime: () => setLastDanmakuSpawnTime,
    setLastSpawnedLane: () => setLastSpawnedLane,
    setNativeChatHiddenState: () => setNativeChatHiddenState,
    setUserManuallyOpenedChat: () => setUserManuallyOpenedChat,
    setupAutoCloseObserver: () => setupAutoCloseObserver,
    setupChatBoxInteractions: () => setupChatBoxInteractions,
    setupChatToggleListeners: () => setupChatToggleListeners,
    setupTheaterModeObserver: () => setupTheaterModeObserver,
    showInitialBox: () => showInitialBox,
    startDanmakuScheduler: () => startDanmakuScheduler,
    stopAllLiveChatIfDisabled: () => stopAllLiveChatIfDisabled,
    stopDanmakuScheduler: () => stopDanmakuScheduler,
    streamerBox: () => streamerBox,
    streamerMessages: () => streamerMessages,
    syncNativeChatFullscreenState: () => syncNativeChatFullscreenState,
    syncNativeChatState: () => syncNativeChatState,
    syncPlayerFullscreenSize: () => syncPlayerFullscreenSize,
    updateChatOverlayVisibility: () => updateChatOverlayVisibility,
    userManuallyOpenedChat: () => userManuallyOpenedChat
  });
  var init_chat = __esm({
    "src/chat/index.js"() {
      init_chatState();
      init_streamerBox();
      init_danmaku();
      init_botFilter();
      init_chatParser();
      init_chatObserver();
    }
  });

  // src/styles.css
  var styles_default = '/* ==========================================================================\n   YOUTUBE CUSTOMIZER - TẬP HỢP TOÀN BỘ ĐỊNH KIỂU CSS\n   ========================================================================== */\n\n/* --------------------------------------------------------------------------\n   1. LƯỚI VIDEO TRANG CHỦ & FEED: ÉP 3/4/5 CỘT CHUẨN XÁC\n   (Chỉ kích hoạt trên trang Feed / Kênh để không ảnh hưởng trang xem video)\n   -------------------------------------------------------------------------- */\n@media (min-width: 900px) {\n    html.ytc-feed-page[data-ytc-cols="3"] ytd-browse:not([hidden]) ytd-rich-grid-renderer {\n        --ytd-rich-grid-items-per-row: 3 !important;\n        --ytd-rich-grid-posts-per-row: 3 !important;\n        --ytd-rich-grid-item-max-width: none !important;\n    }\n\n    html.ytc-feed-page[data-ytc-cols="4"] ytd-browse:not([hidden]) ytd-rich-grid-renderer {\n        --ytd-rich-grid-items-per-row: 4 !important;\n        --ytd-rich-grid-posts-per-row: 4 !important;\n        --ytd-rich-grid-item-max-width: none !important;\n    }\n\n    html.ytc-feed-page[data-ytc-cols="5"] ytd-browse:not([hidden]) ytd-rich-grid-renderer {\n        --ytd-rich-grid-items-per-row: 5 !important;\n        --ytd-rich-grid-posts-per-row: 5 !important;\n        --ytd-rich-grid-item-max-width: none !important;\n    }\n\n    /* Làm phẳng cấu trúc dòng ytd-rich-grid-row và bảo đảm lưới phẳng #contents căn trái chuẩn */\n    html.ytc-feed-page ytd-browse:not([hidden]) ytd-rich-grid-renderer > #contents {\n        display: flex !important;\n        flex-wrap: wrap !important;\n        justify-content: flex-start !important;\n    }\n\n    html.ytc-feed-page ytd-browse:not([hidden]) #contents > ytd-rich-grid-row,\n    html.ytc-feed-page ytd-browse:not([hidden]) #contents > ytd-rich-grid-row > #contents {\n        display: flex !important;\n        flex-wrap: wrap !important;\n        justify-content: flex-start !important;\n        width: 100% !important;\n    }\n\n    html.ytc-feed-page[data-ytc-cols="3"] ytd-browse:not([hidden]) ytd-rich-grid-renderer ytd-rich-item-renderer:not([is-slim-media]):not([is-shorts-grid]) {\n        width: calc(100% / 3 - var(--ytd-rich-grid-item-margin, 16px) - 0.01px) !important;\n        max-width: calc(100% / 3 - var(--ytd-rich-grid-item-margin, 16px) - 0.01px) !important;\n    }\n\n    html.ytc-feed-page[data-ytc-cols="4"] ytd-browse:not([hidden]) ytd-rich-grid-renderer ytd-rich-item-renderer:not([is-slim-media]):not([is-shorts-grid]) {\n        width: calc(100% / 4 - var(--ytd-rich-grid-item-margin, 16px) - 0.01px) !important;\n        max-width: calc(100% / 4 - var(--ytd-rich-grid-item-margin, 16px) - 0.01px) !important;\n    }\n\n    html.ytc-feed-page[data-ytc-cols="5"] ytd-browse:not([hidden]) ytd-rich-grid-renderer ytd-rich-item-renderer:not([is-slim-media]):not([is-shorts-grid]) {\n        width: calc(100% / 5 - var(--ytd-rich-grid-item-margin, 16px) - 0.01px) !important;\n        max-width: calc(100% / 5 - var(--ytd-rich-grid-item-margin, 16px) - 0.01px) !important;\n    }\n}\n\n/* --------------------------------------------------------------------------\n   2. KHUNG XEM TRƯỚC INLINE TRÊN FEED (CHỈ ÁP DỤNG TRÊN FEED ĐANG MỞ)\n   -------------------------------------------------------------------------- */\nhtml.ytc-feed-page ytd-browse:not([hidden]) ytd-rich-grid-row {\n    overflow: visible !important;\n}\n\nhtml.ytc-feed-page ytd-browse:not([hidden]) ytd-rich-grid-row:hover {\n    z-index: 10 !important;\n    position: relative !important;\n    overflow: visible !important;\n}\n\nhtml.ytc-feed-page ytd-browse:not([hidden]) ytd-rich-item-renderer {\n    overflow: visible !important;\n}\n\nhtml.ytc-feed-page ytd-browse:not([hidden]) ytd-rich-item-renderer:hover,\nhtml.ytc-feed-page ytd-browse:not([hidden]) ytd-rich-item-renderer[is-hovered],\nhtml.ytc-feed-page ytd-browse:not([hidden]) ytd-rich-item-renderer[has-preview] {\n    z-index: 20 !important;\n    position: relative !important;\n    overflow: visible !important;\n}\n\n/* z-index vừa đủ để preview nổi lên trên thẻ video khi hover, KHÔNG dùng pointer-events: auto toàn cục */\nhtml.ytc-feed-page #preview,\nhtml.ytc-feed-page ytd-rich-grid-renderer #preview,\nhtml.ytc-feed-page ytd-video-preview,\nhtml.ytc-feed-page #video-preview {\n    z-index: 60 !important;\n    overflow: visible !important;\n}\nhtml.ytc-feed-page ytd-video-preview #media-container,\nhtml.ytc-feed-page ytd-video-preview #player-container,\nhtml.ytc-feed-page ytd-moving-thumbnail-renderer,\nhtml.ytc-feed-page #inline-preview-player {\n    z-index: 60 !important;\n}\n\n/* --------------------------------------------------------------------------\n   3. BỘ LỌC NỘI DUNG: SHORTS, CHƠI GAME, HỘI VIÊN, KHÁM PHÁ, CỘNG ĐỒNG, CLEAN SEARCH\n   (Dùng class đánh dấu trực tiếp, tránh style invalidation storm trên DOM lớn)\n   -------------------------------------------------------------------------- */\n.ytc-hide-shorts ytd-rich-section-renderer.ytc-shelf-shorts,\n.ytc-hide-shorts ytd-rich-shelf-renderer[is-shorts],\n.ytc-hide-shorts ytd-reel-shelf-renderer,\n.ytc-hide-shorts ytd-guide-entry-renderer.ytc-guide-shorts,\n.ytc-hide-shorts ytd-mini-guide-entry-renderer.ytc-guide-shorts,\n.ytc-hide-shorts ytd-guide-entry-renderer a[title="Shorts"],\n.ytc-hide-shorts ytd-mini-guide-entry-renderer[aria-label="Shorts"],\n.ytc-hide-shorts #endpoint[title="Shorts"],\n.ytc-hide-shorts ytd-mealbar-promo-renderer,\n.ytc-hide-shorts ytd-upsell-dialog-renderer {\n    display: none !important;\n}\n\n.ytc-hide-playables ytd-rich-section-renderer.ytc-shelf-playables,\n.ytc-hide-playables ytd-rich-item-renderer.ytc-item-playables,\n.ytc-hide-playables ytd-rich-shelf-renderer[is-mini-game-card-shelf],\n.ytc-hide-playables ytd-guide-entry-renderer.ytc-guide-playables,\n.ytc-hide-playables ytd-mini-guide-entry-renderer.ytc-guide-playables,\n.ytc-hide-playables ytd-guide-entry-renderer a[title*="Chơi game"],\n.ytc-hide-playables ytd-guide-entry-renderer a[title*="Playables"],\n.ytc-hide-playables ytd-mini-guide-entry-renderer[aria-label*="Chơi game"],\n.ytc-hide-playables ytd-mini-guide-entry-renderer[aria-label*="Playables"],\n.ytc-hide-playables #endpoint[title*="Chơi game"],\n.ytc-hide-playables #endpoint[title*="Playables"] {\n    display: none !important;\n}\n\n.ytc-hide-members ytd-rich-section-renderer.ytc-shelf-members,\n.ytc-hide-members ytd-rich-item-renderer.ytc-item-members,\n.ytc-hide-members ytd-video-renderer.ytc-item-members,\n.ytc-hide-members ytd-compact-video-renderer.ytc-item-members,\n.ytc-hide-members yt-lockup-view-model.ytc-item-members {\n    display: none !important;\n}\n\n/* Ẩn Danh sách kết hợp (Mixes / Radio) và Danh sách phát (Playlists) trên Feed, Tìm kiếm, Gợi ý và Watch page */\n.ytc-hide-mixes ytd-playlist-renderer,\n.ytc-hide-mixes ytd-compact-playlist-renderer,\n.ytc-hide-mixes ytd-radio-renderer,\n.ytc-hide-mixes ytd-compact-radio-renderer,\n.ytc-hide-mixes ytd-grid-radio-renderer,\n.ytc-hide-mixes ytd-rich-item-renderer.ytc-item-mix,\n.ytc-hide-mixes ytd-video-renderer.ytc-item-mix,\n.ytc-hide-mixes ytd-compact-video-renderer.ytc-item-mix,\n.ytc-hide-mixes yt-lockup-view-model.ytc-item-mix,\n.ytc-hide-mixes #related ytd-compact-radio-renderer,\n.ytc-hide-mixes #related ytd-compact-playlist-renderer,\n.ytc-hide-mixes #playlist.ytc-item-mix,\n.ytc-hide-mixes ytd-playlist-panel-renderer.ytc-item-mix,\n.ytc-hide-mixes ytd-rich-section-renderer.ytc-shelf-mix,\n.ytc-hide-mixes ytd-shelf-renderer.ytc-shelf-mix,\n.ytc-hide-mixes yt-chip-cloud-chip-renderer.ytc-chip-mix,\n.ytc-hide-mixes .ytc-item-mix {\n    display: none !important;\n}\n\n.ytc-hide-explore ytd-rich-section-renderer.ytc-shelf-explore {\n    display: none !important;\n}\n\n.ytc-clean-search ytd-ad-slot-renderer,\n.ytc-clean-search ytd-rich-item-renderer.ytc-item-ad,\n.ytc-clean-search ytd-rich-section-renderer.ytc-shelf-ad,\n.ytc-clean-search ytd-video-renderer.ytc-item-ad {\n    display: none !important;\n}\n\n.ytc-hide-community ytd-rich-section-renderer.ytc-shelf-community,\n.ytc-hide-community ytd-rich-item-renderer.ytc-item-community,\n.ytc-hide-community ytd-post-renderer,\n.ytc-hide-community ytd-backstage-post-renderer,\n.ytc-hide-community ytd-backstage-post-thread-renderer,\nhtml.ytc-feed-page ytd-rich-section-renderer.ytc-shelf-empty {\n    display: none !important;\n}\n\n/* --------------------------------------------------------------------------\n   4. TRÌNH PHÁT VIDEO: THẺ KẾT THÚC, BANNER & LOGO PREMIUM\n   -------------------------------------------------------------------------- */\n/* Tự động tắt ánh sáng gốc của YouTube khi BẬT Ánh sáng phòng (Ambilight) để chống trùng lặp */\nhtml.ytc-ambient-lighting #cinematics,\nhtml.ytc-ambient-lighting ytd-cinematics-renderer,\nhtml.ytc-ambient-lighting .ytp-ambient-mode-rendering-container {\n    display: none !important;\n    opacity: 0 !important;\n    pointer-events: none !important;\n}\n\n.ytc-hide-endscreen .ytp-ce-element,\n.ytc-hide-endscreen .ytp-ce-covering-overlay,\n.ytc-hide-endscreen .ytp-ce-element-show,\n.ytc-hide-endscreen .ytp-ce-video,\n.ytc-hide-endscreen .ytp-ce-playlist,\n.ytc-hide-endscreen .ytp-ce-channel,\n.ytc-hide-endscreen .ytp-ce-subscribe,\n.ytc-hide-endscreen .ytp-cards-button,\n.ytc-hide-endscreen .ytp-cards-teaser,\n.ytc-hide-endscreen .ytp-cards-teaser-box,\n.ytc-hide-endscreen .ytp-card {\n    display: none !important;\n    opacity: 0 !important;\n    pointer-events: none !important;\n}\n\n/* Ẩn logo hình mờ kênh ở góc dưới bên phải video */\n.ytc-hide-watermark .annotation-type-custom.iv-branding,\n.ytc-hide-watermark .iv-branding,\n.ytc-hide-watermark .ytp-iv-video-content .iv-branding,\n.ytc-hide-watermark .ytp-branding-logo,\n.ytc-hide-watermark .ytp-featured-channel,\n.ytc-hide-watermark .ytp-branding-element {\n    display: none !important;\n    opacity: 0 !important;\n    pointer-events: none !important;\n    visibility: hidden !important;\n}\n\n/* Ẩn sản phẩm gắn thẻ (YouTube Shopping / Shopee affiliate / Merch shelf) */\n.ytc-hide-shopping ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-shopping-panel"],\n.ytc-hide-shopping ytd-engagement-panel-section-list-renderer[target-id*="shopping"],\n.ytc-hide-shopping ytd-engagement-panel-section-list-renderer[target-id*="product"],\n.ytc-hide-shopping ytd-merch-shelf-renderer,\n.ytc-hide-shopping ytd-products-shelf-renderer,\n.ytc-hide-shopping ytd-product-shelf-renderer,\n.ytc-hide-shopping .ytp-shopping-button,\n.ytc-hide-shopping .ytp-featured-product-banner,\n.ytc-hide-shopping .ytp-suggested-action-badge[aria-label*="sản phẩm" i],\n.ytc-hide-shopping .ytp-suggested-action-badge[aria-label*="product" i],\n.ytc-hide-shopping .ytp-suggested-action-badge[aria-label*="shopping" i] {\n    display: none !important;\n    opacity: 0 !important;\n    pointer-events: none !important;\n}\n\n.ytc-auto-dismiss ytd-rich-section-renderer.ytc-shelf-promo,\n.ytc-auto-dismiss ytd-rich-item-renderer.ytc-item-promo,\n.ytc-auto-dismiss ytd-mealbar-promo-renderer,\n.ytc-auto-dismiss yt-mealbar-promo-renderer,\n.ytc-auto-dismiss ytd-upsell-dialog-renderer,\n.ytc-auto-dismiss ytd-single-option-survey-renderer,\n.ytc-auto-dismiss ytd-in-feed-survey-renderer,\n.ytc-auto-dismiss yt-bubble-hint-renderer,\n.ytc-auto-dismiss .ytc-dismissed-toast {\n    display: none !important;\n    opacity: 0 !important;\n    pointer-events: none !important;\n}\n\n:root.ytc-premium-logo #start.ytd-masthead ytd-topbar-logo-renderer,\n:root.ytc-premium-logo ytd-topbar-logo-renderer#logo {\n    margin-left: 0 !important;\n    display: flex !important;\n    align-items: center !important;\n}\n:root.ytc-premium-logo ytd-topbar-logo-renderer #logo {\n    padding: 18px 4px 18px 16px !important;\n    display: inline-flex !important;\n    align-items: center !important;\n    box-sizing: content-box !important;\n}\n:root.ytc-premium-logo ytd-topbar-logo-renderer ytd-yoodle-renderer,\n:root.ytc-premium-logo ytd-yoodle-renderer ytd-logo,\n:root.ytc-premium-logo ytd-topbar-logo-renderer ytd-yoodle-renderer * {\n    display: none !important;\n}\n:root.ytc-premium-logo ytd-topbar-logo-renderer #logo ytd-logo:not(.ytd-yoodle-renderer),\n:root.ytc-premium-logo ytd-topbar-logo-renderer #logo ytd-logo[hidden]:not(.ytd-yoodle-renderer),\n:root.ytc-premium-logo ytd-topbar-logo-renderer > #logo > div > ytd-logo {\n    width: 101px !important;\n    min-width: 101px !important;\n    max-width: 101px !important;\n    height: 20px !important;\n    display: flex !important;\n    align-items: center !important;\n    overflow: visible !important;\n    visibility: visible !important;\n    opacity: 1 !important;\n}\n:root.ytc-premium-logo ytd-logo:not(.ytd-yoodle-renderer) > *:not(.custom-premium-logo) {\n    display: none !important;\n}\nytd-logo, ytd-topbar-logo-renderer {\n    overflow: visible !important;\n}\n:root:not(.ytc-premium-logo) .custom-premium-logo {\n    display: none !important;\n}\n:root.ytc-premium-logo .custom-premium-logo {\n    display: flex !important;\n    align-items: center !important;\n    width: 101px !important;\n    height: 20px !important;\n    color: var(--yt-spec-wordmark-text, var(--yt-spec-text-primary, #0f0f0f)) !important;\n    pointer-events: none;\n    visibility: visible !important;\n    opacity: 1 !important;\n}\nhtml:not([dark]).ytc-premium-logo .custom-premium-logo,\nhtml:not([dark]) .custom-premium-logo,\n:root:not([dark]).ytc-premium-logo .custom-premium-logo {\n    color: var(--yt-spec-wordmark-text, #0f0f0f) !important;\n}\nhtml[dark].ytc-premium-logo .custom-premium-logo,\nhtml[dark] .custom-premium-logo,\n:root[dark].ytc-premium-logo .custom-premium-logo {\n    color: var(--yt-spec-wordmark-text, #f1f1f1) !important;\n}\n.custom-premium-logo svg {\n    width: 101px !important;\n    height: 20px !important;\n    fill: currentColor !important;\n}\n.custom-premium-logo svg #youtube-paths_yt19,\n.custom-premium-logo svg #youtube-paths_yt19 path {\n    fill: currentColor !important;\n}\n\n:root.ytc-premium-logo ytd-topbar-logo-renderer #country-code {\n    display: inline-block !important;\n    font-size: 10px !important;\n    font-weight: 400 !important;\n    font-family: "Roboto", "Arial", sans-serif !important;\n    line-height: 10px !important;\n    color: var(--yt-spec-text-secondary, #909090) !important;\n    margin-top: 14px !important;\n    margin-left: 4px !important;\n    margin-right: 0 !important;\n    margin-bottom: 0 !important;\n    align-self: flex-start !important;\n    vertical-align: top !important;\n    position: relative !important;\n    top: 0 !important;\n    left: 0 !important;\n}\nhtml:not([dark]).ytc-premium-logo ytd-topbar-logo-renderer #country-code,\nhtml:not([dark]) ytd-topbar-logo-renderer #country-code {\n    color: var(--yt-spec-text-secondary, #606060) !important;\n}\nhtml[dark].ytc-premium-logo ytd-topbar-logo-renderer #country-code,\nhtml[dark] ytd-topbar-logo-renderer #country-code {\n    color: var(--yt-spec-text-secondary, #909090) !important;\n}\n:root.ytc-premium-logo ytd-topbar-logo-renderer #country-code:empty {\n    display: none !important;\n}\n\n/* --------------------------------------------------------------------------\n   5. GIAO DIỆN CÀI ĐẶT: NÚT BÁNH RĂNG & MENU 4 TAB\n   -------------------------------------------------------------------------- */\n#ytc-settings-btn {\n    order: -1 !important;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    width: 40px;\n    height: 40px;\n    border-radius: 50%;\n    border: none;\n    background: transparent;\n    color: var(--yt-spec-text-primary, #f1f1f1);\n    cursor: pointer;\n    margin-right: 8px;\n    flex-shrink: 0;\n    transition: background-color 0.15s, color 0.15s;\n    position: relative;\n}\n#ytc-settings-btn:hover {\n    background-color: rgba(255, 255, 255, 0.1);\n}\n#ytc-settings-btn svg {\n    width: 26px;\n    height: 26px;\n    display: block;\n}\nhtml:not([dark]) #ytc-settings-btn {\n    color: #0f0f0f !important;\n}\nhtml:not([dark]) #ytc-settings-btn svg {\n    color: #0f0f0f !important;\n}\nhtml:not([dark]) #ytc-settings-btn:hover {\n    background-color: rgba(0, 0, 0, 0.08);\n}\nhtml[dark] #ytc-settings-btn {\n    color: #f1f1f1 !important;\n}\nhtml[dark] #ytc-settings-btn svg {\n    color: #f1f1f1 !important;\n}\n\n#ytc-settings-panel {\n    position: fixed;\n    width: 380px;\n    max-height: calc(100vh - 80px);\n    overflow-y: auto;\n    background: var(--yt-spec-brand-background-primary, #282828);\n    color: var(--yt-spec-text-primary, #f1f1f1);\n    border-radius: 12px;\n    box-shadow: 0 4px 32px rgba(0, 0, 0, 0.4);\n    padding: 12px;\n    z-index: 9999;\n    font-family: "Roboto", "Arial", sans-serif;\n    font-size: 14px;\n    display: none;\n    flex-direction: column;\n    gap: 6px;\n    user-select: none;\n    border: 1px solid rgba(255, 255, 255, 0.1);\n}\n#ytc-settings-panel::-webkit-scrollbar {\n    width: 4px;\n}\n#ytc-settings-panel::-webkit-scrollbar-thumb {\n    background: rgba(255, 255, 255, 0.2);\n    border-radius: 2px;\n}\n#ytc-settings-panel.open {\n    display: flex;\n}\n\n.ytc-header {\n    font-weight: 600;\n    font-size: 15px;\n    padding: 4px 6px 8px 6px;\n    border-bottom: 1px solid rgba(255, 255, 255, 0.1);\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n}\n.ytc-header-brand {\n    display: inline-flex;\n    align-items: center;\n    gap: 8px;\n}\n.ytc-header-brand svg {\n    width: 18px;\n    height: 18px;\n    flex-shrink: 0;\n    display: block;\n}\n.ytc-header-badge {\n    display: inline-flex;\n    align-items: center;\n    font-size: 11px;\n    font-weight: 600;\n    color: #ff4e45;\n    background: rgba(255, 78, 69, 0.12);\n    border: 1px solid rgba(255, 78, 69, 0.25);\n    padding: 2px 8px;\n    border-radius: 6px;\n    letter-spacing: 0.5px;\n    user-select: none;\n    flex-shrink: 0;\n}\nhtml:not([dark]) .ytc-header-badge {\n    color: #cc0000;\n    background: rgba(204, 0, 0, 0.08);\n    border-color: rgba(204, 0, 0, 0.25);\n}\n\n.ytc-tabs {\n    display: flex;\n    align-items: center;\n    gap: 3px;\n    background: rgba(255, 255, 255, 0.06);\n    border-radius: 8px;\n    padding: 3px;\n    margin: 4px 0 6px 0;\n    border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.ytc-tab-btn {\n    flex: 1 1 0px;\n    width: 0;\n    display: inline-flex;\n    flex-direction: column;\n    align-items: center;\n    justify-content: center;\n    gap: 2px;\n    padding: 5px 1px;\n    border: none;\n    background: transparent;\n    color: #aaa;\n    font-size: 10px;\n    font-weight: 500;\n    border-radius: 6px;\n    cursor: pointer;\n    transition: background 0.15s ease, color 0.15s ease;\n    white-space: nowrap;\n    text-align: center;\n    box-sizing: border-box;\n    overflow: hidden;\n}\n.ytc-tab-btn:hover {\n    background: rgba(255, 255, 255, 0.08);\n    color: #fff;\n}\n.ytc-tab-btn.active {\n    background: #f1f1f1;\n    color: #0f0f0f;\n    font-weight: 500;\n}\n.ytc-tab-btn svg {\n    width: 13px;\n    height: 13px;\n    fill: currentColor;\n    flex-shrink: 0;\n}\n.ytc-tab-pane {\n    display: none;\n    flex-direction: column;\n    gap: 4px;\n}\n.ytc-tab-pane.active {\n    display: flex;\n}\n\n.ytc-item {\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    padding: 8px 8px;\n    border-radius: 8px;\n    cursor: pointer;\n    transition: background 0.15s;\n}\n.ytc-item:hover {\n    background: rgba(255, 255, 255, 0.08);\n}\n\n.ytc-item-left {\n    display: flex;\n    align-items: center;\n    gap: 12px;\n}\n.ytc-item-left svg {\n    width: 20px;\n    height: 20px;\n    fill: currentColor;\n    opacity: 0.9;\n    flex-shrink: 0;\n}\n.ytc-item-left svg[fill="none"] {\n    fill: none;\n}\n\n.ytc-switch {\n    position: relative;\n    display: inline-block;\n    width: 36px;\n    height: 20px;\n}\n.ytc-switch input {\n    opacity: 0;\n    width: 0;\n    height: 0;\n}\n.ytc-slider {\n    position: absolute;\n    cursor: pointer;\n    top: 0;\n    left: 0;\n    right: 0;\n    bottom: 0;\n    background-color: #606060;\n    border-radius: 20px;\n    transition: background-color 0.2s;\n}\n.ytc-slider:before {\n    position: absolute;\n    content: "";\n    height: 14px;\n    width: 14px;\n    left: 3px;\n    bottom: 3px;\n    background-color: white;\n    border-radius: 50%;\n    transition: transform 0.2s;\n}\n.ytc-switch input:checked + .ytc-slider {\n    background-color: #3ea6ff;\n}\n.ytc-switch input:checked + .ytc-slider:before {\n    transform: translateX(16px);\n}\n\n.ytc-link-badge {\n    display: inline-flex;\n    align-items: center;\n    gap: 4px;\n    padding: 3px 8px;\n    border-radius: 6px;\n    background: rgba(62, 166, 255, 0.12);\n    color: #3ea6ff;\n    font-size: 11.5px;\n    font-weight: 500;\n    transition: all 0.2s ease;\n    border: 1px solid rgba(62, 166, 255, 0.25);\n    user-select: none;\n    flex-shrink: 0;\n}\n.ytc-link-badge svg {\n    flex-shrink: 0;\n}\n.ytc-item:hover .ytc-link-badge {\n    background: #3ea6ff;\n    color: #0f0f0f;\n    border-color: #3ea6ff;\n}\n\n.ytc-cols-group {\n    display: flex;\n    align-items: center;\n    gap: 4px;\n    background: rgba(255, 255, 255, 0.06);\n    padding: 3px;\n    border-radius: 8px;\n    border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.ytc-col-btn {\n    border: none;\n    background: transparent;\n    color: #aaa;\n    font-size: 12px;\n    font-weight: 500;\n    padding: 5px 10px;\n    border-radius: 6px;\n    cursor: pointer;\n    transition: all 0.15s ease;\n    min-width: 28px;\n    text-align: center;\n    box-sizing: border-box;\n}\n.ytc-col-btn:hover {\n    background: rgba(255, 255, 255, 0.08);\n    color: #fff;\n}\n.ytc-col-btn.active {\n    background: #f1f1f1 !important;\n    color: #0f0f0f !important;\n    font-weight: 600;\n    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);\n}\n\n.ytc-shortcut-hint {\n    font-size: 12px;\n    color: var(--yt-spec-text-secondary, #aaa);\n    background: rgba(255, 255, 255, 0.04);\n    padding: 8px 10px;\n    border-radius: 6px;\n    line-height: 1.6;\n    margin-top: 4px;\n    border: 1px solid rgba(255, 255, 255, 0.06);\n}\n.ytc-shortcut-hint kbd {\n    background: rgba(255, 255, 255, 0.15);\n    color: var(--yt-spec-text-primary, #fff);\n    padding: 2px 5px;\n    border-radius: 3px;\n    font-family: monospace;\n    font-size: 11px;\n    font-weight: bold;\n}\n\nhtml:not([dark]) #ytc-settings-panel {\n    background: #ffffff;\n    color: #0f0f0f;\n    box-shadow: 0 4px 32px rgba(0, 0, 0, 0.15);\n    border: 1px solid rgba(0, 0, 0, 0.1);\n}\nhtml:not([dark]) .ytc-header {\n    border-bottom: 1px solid rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) .ytc-tabs {\n    background: rgba(0, 0, 0, 0.05);\n    border: 1px solid rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) .ytc-tab-btn {\n    color: #606060;\n}\nhtml:not([dark]) .ytc-tab-btn:hover {\n    background: rgba(0, 0, 0, 0.06);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-tab-btn.active {\n    background: #0f0f0f;\n    color: #ffffff;\n    font-weight: 500;\n}\nhtml:not([dark]) .ytc-shortcut-hint {\n    background: rgba(0, 0, 0, 0.04);\n    color: #606060;\n    border-color: rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) .ytc-shortcut-hint kbd {\n    background: rgba(0, 0, 0, 0.1);\n    color: #0f0f0f;\n}\n\n/* Report & Feedback modal */\n#ytc-report-backdrop {\n    position: fixed;\n    inset: 0;\n    z-index: 10002;\n    background: rgba(0, 0, 0, 0.62);\n    backdrop-filter: blur(4px);\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    padding: 16px;\n}\n#ytc-report-backdrop[hidden] {\n    display: none !important;\n}\n#ytc-report-modal {\n    width: min(420px, 100%);\n    background: var(--yt-spec-brand-background-primary, #212121);\n    color: var(--yt-spec-text-primary, #f1f1f1);\n    border: 1px solid rgba(255, 255, 255, 0.14);\n    border-radius: 14px;\n    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.55);\n    padding: 16px 18px;\n    font-family: "Roboto", "Arial", sans-serif;\n    font-size: 13.5px;\n    display: flex;\n    flex-direction: column;\n    gap: 12px;\n}\n.ytc-report-head {\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    font-size: 15px;\n    font-weight: 600;\n    padding-bottom: 10px;\n    border-bottom: 1px solid rgba(255, 255, 255, 0.1);\n}\n.ytc-report-x {\n    width: 28px;\n    height: 28px;\n    border-radius: 50%;\n    border: none;\n    background: transparent;\n    color: #aaa;\n    font-size: 18px;\n    line-height: 1;\n    cursor: pointer;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n}\n.ytc-report-x:hover {\n    background: rgba(255, 255, 255, 0.1);\n    color: #fff;\n}\n.ytc-report-field {\n    display: flex;\n    flex-direction: column;\n    gap: 5px;\n}\n.ytc-report-field label {\n    font-size: 12.5px;\n    font-weight: 500;\n    color: #ccc;\n}\n.ytc-report-field input,\n.ytc-report-field textarea {\n    width: 100%;\n    box-sizing: border-box;\n    border-radius: 8px;\n    border: 1px solid rgba(255, 255, 255, 0.16);\n    background: rgba(255, 255, 255, 0.06);\n    color: #f1f1f1;\n    font-family: inherit;\n    font-size: 13px;\n    padding: 8px 10px;\n    outline: none;\n    transition: border-color 0.15s;\n}\n.ytc-report-field textarea {\n    resize: vertical;\n    min-height: 92px;\n    line-height: 1.45;\n}\n.ytc-report-field input:focus,\n.ytc-report-field textarea:focus {\n    border-color: #3ea6ff;\n}\n.ytc-report-status {\n    font-size: 12.5px;\n    line-height: 1.4;\n    padding: 7px 10px;\n    border-radius: 8px;\n    display: none;\n    align-items: center;\n    justify-content: space-between;\n    gap: 8px;\n}\n.ytc-report-status.is-visible {\n    display: flex;\n}\n.ytc-report-status.is-error {\n    background: rgba(255, 78, 69, 0.14);\n    border: 1px solid rgba(255, 78, 69, 0.35);\n    color: #ff8983;\n}\n.ytc-report-status.is-ok {\n    background: rgba(34, 197, 94, 0.14);\n    border: 1px solid rgba(34, 197, 94, 0.35);\n    color: #86efac;\n}\n.ytc-report-fallback-link {\n    color: #3ea6ff;\n    text-decoration: none;\n    font-weight: 500;\n    white-space: nowrap;\n}\n.ytc-report-fallback-link:hover {\n    text-decoration: underline;\n}\n.ytc-report-actions {\n    display: flex;\n    align-items: center;\n    justify-content: flex-end;\n    gap: 8px;\n    padding-top: 4px;\n}\n.ytc-report-btn {\n    height: 34px;\n    padding: 0 14px;\n    border-radius: 8px;\n    font-size: 13px;\n    font-weight: 500;\n    font-family: inherit;\n    cursor: pointer;\n    border: 1px solid transparent;\n    transition: opacity 0.15s, background-color 0.15s;\n}\n.ytc-report-btn:disabled {\n    opacity: 0.6;\n    cursor: default;\n}\n.ytc-report-btn-primary {\n    background: #f1f1f1;\n    color: #0f0f0f;\n}\n.ytc-report-btn-primary:hover:not(:disabled) {\n    background: #d9d9d9;\n}\n.ytc-report-btn-ghost {\n    background: rgba(255, 255, 255, 0.08);\n    color: #f1f1f1;\n    border-color: rgba(255, 255, 255, 0.12);\n}\n.ytc-report-btn-ghost:hover:not(:disabled) {\n    background: rgba(255, 255, 255, 0.15);\n}\nhtml:not([dark]) #ytc-report-modal {\n    background: #ffffff;\n    color: #0f0f0f;\n    border-color: rgba(0, 0, 0, 0.12);\n    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.18);\n}\nhtml:not([dark]) .ytc-report-head {\n    border-bottom-color: rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) .ytc-report-x {\n    color: #606060;\n}\nhtml:not([dark]) .ytc-report-x:hover {\n    background: rgba(0, 0, 0, 0.08);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-report-field label {\n    color: #444444;\n}\nhtml:not([dark]) .ytc-report-field input,\nhtml:not([dark]) .ytc-report-field textarea {\n    background: #f5f5f5;\n    color: #0f0f0f;\n    border-color: rgba(0, 0, 0, 0.14);\n}\nhtml:not([dark]) .ytc-report-btn-primary {\n    background: #0f0f0f;\n    color: #ffffff;\n}\nhtml:not([dark]) .ytc-report-btn-primary:hover:not(:disabled) {\n    background: #2b2b2b;\n}\nhtml:not([dark]) .ytc-report-btn-ghost {\n    background: rgba(0, 0, 0, 0.05);\n    color: #0f0f0f;\n    border-color: rgba(0, 0, 0, 0.12);\n}\nhtml:not([dark]) .ytc-report-btn-ghost:hover:not(:disabled) {\n    background: rgba(0, 0, 0, 0.1);\n}\nhtml:not([dark]) .ytc-report-status.is-error {\n    color: #c91c1c;\n}\nhtml:not([dark]) .ytc-report-status.is-ok {\n    color: #15803d;\n}\n\n.ytc-divider {\n    height: 1px;\n    background: rgba(255, 255, 255, 0.1);\n    margin: 4px 0;\n}\n\n.ytc-mode-group {\n    display: flex;\n    align-items: center;\n    gap: 4px;\n    background: rgba(255, 255, 255, 0.06);\n    padding: 3px;\n    border-radius: 8px;\n    border: 1px solid rgba(255, 255, 255, 0.08);\n}\n.ytc-mode-btn {\n    border: none;\n    background: transparent;\n    color: #aaa;\n    font-size: 12px;\n    font-weight: 500;\n    padding: 5px 9px;\n    border-radius: 6px;\n    cursor: pointer;\n    transition: all 0.15s ease;\n    white-space: nowrap;\n    text-align: center;\n    box-sizing: border-box;\n}\n.ytc-mode-btn:hover {\n    background: rgba(255, 255, 255, 0.08);\n    color: #fff;\n}\n.ytc-mode-btn.active {\n    background: #f1f1f1 !important;\n    color: #0f0f0f !important;\n    font-weight: 600;\n    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);\n}\n\n/* Định kiểu tường minh cho chế độ Tối (Dark mode) */\nhtml[dark] .ytc-cols-group,\nhtml[dark] .ytc-mode-group {\n    background: rgba(255, 255, 255, 0.06);\n    border: 1px solid rgba(255, 255, 255, 0.08);\n}\nhtml[dark] .ytc-col-btn,\nhtml[dark] .ytc-mode-btn {\n    color: #aaa;\n    background: transparent;\n}\nhtml[dark] .ytc-col-btn:hover,\nhtml[dark] .ytc-mode-btn:hover {\n    background: rgba(255, 255, 255, 0.08);\n    color: #fff;\n}\nhtml[dark] .ytc-col-btn.active,\nhtml[dark] .ytc-mode-btn.active {\n    background: #f1f1f1 !important;\n    color: #0f0f0f !important;\n    font-weight: 600;\n}\n\n/* Định kiểu đồng bộ chuẩn xác cho chế độ Sáng (Light mode) */\nhtml:not([dark]) .ytc-cols-group {\n    background: rgba(0, 0, 0, 0.05);\n    border: 1px solid rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) .ytc-col-btn {\n    color: #606060;\n    background: transparent;\n}\nhtml:not([dark]) .ytc-col-btn:hover {\n    background: rgba(0, 0, 0, 0.06);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-col-btn.active {\n    background: #0f0f0f !important;\n    color: #ffffff !important;\n    font-weight: 600;\n    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);\n}\n\nhtml:not([dark]) .ytc-mode-group {\n    background: rgba(0, 0, 0, 0.05);\n    border: 1px solid rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) .ytc-mode-btn {\n    color: #606060;\n    background: transparent;\n}\nhtml:not([dark]) .ytc-mode-btn:hover {\n    background: rgba(0, 0, 0, 0.06);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-mode-btn.active {\n    background: #0f0f0f !important;\n    color: #ffffff !important;\n    font-weight: 600;\n    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);\n}\n\n/* Kiểu dáng mục phân giải video (2 tầng & segmented control) */\n.ytc-item-vertical {\n    flex-direction: column !important;\n    align-items: stretch !important;\n    gap: 8px !important;\n}\n.ytc-item-header {\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    width: 100%;\n}\n.ytc-quality-badge {\n    display: inline-flex;\n    align-items: center;\n    font-size: 11px;\n    font-weight: 600;\n    color: #3ea6ff;\n    background: rgba(62, 166, 255, 0.12);\n    border: 1px solid rgba(62, 166, 255, 0.25);\n    padding: 2px 8px;\n    border-radius: 6px;\n    letter-spacing: 0.5px;\n    user-select: none;\n    flex-shrink: 0;\n}\nhtml:not([dark]) .ytc-quality-badge {\n    color: #065fd4;\n    background: rgba(6, 95, 212, 0.08);\n    border-color: rgba(6, 95, 212, 0.25);\n}\n.ytc-quality-group {\n    display: flex;\n    width: 100%;\n    gap: 3px;\n    box-sizing: border-box;\n}\n.ytc-quality-btn {\n    border: none;\n    background: transparent;\n    color: #aaa;\n    font-size: 11px;\n    font-weight: 500;\n    padding: 5px 2px;\n    border-radius: 6px;\n    cursor: pointer;\n    transition: all 0.15s ease;\n    white-space: nowrap;\n    text-align: center;\n    box-sizing: border-box;\n    flex: 1;\n    min-width: 0;\n}\n.ytc-quality-btn:hover {\n    background: rgba(255, 255, 255, 0.08);\n    color: #fff;\n}\n.ytc-quality-btn.active {\n    background: #f1f1f1 !important;\n    color: #0f0f0f !important;\n    font-weight: 600;\n    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);\n}\n\nhtml[dark] .ytc-quality-btn {\n    color: #aaa;\n    background: transparent;\n}\nhtml[dark] .ytc-quality-btn:hover {\n    background: rgba(255, 255, 255, 0.08);\n    color: #fff;\n}\nhtml[dark] .ytc-quality-btn.active {\n    background: #f1f1f1 !important;\n    color: #0f0f0f !important;\n    font-weight: 600;\n}\n\nhtml:not([dark]) .ytc-quality-btn {\n    color: #606060;\n    background: transparent;\n}\nhtml:not([dark]) .ytc-quality-btn:hover {\n    background: rgba(0, 0, 0, 0.06);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-quality-btn.active {\n    background: #0f0f0f !important;\n    color: #ffffff !important;\n    font-weight: 600;\n    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);\n}\n\n/* Trạng thái vô hiệu hóa của Live Chat row khi video không hỗ trợ chat */\n#ytc-row-chatoverlay.ytc-disabled {\n    opacity: 0.35 !important;\n    pointer-events: none !important;\n    cursor: not-allowed !important;\n}\n/* --------------------------------------------------------------------------\n   FLOATING DROPDOWN MENU (NGÔN NGỮ GIAO DIỆN NỔI TỰ DO NGOÀI KHUNG)\n   -------------------------------------------------------------------------- */\n.ytc-item-lang {\n    position: relative;\n}\n\n.ytc-dropdown {\n    position: relative;\n    user-select: none;\n}\n\n.ytc-dropdown-trigger {\n    display: inline-flex;\n    align-items: center;\n    gap: 6px;\n    padding: 5px 10px;\n    background: rgba(255, 255, 255, 0.08);\n    border: 1px solid rgba(255, 255, 255, 0.14);\n    border-radius: 8px;\n    color: var(--yt-spec-text-primary, #f1f1f1);\n    font-size: 12px;\n    font-weight: 500;\n    font-family: inherit;\n    cursor: pointer;\n    transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n    max-width: 175px;\n    outline: none;\n    user-select: none;\n}\n.ytc-dropdown-trigger:hover {\n    background: rgba(255, 255, 255, 0.12);\n    border-color: rgba(255, 255, 255, 0.25);\n    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);\n}\n.ytc-dropdown-trigger[aria-expanded="true"] {\n    border-color: #3ea6ff;\n    box-shadow: 0 0 0 2px rgba(62, 166, 255, 0.25);\n}\n#ytc-lang-current-label {\n    overflow: hidden;\n    text-overflow: ellipsis;\n    white-space: nowrap;\n    max-width: 120px;\n}\n.ytc-dropdown-arrow {\n    font-size: 9px;\n    opacity: 0.7;\n    transition: transform 0.2s ease;\n    user-select: none;\n}\n.ytc-dropdown-trigger[aria-expanded="true"] .ytc-dropdown-arrow {\n    transform: rotate(180deg);\n}\n\n/* Floating Menu gắn trực tiếp vào body/documentElement, không bị overflow-y cắt */\n#ytc-lang-menu,\n.ytc-floating-dropdown-menu {\n    position: fixed;\n    display: none;\n    flex-direction: column;\n    min-width: 140px;\n    max-width: 280px;\n    max-height: 240px;\n    overflow-y: auto;\n    background: rgba(36, 36, 36, 0.98);\n    backdrop-filter: blur(20px);\n    -webkit-backdrop-filter: blur(20px);\n    border: 1px solid rgba(255, 255, 255, 0.16);\n    border-radius: 10px;\n    box-shadow: 0 10px 32px rgba(0, 0, 0, 0.7);\n    padding: 6px;\n    gap: 2px;\n    z-index: 10000000;\n    user-select: none;\n}\n#ytc-lang-menu.open,\n.ytc-floating-dropdown-menu.open {\n    display: flex;\n    animation: ytc-lang-pop 0.18s cubic-bezier(0.16, 1, 0.3, 1);\n}\n@keyframes ytc-lang-pop {\n    0% {\n        opacity: 0;\n        transform: translateY(-4px) scale(0.97);\n    }\n    100% {\n        opacity: 1;\n        transform: translateY(0) scale(1);\n    }\n}\n\n#ytc-lang-menu::-webkit-scrollbar,\n.ytc-floating-dropdown-menu::-webkit-scrollbar {\n    width: 4px;\n}\n#ytc-lang-menu::-webkit-scrollbar-thumb,\n.ytc-floating-dropdown-menu::-webkit-scrollbar-thumb {\n    background: rgba(255, 255, 255, 0.22);\n    border-radius: 2px;\n}\n\n#ytc-lang-menu .ytc-dropdown-item,\n.ytc-floating-dropdown-menu .ytc-dropdown-item {\n    display: flex;\n    align-items: center;\n    flex-shrink: 0;\n    min-height: 28px;\n    padding: 6px 10px;\n    box-sizing: border-box;\n    border-radius: 6px;\n    font-size: 12px;\n    font-weight: 500;\n    color: var(--yt-spec-text-primary, #f1f1f1);\n    cursor: pointer;\n    transition: background 0.15s ease, color 0.15s ease;\n    white-space: nowrap;\n    overflow: hidden;\n    text-overflow: ellipsis;\n}\n#ytc-lang-menu .ytc-dropdown-item:hover,\n.ytc-floating-dropdown-menu .ytc-dropdown-item:hover {\n    background: rgba(255, 255, 255, 0.08);\n}\n#ytc-lang-menu .ytc-dropdown-item.active,\n.ytc-floating-dropdown-menu .ytc-dropdown-item.active {\n    background: rgba(62, 166, 255, 0.16);\n    color: #3ea6ff;\n    font-weight: 600;\n}\n\n/* Light theme */\nhtml:not([dark]) .ytc-dropdown-trigger {\n    background: #ffffff;\n    border-color: rgba(0, 0, 0, 0.15);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-dropdown-trigger:hover {\n    background: #f8f8f8;\n    border-color: rgba(0, 0, 0, 0.25);\n    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) #ytc-lang-menu,\nhtml:not([dark]) .ytc-floating-dropdown-menu {\n    background: rgba(255, 255, 255, 0.98);\n    border-color: rgba(0, 0, 0, 0.14);\n    box-shadow: 0 10px 32px rgba(0, 0, 0, 0.18);\n}\nhtml:not([dark]) #ytc-lang-menu::-webkit-scrollbar-thumb,\nhtml:not([dark]) .ytc-floating-dropdown-menu::-webkit-scrollbar-thumb {\n    background: rgba(0, 0, 0, 0.2);\n}\nhtml:not([dark]) #ytc-lang-menu .ytc-dropdown-item,\nhtml:not([dark]) .ytc-floating-dropdown-menu .ytc-dropdown-item {\n    color: #0f0f0f;\n}\nhtml:not([dark]) #ytc-lang-menu .ytc-dropdown-item:hover,\nhtml:not([dark]) .ytc-floating-dropdown-menu .ytc-dropdown-item:hover {\n    background: rgba(0, 0, 0, 0.05);\n}\nhtml:not([dark]) #ytc-lang-menu .ytc-dropdown-item.active,\nhtml:not([dark]) .ytc-floating-dropdown-menu .ytc-dropdown-item.active {\n    background: rgba(6, 95, 212, 0.08);\n    color: #065fd4;\n}\n\n\n#ytc-row-chatoverlay.ytc-disabled .ytc-mode-btn.active {\n    background: rgba(255, 255, 255, 0.12) !important;\n    color: rgba(255, 255, 255, 0.45) !important;\n    box-shadow: none !important;\n}\nhtml:not([dark]) #ytc-row-chatoverlay.ytc-disabled .ytc-mode-btn.active {\n    background: rgba(0, 0, 0, 0.08) !important;\n    color: rgba(0, 0, 0, 0.38) !important;\n    box-shadow: none !important;\n}\n\nhtml:not([dark]) .ytc-item:hover {\n    background: rgba(0, 0, 0, 0.05);\n}\nhtml:not([dark]) .ytc-divider {\n    background: rgba(0, 0, 0, 0.08);\n}\nhtml:not([dark]) .ytc-slider {\n    background-color: #b0b0b0;\n}\nhtml:not([dark]) .ytc-slider:before {\n    background-color: #ffffff;\n}\nhtml:not([dark]) .ytc-switch input:checked + .ytc-slider {\n    background-color: #065fd4;\n}\n\n/* --------------------------------------------------------------------------\n   CHAT OVERLAY TRÊN VIDEO (DANMAKU & STREAMER BOX)\n   -------------------------------------------------------------------------- */\n#ytc-danmaku-container {\n    position: absolute;\n    inset: 0;\n    width: 100% !important;\n    height: 100% !important;\n    pointer-events: none;\n    overflow: hidden;\n    z-index: 35 !important;\n    container-type: size;\n    transition: opacity 0.3s ease;\n    display: none;\n}\n\n.ytc-danmaku-item {\n    position: absolute;\n    left: 100%;\n    white-space: nowrap;\n    font-family: "YouTube Noto", Roboto, Arial, sans-serif !important;\n    font-weight: 700;\n    font-size: 18px;\n    line-height: 1.3;\n    color: #ffffff;\n    text-shadow:\n        1px 1px 2px #000,\n        -1px -1px 2px #000,\n        1px -1px 2px #000,\n        -1px 1px 2px #000,\n        0 0 4px #000;\n    will-change: transform;\n    animation: ytc-danmaku-slide 8.5s linear forwards;\n    display: flex;\n    align-items: center;\n    gap: 6px;\n    pointer-events: none;\n}\n\n@keyframes ytc-danmaku-slide {\n    from {\n        transform: translateX(0);\n    }\n    to {\n        transform: translateX(calc(-100% - 100cqi));\n    }\n}\n\n@supports not (container-type: inline-size) {\n    @keyframes ytc-danmaku-slide {\n        from {\n            transform: translateX(0);\n        }\n        to {\n            transform: translateX(calc(-100% - 100vw));\n        }\n    }\n}\n\n.ytc-chat-author {\n    color: #9ab4c7;\n    font-weight: 600;\n    flex-shrink: 0;\n}\n.ytc-chat-author.mod,\n.ytc-chat-text.mod {\n    color: #3ea6ff !important;\n}\n.ytc-chat-author.member,\n.ytc-chat-text.member {\n    color: #2ba640 !important;\n}\n.ytc-chat-author.owner,\n.ytc-chat-text.owner {\n    color: #ffd600 !important;\n}\n\n.ytc-chat-text {\n    color: #ffffff !important;\n    font-weight: 500;\n}\n\n.ytc-danmaku-item img,\n.ytc-danmaku-item .ytc-chat-text img,\n.ytc-danmaku-item img.emoji,\n.ytc-danmaku-item img.yt-emoji,\n.ytc-danmaku-item .emoji {\n    max-height: 22px !important;\n    max-width: 28px !important;\n    width: auto !important;\n    height: auto !important;\n    vertical-align: -3px !important;\n    margin: 0 2px !important;\n    display: inline-block !important;\n    object-fit: contain !important;\n}\n\n/* ĐIỀU KHIỂN HIỂN THỊ THEO TRẠNG THÁI CONFIG */\nhtml[data-ytc-chat="danmaku"] #ytc-danmaku-container,\nbody[data-ytc-chat="danmaku"] #ytc-danmaku-container {\n    display: block !important;\n}\n\nhtml[data-ytc-chat="streamer"] #ytc-streamer-box,\nbody[data-ytc-chat="streamer"] #ytc-streamer-box {\n    display: flex !important;\n}\n\nhtml[data-ytc-chat="off"] #ytc-danmaku-container,\nbody[data-ytc-chat="off"] #ytc-danmaku-container,\nhtml[data-ytc-chat="streamer"] #ytc-danmaku-container,\nbody[data-ytc-chat="streamer"] #ytc-danmaku-container {\n    display: none !important;\n}\n\nhtml[data-ytc-chat="off"] #ytc-streamer-box,\nbody[data-ytc-chat="off"] #ytc-streamer-box,\nhtml[data-ytc-chat="danmaku"] #ytc-streamer-box,\nbody[data-ytc-chat="danmaku"] #ytc-streamer-box {\n    display: none !important;\n}\n\n/* ==========================================================================\n   TAB PHỤ ĐỀ (DỊCH FULL VIDEO, LIVE & LỒNG TIẾNG)\n   ========================================================================== */\n.ytc-sub-card {\n    display: flex;\n    flex-direction: column;\n    gap: 8px;\n    padding: 10px;\n    border-radius: 10px;\n    background: rgba(255, 255, 255, 0.04);\n    border: 1px solid rgba(255, 255, 255, 0.08);\n    margin: 2px 0 4px;\n}\nhtml:not([dark]) .ytc-sub-card {\n    background: rgba(0, 0, 0, 0.03);\n    border-color: rgba(0, 0, 0, 0.08);\n}\n.ytc-sub-field {\n    display: flex;\n    flex-direction: column;\n    gap: 4px;\n}\n.ytc-sub-label {\n    font-size: 11.5px;\n    color: #aaa;\n    font-weight: 500;\n}\nhtml:not([dark]) .ytc-sub-label {\n    color: #606060;\n}\n.ytc-sub-select {\n    width: 100%;\n    padding: 6px 8px;\n    border-radius: 7px;\n    background: rgba(255, 255, 255, 0.08);\n    border: 1px solid rgba(255, 255, 255, 0.12);\n    color: #f1f1f1;\n    font-size: 12px;\n    outline: none;\n    cursor: pointer;\n}\n.ytc-sub-select option {\n    background: #212121;\n    color: #f1f1f1;\n}\nhtml:not([dark]) .ytc-sub-select {\n    background: #fff;\n    border-color: rgba(0, 0, 0, 0.16);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-sub-select option {\n    background: #fff;\n    color: #0f0f0f;\n}\n.ytc-sub-actions {\n    display: flex;\n    gap: 6px;\n}\n.ytc-sub-primary-btn {\n    flex: 1;\n    padding: 7px 10px;\n    border-radius: 7px;\n    border: none;\n    background: #3ea6ff;\n    color: #0f0f0f;\n    font-size: 12px;\n    font-weight: 600;\n    cursor: pointer;\n    transition: opacity 0.15s ease;\n}\n.ytc-sub-primary-btn:hover {\n    opacity: 0.9;\n}\n.ytc-sub-primary-btn:disabled {\n    opacity: 0.55;\n    cursor: not-allowed;\n}\n.ytc-sub-primary-btn.is-ready {\n    background: #2ea043;\n    color: #fff;\n}\n.ytc-sub-primary-btn.is-error {\n    background: #e53935;\n    color: #fff;\n}\n.ytc-sub-stop-btn {\n    padding: 7px 12px;\n    border-radius: 7px;\n    border: 1px solid rgba(255, 255, 255, 0.14);\n    background: rgba(255, 255, 255, 0.06);\n    color: #f1f1f1;\n    font-size: 12px;\n    font-weight: 500;\n    cursor: pointer;\n}\nhtml:not([dark]) .ytc-sub-stop-btn {\n    background: rgba(0, 0, 0, 0.05);\n    border-color: rgba(0, 0, 0, 0.15);\n    color: #0f0f0f;\n}\n.ytc-sub-status {\n    font-size: 11px;\n    color: #aaa;\n    line-height: 1.4;\n}\n.ytc-sub-status.is-ready {\n    color: #3fb950;\n}\n.ytc-sub-status.is-error {\n    color: #ff6b6b;\n}\n.ytc-sub-mode-btn {\n    padding: 4px 7px;\n    border: none;\n    border-radius: 5px;\n    background: transparent;\n    color: #aaa;\n    font-size: 11px;\n    font-weight: 500;\n    cursor: pointer;\n}\n.ytc-sub-mode-btn.active {\n    background: #3ea6ff;\n    color: #0f0f0f;\n    font-weight: 600;\n}\n\n.ytc-sub-card.ytc-disabled,\n#ytc-row-sub-mode.ytc-disabled {\n    opacity: 0.42 !important;\n    pointer-events: none !important;\n    user-select: none;\n}\n.ytc-sub-dropdown-trigger {\n    width: 100%;\n    max-width: none !important;\n    justify-content: space-between !important;\n    padding: 6px 10px !important;\n}\n.ytc-sub-dropdown-label {\n    overflow: hidden;\n    text-overflow: ellipsis;\n    white-space: nowrap;\n}\n.ytc-dropdown-trigger.ytc-dropdown-single {\n    cursor: default !important;\n    opacity: 0.85;\n    pointer-events: none;\n}\n.ytc-dropdown-trigger.ytc-dropdown-single .ytc-dropdown-arrow {\n    display: none !important;\n}\n.ytc-sub-status:empty {\n    display: none;\n}\n.ytc-sub-overlay {\n    position: absolute !important;\n    inset: 0 !important;\n    pointer-events: none !important;\n    z-index: 41 !important;\n    container-type: size !important;\n}\n.ytc-sub-overlay .ytc-sub-window {\n    position: absolute !important;\n    left: 0 !important;\n    right: 0 !important;\n    margin-left: auto !important;\n    margin-right: auto !important;\n    width: fit-content !important;\n    max-width: 88% !important;\n    text-align: center !important;\n    line-height: normal !important;\n    pointer-events: none !important;\n    overflow: hidden !important;\n    cursor: default !important;\n}\n.ytc-sub-overlay .ytc-sub-window.ytc-sub-progressive {\n    max-width: 88% !important;\n    text-align: left !important;\n}\n.ytc-sub-overlay .ytc-sub-window .captions-text {\n    will-change: transform;\n}\n.ytc-sub-overlay .ytc-sub-seg {\n    border-radius: 0 !important;\n    padding: 0 0.25em !important;\n}\n@supports (container-type: size) {\n    .ytc-sub-overlay .ytc-sub-seg {\n        font-size: calc(max(14px, min(4.2cqh, 2.5cqw)) * var(--ytc-sub-font-scale, 1)) !important;\n    }\n    .ytc-sub-overlay .ytc-sub-orig-line .ytc-sub-seg {\n        font-size: calc(max(12px, min(3.4cqh, 2.05cqw)) * var(--ytc-sub-font-scale, 1)) !important;\n    }\n}\n.ytc-sub-overlay .ytc-sub-orig-line {\n    margin-bottom: 1px !important;\n}\n\n/* Khi đang hiển thị phụ đề dịch: ẩn trực quan phụ đề gốc, giữ layout để đọc live style theo cài đặt YouTube */\n#movie_player.ytc-sub-override-native .ytp-caption-window-container:not(.ytc-sub-overlay),\n#movie_player .ytp-caption-window-container.ytc-sub-override-native:not(.ytc-sub-overlay) .caption-window:not(.ytc-sub-window) {\n    opacity: 0 !important;\n    visibility: hidden !important;\n    pointer-events: none !important;\n}\n\n/* Hàng nạp file phụ đề ngoài gọn gàng: ô chọn/thả nhỏ bên trái + Bật/Tắt xanh dương/xám bên phải */\n.ytc-sub-file-row {\n    gap: 8px;\n}\n.ytc-sub-file-row.ytc-disabled {\n    opacity: 0.42 !important;\n    pointer-events: none !important;\n}\n.ytc-sub-file-picker {\n    flex: 1;\n    min-width: 0;\n    height: 28px;\n    display: flex;\n    align-items: center;\n    gap: 6px;\n    padding: 0 9px;\n    border-radius: 7px;\n    border: 1px dashed rgba(255, 255, 255, 0.22);\n    background: rgba(255, 255, 255, 0.04);\n    color: #ccc;\n    font-size: 11.5px;\n    cursor: pointer;\n    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;\n    user-select: none;\n    box-sizing: border-box;\n}\n.ytc-sub-file-picker svg {\n    width: 15px !important;\n    height: 15px !important;\n    fill: currentColor !important;\n    flex-shrink: 0 !important;\n}\n.ytc-sub-file-picker:hover,\n.ytc-sub-file-picker.is-dragover {\n    border-color: #3ea6ff;\n    background: rgba(62, 166, 255, 0.1);\n    color: #fff;\n}\n.ytc-sub-file-picker.has-file {\n    border-style: solid;\n    border-color: rgba(62, 166, 255, 0.45);\n    background: rgba(62, 166, 255, 0.08);\n    color: #f1f1f1;\n}\n.ytc-sub-file-picker.is-error {\n    border-color: rgba(229, 57, 53, 0.75);\n    background: rgba(229, 57, 53, 0.1);\n    color: #ff8a80;\n}\n.ytc-sub-file-name {\n    min-width: 0;\n    overflow: hidden;\n    text-overflow: ellipsis;\n    white-space: nowrap;\n}\n.ytc-sub-file-toggle {\n    flex-shrink: 0;\n}\n.ytc-sub-file-toggle-btn {\n    padding: 4px 10px;\n    border: none;\n    border-radius: 5px;\n    font-size: 11px;\n    font-weight: 600;\n    cursor: pointer;\n    transition: opacity 0.15s ease, background 0.15s ease, color 0.15s ease;\n    white-space: nowrap;\n}\n.ytc-sub-file-toggle-btn:disabled {\n    opacity: 0.45;\n    cursor: not-allowed;\n}\n.ytc-sub-file-toggle-btn.is-on {\n    background: rgba(62, 166, 255, 0.18);\n    color: #3ea6ff;\n}\n.ytc-sub-file-toggle-btn.is-on.active {\n    background: #3ea6ff;\n    color: #0f0f0f;\n}\n.ytc-sub-file-toggle-btn.is-off {\n    background: rgba(255, 255, 255, 0.08);\n    color: #b5b5b5;\n}\n.ytc-sub-file-toggle-btn.is-off.active {\n    background: #525252;\n    color: #ffffff;\n}\n.ytc-sub-file-input {\n    display: none !important;\n}\nhtml:not([dark]) .ytc-sub-file-picker {\n    border-color: rgba(0, 0, 0, 0.22);\n    background: rgba(0, 0, 0, 0.03);\n    color: #444;\n}\nhtml:not([dark]) .ytc-sub-file-picker:hover,\nhtml:not([dark]) .ytc-sub-file-picker.is-dragover {\n    border-color: #065fd4;\n    background: rgba(6, 95, 212, 0.08);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-sub-file-picker.has-file {\n    border-color: rgba(6, 95, 212, 0.45);\n    background: rgba(6, 95, 212, 0.06);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-sub-file-toggle-btn.is-on {\n    background: rgba(6, 95, 212, 0.14);\n    color: #065fd4;\n}\nhtml:not([dark]) .ytc-sub-file-toggle-btn.is-on.active {\n    background: #065fd4;\n    color: #ffffff;\n}\nhtml:not([dark]) .ytc-sub-file-toggle-btn.is-off {\n    background: rgba(0, 0, 0, 0.06);\n    color: #555;\n}\nhtml:not([dark]) .ytc-sub-file-toggle-btn.is-off.active {\n    background: #666;\n    color: #ffffff;\n}\n\n/* ==========================================================================\n   QUẢN LÝ KHUNG LIVE CHAT GỐC KHI BẬT OVERLAY\n   - Nếu Chat gốc BẬT: Giữ nguyên cho người dùng chat và hiển thị tự nhiên.\n   - Nếu Chat gốc TẮT (mặc định tắt hoặc người dùng ẩn):\n     + Chưa phóng to: Ẩn gọn off-screen để script lấy data ngầm.\n     + Phóng to Fullscreen: Ẩn triệt để panel bên phải & PHÓNG TO KHUNG VIDEO 100% FULL MÀN HÌNH.\n   ========================================================================== */\n\n/* 1. Giao diện thường & Toàn màn hình:\n   Để YouTube tự quản lý bảng Live Chat / Bình luận / Mô tả gốc hoàn toàn tự nhiên.\n   Script không bao giờ ẩn #panels-full-bleed-container hay ép display:none lên #chatframe để tránh khung đen khi Fullscreen. */\n\n\n\n/* Đảm bảo nút Live Chat trên thanh điều khiển YouTube player luôn bấm được */\n.ytp-live-chat-button,\n.ytp-chat-button,\n#chat-container [aria-label*="chat" i],\nytd-live-chat-frame [aria-label*="chat" i] {\n    pointer-events: auto !important;\n    cursor: pointer !important;\n}\n\n\n/* ==========================================================================\n   TÍNH NĂNG ẨN BIỂU TƯỢNG CẢM XÚC TRONG LIVE CHAT (hideChatEmojis)\n   - Ẩn hoàn toàn thẻ ảnh emoji/sticker trong khung chat gốc\n   - Ẩn hoàn toàn các bình luận chỉ chứa icon/emoji không có chữ\n   ========================================================================== */\nhtml.ytc-hide-chat-emojis img.emoji,\nbody.ytc-hide-chat-emojis img.emoji,\nhtml.ytc-hide-chat-emojis img.yt-emoji,\nbody.ytc-hide-chat-emojis img.yt-emoji,\nhtml.ytc-hide-chat-emojis .emoji,\nbody.ytc-hide-chat-emojis .emoji,\nhtml.ytc-hide-chat-emojis yt-live-chat-paid-sticker-renderer,\nbody.ytc-hide-chat-emojis yt-live-chat-paid-sticker-renderer {\n    display: none !important;\n}\n\nhtml.ytc-hide-chat-emojis .ytc-emoji-only-msg,\nbody.ytc-hide-chat-emojis .ytc-emoji-only-msg {\n    display: none !important;\n}\n\n/* ==========================================================================\n   SPONSORBLOCK TIMELINE MARKERS (VẠCH VÀNG TRÊN THANH TUA VIDEO)\n   ========================================================================== */\n#movie_player .ytp-progress-bar .ytc-sb-bar {\n    position: absolute !important;\n    left: 0 !important;\n    right: 0 !important;\n    bottom: 0 !important;\n    width: 100% !important;\n    height: 100% !important;\n    pointer-events: none !important;\n    z-index: 39 !important;\n    transform-origin: center bottom !important;\n    transform: scaleY(0.6) !important;\n    transition: transform 0.1s cubic-bezier(0.4, 0, 1, 1) !important;\n    overflow: hidden !important;\n}\n\n#movie_player .ytp-progress-bar-container:hover .ytc-sb-bar,\n#movie_player.ytp-delhi-modern.ytp-progress-bar-hover .ytp-progress-bar-container .ytc-sb-bar,\n#movie_player .ytp-drag .ytc-sb-bar {\n    transform: scaleY(1) !important;\n}\n\n#movie_player .ytc-sb-segment {\n    position: absolute !important;\n    top: 0 !important;\n    bottom: 0 !important;\n    height: 100% !important;\n    background: #ffd600 !important;\n    box-shadow: 0 0 4px rgba(255, 214, 0, 0.55) !important;\n    border-radius: 1px !important;\n    pointer-events: none !important;\n}\n\n/* Trạng thái disabled cho các mục không hỗ trợ trong menu */\n.ytc-item.ytc-disabled {\n    opacity: 0.55;\n}\n\n.ytc-item.ytc-disabled .ytc-mode-btn:not([data-overlay="off"]) {\n    cursor: not-allowed !important;\n    opacity: 0.45;\n    pointer-events: auto !important;\n}\n\n\n\n/* KHUNG LIVE CHAT BOX (NỀN TRONG SUỐT HUD OVERLAY CHO STREAMER) */\n#ytc-streamer-box {\n    position: absolute;\n    width: 320px;\n    min-height: 120px;\n    max-height: 80%;\n    background: transparent !important;\n    backdrop-filter: none !important;\n    border: none !important;\n    box-shadow: none !important;\n    border-radius: 6px;\n    z-index: 38 !important;\n    overflow: hidden;\n    display: flex;\n    flex-direction: column;\n    pointer-events: auto;\n    box-sizing: border-box;\n    transition: background-color 0.2s ease, box-shadow 0.2s ease, border 0.2s ease;\n    user-select: none;\n}\n\n#ytc-streamer-box.ytc-dragging {\n    transition: none !important;\n    will-change: left, top;\n    user-select: none !important;\n}\n\n#ytc-streamer-box:hover,\n#ytc-streamer-box.ytc-box-initial,\n#ytc-streamer-box.ytc-dragging {\n    background: rgba(0, 0, 0, 0.45) !important;\n    backdrop-filter: blur(4px) !important;\n    border: 1px dashed rgba(255, 255, 255, 0.35) !important;\n    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6) !important;\n}\n\n.ytc-box-header {\n    height: 24px;\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    padding: 2px 6px;\n    background: rgba(0, 0, 0, 0.75);\n    color: #eee;\n    font-size: 11px;\n    font-weight: 600;\n    cursor: move;\n    opacity: 0;\n    pointer-events: none;\n    transition: opacity 0.2s ease;\n    flex-shrink: 0;\n    border-top-left-radius: 6px;\n    border-top-right-radius: 6px;\n}\n\n.ytc-box-title {\n    display: flex;\n    align-items: center;\n    gap: 5px;\n    font-size: 11px;\n    font-weight: 600;\n    color: #fff;\n    user-select: none;\n    letter-spacing: 0.2px;\n}\n\n.ytc-box-title svg {\n    flex-shrink: 0;\n    opacity: 0.9;\n}\n\n.ytc-box-close {\n    background: transparent !important;\n    border: none !important;\n    color: rgba(255, 255, 255, 0.7) !important;\n    cursor: pointer !important;\n    width: 20px !important;\n    height: 20px !important;\n    padding: 0 !important;\n    margin: 0 !important;\n    border-radius: 4px !important;\n    display: flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    transition: background 0.15s ease, color 0.15s ease !important;\n    outline: none !important;\n    box-shadow: none !important;\n}\n\n.ytc-box-close:hover {\n    background: rgba(255, 255, 255, 0.2) !important;\n    color: #fff !important;\n}\n\n.ytc-box-close svg {\n    display: block;\n}\n\n#ytc-streamer-box:hover .ytc-box-header,\n#ytc-streamer-box.ytc-box-initial .ytc-box-header,\n#ytc-streamer-box.ytc-dragging .ytc-box-header {\n    opacity: 1 !important;\n    pointer-events: auto !important;\n}\n\n#ytc-streamer-box:hover .ytc-box-resize,\n#ytc-streamer-box.ytc-box-initial .ytc-box-resize,\n#ytc-streamer-box.ytc-dragging .ytc-box-resize {\n    opacity: 1 !important;\n    pointer-events: auto !important;\n}\n\n.ytc-box-messages {\n    flex: 1;\n    overflow-y: hidden;\n    display: flex;\n    flex-direction: column;\n    justify-content: flex-end;\n    gap: 3px;\n    padding: 2px 4px;\n    pointer-events: none;\n}\n\n.ytc-box-item {\n    display: flex;\n    align-items: flex-start;\n    flex-shrink: 0 !important;\n    flex-grow: 0 !important;\n    width: 100%;\n    box-sizing: border-box;\n    height: auto !important;\n    min-height: min-content !important;\n    gap: 3px;\n    font-size: 10px;\n    line-height: 1.35;\n    color: #fff;\n    text-shadow:\n        1px 1px 2px #000,\n        -1px -1px 2px #000,\n        1px -1px 2px #000,\n        -1px 1px 2px #000,\n        0 0 3px #000;\n    animation: ytc-fade-in 0.12s ease-out;\n    word-break: break-word;\n    overflow-wrap: break-word;\n}\n\n.ytc-box-avatar {\n    width: 10px;\n    height: 10px;\n    border-radius: 50%;\n    flex-shrink: 0;\n    margin-top: 2px;\n}\n\n.ytc-box-content {\n    flex: 1;\n    min-width: 0;\n    word-break: break-word;\n    overflow-wrap: break-word;\n    line-height: 1.35;\n}\n\n#ytc-streamer-box .ytc-chat-author {\n    color: #b5b5b5 !important;\n    font-weight: 700 !important;\n    flex-shrink: 0;\n}\n#ytc-streamer-box .ytc-chat-author.mod {\n    color: #3ea6ff !important;\n    font-weight: 700 !important;\n}\n#ytc-streamer-box .ytc-chat-author.member {\n    color: #2ba640 !important;\n    font-weight: 700 !important;\n}\n#ytc-streamer-box .ytc-chat-author.owner {\n    color: #ffd600 !important;\n    font-weight: 700 !important;\n}\n\n#ytc-streamer-box .ytc-chat-text {\n    color: #ffffff !important;\n    font-weight: 700 !important;\n}\n\n/* THU NHỎ ICON EMOJI VÀ BADGE BẰNG CỠ CHỮ CHỈ ÁP DỤNG CHO KHUNG NỔI STREAMER */\n#ytc-streamer-box .ytc-box-content img,\n#ytc-streamer-box .ytc-box-item img,\n#ytc-streamer-box img.emoji,\n#ytc-streamer-box img.yt-emoji,\n#ytc-streamer-box .emoji {\n    max-height: 10px !important;\n    width: auto !important;\n    max-width: 12px !important;\n    height: auto !important;\n    vertical-align: -1px !important;\n    display: inline-block !important;\n    object-fit: contain !important;\n    margin: 0 1px !important;\n}\n\n.ytc-box-badge {\n    display: inline-flex;\n    align-items: center;\n    vertical-align: -1px;\n    margin: 0 2px;\n}\n.ytc-box-badge.ytc-badge-mod,\n.ytc-box-badge.ytc-badge-owner {\n    display: inline-flex !important;\n    align-items: center !important;\n    justify-content: center !important;\n    vertical-align: -1px !important;\n    margin: 0 1px !important;\n}\n.ytc-box-badge svg.ytc-mod-icon,\n.ytc-badge-mod,\n.ytc-mod-icon {\n    display: inline-block !important;\n    width: 10px !important;\n    height: 10px !important;\n    fill: #3ea6ff !important;\n    vertical-align: -1px !important;\n}\n.ytc-box-badge svg.ytc-owner-icon,\n.ytc-badge-owner,\n.ytc-owner-icon {\n    display: inline-block !important;\n    width: 10px !important;\n    height: 10px !important;\n    fill: #ffd600 !important;\n    vertical-align: -1px !important;\n}\n.ytc-box-badge img {\n    width: 10px !important;\n    height: 10px !important;\n    max-width: 10px !important;\n    max-height: 10px !important;\n    display: inline-block !important;\n    vertical-align: -1px !important;\n    object-fit: contain !important;\n}\n\n.ytc-box-resize {\n    position: absolute;\n    right: 2px;\n    bottom: 2px;\n    width: 10px;\n    height: 10px;\n    cursor: nwse-resize;\n    opacity: 0;\n    pointer-events: none;\n    transition: opacity 0.2s ease;\n    border-right: 2px solid rgba(255, 255, 255, 0.6);\n    border-bottom: 2px solid rgba(255, 255, 255, 0.6);\n}\n\n#ytc-streamer-box:hover .ytc-box-resize,\n#ytc-streamer-box.ytc-box-initial .ytc-box-resize {\n    opacity: 1;\n    pointer-events: auto;\n}\n\n/* HIỆU ỨNG XUẤT HIỆN MƯỢT MÀ, KHÔNG DÙNG TRANSLATE-Y GÂY GIẬT LAG KHUNG HÌNH */\n@keyframes ytc-fade-in {\n    from { opacity: 0; }\n    to { opacity: 1; }\n}\n\n/* TỰ ĐỘNG CÂN ĐỐI TỶ LỆ KÍCH THƯỚC CHỮ KHI PHÓNG TO TOÀN MÀN HÌNH (FULLSCREEN / ZOOM) */\n.ytp-fullscreen .ytc-danmaku-item {\n    font-size: 25px !important;\n}\n.ytp-fullscreen .ytc-danmaku-item img,\n.ytp-fullscreen .ytc-danmaku-item .ytc-chat-text img,\n.ytp-fullscreen .ytc-danmaku-item img.emoji,\n.ytp-fullscreen .ytc-danmaku-item img.yt-emoji,\n.ytp-fullscreen .ytc-danmaku-item .emoji {\n    max-height: 28px !important;\n    max-width: 36px !important;\n    vertical-align: -4px !important;\n}\n\n/* ==========================================================================\n   ONBOARDING TOOLTIP KHI CÀI ĐẶT LẦN ĐẦU (FIRST-TIME USER EXPERIENCE)\n   ========================================================================== */\n#ytc-onboarding-tip {\n    position: fixed;\n    z-index: 100000;\n    width: 280px;\n    background: #18181b;\n    border: 1px solid rgba(255, 0, 51, 0.6);\n    border-radius: 10px;\n    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.7);\n    color: #fff;\n    padding: 12px 14px;\n    font-family: Roboto, Arial, sans-serif;\n    user-select: none;\n    box-sizing: border-box;\n    animation: ytc-fade-in 0.12s ease-out;\n}\n\n.ytc-onboarding-arrow {\n    position: absolute;\n    top: -6px;\n    right: 18px;\n    width: 10px;\n    height: 10px;\n    background: #18181b;\n    border-left: 1px solid rgba(255, 0, 51, 0.6);\n    border-top: 1px solid rgba(255, 0, 51, 0.6);\n    transform: rotate(45deg);\n}\n\n.ytc-onboarding-header {\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    margin-bottom: 6px;\n}\n\n.ytc-onboarding-badge {\n    font-size: 10px;\n    font-weight: 700;\n    background: #ff0033;\n    color: #fff;\n    padding: 2px 6px;\n    border-radius: 4px;\n    letter-spacing: 0.5px;\n}\n\n.ytc-onboarding-close {\n    background: transparent;\n    border: none;\n    color: #aaa;\n    font-size: 13px;\n    cursor: pointer;\n    padding: 2px 4px;\n    line-height: 1;\n    border-radius: 4px;\n    transition: color 0.1s;\n}\n.ytc-onboarding-close:hover {\n    color: #fff;\n}\n\n.ytc-onboarding-title {\n    font-size: 13px;\n    font-weight: 700;\n    color: #fff;\n    line-height: 1.35;\n    margin-bottom: 4px;\n}\n\n.ytc-onboarding-desc {\n    font-size: 11.5px;\n    color: #ccc;\n    line-height: 1.4;\n    margin-bottom: 10px;\n}\n\n.ytc-onboarding-footer {\n    display: flex;\n    justify-content: flex-end;\n}\n\n.ytc-onboarding-btn {\n    background: #ff0033;\n    color: #fff;\n    border: none;\n    padding: 5px 14px;\n    font-size: 11.5px;\n    font-weight: 600;\n    border-radius: 6px;\n    cursor: pointer;\n    transition: background-color 0.15s;\n}\n.ytc-onboarding-btn:hover {\n    background: #cc0029;\n}\n\n/* --------------------------------------------------------------------------\n   CHẾ ĐỘ CHỈ PHÁT ÂM THANH (RADIO / AUDIO ONLY)\n   -------------------------------------------------------------------------- */\nhtml.ytc-audio-only #movie_player video,\nbody.ytc-audio-only #movie_player video {\n    opacity: 0 !important;\n    pointer-events: auto !important;\n}\n\n#ytc-audio-only-badge {\n    position: absolute;\n    top: 50%;\n    left: 50%;\n    transform: translate(-50%, -50%);\n    text-align: center;\n    pointer-events: none;\n    user-select: none;\n    z-index: 30;\n    font-family: "YouTube Sans", Roboto, sans-serif;\n    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.95);\n    width: 88%;\n    padding: 0 8px;\n    box-sizing: border-box;\n    container-type: inline-size;\n}\n\n.ytc-audio-badge-title {\n    color: #ffffff;\n    font-size: clamp(12px, 3.4cqi, 26px);\n    font-weight: 600;\n    letter-spacing: 0.3px;\n    line-height: 1.3;\n    word-break: break-word;\n}\n\n.ytc-audio-badge-sub {\n    color: rgba(255, 255, 255, 0.65);\n    font-size: clamp(10px, 2cqi, 16px);\n    font-weight: 400;\n    margin-top: clamp(4px, 0.9cqi, 10px);\n    line-height: 1.35;\n}\n\n#movie_player.ytp-player-minimized .ytc-audio-badge-title,\nytd-miniplayer #ytc-audio-only-badge .ytc-audio-badge-title {\n    font-size: 13px;\n}\n\n#movie_player.ytp-player-minimized .ytc-audio-badge-sub,\nytd-miniplayer #ytc-audio-only-badge .ytc-audio-badge-sub {\n    font-size: 10.5px;\n    margin-top: 4px;\n}\n\n/* --------------------------------------------------------------------------\n   TẮT CHIA ĐOẠN VIDEO (DISABLE CHAPTERS & SEAMLESS PROGRESS BAR / HEATMAP)\n   -------------------------------------------------------------------------- */\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-container,\nbody.ytc-disable-chapters #movie_player .ytp-chapter-container,\nhtml.ytc-disable-chapters #movie_player .ytp-tooltip-progress-bar-pill-title,\nbody.ytc-disable-chapters #movie_player .ytp-tooltip-progress-bar-pill-title,\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-seek-text,\nbody.ytc-disable-chapters #movie_player .ytp-chapter-seek-text,\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-seek-text-legacy,\nbody.ytc-disable-chapters #movie_player .ytp-chapter-seek-text-legacy {\n    display: none !important;\n}\n\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 4px"],\nbody.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 4px"] {\n    margin-right: 0 !important;\n    padding-right: 4px !important;\n    box-sizing: content-box !important;\n}\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 4px"] > .ytp-progress-list,\nbody.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 4px"] > .ytp-progress-list {\n    margin-right: -4px !important;\n}\n\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 3px"],\nbody.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 3px"] {\n    margin-right: 0 !important;\n    padding-right: 3px !important;\n    box-sizing: content-box !important;\n}\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 3px"] > .ytp-progress-list,\nbody.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 3px"] > .ytp-progress-list {\n    margin-right: -3px !important;\n}\n\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 2px"],\nbody.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 2px"] {\n    margin-right: 0 !important;\n    padding-right: 2px !important;\n    box-sizing: content-box !important;\n}\nhtml.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 2px"] > .ytp-progress-list,\nbody.ytc-disable-chapters #movie_player .ytp-chapter-hover-container[style*="margin-right: 2px"] > .ytp-progress-list {\n    margin-right: -2px !important;\n}\n\n/* Chặn nổi bật từng đoạn chapter / từng đoạn sóng heatmap khi di chuột */\nhtml.ytc-disable-chapters #movie_player .ytp-progress-bar-container .ytp-chapter-hover-container.ytp-exp-chapter-hover-effect,\nbody.ytc-disable-chapters #movie_player .ytp-progress-bar-container .ytp-chapter-hover-container.ytp-exp-chapter-hover-effect,\nhtml.ytc-disable-chapters #movie_player .ytp-progress-bar-container .ytp-exp-chapter-hover-container:hover,\nbody.ytc-disable-chapters #movie_player .ytp-progress-bar-container .ytp-exp-chapter-hover-container:hover,\nhtml.ytc-disable-chapters #movie_player.ytp-delhi-modern.ytp-progress-bar-hover .ytp-progress-bar-container .ytp-chapter-hover-container.ytp-exp-chapter-hover-effect,\nbody.ytc-disable-chapters #movie_player.ytp-delhi-modern.ytp-progress-bar-hover .ytp-progress-bar-container .ytp-chapter-hover-container.ytp-exp-chapter-hover-effect,\nhtml.ytc-disable-chapters #movie_player.ytp-player-minimized .ytp-progress-bar-container .ytp-chapter-hover-container.ytp-exp-chapter-hover-effect,\nbody.ytc-disable-chapters #movie_player.ytp-player-minimized .ytp-progress-bar-container .ytp-chapter-hover-container.ytp-exp-chapter-hover-effect {\n    transform: none !important;\n    bottom: 0 !important;\n}\n\nhtml.ytc-disable-chapters #movie_player .ytp-progress-bar-container:hover .ytp-progress-list,\nbody.ytc-disable-chapters #movie_player .ytp-progress-bar-container:hover .ytp-progress-list,\nhtml.ytc-disable-chapters #movie_player.ytp-delhi-modern.ytp-progress-bar-hover .ytp-progress-bar-container .ytp-progress-list,\nbody.ytc-disable-chapters #movie_player.ytp-delhi-modern.ytp-progress-bar-hover .ytp-progress-bar-container .ytp-progress-list,\nhtml.ytc-disable-chapters #movie_player .ytp-drag .ytp-progress-list,\nbody.ytc-disable-chapters #movie_player .ytp-drag .ytp-progress-list {\n    transform: scaleY(1) !important;\n}\n\nhtml.ytc-disable-chapters #movie_player .ytp-heat-map-chapter.ytp-heatmap-hover,\nbody.ytc-disable-chapters #movie_player .ytp-heat-map-chapter.ytp-heatmap-hover,\nhtml.ytc-disable-chapters #movie_player.ytp-big-mode .ytp-heat-map-chapter.ytp-heatmap-hover,\nbody.ytc-disable-chapters #movie_player.ytp-big-mode .ytp-heat-map-chapter.ytp-heatmap-hover {\n    bottom: 0 !important;\n}\n\nhtml.ytc-disable-chapters #movie_player.ytp-progress-bar-snap .ytp-tooltip-bg,\nbody.ytc-disable-chapters #movie_player.ytp-progress-bar-snap .ytp-tooltip-bg {\n    outline: none !important;\n}\n\nhtml.ytc-disable-chapters #movie_player .ytp-heat-map-container.ytc-unified-heatmap-active > .ytp-heat-map-chapter:not(.ytc-unified-heatmap),\nbody.ytc-disable-chapters #movie_player .ytp-heat-map-container.ytc-unified-heatmap-active > .ytp-heat-map-chapter:not(.ytc-unified-heatmap) {\n    display: none !important;\n}\n\n/* --------------------------------------------------------------------------\n   TAB 5: THÔNG TIN, NHÀ PHÁT TRIỂN & ỦNG HỘ\n   -------------------------------------------------------------------------- */\n.ytc-item-text-group {\n    display: flex;\n    flex-direction: column;\n    gap: 2px;\n    text-align: left;\n    min-width: 0;\n}\n.ytc-item-main-text {\n    font-size: 13.5px;\n    font-weight: 500;\n    color: inherit;\n    line-height: 1.2;\n}\n.ytc-item-sub-text {\n    font-size: 11px;\n    color: #888;\n    line-height: 1.2;\n}\nhtml:not([dark]) .ytc-item-sub-text {\n    color: #606060;\n}\n\n.ytc-info-card {\n    background: rgba(255, 255, 255, 0.04);\n    border: 1px solid rgba(255, 255, 255, 0.08);\n    border-radius: 8px;\n    padding: 8px 10px;\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    gap: 8px;\n    margin-top: 4px;\n}\nhtml:not([dark]) .ytc-info-card {\n    background: rgba(0, 0, 0, 0.02);\n    border-color: rgba(0, 0, 0, 0.08);\n}\n.ytc-info-title-wrap {\n    display: flex;\n    align-items: center;\n    gap: 6px;\n    min-width: 0;\n}\n.ytc-info-title {\n    font-weight: 600;\n    font-size: 13.5px;\n    white-space: nowrap;\n}\n.ytc-info-version {\n    display: inline-flex;\n    align-items: center;\n    font-size: 11px;\n    font-weight: 600;\n    color: #ff4e45;\n    background: rgba(255, 78, 69, 0.12);\n    border: 1px solid rgba(255, 78, 69, 0.25);\n    padding: 2px 8px;\n    border-radius: 6px;\n    letter-spacing: 0.5px;\n    user-select: none;\n    white-space: nowrap;\n}\nhtml:not([dark]) .ytc-info-version {\n    color: #cc0000;\n    background: rgba(204, 0, 0, 0.08);\n    border-color: rgba(204, 0, 0, 0.25);\n}\n.ytc-update-btn {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    gap: 5px;\n    padding: 5px 10px;\n    background: rgba(255, 255, 255, 0.08);\n    border: 1px solid rgba(255, 255, 255, 0.12);\n    color: #eee;\n    border-radius: 6px;\n    font-size: 11.5px;\n    font-weight: 500;\n    cursor: pointer;\n    transition: all 0.2s ease;\n    white-space: nowrap;\n    flex-shrink: 0;\n}\n.ytc-update-btn:hover {\n    background: rgba(255, 255, 255, 0.15);\n    color: #fff;\n    border-color: rgba(255, 255, 255, 0.2);\n}\n.ytc-update-btn svg {\n    width: 13px;\n    height: 13px;\n    fill: currentColor;\n    flex-shrink: 0;\n}\n.ytc-update-btn.ytc-btn-loading {\n    opacity: 0.8;\n    cursor: wait;\n}\n.ytc-update-btn.ytc-btn-success {\n    background: rgba(46, 204, 113, 0.15) !important;\n    color: #2ecc71 !important;\n    border-color: rgba(46, 204, 113, 0.35) !important;\n}\nhtml:not([dark]) .ytc-update-btn.ytc-btn-success {\n    background: rgba(39, 174, 96, 0.1) !important;\n    color: #27ae60 !important;\n    border-color: rgba(39, 174, 96, 0.3) !important;\n}\n.ytc-update-btn.ytc-btn-has-update {\n    background: rgba(62, 166, 255, 0.12) !important;\n    color: #3ea6ff !important;\n    border: 1px solid rgba(62, 166, 255, 0.25) !important;\n    cursor: pointer !important;\n}\n.ytc-update-btn.ytc-btn-has-update:hover {\n    background: #3ea6ff !important;\n    color: #0f0f0f !important;\n    border-color: #3ea6ff !important;\n}\nhtml:not([dark]) .ytc-update-btn.ytc-btn-has-update {\n    background: rgba(6, 95, 212, 0.08) !important;\n    color: #065fd4 !important;\n    border-color: rgba(6, 95, 212, 0.25) !important;\n}\nhtml:not([dark]) .ytc-update-btn.ytc-btn-has-update:hover {\n    background: #065fd4 !important;\n    color: #ffffff !important;\n    border-color: #065fd4 !important;\n}\nhtml:not([dark]) .ytc-update-btn {\n    background: rgba(0, 0, 0, 0.05);\n    border-color: rgba(0, 0, 0, 0.1);\n    color: #0f0f0f;\n}\nhtml:not([dark]) .ytc-update-btn:hover {\n    background: rgba(0, 0, 0, 0.1);\n}\n\n/* ==========================================================================\n   HIỆU ỨNG ÁNH SÁNG PHÒNG (AMBIENT LIGHT / AMBILIGHT) TỰ ĐỘNG TỐI ƯU\n   ========================================================================== */\n/* ==========================================================================\n   HIỆU ỨNG ÁNH SÁNG PHÒNG (AMBIENT LIGHT / AMBILIGHT) FULL-SCREEN CINEMA\n   - 4-Border Edge Bleeding: Khung màu ăn khớp 100% mép viền video tiếp giáp\n   - Vertical Glow Columns: Dải màu dọc lan sâu xuống giữa trang (chuẩn Ảnh 4)\n   - Zero Horizontal Scrollbar: Triệt tiêu hoàn toàn thanh cuộn ngang\n   - Masthead Translucent: Trong suốt xuyên thấu ở đỉnh trang, đen lại khi cuộn\n   - OLED Depth Shadow & Glass UI: Giao diện kính mờ sang trọng, video nổi bật\n   ========================================================================== */\n\n/* Chỉ chống tràn ngang khi bật Ambilight để không ép layout root toàn cục */\nhtml.ytc-ambient-lighting,\nhtml.ytc-ambient-lighting body {\n    overflow-x: clip !important;\n}\n\nhtml.ytc-ambient-lighting ytd-app,\nhtml.ytc-ambient-lighting #page-manager,\nhtml.ytc-ambient-lighting ytd-watch-flexy {\n    overflow-x: clip !important;\n    max-width: 100% !important;\n}\n\n/* Khi tính năng TẮT (không có class ytc-ambient-lighting): Triệt tiêu 100% hiển thị Ambilight */\nhtml:not(.ytc-ambient-lighting) #ytc-ambient-wrapper,\nbody:not(.ytc-ambient-lighting) #ytc-ambient-wrapper {\n    display: none !important;\n    opacity: 0 !important;\n    visibility: hidden !important;\n    pointer-events: none !important;\n}\n\n#ytc-ambient-wrapper {\n    position: absolute !important;\n    top: -56px !important;\n    left: 0 !important;\n    right: 0 !important;\n    width: 100% !important;\n    height: 1150px !important;\n    pointer-events: none !important;\n    z-index: 0 !important;\n    overflow: hidden !important;\n    contain: paint !important;\n    opacity: 0;\n    transition: opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1);\n}\n\nhtml.ytc-ambient-lighting #ytc-ambient-wrapper.ytc-ambient-active {\n    opacity: 1;\n}\n\n/* Lớp Canvas Ambilight: Canvas đã làm mờ trước ở độ phân giải nhỏ để GPU chỉ scale nhẹ */\n#ytc-ambient-spread-canvas {\n    position: absolute !important;\n    inset: 0 !important;\n    width: 100% !important;\n    height: 100% !important;\n    pointer-events: none !important;\n    opacity: 0.92;\n}\n\n/* Chỉ ẩn Ambilight mặc định của YouTube khi BẬT Ánh sáng phòng của script để tránh xung đột */\nhtml.ytc-ambient-lighting #cinematic-container,\nhtml.ytc-ambient-lighting ytd-watch-flexy #cinematic-container {\n    display: none !important;\n}\n\n/* Giữ nguyên hình dạng gốc của #movie_player để trình duyệt ưu tiên Hardware Video Overlay khi phóng to */\nhtml[fullscreen] #movie_player,\n.ytp-fullscreen #movie_player {\n    border-radius: 0 !important;\n    box-shadow: none !important;\n    border: none !important;\n    outline: none !important;\n}\n\n/* Phủ dải đen khi toàn màn hình bằng bản nền mờ siêu nhẹ; video chính giữ nguyên tỷ lệ & hardware overlay */\n#movie_player.ytc-letterbox-backdrop-active {\n    background: #000 !important;\n}\n#movie_player.ytc-letterbox-backdrop-active > .ytc-letterbox-backdrop {\n    position: absolute !important;\n    inset: -4% !important;\n    z-index: 0 !important;\n    width: 108% !important;\n    height: 108% !important;\n    object-fit: fill !important;\n    opacity: 0.42 !important;\n    pointer-events: none !important;\n}\n#movie_player.ytc-letterbox-backdrop-active > .html5-video-container {\n    z-index: 1 !important;\n}\n\n/* Làm trong suốt các khung chứa video, cột nội dung & bình luận để ánh sáng xuyên thấu sâu xuống trang */\nhtml.ytc-ambient-lighting ytd-watch-flexy,\nhtml.ytc-ambient-lighting ytd-watch-flexy #columns,\nhtml.ytc-ambient-lighting ytd-watch-flexy #primary,\nhtml.ytc-ambient-lighting ytd-watch-flexy #primary-inner,\nhtml.ytc-ambient-lighting ytd-watch-flexy #secondary,\nhtml.ytc-ambient-lighting ytd-watch-flexy #secondary-inner,\nhtml.ytc-ambient-lighting ytd-watch-flexy #panels,\nhtml.ytc-ambient-lighting ytd-watch-flexy #playlist,\nhtml.ytc-ambient-lighting ytd-watch-flexy #player,\nhtml.ytc-ambient-lighting ytd-watch-flexy #player-container,\nhtml.ytc-ambient-lighting ytd-watch-flexy #player-container-outer,\nhtml.ytc-ambient-lighting ytd-watch-flexy #player-container-inner,\nhtml.ytc-ambient-lighting #full-bleed-container,\nhtml.ytc-ambient-lighting #player-full-bleed-container,\nhtml.ytc-ambient-lighting #player-theater-container,\nhtml.ytc-ambient-lighting #below,\nhtml.ytc-ambient-lighting ytd-comments,\nhtml.ytc-ambient-lighting #comments,\nhtml.ytc-ambient-lighting ytd-item-section-renderer#sections {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    outline: none !important;\n}\n\n/* Đảm bảo cột nội dung và khung video nổi trên tầng ambient light */\nhtml.ytc-ambient-lighting ytd-watch-flexy #columns,\nhtml.ytc-ambient-lighting ytd-watch-flexy #full-bleed-container,\nhtml.ytc-ambient-lighting ytd-watch-flexy #player-theater-container {\n    z-index: 1 !important;\n}\n\n/* Playlist / Danh sách kết hợp: TRONG SUỐT HOÀN TOÀN, KHÔNG HIỆN KHUNG */\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer {\n    --yt-spec-base-background: transparent !important;\n    --yt-spec-raised-background: transparent !important;\n    --yt-spec-menu-background: transparent !important;\n    --yt-spec-additive-background: transparent !important;\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    box-shadow: none !important;\n}\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #container,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #container.ytd-playlist-panel-renderer,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #header,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer .header.ytd-playlist-panel-renderer,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #header.ytd-playlist-panel-renderer,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #items,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer .playlist-items,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #items.ytd-playlist-panel-renderer,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer iron-list,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #items-container,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #contents,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer #playlist-actions,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer #content,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer a#wc-endpoint,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer #container,\nhtml.ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer .yt-lockup-view-model-wiz {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    border-bottom: none !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\n/* Dải Filter Chips: Nền trong suốt */\nhtml.ytc-ambient-lighting yt-related-chip-cloud-renderer,\nhtml.ytc-ambient-lighting yt-chip-cloud-renderer,\nhtml.ytc-ambient-lighting #chip-bar,\nhtml.ytc-ambient-lighting iron-selector#chips,\nhtml.ytc-ambient-lighting #chips.yt-chip-cloud-renderer,\nhtml.ytc-ambient-lighting #chips.iron-selector {\n    background: transparent !important;\n    background-color: transparent !important;\n}\n\n/* Description box: TRONG SUỐT HOÀN TOÀN, KHÔNG HIỆN KHUNG */\nhtml.ytc-ambient-lighting ytd-watch-metadata #description,\nhtml.ytc-ambient-lighting ytd-watch-metadata #description.ytd-watch-metadata,\nhtml.ytc-ambient-lighting #description-inner,\nhtml.ytc-ambient-lighting ytd-expandable-metadata-renderer,\nhtml.ytc-ambient-lighting #description-and-actions,\nhtml.ytc-ambient-lighting ytd-text-inline-expander {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\n/* ==========================================================================\n   1. QUY TẮC RIÊNG CHO GIAO DIỆN TỐI (DARK THEME)\n   ========================================================================== */\n\n/* Khi ở đỉnh trang: Masthead trong suốt cho ánh sáng xuyên qua */\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #masthead-container,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #masthead-container.ytd-app,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #container,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #background,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #background.ytd-masthead,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #end,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #start,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #center,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #buttons {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    border-bottom: none !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\n/* Khung tìm kiếm Dark theme ở đỉnh trang */\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) yt-searchbox,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #search-form,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) form.ytSearchboxComponentSearchForm {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox #container,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #search-form.ytd-searchbox #container,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #search-input,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) .ytSearchboxComponentInputBox {\n    background: transparent !important;\n    background-color: transparent !important;\n    box-shadow: none !important;\n    border-color: rgba(255, 255, 255, 0.15) !important;\n}\n\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox #search-icon-legacy,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) .ytSearchboxComponentSearchButton {\n    background: transparent !important;\n    background-color: transparent !important;\n    border-color: rgba(255, 255, 255, 0.15) !important;\n    box-shadow: none !important;\n}\n\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox input#search,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) input#search,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) input.ytSearchboxComponentInput {\n    background: transparent !important;\n    color: #fff !important;\n}\n\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #voice-search-button button,\nhtml[dark].ytc-ambient-lighting:not(.ytc-masthead-scrolled) #voice-search-button yt-button-shape button {\n    background: transparent !important;\n    border: 1px solid rgba(255, 255, 255, 0.15) !important;\n}\n\n/* KHI CUỘN XUỐNG Ở DARK THEME: Masthead quay về màu ĐEN #0f0f0f */\nhtml[dark].ytc-ambient-lighting.ytc-masthead-scrolled #masthead-container,\nhtml[dark].ytc-ambient-lighting.ytc-masthead-scrolled ytd-masthead {\n    background: #0f0f0f !important;\n    background-color: #0f0f0f !important;\n    border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;\n    transition: background-color 0.25s ease, border-color 0.25s ease;\n}\n\n/* Các thành phần phụ trong Dark theme */\nhtml[dark].ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer:hover,\nhtml[dark].ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer:hover #content,\nhtml[dark].ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer:hover a#wc-endpoint {\n    background: rgba(255, 255, 255, 0.08) !important;\n    border-radius: 8px !important;\n}\n\nhtml[dark].ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer[selected],\nhtml[dark].ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer[selected] #content,\nhtml[dark].ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer[selected] a#wc-endpoint {\n    background: rgba(255, 255, 255, 0.12) !important;\n    border-radius: 8px !important;\n}\n\nhtml[dark].ytc-ambient-lighting yt-chip-cloud-chip-renderer:not([selected]) {\n    background: rgba(255, 255, 255, 0.06) !important;\n    border-radius: 8px !important;\n    border: none !important;\n}\n\nhtml[dark].ytc-ambient-lighting yt-chip-cloud-chip-renderer:not([selected]):hover {\n    background: rgba(255, 255, 255, 0.14) !important;\n}\n\nhtml[dark].ytc-ambient-lighting ytd-watch-metadata #description:hover,\nhtml[dark].ytc-ambient-lighting ytd-watch-metadata #description.ytd-watch-metadata:hover {\n    background: rgba(255, 255, 255, 0.04) !important;\n    border-radius: 12px !important;\n}\n\nhtml[dark].ytc-ambient-lighting #actions ytd-button-renderer yt-button-shape button,\nhtml[dark].ytc-ambient-lighting #actions ytd-menu-renderer yt-button-shape button,\nhtml[dark].ytc-ambient-lighting #top-level-buttons-computed yt-button-shape button {\n    background: rgba(255, 255, 255, 0.06) !important;\n    border: none !important;\n}\n\nhtml[dark].ytc-ambient-ready ytd-watch-metadata #title h1,\nhtml[dark].ytc-ambient-lighting ytd-watch-metadata #title h1 {\n    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.7);\n}\n\n/* ==========================================================================\n   2. QUY TẮC RIÊNG CHO GIAO DIỆN SÁNG (LIGHT THEME)\n   ========================================================================== */\n\n/* Độ mờ Ambilight trên nền trắng (bão hòa màu xử lý trực tiếp trên canvas nhỏ, 0 CSS filter toàn màn hình) */\nhtml:not([dark]) #ytc-ambient-spread-canvas {\n    opacity: 0.85;\n}\n\n/* Khi ở đỉnh trang: Masthead trong suốt */\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #masthead-container,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #masthead-container.ytd-app,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #container,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #background,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #background.ytd-masthead,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #end,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #start,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #center,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-masthead #buttons {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    border-bottom: none !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\n/* Khung tìm kiếm Light theme ở đỉnh trang: 100% trong suốt xuyên thấu */\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) yt-searchbox,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #search-form,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) form.ytSearchboxComponentSearchForm {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: none !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox #container,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #search-form.ytd-searchbox #container,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #search-input,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) .ytSearchboxComponentInputBox {\n    background: transparent !important;\n    background-color: transparent !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n    border-color: rgba(0, 0, 0, 0.15) !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox #search-icon-legacy,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) .ytSearchboxComponentSearchButton {\n    background: transparent !important;\n    background-color: transparent !important;\n    border-color: rgba(0, 0, 0, 0.15) !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) ytd-searchbox input#search,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) input#search,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) input.ytSearchboxComponentInput {\n    background: transparent !important;\n    background-color: transparent !important;\n    box-shadow: none !important;\n    color: #0f0f0f !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #voice-search-button button,\nhtml:not([dark]).ytc-ambient-lighting:not(.ytc-masthead-scrolled) #voice-search-button yt-button-shape button {\n    background: transparent !important;\n    background-color: transparent !important;\n    border: 1px solid rgba(0, 0, 0, 0.15) !important;\n    box-shadow: none !important;\n    backdrop-filter: none !important;\n    -webkit-backdrop-filter: none !important;\n}\n\n/* KHI CUỘN XUỐNG Ở LIGHT THEME: Masthead TRỞ VỀ MÀU TRẮNG #ffffff (CHUẨN XÁC) */\nhtml:not([dark]).ytc-ambient-lighting.ytc-masthead-scrolled #masthead-container,\nhtml:not([dark]).ytc-ambient-lighting.ytc-masthead-scrolled ytd-masthead {\n    background: #ffffff !important;\n    background-color: #ffffff !important;\n    border-bottom: 1px solid rgba(0, 0, 0, 0.1) !important;\n    transition: background-color 0.25s ease, border-color 0.25s ease;\n}\n\n/* Các thành phần phụ trong Light theme: Màu tối dịu nhẹ trên nền sáng */\nhtml:not([dark]).ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer:hover,\nhtml:not([dark]).ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer:hover #content,\nhtml:not([dark]).ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer:hover a#wc-endpoint {\n    background: rgba(0, 0, 0, 0.05) !important;\n    border-radius: 8px !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer[selected],\nhtml:not([dark]).ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer[selected] #content,\nhtml:not([dark]).ytc-ambient-lighting ytd-playlist-panel-renderer ytd-playlist-panel-video-renderer[selected] a#wc-endpoint {\n    background: rgba(0, 0, 0, 0.08) !important;\n    border-radius: 8px !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting yt-chip-cloud-chip-renderer:not([selected]) {\n    background: rgba(0, 0, 0, 0.05) !important;\n    color: #0f0f0f !important;\n    border-radius: 8px !important;\n    border: none !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting yt-chip-cloud-chip-renderer:not([selected]):hover {\n    background: rgba(0, 0, 0, 0.1) !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting ytd-watch-metadata #description:hover,\nhtml:not([dark]).ytc-ambient-lighting ytd-watch-metadata #description.ytd-watch-metadata:hover {\n    background: rgba(0, 0, 0, 0.03) !important;\n    border-radius: 12px !important;\n}\n\nhtml:not([dark]).ytc-ambient-lighting #actions ytd-button-renderer yt-button-shape button,\nhtml:not([dark]).ytc-ambient-lighting #actions ytd-menu-renderer yt-button-shape button,\nhtml:not([dark]).ytc-ambient-lighting #top-level-buttons-computed yt-button-shape button {\n    background: rgba(0, 0, 0, 0.05) !important;\n    border: none !important;\n}\n\nhtml:not([dark]).ytc-ambient-ready ytd-watch-metadata #title h1,\nhtml:not([dark]).ytc-ambient-lighting ytd-watch-metadata #title h1 {\n    text-shadow: none !important;\n}\n\n/* Tự động ẩn khi fullscreen hoàn toàn để tiết kiệm 100% GPU */\nhtml[fullscreen] #ytc-ambient-wrapper,\nytd-watch-flexy[fullscreen] #ytc-ambient-wrapper,\n.ytp-fullscreen #ytc-ambient-wrapper {\n    display: none !important;\n}\n\n/* Ẩn khi không bật tính năng */\nhtml:not(.ytc-ambient-lighting) #ytc-ambient-wrapper {\n    display: none !important;\n}\n\n/* ==========================================================================\n   KHÓA NÚT TOÀN MÀN HÌNH KHI ĐANG NẠP LUỒNG PHÁT (BUFFERING FULLSCREEN LOCK)\n   ========================================================================== */\nhtml.ytc-fs-locked .ytp-fullscreen-button,\nbody.ytc-fs-locked .ytp-fullscreen-button {\n    pointer-events: none !important;\n    opacity: 0.35 !important;\n    cursor: not-allowed !important;\n    transition: opacity 0.2s ease;\n}\n\n/* ==========================================================================\n   TRIỆT TIÊU THÔNG BÁO GIÁN ĐOẠN ANTI-ADBLOCK (YOUTUBE SNACKBAR & TOAST & BUBBLE)\n   ========================================================================== */\nyt-bubble-hint-renderer,\nytd-bubble-hint-renderer,\n.paper-toast-open.yt-notification-action-renderer,\n.toast-button.style-scope.yt-notification-action-renderer,\n.ytp-suggested-action-badge[data-tooltip-target-id*="interrupt" i],\n.ytp-suggested-action-badge-expanded,\n.ytc-dismissed-interruption {\n    display: none !important;\n    opacity: 0 !important;\n    pointer-events: none !important;\n    visibility: hidden !important;\n}\n\n/* Khi bật tính năng tự động đóng banner tiếp thị & khảo sát (autoDismissPromos) */\nhtml.ytc-auto-dismiss snackbar-container,\nhtml.ytc-auto-dismiss snackbar-view-model,\nhtml.ytc-auto-dismiss .ytSnackbarContainerHost,\nhtml.ytc-auto-dismiss .ytSnackbarContainerSnackbarContainer,\nhtml.ytc-auto-dismiss ytd-rich-section-renderer.ytc-shelf-promo,\nhtml.ytc-auto-dismiss ytd-rich-item-renderer.ytc-item-promo,\nhtml.ytc-auto-dismiss ytd-mealbar-promo-renderer,\nhtml.ytc-auto-dismiss yt-mealbar-promo-renderer,\nhtml.ytc-auto-dismiss ytd-upsell-dialog-renderer {\n    display: none !important;\n    opacity: 0 !important;\n    pointer-events: none !important;\n    visibility: hidden !important;\n}\n\n/* ==========================================================================\n   KHUNG THÔNG SỐ TRANG & HIỆU NĂNG HỆ THỐNG (WEB PERFORMANCE MONITOR)\n   ========================================================================== */\n.ytc-perf-card {\n    background: rgba(255, 255, 255, 0.04);\n    border: 1px solid rgba(255, 255, 255, 0.09);\n    border-radius: 10px;\n    padding: 8px;\n    margin-top: 10px;\n    user-select: none;\n    box-sizing: border-box;\n    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);\n}\nhtml:not([dark]) .ytc-perf-card {\n    background: rgba(0, 0, 0, 0.03);\n    border-color: rgba(0, 0, 0, 0.09);\n    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);\n}\n\n.ytc-perf-grid {\n    display: grid;\n    grid-template-columns: repeat(2, 1fr);\n    gap: 6px 8px;\n}\n\n.ytc-perf-item {\n    display: flex;\n    flex-direction: column;\n    gap: 3px;\n    background: rgba(255, 255, 255, 0.03);\n    padding: 6px 8px;\n    border-radius: 6px;\n    border: 1px solid rgba(255, 255, 255, 0.05);\n    box-sizing: border-box;\n    min-width: 0;\n}\nhtml:not([dark]) .ytc-perf-item {\n    background: rgba(0, 0, 0, 0.02);\n    border-color: rgba(0, 0, 0, 0.05);\n}\n\n.ytc-perf-label {\n    font-size: 10px;\n    color: var(--yt-spec-text-secondary, #aaa);\n    font-weight: 500;\n    white-space: nowrap;\n    overflow: hidden;\n    text-overflow: ellipsis;\n}\nhtml:not([dark]) .ytc-perf-label {\n    color: #606060;\n}\n\n.ytc-perf-value {\n    font-size: 12px;\n    font-weight: 600;\n    color: var(--yt-spec-text-primary, #fff);\n    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;\n    white-space: nowrap;\n    overflow: hidden;\n    text-overflow: ellipsis;\n}\nhtml:not([dark]) .ytc-perf-value {\n    color: #0f0f0f;\n}\n\n.ytc-stat-accent {\n    color: #3ea6ff !important;\n}\nhtml:not([dark]) .ytc-stat-accent {\n    color: #065fd4 !important;\n}\n\n.ytc-stat-green {\n    color: #2ba640 !important;\n}\n\n.ytc-stat-yellow {\n    color: #f1c40f !important;\n}\nhtml:not([dark]) .ytc-stat-yellow {\n    color: #b78103 !important;\n}\n\n.ytc-stat-red {\n    color: #ff4e45 !important;\n}\nhtml:not([dark]) .ytc-stat-red {\n    color: #cc0000 !important;\n}\n\n/* ==========================================================================\n   CPU TAMER ANIMATION TICK DRIVER (CHỈ CHÈN KHI BẬT)\n   ========================================================================== */\n@keyframes ytcAfTick {\n    0% { order: 0; }\n    100% { order: 1; }\n}\n#ytc-af-tick[id] {\n    visibility: collapse !important;\n    position: fixed !important;\n    display: block !important;\n    top: -100px !important;\n    left: -100px !important;\n    margin: 0 !important;\n    padding: 0 !important;\n    outline: 0 !important;\n    border: 0 !important;\n    z-index: -1 !important;\n    width: 0 !important;\n    height: 0 !important;\n    contain: strict !important;\n    pointer-events: none !important;\n    animation: 1ms steps(2, jump-none) 0ms infinite alternate forwards running ytcAfTick !important;\n}\n\n/* ==========================================================================\n   AI API CONFIGURATION CARD (TAB THÔNG TIN)\n   ========================================================================== */\n.ytc-ai-card {\n    display: flex;\n    flex-direction: column;\n    gap: 8px;\n    padding: 10px 12px;\n    border-radius: 10px;\n    background: rgba(255, 255, 255, 0.04);\n    border: 1px solid rgba(255, 255, 255, 0.08);\n    margin-bottom: 8px;\n}\nhtml:not([dark]) .ytc-ai-card {\n    background: rgba(0, 0, 0, 0.03);\n    border-color: rgba(0, 0, 0, 0.1);\n}\n.ytc-ai-card-head {\n    display: flex;\n    align-items: center;\n    justify-content: space-between;\n    gap: 8px;\n}\n.ytc-ai-card-title {\n    font-size: 12.5px;\n    font-weight: 600;\n    color: var(--yt-spec-text-primary, #f1f1f1);\n}\n.ytc-ai-input-wrap {\n    display: flex;\n    align-items: center;\n    gap: 6px;\n}\n.ytc-ai-input {\n    flex: 1;\n    min-width: 0;\n    height: 30px;\n    padding: 0 9px;\n    border-radius: 7px;\n    border: 1px solid rgba(255, 255, 255, 0.14);\n    background: rgba(0, 0, 0, 0.25);\n    color: var(--yt-spec-text-primary, #f1f1f1);\n    font-size: 12px;\n    font-family: inherit;\n    outline: none;\n    box-sizing: border-box;\n}\n.ytc-ai-input:focus {\n    border-color: #3ea6ff;\n}\nhtml:not([dark]) .ytc-ai-input {\n    background: #ffffff;\n    border-color: rgba(0, 0, 0, 0.18);\n    color: #0f0f0f;\n}\n.ytc-ai-eye-btn,\n.ytc-ai-test-btn {\n    height: 30px;\n    padding: 0 10px;\n    border-radius: 7px;\n    border: 1px solid rgba(255, 255, 255, 0.14);\n    background: rgba(255, 255, 255, 0.08);\n    color: var(--yt-spec-text-primary, #f1f1f1);\n    font-size: 11.5px;\n    font-weight: 600;\n    cursor: pointer;\n    white-space: nowrap;\n    flex-shrink: 0;\n}\n.ytc-ai-eye-btn:hover,\n.ytc-ai-test-btn:hover {\n    background: rgba(255, 255, 255, 0.16);\n}\n.ytc-ai-test-btn.is-ok {\n    background: rgba(43, 166, 64, 0.22);\n    border-color: rgba(43, 166, 64, 0.6);\n    color: #4ade80;\n}\n.ytc-ai-test-btn.is-err {\n    background: rgba(255, 78, 69, 0.2);\n    border-color: rgba(255, 78, 69, 0.55);\n    color: #ff6b6b;\n}\n.ytc-ai-custom-fields {\n    display: flex;\n    flex-direction: column;\n    gap: 6px;\n}\n.ytc-ai-custom-fields .ytc-ai-input {\n    flex: none;\n    width: 100%;\n    height: 30px;\n}\n.ytc-ai-custom-fields.ytc-hidden,\n.ytc-ai-key-row.ytc-hidden {\n    display: none;\n}\n\n\n\n';

  // src/index.js
  init_config();
  init_utils();
  init_nativeTimers();

  // src/features/index.js
  init_grid();

  // src/features/logo.js
  init_utils();
  init_config();
  init_nativeTimers();
  init_grid();
  var logoObserver = null;
  var logoRetryInterval = null;
  var LOGO_MARK = "M32.1819";
  var logoSVG = '<g><path d="M14.4848 20C14.4848 20 23.5695 20 25.8229 19.4C27.0917 19.06 28.0459 18.08 28.3808 16.87C29 14.65 29 9.98 29 9.98C29 9.98 29 5.34 28.3808 3.14C28.0459 1.9 27.0917 0.94 25.8229 0.61C23.5695 0 14.4848 0 14.4848 0C14.4848 0 5.42037 0 3.17711 0.61C1.9286 0.94 0.954148 1.9 0.59888 3.14C0 5.34 0 9.98 0 9.98C0 9.98 0 14.65 0.59888 16.87C0.954148 18.08 1.9286 19.06 3.17711 19.4C5.42037 20 14.4848 20 14.4848 20Z" fill="#FF0033"/><path d="M19 10L11.5 5.75V14.25L19 10Z" fill="white"/></g><g id="youtube-paths_yt19"><path d="M32.1819 2.10016V18.9002H34.7619V12.9102H35.4519C38.8019 12.9102 40.5619 11.1102 40.5619 7.57016V6.88016C40.5619 3.31016 39.0019 2.10016 35.7219 2.10016H32.1819ZM37.8619 7.63016C37.8619 10.0002 37.1419 11.0802 35.4019 11.0802H34.7619V3.95016H35.4519C37.4219 3.95016 37.8619 4.76016 37.8619 7.13016V7.63016Z"/><path d="M41.982 18.9002H44.532V10.0902C44.952 9.37016 45.992 9.05016 47.302 9.32016L47.462 6.33016C47.292 6.31016 47.142 6.29016 47.002 6.29016C45.802 6.29016 44.832 7.20016 44.342 8.86016H44.162L43.952 6.54016H41.982V18.9002H41.982V18.9002Z"/><path d="M55.7461 11.5002C55.7461 8.52016 55.4461 6.31016 52.0161 6.31016C48.7861 6.31016 48.0661 8.46016 48.0661 11.6202V13.7902C48.0661 16.8702 48.7261 19.1102 51.9361 19.1102C54.4761 19.1102 55.7861 17.8402 55.6361 15.3802L53.3861 15.2602C53.3561 16.7802 53.0061 17.4002 51.9961 17.4002C50.7261 17.4002 50.6661 16.1902 50.6661 14.3902V13.5502H55.7461V11.5002ZM51.9561 7.97016C53.1761 7.97016 53.2661 9.12016 53.2661 11.0702V12.0802H50.6661V11.0702C50.6661 9.14016 50.7461 7.97016 51.9561 7.97016Z"/><path d="M60.1945 18.9002V8.92016C60.5745 8.39016 61.1945 8.07016 61.7945 8.07016C62.5645 8.07016 62.8445 8.61016 62.8445 9.69016V18.9002H65.5045L65.4845 8.93016C65.8545 8.37016 66.4845 8.04016 67.1045 8.04016C67.7745 8.04016 68.1445 8.61016 68.1445 9.69016V18.9002H70.8045V9.49016C70.8045 7.28016 70.0145 6.27016 68.3445 6.27016C67.1845 6.27016 66.1945 6.69016 65.2845 7.67016C64.9045 6.76016 64.1545 6.27016 63.0845 6.27016C61.8745 6.27016 60.7345 6.79016 59.9345 7.76016H59.7845L59.5945 6.54016H57.5445V18.9002H60.1945Z"/><path d="M74.0858 4.97016C74.9858 4.97016 75.4058 4.67016 75.4058 3.43016C75.4058 2.27016 74.9558 1.91016 74.0858 1.91016C73.2058 1.91016 72.7758 2.23016 72.7758 3.43016C72.7758 4.67016 73.1858 4.97016 74.0858 4.97016ZM72.8658 18.9002H75.3958V6.54016H72.8658V18.9002Z"/><path d="M79.9516 19.0902C81.4116 19.0902 82.3216 18.4802 83.0716 17.3802H83.1816L83.2916 18.9002H85.2816V6.54016H82.6416V16.4702C82.3616 16.9602 81.7116 17.3202 81.1016 17.3202C80.3316 17.3202 80.0916 16.7102 80.0916 15.6902V6.54016H77.4616V15.8102C77.4616 17.8202 78.0416 19.0902 79.9516 19.0902Z"/><path d="M90.0031 18.9002V8.92016C90.3831 8.39016 91.0031 8.07016 91.6031 8.07016C92.3731 8.07016 92.6531 8.61016 92.6531 9.69016V18.9002H95.3131L95.2931 8.93016C95.6631 8.37016 96.2931 8.04016 96.9131 8.04016C97.5831 8.04016 97.9531 8.61016 97.9531 9.69016V18.9002H100.613V9.49016C100.613 7.28016 99.8231 6.27016 98.1531 6.27016C96.9931 6.27016 96.0031 6.69016 95.0931 7.67016C94.7131 6.76016 93.9631 6.27016 92.8931 6.27016C91.6831 6.27016 90.5431 6.79016 89.7431 7.76016H89.5931L89.4031 6.54016H87.3531V18.9002H90.0031Z"/></g>';
  function buildLogoHtml() {
    return `<svg viewBox="0 0 101 20" width="101" height="20" preserveAspectRatio="xMinYMid meet">${logoSVG}</svg>`;
  }
  function ensurePremiumLogo(logo) {
    if (!logo) return;
    if (logo.closest("ytd-yoodle-renderer") || logo.classList.contains("ytd-yoodle-renderer")) {
      const span = logo.querySelector(".custom-premium-logo");
      if (span) span.remove();
      return;
    }
    if (!logo.closest("ytd-topbar-logo-renderer")) return;
    if (logo.hasAttribute("hidden")) logo.removeAttribute("hidden");
    logo.style.overflow = "visible";
    let parent = logo.parentElement;
    while (parent && parent.tagName.toLowerCase() !== "ytd-topbar-logo-renderer") {
      parent.style.overflow = "visible";
      parent = parent.parentElement;
    }
    let customSpan = logo.querySelector(".custom-premium-logo");
    const logoHtml = buildLogoHtml();
    if (!customSpan) {
      customSpan = document.createElement("span");
      customSpan.className = "custom-premium-logo";
      setElementHTML(customSpan, logoHtml);
      logo.appendChild(customSpan);
      logo.setAttribute("is-red-logo", "");
    } else if (!customSpan.innerHTML.includes(LOGO_MARK)) {
      setElementHTML(customSpan, logoHtml);
    }
  }
  var scheduleLogoScan = rafThrottle((root) => {
    if (!currentConfig.premiumLogo) return;
    const doc = root && root.ownerDocument || document;
    const renderers = doc.querySelectorAll("ytd-topbar-logo-renderer");
    renderers.forEach((renderer) => {
      const logos = Array.from(renderer.querySelectorAll("ytd-logo")).filter(
        (l) => !l.closest("ytd-yoodle-renderer") && !l.classList.contains("ytd-yoodle-renderer")
      );
      if (logos.length > 0) {
        ensurePremiumLogo(logos[0]);
        for (let i = 1; i < logos.length; i++) {
          const extraSpan = logos[i].querySelector(".custom-premium-logo");
          if (extraSpan) extraSpan.remove();
        }
      }
    });
  });
  function clearLogoObserver() {
    if (logoObserver) {
      logoObserver.disconnect();
      logoObserver = null;
    }
    if (logoRetryInterval !== null) {
      nativeClearInterval(logoRetryInterval);
      logoRetryInterval = null;
    }
  }
  function syncLogoObserver() {
    if (!currentConfig.premiumLogo) {
      clearLogoObserver();
      document.querySelectorAll("ytd-topbar-logo-renderer .custom-premium-logo").forEach((el) => el.remove());
      document.querySelectorAll("ytd-logo[is-red-logo]").forEach((el) => el.removeAttribute("is-red-logo"));
      return;
    }
    scheduleLogoScan(document);
    const attach = (masthead2) => {
      if (!currentConfig.premiumLogo || logoObserver) return;
      scheduleLogoScan(masthead2);
      logoObserver = new MutationObserver((mutations) => {
        if (!currentConfig.premiumLogo) {
          syncLogoObserver();
          return;
        }
        let shouldScan = false;
        for (const mutation of mutations) {
          if (mutation.type === "childList") {
            for (const node of mutation.addedNodes) {
              if (node.nodeType === 1 && (node.matches?.("ytd-logo, ytd-topbar-logo-renderer") || node.querySelector?.("ytd-logo"))) {
                shouldScan = true;
                break;
              }
            }
          } else if (mutation.type === "attributes") {
            if (mutation.target.matches?.("ytd-logo, ytd-topbar-logo-renderer, #logo")) {
              shouldScan = true;
            }
          }
          if (shouldScan) break;
        }
        if (shouldScan) scheduleLogoScan(masthead2);
      });
      logoObserver.observe(masthead2, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden"] });
    };
    const masthead = document.querySelector("ytd-masthead");
    if (masthead) attach(masthead);
    else whenElement("ytd-masthead", attach);
    if (logoRetryInterval === null) {
      let retryCount = 0;
      logoRetryInterval = nativeSetInterval(() => {
        if (!currentConfig.premiumLogo) {
          clearLogoObserver();
          return;
        }
        retryCount++;
        scheduleLogoScan(document);
        if (retryCount >= 6 && document.querySelector("ytd-topbar-logo-renderer .custom-premium-logo") || retryCount >= 10) {
          nativeClearInterval(logoRetryInterval);
          logoRetryInterval = null;
        }
      }, 300);
    }
  }
  function setupLogoObserver() {
    syncLogoObserver();
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest("ytd-topbar-logo-renderer")) return;
    if (isHomeFeedPath()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, true);

  // src/features/promos.js
  init_config();
  init_utils();
  init_shoppingFilter();
  var INTERRUPTION_SELECTOR = "snackbar-container, snackbar-view-model, .ytSnackbarContainerHost, .ytSnackbarContainerSnackbarContainer, .snackbarViewModelHost, .snackbarViewModelTitle, .snackbarViewModelTitleSubtextWrapper, yt-bubble-hint-renderer, ytd-bubble-hint-renderer, tp-yt-paper-toast, #toast, yt-notification-action-renderer, ytd-notification-action-renderer, .ytp-suggested-action-badge, .ytp-suggested-action-badge-expanded, .paper-toast-open, .toast-button";
  var PROMO_SELECTOR = "ytd-mealbar-promo-renderer, yt-mealbar-promo-renderer, ytd-upsell-dialog-renderer, ytd-in-feed-survey-renderer, ytd-single-option-survey-renderer";
  var PROMO_CANDIDATE_TAGS = /* @__PURE__ */ new Set([
    "SNACKBAR-CONTAINER",
    "SNACKBAR-VIEW-MODEL",
    "YT-BUBBLE-HINT-RENDERER",
    "YTD-BUBBLE-HINT-RENDERER",
    "TP-YT-PAPER-TOAST",
    "YT-NOTIFICATION-ACTION-RENDERER",
    "YTD-NOTIFICATION-ACTION-RENDERER",
    "YTD-MEALBAR-PROMO-RENDERER",
    "YT-MEALBAR-PROMO-RENDERER",
    "YTD-UPSELL-DIALOG-RENDERER",
    "YTD-IN-FEED-SURVEY-RENDERER",
    "YTD-SINGLE-OPTION-SURVEY-RENDERER",
    "YTD-POPUP-CONTAINER",
    "TP-YT-PAPER-DIALOG",
    "TP-YT-IRON-OVERLAY-BACKDROP",
    "YTD-ENFORCEMENT-MESSAGE-VIEW-MODEL",
    "YTD-MERCH-SHELF-RENDERER",
    "YTD-PRODUCTS-SHELF-RENDERER",
    "YTD-PRODUCT-SHELF-RENDERER"
  ]);
  var FAST_SKIP_PARENT_IDS = /* @__PURE__ */ new Set([
    "below",
    "comments",
    "sections",
    "contents",
    "secondary",
    "related",
    "panels",
    "panels-full-bleed-container",
    "masthead",
    "ytc-settings-panel",
    "ytc-perf-widget"
  ]);
  var IGNORED_MUTATION_ZONES = "#comments, ytd-comments, #ytc-danmaku-container, #ytc-streamer-box, #ytc-ambient-wrapper, #ytc-settings-panel, #ytc-perf-widget, ytd-moving-thumbnail-renderer, .ytp-chrome-bottom, .ytp-tooltip, .ytp-caption-window-container, .ytp-bezel, .ytp-spinner, .ytp-chapter-hover-container, .ytp-chapters-container, .ytp-timed-markers-container, .ytp-heat-map-container, .ytp-progress-bar-container, .ytp-storyboard-framepreview, .ytp-ce-element, .html5-video-info-panel, ytd-video-preview, #preview, #inline-preview-player, ytd-live-chat-frame, #chat, #related, ytd-watch-next-secondary-results-renderer, #playlist, ytd-playlist-panel-renderer, #below, ytd-watch-metadata, #panels, #panels-full-bleed-container, ytd-engagement-panel-section-list-renderer, ytd-macro-markers-list-renderer, ytd-transcript-renderer, #masthead, ytd-masthead";
  function isIgnoredPromoMutationNode(node) {
    if (!node) return true;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return true;
    if (el.id && FAST_SKIP_PARENT_IDS.has(el.id)) return true;
    return !!el.closest?.(IGNORED_MUTATION_ZONES);
  }
  function shouldInspectPromoAddedNode(node, mutationTarget = null) {
    if (!node || node.nodeType !== 1) return false;
    const tag = node.tagName ? node.tagName.toUpperCase() : "";
    if (PROMO_CANDIDATE_TAGS.has(tag)) return true;
    if (node.id === "toast") return true;
    const cls = typeof node.className === "string" ? node.className : "";
    if (cls && (cls.includes("Snackbar") || cls.includes("snackbar") || cls.includes("suggested-action") || cls.includes("interrupt") || cls.includes("paper-toast") || cls.includes("toast-button") || cls.includes("mealbar") || cls.includes("upsell") || cls.includes("merch") || cls.includes("shopping"))) {
      return true;
    }
    const targetTag = mutationTarget && mutationTarget.tagName ? mutationTarget.tagName.toUpperCase() : "";
    if ((targetTag === "BODY" || targetTag === "YTD-POPUP-CONTAINER") && node.firstElementChild) {
      const childTag = node.firstElementChild.tagName ? node.firstElementChild.tagName.toUpperCase() : "";
      if (PROMO_CANDIDATE_TAGS.has(childTag)) return true;
    }
    return false;
  }
  function queryIncludingRoot(root, selector) {
    const matches = Array.from(root.querySelectorAll(selector));
    if (root.nodeType === 1 && root.matches(selector)) matches.unshift(root);
    return matches;
  }
  function resumePlayerIfPaused() {
    try {
      const player = document.querySelector("#movie_player:not(#inline-preview-player)") || document.getElementById("movie_player");
      if (player) {
        if (typeof player.getPlayerState === "function") {
          const state = player.getPlayerState();
          if (state === 2 || state === -1) {
            if (typeof player.playVideo === "function") {
              player.playVideo();
            }
          }
        }
        const video = player.querySelector("video.html5-main-video") || player.querySelector("video");
        if (video && video.paused) {
          video.play().catch(() => {
          });
        }
      }
    } catch (e) {
    }
  }
  function dismissInterruptionPrompts(scope) {
    const root = scope && scope.querySelectorAll ? scope : document;
    const candidates = queryIncludingRoot(root, INTERRUPTION_SELECTOR);
    candidates.forEach((el) => {
      const text = (el.textContent || "").toLowerCase();
      if (text.includes("gián đoạn") || text.includes("interruption") || text.includes("sự cố") || text.includes("troubleshoot") || text.includes("tìm hiểu lý do") || text.includes("find out why")) {
        const target = el.closest("snackbar-container, .ytSnackbarContainerHost, snackbar-view-model, yt-bubble-hint-renderer, ytd-bubble-hint-renderer, tp-yt-paper-toast, yt-notification-action-renderer") || el;
        const closeBtn = target.querySelector('button, #close-button, [aria-label*="Đóng" i], [aria-label*="Close" i], [aria-label*="Dismiss" i], .ytp-suggested-action-badge-dismiss-button, yt-button-renderer');
        if (closeBtn) {
          try {
            closeBtn.click();
          } catch (e) {
          }
        }
        target.classList.add("ytc-dismissed-interruption");
        target.style.setProperty("display", "none", "important");
        target.style.setProperty("opacity", "0", "important");
        target.style.setProperty("pointer-events", "none", "important");
        target.style.setProperty("visibility", "hidden", "important");
        try {
          if (typeof target.close === "function") target.close();
          if (typeof target.hide === "function") target.hide();
          target.remove();
        } catch (e) {
        }
        resumePlayerIfPaused();
      }
    });
  }
  function dismissPromoBanners(scope) {
    if (currentConfig.hideShopping) {
      dismissShoppingPanels(scope);
    }
    dismissInterruptionPrompts(scope);
    if (!currentConfig.autoDismissPromos) return;
    const root = scope && scope.querySelectorAll ? scope : document;
    const promos = queryIncludingRoot(root, PROMO_SELECTOR);
    promos.forEach((promo) => {
      const dismissBtn = promo.querySelector('#dismiss-button button, yt-button-renderer#dismiss-button button, yt-button-renderer#dismiss-button, #dismiss-button, button[aria-label*="Không"], button[aria-label*="Dismiss"], button[aria-label*="No thanks"]');
      if (dismissBtn) {
        try {
          dismissBtn.click();
        } catch (e) {
        }
      }
      promo.style.setProperty("display", "none", "important");
      promo.style.setProperty("opacity", "0", "important");
      promo.style.setProperty("pointer-events", "none", "important");
      const outerSection = promo.closest?.("ytd-rich-section-renderer");
      if (outerSection) outerSection.classList.add("ytc-shelf-promo");
      const outerItem = promo.closest?.("ytd-rich-item-renderer");
      if (outerItem) outerItem.classList.add("ytc-item-promo");
    });
    const toasts = queryIncludingRoot(root, "tp-yt-paper-toast, #toast, yt-notification-action-renderer, ytd-notification-action-renderer, yt-bubble-hint-renderer, ytd-mealbar-promo-renderer, snackbar-container, snackbar-view-model");
    toasts.forEach((toast) => {
      const text = (toast.textContent || "").toLowerCase();
      if (text.includes("premium") || text.includes("dùng thử") || text.includes("khảo sát") || text.includes("survey")) {
        const closeBtn = toast.querySelector('button, #close-button, [aria-label*="Đóng"], [aria-label*="Close"], [aria-label*="Dismiss"], yt-button-renderer');
        if (closeBtn) {
          try {
            closeBtn.click();
          } catch (e) {
          }
        }
        toast.style.setProperty("display", "none", "important");
        toast.style.setProperty("opacity", "0", "important");
        toast.style.setProperty("pointer-events", "none", "important");
      }
    });
  }
  var promoObserverAttached = false;
  function setupPromoObserver() {
    if (promoObserverAttached) return;
    promoObserverAttached = true;
    const pendingScopes = /* @__PURE__ */ new Set();
    let scheduledFrame = 0;
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (!mutation.addedNodes.length) continue;
        const target = mutation.target;
        if (target?.id && FAST_SKIP_PARENT_IDS.has(target.id)) continue;
        let targetChecked = false;
        let targetIgnored = false;
        for (const node of mutation.addedNodes) {
          if (!shouldInspectPromoAddedNode(node, target)) continue;
          if (!currentConfig.autoDismissPromos && !currentConfig.hideShopping) {
            const tag = node.tagName ? node.tagName.toUpperCase() : "";
            if (tag === "YTD-MEALBAR-PROMO-RENDERER" || tag === "YT-MEALBAR-PROMO-RENDERER" || tag === "YTD-UPSELL-DIALOG-RENDERER" || tag === "YTD-IN-FEED-SURVEY-RENDERER" || tag === "YTD-SINGLE-OPTION-SURVEY-RENDERER" || tag === "YTD-MERCH-SHELF-RENDERER" || tag === "YTD-PRODUCTS-SHELF-RENDERER" || tag === "YTD-PRODUCT-SHELF-RENDERER") {
              continue;
            }
          }
          if (!targetChecked) {
            targetChecked = true;
            targetIgnored = isIgnoredPromoMutationNode(target);
          }
          if (targetIgnored) break;
          if (isIgnoredPromoMutationNode(node)) continue;
          pendingScopes.add(node);
        }
      }
      if (pendingScopes.size && !scheduledFrame) {
        scheduledFrame = requestAnimationFrame(() => {
          scheduledFrame = 0;
          const scopes = Array.from(pendingScopes);
          pendingScopes.clear();
          for (const scope of scopes) {
            if (!scope.isConnected) continue;
            if (!currentConfig.autoDismissPromos && !currentConfig.hideShopping) {
              dismissInterruptionPrompts(scope);
            } else {
              dismissPromoBanners(scope);
            }
          }
        });
      }
    });
    whenElement("body", (body) => {
      observer.observe(body, { childList: true, subtree: true });
    });
  }

  // src/features/index.js
  init_feedFilter();
  init_mixFilter();
  init_qualityManager();
  init_shoppingFilter();

  // src/player/fullscreenLock.js
  init_nativeTimers();
  var isWatchLoading = false;
  var unlockTimer = null;
  var readyCheckTimers = [];
  var boundVideo = null;
  function clearReadyCheckTimers() {
    while (readyCheckTimers.length) {
      nativeClearTimeout(readyCheckTimers.pop());
    }
  }
  function onVideoReady() {
    setWatchLoading(false);
  }
  function bindVideoEvents(video) {
    if (!video || video === boundVideo) return;
    if (boundVideo) {
      ["playing", "canplay", "timeupdate", "loadeddata"].forEach((evt) => {
        boundVideo.removeEventListener(evt, onVideoReady);
      });
    }
    boundVideo = video;
    ["playing", "canplay", "timeupdate", "loadeddata"].forEach((evt) => {
      boundVideo.addEventListener(evt, onVideoReady, { once: true, passive: true });
    });
  }
  function setWatchLoading(loading, duration = 3e3) {
    if (unlockTimer) {
      nativeClearTimeout(unlockTimer);
      unlockTimer = null;
    }
    if (loading) {
      isWatchLoading = true;
      document.documentElement.classList.add("ytc-fs-locked");
      const player = document.querySelector("#movie_player:not(#inline-preview-player)") || document.getElementById("movie_player");
      if (player) {
        const video = player.querySelector("video.html5-main-video") || player.querySelector("video");
        if (video) {
          if (video.readyState >= 2 && !player.classList.contains("ytp-loading")) {
            setWatchLoading(false);
            return;
          }
          bindVideoEvents(video);
        }
      }
      unlockTimer = nativeSetTimeout(() => {
        setWatchLoading(false);
      }, duration || 3e3);
    } else {
      isWatchLoading = false;
      clearReadyCheckTimers();
      document.documentElement.classList.remove("ytc-fs-locked");
      if (boundVideo) {
        ["playing", "canplay", "timeupdate", "loadeddata"].forEach((evt) => {
          boundVideo.removeEventListener(evt, onVideoReady);
        });
        boundVideo = null;
      }
    }
  }
  var fullscreenLockBound = false;
  function setupFullscreenLock() {
    if (fullscreenLockBound) return;
    fullscreenLockBound = true;
    document.addEventListener("click", (e) => {
      if (!isWatchLoading) return;
      const fsBtn = e.target && e.target.closest && e.target.closest(".ytp-fullscreen-button");
      if (fsBtn) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
    document.addEventListener("dblclick", (e) => {
      if (!isWatchLoading) return;
      const player = e.target && e.target.closest && e.target.closest("#movie_player:not(#inline-preview-player)");
      if (player) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
    const checkReady = () => {
      const player = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (!player) return;
      const video = player.querySelector("video.html5-main-video") || player.querySelector("video");
      if (video) {
        bindVideoEvents(video);
        if (video.readyState >= 2 && !player.classList.contains("ytp-loading")) {
          setWatchLoading(false);
        }
      }
    };
    window.addEventListener("yt-navigate-start", clearReadyCheckTimers);
    window.addEventListener("yt-navigate-finish", () => {
      clearReadyCheckTimers();
      readyCheckTimers.push(
        nativeSetTimeout(checkReady, 200),
        nativeSetTimeout(checkReady, 600),
        nativeSetTimeout(checkReady, 1200)
      );
    });
  }

  // src/player/letterboxBackdrop.js
  init_nativeTimers();
  var CANVAS_WIDTH = 48;
  var CANVAS_HEIGHT = 27;
  var UPDATE_INTERVAL_MS = 2e3;
  var LETTERBOX_RATIO_THRESHOLD = 0.06;
  var canvas = null;
  var context = null;
  var updateTimer = null;
  var activePlayer = null;
  var activeVideo = null;
  var boundVideo2 = null;
  var initialized = false;
  function shouldShowLetterboxBackdrop(videoWidth, videoHeight, containerWidth, containerHeight) {
    if (!(videoWidth > 0 && videoHeight > 0 && containerWidth > 0 && containerHeight > 0)) {
      return false;
    }
    const videoRatio = videoWidth / videoHeight;
    const containerRatio = containerWidth / containerHeight;
    const relativeDiff = Math.abs(videoRatio - containerRatio) / Math.max(videoRatio, containerRatio);
    return relativeDiff > LETTERBOX_RATIO_THRESHOLD;
  }
  function findPlayer() {
    return document.querySelector("#movie_player:not(#inline-preview-player)");
  }
  function isFullscreen(player) {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || player?.classList.contains("ytp-fullscreen"));
  }
  function ensureCanvas(player) {
    if (!player) return false;
    if (activePlayer !== player) {
      canvas?.remove();
      canvas = null;
      context = null;
      activePlayer = player;
    }
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "ytc-letterbox-backdrop";
      canvas.width = CANVAS_WIDTH;
      canvas.height = CANVAS_HEIGHT;
      canvas.setAttribute("aria-hidden", "true");
      context = canvas.getContext("2d", { alpha: false, desynchronized: true });
    }
    const videoContainer = player.querySelector(".html5-video-container");
    if (!videoContainer) return false;
    if (canvas.parentElement !== player) player.insertBefore(canvas, videoContainer);
    player.classList.add("ytc-letterbox-backdrop-active");
    return true;
  }
  function stopTimer() {
    if (updateTimer !== null) {
      nativeClearInterval(updateTimer);
      updateTimer = null;
    }
  }
  function unbindVideo() {
    if (!boundVideo2) return;
    boundVideo2.removeEventListener("loadedmetadata", syncBackdrop);
    boundVideo2.removeEventListener("seeked", drawFrame);
    boundVideo2.removeEventListener("play", syncBackdrop);
    boundVideo2.removeEventListener("pause", stopTimer);
    boundVideo2 = null;
  }
  function bindVideo(video) {
    if (!video || video === boundVideo2) return;
    unbindVideo();
    boundVideo2 = video;
    boundVideo2.addEventListener("loadedmetadata", syncBackdrop, { passive: true });
    boundVideo2.addEventListener("seeked", drawFrame, { passive: true });
    boundVideo2.addEventListener("play", syncBackdrop, { passive: true });
    boundVideo2.addEventListener("pause", stopTimer, { passive: true });
  }
  function clearBackdropCanvas() {
    stopTimer();
    activePlayer?.classList.remove("ytc-letterbox-backdrop-active");
    canvas?.remove();
    canvas = null;
    context = null;
    activePlayer = null;
    activeVideo = null;
  }
  function stopBackdrop() {
    clearBackdropCanvas();
    unbindVideo();
  }
  function drawFrame() {
    if (document.hidden) return;
    const player = findPlayer();
    if (!player || !isFullscreen(player)) {
      stopBackdrop();
      return;
    }
    const video = player.querySelector("video.html5-main-video") || player.querySelector("video");
    if (!video) return;
    bindVideo(video);
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    const containerW = player.clientWidth || window.innerWidth;
    const containerH = player.clientHeight || window.innerHeight;
    if (!shouldShowLetterboxBackdrop(video.videoWidth, video.videoHeight, containerW, containerH)) {
      clearBackdropCanvas();
      return;
    }
    if (video.seeking || player.classList.contains("ytp-scrubbing")) return;
    if (!ensureCanvas(player) || !context) return;
    if (video.paused && video === activeVideo && canvas.dataset.hasFrame === "true") return;
    try {
      if ("filter" in context) {
        context.filter = "saturate(1.15)";
      }
      context.drawImage(video, -2, -2, CANVAS_WIDTH + 4, CANVAS_HEIGHT + 4);
      if ("filter" in context) {
        context.filter = "none";
      }
      activeVideo = video;
      canvas.dataset.hasFrame = "true";
    } catch (_) {
    }
  }
  function syncBackdrop() {
    if (document.hidden) {
      stopTimer();
      return;
    }
    const player = findPlayer();
    if (!player || !isFullscreen(player)) {
      stopBackdrop();
      return;
    }
    drawFrame();
    const video = player.querySelector("video.html5-main-video") || player.querySelector("video");
    if (activePlayer && updateTimer === null && video && !video.paused && !video.ended) {
      updateTimer = nativeSetInterval(drawFrame, UPDATE_INTERVAL_MS);
    } else if (video && (video.paused || video.ended)) {
      stopTimer();
    }
  }
  function initLetterboxBackdrop() {
    if (initialized) return;
    initialized = true;
    document.addEventListener("fullscreenchange", syncBackdrop, { passive: true });
    document.addEventListener("webkitfullscreenchange", syncBackdrop, { passive: true });
    window.addEventListener("resize", syncBackdrop, { passive: true });
    document.addEventListener("visibilitychange", syncBackdrop, { passive: true });
    window.addEventListener("yt-navigate-finish", () => {
      stopBackdrop();
      syncBackdrop();
    }, { passive: true });
    window.addEventListener("yt-page-data-updated", () => {
      stopBackdrop();
      syncBackdrop();
    }, { passive: true });
  }

  // src/player/shortcuts.js
  init_config();

  // src/player/autoLive.js
  init_config();
  init_nativeTimers();
  init_utils();

  // src/player/liveDvr.js
  init_config();
  var liveDvrHooked = false;
  var patchedLiveDvrVideos = /* @__PURE__ */ new Set();
  var MAX_DVR_SECS = 43200 * 14;
  function trackPatchedLiveDvrVideo(videoId) {
    if (!videoId || typeof videoId !== "string") return;
    if (patchedLiveDvrVideos.size >= 30) {
      const oldest = patchedLiveDvrVideos.values().next().value;
      if (oldest !== void 0) patchedLiveDvrVideos.delete(oldest);
    }
    patchedLiveDvrVideos.add(videoId);
  }
  function isLiveDvrPatchedVideo(videoId) {
    return typeof videoId === "string" && videoId.length > 0 && patchedLiveDvrVideos.has(videoId);
  }
  function isStreamOver12h(microformat) {
    const live = microformat?.playerMicroformatRenderer?.liveBroadcastDetails;
    if (!live || !live.startTimestamp) return false;
    const seconds = (Date.now() - new Date(live.startTimestamp).getTime()) / 1e3;
    return seconds > 43200;
  }
  function modifyPlayerResponse(pr) {
    if (!pr || typeof pr !== "object") return false;
    const { videoDetails, playerConfig, streamingData, microformat } = pr;
    if (!videoDetails || !videoDetails.isLive) return false;
    const wasDvrLocked = videoDetails.isLiveDvrEnabled === false;
    const over12h = isStreamOver12h(microformat);
    if (!wasDvrLocked && !over12h) {
      return false;
    }
    videoDetails.isLiveDvrEnabled = true;
    if (videoDetails.videoId) {
      trackPatchedLiveDvrVideo(videoDetails.videoId);
    }
    const mc = playerConfig?.mediaCommonConfig;
    if (mc) {
      mc.useServerDrivenAbr = false;
    }
    if (streamingData) {
      if (streamingData.serverAbrStreamingUrl && (streamingData.hlsManifestUrl || streamingData.dashManifestUrl)) {
        delete streamingData.serverAbrStreamingUrl;
      }
      if (Array.isArray(streamingData.adaptiveFormats) && over12h) {
        for (const format of streamingData.adaptiveFormats) {
          format.maxDvrDurationSec = MAX_DVR_SECS;
        }
      }
    }
    return true;
  }
  function patchResponse(data) {
    if (!currentConfig.unlockLiveDvr || !data || typeof data !== "object") return false;
    if (Array.isArray(data)) {
      let patched = false;
      for (const item of data) {
        if (item && typeof item === "object" && patchResponse(item)) {
          patched = true;
        }
      }
      return patched;
    }
    if (data.videoDetails) {
      return modifyPlayerResponse(data);
    }
    if (data.playerResponse && data.playerResponse.videoDetails) {
      return modifyPlayerResponse(data.playerResponse);
    }
    return false;
  }
  function initLiveDvrHook() {
    if (liveDvrHooked) return;
    liveDvrHooked = true;
    try {
      const existingDesc = Object.getOwnPropertyDescriptor(window, "ytInitialPlayerResponse");
      let _val = window.ytInitialPlayerResponse;
      if (_val) patchResponse(_val);
      if (existingDesc && existingDesc.configurable === false) {
        if (window.ytInitialPlayerResponse) patchResponse(window.ytInitialPlayerResponse);
      } else {
        Object.defineProperty(window, "ytInitialPlayerResponse", {
          get() {
            return existingDesc && existingDesc.get ? existingDesc.get.call(this) : _val;
          },
          set(newVal) {
            if (existingDesc && existingDesc.set) {
              existingDesc.set.call(this, newVal);
            }
            _val = newVal;
            patchResponse(_val);
          },
          configurable: true,
          enumerable: true
        });
      }
    } catch (e) {
    }
    try {
      const origParse = JSON.parse;
      JSON.parse = function(text, reviver) {
        const res = origParse.call(this, text, reviver);
        if (currentConfig.unlockLiveDvr && typeof text === "string" && text.length > 100 && text.indexOf("isLiveDvrEnabled") !== -1) {
          try {
            patchResponse(res);
          } catch (e) {
          }
        }
        return res;
      };
    } catch (e) {
    }
  }

  // src/player/autoLive.js
  var autoLiveSyncTimer = null;
  var autoLiveSyncInitialized = false;
  var initialSnapTimer = null;
  var verifySnapTimer = null;
  var userSeekTimer = null;
  var lastSnapTime = 0;
  var lastUserSeekTime = 0;
  var userIsRewound = false;
  var snapReadySince = 0;
  var LIVE_EDGE_TOLERANCE_SECONDS = 1;
  var INITIAL_LIVE_SNAP_THRESHOLD_SECONDS = 15;
  var LIVE_SNAP_THRESHOLD_SECONDS = 120;
  var LIVE_SNAP_STABLE_MS = 1200;
  var MAX_CATCH_UP_RATE = 1.18;
  function hasExplicitLiveTimestamp(href = typeof location !== "undefined" ? location.href : "") {
    return hasExplicitVideoTimestamp(href);
  }
  function resolveLiveEdgeTime(player, video) {
    try {
      if (video?.seekable && video.seekable.length > 0) {
        const end = video.seekable.end(video.seekable.length - 1);
        if (isFinite(end) && end > 0) return end;
      }
    } catch (e) {
    }
    try {
      if (typeof player?.getDuration === "function") {
        const dur = player.getDuration();
        if (isFinite(dur) && dur > 0) return dur;
      }
    } catch (e) {
    }
    return 0;
  }
  function shouldSnapOnInitialEntry({
    autoLiveSync = false,
    isPatchedDvr = false,
    atLiveEdge = false,
    hasExplicitTimestamp = false,
    userIsRewound: rewound = false,
    delay = 0,
    currentTime = 0,
    seekableSpan = 0
  } = {}) {
    if (atLiveEdge || hasExplicitTimestamp || rewound) return false;
    if (!Number.isFinite(delay) || delay <= INITIAL_LIVE_SNAP_THRESHOLD_SECONDS) return false;
    if (autoLiveSync) return true;
    return !!isPatchedDvr && currentTime < 20 && seekableSpan > 25;
  }
  function getLiveVideoId(player) {
    try {
      const vd = typeof player?.getVideoData === "function" ? player.getVideoData() : null;
      if (vd?.video_id) return vd.video_id;
    } catch (e) {
    }
    try {
      if (typeof location !== "undefined") {
        return new URLSearchParams(location.search).get("v") || location.pathname.match(/\/live\/([^?&#/]+)/)?.[1] || "";
      }
    } catch (e) {
    }
    return "";
  }
  function resetAutoLiveState() {
    userIsRewound = false;
    lastUserSeekTime = 0;
    lastSnapTime = 0;
    snapReadySince = 0;
    if (verifySnapTimer) {
      nativeClearTimeout(verifySnapTimer);
      verifySnapTimer = null;
    }
    if (userSeekTimer) {
      nativeClearTimeout(userSeekTimer);
      userSeekTimer = null;
    }
    try {
      const player = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (player) {
        const video = player.querySelector("video");
        if (video && video.playbackRate !== 1) {
          video.playbackRate = 1;
        }
      }
    } catch (e) {
    }
  }
  function recordUserSeek() {
    lastUserSeekTime = Date.now();
    if (userSeekTimer) {
      nativeClearTimeout(userSeekTimer);
      userSeekTimer = null;
    }
    userSeekTimer = nativeSetTimeout(() => {
      userSeekTimer = null;
      const p = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (!p || !isCurrentlyActiveLive(p)) return;
      const video = p.querySelector("video");
      const delay = getLiveDelay(p, video);
      if (delay > 8) {
        userIsRewound = true;
      } else {
        userIsRewound = false;
      }
    }, 300);
  }
  function isAtLiveEdge(player) {
    if (!player) player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (!player) return false;
    if (typeof player.isAtLiveHead === "function") {
      try {
        if (player.isAtLiveHead() === true) return true;
      } catch (e) {
      }
    }
    const liveBadge = player.querySelector(".ytp-live-badge");
    if (liveBadge) {
      if (liveBadge.hasAttribute("disabled") || liveBadge.disabled || liveBadge.classList.contains("ytp-live-badge-is-livehead")) {
        return true;
      }
    }
    return false;
  }
  function snapToLive(player) {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    if (!player) player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (!player) return;
    if (!isCurrentlyActiveLive(player)) return;
    const video = player.querySelector("video");
    const edge = resolveLiveEdgeTime(player, video);
    const snapDirectToEdge = () => {
      const latestEdge = resolveLiveEdgeTime(player, video);
      if (latestEdge <= 0) return;
      try {
        if (typeof player.seekTo === "function") {
          player.seekTo(Math.max(0, latestEdge - 0.5), true);
          return;
        }
      } catch (e) {
      }
      if (video) {
        try {
          video.currentTime = Math.max(0, latestEdge - 1);
        } catch (e) {
        }
      }
    };
    try {
      if (typeof player.seekToLiveHead === "function") {
        player.seekToLiveHead();
        if (verifySnapTimer) nativeClearTimeout(verifySnapTimer);
        verifySnapTimer = nativeSetTimeout(() => {
          verifySnapTimer = null;
          if (!userIsRewound && isCurrentlyActiveLive(player) && !isAtLiveEdge(player) && getLiveDelay(player, video) > 15) {
            snapDirectToEdge();
          }
        }, 350);
        return;
      }
      if (edge > 0) {
        snapDirectToEdge();
      }
    } catch (e) {
    }
  }
  function isCurrentlyActiveLive(player) {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return false;
    if (!player) player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (!player) return false;
    if (typeof player.getVideoData === "function") {
      const vd = player.getVideoData();
      if (vd) {
        if (vd.isPostLiveDvr === true) return false;
        if (vd.isLive === false && !vd.isLiveDvr) return false;
        if (vd.isLive === true && !vd.isPostLiveDvr) return true;
      }
    }
    if (typeof player.isLive === "function") {
      try {
        const live = player.isLive();
        if (live === false) return false;
        if (live === true) return true;
      } catch (e) {
      }
    }
    if (!player.classList.contains("ytp-live")) {
      return false;
    }
    const liveBadge = player.querySelector(".ytp-live-badge");
    const isBadgeActive = !!(liveBadge && window.getComputedStyle(liveBadge).display !== "none");
    if (!isBadgeActive) {
      return false;
    }
    return true;
  }
  function getLiveDelay(player, video) {
    if (!video) return 0;
    if (!isCurrentlyActiveLive(player)) return 0;
    try {
      if (video.seekable && video.seekable.length > 0) {
        const liveEdge = video.seekable.end(video.seekable.length - 1);
        if (isFinite(liveEdge) && isFinite(video.currentTime)) {
          return Math.max(0, liveEdge - video.currentTime);
        }
      }
    } catch (e) {
    }
    return 0;
  }
  function checkLiveSync() {
    if (!currentConfig.autoLiveSync) return;
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (!player) {
      snapReadySince = 0;
      return;
    }
    if (!isCurrentlyActiveLive(player)) {
      snapReadySince = 0;
      try {
        const vd = typeof player.getVideoData === "function" ? player.getVideoData() : null;
        if (vd && (vd.isPostLiveDvr === true || vd.isLive === false && !vd.isLiveDvr)) {
          stopAutoLiveSyncTimer();
        }
      } catch (e) {
      }
      return;
    }
    const video = player.querySelector("video");
    if (!video || video.paused || video.ended) {
      snapReadySince = 0;
      return;
    }
    if (isAtLiveEdge(player)) {
      snapReadySince = 0;
      if (video.playbackRate !== 1) {
        video.playbackRate = 1;
      }
      return;
    }
    if (userIsRewound) {
      snapReadySince = 0;
      if (video.playbackRate !== 1) {
        video.playbackRate = 1;
      }
      return;
    }
    if (Date.now() - lastUserSeekTime < 8e3) {
      snapReadySince = 0;
      return;
    }
    if (video.readyState < 3 || player.classList.contains("ytp-loading")) {
      snapReadySince = 0;
      if (video.playbackRate !== 1) {
        video.playbackRate = 1;
      }
      return;
    }
    const delay = getLiveDelay(player, video);
    const now = Date.now();
    if (delay > LIVE_SNAP_THRESHOLD_SECONDS) {
      if (!snapReadySince) snapReadySince = now;
      if (now - snapReadySince >= LIVE_SNAP_STABLE_MS && now - lastSnapTime > 3e4) {
        lastSnapTime = now;
        snapReadySince = 0;
        snapToLive(player);
        video.playbackRate = 1;
      }
      return;
    }
    snapReadySince = 0;
    if (delay > LIVE_EDGE_TOLERANCE_SECONDS) {
      const rate = Math.min(MAX_CATCH_UP_RATE, Math.round((1.02 + delay * 5e-3) * 100) / 100);
      if (Math.abs(video.playbackRate - rate) >= 0.01) video.playbackRate = rate;
      return;
    }
    if (video.playbackRate !== 1) {
      video.playbackRate = 1;
    }
  }
  function checkInitialLiveSnap() {
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    if (hasExplicitLiveTimestamp()) return;
    if (initialSnapTimer) {
      nativeClearInterval(initialSnapTimer);
      initialSnapTimer = null;
    }
    const urlVid = getLiveVideoId();
    const initialDvrPatched = !!(currentConfig.unlockLiveDvr && urlVid && isLiveDvrPatchedVideo(urlVid));
    if (!currentConfig.autoLiveSync && !initialDvrPatched) return;
    let attempts = 0;
    let stableReadySince = 0;
    let nearLiveChecks = 0;
    initialSnapTimer = nativeSetInterval(() => {
      attempts++;
      const player = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (!player) {
        stableReadySince = 0;
        if (attempts >= 30) {
          nativeClearInterval(initialSnapTimer);
          initialSnapTimer = null;
        }
        return;
      }
      if (typeof player.getVideoData === "function") {
        const vd = player.getVideoData();
        if (vd && (vd.isPostLiveDvr === true || vd.isLive === false && !vd.isLiveDvr)) {
          nativeClearInterval(initialSnapTimer);
          initialSnapTimer = null;
          return;
        }
      }
      const vid = getLiveVideoId(player) || urlVid;
      const dvrPatched = !!(currentConfig.unlockLiveDvr && vid && isLiveDvrPatchedVideo(vid));
      if (!currentConfig.autoLiveSync && !dvrPatched) {
        nativeClearInterval(initialSnapTimer);
        initialSnapTimer = null;
        return;
      }
      if (isCurrentlyActiveLive(player)) {
        if (isAtLiveEdge(player)) {
          stableReadySince = 0;
          nativeClearInterval(initialSnapTimer);
          initialSnapTimer = null;
          return;
        }
        const video = player.querySelector("video");
        if (video && !video.paused) {
          if (video.readyState < 3 || player.classList.contains("ytp-loading")) {
            stableReadySince = 0;
            if (attempts >= 30) {
              nativeClearInterval(initialSnapTimer);
              initialSnapTimer = null;
            }
            return;
          }
          const delay = getLiveDelay(player, video);
          let seekableSpan = 0;
          try {
            if (video.seekable && video.seekable.length > 0) {
              seekableSpan = video.seekable.end(video.seekable.length - 1) - video.seekable.start(0);
            }
          } catch (e) {
          }
          const shouldSnap = shouldSnapOnInitialEntry({
            autoLiveSync: !!currentConfig.autoLiveSync,
            isPatchedDvr: dvrPatched,
            atLiveEdge: false,
            hasExplicitTimestamp: hasExplicitLiveTimestamp(),
            userIsRewound,
            delay,
            currentTime: video.currentTime || 0,
            seekableSpan
          });
          if (shouldSnap) {
            nearLiveChecks = 0;
            if (!stableReadySince) stableReadySince = Date.now();
            if (Date.now() - stableReadySince >= LIVE_SNAP_STABLE_MS) {
              nativeClearInterval(initialSnapTimer);
              initialSnapTimer = null;
              lastSnapTime = Date.now();
              snapToLive(player);
              return;
            }
          } else {
            stableReadySince = 0;
            nearLiveChecks++;
            if (userIsRewound || nearLiveChecks >= 4) {
              nativeClearInterval(initialSnapTimer);
              initialSnapTimer = null;
              return;
            }
          }
        } else {
          stableReadySince = 0;
        }
      } else {
        stableReadySince = 0;
      }
      if (attempts >= 30) {
        nativeClearInterval(initialSnapTimer);
        initialSnapTimer = null;
      }
    }, 500);
  }
  function stopAutoLiveSyncTimer() {
    if (autoLiveSyncTimer) {
      nativeClearInterval(autoLiveSyncTimer);
      autoLiveSyncTimer = null;
    }
    if (initialSnapTimer) {
      nativeClearInterval(initialSnapTimer);
      initialSnapTimer = null;
    }
    snapReadySince = 0;
  }
  function syncAutoLiveSyncTimer() {
    const isWatchRoute3 = location.pathname.startsWith("/watch") || location.pathname.startsWith("/live");
    if (!isWatchRoute3) {
      stopAutoLiveSyncTimer();
      return;
    }
    if (currentConfig.autoLiveSync) {
      if (!autoLiveSyncTimer) autoLiveSyncTimer = nativeSetInterval(checkLiveSync, 1e3);
      return;
    }
    if (autoLiveSyncTimer) {
      nativeClearInterval(autoLiveSyncTimer);
      autoLiveSyncTimer = null;
    }
    snapReadySince = 0;
  }
  function initAutoLiveSync() {
    if (autoLiveSyncInitialized) return;
    autoLiveSyncInitialized = true;
    onConfigChange(syncAutoLiveSyncTimer);
    syncAutoLiveSyncTimer();
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && currentConfig.autoLiveSync) {
        nativeSetTimeout(checkLiveSync, 1e3);
      }
    });
    document.addEventListener("click", (e) => {
      if (!e.isTrusted) return;
      if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
      if (e.target && e.target.closest && e.target.closest(".ytp-live-badge")) {
        const player = document.querySelector("#movie_player:not(#inline-preview-player)");
        if (player) {
          userIsRewound = false;
          lastUserSeekTime = 0;
          lastSnapTime = Date.now();
          nativeSetTimeout(() => {
            const p = document.querySelector("#movie_player:not(#inline-preview-player)");
            if (!p || userIsRewound || !isCurrentlyActiveLive(p)) return;
            const v = p.querySelector("video");
            if (!isAtLiveEdge(p) && getLiveDelay(p, v) > 10) {
              snapToLive(p);
            }
          }, 400);
        }
      }
      if (e.target && e.target.closest && e.target.closest(".ytp-progress-bar")) {
        const player = document.querySelector("#movie_player:not(#inline-preview-player)");
        if (!player || !isCurrentlyActiveLive(player)) return;
        recordUserSeek();
      }
    }, true);
    document.addEventListener("yt-navigate-start", () => {
      stopAutoLiveSyncTimer();
      resetAutoLiveState();
    });
    document.addEventListener("yt-navigate-finish", () => {
      resetAutoLiveState();
      syncAutoLiveSyncTimer();
      checkInitialLiveSnap();
    });
    document.addEventListener("yt-page-data-updated", () => {
      if (location.pathname.startsWith("/watch") || location.pathname.startsWith("/live")) {
        syncAutoLiveSyncTimer();
        if (!initialSnapTimer && !userIsRewound) {
          checkInitialLiveSnap();
        }
      }
    });
    window.addEventListener("popstate", () => {
      resetAutoLiveState();
      syncAutoLiveSyncTimer();
      checkInitialLiveSnap();
    });
  }

  // src/player/shortcuts.js
  function triggerCleanSeek(player) {
  }
  function getPlayerVideo(player) {
    return player.querySelector("video.html5-main-video") || player.querySelector("video");
  }
  function changeVolume(player, delta) {
    if (!player) return;
    try {
      if (delta > 0 && typeof player.volumeUp === "function") {
        player.volumeUp();
        if (typeof player.unMute === "function" && player.isMuted?.()) player.unMute();
        return;
      } else if (delta < 0 && typeof player.volumeDown === "function") {
        player.volumeDown();
        return;
      }
    } catch (e) {
    }
    try {
      if (typeof player.getVolume === "function" && typeof player.setVolume === "function") {
        const cur = player.getVolume();
        const next = Math.max(0, Math.min(100, cur + delta));
        player.setVolume(next);
        if (delta > 0 && typeof player.unMute === "function" && player.isMuted?.()) player.unMute();
        return;
      }
    } catch (e) {
    }
    const video = getPlayerVideo(player);
    if (video) {
      video.volume = Math.max(0, Math.min(1, video.volume + delta / 100));
    }
  }
  function isPlayerFullscreen(player) {
    if (!player) return false;
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fs) return false;
    return player.classList.contains("ytp-fullscreen") || typeof player.isFullscreen === "function" && player.isFullscreen();
  }
  function canUseAsdKeys(player) {
    if (!player) return false;
    return isPlayerFullscreen(player) || player.matches(":hover");
  }
  function dispatchYtSeek(key) {
    const keyCode = key === "j" ? 74 : key === "l" ? 76 : key === "k" ? 75 : 0;
    const code = key === "j" ? "KeyJ" : key === "l" ? "KeyL" : key === "k" ? "KeyK" : "";
    const evDown = new KeyboardEvent("keydown", {
      key,
      code,
      keyCode,
      which: keyCode,
      charCode: keyCode,
      bubbles: true,
      cancelable: true,
      composed: true
    });
    evDown._ytcDispatched = true;
    const evUp = new KeyboardEvent("keyup", {
      key,
      code,
      keyCode,
      which: keyCode,
      charCode: keyCode,
      bubbles: true,
      cancelable: true,
      composed: true
    });
    evUp._ytcDispatched = true;
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    const target = player || window;
    target.dispatchEvent(evDown);
    target.dispatchEvent(evUp);
  }
  var REPEAT_SEEK_INTERVAL_MS = 85;
  var lastRepeatSeekTime = 0;
  function shouldThrottleRepeatSeek(now, lastTime, isRepeat, minInterval = REPEAT_SEEK_INTERVAL_MS) {
    return !!isRepeat && now - lastTime < minInterval;
  }
  var keysBound = false;
  function bindGlobalKeys() {
    if (keysBound) return;
    keysBound = true;
    const handleKeyDown = (e) => {
      if (e._ytcDispatched) return;
      if (!currentConfig.keyboardControls) return;
      if (e.isComposing || e.keyCode === 229) return;
      const target = e.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      const code = e.code || "";
      const isNumpad = e.location === 3 || code.startsWith("Numpad") || e.keyCode >= 96 && e.keyCode <= 111 || e.keyCode === 12;
      const isVolumeAction = isNumpad && (code === "Numpad8" || e.key === "8" || e.key === "ArrowUp" || e.keyCode === 104 || e.keyCode === 38 || code === "Numpad2" || e.key === "2" || e.key === "ArrowDown" || e.keyCode === 98 || e.keyCode === 40);
      if (e.repeat && !isNumpad && !isVolumeAction) {
        return;
      }
      const player = document.querySelector("#movie_player:not(#inline-preview-player)") || document.querySelector("#movie_player");
      const isAsdKey = !isNumpad && (code === "KeyA" || code === "KeyS" || code === "KeyD");
      const asdAllowed = isAsdKey && canUseAsdKeys(player);
      let captured = false;
      let isSeekAction = false;
      if (isNumpad) {
        captured = true;
        if (code === "Numpad8" || e.key === "8" || e.key === "ArrowUp" || e.keyCode === 104 || e.keyCode === 38) {
          if (player) changeVolume(player, 5);
        } else if (code === "Numpad2" || e.key === "2" || e.key === "ArrowDown" || e.keyCode === 98 || e.keyCode === 40) {
          if (player) changeVolume(player, -5);
        } else if (code === "Numpad4" || e.key === "4" || e.key === "ArrowLeft" || e.keyCode === 100 || e.keyCode === 37) {
          const now = Date.now();
          if (!shouldThrottleRepeatSeek(now, lastRepeatSeekTime, e.repeat)) {
            lastRepeatSeekTime = now;
            dispatchYtSeek("j");
            isSeekAction = true;
          }
        } else if (code === "Numpad6" || e.key === "6" || e.key === "ArrowRight" || e.keyCode === 102 || e.keyCode === 39) {
          const now = Date.now();
          if (!shouldThrottleRepeatSeek(now, lastRepeatSeekTime, e.repeat)) {
            lastRepeatSeekTime = now;
            dispatchYtSeek("l");
            isSeekAction = true;
          }
        } else if (code === "Numpad5" || e.key === "5" || e.key === "Clear" || e.keyCode === 101 || e.keyCode === 12) {
          if (!e.repeat) dispatchYtSeek("k");
        }
      } else if (asdAllowed && code === "KeyA") {
        captured = true;
        dispatchYtSeek("j");
        isSeekAction = true;
      } else if (asdAllowed && code === "KeyS") {
        captured = true;
        dispatchYtSeek("k");
      } else if (asdAllowed && code === "KeyD") {
        captured = true;
        dispatchYtSeek("l");
        isSeekAction = true;
      }
      if (captured) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      } else if (["ArrowLeft", "ArrowRight", "j", "l", "J", "L"].includes(e.key)) {
        isSeekAction = true;
      }
      if (isSeekAction && player) {
        recordUserSeek();
        triggerCleanSeek(player);
      }
    };
    const handleKeyUp = (e) => {
      if (e._ytcDispatched) return;
      if (!currentConfig.keyboardControls) return;
      const target = e.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      const code = e.code || "";
      const isNumpad = e.location === 3 || code.startsWith("Numpad") || e.keyCode >= 96 && e.keyCode <= 111 || e.keyCode === 12;
      if (isNumpad) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
  }

  // src/player/timeLock.js
  init_config();
  init_nativeTimers();
  var timeLockInitialized = false;
  var isProgrammaticFix = false;
  var lastCorrectionTime = 0;
  var navTimers = [];
  var clickTimer = null;
  function clearNavTimers() {
    while (navTimers.length) {
      nativeClearTimeout(navTimers.pop());
    }
  }
  function normalizeTimeDisplay() {
    if (!currentConfig.lockElapsedTime) return;
    if (!location.pathname.startsWith("/watch") && !location.pathname.startsWith("/live")) return;
    const now = Date.now();
    if (now - lastCorrectionTime < 400) return;
    const player = document.querySelector("#movie_player:not(#inline-preview-player)");
    if (!player) return;
    if (player.classList.contains("ytp-live") || player.querySelector(".ytp-live-badge")) return;
    const currentEl = player.querySelector(".ytp-time-current");
    if (!currentEl) return;
    const text = (currentEl.textContent || "").trim();
    if (text.startsWith("-") || text.startsWith("−")) {
      lastCorrectionTime = now;
      isProgrammaticFix = true;
      const timeBtn = player.querySelector("button.ytp-time-display, .ytp-time-display button, .ytp-time-display") || currentEl;
      try {
        timeBtn.click();
      } catch (e) {
      }
      nativeSetTimeout(() => {
        isProgrammaticFix = false;
      }, 60);
    }
  }
  function initTimeLock() {
    if (timeLockInitialized) return;
    timeLockInitialized = true;
    document.addEventListener("click", (e) => {
      if (e.target && e.target.closest && e.target.closest(".ytp-live-badge")) return;
      const timeDisplay = e.target.closest && e.target.closest(".ytp-time-display");
      if (!timeDisplay) return;
      if (isProgrammaticFix) return;
      const player = document.querySelector("#movie_player:not(#inline-preview-player)");
      if (player && (player.classList.contains("ytp-live") || player.querySelector(".ytp-live-badge"))) return;
      if (clickTimer) nativeClearTimeout(clickTimer);
      clickTimer = nativeSetTimeout(normalizeTimeDisplay, 60);
    }, false);
    document.addEventListener("yt-navigate-start", clearNavTimers);
    document.addEventListener("yt-navigate-finish", () => {
      clearNavTimers();
      navTimers.push(
        nativeSetTimeout(normalizeTimeDisplay, 150),
        nativeSetTimeout(normalizeTimeDisplay, 500),
        nativeSetTimeout(normalizeTimeDisplay, 1200)
      );
    });
    document.addEventListener("play", (e) => {
      if (e.target && e.target.tagName === "VIDEO") {
        nativeSetTimeout(normalizeTimeDisplay, 100);
      }
    }, true);
  }

  // src/player/index.js
  init_ambientLight();

  // src/index.js
  init_chat();

  // src/ui/index.js
  init_sync();
  init_notifier();
  init_panel();
  init_perfMonitor();

  // src/optimization/codecBlocker.js
  init_config();
  var isHooked = false;
  function initCodecBlocker() {
    if (isHooked) return;
    isHooked = true;
    if (typeof window.MediaSource !== "undefined" && typeof window.MediaSource.isTypeSupported === "function") {
      const origIsTypeSupported = window.MediaSource.isTypeSupported.bind(window.MediaSource);
      window.MediaSource.isTypeSupported = function(type) {
        if (currentConfig.blockAv1 && typeof type === "string") {
          const lower = type.toLowerCase();
          if (lower.includes("av01") || lower.includes("av1.")) {
            return false;
          }
        }
        return origIsTypeSupported(type);
      };
    }
    if (typeof HTMLMediaElement !== "undefined" && HTMLMediaElement.prototype) {
      const origCanPlayType = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function(type) {
        if (currentConfig.blockAv1 && typeof type === "string") {
          const lower = type.toLowerCase();
          if (lower.includes("av01") || lower.includes("av1.")) {
            return "";
          }
        }
        return origCanPlayType.apply(this, arguments);
      };
    }
    if (navigator.mediaCapabilities && typeof navigator.mediaCapabilities.decodingInfo === "function") {
      const origDecodingInfo = navigator.mediaCapabilities.decodingInfo.bind(navigator.mediaCapabilities);
      navigator.mediaCapabilities.decodingInfo = function(config) {
        if (currentConfig.blockAv1 && config && config.video && typeof config.video.contentType === "string") {
          const lower = config.video.contentType.toLowerCase();
          if (lower.includes("av01") || lower.includes("av1.")) {
            return Promise.resolve({
              supported: false,
              smooth: false,
              powerEfficient: false
            });
          }
        }
        return origDecodingInfo(config);
      };
    }
  }

  // src/optimization/index.js
  init_chatMemoryGc();

  // src/optimization/audioOnly.js
  init_config();
  init_i18n();
  init_qualityManager();
  var audioBadgeElement = null;
  var lastQualityMode = null;
  function getPlayer2() {
    return document.querySelector("#movie_player:not(#inline-preview-player)");
  }
  function updateAudioBadgeText(badge) {
    if (!badge) return;
    const titleEl = badge.querySelector(".ytc-audio-badge-title");
    const subEl = badge.querySelector(".ytc-audio-badge-sub");
    if (titleEl) titleEl.textContent = t("audio_only_active_title");
    if (subEl) subEl.textContent = t("audio_only_active_sub");
  }
  function ensureAudioBadge(player) {
    if (!player) return;
    const existing = document.getElementById("ytc-audio-only-badge");
    if (existing) {
      audioBadgeElement = existing;
      updateAudioBadgeText(existing);
      return;
    }
    audioBadgeElement = document.createElement("div");
    audioBadgeElement.id = "ytc-audio-only-badge";
    const titleEl = document.createElement("div");
    titleEl.className = "ytc-audio-badge-title";
    const subEl = document.createElement("div");
    subEl.className = "ytc-audio-badge-sub";
    audioBadgeElement.append(titleEl, subEl);
    updateAudioBadgeText(audioBadgeElement);
    player.appendChild(audioBadgeElement);
  }
  function applyAudioOnlyState() {
    const isAudioOnly = !!currentConfig.audioOnlyMode;
    const root = document.documentElement;
    const body = document.body;
    root.classList.toggle("ytc-audio-only", isAudioOnly);
    if (body) body.classList.toggle("ytc-audio-only", isAudioOnly);
    const player = getPlayer2();
    if (isAudioOnly) {
      if (player) {
        ensureAudioBadge(player);
      }
    } else {
      const badge = document.getElementById("ytc-audio-only-badge");
      if (badge) badge.remove();
      audioBadgeElement = null;
    }
    if (lastQualityMode !== isAudioOnly) {
      lastQualityMode = isAudioOnly;
      scheduleApplyQuality({ force: true });
    }
  }
  function initAudioOnly() {
    applyAudioOnlyState();
  }

  // src/optimization/preventAutoPause.js
  init_config();
  init_utils();
  init_nativeTimers();
  var lactInterval = null;
  var dialogObserver = null;
  var preventAutoPauseBound = false;
  function refreshLact() {
    try {
      window._lact = Date.now();
    } catch (e) {
    }
  }
  function checkAndDismissPauseDialog() {
    if (!currentConfig.preventAutoPause) return;
    const dialogs = document.querySelectorAll("yt-confirm-dialog-renderer, tp-yt-paper-dialog");
    for (const dialog of dialogs) {
      if (dialog.offsetParent === null && dialog.style.display === "none") continue;
      const text = dialog.textContent || "";
      if (text.includes("Bạn vẫn đang xem") || text.includes("Video đã tạm dừng") || text.includes("Continue watching") || text.includes("Video paused")) {
        const confirmBtn = dialog.querySelector(
          '#confirm-button button, yt-button-renderer#confirm-button button, [aria-label*="Có" i], [aria-label*="Yes" i]'
        );
        if (confirmBtn) {
          confirmBtn.click();
        }
        const player = document.querySelector("#movie_player:not(#inline-preview-player)");
        if (player && typeof player.playVideo === "function") {
          player.playVideo();
        }
        break;
      }
    }
  }
  function syncPreventAutoPause() {
    if (!currentConfig.preventAutoPause) {
      stopPreventAutoPause();
      return;
    }
    if (!lactInterval) {
      lactInterval = nativeSetInterval(() => {
        if (currentConfig.preventAutoPause) {
          refreshLact();
        } else {
          stopPreventAutoPause();
        }
      }, 5 * 60 * 1e3);
      refreshLact();
    }
    if (!dialogObserver) {
      let debounceTimer = null;
      whenElement("ytd-popup-container", (popupTarget) => {
        if (!dialogObserver && currentConfig.preventAutoPause) {
          dialogObserver = new MutationObserver(() => {
            if (!currentConfig.preventAutoPause) return;
            if (debounceTimer) return;
            debounceTimer = nativeSetTimeout(() => {
              debounceTimer = null;
              checkAndDismissPauseDialog();
            }, 500);
          });
          dialogObserver.observe(popupTarget, { childList: true, subtree: true });
        }
      });
    }
  }
  function initPreventAutoPause() {
    if (!preventAutoPauseBound) {
      preventAutoPauseBound = true;
      onConfigChange(syncPreventAutoPause);
    }
    syncPreventAutoPause();
  }
  function stopPreventAutoPause() {
    if (lactInterval) {
      nativeClearInterval(lactInterval);
      lactInterval = null;
    }
    if (dialogObserver) {
      dialogObserver.disconnect();
      dialogObserver = null;
    }
  }

  // src/optimization/disableChapters.js
  init_config();
  var SVG_NS = "http://www.w3.org/2000/svg";
  var HEATMAP_GRADIENT_ID = "ytc-heat-map-gradient-def";
  var HEATMAP_CLIP_ID = "ytc-heat-map-clip";
  var HEATMAP_DEFAULT_MIN_DP = 0;
  var HEATMAP_DEFAULT_MAX_DP = 60;
  var chaptersHooked = false;
  var cachedWatchHeatmap = null;
  var heatmapObserver = null;
  var observedHeatmapContainer = null;
  var isSyncingUnifiedHeatmap = false;
  function isChapterEntityKey(key) {
    if (typeof key !== "string" || !key) return false;
    if (/CHAPTERS/i.test(key)) return true;
    if (typeof atob !== "function") return false;
    try {
      const decoded = atob(decodeURIComponent(key));
      return /CHAPTERS/i.test(decoded);
    } catch (e) {
      return false;
    }
  }
  function cleanPlayerBar(playerBar) {
    if (!playerBar || typeof playerBar !== "object") return false;
    let modified = false;
    const multi = playerBar.multiMarkersPlayerBarRenderer;
    if (multi && Array.isArray(multi.markersMap)) {
      const removedKeys = /* @__PURE__ */ new Set();
      const filtered = [];
      for (const entry of multi.markersMap) {
        if (!entry || typeof entry !== "object") {
          filtered.push(entry);
          continue;
        }
        const key = typeof entry.key === "string" ? entry.key : "";
        const hasChaptersArray = Array.isArray(entry.value?.chapters);
        const isChapterKey = /CHAPTERS/i.test(key);
        if (hasChaptersArray || isChapterKey) {
          if (entry.value?.heatmap) {
            delete entry.value.chapters;
            delete entry.value.onChapterRepeat;
            filtered.push(entry);
          } else if (key) {
            removedKeys.add(key);
          }
          modified = true;
        } else {
          filtered.push(entry);
        }
      }
      if (filtered.length !== multi.markersMap.length) {
        multi.markersMap = filtered;
      }
      if (multi.visibleOnLoad?.key && removedKeys.has(multi.visibleOnLoad.key)) {
        delete multi.visibleOnLoad;
        modified = true;
      }
    }
    const chaptered = playerBar.chapteredPlayerBarRenderer;
    if (chaptered && Array.isArray(chaptered.chapters) && chaptered.chapters.length > 0) {
      chaptered.chapters = [];
      modified = true;
    }
    return modified;
  }
  function cleanFrameworkEntities(root) {
    const mutations = root?.frameworkUpdates?.entityBatchUpdate?.mutations;
    const removedKeys = /* @__PURE__ */ new Set();
    let modified = false;
    if (Array.isArray(mutations)) {
      for (const mutation of mutations) {
        const markersList = mutation?.payload?.macroMarkersListEntity?.markersList;
        if (markersList?.markerType === "MARKER_TYPE_TIMESTAMPS" && Array.isArray(markersList.markers) && markersList.markers.length > 0) {
          markersList.markers = [];
          if (typeof mutation.entityKey === "string" && mutation.entityKey) {
            removedKeys.add(mutation.entityKey);
          }
          modified = true;
        }
      }
    }
    const endpoints = root?.onResponseReceivedEndpoints;
    if (Array.isArray(endpoints)) {
      for (const ep of endpoints) {
        const cmd = ep?.loadMarkersCommand;
        if (!cmd || typeof cmd !== "object") continue;
        if (Array.isArray(cmd.entityKeys)) {
          const nextEntityKeys = cmd.entityKeys.filter((k) => !removedKeys.has(k) && !isChapterEntityKey(k));
          if (nextEntityKeys.length !== cmd.entityKeys.length) {
            cmd.entityKeys = nextEntityKeys;
            modified = true;
          }
        }
        if (Array.isArray(cmd.visibleOnLoadKeys)) {
          const nextVisibleKeys = cmd.visibleOnLoadKeys.filter((k) => !removedKeys.has(k) && !isChapterEntityKey(k));
          if (nextVisibleKeys.length !== cmd.visibleOnLoadKeys.length) {
            cmd.visibleOnLoadKeys = nextVisibleKeys;
            modified = true;
          }
        }
      }
    }
    return modified;
  }
  function stripChaptersFromWatchData(data) {
    if (!data || typeof data !== "object") return false;
    let modified = false;
    const targets = [data, data.response, data.pageData, data.pageData?.response];
    for (const root of targets) {
      if (!root || typeof root !== "object") continue;
      const decorated = root.playerOverlays?.playerOverlayRenderer?.decoratedPlayerBarRenderer;
      const playerBars = [
        decorated?.decoratedPlayerBarRenderer?.playerBar,
        decorated?.playerBar
      ];
      for (const bar of playerBars) {
        if (cleanPlayerBar(bar)) modified = true;
      }
      if (cleanFrameworkEntities(root)) modified = true;
    }
    return modified;
  }
  function getCurrentWatchVideoId3() {
    if (typeof location === "undefined" || !location.pathname?.startsWith("/watch")) return "";
    try {
      return new URLSearchParams(location.search || "").get("v") || "";
    } catch (e) {
      return "";
    }
  }
  function extractWatchVideoId(data) {
    if (!data || typeof data !== "object") return "";
    const candidates = [data, data.response, data.pageData, data.pageData?.response];
    for (const root of candidates) {
      const vid = root?.currentVideoEndpoint?.watchEndpoint?.videoId || root?.endpoint?.watchEndpoint?.videoId;
      if (typeof vid === "string" && vid) return vid;
    }
    return "";
  }
  function extractHeatmapSpecFromData(data) {
    if (!data || typeof data !== "object") return null;
    const candidates = [data, data.response, data.pageData, data.pageData?.response];
    for (const root of candidates) {
      if (!root || typeof root !== "object") continue;
      const mutations = root.frameworkUpdates?.entityBatchUpdate?.mutations;
      if (Array.isArray(mutations)) {
        for (const mutation of mutations) {
          const list = mutation?.payload?.macroMarkersListEntity?.markersList;
          if (list?.markerType === "MARKER_TYPE_HEATMAP" && Array.isArray(list.markers) && list.markers.length > 0) {
            const meta = list.markersMetadata?.heatmapMetadata;
            return {
              minHeightDp: Number(meta?.minHeightDp ?? HEATMAP_DEFAULT_MIN_DP),
              maxHeightDp: Number(meta?.maxHeightDp ?? HEATMAP_DEFAULT_MAX_DP),
              markers: list.markers.map((m) => Number(m?.intensityScoreNormalized ?? 0))
            };
          }
        }
      }
      const decorated = root.playerOverlays?.playerOverlayRenderer?.decoratedPlayerBarRenderer;
      const playerBar = decorated?.decoratedPlayerBarRenderer?.playerBar || decorated?.playerBar;
      const markersMap = playerBar?.multiMarkersPlayerBarRenderer?.markersMap;
      if (Array.isArray(markersMap)) {
        for (const entry of markersMap) {
          const renderer = entry?.value?.heatmap?.heatmapRenderer;
          if (Array.isArray(renderer?.heatMarkers) && renderer.heatMarkers.length > 0) {
            return {
              minHeightDp: Number(renderer.minHeightDp ?? HEATMAP_DEFAULT_MIN_DP),
              maxHeightDp: Number(renderer.maxHeightDp ?? HEATMAP_DEFAULT_MAX_DP),
              markers: renderer.heatMarkers.map((m) => Number(m?.heatMarkerRenderer?.heatMarkerIntensityScoreNormalized ?? 0))
            };
          }
        }
      }
    }
    return null;
  }
  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }
  function bezierControlPoint(p, prev, next, reverse = false) {
    const a = prev || p;
    const b = next || p;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return {
      x: p.x + (reverse ? -dx : dx) * 0.2,
      y: p.y + (reverse ? -dy : dy) * 0.2
    };
  }
  function serializeSmoothHeatmapPath(points) {
    if (!Array.isArray(points) || points.length === 0) return "";
    let path = "";
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      if (i === 0) {
        path += `M ${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      } else {
        const c1 = bezierControlPoint(points[i - 1], points[i - 2], pt, false);
        const c2 = bezierControlPoint(pt, points[i - 1], points[i + 1], true);
        path += ` C ${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }
    }
    return path;
  }
  function buildUnifiedHeatmapPathFromMarkers(markers, minHeightDp = 0, maxHeightDp = 60) {
    if (!Array.isArray(markers) || markers.length === 0) return "";
    const safeMax = maxHeightDp > 0 ? maxHeightDp : HEATMAP_DEFAULT_MAX_DP;
    const minPct = minHeightDp / safeMax * 100;
    const step = 1e3 / markers.length;
    const points = [{ x: 0, y: 100 }];
    for (let i = 0; i < markers.length; i++) {
      const raw = markers[i];
      const score = typeof raw === "number" ? raw : Number(raw?.intensityScoreNormalized ?? raw?.heatMarkerRenderer?.heatMarkerIntensityScoreNormalized ?? 0);
      const x = (i + 0.5) * step;
      const y = 100 - clamp(score * 100, minPct, 100);
      points.push({ x, y });
      if (i === markers.length - 1) {
        points.push({ x: 1e3, y });
      }
    }
    points.push({ x: 1e3, y: 100 });
    return serializeSmoothHeatmapPath(points);
  }
  function parsePathEndPoints(d) {
    if (typeof d !== "string" || !d) return [];
    const pts = [];
    const tokens = d.match(/[MC]\s*[^MC]+/g) || [];
    for (const tok of tokens) {
      const nums = tok.slice(1).trim().split(/[\s,]+/).map(Number);
      if (tok[0] === "M" && nums.length >= 2 && Number.isFinite(nums[0]) && Number.isFinite(nums[1])) {
        pts.push({ x: nums[0], y: nums[1] });
      } else if (tok[0] === "C" && nums.length >= 6 && Number.isFinite(nums[4]) && Number.isFinite(nums[5])) {
        pts.push({ x: nums[4], y: nums[5] });
      }
    }
    return pts;
  }
  function buildUnifiedHeatmapPathFromSegments(segments) {
    if (!Array.isArray(segments) || segments.length === 0) return "";
    const lastSeg = segments[segments.length - 1];
    const totalW = Math.max(Number(lastSeg.left || 0) + Number(lastSeg.width || 0), 1);
    const collected = [];
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const nextSeg = segments[i + 1];
      const left = Number(seg.left || 0);
      const width = Number(seg.width || 0);
      const spanW = nextSeg ? Math.max(width, Number(nextSeg.left || 0) - left) : width;
      if (spanW <= 0) continue;
      const rawPts = parsePathEndPoints(seg.d);
      const interior = rawPts.filter((p) => {
        if ((p.x <= 0.1 || p.x >= 999.9) && Math.abs(p.y - 100) < 0.05) return false;
        return p.x > 0.1 && p.x < 999.9;
      });
      for (let j = 0; j < interior.length; j++) {
        const p = interior[j];
        if (i > 0 && j === 0 && collected.length > 0 && Math.abs(collected[collected.length - 1].y - p.y) < 0.25) {
          continue;
        }
        const gx = (left + p.x / 1e3 * spanW) / totalW * 1e3;
        if (collected.length > 0 && gx <= collected[collected.length - 1].x + 0.5) continue;
        collected.push({ x: clamp(gx, 0.5, 999.5), y: clamp(p.y, 0, 100) });
      }
    }
    if (collected.length === 0) return "";
    const unifiedPoints = [
      { x: 0, y: 100 },
      ...collected,
      { x: 1e3, y: collected[collected.length - 1].y },
      { x: 1e3, y: 100 }
    ];
    return serializeSmoothHeatmapPath(unifiedPoints);
  }
  function getActiveHeatmapSpec() {
    const currentVid = getCurrentWatchVideoId3();
    if (cachedWatchHeatmap && (!currentVid || cachedWatchHeatmap.videoId === currentVid)) {
      return cachedWatchHeatmap.spec;
    }
    if (typeof window !== "undefined" && window.ytInitialData) {
      const initVid = extractWatchVideoId(window.ytInitialData);
      if (!currentVid || !initVid || initVid === currentVid) {
        const spec = extractHeatmapSpecFromData(window.ytInitialData);
        if (spec) return spec;
      }
    }
    if (typeof document !== "undefined") {
      const flexy = document.querySelector("ytd-watch-flexy");
      const flexyData = flexy?.data || flexy?.playerData;
      if (flexyData) {
        const flexyVid = flexy.getAttribute?.("video-id") || extractWatchVideoId(flexyData);
        if (!currentVid || !flexyVid || flexyVid === currentVid) {
          const spec = extractHeatmapSpecFromData(flexyData);
          if (spec) return spec;
        }
      }
    }
    return null;
  }
  function buildUnifiedHeatmapPathFromDom(nativeChapters) {
    const segments = [];
    for (const el of nativeChapters) {
      const left = parseFloat(el.style?.left || "0") || 0;
      const width = parseFloat(el.style?.width || "0") || el.getBoundingClientRect?.().width || 0;
      const modern = el.querySelector(".ytp-modern-heat-map");
      const classic = el.querySelector(".ytp-heat-map-path");
      const d = (modern?.getAttribute("d") || classic?.getAttribute("d") || "").trim();
      if (d) {
        segments.push({ left, width, d });
      }
    }
    return buildUnifiedHeatmapPathFromSegments(segments);
  }
  function isModernHeatmapMode(sampleEl) {
    const modern = sampleEl?.querySelector(".ytp-modern-heat-map");
    return Boolean(modern && modern.getAttribute("d") && modern.style?.display !== "none");
  }
  function ensureSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    return el;
  }
  function createUnifiedHeatmapNode(pathD, modernMode) {
    const wrapper = document.createElement("div");
    wrapper.className = "ytp-heat-map-chapter ytc-unified-heatmap";
    wrapper.style.width = "100%";
    wrapper.style.left = "0px";
    const svg = ensureSvgEl("svg", {
      class: "ytp-heat-map-svg",
      height: "100%",
      preserveAspectRatio: "none",
      version: "1.1",
      viewBox: "0 0 1000 100",
      width: "100%"
    });
    const defs = ensureSvgEl("defs");
    const clipPath = ensureSvgEl("clipPath", { id: HEATMAP_CLIP_ID });
    const clipCurve = ensureSvgEl("path", {
      class: "ytp-heat-map-path",
      d: modernMode ? "" : pathD,
      fill: "white"
    });
    clipPath.appendChild(clipCurve);
    const grad = ensureSvgEl("linearGradient", {
      gradientUnits: "userSpaceOnUse",
      id: HEATMAP_GRADIENT_ID,
      x1: "0%",
      x2: "0%",
      y1: "0%",
      y2: "100%"
    });
    grad.appendChild(ensureSvgEl("stop", { offset: "0%", "stop-color": "white", "stop-opacity": "1" }));
    grad.appendChild(ensureSvgEl("stop", { offset: "100%", "stop-color": "white", "stop-opacity": "0" }));
    defs.appendChild(clipPath);
    defs.appendChild(grad);
    svg.appendChild(defs);
    const graphRect = ensureSvgEl("rect", {
      class: "ytp-heat-map-graph",
      "clip-path": `url(#${HEATMAP_CLIP_ID})`,
      fill: "white",
      "fill-opacity": "0.4",
      height: "100%",
      width: "100%",
      x: "0",
      y: "0"
    });
    const hoverRect = ensureSvgEl("rect", {
      class: "ytp-heat-map-hover",
      "clip-path": `url(#${HEATMAP_CLIP_ID})`,
      fill: "white",
      "fill-opacity": "0.7",
      height: "100%",
      width: "100%",
      x: "0",
      y: "0"
    });
    const modernPath = ensureSvgEl("path", {
      class: "ytp-modern-heat-map",
      d: modernMode ? pathD : "",
      fill: `url(#${HEATMAP_GRADIENT_ID})`,
      height: "100%",
      stroke: "white",
      "stroke-opacity": "1",
      "stroke-width": "2px",
      width: "100%",
      x: "0",
      y: "0"
    });
    if (modernMode) {
      graphRect.style.display = "none";
      hoverRect.style.display = "none";
    } else {
      modernPath.style.display = "none";
    }
    svg.appendChild(graphRect);
    svg.appendChild(hoverRect);
    svg.appendChild(modernPath);
    wrapper.appendChild(svg);
    return wrapper;
  }
  function updateUnifiedHeatmapNode(wrapper, pathD, modernMode) {
    const clipCurve = wrapper.querySelector(".ytp-heat-map-path");
    const graphRect = wrapper.querySelector(".ytp-heat-map-graph");
    const hoverRect = wrapper.querySelector(".ytp-heat-map-hover");
    const modernPath = wrapper.querySelector(".ytp-modern-heat-map");
    if (modernMode) {
      if (clipCurve) clipCurve.setAttribute("d", "");
      if (graphRect) graphRect.style.display = "none";
      if (hoverRect) hoverRect.style.display = "none";
      if (modernPath) {
        modernPath.style.display = "";
        modernPath.setAttribute("d", pathD);
      }
    } else {
      if (clipCurve) clipCurve.setAttribute("d", pathD);
      if (graphRect) graphRect.style.display = "";
      if (hoverRect) hoverRect.style.display = "";
      if (modernPath) {
        modernPath.style.display = "none";
        modernPath.setAttribute("d", "");
      }
    }
  }
  function disconnectHeatmapObserver() {
    if (heatmapObserver) {
      heatmapObserver.disconnect();
      heatmapObserver = null;
    }
    observedHeatmapContainer = null;
  }
  function observeHeatmapContainer(container) {
    if (typeof MutationObserver !== "function" || !container) return;
    if (observedHeatmapContainer === container && heatmapObserver) return;
    disconnectHeatmapObserver();
    observedHeatmapContainer = container;
    heatmapObserver = new MutationObserver(() => {
      if (isSyncingUnifiedHeatmap) return;
      syncDisableChaptersUI();
    });
    heatmapObserver.observe(container, { childList: true });
  }
  function clearUnifiedHeatmap() {
    disconnectHeatmapObserver();
    if (typeof document === "undefined") return;
    const containers = document.querySelectorAll("#movie_player .ytp-heat-map-container.ytc-unified-heatmap-active, #movie_player .ytp-heat-map-container");
    for (const container of containers) {
      container.classList?.remove("ytc-unified-heatmap-active");
      const unified = container.querySelector(".ytc-unified-heatmap");
      if (unified) unified.remove();
    }
  }
  function syncDisableChaptersUI() {
    if (typeof document === "undefined") return;
    const isWatch = typeof location !== "undefined" && location.pathname?.startsWith("/watch");
    if (!currentConfig.disableChapters || !isWatch) {
      clearUnifiedHeatmap();
      return;
    }
    const container = document.querySelector("#movie_player .ytp-heat-map-container");
    if (!container) return;
    observeHeatmapContainer(container);
    const children = Array.from(container.children || []);
    const nativeChapters = children.filter(
      (el) => el.classList?.contains("ytp-heat-map-chapter") && !el.classList?.contains("ytc-unified-heatmap")
    );
    if (nativeChapters.length <= 1) {
      container.classList?.remove("ytc-unified-heatmap-active");
      const stale = container.querySelector(".ytc-unified-heatmap");
      if (stale) stale.remove();
      return;
    }
    const spec = getActiveHeatmapSpec();
    const pathD = spec ? buildUnifiedHeatmapPathFromMarkers(spec.markers, spec.minHeightDp, spec.maxHeightDp) : buildUnifiedHeatmapPathFromDom(nativeChapters);
    if (!pathD) return;
    const modernMode = isModernHeatmapMode(nativeChapters[0]);
    isSyncingUnifiedHeatmap = true;
    try {
      let unified = container.querySelector(".ytc-unified-heatmap");
      if (!unified) {
        unified = createUnifiedHeatmapNode(pathD, modernMode);
        container.appendChild(unified);
      } else {
        updateUnifiedHeatmapNode(unified, pathD, modernMode);
      }
      container.classList.add("ytc-unified-heatmap-active");
    } finally {
      isSyncingUnifiedHeatmap = false;
    }
  }
  function initDisableChaptersHook() {
    if (chaptersHooked) return;
    chaptersHooked = true;
    try {
      const existingDesc = Object.getOwnPropertyDescriptor(window, "ytInitialData");
      let _val = window.ytInitialData;
      if (_val && currentConfig.disableChapters) {
        stripChaptersFromWatchData(_val);
      }
      if (!existingDesc || existingDesc.configurable !== false) {
        Object.defineProperty(window, "ytInitialData", {
          get() {
            return existingDesc && existingDesc.get ? existingDesc.get.call(this) : _val;
          },
          set(newVal) {
            if (currentConfig.disableChapters && newVal) {
              try {
                stripChaptersFromWatchData(newVal);
              } catch (e) {
              }
            }
            if (existingDesc && existingDesc.set) {
              existingDesc.set.call(this, newVal);
            }
            _val = newVal;
          },
          configurable: true,
          enumerable: true
        });
      }
    } catch (e) {
    }
    try {
      const origParse = JSON.parse;
      JSON.parse = function(text, reviver) {
        const res = origParse.call(this, text, reviver);
        if (currentConfig.disableChapters && typeof text === "string" && text.length > 200 && (text.indexOf("multiMarkersPlayerBarRenderer") !== -1 || text.indexOf("chapteredPlayerBarRenderer") !== -1 || text.indexOf("MARKER_TYPE_TIMESTAMPS") !== -1)) {
          try {
            stripChaptersFromWatchData(res);
          } catch (e) {
          }
        }
        return res;
      };
    } catch (e) {
    }
    try {
      if (typeof window.Response !== "undefined" && window.Response.prototype && typeof window.Response.prototype.json === "function") {
        const origRespJson = window.Response.prototype.json;
        window.Response.prototype.json = function() {
          const promise = origRespJson.call(this);
          if (currentConfig.disableChapters && typeof this.url === "string" && (this.url.includes("/youtubei/v1/next") || this.url.includes("/youtubei/v1/get_watch"))) {
            return promise.then((res) => {
              try {
                stripChaptersFromWatchData(res);
              } catch (e) {
              }
              return res;
            });
          }
          return promise;
        };
      }
    } catch (e) {
    }
    if (typeof document !== "undefined") {
      document.addEventListener("yt-page-data-fetched", (evt) => {
        try {
          const pageData = evt?.detail?.pageData;
          const spec = extractHeatmapSpecFromData(pageData);
          if (spec) {
            const vid = extractWatchVideoId(pageData) || getCurrentWatchVideoId3();
            cachedWatchHeatmap = { videoId: vid, spec };
          } else if (getCurrentWatchVideoId3()) {
            cachedWatchHeatmap = null;
          }
          if (currentConfig.disableChapters) {
            stripChaptersFromWatchData(pageData);
            if (window.ytInitialData) stripChaptersFromWatchData(window.ytInitialData);
            const flexy = document.querySelector("ytd-watch-flexy");
            if (flexy?.data) stripChaptersFromWatchData(flexy.data);
          }
        } catch (e) {
        }
      }, true);
      document.addEventListener("yt-navigate-start", () => {
        clearUnifiedHeatmap();
      }, true);
    }
  }

  // src/optimization/sponsorBlock.js
  init_config();
  init_utils();
  var SB_API_BASE = "https://sponsor.ajay.app/api/skipSegments";
  var DEFAULT_SPONSOR_CATEGORIES = ["sponsor"];
  var SB_ACTION_TYPES = ["skip", "mute"];
  var SB_CACHE_TTL_MS = 5 * 60 * 1e3;
  var SB_CACHE_MAX_ENTRIES = 20;
  var SB_SKIP_COOLDOWN_MS = 2500;
  var SB_VIDEO_EVENTS = ["timeupdate", "seeking", "emptied", "durationchange", "loadedmetadata"];
  var segmentCache = /* @__PURE__ */ new Map();
  var recentlySkipped = /* @__PURE__ */ new Map();
  var initialized2 = false;
  var currentVideoId2 = "";
  var currentSegments = [];
  var boundVideo3 = null;
  var mutedBySegmentUuid = null;
  var savedPreMuteState = null;
  var fetchGeneration = 0;
  var activeAbortController3 = null;
  var lastVideoTime = 0;
  function extractWatchVideoIdFromUrl(href = typeof location !== "undefined" ? location.href : "") {
    return extractVideoIdFromUrl(href);
  }
  async function computeSha256Prefix(videoId, prefixLen = 4) {
    const cryptoObj = globalThis.crypto;
    if (!videoId || !cryptoObj?.subtle || typeof TextEncoder === "undefined") return null;
    try {
      const digest = await cryptoObj.subtle.digest("SHA-256", new TextEncoder().encode(videoId));
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, prefixLen);
    } catch (e) {
      return null;
    }
  }
  function normalizeSponsorSegmentsPayload(payload, targetVideoId) {
    if (!Array.isArray(payload) || payload.length === 0) return [];
    let rawSegments = [];
    if (payload[0] && Array.isArray(payload[0].segments)) {
      const match = payload.find((item) => item && item.videoID === targetVideoId);
      rawSegments = match?.segments || [];
    } else if (payload[0] && Array.isArray(payload[0].segment)) {
      rawSegments = payload;
    }
    return rawSegments.filter(
      (item) => item && Array.isArray(item.segment) && item.segment.length >= 2 && Number.isFinite(Number(item.segment[0])) && Number.isFinite(Number(item.segment[1])) && Number(item.segment[1]) > Number(item.segment[0])
    ).map((item) => ({
      start: Number(item.segment[0]),
      end: Number(item.segment[1]),
      category: String(item.category || "sponsor"),
      actionType: item.actionType === "mute" ? "mute" : "skip",
      uuid: String(item.UUID || `${item.segment[0]}-${item.segment[1]}`)
    })).sort((a, b) => a.start - b.start);
  }
  function computeSponsorBarSegments(segments, duration) {
    if (!Array.isArray(segments) || segments.length === 0 || !Number.isFinite(duration) || duration <= 0) {
      return [];
    }
    const markers = [];
    for (const seg of segments) {
      const start = Math.max(0, Math.min(duration, Number(seg.start)));
      const end = Math.max(start, Math.min(duration, Number(seg.end)));
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
      const leftPct = Math.min(100, start / duration * 100);
      const rawWidthPct = (end - start) / duration * 100;
      const widthPct = Math.min(100 - leftPct, Math.max(0.35, rawWidthPct));
      markers.push({
        uuid: seg.uuid,
        category: seg.category,
        actionType: seg.actionType,
        leftPct,
        widthPct
      });
    }
    return markers;
  }
  function evaluateSponsorPlayback(currentTime, segments, options = {}) {
    const {
      mutedUuid = null,
      cooldownMap = recentlySkipped,
      now = Date.now()
    } = options;
    if (!Number.isFinite(currentTime) || !Array.isArray(segments) || segments.length === 0) {
      return mutedUuid ? { type: "unmute" } : null;
    }
    let activeMuteSeg = null;
    for (const seg of segments) {
      if (seg.actionType === "mute") {
        if (currentTime >= seg.start && currentTime < seg.end - 0.15) {
          activeMuteSeg = seg;
          break;
        }
        continue;
      }
      if (currentTime >= seg.start && currentTime < seg.end - 0.25) {
        const skipUntil = cooldownMap?.get?.(seg.uuid) || 0;
        if (skipUntil > now) continue;
        return { type: "skip", segment: seg };
      }
    }
    if (activeMuteSeg) {
      if (mutedUuid !== activeMuteSeg.uuid) {
        return { type: "mute", segment: activeMuteSeg };
      }
      return null;
    }
    if (mutedUuid) {
      return { type: "unmute" };
    }
    return null;
  }
  function getCachedSegments(videoId, now = Date.now()) {
    const entry = segmentCache.get(videoId);
    if (!entry) return null;
    if (now - entry.ts > SB_CACHE_TTL_MS) {
      segmentCache.delete(videoId);
      return null;
    }
    return entry.segments;
  }
  function setCachedSegments(videoId, segments, now = Date.now()) {
    if (segmentCache.size >= SB_CACHE_MAX_ENTRIES) {
      const oldestKey = segmentCache.keys().next().value;
      if (oldestKey !== void 0) segmentCache.delete(oldestKey);
    }
    segmentCache.set(videoId, { ts: now, segments });
  }
  function isLiveStreamPlayer() {
    try {
      const player = document.querySelector("#movie_player:not(#inline-preview-player)") || document.getElementById("movie_player");
      if (!player) return false;
      const vd = player.getVideoData?.();
      if (vd && vd.isLive === true && !vd.isPostLiveDvr) return true;
      return player.classList.contains("ytp-live") && !!player.querySelector(".ytp-live-badge");
    } catch (e) {
      return false;
    }
  }
  function buildSponsorQueryUrl(prefix, videoId, categories = DEFAULT_SPONSOR_CATEGORIES) {
    const params = new URLSearchParams();
    categories.forEach((c) => params.append("category", c));
    SB_ACTION_TYPES.forEach((a) => params.append("actionType", a));
    if (prefix) {
      return `${SB_API_BASE}/${encodeURIComponent(prefix)}?${params.toString()}`;
    }
    params.set("videoID", videoId);
    return `${SB_API_BASE}?${params.toString()}`;
  }
  async function fetchSponsorSegments(videoId, generationOverride = null) {
    if (!videoId || !currentConfig.sponsorBlock) return [];
    const generation = generationOverride !== null ? generationOverride : ++fetchGeneration;
    const cached = getCachedSegments(videoId);
    if (cached !== null) return cached;
    if (activeAbortController3) {
      try {
        activeAbortController3.abort();
      } catch (e) {
      }
      activeAbortController3 = null;
    }
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    activeAbortController3 = ctrl;
    try {
      const prefix = await computeSha256Prefix(videoId, 4);
      if (generation !== fetchGeneration || !currentConfig.sponsorBlock) return [];
      const url = buildSponsorQueryUrl(prefix, videoId);
      const res = await fetch(url, { signal: ctrl ? ctrl.signal : void 0 });
      if (generation !== fetchGeneration || !currentConfig.sponsorBlock) return [];
      if (res.status === 404) {
        setCachedSegments(videoId, []);
        return [];
      }
      if (!res.ok) return [];
      const data = await res.json();
      const normalized = normalizeSponsorSegmentsPayload(data, videoId);
      setCachedSegments(videoId, normalized);
      return normalized;
    } catch (e) {
      return [];
    } finally {
      if (activeAbortController3 === ctrl) activeAbortController3 = null;
    }
  }
  function restorePreMuteState(video = boundVideo3) {
    if (mutedBySegmentUuid !== null && video) {
      try {
        video.muted = savedPreMuteState !== null ? savedPreMuteState : false;
      } catch (e) {
      }
    }
    mutedBySegmentUuid = null;
    savedPreMuteState = null;
  }
  function onVideoTimeUpdate() {
    if (!currentConfig.sponsorBlock || !boundVideo3 || boundVideo3.paused || !currentSegments.length) return;
    if (isLiveStreamPlayer()) {
      stopSponsorBlock();
      return;
    }
    const currentTime = boundVideo3.currentTime;
    lastVideoTime = currentTime;
    const action = evaluateSponsorPlayback(currentTime, currentSegments, {
      mutedUuid: mutedBySegmentUuid,
      cooldownMap: recentlySkipped
    });
    if (!action) return;
    if (action.type === "skip") {
      const seg = action.segment;
      recentlySkipped.set(seg.uuid, Date.now() + SB_SKIP_COOLDOWN_MS);
      const safeEnd = Number.isFinite(boundVideo3.duration) && boundVideo3.duration > 0 ? Math.min(seg.end, Math.max(0, boundVideo3.duration - 0.1)) : seg.end;
      try {
        boundVideo3.currentTime = safeEnd;
      } catch (e) {
      }
    } else if (action.type === "mute") {
      if (mutedBySegmentUuid === null) {
        savedPreMuteState = !!boundVideo3.muted;
      }
      mutedBySegmentUuid = action.segment.uuid;
      try {
        boundVideo3.muted = true;
      } catch (e) {
      }
    } else if (action.type === "unmute") {
      restorePreMuteState(boundVideo3);
    }
  }
  function clearSponsorTimeline() {
    if (typeof document === "undefined") return;
    document.querySelectorAll(".ytc-sb-bar").forEach((el) => el.remove());
  }
  function renderSponsorTimeline() {
    if (typeof document === "undefined") return;
    if (!currentConfig.sponsorBlock || !currentSegments.length || isLiveStreamPlayer()) {
      clearSponsorTimeline();
      return;
    }
    const player = document.querySelector("#movie_player:not(#inline-preview-player)") || document.getElementById("movie_player");
    const progressBar = player?.querySelector?.(".ytp-progress-bar");
    if (!progressBar) return;
    const videoDur = Number.isFinite(boundVideo3?.duration) && boundVideo3.duration > 0 ? boundVideo3.duration : 0;
    const playerDur = typeof player.getDuration === "function" ? Number(player.getDuration()) : 0;
    const duration = videoDur || (Number.isFinite(playerDur) && playerDur > 0 ? playerDur : 0);
    const markers = computeSponsorBarSegments(currentSegments, duration);
    if (!markers.length) {
      clearSponsorTimeline();
      return;
    }
    const sig = `${currentVideoId2}:${Math.round(duration * 10)}:${markers.length}`;
    let bar = progressBar.querySelector("#ytc-sb-bar");
    if (bar && bar._ytcRenderSig === sig) return;
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ytc-sb-bar";
      bar.className = "ytc-sb-bar";
      bar.setAttribute("aria-hidden", "true");
      progressBar.appendChild(bar);
    }
    const nodes = markers.map((m) => {
      const segEl = document.createElement("div");
      segEl.className = "ytc-sb-segment";
      segEl.style.left = `${m.leftPct.toFixed(4)}%`;
      segEl.style.width = `${m.widthPct.toFixed(4)}%`;
      return segEl;
    });
    bar.replaceChildren(...nodes);
    bar._ytcRenderSig = sig;
  }
  function onVideoSeeking() {
    if (!boundVideo3) return;
    const tNow = boundVideo3.currentTime;
    if (Math.abs(tNow - lastVideoTime) > 1.2) {
      const now = Date.now();
      for (const seg of currentSegments) {
        if (seg.actionType === "skip" && tNow >= seg.start && tNow < seg.end) {
          recentlySkipped.set(seg.uuid, now + SB_SKIP_COOLDOWN_MS);
        }
      }
    }
    lastVideoTime = tNow;
  }
  function onVideoEmptied() {
    restorePreMuteState();
    recentlySkipped.clear();
    clearSponsorTimeline();
  }
  function attachVideoListeners(video) {
    if (!video || video === boundVideo3) return;
    detachVideoListeners();
    boundVideo3 = video;
    lastVideoTime = video.currentTime || 0;
    boundVideo3.addEventListener("timeupdate", onVideoTimeUpdate, { passive: true });
    boundVideo3.addEventListener("seeking", onVideoSeeking, { passive: true });
    boundVideo3.addEventListener("emptied", onVideoEmptied, { passive: true });
    boundVideo3.addEventListener("durationchange", renderSponsorTimeline, { passive: true });
    boundVideo3.addEventListener("loadedmetadata", renderSponsorTimeline, { passive: true });
  }
  function detachVideoListeners() {
    if (!boundVideo3) return;
    restorePreMuteState(boundVideo3);
    SB_VIDEO_EVENTS.forEach((evt) => {
      if (evt === "timeupdate") boundVideo3.removeEventListener(evt, onVideoTimeUpdate);
      else if (evt === "seeking") boundVideo3.removeEventListener(evt, onVideoSeeking);
      else if (evt === "emptied") boundVideo3.removeEventListener(evt, onVideoEmptied);
      else boundVideo3.removeEventListener(evt, renderSponsorTimeline);
    });
    boundVideo3 = null;
  }
  function findActiveWatchVideo() {
    const player = document.querySelector("#movie_player:not(#inline-preview-player)") || document.getElementById("movie_player");
    return player?.querySelector?.("video.html5-main-video, video") || null;
  }
  function stopSponsorBlock() {
    fetchGeneration++;
    if (activeAbortController3) {
      try {
        activeAbortController3.abort();
      } catch (e) {
      }
      activeAbortController3 = null;
    }
    detachVideoListeners();
    clearSponsorTimeline();
    currentVideoId2 = "";
    currentSegments = [];
    recentlySkipped.clear();
  }
  async function syncSponsorBlock() {
    if (!currentConfig.sponsorBlock || typeof location === "undefined") {
      stopSponsorBlock();
      return;
    }
    const vid = extractWatchVideoIdFromUrl(location.href);
    if (!vid || isLiveStreamPlayer()) {
      stopSponsorBlock();
      return;
    }
    const video = findActiveWatchVideo();
    if (video) attachVideoListeners(video);
    if (vid === currentVideoId2 && currentSegments.length > 0) {
      renderSponsorTimeline();
      return;
    }
    const prevVid = currentVideoId2;
    currentVideoId2 = vid;
    if (prevVid !== vid) {
      currentSegments = [];
      recentlySkipped.clear();
      restorePreMuteState();
      clearSponsorTimeline();
    }
    const myGen = ++fetchGeneration;
    const segments = await fetchSponsorSegments(vid, myGen);
    if (!currentConfig.sponsorBlock || extractWatchVideoIdFromUrl(location.href) !== vid || fetchGeneration !== myGen || isLiveStreamPlayer()) {
      return;
    }
    currentVideoId2 = vid;
    currentSegments = segments;
    const activeVideo2 = findActiveWatchVideo();
    if (activeVideo2) attachVideoListeners(activeVideo2);
    renderSponsorTimeline();
  }
  function initSponsorBlock() {
    if (!initialized2) {
      initialized2 = true;
      onConfigChange(syncSponsorBlock);
      document.addEventListener("yt-navigate-start", () => {
        restorePreMuteState();
        recentlySkipped.clear();
        clearSponsorTimeline();
        currentSegments = [];
        currentVideoId2 = "";
      });
      document.addEventListener("yt-navigate-finish", syncSponsorBlock);
      document.addEventListener("yt-page-data-updated", syncSponsorBlock);
      document.addEventListener("loadedmetadata", (event) => {
        if (!currentConfig.sponsorBlock) return;
        const v = event.target;
        if (v?.tagName === "VIDEO" && v.closest?.("#movie_player:not(#inline-preview-player)")) {
          attachVideoListeners(v);
          syncSponsorBlock();
        }
      }, true);
    }
    syncSponsorBlock();
  }

  // src/optimization/cpuTamer.js
  init_config();
  init_nativeTimers();
  var TICK_ELEMENT_ID = "ytc-af-tick";
  var WATCHDOG_INTERVAL_MS = 125;
  var COALESCE_WINDOW_MS = 800;
  var isHooked2 = false;
  var isRuntimeActive = false;
  var listenersRegistered = false;
  var deferredExternal = false;
  var cleanIframeUpgraded = false;
  var lastPlaybackTime = 0;
  var refSetTimeout = nativeSetTimeout;
  var refSetInterval = nativeSetInterval;
  var refClearTimeout = nativeClearTimeout;
  var refClearInterval = nativeClearInterval;
  var refRaf = nativeRequestAnimationFrame;
  var tickElement = null;
  var pendingFrameResolve = null;
  var lastWatchdogResolve = null;
  var watchdogIntervalId = null;
  var frameTokenCounter = 0;
  var activeFramePromise = null;
  var pendingTimerIds = /* @__PURE__ */ new Set();
  function hasExternalCpuTamer(win = typeof window !== "undefined" ? window : globalThis) {
    if (!win) return false;
    return !!(win.nzsxclvflluv || typeof win.__j6YiAc__ === "number" && !win.__ytcCpuTamerActive);
  }
  function shouldCoalesceTimer(nowMs, playbackMs, lastCallMs, windowMs = COALESCE_WINDOW_MS) {
    if (!Number.isFinite(nowMs) || !Number.isFinite(playbackMs) || !Number.isFinite(lastCallMs)) {
      return false;
    }
    return playbackMs > 0 && nowMs - playbackMs < windowMs && nowMs - lastCallMs < windowMs;
  }
  function onPlaybackTimeUpdate() {
    lastPlaybackTime = Date.now();
  }
  function ensureTickElement() {
    if (typeof document === "undefined" || !document.documentElement) return null;
    if (tickElement && tickElement.isConnected) return tickElement;
    const existing = document.getElementById(TICK_ELEMENT_ID);
    if (existing) {
      tickElement = existing;
      return existing;
    }
    const el = document.createElementNS("http://www.w3.org/2000/svg", "ytcframe");
    if (!("onanimationiteration" in el)) return null;
    el.id = TICK_ELEMENT_ID;
    el.onanimationiteration = null;
    document.documentElement.insertBefore(el, document.documentElement.firstChild);
    tickElement = el;
    return el;
  }
  function triggerPendingFrame() {
    const resolve = pendingFrameResolve;
    if (!resolve) return;
    pendingFrameResolve = null;
    lastWatchdogResolve = null;
    if (tickElement) tickElement.onanimationiteration = null;
    frameTokenCounter = frameTokenCounter + 1 & 1073741823;
    resolve(frameTokenCounter);
  }
  function waitForNextFrame() {
    if (activeFramePromise) return activeFramePromise;
    activeFramePromise = new Promise((resolve) => {
      const done = (token) => {
        activeFramePromise = null;
        resolve(token);
      };
      pendingFrameResolve = done;
      const el = ensureTickElement();
      if (el) {
        el.onanimationiteration = triggerPendingFrame;
      } else {
        refRaf(() => {
          if (pendingFrameResolve === done) {
            pendingFrameResolve = null;
            frameTokenCounter = frameTokenCounter + 1 & 1073741823;
            done(frameTokenCounter);
          }
        });
      }
    });
    return activeFramePromise;
  }
  function upgradeNativeTimersFromCleanIframe(win) {
    if (typeof document === "undefined" || !win || deferredExternal) return;
    try {
      const frameId = "ytc-clean-timers-frame";
      if (document.getElementById(frameId)) return;
      const frame = document.createElement("iframe");
      frame.id = frameId;
      frame.sandbox = "allow-same-origin";
      const holder = document.createElement("noscript");
      holder.appendChild(frame);
      const attach = () => {
        const root = document.documentElement;
        if (!root || deferredExternal) return;
        root.appendChild(holder);
        try {
          const fc = frame.contentWindow;
          if (fc && typeof fc.setTimeout === "function" && typeof fc.setInterval === "function") {
            refSetTimeout = fc.setTimeout.bind(win);
            refSetInterval = fc.setInterval.bind(win);
            refClearTimeout = fc.clearTimeout.bind(win);
            refClearInterval = fc.clearInterval.bind(win);
            if (typeof fc.requestAnimationFrame === "function") {
              refRaf = fc.requestAnimationFrame.bind(win);
            }
          }
        } catch (e) {
        }
        const removeHolder = () => {
          try {
            holder.remove();
          } catch (e) {
          }
        };
        if (document.readyState !== "loading") {
          nativeSetTimeout(removeHolder, 200);
        } else {
          win.addEventListener("DOMContentLoaded", () => nativeSetTimeout(removeHolder, 200), { once: true });
        }
      };
      if (document.documentElement) {
        attach();
      } else {
        win.addEventListener("DOMContentLoaded", attach, { once: true });
      }
    } catch (e) {
    }
  }
  function stopCpuTamerRuntime() {
    isRuntimeActive = false;
    if (typeof document !== "undefined") {
      document.removeEventListener("timeupdate", onPlaybackTimeUpdate, true);
    }
    if (watchdogIntervalId !== null) {
      refClearInterval(watchdogIntervalId);
      watchdogIntervalId = null;
    }
    if (tickElement) {
      tickElement.onanimationiteration = null;
      try {
        tickElement.remove();
      } catch (e) {
      }
      tickElement = null;
    }
    triggerPendingFrame();
    pendingTimerIds.clear();
    lastWatchdogResolve = null;
    try {
      if (typeof window !== "undefined") delete window.__ytcCpuTamerActive;
    } catch (e) {
    }
  }
  function syncCpuTamerState() {
    const win = typeof window !== "undefined" ? window : globalThis;
    if (!currentConfig.cpuTamer || deferredExternal || hasExternalCpuTamer(win)) {
      if (hasExternalCpuTamer(win)) deferredExternal = true;
      stopCpuTamerRuntime();
      return;
    }
    if (isRuntimeActive) return;
    isRuntimeActive = true;
    if (!cleanIframeUpgraded) {
      cleanIframeUpgraded = true;
      upgradeNativeTimersFromCleanIframe(win);
    }
    try {
      if (win) win.__ytcCpuTamerActive = true;
    } catch (e) {
    }
    if (typeof document !== "undefined") {
      document.addEventListener("timeupdate", onPlaybackTimeUpdate, true);
    }
    ensureTickElement();
    if (watchdogIntervalId === null) {
      watchdogIntervalId = refSetInterval(() => {
        if (!isRuntimeActive) {
          stopCpuTamerRuntime();
          return;
        }
        if (lastWatchdogResolve === pendingFrameResolve) {
          if (lastWatchdogResolve !== null) {
            triggerPendingFrame();
          }
        } else {
          lastWatchdogResolve = pendingFrameResolve;
        }
      }, WATCHDOG_INTERVAL_MS);
    }
  }
  function initCpuTamer() {
    const win = typeof window !== "undefined" ? window : globalThis;
    if (!win) return;
    if (!listenersRegistered) {
      listenersRegistered = true;
      onConfigChange(syncCpuTamerState);
    }
    if (hasExternalCpuTamer(win)) {
      deferredExternal = true;
      stopCpuTamerRuntime();
      return;
    }
    if (!isHooked2) {
      isHooked2 = true;
      async function runCoalesced(handler, store) {
        const now = Date.now();
        if (isRuntimeActive && shouldCoalesceTimer(now, lastPlaybackTime, store.lastRunTime)) {
          const cid = store.cid;
          pendingTimerIds.add(cid);
          const token = await waitForNextFrame();
          const stillPending = pendingTimerIds.delete(cid);
          if (!stillPending) return;
          if (isRuntimeActive && token === store.lastFrameToken) return;
          store.lastFrameToken = token;
        }
        store.lastRunTime = Date.now();
        handler();
      }
      const wrapScheduler = (nativeFn) => function(fn, ms = 0, ...args) {
        if (!isRuntimeActive || deferredExternal || typeof fn !== "function") {
          return nativeFn(fn, ms, ...args);
        }
        const store = { lastRunTime: Date.now(), lastFrameToken: -1, cid: 0 };
        const boundFn = args.length > 0 ? fn.bind(null, ...args) : fn;
        store.cid = nativeFn(runCoalesced, ms, boundFn, store);
        return store.cid;
      };
      const wrapClear = (nativeClearFn) => function(cid) {
        if (cid) pendingTimerIds.delete(cid);
        return nativeClearFn(cid);
      };
      const wrappedSetTimeout = wrapScheduler((...a) => refSetTimeout(...a));
      const wrappedSetInterval = wrapScheduler((...a) => refSetInterval(...a));
      const wrappedClearTimeout = wrapClear((cid) => refClearTimeout(cid));
      const wrappedClearInterval = wrapClear((cid) => refClearInterval(cid));
      try {
        wrappedSetTimeout.toString = nativeSetTimeout.toString.bind(nativeSetTimeout);
        wrappedSetInterval.toString = nativeSetInterval.toString.bind(nativeSetInterval);
        wrappedClearTimeout.toString = nativeClearTimeout.toString.bind(nativeClearTimeout);
        wrappedClearInterval.toString = nativeClearInterval.toString.bind(nativeClearInterval);
      } catch (e) {
      }
      try {
        win.setTimeout = wrappedSetTimeout;
        win.setInterval = wrappedSetInterval;
        win.clearTimeout = wrappedClearTimeout;
        win.clearInterval = wrappedClearInterval;
      } catch (e) {
      }
    }
    syncCpuTamerState();
  }

  // src/optimization/index.js
  init_chatMemoryGc();
  var isOptInitialized = false;
  function initOptimization() {
    initCpuTamer();
    initCodecBlocker();
    initDisableChaptersHook();
    initChatMemoryGc();
    initAudioOnly();
    initPreventAutoPause();
    initSponsorBlock();
    isOptInitialized = true;
  }

  // src/index.js
  init_subtitleEngine();
  init_firebaseClient();
  if (window.self === window.top) {
    initCpuTamer();
    initCodecBlocker();
    initDisableChaptersHook();
    initLiveDvrHook();
    initSubtitleInterceptor();
  }
  function injectStyles(css) {
    const style = document.createElement("style");
    style.id = "yt-customizer-styles";
    style.textContent = css;
    const target = document.head || document.documentElement;
    if (target) {
      target.appendChild(style);
    } else {
      const docObserver = new MutationObserver(() => {
        const t2 = document.head || document.documentElement;
        if (t2) {
          docObserver.disconnect();
          if (!document.getElementById("yt-customizer-styles")) {
            t2.appendChild(style);
          }
        }
      });
      docObserver.observe(document, { childList: true });
    }
  }
  if (window.self !== window.top) {
    if (location.pathname.includes("live_chat")) {
      initIframeChatSender();
    }
  } else {
    let onNavigate = function() {
      currentConfig.chatOverlay = "off";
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
    };
    injectStyles(styles_default);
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
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", onNavigate, { once: true });
    } else {
      onNavigate();
    }
    document.addEventListener("yt-navigate-start", () => {
      currentConfig.chatOverlay = "off";
      resetChatCollapseState();
      resetSubtitleStateOnNavigate();
      updateChatOverlayVisibility();
      applyConfigToRoot(false);
      syncPanelState();
      if (isWatchOrLivePath()) {
        setWatchLoading(true);
      }
    });
    window.addEventListener("popstate", () => {
      resetSubtitleStateOnNavigate();
      applyConfigToRoot(false);
      if (!isWatchOrLivePath()) {
        currentConfig.chatOverlay = "off";
        updateChatOverlayVisibility();
        syncPanelState();
      }
    });
    document.addEventListener("yt-page-data-updated", () => {
      if (!isWatchOrLivePath()) {
        currentConfig.chatOverlay = "off";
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
    document.addEventListener("yt-navigate-finish", onNavigate);
    window.addEventListener("resize", applyHomeGridColumns);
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
      whenElement("ytd-rich-grid-renderer", applyHomeGridColumns);
      let gridRetryCount = 0;
      const gridRetryInterval = nativeSetInterval(() => {
        if (!isHomeFeedPath()) {
          nativeClearInterval(gridRetryInterval);
          return;
        }
        gridRetryCount++;
        applyHomeGridColumns();
        if ((currentConfig.columns || 3) === 3 || document.querySelector("ytd-rich-grid-renderer ytd-rich-item-renderer") || gridRetryCount >= 10) {
          nativeClearInterval(gridRetryInterval);
        }
      }, 250);
    }
  }
})();
