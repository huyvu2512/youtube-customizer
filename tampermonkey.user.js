// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.57
// @description  YouTube Customizer v3.9.57 — Sửa lỗi phụ đề dịch tịt sau 1-2 dòng, ưu tiên sub chủ kênh, đồng bộ dropdown & làm mờ khi không có sub.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.57
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.57
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.57
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.57 — Sửa phụ đề dịch tịt sau 1-2 dòng, ưu tiên sub chủ kênh và đồng bộ dropdown Tab Phụ đề.
 * v3.9.56 — Tự đồng bộ nạp tin nhắn khi bấm icon mở khung Live Chat Replay gốc bị trống.
 * v3.9.55 — Dùng playerSeekContinuationData, lọc tin 0s và chặn trùng luồng khi tua Live cũ.
 * v3.9.54 — Không ẩn bài đăng cộng đồng khi xem tab Bài đăng (/posts, /community) của kênh.
 * v3.9.53 — Thêm Tab Phụ đề dịch trọn bộ vượt giới hạn 6h, dịch Live và lồng tiếng TTS.
 * v3.9.52 — Sửa khung đen Bình luận và chặn tự tắt Live Chat gốc sau 1s khi Fullscreen.
 * v3.9.51 — Chạy ngầm Live Chat Replay bằng API độc lập, sửa dứt điểm lag & vỡ Bình luận Fullscreen.
 * v3.9.50 — Sửa lỗi không mở được Bình luận và panel phải khi phóng to toàn màn hình.
 * v3.9.49 — Mở lại Live Chat Replay khi khung gốc đóng và cân đối chữ Chỉ Âm Thanh.
 * v3.9.48 — Tự tắt Live Chat Replay chuẩn khi vào video và làm mới chat theo mốc tua.
 * ============================================================================
 */
