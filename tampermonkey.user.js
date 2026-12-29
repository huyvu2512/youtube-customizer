// ==UserScript==
// @name         YouTube Customizer
// @name:vi      YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.10.0
// @description  YouTube Customizer v3.10.0 — Customize YouTube UI, filter Shorts/ads, optimize playback, translate subtitles with AI, and control videos effortlessly.
// @description:vi YouTube Customizer v3.10.0 — Tùy biến giao diện YouTube, lọc sạch nội dung, tối ưu hiệu năng, dịch phụ đề AI và điều khiển video thông minh.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.10.0
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://youtube.huyvu2512.io.vn/favicon-96x96.png
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.10.0
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.10.0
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
