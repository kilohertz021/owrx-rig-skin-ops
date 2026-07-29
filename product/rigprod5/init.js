"use strict";

// Tune Precise plugin.
// Adds precise frequency tuning buttons.
Plugins.tune_precise_steps = [10000, 1000, 100];

const KH_RIG_KNOB_DEG_PER_STEP = 15;
let khRigLocalKnobInputUntil = 0;
let khRigLastFrequency = null;
let khRigKnobPollStarted = false;

function khParams() {
  return new URLSearchParams(window.location.search);
}

function khRigDisabled() {
  const params = khParams();
  return params.get('norig') === '1' || params.get('rig') === '0';
}

function khRigExperimentRequested() {
  return !khRigDisabled();
}

function khRawRigAllowed() {
  return !khRigDisabled();
}
function khUi() {
  if (typeof UI !== 'undefined') return UI;
  return window.UI || null;
}

function khInstallRawRigPreloadMask() {
  if (!khRawRigAllowed()) return;
  document.documentElement.classList.add('kh-rig-raw-boot');
  if (document.body) document.body.classList.add('kh-rig-raw-loading');
  if (document.getElementById('kh-rig-raw-preload-style')) return;

  const style = document.createElement('style');
  style.id = 'kh-rig-raw-preload-style';
  style.textContent = `
html.kh-rig-raw-boot #openwebrx-panel-receiver,
body.kh-rig-raw-loading #openwebrx-panel-receiver {
  opacity: 0 !important;
  pointer-events: none !important;
}
body.theme-rig #openwebrx-panel-receiver.kh-rig-raw-fitted {
  transition: opacity 140ms ease-out !important;
}
body.theme-rig.kh-rig-raw-ready #openwebrx-panel-receiver.kh-rig-raw-fitted {
  opacity: 1 !important;
  pointer-events: auto !important;
}
`;
  document.head.appendChild(style);
}

function khMarkRawRigReady() {
  if (!document.body) return;
  document.documentElement.classList.remove('kh-rig-raw-boot');
  document.body.classList.remove('kh-rig-raw-loading');
  document.body.classList.add('kh-rig-raw-ready');
}

function khWhenRawRigDomReady(callback) {
  let tries = 0;
  const timer = window.setInterval(function () {
    tries += 1;
    const panel = document.getElementById('openwebrx-panel-receiver');
    const scale = document.getElementById('openwebrx-scale-container');
    if ((panel && scale) || tries >= 30) {
      window.clearInterval(timer);
      callback();
    }
  }, 100);
}

function khNativeSpectrumVisible() {
  const params = khParams();
  return params.get('topspectrum') === '1' || params.get('spectrum') === '1';
}

function khInstallNativeSpectrumGuard() {
  if (!khRawRigAllowed() || khNativeSpectrumVisible()) return;
  if (document.body) document.body.classList.add('kh-rig-hide-native-spectrum');
  if (document.getElementById('kh-rig-native-spectrum-style')) return;

  const style = document.createElement('style');
  style.id = 'kh-rig-native-spectrum-style';
  style.textContent = `
body.theme-rig.kh-rig-hide-native-spectrum .openwebrx-spectrum-container,
body.theme-rig.kh-rig-hide-native-spectrum #openwebrx-spectrum-canvas {
  display: none !important;
  height: 0 !important;
  min-height: 0 !important;
  max-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}
`;
  document.head.appendChild(style);
}

function khInstallRigScrollbarStyle() {
  if (!khRawRigAllowed()) return;
  if (document.getElementById('kh-rig-scrollbar-style')) return;

  const style = document.createElement('style');
  style.id = 'kh-rig-scrollbar-style';
  style.textContent = `
body.theme-rig * {
  scrollbar-width: thin;
  scrollbar-color: #4d6972 #10191d;
}
body.theme-rig *::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}
body.theme-rig *::-webkit-scrollbar-track {
  background: #10191d;
  border-radius: 8px;
}
body.theme-rig *::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, #6b858f, #31474f);
  border: 2px solid #10191d;
  border-radius: 8px;
}
body.theme-rig *::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, #8ca5ad, #3f5b65);
}
body.theme-rig *::-webkit-scrollbar-corner {
  background: #10191d;
}
`;
  document.head.appendChild(style);
}
function khGetTuningStepHz() {
  const select = document.getElementById('openwebrx-tuning-step-listbox');
  const value = select ? Number(select.value) : NaN;
  return Number.isFinite(value) && value > 0 ? value : 1000;
}

