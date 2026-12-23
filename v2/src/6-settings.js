// ===================== Settings: every option, the kit, menu pads, my songs, setlist, progress, backup =====================
const SET_KEY = 'drumhero.set.v1';
let setData = store.get(SET_KEY, { name: 'This Sunday', items: [] });
const saveSet = () => store.set(SET_KEY, setData);
function addToSet(id) { if (!setData.items.includes(id)) { setData.items.push(id); saveSet(); } }

const SECTIONS = [['play', 'Play'], ['library', 'Library'], ['sound', 'Sound'], ['timing', 'Timing'], ['kit', 'Kit'], ['pads', 'Menu pads'],
  ['songs', 'My songs'], ['setlist', 'Setlist'], ['progress', 'Progress'], ['backup', 'Backup'], ['path', 'Path'], ['history', 'History']];
const st = { s: 0, lev: 'rail', k: 0, adj: false, fine: false, from: 'home', cap: null, learnFrom: null, prog: { tab: prefs.progTab === 'runs' ? 'runs' : 'charts', page: 0 }, tier: null };
const secId = () => SECTIONS[st.s][0];
const paneEls = () => [...$('setPane').querySelectorAll('.f')];
const refreshSettings = () => { if (screen === 'settings') { screenApi.settings.render(); drawLegend(); } };
let capTimer = null;
// A list cut by the window fades at the cut edge (classes more-t, more-b). The focused item is kept clear of the fade.
const fadePx = () => 1.6 * parseFloat(getComputedStyle(document.documentElement).fontSize);
function fadeEdges(box) {
  box.classList.toggle('more-t', box.scrollTop > 1);
  box.classList.toggle('more-b', box.scrollTop + box.clientHeight < box.scrollHeight - 1);
}
function clearFade(box, el) {
  if (!el) return;
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), F = fadePx();
  if (r.height > b.height - 2 * F) return;
  if (box.scrollTop + box.clientHeight < box.scrollHeight - 1 && r.bottom > b.bottom - F) box.scrollTop += Math.ceil(r.bottom - (b.bottom - F));
  else if (box.scrollTop > 1 && r.top < b.top + F) box.scrollTop -= Math.ceil(b.top + F - r.top);
}
for (const id of ['setRail', 'setPane']) $(id).addEventListener('scroll', () => fadeEdges($(id)), { passive: true });
// A click while Settings is listening for a pad just ends the listening.
function busyClick() { if (capturePad) { endCapture(); return true; } if (learning.length) { stopLearn(); return true; } return false; }

