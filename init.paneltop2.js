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

// Rig Skin experiment, 2026-07-24. Remote skin plus local MacroDeck compatibility layer.
Plugins.load('https://aganet.github.io/openwebrxplus-rig-skin/receiver/rig_skin/rig_skin.js');
(function () {
  const script = document.createElement('script');
  script.src = '/static/plugins/receiver/rig_skin_kh_compat.js?v=20260726-paneltop2';
  script.onload = function () { console.log('[RigSkinCompat] script tag loaded'); };
  script.onerror = function () { console.error('[RigSkinCompat] script tag load failed'); };
  document.head.appendChild(script);
})();

// KH Radio Skin public default, 2026-07-25. Use ?khskin=0 to opt out in this browser.
(function () {
  const script = document.createElement('script');
  script.src = '/static/plugins/receiver/kh_radio_skin.js?v=20260726-restore2';
  script.onload = function () { console.log('[KHRadioSkin] script tag loaded'); };
  script.onerror = function () { console.error('[KHRadioSkin] script tag load failed'); };
  document.head.appendChild(script);
})();


