// ---------- The modelled crowd (WebGL 2, drawn once, played back as pictures) ----------
// Every person in the crowd is a small lit 3D figure: legs, body, arms with hands, a round head with a face, hair or a
// hat, all smooth and shaded with a warm key light, a soft fill and a rim light in the crowd's mood colour. Drawing
// them live would cost far too much without a graphics card, so each person is rendered once in every pose of every
// mood (8 frames a mood) into picture sheets, read back without stalling (as the highway does), and the crowd canvas
// then just draws the right frame of each person. Until a mood's sheet is ready the old pixel crowd stands in.
//
// Moods: excited (arms up, jumping), happy (clapping), neutral (swaying with the beat), hesitant (arms crossed, head
// shaking), angry (fist shaking), mocking (thumbs down, or pointing and laughing). A change of mood spreads across the
// crowd: each person switches after their own short delay.
const C3 = { ok: null, gl: null, cv: null, prog: null, meshes: {}, inst: null, jobs: [], sheets: {}, key: '', todo: [], cellW: 0, cellH: 0, cols: 0 };
const C3_MOODS = ['neutral', 'happy', 'excited', 'hesitant', 'angry', 'mocking'];
const C3_FRAMES = 4;   // frames per mood, played 0 1 2 3 2 1 (a six-step loop)
const C3_CELLU = 2.5, C3_STAND = 1.75;   // a cell is 2.5 units tall; a person standing is about 1.75 units to the top of the head
const C3_RIM = { neutral: [0.35, 0.65, 1.0], happy: [1.0, 0.8, 0.45], excited: [1.0, 0.75, 0.3], hesitant: [0.55, 0.6, 0.85], angry: [1.0, 0.3, 0.22], mocking: [1.0, 0.35, 0.25] };

function c3Init() {
  if (C3.ok !== null) return C3.ok;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return C3.ok = false;
    C3.cv = c; C3.gl = gl;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, C3_VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, C3_FS)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    C3.prog = p;
    C3.meshes.sphere = c3Upload(gl, c3Sphere(18, 12));
    C3.meshes.capsule = c3Upload(gl, c3Capsule(16, 6));
    C3.meshes.box = c3Upload(gl, c3RBox());
    C3.meshes.disc = c3Upload(gl, c3Disc(20));
    C3.meshes.vox = c3Upload(gl, c3VBox());
    return C3.ok = true;
  } catch (e) { console.warn('modelled crowd off:', e); return C3.ok = false; }
}

