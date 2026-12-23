// My own run of the 31 Stage 2 tests (M4 full-screen stage, M5 hit feedback, M6 count-in, pause and loop, M7 results).
// This is the builder's check. It does not replace the independent review.
//   node rig/check-stage2.js [app.html] [width] [height] [only]
//   only: a comma list of phases to run (m4, m5, m6, m7). Default: all.
const robot = require('./robot-arcade');
const path = require('path');
const fs = require('fs');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
const W = +process.argv[3] || 1280, H = +process.argv[4] || 720;
const only = process.argv[5] ? process.argv[5].split(',') : null;
const V2 = path.join(__dirname, '..', 'baseline', 'v2', 'index.html');

const rows = [];
let fails = 0;
function check(id, name, ok, detail) {
  if (!ok) fails++;
  const line = `${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${detail !== undefined ? '  [' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) + ']' : ''}`;
  rows.push(line); console.log(line);
}
const sleep = (page, ms) => page.waitForTimeout(ms);

async function fresh(opts = {}) {
  const r = await robot.open(app, { viewport: { width: opts.w || W, height: opts.h || H }, connect: opts.connect !== false });
  const { page } = r;
  r.pad = (name, vel, gap) => robot.pad(page, name, vel, gap);
  r.look = () => robot.look(page);
  r.key = async (k, n = 1) => { for (let i = 0; i < n; i++) await page.keyboard.press(k); };
  // In-page helpers: an auto player that hits every due note exactly on its time stamp (it follows pauses, rewinds and
  // tempo changes because it reads the run as it is now), and a recorder for clicks.
  await page.evaluate(() => {
    window.RT = {
      clicks: [], auto: null,
      play(pred, off = 0, vel) {
        clearInterval(this.auto);
        this.auto = setInterval(() => {
          const g = game; if (!g || g.paused) return;
          const now = performance.now(), songT = now - g.start;
          for (let i = g.missPtr; i < g.notes.length; i++) {
            const n = g.notes[i];
            if (n.t + off > songT + 6) break;
            if (n.judged || n._skip === g) continue;
            const o = typeof off === 'function' ? off(n, i) : off;
            if (pred && !pred(n, i, g)) { n._skip = g; continue; }
            const note = window.RT.plain ? mapping[n.pad][0] : n.art === 'xstick' ? mapping.xstick[0] : n.art === 'open' ? mapping.hhopen[0] : n.art === 'bell' ? mapping.bell[0] : mapping[n.pad][0];
            window.__robot.send(0x99, note, vel ? vel(n, i) : n.v, g.start + n.t + g.lat + o);
          }
        }, 3);
      },
      stop() { clearInterval(this.auto); },
      words: () => document.getElementById('play').innerText.split(/\s+/).filter(Boolean),
      // Words other than the lane plaques and the judgement word (amended 2026-11-24 for the barn skin).
      words2: () => { const p = document.getElementById('play').cloneNode(true); for (const x of p.querySelectorAll('#laneNames, #kickTag, #judge')) x.remove(); p.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(p); p.hidden = false; const t = p.innerText; p.remove(); return t.split(/\s+/).filter(Boolean); },
    };
    const c0 = clickAt;
    clickAt = function (t, accent, dest) { window.RT.clicks.push({ t: (t - actx.currentTime) * 1000 + performance.now(), accent: !!accent, pre: game ? (t - actx.currentTime) * 1000 + performance.now() - game.start < game.countTo - 1 : false }); return c0(t, accent, dest); };
  });
  r.start = async (chart, o = {}) => {
    await page.evaluate(([chart, o]) => {
      if (game) stopGame(false);
      padLockUntil = 0;
      Object.assign(prefs, { backing: 'off', dyn: 28 }, o.prefs || {}); savePrefs();
      openReady(chart, { back: 'home' });
      rd.mode = o.mode || 'practice'; rd.section = o.section == null ? 'all' : o.section; rd.loop = o.loop || 1; rd.bpm = o.bpm || clampBpm(cur, cur.bpm);
      screenApi.ready.render(); RT.clicks = [];
    }, [chart, o]);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !!game, null, { timeout: 3000 });
  };
  r.toEnd = () => page.waitForFunction(() => !game && !document.getElementById('results').hidden, null, { timeout: 300000, polling: 100 });
  r.jumpToEnd = async () => { await page.evaluate(() => { game.start = performance.now() - game.end - 1300; }); await r.toEnd(); };
  return r;
}

