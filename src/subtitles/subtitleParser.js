// ==========================================================================
// UNIVERSAL SUBTITLE PARSER (SRT, VTT, ASS/SSA, SBV, SUB, LRC, TTML/DFXP, XML/SRV, SMI, JSON/JSON3, TXT)
// ==========================================================================
import { cleanCaptionNoise } from './aiClient.js';

export const SUPPORTED_SUBTITLE_EXTENSIONS = [
    '.srt', '.vtt', '.ass', '.ssa', '.sbv', '.sub',
    '.lrc', '.ttml', '.dfxp', '.xml', '.srv1', '.srv2', '.srv3',
    '.smi', '.sami', '.json', '.json3', '.txt'
];

export function decodeHtmlText(str) {
    return String(str || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/?(?:p|div|li|tr)>/gi, '\n')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/gi, ' ')
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
            const code = parseInt(hex, 16);
            return Number.isFinite(code) ? String.fromCodePoint(code) : '';
        })
        .replace(/&#(\d+);/g, (_, n) => {
            const code = parseInt(n, 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : '';
        });
}

function stripCueMarkup(str) {
    return decodeHtmlText(String(str || ''))
        .replace(/\{\\[^}]*\}/g, '') // ASS/SRT inline override tags {\an8}, {\i1}, etc.
        .replace(/<\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?>/g, '') // WebVTT/LRC inline timestamps
        .replace(/<\/?[a-zA-Z][^>]*>/g, '') // HTML / WebVTT <c> <v> <i> <b> tags
        .replace(/[ \t]+/g, ' ')
        .replace(/\s*\n\s*/g, '\n')
        .trim();
}

export function decodeSubtitleBuffer(buffer) {
    if (!buffer) return '';
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (bytes.length >= 2) {
        if (bytes[0] === 0xFF && bytes[1] === 0xFE) {
            return new TextDecoder('utf-16le').decode(bytes.subarray(2));
        }
        if (bytes[0] === 0xFE && bytes[1] === 0xFF) {
            return new TextDecoder('utf-16be').decode(bytes.subarray(2));
        }
    }
    if (bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
        return new TextDecoder('utf-8').decode(bytes.subarray(3));
    }
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (e) {
        try {
            return new TextDecoder('windows-1252').decode(bytes);
        } catch (e2) {
            return new TextDecoder('utf-8').decode(bytes);
        }
    }
}

/**
 * Parse flexible timestamp string -> milliseconds:
 * - "HH:MM:SS,mmm" / "HH:MM:SS.mmm" / "H:MM:SS.cc" / "MM:SS.mmm" / "MM:SS"
 * - "HH:MM:SS:ff" (frame-based TTML)
 * - "12.5s" / "1250ms" / "10000000t" (TTML ticks) / "1.5h" / "2m"
 */
export function parseFlexibleTimestampMs(raw, { tickRate = 10000000, frameRate = 25 } = {}) {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
        return Math.max(0, Math.round(raw));
    }
    const str = String(raw || '').trim();
    if (!str) return null;

    const tickMatch = str.match(/^([\d.]+)\s*t$/i);
    if (tickMatch) {
        return Math.max(0, Math.round((parseFloat(tickMatch[1]) / tickRate) * 1000));
    }
    const msMatch = str.match(/^([\d.]+)\s*ms$/i);
    if (msMatch) {
        return Math.max(0, Math.round(parseFloat(msMatch[1])));
    }
    const secMatch = str.match(/^([\d.]+)\s*s$/i);
    if (secMatch) {
        return Math.max(0, Math.round(parseFloat(secMatch[1]) * 1000));
    }
    const minMatch = str.match(/^([\d.]+)\s*m$/i);
    if (minMatch) {
        return Math.max(0, Math.round(parseFloat(minMatch[1]) * 60000));
    }
    const hrMatch = str.match(/^([\d.]+)\s*h$/i);
    if (hrMatch) {
        return Math.max(0, Math.round(parseFloat(hrMatch[1]) * 3600000));
    }

    // HH:MM:SS:FF (SMPTE frames)
    const frameTimeMatch = str.match(/^(\d+):(\d{1,2}):(\d{1,2}):(\d{1,3})$/);
    if (frameTimeMatch) {
        const h = parseInt(frameTimeMatch[1], 10);
        const m = parseInt(frameTimeMatch[2], 10);
        const s = parseInt(frameTimeMatch[3], 10);
        const f = parseInt(frameTimeMatch[4], 10);
        return Math.max(0, ((h * 3600 + m * 60 + s) * 1000) + Math.round((f / frameRate) * 1000));
    }

    // HH:MM:SS[,.]mmm | H:MM:SS[,.]cc | MM:SS[,.]mmm | MM:SS
    const hmsMatch = str.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,:](\d{1,6}))?$/);
    if (hmsMatch) {
        const h = hmsMatch[1] ? parseInt(hmsMatch[1], 10) : 0;
        const m = parseInt(hmsMatch[2], 10);
        const s = parseInt(hmsMatch[3], 10);
        let ms = 0;
        if (hmsMatch[4]) {
            const frac = hmsMatch[4].slice(0, 3);
            ms = parseInt(frac.padEnd(3, '0'), 10);
        }
        if (m >= 60 || s >= 60) return null;
        return Math.max(0, ((h * 3600 + m * 60 + s) * 1000) + ms);
    }

    if (/^\d+(?:\.\d+)?$/.test(str)) {
        // Bare seconds float (e.g. YouTube XML)
        return Math.max(0, Math.round(parseFloat(str) * 1000));
    }
    return null;
}

