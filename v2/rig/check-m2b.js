// Extra Library checks added after M2 review round 1. Run as phase "m2b" of rig/check-stage1.js.
// They cover what that review found: the very first drawing of the Library after a reload, the message strip,
// the size of every focused row, long titles, an odd pack folder, and the "All played" dead spot.
const fs = require('fs');
const os = require('os');
const path = require('path');

// Runs in the page: where the one focused item is, whether anything clips or covers it, and its smallest text.
const focusState = () => {
  const scr = [...document.querySelectorAll('.screen')].find(x => !x.hidden);
  const marks = [...scr.querySelectorAll('.focus')].filter(x => x.getClientRects().length);
  const el = marks[0];
  if (!el) return { marks: 0 };
  const r = el.getBoundingClientRect();
  let clipped = null;
  for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const cs = getComputedStyle(a);
    if (cs.overflowY === 'visible' && cs.overflowX === 'visible') continue;
    const b = a.getBoundingClientRect();
    if (r.top < b.top - .5 || r.bottom > b.bottom + .5 || r.left < b.left - .5 || r.right > b.right + .5) clipped = a.id || a.className || a.tagName;
  }
  const inWin = r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + .5 && r.right <= innerWidth + .5 && r.width > 0 && r.height > 0;
  // Probed at the middle of each edge and at the centre (the corners are rounded, so a corner point is not on the item).
  const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
  const pts = [[cx, r.top + 1.5], [cx, r.bottom - 1.5], [r.left + 1.5, cy], [r.right - 1.5, cy], [cx, cy]];
  const covered = pts.filter(p => { const t = document.elementFromPoint(p[0], p[1]); return !(t && (t === el || el.contains(t))); }).length;
  let minPx = 999;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.trim() && n.parentElement.getClientRects().length) minPx = Math.min(minPx, parseFloat(getComputedStyle(n.parentElement).fontSize));
  if (el.matches('input, select')) minPx = parseFloat(getComputedStyle(el).fontSize);
  const bn = document.getElementById('banner'), br = bn.getBoundingClientRect(), bannerOn = bn.style.display === 'block';
  return { marks: marks.length, text: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 40), cls: el.className, clipped, inWin, covered, minPx,
    underBanner: bannerOn && r.top < br.bottom - .5, bannerOn, scroll: scrollY || scrollX || document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth };
};
const bad = f => f.marks !== 1 ? `marks ${f.marks}` : f.clipped ? `cut by ${f.clipped}` : !f.inWin ? 'outside the window' : f.covered ? `covered at ${f.covered} points` : f.underBanner ? 'under the message strip' : f.scroll ? 'page scrolls' : null;

// A small drum MIDI file of my own (format 0, channel 10, four bars of kick and snare). Not from any pack.
function midiFile(bpm) {
  const us = Math.round(60e6 / bpm), ev = [];
  ev.push(0, 0xFF, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255, 0, 0xFF, 0x58, 4, 4, 2, 24, 8);
  for (let beat = 0; beat < 16; beat++) {
    const note = beat % 2 ? 38 : 36;
    ev.push(0, 0x99, note, 100);          // note on
    ev.push(0x83, 0x60, 0x89, note, 0);   // 480 ticks later: note off
  }
  ev.push(0, 0xFF, 0x2F, 0);
  const len = ev.length, head = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 1, 0xE0, 0x4D, 0x54, 0x72, 0x6B, (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255];
  return Buffer.from(head.concat(ev));
}

