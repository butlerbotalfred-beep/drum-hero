// ===================== Play: settings, game loop, highway, results =====================
const LANES = ['hihat', 'snare', 'crash1', 'tom1', 'tom2', 'tom3', 'crash2', 'ride'];
const PREF_KEY = 'drumhero.play.v2';
let prefs = Object.assign({ chart: 'g-verse', bpmBy: {}, speed: 1, latency: 0, backing: 'synth', midiOut: '', backVol: 80, audVol: 80, padSounds: false, padForward: false, dyn: 28, click: true },
  (({ latency, backing, midiOut, backVol, padSounds, padForward }) => JSON.parse(JSON.stringify({ latency, backing, midiOut, backVol, padSounds, padForward })))(store.get('drumhero.play.v1', {})),
  store.get(PREF_KEY, {}));
const savePrefs = () => store.set(PREF_KEY, prefs);
const LOG_KEY = 'drumhero.log.v1';
let runLog = store.get(LOG_KEY, []);

const bpmIn = $('bpm'), speedIn = $('speed'), latIn = $('latency'), clickIn = $('click'), backingSel = $('backing'), backVolIn = $('backVol'), audVolIn = $('audVol');
speedIn.value = prefs.speed; latIn.value = prefs.latency; clickIn.checked = prefs.click; backingSel.value = prefs.backing;
backVolIn.value = prefs.backVol; audVolIn.value = prefs.audVol; $('padSounds').checked = prefs.padSounds; $('padForward').checked = prefs.padForward; $('dyn').value = prefs.dyn;
$('midiOutField').hidden = prefs.backing !== 'midi';

let cur = null;                 // the chart loaded in the Play view
const songAudio = new Audio(); songAudio.preload = 'auto';
let audioUrl = null, audLeadMemo = 0.06;

function syncLabels() {
  if (cur) {
    const pct = Math.round(bpmIn.value / cur.bpm * 100);
    $('bpmLabel').textContent = `${bpmIn.value} BPM (${pct}%)`;
    prefs.bpmBy[cur.id] = +bpmIn.value;
  }
  $('speedLabel').textContent = (+speedIn.value).toFixed(1) + 'x';
  $('latLabel').textContent = latIn.value;
  $('backVolLabel').textContent = backVolIn.value;
  $('audVolLabel').textContent = audVolIn.value;
  songAudio.volume = audVolIn.value / 100;
  Object.assign(prefs, { speed: +speedIn.value, latency: +latIn.value, click: clickIn.checked, backing: backingSel.value, backVol: +backVolIn.value,
    audVol: +audVolIn.value, padSounds: $('padSounds').checked, padForward: $('padForward').checked, dyn: +$('dyn').value });
  savePrefs();
}
for (const i of [bpmIn, speedIn, latIn, backVolIn, audVolIn]) i.oninput = syncLabels;
for (const i of [clickIn, $('dyn')]) i.onchange = syncLabels;
function syncBackingUi() {
  $('midiOutField').hidden = backingSel.value !== 'midi';
  if (backingSel.value === 'midi' && !midiAccess) connect();
  if (backingSel.value !== 'off' || $('padSounds').checked) ensureAudio();
  syncLabels();
}
backingSel.onchange = syncBackingUi;
$('padSounds').onchange = syncBackingUi;
$('padForward').onchange = () => { if (!midiAccess) connect(); syncLabels(); };

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vidLinks = vs => (vs || []).map(v => `<a href="${esc(v[2])}" target="_blank" rel="noopener">${esc(v[0])}</a> (${esc(v[1])})`).join(' · ');

