// ===================== Play: settings, game loop, highway, results =====================
// Lanes run left to right in the order of the pads in the kit picture (Settings, Kit).
const LANES = ['hihat', 'crash1', 'snare', 'tom1', 'tom2', 'tom3', 'crash2', 'ride'];
const PREF_KEY = 'drumhero.play.v2';
const MENU_DEFAULT = { up: 'tom1', down: 'tom2', select: 'snare', back: 'tom3', info: 'crash1' };
let prefs = Object.assign({ chart: 'g-verse', bpmBy: {}, secBy: {}, speed: 1, latency: 0, backing: 'synth', midiOut: '', backVol: 80, audVol: 80, padSounds: false, padForward: false, dyn: 28, click: true,
    mode: 'practice', loop: 1, loopBy: {}, fillGroove: '', allTiers: false, preview: true, flat: false, fxLow: false, ladder: false, full: false, sort: 'default', unplayed: false, menuPads: Object.assign({}, MENU_DEFAULT) },
  (({ latency, backing, midiOut, backVol, padSounds, padForward }) => JSON.parse(JSON.stringify({ latency, backing, midiOut, backVol, padSounds, padForward })))(store.get('drumhero.play.v1', {})),
  store.get(PREF_KEY, {}));
if (!prefs.secBy) prefs.secBy = {};
if (!prefs.loopBy) prefs.loopBy = {};
// The five menu pads must be five different real pads. A bad entry is repaired by itself and the good ones are kept.
function fixMenuPads() {
  const m = Object.assign({}, prefs.menuPads), used = new Set(), keys = Object.keys(MENU_DEFAULT);
  for (const k of keys) { if (padInfo(m[k]) && !used.has(m[k])) used.add(m[k]); else m[k] = null; }
  for (const k of keys) if (!m[k]) { m[k] = [MENU_DEFAULT[k], ...PADS.map(p => p.id)].find(p => !used.has(p)); used.add(m[k]); }
  prefs.menuPads = m;
}
fixMenuPads();
const savePrefs = () => store.set(PREF_KEY, prefs);
const LOG_KEY = 'drumhero.log.v1';
let runLog = store.get(LOG_KEY, []);

let cur = null;                 // the chart open on the Ready screen
// What the Ready screen has chosen for the next run.
let rd = { section: 'all', bpm: 90, loop: 1, mode: 'practice' };
// Two players for the song's recording: songAudio is the one that is heard; audAlt is run in quietly before a loop
// repeats and the two change places at the pass boundary.
let songAudio = new Audio(); songAudio.preload = 'auto';
let audAlt = new Audio(); audAlt.preload = 'auto';
// A lesson with a band backing carries 4-channel audio: channels 1-2 the band, 3-4 the lesson's drums (chart.drumStem).
// Such a song plays through Web Audio so its drums can be turned down (Settings, Sound, Lesson drums volume).
// Other songs play as before; once a lesson has been played, they pass straight through the same nodes.
const stemNodes = new Map();
function stemRoute(on) {
  if (!on && !stemNodes.size) return;
  ensureAudio(); if (!actx) return;
  for (const el of [songAudio, audAlt]) {
    let n = stemNodes.get(el);
    if (!n) {
      n = { src: actx.createMediaElementSource(el), split: actx.createChannelSplitter(4), band: actx.createChannelMerger(2), drums: actx.createChannelMerger(2), dg: actx.createGain() };
      n.split.connect(n.band, 0, 0); n.split.connect(n.band, 1, 1); n.split.connect(n.drums, 2, 0); n.split.connect(n.drums, 3, 1);
      n.band.connect(actx.destination); n.drums.connect(n.dg); n.dg.connect(actx.destination);
      stemNodes.set(el, n);
    }
    n.src.disconnect(); n.src.connect(on ? n.split : actx.destination);
  }
  stemLevel();
}
function stemLevel() { const v = Math.pow((prefs.stemDrums == null ? 100 : prefs.stemDrums) / 100, 2); for (const n of stemNodes.values()) n.dg.gain.value = v; }
let pulseK = 1;                // a push at changed speed is this much of the plain sum (learnt, see audTop 4/5)
let seekLag = 90;               // how long before a loop's pass boundary the recording is jumped back (ms, learnt)
let audStart = 0.09, topTrim = 8;   // how long before the top of the file play is pressed (seconds, measured), and its trim (ms, learnt)
let audShift = 0;                // how far the song audio moves when the browser's speed changer switches off (seconds)
let audioUrl = null, audLeadMemo = 0.06;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// A practice tempo runs from 40% to 130% of the song's own tempo. There is no fixed floor or ceiling, so every song
// can reach its 60% step. Tempos are whole BPM and a fine step is one BPM, except where that is too coarse: a song
// slower than 30 BPM (only a MIDI import can be) is held to a tenth of a BPM and its fine step is a tenth, and a song
// whose own tempo is not a whole number (92.5 BPM) is held to a tenth as well, so its 100% is its real tempo.
const slowSong = c => c.bpm < 30;
const tenths = c => slowSong(c) || Math.abs(c.bpm - Math.round(c.bpm)) > 0.049;
const fineStep = c => slowSong(c) ? 0.1 : 1;
const roundBpm = (c, v) => tenths(c) ? Math.round(v * 10) / 10 : Math.round(v);
const tempoRange = c => ({ lo: roundBpm(c, c.bpm * 0.4), hi: Math.round(c.bpm * 1300) / 1000 }); // exactly 130%, so the ladder lands on it
const clampBpm = (c, v) => { const { lo, hi } = tempoRange(c); return Math.max(lo, Math.min(hi, roundBpm(c, v))); };

async function loadChart(id) {
  const c = chartById(id) || LESSONS[0];
  stopGame(false);
  cur = c; prefs.chart = c.id;
  const sec = prefs.secBy[c.id];
  rd = { section: c.sections.length > 1 && Number.isInteger(sec) && sec >= 0 && sec < c.sections.length ? sec : 'all',
    bpm: clampBpm(c, prefs.bpmBy[c.id] || c.bpm), loop: [1, 2, 4, 8].includes(prefs.loop) ? prefs.loop : 1, mode: prefs.mode === 'perform' ? 'perform' : prefs.mode === 'build' ? 'build' : 'practice' };
  // A worship pack chart opens in Practice, looping four times, until the player picks another loop count for it.
  if (c.packed) { rd.mode = 'practice'; rd.loop = [1, 2, 4, 8].includes(prefs.loopBy[c.id]) ? prefs.loopBy[c.id] : 4; }
  savePrefs();
  if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
  songAudio.removeAttribute('src'); audAlt.removeAttribute('src');
  if (c.audioName) {
    try {
      const blob = await idbGet(audioKey(c));
      if (blob && cur === c) { audioUrl = URL.createObjectURL(blob); songAudio.src = audioUrl; audAlt.src = audioUrl; }
    } catch (e) {}
  }
  songAudio.volume = prefs.audVol / 100;
}
// Remember the tempo and section last used for this song.
function rememberReady() {
  if (!cur || rd.warm) return;      // a warm-up item is a preset: it does not change what is remembered for the song
  prefs.bpmBy[cur.id] = rd.bpm;
  if (rd.section === 'all') delete prefs.secBy[cur.id]; else prefs.secBy[cur.id] = rd.section;
  if (cur.packed) prefs.loopBy[cur.id] = rd.loop; else { prefs.loop = rd.loop; prefs.mode = rd.mode; }
  savePrefs();
}

// ---------- Game state ----------
// Timing windows, ms either side of the note, by the Timing setting (Easy, Medium, Hard). Beyond `ok` a note is missed.
const WIN_LEVELS = { easy: { perfect: 45, good: 70, ok: 100 }, medium: { perfect: 35, good: 60, ok: 85 }, hard: { perfect: 25, good: 50, ok: 75 },
  kid: { perfect: 80, good: 130, ok: 190 } };   // Drum school (a young player's lessons): very forgiving
const winNow = () => game && game.chart && game.chart.kid ? WIN_LEVELS.kid : WIN_LEVELS[typeof prefs === 'object' && prefs && prefs.level] || WIN_LEVELS.medium;
const WIN = { get perfect() { return winNow().perfect; }, get good() { return winNow().good; }, get ok() { return winNow().ok; } };
const POINTS = { perfect: 100, good: 70, ok: 40 };
let game = null, lastRun = null;   // lastRun: the run that just ended, kept for the checks in rig/
let lastResult = null;          // what the Results screen is showing
const multiplier = streak => Math.min(4, 1 + Math.floor(streak / 10));

// Perform plays the whole song once at its own tempo. Practice uses the section, tempo and loop chosen on Ready.
// "again" repeats a run that was already set up (Restart and Slower in the pause menu).
function startGame(o = {}) {
  stopGame(false);
  document.activeElement && document.activeElement.blur();
  ensureAudio();
  if (backBus) backBus.gain.value = backGain();
  if (!o.chart && !cur) return;
  // A fill from the worship pack is played in a setting: three bars of a groove, the fill, a crash on the next beat one.
  const chart = o.chart || (isFill(cur) ? fillChart(cur) : cur);
  let conf = o.again;
  if (!conf) {
    const perform = !o.chart && rd.mode === 'perform';
    const sec = o.chart || perform ? 'all' : rd.section;
    let from = 0, to = chart.bars;
    if (sec !== 'all') { from = chart.sections[sec].bar; to = sec + 1 < chart.sections.length ? chart.sections[sec + 1].bar : chart.bars; }
    conf = { from, to, reps: o.chart || perform ? 1 : rd.loop, bpm: o.chart ? chart.bpm : perform ? clampBpm(chart, chart.bpm) : rd.bpm,
      mode: perform ? 'perform' : 'practice', rangeName: sec === 'all' ? 'all' : chart.sections[sec].name };
    // A warm-up item that would be too long plays only its first bars.
    if (!o.chart && !perform && rd.warm && rd.warmBars && conf.from + rd.warmBars < conf.to) { conf.to = conf.from + rd.warmBars; conf.rangeName = 'Warm-up'; }
  }
  // Listen first: one pass that the game plays itself, with sound and no score. The real run follows it.
  const listen = !!o.listen && !o.calib;
  const run = buildRun(chart, { from: conf.from, to: conf.to, repeats: listen ? 1 : conf.reps, bpm: conf.bpm });
  const countBeats = Math.max(2, Math.round(chart.pulses));
  stemRoute(!o.calib && !!chart.drumStem && !!songAudio.src);
  songAudio.volume = prefs.audVol / 100;
  game = Object.assign(run, {
    conf, calib: !!o.calib, listen, bpm: conf.bpm, curBpm: conf.bpm, countBeats,
    // The count-in is one bar of numbered clicks before the first note (and again before the bar a resume starts on).
    countFrom: -countBeats * run.beatMs, countTo: 0, cBeat: run.beatMs, cNext: 0, hideBefore: -1e9, audFrom: 0,
    start: performance.now() + run.beatMs * countBeats + 300,
    score: 0, streak: 0, best: 0, extra: 0, nextClick: 0, nextNote: 0, missPtr: 0, firstVis: 0,
    flashes: {}, fx: [], fxAll: [], parts: [], partsMade: 0, shakes: 0, shakeAt: 0, frameNo: 0, ft: [], dirty: true, lvl: {}, level: 0, levelAt: 0, lastSeek: 0, audLead: audLeadMemo,
    dynTol: o.calib || chart.kid ? 0 : prefs.dyn, lat: o.calib ? 0 : prefs.latency,
    whole: conf.from === 0 && conf.to === chart.bars, rangeName: conf.rangeName, mode: conf.mode,
    useAudio: !o.calib && !!chart.audioName && !!songAudio.src,
    // Chart time is piecewise: the tempo ladder can change the tempo between passes.
    segs: [{ t: 0, c: 0, rate: run.rate }], passDone: [], passPct: [], ladPred: [],
    ladder: !o.calib && !listen && !!prefs.ladder && conf.reps > 1 && !(rd && rd.warm && !o.chart),   // a warm-up keeps its tempo: it is timed
    paused: 0, pauseT: 0, why: '', menu: 0,
  });
  newRunBus(game);
  applyRamp(game);
  sizeCanvas();
  // The 3D highway's pictures are made before the clock runs, so the count-in keeps time (the start moves on by as long).
  { const t0 = performance.now(); hw3Prepare(game); game.start += performance.now() - t0; }
  showPause(false);
  updateHud();
  wakeOn();
  requestAnimationFrame(frame);
}
// V2: the song pauses itself when the game is out of sight (another window or tab in front, the Mac asleep), as it
// does when the kit is unplugged, and the screen is kept awake while a song runs.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (game && !game.paused && !game.calib) pauseGame('hidden'); }
  else if (game) wakeOn();
});
let wakeLock = null;
function wakeOn() {
  if (wakeLock || !navigator.wakeLock || document.hidden) return;
  navigator.wakeLock.request('screen').then(l => { wakeLock = l; l.addEventListener('release', () => { if (wakeLock === l) wakeLock = null; }); if (!game) wakeOff(); }).catch(() => {});
}
function wakeOff() { if (wakeLock) { const l = wakeLock; wakeLock = null; l.release().catch(() => {}); } }
function stopGame(showResults) {
  wakeOff();
  if (!game) return;
  const g = game; game = null; lastRun = g;
  songAudio.pause(); audAlt.pause(); audLeadMemo = g.audLead;
  muteRun(g);
  setText('sectionTag', ''); setText('countNum', '');
  showPause(false);
  keepLevels(g);
  if (showResults) finishRun(g);
  else logPartial(g);
}
// V2: practice that ends without the Results screen (Quit from a loop, a Build-up level left early, Restart) still
// counts towards minutes, days and the streak. It is logged as a part run: it never gives stars or a new best.
const PARTIAL_MIN_MS = 10000;
// Extra hits made up to song time T (all of them without T), and between two song times.
// Drum school (a young player's lessons) is not marked down for extra hits.
const effExtra = (g, T) => g.chart.kid ? 0 : T == null ? (g.extraT || []).length : (g.extraT || []).filter(t => t <= T).length;
const extraBetween = (g, a, b) => g.chart.kid ? 0 : (g.extraT || []).filter(t => t >= a && t < b).length;
function logPartial(g) {
  if (!g || g.calib || g.listen || !g.chart || g.chart.id === '_calib') return;
  const T = Math.min(g.end, (g.paused ? g.pauseT : performance.now() - g.start));
  if (!(T >= PARTIAL_MIN_MS)) return;
  const reached = g.notes.filter(n => n.t <= T);
  if (!reached.length) return;
  const sum = summarize(reached, g.dynTol > 0, effExtra(g, T));
  runLog.push({ id: g.chart.id, title: g.chart.title, d: Date.now(), bpm: g.bpm, native: Math.round(g.chart.bpm), pct: sum.pct, dyn: g.dynTol > 0 ? sum.dyn : null, eff: sum.eff,
    stars: 0, off: 0, whole: false, partial: true, range: g.rangeName, dur: Math.round(T / 1000), secs: [] });
  runLog = trimLog(runLog);
  store.set(LOG_KEY, runLog);
}
// Everything a run schedules ahead of time (backing drums, clicks) goes through its own pair of gains, so a pause
// silences it at once and a resume starts clean.
const LISTEN_MIN = 0.36;   // the same as Backing volume at 60%
function newRunBus(g) {
  if (!actx) return;
  g.bus = actx.createGain();
  // A Listen pass must be heard even with Backing volume turned right down, so it never goes below a moderate level.
  if (g.listen && backGain() < LISTEN_MIN) { g.bus.gain.value = LISTEN_MIN; g.bus.connect(master); }
  else g.bus.connect(backBus);
  g.cbus = actx.createGain(); g.cbus.gain.value = clickGain(); g.cbus.connect(master);
}
function muteRun(g) {
  for (const b of [g.bus, g.cbus]) if (b) { try { b.gain.setValueAtTime(0, actx.currentTime); b.gain.value = 0; } catch (e) {} }
  g.bus = g.cbus = null;
}

// ---------- Pause ----------
// Space, Escape or the pause button stops the song where it is. Resume goes back to the start of the bar and counts
// in for one bar; what was played in that bar is taken back, so it is played and scored once.
// Faster and Loop were added with quick loops (below). In a quick loop, Loop reads "Loop off".
const PAUSE_ACTS = ['Resume', 'Restart', 'Slower', 'Faster', 'Loop', 'Ramp', 'Click', 'Quit'];
// "Next level" is offered only in a build-up level, and only once the next level is open.
const nextOpen = g => { const b = g.conf.build; if (!b || b.i + 1 >= b.n) return false; const { r } = buildRec(g.chart); return buildOpen(r, b.i + 1); };
function pauseList(g) { PAUSE_ACTS.length = 0; if (g.chart.kid) { PAUSE_ACTS.push('Resume', 'Restart', 'Quit'); if (g.menu >= PAUSE_ACTS.length) g.menu = 0; return; } PAUSE_ACTS.push('Resume', 'Restart', 'Slower', 'Faster', 'Loop', 'Ramp', 'Click', ...(nextOpen(g) ? ['Next'] : []), 'Quit'); if (g.menu >= PAUSE_ACTS.length) g.menu = 0; }
// The tempo being played (or, paused, where the song stopped). In a ramp it differs from pass to pass.
function curTempo(g) {
  if (!g.ramp) return g.curBpm || g.bpm;
  const T = g.paused ? g.pauseT : performance.now() - g.start;
  return clampBpm(g.chart, chartPos(g, Math.max(0, Math.min(T, g.end - 1))).rate * g.chart.bpm);
}
// The metronome's level: Settings, Sound, Click volume. 100% is three times the old fixed level, so it is heard over a band recording.
// A volume never chosen sits at 40%. The slider on the pause screen and the Settings row set the same figure.
const CLICK_MAX = 200, clickVol = () => prefs.clickVol == null ? 40 : prefs.clickVol;
const clickGain = () => clickVol() / 100 * 3;
function clickVolSet(v, sound) {
  prefs.clickVol = Math.max(0, Math.min(CLICK_MAX, Math.round(v / 5) * 5)); savePrefs();
  if (game && game.cbus) game.cbus.gain.value = clickGain();
  clickVolDraw();
  // One click at the new level, so the slider can be set by ear while the song is paused.
  if (sound && actx && master) { const b = actx.createGain(); b.gain.value = clickGain(); b.connect(master); clickAt(actx.currentTime + 0.01, false, b); setTimeout(() => b.disconnect(), 400); }
}
function clickVolDraw() {
  const v = clickVol(), pc = (v / CLICK_MAX * 100) + '%';
  $('clickFill').style.width = pc; $('clickKnob').style.left = pc; $('clickLbl').textContent = 'Click ' + (v ? v + '%' : 'off');
}
{
  const tr = $('clickTrack'); let drag = false, last = 0;
  const at = e => { const r = tr.getBoundingClientRect(), v = (e.clientX - r.left) / r.width * CLICK_MAX, was = clickVol(), now = performance.now();
    clickVolSet(v, clickVol() !== was || e.type === 'pointerdown' ? now - last > 140 : false); if (now - last > 140) last = now; };
  tr.addEventListener('pointerdown', e => { e.preventDefault(); drag = true; tr.setPointerCapture(e.pointerId); at(e); });
  tr.addEventListener('pointermove', e => { if (drag) at(e); });
  const end = () => { drag = false; }; tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
}
const clickDiv = () => [1, 2, 3, 4].includes(prefs.clickDiv) ? prefs.clickDiv : 1;
const pauseWord = (g, name) => name === 'Loop' && lpSame(g) ? 'Loop off' : name === 'Click' ? (prefs.click ? 'Click ×' + clickDiv() : 'Click off')
  : name === 'Ramp' ? (prefs.ramp ? 'Ramp on' : 'Ramp off') : name === 'Next' ? 'Next level' : name;
