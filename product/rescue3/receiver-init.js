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

// Rescue cleanup, 2026-07-26: remove stale Rig/KH browser state after rollback.
(function () {
  function removeStaleClasses() {
    if (!document.body) return;
    document.body.classList.remove('kh-radio-skin');
    document.body.classList.remove('theme-rig');
    if (document.body.classList.length === 1 && document.body.classList.contains('has-theme')) {
      document.body.classList.remove('has-theme');
    }
  }

  function cleanup() {
    removeStaleClasses();
    var badge = document.getElementById('kh-radio-skin-badge');
    if (badge) badge.remove();
    var khStyle = document.getElementById('kh-radio-skin-style');
    if (khStyle) khStyle.remove();
    var rigStyle = document.getElementById('openwebrx-rig-skin-style') || document.getElementById('rig-skin-style');
    if (rigStyle) rigStyle.remove();

    var select = document.getElementById('openwebrx-themes-listbox');
    var wantsRig = (select && select.value === 'rig') || (document.body && document.body.classList.contains('theme-rig'));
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

  var tries = 0;
  var timer = window.setInterval(function () {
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

