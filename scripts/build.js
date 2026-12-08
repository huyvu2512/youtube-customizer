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
// @version      3.9.93
// @description  YouTube Customizer v3.9.93 — Tận dụng sẵn phụ đề tự động đã dịch của YouTube (ASR) và nâng cấp sub trực tiếp Google mượt 2 dòng kiểu YouTube.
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
 * v3.9.93 — Tận dụng bản dịch tự động YouTube (ASR), chỉ dịch phần thiếu & hiển thị sub Google 2 dòng mượt kiểu YouTube.
 * v3.9.92 — Chọn nguồn sub Live YouTube/Google, sửa trễ sub trực tiếp, gọn form báo lỗi & tăng cỡ logo.
 * v3.9.91 — Thay logo mới toàn hệ thống, gửi báo cáo GitHub trong script, đủ telemetry phụ đề/AI.
 * v3.9.90 — Chống trùng session_start, lọc khóa cấu hình cũ và tự phục hồi DAU/MAU.
 * v3.9.89 — Chuyển endpoint thu thập sang /api/sync tránh adblock và tối ưu CORS đơn giản.
 * v3.9.88 — Chuẩn hóa Nested Maps DB, dùng null khi thiếu dữ liệu và lấy tên/handle YouTube ngay lần đầu.
 * v3.9.87 — Chuyển toàn bộ request thu thập telemetry về endpoint /api/collect của web.
 * v3.9.86 — Gỡ công tắc ẩn tên BXH, mặc định mọi người dùng đều tham gia Top 5.
 * v3.9.85 — Gỡ hoàn toàn API key khỏi bundle client, kết nối Firestore an toàn bằng projectId.
 * v3.9.84 — Tích hợp Firebase Firestore, log xoay vòng 7 ngày, lưu lượng Ngày/Tháng/Năm, Streak & BXH Top 5.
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
