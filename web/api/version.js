import { getAppVersion, sendJson, enforceApiGuards } from '../lib/http.js';

const GITHUB_OWNER = 'huyvu2512';
const GITHUB_REPO = 'youtube-customizer';
const CACHE_TTL_MS = 60 * 1000;

let cachedVersionInfo = null;
let lastFetchedMs = 0;

export function clearVersionCacheForTest() {
    cachedVersionInfo = null;
    lastFetchedMs = 0;
}

export async function fetchLatestGitHubVersion({ fetchImpl = fetch, nowMs = Date.now(), forceRefresh = false } = {}) {
    if (!forceRefresh && cachedVersionInfo && (nowMs - lastFetchedMs < CACHE_TTL_MS)) {
        return { ...cachedVersionInfo, cached: true };
    }

    const localVersion = getAppVersion();
    const ghHeaders = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'youtube-customizer-web'
    };
    const token = typeof process !== 'undefined' ? (process.env?.GITHUB_TOKEN || '') : '';
    if (token) ghHeaders.Authorization = `Bearer ${token}`;

    const pkgUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/package.json?t=${nowMs}`;
    const commitUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits/main`;

    let latestVersion = localVersion;
    let latestCommit = null;
    let source = 'fallback';

    const [pkgRes, commitRes] = await Promise.allSettled([
        fetchImpl(pkgUrl, { headers: { 'User-Agent': 'youtube-customizer-web' } }),
        fetchImpl(commitUrl, { headers: ghHeaders })
    ]);

    if (pkgRes.status === 'fulfilled' && pkgRes.value?.ok) {
        try {
            const pkg = await pkgRes.value.json();
            if (pkg?.version && typeof pkg.version === 'string') {
                latestVersion = pkg.version.trim();
                source = 'github';
            }
        } catch (e) {}
    }

    if (commitRes.status === 'fulfilled' && commitRes.value?.ok) {
        try {
            const c = await commitRes.value.json();
            if (c?.sha) {
                latestCommit = {
                    sha: c.sha,
                    shortSha: String(c.sha).slice(0, 7),
                    message: String(c.commit?.message || '').split('\n')[0].slice(0, 120),
                    committedAt: c.commit?.committer?.date || c.commit?.author?.date || null,
                    url: c.html_url || `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/commit/${c.sha}`
                };
                source = 'github';
            }
        } catch (e) {}
    }

    const payload = {
        ok: true,
        cached: false,
        source,
        version: latestVersion,
        latestVersion,
        localVersion,
        hasUpdate: latestVersion !== localVersion,
        downloadPath: '/download',
        latestCommit,
        checkedAt: new Date(nowMs).toISOString()
    };

    cachedVersionInfo = payload;
    lastFetchedMs = nowMs;
    return payload;
}

export default async function handler(req, res) {
    if (enforceApiGuards(req, res, { allowedMethod: 'GET', bucket: 'version_ip', windowMs: 60000, max: 45 })) return;
    try {
        const reqUrl = new URL(req.url || '/api/version', 'http://localhost');
        const wantsRefresh = reqUrl.searchParams.get('refresh') === '1';
        const data = await fetchLatestGitHubVersion({ forceRefresh: wantsRefresh });
        sendJson(res, 200, data, { cacheSeconds: 60 });
    } catch (err) {
        const localVersion = getAppVersion();
        sendJson(res, 200, {
            ok: true,
            source: 'fallback',
            version: localVersion,
            latestVersion: localVersion,
            localVersion,
            hasUpdate: false,
            downloadPath: '/download',
            latestCommit: null
        });
    }
}
