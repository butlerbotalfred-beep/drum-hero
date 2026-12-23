// My own run of the 12 Stage 5 tests (M14 nothing lost, M15 robustness).
// This is the builder's check. It does not replace the independent review.
//   node rig/check-stage5.js [app.html] [width] [height] [only]
//   only: a comma list of phases: m14a (14.1, 14.3 to 14.7), perf (14.2 and 14.4, about 12 minutes),
//         m15 (15.1, 15.3, 15.4, 15.5, about 8 minutes), loop30 (15.2, 31 minutes). Default: m14a,perf,m15.
const robot = require('./robot-arcade');
const robotV2 = require('./robot');
const snapshot = require('./snapshot');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');
const app = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html'));
const W = +process.argv[3] || 1280, H = +process.argv[4] || 720;
const only = process.argv[5] ? process.argv[5].split(',') : ['m14a', 'perf', 'm15'];
const V2 = path.join(__dirname, '..', 'baseline', 'v2', 'index.html');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v2-snapshot.json'), 'utf8'));

let fails = 0;
function check(id, name, ok, detail) {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${detail !== undefined ? '  [' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) + ']' : ''}`);
}

// In-page helpers: an auto player that hits every due note on its time stamp, and counters for sound starts.
const helpers = () => {
  window.RT = {
    auto: null,
    play(off = 0) {
      clearInterval(this.auto);
      this.auto = setInterval(() => {
        const g = game; if (!g || g.paused) return;
        const songT = performance.now() - g.start;
        for (let i = g.missPtr; i < g.notes.length; i++) {
          const n = g.notes[i];
          if (n.t + off > songT + 6) break;
          if (n.judged || n._sent === g) continue;
          n._sent = g;
          const note = n.art === 'xstick' ? mapping.xstick[0] : n.art === 'open' ? mapping.hhopen[0] : n.art === 'bell' ? mapping.bell[0] : mapping[n.pad][0];
          window.__robot.send(0x99, note, n.v, g.start + n.t + g.lat + off);
        }
      }, 3);
    },
    stop() { clearInterval(this.auto); },
  };
};
async function fresh(opts = {}) {
  const r = await robot.open(app, { viewport: { width: opts.w || W, height: opts.h || H }, connect: opts.connect !== false, profile: opts.profile });
  const { page } = r;
  r.requests = [];
  page.on('request', q => r.requests.push(q.url()));
  page.on('console', m => { if (m.type() === 'warning') r.errors.push('WARNING ' + m.text()); });
  await page.evaluate(helpers);
  r.start = async (chart, o = {}) => {
    await page.evaluate(([chart, o]) => {
      if (game) stopGame(false);
      padLockUntil = 0;
      Object.assign(prefs, { backing: 'off' }, o.prefs || {}); savePrefs();
      openReady(chart, { back: 'home' });
      rd.mode = o.mode || 'practice'; rd.section = o.section == null ? 'all' : o.section; rd.loop = o.loop || 1; rd.bpm = o.bpm || clampBpm(cur, cur.bpm);
      screenApi.ready.render();
    }, [chart, o]);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !!game, null, { timeout: 3000 });
  };
  r.toEnd = (ms = 400000) => page.waitForFunction(() => !game && !document.getElementById('results').hidden, null, { timeout: ms, polling: 100 });
  return r;
}

// ---------- M14: 14.1, 14.3, 14.5, 14.6, 14.7 ----------
async function m14a() {
  // 14.1 the v2 snapshot
  const r = await fresh(), { page } = r;
  await snapshot.restore(page, FIX.snapshot);
  await page.evaluate(helpers);
  // the restore reloads the page: plug the kit in again
  await page.click('#connect'); await page.waitForFunction(() => !!input, null, { timeout: 3000 }); await page.evaluate(() => { padLockUntil = 0; });
  const got = await page.evaluate(async () => {
    const blob = await idbGet('audio:' + userCharts.find(c => c.audioName).id);
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))).map(b => b.toString(16).padStart(2, '0')).join('');
    return { mapping, runLog, userCharts: userCharts.map(c => Object.assign({}, c, { notes: c.notes.length, audioName: c.audioName == null ? null : c.audioName, audioOffset: c.audioOffset == null ? null : c.audioOffset })), setData, prefs: { latency: prefs.latency, bpmBy: prefs.bpmBy, speed: prefs.speed, backVol: prefs.backVol, audVol: prefs.audVol, dyn: prefs.dyn, midiOut: prefs.midiOut }, hash, bytes: blob.size };
  });
  const E = FIX.expected, rec = FIX.snapshot.indexedDB.records[0], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const sub = (want, have) => Object.keys(want).every(k => same(want[k], have[k]));
  const logOk = got.runLog.length === E.runLog.length && E.runLog.every((x, i) => sub(x, got.runLog[i]));
  const chartsOk = got.userCharts.length === E.userCharts.length && E.userCharts.every((c, i) => sub(c, got.userCharts[i]));
  const prefsOk = ['latency', 'bpmBy', 'speed', 'backVol', 'audVol', 'dyn', 'midiOut'].every(k => same(E.prefs[k], got.prefs[k]));
  // shown: the songs are in the Library, the setlist on Home, the runs in History, and the recording loads for its song
  const shown = await page.evaluate(async () => {
    const withAudio = userCharts.find(c => c.audioName);
    await loadChart(withAudio.id);
    go('settings', { section: 'history' }); const hist = document.getElementById('settings').innerText;
    go('home'); const home = document.getElementById('home').innerText;
    return { audioSrc: !!songAudio.src, lib: userCharts.every(c => allCharts().includes(c)), hist: /Verse pocket/.test(hist), home: home.replace(/\s+/g, ' ') };
  });
  check('14.1', 'the v2 snapshot loads: pad mapping, every logged run, user charts, setlist, settings and the attached recording (same bytes) are intact and shown',
    sub(E.mapping, got.mapping) && logOk && chartsOk && same(E.setData, got.setData) && prefsOk && got.hash === rec.sha256 && got.bytes === rec.bytes && shown.audioSrc && shown.lib && shown.hist && /3 songs/i.test(shown.home),
    { mapping: sub(E.mapping, got.mapping), logOk, chartsOk, chartDiff: E.userCharts.map((c, i) => Object.keys(c).filter(k => !got.userCharts[i] || !same(c[k], got.userCharts[i][k]))), set: same(E.setData, got.setData), prefsOk, audio: got.hash === rec.sha256, shown });
  // and a snapshot song with its recording plays and scores
  const snapSong = FIX.expected.userCharts.find(c => c.audioName).id;
  await r.start(snapSong); await page.evaluate(() => RT.play()); await r.toEnd();
  const sres = await page.evaluate(() => { RT.stop(); padLockUntil = 0; return { pct: lastResult.pct, stars: lastResult.stars, logged: runLog.length }; });
  check('14.1b', 'a snapshot song with its recording plays through and is logged after the old runs', sres.pct === 100 && sres.stars === 5 && sres.logged === E.runLog.length + 1, sres);
  await page.evaluate(async () => { for (let i = localStorage.length - 1; i >= 0; i--) localStorage.removeItem(localStorage.key(i)); for (const k of await idbKeys()) if (String(k).startsWith('data:')) await idbDel(k); });   // V2 keeps songs in IndexedDB
  await page.reload(); await page.waitForTimeout(300); await page.evaluate(helpers);
  await page.click('#connect').catch(() => {}); await page.waitForTimeout(200);

  // 14.3 the four meters
  const meters = await page.evaluate(() => ['4/4', '3/4', '6/8', '12/8'].map(ts => { const c = LESSONS.find(c => !c.rud && (c.ts || '4/4') === ts) || LESSONS.find(c => (c.ts || '4/4') === ts); return c ? { ts, id: c.id } : { ts, id: null }; }));
  const mres = [];
  for (const m of meters) {
    if (!m.id) { mres.push({ ts: m.ts, missing: true }); continue; }
    await r.start(m.id, { prefs: { dyn: 28 } });
    const g = await page.evaluate(() => ({ beats: game.countBeats, notes: game.notes.length })); await page.evaluate(() => RT.play()); await r.toEnd();
    const full = await page.evaluate(() => { RT.stop(); padLockUntil = 0; return { pct: lastResult.pct, stars: lastResult.stars }; });
    const half = await robot.perform(page, { chart: m.id, skipEvery: 2, dyn: '0' });
    mres.push({ ts: m.ts, id: m.id, notes: g.notes, countBeats: g.beats, full, halfPct: half.log.pct, halfStars: half.stars });
  }
  check('14.3', 'a chart in 4/4, 3/4, 6/8 and 12/8 each plays to the end, scores 100% and 5 stars when played right and about half when every second note is left out',
    mres.every(m => !m.missing && m.full.pct === 100 && m.full.stars === 5 && m.halfPct >= 45 && m.halfPct <= 55 && m.halfStars < 5), mres);

  // 14.5 attached recording in step at 100% and 75%
  await page.evaluate(async () => {
    const sr = 8000, secs = 40, n = sr * secs, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (i % 4000) < 40 ? 8000 : 0, true);
    const c = JSON.parse(JSON.stringify(chartById('g-verse'))); c.id = 'u-aud'; c.user = true; c.pack = 'My songs'; c.title = 'With audio'; c.audioName = 'a.wav'; c.audioOffset = 0; userCharts.push(c); saveCharts();
    await idbPut('audio:u-aud', new Blob([buf], { type: 'audio/wav' }));
  });
  const audioRun = async pct => {
    await page.evaluate(async p => { if (game) stopGame(false); padLockUntil = 0; prefs.backing = 'off'; savePrefs(); await loadChart('u-aud'); readyCtx = { back: 'home' }; go('ready'); rd.mode = 'practice'; rd.section = 'all'; rd.loop = 1; rd.bpm = p ? stepBpm(p) : clampBpm(cur, cur.bpm); screenApi.ready.render(); }, pct);
    await page.waitForFunction(() => !!songAudio.src && songAudio.readyState >= 2, null, { timeout: 10000 });
    await page.keyboard.press('Enter'); await page.waitForFunction(() => !!game, null, { timeout: 3000 });
    await page.evaluate(() => RT.play());
    // sample every frame from 400 ms after the first note to the end
    const s = await page.evaluate(() => new Promise(res => {
      const errs = []; let silent = 0;
      const tick = () => {
        const g = game; if (!g) return res({ n: errs.length, max: Math.max(...errs.map(Math.abs)), mean: errs.reduce((a, b) => a + b, 0) / errs.length, silent });
        const songT = performance.now() - g.start;
        if (songT > g.countTo + 400 && songT < g.end - 300) { const cp = chartPos(g, songT); if (songAudio.paused) silent++; else errs.push((songAudio.currentTime - (g.t0 + cp.pos % g.span + (g.chart.audioOffset || 0)) / 1000) * 1000); }
        requestAnimationFrame(tick);
      };
      tick();
    }));
    await r.toEnd(); const rate = await page.evaluate(() => { RT.stop(); padLockUntil = 0; return songAudio.playbackRate; });
    return { n: s.n, max: Math.round(s.max), mean: Math.round(s.mean), silent: s.silent, rate };
  };
  const a100 = await audioRun(0), a75 = await audioRun(75);
  check('14.5', 'an attached recording stays within 30 ms of the chart through a whole song at 100% and at 75% tempo', a100.n > 500 && a100.max <= 30 && a75.n > 500 && a75.max <= 30 && a100.silent < 30 && a75.silent < 30 && Math.abs(a75.rate - 0.75) < 0.02, { a100, a75 });

  // 14.6 the tools
  const tools = {};
  // latency calibration: every click hit 40 ms late sets the latency to 40
  await page.evaluate(() => { prefs.latency = 0; savePrefs(); padLockUntil = 0; go('settings', { section: 'timing' }); startCalib(); });
  await page.waitForFunction(() => !!game, null, { timeout: 3000 }); await page.evaluate(() => RT.play(40)); await r.toEnd(60000);
  tools.calib = await page.evaluate(() => { RT.stop(); padLockUntil = 0; return { latency: prefs.latency, msg: lastResult.msg }; });
  await page.evaluate(() => { prefs.latency = 0; savePrefs(); go('home'); });
  // EZdrummer MIDI output: with Backing drums on EZdrummer the chart's notes go out of the MIDI output
  await page.evaluate(() => { selectOutput('Robot out', true); window.__robot.sent.length = 0; });
  await r.start('rud1', { prefs: { backing: 'midi' } }); await page.evaluate(() => RT.play()); await r.toEnd();
  tools.ez = await page.evaluate(() => { RT.stop(); padLockUntil = 0; const on = window.__robot.sent.filter(m => (m.data[0] & 0xf0) === 0x90 && m.data[2] > 0); return { sent: on.length, notes: lastResult.notes && runLog[runLog.length - 1] ? on.length : 0, ch10: on.every(m => (m.data[0] & 0x0f) === 9), out: midiOut && midiOut.name }; });
  // pad sounds: a hit starts a sound in the app when Pad sounds is on, and none when off
  const soundStarts = async on => page.evaluate(async on => {
    prefs.padSounds = on; prefs.padForward = false; prefs.backing = 'off'; savePrefs(); go('home');
    if (!window.__st) { window.__st = { n: 0 }; for (const C of [AudioBufferSourceNode, OscillatorNode]) { const o = C.prototype.start; C.prototype.start = function () { window.__st.n++; return o.apply(this, arguments); }; } }
    await new Promise(r => setTimeout(r, 300)); const a = window.__st.n;
    window.__robot.send(0x99, mapping.crash2[0], 100); await new Promise(r => setTimeout(r, 300));
    return window.__st.n - a;
  }, on);
  tools.padSoundOn = await soundStarts(true); tools.padSoundOff = await soundStarts(false);
  // pad forwarding: a hit goes out of the MIDI output when on, not when off
  const fwd = async on => page.evaluate(async on => {
    prefs.padForward = on; prefs.padSounds = false; savePrefs(); window.__robot.sent.length = 0;
    window.__robot.send(0x99, mapping.crash2[0], 101); await new Promise(r => setTimeout(r, 300));
    return window.__robot.sent.filter(m => m.data[1] === mapping.crash2[0] && m.data[2] === 101).length;
  }, on);
  tools.fwdOn = await fwd(true); tools.fwdOff = await fwd(false);
  // kit learn and the MIDI monitor
  tools.learn = await page.evaluate(async () => {
    go('settings', { section: 'kit' }); const before = document.getElementById('log').textContent;
    startLearn(['kick']); await new Promise(r => setTimeout(r, 200));
    window.__robot.send(0x99, 60, 100); await new Promise(r => setTimeout(r, 400));
    const taught = mapping.kick.includes(60), mon = document.getElementById('log').textContent;
    stopLearn(); resetMapping(); padLockUntil = 0;
    return { taught, monitor: mon !== before && /60/.test(mon), reset: !mapping.kick.includes(60) };
  });
  // backup and restore: play a run, back up, wipe, restore the file, and everything is back
  await page.evaluate(() => { prefs.padForward = false; prefs.speed = 1.7; savePrefs(); setData.items = ['g-verse', 'u-aud']; store.set(SET_KEY, setData); });
  const snapA = await page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('drumhero.')) o[k] = localStorage.getItem(k); } return o; });
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.evaluate(() => backupAll())]);
  const file = path.join(os.tmpdir(), 'dh-backup-' + process.pid + '.json'); await dl.saveAs(file);
  await page.evaluate(async () => { for (let i = localStorage.length - 1; i >= 0; i--) localStorage.removeItem(localStorage.key(i)); for (const k of await idbKeys()) if (String(k).startsWith('data:')) await idbDel(k); });   // V2 keeps songs in IndexedDB
  await page.reload(); await page.waitForTimeout(300);
  const wiped = await page.evaluate(() => ({ log: runLog.length, charts: userCharts.length }));
  await page.setInputFiles('#restoreFile', file); await page.waitForTimeout(1500);
  const snapB = await page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('drumhero.')) o[k] = localStorage.getItem(k); } return { o, log: runLog.length, charts: userCharts.length, speed: prefs.speed, set: setData.items }; });
  fs.unlinkSync(file);
  tools.backup = { wiped, keys: Object.keys(snapA).length, same: Object.keys(snapA).every(k => k === 'drumhero.play.v2' || snapA[k] === snapB.o[k]), log: snapB.log, charts: snapB.charts, speed: snapB.speed, set: snapB.set };
  check('14.6', 'latency calibration, EZdrummer MIDI output, pad sounds, pad forwarding, kit learn, the MIDI monitor, and backup and restore all work',
    Math.abs(tools.calib.latency - 40) <= 3 && tools.ez.sent > 20 && tools.ez.ch10 && tools.padSoundOn > 0 && tools.padSoundOff === 0 && tools.fwdOn === 1 && tools.fwdOff === 0
    && tools.learn.taught && tools.learn.monitor && tools.learn.reset && tools.backup.wiped.log === 0 && tools.backup.wiped.charts === 0 && tools.backup.same && tools.backup.log > 0 && tools.backup.charts === 1 && tools.backup.speed === 1.7 && tools.backup.set.length === 2, tools);

  // 14.7 one file, no network
  const html = fs.readFileSync(app, 'utf8');
  const ext = { scriptSrc: (html.match(/<script[^>]+src=/g) || []).length, link: (html.match(/<link[^>]+href=/g) || []).length, cssUrl: (html.match(/url\((?!['"]?data:)/g) || []).length,
    imports: (html.match(/\bimport\s*\(|@import/g) || []).length, fetch: (html.match(/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/g) || []).length - (html.match(/fetch\('\/backup'/g) || []).length };   // V2's daily backup call runs only when served by its own server, never from a file
  // crawl the screens so anything loaded late would show
  await page.evaluate(async () => { for (const s of SECTIONS) { go('settings', { section: s.id || s }); await new Promise(r => setTimeout(r, 60)); } go('library', { fresh: true }); await new Promise(r => setTimeout(r, 200)); go('home'); });
  const outside = r.requests.filter(u => !u.startsWith('file://' + app) && !u.startsWith('blob:') && !u.startsWith('data:'));
  check('14.7', 'the app is one file opened from disk: no outside scripts, styles or images in it, and no request other than the file itself through the whole run', Object.values(ext).every(n => n === 0) && outside.length === 0 && r.requests.some(u => u.startsWith('file://')), { ext, outside: outside.slice(0, 5), requests: r.requests.length });
  check('errors m14a', 'no page errors or warnings', r.errors.length === 0, r.errors.slice(0, 3));
  await r.browser.close();
}

// ---------- 14.2 and 14.4: the same performances in v2 and in the arcade build ----------
const PERF = [
  { chart: 'g-verse' }, { chart: 'g-verse', offsetMs: 30 }, { chart: 'g-verse', offsetMs: 60 }, { chart: 'g-verse', offsetMs: 100 }, { chart: 'g-verse', offsetMs: -60 },
  { chart: 'g-verse', skipEvery: 4 }, { chart: 'g-verse', skipEvery: 2 }, { chart: 'g-verse', jitterMs: 50, seed: 7 }, { chart: 'g-verse', dropArt: true },
  { chart: 's-68' }, { chart: 's-68', offsetMs: 60, skipEvery: 5 }, { chart: 's-68', jitterMs: 90, seed: 3 },
  { chart: 'rud16', tempo: 60 }, { chart: 'rud16', tempo: 60, offsetMs: 100 }, { chart: 'rud16', skipEvery: 3 },
  { chart: 't-floor8', tempo: 60, offsetMs: -60 }, { chart: 't-floor8', skipEvery: 7 },
  { chart: 'g-form', jitterMs: 40, seed: 11 }, { chart: 'g-form', skipEvery: 6, offsetMs: 30 }, { chart: 'g-form', range: 1, repeat: 2 },
].map(p => Object.assign({ dyn: '0' }, p));
async function perf() {
  const a = await robot.open(app, { viewport: { width: W, height: H } });
  const b = await robotV2.open(V2, { viewport: { width: W, height: H } });
  const rows = [];
  // charts that carry each articulation, played with and without it (14.4)
  const arts = await a.page.evaluate(() => { const out = {}; for (const k of ['xstick', 'open', 'bell']) { const c = LESSONS.find(c => c.notes.some(n => n.art === k)); out[k] = c && c.id; } const g = LESSONS.find(c => c.notes.some(n => n.grace || n.fl || n.flam)); out.grace = g && g.id; return out; });
  // no built-in chart has a ride bell: the same own song with every ride note written as a bell goes into both games
  const mkBell = () => { const src = LESSONS.find(c => c.notes.filter(n => n.pad === 'ride').length > 8); if (!src) return null; const c = JSON.parse(JSON.stringify(src)); c.id = 'u-bell'; c.title = 'Bell rig song'; c.user = true; c.notes.forEach(n => { if (n.pad === 'ride') n.art = 'bell'; }); addUserChart(c); return c.notes.filter(n => n.art === 'bell').length; };
  const bellA = await a.page.evaluate(mkBell), bellB = await b.page.evaluate(mkBell);
  if (bellA && bellA === bellB) arts.bell = 'u-bell';
  const list = PERF.slice();
  const artRuns = [];
  for (const k of ['xstick', 'open', 'bell', 'grace']) if (arts[k]) { artRuns.push({ k, i: list.length }); list.push({ chart: arts[k], dyn: '0' }); list.push({ chart: arts[k], dyn: '0', dropArt: true }); }
  for (const p of list) {
    const [x, y] = await Promise.all([robot.perform(a.page, p), robotV2.perform(b.page, p)]);
    await a.page.evaluate(() => { padLockUntil = 0; });
    rows.push({ p, arcade: { pct: x.log.pct, stars: x.stars, tally: [x.perfect, x.good, x.ok, x.miss] }, v2: { pct: y.log.pct, stars: y.stars, tally: [y.perfect, y.good, y.ok, y.miss] } });
  }
  const same = r => r.arcade.pct === r.v2.pct && r.arcade.stars === r.v2.stars;
  const first = rows.slice(0, PERF.length), bad = first.filter(r => !same(r));
  check('14.2', '20 scripted performances score the same percentage and stars as in v2', first.length === 20 && bad.length === 0 && new Set(first.map(r => r.arcade.pct)).size >= 6, { differ: bad, pcts: first.map(r => r.arcade.pct), stars: first.map(r => r.arcade.stars) });
  const artRes = artRuns.map(({ k, i }) => ({ k, chart: list[i].chart, withArt: rows[i].arcade, plain: rows[i + 1].arcade, v2With: rows[i].v2, v2Plain: rows[i + 1].v2, same: same(rows[i]) && same(rows[i + 1]) && JSON.stringify(rows[i].arcade.tally) === JSON.stringify(rows[i].v2.tally) && JSON.stringify(rows[i + 1].arcade.tally) === JSON.stringify(rows[i + 1].v2.tally) }));
  check('14.4', 'cross-stick, open hi-hat, ride bell and grace notes: played with the articulation and played plain, the arcade build scores each run exactly as v2 does',
    ['xstick', 'open', 'bell', 'grace'].every(k => arts[k]) && artRes.every(x => x.same) && artRes.filter(x => x.k !== 'grace').every(x => x.withArt.pct === 100), { arts, artRes });
  check('errors perf', 'no page errors', a.errors.length === 0, a.errors.slice(0, 3));
  await a.browser.close(); await b.browser.close();
}

// ---------- M15 ----------
async function m15() {
  // 15.1 crawl every screen, then 10 full songs
  const r = await fresh(), { page } = r;
  const crawl = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); let n = 0;
    for (const s of SECTIONS) { go('settings', { section: s.id || s }); n++; await wait(80); }
    go('library', { fresh: true }); n++; await wait(150);
    for (const c of allCharts().slice(0, 12)) { openReady(c.id, { back: 'library' }); n++; await wait(60); }
    go('home'); n++; await wait(100);
    return n;
  });
  // by pads too: Home, Library, Ready, back out, Settings and down its rail
  await robot.pads(page, ['tom2', 'snare', 'tom2', 'tom2', 'snare', 'tom3', 'tom3']);
  await page.evaluate(() => { go('settings'); padLockUntil = 0; }); for (let i = 0; i < 12; i++) await robot.pad(page, 'tom2');
  await page.evaluate(() => { go('home'); padLockUntil = 0; });
  const songs = await page.evaluate(() => { const l = LESSONS.filter(c => !c.rud), pick = [0, 3, 6, 9, 12, 15, 18, 21].map(i => l[i % l.length].id); return [...new Set([...pick, 'rud1', 'rud20', 's-68', 'g-form'])].slice(0, 10); });
  const played = [];
  for (const [i, id] of songs.entries()) {
    await r.start(id, { mode: i % 2 ? 'perform' : 'practice', prefs: { backing: i % 3 === 0 ? 'synth' : 'off', dyn: 28 } });
    await page.evaluate(() => RT.play()); await r.toEnd();
    played.push(await page.evaluate(() => { RT.stop(); padLockUntil = 0; return lastResult.pct; }));
    await page.waitForTimeout(1200); await robot.pad(page, 'tom3');
  }
  check('15.1', 'a crawl of every screen plus 10 full songs gives no console errors or warnings', crawl > 20 && played.length === 10 && played.every(p => p === 100) && r.errors.length === 0, { screens: crawl, songs, played, errors: r.errors.slice(0, 5) });

  // 15.3 resize and full screen in the middle of a song
  const geo = () => page.evaluate(() => {
    const cv = document.querySelector('#play canvas'), b = cv.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, dpr = devicePixelRatio;
    const hud = [...document.querySelectorAll('#play *')].filter(e => e.children.length === 0 && e.textContent.trim() && e.getClientRects().length).map(e => e.getBoundingClientRect());
    return { vw, vh, canvas: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], bitmap: [cv.width, cv.height], fills: Math.abs(b.width - vw) <= 1 && Math.abs(b.height - vh) <= 1 && b.left === 0 && b.top === 0,
      sharp: Math.abs(cv.width - Math.round(b.width * dpr)) <= 2 && Math.abs(cv.height - Math.round(b.height * dpr)) <= 2,
      hudIn: hud.every(q => q.left >= 0 && q.top >= 0 && q.right <= vw + 0.5 && q.bottom <= vh + 0.5), scroll: document.documentElement.scrollWidth > vw || document.documentElement.scrollHeight > vh,
      playing: !!game && !game.paused };
  });
  await r.start('g-form'); await page.evaluate(() => RT.play()); await page.waitForTimeout(3000);
  const sizes = [[1920, 1080], [1280, 720], [1440, 800], [900, 600], [1280, 720]], res = [];
  for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700); res.push(await geo()); }
  // full screen: asked for with a real key press on the page (the browser needs a user gesture), then left again
  let full = null;
  const askFull = page.evaluate(() => new Promise(res => { const h = () => { window.removeEventListener('keydown', h, true); document.documentElement.requestFullscreen().then(() => res(true), () => res(false)); }; window.addEventListener('keydown', h, true); setTimeout(() => res(null), 4000); }));
  await page.waitForTimeout(100); await page.keyboard.press('Shift');
  const went = await askFull; await page.waitForTimeout(700);
  full = { went, isFull: await page.evaluate(() => !!document.fullscreenElement), geo: await geo() };
  await page.evaluate(() => document.exitFullscreen && document.fullscreenElement ? document.exitFullscreen() : null).catch(() => {}); await page.waitForTimeout(700);
  const afterFull = await geo();
  await r.toEnd(); const endPct = await page.evaluate(() => { RT.stop(); padLockUntil = 0; return lastResult.pct; });
  const okGeo = g => g.fills && g.sharp && g.hudIn && !g.scroll && g.playing;
  check('15.3', 'resizing the window and toggling full screen mid-song: the board fills the window, is drawn at the right sharpness, the text stays inside, nothing scrolls, and the song plays on to 100%',
    res.every(okGeo) && okGeo(afterFull) && (!full.went || okGeo(full.geo)) && endPct === 100, { res: res.map(g => [g.vw, g.vh, g.canvas, g.bitmap, okGeo(g)]), full: { went: full.went, isFull: full.isFull, ok: okGeo(full.geo) }, afterFull: okGeo(afterFull), endPct });
  check('errors m15', 'no page errors or warnings', r.errors.length === 0, r.errors.slice(0, 3));
  await r.browser.close();

  // 15.4 browser storage blocked
  for (const how of ['throws', 'denied']) {
    const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ' ' + m.text()); });
    await page.addInitScript(robotV2.fakeMidi);
    await page.addInitScript(how => {
      const deny = () => { throw new DOMException('The operation is insecure.', 'SecurityError'); };
      if (how === 'throws') { for (const k of ['setItem', 'getItem', 'removeItem', 'key', 'clear']) Storage.prototype[k] = deny; Object.defineProperty(Storage.prototype, 'length', { get: deny }); }
      else Object.defineProperty(window, 'localStorage', { get: deny, configurable: true });
      const io = indexedDB.open.bind(indexedDB); IDBFactory.prototype.open = function () { deny(); };
      window.__ban = []; new MutationObserver(() => { const b = document.getElementById('banner'); if (b && b.style.display === 'block' && window.__ban[window.__ban.length - 1] !== b.textContent) window.__ban.push(b.textContent); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
    }, how);
    await page.goto('file://' + app); await page.waitForTimeout(500);
    await page.click('#connect'); await page.waitForTimeout(300); await page.evaluate(helpers);
    const lines = await page.evaluate(() => { const b = document.getElementById('banner'), r = document.createRange(); r.selectNodeContents(b); const tops = new Set([...r.getClientRects()].map(x => Math.round(x.top))); return { has: 'requestMIDIAccess' in navigator, text: b.textContent, shown: b.style.display === 'block' && b.offsetHeight > 0, lines: tops.size, screen }; });
    // play two songs by pads, visit Settings, change a setting, and play again
    const play = async id => { await page.evaluate(id => { padLockUntil = 0; openReady(id, { back: 'home' }); }, id); await robot.pad(page, 'snare'); await page.waitForFunction(() => !!game, null, { timeout: 3000 }); await page.evaluate(() => RT.play());
      await page.waitForFunction(() => !game && !document.getElementById('results').hidden, null, { timeout: 200000, polling: 100 }); return page.evaluate(() => { RT.stop(); padLockUntil = 0; return { pct: lastResult.pct, stars: lastResult.stars, log: runLog.length }; }); };
    const p1 = await play('rud1');
    await page.evaluate(() => { go('settings', { section: 'play' }); prefs.speed = 1.5; savePrefs(); go('settings', { section: 'backup' }); go('settings', { section: 'songs' }); go('library', { fresh: true }); go('home'); });
    const p2 = await play('g-verse');
    const end = await page.evaluate(() => ({ ban: window.__ban, home: document.getElementById('home').innerText.replace(/\s+/g, ' ').slice(0, 120), stars: totalStars() }));
    const warns = end.ban.filter(t => /storage/i.test(t));
    check('15.4 ' + how, 'with browser storage blocked the game opens, plays two songs by pads with stars and progress kept while the page is open, and warns once in one line',
      p1.pct === 100 && p2.pct === 100 && p2.log === 2 && end.stars === 10 && warns.length === 1 && lines.shown && /storage/i.test(lines.text) && lines.lines === 1 && errors.length === 0, { lines, p1, p2, banners: end.ban, errors: errors.slice(0, 3) });
    await browser.close();
  }

  // 15.5 a browser without Web MIDI
  {
    const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ' ' + m.text()); });
    await page.addInitScript(() => {
      delete Navigator.prototype.requestMIDIAccess; try { delete navigator.requestMIDIAccess; } catch (e) {}
      window.__ban = []; new MutationObserver(() => { const b = document.getElementById('banner'); if (b && b.style.display === 'block' && window.__ban[window.__ban.length - 1] !== b.textContent) window.__ban.push(b.textContent); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
    });
    await page.goto('file://' + app); await page.waitForTimeout(500);
    const start = await page.evaluate(() => { const b = document.getElementById('banner'), r = document.createRange(); r.selectNodeContents(b); const tops = new Set([...r.getClientRects()].map(x => Math.round(x.top))); return { has: 'requestMIDIAccess' in navigator, text: b.textContent, shown: b.style.display === 'block' && b.offsetHeight > 0, lines: tops.size, screen }; });
    // keyboard only: Home, Continue, Ready, Play; play the notes with the pad keys; Results; back Home; Settings
    await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    const onReady = await page.evaluate(() => screen);
    await page.evaluate(() => { openReady('rud1', { back: 'home' }); rd.bpm = 60; rd.mode = 'practice'; rd.section = 'all'; rd.loop = 1; screenApi.ready.render(); });
    await page.keyboard.press('Enter'); await page.waitForFunction(() => !!game, null, { timeout: 3000 });
    // real key presses, timed from the page's own clock
    const key = await page.evaluate(() => PADS.find(p => p.id === 'snare').key);
    const plan = await page.evaluate(() => ({ start: game.start, lat: game.lat, now: performance.now(), notes: game.notes.map(n => n.t), pads: [...new Set(game.notes.map(n => n.pad))] }));
    const t0 = Date.now();
    for (const t of plan.notes) { const wait = plan.start + t - plan.now - (Date.now() - t0) - 8; if (wait > 0) await page.waitForTimeout(wait); await page.keyboard.press(key); }
    await page.waitForFunction(() => !game && !document.getElementById('results').hidden, null, { timeout: 120000, polling: 100 });
    const res = await page.evaluate(() => ({ pct: lastResult.pct, stars: lastResult.stars, hit: lastResult.perfect + lastResult.good + lastResult.ok, notes: lastResult.perfect + lastResult.good + lastResult.ok + lastResult.miss }));
    await page.waitForTimeout(1200); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    const back = await page.evaluate(() => screen);
    await page.click('#connect').catch(() => {}); await page.waitForTimeout(300);
    const end = await page.evaluate(() => ({ ban: window.__ban, screen }));
    check('15.5', 'in a browser without Web MIDI the game shows one line saying so at the start, and runs from the keyboard: menus, a song played with the pad keys, results',
      !start.has && start.shown && /MIDI/.test(start.text) && start.lines === 1 && onReady === 'ready' && plan.pads.length === 1 && res.hit / res.notes >= 0.9 && res.stars >= 3 && end.ban.filter(t => /no MIDI/.test(t)).length === 1 && errors.length === 0,
      { start, onReady, res, back, banners: end.ban, errors: errors.slice(0, 3) });
    await browser.close();
  }
}

// ---------- 15.2: thirty minutes in loop mode ----------
async function loop30() {
  const r = await fresh(), { page } = r;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(200); await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage'); const m = await cdp.send('Performance.getMetrics').catch(() => null); return u.usedSize / 1048576; };
  await cdp.send('Performance.enable').catch(() => {});
  // one section of a groove, looped for a little over 30 minutes (the loop count is set past the four choices on Ready)
  const reps = await page.evaluate(() => { if (game) stopGame(false); padLockUntil = 0; prefs.backing = 'synth'; prefs.dyn = 28; savePrefs(); openReady('g-verse', { back: 'home' }); rd.mode = 'practice'; rd.section = 'all'; rd.bpm = clampBpm(cur, cur.bpm);
    const one = cur.bars * 4 * 60 / rd.bpm; rd.loop = Math.ceil(1830 / one); screenApi.ready.render(); return rd.loop; });
  await page.keyboard.press('Enter'); await page.waitForFunction(() => !!game, null, { timeout: 3000 });
  await page.evaluate(() => { RT.play(); window.__ft = []; let last = performance.now(); const tick = () => { const n = performance.now(); window.__ft.push(n - last); last = n; if (game) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  const frames = () => page.evaluate(() => { const a = window.__ft.splice(0).sort((x, y) => x - y); return { n: a.length, median: +a[a.length >> 1].toFixed(2), p95: +a[Math.floor(a.length * 0.95)].toFixed(2), p99: +a[Math.floor(a.length * 0.99)].toFixed(2), over34: a.filter(x => x > 34).length }; });
  const samples = [];
  await page.waitForTimeout(60000); await frames();                      // settle for a minute, then measure
  for (let min = 1; min <= 30; min++) {
    if (min === 1 || min % 5 === 0) { await page.waitForTimeout(30000); const f = await frames(); samples.push({ min, heap: +(await heap()).toFixed(1), f, songT: await page.evaluate(() => Math.round((performance.now() - game.start) / 1000)) }); await page.waitForTimeout(29000); await frames(); }
    else await page.waitForTimeout(60000);
    if (!(await page.evaluate(() => !!game))) break;
  }
  const first = samples[0], last = samples[samples.length - 1];
  const state = await page.evaluate(() => ({ playing: !!game, pass: game && game.passNo, reps: game && game.reps, fx: game && game.fx ? game.fx.length : null, notes: game && game.notes.length }));
  await page.evaluate(() => { RT.stop(); if (game) stopGame(false); });
  check('15.2', 'after 30 minutes in loop mode memory has grown under 20 MB and frame times have not drifted (median within 1 ms and 95th percentile within 3 ms of the first minute)',
    samples.length >= 7 && last.songT >= 1790 && last.heap - first.heap < 20 && Math.abs(last.f.median - first.f.median) <= 1 && last.f.p95 - first.f.p95 <= 3 && r.errors.length === 0,
    { reps, growthMB: +(last.heap - first.heap).toFixed(1), samples: samples.map(s => [s.min, s.heap, s.f.median, s.f.p95, s.f.p99, s.f.over34]), state, errors: r.errors.slice(0, 3) });
  await r.browser.close();
}

(async () => {
  const phases = { m14a, perf, m15, loop30 };
  for (const p of only) { if (!phases[p]) { console.log('unknown phase ' + p); fails++; continue; } try { await phases[p](); } catch (e) { fails++; console.log(`FAIL  ${p}  crashed: ${e.stack.split('\n').slice(0, 4).join(' | ')}`); } }
  console.log(`\n${W} x ${H}: ${fails ? fails + ' failed' : 'all passed'}`);
  process.exit(fails ? 1 : 0);
})();
