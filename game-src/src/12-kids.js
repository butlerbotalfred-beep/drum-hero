// ===================== Players and Drum school =====================
// Players: "Who's playing?" lists everyone. Each player has their own songs, progress, high scores, setlist and settings
// (see `profiles` in 1-core.js). Picking a player reloads the game as that player. A young player (kid: true) gets
// Drum school instead of Home: a row of short, slow lessons with big drums, few words, a spoken line, generous timing,
// counting shown big while playing, and a crowd that only cheers.
SCREENS.push('who', 'kids');

// ---------- Drum school lessons ----------
// Eight steps a bar (eighth notes) at slow tempos. `drums` are the drums shown on the lesson card, `say` is the one line
// on the card (also spoken), `and` counts "1 & 2 &" while playing instead of "1 2 3 4".
const KID = 'Drum school';
const kidLesson = (d) => Object.assign(lesson({ id: d.id, pack: KID, name: d.name, bpm: d.bpm || 60, grid: 8, parts: d.parts, form: [['', d.seq]] }),
  { kid: true, drums: d.drums, say: d.say, and: !!d.and });
const KQ = 'x.x.x.x.', K13 = 'x...x...', K24 = '..x...x.', K1 = 'x.......', E8 = 'xxxxxxxx';
const KID_LESSONS = [
  kidLesson({ id: 'k-snare', name: 'Snare drum', drums: ['snare'], say: 'Hit the red snare on every count.', parts: { A: { snare: KQ } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-kick', name: 'Kick drum', drums: ['kick'], say: 'Press the kick pedal with your foot. Boom!', parts: { A: { kick: KQ } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-one', name: 'Count to 4', drums: ['snare'], say: 'Hit the snare on 1. Then count 2, 3, 4.', parts: { A: { snare: K1 }, B: { snare: K13 } }, seq: 'A A A A B B' }),
  kidLesson({ id: 'k-floor', name: 'Big tom', drums: ['tom3'], say: 'Hit the big purple tom on every count.', parts: { A: { tom3: KQ } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-hat', name: 'Hi-hat', drums: ['hihat'], say: 'Tap the yellow hi-hat on every count.', parts: { A: { hihat: KQ } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-boom', name: 'Boom, clap', drums: ['kick', 'snare'], say: 'Foot on 1 and 3. Snare on 2 and 4.', parts: { A: { kick: K13, snare: K24 } }, seq: 'A A A A A A' }),
  kidLesson({ id: 'k-crash', name: 'Crash!', drums: ['crash1', 'snare'], say: 'Crash on 1. Snare on 2, 3, 4.', parts: { A: { crash1: K1, snare: '..x.x.x.' } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-hush', name: 'Quiet counts', drums: ['snare'], say: 'Hit on 1 and 3. Stay still on 2 and 4.', parts: { A: { snare: K13 } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-walk', name: 'Tom walk', drums: ['snare', 'tom1', 'tom2', 'tom3'], say: 'Walk down the drums: snare, then the three toms.', parts: { A: { snare: K1, tom1: '..x.....', tom2: '....x...', tom3: '......x.' } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-and', name: '1 and 2 and', drums: ['hihat'], say: 'Two taps on every count. One and two and!', and: true, parts: { A: { hihat: E8 } }, seq: 'A A A A' }),
  kidLesson({ id: 'k-beat', name: 'My first beat', drums: ['hihat', 'kick', 'snare'], say: 'Hi-hat every count. Foot on 1 and 3. Snare on 2 and 4.', parts: { A: { hihat: KQ, kick: K13, snare: K24 } }, seq: 'A A A A A A' }),
  kidLesson({ id: 'k-rock', name: 'Rock beat', drums: ['hihat', 'kick', 'snare'], say: 'Hi-hat twice each count. Foot on 1 and 3. Snare on 2 and 4.', and: true, parts: { A: { hihat: E8, kick: K13, snare: K24 } }, seq: 'A A A A A A' }),
  kidLesson({ id: 'k-fill', name: 'First fill', drums: ['hihat', 'kick', 'snare', 'crash1'], say: 'Play your beat. Then four snares. Then crash!', parts: { A: { hihat: KQ, kick: K13, snare: K24 }, F: { snare: KQ }, C: { crash1: K1, kick: K1 } }, seq: 'A A A F C' }),
  kidLesson({ id: 'k-star', name: 'Rock star', drums: ['crash1', 'hihat', 'kick', 'snare'], bpm: 70, say: 'Your rock beat, a bit faster. Crash to start!', and: true, parts: { S: { crash1: K1, hihat: '..xxxxxx', kick: K13, snare: K24 }, A: { hihat: E8, kick: K13, snare: K24 }, C: { crash1: K1, kick: K1 } }, seq: 'S A A A S A A A C' }),
];
const kidById = id => KID_LESSONS.find(c => c.id === id);
// Stars out of three: generous, and one star opens the next lesson.
const kidStarsFor = pct => pct >= 85 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0;
const kidBest = () => (prefs.kidBest = prefs.kidBest || {});
const kidOpen = i => i === 0 || (kidBest()[KID_LESSONS[i - 1].id] || 0) >= 1 || !!prefs.kidAll;

// ---------- Spoken lines (the Mac's own voice; nothing leaves the computer) ----------
function kidSay(text) {
  if (prefs.kidVoice === false || !window.speechSynthesis) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 0.92; u.pitch = 1.05; speechSynthesis.speak(u); } catch (e) {}
}
const kidHush = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} };

// ---------- Drawing helpers ----------
const kdrum = (pad, size, label) => { const p = padInfo(pad) || {}; return `<i class="kdrum${p.cym ? ' cym' : ''}" style="--c:${p.color};--s:${size}rem">${label != null ? `<b>${label}</b>` : ''}</i>`; };
const kstars = n => `<span class="kstars">${[0, 1, 2].map(i => `<span${i < n ? ' class="on"' : ''}>★</span>`).join('')}</span>`;
const pcol = p => `var(--${p.col || 'snare'})`;

// ---------- Who's playing? ----------
const PCOLS = ['snare', 'tom1', 'tom2', 'tom3', 'kick', 'crash1', 'ride'];
screenApi.who = {
  i: 0, form: null,
  enter() { this.form = null; this.i = Math.max(0, profiles.list.findIndex(p => p.id === profiles.cur)); this.render(); },
  items() { return [...profiles.list.map(p => p.id), '+add']; },
  render() {
    const box = $('whoTiles'), f = $('whoForm');
    f.hidden = !this.form; box.hidden = !!this.form;
    if (this.form) return this.renderForm();
    box.innerHTML = profiles.list.map(p => `<div class="f ptile" data-id="${p.id}">
        ${kdrum(null, 8.5, esc(p.name.trim()[0] || '?').toUpperCase()).replace('--c:undefined', '--c:' + pcol(p))}
        <b>${esc(p.name)}</b><small>${p.kid ? 'Drum school' : p.id === profiles.cur ? 'Playing now' : '&nbsp;'}</small>
        <button class="edit" data-edit="${p.id}">Edit</button></div>`).join('') +
      `<div class="f ptile add" data-id="+add">${kdrum(null, 8.5, '+')}<b>Add player</b><small>&nbsp;</small></div>`;
    for (const t of box.children) t.onclick = e => { if (e.target.dataset.edit) return this.edit(e.target.dataset.edit); this.pick(t.dataset.id); };
    markFocus($('who'), box.children[this.i]);
  },
  pick(id) {
    if (id === '+add') return this.edit(null);
    profiles.cur = id; saveProfiles();
    try { sessionStorage.setItem('drumhero.picked', '1'); } catch (e) {}
    kidHush();
    location.reload();
  },
  // Adding or changing a player needs typing, so it is a small form for the keyboard and the mouse.
  edit(id) {
    const p = id ? profiles.list.find(x => x.id === id) : null;
    this.form = { id, name: p ? p.name : '', kid: p ? !!p.kid : false };
    this.render();
  },
  renderForm() {
    const f = $('whoForm'), fm = this.form, p = fm.id && profiles.list.find(x => x.id === fm.id);
    f.innerHTML = `<h2 style="margin:0;font-size:2.2rem">${p ? 'Change player' : 'New player'}</h2>
      <input type="text" id="whoName" maxlength="16" placeholder="Name" value="${esc(fm.name)}">
      <label><input type="checkbox" id="whoKid"${fm.kid ? ' checked' : ''}> Young player (Drum school)</label>
      <div class="btnrow"><button id="whoSave">${p ? 'Save' : 'Add player'}</button><button id="whoCancel">Cancel</button>
      ${p && p.id !== 'main' ? '<button id="whoDel">Remove player</button>' : ''}</div>`;
    const name = $('whoName'); setTimeout(() => name.focus(), 0);
    name.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this.save(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.cancel(); } };
    $('whoSave').onclick = () => this.save();
    $('whoCancel').onclick = () => this.cancel();
    if ($('whoDel')) $('whoDel').onclick = () => this.remove(p);
  },
  cancel() { this.form = null; this.render(); drawLegend(); },
  save() {
    const name = $('whoName').value.trim().slice(0, 16), kid = $('whoKid').checked;
    if (!name) { showBanner('Type a name first.'); return; }
    if (profiles.list.some(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== this.form.id)) { showBanner('There is already a player called ' + name + '.'); return; }
    let p = this.form.id && profiles.list.find(x => x.id === this.form.id);
    if (p) { p.name = name; p.kid = kid; }
    else {
      p = { id: 'p' + Date.now().toString(36), name, col: PCOLS[profiles.list.length % PCOLS.length], kid };
      profiles.list.push(p);
      seedPlayer(p.id, prefs);   // this kit's sound and latency settings; their own progress starts empty
    }
    saveProfiles();
    this.form = null; this.i = profiles.list.indexOf(p); this.render(); drawLegend();
    if (p.id === profiles.cur) $('whoChip').innerHTML = chipHtml();
  },
  remove(p) {
    if (!confirm(`Remove ${p.name}? Their songs, scores and settings in this browser are deleted.`)) return;
    try { for (const k of PER_PLAYER) localStorage.removeItem(playerKey(k, p.id)); } catch (e) {}
    profiles.list = profiles.list.filter(x => x !== p);
    const wasCur = profiles.cur === p.id;
    if (wasCur) profiles.cur = 'main';
    saveProfiles();
    if (wasCur) return this.pick('main');
    this.form = null; this.i = 0; this.render(); drawLegend();
  },
  nav(a) {
    if (this.form) { if (a === 'back') this.cancel(); return; }
    const n = this.items().length;
    if (a === 'up' || a === 'down') { this.i = wrap(this.i, a === 'up' ? -1 : 1, n); this.render(); }
    else if (a === 'select') this.pick(this.items()[this.i]);
    else if (a === 'back') { if (this.cameBack) go(player().kid ? 'kids' : 'home'); }
  },
  side(d) { this.nav(d < 0 ? 'up' : 'down'); },
  legend() { return this.form ? { back: 'Cancel' } : Object.assign({ up: 'Left', down: 'Right', select: 'Play' }, this.cameBack ? { back: 'Back' } : {}); },
};
const chipHtml = () => `<i style="--c:${pcol(player())}"></i>${esc(player().name)}`;

// ---------- Drum school ----------
// view: 'path' (the row of lessons), 'card' (one lesson: its drums and its line), 'done' (after playing: stars).
screenApi.kids = {
  i: 0, view: 'path', act: 0, res: null,
  enter(p) {
    $('kidWho').innerHTML = chipHtml();
    this.voiceBtn();
    if (p && p.result) {
      const r = p.result, c = r.chart, st = kidStarsFor(r.pct), best = kidBest();
      const was = best[c.id] || 0; best[c.id] = Math.max(was, st); savePrefs();
      this.i = KID_LESSONS.indexOf(c);
      const opened = was < 1 && st >= 1 && this.i + 1 < KID_LESSONS.length;
      this.res = { st, pct: r.pct, opened };
      this.view = 'done'; this.act = st >= 1 && this.i + 1 < KID_LESSONS.length ? 1 : 0;
      kidSay(st === 3 ? `Amazing, ${player().name}! Three stars!` : st === 2 ? `Great job, ${player().name}!` : st === 1 ? `Good try, ${player().name}! You got a star.` : `Let's try that one again, ${player().name}.`);
      if (st === 3 && typeof skConfetti === 'function') try { skConfetti(90); } catch (e) {}
    } else if (p && p.keep && this.view !== 'path') { this.view = 'card'; this.act = 0; }
    else {
      this.view = 'path';
      // Start on the first lesson not yet at three stars that is open.
      const best = kidBest(); let k = KID_LESSONS.findIndex((c, i) => kidOpen(i) && (best[c.id] || 0) < 3);
      if (k < 0) k = KID_LESSONS.length - 1;
      if (!p || !p.stay) this.i = k;
    }
    this.render();
  },
  voiceBtn() { $('kidVoice').textContent = prefs.kidVoice === false ? '🔇 Voice off' : '🔊 Voice on'; },
  render() {
    const path = $('kidPath'), card = $('kidCard');
    path.hidden = this.view !== 'path'; card.hidden = this.view === 'path';
    if (this.view === 'path') return this.renderPath();
    this.renderCard();
  },
  renderPath() {
    const best = kidBest(), n = KID_LESSONS.length, show = 5, from = Math.max(0, Math.min(n - show, this.i - 2));
    const html = [];
    for (let i = from; i < Math.min(n, from + show); i++) {
      const c = KID_LESSONS[i], open = kidOpen(i), drums = c.drums.slice(0, 3);
      const size = drums.length === 1 ? 8 : drums.length === 2 ? 6.2 : 5;
      html.push(`<div class="f klesson${open ? '' : ' locked'}${(i === from && from > 0) || (i === from + show - 1 && i < n - 1) ? ' edge' : ''}" data-i="${i}">
        <span class="num">${i + 1}</span><div class="kdrums">${drums.map(d => kdrum(d, size)).join('')}</div>
        <b>${esc(c.title)}</b>${kstars(best[c.id] || 0)}</div>`);
    }
    $('kidPath').innerHTML = html.join('');
    for (const t of $('kidPath').children) t.onclick = () => { this.i = +t.dataset.i; this.choose(); };
    markFocus($('kids'), $('kidPath').querySelector(`[data-i="${this.i}"]`));
  },
  renderCard() {
    const c = KID_LESSONS[this.i], card = $('kidCard');
    let acts;
    if (this.view === 'card') {
      card.innerHTML = `<h2>${esc(c.title)}</h2>
        <div class="kdrums">${c.drums.map(d => `<div class="kd">${kdrum(d, 6.5)}<span>${esc((padInfo(d) || {}).name || d)}</span></div>`).join('')}</div>
        <p>${esc(c.say)}</p><div class="acts"></div>`;
      acts = [['▶ Play', () => this.play(), 'snare'], ['Back', () => this.toPath(), 'tom3']];
    } else {
      const r = this.res, last = this.i + 1 >= KID_LESSONS.length;
      const word = r.st === 3 ? 'Amazing!' : r.st === 2 ? 'Great job!' : r.st === 1 ? 'Good try!' : 'Try again!';
      card.innerHTML = `<h2>${word}</h2><div class="big">${kstars(r.st)}</div>
        <p>${r.opened ? 'A new lesson is open!' : r.st ? esc(c.title) : 'Watch the drums come down, and hit when they reach the bottom.'}</p><div class="acts"></div>`;
      acts = [['Again', () => this.play(), 'tom1']];
      if (!last && kidOpen(this.i + 1)) acts.push(['Next ▶', () => { this.i++; this.view = 'card'; this.act = 0; this.render(); drawLegend(); kidSay(KID_LESSONS[this.i].say); }, 'snare']);
      acts.push(['Lessons', () => this.toPath(), 'tom3']);
    }
    this.acts = acts; this.act = Math.min(this.act, acts.length - 1);
    const box = card.querySelector('.acts');
    box.innerHTML = acts.map(([t, , col], k) => `<div class="f act" data-k="${k}" style="--c:var(--${col})">${t}</div>`).join('');
    for (const b of box.children) b.onclick = () => { this.act = +b.dataset.k; acts[this.act][1](); };
    markFocus($('kids'), box.children[this.act]);
  },
  choose() {
    if (!kidOpen(this.i)) { kidSay('Get a star on the lesson before this one to open it.'); showBanner('Get a star on lesson ' + this.i + ' to open this one.'); return this.render(); }
    this.view = 'card'; this.act = 0; this.render(); drawLegend();
    kidSay(KID_LESSONS[this.i].say);
  },
  toPath() { kidHush(); this.view = 'path'; this.render(); drawLegend(); },
  play() {
    kidHush();
    const c = KID_LESSONS[this.i];
    stopGame(false);
    cur = c;
    rd = { section: 'all', bpm: c.bpm, loop: 1, mode: 'practice' };
    go('play');
  },
  nav(a) {
    if (this.view === 'path') {
      if (a === 'up' || a === 'down') { this.i = Math.max(0, Math.min(KID_LESSONS.length - 1, this.i + (a === 'up' ? -1 : 1))); this.render(); }
      else if (a === 'select') this.choose();
      else if (a === 'back') { screenApi.who.cameBack = true; go('who'); }
      return;
    }
    if (a === 'up' || a === 'down') { this.act = wrap(this.act, a === 'up' ? -1 : 1, this.acts.length); this.render(); }
    else if (a === 'select') this.acts[this.act][1]();
    else if (a === 'back') this.toPath();
    else if (a === 'info' && this.view === 'card') kidSay(KID_LESSONS[this.i].say);
  },
  side(d) { this.nav(d < 0 ? 'up' : 'down'); },
  legend() {
    if (this.view === 'path') return { up: 'Left', down: 'Right', select: 'Open', back: 'Players' };
    return Object.assign({ up: 'Left', down: 'Right', select: 'Go', back: 'Lessons' }, this.view === 'card' ? { info: 'Say it again' } : {});
  },
};
// No kit yet (Chrome has not been allowed MIDI): Drum school has its own Connect kit button, as Home has.
$('kidConnect').onclick = () => $('connect').click();
const kidKitChanged = kitChanged;
// With the player chip on Home, the kit chip shows only when a kit is connected: with none, the Connect kit button says it.
kitChanged = function () { kidKitChanged(); $('kidConnect').hidden = !!input; $('dot').parentNode.style.display = input ? '' : 'none'; };
kitChanged();
$('kidConnect').hidden = !!input;
$('kidVoice').onclick = () => { prefs.kidVoice = prefs.kidVoice === false; savePrefs(); screenApi.kids.voiceBtn(); if (prefs.kidVoice) kidSay('Voice on.'); else kidHush(); };
$('kidWho').onclick = () => { screenApi.who.cameBack = true; go('who'); };
$('whoChip').innerHTML = chipHtml();
$('whoChip').onclick = () => { screenApi.who.cameBack = true; go('who'); };

// ---------- Counting while a Drum school lesson plays ----------
// "1 2 3 4" (or "1 & 2 & 3 & 4 &") over the highway, the count that is now lit. Called from the game loop each frame.
let kidCountKey = '';
function kidCount(g, songT) {
  const el = $('kidCount');
  if (!g || !g.chart.kid) { if (!el.hidden) el.hidden = true; return; }
  const beats = Math.max(2, Math.round(g.chart.pulses)), and = !!g.chart.and;
  let on = -1;
  if (songT >= 0 && songT < g.end) { const b = barNoAt(g, songT), k = Math.floor(b.into + 1e-6); on = and ? k * 2 + ((b.into - k) >= 0.5 ? 1 : 0) : k; }
  const key = beats + ':' + and + ':' + on;
  if (key === kidCountKey && !el.hidden) return;
  kidCountKey = key; el.hidden = on < 0;
  const cells = [];
  for (let k = 0; k < beats; k++) { cells.push(`<u${(and ? k * 2 : k) === on ? ' class="on"' : ''}>${k + 1}</u>`); if (and) cells.push(`<u class="and${k * 2 + 1 === on ? ' on' : ''}">&amp;</u>`); }
  el.innerHTML = cells.join('');
}
// The count goes away with the song.
const kidStopGame = stopGame;
stopGame = function (showResults) { const el = $('kidCount'); if (el) el.hidden = true; kidCountKey = ''; return kidStopGame(showResults); };

// ---------- Start: who is playing ----------
// The first time this build runs, the players are written down (the progress already here is the first player's).
try { if (!localStorage.getItem(PROFILE_KEY)) saveProfiles(); } catch (e) {}
{
  let picked = false; try { picked = !!sessionStorage.getItem('drumhero.picked'); } catch (e) {}
  // A test browser (navigator.webdriver) starts where it always has; the players screen is one click away.
  if (profiles.list.length > 1 && !picked && !navigator.webdriver) { screenApi.who.cameBack = false; go('who'); }
  else if (player().kid) go('kids');
}
