// V2 lesson loader. Adds the lesson charts in /lessons to "My songs" (with their audio) for every player who is not a
// young player, whoever happens to be playing when the page opens. Each player keeps their own record of which
// lessons (and which revision) they have, in their own saved data, so a lesson installed while Joshua was playing
// still reaches Michael. A lesson is matched by its fixed key (lessonKey), so renaming a song does not cut it off from
// later corrections, its video or its slowed copies; songs added by earlier builds are matched by title once.
// The recording is kept once per lesson file (audioRef "lesson:<file>") and shared by every version and player.
// Nothing is reported as added unless the save reached the disk.
window.lessonFor = (list, c) => c && c.user && (list.find(x => c.lessonKey && x.key === c.lessonKey) || list.find(x => !c.lessonKey && x.title === c.title)) || null;
window.dhLessons = (async () => {
  if (window.dhReady) await window.dhReady;
  const DONE = 'drumhero.lessons.v1';
  let list; try { list = await (await fetch('/lessons/manifest.json', { cache: 'no-store' })).json(); } catch (e) { return { skipped: 'no manifest' }; }
  if (!Array.isArray(list)) return { skipped: 'bad manifest' };
  // The record kept by builds before V2 (one for everybody) still counts for the first player.
  let legacy = {}; try { const d = JSON.parse(localStorage.getItem('dhLessonsLoaded') || '{}'); if (Array.isArray(d)) d.forEach(k => legacy[k] = 1); else legacy = d || {}; } catch (e) {}
  const players = profiles.list.filter(p => !p.kid);
  const audioHave = new Set(window.__dhAudioKeys || []);
  const fileCache = new Map();
  async function ensureAudio(file) {
    const key = 'lesson:' + file;
    if (audioHave.has(key)) return key;
    if (!fileCache.has(file)) fileCache.set(file, (async () => {
      const blob = await (await fetch('/lessons/' + file, { cache: 'no-store' })).blob();
      await idbPut(key, new File([blob], file, { type: blob.type || 'audio/wav' }));
      audioHave.add(key); return key;
    })());
    return fileCache.get(file);
  }
  const report = { added: 0, updated: 0, failed: 0, repaired: 0, missing: [] };
  const failedBefore = store.failed;
  for (const p of players) {
    const mine = p.id === profiles.cur;
    const charts = mine ? userCharts : store.get(CHARTS_KEY, [], p.id);
    let done = store.get(DONE, null, p.id);
    if (!done) done = p.id === 'main' ? Object.assign({}, legacy) : {};
    let changed = false;
    for (const l of list) {
      if (!l || !l.key || !l.chart) continue;
      const rev = l.rev || 1;
      const have = charts.find(c => c.user && c.lessonKey === l.key) || charts.find(c => c.user && !c.lessonKey && c.title === l.title);
      if (have && !done[l.key]) done[l.key] = 1;
      if (have && !have.lessonKey) { have.lessonKey = l.key; changed = true; }
      if ((done[l.key] || 0) >= rev) continue;
      try {
        const c = await (await fetch('/lessons/' + l.chart, { cache: 'no-store' })).json();
        c.id = have ? have.id : newId(); c.user = true; c.pack = 'My songs'; c.lessonKey = l.key; delete c.packed;
        if (have && have.title !== l.title) c.title = have.title;        // a song renamed by the player keeps its name
        if (l.audio) { c.audioRef = await ensureAudio(l.audio); c.audioName = l.audio; if (c.audioOffset == null) c.audioOffset = 0; }
        if (have) { charts[charts.indexOf(have)] = c; if (mine && typeof cur !== 'undefined' && cur && cur.id === c.id) loadChart(c.id); report.updated += mine ? 1 : 0; }
        else { charts.push(c); report.added += mine ? 1 : 0; }
        done[l.key] = rev; changed = true;
      } catch (e) { report.failed++; console.warn('Lesson not added:', l.title, e); }
    }
    // A lesson song whose recording is not in this browser (after a restore, or a cleared store) gets it back from the folder.
    for (const c of charts) {
      if (!c.user || !c.audioName || audioHave.has(c.audioRef || 'audio:' + c.id)) continue;
      const l = window.lessonFor(list, c);
      if (l && l.audio) { try { c.audioRef = await ensureAudio(l.audio); c.audioName = l.audio; changed = true; report.repaired++; } catch (e) { report.missing.push(c.title); } }
      else if (mine) report.missing.push(c.title);
    }
    if (changed) { if (mine) { userCharts = charts; saveCharts(); } else store.set(CHARTS_KEY, charts, p.id); }
    store.set(DONE, done, p.id);
  }
  await window.dhFlush();
  const saved = store.failed === failedBefore;
  if (typeof refreshSettings === 'function') try { refreshSettings(); } catch (e) {}
  if (typeof screen !== 'undefined' && screen === 'home') try { screenApi.home.render(); } catch (e) {}
  const msg = !saved ? 'New lessons could not be saved: the browser has no room left.'
    : [report.added ? `Added ${report.added} lesson${report.added > 1 ? 's' : ''} to My songs.` : '', report.updated ? `Updated ${report.updated} lesson${report.updated > 1 ? 's' : ''}.` : '',
      report.repaired ? `Brought back ${report.repaired} recording${report.repaired > 1 ? 's' : ''}.` : ''].filter(Boolean).join(' ');
  if (msg) { try { showBanner(msg); } catch (e) {} }
  // After a restore: name the recordings the player attached by hand, which a backup cannot hold.
  let restored = false; try { restored = sessionStorage.getItem('drumhero.restored') === '1'; sessionStorage.removeItem('drumhero.restored'); } catch (e) {}
  if (restored && report.missing.length) setTimeout(() => { try { showBanner(`Not in the backup: the recording${report.missing.length > 1 ? 's' : ''} you attached to ${report.missing.slice(0, 3).map(t => '"' + clipWords(t, 4) + '"').join(', ')}${report.missing.length > 3 ? ` and ${report.missing.length - 3} more` : ''}. Attach ${report.missing.length > 1 ? 'them' : 'it'} again.`); } catch (e) {} }, msg ? 9500 : 0);
  report.saved = saved;
  return report;
})();

