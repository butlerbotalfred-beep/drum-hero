# M17: round drums in the flat highway too (notes and hit-line targets). Applied to src/3-game.js; safe to re-run.
import sys
p = sys.argv[1] if len(sys.argv) > 1 else 'src/3-game.js'
s = open(p).read()
if 'function drumPath(' in s:
    print('already patched'); sys.exit(0)
rep = [
("""function blockPath(x, y, hw, hh, p) {""",
"""// A round drum seen from a little above: a coloured shell between two ellipses, its head the top ellipse.
function drumPath(x, y, hw, hh) {
  const ry = hh * 0.42, top = y - hh + ry, bot = y + hh - ry;
  cx.beginPath(); cx.moveTo(x - hw, top); cx.lineTo(x - hw, bot); cx.ellipse(x, bot, hw, ry, 0, Math.PI, 0, true);
  cx.lineTo(x + hw, top); cx.ellipse(x, top, hw, ry, 0, 0, Math.PI, true); cx.closePath();
}
function drumHead(x, y, hw, hh) { const ry = hh * 0.42; cx.beginPath(); cx.ellipse(x, y - hh + ry, hw * 0.98, ry * 0.98, 0, 0, Math.PI * 2); }
function blockPath(x, y, hw, hh, p) {"""),
("""    blockPath(x, y, hw, hh, p);
    edge();
    if (!hollow) {
      cx.fillStyle = lo; cx.fillRect(x - hw + p * 0.5, y + hh * 0.35, hw * 2 - p, hh * 0.65 - p * 0.5);   // front face
      cx.fillStyle = hi; cx.fillRect(x - hw + p, y - hh + p * 0.4, hw * 2 - p * 2, p * 0.8);                 // lit top edge
      cx.strokeStyle = hi; cx.lineWidth = Math.max(1, p * 0.6); cx.strokeRect(x - hw * 0.55, y - hh * 0.55, hw * 1.1, hh * 0.75);   // the head, set in
      cx.strokeStyle = color; cx.lineWidth = Math.max(1.5, u * 0.16);
    }
    if (accent && !hollow) { blockPath(x, y, hw, hh, p); cx.strokeStyle = '#fff'; cx.stroke(); }""",
"""    drumPath(x, y, hw, hh);
    edge();
    if (!hollow) {
      const ry = hh * 0.42, bot = y + hh - ry;
      cx.fillStyle = lo; cx.beginPath(); cx.ellipse(x, bot, hw, ry, 0, 0, Math.PI); cx.lineTo(x - hw, bot - ry * 0.5); cx.ellipse(x, bot - ry * 0.5, hw, ry, 0, Math.PI, 0, true); cx.closePath(); cx.fill();   // the shell's shaded lower edge
      // Tension lugs: small chrome posts down the shell's side.
      cx.fillStyle = '#c9ced8';
      for (const f of [-0.78, -0.3, 0.3, 0.78]) { const lx = x + hw * f, ly = y - hh + ry * (1 + 0.55 * Math.sqrt(1 - f * f)); cx.beginPath(); cx.roundRect(lx - hw * 0.045, ly + ry * 0.25, hw * 0.09, (bot - ly) * 0.62, hw * 0.04); cx.fill(); }
      cx.strokeStyle = '#b8bec9'; cx.lineWidth = Math.max(1, p * 0.55); cx.beginPath(); cx.ellipse(x, bot, hw, ry, 0, 0, Math.PI); cx.stroke();   // the bottom hoop
      drumHead(x, y, hw, hh); cx.fillStyle = tint ? shade(color, 0.25) : shade(color, lit ? 0.85 : 0.72); cx.fill();   // the head (an orange or red note keeps its colour)
      cx.strokeStyle = lit ? '#ffffff' : '#d9dbe2'; cx.lineWidth = Math.max(1.5, p * 0.8); cx.stroke();                // the chrome top hoop
      cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = Math.max(0.75, p * 0.25); cx.stroke();
      cx.strokeStyle = color; cx.lineWidth = Math.max(1.5, u * 0.16);
    }
    if (accent && !hollow) { drumPath(x, y, hw, hh); cx.strokeStyle = '#fff'; cx.stroke(); }"""),
("""      const hw = lw * 0.36, p = u * 0.3;
      blockPath(x, hitY, hw, u, p);
      cx.globalAlpha = flash ? 0.85 : 0.16; cx.fill(); cx.globalAlpha = flash ? 1 : 0.75; cx.stroke(); cx.globalAlpha = 1;
      cx.fillRect(x - hw + p, hitY - u - u * 0.1, hw * 2 - p * 2, u * 0.2);          // its top edge""",
"""      const hw = lw * 0.36;
      drumPath(x, hitY, hw, u);
      cx.globalAlpha = flash ? 0.85 : 0.16; cx.fill(); cx.globalAlpha = flash ? 1 : 0.75; cx.stroke(); cx.globalAlpha = 1;
      drumHead(x, hitY, hw, u); cx.strokeStyle = '#d9dbe2'; cx.lineWidth = Math.max(2, u * 0.22); cx.stroke();   // a chrome hoop
      cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = Math.max(0.75, u * 0.06); cx.stroke();
      cx.beginPath(); cx.ellipse(x, hitY - u + u * 0.42, hw * 0.78, u * 0.42 * 0.72, 0, 0, Math.PI * 2);              // with a glowing ring inside it
      cx.strokeStyle = col; cx.globalAlpha = flash ? 1 : 0.85; cx.lineWidth = Math.max(1.5, u * 0.14); cx.stroke(); cx.globalAlpha = 1;"""),
]
for a, b in rep:
    if s.count(a) != 1: print('NOT FOUND:', a[:70]); sys.exit(1)
    s = s.replace(a, b)
open(p, 'w').write(s); print('patched', p)
