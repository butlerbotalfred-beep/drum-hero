// Build-up mode, tempo slider and ramp, against a lesson with a real recording.  node t-build.js <url> <out dir> [title]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:43299/', out = process.argv[3] || '.', TITLE = process.argv[4] || 'I Know A Name';
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await p.waitForFunction(t => typeof userCharts !== 'undefined' && userCharts.some(c => c.title === t && c.audioName), TITLE, { timeout: 240000 });
  const info = await p.evaluate(t => { const c = userCharts.find(c => c.title === t); openReady(c.id); return { bpm: c.bpm, bars: c.bars, steps: buildSteps(c), secs: c.sections.map(s => s.bar) }; }, TITLE);
  console.log('steps', info.steps.length, JSON.stringify(info.steps.slice(0, 8)), 'sections', JSON.stringify(info.secs));
  await p.waitForFunction(() => !!songAudio.src && songAudio.readyState >= 2, null, { timeout: 120000 });
  const fails = []; const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name, extra ? JSON.stringify(extra).slice(0, 400) : ''); if (!ok) fails.push(name); };
  await p.evaluate(() => {
    const byPad = {}; for (let n = 0; n < 128; n++) { const r = resolveNote(n); if (r.pad && !byPad[r.pad] && !r.art) byPad[r.pad] = n; }
    let g0 = null, i = 0; window.__skip = 0; let k = 0;
    const step = () => { const g = game; if (g !== g0) { g0 = g; i = 0; } if (g && !g.paused) { const songT = performance.now() - g.start;
      while (i < g.notes.length && g.notes[i].t <= songT) { const n = g.notes[i++]; if (n.t < songT - 60) continue; if (__skip && k++ % __skip === 0) continue; if (byPad[n.pad] != null) onHit(byPad[n.pad], n.v || 100, 'midi'); } }
      requestAnimationFrame(step); };
    requestAnimationFrame(step);
    window.__e = [];
    const watch = () => { requestAnimationFrame(watch); const g = game; if (!g || g.paused || songAudio.paused || songAudio.volume < 0.01) return;
      const songT = performance.now() - g.start; if (songT < 300 || songT > g.end - 50) return;
      const cp = chartPos(g, songT), want = (g.t0 + (cp.pos < 0 ? cp.pos : cp.pos % g.span) + (g.chart.audioOffset || 0)) / 1000;
      __e.push({ t: songT, e: (want - songAudio.currentTime * (songAudio.__scale || 1)) * 1000, rate: cp.rate, src: songAudio.currentSrc.slice(-30) }); };
    requestAnimationFrame(watch);
  });
  const st = () => p.evaluate(() => { const g = game; if (!g) return null; const T = performance.now() - g.start;
    return { T: Math.round(T), quick: !!g.conf.quick, build: g.conf.build, from: g.from, to: g.to, bpm: g.bpm, ramp: !!g.ramp, pass: g.passT.filter(t => t <= T).length, rate: +chartPos(g, Math.max(0, T)).rate.toFixed(4), tag: $('sectionTag').textContent, paused: !!g.paused, mode: rd.mode,
      vid: typeof lessonVideoState === 'function' ? lessonVideoState().intro : null }; });
  // 1. Ready: Mode -> Build-up.
  await p.evaluate(() => { prefs.ramp = false; rd.mode = 'practice'; rd.bpm = cur.bpm; rdUi.i = RD_ROWS.indexOf('mode'); screenApi.ready.nav('select'); });
  const modeTxt = await p.evaluate(() => document.querySelector('#rdOpts [data-row="mode"]').textContent);
  check('Ready Mode reads Build-up 1/n', new RegExp('Build-up · 1/' + info.steps.length).test(modeTxt), modeTxt);
  await p.screenshot({ path: out + '/build-ready.png' });
  await p.evaluate(() => { rdUi.i = 0; act('select'); });
  await p.waitForTimeout(1500);
  if ((await st()) == null || (await p.evaluate(() => typeof lessonVideoState === 'function' && lessonVideoState().intro))) await p.keyboard.press('Enter');
  await p.waitForFunction(() => !!game, null, { timeout: 10000 });
  const s1 = await st(); console.log('step 1', JSON.stringify(s1));
  check('step 1 loops the first part', s1.quick && s1.build && s1.build.i === 0 && s1.from === info.steps[0][0] && s1.to === info.steps[0][1], s1);
  await p.waitForFunction(() => game && game.conf.build && game.conf.build.i === 1, null, { timeout: 120000 });
  await p.waitForTimeout(300); const s2 = await st(); console.log('step 2', JSON.stringify(s2));
  check('a clean pass moves on to part 2 (no lesson intro again)', s2.from === info.steps[1][0] && s2.to === info.steps[1][1] && !s2.vid && new RegExp('^2/' + info.steps.length + ' · ⟲').test(s2.tag), s2);
  await p.waitForFunction(() => game && game.conf.build && game.conf.build.i === 2, null, { timeout: 180000 });
  const s3 = await st(); console.log('step 3', JSON.stringify(s3));
  check('then the two parts joined', s3.from === info.steps[2][0] && s3.to === info.steps[2][1] && s3.from === info.steps[0][0] && s3.to === info.steps[1][1], s3);
  // A sloppy pass does not move on.
  await p.evaluate(() => { __skip = 4; });
  await p.waitForFunction(() => game.passDone.filter(Boolean).length >= 2, null, { timeout: 180000 });
  const s4 = await st(); check('a pass under 90% repeats the step', s4.build.i === 2, { s4, pcts: await p.evaluate(() => game.passPct.filter(x => x != null)) });
  await p.evaluate(() => { __skip = 0; });
  // 2. Tempo slider.
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const tr = await p.evaluate(() => { const r = $('tempoTrack').getBoundingClientRect(); return { x: r.left, w: r.width, y: r.top + r.height / 2, acts: [...document.querySelectorAll('#pauseActs .act')].map(d => d.textContent), lbl: $('tempoLbl').textContent }; });
  console.log('pause', JSON.stringify(tr));
  check('pause shows Tempo 100%, Ramp off and Next part', /Tempo 100%/.test(tr.lbl) && tr.acts.includes('Ramp off') && tr.acts.includes('Next part'), tr);
  await p.mouse.move(tr.x + tr.w * (100 - 40) / 90, tr.y); await p.mouse.down(); await p.mouse.move(tr.x + tr.w * (85 - 40) / 90, tr.y, { steps: 6 }); await p.mouse.up();
  const lbl = await p.evaluate(() => $('tempoLbl').textContent);
  check('dragging the tempo slider reads 85%', /Tempo 85%/.test(lbl), lbl);
  await p.screenshot({ path: out + '/build-pause.png' });
  // 3. Ramp on, then resume: same step, from 70%, up 5% each time round.
  await p.evaluate(() => { game.menu = PAUSE_ACTS.indexOf('Ramp'); pauseAct(game.menu); });
  await p.keyboard.press(' '); await p.waitForTimeout(400);
  const s5 = await st(); console.log('resumed', JSON.stringify(s5));
  const rates = await p.evaluate(() => game.passT.slice(0, 5).map(t => Math.round(chartPos(game, t + 1).rate * 100)));
  check('resume restarts the step at 70% with the ramp written in', s5.quick && s5.build.i === 2 && s5.ramp && Math.abs(s5.bpm / info.bpm - 0.85) < 0.004 && rates.slice(0, 5).join() === '85,90,95,100,100' && (await p.evaluate(() => game.reps)) >= 5, { s5, rates });
  await p.evaluate(() => { __e.length = 0; });
  const t0 = Date.now();
  await p.waitForFunction(() => game.conf.build.i === 3 || game.passDone.filter(Boolean).length >= 5, null, { timeout: 400000 });
  const s6 = await st(), won = await p.evaluate(() => lastRun && lastRun.conf.build && lastRun.conf.build.i === 2 ? { passes: lastRun.passDone.filter(Boolean).length, pcts: lastRun.passPct.filter(x => x != null) } : null);
  console.log('after ramp', JSON.stringify(s6), JSON.stringify(won), Math.round((Date.now() - t0) / 1000) + ' s');
  check('with Ramp on the step is only beaten once the ramp reaches 100% (7th time round)', s6.build.i === 3 && won && won.passes === 4, { s6, won });
  const es = await p.evaluate(() => { const by = {}; for (const x of __e) { const k = Math.round(x.rate * 100); (by[k] = by[k] || []).push(Math.abs(x.e)); }
    const o = {}; for (const k in by) { const a = by[k].sort((x, y) => x - y); o[k] = { n: a.length, med: +a[a.length >> 1].toFixed(1), p95: +a[Math.floor(a.length * .95)].toFixed(1) }; } return { o, srcs: [...new Set(__e.map(x => x.src))] }; });
  console.log('audio sync by tempo', JSON.stringify(es));
  await p.screenshot({ path: out + '/build-play.png' });
  check('no page errors', errs.length === 0, errs);
  console.log(fails.length ? 'FAILED: ' + fails.join('; ') : 'ALL PASSED');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
