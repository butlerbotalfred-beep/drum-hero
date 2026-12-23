// ===================== Core: pads, mapping, MIDI in, keyboard =====================
const $ = id => document.getElementById(id);
var uiReady = false;          // set once every module has loaded; guards calls into the screens from early code
// Browser storage can be blocked (a privacy setting, or a full disk). The game then plays from memory: nothing is
// kept after the page closes, and one message at the start says so (see "Start" at the end of the file).
// Players: each player has their own songs (My songs), progress, high scores, setlist and settings. The kit mapping and the
// worship pack are the kit's, so every player shares them. The first player ("main") keeps the keys the game has always
// used, so the progress made before players existed is that player's, untouched; any other player's keys carry its id.
const PROFILE_KEY = 'drumhero.profiles.v1';
const PER_PLAYER = ['drumhero.charts.v1', 'drumhero.play.v2', 'drumhero.play.v1', 'drumhero.log.v1', 'drumhero.set.v1', 'drumhero.lessons.v1'];
const profiles = (() => {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PROFILE_KEY)); } catch (e) {}
  if (!p || !Array.isArray(p.list) || !p.list.length) p = { cur: 'main', list: [{ id: 'main', name: 'Michael', col: 'snare' }, { id: 'joshua', name: 'Joshua', col: 'tom1', kid: true }] };
  if (!p.list.some(x => x.id === p.cur)) p.cur = p.list[0].id;
  return p;
})();
// A player with no settings yet starts with the first player's kit settings (latency, sound, menu pads); progress starts empty.
const KIT_PREFS = ['latency', 'midiOut', 'backing', 'backVol', 'audVol', 'padSounds', 'padForward', 'menuPads', 'flat', 'fxLow', 'full'];
function seedPlayer(id, from) {
  const k = playerKey('drumhero.play.v2', id);
  try {
    if (localStorage.getItem(k) != null) return;
    const src = from || JSON.parse(localStorage.getItem('drumhero.play.v2')) || {}, seed = {};
    for (const f of KIT_PREFS) if (src[f] !== undefined) seed[f] = src[f];
    localStorage.setItem(k, JSON.stringify(seed));
  } catch (e) {}
}
const player = () => profiles.list.find(x => x.id === profiles.cur) || profiles.list[0];
const playerKey = (k, id = profiles.cur) => id === 'main' || !PER_PLAYER.includes(k) ? k : 'drumhero.u.' + id + '.' + k.slice(9);
const saveProfiles = () => { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles)); } catch (e) {} };
for (const p of profiles.list) if (p.id !== 'main') seedPlayer(p.id);
// V2: every player's songs (My songs) and the worship pack are kept in IndexedDB, which has room for hundreds of songs,
// instead of localStorage, which filled up at about 170 charts and then dropped new songs without a word. The boot
// script in shell.html reads them into window.__dhBig before this code runs, so reading stays instant. A save that
// fails (disk full) is never silent: a message says so, and store.failed counts it so the lesson loader can tell.
const BIG = k => /^drumhero\.(u\.[^.]+\.)?charts\.v1$|^drumhero\.pack\.v1$/.test(k);
const bigCache = window.__dhBig || {};
let bigPending = [];
function saveFailed(what, e) {
  store.failed++;
  if (!store.ok) return;          // storage is blocked: the one message at the start already says nothing is saved
  console.warn('Save failed:', what, e);
  const msg = 'Could not save ' + what + ': the browser has no room left. Free some disk space, then try again.';
  try { if (typeof showBanner === 'function') showBanner(msg); else setTimeout(() => showBanner(msg), 500); } catch (x) {}
}
function bigSave(k, v) {
  bigCache[k] = v;
  let blob;
  try { blob = new Blob([JSON.stringify(v)], { type: 'application/json' }); } catch (e) { return saveFailed('your songs', e); }
  const p = idbPut('data:' + k, blob).then(() => { try { localStorage.removeItem(k); } catch (e) {} }, e => saveFailed('your songs', e));
  bigPending.push(p); p.finally(() => { bigPending = bigPending.filter(x => x !== p); });
  return p;
}
// Resolves once every song save so far has reached the disk (the lesson loader and the test rig wait on it).
window.dhFlush = () => Promise.all(bigPending.slice());
const store = {
  ok: (() => { try { localStorage.setItem('drumhero.probe', '1'); localStorage.removeItem('drumhero.probe'); return true; } catch (e) { return false; } })(),
  failed: 0,
  get(k, d, id) {
    const pk = playerKey(k, id);
    if (BIG(pk)) { const v = bigCache[pk]; return v == null ? d : v; }
    try { const v = JSON.parse(localStorage.getItem(pk)); return v == null ? d : v; } catch (e) { return d; }
  },
  set(k, v, id) {
    const pk = playerKey(k, id);
    if (BIG(pk)) return bigSave(pk, v);
    try { localStorage.setItem(pk, JSON.stringify(v)); } catch (e) { saveFailed('your progress', e); }
  },
  remove(k, id) {
    const pk = playerKey(k, id);
    try { localStorage.removeItem(pk); } catch (e) {}
    if (BIG(pk)) { delete bigCache[pk]; idbDel('data:' + pk).catch(() => {}); }
  },
  // Every saved key and value, for a backup: localStorage text plus the songs kept in IndexedDB (as text too).
  dump() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('drumhero.')) out[k] = localStorage.getItem(k); }
    for (const k in bigCache) out[k] = JSON.stringify(bigCache[k]);
    return out;
  },
};
// Ask Chrome to keep this game's storage even when the disk runs short (it may say no; nothing changes then).
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}

