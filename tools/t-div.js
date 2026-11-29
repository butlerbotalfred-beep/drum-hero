const robot = require('./rig/robot-arcade');
(async () => {
  const { browser, page, errors } = await robot.open(process.argv[2], { viewport: { width: 1280, height: 720 } });
  for (const div of [1, 2, 3, 4]) {
    const r = await page.evaluate(async div => { prefs.click = true; prefs.clickDiv = div; window.__c = [];
      if (!window.__o) { window.__o = clickAt; clickAt = function (t, a, d) { __c.push([Math.round(performance.now() - game.start + (t - actx.currentTime) * 1000), a === 'sub' ? 's' : a ? 'A' : 'b']); return __o(t, a, d); }; }
      openReady('g-verse', { back: 'home' }); go('play'); await new Promise(r => setTimeout(r, 6000));
      const out = { beatMs: Math.round(game.beatMs), c: __c.filter(x => x[0] >= 0).slice(0, 9) }; stopGame(false); return out; }, div);
    console.log(div, JSON.stringify(r));
  }
  await page.evaluate(() => { openReady('g-verse', { back: 'home' }); go('play'); });
  await page.waitForTimeout(3000); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  const seen = [];
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { game.menu = PAUSE_ACTS.indexOf('Click'); pauseAct(game.menu); }); seen.push(await page.evaluate(() => document.querySelectorAll('#pauseActs .act')[5].textContent)); }
  console.log(seen.join(' | '), errors);
  await browser.close();
})();
