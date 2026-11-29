const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('http://127.0.0.1:43299/');
  const T = 'I Know A Name';
  await p.waitForFunction(t => typeof userCharts !== 'undefined' && userCharts.some(c => c.title === t && c.audioName), T, { timeout: 240000 });
  await p.evaluate(t => { const c = userCharts.find(c => c.title === t); openReady(c.id); }, T);
  await p.waitForFunction(() => !!songAudio.src && songAudio.readyState >= 2, null, { timeout: 120000 });
  console.log('prefs', await p.evaluate(() => JSON.stringify({ click: prefs.click, backVol: prefs.backVol, audVol: prefs.audVol, backing: prefs.backing })));
  await p.evaluate(() => { window.__c = []; const o = clickAt; clickAt = function (t, a, d) { __c.push({ songT: Math.round(performance.now() - game.start + (t - actx.currentTime) * 1000), accent: !!a, bus: d ? d.gain.value : null, ctx: actx.state }); return o(t, a, d); };
    rd.mode = 'practice'; rd.section = 'all'; rd.loop = 1; rd.bpm = cur.bpm; go('play'); });
  await p.waitForTimeout(1500); await p.keyboard.press('Enter');
  await p.waitForTimeout(16000);
  const r = await p.evaluate(() => ({ c: __c, beats: game.beats.slice(0, 14).map(b => Math.round(b.t)), beatMs: game.beatMs, pulses: game.chart.pulses, songT: performance.now() - game.start, vol: songAudio.volume, countBeats: game.countBeats }));
  console.log(JSON.stringify(r));
  await b.close();
})();
