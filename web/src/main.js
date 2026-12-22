// ==========================================================================
// WEB CLIENT ENTRYPOINT — HANDLES HOME (/) & STATS (/stats) PAGES
// ==========================================================================
import { WEB_DICT, formatFeatureName, formatSettingsLogAction, formatCompactNumber } from './i18n.js';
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
    document.querySelectorAll('.preview-slide[data-shot]').forEach((img) => {
        const shot = img.getAttribute('data-shot') || '';
        const targetSrc = currentLang === 'en'
            ? `./assets/${shot.replace(/\.png$/i, '-en.png')}`
            : `./assets/${shot}`;
        if (img.getAttribute('src') !== targetSrc) {
            img.setAttribute('src', targetSrc);
        }
    });
    if (persist) {
        try { localStorage.setItem('ytc_web_lang', currentLang); } catch (e) {}
    }
    if (latestSnapshot) renderStatsPage(latestSnapshot);
}

function formatLogTimestamp(isoOrDate) {
    const s = String(isoOrDate || '');
    if (!s) return '—';
    const ms = Date.parse(s);
    if (Number.isFinite(ms) && s.includes('T')) {
        const vn = new Date(ms + 7 * 3600 * 1000).toISOString();
        return `${vn.slice(0, 10)} ${vn.slice(11, 19)}`;
    }
    return s;
}

function resolveLogActor(item) {
    const handle = String(item?.user_handle || item?.username || '').trim();
    if (handle) return handle.startsWith('@') ? handle : `@${handle}`;
    const display = String(item?.user_display || item?.display_name || '').trim();
    if (display && !/^(YT|G)-[A-F0-9]+$/i.test(display)) return display;
    if (item?.is_guest) return t('log_guest_actor');
    const alias = String(item?.alias || '').trim();
    if (alias && !/^(YT|G)-[A-F0-9]+$/i.test(alias)) return alias;
    return t('log_guest_actor');
}