// --- shaders: one lit material for skin, cloth, hair and the face ---
const C3_VS = `#version 300 es
in vec3 aPos; in vec3 aNrm;
in vec4 iM0; in vec4 iM1; in vec4 iM2; in vec3 iN0; in vec3 iN1; in vec3 iN2; in vec4 iCol; in vec3 iCell;
uniform vec2 uGrid;
out vec3 vN; out vec4 vCol; out vec3 vP; out vec3 vL; out vec3 vLN; out vec3 vS;
void main() {
  vec4 p = vec4(aPos, 1.0);
  vec3 w = vec3(dot(iM0, p), dot(iM1, p), dot(iM2, p));
  vN = mat3(iN0, iN1, iN2) * aNrm; vCol = iCol; vP = w;
  // The part's own size (its half extents), so the clay voxel grid follows each block, whatever its pose.
  vS = vec3(length(vec3(iM0.x, iM1.x, iM2.x)), length(vec3(iM0.y, iM1.y, iM2.y)), length(vec3(iM0.z, iM1.z, iM2.z)));
  vL = aPos * vS; vLN = aNrm;
  // A slightly high, almost straight-on camera: each figure stands in its own cell of the sheet, feet near the bottom.
  // iCell: the cell's centre x and the feet's y on the sheet (pixels, from the bottom), and pixels per unit.
  vec2 cell = iCell.xy + vec2(w.x, w.y * 0.97 - 0.04 + w.z * 0.27) * iCell.z;
  gl_Position = vec4(cell / uGrid * 2.0 - 1.0, 0.5 - w.z * 0.1, 1.0);
}`;
// Sculpted clay: blocky forms with softened edges, a matte hand-worked surface and a faint sheen.
const C3_FS = `#version 300 es
precision highp float;
in vec3 vN; in vec4 vCol; in vec3 vP; in vec3 vL; in vec3 vLN; in vec3 vS;
uniform vec3 uRim;
out vec4 o;
float h3(vec3 q) { q = fract(q * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }   // a cheap hash (no sin)
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vec3(0.0, 0.27, 1.0));
  vec3 base = vCol.rgb;
  float kind = vCol.a;                          // 0 cloth, 1 skin, 2 hair, 3 eyes and shoes, 4 dark (mouth)
  // Sculpted clay: no grid. A soft, uneven surface (gentle lumps and faint thumb-pressed dents) bends the normal a
  // little, and the colour wanders slightly, like hand-worked modelling clay.
  vec3 q = (vL + vCol.rgb * 3.1) * 18.0;
  float hgt = vn(q) * 0.75 + vn(q * 2.7 + 7.0) * 0.25;
  vec3 dpx = dFdx(vP), dpy = dFdy(vP), r1 = cross(dpy, N), r2 = cross(N, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2) * 0.0035;
  N = normalize(abs(det) * N - grad);
  base *= 0.95 + hgt * 0.1;
  if (kind > 4.5) { vec3 st = step(0.3, abs(fract(vL * 9.0) - 0.5)) * (1.0 - abs(vLN)); base *= mix(1.0, 0.5, (st.x + st.y + st.z) * 0.5); }   // plaid: darker crossing bands
  float pillow = 1.0;
  vec3 L = normalize(vec3(-0.45, 0.75, 0.6)), F = normalize(vec3(0.7, 0.2, 0.5));
  float dif = max(dot(N, L), 0.0), wrap = max(dot(N, L) * 0.5 + 0.5, 0.0);
  float fill = max(dot(N, F), 0.0);
  vec3 amb = mix(vec3(0.22, 0.17, 0.13), vec3(0.4, 0.39, 0.4), N.y * 0.5 + 0.5);
  float occ = mix(0.55, 1.0, smoothstep(0.2, 1.2, vP.y));
  float lit = kind > 0.5 && kind < 1.5 ? mix(dif, wrap * wrap, 0.5) : dif;
  vec3 c = base * (amb * 0.85 + vec3(1.0, 0.86, 0.68) * lit * 1.02 + vec3(0.3, 0.34, 0.48) * fill * 0.25) * occ;
  if (kind > 0.5 && kind < 1.5) c += base * vec3(0.12, 0.04, 0.02) * (1.0 - dif);
  // clay: a broad, soft sheen only
  vec3 H = normalize(L + V);
  float gloss = kind > 2.5 && kind < 3.5 ? 0.35 : 0.1;
  c += vec3(1.0, 0.95, 0.85) * pow(max(dot(N, H), 0.0), mix(8.0, 40.0, gloss)) * gloss * pillow;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);
  c += uRim * rim * 0.42 * (0.35 + 0.65 * max(N.y + 0.3, 0.0)) * occ;
  if (kind > 3.5 && kind < 4.5) c = base * (0.6 + 0.4 * dif);
  c = c / (1.0 + c * 0.14);
  // Daylight: lifted and a little richer in colour.
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  c = clamp(mix(vec3(lum), c, 1.32) * 1.1, 0.0, 1.0);
  o = vec4(c, 1.0);
}`;

