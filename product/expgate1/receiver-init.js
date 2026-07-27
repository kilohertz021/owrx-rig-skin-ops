"use strict";

// Tune Precise plugin.
// Adds precise frequency tuning buttons.
Plugins.tune_precise_steps = [10000, 1000, 100];

(async () => {
  await Plugins.load('https://0xaf.github.io/openwebrxplus-plugins/receiver/utils/utils.js');
  await Plugins.load('https://0xaf.github.io/openwebrxplus-plugins/receiver/notify/notify.js');
  await Plugins.load('https://0xaf.github.io/openwebrxplus-plugins/receiver/tune_precise/tune_precise.js');
})();

(function () {
  const script = document.createElement('script');
  script.src = '/static/plugins/receiver/macrodeck/macrodeck.js?v=20';
  script.onload = function () {
    console.log('[MacroDeck] script tag loaded');
  };
  script.onerror = function () {
    console.error('[MacroDeck] script tag load failed');
  };
  document.head.appendChild(script);
})();

function khRigExperimentEnabled() {
  const exp = new URLSearchParams(window.location.search).get('exp');
  return exp === 'rig' || exp === '1';
}

// Rescue cleanup, 2026-07-26: keep production free of stale Rig/KH browser state.
(function () {
  function removeStaleClasses() {
    if (!document.body || khRigExperimentEnabled()) return;
    document.body.classList.remove('kh-radio-skin');
    document.body.classList.remove('theme-rig');
    if (document.body.classList.length === 1 && document.body.classList.contains('has-theme')) {
      document.body.classList.remove('has-theme');
    }
  }

  function cleanup() {
    if (khRigExperimentEnabled()) return;
    removeStaleClasses();
    const badge = document.getElementById('kh-radio-skin-badge');
    if (badge) badge.remove();
    const khStyle = document.getElementById('kh-radio-skin-style');
    if (khStyle) khStyle.remove();
    const rigStyle = document.getElementById('openwebrx-rig-skin-style') || document.getElementById('rig-skin-style');
    if (rigStyle) rigStyle.remove();

    const select = document.getElementById('openwebrx-themes-listbox');
    const wantsRig = (select && select.value === 'rig') || (document.body && document.body.classList.contains('theme-rig'));
    if (wantsRig) {
      if (window.UI && typeof window.UI.setTheme === 'function') {
        window.UI.setTheme('default');
      } else if (select && select.querySelector('option[value="default"]')) {
        select.value = 'default';
        select.dispatchEvent(new Event('change', { bubbles: true }));
        if (window.jQuery) window.jQuery(select).trigger('change');
      }
    }
    removeStaleClasses();
  }

  let tries = 0;
  const timer = window.setInterval(function () {
    tries += 1;
    cleanup();
    if (tries >= 120) window.clearInterval(timer);
  }, 250);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cleanup, { once: true });
  } else {
    cleanup();
  }
})();

// Explicit experimental lane. Production never loads this unless ?exp=rig is present.
(function () {
  if (!khRigExperimentEnabled()) return;

  console.info('[KH Experiment] loading Rig skin experiment');
  Plugins.load('https://aganet.github.io/openwebrxplus-rig-skin/receiver/rig_skin/rig_skin.js');

  const script = document.createElement('script');
  script.src = '/static/plugins/receiver/rig_exp_compat.js?v=20260726-exp1';
  script.onload = function () { console.log('[RigExpCompat] script tag loaded'); };
  script.onerror = function () { console.error('[RigExpCompat] script tag load failed'); };
  document.head.appendChild(script);
})();