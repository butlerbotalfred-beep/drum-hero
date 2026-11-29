// ===================== The voxel barn skin: stage, crowd, song art, judgement word =====================
// Everything here is drawn by code from small pixel grids: there are no image files. The look is this game's own
// blocky "barn show" style, with its own characters, banners and drum emblem. It draws on two canvases behind the
// screens (#barn, painted once per window size, and #crowd, animated) and adds tomatoes, splats and confetti on top
// of the highway (skinTop, called from drawBoard). Nothing here touches timing or scoring.

function skRng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function skHash(t) { let h = 2166136261; for (const c of String(t)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const skRgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const skHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const skMix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// A tiny pixel buffer to paint into, then put on a canvas.
function skBuf(w, h) {
  const img = new ImageData(w, h), d = img.data;
  const set = (x, y, c, a = 255) => {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4;
    if (a >= 255) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
    else { const t = a / 255; d[i] += (c[0] - d[i]) * t; d[i + 1] += (c[1] - d[i + 1]) * t; d[i + 2] += (c[2] - d[i + 2]) * t; d[i + 3] = Math.max(d[i + 3], a); }
  };
  const get = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
  const rect = (x0, y0, rw, rh, f) => { for (let y = Math.max(0, y0 | 0); y < Math.min(h, y0 + rh); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(w, x0 + rw); x++) { const c = typeof f === 'function' ? f(x, y) : f; if (c) set(x, y, c); } };
  return { w, h, img, d, set, get, rect };
}
function skCanvas(buf) { const c = document.createElement('canvas'); c.width = buf.w; c.height = buf.h; c.getContext('2d').putImageData(buf.img, 0, 0); return c; }
// Draws a picture given as rows of letters, one colour per letter ('.' or ' ' is empty).
function skSprite(buf, x0, y0, rows, pal, k = 1) {
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = pal[row[x]]; if (c) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) buf.set(x0 + x * k + b, y0 + y * k + a, c); } });
}

// ---------- The drum emblem: a red drum with two crossed sticks ----------
const SK_EMBLEM = [
  '..S.......S..',
  '...S.....S...',
  '....S...S....',
  '.....S.S.....',
  '......S......',
  '.HWWWWWWWWWH.',
  'GHWWWWWWWWWHG',
  'GRRRRRRRRRRRG',
  'GRYRRRYRRRYRG',
  'GRRYRYRYRYRRG',
  'GRRRYRRRYRRRG',
  '.GGGGGGGGGGG.',
];
const SK_EMB_PAL = { S: [236, 206, 150], W: [246, 238, 220], H: [200, 190, 170], G: [222, 176, 58], R: [196, 40, 44], Y: [250, 214, 90] };
function skEmblemCanvas() { const b = skBuf(13, 12); skSprite(b, 0, 0, SK_EMBLEM, SK_EMB_PAL); return skCanvas(b); }