function pauseGame(why) {
  const g = game;
  if (!g || g.paused) return;
  const now = performance.now();
  if (now - g.start >= g.end) return;           // the song is over: let it finish
  g.paused = now; g.pauseT = now - g.start; g.why = why || ''; g.menu = 0; g.lp = null; g.tempoPick = null;
  songAudio.pause(); audAlt.pause(); muteRun(g);
  padLockUntil = now + 500;
  drawBoard(g.pauseT, g);
  showPause(true);
}
function barAt(g, T) {
  let barT = 0, beat = g.beatMs;
  for (let i = 0; i < g.beats.length; i++) {
    const b = g.beats[i];
    if (b.t > T + 1e-6) break;
    if (b.bar) { barT = b.t; beat = g.beats[i + 1] ? g.beats[i + 1].t - b.t : beat; }
  }
  return { barT, beat };
}
function resumeGame() {
  const g = game;
  if (!g || !g.paused) return;
  if (resumeAnew(g)) return;
  // Paused while a bar was being counted in: that bar is counted in again (not the one before it).
  const { barT, beat } = g.pauseT < g.countTo ? { barT: g.countTo, beat: g.cBeat } : g.pauseT > 0 ? barAt(g, g.pauseT) : { barT: 0, beat: g.beatMs };
  rewindTo(g, barT);
  g.countFrom = barT - g.countBeats * beat; g.countTo = barT; g.cBeat = beat; g.cNext = 0; g.audFrom = barT;
  // Resumed at the first bar of a later pass of a loop: the recording runs in from just before the section, as it
  // does at the very start, not from the end of the pass before.
  g.audPre = barT > 0 && g.passT.some(t => Math.abs(t - barT) < 1) ? chartPos(g, barT + 1).rate : 0;
  g.start = performance.now() + 300 - g.countFrom;
  g.paused = 0; g.why = ''; g.lastSeek = 0; g.audTop = 0; g.audWrap = 0; g.audSeekEval = 0; g.audSet = 0; g.audFix = 0; g.audSwap = 0; clearTimeout(g.audSwapT); g.audSwapT = 0; audAlt.pause();
  newRunBus(g);
  showPause(false);
  updateHud();
  requestAnimationFrame(frame);
}
// Takes back everything judged from barT on, so the bar can be played again.
function rewindTo(g, barT) {
  let i = 0;
  while (i < g.notes.length && g.notes[i].t < barT - 80) i++;
  // The streak goes back to what it was before the first of these notes to be judged, which for two drums struck
  // together need not be the first in the list.
  let first = null;
  for (let j = i; j < g.notes.length; j++) {
    const n = g.notes[j];
    if (n.t < barT - 1 && !n.grace) continue;
    if (!n.judged) continue;
    if (n.sb != null && (!first || (n.js || 0) < (first.js || 0))) first = n;
    g.settled = false;
    if (n.pts) g.score -= n.pts;
    if (n.lv) { const l = g.lvl[lvlKey(n)]; l.sum -= n.vel - n.v; l.m--; const k = l.ds.indexOf(n.vel - n.v); if (k >= 0) l.ds.splice(k, 1); if (!l.known) l.b = l.m >= LVL_MIN ? middle(l.ds) : 0; }
    n.judged = null;
    for (const k of ['off', 'vel', 'dyn', 'aim', 'artOk', 'pts', 'sb', 'bb', 'lv']) if (k !== 'sb' && k !== 'bb') delete n[k];
  }
  if (first) { g.streak = first.sb; g.best = first.bb; }
  if (g.extraT) { const keep = g.extraT.filter(t => t < barT - 80); g.extra -= g.extraT.length - keep.length; g.extraT = keep; }
  for (let j = i; j < g.notes.length; j++) { const n = g.notes[j]; if (!n.judged) { delete n.sb; delete n.bb; delete n.js; } }
  g.missPtr = g.nextNote = g.firstVis = i;
  g.nextClick = g.beats.findIndex(b => b.t >= barT - 1); if (g.nextClick < 0) g.nextClick = g.beats.length;
  g.hideBefore = barT; g.fx = []; g.parts = []; g.dirty = true;
}
// ---------- Quick loops: mark a hard part while playing and repeat it ----------
// While notes run: [ marks where the loop starts (the bar being played), ] marks where it ends and starts looping
// at once from the marked bar (with no [ mark, the two bars up to here). - and = make it 5% of the song's tempo
// slower or faster, from the next time round. \ ends the loop and plays on from its first bar. The pause menu has the same, for pads:
// Loop (the bars up to where the song was paused, or from the [ mark), Slower, Faster, and Loop off.
// A loop keeps going until it is ended: after a few minutes of passes it counts in once and carries on.
const QUICK_MIN = 180000;
function barNoAt(g, T) {
  const n = g.to - g.from; let k = -1, barT = 0, beat = g.beatMs;
  for (let i = 0; i < g.beats.length; i++) { const b = g.beats[i]; if (b.t > T + 1) break; if (b.bar) { k++; barT = b.t; beat = g.beats[i + 1] ? g.beats[i + 1].t - b.t : beat; } }
  return { bar: g.from + (k < 0 ? 0 : k % n), into: k < 0 ? 0 : (T - barT) / beat };
}
// How many times round a loop is built for: about three minutes' worth, and with Ramp on at least enough to climb
// to the song's own tempo and play it there twice, so the climb is never broken by a count-in.
function quickReps(chart, bpm, passMs) {
  const climb = prefs.ramp && bpm < chart.bpm ? Math.ceil((chart.bpm - bpm) / (chart.bpm * 0.05) - 0.01) + 2 : 0;
  return Math.min(40, Math.max(4, climb, Math.round(QUICK_MIN / passMs)));
}
function quickLoop(g, from, to, bpm) {
  const base = g.conf.quick ? g.conf.base : g.conf, chart = g.chart;
  from = Math.max(0, Math.min(chart.bars - 1, from)); to = Math.max(from + 1, Math.min(chart.bars, to));
  const r = buildRun(chart, { from, to, repeats: 1, bpm }), passMs = Math.max(1, r.end);
  const reps = quickReps(chart, bpm, passMs);
  const build = g.conf.build && g.conf.quick && from === g.conf.from && to === g.conf.to ? g.conf.build : undefined;
  startGame({ again: { from, to, reps, bpm, mode: 'practice', rangeName: 'Loop', quick: true, base, build } });
  game.ladder = false;
}
// "end" is where ] was pressed or where the song was paused. Just past a bar line counts as the bar before.
function loopFrom(g, T, keyEnd) {
  if (!g || g.calib || g.listen) return;
  const { bar, into } = barNoAt(g, T);
  let to = bar + 1;
  if (keyEnd && into < 0.5 && bar > (g.markA != null ? g.markA : g.from)) to = bar;
  let from = g.markA != null && g.markA < to ? g.markA : Math.max(g.conf.quick ? g.from : 0, to - 2);
  quickLoop(g, from, to, curTempo(g));
}
function loopOff(g) {
  if (!g || !g.conf.quick) return;
  const base = g.conf.base;
  startGame({ again: Object.assign({}, base, { from: g.from, to: Math.max(g.from + 1, base.to > g.from ? base.to : g.chart.bars), reps: 1, bpm: curTempo(g), mode: 'practice', quick: false, tempoShown: Math.abs(curTempo(g) - g.chart.bpm) > 0.01 }) });
}
// Tempo while playing. In a run that repeats, the new tempo starts at the next time round, with no stop and no
// change of speed in mid-pass (the recording is heard at one steady speed). Otherwise the song counts in again at the
// bar being played, once the key has been left alone for a moment.
// Steps of 5% of the song's own tempo (95%, 90%, ...), whatever the song's BPM, so the plaque's figures stay round.
const tempoStep = (c, bpm, d) => clampBpm(c, c.bpm * (Math.round(bpm / c.bpm * 20) + d) / 20);
function quickTempo(g, d) {
  if (!g || g.calib || g.listen || g.paused) return;
  const songT = performance.now() - g.start, chart = g.chart;
  g.ladder = false;
  let D = null;
  if (songT >= g.countTo) for (const t of g.passT) if (t > songT + 250) { D = t; break; }
  if (D != null) {
    // The tempo already written in from that moment (an earlier press), so presses add up.
    const now = chartPos(g, D + 1).rate * chart.bpm, next = tempoStep(chart, now, d);
    g.tempoTo = next;
    if (Math.abs(next - now) > 0.01) retime(g, D, now / next);
    g.curBpm = next; g.conf.bpm = next; g.tempoAt = D; g.dirty = true;
    return;
  }
  g.tempoTo = tempoStep(chart, g.tempoTo || curTempo(g), d); g.dirty = true;
  clearTimeout(g.tempoT);
  g.tempoT = setTimeout(() => {
    if (game !== g || g.paused) return;
    const t = performance.now() - g.start, bpm = g.tempoTo;
    if (g.conf.quick) return quickLoop(g, g.from, g.to, bpm);
    const { bar } = t < 0 ? { bar: g.from } : barNoAt(g, t);
    startGame({ again: Object.assign({}, g.conf, { from: bar, to: g.to, reps: 1, bpm, mode: 'practice', tempoShown: true }) });
  }, 700);
}
window.addEventListener('keydown', e => {
  if (screen !== 'play' || !game || game.paused || game.calib || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const g = game, T = performance.now() - g.start;
  if (e.key === '[') { e.preventDefault(); g.markA = barNoAt(g, T).bar; g.dirty = true; }
  else if (e.key === ']') { e.preventDefault(); loopFrom(g, T, true); }
  else if (e.key === '\\') { e.preventDefault(); loopOff(g); }
  else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); prefs.click = !prefs.click; savePrefs(); }
  else if (e.key === '-' || e.key === '_') { e.preventDefault(); quickTempo(g, -1); }
  else if (e.key === '=' || e.key === '+') { e.preventDefault(); quickTempo(g, 1); }
});
// What the section plaque shows for a quick loop: the bars, and the tempo as a share of the song's own.
function loopTag(g, songT) {
  const pct = b => Math.round(b / g.chart.bpm * 100) + '%';
  const now = chartPos(g, Math.max(0, songT)).rate * g.chart.bpm, to = g.tempoTo;
  const tempo = pct(now) + (to && Math.abs(to - now) > 0.01 ? ' › ' + pct(to) : '');
  const bd = g.conf.build ? (b => `Level ${b.i + 1}/${b.n} ${b.label} ${winDots(Math.min(BUILD_WINS, b.w0 < BUILD_WINS ? b.w0 + b.wins : b.wins))} · `)(g.conf.build) : '';
  if (g.conf.quick) return `${bd}⟲ ${g.from + 1}–${g.to} · ${tempo}`;
  if (bd) return bd + tempo;
  if (g.markA != null) return `⟲ ${g.markA + 1}– · ${tempo}`;
  if (to || g.conf.tempoShown || g.ramp) return tempo;
  return null;
}

// ---------- Ramp: a little faster every time round ----------
// With Ramp on (pause screen, or Settings, Play), a run that repeats goes up one 5% step at each repeat, written in
// before the run starts so each pass has one steady speed. It climbs to the song's own tempo and stays there; a run
// that starts at or above it climbs to the ceiling (130%).
function applyRamp(g) {
  g.ramp = false;
  if (!prefs.ramp || g.calib || g.listen || g.reps < 2 || (rd && rd.warm && g.chart === cur)) return;   // a warm-up keeps its tempo: it is timed
  g.ramp = true; g.ladder = false;
  const c = g.chart, own = clampBpm(c, c.bpm); let bpm = g.bpm;
  g.rampCap = bpm < own - 0.01 ? own : tempoRange(c).hi;
  for (let r = 1; r < g.reps; r++) {
    const next = Math.min(g.rampCap, tempoStep(c, bpm, 1));
    if (next > bpm + 0.01) { retime(g, g.passT[r], bpm / next); bpm = next; }
  }
}
// Resume after the tempo slider or the Ramp button changed something: the run starts again (a loop from its top,
// a song from the bar it was paused in) with the new choice. Returns true when it did.
function resumeAnew(g) {
  if (g.calib || g.listen) return false;
  const pick = g.tempoPick && Math.abs(g.tempoPick - curTempo(g)) > 0.01 ? g.tempoPick : 0;
  const rampChange = g.reps > 1 && !!prefs.ramp !== !!g.ramp;
  if (!pick && !rampChange) return false;
  const bpm = pick || (g.ramp ? g.bpm : curTempo(g));
  if (g.conf.quick) quickLoop(g, g.from, g.to, bpm);
  else if (g.reps > 1) startGame({ again: Object.assign({}, g.conf, { bpm }) });
  else startGame({ again: Object.assign({}, g.conf, { from: g.pauseT > 0 ? barNoAt(g, g.pauseT).bar : g.from, bpm, mode: 'practice', tempoShown: true }) });
  return true;
}
// ---------- Tempo slider (pause screen): 40% to 130% of the song's tempo, in 5% steps ----------
function tempoDraw(g) {
  const ok = !g.calib && !g.listen; $('tempoBar').hidden = !ok; if (!ok) return;
  const bpm = g.tempoPick || curTempo(g), pct = Math.round(bpm / g.chart.bpm * 100), x = Math.max(0, Math.min(1, (pct - 40) / 90)) * 100 + '%';
  $('tempoFill').style.width = x; $('tempoKnob').style.left = x; $('tempoLbl').textContent = `Tempo ${pct}% · ${Math.round(bpm)} BPM`;
}
{
  const tr = $('tempoTrack'); let drag = false;
  const at = e => { const g = game; if (!g || !g.paused) return; const r = tr.getBoundingClientRect(), pct = 40 + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 90;
    g.tempoPick = clampBpm(g.chart, g.chart.bpm * Math.round(pct / 5) * 5 / 100); tempoDraw(g); };
  tr.addEventListener('pointerdown', e => { e.preventDefault(); drag = true; tr.setPointerCapture(e.pointerId); at(e); });
  tr.addEventListener('pointermove', e => { if (drag) at(e); });
  const end = () => { drag = false; }; tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
}