async function m4() {
  const r = await fresh(), { page } = r;
  await r.start('g-verse');
  await sleep(page, 400);
  // 4.1
  const cover = await page.evaluate(() => {
    const G = geom(), kids = [...document.getElementById('play').children].filter(x => x.getClientRects().length);
    const img = cx.getImageData(0, 0, cv.width, cv.height).data; let lit = 0, n = 0;
    for (let y = 2; y < cv.height; y += 6) for (let x = 2; x < cv.width; x += 6) { const i = (y * cv.width + x) * 4; n++; if (!(img[i] === 5 && img[i + 1] === 6 && img[i + 2] === 10)) lit++; }
    const side = kids.filter(x => { const b = x.getBoundingClientRect(); return x.id !== 'highway' && x.id !== 'laneNames' && b.height > innerHeight * 0.5 && b.width < innerWidth * 0.5; }).map(x => x.id);
    const b = cv.getBoundingClientRect();
    return { nearW: G.wAt(H) / W, centre: Math.abs(G.xAt(0, H) + G.xAt(LANES.length, H) - W), byPixels: lit / n, side, canvas: [b.width, b.height, innerWidth, innerHeight] };
  });
  // Amended 2026-11-24 (voxel barn skin, Michael's mockups): the highway is the centre of a barn stage with the crowd
  // either side, so it no longer covers 75% of the window. It is centred, nothing covers it, and its near end is 70% or
  // more of the window's width.
  check('4.1', 'no sidebar on Play; the highway is centred and its near end is 70% or more of the window width; the canvas fills the window (amended for the barn stage)', cover.nearW >= 0.7 && cover.centre < 2 && !cover.side.length && cover.canvas[0] === cover.canvas[2] && cover.canvas[1] === cover.canvas[3], cover);
  // 4.3
  const persp = await page.evaluate(() => { const G = geom(); return { farNear: G.wAt(0) / G.wAt(H), farHit: G.wAt(0) / G.wAt(G.hitY), sFar: G.sOf(G.yOf(LOOK)), sMid: G.sOf(G.yOf(LOOK / 2)), sHit: G.sOf(G.hitY) }; });
  await page.evaluate(() => { prefs.flat = true; });
  const flat = await page.evaluate(() => { const G = geom(); return G.wAt(0) / G.wAt(H); });
  await page.evaluate(() => { prefs.flat = false; savePrefs(); });
  // 4.5 at the default speed, 16ths at 120 BPM (125 ms apart), the largest gem (an accent) with its outline
  const gap = await page.evaluate(() => {
    const out = {};
    for (const mode of [false, true]) {
      prefs.flat = mode; const G = geom(); let worst = 1e9;
      for (let dt = -150; dt <= LOOK; dt += 5) {
        const y1 = G.yOf(dt), y2 = G.yOf(dt + 125);
        const h = y => G.unit * G.sOf(y) * 1.18 + Math.max(1.5, G.unit * G.sOf(y) * 0.16) / 2;
        worst = Math.min(worst, (y1 - y2) - h(y1) - h(y2));
      }
      out[mode ? 'flat' : 'persp'] = Math.round(worst * 100) / 100;
    }
    prefs.flat = false; return Object.assign(out, { speed: prefs.speed });
  });
  check('4.5', 'at 120 BPM in 16ths, neighbouring notes of one lane never touch at the default speed (largest gem, whole highway, both views)', gap.persp > 0 && gap.flat > 0 && gap.speed === 1, gap);
  // 4.4
  // A note or an effect can cover a target for a moment, so the colours are read on up to eight frames.
  const readLanes = () => page.evaluate(() => {
    const G = geom();
    const byX = PADS.filter(p => p.id !== 'kick').slice().sort((a, b) => a.x - b.x).map(p => p.id);
    const xs = PADS.filter(p => p.id !== 'kick').map(p => p.x);
    const names = [...document.getElementById('laneNames').children].map(x => { const b = x.getBoundingClientRect(); return { t: x.textContent, top: b.top, bottom: b.bottom, cx: (b.left + b.right) / 2 }; });
    const colors = LANES.map((id, i) => { const x = Math.round(G.xAt(i + 0.5, G.hitY) * dpr), y = Math.round((G.hitY - G.unit) * dpr) + (padInfo(id).cym ? 1 : 0); let hit = false;
      const want = cssColor(id).match(/\w\w/g).map(h => parseInt(h, 16));
      // Amended 2026-11-24 for the 3D highway: the target is a plate whose coloured frame or ring may be anywhere on it,
      // so its whole area (a lane wide, from 2 units above the hit line to 1 below) is searched for the pad's colour.
      const hw = Math.round(G.lwHit * 0.45 * dpr), y0 = Math.round((G.hitY - G.unit * 2) * dpr), y1 = Math.round((G.hitY + G.unit) * dpr);
      const dd = cx.getImageData(x - hw, y0, hw * 2, y1 - y0).data;
      for (let i = 0; i < dd.length && !hit; i += 4) if (Math.abs(dd[i] - want[0]) + Math.abs(dd[i + 1] - want[1]) + Math.abs(dd[i + 2] - want[2]) < 120 && dd[i] + dd[i + 1] + dd[i + 2] > 120) hit = true;
      return hit; });
    return { LANES, byX, distinctX: new Set(xs).size === xs.length, names, hitY: G.hitY, unit: G.unit, shown: !document.getElementById('laneNames').hidden, colors, cssc: LANES.map(cssColor) };
  });
  let lanes = await readLanes();
  for (let i = 0; i < 8 && !lanes.colors.every(Boolean); i++) { await sleep(page, 130); const again = await readLanes(); again.colors = again.colors.map((c, k) => c || lanes.colors[k]); lanes = again; }
  const namesOk = lanes.names.length === 8 && lanes.names.every((n, i) => n.top >= lanes.hitY - lanes.unit * 2 && n.bottom <= lanes.hitY + H * 0.17 && (!i || n.cx > lanes.names[i - 1].cx));
  check('4.4', 'lane order is the left-to-right order of the kit picture, hit-line targets carry the pad colours, lane names sit only at the hit line',
    JSON.stringify(lanes.LANES) === JSON.stringify(lanes.byX) && lanes.distinctX && namesOk && lanes.colors.every(Boolean) && lanes.shown, { order: lanes.LANES, byX: lanes.byX, colors: lanes.colors, shownInCountIn: lanes.shown });
  check('4.3', 'perspective: far end 60% or less of the near width (against the bottom edge and against the hit line), notes grow as they approach, flat option exists',
    persp.farNear <= 0.6 && persp.farHit <= 0.6 && persp.sFar < persp.sMid && persp.sMid < persp.sHit && flat === 1, { persp, flat });
  // 4.6 words while notes run, in the worst case: 8 loop passes, a long section name
  await page.evaluate(() => stopGame(false));
  await page.evaluate(() => { const c = JSON.parse(JSON.stringify(chartById('rud1'))); c.id = 'u-words'; c.user = true; c.pack = 'My songs'; c.title = 'Words'; c.bars = 1; c.notes = c.notes.filter(n => n.p < c.pulses); c.sections = [{ name: 'A very long section name indeed here', bar: 0 }]; userCharts.push(c); });
  await r.start('u-words', { loop: 8, bpm: 117 });
  await page.evaluate(() => RT.play());
  const words = await page.evaluate(() => new Promise(res => { let max = 0, worst = '', names = false; const iv = setInterval(() => { if (!game) { clearInterval(iv); return res({ max, worst, names }); }
    if (performance.now() - game.start < 0) return; const w = RT.words2(); if (w.length > max) { max = w.length; worst = w.join(' '); } if (!document.getElementById('laneNames').hidden) names = true; const j = document.getElementById('judge').innerText.trim(); if (j.split(/\s+/).length > 1) names = 'judge:' + j; }, 40); }));
  const src = fs.readFileSync(app, 'utf8');
  check('4.6', 'while notes run, apart from the lane plaques and a one-word judgement, the only words are score, streak, multiplier, section name (and pass readout in a loop): 15 or fewer, plus the two labels Score and Streak on their boxes (17); lane plaques stay; nothing written on the canvas (amended for the barn skin)',
    words.max <= 17 && words.max > 0 && words.names === true && !/fillText|strokeText/.test(src), words);
  await page.evaluate(() => { RT.stop(); go('home'); padLockUntil = 0; });
  // 4.7 each kind of note is a different picture
  const kinds = await page.evaluate(() => {
    const G = geom(), box = 200, sig = n => { cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#000'; cx.fillRect(0, 0, box, box); gem(Object.assign({ v: 90 }, n), 100, 100, 150, 24); const d = cx.getImageData(0, 0, box, box).data; const a = []; for (let i = 0; i < d.length; i += 4) a.push((d[i] >> 5) + '.' + (d[i + 1] >> 5) + '.' + (d[i + 2] >> 5)); return a; };
    const set = { normal: { pad: 'snare' }, accent: { pad: 'snare', v: 120 }, ghost: { pad: 'snare', v: 40 }, xstick: { pad: 'snare', art: 'xstick' }, grace: { pad: 'snare', grace: true, v: 50 }, buzz: { pad: 'snare', art: 'buzz' },
      hat: { pad: 'hihat' }, open: { pad: 'hihat', art: 'open' }, ride: { pad: 'ride' }, bell: { pad: 'ride', art: 'bell' }, left: { pad: 'snare', hand: 'L' }, right: { pad: 'snare', hand: 'R' },
      openAcc: { pad: 'hihat', art: 'open', v: 120 }, openGhost: { pad: 'hihat', art: 'open', v: 40 }, xAcc: { pad: 'snare', art: 'xstick', v: 120 }, xGhost: { pad: 'snare', art: 'xstick', v: 40 }, bellAcc: { pad: 'ride', art: 'bell', v: 120 }, hatAcc: { pad: 'hihat', v: 120 },
      ped: { pad: 'hhpedal' }, pedAcc: { pad: 'hhpedal', v: 120 }, pedGhost: { pad: 'hhpedal', v: 40 } };
    const s = {}; for (const k in set) s[k] = sig(set[k]);
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
    const pairs = [['normal', 'accent'], ['normal', 'ghost'], ['normal', 'xstick'], ['normal', 'grace'], ['ghost', 'grace'], ['accent', 'ghost'], ['hat', 'open'], ['ride', 'bell'], ['normal', 'buzz'], ['left', 'right'], ['normal', 'left'], ['xstick', 'ghost'], ['xstick', 'accent'],
      ['open', 'openAcc'], ['open', 'openGhost'], ['openAcc', 'hatAcc'], ['xstick', 'xAcc'], ['xstick', 'xGhost'], ['xAcc', 'accent'], ['bell', 'bellAcc'], ['ped', 'pedAcc'], ['ped', 'pedGhost']];
    const white = a => a.filter(v => v === '7.7.7').length;
    window.__w = [['open', 'openAcc'], ['xstick', 'xAcc'], ['ped', 'pedAcc'], ['hat', 'hatAcc'], ['normal', 'accent']].map(([a, b]) => [b, white(s[b]) - white(s[a])]);
    return pairs.map(([a, b]) => [a, b, diff(s[a], s[b])]);
  });
  check('4.7', 'accent, ghost, cross-stick, open hi-hat, ride bell and grace note each draw a different picture from the plain note and from each other, with no text', kinds.every(k => k[2] >= 150), kinds);
  const whites = await page.evaluate(() => window.__w);
  check('4.7b', 'an accent shows as a white edge on every kind of note, also on an open hi-hat, a cross-stick and a hi-hat pedal note', whites.every(w => w[1] >= 100), whites);
  // 4.2 full screen from the keyboard and from Settings
  await page.evaluate(() => go('home'));
  await page.keyboard.press('w'); await sleep(page, 400);
  const fs1 = await page.evaluate(() => ({ full: !!document.fullscreenElement, scroll: document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth }));
  await r.start('g-verse'); await sleep(page, 300);
  const fsPlay = await page.evaluate(() => ({ cw: cv.clientWidth, ch: cv.clientHeight, iw: innerWidth, ih: innerHeight, bw: cv.width, W, H }));
  await page.keyboard.press('w'); await sleep(page, 400);
  const fs2 = await page.evaluate(() => ({ full: !!document.fullscreenElement, cw: cv.clientWidth, ch: cv.clientHeight, iw: innerWidth, ih: innerHeight, W, H }));
  await page.evaluate(() => { go('settings', { section: 'play' }); });
  await r.key('Enter'); for (let i = 0; i < 12; i++) { const t = (await r.look()).focusText || ''; if (/^Full screen/.test(t)) break; await r.key('ArrowDown'); }
  const rowBefore = (await r.look()).focusText;
  await r.key('Enter'); await sleep(page, 400);
  const fs3 = await page.evaluate(() => !!document.fullscreenElement), rowOn = (await r.look()).focusText, lookOn = await r.look();
  await r.key('Enter'); await sleep(page, 400);
  const fs4 = await page.evaluate(() => !!document.fullscreenElement), rowOff = (await r.look()).focusText;
  check('4.2', 'full screen toggles with the W key and with the Settings row; the canvas fills the window in and out, menus do not scroll',
    fs1.full && fs1.scroll && fsPlay.cw === fsPlay.iw && fsPlay.ch === fsPlay.ih && fsPlay.W === fsPlay.iw && !fs2.full && fs2.cw === fs2.iw && fs2.ch === fs2.ih && fs2.W === fs2.iw && fs3 && !fs4 && /Off/.test(rowBefore) && /On/.test(rowOn) && /Off/.test(rowOff) && lookOn.focusCount === 1 && lookOn.focusInView,
    { fs1, fsPlay, fs2, fs3, fs4, rowBefore, rowOn, rowOff });
  // 4.8 (the reviewer's comparison) cannot be checked by a script. What a script can say: no image, font file or outside address is in the app.
  const flatRow = await page.evaluate(() => { go('settings', { section: 'play' }); return [...document.querySelectorAll('#setPane .row')].map(x => x.innerText.replace(/\s+/g, ' ')); });
  // Amended 2026-11-24: the barn skin has its own block font, kept inline in the file (a data URL); no outside file.
  const fonts = (src.match(/@font-face[^}]*}/g) || []);
  // Amended 24 November 2026 (M17): the smooth type is Exo 2 (OFL) in three weights, all inline like Blockhead was.
  check('4.8a', 'no image file, outside font or logo file in the app (only inline fonts); Settings has Highway (Perspective or Flat)', !/<img/.test(src) && !/url\((?!data:)/.test(src) && fonts.length >= 1 && fonts.every(f => /url\(data:font\/woff2;base64,/.test(f)) && flatRow.some(t => /Highway.*Perspective/.test(t)), { flatRow, fonts: fonts.length });
  if (r.errors.length) check('errors m4', 'no page errors', false, r.errors.slice(0, 3)); else check('errors m4', 'no page errors', true);
  await r.browser.close();
}

async function m5() {
  const r = await fresh(), { page } = r;
  // 5.1, 5.4, 5.5 on one run: hit 36 notes, miss some, then the rest
  await r.start('rud1', { loop: 2 });
  await page.evaluate(() => { window.RS = { stars: [], mult: [] }; RT.play((n, i) => !(i >= 36 && i < 40));
    window.RS.iv = setInterval(() => { if (!game) return; const m = document.getElementById('starMeter'), mm = document.getElementById('multMeter');
      RS.stars.push([+m.getAttribute('aria-valuenow'), +m.dataset.part, game.missPtr >= game.notes.length]); RS.mult.push([+document.getElementById('streak').textContent, document.getElementById('mult').textContent, +mm.getAttribute('aria-valuenow'), mm.firstElementChild.style.width]); }, 15); });
  await r.toEnd();
  const a = await page.evaluate(() => { clearInterval(RS.iv); RT.stop(); const g = lastRun;
    const judged = g.notes.filter(n => n.judged && n.judged !== 'skip').length;
    return { fx: g.fxAll.length, judged, late: g.fxAll.filter(f => f.first == null || f.first - f.born !== 1).length, grades: [...new Set(g.fxAll.map(f => f.grade))],
      stars: RS.stars, mult: RS.mult, resStars: (document.getElementById('resStars').textContent.match(/★/g) || []).length, lr: lastResult.stars }; });
  check('5.1', 'every judged note (hit or miss) gets an effect, first drawn on the frame after it was judged', a.fx === a.judged && a.late === 0 && a.fx > 60, { fx: a.fx, judged: a.judged, late: a.late, grades: a.grades });
  const mult = a.mult, at = s => mult.find(m => m[0] === s);
  const multOk = at(9) && at(9)[1] === 'x1' && at(10)[1] === 'x2' && at(19)[1] === 'x2' && at(20)[1] === 'x3' && at(29)[1] === 'x3' && at(30)[1] === 'x4' && at(35)[1] === 'x4'
    && mult.some((m, i) => i && mult[i - 1][0] >= 30 && m[0] === 0 && m[1] === 'x1') && at(5)[2] === 5 && at(5)[3] === '50%' && at(30)[2] === 10 && at(0)[2] === 0;
  check('5.4', 'multiplier is x2, x3, x4 from streaks of 10, 20, 30, back to x1 on a miss, and a meter shows the way to the next step', !!multOk, { at9: at(9), at10: at(10), at20: at(20), at30: at(30), at5: at(5) });
  const last = a.stars[a.stars.length - 1], firstS = a.stars[0];
  const rising = a.stars.some(s => s[0] > firstS[0] || s[1] > firstS[1]);
  check('5.5', 'the star meter fills during the song and ends on the star count Results shows', rising && last[2] && last[0] === a.resStars && last[1] === 0 && a.resStars === a.lr, { first: firstS, last, results: a.resStars });
  // 5.6 timing windows 35, 60, 85 ms (Medium, the default level since build 17df0693), either side
  const win = {};
  for (const off of [-34, 34, -36, 36, -59, 59, -61, 61, -84, 84, -86, 86]) {
    await page.evaluate(() => { if (!chartById('u-win')) userCharts.push({ id: 'u-win', title: 'Windows', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 1, bpm: 120, bars: 2, notes: Array.from({ length: 8 }, (_, i) => ({ p: i, pad: 'snare', v: 90 })), sections: [{ name: 'A', bar: 0 }] }); });
    await r.start('u-win', { prefs: { dyn: 0 } });
    await page.evaluate(off => RT.play(null, off), off);
    await page.waitForFunction(() => game && game.missPtr >= 8 || !game, null, { timeout: 60000, polling: 50 });
    await sleep(page, 200);
    win[off] = await page.evaluate(() => { const g = game || lastRun; RT.stop(); const c = {}; for (const n of g.notes.slice(0, 8)) c[n.judged] = (c[n.judged] || 0) + 1; stopGame(false); go('home'); return c; });
  }
  const one = (off, k) => Object.keys(win[off]).length === 1 && win[off][k] === 8;
  const winConst = await page.evaluate(() => WIN);
  check('5.6', 'timing windows are 35, 60 and 85 ms: 34 is Perfect, 36 and 59 Good, 61 and 84 OK, 86 a miss, early and late alike',
    winConst.perfect === 35 && winConst.good === 60 && winConst.ok === 85 && one(-34, 'perfect') && one(34, 'perfect') && one(-36, 'good') && one(36, 'good') && one(-59, 'good') && one(59, 'good') && one(-61, 'ok') && one(61, 'ok') && one(-84, 'ok') && one(84, 'ok') && one(-86, 'miss') && one(86, 'miss'), win);
  // 5.2 and 5.3: what each effect looks like
  await r.start('rud1');
  const looks = await page.evaluate(() => {
    const g = game, G = geom(); g.paused = performance.now();
    const blank = () => { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = 1; cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); };
    // In the 3D view the struck note is drawn by the 3D highway (hw3FxNotes) under the marks drawFx draws (amended 2026-11-24).
    const fxDraw = () => { if (g.hw3) hw3FxNotes(G, g, performance.now()); drawFx(G, g, performance.now()); };
    const pic = f => { blank(); const base = cx.getImageData(0, 0, cv.width, cv.height).data; g.fx = [Object.assign({ pad: 'snare', at: performance.now() - 120, n: { pad: 'snare', v: 90 }, dyn: 'ok' }, f)]; g.parts = []; blank(); fxDraw();
      const d = cx.getImageData(0, 0, cv.width, cv.height).data; const px = new Set(); let r = 0, gg = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - base[i]) + Math.abs(d[i + 1] - base[i + 1]) + Math.abs(d[i + 2] - base[i + 2]) > 60) { px.add(i); r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      let ys = [...px].map(i => Math.floor(i / 4 / cv.width) / dpr); return { px, n, col: n ? [Math.round(r / n), Math.round(gg / n), Math.round(b / n)] : null, near: ys.length ? Math.min(...ys.map(y => Math.abs(y - G.hitY))) : 1e9, top: Math.min(...ys), bottom: Math.max(...ys) }; };
    // The grade marks are compared alone (noNote); the struck note under them is checked for its colour after (amended 2026-11-24).
    const p = { perfect: pic({ grade: 'perfect', noNote: true }), good: pic({ grade: 'good', noNote: true }), ok: pic({ grade: 'ok', noNote: true }), miss: pic({ grade: 'miss', noNote: true }), loud: pic({ grade: 'good', dyn: 'loud' }), soft: pic({ grade: 'good', dyn: 'soft' }) };
    { const full = { perfect: pic({ grade: 'perfect' }), good: pic({ grade: 'good' }), ok: pic({ grade: 'ok' }), miss: pic({ grade: 'miss' }) }, plain = (() => { blank(); gem({ pad: 'snare', v: 90 }, laneX(G, 'snare', G.hitY), G.hitY, G.lwHit, G.unit); const d = cx.getImageData(0, 0, cv.width, cv.height).data; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } return [r / n, gg / n, b / n]; })();
      const near = (pk, hex) => { blank(); g.fx = [{ pad: 'snare', at: performance.now() - 60, n: { pad: 'snare', v: 90 }, dyn: 'ok', grade: pk }]; g.parts = []; fxDraw(); const d = cx.getImageData(0, 0, cv.width, cv.height).data, c = hex.match(/\w\w/g).map(x => parseInt(x, 16)); let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) < 40) n++; return n; };
      const lum = c => c[0] + c[1] + c[2];
      window.__note = { litPerfect: full.perfect.n > p.perfect.n + 300, litGood: full.good.n > p.good.n + 300, okOrange: near('ok', FX_COL.ok), missRed: near('miss', FX_COL.miss), plain, full: Object.fromEntries(Object.entries(full).map(([k, v]) => [k, v.col])) }; }
    const overlap = (a, b) => { let n = 0; for (const i of a.px) if (b.px.has(i)) n++; return n / Math.max(a.n, b.n); };
    const out = { n: {}, col: {}, near: {}, ov: {}, hitY: G.hitY, arrows: (() => { const h = g.hw3; g.hw3 = false; const b = pic({ grade: 'ok' }); g.hw3 = h; return { loudTop: p.loud.top, goodTop: b.top, softBottom: p.soft.bottom, goodBottom: b.bottom }; })(), text: document.getElementById('play').innerText };
    for (const k in p) { out.n[k] = p[k].n; out.col[k] = p[k].col; out.near[k] = Math.round(p[k].near); }
    for (const [a, b] of [['perfect', 'good'], ['perfect', 'ok'], ['perfect', 'miss'], ['good', 'ok'], ['good', 'miss'], ['ok', 'miss']]) out.ov[a + '/' + b] = Math.round(overlap(p[a], p[b]) * 100) / 100;
    // With a volume arrow: each grade's own colour must still show, on the first frame and later, on a pad and on the kick.
    const hex = h => h.match(/\w\w/g).map(x => parseInt(x, 16));
    const count = (f, col) => { blank(); g.fx = [Object.assign({ at: performance.now(), dyn: 'loud' }, f)]; g.parts = []; drawFx(G, g, performance.now() + (f.age || 0));
      const d = cx.getImageData(0, 0, cv.width, cv.height).data, c = hex(col); let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) < 45) n++; return n; };
    out.withArrow = {};
    for (const pad of ['snare', 'kick', 'hihat']) for (const age of [0, 60]) for (const dyn of ['loud', 'soft']) for (const grade of ['perfect', 'good', 'ok'])
      out.withArrow[[pad, age, dyn, grade].join(' ')] = ['perfect', 'good', 'ok'].map(k => count({ pad, n: { pad, v: 90 }, grade, dyn, age }, FX_COL[k]));
    out.kickBar = count({ pad: 'kick', n: { pad: 'kick', v: 90 }, grade: 'good' }, cssColor('kick'));
    out.arrowVsPads = Math.min(...[FX_LOUD, FX_SOFT].flatMap(a => [...LANES, 'kick'].map(id => { const x = hex(a), y = hex(cssColor(id)); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]); })));
    g.fx = []; g.paused = 0; stopGame(false); go('home');
    return out;
  });
  const cd = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const cols = looks.col, gradeNames = ['perfect', 'good', 'ok', 'miss'];
  let colOk = true; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (cd(cols[gradeNames[i]], cols[gradeNames[j]]) < 60) colOk = false;
  const nt = await page.evaluate(() => window.__note);
  // Amended 2026-11-24 for the barn skin: the marks still differ in shape and colour at the hit line; under them the
  // struck note lights up (Perfect, Good), turns orange (OK) or red (Miss); the one-word judgement is allowed.
  check('5.2', 'Perfect, Good, OK and Miss marks differ in shape (their pixels overlap little) and in colour, all at the hit line; the struck note lights up on Perfect and Good, turns orange on OK and red on a miss (amended for the barn skin)',
    gradeNames.every(k => looks.n[k] > 80 && looks.near[k] <= 3) && Object.values(looks.ov).every(v => v < 0.6) && colOk && nt.litPerfect && nt.litGood && nt.okOrange > 150 && nt.missRed > 150, { n: looks.n, col: looks.col, ov: looks.ov, note: nt });
  const wa = Object.entries(looks.withArrow), waBad = wa.filter(([k, v]) => { const i = ['perfect', 'good', 'ok'].indexOf(k.split(' ')[3]); return !(v[i] >= 40 && v.every((n, j) => j === i || n < v[i] / 4)); });
  check('5.2b', 'with a too-loud or too-soft arrow, Perfect, Good and OK still each show their own colour and shape, on the first frame and 60 ms on, on pads and on the kick', waBad.length === 0, waBad.length ? waBad : wa.length + ' cases');
  check('5.3b', 'on the kick the arrow sits on the kick bar drawn again at the hit line, and neither arrow colour is a pad colour', looks.kickBar > 300 && looks.arrowVsPads > 90, { kickBar: looks.kickBar, arrowVsPads: looks.arrowVsPads });
  check('5.3', 'too loud draws an arrow above the note pointing up, too soft one below pointing down, in different colours, with no sentence',
    looks.arrows.loudTop < looks.arrows.goodTop - 5 && looks.arrows.softBottom > looks.arrows.goodBottom + 5 && cd(cols.loud, cols.soft) > 40 && !/loud|soft/i.test(looks.text), { arrows: looks.arrows, loud: cols.loud, soft: cols.soft });
  // 5.8 reduced effects
  const fxRun = async low => { await r.start('rud1', { prefs: { fxLow: low } }); await page.evaluate(() => { window.RS = { parts: 0, shake: 0 }; RT.play(); RS.iv = setInterval(() => { if (!game) return; RS.parts = Math.max(RS.parts, game.parts.length); if (game.shaking) RS.shake++; }, 5); });
    await page.waitForFunction(() => game && game.streak >= 24, null, { timeout: 60000 }); return page.evaluate(() => { clearInterval(RS.iv); RT.stop(); const o = { parts: RS.parts, shake: RS.shake, made: game.partsMade, shakes: game.shakes, fx: game.fxAll.length }; stopGame(false); go('home'); return o; }); };
  const full = await fxRun(false), low = await fxRun(true);
  const lowRow = await page.evaluate(() => { prefs.fxLow = false; savePrefs(); go('settings', { section: 'play' }); return [...document.querySelectorAll('#setPane .row')].map(x => x.innerText.replace(/\s+/g, ' ')).filter(t => /Effects/.test(t)); });
  check('5.8', 'with Effects on Reduced there are no particles and no screen shake (with Full there are both); hit effects stay', full.parts > 0 && full.shake > 0 && low.parts === 0 && low.shake === 0 && low.made === 0 && low.shakes === 0 && low.fx >= 24 && lowRow.length === 1, { full, low, lowRow });
  if (r.errors.length) check('errors m5', 'no page errors', false, r.errors.slice(0, 3)); else check('errors m5', 'no page errors', true);
  await r.browser.close();
  // 5.7 frame times on the densest chart at 1920 by 1080
  const big = await fresh({ w: 1920, h: 1080 }), p2 = big.page;
  const dense = await p2.evaluate(() => { let best = null; for (const c of LESSONS) { const run = buildRun(c, { bpm: c.bpm }); const d = run.notes.length / run.end; if (!best || d > best.d) best = { id: c.id, d, n: run.notes.length, s: Math.round(run.end / 1000) }; } return best; });
  await big.start(dense.id, { prefs: { backing: 'synth' } });
  await p2.evaluate(() => RT.play());
  await big.toEnd();
  const ft = await p2.evaluate(() => { const a = lastRun.ft.slice().sort((x, y) => x - y); return { n: a.length, p50: a[Math.floor(a.length * 0.5)], p95: a[Math.floor(a.length * 0.95)], p99: a[Math.floor(a.length * 0.99)], over: a.filter(x => x > 20).length / a.length, score: lastResult.pct }; });
  check('5.7', 'densest built-in chart at 1920 by 1080, every note hit, effects on: 95% of frames take 20 ms or less', ft.n > 300 && ft.over <= 0.05 && ft.p95 <= 20, Object.assign({ chart: dense }, ft));
  await big.browser.close();
}

