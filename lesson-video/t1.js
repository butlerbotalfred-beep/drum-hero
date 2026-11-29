const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:43219/'); await p.waitForTimeout(2500);
  const id = await p.evaluate(() => { const c = userCharts.find(c => c.title === 'Video test'); return c && c.id; });
  console.log('chart', id);
  await p.evaluate(id => openReady(id), id); await p.waitForTimeout(1500);
  console.log('rows', await p.evaluate(() => [...document.querySelectorAll('#rdOpts .opt')].map(d => d.textContent.replace(/\s+/g,' ').trim())));
  // perform mode, video lesson
  await p.evaluate(() => { rd.mode = 'perform'; screenApi.ready.render(); });
  await p.screenshot({ path: 'ready.png' });
  await p.evaluate(() => go('play')); await p.waitForTimeout(800);
  console.log('intro', JSON.stringify(await p.evaluate(() => lessonVideoState())));
  await p.screenshot({ path: 'intro.png' });
  await p.evaluate(() => { document.querySelector('#lv video').currentTime = 15.5; });
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(700); const s = await p.evaluate(() => Object.assign(lessonVideoState(), { songT: game ? Math.round(performance.now() - game.start) : null })); console.log(JSON.stringify(s)); if (i===4) await p.screenshot({ path: 'fade.png' }); }
  await p.screenshot({ path: 'corner.png' });
  // pause / resume
  await p.keyboard.press('Space'); await p.waitForTimeout(600); console.log('paused', JSON.stringify(await p.evaluate(() => lessonVideoState())));
  await p.keyboard.press('Space'); await p.waitForTimeout(3500); console.log('resumed', JSON.stringify(await p.evaluate(() => lessonVideoState())));
  // notation, practice section B at 70%
  await p.evaluate(() => { stopGame(false); go('ready'); }); await p.waitForTimeout(400);
  await p.evaluate(() => { rd.mode = 'practice'; rd.section = 1; rd.bpm = 70; const r = RD_ROWS.indexOf('video'); rdUi.i = r; screenApi.ready.nav('select'); });
  console.log('rows2', await p.evaluate(() => [...document.querySelectorAll('#rdOpts .opt')].map(d => d.textContent.replace(/\s+/g,' ').trim())));
  await p.evaluate(() => go('play'));
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(800);
    if (i === 3) await p.evaluate(() => { // robot: hit half the notes
      const g = game; const songT = performance.now() - g.start; });
    console.log(JSON.stringify(await p.evaluate(() => Object.assign(lessonVideoState(), { songT: Math.round(performance.now() - game.start) })))); }
  await p.screenshot({ path: 'notation.png' });
  console.log('errors', errs.slice(0, 10));
  await b.close();
})();
