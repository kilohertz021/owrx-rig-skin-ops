from pathlib import Path

base = Path('/usr/lib/python3/dist-packages/htdocs')
rx = base / 'plugins/receiver'
stamp = '20260726-rescue2'

init = rx / 'init.js'
index = base / 'index.html'
plugins = base / 'plugins.js'

for path in (init, index, plugins):
    backup = path.with_name(path.name + '.before-' + stamp)
    backup.write_text(path.read_text())

s = init.read_text()
rescue = r'''

// Rescue cleanup, 2026-07-26: remove stale Rig/KH browser state after rollback.
(function () {
  function cleanup() {
    if (document.body) {
      document.body.classList.remove('kh-radio-skin');
    }
    var badge = document.getElementById('kh-radio-skin-badge');
    if (badge) badge.remove();
    var khStyle = document.getElementById('kh-radio-skin-style');
    if (khStyle) khStyle.remove();

    var select = document.getElementById('openwebrx-themes-listbox');
    var wantsRig = (document.body && document.body.classList.contains('theme-rig')) || (select && select.value === 'rig');
    if (!wantsRig) return;

    if (window.UI && typeof window.UI.setTheme === 'function') {
      window.UI.setTheme('default');
      return;
    }
    if (select && select.querySelector('option[value="default"]')) {
      select.value = 'default';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      if (window.jQuery) window.jQuery(select).trigger('change');
    }
  }

  var tries = 0;
  var timer = window.setInterval(function () {
    tries += 1;
    cleanup();
    if (tries >= 80) window.clearInterval(timer);
  }, 250);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cleanup, { once: true });
  } else {
    cleanup();
  }
})();
'''
if 'Rescue cleanup, 2026-07-26' not in s:
    s = s.rstrip() + rescue + '\n'
init.write_text(s)

s = index.read_text()
s = __import__('re').sub(r'static/plugins\.js(?:\?v=[^\"]*)?', f'static/plugins.js?v={stamp}', s)
index.write_text(s)

s = plugins.read_text()
s = __import__('re').sub(r'/init\.js(?:\?v=[^\"\']*)?', f'/init.js?v={stamp}', s)
plugins.write_text(s)