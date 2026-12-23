// ===================== Screens and navigation: Home, Library, Ready, Play, Results =====================
// Six screens. Every menu screen keeps exactly one focused item, and is driven the same way by pads, keyboard and mouse:
// each input becomes one of five actions (up, down, select, back, info) handed to the screen that is showing.
const SCREENS = ['home', 'library', 'ready', 'play', 'results', 'settings'];
const ACTIONS = ['up', 'down', 'select', 'back', 'info'];
const screenApi = {};
let screen = 'home';
let padLockUntil = 0;           // pad hits are ignored for a moment after a song ends, so a last stroke cannot press a button
let capturePad = null;          // set while Settings is waiting for a pad to assign to a menu action
const starStr = n => n ? '★'.repeat(n) + '☆'.repeat(5 - n) : '';
const fmtDate = d => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const clipWords = (t, n) => { const w = String(t).trim().split(/\s+/); return w.length > n ? w.slice(0, n).join(' ') + '…' : w.join(' '); };
const wrap = (i, d, n) => n ? ((i + d) % n + n) % n : 0;

function go(name, params) {
  // Leaving a song: pads are ignored for a moment, so a last stroke or a ringing cymbal cannot press a button.
  if (screen === 'play' && name !== 'play') { if (game) stopGame(false); padLockUntil = performance.now() + (name === 'results' || name === 'kids' ? 1000 : 500); }
  stopPreview();
  if (capturePad) endCapture();
  if (learning.length) stopLearn();
  const from = screen;
  // A message belongs to the screen it appeared on: it does not follow the player to the next one.
  if (name !== from && banner.style.display === 'block') { clearTimeout(banner._t); banner.style.display = 'none'; bannerRoom(); }
  screen = name;
  for (const s of SCREENS) $(s).hidden = s !== name;
  screenApi[name].enter(params || {}, from);
  drawLegend();
}
// Marks the one focused element of a menu screen.
function markFocus(root, el) {
  for (const x of root.querySelectorAll('.focus')) if (x !== el) x.classList.remove('focus');
  if (el) el.classList.add('focus');
}
function keepVisible(box, el) {
  if (!el) return;
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
  // Whole pixels, rounded away from the item, so a fraction of a pixel never stays cut off.
  if (r.top < b.top) box.scrollTop -= Math.ceil(b.top - r.top);
  else if (r.bottom > b.bottom) box.scrollTop += Math.ceil(r.bottom - b.bottom);
}
function drawLegend() {
  const box = $(screen).querySelector('.legend');
  if (!box) return;
  const words = screenApi[screen].legend();
  box.innerHTML = ACTIONS.filter(a => words[a]).map(a => {
    const p = padInfo(prefs.menuPads[a]) || padInfo(MENU_DEFAULT[a]);
    return `<span data-act="${a}"><i class="sw${p.cym ? ' cym' : ''}" style="background:${p.color}"></i><b>${p.name}</b> ${words[a]}</span>`;
  }).join('');
  // A click on a legend entry does what the pad does, so the mouse can reach every action too.
  for (const x of box.children) x.onclick = () => act(x.dataset.act);
}
// One menu action, from any input device.
function act(action) {
  stopPreview();
  // Two Settings states listen to the whole kit. In them only what the legend shows does anything.
  if (capturePad) { if (action === 'back') endCapture(); return; }
  if (learning.length) { if (action === 'back') stopLearn(); else if (action === 'select') skipLearn(); drawLegend(); return; }
  screenApi[screen].nav(action);
  if (screenApi[screen].after) screenApi[screen].after();
  drawLegend();
}
// Keyboard: arrows, Enter, Escape. Left and right fall back to back and select on screens that do not use them.
function keyAction(name) {
  if (capturePad || learning.length) { if (name === 'back' || name === 'select') act(name); return; }
  if (name === 'left' || name === 'right') {
    if (screen === 'home' || (screen === 'play' && !(game && game.paused))) return;
    if (screenApi[screen].side) { stopPreview(); screenApi[screen].side(name === 'left' ? -1 : 1); drawLegend(); return; }
    name = name === 'left' ? 'back' : 'select';
  }
  if (screen === 'play' && name !== 'back' && !(game && game.paused)) return;
  act(name);
}
// Pads: only the five menu pads do anything, soft touches are ignored, and a double trigger counts once.
const lastMenuHit = {};
// Chrome only lets a page make sound after one click or key press. A pad hit does not count, so say so once.
let soundTold = false;
function soundCheck() {
  ensureAudio();
  if (actx && actx.state !== 'running' && !soundTold) { soundTold = true; showBanner('Click once to turn sound on.'); }
}
// The sound hint comes after the hit has done its work, so it shows on the screen the hit led to.
// Only a hit the menu accepted can raise it: a soft touch, a double trigger or a pad that is not a menu pad shows nothing.
window.addEventListener('drumhit', e => { if (menuHit(e.detail)) soundCheck(); });
function menuHit({ pad, velocity, time }) {
  // During a song no pad navigates. Once the song is paused, the pause menu is a menu like any other.
  if ((screen === 'play' || game) && !(game && game.paused)) return;
  if (!pad || learning.length || velocity < 20) return;
  if (lastMenuHit[pad] != null && Math.abs(time - lastMenuHit[pad]) <= 150) return;
  lastMenuHit[pad] = time;
  const action = ACTIONS.find(a => prefs.menuPads[a] === pad);
  // A pad that is not a menu pad does nothing here at all, unless a screen is listening for any pad.
  if (!action && !capturePad) return false;
  // A menu pad's stroke during the pause after a song stretches the pause, so playing on past the end cannot press a button either.
  if (performance.now() < padLockUntil) { padLockUntil = Math.max(padLockUntil, performance.now() + 600); return; }
  if (capturePad) { capturePad(pad); return true; }
  lastLearnHit = time;
  viaPad = true; try { act(action); } finally { viaPad = false; }
  return true;
}
// Some things only work after a real click or key press: the browser will not open a file chooser or a typed question
// for a pad hit, and a question box could not be answered from the kit. A pad hit gets a hint instead.
let viaPad = false;
const byHand = fn => () => { if (viaPad) showBanner('That one needs the mouse or the keyboard: click it, or press Enter on it.'); else fn(); };
// A tutorial link opens in a new tab. If the browser refuses (it can for a pad hit), say so.
function openLink(url) {
  const w = window.open(url, '_blank');
  if (w) { try { w.opener = null; } catch (e) {} }
  else showBanner('New tab blocked. Click the link.');
}
// A field being typed in (chart editor) carries the one focus mark itself until it is left.
const isField = x => x && x.matches && x.matches('input:not([type=file]), select, textarea');
document.addEventListener('focusin', e => { if (isField(e.target) && screen !== 'play') markFocus($(screen), e.target); });
document.addEventListener('focusout', e => { if (isField(e.target)) { e.target.classList.remove('focus'); if (screen === 'settings') screenApi.settings.mark(true); } });
// A clicked button does not keep the browser's own focus ring: the only focus mark is the menu's.
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) b.blur(); }, true);
// Draws the current menu screen again after its room changed (window resized, message strip shown or hidden).
// "still" tells a screen that nothing was chosen: the Library does not restart its preview for it.
function relayout(full) {
  if (screen === 'play') return;
  const api = screenApi[screen];
  if (!full && api.layout) api.layout(); else if (api.render) api.render(true);
  drawLegend();
}
window.addEventListener('resize', () => { bannerRoom(); relayout(true); });

