// ==========================================================================
// AUDIO-ONLY MODE (RADIO MODE: HIDE VIDEO RENDERING & LOWER TO 144P)
// ==========================================================================
import { currentConfig } from '../core/config.js';
import { t } from '../core/i18n.js';
import { scheduleApplyQuality } from '../features/qualityManager.js';

let audioBadgeElement = null;
let lastQualityMode = null;

function getPlayer() {
    return document.querySelector('#movie_player:not(#inline-preview-player)');
}

function updateAudioBadgeText(badge) {
    if (!badge) return;
    const titleEl = badge.querySelector('.ytc-audio-badge-title');
    const subEl = badge.querySelector('.ytc-audio-badge-sub');
    if (titleEl) titleEl.textContent = t('audio_only_active_title');
    if (subEl) subEl.textContent = t('audio_only_active_sub');
}

function ensureAudioBadge(player) {
    if (!player) return;
    const existing = document.getElementById('ytc-audio-only-badge');
    if (existing) {
        audioBadgeElement = existing;
        updateAudioBadgeText(existing);
        return;
    }

    audioBadgeElement = document.createElement('div');
    audioBadgeElement.id = 'ytc-audio-only-badge';
    const titleEl = document.createElement('div');
    titleEl.className = 'ytc-audio-badge-title';
    const subEl = document.createElement('div');
    subEl.className = 'ytc-audio-badge-sub';
    audioBadgeElement.append(titleEl, subEl);
    updateAudioBadgeText(audioBadgeElement);
    player.appendChild(audioBadgeElement);
}

export function applyAudioOnlyState() {
    const isAudioOnly = !!currentConfig.audioOnlyMode;
    const root = document.documentElement;
    const body = document.body;

    root.classList.toggle('ytc-audio-only', isAudioOnly);
    if (body) body.classList.toggle('ytc-audio-only', isAudioOnly);

    const player = getPlayer();
    if (isAudioOnly) {
        if (player) {
            ensureAudioBadge(player);
        }
    } else {
        const badge = document.getElementById('ytc-audio-only-badge');
        if (badge) badge.remove();
        audioBadgeElement = null;
    }

    // Only a mode transition should request a quality change. Other settings
    // updates must not override a resolution the user chose in YouTube.
    if (lastQualityMode !== isAudioOnly) {
        lastQualityMode = isAudioOnly;
        scheduleApplyQuality({ force: true });
    }
}

export function initAudioOnly() {
    applyAudioOnlyState();
}
