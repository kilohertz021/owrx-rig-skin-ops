from pathlib import Path
import re

base = Path('/usr/lib/python3/dist-packages/htdocs')
rx = base / 'plugins/receiver'
stamp = '20260726-expgate1'

files = [base / 'index.html', base / 'plugins.js', rx / 'init.js']
existing_compat = rx / 'rig_exp_compat.js'
if existing_compat.exists():
    files.append(existing_compat)

for path in files:
    path.with_name(path.name + '.before-' + stamp).write_text(path.read_text())

(rx / 'init.js').write_text(Path('/tmp/init.expgate1.js').read_text())
(rx / 'rig_exp_compat.js').write_text(Path('/tmp/rig_exp_compat.exp1.js').read_text())

index = base / 'index.html'
s = index.read_text()
s = re.sub(r'static/plugins\.js(?:\?v=[^\"]*)?', f'static/plugins.js?v={stamp}', s)
index.write_text(s)

plugins = base / 'plugins.js'
s = plugins.read_text()
s = re.sub(r'/init\.js(?:\?v=[^\"\']*)?', f'/init.js?v={stamp}', s)
plugins.write_text(s)