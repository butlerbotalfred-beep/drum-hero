# Turns the words of the logo into outline paths from the embedded Exo 2 font (800 italic), so the app draws its logo
# as shapes (Path2D) and never writes text on a canvas. Output: a JS constant pasted into src/11-barnhd.js (HD_LOGO).
#   python3 tools/logo_paths.py
import io, json, re
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f = TTFont('tools/exo2-800i.woff2'); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
out = {}
for word in ['DRUM', 'HERO']:
    pen = SVGPathPen(gs); x = 0
    for ch in word:
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(pen, (1 / upm, 0, 0, -1 / upm, x, 0)))   # y down, 1 em = 1 unit
        x += gs[g].width / upm
    d = re.sub(r'-?\d+\.\d+', lambda m: ('%.4f' % float(m.group())).rstrip('0').rstrip('.'), pen.getCommands())
    out[word] = {'d': d, 'w': round(x, 4)}
print('const HD_LOGO = ' + json.dumps(out) + ';')
