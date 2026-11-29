import sys, base64
sys.path.insert(0, sys.argv[1])
from glyphs import G
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
P = 100; ADV = 600
fb = FontBuilder(1000, isTTF=True)
names = ['.notdef', 'space'] + ['u%04X' % ord(c) for c in G]
fb.setupGlyphOrder(names)
cmap = {32: 'space'}; cmap.update({ord(c): 'u%04X' % ord(c) for c in G})
fb.setupCharacterMap(cmap)
glyphs = {}
def empty():
    p = TTGlyphPen(None); return p.glyph()
glyphs['.notdef'] = empty(); glyphs['space'] = empty()
adv = {}
for c, rows in G.items():
    cols = [x for row in rows for x, ch in enumerate(row) if ch == '#']
    lo, hi = min(cols), max(cols)
    adv['u%04X' % ord(c)] = (hi - lo + 2) * P
    pen = TTGlyphPen(None)
    for r, row in enumerate(rows):
        x = 0
        while x < len(row):
            if row[x] == '#':
                x2 = x
                while x2 < len(row) and row[x2] == '#': x2 += 1
                y0 = (6 - r) * P; y1 = y0 + P; a = (x - lo) * P + P // 2; b = (x2 - lo) * P + P // 2
                pen.moveTo((a, y0)); pen.lineTo((a, y1)); pen.lineTo((b, y1)); pen.lineTo((b, y0)); pen.closePath()
                x = x2
            else: x += 1
    glyphs['u%04X' % ord(c)] = pen.glyph()
fb.setupGlyf(glyphs)
adv['space'] = 400; adv['.notdef'] = ADV
fb.setupHorizontalMetrics({n: (adv[n], 0) for n in names})
fb.setupHorizontalHeader(ascent=850, descent=-250)
fb.setupNameTable({'familyName': 'Blockhead', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=850, sTypoDescender=-250, usWinAscent=850, usWinDescent=250, sTypoLineGap=0)
fb.setupPost()
fb.font.flavor = 'woff2'
import io; b = io.BytesIO(); fb.save(b)
open(sys.argv[2], 'wb').write(b.getvalue())
print(len(b.getvalue()), 'bytes')
