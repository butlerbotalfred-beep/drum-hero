// How loud the app's own sounds are, measured without speakers.
//   node rig/loudness.js [app.html]
// Renders the first bars of a few songs through the app's own sound code into an offline audio context and reports,
// per song and backing volume: the highest sample (dBFS), the loudness (LUFS, K-weighted, 400 ms blocks above -70),
// and the share of samples that sit at the ceiling. Music on a streaming service sits near -14 LUFS.
// A build with wireAudio() and backingAt() (13 November 2026 onward) is measured through its limiter; an older
// build is measured the way it played: backing volume as a velocity scale, straight to the speakers.
const robot = require('./robot');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');

async function measure(page, o) {
  return page.evaluate(async o => {
    const c = allCharts().find(x => x.id === o.id);
    const run = buildRun(c, { from: 0, to: Math.min(o.bars || 8, c.bars), bpm: c.bpm });
    const sr = 44100, len = Math.ceil((run.end / 1000 + 1.5) * sr);
    const off = new OfflineAudioContext(2, len, sr);
    actx = off; noiseBuf = null; prefs.backVol = o.backVol;
    const wired = typeof wireAudio === 'function';
    if (wired) wireAudio(); else sndOut = off.destination;
    const t0 = 0.05;
    if (o.backing) for (const n of run.notes) {
      const t = t0 + Math.max(0, n.t) / 1000;
      if (typeof backingAt === 'function') backingAt(n, t);
      else drumSound(n.pad, Math.max(1, Math.round(n.v * o.backVol / 100)), t, n.art);
    }
    if (o.pads) for (const n of run.notes) { const keep = sndOut; drumSound(n.pad, n.v, t0 + Math.max(0, n.t) / 1000, n.art); sndOut = keep; }
    if (o.click) { const beat = 60000 / c.bpm; for (let i = 0; i * beat < run.end; i++) clickAt(t0 + i * beat / 1000, i % 4 === 0); }
    const buf = await off.startRendering();
    const d = buf.getChannelData(0);
    let peak = 0, top = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; if (a > 0.985) top++; }
    // K-weighting: a high shelf and a high-pass, then mean square over 400 ms blocks.
    const k = new OfflineAudioContext(1, len, sr);
    const src = k.createBufferSource(); const mono = k.createBuffer(1, len, sr); mono.copyToChannel(d, 0); src.buffer = mono;
    const shelf = k.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 1681; shelf.gain.value = 4;
    const hp = k.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.5;
    src.connect(shelf).connect(hp).connect(k.destination); src.start();
    const w = (await k.startRendering()).getChannelData(0);
    const block = Math.round(sr * 0.4), hop = Math.round(sr * 0.1), ms = [];
    for (let s = 0; s + block <= w.length; s += hop) { let q = 0; for (let i = s; i < s + block; i++) q += w[i] * w[i]; ms.push(q / block); }
    const lufs = m => -0.691 + 10 * Math.log10(2 * m);          // both channels carry the same signal
    const loud = ms.filter(m => m > 0 && lufs(m) > -70);
    const mean = loud.reduce((a, b) => a + b, 0) / Math.max(1, loud.length);
    const gated = loud.filter(m => lufs(m) > lufs(mean) - 10);
    const gmean = gated.reduce((a, b) => a + b, 0) / Math.max(1, gated.length);
    return { title: c.title, bpm: c.bpm, notes: run.notes.length, wired,
      peakDb: +(20 * Math.log10(peak || 1e-9)).toFixed(1), lufs: +lufs(gmean || 1e-12).toFixed(1), atCeiling: +(100 * top / d.length).toFixed(2) };
  }, o);
}

(async () => {
  const { browser, page, errors } = await robot.open(app, { viewport: { width: 1280, height: 720 }, connect: false });
  const ids = await page.evaluate(() => { const all = allCharts(); const pick = ['g-verse']; for (const c of all) if (pick.length < 5 && !pick.includes(c.id) && c.bars >= 4 && !/^r-/.test(c.id)) pick.push(c.id); return pick.filter(id => all.some(c => c.id === id)); });
  const rows = [];
  for (const id of ids) for (const backVol of [80, 100]) rows.push(Object.assign({ what: 'backing ' + backVol + '%' }, await measure(page, { id, backVol, backing: true })));
  rows.push(Object.assign({ what: 'backing 80% + click' }, await measure(page, { id: ids[0], backVol: 80, backing: true, click: true })));
  rows.push(Object.assign({ what: 'click only' }, await measure(page, { id: ids[0], backVol: 80, click: true })));
  rows.push(Object.assign({ what: 'pad sounds only' }, await measure(page, { id: ids[0], backVol: 80, pads: true })));
  rows.push(Object.assign({ what: 'backing 80% + click + pads' }, await measure(page, { id: ids[0], backVol: 80, backing: true, click: true, pads: true })));
  rows.push(Object.assign({ what: 'backing 30%' }, await measure(page, { id: ids[0], backVol: 30, backing: true })));
  for (const r of rows) console.log(`${r.what.padEnd(28)} ${String(r.title).slice(0, 30).padEnd(30)} peak ${String(r.peakDb).padStart(6)} dBFS   ${String(r.lufs).padStart(6)} LUFS   at ceiling ${r.atCeiling}%`);
  console.log(rows[0].wired ? 'measured through the limiter' : 'older build: no limiter, backing volume as velocity');
  if (errors.length) console.log(errors.join('\n'));
  await browser.close();
})();