// The numbers on the Progress page, from the practice log. `now` can be given so a check can fix the date.
function progressStats(log = runLog, now = Date.now()) {
  const dayKey = d => new Date(d).toDateString(), DAY = 864e5;
  const startOf = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const seen = new Set(log.map(r => dayKey(r.d)));
  let streak = 0, d = new Date(startOf(now));
  if (!seen.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (seen.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  const monday = new Date(startOf(now)); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const secs = f => log.reduce((a, r) => a + (f(r) ? r.dur || 0 : 0), 0);
  const days = [];
  for (let i = 13; i >= 0; i--) { const x = new Date(startOf(now)); x.setDate(x.getDate() - i); const key = dayKey(x); days.push({ label: x.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), min: Math.round(secs(r => dayKey(r.d) === key) / 60), today: i === 0 }); }
  return { streak, week: Math.round(secs(r => r.d >= monday.getTime() && r.d <= now) / 60), stars: totalStars(log), days };
}

// ---------- Row builders. Every row is driven the same way by pads, keys and mouse. ----------
function focusEl(d) { const i = paneEls().indexOf(d); if (i >= 0) { st.lev = 'pane'; st.k = i; st.adj = false; st.fine = false; } }
function addRow(pane, label, value, o) {
  const d = document.createElement('div');
  d.className = 'f row';
  d.innerHTML = `<span>${esc(label)}</span><b></b>`;
  const b = d.lastChild;
  const btn = (text, title, dir) => {
    const x = document.createElement('button');
    x.className = 'st'; x.textContent = text; x.title = title;
    x.onclick = e => { e.stopPropagation(); if (busyClick()) return; focusEl(d); o.change(dir, false); refreshSettings(); };
    b.appendChild(x);
  };
  if (o.change) btn('◀', 'Less', -1);
  b.appendChild(Object.assign(document.createElement('span'), { textContent: value }));
  if (o.change) btn('▶', 'More', 1);
  d._change = o.change; d._fine = !!o.fine; d._run = o.run;
  d.onclick = () => { if (busyClick()) return; focusEl(d); act('select'); };
  pane.appendChild(d);
  return d;
}
const toggleRow = (pane, label, key) => addRow(pane, label, prefs[key] ? 'On' : 'Off', { run: () => { prefs[key] = !prefs[key]; savePrefs(); } });
function choiceRow(pane, label, opts, get, set) {
  const i = Math.max(0, opts.findIndex(o => o[0] === get()));
  return addRow(pane, label, opts.length ? opts[i][1] : 'None', { change: d => { if (opts.length) set(opts[wrap(i, d, opts.length)][0]); } });
}
function rangeRow(pane, label, min, max, step, fineStep, get, set, fmt) {
  const r = v => Math.round(v * 100) / 100;
  return addRow(pane, label, fmt(get()), { fine: !!fineStep, change: (d, fine) => set(r(Math.max(min, Math.min(max, get() + d * (fine && fineStep ? fineStep : step))))) });
}
function btnRow(pane, items) {
  const row = document.createElement('div');
  row.className = 'btnrow';
  for (const [label, run] of items) {
    const d = document.createElement('span');
    d.className = 'f'; d.textContent = label; d._run = run;
    d.onclick = () => { if (busyClick()) return; focusEl(d); act('select'); };
    row.appendChild(d);
  }
  pane.appendChild(row);
  return row;
}
const addNote = (pane, text) => { const p = document.createElement('p'); p.className = 'note'; p.textContent = text; pane.appendChild(p); return p; };
const addBox = (pane, html) => { const d = document.createElement('div'); d.className = 'box'; d.innerHTML = html; pane.appendChild(d); return d; };
const prefSet = key => v => { prefs[key] = v; savePrefs(); };
// EZdrummer needs MIDI. As in version 2, choosing it asks Chrome for MIDI if the kit is not connected yet.
const needMidi = () => { if (!midiAccess) connect(); };
// A message from Settings is shown in Settings only. If the player has already left, it goes to the log instead.
const say = msg => { if (screen === 'play') log(msg); else showBanner(msg); };

// ---------- Menu pads ----------
const ACTION_NAMES = { up: 'Up', down: 'Down', select: 'Select', back: 'Back', info: 'Info' };
function assignMenuPad(action, pad) {
  const other = ACTIONS.find(a => prefs.menuPads[a] === pad);
  if (other && other !== action) prefs.menuPads[other] = prefs.menuPads[action];
  prefs.menuPads[action] = pad;
  savePrefs();
}
function startCapture(action) {
  clearTimeout(capTimer);
  st.cap = action;
  // Only one of the nine pads can be a menu pad. The Back pad cancels, so the kit always has a way out;
  // Back itself is moved from its own row, where the pad it lands on swaps places with it.
  capturePad = pad => {
    if (pad === prefs.menuPads.back) return endCapture();
    if (!padInfo(pad)) return;
    assignMenuPad(action, pad); endCapture();
  };
  capTimer = setTimeout(endCapture, 6000);
}
function endCapture() { clearTimeout(capTimer); capturePad = null; st.cap = null; refreshSettings(); }

// ---------- The sections ----------
const DYN_OPTS = [[0, 'Off'], [40, 'Relaxed'], [28, 'Normal'], [18, 'Strict']];
const BACKING_OPTS = [['off', 'Off'], ['synth', 'Built-in sounds'], ['midi', 'EZdrummer']];
const SECTION_BUILD = {
  play(p) {
    rangeRow(p, 'Note speed', 0.5, 2, 0.1, 0, () => prefs.speed, prefSet('speed'), v => v.toFixed(1) + '×');
    choiceRow(p, 'Timing', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], () => WIN_LEVELS[prefs.level] ? prefs.level : 'medium', prefSet('level'));
    choiceRow(p, 'Volume strictness', DYN_OPTS, () => prefs.dyn, prefSet('dyn'));
    toggleRow(p, 'Click', 'click');
    choiceRow(p, 'Click division', [[1, 'On the beat'], [2, 'Beat in 2'], [3, 'Beat in 3'], [4, 'Beat in 4']], () => clickDiv(), prefSet('clickDiv'));
    choiceRow(p, 'Highway', [[false, 'Perspective'], [true, 'Flat']], () => !!prefs.flat, prefSet('flat'));
    choiceRow(p, 'Effects', [[false, 'Full'], [true, 'Reduced']], () => !!prefs.fxLow, prefSet('fxLow'));
    toggleRow(p, 'Tempo ladder', 'ladder');
    toggleRow(p, 'Tempo ramp', 'ramp');
    addRow(p, 'Full screen', prefs.full ? 'On' : 'Off', { run: byHand(toggleFull) });
    if (packCharts.some(isFill)) choiceRow(p, 'Fill groove', grooveList().map(c => [c.id, clipWords(c.title, 4)]), () => fillGroove().id, prefSet('fillGroove'));
  },
  library(p) {
    toggleRow(p, 'Song preview', 'preview');
    choiceRow(p, 'Sort songs by', SORTS, () => prefs.sort, prefSet('sort'));
    choiceRow(p, 'Show', [[false, 'All songs'], [true, 'Not played yet']], () => !!prefs.unplayed, prefSet('unplayed'));
  },
  sound(p) {
    choiceRow(p, 'Backing drums', BACKING_OPTS, () => prefs.backing, v => { prefs.backing = v; savePrefs(); if (v === 'midi') needMidi(); });
    // Before MIDI is connected the row still names the stored output.
    const outs = midiOutputs().map(o => [o.name, o.name]);
    if (!outs.length && prefs.midiOut) outs.push([prefs.midiOut, clipWords(prefs.midiOut, 4)]);
    choiceRow(p, 'EZdrummer output', outs, () => midiOut ? midiOut.name : prefs.midiOut, name => { if (midiAccess) selectOutput(name, true); });
    rangeRow(p, 'Backing volume', 0, 100, 5, 0, () => prefs.backVol, v => { prefs.backVol = v; savePrefs(); if (backBus) backBus.gain.value = backGain(); }, v => v + '%');
    rangeRow(p, 'Song audio volume', 0, 100, 5, 0, () => prefs.audVol, v => { prefs.audVol = v; savePrefs(); songAudio.volume = v / 100; }, v => v + '%');
    rangeRow(p, 'Click volume', 0, 200, 5, 0, () => clickVol(), v => clickVolSet(v, false), v => v ? v + '%' : 'Off');
    rangeRow(p, 'Lesson drums volume', 0, 100, 5, 0, () => prefs.stemDrums == null ? 100 : prefs.stemDrums, v => { prefs.stemDrums = v; savePrefs(); stemLevel(); }, v => v ? v + '%' : 'Off, band only');
    toggleRow(p, 'Pad sounds', 'padSounds');
    addRow(p, 'Pad forwarding to EZdrummer', prefs.padForward ? 'On' : 'Off', { run: () => { prefs.padForward = !prefs.padForward; savePrefs(); if (prefs.padForward) needMidi(); } });
  },
  timing(p) {
    rangeRow(p, 'Latency', -150, 250, 5, 1, () => prefs.latency, prefSet('latency'), v => v + ' ms');
    addRow(p, 'Calibration', 'Start', { run: () => startCalib() });
    addNote(p, 'Calibration plays 16 clicks. Hit the snare on each one and the latency is set for you.');
  },
  kit(p) {
    const ins = midiInputs().map(i => [i.id, i.name]);
    if (!midiAccess) addRow(p, 'Kit', prefs.midiIn && prefs.midiIn.name ? 'Connect ' + clipWords(prefs.midiIn.name, 3) : 'Connect', { run: () => { ensureAudio(); connect(); } });
    else choiceRow(p, 'Kit', ins, () => inputId, chooseInput);
    const row = btnRow(p, learning.length ? [['Stop learning', stopLearn]]
      : [['Learn all pads', learnAll], ['Reset to Roland defaults', resetMapping], ['Save mapping', exportMapping], ['Load mapping', byHand(() => $('importFile').click())]]);
    if (learning.length) {
      const c = learnControls(), say = [c.select && padInfo(prefs.menuPads.select).name + ' skips', c.back && padInfo(prefs.menuPads.back).name + ' stops'].filter(Boolean).join(', ');
      row.firstChild.onclick = stopLearn;
      addNote(p, `Hit ${nameOf(learning[0])} now. ${say}.`);
    }
    p.appendChild($('kitPart'));
    wrapMap();
  },
  pads(p) {
    for (const a of ACTIONS) {
      const cur2 = prefs.menuPads[a], i = PADS.findIndex(x => x.id === cur2);
      addRow(p, ACTION_NAMES[a], st.cap === a ? 'Hit a pad…' : nameOf(cur2),
        { run: () => startCapture(a), change: d => { assignMenuPad(a, PADS[wrap(i, d, PADS.length)].id); } })._capture = true;
    }
    btnRow(p, [['Reset menu pads', () => { prefs.menuPads = Object.assign({}, MENU_DEFAULT); savePrefs(); }]]);
    addNote(p, `Select a row, then hit the pad you want. A pad already in use swaps places. ${nameOf(prefs.menuPads.back)} cancels.`);
  },
  songs(p) {
    if (sb) return builderPane(p);
    // My songs is a short list: one Play and one More per song. Everything else sits one step in,
    // in a menu of big rows (the song's menu, or Add or import), so the list never fills with buttons.
    const ed2 = ed && userCharts.includes(ed.c) ? ed.c : null;
    if (st.song && !chartById(st.song)) st.song = null;
    if (ed2) {
      songHead(p, ed2);
      btnRow(p.lastChild, [['Play', () => openReady(ed2.id, { back: 'settings' })], ['Done', () => closeEditor()]]);
      p.lastChild.querySelectorAll('.f')[1].dataset.edit = ed2.id;
      p.appendChild($('editor')); $('editor').hidden = false;
    } else if (st.song) {
      const c = chartById(st.song), inSet = setData.items.includes(c.id);
      songHead(p, c);
      addRow(p, 'Play', '', { run: () => openReady(c.id, { back: 'settings' }) });
      addRow(p, 'Edit notes', '', { run: () => openEditor(c.id) });
      if (c.form) addRow(p, 'Edit song form', '', { run: () => startBuilder(c) });
      addRow(p, c.audioName ? 'Change audio' : 'Attach audio', '', { run: byHand(() => { audioFor = c.id; $('audioFile').click(); }) });
      addRow(p, inSet ? 'Remove from setlist' : 'Add to setlist', '', { run: () => { if (inSet) { setData.items = setData.items.filter(i => i !== c.id); saveSet(); } else addToSet(c.id); } });
      addRow(p, 'Save as MIDI file', '', { run: () => download(c.title + '.mid', new Blob([chartToMidi(c)], { type: 'audio/midi' })) });
      addRow(p, 'Save chart file', '', { run: () => download(c.title + '.drumhero.json', JSON.stringify(c)) });
      addRow(p, 'Delete song', '', { run: byHand(() => { if (deleteChart(c)) { st.song = null; st.k = 0; } }) });
    } else if (st.add) {
      addBox(p, '<b class="sgt">Add or import</b>');
      addRow(p, 'Blank chart', '', { run: byHand(newChart) });
      addRow(p, 'MIDI file', '', { run: byHand(() => $('midiFile').click()) });
      addRow(p, 'Chart file', '', { run: byHand(() => $('chartFile').click()) });
      addRow(p, 'Worship pack', packCharts.length ? `${packCharts.length} charts · Update` : 'Add', { run: byHand(() => $('packDir').click()) });
      if (packCharts.length) addRow(p, 'Remove worship pack', '', { run: byHand(removePack) });
      addNote(p, 'Pack: pick its folder in Downloads. It stays in this browser.');
    } else {
      btnRow(p, [['Build a song', () => startBuilder()], ['Add or import', () => { st.add = true; st.k = 0; $('setPane').scrollTop = 0; }]]);
      if (!userCharts.length) addNote(p, 'No songs yet. Build one, or import a MIDI file.');
      for (const c of userCharts) {
        songHead(p, c).classList.add('songcard');
        btnRow(p.lastChild, [['Play', () => openReady(c.id, { back: 'settings' })], ['More', () => { st.song = c.id; st.k = 0; $('setPane').scrollTop = 0; }]]);
        p.lastChild.querySelectorAll('.f')[1].dataset.more = c.id;
      }
    }
    // After a menu closes, the focus goes back to the song (or button) it was opened from.
    if (st.back) { const i = paneEls().findIndex(x => x.dataset.more === st.back || x.textContent === st.back); if (i >= 0) st.k = i; st.back = null; }
  },
  setlist(p) {
    addRow(p, 'Name', clipWords(setData.name, 6), { run: byHand(() => { const v = prompt('Setlist name', setData.name); if (v && v.trim()) { setData.name = v.trim().slice(0, 60); saveSet(); } }) });
    setData.items = setData.items.filter(id => chartById(id));
    if (!setData.items.length) addNote(p, 'Nothing in the setlist yet. Add songs from the Library with the Info pad.');
    setData.items.forEach((id, i) => {
      const c = chartById(id), r = readiness(id), move = d => () => {
        setData.items.splice(i + d, 0, setData.items.splice(i, 1)[0]); saveSet();
        // The focus goes with the song: the same button on its new box (Play when it has reached the end of the list).
        const n = setData.items.length, j = i + d, count = q => 2 + (q > 0) + (q < n - 1);
        let k = 1; for (let q = 0; q < j; q++) k += count(q);
        st.k = k + (d < 0 ? (j > 0 ? 1 : 0) : (j < n - 1 ? 1 + (j > 0) : 0));
      };
      // The readiness meter: the best whole run of the last 30 days, accuracy times the share of full tempo.
      addBox(p, `<b class="sgt">${i + 1}. ${esc(clipWords(c.title, 6))}</b> <span class="rmeter" data-pct="${r ? r.pct : 0}" title="Readiness ${r ? r.pct : 0}%"><i style="width:${r ? Math.max(0, Math.min(100, r.pct)) : 0}%"></i></span> <span class="note">${r ? `${r.pct}% ready${r.weak ? ' · work on ' + esc(clipWords(r.weak, 3)) : ''}` : 'Not played lately'}</span>`);
      btnRow(p.lastChild, [['Play', () => openReady(id, { back: 'settings', list: setData.items.slice(), set: true })],
        ...(i ? [['Move up', move(-1)]] : []), ...(i < setData.items.length - 1 ? [['Move down', move(1)]] : []),
        ['Remove', () => { setData.items.splice(i, 1); saveSet(); }]]);
    });
  },
  // The career path: eight tiers. A tier row opens the list of its charts; a chart row opens Ready on it.
  path(p) {
    const tiers = pathState();
    if (st.lev === 'rail') st.tier = null;
    if (st.tier == null) {
      toggleRow(p, 'Open all tiers', 'allTiers');
      for (const t of tiers) addRow(p, 'Tier ' + (t.k + 1), `${t.open ? 'Open' : 'Locked'} · ${t.done} of ${t.charts.length}`, { run: () => { st.tier = t.k; st.k = 0; $('setPane').scrollTop = 0; } });
      addNote(p, `A tier opens with ${TIER_NEED} charts at ${TIER_STARS} stars in the tier before. ${totalStars()} stars so far.`);
      return;
    }
    const t = tiers[st.tier], KIND = { groove: 'Groove', rudiment: 'Rudiment', pack: 'Pack loop' };
    t.charts.forEach((c, i) => addRow(p, clipWords(c.title, 6), `${KIND[pathKind(c)]} · ${t.stars[i] ? starStr(t.stars[i]) : 'New'}`,
      { run: () => { if (!t.open) return say(`Tier ${t.k + 1} is locked. Get ${TIER_STARS} stars on ${TIER_NEED} charts of tier ${t.k}.`); openReady(c.id, { back: 'settings' }); } }));
    addNote(p, `Tier ${t.k + 1}: ${t.open ? 'open' : 'locked'}, ${t.done} of ${t.charts.length} at ${TIER_STARS} stars.`);
  },
  // Progress: four things only. Streak (days in a row with a run, up to today or yesterday), minutes this week
  // (since Monday, local time), total stars (best stars of every chart, whole runs), and minutes a day for 14 days.
  progress(p) {
    const s = progressStats();
    const k = document.createElement('div'); k.className = 'kpis';
    k.innerHTML = `<div id="kStreak"><b>${s.streak}</b>day streak</div><div id="kWeek"><b>${s.week}</b>${s.week === 1 ? 'minute' : 'minutes'} this week</div><div id="kStars"><b>${s.stars}</b>total stars</div>`;
    p.appendChild(k);
    const top = Math.max(1, ...s.days.map(d => d.min));
    addBox(p, `<h3>Last 14 days</h3><div class="days" id="dayChart">${s.days.map(d => `<u title="${d.label}: ${d.min} min" data-min="${d.min}" style="height:${Math.round(d.min / top * 100)}%"${d.today ? ' class="today"' : ''}></u>`).join('')}</div>`);
  },
  // History: what version 2 listed on its progress page, one table at a time.
  history(p) {
    const days = new Set(runLog.map(r => new Date(r.d).toDateString()));
    const mins = Math.round(runLog.reduce((a, r) => a + (r.dur || 0), 0) / 60);
    const solid = LESSONS.filter(l => { const b = bestFor(l.id); return b && b.stars >= 4; }).length;
    const k = document.createElement('div'); k.className = 'kpis';
    k.innerHTML = `<div><b>${runLog.length}</b>runs</div><div><b>${mins}</b>minutes played</div><div><b>${days.size}</b>days practiced</div><div><b>${solid} / ${LESSONS.length}</b>lessons at 4 stars or better</div>`;
    p.appendChild(k);
    // One table at a time, six rows a page, so the pads reach every row and nothing needs scrolling.
    const ids = [...new Set(runLog.map(r => r.id))].filter(id => chartById(id) && bestFor(id)).sort((a, b) => bestFor(b).last - bestFor(a).last);
    const tim = r => r.off < -15 ? `<span class="tag rush">rushing ${-r.off} ms</span>` : r.off > 15 ? `<span class="tag drag">dragging ${r.off} ms</span>` : '<span class="tag">on time</span>';
    const charts = st.prog.tab === 'charts';
    choiceRow(p, 'Table', [['charts', 'Charts'], ['runs', 'Last 20 runs']], () => st.prog.tab, v => { st.prog.tab = v; st.prog.page = 0; prefs.progTab = v; savePrefs(); });
    const rows = charts
      ? ids.map(id => { const c = chartById(id), b = bestFor(id); return `<tr><td class="sgt">${esc(clipWords(c.title, 8))}</td><td class="stars">${starStr(b.stars)}</td><td>${b.bpm ? b.bpm + ' of ' + Math.round(c.bpm) + ' BPM' : '–'}</td><td>${b.runs}</td><td>${fmtDate(b.last)}</td></tr>`; })
      : runLog.slice(-20).reverse().map(r => `<tr><td>${fmtDate(r.d)}</td><td class="sgt">${esc(clipWords(r.title, 8))}</td><td>${r.range === 'all' ? 'whole chart' : esc(clipWords(r.range, 4))}${r.partial ? ' · left early' : ''}</td><td>${r.bpm}</td><td>${r.pct}%</td><td>${r.dyn == null ? '–' : r.dyn + '%'}</td><td>${tim(r)}</td></tr>`);
    const PER = 6, pages = Math.max(1, Math.ceil(rows.length / PER));
    st.prog.page = Math.min(st.prog.page, pages - 1);
    if (pages > 1) addRow(p, 'Page', `${st.prog.page + 1} of ${pages}`, { change: d => { st.prog.page = wrap(st.prog.page, d, pages); } });
    const head = charts ? '<tr><th>Chart</th><th>Best</th><th>Clean tempo</th><th>Full runs</th><th>Last played</th></tr>' : '<tr><th>When</th><th>Chart</th><th>Part</th><th>Tempo</th><th>Hit</th><th>Volume</th><th>Timing</th></tr>';
    addBox(p, `<h3>${charts ? 'Charts' : 'Last 20 runs'}</h3><table>` + (rows.length ? head + rows.slice(st.prog.page * PER, st.prog.page * PER + PER).join('')
      : `<tr><td>${charts ? 'Play a whole song and it will show up here.' : 'No runs yet.'}</td></tr>`) + '</table>');
  },
  backup(p) {
    addRow(p, 'Back up progress, songs and settings', 'Save file', { run: backupAll });
    addRow(p, 'Restore from a backup', 'Choose file', { run: byHand(() => $('restoreFile').click()) });
  },
};

