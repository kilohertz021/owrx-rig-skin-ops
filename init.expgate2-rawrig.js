"use strict";

// Tune Precise plugin.
// Adds precise frequency tuning buttons.
Plugins.tune_precise_steps = [10000, 1000, 100];

function khRigExperimentEnabled() {
  const exp = new URLSearchParams(window.location.search).get('exp');
  return exp === 'rig' || exp === '1';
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
  if (khRigExperimentEnabled()) return;
  if (document.body) {
    document.body.classList.remove('kh-radio-skin');
    document.body.classList.remove('theme-rig');
    if (document.body.classList.length === 1 && document.body.classList.contains('has-theme')) {
      document.body.classList.remove('has-theme');
    }
  }
  const badge = document.getElementById('kh-radio-skin-badge');
  if (badge) badge.remove();
  const khStyle = document.getElementById('kh-radio-skin-style');
  if (khStyle) khStyle.remove();
  const rigStyle = document.getElementById('openwebrx-rig-skin-style') || document.getElementById('rig-skin-style');
  if (rigStyle) rigStyle.remove();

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

function khLoadRawRigExperiment() {
  if (!khRigExperimentEnabled()) return;
  console.info('[KH Experiment] delayed raw Rig skin load');
  window.setTimeout(async function () {
    try {
      await Plugins.load('https://aganet.github.io/openwebrxplus-rig-skin/receiver/rig_skin/rig_skin.js');
      console.info('[KH Experiment] raw Rig skin loaded');
    } catch (e) {
      console.error('[KH Experiment] raw Rig skin failed', e);
    }
  }, 3500);
}

(async function () {
  try {
    await khLoadCorePlugins();
  } catch (e) {
    console.error('[KH init] core plugin load failed', e);
  }
  khLoadMacroDeck();
  khStartRescueCleanupLoop();
  khLoadRawRigExperiment();
})();