function finalizeCues(rawCues) {
    if (!Array.isArray(rawCues) || rawCues.length === 0) return [];
    const cleaned = [];
    for (const cue of rawCues) {
        const startMs = Math.max(0, Math.floor(Number(cue.startMs)));
        let endMs = Math.floor(Number(cue.endMs));
        if (!Number.isFinite(startMs)) continue;
        if (!Number.isFinite(endMs) || endMs <= startMs) {
            endMs = startMs + 3000;
        }
        const text = cleanCaptionNoise(String(cue.text ?? cue.origText ?? '').replace(/\n+/g, ' '));
        if (!text) continue;
        cleaned.push({ startMs, endMs, origText: text });
    }

    cleaned.sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
    const out = [];
    for (const cue of cleaned) {
        const prev = out[out.length - 1];
        if (!prev) {
            out.push(cue);
            continue;
        }
        // Merge simultaneous cues (common in .ass dual-speaker / karaoke lines)
        if (Math.abs(cue.startMs - prev.startMs) <= 120) {
            if (prev.origText !== cue.origText) {
                prev.origText = `${prev.origText} ${cue.origText}`.replace(/\s{2,}/g, ' ').trim();
            }
            prev.endMs = Math.max(prev.endMs, cue.endMs);
            continue;
        }
        if (prev.endMs > cue.startMs) {
            prev.endMs = cue.startMs;
        }
        out.push(cue);
    }
    return out;
}

function parseSrtOrVtt(normalized) {
    const lines = normalized.split('\n');
    const cues = [];
    let i = 0;

    // Skip WEBVTT header / STYLE / REGION / NOTE blocks
    while (i < lines.length) {
        const line = lines[i].trim();
        if (i === 0 && /^WEBVTT\b/i.test(line)) {
            while (i < lines.length && lines[i].trim() !== '') i++;
            i++;
            continue;
        }
        if (/^(STYLE|REGION|NOTE)\b/i.test(line)) {
            while (i < lines.length && lines[i].trim() !== '') i++;
            i++;
            continue;
        }

        const arrowMatch = line.match(/^((?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,6})?)\s*-->\s*((?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,6})?)(?:\s+.*)?$/);
        if (arrowMatch) {
            const startMs = parseFlexibleTimestampMs(arrowMatch[1]);
            const endMs = parseFlexibleTimestampMs(arrowMatch[2]);
            i++;
            const textLines = [];
            while (i < lines.length && lines[i].trim() !== '') {
                // Guard if next cue forgot blank line
                if (/^(?:(?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,6})?)\s*-->/.test(lines[i].trim())) break;
                textLines.push(lines[i]);
                i++;
            }
            const text = stripCueMarkup(textLines.join('\n'));
            if (startMs !== null && text) {
                cues.push({ startMs, endMs: endMs ?? startMs + 3000, text });
            }
            continue;
        }
        i++;
    }
    return cues;
}

