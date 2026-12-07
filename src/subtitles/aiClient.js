// ==========================================================================
// AI CLIENT: CONTEXT-AWARE SUBTITLE TRANSLATION & AI TTS (GEMINI / OPENAI / CUSTOM)
// ==========================================================================
import { currentConfig } from '../core/config.js';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_CHAT_MODEL = 'gemini-2.5-flash';
const GEMINI_TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const OPENAI_API_BASE = 'https://api.openai.com/v1';
const OPENAI_CHAT_MODEL = 'gpt-4o-mini';
const OPENAI_TTS_MODEL = 'gpt-4o-mini-tts';

export const AI_PROVIDER_VOICES = {
    openai: [
        { id: 'ai:openai:coral', voice: 'coral', name: 'OpenAI Coral (Nữ AI)', engine: 'ai', provider: 'openai' },
        { id: 'ai:openai:marin', voice: 'marin', name: 'OpenAI Marin (Nữ AI)', engine: 'ai', provider: 'openai' },
        { id: 'ai:openai:nova', voice: 'nova', name: 'OpenAI Nova (Nữ AI)', engine: 'ai', provider: 'openai' },
        { id: 'ai:openai:cedar', voice: 'cedar', name: 'OpenAI Cedar (Nam AI)', engine: 'ai', provider: 'openai' },
        { id: 'ai:openai:onyx', voice: 'onyx', name: 'OpenAI Onyx (Nam AI)', engine: 'ai', provider: 'openai' }
    ],
    gemini: [
        { id: 'ai:gemini:Aoede', voice: 'Aoede', name: 'Gemini Aoede (Nữ AI)', engine: 'ai', provider: 'gemini' },
        { id: 'ai:gemini:Kore', voice: 'Kore', name: 'Gemini Kore (Nữ AI)', engine: 'ai', provider: 'gemini' },
        { id: 'ai:gemini:Puck', voice: 'Puck', name: 'Gemini Puck (Nam AI)', engine: 'ai', provider: 'gemini' },
        { id: 'ai:gemini:Charon', voice: 'Charon', name: 'Gemini Charon (Nam AI)', engine: 'ai', provider: 'gemini' }
    ],
    custom: [
        { id: 'ai:custom:alloy', voice: 'alloy', name: 'Custom AI (Alloy)', engine: 'ai', provider: 'custom' },
        { id: 'ai:custom:nova', voice: 'nova', name: 'Custom AI (Nova)', engine: 'ai', provider: 'custom' }
    ]
};

const LANG_NAME_MAP = {
    vi: 'Vietnamese',
    en: 'English',
    ja: 'Japanese',
    ko: 'Korean',
    'zh-CN': 'Simplified Chinese',
    'zh-TW': 'Traditional Chinese',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    pt: 'Portuguese',
    ru: 'Russian',
    th: 'Thai',
    id: 'Indonesian',
    hi: 'Hindi',
    it: 'Italian'
};

export function isAiConfigured(config = currentConfig) {
    const provider = config?.aiProvider || 'off';
    if (provider === 'off') return false;
    const key = String(config?.aiApiKey || '').trim();
    if (provider === 'custom') {
        const base = String(config?.aiCustomBaseUrl || '').trim();
        return Boolean(base);
    }
    return Boolean(key);
}

/**
 * Dọn sạch ký tự rác đặc trưng của phụ đề tự động YouTube:
 * - `>>`, `<<`, `>>>` (ký hiệu đổi người nói)
 * - `___`, `__` (từ bị che tiếng bíp)
 * - `[Music]`, `[Applause]`, `[âm nhạc]`, `[vỗ tay]`, `♪`
 */