// --- meshes (unit sized; parts are placed with a matrix) ---
function c3Sphere(nu, nv) {
  const p = [], n = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const t = j / nv * Math.PI, f = i / nu * Math.PI * 2, x = Math.sin(t) * Math.cos(f), y = Math.cos(t), z = Math.sin(t) * Math.sin(f);
    p.push(x, y, z); n.push(x, y, z);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return { p, n, idx };
}
// A capsule from y = 0 to y = 1 with radius 1 (scaled per part): a cylinder with round ends.
function c3Capsule(nu, nv) {
  const p = [], n = [], idx = [], rows = [];
  for (let j = 0; j <= nv; j++) rows.push([Math.PI / 2 * j / nv, 1]);          // top cap
  for (let j = 0; j <= nv; j++) rows.push([Math.PI / 2 + Math.PI / 2 * j / nv, 0]);   // bottom cap
  rows.forEach(([t, top]) => {
    for (let i = 0; i <= nu; i++) {
      const f = i / nu * Math.PI * 2, x = Math.sin(t) * Math.cos(f), y = Math.cos(t), z = Math.sin(t) * Math.sin(f);
      p.push(x, y * 0.5 + (top ? 1 : 0), z); n.push(x, y, z);
    }
  });
  const R = rows.length;
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return { p, n, idx };
}
// A soft box: a sphere pushed out toward a cube (|x|^4 + |y|^4 + |z|^4 = 1), radius 1.
function c3RBox() {
  const s = c3Sphere(20, 14);
  for (let i = 0; i < s.p.length; i += 3) {
    const [x, y, z] = [s.p[i], s.p[i + 1], s.p[i + 2]], k = Math.pow(x ** 4 + y ** 4 + z ** 4, -0.25);
    s.p[i] = x * k; s.p[i + 1] = y * k; s.p[i + 2] = z * k;
    const nx = x ** 3, ny = y ** 3, nz = z ** 3, l = Math.hypot(nx, ny, nz) || 1; s.n[i] = nx / l; s.n[i + 1] = ny / l; s.n[i + 2] = nz / l;
  }
  return s;
}
// A block with slightly softened edges (a superellipsoid of power 8), side 2 (from -1 to 1).
function c3VBox() {
  const p = [], n = [], idx = [], k = 6;
  // six faces, each a grid, pushed out to the rounded box surface
  const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
  for (const [a, b, c, sg] of faces) {
    const o = p.length / 3;
    for (let j = 0; j <= k; j++) for (let i = 0; i <= k; i++) {
      const v = [0, 0, 0]; v[a] = (i / k) * 2 - 1; v[b] = (j / k) * 2 - 1; v[c] = sg;
      // ease the grid toward the edges so the rounded rim gets most of the vertices
      v[a] = Math.sign(v[a]) * Math.pow(Math.abs(v[a]), 0.5); v[b] = Math.sign(v[b]) * Math.pow(Math.abs(v[b]), 0.5);
      const m = Math.pow(v[0] ** 8 + v[1] ** 8 + v[2] ** 8, -1 / 8);
      const x = v[0] * m, y = v[1] * m, z = v[2] * m;
      p.push(x, y, z);
      const nx = x ** 7, ny = y ** 7, nz = z ** 7, l = Math.hypot(nx, ny, nz) || 1; n.push(nx / l, ny / l, nz / l);
    }
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const q = o + j * (k + 1) + i;
      if (sg > 0) idx.push(q, q + 1, q + k + 1, q + 1, q + k + 2, q + k + 1); else idx.push(q, q + k + 1, q + 1, q + 1, q + k + 1, q + k + 2);
    }
  }
  return { p, n, idx };
}
function c3Disc(nu) {   // a flat cylinder of radius 1 and height 1 (y from -0.5 to 0.5), for hat brims
  const p = [], n = [], idx = [];
  for (const y of [0.5, -0.5]) { const c = p.length / 3; p.push(0, y, 0); n.push(0, Math.sign(y), 0);
    for (let i = 0; i <= nu; i++) { const f = i / nu * Math.PI * 2; p.push(Math.cos(f), y, Math.sin(f)); n.push(0, Math.sign(y), 0); }
    for (let i = 0; i < nu; i++) idx.push(c, c + 1 + i, c + 2 + i); }
  const s = p.length / 3;
  for (let i = 0; i <= nu; i++) { const f = i / nu * Math.PI * 2, x = Math.cos(f), z = Math.sin(f); p.push(x, 0.5, z, x, -0.5, z); n.push(x, 0, z, x, 0, z); }
  for (let i = 0; i < nu; i++) { const a = s + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  return { p, n, idx };
}
function c3Upload(gl, m) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  const v = new Float32Array(m.p.length * 2);
  for (let i = 0; i < m.p.length / 3; i++) { v.set(m.p.slice(i * 3, i * 3 + 3), i * 6); v.set(m.n.slice(i * 3, i * 3 + 3), i * 6 + 3); }
  gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  const P = C3.prog, aP = gl.getAttribLocation(P, 'aPos'), aN = gl.getAttribLocation(P, 'aNrm');
  gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);
  // Per-part data: a 3 by 4 matrix, a normal matrix, a colour with its material, and the sheet cell.
  gl.bindBuffer(gl.ARRAY_BUFFER, C3.inst || (C3.inst = gl.createBuffer()));
  const F = 4, stride = 28 * F; let off = 0;
  for (const [name, size] of [['iM0', 4], ['iM1', 4], ['iM2', 4], ['iN0', 3], ['iN1', 3], ['iN2', 3], ['iCol', 4], ['iCell', 3]]) {
    const loc = gl.getAttribLocation(P, name);
    if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(loc, 1); }
    off += size * F;
  }
  gl.bindVertexArray(null);
  return { vao, n: m.idx.length };
}

// --- a tiny matrix kit (3 by 4 affine matrices as arrays of 12, rows) ---
const c3I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function c3Mul(a, b) {
  const r = new Array(12);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++)
    r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
  return r;
}
const c3T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
const c3S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
const c3Rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
const c3Ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
const c3Rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
const c3Chain = (...ms) => ms.reduce((a, b) => c3Mul(a, b));
const c3Pt = (m, x = 0, y = 0, z = 0) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
function c3NormalM(m) {   // the inverse transpose of the 3 by 3 part, as three columns
  const [a, b, c, , d, e, f, , g, h, i] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g), G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
  const det = a * A + b * B + c * C || 1;
  // inverse = adj / det; its transpose has rows (A, B, C), (D, E, F), (G, H, I); passed as columns for mat3()
  return [A / det, D / det, G / det, B / det, E / det, H / det, C / det, F / det, I / det];
}

