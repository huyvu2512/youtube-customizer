import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(webDir, '..');
const distDir = path.join(webDir, 'dist');

async function buildWeb() {
    const esbuild = await import('esbuild');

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
    for (const pkgPath of [path.join(rootDir, 'package.json'), path.join(webDir, 'package.json')]) {
        try {
            if (fs.existsSync(pkgPath)) {
                const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
                if (pkg.version) {
                    appVersion = pkg.version;
                    break;
                }
            }
        } catch (e) {}
    }

    for (const htmlFile of ['index.html', 'stats.html', 'guide.html']) {
        const srcHtmlPath = path.join(webDir, htmlFile);
        if (!fs.existsSync(srcHtmlPath)) continue;
        let html = fs.readFileSync(srcHtmlPath, 'utf8');
        if (appVersion) {
            html = html.replace(/id="nav-version-badge">v[^<]+</, `id="nav-version-badge">v${appVersion}<`);
        }
        fs.writeFileSync(path.join(distDir, htmlFile), html, 'utf8');
    }

    const ROOT_PUBLIC_FILES = new Set([
        'favicon.svg',
        'favicon.ico',
        'favicon-48x48.png',
        'favicon-96x96.png',
        'apple-touch-icon.png',
        'icon-192.png',
        'icon-512.png',
        'og-image.png',
        'site.webmanifest',
        'sitemap.xml',
        'robots.txt'
    ]);
    const assetsSrcDir = path.join(webDir, 'assets');
    const assetsDistDir = path.join(distDir, 'assets');
    if (fs.existsSync(assetsSrcDir)) {
        fs.mkdirSync(assetsDistDir, { recursive: true });
        for (const file of fs.readdirSync(assetsSrcDir)) {
            if (ROOT_PUBLIC_FILES.has(file)) {
                fs.copyFileSync(path.join(assetsSrcDir, file), path.join(distDir, file));
            } else if (/\.(png|jpg|jpeg|webp|svg|ico)$/i.test(file)) {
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
