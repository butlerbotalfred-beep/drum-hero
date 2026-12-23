// Players and Drum school check: progress kept per player (the first player's old progress untouched), the players
// screen at start, adding and removing a player, and Drum school (lessons open one by one, forgiving timing, counting
// shown, crowd never boos, the short pause menu, stars and the next lesson).
//   node rig/check-kids.js [app.html]
const robot = require('./robot-arcade');
const base = require('./robot');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };
const shots = process.env.SHOTS || '';
const shot = async (page, name) => { if (shots) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(shots, name + '.png') }); } };

const connect = async page => { await page.evaluate(() => (document.getElementById('connect').offsetParent ? document.getElementById('connect') : document.getElementById('kidConnect')).click()); await page.waitForFunction(() => !!window.__robot.input.onmidimessage, null, { timeout: 3000 }); };
// Plays the Drum school lesson now on screen with the robot. late: ms added to every hit; every: hit one note in `every`.
async function kidPlay(page, { late = 0, every = 1, crowdLog = false } = {}) {
  await page.waitForFunction(() => !!game && game.chart.kid, null, { timeout: 4000 });
  const plan = await page.evaluate(([late, every]) => {
    const g = game, R = window.__robot; let k = 0;
    for (const n of g.notes) { if (k++ % every) continue; R.hitAt(mapping[n.pad][0], 90, g.start + n.t + g.lat + late); }
    return { end: g.end, start: g.start - performance.now(), n: g.notes.length, id: g.chart.id };
  }, [late, every]);
  const moods = [];
  if (crowdLog) for (let t = 0; t < plan.start + plan.end; t += 500) { await page.waitForTimeout(500); moods.push(await page.evaluate(() => SK.mood)); }
  await page.waitForFunction(() => screen === 'kids' && screenApi.kids.view === 'done', null, { timeout: plan.start + plan.end + 15000, polling: 100 });
  return Object.assign(plan, { moods, res: await page.evaluate(() => screenApi.kids.res) });
}

