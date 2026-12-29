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
// @name:vi      YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.10.0
// @description  YouTube Customizer v3.10.0 — Customize YouTube UI, filter Shorts/ads, optimize playback, translate subtitles with AI, and control videos effortlessly.
// @description:vi YouTube Customizer v3.10.0 — Tùy biến giao diện YouTube, lọc sạch nội dung, tối ưu hiệu năng, dịch phụ đề AI và điều khiển video thông minh.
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