function renderStatsPage(snap) {
    if (!snap || document.body?.dataset?.page !== 'stats') return;
    document.getElementById('stats-main')?.classList.remove('is-loading');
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

    const fmtNum = (v) => formatCompactNumber(v, currentLang);
    const overview = snap.overview || {};
    const totalUsers = Math.max(Number(overview.total_users) || 0, Number(month.mau) || 0, Number(today.active_users) || 0);
    setTxt('kpi-total-users', fmtNum(totalUsers));
    setTxt('kpi-total-meta', `${t('kpi_month_prefix')}: ${fmtNum(month.mau ?? 0)} · ${t('yt_label')}: ${fmtNum(overview.logged_users ?? today.logged_users ?? 0)}`);

    setTxt('kpi-dau', fmtNum(today.active_users ?? 0));
    setTxt('kpi-dau-split', `${t('yt_label')}: ${fmtNum(today.logged_users ?? 0)} · ${t('guest_label')}: ${fmtNum(today.guest_users ?? 0)}`);

    const sessionsToday = Number(today.sessions) || 0;
    const eventsToday = Number(today.events_count) || 0;
    const settingsToday = Math.max(0, eventsToday - sessionsToday);
    setTxt('kpi-today-events', fmtNum(eventsToday));
    setTxt('kpi-today-sessions', `${t('kpi_open_prefix')}: ${fmtNum(sessionsToday)} · ${t('kpi_settings_prefix')}: ${fmtNum(settingsToday)}`);

    const recordDays = Math.max(Number(overview.best_streak) || 0, ...leaderboard.map(r => Number(r.best_streak) || 0), 0);
    const recordHolder = overview.best_holder || leaderboard[0]?.display_name || leaderboard[0]?.username || null;
    setTxt('kpi-record', fmtNum(recordDays));
    setTxt('kpi-record-meta', recordHolder || '—');

    const setMeter = (id, value, scaleMax) => {
        const el = document.getElementById(id);
        if (!el) return;
        const ratio = scaleMax > 0 ? Math.min(1, Math.max(0, Number(value || 0) / scaleMax)) : 0;
        const lit = value > 0 ? Math.max(1, Math.round(ratio * 5)) : 0;
        Array.from(el.children).forEach((seg, i) => seg.classList.toggle('on', i < lit));
    };
    setMeter('meter-total', totalUsers, Math.max(10, totalUsers * 1.4));
    setMeter('meter-dau', today.active_users, Math.max(5, totalUsers || 5));
    setMeter('meter-events', today.events_count, Math.max(10, (today.events_count || 1) * 1.5));
    setMeter('meter-record', recordDays, Math.max(7, recordDays * 1.4));

    const chartStage = document.getElementById('traffic-chart-stage');
    const chartRows = activeChartMode === 'monthly' ? (traffic.monthly || []) : (traffic.daily || []);
    renderTrafficChart(chartStage, chartRows, activeChartMode, t, fmtNum);

    const featureBarsEl = document.getElementById('feature-bars');
    if (featureBarsEl) {
        const feats = insights.features || [];
        if (feats.length === 0) {
            featureBarsEl.innerHTML = `<div class="empty-note">${escapeHtml(t('no_data'))}</div>`;
        } else {
            const maxTotal = Math.max(1, ...feats.map(f => f.total || 0));
            featureBarsEl.innerHTML = feats.slice(0, 5).map((f) => {
                const pct = Math.max(8, Math.round(((f.total || 0) / maxTotal) * 100));
                return `
                    <div class="fbar-row">
                        <div class="fbar-top">
                            <span class="fbar-name">${escapeHtml(formatFeatureName(f.feature_key, currentLang))}</span>
                            <span class="tabular-nums">${escapeHtml(fmtNum(f.total))}</span>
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
            chips.push(`<span class="env-chip">v${escapeHtml(v.version)} (${escapeHtml(fmtNum(v.count))})</span>`);
        }
        for (const p of insights.platforms || []) {
            chips.push(`<span class="env-chip">${escapeHtml(p.platform)} (${escapeHtml(fmtNum(p.count))})</span>`);
        }
        chipsEl.innerHTML = chips.length ? chips.join('') : `<span class="env-chip">—</span>`;
    }

    const lbEl = document.getElementById('leaderboard-list');
    if (lbEl) {
        const getLbDays = (row) => Math.max(Number(row?.best_streak) || 0, Number(row?.current_streak) || 0);
        const maxStreak = Math.max(1, ...leaderboard.map(getLbDays));

        const rowsHtml = [];
        for (let i = 0; i < 5; i++) {
            const row = leaderboard[i];
            const rank = i + 1;
            if (row) {
                const rawDisplay = row.display_name || null;
                const mainLabel = rawDisplay
                    ? (row.username ? `${rawDisplay} (${row.username})` : rawDisplay)
                    : (row.username || (row.is_guest ? t('guest_label') : t('yt_label')));
                const avatarHtml = row.avatar_url
                    ? `<img class="lb-avatar" src="${escapeHtml(row.avatar_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
                    : `<span class="rank-avatar-spacer" aria-hidden="true"></span>`;
                const rowDays = getLbDays(row);
                const barPct = Math.max(10, Math.round(((rowDays || 1) / maxStreak) * 100));
                rowsHtml.push(`
                    <div class="rank-row">
                        <span class="rank-badge ${rank === 1 ? 'top1' : ''}">#${rank}</span>
                        ${avatarHtml}
                        <div class="rank-user">
                            <div class="rank-name">${escapeHtml(mainLabel)}</div>
                        </div>
                        <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${barPct}%"></div></div>
                        <div class="rank-right">
                            <div class="rank-streak tabular-nums">${escapeHtml(fmtNum(rowDays))} ${escapeHtml(t('days_unit'))}</div>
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
            feed.innerHTML = `<div class="log-line log-muted">${escapeHtml(t(emptyKey))}</div>`;
            return;
        }
        const html = items.slice(0, 25).reverse().map((item) => {
            return `<div class="log-line">${lineBuilder(item)}</div>`;
        }).join('');
        feed.innerHTML = html;
        feed.scrollTop = feed.scrollHeight;
    };

    const sessionLogs = logs.filter(l => l.event_type === 'session_start');
    const settingsLogs = logs.filter(l => l.event_type === 'toggle_on' || l.event_type === 'toggle_off' || l.event_type === 'action');
    const recentMembers = Array.isArray(snap.recentMembers) ? snap.recentMembers : [];

    renderTerminalFeed('terminal-sessions-feed', sessionLogs, 'no_sessions_log', (item) => {
        const ts = escapeHtml(formatLogTimestamp(item.created_at || item.log_date));
        const actor = escapeHtml(resolveLogActor(item));
        const verPart = item.app_version ? ` (v${escapeHtml(item.app_version)})` : '';
        return `<span class="log-time">[${ts}]</span> <span class="log-tag-session">${escapeHtml(t('log_prefix_open'))}:</span> <span class="log-actor">${actor}</span> <span class="log-text">${escapeHtml(t('log_msg_open'))}${verPart}</span>`;
    });

    renderTerminalFeed('terminal-toggles-feed', settingsLogs, 'no_toggles_log', (item) => {
        const ts = escapeHtml(formatLogTimestamp(item.created_at || item.log_date));
        const actor = escapeHtml(resolveLogActor(item));
        const { verb, feature, detail } = formatSettingsLogAction(item, currentLang);
        const detailPart = detail ? ` → ${escapeHtml(detail)}` : '';
        return `<span class="log-time">[${ts}]</span> <span class="log-tag-action">${escapeHtml(t('log_prefix_edit'))}:</span> <span class="log-actor">${actor}</span> <span class="log-text">${escapeHtml(verb)}</span> <span class="log-feat">${escapeHtml(feature)}</span><span class="log-text">${detailPart}</span>`;
    });

    renderTerminalFeed('terminal-members-feed', recentMembers, 'no_members_log', (member) => {
        const ts = escapeHtml(formatLogTimestamp(member.joined_at));
        const actor = escapeHtml(resolveLogActor(member));
        return `<span class="log-time">[${ts}]</span> <span class="log-tag-join">${escapeHtml(t('log_prefix_join'))}:</span> <span class="log-text">${escapeHtml(t('log_msg_join_pre'))}</span> <span class="log-actor">${actor}</span> <span class="log-text">${escapeHtml(t('log_msg_join_post'))}</span>`;
    });
}

async function fetchStatsData() {
    const mainEl = document.getElementById('stats-main');
    try {
        const navEntry = typeof performance !== 'undefined' ? performance.getEntriesByType?.('navigation')?.[0] : null;
        const isReload = navEntry?.type === 'reload';
        const url = isReload ? `./api/stats?refresh=1&_t=${Date.now()}` : './api/stats';
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
            const json = await res.json();
            if (json && json.ok !== false) {
                latestSnapshot = json;
                renderStatsPage(json);
                return json;
            }
        }
    } catch (e) {}
    mainEl?.classList.remove('is-loading');
    if (!latestSnapshot) {
        const emptyMsg = `<div class="empty-note">${escapeHtml(t('no_data'))}</div>`;
        const stage = document.getElementById('traffic-chart-stage');
        const lb = document.getElementById('leaderboard-list');
        const bars = document.getElementById('feature-bars');
        const chips = document.getElementById('env-chips');
        if (stage) stage.innerHTML = emptyMsg;
        if (lb) lb.innerHTML = emptyMsg;
        if (bars) bars.innerHTML = emptyMsg;
        if (chips) chips.innerHTML = `<span class="env-chip">—</span>`;
        ['terminal-sessions-feed', 'terminal-toggles-feed', 'terminal-members-feed'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = `<div class="log-line log-muted">${escapeHtml(t('no_data'))}</div>`;
        });
    }
    return null;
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
    const slides = Array.from(document.querySelectorAll('.preview-slide'));
    const previewStage = document.getElementById('preview-stage');

    const syncStageLoading = (slideEl) => {
        if (!previewStage || !slideEl) return;
        const ready = slideEl.complete && slideEl.naturalWidth > 0;
        previewStage.classList.toggle('is-loading', !ready);
    };

    slides.forEach((slideEl) => {
        if (!slideEl.complete || slideEl.naturalWidth === 0) {
            const onSettled = () => {
                if (slideEl.classList.contains('is-active')) {
                    previewStage?.classList.remove('is-loading');
                }
            };
            slideEl.addEventListener('load', onSettled, { once: true });
            slideEl.addEventListener('error', onSettled, { once: true });
        }
    });

    if (tabs.length > 0 && slides.length > 0) {
        let activeIdx = Math.max(0, tabs.findIndex(b => b.classList.contains('active')));

        const activateTab = (idx) => {
            activeIdx = ((idx % tabs.length) + tabs.length) % tabs.length;
            tabs.forEach(b => b.classList.remove('active'));
            const nextTab = tabs[activeIdx];
            if (nextTab) {
                void nextTab.offsetWidth;
                nextTab.classList.add('active');
                const shot = nextTab.getAttribute('data-shot');
                let activeSlide = null;
                slides.forEach((s) => {
                    const matched = s.getAttribute('data-shot') === shot;
                    s.classList.toggle('is-active', matched);
                    if (matched) activeSlide = s;
                });
                syncStageLoading(activeSlide || slides[activeIdx]);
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

    fetchStatsData();
}

function initGuidePage() {
    const origin = (typeof window !== 'undefined' && window.location?.origin)
        ? window.location.origin
        : 'https://youtube.huyvu2512.io.vn';

    const rawUrlInput = document.getElementById('guide-raw-script-url');
    if (rawUrlInput) rawUrlInput.value = `${origin}/tampermonkey.user.js`;
    const vmScriptEl = document.getElementById('vm-script-url');
    if (vmScriptEl) vmScriptEl.textContent = `${origin}/tampermonkey.user.js`;
    const srModuleEl = document.getElementById('sr-module-url');
    if (srModuleEl) srModuleEl.textContent = `${origin}/shadowrocket.sgmodule`;
    const srManualEl = document.getElementById('sr-manual-conf');
    if (srManualEl) {
        srManualEl.textContent = `[MITM]\nhostname = %APPEND% www.youtube.com\n\n[Script]\nyoutube-customizer = type=http-response,pattern=^https:\\/\\/www\\.youtube\\.com\\/($|watch|shorts|@|channel|results|feed),requires-body=1,max-size=5242880,timeout=10,script-path=${origin}/shadowrocket-inject.js`;
    }

    const tabs = Array.from(document.querySelectorAll('[data-guide-tab]'));
    const panels = Array.from(document.querySelectorAll('[data-guide-panel]'));
    const activatePlatform = (name) => {
        if (!name) return;
        tabs.forEach((btn) => {
            const on = btn.getAttribute('data-guide-tab') === name;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach((panel) => {
            const on = panel.getAttribute('data-guide-panel') === name;
            panel.classList.toggle('active', on);
            panel.hidden = !on;
        });
    };

    tabs.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-guide-tab');
            activatePlatform(target);
            if (typeof history !== 'undefined' && history.replaceState) {
                history.replaceState(null, '', `#${target}`);
            }
        });
    });

    const initialHash = String((typeof window !== 'undefined' && window.location?.hash) || '').replace('#', '').toLowerCase();
    if (initialHash === 'tampermonkey' || initialHash === 'violentmonkey' || initialHash === 'shadowrocket') {
        activatePlatform(initialHash);
    }

    document.querySelectorAll('.copy-action-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const targetId = btn.getAttribute('data-copy-target');
            const srcEl = targetId ? document.getElementById(targetId) : null;
            const textToCopy = srcEl ? ('value' in srcEl && typeof srcEl.value === 'string' && srcEl.tagName === 'INPUT' ? srcEl.value : srcEl.textContent) : '';
            if (!textToCopy) return;
            try {
                await navigator.clipboard.writeText(textToCopy.trim());
                const labelEl = btn.querySelector('span') || btn;
                const defaultKey = labelEl.getAttribute('data-default-label') || btn.getAttribute('data-default-label') || 'cta_copy';
                labelEl.textContent = t('cta_copied');
                setTimeout(() => {
                    labelEl.textContent = t(defaultKey);
                }, 1800);
            } catch (e) {}
        });
    });
}

initSharedHeader();
if (document.body?.dataset?.page === 'stats') {
    initStatsPage();
} else if (document.body?.dataset?.page === 'guide') {
    initGuidePage();
} else {
    initHomePage();
}
