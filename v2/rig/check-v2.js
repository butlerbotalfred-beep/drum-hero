// Checks for what Worship Drummer V2 adds or fixes over the original Drum Hero (build 46dd0538).
//   node rig/check-v2.js            (from the v2 folder; builds nothing, uses game/ as it is)
// It copies game/ to a temporary folder, starts V2's own server there on a free port with a made-up lessons folder
// (two songs: one with Easy, Medium and Full versions, and one single chart, each with a short silent recording),
// and drives the game in Chromium through the simulated kit. Nothing outside the temporary folder is written.
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const robot = require('./robot');

const results = [];
const check = (id, name, ok, detail = '') => { results.push({ id, name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${name}${detail ? ' :: ' + detail : ''}`); };

function wav(seconds) {
  const rate = 8000, n = Math.round(rate * seconds), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}
// A made-up 8-bar song: hi-hat eighths, snare on 2 and 4 (a cross-stick in the verse), kick on 1 and 3. `busy` adds 16ths.
function chart(title, busy) {
  const notes = [];
  for (let bar = 0; bar < 8; bar++) for (let e = 0; e < 8; e++) {
    const p = bar * 4 + e / 2;
    notes.push({ p, pad: 'hihat', v: 80 });
    if (busy) notes.push({ p: p + 0.25, pad: 'hihat', v: 60 });
    if (e === 2 || e === 6) notes.push(bar < 4 ? { p, pad: 'snare', v: 70, art: 'xstick' } : { p, pad: 'snare', v: 100 });
    if (e === 0 || e === 4) notes.push({ p, pad: 'kick', v: 100 });
  }
  return { title, ts: '4/4', pulses: 4, sub: 4, bpm: 80, bars: 8, notes, sections: [{ name: 'Verse', bar: 0 }, { name: 'Chorus', bar: 4 }] };
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wdv2-'));
  const app = path.join(tmp, 'game-v2'), lessons = path.join(tmp, 'lessons');
  fs.cpSync(path.join(__dirname, '..', 'game'), app, { recursive: true });
  fs.mkdirSync(lessons);
  const songs = [['ts-easy', 'Test Song (Easy)', false], ['ts-medium', 'Test Song (Medium)', true], ['ts-full', 'Test Song', true], ['drill', 'Tom Drill', false]];
  const manifest = songs.map(([key, title, busy]) => {
    fs.writeFileSync(path.join(lessons, key + '.drumhero.json'), JSON.stringify(chart(title, busy)));
    return { key, rev: 1, title, chart: key + '.drumhero.json', audio: (key === 'drill' ? 'drill' : 'test-song') + '.stems.wav' };
  });
  fs.writeFileSync(path.join(lessons, 'test-song.stems.wav'), wav(2)); fs.writeFileSync(path.join(lessons, 'drill.stems.wav'), wav(1));
  fs.writeFileSync(path.join(lessons, 'manifest.json'), JSON.stringify(manifest));
  const port = 43300 + Math.floor(Math.random() * 500), url = `http://127.0.0.1:${port}/`;
  const srv = spawn(process.execPath, [path.join(app, 'server.mjs')], { env: Object.assign({}, process.env, { DH_PORT: port, DH_LESSONS: lessons }), stdio: 'pipe' });
  let srvOut = ''; srv.stdout.on('data', d => srvOut += d); srv.stderr.on('data', d => srvOut += d);
  for (let i = 0; i < 50 && !/at http/.test(srvOut); i++) await new Promise(r => setTimeout(r, 100));

  // 1. The server: health, a malformed address, a backup.
  const health = await (await fetch(url + 'health')).json().catch(() => null);
  check('V2.1', 'V2 server answers as worship-drummer-v2 on its own port', health && health.app === 'worship-drummer-v2', JSON.stringify(health));
  const bad = await fetch(url + '%E0%A4%A').then(r => r.status).catch(e => 'error ' + e.message);
  const after = await fetch(url + 'health').then(r => r.status).catch(e => 'down');
  check('V2.2', 'A malformed address gets 400 and the server stays up', bad === 400 && after === 200, `bad=${bad} after=${after}`);

  const { browser, page, errors } = await robot.open(url, { connect: true });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const banner = () => ev(() => document.getElementById('banner') ? document.getElementById('banner').textContent : '');

  // 2. Lessons go to Michael even when Joshua (a young player) was playing last.
  await ev(() => { const p = JSON.parse(localStorage.getItem('drumhero.profiles.v1')); p.cur = 'joshua'; localStorage.setItem('drumhero.profiles.v1', JSON.stringify(p)); });
  await page.reload(); await ev(() => window.dhLessons);
  const a = await ev(async () => {
    const r = await window.dhLessons;
    const main = store.get(CHARTS_KEY, [], 'main');
    return { r, cur: profiles.cur, joshua: userCharts.length, main: main.map(c => ({ t: c.title, k: c.lessonKey, ref: c.audioRef })),
      lsCharts: Object.keys(localStorage).filter(k => /charts/.test(k)), keys: await idbKeys() };
  });
  check('V2.3', 'Lessons installed while Joshua is playing reach Michael, not Joshua', a.cur === 'joshua' && a.joshua === 0 && a.main.length === 4 && a.main.every(c => c.k && c.ref),
    `joshua=${a.joshua} michael=${a.main.length}`);
  check('V2.4', 'One shared copy of a recording for all versions of a song', a.keys.filter(k => k.startsWith('lesson:')).length === 2 && a.keys.filter(k => k.startsWith('audio:')).length === 0, a.keys.join(','));
  check('V2.5', 'Songs are kept in IndexedDB, not localStorage', a.lsCharts.length === 0 && a.keys.some(k => k === 'data:drumhero.charts.v1'), 'localStorage chart keys: ' + a.lsCharts.join(',') || 'none');

  await ev(() => { profiles.cur = 'main'; saveProfiles(); });
  await page.reload();
  const b = await ev(async () => { const r = await window.dhLessons; return { r, n: userCharts.length }; });
  check('V2.6', 'Switching to Michael: his 4 lessons are there, nothing added twice', b.n === 4 && b.r.added === 0, JSON.stringify(b.r));

  // 3. One entry per song, a Version row on Ready.
  const v = await ev(() => {
    const e = songEntries().map(c => c.title);
    go('library', { fresh: true }); lib.h = HEADS.findIndex(h => h.id === 'mine'); lib.level = 'songs'; lib.s = 0; screenApi.library.render(true);
    const rows = [...document.querySelectorAll('#rows .song .ti')].map(x => x.innerText.replace(/\s+/g, ' ').trim());
    const easy = userCharts.find(c => c.title === 'Test Song (Easy)');
    openReady(easy.id, { back: 'library' });
    const rows1 = RD_ROWS.slice();
    changeChoice('version', 1); screenApi.ready.render();
    const t2 = cur.title, label = document.querySelector('#rdOpts [data-row="version"]') ? document.querySelector('#rdOpts [data-row="version"]').innerText.replace(/\s+/g, ' ') : null;
    const drill = userCharts.find(c => c.title === 'Tom Drill'); openReady(drill.id, { back: 'library' });
    return { e, rows, rows1, t2, label, rowsDrill: RD_ROWS.slice() };
  });
  check('V2.7', 'My songs shows Test Song once (with its versions) and Tom Drill', v.e.length === 2 && v.rows.length === 2 && v.rows.some(r => /^Test Song ?E M F$/.test(r)), JSON.stringify(v.rows));
  check('V2.8', 'Ready has a Version row that moves Easy to Medium; a single chart has none', v.rows1[1] === 'version' && v.t2 === 'Test Song (Medium)' && /Medium/.test(v.label || '') && !v.rowsDrill.includes('version'),
    `${v.rows1.join(',')} -> ${v.t2} [${v.label}]`);

  // 4. Room for many songs, and a failed save is never silent.
  const c = await ev(async () => {
    const big = Object.assign({}, userCharts[2], { title: 'Big copy' });
    big.notes = Array.from({ length: 900 }, (_, i) => ({ p: i * 0.25, pad: 'hihat', v: 80 })); big.bars = 225;
    const size = JSON.stringify(big).length;
    for (let i = 0; i < 400; i++) userCharts.push(Object.assign({}, big, { id: newId() + i, lessonKey: undefined, title: 'Big copy ' + i }));
    saveCharts(); await window.dhFlush();
    return { size, failed: store.failed };
  });
  await page.reload();
  const c2 = await ev(() => ({ n: userCharts.length, ls: JSON.stringify(localStorage).length }));
  check('V2.9', `404 songs (400 of ${Math.round(c.size / 1024)} KB, about 12 MB) save and come back after a reload`, c.failed === 0 && c2.n === 404, `count=${c2.n} failed=${c.failed} localStorage=${Math.round(c2.ls / 1024)} KB`);
  await ev(async () => { userCharts = userCharts.filter(x => !/^Big copy/.test(x.title)); saveCharts(); await window.dhFlush(); });
  const d = await ev(async () => {
    const real = window.idbPut; window.idbPut = () => Promise.reject(new DOMException('full', 'QuotaExceededError'));
    const before = store.failed; saveCharts(); await window.dhFlush(); window.idbPut = real;
    return { failed: store.failed - before, banner: document.getElementById('banner').textContent };
  });
  check('V2.10', 'A song save that fails shows a message', d.failed === 1 && /Could not save your songs/.test(d.banner), d.banner);
  await ev(async () => { saveCharts(); await window.dhFlush(); });

  // 5. Backup and restore bring the lesson recordings back and name a hand-attached one.
  const e = await ev(async () => {
    const drill = userCharts.find(c => c.title === 'Tom Drill');
    const mine = { id: newId(), title: 'My Own Song', pack: 'My songs', user: true, ts: '4/4', pulses: 4, sub: 4, bpm: 90, bars: 1, notes: [{ p: 0, pad: 'kick', v: 100 }], sections: [{ name: 'A', bar: 0 }] };
    await idbPut('audio:' + mine.id, new File([new Uint8Array(100)], 'mine.wav', { type: 'audio/wav' })); mine.audioName = 'mine.wav'; addUserChart(mine);
    await window.dhFlush();
    const data = store.dump();
    const db = await idb(); await new Promise(r => { const t = db.transaction('audio', 'readwrite'); t.objectStore('audio').clear(); t.oncomplete = r; });
    for (const k of Object.keys(localStorage)) if (k.startsWith('drumhero.')) localStorage.removeItem(k);
    await restoreData(data);
    return { drill: !!drill, keys: Object.keys(data).length };
  });
  await page.reload();
  const e2 = await ev(async () => { const r = await window.dhLessons; await new Promise(x => setTimeout(x, 300)); const keys = await idbKeys();
    const lessonSongs = userCharts.filter(c => c.lessonKey);
    return { r, n: userCharts.length, withAudio: lessonSongs.filter(c => keys.includes(audioKey(c))).length, lessons: lessonSongs.length, keys }; });
  check('V2.11', 'After a restore, the lesson recordings come back from the lessons folder', e2.n === 5 && e2.lessons === 4 && e2.withAudio === 4 && e2.keys.filter(k => k.startsWith('lesson:')).length === 2,
    `${e2.withAudio} of ${e2.lessons} lesson songs have their recording; ${JSON.stringify(e2.r)}`);
  const e3 = await page.waitForFunction(() => /Not in the backup/.test(document.getElementById('banner').textContent), null, { timeout: 15000 }).then(() => banner()).catch(() => banner());
  check('V2.12', 'After a restore, the recording attached by hand is named so it can be attached again', /Not in the backup.*My Own Song/.test(e3), e3);

  // 6. Practice left early is logged (minutes and streak), without stars.
  const f = await ev(async () => {
    const drill = userCharts.find(c => c.title === 'Tom Drill');
    await loadChart(drill.id); rd.mode = 'practice'; rd.loop = 4; rd.section = 'all';
    const n0 = runLog.length, mins0 = progressStats().week;
    startGame(); game.start = performance.now() - 30000;       // 30 seconds into the loop
    stopGame(false);                                            // Quit from the pause menu
    const last = runLog[runLog.length - 1];
    return { added: runLog.length - n0, last, weekMin: progressStats().week - mins0, best: bestFor(drill.id) };
  });
  check('V2.13', 'Quitting a loop after 30 s logs 30 s of practice, marked left early, no stars', f.added === 1 && f.last.partial && f.last.dur === 30 && f.last.stars === 0 && !f.best,
    JSON.stringify({ dur: f.last && f.last.dur, partial: f.last && f.last.partial, stars: f.last && f.last.stars }));
  const f2 = await ev(() => { const n0 = runLog.length; startGame(); game.start = performance.now() - 3000; stopGame(false); return runLog.length - n0; });
  check('V2.14', 'A start abandoned within 10 seconds is not logged', f2 === 0, 'added ' + f2);

  // 7. Scoring: mashing every pad, the wrong sound, and a clean run.
  const play = async how => ev(async how => {
    const full = userCharts.find(c => c.title === 'Test Song');
    await loadChart(full.id); rd.mode = 'perform'; rd.section = 'all'; rd.loop = 1; prefs.dyn = 0;
    startGame(); const g = game; g.start = performance.now() - 1e5;      // pretend the song started long ago: every hit below is in the past
    const hit = (pad, t, art) => window.dispatchEvent(new CustomEvent('drumhit', { detail: { pad, art: art || null, velocity: 90, time: g.start + g.lat + t } }));
    if (how === 'mash') { for (let t = 0; t < g.end; t += 62) for (const p of ['kick', 'snare', 'hihat', 'tom1', 'tom2', 'tom3', 'crash1', 'crash2', 'ride']) hit(p, t); }
    else for (const n of g.notes.slice()) hit(n.pad, n.t, how === 'clean' ? n.art : null);
    g.missPtr = g.notes.length;
    const extra = g.extra; stopGame(true);
    return { pct: lastResult.pct, stars: lastResult.stars, extra, art: lastResult.notes };
  }, how);
  const clean = await play('clean'), wrong = await play('noart'), mash = await play('mash');
  check('V2.15', 'A clean run still scores 100% and 5 stars', clean.pct === 100 && clean.stars === 5, JSON.stringify(clean));
  check('V2.16', 'Plain snare where the chart asks for cross-stick costs half a note each (8 of 160 notes: 97.5%)', wrong.pct === 98 && clean.pct === 100, JSON.stringify(wrong));
  check('V2.17', 'Hitting every pad nonstop no longer scores 100% and 5 stars', mash.pct <= 10 && mash.stars <= 1, JSON.stringify({ pct: mash.pct, stars: mash.stars, extra: mash.extra }));
  const dbl = await ev(async () => {
    const full = userCharts.find(c => c.title === 'Test Song');
    await loadChart(full.id); startGame(); const g = game; g.start = performance.now() - 1e5;
    for (const n of g.notes.slice()) for (const dt of [0, 15]) window.dispatchEvent(new CustomEvent('drumhit', { detail: { pad: n.pad, art: n.art || null, velocity: 90, time: g.start + g.lat + n.t + dt } }));
    g.missPtr = g.notes.length; stopGame(true); return { pct: lastResult.pct, dbl: lastRun.dbl, extra: lastRun.extra };
  });
  check('V2.18', 'Double triggers 15 ms after each hit are not counted as extra hits', dbl.pct === 100 && dbl.extra === 0, JSON.stringify(dbl));

  // 8. A song pauses itself when the game goes out of sight.
  const h = await ev(async () => {
    const drill = userCharts.find(c => c.title === 'Tom Drill'); await loadChart(drill.id); go('play');
    await new Promise(r => setTimeout(r, 2500));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    const out = { paused: !!(game && game.paused), why: game && game.why, line: document.getElementById('pauseLine').textContent };
    delete document.hidden; stopGame(false); go('home');
    return out;
  });
  check('V2.19', 'The song pauses when the window is hidden', h.paused && h.why === 'hidden', JSON.stringify(h));

  // 9. Home: Keep learning leads to the own song played last, on its weakest part.
  const k = await ev(async () => {
    const full = userCharts.find(c => c.title === 'Test Song');
    runLog.push({ id: full.id, title: full.title, d: Date.now(), bpm: 80, native: 80, pct: 80, dyn: null, eff: 80, stars: 2, off: 0, whole: true, range: 'all', dur: 24,
      secs: [{ name: 'Verse', eff: 95, i: 0 }, { name: 'Chorus', eff: 62, i: 1 }] });
    go('home');
    const tile = document.getElementById('tContinue').innerText.replace(/\s+/g, ' ');
    screenApi.home.open('tContinue');
    return { tile, screen, cur: cur.title, sec: rd.section };
  });
  check('V2.20', 'Home: Keep learning opens Test Song on the Chorus (its weakest part)', /Keep learning/i.test(k.tile) && /Test Song/.test(k.tile) && /Chorus/.test(k.tile) && k.screen === 'ready' && k.cur === 'Test Song' && k.sec === 1, JSON.stringify(k));

  // 10. The daily backup on the server.
  const bk = await ev(async () => { const r = await fetch('/backup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(store.dump()) }); return { status: r.status, body: await r.json() }; });
  const bfile = bk.body && bk.body.saved && path.join(app, 'backups', bk.body.saved);
  const bdata = bfile && fs.existsSync(bfile) ? JSON.parse(fs.readFileSync(bfile, 'utf8')) : null;
  check('V2.21', 'The server saves a dated backup that holds the songs', bk.status === 200 && bdata && JSON.parse(bdata['drumhero.charts.v1']).length === 5, JSON.stringify(bk));
  const lessonsUntouched = fs.readdirSync(lessons).sort().join(',');
  check('V2.22', 'The lessons folder is only read (nothing written to it)', lessonsUntouched === ['drill.drumhero.json', 'drill.stems.wav', 'manifest.json', 'test-song.stems.wav', 'ts-easy.drumhero.json', 'ts-full.drumhero.json', 'ts-medium.drumhero.json'].join(','), lessonsUntouched);

  check('V2.23', 'No page errors', !errors.filter(x => !/Failed to load resource/.test(x)).length, errors.slice(0, 5).join(' | '));
  await browser.close(); srv.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length} of ${results.length} V2 checks passed.`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
