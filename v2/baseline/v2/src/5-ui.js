// ===================== Views: lessons, my songs and editor, setlist, progress =====================
const navBtns = document.querySelectorAll('nav button');
function showView(id) {
  for (const x of navBtns) x.classList.toggle('active', x.dataset.view === id);
  for (const v of document.querySelectorAll('.view')) v.hidden = v.id !== id;
  if (id === 'playView') { sizeCanvas(); drawIdle(); } else stopGame(false);
  if (id === 'lessonsView') renderLessons();
  if (id === 'songsView') renderSongs();
  if (id === 'setView') renderSet();
  if (id === 'progressView') renderProgress();
}
for (const b of navBtns) b.onclick = () => showView(b.dataset.view);
async function playChart(id) { await loadChart(id); showView('playView'); }
const starStr = n => n ? '★'.repeat(n) + '☆'.repeat(5 - n) : '';
const fmtDate = d => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

// ---------- Lessons ----------
function renderLessons() {
  const nav = $('packNav'), box = $('packs');
  nav.innerHTML = ''; box.innerHTML = '';
  PACKS.forEach((pk, i) => {
    const b = document.createElement('button'); b.className = 'small'; b.textContent = pk.name;
    b.onclick = () => document.getElementById('pack' + i).scrollIntoView({ behavior: 'smooth' });
    nav.appendChild(b);
    const sec = document.createElement('section'); sec.className = 'pack panel'; sec.id = 'pack' + i;
    sec.innerHTML = `<h3>${esc(pk.name)}</h3><div class="vids">${esc(pk.blurb)} Tutorials: ${vidLinks(pk.videos)}</div><div class="cards"></div>`;
    const cards = sec.querySelector('.cards');
    for (const c of LESSONS.filter(l => l.pack === pk.name)) {
      const best = bestFor(c.id);
      const d = document.createElement('div'); d.className = 'card';
      d.innerHTML = `<div class="nm">${esc(c.title)}</div>
        <div class="meta"><span>${c.ts} · ${c.bpm} BPM · ${c.bars} bars</span><button class="small" title="Add to setlist">+ Set</button></div>
        <div class="meta"><span class="stars">${best ? starStr(best.stars) : ''}</span><span>${best ? (best.bpm ? 'clean at ' + best.bpm + ' BPM' : 'played') : 'not played yet'}</span></div>`;
      d.onclick = () => playChart(c.id);
      d.querySelector('button').onclick = e => { e.stopPropagation(); addToSet(c.id); e.target.textContent = 'Added'; };
      cards.appendChild(d);
    }
    box.appendChild(sec);
  });
}

