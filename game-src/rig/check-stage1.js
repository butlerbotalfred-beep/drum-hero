// My own run of the 26 Stage 1 tests (M1 screens and pad navigation, M2 Library, M3 Ready and Settings).
// This is the builder's check. It does not replace the independent review.
//   node rig/check-stage1.js [app.html] [width] [height] [only]
//   PACK_DIR="<worship pack folder>"  lets the pack tests run. The pack is read in place and never copied.
//   only: a comma list of phases to run (m1a, loops, sweep, crawl, pads, special, m2, m2b, m3). Default: all.
const robot = require('./robot-arcade');
const path = require('path');
const fs = require('fs');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
const W = +process.argv[3] || 1280, H = +process.argv[4] || 720;
const only = process.argv[5] ? process.argv[5].split(',') : null;
const PACK = process.env.PACK_DIR || '';
const V2 = path.join(__dirname, '..', 'baseline', 'v2', 'index.html');

const rows = [];
let fails = 0;
function check(id, name, ok, detail) {
  if (!ok) fails++;
  rows.push(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${detail !== undefined ? '  [' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) + ']' : ''}`);
}
const hexToRgb = h => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };

async function fresh(opts = {}) {
  const r = await robot.open(app, { viewport: { width: W, height: H }, connect: opts.connect !== false });
  r.popups = 0;
  r.context.on('page', p => { if (r.keepPages) return; r.popups++; p.close().catch(() => {}); });
  const { page } = r;
  r.key = async (k, n = 1) => { for (let i = 0; i < n; i++) await page.keyboard.press(k); };
  r.pad = (name, vel) => robot.pad(page, name, vel);
  r.pads = names => robot.pads(page, names);
  r.look = () => robot.look(page);
  r.home = () => page.evaluate(() => { go('home'); padLockUntil = 0; });
  r.waitScreen = (id, ms = 60000) => page.waitForFunction(id => !document.getElementById(id).hidden, id, { timeout: ms, polling: 50 });
  // What the app itself thinks is focused and chosen. Used to tell whether an input changed anything.
  r.sig = () => page.evaluate(() => JSON.stringify([screen, screenApi.home.i, lib, rdUi, rd, resUi, st, prefs.menuPads, prefs.sort, prefs.unplayed]));
  r.importPack = async () => {
    if (!PACK) return 0;
    await page.setInputFiles('#packDir', PACK);
    await page.waitForFunction(() => packCharts.length > 0, null, { timeout: 20000 });
    return page.evaluate(() => packCharts.length);
  };
  return r;
}
// Problems with the focus mark or the legend on a menu screen, given what robot.look saw.
function focusProblems(s) {
  if (s.id === 'play') return null;
  if (s.shown.length !== 1) return 'screens shown: ' + s.shown.join(',');
  if (s.focusCount !== 1) return `${s.id}: ${s.focusCount} focused items`;
  if (!s.focusInView) return `${s.id}: focused item is not fully on screen (${s.focusText})`;
  return null;
}
const run = name => !only || only.includes(name);

// ---------------------------------------------------------------- M1 basics: 1.1, 1.3, 1.6, 1.7, 1.8
async function m1a() {
  const r = await fresh(), { page } = r;
  const shape = await page.evaluate(() => ({ screens: [...document.querySelectorAll('.screen')].map(s => s.id), nav: document.querySelectorAll('nav, .tabs, [data-view]').length, views: document.querySelectorAll('.view').length }));
  // 2026-11-29: the players screen and Drum school (12-kids.js) are two screens more; the six arcade screens are counted without them.
  check('1.1', 'exactly six screens, v2 tab bar gone', shape.screens.filter(s => s !== 'who' && s !== 'kids').length === 6 && shape.nav === 0 && shape.views === 0, shape);

  // 1.3
  await r.home();
  const want = await page.evaluate(() => suggested().id);
  await r.pads(['snare', 'snare']);
  const playing = await page.evaluate(() => ({ screen, chart: game && game.chart.id }));
  check('1.3', 'suggested song is playing 2 pad inputs after Home', playing.screen === 'play' && playing.chart === want, playing);

  // 1.8 during a song: no pad navigates.
  for (const p of Object.keys(robot.NOTE)) await r.pad(p, 100);
  const still = await page.evaluate(() => ({ screen, game: !!game }));
  check('1.8b', 'no pad hit navigates during a song (all 9 pads hit)', still.screen === 'play' && still.game, still);
  await r.key('Escape'); const held = await page.evaluate(() => screen === 'play' && !!game && game.paused); await r.key('Escape');
  check('1.9a', 'Escape pauses a song, a second Escape leaves it and lands on Ready', held && (await r.look()).id === 'ready');

  // 1.7 on Home.
  await r.home();
  const t0 = (await r.look()).focusText;
  await r.pad('tom2', 19);
  const soft = (await r.look()).focusText;
  await r.pad('tom2', 20);
  const firm = (await r.look()).focusText;
  check('1.7a', 'velocity 19 is ignored, velocity 20 counts', soft === t0 && firm !== t0, { t0, soft, firm });
  const twice = async gap => {
    await r.home();
    await page.evaluate(gap => { const t = window.__robotT = Math.max(window.__robotT || 0, performance.now()) + 1000; window.__robot.send(0x99, 45, 90, t); window.__robot.send(0x99, 45, 90, t + gap); }, gap);
    return page.evaluate(() => screenApi.home.i);
  };
  const d = { g100: await twice(100), g149: await twice(149), g151: await twice(151), g300: await twice(300) };
  check('1.7b', 'two hits on one pad within 150 ms count once; further apart count twice', d.g100 === 1 && d.g149 === 1 && d.g151 === 2 && d.g300 === 2, d);

  // 1.6 and 1.8a on every kind of menu state.
  const colors = await page.evaluate(() => Object.fromEntries(PADS.map(p => [p.name, cssColor(p.id)])));
  const states = [
    ['home', async () => r.home()],
    ['library headings', async () => { await r.home(); await r.pads(['tom2', 'snare']); }],
    ['library categories', async () => r.pad('snare')],
    ['library songs', async () => r.pad('snare')],
    ['library info', async () => r.pad('crash1')],
    ['ready', async () => { await r.pads(['tom3', 'snare']); }],
    ['ready adjusting tempo', async () => { await r.pads(['tom2', 'tom2', 'snare']); }],
    ['results', async () => { await page.evaluate(() => { padLockUntil = 0; go('play'); game.start = performance.now() - game.end - 1300; }); await r.waitScreen('results'); await page.evaluate(() => { padLockUntil = 0; }); }],
    ['results details', async () => r.pad('crash1')],
    ['settings rail', async () => { await page.evaluate(() => go('settings')); }],
    ['settings pane', async () => r.pad('snare')],
    ['settings adjusting', async () => r.pad('snare')],
    ['settings kit pane', async () => { await page.evaluate(() => go('settings', { section: 'kit' })); await r.pad('snare'); }],
  ];
  const legendBad = [], ignoredBad = [], focusBad = [];
  for (const [name, enter] of states) {
    await enter();
    const s = await r.look();
    const fp = focusProblems(s); if (fp) focusBad.push(name + ': ' + fp);
    if (s.legend.length < 1 || s.legend.length > 5) legendBad.push(`${name}: ${s.legend.length} entries`);
    for (const e of s.legend) {
      const padName = Object.keys(colors).find(n => e.text.startsWith(n + ' '));
      if (!padName || hexToRgb(colors[padName]) !== e.color) legendBad.push(`${name}: "${e.text}" drawn ${e.color}`);
    }
    const before = await r.sig();
    for (const p of ['kick', 'hihat', 'ride', 'crash2']) await r.pad(p, 110);
    const after = await r.sig(), s2 = await r.look();
    if (before !== after || s2.id !== s.id || s2.focusText !== s.focusText) ignoredBad.push(name);
  }
  check('1.6', `pad legend of 1 to 5 entries in the pad colours on ${states.length} menu states`, !legendBad.length, legendBad.length ? legendBad : undefined);
  check('1.8a', `kick, hi-hat, ride and Crash 2 do nothing on ${states.length} menu states`, !ignoredBad.length, ignoredBad.length ? ignoredBad : undefined);
  check('1.5a', `exactly one focused item, fully on screen, on ${states.length} menu states`, !focusBad.length, focusBad.length ? focusBad : undefined);
  check('errors m1a', 'no page errors', !r.errors.length, r.errors.length ? r.errors : undefined);
  await r.browser.close();
}

// ---------------------------------------------------------------- 1.2: the loop three times with pads, keys, mouse
async function loops() {
  const r = await fresh(), { page } = r;
  const bad = [];
  const at = async (want, label) => { const s = await r.look(); if (s.id !== want) bad.push(`${label}: on ${s.id}, wanted ${want}`); const fp = focusProblems(s); if (fp) bad.push(label + ': ' + fp); return s; };
  const title = () => page.evaluate(() => document.getElementById('rdTitle').textContent);
  const clickAct = a => page.click(`.screen:not([hidden]) .legend span[data-act="${a}"]`);
  const drivers = {
    pads: { toLibrary: () => r.pads(['tom2', 'snare']), toReady: () => r.pads(['tom1', 'snare', 'snare', 'snare']), play: () => r.pad('snare'),
      next: async () => { await page.waitForTimeout(1100); await r.pads(['tom2', 'snare']); }, back: () => r.pad('tom3') },
    keyboard: { toLibrary: async () => { await r.key('ArrowDown'); await r.key('Enter'); }, toReady: async () => { await r.key('ArrowUp'); await r.key('Enter', 3); }, play: () => r.key('Enter'),
      next: async () => { await r.key('ArrowRight'); await r.key('Enter'); }, back: () => r.key('Escape') },
    mouse: { toLibrary: () => page.click('#tLibrary'), toReady: async () => { await page.click('#rail .head >> nth=3'); await page.click('#rail .cat >> nth=0'); await page.click('#rows .song >> nth=0'); },
      play: () => page.click('#rdOpts .opt.go'), next: () => page.click('#resActs .act >> nth=1'), back: () => clickAct('back') },
  };
  for (const [name, d] of Object.entries(drivers)) {
    await r.home();
    const before = bad.length, runs0 = await page.evaluate(() => runLog.length);
    for (let n = 1; n <= 3; n++) {
      const L = `${name} loop ${n}`;
      await at('home', L);
      await d.toLibrary(); await at('library', L);
      await d.toReady(); const s = await at('ready', L);
      if (s.focusText !== 'Play') bad.push(`${L}: Ready arrived with "${s.focusText}" focused`);
      const first = await title();
      await d.play(); await at('play', L);
      await r.waitScreen('results', 60000); await at('results', L);
      await d.next(); await at('ready', L + ' next song');
      const second = await title();
      if (second === first) bad.push(`${L}: Next did not move to another song`);
      for (let i = 0; i < 4; i++) await d.back();
    }
    await at('home', name + ' end');
    const runs = await page.evaluate(() => runLog.length) - runs0;
    check('1.2 ' + name, `Home, Library, Ready, Play, Results, next song: three times in a row with ${name} only`, bad.length === before && runs === 3, bad.length > before ? bad.slice(before) : { songsPlayedToTheEnd: runs });
  }

  // 2.9 uses the runs just made: rudiment 1 has been played.
  await r.home(); await page.click('#tLibrary'); await page.click('#rail .head >> nth=3'); await page.click('#rail .cat >> nth=0');
  await r.key('Escape');
  const list = async () => {
    const out = [];
    await r.key('Enter');
    const n = await page.evaluate(() => libSongs().length);
    for (let i = 0; i < n; i++) { out.push(await page.evaluate(() => { const f = document.querySelector('#rows .song.focus'); return { title: f.querySelector('.ti').textContent, pips: f.querySelectorAll('.pips u.on').length }; })); await r.key('ArrowDown'); }
    await r.key('Escape');
    return out;
  };
  const base = await list();
  await page.click('#libSort'); const byDiff = await list();
  await page.click('#libSort'); const byName = await list();
  await page.click('#libSort');
  const sortedDiff = byDiff.every((x, i) => !i || byDiff[i - 1].pips <= x.pips) && byDiff.length === base.length;
  const names = byName.map(x => x.title), sortedName = JSON.stringify(names) === JSON.stringify(names.slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true })));
  const labels = await page.evaluate(() => [document.getElementById('libSort').textContent, document.getElementById('libFilter').textContent]);
  await page.click('#libFilter'); const unplayed = await list(); await page.click('#libFilter');
  const playedTitle = base[0].title;
  check('2.9', 'sort by difficulty, sort by name, and filter to charts not yet played', sortedDiff && sortedName && unplayed.length === base.length - 1 && !unplayed.some(x => x.title === playedTitle) && byDiff.some((x, i) => x.title !== base[i].title),
    { rolls: base.length, difficultyOrder: byDiff.map(x => x.pips).join(''), nameOrderOk: sortedName, notPlayed: unplayed.length, labels });
  check('errors loops', 'no page errors', !r.errors.length, r.errors.length ? r.errors : undefined);
  await r.browser.close();
}

// ---------------------------------------------------------------- 1.4, 2.2, 2.5, 2.6, 2.7, 2.10, 3.2: every chart
async function sweep() {
  const r = await fresh(), { page } = r;
  const packCount = await r.importPack();
  await r.home();
  // 2.5 and 2.6
  const tree = await page.evaluate(() => {
    const heads = HEADS.map(h => ({ id: h.id, name: h.name, cats: categories(h.id).map(c => ({ name: c.name, n: c.charts.length, ids: c.charts.map(x => x.id) })) }));
    return { heads, builtIn: LESSONS.length, pack: packCharts.length, mine: userCharts.length, all: allCharts().map(c => c.id) };
  });
  const placed = tree.heads.flatMap(h => h.cats.flatMap(c => c.ids));
  const counts = {}; for (const id of placed) counts[id] = (counts[id] || 0) + 1;
  const big = tree.heads.filter(h => h.id !== 'mine').flatMap(h => h.cats.filter(c => c.n > 16).map(c => `${c.name}: ${c.n}`));
  const exactlyOnce = tree.all.every(id => counts[id] === 1) && placed.length === tree.all.length;
  await page.click('#tLibrary');
  const dom = await page.evaluate(() => ({ heads: [...document.querySelectorAll('#rail .head')].map(x => x.textContent), total: document.getElementById('libTotal').textContent }));
  check('2.5', 'four headings; no built-in or pack category over 16 charts; every chart in exactly one category',
    JSON.stringify(dom.heads.slice().sort()) === JSON.stringify(['Lessons', 'My songs', 'Rudiments', 'Worship pack']) && !big.length && exactlyOnce,
    { headings: dom.heads, largest: Math.max(...tree.heads.filter(h => h.id !== 'mine').flatMap(h => h.cats.map(c => c.n))), over16: big, categories: tree.heads.map(h => `${h.name}: ${h.cats.map(c => c.n).join('+')}`) });
  check('2.6', 'chart count equals built-in plus pack plus own songs', dom.total === `${tree.builtIn + tree.pack + tree.mine} charts` && tree.all.length === tree.builtIn + tree.pack + tree.mine,
    { shown: dom.total, builtIn: tree.builtIn, pack: tree.pack, mine: tree.mine, packImported: !!packCount });

  // 1.4: start every chart from Home by pads, counting the inputs.
  const tally = [];
  const wrapMoves = (i, n) => i <= n - i ? Array(i).fill('tom2') : Array(n - i).fill('tom1');
  for (let h = 0; h < tree.heads.length; h++) for (let c = 0; c < tree.heads[h].cats.length; c++) for (let s = 0; s < tree.heads[h].cats[c].ids.length; s++) {
    const id = tree.heads[h].cats[c].ids[s], nc = tree.heads[h].cats.length, ns = tree.heads[h].cats[c].ids.length;
    const seq = ['crash1', ...wrapMoves(h, tree.heads.length), 'snare', ...(nc > 1 ? [...wrapMoves(c, nc), 'snare'] : []), ...wrapMoves(s, ns), 'snare', 'snare'];
    await r.home();
    await robot.padsFast(page, seq);
    const got = await page.evaluate(() => ({ screen, chart: game && game.chart.id }));
    tally.push({ id, inputs: seq.length, ok: got.screen === 'play' && got.chart === id, got, seq: seq.join(' ') });
  }
  await r.home();
  const sorted = tally.map(t => t.inputs).sort((a, b) => a - b), median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const wrong = tally.filter(t => !t.ok).map(t => `${t.id}: ${t.seq} gave ${JSON.stringify(t.got)}`).slice(0, 4);
  check('1.4', 'every built-in and pack chart starts from Home in 20 pad inputs or fewer, median 10 or fewer', !wrong.length && sorted[sorted.length - 1] <= 20 && median <= 10,
    { charts: tally.length, max: sorted[sorted.length - 1], median, notStarted: wrong, packImported: !!packCount });

  // 2.2, 2.7, 2.10, 1.5: walk every row of the Library with the keyboard, opening the info panel of every chart and category.
  // Every link v2 could show: its pack tutorial links, its chart tutorial links, and any link written into its page.
  r.keepPages = true;
  const v2page = await r.context.newPage();
  await v2page.goto('file://' + path.resolve(V2));
  const v2urls = await v2page.evaluate(() => [...new Set([...PACKS.flatMap(p => (p.videos || []).map(v => v[2])), ...LESSONS.flatMap(c => (c.video || []).map(v => v[2])), ...[...document.querySelectorAll('a[href]')].map(a => a.href)])].map(u => new URL(u).href));
  await v2page.close(); r.keepPages = false;
  const seen = new Set();
  let maxWords = 0, maxAt = '', focusBad = [], visBad = [], hiddenByDefault = true, tips = 0, infoOpens = 0;
  const note = async label => {
    const s = await r.look();
    if (s.words > maxWords) { maxWords = s.words; maxAt = label; }
    const fp = focusProblems(s); if (fp) focusBad.push(label + ': ' + fp);
    return s;
  };
  const linksShown = () => page.evaluate(() => [...document.querySelectorAll('#library a[href]')].filter(a => a.getClientRects().length).map(a => a.href));
  const rowInView = () => page.evaluate(() => { const f = document.querySelector('#rows .song.focus'); if (!f) return false; const a = f.getBoundingClientRect(), b = document.getElementById('rows').getBoundingClientRect(); return a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5 && a.bottom <= innerHeight; });
  await page.click('#tLibrary');
  let longList = null;
  for (let h = 0; h < tree.heads.length; h++) {
    const head = tree.heads[h];
    await note(`heading ${head.name}`);
    if ((await linksShown()).length) hiddenByDefault = false;
    if (head.cats.some(c => c.n)) {
      await r.key('Enter');
      for (let c = 0; c < head.cats.length; c++) {
        const cat = head.cats[c];
        if (head.cats.length > 1) {
          await note(`category ${cat.name}`);
          if ((await linksShown()).length) hiddenByDefault = false;
          await r.key('/'); infoOpens++; await note(`info for category ${cat.name}`);
          for (const u of await linksShown()) seen.add(u);
          await r.key('Escape');
          await r.key('Enter');
        }
        const firstTitles = [];
        for (let s = 0; s < cat.n; s++) {
          await note(`${cat.name} song ${s + 1}`);
          if (!(await rowInView())) visBad.push(`${cat.name} song ${s + 1}`);
          if ((await linksShown()).length) hiddenByDefault = false;
          firstTitles.push(await page.evaluate(() => document.querySelector('#rows .song .ti').textContent));
          await r.key('/'); infoOpens++; const inf = await note(`info for ${cat.name} song ${s + 1}`);
          if (await page.evaluate(() => !!document.querySelector('#libInfoBox p'))) tips++;
          for (const u of await linksShown()) seen.add(u);
          await r.key('Escape');
          await r.key('ArrowDown');
        }
        if (cat.n > 8 && !longList) longList = { name: cat.name, n: cat.n, windowMoved: new Set(firstTitles).size > 1, wrapsToTop: await page.evaluate(() => lib.s === 0 && lib.top === 0) };
        if (head.cats.length > 1) { await r.key('Escape'); await r.key('ArrowDown'); }
      }
      await r.key('Escape');
    }
    await r.key('ArrowDown');
  }
  const missing = v2urls.filter(u => !seen.has(u));
  check('2.2a', 'Library shows 150 words or fewer in every state (headings, categories, every song row, every info panel)', maxWords <= 150, { most: maxWords, at: maxAt });
  check('2.7', 'tips and links hidden by default, one input opens them, every v2 link still present', hiddenByDefault && !missing.length && tips > 0,
    { v2Links: v2urls.length, linksFound: seen.size, missing, infoPanelsOpened: infoOpens, panelsWithATip: tips });
  check('2.10', 'long lists move with the focus and the focused row is always fully visible', !visBad.length && !!longList && longList.windowMoved && longList.wrapsToTop, { rowsNotFullyVisible: visBad, longList });
  check('1.5b', `exactly one focused item on every Library state (${infoOpens} info panels and every row)`, !focusBad.length, focusBad.length ? focusBad.slice(0, 8) : undefined);

  // 3.2: the Ready screen of every chart.
  let most = 0, mostId = '', notPlay = [], choices = new Set();
  for (const id of tree.all) {
    await page.evaluate(id => openReady(id, { back: 'home' }), id);
    const s = await r.look();
    if (s.words > most) { most = s.words; mostId = id; }
    if (s.focusText !== 'Play' || s.focusCount !== 1) notPlay.push(id);
    choices.add(await page.evaluate(() => [...document.querySelectorAll('#rdOpts .opt')].map(o => o.dataset.row).join(',')));
  }
  check('3.2', 'Ready shows 60 words or fewer for every chart, and Play is focused on arrival', most <= 60 && !notPlay.length, { charts: tree.all.length, most, chart: mostId, notFocusedOnPlay: notPlay });
  check('3.1', 'Ready offers Play and at most four choices: section, tempo, loop, mode', choices.size === 1 && [...choices][0] === 'play,section,tempo,loop,mode', [...choices]);
  check('errors sweep', 'no page errors', !r.errors.length, r.errors.length ? r.errors : undefined);
  await r.browser.close();
}

// ---------------------------------------------------------------- 1.9: back from everywhere, scripted transitions, random crawl
async function crawl() {
  const r = await fresh(), { page } = r;
  const scr = async () => (await r.look()).id;
  const bad = [], seenT = new Set();
  const goes = async (label, from, to, fn) => { const a = await scr(); await fn(); const b = await scr(); seenT.add(a + '>' + b); if (a !== from || b !== to) bad.push(`${label}: ${a} to ${b}, wanted ${from} to ${to}`); };
  await r.home();
  await goes('Continue', 'home', 'ready', () => r.pad('snare'));
  await goes('Back', 'ready', 'home', () => r.pad('tom3'));
  await goes('Library', 'home', 'library', () => r.pads(['tom2', 'snare']));
  await goes('Back', 'library', 'home', () => r.pad('tom3'));
  await goes('Setlist when empty', 'home', 'settings', () => r.pads(['tom2', 'tom2', 'snare']));
  await goes('Back', 'settings', 'home', () => r.pad('tom3'));
  await goes('Warm-up', 'home', 'ready', () => r.pads(['tom2', 'tom2', 'tom2', 'snare']));
  await goes('Back', 'ready', 'home', () => r.pad('tom3'));
  await goes('Settings', 'home', 'settings', () => r.pads(['tom1', 'snare']));
  await goes('Back', 'settings', 'home', () => r.pad('tom3'));
  await goes('Library', 'home', 'library', () => r.pads(['tom2', 'snare']));
  await goes('Worship pack when empty', 'library', 'settings', () => r.pads(['tom2', 'snare']));
  await goes('Back', 'settings', 'library', () => r.pad('tom3'));
  await goes('to a song', 'library', 'ready', () => r.pads(['tom1', 'snare', 'snare', 'snare']));
  await goes('Play', 'ready', 'play', () => r.pad('snare'));
  await goes('Escape twice', 'play', 'ready', () => r.key('Escape', 2));
  await page.waitForTimeout(650);      // pads are ignored for half a second after a song stops
  await goes('Play', 'ready', 'play', () => r.pad('snare'));
  await goes('Pause button, then Back pad', 'play', 'ready', async () => { await page.click('#quit'); await page.waitForTimeout(650); await r.pad('tom3'); });
  await page.waitForTimeout(650);
  await goes('Play to the end', 'ready', 'results', async () => { await r.pad('snare'); await page.evaluate(() => { game.start = performance.now() - game.end - 1300; }); await r.waitScreen('results'); await page.waitForTimeout(1100); });
  await goes('Retry', 'results', 'play', () => r.pad('snare'));
  await goes('song ends', 'play', 'results', async () => { await page.evaluate(() => { game.start = performance.now() - game.end - 1300; }); await r.waitScreen('results'); await page.waitForTimeout(1100); });
  await goes('Back', 'results', 'ready', () => r.pad('tom3'));
  await goes('Play to the end', 'ready', 'results', async () => { await r.pad('snare'); await page.evaluate(() => { game.start = performance.now() - game.end - 1300; }); await r.waitScreen('results'); await page.waitForTimeout(1100); });
  await goes('Next', 'results', 'ready', () => r.pads(['tom2', 'snare']));
  await goes('Play to the end', 'ready', 'results', async () => { await r.pad('snare'); await page.evaluate(() => { game.start = performance.now() - game.end - 1300; }); await r.waitScreen('results'); await page.waitForTimeout(1100); });
  await goes('Library', 'results', 'library', () => r.pads(['tom2', 'tom2', 'snare']));
  await goes('Back x3', 'library', 'home', () => r.pads(['tom3', 'tom3', 'tom3']));
  // Calibration: Settings, Timing, Calibration, wait for it to end, Done.
  await goes('Settings', 'home', 'settings', () => r.pads(['tom1', 'snare']));
  await goes('Calibration', 'settings', 'play', () => r.pads(['tom2', 'tom2', 'tom2', 'snare', 'tom2', 'snare']));
  await goes('Escape twice from calibration', 'play', 'settings', () => r.key('Escape', 2));
  await page.waitForTimeout(650);
  await goes('Calibration', 'settings', 'play', () => r.pad('snare'));
  await goes('calibration ends', 'play', 'results', async () => { await r.waitScreen('results', 40000); await page.waitForTimeout(1100); });
  await goes('Done', 'results', 'settings', () => r.pad('snare'));
  await goes('Back x2', 'settings', 'home', () => r.pads(['tom3', 'tom3']));
  check('1.9b', `every screen-to-screen transition works and Back returns (${seenT.size} different transitions driven by pads)`, !bad.length, bad.length ? bad : [...seenT].sort());

  // Random walk with the keyboard. Every 40 inputs, Back must lead home.
  let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const keys = [['ArrowDown', 30], ['ArrowUp', 12], ['Enter', 32], ['Escape', 12], ['/', 6], ['ArrowRight', 5], ['ArrowLeft', 3]];
  const pick = () => { let x = rnd() * 100; for (const [k, w] of keys) { if ((x -= w) < 0) return k; } return 'Enter'; };
  const visited = new Set(), dead = [], focusBad = [];
  const STEPS = 1600;
  for (let i = 1; i <= STEPS; i++) {
    const s0 = await r.look();
    if (s0.id === 'play') await r.key('Escape'); else await r.key(pick());
    const s = await r.look();
    seenT.add(s0.id + '>' + s.id);
    visited.add(await page.evaluate(() => screen + ':' + (screen === 'library' ? (lib.info ? 'info' : lib.level) : screen === 'settings' ? st.lev + ':' + secId() + (st.adj ? ':adjust' : '') : screen === 'ready' ? (rdUi.adj ? 'adjust' : 'rows') : '')));
    const fp = focusProblems(s); if (fp) focusBad.push(`step ${i}: ${fp}`);
    if (i % 40 === 0) {
      let n = 0; while ((await scr()) !== 'home' && n < 12) { await r.key('Escape'); n++; }
      if ((await scr()) !== 'home') { dead.push(`step ${i}: stuck on ${await scr()}`); await r.home(); }
    }
  }
  check('1.9c', `random walk of ${STEPS} keyboard inputs: Back always leads home, no dead end`, !dead.length, { states: visited.size, transitions: [...seenT].sort().join(' '), linksOpened: r.popups, dead });
  check('1.5c', 'exactly one focused item after every input of the random walk', !focusBad.length, focusBad.length ? focusBad.slice(0, 8) : { statesVisited: visited.size });
  check('errors crawl', 'no page errors', !r.errors.length, r.errors.length ? r.errors.slice(0, 5) : undefined);
  await r.browser.close();
}

// ---------------------------------------------------------------- 1.10: reassign the menu pads
async function padsTest() {
  const r = await fresh(), { page } = r;
  await r.home();
  // Pads only: Settings, Menu pads, the Up row, then hit Crash 2.
  await r.pads(['tom1', 'snare', 'tom2', 'tom2', 'tom2', 'tom2', 'tom2', 'snare', 'snare']);
  const waiting = await page.evaluate(() => document.querySelector('#setPane .row.focus').innerText.replace(/\s+/g, ' '));
  await r.pad('crash2');
  const row = await page.evaluate(() => document.querySelector('#setPane .row.focus').innerText.replace(/\s+/g, ' '));
  // The Down row: give it the Snare, which Select is using. They swap, so Select becomes Tom 2.
  await r.pads(['tom2', 'snare']); await r.pad('snare');
  const map1 = await page.evaluate(() => prefs.menuPads);
  const want = { up: 'crash2', down: 'snare', select: 'tom2', back: 'tom3', info: 'crash1' };
  const legend1 = (await r.look()).legend.map(e => e.text);
  // The new pads now drive the menus and the old ones do not.
  await r.home();
  await r.pad('tom1'); const oldUp = await page.evaluate(() => screenApi.home.i);
  await r.pad('snare'); const newDown = await page.evaluate(() => screenApi.home.i);
  await r.pad('crash2'); const newUp = await page.evaluate(() => screenApi.home.i);
  await r.pad('tom2'); const newSelect = (await r.look()).id;
  await page.reload(); await page.waitForTimeout(300); await page.click('#connect'); await page.waitForTimeout(200);
  const map2 = await page.evaluate(() => prefs.menuPads);
  await r.pad('snare'); const afterReloadDown = await page.evaluate(() => screenApi.home.i);
  const legend2 = (await r.look()).legend.map(e => e.text);
  check('1.10', 'the five menu pads can be reassigned in Settings by pads, a pad in use swaps, and the change survives a reload',
    /Hit a pad/.test(waiting) && /Crash 2/.test(row) && JSON.stringify(map1) === JSON.stringify(want) && JSON.stringify(map2) === JSON.stringify(want) && oldUp === 0 && newDown === 1 && newUp === 0 && newSelect === 'ready' && afterReloadDown === 1,
    { waiting, row, map1, map2, legend1, legend2, oldUp, newDown, newUp, newSelect, afterReloadDown });
  // Mouse: the arrows on a row change it too. Then Reset.
  await page.evaluate(() => go('settings', { section: 'pads' }));
  await page.click('#setPane .row >> nth=4 >> button >> nth=1');
  const byMouse = await page.evaluate(() => prefs.menuPads.info);
  await page.click('#setPane .btnrow .f');
  const reset = await page.evaluate(() => JSON.stringify(prefs.menuPads) === JSON.stringify(MENU_DEFAULT));
  check('1.10b', 'menu pads can also be changed with the mouse, and reset to the defaults', byMouse !== 'crash1' && reset, { byMouse, reset });
  check('errors pads', 'no page errors', !r.errors.length, r.errors.length ? r.errors : undefined);
  await r.browser.close();
}

// ---------------------------------------------------------------- M2 layout: 2.1, 2.2b, 2.3, 2.4, 2.8
async function m2() {
  const r = await fresh(), { page } = r;
  await page.addInitScript(() => {});
  const packCount = await r.importPack();
  const scrollBad = [], fontBad = [], wordsAt = {};
  let smallest = 999, titleMin = 999, focusTitleMin = 999, focusRowMin = 999;
  const measure = async (label, isMenu = true) => {
    const s = await r.look();
    // Try to scroll the page three ways.
    // The wheel is turned over the page edge: over the song list it moves the focus, which is a feature, not a scroll.
    await page.mouse.move(6, H / 2); await page.mouse.wheel(0, 600);
    await page.evaluate(() => { window.scrollTo(0, 500); document.documentElement.scrollTop = 500; document.body.scrollTop = 500; });
    await page.keyboard.press('End').catch(() => {});
    const p = await page.evaluate(() => ({ y: scrollY, x: scrollX, top: document.documentElement.scrollTop, btop: document.body.scrollTop, sh: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, h: innerHeight, w: innerWidth }));
    if (p.y || p.x || p.top || p.btop || p.sh > p.h || p.sw > p.w) scrollBad.push(`${label}: ${JSON.stringify(p)}`);
    wordsAt[label] = s.words;
    if (!isMenu) return s;
    const f = await page.evaluate(() => {
      const scr = [...document.querySelectorAll('.screen')].find(x => !x.hidden);
      const out = { small: [], min: 999, titles: [], focusTitle: null, focusRow: null };
      const walk = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (!el.getClientRects().length) continue;
        let px = parseFloat(getComputedStyle(el).fontSize);
        const svg = el.closest('svg');
        if (svg) px *= svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;   // text inside the kit picture scales with it
        out.min = Math.min(out.min, px);
        if (px < 16) out.small.push(n.textContent.trim().slice(0, 30) + ' ' + px.toFixed(1));
      }
      for (const t of scr.querySelectorAll('.song .ti')) { const px = parseFloat(getComputedStyle(t).fontSize); if (t.closest('.focus')) out.focusTitle = px; else out.titles.push(px); }
      const fr = scr.querySelector('.song.focus'); if (fr) out.focusRow = fr.getBoundingClientRect().height;
      return out;
    });
    smallest = Math.min(smallest, f.min);
    if (f.small.length) fontBad.push(`${label}: ${f.small.slice(0, 4).join(' | ')}`);
    if (f.titles.length) titleMin = Math.min(titleMin, ...f.titles);
    if (f.focusTitle) focusTitleMin = Math.min(focusTitleMin, f.focusTitle);
    if (f.focusRow) focusRowMin = Math.min(focusRowMin, f.focusRow);
    return s;
  };
  await r.home(); await measure('home');
  await r.key('ArrowDown'); await r.key('Enter'); await measure('library headings');
  await r.key('Enter'); await measure('library categories');
  await r.key('Enter'); await r.key('ArrowDown', 3); await measure('library songs');
  // 2.4
  const rowShape = await page.evaluate(() => [...document.querySelectorAll('#rows .song')].map(x => [...x.children].map(c => c.className).join(',') + '|' + [...x.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).length));
  check('2.4', 'a song row shows only title, difficulty pips, best stars and tempo', rowShape.length === 8 && rowShape.every(x => x === 'ti,pips,stars,bpm|0'), [...new Set(rowShape)]);
  await r.key('/'); await measure('library info');
  await r.key('Escape'); await r.key('Escape'); await r.key('ArrowDown', 4); await r.key('Enter'); await r.key('ArrowDown', 9); await measure('library long list');
  await r.key('Enter'); await measure('ready');
  await r.key('ArrowDown', 2); await r.key('Enter'); await measure('ready adjusting');
  await r.key('Escape'); await r.key('ArrowUp', 2); await r.key('Enter'); await page.waitForTimeout(1500); await measure('play', false);
  await page.evaluate(() => { game.start = performance.now() - game.end - 1300; }); await r.waitScreen('results'); await measure('results');
  await r.key('/'); await measure('results details');
  if (packCount) { await page.evaluate(() => go('library', { fresh: true })); await r.key('ArrowDown'); await r.key('Enter'); await r.key('Enter'); await r.key('ArrowDown', 2); await measure('library pack songs'); }
  // Settings is not in test 2.1's list, but its text size is menu text, so every section is measured too.
  await page.evaluate(() => { userCharts.length || addUserChart({ id: newId(), title: 'Font check song', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm: 80, bars: 8, notes: [{ p: 0, pad: 'snare', v: 90 }], sections: [{ name: 'Intro', bar: 0 }] }); addToSet(userCharts[0].id); addToSet('g-verse'); go('settings'); openEditor(userCharts[0].id); });
  for (let i = 0; i < 10; i++) { await measure('settings ' + i); await r.key('Enter'); await measure('settings pane ' + i); await r.key('Escape'); await r.key('ArrowDown'); }
  const home = wordsAt.home;
  check('2.1', `Home, Library, Ready, Play and Results never scroll the page at ${W} by ${H}`, !scrollBad.length, scrollBad.length ? scrollBad.slice(0, 5) : { statesTried: Object.keys(wordsAt).length });
  check('2.2b', 'Home shows 40 words or fewer', home <= 40, { home, library: Object.fromEntries(Object.entries(wordsAt).filter(e => /library/.test(e[0]))) });
  check('2.3', 'no menu text under 16 px, song titles 22 px or more, focused row 28 px or more', !fontBad.length && titleMin >= 22 && focusTitleMin >= 28 && focusRowMin >= 28,
    { smallestText: +smallest.toFixed(1), songTitle: +titleMin.toFixed(1), focusedTitle: +focusTitleMin.toFixed(1), focusedRowHeight: Math.round(focusRowMin), under16: fontBad.slice(0, 6) });

  // 2.8 preview.
  await page.evaluate(() => { window.__starts = 0; for (const C of [AudioBufferSourceNode, OscillatorNode]) { const f = C.prototype.start; C.prototype.start = function (...a) { window.__starts++; return f.apply(this, a); }; } });
  await page.evaluate(() => go('library', { fresh: true })); await r.key('Enter'); await r.key('Enter');
  const t0 = await page.evaluate(() => performance.now());
  await page.waitForTimeout(600);
  const early = await page.evaluate(() => ({ starts: window.__starts, last: lastPreview }));
  await page.waitForTimeout(800);
  const late = await page.evaluate(() => ({ starts: window.__starts, last: lastPreview, focus: libSongs()[lib.s].id, audio: actx && actx.state, twoBars: (() => { const c = libSongs()[lib.s]; return buildRun(c, { from: 0, to: 2, bpm: c.bpm }).notes.length; })() }));
  await r.key('ArrowDown'); await page.waitForTimeout(500); await r.key('ArrowDown'); await page.waitForTimeout(500);
  const moved = await page.evaluate(() => ({ last: lastPreview.id, focus: libSongs()[lib.s].id }));
  // Switch it off in Settings with the keyboard: Library section, Song preview row.
  await page.evaluate(() => go('settings')); await r.key('ArrowDown'); await r.key('Enter'); await r.key('Enter');
  const off = await page.evaluate(() => prefs.preview);
  await page.evaluate(() => { window.__starts = 0; lastPreview = null; go('library', { fresh: true }); }); await r.key('Enter'); await r.key('Enter'); await page.waitForTimeout(1500);
  const silent = await page.evaluate(() => ({ starts: window.__starts, last: lastPreview }));
  check('2.8', 'holding focus on a song for one second plays a two-bar preview, and it can be switched off',
    early.starts === 0 && late.last && late.last.id === late.focus && late.last.bars === 2 && late.last.notes === late.twoBars && late.starts >= late.twoBars && late.last.at - t0 >= 950 && late.last.at - t0 <= 1400 && moved.last === late.focus && off === false && silent.starts === 0 && !silent.last,
    { soundsBeforeOneSecond: early.starts, startedAfterMs: late.last && Math.round(late.last.at - t0), bars: late.last && late.last.bars, notesInTwoBars: late.twoBars, soundsStarted: late.starts, audio: late.audio, noPreviewWhenFocusMovesOn: moved.last === late.focus, switchedOff: off === false, soundsWhenOff: silent.starts });
  check('errors m2', 'no page errors', !r.errors.length, r.errors.length ? r.errors : undefined);
  await r.browser.close();
}

// ---------------------------------------------------------------- M3: 3.3, 3.4, 3.5, 3.6
async function m3() {
  const r = await fresh(), { page } = r;
  const tempo = () => page.evaluate(() => document.querySelector('#rdOpts [data-row=tempo] b span').textContent);
  // 3.3 with pads on "Four on the floor" (118 BPM).
  await page.evaluate(() => { delete prefs.bpmBy['g-floor4']; openReady('g-floor4', { back: 'home' }); });
  const steps = [await tempo()];
  await r.pads(['tom2', 'tom2', 'snare']);
  for (let i = 0; i < 5; i++) { await r.pad('tom2'); steps.push(await tempo()); }
  for (let i = 0; i < 5; i++) { await r.pad('tom1'); steps.push(await tempo()); }
  await r.pad('crash1'); await r.pad('tom2'); const fineDown = await tempo(); await r.pad('tom1'); await r.pad('tom1'); const fineUp = await tempo();
  await r.pad('snare');
  const pct = steps.map(s => +/(\d+)%/.exec(s)[1]);
  check('3.3', 'tempo steps at 60, 70, 80, 90 and 100%, plus fine adjustment of one BPM', JSON.stringify(pct) === JSON.stringify([100, 90, 80, 70, 60, 60, 70, 80, 90, 100, 100]) && /^117 BPM/.test(fineDown) && /^119 BPM/.test(fineUp),
    { steps: steps.join(' > '), fineDown, fineUp });

  // 3.6 with pads: section and tempo for two songs, then reload.
  const setReady = async (id, downs) => {
    await page.evaluate(id => openReady(id, { back: 'home' }), id);
    await r.pads(['tom2', 'snare', 'tom1', 'tom1', 'snare']);            // Section: two steps on
    await r.pads(['tom2', 'snare', ...Array(downs).fill('tom2'), 'snare']);  // Tempo: so many steps down
    return page.evaluate(() => [...document.querySelectorAll('#rdOpts .opt b span')].map(x => x.textContent));
  };
  await page.evaluate(() => { for (const id of ['g-form', 'g-verse']) { delete prefs.bpmBy[id]; delete prefs.secBy[id]; } });
  const a1 = await setReady('g-form', 2), b1 = await setReady('g-verse', 1);
  await page.reload(); await page.waitForTimeout(300);
  const read = id => page.evaluate(id => { openReady(id, { back: 'home' }); return [...document.querySelectorAll('#rdOpts .opt b span')].map(x => x.textContent); }, id);
  const a2 = await read('g-form'), b2 = await read('g-verse'), c2 = await read('g-chorus');
  check('3.6', 'the last tempo and section used for each song are remembered across a reload', a1[0] !== 'Whole song' && JSON.stringify(a1.slice(0, 2)) === JSON.stringify(a2.slice(0, 2)) && JSON.stringify(b1.slice(0, 2)) === JSON.stringify(b2.slice(0, 2)) && a1[1] !== b1[1] && c2[0] === 'Whole song' && /100%/.test(c2[1]),
    { 'g-form': a2.slice(0, 2), 'g-verse': b2.slice(0, 2), untouched: c2.slice(0, 2) });

  // 3.4: every v2 setting exactly once in Settings.
  await r.home(); await page.click('#connect'); await page.waitForTimeout(200);
  await page.evaluate(() => go('settings'));
  const found = [];
  for (let i = 0; i < 10; i++) {
    found.push(...await page.evaluate(() => [...document.querySelectorAll('#setPane .row > span:first-child, #setPane .btnrow .f, #setPane h3')].map(x => x.textContent.trim())));
    await r.key('ArrowDown');
  }
  const need = { latency: /^Latency$/, calibration: /^Calibration$/, 'note speed': /^Note speed$/, 'volume strictness': /^Volume strictness$/, click: /^Click$/, 'backing drums': /^Backing drums$/,
    'EZdrummer output': /^EZdrummer output$/, 'backing volume': /^Backing volume$/, 'song audio volume': /^Song audio volume$/, 'pad sounds': /^Pad sounds$/, 'pad forwarding': /^Pad forwarding/,
    'kit mapping': /^Pad mapping$/, 'learn all': /^Learn all pads$/, 'reset mapping': /^Reset to Roland defaults$/, 'save mapping': /^Save mapping$/, 'load mapping': /^Load mapping$/, 'back up': /^Back up/, restore: /^Restore/ };
  const countOf = Object.fromEntries(Object.entries(need).map(([k, re]) => [k, found.filter(t => re.test(t)).length]));
  const elsewhere = await page.evaluate(() => { const out = []; for (const id of ['home', 'library', 'ready', 'play', 'results']) { const t = document.getElementById(id).textContent; for (const w of ['Latency', 'Note speed', 'strictness', 'Backing', 'EZdrummer', 'Pad sounds', 'forwarding', 'Calibration']) if (t.includes(w)) out.push(id + ': ' + w); } return out; });
  check('3.4', 'every v2 setting exists exactly once in Settings', Object.values(countOf).every(n => n === 1) && !elsewhere.length, { counts: countOf, alsoOutsideSettings: elsewhere });

  // 3.5: change every setting with the keyboard, reload, and read them back.
  const readAll = async () => {
    const out = {};
    await page.evaluate(() => go('settings'));
    for (let i = 0; i < 6; i++) {
      Object.assign(out, await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#setPane > .row.f')].map(x => [x.firstChild.textContent, x.querySelector('b span').textContent]))));
      await r.key('ArrowDown');
    }
    return out;
  };
  const before = await readAll();
  await page.evaluate(() => go('settings'));
  for (let i = 0; i < 4; i++) {           // Play, Library, Sound, Timing
    await r.key('Enter');
    const n = await page.evaluate(() => document.querySelectorAll('#setPane > .row.f').length);
    for (let k = 0; k < n; k++) {
      const kind = await page.evaluate(() => { const x = document.querySelector('#setPane .row.focus'); return x.firstChild.textContent === 'Calibration' ? 'skip' : x.querySelector('button') ? 'value' : 'toggle'; });
      if (kind === 'value') await r.key('ArrowLeft'); else if (kind === 'toggle') await r.key('Enter');
      await r.key('ArrowDown');
    }
    await r.key('Escape'); await r.key('ArrowDown');
  }
  // Latency by pads as well: five more steps down in big steps.
  await page.evaluate(() => go('settings', { section: 'timing' })); await r.pads(['snare', 'snare', 'tom2', 'tom2', 'snare']);
  // Kit mapping: teach Tom 1 a new note by MIDI.
  await page.evaluate(() => go('settings', { section: 'kit' }));
  await page.click('#map [data-learn="tom1"]'); await page.evaluate(() => window.__robot.send(0x99, 61, 90)); await page.waitForTimeout(3300);
  const changed = await readAll(), map1 = await page.evaluate(() => mapping.tom1);
  await page.reload(); await page.waitForTimeout(300); await page.click('#connect'); await page.waitForTimeout(200);
  const after = await readAll(), map2 = await page.evaluate(() => mapping.tom1);
  const unchanged = Object.keys(changed).filter(k => changed[k] === before[k] && !['Calibration', 'EZdrummer output', 'Kit', 'Up', 'Down', 'Select', 'Back', 'Info'].includes(k));
  const lost = Object.keys(changed).filter(k => changed[k] !== after[k]);
  const latencyOk = changed.Latency === '-11 ms';      // one fine step by keyboard, two big steps by pads
  check('3.5', 'all settings survive a reload (each one changed with keyboard or pads, then read back)', !unchanged.length && !lost.length && latencyOk && JSON.stringify(map1) === '[61]' && JSON.stringify(map2) === '[61]',
    { settings: Object.keys(changed).length, notChanged: unchanged, lostOnReload: lost, before, after, tom1Notes: map2 });
  // R1 (added before M3 review round 1): the fullest Ready anyone can make. A hand-made chart with a 14-word title and
  // long section names, stars, the Select pad on a two-word pad, a message showing, each choice while it is adjusted,
  // and the mouse resting on another row.
  const fullest = await page.evaluate(() => {
    resetMapping();          // the 3.5 check above taught Tom 1 another note
    const long = (n, w) => Array.from({ length: n }, (_, i) => w + i).join(' ');
    const id = newId();
    addUserChart({ id, title: long(14, 'title'), pack: 'My songs', user: true, ts: '12/8', pulses: 4, sub: 3, bpm: 75, bars: 8, notes: [{ p: 0, pad: 'snare', v: 90 }],
      sections: [{ name: long(7, 'intro'), bar: 0 }, { name: long(7, 'verse'), bar: 2 }, { name: long(7, 'chorus'), bar: 4 }] });
    runLog.push({ id, title: 'x', d: Date.now(), bpm: 75, native: 75, pct: 100, dyn: null, eff: 100, stars: 5, off: 0, whole: true, range: 'all', dur: 10, secs: [] });
    prefs.menuPads = { up: 'tom1', down: 'tom2', select: 'crash2', back: 'tom3', info: 'crash1' }; savePrefs();
    return id;
  });
  const wordsNow = () => page.evaluate(() => { const scr = [...document.querySelectorAll('.screen')].find(x => !x.hidden); return (scr.innerText + ' ' + (banner.style.display === 'block' ? banner.innerText : '')).split(/\s+/).filter(Boolean).length; });
  const fullCounts = {};
  let fullMost = 0;
  const note = async label => { await page.evaluate(() => showBanner('MIDI is blocked in site settings.')); const n = await wordsNow(); fullCounts[label] = n; fullMost = Math.max(fullMost, n); };
  await page.evaluate(id => openReady(id, { back: 'home' }), fullest);
  await note('arrival');
  await r.pads(['tom2', 'crash2', 'tom1']); await note('section');                       // a section with a long name
  await r.pads(['crash2', 'tom2', 'crash2', 'tom1']); await r.pads(['crash2', 'tom2', 'crash2', 'tom1']); await note('loop');   // tempo left alone, loop 2 times
  await r.pads(['crash2', 'tom1', 'crash2', 'tom2']); await note('tempo');                // back up to tempo, one step down
  await r.pad("crash1"); await r.pad("tom2"); await note("tempo, fine steps");
  for (const row of ['section', 'loop', 'mode']) { await page.hover(`#rdOpts [data-row=${row}]`); await note('tempo, mouse on ' + row); }
  await page.mouse.move(0, 0);
  const fullFit = await page.evaluate(() => ({ page: document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth,
    out: [...document.querySelectorAll('#ready .f, #ready h2, #ready .legend')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.bottom > innerHeight + .5 || q.right > innerWidth + .5); }).length }));
  await r.pad('crash2');
  await page.evaluate(() => { setBanner(false); prefs.menuPads = Object.assign({}, MENU_DEFAULT); savePrefs(); });
  const fullState = await page.evaluate(() => [...document.querySelectorAll('#rdOpts .opt b span')].map(x => x.textContent).join(' | '));
  check('R1', 'the fullest Ready (hand-made chart, 14-word title, long section names, stars, two-word pads, a message, every choice while adjusted, mouse on another row) is 60 words or fewer and fits',
    fullMost <= 60 && fullFit.page && !fullFit.out, { most: fullMost, counts: fullCounts, fits: fullFit, choices: fullState });

  // R2: on every chart the five tempo steps read 60, 70, 80, 90 and 100% on screen, walked by pads on the rounding cases.
  await page.evaluate(() => go('settings', { section: 'songs' })); await r.importPack();
  const offSteps = await page.evaluate(() => {
    const bad = [];
    for (const c of allCharts()) {
      delete prefs.bpmBy[c.id]; openReady(c.id, { back: 'home' });
      const shown = STEPS.map(p => { rd.bpm = stepBpm(p); screenApi.ready.render(); return document.querySelector('#rdOpts [data-row=tempo] b span').textContent; });
      rd.bpm = baseBpm(); screenApi.ready.render();
      if (shown.map(t => +/(\d+)%/.exec(t)[1]).join() !== STEPS.join() || new Set(shown).size !== 5) bad.push(c.id.slice(0, 2) === 'pk' ? 'a pack chart at ' + Math.round(c.bpm) + ' BPM' : c.id + ' ' + shown.join(' | '));
    }
    return { charts: allCharts().length, bad };
  });
  await page.evaluate(() => { const c = allCharts().find(c => !c.user && (Math.round(c.bpm) * 9) % 10 !== 0) || allCharts()[0]; delete prefs.bpmBy[c.id]; openReady(c.id, { back: 'home' }); });
  const walked = [await tempo()];
  await r.pads(['tom2', 'tom2', 'snare']);
  for (let i = 0; i < 4; i++) { await r.pad('tom2'); walked.push(await tempo()); }
  for (let i = 0; i < 4; i++) { await r.pad('tom1'); }
  await r.pad('snare');
  const walkedPct = walked.map(t => +/(\d+)%/.exec(t)[1]);
  check('R2', 'on every chart the five tempo steps read exactly 60, 70, 80, 90 and 100% (one chart whose 90% is not a whole BPM walked by pads as well)', !offSteps.bad.length && walkedPct.join() === '100,90,80,70,60', { charts: offSteps.charts, wrong: offSteps.bad.slice(0, 6), walked: walked.join(' > ') });
  // ---- Added after M3 review round 1.
  // R3: hand-made songs of every tempo, slow ones above all: five different steps that read 60 to 100%, each the
  // right share of the song's tempo, and Perform reads 100%.
  const slow = await page.evaluate(() => {
    const out = [];
    for (const bpm of [2.4, 3.6, 5, 8, 9.9, 10, 10.4, 11, 12.5, 17.5, 20, 29, 30, 40, 44, 45, 67.5, 92.5, 100, 260, 480]) {
      const id = newId();
      addUserChart({ id, title: 'Tempo ' + bpm, pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm, bars: 2, notes: [{ p: 0, pad: 'snare', v: 90 }], sections: [{ name: 'Song', bar: 0 }] });
      openReady(id, { back: 'home' });
      const read = () => document.querySelector('#rdOpts [data-row=tempo] b span').textContent;
      const seen = [read()], vals = [rd.bpm];
      for (let i = 0; i < 5; i++) { changeChoice('tempo', -1); screenApi.ready.render(); seen.push(read()); vals.push(rd.bpm); }
      for (let i = 0; i < 6; i++) changeChoice('tempo', 1);
      const top = rd.bpm;
      changeChoice('tempo', -1, true); const fineDown = rd.bpm; changeChoice('tempo', 1, true); changeChoice('tempo', 1, true); const fineUp = rd.bpm;
      rd.mode = 'perform'; screenApi.ready.render(); const perf = read(); rd.mode = 'practice'; rd.bpm = baseBpm(); rememberReady(); screenApi.ready.render();
      // Fine steps: from 100% down to the 90% step there must be at least one tempo in between, and the floor and
      // ceiling read 40% and 130% (to the nearest whole percent).
      rd.bpm = baseBpm(); let between = -1; const mark90 = stepBpm(90);
      for (let i = 0; i < 400 && rd.bpm > mark90 + 1e-9; i++) { changeChoice('tempo', -1, true); between++; }
      const landed = Math.abs(rd.bpm - mark90) < 1e-9;
      for (let i = 0; i < 4000; i++) { const was = rd.bpm; changeChoice('tempo', -1, true); if (rd.bpm === was) break; }
      screenApi.ready.render(); const floor = read();
      for (let i = 0; i < 8000; i++) { const was = rd.bpm; changeChoice('tempo', 1, true); if (rd.bpm === was) break; }
      screenApi.ready.render(); const ceil = read(); rd.bpm = baseBpm();
      const unit = (bpm < 30 || bpm % 1) ? 0.1 : 1;
      const pcts = seen.map(t => +/(\d+)%/.exec(t)[1]), tol = unit / 2 + 0.0001;
      const ok = pcts.join() === '100,90,80,70,60,60' && new Set(vals.slice(0, 5)).size === 5 && vals.slice(0, 5).every((v, i) => Math.abs(v - bpm * [100, 90, 80, 70, 60][i] / 100) <= tol)
        && Math.abs(top - bpm) <= tol && fineDown < top && fineUp > top && /100%/.test(perf) && between >= 1 && / 40%$/.test(floor) && / 130%$/.test(ceil);
      out.push({ bpm, ok, steps: seen.join(' > '), fine: [fineDown, fineUp], perform: perf, between, landed, floor, ceil });
    }
    return out;
  });
  check('R3', 'songs from 2.4 to 480 BPM: five different tempo steps that read 100, 90, 80, 70 and 60%, each that share of the song, fine steps both ways that reach tempos between two steps, floor at 40% and ceiling at 130%, Perform at 100%', slow.every(x => x.ok), slow.filter(x => !x.ok).length ? slow.filter(x => !x.ok) : slow.map(x => x.steps.split(' > ').slice(0, 5).join(' > ') + ' (' + x.between + ' between, ' + x.floor + ' to ' + x.ceil + ')'));
  // The 40 BPM song by pads.
  await page.evaluate(() => { const c = userCharts.find(c => c.title === 'Tempo 40'); delete prefs.bpmBy[c.id]; openReady(c.id, { back: 'home' }); });
  const slowWalk = [await tempo()];
  await r.pads(['tom2', 'tom2', 'snare']);
  for (let i = 0; i < 4; i++) { await r.pad('tom2'); slowWalk.push(await tempo()); }
  await r.pad('snare');
  check('R3b', 'a 40 BPM song walked by pads reads 40, 36, 32, 28 and 24 BPM at 100 to 60%', slowWalk.join(' > ') === '40 BPM · 100% > 36 BPM · 90% > 32 BPM · 80% > 28 BPM · 70% > 24 BPM · 60%', slowWalk.join(' > '));

  // R4 to R7 need a second MIDI input and output. They are added before the app starts, on every load from here on.
  await r.context.addInitScript(() => {
    const a = window.__robot.access;
    a.inputs.set('in2', { id: 'in2', name: 'Second input', manufacturer: 'Robot', state: 'connected', connection: 'open', type: 'input', onmidimessage: null });
    window.__out2 = { id: 'out2', name: 'Second out', manufacturer: 'Robot', state: 'connected', connection: 'open', type: 'output', send() {} };
    a.outputs.set('out2', window.__out2);
  });
  const reloadKit = async () => { await page.reload(); await page.waitForTimeout(300); if (await page.evaluate(() => !midiAccess)) await page.click('#connect'); await page.waitForTimeout(250); };
  const rowValue = label => page.evaluate(label => { const x = [...document.querySelectorAll('#setPane .row')].find(x => x.firstChild.textContent === label); return x ? x.querySelector('b span').textContent : null; }, label);
  await reloadKit();
  // R4: the kit input chosen in Settings is still the kit after a reload.
  await page.evaluate(() => go('settings', { section: 'kit' })); await r.key('Enter'); await r.key('ArrowRight');
  const kitChosen = await rowValue('Kit');
  await reloadKit();
  await page.evaluate(() => go('settings', { section: 'kit' }));
  const kitAfter = await rowValue('Kit'), kitInUse = await page.evaluate(() => input && input.name);
  check('R4', 'the kit input chosen in Settings (the second of two) is still the kit after a reload', kitChosen === 'Second input' && kitAfter === 'Second input' && kitInUse === 'Second input', { chosen: kitChosen, afterReload: kitAfter, listeningTo: kitInUse });
  await page.evaluate(() => chooseInput('robot-in'));
  // R5: the EZdrummer output survives a reload, and being unplugged for a while.
  await page.evaluate(() => go('settings', { section: 'sound' })); await r.key('Enter'); await r.key('ArrowDown'); await r.key('ArrowRight');
  const outChosen = await rowValue('EZdrummer output');
  await reloadKit();
  const outAfter = await page.evaluate(() => midiOut && midiOut.name);
  const outGone = await page.evaluate(() => { window.__robot.access.outputs.delete('out2'); refreshDevices(); return [midiOut && midiOut.name, prefs.midiOut]; });
  const outBack = await page.evaluate(() => { window.__robot.access.outputs.set('out2', window.__out2); refreshDevices(); return midiOut && midiOut.name; });
  check('R5', 'the EZdrummer output chosen in Settings survives a reload, and comes back by itself after being unplugged', outChosen === 'Second out' && outAfter === 'Second out' && outGone.join() === 'Robot out,Second out' && outBack === 'Second out',
    { chosen: outChosen, afterReload: outAfter, whileUnplugged: outGone, pluggedBackIn: outBack });
  // R6: Progress, Show.
  await page.evaluate(() => go('settings', { section: 'history' })); await r.key('Enter'); await r.key('ArrowRight');
  const progChosen = await rowValue('Table');
  await reloadKit();
  await page.evaluate(() => go('settings', { section: 'history' }));
  const progAfter = await rowValue('Table');
  check('R6', 'Progress, Table survives a reload', progChosen === 'Last 20 runs' && progAfter === 'Last 20 runs', { chosen: progChosen, afterReload: progAfter });
  await r.key('Enter'); await r.key('ArrowLeft');
  // R7: with no kit connected, choosing EZdrummer asks for MIDI (as version 2 did) and the output row fills in.
  await page.evaluate(() => { prefs.backing = 'synth'; savePrefs(); });
  await page.reload(); await page.waitForTimeout(300);
  const noMidi = await page.evaluate(() => !midiAccess);
  await page.evaluate(() => go('settings', { section: 'sound' })); await r.key('Enter');
  const outBefore = await rowValue('EZdrummer output');
  for (let i = 0; i < 3 && await rowValue('Backing drums') !== 'EZdrummer'; i++) await r.key('ArrowRight');
  await page.waitForTimeout(300);
  const ez = { backing: await rowValue('Backing drums'), output: await rowValue('EZdrummer output'), midi: await page.evaluate(() => !!midiAccess && !!input) };
  check('R7', 'with no kit connected the output row still names the stored output, and choosing EZdrummer connects MIDI', noMidi && outBefore === 'Second out' && /EZdrummer/.test(ez.backing) && ez.output === 'Second out' && ez.midi, { noMidiAtFirst: noMidi, outputBefore: outBefore, after: ez });
  await page.evaluate(() => { prefs.backing = 'synth'; selectOutput('Robot out', true); savePrefs(); });
  check('errors m3', 'no page errors', !r.errors.length, r.errors.length ? r.errors : undefined);
  await r.browser.close();
}