(async () => {
  // ---- 1. First run on a browser that already has progress: it all becomes the first player's, untouched ----
  let { browser, page, errors } = await robot.open(app, { viewport: { width: 1280, height: 720 } });
  const old = await page.evaluate(() => {
    localStorage.clear();
    const chart = { id: 'uOld1', title: 'Old song', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm: 80, bars: 1, notes: [{ p: 0, pad: 'snare', v: 90 }], sections: [{ name: 'A', bar: 0 }] };
    const raw = {
      'drumhero.charts.v1': JSON.stringify([chart]),
      'drumhero.log.v1': JSON.stringify([{ id: 'g-verse', title: 'Verse', d: 1, bpm: 72, native: 72, pct: 91, eff: 91, stars: 4, range: 'all' }]),
      'drumhero.play.v2': JSON.stringify({ latency: 23, lvBy: { 'g-kicks': { sig: 'x', w: [3], hi: [999], hp: [], at: 0 } }, padSounds: true }),
      'drumhero.set.v1': JSON.stringify({ name: 'Sunday', items: ['g-verse'] }),
    };
    for (const k in raw) localStorage.setItem(k, raw[k]);
    return raw;
  });
  await page.reload(); await page.waitForTimeout(400); await connect(page);
  let st = await page.evaluate(() => ({ screen, prof: JSON.parse(localStorage.getItem('drumhero.profiles.v1')), chip: $('whoChip').textContent, user: userCharts.map(c => c.title), log: runLog.length, lat: prefs.latency, lv: !!prefs.lvBy['g-kicks'], set: setData.items.length }));
  ok(st.prof && st.prof.list.map(p => p.name + (p.kid ? '*' : '')).join(',') === 'Michael,Joshua*' && st.prof.cur === 'main', 'players written down: Michael, Joshua (young player), Michael playing');
  ok(st.screen === 'home' && /Michael/.test(st.chip), 'test browser starts on Home with the player chip reading Michael');
  ok(st.user.join() === 'Old song' && st.log === 1 && st.lat === 23 && st.lv && st.set === 1, 'Michael keeps his songs, played log, latency, levels and setlist');
  // V2: the songs move from localStorage to IndexedDB (same content); every other old key is left exactly as it was.
  const rawSame = await page.evaluate(o => Object.keys(o).filter(k => k !== 'drumhero.play.v2').every(k => BIG(k) ? JSON.stringify(store.get(k, null)) === o[k] && localStorage.getItem(k) === null : localStorage.getItem(k) === o[k]), old);
  ok(rawSame, 'the old storage keys are left exactly as they were (songs moved to IndexedDB unchanged)');
  const jo = await page.evaluate(() => JSON.parse(localStorage.getItem('drumhero.u.joshua.play.v2')));
  ok(jo && jo.latency === 23 && jo.padSounds === true && !jo.lvBy, 'Joshua starts with the kit settings (latency, pad sounds) but no progress');
  await shot(page, 'k1-home');

  // ---- 2. The players screen, and switching to Joshua ----
  await page.click('#whoChip'); await page.waitForTimeout(150);
  st = await page.evaluate(() => ({ screen, tiles: [...document.querySelectorAll('#whoTiles .ptile > b')].map(b => b.textContent), legend: $('who').querySelector('.legend').innerText }));
  console.log('  tiles:', st.tiles);
  ok(st.screen === 'who' && st.tiles.join() === 'Michael,Joshua,Add player', 'players screen lists Michael, Joshua, Add player');
  await shot(page, 'k2-who');
  await robot.pad(page, 'tom3'); ok(await page.evaluate(() => screen) === 'home', 'Back (Tom 3) from players returns Home');
  await page.evaluate(() => go('who'));
  await robot.pad(page, 'tom2');   // to Joshua
  await Promise.all([page.waitForNavigation(), robot.pad(page, 'snare', 90, 0)]);
  await page.waitForTimeout(400); await connect(page);
  st = await page.evaluate(() => ({ screen, cur: profiles.cur, user: userCharts.length, log: runLog.length, set: setData.items.length, lat: prefs.latency, view: screenApi.kids.view, tiles: [...document.querySelectorAll('#kidPath .klesson')].map(x => x.className.includes('locked') ? 'L' : 'o').join('') }));
  ok(st.screen === 'kids' && st.cur === 'joshua', 'picking Joshua (snare) opens Drum school');
  ok(st.user === 0 && st.log === 0 && st.set === 0 && st.lat === 23, "Joshua's own empty songs, log and setlist; kit latency carried");
  ok(st.tiles === 'oLLLL', 'Drum school: lesson 1 open, the rest locked: ' + st.tiles);
  await shot(page, 'k3-kids');
  const n = await page.evaluate(() => KID_LESSONS.length);
  ok(n >= 12, n + ' Drum school lessons');
  const shape = await page.evaluate(() => KID_LESSONS.map(c => { return { id: c.id, bpm: c.bpm, bars: c.bars, sec: c.bars * c.pulses * 60 / c.bpm, sub: c.sub, words: c.say.split(/\s+/).length }; }));
  ok(shape.every(s => s.bpm <= 70 && s.sec <= 32), 'every lesson is slow (<=70 bpm) and short (<=32 s): ' + shape.map(s => Math.round(s.sec) + 's').join(' '));
  ok(shape.every(s => s.sub <= 2), 'no note faster than an eighth');
  ok(shape.every(s => s.words <= 14), 'one short line per lesson (most words: ' + Math.max(...shape.map(s => s.words)) + ')');

  // ---- 3. A locked lesson does not open; lesson 1 card ----
  await robot.pad(page, 'tom2'); await robot.pad(page, 'snare');
  ok(await page.evaluate(() => screenApi.kids.view) === 'path', 'a locked lesson stays shut');
  await robot.pad(page, 'tom1'); await robot.pad(page, 'snare');
  st = await page.evaluate(() => ({ view: screenApi.kids.view, text: $('kidCard').innerText.replace(/\s+/g, ' '), legend: $('kids').querySelector('.legend').innerText.replace(/\s+/g, ' ') }));
  ok(st.view === 'card' && /Snare drum/.test(st.text) && /Play/.test(st.text), 'lesson 1 card: ' + st.text);
  await shot(page, 'k4-card');

  // ---- 4. Play lesson 1 late by 150 ms on every note: forgiving timing still gives 3 stars and opens lesson 2 ----
  await robot.pad(page, 'snare', 90, 0);
  await page.waitForFunction(() => screen === 'play' && !!game, null, { timeout: 3000 });
  const during = await page.evaluate(async () => { await new Promise(r => setTimeout(r, game.start - performance.now() + game.beatMs * 1.2)); return { count: $('kidCount').innerText.replace(/\s+/g, ' '), hidden: $('kidCount').hidden, on: $('kidCount').querySelector('.on') && $('kidCount').querySelector('.on').textContent, dyn: game.dynTol, win: WIN.ok }; });
  ok(!during.hidden && during.count === '1 2 3 4' && during.on === '2', 'counting 1 2 3 4 shown, the count now lit (' + during.on + ')');
  ok(during.dyn === 0 && during.win >= 150, 'volume not judged; timing window ' + during.win + ' ms');
  await page.evaluate(() => { stopGame(false); }); await page.evaluate(() => go('play'));
  await shot(page, 'k5-play');
  let r = await kidPlay(page, { late: 150 });
  ok(r.res.st === 3, `150 ms late on every note still earns 3 stars (${r.res.pct}%)`);
  ok(r.res.opened, 'lesson 2 now open');
  st = await page.evaluate(() => ({ text: $('kidCard').innerText.replace(/\s+/g, ' '), acts: [...document.querySelectorAll('#kidCard .act')].map(x => x.textContent), focus: document.querySelector('#kidCard .act.focus').textContent }));
  ok(/Amazing/.test(st.text) && st.acts.join() === 'Again,Next ▶,Lessons' && st.focus === 'Next ▶', 'after playing: Amazing!, Again / Next / Lessons, Next focused');
  await shot(page, 'k6-done');

  // ---- 5. Next lesson, played badly: crowd never boos, fewer stars ----
  await page.waitForTimeout(1100);       // pads rest for a second after a song
  await robot.pad(page, 'snare');        // Next -> card of lesson 2
  ok(await page.evaluate(() => screenApi.kids.view === 'card' && screenApi.kids.i === 1), 'Next opens the lesson 2 card');
  await robot.pad(page, 'snare', 90, 0);
  r = await kidPlay(page, { every: 4, crowdLog: true });
  ok(Math.min(...r.moods) >= 0.5, 'crowd mood never drops to booing (lowest ' + Math.min(...r.moods).toFixed(2) + ')');
  ok(r.res.st <= 1, `a quarter of the notes gives ${r.res.st} star(s) (${r.res.pct}%)`);
  ok(await page.evaluate(() => !document.body.classList.contains('mood-boo')), 'no booing state');

  // ---- 6. Short pause menu; Quit goes back to Drum school ----
  await page.waitForTimeout(1100);
  await robot.pad(page, 'tom1');   // Up: from Lessons (the focus after a 1-star run) round to Again
  await page.evaluate(() => { screenApi.kids.act = 0; screenApi.kids.render(); });
  await robot.pad(page, 'snare', 90, 0);
  await page.waitForFunction(() => !!game, null, { timeout: 3000 });
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  st = await page.evaluate(() => PAUSE_ACTS.slice());
  ok(st.join() === 'Resume,Restart,Quit', 'pause menu: ' + st.join(', '));
  await page.evaluate(() => pauseAct(PAUSE_ACTS.indexOf('Quit'))); await page.waitForTimeout(150);
  ok(await page.evaluate(() => screen === 'kids' && screenApi.kids.view === 'card'), 'Quit returns to the lesson card');
  await page.waitForTimeout(1100);
  await robot.pad(page, 'tom3');
  st = await page.evaluate(() => ({ view: screenApi.kids.view, stars: [...document.querySelectorAll('#kidPath .klesson')].map(x => x.querySelectorAll('.kstars .on').length).join('') }));
  ok(st.view === 'path' && st.stars.startsWith('3'), 'path shows lesson 1 with 3 stars: ' + st.stars);
  const kidLog = await page.evaluate(() => runLog.length);
  ok(kidLog >= 2, "Joshua's runs are in his own log (" + kidLog + ')');

  // ---- 7. Add a player and remove them; then back to Michael with his progress unchanged ----
  await robot.pad(page, 'tom3'); await page.waitForTimeout(100);
  ok(await page.evaluate(() => screen) === 'who', 'Back from the lesson row opens players');
  await page.click('#whoTiles .ptile.add'); await page.waitForTimeout(100);
  await page.fill('#whoName', 'Sarah'); await page.click('#whoSave'); await page.waitForTimeout(100);
  st = await page.evaluate(() => ({ names: profiles.list.map(p => p.name), seeded: JSON.parse(localStorage.getItem(playerKey('drumhero.play.v2', profiles.list[2].id))) }));
  ok(st.names.join() === 'Michael,Joshua,Sarah' && st.seeded.latency === 23, 'added player Sarah with the kit latency');
  await page.click(`#whoTiles [data-edit="${await page.evaluate(() => profiles.list[2].id)}"]`); await page.waitForTimeout(100);
  await page.click('#whoDel'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => profiles.list.map(p => p.name).join()) === 'Michael,Joshua', 'removed Sarah');
  await shot(page, 'k7-who');
  await page.evaluate(() => { screenApi.who.i = 0; screenApi.who.render(); });
  await Promise.all([page.waitForNavigation(), robot.pad(page, 'snare', 90, 0)]);
  await page.waitForTimeout(400);
  st = await page.evaluate(() => ({ screen, user: userCharts.map(c => c.title), log: runLog.length, lat: prefs.latency, kb: !!prefs.kidBest }));
  ok(st.screen === 'home' && st.user.join() === 'Old song' && st.log === 1 && st.lat === 23 && !st.kb, "back to Michael: Home, his song and log unchanged, none of Joshua's stars");
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();

  // ---- 8. A real (non-test) start with two players shows Who's playing? first; a reload keeps the player ----
  ({ browser, page, errors } = await robot.open(app, { viewport: { width: 1280, height: 720 }, connect: false }));
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForTimeout(400);
  ok(await page.evaluate(() => screen) === 'who', 'a normal start opens Who\'s playing?');
  ok(await page.evaluate(() => !screenApi.who.legend().back), 'no Back there at the start');
  await page.evaluate(() => screenApi.who.pick('joshua')); await page.waitForTimeout(600);
  ok(await page.evaluate(() => screen) === 'kids', 'after picking, a reload of the page stays with that player (Drum school)');
  for (const w of [[1024, 640], [1920, 1080]]) {
    await page.setViewportSize({ width: w[0], height: w[1] }); await page.waitForTimeout(200);
    const fit = await page.evaluate(() => { const r = [...document.querySelectorAll('#kidPath .klesson')].map(x => x.getBoundingClientRect()); return r.every(b => b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight); });
    ok(fit, `lesson row fits at ${w[0]}x${w[1]}`);
  }
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