// ---------- My songs ----------
function addUserChart(c) { userCharts.push(c); saveCharts(); renderSongs(); }
$('impMidi').onclick = () => $('midiFile').click();
$('midiFile').onchange = async () => {
  const f = $('midiFile').files[0]; if (!f) return;
  try { const c = midiToChart(await f.arrayBuffer(), f.name.replace(/\.midi?$/i, '')); addUserChart(c); openEditor(c.id); }
  catch (e) { alert('Could not read that MIDI file: ' + e.message); }
  $('midiFile').value = '';
};
$('impChart').onclick = () => $('chartFile').click();
$('chartFile').onchange = async () => {
  const f = $('chartFile').files[0]; if (!f) return;
  try {
    const c = JSON.parse(await f.text());
    if (!Array.isArray(c.notes) || !c.pulses || !c.bpm) throw Error('not a Drum Hero chart');
    c.id = newId(); c.user = true; c.pack = 'My songs'; delete c.audioName;
    addUserChart(c);
  } catch (e) { alert('Could not read that chart: ' + e.message); }
  $('chartFile').value = '';
};
$('newChart').onclick = () => {
  const title = prompt('Song title', 'New song'); if (!title) return;
  const ts = prompt('Time signature: 4/4, 3/4, 6/8 or 12/8', '4/4'); if (!TS[ts]) { alert('Use 4/4, 3/4, 6/8 or 12/8.'); return; }
  const bpm = +prompt(ts === '6/8' || ts === '12/8' ? 'Tempo, in dotted-quarter beats per minute' : 'Tempo in BPM', ts === '6/8' ? '54' : '80');
  if (!(bpm >= 30 && bpm <= 260)) { alert('Tempo must be between 30 and 260.'); return; }
  const c = { id: newId(), title, pack: 'My songs', user: true, ts, pulses: TS[ts], sub: ts === '6/8' || ts === '12/8' ? 3 : 4, bpm, bars: 8, notes: [], sections: [{ name: 'Intro', bar: 0 }] };
  addUserChart(c); openEditor(c.id);
};
let audioFor = null;
$('audioFile').onchange = async () => {
  const f = $('audioFile').files[0], c = chartById(audioFor);
  if (!f || !c) return;
  try { await idbPut('audio:' + c.id, f); c.audioName = f.name; if (c.audioOffset == null) c.audioOffset = 0; saveCharts(); renderSongs(); if (cur && cur.id === c.id) loadChart(c.id); }
  catch (e) { alert('Could not store that audio file: ' + e.message); }
  $('audioFile').value = '';
};
function renderSongs() {
  const t = $('songList');
  if (!userCharts.length) { t.innerHTML = '<tr><td class="hint">No songs yet. Import a MIDI file or start a blank chart.</td></tr>'; return; }
  t.innerHTML = '<tr><th>Song</th><th>Time</th><th>Tempo</th><th>Bars</th><th>Audio</th><th>Ready</th><th></th></tr>';
  for (const c of userCharts) {
    const r = readiness(c.id), tr = document.createElement('tr');
    tr.innerHTML = `<td><b>${esc(c.title)}</b></td><td>${c.ts}</td><td>${Math.round(c.bpm)}${c.tempo ? ' (varies)' : ''}</td><td>${c.bars}</td>
      <td>${c.audioName ? esc(c.audioName) : '<span class="hint">none</span>'}</td><td>${r ? r.pct + '%' : '–'}</td>
      <td style="text-align:right;white-space:nowrap"></td>`;
    const cell = tr.lastElementChild;
    const btn = (label, fn, cls) => { const b = document.createElement('button'); b.className = 'small' + (cls ? ' ' + cls : ''); b.textContent = label; b.onclick = fn; cell.appendChild(b); cell.append(' '); };
    btn('Play', () => playChart(c.id), 'primary');
    btn('Edit', () => openEditor(c.id));
    btn(c.audioName ? 'Change audio' : 'Attach audio', () => { audioFor = c.id; $('audioFile').click(); });
    btn('+ Set', () => addToSet(c.id));
    btn('Save MIDI', () => download(c.title + '.mid', new Blob([chartToMidi(c)], { type: 'audio/midi' })));
    btn('Save chart', () => download(c.title + '.drumhero.json', JSON.stringify(c)));
    btn('Delete', () => {
      if (!confirm(`Delete "${c.title}"? This cannot be undone.`)) return;
      userCharts = userCharts.filter(x => x !== c); saveCharts(); idbDel('audio:' + c.id);
      setData.items = setData.items.filter(i => i !== c.id); saveSet();
      if (ed && ed.c === c) { ed = null; $('editor').hidden = true; }
      renderSongs();
    });
    t.appendChild(tr);
  }
}

// ---------- Chart editor ----------
const ED_ROWS = [['Crash 1', 'crash1'], ['Crash 2', 'crash2'], ['Ride bell', 'ride', 'bell'], ['Ride', 'ride'], ['Open hi-hat', 'hihat', 'open'], ['Hi-hat', 'hihat'],
  ['Hi-hat foot', 'hhpedal'], ['Tom 1', 'tom1'], ['Tom 2', 'tom2'], ['Snare', 'snare'], ['Cross-stick', 'snare', 'xstick'], ['Tom 3', 'tom3'], ['Kick', 'kick']];
