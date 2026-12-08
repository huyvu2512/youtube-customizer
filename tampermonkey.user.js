// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.95
// @description  YouTube Customizer v3.9.95 — Chuẩn hóa khung phụ đề 88% rộng tối đa 2 dòng và hiệu ứng trượt lên 0.433s đúng chuẩn YouTube.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.95
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://youtube.huyvu2512.io.vn/favicon-96x96.png
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.95
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.95
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.95 — Sửa lỗi khung phụ đề co hẹp 3 dòng, chuẩn hóa tối đa 2 dòng & hiệu ứng trượt rollup 0.433s như YouTube.
 * v3.9.94 — Dịch trọn câu & hàng đợi hiển thị đều nhịp tự bám timeline cho sub trực tiếp Google.
 * v3.9.93 — Tận dụng bản dịch tự động YouTube (ASR), chỉ dịch phần thiếu & hiển thị sub Google 2 dòng mượt kiểu YouTube.
 * v3.9.92 — Chọn nguồn sub Live YouTube/Google, sửa trễ sub trực tiếp, gọn form báo lỗi & tăng cỡ logo.
 * v3.9.91 — Thay logo mới toàn hệ thống, gửi báo cáo GitHub trong script, đủ telemetry phụ đề/AI.
 * v3.9.90 — Chống trùng session_start, lọc khóa cấu hình cũ và tự phục hồi DAU/MAU.
 * v3.9.89 — Chuyển endpoint thu thập sang /api/sync tránh adblock và tối ưu CORS đơn giản.
 * v3.9.88 — Chuẩn hóa Nested Maps DB, dùng null khi thiếu dữ liệu và lấy tên/handle YouTube ngay lần đầu.
 * v3.9.87 — Chuyển toàn bộ request thu thập telemetry về endpoint /api/collect của web.
 * v3.9.86 — Gỡ công tắc ẩn tên BXH, mặc định mọi người dùng đều tham gia Top 5.
 * ============================================================================
 */
