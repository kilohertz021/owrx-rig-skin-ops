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

body.theme-rig #openwebrx-panels-container-right {
  top: 92px !important;
  bottom: 8px !important;
  height: auto !important;
  justify-content: flex-start !important;
  align-items: flex-end !important;
  overflow-y: auto !important;
  overflow-x: visible !important;
  scrollbar-width: thin;
}

body.theme-rig #openwebrx-panel-receiver {
  max-height: calc(100vh - 106px) !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  -webkit-overflow-scrolling: touch;
  margin-top: 0 !important;
}
`;
    document.head.appendChild(style);
  }


  function cleanupKhRadioSkin() {
    if (document.body) document.body.classList.remove("kh-radio-skin");
    const badge = document.getElementById("kh-radio-skin-badge");
    if (badge) badge.remove();
    const style = document.getElementById("kh-radio-skin-style");
    if (style) style.remove();
  }
  function applyState() {
    cleanupKhRadioSkin();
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


  function clampDxWindowHeader() {
    const dx = document.getElementById("owrx-rig-dx");
    if (!dx) return;
    const rect = dx.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const header = document.getElementById("openwebrx-header") || document.querySelector("header") || document.querySelector("#openwebrx-top-bar");
    const headerBottom = header ? header.getBoundingClientRect().bottom : 112;
    const minTop = Math.max(0, Math.round(headerBottom + 8));
    if (rect.top >= minTop) return;
    const currentTop = Number.parseFloat(dx.style.top);
    const nextTop = Number.isFinite(currentTop) ? currentTop + (minTop - rect.top) : minTop;
    dx.style.top = Math.round(nextTop) + "px";
    if (window.getComputedStyle(dx).position === "static") dx.style.position = "fixed";
  }

  function startDxWindowHeaderGuard() {
    window.setInterval(clampDxWindowHeader, 400);
  }
  function start() {
    ensureStyle();
    applyState();
    forceRigWhenAvailable();
    startExternalKnobAnimator();
    startDxWindowHeaderGuard();
    window.setInterval(cleanupKhRadioSkin, 1000);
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