function khMatrixAngle(transform) {
  if (!transform || transform === 'none') return 0;
  const match = transform.match(/matrix\(([^)]+)\)/);
  if (!match) return 0;
  const parts = match[1].split(',').map(Number);
  if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return 0;
  return Math.atan2(parts[1], parts[0]) * 180 / Math.PI;
}

function khMarkLocalKnobInput() {
  khRigLocalKnobInputUntil = Date.now() + 650;
}

function khWireKnobLocalInput(knob) {
  if (!knob || knob.dataset.khRigProdWired === '1') return;
  knob.dataset.khRigProdWired = '1';
  knob.addEventListener('pointerdown', khMarkLocalKnobInput, true);
  knob.addEventListener('pointermove', khMarkLocalKnobInput, true);
  knob.addEventListener('wheel', khMarkLocalKnobInput, true);
}

function khAnimateKnobForExternalTune(deltaHz) {
  const face = document.querySelector('#owrx-rig-knob .owrx-rig-knob-face');
  if (!face) return;
  const stepHz = khGetTuningStepHz();
  let steps = Math.round(deltaHz / stepHz);
  if (!steps && deltaHz) steps = deltaHz > 0 ? 1 : -1;
  steps = Math.max(-24, Math.min(24, steps));
  const currentAngle = khMatrixAngle(window.getComputedStyle(face).transform);
  face.style.transform = 'rotate(' + (currentAngle + steps * KH_RIG_KNOB_DEG_PER_STEP) + 'deg)';
}

function khStartExternalKnobAnimator() {
  if (khRigKnobPollStarted) return;
  khRigKnobPollStarted = true;
  window.setInterval(function () {
    const knob = document.getElementById('owrx-rig-knob');
    khWireKnobLocalInput(knob);

    if (!document.body || !document.body.classList.contains('theme-rig')) {
      khRigLastFrequency = null;
      return;
    }
    const ui = khUi();
    if (!ui || typeof ui.getFrequency !== 'function') return;

    const freq = Number(ui.getFrequency());
    if (!Number.isFinite(freq) || freq <= 0) return;
    if (khRigLastFrequency === null) {
      khRigLastFrequency = freq;
      return;
    }
    if (freq === khRigLastFrequency) return;

    const delta = freq - khRigLastFrequency;
    khRigLastFrequency = freq;
    if (Date.now() <= khRigLocalKnobInputUntil) return;
    khAnimateKnobForExternalTune(delta);
  }, 120);
}
async function khLoadCorePlugins() {
  await Plugins.load('https://0xaf.github.io/openwebrxplus-plugins/receiver/utils/utils.js');
  await Plugins.load('https://0xaf.github.io/openwebrxplus-plugins/receiver/notify/notify.js');
  await Plugins.load('https://0xaf.github.io/openwebrxplus-plugins/receiver/tune_precise/tune_precise.js');
}

function khLoadMacroDeck() {
  const script = document.createElement('script');
  script.src = '/static/plugins/receiver/macrodeck/macrodeck.js?v=20';
  script.onload = function () { console.log('[MacroDeck] script tag loaded'); };
  script.onerror = function () { console.error('[MacroDeck] script tag load failed'); };
  document.head.appendChild(script);
}

