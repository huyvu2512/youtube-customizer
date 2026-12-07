import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(webDir, '..');
const distDir = path.join(webDir, 'dist');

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
        projectId: process.env.YTC_FIREBASE_PROJECT_ID || envVars.YTC_FIREBASE_PROJECT_ID || ''
    };
}

async function buildWeb() {
    const esbuild = await import('esbuild');
    const fb = loadEnvConfig();

    fs.rmSync(distDir, { recursive: true, force: true });
    fs.mkdirSync(distDir, { recursive: true });

    await Promise.all([
        esbuild.build({
            entryPoints: [path.join(webDir, 'src', 'main.js')],
            bundle: true,
            minify: true,
            outfile: path.join(distDir, 'app.js'),
            format: 'iife',
            target: ['es2020'],
            define: {
                __YTC_FIREBASE_PROJECT_ID__: JSON.stringify(fb.projectId)
            },
            charset: 'utf8',
            legalComments: 'none'
        }),
        esbuild.build({
            entryPoints: [path.join(webDir, 'src', 'styles.css')],
            bundle: true,
            minify: true,
            outfile: path.join(distDir, 'app.css'),
            charset: 'utf8'
        })
    ]);

    let appVersion = '';
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
        if (pkg.version) appVersion = pkg.version;
    } catch (e) {}

    for (const htmlFile of ['index.html', 'stats.html']) {
        const srcHtmlPath = path.join(webDir, htmlFile);
        if (!fs.existsSync(srcHtmlPath)) continue;
        let html = fs.readFileSync(srcHtmlPath, 'utf8');
        if (appVersion) {
            html = html.replace(/id="nav-version-badge">v[^<]+</, `id="nav-version-badge">v${appVersion}<`);
        }
        fs.writeFileSync(path.join(distDir, htmlFile), html, 'utf8');
    }

    const assetsSrcDir = path.join(webDir, 'assets');
    const assetsDistDir = path.join(distDir, 'assets');
    if (fs.existsSync(assetsSrcDir)) {
        fs.mkdirSync(assetsDistDir, { recursive: true });
        for (const file of fs.readdirSync(assetsSrcDir)) {
            if (file === 'favicon.svg') {
                fs.copyFileSync(path.join(assetsSrcDir, file), path.join(distDir, 'favicon.svg'));
            } else if (/\.(png|jpg|jpeg|webp|svg)$/i.test(file)) {
                fs.copyFileSync(path.join(assetsSrcDir, file), path.join(assetsDistDir, file));
            }
        }
    }

    const jsSize = (fs.statSync(path.join(distDir, 'app.js')).size / 1024).toFixed(1);
    const cssSize = (fs.statSync(path.join(distDir, 'app.css')).size / 1024).toFixed(1);
    console.log(`[YouTube Customizer Web] Build thành công -> web/dist (app.js ${jsSize} KB, app.css ${cssSize} KB)`);
}

buildWeb().catch((err) => {
    console.error('[YouTube Customizer Web] Build thất bại:', err);
    process.exit(1);
});