// ---------- Home ----------
const HOME_ITEMS = ['tContinue', 'tLibrary', 'tSetlist', 'tWarm', 'tSettings'];
// V2: Home puts the player's own church songs first. "Keep learning" opens the own song played most recently (the
// version played last), on the part to work on next: the weakest section of its latest run, if under 90%. With no
// songs of one's own (and for a young player) it is the career path's next chart, as before.
function keepLearning() {
  if (player().kid || !userCharts.length) return null;
  let c = null;
  for (let i = runLog.length - 1; i >= 0 && !c; i--) { const x = chartById(runLog[i].id); if (x && x.user) c = x; }
  if (!c) c = songEntries()[0];
  let sec = null;
  for (let i = runLog.length - 1; i >= 0; i--) {
    const r = runLog[i];
    if (r.id !== c.id || !r.secs || !r.secs.length) continue;
    const w = r.secs.slice().sort((a, b) => a.eff - b.eff)[0];
    if (w && w.eff < 90 && c.sections[w.i] && c.sections[w.i].name === w.name) sec = { i: w.i, name: w.name, eff: w.eff };
    break;
  }
  return { c, sec };
}
const suggested = () => { const k = keepLearning(); return k ? k.c : pathNext(); };
// Opens Ready on item i of the warm-up set, with its section, tempo and number of passes already chosen.
function openWarm(set, i) {
  const it = set[i];
  openReady(it.id, { back: 'home', warm: set, wi: i });
  rd.section = it.section; rd.bpm = it.bpm; rd.loop = it.reps; rd.mode = 'practice'; rd.warm = true; rd.warmBars = it.bars;
  screenApi.ready.render();
}
const setItems = () => setData.items.filter(id => chartById(id));
screenApi.home = {
  i: 0,
  enter() { this.i = 0; this.render(); },
  render() {
    const kl = keepLearning();
    $('tContinue').firstElementChild.textContent = kl ? 'Keep learning' : 'Continue';
    $('contSong').textContent = clipWords(suggested().title, 4);
    const pp = pathProgress();
    if (kl) $('contPath').innerHTML = kl.sec ? `<span>Next: ${esc(clipWords(kl.sec.name, 3))}</span><span>${kl.sec.eff}%</span>` : `<span>${versionsOf(kl.c).length > 1 ? esc(verName(kl.c)) + ' version' : 'My songs'}</span>`;
    else $('contPath').innerHTML = `<span>Tier ${pp.tier}/${PATH_TIERS}</span><span class="pips" title="${pp.done} of ${pp.need} charts at 3 stars">${Array.from({ length: pp.need }, (_, i) => `<u${i < pp.done ? ' class="on"' : ''}></u>`).join('')}</span><span class="stars">★${pp.stars}</span>`;
    $('libCount').textContent = allCharts().length + ' charts';
    const n = setItems().length;
    $('setCount').textContent = n ? n + (n === 1 ? ' song' : ' songs') : 'Empty';
    kitChanged();
    markFocus($('home'), $(HOME_ITEMS[this.i]));
  },
  open(id) {
    this.i = HOME_ITEMS.indexOf(id);
    if (id === 'tContinue') {
      const kl = keepLearning();
      if (!kl) return openReady(suggested().id, { back: 'home' });
      openReady(kl.c.id, { back: 'home' });
      if (kl.sec) { rd.section = kl.sec.i; if (rd.mode === 'perform') rd.mode = 'practice'; screenApi.ready.render(); }
    }
    else if (id === 'tLibrary') go('library', { fresh: true });
    else if (id === 'tSetlist') { const ids = setItems(); if (ids.length) openReady(ids[0], { back: 'home', list: ids, set: true }); else go('settings', { section: 'setlist' }); }
    else if (id === 'tWarm') openWarm(warmupSet(), 0);
    else go('settings');
  },
  nav(a) {
    if (a === 'up' || a === 'down') { this.i = wrap(this.i, a === 'up' ? -1 : 1, HOME_ITEMS.length); this.render(); }
    else if (a === 'select') this.open(HOME_ITEMS[this.i]);
    else if (a === 'back') { this.i = 0; this.render(); }
    else if (a === 'info') this.open('tLibrary');      // a shortcut: one hit from Home to the Library
  },
  legend: () => ({ up: 'Up', down: 'Down', select: 'Select', info: 'Library' }),
};
for (const id of HOME_ITEMS) $(id).onclick = () => screenApi.home.open(id);
// The kit chip on Home. Sound needs one click or key press first: that is a browser rule, not a setting.
function kitChanged() {
  $('kitName').textContent = input ? clipWords(input.name, 3) : 'No kit';
  $('connect').hidden = !!input;
  if (uiReady && screen === 'settings') screenApi.settings.render();
}

