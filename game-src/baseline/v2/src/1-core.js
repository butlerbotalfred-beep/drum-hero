// ===================== Core: pads, mapping, MIDI in, keyboard =====================
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

// "cym" pads are drawn as cymbals, the rest as drum heads.
const PADS = [
  { id: 'crash1', name: 'Crash 1', color: 'var(--crash1)', cym: true,  x: 150, y: 90,  r: 72, key: 'r' },
  { id: 'crash2', name: 'Crash 2', color: 'var(--crash2)', cym: true,  x: 560, y: 80,  r: 72, key: 'u' },
  { id: 'ride',   name: 'Ride',    color: 'var(--ride)',   cym: true,  x: 690, y: 210, r: 82, key: 'o' },
  { id: 'hihat',  name: 'Hi-hat',  color: 'var(--hihat)',  cym: true,  x: 90,  y: 250, r: 62, key: 'j' },
  { id: 'tom1',   name: 'Tom 1',   color: 'var(--tom1)',   cym: false, x: 300, y: 170, r: 52, key: 'g' },
  { id: 'tom2',   name: 'Tom 2',   color: 'var(--tom2)',   cym: false, x: 440, y: 170, r: 56, key: 'k' },
  { id: 'snare',  name: 'Snare',   color: 'var(--snare)',  cym: false, x: 230, y: 320, r: 60, key: 'f' },
  { id: 'tom3',   name: 'Tom 3',   color: 'var(--tom3)',   cym: false, x: 560, y: 340, r: 70, key: 'l' },
  { id: 'kick',   name: 'Kick',    color: 'var(--kick)',   cym: false, x: 390, y: 400, r: 90, key: ' ' },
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
  g.addEventListener('click', () => startLearn([p.id]));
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
      <td style="text-align:right"><button class="small">${isLearning ? 'Hit it now…' : 'Learn'}</button></td>`;
    tr.querySelector('button').onclick = () => startLearn([p.id]);
    mapTable.appendChild(tr);
  }
  for (const id in padEls) padEls[id].classList.toggle('learning', learning[0] === id);
}
// The first hit replaces the row's notes; more hits within 3 s add zones (rim, edge).
let learnTimer = null, learnFresh = true;
function startLearn(ids) { learning = ids.slice(); learnFresh = true; renderMap(); log(`Learning ${nameOf(learning[0])}: strike it now`); }
function learnHit(note) {
  const id = learning[0];
  for (const k in mapping) if (k !== id) mapping[k] = mapping[k].filter(n => n !== note);
  if (learnFresh) { mapping[id] = []; learnFresh = false; }
  if (!mapping[id].includes(note)) mapping[id].push(note);
  saveMapping();
  clearTimeout(learnTimer);
  learnTimer = setTimeout(() => {
    learning.shift(); learnFresh = true; renderMap();
    if (learning.length) log(`Learning ${nameOf(learning[0])}: strike it now`); else log('Mapping saved.');
  }, 3000);
  renderMap();
}

// ---------- Hits ----------
const velBar = $('vel');
function onHit(note, velocity, source, time = performance.now()) {
  if (learning.length && source === 'midi') learnHit(note);
  const { pad, art } = resolveNote(note);
  log(`note ${String(note).padStart(3)}  vel ${String(velocity).padStart(3)}  ${pad ? nameOf(pad) : 'unmapped'}${art ? ' (' + art + ')' : ''}`);
  velBar.style.width = (velocity / 127 * 100) + '%';
  if (pad && actx && $('padSounds').checked) drumSound(pad, velocity, actx.currentTime, art);
  if (pad && midiOut && $('padForward').checked) {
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
const deviceSel = $('device'), dot = $('dot'), banner = $('banner');
function showBanner(msg) { banner.textContent = msg; banner.style.display = 'block'; }
async function connect() {
  if (!navigator.requestMIDIAccess) {
    showBanner('This browser has no Web MIDI support. Open this page in Chrome or Edge. You can still use the keyboard to try it out.');
    return;
  }
  try { midiAccess = await navigator.requestMIDIAccess(); }
  catch (e) { showBanner('MIDI access was blocked. Allow MIDI for this page in the browser’s site settings, then try again.'); return; }
  banner.style.display = 'none';
  midiAccess.onstatechange = refreshDevices;
  refreshDevices();
}
function refreshDevices() {
  const inputs = [...midiAccess.inputs.values()];
  const prev = deviceSel.value;
  deviceSel.innerHTML = inputs.length ? '' : '<option value="">No MIDI device found</option>';
  for (const i of inputs) deviceSel.add(new Option(i.name, i.id));
  const roland = inputs.find(i => /td-?\d|roland/i.test(i.name));
  deviceSel.value = inputs.some(i => i.id === prev) ? prev : (roland || inputs[0] || {}).id || '';
  selectInput();
  refreshOutputs();
}
function selectInput() {
  if (input) input.onmidimessage = null;
  input = midiAccess && midiAccess.inputs.get(deviceSel.value);
  dot.classList.toggle('on', !!input);
  if (input) { input.onmidimessage = onMidi; log(`Connected: ${input.name}`); }
}
function onMidi(e) {
  const [status, d1, d2] = e.data;
  const type = status & 0xf0;
  if (type === 0x90 && d2 > 0) onHit(d1, d2, 'midi', e.timeStamp || performance.now());
  else if (type === 0xb0 && d1 === 4) hihatOpen = d2;
}
deviceSel.onchange = selectInput;
$('connect').onclick = connect;

// ---------- Keyboard fallback ----------
let ghostKey = false;
window.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'z') ghostKey = false; });
window.addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if (e.repeat || tag === 'SELECT' || tag === 'TEXTAREA' || (tag === 'INPUT' && /text|number/.test(e.target.type))) return;
  if (e.metaKey || e.ctrlKey) return;
  const k = e.key.toLowerCase();
  if (k === 'z') { ghostKey = true; return; }
  const p = MAP_ROWS.find(p => p.key === k);
  if (!p || !mapping[p.id] || !mapping[p.id].length) return;
  e.preventDefault();
  onHit(mapping[p.id][0], e.shiftKey ? 118 : ghostKey ? 38 : 90, 'key', e.timeStamp);
});

// ---------- Setup buttons ----------
$('learnAll').onclick = () => startLearn(MAP_ROWS.map(p => p.id));
$('reset').onclick = () => { mapping = structuredClone(DEFAULT_MAP); learning = []; saveMapping(); renderMap(); log('Reset to Roland defaults.'); };
function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$('export').onclick = () => download('drumhero-mapping.json', JSON.stringify(mapping, null, 2));
$('import').onclick = () => $('importFile').click();
$('importFile').onchange = async () => {
  try {
    const m = JSON.parse(await $('importFile').files[0].text());
    if (!m.kick) throw 0;
    store.set(STORE_KEY, m); mapping = loadMapping(); saveMapping(); renderMap(); log('Mapping imported.');
  } catch (e) { log('That file is not a Drum Hero mapping.'); }
};
renderMap();
log('Press "Connect kit" with your TD-17 or TD-25 plugged in by USB.');
if (navigator.permissions) navigator.permissions.query({ name: 'midi' }).then(s => { if (s.state === 'granted') connect(); }).catch(() => {});

// ---------- Audio: click and built-in drum sounds ----------
let actx = null;
function ensureAudio() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  actx.resume();
}
function clickAt(ctxTime, accent) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.value = accent ? 1600 : 1000;
  g.gain.setValueAtTime(accent ? 0.5 : 0.3, ctxTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctxTime + 0.05);
  o.connect(g).connect(actx.destination);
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
  g.connect(actx.destination);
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
function drumSound(pad, vel, t, art) {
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
const midiOutSel = $('midiOut');
function refreshOutputs() {
  if (!midiAccess) return;
  const outs = [...midiAccess.outputs.values()];
  const prev = midiOutSel.value || prefs.midiOut;
  midiOutSel.innerHTML = outs.length ? '' : '<option value="">No MIDI output found</option>';
  for (const o of outs) midiOutSel.add(new Option(o.name, o.name));
  const iac = outs.find(o => /iac/i.test(o.name));
  midiOutSel.value = outs.some(o => o.name === prev) ? prev : (iac || outs[0] || {}).name || '';
  selectOutput();
}
function selectOutput() {
  midiOut = midiAccess && [...midiAccess.outputs.values()].find(o => o.name === midiOutSel.value) || null;
  if (midiOutSel.value) { prefs.midiOut = midiOutSel.value; savePrefs(); }
}
midiOutSel.onchange = selectOutput;

// ---------- Small IndexedDB store for song audio ----------
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('drumhero', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('audio');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbPut(key, val) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction('audio', 'readwrite'); t.objectStore('audio').put(val, key); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function idbGet(key) { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction('audio').objectStore('audio').get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbDel(key) { const d = await idb(); return new Promise(res => { const t = d.transaction('audio', 'readwrite'); t.objectStore('audio').delete(key); t.oncomplete = res; t.onerror = res; }); }
