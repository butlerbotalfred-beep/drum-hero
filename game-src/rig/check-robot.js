// Test 0.3: the robot plays charts through simulated MIDI, and v2 scores it as its timing windows say it should.
// v2 windows: Perfect within 35 ms, Good within 75 ms, OK within 120 ms.
//   node rig/check-robot.js [path/to/index.html]
const robot = require('./robot');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'baseline', 'v2', 'index.html');

(async () => {
  const { browser, page, errors } = await robot.open(app);
  const rows = [];
  let fail = 0;
  const expect = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fail++; rows.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${JSON.stringify(got)}${ok ? '' : ' want ' + JSON.stringify(want)}`); };

  // Timing: every scored note should land in the window its lateness belongs to.
  // A hit is credited to the nearest note on that pad, so the lateness under test must stay below half the gap
  // between two notes on one pad. The single stroke roll (rud1) is slowed to 60 BPM for that reason: at its own
  // tempo its notes are 167 ms apart, and a hit 100 ms late is correctly scored as 67 ms early on the next note.
  for (const [chart, tempo] of [['g-verse', null], ['s-68', null], ['rud1', 60], ['t-floor8', 60]]) {
    for (const [off, grade] of [[0, 'perfect'], [30, 'perfect'], [60, 'good'], [100, 'ok'], [-60, 'good']]) {
      const r = await robot.perform(page, { chart, offsetMs: off, tempo, dyn: '0' });
      const scored = r.perfect + r.good + r.ok + r.miss;
      const want = { perfect: 0, good: 0, ok: 0, miss: 0 }; want[grade] = scored;
      expect(`${chart}${tempo ? ' at ' + tempo + ' BPM' : ''}, ${off} ms`, { perfect: r.perfect, good: r.good, ok: r.ok, miss: r.miss }, want);
      if (off > 0 && Math.abs(r.log.off - off) > 2) { fail++; rows.push(`FAIL  ${chart} ${off} ms: logged average offset ${r.log.off}`); }
    }
  }
  // The nearest-note rule itself: rud1 at its own tempo, 100 ms late, is scored as early Good hits on the following notes.
  const dense = await robot.perform(page, { chart: 'rud1', offsetMs: 100, dyn: '0' });
  expect('rud1 at its own tempo, 100 ms late: credited to the next note as Good, last hit has no note left', { atOwnTempo: dense.log.bpm === dense.log.native, good: dense.good, ok: dense.ok, miss: dense.miss, earlyOnAverage: dense.log.off < 0 }, { atOwnTempo: true, good: dense.notes - 1, ok: 0, miss: 1, earlyOnAverage: true });

  // 150 ms late is outside every window: nothing is hit.
  const lateR = await robot.perform(page, { chart: 'g-verse', offsetMs: 150, dyn: '0' });
  expect('g-verse, 150 ms (outside all windows)', lateR.log.pct, 0);

  // Volume: written velocities score 100% volume; flat velocity on a build does not.
  const dynOk = await robot.perform(page, { chart: 'g-form', range: 1, dyn: '28' });
  expect('g-form build, written velocities: volume %', dynOk.log.dyn, 100);
  const flat = await robot.perform(page, { chart: 'g-form', range: 1, velocity: 90, dyn: '28' });
  expect('g-form build, flat velocity 90: volume under 100', flat.log.dyn < 100, true);
  const soft = await robot.perform(page, { chart: 'g-verse', velScale: 0.4, dyn: '28' });
  expect('g-verse at 40% volume: volume under 50', soft.log.dyn < 50, true);

  // Articulation and skipped notes.
  const noArt = await robot.perform(page, { chart: 'g-verse', dropArt: true, dyn: '0' });
  expect('g-verse without cross-stick reports wrong sound', /wrong sound/.test(noArt.text), true);
  const skip = await robot.perform(page, { chart: 'g-verse', skipEvery: 4, dyn: '0' });
  expect('g-verse skipping every 4th note: misses equal skipped scored notes', skip.miss > 0 && skip.miss <= skip.skipped, true);

  // Tempo and section controls are honoured.
  const slow = await robot.perform(page, { chart: 'g-verse', tempo: 60, dyn: '0' });
  expect('g-verse at 60 BPM logged tempo', slow.log.bpm, 60);
  const back = await robot.perform(page, { chart: 'g-verse', range: 0, dyn: '0' });
  expect('next run without a tempo plays at the chart\'s own tempo, not the remembered 60', back.log.bpm, back.log.native);

  // Seeded jitter repeats exactly.
  const j1 = await robot.perform(page, { chart: 'rud1', jitterMs: 50, seed: 7, dyn: '0' });
  const j2 = await robot.perform(page, { chart: 'rud1', jitterMs: 50, seed: 7, dyn: '0' });
  expect('seeded jitter repeats', [j2.perfect, j2.good, j2.ok, j2.miss], [j1.perfect, j1.good, j1.ok, j1.miss]);
  expect('jitter of 50 ms produces some Good hits', j1.good > 0, true);

  expect('page errors', errors, []);
  console.log(rows.join('\n'));
  console.log(fail ? `\n${fail} FAILED` : '\nAll robot checks passed');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