// ---------- Song builder: a song form made of blocks, driven by pads, keys or mouse like every other Settings row ----------
let sb = null;   // the form being built: { id, title, bpm, starter, sections: [{ name, block, bars, fill }], open: index of the section being edited }
const SEC_NAMES = ['Intro', 'Verse', 'Verse 2', 'Verse 3', 'Pre-chorus', 'Chorus', 'Chorus 2', 'Chorus 3', 'Bridge', 'Bridge 2', 'Build', 'Instrumental', 'Tag', 'Outro', 'Ending'];
function startBuilder(c) {
  const n = userCharts.filter(x => x.form).length + 1;
  sb = c ? { id: c.id, title: c.title, bpm: c.form.bpm, ts: c.form.ts || '4/4', starter: -1, sections: JSON.parse(JSON.stringify(c.form.sections)), open: null }
    : { id: null, title: 'My song ' + n, bpm: STARTERS[0].bpm, ts: '4/4', starter: 0, sections: JSON.parse(JSON.stringify(STARTERS[0].sections)), open: null };
  // A section whose block is gone (the worship pack was removed) cannot be kept: say so, never drop it silently.
  const all = sb.sections.length;
  sb.sections = sb.sections.filter(s => blockById(s.block));
  sb.sections.forEach(s => { if (s.fill && !blockById(s.fill)) s.fill = ''; });
  if (sb.sections.length < all) say(`${all - sb.sections.length} of ${all} sections need the worship pack and are left out.`);
  st.lev = 'pane'; st.k = 0; st.adj = false; $('setPane').scrollTop = 0;
}
function saveSong() {
  if (!sb.sections.length) return say('Add a section first.');
  const c = buildSong(sb, sb.id), old = userCharts.findIndex(x => x.id === sb.id);
  // Ready remembers a tempo for each song: a song whose own tempo or time changed starts again at its own tempo.
  if (old >= 0 && (userCharts[old].bpm !== c.bpm || userCharts[old].ts !== c.ts)) { delete prefs.bpmBy[c.id]; savePrefs(); }
  if (old >= 0) { const was = userCharts[old]; if (was.audioName) { c.audioName = was.audioName; c.audioOffset = was.audioOffset; if (was.drumStem) c.drumStem = true; } userCharts[old] = c; } else userCharts.push(c);
  saveCharts();
  if (cur && cur.id === c.id) loadChart(c.id);
  sb = null; st.k = 0; $('setPane').scrollTop = 0;
  say(`Saved under My songs: ${c.bars} ${c.bars === 1 ? 'bar' : 'bars'}.`);
}
function builderPane(p) {
  const kinds = blockKinds(sb.ts), HEAD = 4;
  if (sb.open == null) {
    addRow(p, 'Song name', clipWords(sb.title, 6), { run: byHand(() => { const v = prompt('Song name', sb.title); if (v && v.trim()) sb.title = v.trim().slice(0, 60); }) });
    rangeRow(p, 'Tempo', 40, 200, 5, 1, () => sb.bpm, v => { sb.bpm = v; }, v => v + ' BPM');
    choiceRow(p, 'Start from', [[-1, 'Your own form'], ...STARTERS.map((s, i) => [i, s.name])], () => sb.starter,
      v => { sb.starter = v; if (v >= 0) { sb.sections = JSON.parse(JSON.stringify(STARTERS[v].sections)); sb.bpm = STARTERS[v].bpm; sb.ts = '4/4'; } });
    // A song has one time signature. Changing it keeps the sections' names and lengths and gives each the first block of the new time.
    choiceRow(p, 'Time', songMeters().map(t => [t, t]), () => sb.ts, v => {
      if (v === sb.ts) return;
      const first = blockKinds(v)[0].charts[0];
      sb.ts = v; sb.starter = -1; sb.bpm = Math.max(40, Math.min(200, first.bpm));
      if (!sb.sections.length) sb.sections.push({ name: 'Verse', block: first.id, bars: 8, fill: '' });
      sb.sections.forEach(s => { s.block = first.id; s.fill = ''; });
    });
    sb.sections.forEach((s, i) => {
      const blk = blockById(s.block);
      addRow(p, `${i + 1}. ${clipWords(s.name, 3)}`, `${clipWords(blk.title, 4)} · ${s.bars} ${s.bars === 1 ? 'bar' : 'bars'}${s.fill ? ' · fill' : ''}`, { run: () => { sb.open = i; st.k = 0; $('setPane').scrollTop = 0; } });
    });
    btnRow(p, [...(sb.sections.length < MAX_SECTIONS ? [['Add section', () => {
      const last = sb.sections[sb.sections.length - 1];
      sb.sections.push({ name: SEC_NAMES.find(n => !sb.sections.some(s => s.name === n)) || 'Section ' + (sb.sections.length + 1), block: last ? last.block : kinds[0].charts[0].id, bars: 8, fill: '' });
      sb.starter = -1; sb.open = sb.sections.length - 1; st.k = 0; $('setPane').scrollTop = 0;
    }]] : []), ['Save song', saveSong], ['Cancel', () => { sb = null; st.k = 0; }]]);
    const nb = sb.sections.reduce((a, s) => a + s.bars, 0);
    addNote(p, `${sb.sections.length} of ${MAX_SECTIONS} sections, ${nb} ${nb === 1 ? 'bar' : 'bars'}.`);
    return;
  }
  const i = sb.open, s = sb.sections[i], touch = () => { sb.starter = -1; };
  const kind = kinds.find(k => k.charts.some(c => c.id === s.block)) || kinds[0];
  const names = SEC_NAMES.includes(s.name) ? SEC_NAMES : [s.name, ...SEC_NAMES];
  addRow(p, `Section ${i + 1} name`, clipWords(s.name, 4), { change: d => { s.name = names[wrap(names.indexOf(s.name), d, names.length)]; touch(); } });
  choiceRow(p, 'Kind', kinds.map(k => [k.name, clipWords(k.name, 4)]), () => kind.name, v => { s.block = kinds.find(k => k.name === v).charts[0].id; touch(); });
  choiceRow(p, 'Block', kind.charts.map(c => [c.id, clipWords(c.title, 5)]), () => s.block, v => { s.block = v; touch(); });
  rangeRow(p, 'Bars', 1, 32, 1, 0, () => s.bars, v => { s.bars = v; touch(); }, v => String(v));
  choiceRow(p, 'End with fill', [['', 'No'], ...fillBlocks(sb.ts).map(c => [c.id, clipWords(c.title, 5)])], () => s.fill || '', v => { s.fill = v; touch(); });
  const move = d => () => { sb.sections.splice(i + d, 0, sb.sections.splice(i, 1)[0]); sb.open = i + d; touch(); };
  const close = () => { st.k = HEAD + Math.min(sb.open, sb.sections.length - 1); sb.open = null; };
  btnRow(p, [['Done', close], ['Rename', byHand(() => { const v = prompt('Section name', s.name); if (v && v.trim()) { s.name = v.trim().replace(/^dh:/i, 'dh ').slice(0, 30); touch(); } })], ...(i ? [['Move up', move(-1)]] : []), ...(i < sb.sections.length - 1 ? [['Move down', move(1)]] : []),
    ['Remove', () => { sb.sections.splice(i, 1); touch(); sb.open = null; st.k = Math.max(0, HEAD + Math.min(i, sb.sections.length - 1)); }]]);
}