// "cym" pads are drawn as cymbals, the rest as drum heads.
const PADS = [
  { id: 'crash1', name: 'Crash 1', color: 'var(--crash1)', cym: true,  x: 150, y: 90,  r: 72, key: 'r' },
  { id: 'crash2', name: 'Crash 2', color: 'var(--crash2)', cym: true,  x: 590, y: 80,  r: 72, key: 'u' },
  { id: 'ride',   name: 'Ride',    color: 'var(--ride)',   cym: true,  x: 690, y: 210, r: 82, key: 'o' },
  { id: 'hihat',  name: 'Hi-hat',  color: 'var(--hihat)',  cym: true,  x: 90,  y: 250, r: 62, key: 'j' },
  { id: 'tom1',   name: 'Tom 1',   color: 'var(--tom1)',   cym: false, x: 300, y: 170, r: 52, key: 'g' },
  { id: 'tom2',   name: 'Tom 2',   color: 'var(--tom2)',   cym: false, x: 440, y: 170, r: 56, key: 'k' },
  { id: 'snare',  name: 'Snare',   color: 'var(--snare)',  cym: false, x: 230, y: 320, r: 60, key: 'f' },
  { id: 'tom3',   name: 'Tom 3',   color: 'var(--tom3)',   cym: false, x: 545, y: 340, r: 70, key: 'l' },
  { id: 'kick',   name: 'Kick',    color: 'var(--kick)',   cym: false, x: 390, y: 400, r: 90, key: 'b' },
];
const PEDAL = { id: 'hhpedal', name: 'Hi-hat pedal', key: 'h' };
// Articulations: a second sound on a pad that charts can ask for by name.
const ARTS = [
  { id: 'xstick', name: 'Cross-stick',  parent: 'snare', art: 'xstick', key: 'd' },
  { id: 'hhopen', name: 'Open hi-hat',  parent: 'hihat', art: 'open',   key: 'i' },
  { id: 'bell',   name: 'Ride bell',    parent: 'ride',  art: 'bell',   key: 'p' },
];
const MAP_ROWS = [...PADS, PEDAL, ...ARTS];
const padInfo = id => PADS.find(p => p.id === id);
const nameOf = id => (MAP_ROWS.find(p => p.id === id) || {}).name || id;
const cssColor = id => getComputedStyle(document.documentElement).getPropertyValue('--' + id).trim();

// Roland TD-17 and TD-25 factory note numbers. Learn overrides them.
const DEFAULT_MAP = {
  kick: [36], snare: [38, 40], xstick: [37], tom1: [48, 50], tom2: [45, 47], tom3: [43, 58],
  hihat: [42, 22], hhopen: [46, 26], hhpedal: [44], crash1: [49, 55], crash2: [57, 52], ride: [51, 59], bell: [53],
};
const STORE_KEY = 'drumhero.mapping.v1';
function loadMapping() {
  const m = store.get(STORE_KEY, null);
  if (!m || !m.kick) return structuredClone(DEFAULT_MAP);
  // Mappings saved before articulations existed: split them out of their parent pads.
  for (const a of ARTS) if (!m[a.id]) {
    m[a.id] = DEFAULT_MAP[a.id].slice();
    for (const k in m) if (k !== a.id) m[k] = m[k].filter(n => !m[a.id].includes(n));
  }
  return m;
}
let mapping = loadMapping();
const saveMapping = () => store.set(STORE_KEY, mapping);
let learning = [];
let midiAccess = null, input = null;
let hihatOpen = 127;        // CC4: 0 open to 127 closed

