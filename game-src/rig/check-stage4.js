// My own run of the Stage 4 tests (M12 career path and warm-up, M13 setlist, progress and My songs).
// This is the builder's check. It does not replace the independent review.
//   PACK_DIR="<worship pack folder>" node rig/check-stage4.js [app.html] [width] [height] [only]
//   only: a comma list of phases (m12, warm, m13). Default: m12,m13. "warm" plays a whole warm-up (about 6 minutes).
const robot = require('./robot-arcade');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
const W = +process.argv[3] || 1280, H = +process.argv[4] || 720;
const only = process.argv[5] ? process.argv[5].split(',') : ['m12', 'm13'];
const PACK = process.env.PACK_DIR || '';

let fails = 0;
function check(id, name, ok, detail) {
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${detail !== undefined ? '  [' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) + ']' : ''}`);
}

async function fresh() {
  const r = await robot.open(app, { viewport: { width: W, height: H }, connect: true });
  const { page } = r;
  page.on('dialog', d => d.accept().catch(() => {}));
  r.pad = (name, n = 1) => robot.pads(page, Array(n).fill(name));
  r.look = () => robot.look(page);
  // A reload that is repeated when the test browser comes back with empty storage.
  r.reload = async () => {
    await page.evaluate(() => localStorage.setItem('rig.marker', '1'));
    for (let i = 0; i < 8; i++) {
      await page.reload(); await page.waitForFunction(() => typeof packCharts !== 'undefined' && screen === 'home');
      if (await page.evaluate(() => localStorage.getItem('rig.marker') === '1')) { await page.click('#connect').catch(() => {}); await helpers(); return true; }
    }
    return false;
  };
  r.setLog = runs => page.evaluate(runs => { runLog = runs; store.set(LOG_KEY, runLog); if (screenApi[screen].render) screenApi[screen].render(); }, runs);
  const helpers = () => page.evaluate(() => {
    // One logged run, as the app writes it.
    window.mkRun = (id, stars, o = {}) => { const c = chartById(id); return Object.assign({ id, title: c.title, d: Date.now(), bpm: Math.round(c.bpm), native: Math.round(c.bpm), pct: 60 + stars * 8, dyn: null, eff: 60 + stars * 8, stars, off: 0, whole: true, range: 'all', dur: 30,
      secs: c.sections.map(s => ({ name: s.name, eff: 60 + stars * 8 })) }, o); };
    window.RT = { auto: null,
      play(pred) {
        clearInterval(this.auto);
        this.auto = setInterval(() => {
          const g = game; if (!g || g.paused || g.listen) return;
          const songT = performance.now() - g.start;
          for (let i = g.missPtr; i < g.notes.length; i++) {
            const n = g.notes[i];
            if (n.t > songT + 6) break;
            if (n.judged || n._skip === g) continue;
            if (pred && !pred(n, i, g)) { n._skip = g; continue; }
            const note = n.art === 'xstick' ? mapping.xstick[0] : n.art === 'open' ? mapping.hhopen[0] : n.art === 'bell' ? mapping.bell[0] : mapping[n.pad][0];
            window.__robot.send(0x99, note, n.v, g.start + n.t + g.lat);
          }
        }, 3);
      },
      stop() { clearInterval(this.auto); } };
    prefs.backing = 'off'; prefs.preview = false; savePrefs();
  });
  await helpers();
  r.toEnd = () => page.waitForFunction(() => !game && !document.getElementById('results').hidden, null, { timeout: 400000, polling: 100 });
  r.playing = () => page.waitForFunction(() => !!game && screen === 'play', null, { timeout: 5000 });
  r.homeText = () => page.evaluate(() => document.getElementById('home').innerText.replace(/\s+/g, ' ').trim());
  return r;
}

// ---------------------------------------------------------------- M12
async function m12() {
  const r = await fresh(), { page } = r;
  if (PACK) { await page.evaluate(() => go('settings', { section: 'songs' })); await page.setInputFiles('#packDir', PACK); await page.waitForFunction(() => packCharts.length > 0, null, { timeout: 20000 }); await page.evaluate(() => go('home')); }

  // 12.1
  const p = await page.evaluate(() => {
    const t = pathTiers(), flat = t.flat(), lv = flat.map(difficulty);
    return { tiers: t.map(x => ({ n: x.length, groove: x.filter(c => pathKind(c) === 'groove').length, rudiment: x.filter(c => pathKind(c) === 'rudiment').length, pack: x.filter(c => pathKind(c) === 'pack').length })),
      total: flat.length, want: LESSONS.length + packCharts.length, unique: new Set(flat.map(c => c.id)).size, rising: lv.every((v, i) => !i || v >= lv[i - 1]), pack: packCharts.length };
  });
  await page.evaluate(() => go('home'));
  await r.pad('tom1'); await r.pad('snare');                        // Home, up to Settings, open
  await r.pad('tom2', await page.evaluate(() => SECTIONS.findIndex(s => s[0] === 'path'))); await r.pad('snare');   // Path section
  const rows = await page.evaluate(() => [...document.querySelectorAll('#setPane .row')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  await r.pad('tom2', 3); await r.pad('snare');                     // open tier 3
  const tier3 = await page.evaluate(() => ({ rows: [...document.querySelectorAll('#setPane .row')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), want: pathTiers()[2].length }));
  const l3 = await r.look();
  await r.pad('tom3');
  const backRow = (await r.look()).focusText;
  check('12.1', 'a path of 8 tiers holds every built-in and pack chart once, difficulty never falls along it, every tier mixes the kinds, and Settings, Path lists the tiers and their charts',
    p.tiers.length === 8 && p.total === p.want && p.unique === p.total && p.rising && p.tiers.every(t => t.groove > 0 && t.rudiment > 0 && (!p.pack || t.pack > 0)) && Math.max(...p.tiers.map(t => t.groove + t.rudiment)) - Math.min(...p.tiers.map(t => t.groove + t.rudiment)) <= 1
    && rows.filter(x => /^Tier \d/.test(x)).length === 8 && tier3.rows.length === tier3.want && l3.focusCount === 1 && l3.focusInView && /^Tier 3/.test(backRow),
    { p, rows: rows.slice(0, 4), tier3: tier3.rows.slice(0, 3), backRow });

  // 12.2
  const ids = await page.evaluate(() => pathTiers().map(t => t.charts ? 0 : 0) && pathTiers().map(t => t.map(c => c.id)));
  const tierRows = async () => { await page.evaluate(() => { go('settings', { section: 'path' }); }); return page.evaluate(() => [...document.querySelectorAll('#setPane .row')].map(x => x.innerText.replace(/\s+/g, ' ').trim()).filter(x => /^Tier/.test(x)).map(x => /Open/.test(x))); };
  const s0 = await tierRows();
  await page.evaluate(ids => { runLog = [mkRun(ids[0][0], 3), mkRun(ids[0][1], 4), mkRun(ids[0][2], 5), mkRun(ids[0][3], 2), mkRun(ids[0][4], 3, { whole: false, range: 'x' }), mkRun(ids[1][0], 5), mkRun(ids[1][1], 5), mkRun(ids[1][2], 5), mkRun(ids[1][3], 5)]; store.set(LOG_KEY, runLog); }, ids);
  const s3 = await tierRows();                                      // three at 3 stars, one at 2, one section run: tier 2 still locked (tier 3 is open: tier 2 has four)
  await page.evaluate(ids => { runLog.push(mkRun(ids[0][3], 3)); store.set(LOG_KEY, runLog); }, ids);
  const s4 = await tierRows();                                      // four: tier 2 opens, and tier 3 too (tier 2 already has four)
  // four charts of tier 3 alone open tier 4, whatever tiers 1 and 2 hold
  const keep = await page.evaluate(() => runLog.slice());
  await page.evaluate(ids => { runLog = [0, 1, 2, 3].map(i => mkRun(ids[2][i], 3)); store.set(LOG_KEY, runLog); }, ids);
  const lit = await tierRows();
  await page.evaluate(keep => { runLog = keep; store.set(LOG_KEY, runLog); }, keep);
  // a locked tier's chart does not open by pads
  await page.evaluate(() => { st.lev = 'pane'; st.k = 4; st.tier = null; refreshSettings(); });
  await r.pad('snare'); await r.pad('snare');
  const lockedTry = await page.evaluate(() => ({ screen, banner: document.getElementById('banner').textContent }));
  // Settings can open all tiers, by pads, and it survives a reload
  await page.evaluate(() => { go('home'); });
  await r.pad('tom1'); await r.pad('snare'); await r.pad('tom2', await page.evaluate(() => SECTIONS.findIndex(s => s[0] === 'path'))); await r.pad('snare'); await r.pad('snare');
  const all = await tierRows();
  const okReload = await r.reload();
  const allAfter = await tierRows();
  await page.evaluate(() => { st.lev = 'pane'; st.k = 5; st.tier = null; refreshSettings(); });
  await r.pad('snare'); await r.pad('snare');
  const openTry = await page.evaluate(() => screen);
  await page.evaluate(() => { prefs.allTiers = false; savePrefs(); go('home'); });
  check('12.2', 'a tier opens when 4 charts of the tier before have 3 stars or more (3 do not, 2 stars and section runs do not count), a locked chart does not open, and Settings opens all tiers, also after a reload',
    s0.join() === [true, false, false, false, false, false, false, false].join() && s3.join() === [true, false, true, false, false, false, false, false].join() && s4.join() === [true, true, true, false, false, false, false, false].join()
    && lit.join() === [true, false, false, true, false, false, false, false].join() && lockedTry.screen === 'settings' && /locked/i.test(lockedTry.banner) && all.every(Boolean) && okReload && allAfter.every(Boolean) && openTry === 'ready', { s0, s3, s4, lit, lockedTry, all, allAfter, openTry });

  // 12.3 and 12.4
  await r.setLog([]);
  await page.evaluate(() => go('home'));
  const h0 = await r.homeText(), first = await page.evaluate(() => ({ id: pathOrder()[0].id, title: pathOrder()[0].title, second: pathOrder()[1].id }));
  await r.pad('snare');
  const c0 = await page.evaluate(() => ({ screen, id: cur.id }));
  await r.pad('snare'); await r.playing();
  await page.evaluate(() => RT.play((n, i) => i % 3 !== 0));           // a poor run: stays unfinished
  await r.toEnd(); await page.evaluate(() => { RT.stop(); padLockUntil = 0; });
  const poor = await page.evaluate(() => ({ stars: lastResult.stars, next: pathNext().id }));
  await page.evaluate(() => go('home')); await r.pad('snare'); await r.pad('snare'); await r.playing();
  await page.evaluate(() => RT.play());
  await r.toEnd(); await page.evaluate(() => { RT.stop(); padLockUntil = 0; go('home'); });
  const good = await page.evaluate(() => ({ stars: lastResult.stars, next: pathNext().id }));
  const h1 = await r.homeText();
  await r.pad('snare');
  const c1 = await page.evaluate(() => ({ screen, id: cur.id }));
  check('12.3', 'Continue on Home opens the first chart of the path, keeps it after a run under 3 stars, and moves to the next chart after a run of 3 stars or more',
    c0.screen === 'ready' && c0.id === first.id && poor.stars < 3 && poor.next === first.id && good.stars >= 3 && good.next === first.second && c1.screen === 'ready' && c1.id === first.second, { first, c0, poor, good, c1 });

  await page.evaluate(ids => { runLog.push(mkRun(ids[0][1], 4), mkRun(ids[0][2], 5), mkRun(ids[0][3], 3), mkRun(ids[1][0], 3)); store.set(LOG_KEY, runLog); go('home'); }, ids);
  const h2 = await r.homeText(), want = await page.evaluate(() => ({ stars: totalStars(), prog: pathProgress() }));
  const pips = () => page.evaluate(() => ({ on: document.querySelectorAll('#contPath .pips u.on').length, all: document.querySelectorAll('#contPath .pips u').length, words: document.getElementById('home').innerText.split(/\s+/).filter(Boolean).length, look: null }));
  const pp = await pips();
  const ok2 = await r.reload();
  const h3 = await r.homeText(), pp3 = await pips(), lk = await r.look();
  check('12.4', 'Home shows total stars and tier progress, they change with the log, and are the same after a reload; Home stays at 40 words or fewer and does not scroll',
    /Tier 1\/8/.test(h0) && /★0\b/.test(h0) && /Tier 2\/8/.test(h2) && new RegExp('★' + want.stars + '\\b').test(h2) && want.stars === good.stars + 15 && pp.on === 1 && pp.all === 4 && ok2 && h3 === h2 && pp3.on === 1
    && pp.words <= 40 && lk.page.scrollHeight <= lk.page.h && lk.focusCount === 1, { h0, h1, h2, h3, want, pp, pp3 });

  // 12.5 and 12.6: the set
  const set = async () => page.evaluate(() => warmupSet().map(i => ({ kind: i.kind, id: i.id, section: i.section, bpm: i.bpm, reps: i.reps, secs: +i.secs.toFixed(1) })));
  const log1 = await page.evaluate(ids => {
    const r = [mkRun('rud1', 4), mkRun('rud2', 3), mkRun(ids[0][0], 4)];
    const c = LESSONS.find(c => !c.rud && c.sections.length >= 3);
    r.push(mkRun(c.id, 3, { secs: c.sections.map((s, i) => ({ name: s.name, eff: i === 1 ? 55 : 90 })) }));
    r.push(mkRun(c.id, 3, { secs: c.sections.map((s, i) => ({ name: s.name, eff: i === 1 ? 97 : i === 2 ? 71 : 90 })) }));   // section 1 recovered: section 2 is now the weakest
    runLog = r; store.set(LOG_KEY, runLog);
    return { multi: c.id, sec: 2, rud3: 'rud3', groove: pathOrder().filter(x => !x.rud && !isFill(x)).find(x => !r.some(y => y.id === x.id && y.stars >= 3)).id };
  }, ids);
  const a = await set(), b = await set();
  const okR = await r.reload();
  const c = await set();
  await page.evaluate(() => { runLog.push(mkRun('rud3', 5)); store.set(LOG_KEY, runLog); });
  const d = await set();
  const total = a.reduce((x, i) => x + i.secs, 0);
  check('12.5', 'Warm-up is a set of one rudiment (played longest ago), one groove (next unfinished in the path) and the weakest recent section, adding up to five minutes',
    a.length === 3 && a[0].kind === 'rudiment' && a[0].id === log1.rud3 && a[1].kind === 'groove' && a[1].id === log1.groove && a[2].kind === 'section' && a[2].id === log1.multi && a[2].section === log1.sec && Math.abs(total - 300) <= 15, { a, total: +total.toFixed(1), log1 });
  check('12.6', 'the same practice log gives the same warm-up set every time, also after a reload, and a different log gives a different set',
    JSON.stringify(a) === JSON.stringify(b) && okR && JSON.stringify(a) === JSON.stringify(c) && d[0].id !== a[0].id, { same: JSON.stringify(a) === JSON.stringify(c), d0: d[0].id });

  // 12.5 for any song: every section of every chart as the weak one, a three-minute own song of one section, and an
  // own song whose section names repeat.
  const scan = await page.evaluate(() => {
    // The length of the set as the game would really play it: from the run builder, count-in included.
    const total = set => set.reduce((a, it) => {
      const c = chartById(it.id), ch = isFill(c) && it.section === 'all' ? fillChart(c) : c;
      let from = 0, to = ch.bars;
      if (it.section !== 'all') { from = c.sections[it.section].bar; to = it.section + 1 < c.sections.length ? c.sections[it.section + 1].bar : c.bars; }
      if (it.bars) to = from + it.bars;
      const run = buildRun(ch, { from, to, repeats: it.reps, bpm: it.bpm });
      return a + run.end / 1000 + Math.max(2, Math.round(ch.pulses)) * run.beatMs / 1000;
    }, 0);
    let worst = 0, n = 0, wrong = 0;
    for (const c of [...LESSONS, ...packCharts]) c.sections.forEach((sec, k) => {
      const log = [mkRun(c.id, 3, { secs: c.sections.map((x, i) => ({ name: x.name, eff: i === k ? 40 : 95, i })) })];
      const set = warmupSet(log); n++; worst = Math.max(worst, Math.abs(total(set) - 300));
      if (set[0].kind !== 'rudiment' || set[1].kind !== 'groove' || set[2].id !== c.id || (c.sections.length > 1 && set[2].section !== k)) wrong++;
    });
    const long = { id: 'u-long', title: 'Long song', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm: 120, bars: 90, notes: Array.from({ length: 360 }, (_, i) => ({ p: i, pad: 'snare', v: 90 })), sections: [{ name: 'Song', bar: 0 }] };
    const rep = Object.assign(JSON.parse(JSON.stringify(chartById('g-kicks'))), { id: 'u-rep', title: 'Repeats', user: true, pack: 'My songs' });
    rep.sections.forEach((x, i) => { x.name = i % 2 ? 'Chorus' : 'Verse'; });
    const map = { id: 'u-map', title: 'Tempo map', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm: 120, tempo: [{ p: 0, bpm: 120 }, { p: 16, bpm: 60 }], bars: 12, notes: Array.from({ length: 48 }, (_, i) => ({ p: i, pad: 'snare', v: 90 })), sections: [{ name: 'Fast', bar: 0 }, { name: 'Slow', bar: 4 }] };
    const quick = { id: 'u-quick', title: 'Quick', pack: 'My songs', user: true, ts: '3/4', pulses: 3, sub: 4, bpm: 240, bars: 8, notes: Array.from({ length: 24 }, (_, i) => ({ p: i, pad: 'snare', v: 90 })), sections: Array.from({ length: 8 }, (_, i) => ({ name: 'S' + i, bar: i })) };
    userCharts.push(map, quick);
    const sMap = warmupSet([mkRun('u-map', 2, { secs: [{ name: 'Fast', eff: 100, i: 0 }, { name: 'Slow', eff: 20, i: 1 }] })]);
    const sQuick = warmupSet([mkRun('u-quick', 2, { secs: quick.sections.map((x, i) => ({ name: x.name, eff: i === 3 ? 10 : 100, i })) })]);
    const extra = { map: +total(sMap).toFixed(1), quick: +total(sQuick).toFixed(1) };
    userCharts.splice(userCharts.length - 2, 2);
    userCharts.push(long, rep);
    const sLong = warmupSet([mkRun('u-long', 2, { secs: [{ name: 'Song', eff: 50, i: 0 }] })]);
    const last = rep.sections.length - 1;
    const sRep = warmupSet([mkRun('u-rep', 3, { secs: rep.sections.map((x, i) => ({ name: x.name, eff: i === last ? 50 : 100, i })) })]);
    const sOld = warmupSet([mkRun('u-rep', 3, { secs: rep.sections.map((x, i) => ({ name: x.name, eff: i === last ? 50 : 100 })) })]);   // a log without places, whole run
    const out = { extra, fills: packCharts.filter(isFill).length, n, worst: +worst.toFixed(1), wrong, long: { total: +total(sLong).toFixed(1), bars: sLong[2].bars, id: sLong[2].id }, rep: { sec: sRep[2].section, want: last, old: sOld[2].section } };
    userCharts.splice(userCharts.length - 2, 2);
    return out;
  });
  check('12.5d', 'the set as really played is five minutes (within 10 s) with every section of every chart as the weak one (pack fills too), with a three-minute own song, a tempo map and one-bar sections at 240 BPM; a repeated section name still finds the right section',
    scan.wrong === 0 && scan.worst <= 10 && Math.abs(scan.long.total - 300) <= 10 && Math.abs(scan.extra.map - 300) <= 10 && Math.abs(scan.extra.quick - 300) <= 10 && scan.long.bars > 0 && scan.long.id === 'u-long' && scan.rep.sec === scan.rep.want && scan.rep.old === scan.rep.want, scan);

  // The warm-up on screen, by pads: Home, Warm-up, Ready with the item and its passes.
  await page.evaluate(() => go('home'));
  await r.pad('tom2', 3); await r.pad('snare');
  const rdy = await page.evaluate(() => ({ screen, id: cur.id, text: document.getElementById('ready').innerText.replace(/\s+/g, ' '), loop: rd.loop, words: document.getElementById('ready').innerText.split(/\s+/).filter(Boolean).length, rows: document.querySelectorAll('#rdOpts .opt').length }));
  check('12.5b', 'by pads, Warm-up on Home opens Ready on the first item with its passes set and "Warm-up 1 of 3" shown, still Play plus four choices and 60 words or fewer',
    rdy.screen === 'ready' && rdy.id === d[0].id && /Warm-up 1 of 3/.test(rdy.text) && rdy.loop === d[0].reps && rdy.rows === 5 && rdy.words <= 60, rdy);
  if (r.errors.length) check('errors m12', 'no page errors', false, r.errors);
  await r.browser.close();
}

// A whole warm-up, played: the time from the first Play to the last result.
async function warm() {
  const r = await fresh(), { page } = r;
  await page.evaluate(() => go('home'));
  await r.pad('tom2', 3); await r.pad('snare');
  const items = [];
  const t0 = Date.now();
  let inputs = 0;
  for (let i = 0; i < 3; i++) {
    const it = await page.evaluate(() => ({ id: cur.id, warm: (document.getElementById('rdWarm') || {}).textContent, loop: rd.loop, section: rd.section, bpm: rd.bpm, remembered: prefs.bpmBy[cur.id] || null }));
    await r.pad('snare'); inputs++; await r.playing();
    const g = await page.evaluate(() => ({ reps: game.reps, notes: game.notes.length, end: Math.round(game.end) }));
    await page.evaluate(() => RT.play());
    await r.toEnd(); await page.evaluate(() => { RT.stop(); padLockUntil = 0; });
    const res = await page.evaluate(() => ({ pct: lastResult.pct, passes: lastResult.passes.length, rows: document.querySelectorAll('#resPasses .ps').length, fit: document.documentElement.scrollHeight <= innerHeight, acts: [...document.querySelectorAll('#results .f')].map(x => x.textContent.trim()) }));
    items.push({ it, g, res, at: Math.round((Date.now() - t0) / 1000) });
    await r.pad('snare'); inputs += 1;          // Next (Finish after the third) is the focused action
  }
  const end = await page.evaluate(() => screen), secs = items[2].at;
  check('12.5c', 'a whole warm-up played by pads: three items one after the other, Next after the third goes Home, and it lasts five minutes (within 20 seconds)',
    items.length === 3 && items.every((x, i) => new RegExp(`Warm-up ${i + 1} of 3`).test(x.it.warm) && x.g.reps === x.it.loop && x.res.pct === 100 && x.res.rows === x.g.reps && x.res.fit) && end === 'home' && Math.abs(secs - 300) <= 20,
    { secs, end, items: items.map(x => ({ id: x.it.id, loop: x.it.loop, section: x.it.section, bpm: x.it.bpm, at: x.at, rows: x.res.rows })) });
  if (r.errors.length) check('errors warm', 'no page errors', false, r.errors);
  await r.browser.close();
}

// ---------------------------------------------------------------- M13
async function m13() {
  const r = await fresh(), { page } = r;
  // 13.1: three short songs, added from the Library's Info panel by pads, then played through
  const three = await page.evaluate(() => LESSONS.filter(c => c.rud).slice(0, 3).map(c => c.id));
  for (const id of three) {
    await page.evaluate(id => { go('library', { focusChart: id }); }, id);
    await r.pad('crash1');
    const k = await page.evaluate(() => [...document.querySelectorAll('#libInfoBox .f')].findIndex(x => /Add to setlist/.test(x.textContent)));
    await r.pad('tom2', k); await r.pad('snare'); await r.pad('tom3');
  }
  const added = await page.evaluate(() => setData.items.slice());
  await page.evaluate(() => { for (const id of setData.items) { delete prefs.bpmBy[id]; } prefs.loop = 1; prefs.mode = 'practice'; savePrefs(); go('home'); });
  await r.pad('tom2', 2); await r.pad('snare');                     // Home, Setlist
  const first = await page.evaluate(() => ({ screen, id: cur.id }));
  await r.pad('snare'); await r.playing();
  const seq = [];
  for (let i = 0; i < 3; i++) {
    const id = await page.evaluate(() => game.chart.id);
    await page.evaluate(() => RT.play());
    await r.toEnd(); await page.evaluate(() => { RT.stop(); padLockUntil = 0; });
    const foc = (await r.look()).focusText, acts = await page.evaluate(() => [...document.querySelectorAll('#results .f')].map(x => x.textContent.trim()));
    seq.push({ id, foc, acts });
    await r.pad('snare');                                            // the one input between songs
    if (i < 2) await r.playing();
  }
  const end = await page.evaluate(() => screen);
  check('13.1', 'a setlist of three songs plays through with one pad input between songs, and one input after the last goes Home',
    JSON.stringify(added) === JSON.stringify(three) && first.screen === 'ready' && first.id === three[0] && seq.map(x => x.id).join() === three.join() && seq[0].foc === 'Next' && seq[1].foc === 'Next' && seq[2].foc === 'Finish' && end === 'home', { added, seq, end });

  // 13.2
  await page.evaluate(() => go('home'));
  await r.pad('tom1'); await r.pad('snare');
  const railIdx = await page.evaluate(() => SECTIONS.findIndex(s => s[0] === 'setlist'));
  await r.pad('tom2', railIdx); await r.pad('snare');
  const meters = await page.evaluate(() => [...document.querySelectorAll('#setPane .box')].map((b, i) => { const m = b.querySelector('.rmeter'), bar = m && m.querySelector('i'), rr = readiness(setData.items[i]);
    return { has: !!m, pct: m ? +m.dataset.pct : null, want: rr ? rr.pct : 0, w: m ? m.getBoundingClientRect().width : 0, fill: bar ? bar.getBoundingClientRect().width : 0, title: b.querySelector('.sgt').textContent }; }));
  // order with pads: move the first song down, then remove the last
  const focusBtn = async name => { for (let i = 0; i < 40; i++) { const l = await r.look(); if (l.focusText === name) return true; await r.pad('tom2'); } return false; };
  const f1 = await focusBtn('Move down'); await r.pad('snare');
  const moved = await page.evaluate(() => setData.items.slice());
  const f2 = await focusBtn('Remove'); await r.pad('snare');
  const removed = await page.evaluate(() => setData.items.slice());
  const lk = await r.look();
  check('13.2', 'every setlist song shows a readiness meter filled to its readiness, and the list is reordered and shortened with pads (songs are added from the Library with pads)',
    meters.length === 3 && meters.every(m => m.has && m.pct === m.want && m.w > 50 && Math.abs(m.fill / m.w * 100 - Math.min(100, m.pct)) < 3) && meters.every(m => m.pct > 0) && f1 && f2
    && moved.join() === [three[1], three[0], three[2]].join() && removed.length === 2 && lk.focusCount === 1, { meters, moved, removed });

  // 13.3
  const words = () => page.evaluate(() => document.getElementById('settings').innerText.split(/\s+/).filter(Boolean).length);
  const openProg = async () => { await page.evaluate(() => { go('home'); }); await r.pad('tom1'); await r.pad('snare'); const k = await page.evaluate(() => SECTIONS.findIndex(s => s[0] === 'progress')); await r.pad('tom2', k); };
  await r.setLog([]);
  await openProg();
  const w0 = await words();
  const now = Date.now(), DAY = 864e5;
  const made = await page.evaluate(([now, DAY]) => {
    const at = (daysAgo, h) => { const x = new Date(now); x.setHours(h, 0, 0, 0); x.setDate(x.getDate() - daysAgo); return Math.min(now, x.getTime()); };
    const ids = pathOrder().map(c => c.id);
    // today, yesterday, two days ago: a streak of three; a gap; then older days. 600 s a run.
    const plan = [[0, 0, 5], [0, 1, 4], [1, 2, 3], [2, 3, 4], [4, 4, 2], [9, 5, 5], [13, 6, 3], [14, 7, 5], [20, 8, 4]];
    runLog = plan.map(([ago, k, stars]) => mkRun(ids[k], stars, { d: at(ago, 0), dur: 600 }));
    store.set(LOG_KEY, runLog);
    const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
    const dow = (new Date(now).getDay() + 6) % 7;      // days since Monday
    const week = plan.filter(p => p[0] <= dow).length * 10;
    const perDay = Array.from({ length: 14 }, (_, i) => plan.filter(p => p[0] === 13 - i).length * 10);
    return { streak: 3, week, stars: plan.reduce((a, p) => a + p[2], 0), perDay };
  }, [now, DAY]);
  await openProg();
  const shown = await page.evaluate(() => ({ streak: +document.querySelector('#kStreak b').textContent, week: +document.querySelector('#kWeek b').textContent, stars: +document.querySelector('#kStars b').textContent,
    text: document.getElementById('setPane').innerText.replace(/\s+/g, ' '), bars: [...document.querySelectorAll('#dayChart u')].map(u => ({ min: +u.dataset.min, h: u.getBoundingClientRect().height })), chartH: document.getElementById('dayChart').getBoundingClientRect().height,
    scroll: document.getElementById('setPane').scrollHeight <= document.getElementById('setPane').clientHeight + 1, page: document.documentElement.scrollHeight <= innerHeight }));
  const w1 = await words();
  const top = Math.max(...made.perDay), tallest = Math.max(...shown.bars.map(b => b.h));
  check('13.3', 'Progress shows the streak, minutes this week, total stars and a 14-day chart, right for a known log, in 80 words or fewer (empty and full log), without scrolling',
    shown.streak === made.streak && shown.week === made.week && shown.stars === made.stars && shown.bars.length === 14 && shown.bars.map(b => b.min).join() === made.perDay.join()
    && shown.bars.every(b => Math.abs(b.h - Math.max(2, b.min / top * tallest)) < 3) && tallest > 40 && /day streak/.test(shown.text) && /minutes this week/.test(shown.text) && /total stars/.test(shown.text) && w0 <= 80 && w1 <= 80 && shown.scroll && shown.page,
    { made, shown: { streak: shown.streak, week: shown.week, stars: shown.stars, bars: shown.bars.map(b => b.min), text: shown.text }, w0, w1 });
  // History keeps what version 2 listed
  await page.evaluate(() => go('home')); await r.pad('tom1'); await r.pad('snare'); await r.pad('tom2', await page.evaluate(() => SECTIONS.findIndex(s => s[0] === 'history')));
  const hist = await page.evaluate(() => document.getElementById('setPane').innerText.replace(/\s+/g, ' '));
  check('13.3b', 'the version 2 figures and tables are kept under History', /runs/.test(hist) && /minutes played/.test(hist) && /days practiced/.test(hist) && /lessons at 4 stars/.test(hist) && /Charts/.test(hist), hist.slice(0, 160));

  // 13.4
  await page.evaluate(() => { go('library', { fresh: true }); });
  const heads = await page.evaluate(() => HEADS.map(h => h.name));
  // empty My songs: selecting it leads to Settings, My songs, where import lives
  await r.pad('tom2', heads.indexOf('My songs')); await r.pad('snare');
  // MIDI import sits one step in, under Add or import.
  const empty = await page.evaluate(() => { const o = { screen, sec: secId(), btns: [...document.querySelectorAll('#setPane .btnrow .f')].map(x => x.textContent.trim()) };
    const add = [...document.querySelectorAll('#setPane .btnrow .f')].find(x => x.textContent.trim() === 'Add or import');
    if (add) { add.click(); if ([...document.querySelectorAll('#setPane .row span')].some(x => x.textContent === 'MIDI file')) o.btns.push('Import MIDI'); screenApi.settings.nav('back'); }
    return o; });
  // with a song: Library, My songs, the song, Info
  await page.evaluate(() => { const c = buildSong(Object.assign({ title: 'Rig song' }, STARTERS[0])); userCharts.push(c); saveCharts(); go('library', { fresh: true }); });
  await r.pad('tom2', heads.indexOf('My songs')); await r.pad('snare');
  const inLib = await page.evaluate(() => ({ screen, level: lib.level, title: (document.querySelector('#rows .focus') || {}).innerText }));
  await r.pad('crash1');
  const info = await page.evaluate(() => [...document.querySelectorAll('#libInfoBox .f')].map(x => x.textContent.trim()));
  const li = await r.look();
  // Import MIDI and Attach audio open a file chooser with the keyboard; a pad hit says they need the mouse or keyboard
  // The check is that Enter reaches the hidden file input's click() while the key press still counts as a user
  // gesture (what a browser needs to show a chooser). Headless Chromium drops about one 'filechooser' event in
  // three when two choosers follow each other, so the event itself is not used.
  await page.evaluate(() => { window.__fcl = []; for (const id of ['audioFile', 'midiFile']) { const el = document.getElementById(id), o = el.click.bind(el);
    el.click = () => { window.__fcl.push([id, navigator.userActivation.isActive]); o(); }; } });
  const chooser = async (name, id) => {
    await page.evaluate(name => { lib.k = [...document.querySelectorAll('#libInfoBox .f')].findIndex(x => x.textContent.trim() === name); screenApi.library.render(); }, name);
    await robot.pad(page, 'snare'); await page.waitForTimeout(150);
    const viaPad = await page.evaluate(() => document.getElementById('banner').textContent);
    await page.evaluate(() => { window.__fcl.length = 0; });
    const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 1500 }).catch(() => null), page.keyboard.press('Enter')]);
    if (fc) await fc.setFiles([]).catch(() => {});
    await page.waitForTimeout(300);
    const cl = await page.evaluate(() => window.__fcl.slice());
    return { viaPad: /mouse or the keyboard/.test(viaPad), chooser: cl.length === 1 && cl[0][0] === id && cl[0][1] === true, event: !!fc };
  };
  const imp = await chooser('Import MIDI', 'midiFile'), aud = await chooser('Attach audio', 'audioFile');
  await page.evaluate(k => { lib.k = k; screenApi.library.render(); }, info.indexOf('Edit'));
  await r.pad('snare');
  const edit = await page.evaluate(() => ({ screen, sec: secId(), editor: !document.getElementById('editor').hidden && document.getElementById('editor').getClientRects().length > 0, title: document.getElementById('edTitle').value }));
  check('13.4', 'My songs is a Library heading and category; from it MIDI import, audio attach and the editor are reached (Info panel of a song; an empty My songs opens Settings, My songs)',
    heads.includes('My songs') && empty.screen === 'settings' && empty.sec === 'songs' && empty.btns.includes('Import MIDI') && inLib.level === 'songs' && /Rig song/.test(inLib.title || '')
    && ['Edit', 'Attach audio', 'Import MIDI', 'Add to setlist', 'Close'].every(x => info.includes(x)) && li.focusCount === 1 && li.focusInView && imp.viaPad && imp.chooser && aud.viaPad && aud.chooser
    && edit.screen === 'settings' && edit.sec === 'songs' && edit.editor && edit.title === 'Rig song', { heads, empty, inLib, info, imp, aud, edit });

  // 13.5: the editor with the mouse
  const cell = async (rowIdx, k) => { const h = await page.$(`#edGrid .edrow:nth-child(${rowIdx + 2}) [data-k="${k}"]`); await h.scrollIntoViewIfNeeded(); await h.click(); };
  const count = () => page.evaluate(() => ({ n: ed.c.notes.length, saved: (store.get(CHARTS_KEY, []).find(c => c.id === ed.c.id) || { notes: [] }).notes.length }));
  const n0 = await count();
  const free = await page.evaluate(() => { const rows = [...document.querySelectorAll('#edGrid .edrow')].slice(1); for (let ri = 0; ri < rows.length; ri++) { const c = [...rows[ri].querySelectorAll('[data-k]')].find(x => !/ on| acc| gh/.test(x.className) && x.style.visibility !== 'hidden'); if (c) return { ri, k: c.dataset.k }; } });
  await cell(free.ri, free.k); const n1 = await count();
  const cls1 = await page.evaluate(f => document.querySelector(`#edGrid .edrow:nth-child(${f.ri + 2}) [data-k="${f.k}"]`).className, free);
  await cell(free.ri, free.k); await cell(free.ri, free.k); await cell(free.ri, free.k); const n2 = await count();
  await page.click('#edNext'); const pos = await page.evaluate(() => document.getElementById('edPos').textContent);
  await page.fill('#edTitle', 'Rig song 2'); await page.dispatchEvent('#edTitle', 'change');
  const title = await page.evaluate(() => ed.c.title);
  check('13.5', 'the chart editor works with the mouse: a click adds a note, further clicks accent, ghost and remove it, the page buttons and the title field work, and changes are saved',
    n1.n === n0.n + 1 && n1.saved === n1.n && / on/.test(cls1) && n2.n === n0.n && /Bars 5 to 8/.test(pos) && title === 'Rig song 2', { n0, n1, n2, cls1, pos, title });
  if (r.errors.length) check('errors m13', 'no page errors', false, r.errors);
  await r.browser.close();
}

(async () => {
  const phases = { m12, warm, m13 };
  for (const k of only) if (phases[k]) { try { await phases[k](); } catch (e) { check('crash ' + k, 'phase ran to the end', false, String(e && e.stack || e).slice(0, 600)); } }
  console.log(`\n${W} x ${H}: ${fails ? fails + ' failed' : 'all passed'}`);
  process.exit(fails ? 1 : 0);
})();
