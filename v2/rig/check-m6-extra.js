// Extra checks for M6 (review round 1): a pause in the count-in after a resume, a recording that starts after bar 1,
// losing the kit while another MIDI input is present (or with the port left in the list marked disconnected), and a
// held Escape.
// node rig/check-m6-extra.js dist/index.html
const robot = require('./robot.js');
(async () => {
  const r = await robot.open(process.argv[2], { viewport: { width: 1280, height: 720 } }), { page } = r;
  const out = []; let ok = true;
  const check = (name, good, detail) => { ok = ok && !!good; out.push((good ? 'PASS  ' : 'FAIL  ') + name + '  ' + JSON.stringify(detail)); };
  const sleep = ms => page.waitForTimeout(ms);
  const startSong = async (id, more) => {
    await page.evaluate(async ([id, more]) => { if (game) stopGame(false); padLockUntil = 0; prefs.backing = 'off'; savePrefs(); await loadChart(id); readyCtx = { back: 'home' }; go('ready'); rd.mode = 'practice'; rd.section = 'all'; rd.loop = 1; rd.bpm = clampBpm(cur, cur.bpm); if (more) { if (more.pct) { rd.bpm = stepBpm(more.pct); delete more.pct; } Object.assign(rd, more); } screenApi.ready.render(); }, [id, more || null]);
    await sleep(150); await page.keyboard.press('Enter'); await page.waitForFunction(() => !!game, null, { timeout: 3000 });
  };
  const songT = () => page.evaluate(() => performance.now() - game.start);
  const until = t => page.waitForFunction(t => game && !game.paused && performance.now() - game.start > t, t, { timeout: 60000, polling: 10 });

  // --- 6.4: pause in bar 3, resume, pause again in the count-in, resume: still bar 3
  await startSong('g-verse');
  const bars = await page.evaluate(() => game.beats.filter(b => b.bar).map(b => b.t));
  await until(bars[2] + 600);
  await page.keyboard.press(' '); await sleep(600); await page.keyboard.press(' '); await sleep(100);
  const a = await page.evaluate(() => ({ countTo: game.countTo, paused: !!game.paused }));
  await sleep(900); await page.keyboard.press(' '); await sleep(600);
  const mid = await page.evaluate(() => ({ paused: !!game.paused, pauseT: game.pauseT, countTo: game.countTo }));
  await page.keyboard.press(' '); await sleep(100);
  const b2 = await page.evaluate(() => ({ countTo: game.countTo, len: game.countTo - game.countFrom, bar: game.cBeat * game.countBeats }));
  await sleep(700); await page.keyboard.press(' '); await sleep(600); await page.keyboard.press(' '); await sleep(100);
  const b3 = await page.evaluate(() => game.countTo);
  check('pause in the count-in after a resume: the same bar is counted in again (twice over)', Math.abs(a.countTo - bars[2]) < 1 && mid.paused && mid.pauseT < mid.countTo && Math.abs(b2.countTo - bars[2]) < 1 && Math.abs(b2.len - b2.bar) < 1 && Math.abs(b3 - bars[2]) < 1, { bar3: bars[2], a, mid, b2, b3 });
  // pause in the first count-in still stays on bar 1
  await startSong('g-verse'); await sleep(900); await page.keyboard.press(' '); await sleep(600); await page.keyboard.press(' '); await sleep(100);
  const first = await page.evaluate(() => game.countTo);
  check('pause in the first count-in: bar 1', Math.abs(first) < 1, { first });

  // --- held Escape pauses once and stays in the pause menu
  await startSong('g-verse'); await until(1500);
  await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  await sleep(600);
  for (let i = 0; i < 5; i++) { await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', repeat: true, bubbles: true })); }); await sleep(40); }
  const held = await page.evaluate(() => ({ screen, paused: !!(game && game.paused) }));
  await page.keyboard.press('Escape'); await sleep(200);
  const again = await page.evaluate(() => ({ screen, game: !!game }));
  check('a held Escape pauses once and does not quit; a second press goes back to Ready', held.screen === 'play' && held.paused && again.screen === 'ready', { held, again });

  // --- 6.8: the pass figure is rounded down, and the ladder goes by it
  const ps = await page.evaluate(() => { const mk = (hit, n) => ({ reps: 1, notes: Array.from({ length: n }, (_, i) => ({ rep: 0, judged: i < hit ? 'perfect' : 'miss' })) }); return [[18, 19], [19, 20], [35, 37], [189, 200], [190, 200], [20, 20], [121, 128], [0, 5]].map(([h, n]) => passStats(mk(h, n))[0]); });
  check('pass figures are rounded down: 18/19 is 94, 19/20 is 95, 35/37 is 94, 189/200 is 94, 190/200 is 95, 20/20 is 100, 121/128 is 94', ps.join() === '94,95,94,94,95,100,94,0', ps);
  // --- 6.6: a second input is present when the kit goes
  const unplugLook = () => page.evaluate(() => ({ paused: !!(game && game.paused), line: document.getElementById('pauseLine').textContent, input: input ? input.name : null, dot: document.getElementById('dot') ? document.getElementById('dot').classList.contains('on') : null }));
  await page.evaluate(() => { const o = { id: 'iac-1', name: 'IAC Driver Bus 1', manufacturer: 'Apple', state: 'connected', connection: 'open', type: 'input', onmidimessage: null }; window.RS = { other: o }; midiAccess.inputs.set(o.id, o); midiAccess.onstatechange({}); });
  const kitName = await page.evaluate(() => input && input.name);
  await startSong('g-verse'); await until(1500);
  await page.evaluate(() => { RS.id = input.id; RS.keep = midiAccess.inputs.get(RS.id); midiAccess.inputs.delete(RS.id); midiAccess.onstatechange({}); });
  const u1 = await unplugLook();
  await sleep(700);
  const u1b = await page.evaluate(() => ({ still: !!game.paused, other: !!RS.other.onmidimessage }));
  await page.evaluate(() => { midiAccess.inputs.set(RS.id, RS.keep); midiAccess.onstatechange({}); });
  const u1c = await unplugLook();
  check('kit removed while a second input is present: the song pauses, the line asks for the kit, the other input is not adopted; kit back, line goes', /Robot/.test(kitName) && u1.paused && /unplugged/i.test(u1.line) && u1.input === null && u1b.still && !u1b.other && u1c.paused && u1c.line === 'Paused' && /Robot/.test(u1c.input), { kitName, u1, u1b, u1c });
  // the other input going away while the kit stays does not pause; the kit back under a new id is taken
  await page.keyboard.press(' '); await until(await songT() + 200);
  await page.evaluate(() => { midiAccess.inputs.delete('iac-1'); midiAccess.onstatechange({}); });
  const o1 = await unplugLook();
  await page.evaluate(() => { midiAccess.inputs.set('iac-1', RS.other); midiAccess.onstatechange({}); midiAccess.inputs.delete(RS.id); midiAccess.onstatechange({}); });
  const o2 = await unplugLook();
  await page.evaluate(() => { const k = Object.assign({}, RS.keep, { id: 'robot-in-2' }); RS.k2 = k; midiAccess.inputs.set(k.id, k); midiAccess.onstatechange({}); });
  const o3 = await page.evaluate(() => ({ paused: !!game.paused, line: document.getElementById('pauseLine').textContent, id: input && input.id, handler: !!RS.k2.onmidimessage }));
  check('the other input leaving does not pause; the kit back under a new port id is taken', !o1.paused && o2.paused && /unplugged/i.test(o2.line) && o3.paused && o3.line === 'Paused' && o3.id === 'robot-in-2' && o3.handler, { o1, o2, o3 });
  // the port stays in the list, marked disconnected
  await page.evaluate(() => { midiAccess.inputs.delete('robot-in-2'); midiAccess.inputs.delete('iac-1'); midiAccess.inputs.set(RS.id, RS.keep); stopGame(false); go('home'); midiAccess.onstatechange({}); });
  await startSong('g-verse'); await until(1500);
  await page.evaluate(() => { RS.keep.state = 'disconnected'; midiAccess.onstatechange({ port: RS.keep }); });
  const d1 = await unplugLook();
  await page.evaluate(() => { RS.keep.state = 'connected'; midiAccess.onstatechange({ port: RS.keep }); });
  const d2 = await unplugLook();
  check('port left in the list but marked disconnected: pauses with the line; connected again, the line goes', d1.paused && /unplugged/i.test(d1.line) && d1.dot === false && d2.paused && d2.line === 'Paused' && !!d2.input, { d1, d2 });
  // out of a song, losing the kit with another input present still falls back as before
  await page.evaluate(() => { stopGame(false); go('home'); });

  // --- 6.5: a recording that starts after bar 1 (negative offset), every frame from the bar line
  await page.evaluate(async () => {
    const sr = 8000, secs = 60, n = sr * secs, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (i % 4000) < 40 ? 8000 : 0, true);
    for (const off of [0, -120, -300, -1000, 250]) { const c = JSON.parse(JSON.stringify(chartById('g-verse'))); c.id = 'u-aud' + off; c.user = true; c.pack = 'My songs'; c.title = 'Audio ' + off; c.audioName = 'a.wav'; c.audioOffset = off; userCharts.push(c); await idbPut('audio:' + c.id, new Blob([buf], { type: 'audio/wav' })); }
  });
  // samples on every frame from `from` (song time) for `ms`: worst difference while the recording is playing
  const watch = (from, ms) => page.evaluate(([from, ms]) => new Promise(done => { const g = game, o = { worst: 0, n: 0, firstPlay: null, over: 0, quietMs: 0, run: 0, longest: 0 }; let last = null; const f = () => { if (game !== g) return done(o); const songT = performance.now() - g.start; const dt = last == null ? 0 : songT - last; last = songT;
    if (!g.paused && songT >= from) { const cp = chartPos(g, songT), want = (g.t0 + cp.pos % g.span + (g.chart.audioOffset || 0)) / 1000;
      if (!songAudio.paused && songAudio.volume > 0.01) { if (o.firstPlay == null) o.firstPlay = Math.round(songT - from); const e = (songAudio.currentTime - want) * 1000; o.n++; if (Math.abs(e) > 30) o.over++; if (Math.abs(e) > Math.abs(o.worst)) o.worst = Math.round(e * 10) / 10; o.run = 0; }
      else if (want > 0.06) { o.silentLate = (o.silentLate || 0) + 1; o.quietMs += dt; o.run += dt; o.longest = Math.max(o.longest, Math.round(o.run)); } }
    if (songT > from + ms) return done(o); requestAnimationFrame(f); }; f(); }), [from, ms]);
  const res = {};
  for (const off of [-120, -300, -1000, 0, 250]) {
    const id = 'u-aud' + off, runs = [];
    for (let k = 0; k < 2; k++) {
      await startSong(id); await page.waitForFunction(() => game && game.useAudio && songAudio.readyState >= 2, null, { timeout: 10000 });
      const plain = await watch(0, 3000);                      // a plain start
      await page.keyboard.press(' '); await sleep(600); await page.keyboard.press(' '); await sleep(50);
      const to = await page.evaluate(() => game.countTo);
      const back = await watch(to, 3000);                      // resumed into the bar the pause fell in
      runs.push({ plain, to: Math.round(to), back });
      // resume into bar 1: pause inside bar 1
      await startSong(id); await until(700); await page.keyboard.press(' '); await sleep(600); await page.keyboard.press(' '); await sleep(50);
      const to1 = await page.evaluate(() => game.countTo);
      runs.push({ bar1: await watch(to1, 3000), to1: Math.round(to1) });
    }
    res[off] = runs;
  }
  // a looped run: every heard frame across the pass boundaries, with and without a pause, at 100% and 80%
  const loops = [];
  for (const [off, pct, pause] of [[0, 0, true], [0, 0, false], [250, 0, false], [-120, 0, false], [0, 80, true]]) {
    await startSong('u-aud' + off, { loop: 2, section: 'all', pct });
    await page.waitForFunction(() => game && game.useAudio && songAudio.readyState >= 2, null, { timeout: 10000 });
    const info = await page.evaluate(() => ({ reps: game.reps, span: game.passT[1] - game.passT[0], end: game.end }));
    if (pause) { await until(900); await page.keyboard.press(' '); await sleep(600); await page.keyboard.press(' '); await sleep(50); }
    const w = await watch(await page.evaluate(() => game.countTo), info.end - 300);
    const gaps = await page.evaluate(() => 0);
    loops.push({ off, pct, pause, reps: info.reps, span: Math.round(info.span), worst: w.worst, n: w.n, over: w.over, quiet: w.silentLate || 0, quietMs: Math.round(w.quietMs), longestQuietMs: w.longest });
  }
  check('looped section with a recording: within 30 ms on every heard frame across the pass boundaries; longest quiet stretch under 0.4 s (frame-rate independent)', loops.every(l => l.reps === 2 && l.over === 0 && l.n > 200 && l.longestQuietMs < 400), loops);
  await page.evaluate(() => { stopGame(false); go('home'); });
  const all = []; for (const off in res) for (const x of res[off]) for (const k of ['plain', 'back', 'bar1']) if (x[k]) all.push({ off: +off, k, ...x[k] });
  check('recording within 30 ms of the chart on every frame it is heard (playing, volume up): plain start, resume into a later bar, resume into bar 1; offsets -120, -300, -1000, 0, +250 ms', all.every(x => x.n > 50 && x.over === 0 && !(x.longest > 750)), all.map(x => `${x.off}/${x.k}: worst ${x.worst} over ${x.over} n ${x.n} first ${x.firstPlay} late ${x.silentLate || 0} (${Math.round(x.quietMs)} ms, longest ${x.longest} ms)`));
  if (r.errors.length) check('no page errors', false, r.errors.slice(0, 3));
  console.log(out.join('\n')); console.log(ok ? 'All M6 extra checks passed' : 'FAILED'); await r.browser.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
