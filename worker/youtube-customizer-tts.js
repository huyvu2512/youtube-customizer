// ============================================================================
// YOUTUBE CUSTOMIZER — MICROSOFT EDGE NEURAL TTS CLOUDFLARE WORKER
// Deployed at: https://youtube-customizer.quanghuy25121995.workers.dev
// Supports: GET /tts?text=...&voice=vi-VN-HoaiMyNeural  |  POST /v1/audio/speech  |  GET /voices
// ============================================================================

const BASE_HOST = 'speech.platform.bing.com/consumer/speech/synthesize/readaloud';
const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const CHROMIUM_MAJOR = '143';
const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;
const WIN_EPOCH = 11644473600;

const SHA256_INITIAL = [
    0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A,
    0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19
];
const SHA256_STATE = [
    0xFD9FBEA2, 0x91243CE7, 0xBE499094, 0xCD2E1E0A,
    0x6C006F49, 0x04BD35AB, 0xFEB0A7E4, 0x03EFFBD2
];
const SHA256_SCHEDULE = [
    0xEB24BF9E, 0x1558691F, 0xA0C09EE2, 0x0CFA32BA,
    0xA622EE8C, 0xD1DD9491, 0xC0DD25A0, 0xF9E70AB6,
    0xF0C31573, 0x7058CE4E, 0x7188E606, 0x00E5AB33,
    0xD258B060, 0x72766564
];
const SHA256_ROUND_CONSTANTS = [
    0x428A2F98, 0x71374491, 0xB5C0FBCF, 0xE9B5DBA5, 0x3956C25B, 0x59F111F1, 0x923F82A4, 0xAB1C5ED5,
    0xD807AA98, 0x12835B01, 0x243185BE, 0x550C7DC3, 0x72BE5D74, 0x80DEB1FE, 0x9BDC06A7, 0xC19BF174,
    0xE49B69C1, 0xEFBE4786, 0x0FC19DC6, 0x240CA1CC, 0x2DE92C6F, 0x4A7484AA, 0x5CB0A9DC, 0x76F988DA,
    0x983E5152, 0xA831C66D, 0xB00327C8, 0xBF597FC7, 0xC6E00BF3, 0xD5A79147, 0x06CA6351, 0x14292967,
    0x27B70A85, 0x2E1B2138, 0x4D2C6DFC, 0x53380D13, 0x650A7354, 0x766A0ABB, 0x81C2C92E, 0x92722C85,
    0xA2BFE8A1, 0xA81A664B, 0xC24B8B70, 0xC76C51A3, 0xD192E819, 0xD6990624, 0xF40E3585, 0x106AA070,
    0x19A4C116, 0x1E376C08, 0x2748774C, 0x34B0BCB5, 0x391C0CB3, 0x4ED8AA4A, 0x5B9CCA4F, 0x682E6FF3,
    0x748F82EE, 0x78A5636F, 0x84C87814, 0x8CC70208, 0x90BEFFFA, 0xA4506CEB, 0xBEF9A3F7, 0xC67178F2
];
const SHA256_ADJUSTMENT = 0xC9DC06A7;
const SHA256_BLOCK_CONSTANTS = [
    ...SHA256_ROUND_CONSTANTS.slice(0, 14),
    SHA256_ADJUSTMENT,
    ...SHA256_ROUND_CONSTANTS.slice(15)
];
const SHA256_SIGMA0_ADJ = 0x059C0B80;
const SHA256_SIGMA1_ADJ = 0x000B92C0;

const CS64_COEFFS = [
    [0xE82E91B1, 0xB32700D0], [0x44DE24C6, 0x88DFF51D], [0x3BEB65BC, 0x29514038],
    [0xC89C5933, 0xB328CBDF], [0x8D1EC211, 0xD405B4D5], [0x314EF5D5, 0x26E55F3C],
    [0xE92491B1, 0x607801C6], [0xF0A5B9D5, 0x82B2C1FB], [0x06064CF3, 0xFA51A3DA],
    [0xDA79FA60, 0x207CC464], [0xBED20560, 0x3C3C74F3], [0x89F9C9F8, 0xD2D14B61],
    [0x35FA38C6, 0xBB04A2C1], [0xCB49E3C6, 0xC5626167]
];
const CS64_FACTOR = 0x82893933;
const CS64_ADJ0 = 0xF2F90B1A;
const CS64_ADJ1 = 0x0B1A0000;

