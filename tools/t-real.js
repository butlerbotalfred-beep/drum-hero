// Checks the lesson video add-on against the live game on this Mac, in a throwaway Chrome profile (not Michael's).
// run from tools/game-rig:  node t-real.js "<out dir>"
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', TITLE = 'I Know A Name';
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:43217/');
  await p.waitForFunction(t => typeof userCharts !== 'undefined' && userCharts.some(c => c.title === t && /video/.test(c.audioName || '')) && typeof lessonVideoState === 'function', TITLE, { timeout: 180000 });
  const info = await p.evaluate(t => { const c = userCharts.find(c => c.title === t); openReady(c.id); return { bpm: c.bpm, audioOffset: c.audioOffset, audioName: c.audioName, bars: c.bars }; }, TITLE);
  console.log('chart', JSON.stringify(info));
  await p.waitForFunction(() => document.querySelector('#lv video').readyState >= 2 && !!songAudio.src, null, { timeout: 180000 });
  console.log('rows', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#rdOpts .opt')].map(d => d.textContent.replace(/\s+/g, ' ').trim()))));
  const robot = () => p.evaluate(() => {
    const byPad = {}; for (let n = 0; n < 128; n++) { const r = resolveNote(n); if (r.pad && !byPad[r.pad] && !r.art) byPad[r.pad] = n; }
    let k = 0, i = 0;
    const step = () => { const g = game; if (!g) return; const songT = performance.now() - g.start;
      while (i < g.notes.length && g.notes[i].t <= songT) { const n = g.notes[i++]; if (k++ % 6 !== 5 && byPad[n.pad] != null) onHit(byPad[n.pad], 100, 'midi'); }
      requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  const sample = async (n, tag) => { let worst = 0; for (let i = 0; i < n; i++) { await p.waitForTimeout(1000);
    const s = await p.evaluate(() => Object.assign(lessonVideoState(), { songT: game ? Math.round(performance.now() - game.start) : null, aud: songAudio.currentTime, audPaused: songAudio.paused, score: game && game.score }));
    if (s.want != null && s.songT > 1500) { worst = Math.max(worst, Math.abs(s.want - s.v) * 1000, s.audPaused ? 9999 : Math.abs(s.want - s.aud) * 1000); }
    console.log(tag, JSON.stringify(s)); } console.log(tag, 'worst video/audio error after 1.5 s (ms):', Math.round(worst)); };
  // Lesson mode, whole song
  await p.evaluate(() => { rd.mode = 'perform'; while (lessonVideoState && document.querySelector('[data-row="video"] b > span').textContent !== 'Lesson') { changeChoice('video', 1); screenApi.ready.render(); } });
  await p.screenshot({ path: out + '/1-ready.png' });
  await p.evaluate(() => go('play')); await p.waitForTimeout(4000);
  console.log('intro', JSON.stringify(await p.evaluate(() => lessonVideoState())));
  await p.screenshot({ path: out + '/2-intro.png' });
  await p.keyboard.press('Enter'); await robot();
  await p.waitForTimeout(1200); await p.screenshot({ path: out + '/3-fade.png' });
  await sample(14, 'lesson'); await p.screenshot({ path: out + '/4-lesson-play.png' });
  // Notation mode, second section, 80%
  await p.evaluate(() => { stopGame(false); go('ready'); }); await p.waitForTimeout(500);
  await p.evaluate(() => { rd.mode = 'practice'; rd.section = Math.min(3, cur.sections.length - 1); rd.bpm = Math.round(cur.bpm * 0.8); changeChoice('video', 1); screenApi.ready.render(); });
  console.log('rows2', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#rdOpts .opt')].map(d => d.textContent.replace(/\s+/g, ' ').trim()))));
  await p.evaluate(() => go('play')); await robot();
  await sample(12, 'notation'); await p.screenshot({ path: out + '/5-notation.png' });
  console.log('page errors', JSON.stringify(errs));
  await b.close();
})();