// ---------- Library ----------
const lib = { level: 'heads', h: 0, c: 0, s: 0, top: 0, ctop: 0, info: null, k: 0 };
const VIS = 8;                  // song rows on screen at once
const VISC = 6;                 // categories on screen at once
const MAX_LINKS = 5;            // tutorial links shown for one song (the most any built-in chart has)
const SORTS = [['default', 'Default'], ['difficulty', 'Difficulty'], ['name', 'Name']];
const played = id => runLog.some(r => r.id === id);
const ALL_PLAYED = 'All played. Set Show to All.';
function libCats() { return categories(HEADS[lib.h].id); }
function libSongs() {
  const cat = libCats()[lib.c];
  if (!cat) return [];
  let list = cat.charts.slice();
  if (prefs.unplayed) list = list.filter(c => !played(c.id));
  if (prefs.sort === 'difficulty') list = list.map((c, i) => [c, i]).sort((a, b) => difficulty(a[0]) - difficulty(b[0]) || a[1] - b[1]).map(x => x[0]);
  if (prefs.sort === 'name') list.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
  return list;
}
const pips = c => '<span class="pips" title="Difficulty ' + difficulty(c) + ' of 5">' + [1, 2, 3, 4, 5].map(i => `<u${i <= difficulty(c) ? ' class="on"' : ''}></u>`).join('') + '</span>';
// Every tutorial link a chart or its category carries, without repeats.
function linksFor(chart, cat) {
  const out = [], seen = new Set();
  for (const v of [...(chart && chart.video || []), ...(cat && cat.info ? cat.info.videos : [])]) if (!seen.has(v[2])) { seen.add(v[2]); out.push(v); }
  return out.slice(0, MAX_LINKS);
}
screenApi.library = {
  enter(p) {
    lib.info = null;
    if (p.fresh) { lib.level = 'heads'; lib.h = 0; lib.c = 0; lib.s = 0; lib.top = 0; }
    if (p.focusChart) {
      const c = chartById(p.focusChart), pl = c && placeOf(c);
      if (pl) {
        lib.h = HEADS.findIndex(h => h.id === pl.head); lib.c = libCats().findIndex(x => x.id === pl.cat);
        const i = libSongs().indexOf(c);
        lib.level = i >= 0 ? 'songs' : 'cats'; lib.s = Math.max(0, i);
      }
    }
    this.fix(); this.render();
  },
  // Keeps the remembered position valid when charts have been added or removed.
  fix() {
    const cats = libCats();
    lib.c = Math.min(lib.c, Math.max(0, cats.length - 1));
    const songs = libSongs();
    lib.s = Math.min(lib.s, Math.max(0, songs.length - 1));
    if (lib.level === 'songs' && !songs.length) lib.level = cats.length > 1 ? 'cats' : 'heads';
    if (lib.level === 'cats' && cats.length < 2) lib.level = 'heads';
  },
  render(still) {
    $('libTotal').textContent = allCharts().length + ' charts';
    $('libSort').textContent = 'Sort: ' + SORTS.find(s => s[0] === prefs.sort)[1];
    $('libFilter').textContent = 'Show: ' + (prefs.unplayed ? 'Not played' : 'All');
    $('libCols').hidden = !!lib.info; $('libInfoBox').hidden = !lib.info;
    // The hidden half never keeps an old focus mark.
    if (lib.info) { for (const x of $('libCols').querySelectorAll('.focus')) x.classList.remove('focus'); return this.renderInfo(); }
    $('libInfoBox').innerHTML = '';
    const cats = libCats(), songs = libSongs(), rail = $('rail'), rows = $('rows');
    rail.innerHTML = '';
    HEADS.forEach((h, i) => {
      const d = document.createElement('div');
      d.className = 'f head' + (i === lib.h ? (lib.level === 'heads' ? ' focus' : ' open') : '');
      d.textContent = h.name;
      d.onclick = () => { lib.level = 'heads'; if (lib.h !== i) { lib.h = i; lib.c = 0; lib.s = 0; } act('select'); };
      rail.appendChild(d);
      // At most six categories are drawn. With more, the window of six moves with the focus, as the song list does.
      if (i === lib.h) lib.ctop = Math.max(0, Math.min(Math.max(Math.min(lib.ctop, lib.c), lib.c - VISC + 1), cats.length - VISC));
      if (i === lib.h && cats.length > 1) cats.slice(lib.ctop, lib.ctop + VISC).forEach((cat, k) => {
        const j = lib.ctop + k, e = document.createElement('div');
        e.className = 'f cat' + (j === lib.c && lib.level === 'cats' ? ' focus' : j === lib.c && lib.level === 'songs' ? ' open' : '');
        e.textContent = /^pack:.*#\d+$/.test(cat.id) ? cat.name : clipWords(cat.name, 4);
        e.onclick = () => { lib.level = 'cats'; if (lib.c !== j) { lib.c = j; lib.s = 0; } act('select'); };
        rail.appendChild(e);
      });
    });
    // Only the rows on screen are drawn. The window of eight moves with the focus.
    if (lib.level !== 'songs') lib.top = 0;
    else lib.top = Math.max(0, Math.min(Math.max(Math.min(lib.top, lib.s), lib.s - VIS + 1), songs.length - VIS));
    rows.innerHTML = '';
    if (!songs.length) {
      const head = HEADS[lib.h].id, none = !cats.length || !cats[lib.c].charts.length;
      rows.innerHTML = `<div class="empty">${none ? (head === 'pack' ? 'No pack yet. Select to add it.' : head === 'mine' ? 'No songs yet. Select to import.' : 'Nothing here.') : 'All played.'}</div>`;
    }
    songs.slice(lib.top, lib.top + VIS).forEach((c, j) => {
      const i = lib.top + j, b = bestFor(c.id), d = document.createElement('div');
      d.className = 'f song' + (lib.level === 'songs' && i === lib.s ? ' focus' : '');
      const vs = c.user ? versionsOf(c) : [c];
      d.innerHTML = `<span class="ti">${esc(clipWords(vs.length > 1 ? songBase(c) : c.title, 8))}${vs.length > 1 ? `<small class="vers">${vs.map(v => verName(v)[0]).join(' ')}</small>` : ''}</span>${pips(c)}<span class="stars">${b ? starStr(b.stars) : ''}</span><span class="bpm">${Math.round(c.bpm)} BPM</span>`;
      d.onclick = () => { lib.level = 'songs'; lib.s = i; act('select'); };
      rows.appendChild(d);
    });
    if (songs.length > VIS) {
      const bar = document.createElement('div');
      bar.className = 'thumb';
      bar.style.top = lib.top / songs.length * 100 + '%'; bar.style.height = VIS / songs.length * 100 + '%';
      rows.appendChild(bar);
    }
    // With many categories the rail moves with the focus, like the song list does.
    keepVisible(rail, rail.querySelector('.focus') || rail.querySelector('.cat.open') || rail.querySelector('.head.open'));
    if (lib.level === 'songs' && !still) schedulePreview(songs[lib.s]);
  },
  // Tips and tutorial links live here, one input away, instead of on every row.
  renderInfo() {
    const { chart, cat } = lib.info, box = $('libInfoBox');
    const links = linksFor(chart, cat), inSet = chart && setData.items.includes(chart.id);
    const text = chart ? chart.tip || '' : cat.info ? cat.info.blurb : '';
    box.innerHTML = `<h2>${esc(clipWords(chart ? chart.title : cat.name, 10))}</h2>${text ? `<p>${esc(clipWords(text, 32))}</p>` : ''}`;
    const items = [];
    // An own song has three more actions, so it shows one link fewer (the panel stays inside the Library's word
    // limit) and its actions share one line (the panel stays inside the window).
    const mine = HEADS[lib.h].id === 'mine';
    for (const v of mine ? links.slice(0, MAX_LINKS - 1) : links) items.push({ html: `${esc(clipWords(v[0], 12))} <small>${esc(clipWords(v[1], 3))}</small>`, href: v[2] });
    if (chart) items.push({ html: inSet ? 'Remove from setlist' : 'Add to setlist', row: mine, run: () => { if (inSet) setData.items = setData.items.filter(x => x !== chart.id); else addToSet(chart.id); saveSet(); } });
    // My songs: the editor, the recording and MIDI import are one step from the Library.
    if (mine) {
      if (chart) {
        items.push({ html: 'Edit', row: true, run: () => { go('settings', { section: 'songs' }); openEditor(chart.id); } });
        items.push({ html: chart.audioName ? 'Change audio' : 'Attach audio', row: true, run: byHand(() => { audioFor = chart.id; $('audioFile').click(); }) });
      }
      items.push({ html: 'Import MIDI', row: true, run: byHand(() => $('midiFile').click()) });
    }
    items.push({ html: 'Close', run: () => { lib.info = null; } });
    lib.k = Math.min(lib.k, items.length - 1);
    let rowBox = null;
    items.forEach((it, i) => {
      const d = document.createElement(it.href ? 'a' : 'div');
      d.className = 'f line' + (i === lib.k ? ' focus' : '');
      d.innerHTML = it.html;
      if (it.href) { d.href = it.href; d.target = '_blank'; d.rel = 'noopener'; d.style.textDecoration = 'none'; d.style.color = 'inherit'; d.onclick = () => { lib.k = i; markFocus(box, d); }; }
      else d.onclick = () => { lib.k = i; it.run(); this.render(); drawLegend(); };
      if (it.row) { if (!rowBox) { rowBox = document.createElement('div'); rowBox.className = 'lines'; box.appendChild(rowBox); } rowBox.appendChild(d); } else box.appendChild(d);
    });
    keepVisible(box, box.querySelector('.focus'));
  },
  toSettings() { go('settings', { section: 'songs' }); },
  nav(a) {
    const cats = libCats(), songs = libSongs(), d = a === 'up' ? -1 : 1;
    if (lib.info) {
      const els = $('libInfoBox').querySelectorAll('.f');
      if (a === 'up' || a === 'down') lib.k = wrap(lib.k, d, els.length);
      else if (a === 'select') { const el = els[lib.k]; if (el.href) openLink(el.href); else el.click(); return; }
      else { lib.info = null; }
    } else if (lib.level === 'heads') {
      if (a === 'up' || a === 'down') { lib.h = wrap(lib.h, d, HEADS.length); lib.c = 0; lib.s = 0; }
      else if (a === 'select') {
        if (!cats.length || (cats.length === 1 && !cats[0].charts.length)) return this.toSettings();
        if (cats.length > 1) lib.level = 'cats'; else if (songs.length) { lib.level = 'songs'; lib.s = 0; } else showBanner(ALL_PLAYED);
      } else if (a === 'back') return go('home');
    } else if (lib.level === 'cats') {
      if (a === 'up' || a === 'down') { lib.c = wrap(lib.c, d, cats.length); lib.s = 0; }
      else if (a === 'select') { if (songs.length) { lib.level = 'songs'; lib.s = 0; } else showBanner(ALL_PLAYED); }
      else if (a === 'back') lib.level = 'heads';
      else if (a === 'info') { lib.info = { cat: cats[lib.c] }; lib.k = 0; }
    } else {
      if (a === 'up' || a === 'down') lib.s = wrap(lib.s, d, songs.length);
      else if (a === 'select') return openReady(songs[lib.s].id, { back: 'library', list: songs.map(c => c.id) });
      else if (a === 'back') lib.level = cats.length > 1 ? 'cats' : 'heads';
      else if (a === 'info') { lib.info = { chart: songs[lib.s], cat: cats[lib.c] }; lib.k = 0; }
    }
    this.fix(); this.render();
  },
  legend() {
    if (lib.info) return { up: 'Up', down: 'Down', select: 'Select', back: 'Close' };
    return lib.level === 'heads' ? { up: 'Up', down: 'Down', select: 'Open', back: 'Home' }
      : { up: 'Up', down: 'Down', select: lib.level === 'songs' ? 'Play' : 'Open', back: 'Back', info: 'Info' };
  },
};
// The mouse wheel moves through a long list one song at a time.
let lastWheel = 0;
$('rows').addEventListener('wheel', e => {
  if (lib.info || !libSongs().length || performance.now() - lastWheel < 70) return;
  lastWheel = performance.now();
  if (lib.level !== 'songs') { lib.level = 'songs'; screenApi.library.render(); drawLegend(); return; }
  act(e.deltaY > 0 ? 'down' : 'up');
}, { passive: true });
$('libSort').onclick = () => { prefs.sort = SORTS[wrap(SORTS.findIndex(s => s[0] === prefs.sort), 1, SORTS.length)][0]; savePrefs(); lib.s = 0; screenApi.library.fix(); screenApi.library.render(); };
$('libFilter').onclick = () => { prefs.unplayed = !prefs.unplayed; savePrefs(); lib.s = 0; screenApi.library.fix(); screenApi.library.render(); };