const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
const rol16 = (x) => (((x << 16) | (x >>> 16)) >>> 0);
const sigma0 = (x) => (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3)) >>> 0;
const sigma1 = (x) => (rotr(x, 17) ^ rotr(x, 19) ^ (x >>> 10)) >>> 0;
const Sigma0 = (x) => (rotr(x, 2) ^ rotr(x, 13) ^ rotr(x, 22)) >>> 0;
const Sigma1 = (x) => (rotr(x, 6) ^ rotr(x, 11) ^ rotr(x, 25)) >>> 0;

function sha256Rounds(state, words, firstRound = 0) {
    let [a, b, c, d, e, f, g, h] = state;
    const K = firstRound === 14 ? SHA256_BLOCK_CONSTANTS : SHA256_ROUND_CONSTANTS;
    for (let i = firstRound; i < 64; i++) {
        const ch = (g ^ (e & (f ^ g))) >>> 0;
        const maj = ((a & b) | (c & (a | b))) >>> 0;
        const t1 = (h + Sigma1(e) + ch + K[i] + words[i]) >>> 0;
        const t2 = (Sigma0(a) + maj) >>> 0;
        h = g; g = f; f = e;
        e = (d + t1) >>> 0;
        d = c; c = b; b = a;
        a = (t1 + t2) >>> 0;
    }
    return [a, b, c, d, e, f, g, h];
}

function expandSha256(words, firstWord = 16) {
    for (let i = firstWord; i < 64; i++) {
        words[i] = (sigma1(words[i - 2]) + words[i - 7] + sigma0(words[i - 15]) + words[i - 16]) >>> 0;
    }
}

function sha256Init(first7) {
    const words = new Array(64).fill(0);
    words[14] = ((first7[0] << 16) | (first7[1] << 8) | first7[2]) >>> 0;
    words[15] = ((first7[3] << 24) | (first7[4] << 16) | (first7[5] << 8) | first7[6]) >>> 0;
    for (let i = 16; i < 30; i++) {
        let v = SHA256_SCHEDULE[i - 16];
        if (i - 2 >= 14) {
            const s1 = sigma1(words[i - 2]);
            v = (v + (i === 16 ? ((s1 ^ SHA256_SIGMA1_ADJ) >>> 0) : s1)) >>> 0;
        }
        if (i - 7 >= 14) v = (v + words[i - 7]) >>> 0;
        if (i - 15 >= 14) {
            const s0 = sigma0(words[i - 15]);
            v = (v + (i === 29 ? ((s0 ^ SHA256_SIGMA0_ADJ) >>> 0) : s0)) >>> 0;
        }
        words[i] = v >>> 0;
    }
    words[30] = (sigma1(words[28]) + words[23] + sigma0(words[15]) + words[14] + SHA256_ADJUSTMENT - SHA256_ROUND_CONSTANTS[14]) >>> 0;
    expandSha256(words, 31);
    const working = sha256Rounds(SHA256_STATE, words, 14);
    return SHA256_INITIAL.map((x, idx) => (x + working[idx]) >>> 0);
}

function sha256TokenDigest(data) {
    const totalLen = 57 + data.length;
    const rest = data.slice(7);
    const padZeros = (55 - (totalLen % 64) + 64) % 64;
    const padded = new Uint8Array(rest.length + 1 + padZeros + 8);
    padded.set(rest, 0);
    padded[rest.length] = 0x80;
    const bitLen = BigInt(totalLen) * 8n;
    const dv = new DataView(padded.buffer);
    dv.setBigUint64(padded.length - 8, bitLen, false);

    let state = sha256Init(data.slice(0, 7));
    for (let off = 0; off < padded.length; off += 64) {
        const words = new Array(64);
        for (let i = 0; i < 16; i++) words[i] = dv.getUint32(off + i * 4, false);
        expandSha256(words, 16);
        const working = sha256Rounds(state, words, 0);
        state = state.map((x, idx) => (x + working[idx]) >>> 0);
    }
    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) outView.setUint32(i * 4, state[i], false);
    return out;
}