async function m6() {
  const r = await fresh(), { page } = r;
  // 6.1 one bar of numbered clicks in each time signature
  const sigs = await page.evaluate(() => ['4/4', '3/4', '6/8', '12/8'].map(ts => { const c = LESSONS.find(c => c.ts === ts); return c ? { ts, id: c.id, pulses: c.pulses } : { ts }; }));
  const cin = {};
  for (const s of sigs) {
    if (!s.id) { cin[s.ts] = null; continue; }
    await r.start(s.id, { prefs: { click: false } });
    cin[s.ts] = await page.evaluate(() => new Promise(res => { const seen = []; const g = game; const iv = setInterval(() => { const t = document.getElementById('countNum').textContent; if (t && seen[seen.length - 1] !== t) seen.push(t);
      if (performance.now() - g.start > 300) { clearInterval(iv); const pre = RT.clicks.filter(c => c.t - g.start < -1).map(c => Math.round(c.t - g.start));
        res({ seen, pre, accents: RT.clicks.filter(c => c.t - g.start < -1).map(c => c.accent), later: RT.clicks.filter(c => c.t - g.start >= -1).length, beat: Math.round(g.beatMs), bar: Math.round(g.beats.find((b, i) => i && b.bar).t), firstNote: Math.round(g.notes.find(n => !n.grace).t), gone: document.getElementById('countNum').textContent }); stopGame(false); go('home'); } }, 8); }));
  }
  const cinOk = sigs.every(s => { const c = cin[s.ts]; if (!c) return false; const n = s.pulses;
    return c.seen.join() === Array.from({ length: n }, (_, i) => i + 1).join() && c.pre.length === n && c.pre.every((t, i) => Math.abs(t - (-(n - i) * c.beat)) <= 2) && Math.abs(-c.pre[0] - c.bar) <= 3 && c.accents[0] && c.firstNote >= 0 && c.later === 0 && c.gone === ''; });
  check('6.1', 'a one-bar count-in in 4/4, 3/4, 6/8 and 12/8: numbers 1 up to the beats of a bar, one click each (also with Click off), exactly one bar long, before the first note', cinOk, cin);
  // 6.2 pause within 100 ms by Space and by Escape; 6.3 menu; 6.4 resume
  await r.start('g-verse');
  await page.evaluate(() => RT.play());
  await page.waitForFunction(() => game && performance.now() - game.start > game.beats.find((b, i) => i > 4 && b.bar).t + game.beatMs * 1.5, null, { timeout: 60000, polling: 20 });
  const p1 = await page.evaluate(() => { const t = performance.now(); window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); const g = game; const songT = g.pauseT;
    return { ms: g.paused ? g.paused - t : null, songT, menu: !document.getElementById('pause').hidden, items: [...document.querySelectorAll('#pauseActs .act')].map(x => x.textContent), streak: g.streak, score: g.score, judged: g.notes.filter(n => n.judged).length }; });
  await sleep(page, 400);
  const frozen = await page.evaluate(() => ({ still: game.paused && game.pauseT, frame: game.frameNo }));
  await sleep(page, 300);
  const frozen2 = await page.evaluate(() => ({ frame: game.frameNo, legend: [...document.querySelectorAll('#play .legend span')].map(x => x.innerText.replace(/\s+/g, ' ')), line: document.getElementById('pauseLine').textContent }));
  const lookP = await r.look();
  // pads drive the menu: down to Restart and back up, kick does nothing
  await r.pad('tom2'); const f1 = (await r.look()).focusText; await r.pad('kick'); const f1b = (await r.look()).focusText; await r.pad('tom1'); const f2 = (await r.look()).focusText;
  // Resume with the Select pad
  const before = await page.evaluate(() => { const g = game, b = barAt(g, g.pauseT); return { barT: b.barT, beat: b.beat, pauseT: g.pauseT, inBar: g.notes.filter(n => n.t >= b.barT - 1 && n.judged).length }; });
  await r.pad('snare', 90, 0);
  const res = await page.evaluate(() => new Promise(done => { const g = game, seen = []; const o = { paused: !!g.paused, countTo: g.countTo, countFrom: g.countFrom, songT0: performance.now() - g.start, undone: g.notes.filter(n => n.t >= g.countTo - 1 && n.judged).length, streak: g.streak, score: g.score };
    const iv = setInterval(() => { const t = document.getElementById('countNum').textContent; if (t && seen[seen.length - 1] !== t) seen.push(t); if (performance.now() - g.start > g.countTo + 200) { clearInterval(iv); o.seen = seen;
      o.pre = RT.clicks.filter(c => c.t - g.start >= g.countFrom - 2 && c.t - g.start < g.countTo - 2).map(c => Math.round(c.t - g.start - g.countFrom)).slice(-g.countBeats); done(o); } }, 8); }));
  check('6.2', 'Space pauses within 100 ms: the run is paused, the highway stops, the pause menu is up', p1.ms !== null && p1.ms < 100 && p1.menu && frozen.frame === frozen2.frame, { ms: p1.ms, frames: [frozen.frame, frozen2.frame] });
  check('6.3', 'the pause menu offers Resume, Restart, Slower, Faster, Loop, Ramp, Click and Quit, has one focus and a pad legend, and pads move it (kick does nothing)',
    /^Resume,Restart,Slower,Faster,Loop,Ramp (on|off),Click (×\d|off),Quit$/.test(p1.items.join()) && lookP.focusCount === 1 && lookP.focusInView && /Resume/.test(lookP.focusText) && frozen2.legend.length >= 3 && frozen2.legend.length <= 5 && f1 === 'Restart' && f1b === 'Restart' && f2 === 'Resume' && frozen2.line === 'Paused', { items: p1.items, legend: frozen2.legend, f1, f2 });
  check('6.4', 'Resume goes back to the start of the bar the pause fell in and counts in for one bar; what was played in that bar is taken back',
    !res.paused && Math.abs(res.countTo - before.barT) < 1 && before.barT <= before.pauseT && before.pauseT - before.barT < before.beat * 4 + 1 && Math.abs((res.countTo - res.countFrom) - before.beat * 4) < 2 && res.songT0 <= res.countFrom + 1 && res.undone === 0 && before.inBar > 0 && res.seen.join() === '1,2,3,4' && res.pre.length === 4 && res.pre.every((t, i) => Math.abs(t - i * before.beat) <= 3),
    { before, res });
  // the rest of the song is played, and the result counts every note once
  await page.evaluate(() => { game.start = performance.now() - game.end + game.beatMs * 8; });
  await r.toEnd();
  const whole = await page.evaluate(() => ({ pct: lastResult.pct, n: lastRun.notes.filter(n => !n.grace).length, hit: lastRun.notes.filter(n => n.off != null && !n.grace).length }));
  // Escape, Restart, Slower, Quit
  await r.start('g-verse'); await page.evaluate(() => RT.play()); await sleep(page, 4500);
  const t0 = await page.evaluate(() => performance.now()); await page.keyboard.press('Escape');
  const p2 = await page.evaluate(t0 => ({ paused: !!game.paused, ms: game.paused - t0, bpm: game.bpm }), t0);
  await r.key('ArrowRight'); await r.key('Enter'); await sleep(page, 200);
  const restarted = await page.evaluate(() => ({ run: !!game && !game.paused, songT: performance.now() - game.start, score: game.score, bpm: game.bpm }));
  await sleep(page, 3500); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))); await sleep(page, 650);
  await r.pad('tom2'); await r.pad('tom2'); await r.pad('snare'); await sleep(page, 200);
  const slower = await page.evaluate(() => ({ run: !!game && !game.paused, bpm: game.bpm, songT: performance.now() - game.start, rd: rd.bpm }));
  await sleep(page, 1500); await page.keyboard.press('Escape'); await sleep(page, 650); await r.pad('tom1'); await r.pad('snare'); await sleep(page, 200);
  const quit = await page.evaluate(() => ({ screen, game: !!game }));
  check('6.2b', 'Escape pauses too; Restart starts the run again from its count-in, Slower restarts it 5 BPM slower, Quit goes to Ready; all by pads or keys',
    p2.paused && p2.ms < 100 && restarted.run && restarted.songT < 0 && restarted.score === 0 && restarted.bpm === p2.bpm && slower.run && slower.bpm === p2.bpm - 5 && slower.songT < 0 && slower.rd === slower.bpm && quit.screen === 'ready' && !quit.game && whole.pct === 100 && whole.hit === whole.n,
    { p2, restarted, slower, quit, whole });
  // 6.6 unplugging the kit
  await r.start('g-verse'); await sleep(page, 3500);
  const un = await page.evaluate(() => { const id = input.id, keep = midiAccess.inputs.get(id); window.RS = { id, keep }; midiAccess.inputs.delete(id); midiAccess.onstatechange({});
    const el = document.getElementById('pauseLine'), lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
    return { paused: !!game.paused, line: el.textContent, lines: Math.round(el.getBoundingClientRect().height / lh), menu: !document.getElementById('pause').hidden }; });
  const back = await page.evaluate(() => { midiAccess.inputs.set(RS.id, RS.keep); midiAccess.onstatechange({}); return { paused: !!game.paused, line: document.getElementById('pauseLine').textContent, input: !!input }; });
  await sleep(page, 650); await r.pad('snare'); await sleep(page, 200);
  const after = await page.evaluate(() => { const o = { running: !!game && !game.paused }; stopGame(false); go('home'); return o; });
  check('6.6', 'unplugging the kit pauses the song and shows one line asking for it; plugged in again, the line goes and a pad resumes',
    un.paused && un.menu && /unplugged/i.test(un.line) && /plug/i.test(un.line) && un.lines === 1 && back.paused && back.line === 'Paused' && back.input && after.running, { un, back, after });
  // 6.7 loop mode: no gap, pass number and accuracy of each pass
  await r.start('rud1', { loop: 4 });
  await page.evaluate(() => { RT.play((n, i, g) => !(n.rep === 1 && i % 4 === 0)); window.RS = { tags: [] }; RS.iv = setInterval(() => { if (!game) return; const t = document.getElementById('passTag').textContent; if (RS.tags[RS.tags.length - 1] !== t) RS.tags.push(t); }, 20); });
  const loopInfo = await page.evaluate(() => { const g = game; let maxGap = 0; const ns = g.notes.filter(n => !n.grace); for (let i = 1; i < ns.length; i++) maxGap = Math.max(maxGap, ns[i].t - ns[i - 1].t);
    return { passT: g.passT, span: g.end / g.reps, maxGap, beat: g.beatMs, beatsEven: g.beats.every((b, i) => !i || Math.abs(b.t - g.beats[i - 1].t - g.beatMs) < 0.01) }; });
  await r.toEnd();
  const tags = await page.evaluate(() => { clearInterval(RS.iv); RT.stop(); return { tags: RS.tags, pcts: passStats(lastRun) }; });
  check('6.7', 'in loop mode the passes follow each other with no gap (largest gap between notes is under one beat, beats stay even), and the pass number and each finished pass\'s accuracy are shown',
    loopInfo.maxGap <= loopInfo.beat + 0.01 && loopInfo.beatsEven && loopInfo.passT.every((t, i) => Math.abs(t - i * loopInfo.span) < 0.01) && tags.tags.includes('1/4') && tags.tags.some(t => /^2\/4 100%$/.test(t)) && tags.tags.some(t => new RegExp(`^3/4 100% ${tags.pcts[1]}%$`).test(t)) && tags.tags.some(t => new RegExp(`^4/4 100% ${tags.pcts[1]}% 100%$`).test(t)) && tags.pcts[1] < 95,
    { loopInfo, tags });
  // 6.8 tempo ladder
  await r.start('rud16', { loop: 4, bpm: 60, prefs: { ladder: true } });
  await page.evaluate(() => { RT.play((n, i, g) => !(n.rep === 1 && [1, 2, 3, 4, 5, 6].includes(g.notes.filter(x => x.rep === 1).indexOf(n)))); window.RS = { bpm: [] }; RS.iv = setInterval(() => { if (!game) return; const songT = performance.now() - game.start; const p = game.passT.filter(t => t <= songT - 200).length; if (p >= 1 && RS.bpm[p - 1] == null) RS.bpm[p - 1] = { bpm: game.curBpm, beat: game.beats.find(b => b.t > songT + 300) && (game.beats.filter(b => b.t > songT)[1].t - game.beats.filter(b => b.t > songT)[0].t) }; }, 20); });
  await r.toEnd();
  const lad = await page.evaluate(() => { clearInterval(RS.iv); RT.stop(); const o = { bpm: RS.bpm, pcts: passStats(lastRun), pct: lastResult.pct, logBpm: runLog[runLog.length - 1].bpm, segs: lastRun.segs.length }; prefs.ladder = false; savePrefs(); return o; });
  const beatOf = b => 60000 / b;
  check('6.8', 'tempo ladder on: after a pass at 95% or better the next pass is 5 BPM faster; after a pass under 95% it is not',
    lad.pcts[0] >= 95 && lad.pcts[1] < 95 && lad.pcts[2] >= 95 && lad.bpm[0].bpm === 60 && lad.bpm[1].bpm === 65 && lad.bpm[2].bpm === 65 && lad.bpm[3].bpm === 70 && Math.abs(lad.bpm[1].beat - beatOf(65)) < 1 && Math.abs(lad.bpm[3].beat - beatOf(70)) < 1,
    lad);
  await r.start('rud1', { loop: 2, bpm: 60, prefs: { ladder: false } }); await page.evaluate(() => RT.play()); await r.toEnd();
  const noLad = await page.evaluate(() => { RT.stop(); return lastRun.curBpm; });
  check('6.8b', 'tempo ladder off: the tempo stays', noLad === 60, noLad);
  // 6.5 attached recording after a resume
  const aud = await page.evaluate(async () => {
    const sr = 8000, secs = 40, n = sr * secs, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (i % 4000) < 40 ? 8000 : 0, true);
    const c = JSON.parse(JSON.stringify(chartById('g-verse'))); c.id = 'u-aud'; c.user = true; c.pack = 'My songs'; c.title = 'With audio'; c.audioName = 'a.wav'; c.audioOffset = 0; userCharts.push(c);
    await idbPut('audio:u-aud', new Blob([buf], { type: 'audio/wav' })); return true; });
  const audioRun = async tempoPct => {
    await page.evaluate(async p => { if (game) stopGame(false); padLockUntil = 0; prefs.backing = 'off'; savePrefs(); await loadChart('u-aud'); readyCtx = { back: 'home' }; go('ready'); rd.mode = 'practice'; rd.section = 'all'; rd.loop = 1; rd.bpm = p ? stepBpm(p) : clampBpm(cur, cur.bpm); screenApi.ready.render(); }, tempoPct);
    await page.waitForFunction(() => !!songAudio.src && songAudio.readyState >= 2, null, { timeout: 10000 });
    await page.keyboard.press('Enter'); await page.waitForFunction(() => !!game, null, { timeout: 3000 });
    await page.waitForFunction(() => game && performance.now() - game.start > 6000, null, { timeout: 30000 });
    const errAt = () => page.evaluate(() => { const g = game, songT = performance.now() - g.start, cp = chartPos(g, songT); return { err: Math.round((songAudio.currentTime - (g.t0 + cp.pos % g.span + (g.chart.audioOffset || 0)) / 1000) * 1000), playing: !songAudio.paused, use: g.useAudio, rate: chartPos(g, songT).rate }; });
    const pre = []; for (let i = 0; i < 5; i++) { pre.push(await errAt()); await sleep(page, 200); }
    await page.keyboard.press(' '); await sleep(page, 600);
    const paused = await page.evaluate(() => songAudio.paused);
    await page.keyboard.press(' ');
    await page.waitForFunction(() => game && !game.paused && performance.now() - game.start > game.countTo + 50, null, { timeout: 30000, polling: 10 });
    const post = []; for (let i = 0; i < 12; i++) { post.push(await errAt()); await sleep(page, 150); }
    await page.evaluate(() => { stopGame(false); go('home'); });
    return { pre: pre.map(x => x.err), paused, post: post.map(x => x.err), playing: post.every(x => x.playing) && pre.every(x => x.playing), use: post[0].use, rate: post[0].rate };
  };
  const a100 = await audioRun(0), a75 = await audioRun(75);
  const within = a => a.use && a.playing && a.paused && a.post.every(e => Math.abs(e) <= 30);
  check('6.5', 'an attached recording is within 30 ms of the chart from the first note after a resume (at 100% and at 75% tempo)', within(a100) && within(a75) && Math.abs(a75.rate - 0.75) < 0.02, { a100, a75 });
  if (r.errors.length) check('errors m6', 'no page errors', false, r.errors.slice(0, 3)); else check('errors m6', 'no page errors', true);
  await r.browser.close();
}

