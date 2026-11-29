// My own run of the Stage 3 tests (M8 pack import, M9 loop and fill practice, M10 song builder).
// This is the builder's check. It does not replace the independent review.
//   PACK_DIR="<worship pack folder>" node rig/check-stage3.js [app.html] [width] [height] [only]
//   only: a comma list of phases to run (m8, m9, m10). Default: all.
// The pack is read in place, by this file's own MIDI reader, and never copied.
const robot = require('./robot-arcade');
const path = require('path');
const fs = require('fs');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
const W = +process.argv[3] || 1280, H = +process.argv[4] || 720;
const only = process.argv[5] ? process.argv[5].split(',') : null;
const PACK = process.env.PACK_DIR || '';
const REF = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'pack-reference.json'), 'utf8'));

const rows = [];
let fails = 0;
function check(id, name, ok, detail) {
  if (!ok) fails++;
  const line = `${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${detail !== undefined ? '  [' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) + ']' : ''}`;
  rows.push(line); console.log(line);
}
const sleep = (page, ms) => page.waitForTimeout(ms);

// ---- an independent reader for the pack's files (not the app's parser)
function readMidi(file) {
  const b = fs.readFileSync(file); let o = 14;
  const ppq = b.readUInt16BE(12), ntr = b.readUInt16BE(10);
  const out = { ppq, notes: [], tempo: null, sig: null, endTick: 0 };
  for (let t = 0; t < ntr; t++) {
    if (b.toString('latin1', o, o + 4) !== 'MTrk') throw Error('bad track in ' + file);
    const len = b.readUInt32BE(o + 4); o += 8; const end = o + len; let tick = 0, rs = 0;
    const vlq = () => { let v = 0, c; do { c = b[o++]; v = v * 128 + (c & 127); } while (c & 128); return v; };
    while (o < end) {
      tick += vlq(); let st = b[o];
      if (st & 0x80) { o++; if (st < 0xf0) rs = st; } else st = rs;
      if (st === 0xff) { const ty = b[o++], l = vlq(); if (ty === 0x51 && !out.tempo) out.tempo = b.readUIntBE(o, 3); if (ty === 0x58 && !out.sig) out.sig = [b[o], 1 << b[o + 1]]; if (ty === 0x2f) out.endTick = Math.max(out.endTick, tick); o += l; }
      else if (st === 0xf0 || st === 0xf7) { o += vlq(); }
      else { const hi = st & 0xf0, d1 = b[o++], d2 = hi === 0xc0 || hi === 0xd0 ? 0 : b[o++]; if (hi === 0x90 && d2 > 0) out.notes.push({ tick, note: d1, vel: d2 }); }
    }
    o = end;
  }
  return out;
}
function readPack() {
  const out = [];
  for (const folder of fs.readdirSync(PACK).sort()) {
    const dir = path.join(PACK, folder);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) if (/\.midi?$/i.test(f)) out.push(Object.assign({ folder, title: f.replace(/\.midi?$/i, '') }, readMidi(path.join(dir, f))));
  }
  return out;
}
const MAP = { 36: 'kick', 38: 'snare', 40: 'snare', 42: 'hihat', 46: 'hihat-open', 48: 'tom1', 50: 'tom1', 45: 'tom2', 41: 'tom3', 43: 'tom3', 49: 'crash1', 57: 'crash2', 51: 'ride', 52: 'ride' };

async function fresh(opts = {}) {
  const r = await robot.open(app, { viewport: { width: W, height: H }, connect: opts.connect !== false, profile: opts.profile });
  const { page } = r;
  r.dialogs = 0;
  page.on('dialog', d => { r.dialogs++; d.accept().catch(() => {}); });
  r.key = async (k, n = 1) => { for (let i = 0; i < n; i++) await page.keyboard.press(k); };
  r.pad = (name, vel) => robot.pad(page, name, vel);
  r.look = () => robot.look(page);
  r.importPack = async () => {
    await page.evaluate(() => go('settings', { section: 'songs' }));
    await page.setInputFiles('#packDir', PACK);
    await page.waitForFunction(() => /imported/.test(document.getElementById('banner').textContent), null, { timeout: 20000 });
    return page.evaluate(() => document.getElementById('banner').textContent);
  };
  await page.evaluate(() => {
    window.RT = { auto: null,
      play(pred) {
        clearInterval(this.auto);
        this.auto = setInterval(() => {
          const g = game; if (!g || g.paused || g.listen) return;
          const songT = performance.now() - g.start;
          for (let i = g.missPtr; i < g.notes.length; i++) {
            const n = g.notes[i];
            if (n.t > songT + 6) break;
            if (n.judged || n._skip === g) continue;
            if (pred && !pred(n, i, g)) { n._skip = g; continue; }
            const note = n.art === 'xstick' ? mapping.xstick[0] : n.art === 'open' ? mapping.hhopen[0] : n.art === 'bell' ? mapping.bell[0] : mapping[n.pad][0];
            window.__robot.send(0x99, note, n.v, g.start + n.t + g.lat);
          }
        }, 3);
      },
      stop() { clearInterval(this.auto); } };
  });
  r.toEnd = () => page.waitForFunction(() => !game && !document.getElementById('results').hidden, null, { timeout: 300000, polling: 100 });
  return r;
}