async function loadChart(id) {
  const c = chartById(id) || LESSONS[0];
  stopGame(false);
  cur = c; prefs.chart = c.id;
  const r = $('range'); r.innerHTML = '';
  r.add(new Option('Whole chart', 'all'));
  if (c.sections.length > 1) c.sections.forEach((s, i) => r.add(new Option(`Only: ${s.name}`, i)));
  const lo = Math.max(30, Math.round(c.bpm * 0.4)), hi = Math.min(260, Math.round(c.bpm * 1.3));
  bpmIn.min = lo; bpmIn.max = hi;
  bpmIn.value = Math.max(lo, Math.min(hi, prefs.bpmBy[c.id] || c.bpm));
  $('chartInfo').innerHTML = `<b>${esc(c.title)}</b>${esc(c.pack || 'My songs')} · ${c.ts} · ${Math.round(c.bpm)} BPM · ${c.bars} bars` +
    (c.tip ? `<br>${esc(c.tip)}` : '') + (c.video && c.video.length ? `<br>Watch first: ${vidLinks(c.video)}` : '');
  $('audioField').hidden = true;
  if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
  songAudio.removeAttribute('src');
  if (c.audioName) {
    try {
      const blob = await idbGet('audio:' + c.id);
      if (blob && cur === c) { audioUrl = URL.createObjectURL(blob); songAudio.src = audioUrl; $('audioField').hidden = false; }
    } catch (e) {}
  }
  syncLabels();
  if (!$('playView').hidden) { sizeCanvas(); drawIdle(); }
}

// ---------- Game state ----------
const WIN = { perfect: 35, good: 75, ok: 120 };   // ms either side of the note
const POINTS = { perfect: 100, good: 70, ok: 40 };
let game = null;
const multiplier = streak => Math.min(4, 1 + Math.floor(streak / 10));

function startGame(o = {}) {
  stopGame(false);
  document.activeElement && document.activeElement.blur();
  $('results').hidden = true;
  ensureAudio();
  const chart = o.chart || cur;
  if (!chart) return;
  let from = 0, to = chart.bars;
  const rv = $('range').value;
  if (!o.chart && rv !== 'all') { const i = +rv; from = chart.sections[i].bar; to = i + 1 < chart.sections.length ? chart.sections[i + 1].bar : chart.bars; }
  const run = buildRun(chart, { from, to, repeats: o.chart ? 1 : +$('repeat').value, bpm: o.chart ? chart.bpm : +bpmIn.value });
  const countBeats = Math.max(2, Math.round(chart.pulses));
  game = Object.assign(run, {
    calib: !!o.calib, bpm: o.chart ? chart.bpm : +bpmIn.value, countBeats,
    start: performance.now() + run.beatMs * countBeats + 300,
    score: 0, streak: 0, best: 0, extra: 0, nextClick: 0, nextNote: 0, missPtr: 0, firstVis: 0,
    flashes: {}, popups: [], stats: {}, level: 0, levelAt: 0, lastSeek: 0, audLead: audLeadMemo,
    dynTol: o.calib ? 0 : +$('dyn').value, lat: o.calib ? 0 : prefs.latency,
    whole: from === 0 && to === chart.bars, rangeName: rv === 'all' || o.chart ? 'all' : chart.sections[+rv].name,
    useAudio: !o.calib && !!chart.audioName && !!songAudio.src,
  });
  game.clicks = [];
  for (let k = countBeats; k >= 1; k--) game.clicks.push({ t: -k * run.beatMs, bar: k === countBeats, pre: true });
  game.clicks.push(...run.beats);
  for (const id of [...LANES, 'kick', 'hhpedal']) game.stats[id] = { hits: 0, misses: 0, offsets: [] };
  updateHud();
  requestAnimationFrame(frame);
}
function stopGame(showResults) {
  if (!game) return;
  const g = game; game = null;
  songAudio.pause(); audLeadMemo = g.audLead;
  $('sectionTag').textContent = '';
  if (showResults) renderResults(g); else drawIdle();
}

window.addEventListener('drumhit', e => {
  const g = game;
  if (!g) return;
  const { pad, art, velocity, time } = e.detail;
  if (!pad) return;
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
  if (!best) { g.extra++; return; }
  const off = t - best.t, a = Math.abs(off);
  const grade = a <= WIN.perfect ? 'perfect' : a <= WIN.good ? 'good' : 'ok';
  best.judged = grade; best.off = off; best.vel = velocity;
  const special = x => x === 'xstick' || x === 'open' || x === 'bell';
  if (special(best.art)) best.artOk = art === best.art; else if (special(art)) best.artOk = false;
  let dyn = 'ok';
  if (g.dynTol && !best.grace) { const d = velocity - best.v; dyn = d > g.dynTol ? 'loud' : d < -g.dynTol ? 'soft' : 'ok'; }
  best.dyn = dyn;
  g.streak++; g.best = Math.max(g.best, g.streak);
  g.score += Math.round(POINTS[grade] * multiplier(g.streak) * (dyn === 'ok' ? 1 : 0.6));
  const s = g.stats[pad]; s.hits++; s.offsets.push(off);
  const word = dyn === 'loud' ? 'Too loud' : dyn === 'soft' ? 'Too soft' : grade === 'perfect' ? 'Perfect' : off < 0 ? 'Early' : 'Late';
  g.popups.push({ pad, word, grade: dyn === 'ok' ? grade : 'dyn', at: performance.now() });
  updateHud(word);
});

