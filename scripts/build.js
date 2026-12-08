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
// @version      3.9.97
// @description  YouTube Customizer v3.9.97 — Chạy chữ từng từ mượt khớp âm thanh gốc cho cả phụ đề tự động (ASR) và phụ đề trực tiếp.
// @author       Huy Vũ
// @license      GPL-3.0-only
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @icon         https://youtube.huyvu2512.io.vn/favicon-96x96.png
// ==/UserScript==

/*
 * ============================================================================
 * NHẬT KÝ CẬP NHẬT / CHANGELOG — 10 VERSION GẦN NHẤT
 * ============================================================================
 * v3.9.97 — Bổ sung hiệu ứng chạy chữ từng từ mượt khớp nhịp âm thanh cho sub tự động (ASR) & sub trực tiếp.
 * v3.9.96 — Trượt êm từ dòng 1 sang dòng 2 và tự làm mới trang sau mỗi 2 dòng sub trực tiếp.
 * v3.9.95 — Sửa lỗi khung phụ đề co hẹp 3 dòng, chuẩn hóa tối đa 2 dòng & hiệu ứng trượt rollup 0.433s như YouTube.
 * v3.9.94 — Dịch trọn câu & hàng đợi hiển thị đều nhịp tự bám timeline cho sub trực tiếp Google.
 * v3.9.93 — Tận dụng bản dịch tự động YouTube (ASR), chỉ dịch phần thiếu & hiển thị sub Google 2 dòng mượt kiểu YouTube.
 * v3.9.92 — Chọn nguồn sub Live YouTube/Google, sửa trễ sub trực tiếp, gọn form báo lỗi & tăng cỡ logo.
 * v3.9.91 — Thay logo mới toàn hệ thống, gửi báo cáo GitHub trong script, đủ telemetry phụ đề/AI.
 * v3.9.90 — Chống trùng session_start, lọc khóa cấu hình cũ và tự phục hồi DAU/MAU.
 * v3.9.89 — Chuyển endpoint thu thập sang /api/sync tránh adblock và tối ưu CORS đơn giản.
 * v3.9.88 — Chuẩn hóa Nested Maps DB, dùng null khi thiếu dữ liệu và lấy tên/handle YouTube ngay lần đầu.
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
