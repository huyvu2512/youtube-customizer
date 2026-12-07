// ==========================================================================
// WEB CLIENT ENTRYPOINT — HANDLES HOME (/) & STATS (/stats) PAGES
// ==========================================================================
import { WEB_DICT } from './i18n.js';
import { renderTrafficChart } from './charts.js';

const SCRIPT_INSTALL_URL = typeof window !== 'undefined' && window.location?.origin
    ? `${window.location.origin}/download`
    : 'https://youtube.huyvu2512.io.vn/download';

let currentLang = (() => {
    try {
        const saved = localStorage.getItem('ytc_web_lang');
        if (saved === 'en' || saved === 'vi') return saved;
        return (navigator.language || '').toLowerCase().startsWith('vi') ? 'vi' : 'en';
    } catch (e) {
        return 'vi';
    }
})();

let currentTheme = (() => {
    try {
        return localStorage.getItem('ytc_web_theme') || 'dark';
    } catch (e) {
        return 'dark';
    }
})();

let latestSnapshot = null;
let activeChartMode = 'daily';
let activeLogFilter = 'all';

function t(key) {
    return WEB_DICT[currentLang]?.[key] || WEB_DICT.en[key] || key;
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function applyTheme(theme) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    const btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = currentTheme === 'light' ? '☾' : '☀';
    try { localStorage.setItem('ytc_web_theme', currentTheme); } catch (e) {}
}

function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'vi';
    document.documentElement.lang = currentLang;
    const btn = document.getElementById('btn-lang');
    if (btn) btn.textContent = currentLang.toUpperCase();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const k = el.getAttribute('data-i18n');
        if (k) el.textContent = t(k);
    });
    try { localStorage.setItem('ytc_web_lang', currentLang); } catch (e) {}
    if (latestSnapshot) renderStatsPage(latestSnapshot);
}

function formatTimeShort(isoOrDate) {
    const s = String(isoOrDate || '');
    if (!s) return '—';
    const ms = Date.parse(s);
    if (Number.isFinite(ms) && s.includes('T')) {
        const vn = new Date(ms + 7 * 3600 * 1000).toISOString();
        return `${vn.slice(5, 10)} ${vn.slice(11, 16)}`;
    }
    return s;
}