// ---------------------------------------------------------------- M8
async function m8() {
  if (!PACK) { check('8.x', 'PACK_DIR is set', false, 'the pack tests need the pack folder'); return; }
  const src = readPack();
  const profile = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dh-profile-'));
  const r = await fresh({ profile }), { page } = r;
  const d0 = r.dialogs;
  const msg = await r.importPack();
  check('8.1', 'one Add pack action imports all 50 files with no per-file prompt and reports 50 imported and 0 failed',
    /\b50 imported, 0 failed\b/.test(msg) && r.dialogs === d0 && src.length === 50, { msg, dialogs: r.dialogs - d0, files: src.length });

  const cats = await page.evaluate(() => { go('library', { fresh: true }); return { tree: categories('pack').map(c => [c.name, c.charts.length]), heads: HEADS.map(h => h.name) }; });
  // What the Library shows under the Worship pack heading.
  await page.evaluate(() => { lib.h = HEADS.findIndex(h => h.id === 'pack'); lib.level = 'cats'; lib.c = 0; screenApi.library.render(); });
  const shown = await page.evaluate(() => [...document.querySelectorAll('#library .cat')].filter(x => x.getClientRects().length).map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  const want = Object.entries(REF.filesPerFolder).sort();
  check('8.2', 'the six folders are six Library categories with the pack\'s own titles: 10, 10, 6, 10, 10 and 4 charts',
    JSON.stringify(cats.tree.slice().sort()) === JSON.stringify(want) && cats.tree.map(c => c[1]).join() === '10,10,6,10,10,4' && want.every(([n]) => shown.some(t => t.includes(n))), { tree: cats.tree, shown });

  const charts = await page.evaluate(() => packCharts.map(c => ({ id: c.id, title: c.title, file: c.file, pack: c.pack, bpm: c.bpm, bars: c.bars, ts: c.ts, pulses: c.pulses, notes: c.notes.map(n => ({ p: n.p, pad: n.pad, art: n.art || '', v: n.v })) })));
  const bad = { count: [], map: [], tempo: [], vel: [], grid: [], merged: [], bars: [], moved: 0 };
  let hits = 0;
  for (const f of src) {
    const c = charts.find(x => x.pack === f.folder && x.file === f.title), ref = REF.files.find(x => x.folder === f.folder && x.title === f.title);
    const name = f.folder + '/' + f.title;
    if (!c || !ref) { bad.count.push(name + ' missing'); continue; }
    hits += c.notes.length;
    const byDrum = {};
    for (const n of c.notes) { const k = n.pad + (n.art === 'open' ? '-open' : ''); byDrum[k] = (byDrum[k] || 0) + 1; }
    if (JSON.stringify(Object.entries(byDrum).sort()) !== JSON.stringify(Object.entries(ref.hitsByDrum).sort())) bad.count.push(name);
    // 8.4 and 8.5: every note of the file is found in the chart on the right drum, at its place, at its volume.
    const pool = c.notes.map(n => Object.assign({ used: 0 }, n));
    const groups = new Map();
    for (const s of f.notes) { const k = s.tick + '|' + MAP[s.note]; (groups.get(k) || groups.set(k, []).get(k)).push(s); }
    let merges = 0;
    for (const [k, g] of groups) {
      const drum = MAP[g[0].note], pos = g[0].tick / f.ppq, loud = Math.max(...g.map(s => s.vel));
      const hit = pool.filter(n => !n.used && n.pad + (n.art === 'open' ? '-open' : '') === drum).sort((a, b) => Math.abs(a.p - pos) - Math.abs(b.p - pos))[0];
      if (!hit || Math.abs(hit.p - pos) > 1 / 12 + 1e-9) { bad.map.push(name + ' ' + k); continue; }
      hit.used = 1; bad.moved = Math.max(bad.moved, Math.round(Math.abs(hit.p - pos) * f.ppq));
      if (hit.v !== loud) bad.vel.push(name + ' ' + k);
      if (g.length > 1) { merges += g.length - 1; if (drum !== 'snare') bad.merged.push(name + ' ' + k); }
    }
    if (pool.some(n => !n.used)) bad.map.push(name + ' has notes the file does not');
    if (f.notes.length - c.notes.length !== merges) bad.merged.push(name + ' count');
    if (Math.abs(c.bpm - 60e6 / f.tempo) > 0.006) bad.tempo.push(name + ' ' + c.bpm + ' vs ' + 60e6 / f.tempo);
    // 8.6: a 16th, a 32nd or a triplet place (a 24th of a beat covers them all)
    for (const n of c.notes) if (Math.abs(n.p * 24 - Math.round(n.p * 24)) > 1e-6) bad.grid.push(name + ' ' + n.p);
    const seen = new Set(); for (const n of c.notes) { const k = n.pad + n.art + n.p; if (seen.has(k)) bad.merged.push(name + ' two on ' + k); seen.add(k); }
    // 8.7
    const last = Math.max(...c.notes.map(n => n.p));
    if (!Number.isInteger(c.bars) || c.bars !== ref.bars || last >= c.bars * c.pulses || c.ts !== '4/4' || c.pulses !== 4) bad.bars.push(name + ' ' + c.bars);
  }
  check('8.3', 'hits per drum match the M0 reference for every file, a doubled snare counted once (2,945 hits)', !bad.count.length && hits === REF.totalHits && hits === 2945, { hits, bad: bad.count });
  check('8.4', 'every note of every file is in its chart on the drum the map gives', !bad.map.length, { bad: bad.map.slice(0, 5), files: src.length });
  check('8.5', 'tempo and the volume of every note match the file', !bad.tempo.length && !bad.vel.length, { tempo: bad.tempo.slice(0, 3), vel: bad.vel.slice(0, 3) });
  check('8.6', 'every hit is on a 16th, 32nd or triplet place; nothing merged but a doubled snare, kept at the louder volume', !bad.grid.length && !bad.merged.length, { grid: bad.grid.slice(0, 3), merged: bad.merged.slice(0, 3), mostMovedTicks: bad.moved });
  // Looping with no gap: the pass length is a whole number of bars.
  const gap = await page.evaluate(() => packCharts.map(c => { const run = buildRun(c, { bpm: c.bpm, repeats: 2 }); const bar = 4 * 60000 / c.bpm; return Math.abs(run.passT[1] / bar - c.bars); }).reduce((a, b) => Math.max(a, b), 0));
  check('8.7', 'each chart is a whole number of bars and loops with no gap', !bad.bars.length && gap < 1e-6, { bad: bad.bars.slice(0, 3), gap });

  // 8.8
  const ids1 = await page.evaluate(() => packCharts.map(c => c.id).join());
  await r.importPack();
  const twice = await page.evaluate(() => ({ n: packCharts.length, ids: packCharts.map(c => c.id).join(), all: new Set(allCharts().map(c => c.id)).size === allCharts().length }));
  await page.reload(); await page.waitForFunction(() => typeof packCharts !== 'undefined' && screen === 'home');
  const afterReload = await page.evaluate(() => ({ n: packCharts.length, ids: packCharts.map(c => c.id).join(), notes: packCharts.reduce((a, c) => a + c.notes.length, 0) }));
  const backup = await page.evaluate(() => { let text = ''; const keep = download; download = (n, t) => { text = t; }; backupAll(); download = keep; return text; });
  await r.browser.close();
  // Browser restart: the browser is closed and a new one is started on the same stored data.
  const r2 = await fresh({ profile });
  const restart = await r2.page.evaluate(() => ({ n: packCharts.length, notes: packCharts.reduce((a, c) => a + c.notes.length, 0) }));
  await r2.browser.close();
  fs.rmSync(profile, { recursive: true, force: true });
  let restored = null;
  const r3 = await fresh();
  r3.page.on('dialog', () => {});
  restored = await r3.page.evaluate(text => { const d = JSON.parse(text); for (const k in d) localStorage.setItem(k, d[k]); return Object.keys(d); }, backup);
  await r3.page.reload(); await r3.page.waitForFunction(() => typeof packCharts !== 'undefined' && screen === 'home');
  const fromBackup = await r3.page.evaluate(() => ({ n: packCharts.length, notes: packCharts.reduce((a, c) => a + c.notes.length, 0) }));
  await r3.browser.close();
  check('8.8', 'the pack survives a reload and a browser restart, is in the backup file, and importing twice makes no duplicates',
    twice.n === 50 && twice.ids === ids1 && twice.all && afterReload.n === 50 && afterReload.notes === 2945 && restart && restart.n === 50 && restart.notes === 2945 && fromBackup.n === 50 && fromBackup.notes === 2945,
    { twice: twice.n, afterReload, restart, fromBackup, backupKeys: restored.length });

  // 8.9
  const texts = [fs.readFileSync(app, 'utf8')];
  const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else texts.push(fs.readFileSync(p, 'latin1')); } };
  walk(path.join(__dirname, '..', 'src'));
  const titles = [...new Set(src.map(f => f.title))];
  // A title of three words or more may not appear at all; a shorter one (two everyday words, such as the "Ghost Notes"
  // in a tutorial video's name) may not appear as a string of its own.
  const found = titles.filter(t => texts.some(x => t.split(/\s+/).length >= 3 ? x.includes(t) : ["'", '"', '`'].some(q => x.includes(q + t + q))));
  // A chart's notes as the app stores them would carry a run like "p":0,"pad":"kick"; a MIDI file kept as text would start TVRoZA (base64) or 4d546864 (hex).
  const data = texts.some(x => /"pad":"|TVRoZA|MThd\\x00|4d546864/i.test(x));
  check('8.9', 'the built app file and the source folder contain none of the pack: no chart titles, no stored notes, no MIDI file', !found.length && !data, { titlesFound: found.slice(0, 5), filesRead: texts.length });
}

