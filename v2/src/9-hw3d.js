// ---------- The 3D highway (WebGL 2) ----------
// The perspective highway is drawn as a real lit 3D scene: a glossy floor, chrome rails, rounded drum pads and metal
// cymbal discs with highlights, all in true perspective. It is drawn on a WebGL canvas of its own and copied onto the
// game canvas, so everything drawn after it (hit marks, judgement, tomatoes) lands on top as before.
// The camera is the one geom() already describes: a note dt ms ahead is at depth d = 1 + k*dt/look (the hit line is at
// d = 1), and a point h lanes above the floor at lane position X shows at
//   x = W/2 + lp*(X - N/2)/d,   y = vY + ((hitY - vY) - lp*h)/d      (lp: one lane's width in pixels at the hit line)
// which is a pinhole camera whose horizon is vY. The flat view, and a browser without WebGL 2, keep the 2D drawing.
const HW3 = { jobs: [], ok: null, gl: null, cv: null, progs: {}, meshes: {}, inst: null, key: '', cols: null, colKey: '' };
const HW3_Z0 = 14;                  // the hit line's distance from the camera, in lane widths (sets how deep things look)
const HW3_MISSAT = 120;              // ms after a note's time at which it is judged missed
const HW3_KICK = 0;                  // how far (lane widths) in front of the hit line the kick bar is struck: 0, under the home plates
function hw3Active() { return !prefs.flat && hw3Init(); }
function hw3Init() {
  if (HW3.ok !== null) return HW3.ok;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return HW3.ok = false;
    HW3.cv = c; HW3.gl = gl;
    hw3Programs(gl); hw3Meshes(gl);
    HW3.inst = gl.createBuffer();
    return HW3.ok = true;
  } catch (e) { console.warn('3D highway off:', e); return HW3.ok = false; }
}