function renderStatsPage(snap) {
    if (!snap || document.body?.dataset?.page !== 'stats') return;
    const traffic = snap.traffic || {};
    const today = traffic.today || {};
    const month = traffic.month || {};
    const year = traffic.year || {};
    const leaderboard = Array.isArray(snap.leaderboard) ? snap.leaderboard : [];
    const insights = snap.insights || {};
    const logs = Array.isArray(snap.recentLogs) ? snap.recentLogs : [];

    const verEl = document.getElementById('nav-version-badge');
    if (verEl && snap.version) verEl.textContent = `v${snap.version}`;

    const setTxt = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
    };

    setTxt('kpi-dau', today.active_users ?? 0);
    setTxt('kpi-dau-split', `${t('guest_label')}: ${today.guest_users ?? 0} · ${t('yt_label')}: ${today.logged_users ?? 0}`);

    setTxt('kpi-mau', month.mau ?? 0);
    setTxt('kpi-mau-meta', `Avg DAU: ${month.avg_dau ?? 0} · Peak: ${month.peak_dau ?? 0}`);

    setTxt('kpi-year-sessions', year.total_sessions ?? 0);
    setTxt('kpi-year-meta', `${year.total_events ?? 0} ${t('events_word')} · ${year.months_recorded ?? 0} ${t('months_word')}`);

    setTxt('kpi-today-events', today.events_count ?? 0);
    setTxt('kpi-today-sessions', `${today.sessions ?? 0} ${t('sessions_word')} (${today.day || ''})`);

    const chartStage = document.getElementById('traffic-chart-stage');
    const chartRows = activeChartMode === 'monthly' ? (traffic.monthly || []) : (traffic.daily || []);
    renderTrafficChart(chartStage, chartRows, activeChartMode, t);

    const featureBarsEl = document.getElementById('feature-bars');
    if (featureBarsEl) {
        const feats = insights.features || [];
        if (feats.length === 0) {
            featureBarsEl.innerHTML = `<div class="empty-note">${escapeHtml(t('no_data'))}</div>`;
        } else {
            const maxTotal = Math.max(1, ...feats.map(f => f.total || 0));
            featureBarsEl.innerHTML = feats.slice(0, 7).map((f) => {
                const pct = Math.max(8, Math.round(((f.total || 0) / maxTotal) * 100));
                return `
                    <div class="fbar-row">
                        <div class="fbar-top">
                            <span class="fbar-name">${escapeHtml(f.feature_key)}</span>
                            <span class="tabular-nums">${f.total}</span>
                        </div>
                        <div class="fbar-track"><div class="fbar-fill" style="width:${pct}%"></div></div>
                    </div>
                `;
            }).join('');
        }
    }

    const chipsEl = document.getElementById('env-chips');
    if (chipsEl) {
        const chips = [];
        for (const v of insights.versions || []) {
            chips.push(`<span class="env-chip">v${escapeHtml(v.version)} (${v.count})</span>`);
        }
        for (const p of insights.platforms || []) {
            chips.push(`<span class="env-chip">${escapeHtml(p.platform)} (${p.count})</span>`);
        }
        chipsEl.innerHTML = chips.length ? chips.join('') : `<span class="env-chip">—</span>`;
    }

    const lbEl = document.getElementById('leaderboard-list');
    if (lbEl) {
        if (leaderboard.length === 0) {
            lbEl.innerHTML = `<div class="empty-note">${escapeHtml(t('no_data'))}</div>`;
        } else {
            lbEl.innerHTML = leaderboard.map((row) => {
                const rawDisplay = row.display_name || null;
                const mainLabel = rawDisplay
                    ? (row.username ? `${rawDisplay} (${row.username})` : rawDisplay)
                    : (row.username || row.alias || (row.is_guest ? t('guest_label') : t('yt_label')));
                const subParts = [row.alias, row.platform || (row.is_guest ? t('guest_label') : t('yt_label'))].filter(Boolean);
                const avatarHtml = row.avatar_url
                    ? `<img class="lb-avatar" src="${escapeHtml(row.avatar_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
                    : '';
                return `
                    <div class="lb-item">
                        <div class="lb-left">
                            <span class="lb-rank">#${row.rank}</span>
                            ${avatarHtml}
                            <div class="lb-user-meta">
                                <div class="lb-name">${escapeHtml(mainLabel)}</div>
                                <div class="lb-sub">${escapeHtml(subParts.join(' · '))}</div>
                            </div>
                        </div>
                        <div class="lb-right">
                            <div class="lb-streak tabular-nums">${row.current_streak} ${escapeHtml(t('days_unit'))}</div>
                            <div class="lb-best tabular-nums">${escapeHtml(t('best_prefix'))}: ${row.best_streak}</div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    const logsEl = document.getElementById('logs-list');
    if (logsEl) {
        const filtered = activeLogFilter === 'all'
            ? logs
            : logs.filter(l => l.event_type === activeLogFilter);
        if (filtered.length === 0) {
            logsEl.innerHTML = `<div class="empty-note">${escapeHtml(t('no_data'))}</div>`;
        } else {
            logsEl.innerHTML = filtered.slice(0, 40).map((item) => `
                <div class="log-item">
                    <span class="ev-dot ${escapeHtml(item.event_type)}" title="${escapeHtml(item.event_type)}"></span>
                    <div class="log-main">
                        <span class="log-feature">${escapeHtml(item.feature_key)}</span>
                        <span class="log-detail">${escapeHtml(item.user_alias)}${item.detail_value ? ` · ${escapeHtml(item.detail_value)}` : ''}</span>
                    </div>
                    <span class="log-time tabular-nums">${escapeHtml(formatTimeShort(item.created_at || item.log_date))}</span>
                </div>
            `).join('');
        }
    }
}

async function fetchStatsData() {
    const sourcePill = document.getElementById('data-source-pill');
    try {
        const res = await fetch('./api/stats');
        if (res.ok) {
            const json = await res.json();
            if (json && json.ok !== false) {
                if (sourcePill) sourcePill.textContent = 'API /api/stats';
                latestSnapshot = json;
                renderStatsPage(json);
                return json;
            }
        }
    } catch (e) {}

    if (sourcePill) sourcePill.textContent = 'API Error';
    return null;
}

async function syncLatestVersionFromGitApi() {
    try {
        const res = await fetch('./api/version');
        if (!res.ok) return;
        const data = await res.json();
        const ver = data?.latestVersion || data?.version;
        if (ver) {
            const verEl = document.getElementById('nav-version-badge');
            if (verEl) verEl.textContent = `v${ver}`;
        }
        const commitSep = document.getElementById('hero-commit-sep');
        const commitNote = document.getElementById('hero-commit-note');
        if (commitNote && data?.latestCommit?.shortSha) {
            commitNote.textContent = `main@${data.latestCommit.shortSha}`;
            commitNote.hidden = false;
            if (commitSep) commitSep.hidden = false;
        }
    } catch (e) {}
}

function initSharedHeader() {
    applyTheme(currentTheme);
    applyLanguage(currentLang);

    document.getElementById('btn-theme')?.addEventListener('click', () => {
        applyTheme(currentTheme === 'light' ? 'dark' : 'light');
    });

    document.getElementById('btn-lang')?.addEventListener('click', () => {
        applyLanguage(currentLang === 'vi' ? 'en' : 'vi');
    });

    syncLatestVersionFromGitApi();
}

function initHomePage() {
    const urlCodeEl = document.getElementById('install-url-code');
    if (urlCodeEl) urlCodeEl.textContent = SCRIPT_INSTALL_URL;

    const copyBtn = document.getElementById('btn-copy-script');
    copyBtn?.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(SCRIPT_INSTALL_URL);
            copyBtn.textContent = t('cta_copied');
            setTimeout(() => { copyBtn.textContent = t('cta_copy'); }, 1800);
        } catch (e) {}
    });

    document.querySelectorAll('.preview-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.preview-tab').forEach(b => b.classList.remove('active'));
            tab.classList.add('active');
            const img = document.getElementById('showcase-img');
            const shot = tab.getAttribute('data-shot');
            if (img && shot) img.src = `./assets/${shot}`;
        });
    });
}

function initStatsPage() {
    document.querySelectorAll('[data-chart-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-chart-mode]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeChartMode = btn.getAttribute('data-chart-mode') || 'daily';
            if (latestSnapshot) renderStatsPage(latestSnapshot);
        });
    });

    document.querySelectorAll('[data-log-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-log-filter]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeLogFilter = btn.getAttribute('data-log-filter') || 'all';
            if (latestSnapshot) renderStatsPage(latestSnapshot);
        });
    });

    document.getElementById('btn-refresh-stats')?.addEventListener('click', () => {
        fetchStatsData();
    });

    fetchStatsData();
}

initSharedHeader();
if (document.body?.dataset?.page === 'stats') {
    initStatsPage();
} else {
    initHomePage();
}
