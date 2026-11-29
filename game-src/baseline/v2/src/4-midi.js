// ===================== MIDI files: import and export =====================
// General MIDI drum notes to pads. Anything not listed is ignored.
const GM_IN = {
  35: ['kick'], 36: ['kick'], 37: ['snare', 'xstick'], 38: ['snare'], 39: ['snare'], 40: ['snare'],
  41: ['tom3'], 43: ['tom3'], 58: ['tom3'], 45: ['tom2'], 47: ['tom2'], 48: ['tom1'], 50: ['tom1'],
  42: ['hihat'], 22: ['hihat'], 44: ['hhpedal'], 46: ['hihat', 'open'], 26: ['hihat', 'open'],
  49: ['crash1'], 55: ['crash1'], 57: ['crash2'], 52: ['crash2'], 51: ['ride'], 59: ['ride'], 53: ['ride', 'bell'],
};

function parseMidi(buf) {
  const d = new DataView(buf); let o = 0;
  const str = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(o++)); return s; };
  const u32 = () => { const v = d.getUint32(o); o += 4; return v; };
  const u16 = () => { const v = d.getUint16(o); o += 2; return v; };
  const vlq = () => { let v = 0, b; do { b = d.getUint8(o++); v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
  if (str(4) !== 'MThd') throw Error('Not a MIDI file');
  const hl = u32(); u16(); const ntr = u16(), div = u16(); o = 8 + hl;
  if (div & 0x8000) throw Error('SMPTE-timed MIDI files are not supported');
  const out = { ppq: div, tempos: [], sigs: [], notes: [] };
  for (let t = 0; t < ntr && o < d.byteLength; t++) {
    if (str(4) !== 'MTrk') throw Error('Bad MIDI track');
    const end = u32() + o; let tick = 0, rs = 0;
    while (o < end) {
      tick += vlq();
      let st = d.getUint8(o);
      if (st & 0x80) { o++; if (st < 0xf0) rs = st; } else st = rs;
      if (st === 0xff) {
        const type = d.getUint8(o++), len = vlq();
        if (type === 0x51 && len === 3) out.tempos.push({ tick, us: (d.getUint8(o) << 16) | (d.getUint8(o + 1) << 8) | d.getUint8(o + 2) });
        if (type === 0x58 && len >= 2) out.sigs.push({ tick, num: d.getUint8(o), den: 1 << d.getUint8(o + 1) });
        o += len;
      } else if (st === 0xf0 || st === 0xf7) { o += vlq(); }
      else {
        const hi = st & 0xf0, d1 = d.getUint8(o++);
        const d2 = hi === 0xc0 || hi === 0xd0 ? 0 : d.getUint8(o++);
        if (hi === 0x90 && d2 > 0) out.notes.push({ tick, note: d1, vel: d2, ch: st & 0x0f });
      }
    }
    o = end;
  }
  return out;
}

function midiToChart(buf, title) {
  const m = parseMidi(buf);
  let notes = m.notes.filter(n => n.ch === 9);
  if (!notes.length) notes = m.notes;
  notes = notes.filter(n => GM_IN[n.note]);
  if (!notes.length) throw Error('No drum notes found in that file');
  const sig = m.sigs.sort((a, b) => a.tick - b.tick)[0] || { num: 4, den: 4 };
  const compound = sig.den === 8 && sig.num % 3 === 0 && sig.num >= 6;
  const pulseTicks = compound ? m.ppq * 1.5 : m.ppq;
  const pulses = compound ? sig.num / 3 : sig.num * 4 / sig.den;
  const tempos = (m.tempos.length ? m.tempos : [{ tick: 0, us: 500000 }]).sort((a, b) => a.tick - b.tick);
  if (tempos[0].tick > 0) tempos.unshift({ tick: 0, us: tempos[0].us });
  const tempo = tempos.map(t => ({ p: t.tick / pulseTicks, bpm: 60e6 / t.us * m.ppq / pulseTicks }));
  const c = { id: newId(), title, pack: 'My songs', user: true, ts: `${sig.num}/${sig.den}`, pulses, sub: compound ? 6 : 4,
    bpm: Math.round(tempo[0].bpm * 100) / 100, notes: [], sections: [{ name: 'Song', bar: 0 }] };
  if (tempo.length > 1) c.tempo = tempo;
  for (const n of notes) {
    const [pad, art] = GM_IN[n.note];
    const x = { p: Math.round(n.tick / pulseTicks * 48) / 48, pad, v: n.vel };   // snap to a fine grid that holds 16ths and triplets
    if (art) x.art = art;
    c.notes.push(x);
  }
  // Drop exact duplicates (same pad, same position).
  const seen = new Set();
  c.notes = c.notes.filter(n => { const k = n.pad + (n.art || '') + '@' + n.p; if (seen.has(k)) return false; seen.add(k); return true; });
  sortNotes(c);
  c.bars = Math.max(1, Math.floor(c.notes[c.notes.length - 1].p / pulses + 1e-6) + 1);
  return c;
}

function chartToMidi(c) {
  const ppq = 480, compound = /\/8$/.test(c.ts) && (+c.ts.split('/')[0]) % 3 === 0 && +c.ts.split('/')[0] >= 6;
  const pulseTicks = compound ? ppq * 1.5 : ppq;
  const ev = [];
  const [num, den] = c.ts.split('/').map(Number);
  ev.push({ tick: 0, o: 0, b: [0xff, 0x58, 4, num, Math.log2(den), 24, 8] });
  for (const t of (c.tempo && c.tempo.length ? c.tempo : [{ p: 0, bpm: c.bpm }])) {
    const us = Math.round(60e6 / (t.bpm * pulseTicks / ppq));
    ev.push({ tick: Math.round(t.p * pulseTicks), o: 1, b: [0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255] });
  }
  for (const n of c.notes) {
    if (n.grace) continue;
    const tick = Math.round(n.p * pulseTicks), note = gmNote(n.pad, n.art);
    ev.push({ tick, o: 3, b: [0x99, note, clampV(n.v || 90)] });
    ev.push({ tick: tick + 60, o: 2, b: [0x89, note, 0] });
  }
  ev.sort((a, b) => a.tick - b.tick || a.o - b.o);
  const bytes = []; let last = 0;
  const vlq = v => { const s = [v & 0x7f]; while ((v >>= 7)) s.unshift((v & 0x7f) | 0x80); return s; };
  for (const e of ev) { bytes.push(...vlq(e.tick - last), ...e.b); last = e.tick; }
  bytes.push(0, 0xff, 0x2f, 0);
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, ppq >> 8, ppq & 255, 0x4d, 0x54, 0x72, 0x6b,
    (bytes.length >>> 24) & 255, (bytes.length >>> 16) & 255, (bytes.length >>> 8) & 255, bytes.length & 255];
  return new Uint8Array([...head, ...bytes]);
}