function updateHud(word) {
  const g = game;
  $('score').textContent = g ? g.score.toLocaleString() : 0;
  $('combo').textContent = 'Streak ' + (g ? g.streak : 0);
  $('mult').textContent = 'x' + multiplier(g ? g.streak : 0);
  if (word !== undefined) $('judge').textContent = word;
}

// ---------- Drawing the highway ----------
const cv = $('highway'), cx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1;
function sizeCanvas() {
  dpr = window.devicePixelRatio || 1;
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', () => { if (!$('playView').hidden) { sizeCanvas(); if (!game) drawIdle(); } });
function laneGeom() {
  const hw = Math.min(W - 76, 760), left = (W - hw) / 2 - 14, lw = hw / LANES.length;
  return { left, lw, hw, hitY: H - 70 };
}
function gem(n, x, y, lw) {
  const color = cssColor(n.pad === 'hhpedal' ? 'hihat' : n.pad);
  const k = n.grace ? 0.45 : n.v < 55 ? 0.62 : n.v > 108 ? 1.18 : 1;
  const hollow = n.art === 'open' || n.art === 'xstick';
  cx.fillStyle = color; cx.strokeStyle = color; cx.lineWidth = 3;
  if (n.pad === 'hhpedal') { cx.fillRect(x - lw * 0.2, y - 3, lw * 0.4, 6); return; }
  if (padInfo(n.pad).cym) {
    const s = Math.min(lw * 0.32, 22) * k;
    cx.beginPath(); cx.moveTo(x, y - s); cx.lineTo(x + s * 1.3, y); cx.lineTo(x, y + s); cx.lineTo(x - s * 1.3, y); cx.closePath();
    if (hollow) { cx.globalAlpha *= 0.25; cx.fill(); cx.globalAlpha /= 0.25; cx.stroke(); } else cx.fill();
    if (n.v > 108 && !hollow) { cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke(); }
    cx.fillStyle = 'rgba(255,255,255,.75)'; cx.beginPath(); cx.arc(x, y, n.art === 'bell' ? 7 : 3, 0, 7); cx.fill();
  } else {
    const w = lw * 0.74 * (n.grace ? 0.5 : k < 1 ? 0.7 : 1), h = 16 * k;
    cx.beginPath(); cx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(8, h / 2));
    if (hollow) { cx.globalAlpha *= 0.25; cx.fill(); cx.globalAlpha /= 0.25; cx.stroke(); } else cx.fill();
    if (n.v > 108 && !hollow) { cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke(); }
    const label = n.art === 'xstick' ? '×' : n.art === 'buzz' ? (n.hand || '') + 'z' : n.hand || '';
    if (label && !n.grace) {
      cx.fillStyle = hollow ? '#fff' : n.hand === 'L' ? '#fff' : '#1a0507';
      cx.font = '800 12px system-ui'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(label, x, y + 1); cx.textBaseline = 'alphabetic';
    }
  }
}
function drawBoard(songT, g) {
  const { left, lw, hw, hitY } = laneGeom();
  cx.clearRect(0, 0, W, H);
  LANES.forEach((id, i) => {
    const x = left + i * lw;
    cx.fillStyle = i % 2 ? '#10131a' : '#0c0f15';
    cx.fillRect(x, 0, lw, H);
    const flash = g && g.flashes[id] && performance.now() - g.flashes[id] < 120;
    cx.globalAlpha = flash ? 0.9 : 0.35;
    cx.fillStyle = cssColor(id);
    cx.fillRect(x + 4, hitY - 6, lw - 8, 12);
    cx.globalAlpha = 1;
    cx.fillStyle = '#8a91a3'; cx.font = '600 12px system-ui'; cx.textAlign = 'center';
    cx.fillText(padInfo(id).name, x + lw / 2, H - 22);
  });
  const kflash = g && g.flashes.kick && performance.now() - g.flashes.kick < 120;
  cx.fillStyle = cssColor('kick'); cx.globalAlpha = kflash ? 1 : 0.5;
  cx.fillRect(left, hitY + 12, hw, 4); cx.globalAlpha = 1;
  // Loudness bar
  const mx = left + hw + 14, mh = hitY - 60, my = 50;
  cx.fillStyle = '#171a22'; cx.fillRect(mx, my, 14, mh);
  cx.fillStyle = '#5a6172'; cx.font = '600 10px system-ui'; cx.textAlign = 'center';
  cx.fillText('LOUD', mx + 7, my - 8); cx.fillText('SOFT', mx + 7, my + mh + 14);
  if (!g) return;

  const pxPerMs = (H * 0.85) / (1800 / prefs.speed);
  const yOf = t => hitY - (t - songT) * pxPerMs;
  for (const b of g.beats) {
    const y = yOf(b.t);
    if (y < 0) break;
    if (y > hitY) continue;
    cx.fillStyle = b.bar ? '#3a4152' : '#1b1f28';
    cx.fillRect(left, y, hw, b.bar ? 2 : 1);
  }
  for (const m of g.marks) {
    const y = yOf(m.t);
    if (y < 0) break;
    if (y > hitY) continue;
    cx.fillStyle = '#e8eaf0'; cx.fillRect(left, y - 1, hw, 3);
    cx.font = '700 12px system-ui'; cx.textAlign = 'left';
    cx.fillText(m.name.toUpperCase(), left + 6, y - 6);
  }
  // Notes: kick bars first so the other gems draw on top of them.
  while (g.firstVis < g.notes.length && yOf(g.notes[g.firstVis].t) > H + 40) g.firstVis++;
  let tv = 0, tn = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = g.firstVis; i < g.notes.length; i++) {
    const n = g.notes[i];
    const y = yOf(n.t);
    if (y < -20) break;
    if (pass === 0 && !n.grace && Math.abs(n.t - songT) < g.beatMs) { tv += n.v; tn++; }
    if ((n.pad === 'kick') !== (pass === 0)) continue;
    if (n.judged && n.judged !== 'miss') continue;
    cx.globalAlpha = n.judged === 'miss' ? 0.25 : 1;
    if (n.pad === 'kick') {
      const h = n.v < 55 ? 5 : n.v > 108 ? 11 : 8;
      cx.fillStyle = cssColor('kick'); cx.fillRect(left + 2, y - h / 2, hw - 4, h);
    } else {
      const lane = n.pad === 'hhpedal' ? 'hihat' : n.pad;
      gem(n, left + LANES.indexOf(lane) * lw + lw / 2, y + (n.pad === 'hhpedal' ? 12 : 0), lw);
    }
    cx.globalAlpha = 1;
  }
  // Loudness bar: white line is the chart's target, the fill is the player.
  if (tn) g.target = tv / tn;
  if (g.target) { cx.fillStyle = '#fff'; cx.fillRect(mx - 4, my + mh * (1 - g.target / 127) - 1, 22, 3); }
  const now = performance.now();
  if (g.levelAt && now - g.levelAt < 1500) {
    const lv = g.level, ok = !g.dynTol || !g.target || Math.abs(lv - g.target) <= g.dynTol;
    cx.fillStyle = ok ? '#22c55e' : '#ff8a1f';
    cx.fillRect(mx + 2, my + mh * (1 - lv / 127), 10, mh * lv / 127);
  }
  g.popups = g.popups.filter(p => now - p.at < 450);
  for (const p of g.popups) {
    const i = LANES.indexOf(p.pad === 'hhpedal' ? 'hihat' : p.pad);
    const x = i < 0 ? left + hw / 2 : left + i * lw + lw / 2;
    cx.globalAlpha = 1 - (now - p.at) / 450;
    cx.fillStyle = p.grade === 'dyn' ? '#ffb36b' : p.grade === 'perfect' ? '#ffffff' : p.grade === 'good' ? '#c9d1e3' : '#8a91a3';
    cx.font = '700 14px system-ui'; cx.textAlign = 'center';
    cx.fillText(p.word, x, hitY - 26 - (now - p.at) / 12);
    cx.globalAlpha = 1;
  }
  if (songT < 0) {
    const n = Math.ceil(-songT / g.beatMs);
    if (n <= g.countBeats) { cx.fillStyle = '#e8eaf0'; cx.font = '800 72px system-ui'; cx.textAlign = 'center'; cx.fillText(n, left + hw / 2, H / 2); }
  }
}
function drawIdle() {
  if (!W) sizeCanvas();
  drawBoard(0, null);
  const { left, hw } = laneGeom();
  cx.fillStyle = '#e8eaf0'; cx.font = '700 22px system-ui'; cx.textAlign = 'center';
  cx.fillText(cur ? cur.title : 'Pick a lesson', left + hw / 2, H / 2 - 10);
  cx.fillStyle = '#8a91a3'; cx.font = '14px system-ui';
  cx.fillText('Press Start. Drums are bars, cymbals are diamonds, the orange line is the kick.', left + hw / 2, H / 2 + 18);
}

