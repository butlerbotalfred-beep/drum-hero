// Does the attached recording actually play, and audibly, when a lesson chart is started the way a player starts it?
const robot = require('./rig/robot-arcade'); const base = require('./rig/robot');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:43217/');
  await page.waitForFunction(() => userCharts.length >= 6, null, { timeout: 20000 });
  const prefsNow = await page.evaluate(() => ({ backing: prefs.backing, audVol: prefs.audVol, backVol: prefs.backVol }));
  console.log('default prefs', JSON.stringify(prefsNow));
  for (const title of ['Rob Brown tom beat 1', 'Cincala build 1']) {
    for (const mode of ['perform', 'practice']) {
      await page.evaluate(([t, mode]) => { if (game) stopGame(false); const c = userCharts.find(x => x.title === t); openReady(c.id, { back: 'home' }); rd.mode = mode; screenApi.ready.render(); }, [title, mode]);
      await page.waitForTimeout(600);
      const ready = await page.evaluate(() => ({ src: !!songAudio.src, dur: songAudio.duration, text: document.querySelector('.view:not([hidden])')?.innerText.replace(/\n+/g, ' | ').slice(0, 400) }));
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^start/i.test(x.innerText.trim()) && x.offsetWidth); if (b) b.click(); else startGame(); });
      const samples = [];
      for (let i = 0; i < 14; i++) { await page.waitForTimeout(1000); samples.push(await page.evaluate(() => game ? [Math.round(performance.now() - game.start), game.useAudio, songAudio.paused, +songAudio.volume.toFixed(3), +songAudio.currentTime.toFixed(2), audAlt.paused, +audAlt.volume.toFixed(3)] : null)); }
      console.log('\n' + title, mode, JSON.stringify(ready)); console.log(' [songT, useAudio, paused, vol, pos, altPaused, altVol]'); samples.forEach(s => console.log(' ', JSON.stringify(s)));
      await page.evaluate(() => { if (game) stopGame(false); });
    }
  }
  console.log(errors.length ? 'ERRORS ' + errors.join(' ; ') : 'no page errors');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
