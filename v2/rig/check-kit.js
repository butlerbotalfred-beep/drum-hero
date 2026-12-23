// The real drum kit: is it unpacked, does every pad sound start on time, and how loud is each stroke?
//   node rig/check-kit.js [app.html]
const robot = require('./robot'); const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
(async () => {
  const { browser, page, errors } = await robot.open(app, { viewport: { width: 1280, height: 720 }, connect: false });
  await page.waitForFunction(() => !!KIT, null, { timeout: 15000 });
  const rows = await page.evaluate(async () => {
    const out = [];
    const sounds = [['kick'], ['snare'], ['snare', 'xstick'], ['tom1'], ['tom2'], ['tom3'], ['hihat'], ['hihat', 'open'], ['hhpedal'], ['ride'], ['ride', 'bell'], ['crash1'], ['crash2']];
    for (const [pad, art] of sounds) for (const vel of [20, 50, 90, 118, 127]) {
      const sr = 48000, off = new OfflineAudioContext(1, sr * 2, sr);
      actx = off; wireAudio();
      drumSound(pad, vel, 0.5, art);
      const d = (await off.startRendering()).getChannelData(0);
      let peak = 0, first = -1, sq = 0;
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sq += a * a; }
      for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > peak * 0.1) { first = i; break; }
      out.push({ sound: pad + (art ? '.' + art : ''), vel, peakDb: +(20 * Math.log10(peak || 1e-9)).toFixed(1), rmsDb: +(10 * Math.log10(sq / d.length || 1e-12)).toFixed(1), onsetMs: +((first / sr - 0.5) * 1000).toFixed(1) });
    }
    // A closed stroke 150 ms after an open one must cut the ring short.
    const ring = async closed => { const sr = 48000, off = new OfflineAudioContext(1, sr * 2, sr); actx = off; wireAudio(); drumSound('hihat', 110, 0.1, 'open'); if (closed) drumSound('hihat', 60, 0.25); const d = (await off.startRendering()).getChannelData(0); let q = 0; for (let i = Math.round(0.6 * sr); i < sr; i++) q += d[i] * d[i]; return 10 * Math.log10(q / (0.4 * sr) + 1e-12); };
    out.push({ sound: 'open hi-hat ring 0.6-1.0 s', open: +(await ring(false)).toFixed(1), choked: +(await ring(true)).toFixed(1) });
    return out;
  });
  let bad = 0;
  for (const r of rows) { if (r.onsetMs != null && (r.onsetMs < -0.5 || r.onsetMs > 6)) bad++; console.log(JSON.stringify(r)); }
  const ch = rows[rows.length - 1]; if (!(ch.choked < ch.open - 15)) bad++;
  console.log(bad ? 'FAIL: ' + bad + ' problems' : 'ok: every sound starts within 6 ms of its time and the open hi-hat is choked', errors.length ? errors.join('; ') : '');
  await browser.close(); process.exit(bad ? 1 : 0);
})();