function cs64Digest(data, digest) {
    const dv = new DataView(digest.buffer);
    const keyA = (dv.getUint32(0, true) | 1) >>> 0;
    const keyB = (dv.getUint32(4, true) | 1) >>> 0;
    const facA = Math.imul(keyA, CS64_FACTOR) >>> 0;
    const facB = Math.imul(keyB, CS64_FACTOR) >>> 0;

    const terms = [];
    const offsets = [];
    for (let i = 0; i < CS64_COEFFS.length; i++) {
        terms.push(Math.imul(CS64_COEFFS[i][0], i % 2 === 0 ? facA : facB) >>> 0);
        offsets.push(CS64_COEFFS[i][1] >>> 0);
    }

    const withZero = new Uint8Array(data.length + 1);
    withZero[0] = 0;
    withZero.set(data, 1);
    const padLen = (4 - (withZero.length % 4)) % 4;
    const aligned = new Uint8Array(withZero.length + padLen);
    aligned.set(withZero, 0);
    const adv = new DataView(aligned.buffer);
    const words = [];
    for (let i = 0; i < aligned.length; i += 4) words.push(adv.getUint32(i, true));
    if (words.length % 2 === 1) words.push(0);

    for (let i = 0; i < words.length; i++) {
        const w = words[i];
        let term = Math.imul(w, i % 2 === 0 ? keyA : keyB) >>> 0;
        let off = Math.imul(rol16(w), i % 2 === 0 ? 0xEF0569FB : 0xC31713DB) >>> 0;
        if (i === 0) {
            term = (term + Math.imul(CS64_ADJ0, facA)) >>> 0;
            off = (off + CS64_ADJ1) >>> 0;
        }
        terms.push(term);
        offsets.push(off);
    }

    let swapAcc = 0, swapLast = 0, state = 0, acc = 0;
    for (let i = 0; i < terms.length; i += 2) {
        const x = terms[i], y = terms[i + 1];
        let t = rol16((offsets[i] + x) >>> 0);
        let q = Math.imul(t, 0x76F50F34) >>> 0;
        swapAcc = (swapAcc + ((Math.imul(rol16(q), 0xC3EFEA97) + q) >>> 0)) >>> 0;

        t = rol16((offsets[i + 1] + y) >>> 0);
        q = Math.imul(t, 0x1881CE3C) >>> 0;
        swapLast = (Math.imul(rol16(q), 0x35BD1EC9) + q) >>> 0;
        swapAcc = (swapAcc + swapLast) >>> 0;

        state = (Math.imul(state, keyA) + x) >>> 0;
        state = Math.imul(rol16(state), 0xCF98B111) >>> 0;
        state = Math.imul(rol16(state), 0x87085B9F) >>> 0;
        state = Math.imul(rol16(state), 0x12CEB96D) >>> 0;
        state = Math.imul(rol16(state), 0x257E1D83) >>> 0;
        acc = (acc + state) >>> 0;

        t = (Math.imul(state, keyB) + y) >>> 0;
        t = Math.imul(rol16(t), 0xA27416F5) >>> 0;
        t = Math.imul(rol16(t), 0xD38396FF) >>> 0;
        state = Math.imul(rol16(Math.imul(rol16(t), 0x7C932B89) >>> 0), 0xBFA49F69) >>> 0;
        acc = (acc + state) >>> 0;
    }

    const out = new Uint8Array(8);
    const ov = new DataView(out.buffer);
    ov.setUint32(0, (swapLast ^ state) >>> 0, true);
    ov.setUint32(4, (swapAcc ^ acc) >>> 0, true);
    return out;
}

function toHexUpper(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, '0');
    return s.toUpperCase();
}

function generateSecMsGecV2() {
    let sec = Math.floor(Date.now() / 1000) + WIN_EPOCH;
    sec -= sec % 300;
    const ticks = BigInt(sec) * 10000000n;
    const str = `${ticks.toString()}${TRUSTED_CLIENT_TOKEN}`;
    const data = new TextEncoder().encode(str);
    const digest = sha256TokenDigest(data);
    const cs64 = cs64Digest(data, digest);
    return `${toHexUpper(cs64)}-${toHexUpper(digest)}`;
}