// ---------------------------------------------------------------- M9
async function m9() {
  const r = await fresh(), { page } = r;
  if (PACK) await r.importPack();
  const packed = await page.evaluate(() => packCharts.length);
  // 9.1
  const defaults = await page.evaluate(() => { prefs.loop = 1; prefs.mode = 'perform'; savePrefs(); return packCharts.map(c => { openReady(c.id, { back: 'home' }); return document.querySelector('#rdOpts [data-row=loop] b span').textContent + '|' + document.querySelector('#rdOpts [data-row=mode] b span').textContent; }); });
  const builtIn = await page.evaluate(() => { openReady('g-verse', { back: 'home' }); const t = document.querySelector('#rdOpts [data-row=loop] b span').textContent; prefs.mode = 'practice'; savePrefs(); return t; });
  let loopRun = null;
  if (packed) {
    const id = await page.evaluate(() => packCharts.find(c => !isFill(c) && c.bars === 4).id);
    await page.evaluate(id => { openReady(id, { back: 'home' }); rd.loop = 2; rd.bpm = stepBpm(100); prefs.backing = 'off'; screenApi.ready.render(); window.RS = { tags: new Set(), stars: [] };
      RS.iv = setInterval(() => { if (!game) return; RS.tags.add(document.getElementById('passTag').textContent.split(' ')[0]); const s = [...document.querySelectorAll('#passStars .ps')].map(x => +x.dataset.stars).join(); if (RS.stars[RS.stars.length - 1] !== s) RS.stars.push(s); }, 30);
      RT.play((n, i, g) => !(n.rep === 1 && i % 3 === 0)); }, id);
    await r.key('Enter'); await r.toEnd();
    loopRun = await page.evaluate(() => { clearInterval(RS.iv); RT.stop(); return { tags: [...RS.tags], stars: RS.stars, passes: lastResult.passes, shown: [...document.querySelectorAll('#resPasses .ps')].map(x => +x.dataset.stars), reps: lastRun.reps, hudWords: 0 }; });
  }
  check('9.1', 'pack charts open in loop mode by default (built-in charts do not), with a pass counter and stars for each pass',
    packed > 0 && defaults.every(t => t === '4 times|Practice') && builtIn === 'Off' && loopRun && loopRun.tags.includes('1/2') && loopRun.tags.includes('2/2') && loopRun.stars.includes('5') && loopRun.passes.length === 2 && loopRun.passes[0] === 5 && loopRun.passes[1] < 5 && loopRun.shown.join() === loopRun.passes.join(),
    { packed, defaults: [...new Set(defaults)], builtIn, loopRun });

  // 9.2 and 9.3
  const fills = await page.evaluate(() => packCharts.filter(isFill).map(c => c.id));
  const shape = await page.evaluate(() => {
    const out = [], key = n => [Math.round(n.p * 48), n.pad, n.art || '', n.v].join(':');
    const grooves = grooveList();
    for (const f of packCharts.filter(isFill)) for (const gr of grooves) {
      prefs.fillGroove = gr.id; openReady(f.id, { back: 'home' }); rd.loop = 1; rd.bpm = stepBpm(100); startGame();
      const g = game, c = g.chart, pl = 4, bad = [];
      for (let b = 0; b < 3; b++) { const gb = b % gr.bars;
        const a = c.notes.filter(n => n.p >= b * pl - 1e-6 && n.p < (b + 1) * pl - 1e-6).map(n => key(Object.assign({}, n, { p: n.p - b * pl }))).sort().join();
        const w = gr.notes.filter(n => n.p >= gb * pl - 1e-6 && n.p < (gb + 1) * pl - 1e-6).map(n => key(Object.assign({}, n, { p: n.p - gb * pl }))).sort().join();
        if (a !== w) bad.push('bar ' + (b + 1)); }
      const fa = c.notes.filter(n => n.p >= 3 * pl - 1e-6 && n.p < (3 + f.bars) * pl - 1e-6).map(n => key(Object.assign({}, n, { p: n.p - 3 * pl }))).sort().join();
      if (fa !== f.notes.map(key).sort().join()) bad.push('fill');
      const tail = c.notes.filter(n => n.p >= (3 + f.bars) * pl - 1e-6);
      if (tail.length !== 1 || tail[0].pad !== 'crash1' || Math.abs(tail[0].p - (3 + f.bars) * pl) > 1e-9) bad.push('crash');
      // one tempo: every note sounds at its beat times the one beat length, and the beats are even
      const beat = 60000 / g.bpm;
      if (Math.abs(g.beatMs - beat) > 1e-6 || g.beats.some((b, i) => i && Math.abs(b.t - g.beats[i - 1].t - beat) > 1e-6)) bad.push('beats');
      const ts = g.notes.filter(n => !n.grace).map(n => n.t), ps = c.notes.filter(n => !n.grace).map(n => n.p * beat);
      if (ts.length !== ps.length || ts.some((t, i) => Math.abs(t - ps[i]) > 1e-3)) bad.push('times');
      if (g.bpm !== clampBpm(f, f.bpm)) bad.push('tempo ' + g.bpm);
      if (c.bars !== f.bars + 4 || Math.abs(g.end - (f.bars + 4) * 4 * beat) > 1e-3) bad.push('length');
      stopGame(false);
      if (bad.length) out.push(f.title + ' over ' + gr.title + ': ' + bad.join(', '));
    }
    const want = [...packCharts.filter(c => c.ts === '4/4' && !/fill/i.test(c.pack)), ...LESSONS.filter(c => c.ts === '4/4' && !/^Rudiments/.test(c.pack))].map(c => c.id);
    return { bad: out, grooves: grooves.length, fills: packCharts.filter(isFill).length, listOk: want.join() === grooves.map(c => c.id).join(), pack: grooves.filter(c => c.packed).length, builtIn: grooves.filter(c => !c.packed).length };
  });
  check('9.2', 'every fill plays as three bars of the groove, the fill, then one crash on beat one of the next bar', fills.length === 4 && !shape.bad.some(b => /bar|fill|crash|length/.test(b)), { fills: fills.length, combos: shape.fills * shape.grooves, bad: shape.bad.slice(0, 4) });
  // The Settings row reaches every groove by stepping, with keys only.
  await page.evaluate(() => { prefs.fillGroove = ''; savePrefs(); go('settings', { section: 'play' }); });
  const reach = await page.evaluate(async () => {
    const seen = new Set(), n = grooveList().length;
    const row = () => [...document.querySelectorAll('#setPane .row')].find(x => /Fill groove/.test(x.textContent));
    if (!row()) return { seen: 0, n };
    for (let i = 0; i < n; i++) { seen.add(fillGroove().id); row().querySelectorAll('button')[1].click(); }
    return { seen: seen.size, n, text: row().innerText.replace(/\s+/g, ' ') };
  });
  check('9.3', 'the groove under a fill can be any pack or built-in 4/4 groove (Settings, Play, Fill groove), and groove and fill play at one tempo',
    shape.listOk && shape.pack === 46 && shape.builtIn > 0 && reach.seen === reach.n && reach.n === shape.grooves && !shape.bad.length, { grooves: shape.grooves, pack: shape.pack, builtIn: shape.builtIn, reach, bad: shape.bad.slice(0, 4) });

  // 9.4 Listen first, started from Ready with the Info pad.
  await page.evaluate(() => {
    prefs.backing = 'off'; savePrefs(); openReady('g-chorus', { back: 'home' }); rd.loop = 1; rd.mode = 'practice'; rd.bpm = stepBpm(100); screenApi.ready.render(); padLockUntil = 0;
    window.LS = { snd: 0, log0: runLog.length, seen: [], star: [] };
    const d0 = drumSound; drumSound = function () { if (game && game.listen) LS.snd++; return d0.apply(this, arguments); };
    LS.iv = setInterval(() => { if (!game) return; const k = (game.listen ? 'listen' : 'play') + ':' + document.getElementById('passTag').textContent + ':' + game.score + ':' + document.getElementById('starMeter').hidden; if (LS.seen[LS.seen.length - 1] !== k) LS.seen.push(k); }, 20);
  });
  const legend = (await r.look()).legend.map(x => x.text);
  await r.pad('crash1');
  await page.waitForFunction(() => game && game.listen, null, { timeout: 3000 });
  const L = await page.evaluate(() => ({ notes: game.notes.length, end: game.end, reps: game.reps }));
  // The player hits along while listening: nothing may be scored.
  await page.evaluate(() => { const g = game; for (const n of g.notes.slice(0, 12)) window.__robot.send(0x99, mapping[n.pad][0], 100, g.start + n.t); });
  await page.waitForFunction(() => game && !game.listen, null, { timeout: 60000, polling: 20 });
  const after = await page.evaluate(() => ({ snd: LS.snd, logGrew: runLog.length - LS.log0, seen: LS.seen.slice(), lastRun: { listen: lastRun.listen, score: lastRun.score, streak: lastRun.best, extra: lastRun.extra, judged: lastRun.notes.filter(n => n.judged && n.judged !== 'listen').length }, countIn: game.countFrom < 0 && performance.now() - game.start < 0, score: game.score }));
  await page.evaluate(() => RT.play()); await r.toEnd();
  const fin = await page.evaluate(() => { clearInterval(LS.iv); RT.stop(); return { logGrew: runLog.length - LS.log0, pct: lastResult.pct, notes: lastRun.notes.length }; });
  check('9.4', 'Listen first (Info pad on Ready) plays the pattern once with sound and takes no score, then the scored run starts with its count-in',
    legend.some(t => /Listen/.test(t)) && after.snd === L.notes && L.notes > 0 && after.logGrew === 0 && after.lastRun.listen && after.lastRun.score === 0 && after.lastRun.streak === 0 && after.lastRun.judged === 0 && after.seen.every(k => !/^listen/.test(k) || k === 'listen:Listen:0:true') && after.countIn && fin.logGrew === 1 && fin.pct === 100 && fin.notes === L.notes,
    { legend, L, after: Object.assign({}, after, { seen: [...new Set(after.seen.map(k => k.split(':')[0] + ':' + k.split(':')[1]))] }), fin });

  // 9.5
  const diff = await page.evaluate(() => { const all = allCharts().map(c => ({ id: c.id, d: difficulty(c), pts: difficultyPoints(c) })); const lv = p => p < 3.2 ? 1 : p < 4.2 ? 2 : p < 5.4 ? 3 : p < 6.8 ? 4 : 5;
    return { n: all.length, bad: all.filter(x => ![1, 2, 3, 4, 5].includes(x.d) || x.d !== lv(x.pts)).map(x => x.id), spread: [1, 2, 3, 4, 5].map(k => all.filter(x => x.d === k).length), pack: packCharts.length,
      pips: (() => { go('library', { fresh: true }); return document.querySelectorAll('#library .pips').length; })() }; });
  check('9.5', 'every chart, built-in and pack, has a difficulty from 1 to 5 from the one formula', !diff.bad.length && diff.n > 80 && (!PACK || diff.pack === 50), diff);
  await r.browser.close();
}