// Two-bar preview of the focused song, one second after the focus lands on it.
let pv = null, lastPreview = null;
function schedulePreview(c) {
  stopPreview();
  if (!prefs.preview || !c) return;
  pv = { id: c.id, timer: setTimeout(() => startPreview(c), 1000) };
}
function startPreview(c) {
  ensureAudio();
  if (!pv || pv.id !== c.id || !actx || actx.state !== 'running') return;
  const bus = actx.createGain();
  backBus.gain.value = backGain(); bus.connect(backBus);
  const run = buildRun(c, { from: 0, to: Math.min(2, c.bars), bpm: c.bpm });
  const t0 = actx.currentTime + 0.06;
  sndOut = bus;
  for (const n of run.notes) drumSound(n.pad, n.v, t0 + Math.max(0, n.t) / 1000, n.art);
  sndOut = master;
  pv.bus = bus;
  lastPreview = { id: c.id, at: performance.now(), bars: Math.min(2, c.bars), notes: run.notes.length, ms: Math.round(run.end) };
}
function stopPreview() {
  if (!pv) return;
  clearTimeout(pv.timer);
  if (pv.bus) { const bus = pv.bus; try { bus.gain.setValueAtTime(0, actx.currentTime); } catch (e) {} setTimeout(() => bus.disconnect(), 200); if (lastPreview) lastPreview.stopped = performance.now(); }
  pv = null;
}