export function cleanCaptionNoise(rawText) {
    let text = String(rawText || '');
    if (!text) return '';
    text = text
        .replace(/[\u266a\u266b\u266c\u2669]+/g, ' ')
        .replace(/<{2,}|>{2,}/g, ' ')
        .replace(/_{2,}/g, ' ')
        .replace(/\[(?:music|applause|laughter|cheering|âm nhạc|nhạc|vỗ tay|tiếng cười|hò reo|silence|im lặng)\]/gi, ' ')
        .replace(/^\s*[-–—•]+\s*/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    return text;
}

/**
 * Trích xuất hồ sơ bối cảnh video (0ms từ DOM / playerResponse) để AI hiểu ngữ cảnh thật sự.
 */
export function extractVideoContextPack(player) {
    const ctx = { title: '', author: '', description: '', isLive: false };
    try {
        const resp =
            (player && typeof player.getPlayerResponse === 'function' ? player.getPlayerResponse() : null) ||
            (typeof window !== 'undefined' ? window.ytInitialPlayerResponse : null);
        const details = resp?.videoDetails;
        if (details) {
            ctx.title = String(details.title || '').trim();
            ctx.author = String(details.author || '').trim();
            ctx.description = String(details.shortDescription || '').replace(/\s+/g, ' ').trim().slice(0, 360);
            ctx.isLive = Boolean(details.isLiveContent || details.isLive);
        }
    } catch (e) {}

    if (!ctx.title && typeof document !== 'undefined') {
        ctx.title = String(document.title || '').replace(/\s*-\s*YouTube\s*$/i, '').trim();
    }
    return ctx;
}

function buildSubtitleTranslationPrompts({ batch, prevContextLines, videoContext, targetLang }) {
    const targetName = LANG_NAME_MAP[targetLang] || targetLang || 'Vietnamese';
    const systemPrompt = [
        `You are a professional YouTube subtitle translator translating into natural, idiomatic ${targetName}.`,
        'Rules:',
        '1. Use the video context and previous lines to keep pronouns, speaker tone, slang, names, and terminology consistent.',
        '2. Translate naturally like a human subtitler (concise, fluent, never word-for-word robotic).',
        '3. Remove YouTube ASR noise/artifacts such as ">>", "<<", "___", stray symbols, or filler tags.',
        '4. Preserve the exact number of items and their original index "i". Never merge or skip items.',
        '5. Return STRICT JSON only: {"translations":[{"i":0,"t":"..."}, ...]}'
    ].join('\n');

    const ctxParts = [];
    if (videoContext?.title) ctxParts.push(`Video title: ${videoContext.title}`);
    if (videoContext?.author) ctxParts.push(`Channel: ${videoContext.author}`);
    if (videoContext?.isLive) ctxParts.push('Format: Livestream');
    if (videoContext?.description) ctxParts.push(`Description: ${videoContext.description}`);
    if (Array.isArray(prevContextLines) && prevContextLines.length > 0) {
        ctxParts.push(`Recent translated lines for continuity:\n${prevContextLines.slice(-4).join('\n')}`);
    }

    const payloadItems = batch.map((item, localIdx) => ({
        i: localIdx,
        text: item.text
    }));

    const userPrompt = [
        ctxParts.length > 0 ? `CONTEXT:\n${ctxParts.join('\n')}\n` : '',
        `Translate these ${payloadItems.length} subtitle lines to ${targetName}:`,
        JSON.stringify(payloadItems)
    ].filter(Boolean).join('\n');

    return { systemPrompt, userPrompt };
}

export function parseAiTranslationResponse(rawContent, batch) {
    const text = String(rawContent || '').trim();
    if (!text) return null;

    // 1. Try strict JSON parsing (strip markdown code fences if present)
    const unfenced = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try {
        const parsed = JSON.parse(unfenced);
        const arr = Array.isArray(parsed)
            ? parsed
            : (Array.isArray(parsed?.translations) ? parsed.translations : null);
        if (arr && arr.length === batch.length) {
            const byLocalIdx = new Map();
            for (let k = 0; k < arr.length; k++) {
                const entry = arr[k];
                if (typeof entry === 'string') {
                    byLocalIdx.set(k, entry);
                } else if (entry && typeof entry === 'object') {
                    const idxKey = typeof entry.i === 'number' ? entry.i : k;
                    const transVal = typeof entry.t === 'string' ? entry.t : (typeof entry.text === 'string' ? entry.text : '');
                    byLocalIdx.set(idxKey, transVal);
                }
            }
            if (byLocalIdx.size === batch.length) {
                return batch.map((item, localIdx) => ({
                    index: item.index,
                    transText: cleanCaptionNoise(byLocalIdx.get(localIdx) || '') || item.text
                }));
            }
        }
    } catch (e) {}

    // 2. Fallback: line-by-line match if exact count matches
    const lines = unfenced.split(/\r?\n/).map(l => l.replace(/^\s*\[?\d+\]?\s*[:.-]\s*/, '').trim()).filter(Boolean);
    if (lines.length === batch.length) {
        return batch.map((item, localIdx) => ({
            index: item.index,
            transText: cleanCaptionNoise(lines[localIdx]) || item.text
        }));
    }

    return null;
}

function normalizeCustomBaseUrl(rawUrl) {
    return String(rawUrl || '').trim().replace(/\/+$/, '');
}

async function callGeminiChat(systemPrompt, userPrompt, apiKey, signal) {
    const url = `${GEMINI_API_BASE}/models/${GEMINI_CHAT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
                temperature: 0.25,
                responseMimeType: 'application/json'
            }
        }),
        signal
    });
    if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Gemini HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`);
    }
    const json = await res.json();
    return json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function callOpenAiCompatibleChat({ baseUrl, model, apiKey, systemPrompt, userPrompt, useJsonMode, signal }) {
    const headers = { 'content-type': 'application/json' };
    if (apiKey) headers.authorization = `Bearer ${apiKey}`;

    const body = {
        model,
        temperature: 0.25,
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ]
    };
    if (useJsonMode) {
        body.response_format = { type: 'json_object' };
    }

    const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal
    });
    if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`AI HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`);
    }
    const json = await res.json();
    return json?.choices?.[0]?.message?.content || '';
}