module.exports = async function m2b({ fresh, check, W, H }) {
  const r = await fresh(), { page } = r;
  const foc = () => page.evaluate(focusState);
  const problems = [];
  const see = async label => { const f = await foc(); const b = bad(f); if (b) problems.push(`${label}: ${b} (${f.text})`); return f; };

  // ---- L1: the first drawing of the Library after a reload, with the focus in the eighth slot (the review's failure).
  const eighth = await page.evaluate(() => { const cat = categories('lessons').find(c => c.charts.length >= 8); return { id: cat.charts[7].id, title: cat.charts[7].title }; });
  await page.evaluate(id => { prefs.chart = id; savePrefs(); }, eighth.id);
  await page.reload(); await page.waitForTimeout(300);
  await page.click('#connect'); await page.waitForFunction(() => !!window.__robot.input.onmidimessage, null, { timeout: 3000 });
  const first = await page.evaluate(id => {
    go('library', { focusChart: id });
    const box = document.getElementById('rows').getBoundingClientRect(), leg = document.querySelector('#library .legend').getBoundingClientRect();
    return { rows: [...document.querySelectorAll('#rows .song')].map(x => { const q = x.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom)]; }), listEnds: Math.round(box.bottom), legendTop: Math.round(leg.top),
      slot: [...document.querySelectorAll('#rows .song')].findIndex(x => x.classList.contains('focus')) };
  }, eighth.id);
  const f1 = await see('first Library drawing');
  check('L1', 'the first Library drawing after a reload shows the focused row whole, also in the eighth slot', !bad(f1) && first.slot === 7 && first.rows.every(q => q[1] <= first.listEnds && q[1] <= first.legendTop),
    { slot: first.slot + 1, focusedRow: first.rows[first.slot], listEnds: first.listEnds, legendTop: first.legendTop, problem: bad(f1) });
  // The plain first entry from Home, by pads: all eight rows inside the list.
  await page.reload(); await page.waitForTimeout(300);
  await page.click('#connect'); await page.waitForFunction(() => !!window.__robot.input.onmidimessage, null, { timeout: 3000 });
  await r.pads(['crash1', 'snare', 'snare']);
  const plain = await page.evaluate(() => { const box = document.getElementById('rows').getBoundingClientRect(); return [...document.querySelectorAll('#rows .song')].filter(x => { const q = x.getBoundingClientRect(); return q.bottom > box.bottom + .5 || q.top < box.top - .5; }).length; });
  check('L2', 'on the plain first entry from Home every drawn song row is inside the list', plain === 0 && !bad(await foc()), { rowsCut: plain });

  // ---- L3: every focused row is 28 px or more, every word of it (Library lists, info lines, Ready, Results, Home, Settings rows).
  const sizes = {};
  const size = async label => { const f = await see(label); sizes[label] = +f.minPx.toFixed(1); };
  await page.evaluate(() => { runLog.push({ id: libSongs()[0].id, title: 'x', d: Date.now(), bpm: 90, native: 90, pct: 100, dyn: null, eff: 100, stars: 3, off: 0, whole: true, range: 'Whole song', dur: 10, secs: [] }); go('library', { fresh: true }); });
  await size('library heading');
  for (let i = 0; i < 3; i++) { await r.pad('tom2'); await size('library heading ' + (i + 2)); }
  await r.pads(['tom2', 'snare']); await size('library category');
  await r.pad('snare'); await size('library song with stars');
  const starPx = await page.evaluate(() => { const s = document.querySelector('.song.focus .stars'); return { text: s.textContent, px: parseFloat(getComputedStyle(s).fontSize), bpm: parseFloat(getComputedStyle(document.querySelector('.song.focus .bpm')).fontSize) }; });
  await r.pad('crash1'); await size('info line (link)');
  const lines = await page.evaluate(() => document.querySelectorAll('#libInfoBox .f').length);
  for (let i = 1; i < lines; i++) { await r.pad('tom2'); await size('info line ' + (i + 1)); }
  await r.pads(['tom3', 'snare']); await size('ready play');
  for (const n of ['section', 'tempo', 'loop', 'mode']) { await r.pad('tom2'); await size('ready ' + n); }
  await r.pads(['tom1', 'tom1', 'snare']); await size('ready adjusting tempo'); await r.pad('snare');
  await r.home(); for (let i = 0; i < 5; i++) { await size('home item ' + (i + 1)); await r.pad('tom2'); }
  await page.evaluate(() => go('settings')); await size('settings section');
  for (let i = 0; i < 10; i++) {
    await r.pad('snare');
    const kind = await page.evaluate(() => { const e = document.querySelector('#settings .focus'); return e.classList.contains('row') ? 'row' : e.classList.contains('sec') ? 'sec' : 'button'; });
    if (kind !== 'button') await size(`settings ${i} first ${kind}`);
    await r.pads(['tom3', 'tom2']);
    await size('settings section ' + (i + 2));
  }
  // Results: finish a short song.
  await page.evaluate(() => { openReady(LESSONS.find(c => c.rud).id, { back: 'home' }); padLockUntil = 0; });
  await r.pad('snare'); await page.waitForTimeout(1200);
  await page.evaluate(() => { game.start = performance.now() - game.end - 1300; }); await r.waitScreen('results');
  await page.evaluate(() => { padLockUntil = 0; });
  await size('results button 1'); await r.pad('tom2'); await size('results button 2'); await r.pad('tom2'); await size('results button 3');
  const small = Object.entries(sizes).filter(e => e[1] < 28);
  check('L3', 'every focused row is 28 px or more, every word of it: Library headings, categories, songs (title, stars, tempo), info lines, Ready rows, Results buttons, Home items, Settings sections and rows',
    !small.length && starPx.text.length > 0 && starPx.px >= 28 && starPx.bpm >= 28, { smallest: Math.min(...Object.values(sizes)), statesMeasured: Object.keys(sizes).length, under28: small, stars: starPx });

  // ---- L4: the message strip never covers the focused item, on any menu screen, at one line and at four.
  const strip = async (label, words) => {
    await page.evaluate(n => showBanner(Array.from({ length: n }, (_, i) => 'word' + i).join(' ')), words);
    const f = await see(`${label} with a ${words}-word message`);
    await page.evaluate(() => setBanner(false));
    await see(label + ' after the message');
    return f;
  };
  const stripAt = async label => { await strip(label, 8); await strip(label, 90); };
  await stripAt('results');
  await r.home(); await stripAt('home continue');
  await page.evaluate(() => { screenApi.home.i = 4; screenApi.home.render(); }); await stripAt('home settings');
  await page.evaluate(() => go('library', { fresh: true })); await stripAt('library first heading');
  await r.pads(['snare', 'snare']); await stripAt('library first song');
  await r.pad('tom1'); await stripAt('library last song of a list');
  await r.pad('crash1'); await stripAt('library info');
  await r.pads(['tom3', 'snare']); await stripAt('ready play');
  await r.pad('tom1'); await stripAt('ready mode');
  await page.evaluate(() => go('settings')); await stripAt('settings first section');
  await r.pad('tom1'); await stripAt('settings last section');
  await r.pads(['tom2', 'snare', 'tom1']); await stripAt('settings last item of a section');
  check('L4', 'a message strip (one line or several) never covers or cuts the focused item on Home, Library, Ready, Results and Settings, and the page never scrolls', !problems.length, problems.slice(0, 6));

  // Home with each of its three possible messages stays at 40 words or fewer.
  const homeWords = await page.evaluate(() => {
    go('home');
    const msgs = ['MIDI needs Chrome or Edge.', 'MIDI is blocked in site settings.', 'Click once to turn sound on.'];
    const src = document.querySelector('script:not([src])').textContent;
    const count = () => (document.getElementById('home').innerText + ' ' + (banner.style.display === 'block' ? banner.innerText : '')).split(/\s+/).filter(Boolean).length;
    const out = { plain: count(), missing: msgs.filter(m => !src.includes(m)), most: 0 };
    input = null; kitChanged(); out.noKit = count();
    for (const m of msgs) { showBanner(m); out.most = Math.max(out.most, count()); }
    setBanner(false);
    return out;
  });
  check('L5', 'Home with no kit and any of its messages showing is 40 words or fewer', homeWords.most <= 40 && !homeWords.missing.length, homeWords);
  await page.click('#connect').catch(() => {});

  // ---- L6: a message appearing or going away does not restart or cut the song preview.
  await page.evaluate(() => { prefs.preview = true; go('library', { fresh: true }); });
  await r.pads(['snare', 'snare']);
  await page.waitForTimeout(1300);
  const pv1 = await page.evaluate(() => lastPreview && lastPreview.at);
  await page.evaluate(() => showBanner('A message.')); await page.waitForTimeout(300);
  await page.evaluate(() => setBanner(false)); await page.waitForTimeout(1300);
  const pv2 = await page.evaluate(() => lastPreview && lastPreview.at);
  check('L6', 'a message appearing and leaving does not start the song preview again', !!pv1 && pv1 === pv2, { first: pv1 && Math.round(pv1), after: pv2 && Math.round(pv2) });

  // A message stays on the screen it appeared on.
  await page.evaluate(() => { go('settings'); showBanner('A message of several words for this screen only.'); });
  await r.pad('tom3');
  const gone = await page.evaluate(() => ({ screen, on: banner.style.display === 'block', top: document.getElementById(screen).getBoundingClientRect().top }));
  check('L11', 'a message does not follow the player to the next screen', gone.screen !== 'settings' && !gone.on && gone.top === 0, gone);

  // ---- L7: no built-in title is cut, focused or not (a long title takes a second line).
  const cut = await page.evaluate(() => {
    const out = [];
    for (let hi = 0; hi < HEADS.length; hi++) for (let ci = 0; ci < categories(HEADS[hi].id).length; ci++) {
      const cat = categories(HEADS[hi].id)[ci];
      lib.h = hi; lib.c = ci; lib.level = 'songs';
      for (let s = 0; s < cat.charts.length; s++) {
        lib.s = s; screenApi.library.render(true);
        for (const t of document.querySelectorAll('#rows .song .ti')) {
          // An unclamped copy in the same cell shows how many lines the title really needs: two is the most that is shown.
          const copy = t.cloneNode(true); copy.style.display = 'block'; copy.style.overflow = 'visible'; copy.style.webkitLineClamp = 'unset'; copy.style.position = 'absolute'; copy.style.width = t.clientWidth + 'px'; copy.style.visibility = 'hidden';
          t.parentElement.appendChild(copy);
          const lines = Math.round(copy.offsetHeight / parseFloat(getComputedStyle(t).lineHeight)), wide = copy.scrollWidth > t.clientWidth + 1;
          copy.remove();
          const row = t.closest('.song').getBoundingClientRect(), q = t.getBoundingClientRect();
          if (lines > 2 || wide || q.top < row.top - .5 || q.bottom > row.bottom + .5) out.push((t.closest('.focus') ? 'focused: ' : 'plain: ') + t.textContent + ' (' + lines + ' lines)');
        }
      }
    }
    return [...new Set(out)];
  });
  check('L7', 'no song title is cut in the Library, focused or not', !cut.length, cut.slice(0, 6));

  // ---- L8: Ready rows hold their widest values at the focused size without spilling.
  const spill = await page.evaluate(() => {
    const out = [];
    for (const c of allCharts()) {
      loadChart(c.id); go('ready');
      for (let i = 1; i <= 4; i++) {
        const vals = i === 1 ? ['all', ...cur.sections.map((s, k) => k)] : [null];
        for (const v of vals) {
          if (v !== null) rd.section = v;
          for (const adj of [false, true]) {
            rdUi.i = i; rdUi.adj = adj; screenApi.ready.render();
            const el = document.querySelector('#rdOpts .focus'), box = document.getElementById('rdOpts').getBoundingClientRect(), b = el.querySelector('b').getBoundingClientRect(), q = el.getBoundingClientRect();
            if (el.scrollWidth > el.clientWidth + 1 || b.right > q.right || q.right > innerWidth - 8 || b.left < el.querySelector('span').getBoundingClientRect().right) out.push(c.title + ' / ' + el.innerText.replace(/\s+/g, ' '));
          }
        }
      }
      rd.section = 'all'; rdUi.adj = false;
    }
    go('home');
    return [...new Set(out)];
  });
  check('L8', 'every Ready row fits its widest value at the focused size, for every chart and section', !spill.length, spill.slice(0, 5));

  // ---- L9: with "Not played" on and nothing left, Select says why instead of doing nothing.
  const allPlayed = await page.evaluate(() => {
    for (const c of categories('rudiments')[1].charts) runLog.push({ id: c.id, title: c.title, d: Date.now(), bpm: 90, native: 90, pct: 100, dyn: null, eff: 100, stars: 3, off: 0, whole: true, range: 'Whole song', dur: 10, secs: [] });
    prefs.unplayed = true; go('library', { fresh: true }); lib.h = 3; lib.c = 1; lib.level = 'cats'; screenApi.library.render();
    setBanner(false);
    return document.querySelector('#rows .empty') && document.querySelector('#rows .empty').textContent;
  });
  await r.pad('snare');
  const said = await page.evaluate(() => ({ on: banner.style.display === 'block', text: banner.textContent, level: lib.level }));
  await page.evaluate(() => { prefs.unplayed = false; savePrefs(); setBanner(false); });
  check('L9', 'Select on a category with everything played says so', allPlayed === 'All played.' && said.on && /played/.test(said.text) && said.level === 'cats' && !bad(await foc()), { list: allPlayed, said });
  // ---- L12: the fullest screens anyone can make: long titles, a hand-made chart with a long tip and nine links,
  // every menu pad on a two-word pad, "Not played" on, no kit, and a message showing.
  const full = await page.evaluate(() => {
    const count = () => { const scr = [...document.querySelectorAll('.screen')].find(x => !x.hidden); return (scr.innerText + ' ' + (banner.style.display === 'block' ? banner.innerText : '')).split(/\s+/).filter(Boolean).length; };
    const long = (n, w) => Array.from({ length: n }, (_, i) => (w || 'word') + i).join(' ');
    const ids = [];
    for (let k = 0; k < 9; k++) { const id = newId(); ids.push(id); addUserChart({ id, title: long(14, 'title' + k), pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm: 80, bars: 2, notes: [{ p: 0, pad: 'snare', v: 90 }], sections: [{ name: 'Intro', bar: 0 }],
      tip: long(80, 'tip'), video: Array.from({ length: 9 }, (_, i) => [long(15, 'link'), long(5, 'chan'), 'https://example.com/' + k + '/' + i]) }); }
    prefs.menuPads = { up: 'tom1', down: 'tom2', select: 'crash2', back: 'tom3', info: 'crash1' }; prefs.unplayed = true; prefs.chart = ids[0]; savePrefs();
    addToSet(ids[0]); addToSet(ids[1]);
    const out = {};
    input = null; go('home'); kitChanged(); drawLegend();
    out.home = count(); out.homeWithMessage = 0;
    for (const m of ['MIDI needs Chrome or Edge.', 'MIDI is blocked in site settings.', 'Click once to turn sound on.']) { showBanner(m); out.homeWithMessage = Math.max(out.homeWithMessage, count()); }
    setBanner(false);
    go('library', { fresh: true }); lib.h = 2; lib.level = 'songs'; lib.s = 0; screenApi.library.render(true); drawLegend();
    out.list = count(); showBanner('Click once to turn sound on.'); out.listWithMessage = count(); setBanner(false);
    lib.info = { chart: libSongs()[0], cat: libCats()[0] }; lib.k = 0; screenApi.library.render(true); drawLegend();
    out.info = count(); out.links = document.querySelectorAll('#libInfoBox a').length;
    showBanner('New tab blocked. Click the link.'); out.infoWithMessage = count(); setBanner(false);
    const box = document.getElementById('libInfoBox').getBoundingClientRect();
    out.linesOutside = [...document.querySelectorAll('#libInfoBox .f')].filter(x => { const q = x.getBoundingClientRect(); return q.bottom > box.bottom + .5 || q.right > innerWidth; }).length;
    lib.info = null; prefs.unplayed = false; prefs.menuPads = Object.assign({}, MENU_DEFAULT); savePrefs();
    return out;
  });
  check('L12', 'at their fullest (long titles, a hand-made chart with nine links (four are shown for an own song), two-word pads everywhere, a message showing) Home is 40 words or fewer and the Library 150 or fewer',
    full.homeWithMessage <= 40 && full.listWithMessage <= 150 && full.infoWithMessage <= 150 && full.links === 4 && full.linesOutside === 0, full);

  // ---- L13: a song title is 22 px or more wherever Settings shows one.
  const titles = await page.evaluate(() => {
    const c = userCharts[0], key = c.title.split(' ').slice(0, 3).join(' ');
    runLog.push({ id: c.id, title: c.title, d: Date.now(), bpm: 80, native: 80, pct: 100, dyn: null, eff: 100, stars: 3, off: 0, whole: true, range: 'all', dur: 10, secs: [] });
    const out = {};
    const scan = label => {
      let min = 999, n = 0;
      const w = document.createTreeWalker(document.getElementById('settings'), NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) if (t.textContent.includes(key) && t.parentElement.getClientRects().length) { n++; min = Math.min(min, parseFloat(getComputedStyle(t.parentElement).fontSize)); }
      out[label] = n ? min : 'title not shown';
    };
    go('settings', { section: 'songs' }); scan('My songs');
    go('settings', { section: 'setlist' }); scan('Setlist');
    st.prog.tab = 'charts'; st.prog.page = 0; go('settings', { section: 'history' }); scan('Progress, charts');
    st.prog.tab = 'runs'; screenApi.settings.render(); scan('Progress, last runs');
    go('settings', { section: 'songs' }); openEditor(c.id);
    out['Editor title field'] = parseFloat(getComputedStyle(document.getElementById('edTitle')).fontSize);
    return out;
  });
  check('L13', 'song titles in Settings (My songs, Setlist, both Progress tables, the editor) are 22 px or more', Object.values(titles).every(v => v >= 22), titles);

  // ---- L14: whatever carries the focus in Settings is 28 px or more: every section, every item, and the editor fields.
  const setBad = [];
  let setSeen = 0;
  for (let i = 0; i < 10; i++) {
    const n = await page.evaluate(i => { st.s = i; st.lev = 'pane'; st.k = 0; st.adj = false; document.getElementById('setPane').scrollTop = 0; screenApi.settings.render(); return paneEls().length; }, i);
    for (let k = 0; k < n; k++) {
      await page.evaluate(k => { st.k = k; screenApi.settings.mark(); }, k);
      const f = await foc(); setSeen++;
      const b = bad(f);
      if (b || f.minPx < 28) setBad.push(`section ${i + 1} item ${k + 1} (${f.text}): ${b || f.minPx + ' px'}`);
    }
  }
  // My songs' two menus (a song's More, and Add or import) are rows of their own.
  for (const sub of ['song', 'add']) {
    const n = await page.evaluate(sub => { go('settings', { section: 'songs' }); st.lev = 'pane'; st.k = 0; if (sub === 'song') st.song = userCharts[0].id; else st.add = true; screenApi.settings.render(); return paneEls().length; }, sub);
    for (let k = 0; k < n; k++) {
      await page.evaluate(k => { st.k = k; screenApi.settings.mark(); }, k);
      const f = await foc(); setSeen++;
      const b = bad(f);
      if (b || f.minPx < 28) setBad.push(`My songs ${sub} menu item ${k + 1} (${f.text}): ${b || f.minPx + ' px'}`);
    }
    await page.evaluate(() => { st.song = null; st.add = false; });
  }
  await page.evaluate(() => { go('settings', { section: 'songs' }); openEditor(userCharts[0].id); });
  for (const id of ['edTitle', 'edBpm', 'edOff', 'edSecs', 'edSub']) {
    const has = await page.evaluate(id => { const e = document.getElementById(id); if (!e || e.disabled) return false; e.focus(); return true; }, id);
    if (!has) continue;
    const f = await foc(); setSeen++;
    if (f.marks !== 1 || f.minPx < 28 || !f.inWin) setBad.push(`${id}: marks ${f.marks}, ${f.minPx} px, in window ${f.inWin}`);
    await page.evaluate(() => document.activeElement.blur());
  }
  check('L14', 'every item in every Settings section, and every editor field, is 28 px or more while it has the focus, and is whole and in view', !setBad.length && setSeen > 60, { itemsTried: setSeen, problems: setBad.slice(0, 6) });
  check('errors m2b', 'no page errors', !r.errors.length, r.errors.length ? r.errors.slice(0, 5) : undefined);
  await r.browser.close();

  // ---- L10: an odd pack of my own making: one folder of 35 files and 20 folders of one file.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dh-oddpack-'));
  try {
    fs.mkdirSync(path.join(dir, 'Big Folder With Five Words'));
    for (let i = 1; i <= 35; i++) fs.writeFileSync(path.join(dir, 'Big Folder With Five Words', `Groove number ${String(i).padStart(2, '0')} with a very long descriptive name here.mid`), midiFile(70 + i));
    for (let i = 1; i <= 20; i++) { const d = path.join(dir, `Small folder number ${String(i).padStart(2, '0')}`); fs.mkdirSync(d); fs.writeFileSync(path.join(d, `Fill ${i}.mid`), midiFile(90)); }
    const r2 = await fresh(), p2 = r2.page;
    await p2.setInputFiles('#packDir', dir);
    await p2.waitForFunction(() => packCharts.length > 0, null, { timeout: 20000 });
    const tree = await p2.evaluate(() => {
      const cats = categories('pack'), ids = cats.flatMap(c => c.charts.map(x => x.id));
      return { charts: packCharts.length, cats: cats.length, most: Math.max(...cats.map(c => c.charts.length)), big: cats.filter(c => /^Big Folder/.test(c.name)).map(c => c.name + ':' + c.charts.length), names: new Set(cats.map(c => c.name)).size, once: new Set(ids).size === ids.length && ids.length === packCharts.length,
        placed: packCharts.every(c => { const pl = placeOf(c); return pl && pl.head === 'pack'; }), total: document.getElementById('libCount').textContent };
    });
    // Walk every category by pads: the focused category must stay whole and in view although there are 23 of them.
    await r2.pads(['crash1', 'tom2', 'snare']);
    const railBad = [];
    let walked = 0, songsSeen = 0, mostWords = 0, mostCats = 0;
    for (let i = 0; i < tree.cats; i++) {
      const f = await p2.evaluate(focusState); const b = bad(f); if (b) railBad.push(`${f.text}: ${b}`);
      if (f.minPx < 28) railBad.push(`${f.text}: ${f.minPx} px`);
      walked++;
      songsSeen += await p2.evaluate(() => libSongs().length);
      // Into the songs with a message showing: the fullest list this pack can make.
      const w = await p2.evaluate(() => { lib.level = 'songs'; lib.s = 0; screenApi.library.render(true); drawLegend(); showBanner('Click once to turn sound on.');
        const n = (document.getElementById('library').innerText + ' ' + banner.innerText).split(/\s+/).filter(Boolean).length, drawn = document.querySelectorAll('#rail .cat').length, texts = [...document.querySelectorAll('#rail .cat')].map(x => x.textContent);
        setBanner(false); lib.level = 'cats'; screenApi.library.render(true); drawLegend(); return { n, drawn, same: new Set(texts).size !== texts.length }; });
      mostWords = Math.max(mostWords, w.n); mostCats = Math.max(mostCats, w.drawn); if (w.same) railBad.push(`${f.text}: two categories read the same`);
      await r2.pad('tom2');
    }
    check('L10', 'a pack folder of 35 files is split into parts of 16 or fewer with different names, every chart is in exactly one category, and with 23 categories the focused one is always whole and in view, six are drawn at a time and the Library stays at 150 words or fewer',
      tree.charts === 55 && tree.most <= 16 && tree.once && tree.placed && tree.names === tree.cats && walked === tree.cats && songsSeen === 55 && !railBad.length && mostWords <= 150 && mostCats <= 6 && !r2.errors.length,
      { ...tree, songsSeen, mostWordsWithMessage: mostWords, mostCategoriesDrawn: mostCats, railProblems: railBad.slice(0, 4), errors: r2.errors.slice(0, 3) });
    await r2.browser.close();
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
