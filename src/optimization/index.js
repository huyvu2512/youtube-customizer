// ==========================================================================
// OPTIMIZATION SUBSYSTEM ENTRY POINT
// ==========================================================================
export * from './codecBlocker.js';
export * from './chatMemoryGc.js';
export * from './audioOnly.js';
export * from './preventAutoPause.js';
export * from './disableChapters.js';
export * from './sponsorBlock.js';
export * from './cpuTamer.js';

import { initCodecBlocker } from './codecBlocker.js';
import { initChatMemoryGc } from './chatMemoryGc.js';
import { initAudioOnly } from './audioOnly.js';
import { initPreventAutoPause } from './preventAutoPause.js';
import { initDisableChaptersHook } from './disableChapters.js';
import { initSponsorBlock } from './sponsorBlock.js';
import { initCpuTamer } from './cpuTamer.js';

let isOptInitialized = false;

export function initOptimization() {
    initCpuTamer();
    initCodecBlocker();
    initDisableChaptersHook();
    initChatMemoryGc();
    initAudioOnly();
    initPreventAutoPause();
    initSponsorBlock();
    isOptInitialized = true;
}