export async function translateBatchWithAI({
    batch,
    prevContextLines = [],
    videoContext = null,
    targetLang = 'vi',
    config = currentConfig,
    signal
}) {
    if (!isAiConfigured(config)) {
        throw new Error('AI API not configured');
    }
    const provider = config.aiProvider;
    const apiKey = String(config.aiApiKey || '').trim();
    const { systemPrompt, userPrompt } = buildSubtitleTranslationPrompts({
        batch,
        prevContextLines,
        videoContext,
        targetLang
    });

    let rawContent = '';
    if (provider === 'gemini') {
        rawContent = await callGeminiChat(systemPrompt, userPrompt, apiKey, signal);
    } else if (provider === 'openai') {
        rawContent = await callOpenAiCompatibleChat({
            baseUrl: OPENAI_API_BASE,
            model: OPENAI_CHAT_MODEL,
            apiKey,
            systemPrompt,
            userPrompt,
            useJsonMode: true,
            signal
        });
    } else if (provider === 'custom') {
        const baseUrl = normalizeCustomBaseUrl(config.aiCustomBaseUrl);
        const model = String(config.aiCustomModel || '').trim() || OPENAI_CHAT_MODEL;
        rawContent = await callOpenAiCompatibleChat({
            baseUrl,
            model,
            apiKey,
            systemPrompt,
            userPrompt,
            useJsonMode: false,
            signal
        });
    } else {
        throw new Error('Unsupported AI provider');
    }

    const parsed = parseAiTranslationResponse(rawContent, batch);
    if (!parsed) {
        throw new Error('AI returned malformed translation JSON');
    }
    return parsed;
}

