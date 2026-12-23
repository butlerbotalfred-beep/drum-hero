# One command builds the whole app into a single file: python3 build.py
# The output depends only on the files in src/, so two builds in a row are byte-identical.
import glob, hashlib, os, sys
here = os.path.dirname(os.path.abspath(__file__))
shell = open(os.path.join(here, 'src', 'shell.html'), encoding='utf-8').read()
# The parts are named here, in order, so a stray file in src/ is never built in by accident.
PARTS = ['1-core.js', '2-charts.js', '3-game.js', '4-midi.js', '5-screens.js', '6-settings.js', '7-kit.js', '8-skin.js', '9-hw3d.js', '10-crowd3d.js', '11-barnhd.js', '12-kids.js']
found = sorted(os.path.basename(f) for f in glob.glob(os.path.join(here, 'src', '*.js')))
assert found == sorted(PARTS), 'src/ holds %s but build.py expects %s' % (found, PARTS)
js = '\n'.join(open(os.path.join(here, 'src', f), encoding='utf-8').read() for f in PARTS)
assert '</script' not in js
assert shell.count('/*__JS__*/') == 1, 'src/shell.html must contain the /*__JS__*/ marker exactly once'
out = shell.replace('/*__JS__*/', js)
os.makedirs(os.path.join(here, 'dist'), exist_ok=True)
data = out.encode('utf-8')
open(os.path.join(here, 'dist', 'index.html'), 'wb').write(data)
print('dist/index.html', len(data), 'bytes,', out.count('\n'), 'lines, sha256', hashlib.sha256(data).hexdigest())
