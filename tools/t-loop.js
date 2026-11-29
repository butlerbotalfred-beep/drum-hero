// Checks quick loops (mark a part while playing, loop it, slower/faster, loop off) against a lesson with a real
// recording and video, in a throwaway Chrome profile.  node t-loop.js <url> <out dir> [title]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:43299/', out = process.argv[3] || '.', TITLE = process.argv[4] || 'I Know A Name';
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await p.waitForFunction(t => typeof userCharts !== 'undefined' && userCharts.some(c => c.title === t && c.audioName), TITLE, { timeout: 240000 });
  const info = await p.evaluate(t => { const c = userCharts.find(c => c.title === t); openReady(c.id); return { bpm: c.bpm, bars: c.bars, audioName: c.audioName }; }, TITLE);
  console.log('chart', JSON.stringify(info));
  await p.waitForFunction(() => !!songAudio.src && songAudio.readyState >= 2, null, { timeout: 120000 });
  // Robot: hits each note as it comes (one in six left out), through the game's own hit path.
  await p.evaluate(() => {
    const byPad = {}; for (let n = 0; n < 128; n++) { const r = resolveNote(n); if (r.pad && !byPad[r.pad] && !r.art) byPad[r.pad] = n; }
    let k = 0, g0 = null, i = 0;
    const step = () => { const g = game; if (g !== g0) { g0 = g; i = 0; } if (g && !g.paused) { const songT = performance.now() - g.start;
      while (i < g.notes.length && g.notes[i].t <= songT) { const n = g.notes[i++]; if (n.t < songT - 60) continue; if (k++ % 6 !== 5 && byPad[n.pad] != null) onHit(byPad[n.pad], n.v || 100, 'midi'); } }
      requestAnimationFrame(step); };
    requestAnimationFrame(step);
    // Real speed changes of the heard player (below the steady-sound layer), and sync error each frame while heard.
    const desc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate');
    window.__lt = { rates: [], err: [] };
    const watch = () => { requestAnimationFrame(watch); const g = game; if (!g || g.paused || songAudio.paused || songAudio.volume < 0.01) return;
      const songT = performance.now() - g.start; if (songT < 300 || songT > g.end - 50) return;
      const cp = chartPos(g, songT), want = (g.t0 + (cp.pos < 0 ? cp.pos : cp.pos % g.span) + (g.chart.audioOffset || 0)) / 1000;
      const r = desc.get.call(songAudio), L = __lt.rates; if (!L.length || Math.abs(L[L.length - 1].r - r) > 0.0004) L.push({ t: Math.round(songT), r, nominal: cp.rate });
      __lt.err.push({ t: songT, e: (want - songAudio.currentTime) * 1000, q: !!g.conf.quick }); };
    requestAnimationFrame(watch);
  });
  const st = () => p.evaluate(() => { const g = game; if (!g) return null; const songT = performance.now() - g.start;
    return { songT: Math.round(songT), quick: !!g.conf.quick, from: g.from, to: g.to, reps: g.reps, bpm: g.bpm, curBpm: g.curBpm, rateNow: chartPos(g, Math.max(0, songT)).rate,
      tag: $('sectionTag').textContent, pass: $('passTag').textContent, paused: !!g.paused, video: typeof lessonVideoState === 'function' ? lessonVideoState() : null }; });
  const errStats = async (since) => p.evaluate(since => { const e = __lt.err.filter(x => x.t >= since && x.q); const a = e.map(x => Math.abs(x.e)).sort((x, y) => x - y);
    return { n: a.length, median: a.length ? +a[a.length >> 1].toFixed(1) : null, p95: a.length ? +a[Math.floor(a.length * 0.95)].toFixed(1) : null, max: a.length ? +a[a.length - 1].toFixed(1) : null }; }, since);
  const vidErr = () => p.evaluate(() => { const s = typeof lessonVideoState === 'function' ? lessonVideoState() : null; return s && s.want != null ? Math.round((s.want - s.v) * 1000) : null; });
  const fails = []; const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name, extra ? JSON.stringify(extra) : ''); if (!ok) fails.push(name); };

  // 1. Whole song, practice, 100%. Video in Lesson mode: skip the intro.
  await p.evaluate(() => { rd.mode = 'practice'; rd.section = 'all'; rd.loop = 1; rd.bpm = cur.bpm; screenApi.ready.render(); go('play'); });
  await p.waitForTimeout(1500);
  if (await p.evaluate(() => typeof lessonVideoState === 'function' && lessonVideoState().intro)) await p.keyboard.press('Enter');
  await p.waitForFunction(() => game && performance.now() - game.start > game.beatMs * 4 * 6, null, { timeout: 60000 });   // into bar 7
  // Mark the start a third into bar 7, the end just after bar 9 starts (so the loop is bars 7-8).
  const waitBar = (bar, into) => p.evaluate(([bar, into]) => new Promise(r => { const tick = () => { const g = game, t = performance.now() - g.start, x = t >= 0 ? barNoAt(g, t) : { bar: -1, into: 0 };
    if (x.bar > bar || x.bar === bar && x.into >= into) return r(x); requestAnimationFrame(tick); }; tick(); }), [bar, into]);
  const A = (await waitBar(0, 0)).bar + 1; await waitBar(A, 0.3);
  await p.keyboard.press('['); await p.waitForTimeout(100);
  const s0 = await st(); console.log('marked', JSON.stringify(s0));
  check('[ shows the mark on the plaque', s0.tag === `⟲ ${A + 1}– · 100%`, s0);
  await waitBar(A + 2, 0.1);
  await p.keyboard.press(']');
  await p.waitForTimeout(200);
  const s1 = await st(); console.log('looped', JSON.stringify(s1));
  check('] starts a quick loop of bars 7-8 at the same tempo', s1.quick && s1.from === A && s1.to === A + 2 && s1.bpm === info.bpm && s1.reps >= 4, s1);
  check('plaque shows the loop and tempo', s1.tag === `⟲ ${A + 1}–${A + 2} · 100%`, s1);
  await p.screenshot({ path: out + '/loop-1.png' });
  // Let it go round twice.
  const t1 = await p.evaluate(() => performance.now() - game.start);
  await p.waitForFunction(() => game.passT.filter(t => t <= performance.now() - game.start).length >= 3, null, { timeout: 60000 });
  const e1 = await errStats(0), s2 = await st(); console.log('after 2 passes', JSON.stringify(s2), 'audio err', JSON.stringify(e1), 'video err ms', await vidErr());
  check('the recording stays in step through the loop (p95 under 30 ms)', e1.n > 100 && e1.p95 < 30, e1);
  check('pass results show', /^×3/.test(s2.pass) && /%/.test(s2.pass), s2);

  // 2. Slower: from the next time round, one steady speed.
  await p.keyboard.press('-');
  const s3 = await st(); console.log('after -', JSON.stringify(s3));
  await p.waitForTimeout(100); const s3b = await st(); check('- shows the coming tempo', /100% › 95%/.test(s3b.tag), s3b);
  await p.waitForFunction(() => game.passT.filter(t => t <= performance.now() - game.start).length >= 4, null, { timeout: 60000 });
  await p.waitForTimeout(300);
  const s4 = await st(); console.log('slower pass', JSON.stringify(s4));
  check('the next pass plays at 95% with no restart', s4.quick && s4.from === A && Math.abs(s4.rateNow - 0.95) < 0.003 && /· 95%$/.test(s4.tag), s4);
  const tSlow = s4.songT;
  await p.waitForFunction(() => game.passT.filter(t => t <= performance.now() - game.start).length >= 6, null, { timeout: 60000 });
  const e2 = await errStats(tSlow + 1500);
  const rates = await p.evaluate(since => __lt.rates.filter(x => x.t > since), tSlow + 1500);
  console.log('slow audio err', JSON.stringify(e2), 'speed changes in two slow passes', rates.length, JSON.stringify(rates.slice(0, 8)), 'video err ms', await vidErr());
  check('slow loop stays in step (p95 under 30 ms)', e2.n > 100 && e2.p95 < 30, e2);
  check('slow loop holds one steady speed (at most 4 speed changes in two passes)', rates.length <= 4, { n: rates.length });

  // 3. Faster twice: back to 100% then 105%.
  await p.keyboard.press('='); await p.waitForTimeout(150); await p.keyboard.press('=');
  await p.waitForTimeout(100); const s5 = await st(); console.log('after = =', JSON.stringify(s5));
  check('= = shows 95% › 105%', /95% › 105%/.test(s5.tag), s5);
  await p.waitForFunction(() => game.passT.filter(t => t <= performance.now() - game.start).length >= 7, null, { timeout: 60000 });
  await p.waitForTimeout(300);
  const s6 = await st();
  check('the next pass plays at 105%', Math.abs(s6.rateNow - 1.05) < 0.003, s6);

  // 4. Pause: the menu, by pads. Loop off carries on from bar 7.
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const items = await p.evaluate(() => [...document.querySelectorAll('#pauseActs .act')].map(d => d.textContent));
  console.log('pause menu', items);
  check('pause menu has Faster and Loop off', items.join() === 'Resume,Restart,Slower,Faster,Loop off,Ramp off,Click ×1,Quit', items);
  await p.screenshot({ path: out + '/loop-2-pause.png' });
  await p.evaluate(() => { game.menu = PAUSE_ACTS.indexOf('Loop'); showPause(true); });
  await p.evaluate(() => act('select'));
  await p.waitForTimeout(300);
  const s7 = await st(); console.log('loop off', JSON.stringify(s7));
  check('Loop off plays on from bar 7 to the end at the loop tempo', !s7.quick && s7.from === A && s7.to === info.bars && s7.reps === 1 && Math.abs(s7.bpm / info.bpm - 1.05) < 0.003, s7);
  await p.waitForFunction(() => performance.now() - game.start > game.beatMs * 4 * 2.5, null, { timeout: 60000 });
  // 5. Pause in bar 3 of that run (bar 9 of the song); the pause menu's Loop loops bars 8-9.
  await p.keyboard.press(' '); await p.waitForTimeout(300);
  const pb = await p.evaluate(() => barNoAt(game, game.pauseT).bar);
  await p.evaluate(() => { game.menu = PAUSE_ACTS.indexOf('Loop'); showPause(true); act('select'); act('select'); act('select'); });
  await p.waitForTimeout(300);
  const s8 = await st(); console.log('pause Loop', JSON.stringify(s8));
  check('pause menu Loop loops the two bars up to the pause', s8.quick && s8.from === pb - 1 && s8.to === pb + 1, Object.assign({ pb }, s8));
  // Slower from the pause menu restarts the loop 5 BPM slower.
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.evaluate(() => { game.menu = PAUSE_ACTS.indexOf('Slower'); showPause(true); act('select'); });
  await p.waitForTimeout(300);
  const s9 = await st(); console.log('pause Slower', JSON.stringify(s9));
  check('pause menu Slower keeps the loop, 5% slower', s9.quick && s9.from === s8.from && s9.to === s8.to && Math.abs(s9.bpm / info.bpm - 1) < 0.003, s9);
  await p.waitForFunction(() => game.passT.filter(t => t <= performance.now() - game.start).length >= 2, null, { timeout: 60000 });
  const s10 = await st(); console.log('video', JSON.stringify(s10.video), 'video err ms', await vidErr());
  await p.screenshot({ path: out + '/loop-3.png' });
  // 6. \ ends the loop from the keyboard too.
  await p.keyboard.press('\\'); await p.waitForTimeout(300);
  const s11 = await st();
  check('\\ ends the loop', !s11.quick && s11.from === s8.from, s11);
  console.log('page errors', JSON.stringify(errs));
  check('no page errors', errs.length === 0, errs);
  console.log(fails.length ? 'FAILED: ' + fails.join('; ') : 'ALL PASSED');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
