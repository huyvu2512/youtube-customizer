import { enforceApiGuards, readJsonBody, sendJson } from '../lib/http.js';
import { consumeRateLimit, isRecentDuplicate, clearRateLimitsForTest } from '../lib/rateLimit.js';

const GITHUB_OWNER = 'huyvu2512';
const GITHUB_REPO = 'youtube-customizer';
const REPORT_IP_WINDOW_MS = 10 * 60 * 1000;
const REPORT_IP_MAX = 5;
const REPORT_GLOBAL_WINDOW_MS = 60 * 60 * 1000;
const REPORT_GLOBAL_MAX = 20;

export function clearReportRateLimitForTest() {
    clearRateLimitsForTest();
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
    if (ghRes.status === 403 || ghRes.status === 422) {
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
    if (enforceApiGuards(req, res, { allowedMethod: 'POST', bucket: 'report_ip', windowMs: REPORT_IP_WINDOW_MS, max: REPORT_IP_MAX, checkOrigin: true })) return;

    const globalRate = consumeRateLimit('report_global', 'all', { windowMs: REPORT_GLOBAL_WINDOW_MS, max: REPORT_GLOBAL_MAX });
    if (!globalRate.allowed) {
        sendJson(res, 429, { ok: false, error: 'Report quota temporarily reached. Please try again later.' }, { retryAfterSec: globalRate.retryAfterSec });
        return;
    }

    let body;
    try {
        body = await readJsonBody(req, 16384);
    } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || 'Invalid JSON body' });
        return;
    }

    const dedupKey = `${String(body?.title || '').trim().toLowerCase().slice(0, 120)}::${String(body?.description || body?.body || '').trim().toLowerCase().slice(0, 200)}`;
    if (dedupKey !== '::' && isRecentDuplicate('report_dedup', dedupKey, { ttlMs: 10 * 60 * 1000, record: false })) {
        sendJson(res, 429, { ok: false, error: 'Duplicate report recently submitted.' }, { retryAfterSec: 60 });
        return;
    }

    try {
        const result = await createReportIssue(body, { token: process.env.GITHUB_TOKEN || '' });
        if (dedupKey !== '::' && result.status >= 200 && result.status < 300) {
            isRecentDuplicate('report_dedup', dedupKey, { ttlMs: 10 * 60 * 1000, record: true });
        }
        sendJson(res, result.status, result.payload);
    } catch (err) {
        sendJson(res, 500, { ok: false, error: 'Failed to submit report' });
    }
}
