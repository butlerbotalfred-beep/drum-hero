// Listen first must be heard with Backing volume at 0 and Backing drums Off.
//   node rig/check-listen-volume.js [app.html]
const robot = require('./robot');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
(async () => {
  const { browser, page, errors } = await robot.open(app, { viewport: { width: 1280, height: 720 }, connect: false });
  const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(40); } };
  await page.click('#connect');
  await key('ArrowDown'); await key('Enter'); await key('Enter'); await key('Enter'); await key('Enter');
  const peak = async (vol, listen) => {
    await page.evaluate(([vol, listen]) => {
      prefs.backVol = vol; prefs.backing = 'off'; prefs.click = false; ensureAudio();
      if (backBus) backBus.gain.value = backGain();
      if (!window.__an) { window.__an = actx.createAnalyser(); window.__an.fftSize = 2048; master.connect(window.__an); }
      window.__pk = 0; clearInterval(window.__iv);
      const buf = new Float32Array(2048);
      window.__iv = setInterval(() => { window.__an.getFloatTimeDomainData(buf); for (const v of buf) window.__pk = Math.max(window.__pk, Math.abs(v)); }, 20);
      go('play', { listen });
    }, [vol, listen]);
    await page.waitForFunction(() => performance.now() > game.start + 150, null, { timeout: 15000 });   // past the count-in clicks
    await page.evaluate(() => { window.__pk = 0; });
    await page.waitForTimeout(3500);
    const r = await page.evaluate(() => ({ pk: window.__pk, listen: !!game.listen }));
    await page.evaluate(() => { muteRun(game); go('ready'); });
    await page.waitForTimeout(300);
    return r;
  };
  const a = await peak(0, true), b = await peak(80, true);
  let ok = true;
  const say = (pass, t) => { console.log((pass ? 'PASS  ' : 'FAIL  ') + t); if (!pass) ok = false; };
  say(a.listen && a.pk > 0.05, 'Listen at Backing volume 0% is heard (peak ' + a.pk.toFixed(3) + ')');
  say(b.listen && b.pk > a.pk, 'Listen at 80% is louder than at 0% (peak ' + b.pk.toFixed(3) + ')');
  say(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
  await browser.close();
  process.exit(ok ? 0 : 1);
})();