// ---------- Build-up: levels ----------
// The song's sections are the parts (a song without sections is cut into four-bar parts; a part of under two bars or
// fewer than four notes joins the next). Each level is one part, or a group of parts played together, and the levels
// always go: learn two parts, then play those two together; learn two more, then play them together; and so on. With
// an odd number of parts the first group is three (A, B, C, then A+B+C). Last comes the whole song, unless the last
// group already was the whole song.
// A level loops until it has been beaten BUILD_WINS times: one time round at BUILD_BEAT% or better (with Ramp on,
// only once the ramp has reached the song's own tempo) is one win. Wins count across runs and are kept for each song,
// with each level's high score (the best single time round, in points). A level opens only once the one before is
// beaten three times. The third win ends the run on Results, which offers the next level.
const BUILD_BEAT = 90, BUILD_WINS = 3;
function buildParts(c) {
  let cuts = c.sections.length > 1 ? c.sections.map(s => s.bar).filter((b, i, a) => b > 0 && b < c.bars && a.indexOf(b) === i) : [];
  if (!cuts.length) for (let b = 4; b < c.bars; b += 4) cuts.push(b);
  cuts = [0, ...cuts.sort((a, b) => a - b), c.bars];
  const count = (a, b) => c.notes.filter(n => !n.grace && n.p >= a * c.pulses - 1e-6 && n.p < b * c.pulses - 1e-6).length;
  const thin = (a, b) => b - a < 2 || count(a, b) < 4;
  for (let i = 0; i < cuts.length - 1 && cuts.length > 2;) { if (thin(cuts[i], cuts[i + 1])) cuts.splice(i + 1 < cuts.length - 1 ? i + 1 : i, 1); else i++; }
  return cuts;
}
const partLetter = i => i < 26 ? String.fromCharCode(65 + i) : 'P' + (i + 1);
// The levels of a song: { from, to (bars), lo, hi (parts lo..hi-1), whole, label, name }.
function buildSteps(c) {
  const cuts = buildParts(c), n = cuts.length - 1, out = [];
  const secName = bar => c.sections.length > 1 ? clipWords(c.sections[Math.max(0, sectionAt(c, bar))].name, 3) : `Bars ${bar + 1}–`;
  const add = (lo, hi) => {
    const from = cuts[lo], to = cuts[hi], whole = from === 0 && to === c.bars;
    const label = whole && hi - lo > 1 && (lo > 0 || hi < n || out.length) ? 'Whole song' : hi - lo === 1 ? partLetter(lo) : Array.from({ length: hi - lo }, (_, k) => partLetter(lo + k)).join('+');
    const name = hi - lo === 1 ? (c.sections.length > 1 ? secName(from) : `Bars ${from + 1}–${to}`) : whole ? 'Whole song' : 'Together';
    out.push({ from, to, lo, hi, whole, label, name });
  };
  let lo = 0;
  const first = n % 2 && n >= 3 ? 3 : Math.min(2, n);
  for (let size = first; lo < n; size = Math.min(2, n - lo)) {
    for (let k = 0; k < size; k++) add(lo + k, lo + k + 1);
    if (size > 1) add(lo, lo + size);
    lo += size;
  }
  if (!out[out.length - 1].whole) add(0, n);
  return out;
}
// What is kept for a song's levels. A chart edited so that its levels change starts its levels again.
function buildRec(c) {
  const st = buildSteps(c), sig = st.map(s => s.from + '-' + s.to).join(',');
  if (!prefs.lvBy) prefs.lvBy = {};
  let r = prefs.lvBy[c.id];
  if (!r || r.sig !== sig) r = prefs.lvBy[c.id] = { sig, w: st.map(() => 0), hi: st.map(() => 0), hp: st.map(() => 0), at: 0 };
  return { st, r };
}
const buildOpen = (r, i) => i === 0 || (r.w[i - 1] || 0) >= BUILD_WINS;
// The last level that is open: every level up to it is open too.
const buildTop = (st, r) => { let i = 0; while (i + 1 < st.length && buildOpen(r, i + 1)) i++; return i; };
const buildAt = c => { const { st, r } = buildRec(c); return Math.max(0, Math.min(buildTop(st, r), r.at | 0)); };
const winDots = w => '●'.repeat(Math.min(BUILD_WINS, w)) + '○'.repeat(Math.max(0, BUILD_WINS - w));
function buildGo(chart, i, bpm) {
  const { st, r } = buildRec(chart), n = st.length;
  i = Math.max(0, Math.min(buildTop(st, r), i | 0));
  r.at = i; savePrefs();
  const s = st[i], base = { from: 0, to: chart.bars, reps: 1, bpm, mode: 'practice', rangeName: 'all' };
  const build = { i, n, label: s.label, name: s.name, w0: r.w[i] || 0, wins: 0 };
  const run = buildRun(chart, { from: s.from, to: s.to, repeats: 1, bpm }), reps = quickReps(chart, bpm, Math.max(1, run.end));
  startGame({ again: { from: s.from, to: s.to, reps, bpm, mode: 'practice', rangeName: 'Level ' + (i + 1), quick: true, base, build } });
}
// Score of one time round of a loop: the points its notes earned.
const passPoints = (g, r) => g.notes.reduce((a, n) => a + (n.rep === r && n.pts ? n.pts : 0), 0);
function buildBeaten(g, r) {
  if (!g.conf.build || !g.conf.quick) return false;
  if (!g.notes.some(n => n.rep === r && !n.grace) || passStats(g)[r] < BUILD_BEAT) return false;
  const own = clampBpm(g.chart, g.chart.bpm);
  return !g.ramp || g.bpm >= own - 0.01 || chartPos(g, g.passT[r] + 1).rate * g.chart.bpm >= own - 0.05;
}
// A time round of a level is settled: its score may be a new high score, and a win counts. Returns true when the
// level is cleared by this run (its third win, or for a level already cleared, three more wins), so the run ends.
function buildPass(g, r) {
  const b = g.conf.build; if (!b || !g.conf.quick || !g.notes.some(n => n.rep === r && !n.grace)) return false;
  const { st, r: rec } = buildRec(g.chart); if (!st[b.i] || st[b.i].from !== g.from || st[b.i].to !== g.to) return false;
  const pts = passPoints(g, r), pct = passStats(g)[r];
  if (pts > (rec.hi[b.i] || 0)) { rec.hi[b.i] = pts; b.newHigh = pts; }
  if (pct > (rec.hp[b.i] || 0)) rec.hp[b.i] = pct;
  b.bestPass = Math.max(b.bestPass || 0, pts);
  if (buildBeaten(g, r)) { rec.w[b.i] = (rec.w[b.i] || 0) + 1; b.wins++; g.dirty = true; }
  savePrefs();
  return b.wins > 0 && (b.w0 < BUILD_WINS ? b.w0 + b.wins >= BUILD_WINS : b.wins >= BUILD_WINS);
}

// ---------- Loop sliders (pause screen) ----------
// A strip of the whole song, one step per bar, with a start and an end handle. The mouse drags a handle (or clicks
// the strip to bring the nearer one there). Pads and keys: choose Loop, move the start bar by bar, Select, move the
// end, Select, and the loop starts. g.lp: a the first bar, b the bar after the last, edit the handle being moved.
let viaClick = false;
const lpSame = g => !!g.conf.quick && (!g.lp || (g.lp.a === g.from && g.lp.b === g.to && !g.lp.edit));
function lpInit(g) {
  if (g.lp) return;
  if (g.conf.quick) { g.lp = { a: g.from, b: g.to, edit: null }; return; }
  const bar = barNoAt(g, g.pauseT).bar, a = g.markA != null && g.markA <= bar ? g.markA : Math.max(0, bar - 1);
  g.lp = { a, b: bar + 1, edit: null };
}
function lpShow(g) {
  const box = $('loopBar'), ok = !g.calib && !g.listen && g.chart.bars > 1;
  box.hidden = !ok; if (!ok) return;
  lpInit(g);
  const n = g.chart.bars, tr = $('loopTrack'), pc = b => (b / n * 100) + '%';
  for (const x of [...tr.querySelectorAll('.tick')]) x.remove();
  for (const s of g.chart.sections) if (s.bar > 0) { const t = document.createElement('i'); t.className = 'tick'; t.style.left = pc(s.bar); tr.insertBefore(t, tr.firstChild); }
  $('loopHere').style.left = pc(barNoAt(g, g.pauseT).bar + Math.min(1, barNoAt(g, g.pauseT).into / Math.max(1, Math.round(g.chart.pulses))));
  lpDraw(g);
}
function lpDraw(g) {
  const n = g.chart.bars, L = g.lp, pc = b => (b / n * 100) + '%';
  $('loopFill').style.left = pc(L.a); $('loopFill').style.width = pc(L.b - L.a);
  $('loopA').style.left = pc(L.a); $('loopB').style.left = pc(L.b);
  $('loopA').classList.toggle('on', L.edit === 'a'); $('loopB').classList.toggle('on', L.edit === 'b');
  const sec = g.chart.sections.length > 1 ? g.chart.sections[sectionAt(g.chart, L.edit === 'b' ? L.b - 1 : L.a)] : null;
  $('loopLbl').textContent = `⟲ ${L.a + 1}–${L.b}` + (sec ? ' · ' + clipWords(sec.name, 3) : '');
}
// Moves one handle to a bar line; the other gives way so the loop is always at least one bar.
function lpSet(g, which, v) {
  const n = g.chart.bars, L = g.lp;
  if (which === 'a') { L.a = Math.max(0, Math.min(n - 1, v)); if (L.b <= L.a) L.b = L.a + 1; }
  else { L.b = Math.max(1, Math.min(n, v)); if (L.a >= L.b) L.a = L.b - 1; }
  lpDraw(g);
  // The Loop button's words follow the handles (Loop off only while they sit on the loop being played).
  const i = PAUSE_ACTS.indexOf('Loop'), d = $('pauseActs').children[i]; if (d) d.textContent = pauseWord(g, 'Loop');
}
function lpGo(g) { const L = g.lp || {}; if (L.a == null) return loopFrom(g, g.pauseT, false); quickLoop(g, L.a, L.b, g.tempoPick || curTempo(g)); }
// Pads and keys while a handle is being moved. Returns true when the input was used.
function lpNav(g, a, d) {
  const L = g.lp; if (!L || !L.edit) return false;
  if (a === 'move') lpSet(g, L.edit, (L.edit === 'a' ? L.a : L.b) + d);
  else if (a === 'select') { if (L.edit === 'a') { L.edit = 'b'; lpDraw(g); } else { L.edit = null; lpGo(g); } }
  else if (a === 'back') { if (L.edit === 'b') L.edit = 'a'; else L.edit = null; lpDraw(g); }
  return true;
}
{
  const tr = $('loopTrack'); let drag = null;
  const barAtX = x => { const r = tr.getBoundingClientRect(); return Math.round((x - r.left) / r.width * game.chart.bars); };
  tr.addEventListener('pointerdown', e => {
    const g = game; if (!g || !g.paused || !g.lp) return;
    e.preventDefault();
    const v = barAtX(e.clientX);
    drag = e.target.id === 'loopA' ? 'a' : e.target.id === 'loopB' ? 'b' : Math.abs(v - g.lp.a) <= Math.abs(v - g.lp.b) ? 'a' : 'b';
    g.lp.edit = null; tr.setPointerCapture(e.pointerId); lpSet(g, drag, v);
  });
  tr.addEventListener('pointermove', e => { const g = game; if (drag && g && g.paused && g.lp) lpSet(g, drag, barAtX(e.clientX)); });
  const end = () => { drag = null; };
  tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
}

function pauseAct(i) {
  const g = game;
  if (!g || !g.paused) return;
  const name = PAUSE_ACTS[i];
  if (name === 'Resume') return resumeGame();
  if (name === 'Quit') return go(g.chart.kid ? 'kids' : g.calib ? 'settings' : 'ready', { keep: true });
  if (name === 'Ramp') { prefs.ramp = !prefs.ramp; savePrefs(); return showPause(true); }
  if (name === 'Next') { if (!nextOpen(g)) return; buildPrep(cur, g.conf.build.i + 1); return buildGo(g.chart, g.conf.build.i + 1, g.conf.bpm); }
  // Click goes round: off, on the beat (×1), then each beat split in 2, 3 or 4.
  if (name === 'Click') {
    if (!prefs.click) { prefs.click = true; prefs.clickDiv = 1; } else if (clickDiv() < 4) prefs.clickDiv = clickDiv() + 1; else prefs.click = false;
    savePrefs(); return showPause(true);
  }
  if (name === 'Loop') {
    // Chosen with a pad or a key: the start handle, then the end handle, are moved bar by bar, then the loop starts.
    // Clicked with the mouse (the handles have been dragged already, or are fine as they are): it starts at once.
    if (lpSame(g)) return loopOff(g);
    if (!viaClick && g.lp && !g.lp.edit) { g.lp.edit = 'a'; return showPause(true); }
    return lpGo(g);
  }
  const conf = Object.assign({}, g.conf), chart = g.chart, calib = g.calib;
  if (name === 'Restart' && g.tempoPick) conf.bpm = g.tempoPick;
  if (name === 'Slower' || name === 'Faster') {
    const d = name === 'Slower' ? -1 : 1;
    conf.bpm = conf.quick ? tempoStep(chart, g.tempoPick || curTempo(g), d) : clampBpm(chart, (g.tempoPick || curTempo(g)) + d * 5); conf.mode = 'practice';
    if (!calib && !conf.quick && (chart === cur || chart.fillOf === cur.id)) { rd.bpm = conf.bpm; rd.mode = 'practice'; rememberReady(); }
  }
  startGame(calib ? { chart, calib: true, again: conf } : { again: conf, listen: g.listen });
}
function showPause(on) {
  const g = game;
  $('pause').hidden = !on;
  $('play').classList.toggle('paused', !!on);
  if (on && g) {
    pauseList(g);
    $('pauseLine').textContent = g.why === 'unplug' ? 'Kit unplugged. Plug it in again.' : g.why === 'hidden' ? 'Paused while the game was out of sight' : 'Paused';
    lpShow(g); clickVolDraw(); tempoDraw(g);
    const box = $('pauseActs'); box.innerHTML = '';
    PAUSE_ACTS.forEach((name, i) => {
      const d = document.createElement('div');
      d.className = 'f act' + (i === g.menu ? ' focus' : '');
      d.textContent = pauseWord(g, name);
      d.onclick = () => { g.menu = i; viaClick = !viaPad; try { pauseAct(i); } finally { viaClick = false; } };
      box.appendChild(d);
    });
  }
  if (screen === 'play') drawLegend();
}

// ---------- The player's own level ----------
// How hard a hit reads depends on the module's sensitivity and on the player, so volume is not judged against the
// written numbers. For each drum (and each special sound) the game keeps how far the player's hits usually sit from
// the written ones (prefs.lvl: b the difference, n how many hits it rests on) and judges against written + b.
// The level is fixed for the length of a song, so playing a verse and a chorus alike still shows, and it is updated
// from the whole song when the song ends. A drum with no level yet uses the song so far, after its first four hits.
const LVL_MIN = 4, LVL_CAP = 64;
const lvlKey = n => n.art === 'xstick' || n.art === 'open' || n.art === 'bell' ? n.pad + ':' + n.art : n.pad;
function runLevel(g, key) {
  let l = g.lvl[key];
  if (!l) { const p = (prefs.lvl || {})[key]; l = g.lvl[key] = { b: p && p.n >= LVL_MIN ? p.b : 0, known: !!(p && p.n >= LVL_MIN), sum: 0, m: 0, ds: [] }; }
  return l;
}
// The usual distance is the middle value (the median), not the average: a few hits far too loud or too soft are the
// thing being judged and must not drag the level towards themselves.
const middle = a => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
const aimOf = (g, n) => Math.max(20, Math.min(127, Math.round(n.v + runLevel(g, lvlKey(n)).b)));
// A drum that had no level when the song began was judged on the song so far, which is rough for its first hits.
// When the song ends those hits are judged again against the level of the whole song, so Results is even-handed.
function settleLevels(g) {
  if (g.calib || !g.dynTol) return;
  for (const n of g.notes) {
    if (n.grace || n.off == null || n.vel == null) continue;
    const l = g.lvl[lvlKey(n)];
    if (!l || l.known || l.m < LVL_MIN) continue;
    n.aim = aimOf(g, n);
    const d = n.vel - n.aim, dyn = d > g.dynTol ? 'loud' : d < -g.dynTol ? 'soft' : 'ok';
    if (dyn === n.dyn) continue;
    const pts = Math.round(POINTS[n.judged] * multiplier((n.sb || 0) + 1) * (dyn === 'ok' ? 1 : 0.6) * (n.artOk === false ? 0.5 : 1));
    g.score += pts - (n.pts || 0); n.pts = pts; n.dyn = dyn;
  }
}
function keepLevels(g) {
  if (g.calib) return;
  if (!prefs.lvl) prefs.lvl = {};
  let any = false;
  for (const key in g.lvl) {
    const l = g.lvl[key];
    if (!l.m) continue;
    const p = prefs.lvl[key] || (prefs.lvl[key] = { b: 0, n: 0 });
    p.b = Math.round((p.b + (middle(l.ds) - p.b) * l.m / (p.n + l.m)) * 10) / 10;
    p.n = Math.min(p.n + l.m, LVL_CAP);
    any = true;
  }
  if (any) savePrefs();
}

window.addEventListener('drumhit', e => {
  const g = game;
  if (!g || g.paused) return;
  const { pad, art, velocity, time } = e.detail;
  if (!pad) return;
  if (g.listen) { g.flashes[pad] = performance.now(); return; }   // nothing is scored while listening
  const t = time - g.start - g.lat;
  let best = null;
  for (let i = g.missPtr; i < g.notes.length; i++) {
    const n = g.notes[i];
    if (n.t - t > WIN.ok) break;
    if (n.judged || n.pad !== pad) continue;
    const a = Math.abs(n.t - t);
    if (a <= WIN.ok && (!best || a < Math.abs(best.t - t))) best = n;
  }
  g.flashes[pad] = performance.now();
  g.level = g.levelAt && performance.now() - g.levelAt < 1500 ? g.level * 0.55 + velocity * 0.45 : velocity;
  g.levelAt = performance.now();
  if (!best) {
    // A second stroke on the same pad within 40 ms of a scored hit is a double trigger (pad crosstalk or a buzz), not an extra hit.
    const last = g.lastHitT && g.lastHitT[pad];
    if (last != null && Math.abs(t - last) < 40) { g.dbl = (g.dbl || 0) + 1; return; }
    g.extra++; (g.extraT || (g.extraT = [])).push(t);
    // Past the allowance, an extra hit costs points and ends the streak, like a miss.
    if (!g.calib && !g.chart.kid && g.extra > extraAllow(g.notes.filter(n => !n.grace).length)) { g.score = Math.max(0, g.score - 20); g.streak = 0; g.dirty = true; }
    return;
  }
  (g.lastHitT || (g.lastHitT = {}))[pad] = t;
  const off = t - best.t, a = Math.abs(off);
  const grade = a <= WIN.perfect ? 'perfect' : a <= WIN.good ? 'good' : 'ok';
  best.judged = grade; best.off = off; best.vel = velocity;
  const special = x => x === 'xstick' || x === 'open' || x === 'bell';
  if (special(best.art)) best.artOk = art === best.art; else if (special(art)) best.artOk = false;
  let dyn = 'ok';
  if (!best.grace && !g.calib) {
    const l = runLevel(g, lvlKey(best));
    best.aim = aimOf(g, best);
    if (g.dynTol) { const d = velocity - best.aim; dyn = d > g.dynTol ? 'loud' : d < -g.dynTol ? 'soft' : 'ok'; }
    // Only a hit that surely belongs to its note teaches the level: on time, and with no other note for the same
    // drum (a grace note, a double) close enough for the hit to have been meant for that one instead.
    if (grade !== 'ok' && !g.notes.some(x => x !== best && x.pad === best.pad && Math.abs(x.t - best.t) < 150)) {
      l.sum += velocity - best.v; l.m++; l.ds.push(velocity - best.v); best.lv = true;
      if (!l.known && l.m >= LVL_MIN) l.b = middle(l.ds);
    }
  }
  best.dyn = dyn;
  best.sb = g.streak; best.bb = g.best; best.js = g.jseq = (g.jseq || 0) + 1;
  const before = multiplier(g.streak);
  g.streak++; g.best = Math.max(g.best, g.streak);
  best.pts = Math.round(POINTS[grade] * multiplier(g.streak) * (dyn === 'ok' ? 1 : 0.6) * (best.artOk === false ? 0.5 : 1));
  g.score += best.pts;
  // The effect is born here and drawn on the next frame, at the hit line of the pad's lane.
  addFx(g, { pad, grade, dyn, off, at: performance.now(), born: g.frameNo, n: best });
  if (!prefs.fxLow) {
    if (grade === 'perfect') spawnParts(g, pad, 6);
    if (multiplier(g.streak) > before) { g.shakeAt = performance.now(); g.shakes++; for (const id of LANES) spawnParts(g, id, 3); }
  }
  g.dirty = true;
});