function khRescueCleanup() {
  if (khRawRigAllowed()) return;
  if (document.body) {
    document.body.classList.remove('kh-radio-skin');
    document.body.classList.remove('theme-rig');
    document.body.classList.remove('kh-rig-exp');
    if (document.body.classList.length === 1 && document.body.classList.contains('has-theme')) {
      document.body.classList.remove('has-theme');
    }
  }
  const badge = document.getElementById('kh-radio-skin-badge');
  if (badge) badge.remove();
  const khStyle = document.getElementById('kh-radio-skin-style');
  if (khStyle) khStyle.remove();
  const expStyle = document.getElementById('kh-rig-exp-compat-style');
  if (expStyle) expStyle.remove();

  const select = document.getElementById('openwebrx-themes-listbox');
  const wantsRig = (select && select.value === 'rig') || (document.body && document.body.classList.contains('theme-rig'));
  const ui = khUi();
  if (wantsRig && ui && typeof ui.setTheme === 'function') {
    ui.setTheme('default');
  }
}

function khStartRescueCleanupLoop() {
  let tries = 0;
  const timer = window.setInterval(function () {
    tries += 1;
    khRescueCleanup();
    if (tries >= 120) window.clearInterval(timer);
  }, 250);
  khRescueCleanup();
}

function khShowExperimentNotice() {
  if (khRigDisabled()) console.warn('[KH Rig] disabled by URL parameter.');
}

function khSelectRigTheme() {
  const select = document.getElementById('openwebrx-themes-listbox');
  if (!select || !select.querySelector('option[value="rig"]')) return false;

  const ui = khUi();
  if (ui && typeof ui.setTheme === 'function') {
    ui.setTheme('rig');
  } else {
    select.value = 'rig';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    if (window.jQuery) window.jQuery(select).trigger('change');
  }
  return true;
}

function khForceRawRigTheme() {
  let tries = 0;
  const timer = window.setInterval(function () {
    tries += 1;
    if (khSelectRigTheme() || tries >= 40) {
      window.clearInterval(timer);
    }
  }, 250);
}

function khInstallRawRigLayoutGuard() {
  if (!khRawRigAllowed()) return;
  if (!document.getElementById('kh-rig-raw-layout-style')) {
    const style = document.createElement('style');
    style.id = 'kh-rig-raw-layout-style';
    style.textContent = `
body.theme-rig #openwebrx-panels-container-right {
  overflow: visible !important;
}
body.theme-rig #openwebrx-panel-receiver.kh-rig-raw-fitted {
  position: fixed !important;
  left: auto !important;
  right: 6px !important;
  top: var(--kh-rig-panel-top, 214px) !important;
  margin-top: 0 !important;
  transform-origin: top right !important;
  transform: scale(var(--kh-rig-panel-scale, 1)) !important;
  z-index: 12 !important;
  overflow: visible !important;
}
body.theme-rig #owrx-rig-dx {
  z-index: 14 !important;
}
body.theme-rig #openwebrx-panel-receiver.kh-rig-panel-hidden {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
`;
    document.head.appendChild(style);
  }

  function fitRigPanel() {
    if (!document.body || !document.body.classList.contains('theme-rig')) return;
    const panel = document.getElementById('openwebrx-panel-receiver');
    if (!panel) return;

    const scaleContainer = document.getElementById('openwebrx-scale-container');
    const scaleRect = scaleContainer ? scaleContainer.getBoundingClientRect() : null;
    const top = Math.max(92, Math.round((scaleRect ? scaleRect.bottom : 206) + 8));
    const naturalHeight = Math.max(panel.scrollHeight || 0, panel.offsetHeight || 0, 860);
    const available = Math.max(360, window.innerHeight - top - 8);
    const scale = Math.min(1, Math.max(0.68, available / naturalHeight));

    document.documentElement.style.setProperty('--kh-rig-panel-top', top + 'px');
    document.documentElement.style.setProperty('--kh-rig-panel-scale', scale.toFixed(3));
    panel.classList.add('kh-rig-raw-fitted');
    khMarkRawRigReady();
  }

  fitRigPanel();
  let tries = 0;
  const timer = window.setInterval(function () {
    tries += 1;
    fitRigPanel();
    if (tries >= 80) window.clearInterval(timer);
  }, 250);
  window.addEventListener('resize', fitRigPanel);
}