function parseSbvOrSubViewer(normalized) {
    const lines = normalized.split('\n');
    const cues = [];
    let i = 0;
    const rangeRegex = /^(\d+:\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)\s*,\s*(\d+:\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)\s*$/;

    while (i < lines.length) {
        const line = lines[i].trim();
        const m = line.match(rangeRegex);
        if (m) {
            const startMs = parseFlexibleTimestampMs(m[1]);
            const endMs = parseFlexibleTimestampMs(m[2]);
            i++;
            const textLines = [];
            while (i < lines.length && lines[i].trim() !== '' && !rangeRegex.test(lines[i].trim())) {
                textLines.push(lines[i].replace(/\[br\]/gi, '\n'));
                i++;
            }
            const text = stripCueMarkup(textLines.join('\n'));
            if (startMs !== null && text) {
                cues.push({ startMs, endMs: endMs ?? startMs + 3000, text });
            }
            continue;
        }
        i++;
    }
    return cues;
}

function parseMicroDvd(normalized) {
    const lines = normalized.split('\n');
    let fps = 23.976;
    const cues = [];
    const mdvdRegex = /^\{(\d+)\}\{(\d*)\}(.*)$/;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        const m = line.match(mdvdRegex);
        if (!m) continue;
        const fStart = parseInt(m[1], 10);
        const fEnd = m[2] ? parseInt(m[2], 10) : fStart + Math.round(fps * 3);
        const body = m[3].trim();

        // Check FPS header like {1}{1}23.976 or {0}{0}25
        if (fStart <= 1 && fEnd <= 1 && /^\d+(?:[.,]\d+)?$/.test(body)) {
            const parsedFps = parseFloat(body.replace(',', '.'));
            if (parsedFps > 5 && parsedFps < 240) {
                fps = parsedFps;
                continue;
            }
        }
        const startMs = Math.round((fStart / fps) * 1000);
        const endMs = Math.round((Math.max(fStart + 1, fEnd) / fps) * 1000);
        const text = stripCueMarkup(
            body
                .replace(/\|/g, '\n')
                .replace(/\{[^}]*\}/g, '')
        );
        if (text) cues.push({ startMs, endMs, text });
    }
    return cues;
}

function parseAssOrSsa(normalized) {
    const lines = normalized.split('\n');
    let inEvents = false;
    let formatCols = ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'];
    const cues = [];

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(';')) continue;
        if (/^\[(.+)\]$/.test(line)) {
            inEvents = /^\[events\]$/i.test(line);
            continue;
        }
        if (!inEvents) continue;

        if (/^Format:/i.test(line)) {
            formatCols = line.slice(line.indexOf(':') + 1).split(',').map(c => c.trim().toLowerCase());
            continue;
        }
        if (/^Dialogue:/i.test(line)) {
            const payload = line.slice(line.indexOf(':') + 1).trim();
            const textIdx = formatCols.indexOf('text');
            const startIdx = formatCols.indexOf('start');
            const endIdx = formatCols.indexOf('end');
            const maxSplit = textIdx >= 0 ? textIdx : formatCols.length - 1;

            const parts = [];
            let cursor = 0;
            for (let k = 0; k < maxSplit; k++) {
                const comma = payload.indexOf(',', cursor);
                if (comma === -1) break;
                parts.push(payload.slice(cursor, comma).trim());
                cursor = comma + 1;
            }
            parts.push(payload.slice(cursor));

            const startMs = parseFlexibleTimestampMs(parts[startIdx >= 0 ? startIdx : 1]);
            const endMs = parseFlexibleTimestampMs(parts[endIdx >= 0 ? endIdx : 2]);
            let rawText = parts[textIdx >= 0 ? textIdx : parts.length - 1] || '';

            // Skip vector drawing commands like {\p1}m 0 0 l 100 100{\p0}
            if (/\{\\p[1-9]\d*\}/.test(rawText)) continue;

            rawText = rawText
                .replace(/\\N/g, '\n')
                .replace(/\\n/g, '\n')
                .replace(/\\h/g, ' ');
            const text = stripCueMarkup(rawText);
            if (startMs !== null && text) {
                cues.push({ startMs, endMs: endMs ?? startMs + 3000, text });
            }
        }
    }
    return cues;
}

