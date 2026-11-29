// Checks the loop sliders on the pause screen (mouse drag, and pads).  node t-sliders.js <url> <out dir> [title]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'http://127.0.0.1:43299/', out = process.argv[3] || '.', TITLE = process.argv[4] || 'I Know A Name';
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await p.waitForFunction(t => typeof userCharts !== 'undefined' && userCharts.some(c => c.title === t && c.audioName), TITLE, { timeout: 240000 });
  const bars = await p.evaluate(t => { const c = userCharts.find(c => c.title === t); openReady(c.id); return c.bars; }, TITLE);
  await p.waitForFunction(() => !!songAudio.src && songAudio.readyState >= 2, null, { timeout: 120000 });
  const fails = []; const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name, extra ? JSON.stringify(extra) : ''); if (!ok) fails.push(name); };
  const st = () => p.evaluate(() => { const g = game; return { quick: !!g.conf.quick, from: g.from, to: g.to, paused: !!g.paused, lp: g.lp, lbl: $('loopLbl').textContent, hidden: $('loopBar').hidden,
    acts: [...document.querySelectorAll('#pauseActs .act')].map(d => d.textContent), legend: [...document.querySelectorAll('#play .legend span')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) }; });
  const start = async () => { await p.evaluate(() => { if (game) stopGame(false); go('ready'); rd.mode = 'practice'; rd.section = 'all'; rd.loop = 1; rd.bpm = cur.bpm; screenApi.ready.render(); go('play'); });
    await p.waitForTimeout(1500); if (await p.evaluate(() => typeof lessonVideoState === 'function' && lessonVideoState().intro)) await p.keyboard.press('Enter');
    await p.waitForFunction(() => game && performance.now() - game.start > 0 && barNoAt(game, performance.now() - game.start).bar >= 4, null, { timeout: 90000 }); };
  // 1. Mouse.
  await start();
  await p.keyboard.press(' '); await p.waitForTimeout(400);
  const s0 = await st(); console.log('paused', JSON.stringify(s0));
  check('pause shows the strip with the two bars up to the pause', !s0.hidden && s0.lp && s0.lp.b - s0.lp.a === 2 && s0.acts.includes('Loop'), s0);
  const xOf = bar => p.evaluate(bar => { const r = $('loopTrack').getBoundingClientRect(); return { x: r.left + r.width * bar / game.chart.bars, y: r.top + r.height / 2 }; }, bar);
  const drag = async (id, toBar) => { const h = await p.evaluate(id => { const r = $(id).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id), t = await xOf(toBar);
    await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move((h.x + t.x) / 2, t.y, { steps: 5 }); await p.mouse.move(t.x, t.y, { steps: 5 }); await p.mouse.up(); };
  await drag('loopB', 40); await drag('loopA', 32);
  const s1 = await st(); console.log('dragged', JSON.stringify(s1));
  check('dragging the handles sets bars 33-40', s1.lp.a === 32 && s1.lp.b === 40 && /^⟲ 33–40/.test(s1.lbl), s1);
  await p.screenshot({ path: out + '/sliders-1.png' });
  await p.click('#pauseActs .act:nth-child(5)'); await p.waitForTimeout(400);
  const s2 = await st();
  check('clicking Loop starts that loop', s2.quick && s2.from === 32 && s2.to === 40 && !s2.paused, s2);
  await p.waitForTimeout(3500); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const s3 = await st();
  check('in the loop the strip shows it and the button reads Loop off', s3.lp.a === 32 && s3.lp.b === 40 && s3.acts.includes('Loop off'), s3);
  await drag('loopB', 36);
  const s4 = await st();
  check('moving a handle turns the button back to Loop', s4.lp.b === 36 && s4.acts.includes('Loop') && !s4.acts.includes('Loop off'), s4);
  await p.click('#pauseActs .act:nth-child(5)'); await p.waitForTimeout(400);
  const s5 = await st(); check('and clicking it loops the new bars', s5.quick && s5.from === 32 && s5.to === 36, s5);
  // 2. Pads.
  await start();
  await p.keyboard.press(' '); await p.waitForTimeout(700);
  const pad = async name => { await p.evaluate(name => { const note = mapping[name][0]; onHit(note, 100, 'midi'); }, name); await p.waitForTimeout(250); };
  const a0 = (await st()).lp;
  for (let i = 0; i < 4; i++) await pad(await p.evaluate(() => prefs.menuPads.down));   // Resume -> Loop
  await pad(await p.evaluate(() => prefs.menuPads.select));
  const s6 = await st(); console.log('pad edit', JSON.stringify(s6));
  check('Select on Loop takes the start handle; the legend says so', s6.lp.edit === 'a' && /Earlier/.test(s6.legend.join()) && /Set start/.test(s6.legend.join()), s6);
  await p.screenshot({ path: out + '/sliders-2-pads.png' });
  await pad(await p.evaluate(() => prefs.menuPads.up)); await pad(await p.evaluate(() => prefs.menuPads.up));
  await pad(await p.evaluate(() => prefs.menuPads.select));
  await pad(await p.evaluate(() => prefs.menuPads.down));
  const s7 = await st();
  check('pads move the start two bars earlier and the end one later', s7.lp.a === a0.a - 2 && s7.lp.b === a0.b + 1 && s7.lp.edit === 'b' && /Start loop/.test(s7.legend.join()), s7);
  await pad(await p.evaluate(() => prefs.menuPads.select)); await p.waitForTimeout(300);
  const s8 = await st();
  check('Select starts the loop', s8.quick && s8.from === a0.a - 2 && s8.to === a0.b + 1 && !s8.paused, s8);
  check('no page errors', errs.length === 0, errs);
  console.log(fails.length ? 'FAILED: ' + fails.join('; ') : 'ALL PASSED');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