function khInstallReceiverToggleGuard() {
  if (!khRawRigAllowed()) return;

  let tries = 0;
  const wire = function () {
    tries += 1;
    if (typeof window.toggle_panel !== 'function') {
      if (tries < 80) window.setTimeout(wire, 100);
      return;
    }
    if (window.toggle_panel.khRigReceiverGuard === '1') return;

    const originalTogglePanel = window.toggle_panel;
    window.toggle_panel = function (what, on) {
      if (what !== 'openwebrx-panel-receiver' || !document.body || !document.body.classList.contains('theme-rig')) {
        return originalTogglePanel.apply(this, arguments);
      }

      const panel = document.getElementById('openwebrx-panel-receiver');
      const displayed = panel && typeof window.panel_displayed === 'function'
        ? window.panel_displayed(panel)
        : !!panel && !panel.classList.contains('kh-rig-panel-hidden');
      const targetShown = typeof on === 'undefined' ? !displayed : !!on;

      if (panel && targetShown) {
        panel.classList.remove('kh-rig-panel-hidden');
      }

      const result = originalTogglePanel.apply(this, arguments);

      if (panel && !targetShown) {
        panel.classList.add('kh-rig-panel-hidden');
      }

      return result;
    };
    window.toggle_panel.khRigReceiverGuard = '1';
    window.toggle_panel.khRigOriginal = originalTogglePanel;
  };

  wire();
}
function khInstallRawRigDxGuard() {
  if (!khRawRigAllowed()) return;
  if (!document.getElementById('kh-rig-raw-dx-style')) {
    const style = document.createElement('style');
    style.id = 'kh-rig-raw-dx-style';
    style.textContent = `
body.theme-rig #owrx-rig-dx {
  box-sizing: border-box !important;
  min-width: 340px !important;
  min-height: 230px !important;
  overflow: hidden !important;
}
body.theme-rig #owrx-rig-dx .owrx-rig-dx-hdr {
  min-height: 23px !important;
}
body.theme-rig #owrx-rig-dx .owrx-rig-dx-lcd {
  overflow: hidden !important;
}
body.theme-rig #owrx-rig-dx .owrx-rig-dx-list {
  overscroll-behavior: contain !important;
}
`;
    document.head.appendChild(style);
  }

  function px(value, fallback) {
    const n = Number.parseFloat(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function outerPaddingX(el) {
    const cs = window.getComputedStyle(el);
    return px(cs.paddingLeft, 0) + px(cs.paddingRight, 0);
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function minTop() {
    const scale = document.getElementById('openwebrx-scale-container');
    const rect = scale ? scale.getBoundingClientRect() : null;
    return Math.max(90, Math.round((rect ? rect.bottom : 206) + 8));
  }

  function rightLimit() {
    const receiver = document.getElementById('openwebrx-panel-receiver');
    const rect = receiver ? receiver.getBoundingClientRect() : null;
    if (rect && rect.width > 40 && rect.left > window.innerWidth * 0.45) {
      return Math.max(420, Math.round(rect.left - 12));
    }
    return window.innerWidth - 8;
  }

  function fitDxWindow() {
    if (!document.body || !document.body.classList.contains('theme-rig')) return;
    const dx = document.getElementById('owrx-rig-dx');
    if (!dx || !dx.classList.contains('visible')) return;

    const topMin = minTop();
    const leftMin = 8;
    const rightMax = rightLimit();
    const bottomMax = window.innerHeight - 8;
    const availableHeight = Math.max(260, bottomMax - topMin);
    const heightBasedWidth = Math.round(availableHeight * 1.15);
    const maxOuterWidth = Math.max(340, Math.min(rightMax - leftMin, heightBasedWidth));
    const paddingX = outerPaddingX(dx);
    let rect = dx.getBoundingClientRect();
    let changed = false;

    if (rect.width > maxOuterWidth) {
      dx.style.width = Math.max(324, Math.floor(maxOuterWidth - paddingX)) + 'px';
      changed = true;
      rect = dx.getBoundingClientRect();
    }

    let left = Number.parseFloat(dx.style.left);
    let top = Number.parseFloat(dx.style.top);
    if (!Number.isFinite(left)) left = rect.left;
    if (!Number.isFinite(top)) top = rect.top;

    left = clamp(left, leftMin, Math.max(leftMin, rightMax - rect.width));
    top = Math.max(top, topMin);
    const nextLeft = Math.round(left) + 'px';
    const nextTop = Math.round(top) + 'px';
    if (dx.style.left !== nextLeft || dx.style.top !== nextTop) changed = true;
    dx.style.left = nextLeft;
    dx.style.top = nextTop;

    rect = dx.getBoundingClientRect();
    const list = dx.querySelector('.owrx-rig-dx-list');
    if (list && rect.bottom > bottomMax) {
      const listRect = list.getBoundingClientRect();
      const currentListMax = px(window.getComputedStyle(list).maxHeight, listRect.height || 300);
      const overflow = rect.bottom - bottomMax;
      const nextListMax = Math.max(120, Math.floor(currentListMax - overflow - 8));
      if (nextListMax < currentListMax) {
        list.style.maxHeight = nextListMax + 'px';
        changed = true;
        rect = dx.getBoundingClientRect();
      }
    }

    if (rect.bottom > bottomMax) {
      top = Math.max(topMin, Math.round(top - (rect.bottom - bottomMax)));
      dx.style.top = top + 'px';
      changed = true;
      rect = dx.getBoundingClientRect();
    }

    if (rect.top < topMin) {
      dx.style.top = topMin + 'px';
      changed = true;
    }
    if (rect.left < leftMin) {
      dx.style.left = leftMin + 'px';
      changed = true;
    }
    if (rect.right > rightMax) {
      dx.style.left = Math.max(leftMin, Math.round(rightMax - rect.width)) + 'px';
      changed = true;
    }

    if (changed && typeof LS !== 'undefined') {
      const finalRect = dx.getBoundingClientRect();
      const finalList = dx.querySelector('.owrx-rig-dx-list');
      const finalListMax = finalList ? px(window.getComputedStyle(finalList).maxHeight, finalList.getBoundingClientRect().height || 300) : 300;
      LS.save('rig_dx_pos', JSON.stringify({ left: Math.round(finalRect.left), top: Math.round(finalRect.top) }));
      LS.save('rig_dx_size', JSON.stringify({ w: Math.max(340, Math.round(finalRect.width - paddingX)), h: Math.max(120, Math.round(finalListMax)) }));
    }
  }

  let tries = 0;
  const timer = window.setInterval(function () {
    tries += 1;
    fitDxWindow();
    if (tries >= 240) window.clearInterval(timer);
  }, 250);
  window.addEventListener('resize', fitDxWindow);
  document.addEventListener('mousemove', fitDxWindow, true);
  document.addEventListener('mouseup', fitDxWindow, true);
  document.addEventListener('touchmove', fitDxWindow, true);
  document.addEventListener('touchend', fitDxWindow, true);
}

function khLoadRawRigExperiment() {
  if (!khRawRigAllowed()) return;
  khInstallRawRigPreloadMask();
  console.info('[KH Rig] loading Rig skin when receiver DOM is ready');
  khWhenRawRigDomReady(async function () {
    try {
      await Plugins.load('https://aganet.github.io/openwebrxplus-rig-skin/receiver/rig_skin/rig_skin.js');
      console.info('[KH Rig] Rig skin loaded');
      khForceRawRigTheme();
      khInstallNativeSpectrumGuard();
      khInstallRigScrollbarStyle();
      khInstallRawRigLayoutGuard();
      khInstallReceiverToggleGuard();
      khInstallRawRigDxGuard();
      khStartExternalKnobAnimator();
    } catch (e) {
      document.documentElement.classList.remove('kh-rig-raw-boot');
      if (document.body) document.body.classList.remove('kh-rig-raw-loading');
      console.error('[KH Rig] Rig skin failed', e);
    }
  });
}

(async function () {
  try {
    await khLoadCorePlugins();
  } catch (e) {
    console.error('[KH init] core plugin load failed', e);
  }
  khInstallRawRigPreloadMask();
  khInstallNativeSpectrumGuard();
  khInstallRigScrollbarStyle();
  khInstallReceiverToggleGuard();
  khLoadMacroDeck();
  khStartRescueCleanupLoop();
  khShowExperimentNotice();
  khLoadRawRigExperiment();
})();













