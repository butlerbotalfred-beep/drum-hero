const robot = require('./rig/robot-arcade');
(async () => {
  const { browser, page, errors } = await robot.open(process.argv[2], { viewport: { width: 1280, height: 720 } });
  await page.evaluate(() => { openReady('g-verse', { back: 'home' }); go('play'); });
  await page.waitForTimeout(3500); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const r = await page.evaluate(() => ({ acts: [...document.querySelectorAll('#pauseActs .act')].map(d => { const b = d.getBoundingClientRect(); return [d.textContent, Math.round(b.left), Math.round(b.right)]; }), click: prefs.click, w: innerWidth, cb: clickGain() }));
  console.log(JSON.stringify(r), errors);
  await page.screenshot({ path: process.argv[3] });
  await page.keyboard.press('Enter'); await page.keyboard.press(' '); await page.waitForTimeout(500);
  console.log(await page.evaluate(() => ({ click: prefs.click, cbus: game.cbus.gain.value, paused: !!game.paused })));
  await browser.close();
})();