// ---------- Ready ----------
// Play is focused on arrival. The four choices are section, tempo, loop and mode.
let readyCtx = { back: 'home', list: null };
const rdUi = { i: 0, adj: false, fine: false };
const RD_ROWS = ['play', 'section', 'tempo', 'loop', 'mode'];
const LOOPS = [1, 2, 4, 8];
const STEPS = [60, 70, 80, 90, 100];
function openReady(id, ctx) { loadChart(id); readyCtx = ctx || { back: 'home' }; go('ready'); }
const baseBpm = () => clampBpm(cur, cur.bpm);
const stepBpm = pct => clampBpm(cur, cur.bpm * pct / 100);
const isPerform = () => rd.mode === 'perform';
const isBuild = () => rd.mode === 'build' && cur && !isFill(cur) && !rd.warm;
// Build-up: the section choice follows the level about to be played, so a lesson's spoken intro (which plays before
// bar 1) is not shown again before a level that starts later in the song.
function buildPrep(c, i) { const st = buildSteps(c), s = st[Math.max(0, Math.min(st.length - 1, i))]; rd.section = s.from > 0 && c.sections.length > 1 ? Math.max(0, sectionAt(c, s.from)) : 'all'; }
// The row of levels on Ready: each level's label, its wins, and whether it is open; the one chosen is marked.
function levelStrip(c) {
  const { st, r } = buildRec(c), at = buildAt(c), top = buildTop(st, r);
  return '<div id="rdLevels">' + st.map((s, i) => {
    const w = r.w[i] || 0, cls = (w >= BUILD_WINS ? ' done' : '') + (i > top ? ' shut' : '') + (i === at ? ' on' : '') + (s.hi - s.lo > 1 || s.whole ? ' join' : '');
    return `<span class="lv${cls}" data-i="${i}" title="Level ${i + 1}: ${esc(s.name)}"><b>${esc(s.label === 'Whole song' ? 'All' : s.label)}</b><i>${i > top ? '🔒' : winDots(w)}</i></span>`;
  }).join('') + '</div>';
}
// The percentage shown beside a tempo. A whole-BPM step reads as its own step (68 BPM of 75 is the 90% step), so the
// five steps always read 60, 70, 80, 90 and 100%; anything between reads as the nearest whole percent.
// The floor and the ceiling read as 40% and 130% in the same way, and so does 85%, the tempo Results offers for
// practising a weak section.
const pctOf = bpm => { const step = [100, 90, 80, 70, 60, 85, 40, 130].find(p => stepBpm(p) === bpm); return step != null ? step : Math.round(bpm / cur.bpm * 100); };
// Moves one of the four choices up or down by one value.
function changeChoice(row, d, fine) {
  if (row === 'version') {
    const vs = versionsOf(cur); if (vs.length < 2) return;
    rememberReady();
    const next = vs[wrap(vs.indexOf(cur), d || 1, vs.length)];
    loadChart(next.id);
    return;
  }
  if (row === 'mode') { const m = ['practice', 'build', 'perform']; rd.mode = m[wrap(Math.max(0, m.indexOf(rd.mode)), d || 1, 3)]; }
  else if (isPerform()) return;
  else if (row === 'section' && isBuild()) { const { st, r } = buildRec(cur), top = buildTop(st, r); r.at = wrap(buildAt(cur), d, top + 1); savePrefs(); }
  else if (row === 'section') {
    const vals = cur.sections.length > 1 ? ['all', ...cur.sections.map((s, i) => i)] : ['all'];
    rd.section = vals[wrap(vals.indexOf(rd.section), d, vals.length)];
  } else if (row === 'loop') { const vals = LOOPS.includes(rd.loop) ? LOOPS : [...LOOPS, rd.loop].sort((a, b) => a - b); rd.loop = vals[Math.max(0, Math.min(vals.length - 1, vals.indexOf(rd.loop) + d))]; }
  else if (row === 'tempo') {
    if (fine) rd.bpm = clampBpm(cur, rd.bpm + d * fineStep(cur));
    else {
      const marks = STEPS.map(stepBpm);
      const next = d > 0 ? marks.find(b => b > rd.bpm) : marks.slice().reverse().find(b => b < rd.bpm);
      if (next != null) rd.bpm = next;
    }
  }
  rememberReady();
}
screenApi.ready = {
  enter() { rdUi.i = 0; rdUi.adj = false; rdUi.fine = false; this.render(); },
  render() {
    const c = cur, b = bestFor(c.id), perf = isPerform();
    // V2: a song of one's own with Easy, Medium and Full versions has a Version row, right under Play.
    const vs = versionsOf(c), vk = RD_ROWS.indexOf('version');
    if (vs.length > 1 && vk < 0) RD_ROWS.splice(1, 0, 'version');
    else if (vs.length < 2 && vk >= 0) { RD_ROWS.splice(vk, 1); if (rdUi.i >= vk && rdUi.i > 0) rdUi.i--; }
    $('rdTitle').textContent = clipWords(c.title, 8);
    $('rdFacts').innerHTML = `<span>${esc(c.ts)}</span><span>${c.bars} ${c.bars === 1 ? 'bar' : 'bars'}</span>${pips(c)}<span class="stars">${b ? starStr(b.stars) : ''}</span>` + (isFill(c) ? `<span id="rdOver">Over ${esc(clipWords(fillGroove().title, 4))}</span>` : '')
      + (readyCtx.set ? (() => { const r = readiness(c.id), v = r ? Math.max(0, Math.min(100, r.pct)) : 0; return `<span class="rmeter" id="rdMeter" data-pct="${r ? r.pct : 0}" title="Readiness ${r ? r.pct : 0}%"><i style="width:${v}%"></i></span>`; })() : '')
      + (rd.warm && readyCtx.warm ? `<span id="rdWarm">Warm-up ${readyCtx.wi + 1} of ${readyCtx.warm.length}</span>` + (rd.warmBars ? `<span id="rdWarmBars">First ${rd.warmBars} ${rd.warmBars === 1 ? 'bar' : 'bars'}</span>` : '') : '');
    const secName = perf || rd.section === 'all' ? 'Whole song' : clipWords(c.sections[rd.section].name, 4);
    const lv = isBuild() ? (() => { const { st, r } = buildRec(c), i = buildAt(c), s = st[i]; return { i, n: st.length, s, w: r.w[i] || 0, hi: r.hi[i] || 0 }; })() : null;
    if (lv) $('rdFacts').innerHTML += levelStrip(c) + `<span id="rdHigh">Level ${lv.i + 1} high score <b>${lv.hi ? lv.hi.toLocaleString() : '–'}</b></span>`;
    const bpm = perf ? baseBpm() : rd.bpm;
    const val = { version: `${esc(verName(c))} <small>${vs.indexOf(c) + 1} of ${vs.length}</small>`, section: esc(secName), tempo: `${bpm} BPM · ${pctOf(bpm)}%`, loop: perf || rd.loop === 1 ? 'Off' : rd.loop + ' times', mode: perf ? 'Perform' : lv ? 'Build-up' : 'Practice' };
    if (lv) { val.section = `${lv.i + 1}/${lv.n} · ${esc(lv.s.label === 'Whole song' ? 'Whole song' : lv.s.label + (lv.s.hi - lv.s.lo > 1 ? ' together' : ' · ' + lv.s.name))} <small class="dots">${winDots(lv.w)}</small>`; val.loop = 'Until beaten'; }
    const label = { version: 'Version', section: lv ? 'Level' : 'Section', tempo: 'Tempo', loop: 'Loop', mode: 'Mode' };
    const box = $('rdOpts'); box.innerHTML = '';
    RD_ROWS.forEach((row, i) => {
      const d = document.createElement('div');
      const adj = rdUi.adj && rdUi.i === i;
      d.className = 'f opt' + (row === 'play' ? ' go' : '') + (rdUi.i === i ? ' focus' : '') + (adj ? ' adj' : '') + (perf && ['section', 'tempo', 'loop'].includes(row) || isBuild() && row === 'loop' ? ' off' : '');
      d.dataset.row = row;
      if (row === 'play') d.textContent = 'Play';
      else {
        d.innerHTML = `<span>${label[row]}</span><b></b>`;
        const b2 = d.lastChild;
        const btn = (cls, title, fn) => { const x = document.createElement('button'); x.className = 'st'; x.title = title; x.textContent = { minus: '−', prev: '◀', next: '▶', plus: '+' }[cls]; x.onclick = e => { e.stopPropagation(); rdUi.i = i; rdUi.adj = false; fn(); this.render(); drawLegend(); }; b2.appendChild(x); };
        if (row === 'tempo') btn('minus', 'One BPM slower', () => changeChoice(row, -1, true));
        btn('prev', 'Previous', () => changeChoice(row, -1));
        b2.appendChild(Object.assign(document.createElement('span'), { innerHTML: val[row], style: 'color:inherit;font-weight:800' }));
        btn('next', 'Next', () => changeChoice(row, 1));
        if (row === 'tempo') btn('plus', 'One BPM faster', () => changeChoice(row, 1, true));
      }
      d.onclick = () => { rdUi.i = i; rdUi.adj = false; act('select'); };
      box.appendChild(d);
    });
  },
  nav(a) {
    const row = RD_ROWS[rdUi.i];
    if (rdUi.adj) {
      if (a === 'up' || a === 'down') changeChoice(row, a === 'up' ? 1 : -1, rdUi.fine);
      else if (a === 'info' && row === 'tempo') rdUi.fine = !rdUi.fine;
      else if (a === 'select' || a === 'back') { rdUi.adj = false; rdUi.fine = false; }
    } else if (a === 'up' || a === 'down') rdUi.i = wrap(rdUi.i, a === 'up' ? -1 : 1, RD_ROWS.length);
    else if (a === 'select') {
      if (row === 'play') {
        rememberReady();
        if (isBuild()) buildPrep(cur, buildAt(cur));
        return go('play');
      }
      if (row === 'mode' || row === 'version') changeChoice(row, 1);
      else if (!isPerform()) { rdUi.adj = true; rdUi.fine = false; }
    } else if (a === 'info') { rememberReady(); return go('play', { listen: true }); }   // Listen first: hear it once, then play it
    else if (a === 'back') {
      // Back to the Library lands on the song that is on this screen now, also after "Next".
      if (readyCtx.back === 'library') { const i = libSongs().findIndex(c => c.id === cur.id || sameSong(c, cur)); if (i < 0) return go('library', { focusChart: cur.id }); lib.s = i; lib.level = 'songs'; }
      return go(readyCtx.back === 'library' ? 'library' : readyCtx.back === 'settings' ? 'settings' : 'home', { keep: true });
    }
    this.render();
  },
  // Left and right arrow keys change the focused choice directly. On tempo they move one BPM.
  side(d) { const row = RD_ROWS[rdUi.i]; if (row !== 'play') { changeChoice(row, d, row === 'tempo'); this.render(); } },
  legend() {
    if (!rdUi.adj) return { up: 'Up', down: 'Down', select: rdUi.i ? 'Change' : 'Play', back: 'Back', info: 'Listen' };
    const t = RD_ROWS[rdUi.i] === 'tempo';
    return { up: t ? 'Faster' : 'Next', down: t ? 'Slower' : 'Previous', select: 'Done', back: 'Back', info: t ? (rdUi.fine ? 'Big steps' : 'Fine steps') : '' };
  },
};

