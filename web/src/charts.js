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

export function renderTrafficChart(container, rows, mode, t) {
    if (!container) return;
    if (!Array.isArray(rows) || rows.length === 0) {
        container.innerHTML = `<div class="empty-note">${escapeXml(t('no_data'))}</div>`;
        return;
    }

    const width = 680;
    const height = 230;
    const padL = 38;
    const padR = 14;
    const padT = 18;
    const padB = 34;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    const series = rows.map((r) => {
        if (mode === 'monthly') {
            return {
                label: String(r.month || '').slice(2),
                fullLabel: r.month || '',
                primary: Number(r.mau) || 0,
                secondary: Number(r.total_sessions) || 0,
                extra: `Avg DAU: ${r.avg_dau || 0} • Peak: ${r.peak_dau || 0}`
            };
        }
        return {
            label: String(r.day || '').slice(5),
            fullLabel: r.day || '',
            primary: Number(r.active_users) || 0,
            secondary: Number(r.sessions) || 0,
            extra: `${t('guest_label')}: ${r.guest_users || 0} • ${t('yt_label')}: ${r.logged_users || 0}`
        };
    });

    const maxPrimary = Math.max(1, ...series.map(s => Math.max(s.primary, s.secondary)));
    const step = chartW / series.length;
    const barW = Math.max(8, Math.min(28, step * 0.46));

    // Horizontal gridlines (4 levels)
    let gridSvg = '';
    for (let i = 0; i <= 3; i++) {
        const ratio = i / 3;
        const y = padT + chartH - ratio * chartH;
        const tickVal = Math.round(maxPrimary * ratio);
        gridSvg += `
            <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" class="chart-grid" />
            <text x="${padL - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end" class="chart-axis">${tickVal}</text>
        `;
    }

    // Bars (primary DAU/MAU + subtle session accent bar / line)
    let barsSvg = '';
    const linePoints = [];
    const labelStride = Math.max(1, Math.ceil(series.length / 8));

    series.forEach((pt, idx) => {
        const cx = padL + idx * step + step / 2;
        const barH = Math.max(2, (pt.primary / maxPrimary) * chartH);
        const barY = padT + chartH - barH;
        const sessY = padT + chartH - (pt.secondary / maxPrimary) * chartH;
        linePoints.push(`${cx.toFixed(1)},${sessY.toFixed(1)}`);

        barsSvg += `
            <g class="chart-col" data-idx="${idx}">
                <rect x="${(cx - step / 2).toFixed(1)}" y="${padT}" width="${step.toFixed(1)}" height="${chartH}" fill="transparent" />
                <rect x="${(cx - barW / 2).toFixed(1)}" y="${barY.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="4" class="chart-bar" />
                <circle cx="${cx.toFixed(1)}" cy="${sessY.toFixed(1)}" r="3.2" class="chart-dot" />
                ${idx % labelStride === 0 || idx === series.length - 1
                    ? `<text x="${cx.toFixed(1)}" y="${height - 10}" text-anchor="middle" class="chart-axis">${escapeXml(pt.label)}</text>`
                    : ''}
            </g>
        `;
    });

    const polylineSvg = series.length > 1
        ? `<polyline points="${linePoints.join(' ')}" fill="none" class="chart-line" />`
        : '';

    container.innerHTML = `
        <div class="chart-wrap">
            <svg viewBox="0 0 ${width} ${height}" class="traffic-svg" role="img" aria-label="Traffic Chart">
                ${gridSvg}
                ${polylineSvg}
                ${barsSvg}
            </svg>
            <div class="chart-tooltip" id="chart-tooltip" hidden></div>
            <div class="chart-legend">
                <span><i class="legend-swatch bar"></i>${mode === 'monthly' ? 'MAU' : 'DAU'}</span>
                <span><i class="legend-swatch line"></i>${escapeXml(t('sessions_word'))}</span>
            </div>
        </div>
    `;

    const tooltip = container.querySelector('#chart-tooltip');
    container.querySelectorAll('.chart-col').forEach((col) => {
        col.addEventListener('mouseenter', () => {
            const idx = Number(col.getAttribute('data-idx'));
            const pt = series[idx];
            if (!pt || !tooltip) return;
            tooltip.hidden = false;
            tooltip.innerHTML = `
                <div class="tt-title">${escapeXml(pt.fullLabel)}</div>
                <div class="tt-val">${mode === 'monthly' ? 'MAU' : 'DAU'}: <b>${pt.primary}</b> • ${escapeXml(t('sessions_word'))}: <b>${pt.secondary}</b></div>
                <div class="tt-sub">${escapeXml(pt.extra)}</div>
            `;
        });
        col.addEventListener('mouseleave', () => {
            if (tooltip) tooltip.hidden = true;
        });
    });
}