// The Learn buttons in the mapping table are made part of the pad and key navigation.
function wrapMap() {
  for (const s of $('map').querySelectorAll('.f')) {
    if (s._run) continue;
    s._run = s.onclick;
    s.onclick = () => { if (screen !== 'settings' || busyClick()) return; focusEl(s); act('select'); };
  }
}
function mapRendered() {
  if (screen !== 'settings' || secId() !== 'kit') return;
  // The whole section is drawn again: its buttons, hint and focus follow the row being taught.
  refreshSettings();
}

screenApi.settings = {
  enter(p, from) {
    if (p.keep) { st.adj = false; return this.render(); }
    if (from === 'home' || from === 'library') st.from = from;
    st.s = Math.max(0, SECTIONS.findIndex(s => s[0] === p.section)); st.song = null; st.add = false; st.lev = 'rail'; st.k = 0; st.adj = false; st.fine = false; st.learnFrom = null;
    $('setPane').scrollTop = 0;
    this.render();
  },
  render() {
    const rail = $('setRail'), pane = $('setPane'), top = pane.scrollTop;
    rail.innerHTML = '';
    SECTIONS.forEach((s, i) => {
      const d = document.createElement('div');
      d.className = 'f sec' + (i === st.s && st.lev === 'pane' ? ' open' : '');
      d.textContent = s[1];
      d.onclick = () => { if (learning.length) stopLearn(); if (st.s !== i) { $('setPane').scrollTop = 0; st.song = null; st.add = false; } st.s = i; st.lev = 'rail'; st.adj = false; if (capturePad) endCapture(); else refreshSettings(); };
      rail.appendChild(d);
    });
    // The kit picture and the chart editor are built once, so they are parked before the pane is cleared.
    $('parts').append($('kitPart')); $('songsPart').append($('editor'));
    pane.innerHTML = '';
    SECTION_BUILD[secId()](pane);
    pane.scrollTop = top;
    this.mark();
  },
  // The room changed but nothing was chosen: keep the focused item in view, and leave a field being typed in alone.
  layout() { if (!isField(document.activeElement)) this.mark(); },
  // Puts the focus mark on the one focused item.
  mark(still) {
    const els = paneEls();
    // While a kit row is being taught the focus sits on that row, and goes back where it was afterwards.
    if (learning.length && secId() === 'kit') {
      if (!st.learnFrom) st.learnFrom = { lev: st.lev, k: st.k };
      const i = els.findIndex(x => x.dataset.learn === learning[0]);
      if (i >= 0) { st.lev = 'pane'; st.k = i; st.adj = false; }
    } else if (st.learnFrom) { st.lev = st.learnFrom.lev; st.k = st.learnFrom.k; st.learnFrom = null; }
    if (st.lev === 'pane' && !els.length) st.lev = 'rail';
    st.k = Math.max(0, Math.min(st.k, els.length - 1));
    const el = st.lev === 'pane' ? els[st.k] : $('setRail').children[st.s];
    markFocus($('settings'), el);
    keepVisible($('setRail'), $('setRail').children[st.s]); clearFade($('setRail'), $('setRail').children[st.s]);
    for (const x of els) x.classList.toggle('adj', st.adj && x === el);
    if (st.lev === 'pane' && !still) { const t = el.closest('.box') && el.closest('.box').offsetHeight < $('setPane').clientHeight ? el.closest('.box') : el; keepVisible($('setPane'), t); clearFade($('setPane'), t); }
    fadeEdges($('setRail')); fadeEdges($('setPane'));
  },
  nav(a) {
    const d = a === 'up' ? -1 : 1;
    if (st.lev === 'rail') {
      if (a === 'up' || a === 'down') { st.s = wrap(st.s, d, SECTIONS.length); $('setPane').scrollTop = 0; st.song = null; st.add = false; }
      else if (a === 'select') { st.k = 0; st.lev = 'pane'; }
      else if (a === 'back') return go(st.from === 'library' ? 'library' : 'home', { keep: true });
    } else {
      const els = paneEls(), el = els[st.k];
      if (st.adj) {
        if (a === 'up' || a === 'down') el._change(-d, st.fine);
        else if (a === 'info') { if (el._fine) st.fine = !st.fine; }
        else { st.adj = false; st.fine = false; }
      } else if (a === 'up' || a === 'down') st.k = wrap(st.k, d, els.length);
      else if (a === 'select') {
        if (el._run) el._run(); else if (el._change) st.adj = true;
        if (screen !== 'settings') return;
      } else if (a === 'back') { if (songsBack()) { /* one step up inside My songs */ } else if (sb && secId() === 'songs' && sb.open != null) { st.k = 4 + sb.open; sb.open = null; } else if (secId() === 'path' && st.tier != null) { st.k = 1 + st.tier; st.tier = null; $('setPane').scrollTop = 0; } else st.lev = 'rail'; }
    }
    this.render();
  },
  // Left and right arrow keys change the focused value directly, in the smallest step.
  side(d) {
    const el = st.lev === 'pane' && paneEls()[st.k];
    if (el && el._change) { el._change(d, true); this.render(); }
    else if (st.lev === 'rail' && d > 0) this.nav('select');
    else if (st.lev === 'pane' && d < 0) this.nav('back');
  },
  legend() {
    if (capturePad) return { back: 'Cancel' };
    if (learning.length) return learnControls();
    if (st.lev === 'rail') return { up: 'Up', down: 'Down', select: 'Open', back: 'Back' };
    const el = paneEls()[st.k];
    if (st.adj) return { up: 'More', down: 'Less', select: 'Done', back: 'Back', info: el && el._fine ? (st.fine ? 'Big steps' : 'Fine steps') : '' };
    return { up: 'Up', down: 'Down', select: el && !el._run && el._change ? 'Change' : 'Select', back: 'Back' };
  },
};

