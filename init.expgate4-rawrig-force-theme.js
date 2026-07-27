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

function khLoadRawRigExperiment() {
  if (!khRawRigAllowed()) return;
  console.info('[KH Experiment] raw=1 delayed Rig skin load');
  window.setTimeout(async function () {
    try {
      await Plugins.load('https://aganet.github.io/openwebrxplus-rig-skin/receiver/rig_skin/rig_skin.js');
      console.info('[KH Experiment] raw Rig skin loaded');
      khForceRawRigTheme();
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
  khShowExperimentNotice();
  khLoadRawRigExperiment();
})();
