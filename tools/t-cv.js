const robot = require('./rig/robot-arcade');
(async () => {
  const { browser, page, errors } = await robot.open(process.argv[2], { viewport: { width: 1280, height: 720 } });
  await page.evaluate(() => { openReady('g-verse', { back: 'home' }); go('play'); });
  await page.waitForTimeout(3000); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const b0 = await page.evaluate(() => ({ lbl: $('clickLbl').textContent, g: clickGain() }));
  const r = await page.evaluate(() => { const r = $('clickTrack').getBoundingClientRect(); return { x: r.left, w: r.width, y: r.top + r.height / 2 }; });
  await page.mouse.move(r.x + r.w * 0.2, r.y); await page.mouse.down(); await page.mouse.move(r.x + r.w * 0.1, r.y, { steps: 4 }); await page.mouse.up();
  const b1 = await page.evaluate(() => ({ lbl: $('clickLbl').textContent, v: prefs.clickVol, paused: !!game.paused }));
  await page.screenshot({ path: process.argv[3] });
  await page.keyboard.press(' '); await page.waitForTimeout(400);
  console.log(JSON.stringify([b0, b1, await page.evaluate(() => game.cbus.gain.value)]), errors);
  await browser.close();
})();