// --- shaders ---
const HW3_PROJ = `
uniform float uN, uW, uH, uVY, uHit, uLp, uZ0, uShX, uShY;
vec4 proj(vec3 w) {             // w: lane position, height, distance (lane widths)
  float d = w.z / uZ0;
  float cx = 2.0 * (uLp * (w.x - uN * 0.5) + uShX * d) / uW;
  float cy = d - 2.0 * (uVY * d + (uHit - uVY) - uLp * w.y + uShY * d) / uH;
  return vec4(cx, cy, 1.1428 * d - 0.4286, d);
}`;
const HW3_VS_OBJ = `#version 300 es
in vec3 aPos; in vec3 aNrm; in float aPart;
in vec3 iPos; in vec3 iScl; in vec4 iCol; in vec4 iFx;
${HW3_PROJ}
uniform float uMir;
out vec3 vN; out vec3 vW; out vec4 vCol; out vec4 vFx; out float vPart; out vec3 vL;
void main() {
  vec3 l = aPos * iScl;
  vec3 w = vec3(iPos.x + l.x, (iPos.z + l.y) * uMir, iPos.y * uZ0 + l.z);
  vW = w; vL = aPos; vN = normalize(aNrm / iScl) * vec3(1.0, uMir, 1.0); vCol = iCol; vFx = iFx; vPart = aPart;
  gl_Position = proj(w);
}`;
// iFx: x glow (0..1), y white rim (accent), z white part (ride bell), w kind (0 solid, 1 soft shadow, 2 emissive)
const HW3_FS_OBJ = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vW; in vec4 vCol; in vec4 vFx; in float vPart; in vec3 vL;
uniform vec3 uCam; uniform vec3 uRail; uniform float uFarD; uniform float uAMul;
out vec4 o;
void main() {
  if (vFx.w > 1.5) { float ea = vCol.a * uAMul; o = vec4(vCol.rgb * ea, ea); return; }
  if (vFx.w > 0.5) { if (uAMul < 0.99) discard; float r = length(vL.xz * vec2(1.0, 1.6)); float a = vCol.a * smoothstep(1.0, 0.2, r); o = vec4(0.0, 0.0, 0.0, a); return; }
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vW);
  vec3 base = vCol.rgb;
  if (vPart < 0.5) base = min(vec3(1.0), base * 1.3 + 0.04);   // a bright lacquered shell
  // Parts: 0 coloured shell, 1 cymbal bell, 2 cymbal plate, 3 chrome, 4 drum head, 5 dark felt, 6 kick stripe.
  float metal = 0.0;
  if (vPart > 5.5) base = mix(base, vec3(0.98, 0.97, 0.93), 0.4);
  else if (vPart > 4.5) base = vec3(0.07, 0.06, 0.06);
  else if (vPart > 3.5) base = mix(base, vec3(0.98, 0.97, 0.93), vFx.z > 0.5 ? 0.0 : 0.93);   // a coated white drum head, faintly tinted (an orange or red note: the head takes the colour)
  else if (vPart > 2.5) { base = vec3(0.55, 0.57, 0.62); metal = 1.0; }
  else if (vPart > 1.5) { float rr = length(vL.xz); base = min(vec3(1.0), mix(base, vec3(1.0, 0.85, 0.5), 0.12) * 1.18) * (0.84 + 0.16 * sin(rr * 170.0)); metal = 1.0; }
  else if (vPart > 0.5) { base = vFx.z > 0.5 ? vec3(1.0) : mix(base, vec3(1.0, 0.9, 0.6), 0.4); metal = 1.0; }
  vec3 L1 = normalize(vec3(-0.35, 1.0, -0.55)), L2 = normalize(vec3(0.6, 0.5, -0.4));
  float dif = max(dot(N, L1), 0.0) * 0.85 + max(dot(N, L2), 0.0) * 0.3;
  vec3 H1 = normalize(L1 + V), H2 = normalize(L2 + V);
  float sp = pow(max(dot(N, H1), 0.0), mix(70.0, 140.0, metal)) * 1.1 + pow(max(dot(N, H2), 0.0), 40.0) * 0.35;
  float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 R = reflect(-V, N);
  vec3 env = mix(vec3(0.05, 0.03, 0.05), vec3(1.0, 0.78, 0.5), smoothstep(-0.1, 0.9, R.y)) + uRail * 0.35 * smoothstep(0.2, -0.6, R.z);
  // Light from the hit line glows on whatever is near it.
  float near = exp(-pow((vW.z / ${HW3_Z0.toFixed(2)} - 1.0) * 9.0, 2.0));
  vec3 c = base * (0.22 + dif * 0.95) + base * uRail * near * 0.35;
  c += mix(vec3(1.0), base, metal * 0.6) * sp;
  // Reflections take the colour of coloured metal, so a crash stays green and a missed cymbal stays red.
  vec3 envc = env * mix(vec3(1.0), base, metal * 0.8);
  c += envc * fr * (0.35 + metal * 0.15) + envc * metal * 0.12;
  if (vPart > 4.5 && vPart < 5.5) c = c * 0.3 + vec3(0.9, 0.95, 1.0) * sp * 0.35;   // black gloss: dark, with only a small highlight
  if (vPart > 3.5 && vPart < 4.5) c = max(c, base * 0.82 + sp * 0.5);
  if (vPart < 0.5) c = max(c, base * (0.62 + 0.25 * max(N.y, 0.0)));   // the lacquered shell never falls into deep shade
  if (vPart > 3.5 && vPart < 4.5 && vFx.z > 0.5) c = mix(c, base, 0.96);
  if (vPart < 0.5 && vFx.z > 0.5) c = mix(c, base, 0.45);   // an orange or red shell leans to its plain colour too   // an orange or red head reads as its plain colour   // the white head stays bright, like a coated head under stage light
  c = mix(c, base * 1.25 + 0.35, vFx.x * 0.75);
  // Accent: the chrome, a cymbal's outer edge and the kick's stripe turn white-hot.
  float edge = (vPart > 2.5 && vPart < 3.5) || vPart > 5.5 || (vPart > 1.5 && vPart < 2.5 && length(vL.xz) > 0.33) ? 1.0 : 0.0;
  c = mix(c, vec3(1.0), vFx.y * edge * 0.9);
  // The far end fades into the dark.
  float fog = smoothstep(uFarD * 0.84, uFarD, vW.z / ${HW3_Z0.toFixed(2)});
  c = mix(c, vec3(0.03, 0.02, 0.02), fog);
  float a = vCol.a * (1.0 - fog * 0.7) * uAMul;
  o = vec4(c * a, a);
}`;
const HW3_VS_FLOOR = `#version 300 es
in vec2 aXZ;
${HW3_PROJ}
out vec3 vW;
void main() { vec3 w = vec3(aXZ.x, 0.0, aXZ.y); vW = w; gl_Position = proj(w); }`;
const HW3_FS_FLOOR = `#version 300 es
precision highp float;
in vec3 vW;
uniform vec3 uCol[8]; uniform float uBeat[40]; uniform float uBeatK[40]; uniform int uNB; uniform vec3 uRail; uniform vec3 uCam;
uniform float uFarD, uN, uZ0, uMood;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float x = vW.x, d = vW.z / uZ0;
  float fx = fwidth(x), fd = fwidth(d);
  vec3 c;
  if (x < 0.0 || x > uN) {
    // The side boards: dark lacquered wood with a fine grain.
    float g = hash(vec2(floor(x * 40.0), floor(vW.z * 3.0)));
    c = vec3(0.16, 0.09, 0.05) * (0.75 + 0.35 * g);
  } else {
    int li = int(clamp(floor(x), 0.0, uN - 1.0));
    vec3 lc = uCol[li];
    float lx = fract(x);
    float toHit = clamp((d - 1.0) / max(uFarD - 1.0, 0.01), 0.0, 1.0);
    // Glossy candy-coloured glass: the lane's own colour at full strength, rounded like a shallow channel (darker at
    // its edges), with ribbons of light flowing down it.
    float ex = abs(lx - 0.5) * 2.0;                       // 0 middle of the lane, 1 its edge
    vec3 deep = lc * lc * 0.5, bright = lc * 0.92;
    c = mix(bright, deep, smoothstep(0.2, 1.0, ex) * 0.8);
    float fl = float(li), zz = log(d) * 9.0;
    float r1 = lx - 0.5 - 0.27 * sin(zz + fl * 1.9) - 0.05 * sin(zz * 2.3 + fl);
    float r2 = lx - 0.5 + 0.2 * sin(zz * 0.8 + fl * 2.7 + 1.3) + 0.08 * sin(zz * 1.9 - fl);
    float rib = exp(-r1 * r1 * 260.0) * 0.95 + exp(-r2 * r2 * 520.0) * 0.6;
    float body = exp(-r1 * r1 * 22.0) * 0.5 + exp(-r2 * r2 * 40.0) * 0.25;   // a soft glow round each ribbon
    vec3 lightc = mix(lc, vec3(1.0, 1.0, 0.95), 0.72);
    c = c + lc * body * 0.45;
    c = mix(c, lightc, clamp(rib, 0.0, 1.0) * 0.85);
    c *= 0.82 + 0.25 * pow(1.0 - toHit, 1.3);
    // A broad shine across the glass, as from the windows.
    c += vec3(1.0, 0.98, 0.9) * 0.10 * exp(-pow((toHit - 0.42) * 4.5, 2.0)) * (1.0 - ex * 0.6);
    // Dark grooves between lanes, each with a thin lit edge.
    float sep = smoothstep(fx * 1.5, 0.0, abs(fract(x + 0.5) - 0.5) - 0.007);
    c = mix(c, vec3(0.05, 0.05, 0.07), sep * 0.75);
    float lip = smoothstep(fx * 1.2, 0.0, abs(fract(x + 0.5) - 0.5 - 0.013) - 0.003);
    c += vec3(0.25) * lip * 0.5;
    // Beat and bar lines, and section marks.
    for (int i = 0; i < 40; i++) {
      if (i >= uNB) break;
      float bd = uBeat[i], kind = uBeatK[i];
      if (bd < 1.0) continue;
      float w = kind > 1.5 ? 3.0 : kind > 0.5 ? 1.6 : 0.8;
      float ln = smoothstep(fd * w, fd * w * 0.3, abs(d - bd));
      vec3 lcol = kind > 1.5 ? vec3(1.0, 0.9, 0.7) : vec3(1.0, 0.95, 0.88);
      c = mix(c, lcol, ln * (kind > 1.5 ? 0.85 : kind > 0.5 ? 0.45 : 0.16));
    }
  }
  // A glossy sheen: the hit line and the rails reflect off the floor.
  vec3 V = normalize(uCam - vW);
  float fr = pow(1.0 - V.y, 4.0);
  float glow = exp(-pow((d - 1.0) * 40.0, 2.0)) * 0.55 + exp(-pow((d - 1.0) * 9.0, 2.0)) * 0.08;
  c += uRail * glow * (x >= 0.0 && x <= uN ? 1.0 : 0.4);
  c += uRail * 0.18 * (exp(-pow(x * 5.0, 2.0)) + exp(-pow((x - uN) * 5.0, 2.0)));
  c += vec3(0.5, 0.35, 0.25) * fr * 0.06;
  // Fade to the dark at the far end.
  float fog = smoothstep(uFarD * 0.8, uFarD, d);
  c = mix(c, c * 0.45, fog);
  float a = 1.0 - smoothstep(uFarD * 0.97, uFarD, d);
  o = vec4(c * a, a);
}`;
function hw3Prog(gl, vs, fs) {
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, a.name); }
  const at = {}; const m = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
  for (let i = 0; i < m; i++) { const a = gl.getActiveAttrib(p, i); at[a.name] = gl.getAttribLocation(p, a.name); }
  return { p, u, at };
}
function hw3Programs(gl) {
  HW3.progs.obj = hw3Prog(gl, HW3_VS_OBJ, HW3_FS_OBJ);
  HW3.progs.floor = hw3Prog(gl, HW3_VS_FLOOR, HW3_FS_FLOOR);
}

// --- meshes (positions in lane widths; y up, z away from the camera) ---
// A rounded box: half sizes ex, ey, ez and corner radius r. Built from a cube whose grid is packed near the edges.
function hw3RoundBox(ex, ey, ez, r, part = 0, q = 4) {
  const P = [], Nn = [], I = [], A = [];
  const ticks = e => { const t = []; for (let j = 0; j <= q; j++) t.push(-e + r * (1 - Math.cos(j / q * Math.PI / 2))); for (let j = q; j >= 0; j--) t.push(e - r * (1 - Math.cos(j / q * Math.PI / 2))); return t.filter((v, i, a) => i === 0 || Math.abs(v - a[i - 1]) > 1e-6); };
  const T = [ticks(ex), ticks(ey), ticks(ez)], E = [ex, ey, ez];
  const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];  // u axis, v axis, normal axis, sign
  for (const [ua, va, na, s] of faces) {
    const tu = T[ua], tv = T[va], base = P.length / 3;
    for (const v of tv) for (const u of tu) {
      const p = [0, 0, 0]; p[ua] = u; p[va] = v; p[na] = s * E[na];
      const q = p.map((c, i) => Math.max(-(E[i] - r), Math.min(E[i] - r, c)));
      let d = p.map((c, i) => c - q[i]); const l = Math.hypot(...d) || 1; d = d.map(c => c / l);
      P.push(...q.map((c, i) => c + d[i] * r)); Nn.push(...d); A.push(part);
    }
    const nu = tu.length;
    for (let j = 0; j + 1 < tv.length; j++) for (let i = 0; i + 1 < nu; i++) {
      const a = base + j * nu + i, b = a + 1, c = a + nu, e = c + 1;
      if (s > 0 === ((na + 1) % 3 === ua)) I.push(a, b, e, a, e, c); else I.push(a, e, b, a, c, e);
    }
  }
  return { P, N: Nn, I, A };
}
// A cymbal: a thin metal plate, domed slightly, with a bell in the middle (part 1) and the plate as part 2.
function hw3Disc(R, t) {
  const prof = [];   // [radius, height, part]
  const rb = R * 0.3, hb = t * 2.2;
  for (let j = 0; j <= 6; j++) { const a = j / 6 * Math.PI / 2; prof.push([Math.sin(a) * rb, t + Math.cos(a) * hb * 0.6, 1]); }
  for (let j = 1; j <= 6; j++) { const f = j / 6; prof.push([rb + (R - rb) * f, t * (1 - 0.45 * f), 2]); }
  for (let j = 1; j <= 4; j++) { const a = j / 4 * Math.PI; prof.push([R + Math.sin(a) * t * 0.35, t * 0.55 * (1 + Math.cos(a)) / 2 - 0.0, 2]); }
  prof.push([R * 0.6, -t * 0.2, 2], [0, -t * 0.35, 2]);
  return hw3Lathe(prof, 40);
}
// Several parts as one mesh: each [mesh, dx, dy, dz, part].
function hw3Merge(parts) {
  const P = [], Nn = [], I = [], A = [];
  for (const [m, dx, dy, dz, part] of parts) {
    const b = P.length / 3;
    for (let i = 0; i < m.P.length; i += 3) P.push(m.P[i] + dx, m.P[i + 1] + dy, m.P[i + 2] + dz);
    Nn.push(...m.N); for (let i = 0; i < m.A.length; i++) A.push(part == null ? m.A[i] : part); for (const i of m.I) I.push(i + b);
  }
  return { P, N: Nn, I, A };
}
// A drum note modelled as a real small drum: a round coloured shell, a white head in a chrome hoop, a chrome bottom
// hoop and chrome tension lugs all round the shell.
function hw3Drum() {
  const R = 0.34, top = 0.1, bot = -0.22;
  const body = hw3Lathe([
    [0, top, 4], [R * 0.6, top, 4], [R - 0.02, top - 0.002, 4],                       // the head
    [R - 0.012, top + 0.01, 3], [R + 0.01, top + 0.03, 3], [R + 0.024, top + 0.012, 3], [R + 0.024, top - 0.03, 3],   // top hoop
    [R, top - 0.035, 0], [R, (top + bot) / 2, 0], [R, bot + 0.035, 0],                 // the shell
    [R + 0.024, bot + 0.03, 3], [R + 0.024, bot - 0.005, 3], [R - 0.02, bot - 0.01, 3], [0, bot - 0.01, 3]], 48);   // bottom hoop
  const parts = [[body, 0, 0, 0, null]];
  // eight lugs round the shell, each a short chrome block with a rod up to the hoop
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * Math.PI * 2, x = Math.cos(a) * (R + 0.012), z = Math.sin(a) * (R + 0.012);
    parts.push([hw3RoundBox(0.016, 0.035, 0.016, 0.01, 0, 2), x, (top + bot) / 2, z, 3]);
    parts.push([hw3RoundBox(0.007, 0.06, 0.007, 0.005, 0, 1), Math.cos(a) * (R + 0.018), top - 0.06, Math.sin(a) * (R + 0.018), 3]);
  }
  // a thin dark rim on the head's edge (where the head meets the hoop)
  parts.push([hw3Torus(R - 0.02, 0.008), 0, top + 0.002, 0, 5]);
  return hw3Merge(parts);
}
// A cymbal note: the turned plate and bell, with a felt and a chrome wing nut on top.
function hw3Cymbal(R, t) {
  const top = t + t * 2.2 * 0.6;
  return hw3Merge([[hw3Disc(R, t), 0, 0, 0, null], [hw3Lathe([[0, 0.03, 5], [0.05, 0.03, 5], [0.05, 0, 5], [0, 0, 5]], 16), 0, top, 0, null],
    [hw3Lathe([[0, 0.07, 3], [0.018, 0.07, 3], [0.022, 0.03, 3], [0, 0.03, 3]], 12), 0, top, 0, null], [hw3RoundBox(0.05, 0.012, 0.008, 0.006, 0, 1), 0, top + 0.065, 0, 3]]);
}
// The home plates at the hit line. A drum's is a dark glossy plate in a chrome hoop with chrome bolts at the corners;
// a cymbal's is a dark disc in a chrome ring with a chrome stud. Their coloured glowing inner frames are added apart.
function hw3PlateDrum() {
  // A round home plate, as in Michael's picture: a glossy black disc with a thin dark lip; its thick coloured ring is added apart.
  return hw3Merge([[hw3Lathe([[0, 0.016, 5], [0.44, 0.016, 5], [0.46, 0, 5], [0, 0, 5]], 48), 0, 0, 0, null], [hw3Torus(0.465, 0.014), 0, 0.012, 0, 5]]);
}
function hw3PlateCym() {
  return hw3Merge([[hw3Lathe([[0, 0.016, 5], [0.44, 0.016, 5], [0.46, 0, 5], [0, 0, 5]], 48), 0, 0, 0, null], [hw3Torus(0.465, 0.014), 0, 0.012, 0, 5],
    [hw3Lathe([[0, 0.04, 3], [0.022, 0.036, 3], [0.034, 0, 3], [0, 0, 3]], 16), 0, 0.016, 0, null]]);
}
// The kick bar: one long coloured beam with a light stripe along its top and chrome caps at both ends.
function hw3KickBar() {
  const B = hw3RoundBox;
  return hw3Merge([[B(3.95, 0.06, 0.1, 0.05), 0, 0, 0, 0], [B(3.9, 0.008, 0.035, 0.006), 0, 0.058, 0, 6], [B(0.06, 0.075, 0.115, 0.03), -3.97, 0, 0, 3], [B(0.06, 0.075, 0.115, 0.03), 3.97, 0, 0, 3]]);
}
function hw3Lathe(prof, seg) {
  const P = [], Nn = [], I = [], A = [];
  const nrm = prof.map((p, i) => {
    const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
    return [dy / l, -dr / l];       // outward, for a profile that runs from the top centre outwards and back underneath
  });
  for (let s = 0; s <= seg; s++) {
    const a = s / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    prof.forEach((p, i) => { P.push(p[0] * c, p[1], p[0] * sn); Nn.push(nrm[i][0] * c, nrm[i][1], nrm[i][0] * sn); A.push(p[2]); });
  }
  const n = prof.length;
  for (let s = 0; s < seg; s++) for (let i = 0; i + 1 < n; i++) { const a = s * n + i, b = a + n; I.push(a, a + 1, b + 1, a, b + 1, b); }
  return { P, N: Nn, I, A };
}
function hw3Torus(R, r) {
  const P = [], Nn = [], I = [], A = [], S = 40, T = 10;
  for (let s = 0; s <= S; s++) { const a = s / S * Math.PI * 2;
    for (let t = 0; t <= T; t++) { const b = t / T * Math.PI * 2, nx = Math.cos(b) * Math.cos(a), ny = Math.sin(b), nz = Math.cos(b) * Math.sin(a);
      P.push((R + r * Math.cos(b)) * Math.cos(a), r * ny, (R + r * Math.cos(b)) * Math.sin(a)); Nn.push(nx, ny, nz); A.push(0); } }
  for (let s = 0; s < S; s++) for (let t = 0; t < T; t++) { const a = s * (T + 1) + t, b = a + T + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  return { P, N: Nn, I, A };
}
function hw3Quad() { return { P: [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], N: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], I: [0, 2, 1, 0, 3, 2], A: [0, 0, 0, 0] }; }
function hw3Upload(gl, m) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const pr = HW3.progs.obj, buf = (data, loc, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); } };
  buf(m.P, pr.at.aPos, 3); buf(m.N, pr.at.aNrm, 3); buf(m.A, pr.at.aPart, 1);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.I), gl.STATIC_DRAW);
  // Instance data: pos 3, scale 3, colour 4, fx 4 = 14 floats.
  const ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf);
  const lay = [['iPos', 3, 0], ['iScl', 3, 3], ['iCol', 4, 6], ['iFx', 4, 10]];
  for (const [nm, n, off] of lay) { const loc = pr.at[nm]; if (loc < 0 || loc === undefined) continue; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 56, off * 4); gl.vertexAttribDivisor(loc, 1); }
  gl.bindVertexArray(null);
  return { vao, n: m.I.length, ibuf, list: [] };
}
function hw3Meshes(gl) {
  const M = HW3.meshes;
  M.pad = hw3Upload(gl, hw3Drum());         // a drum note: a glossy rounded pad
  M.cym = hw3Upload(gl, hw3Cymbal(0.41, 0.055));                         // a cymbal note
  M.ring = hw3Upload(gl, hw3Torus(0.33, 0.04));                       // open hi-hat note, cymbal target
  M.kick = hw3Upload(gl, hw3KickBar());        // the kick bar (full width)
  M.slab = hw3Upload(gl, hw3RoundBox(0.4, 0.025, 0.22, 0.02));
  M.plateD = hw3Upload(gl, hw3PlateDrum());
  M.plateC = hw3Upload(gl, hw3PlateCym());
  M.bar = hw3Upload(gl, hw3RoundBox(0.5, 0.5, 0.5, 0.12));            // a unit bar, scaled (rails, hit line, frames)
  M.shadow = hw3Upload(gl, hw3Quad());
  // The floor: a grid in lane position and depth (fine enough for per-pixel lighting through the shader).
  const fl = HW3.progs.floor, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  HW3.floor = { vao, b, n: 0 };
  gl.enableVertexAttribArray(fl.at.aXZ); gl.vertexAttribPointer(fl.at.aXZ, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
}

// --- drawing: everything is rendered in 3D once and kept as pictures ---
// A software-rendered browser (and the test machines) cannot draw a lit 3D scene 60 times a second, so the 3D renderer
// draws each thing once and the game composes those pictures every frame: the floor with its rails and targets once
// per window size, and each kind of note once per lane at a ladder of distances (with its shadow and its reflection
// in the polished floor). A note between two rungs uses the nearer picture, scaled to its exact distance.
const hw3Rgb = hex => { const n = parseInt(String(hex).trim().slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function hw3Colors() {
  if (HW3.cols && HW3.colAt && performance.now() - HW3.colAt < 1000) return HW3.cols;
  const c = {}; for (const id of LANES.concat(['kick'])) c[id] = cssColor(id);
  HW3.cols = c; HW3.colAt = performance.now(); return c;
}
function hw3Put(list, mesh, x, d, h, sx, sy, sz, col, a, glow = 0, rim = 0, white = 0, kind = 0) {
  (list[mesh] = list[mesh] || []).push(x, d, h, sx, sy, sz, col[0], col[1], col[2], a, glow, rim, white, kind);
}
// The camera for this window (see the top of this file).
function hw3Cam(G) {
  const lp = G.lwHit, vY = G.vY, farD = 1 + G.k, nearD = (G.hitY - vY) / (H - vY);
  const toScr = (x, h, d) => [W / 2 + lp * (x - LANES.length / 2) / d, vY + ((G.hitY - vY) - lp * h) / d];
  return { lp, vY, farD, nearD, toScr, hitY: G.hitY };
}
// Renders `list` (mesh name -> instances) for the screen rectangle r = [x, y, w, h] (CSS px) and returns it as a canvas.
function hw3Render(C, list, r, floor, mirror) {
  const gl = HW3.gl, c = HW3.cv, N = LANES.length, Z = HW3_Z0;
  const pw = Math.max(1, Math.ceil(r[2] * dpr)), ph = Math.max(1, Math.ceil(r[3] * dpr));
  // The WebGL canvas is kept to the size of what is drawn: copying a picture out of it costs by the canvas's size.
  if (HW3.dbg?.keep ? (c.width < pw || c.height < ph) : (c.width !== pw || c.height !== ph)) { c.width = pw; c.height = ph; }
  gl.viewport(-r[0] * dpr, c.height - (H - r[1]) * dpr, W * dpr, H * dpr);
  gl.enable(gl.SCISSOR_TEST); gl.scissor(0, c.height - ph, pw, ph);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const common = pr => {
    gl.useProgram(pr.p); const u = pr.u;
    gl.uniform1f(u.uN, N); gl.uniform1f(u.uW, W); gl.uniform1f(u.uH, H); gl.uniform1f(u.uVY, C.vY); gl.uniform1f(u.uHit, C.hitY);
    gl.uniform1f(u.uLp, C.lp); gl.uniform1f(u.uZ0, Z); gl.uniform1f(u.uShX, 0); gl.uniform1f(u.uShY, 0);
    if (u.uCam) gl.uniform3f(u.uCam, N / 2, (C.hitY - C.vY) / C.lp, 0);
    if (u.uRail) gl.uniform3fv(u.uRail, [0.55, 0.5, 0.45]);
    if (u.uFarD) gl.uniform1f(u.uFarD, C.farD);
  };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (floor) {
    const fl = HW3.progs.floor; common(fl);
    const v = [], X = [-0.7, -0.35, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8.35, 8.7], S = 48, n0 = C.nearD * 0.97;
    for (let j = 0; j < S; j++) { const z0 = (n0 + (C.farD - n0) * j / S) * Z, z1 = (n0 + (C.farD - n0) * (j + 1) / S) * Z;
      for (let i = 0; i + 1 < X.length; i++) v.push(X[i], z0, X[i + 1], z0, X[i + 1], z1, X[i], z0, X[i + 1], z1, X[i], z1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, HW3.floor.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.uniform3fv(fl.u.uCol, LANES.flatMap(id => { const c = hw3Rgb(HW3.cols[id]), mx = Math.max(...c), mn = Math.min(...c);   // the glass takes each lane's colour at full strength
      return c.map(v => Math.min(1, (mn + (v - mn) * 1.25) / Math.max(mx, 0.01) * 0.98)); }));
    gl.uniform1fv(fl.u.uBeat, new Float32Array(40)); gl.uniform1fv(fl.u.uBeatK, new Float32Array(40)); gl.uniform1i(fl.u.uNB, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(HW3.floor.vao); gl.drawArrays(gl.TRIANGLES, 0, v.length / 2);
  }
  const ob = HW3.progs.obj; common(ob);
  const M = HW3.meshes;
  const draw = m => { const L = list[m]; if (!L || !L.length) return; const me = M[m]; gl.bindVertexArray(me.vao); gl.bindBuffer(gl.ARRAY_BUFFER, me.ibuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, me.n, gl.UNSIGNED_SHORT, 0, L.length / 14); };
  if (mirror) {   // the polished floor mirrors the object faintly
    gl.uniform1f(ob.u.uMir, -1); gl.uniform1f(ob.u.uAMul, 0.14);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    for (const m of ['kick', 'pad', 'cym', 'ring']) draw(m);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
  }
  gl.uniform1f(ob.u.uMir, 1); gl.uniform1f(ob.u.uAMul, 1);
  draw('shadow');
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  for (const m of ['bar', 'slab', 'plateD', 'plateC', 'kick', 'pad', 'cym', 'ring']) draw(m);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null);
  // The picture is read back without waiting: copied into a buffer on the graphics side and collected a frame or
  // two later by hw3Poll (a direct read would stall the page and the browser warns about it).
  const job = { w: pw, h: ph, ready: false, img: null, buf: gl.createBuffer() };
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, job.buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, pw * ph * 4, gl.STREAM_READ);
  gl.readPixels(0, c.height - ph, pw, ph, gl.RGBA, gl.UNSIGNED_BYTE, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  job.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  HW3.jobs.push(job);
  return job;
}
// Collects the pictures the graphics side has finished: upside down and with premultiplied colour, so each is turned
// the right way up and divided out into an ImageData on a canvas of its own.
function hw3Poll() {
  const gl = HW3.gl; if (!gl || !HW3.jobs.length) return;
  HW3.jobs = HW3.jobs.filter(j => {
    if (gl.getSyncParameter(j.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
    const { w, h } = j, src = new Uint8Array(w * h * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, j.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, src); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteBuffer(j.buf); gl.deleteSync(j.sync);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const x = out.getContext('2d'), im = x.createImageData(w, h), d = im.data, row = w * 4;
    for (let y = 0; y < h; y++) { const a = (h - 1 - y) * row, b = y * row;
      for (let i = 0; i < row; i += 4) { const al = src[a + i + 3]; if (!al) continue; const k = 255 / al;
        d[b + i] = src[a + i] * k; d[b + i + 1] = src[a + i + 1] * k; d[b + i + 2] = src[a + i + 2] * k; d[b + i + 3] = al; } }
    x.putImageData(im, 0, 0);
    j.img = out; j.ready = true; if (j.after) j.after(j);
    return false;
  });
}
// The floor, side boards, chrome rails and the lane targets: one picture per window size (and lane colours).
function hw3Floor(G) {
  const cols = hw3Colors(), key = [W, H, dpr, LANES.map(id => cols[id]).join()].join();
  if (HW3.floorJob && HW3.floorKey === key) return HW3.floorJob;
  const C = hw3Cam(G), N = LANES.length, Z = HW3_Z0, L = {}, P = {};
  const railLen = (C.farD - C.nearD * 0.97) * Z, railMid = (C.farD + C.nearD * 0.97) / 2;
  for (const x of [-0.1, N + 0.1]) hw3Put(L, 'bar', x, railMid, 0.06, 0.16, 0.12, railLen, [0.72, 0.74, 0.8], 1);
  LANES.forEach((id, i) => {
    const col = hw3Rgb(cols[id]), x = i + 0.5;
    hw3Put(P, 'shadow', x + 0.05, 1 - 0.06 / Z, 0.002, 0.52, 1, 0.34, [0, 0, 0], 0.55, 0, 0, 0, 1);
    if (padInfo(id).cym) {
      hw3Put(P, 'plateC', x, 1, 0.02, 1, 1, 1, col, 1);
      hw3Put(P, 'ring', x, 1, 0.04, 1.2, 0.7, 1.2, col, 1, 0, 0, 0, 2);       // the thick glowing ring
    } else {
      hw3Put(P, 'plateD', x, 1, 0.02, 1, 1, 1, col, 1);
      hw3Put(P, 'ring', x, 1, 0.04, 1.2, 0.7, 1.2, col, 1, 0, 0, 0, 2);       // glowing inner ring (round, like the drum)
    }
  });
  hw3Put(L, "bar", N / 2, 1 - HW3_KICK / Z, 0.012, N, 0.02, 0.13, hw3Rgb(cols.kick).map(v => v * 0.45), 0.85);   // the kick's lane, under the hit line
  // The old pictures are kept until the new ones are made (a resize mid-song): scaled, they stand in for a few frames.
  if (HW3.floorJob && HW3.floorJob.ready && HW3.platesJob && HW3.platesJob.ready) HW3.old = { floor: HW3.floorJob, plates: HW3.platesJob, sprites: HW3.sprites, ladder: HW3.ladder, lp: HW3.lp };
  HW3.lp = C.lp;
  HW3.floorJob = hw3Render(C, L, [0, 0, W, H], true, false); HW3.floorKey = key;
  // The home plates are a picture of their own, laid over the kick bars, so a kick bar always passes beneath them.
  HW3.platesJob = hw3Render(C, P, [0, 0, W, H], false, false);
  // Each home plate throws a soft pool of its colour on the floor round it.
  HW3.floorJob.after = j => { const x2 = j.img.getContext('2d'); x2.setTransform(dpr, 0, 0, dpr, 0, 0); x2.globalCompositeOperation = 'lighter';
    LANES.forEach((id, i) => { const p = C.toScr(i + 0.5, 0, 1), r = C.lp * 0.75, gr = x2.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      gr.addColorStop(0, cols[id] + '55'); gr.addColorStop(1, cols[id] + '00'); x2.fillStyle = gr; x2.save(); x2.translate(p[0], p[1]); x2.scale(1, 0.45); x2.translate(-p[0], -p[1]); x2.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); x2.restore(); }); };
  HW3.sprites = new Map(); HW3.ladder = null;
  return HW3.floorJob;
}
// The distances notes are pictured at: a few under the hit line (missed notes slide on), the hit line, and up the highway.
function hw3Ladder(C) {
  if (HW3.ladder && HW3.ladderKey === C.farD + '|' + C.nearD) return HW3.ladder;
  const L = [];
  for (let j = 0; j < 3; j++) L.push(C.nearD + (1 - C.nearD) * j / 3);
  for (let j = 0; j <= 14; j++) L.push(Math.exp(Math.log(C.farD + 0.02) * j / 14));
  HW3.ladder = L; HW3.ladderKey = C.farD + '|' + C.nearD; return L;
}
const hw3Rung = (L, d) => { let b = 0; for (let i = 1; i < L.length; i++) if (Math.abs(Math.log(L[i] / d)) < Math.abs(Math.log(L[b] / d))) b = i; return b; };
// What a note looks like, as a key for its picture: shape, lane, size, colour, glow, white rim, white bell, see-through.
function hw3Look(n, tint, glow) {
  const cols = hw3Colors();
  const ghost = !n.grace && n.v < 55, accent = !n.grace && n.v > 108;
  const k = n.pad === 'kick' ? (n.v < 55 ? 0.7 : n.v > 108 ? 1.3 : 1) : n.grace ? 0.5 : ghost ? 0.72 : accent ? 1.15 : 1;
  const lane = LANES.indexOf(n.pad === 'hhpedal' ? 'hihat' : n.pad);
  const shape = n.pad === 'kick' ? 'kick' : n.pad === 'hhpedal' ? 'pedal' : padInfo(n.pad).cym ? (n.art === 'open' ? 'ring' : 'cym') : 'pad';
  return { shape, lane, x: n.pad === 'kick' ? LANES.length / 2 : lane + 0.5 - (n.grace ? 0.3 : 0), k, col: tint || cols[n.pad === 'hhpedal' ? 'hihat' : n.pad] || '#ffffff',
    glow: glow || 0, rim: accent ? 1 : 0, white: n.art === 'bell' || (tint && n.pad !== 'kick' && n.pad !== 'hhpedal' && !padInfo(n.pad).cym) ? 1 : 0, see: n.art === 'xstick' ? 1 : 0, ghost };
}
function hw3Sprite(C, lk, rung, budget) {
  const key = [lk.shape, lk.x, lk.k, lk.col, lk.glow, lk.rim, lk.white, lk.see, rung].join('|');
  let s = HW3.sprites.get(key);
  if (s || budget.n <= 0) return s;
  budget.n--;
  const d = HW3.ladder[rung], L = {}, Z = HW3_Z0, col = hw3Rgb(lk.col), k = lk.k;
  // The box around it, on screen: its width and height, with room for the shadow, the reflection and the rim light.
  let hx, hy, hz, dk = d;
  if (lk.shape === 'kick') {
    dk = d - HW3_KICK / Z;
    hw3Put(L, 'shadow', lk.x + 0.04, dk - 0.07 / Z, 0.004, 4.1, 1, 0.26, [0, 0, 0], 0.55, 0, 0, 0, 1);
    hw3Put(L, 'kick', lk.x, dk, 0.045 * k, 1, 0.75 * k, 1, col, 1, lk.glow, lk.rim);
    hx = 4.25; hy = 0.08 * k + 0.12; hz = 0.3;
  } else if (lk.shape === 'pedal') {
    hw3Put(L, 'pad', lk.x, d, 0.05, 0.45 * (lk.rim ? 1.2 : 1), 0.35, 0.5, col, 1, lk.glow, lk.rim);
    hx = 0.3; hy = 0.15; hz = 0.2;
  } else {
    const cym = lk.shape !== 'pad';
    hw3Put(L, 'shadow', lk.x + 0.06 * k, d - 0.12 * k / Z, 0.004, 0.46 * k, 1, (cym ? 0.34 : 0.36) * k, [0, 0, 0], 0.68, 0, 0, 0, 1);
    if (lk.shape === 'ring') hw3Put(L, 'ring', lk.x, d, 0.08 * k, k, k * 1.4, k, col, 1, lk.glow, lk.rim);
    else if (cym) hw3Put(L, 'cym', lk.x, d, 0.12 * k, k, k, k, col, 1, lk.glow, lk.rim, lk.white);
    else hw3Put(L, "pad", lk.x, d, 0.235 * k, k, k, k, lk.see ? col.map(v => v * 0.6) : col, 1, lk.glow, lk.rim, lk.white);
    hx = 0.48 * k; hy = 0.42 * k; hz = (cym ? 0.3 : 0.42) * k;
  }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const sx of [-hx, hx]) for (const sy of [-hy, hy]) for (const sz of [-hz, hz]) {
    const p = C.toScr(lk.x + sx, sy, dk + sz / Z); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
  }
  x0 = Math.floor(x0 - 3); y0 = Math.floor(y0 - 3); x1 = Math.ceil(x1 + 3); y1 = Math.ceil(y1 + 3);
  const job = hw3Render(C, L, [x0, y0, x1 - x0, y1 - y0], false, false);
  const at = C.toScr(lk.x, 0, d);
  s = { job, ox: x0 - at[0], oy: y0 - at[1], w: x1 - x0, h: y1 - y0, d };
  HW3.sprites.set(key, s);
  if (HW3.sprites.size > 1500) HW3.sprites.delete(HW3.sprites.keys().next().value);
  return s;
}
// Draws one note picture at depth d, `lift` lanes above the floor; false when its picture is not made yet.
function hw3Blit(C, lk, d, lift, budget) {
  let s = hw3Sprite(C, lk, hw3Rung(HW3.ladder, d), budget), k = 1;
  if ((!s || !s.job.ready) && HW3.old && HW3.old.ladder) {   // its new picture is not made yet: the old one, scaled
    const o = HW3.old, key = [lk.shape, lk.x, lk.k, lk.col, lk.glow, lk.rim, lk.white, lk.see, hw3Rung(o.ladder, d)].join('|'), os = o.sprites.get(key);
    if (os && os.job.ready) { s = os; k = C.lp / (o.lp || C.lp); }
  }
  if (!s || !s.job.ready) return false;
  const sc = s.d / d * k, at = C.toScr(lk.x, lift, d);
  cx.drawImage(s.job.img, at[0] + s.ox * sc, at[1] + s.oy * sc, s.w * sc, s.h * sc);
  return true;
}
// Pictures for a chart's notes are made ahead, a few per frame, from the start of the count-in.
function hw3Warm(g) {
  if (!hw3Active()) return;
  const seen = new Set(); g.hw3Todo = [];
  const add = lk => { const k = JSON.stringify(lk); if (!seen.has(k)) { seen.add(k); g.hw3Todo.push(lk); } };
  // The list is worked from its end: the plain looks are made first, then red (missed), orange and lit ones.
  for (const n of g.notes) { add(hw3Look(n, FX_COL.miss)); add(hw3Look(n, FX_COL.ok, 0)); add(hw3Look(n, null, 1)); }
  const plain = []; for (const n of g.notes) { const lk = hw3Look(n), k = JSON.stringify(lk); if (!seen.has(k)) { seen.add(k); plain.push(lk); } }
  g.hw3Todo.push(...plain);
}
function hw3Draw(G, g, songT, now) {
  const N = LANES.length, u = G.unit, { top, hitY, xAt, yOf } = G;
  hw3Poll();
  hw3Floor(G);
  const fresh = HW3.floorJob.ready && HW3.platesJob.ready, old = !fresh && HW3.old;
  if (!fresh && !old) return false;   // the very first frame or two: the flat drawing
  const floorImg = fresh ? HW3.floorJob.img : old.floor.img, platesImg = fresh ? HW3.platesJob.img : old.plates.img;
  const C = hw3Cam(G); hw3Ladder(C);
  cx.drawImage(floorImg, 0, 0, W, H);
  // Panels moving with the beat (every other beat a shade darker), beat and bar lines, section marks.
  if (g) {
    cx.fillStyle = 'rgba(0,0,0,.1)';
    for (let b = 0; b + 1 < g.beats.length; b++) {
      const y0 = yOf(g.beats[b + 1].t - songT), y1 = yOf(g.beats[b].t - songT);
      if (y1 < top) break;
      if (y0 > H) continue;
      const a = Math.max(top, y0), z = Math.min(H, y1);
      for (let i = b % 2; i < N; i += 2) quad(xAt(i, a), a, xAt(i + 1, a), a, xAt(i + 1, z), z, xAt(i, z), z), cx.fill();
    }
    for (const b of g.beats) { const y = yOf(b.t - songT); if (y < top) break; if (y > hitY) continue;
      cx.fillStyle = b.bar ? 'rgba(255,240,220,.38)' : 'rgba(255,240,220,.12)'; cx.fillRect(xAt(0, y), y, xAt(N, y) - xAt(0, y), b.bar ? 2 : 1); }
    for (const m of g.marks) { const y = yOf(m.t - songT); if (y < top) break; if (y > hitY) continue; cx.fillStyle = '#ffe9c4'; cx.fillRect(xAt(0, y), y - 1, xAt(N, y) - xAt(0, y), 3); }
  }
  // A band of light slides down the glass every other beat or so (Effects Full only): one gradient fill.
  if (!prefs.fxLow) {
    const ph = ((g && !g.paused ? songT / ((g.beatMs || 600) * 4) : now / 2400) % 1 + 1) % 1, bandH = (H - top) * 0.16, yc = top + ph * (H - top + bandH * 2) - bandH;
    const ya = Math.max(top, yc - bandH), yb = Math.min(H, yc + bandH);
    if (yb > ya) { const gr = cx.createLinearGradient(0, yc - bandH, 0, yc + bandH); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.13)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = gr; quad(xAt(0, ya), ya, xAt(N, ya), ya, xAt(N, yb), yb, xAt(0, yb), yb); cx.fill(); cx.restore(); }
  }
  // Neon strips on the rails and the hit line, in the crowd's colour, with a soft glow.
  const rc = railCol();
  cx.save(); cx.globalCompositeOperation = 'lighter';
  for (const i of [0, N]) { const xa = xAt(i, top), xb = xAt(i, H), dx = i ? u * 0.12 : -u * 0.12;
    cx.strokeStyle = rc; cx.globalAlpha = 0.22; cx.lineWidth = Math.max(5, u * 0.9); cx.beginPath(); cx.moveTo(xa + dx, top); cx.lineTo(xb + dx, H); cx.stroke();
    cx.globalAlpha = 0.9; cx.lineWidth = Math.max(2, u * 0.2); cx.stroke(); }
  { const x0 = xAt(0, hitY), x1 = xAt(N, hitY), gr = cx.createLinearGradient(0, hitY - u * 1.6, 0, hitY + u * 1.6);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, rc); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.globalAlpha = 0.35; cx.fillStyle = gr; cx.fillRect(x0, hitY - u * 1.6, x1 - x0, u * 3.2);
    cx.globalAlpha = 1; cx.fillStyle = rc; cx.fillRect(x0, hitY - u * 0.08, x1 - x0, u * 0.16); }
  if (g && g.flashes.kick && now - g.flashes.kick < 120) { const C0 = hw3Cam(G), a = C0.toScr(0, 0, 1 - (HW3_KICK - 0.13) / HW3_Z0), b = C0.toScr(N, 0, 1 - (HW3_KICK + 0.13) / HW3_Z0); cx.globalAlpha = 0.8; cx.fillStyle = cssColor('kick'); cx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  cx.restore();
  if (!g) { cx.drawImage(platesImg, 0, 0, W, H); return true; }
  if (!g.hw3Todo) hw3Warm(g);
  // Notes, far ones first so near ones cover them; kick bars before the other notes at the same distance.
  const budget = { n: 2 };   // pictures are made on the graphics side and collected later: two new ones a frame
  while (g.hw3Todo && g.hw3Todo.length && budget.n > 0) { const lk = g.hw3Todo[g.hw3Todo.length - 1]; for (let r = 0; r < HW3.ladder.length && budget.n > 0; r++) hw3Sprite(C, lk, r, budget); if (budget.n > 0) g.hw3Todo.pop(); }
  budget.n = Math.max(budget.n, 1);
  const look = LOOK / prefs.speed, dOf = dt => 1 + G.k * dt / look, fogEnd = 1 + G.k * 0.88;
  const vis = [];
  for (let i = g.firstVis; i < g.notes.length; i++) {
    const n = g.notes[i], d = dOf(n.t - songT);
    if (d > C.farD + 0.02) break;
    if (n.judged && n.judged !== 'miss') continue;
    if (n.t < g.hideBefore - 1 || d < C.nearD - 0.03) continue;
    vis.push([n, d]);
  }
  // Kick bars all go down first, so they always lie beneath the other notes; then the rest, far ones first.
  vis.sort((a, b) => (b[0].pad === 'kick') - (a[0].pad === 'kick') || b[1] - a[1]);
  const one = ([n, d]) => {
    const miss = n.judged === 'miss';
    // A missed note turns red where it is and slides on past the hit line, fading out over the 0.3 s after it is judged.
    const a = (d > fogEnd ? Math.max(0, (C.farD - d) / (C.farD - fogEnd)) : 1) * (miss ? Math.max(0, Math.min(0.95, 1 - (songT - n.t - WIN.ok) / 300)) : 1);
    if (a <= 0.01) return;
    const lk = hw3Look(n, miss ? FX_COL.miss : null);
    cx.globalAlpha = a;   // solid: a ghost note is smaller, never see-through
    const melt = n.pad !== 'kick' && (miss || !n.judged) ? Math.max(0, Math.min(1, (songT - n.t - 50) / 200)) : 0;   // a note going by unstruck starts to sag
    if (melt > 0) { const at = C.toScr(lk.x, 0, d); cx.save(); cx.translate(at[0], at[1]); cx.scale(1 + melt * 0.5, 1 - melt * 0.8); cx.translate(-at[0], -at[1]); }
    const drawn = hw3Blit(C, lk, d, 0, budget);
    if (melt > 0) cx.restore();
    if (!drawn) {   // its picture is not made yet: the flat drawing for now
      const y = yOf(n.t - songT), s = G.sOf(y);
      if (n.pad === 'kick') kickBarAt(G, y + u * 1.5 * s, u * s, miss ? FX_COL.miss : cssColor('kick'));
      else gem(n, laneX(G, n.pad, y), y, G.lwHit * s, u * s, miss ? FX_COL.miss : null);
    }
  };
  // Kick bars (and a struck kick) first, then the home plates over them, then every other note.
  for (const v of vis) if (v[0].pad === 'kick') one(v);
  cx.globalAlpha = 1;
  hw3FxNotes(G, g, now, C, 'kick');
  cx.drawImage(platesImg, 0, 0, W, H);
  hw3Flash(G, g, now);
  // The kick bar lies under the plates, so its judgement also shows as a band of light along the hit line over them:
  // its own colour when on time, orange when early or late, red when missed.
  for (const f of g.fx) {
    if (f.pad !== 'kick' || f.noNote || f.dyn === 'loud' || f.dyn === 'soft') continue;
    const p = (now - f.at) / 380; if (p >= 1) continue;
    const late = f.grade === 'ok' || f.grade === 'miss', col = f.grade === 'miss' ? FX_COL.miss : late ? FX_COL.ok : cssColor('kick'), x0 = xAt(0, hitY), x1 = xAt(N, hitY), hh = u * 0.5;
    cx.save();
    if (!late) {   // on time: the bar lights up, a white-hot core in a wide glow of its own colour
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.9 * (1 - p);
      const gr = cx.createLinearGradient(0, hitY - hh * 2.2, 0, hitY + hh * 2.2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = gr; cx.fillRect(x0, hitY - hh * 2.2, x1 - x0, hh * 4.4);
      cx.fillStyle = '#fff6e0'; cx.fillRect(x0, hitY - u * 0.06, x1 - x0, Math.max(2, u * 0.12));
    } else {       // early or late (orange) or missed (red): a flat bar with a dark edge just below the plates, no glow
      cx.globalAlpha = 1 - p * p; cx.fillStyle = '#2a1404'; cx.fillRect(x0, hitY + u * 0.45, x1 - x0, Math.max(8, u * 0.8));
      cx.fillStyle = col; cx.fillRect(x0, hitY + u * 0.52, x1 - x0, Math.max(6, u * 0.66));
    }
    cx.restore();
  }
  for (const v of vis) if (v[0].pad !== 'kick') one(v);
  cx.globalAlpha = 1;
  hw3FxNotes(G, g, now, C, 'other');
  cx.globalAlpha = 1;
  return true;
}
// The marks that stay flat on top of a 3D note: cross-stick cross, buzz zigzag and the hand wedge.
function hw3Marks(G, g, songT) {
  if (!g) return;
  const look = LOOK / prefs.speed;
  for (let i = g.firstVis; i < g.notes.length; i++) {
    const n = g.notes[i]; const y = G.yOf(n.t - songT);
    if (y < G.top) break;
    if (n.judged || n.t < g.hideBefore - 1 || y > H + 40) continue;
    if (n.art !== 'xstick' && n.art !== 'buzz' && !(n.hand && !n.grace)) continue;
    const s = G.sOf(y), u = G.unit * s, lw = G.lwHit * s, x = laneX(G, n.pad, y) - (n.grace ? lw * 0.3 : 0), hh = u, hw = lw * 0.36, yy = y - u * 0.9;
    cx.strokeStyle = '#fff'; cx.fillStyle = '#fff'; cx.lineWidth = Math.max(1.5, u * 0.16);
    if (n.art === 'xstick') { cx.beginPath(); cx.moveTo(x - hh, yy - hh * 0.6); cx.lineTo(x + hh, yy + hh * 0.6); cx.moveTo(x + hh, yy - hh * 0.6); cx.lineTo(x - hh, yy + hh * 0.6); cx.stroke(); }
    if (n.art === 'buzz') { cx.beginPath(); for (let j = 0; j <= 6; j++) cx.lineTo(x - hw * 0.6 + hw * 0.2 * j, yy + (j % 2 ? -1 : 1) * hh * 0.45); cx.stroke(); }
    if (n.hand && !n.grace) { const dd = n.hand === 'L' ? -1 : 1, ex = x + dd * hw; cx.beginPath(); cx.moveTo(ex + dd * hh * 0.9, yy); cx.lineTo(ex, yy - hh * 0.7); cx.lineTo(ex, yy + hh * 0.7); cx.closePath(); cx.fill(); }
  }
}

// Before a run's clock starts: the floor picture (the slowest to make) and the pictures at the hit line.
function hw3Prepare(g) {
  if (!W || !hw3Active()) return;
  const G = geom(); hw3Floor(G); const C = hw3Cam(G); hw3Ladder(C);
  hw3Warm(g);
  const r1 = hw3Rung(HW3.ladder, 1), b = { n: 12 };
  for (const lk of g.hw3Todo) hw3Sprite(C, lk, r1, b);
}

// The struck notes at the hit line: lit and lifting (on time), orange (early or late) or red (missed).
function hw3FxNotes(G, g, now, C, which) {
  if (!C) { C = hw3Cam(G); hw3Ladder(C); }
  const fxs = g.fx.slice().sort((a, b) => (b.pad === 'kick') - (a.pad === 'kick'));   // kick bars underneath
  for (const f of fxs) {
    if (f.dyn === 'loud' || f.dyn === 'soft' || f.noNote || (which && (which === 'kick') !== (f.pad === 'kick'))) continue;
    if (f.grade === 'miss' && f.n && f.n.judged === 'miss') continue;   // the missed note itself turns red and slides on
    const p = (now - f.at) / 380; if (p >= 1) continue;
    const on = f.grade === 'perfect' || f.grade === 'good', n = f.n || { pad: f.pad, v: 90 };
    const lk = hw3Look(n, f.grade === 'ok' ? FX_COL.ok : f.grade === 'miss' ? FX_COL.miss : null, on ? 1 : 0);
    cx.globalAlpha = on ? Math.max(0, 1 - p * 3.2) : (1 - p * p) * (f.grade === 'miss' ? 0.8 : 1);   // on time: it bursts (see glassFx)
    if (cx.globalAlpha <= 0.01) continue;
    if (!hw3Blit(C, lk, 1, on ? 0.35 * p : 0, { n: 6 })) {   // its picture is not made yet: the flat drawing
      const y = G.hitY - (on ? G.unit * 0.8 * p : 0), tint = f.grade === 'ok' ? FX_COL.ok : f.grade === 'miss' ? FX_COL.miss : null;
      if (f.pad === 'kick') kickBarAt(G, G.hitY, G.unit * 0.55, tint || shade(cssColor('kick'), 0.45)); else gem(n, laneX(G, f.pad, y), y, G.lwHit, G.unit, tint, on);
    }
  }
  cx.globalAlpha = 1;
}

// A home plate lights up when its pad is hit.
function hw3Flash(G, g, now) {
  const { xAt, hitY } = G;
  cx.save(); cx.globalCompositeOperation = 'lighter';
  // A target lights up when its pad is hit.
  LANES.forEach((id, i) => {
    if (!(g && g.flashes[id] && now - g.flashes[id] < 120)) return;
    const x = xAt(i + 0.5, hitY), r = G.lwHit * 0.6, gr = cx.createRadialGradient(x, hitY, 0, x, hitY, r), col = cssColor(id);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.globalAlpha = 0.9; cx.fillStyle = gr; cx.fillRect(x - r, hitY - r, r * 2, r * 2);
  });
  cx.restore();
}
