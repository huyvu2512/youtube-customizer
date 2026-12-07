// ==========================================================================
// WEB DASHBOARD & SHOWCASE CLIENT APPLICATION
// ==========================================================================
import { WEB_DICT } from './i18n.js';
import { renderTrafficChart } from './charts.js';
import { getFullStatsSnapshot } from '../lib/statsService.js';

const SCRIPT_INSTALL_URL = 'https://raw.githubusercontent.com/huyvu2512/youtube-customizer/main/tampermonkey.user.js';
const ASSETS_CDN_BASE = 'https://cdn.jsdelivr.net/gh/huyvu2512/youtube-customizer@main/assets/';

const BUILD_FB_CFG = {
    projectId: typeof __YTC_FIREBASE_PROJECT_ID__ !== 'undefined' ? __YTC_FIREBASE_PROJECT_ID__ : ''
};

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
let activeApiEndpoint = '/api/stats';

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
    if (latestSnapshot) renderSnapshot(latestSnapshot);
}

function formatTimeShort(isoOrDate) {
    const s = String(isoOrDate || '');
    if (!s) return '—';
    const timeMatch = s.match(/T(\d{2}:\d{2})/);
    if (timeMatch) return `${s.slice(5, 10)} ${timeMatch[1]}`;
    return s;
}

