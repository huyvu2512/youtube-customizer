// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.67
// @description  YouTube Customizer v3.9.67 — Tối giản thẻ API, rút gọn "Ngôn ngữ / Language" và dịch đầy đủ Tab Phụ đề, API, "Tự động" sang toàn bộ 20 ngôn ngữ.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @require      https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/youtube_customizer.js?v=3.9.67
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @updateURL    https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.67
// @downloadURL  https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js?v=3.9.67
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.67 — Tối giản thẻ API, rút gọn Ngôn ngữ và dịch đủ Tab Phụ đề/API/Tự động sang 20 ngôn ngữ.
 * v3.9.66 — Đưa Tab Phụ đề lên #2, thêm AI API (Gemini/OpenAI/Custom) dịch ngữ cảnh, dọn rác sub và lồng tiếng AI.
 * v3.9.65 — Giọng Google Tiếng Việt chuẩn, tốc độ đọc theo timeline/YouTube, đồng bộ âm lượng và mặc định 50%.
 * v3.9.64 — Sửa vòng lặp hủy câu TTS gây mất tiếng, tải trước 3 câu và chuẩn hóa Âm thanh gốc.
 * v3.9.63 — Sửa đóng chuẩn menu nổi khi chuyển tab/click ngoài và đồng bộ dropdown Tab Phụ đề.
 * v3.9.62 — Sửa mất tiếng TTS bằng giọng TikTok Nam/Nữ, hạ chuẩn âm lượng player và đọc cả CC gốc.
 * v3.9.61 — Thêm giọng đọc Google Tiếng Việt miễn phí và lọc chặt giọng theo ngôn ngữ đang chọn.
 * v3.9.60 — Gộp trạng thái vào nút Dịch, rút gọn Tự động và cân đối cỡ chữ Song ngữ.
 * v3.9.59 — Sửa phụ đề bị ép thành gạch dọc 1px và nhân bản trọn URL /api/timedtext.
 * v3.9.58 — Dùng lại khung chọn mặc định Tab Phụ đề và khóa mở danh sách khi chỉ có 1 mục.
 * ============================================================================
 */
