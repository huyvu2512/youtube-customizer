// ==========================================================================
// ZERO-DEPENDENCY INTERACTIVE SVG TRAFFIC CHART RENDERER
// ==========================================================================

function escapeXml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function computeYAxisScale(rawMax) {
    const maxVal = Math.max(1, Math.ceil(Number(rawMax) || 1));
    if (maxVal <= 3) {
        const ticks = [];
        for (let v = 0; v <= maxVal; v++) ticks.push(v);
        return { yMax: maxVal, ticks };
    }
    const rawStep = maxVal / 3;
    const mag = 10 ** Math.floor(Math.log10(rawStep));
    const norm = rawStep / mag;
    const niceNorm = norm <= 1 ? 1 : (norm <= 2 ? 2 : (norm <= 5 ? 5 : 10));
    const step = niceNorm * mag;
    const yMax = Math.ceil(maxVal / step) * step;
    const ticks = [];
    for (let v = 0; v <= yMax; v += step) ticks.push(v);
    return { yMax, ticks };
}

export function renderTrafficChart(container, rows, mode, t, fmtNum = (n) => String(n)) {
    if (!container) return;
    if (!Array.isArray(rows) || rows.length === 0) {
        container.innerHTML = `<div class="empty-note">${escapeXml(t('no_data'))}</div>`;
        return;
    }

    const width = 520;
    const height = 215;
    const padL = 42;
    const padR = 14;
    const padT = 18;
    const padB = 34;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    const series = rows.map((r) => {
        if (mode === 'monthly') {
            const parts = String(r.month || '').split('-');
            const ymLabel = parts.length === 2 ? `${parts[1]}/${parts[0].slice(2)}` : String(r.month || '');
            const ymFull = parts.length === 2 ? `${parts[1]}/${parts[0]}` : String(r.month || '');
            return {
                label: ymLabel,
                fullLabel: ymFull,
                users: Number(r.mau) || 0,
                extra: `${t('kpi_avg_label')}: ${fmtNum(r.avg_dau || 0)}${t('kpi_per_day')} · ${t('kpi_peak_label')}: ${fmtNum(r.peak_dau || 0)}`
            };
        }
        const dayPart = String(r.day || '').slice(5);
        const [mm, dd] = dayPart.split('-');
        return {
            label: dd && mm ? `${dd}/${mm}` : dayPart,
            fullLabel: dd && mm ? `${dd}/${mm}/${String(r.day || '').slice(0, 4)}` : (r.day || ''),
            users: Number(r.active_users) || 0,
            extra: `${t('yt_label')}: ${fmtNum(r.logged_users || 0)} · ${t('guest_label')}: ${fmtNum(r.guest_users || 0)}`
        };
    });

    const maxUsers = Math.max(1, ...series.map(s => s.users));
    const { yMax, ticks } = computeYAxisScale(maxUsers);
    const step = chartW / series.length;
    const barW = Math.max(12, Math.min(34, step * 0.44));

    // Horizontal gridlines with unique integer ticks
    let gridSvg = '';
    for (const tickVal of ticks) {
        const ratio = yMax > 0 ? (tickVal / yMax) : 0;
        const y = padT + chartH - ratio * chartH;
        gridSvg += `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" class="chart-grid" />
            <text x="${padL - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end" class="chart-axis">${escapeXml(fmtNum(tickVal))}</text>
        `;
    }

    // Bars (user counts only)
    let barsSvg = '';
    const labelStride = Math.max(1, Math.ceil(series.length / 8));

    const lastIdx = series.length - 1;
    series.forEach((pt, idx) => {
        const cx = padL + idx * step + step / 2;
        const barH = pt.users > 0 ? Math.max(4, (pt.users / yMax) * chartH) : 2;
        const barY = padT + chartH - barH;
        const isRegularTick = idx % labelStride === 0;
        const tooCloseToLast = idx !== lastIdx && (lastIdx - idx) < Math.max(1, Math.ceil(labelStride * 0.6));
        const showLabel = idx === lastIdx || (isRegularTick && !tooCloseToLast);

        barsSvg += `
            <g class="chart-col" data-idx="${idx}">
                <rect x="${(cx - step / 2).toFixed(1)}" y="${padT}" width="${step.toFixed(1)}" height="${chartH}" fill="transparent" />
                <rect x="${(cx - barW / 2).toFixed(1)}" y="${barY.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="4" class="chart-bar" />
                ${showLabel
                    ? `<text x="${cx.toFixed(1)}" y="${height - 10}" text-anchor="middle" class="chart-axis">${escapeXml(pt.label)}</text>`
                    : ''}
            </g>
        `;
    });

    container.innerHTML = `
        <div class="chart-wrap">
            <svg viewBox="0 0 ${width} ${height}" class="traffic-svg" role="img" aria-label="Users Chart">
                ${gridSvg}
                ${barsSvg}
            </svg>
            <div class="chart-tooltip" id="chart-tooltip" hidden></div>
            <div class="chart-legend">
                <span><i class="legend-swatch bar"></i>${escapeXml(t('chart_users_label'))}</span>
            </div>
        </div>
    `;

    const tooltip = container.querySelector('#chart-tooltip');
    let activeTooltipIdx = -1;
    const showTooltip = (col) => {
        const idx = Number(col.getAttribute('data-idx'));
        const pt = series[idx];
        if (!pt || !tooltip) return;
        activeTooltipIdx = idx;
        tooltip.hidden = false;
        tooltip.innerHTML = `
            <div class="tt-title">${escapeXml(pt.fullLabel)}</div>
            <div class="tt-val">${escapeXml(t('chart_users_label'))}: <b>${escapeXml(fmtNum(pt.users))}</b></div>
            <div class="tt-sub">${escapeXml(pt.extra)}</div>
        `;
    };
    container.querySelectorAll('.chart-col').forEach((col) => {
        col.addEventListener('mouseenter', () => showTooltip(col));
        col.addEventListener('click', () => {
            const idx = Number(col.getAttribute('data-idx'));
            if (tooltip && !tooltip.hidden && activeTooltipIdx === idx) {
                tooltip.hidden = true;
                activeTooltipIdx = -1;
            } else {
                showTooltip(col);
            }
        });
        col.addEventListener('mouseleave', () => {
            if (tooltip) tooltip.hidden = true;
            activeTooltipIdx = -1;
        });
    });
}
