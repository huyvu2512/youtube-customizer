import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { currentConfig, DEFAULT_CONFIG } from '../src/core/config.js';
import { t, SUPPORTED_LANGUAGES } from '../src/core/i18n.js';
import {
    hasExternalCpuTamer,
    shouldCoalesceTimer,
    initCpuTamer,
    syncCpuTamerState,
    stopCpuTamerRuntime
} from '../src/optimization/cpuTamer.js';

test('shouldCoalesceTimer only throttles rapid timer calls during recent playback', () => {
    assert.equal(shouldCoalesceTimer(1000, 900, 950, 800), true);
    assert.equal(shouldCoalesceTimer(2000, 1000, 1900, 800), false);
    assert.equal(shouldCoalesceTimer(2000, 1900, 1000, 800), false);
    assert.equal(shouldCoalesceTimer(1000, 0, 900, 800), false);
});

test('hasExternalCpuTamer detects existing standalone CPU Tamer cleanly', () => {
    assert.equal(hasExternalCpuTamer({}), false);
    assert.equal(hasExternalCpuTamer({ nzsxclvflluv: true }), true);
    assert.equal(hasExternalCpuTamer({ __j6YiAc__: 12345 }), true);
    assert.equal(hasExternalCpuTamer({ __j6YiAc__: 12345, __ytcCpuTamerActive: true }), false);
});

test('cpuTamer defaults off, passes through timers when off, and cleans up DOM/watchdog when disabled', () => {
    assert.equal(DEFAULT_CONFIG.cpuTamer, false);

    const prevLang = currentConfig.language;
    const prevCpuTamer = currentConfig.cpuTamer;
    const prevWin = globalThis.window;
    const prevDoc = globalThis.document;

    let removedEl = false;
    const listeners = new Map();
    const fakeTickEl = {
        id: '',
        onanimationiteration: null,
        isConnected: true,
        remove() {
            removedEl = true;
            this.isConnected = false;
        }
    };
    const fakeRoot = {
        firstChild: null,
        insertBefore(node) { return node; },
        appendChild(node) { return node; }
    };
    const fakeWin = {
        setTimeout: globalThis.setTimeout,
        setInterval: globalThis.setInterval,
        clearTimeout: globalThis.clearTimeout,
        clearInterval: globalThis.clearInterval,
        requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 5),
        addEventListener() {}
    };

    globalThis.window = fakeWin;
    globalThis.document = {
        readyState: 'complete',
        documentElement: fakeRoot,
        getElementById() { return null; },
        createElementNS() { return fakeTickEl; },
        createElement() { return { appendChild() {}, sandbox: '', id: '' }; },
        addEventListener(evt, fn) { listeners.set(evt, fn); },
        removeEventListener(evt) { listeners.delete(evt); }
    };

    try {
        currentConfig.cpuTamer = false;
        initCpuTamer();
        assert.equal(fakeWin.__ytcCpuTamerActive, undefined);

        currentConfig.cpuTamer = true;
        syncCpuTamerState();
        assert.equal(fakeWin.__ytcCpuTamerActive, true);
        assert.equal(listeners.has('timeupdate'), true);

        currentConfig.cpuTamer = false;
        syncCpuTamerState();
        assert.equal(fakeWin.__ytcCpuTamerActive, undefined);
        assert.equal(listeners.has('timeupdate'), false);
        assert.equal(removedEl, true);

        for (const lang of SUPPORTED_LANGUAGES) {
            if (lang.code === 'auto') continue;
            currentConfig.language = lang.code;
            const value = t('cpu_tamer');
            assert.notEqual(value, 'cpu_tamer');
            assert.ok(value.length > 0);
        }
    } finally {
        stopCpuTamerRuntime();
        currentConfig.language = prevLang;
        currentConfig.cpuTamer = prevCpuTamer;
        globalThis.window = prevWin;
        globalThis.document = prevDoc;
    }

    const panelSrc = fs.readFileSync(new URL('../src/ui/panel.js', import.meta.url), 'utf8');
    const cssSrc = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
    const cpuSrc = fs.readFileSync(new URL('../src/optimization/cpuTamer.js', import.meta.url), 'utf8');
    assert.ok(panelSrc.includes('data-toggle="cpuTamer"'));
    assert.ok(cssSrc.includes('#ytc-af-tick[id]'));
    assert.ok(cpuSrc.includes('stopCpuTamerRuntime'));
});
