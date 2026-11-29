// Test 0.4: build a realistic set of saved v2 data and store it as rig/fixtures/v2-snapshot.json.
// It drives v2: connects a kit, changes the pad mapping and settings, imports two songs through the file picker,
// attaches a recording, builds a setlist and plays six robot runs. The pad mapping and setlist are set through
// v2's own functions rather than by clicking. Then it captures everything v2 saved.
//   node rig/make-snapshot.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const robot = require('./robot');
const { capture, restore } = require('./snapshot');
const root = path.join(__dirname, '..');
const app = path.join(root, 'baseline', 'v2', 'index.html');
const out = path.join(__dirname, 'fixtures', 'v2-snapshot.json');
const audioFile = path.join(__dirname, 'fixtures', 'click-74bpm.wav');

// A 20 second mono WAV of clicks at 74 BPM, so the snapshot has a real attached recording.
function makeWav() {
  const sr = 22050, n = sr * 20, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const t = (i / sr) % (60 / 74); buf.writeInt16LE(t < 0.02 ? Math.round(Math.sin(i / sr * 6283) * 12000) : 0, 44 + i * 2); }
  fs.writeFileSync(audioFile, buf);
}

(async () => {
  makeWav();
  const { browser, page, errors } = await robot.open(app);

  // 1. Kit setup: a custom pad mapping (an extra note on Tom 1, a different cross-stick note).
  await page.evaluate(() => { mapping.tom1 = [48, 50, 60]; mapping.xstick = [37, 39]; saveMapping(); renderMap(); });

  // 2. Settings that differ from the defaults.
  await page.evaluate(() => {
    $('latency').value = 12; $('latency').dispatchEvent(new Event('input'));
    $('speed').value = 1.3; $('speed').dispatchEvent(new Event('input'));
    $('click').checked = false; $('click').dispatchEvent(new Event('change'));
    $('dyn').value = '18'; $('dyn').dispatchEvent(new Event('change'));
  });

  // 3. Two user songs, made from v2's own MIDI export of a 4/4 and a 6/8 chart, then imported as MIDI files.
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dh-snap-'));
  const mids = await page.evaluate(() => ['c-song', 's-68fill'].map(id => Array.from(chartToMidi(chartById(id)))));
  fs.writeFileSync(path.join(tmp, 'Sunday opener.mid'), Buffer.from(mids[0]));
  fs.writeFileSync(path.join(tmp, 'Six eight hymn.mid'), Buffer.from(mids[1]));
  await page.click('nav button[data-view=songsView]');
  await page.setInputFiles('#midiFile', path.join(tmp, 'Sunday opener.mid')); await page.waitForTimeout(300);
  await page.setInputFiles('#midiFile', path.join(tmp, 'Six eight hymn.mid')); await page.waitForTimeout(300);
  await page.evaluate(() => { openEditor(userCharts[0].id); });
  await page.fill('#edSecs', '1:Intro, 3:Verse, 7:Pre, 9:Chorus'); await page.dispatchEvent('#edSecs', 'change');

  // 4. A recording attached to the first song.
  await page.evaluate(() => { audioFor = userCharts[0].id; });
  await page.setInputFiles('#audioFile', audioFile); await page.waitForTimeout(600);

  // 5. A setlist of two lessons and the first user song.
  await page.evaluate(() => { setData.name = 'Sunday 15 November'; saveSet(); addToSet('g-verse'); addToSet('s-68'); addToSet(userCharts[0].id); });

  // 6. Six runs with different outcomes, so the practice log is not uniform.
  const ids = await page.evaluate(() => userCharts.map(c => c.id));
  const runs = [
    { chart: 'g-verse', dyn: '28' },
    { chart: 'g-verse', offsetMs: 60, dyn: '28' },
    { chart: 'g-form', range: 1, velocity: 90, dyn: '28' },
    { chart: 'rud1', tempo: 80, jitterMs: 50, seed: 3, dyn: '0' },
    { chart: 's-68', skipEvery: 5, dyn: '28' },
    { chart: ids[1], dyn: '28' },
  ];
  for (const r of runs) { const res = await robot.perform(page, r); console.log(r.chart, 'stars', res.stars, JSON.stringify(res.log)); }

  const snap = await capture(page);
  const expected = await page.evaluate(() => ({
    mapping, prefs, setData,
    runLog,
    userCharts: userCharts.map(c => ({ id: c.id, title: c.title, ts: c.ts, bpm: c.bpm, bars: c.bars, notes: c.notes.length, sections: c.sections, audioName: c.audioName || null, audioOffset: c.audioOffset == null ? null : c.audioOffset })),
  }));
  const v2 = fs.readFileSync(app);
  const file = { about: 'Saved data produced by Drum Hero v2 for migration tests (plan tests 0.4 and 14.1). Restore it with rig/snapshot.js.',
    madeWith: { app: 'baseline/v2/index.html', sha256: crypto.createHash('sha256').update(v2).digest('hex') },
    expected, snapshot: snap };
  fs.writeFileSync(out, JSON.stringify(file, null, 1));

  // Prove the snapshot is complete: load it into a brand-new browser profile and compare what v2 shows.
  const fresh = await robot.open(app);
  const empty = await fresh.page.evaluate(() => ({ log: runLog.length, charts: userCharts.length, set: setData.items.length }));
  await restore(fresh.page, snap);
  const back = await fresh.page.evaluate(async () => ({
    mapping, prefs, setData, runLog,
    userCharts: userCharts.map(c => ({ id: c.id, title: c.title, ts: c.ts, bpm: c.bpm, bars: c.bars, notes: c.notes.length, sections: c.sections, audioName: c.audioName || null, audioOffset: c.audioOffset == null ? null : c.audioOffset })),
    audioBytes: (await idbGet('audio:' + userCharts[0].id)).size,
  }));
  const same = k => JSON.stringify(back[k]) === JSON.stringify(expected[k]);
  const report = { freshProfileWasEmpty: empty.log === 0 && empty.charts === 0 && empty.set === 0, mapping: same('mapping'), prefs: same('prefs'), setlist: same('setData'), log: same('runLog'), userCharts: same('userCharts'),
    audioBytes: back.audioBytes, audioExpected: fs.statSync(audioFile).size, logRuns: back.runLog.length, songs: back.userCharts.length, setItems: back.setData.items.length,
    errors: errors.concat(fresh.errors) };
  console.log(JSON.stringify(report, null, 1));
  console.log('wrote', out, fs.statSync(out).size, 'bytes');
  await fresh.browser.close(); await browser.close();
  const ok = report.freshProfileWasEmpty && report.mapping && report.prefs && report.setlist && report.log && report.userCharts && report.audioBytes === report.audioExpected && !report.errors.length;
  process.exit(ok ? 0 : 1);
})();