function randomHex16() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return toHexUpper(arr);
}

function escapeXml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function corsHeaders(extra = {}) {
    return {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        ...extra
    };
}

function formatVoiceFullName(voice) {
    const v = String(voice || 'vi-VN-HoaiMyNeural').trim();
    if (v.startsWith('Microsoft Server Speech')) return v;
    const m = v.match(/^([a-z]{2,3}-[A-Z]{2,4}(?:-[A-Za-z]+)?)-([A-Za-z0-9]+)$/);
    if (m) {
        return `Microsoft Server Speech Text to Speech Voice (${m[1]}, ${m[2]})`;
    }
    return v;
}

function edgeDateString() {
    const d = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const pad = (n) => String(n).padStart(2, '0');
    return `${days[d.getUTCDay()]} ${months[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} GMT+0000 (Coordinated Universal Time)`;
}

async function synthesizeEdgeTts(text, voice = 'vi-VN-HoaiMyNeural', rate = '+0%', pitch = '+0Hz') {
    const connId = randomHex16().toLowerCase();
    const gec = generateSecMsGecV2();
    const url = `https://${BASE_HOST}/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}&ConnectionId=${connId}&Sec-MS-GEC=${gec}&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}`;

    const resp = await fetch(url, {
        headers: {
            Upgrade: 'websocket',
            Pragma: 'no-cache',
            'Cache-Control': 'no-cache',
            Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
            'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR}.0.0.0`,
            'Accept-Language': 'en-US,en;q=0.9',
            Cookie: `muid=${randomHex16()};`
        }
    });

    const ws = resp.webSocket;
    if (!ws) {
        throw new Error(`Upstream WebSocket failed: HTTP ${resp.status}`);
    }
    ws.accept();
    try { ws.binaryType = 'arraybuffer'; } catch (e) {}

    const CRLF = '\r\n';
    const ts = edgeDateString();
    const configMsg =
        `X-Timestamp:${ts}${CRLF}` +
        `Content-Type:application/json; charset=utf-8${CRLF}` +
        `Path:speech.config${CRLF}${CRLF}` +
        `{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"true","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}${CRLF}`;

    const safeRate = /^[+-]?\d+%$/.test(rate) ? rate : '+0%';
    const safePitch = /^[+-]?\d+Hz$/i.test(pitch) ? pitch : '+0Hz';
    const fullVoice = formatVoiceFullName(voice);
    const ssml =
        `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>` +
        `<voice name='${escapeXml(fullVoice)}'>` +
        `<prosody pitch='${safePitch}' rate='${safeRate}' volume='+0%'>${escapeXml(text)}</prosody>` +
        `</voice></speak>`;

    const ssmlMsg =
        `X-RequestId:${connId}${CRLF}` +
        `Content-Type:application/ssml+xml${CRLF}` +
        `X-Timestamp:${ts}Z${CRLF}` +
        `Path:ssml${CRLF}${CRLF}` +
        ssml;

    const chunks = [];
    let totalBytes = 0;
    let pendingBlobs = Promise.resolve();

    return await new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
            if (!settled) {
                settled = true;
                try { ws.close(); } catch (e) {}
                reject(new Error('TTS upstream timeout'));
            }
        }, 12000);

        const done = (err) => {
            pendingBlobs.then(() => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                try { ws.close(); } catch (e) {}
                if (err) {
                    reject(err);
                    return;
                }
                if (totalBytes === 0) {
                    reject(new Error('Empty audio'));
                    return;
                }
                const merged = new Uint8Array(totalBytes);
                let offset = 0;
                for (const c of chunks) {
                    merged.set(c, offset);
                    offset += c.length;
                }
                resolve(merged);
            });
        };

        const pushBinary = (buf) => {
            const view = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
            if (view.length < 2) return;
            const headerLen = (view[0] << 8) | view[1];
            const audioStart = 2 + headerLen;
            if (headerLen > 0 && audioStart < view.length) {
                const audioSlice = view.slice(audioStart);
                chunks.push(audioSlice);
                totalBytes += audioSlice.length;
            }
        };

        ws.addEventListener('message', (event) => {
            const data = event.data;
            if (typeof data === 'string') {
                if (/path:\s*turn\.end/i.test(data)) {
                    done(null);
                }
            } else if (data instanceof Blob) {
                pendingBlobs = pendingBlobs.then(() => data.arrayBuffer().then(pushBinary));
            } else {
                pushBinary(data);
            }
        });

        ws.addEventListener('error', () => done(new Error('WebSocket error')));
        ws.addEventListener('close', () => {
            if (!settled) done(totalBytes > 0 ? null : new Error('WebSocket closed before audio'));
        });

        ws.send(configMsg);
        ws.send(ssmlMsg);
    });
}