function idForNote(note) { for (const id in mapping) if (mapping[id].includes(note)) return id; return null; }
// A MIDI note becomes a pad plus an optional articulation.
function resolveNote(note) {
  const id = idForNote(note);
  if (!id) return { pad: null, art: null };
  const a = ARTS.find(x => x.id === id);
  if (a) return { pad: a.parent, art: a.art };
  if (id === 'hihat' && hihatOpen < 64) return { pad: id, art: 'open' };
  return { pad: id, art: null };
}

// ---------- Kit drawing ----------
const svgNS = 'http://www.w3.org/2000/svg';
const kit = $('kit');
const padEls = {};
function el(tag, attrs, parent) {
  const e = document.createElementNS(svgNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
for (const p of PADS) {
  const g = el('g', { class: 'pad', style: `color:${p.color};cursor:pointer` }, kit);
  if (p.cym) {
    el('ellipse', { class: 'face', cx: p.x, cy: p.y, rx: p.r, ry: p.r * 0.62, fill: 'currentColor', stroke: 'currentColor' }, g);
    el('ellipse', { cx: p.x, cy: p.y, rx: p.r * 0.18, ry: p.r * 0.11, fill: 'currentColor' }, g);
  } else {
    el('circle', { class: 'face', cx: p.x, cy: p.y, r: p.r, fill: 'currentColor', stroke: 'currentColor' }, g);
    el('circle', { cx: p.x, cy: p.y, r: p.r - 9, fill: 'none', stroke: 'currentColor', 'stroke-opacity': .5, 'stroke-width': 2 }, g);
  }
  const t = el('text', { x: p.x, y: p.cym ? p.y + p.r * 0.36 : p.y + 5 }, g);
  t.textContent = p.name;
  g.addEventListener('click', () => startLearn([p.id]));   // mouse: click a pad in the picture to teach it
  padEls[p.id] = g;
}

// ---------- Mapping table ----------
const mapTable = $('map');
function renderMap() {
  mapTable.innerHTML = '';
  for (const p of MAP_ROWS) {
    const tr = document.createElement('tr');
    const base = p.parent ? padInfo(p.parent) : p;
    const sw = base.color ? `<span class="swatch${base.cym ? ' cym' : ''}" style="background:${base.color}"></span>` : '<span class="swatch" style="background:#555"></span>';
    const isLearning = learning[0] === p.id;
    tr.innerHTML = `<td>${sw}${p.name}</td><td class="notes">${(mapping[p.id] || []).join(', ') || '-'}</td>
      <td style="text-align:right"><span class="f" data-learn="${p.id}">${isLearning ? 'Hit it now…' : 'Learn'}</span></td>`;
    tr.querySelector('.f').onclick = () => startLearn([p.id]);
    mapTable.appendChild(tr);
  }
  for (const id in padEls) padEls[id].classList.toggle('learning', learning[0] === id);
  if (uiReady) mapRendered();
}
// The first hit sets the row's note (a note the row already has leaves the row alone); more hits within 3 s add zones (rim, edge).
// A row that gets no hit for 10 s is skipped and keeps its notes, so learning can never hold the menus for good.
let learnTimer = null, learnFresh = true, learnIdle = null, lastLearnHit = null;
const LEARN_WAIT = 10000;
const learnSay = () => log(learning.length ? `Learning ${nameOf(learning[0])}: strike it now` : 'Mapping saved.');
function armLearnIdle() {
  clearTimeout(learnIdle);
  if (!learning.length) return;
  learnIdle = setTimeout(() => {
    if (!learning.length || !learnFresh) return;
    log(`No hit for ${nameOf(learning[0])}: left as it was.`);
    learning.shift(); renderMap(); armLearnIdle();
  }, LEARN_WAIT);
}
function startLearn(ids) { clearTimeout(learnTimer); learning = ids.slice(); learnFresh = true; renderMap(); learnSay(); armLearnIdle(); }
function stopLearn() {
  clearTimeout(learnTimer); clearTimeout(learnIdle);
  if (!learning.length) return;
  learning = []; learnFresh = true; renderMap(); log('Learning stopped.');
}
function skipLearn() {
  if (!learning.length) return;
  clearTimeout(learnTimer);
  learning.shift(); learnFresh = true; renderMap(); learnSay(); armLearnIdle();
}
// The pad a mapping row belongs to: an articulation row belongs to its parent pad.
const rowPad = id => { const a = ARTS.find(x => x.id === id); return a ? a.parent : id; };
// What the Select and Back pads do while a row is being taught. The row's own pad is taught like any other.
function learnControls() {
  const mine = rowPad(learning[0]), c = {};
  if (prefs.menuPads.select !== mine) c.select = 'Skip';
  if (prefs.menuPads.back !== mine) c.back = 'Stop';
  return c;
}
// Every kit hit while learning comes through here. The menu pads are protected, so a player at the kit always keeps
// a way out: the Back pad stops, the Select pad skips the row, and a note that belongs to another menu pad is never
// taken away from it. Touches softer than 20 are ignored, as everywhere in the menus.
function learnInput(note, velocity, time) {
  if (velocity < 20) return;
  const owner = resolveNote(note).pad, mine = rowPad(learning[0]);
  const action = owner && owner !== mine ? ACTIONS.find(a => prefs.menuPads[a] === owner) : null;
  if (!action) {
    // A double trigger of the pad being taught counts once, whichever zone the second note comes from:
    // a second zone is added by a separate stroke, more than 150 ms later.
    // The stroke that opened the listening (Select on a Learn button, or a skip) counts as the first of such a pair.
    if (lastLearnHit != null && Math.abs(time - lastLearnHit) <= 150) return;
    lastLearnHit = time;
    return learnHit(note);
  }
  if (lastMenuHit[owner] != null && Math.abs(time - lastMenuHit[owner]) <= 150) return;
  lastMenuHit[owner] = time;
  if (action === 'back') stopLearn();
  else if (action === 'select') { lastLearnHit = time; skipLearn(); }
  else log(`${nameOf(owner)} is a menu pad and keeps its notes. To change it, teach ${nameOf(owner)} on its own row.`);
}
function learnHit(note) {
  const id = learning[0];
  // A menu pad's own row never gives away its last note, not even to its own cross-stick, open or bell row,
  // so the pad always still works in the menus.
  const last = Object.keys(mapping).find(k => k !== id && mapping[k].length === 1 && mapping[k][0] === note && ACTIONS.some(a => prefs.menuPads[a] === k));
  if (last) { log(`${nameOf(last)} is a menu pad and keeps its last note. Teach ${nameOf(last)} another note first.`); return; }
  clearTimeout(learnIdle);
  for (const k in mapping) if (k !== id) mapping[k] = mapping[k].filter(n => n !== note);
  // A first hit the row already knows keeps the row as it is (its other zones too); a new note starts the row afresh.
  // A note the row lets go of goes back to the row that has it on a Roland kit, so no pad is left without its note.
  if (learnFresh) {
    if (!mapping[id].includes(note)) {
      const dropped = mapping[id]; mapping[id] = [];
      for (const n of dropped) for (const k in DEFAULT_MAP) if (k !== id && DEFAULT_MAP[k].includes(n) && mapping[k] && !mapping[k].includes(n)) mapping[k].push(n);
    }
    learnFresh = false;
  }
  if (!mapping[id].includes(note)) mapping[id].push(note);
  saveMapping();
  clearTimeout(learnTimer);
  learnTimer = setTimeout(() => {
    learning.shift(); learnFresh = true; renderMap();
    learnSay();
    armLearnIdle();
  }, 3000);
  renderMap();
}

// ---------- Hits ----------
const velBar = $('vel');
function onHit(note, velocity, source, time = performance.now()) {
  if (learning.length && source === 'midi') learnInput(note, velocity, time);
  const { pad, art } = resolveNote(note);
  log(`note ${String(note).padStart(3)}  vel ${String(velocity).padStart(3)}  ${pad ? nameOf(pad) : 'unmapped'}${art ? ' (' + art + ')' : ''}`);
  velBar.style.width = (velocity / 127 * 100) + '%';
  if (pad && actx && prefs.padSounds) drumSound(pad, velocity, actx.currentTime, art);
  if (pad && midiOut && prefs.padForward) {
    const out = gmNote(pad, art);
    midiOut.send([0x90 | MIDI_CH, out, velocity]);
    midiOut.send([0x80 | MIDI_CH, out, 0], performance.now() + 80);
  }
  const g = padEls[pad];
  if (g) { g.classList.add('hit'); clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('hit'), 90 + velocity); }
  window.dispatchEvent(new CustomEvent('drumhit', { detail: { pad, art, note, velocity, time } }));
}
const logEl = $('log');
function log(msg) {
  logEl.textContent += msg + '\n';
  const lines = logEl.textContent.split('\n');
  if (lines.length > 200) logEl.textContent = lines.slice(-200).join('\n');
  logEl.scrollTop = logEl.scrollHeight;
}

// ---------- MIDI in ----------
const dot = $('dot'), banner = $('banner');
let inputId = '', chosenInput = false;
// The player's own choice of kit input, from Settings. It is stored, so it is still the kit after a reload.
function chooseInput(id) { inputId = id; const i = midiAccess && midiAccess.inputs.get(id); if (i) { prefs.midiIn = { id: i.id, name: i.name }; savePrefs(); chosenInput = true; } selectInput(); }
// A message strip across the top. Menu screens move down by its height (see --bn in the styles), so it never covers anything.
const bannerRoom = () => document.documentElement.style.setProperty('--bn', (banner.style.display === 'block' ? banner.offsetHeight : 0) + 'px');
function setBanner(on) { banner.style.display = on ? 'block' : 'none'; bannerRoom(); if (uiReady) relayout(); }
function showBanner(msg) { banner.textContent = msg; clearTimeout(banner._t); setBanner(true); banner._t = setTimeout(() => setBanner(false), 9000); }
async function connect() {
  if (!navigator.requestMIDIAccess) {
    showBanner('MIDI needs Chrome or Edge.');
    return;
  }
  try { midiAccess = await navigator.requestMIDIAccess(); }
  catch (e) { showBanner('MIDI is blocked in site settings.'); return; }
  if (/MIDI/.test(banner.textContent)) banner.style.display = 'none';   // a message about something else stays
  midiAccess.onstatechange = refreshDevices;
  refreshDevices();
}
// A port the browser still lists but marks disconnected counts as gone.
const midiInputs = () => midiAccess ? [...midiAccess.inputs.values()].filter(i => i.state !== 'disconnected') : [];
let lostOthers = null;           // the kit went away in a song: the other inputs that were there then (never adopted as the kit)
const midiOutputs = () => midiAccess ? [...midiAccess.outputs.values()] : [];
function refreshDevices() {
  const inputs = midiInputs();
  const roland = inputs.find(i => /td-?\d|roland/i.test(i.name));
  // The kit chosen in Settings is remembered (by id, then by name). Without one: something that looks like a Roland kit, else the first.
  const want = prefs.midiIn || {}, kept = inputs.find(i => i.id === want.id) || inputs.find(i => i.name === want.name);
  // In a song, losing the kit never hands the song to another input (say a virtual bus used for backing sounds):
  // the song pauses and waits for the kit, or for any input that was not there when the kit went.
  const inSong = typeof game !== 'undefined' && game && typeof screen !== 'undefined' && screen === 'play';
  const gone = !inputs.some(i => i.id === inputId);
  if (inSong && gone && inputId) { lostOthers = new Set(inputs.map(i => i.id)); inputId = ''; }
  else if (inSong && lostOthers) { const back = inputs.find(i => !lostOthers.has(i.id)); if (back) { inputId = back.id; lostOthers = null; } }
  else { lostOthers = null; if (gone || (kept && !chosenInput)) inputId = (kept || roland || inputs[0] || {}).id || ''; }
  chosenInput = !!kept;
  refreshOutputs();
  selectInput();
}
function selectInput() {
  const had = !!input;
  if (input) input.onmidimessage = null;
  input = midiInputs().find(i => i.id === inputId) || null;
  // The kit went away in the middle of a song: the song pauses and one line asks for the kit. When it is back the
  // line goes, and the player resumes when ready.
  if (had && !input && typeof game !== 'undefined' && game) { if (game.paused) { game.why = 'unplug'; showPause(true); } else pauseGame('unplug'); }
  else if (input && typeof game !== 'undefined' && game && game.paused && game.why === 'unplug') { game.why = ''; showPause(true); }
  dot.classList.toggle('on', !!input);
  if (input) { input.onmidimessage = onMidi; log(`Connected: ${input.name}`); }
  kitChanged();
}
function onMidi(e) {
  const [status, d1, d2] = e.data;
  const type = status & 0xf0;
  if (type === 0x90 && d2 > 0) onHit(d1, d2, 'midi', e.timeStamp || performance.now());
  else if (type === 0xb0 && d1 === 4) hihatOpen = d2;
}
$('connect').onclick = () => { ensureAudio(); connect(); };

// ---------- Keyboard ----------
// Letter keys play the pads (and so also drive the menus, like the pads do). Arrows, Enter and Escape drive the menus directly.
let ghostKey = false;
const MENU_KEYS = { ArrowUp: 'up', ArrowDown: 'down', Enter: 'select', Escape: 'back', Backspace: 'back', '?': 'info', '/': 'info', ArrowLeft: 'left', ArrowRight: 'right' };
window.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'z') ghostKey = false; });
window.addEventListener('keydown', e => {
  const tag = e.target.tagName;
  // In a field, keys belong to the field. Escape or Enter leaves it, and then the keys drive the menus again.
  if (tag === 'SELECT' || tag === 'TEXTAREA' || (tag === 'INPUT' && /text|number/.test(e.target.type))) {
    if (e.key === 'Escape' || (e.key === 'Enter' && tag === 'INPUT')) { e.preventDefault(); e.target.blur(); }
    return;
  }
  if (e.metaKey || e.ctrlKey) return;
  if (e.repeat && e.key === 'Escape') return;   // a held Escape pauses once; it does not go on to quit
  if (MENU_KEYS[e.key]) { e.preventDefault(); ensureAudio(); keyAction(MENU_KEYS[e.key], e); return; }
  if (e.key === 'Tab') { e.preventDefault(); keyAction(e.shiftKey ? 'up' : 'down', e); return; }
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'z') { ghostKey = true; return; }
  const p = MAP_ROWS.find(p => p.key === k);
  if (!p || !mapping[p.id] || !mapping[p.id].length) return;
  e.preventDefault();
  ensureAudio();
  onHit(mapping[p.id][0], e.shiftKey ? 118 : ghostKey ? 38 : 90, 'key', e.timeStamp);
});
window.addEventListener('pointerdown', () => ensureAudio(), true);

