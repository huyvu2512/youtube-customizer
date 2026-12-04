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
// @version      3.9.47
// @description  YouTube Customizer v3.9.47 — Khóa Live Chat tắt trò chuyện, mượt phát lại, vạch vàng SponsorBlock và nạp 2K từ 0s.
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
 * v3.9.47 — Khóa chat live cũ, dọn lag phát lại, vạch vàng SponsorBlock và nạp 2K đúng 0s.
 * v3.9.46 — Sửa nhảy đầu Live DVR, chạy ngầm Chat Replay, xóa khoảng đen và tự F5 khi cập nhật.
 * v3.9.45 — Chuyển Tắt chia đoạn sang Trình phát và SponsorBlock sang Lọc.
 * v3.9.44 — Phát hành v3.9.44 đồng bộ SponsorBlock, CPU Tamer và chuẩn hóa tài liệu.
 * v3.9.43 — Bổ sung SponsorBlock, CPU Tamer, GPL-3.0 và dọn Trusted Types/i18n.
 * v3.9.42 — Mặc định ẩn tin nhắn Nightbot và chatbot trên Live Chat Ngang/Nổi.
 * v3.9.41 — Gộp sóng heatmap liền mạch và tắt nổi bật đoạn khi di chuột.
 * v3.9.40 — Thêm tùy chọn tắt chia đoạn video trong mục Tối ưu.
 * v3.9.39 — Giảm lag video chia đoạn dài, heatmap và chế độ phóng to.
 * v3.9.38 — Giữ video nhạc đơn kèm list=RD trên tab Âm nhạc và ẩn shelf rỗng.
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