// --- people ---
const C3_SKIN = [[0.96, 0.8, 0.66], [0.9, 0.68, 0.5], [0.78, 0.55, 0.36], [0.62, 0.42, 0.26], [0.46, 0.3, 0.19], [0.34, 0.22, 0.14]];
const C3_HAIR = [[0.14, 0.09, 0.05], [0.3, 0.19, 0.1], [0.5, 0.32, 0.15], [0.72, 0.5, 0.22], [0.9, 0.76, 0.4], [0.62, 0.2, 0.1], [0.78, 0.78, 0.78], [0.06, 0.06, 0.06]];
const C3_SHIRT = [[0.12, 0.58, 0.5], [0.78, 0.16, 0.16], [0.16, 0.4, 0.8], [0.5, 0.24, 0.7], [0.86, 0.62, 0.12], [0.18, 0.56, 0.2], [0.76, 0.36, 0.12], [0.2, 0.66, 0.84], [0.8, 0.28, 0.5], [0.36, 0.4, 0.5], [0.9, 0.86, 0.78]];
const C3_PANTS = [[0.18, 0.2, 0.32], [0.3, 0.2, 0.12], [0.15, 0.22, 0.38], [0.22, 0.28, 0.16], [0.14, 0.14, 0.15], [0.42, 0.36, 0.26]];
const C3_HATS = ['short', 'long', 'bald', 'cap', 'beanie', 'straw', 'short', 'bun', 'long', 'short', 'curly'];
function c3Spec(seed) {
  const R = skRng(seed * 7 + 3), pick = a => a[Math.floor(R() * a.length)];
  const sp = { skin: pick(C3_SKIN), hair: pick(C3_HAIR), shirt: pick(C3_SHIRT), pants: pick(C3_PANTS), hat: pick(C3_HATS), hatCol: pick(C3_SHIRT),
    jacket: R() < 0.3 ? pick(C3_PANTS) : null, long: R() < 0.35, hatCol2: pick(C3_SHIRT), shoe: pick([[0.12, 0.1, 0.1], [0.3, 0.2, 0.12], [0.8, 0.78, 0.74], [0.2, 0.22, 0.3]]), belt: pick([[0.12, 0.08, 0.06], [0.3, 0.2, 0.1]]), tall: 0.92 + R() * 0.16, wide: 0.9 + R() * 0.22, mock: R() < 0.5 ? 'thumbs' : 'point', beard: R() < 0.2 };
  sp.plaid = R() < 0.45; if (R() < 0.3) sp.beard = true; sp.fist = R() < 0.5;   // added after the older picks, so everyone keeps their look
  return sp;
}

// What a person is doing in one frame of a mood (f from 0 to 1 around the loop).
function c3Pose(mood, f, sp) {
  const S = Math.sin(f * Math.PI * 2), C = Math.cos(f * Math.PI * 2), up = Math.abs(Math.sin(f * Math.PI));
  const p = { bob: 0, lean: 0, roll: 0, yaw: 0, nod: 0, knee: 0.05, mouth: 'smile', brow: 'flat',
    L: { pitch: 0.12, roll: 0.12, yaw: 0, elbow: 0.25, hand: 'open' }, R: { pitch: 0.12, roll: 0.12, yaw: 0, elbow: 0.25, hand: 'open' } };
  if (mood === 'neutral') { p.roll = S * 0.06; p.bob = -up * 0.025; p.knee = 0.08 + up * 0.1; p.nod = up * 0.08; p.mouth = 'small'; }
  if (mood === 'happy') {
    const clap = (1 + C) / 2;   // 1 hands apart, 0 together
    p.bob = -up * 0.03; p.knee = 0.1 + up * 0.12; p.mouth = 'smile'; p.brow = 'up'; p.nod = up * 0.08;
    for (const a of [p.L, p.R]) { a.pitch = 1.0; a.roll = 0.25 + clap * 0.9; a.yaw = 0.1 + (1 - clap) * 0.32; a.elbow = 1.55 - clap * 0.65; a.hand = 'open'; a.meet = 0.058; }   // hands up in front of the face, wide apart then together
  }
  if (mood === 'excited') {
    p.bob = up * 0.13; p.knee = 0.35 - up * 0.3; p.mouth = 'open'; p.brow = 'up'; p.lean = -0.06;
    const hd = sp.fist ? 'fist' : 'open', eb = sp.fist ? 0.75 : 0.25;
    p.L = { pitch: 0.2, roll: 2.55 + S * 0.25, yaw: 0, elbow: eb + up * 0.3, hand: hd };
    p.R = { pitch: 0.2, roll: 2.55 - S * 0.25, yaw: 0, elbow: eb + (1 - up) * 0.3, hand: hd };
  }
  if (mood === 'hesitant') {
    p.yaw = Math.sin(f * Math.PI * 4) * 0.32; p.mouth = 'flat'; p.brow = 'worried'; p.lean = 0.04;
    p.L = { pitch: 0.3, roll: 0.05, yaw: 1.35, elbow: 1.8, hand: 'fist', z: 0.02 };
    p.R = { pitch: 0.42, roll: 0.05, yaw: 1.35, elbow: 1.8, hand: 'fist', z: 0.06 };
  }
  if (mood === 'angry') {
    p.mouth = 'shout'; p.brow = 'angry'; p.lean = 0.08 + up * 0.04; p.bob = -up * 0.02;
    p.R = { pitch: 0.15, roll: 2.75, yaw: 0, elbow: 0.3 + S * 0.35, hand: 'fist' };
    p.L = { pitch: 0.4, roll: 0.15, yaw: 0, elbow: 0.6 + up * 0.3, hand: 'fist' };
  }
  if (mood === 'mocking') {
    if (sp.mock === 'thumbs') {
      p.mouth = 'frown'; p.brow = 'angry'; p.lean = 0.1;
      for (const a of [p.L, p.R]) Object.assign(a, { pitch: 0.75, roll: 0.95 + up * 0.2, yaw: 0, elbow: 0.35 - up * 0.2, hand: 'thumbdown' });
      p.bob = -up * 0.02;
    } else {
      p.mouth = 'laugh'; p.brow = 'up'; p.lean = -0.14 - up * 0.06; p.bob = -up * 0.03; p.roll = S * 0.05;
      p.R = { pitch: 1.1, roll: 0.55, yaw: -0.1, elbow: 0.1, hand: 'point' };
      p.L = { pitch: 0.55, roll: -0.05, yaw: 1.2, elbow: 1.55, hand: 'open' };
    }
  }
  return p;
}