// ---------------------------------------------------------------- M10
async function m10() {
  // No pack here: 10.5 says the builder works without it. The pack is added part way through.
  const r = await fresh(), { page } = r;
  const btn = name => page.evaluate(name => { const b = [...document.querySelectorAll('#setPane .f')].find(x => x.textContent.trim() === name); if (!b) return false; b.click(); return true; }, name);
  const row = label => page.evaluate(label => { const x = [...document.querySelectorAll('#setPane .row')].find(x => x.firstChild.textContent === label); return x ? x.querySelector('b span').textContent : null; }, label);
  const step = (label, dir) => page.evaluate(([label, dir]) => { const x = [...document.querySelectorAll('#setPane .row')].find(x => x.firstChild.textContent === label); x.querySelectorAll('button')[dir > 0 ? 1 : 0].click(); return x.isConnected; }, [label, dir]);
  const setRow = async (label, want, max = 120) => { for (let i = 0; i < max; i++) { if (await row(label) === want) return true; await step(label, 1); } return false; };
  const setNum = async (label, want) => { for (let i = 0; i < 80; i++) { const v = parseFloat(await row(label)); if (v === want) return true; await step(label, v < want ? 1 : -1); } return false; };
  const key = 'n => [Math.round(n.p * 48), n.pad, n.art || "", n.v, n.hand || "", n.grace ? n.lead : ""].join(":")';

  // 10.5 the three starter forms, with no pack in the browser
  await page.evaluate(() => go('settings', { section: 'songs' }));
  const starters = [];
  for (let i = 0; i < 3; i++) {
    await btn('Build a song');
    const names = await page.evaluate(() => STARTERS.map(s => s.name));
    const ok = await setRow('Start from', names[i]);
    await btn('Save song');
    starters.push(await page.evaluate(([i, ok]) => { const c = userCharts[userCharts.length - 1], f = STARTERS[i];
      return { name: f.name, picked: ok, bars: c.bars, wantBars: f.sections.reduce((a, s) => a + s.bars, 0), notes: c.notes.length, secs: c.sections.map(s => s.name).join() === f.sections.map(s => s.name).join(), bpm: c.bpm === f.bpm,
        builtIn: f.sections.every(s => LESSONS.some(l => l.id === s.block && l.ts === '4/4') && (!s.fill || FILLS.some(x => x.id === s.fill))), pack: packCharts.length }; }, [i, ok]));
  }
  check('10.5', 'three starter forms ship, use only built-in grooves and fills, and build into songs with no pack in the browser',
    starters.length === 3 && new Set(starters.map(s => s.name)).size === 3 && starters.every(s => s.picked && s.bars === s.wantBars && s.notes > 100 && s.secs && s.bpm && s.builtIn && s.pack === 0), starters);

  // 10.1 a 12-section song from grooves, builds and fills, made through the rows on screen
  if (PACK) { await r.importPack(); await page.evaluate(() => go('settings', { section: 'songs' })); }
  const kinds = await page.evaluate(() => blockKinds().map(k => ({ name: k.name, n: k.charts.length, first: k.charts[0].title })));
  await btn('Build a song');
  await setRow('Start from', 'Your own form');
  await step('Tempo', -1); await step('Tempo', -1);
  const tempo = parseFloat(await row('Tempo'));
  // Remove the starter's sections, then add twelve of our own.
  for (let i = 0; i < 12 && await page.evaluate(() => sb.sections.length) > 0; i++) { await page.evaluate(() => { sb.open = 0; refreshSettings(); }); await btn('Remove'); }
  const plan = [];
  for (let i = 0; i < 12; i++) {
    const k = kinds[i % kinds.length], bars = [4, 8, 2, 1, 6, 3, 8, 4, 5, 2, 16, 4][i], fill = i % 3 === 1;
    await btn('Add section');
    await setRow('Kind', k.name.split(/\s+/).slice(0, 4).join(' ') + (k.name.split(/\s+/).length > 4 ? '…' : ''));
    if (i % 2) await step('Block', 1);
    await setNum('Bars', bars);
    if (fill) await step('End with fill', i % 2 ? 1 : -1);
    plan.push(await page.evaluate(() => { const s = sb.sections[sb.open]; return { name: s.name, block: s.block, bars: s.bars, fill: s.fill }; }));
    await btn('Done');
  }
  const full = await page.evaluate(() => ({ n: sb.sections.length, add: [...document.querySelectorAll('#setPane .f')].some(x => x.textContent.trim() === 'Add section'), rows: [...document.querySelectorAll('#setPane .row')].length }));
  await btn('Save song');
  const built = await page.evaluate(new Function('plan', `const key = ${key};
    const c = userCharts[userCharts.length - 1], pl = 4, bad = []; let bar = 0;
    plan.forEach((s, i) => { const blk = blockById(s.block), fill = s.fill && blockById(s.fill);
      if (!c.sections[i] || c.sections[i].name !== s.name || c.sections[i].bar !== bar) bad.push('section ' + (i + 1));
      for (let b = 0; b < s.bars; b++) { const src = fill && b === s.bars - 1 ? fill : blk, sb2 = src === fill ? 0 : b % src.bars;
        const got = c.notes.filter(n => n.p >= (bar + b) * pl - 1e-6 && n.p < (bar + b + 1) * pl - 1e-6).map(n => key(Object.assign({}, n, { p: n.p - (bar + b) * pl }))).sort().join();
        const want = src.notes.filter(n => n.p >= sb2 * pl - 1e-6 && n.p < (sb2 + 1) * pl - 1e-6).map(n => key(Object.assign({}, n, { p: n.p - sb2 * pl }))).sort().join();
        if (got !== want) bad.push('section ' + (i + 1) + ' bar ' + (b + 1) + (src === fill ? ' (fill)' : '')); }
      bar += s.bars; });
    // one tempo
    const run = buildRun(c, { bpm: c.bpm, repeats: 1 }), beat = 60000 / c.bpm, plain = c.notes.filter(n => !n.grace);
    const even = run.beats.every((b, i) => !i || Math.abs(b.t - run.beats[i - 1].t - beat) < 1e-6), onBeat = run.notes.filter(n => !n.grace).every((n, i) => Math.abs(n.t - plain[i].p * beat) < 1e-3);
    return { id: c.id, title: c.title, bars: c.bars, wantBars: bar, secs: c.sections.length, bad, bpm: c.bpm, even, onBeat, tempoMap: !!c.tempo, blockBpms: [...new Set(plan.map(s => blockById(s.block).bpm))].length,
      kindsUsed: [...new Set(plan.map(s => blockKinds().find(k => k.charts.some(x => x.id === s.block)).name))].length, fills: plan.filter(s => s.fill).length, fillKinds: [...new Set(plan.filter(s => s.fill).map(s => s.fill))] };`), plan);
  check('10.1', 'a song form of 12 named sections is built on screen from grooves, builds and fills, each with its own bar count; a thirteenth cannot be added',
    full.n === 12 && !full.add && built.secs === 12 && built.bars === built.wantBars && new Set(plan.map(s => s.name)).size === 12 && built.kindsUsed >= (PACK ? 8 : 5) && !built.bad.some(b => !/fill/.test(b)), { full, bars: built.bars, kindsUsed: built.kindsUsed, kinds: kinds.length, bad: built.bad.slice(0, 4) });
  check('10.2', 'all blocks play at the song\'s tempo, whatever tempo they were written at', built.bpm === tempo && tempo > 40 && built.even && built.onBeat && !built.tempoMap && built.blockBpms > 3, { bpm: built.bpm, even: built.even, onBeat: built.onBeat, differentBlockTempos: built.blockBpms });
  check('10.3', 'End with fill puts the chosen fill in the place of the section\'s last bar, and only there', built.fills === 4 && !built.bad.length, { sectionsWithFill: built.fills, fillsUsed: built.fillKinds, bad: built.bad.slice(0, 4) });

  // 10.4 under My songs, plays and scores like any chart, and comes back from a MIDI file with the same notes
  const mine = await page.evaluate(id => { go('library', { fresh: true }); const pl = placeOf(chartById(id)); return { place: pl, inMine: categories('mine')[0].charts.some(c => c.id === id) }; }, built.id);
  const midi = await page.evaluate(new Function('id', `const key = ${key};
    const c = chartById(id), back = midiToChart(chartToMidi(c).buffer, 'Back');
    return { same: c.notes.map(key).join() === back.notes.map(key).join(), n: c.notes.length, back: back.notes.length, bars: back.bars === c.bars, secs: JSON.stringify(back.sections) === JSON.stringify(c.sections), bpm: back.bpm === c.bpm };`), built.id);
  await page.evaluate(id => { prefs.backing = 'off'; prefs.dyn = 0; openReady(id, { back: 'library' }); rd.loop = 1; rd.section = 'all'; rd.mode = 'practice'; rd.bpm = clampBpm(cur, cur.bpm * 1.3); screenApi.ready.render(); RT.play(); }, built.id);
  await r.key('Enter'); await r.toEnd();
  const played = await page.evaluate(() => { RT.stop(); const l = runLog[runLog.length - 1]; return { pct: lastResult.pct, stars: lastResult.stars, logged: l.id === lastResult.chart.id, secs: lastResult.secs.length, best: !!bestFor(l.id) }; });
  check('10.4', 'the built song is under My songs, plays and scores like any chart, and comes back from MIDI export and import with the same notes',
    mine.inMine && mine.place && mine.place.head === 'mine' && midi.same && midi.bars && midi.secs && midi.bpm && played.pct === 100 && played.logged && played.secs === 12 && played.best, { mine, midi, played });

  // 10.6 setlist, and practice by section
  await page.evaluate(() => go('settings', { section: 'songs' }));
  const inSet = await page.evaluate(id => { document.querySelector('#setPane [data-more="' + id + '"]').click(); const b = [...document.querySelectorAll('#setPane .f')].find(x => x.textContent.trim() === 'Add to setlist'); b.click();
    return { set: setData.items.includes(id), home: setItems().includes(id) }; }, built.id);
  const sec = await page.evaluate(id => { openReady(id, { back: 'settings', list: setData.items.slice() }); const names = [];
    for (let i = 0; i < 14; i++) { names.push(document.querySelector('#rdOpts [data-row=section] b span').textContent); changeChoice('section', 1); screenApi.ready.render(); }
    rd.section = 4; rd.loop = 2; rd.mode = 'practice'; rd.bpm = clampBpm(cur, cur.bpm); screenApi.ready.render(); startGame();
    const g = game, o = { names: [...new Set(names)].length, from: g.from, to: g.to, want: [cur.sections[4].bar, cur.sections[5].bar], reps: g.reps, range: g.rangeName, name: cur.sections[4].name }; stopGame(false); return o; }, built.id);
  check('10.6', 'a built song can be added to the setlist and practised one section at a time',
    inSet.set && inSet.home && sec.names === 13 && sec.from === sec.want[0] && sec.to === sec.want[1] && sec.reps === 2 && sec.range === sec.name, { inSet, sec });
  await r.browser.close();
}