async function m7() {
  const words = t => t.split(/\s+/).filter(Boolean);
  const run = async (name, setup, chart, o) => {
    const r = await fresh(), { page } = r;
    await r.start(chart, o);
    await page.evaluate(setup);
    await r.toEnd();
    const out = await page.evaluate(() => { RT.stop(); const res = document.getElementById('results'); return { text: res.innerText.replace(/\s+/g, ' ').trim(), hint: document.getElementById('resHint').hidden ? '' : document.getElementById('resHint').textContent, best: !document.getElementById('resBest').hidden,
      acts: [...document.querySelectorAll('#resActs .act')].map(x => x.textContent), more: !document.getElementById('resMore').hidden, lr: { stars: lastResult.stars, score: lastResult.score, pct: lastResult.pct, best: lastResult.best, secs: lastResult.secs.map(s => [s.name, s.eff]), fix: lastResult.fix }, log: runLog[runLog.length - 1] }; });
    return { r, page, out };
  };
  // rushing, dragging, too loud, too soft, misses in one section
  const A = await run('rush', () => RT.play(null, -50), 'g-verse');
  const B = await run('drag', () => RT.play(null, 50), 'g-verse');
  const C = await run('loud', () => RT.play(null, 0, (n, i) => i % 5 === 0 ? 127 : n.v), 'g-verse', { prefs: { dyn: 18 } });
  const D = await run('soft', () => RT.play(null, 0, (n, i) => i % 5 === 0 ? 20 : n.v), 'g-verse', { prefs: { dyn: 18 } });
  const multi = await A.page.evaluate(() => { const c = LESSONS.find(c => c.sections.length >= 3 && c.bars <= 16) || LESSONS.find(c => c.sections.length >= 2); return { id: c.id, secs: c.sections.map(s => s.name) }; });
  const E = await run('section', () => RT.play(n => n.sec !== 1), multi.id);
  const sents = { rush: A.out.hint, drag: B.out.hint, loud: C.out.hint, soft: D.out.hint, section: E.out.hint };
  const short = Object.values(sents).every(s => s && words(s).length <= 14 && (s.match(/[.!?](\s|$)/g) || []).length === 1);
  const clean = await run('clean', () => RT.play(() => true), 'g-verse');
  check('7.2', 'the coaching line is exactly one sentence of 14 words or fewer, also after a clean run', short && /^Nothing to fix/.test(clean.out.hint) && words(clean.out.hint).length <= 14, Object.assign(Object.fromEntries(Object.entries(sents).map(([k, v]) => [k, words(v).length + ': ' + v])), { clean: clean.out.hint }));
  // 7.2 also covers what else a run measures: the wrong sound, extra hits, grace notes left out, misses spread over the kit
  const W1 = await run('wrong sound', () => { RT.plain = true; RT.play(); }, 'g-verse');
  const X1 = await run('extra hits', () => { RT.play(); let k = 0; const iv = setInterval(() => { if (!game || ++k > 14) return clearInterval(iv); window.__robot.send(0x99, mapping.crash2[0], 90, performance.now()); }, 450); }, 'rud1');
  const G1 = await run('no grace notes', () => RT.play(n => !n.grace), 'rud20');
  const S1 = await run('misses spread', () => RT.play((n, i) => i % 3 !== 0), 'c-around');
  const more72 = { wrong: W1.out.hint, extra: X1.out.hint, grace: G1.out.hint, spread: S1.out.hint };
  check('7.2b', 'the sentence also names the wrong sound, extra hits, grace notes left out and misses spread over the kit, each in one sentence of 14 words or fewer',
    /^Wrong sound on \d+ of \d+ notes/.test(more72.wrong) && /^\d+ extra hits/.test(more72.extra) && /^Grace notes: 0 of \d+ caught/.test(more72.grace) && /^(Missed \d+ of \d+ notes|Most misses in |\w[\w -]*: \d+ of \d+ notes missed)/.test(more72.spread)
    && Object.values(more72).every(s => words(s).length <= 14 && (s.match(/[.!?](\s|$)/g) || []).length === 1), Object.fromEntries(Object.entries(more72).map(([k, v]) => [k, words(v).length + ': ' + v])));
  for (const x of [W1, X1, G1, S1]) await x.r.browser.close();
  // 7.6 with many sections: a hand-made song of 14 one-bar sections lists all 14, inside the window
  const M = await fresh();
  await M.page.evaluate(() => { userCharts.push({ id: 'u-many', title: 'Many sections', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 1, bpm: 240, bars: 14, notes: Array.from({ length: 56 }, (_, i) => ({ p: i, pad: i % 2 ? 'snare' : 'kick', v: 90 })), sections: Array.from({ length: 14 }, (_, i) => ({ name: 'Part' + (i + 1) + ' of the song', bar: i })) }); });
  await M.start('u-many'); await M.page.evaluate(() => RT.play((n, i) => i % 7 !== 0)); await M.toEnd(); await M.page.evaluate(() => { padLockUntil = 0; }); await M.pad('crash1');
  const many = await M.page.evaluate(() => { const m = document.getElementById('resMore'), t = m.innerText, b = m.getBoundingClientRect(); const cells = [...m.querySelectorAll('.secgrid div')].map(d => d.getBoundingClientRect());
    return { shown: !m.hidden, names: Array.from({ length: 14 }, (_, i) => t.includes('Part' + (i + 1) + ' ')).filter(Boolean).length, cells: cells.length, inside: cells.every(c => c.top >= b.top - 1 && c.bottom <= b.bottom + 1 && c.left >= b.left - 1 && c.right <= b.right + 1 && c.height > 8) && b.bottom <= innerHeight && document.documentElement.scrollHeight <= innerHeight,
      acts: [...document.querySelectorAll('#resActs .act')].every(a => { const r = a.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0 && (r.top >= b.bottom - 1 || r.bottom <= b.top + 1); }), box: [Math.round(b.top), Math.round(b.bottom)], act: [...document.querySelectorAll('#resActs .act')].map(a => Math.round(a.getBoundingClientRect().top)) }; });
  await M.page.screenshot({ path: '/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/many.png' });
  check('7.6b', 'a song with 14 sections lists all 14 in the breakdown, inside its panel and the window, actions still below it', many.shown && many.names === 14 && many.cells === 14 && many.inside && many.acts, many);
  await M.browser.close();
  // 7.3 with a bigger share off: every third note far too soft, and far too loud, from an empty level
  const T1 = await run('third soft', () => RT.play(null, 0, (n, i) => i % 3 === 0 ? 20 : n.v), 'rud2', { prefs: { dyn: 18 } });
  const T2 = await run('third loud', () => RT.play(null, 0, (n, i) => n.pad === 'hihat' && i % 3 === 0 ? 127 : n.v), 'g-whisper', { prefs: { dyn: 18 } });
  const T3 = await run('third soft hi-hat', () => RT.play(null, 0, (n, i) => n.pad === 'hihat' && i % 3 === 0 ? 20 : n.v), 'g-chorus', { prefs: { dyn: 18 } });
  check('7.3b', 'with every third note far off (most still as written, no level learnt) the sentence still names the right fault', /^Too soft on Snare/.test(T1.out.hint) && /^Too loud on Hi-hat/.test(T2.out.hint) && /^Too soft on Hi-hat/.test(T3.out.hint), [T1.out.hint, T2.out.hint, T3.out.hint]);
  for (const x of [T1, T2, T3]) await x.r.browser.close();
  check('7.3', 'five scripted performances give the right coaching: rushing, dragging, too loud, too soft, misses in one section',
    /^Rushing/.test(sents.rush) && /early/.test(sents.rush) && /^Dragging/.test(sents.drag) && /late/.test(sents.drag) && /^Too loud on \w/.test(sents.loud) && /^Too soft on \w/.test(sents.soft) && sents.section.includes(multi.secs[1].split(/\s+/)[0]) && /misses/.test(sents.section), sents);
  // 7.1 on the run with the most text (a section failed, so four actions and a coaching line; first run so New best)
  const t = E.out;
  check('7.1', 'Results show stars, score, accuracy, best streak and a New best flag in 60 words or fewer',
    words(t.text).length <= 60 && /★/.test(t.text) && t.text.includes(t.lr.score.toLocaleString()) && t.text.includes(t.lr.pct + '% Accuracy') && t.text.includes(t.lr.best + ' Streak') && t.best && /New best/i.test(t.text), { words: words(t.text).length, text: t.text });
  // 7.5 the fourth action
  const low = t.lr.secs.slice().sort((a, b) => a[1] - b[1])[0];
  await E.page.evaluate(() => { padLockUntil = 0; });
  await E.r.pad('crash1'); const more1 = await E.page.evaluate(() => ({ shown: !document.getElementById('resMore').hidden, text: document.getElementById('resMore').innerText.replace(/\s+/g, ' ') }));
  await E.r.pad('crash1'); const more2 = await E.page.evaluate(() => !document.getElementById('resMore').hidden);
  check('7.6', 'the per-drum and per-section breakdown is hidden by default and one Info input shows it', !E.out.more && more1.shown && /Hi-hat/.test(more1.text) && /Snare/.test(more1.text) && /% hit/.test(more1.text) && more1.text.includes(multi.secs[1].split(/\s+/)[0]) && !more2, more1);
  await E.r.pad('tom2'); await E.r.pad('tom2'); await E.r.pad('tom2');
  const focus4 = (await E.r.look()).focusText;
  await E.r.pad('snare'); await sleep(E.page, 200);
  const rdy = await E.page.evaluate(() => ({ screen, sec: rd.section, name: rd.section === 'all' ? null : cur.sections[rd.section].name, loop: rd.loop, bpm: rd.bpm, want: stepBpm(85), mode: rd.mode, text: document.getElementById('ready').innerText.replace(/\s+/g, ' ') }));
  check('7.5', 'a section under 80% adds a fourth action that opens Ready on that section, loop on, tempo at 85%; a clean run has three actions',
    t.acts.length === 4 && low[1] < 80 && focus4 === t.acts[3] && rdy.screen === 'ready' && rdy.name === low[0] && rdy.loop > 1 && rdy.bpm === rdy.want && rdy.mode === 'practice' && /· 85%/.test(rdy.text) && /times/.test(rdy.text) && A.out.acts.join() === 'Retry,Next,Library', { acts: t.acts, low, rdy: { sec: rdy.name, loop: rdy.loop, bpm: rdy.bpm, want: rdy.want }, text: rdy.text });
  // 7.4 the three actions by pads, on a clean run; 7.6 details; new best only when better
  const { r, page } = A;
  await page.evaluate(() => { padLockUntil = 0; });
  await r.pad('snare'); await page.waitForFunction(() => !!game, null, { timeout: 3000 }); const retry = await page.evaluate(() => ({ screen, chart: game.chart.id }));
  await page.evaluate(() => { RT.play(n => n.t < 3000); });
  await r.jumpToEnd();
  const second = await page.evaluate(() => ({ best: !document.getElementById('resBest').hidden, eff: lastResult.eff, prev: runLog[runLog.length - 2].eff })); await page.evaluate(() => { RT.stop(); padLockUntil = 0; });
  await r.pad('tom2'); await r.pad('snare'); await sleep(page, 200);
  const next = await page.evaluate(() => ({ screen, chart: cur.id }));
  await page.evaluate(() => { go('play'); }); await sleep(page, 300); await r.jumpToEnd(); await page.evaluate(() => { padLockUntil = 0; });
  await r.pad('tom2'); await r.pad('tom2'); await r.pad('snare'); await sleep(page, 200);
  const libr = await page.evaluate(() => ({ screen }));
  check('7.4', 'Retry, Next and Library all work with pads', retry.screen === 'play' && retry.chart === 'g-verse' && next.screen === 'ready' && next.chart !== 'g-verse' && libr.screen === 'library', { retry, next, libr });
  check('7.1b', 'New best shows on a first run and not on a worse one', A.out.best && !second.best && second.eff < second.prev, second);
  // 7.7 log fields as in v2
  const v2src = fs.readFileSync(V2, 'utf8'), at = v2src.indexOf('runLog.push({'), v2lit = v2src.slice(at, v2src.indexOf('});', at));
  const v2keys = [...v2lit.replace(/secs:.*$/s, 'secs:').replace(/\n\s*stars,/, ' stars:').matchAll(/(\w+):/g)].map(x => x[1]).filter((k, i, a) => a.indexOf(k) === i).sort();
  const keys = Object.keys(A.out.log).sort();
  const want = ['id', 'title', 'd', 'bpm', 'native', 'pct', 'dyn', 'eff', 'stars', 'off', 'whole', 'range', 'dur', 'secs'].sort();
  check('7.7', 'the run is logged with the same fields as v2 (read from the v2 file)', keys.join() === want.join() && keys.join() === v2keys.join(), { keys, v2keys });
  for (const x of [A, B, C, D, E]) { if (x.r.errors.length) check('errors m7', 'no page errors', false, x.r.errors.slice(0, 3)); await x.r.browser.close(); }
}

(async () => {
  const phases = { m4, m5, m6, m7 };
  for (const k of Object.keys(phases)) if (!only || only.includes(k)) { try { await phases[k](); } catch (e) { check('crash ' + k, 'phase ran to its end', false, String(e && e.stack || e).slice(0, 600)); } }
  console.log(`\n${W} x ${H}: ${rows.length - fails} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
