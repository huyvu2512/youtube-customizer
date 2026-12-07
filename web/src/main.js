// ==========================================================================
// WEB CLIENT ENTRYPOINT — HANDLES HOME (/) & STATS (/stats) PAGES
// ==========================================================================
import { WEB_DICT } from './i18n.js';
import { renderTrafficChart } from './charts.js';

const SCRIPT_INSTALL_URL = typeof window !== 'undefined' && window.location?.origin
    ? `${window.location.origin}/download`
    : 'https://youtube.huyvu2512.io.vn/download';

function getSavedValue(key) {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return null;
    }
}

function detectBrowserLanguage() {
    const saved = getSavedValue('ytc_web_lang');
    if (saved === 'en' || saved === 'vi') return saved;
    const rawLang = (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'en';
    return String(rawLang).toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

function detectSystemTheme() {
    const saved = getSavedValue('ytc_web_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        if (window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    }
    return 'dark';
}

let currentLang = detectBrowserLanguage();
let currentTheme = detectSystemTheme();

let latestSnapshot = null;
let activeChartMode = 'daily';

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

const SUN_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
const MOON_SVG = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

function applyTheme(theme, { persist = false } = {}) {
    currentTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    const btn = document.getElementById('btn-theme');
    if (btn) btn.innerHTML = currentTheme === 'light' ? MOON_SVG : SUN_SVG;
    if (persist) {
        try { localStorage.setItem('ytc_web_theme', currentTheme); } catch (e) {}
    }
}

function applyLanguage(lang, { persist = false } = {}) {
    currentLang = lang === 'en' ? 'en' : 'vi';
    document.documentElement.lang = currentLang;
    const btn = document.getElementById('btn-lang');
    if (btn) btn.textContent = currentLang.toUpperCase();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const k = el.getAttribute('data-i18n');
        if (k) el.textContent = t(k);
    });
    if (persist) {
        try { localStorage.setItem('ytc_web_lang', currentLang); } catch (e) {}
    }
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

    const setMeter = (id, value, scaleMax) => {
        const el = document.getElementById(id);
        if (!el) return;
        const ratio = scaleMax > 0 ? Math.min(1, Math.max(0, Number(value || 0) / scaleMax)) : 0;
        const lit = value > 0 ? Math.max(1, Math.round(ratio * 5)) : 0;
        Array.from(el.children).forEach((seg, i) => seg.classList.toggle('on', i < lit));
    };
    setMeter('meter-dau', today.active_users, Math.max(5, month.mau || 5));
    setMeter('meter-mau', month.mau, Math.max(10, (month.mau || 1) * 1.4));
    setMeter('meter-year', year.total_sessions, Math.max(20, (year.total_sessions || 1) * 1.25));
    setMeter('meter-events', today.events_count, Math.max(10, (today.events_count || 1) * 1.5));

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
        const maxStreak = Math.max(1, ...leaderboard.map(r => Number(r.current_streak) || 0));
        const rowsHtml = [];
        for (let i = 0; i < 5; i++) {
            const row = leaderboard[i];
            const rank = i + 1;
            if (row) {
                const rawDisplay = row.display_name || null;
                const mainLabel = rawDisplay
                    ? (row.username ? `${rawDisplay} (${row.username})` : rawDisplay)
                    : (row.username || row.alias || (row.is_guest ? t('guest_label') : t('yt_label')));
                const subParts = [row.alias, row.platform || (row.is_guest ? t('guest_label') : t('yt_label'))].filter(Boolean);
                const avatarHtml = row.avatar_url
                    ? `<img class="lb-avatar" src="${escapeHtml(row.avatar_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
                    : `<span class="rank-avatar-spacer" aria-hidden="true"></span>`;
                const barPct = Math.max(10, Math.round(((Number(row.current_streak) || 1) / maxStreak) * 100));
                rowsHtml.push(`
                    <div class="rank-row">
                        <span class="rank-badge ${rank === 1 ? 'top1' : ''}">#${rank}</span>
                        ${avatarHtml}
                        <div class="rank-user">
                            <div class="rank-name">${escapeHtml(mainLabel)}</div>
                            <div class="rank-sub">${escapeHtml(subParts.join(' · '))}</div>
                        </div>
                        <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${barPct}%"></div></div>
                        <div class="rank-right">
                            <div class="rank-streak tabular-nums">${row.current_streak} ${escapeHtml(t('days_unit'))}</div>
                            <div class="rank-best tabular-nums">${escapeHtml(t('best_prefix'))}: ${row.best_streak}</div>
                        </div>
                    </div>
                `);
            } else {
                rowsHtml.push(`
                    <div class="rank-row empty">
                        <span class="rank-badge">#${rank}</span>
                        <span class="rank-avatar-spacer" aria-hidden="true"></span>
                        <div class="rank-user">
                            <div class="rank-name">${escapeHtml(t('lb_empty_slot'))}</div>
                            <div class="rank-sub">${escapeHtml(t('lb_empty_sub'))}</div>
                        </div>
                        <div class="rank-bar-track"><div class="rank-bar-fill" style="width:0%"></div></div>
                        <div class="rank-right">
                            <div class="rank-streak tabular-nums">—</div>
                        </div>
                    </div>
                `);
            }
        }
        lbEl.innerHTML = rowsHtml.join('');
    }

    const renderTerminalFeed = (elId, items, emptyKey, lineBuilder) => {
        const feed = document.getElementById(elId);
        if (!feed) return;
        if (!items || items.length === 0) {
            feed.innerHTML = `<div class="log-line log-muted">${escapeHtml(t(emptyKey))}<span class="terminal-cursor"></span></div>`;
            return;
        }
        const html = items.slice(0, 25).reverse().map((item, idx, arr) => {
            const cursor = idx === arr.length - 1 ? '<span class="terminal-cursor"></span>' : '';
            return `<div class="log-line">${lineBuilder(item)}${cursor}</div>`;
        }).join('');
        feed.innerHTML = html;
        feed.scrollTop = feed.scrollHeight;
    };

    const sessionLogs = logs.filter(l => l.event_type === 'session_start');
    const toggleLogs = logs.filter(l => l.event_type === 'toggle_on' || l.event_type === 'toggle_off');
    const actionLogs = logs.filter(l => l.event_type === 'action');

    renderTerminalFeed('terminal-sessions-feed', sessionLogs, 'no_sessions_log', (item) => {
        const ts = escapeHtml(formatTimeShort(item.created_at || item.log_date));
        const actor = escapeHtml(item.user_display || item.user_alias);
        const ver = item.app_version ? ` v${escapeHtml(item.app_version)}` : '';
        const mode = item.detail_value ? ` (${escapeHtml(item.detail_value)})` : '';
        return `<span class="log-time">[${ts}]</span><span class="log-tag-session">SESSION:</span><span class="log-actor">${actor}</span><span class="log-muted">${mode}${ver}</span>`;
    });

    renderTerminalFeed('terminal-toggles-feed', toggleLogs, 'no_toggles_log', (item) => {
        const ts = escapeHtml(formatTimeShort(item.created_at || item.log_date));
        const isOn = item.event_type === 'toggle_on';
        const tagClass = isOn ? 'log-tag-on' : 'log-tag-off';
        const tagLabel = isOn ? 'ENABLED:' : 'DISABLED:';
        const actor = escapeHtml(item.user_display || item.user_alias);
        return `<span class="log-time">[${ts}]</span><span class="${tagClass}">${tagLabel}</span><span class="log-actor">${escapeHtml(item.feature_key)}</span> <span class="log-muted">by ${actor}</span>`;
    });

    renderTerminalFeed('terminal-actions-feed', actionLogs, 'no_actions_log', (item) => {
        const ts = escapeHtml(formatTimeShort(item.created_at || item.log_date));
        const actor = escapeHtml(item.user_display || item.user_alias);
        const detail = item.detail_value ? ` → ${escapeHtml(item.detail_value)}` : '';
        return `<span class="log-time">[${ts}]</span><span class="log-tag-action">ACTION:</span><span class="log-actor">${escapeHtml(item.feature_key)}</span><span class="log-muted">${detail} (${actor})</span>`;
    });

    setTxt('health-db-state', snap.configured ? 'Online' : 'Offline');
    setTxt('health-updated-at', snap.generatedAt ? formatTimeShort(snap.generatedAt) : '—');
}

async function fetchStatsData() {
    const sourcePill = document.getElementById('data-source-pill');
    try {
        const res = await fetch('./api/stats');
        if (res.ok) {
            const json = await res.json();
            if (json && json.ok !== false) {
                if (sourcePill) sourcePill.innerHTML = '<span class="live-dot"></span><span>API /api/stats</span>';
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
    } catch (e) {}
}

function initSharedHeader() {
    applyTheme(currentTheme);
    applyLanguage(currentLang);

    document.getElementById('btn-theme')?.addEventListener('click', () => {
        applyTheme(currentTheme === 'light' ? 'dark' : 'light', { persist: true });
    });

    document.getElementById('btn-lang')?.addEventListener('click', () => {
        applyLanguage(currentLang === 'vi' ? 'en' : 'vi', { persist: true });
    });

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        const lightMq = window.matchMedia('(prefers-color-scheme: light)');
        lightMq.addEventListener?.('change', (e) => {
            const saved = getSavedValue('ytc_web_theme');
            if (saved !== 'light' && saved !== 'dark') {
                applyTheme(e.matches ? 'light' : 'dark');
            }
        });
    }

    if (typeof window !== 'undefined') {
        window.addEventListener('languagechange', () => {
            const saved = getSavedValue('ytc_web_lang');
            if (saved !== 'vi' && saved !== 'en') {
                applyLanguage(detectBrowserLanguage());
            }
        });
    }

    syncLatestVersionFromGitApi();
}

function initHomePage() {
    const urlCodeEl = document.getElementById('install-url-code');
    if (urlCodeEl) urlCodeEl.textContent = SCRIPT_INSTALL_URL;

    const copyBtn = document.getElementById('btn-copy-script');
    const copyLabelEl = document.getElementById('copy-btn-label');
    const linkBoxEl = document.getElementById('install-link-box');
    const triggerCopy = async () => {
        try {
            await navigator.clipboard.writeText(SCRIPT_INSTALL_URL);
            if (copyLabelEl) copyLabelEl.textContent = t('cta_copied');
            setTimeout(() => {
                if (copyLabelEl) copyLabelEl.textContent = t('cta_copy');
            }, 1800);
        } catch (e) {}
    };
    copyBtn?.addEventListener('click', triggerCopy);
    linkBoxEl?.addEventListener('click', triggerCopy);

    const tabs = Array.from(document.querySelectorAll('.preview-tab'));
    const showcaseImg = document.getElementById('showcase-img');
    if (tabs.length > 0 && showcaseImg) {
        let activeIdx = Math.max(0, tabs.findIndex(b => b.classList.contains('active')));

        const activateTab = (idx) => {
            activeIdx = ((idx % tabs.length) + tabs.length) % tabs.length;
            tabs.forEach(b => b.classList.remove('active'));
            const nextTab = tabs[activeIdx];
            if (nextTab) {
                void nextTab.offsetWidth;
                nextTab.classList.add('active');
                const shot = nextTab.getAttribute('data-shot');
                if (shot) showcaseImg.src = `./assets/${shot}`;
            }
        };

        tabs.forEach((tab, idx) => {
            tab.addEventListener('click', () => {
                activateTab(idx);
            });
            tab.addEventListener('animationend', (e) => {
                if (e.animationName === 'ytcTabProgress' && tab.classList.contains('active')) {
                    activateTab(activeIdx + 1);
                }
            });
        });

        activateTab(activeIdx);
    }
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