function playBacking(n, perfTime) {
  const vel = Math.max(1, Math.round(n.v * backVolIn.value / 100));
  if (backingSel.value === 'synth') {
    drumSound(n.pad, vel, actx.currentTime + Math.max(0, perfTime - performance.now()) / 1000, n.art);
  } else if (backingSel.value === 'midi' && midiOut) {
    const note = gmNote(n.pad, n.art);
    midiOut.send([0x90 | MIDI_CH, note, Math.min(127, vel)], perfTime);
    midiOut.send([0x80 | MIDI_CH, note, 0], perfTime + 80);
  }
}

function frame() {
  const g = game;
  if (!g) return;
  const now = performance.now();
  const songT = now - g.start;
  while (g.nextClick < g.clicks.length && g.clicks[g.nextClick].t < songT + 120) {
    const c = g.clicks[g.nextClick++];
    if (clickIn.checked || c.pre || g.calib) clickAt(actx.currentTime + Math.max(0, g.start + c.t - now) / 1000, c.bar);
  }
  while (g.nextNote < g.notes.length && g.notes[g.nextNote].t < songT + 120) {
    if (backingSel.value !== 'off' && !g.calib) playBacking(g.notes[g.nextNote], g.start + g.notes[g.nextNote].t);
    g.nextNote++;
  }
  // The song's own audio follows the game clock, and is nudged back if it drifts.
  if (g.useAudio && songT >= 0 && songT < g.end) {
    const want = (g.t0 + (songT * g.rate) % g.span + (g.chart.audioOffset || 0)) / 1000;
    if (want >= 0) {
      // Seeking and starting audio takes a moment, so aim slightly ahead and learn how far.
      const err = songAudio.currentTime - want;
      if (songAudio.paused) { songAudio.playbackRate = g.rate; songAudio.currentTime = want + g.audLead; songAudio.play().catch(() => {}); g.lastSeek = now; }
      else if (Math.abs(err) > 0.03 && now - g.lastSeek > 600) {
        g.audLead = Math.max(0, Math.min(0.4, g.audLead - err)); songAudio.currentTime = want + g.audLead; g.lastSeek = now;
      }
    }
  }
  while (g.missPtr < g.notes.length && g.notes[g.missPtr].t < songT - WIN.ok - g.lat) {
    const n = g.notes[g.missPtr++];
    if (n.judged) continue;
    if (n.grace) { n.judged = 'skip'; continue; }
    n.judged = 'miss'; g.streak = 0; g.stats[n.pad].misses++;
    updateHud('Miss');
  }
  // Section name and what is coming next.
  let curM = null, nextM = null;
  for (const m of g.marks) { if (m.t <= songT + 1) curM = m; else { nextM = m; break; } }
  const soon = nextM && nextM.t - songT < g.beatMs * g.chart.pulses * 2;
  const tag = (curM ? esc(curM.name) : '') + (soon ? `<small>next: ${esc(nextM.name)}</small>` : '');
  if (g._tag !== tag) { $('sectionTag').innerHTML = tag; g._tag = tag; }
  drawBoard(songT, g);
  if (songT > g.end + 1200) { stopGame(true); return; }
  requestAnimationFrame(frame);
}

