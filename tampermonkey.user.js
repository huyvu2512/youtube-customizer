// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.87
// @description  YouTube Customizer v3.9.87 — Gửi telemetry gọn qua API web (https://youtube.huyvu2512.io.vn/api/collect) và ẩn toàn bộ đường dẫn DB về phía máy chủ.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.87
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.87
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.87
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.87 — Chuyển toàn bộ request thu thập telemetry về endpoint /api/collect của web.
 * v3.9.86 — Gỡ công tắc ẩn tên BXH, mặc định mọi người dùng đều tham gia Top 5.
 * v3.9.85 — Gỡ hoàn toàn API key khỏi bundle client, kết nối Firestore an toàn bằng projectId.
 * v3.9.84 — Tích hợp Firebase Firestore, log xoay vòng 7 ngày, lưu lượng Ngày/Tháng/Năm, Streak & BXH Top 5.
 * v3.9.83 — Sub trực tiếp giữ trọn câu 2 dòng, sửa căn giữa 92% & tự ẩn khi ngừng nói.
 * v3.9.82 — Khôi phục nguyên cỡ chữ Danmaku chuẩn (18px / 25px Fullscreen).
 * v3.9.81 — Chống chập chờn cỡ chữ phụ đề & chống dồn/chạy lại Danmaku khi zoom video.
 * v3.9.80 — Gọn hóa hàng nạp file phụ đề ngoài thành 1 dòng (ô bé + nút Bật/Tắt).
 * v3.9.79 — Nạp file phụ đề ngoài đa định dạng & đồng bộ khung nền phụ đề chuẩn YouTube.
 * v3.9.78 — Gỡ bỏ hoàn toàn tính năng lồng tiếng (TTS) & Cloudflare Worker, giữ nguyên dịch phụ đề.
 * ============================================================================
 */