// Lesson video for Drum Hero (personal practice only; the video files live on this Mac and are never in a shared build).
// A lesson in lessons/manifest.json with a "video" field gets two extra rows on the Ready screen:
//   Video:      Off | Lesson (the teacher's video fills the screen while he teaches, then shrinks into the corner as the
//               song comes in) | Notation (video on top, a scrolling drum staff below; notes light green when hit, red when missed)
//   His drums:  Off | Quiet | Full (the teacher's own drums, split from the video's sound; the game's drum sounds stay off)
// The video is muted while the song plays: what is heard is the lesson's band-and-voice recording (the stems file), steered
// by the game's own clock, and the video follows that same clock.
(async () => {
  if (window.dhReady) await window.dhReady;
  if (typeof screenApi === 'undefined' || !screenApi.ready || !screenApi.play) return;
  const KEY = 'dhLessonVideo.v1';
  let store = {}; try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  const MODES = [['off', 'Off'], ['lesson', 'Lesson'], ['notation', 'Notation']];
  const GUIDES = [['off', 'Off', 0], ['quiet', 'Quiet', 0.3], ['full', 'Full', 1]];
  let list = [];
  const ready = fetch('/lessons/manifest.json', { cache: 'no-store' }).then(r => r.json()).then(l => { list = (l || []).filter(x => x.video); }).catch(() => {});
  const entryFor = c => window.lessonFor(list, c);
  const modeOf = c => (store[c.title] && store[c.title].mode) || 'lesson';
  const guideOf = c => (store[c.title] && store[c.title].guide) || 'off';
  const setOpt = (c, k, v) => { store[c.title] = Object.assign({}, store[c.title], { [k]: v }); save(); };
  const guideGain = c => (GUIDES.find(g => g[0] === guideOf(c)) || GUIDES[0])[2];

  // ---------- the video element and its layers (inside the Play screen, under the HUD and the pause menu) ----------
  const css = document.createElement('style');
  css.textContent = `
  #lv { position: absolute; inset: 0; pointer-events: none; display: none; }
  #lv.on { display: block; }
  #lv video { position: absolute; background: #000; object-fit: contain; transition: all 1.4s cubic-bezier(.4,.1,.2,1); }
  #lv .shade { position: absolute; inset: 0; background: #000; opacity: 0; transition: opacity 1.4s; }
  #lv.intro .shade { opacity: 1; }
  #lv.intro video { left: 0; top: 0; width: 100%; height: 100%; border-radius: 0; }
  #lv.corner video { right: 1.2rem; top: 11rem; width: 21vw; height: calc(21vw * 9 / 16); border-radius: .8rem;
    box-shadow: 0 .6rem 2rem rgba(0,0,0,.6), 0 0 0 2px rgba(255,255,255,.18); }
  #lv.corner.hidevid video { opacity: 0; }
  #lv.nota .shade { opacity: .96; background: #07090d; }
  #lv.nota video { left: 50%; top: 5.6rem; transform: translateX(-50%); width: min(92vw, calc((57vh - 5.6rem) * 16 / 9)); height: calc(57vh - 5.6rem); border-radius: .8rem; }
  #lv canvas { position: absolute; left: 2vw; right: 2vw; width: 96vw; bottom: 1.2rem; height: 36vh; display: none; border-radius: .8rem; }
  #lv.nota canvas { display: block; }
  #lv .cap { position: absolute; left: 50%; top: 1.2rem; transform: translateX(-50%); padding: .55rem 1.2rem; border-radius: 2rem;
    background: rgba(0,0,0,.55); color: #e8f4f4; font: 700 1.05rem/1.2 inherit; letter-spacing: .02em; opacity: 0; transition: opacity .6s; }
  #lv.intro .cap { opacity: 1; }
  #play.lv-intro .hud, #play.lv-intro #sectionTag, #play.lv-intro .legend, #play.lv-intro #quit { opacity: 0; }
  #play.lv-nota #judge, #play.lv-nota #sectionTag, #play.lv-nota #highway, #play.lv-nota #laneNames, #play.lv-nota #kickTag, #play.lv-intro #kickTag, #play.lv-intro #laneNames { visibility: hidden; }
  `;
  document.head.appendChild(css);
  const wrapEl = document.createElement('div'); wrapEl.id = 'lv';
  wrapEl.innerHTML = '<div class="shade"></div><video playsinline preload="auto"></video><canvas></canvas><div class="cap"></div>';
  const play = $('play'); play.insertBefore(wrapEl, $('highway').nextSibling);
  const vid = wrapEl.querySelector('video'), cnv = wrapEl.querySelector('canvas'), cap = wrapEl.querySelector('.cap');
  let vidFor = '', vidUrl = null;
  async function loadVideo(e) {
    if (vidFor === e.video) return;
    vidFor = e.video;
    if (vidUrl) { URL.revokeObjectURL(vidUrl); vidUrl = null; }
    // Fetched whole into memory, so the video can be jumped about in freely (the little local server does not do ranges).
    try { const b = await (await fetch('/lessons/' + e.video, { cache: 'no-store' })).blob(); if (vidFor !== e.video) return;
      vidUrl = URL.createObjectURL(new Blob([b], { type: /\.webm$/i.test(e.video) ? 'video/webm' : 'video/mp4' })); vid.src = vidUrl; }
    catch (err) { vidFor = ''; showBanner('Lesson video not found: ' + e.video); }
  }

  // ---------- Ready screen: two extra rows ----------
  const MY = ['video', 'guide'];
  const baseRows = RD_ROWS.filter(r => !MY.includes(r));
  function syncRows() {
    const e = entryFor(cur);
    RD_ROWS.length = 0; RD_ROWS.push(...baseRows, ...(e ? (cur.drumStem ? MY : ['video']) : []));
    if (rdUi.i >= RD_ROWS.length) rdUi.i = 0;
    if (e) loadVideo(e);
    return e;
  }
  const origChange = changeChoice;
  changeChoice = function (row, d, fine) {
    if (row === 'video' || row === 'guide') {
      const opts = row === 'video' ? MODES : GUIDES, now = row === 'video' ? modeOf(cur) : guideOf(cur);
      const i = Math.max(0, opts.findIndex(o => o[0] === now));
      setOpt(cur, row === 'video' ? 'mode' : 'guide', opts[((i + d) % opts.length + opts.length) % opts.length][0]);
      return;
    }
    return origChange(row, d, fine);
  };
  const R = screenApi.ready, origRender = R.render, origNav = R.nav, origEnter = R.enter, origLegend = R.legend;
  R.render = function () {
    const e = syncRows();
    origRender.call(this);
    if (!e) return;
    for (const row of MY) {
      const d = $('rdOpts').querySelector(`[data-row="${row}"]`); if (!d) continue;
      d.classList.remove('off'); d.classList.remove('adj');
      const val = row === 'video' ? MODES.find(m => m[0] === modeOf(cur))[1] : GUIDES.find(g => g[0] === guideOf(cur))[1];
      d.firstElementChild.textContent = row === 'video' ? 'Video' : 'His drums';
      const span = d.querySelector('b > span'); if (span) span.textContent = val;
    }
  };
  R.enter = function (p) { syncRows(); return origEnter.call(this, p); };
  R.nav = function (a) {
    const row = RD_ROWS[rdUi.i];
    if (MY.includes(row) && (a === 'select' || ((a === 'up' || a === 'down') && rdUi.adj))) {
      rdUi.adj = false; changeChoice(row, a === 'down' ? -1 : 1); return this.render();
    }
    return origNav.call(this, a);
  };
  R.legend = function () { const row = RD_ROWS[rdUi.i]; if (MY.includes(row)) return { up: 'Up', down: 'Down', select: 'Change', back: 'Back', info: 'Listen' }; return origLegend.call(this); };

  // ---------- sound: no game drums for a video lesson; his drums at the chosen level ----------
  const vidRun = g => g && !g.calib && g.chart && entryFor(g.chart) && g.chart === cur;
  const origBacking = playBacking;
  playBacking = function (g, n, t) { if (vidRun(g)) return; return origBacking(g, n, t); };
  const origLevel = stemLevel;
  stemLevel = function () {
    origLevel();
    const g = game;
    if (g && vidRun(g)) { const v = g.listen ? 1 : guideGain(g.chart); for (const n of stemNodes.values()) n.dg.gain.value = v; }
  };

  // ---------- Play: the intro, then the song ----------
  const P = screenApi.play, origPlayEnter = P.enter, origPlayNav = P.nav;
  let fixing = false;
  let intro = null;     // { p, handT, t0 } while the teacher's intro plays
  let runMode = 'off', runG = null;
  const vOff = e => e.videoOffset || 0;     // video time minus recording time (0 when the recording comes from this video)
  function setLayer(cls) {
    wrapEl.className = cls ? 'on ' + cls : '';
    play.classList.toggle('lv-intro', cls === 'intro');
    play.classList.toggle('lv-nota', cls === 'nota');
  }
  P.enter = function (p) {
    p = p || {};
    const e = !p.calib && entryFor(cur), mode = e ? modeOf(cur) : 'off';
    runMode = mode; runG = null; intro = null;
    if (!e || mode === 'off') { setLayer(''); vid.pause(); return origPlayEnter.call(this, p); }
    vid.muted = true;
    const perf = isPerform(), from = perf || rd.section === 'all' ? 0 : cur.sections[rd.section].bar;
    if (mode === 'lesson' && from === 0 && !p.listen && vid.src) {
      // The intro: from the start of the video (or "teachStart") until the count-in of bar 1.
      const bpm = perf ? cur.bpm : rd.bpm, rate = bpm / cur.bpm, tm = cur.tempo && cur.tempo.length ? cur.tempo[0].bpm : cur.bpm;
      const countIn = Math.max(2, Math.round(cur.pulses)) * 60 / (tm * rate) + 0.3;
      const songV = (cur.audioOffset || 0) / 1000 + vOff(e);
      const handT = songV - countIn / rate;
      const teach0 = e.teachStart != null ? e.teachStart : 0;
      if (handT > teach0 + 2) {
        intro = { p, handT };
        setLayer('intro');
        cap.textContent = 'Lesson intro · Select pad or Enter skips · Back pad or Esc leaves';
        vid.muted = false; vid.volume = Math.min(1, prefs.audVol / 100); vid.playbackRate = 1;
        vid.currentTime = teach0;
        vid.play().catch(() => {});
        return;
      }
    }
    setLayer(mode === 'notation' ? 'nota' : 'corner');
    return origPlayEnter.call(this, p);
  };
  function endIntro(skip) {
    const it = intro; if (!it) return;
    intro = null;
    if (skip) vid.currentTime = Math.max(0, it.handT);
    setLayer('corner');                       // the video shrinks into the corner as the song comes in
    origPlayEnter.call(P, it.p);
  }
  P.nav = function (a) {
    if (intro) { if (a === 'select') endIntro(true); else if (a === 'back') { intro = null; vid.pause(); setLayer(''); go('ready'); } return; }
    return origPlayNav.call(this, a);
  };
  window.addEventListener('keydown', ev => {
    if (!intro || screen !== 'play') return;
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); endIntro(true); }
    else if (ev.key === 'Escape') { ev.preventDefault(); P.nav('back'); }
  }, true);
  // Pads during the intro (the game ignores them while it thinks a song is on).
  const padT = {};
  window.addEventListener('drumhit', ev => {
    const { pad, velocity, time } = ev.detail || {};
    if (!intro || !pad || velocity < 20 || (padT[pad] && time - padT[pad] < 150)) return; padT[pad] = time;
    if (pad === prefs.menuPads.select) endIntro(true); else if (pad === prefs.menuPads.back) P.nav('back');
  });
  // V hides or shows the corner video during a song.
  window.addEventListener('keydown', ev => { if (screen === 'play' && (ev.key === 'v' || ev.key === 'V') && wrapEl.classList.contains('corner')) wrapEl.classList.toggle('hidevid'); });

  // ---------- each frame: keep the video on the game's clock; draw the staff ----------
  function want(g, songT) {
    const cp = chartPos(g, songT), pos = cp.pos < 0 ? cp.pos : cp.pos % g.span;
    return { t: (g.t0 + pos + (g.chart.audioOffset || 0)) / 1000 + vOff(entryFor(g.chart)), rate: cp.rate };
  }
  function tick() {
    requestAnimationFrame(tick);
    if (screen !== 'play') { if (wrapEl.classList.contains('on')) { setLayer(''); vid.pause(); } intro = null; return; }
    if (intro) { if (vid.currentTime >= intro.handT || vid.ended) endIntro(false); return; }
    const g = game;
    if (runMode === 'off' || !g || !vidRun(g)) return;
    runG = g;
    if (g.paused) { if (!vid.paused) vid.pause(); if (runMode === 'notation') drawStaff(g, g.pauseT); return; }
    const songT = performance.now() - g.start;
    // The intro's own sound carries on through the count-in; at bar 1 the lesson recording takes over.
    if (!vid.muted && songT > -60) vid.muted = true;
    const w = want(g, songT);
    if (w.t < 0 || songT > g.end + 500) { if (!vid.paused) vid.pause(); }
    else if (vid.readyState >= 2) {
      const err = w.t - vid.currentTime;
      if (Math.abs(err) > 0.35) { vid.currentTime = w.t + 0.03; fixing = false; }
      else {
        // Left alone while it is within 45 ms; once outside, nudged until it is within 8 ms, then left alone again.
        if (Math.abs(err) > 0.045) fixing = true; else if (Math.abs(err) < 0.008) fixing = false;
        const r = fixing ? Math.max(0.25, w.rate * (1 + Math.max(-0.1, Math.min(0.1, err * 1.5)))) : w.rate;
        if (Math.abs(vid.playbackRate - r) > 0.002) vid.playbackRate = r;
      }
      if (vid.paused) vid.play().catch(() => {});
    }
    if (runMode === 'notation') drawStaff(g, songT);
  }
  requestAnimationFrame(tick);
  window.lessonVideoState = () => ({ intro: !!intro, mode: runMode, cls: wrapEl.className, v: vid.currentTime, rate: vid.playbackRate, muted: vid.muted,
    paused: vid.paused, want: game && vidRun(game) ? want(game, performance.now() - game.start).t : null });

  // ---------- the scrolling staff ----------
  // Steps above the bottom line (E4 = 0), standard drum key.
  const STEP = { kick: 1, tom3: 3, snare: 5, tom2: 6, tom1: 7, ride: 8, hihat: 9, crash1: 10, crash2: 11, hhpedal: -2 };
  const XHEAD = { hihat: 1, ride: 1, crash1: 1, crash2: 1, hhpedal: 1 };
  const FOOT = { kick: 1, hhpedal: 1 };
  const INK = '#1c2230', HIT = '#16a34a', MISS = '#e5322b', PAPER = '#f3efe4';
  function drawStaff(g, songT) {
    const dpr = window.devicePixelRatio || 1, W = cnv.clientWidth, H = cnv.clientHeight;
    if (cnv.width !== Math.round(W * dpr) || cnv.height !== Math.round(H * dpr)) { cnv.width = Math.round(W * dpr); cnv.height = Math.round(H * dpr); }
    const cx = cnv.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.fillStyle = PAPER; cx.fillRect(0, 0, W, H);
    const sp = H / 13.4, half = sp / 2, base = sp * 0.5 + 17 * half;           // line spacing; y of the bottom line (room for beams above, feet below)
    const yOf = s => base - s * half;
    // About two bars ahead and half a bar behind.
    const bars = g.beats.filter(b => b.bar); const barMs = bars.length > 1 ? (bars[bars.length - 1].t - bars[0].t) / (bars.length - 1) : g.beatMs * 4;
    const k = (W * 0.74) / (2 * barMs), px = W * 0.2, xOf = t => px + (t - songT) * k;
    const tMin = songT - (px + 20) / k, tMax = songT + (W - px + 20) / k;
    cx.strokeStyle = INK; cx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) { cx.beginPath(); cx.moveTo(0, yOf(i * 2)); cx.lineTo(W, yOf(i * 2)); cx.stroke(); }
    // Bar lines and bar numbers.
    cx.font = `700 ${Math.round(sp * 0.7)}px system-ui, sans-serif`; cx.fillStyle = '#6b6f7a';
    let barNo = 0;
    for (const b of g.beats) {
      if (!b.bar) continue; barNo++;
      if (b.t < tMin || b.t > tMax) continue;
      const x = xOf(b.t) - sp * 0.9;
      cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(x, yOf(0)); cx.lineTo(x, yOf(8)); cx.stroke();
      const bn = Math.floor(chartPos(g, b.t + 1).pos >= 0 ? (g.from || 0) + 1 + Math.round(((chartPos(g, b.t + 1).pos % g.span) / g.span) * ((g.to || 0) - (g.from || 0))) : 0);
      if (bn) cx.fillText(String(bn), x + 4, yOf(12.4));
    }
    // Notes in view, grouped by beat for beams.
    const vis = [];
    for (const n of g.notes) { if (n.t < tMin) continue; if (n.t > tMax) break; if (STEP[n.pad] == null) continue; vis.push(n); }
    const colOf = n => n.judged === 'miss' ? MISS : n.judged && n.judged !== 'listen' && n.judged !== 'skip' ? HIT : INK;
    const stemTop = yOf(15), stemBot = yOf(-6);
    // Hand notes: one stem per moment, up; feet: down.
    const groups = new Map();
    for (const n of vis) { const key = (FOOT[n.pad] ? 'f' : 'h') + Math.round(n.t); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(n); }
    const hands = [], feet = [];
    for (const [key, ns] of groups) (key[0] === 'f' ? feet : hands).push({ t: ns[0].t, ns, x: xOf(ns[0].t) });
    hands.sort((a, b) => a.t - b.t); feet.sort((a, b) => a.t - b.t);
    const hr = half * 1.05;
    for (const grp of [...hands, ...feet]) {
      const up = !FOOT[grp.ns[0].pad];
      let col = INK; if (grp.ns.some(n => colOf(n) === MISS)) col = MISS; else if (grp.ns.every(n => colOf(n) === HIT)) col = HIT;
      cx.strokeStyle = col; cx.lineWidth = 1.6;
      const sx = grp.x + (up ? hr : -hr);
      const ys = grp.ns.map(n => yOf(STEP[n.pad]));
      cx.beginPath(); cx.moveTo(sx, up ? Math.max(...ys) : Math.min(...ys)); cx.lineTo(sx, up ? stemTop : stemBot); cx.stroke();
      grp.sx = sx; grp.col = col;
    }
    // Beams: notes within one beat are joined; a 16th or shorter gets a second beam.
    const beat = g.beatMs;
    const beamSet = (arr, y, dir) => {
      let i = 0;
      while (i < arr.length) {
        const bi = Math.floor((arr[i].t - (g.countTo || 0) + 1) / beat); let j = i;
        while (j + 1 < arr.length && Math.floor((arr[j + 1].t - (g.countTo || 0) + 1) / beat) === bi) j++;
        if (j > i) {
          cx.strokeStyle = arr[i].col === arr[j].col ? arr[i].col : INK; cx.lineWidth = half * 0.75;
          cx.beginPath(); cx.moveTo(arr[i].sx, y); cx.lineTo(arr[j].sx, y); cx.stroke();
          for (let m = i; m < j; m++) if (arr[m + 1].t - arr[m].t <= beat / 4 + 2) { cx.beginPath(); cx.moveTo(arr[m].sx, y + dir * half * 1.2); cx.lineTo(arr[m + 1].sx, y + dir * half * 1.2); cx.stroke(); }
        } else if (arr[i + 1] && arr[i + 1].t - arr[i].t < beat * 0.9 || (!arr[i + 1] && false)) {
          // A lone short note: a flag.
          cx.strokeStyle = arr[i].col; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(arr[i].sx, y); cx.quadraticCurveTo(arr[i].sx + sp, y + dir * sp * 0.6, arr[i].sx + sp * 0.6, y + dir * sp * 1.5); cx.stroke();
        }
        i = j + 1;
      }
    };
    beamSet(hands, stemTop, 1); beamSet(feet, stemBot, -1);
    // Heads (after stems so they sit on top), with a glow for the last moment's judgement.
    const now = songT;
    for (const n of vis) {
      const x = xOf(n.t), y = yOf(STEP[n.pad]), col = colOf(n);
      if (col !== INK && Math.abs(now - n.t) < 260) { cx.fillStyle = col === HIT ? 'rgba(22,163,74,.22)' : 'rgba(229,50,43,.22)'; cx.beginPath(); cx.arc(x, y, hr * 2.6, 0, 7); cx.fill(); }
      cx.strokeStyle = col; cx.fillStyle = col;
      if (STEP[n.pad] >= 10) { cx.lineWidth = 1.2; cx.strokeStyle = INK; cx.beginPath(); cx.moveTo(x - hr * 1.7, yOf(10)); cx.lineTo(x + hr * 1.7, yOf(10)); cx.stroke(); if (STEP[n.pad] >= 12) { cx.beginPath(); cx.moveTo(x - hr * 1.7, yOf(12)); cx.lineTo(x + hr * 1.7, yOf(12)); cx.stroke(); } cx.strokeStyle = col; }
      if (XHEAD[n.pad] && n.art !== 'bell') {
        cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(x - hr, y - hr * 0.9); cx.lineTo(x + hr, y + hr * 0.9); cx.moveTo(x - hr, y + hr * 0.9); cx.lineTo(x + hr, y - hr * 0.9); cx.stroke();
        if (n.pad === 'hihat' && n.art === 'open') { cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, yOf(13.5), hr * 0.6, 0, 7); cx.stroke(); }
      } else if (n.pad === 'ride' && n.art === 'bell') {
        cx.beginPath(); cx.moveTo(x, y - hr); cx.lineTo(x + hr, y); cx.lineTo(x, y + hr); cx.lineTo(x - hr, y); cx.closePath(); cx.fill();
      } else {
        cx.save(); cx.translate(x, y); cx.rotate(-0.35); cx.beginPath(); cx.ellipse(0, 0, hr * 1.12, hr * 0.8, 0, 0, 7);
        if (n.art === 'xstick') { cx.restore(); cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, hr, 0, 7); cx.stroke(); cx.beginPath(); cx.moveTo(x - hr * .7, y - hr * .7); cx.lineTo(x + hr * .7, y + hr * .7); cx.stroke(); }
        else { cx.fill(); cx.restore(); }
      }
      if (n.v >= 110 && !XHEAD[n.pad]) { cx.lineWidth = 1.5; cx.beginPath(); const ay = FOOT[n.pad] ? yOf(-3.4) : yOf(16.4); cx.moveTo(x - hr, ay - 3); cx.lineTo(x + hr, ay); cx.lineTo(x - hr, ay + 3); cx.stroke(); }
    }
    // The playhead.
    cx.fillStyle = 'rgba(56,189,248,.16)'; cx.fillRect(px - 10, 0, 20, H);
    cx.fillStyle = '#0ea5e9'; cx.fillRect(px - 1.5, yOf(17), 3, yOf(-7) - yOf(17));
    // Running tally, top left.
    let hit = 0, miss = 0; for (const n of g.notes) { if (n.judged === 'miss') miss++; else if (n.judged && n.judged !== 'listen' && n.judged !== 'skip') hit++; }
    cx.font = `800 ${Math.round(sp * 0.85)}px system-ui, sans-serif`;
    const secName = $('sectionTag').textContent; if (secName) { cx.fillStyle = '#0b5c75'; cx.textAlign = 'right'; cx.fillText(secName, W - 70, H - sp * 0.35); cx.textAlign = 'left'; }
    cx.fillStyle = HIT; cx.fillText(`${hit} hit`, 14, H - sp * 0.35); const hw = cx.measureText(`${hit} hit · `).width; cx.fillStyle = MISS; cx.fillText(`${miss} missed`, 14 + hw, H - sp * 0.35);
  }
  ready.then(() => { if (screen === 'ready') screenApi.ready.render(); });
})();

