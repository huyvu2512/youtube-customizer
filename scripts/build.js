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
// @version      3.9.81
// @description  YouTube Customizer v3.9.81 — Tối ưu thu phóng mượt mà phụ đề dịch (Container Queries 60fps, hết chập chờn) và chống dồn mép/chạy lại Danmaku Live Chat khi thu phóng hay đổi chế độ xem.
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
 * v3.9.81 — Chống chập chờn cỡ chữ phụ đề & chống dồn/chạy lại Danmaku khi zoom video.
 * v3.9.80 — Gọn hóa hàng nạp file phụ đề ngoài thành 1 dòng (ô bé + nút Bật/Tắt).
 * v3.9.79 — Nạp file phụ đề ngoài đa định dạng & đồng bộ khung nền phụ đề chuẩn YouTube.
 * v3.9.78 — Gỡ bỏ hoàn toàn tính năng lồng tiếng (TTS) & Cloudflare Worker, giữ nguyên dịch phụ đề.
 * v3.9.77 — Tốc độ đọc thích ứng (tối đa +0.5 câu sau) nhân hệ số cài đặt 0.85x–1.5x.
 * v3.9.76 — Làm mờ Kiểu hiển thị & Lồng tiếng khi chưa có sub/CC, lọc giọng theo CC đang bật.
 * v3.9.75 — Hiện rõ nút Nghe & Dịch trực tiếp khi thiếu CC và tự ẩn lỗi dịch sau 3 giây.
 * v3.9.74 — Nạp trước TTS lô 30 câu cuốn chiếu & hủy hàng đợi cũ tức thì khi đổi giọng đọc.
 * v3.9.73 — Dịch real-time live không CC qua Chrome SpeechRecognition(audioTrack) + làm mờ nếu trình duyệt cũ.
 * v3.9.72 — Thêm chỉnh Tốc độ đọc TTS (1.0x–1.6x, mặc định 1.15x), chỉ tăng tốc khi timeline ngắn.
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
