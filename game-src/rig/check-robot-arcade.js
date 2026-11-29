// The scoring checks of test 0.3, run against the arcade build: the robot plays charts through simulated MIDI and the
// app must score them exactly as v2 did. Windows: Perfect within 35 ms, Good within 75 ms, OK within 120 ms.
//   node rig/check-robot-arcade.js [path/to/index.html]      about 13 minutes, charts are played in real time
const robot = require('./robot-arcade');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');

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

  // Volume is judged against the player's own level per drum (14 November 2026, chosen by Michael), not against
  // the written numbers. Each case starts from a player the game has never heard.
  const fresh = () => page.evaluate(() => { prefs.lvl = {}; savePrefs(); });
  await fresh();
  const dynOk = await robot.perform(page, { chart: 'g-form', range: 1, dyn: '28' });
  expect('g-form build, written velocities: volume %', dynOk.log.dyn, 100);
  // A steady medium hit, the case from Michael's kit: fits within one song and stays fitted.
  await fresh();
  const steady1 = await robot.perform(page, { chart: 'g-floor4', velocity: 62, dyn: '28' });
  expect('g-floor4 at a steady 62, first song ever: volume 95 or more', steady1.log.dyn >= 95, true);
  const steady2 = await robot.perform(page, { chart: 'g-floor4', velocity: 62, dyn: '28' });
  // The one crash of the song stays judged at its written volume until four crashes have been heard (rule of 18 November).
  expect('g-floor4 at a steady 62, second song: volume %, all but the lone crash', steady2.log.dyn, 99);
  // A quiet kit (everything at 40%) is fitted too, and the level is saved.
  await fresh();
  const quiet = await robot.perform(page, { chart: 'g-verse', velScale: 0.4, dyn: '28' });
  expect('g-verse on a kit at 40% volume: volume 95 or more', quiet.log.dyn >= 95, true);
  const kept = await page.evaluate(() => { const l = (store.get(PREF_KEY, {}).lvl || {}); return { kick: l.kick && l.kick.b < -20 && l.kick.n > 0, xstick: !!l['snare:xstick'] }; });
  expect('the learnt level is saved, per drum and per special sound', kept, { kick: true, xstick: true });
  // A change of level shows until the game has heard enough: written velocities right after the quiet kit read too loud.
  const jump = await robot.perform(page, { chart: 'g-verse', dyn: '28' });
  expect('g-verse at written volume right after the quiet kit: volume under 80', jump.log.dyn < 80, true);
  // Loud against soft is still judged: ghost notes and backbeats played alike lose volume, twice running.
  await fresh();
  const flat1 = await robot.perform(page, { chart: 'c-ghost2', velocity: 70, dyn: '28' });
  const flat2 = await robot.perform(page, { chart: 'c-ghost2', velocity: 70, dyn: '28' });
  expect('c-ghost2 with every hit at 70: volume under 95, first and second song', flat1.log.dyn < 95 && flat2.log.dyn < 95, true);
  expect('c-ghost2 with every hit at 70: the problem line gives the hits that were off', /Too soft on Snare: \d+ of \d+ hits at 70, aim 1\d\d\./.test(flat2.text), true);
  await fresh();
  const ghosts = await robot.perform(page, { chart: 'c-ghost2', dyn: '28' });
  expect('c-ghost2 as written: volume %', ghosts.log.dyn, 100);
  // With strictness off nothing is judged, and the level is still learnt.
  await fresh();
  const off = await robot.perform(page, { chart: 'c-ghost2', velocity: 70, dyn: '0' });
  expect('strictness off: no volume in the log, level learnt', [off.log.dyn, await page.evaluate(() => prefs.lvl.snare.n > 0)], [null, true]);
  await fresh();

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
