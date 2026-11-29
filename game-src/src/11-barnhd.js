// ---------- The barn, painted smooth at full resolution ----------
// The same barn as the pixel painter (same walls, beams, windows, balcony, pillars, banners and lanterns, at the same
// places, so the crowd stands where it did), drawn with soft shading, wood grain, shaped stones and glowing glass at
// the window's own resolution. Returns the back picture and the front layer (railing, lower banners and the two side
// lanterns, which stand in front of the balcony crowd), plus the balcony's place in the 200-unit barn height.
function skPaintBarnHD(cw, ch) {
  const back = document.createElement('canvas'), front = document.createElement('canvas');
  back.width = front.width = cw; back.height = front.height = ch;
  const B = back.getContext('2d'), F = front.getContext('2d'), R = skRng(1234567);
  const u = ch / 200, Y = v => v * u, bwU = Math.max(120, Math.round(cw / ch * 200)), X = f => f * cw, XU = v => v / bwU * cw;
  const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${a})`;
  const shade = (c, k) => c.map(v => v * k);
  // Wood: a board with a soft light along it, darker edges, and fine grain lines.
  const grain = (x, ctx, x0, y0, w, h, vertical, base, n = 6) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    for (let i = 0; i < n; i++) {
      const t = R(), a = 0.05 + R() * 0.09;
      ctx.strokeStyle = rgb(shade(base, 0.55), a); ctx.lineWidth = Math.max(1, u * (0.15 + R() * 0.35));
      ctx.beginPath();
      if (vertical) { const gx = x0 + t * w; ctx.moveTo(gx, y0); for (let y = y0; y <= y0 + h; y += u * 6) ctx.lineTo(gx + Math.sin(y / (u * 9) + i) * u * 0.5, y); }
      else { const gy = y0 + t * h; ctx.moveTo(x0, gy); for (let xx = x0; xx <= x0 + w; xx += u * 6) ctx.lineTo(xx, gy + Math.sin(xx / (u * 11) + i * 2) * u * 0.35); }
      ctx.stroke();
    }
    ctx.restore();
  };
  const beam = (ctx, x0, y0, w, h, vertical, base = [150, 96, 50]) => {
    base = base.map(v => v * (base[0] < 135 ? 1.32 : 1));   // daylight: all the timber a shade lighter
    const g = vertical ? ctx.createLinearGradient(x0, 0, x0 + w, 0) : ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, rgb(shade(base, 0.45))); g.addColorStop(0.18, rgb(shade(base, 1.12))); g.addColorStop(0.55, rgb(base)); g.addColorStop(0.9, rgb(shade(base, 0.62))); g.addColorStop(1, rgb(shade(base, 0.35)));
    ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    grain(0, ctx, x0, y0, w, h, vertical, base, Math.round((vertical ? w : h) / u));
    // a knot or two
    for (let i = 0; i < (vertical ? h : w) / (u * 60); i++) {
      const kx = vertical ? x0 + w * (0.3 + R() * 0.4) : x0 + R() * w, ky = vertical ? y0 + R() * h : y0 + h * (0.3 + R() * 0.4), r = u * (0.6 + R() * 0.8);
      const kg = ctx.createRadialGradient(kx, ky, 0, kx, ky, r * 1.8); kg.addColorStop(0, rgb(shade(base, 0.4), 0.8)); kg.addColorStop(1, rgb(shade(base, 0.4), 0));
      ctx.fillStyle = kg; ctx.beginPath(); ctx.ellipse(kx, ky, vertical ? r : r * 1.8, vertical ? r * 1.8 : r, 0, 0, Math.PI * 2); ctx.fill();
    }
  };
  // Back wall: horizontal planks with joints.
  const plankH = Y(5);
  for (let y = 0, row = 0; y < ch; y += plankH, row++) {
    const k = 0.88 + R() * 0.24, base = shade([168, 108, 58], k);
    let x = -R() * X(0.1);
    while (x < cw) {
      const len = XU(18 + R() * 26) * 1.0;
      const g = B.createLinearGradient(0, y, 0, y + plankH); g.addColorStop(0, rgb(shade(base, 1.18))); g.addColorStop(0.25, rgb(base)); g.addColorStop(0.85, rgb(shade(base, 0.82))); g.addColorStop(1, rgb(shade(base, 0.5)));
      B.fillStyle = g; B.fillRect(x, y, len, plankH);
      grain(0, B, x, y, len, plankH, false, base, 3);
      B.fillStyle = 'rgba(20,10,4,.55)'; B.fillRect(x + len - Math.max(1, u * 0.4), y, Math.max(1, u * 0.4), plankH);
      x += len;
    }
    B.fillStyle = 'rgba(16,8,3,.7)'; B.fillRect(0, y + plankH - Math.max(1, u * 0.45), cw, Math.max(1, u * 0.45));
  }
  // Windows: daylight, a blue sky with soft clouds over green trees.
  const sky = (x0, y0, w, h) => {
    B.save(); B.beginPath(); B.rect(x0, y0, w, h); B.clip();
    const g = B.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#4f9fe8'); g.addColorStop(0.6, '#a9dcff'); g.addColorStop(1, '#e8f7ff');
    B.fillStyle = g; B.fillRect(x0, y0, w, h);
    for (let i = 0; i < Math.max(2, w / (u * 14)); i++) { const cx0 = x0 + R() * w, cy = y0 + h * (0.12 + R() * 0.3), r = u * (2 + R() * 2.5);
      B.fillStyle = 'rgba(255,255,255,.85)'; for (let j = 0; j < 4; j++) { B.beginPath(); B.ellipse(cx0 + (j - 1.5) * r * 0.8, cy + (j % 2) * r * 0.25, r, r * 0.6, 0, 0, 7); B.fill(); } }
    // trees: far ones pale, near ones deep green, with lit tops
    for (const [k, col, lit] of [[0.62, '#7fc071', '#a6dd8c'], [0.74, '#3f9a45', '#6cc35e'], [0.86, '#2a7a36', '#4fa94a']]) {
      for (let tx = x0 - u * 3; tx < x0 + w + u * 3; tx += u * (3 + R() * 3)) { const r = u * (2.5 + R() * 3), ty = y0 + h * k + R() * u * 2;
        const tg = B.createRadialGradient(tx - r * 0.3, ty - r * 0.4, 0, tx, ty, r); tg.addColorStop(0, lit); tg.addColorStop(1, col);
        B.fillStyle = tg; B.beginPath(); B.arc(tx, ty, r, 0, 7); B.fill(); }
      B.fillStyle = col; B.fillRect(x0, y0 + h * (k + 0.04), w, h);
    }
    B.restore();
  };
  const win = (x0, y0, w, h, moon) => {
    sky(x0, y0, w, h);
    const fw = Y(2);
    beam(B, x0 - fw, y0 - fw, w + fw * 2, fw, false, [70, 44, 24]); beam(B, x0 - fw, y0 + h, w + fw * 2, fw * 1.4, false, [70, 44, 24]);
    beam(B, x0 - fw, y0, fw, h, true, [70, 44, 24]); beam(B, x0 + w, y0, fw, h, true, [70, 44, 24]);
    beam(B, x0 + w / 2 - fw / 2, y0, fw, h, true, [78, 50, 28]); beam(B, x0, y0 + h / 2 - fw / 2, w, fw, false, [78, 50, 28]);
  };
  win(X(0.5) - XU(22), Y(13), XU(44), Y(22), true);
  win(X(0.3) - XU(7), Y(14), XU(14), Y(18), false);
  win(X(0.7) - XU(7), Y(14), XU(14), Y(18), false);
  // Rafters rising to the middle.
  for (let i = 0; i < 2; i++) {
    B.save(); B.translate(i ? cw : 0, Y(44) + Y(3)); B.scale(i ? -1 : 1, 1);
    const len = Math.hypot(cw / 2 + XU(10), Y(52)), ang = -Math.atan2(Y(52), cw / 2);
    B.rotate(ang); beam(B, 0, -Y(3), len, Y(6), false, [100, 64, 34]); B.restore();
  }
  beam(B, 0, Y(8), cw, Y(7), false, [104, 66, 36]);
  for (const fx of [0.12, 0.3, 0.7, 0.88]) beam(B, X(fx) - XU(4), 0, XU(8), ch, true);
  // Balcony: floor beam; railing on the front layer.
  const balTop = Math.round(200 * 36 / 200), balFloor = 52;
  beam(B, 0, Y(balFloor), cw, Y(6), false, [98, 62, 34]);
  beam(F, 0, Y(balTop + 5), cw, Y(3), false, [128, 86, 48]);
  for (let x = XU(2); x < cw; x += XU(7)) beam(F, x, Y(balTop + 8), XU(2), Y(balFloor - balTop - 8), true, [96, 62, 32]);
  // A tall arched window in each side wall, daylight pouring in.
  const pw = Math.max(XU(10), cw * 0.04);
  SK.sideWins = [];
  const arch = (xc) => {
    const w = Math.min(XU(26), cw * 0.105), x0 = xc - w / 2, y0 = Y(66), h = Y(74), fw = Y(2.2);
    B.save(); B.beginPath(); B.moveTo(x0, y0 + h); B.lineTo(x0, y0 + w / 2); B.arc(xc, y0 + w / 2, w / 2, Math.PI, 0); B.lineTo(x0 + w, y0 + h); B.closePath(); B.clip();
    sky(x0, y0, w, h); B.restore();
    // frame: an arch of timber, a sill, and glazing bars
    B.lineWidth = fw; B.strokeStyle = rgb([118, 74, 38]);
    B.beginPath(); B.moveTo(x0, y0 + h); B.lineTo(x0, y0 + w / 2); B.arc(xc, y0 + w / 2, w / 2, Math.PI, 0); B.lineTo(x0 + w, y0 + h); B.stroke();
    B.lineWidth = fw * 0.45; B.strokeStyle = rgb([176, 120, 66]); B.beginPath(); B.moveTo(x0 - fw * 0.2, y0 + h); B.lineTo(x0 - fw * 0.2, y0 + w / 2); B.arc(xc, y0 + w / 2, w / 2 + fw * 0.2, Math.PI, 0); B.lineTo(x0 + w + fw * 0.2, y0 + h); B.stroke();
    B.lineWidth = fw * 0.55; B.strokeStyle = rgb([104, 64, 32]);
    B.beginPath(); B.moveTo(xc, y0); B.lineTo(xc, y0 + h); for (const f of [0.3, 0.55, 0.8]) { B.moveTo(x0, y0 + h * f); B.lineTo(x0 + w, y0 + h * f); } B.stroke();
    beam(B, x0 - fw * 1.5, y0 + h, w + fw * 3, fw * 1.5, false, [124, 80, 42]);
    SK.sideWins.push([xc / cw, (y0 + h * 0.45) / ch, w / cw]);
  };
  arch(Math.max(pw * 1.6, cw * 0.062)); arch(cw - Math.max(pw * 1.6, cw * 0.062));
  // Floor: planks, lighter towards the front.
  const floorY = Y(150);
  for (let y = floorY, r = 0; y < ch; y += Y(4), r++) {
    const t = (y - floorY) / (ch - floorY), base = [150 + t * 40, 100 + t * 26, 56 + t * 14].map(v => v * (0.92 + (skHash('f' + r) % 16) / 100));
    const g = B.createLinearGradient(0, y, 0, y + Y(4)); g.addColorStop(0, rgb(shade(base, 1.12))); g.addColorStop(0.8, rgb(base)); g.addColorStop(1, rgb(shade(base, 0.55)));
    B.fillStyle = g; B.fillRect(0, y, cw, Y(4)); grain(0, B, 0, y, cw, Y(4), false, base, 3);
  }
  // Vines hanging from the beams.
  const vine = (ctx, vx, vy, len) => {
    ctx.strokeStyle = 'rgba(52,96,34,.9)'; ctx.lineWidth = Math.max(1, u * 0.45); ctx.beginPath(); ctx.moveTo(vx, vy);
    const sw = (R() - 0.5) * u * 3;
    for (let t = 0; t <= 1.001; t += 0.1) ctx.lineTo(vx + Math.sin(t * 3 + vx) * sw, vy + t * len);
    ctx.stroke();
    for (let t = 0.1; t < 1; t += 0.12 + R() * 0.1) { const lx = vx + Math.sin(t * 3 + vx) * sw, ly = vy + t * len, s = R() < 0.5 ? -1 : 1;
      const lg = ctx.createLinearGradient(lx, ly - u, lx + s * u * 2, ly + u); lg.addColorStop(0, '#8cc65a'); lg.addColorStop(1, '#3f7a2c');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(lx + s * u * 0.9, ly, u * 1.1, u * 0.6, s * 0.6, 0, 7); ctx.fill(); }
  };
  for (const [by, mx] of [[Y(15), 16], [Y(balFloor + 6), 10]]) for (let i = 0; i < bwU / 9; i++) vine(B, R() * cw, by, Y(2 + R() * mx));
  // Banners: teal cloth with soft folds, gold trim, a zigzag hem and the drum emblem.
  const banner = (ctx, cx0, y0, w, h) => {
    const x0 = cx0 - w / 2, hem = Y(4), teeth = Math.max(2, Math.round(w / XU(6)));
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 + h);
    for (let i = teeth; i > 0; i--) { ctx.lineTo(x0 + (i - 0.5) * w / teeth, y0 + h + hem); ctx.lineTo(x0 + (i - 1) * w / teeth, y0 + h); }
    ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = u * 3; ctx.shadowOffsetY = u;
    const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, i % 2 ? '#1f8d93' : '#146a70');
    ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(1.5, u * 0.9); ctx.strokeStyle = '#e0b440'; ctx.stroke();
    beam(ctx, x0 - u, y0 - Y(2), w + u * 2, Y(2), false, [80, 50, 26]);
    // the emblem: a drum with crossed sticks
    const ex = cx0, ey = y0 + h * 0.5, er = Math.min(w, h) * 0.3;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) { ctx.strokeStyle = '#f3e7c8'; ctx.lineWidth = er * 0.16; ctx.beginPath(); ctx.moveTo(ex - s * er * 1.0, ey - er * 1.05); ctx.lineTo(ex + s * er * 0.5, ey + er * 0.1); ctx.stroke(); }
    const dg = ctx.createLinearGradient(ex - er, 0, ex + er, 0); dg.addColorStop(0, '#8e1d1f'); dg.addColorStop(0.4, '#d23a36'); dg.addColorStop(1, '#6e1416');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.rect(ex - er * 0.8, ey - er * 0.05, er * 1.6, er * 0.75); ctx.fill();
    ctx.fillStyle = '#efe6cf'; ctx.beginPath(); ctx.ellipse(ex, ey - er * 0.05, er * 0.8, er * 0.28, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e0b440'; ctx.lineWidth = er * 0.1; ctx.beginPath(); ctx.ellipse(ex, ey + er * 0.7, er * 0.8, er * 0.28, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  };
  banner(B, X(0.2), Y(16), XU(18), Y(26));
  banner(B, X(0.8), Y(16), XU(18), Y(26));
  banner(F, X(0.39), Y(balFloor + 7), XU(15), Y(20));
  banner(F, X(0.61), Y(balFloor + 7), XU(15), Y(20));
  // Lanterns: a chain, an iron cage and glowing glass.
  SK.lanterns = [];
  const lantern = (ctx, cx0, y0, chain) => {
    const w = XU(5), h = Y(6);
    ctx.strokeStyle = '#3c3c42'; ctx.lineWidth = Math.max(1, u * 0.5); ctx.beginPath(); ctx.moveTo(cx0, y0 - chain); ctx.lineTo(cx0, y0); ctx.stroke();
    const glow = ctx.createRadialGradient(cx0, y0 + h / 2, 0, cx0, y0 + h / 2, w * 0.7);
    glow.addColorStop(0, '#fffbe0'); glow.addColorStop(0.5, '#ffd067'); glow.addColorStop(1, '#e08a2a');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.roundRect(cx0 - w / 2, y0, w, h, u); ctx.fill();
    ctx.strokeStyle = '#2a2220'; ctx.lineWidth = Math.max(1, u * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx0, y0); ctx.lineTo(cx0, y0 + h); ctx.stroke();
    ctx.fillStyle = '#2a2220'; ctx.fillRect(cx0 - w * 0.6, y0 - u * 0.6, w * 1.2, u * 1.2); ctx.fillRect(cx0 - w * 0.6, y0 + h - u * 0.6, w * 1.2, u * 1.2);
    SK.lanterns.push([cx0 / cw, (y0 + h / 2) / ch]);
  };
  lantern(B, X(0.4) + XU(2.5), Y(24), Y(9)); lantern(B, X(0.6) - XU(2.5), Y(24), Y(9));
  lantern(F, X(0.12) + XU(7.5), Y(80), Y(12)); lantern(F, X(0.88) - XU(7.5), Y(80), Y(12));
  lantern(B, X(0.3) + XU(7.5), Y(104), Y(8)); lantern(B, X(0.7) - XU(7.5), Y(104), Y(8));
  // Light: a bright day. A gentle shade toward the top and corners, sunlight spreading from the side windows, and the
  // lanterns still warm the wood near them.
  for (const ctx of [B, F]) {
    ctx.save(); ctx.globalCompositeOperation = 'source-atop';
    const v = ctx.createRadialGradient(cw / 2, ch * 0.6, ch * 0.3, cw / 2, ch * 0.6, Math.max(cw, ch) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,18,6,.3)'); ctx.fillStyle = v; ctx.fillRect(0, 0, cw, ch);
    const tg = ctx.createLinearGradient(0, 0, 0, ch * 0.3); tg.addColorStop(0, 'rgba(40,18,6,.28)'); tg.addColorStop(1, 'rgba(40,18,6,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, cw, ch * 0.3);
    ctx.globalCompositeOperation = 'lighter';
    for (const [wu, wv, ww] of (SK.sideWins || [])) { const lx = wu * cw, ly = wv * ch, r = ch * 0.55;
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r); g.addColorStop(0, 'rgba(255,236,190,.34)'); g.addColorStop(0.4, 'rgba(255,226,170,.14)'); g.addColorStop(1, 'rgba(255,226,170,0)'); ctx.fillStyle = g; ctx.fillRect(lx - r, ly - r, r * 2, r * 2); }
    for (const [lu, lv] of SK.lanterns) { const lx = lu * cw, ly = lv * ch, r = Y(26);
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r); g.addColorStop(0, 'rgba(150,90,30,.36)'); g.addColorStop(1, 'rgba(150,90,30,0)'); ctx.fillStyle = g; ctx.fillRect(lx - r, ly - r, r * 2, r * 2); }
    ctx.restore();
  }
  return { back, front, balTop, balFloor, floorY: 150, hd: true };
}

// ===================== M17: smooth logo, emblem, 3D stars, effects and the hazy back crowd =====================
// These take the place of the pixel versions in 8-skin.js (a later function of the same name wins in the built file).
const HD_LOGO = {"DRUM": {"d": "M0.384 -0.7Q0.495 -0.7 0.5625 -0.668Q0.63 -0.636 0.6545 -0.557Q0.679 -0.478 0.659 -0.338Q0.644 -0.233 0.6195 -0.1645Q0.595 -0.096 0.5555 -0.0585Q0.516 -0.021 0.456 -0.0055Q0.396 0.01 0.31 0.01Q0.228 0.01 0.1565 0.007Q0.085 0.004 0.019 0L0.109 -0.135Q0.144 -0.132 0.1995 -0.1305Q0.255 -0.129 0.308 -0.129Q0.341 -0.129 0.366 -0.1375Q0.391 -0.146 0.409 -0.17Q0.427 -0.194 0.44 -0.238Q0.453 -0.282 0.462 -0.352Q0.471 -0.416 0.472 -0.457Q0.473 -0.498 0.464 -0.521Q0.455 -0.544 0.434 -0.5525Q0.413 -0.561 0.378 -0.561Q0.344 -0.561 0.3105 -0.561Q0.277 -0.561 0.246 -0.561Q0.215 -0.561 0.188 -0.561L0.116 -0.69Q0.154 -0.693 0.198 -0.6955Q0.242 -0.698 0.2895 -0.699Q0.337 -0.7 0.384 -0.7ZM0.303 -0.69 0.206 0H0.019L0.116 -0.69ZM1.076 -0.7Q1.166 -0.7 1.2265 -0.6805Q1.287 -0.661 1.3135 -0.614Q1.34 -0.567 1.329 -0.485Q1.323 -0.443 1.307 -0.409Q1.291 -0.375 1.2595 -0.353Q1.228 -0.331 1.173 -0.325L1.172 -0.319Q1.19 -0.316 1.2085 -0.305Q1.227 -0.294 1.241 -0.2715Q1.255 -0.249 1.259 -0.21L1.289 0H1.096L1.072 -0.211Q1.07 -0.242 1.0595 -0.251Q1.049 -0.26 1.024 -0.26Q0.95 -0.261 0.903 -0.261Q0.856 -0.261 0.824 -0.262Q0.792 -0.263 0.763 -0.265L0.778 -0.396H1.04Q1.075 -0.396 1.095 -0.4035Q1.115 -0.411 1.1255 -0.431Q1.136 -0.451 1.142 -0.487Q1.146 -0.517 1.1415 -0.534Q1.137 -0.551 1.1205 -0.5575Q1.104 -0.564 1.074 -0.564Q0.971 -0.564 0.9025 -0.5625Q0.834 -0.561 0.81 -0.559L0.807 -0.69Q0.85 -0.695 0.8885 -0.697Q0.927 -0.699 0.971 -0.6995Q1.015 -0.7 1.076 -0.7ZM0.99 -0.69 0.893 0H0.71L0.807 -0.69ZM2.042 -0.69 1.983 -0.277Q1.968 -0.169 1.933 -0.1055Q1.898 -0.042 1.8335 -0.014Q1.769 0.014 1.665 0.014Q1.563 0.014 1.4995 -0.0155Q1.436 -0.045 1.411 -0.1105Q1.386 -0.176 1.4 -0.284L1.458 -0.69H1.646L1.587 -0.277Q1.579 -0.22 1.5825 -0.1875Q1.586 -0.155 1.6065 -0.142Q1.627 -0.129 1.668 -0.129Q1.711 -0.129 1.736 -0.143Q1.761 -0.157 1.774 -0.191Q1.787 -0.225 1.797 -0.284L1.854 -0.69ZM2.882 -0.69Q2.915 -0.69 2.9315 -0.6715Q2.948 -0.653 2.945 -0.62L2.882 0H2.712L2.768 -0.548H2.753L2.612 -0.157Q2.603 -0.128 2.5845 -0.1155Q2.566 -0.103 2.535 -0.103H2.432Q2.402 -0.103 2.3845 -0.119Q2.367 -0.135 2.364 -0.164L2.33 -0.548H2.313L2.218 0H2.047L2.16 -0.627Q2.166 -0.66 2.182 -0.675Q2.198 -0.69 2.23 -0.69H2.394Q2.424 -0.69 2.4415 -0.674Q2.459 -0.658 2.46 -0.628L2.486 -0.321Q2.489 -0.296 2.4885 -0.271Q2.488 -0.246 2.487 -0.22H2.499Q2.506 -0.248 2.513 -0.2715Q2.52 -0.295 2.527 -0.319L2.635 -0.635Q2.643 -0.664 2.662 -0.677Q2.681 -0.69 2.711 -0.69Z", "w": 2.971}, "HERO": {"d": "M0.304 -0.69 0.207 0H0.019L0.116 -0.69ZM0.479 -0.435 0.46 -0.298H0.242L0.26 -0.435ZM0.692 -0.69 0.595 0H0.407L0.504 -0.69ZM0.956 -0.693Q1.015 -0.693 1.075 -0.6925Q1.135 -0.692 1.191 -0.6895Q1.247 -0.687 1.293 -0.681L1.272 -0.548H1.024Q0.997 -0.548 0.9845 -0.538Q0.972 -0.528 0.968 -0.502L0.924 -0.187Q0.921 -0.165 0.931 -0.1535Q0.941 -0.142 0.966 -0.142H1.212L1.209 -0.007Q1.162 -0.001 1.1065 0.0005Q1.051 0.002 0.9935 0.0025Q0.936 0.003 0.884 0.003Q0.801 0.003 0.7625 -0.046Q0.724 -0.095 0.734 -0.173L0.786 -0.548Q0.796 -0.615 0.8395 -0.654Q0.883 -0.693 0.956 -0.693ZM0.787 -0.419H1.216L1.2 -0.292H0.767ZM1.661 -0.7Q1.751 -0.7 1.8115 -0.6805Q1.872 -0.661 1.8985 -0.614Q1.925 -0.567 1.914 -0.485Q1.908 -0.443 1.892 -0.409Q1.876 -0.375 1.8445 -0.353Q1.813 -0.331 1.758 -0.325L1.757 -0.319Q1.775 -0.316 1.7935 -0.305Q1.812 -0.294 1.826 -0.2715Q1.84 -0.249 1.844 -0.21L1.874 0H1.681L1.657 -0.211Q1.655 -0.242 1.6445 -0.251Q1.634 -0.26 1.609 -0.26Q1.535 -0.261 1.488 -0.261Q1.441 -0.261 1.409 -0.262Q1.377 -0.263 1.348 -0.265L1.363 -0.396H1.625Q1.66 -0.396 1.68 -0.4035Q1.7 -0.411 1.7105 -0.431Q1.721 -0.451 1.727 -0.487Q1.731 -0.517 1.7265 -0.534Q1.722 -0.551 1.7055 -0.5575Q1.689 -0.564 1.659 -0.564Q1.556 -0.564 1.4875 -0.5625Q1.419 -0.561 1.395 -0.559L1.392 -0.69Q1.435 -0.695 1.4735 -0.697Q1.512 -0.699 1.556 -0.6995Q1.6 -0.7 1.661 -0.7ZM1.575 -0.69 1.478 0H1.295L1.392 -0.69ZM2.322 -0.704Q2.431 -0.704 2.498 -0.671Q2.565 -0.638 2.589 -0.559Q2.613 -0.48 2.594 -0.338Q2.58 -0.233 2.554 -0.1645Q2.528 -0.096 2.4875 -0.057Q2.447 -0.018 2.388 -0.002Q2.329 0.014 2.249 0.014Q2.136 0.014 2.07 -0.019Q2.004 -0.052 1.9825 -0.1315Q1.961 -0.211 1.98 -0.352Q1.995 -0.455 2.0205 -0.5235Q2.046 -0.592 2.086 -0.6315Q2.126 -0.671 2.184 -0.6875Q2.242 -0.704 2.322 -0.704ZM2.319 -0.561Q2.275 -0.561 2.2485 -0.543Q2.222 -0.525 2.2065 -0.477Q2.191 -0.429 2.177 -0.338Q2.164 -0.253 2.1665 -0.208Q2.169 -0.163 2.19 -0.146Q2.211 -0.129 2.254 -0.129Q2.299 -0.129 2.325 -0.147Q2.351 -0.165 2.367 -0.2135Q2.383 -0.262 2.397 -0.352Q2.41 -0.437 2.4075 -0.482Q2.405 -0.527 2.3835 -0.544Q2.362 -0.561 2.319 -0.561Z", "w": 2.625}};
function hdFontReady() {
  try { if (document.fonts.check('800 italic 20px "Exo 2"')) return true; document.fonts.load('800 italic 20px "Exo 2"').then(() => { SK.logoCanvas = null; }); } catch (e) { return true; }
  return false;
}
// The drum emblem: a red snare with a white head, gold hoops and lugs, and two crossed sticks.
function hdEmblem(ctx, cx, cy, r) {
  ctx.save();
  // sticks behind
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(cx, cy - r * 0.15); ctx.rotate(s * 0.62);
    const g = ctx.createLinearGradient(-r * 0.06, 0, r * 0.06, 0); g.addColorStop(0, '#8a5a24'); g.addColorStop(0.45, '#f2d39a'); g.addColorStop(1, '#7a4a1a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-r * 0.055, -r * 1.05, r * 0.11, r * 1.5, r * 0.05); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -r * 1.05, r * 0.08, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const w = r * 0.95, top = cy - r * 0.18, h = r * 0.62, e = r * 0.28;
  // shell
  const sh = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
  sh.addColorStop(0, '#5a0c10'); sh.addColorStop(0.3, '#e0343a'); sh.addColorStop(0.42, '#ff8a80'); sh.addColorStop(0.55, '#c4262c'); sh.addColorStop(1, '#4a080c');
  ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(cx - w, top); ctx.lineTo(cx - w, top + h); ctx.ellipse(cx, top + h, w, e, 0, Math.PI, 0, true); ctx.lineTo(cx + w, top); ctx.closePath(); ctx.fill();
  // lugs
  for (let i = -2; i <= 2; i++) { const lx = cx + i * w * 0.42, k = 1 - Math.abs(i) * 0.12;
    const lg = ctx.createLinearGradient(lx - r * 0.06, 0, lx + r * 0.06, 0); lg.addColorStop(0, '#8a6410'); lg.addColorStop(0.5, '#fff0b0'); lg.addColorStop(1, '#8a6410');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.roundRect(lx - r * 0.05 * k, top + h * 0.18, r * 0.1 * k, h * 0.64, r * 0.04); ctx.fill(); }
  // hoops
  const hoop = (y) => { const hg = ctx.createLinearGradient(0, y - r * 0.08, 0, y + r * 0.08); hg.addColorStop(0, '#fff2b8'); hg.addColorStop(0.5, '#e2a72c'); hg.addColorStop(1, '#7a5208');
    ctx.strokeStyle = hg; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.ellipse(cx, y, w, e, 0, 0, Math.PI * 2); ctx.stroke(); };
  hoop(top + h);
  // head
  const hd = ctx.createRadialGradient(cx - w * 0.3, top - e * 0.4, r * 0.05, cx, top, w);
  hd.addColorStop(0, '#ffffff'); hd.addColorStop(0.6, '#efe6d2'); hd.addColorStop(1, '#bfb39a');
  ctx.fillStyle = hd; ctx.beginPath(); ctx.ellipse(cx, top, w, e, 0, 0, Math.PI * 2); ctx.fill();
  hoop(top);
  ctx.restore();
}
function skEmblemCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  hdEmblem(c.getContext('2d'), 48, 52, 40);
  return c;
}
// The logo plaque shown at the top left while playing: DRUM HERO in heavy italic type on a lit wooden board with a gold rim.
function skLogo() {
  if (SK.logoCanvas) return SK.logoCanvas;
  const ok = true, W2 = 620, H2 = 400, c = document.createElement('canvas'); c.width = W2; c.height = H2;
  const x = c.getContext('2d'), m = 18, r = 46;
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 22; x.shadowOffsetY = 8;
  const rim = x.createLinearGradient(0, m, 0, H2 - m); rim.addColorStop(0, '#fff0b0'); rim.addColorStop(0.35, '#e2a72c'); rim.addColorStop(1, '#6b4708');
  x.fillStyle = rim; x.beginPath(); x.roundRect(m, m, W2 - 2 * m, H2 - 2 * m - 10, r); x.fill();
  x.shadowColor = 'transparent';
  const b = 12, wood = x.createLinearGradient(0, m + b, 0, H2 - m - b);
  wood.addColorStop(0, '#9a6434'); wood.addColorStop(0.18, '#7a4a24'); wood.addColorStop(1, '#3a2010');
  x.fillStyle = wood; x.beginPath(); x.roundRect(m + b, m + b, W2 - 2 * (m + b), H2 - 2 * (m + b) - 10, r - b); x.fill();
  x.save(); x.clip();
  for (let i = 0; i < 60; i++) { const y = m + b + (i * 37 % 330), a = 0.03 + (i * 13 % 7) / 140; x.strokeStyle = i % 2 ? `rgba(255,220,170,${a})` : `rgba(0,0,0,${a * 1.6})`; x.lineWidth = 1 + (i % 3);
    x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W2 * 0.3, y + 6, W2 * 0.6, y - 6, W2, y + 3); x.stroke(); }
  const gl = x.createLinearGradient(0, m + b, 0, m + b + 60); gl.addColorStop(0, 'rgba(255,230,180,.35)'); gl.addColorStop(1, 'rgba(255,230,180,0)'); x.fillStyle = gl; x.fillRect(0, 0, W2, H2);
  x.restore();
  // The words are outlines taken from the Exo 2 font by tools/logo_paths.py (HD_LOGO), drawn as shapes, not as text.
  const word = (t, y, size, g0, g1, g2) => {
    const L = HD_LOGO[t], p = new Path2D(L.d);
    x.save(); x.translate(W2 / 2 + 6 - L.w * size / 2, y); x.scale(size, size);
    x.lineJoin = 'round'; x.strokeStyle = '#1a0d05'; x.lineWidth = 0.16; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 10; x.shadowOffsetY = 5;
    x.stroke(p); x.shadowColor = 'transparent';
    const g = x.createLinearGradient(0, -0.75, 0, 0); g.addColorStop(0, g0); g.addColorStop(0.5, g1); g.addColorStop(1, g2);
    x.fillStyle = g; x.fill(p); x.restore();
  };
  word('DRUM', 186, 150, '#ffffff', '#ffe9c4', '#d7b27a');
  word('HERO', 334, 150, '#fff3b0', '#ffb43c', '#d0560e');
  // Laurel sprays at the two lower corners.
  for (const sd of [-1, 1]) {
    x.save(); x.translate(W2 / 2 + sd * (W2 / 2 - 62), H2 - 78); x.scale(sd, 1);
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 8; x.shadowOffsetY = 3;
    for (let i = 0; i < 7; i++) {
      const t = i / 6, ang = -0.35 - t * 1.25, px = -Math.cos(t * 1.5) * 34 + 20, py = 44 - t * 150;
      for (const k of [-1, 1]) {
        x.save(); x.translate(px, py); x.rotate(ang + k * 0.75 + (k > 0 ? 0.25 : 0));
        const lg = x.createLinearGradient(0, -12, 0, 12); lg.addColorStop(0, '#b6ec62'); lg.addColorStop(0.5, '#5fb234'); lg.addColorStop(1, '#2c6e1e');
        x.fillStyle = lg; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(22, -15, 46 - i * 2, 0); x.quadraticCurveTo(22, 13, 0, 0); x.fill();
        x.shadowColor = 'transparent'; x.strokeStyle = 'rgba(20,60,10,.6)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(3, 0); x.lineTo(38 - i * 2, 0); x.stroke();
        x.restore();
      }
    }
    x.restore();
  }
  if (ok) SK.logoCanvas = c;
  return c;
}
// Results: the stars as 3D gold stars on a canvas over #resStars (whose ★ text stays, made see-through, for screen readers and tests).
// Earned stars are lit gold, the rest dark metal; they land one by one with a short shine.
const HDS = { c: null, n: -1, total: 5, at: 0, key: '' };
function hdStar(x, cx, cy, R, lit, shine, pop) {
  const pts = [], L = [-0.45, -0.6, 0.66], ln = Math.hypot(...L), Rr = R * pop, ri = Rr * 0.45, hz = Rr * 0.42;
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : Rr; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  x.save(); x.translate(cx, cy);
  x.shadowColor = lit ? 'rgba(255,170,40,.55)' : 'rgba(0,0,0,.6)'; x.shadowBlur = R * (lit ? 0.5 : 0.25); x.shadowOffsetY = R * 0.08;
  x.fillStyle = '#000'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill();
  x.shadowColor = 'transparent';
  for (let i = 0; i < 10; i++) {
    const a = pts[i], b = pts[(i + 1) % 10];
    // facet normal of the triangle (centre raised to hz, a, b)
    const u = [a[0], a[1], -hz], v = [b[0], b[1], -hz];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[2] < 0) n = n.map(q => -q);
    const nl = Math.hypot(...n), d = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl / ln);
    const k = 0.28 + 0.9 * d, sp = Math.pow(d, 18) * 0.9;
    const base = lit ? [255, 196, 52] : [70, 66, 72];
    const col = base.map(q => Math.min(255, Math.round(q * k + 255 * sp)));
    x.fillStyle = `rgb(${col})`; x.beginPath(); x.moveTo(0, 0); x.lineTo(...a); x.lineTo(...b); x.closePath(); x.fill();
    x.strokeStyle = `rgba(${col},.9)`; x.lineWidth = 0.6; x.stroke();
  }
  x.strokeStyle = lit ? '#7a4a06' : '#151318'; x.lineWidth = Math.max(1, R * 0.05); x.lineJoin = 'round';
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.stroke();
  if (lit && shine > 0 && shine < 1) {
    x.save(); x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.clip();
    const sx = -Rr * 1.4 + shine * Rr * 2.8, g = x.createLinearGradient(sx - Rr * 0.3, -Rr, sx + Rr * 0.3, Rr);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,240,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(-Rr, -Rr, Rr * 2, Rr * 2); x.restore();
    const tw = Math.sin(shine * Math.PI);
    x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(255,250,220,${tw * 0.9})`;
    x.beginPath(); const s = R * 0.5 * tw; x.moveTo(Rr * 0.35, -Rr * 0.55 - s); x.lineTo(Rr * 0.35 + s * 0.12, -Rr * 0.55); x.lineTo(Rr * 0.35, -Rr * 0.55 + s); x.lineTo(Rr * 0.35 - s * 0.12, -Rr * 0.55); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(Rr * 0.35 - s, -Rr * 0.55); x.lineTo(Rr * 0.35, -Rr * 0.55 - s * 0.12); x.lineTo(Rr * 0.35 + s, -Rr * 0.55); x.lineTo(Rr * 0.35, -Rr * 0.55 + s * 0.12); x.closePath(); x.fill();
    x.globalCompositeOperation = 'source-over';
  }
  x.restore();
}
function hdStarsFrame(now) {
  const el = typeof $ === 'function' ? $('resStars') : null;
  if (!HDS.c) { HDS.c = document.createElement('canvas'); HDS.c.id = 'resStars3d'; HDS.c.setAttribute('aria-hidden', 'true');
    HDS.c.style.cssText = 'position:fixed;pointer-events:none;z-index:2;display:none'; document.body.appendChild(HDS.c); }
  const c = HDS.c, txt = el ? el.textContent : '', show = screen === 'results' && el && !el.hidden && txt.length > 0;
  if (!show) { if (c.style.display !== 'none') c.style.display = 'none'; HDS.key = ''; return; }
  const n = (txt.match(/★/g) || []).length, total = n + (txt.match(/☆/g) || []).length;
  const key = txt + '|' + (lastResult ? lastResult.score + '|' + lastResult.title : '');
  if (key !== HDS.key) { HDS.key = key; HDS.at = now; }
  const rc = el.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  const R = Math.min(rc.height * 0.62, rc.width / total / 2.1), cw = Math.ceil(rc.width), chh = Math.ceil(rc.height * 1.5);
  if (c.width !== Math.round(cw * d) || c.height !== Math.round(chh * d)) { c.width = Math.round(cw * d); c.height = Math.round(chh * d); c.style.width = cw + 'px'; c.style.height = chh + 'px'; }
  c.style.left = rc.left + 'px'; c.style.top = (rc.top - rc.height * 0.25) + 'px'; c.style.display = 'block';
  // Once the stars have landed the picture is still: draw it again only if the line moves or changes size.
  const fxOn = !prefs.fxLow, still = !fxOn || now - HDS.at > 250 + total * 260 + 900, rk = [rc.left, rc.top, cw, chh, d, n, total, fxOn].join();
  if (still && HDS.drawn === rk) return;
  HDS.drawn = still ? rk : '';
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, cw, chh);
  const fx = !prefs.fxLow, t = now - HDS.at, gap = R * 2.15, x0 = cw / 2 - (total - 1) * gap / 2, cy = chh / 2;
  for (let i = 0; i < total; i++) {
    const lit = i < n, start = 250 + i * 260, p = fx ? (t - start) / 260 : 1;
    if (lit && p < 0) { hdStar(x, x0 + i * gap, cy, R, false, 0, 1); continue; }
    const pop = lit && fx && p < 1 ? 1 + Math.sin(Math.min(1, p) * Math.PI) * 0.22 : 1;
    const shine = lit && fx ? (t - start - 120) / 520 : 0;
    hdStar(x, x0 + i * gap, cy, R, lit, shine, pop);
  }
}
// Tomatoes, splats and confetti, drawn smooth and lit (Effects Reduced still drops them all).
function skinTop(c, G, g, now) {
  glassFx(c, G, g, now);
  if (prefs.fxLow) { SK.tomatoes = []; SK.confetti = []; }
  for (const t of SK.tomatoes) {
    const p = (now - t.at) / t.dur;
    if (p < 0) continue;
    if (p >= 1) { t.done = true; SK.splats.push({ x: t.x1, y: t.y1, s: t.s, at: now, seed: Math.floor(Math.random() * 1e9) }); continue; }
    const x = t.x0 + (t.x1 - t.x0) * p, y = t.y0 + (t.y1 - t.y0) * p - Math.sin(p * Math.PI) * innerHeight * 0.22, s = t.s * (1 + p * 0.6) * 1.6;
    c.save(); c.translate(x, y); c.rotate(p * 9);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(s * 0.15, s * 0.2, s, s * 0.9, 0, 0, Math.PI * 2); c.fill();
    const gr = c.createRadialGradient(-s * 0.35, -s * 0.35, s * 0.1, 0, 0, s * 1.05);
    gr.addColorStop(0, '#ff9a86'); gr.addColorStop(0.35, '#e8322e'); gr.addColorStop(1, '#7a0c10');
    c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, s, s * 0.88, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3f9a2e'; for (let k = 0; k < 5; k++) { c.save(); c.translate(0, -s * 0.8); c.rotate(k * 1.256); c.beginPath(); c.ellipse(0, -s * 0.18, s * 0.1, s * 0.26, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    c.restore();
  }
  SK.tomatoes = SK.tomatoes.filter(t => !t.done);
  SK.splats = SK.splats.filter(sp => now - sp.at < 2600);
  for (const sp of SK.splats) {
    const R = skRng(sp.seed), a = Math.min(1, (2600 - (now - sp.at)) / 900), s = sp.s * 1.6;
    c.globalAlpha = a * 0.92;
    const gr = c.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, s * 2.2); gr.addColorStop(0, '#e8322e'); gr.addColorStop(1, '#8a1014');
    c.fillStyle = gr; c.beginPath(); c.ellipse(sp.x, sp.y, s * 2.1, s * 0.85, 0, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 12; i++) { const ang = R() * 6.28, d = s * (1.6 + R() * 2.2), k = s * (0.18 + R() * 0.4);
      c.beginPath(); c.ellipse(sp.x + Math.cos(ang) * d * 1.4, sp.y + Math.sin(ang) * d * 0.5, k, k * 0.6, ang, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(255,190,170,.6)'; c.beginPath(); c.ellipse(sp.x - s * 0.6, sp.y - s * 0.3, s * 0.5, s * 0.18, -0.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3f9a2e'; c.beginPath(); c.ellipse(sp.x + s * 0.3, sp.y - s * 0.4, s * 0.35, s * 0.15, 0.4, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  }
  SK.confetti = SK.confetti.filter(q => now - q.at < 2600);
  for (const q of SK.confetti) {
    const t = (now - q.at) / 1000, x = q.x + q.vx * t + Math.sin(t * 5 + q.ph) * 14, y = q.y + q.vy * t, sz = Math.max(4, innerHeight / 160), fl = Math.cos(t * 7 + q.ph);
    c.globalAlpha = Math.min(1, (2600 - (now - q.at)) / 600);
    c.save(); c.translate(x, y); c.rotate(t * 3 + q.ph); c.scale(Math.abs(fl) * 0.9 + 0.1, 1);
    c.fillStyle = q.c; c.beginPath(); c.roundRect(-sz * 0.5, -sz * 0.3, sz, sz * 0.6, sz * 0.12); c.fill();
    c.fillStyle = `rgba(255,255,255,${0.15 + 0.5 * Math.max(0, fl)})`; c.fillRect(-sz * 0.5, -sz * 0.3, sz, sz * 0.2);
    c.restore();
  }
  c.globalAlpha = 1;
}
// The back crowd on Play: dark, hazy heads and shoulders behind the balcony people and behind the first floor rows.
const HDB = { key: '', c: null };
function hdBackCrowd(x, w, h, beat, fx) {
  const d = window.devicePixelRatio || 1, key = [w, h, d, SK.art ? SK.art.balFloor : 0].join();
  if (HDB.key !== key) {
    HDB.key = key; const c = HDB.c || (HDB.c = document.createElement('canvas'));
    c.width = Math.round(w * d); c.height = Math.round(h * d);
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const R = skRng(4242), bal = SK.art ? SK.art.balFloor / SK.bh * h : h * 0.31;
    const band = (y0, s, x0, x1, skipMid, col) => {
      for (let xx = x0; xx < x1; xx += s * (4.2 + R() * 2.5)) {
        if (skipMid && Math.abs(xx - w / 2) < w * 0.07) continue;
        const yy = y0 - R() * s * 1.5, hs = s * (0.9 + R() * 0.25), sh = R();
        const tone = 84 + Math.round(R() * 30);   // daylight: people in soft shade, not black shapes
        g.fillStyle = `rgba(${tone + 34},${tone + 4},${tone - 26},.95)`;
        // blocky heads and shoulders, like the voxel people in front
        g.beginPath(); g.roundRect(xx - hs * 1.7, yy + hs * 1.25, hs * 3.4, hs * 2.6, hs * 0.15); g.fill();
        g.beginPath(); g.roundRect(xx - hs * 0.8, yy - hs * 0.8, hs * 1.6, hs * 1.85, hs * 0.12); g.fill();
        if (sh > 0.7) { g.beginPath(); g.roundRect(xx + hs * 1.3, yy - hs * 2.0, hs * 0.55, hs * 3.3, hs * 0.1); g.fill(); }
        g.fillStyle = `rgba(255,170,80,${0.08 + R() * 0.08})`; g.fillRect(xx - hs * 0.8, yy - hs * 0.8, hs * 0.7, hs * 1.85);
      }
    };
    band(bal - h * 0.075, h / 200 * 2.2, w * 0.06, w * 0.95, true);
    let edge = w * 0.28;
    try { if (typeof geom === 'function' && W && H) edge = geom().xAt(0, Math.min(h * 0.52, H)) - h * 0.02; } catch (e) {}
    band(h * 0.5, h / 200 * 3.0, 0, edge, false); band(h * 0.5, h / 200 * 3.0, w - edge, w, false);
    // haze: blur and fade into the barn's shade
    const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; const t2 = tmp.getContext('2d');
    t2.filter = `blur(${Math.round(1.6 * d)}px)`; t2.drawImage(c, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.globalAlpha = 0.6; g.drawImage(tmp, 0, 0); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(70,40,18,.15)'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
  }
  const bob = fx ? Math.abs(Math.sin(beat * Math.PI)) * h * 0.004 : 0;
  x.drawImage(HDB.c, 0, -bob, w, h);
}
// The barn behind the menus, softly out of focus: blurred once into a still picture of its own (a live CSS blur would be
// redone every time the crowd in front of it moves, which costs a slow machine its frames).
function hdBarnBlur(src, d) {
  let c = document.getElementById('barnBlur');
  if (!c) { c = document.createElement('canvas'); c.id = 'barnBlur'; src.parentNode.insertBefore(c, src.nextSibling); }
  c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.filter = `blur(${Math.round(4 * d)}px) saturate(1.1)`;
  x.drawImage(src, 0, 0); x.filter = 'none';
}

// ---------- Benches: a wooden pew in front of each floor row of the crowd ----------
// One picture per row and window size (kept), drawn over that row's legs before the next row is drawn.
function hdBench(x, w, h, y, sc, edge, side) {
  const bh = Math.round(26 * sc * 0.4), bw = Math.max(8, Math.round(edge)), key = [bw, bh].join('x');
  HDS.bench = HDS.bench || {};
  let c = HDS.bench[key];
  if (!c) {
    const ks = Object.keys(HDS.bench); if (ks.length > 8) delete HDS.bench[ks[0]];
    c = HDS.bench[key] = document.createElement('canvas'); c.width = bw; c.height = bh + Math.round(bh * 0.25);
    const b = c.getContext('2d'), R = skRng(bw * 31 + bh), post = Math.max(6, bh * 0.2), rail = bh * 0.2, r = Math.max(2, bh * 0.07);
    const wood = (x0, y0, ww, hh, k) => { const g = b.createLinearGradient(0, y0, 0, y0 + hh);
      g.addColorStop(0, `rgb(${226 * k | 0},${160 * k | 0},${92 * k | 0})`); g.addColorStop(0.2, `rgb(${196 * k | 0},${128 * k | 0},${66 * k | 0})`); g.addColorStop(1, `rgb(${128 * k | 0},${78 * k | 0},${38 * k | 0})`);
      b.fillStyle = g; b.beginPath(); b.roundRect(x0, y0, ww, hh, r); b.fill();
      b.strokeStyle = 'rgba(60,30,10,.28)'; b.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const gy = y0 + hh * (0.2 + R() * 0.7); b.beginPath(); b.moveTo(x0 + r, gy); b.lineTo(x0 + ww - r, gy + (R() - 0.5) * 2); b.stroke(); } };
    // the back: a top rail and two boards, then the seat's front edge in shade
    wood(0, rail * 0.5, bw - post * 0.6, bh * 0.36, 0.9); wood(0, rail * 0.5 + bh * 0.4, bw - post * 0.6, bh * 0.36, 0.82);
    wood(0, 0, bw - post * 0.3, rail, 1.08);
    wood(0, bh * 0.86, bw - post * 0.6, bh * 0.3, 0.6);
    // the end post by the aisle, with a rounded cap
    wood(bw - post, 0, post, c.height, 1.0);
    b.fillStyle = 'rgba(255,236,190,.35)'; b.beginPath(); b.roundRect(bw - post + 1, 1, post - 2, Math.max(2, rail * 0.35), r); b.fill();
  }
  const top = y - bh * 0.92;
  x.save(); x.imageSmoothingEnabled = true;
  if (side) { x.translate(w, 0); x.scale(-1, 1); }
  x.fillStyle = 'rgba(30,14,4,.28)'; x.fillRect(0, top + c.height - 2, bw, Math.max(3, bh * 0.12));   // its shadow on the floor
  x.drawImage(c, 0, top);
  x.restore();
}

// --- Liquid glass (25 November) ---
// A note struck on time bursts like liquid glass: a crown of glassy blades leaps up from its home plate, beads fly up
// and fall back, and a ring runs out over the plate. A missed note melts: it sags into a puddle that runs down its lane
// and off the near edge. Drawn over the highway in both views; nothing here touches timing or scoring.
const GLS = { list: [], beads: {} };
function glsBead(col) {
  let c = GLS.beads[col]; if (c) return c;
  c = GLS.beads[col] = document.createElement('canvas'); c.width = c.height = 48;
  const b = c.getContext('2d'), g = b.createRadialGradient(20, 18, 2, 24, 24, 23);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, shade(col, 0.45)); g.addColorStop(0.82, shade(col, -0.25)); g.addColorStop(0.95, '#ffffffcc'); g.addColorStop(1, '#ffffff00');
  b.fillStyle = g; b.beginPath(); b.arc(24, 24, 23, 0, 7); b.fill();
  b.fillStyle = 'rgba(255,255,255,.9)'; b.beginPath(); b.ellipse(17, 15, 6, 3.5, -0.6, 0, 7); b.fill();
  b.fillStyle = 'rgba(255,255,255,.35)'; b.beginPath(); b.ellipse(30, 32, 7, 3, -0.6, 0, 7); b.fill();
  return c;
}
function glsGlow(col) {
  const key = 'glow' + col; let c = GLS.beads[key]; if (c) return c;
  c = GLS.beads[key] = document.createElement('canvas'); c.width = c.height = 96;
  const b = c.getContext('2d'), g = b.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  b.fillStyle = g; b.fillRect(0, 0, 96, 96); return c;
}
// The crown at full height for a lane of width lw: nine curved blades, lane colour at the foot and white at the tip.
function glsCrown(col, v, lw) {
  const k = Math.min(2, Math.max(0.5, (window.devicePixelRatio || 1))), key = ['crown', col, v, Math.round(lw)].join('|'); let c = GLS.beads[key]; if (c) return c;
  const ks = Object.keys(GLS.beads); if (ks.length > 160) delete GLS.beads[ks.find(q => q.startsWith('crown'))];
  c = GLS.beads[key] = document.createElement('canvas'); c.k = k; c.width = Math.ceil(lw * 3 * k); c.height = Math.ceil(lw * 1.95 * k);
  const b = c.getContext('2d'), R = skRng(v * 977 + 5), x0 = lw * 1.5, y0 = lw * 1.91, nb = 9; b.scale(k, k);
  for (let i = 0; i < nb; i++) {
    const a = (i / (nb - 1) - 0.5) * 2.3 + (R() - 0.5) * 0.25, len = lw * (0.7 + R() * 0.9), wd = lw * (0.09 + R() * 0.07);
    const bx = x0 + Math.sin(a) * lw * 0.2, by = y0 - Math.abs(Math.cos(a)) * lw * 0.03, tx = bx + Math.sin(a) * len * 0.75, ty = by - Math.cos(a) * len * (0.6 + 0.4 * Math.abs(Math.cos(a))) - len * 0.25;
    const nx = Math.cos(a) * wd, ny = Math.sin(a) * wd, bend = (R() - 0.5) * len * 0.3;
    const gr = b.createLinearGradient(bx, by, tx, ty); gr.addColorStop(0, shade(col, 0.25)); gr.addColorStop(0.5, shade(col, 0.6)); gr.addColorStop(1, '#ffffff');
    b.fillStyle = gr; b.beginPath(); b.moveTo(bx - nx, by - ny); b.quadraticCurveTo((bx + tx) / 2 - nx * 0.6 + bend, (by + ty) / 2, tx, ty); b.quadraticCurveTo((bx + tx) / 2 + nx * 0.6 + bend, (by + ty) / 2, bx + nx, by + ny); b.closePath(); b.fill();
    b.strokeStyle = 'rgba(255,255,255,.9)'; b.lineWidth = Math.max(1, lw * 0.012); b.stroke();
  }
  return c;
}
function glassFx(c, G, g, now) {
  if (!g || !g.fx) { GLS.list = []; return; }
  if (GLS.g !== g) { GLS.g = g; GLS.list = []; }
  for (const f of g.fx) {
    if (f.gls || f.noNote) continue; f.gls = 1;
    if (f.dyn === 'loud' || f.dyn === 'soft') continue;
    const pad = f.pad === 'hhpedal' ? 'hihat' : f.pad;
    if (f.grade === 'miss') { if (f.n && f.n.judged === 'miss') GLS.list.push({ kind: 'melt', pad, at: now, dur: 950, seed: (f.n.t * 31 + 7) | 0 }); }
    else GLS.list.push({ kind: 'burst', pad, at: now, dur: 560, seed: (f.at * 13) | 0, col: f.grade === 'ok' ? FX_COL.ok : cssColor(pad), k: f.grade === 'ok' ? 0.8 : f.grade === 'perfect' ? 1.35 : 1.15 });
  }
  GLS.list = GLS.list.filter(e => now - e.at < e.dur);
  if (GLS.list.length > 10) GLS.list.splice(0, GLS.list.length - 10);   // a fast roll: the newest ten
  if (!GLS.list.length) return;
  const lw = G.lwHit, u = G.unit, hitY = G.hitY, N = LANES.length, low = !!prefs.fxLow;
  c.save();
  for (const e of GLS.list) {
    const p = (now - e.at) / e.dur, t = (now - e.at) / 1000, R = skRng(e.seed + 11), kick = e.pad === 'kick';
    if (e.kind === 'burst') {
      const x0 = kick ? W / 2 : laneX(G, e.pad, hitY), span = kick ? (G.xAt(N, hitY) - G.xAt(0, hitY)) : 0, k = e.k * (kick ? 0.6 : 1);
      // the ring running out over the plate
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - p) * 0.9; c.strokeStyle = shade(e.col, 0.45); c.lineWidth = Math.max(1.5, u * 0.3 * (1 - p));
      if (!kick) { c.beginPath(); c.ellipse(x0, hitY, lw * (0.3 + p * 0.55) * k, lw * (0.13 + p * 0.22) * k, 0, 0, 7); c.stroke(); }
      // the crown: glassy blades that leap up and fall back (one picture per colour and size, stretched as it rises)
      if (!low && !kick) {
        const rise = Math.sin(Math.min(1, p * 1.9) * Math.PI) ** 0.6, cr = glsCrown(e.col, e.seed % 3, lw), cw = cr.width / cr.k * k, ch = cr.height / cr.k * k * rise;
        if (ch > 2) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.92 * (1 - p * p); c.drawImage(cr, x0 - cw / 2, hitY + lw * 0.04 - ch, cw, ch); }
      }
      // beads of glass: thrown up and out, pulled back down, stretched along their flight
      const nd = low ? 5 : kick ? 16 : 12, img = glsBead(e.col), grav = lw * 7.5;
      c.globalCompositeOperation = 'source-over';
      const T = c.getTransform();
      for (let i = 0; i < nd; i++) {
        const sx = kick ? (R() - 0.5) * span * 0.96 : (R() - 0.5) * lw * 0.3, vx = (R() - 0.5) * lw * (kick ? 1.2 : 3.4) * k, vy = -lw * (1.6 + R() * 2.6) * k, r = lw * (0.04 + R() * R() * 0.13) * (kick ? 0.8 : 1) * (1 - p * 0.45), life = 0.65 + R() * 0.35;
        if (p > life) continue;
        const x = x0 + sx + vx * t, y = hitY + vy * t + grav * t * t / 2, cvy = vy + grav * t, sp = Math.hypot(vx, cvy) / lw, st = 1 + Math.min(1.4, sp * 0.3);
        c.globalAlpha = Math.min(1, (life - p) * 5) * 0.95;
        const an = Math.atan2(cvy, vx) + Math.PI / 2, co = Math.cos(an), si = Math.sin(an); c.setTransform(T.a * co + T.c * si, T.b * co + T.d * si, -T.a * si + T.c * co, -T.b * si + T.d * co, T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f); c.drawImage(img, -r, -r * st, r * 2, r * 2 * st);
      }
      c.setTransform(T);
    } else {
      // melt: the puddle slides on with the lane and spreads; drips run ahead of it and off the near edge
      const run = Math.max(0, (p - 0.3) / 0.7), y = hitY + u * 1.6 + (H - hitY + u * 2) * run * run, s = G.sOf(y), col = FX_COL.miss;
      const x = kick ? W / 2 : laneX(G, e.pad, y), wd = (kick ? (G.xAt(N, y) - G.xAt(0, y)) * 0.5 : lw * s * 0.4) * (1 + Math.min(1, p * 2.2) * (kick ? 0 : 0.5)), ht = u * s * (kick ? 0.45 : 1.1) * (0.5 + Math.min(1, p * 2) * 0.5);
      const fade = p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4);
      c.globalCompositeOperation = 'source-over';
      const nd = low ? 2 : kick ? 7 : 4;
      for (let i = 0; i < nd; i++) {
        const fx = ((i + 0.5) / nd - 0.5) * 1.7 + (R() - 0.5) * 0.2, dx = x + fx * wd, sp = 0.6 + R() * 0.8, len = Math.min(H + 20 - y, (H - hitY + u * 4) * Math.min(1, p * 1.5 * sp)), dw = Math.max(1.5, lw * s * (0.04 + R() * 0.045));
        if (len < 2) continue;
        const ex = dx + (dx - W / 2) * (len / Math.max(1, y - G.vY)), ey = y + len;   // along the lane's own line, towards the player
        const gr = c.createLinearGradient(0, y, 0, ey); gr.addColorStop(0, shade(col, -0.2)); gr.addColorStop(1, shade(col, 0.25));
        c.globalAlpha = 0.85 * fade; c.strokeStyle = gr; c.lineWidth = dw * 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx, y); c.lineTo(ex, ey); c.stroke();
        c.fillStyle = shade(col, 0.2); c.beginPath(); c.ellipse(ex, ey, dw * 1.7, dw * 2.3, 0, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(ex - dw * 0.5, ey - dw * 0.6, dw * 0.5, dw * 0.8, 0, 0, 7); c.fill();
      }
      const pg = c.createRadialGradient(x - wd * 0.25, y - ht * 0.3, 1, x, y, wd * 1.05); pg.addColorStop(0, shade(col, 0.55)); pg.addColorStop(0.5, col); pg.addColorStop(1, shade(col, -0.4));
      c.globalAlpha = 0.9 * fade * Math.min(1, p * 6); c.fillStyle = pg; c.beginPath(); c.ellipse(x, y, wd, ht, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x - wd * 0.35, y - ht * 0.35, wd * 0.3, ht * 0.22, -0.2, 0, 7); c.fill();
    }
  }
  c.restore();
}