/** Chuyển dữ liệu PCM 16-bit mono (Gemini TTS audio/L16) sang WAV Blob để <audio> phát ngay. */
export function pcmBase64ToWavBlob(b64, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
    const bin = atob(b64);
    const dataLen = bin.length;
    const buffer = new ArrayBuffer(44 + dataLen);
    const view = new DataView(buffer);
    const writeStr = (offset, s) => {
        for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
    view.setUint16(32, numChannels * (bitsPerSample / 8), true);
    view.setUint16(34, bitsPerSample, true);
    writeStr(36, 'data');
    view.setUint32(40, dataLen, true);

    const out = new Uint8Array(buffer, 44);
    for (let i = 0; i < dataLen; i++) out[i] = bin.charCodeAt(i);
    return new Blob([buffer], { type: 'audio/wav' });
}

export async function fetchAiTtsBlob({ text, voice, provider, config = currentConfig }) {
    if (!isAiConfigured(config)) return null;
    const activeProvider = provider || config.aiProvider;
    const apiKey = String(config.aiApiKey || '').trim();

    if (activeProvider === 'openai' || activeProvider === 'custom') {
        const baseUrl = activeProvider === 'custom'
            ? normalizeCustomBaseUrl(config.aiCustomBaseUrl)
            : OPENAI_API_BASE;
        const headers = { 'content-type': 'application/json' };
        if (apiKey) headers.authorization = `Bearer ${apiKey}`;

        const res = await fetch(`${baseUrl}/audio/speech`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                model: activeProvider === 'openai' ? OPENAI_TTS_MODEL : 'tts-1',
                input: text,
                voice: voice || 'coral',
                response_format: 'mp3'
            })
        });
        if (!res.ok) return null;
        return await res.blob();
    }

    if (activeProvider === 'gemini') {
        const url = `${GEMINI_API_BASE}/models/${GEMINI_TTS_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text }] }],
                generationConfig: {
                    responseModalities: ['AUDIO'],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: voice || 'Aoede' }
                        }
                    }
                }
            })
        });
        if (!res.ok) return null;
        const json = await res.json();
        const inline = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (!inline?.data) return null;

        const mime = String(inline.mimeType || '').toLowerCase();
        if (mime.includes('l16') || mime.includes('pcm')) {
            const rateMatch = mime.match(/rate=(\d+)/);
            const rate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
            return pcmBase64ToWavBlob(inline.data, rate);
        }
        const bin = atob(inline.data);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Blob([bytes], { type: inline.mimeType || 'audio/mpeg' });
    }

    return null;
}

export async function testAiConnection(config = currentConfig) {
    if (!isAiConfigured(config)) {
        return { ok: false, error: 'Chưa nhập API Key' };
    }
    try {
        const provider = config.aiProvider;
        const apiKey = String(config.aiApiKey || '').trim();
        if (provider === 'gemini') {
            await callGeminiChat('Reply with JSON {"ok":true}', 'Ping', apiKey);
            return { ok: true, model: GEMINI_CHAT_MODEL };
        }
        if (provider === 'openai') {
            await callOpenAiCompatibleChat({
                baseUrl: OPENAI_API_BASE,
                model: OPENAI_CHAT_MODEL,
                apiKey,
                systemPrompt: 'Reply with JSON {"ok":true}',
                userPrompt: 'Ping',
                useJsonMode: true
            });
            return { ok: true, model: OPENAI_CHAT_MODEL };
        }
        if (provider === 'custom') {
            const baseUrl = normalizeCustomBaseUrl(config.aiCustomBaseUrl);
            const model = String(config.aiCustomModel || '').trim() || OPENAI_CHAT_MODEL;
            await callOpenAiCompatibleChat({
                baseUrl,
                model,
                apiKey,
                systemPrompt: 'Reply OK',
                userPrompt: 'Ping',
                useJsonMode: false
            });
            return { ok: true, model };
        }
        return { ok: false, error: 'Nhà cung cấp không hợp lệ' };
    } catch (err) {
        return { ok: false, error: err?.message || 'Lỗi kết nối' };
    }
}