function parseLrc(normalized) {
    const lines = normalized.split('\n');
    let offsetMs = 0;
    const rawEntries = [];
    const tagRegex = /\[(\d{1,3}:\d{2}(?:[.:]\d{1,3})?)\]/g;

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        const offMatch = line.match(/^\[offset\s*:\s*([+-]?\d+)\s*\]$/i);
        if (offMatch) {
            offsetMs = parseInt(offMatch[1], 10) || 0;
            continue;
        }
        const timestamps = [];
        let lastEnd = 0;
        let m;
        tagRegex.lastIndex = 0;
        while ((m = tagRegex.exec(line)) !== null) {
            const ms = parseFlexibleTimestampMs(m[1].replace(/:/g, (ch, idx, s) => (idx > 2 ? '.' : ch)));
            if (ms !== null) timestamps.push(ms);
            lastEnd = tagRegex.lastIndex;
        }
        if (timestamps.length === 0) continue;
        const lyric = stripCueMarkup(line.slice(lastEnd));
        if (!lyric) continue;
        for (const t of timestamps) {
            rawEntries.push({ startMs: Math.max(0, t + offsetMs), text: lyric });
        }
    }

    rawEntries.sort((a, b) => a.startMs - b.startMs);
    return rawEntries.map((entry, idx) => {
        const nextStart = rawEntries[idx + 1]?.startMs;
        const endMs = nextStart && nextStart > entry.startMs
            ? Math.min(entry.startMs + 8000, nextStart)
            : entry.startMs + 4000;
        return { startMs: entry.startMs, endMs, text: entry.text };
    });
}