// Builds one person's parts: [mesh, matrix, colour rgb, material kind].
// Everything is a block: c3B(m, cx, cy, cz, hx, hy, hz) puts a block of half sizes hx, hy, hz centred at (cx, cy, cz) in frame m.
function c3Build(sp, pose) {
  const parts = [], put = (mesh, m, col, kind = 0) => parts.push([mesh, m, col, kind]);
  const B = (m, cx, cy, cz, hx, hy, hz, col, kind = 0) => put('vox', c3Chain(m, c3T(cx, cy, cz), c3S(hx, hy, hz)), col, kind);
  const T = sp.tall, Wd = sp.wide, pk = sp.plaid ? 5 : 0;
  const hipY = 0.82 * T - pose.knee * 0.1 + pose.bob, lt = 0.4 * T, ls = 0.38 * T;
  // Legs and shoes.
  for (const s of [-1, 1]) {
    const thigh = c3Chain(c3T(s * 0.085 * Wd, hipY, 0), c3Rx(-pose.knee), c3Rz(Math.PI));
    B(thigh, 0, lt / 2, 0, 0.09 * Wd, lt / 2 + 0.01, 0.095, sp.pants);
    const knee = c3Chain(thigh, c3T(0, lt, 0), c3Rx(pose.knee * 2));
    B(knee, 0, ls / 2, 0, 0.076, ls / 2 + 0.01, 0.08, sp.pants);
    const foot = c3Chain(knee, c3T(0, ls, 0), c3Rx(pose.knee - Math.PI));
    B(foot, 0, -0.035, 0.04, 0.08, 0.036, 0.125, sp.shoe, 3);
  }
  // Body: hips, torso (leaning and swaying), shoulders.
  const root = c3Chain(c3T(0, hipY, 0), c3Rz(pose.roll), c3Rx(pose.lean));
  B(root, 0, 0.02, 0, 0.165 * Wd, 0.07, 0.1, sp.pants);
  B(root, 0, 0.1, 0, 0.17 * Wd, 0.035, 0.105, sp.belt, 3);
  const chest = c3Chain(root, c3T(0, 0.02, 0)), tor = 0.5 * T;
  B(chest, 0, 0.1 + tor * 0.22, 0, 0.16 * Wd, tor * 0.22, 0.11, sp.shirt, pk);   // waist
  B(chest, 0, 0.1 + tor * 0.66, 0, 0.2 * Wd, tor * 0.34, 0.125, sp.shirt, pk);   // chest
  if (sp.jacket) for (const s of [-1, 1]) B(chest, s * 0.125 * Wd, 0.1 + tor / 2, 0.006, 0.08 * Wd, tor / 2 + 0.008, 0.128, sp.jacket);
  const shY = 0.1 + tor;
  // Neck and head.
  const neck = c3Chain(chest, c3T(0, shY, 0));
  B(neck, 0, 0.03, 0, 0.05, 0.04, 0.05, sp.skin, 1);
  const head = c3Chain(neck, c3T(0, 0.2, 0), c3Ry(pose.yaw), c3Rx(pose.nod - pose.lean * 0.5), c3S(1.24, 1.24, 1.24));
  c3Head(B, head, sp, pose);
  // Arms: shoulder (raise forward, raise sideways, swing across), elbow, hand.
  const ua = 0.29 * T, fa = 0.27 * T;
  for (const [s, a0] of [[-1, pose.R], [1, pose.L]]) {   // s: -1 the person's right (screen left), 1 their left
    let a = a0;
    if (a.meet) {   // clapping: swing in only until the palm reaches the middle, so long arms never cross
      const handX = yaw => c3Pt(c3Chain(c3T(s * 0.255 * Wd, shY - 0.055, a.z || 0), c3Rz(s * a.roll), c3Ry(-s * yaw), c3Rx(-a.pitch), c3Rz(Math.PI), c3T(0, ua, 0), c3Rx(a.elbow), c3T(0, fa + 0.04, 0)))[0] * s;
      if (handX(a.yaw) < a.meet) { let lo = 0, hi = a.yaw; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (handX(m) < a.meet) hi = m; else lo = m; } a = Object.assign({}, a, { yaw: lo }); }
    }
    const sh = c3Chain(chest, c3T(s * 0.255 * Wd, shY - 0.055, a.z || 0), c3Rz(s * a.roll), c3Ry(-s * a.yaw), c3Rx(-a.pitch), c3Rz(Math.PI));
    const sleeve = sp.jacket || sp.shirt, sk = sp.jacket ? 0 : pk;
    B(chest, s * 0.215 * Wd, shY - 0.06, 0, 0.085, 0.07, 0.11, sleeve, sk);   // shoulder
    B(sh, 0, ua / 2 - 0.02, 0, 0.07, ua / 2 + 0.03, 0.072, sleeve, sk);
    const el = c3Chain(sh, c3T(0, ua, 0), c3Rx(a.elbow));
    if (sp.jacket || sp.long) B(el, 0, fa / 2, 0, 0.062, fa / 2 + 0.01, 0.064, sleeve, sk);
    else { B(el, 0, 0.04, 0, 0.058, 0.05, 0.06, sleeve, sk); B(el, 0, fa / 2 + 0.03, 0, 0.048, fa / 2 - 0.02, 0.05, sp.skin, 1); }
    c3Hand(B, c3Chain(el, c3T(0, fa + 0.05, 0), c3S(1.25, 1.25, 1.25)), a.hand, sp, s);
  }
  if (sp.face) { const F = c3Ry(sp.face); for (const q of parts) q[1] = c3Mul(F, q[1]); }   // turned towards the stage
  return parts;
}
function c3Hand(B, hd, kind, sp, s) {
  const skin = sp.skin;
  if (kind === 'open') { B(hd, 0, 0.02, 0, 0.055, 0.07, 0.024, skin, 1); B(hd, s * 0.05, -0.01, 0.01, 0.016, 0.035, 0.02, skin, 1); return; }
  B(hd, 0, 0, 0, 0.055, 0.055, 0.05, skin, 1);
  if (kind === 'thumbdown') {     // the thumb sticks straight down (in the world, whatever the arm does), long and clear
    const o = c3Pt(hd); B(c3T(o[0], o[1], o[2] + 0.02), 0, -0.1, 0, 0.022, 0.06, 0.022, skin, 1);
  }
  if (kind === 'point') B(hd, 0, 0.1, 0.0, 0.017, 0.06, 0.017, skin, 1);
}
function c3Head(B, head, sp, pose) {
  const skin = sp.skin, hair = sp.hair, eyeW = [0.95, 0.94, 0.9], ink = [0.07, 0.05, 0.04], fz = 0.13;
  B(head, 0, 0, 0, 0.12, 0.14, 0.125, skin, 1);
  B(head, 0, -0.005, fz + 0.012, 0.022, 0.034, 0.016, skin, 1);   // nose
  for (const s of [-1, 1]) B(head, s * 0.126, 0, 0, 0.012, 0.03, 0.025, skin, 1);   // ears
  // Eyes (a white cube and a dark one) and brows (one slanted block each).
  for (const s of [-1, 1]) {
    B(head, s * 0.05, 0.03, fz - 0.002, 0.026, 0.017, 0.006, eyeW, 3);
    B(head, s * 0.045, 0.03 + (pose.brow === 'up' ? 0.004 : 0), fz + 0.002, 0.012, 0.016, 0.006, ink, 3);
    const tilt = pose.brow === 'angry' ? s * 0.5 : pose.brow === 'worried' ? -s * 0.4 : pose.brow === 'up' ? -s * 0.1 : 0;
    const by = pose.brow === 'up' ? 0.08 : pose.brow === 'angry' ? 0.06 : 0.068;
    put0(B, c3Chain(head, c3T(s * 0.05, by, fz + 0.002), c3Rz(tilt)), 0.034, 0.008, 0.008, hair, 2);
  }
  // Mouth: a dark block (open, shouting, laughing) or a line of blocks (smile, frown, flat).
  const mY = -0.075, M = pose.mouth;
  if (M === 'open' || M === 'shout' || M === 'laugh') {
    const w = M === 'laugh' ? 0.056 : M === 'shout' ? 0.036 : 0.05, h = M === 'laugh' ? 0.03 : M === 'shout' ? 0.04 : 0.04;
    B(head, 0, mY, fz - 0.004, w, h, 0.01, [0.25, 0.05, 0.06], 4);
    if (M !== 'shout') B(head, 0, mY + h * 0.6, fz + 0.002, w * 0.8, 0.007, 0.006, [0.95, 0.94, 0.9], 3);
  } else {
    const curve = M === 'smile' ? 1 : M === 'frown' ? -1 : 0, w = M === 'small' ? 0.026 : 0.036;
    B(head, 0, mY - curve * 0.004, fz, w * 0.55, 0.006, 0.006, ink, 4);
    for (const k of [-1, 1]) B(head, k * w * 0.85, mY + curve * 0.008, fz, w * 0.3, 0.006, 0.006, ink, 4);
  }
  if (sp.beard) { B(head, 0, -0.1, 0.06, 0.122, 0.05, 0.075, hair, 2); B(head, 0, -0.035, fz, 0.06, 0.012, 0.008, hair, 2); }
  // Hair and hats, all blocks.
  const H = sp.hat;
  if (H === 'short' || H === 'long' || H === 'bun' || H === 'curly') { B(head, 0, 0.12, -0.01, 0.13, 0.04, 0.138, hair, 2); B(head, 0, 0.03, -0.1, 0.13, 0.1, 0.035, hair, 2);
    for (const s of [-1, 1]) B(head, s * 0.12, 0.06, -0.03, 0.014, 0.06, 0.1, hair, 2); }
  if (H === 'bald') B(head, 0, -0.02, -0.11, 0.125, 0.05, 0.025, hair, 2);
  if (H === 'long') { B(head, 0, -0.1, -0.1, 0.13, 0.16, 0.04, hair, 2); for (const s of [-1, 1]) B(head, s * 0.125, -0.06, -0.02, 0.02, 0.13, 0.08, hair, 2); }
  if (H === 'bun') B(head, 0, 0.16, -0.1, 0.05, 0.05, 0.05, hair, 2);
  if (H === 'curly') B(head, 0, 0.17, -0.01, 0.12, 0.04, 0.12, hair, 2);
  if (H === 'cap') { B(head, 0, 0.12, -0.005, 0.13, 0.05, 0.135, sp.hatCol); B(head, 0, 0.085, 0.17, 0.11, 0.012, 0.06, sp.hatCol); B(head, 0, 0.03, -0.1, 0.125, 0.07, 0.03, hair, 2); }
  if (H === 'beanie') { B(head, 0, 0.13, -0.005, 0.133, 0.06, 0.137, sp.hatCol); B(head, 0, 0.08, -0.005, 0.137, 0.022, 0.141, sp.hatCol2); }
  if (H === 'straw') { B(head, 0, 0.12, 0, 0.23, 0.012, 0.23, [0.85, 0.72, 0.42]); B(head, 0, 0.18, 0, 0.12, 0.055, 0.12, [0.85, 0.72, 0.42]); B(head, 0, 0.14, 0, 0.123, 0.014, 0.123, [0.6, 0.18, 0.15]); }
}
function put0(B, m, hx, hy, hz, col, kind) { B(m, 0, 0, 0, hx, hy, hz, col, kind); }