let ed = null;
function openEditor(id) {
  const c = userCharts.find(x => x.id === id); if (!c) return;
  ed = { c, page: 0, sub: [2, 3, 4, 6].includes(c.sub) ? c.sub : 4 };
  $('editor').hidden = false;
  $('edTitle').value = c.title; $('edBpm').value = Math.round(c.bpm); $('edBpm').disabled = !!c.tempo;
  $('edBpm').title = c.tempo ? 'This chart follows the tempo map from its MIDI file.' : '';
  $('edSub').value = ed.sub; $('edOff').value = c.audioOffset || 0;
  $('edSecs').value = c.sections.map(s => `${s.bar + 1}:${s.name}`).join(', ');
  renderEditor();
  $('editor').scrollIntoView({ behavior: 'smooth' });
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
$('edTitle').onchange = () => { ed.c.title = $('edTitle').value.trim() || ed.c.title; edSave(); renderSongs(); };
$('edBpm').onchange = () => { const v = +$('edBpm').value; if (v >= 30 && v <= 260) { ed.c.bpm = v; edSave(); renderSongs(); } };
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
  edSave();
};
$('edPrev').onclick = () => { ed.page = Math.max(0, ed.page - 4); renderEditor(); };
$('edNext').onclick = () => { if (ed.page + 4 < ed.c.bars) { ed.page += 4; renderEditor(); } };
$('edAdd').onclick = () => { ed.c.bars += 4; edSave(); renderEditor(); renderSongs(); };
$('edDel').onclick = () => {
  const c = ed.c; if (c.bars <= 1) return;
  c.bars--; c.notes = c.notes.filter(n => n.p < c.bars * c.pulses - 1e-6); c.sections = c.sections.filter(s => s.bar < c.bars);
  if (ed.page >= c.bars) ed.page = Math.max(0, ed.page - 4);
  edSave(); renderEditor(); renderSongs();
};
$('edCopy').onclick = () => {
  const c = ed.c, pl = c.pulses, a = ed.page * pl, b = a + 4 * pl, e2 = b + 4 * pl, eps = 1e-6;
  const src = c.notes.filter(n => n.p >= a - eps && n.p < b - eps);
  c.notes = c.notes.filter(n => !(n.p >= b - eps && n.p < e2 - eps)).concat(src.map(n => Object.assign({}, n, { p: n.p + 4 * pl })));
  sortNotes(c); c.bars = Math.max(c.bars, ed.page + 8); ed.page += 4;
  edSave(); renderEditor(); renderSongs();
};
$('edPlay').onclick = () => playChart(ed.c.id);

// ---------- Setlist ----------
const SET_KEY = 'drumhero.set.v1';
let setData = store.get(SET_KEY, { name: 'This Sunday', items: [] });
const saveSet = () => store.set(SET_KEY, setData);
function addToSet(id) { if (!setData.items.includes(id)) { setData.items.push(id); saveSet(); } }
$('setName').onchange = () => { setData.name = $('setName').value; saveSet(); };
function renderSet() {
  $('setName').value = setData.name;
  const t = $('setList');
  setData.items = setData.items.filter(id => chartById(id));
  if (!setData.items.length) { t.innerHTML = '<tr><td class="hint">Nothing in the set yet.</td></tr>'; return; }
  t.innerHTML = '<tr><th>#</th><th>Chart</th><th>Tempo</th><th>Readiness</th><th>Work on</th><th></th></tr>';
  setData.items.forEach((id, i) => {
    const c = chartById(id), r = readiness(id), tr = document.createElement('tr');
    tr.innerHTML = `<td>${i + 1}</td><td><b>${esc(c.title)}</b><br><span class="hint">${esc(c.pack || 'My songs')} · ${c.ts}</span></td><td>${Math.round(c.bpm)}</td>
      <td>${r ? `<div class="bar2"><i style="width:${r.pct}%;background:${r.pct >= 90 ? '#22c55e' : r.pct >= 70 ? '#f5d020' : '#e8333b'}"></i></div>${r.pct}% (best run at ${r.bpm} BPM)` : '<span class="hint">not played in the last 30 days</span>'}</td>
      <td>${r && r.weak ? esc(r.weak) : r ? '<span class="tag good">all sections solid</span>' : ''}</td><td style="text-align:right;white-space:nowrap"></td>`;
    const cell = tr.lastElementChild;
    const btn = (label, fn, cls) => { const b = document.createElement('button'); b.className = 'small' + (cls ? ' ' + cls : ''); b.textContent = label; b.onclick = fn; cell.appendChild(b); cell.append(' '); };
    btn('Play', () => playChart(id), 'primary');
    btn('↑', () => { if (i) { setData.items.splice(i - 1, 0, setData.items.splice(i, 1)[0]); saveSet(); renderSet(); } });
    btn('↓', () => { if (i < setData.items.length - 1) { setData.items.splice(i + 1, 0, setData.items.splice(i, 1)[0]); saveSet(); renderSet(); } });
    btn('Remove', () => { setData.items.splice(i, 1); saveSet(); renderSet(); });
    t.appendChild(tr);
  });
}