function parseXmlOrTtmlOrSami(trimmed) {
    const cues = [];
    let m;

    // 1. YouTube XML: <text start="1.23" dur="2.5">...</text>
    const textRegex = /<text\b[^>]*\bstart=["']([\d.]+)["'](?:[^>]*\bdur=["']([\d.]+)["'])?[^>]*>([\s\S]*?)<\/text>/gi;
    while ((m = textRegex.exec(trimmed)) !== null) {
        const startMs = Math.round(parseFloat(m[1]) * 1000);
        const durMs = Math.round((parseFloat(m[2]) || 2.5) * 1000);
        const text = stripCueMarkup(m[3]);
        if (Number.isFinite(startMs) && text) cues.push({ startMs, endMs: startMs + durMs, text });
    }
    if (cues.length > 0) return cues;

    // 2. YouTube srv3: <p t="1230" d="2500">...</p>
    const srvRegex = /<p\b[^>]*\bt=["'](\d+)["'](?:[^>]*\bd=["'](\d+)["'])?[^>]*>([\s\S]*?)<\/p>/gi;
    while ((m = srvRegex.exec(trimmed)) !== null) {
        const startMs = parseInt(m[1], 10);
        const durMs = parseInt(m[2], 10) || 2500;
        const text = stripCueMarkup(m[3]);
        if (Number.isFinite(startMs) && text) cues.push({ startMs, endMs: startMs + durMs, text });
    }
    if (cues.length > 0) return cues;

    // 3. TTML / DFXP: <p begin="..." end="..." dur="...">...</p>
    const tickMatch = trimmed.match(/ttp:tickRate=["'](\d+)["']/i);
    const fpsMatch = trimmed.match(/ttp:frameRate=["'](\d+(?:\.\d+)?)["']/i);
    const opts = {
        tickRate: tickMatch ? parseInt(tickMatch[1], 10) : 10000000,
        frameRate: fpsMatch ? parseFloat(fpsMatch[1]) : 25
    };
    const ttmlRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    while ((m = ttmlRegex.exec(trimmed)) !== null) {
        const attrs = m[1];
        const beginMatch = attrs.match(/\bbegin=["']([^"']+)["']/i);
        if (!beginMatch) continue;
        const endMatch = attrs.match(/\bend=["']([^"']+)["']/i);
        const durMatch = attrs.match(/\bdur=["']([^"']+)["']/i);
        const startMs = parseFlexibleTimestampMs(beginMatch[1], opts);
        if (startMs === null) continue;
        let endMs = endMatch ? parseFlexibleTimestampMs(endMatch[1], opts) : null;
        if (endMs === null && durMatch) {
            const durMs = parseFlexibleTimestampMs(durMatch[1], opts);
            if (durMs !== null) endMs = startMs + durMs;
        }
        const text = stripCueMarkup(m[2]);
        if (text) cues.push({ startMs, endMs: endMs ?? startMs + 3000, text });
    }
    if (cues.length > 0) return cues;

    // 4. SAMI (.smi / .sami): <SYNC Start=1234>...
    const syncRegex = /<sync\b[^>]*start=["']?(\d+)["']?[^>]*>([\s\S]*?)(?=<sync\b|<\/body>|$)/gi;
    const samiRaw = [];
    while ((m = syncRegex.exec(trimmed)) !== null) {
        const startMs = parseInt(m[1], 10);
        const text = stripCueMarkup(m[2]);
        if (Number.isFinite(startMs)) {
            samiRaw.push({ startMs, text });
        }
    }
    for (let idx = 0; idx < samiRaw.length; idx++) {
        if (!samiRaw[idx].text) continue;
        const nextStart = samiRaw[idx + 1]?.startMs;
        const endMs = nextStart && nextStart > samiRaw[idx].startMs ? nextStart : samiRaw[idx].startMs + 3000;
        cues.push({ startMs: samiRaw[idx].startMs, endMs, text: samiRaw[idx].text });
    }
    return cues;
}

function parseJsonSubtitles(trimmed) {
    try {
        const parsed = JSON.parse(trimmed);
        // YouTube JSON3
        if (Array.isArray(parsed?.events)) {
            const out = [];
            for (const ev of parsed.events) {
                if (!Array.isArray(ev?.segs) || typeof ev.tStartMs !== 'number') continue;
                const text = stripCueMarkup(ev.segs.map(s => (typeof s?.utf8 === 'string' ? s.utf8 : '')).join(''));
                if (!text) continue;
                const startMs = Math.max(0, Math.floor(ev.tStartMs));
                const durMs = Math.max(500, Math.floor(ev.dDurationMs || 2500));
                out.push({ startMs, endMs: startMs + durMs, text });
            }
            return out;
        }
        // Generic cue array or { cues: [...] }
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.cues) ? parsed.cues : null);
        if (arr) {
            const out = [];
            for (const item of arr) {
                if (!item || typeof item !== 'object') continue;
                const rawStart = item.startMs ?? item.start ?? item.startTime ?? item.from;
                const rawEnd = item.endMs ?? item.end ?? item.endTime ?? item.to;
                const rawDur = item.durMs ?? item.dur ?? item.duration;
                let startMs = typeof rawStart === 'number'
                    ? (item.startMs !== undefined ? rawStart : (rawStart < 100000 && (item.start !== undefined || item.startTime !== undefined) ? rawStart * 1000 : rawStart))
                    : parseFlexibleTimestampMs(rawStart);
                if (startMs === null || !Number.isFinite(startMs)) continue;

                let endMs = rawEnd !== undefined
                    ? (typeof rawEnd === 'number'
                        ? (item.endMs !== undefined ? rawEnd : (rawEnd < 100000 && (item.end !== undefined || item.endTime !== undefined) ? rawEnd * 1000 : rawEnd))
                        : parseFlexibleTimestampMs(rawEnd))
                    : null;
                if (endMs === null && rawDur !== undefined) {
                    const dMs = typeof rawDur === 'number' ? (item.durMs !== undefined ? rawDur : rawDur * 1000) : parseFlexibleTimestampMs(rawDur);
                    if (dMs !== null) endMs = startMs + dMs;
                }
                const text = stripCueMarkup(item.transText || item.origText || item.text || item.content || '');
                if (text) out.push({ startMs, endMs: endMs ?? startMs + 3000, text });
            }
            return out;
        }
    } catch (e) {}
    return [];
}

function parseTimestampedTxt(normalized) {
    const lines = normalized.split('\n');
    const entries = [];
    const inlineTs = /^\[?((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]?(?:\s+[-–—:]?\s*|\t+)(.+)$/;
    const soloTs = /^\[?((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]?$/;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const mInline = line.match(inlineTs);
        if (mInline) {
            const startMs = parseFlexibleTimestampMs(mInline[1]);
            const text = stripCueMarkup(mInline[2]);
            if (startMs !== null && text) entries.push({ startMs, text });
            continue;
        }
        const mSolo = line.match(soloTs);
        if (mSolo) {
            const startMs = parseFlexibleTimestampMs(mSolo[1]);
            const textLines = [];
            let j = i + 1;
            while (j < lines.length && lines[j].trim() !== '' && !soloTs.test(lines[j].trim()) && !inlineTs.test(lines[j].trim())) {
                textLines.push(lines[j]);
                j++;
            }
            const text = stripCueMarkup(textLines.join('\n'));
            if (startMs !== null && text) {
                entries.push({ startMs, text });
                i = j - 1;
            }
        }
    }

    entries.sort((a, b) => a.startMs - b.startMs);
    return entries.map((entry, idx) => {
        const nextStart = entries[idx + 1]?.startMs;
        const endMs = nextStart && nextStart > entry.startMs
            ? Math.min(entry.startMs + 10000, nextStart)
            : entry.startMs + 4000;
        return { startMs: entry.startMs, endMs, text: entry.text };
    });
}

/**
 * Parse external subtitle file into normalized `{ startMs, endMs, origText }` cues.
 * Supports: SRT, VTT, ASS/SSA, SBV, SUB (SubViewer & MicroDVD), LRC, TTML/DFXP, XML/SRV, SMI/SAMI, JSON/JSON3, timestamped TXT.
 */
export function parseSubtitleFile(rawContent, filename = '') {
    if (!rawContent || typeof rawContent !== 'string') return [];
    const normalized = rawContent.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const trimmed = normalized.trim();
    if (!trimmed) return [];

    const ext = String(filename || '').trim().toLowerCase().split('.').pop();

    let rawCues = [];

    // 1. JSON / JSON3
    if (ext === 'json' || ext === 'json3' || trimmed.startsWith('{') || trimmed.startsWith('[')) {
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
            rawCues = parseJsonSubtitles(trimmed);
            if (rawCues.length > 0) return finalizeCues(rawCues);
        }
    }

    // 2. XML / TTML / DFXP / SRV / SAMI
    if (ext === 'xml' || ext === 'ttml' || ext === 'dfxp' || ext === 'srv1' || ext === 'srv2' || ext === 'srv3' || ext === 'smi' || ext === 'sami' || trimmed.startsWith('<')) {
        if (trimmed.includes('<')) {
            rawCues = parseXmlOrTtmlOrSami(trimmed);
            if (rawCues.length > 0) return finalizeCues(rawCues);
        }
    }

    // 3. ASS / SSA
    if (ext === 'ass' || ext === 'ssa' || /\[Script Info\]/i.test(trimmed) || /^Dialogue:/im.test(trimmed)) {
        rawCues = parseAssOrSsa(normalized);
        if (rawCues.length > 0) return finalizeCues(rawCues);
    }

    // 4. WebVTT / SRT (arrow timestamps)
    if (ext === 'srt' || ext === 'vtt' || /^WEBVTT\b/i.test(trimmed) || /-->/.test(trimmed)) {
        rawCues = parseSrtOrVtt(normalized);
        if (rawCues.length > 0) return finalizeCues(rawCues);
    }

    // 5. MicroDVD (.sub {start}{end}text)
    if (/^\{\d+\}\{\d*\}/m.test(trimmed)) {
        rawCues = parseMicroDvd(normalized);
        if (rawCues.length > 0) return finalizeCues(rawCues);
    }

    // 6. SBV / SubViewer 2.0
    if (ext === 'sbv' || ext === 'sub' || /^\d+:\d{1,2}:\d{1,2}[.,]\d{1,3}\s*,\s*\d+:\d{1,2}:\d{1,2}/m.test(trimmed)) {
        rawCues = parseSbvOrSubViewer(normalized);
        if (rawCues.length > 0) return finalizeCues(rawCues);
    }

    // 7. LRC (explicit .lrc or bracketed timestamps with sub-second precision [mm:ss.xx])
    if (ext === 'lrc' || /^\[\d{1,3}:\d{2}[.:]\d{1,3}\]/m.test(trimmed)) {
        rawCues = parseLrc(normalized);
        if (rawCues.length > 0) return finalizeCues(rawCues);
    }

    // 8. Timestamped TXT (e.g. YouTube transcript copy-paste)
    rawCues = parseTimestampedTxt(normalized);
    return finalizeCues(rawCues);
}
