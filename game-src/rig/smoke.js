// Quick look at every screen of the new build: page errors and one screenshot per screen.
//   node rig/smoke.js [app.html] [outDir] [width] [height]
const robot = require('./robot');
const path = require('path');
const fs = require('fs');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
const out = process.argv[3] || path.join(__dirname, '..', 'shots');
const width = +process.argv[4] || 1280, height = +process.argv[5] || 720;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const { browser, page, errors } = await robot.open(app, { viewport: { width, height }, connect: false });
  const shot = async name => { await page.waitForTimeout(150); await page.screenshot({ path: path.join(out, name + '.png') }); };
  const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(40); } };
  const where = () => page.evaluate(() => screen);
  await shot('1-home');
  await page.click('#connect'); await shot('1-home-connected');
  await key('ArrowDown'); await key('Enter'); await shot('2-library-heads');
  await key('Enter'); await shot('2-library-cats');
  await key('Enter'); await key('ArrowDown', 2); await shot('2-library-songs');
  await key('/'); await shot('2-library-info');
  await key('Escape'); await key('Enter'); await shot('3-ready');
  await key('ArrowDown', 2); await key('Enter'); await key('ArrowDown', 2); await shot('3-ready-adjust');
  await key('Enter'); await key('ArrowUp', 2); await key('Enter');
  await page.waitForTimeout(2500); await shot('4-play');
  console.log('on', await where());
  await page.evaluate(() => { game.start = performance.now() - game.end - 1300; });
  await page.waitForTimeout(400); await shot('5-results');
  console.log('on', await where());
  await key('/'); await shot('5-results-details');
  await page.evaluate(() => go('settings'));
  for (let i = 0; i < 10; i++) { await shot('6-settings-' + i); await key('ArrowDown'); }
  await key('ArrowDown', 4); await key('Enter'); await shot('6-settings-kit-pane');
  console.log(errors.length ? errors.join('\n') : 'no page errors');
  await browser.close();
})();