// ---------- The heads-up display: score, streak, multiplier, section name, star progress ----------
// These are the only words on screen while notes are running (in loop mode the pass number and each pass's accuracy
// are added). Stars and meters are drawn shapes, not text.
const hudLast = {};
function setText(id, v) { if (hudLast[id] !== v) { hudLast[id] = v; $(id).textContent = v; } }
function liveStars(g) {
  // The same sum the Results screen uses, with notes not reached yet counted as not hit: so the meter fills as the
  // song goes and ends on the star count Results shows.
  const sum = summarize(g.notes, g.dynTol > 0, effExtra(g)), lit = starsFor(sum.eff);
  const steps = [0, 65, 80, 92, 98, 100];
  const done = g.missPtr >= g.notes.length;
  const part = lit >= 5 || done ? 0 : Math.max(0, Math.min(1, (sum.eff - steps[lit - 1]) / (steps[lit] - steps[lit - 1])));
  return { lit, part, eff: sum.eff };
}
const passExtra = (g, r) => g.passT && g.passT.length > r ? extraBetween(g, g.passT[r], r + 1 < g.passT.length ? g.passT[r + 1] : Infinity) : 0;
function passStats(g) {
  const out = [];
  for (let r = 0; r < g.reps; r++) out.push({ n: 0, hit: 0 });
  for (const n of g.notes) if (!n.grace) { const p = out[n.rep]; p.n++; if (n.judged && n.judged !== 'miss') p.hit += n.artOk === false ? 0.5 : 1; }
  out.forEach((p, r) => { p.hit = Math.max(0, p.hit - 0.5 * Math.max(0, passExtra(g, r) - extraAllow(p.n))); });
  // Rounded down, so the figure shown is never more than was played: 18 of 19 reads 94%, and the tempo ladder
  // (95% or better) goes by the same figure.
  return out.map(p => p.n ? Math.floor(p.hit * 100 / p.n + 1e-9) : 0);
}
// Stars for each pass of a loop, worked out like the stars of a whole run.
function passStarList(g) {
  const out = [];
  for (let r = 0; r < g.reps; r++) out.push(starsFor(summarize(g.notes.filter(n => n.rep === r), g.dynTol > 0, passExtra(g, r)).eff));
  return out;
}
const starRow = (n, label) => `<span class="ps" role="img" aria-label="${label}: ${n} of 5 stars" data-stars="${n}">` + [1, 2, 3, 4, 5].map(i => `<u${i <= n ? ' class="on"' : ''}></u>`).join('') + '</span>';
function passStars(list) {
  const key = list.join('');
  if (hudLast.ps === key) return;
  hudLast.ps = key;
  $('passStars').innerHTML = list.map((n, r) => starRow(n, 'Pass ' + (r + 1))).join('');
}
// A quick loop has no end to fill stars towards: it shows the time round and how each recent pass went.
function quickHud(g) {
  if (hudLast.st !== 'off') { hudLast.st = 'off'; $('starMeter').hidden = true; }
  const songT = (g.paused || performance.now()) - g.start, pcts = passStats(g);
  const curPass = Math.max(0, g.passT.filter(t => t <= songT).length - 1);
  for (let r = 0; r < g.reps; r++) g.passPct[r] = g.passDone[r] ? pcts[r] : null;
  setText('passTag', '×' + (curPass + 1) + g.passPct.filter(x => x != null).slice(-8).map(x => ' ' + x + '%').join(''));
  passStars(passStarList(g).filter((x, r) => g.passDone[r]).slice(-8));
}
function updateHud() {
  const g = game;
  const streak = g ? g.streak : 0, m = multiplier(streak);
  setText('score', g ? g.score.toLocaleString() : '0');
  setText('streak', String(streak));
  setText('mult', 'x' + m);
  const fill = m >= 4 ? 10 : streak % 10;
  if (hudLast.mm !== fill) { hudLast.mm = fill; const el = $('multMeter'); el.setAttribute('aria-valuenow', fill); el.firstElementChild.style.width = fill * 10 + '%'; }
  if (!g || g.calib || g.listen || g.conf.quick) { if (g && g.conf.quick) { quickHud(g); return; } if (hudLast.st !== 'off') { hudLast.st = 'off'; $('starMeter').hidden = true; } setText('passTag', g && g.listen ? 'Listen' : ''); passStars([]); return; }
  const st = liveStars(g), key = st.lit + ':' + Math.round(st.part * 50);
  if (hudLast.st !== key) {
    hudLast.st = key;
    const el = $('starMeter'); el.hidden = false; el.setAttribute('aria-valuenow', st.lit); el.dataset.part = st.part.toFixed(2);
    [...el.children].forEach((x, i) => { x.firstElementChild.style.width = (i < st.lit ? 100 : i === st.lit ? Math.round(st.part * 100) : 0) + '%'; });
  }
  let pass = '';
  if (g.reps > 1) {
    const songT = (g.paused || performance.now()) - g.start, pcts = passStats(g);
    const curPass = Math.max(0, Math.min(g.reps - 1, g.passT.filter(t => t <= Math.max(songT, songT < g.countTo ? g.countTo : songT)).length - 1));
    for (let r = 0; r < g.reps; r++) g.passPct[r] = g.passDone[r] ? pcts[r] : null;
    pass = `${curPass + 1}/${g.reps}` + g.passPct.filter(x => x != null).slice(-8).map(x => ' ' + x + '%').join('');   // the last eight passes at most
  }
  setText('passTag', pass);
  passStars(g.reps > 1 ? passStarList(g).filter((x, r) => g.passDone[r]).slice(-8) : []);
}

