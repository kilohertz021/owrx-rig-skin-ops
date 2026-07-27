from pathlib import Path
import re

base = Path('/usr/lib/python3/dist-packages/htdocs')
rx = base / 'plugins/receiver'
stamp = '20260726-rescue3'
init = rx / 'init.js'
index = base / 'index.html'
plugins = base / 'plugins.js'

for path in (init, index, plugins):
    backup = path.with_name(path.name + '.before-' + stamp)
    backup.write_text(path.read_text())

s = init.read_text()
start = s.index('// Rescue cleanup, 2026-07-26')
s = s[:start].rstrip() + r'''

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
''' + '\n'
init.write_text(s)

s = index.read_text()
s = re.sub(r'static/plugins\.js(?:\?v=[^\"]*)?', f'static/plugins.js?v={stamp}', s)
index.write_text(s)

s = plugins.read_text()
s = re.sub(r'/init\.js(?:\?v=[^\"\']*)?', f'/init.js?v={stamp}', s)
plugins.write_text(s)