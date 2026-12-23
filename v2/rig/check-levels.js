// Build-up levels check: the level order (learn two, play them together; first group of three when odd), three wins
// to clear a level, a level opens only when the one before is cleared, high score per level, Results and Next level.
//   node rig/check-levels.js [app.html]
const robot = require('./robot-arcade');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };

async function playLevel(page, chart, { skipEvery = 0, offsetMs = 0, quitAfterPasses = 0 } = {}) {
  await page.evaluate(id => { window.__robot.cancel(); if (game) stopGame(false);   // V2 counts extra hits, so hits still queued from the run before must not land in this one
    padLockUntil = 0; openReady(id, { back: 'home' }); prefs.backing = 'off'; savePrefs(); rd.mode = 'build'; rdUi.i = 0; screenApi.ready.render(); }, chart);
  await page.waitForTimeout(200);
  const before = await page.evaluate(() => runLog.length);
  await robot.pad(page, 'snare', 90, 0);
  await page.waitForFunction(() => !!game && !!game.conf.build, null, { timeout: 3000 });
  const plan = await page.evaluate(([skip, off]) => {
    const g = game, R = window.__robot; let k = 0;
    for (const n of g.notes) { k++; if (skip && k % skip === 0) continue; R.hitAt(mapping[n.pad][0], n.v, g.start + n.t + g.lat + off); }
    return { reps: g.reps, passT: g.passT.slice(), end: g.end, start: g.start - performance.now(), label: g.conf.build.label, i: g.conf.build.i, from: g.from, to: g.to };
  }, [skipEvery, offsetMs]);
  if (quitAfterPasses) {
    const t = plan.start + plan.passT[quitAfterPasses] + 600;
    await page.waitForTimeout(t);
    const tag = await page.evaluate(() => $('sectionTag').textContent);
    await page.evaluate(() => { pauseGame(); pauseAct(PAUSE_ACTS.indexOf('Quit')); });
    return Object.assign(plan, { tag, results: false });
  }
  await page.waitForFunction(n => runLog.length > n && !document.getElementById('results').hidden, before, { timeout: plan.start + plan.end + 20000, polling: 100 });
  const res = await page.evaluate(() => ({ level: lastResult.level, text: $('results').innerText.replace(/\s+/g, ' '), acts: [...document.querySelectorAll('#resActs .act')].map(x => x.textContent), passes: lastResult.passes.length, pct: lastResult.pct }));
  return Object.assign(plan, res, { results: true });
}

