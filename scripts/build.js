import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcEntry = path.join(rootDir, 'src', 'index.js');
const outFile = path.join(rootDir, 'youtube_customizer.js');

const isWatch = process.argv.includes('--watch');

const banner = `// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.71
// @description  YouTube Customizer v3.9.71 — Nạp trước cuốn chiếu 10 câu phụ đề (tới câu 7 tự nạp tiếp 10 câu sau), cố định 1 giọng duy nhất Google ~400ms không trễ 2 câu đầu và bổ sung hàng đợi retry 4 lần cho giọng Edge Neural.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.71 — Nạp cuốn chiếu 10 câu (tới câu 7 nạp tiếp), cố định 1 giọng Google nhanh ~400ms & retry Edge.
 * v3.9.70 — Sửa trễ lồng tiếng TTS (dedupe prefetch 5 câu, lookahead 250ms, bắt kịp mốc thực) và luôn dịch trọn từ 00:00.
 * v3.9.69 — Thêm icon cho dòng Ngôn ngữ và đổi tiêu đề Cấu hình API (đủ 20 ngôn ngữ).
 * v3.9.68 — Tích hợp Cloudflare Worker Edge Neural TTS (Hoài My, Nam Minh & 15 ngôn ngữ) mặc định.
 * v3.9.67 — Tối giản thẻ API, rút gọn Ngôn ngữ và dịch đủ Tab Phụ đề/API/Tự động sang 20 ngôn ngữ.
 * v3.9.66 — Đưa Tab Phụ đề lên #2, thêm AI API (Gemini/OpenAI/Custom) dịch ngữ cảnh, dọn rác sub và lồng tiếng AI.
 * v3.9.65 — Giọng Google Tiếng Việt chuẩn, tốc độ đọc theo timeline/YouTube, đồng bộ âm lượng và mặc định 50%.
 * v3.9.64 — Sửa vòng lặp hủy câu TTS gây mất tiếng, tải trước 3 câu và chuẩn hóa Âm thanh gốc.
 * v3.9.63 — Sửa đóng chuẩn menu nổi khi chuyển tab/click ngoài và đồng bộ dropdown Tab Phụ đề.
 * v3.9.62 — Sửa mất tiếng TTS bằng giọng TikTok Nam/Nữ, hạ chuẩn âm lượng player và đọc cả CC gốc.
 * ============================================================================
 */`;

async function buildWithEsbuild() {
    const esbuild = await import('esbuild');

    const buildOptions = {
        entryPoints: [srcEntry],
        bundle: true,
        outfile: outFile,
        format: 'iife',
        target: ['es2020'],
        loader: { '.css': 'text' },
        banner: { js: banner },
        charset: 'utf8',
        legalComments: 'none',
    };

    if (isWatch) {
        const ctx = await esbuild.context(buildOptions);
        await ctx.watch();
        console.log('[YouTube Customizer] Watching for changes in src/...');
    } else {
        const result = await esbuild.build(buildOptions);
        const stats = fs.statSync(outFile);
        console.log(`[YouTube Customizer] Build thành công: ${outFile} (${(stats.size / 1024).toFixed(1)} KB)`);
    }
}

// Chạy build
buildWithEsbuild().catch((err) => {
    console.error('[YouTube Customizer] Build thất bại:', err);
    process.exit(1);
});