// ---------- Progress ----------
function renderProgress() {
  const dayKey = d => new Date(d).toDateString();
  const days = new Set(runLog.map(r => dayKey(r.d)));
  let streak = 0, d = days.has(dayKey(Date.now())) ? Date.now() : Date.now() - 864e5;
  while (days.has(dayKey(d))) { streak++; d -= 864e5; }
  const mins = Math.round(runLog.reduce((a, r) => a + (r.dur || 0), 0) / 60);
  const solid = LESSONS.filter(l => { const b = bestFor(l.id); return b && b.stars >= 4; }).length;
  $('kpis').innerHTML = `<div><b>${runLog.length}</b>runs</div><div><b>${mins}</b>minutes played</div><div><b>${days.size}</b>days practiced</div>
    <div><b>${streak}</b>day streak</div><div><b>${solid} / ${LESSONS.length}</b>lessons at 4 stars or better</div>`;
  const ids = [...new Set(runLog.map(r => r.id))].filter(id => chartById(id));
  const pt = $('progTable');
  pt.innerHTML = ids.length ? '<tr><th>Chart</th><th>Best</th><th>Clean tempo</th><th>Full runs</th><th>Last played</th></tr>' : '<tr><td class="hint">Play a lesson and it will show up here.</td></tr>';
  for (const id of ids.sort((a, b) => (bestFor(b) || { last: 0 }).last - (bestFor(a) || { last: 0 }).last)) {
    const c = chartById(id), b = bestFor(id); if (!b) continue;
    pt.insertAdjacentHTML('beforeend', `<tr><td>${esc(c.title)}</td><td class="stars">${starStr(b.stars)}</td><td>${b.bpm ? b.bpm + ' of ' + Math.round(c.bpm) + ' BPM' : '–'}</td><td>${b.runs}</td><td>${fmtDate(b.last)}</td></tr>`);
  }
  const lt = $('logTable');
  lt.innerHTML = runLog.length ? '<tr><th>When</th><th>Chart</th><th>Part</th><th>Tempo</th><th>Hit</th><th>Volume</th><th>Timing</th></tr>' : '<tr><td class="hint">No runs yet.</td></tr>';
  for (const r of runLog.slice(-20).reverse()) {
    const tim = r.off < -15 ? `<span class="tag rush">rushing ${-r.off} ms</span>` : r.off > 15 ? `<span class="tag drag">dragging ${r.off} ms</span>` : '<span class="tag">on time</span>';
    lt.insertAdjacentHTML('beforeend', `<tr><td>${fmtDate(r.d)}</td><td>${esc(r.title)}</td><td>${r.range === 'all' ? 'whole chart' : esc(r.range)}</td><td>${r.bpm}</td><td>${r.pct}%</td><td>${r.dyn == null ? '–' : r.dyn + '%'}</td><td>${tim}</td></tr>`);
  }
}
$('backup').onclick = () => {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('drumhero.')) out[k] = localStorage.getItem(k); }
  download('drumhero-backup.json', JSON.stringify(out));
};
$('restore').onclick = () => $('restoreFile').click();
$('restoreFile').onchange = async () => {
  try {
    const data = JSON.parse(await $('restoreFile').files[0].text());
    const keys = Object.keys(data).filter(k => k.startsWith('drumhero.'));
    if (!keys.length) throw 0;
    if (!confirm('Replace the progress, songs and settings in this browser with the backup?')) return;
    for (const k of keys) localStorage.setItem(k, data[k]);
    location.reload();
  } catch (e) { alert('That file is not a Drum Hero backup.'); }
};

// ---------- Start ----------
renderLessons();
loadChart(prefs.chart);