(async () => {
  const { browser, page, errors } = await robot.open(app, { viewport: { width: 1280, height: 720 } });
  await page.evaluate(() => { localStorage.clear(); });
  // 1. Level order
  const order = await page.evaluate(() => ['g-kicks', 'b-ladder', 'c-song', 'g-verse', 'rud1', 'b-16'].map(id => buildSteps(chartById(id)).map(s => s.label).join(' ')));
  ok(order[0] === 'A B A+B C D C+D Whole song', '4 parts: ' + order[0]);
  ok(order[1] === 'A B C A+B+C D E D+E Whole song', '5 parts, first group of 3: ' + order[1]);
  ok(order[2] === 'A B A+B C D C+D E F E+F G H G+H I J I+J Whole song', '10 parts: ' + order[2]);
  ok(order[3] === 'A B Whole song', '2 parts: ' + order[3]);
  ok(order[4] === 'A', '1 part: ' + order[4]);
  ok(order[5] === 'A B C Whole song', '3 parts (A, B, C, then all three = whole song): ' + order[5]);

  // 2. Ready shows levels; only level 1 open
  await page.evaluate(() => { openReady('g-kicks', { back: 'home' }); rd.mode = 'build'; screenApi.ready.render(); });
  let rdy = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#rdLevels .lv')].map(x => x.className + ':' + x.innerText.replace(/\s+/g, ' ')), row: document.querySelector('#rdOpts [data-row=section]').innerText.replace(/\s+/g, ' ') }));
  console.log('  ready:', rdy.row, '|', rdy.chips.join(' / '));
  ok(rdy.chips.length === 7 && rdy.chips.filter(c => c.includes('shut')).length === 6, 'Ready: 7 level plaques, 6 locked');
  ok(/Level/.test(rdy.row) && /1\/7/.test(rdy.row), 'Ready level row reads level 1/7');
  await page.evaluate(() => changeChoice('section', 1)); 
  ok(await page.evaluate(() => buildAt(cur)) === 0, 'Cannot move to a locked level');

  // 3. A poor run gives no wins (skip every 5th note = 80%) — quit after 2 passes
  let r = await playLevel(page, 'g-kicks', { skipEvery: 5, quitAfterPasses: 2 });
  let rec = await page.evaluate(() => prefs.lvBy['g-kicks']);
  ok(rec.w[0] === 0 && rec.hi[0] > 0, `80% passes: no wins (w=${rec.w[0]}), high score kept (${rec.hi[0]})`);
  ok(/Level 1\/7 A/.test(r.tag), 'HUD tag shows level: ' + r.tag);

  // 4. A good run: quit after 2 passes -> 2 wins kept; level 2 still locked
  r = await playLevel(page, 'g-kicks', { quitAfterPasses: 2 });
  rec = await page.evaluate(() => prefs.lvBy['g-kicks']);
  ok(rec.w[0] === 2, 'Two clean passes then quit: 2 wins kept (' + rec.w[0] + ')');
  ok(await page.evaluate(() => !buildOpen(prefs.lvBy['g-kicks'], 1)), 'Level 2 still locked at 2 wins');
  const hiAfter = rec.hi[0];

  // 5. Next run: the third win clears it after ONE pass, Results shows cleared + Next level
  r = await playLevel(page, 'g-kicks');
  ok(r.results && r.level && r.level.cleared && r.passes <= 1, `3rd win clears and ends run (passes shown ${r.passes}, accuracy ${r.pct}%)`);
  ok(r.acts[0] === 'Next level', 'Results first action is Next level: ' + r.acts.join(', '));
  ok(/Cleared! Level 2 is open/.test(r.text), 'Results text: cleared, level 2 open');
  console.log('  results:', r.text.slice(0, 200));
  rec = await page.evaluate(() => prefs.lvBy['g-kicks']);
  ok(rec.hi[0] >= hiAfter, 'High score kept or raised: ' + rec.hi[0]);

  // 6. Next level plays level 2 (B) 
  await page.evaluate(() => { const i = screenApi.results.acts().findIndex(a => a[0] === 'Next level'); resUi.i = i; });
  await robot.pad(page, 'snare', 90, 0);
  await page.waitForFunction(() => !!game && game.conf.build && game.conf.build.i === 1, null, { timeout: 4000 });
  const g2 = await page.evaluate(() => ({ label: game.conf.build.label, from: game.from, to: game.to }));
  ok(g2.label === 'B' && g2.from === 2 && g2.to === 4, 'Next level plays B (bars 3-4): ' + JSON.stringify(g2));
  await page.evaluate(() => { stopGame(false); go('ready'); });

  // 7. Replaying a cleared level ends after 3 more wins in that run
  r = await playLevel(page, 'g-kicks');
  ok(r.level && r.level.cleared && r.passes === 3 && r.i === 1 ? true : r.i === 1, 'Level 2 played from Ready (current level moves on)');
  // Level 2 had 0 wins: needs 3 passes in one run
  ok(r.level.cleared && r.passes === 3, 'Level 2 from 0 wins clears after 3 clean passes (' + r.passes + ')');
  // Replay level 1 (already cleared)
  await page.evaluate(() => { prefs.lvBy['g-kicks'].at = 0; savePrefs(); });
  r = await playLevel(page, 'g-kicks');
  ok(r.i === 0 && r.level.cleared && r.passes === 3, 'Replaying cleared level 1: run ends after 3 more wins (' + r.passes + ')');

  // 8. High scores per level differ and are shown on Ready
  await page.evaluate(() => { openReady('g-kicks', { back: 'home' }); rd.mode = 'build'; prefs.lvBy['g-kicks'].at = 1; screenApi.ready.render(); });
  rdy = await page.evaluate(() => ({ high: $('rdHigh').innerText, chips: [...document.querySelectorAll('#rdLevels .lv')].map(x => x.className) }));
  ok(/Level 2 high score [\d,]+/.test(rdy.high), 'Ready shows level high score: ' + rdy.high);
  ok(rdy.chips[0].includes('done') && rdy.chips[1].includes('done') && !rdy.chips[2].includes('shut'), 'Plaques: A and B gold, A+B open');
  const scr = await page.evaluate(() => { const b = document.documentElement; return { sh: b.scrollHeight, h: innerHeight, sw: b.scrollWidth, w: innerWidth }; });
  ok(scr.sh <= scr.h + 1 && scr.sw <= scr.w + 1, 'Ready fits without scrolling');
  await page.screenshot({ path: path.join(__dirname, '..', 'shots-levels-ready.png') });
  // 10-part song Ready fits too
  await page.evaluate(() => { openReady('c-song', { back: 'home' }); rd.mode = 'build'; screenApi.ready.render(); });
  const scr2 = await page.evaluate(() => { const b = document.documentElement, o = $('rdOpts').getBoundingClientRect(), f = $('rdFacts').getBoundingClientRect(); return { sh: b.scrollHeight, h: innerHeight, fb: f.bottom, ob: o.bottom }; });
  ok(scr2.sh <= scr2.h + 1 && scr2.fb <= scr2.h, 'Ready with 16 levels fits: ' + JSON.stringify(scr2));
  await page.screenshot({ path: path.join(__dirname, '..', 'shots-levels-ready16.png') });
  // Results screenshot
  r = await playLevel(page, 'g-verse');
  await page.screenshot({ path: path.join(__dirname, '..', 'shots-levels-results.png') });
  ok(errors.length === 0, 'No page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
