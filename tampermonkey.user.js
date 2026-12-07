// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.77
// @description  YouTube Customizer v3.9.77 — Tốc độ đọc thích ứng theo nhịp phụ đề (không trễ quá +0.5 câu tiếp theo, câu chậm giữ bình thường 1.0x) và nhân theo hệ số cài đặt 0.85x–1.5x.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.77
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.77
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.77
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.77 — Tốc độ đọc thích ứng (tối đa +0.5 câu sau) nhân hệ số cài đặt 0.85x–1.5x.
 * v3.9.76 — Làm mờ Kiểu hiển thị & Lồng tiếng khi chưa có sub/CC, lọc giọng theo CC đang bật.
 * v3.9.75 — Hiện rõ nút Nghe & Dịch trực tiếp khi thiếu CC và tự ẩn lỗi dịch sau 3 giây.
 * v3.9.74 — Nạp trước TTS lô 30 câu cuốn chiếu & hủy hàng đợi cũ tức thì khi đổi giọng đọc.
 * v3.9.73 — Dịch real-time live không CC qua Chrome SpeechRecognition(audioTrack) + làm mờ nếu trình duyệt cũ.
 * v3.9.72 — Thêm chỉnh Tốc độ đọc TTS (1.0x–1.6x, mặc định 1.15x), chỉ tăng tốc khi timeline ngắn.
 * v3.9.71 — Nạp trước lồng tiếng cuốn chiếu 10 câu (nạp tiếp ở câu 7–8) và giữ 1 giọng đọc đồng nhất.
 * v3.9.70 — Sửa trễ lồng tiếng TTS (dedupe prefetch 5 câu, lookahead 250ms, bắt kịp mốc thực) và luôn dịch trọn từ 00:00.
 * v3.9.69 — Thêm icon cho dòng Ngôn ngữ và đổi tiêu đề Cấu hình API (đủ 20 ngôn ngữ).
 * v3.9.68 — Tích hợp Cloudflare Worker Edge Neural TTS (Hoài My, Nam Minh & 15 ngôn ngữ) mặc định.
 * ============================================================================
 */
