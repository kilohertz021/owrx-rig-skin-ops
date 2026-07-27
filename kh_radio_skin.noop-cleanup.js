(function () {
  "use strict";

  function cleanupKhRadioSkin() {
    if (document.body) document.body.classList.remove("kh-radio-skin");
    const badge = document.getElementById("kh-radio-skin-badge");
    if (badge) badge.remove();
    const style = document.getElementById("kh-radio-skin-style");
    if (style) style.remove();
  }

  function start() {
    cleanupKhRadioSkin();
    window.setInterval(cleanupKhRadioSkin, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();