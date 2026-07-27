from pathlib import Path
import re
base = Path('/usr/lib/python3/dist-packages/htdocs')
rx = base / 'plugins/receiver'
stamp = '20260727-expgate2'
for path in (base/'index.html', base/'plugins.js', rx/'init.js'):
    path.with_name(path.name + '.before-' + stamp).write_text(path.read_text())
(rx/'init.js').write_text(Path('/tmp/init.expgate2-rawrig.js').read_text())
s = (base/'index.html').read_text()
s = re.sub(r'static/plugins\.js(?:\?v=[^\"]*)?', f'static/plugins.js?v={stamp}', s)
(base/'index.html').write_text(s)
s = (base/'plugins.js').read_text()
s = re.sub(r'/init\.js(?:\?v=[^\"\']*)?', f'/init.js?v={stamp}', s)
(base/'plugins.js').write_text(s)