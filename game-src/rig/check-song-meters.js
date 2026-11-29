// Songs in 6/8, 3/4 and 12/8: every built-in block that is not a rudiment can go into a song, by the builder's own
// lists, and such a song keeps its notes through MIDI export and import.
//   node rig/check-song-meters.js [app.html]
const robot = require('./robot');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
(async () => {
  const { browser, page, errors } = await robot.open(app, { viewport: { width: 1280, height: 720 }, connect: false });
  const r = await page.evaluate(() => {
    const out = { meters: songMeters(), offered: 0, lessons: LESSONS.filter(c => !/^Rudiments/.test(c.pack)).length, missing: [], bad: [], songs: [] };
    const offered = new Set();
    for (const ts of out.meters) {
      const kinds = blockKinds(ts), fills = fillBlocks(ts);
      for (const k of kinds) for (const c of k.charts) offered.add(c.id);
      const blocks = kinds.flatMap(k => k.charts);
      const form = { title: 'T ' + ts, bpm: 87, ts, sections: blocks.slice(0, 12).map((b, i) => ({ name: 'S' + (i + 1), block: b.id, bars: b.bars + (i % 2), fill: i % 2 && fills.length ? fills[i % fills.length].id : '' })) };
      const c = buildSong(form);
      // Own construction: bar by bar from the block's notes.
      const pl = TS[ts]; let bar = 0, want = [];
      for (const s of form.sections) {
        const blk = blockById(s.block), fill = s.fill && blockById(s.fill);
        for (let b = 0; b < s.bars; b++) {
          const src = fill && b === s.bars - 1 ? fill : blk, sbar = src === fill ? 0 : b % src.bars;
          for (const n of src.notes) { const nb = Math.floor(n.p / pl + 1e-6); if (nb === sbar) want.push([n.pad, +(n.p - sbar * pl + (bar + b) * pl).toFixed(4), n.v, n.art || '', n.hand || ''].join('|')); }
        }
        bar += s.bars;
      }
      const key = n => [n.pad, +n.p.toFixed(4), n.v, n.art || '', n.hand || ''].join('|');
      const got = c.notes.map(key).sort(), w = want.sort();
      const same = got.length === w.length && got.every((x, i) => x === w[i]);
      const back = midiToChart(chartToMidi(c).buffer, 'x');
      const bk = back.notes.map(key).sort();
      const rt = bk.length === got.length && bk.every((x, i) => x === got[i]) && back.ts === ts && back.bars === c.bars && Math.abs(back.bpm - c.bpm) < 0.01 && back.sections.length === c.sections.length;
      out.songs.push({ ts, blocks: blocks.length, fills: fills.length, bars: c.bars, wantBars: bar, notes: c.notes.length, same, rt, pulses: c.pulses, sub: c.sub });
      if (!same || !rt || c.bars !== bar || c.ts !== ts) out.bad.push(ts);
    }
    for (const c of LESSONS) if (!/^Rudiments/.test(c.pack) && !offered.has(c.id)) out.missing.push(c.title);
    out.offered = offered.size;
    return out;
  }).catch(e => ({ error: String(e) }));
  let ok = true;
  const say = (pass, t, d) => { console.log((pass ? 'PASS  ' : 'FAIL  ') + t + (d ? '  ' + JSON.stringify(d) : '')); if (!pass) ok = false; };
  if (r.error) say(false, r.error); else {
    say(r.meters.length === 4, 'songs can be in 4/4, 6/8, 3/4 and 12/8', r.meters);
    say(!r.missing.length, 'every built-in lesson that is not a rudiment is offered as a block', { lessons: r.lessons, missing: r.missing });
    say(!r.bad.length, 'a song in each time is built bar for bar from its blocks and survives MIDI export and import', r.songs);
    say(r.songs.every(s => s.fills > 0), 'each time has at least one fill for End with fill');
  }
  // On screen: Build a song, Time to 6/8, open the first section, End with fill, save, then open it on Ready.
  const btn = name => page.evaluate(name => { const b = [...document.querySelectorAll('#setPane .f')].find(x => x.textContent.trim() === name); if (!b) return false; b.click(); return true; }, name);
  const row = label => page.evaluate(label => { const x = [...document.querySelectorAll('#setPane .row')].find(x => x.firstChild.textContent === label); return x ? x.querySelector('b span').textContent : null; }, label);
  const step = (label, dir) => page.evaluate(([label, dir]) => { const x = [...document.querySelectorAll('#setPane .row')].find(x => x.firstChild.textContent === label); x.querySelectorAll('button')[dir > 0 ? 1 : 0].click(); }, [label, dir]);
  const setRow = async (label, want, max = 40) => { for (let i = 0; i < max; i++) { if (await row(label) === want) return true; await step(label, 1); } return false; };
  await page.evaluate(() => go('settings', { section: 'songs' }));
  for (const ts of ['6/8', '3/4', '12/8']) {
    await btn('Build a song');
    const t = await setRow('Time', ts);
    const rows = await page.evaluate(() => [...document.querySelectorAll('#setPane .row')].map(x => x.firstChild.textContent));
    await page.evaluate(() => { [...document.querySelectorAll('#setPane .row')].find(x => /^1\. /.test(x.firstChild.textContent)).click(); });
    const kinds = await row('Kind'), blk = await row('Block');
    await step('End with fill', 1); const fill = await row('End with fill');
    await btn('Done'); await btn('Save song');
    const c = await page.evaluate(() => { const c = userCharts[userCharts.length - 1]; openReady(c.id, { back: 'library' }); return { ts: c.ts, bars: c.bars, notes: c.notes.length, form: c.form.ts, screen, secs: c.sections.length, bpm: c.bpm, rd: rd.bpm }; });
    say(t && c.ts === ts && c.form === ts && c.notes > 0 && c.screen === 'ready' && fill !== 'No' && c.rd === c.bpm, 'on screen: a song in ' + ts + ' is built, ends a section with a fill, saves and opens on Ready', { rows: rows.length, kinds, blk, fill, c });
    await page.evaluate(() => go('settings', { section: 'songs' }));
  }
  // Edit form with a new tempo: Ready opens at the new tempo, not the remembered one.
  const tempo = await page.evaluate(() => { const c = userCharts[userCharts.length - 1]; prefs.bpmBy[c.id] = 50; startBuilder(c); sb.bpm = 80; saveSong(); openReady(c.id, { back: 'library' }); return rd.bpm; });
  say(tempo === 80, 'after Edit form changes the tempo, Ready opens at the new tempo', { tempo });
  say(!errors.length, 'no page errors', errors);
  await browser.close();
  process.exit(ok ? 0 : 1);
})();