// ---------- Play ----------
// While notes run, the only input that does anything is pause: Escape, Space or the pause button. The pause menu
// (Resume, Restart, Slower, Quit) is driven like every other menu, by pads, keys or mouse. Back on the pause menu
// quits the song, so Back still leads home from everywhere; Space or Resume carries on.
let playCalib = false;
screenApi.play = {
  enter(p) { playCalib = !!p.calib; if (p.calib) startGame({ chart: CALIB, calib: true }); else if (!p.listen && isBuild()) buildGo(cur, buildAt(cur), rd.bpm); else startGame({ listen: !!p.listen }); },
  nav(a) {
    const g = game;
    if (!g) return;
    if (!g.paused) { if (a === 'back') pauseGame(); return; }
    // A loop handle being moved takes the pads: up and down move it a bar, Select goes on, Back steps back.
    if (g.lp && g.lp.edit) { lpNav(g, a === 'up' || a === 'down' ? 'move' : a, a === 'up' ? -1 : 1); return; }
    if (a === 'up' || a === 'down') { g.menu = wrap(g.menu, a === 'up' ? -1 : 1, PAUSE_ACTS.length); showPause(true); }
    else if (a === 'select') pauseAct(g.menu);
    else if (a === 'back') pauseAct(PAUSE_ACTS.indexOf('Quit'));     // Back always leads out, as on every screen
  },
  side(d) { const g = game; if (g && g.paused && g.lp && g.lp.edit) return void lpNav(g, 'move', d); if (g && g.paused) { g.menu = wrap(g.menu, d, PAUSE_ACTS.length); showPause(true); } },
  legend: () => game && game.paused ? game.lp && game.lp.edit ? { up: 'Earlier', down: 'Later', select: game.lp.edit === 'a' ? 'Set start' : 'Start loop', back: 'Back' } : { up: 'Left', down: 'Right', select: 'Select', back: 'Quit' } : {},
};
$('quit').onclick = () => act('back');
// Space pauses and resumes.
window.addEventListener('keydown', e => {
  if (e.key !== ' ' || screen !== 'play' || !game || e.repeat || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  if (game.paused) resumeGame(); else pauseGame();
});

// ---------- Full screen ----------
// The W key, or the Full screen row in Settings chosen with the keyboard or the mouse (a browser only goes full screen
// for a key press or a click, never for a pad hit).
const isFull = () => !!document.fullscreenElement;
let fullAsk = false;             // fullAgain has asked for full screen in the key press or click being handled now
function toggleFull() {
  // The same key press or click has just put full screen back after a reload: that is the switch to On, do not undo it.
  if (fullAsk) { if (screen === 'settings') screenApi.settings.render(); return; }
  const on = !isFull();          // always from what the window is doing, so W after a reload goes straight to full screen
  prefs.full = on; savePrefs();
  if (on === isFull()) { if (screen === 'settings') screenApi.settings.render(); return; }
  const p = on ? document.documentElement.requestFullscreen() : document.exitFullscreen();
  if (p && p.catch) p.catch(() => { prefs.full = isFull(); savePrefs(); showBanner('Full screen needs the W key or a click.'); });
}
// The choice is kept. A browser drops full screen on a reload and only gives it back for a key press or a click, so
// after a reload the first key or click puts it back.
function fullAgain(e) {
  if (!prefs.full || isFull()) return;
  if (e.type === 'keydown' && (e.key === 'Escape' || e.key.toLowerCase() === 'w')) return;
  fullAsk = true;
  if (e.type === 'keydown') setTimeout(() => { fullAsk = false; }, 0);   // a click is cleared when the click itself has been handled
  const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {});
}
window.addEventListener('keydown', fullAgain, true); window.addEventListener('pointerdown', fullAgain, true);
window.addEventListener('click', () => { fullAsk = false; }); window.addEventListener('pointerup', () => setTimeout(() => { fullAsk = false; }, 60)); window.addEventListener('keydown', e => { if (e.isTrusted && fullAsk) setTimeout(() => { fullAsk = false; }, 0); });
document.addEventListener('fullscreenchange', () => {
  if (prefs.full !== isFull()) { prefs.full = isFull(); savePrefs(); }
  if (screen === 'settings') screenApi.settings.render();
  bannerRoom();
  if (screen === 'play') { sizeCanvas(); if (game && game.paused) drawBoard(game.pauseT, game); } else relayout(true);
});
window.addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if (e.key.toLowerCase() !== 'w' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'INPUT') return;
  e.preventDefault(); toggleFull();
});