// ---------- My songs ----------
// A song's title and one short line about it: time, tempo, length, whether it has a recording, how ready it is.
function songHead(p, c) {
  const r = readiness(c.id), bars = c.bars === 1 ? '1 bar' : c.bars + ' bars';
  return addBox(p, `<div class="sginfo"><b class="sgt">${esc(c.title)}</b><span class="note">${esc(c.ts)} · ${Math.round(c.bpm)} BPM · ${bars}${c.audioName ? ' · ♪ audio' : ''}${r ? ' · ready ' + r.pct + '%' : ''}</span></div>`);
}
function closeEditor() { if (!ed) return; const id = ed.c.id; ed = null; $('editor').hidden = true; st.back = id; refreshSettings(); }
// Back from a song's menu, Add or import, or the editor goes up one step within My songs.
function songsBack() {
  if (secId() !== 'songs' || sb) return false;
  if (ed && userCharts.includes(ed.c)) { closeEditor(); return true; }
  if (st.song) { st.back = st.song; st.song = null; return true; }
  if (st.add) { st.add = false; st.back = 'Add or import'; return true; }
  return false;
}
function addUserChart(c) { userCharts.push(c); saveCharts(); refreshSettings(); }
$('midiFile').onchange = async () => {
  const f = $('midiFile').files[0]; if (!f) return;
  try {
    const c = midiToChart(await f.arrayBuffer(), f.name.replace(/\.midi?$/i, '')); addUserChart(c);
    // From the Library the new song is shown where it now is; from Settings its editor opens.
    if (screen === 'library') { go('library', { focusChart: c.id }); showBanner(`Imported "${clipWords(c.title, 6)}".`); } else openEditor(c.id);
  }
  catch (e) { say('Could not read that MIDI file: ' + e.message); }
  $('midiFile').value = '';
};
$('chartFile').onchange = async () => {
  const f = $('chartFile').files[0]; if (!f) return;
  try {
    const c = JSON.parse(await f.text());
    if (!Array.isArray(c.notes) || !c.pulses || !c.bpm) throw Error('not a Drum Hero chart');
    c.id = newId(); c.user = true; c.pack = 'My songs'; delete c.audioName; delete c.packed;
    if (screen === 'settings') { st.add = false; st.back = c.id; }
    addUserChart(c);
  } catch (e) { say('Could not read that chart: ' + e.message); }
  $('chartFile').value = '';
};
function newChart() {
  const title = prompt('Song title', 'New song'); if (!title) return;
  const ts = prompt('Time signature: 4/4, 3/4, 6/8 or 12/8', '4/4'); if (!TS[ts]) { say('Use 4/4, 3/4, 6/8 or 12/8.'); return; }
  const bpm = +prompt(ts === '6/8' || ts === '12/8' ? 'Tempo, in dotted-quarter beats per minute' : 'Tempo in BPM', ts === '6/8' ? '54' : '80');
  if (!(bpm >= 30 && bpm <= 260)) { say('Tempo must be between 30 and 260.'); return; }
  const c = { id: newId(), title, pack: 'My songs', user: true, ts, pulses: TS[ts], sub: ts === '6/8' || ts === '12/8' ? 3 : 4, bpm, bars: 8, notes: [], sections: [{ name: 'Intro', bar: 0 }] };
  addUserChart(c); openEditor(c.id);
}
function deleteChart(c) {
  if (!confirm(`Delete "${c.title}"? This cannot be undone.`)) return false;
  userCharts = userCharts.filter(x => x !== c); saveCharts(); if (!c.audioRef) idbDel('audio:' + c.id).catch(() => {});
  setData.items = setData.items.filter(i => i !== c.id); saveSet();
  if (ed && ed.c === c) { ed = null; $('editor').hidden = true; }
  if (prefs.chart === c.id) loadChart(LESSONS[0].id);
  return true;
}
let audioFor = null;
$('audioFile').onchange = async () => {
  const f = $('audioFile').files[0], c = chartById(audioFor);
  if (!f || !c) return;
  try { await idbPut('audio:' + c.id, f); c.audioName = f.name; delete c.audioRef; delete c.drumStem; if (c.audioOffset == null) c.audioOffset = 0; saveCharts(); if (cur && cur.id === c.id) loadChart(c.id); refreshSettings();
    if (screen === 'library') { screenApi.library.render(); showBanner(`Recording attached to "${clipWords(c.title, 6)}".`); } }
  catch (e) { say('Could not store that audio file: ' + e.message); }
  $('audioFile').value = '';
};
// The worship pack is read from a folder on this computer and kept in this browser only.
$('packDir').onchange = async () => {
  const files = [...$('packDir').files];
  if (!files.length) return;
  const r = await importPack(files);
  $('packDir').value = '';
  say(r.ok + r.failed ? `Worship pack: ${r.ok} imported, ${r.failed} failed.` : 'No MIDI files were found in that folder.');
  refreshSettings();
};
function removePack() {
  if (!confirm('Remove the worship pack from this browser? Your scores are kept.')) return;
  packCharts = []; savePack();
  if (!chartById(prefs.chart)) loadChart(LESSONS[0].id);
}

