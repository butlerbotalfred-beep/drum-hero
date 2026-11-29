// Imports the lesson charts into the arcade build the way a player would (chart file, then attached audio),
// then has the robot drummer play each one and records the game's own note times for an audio sync check.
const robot = require('./rig/robot-arcade');
const fs = require('fs'), path = require('path');
const OUT = '/Users/AlfredOS/Drum Hero/DrumHeroLessons/out';
const sets = [['cincala-hand', '4-drum-builds', 4], ['robbrown-hand', 'alt-ccm-tom-beats', 2]];
(async () => {
  const { browser, page, errors } = await robot.open(path.join(__dirname, 'dist', 'index.html'), { viewport: { width: 1280, height: 720 } });
  const report = [];
  for (const [dir, name, n] of sets) for (let i = 1; i <= n; i++) {
    const base = path.join(OUT, dir, `${name}-ex${i}`);
    const title = JSON.parse(fs.readFileSync(base + '.drumhero.json')).title;
    await page.setInputFiles('#chartFile', base + '.drumhero.json');
    const id = await page.waitForFunction(t => { const c = userCharts.filter(x => x.title === t).pop(); return c && c.id; }, title).then(h => h.jsonValue());
    await page.evaluate(id => { audioFor = id; }, id);
    await page.setInputFiles('#audioFile', base + '.clip.wav');
    await page.waitForFunction(id => !!chartById(id).audioName, id);
    const info = await page.evaluate(id => { const c = chartById(id); const r = buildRun(c, { bpm: c.bpm });
      return { audioName: c.audioName, audioOffset: c.audioOffset, notes: r.notes.map(x => ({ t: x.t, pad: x.pad })) }; }, id);
    const res = await robot.perform(page, { chart: id });
    report.push({ file: base, title, id, audioName: info.audioName, audioOffset: info.audioOffset, noteTimes: info.notes,
      result: { notes: res.notes, played: res.played, perfect: res.perfect, good: res.good, ok: res.ok, miss: res.miss, stars: res.stars } });
    console.log(title, '|', res.notes, 'notes | perfect', res.perfect, 'good', res.good, 'ok', res.ok, 'miss', res.miss, '| stars', res.stars, '| audio', info.audioName, '@', info.audioOffset, 'ms');
  }
  fs.writeFileSync(path.join(OUT, 'game-check.json'), JSON.stringify(report));
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