// ---------------------------------------------------------------- The two Settings states that listen to the whole kit
// Added after M1 review round 1: waiting for a menu pad, and kit Learn. Also the smaller points that review raised.
async function special() {
  const r = await fresh(), { page } = r;
  let dialogs = 0;
  page.on('dialog', d => { dialogs++; d.dismiss().catch(() => {}); });
  const send = (note, vel = 90) => page.evaluate(([n, v]) => window.__robot.send(0x99, n, v), [note, vel]).then(() => page.waitForTimeout(180));
  const legend = async () => (await r.look()).legend.map(e => e.text.replace(/\s+/g, ' ').trim());
  const menuPads = () => page.evaluate(() => JSON.stringify(prefs.menuPads));
  const DEF = JSON.stringify({ up: 'tom1', down: 'tom2', select: 'snare', back: 'tom3', info: 'crash1' });
  const toCapture = async () => { await page.evaluate(() => go('settings', { section: 'pads' })); await r.pads(['snare', 'snare']); };

  // Waiting for a menu pad: only a real pad is taken.
  await toCapture();
  const capLegend = await legend(), capLook = await r.look();
  await send(44); await send(44, 127); await send(99); await send(48, 10);     // hi-hat pedal twice, an unmapped note, a soft Tom 1
  const still = await page.evaluate(() => !!capturePad && st.cap === 'up');
  const afterPedal = await r.look(), padsAfterPedal = await menuPads();
  check('S1', 'while Settings waits for a menu pad, the hi-hat pedal, an unmapped note and a soft touch are ignored', still && padsAfterPedal === DEF && !focusProblems(afterPedal) && afterPedal.legend.length === 1,
    { still, pads: padsAfterPedal, focus: focusProblems(afterPedal), legend: await legend() });
  check('S2', 'the legend while waiting shows one entry: the Back pad cancels', capLegend.length === 1 && /^Tom 3 Cancel$/.test(capLegend[0]) && !focusProblems(capLook), capLegend);
  await r.pad('tom3');
  const cancelled = await page.evaluate(() => !capturePad && screen === 'settings' && st.lev === 'pane');
  check('S3', 'the Back pad cancels the wait and changes nothing', cancelled && await menuPads() === DEF && (await legend()).length >= 4, { cancelled, pads: await menuPads(), legend: await legend() });
  // The time-out still ends it by itself.
  await r.pad('snare'); await page.waitForTimeout(6300);
  check('S4', 'the wait ends by itself after 6 s', await page.evaluate(() => !capturePad) && await menuPads() === DEF);
  // A good change made before a pedal hit is still there after a reload.
  await r.pads(['tom2', 'tom2', 'tom2', 'tom2', 'snare']); await r.pad('crash2');          // Info row: Crash 2
  await r.pads(['tom1', 'tom1', 'tom1', 'tom1', 'snare']); await send(44); await r.pad('tom3');
  const saved = await menuPads();
  await page.reload(); await page.waitForTimeout(300); await page.click('#connect'); await page.waitForTimeout(200);
  const reloaded = await menuPads();
  check('S5', 'an earlier change survives a pedal hit and a reload', saved === reloaded && JSON.parse(reloaded).info === 'crash2' && JSON.parse(reloaded).up === 'tom1', { saved, reloaded });
  // Damaged saved pads are repaired one by one, and the legend is still drawn.
  await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('drumhero.play.v2')); p.menuPads = { up: 'hhpedal', down: 'tom2', select: 'snare', back: 'tom3', info: 'crash2' }; localStorage.setItem('drumhero.play.v2', JSON.stringify(p)); });
  await page.reload(); await page.waitForTimeout(300); await page.click('#connect'); await page.waitForTimeout(200);
  const repaired = JSON.parse(await menuPads()), homeLegend = await legend();
  check('S6', 'a damaged saved menu pad is repaired by itself and the others are kept', repaired.up === 'tom1' && repaired.info === 'crash2' && new Set(Object.values(repaired)).size === 5 && homeLegend.length === 4, { repaired, homeLegend });
  await page.evaluate(() => { prefs.menuPads = Object.assign({}, MENU_DEFAULT); savePrefs(); go('home'); });

  // Kit Learn.
  const map = () => page.evaluate(() => JSON.stringify(mapping));
  const map0 = await map();
  const toKit = async () => { await page.evaluate(() => go('settings', { section: 'kit' })); await r.pads(['snare', 'tom2', 'snare']); };   // pane, Learn all pads, Select
  await toKit();
  const l1 = await page.evaluate(() => learning.slice()), learnLegend = await legend(), learnLook = await r.look();
  check('S7', 'Learn all pads started by pads shows a legend (Select pad skips, Back pad stops) and one focused item, the row being taught',
    l1.length === 13 && l1[0] === 'crash1' && learnLegend.join('|') === 'Snare Skip|Tom 3 Stop' && !focusProblems(learnLook) && /Hit it now/.test(learnLook.focusText), { learning: l1.length, learnLegend, focus: learnLook.focusText });
  await send(45, 6); await send(48, 90); await send(45, 90); await send(49, 19);        // soft crosstalk, and the Up and Down pads
  const l2 = await page.evaluate(() => learning[0]);
  check('S8', 'during Learn a touch softer than 20 is ignored and another menu pad keeps its notes', l2 === 'crash1' && await map() === map0, { row: l2 });
  await r.pads(['snare', 'snare', 'snare', 'snare']);
  const l3 = await page.evaluate(() => learning[0]);
  check('S9', 'the Select pad skips the row being taught (four hits, four rows) and nothing is learned', l3 === 'tom1' && await map() === map0, { row: l3 });
  await r.pads(['tom3', 'tom3', 'tom3', 'tom3']);
  const after = await r.look(), l4 = await page.evaluate(() => learning.length);
  check('S10', 'the Back pad stops Learn and further Back hits walk out to Home; the kit map is untouched', l4 === 0 && await map() === map0 && after.id === 'home', { learning: l4, screen: after.id, mapSame: await map() === map0 });
  // A real lesson still works: Crash 1 gets a new note, then its second zone inside 3 s.
  await toKit(); await send(61); await send(62); await page.waitForTimeout(3100);
  const taught = await page.evaluate(() => [mapping.crash1, learning[0]]);
  await r.pad('tom3');
  check('S11', 'a pad is still taught by hitting it, a second zone is added, and Learn moves on to the next row', JSON.stringify(taught) === '[[61,62],"crash2"]', taught);
  // The Back pad's own row: the pad is taught like any other, and only Skip is offered.
  await page.evaluate(() => { resetMapping(); go('settings', { section: 'kit' }); });
  await page.click('#map [data-learn="tom3"]');
  const ownLegend = await legend();
  await send(43); await send(58); await page.waitForTimeout(3100);
  check('S12', 'on the Back pad\'s own row the pad is taught normally and the legend offers only Skip', ownLegend.join('|') === 'Snare Skip' && await page.evaluate(() => JSON.stringify(mapping.tom3) === '[43,58]' && !learning.length), { ownLegend, tom3: await page.evaluate(() => mapping.tom3) });
  // Keyboard and mouse ways out.
  await page.click('#map [data-learn="ride"]'); await r.key('Enter'); const k1 = await page.evaluate(() => learning.length);
  await page.click('#map [data-learn="ride"]'); await r.key('Escape'); const k2 = await page.evaluate(() => [learning.length, screen, st.lev]);
  await page.evaluate(() => learnAll()); await page.click('#settings .legend [data-act="back"]'); const k3 = await page.evaluate(() => learning.length);
  await page.evaluate(() => learnAll()); await page.click('#setPane .btnrow .f'); const k4 = await page.evaluate(() => learning.length);
  await page.evaluate(() => learnAll()); await page.click('#setRail .f >> nth=0'); const k5 = await page.evaluate(() => [learning.length, secId()]);
  check('S13', 'Learn also ends by Enter (skip), Escape, the legend, the Stop learning button and a click on another section', k1 === 0 && k2[0] === 0 && k2[1] === 'settings' && k3 === 0 && k4 === 0 && k5[0] === 0 && k5[1] === 'play' && await map() === map0,
    { k1, k2, k3, k4, k5, mapSame: await map() === map0 });
  // Found by the M1 round 3 review: teaching the Cross-stick row with the snare's own notes must not leave the snare head dead.
  const teach = async (row, note) => { await page.click(`#map [data-learn="${row}"]`); await send(note); await page.waitForTimeout(3100); };
  await page.evaluate(() => { resetMapping(); go('settings', { section: 'kit' }); });
  await teach('xstick', 38); await teach('xstick', 40);
  const fam1 = await page.evaluate(() => ({ snare: mapping.snare, xstick: mapping.xstick, p38: resolveNote(38).pad, p40: resolveNote(40).pad }));
  await teach('xstick', 37);
  const fam2 = await page.evaluate(() => ({ snare: mapping.snare, xstick: mapping.xstick, p38: resolveNote(38).pad, p40: resolveNote(40).pad }));
  await page.evaluate(() => { stopLearn(); go('home'); padLockUntil = 0; });
  await r.pad('snare'); const famSel = (await r.look()).id;
  check('S14', 'Kit Learn cannot take the last note from a menu pad\'s row, and a note a row lets go of returns to its Roland row: the snare head still selects',
    fam1.snare.length >= 1 && fam1.p38 === 'snare' && fam1.p40 === 'snare' && fam2.snare.length >= 1 && fam2.p38 === 'snare' && fam2.p40 === 'snare' && famSel === 'ready', { fam1, fam2, famSel });
  // Found by the M1 round 4 review: a double trigger of the pad being taught counts once, also across two zones.
  const stamp = (note, t) => page.evaluate(([n, t]) => window.__robot.send(0x99, n, 90, t), [note, t]);
  const stamped = await page.evaluate(() => window.__robot.send.length >= 4);
  await page.evaluate(() => { resetMapping(); go('settings', { section: 'kit' }); });
  await page.click('#map [data-learn="kick"]');
  const tb = await page.evaluate(() => performance.now());
  await stamp(51, tb); await stamp(59, tb + 100); await page.waitForTimeout(3200);
  const dbl1 = await page.evaluate(() => ({ kick: mapping.kick, ride: mapping.ride }));
  await page.click('#map [data-learn="kick"]');
  const tc = await page.evaluate(() => performance.now());
  await stamp(51, tc); await stamp(59, tc + 151); await page.waitForTimeout(3200);
  const dbl2 = await page.evaluate(() => ({ kick: mapping.kick, ride: mapping.ride }));
  check('S15', 'in Kit Learn two zone notes 100 ms apart teach one note, and 151 ms apart teach both', stamped && JSON.stringify(dbl1.kick) === '[51]' && dbl1.ride.includes(59) && JSON.stringify(dbl2.kick) === '[51,59]', { stamped, dbl1, dbl2 });
  await page.evaluate(() => { resetMapping(); go('home'); });
  // Found by the M1 round 5 review: with sound still locked, only a hit the menu accepts may raise the sound hint.
  await page.evaluate(() => { go('home'); padLockUntil = 0; ensureAudio(); Object.defineProperty(actx, 'state', { configurable: true, get: () => 'suspended' }); actx.resume = () => Promise.resolve(); soundTold = false; setBanner(false); });
  const sndHint = () => page.evaluate(() => getComputedStyle(document.getElementById('banner')).display !== 'none' && /sound/.test(document.getElementById('banner').textContent));
  await r.pad('kick'); await r.pad('ride'); await r.pad('snare', 5); await send(99);
  const hintIgnored = await sndHint();
  await r.pad('tom2');
  const hintAccepted = await sndHint();
  await page.evaluate(() => { delete actx.state; delete actx.resume; setBanner(false); go('home'); });
  check('S16', 'with sound locked, ignored hits raise no sound hint and the first accepted menu hit raises it', !hintIgnored && hintAccepted, { hintIgnored, hintAccepted });
  // Found by the M1 round 7 review: a double trigger of the Select stroke that opens Learn on the Select pad's own
  // rows, or of the skip stroke that moves Learn all on to them, is not taught.
  await page.evaluate(() => { stopLearn(); resetMapping(); go('settings', { section: 'kit' }); padLockUntil = 0; });
  await page.waitForTimeout(300);
  const selDbl = {};
  for (const [row, second, gap] of [['xstick', 38, 100], ['snare', 37, 60], ['snare', 38, 149]]) {
    await page.evaluate(row => { screenApi.settings.render(); const b = paneEls().find(x => x.dataset.learn === row); focusEl(b); screenApi.settings.mark(); }, row);
    const t0 = await page.evaluate(() => performance.now());
    await stamp(38, t0); await stamp(second, t0 + gap);
    selDbl[row + second] = await page.evaluate(() => ({ on: learning[0], fresh: learnFresh, snare: mapping.snare.join(), xstick: mapping.xstick.join() }));
    await page.evaluate(() => stopLearn()); await page.waitForTimeout(300);
  }
  await page.evaluate(() => startLearn(['kick', 'snare']));
  const ts = await page.evaluate(() => performance.now());
  await stamp(38, ts); await stamp(38, ts + 100);
  const skipDbl = await page.evaluate(() => ({ on: learning[0], fresh: learnFresh }));
  await stamp(38, ts + 400);
  const skipThen = await page.evaluate(() => ({ on: learning[0], fresh: learnFresh }));
  await page.evaluate(() => { stopLearn(); resetMapping(); go('home'); padLockUntil = 0; });
  const selOk = Object.entries(selDbl).every(([k, v]) => v.on === k.replace(/\d+$/, '') && v.fresh && v.snare === '38,40' && v.xstick === '37');
  check('S15b', 'a double trigger of the Select stroke that opens Learn on the Snare or Cross-stick row, or of a skip on to the Snare row, teaches nothing; a separate stroke is taught', selOk && skipDbl.on === 'snare' && skipDbl.fresh && skipThen.on === 'snare' && !skipThen.fresh, { selDbl, skipDbl, skipThen });
  // Found by the M1 round 3 review: after Import MIDI the editor opens and the focus must still be in view.
  const midiBytes = await page.evaluate(() => Array.from(new Uint8Array(chartToMidi(LESSONS[0]))));
  await page.evaluate(() => { go('settings', { section: 'songs' }); });
  await r.key('Enter');
  await page.setInputFiles('#midiFile', { name: 'one two three.mid', mimeType: 'audio/midi', buffer: Buffer.from(midiBytes) });
  await page.waitForFunction(() => !document.getElementById('editor').hidden, null, { timeout: 5000 });
  await page.waitForTimeout(300);
  const impLook = await r.look(), impEd = await page.evaluate(() => { const e = $('editor').getBoundingClientRect(), b = $('setPane').getBoundingClientRect(); return e.top < b.bottom && e.bottom > b.top; });
  check('1.5d', 'after Import MIDI the editor opens and exactly one focused item (the editor\'s Done button) is fully on screen', !focusProblems(impLook) && /Done/.test(impLook.focusText) && impEd, { focus: impLook.focusText, problem: focusProblems(impLook), editorInView: impEd });
  await page.evaluate(() => { userCharts = []; saveCharts(); ed = null; $('editor').hidden = true; go('home'); });

  // No text field in the Setlist section; a field in the chart editor carries the one focus mark and lets go on Escape.
  await page.evaluate(() => go('settings', { section: 'setlist' }));
  const setInputs = await page.evaluate(() => document.querySelectorAll('#setPane input, #setPane select').length);
  await r.pads(['snare', 'snare']);
  const hint = await page.evaluate(() => getComputedStyle(document.getElementById('banner')).display !== 'none' && /mouse or the keyboard/.test(document.getElementById('banner').textContent));
  await page.evaluate(() => { const c = { id: newId(), title: 'Check song', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm: 90, bars: 4, notes: [], sections: [{ name: 'Intro', bar: 0 }] }; userCharts.push(c); saveCharts(); go('settings', { section: 'songs' }); openEditor(c.id); });
  await page.click('#edTitle');
  const inField = await r.look(), fieldIsFocus = await page.evaluate(() => document.activeElement.id === 'edTitle' && document.activeElement.classList.contains('focus') && document.querySelectorAll('#settings .focus').length === 1);
  await r.key('ArrowDown'); const typed = await page.evaluate(() => document.activeElement.id);
  await r.key('Escape');
  const outField = await r.look(), left = await page.evaluate(() => document.activeElement.tagName === 'BODY');
  await r.key('Escape'); await r.key('Escape'); await r.key('Escape');   // closes the editor, then the section, then Settings
  const walked = (await r.look()).id;
  check('S14', 'Setlist has no text field (the Name row asks for the keyboard); an editor field carries the one focus mark, Escape leaves it and Back works again',
    setInputs === 0 && hint && dialogs === 0 && fieldIsFocus && !focusProblems(inField) && typed === 'edTitle' && left && !focusProblems(outField) && walked === 'home',
    { setInputs, hint, dialogs, fieldIsFocus, inField: focusProblems(inField), typed, left, outField: focusProblems(outField), walked });
  // Things that need a file chooser or a typed answer never open for a pad hit.
  await page.evaluate(() => { document.getElementById('banner').style.display = 'none'; go('settings', { section: 'songs' }); });
  await r.pads(['snare', 'tom2', 'snare', 'snare']);       // Add or import, then Blank chart
  const hint2 = await page.evaluate(() => getComputedStyle(document.getElementById('banner')).display !== 'none');
  check('S15', 'a pad hit on New chart shows a hint and opens no question box', hint2 && dialogs === 0 && (await r.look()).id === 'settings', { hint2, dialogs });
  await page.evaluate(() => { userCharts = userCharts.filter(c => c.title !== 'Check song'); saveCharts(); });

  // The legend has a Back entry while a value is being adjusted, and a click on it ends the adjusting.
  await page.evaluate(() => go('settings', { section: 'play' })); await r.pads(['snare', 'snare']);
  const adjS = await legend(); await page.click('#settings .legend [data-act="back"]'); const adjSOff = await page.evaluate(() => !st.adj && st.lev === 'pane');
  await page.evaluate(() => openReady(LESSONS[0].id, { back: 'home' })); await r.pads(['tom2', 'tom2', 'snare']);
  const adjR = await legend(); await page.click('#ready .legend [data-act="back"]'); const adjROff = await page.evaluate(() => !rdUi.adj && screen === 'ready');
  check('S16', 'while a value is adjusted the legend has a Back entry (5 entries at most) and clicking it ends the adjusting', adjS.some(t => / Back$/.test(t)) && adjS.length <= 5 && adjSOff && adjR.some(t => / Back$/.test(t)) && adjR.length <= 5 && adjROff, { adjS, adjR, adjSOff, adjROff });

  // A stroke during the pause after a song stretches the pause.
  await page.evaluate(() => { go('home'); padLockUntil = performance.now() + 1000; });
  await page.waitForTimeout(500); await r.pad('tom2', 90, 0); await page.waitForTimeout(400); await r.pad('tom2', 90, 0); await page.waitForTimeout(400); await r.pad('tom2', 90, 0);
  const held = await page.evaluate(() => screenApi.home.i);
  await page.waitForTimeout(700); await r.pad('tom2');
  check('S17', 'strokes played on past the end of a song keep the pause going; 0.6 s after the last one the pads work again', held === 0 && await page.evaluate(() => screenApi.home.i) === 1, { held });

  // Found by the M1 round 6 review: pads that are not menu pads do not stretch the pause.
  await page.evaluate(() => { go('home'); padLockUntil = performance.now() + 1000; });
  for (const p of ['kick', 'hihat', 'ride', 'crash2']) { await page.waitForTimeout(200); await r.pad(p, 110, 0); }
  await page.waitForTimeout(300); await r.pad('tom2', 90, 0);
  const lockLeft = await page.evaluate(() => padLockUntil - performance.now());
  check('S17b', 'kick, hi-hat, ride and Crash 2 strokes in the pause after a song do not stretch it; the menu pad works when the pause is over', await page.evaluate(() => screenApi.home.i) === 1 && lockLeft <= 0, { lockLeft });
  await page.evaluate(() => { go('home'); padLockUntil = 0; });

  // Back from Ready after Next lands on the song that Ready was showing.
  const nextTitle = await page.evaluate(() => { go('library', { fresh: true }); lib.level = 'songs'; const songs = libSongs(); openReady(songs[0].id, { back: 'library', list: songs.map(c => c.id) }); openReady(nextChartId(), readyCtx); return cur.title; });
  await r.pad('tom3');
  const libLook = await r.look();
  check('S18', 'Back from Ready after Next lands in the Library on that song', libLook.id === 'library' && libLook.focusText.includes(nextTitle.split(' ').slice(0, 3).join(' ')), { nextTitle, focus: libLook.focusText });
  // Hidden halves of the Library keep no stale focus mark.
  await r.pad('crash1');
  const marks = await page.evaluate(() => document.querySelectorAll('#library .focus').length);
  check('S19', 'with the info panel open the Library holds one focus mark in all, hidden parts included', marks === 1, { marks });

  // Progress with a long log: every row can be reached by pads and the pane does not scroll.
  await page.evaluate(() => {
    for (let i = 0; i < 30; i++) { const c = LESSONS[i % 14]; runLog.push({ d: Date.now() - i * 36e5, id: c.id, title: c.title, range: 'all', bpm: 80, pct: 90, dyn: 80, off: 0, dur: 60, full: true, stars: 4, score: 1000 }); }
    go('settings', { section: 'history' });
  });
  await r.pads(['snare']);
  const pr = await page.evaluate(() => ({ items: paneEls().length, scrolls: document.getElementById('setPane').scrollHeight > document.getElementById('setPane').clientHeight + 1, rows: document.querySelectorAll('#setPane table tr').length, lev: st.lev }));
  await r.pads(['snare', 'tom1']);
  const runsTab = await page.evaluate(() => ({ h: document.querySelector('#setPane h3').textContent, rows: document.querySelectorAll('#setPane table tr').length, scrolls: document.getElementById('setPane').scrollHeight > document.getElementById('setPane').clientHeight + 1 }));
  await r.pads(['snare', 'tom2', 'snare', 'tom1']);
  const page2 = await page.evaluate(() => [...paneEls()].map(x => x.innerText.replace(/\s+/g, ' ')).join(' | '));
  check('S20', 'Progress has focusable rows, pages its tables by pads and never scrolls', pr.items >= 1 && pr.lev === 'pane' && !pr.scrolls && pr.rows <= 7 && runsTab.h === 'Last 20 runs' && runsTab.rows === 7 && !runsTab.scrolls && /2 of 4/.test(page2), { pr, runsTab, page2 });
  check('errors special', 'no page errors', !r.errors.length, r.errors.length ? r.errors.slice(0, 5) : undefined);
  await r.browser.close();
}

(async () => {
  const phases = { m1a, loops, sweep, crawl, pads: padsTest, special, m2, m2b: () => require('./check-m2b')({ fresh, check, W, H }), m3 };
  for (const [name, fn] of Object.entries(phases)) {
    if (!run(name)) continue;
    const n = rows.length;
    try { await fn(); } catch (e) { check('crash ' + name, 'phase ran to the end', false, String(e && e.stack || e).slice(0, 600)); }
    console.log(rows.slice(n).join('\n'));
  }
  console.log(`\n${W} x ${H}: ${rows.length - fails} passed, ${fails} failed${PACK ? '' : ' (no PACK_DIR: pack tests ran without the pack)'}`);
  process.exit(fails ? 1 : 0);
})();
