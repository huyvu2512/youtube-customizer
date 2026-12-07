// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.73
// @description  YouTube Customizer v3.9.73 — Dịch real-time livestream/video không có CC qua Chrome SpeechRecognition(audioTrack) + SODA On-Device (Chrome 135+/139+) và tự làm mờ thẻ khi trình duyệt không hỗ trợ.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.73
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.73
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.73
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.73 — Dịch real-time live không CC qua Chrome SpeechRecognition(audioTrack) + làm mờ nếu trình duyệt cũ.
 * v3.9.72 — Thêm chỉnh Tốc độ đọc TTS (1.0x–1.6x, mặc định 1.15x), chỉ tăng tốc khi timeline ngắn.
 * v3.9.71 — Nạp trước lồng tiếng cuốn chiếu 10 câu (nạp tiếp ở câu 7–8) và giữ 1 giọng đọc đồng nhất.
 * v3.9.70 — Sửa trễ lồng tiếng TTS (dedupe prefetch 5 câu, lookahead 250ms, bắt kịp mốc thực) và luôn dịch trọn từ 00:00.
 * v3.9.69 — Thêm icon cho dòng Ngôn ngữ và đổi tiêu đề Cấu hình API (đủ 20 ngôn ngữ).
 * v3.9.68 — Tích hợp Cloudflare Worker Edge Neural TTS (Hoài My, Nam Minh & 15 ngôn ngữ) mặc định.
 * v3.9.67 — Tối giản thẻ API, rút gọn Ngôn ngữ và dịch đủ Tab Phụ đề/API/Tự động sang 20 ngôn ngữ.
 * v3.9.66 — Đưa Tab Phụ đề lên #2, thêm AI API (Gemini/OpenAI/Custom) dịch ngữ cảnh, dọn rác sub và lồng tiếng AI.
 * v3.9.65 — Giọng Google Tiếng Việt chuẩn, tốc độ đọc theo timeline/YouTube, đồng bộ âm lượng và mặc định 50%.
 * v3.9.64 — Sửa vòng lặp hủy câu TTS gây mất tiếng, tải trước 3 câu và chuẩn hóa Âm thanh gốc.
 * ============================================================================
 */