// ---------- Drawing the highway ----------
// The highway is the middle of the barn stage: it runs from the back wall, a quarter of the way down the
// window, to the bottom edge, with the crowd on both sides. In perspective the far end is FAR of the near width, and a
// note's size follows the width of its lane where it is. Notes are drawn as blocks (drums) and stepped discs (cymbals).
const cv = $('highway'), cx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1;
const FAR = 0.46, LOOK = 1800;        // far width / near width; ms from the far end to the hit line at speed 1
let hwImg = null, hwKey = '';         // the highway's floor and lanes, drawn once per window size and view
function sizeCanvas() {
  dpr = window.devicePixelRatio || 1;
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  hwImg = null;
  placeLaneNames();
}
window.addEventListener('resize', () => { if (!$('play').hidden) { sizeCanvas(); if (game && game.paused) drawBoard(game.pauseT, game); } });
function geom() {
  const flat = !!prefs.flat, top = Math.round(H * 0.24), hitY = Math.round(H * 0.86);
  const near = Math.min(W * 0.74, H * 1.45), far = flat ? 1 : FAR;
  const wAt = flat ? () => near * 0.86 : y => near * (far + (1 - far) * (y - top) / (H - top));
  const xAt = (i, y) => W / 2 + (i / LANES.length - 0.5) * wAt(y);
  const look = LOOK / prefs.speed;
  // In perspective the lanes meet at vY, above the window; a note look ms ahead is at the far end of the highway.
  const vY = top - far / (1 - far) * (H - top), k = (hitY - vY) / (top - vY) - 1;
  // Height of a note above the hit line for a time ahead (ms), and the scale of things drawn there.
  const yOf = flat ? dt => hitY - dt / look * (hitY - top) : dt => { const d = 1 + k * dt / look; return d <= 0.05 ? 1e9 : vY + (hitY - vY) / d; };
  const sOf = y => wAt(y) / wAt(hitY);
  return { top, hitY, wAt, xAt, yOf, sOf, vY, k, lwHit: wAt(hitY) / LANES.length, unit: H * 0.015 };
}
// Lane names sit on coloured plaques under the hit line, all the time (as on a real game's highway); the kick has its
// own small plaque on its bar.
function placeLaneNames() {
  const box = $('laneNames'), G = geom();
  if (box.children.length !== LANES.length) box.innerHTML = LANES.map(id => `<span style="--c:var(--${id})">${padInfo(id).name}</span>`).join('');
  // In the 3D view the plates sit in front of the home plates and the kick's lane (9-hw3d.js); flat, just under the hit line.
  const at = dz => G.vY + (G.hitY - G.vY) / (1 - dz / HW3_Z0), plY = prefs.flat ? G.hitY + G.unit * 2.3 : at(0.5), kY = prefs.flat ? G.hitY + G.unit * 1.5 : at(0.36);
  LANES.forEach((id, i) => { const el = box.children[i]; el.style.left = (G.xAt(i + 0.5, G.hitY) / W * 100) + '%'; el.style.top = plY + 'px'; });
  let k = $('kickTag');
  if (!k) { k = document.createElement('div'); k.id = 'kickTag'; k.textContent = 'Kick'; $('play').insertBefore(k, $('laneNames').nextSibling); }
  k.style.top = kY + 'px';
}
const quad = (x1, y1, x2, y2, x3, y3, x4, y4) => { cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.lineTo(x3, y3); cx.lineTo(x4, y4); cx.closePath(); };
// Lighter (k > 0) or darker (k < 0) shade of a #rrggbb colour.
function shade(hex, k) {
  const n = parseInt(String(hex).trim().slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  if (k >= 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
// The outline of a cymbal: a disc built of five stacked slices, like a disc made of blocks.
const DISC = [0.5, 0.86, 1, 0.86, 0.5];
function discPath(x, y, hw, hh) {
  const rh = hh * 2 / DISC.length, y0 = y - hh;
  cx.beginPath(); cx.moveTo(x - hw * DISC[0], y0);
  for (let j = 0; j < DISC.length; j++) { cx.lineTo(x + hw * DISC[j], y0 + j * rh); cx.lineTo(x + hw * DISC[j], y0 + (j + 1) * rh); }
  for (let j = DISC.length - 1; j >= 0; j--) { cx.lineTo(x - hw * DISC[j], y0 + (j + 1) * rh); cx.lineTo(x - hw * DISC[j], y0 + j * rh); }
  cx.closePath();
}
// The outline of a drum note: a block with its corners stepped in by one voxel.
// A round drum seen from a little above: a coloured shell between two ellipses, its head the top ellipse.
function drumPath(x, y, hw, hh) {
  const ry = hh * 0.42, top = y - hh + ry, bot = y + hh - ry;
  cx.beginPath(); cx.moveTo(x - hw, top); cx.lineTo(x - hw, bot); cx.ellipse(x, bot, hw, ry, 0, Math.PI, 0, true);
  cx.lineTo(x + hw, top); cx.ellipse(x, top, hw, ry, 0, 0, Math.PI, true); cx.closePath();
}
function drumHead(x, y, hw, hh) { const ry = hh * 0.42; cx.beginPath(); cx.ellipse(x, y - hh + ry, hw * 0.98, ry * 0.98, 0, 0, Math.PI * 2); }
function blockPath(x, y, hw, hh, p) {
  cx.beginPath(); cx.moveTo(x - hw + p, y - hh); cx.lineTo(x + hw - p, y - hh); cx.lineTo(x + hw - p, y - hh + p); cx.lineTo(x + hw, y - hh + p);
  cx.lineTo(x + hw, y + hh - p); cx.lineTo(x + hw - p, y + hh - p); cx.lineTo(x + hw - p, y + hh); cx.lineTo(x - hw + p, y + hh); cx.lineTo(x - hw + p, y + hh - p);
  cx.lineTo(x - hw, y + hh - p); cx.lineTo(x - hw, y - hh + p); cx.lineTo(x - hw + p, y - hh + p); cx.closePath();
}
// One note. Every kind is told apart by shape, size or fill, never by a letter:
// accent larger with a white edge (also on hollow notes and the pedal bar), ghost small and faint, cross-stick a hollow
// block with a cross, open hi-hat a hollow disc, ride bell a disc with a white bell, grace note a small note at the left
// of the lane, buzz a block with a zigzag, hi-hat pedal a short thin bar, left and right hand a white wedge at that end.
// A drum is a block with a lit top face and a dark front face; a cymbal is a stepped disc with a bell on top.
// `tint` draws the note in another colour (orange for early or late, red for a miss); `lit` makes it glow.
function gem(n, x, y, lw, u, tint, lit) {
  const color = tint || cssColor(n.pad === 'hhpedal' ? 'hihat' : n.pad);
  const ghost = !n.grace && n.v < 55, accent = !n.grace && n.v > 108;
  const k = n.grace ? 0.45 : ghost ? 0.62 : accent ? 1.18 : 1;
  const hollow = n.art === 'open' || n.art === 'xstick';
  const hh = u * k;                               // half height
  const hi = shade(color, lit ? 0.6 : 0.35), lo = shade(color, lit ? -0.1 : -0.5), face = lit ? shade(color, 0.3) : color;
  cx.fillStyle = face; cx.strokeStyle = color; cx.lineWidth = Math.max(1.5, u * 0.16);
  const a0 = cx.globalAlpha;
  if (ghost) cx.globalAlpha = a0 * 0.6;
  if (n.pad === 'hhpedal') {
    const ph = u * (accent ? 0.2 : 0.12), pw = lw * (accent ? 0.2 : 0.16);
    cx.fillRect(x - pw, y - ph, pw * 2, ph * 2);
    cx.fillStyle = lo; cx.fillRect(x - pw, y + ph * 0.3, pw * 2, ph * 0.7);
    if (accent) { cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(1.5, u * 0.1); cx.strokeRect(x - pw, y - ph, pw * 2, ph * 2); }
    cx.globalAlpha = a0; return;
  }
  // A hollow note (open hi-hat, cross-stick) that is accented gets the same white edge as any accent, outside its coloured outline.
  const edge = () => { if (hollow) { if (accent) { const w = cx.lineWidth; cx.lineWidth = w * 2.6; cx.strokeStyle = '#fff'; cx.stroke(); cx.lineWidth = w; cx.strokeStyle = color; } cx.globalAlpha *= 0.2; cx.fill(); cx.globalAlpha /= 0.2; cx.stroke(); } else cx.fill(); };
  if (n.grace) x -= lw * 0.3;
  let hw;
  const p = Math.max(1, hh * 0.3);                // one voxel
  if (padInfo(n.pad).cym) {
    hw = lw * 0.4 * (n.grace ? 0.5 : k < 1 ? 0.7 : 1);
    discPath(x, y, hw, hh * 0.9);
    edge();
    if (!hollow) {
      // Shading: the lower slices are the disc's dark edge, the top slice its lit face.
      const rh = hh * 1.8 / DISC.length, y0 = y - hh * 0.9;
      cx.fillStyle = lo; cx.fillRect(x - hw * DISC[3], y0 + rh * 3, hw * DISC[3] * 2, rh); cx.fillRect(x - hw * DISC[4], y0 + rh * 4, hw * DISC[4] * 2, rh);
      cx.fillStyle = hi; cx.fillRect(x - hw * DISC[1] + p, y0 + rh, hw * DISC[1] * 2 - p * 2, rh * 0.7);
    }
    if (accent && !hollow) { discPath(x, y, hw, hh * 0.9); cx.strokeStyle = '#fff'; cx.stroke(); }
    if (n.art === 'bell') { cx.fillStyle = '#fff'; cx.fillRect(x - hh * 0.5, y - hh * 0.95, hh, hh * 0.9); }
    else if (!hollow) { cx.fillStyle = hi; cx.fillRect(x - hh * 0.25, y - hh * 1.05, hh * 0.5, hh * 0.45); }
  } else {
    hw = lw * 0.4 * (n.grace ? 0.5 : k < 1 ? 0.7 : 1);
    drumPath(x, y, hw, hh);
    edge();
    if (!hollow) {
      const ry = hh * 0.42, bot = y + hh - ry;
      cx.fillStyle = lo; cx.beginPath(); cx.ellipse(x, bot, hw, ry, 0, 0, Math.PI); cx.lineTo(x - hw, bot - ry * 0.5); cx.ellipse(x, bot - ry * 0.5, hw, ry, 0, Math.PI, 0, true); cx.closePath(); cx.fill();   // the shell's shaded lower edge
      // Tension lugs: small chrome posts down the shell's side.
      cx.fillStyle = '#c9ced8';
      for (const f of [-0.78, -0.3, 0.3, 0.78]) { const lx = x + hw * f, ly = y - hh + ry * (1 + 0.55 * Math.sqrt(1 - f * f)); cx.beginPath(); cx.roundRect(lx - hw * 0.045, ly + ry * 0.25, hw * 0.09, (bot - ly) * 0.62, hw * 0.04); cx.fill(); }
      cx.strokeStyle = '#b8bec9'; cx.lineWidth = Math.max(1, p * 0.55); cx.beginPath(); cx.ellipse(x, bot, hw, ry, 0, 0, Math.PI); cx.stroke();   // the bottom hoop
      drumHead(x, y, hw, hh); cx.fillStyle = tint ? shade(color, 0.25) : shade(color, lit ? 0.85 : 0.72); cx.fill();   // the head (an orange or red note keeps its colour)
      cx.strokeStyle = lit ? '#ffffff' : '#d9dbe2'; cx.lineWidth = Math.max(1.5, p * 0.8); cx.stroke();                // the chrome top hoop
      cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = Math.max(0.75, p * 0.25); cx.stroke();
      cx.strokeStyle = color; cx.lineWidth = Math.max(1.5, u * 0.16);
    }
    if (accent && !hollow) { drumPath(x, y, hw, hh); cx.strokeStyle = '#fff'; cx.stroke(); }
    if (n.art === 'xstick') { cx.beginPath(); cx.moveTo(x - hh, y - hh * 0.6); cx.lineTo(x + hh, y + hh * 0.6); cx.moveTo(x + hh, y - hh * 0.6); cx.lineTo(x - hh, y + hh * 0.6); cx.strokeStyle = '#fff'; cx.stroke(); }
    if (n.art === 'buzz') { cx.beginPath(); for (let j = 0; j <= 6; j++) cx.lineTo(x - hw * 0.6 + hw * 0.2 * j, y + (j % 2 ? -1 : 1) * hh * 0.45); cx.strokeStyle = '#fff'; cx.stroke(); }
  }
  if (n.hand && !n.grace) {
    const d = n.hand === 'L' ? -1 : 1, ex = x + d * hw;
    cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(ex + d * hh * 0.9, y); cx.lineTo(ex, y - hh * 0.7); cx.lineTo(ex, y + hh * 0.7); cx.closePath(); cx.fill();
  }
  cx.globalAlpha = a0;
}
// Every effect is also kept in a plain list for the length of the run, so a check can see when each was first drawn.
// The skin (crowd, judgement word) hears of each one too.
function addFx(g, f) { g.fx.push(f); if (g.fxAll.length < 20000) g.fxAll.push(f); if (typeof skinJudge === 'function') skinJudge(g, f); }
function spawnParts(g, pad, count) {
  if (g.parts.length > 120) return;
  g.partsMade += count;
  for (let j = 0; j < count; j++) g.parts.push({ pad, at: performance.now(), a: Math.random() * Math.PI - Math.PI, v: 0.5 + Math.random() });
}
function laneX(G, pad, y) { const i = LANES.indexOf(pad === 'hhpedal' ? 'hihat' : pad); return i < 0 ? W / 2 : G.xAt(i + 0.5, y); }
// What a judged hit looks like at the hit line. A hit on time lights the note up where it was struck (Perfect with a
// burst of gold rays, Good with a mint ring); early or late turns it orange inside an orange frame; a miss turns it red
// under a red cross. Too loud and too soft put an arrow on the note itself: up for too loud, down for too soft.
const FX_COL = { perfect: '#fff3b0', good: '#7cf7c9', ok: '#ffa53a', miss: '#ff3b3b' }, FX_LOUD = '#ff5ac8', FX_SOFT = '#bfe9ff';   // no arrow shares a pad's colour
function kickBarAt(G, y, h, col) { const x0 = G.xAt(0, y), x1 = G.xAt(LANES.length, y); cx.fillStyle = col; cx.fillRect(x0, y - h / 2, x1 - x0, h); }
function drawFx(G, g, now) {
  const u = G.unit;
  g.fx = g.fx.filter(f => now - f.at < 380);
  for (const f of g.fx) {
    const p = (now - f.at) / 380, x = laneX(G, f.pad, G.hitY), y = G.hitY, r = u * (1.2 + p * 1.6);
    if (f.first == null) f.first = g.frameNo;
    const fade = 1 - p * p, n = f.n || { pad: f.pad, v: 90 };
    // The struck note itself: lit and lifting a little (on time), orange (early or late) or red (missed).
    // (noNote: the grade mark alone, used by the rig to compare the marks.)
    if (f.dyn !== 'loud' && f.dyn !== 'soft' && !f.noNote) {
      cx.globalAlpha = fade * (f.grade === 'miss' ? 0.75 : 0.95);
      const on = f.grade === 'perfect' || f.grade === 'good', lift = on ? u * 0.8 * p : 0;
      if (on && f.pad !== 'kick') {   // a soft halo in the note's own colour
        const hc = cssColor(f.pad === 'hhpedal' ? 'hihat' : f.pad), rr = G.lwHit * 0.7;
        const gr = cx.createRadialGradient(x, y - lift, 0, x, y - lift, rr);
        gr.addColorStop(0, shade(hc, 0.5) + 'cc'); gr.addColorStop(1, hc + '00');
        cx.fillStyle = gr; cx.fillRect(x - rr, y - lift - rr, rr * 2, rr * 2);
      }
      if (g.hw3) { /* the 3D highway drew the struck note itself */ }
      else if (f.pad === 'kick') kickBarAt(G, y + u * 1.5, u * 0.55, f.grade === 'ok' ? FX_COL.ok : f.grade === 'miss' ? FX_COL.miss : shade(cssColor('kick'), 0.45));
      else gem(n, x, y - lift, G.lwHit, u, f.grade === 'ok' ? FX_COL.ok : f.grade === 'miss' ? FX_COL.miss : null, f.grade === 'perfect' || f.grade === 'good');
    }
    // Too loud or too soft: the note is drawn again at the hit line (the kick as its bar) with an arrow on it. The
    // grade is drawn after it, on top and with a dark edge, so both can be read from the first frame.
    const off = f.dyn === 'loud' || f.dyn === 'soft';
    if (off) {
      const d = f.dyn === 'loud' ? -1 : 1, a = u * 1.5;
      cx.globalAlpha = 1 - p * p * p;
      if (f.pad === 'kick') kickBarAt(G, y, u * 0.6, cssColor('kick'));
      else gem(f.n, x, y, G.lwHit, u);
      cx.fillStyle = f.dyn === 'loud' ? FX_LOUD : FX_SOFT; cx.strokeStyle = '#05060a'; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(x, y + d * a * 1.5); cx.lineTo(x + a, y + d * a * 0.3); cx.lineTo(x + a * 0.4, y + d * a * 0.3); cx.lineTo(x + a * 0.4, y - d * a * 0.9);
      cx.lineTo(x - a * 0.4, y - d * a * 0.9); cx.lineTo(x - a * 0.4, y + d * a * 0.3); cx.lineTo(x - a, y + d * a * 0.3); cx.closePath(); cx.fill(); cx.stroke();
    }
    cx.globalAlpha = fade;
    const shape = () => {
      cx.beginPath();
      if (f.grade === 'perfect') for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; cx.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45); cx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      else if (f.grade === 'good') cx.arc(x, y, r * 0.9, 0, 7);
      else if (f.grade === 'ok') cx.rect(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8);
      else { cx.moveTo(x - r, y - r); cx.lineTo(x + r, y + r); cx.moveTo(x + r, y - r); cx.lineTo(x - r, y + r); }
      cx.stroke();
    };
    const lw = Math.max(2, u * 0.28);
    if (off) { cx.strokeStyle = '#05060a'; cx.lineWidth = lw + 4; shape(); }
    cx.strokeStyle = FX_COL[f.grade] || FX_COL.miss; cx.lineWidth = lw; shape();
    cx.globalAlpha = 1;
  }
  g.parts = prefs.fxLow ? [] : g.parts.filter(q => now - q.at < 420);
  for (const q of g.parts) {
    const p = (now - q.at) / 420, d = u * 6 * q.v * p, x = laneX(G, q.pad, G.hitY) + Math.cos(q.a) * d, y = G.hitY + Math.sin(q.a) * d + u * 5 * p * p;
    cx.globalAlpha = 1 - p; cx.fillStyle = '#fff3b0'; cx.fillRect(x - u * 0.15, y - u * 0.15, u * 0.3, u * 0.3);
  }
  cx.globalAlpha = 1;
}
// The floor of the highway (dark stone with each lane tinted its colour and a thin line between lanes), drawn once.
function highwayImage(G) {
  const key = [W, H, dpr, !!prefs.flat].join();
  if (hwImg && hwKey === key) return hwImg;
  const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr;
  const x = c.getContext('2d'), N = LANES.length, { top, xAt } = G;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const q = (i0, i1, y0, y1) => { x.beginPath(); x.moveTo(xAt(i0, y0), y0); x.lineTo(xAt(i1, y0), y0); x.lineTo(xAt(i1, y1), y1); x.lineTo(xAt(i0, y1), y1); x.closePath(); };
  q(-0.08, N + 0.08, top, H); x.fillStyle = '#3a2614'; x.fill();               // wooden edge boards
  q(0, N, top, H); x.fillStyle = '#121019'; x.fill();
  for (let i = 0; i < N; i++) {
    const gr = x.createLinearGradient(0, top, 0, H);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, cssColor(LANES[i]));
    q(i, i + 1, top, H); x.globalAlpha = 0.2; x.fillStyle = gr; x.fill(); x.globalAlpha = 1;
  }
  for (let i = 1; i < N; i++) { q(i - 0.012, i + 0.012, top, H); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill(); }
  // Fog at the far end, so notes come out of the dark.
  const fog = x.createLinearGradient(0, top, 0, top + (H - top) * 0.22);
  fog.addColorStop(0, 'rgba(10,6,4,.95)'); fog.addColorStop(1, 'rgba(10,6,4,0)');
  q(-0.1, N + 0.1, top - 1, top + (H - top) * 0.22); x.fillStyle = fog; x.fill();
  hwImg = c; hwKey = key;
  return c;
}
// The colour of the highway's side rails and hit line follows the crowd: blue, gold when it cheers, red when it boos.
const railCol = () => typeof skinMood === 'function' ? skinMood().rail : '#35d0ff';
function drawBoard(songT, g) {
  const G = geom(), { top, hitY, xAt, yOf, sOf } = G, N = LANES.length, u = G.unit, now = performance.now();
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.clearRect(0, 0, W, H);
  // A short shake when the multiplier steps up (not with reduced effects).
  const sh = g && !prefs.fxLow && g.shakeAt && now - g.shakeAt < 160 ? (1 - (now - g.shakeAt) / 160) * u * 0.35 : 0;
  if (g) g.shaking = sh > 0;
  if (sh) cx.translate(Math.sin(now / 9) * sh, Math.cos(now / 7) * sh);
  // The perspective view is drawn in 3D (9-hw3d.js); the flat view, or a browser without WebGL 2, draws in 2D below.
  if (g) { g.hw3 = false; while (g.firstVis < g.notes.length && G.yOf(g.notes[g.firstVis].t - songT) > H + 40) g.firstVis++; }
  if (hw3Active() && hw3Draw(G, g, songT, now)) {
    if (g) { g.hw3 = true; hw3Marks(G, g, songT); }
  } else drawBoard2d(G, g, songT, now);
  if (!g) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); return; }
  drawMeterFx(G, g, now, songT);
}
function drawBoard2d(G, g, songT, now) {
  const { top, hitY, xAt, yOf, sOf } = G, N = LANES.length, u = G.unit;
  cx.drawImage(highwayImage(G), 0, 0, W, H);
  // Blocks of the floor, a shade darker every other beat, moving with the music.
  if (g) {
    cx.fillStyle = 'rgba(0,0,0,.22)';
    for (let b = 0; b + 1 < g.beats.length; b++) {
      const y0 = yOf(g.beats[b + 1].t - songT), y1 = yOf(g.beats[b].t - songT);
      if (y1 < top) break;
      if (y0 > H) continue;
      const a = Math.max(top, y0), z = Math.min(H, y1);
      for (let i = b % 2; i < N; i += 2) quad(xAt(i, a), a, xAt(i + 1, a), a, xAt(i + 1, z), z, xAt(i, z), z), cx.fill();
    }
  }
  // Side rails.
  const rc = railCol();
  cx.strokeStyle = rc; cx.lineWidth = Math.max(2, u * 0.22);
  for (const i of [0, N]) { cx.beginPath(); cx.moveTo(xAt(i, top), top); cx.lineTo(xAt(i, H), H); cx.globalAlpha = 0.35; cx.lineWidth = Math.max(4, u * 0.6); cx.stroke(); cx.globalAlpha = 1; cx.lineWidth = Math.max(2, u * 0.18); cx.stroke(); }
  // Hit line: a glowing line, one target per lane in the pad's colour and shape, and the kick's bar across the whole
  // highway under them.
  { const x0 = xAt(0, hitY), x1 = xAt(N, hitY);
    cx.fillStyle = rc; cx.globalAlpha = 0.25; cx.fillRect(x0, hitY - u * 0.45, x1 - x0, u * 0.9); cx.globalAlpha = 1; cx.fillRect(x0, hitY - u * 0.08, x1 - x0, u * 0.16); }
  LANES.forEach((id, i) => {
    const x = xAt(i + 0.5, hitY), lw = G.lwHit, flash = g && g.flashes[id] && now - g.flashes[id] < 120, col = cssColor(id);
    cx.strokeStyle = col; cx.fillStyle = col; cx.lineWidth = Math.max(2, u * 0.2);
    if (padInfo(id).cym) {
      const hw = lw * 0.34;
      discPath(x, hitY, hw, u * 0.8);
      cx.globalAlpha = flash ? 0.85 : 0.16; cx.fill(); cx.globalAlpha = flash ? 1 : 0.75; cx.stroke(); cx.globalAlpha = 1;
      cx.fillRect(x - u * 0.3, hitY - u, u * 0.6, u * 0.45);                    // the bell, at the top of the target
    } else {
      const hw = lw * 0.36;
      drumPath(x, hitY, hw, u);
      cx.globalAlpha = flash ? 0.85 : 0.16; cx.fill(); cx.globalAlpha = flash ? 1 : 0.75; cx.stroke(); cx.globalAlpha = 1;
      drumHead(x, hitY, hw, u); cx.strokeStyle = '#d9dbe2'; cx.lineWidth = Math.max(2, u * 0.22); cx.stroke();   // a chrome hoop
      cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = Math.max(0.75, u * 0.06); cx.stroke();
      cx.beginPath(); cx.ellipse(x, hitY - u + u * 0.42, hw * 0.78, u * 0.42 * 0.72, 0, 0, Math.PI * 2);              // with a glowing ring inside it
      cx.strokeStyle = col; cx.globalAlpha = flash ? 1 : 0.85; cx.lineWidth = Math.max(1.5, u * 0.14); cx.stroke(); cx.globalAlpha = 1;
    }
  });
  const kick = (y, s, v, alpha, col) => {
    const x0 = xAt(0, y), x1 = xAt(N, y), h = u * s * (v < 55 ? 0.7 : v > 108 ? 1.5 : 1.15);
    // One even block across the whole highway (no heavier ends, which read as notes in the outer lanes): lit top, dark front.
    const kc = col || cssColor('kick');
    cx.globalAlpha = alpha * 0.95; cx.fillStyle = kc; cx.fillRect(x0, y - h * 0.4, x1 - x0, h * 0.8);
    cx.fillStyle = shade(kc, 0.45); cx.fillRect(x0, y - h * 0.4, x1 - x0, Math.max(1, h * 0.18));
    cx.fillStyle = shade(kc, -0.45); cx.fillRect(x0, y + h * 0.12, x1 - x0, h * 0.28);
    if (v > 108) { cx.globalAlpha = alpha; cx.strokeStyle = '#fff'; cx.lineWidth = Math.max(1.5, u * s * 0.12); cx.strokeRect(x0, y - h * 0.4, x1 - x0, h * 0.8); }   // accent: the same white edge as any note
    cx.globalAlpha = 1;
  };
  { const kf = g && g.flashes.kick && now - g.flashes.kick < 120;
    cx.strokeStyle = cssColor('kick'); cx.lineWidth = Math.max(2, u * 0.2); cx.globalAlpha = kf ? 1 : 0.6;
    const x0 = xAt(0, hitY), x1 = xAt(N, hitY);
    cx.strokeRect(x0, hitY + u * 1.25, x1 - x0, u * 0.5);
    if (kf) { cx.fillStyle = cssColor('kick'); cx.fillRect(x0, hitY + u * 1.25, x1 - x0, u * 0.5); }
    cx.globalAlpha = 1; }
  if (!g) return;

  for (const b of g.beats) {
    const y = yOf(b.t - songT);
    if (y < top) break;
    if (y > hitY) continue;
    cx.fillStyle = b.bar ? 'rgba(255,240,220,.32)' : 'rgba(255,240,220,.1)';
    cx.fillRect(xAt(0, y), y, xAt(N, y) - xAt(0, y), b.bar ? 2 : 1);
  }
  for (const m of g.marks) {
    const y = yOf(m.t - songT);
    if (y < top) break;
    if (y > hitY) continue;
    cx.fillStyle = '#ffe9c4'; cx.fillRect(xAt(0, y), y - 1, xAt(N, y) - xAt(0, y), 3);
  }
  // Notes: kick first so the other notes draw on top of it. They come out of the fog at the far end, and a missed note
  // turns red and slides on past the hit line.
  const fogEnd = top + (hitY - top) * 0.12;
  for (let pass = 0; pass < 2; pass++) for (let i = g.firstVis; i < g.notes.length; i++) {
    const n = g.notes[i];
    const y = yOf(n.t - songT);
    if (y < top - 20) break;
    if ((n.pad === 'kick') !== (pass === 0)) continue;
    if (n.judged && n.judged !== 'miss') continue;
    if (n.t < g.hideBefore - 1 || y > H + 40) continue;
    const s = sOf(y), miss = n.judged === 'miss';
    cx.globalAlpha = (y < fogEnd ? Math.max(0, (y - top) / (fogEnd - top)) : 1) * (miss ? Math.max(0, 0.8 - (y - hitY) / (H - hitY) * 0.8) : 1);
    if (n.pad === 'kick') kick(y + u * 1.5 * s, s, n.v, cx.globalAlpha, miss ? FX_COL.miss : null);
    else gem(n, laneX(G, n.pad, y), y, G.lwHit * s, u * s, miss ? FX_COL.miss : null);
    cx.globalAlpha = 1;
  }
}
function drawMeterFx(G, g, now, songT) {
  const { top, hitY, xAt } = G, N = LANES.length, u = G.unit;
  // Loudness: a slim meter inside the right-hand lane. The white line is the aim, the fill is the player.
  const mh = (hitY - top) * 0.5, my = hitY - mh - u * 2.5, mx = xAt(N, my) - u * 1.1;
  cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fillRect(mx, my, u * 0.5, mh);
  { let tv = 0, tn = 0;   // the aim: the mean loudness of the notes within a beat of now
    for (let i = g.firstVis; i < g.notes.length; i++) { const n = g.notes[i]; if (n.t - songT > g.beatMs) break; if (!n.grace && Math.abs(n.t - songT) < g.beatMs) { tv += g.calib ? n.v : aimOf(g, n); tn++; } }
    if (tn) g.target = tv / tn; }
  if (g.target) { cx.fillStyle = '#fff'; cx.fillRect(mx - u * 0.2, my + mh * (1 - g.target / 127) - 1, u * 0.9, 3); }
  if (g.levelAt && now - g.levelAt < 1500) {
    const lv = g.level, ok = !g.dynTol || !g.target || Math.abs(lv - g.target) <= g.dynTol;
    cx.fillStyle = ok ? '#22c55e' : '#ff8a1f';
    cx.fillRect(mx, my + mh * (1 - lv / 127), u * 0.5, mh * lv / 127);
  }
  drawFx(G, g, now);
  if (typeof skinTop === 'function') skinTop(cx, G, g, now);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function backingAt(n, ctxTime, bus) {
  const keep = sndOut;
  sndOut = bus || backBus; drumSound(n.pad, n.v, ctxTime, n.art); sndOut = keep;
}
function playBacking(g, n, perfTime) {
  if (prefs.backing === 'synth' || (g.listen && !(prefs.backing === 'midi' && midiOut))) {
    backingAt(n, actx.currentTime + Math.max(0, perfTime - performance.now()) / 1000, g.bus);
  } else if (prefs.backing === 'midi' && midiOut) {
    const vel = Math.max(1, Math.round(n.v * prefs.backVol / 100));
    const note = gmNote(n.pad, n.art);
    midiOut.send([0x90 | MIDI_CH, note, Math.min(127, vel)], perfTime);
    midiOut.send([0x80 | MIDI_CH, note, 0], perfTime + 80);
  }
}
// Where in the chart (ms from the start of the played range, before looping) a moment of the run is.
function audChange(g) {
  clearTimeout(g.audSwapT); g.audSwapT = 0;
  if (game !== g || g.paused || !g.audSwap) return;
  const left = g.audSwap - (performance.now() - g.start);
  if (left > 0 && left < 12) while (performance.now() - g.start < g.audSwap) { /* a few ms at most */ }
  songAudio.pause(); songAudio.volume = 0.001;
  const o = songAudio; songAudio = audAlt; audAlt = o; g.audSwap = 0;
  if (!g.audTop && !songAudio.paused) songAudio.volume = prefs.audVol / 100;
}
// At exactly normal speed the browser plays a file plainly, and going between that and any other speed shifts the
// sound by a few hundredths of a second. A tempo ladder run changes speed while the recording is heard, so there the
// speed is never exactly normal.
const ladRate = (g, r) => r;
function chartPos(g, songT) {
  let s = g.segs[0];
  for (const x of g.segs) if (x.t <= songT) s = x;
  return { pos: s.c + (songT - s.t) * s.rate, rate: s.rate };
}
// Tempo ladder: everything after moment D of the run is played "ratio" times as long (under 1 is faster).
function retime(g, D, ratio) {
  const f = t => t > D ? D + (t - D) * ratio : t;
  for (const list of [g.notes, g.beats, g.marks]) for (const x of list) x.t = f(x.t);
  g.passT = g.passT.map(f); g.end = f(g.end); g.beatMs *= ratio;
  const here = chartPos(g, D);
  g.segs.push({ t: D, c: here.pos, rate: here.rate / ratio });
  // A hand-over of the recording already armed for the next repeat (short passes arm it as the pass begins, before
  // the raise is known) moves with the pass boundary, and the player being heard takes the new speed now.
  if (g.audSwap >= D) {
    g.audSwap = f(g.audSwap); g.audFrom = g.audSwap; g.audPre = chartPos(g, g.audSwap + 1).rate;
    clearTimeout(g.audSwapT); g.audSwapT = 0;
  }
}

function frame(ts) {
  const g = game;
  if (!g || g.paused) return;
  const now = performance.now();
  const songT = now - g.start;
  g.frameNo++;
  if (g.lastTs) { g.ft.push(ts - g.lastTs); if (g.ft.length > 40000) g.ft.splice(0, 20000); }
  g.lastTs = ts;
  // Count-in clicks always sound; the metronome after them follows the Click setting.
  while (g.cNext < g.countBeats && g.countFrom + g.cNext * g.cBeat < songT + 120) {
    const t = g.countFrom + g.cNext * g.cBeat;
    if (actx) clickAt(actx.currentTime + Math.max(0, g.start + t - performance.now()) / 1000, g.cNext === 0, g.cbus);
    g.cNext++;
  }
  while (g.nextClick < g.beats.length && g.beats[g.nextClick].t < songT + 120) {
    const c = g.beats[g.nextClick++];
    if (actx && (prefs.click || g.calib) && c.t >= g.countTo - 1) {
      const at = t => actx.currentTime + Math.max(0, g.start + t - performance.now()) / 1000;
      clickAt(at(c.t), c.bar, g.cbus);
      // Click division (Settings, Play): softer clicks that split each beat in 2, 3 or 4, up to the next beat.
      const div = g.calib ? 1 : clickDiv(), nx = g.beats[g.nextClick], len = nx ? nx.t - c.t : g.beatMs;
      for (let k = 1; k < div; k++) clickAt(at(c.t + len * k / div), 'sub', g.cbus);
    }
  }
  // Notes sent to a MIDI output cannot be taken back, so they are handed over later than built-in sound: a pause
  // then leaves nothing sounding a tenth of a second on.
  const ahead = prefs.backing === 'midi' && midiOut ? 70 : 120;
  while (g.nextNote < g.notes.length && g.notes[g.nextNote].t < songT + ahead) {
    const n = g.notes[g.nextNote];
    if (actx && (prefs.backing !== 'off' || g.listen) && !g.calib && n.t >= g.hideBefore - 1) playBacking(g, n, g.start + n.t);
    g.nextNote++;
  }
  // The song's own audio follows the game clock. It is started a little early and silent, checked against the clock
  // and moved if it is off, and made audible at the bar the playing starts on.
  if (g.useAudio && songT >= g.audFrom - 3000 && songT < g.end) {
    // A looped section: for the last two seconds or so of a pass the second player is run in quietly towards the
    // start of the section, exactly as at the first start, while the first plays the pass out untouched. At the
    // pass boundary they change places, so the recording carries on without a break. (Passes too short for that
    // use the jump further down.)
    // The change is made by a timer set a few ms ahead of the boundary, which then waits out the last moments, so it
    // lands on the boundary itself (a frame can be 16 ms late); this line is the fallback.
    if (g.audSwap && songT >= g.audSwap) audChange(g);
    else if (g.audSwap && !g.audSwapT && g.audSwap - songT < 40) g.audSwapT = setTimeout(() => audChange(g), Math.max(0, g.audSwap - songT - 8));
    if (g.reps > 1 && !g.audSwap && !g.audTop && !g.audWrap && !songAudio.paused && songT > g.audFrom) {
      const nb = g.passT.find(t => t > songT);
      // (A pass shorter than that run-in: the second player is started as soon as the pass begins.)
      // (Only while the player being heard is in step: once the second is armed the first is left alone, so one that
      // came in off, as after a resume with a short count-in, is put right first.)
      const hp = chartPos(g, songT), hOff = songAudio.currentTime - (g.t0 + hp.pos % g.span + (g.chart.audioOffset || 0)) / 1000;
      if (nb != null && nb - songT <= 2300 && Math.abs(hOff) < 0.0285 && nb - songT >= Math.min(1300, Math.max(360, (nb - (g.passT.filter(t => t <= songT).pop() || 0)) - 600))) {
        songAudio.playbackRate = Math.round(chartPos(g, songT).rate * 500) / 500;
        // The player being heard is in step by now; from here the volume line below works on the second player, so
        // the first is brought up here.
        songAudio.volume = prefs.audVol / 100;
        audAlt.pause(); audAlt.volume = 0.001;
        g.audSwap = nb; g.audFrom = nb; g.audPre = chartPos(g, nb + 1).rate; g.lastSeek = 0; g.audSet = 0; g.audFix = 0; g.audShort = nb - songT < 1300;
      }
    }
    // While the second player is being run in, the one that is heard just keeps the chart's own speed (which the
    // tempo ladder may change in mid-pass).
    if (g.audSwap && !songAudio.paused) { const r = ladRate(g, Math.round(chartPos(g, songT).rate * 500) / 500); if (Math.abs(songAudio.playbackRate - r) > 0.0005) songAudio.playbackRate = r; }
    if (g.audHush && g.audSwap) { g.audSwap = 0; clearTimeout(g.audSwapT); g.audSwapT = 0; audAlt.pause(); g.audFrom = Math.min(g.audFrom, songT); }
    if (g.audHush && (g.audTop || songAudio.paused)) g.audHush = 0;
    const el = g.audSwap ? audAlt : songAudio;
    const cp = g.audPre && songT < g.audFrom ? { pos: (songT - g.audFrom) * g.audPre, rate: g.audPre } : chartPos(g, songT);
    const want = (g.t0 + (cp.pos < 0 ? cp.pos : cp.pos % g.span) + (g.chart.audioOffset || 0)) / 1000;
    // Past the end of a recording shorter than the song there is nothing to play: it stays stopped.
    const over = el.duration > 0 && want > el.duration - 0.05;
    if (over && !el.paused) el.pause();
    if (want >= -3 && !over) {
      // The audio starts up to three seconds early, too quiet to hear, and is steered onto the game clock by playing
      // a touch fast or slow. Near normal speed the browser plays the file plainly, and switching its speed changer
      // on or off shifts the sound by a few milliseconds (audShift, learnt as it goes): so there the steering is done
      // with clear speed changes that end 0.9 s before the bar, aimed to land right after that shift. At other
      // speeds the speed changer is always on and small corrections carry on while the song is heard.
      const err = el.currentTime - want, lead = g.audFrom - songT, inStep = want >= 0 && (g.audTop === 4 || g.audTop === 5) && now - g.audT > g.audPulse + 120 && (Math.abs(err) < 0.014 || lead < -300 && Math.abs(err) < 0.025), silent = lead > 0 || want < 0 || (!!g.audTop && !inStep) || !!g.audWrap, plain = Math.abs(cp.rate - 1) < 0.04;
      el.volume = silent ? 0.001 : prefs.audVol / 100;
      // On some machines the player stops dead for a few frames shortly after it is let be heard, then carries on
      // that much behind. The moment its position stands still while the chart moves on, it is hushed again and
      // brought back in step before it is heard (a short drop-out instead of a long stretch out of step).
      const sameEl = g.audPrevEl === el && g.audPrevE != null, fdt0 = g.audLastNow ? now - g.audLastNow : 16, dE = g.audPrevEl === el && g.audPrevE != null ? err - g.audPrevE : 0, wasHeard = g.audPrevEl === el && g.audPrevH;
      g.audPrevEl = el; g.audPrevE = err; g.audPrevH = !silent && !el.paused;
      // Frame length (for telling a moving player from a stuck one at any frame rate and speed) and the last moment
      // the player's position moved. A player that is meant to be running but has not moved for 0.15 s is moved
      // back in step while too quiet to hear, which sets it going again.
      const fdt = Math.max(4, Math.min(50, g.audLastNow ? now - g.audLastNow : 16)); g.audLastNow = now;
      if (el.currentTime !== g.audLastC || el.paused) { g.audLastC = el.currentTime; g.audMoveT = now; }
      else if (now - g.audMoveT > 150 && now - g.lastSeek > 150 && want >= 0 && !g.audWrap && !g.audReh && g.audTop !== 1 && g.audTop !== 2 && g.audTop !== 6 && g.audTop !== 7) {
        el.volume = 0.001; g.audPrevH = false; el.currentTime = want + seekLag / 1000 * cp.rate; g.audMoveT = now;
        g.audRe = 0; g.audTop = 3; g.audT = now; g.audC = el.currentTime; g.audRun = 0; g.audSeekEval = 1; g.lastSeek = now;
      }
      // At a high frame rate one frame standing still says it; at a lower one the player's clock may simply not have
      // ticked that frame, so there it must stand exactly still two frames running.
      g.audStallN = wasHeard && el.currentTime === g.audStallC && dE < -0.003 ? (g.audStallN || 0) + 1 : 0; g.audStallC = el.currentTime;
      if (wasHeard && fdt0 < 12 && dE < -0.006 && dE > -0.2) g.audStallN = 2;
      if (wasHeard && !el.paused && !g.audTop && !g.audWrap && want >= 0 && g.audStallN >= 2) {
        el.volume = 0.001; g.audPrevH = false;
        g.audRe = 0; g.audTop = 3; g.audT = now; g.audC = el.currentTime; g.audRun = 0; g.audStallL = 1;
      }
      // The same can happen while it is still too quiet to hear: it is never let be heard more than a touch out of step.
      else if (!silent && !wasHeard && sameEl && !g.audSwap && !el.paused && !g.audTop && !g.audWrap && want >= 0 && Math.abs(err) > 0.0285 && Math.abs(err) < 0.3) {
        el.volume = 0.001; g.audPrevH = false; el.currentTime = want + seekLag / 1000 * cp.rate;
        g.audRe = 0; g.audTop = 3; g.audT = now; g.audC = el.currentTime; g.audRun = 0; g.audSeekEval = 1; g.lastSeek = now;
      }
      let rate = cp.rate;
      // A pass shorter than the usual run-in: the second player is steered right up to a fifth of a second before the repeat.
      const short = !!g.audSwap && g.audShort && lead > 200 && lead <= 900;
      // From the very top of the file there is nothing to play early, so play is pressed a moment ahead (audStart).
      // Until the chart reaches the top of the file the recording stays too quiet to hear.
      // How long the player takes to get going differs from machine to machine, so before a start from the top it is
      // rehearsed: during the count-in the first moment is played too quietly to hear and the delay is measured;
      // then the file waits at the top and play is pressed that much early. What is still off after the start is
      // learnt (topTrim).
      // A looped section: the jump back to the start of the section is made a moment before the pass ends (seekLag,
      // learnt: a jump costs the player about a tenth of a second), so the recording is already moving when the next
      // pass begins. From the jump until it is seen to be in step it is too quiet to hear.
      if (g.reps > 1 && !g.audSwap && !g.audTop && !g.audWrap && !el.paused && songT > g.audFrom) {
        const nb = g.passT.find(t => t > songT);
        if (nb != null && nb - songT <= seekLag) {
          const tgt = (g.t0 + (g.chart.audioOffset || 0)) / 1000; g.audWrap = nb; el.volume = 0.001;
          if (tgt < 0) { el.pause(); el.currentTime = 0; } else { el.currentTime = tgt; g.lastSeek = now; }
        }
      }
      // How long a jump takes differs from machine to machine, so in a loop one is rehearsed during the count-in,
      // while the recording is too quiet to hear, and timed.
      if (g.reps > 1 && !g.audSwap && !g.audReh && !g.audTop && !g.audWrap && !el.paused && lead > 1400 && want > 0.3 && now - g.lastSeek > 350 && Math.abs(err) < 0.1) {
        g.audRehC = want + seekLag / 1000 * cp.rate; el.currentTime = g.audRehC; g.audReh = now; g.lastSeek = now;
      }
      if (g.audWrap && songT >= g.audWrap) { g.audWrap = 0; if (!el.paused) { g.audRe = 0; g.audTop = 3; g.audT = now; g.audC = el.currentTime; g.audRun = 0; g.audSeekEval = 1; } }
      const toTop = -want / cp.rate * 1000;                     // ms until the chart reaches the top of the file
      if (g.audWrap) { /* waiting for the next pass to begin */ }
      else if (g.audReh > 0) {
        const c = el.currentTime;
        if (c - g.audRehC > 0.03 || now - g.audReh > 600) {
          if (c - g.audRehC > 0.03 && Math.abs(c - want) < 0.15) seekLag = Math.max(0, Math.min(250, seekLag - (c - want) * 1000 / cp.rate * 0.8));
          g.audReh = -1; g.lastSeek = now - 300;
        }
      }
      else if (g.audTop === 1) {
        if (now - g.audT > 400 || toTop < audStart * 1000 + 150) {
          const L = (now - g.audT) - (el.currentTime - g.audC) * 1000 / cp.rate;
          if (now - g.audT > 300 && L > -20 && L < 400) audStart = Math.max(0, L) / 1000;
          el.pause(); el.currentTime = 0; g.audTop = 2;
        }
      } else if (g.audTop === 2) {
        if (toTop <= audStart * 1000 + topTrim) { el.play().catch(() => {}); g.audRe = 0; g.audTop = 3; g.audT = now; g.lastSeek = now; g.audC = 0; g.audRun = 0; }
      } else if (g.audTop === 3) {
        // It is let be heard once it is really moving and in step; if it came in ahead it is played a touch slow, if
        // behind a touch fast, both still too quiet to hear.
        const c = el.currentTime, moving = c - g.audC > Math.min(0.008, fdt / 1000 * cp.rate * 0.5) && want >= -0.005 && now - g.audT > audStart * 600; g.audRun = moving ? (g.audRun || 0) + 1 : 0; g.audC = c;
        if (g.audRun >= 2 || now - g.audT > (g.audRe || g.audSeekEval || g.audStallL ? 1200 : audStart * 1000 + 250)) {
          // After a jump that landed off, at normal speed a second, corrected jump is quicker than steering.
          let again = false;
          if (g.audSeekEval) {
            if (Math.abs(err) < 0.15) seekLag = Math.max(0, Math.min(250, seekLag - err * 1000 / cp.rate * 0.6));
            g.audSeekEval = 0;
          }
          else if (g.audStallL) g.audStallL = 0;
          else if (g.audReL) { g.audReL = 0; if (Math.abs(err) < 0.15) seekLag = Math.max(0, Math.min(250, seekLag - err * 1000 / cp.rate * 0.6)); }
          else if (!g.audRe && Math.abs(err) < 0.08) topTrim = Math.max(-25, Math.min(25, topTrim - (err + 0.004) * 1000 * 0.25));
          const tol = plain ? 0.027 : 0.023;
          again = (g.audRe || 0) < 2 && want >= 0 && Math.abs(err) > tol && Math.abs(err) < 0.15; if (again) { g.audRe = (g.audRe || 0) + 1; g.audReL = 1; }
          if (again) { el.currentTime = want + seekLag / 1000 * cp.rate; g.lastSeek = now; g.audT = now; g.audC = el.currentTime; g.audRun = 0; }
          else { g.audTop = err > tol ? 4 : err < -tol ? 5 : 0; g.audT = now; g.audPulse = Math.min(600, Math.abs(err) * 1000 / (err > 0 ? 0.2 : 0.25) * pulseK); g.audPE = err; g.audTry = 0; }
        }
      } else if (g.audTop === 4 || g.audTop === 5) {
        // A speed change takes about a tenth of a second to show, so the correction is one timed push, then a short
        // wait at normal speed, then another look.
        if (now - g.audT > g.audPulse + 170) {
          // Some players carry a speed change on for a while after it is undone: how far a push really moved the
          // recording against how far it was meant to is learnt (pulseK), and later pushes are shortened to match.
          if (g.audPE != null && Math.abs(g.audPE) > 0.02 && g.audPulse < 600) { const meant = Math.abs(g.audPE), moved = (g.audPE - err) * Math.sign(g.audPE); if (moved > 0) pulseK = Math.max(0.3, Math.min(1, pulseK * (0.5 + 0.5 * meant / moved))); }
          if (Math.abs(err) > 0.023 && Math.abs(err) < 0.3 && ++g.audTry < 8) { g.audTop = err > 0 ? 4 : 5; g.audT = now; g.audPulse = Math.min(600, Math.abs(err) * 1000 / (err > 0 ? 0.2 : 0.25) * pulseK); g.audPE = err; }
          else g.audTop = 0;
        }
      }
      else if (g.audTop === 6) { if (now - g.audT > 160) { el.pause(); el.currentTime = 0; g.audTop = 7; g.audT = now; } }
      else if (g.audTop === 7) { if (now - g.audT > 60) { el.play().catch(() => {}); g.audTop = 1; g.audT = now; g.audC = 0; } }
      else if (g.audHush && !el.paused && want > 0.15) {
        g.audHush = 0; el.volume = 0.001; el.currentTime = want + seekLag / 1000 * cp.rate;
        g.audRe = 0; g.audTop = 3; g.audT = now; g.audC = el.currentTime; g.audRun = 0; g.audSeekEval = 1; g.lastSeek = now;
      }
      else if (el.paused && want < 0 && toTop > 950) { el.currentTime = 0; el.playbackRate = cp.rate; el.volume = 0.001; el.play().catch(() => {}); g.audTop = 6; g.audT = now; g.audSet = 0; }
      else if (el.paused && want < 0) { el.currentTime = 0; el.playbackRate = cp.rate; g.audTop = 2; g.audSet = 0; }
      else if (el.paused) { el.currentTime = want + g.audLead; el.play().catch(() => {}); g.lastSeek = now; g.audSet = 0; }
      else if (g.audTop || want < 0.15) { /* starting from the top */ }
      // Too far off to be steered in before the bar: a jump (while it is still too quiet to hear, any time it helps).
      else if (Math.abs(err) > (silent ? Math.max(0.05, Math.min(0.3, 0.2 * (lead - (plain ? 900 : 0)) / 1000)) : 0.1) && now - g.lastSeek > (silent ? 400 : 500)) {
        g.audLead = Math.max(0, Math.min(0.4, g.audLead - err)); el.currentTime = want + g.audLead; g.lastSeek = now;
      } else if (plain && !silent && !g.audFix && err < -0.0285 && now - g.lastSeek > 800) {
        // Heard and fallen behind at normal speed (the player hiccuped). Switching the speed changer on would first
        // set it back further, so it is hushed, moved and let be heard again once it is in step: a short drop-out.
        el.volume = 0.001; el.currentTime = want + seekLag / 1000 * cp.rate;
        g.audRe = 0; g.audTop = 3; g.audT = now; g.audC = el.currentTime; g.audRun = 0; g.audSeekEval = 1; g.lastSeek = now;
      } else if (plain) {
        // Ahead of the chart, the speed changer's own set-back helps, so there it is steered.
        g.audFix = !silent && (g.audFix ? Math.abs(err - audShift) > 0.004 : err > 0.022) ? 1 : 0;
        if (lead > 900 || g.audFix || short) { const e = err - (short ? 0 : audShift), cap = silent ? 0.25 : 0.05; rate = cp.rate * (1 - Math.max(-cap, Math.min(cap, e * 4))); if (Math.abs(rate / cp.rate - 1) < 0.03) rate = cp.rate * (e > 0 ? 0.97 : 1.03); if (lead > 900) g.audSet = 1; }
        else if (g.audSet === 1 && lead < 350) { audShift = Math.max(-0.04, Math.min(0.04, audShift - err * 0.8)); g.audSet = 2; }
      } else {
        const cap = silent ? 0.25 : 0.02;
        rate = cp.rate * (1 - Math.max(-cap, Math.min(cap, err * (silent ? 4 : 1))));
      }
      rate = Math.round(rate * 500) / 500;
      if (plain && !(lead > 900 || g.audFix || short)) rate = cp.rate;
      if (g.audReh > 0) rate = cp.rate;
      if (g.audTop) rate = (g.audTop === 4 || g.audTop === 5) && now - g.audT < g.audPulse ? cp.rate * (g.audTop === 5 ? 1.25 : 0.8) : cp.rate;
      rate = ladRate(g, rate);
      if (Math.abs(el.playbackRate - rate) > 0.0005) el.playbackRate = rate;
    }
  }
  // A run of one section ends where the section ends: the recording does not play on into the next one.
  if (g.useAudio && !g.whole && songT >= g.end && !songAudio.paused) songAudio.pause();
  // Listening: each note is taken off at the hit line as it sounds, and its target lights up.
  while (g.listen && g.missPtr < g.notes.length && g.notes[g.missPtr].t <= songT) { const n = g.notes[g.missPtr++]; n.judged = 'listen'; g.flashes[n.pad] = now; }
  while (!g.listen && g.missPtr < g.notes.length && g.notes[g.missPtr].t < songT - WIN.ok - g.lat) {
    const n = g.notes[g.missPtr++];
    if (n.judged) continue;
    if (n.grace) { n.judged = 'skip'; continue; }
    n.judged = 'miss'; n.sb = g.streak; n.bb = g.best; n.js = g.jseq = (g.jseq || 0) + 1; g.streak = 0;
    addFx(g, { pad: n.pad, grade: 'miss', dyn: 'ok', at: now, born: g.frameNo - 1, n });
    g.dirty = true;
  }
  // Loop passes: a pass is settled once its last note can no longer be hit. With the tempo ladder on, a pass at 95%
  // or better makes the rest of the run 5 BPM faster.
  for (let r = 0; r < g.reps; r++) {
    if (g.passDone[r]) continue;
    const endT = r + 1 < g.reps ? g.passT[r + 1] : g.end;
    // Settled as soon as the pass's last note is judged, or can no longer be hit.
    let lastT = -Infinity, open = false;
    for (const n of g.notes) if (n.rep === r && !n.grace) { if (n.t > lastT) lastT = n.t; if (!n.judged) open = true; }
    if (lastT === -Infinity) lastT = endT;
    if (songT < endT || open && songT < lastT + WIN.ok + g.lat + 10) break;
    g.passDone[r] = true; g.dirty = true;
    if (buildPass(g, r)) {
      // Cleared: the run ends here, and Results shows only the times round that were played.
      g.conf.build.cleared = true; g.notes = g.notes.filter(n => n.rep <= r); g.reps = r + 1; g.passT = g.passT.slice(0, r + 1); g.end = Math.min(g.end, songT);
      stopGame(true); return;
    }
    if (g.ladder && r + 1 < g.reps) {
      // The raise was already written in at the repeat while it was still within reach (below). Here the pass is
      // settled: if the last notes decided otherwise, the rest of the run is put right from this moment, and the
      // recording, which is heard at the other speed, is hushed and moved rather than bent.
      const p = g.ladPred[r], good = passStats(g)[r] >= 95; g.ladPred[r] = null;
      if (p && !p.on) { p.on = true; g.curBpm = p.to; } // settled in the first frame past the repeat
      const late = !!p !== good, q = late && g.ladPred[r + 1];
      // (What was written in for the pass now being played rested on the wrong tempo: it is taken out and redone.)
      if (q && !q.on && r + 2 < g.reps) { retime(g, g.passT[r + 2], q.to / q.from); g.ladPred[r + 1] = null; }
      if (p && !good) { retime(g, songT, p.to / p.from); g.curBpm = p.from; g.audHush = 1; }
      else if (!p && good) { const next = clampBpm(g.chart, g.curBpm + 5); if (next > g.curBpm) { retime(g, songT, g.curBpm / next); g.curBpm = next; g.audHush = 1; } }
    }
  }
  // Tempo ladder, looking ahead: while the pass being played can still reach 95%, the raise is written in at the
  // coming repeat, so the chart and the recording both take the new tempo exactly there, with no change of speed in
  // mid-pass. Once 95% is out of reach it is taken out again.
  if (g.ladder) {
    for (let r = 0; r + 1 < g.reps; r++) { const p = g.ladPred[r]; if (p && !p.on && songT >= g.passT[r + 1]) { p.on = true; g.curBpm = p.to; g.dirty = true; } }
    const r = g.passT.filter(t => t <= songT).length - 1;
    if (r >= 0 && r + 1 < g.reps && !g.passDone[r]) {
      const endT = g.passT[r + 1];
      let tot = 0, live = 0;
      for (const n of g.notes) if (n.rep === r && !n.grace) { tot++; if (n.judged !== 'miss') live++; }
      const can = tot > 0 && Math.floor(live * 100 / tot + 1e-9) >= 95, p = g.ladPred[r];
      if (can && !p && songT < endT - 150) { const next = clampBpm(g.chart, g.curBpm + 5); if (next > g.curBpm) { retime(g, endT, g.curBpm / next); g.ladPred[r] = { from: g.curBpm, to: next }; } }
      else if (!can && p && songT < endT) { // taken out right up to the repeat, so a pass under 95% never starts raised
        retime(g, endT, p.to / p.from); g.ladPred[r] = null; }
    }
  }
  // Section name.
  let curM = null;
  for (const m of g.marks) { if (m.t <= songT + 1) curM = m; else break; }
  const lt = g.calib ? null : loopTag(g, songT);
  setText('sectionTag', lt != null ? lt : g.calib || !curM ? '' : clipWords(curM.name, g.reps > 4 ? 2 : 3));
  // Count-in number, counting up through one bar.
  const cn = songT >= g.countFrom && songT < g.countTo ? Math.min(g.countBeats, Math.floor((songT - g.countFrom) / g.cBeat) + 1) : 0;
  setText('countNum', cn ? String(cn) : '');
  if (g.chart.kid && typeof kidCount === 'function') kidCount(g, songT);
  const names = songT < g.countTo;
  if (hudLast.names !== true) { hudLast.names = true; $('laneNames').hidden = false; }   // lane plaques stay on (voxel skin)
  const passNo = g.passT.filter(t => t <= songT).length;
  if (passNo !== g.passNo) { g.passNo = passNo; g.dirty = true; }
  if (!g.settled && g.missPtr >= g.notes.length) { g.settled = true; settleLevels(g); g.dirty = true; }
  if (g.dirty) { g.dirty = false; updateHud(); }
  drawBoard(songT, g);
  g.cost = performance.now() - now;
  if (g.listen && songT >= g.end) { startGame({ again: g.conf }); return; }
  if (g.conf.quick && songT >= g.end) { quickLoop(g, g.from, g.to, curTempo(g)); return; }
  if (songT > g.end + 1200) {
    stopGame(true); return; }
  requestAnimationFrame(frame);
}

// ---------- Results ----------
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const starsFor = eff => eff >= 98 ? 5 : eff >= 92 ? 4 : eff >= 80 ? 3 : eff >= 65 ? 2 : 1;
// V2 scoring: a note hit with the wrong sound (a closed hi-hat where the chart asks for open, a full snare for a
// cross-stick, the ride's edge for its bell) counts as half a note. Extra hits (a hit with no note near it) beyond a
// small allowance for slips and double triggers take half a note each. So hitting every pad nonstop no longer
// scores 100%. `extra` is the number of extra hits made while these notes were played.
const extraAllow = n => Math.max(2, Math.ceil(n * 0.02));
function hitValue(sc, extra = 0) {
  let v = 0;
  for (const n of sc) if (n.judged && n.judged !== 'miss') v += n.artOk === false ? 0.5 : 1;
  return Math.max(0, v - 0.5 * Math.max(0, extra - extraAllow(sc.length)));
}
function summarize(notes, dynOn, extra = 0) {
  const sc = notes.filter(n => !n.grace);
  const hit = sc.filter(n => n.judged && n.judged !== 'miss'), hv = hitValue(sc, extra);
  const dynOk = hit.filter(n => n.dyn === 'ok').length;
  const pct = sc.length ? Math.round(hv / sc.length * 100) : 0;
  const dyn = hit.length ? Math.round(dynOk / hit.length * 100) : 0;
  const rawPct = sc.length ? hv / sc.length * 100 : 0, rawDyn = hit.length ? dynOk / hit.length : 0;
  return { n: sc.length, hit: hit.length, pct, dyn, eff: dynOn ? Math.round(pct * (0.75 + 0.25 * dyn / 100)) : pct, raw: dynOn ? rawPct * (0.75 + 0.25 * rawDyn) : rawPct };
}
// One sentence of 14 words or fewer that names the biggest measured problem of a run. Every problem is measured in
// notes, so they can be compared: notes missed, hits too loud, hits too soft, hits early by more than the Perfect
// window (rushing) and hits late by more than it (dragging). The largest count wins if it is at least two notes and
// 15% of the notes; a tie goes to the first in that order. Three more things the run measures are compared the same
// way: notes hit with the wrong sound (cross-stick, open hi-hat, bell), grace notes left out and extra hits. Misses are named by section when one section of several
// holds at least half of them, otherwise by the drum that missed most. Volume is given on the kit's 1 to 127 scale.
// Empty when little went wrong.
function coach(r) {
  const total = r.n, early = r.early, late = r.late;
  const c = [['miss', r.miss], ['loud', r.dynOn ? r.loud : 0], ['soft', r.dynOn ? r.soft : 0], ['rush', early.length], ['drag', late.length],
    ['art', r.wrongArt || 0], ['grace', r.graceMissed || 0], ['extra', r.extra || 0]];
  let top = null;
  for (const [kind, n] of c) if (n >= 2 && n >= total * 0.15 && (!top || n > top.n)) top = { kind, n };
  // A run with nothing over that line still gets its biggest measured problem, however small.
  if (!top) for (const [kind, n] of c) if (n >= 1 && (!top || n > top.n)) top = { kind, n };
  if (!top) return total ? 'Nothing to fix: every note in time and at the right volume.' : '';
  const avg = a => Math.round(Math.abs(a.reduce((x, y) => x + y, 0) / a.length));
  if (top.kind === 'rush') return `Rushing: ${top.n} of ${r.hit} hits early, by about ${avg(early)} ms, so lay back.`;
  if (top.kind === 'drag') return `Dragging: ${top.n} of ${r.hit} hits late, by about ${avg(late)} ms, so push on.`;
  if (top.kind === 'art') return `Wrong sound on ${top.n} of ${r.artTotal} notes: play the cross-stick, open hi-hat or bell.`;
  if (top.kind === 'grace') return `Grace notes: ${r.graceTotal - top.n} of ${r.graceTotal} caught, so add the soft note before each.`;
  if (top.kind === 'extra') return `${top.n} extra ${top.n === 1 ? 'hit' : 'hits'}: play only the notes written.`;
  if (top.kind === 'miss') {
    const sec = r.secs.length > 1 ? r.secs.slice().sort((a, b) => (b.n - b.hit) - (a.n - a.hit))[0] : null;
    if (sec && (sec.n - sec.hit) * 2 >= r.miss) return `Most misses in ${clipWords(sec.name, 4)}: ${sec.n - sec.hit} of ${sec.n} notes.`;
    const d = r.drums.slice().sort((a, b) => (b.total - b.hits) - (a.total - a.hits))[0];
    if ((d.total - d.hits) * 2 < r.miss) return `Missed ${r.miss} of ${total} notes, spread over the kit.`;
    return `${nameOf(d.id)}: ${d.total - d.hits} of ${d.total} notes missed.`;
  }
  const d = r.drums.slice().sort((a, b) => b[top.kind] - a[top.kind])[0];
  return `Too ${top.kind} on ${nameOf(d.id)}: ${d[top.kind]} of ${d.hits} hits at ${d[top.kind + 'Vel']}, aim ${d[top.kind + 'Aim']}.`;
}
// Per-drum numbers of a run, worked out from its notes.
function tally(g) {
  const st = {};
  for (const id of [...LANES, 'kick', 'hhpedal']) st[id] = { hits: 0, misses: 0, offsets: [], soft: 0, loud: 0, vel: 0, want: 0, n: 0, softVel: 0, softAim: 0, loudVel: 0, loudAim: 0 };
  for (const n of g.notes) {
    const s = st[n.pad];
    if (n.judged === 'miss') { s.misses++; continue; }
    if (n.off == null) continue;
    s.hits++; s.offsets.push(n.off);
    if (n.grace) continue;
    const aim = n.aim || n.v;
    s.n++; s.vel += n.vel; s.want += aim;
    if (n.dyn === 'soft' || n.dyn === 'loud') { s[n.dyn]++; s[n.dyn + 'Vel'] += n.vel; s[n.dyn + 'Aim'] += aim; }
  }
  return st;
}
// Works out the result of a finished run, saves it to the practice log and opens the Results screen.
function finishRun(g) {
  if (g.calib) return finishCalib(g);
  settleLevels(g);
  const dynOn = g.dynTol > 0;
  const sum = summarize(g.notes, dynOn, effExtra(g));
  const count = k => g.notes.filter(n => !n.grace && n.judged === k).length;
  const stars = starsFor(sum.eff);
  const hitNotes = g.notes.filter(n => n.off != null);
  const loud = hitNotes.filter(n => n.dyn === 'loud').length, soft = hitNotes.filter(n => n.dyn === 'soft').length;
  const wrongArt = hitNotes.filter(n => n.artOk === false).length;
  const graces = g.notes.filter(n => n.grace), gotGrace = graces.filter(n => n.judged !== 'skip').length;
  const avgOff = hitNotes.length ? Math.round(hitNotes.reduce((a, n) => a + n.off, 0) / hitNotes.length) : 0;
  const drums = [], stats = tally(g);
  for (const id of ['kick', ...LANES, 'hhpedal']) {
    const s = stats[id];
    if (!s.hits && !s.misses) continue;
    drums.push({ id, hits: s.hits, total: s.hits + s.misses, avg: s.offsets.length ? Math.round(s.offsets.reduce((a, b) => a + b, 0) / s.offsets.length) : null,
      soft: s.soft, loud: s.loud, vel: s.n ? Math.round(s.vel / s.n) : null, want: s.n ? Math.round(s.want / s.n) : null,
      softVel: s.soft ? Math.round(s.softVel / s.soft) : null, softAim: s.soft ? Math.round(s.softAim / s.soft) : null,
      loudVel: s.loud ? Math.round(s.loudVel / s.loud) : null, loudAim: s.loud ? Math.round(s.loudAim / s.loud) : null });
  }
  const secs = [];
  g.secNames.forEach((name, i) => {
    const ns = g.notes.filter(n => n.sec === i);
    if (ns.length) { const a = ns[0].t, b = ns[ns.length - 1].t + WIN.ok; secs.push(Object.assign({ name, i }, summarize(ns, dynOn, extraBetween(g, a, b)))); }
  });
  const notes = [];
  if (dynOn && (loud || soft)) notes.push(`${loud} too loud, ${soft} too soft`);
  if (wrongArt) notes.push(`${wrongArt} with the wrong sound (cross-stick, open hi-hat or bell)`);
  if (graces.length) notes.push(`${gotGrace} of ${graces.length} grace notes caught`);
  if (g.extra) notes.push(`${g.extra} extra hits`);
  const timed = hitNotes.filter(n => !n.grace);
  const problem = coach({ n: sum.n, hit: timed.length, miss: count('miss'), loud, soft, dynOn, secs, drums, extra: g.extra,
    wrongArt, artTotal: g.notes.filter(n => !n.grace && n.art).length, graceMissed: graces.length - gotGrace, graceTotal: graces.length,
    early: timed.filter(n => n.off < -WIN.perfect).map(n => n.off), late: timed.filter(n => n.off > WIN.perfect).map(n => n.off) });
  const weakest = secs.length > 1 ? secs.slice().sort((a, b) => a.eff - b.eff)[0] : null;
  // A section that scored under 80% can be practised straight from Results: the lowest one is offered.
  const low = secs.slice().sort((a, b) => a.raw - b.raw)[0], fix = low && low.raw < 80 ? { sec: low.i, name: low.name } : null;
  // New best: better than every earlier logged run of this song over the same range.
  const prior = runLog.filter(x => x.id === g.chart.id && x.range === g.rangeName && !x.partial), newBest = sum.eff > 0 && prior.every(x => sum.eff > x.eff);
  // A build-up level: its wins, its high score, and whether this run cleared it (and so opened the next).
  const lv = g.conf.build && g.conf.quick ? (b => { const { st, r } = buildRec(g.chart); return { i: b.i, n: st.length, label: b.label, name: b.name, w: r.w[b.i] || 0, wins: b.wins, hi: r.hi[b.i] || 0, newHigh: !!b.newHigh, best: b.bestPass || 0,
    cleared: !!b.cleared, next: b.i + 1 < st.length && buildOpen(r, b.i + 1) ? b.i + 1 : null, last: b.i + 1 >= st.length }; })(g.conf.build) : null;
  lastResult = { level: lv, passes: g.reps > 1 ? passStarList(g) : [], fix, newBest, chart: g.chart, title: g.chart.title, range: g.rangeName, bpm: g.bpm, mode: g.mode, dynOn, stars, score: g.score, pct: sum.pct, dyn: sum.dyn, eff: sum.eff, best: g.best,
    perfect: count('perfect'), good: count('good'), ok: count('ok'), miss: count('miss'), notes, drums, secs, problem, weakest: weakest && weakest.eff < 90 ? weakest.name : null };
  runLog.push({ id: g.chart.id, title: g.chart.title, d: Date.now(), bpm: g.bpm, native: Math.round(g.chart.bpm), pct: sum.pct, dyn: dynOn ? sum.dyn : null, eff: sum.eff,
    stars, off: avgOff, whole: g.whole, range: g.rangeName, dur: Math.round(g.end / 1000), secs: secs.map(s => ({ name: s.name, eff: s.eff, i: s.i })) });
  runLog = trimLog(runLog);
  store.set(LOG_KEY, runLog);
  if (g.chart.kid) return go('kids', { result: lastResult });
  go('results');
}

// ---------- Latency calibration ----------
const CALIB = { id: '_calib', title: 'Latency calibration', ts: '4/4', pulses: 4, sub: 1, bpm: 90, bars: 4,
  notes: Array.from({ length: 16 }, (_, i) => ({ p: i, pad: 'snare', v: 90 })), sections: [{ name: 'Hit the snare on every click', bar: 0 }] };
function startCalib() { go('play', { calib: true }); }
function finishCalib(g) {
  const offs = g.notes.filter(n => n.off != null).map(n => n.off);
  let msg;
  if (offs.length < 8) msg = `Only ${offs.length} of 16 hits landed near a click, so nothing was changed.`;
  else {
    const m = Math.max(-150, Math.min(250, Math.round(median(offs))));
    prefs.latency = m; savePrefs();
    msg = `Your hits landed ${Math.abs(m)} ms ${m >= 0 ? 'after' : 'before'} the click. Latency is now ${m} ms.`;
  }
  lastResult = { calib: true, title: 'Latency calibration', msg };
  go('results');
}

// ---------- Progress helpers ----------
function bestFor(id) {
  const runs = runLog.filter(r => r.id === id && r.whole);
  if (!runs.length) return null;
  const good = runs.filter(r => r.eff >= 90);
  return { stars: Math.max(...runs.map(r => r.stars)), bpm: good.length ? Math.max(...good.map(r => r.bpm)) : null, last: runs[runs.length - 1].d, runs: runs.length };
}
// The log keeps the last 3000 runs. Stars and tiers are worked out from the log, so of the older runs it also keeps,
// for each chart, the whole run with the most stars when no kept run matches it: stars earned are never lost.
const LOG_MAX = 3000;
function trimLog(log) {
  if (log.length <= LOG_MAX) return log;
  const recent = log.slice(-LOG_MAX), m = starMap(recent), keep = {};
  for (const r of log.slice(0, -LOG_MAX)) if (r.whole && r.stars > (m[r.id] || 0) && !(keep[r.id] && keep[r.id].stars >= r.stars)) keep[r.id] = r;
  return [...Object.values(keep).sort((x, y) => x.d - y.d), ...recent];
}
// ---------- Career path ----------
// Every built-in chart and every worship pack chart, in one order: by difficulty (the 1 to 5 dots), and inside one
// difficulty the three kinds take turns (groove, rudiment, pack loop), each kind going from fewer to more difficulty
// points. The order is cut into 8 tiers (see pathTiers). Tier 1 is always open; a tier opens when 4 charts of the tier
// before it have 3 stars or more on a whole run, whether or not that tier is open. Settings, Path can open them all.
const PATH_TIERS = 8, TIER_NEED = 4, TIER_STARS = 3;
const pathKind = c => c.rud ? 'rudiment' : c.packed ? 'pack' : 'groove';
let pathMemo = null;
function pathOrder() {
  const key = LESSONS.length + ':' + packCharts.map(c => c.id).join(',');
  if (pathMemo && pathMemo.key === key) return pathMemo.list;
  const all = [...LESSONS, ...packCharts].map((c, i) => ({ c, i, lv: difficulty(c), pts: difficultyPoints(c), kind: pathKind(c) }));
  const list = [];
  for (let lv = 1; lv <= 5; lv++) {
    const q = ['groove', 'rudiment', 'pack'].map(k => all.filter(x => x.lv === lv && x.kind === k).sort((a, b) => a.pts - b.pts || a.i - b.i));
    while (q.some(x => x.length)) for (const x of q) if (x.length) list.push(x.shift().c);
  }
  pathMemo = { key, list };
  return list;
}
// The built-in charts are cut into 8 tiers of equal size; a pack chart joins the tier of the built-in chart before it
// in the order. So adding or removing the pack never moves a built-in chart to another tier.
function pathTiers() {
  const o = pathOrder(), n = o.filter(c => !c.packed).length, tiers = Array.from({ length: PATH_TIERS }, () => []);
  let b = -1, k = 0;                                   // b: place of the latest built-in chart, k: its tier
  for (const c of o) { if (!c.packed) { b++; while (k < PATH_TIERS - 1 && b >= Math.round((k + 1) * n / PATH_TIERS)) k++; } tiers[k].push(c); }
  return tiers;
}
// Best stars of every chart over whole runs.
function starMap(log = runLog) { const m = {}; for (const r of log) if (r.whole && r.stars > (m[r.id] || 0)) m[r.id] = r.stars; return m; }
const totalStars = (log = runLog) => { const m = starMap(log); return allCharts().reduce((a, c) => a + (m[c.id] || 0), 0); };
function pathState(log = runLog) {
  const m = starMap(log);
  let open = true;       // tier 1 is always open; each later tier depends only on the tier before it
  return pathTiers().map((charts, k) => {
    const done = charts.filter(c => (m[c.id] || 0) >= TIER_STARS).length;
    const t = { k, charts, done, earned: open, open: open || !!prefs.allTiers, stars: charts.map(c => m[c.id] || 0) };
    open = done >= TIER_NEED;
    return t;
  });
}
// The next unfinished chart: the first in path order, in an open tier, with fewer than 3 stars. With every open chart
// at 3 stars: the first with fewer than 5; with all at 5, the first chart of the path.
function pathNext(log = runLog) {
  const open = pathState(log).filter(t => t.open), flat = open.flatMap(t => t.charts.map((c, i) => ({ c, s: t.stars[i] })));
  return (flat.find(x => x.s < TIER_STARS) || flat.find(x => x.s < 5) || flat[0]).c;
}
// What Home shows: the furthest tier the player has opened, and how many of the 4 charts needed for the next are done.
function pathProgress(log = runLog) {
  const st = pathState(log), t = st.filter(x => x.earned).pop();     // the highest tier opened by stars
  return { tier: t.k + 1, done: Math.min(TIER_NEED, t.done), need: TIER_NEED, stars: totalStars(log) };
}

// ---------- Warm-up ----------
// A set of three items that lasts five minutes: one rudiment, one groove, and the weakest recent section.
//  - Rudiment: the one played longest ago (never played first, in their number order).
//  - Groove: the next unfinished groove of the path (a built-in lesson or a pack chart that is not a fill); with all
//    of them at 3 stars, the groove played longest ago.
//  - Section: of the last 20 logged runs, taking the latest score of each section, the section with the lowest score
//    (the later run wins a tie). With no logged run, the last section of the groove.
// The rudiment and the groove play at their own tempo, the section at 85%. Each loops (1 to 32 passes), for about
// 100 seconds each, with the pass counts chosen so the whole set, count-ins included, is nearest to 300 seconds.
// A groove longer than 60 seconds or a section longer than 45 seconds plays only its first bars, so the set is five
// minutes whatever the song. The tempo ladder is off in a warm-up. The set depends only on the log and the charts.
const WARM_SECS = 300, WARM_MAX = 32, WARM_PASS = 60, WARM_SEC_PASS = 45;
function warmupSet(log = runLog) {
  const lastPlayed = {}; log.forEach((r, i) => { lastPlayed[r.id] = i; });
  const oldest = list => list.map((c, i) => ({ c, i, at: lastPlayed[c.id] == null ? -1 : lastPlayed[c.id] })).sort((a, b) => a.at - b.at || a.i - b.i)[0].c;
  const m = starMap(log);
  const rud = oldest(LESSONS.filter(c => c.rud));
  const isGroove = c => !c.rud && !isFill(c);
  const grooves = pathState(log).filter(t => t.open).flatMap(t => t.charts).filter(isGroove);
  const groove = grooves.find(c => (m[c.id] || 0) < TIER_STARS) || oldest(grooves);
  // The weakest recent section. A logged section is found by its place in the song (songs can repeat a name); runs
  // logged before places were kept are matched in order for a whole run, and by name otherwise.
  const seen = new Map();
  log.slice(-20).forEach((r, i) => {
    const c = chartById(r.id); if (!c) return;
    (r.secs || []).forEach((s, j) => {
      const k = Number.isInteger(s.i) && c.sections[s.i] && c.sections[s.i].name === s.name ? s.i
        : r.whole && r.secs.length === c.sections.length && c.sections[j].name === s.name ? j : c.sections.findIndex(x => x.name === s.name);
      if (k >= 0) seen.set(r.id + '|' + k, { c, k, eff: s.eff, i });
    });
  });
  const weak = [...seen.values()].sort((a, b) => a.eff - b.eff || b.i - a.i)[0] || { c: groove, k: groove.sections.length - 1 };
  const secFrom = (c, k) => c.sections[k].bar, secTo = (c, k) => k + 1 < c.sections.length ? c.sections[k + 1].bar : c.bars;
  // Lengths come from the chart's own timing (its tempo map included) and from what a run really plays: a pack fill
  // plays in its five-bar setting. An item whose one pass would be longer than its limit plays only its first bars
  // (`bars` is then set): as many whole bars as fit, at least one.
  const item = (kind, c, sec, bpm, limit) => {
    const run = isFill(c) && sec === 'all' ? fillChart(c) : c, ms = timeMap(run), rate = bpm / run.bpm, pl = run.pulses;
    const from = sec === 'all' ? 0 : secFrom(c, sec), to = sec === 'all' ? run.bars : secTo(c, sec);
    const secs = n => (ms((from + n) * pl) - ms(from * pl)) / rate / 1000;
    let n = to - from;
    if (secs(n) > limit) { let lo = 1, hi = n; while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (secs(mid) <= limit) lo = mid; else hi = mid - 1; } n = lo; }
    return { kind, id: c.id, section: sec, bpm, bars: n < to - from ? n : 0, pass: secs(n), lead: Math.max(2, Math.round(pl)) * (ms(from * pl + 1) - ms(from * pl)) / rate / 1000 };
  };
  const own = c => clampBpm(c, c.bpm);
  const items = [item('rudiment', rud, 'all', own(rud), WARM_PASS), item('groove', groove, 'all', own(groove), WARM_PASS),
    item('section', weak.c, weak.c.sections.length > 1 ? weak.k : 'all', clampBpm(weak.c, weak.c.bpm * 0.85), WARM_SEC_PASS)];
  // Passes (1 to 32 each): the section near 100 seconds, the rudiment near half of what is left, the groove the
  // rest. Around that first answer a few passes more or fewer are tried for each, and the set nearest to 300 seconds
  // wins; of equally near sets, the one that moved least from the first answer.
  const clampR = n => Math.max(1, Math.min(WARM_MAX, n));
  const len = (it, r) => it.lead + r * it.pass, fit = (it, secs) => clampR(Math.round((secs - it.lead) / it.pass));
  let best = null;
  for (const d2 of [0, -1, 1]) for (const d0 of [0, -1, 1, -2, 2, -3, 3]) for (const d1 of [0, -1, 1]) {
    const r2 = clampR(fit(items[2], WARM_SECS / 3) + d2), left = WARM_SECS - len(items[2], r2);
    const r0 = clampR(fit(items[0], left / 2) + d0), r1 = clampR(fit(items[1], left - len(items[0], r0)) + d1);
    const err = Math.abs(len(items[0], r0) + len(items[1], r1) + len(items[2], r2) - WARM_SECS), moved = Math.abs(d0) + Math.abs(d1) + Math.abs(d2);
    if (!best || err < best.err - 1e-6 || (Math.abs(err - best.err) <= 1e-6 && moved < best.moved)) best = { err, moved, reps: [r0, r1, r2] };
  }
  items.forEach((it, i) => { it.reps = best.reps[i]; });
  for (const it of items) it.secs = it.lead + it.reps * it.pass;
  return items;
}

function readiness(id) {
  const since = Date.now() - 30 * 864e5;
  const runs = runLog.filter(r => r.id === id && r.whole && r.d >= since);
  if (!runs.length) return null;
  const score = r => r.eff * Math.min(1, r.bpm / r.native);
  const top = runs.slice().sort((a, b) => score(b) - score(a))[0];
  const weak = top.secs && top.secs.length > 1 ? top.secs.slice().sort((a, b) => a.eff - b.eff)[0] : null;
  return { pct: Math.round(score(top)), bpm: top.bpm, weak: weak && weak.eff < 90 ? weak.name : null };
}
