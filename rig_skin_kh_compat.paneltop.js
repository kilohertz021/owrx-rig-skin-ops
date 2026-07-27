(function () {
  "use strict";

  const PARAM_NAME = "macrodeck";
  const STORAGE_KEY = "kh_macrodeck_enabled";
  const STYLE_ID = "kh-rig-macrodeck-compat-style";
  const DEG_PER_STEP = 15;

  let localKnobInputUntil = 0;
  let lastFrequency = null;
  let knobPollStarted = false;

  function params() {
    return new URLSearchParams(window.location.search);
  }

  function macroDeckActive() {
    const p = params();
    return p.get(PARAM_NAME) === "1" || localStorage.getItem(STORAGE_KEY) === "1";
  }

  function forceRigRequested() {
    return params().get("rigskin") === "1";
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
body.kh-macrodeck-active #kh-macrodeck-overlay {
  top: 112px !important;
  right: 14px !important;
  padding: 7px 10px !important;
  border-radius: 8px !important;
  font-size: 12px !important;
}

body.theme-rig.kh-macrodeck-active #openwebrx-panel-receiver {
  scrollbar-width: thin;
}

@media (max-height: 560px) and (orientation: landscape) {
  body.theme-rig.kh-macrodeck-active #openwebrx-panel-receiver {
    top: var(--kh-rig-panel-top, 112px) !important;
    bottom: auto !important;
    transform: none !important;
    max-height: calc(100vh - var(--kh-rig-panel-top, 112px) - 8px) !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    -webkit-overflow-scrolling: touch;
  }

  body.theme-rig.kh-macrodeck-active #openwebrx-panels-container-right {
    top: 0 !important;
    bottom: auto !important;
    transform: none !important;
    max-height: 100vh !important;
  }

  body.theme-rig.kh-macrodeck-active #kh-macrodeck-overlay {
    top: 64px !important;
    right: 10px !important;
  }
}
`;
    document.head.appendChild(style);
  }

  function applyState() {
    if (!document.body) return;
    document.body.classList.toggle("kh-macrodeck-active", macroDeckActive());
  }

  function selectRigTheme() {
    const select = document.getElementById("openwebrx-themes-listbox");
    if (!select || !select.querySelector('option[value="rig"]')) return false;

    if (window.UI && typeof window.UI.setTheme === "function") {
      window.UI.setTheme("rig");
    } else {
      select.value = "rig";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      if (window.jQuery) window.jQuery(select).trigger("change");
    }
    return true;
  }

  function forceRigWhenAvailable() {
    if (!forceRigRequested()) return;
    let tries = 0;
    const timer = window.setInterval(function () {
      tries += 1;
      if (selectRigTheme() || tries >= 60) {
        window.clearInterval(timer);
      }
    }, 250);
  }

  function getTuningStepHz() {
    const select = document.getElementById("openwebrx-tuning-step-listbox");
    const value = select ? Number(select.value) : NaN;
    return Number.isFinite(value) && value > 0 ? value : 1000;
  }

  function matrixAngle(transform) {
    if (!transform || transform === "none") return 0;
    const match = transform.match(/matrix\(([^)]+)\)/);
    if (!match) return 0;
    const parts = match[1].split(",").map(Number);
    if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return 0;
    return Math.atan2(parts[1], parts[0]) * 180 / Math.PI;
  }

  function markLocalKnobInput() {
    localKnobInputUntil = Date.now() + 650;
  }

  function wireKnobLocalInput(knob) {
    if (!knob || knob.dataset.khRigCompatWired === "1") return;
    knob.dataset.khRigCompatWired = "1";
    knob.addEventListener("pointerdown", markLocalKnobInput, true);
    knob.addEventListener("pointermove", markLocalKnobInput, true);
    knob.addEventListener("wheel", markLocalKnobInput, true);
  }

  function animateKnobForExternalTune(deltaHz) {
    const face = document.querySelector("#owrx-rig-knob .owrx-rig-knob-face");
    if (!face) return;
    const stepHz = getTuningStepHz();
    let steps = Math.round(deltaHz / stepHz);
    if (!steps && deltaHz) steps = deltaHz > 0 ? 1 : -1;
    steps = Math.max(-24, Math.min(24, steps));
    const currentAngle = matrixAngle(window.getComputedStyle(face).transform);
    face.style.transform = "rotate(" + (currentAngle + steps * DEG_PER_STEP) + "deg)";
  }


  function mainWaterfallTop() {
    const candidates = Array.prototype.slice.call(document.querySelectorAll("canvas, #openwebrx-waterfall-container, #waterfall-container"));
    let best = null;
    candidates.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width < window.innerWidth * 0.42 || rect.height < 40) return;
      if (rect.top < 70 || rect.top > window.innerHeight - 80) return;
      if (best === null || rect.top < best) best = rect.top;
    });
    return best;
  }

  function updateRigPanelTop() {
    if (!document.documentElement) return;
    const landscape = window.innerWidth > window.innerHeight;
    const low = window.innerHeight <= 560;
    if (!(landscape && low)) {
      document.documentElement.style.removeProperty("--kh-rig-panel-top");
      return;
    }
    const wfTop = mainWaterfallTop();
    const fallback = Math.min(230, Math.max(112, window.innerHeight * 0.36));
    const top = Math.round(Math.min(window.innerHeight - 190, Math.max(96, wfTop || fallback)));
    document.documentElement.style.setProperty("--kh-rig-panel-top", top + "px");
  }
  function startExternalKnobAnimator() {
    if (knobPollStarted) return;
    knobPollStarted = true;
    window.setInterval(function () {
      const knob = document.getElementById("owrx-rig-knob");
      wireKnobLocalInput(knob);

      if (!document.body || !document.body.classList.contains("theme-rig")) {
        lastFrequency = null;
        return;
      }
      if (!window.UI || typeof window.UI.getFrequency !== "function") return;

      const freq = Number(window.UI.getFrequency());
      if (!Number.isFinite(freq) || freq <= 0) return;
      if (lastFrequency === null) {
        lastFrequency = freq;
        return;
      }
      if (freq === lastFrequency) return;

      const delta = freq - lastFrequency;
      lastFrequency = freq;
      if (Date.now() <= localKnobInputUntil) return;
      animateKnobForExternalTune(delta);
    }, 120);
  }

  function start() {
    ensureStyle();
    applyState();
    forceRigWhenAvailable();
    startExternalKnobAnimator();
    updateRigPanelTop();
    window.addEventListener("resize", updateRigPanelTop);
    window.setInterval(updateRigPanelTop, 750);
    window.addEventListener("storage", applyState);
    const observer = new MutationObserver(applyState);
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();

