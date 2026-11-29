// Checks the band-backing lessons on a test copy of the game served at http://127.0.0.1:43218/ (node server.mjs there).
// 1) the loader adds the 4-channel lessons, and replaces an older copy in place; 2) the robot plays both lessons
// (sync and scoring unchanged); 3) the band and drum channels reach their own nodes and the drum fader works;
// 4) the /mixer page decodes 4 channels.
const { chromium } = require('playwright');
const base = require('./rig/robot'), robot = require('./rig/robot-arcade');
const URL = 'http://127.0.0.1:43218/';
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.addInitScript(base.fakeMidi);
  await page.goto(URL);
  await page.waitForFunction(() => userCharts.filter(c => /Rob Brown/.test(c.title)).length === 2 && userCharts.length >= 6, null, { timeout: 30000 });
  const first = await page.evaluate(async () => { const o = []; for (const c of userCharts.filter(c => /Rob Brown/.test(c.title))) { const f = await idbGet('audio:' + c.id); o.push({ title: c.title, id: c.id, stem: !!c.drumStem, audio: c.audioName, size: f && f.size }); } return o; });
  console.log('fresh load:', JSON.stringify(first));
  // Pretend this browser had the older (rev 2) lessons: they must be replaced in place, same ids.
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('dhLessonsLoaded')); for (const k in d) if (k.startsWith('alt-ccm')) d[k] = 2;
    localStorage.setItem('dhLessonsLoaded', JSON.stringify(d)); for (const c of userCharts) if (/Rob Brown/.test(c.title)) { delete c.drumStem; c.audioName = 'old.clip.wav'; } saveCharts(); });
  await page.reload(); await page.waitForTimeout(4000);
  const again = await page.evaluate(() => userCharts.filter(c => /Rob Brown/.test(c.title)).map(c => ({ id: c.id, stem: !!c.drumStem, audio: c.audioName })));
  console.log('after upgrade:', JSON.stringify(again), 'charts', await page.evaluate(() => userCharts.length));
  await base.connectKit(page);
  if (!process.env.SKIP_PLAY) for (const c of first) {
    // Listen to the channels while the robot plays: band and drums are measured at their own nodes.
    const res = await robot.perform(page, { chart: c.id });
    console.log(c.title, '| notes', res.notes, 'perfect', res.perfect, 'good', res.good, 'ok', res.ok, 'miss', res.miss, '| stars', res.stars);
  }
  const lv = await page.evaluate(async () => {
    const id = userCharts.find(c => /tom beat 1/.test(c.title)).id;
    const meter = node => { const a = actx.createAnalyser(); a.fftSize = 2048; node.connect(a); return a; };
    const rms = a => { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); return Math.sqrt(b.reduce((s, x) => s + x * x, 0) / b.length); };
    const out = { nodes: stemNodes.size, levels: [] };
    for (const drums of [100, 0]) {
      prefs.stemDrums = drums; stemLevel();
      openReady(id, { back: 'home' }); for (let i = 0; i < 100 && !songAudio.src; i++) await new Promise(r => setTimeout(r, 100));
      await new Promise(r => setTimeout(r, 300)); go('play', {});
      const ms = [...stemNodes.values()].map(n => ({ band: meter(n.band), drums: meter(n.dg) }));
      const acc = { band: 0, drums: 0 }; let k = 0;
      await new Promise(r => { const iv = setInterval(() => { for (const m of ms) { acc.band = Math.max(acc.band, rms(m.band)); acc.drums = Math.max(acc.drums, rms(m.drums)); acc.vol = songAudio.volume; acc.t = songAudio.currentTime; acc.paused = songAudio.paused; } if (++k > 150) { clearInterval(iv); r(); } }, 100); });
      stopGame(false);
      out.levels.push({ el: [acc.vol, acc.t, acc.paused], drumsPref: drums, bandRms: +acc.band.toFixed(4), drumsRms: +acc.drums.toFixed(4) });
    }
    prefs.stemDrums = 100; return out;
  }).catch(e => ({ err: String(e) }));
  console.log('channels:', JSON.stringify(lv));
  const mp = await ctx.newPage(); mp.on('pageerror', e => errors.push('MIXER ' + e.message));
  await mp.goto(URL + 'mixer');
  await mp.waitForFunction(() => !document.getElementById('play').disabled, null, { timeout: 20000 });
  console.log('mixer:', JSON.stringify(await mp.evaluate(() => ({ songs: [...document.querySelectorAll('.song')].map(b => b.innerText.replace(/\s+/g, ' ')), channels: buf.numberOfChannels, secs: +buf.duration.toFixed(1) }))));
  await mp.click('#play'); await mp.waitForTimeout(1500);
  console.log('mixer playing at', await mp.evaluate(() => position().toFixed(2)), 's');
  await mp.screenshot({ path: process.argv[2] || 'mixer.png' });
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
