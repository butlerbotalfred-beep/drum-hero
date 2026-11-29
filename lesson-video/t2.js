const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:43219/'); await p.waitForTimeout(2500);
  await p.evaluate(() => { const c = userCharts.find(c => c.title === 'Video test'); openReady(c.id); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { rd.mode = 'practice'; rd.section = 'all'; rd.bpm = 100; localStorage.setItem('x',1); changeChoice('video', 1); screenApi.ready.render(); });
  console.log(await p.evaluate(() => [...document.querySelectorAll('#rdOpts .opt')].map(d => d.textContent.replace(/\s+/g,' ').trim()).slice(5)));
  await p.evaluate(() => go('play'));
  // robot: hit every note except every 5th, using the game's own input path
  await p.evaluate(() => {
    const byPad = {}; for (let n = 0; n < 128; n++) { const r = resolveNote(n); if (r.pad && !byPad[r.pad] && !r.art) byPad[r.pad] = n; }
    let k = 0, i = 0;
    const step = () => { const g = game; if (!g) return; const songT = performance.now() - g.start;
      while (i < g.notes.length && g.notes[i].t <= songT) { const n = g.notes[i++]; if (k++ % 5 !== 4 && byPad[n.pad] != null) onHit(byPad[n.pad], 100, 'midi'); }
      requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  await p.waitForTimeout(7000);
  console.log(JSON.stringify(await p.evaluate(() => lessonVideoState())));
  await p.screenshot({ path: 'notation2.png' });
  console.log('errors', errs);
  await b.close();
})();