// ---------------------------------------------------------------- M11 (the parts a script can check)
async function m11() {
  const r = await fresh(), { page } = r;
  if (PACK) await r.importPack();
  const tips = await page.evaluate(() => LESSONS.map(c => ({ id: c.id, ok: typeof c.tip === 'string' && c.tip.trim().split(/\s+/).length >= 1 && c.tip.trim().split(/\s+/).length <= 12 && c.tip.trim().length > 0, n: typeof c.tip === 'string' ? c.tip.trim().split(/\s+/).length : -1 })));
  // What the Info panel shows for each chart: one paragraph, the tip.
  const shownTips = await page.evaluate(() => { const bad = []; go('library', { fresh: true });
    for (const c of LESSONS) { const pl = placeOf(c), cat = categories(pl.head).find(x => x.id === pl.cat); lib.info = { chart: c, cat }; lib.k = 0; screenApi.library.renderInfo(); const ps = [...document.querySelectorAll('#libInfoBox p')]; if (ps.length !== 1 || ps[0].textContent !== c.tip) bad.push(c.id); }
    lib.info = null; return bad; });
  check('11.2', 'every built-in chart has exactly one tip of 12 words or fewer, and the Info panel shows it whole', tips.every(t => t.ok) && !shownTips.length && tips.length >= 83, { charts: tips.length, longest: Math.max(...tips.map(t => t.n)), bad: tips.filter(t => !t.ok).map(t => t.id), notShown: shownTips });

  const titles = await page.evaluate(async () => {
    const long = allCharts().filter(c => c.title.length > 28).map(c => c.title), wrapped = [];
    go('library', { fresh: true });
    for (let h = 0; h < HEADS.length; h++) for (let ci = 0; ci < categories(HEADS[h].id).length; ci++) {
      lib.h = h; lib.c = ci; lib.level = 'songs'; lib.top = 0;
      const n = libSongs().length;
      for (let i = 0; i < n; i++) { lib.s = i; screenApi.library.render();
        const row = document.querySelector('#library .song.focus'), ti = row && row.querySelector('.ti');
        if (!ti) { wrapped.push('no row ' + h + '/' + ci + '/' + i); continue; }
        const lh = parseFloat(getComputedStyle(ti).lineHeight) || parseFloat(getComputedStyle(ti).fontSize) * 1.3;
        if (ti.scrollWidth > ti.clientWidth + 1 || ti.getBoundingClientRect().height > lh * 1.6 || /…$/.test(ti.textContent) && !/…$/.test(libSongs()[i].title)) wrapped.push(ti.textContent); }
    }
    return { n: allCharts().length, long, wrapped };
  });
  check('11.3', 'every chart title is 28 characters or fewer and fits its Library row on one line, also when focused', !titles.long.length && !titles.wrapped.length && titles.n >= 83, titles);

  const VID = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'video-titles.json'), 'utf8')).videos;
  const vids = await page.evaluate(() => [...new Map(LESSONS.flatMap(c => c.video || []).concat(PACKS.flatMap(p => p.videos || [])).map(v => [v[2], v])).values()]);
  const yt = vids.filter(v => /youtube\.com\/watch\?v=/.test(v[2])), other = vids.filter(v => !/youtube\.com\/watch\?v=/.test(v[2]));
  const wrong = yt.filter(v => { const id = v[2].split('v=')[1], w = VID[id]; return !w || w[0] !== v[0] || w[1] !== v[1]; }).map(v => v[2]);
  check('11.4', 'every tutorial video\'s title and channel in the game are the ones YouTube gave on 17 November 2026 (rig/fixtures/video-titles.json); the one link that is not a video is the PAS rudiment page',
    !wrong.length && yt.length === Object.keys(VID).length && other.length === 1 && /pas\.org/.test(other[0][2]), { videos: yt.length, wrong, notVideos: other.map(v => v[2]) });

  const trip = await page.evaluate(() => {
    const key = n => [n.pad, n.art || '', n.v, n.hand || '', n.grace ? n.lead : ''].join(':'), bad = [];
    for (const c of LESSONS) {
      try {
        const back = midiToChart(chartToMidi(c).buffer, c.title);
        const ok = back.notes.length === c.notes.length && c.notes.every((n, i) => key(n) === key(back.notes[i]) && Math.abs(n.p - back.notes[i].p) < 1e-6) && back.bars === c.bars && back.ts === c.ts && Math.abs(back.bpm - c.bpm) < 0.01 && JSON.stringify(back.sections) === JSON.stringify(c.sections) && back.pulses === c.pulses;
        if (!ok) bad.push(c.id);
        if (!(c.bars >= 1 && c.notes.length && c.sections.length && c.sections[0].bar === 0 && c.notes.every(n => n.p >= 0 && n.p < c.bars * c.pulses && n.v >= 1 && n.v <= 127))) bad.push(c.id + ' shape');
      } catch (e) { bad.push(c.id + ' ' + e.message); }
    }
    return { n: LESSONS.length, bad };
  });
  check('11.5', 'every built-in chart builds with no error and comes back from MIDI export and import the same (notes, sticking, grace notes, sections, length, tempo)', !trip.bad.length && trip.n >= 83 && !r.errors.length, { charts: trip.n, bad: trip.bad.slice(0, 8), pageErrors: r.errors.slice(0, 3) });
  await r.browser.close();
}

(async () => {
  const phases = { m8, m9, m10, m11 };
  for (const k of Object.keys(phases)) if (!only || only.includes(k)) { try { await phases[k](); } catch (e) { check(k, 'phase ran to the end', false, String(e && e.stack || e).slice(0, 600)); } }
  console.log(`\n${W} x ${H}: ${rows.length - fails} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