// --- picture sheets ---
// A crowd set (the people of one screen) gets one sheet per mood and frame. Each person has a cell of their own size
// (their height on screen), packed in shelves; a sheet is made in one draw and read back later.
function c3Layout(people) {
  const cells = people.map((p, i) => { const h = Math.max(24, Math.round(p.h * C3_CELLU / C3_STAND)); return { i, h, w: Math.round(h * 0.9), scale: h / C3_CELLU }; });
  const order = cells.slice().sort((a, b) => b.h - a.h), maxW = 2048;
  let x = 0, y = 0, shelf = 0, W = 0;
  for (const c of order) { if (x + c.w > maxW) { x = 0; y += shelf; shelf = 0; } c.x = x; c.y = y; x += c.w; shelf = Math.max(shelf, c.h); W = Math.max(W, x); }
  return { cells, w: W, h: y + shelf };
}
function c3Render(set, mood, frame) {
  const gl = C3.gl, P = C3.prog, L = set.layout, w = L.w, h = L.h;
  if (C3.cv.width !== w || C3.cv.height !== h) { C3.cv.width = w; C3.cv.height = h; }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.useProgram(P);
  gl.uniform2f(gl.getUniformLocation(P, 'uGrid'), w, h);
  gl.uniform3fv(gl.getUniformLocation(P, 'uRim'), C3_RIM[mood]);
  const byMesh = {};
  set.specs.forEach((sp, i) => {
    const f = ((frame / ((C3_FRAMES - 1) * 2)) + sp.phase) % 1;
    const parts = c3Build(sp, c3Pose(mood, f, sp)), c = L.cells[i];
    const cx = c.x + c.w / 2, cy = h - (c.y + c.h) + c.h * 0.03, dk = 1 - (sp.dim || 0);
    for (const [mesh, m, col, kind] of parts) {
      const nm = c3NormalM(m);
      (byMesh[mesh] = byMesh[mesh] || []).push(...m, ...nm, col[0] * dk, col[1] * dk, col[2] * dk, kind, cx, cy, c.scale);
    }
  });
  for (const mesh in byMesh) {
    const M = C3.meshes[mesh], data = new Float32Array(byMesh[mesh]);
    gl.bindVertexArray(M.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, C3.inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
    gl.drawElementsInstanced(gl.TRIANGLES, M.n, gl.UNSIGNED_SHORT, 0, data.length / 28);
  }
  gl.bindVertexArray(null);
  // Read back without stalling: a pixel-pack buffer and a fence, collected by c3Poll.
  const job = { w, h, mood, frame, set, buf: gl.createBuffer() };
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, job.buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  job.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  C3.jobs.push(job);
}
function c3Poll() {
  const gl = C3.gl; if (!gl || !C3.jobs.length) return;
  C3.jobs = C3.jobs.filter(j => {
    if (gl.getSyncParameter(j.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
    const { w, h } = j, src = new Uint8Array(w * h * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, j.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, src); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteBuffer(j.buf); gl.deleteSync(j.sync);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const ox = out.getContext('2d'), im = ox.createImageData(w, h), d = im.data, row = w * 4;
    for (let y = 0; y < h; y++) { const a = (h - 1 - y) * row; d.set(src.subarray(a, a + row), y * row); }
    ox.putImageData(im, 0, 0);
    (j.set.sheets[j.mood] = j.set.sheets[j.mood] || [])[j.frame] = out;
    return false;
  });
}
// A crowd set for a list of people (each with seed, phase, dim and h, their standing height in pixels).
function c3Set(people) {
  const key = people.map(p => p.seed + '/' + Math.round(p.h) + (p.face ? '/' + p.face : '')).join(',');
  C3.sets = C3.sets || {};
  if (!C3.sets[key]) {
    const ks = Object.keys(C3.sets); if (ks.length >= 4) delete C3.sets[ks[0]];   // keep the latest few
    const set = { key, specs: people.map(p => Object.assign(c3Spec(p.seed), { phase: ((p.phase || 0) / 6.283) % 1, dim: p.dim || 0, face: p.face || 0 })),
      layout: c3Layout(people), sheets: {}, todo: [] };
    for (const m of C3_MOODS) for (let f = 0; f < C3_FRAMES; f++) set.todo.push([m, f]);
    C3.sets[key] = set;
  }
  return C3.sets[key];
}
// Makes at most one sheet (for the first set that still needs one) and collects finished ones.
function c3Work(sets) {
  if (!c3Init()) return;
  c3Poll();
  if (C3.jobs.length) return;
  // The set whose next sheet is the earliest mood goes first, so every crowd gets its neutral sheets before any extras.
  let best = null;
  for (const set of sets) if (set && set.todo.length && (!best || C3_MOODS.indexOf(set.todo[0][0]) < C3_MOODS.indexOf(best.todo[0][0]))) best = set;
  if (best) { const [m, f] = best.todo.shift(); c3Render(best, m, f); }
}
// When a set's own pictures are not made yet (after a resize or a change of highway view, mid-song), each person can be
// drawn from another ready set that has the same person (same seed), scaled to the new size: [set, index] or null each.
function c3Like(set) {
  const seedsOf = o => o.seedList || (o.seedList = o.key.split(',').map(e => e.split('/')[0]));
  const mine = seedsOf(set), out = [];
  let any = false;
  for (let i = 0; i < mine.length; i++) {
    let hit = null;
    for (const k in (C3.sets || {})) { const o = C3.sets[k]; if (o === set || !c3Ready(o, 'neutral')) continue; const j = seedsOf(o).indexOf(mine[i]); if (j >= 0) { hit = [o, j]; break; } }
    out.push(hit); if (hit) any = true;
  }
  return any ? out : null;
}
function c3Ready(set, mood) { const s = set && set.sheets[mood]; return !!s && s.filter(Boolean).length === C3_FRAMES; }
// The frame to show at a point t (0..1) of the six-step loop.
function c3Frame(t) { const k = Math.floor(((t % 1) + 1) % 1 * (C3_FRAMES - 1) * 2); return k < C3_FRAMES ? k : (C3_FRAMES - 1) * 2 - k; }
// Draws person i of a set in a mood and frame, feet at (x, y) and standing h pixels tall.
function c3Draw(x2, set, i, mood, f, x, y, h) {
  const sheet = set.sheets[mood] && set.sheets[mood][f]; if (!sheet) return false;
  const c = set.layout.cells[i], s = h / (c.scale * C3_STAND);
  x2.drawImage(sheet, c.x, c.y, c.w, c.h, x - c.w * s / 2, y - c.h * s * 0.97, c.w * s, c.h * s);
  return true;
}
