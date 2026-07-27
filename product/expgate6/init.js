"use strict";

// Tune Precise plugin.
// Adds precise frequency tuning buttons.
Plugins.tune_precise_steps = [10000, 1000, 100];

function khParams() {
  return new URLSearchParams(window.location.search);
}

function khRigExperimentRequested() {
  const exp = khParams().get('exp');
  return exp === 'rig' || exp === '1';
}

function khRawRigAllowed() {
  return khRigExperimentRequested() && khParams().get('raw') === '1';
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
  if (wantsRig && window.UI && typeof window.UI.setTheme === 'function') {
    window.UI.setTheme('default');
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
  if (!khRigExperimentRequested() || khRawRigAllowed()) return;
  console.warn('[KH Experiment] Rig auto-load is parked; use raw=1 only for controlled debugging.');
}

function khSelectRigTheme() {
  const select = document.getElementById('openwebrx-themes-listbox');
  if (!select || !select.querySelector('option[value="rig"]')) return false;

  if (window.UI && typeof window.UI.setTheme === 'function') {
    window.UI.setTheme('rig');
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

function khLoadRawRigExperiment() {
  if (!khRawRigAllowed()) return;
  khInstallRawRigPreloadMask();
  console.info('[KH Experiment] raw=1 Rig skin load when receiver DOM is ready');
  khWhenRawRigDomReady(async function () {
    try {
      await Plugins.load('https://aganet.github.io/openwebrxplus-rig-skin/receiver/rig_skin/rig_skin.js');
      console.info('[KH Experiment] raw Rig skin loaded');
      khForceRawRigTheme();
      khInstallRawRigLayoutGuard();
    } catch (e) {
      document.documentElement.classList.remove('kh-rig-raw-boot');
      if (document.body) document.body.classList.remove('kh-rig-raw-loading');
      console.error('[KH Experiment] raw Rig skin failed', e);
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
  khLoadMacroDeck();
  khStartRescueCleanupLoop();
  khShowExperimentNotice();
  khLoadRawRigExperiment();
})();