// ---------- Results ----------
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const starsFor = eff => eff >= 98 ? 5 : eff >= 92 ? 4 : eff >= 80 ? 3 : eff >= 65 ? 2 : 1;
function summarize(notes, dynOn) {
  const sc = notes.filter(n => !n.grace);
  const hit = sc.filter(n => n.judged && n.judged !== 'miss');
  const dynOk = hit.filter(n => n.dyn === 'ok').length;
  const pct = sc.length ? Math.round(hit.length / sc.length * 100) : 0;
  const dyn = hit.length ? Math.round(dynOk / hit.length * 100) : 0;
  return { n: sc.length, hit: hit.length, pct, dyn, eff: dynOn ? Math.round(pct * (0.75 + 0.25 * dyn / 100)) : pct };
}
function renderResults(g) {
  if (g.calib) return renderCalib(g);
  const dynOn = g.dynTol > 0;
  const sum = summarize(g.notes, dynOn);
  const count = k => g.notes.filter(n => !n.grace && n.judged === k).length;
  const stars = starsFor(sum.eff);
  const hitNotes = g.notes.filter(n => n.off != null);
  const loud = hitNotes.filter(n => n.dyn === 'loud').length, soft = hitNotes.filter(n => n.dyn === 'soft').length;
  const wrongArt = hitNotes.filter(n => n.artOk === false).length;
  const graces = g.notes.filter(n => n.grace), gotGrace = graces.filter(n => n.judged !== 'skip').length;
  const avgOff = hitNotes.length ? Math.round(hitNotes.reduce((a, n) => a + n.off, 0) / hitNotes.length) : 0;
  let rows = '';
  for (const id of ['kick', ...LANES, 'hhpedal']) {
    const s = g.stats[id];
    if (!s.hits && !s.misses) continue;
    const avg = s.offsets.length ? Math.round(s.offsets.reduce((a, b) => a + b, 0) / s.offsets.length) : null;
    const tag = avg === null ? '' : avg < -15 ? `<span class="tag rush">rushing ${-avg} ms</span>` : avg > 15 ? `<span class="tag drag">dragging ${avg} ms</span>` : '<span class="tag">on time</span>';
    const info = padInfo(id);
    rows += `<tr><td><span class="swatch${info && info.cym ? ' cym' : ''}" style="background:var(--${id === 'hhpedal' ? 'hihat' : id})"></span>${nameOf(id)}</td>
      <td>${s.hits}/${s.hits + s.misses}</td><td style="text-align:right">${tag}</td></tr>`;
  }
  const secs = [];
  g.secNames.forEach((name, i) => {
    const ns = g.notes.filter(n => n.sec === i);
    if (ns.length) secs.push(Object.assign({ name }, summarize(ns, dynOn)));
  });
  let secRows = '';
  if (secs.length > 1) for (const s of secs) secRows += `<tr><td>${esc(s.name)}</td><td>${s.pct}% hit</td><td style="text-align:right">${dynOn ? s.dyn + '% right volume' : ''}</td></tr>`;
  const notes = [];
  if (dynOn && (loud || soft)) notes.push(`${loud} too loud, ${soft} too soft`);
  if (wrongArt) notes.push(`${wrongArt} with the wrong sound (cross-stick, open hi-hat or bell)`);
  if (graces.length) notes.push(`${gotGrace} of ${graces.length} grace notes caught`);
  if (g.extra) notes.push(`${g.extra} extra hits`);
  const weakest = secs.length > 1 ? secs.slice().sort((a, b) => a.eff - b.eff)[0] : null;
  $('resultsBody').innerHTML = `
    <h3><span class="stars">${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</span> &nbsp;${g.score.toLocaleString()}</h3>
    <div class="grade">${esc(g.chart.title)}${g.rangeName !== 'all' ? ' · ' + esc(g.rangeName) : ''} at ${g.bpm} BPM · ${sum.pct}% notes hit${dynOn ? ` · ${sum.dyn}% at the right volume` : ''} · best streak ${g.best}</div>
    <div class="tally"><div><b>${count('perfect')}</b>Perfect</div><div><b>${count('good')}</b>Good</div><div><b>${count('ok')}</b>OK</div><div><b>${count('miss')}</b>Miss</div><div><b>${dynOn ? sum.dyn + '%' : '–'}</b>Volume</div></div>
    ${notes.length ? `<p class="hint" style="margin:0 0 10px">${notes.join(' · ')}</p>` : ''}
    ${secRows ? `<table style="margin-bottom:10px">${secRows}</table>` : ''}
    <table>${rows}</table>
    ${weakest && weakest.eff < 90 ? `<p class="hint">Weakest section: ${esc(weakest.name)}. Pick it in the Practice menu to loop it.</p>` : ''}
    <div class="row"><button class="primary" id="again">Play again</button>${sum.eff >= 90 ? '<button id="faster">Again, 5 BPM faster</button>' : sum.eff < 70 ? '<button id="slower">Again, 10 BPM slower</button>' : ''}<button id="closeRes">Close</button></div>`;
  $('results').hidden = false;
  $('again').onclick = () => startGame();
  const bump = d => { bpmIn.value = +bpmIn.value + d; syncLabels(); startGame(); };
  if ($('faster')) $('faster').onclick = () => bump(5);
  if ($('slower')) $('slower').onclick = () => bump(-10);
  $('closeRes').onclick = () => { $('results').hidden = true; drawIdle(); };
  runLog.push({ id: g.chart.id, title: g.chart.title, d: Date.now(), bpm: g.bpm, native: Math.round(g.chart.bpm), pct: sum.pct, dyn: dynOn ? sum.dyn : null, eff: sum.eff,
    stars, off: avgOff, whole: g.whole, range: g.rangeName, dur: Math.round(g.end / 1000), secs: secs.map(s => ({ name: s.name, eff: s.eff })) });
  if (runLog.length > 3000) runLog = runLog.slice(-3000);
  store.set(LOG_KEY, runLog);
}