// The few block letters the painted logo needs (the same 5 by 7 shapes as the Blockhead font).
const SK_LETTERS = {
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};
function skWord(buf, x0, y0, word, col, k) {
  let x = x0;
  for (const ch of word) {
    const g = SK_LETTERS[ch];
    // a dark outline one pixel wide, then the letter
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) skSprite(buf, x + dx, y0 + dy, g.map(r => r.replace(/#/g, 'o')), { o: [30, 16, 8] }, k);
    skSprite(buf, x, y0, g, { '#': col }, k);
    skSprite(buf, x, y0, [g[0].replace(/#/g, 'h')], { h: skMix(col, [255, 255, 255], 0.45) }, k);
    x += 6 * k;
  }
}

// ---------- The barn ----------
// Painted at a low resolution (about 200 rows) and scaled up with hard pixel edges, then lantern light is added.
const SK = { barnKey: '', rail: null, lanterns: [], logo: null, people: [], peopleKey: '', mood: 0.5, state: 'idle', judgeAt: 0, lastG: null,
  tomatoes: [], splats: [], confetti: [], nextThrow: 0, lastStreakMark: 0, frameAt: 0, emblemUrl: '' };
function skPaintBarn(bw, bh) {
  const B = skBuf(bw, bh), R = skRng(1234567), F = skBuf(bw, bh);   // F: things in front of the balcony crowd
  const jit = (c, a) => c.map(v => v + (R() * 2 - 1) * a);
  const S = bh / 200, Y = v => Math.round(v * S), cxm = bw / 2;
  // Back wall: horizontal planks.
  const plankH = 5;
  const plankShade = []; for (let i = 0; i < bh / plankH + 2; i++) plankShade.push((R() - 0.5) * 22);
  const joints = []; for (let i = 0; i < bh / plankH + 2; i++) { const a = []; let x = Math.floor(R() * 30); while (x < bw) { a.push(x); x += 18 + Math.floor(R() * 26); } joints.push(a); }
  B.rect(0, 0, bw, bh, (x, y) => {
    const row = Math.floor(y / plankH), yy = y % plankH;
    let c = [82, 52, 30].map(v => v + plankShade[row]);
    if (yy === plankH - 1) c = [38, 22, 12];
    else if (joints[row].includes(x)) c = [44, 26, 14];
    else if (yy === 0) c = c.map(v => v + 10);
    if (R() < 0.04) c = c.map(v => v - 14);
    return jit(c, 5);
  });
  // A log: vertical (posts) or horizontal (beams), with grain and dark edges.
  const log = (x0, y0, w, h, vertical, base = [112, 72, 40]) => B.rect(x0, y0, w, h, (x, y) => {
    const along = vertical ? x - x0 : y - y0, n = vertical ? w : h;
    let c = base.map(v => v + (along === 0 || along === n - 1 ? -46 : along === 1 ? 14 : 0));
    if (((vertical ? y : x) * 7 + along * 13) % 23 === 0) c = c.map(v => v - 18);
    return jit(c, 6);
  });
  // Windows: night sky with stars, and a moon in the big one.
  const win = (x0, y0, w, h, moon) => {
    B.rect(x0, y0, w, h, (x, y) => jit(skMix([12, 18, 52], [40, 58, 118], (y - y0) / h), 3));
    for (let i = 0; i < w * h / 30; i++) B.set(x0 + R() * w, y0 + R() * h * 0.8, [230, 235, 255]);
    if (moon) B.rect(x0 + 4, y0 + 4, 6, 6, (x, y) => (x - x0 - 4 + y - y0 - 4) % 5 === 0 ? [200, 205, 180] : [235, 238, 214]);
    // frame and cross bars
    B.rect(x0 - 2, y0 - 2, w + 4, 2, [52, 32, 16]); B.rect(x0 - 2, y0 + h, w + 4, 3, [52, 32, 16]);
    B.rect(x0 - 2, y0, 2, h, [52, 32, 16]); B.rect(x0 + w, y0, 2, h, [52, 32, 16]);
    B.rect(x0 + w / 2 - 1, y0, 2, h, [60, 38, 20]); B.rect(x0, y0 + Math.round(h / 2) - 1, w, 2, [60, 38, 20]);
  };
  win(Math.round(cxm - 22), Y(13), 44, Y(22), true);
  win(Math.round(bw * 0.3 - 7), Y(14), 14, Y(18), false);
  win(Math.round(bw * 0.7 - 7), Y(14), 14, Y(18), false);
  // Roof: a tie beam, rafters rising to the middle, and posts.
  for (let i = 0; i < 2; i++) { // rafters as thick diagonal lines
    const dir = i ? -1 : 1, x0 = i ? bw : 0;
    for (let t = 0; t < bw / 2 + 10; t++) { const x = x0 + dir * t, y = Y(44) - t * (Y(52) / (bw / 2)); for (let k = 0; k < 6; k++) B.set(x, y + k, jit([96 - k * 6, 60 - k * 4, 32 - k * 2], 5)); }
  }
  log(0, Y(8), bw, 7, false, [104, 66, 36]);
  for (const fx of [0.12, 0.3, 0.7, 0.88]) log(Math.round(bw * fx - 4), 0, 8, bh, true);
  // Balcony: a wall behind it, its floor beam, and a railing (painted on its own layer, in front of the people there).
  const balTop = Y(36), balFloor = Y(52);
  log(0, balFloor, bw, 6, false, [98, 62, 34]);
  const railCol = [120, 80, 44];
  for (let x = 0; x < bw; x++) for (let k = 0; k < 3; k++) F.set(x, balTop + Y(5) + k, jit(railCol.map(v => v - k * 16), 5));
  for (let x = 2; x < bw; x += 7) for (let y = balTop + Y(5) + 3; y < balFloor; y++) { F.set(x, y, jit([92, 58, 30], 5)); F.set(x + 1, y, jit([70, 44, 22], 5)); }
  // Stone pillars at both sides, with moss.
  const stone = (x0, w) => {
    B.rect(x0, 0, w, bh, (x, y) => {
      const r = Math.floor(y / 5), off = r % 2 ? 3 : 0, cx2 = (x - x0 + off) % 7, cy2 = y % 5;
      if (cx2 === 0 || cy2 === 0) return jit([58, 58, 56], 4);
      const h = (skHash(r + ':' + Math.floor((x - x0 + off) / 7)) % 30) - 15;
      return jit([118 + h, 116 + h, 110 + h], 9);
    });
    for (let i = 0; i < bh / 6; i++) { const mx = x0 + R() * w, my = R() * bh, n = 3 + R() * 9; for (let j = 0; j < n; j++) B.set(mx + (R() - 0.5) * 6, my + (R() - 0.5) * 5, jit([66, 112, 40], 14)); }
  };
  const pw = Math.max(10, Math.round(bw * 0.04));
  stone(0, pw); stone(bw - pw, pw);
  // Floor: planks, lighter towards the front.
  const floorY = Y(150);
  B.rect(0, floorY, bw, bh - floorY, (x, y) => { const r = Math.floor((y - floorY) / 4), yy = (y - floorY) % 4; const t = (y - floorY) / (bh - floorY); let c = [70 + t * 40, 46 + t * 26, 26 + t * 12].map(v => v + (skHash('f' + r) % 16) - 8); if (yy === 3) c = c.map(v => v - 28); return jit(c, 5); });
  // Vines from the beams.
  for (const by of [Y(15), balFloor + 6]) for (let i = 0; i < bw / 9; i++) {
    const vx = Math.floor(R() * bw), n = 2 + Math.floor(R() * (by > Y(30) ? 10 : 16));
    for (let j = 0; j < n; j++) { B.set(vx, by + j, jit([60, 118, 40], 14)); if (R() < 0.35) B.set(vx + (R() < 0.5 ? -1 : 1), by + j, jit([86, 150, 52], 14)); }
  }
  // Banners: teal cloth, gold trim, a zigzag hem and the emblem.
  const banner = (cx0, y0, w, h, layer = B) => {
    const x0 = Math.round(cx0 - w / 2);
    for (let y = y0; y < y0 + h + 4; y++) for (let x = x0; x < x0 + w; x++) {
      const zig = y >= y0 + h ? Math.abs(((x - x0) % 6) - 3) : 9; if (y - (y0 + h) >= zig) continue;
      const edge = x === x0 || x === x0 + w - 1 || y === y0 || y - (y0 + h) === zig - 1;
      layer.set(x, y, edge ? jit([222, 178, 58], 6) : jit([30 + ((x - x0) % 4 === 0 ? -6 : 0), 128, 134], 5));
    }
    layer.rect(x0, y0 - 2, w, 2, [80, 50, 26]);
    skSprite(layer, Math.round(cx0 - 6), y0 + Math.round(h / 2 - 6), SK_EMBLEM, SK_EMB_PAL);
  };
  banner(bw * 0.2, Y(15) + 1, 18, Y(26));
  banner(bw * 0.8, Y(15) + 1, 18, Y(26));
  banner(bw * 0.39, balFloor + 6, 15, Y(20), F);
  banner(bw * 0.61, balFloor + 6, 15, Y(20), F);
  // Lanterns: a chain from a beam and a glowing box. Their light is added after scaling.
  SK.lanterns = [];
  const lantern = (x0, y0, chain, layer = B) => {
    for (let y = y0 - chain; y < y0; y++) layer.set(x0 + 2 + (y % 2), y, [60, 60, 66]);
    skSprite(layer, x0, y0, ['.KKK.', 'KYYYK', 'KYWYK', 'KYWYK', 'KYYYK', '.KKK.'], { K: [42, 34, 30], Y: [255, 200, 90], W: [255, 246, 200] });
    SK.lanterns.push([(x0 + 2.5) / bw, (y0 + 3) / bh]);
  };
  lantern(Math.round(bw * 0.4), Y(24), Y(9)); lantern(Math.round(bw * 0.6) - 5, Y(24), Y(9));
  lantern(Math.round(bw * 0.12) + 5, Y(80), Y(12), F); lantern(Math.round(bw * 0.88) - 10, Y(80), Y(12), F);
  lantern(Math.round(bw * 0.3) + 5, Y(104), Y(8)); lantern(Math.round(bw * 0.7) - 10, Y(104), Y(8));
  // Mossy stone blocks in the bottom corners.
  const block = (x0, y0, s) => B.rect(x0, y0, s, s, (x, y) => y - y0 < 3 ? jit([74, 124, 44], 16) : (x - x0) % s === 0 || (y - y0) === s - 1 ? jit([60, 60, 58], 5) : jit([120, 118, 112], 14));
  block(2, bh - 16, 14); block(15, bh - 12, 12); block(bw - 16, bh - 16, 14); block(bw - 27, bh - 12, 12);
  // Light: lanterns warm the wood near them; the rest of the barn sits in shade, darker at the edges.
  const L = SK.lanterns.map(([u, v]) => [u * bw, v * bh]);
  for (const buf of [B, F]) for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const i = (y * bw + x) * 4; if (!buf.d[i + 3]) continue;
    let l = 0.5;
    for (const [lx2, ly2] of L) { const dx = x - lx2, dy = (y - ly2) * 1.2; l += 0.85 * Math.exp(-(dx * dx + dy * dy) / (2 * 30 * 30 * S * S)); }
    const ex = Math.min(x, bw - x) / bw; l *= 0.75 + Math.min(0.25, ex);
    buf.d[i] = Math.min(255, buf.d[i] * l * 1.08); buf.d[i + 1] = Math.min(255, buf.d[i + 1] * l * 0.98); buf.d[i + 2] = Math.min(255, buf.d[i + 2] * l * 0.82);
  }
  return { back: skCanvas(B), front: skCanvas(F), balTop, balFloor, floorY };
}
// The logo sign shown at the top left while playing: DRUM HERO on a wood board, with the emblem hanging under it.
function skLogo() {
  if (SK.logoCanvas) return SK.logoCanvas;
  const L = skBuf(62, 40), R = skRng(5), jit = (c, a) => c.map(v => v + (R() * 2 - 1) * a);
  L.rect(0, 0, 62, 40, [36, 20, 10]);
  L.rect(2, 2, 58, 36, (x, y) => jit((y - 2) % 6 === 5 ? [70, 42, 22] : [124, 80, 42], 6));
  for (const [x, y] of [[3, 3], [57, 3], [3, 35], [57, 35]]) L.rect(x, y, 2, 2, [200, 170, 90]);
  skWord(L, 6, 5, 'DRUM', [255, 233, 196], 2);
  skWord(L, 6, 22, 'HERO', [255, 170, 60], 2);
  return SK.logoCanvas = skCanvas(L);
}
function skBarn() {
  const c = $('barn'), w = innerWidth, h = innerHeight, d = window.devicePixelRatio || 1, key = [w, h, d].join();
  if (SK.barnKey === key) return;
  SK.barnKey = key;
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  const bh = 200, bw = Math.max(120, Math.round(w / h * bh));
  // The smooth painter at the window's resolution (the pixel one if it is missing); both share one layout.
  const art = typeof skPaintBarnHD === 'function' ? skPaintBarnHD(c.width, c.height) : skPaintBarn(bw, bh);
  SK.art = art; SK.bw = bw; SK.bh = bh;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = !!art.hd;
  x.drawImage(art.back, 0, 0, c.width, c.height);
  // Lantern glow: soft light over the hard pixels.
  x.globalCompositeOperation = 'lighter';
  for (const [u, v] of SK.lanterns) {
    const px = u * c.width, py = v * c.height, r = c.height * 0.14;
    const gr = x.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, 'rgba(255,190,90,.55)'); gr.addColorStop(0.35, 'rgba(255,150,60,.16)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  x.globalCompositeOperation = 'source-over';
  // The hazy back crowd never moves, so it is painted once here with the barn, not every frame.
  if (typeof hdBackCrowd === 'function') { x.setTransform(d, 0, 0, d, 0, 0); x.imageSmoothingEnabled = true; hdBackCrowd(x, w, h, 0, false); x.setTransform(1, 0, 0, 1, 0, 0); }
  if (typeof hdBarnBlur === 'function') hdBarnBlur(c, d);
  SK.lists = {};
}

// ---------- The crowd ----------
// Each person is a 12 by 26 pixel figure with a big block head, made from a seed: skin, hair, hat, shirt and trousers.
// Five poses: standing, two cheering frames (arms up), booing (thumb down, angry brows) and throwing (arm back with a tomato).
const SK_SKIN = ['#f3cfa6', '#e5ad7e', '#c98b56', '#a06a3c', '#74492a', '#55321c'];
const SK_HAIR = ['#2a1a0e', '#4e3018', '#7a4c22', '#b5792e', '#e2bd5a', '#a8361a', '#d0d0d0', '#141414'];
const SK_SHIRT = ['#2f7f6f', '#9a3030', '#3a5f9f', '#6f3f8f', '#a07f2a', '#2f6f2f', '#8a4f2a', '#3f8faf', '#a04a6a', '#5a5a5a'];
const SK_PANTS = ['#3a3a52', '#4a3020', '#2a3a5a', '#3a4a2a', '#2e2e2e'];
const SK_HATS = ['none', 'straw', 'beanie', 'band', 'cap', 'hood', 'flower', 'bald', 'none', 'long'];
function skPerson(seed, dim) {
  const R = skRng(seed), pick = a => a[Math.floor(R() * a.length)];
  const p = { skin: skRgb(pick(SK_SKIN)), hair: skRgb(pick(SK_HAIR)), shirt: skRgb(pick(SK_SHIRT)), pants: skRgb(pick(SK_PANTS)), hat: pick(SK_HATS),
    hatCol: skRgb(pick(SK_SHIRT)), eye: skRgb(pick(['#2a1a10', '#2a4a7a', '#2a5a2a', '#3a2a1a'])), overalls: R() < 0.25, phase: R() * 6.28, speed: 0.8 + R() * 0.5 };
  const poses = {};
  for (const pose of ['idle', 'cheer', 'cheer2', 'boo', 'throw']) {
    // Painted 2 pixels in from the left of an 18-wide buffer so raised fists can reach past the shoulders.
    const B = skBuf(18, 26), b = { rect: (x, y, w, h, f) => B.rect(x + 2, y, w, h, typeof f === 'function' ? (xx, yy) => f(xx - 2, yy) : f), set: (x, y, c, a) => B.set(x + 2, y, c, a) }, d = (c, k = 0) => skMix(c.map(v => v * (1 + k)), [20, 12, 8], dim);
    const skin = p.skin, shirt = p.shirt, hx = 2, hy = 6;
    // body and legs
    b.rect(2, 14, 8, 8, (x, y) => d(shirt, x === 9 ? -0.22 : y === 14 ? 0.08 : 0));
    if (p.overalls) { b.rect(3, 14, 1, 4, d([50, 70, 120])); b.rect(8, 14, 1, 4, d([50, 70, 120])); b.rect(3, 18, 6, 4, (x) => d([58, 82, 140], x === 8 ? -0.2 : 0)); }
    else b.rect(2, 20, 8, 1, d([40, 26, 16]));
    b.set(5, 14, d(skin)); b.set(6, 14, d(skin, -0.1));
    b.rect(3, 22, 2, 4, d(p.pants)); b.rect(7, 22, 2, 4, d(p.pants, -0.15));
    // arms
    const arm = (x, top, len, hand = 'top') => { b.rect(x, top, 2, len, (xx) => d(shirt, xx === x + 1 && x > 5 ? -0.22 : 0)); };
    const handAt = (x, y, w = 2, h = 2) => b.rect(x, y, w, h, (xx) => d(skin, xx === x + w - 1 ? -0.15 : 0));
    if (pose === 'idle') { arm(0, 14, 7); handAt(0, 21); arm(10, 14, 7); handAt(10, 21); }
    if (pose === 'cheer') { arm(0, 3, 12); handAt(0, 1); arm(10, 3, 12); handAt(10, 1); }
    if (pose === 'cheer2') { arm(0, 5, 10); handAt(0, 3); arm(10, 5, 10); handAt(10, 3); }
    if (pose === 'boo') {
      // Both arms pushed out to the sides, each fist held level with a long, wide thumb jabbing straight down,
      // outside the body where it stands clear against the background.
      const ink = d([26, 14, 8]), out = (x, y, w, h) => b.rect(x, y, w, h, (xx) => xx < 2 || xx > 9 ? ink : null);
      for (const [fx, tx] of [[-2, -2], [10, 12]]) { out(fx - 1, 14, 6, 5); out(tx - 1, 18, 4, 6); }
      arm(0, 14, 3); arm(10, 14, 3);
      for (const [fx, tx] of [[-2, -2], [10, 12]]) {
        b.rect(fx, 15, 4, 3, (xx, yy) => d(skin, yy === 15 ? 0.1 : yy === 17 ? -0.15 : 0));
        b.rect(fx + (tx === fx ? 1 : 1), 16, 2, 1, d(skin, -0.28));
        b.rect(tx, 18, 2, 4, (xx, yy) => d(skin, xx === tx + 1 ? -0.1 : 0.06)); b.rect(tx, 22, 2, 1, d(skin, -0.35));
      }
    }
    if (pose === 'throw') { arm(0, 14, 7); handAt(0, 21); arm(10, 5, 10); handAt(10, 3); b.rect(9, 0, 3, 3, d([214, 40, 36])); b.set(10, 0, d([80, 150, 50])); }
    // head
    b.rect(hx, hy, 8, 8, (x, y) => d(skin, x === hx + 7 ? -0.18 : y === hy + 7 ? -0.08 : 0));
    const angry = pose === 'boo' || pose === 'throw', happy = pose === 'cheer' || pose === 'cheer2';
    const hair = p.hair;
    if (p.hat !== 'bald') { b.rect(hx, hy, 8, 1, d(hair)); b.set(hx, hy + 1, d(hair)); b.set(hx + 7, hy + 1, d(hair, -0.2)); if (R() < 0.5) b.set(hx + 1 + Math.floor(R() * 6), hy + 1, d(hair)); }
    if (p.hat === 'long' || p.hat === 'flower') { b.rect(hx - 1, hy, 1, 10, d(hair)); b.rect(hx + 8, hy, 1, 10, d(hair, -0.2)); }
    // eyes, brows, nose, mouth
    b.set(hx + 1, hy + 3, d([250, 250, 250])); b.set(hx + 2, hy + 3, d(p.eye)); b.set(hx + 5, hy + 3, d(p.eye)); b.set(hx + 6, hy + 3, d([235, 235, 235]));
    if (angry) { const bc = d([40, 22, 14]); b.set(hx, hy + 1, bc); b.set(hx + 1, hy + 1, bc); b.set(hx + 2, hy + 2, bc); b.set(hx + 7, hy + 1, bc); b.set(hx + 6, hy + 1, bc); b.set(hx + 5, hy + 2, bc); }
    else { b.set(hx + 1, hy + 2, d(hair, -0.2)); b.set(hx + 2, hy + 2, d(hair, -0.2)); b.set(hx + 5, hy + 2, d(hair, -0.2)); b.set(hx + 6, hy + 2, d(hair, -0.2)); }
    b.set(hx + 3, hy + 4, d(skin, -0.2)); b.set(hx + 4, hy + 4, d(skin, -0.25));
    const m = d([70, 24, 20]);
    if (happy) { b.rect(hx + 2, hy + 5, 4, 2, m); b.set(hx + 3, hy + 6, d([200, 80, 80])); b.set(hx + 4, hy + 6, d([200, 80, 80])); if (pose === 'cheer2') b.rect(hx + 2, hy + 5, 4, 1, m); }
    else if (angry) { b.rect(hx + 3, hy + 5, 2, 1, m); b.set(hx + 2, hy + 6, m); b.set(hx + 5, hy + 6, m); b.set(hx + 1, hy + 7, m); b.set(hx + 6, hy + 7, m); }   // a frown: corners down
    else { b.set(hx + 3, hy + 6, m); b.set(hx + 4, hy + 6, m); }
    if (p.hat === 'bald') { b.rect(hx, hy + 5, 8, 3, (x, y) => (y === hy + 5 && x > hx + 1 && x < hx + 6) || (happy && x > hx + 1 && x < hx + 6) ? null : d(hair)); }
    // hats
    const hc = p.hatCol;
    if (p.hat === 'straw') { b.rect(0, hy - 1, 12, 1, d([200, 166, 80])); b.rect(hx + 1, hy - 3, 6, 2, d([226, 192, 104])); b.rect(hx + 1, hy - 2, 6, 1, d(hc, -0.2)); }
    if (p.hat === 'beanie') { b.rect(hx, hy - 2, 8, 3, (x, y) => d(hc, (x + y) % 2 ? -0.1 : 0)); b.rect(hx, hy + 1, 8, 1, d(hc, -0.3)); }
    if (p.hat === 'band') b.rect(hx, hy + 1, 8, 1, d(hc));
    if (p.hat === 'cap') { b.rect(hx, hy - 1, 8, 2, d(hc)); b.rect(hx - 1, hy + 1, 7, 1, d(hc, -0.3)); }
    if (p.hat === 'hood') { b.rect(hx - 1, hy - 1, 10, 1, d(hc)); b.rect(hx - 1, hy, 1, 9, d(hc)); b.rect(hx + 8, hy, 1, 9, d(hc, -0.25)); b.rect(hx, hy, 8, 1, d(hc)); }
    if (p.hat === 'flower') for (const fx of [hx, hx + 2, hx + 5, hx + 7]) b.set(fx, hy - 1, d(fx % 2 ? [250, 240, 120] : [255, 255, 255]));
    poses[pose] = skCanvas(B);
  }
  p.poses = poses;
  return p;
}
// Where people stand: rows on both sides of the highway (back rows smaller and darker) and along the balcony.
function skPlace(mode) { SK.people = skPeopleFor(mode); }
// The people of the Play screen or of the menus, placed for this window size (kept until the size changes).
function skPeopleFor(mode) {
  const w = innerWidth, h = innerHeight, key = [w, h, mode, !!prefs.flat].join();
  SK.lists = SK.lists || {};
  if (SK.lists[mode] && SK.lists[mode].key === key) return SK.lists[mode].out;
  const R = skRng(99), out = [];
  let seed = 7;
  const add = (x, y, s, dim, row, face) => { const sd = seed++; out.push(Object.assign(skPerson(sd * 7919, dim), { x, y, s, row, seed: sd, dim, face: face || 0, lag: ((sd * 0.381) % 1) * 900 })); };
  if (mode === 'play') {
    const bal = SK.art ? SK.art.balFloor / SK.bh * h : h * 0.31;
    // balcony: people from wall to wall except the middle (where the far end of the highway is)
    const sb = h / 200 * 0.95;
    for (let x = w * 0.08; x < w * 0.93; x += sb * 13 + R() * sb * 6) if (Math.abs(x - w / 2) > w * 0.06) add(x, bal - sb * 2, sb, 0.35, 0, x < w / 2 ? 0.25 : -0.25);
    // floor rows on both sides (the game canvas fills the window on Play; before it is shown, use the window's size)
    const W0 = W, H0 = H; if (!W || !H) { W = w; H = h; }
    const G = geom();
    const rows = [[0.5, h / 185, 0.3], [0.59, h / 150, 0.22], [0.7, h / 122, 0.14], [0.84, h / 98, 0.07], [1.05, h / 76, 0]];   // larger and closer (25 November polish)
    rows.forEach(([fy, s, dim], ri) => {
      const y = h * fy, edgeL = G.xAt(0, Math.min(y, H)) - s * 2;
      const n = Math.max(1, Math.floor(edgeL / (s * 12.5)));
      for (let side = 0; side < 2; side++) for (let i = 0; i < n; i++) {
        const xx = (i + 0.5) * edgeL / n + (R() - 0.5) * s * 3, x = side ? w - xx : xx;
        add(x, y, s, dim, ri + 1, side ? -0.6 : 0.6);
      }
    });
    W = W0; H = H0;
  } else {
    // menus: a few people in each bottom corner
    const s = h / 120;
    for (let side = 0; side < 2; side++) for (let i = 0; i < 3; i++) { const xx = s * 8 + i * s * 12; add(side ? w - xx : xx, h + s * 4 - (i % 2) * s * 2, s, 0.1, 3); }
  }
  out.sort((a, b) => a.row - b.row || a.y - b.y);
  for (const p of out) p.h = 26 * p.s * 0.96;
  SK.lists[mode] = { key, out };
  return out;
}
// The crowd's mood follows the playing: up with hits, down with misses. It cheers above two thirds, boos under one third.
function skinMood() { return { mood: SK.mood, state: SK.state, rail: SK.state === 'cheer' ? '#ffcf4a' : SK.state === 'boo' ? '#ff5a4a' : '#35d0ff' }; }
function skSetState(st) {
  if (SK.state === st) return;
  SK.state = st;
  document.body.classList.toggle('mood-cheer', st === 'cheer');
  document.body.classList.toggle('mood-boo', st === 'boo');
}
function skinJudge(g, f) {
  if (SK.lastG !== g) { SK.lastG = g; SK.mood = 0.5; SK.lastStreakMark = 0; SK.tomatoes = []; SK.splats = []; skSetState('idle'); }
  if (g.calib) return;
  const step = { perfect: 0.045, good: 0.03, ok: -0.012, miss: -0.085 }[f.grade] || 0;
  if (f.grade === 'miss' && SK.mood > 0.6) SK.mood = 0.6;   // a cheering crowd turns quickly: about four misses in a row and it boos
  SK.mood = Math.max(g.chart && g.chart.kid ? 0.5 : 0, Math.min(1, SK.mood + step));   // a young player's crowd only ever cheers him on
  const st = g.streak >= 16 || SK.mood > (SK.state === 'cheer' ? 0.6 : 0.68) ? 'cheer' : SK.mood < (SK.state === 'boo' ? 0.4 : 0.32) ? 'boo' : 'idle';
  skSetState(st);
  // The judgement word: Perfect!, Good, Early or Late, Miss.
  const el = $('judge'), word = f.grade === 'perfect' ? 'Perfect!' : f.grade === 'good' ? 'Good' : f.grade === 'ok' ? (f.off < 0 ? 'Early' : 'Late') : g.chart && g.chart.kid ? 'Oops' : 'Miss';
  const cls = f.grade === 'ok' ? (f.off < 0 ? 'early' : 'late') : f.grade;
  if (el.textContent !== word) el.textContent = word;
  el.className = cls; void el.offsetWidth; el.classList.add('pop');
  SK.judgeAt = performance.now();
  // Confetti every 25 in a row.
  if (!prefs.fxLow && g.streak >= 25 && Math.floor(g.streak / 25) > SK.lastStreakMark) { SK.lastStreakMark = Math.floor(g.streak / 25); skConfetti(80); }
  if (g.streak < 25) SK.lastStreakMark = 0;
}
function skConfetti(n) {
  const cols = [...LANES.map(cssColor), '#ffffff'], now = performance.now();
  for (let i = 0; i < n && SK.confetti.length < 240; i++) SK.confetti.push({ x: Math.random() * innerWidth, y: -Math.random() * innerHeight * 0.2, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, c: cols[i % cols.length], at: now, ph: Math.random() * 6 });
}
// A booing person throws a tomato now and then. It flies over the stage and lands beside the highway.
function skThrow(now) {
  const G = geom(), cands = SK.people.filter(p => p.row >= 1);
  if (!cands.length) return;
  const p = cands[Math.floor(Math.random() * cands.length)];
  p.throwAt = now;
  const left = p.x < innerWidth / 2, ty = innerHeight * (0.55 + Math.random() * 0.3);
  const tx = left ? G.xAt(LANES.length + 0.1, ty) + Math.random() * innerWidth * 0.04 : G.xAt(-0.1, ty) - Math.random() * innerWidth * 0.04;
  SK.tomatoes.push({ x0: p.x + p.s * 4, y0: p.y - p.s * 24, x1: tx, y1: ty, at: now + 260, dur: 650 + Math.random() * 200, s: Math.max(3, innerHeight / 150) });
}
// Drawn on the highway canvas, last: tomatoes in the air, splats, confetti.
function skinTop(c, G, g, now) {
  if (prefs.fxLow) { SK.tomatoes = []; SK.confetti = []; }
  for (const t of SK.tomatoes) {
    const p = (now - t.at) / t.dur;
    if (p < 0) continue;
    if (p >= 1) { t.done = true; SK.splats.push({ x: t.x1, y: t.y1, s: t.s, at: now, seed: Math.floor(Math.random() * 1e9) }); continue; }
    const x = t.x0 + (t.x1 - t.x0) * p, y = t.y0 + (t.y1 - t.y0) * p - Math.sin(p * Math.PI) * innerHeight * 0.22, s = t.s * (1 + p * 0.6);
    c.fillStyle = '#d6282a'; c.fillRect(x - s * 1.5, y - s * 1.5, s * 3, s * 3);
    c.fillStyle = '#ff5a4a'; c.fillRect(x - s * 1.5, y - s * 1.5, s * 1.5, s);
    c.fillStyle = '#9a1a1c'; c.fillRect(x, y + s * 0.5, s * 1.5, s);
    c.fillStyle = '#4caf3a'; c.fillRect(x - s * 0.5, y - s * 2.3, s, s * 0.8);
  }
  SK.tomatoes = SK.tomatoes.filter(t => !t.done);
  SK.splats = SK.splats.filter(sp => now - sp.at < 2600);
  for (const sp of SK.splats) {
    const R = skRng(sp.seed), a = Math.min(1, (2600 - (now - sp.at)) / 900);
    c.globalAlpha = a * 0.9;
    for (let i = 0; i < 16; i++) { const ang = R() * 6.28, d = R() * sp.s * 4, k = sp.s * (0.6 + R() * 0.9); c.fillStyle = i % 3 ? '#c8202a' : '#ff4a3a'; c.fillRect(sp.x + Math.cos(ang) * d * 1.6, sp.y + Math.sin(ang) * d * 0.6, k, k); }
    c.fillStyle = '#4caf3a'; c.fillRect(sp.x, sp.y - sp.s, sp.s, sp.s * 0.7);
    c.globalAlpha = 1;
  }
  SK.confetti = SK.confetti.filter(q => now - q.at < 2600);
  for (const q of SK.confetti) {
    const t = (now - q.at) / 1000, x = q.x + q.vx * t + Math.sin(t * 5 + q.ph) * 14, y = q.y + q.vy * t, sz = Math.max(3, innerHeight / 220);
    c.globalAlpha = Math.min(1, (2600 - (now - q.at)) / 600); c.fillStyle = q.c; c.fillRect(x, y, sz * Math.abs(Math.cos(t * 7 + q.ph)) + 1, sz);
  }
  c.globalAlpha = 1;
}
// The modelled crowd's moods. The crowd as a whole is excited, happy, neutral, hesitant, angry or mocking; each person
// leans a little either way (their own nudge to the mood) and switches after their own short delay, so a change spreads.
function skCrowdMood(st, g) {
  const m = SK.mood;
  if (st === 'cheer') return (g && g.streak >= 25) || m > 0.84 ? 'excited' : 'happy';
  if (st === 'boo') return m < 0.18 ? 'mocking' : 'angry';
  return m < 0.45 ? 'hesitant' : m > 0.6 ? 'happy' : 'neutral';
}
function skPersonMood(p, tgt, g) {
  const nudge = ((p.seed * 0.618) % 1) - 0.5;   // -0.5 .. 0.5, fixed per person
  if (tgt === 'angry' && nudge > 0.25) return 'mocking';
  if (tgt === 'mocking' && nudge < -0.3) return 'angry';
  if (tgt === 'excited' && nudge < -0.35) return 'happy';
  if (tgt === 'hesitant' && nudge > 0.38) return 'neutral';
  return tgt;
}
// The crowd is redrawn about 30 times a second on its own canvas, behind the highway. It moves with the beat.
function skCrowdFrame(now) {
  const c = $('crowd'), d = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const x = c.getContext('2d');
  x.setTransform(d, 0, 0, d, 0, 0); x.imageSmoothingEnabled = false;
  const onPlay = screen === 'play';
  if (screen === 'settings') { if (SK.crowdSig !== 'settings') { x.clearRect(0, 0, w, h); SK.crowdSig = 'settings'; } return; }
  skPlace(onPlay ? 'play' : 'menu');
  const g = game;
  // Mood: while playing it follows the hits; on Results it follows the stars; on other screens the crowd just waits.
  if (onPlay && g && SK.judgeAt && now - SK.judgeAt > 900 && $('judge').textContent) $('judge').textContent = '';
  if (!onPlay) {
    const st = screen === 'results' && lastResult ? (lastResult.stars >= 4 ? 'cheer' : lastResult.stars <= 1 ? 'boo' : 'idle') : 'idle';
    skSetState(st);
  }
  let beat = 0, beats = now / 600;   // beats: a running count, so every person's frame steps at the same moments
  if (g && !g.paused) { const t = now - g.start; beat = ((t % g.beatMs) + g.beatMs) % g.beatMs / g.beatMs; beats = t / g.beatMs; }
  else beat = (now / 600) % 1;
  const st = SK.state, fx = !prefs.fxLow;
  if (onPlay && g && st === 'boo' && fx && !g.paused && now > SK.nextThrow) { SK.nextThrow = now + 1300 + Math.random() * 1800; if (SK.nextThrow - now < 9000) skThrow(now); }
  const balcony = SK.art && onPlay;
  // The modelled crowd, once its pictures are made; the pixel crowd stands in until then.
  // Pictures are made only off the Play screen (never while a song runs), the menu crowd's first, then the Play crowd's.
  let set = typeof c3Set === 'function' && c3Init() ? c3Set(SK.people) : null;
  if (set && !onPlay) c3Work([c3Set(skPeopleFor('menu')), c3Set(skPeopleFor('play'))]);
  // After a resize or a change of highway view the people stand at new sizes; until their own pictures are made
  // (off the Play screen), the same people's pictures at the old sizes are scaled to fit.
  const like = set && !c3Ready(set, 'neutral') && typeof c3Like === 'function' ? c3Like(set) : null;
  if (set && (like || c3Ready(set, 'neutral'))) {
    const src = i => like ? like[i] : [set, i];
    // The canvas is redrawn only when someone's pose or frame changes: every redraw of this full-window layer costs
    // the compositor a frame's worth of work, so the moods' frames step together on one clock.
    const tgt = skCrowdMood(st, g), draws = [];
    SK.people.forEach((p, i) => {
      const at = src(i); if (!at) return;
      const [os, oi] = at;
      const want = skPersonMood(p, tgt, g);
      if (!p.c3) p.c3 = { mood: want, next: want, at: 0 };
      if (want !== p.c3.next) { if (p.c3.next === p.c3.mood || p.c3.at < now - 1500) p.c3.at = now + p.lag; p.c3.next = want; }   // a pending change keeps its time, so a flickering crowd mood cannot hold someone back
      if (p.c3.next !== p.c3.mood && now >= p.c3.at && c3Ready(os, p.c3.next)) p.c3.mood = p.c3.next;
      let mood = c3Ready(os, p.c3.mood) ? p.c3.mood : 'neutral';
      if (p.throwAt && now - p.throwAt < 420 && c3Ready(os, 'angry')) mood = 'angry';
      const synced = mood === 'neutral' || mood === 'happy' || mood === 'excited';
      const f = !fx ? 0 : c3Frame(synced ? beat : (Math.floor(beats * 6) + Math.floor(p.phase)) / 6);
      draws.push([os, oi, mood, f, p.x, p.y, p.h, i]);
    });
    // A bench stands in front of each floor row (Play only), drawn after that row and before the row in front of it.
    const benches = [];
    if (onPlay && typeof hdBench === 'function' && W && H) { const G2 = geom(), seen = {};
      for (const p of SK.people) if (p.row >= 1 && !seen[p.row]) { seen[p.row] = 1; benches.push([p.row, p.y, p.s, G2.xAt(0, Math.min(p.y, H)) - p.s * 3]); } }
    const sig = [benches.join('/'), set.key, w, h, d, balcony && SK.art ? SK.art.balTop + 'x' + SK.art.front.width + 'x' + SK.bh : 0, draws.map(a => a[0].key.length + ':' + a.slice(1).join(':')).join(';')].join('|');
    if (sig === SK.crowdSig) return;
    SK.crowdSig = sig;
    x.clearRect(0, 0, w, h);
    let row = 0; const bench = r => { for (const bn of benches) if (bn[0] === r) for (const side of [0, 1]) hdBench(x, w, h, bn[1], bn[2], bn[3], side); };
    draws.forEach((a, k) => { const pr = SK.people[a[7]].row; if (pr !== row) { bench(row); row = pr; } c3Draw(x, ...a.slice(0, 7)); });
    bench(row);
  } else {
  SK.crowdSig = ''; x.clearRect(0, 0, w, h);
  if (!set)    // no 3D at all (very old browser): the simple flat crowd. Otherwise wait for the clay people.
  for (const p of SK.people) {
    let pose = 'idle', dy = 0, dx = 0;
    if (p.throwAt && now - p.throwAt < 420) pose = 'throw';
    else if (st === 'cheer') { pose = Math.floor(now / 260 + p.phase) % 2 ? 'cheer' : 'cheer2'; if (fx) dy = -Math.round(Math.abs(Math.sin(now / 1000 * 5 * p.speed + p.phase)) * 3) * p.s; }
    else if (st === 'boo') { pose = 'boo'; if (fx) dx = (Math.floor(now / 90 + p.phase * 3) % 2 ? 1 : -1) * p.s * 0.5; }
    else if (fx) dy = (((beat + p.phase / 6.28) % 1) < 0.5 ? 0 : 1) * p.s;
    const spr = p.poses[pose];
    x.drawImage(spr, Math.round(p.x - 8 * p.s + dx), Math.round(p.y - 26 * p.s + dy), 18 * p.s, 26 * p.s);
  }
  }
  // The balcony railing and its banners stand in front of the people on the balcony.
  if (balcony) {
    const a = SK.art, top = a.balTop, rows = SK.bh - top;
    const k = a.front.height / SK.bh; x.imageSmoothingEnabled = !!a.hd;
    x.drawImage(a.front, 0, top * k, a.front.width, rows * k, 0, top / SK.bh * h, w, rows / SK.bh * h);
    x.imageSmoothingEnabled = true;
    const lg = skLogo(), lh = h * 0.13, lw2 = lh * lg.width / lg.height;
    x.drawImage(lg, Math.round(w * 0.012 + 8), Math.round(h * 0.012), lw2, lh);
  }
}
function skLoop(now) {
  requestAnimationFrame(skLoop);
  if (document.hidden) return;
  skBarn();
  if (now - SK.frameAt < 31) return;
  SK.frameAt = now;
  document.body.classList.toggle('on-play', screen === 'play');
  skCrowdFrame(now);
  if (typeof hdStarsFrame === 'function') hdStarsFrame(now);
}

// ---------- Song art ----------
// Each song gets its own little pixel landscape, made from its title: a sky, hills, trees and one landmark.
function skArt(canvas, chart) {
  const N = 48, b = skBuf(N, N), R = skRng(skHash((chart.id || '') + '|' + chart.title)), pick = a => a[Math.floor(R() * a.length)];
  const skies = [[[24, 18, 64], [230, 110, 80]], [[10, 14, 40], [40, 56, 110]], [[90, 140, 210], [250, 200, 150]], [[60, 30, 90], [255, 150, 70]], [[30, 60, 80], [120, 190, 190]]];
  const [s0, s1] = pick(skies), night = s0[2] > s0[0] && s1[0] < 120;
  b.rect(0, 0, N, N, (x, y) => skMix(s0, s1, Math.min(1, y / (N * 0.62))).map(v => v + ((x * 7 + y * 13) % 11 === 0 ? 6 : 0)));
  if (night) { for (let i = 0; i < 30; i++) b.set(R() * N, R() * N * 0.5, [230, 235, 255]); b.rect(8 + R() * 28, 5, 5, 5, [238, 240, 214]); }
  else { const sx = 10 + R() * 28, sy = 14 + R() * 8; b.rect(sx - 4, sy - 4, 8, 8, (x, y) => (x + y) % 4 ? [255, 214, 110] : [255, 236, 160]); }
  // clouds
  for (let i = 0; i < 3; i++) { const cx0 = R() * N, cy = 6 + R() * 14, w = 6 + R() * 8; b.rect(cx0, cy, w, 2, skMix(s1, [255, 255, 255], 0.4)); b.rect(cx0 + 2, cy - 1, w - 4, 1, skMix(s1, [255, 255, 255], 0.5)); }
  // two layers of hills
  const hill = (base, amp, col, f) => { const ph = R() * 6; for (let x = 0; x < N; x++) { const top = Math.round(base - amp * (0.5 + 0.5 * Math.sin(x * f + ph))); for (let y = top; y < N; y++) b.set(x, y, col.map(v => v + ((x + y) % 5 === 0 ? -8 : 0))); } };
  const green = pick([[40, 90, 60], [30, 70, 70], [70, 80, 40], [50, 60, 90]]);
  hill(32, 6, green.map(v => v * 0.7), 0.13);
  // landmark
  const mark = pick(['church', 'church', 'tower', 'lighthouse', 'mill', 'cabin', 'peak']), mx = 14 + Math.floor(R() * 20), base = 34;
  const wood = [90, 58, 30], dark = [30, 24, 30], lit = [255, 214, 110], white = [232, 228, 214];
  if (mark === 'church') { b.rect(mx - 6, base - 9, 12, 9, white); b.rect(mx - 7, base - 11, 14, 2, [150, 40, 40]); b.rect(mx - 2, base - 18, 4, 8, white); b.rect(mx - 3, base - 20, 6, 2, [150, 40, 40]); b.rect(mx, base - 25, 1, 5, [255, 230, 120]); b.rect(mx - 2, base - 23, 5, 1, [255, 230, 120]); b.rect(mx - 1, base - 5, 2, 5, wood); b.rect(mx - 5, base - 7, 2, 2, lit); b.rect(mx + 3, base - 7, 2, 2, lit); }
  if (mark === 'tower') { for (let y = base - 26; y < base; y++) { const w = Math.round(2 + (y - base + 26) / 4); b.set(mx - w, y, dark); b.set(mx + w, y, dark); if (y % 4 === 0) b.rect(mx - w, y, w * 2 + 1, 1, dark); } b.rect(mx - 1, base - 29, 3, 3, lit); for (const r of [5, 8, 11]) for (let a = -0.9; a <= 0.9; a += 0.12) { b.set(mx + 1 + Math.cos(a) * r, base - 28 + Math.sin(a) * r, [255, 220, 120]); b.set(mx - 1 - Math.cos(a) * r, base - 28 + Math.sin(a) * r, [255, 220, 120]); } }
  if (mark === 'lighthouse') { b.rect(mx - 3, base - 20, 6, 20, (x, y) => Math.floor((y - base) / 4) % 2 ? white : [200, 50, 50]); b.rect(mx - 3, base - 24, 6, 4, lit); b.rect(mx - 4, base - 25, 8, 1, dark); for (let i = 0; i < 14; i++) b.set(mx + 4 + i, base - 23 + i * 0.2, [255, 240, 170], 120); }
  if (mark === 'mill') { b.rect(mx - 4, base - 14, 8, 14, wood); b.rect(mx - 1, base - 5, 2, 5, dark); for (let i = -8; i <= 8; i++) { b.set(mx + i, base - 16 + i, white); b.set(mx + i, base - 16 - i, white); } b.rect(mx - 1, base - 17, 2, 2, dark); }
  if (mark === 'cabin') { b.rect(mx - 7, base - 8, 14, 8, wood); for (let i = 0; i < 8; i++) b.rect(mx - 8 + i, base - 9 - i, 16 - i * 2, 1, [130, 50, 40]); b.rect(mx - 4, base - 6, 3, 3, lit); b.rect(mx + 2, base - 5, 3, 5, dark); b.rect(mx + 4, base - 19, 2, 4, [90, 90, 90]); }
  if (mark === 'peak') { for (let y = 0; y < 22; y++) b.rect(mx - y, base - 22 + y, y * 2 + 1, 1, y < 5 ? white : [110, 110, 130]); }
  hill(40, 4, green, 0.2);
  // pine trees
  for (let i = 0; i < 7; i++) { const tx = Math.floor(R() * N), ty = 38 + Math.floor(R() * 8), hgt = 6 + Math.floor(R() * 6); if (Math.abs(tx - mx) < 8 && ty < 42) continue;
    for (let y = 0; y < hgt; y++) b.rect(tx - Math.floor(y / 2), ty - hgt + y, Math.floor(y / 2) * 2 + 1, 1, green.map(v => v * (0.5 + 0.1 * (y % 3)))); b.rect(tx, ty, 1, 2, [60, 40, 20]); }
  canvas.width = N; canvas.height = N;
  canvas.getContext('2d').putImageData(b.img, 0, 0);
}
function skLibArt() {
  const box = $('libArt');
  if (!box) return;
  let c = null;
  try { const songs = libSongs(); c = songs.length ? songs[lib.level === 'songs' ? lib.s : 0] : null; } catch (e) { c = null; }
  box.style.visibility = c ? 'visible' : 'hidden';
  if (!c) return;
  const key = c.id + '|' + c.title;
  if (box.dataset.key !== key) { box.dataset.key = key; skArt(box.querySelector('canvas'), c); }
  box.querySelector('.artBpm').textContent = Math.round(c.bpm) + ' BPM';
}
// Hooks into the screens: draw the art whenever the Library or Ready redraws.
{
  const libRender = screenApi.library.render;
  screenApi.library.render = function (...a) { const r = libRender.apply(this, a); skLibArt(); return r; };
  const rdRender = screenApi.ready.render;
  screenApi.ready.render = function (...a) { const r = rdRender.apply(this, a); try { if (cur) { const k = cur.id + '|' + cur.title, el = $('rdArt'); if (el.dataset.key !== k) { el.dataset.key = k; skArt(el, cur); } } } catch (e) {} return r; };
  const homeRender = screenApi.home.render;
  screenApi.home.render = function (...a) { const r = homeRender.apply(this, a); try { const c = suggested(), el = $('contArt'); if (c && el) { const k = c.id + '|' + c.title; if (el.dataset.key !== k) { el.dataset.key = k; skArt(el, c); } } } catch (e) {} return r; };
  screenApi.home.render();
  const em = skEmblemCanvas();
  for (const e of document.querySelectorAll('canvas.emblem')) { e.width = em.width; e.height = em.height; e.getContext('2d').drawImage(em, 0, 0); }
  requestAnimationFrame(skLoop);
}