// ---------- Steady, clean slow-speed sound ----------
// The browser's own slow-down garbles the recording. A lesson may list ready-made slowed copies in the manifest
// ("slow": [{speed, audio}]). Each of the two players is put on the copy nearest the speed it will next be heard at
// and runs at (almost) normal speed; to the game it still looks like the original recording, slowed.
(async () => {
  if (window.dhReady) await window.dhReady;
  if (typeof songAudio === 'undefined' || typeof chartPos !== 'function') return;
  const P = HTMLMediaElement.prototype, dRate = Object.getOwnPropertyDescriptor(P, 'playbackRate'),
    dTime = Object.getOwnPropertyDescriptor(P, 'currentTime'), dDur = Object.getOwnPropertyDescriptor(P, 'duration');
  const cache = new Map();              // file -> blob url (or a promise while it loads)
  const on = new Map();                 // player -> { url, k, file }
  let manifest = [];
  fetch('/lessons/manifest.json', { cache: 'no-store' }).then(r => r.json()).then(l => { manifest = (l || []).filter(x => x.slow && x.slow.length); }).catch(() => {});
  const entry = c => window.lessonFor(manifest, c);
  const info = el => { const i = on.get(el); return i && el.src === i.url ? i : null; };
  const kOf = el => { const i = info(el); return i ? i.k : 1; };
  const st = new Map();
  const heard = el => typeof game !== 'undefined' && game && !game.paused && !game.calib && el === songAudio && !el.paused && el.volume > 0.01;
  // Near normal speed plain resampling is cleanest (a touch of pitch, under a semitone); beyond that the browser must
  // stretch. Copies every 5% of the song's tempo keep every speed from 40% to 130% inside this band.
  const pitch = (el, real) => { const want = Math.abs(Math.log(real)) > 0.065; if (el.preservesPitch !== want) el.preservesPitch = want; };
  const players = [songAudio, audAlt];
  for (const el of players) {
    st.set(el, { cmd: 1, fixing: false });
    Object.defineProperty(el, 'playbackRate', { configurable: true,
      get() { return st.get(this).cmd; },
      set(v) { const s = st.get(this); s.cmd = v; if (!heard(this)) { s.fixing = false; const r = v / kOf(this); pitch(this, r); dRate.set.call(this, r); } } });
    Object.defineProperty(el, 'currentTime', { configurable: true,
      get() { return dTime.get.call(this) * kOf(this); },
      set(v) { dTime.set.call(this, v / kOf(this)); } });
    Object.defineProperty(el, 'duration', { configurable: true, get() { return dDur.get.call(this) * kOf(this); } });
  }
  const setReal = (el, v) => { if (Math.abs(dRate.get.call(el) - v) > 0.0004) { pitch(el, v); dRate.set.call(el, v); steadyStats.changes++; } };
  window.steadyStats = { changes: 0, worst: 0, slow: null, swaps: 0 };
  // Which copy suits this speed: the one whose own speed is nearest (the original counts as speed 1).
  function pick(c, rate) {
    const e = entry(c); if (!e || !(rate > 0)) return null;
    let best = null, d = Math.abs(Math.log(rate));
    for (const x of e.slow) { const dx = Math.abs(Math.log(rate / x.speed)); if (dx < d - 1e-9) { d = dx; best = x; } }
    return best;
  }
  function load(x) {
    const have = cache.get(x.audio); if (have) return Promise.resolve(have);
    const p = fetch('/lessons/' + x.audio, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(b => { const u = URL.createObjectURL(b); cache.set(x.audio, u); return u; });
    cache.set(x.audio, p);
    p.catch(() => cache.delete(x.audio));
    const used = k => k === x.audio || players.some(el => { const i = info(el); return i && i.file === k; });
    for (const k of [...cache.keys()]) if (cache.size > 3 && !used(k)) { const u = cache.get(k); cache.delete(k); if (typeof u === 'string') URL.revokeObjectURL(u); }
    return p;
  }
  // Moves one player onto a copy (or back onto the original), keeping its place and speed as the game sees them.
  function put(el, x, url) {
    const to = url || (typeof audioUrl !== 'undefined' && audioUrl); if (!to || el.src === to) return;
    const wasPlaying = !el.paused, t = dTime.get.call(el) * kOf(el), r = st.get(el).cmd, k = url ? x.speed : 1;
    el.pause(); el.src = to;
    if (url) on.set(el, { url, k, file: x.audio }); else on.delete(el);
    try { dTime.set.call(el, Math.max(0, t / k)); } catch (e) {}
    pitch(el, r / k); dRate.set.call(el, r / k);
    if (wasPlaying) el.play().catch(() => {});
    steadyStats.swaps++;
  }
  // Wants this player on the copy for this speed; does it when the player may be touched and the copy has arrived.
  function ensure(el, c, rate, free) {
    const x = pick(c, rate), i = info(el);
    if ((i ? i.file : '') === (x ? x.audio : '')) return;
    if (!x) { if (free) put(el, null, ''); return; }
    const u = cache.get(x.audio);
    if (typeof u === 'string') { if (free) put(el, x, u); } else if (!u) load(x).catch(() => {});
  }
  // Fetch ahead on the Ready screen, so Play starts on the slowed copy at once.
  const R = screenApi.ready, rRender = R.render;
  R.render = function () { rRender.call(this); try { const x = cur && pick(cur, (isPerform() ? cur.bpm : rd.bpm) / cur.bpm); if (x) load(x).catch(() => {}); } catch (e) {} };
  function tick() {
    requestAnimationFrame(tick);
    const g = typeof game !== 'undefined' ? game : null;
    if (!g || g.calib) return;
    if (g.chart && entry(g.chart)) {
      const songT = performance.now() - g.start, now = chartPos(g, Math.max(0, songT)).rate;
      // The speed after the next time round (a tempo change is written in ahead of the pass it starts at).
      let nb = 0; for (const t of g.passT || []) if (t > songT) { nb = t; break; }
      const next = nb ? chartPos(g, nb + 1).rate : now;
      const armed = g.audSwap > 0;
      ensure(songAudio, g.chart, now, !heard(songAudio));
      ensure(audAlt, g.chart, armed ? g.audPre : next, !armed || g.audSwap - songT > 700);
      const i = info(songAudio); steadyStats.slow = i ? i.file : null;
    }
    follow(g);
  }
  // Holds the heard player at one steady speed; small slips are eased out, not chased every frame.
  function follow(g) {
    const el = songAudio; if (!heard(el)) return;
    const songT = performance.now() - g.start, k = kOf(el), s = st.get(el);
    if (songT < 0 || songT > g.end) { dRate.set.call(el, s.cmd / k); return; }
    const cp = chartPos(g, songT), nominal = Math.round(cp.rate * 10000) / 10000;
    const want = (g.t0 + (cp.pos < 0 ? cp.pos : cp.pos % g.span) + (g.chart.audioOffset || 0)) / 1000;
    const err = want - el.currentTime;
    if (Math.abs(err) > 0.25) { dRate.set.call(el, s.cmd / k); return; }          // far out: the game's own rescue takes over
    if (Math.abs(err) > 0.02) s.fixing = true; else if (Math.abs(err) < 0.005) s.fixing = false;
    if (Math.abs(err) > steadyStats.worst) steadyStats.worst = Math.abs(err);
    let base = nominal / k; if (Math.abs(base - 1) < 0.0015) base = 1;
    setReal(el, s.fixing ? base * (1 + Math.max(-0.02, Math.min(0.02, err * 0.5))) : base);
  }
  requestAnimationFrame(tick);
})();