// ---------- Kit setup actions (used by the Settings screen) ----------
const learnAll = () => startLearn(MAP_ROWS.map(p => p.id));
const resetMapping = () => { stopLearn(); mapping = structuredClone(DEFAULT_MAP); saveMapping(); renderMap(); log('Reset to Roland defaults.'); };
function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const exportMapping = () => download('drumhero-mapping.json', JSON.stringify(mapping, null, 2));
$('importFile').onchange = async () => {
  try {
    const m = JSON.parse(await $('importFile').files[0].text());
    if (!m.kick) throw 0;
    store.set(STORE_KEY, m); mapping = loadMapping(); saveMapping(); renderMap(); log('Mapping imported.');
  } catch (e) { log('That file is not a Drum Hero mapping.'); }
  $('importFile').value = '';
};
renderMap();
log('Press "Connect kit" with your TD-17 or TD-25 plugged in by USB.');

// ---------- Audio: click and built-in drum sounds ----------
// Everything the app plays meets at one point (master). It is made louder there and then passes a soft ceiling,
// so loud moments round off instead of crackling. The ceiling adds no delay, so timing is untouched.
let actx = null;
let sndOut = null;            // where drum sounds go: the master, the backing bus, or a preview bus that can be muted
let master = null, backBus = null;
const LOUD = 2.5;             // how much louder than the raw sounds
const CEIL_IN = 4;            // the ceiling's curve covers this many times full scale
const backGain = () => Math.pow(prefs.backVol / 100, 2);
function ceilingCurve() {
  const n = 8193, c = new Float32Array(n), knee = 0.5, top = 0.97;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) * 2 - 1) * CEIL_IN, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= knee ? a : knee + (top - knee) * Math.tanh((a - knee) / (top - knee)));
  }
  return c;
}
function wireAudio() {
  const ceil = actx.createWaveShaper();
  ceil.curve = ceilingCurve(); ceil.connect(actx.destination);
  master = actx.createGain(); master.gain.value = LOUD / CEIL_IN; master.connect(ceil);
  backBus = actx.createGain(); backBus.gain.value = backGain(); backBus.connect(master);
  sndOut = master;
}
function ensureAudio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } wireAudio(); }
  if (actx.state !== 'running') actx.resume().catch(() => {});
}
function clickAt(ctxTime, accent, dest) {
  const o = actx.createOscillator(), g = actx.createGain();
  // accent: true for beat one of a bar, 'sub' for a division between beats (lower and softer), otherwise a beat.
  o.frequency.value = accent === 'sub' ? 700 : accent ? 1600 : 1000;
  g.gain.setValueAtTime(accent === 'sub' ? 0.16 : accent ? 0.5 : 0.3, ctxTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctxTime + 0.05);
  o.connect(g).connect(dest || master);
  o.start(ctxTime); o.stop(ctxTime + 0.06);
}
let noiseBuf = null;
function noise() {
  if (!noiseBuf) {
    noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = actx.createBufferSource(); s.buffer = noiseBuf; return s;
}
function env(t, peak, decay) {
  const g = actx.createGain();
  g.gain.setValueAtTime(Math.max(peak, 0.0002), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(sndOut);
  return g;
}
function tone(t, f0, f1, peak, decay) {
  const o = actx.createOscillator();
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + decay * 0.6);
  o.connect(env(t, peak, decay));
  o.start(t); o.stop(t + decay + 0.05);
}
function hiss(t, type, freq, peak, decay) {
  const n = noise(), f = actx.createBiquadFilter();
  f.type = type; f.frequency.value = freq;
  n.connect(f).connect(env(t, peak, decay));
  n.start(t); n.stop(t + decay + 0.05);
}
const TOM_PITCH = { tom1: 220, tom2: 160, tom3: 110 };
// The drum sounds are recordings of a real kit (src/7-kit.js): for each pad a few loudness layers from soft to hard,
// some with two takes that alternate so repeated strokes do not sound like a machine. The velocity picks the layer
// and sets how loud it is played. A closed or pedal hi-hat stroke chokes an open one that is still ringing.
// Until the recordings are unpacked (a moment after the page opens), or if they cannot be, the old made-up sounds play.
let KIT = null;               // { sound: [layer: [take, ...], ...] } of AudioBuffers
const kitTurn = {};
let hatRing = [];             // open hi-hats that may still be ringing: { g, t, end, ctx }
async function loadKit() {
  try {
    const bin = atob(KIT_OGG), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, KIT_RATE);
    const all = (await dec.decodeAudioData(bytes.buffer)).getChannelData(0);
    const kit = {};
    for (const key in KIT_MAP) kit[key] = KIT_MAP[key].map(layer => layer.map(([at, len]) => {
      const b = new AudioBuffer({ length: len, sampleRate: KIT_RATE });
      b.copyToChannel(all.subarray(at, at + len), 0);
      return b;
    }));
    KIT = kit;
  } catch (e) { KIT = null; }
}
function drumSound(pad, vel, t, art) {
  const v = Math.pow(vel / 127, 1.5);
  if (v <= 0) return;
  const key = !KIT ? null : art && KIT[pad + '.' + art] ? pad + '.' + art : KIT[pad] ? pad : null;
  if (!key) return synthSound(pad, vel, t, art);
  const layers = KIT[key], takes = layers[Math.min(layers.length - 1, Math.floor(vel / 128 * layers.length))];
  const k = kitTurn[key] = ((kitTurn[key] || 0) + 1) % takes.length;
  const s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = takes[k]; g.gain.value = v;
  s.connect(g).connect(sndOut); s.start(t);
  if (pad === 'hihat' || pad === 'hhpedal') {
    hatRing = hatRing.filter(r => r.ctx === actx && r.end > actx.currentTime);
    if (art === 'open') hatRing.push({ g, t, end: t + s.buffer.duration, ctx: actx });
    else for (const r of hatRing) if (r.t < t && r.end > t) { r.g.gain.setTargetAtTime(0, t, 0.012); r.end = t + 0.1; }
  }
}
function synthSound(pad, vel, t, art) {
  const v = Math.pow(vel / 127, 1.5);
  if (v <= 0) return;
  if (pad === 'kick') { tone(t, 150, 45, 1.0 * v, 0.35); hiss(t, 'lowpass', 1200, 0.15 * v, 0.02); }
  else if (pad === 'snare' && art === 'xstick') { tone(t, 900, 700, 0.35 * v, 0.04); hiss(t, 'bandpass', 2400, 0.3 * v, 0.03); }
  else if (pad === 'snare') { tone(t, 240, 170, 0.45 * v, 0.1); hiss(t, 'highpass', 1500, 0.6 * v, 0.18); }
  else if (TOM_PITCH[pad]) { tone(t, TOM_PITCH[pad] * 1.4, TOM_PITCH[pad], 0.8 * v, 0.4); }
  else if (pad === 'hihat') hiss(t, 'highpass', 7000, 0.35 * v, art === 'open' ? 0.35 : 0.05);
  else if (pad === 'hhpedal') hiss(t, 'highpass', 6000, 0.2 * v, 0.04);
  else if (pad === 'ride' && art === 'bell') { tone(t, 880, 860, 0.2 * v, 0.5); hiss(t, 'bandpass', 9000, 0.1 * v, 0.3); }
  else if (pad === 'ride') { hiss(t, 'bandpass', 9000, 0.22 * v, 0.6); tone(t, 520, 500, 0.05 * v, 0.5); }
  else if (pad === 'crash1' || pad === 'crash2') hiss(t, 'highpass', pad === 'crash1' ? 4000 : 3200, 0.45 * v, 1.4);
}

