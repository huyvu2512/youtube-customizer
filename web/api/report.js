import { handlePreflight, readJsonBody, sendJson } from '../lib/http.js';

const GITHUB_OWNER = 'huyvu2512';
const GITHUB_REPO = 'youtube-customizer';
const REPORT_WINDOW_MS = 10 * 60 * 1000;
const REPORT_MAX_PER_WINDOW = 5;

const ipWindowMap = new Map();

export function clearReportRateLimitForTest() {
    ipWindowMap.clear();
}

function getClientIp(req) {
    const fwd = req?.headers?.['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) {
        return fwd.split(',')[0].trim();
    }
    const real = req?.headers?.['x-real-ip'];
    if (typeof real === 'string' && real.trim()) {
        return real.trim();
    }
    return req?.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip, nowMs = Date.now()) {
    const key = String(ip || 'unknown');
    const prev = ipWindowMap.get(key) || [];
    const active = prev.filter((ts) => nowMs - ts < REPORT_WINDOW_MS);
    if (active.length >= REPORT_MAX_PER_WINDOW) {
        ipWindowMap.set(key, active);
        return false;
    }
    active.push(nowMs);
    ipWindowMap.set(key, active);
    if (ipWindowMap.size > 500) {
        for (const [k, stamps] of ipWindowMap.entries()) {
            if (!stamps.some((ts) => nowMs - ts < REPORT_WINDOW_MS)) {
                ipWindowMap.delete(k);
            }
        }
    }
    return true;
}

export function buildIssueBody(payload = {}) {
    const rawBody = typeof payload.body === 'string' ? payload.body.trim().slice(0, 4000) : '';
    const desc = typeof payload.description === 'string' ? payload.description.trim().slice(0, 4000) : '';
    if (rawBody && !desc) return rawBody;

    const contact = typeof payload.contact === 'string' && payload.contact.trim()
        ? payload.contact.trim().slice(0, 120)
        : 'Anonymous';
    const appVersion = typeof payload.appVersion === 'string' && payload.appVersion.trim()
        ? payload.appVersion.trim().slice(0, 24)
        : '';
    const platform = typeof payload.platform === 'string' && payload.platform.trim()
        ? payload.platform.trim().slice(0, 64)
        : '';
    const pagePath = typeof payload.pagePath === 'string' && payload.pagePath.trim()
        ? payload.pagePath.trim().slice(0, 160)
        : '';

    const meta = [`- **Contact:** ${contact}`];
    if (appVersion) meta.push(`- **Version:** v${appVersion}`);
    if (platform) meta.push(`- **Browser:** ${platform}`);
    if (pagePath) meta.push(`- **Page:** \`${pagePath}\``);

    return `${desc || '(No details provided)'}\n\n---\n${meta.join('\n')}`;
}

export async function createReportIssue(payload = {}, { token = '', fetchImpl = fetch } = {}) {
    const authToken = String(token || '').trim();
    if (!authToken) {
        return { status: 500, payload: { ok: false, error: 'Missing GITHUB_TOKEN' } };
    }

    const cleanTitle = String(payload?.title || '').trim().slice(0, 120);
    const hasDesc = typeof payload?.description === 'string' && payload.description.trim().length > 0;
    const hasRawBody = typeof payload?.body === 'string' && payload.body.trim().length > 0;

    if (!cleanTitle && !hasDesc && !hasRawBody) {
        return { status: 400, payload: { ok: false, error: 'Empty report' } };
    }

    const issueTitle = cleanTitle || 'User Feedback';
    const issueBody = buildIssueBody(payload);
    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/issues`;
    const headers = {
        Authorization: `Bearer ${authToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'youtube-customizer-report',
        'Content-Type': 'application/json'
    };

    const postIssue = (includeLabels) => fetchImpl(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            title: issueTitle,
            body: issueBody,
            ...(includeLabels ? { labels: ['user-report'] } : {})
        })
    });

    let ghRes = await postIssue(true);
    if (ghRes.status === 422) {
        ghRes = await postIssue(false);
    }

    if (!ghRes.ok) {
        let message = `GitHub API error (${ghRes.status})`;
        try {
            const errJson = await ghRes.json();
            if (errJson?.message) message = errJson.message;
        } catch (e) {}
        return { status: ghRes.status >= 400 ? ghRes.status : 502, payload: { ok: false, error: message } };
    }

    const issue = await ghRes.json();
    return {
        status: 201,
        payload: {
            ok: true,
            number: issue.number || null,
            url: issue.html_url || null
        }
    };
}

export default async function handler(req, res) {
    if (handlePreflight(req, res, 'POST')) return;

    if (!checkRateLimit(getClientIp(req))) {
        sendJson(res, 429, { ok: false, error: 'Too many reports. Please try again later.' });
        return;
    }

    let body;
    try {
        body = await readJsonBody(req, 16384);
    } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || 'Invalid JSON body' });
        return;
    }

    try {
        const result = await createReportIssue(body, { token: process.env.GITHUB_TOKEN || '' });
        sendJson(res, result.status, result.payload);
    } catch (err) {
        sendJson(res, 500, { ok: false, error: 'Failed to submit report' });
    }
}