function renderSnapshot(snap) {
    if (!snap) return;
    const traffic = snap.traffic || {};
    const today = traffic.today || {};
    const month = traffic.month || {};
    const year = traffic.year || {};
    const leaderboard = Array.isArray(snap.leaderboard) ? snap.leaderboard : [];
    const insights = snap.insights || {};
    const logs = Array.isArray(snap.recentLogs) ? snap.recentLogs : [];

    // Version badge
    const verEl = document.getElementById('nav-version-badge');
    if (verEl && snap.version) verEl.textContent = `v${snap.version}`;

    // Hero KPI strip
    const topStreak = leaderboard.length > 0 ? Math.max(...leaderboard.map(u => u.current_streak || 0)) : 0;
    const setTxt = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
    };

    setTxt('hero-dau', today.active_users ?? 0);
    setTxt('hero-mau', month.mau ?? 0);
    setTxt('hero-year-sessions', year.total_sessions ?? 0);
    setTxt('hero-top-streak', topStreak > 0 ? `🔥 ${topStreak}` : '0');

    // Dashboard 4 KPIs
    setTxt('kpi-dau', today.active_users ?? 0);
    setTxt('kpi-dau-split', `${t('guest_label')}: ${today.guest_users ?? 0} • ${t('yt_label')}: ${today.logged_users ?? 0}`);

    setTxt('kpi-mau', month.mau ?? 0);
    setTxt('kpi-mau-meta', `Avg DAU: ${month.avg_dau ?? 0} • Peak: ${month.peak_dau ?? 0}`);

    setTxt('kpi-year-sessions', year.total_sessions ?? 0);
    setTxt('kpi-year-meta', `${year.total_events ?? 0} ${t('events_word')} • ${year.months_recorded ?? 0} ${t('months_word')}`);

    setTxt('kpi-today-events', today.events_count ?? 0);
    setTxt('kpi-today-sessions', `${today.sessions ?? 0} ${t('sessions_word')} (${today.day || ''})`);

    // Traffic Chart (Daily vs Monthly)
    const chartStage = document.getElementById('traffic-chart-stage');
    const chartRows = activeChartMode === 'monthly' ? (traffic.monthly || []) : (traffic.daily || []);
    renderTrafficChart(chartStage, chartRows, activeChartMode, t);

    // Top features bars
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

    // Versions & Platforms chips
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

    // Leaderboard Top 5
    const lbEl = document.getElementById('leaderboard-list');
    if (lbEl) {
        if (leaderboard.length === 0) {
            lbEl.innerHTML = `<div class="empty-note">${escapeHtml(t('no_data'))}</div>`;
        } else {
            lbEl.innerHTML = leaderboard.map((row) => {
                const nameText = row.username ? `${row.display_name} (${row.username})` : row.display_name;
                return `
                    <div class="lb-item">
                        <div class="lb-left">
                            <span class="lb-rank rank-${row.rank}">#${row.rank}</span>
                            <div class="lb-user-meta">
                                <div class="lb-name">${escapeHtml(nameText)}</div>
                                <div class="lb-sub">${escapeHtml(row.alias)} • ${escapeHtml(row.platform || (row.is_guest ? t('guest_label') : t('yt_label')))}</div>
                            </div>
                        </div>
                        <div class="lb-right">
                            <div class="lb-streak tabular-nums">🔥 ${row.current_streak} ${escapeHtml(t('days_unit'))}</div>
                            <div class="lb-best tabular-nums">${escapeHtml(t('best_prefix'))}: ${row.best_streak}</div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    // 7-day rolling logs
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
                        <span class="log-detail">${escapeHtml(item.user_alias)}${item.detail_value ? ` • ${escapeHtml(item.detail_value)}` : ''}</span>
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
        const res = await fetch('/api/stats');
        if (res.ok) {
            const json = await res.json();
            if (json && json.configured !== false) {
                if (sourcePill) sourcePill.textContent = 'API /api/stats';
                latestSnapshot = json;
                renderSnapshot(json);
                return json;
            }
        }
    } catch (e) {}

    // Fallback: direct Firestore REST using build-time projectId (zero API key needed)
    if (BUILD_FB_CFG.projectId) {
        const fallback = await getFullStatsSnapshot(BUILD_FB_CFG);
        if (sourcePill) sourcePill.textContent = 'Firebase Direct';
        latestSnapshot = fallback;
        renderSnapshot(fallback);
        return fallback;
    }

    if (sourcePill) sourcePill.textContent = 'Offline / No DB';
    return null;
}

async function loadApiPreview(endpoint, { force = false } = {}) {
    activeApiEndpoint = endpoint;
    const codeBox = document.getElementById('api-preview-json');
    if (!codeBox) return;
    if (!force && endpoint === '/api/stats' && latestSnapshot) {
        codeBox.textContent = JSON.stringify(latestSnapshot, null, 2);
        return;
    }
    codeBox.textContent = `// Fetching ${endpoint} ...`;
    try {
        const res = await fetch(endpoint);
        if (res.ok) {
            const data = await res.json();
            codeBox.textContent = JSON.stringify(data, null, 2);
            return;
        }
    } catch (e) {}
    if (latestSnapshot && endpoint === '/api/stats') {
        codeBox.textContent = JSON.stringify(latestSnapshot, null, 2);
    } else {
        codeBox.textContent = JSON.stringify({ note: 'Endpoint available at https://youtube.huyvu2512.io.vn' + endpoint }, null, 2);
    }
}

function initInteractions() {
    applyTheme(currentTheme);
    applyLanguage(currentLang);

    document.getElementById('btn-theme')?.addEventListener('click', () => {
        applyTheme(currentTheme === 'light' ? 'dark' : 'light');
    });

    document.getElementById('btn-lang')?.addEventListener('click', () => {
        applyLanguage(currentLang === 'vi' ? 'en' : 'vi');
    });

    const copyBtn = document.getElementById('btn-copy-script');
    copyBtn?.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(SCRIPT_INSTALL_URL);
            copyBtn.textContent = t('cta_copied');
            setTimeout(() => { copyBtn.textContent = t('cta_copy'); }, 2000);
        } catch (e) {}
    });

    // Showcase screenshot switcher
    document.querySelectorAll('.showcase-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.showcase-tab').forEach(b => b.classList.remove('active'));
            tab.classList.add('active');
            const img = document.getElementById('showcase-img');
            const shot = tab.getAttribute('data-shot');
            if (img && shot) img.src = `${ASSETS_CDN_BASE}${shot}`;
        });
    });

    // Chart mode switcher
    document.querySelectorAll('[data-chart-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-chart-mode]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeChartMode = btn.getAttribute('data-chart-mode') || 'daily';
            if (latestSnapshot) renderSnapshot(latestSnapshot);
        });
    });

    // Log filter pills
    document.querySelectorAll('[data-log-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-log-filter]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeLogFilter = btn.getAttribute('data-log-filter') || 'all';
            if (latestSnapshot) renderSnapshot(latestSnapshot);
        });
    });

    // Refresh button
    document.getElementById('btn-refresh-stats')?.addEventListener('click', () => {
        fetchStatsData().then(() => loadApiPreview(activeApiEndpoint));
    });

    // API explorer tabs
    document.querySelectorAll('#api-tabs [data-endpoint]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#api-tabs [data-endpoint]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const ep = btn.getAttribute('data-endpoint') || '/api/stats';
            loadApiPreview(ep);
        });
    });

    const copyApiBtn = document.getElementById('btn-copy-api');
    copyApiBtn?.addEventListener('click', async () => {
        const full = `${location.origin}${activeApiEndpoint}`;
        try {
            await navigator.clipboard.writeText(full);
            copyApiBtn.textContent = t('cta_copied');
            setTimeout(() => { copyApiBtn.textContent = 'Copy URL'; }, 1800);
        } catch (e) {}
    });
}

initInteractions();
fetchStatsData().then(() => loadApiPreview('/api/stats'));
