// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.79
// @description  YouTube Customizer v3.9.79 — Hỗ trợ kéo thả/chọn mọi định dạng file phụ đề ngoài (.srt, .vtt, .ass, .sbv, .sub, .lrc, .ttml, .xml, .json, .txt) và đồng bộ khung/nền phụ đề chuẩn cài đặt YouTube.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.79
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.79
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.79
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.79 — Nạp file phụ đề ngoài đa định dạng & đồng bộ khung nền phụ đề chuẩn YouTube.
 * v3.9.78 — Gỡ bỏ hoàn toàn tính năng lồng tiếng (TTS) & Cloudflare Worker, giữ nguyên dịch phụ đề.
 * v3.9.77 — Tốc độ đọc thích ứng (tối đa +0.5 câu sau) nhân hệ số cài đặt 0.85x–1.5x.
 * v3.9.76 — Làm mờ Kiểu hiển thị & Lồng tiếng khi chưa có sub/CC, lọc giọng theo CC đang bật.
 * v3.9.75 — Hiện rõ nút Nghe & Dịch trực tiếp khi thiếu CC và tự ẩn lỗi dịch sau 3 giây.
 * v3.9.74 — Nạp trước TTS lô 30 câu cuốn chiếu & hủy hàng đợi cũ tức thì khi đổi giọng đọc.
 * v3.9.73 — Dịch real-time live không CC qua Chrome SpeechRecognition(audioTrack) + làm mờ nếu trình duyệt cũ.
 * v3.9.72 — Thêm chỉnh Tốc độ đọc TTS (1.0x–1.6x, mặc định 1.15x), chỉ tăng tốc khi timeline ngắn.
 * v3.9.71 — Nạp trước lồng tiếng cuốn chiếu 10 câu (nạp tiếp ở câu 7–8) và giữ 1 giọng đọc đồng nhất.
 * v3.9.70 — Sửa trễ lồng tiếng TTS (dedupe prefetch 5 câu, lookahead 250ms, bắt kịp mốc thực) và luôn dịch trọn từ 00:00.
 * ============================================================================
 */
