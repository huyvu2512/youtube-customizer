// ==========================================================================
// DANMAKU (10 LÀN CHỮ CHẠY NGANG, ĐIỀU PHỐI THƯA THỚT, CHỐNG CHỒNG ĐÈ)
// ==========================================================================
import { safeHTML, setElementHTML } from '../core/utils.js';
import { nativeSetTimeout, nativeSetInterval, nativeClearInterval } from '../core/nativeTimers.js';
import { danmakuContainer } from './chatState.js';

export const TOTAL_LANES = 10;
export const laneNextAvailableTime = new Array(TOTAL_LANES).fill(0);
export const danmakuQueue = [];
let danmakuSchedulerTimer = null;
export let lastDanmakuSpawnTime = 0;
export function setLastDanmakuSpawnTime(t) { lastDanmakuSpawnTime = t; }
export let lastSpawnedLane = -1;
export function setLastSpawnedLane(l) { lastSpawnedLane = l; }

const MIN_GLOBAL_INTERVAL = 480; // Khoảng cách tối thiểu giữa 2 tin bất kỳ (ms) để luôn THƯA THỚT, chống dính chùm
const DANMAKU_DURATION_MS = 8500;

function getAvailableLane(now) {
    const freeLanes = [];
    for (let i = 0; i < TOTAL_LANES; i++) {
        if (laneNextAvailableTime[i] <= now) {
            freeLanes.push(i);
        }
    }

    if (freeLanes.length === 0) return -1;

    const differentLanes = freeLanes.filter(l => l !== lastSpawnedLane);
    const candidates = differentLanes.length > 0 ? differentLanes : freeLanes;

    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
}

function spawnDanmakuItem(data, laneIndex) {
    let container = danmakuContainer || document.getElementById('ytc-danmaku-container');
    if (!container) {
        const player = document.querySelector('#movie_player:not(#inline-preview-player)');
        if (player) {
            container = document.createElement('div');
            container.id = 'ytc-danmaku-container';
            container.style.display = 'block';
            player.appendChild(container);
        }
    }
    if (!container || !data || !data.messageHtml) return;
    if (container.style.display === 'none') container.style.display = 'block';

    const item = document.createElement('div');
    item.className = 'ytc-danmaku-item';
    item._ytcSpawnAt = Date.now();

    const topPercent = 6 + laneIndex * 8.2;
    item.style.top = `${topPercent}%`;

    setElementHTML(item, `
        <span class="ytc-chat-text ${data.authorClass || ''}">${data.messageHtml}</span>
    `);

    container.appendChild(item);

    const plainText = (data.messageHtml || '').replace(/<[^>]*>/g, '');
    const textLen = plainText.length || 8;
    const busyDuration = Math.min(5500, Math.max(3200, textLen * 110 + 2000));
    laneNextAvailableTime[laneIndex] = Date.now() + busyDuration;

    item.addEventListener('animationend', () => item.remove());
    nativeSetTimeout(() => {
        if (item.isConnected) item.remove();
    }, 12000);
}

function processDanmakuQueue() {
    if (document.hidden) return;
    if (danmakuQueue.length === 0) {
        if (danmakuSchedulerTimer) {
            nativeClearInterval(danmakuSchedulerTimer);
            danmakuSchedulerTimer = null;
        }
        return;
    }

    const now = Date.now();
    if (now - lastDanmakuSpawnTime < MIN_GLOBAL_INTERVAL) {
        return;
    }

    const lane = getAvailableLane(now);
    if (lane !== -1) {
        const nextData = danmakuQueue.shift();
        lastDanmakuSpawnTime = now;
        lastSpawnedLane = lane;
        spawnDanmakuItem(nextData, lane);
    }

    if (danmakuQueue.length > 6) {
        while (danmakuQueue.length > 5) {
            const idx = danmakuQueue.findIndex(d => !d.authorClass && !d.messageHtml.includes('purchase-amount'));
            if (idx !== -1) {
                danmakuQueue.splice(idx, 1);
            } else {
                danmakuQueue.shift();
            }
        }
    }
}

export function startDanmakuScheduler() {
    if (!danmakuSchedulerTimer) {
        danmakuSchedulerTimer = nativeSetInterval(processDanmakuQueue, 50);
    }
}

export function preserveDanmakuAnimations() {
    const container = danmakuContainer || (typeof document !== 'undefined' ? document.getElementById('ytc-danmaku-container') : null);
    if (!container || !container.children || container.children.length === 0) return;

    const now = Date.now();
    for (const item of Array.from(container.children)) {
        const spawnAt = item._ytcSpawnAt;
        if (!spawnAt) continue;
        const elapsed = now - spawnAt;
        if (elapsed >= DANMAKU_DURATION_MS) {
            item.remove();
            continue;
        }
        const anims = typeof item.getAnimations === 'function' ? item.getAnimations() : null;
        if (anims && anims.length > 0) {
            for (const anim of anims) {
                if (Math.abs((Number(anim.currentTime) || 0) - elapsed) > 120) {
                    try { anim.currentTime = elapsed; } catch (e) {}
                }
            }
        } else {
            item.style.animationDelay = `-${elapsed}ms`;
        }
    }
}

export function stopDanmakuScheduler() {
    if (danmakuSchedulerTimer) {
        nativeClearInterval(danmakuSchedulerTimer);
        danmakuSchedulerTimer = null;
    }
    danmakuQueue.length = 0;
    laneNextAvailableTime.fill(0);
    lastDanmakuSpawnTime = 0;
    lastSpawnedLane = -1;
}