// ---------- Chart editor (mouse and keyboard) ----------
const ED_ROWS = [['Crash 1', 'crash1'], ['Crash 2', 'crash2'], ['Ride bell', 'ride', 'bell'], ['Ride', 'ride'], ['Open hi-hat', 'hihat', 'open'], ['Hi-hat', 'hihat'],
  ['Hi-hat foot', 'hhpedal'], ['Tom 1', 'tom1'], ['Tom 2', 'tom2'], ['Snare', 'snare'], ['Cross-stick', 'snare', 'xstick'], ['Tom 3', 'tom3'], ['Kick', 'kick']];
let ed = null;
function openEditor(id) {
  const c = userCharts.find(x => x.id === id); if (!c) return;
  ed = { c, page: 0, sub: [2, 3, 4, 6].includes(c.sub) ? c.sub : 4 };
  $('edTitle').value = c.title; $('edBpm').value = Math.round(c.bpm); $('edBpm').disabled = !!c.tempo;
  $('edBpm').title = c.tempo ? 'This chart follows the tempo map from its MIDI file.' : '';
  $('edSub').value = ed.sub; $('edOff').value = c.audioOffset || 0;
  $('edSecs').value = c.sections.map(s => `${s.bar + 1}:${s.name}`).join(', ');
  renderEditor();
  // The editor has My songs to itself; the focus goes to its Done button and is kept in view, wherever the editor was opened from.
  if (screen === 'settings') {
    screenApi.settings.render();
    const b = paneEls().find(x => x.dataset.edit === id);
    if (b) focusEl(b);
    $('setPane').scrollTop = 0;
    screenApi.settings.mark(); drawLegend();
  }
}
const edSave = () => { saveCharts(); if (cur && ed && cur.id === ed.c.id) loadChart(cur.id); };
function renderEditor() {
  const { c, page, sub } = ed, per = Math.round(c.pulses * sub), cols = per * 4;
  $('edPos').textContent = `Bars ${page + 1} to ${Math.min(page + 4, c.bars)} of ${c.bars}`;
  const idx = new Map();
  for (const n of c.notes) if (!n.grace) idx.set(n.pad + '|' + (n.art === 'buzz' ? '' : n.art || '') + '|' + Math.round(n.p * sub), n);
  const g = $('edGrid'); g.innerHTML = '';
  const cls = k => 'edcell' + (k % per === 0 ? ' bar' : k % sub === 0 ? ' beat' : '');
  const head = document.createElement('div'); head.className = 'edrow edhead';
  head.innerHTML = '<div class="lab"></div>' + Array.from({ length: cols }, (_, k) => `<div class="${cls(k)}">${k % per === 0 ? page + k / per + 1 : ''}</div>`).join('');
  g.appendChild(head);
  for (const [label, pad, art] of ED_ROWS) {
    const row = document.createElement('div'); row.className = 'edrow';
    row.style.setProperty('--c', `var(--${pad === 'hhpedal' ? 'hihat' : pad})`);
    let h = `<div class="lab">${label}</div>`;
    for (let k = 0; k < cols; k++) {
      const bar = page + Math.floor(k / per), abs = Math.round(page * c.pulses * sub) + k;
      const n = bar < c.bars ? idx.get(pad + '|' + (art || '') + '|' + abs) : null;
      h += `<div class="${cls(k)}${n ? (n.v > 108 ? ' acc' : n.v < 55 ? ' gh' : ' on') : ''}" data-k="${abs}"${bar >= c.bars ? ' style="visibility:hidden"' : ''}></div>`;
    }
    row.innerHTML = h;
    row.onclick = e => {
      const k = e.target.dataset.k; if (k == null) return;
      const n = idx.get(pad + '|' + (art || '') + '|' + k);
      if (!n) { const x = { p: +k / sub, pad, v: 90 }; if (art) x.art = art; c.notes.push(x); sortNotes(c); }
      else if (n.v >= 55 && n.v <= 108) n.v = 118;
      else if (n.v > 108) n.v = 38;
      else c.notes.splice(c.notes.indexOf(n), 1);
      edSave(); renderEditor();
    };
    g.appendChild(row);
  }
}
$('edTitle').onchange = () => { ed.c.title = $('edTitle').value.trim() || ed.c.title; edSave(); };
$('edBpm').onchange = () => { const v = +$('edBpm').value; if (v >= 30 && v <= 260) { ed.c.bpm = v; edSave(); } };
$('edSub').onchange = () => { ed.sub = +$('edSub').value; ed.c.sub = ed.sub; edSave(); renderEditor(); };
$('edOff').onchange = () => { ed.c.audioOffset = +$('edOff').value || 0; edSave(); };
$('edSecs').onchange = () => {
  const out = [];
  for (const part of $('edSecs').value.split(',')) {
    const m = /^\s*(\d+)\s*:\s*(.+?)\s*$/.exec(part);
    if (m && +m[1] >= 1 && +m[1] <= ed.c.bars) out.push({ name: m[2], bar: +m[1] - 1 });
  }
  out.sort((a, b) => a.bar - b.bar);
  if (!out.length || out[0].bar !== 0) out.unshift({ name: 'Start', bar: 0 });
  ed.c.sections = out.filter((s, i) => !i || s.bar !== out[i - 1].bar);
  $('edSecs').value = ed.c.sections.map(s => `${s.bar + 1}:${s.name}`).join(', ');
  delete prefs.secBy[ed.c.id]; savePrefs();
  edSave();
};
$('edPrev').onclick = () => { ed.page = Math.max(0, ed.page - 4); renderEditor(); };
$('edNext').onclick = () => { if (ed.page + 4 < ed.c.bars) { ed.page += 4; renderEditor(); } };
$('edAdd').onclick = () => { ed.c.bars += 4; edSave(); renderEditor(); };
$('edDel').onclick = () => {
  const c = ed.c; if (c.bars <= 1) return;
  c.bars--; c.notes = c.notes.filter(n => n.p < c.bars * c.pulses - 1e-6); c.sections = c.sections.filter(s => s.bar < c.bars);
  if (ed.page >= c.bars) ed.page = Math.max(0, ed.page - 4);
  delete prefs.secBy[c.id]; savePrefs();
  edSave(); renderEditor();
};
$('edCopy').onclick = () => {
  const c = ed.c, pl = c.pulses, a = ed.page * pl, b = a + 4 * pl, e2 = b + 4 * pl, eps = 1e-6;
  const src = c.notes.filter(n => n.p >= a - eps && n.p < b - eps);
  c.notes = c.notes.filter(n => !(n.p >= b - eps && n.p < e2 - eps)).concat(src.map(n => Object.assign({}, n, { p: n.p + 4 * pl })));
  sortNotes(c); c.bars = Math.max(c.bars, ed.page + 8); ed.page += 4;
  edSave(); renderEditor();
};
$('edPlay').onclick = () => openReady(ed.c.id, { back: 'settings' });