// ---------- MIDI out (backing drums) ----------
const GM_NOTE = { kick: 36, snare: 38, hihat: 42, hhpedal: 44, tom1: 48, tom2: 45, tom3: 43, crash1: 49, crash2: 57, ride: 51 };
const GM_ART = { xstick: 37, open: 46, bell: 53 };
const gmNote = (pad, art) => (art && GM_ART[art]) || GM_NOTE[pad];
const MIDI_CH = 9;
let midiOut = null;
function refreshOutputs() {
  const outs = midiOutputs();
  const iac = outs.find(o => /iac/i.test(o.name));
  const name = outs.some(o => o.name === prefs.midiOut) ? prefs.midiOut : (iac || outs[0] || {}).name || '';
  selectOutput(name);
}
// store: the player chose it in Settings. A stand-in picked because the chosen output is unplugged is used but not
// stored, so the choice comes back when the output does.
function selectOutput(name, store) {
  midiOut = midiOutputs().find(o => o.name === name) || null;
  if (name && name !== prefs.midiOut && (store || !prefs.midiOut)) { prefs.midiOut = name; savePrefs(); }
}

// ---------- Small IndexedDB store for song audio (and, in V2, the songs themselves under "data:" keys) ----------
// One connection, opened once, so saves reach the disk in the order they were made.
let idbConn = null;
function idb() {
  if (idbConn) return idbConn;
  idbConn = new Promise((res, rej) => {
    const r = indexedDB.open('drumhero', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('audio');
    r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); idbConn = null; }; db.onclose = () => { idbConn = null; }; res(db); };
    r.onerror = () => { idbConn = null; rej(r.error); };
  });
  return idbConn;
}
async function idbPut(key, val) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction('audio', 'readwrite'); t.objectStore('audio').put(val, key); t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('aborted')); }); }
async function idbKeys() { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction('audio').objectStore('audio').getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
// The audio of a song: its own recording, or a lesson recording shared by every version and player (audioRef).
const audioKey = c => c.audioRef || 'audio:' + c.id;
async function idbGet(key) { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction('audio').objectStore('audio').get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbDel(key) { const d = await idb(); return new Promise(res => { const t = d.transaction('audio', 'readwrite'); t.objectStore('audio').delete(key); t.oncomplete = res; t.onerror = res; }); }
// Songs found in localStorage at start (a build before V2, a restored backup, a test snapshot) move to IndexedDB now.
for (const k of window.__dhMigrate || []) bigSave(k, bigCache[k]);