export default {
    async fetch(request, env, ctx) {
        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: corsHeaders() });
        }

        const url = new URL(request.url);
        const path = url.pathname;

        if (path === '/' || path === '/health') {
            return new Response(JSON.stringify({
                ok: true,
                service: 'youtube-customizer',
                engine: 'edge-tts',
                endpoints: ['/tts', '/v1/audio/speech', '/voices']
            }), {
                headers: corsHeaders({ 'Content-Type': 'application/json' })
            });
        }

        if (path === '/voices' || path === '/v1/voices') {
            const gec = generateSecMsGecV2();
            const vUrl = `https://${BASE_HOST}/voices/list?trustedclienttoken=${TRUSTED_CLIENT_TOKEN}&Sec-MS-GEC=${gec}&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}`;
            const vRes = await fetch(vUrl, {
                headers: {
                    'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR}.0.0.0`,
                    Cookie: `muid=${randomHex16()};`
                }
            });
            const body = await vRes.text();
            return new Response(body, {
                status: vRes.status,
                headers: corsHeaders({
                    'Content-Type': 'application/json',
                    'Cache-Control': 'public, max-age=86400'
                })
            });
        }

        if (path === '/tts' || path === '/v1/audio/speech') {
            let text = '';
            let voice = 'vi-VN-HoaiMyNeural';
            let rate = '+0%';
            let pitch = '+0Hz';

            if (request.method === 'POST') {
                try {
                    const body = await request.json();
                    text = String(body.input || body.text || '').trim();
                    voice = String(body.voice || voice).trim();
                    if (body.rate) rate = String(body.rate);
                    if (body.pitch) pitch = String(body.pitch);
                } catch (e) {
                    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
                        status: 400,
                        headers: corsHeaders({ 'Content-Type': 'application/json' })
                    });
                }
            } else {
                text = String(url.searchParams.get('text') || url.searchParams.get('input') || '').trim();
                voice = String(url.searchParams.get('voice') || voice).trim();
                rate = String(url.searchParams.get('rate') || rate);
                pitch = String(url.searchParams.get('pitch') || pitch);
            }

            if (!text) {
                return new Response(JSON.stringify({ error: 'Missing text' }), {
                    status: 400,
                    headers: corsHeaders({ 'Content-Type': 'application/json' })
                });
            }
            if (text.length > 600) text = text.slice(0, 600);

            const cacheKeyUrl = new URL(`https://cache.youtube-customizer.local/tts`);
            cacheKeyUrl.searchParams.set('v', voice);
            cacheKeyUrl.searchParams.set('r', rate);
            cacheKeyUrl.searchParams.set('p', pitch);
            cacheKeyUrl.searchParams.set('t', text);
            const cacheReq = new Request(cacheKeyUrl.toString());
            const cache = caches.default;
            const cached = await cache.match(cacheReq);
            if (cached) return cached;

            try {
                const mp3 = await synthesizeEdgeTts(text, voice, rate, pitch);
                if (!mp3 || mp3.length === 0) {
                    throw new Error('Empty audio from upstream');
                }
                const audioRes = new Response(mp3, {
                    status: 200,
                    headers: corsHeaders({
                        'Content-Type': 'audio/mpeg',
                        'Cache-Control': 'public, max-age=86400'
                    })
                });
                ctx.waitUntil(cache.put(cacheReq, audioRes.clone()));
                return audioRes;
            } catch (err) {
                return new Response(JSON.stringify({ error: err?.message || 'TTS synthesis failed' }), {
                    status: 502,
                    headers: corsHeaders({ 'Content-Type': 'application/json' })
                });
            }
        }

        return new Response('Not Found', { status: 404, headers: corsHeaders() });
    }
};
