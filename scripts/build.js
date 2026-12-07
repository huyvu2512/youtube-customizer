import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcEntry = path.join(rootDir, 'src', 'index.js');
const outFile = path.join(rootDir, 'youtube_customizer.js');

const isWatch = process.argv.includes('--watch');

function loadEnvConfig() {
    const envVars = {};
    const envPath = path.join(rootDir, '.env');
    try {
        if (fs.existsSync(envPath)) {
            const raw = fs.readFileSync(envPath, 'utf8');
            for (const line of raw.split(/\r?\n/)) {
                const trimmed = line.trim();
                if (!trimmed || trimmed.startsWith('#')) continue;
                const eqIdx = trimmed.indexOf('=');
                if (eqIdx <= 0) continue;
                const key = trimmed.slice(0, eqIdx).trim();
                let val = trimmed.slice(eqIdx + 1).trim();
                if (
                    (val.startsWith('"') && val.endsWith('"')) ||
                    (val.startsWith("'") && val.endsWith("'"))
                ) {
                    val = val.slice(1, -1);
                }
                envVars[key] = val;
            }
        }
    } catch (e) {}
    return {
        apiKey: process.env.YTC_FIREBASE_API_KEY || envVars.YTC_FIREBASE_API_KEY || '',
        authDomain: process.env.YTC_FIREBASE_AUTH_DOMAIN || envVars.YTC_FIREBASE_AUTH_DOMAIN || '',
        projectId: process.env.YTC_FIREBASE_PROJECT_ID || envVars.YTC_FIREBASE_PROJECT_ID || '',
        appId: process.env.YTC_FIREBASE_APP_ID || envVars.YTC_FIREBASE_APP_ID || ''
    };
}

const banner = `// ==UserScript==
// @name         YouTube Customizer
// @namespace    http://tampermonkey.net/
// @version      3.9.85
// @description  YouTube Customizer v3.9.85 — Tích hợp Firebase Firestore telemetry qua projectId (không nhúng API key vào script), thu thập log 7 ngày, lưu lượng và đồng bộ với web thống kê.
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
 * v3.9.85 — Gỡ hoàn toàn API key khỏi bundle client, kết nối Firestore an toàn bằng projectId.
 * v3.9.84 — Tích hợp Firebase Firestore, log xoay vòng 7 ngày, lưu lượng Ngày/Tháng/Năm, Streak & BXH Top 5.
 * v3.9.83 — Sub trực tiếp giữ trọn câu 2 dòng, sửa căn giữa 92% & tự ẩn khi ngừng nói.
 * v3.9.82 — Khôi phục nguyên cỡ chữ Danmaku chuẩn (18px / 25px Fullscreen).
 * v3.9.81 — Chống chập chờn cỡ chữ phụ đề & chống dồn/chạy lại Danmaku khi zoom video.
 * v3.9.80 — Gọn hóa hàng nạp file phụ đề ngoài thành 1 dòng (ô bé + nút Bật/Tắt).
 * v3.9.79 — Nạp file phụ đề ngoài đa định dạng & đồng bộ khung nền phụ đề chuẩn YouTube.
 * v3.9.78 — Gỡ bỏ hoàn toàn tính năng lồng tiếng (TTS) & Cloudflare Worker, giữ nguyên dịch phụ đề.
 * v3.9.77 — Tốc độ đọc thích ứng (tối đa +0.5 câu sau) nhân hệ số cài đặt 0.85x–1.5x.
 * v3.9.76 — Làm mờ Kiểu hiển thị & Lồng tiếng khi chưa có sub/CC, lọc giọng theo CC đang bật.
 * ============================================================================
 */`;

async function buildWithEsbuild() {
    const esbuild = await import('esbuild');
    const fb = loadEnvConfig();

    const buildOptions = {
        entryPoints: [srcEntry],
        bundle: true,
        outfile: outFile,
        format: 'iife',
        target: ['es2020'],
        loader: { '.css': 'text' },
        banner: { js: banner },
        define: {
            __YTC_FIREBASE_PROJECT_ID__: JSON.stringify(fb.projectId)
        },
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