// ---------- Results ----------
const resUi = { i: 0, more: false };
// Ready on one section of the song just played, looping, at 85% of the song's own tempo.
function practiceSection(sec) {
  loadChart(cur.id);
  rd.section = cur.sections.length > 1 ? sec : 'all'; rd.loop = 4; rd.mode = 'practice'; rd.bpm = stepBpm(85);
  rememberReady();
  go('ready');
}
function nextChartId() {
  let list = readyCtx.list && readyCtx.list.filter(id => chartById(id));
  if (!list || !list.includes(cur.id)) { const pl = placeOf(cur); list = pl ? categories(pl.head).find(c => c.id === pl.cat).charts.map(c => c.id) : [cur.id]; }
  return list[(list.indexOf(cur.id) + 1) % list.length];
}
screenApi.results = {
  enter() { resUi.i = 0; resUi.more = false; this.render(); },
  acts() {
    const r = lastResult;
    if (r.calib) return [['Done', () => go('settings', { keep: true })], ['Again', () => startCalib()]];
    // In a setlist one input goes on: Next comes first and starts the next song straight away with the settings
    // remembered for it. After the last song it reads Finish and goes Home.
    const list = readyCtx.set && readyCtx.list && readyCtx.list.filter(id => chartById(id));
    if (list && list.includes(cur.id)) {
      const i = list.indexOf(cur.id), last = i === list.length - 1;
      const acts = [[last ? 'Finish' : 'Next', () => { if (last) return go('home'); loadChart(list[i + 1]).then(() => go('play')); }], ['Retry', () => go('play')], ['Library', () => go('library', { focusChart: cur.id })]];
      if (r.fix) acts.push(['Practice', () => practiceSection(r.fix.sec)]);
      return acts;
    }
    // In a warm-up Next comes first too, and opens Ready on the next item; after the third it reads Finish.
    const w = readyCtx.warm;
    if (w) {
      const last = readyCtx.wi + 1 >= w.length;
      const acts = [[last ? 'Finish' : 'Next', () => { if (last) go('home'); else openWarm(w, readyCtx.wi + 1); }], ['Retry', () => go('play')], ['Library', () => go('library', { focusChart: cur.id })]];
      if (r.fix) acts.push(['Practice', () => practiceSection(r.fix.sec)]);
      return acts;
    }
    // A build-up level: once cleared, the next level comes first; Retry plays this level again.
    const L = r.level;
    if (L) {
      const playLv = i => { rd.mode = 'build'; const { r: rec } = buildRec(cur); rec.at = i; savePrefs(); buildPrep(cur, i); go('play'); };
      const acts = [];
      if (L.next != null) acts.push(['Next level', () => playLv(L.next)]);
      acts.push(['Retry', () => playLv(L.i)], ['Levels', () => go('ready', { keep: true })], ['Library', () => go('library', { focusChart: cur.id })]);
      return acts;
    }
    const acts = [['Retry', () => go('play')], ['Next', () => openReady(nextChartId(), readyCtx)], ['Library', () => go('library', { focusChart: cur.id })]];
    // A section under 80%: one more action opens Ready on that section, looping, at 85% of the song's tempo.
    if (r.fix) acts.push(['Practice', () => practiceSection(r.fix.sec)]);
    return acts;
  },
  render() {
    const r = lastResult, acts = this.acts();
    $('resTitle').textContent = clipWords(r.title, 6);
    $('resBest').hidden = r.calib || !r.newBest;
    $('resStars').textContent = r.calib ? '' : starStr(r.stars);
    $('resPasses').innerHTML = r.calib ? '' : (r.passes || []).map((n, i) => starRow(n, 'Pass ' + (i + 1))).join('');
    $('resPasses').classList.toggle('many', !r.calib && (r.passes || []).length > 8);
    $('resScore').textContent = r.calib ? '' : r.score.toLocaleString();
    const L = !r.calib && r.level;
    $('resLine').innerHTML = r.calib ? esc(r.msg) : L ? `<span class="lvres${L.cleared ? ' won' : ''}">Level ${L.i + 1}/${L.n} · ${esc(L.label === 'Whole song' ? 'Whole song' : L.label + (L.name === 'Together' ? ' together' : ' · ' + clipWords(L.name, 3)))}</span>`
      + `<span class="lvres">${L.cleared ? (L.last ? 'Song cleared!' : 'Cleared! Level ' + (L.i + 2) + ' is open') : `Beaten ${Math.min(L.w, BUILD_WINS)} of ${BUILD_WINS}`} <b class="dots">${winDots(L.w)}</b></span>`
      + `<span class="lvres">${L.newHigh ? 'New high score ' : 'High score '}<b>${L.hi.toLocaleString()}</b></span>` : '';
    $('resLine').hidden = !r.calib && !L;
    $('resHint').textContent = r.calib ? '' : r.problem || '';
    $('resHint').hidden = r.calib || !r.problem;
    $('resTally').innerHTML = r.calib ? '' : [['Accuracy', r.pct + '%'], ...(r.dynOn ? [['Volume', r.dyn + '%']] : []), ['Streak', r.best]].map(x => `<div><b>${x[1]}</b>${x[0]}</div>`).join('');
    const box = $('resActs'); box.innerHTML = '';
    acts.forEach((x, i) => {
      const d = document.createElement('div');
      d.className = 'f act' + (i === resUi.i ? ' focus' : '');
      d.textContent = x[0];
      d.onclick = () => { resUi.i = i; act('select'); };
      box.appendChild(d);
    });
    // Details take the place of the stars and the score, so nothing on this screen ever needs scrolling.
    const more = $('resMore'), showMore = resUi.more && !r.calib;
    more.hidden = !showMore;
    for (const id of ['resStars', 'resPasses', 'resScore', 'resTally']) $(id).hidden = showMore || !!r.calib;
    if (showMore) $('resBest').hidden = true;
    if (showMore) $('resHint').hidden = true;
    if (showMore) $('resLine').hidden = true;
    if (showMore) {
      const tim = avg => avg === null ? '' : avg < -15 ? `<span class="tag rush">rushing ${-avg} ms</span>` : avg > 15 ? `<span class="tag drag">dragging ${avg} ms</span>` : '<span class="tag">on time</span>';
      // Volume per drum: how many hits were too soft or too loud, and the player's average hit against the song's.
      const vol = s => !r.dynOn || s.vel === null ? '' : (s.soft ? `<span class="tag drag">${s.soft} soft</span> ` : '') + (s.loud ? `<span class="tag rush">${s.loud} loud</span> ` : '') + `<span class="vs">${s.vel} / ${s.want}</span>`;
      // Every section is listed. Up to ten go one under another; more are set in columns, smaller, with the name cut short.
      const secs = r.secs, cols = Math.min(5, Math.ceil(secs.length / 10)), rows = Math.ceil(secs.length / cols), fs = Math.min(1, 10 / rows) * (cols > 2 ? 0.72 : cols > 1 ? 0.85 : 1);
      const secHtml = secs.length < 2 ? '' : cols === 1 ? '<table>' + secs.map(s => `<tr><td>${esc(clipWords(s.name, 4))}</td><td>${s.pct}% hit</td><td>${r.dynOn ? s.dyn + '% volume' : ''}</td></tr>`).join('') + '</table>'
        : `<div class="secgrid" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},auto);font-size:${fs.toFixed(2)}rem">` + secs.map(s => `<div><span>${esc(clipWords(s.name, 2))}</span><b>${s.pct}%</b></div>`).join('') + '</div>';
      more.innerHTML = '<div><table>' + `<tr class="hd"><td></td><td>Hit</td><td>${r.dynOn ? 'Volume, yours / aim' : ''}</td><td>Timing</td></tr>` + r.drums.map(s => { const info = padInfo(s.id); return `<tr><td><span class="swatch${info && info.cym ? ' cym' : ''}" style="background:var(--${s.id === 'hhpedal' ? 'hihat' : s.id})"></span>${nameOf(s.id)}</td><td>${s.hits}/${s.total}</td><td>${vol(s)}</td><td>${tim(s.avg)}</td></tr>`; }).join('') + '</table></div>' +
        '<div>' + secHtml +
        `<p class="note">${r.perfect} perfect, ${r.good} good, ${r.ok} OK, ${r.miss} missed · ${r.bpm} BPM${r.range && r.range !== 'all' ? ' · ' + esc(clipWords(r.range, 4)) : ''}</p>` + r.notes.map(n => `<p class="note">${esc(n)}</p>`).join('') + (r.weakest ? `<p class="note">Weakest section: ${esc(clipWords(r.weakest, 4))}.</p>` : '') + '</div>';
    }
  },
  nav(a) {
    const acts = this.acts();
    if (a === 'up' || a === 'down') resUi.i = wrap(resUi.i, a === 'up' ? -1 : 1, acts.length);
    else if (a === 'select') return acts[resUi.i][1]();
    else if (a === 'back') return go(lastResult.calib ? 'settings' : 'ready', { keep: true });
    else if (a === 'info') resUi.more = !resUi.more;
    this.render();
  },
  side(d) { resUi.i = wrap(resUi.i, d, this.acts().length); this.render(); },
  legend: () => lastResult.calib ? { up: 'Left', down: 'Right', select: 'Select', back: 'Back' } : { up: 'Left', down: 'Right', select: 'Select', back: 'Back', info: 'Details' },
};
