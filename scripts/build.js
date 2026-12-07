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
// @version      3.9.62
// @description  YouTube Customizer v3.9.62 — Sửa mất tiếng TTS bằng giọng TikTok Nam/Nữ miễn phí, hạ chuẩn âm lượng player, đọc được cả CC gốc và tự tắt khi đổi video.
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
 * v3.9.62 — Sửa mất tiếng TTS bằng giọng TikTok Nam/Nữ, hạ chuẩn âm lượng player và đọc cả CC gốc.
 * v3.9.61 — Thêm giọng đọc Google Tiếng Việt miễn phí và lọc chặt giọng theo ngôn ngữ đang chọn.
 * v3.9.60 — Gộp trạng thái vào nút Dịch, rút gọn Tự động và cân đối cỡ chữ Song ngữ.
 * v3.9.59 — Sửa phụ đề bị ép thành gạch dọc 1px và nhân bản trọn URL /api/timedtext.
 * v3.9.58 — Dùng lại khung chọn mặc định Tab Phụ đề và khóa mở danh sách khi chỉ có 1 mục.
 * v3.9.57 — Sửa phụ đề dịch tịt sau 1-2 dòng, ưu tiên sub chủ kênh và đồng bộ dropdown Tab Phụ đề.
 * v3.9.56 — Tự đồng bộ nạp tin nhắn khi bấm icon mở khung Live Chat Replay gốc bị trống.
 * v3.9.55 — Dùng playerSeekContinuationData, lọc tin 0s và chặn trùng luồng khi tua Live cũ.
 * v3.9.54 — Không ẩn bài đăng cộng đồng khi xem tab Bài đăng (/posts, /community) của kênh.
 * v3.9.53 — Thêm Tab Phụ đề dịch trọn bộ vượt giới hạn 6h, dịch Live và lồng tiếng TTS.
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