// ---------- Backup ----------
// V2: a backup holds every player's songs, scores and settings (the songs now live in IndexedDB, so they are added
// from there). Recordings are not in it: lesson recordings come back from the lessons folder by themselves after a
// restore, and the game names any recording that was attached by hand, so it can be attached again.
function backupAll() {
  let out;
  try { out = store.dump(); } catch (e) { return say('Storage is blocked in this browser, so there is nothing to back up.'); }
  download('worship-drummer-v2-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(out));
  const own = userCharts.filter(c => c.audioName && !c.audioRef).length;
  showBanner(own ? `Backup saved. The ${own} recording${own > 1 ? 's' : ''} you attached by hand ${own > 1 ? 'are' : 'is'} not in it.` : 'Backup saved.');
}
// Restores a backup from this game or from the original Drum Hero (the same file format). The original is only read.
async function restoreData(data) {
  const keys = Object.keys(data).filter(k => k.startsWith('drumhero.'));
  if (!keys.length) throw Error('not a backup');
  for (const k of keys) {
    if (BIG(k)) { let v; try { v = JSON.parse(data[k]); } catch (e) { continue; } bigSave(k, v); }
    else localStorage.setItem(k, data[k]);
  }
  // The original Drum Hero kept one lesson record for everybody: it becomes the first player's.
  if (data.dhLessonsLoaded && !data['drumhero.lessons.v1']) localStorage.setItem('dhLessonsLoaded', data.dhLessonsLoaded);
  await window.dhFlush();
  try { sessionStorage.setItem('drumhero.restored', '1'); } catch (e) {}
  return keys.length;
}
$('restoreFile').onchange = async () => {
  try {
    const data = JSON.parse(await $('restoreFile').files[0].text());
    if (!Object.keys(data).some(k => k.startsWith('drumhero.'))) throw 0;
    if (!confirm('Replace the progress, songs and settings in this browser with the backup?')) return;
    await restoreData(data);
    location.reload();
  } catch (e) { say('That file is not a Drum Hero backup.'); }
  $('restoreFile').value = '';
};
// The local server keeps a dated copy of everything once a day, in the game's backups folder (see server.mjs).
// It is sent quietly a few seconds after the game opens; opened straight from the file, there is no server and nothing happens.
setTimeout(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('drumhero.autobackup') === today) return;
    fetch('/backup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(store.dump()) })
      .then(r => { if (r.ok) localStorage.setItem('drumhero.autobackup', today); }).catch(() => {});
  } catch (e) {}
}, 8000);

// ---------- Start ----------
uiReady = true;
loadChart(prefs.chart);
go('home');
// One line each, once, at the start: storage blocked, and a browser with no Web MIDI (the keyboard still plays).
{
  const lines = [];
  if (!store.ok) lines.push('Storage is blocked in this browser: nothing will be saved.');
  if (!navigator.requestMIDIAccess) lines.push('This browser has no MIDI. The keyboard still plays.');
  lines.forEach((m, i) => setTimeout(() => showBanner(m), i * 9200));
}
// A kit that was allowed before connects by itself.
if (navigator.permissions && navigator.requestMIDIAccess) navigator.permissions.query({ name: 'midi' }).then(p => { if (p.state === 'granted') connect(); }).catch(() => {});
