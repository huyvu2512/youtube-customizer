// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.62
// @description  YouTube Customizer v3.9.62 — Sửa mất tiếng TTS bằng giọng TikTok Nam/Nữ miễn phí, hạ chuẩn âm lượng player, đọc được cả CC gốc và tự tắt khi đổi video.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.62
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.62
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.62
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.62 — Sửa mất tiếng TTS bằng giọng TikTok Nam/Nữ, hạ chuẩn âm lượng player và đọc cả CC gốc.
 * v3.9.61 — Thêm giọng đọc Google Tiếng Việt miễn phí và lọc chặt giọng theo ngôn ngữ đang chọn.
 * v3.9.60 — Gộp trạng thái vào nút Dịch, rút gọn Tự động và cân đối cỡ chữ Song ngữ.
 * v3.9.59 — Sửa phụ đề bị ép thành gạch dọc 1px và nhân bản trọn URL /api/timedtext.
 * v3.9.58 — Dùng lại khung chọn mặc định Tab Phụ đề và khóa mở danh sách khi chỉ có 1 mục.
 * v3.9.57 — Sửa phụ đề dịch tịt sau 1-2 dòng, ưu tiên sub chủ kênh và đồng bộ dropdown Tab Phụ đề.
 * v3.9.56 — Tự đồng bộ nạp tin nhắn khi bấm icon mở khung Live Chat Replay gốc bị trống.
 * v3.9.55 — Dùng playerSeekContinuationData, lọc tin 0s và chặn trùng luồng khi tua Live cũ.
 * v3.9.54 — Không ẩn bài đăng cộng đồng khi xem tab Bài đăng (/posts, /community) của kênh.
 * v3.9.53 — Thêm Tab Phụ đề dịch trọn bộ vượt giới hạn 6h, dịch Live và lồng tiếng TTS.
 * ============================================================================
 */