// ---------- Latency calibration ----------
const CALIB = { id: '_calib', title: 'Latency calibration', ts: '4/4', pulses: 4, sub: 1, bpm: 90, bars: 4,
  notes: Array.from({ length: 16 }, (_, i) => ({ p: i, pad: 'snare', v: 90 })), sections: [{ name: 'Hit the snare on every click', bar: 0 }] };
$('calib').onclick = () => startGame({ chart: CALIB, calib: true });
function renderCalib(g) {
  const offs = g.notes.filter(n => n.off != null).map(n => n.off);
  let msg;
  if (offs.length < 8) msg = `Only ${offs.length} of 16 hits landed near a click, so nothing was changed. Try again and hit the snare on every click.`;
  else {
    const m = Math.max(-150, Math.min(250, Math.round(median(offs))));
    latIn.value = m; syncLabels();
    msg = `Your hits landed ${Math.abs(m)} ms ${m >= 0 ? 'after' : 'before'} the click on average, from ${offs.length} hits. The latency offset is now ${m} ms.`;
  }
  $('resultsBody').innerHTML = `<h3>Latency calibration</h3><p>${msg}</p><div class="row"><button class="primary" id="closeRes">Done</button><button id="again">Run it again</button></div>`;
  $('results').hidden = false;
  $('closeRes').onclick = () => { $('results').hidden = true; drawIdle(); };
  $('again').onclick = () => startGame({ chart: CALIB, calib: true });
}

$('start').onclick = () => startGame();
$('stop').onclick = () => stopGame(false);

// ---------- Progress helpers ----------
function bestFor(id) {
  const runs = runLog.filter(r => r.id === id && r.whole);
  if (!runs.length) return null;
  const good = runs.filter(r => r.eff >= 90);
  return { stars: Math.max(...runs.map(r => r.stars)), bpm: good.length ? Math.max(...good.map(r => r.bpm)) : null, last: runs[runs.length - 1].d, runs: runs.length };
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
