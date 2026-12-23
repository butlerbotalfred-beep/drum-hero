// ===================== Charts: format, lesson builder, lesson library =====================
// A chart: { id, title, pack, ts, pulses (clicks per bar), sub (grid cells per click), bpm (clicks per minute),
//   bars, notes: [{ p (position in clicks), pad, v (target velocity), art, hand, grace, lead }],
//   sections: [{ name, bar }], tempo: [{ p, bpm }] (optional tempo map), video, tip, audioName, audioOffset }
const TS = { '4/4': 4, '3/4': 3, '2/4': 2, '6/8': 2, '12/8': 4 };
const VEL = { x: 90, X: 118, m: 64, o: 38 };
const LANE = {
  hihat: ['hihat'], hho: ['hihat', 'open'], hhp: ['hhpedal'], snare: ['snare'], xs: ['snare', 'xstick'],
  tom1: ['tom1'], tom2: ['tom2'], tom3: ['tom3'], crash1: ['crash1'], crash2: ['crash2'],
  ride: ['ride'], bell: ['ride', 'bell'], kick: ['kick'],
};
const clampV = v => Math.max(12, Math.min(127, Math.round(v)));
const sortNotes = c => { c.notes.sort((a, b) => a.p - b.p || (b.lead || 0) - (a.lead || 0)); return c; };

// Kit lessons are written as one string per drum per bar: x hit, X accent, m medium, o ghost, . rest.
// form: [section name, bar sequence of part names, loudness at start, loudness at end]
function lesson(d) {
  const ts = d.ts || '4/4', pulses = TS[ts], grid = d.grid || 16;
  const c = { id: d.id, title: d.name, pack: d.pack, ts, pulses, sub: grid / pulses, bpm: d.bpm, notes: [], sections: [], video: d.video, tip: d.tip };
  let bar = 0;
  for (const [name, seq, d0 = 1, d1 = d0] of d.form) {
    c.sections.push({ name, bar });
    const keys = seq.trim().split(/\s+/), total = keys.length * grid;
    keys.forEach((k, bi) => {
      const part = d.parts[k];
      if (!part) throw Error(`${d.id}: no part ${k}`);
      const stick = part.stick ? part.stick.replace(/\s/g, '') : null;
      for (const lane in part) {
        if (lane === 'stick') continue;
        const pat = part[lane].replace(/\s/g, '');
        if (pat.length !== grid) throw Error(`${d.id} ${k}.${lane}: ${pat.length} steps, want ${grid}`);
        const [pad, art] = LANE[lane];
        [...pat].forEach((ch, i) => {
          if (ch === '.') return;
          if (!VEL[ch]) throw Error(`${d.id}: bad character ${ch}`);
          const f = d0 + (d1 - d0) * ((bi * grid + i) / total);
          const n = { p: (bar + bi) * pulses + i * pulses / grid, pad, v: clampV(VEL[ch] * f) };
          if (art) n.art = art;
          if (stick && stick[i] && stick[i] !== '.') n.hand = stick[i];
          c.notes.push(n);
        });
      }
    });
    bar += keys.length;
  }
  c.bars = bar;
  return sortNotes(c);
}

// Rudiments are written as sticking tokens on a grid: R L, > accent, f flam, d drag, z buzz, 2 diddle, - rest.
function rudiment(num, name, fam, grid, pat, bpm, bars = 4, video) {
  const c = { id: 'rud' + num, title: `${num}. ${name}`, pack: 'Rudiments: ' + fam, ts: '4/4', pulses: 4, sub: grid / 4, bpm, bars, notes: [], sections: [{ name, bar: 0 }], video, rud: true,
    tip: 'Sticking is on each note. Only rhythm and accents are scored.' };
  const toks = pat.trim().split(/\s+/), step = 4 / grid;
  for (let i = 0; i < grid * bars; i++) {
    const t = toks[i % toks.length];
    if (t === '-') continue;
    const m = /^([fdz2>]*)([RL])$/.exec(t);
    if (!m) throw Error(`rudiment ${num}: bad token ${t}`);
    const fl = m[1], hand = m[2], other = hand === 'R' ? 'L' : 'R', p = i * step;
    const lead = (ms) => c.notes.push({ p, pad: 'snare', v: 34, hand: other, grace: true, lead: ms });
    if (fl.includes('f')) lead(30);
    if (fl.includes('d')) { lead(64); lead(32); }
    const n = { p, pad: 'snare', v: fl.includes('>') ? 118 : 76, hand };
    if (fl.includes('z')) n.art = 'buzz';
    c.notes.push(n);
    if (fl.includes('2')) c.notes.push({ p: p + step / 2, pad: 'snare', v: 70, hand });
  }
  return sortNotes(c);
}

// ---------- Tutorials the lessons point to ----------
const YT = id => 'https://www.youtube.com/watch?v=' + id;
const V = {
  g90: ['Play 90% of worship songs with this groove', 'Stephen Clark', YT('DaXEZ5fHka8')],
  g5: ['5 Grooves EVERY Church Drummer NEEDS to Know', 'Worship Artistry', YT('r24vADVmTy0')],
  g4: ['4 Grooves Every Worship Drummer Should Know', 'Worship Leader Hangout', YT('MuIKbaoKUbs')],
  t3: ['3 Essential Tom Grooves for Worship Drummers', 'Worship Artistry', YT('lGv51w504sc')],
  t5: ['5 EASY Tom Beats EVERY Church Drummer Should Know', 'Drum Beats Online', YT('cTTR8HdFeVc')],
  bFloor: ['Drum Training- Dynamic Techniques #5- Building with the Floor Tom and Snare', 'Worship Catalyst', YT('lHgPVEyNZwc')],
  bFix: ['Fix Your Worship Drumming Builds FOREVER (Easy Technique)', 'Adam Z Drumming', YT('x7ElX4_Rcx8')],
  bBig: ['The BEST Groove for the HUGE Worship Moments \u26a1\ufe0f', 'DeBoltDrumming', YT('AOmZCwKKIzI')],
  bSoft: ['How to play softly in church - but still use STICKS!', 'Stephen Clark', YT('Tu7QTM5r2oI')],
  s68: ['3 Steps to playing in 6/8 in CHURCH', 'Stephen Clark', YT('b-cBqXDcj9Q')],
  s34: ['3 steps to playing in 3/4 time without wrecking the band', 'Stephen Clark', YT('aDh8xdFz5Oc')],
  s68b: ['How To Play 6/8 Drum Beats', 'Jon Dittert Drums', YT('eWy1gkCP7iI')],
  s68f: ['5 Worship Drum Fills for Beginners in 6/8 (Easy to Learn!)', 'Adam Z Drumming', YT('rEyuxafK7uk')],
  ghost: ['Perfect Ghost Notes Techniques and Exercises', 'Noah Alexxander', YT('0-08d_jnei4')],
  parts: ['5 Must Learn Worship Drum Parts for Beginners', 'Timothy Cincala', YT('Duu3YOTaeW4')],
  new7: ['7 things I wish I knew as a new church drummer', 'Stephen Clark', YT('NEXM-BkLfCU')],
  pas: ['International Drum Rudiments', 'Percussive Arts Society', 'https://www.pas.org/resources/rudiments'],
  para: ['Vic Firth Rudiment Lessons: Single Paradiddle', 'Vic Firth', YT('vOLzV8dWCgw')],
  pdd: ['Vic Firth Rudiment Lessons: Paradiddle-diddle', 'Vic Firth', YT('gXlB9bBUMK4')],
  flamp: ['Flam Paradiddle - Drum Rudiment Lesson (Drumeo)', 'Drumeo', YT('4_xWnXHYiR4')],
};
const PACKS = [
  { name: 'Core worship grooves', blurb: 'The handful of grooves that carry most of a Sunday set, at verse and chorus volume.', videos: [V.g90, V.g5, V.g4] },
  { name: 'Tom grooves', blurb: 'Floor tom patterns for bridges and big sections.', videos: [V.t3, V.t5] },
  { name: 'Builds and dynamics', blurb: 'Crescendos, quiet playing with sticks and the big moment. Dynamics scoring matters most here.', videos: [V.bFloor, V.bFix, V.bBig, V.bSoft] },
  { name: '6/8 and 3/4', blurb: 'Compound and waltz time, with fills and a build.', videos: [V.s68, V.s34, V.s68b, V.s68f] },
  { name: 'CCM kit exercises', blurb: 'Ghost notes, fills that land, transitions and a full song form.', videos: [V.ghost, V.parts, V.new7] },
  { name: 'Rudiments: Rolls', blurb: 'PAS rudiments 1 to 15.', videos: [V.pas] },
  { name: 'Rudiments: Paradiddles', blurb: 'PAS rudiments 16 to 19.', videos: [V.pas, V.para, V.pdd] },
  { name: 'Rudiments: Flams', blurb: 'PAS rudiments 20 to 30.', videos: [V.pas, V.flamp] },
  { name: 'Rudiments: Drags', blurb: 'PAS rudiments 31 to 40.', videos: [V.pas] },
];

// ---------- Shared bars (4/4, sixteen steps) ----------
const P = {
  VX:  { hihat: 'm.m. m.m. m.m. m.m.', xs: '.... x... .... x...', kick: 'x... .... x.x. ....' },
  CH:  { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' },
  CHc: { crash1: 'X... .... .... ....', hihat: '..x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' },
  B8:  { snare: 'x.x. x.x. x.x. x.x.', kick: 'x... x... x... x...' },
  B16: { snare: 'xxxx xxxx xxxx xxxx', kick: 'x... x... x... x...', stick: 'RLRL RLRL RLRL RLRL' },
  BT:  { snare: 'x.x. x.x. x.x. x.x.', tom3: 'x.x. x.x. x.x. x.x.', kick: 'x... x... x... x...' },
  BIGc:{ crash1: 'X... x... x... x...', snare: '.... X... .... X...', kick: 'x.x. ..x. x.x. ....' },
  BIG: { crash1: 'x... x... x... x...', snare: '.... X... .... X...', kick: 'x.x. ..x. x.x. ....' },
  F1:  { hihat: 'x.x. x.x. x.x. ....', snare: '.... X... .... xxxx', kick: 'x... ..x. x... ....' },
  F2:  { hihat: 'x.x. x.x. .... ....', snare: '.... X... xxxx ....', tom1: '.... .... .... xx..', tom3: '.... .... .... ..xx', kick: 'x... ..x. x... x...' },
  F4:  { snare: 'xxxx .... .... ....', tom1: '.... xxxx .... ....', tom2: '.... .... xxxx ....', tom3: '.... .... .... xxxx', kick: 'x... x... x... x...' },
  TF:  { tom3: 'x.x. ..x. x.x. ..x.', snare: '.... X... .... X...', kick: 'x... .... x.x. ....' },
};
const G = 'Core worship grooves', T = 'Tom grooves', B = 'Builds and dynamics', S = '6/8 and 3/4', C = 'CCM kit exercises';

const LESSONS = [
  // ----- Core worship grooves -----
  lesson({ id: 'g-verse', pack: G, name: 'Verse pocket, cross-stick', bpm: 72, video: [V.g90, V.g5],
    tip: 'Stay under the vocal: cross-stick on 2 and 4, soft hi-hat.',
    parts: P, form: [['Verse', 'VX VX VX VX VX VX VX VX', 0.75]] }),
  lesson({ id: 'g-chorus', pack: G, name: 'Chorus groove, straight 8ths', bpm: 76, video: [V.g90, V.g4],
    tip: 'Crash starts each four-bar phrase. Make the backbeat your loudest note.',
    parts: P, form: [['Chorus', 'CHc CH CH CH CHc CH CH CH']] }),
  lesson({ id: 'g-floor4', pack: G, name: 'Four on the floor', bpm: 118, video: [V.g5],
    tip: 'Kick on every beat. In the chorus, open the hi-hat off-beats.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... x... x... x...' },
             Bc: { crash1: 'X... .... .... ....', hho: '..x. ..x. ..x. ..x.', snare: '.... X... .... X...', kick: 'x... x... x... x...' },
             B: { hho: '..x. ..x. ..x. ..x.', snare: '.... X... .... X...', kick: 'x... x... x... x...' } },
    form: [['Verse', 'A A A A', 0.75], ['Chorus', 'Bc B B B']] }),
  lesson({ id: 'g-half', pack: G, name: 'Half-time feel', bpm: 70, video: [V.g4],
    tip: 'One backbeat per bar, on beat 3. Leave the space alone.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... .... X... ....', kick: 'x... ..x. .... ..x.' } },
    form: [['Half-time', 'A A A A A A A A', 0.9]] }),
  lesson({ id: 'g-16', pack: G, name: 'Ballad with 16th-note hi-hat', bpm: 64, video: [V.g5],
    tip: 'Both hands on hi-hat; right hand plays snare on 2 and 4.',
    parts: { A: { hihat: 'xmxm .mxm xmxm .mxm', snare: '.... X... .... X...', kick: 'x... ...x x.x. ....', stick: 'RLRL RLRL RLRL RLRL' } },
    form: [['Ballad', 'A A A A A A A A', 0.85]] }),
  lesson({ id: 'g-wash', pack: G, name: 'Washy chorus on the crash', bpm: 74, video: [V.g4, V.bBig],
    tip: 'Quarter notes on the crash, played like a ride. Big but even.',
    parts: P, form: [['Chorus', 'BIGc BIG BIG BIG BIGc BIG BIG BIG']] }),
  lesson({ id: 'g-kicks', pack: G, name: 'Same hands, four kicks', bpm: 76, video: [V.g90],
    tip: 'The hands never change. Only the kick moves, section by section.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... .... x... ....' },
             B: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' },
             C2: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x..x .... x.x. ....' },
             D: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x.x. ..x. ..x. ..x.' } },
    form: [['Kick 1', 'A A'], ['Kick 2', 'B B'], ['Kick 3', 'C2 C2'], ['Kick 4', 'D D']] }),
  lesson({ id: 'g-form', pack: G, name: 'Verse into chorus', bpm: 74, video: [V.g90, V.bFix],
    tip: 'Quiet verse, two-bar build, chorus. Land crash and kick together.',
    parts: P, form: [['Verse', 'VX VX VX VX', 0.7], ['Build', 'B8 B8', 0.4, 1], ['Chorus', 'CHc CH CH CH'], ['Down', 'VX VX', 0.6]] }),

  // ----- Tom grooves -----
  lesson({ id: 't-floor8', pack: T, name: 'Floor tom 8ths', bpm: 76, video: [V.t3, V.t5],
    tip: 'Right hand on the floor tom. Snare still on 2 and 4.',
    parts: P, form: [['Toms', 'TF TF TF TF TF TF TF TF', 0.9]] }),
  lesson({ id: 't-floor16', pack: T, name: 'Floor tom 16th pulse', bpm: 66, video: [V.t3],
    tip: 'Alternate hands on the floor tom. Accent the beat, rest low.',
    parts: { A: { tom3: 'Xmxm .mxm Xmxm .mxm', snare: '.... X... .... X...', kick: 'x... x... x... x...', stick: 'RLRL RLRL RLRL RLRL' } },
    form: [['Pulse', 'A A A A A A A A', 0.9]] }),
  lesson({ id: 't-bridge', pack: T, name: 'Tom and snare bridge', bpm: 72, video: [V.t5],
    tip: 'A syncopated floor tom figure under a plain backbeat.',
    parts: { A: { tom3: 'x..x ..x. x..x ..x.', snare: '.... x... .... x...', kick: 'x... .... x... ....' } },
    form: [['Bridge', 'A A A A A A A A', 0.85]] }),
  lesson({ id: 't-talk', pack: T, name: 'Rack and floor conversation', bpm: 74, video: [V.t5],
    tip: 'Floor tom asks, rack tom answers.',
    parts: { A: { tom3: 'x.x. .... x.x. ....', snare: '.... x... .... x...', tom2: '.... ..x. .... ..x.', kick: 'x... .... x... ....' },
             A2: { tom3: 'x.x. .... x.x. ....', snare: '.... x... .... x...', tom2: '.... ..x. .... ..xx', kick: 'x... .... x... ....' } },
    form: [['Toms', 'A A A A2 A A A A2', 0.9]] }),
  lesson({ id: 't-tribal', pack: T, name: 'Tribal 16ths', bpm: 84, video: [V.t3],
    tip: 'No cymbals at all. Let the toms ring.',
    parts: { A: { tom3: 'x..x ..x. ..x. .x..', tom1: '.... x... .... x...', snare: '.... .... ..x. ....', kick: 'x... ..x. x... ....' } },
    form: [['Toms', 'A A A A A A A A']] }),
  lesson({ id: 't-build', pack: T, name: 'Tom bridge into a chorus', bpm: 72, video: [V.t3, V.bFloor],
    tip: 'Toms grow from half volume to full, then land on the chorus.',
    parts: P, form: [['Bridge', 'TF TF TF TF TF TF BT BT', 0.5, 1], ['Chorus', 'BIGc BIG BIG BIG']] }),

  // ----- Builds and dynamics -----
  lesson({ id: 'b-snare8', pack: B, name: 'Snare 8th-note build', bpm: 76, video: [V.bFix],
    tip: 'Start softer than feels natural. Watch the loudness bar on the right.',
    parts: P, form: [['Groove', 'CH CH', 0.8], ['Build', 'B8 B8 B8 B8', 0.35, 1], ['Chorus', 'CHc CH CH CH']] }),
  lesson({ id: 'b-floor', pack: B, name: 'Floor tom and snare build', bpm: 72, video: [V.bFloor],
    tip: 'Both hands together. Save your loudest playing for the final bar.',
    parts: P, form: [['Build', 'BT BT BT BT BT BT BT BT', 0.3, 1], ['Chorus', 'BIGc BIG BIG BIG']] }),
  lesson({ id: 'b-16', pack: B, name: 'Two-bar 16th-note build', bpm: 72, video: [V.bFix],
    tip: 'Alternating strokes on the snare, quiet to loud in two bars.',
    parts: P, form: [['Groove', 'CH CH', 0.8], ['Build', 'B16 B16', 0.35, 1], ['Chorus', 'CHc CH CH CH']] }),
  lesson({ id: 'b-subdiv', pack: B, name: 'Subdivision build', bpm: 72, video: [V.bFix, V.bFloor],
    tip: 'Denser as well as louder: quarters, then 8ths, then 16ths.',
    parts: { Q: { snare: 'x... x... x... x...', tom3: 'x... x... x... x...', kick: 'x... x... x... x...' }, E: P.BT, S16: P.B16, CHc: P.CHc, CH: P.CH },
    form: [['Build', 'Q E S16 S16', 0.4, 1], ['Chorus', 'CHc CH CH CH']] }),
  lesson({ id: 'b-whisper', pack: B, name: 'Whisper groove, with sticks', bpm: 72, video: [V.bSoft],
    tip: 'Stay quiet all the way: low sticks, same timing.',
    parts: P, form: [['Quiet', 'CH CH CH CH CH CH CH CH', 0.42]] }),
  lesson({ id: 'b-ladder', pack: B, name: 'Dynamics ladder', bpm: 76, video: [V.bSoft, V.bFix],
    tip: 'One groove at three volumes. Only your stick height changes.',
    parts: P, form: [['Soft', 'CH CH', 0.45], ['Medium', 'CH CH', 0.72], ['Loud', 'CH CH', 1], ['Medium again', 'CH CH', 0.72], ['Soft again', 'CH CH', 0.45]] }),
  lesson({ id: 'b-big', pack: B, name: 'The big moment', bpm: 74, video: [V.bBig],
    tip: 'Build, hold the big chorus steady, then drop to a quiet verse.',
    parts: P, form: [['Build', 'BT BT BT B16', 0.4, 1], ['Big chorus', 'BIGc BIG BIG BIG BIGc BIG BIG BIG'], ['Down', 'VX VX VX VX', 0.55]] }),
  lesson({ id: 'b-swell', pack: B, name: 'Cymbal swell into beat one', bpm: 70, video: [V.bFix],
    tip: 'Swell the crash for one bar, then crash and kick on 1.',
    parts: { SW: { crash2: 'xxxx xxxx xxxx xxxx', stick: 'RLRL RLRL RLRL RLRL' }, VX: P.VX, CHc: P.CHc, CH: P.CH },
    form: [['Verse', 'VX VX VX', 0.6], ['Swell', 'SW', 0.25, 0.9], ['Chorus', 'CHc CH CH CH']] }),

  // ----- 6/8 and 3/4 -----
  lesson({ id: 's-68', pack: S, name: 'Basic 6/8', ts: '6/8', grid: 6, bpm: 54, video: [V.s68, V.s68b],
    tip: 'Count six. Kick on 1, snare on 4, click on both.',
    parts: { A: { hihat: 'Xxx Xxx', snare: '... X..', kick: 'x.. ...' } },
    form: [['6/8', 'A A A A A A A A', 0.9]] }),
  lesson({ id: 's-68k', pack: S, name: '6/8 with a kick pickup', ts: '6/8', grid: 6, bpm: 54, video: [V.s68],
    tip: 'Add a kick on 6 that leads into the next bar.',
    parts: { A: { hihat: 'Xxx Xxx', snare: '... X..', kick: 'x.. ..x' }, A2: { hihat: 'Xxx Xxx', snare: '... X..', kick: 'x.x ..x' } },
    form: [['6/8', 'A A A A2 A A A A2', 0.9]] }),
  lesson({ id: 's-68x', pack: S, name: '6/8 verse with cross-stick', ts: '6/8', grid: 6, bpm: 52, video: [V.s68],
    tip: 'The quiet version for verses.',
    parts: { A: { hihat: 'mmm mmm', xs: '... x..', kick: 'x.. ...' } },
    form: [['Verse', 'A A A A A A A A', 0.75]] }),
  lesson({ id: 's-6816', pack: S, name: '6/8 with 16th-note hi-hat', ts: '6/8', grid: 12, bpm: 50, video: [V.s68b],
    tip: 'Both hands on the hi-hat. Right hand plays snare on 4.',
    parts: { A: { hihat: 'Xmxmxm.mxmxm', snare: '......X.....', kick: 'x.........x.', stick: 'RLRLRLRLRLRL' } },
    form: [['6/8', 'A A A A A A A A', 0.9]] }),
  lesson({ id: 's-68ride', pack: S, name: '6/8 chorus on the ride', ts: '6/8', grid: 6, bpm: 56, video: [V.s68],
    tip: 'Crash on the first bar of each phrase, then ride.',
    parts: { Ac: { crash1: 'X.. ...', ride: '.xx Xxx', snare: '... X..', kick: 'x.. ..x' }, A: { ride: 'Xxx Xxx', snare: '... X..', kick: 'x.. ..x' } },
    form: [['Chorus', 'Ac A A A Ac A A A']] }),
  lesson({ id: 's-68fill', pack: S, name: 'Three 6/8 fills', ts: '6/8', grid: 12, bpm: 52, video: [V.s68f],
    tip: 'Three bars of groove, one of fill, then crash back in.',
    parts: { G1: { hihat: 'X.x.x...x.x.', snare: '......X.....', kick: 'x...........' },
             Gc: { crash1: 'X...........', hihat: '..x.x...x.x.', snare: '......X.....', kick: 'x...........' },
             F1: { hihat: 'x.x.x.......', kick: 'x...........', snare: '......x.x...', tom3: '..........x.' },
             F2: { hihat: 'x.x.x.......', kick: 'x...........', snare: '......xxx...', tom1: '.........x..', tom2: '..........x.', tom3: '...........x' },
             F3: { snare: 'xxxxxx......', tom1: '......xx....', tom2: '........xx..', tom3: '..........xx', kick: 'x.....x.....', stick: 'RLRLRLRLRLRL' } },
    form: [['Fill 1', 'G1 G1 G1 F1'], ['Fill 2', 'Gc G1 G1 F2'], ['Fill 3', 'Gc G1 G1 F3'], ['Land', 'Gc G1']] }),
  lesson({ id: 's-68build', pack: S, name: '6/8 build', ts: '6/8', grid: 6, bpm: 54, video: [V.s68, V.bFloor],
    tip: 'Floor tom and snare together on every 8th, quiet to full.',
    parts: { V1: { hihat: 'mmm mmm', xs: '... x..', kick: 'x.. ...' }, BU: { snare: 'xxx xxx', tom3: 'xxx xxx', kick: 'x.. x..' },
             Ac: { crash1: 'X.. ...', ride: '.xx Xxx', snare: '... X..', kick: 'x.. ..x' }, A: { ride: 'Xxx Xxx', snare: '... X..', kick: 'x.. ..x' } },
    form: [['Verse', 'V1 V1 V1 V1', 0.7], ['Build', 'BU BU BU BU', 0.35, 1], ['Chorus', 'Ac A A A']] }),
  lesson({ id: 's-34', pack: S, name: 'Basic 3/4', ts: '3/4', grid: 6, bpm: 96, video: [V.s34],
    tip: 'Kick on 1, snare on 3. Do not rush beat 2.',
    parts: { A: { hihat: 'x.x.x.', snare: '....X.', kick: 'x.....' }, A2: { hihat: 'x.x.x.', snare: '....X.', kick: 'x....x' } },
    form: [['3/4', 'A A A A2 A A A A2', 0.9]] }),
  lesson({ id: 's-34x', pack: S, name: '3/4 verse with cross-stick', ts: '3/4', grid: 6, bpm: 92, video: [V.s34],
    tip: 'The hymn-style waltz pocket.',
    parts: { A: { hihat: 'm.m.m.', xs: '..x.x.', kick: 'x.....' } },
    form: [['Verse', 'A A A A A A A A', 0.75]] }),
  lesson({ id: 's-34ch', pack: S, name: '3/4 chorus on the ride', ts: '3/4', grid: 6, bpm: 96, video: [V.s34],
    tip: 'Verse into chorus in three.',
    parts: { V1: { hihat: 'm.m.m.', xs: '..x.x.', kick: 'x.....' }, Ac: { crash1: 'X.....', ride: '..x.x.', snare: '....X.', kick: 'x....x' }, A: { ride: 'x.x.x.', snare: '....X.', kick: 'x....x' } },
    form: [['Verse', 'V1 V1 V1 V1', 0.7], ['Chorus', 'Ac A A A Ac A A A']] }),
  lesson({ id: 's-128', pack: S, name: 'Slow 12/8 ballad', ts: '12/8', grid: 12, bpm: 52, video: [V.s68b],
    tip: 'Four big beats, each split in three. Snare on 2 and 4.',
    parts: { A: { hihat: 'Xxx Xxx Xxx Xxx', snare: '... X.. ... X..', kick: 'x.. ..x x.. ...' } },
    form: [['12/8', 'A A A A A A A A', 0.9]] }),

  // ----- CCM kit exercises -----
  lesson({ id: 'c-ghost1', pack: C, name: 'Ghost notes, first step', bpm: 70, video: [V.ghost],
    tip: 'Small gems are ghost notes: barely lift the stick.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X..o .... X...', kick: 'x... .... x.x. ....' } },
    form: [['Ghosts', 'A A A A A A A A']] }),
  lesson({ id: 'c-ghost2', pack: C, name: 'Ghosts between the backbeats', bpm: 70, video: [V.ghost],
    tip: 'More ghosts, same loud 2 and 4. Keep the ghosts quiet.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.o.. X..o .o.. X..o', kick: 'x... .... x.x. ....' } },
    form: [['Ghosts', 'A A A A A A A A']] }),
  lesson({ id: 'c-open', pack: C, name: 'Open hi-hat on the and of 4', bpm: 78, video: [V.parts],
    tip: 'Hollow hi-hat gems are open. Close with your foot on the downbeat.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x...', hho: '.... .... .... ..x.', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' } },
    form: [['Groove', 'A A A A A A A A']] }),
  lesson({ id: 'c-fills', pack: C, name: 'Fills that land on 1', bpm: 76, video: [V.parts, V.new7],
    tip: 'Three fill lengths. Each ends with crash and kick exactly on 1.',
    parts: P, form: [['One beat', 'CH CH CH F1'], ['Two beats', 'CHc CH CH F2'], ['Full bar', 'CHc CH CH F4'], ['Land', 'CHc CH']] }),
  lesson({ id: 'c-trans', pack: C, name: 'Verse to chorus transition', bpm: 74, video: [V.new7, V.parts],
    tip: 'Change sound, volume and cymbal in one bar, at one tempo.',
    parts: { VX: P.VX, CH: P.CH, CHc: P.CHc,
             TR: { hihat: 'm.m. m.m. .... ....', xs: '.... x... .... ....', snare: '.... .... x.x. xxxx', kick: 'x... .... x... x...' } },
    form: [['Verse', 'VX VX VX TR', 0.7], ['Chorus', 'CHc CH CH CH'], ['Verse 2', 'VX VX VX TR', 0.7], ['Chorus 2', 'CHc CH CH CH']] }),
  lesson({ id: 'c-foot', pack: C, name: 'Ride with hi-hat foot', bpm: 80, video: [V.parts],
    tip: 'The short yellow bar is the hi-hat pedal, keeping time.',
    parts: { A: { ride: 'x.x. x.x. x.x. x.x.', hhp: '.... x... .... x...', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' } },
    form: [['Ride', 'A A A A A A A A']] }),
  lesson({ id: 'c-para', pack: C, name: 'Paradiddle groove', bpm: 68, video: [V.para],
    tip: 'Paradiddle between hi-hat and snare. Only 2 and 4 are loud.',
    parts: { A: { hihat: 'x.xx .x.. x.xx .x..', snare: '.o.. X.oo .o.. X.oo', kick: 'x... .... x... ....', stick: 'RLRR LRLL RLRR LRLL' } },
    form: [['Paradiddle', 'A A A A A A A A']] }),
  lesson({ id: 'c-around', pack: C, name: 'Singles around the kit', bpm: 72, video: [V.new7],
    tip: 'Groove, then single strokes from snare down to floor tom, then land.',
    parts: { CH: P.CH, CHc: P.CHc, F4: Object.assign({ stick: 'RLRL RLRL RLRL RLRL' }, P.F4) },
    form: [['Round 1', 'CH CH CH F4'], ['Round 2', 'CHc CH CH F4'], ['Land', 'CHc CH']] }),
  lesson({ id: 'c-linear', pack: C, name: 'Hands and kick fill', bpm: 70, video: [V.parts],
    tip: 'Snare, floor tom, kick, one after another. Nothing lands together.',
    parts: { CH: P.CH, CHc: P.CHc, LF: { snare: 'x..x ..x. .x.. x..x', tom3: '.x.. x..x ..x. .x..', kick: '..x. .x.. x..x ..x.' } },
    form: [['Round 1', 'CH CH CH LF'], ['Round 2', 'CHc CH CH LF'], ['Land', 'CHc CH']] }),
  lesson({ id: 'c-song', pack: C, name: 'Sunday run-through', bpm: 74, video: [V.new7, V.g90],
    tip: 'A typical worship song shape. Loop one section to practise it.',
    parts: P, form: [['Intro', 'VX VX', 0.6], ['Verse', 'VX VX VX VX', 0.68], ['Pre-chorus', 'B8 B8', 0.45, 1], ['Chorus', 'CHc CH CH F1'],
      ['Verse 2', 'CHc CH CH CH', 0.75], ['Chorus 2', 'CHc CH CH CH'], ['Bridge', 'TF TF TF TF', 0.5, 0.8], ['Bridge build', 'BT BT BT B16', 0.8, 1],
      ['Big chorus', 'BIGc BIG BIG BIG BIGc BIG BIG BIG'], ['Outro', 'VX VX', 0.5]] }),

  // ----- The 40 PAS rudiments -----
  rudiment(1, 'Single Stroke Roll', 'Rolls', 32, 'R L', 45),
  rudiment(2, 'Single Stroke Four', 'Rolls', 24, 'R L R L - -', 80),
  rudiment(3, 'Single Stroke Seven', 'Rolls', 24, 'R L R L R L R - - - - - L R L R L R L - - - - -', 60),
  rudiment(4, 'Multiple Bounce Roll', 'Rolls', 16, 'zR zL', 70),
  rudiment(5, 'Triple Stroke Roll', 'Rolls', 24, 'R R R L L L', 60),
  rudiment(6, 'Double Stroke Open Roll', 'Rolls', 32, 'R R L L', 60),
  rudiment(7, 'Five Stroke Roll', 'Rolls', 32, 'R R L L >R - - - L L R R >L - - -', 70),
  rudiment(8, 'Six Stroke Roll', 'Rolls', 32, '>R - L L R R >L -', 70),
  rudiment(9, 'Seven Stroke Roll', 'Rolls', 32, 'R R L L R R >L -', 70),
  rudiment(10, 'Nine Stroke Roll', 'Rolls', 32, 'R R L L R R L L >R - - - - - - - L L R R L L R R >L - - - - - - -', 70),
  rudiment(11, 'Ten Stroke Roll', 'Rolls', 32, 'R R L L R R L L >R - >L - - - - -', 70),
  rudiment(12, 'Eleven Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R >L - - - - -', 70),
  rudiment(13, 'Thirteen Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R L L >R - - - L L R R L L R R L L R R >L - - -', 70),
  rudiment(14, 'Fifteen Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R L L R R >L -', 70),
  rudiment(15, 'Seventeen Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R L L R R L L >R - - - - - - - L L R R L L R R L L R R L L R R >L - - - - - - -', 70, 3),
  rudiment(16, 'Single Paradiddle', 'Paradiddles', 16, '>R L R R >L R L L', 60, 4, [V.para]),
  rudiment(17, 'Double Paradiddle', 'Paradiddles', 16, '>R L R L R R >L R L R L L', 60, 3),
  rudiment(18, 'Triple Paradiddle', 'Paradiddles', 16, '>R L R L R L R R >L R L R L R L L', 60),
  rudiment(19, 'Single Paradiddle-diddle', 'Paradiddles', 16, '>R L R R L L', 80, 3, [V.pdd]),
  rudiment(20, 'Flam', 'Flams', 8, 'fR - fL -', 80),
  rudiment(21, 'Flam Accent', 'Flams', 8, 'f>R L R f>L R L', 100, 3),
  rudiment(22, 'Flam Tap', 'Flams', 16, 'f>R R f>L L', 66),
  rudiment(23, 'Flamacue', 'Flams', 16, 'fR >L R L fR - - - fL >R L R fL - - -', 70),
  rudiment(24, 'Flam Paradiddle', 'Flams', 16, 'f>R L R R f>L R L L', 70, 4, [V.flamp]),
  rudiment(25, 'Single Flammed Mill', 'Flams', 16, 'f>R R L R f>L L R L', 64),
  rudiment(26, 'Flam Paradiddle-diddle', 'Flams', 16, 'f>R L R R L L f>L R L L R R', 70, 3),
  rudiment(27, 'Pataflafla', 'Flams', 16, 'f>R L R f>L', 58),
  rudiment(28, 'Swiss Army Triplet', 'Flams', 24, 'f>R R L', 60),
  rudiment(29, 'Inverted Flam Tap', 'Flams', 16, 'f>R L f>L R', 58),
  rudiment(30, 'Flam Drag', 'Flams', 16, 'f>R - L L R - f>L - R R L -', 70, 3),
  rudiment(31, 'Drag', 'Drags', 8, 'dR - dL -', 80),
  rudiment(32, 'Single Drag Tap', 'Drags', 8, 'dR >L dL >R', 70),
  rudiment(33, 'Double Drag Tap', 'Drags', 8, 'dR dR >L dL dL >R', 90, 3),
  rudiment(34, 'Lesson 25', 'Drags', 16, 'dR L >R -', 70),
  rudiment(35, 'Single Dragadiddle', 'Drags', 16, '2>R L R R 2>L R L L', 70),
  rudiment(36, 'Drag Paradiddle #1', 'Drags', 16, '>R - dR L R R >L - dL R L L', 66, 3),
  rudiment(37, 'Drag Paradiddle #2', 'Drags', 16, '>R - dR - dR L R R >L - dL - dL R L L', 66),
  rudiment(38, 'Single Ratamacue', 'Drags', 24, 'dR L R >L - - dL R L >R - -', 60),
  rudiment(39, 'Double Ratamacue', 'Drags', 24, 'dR - - dR L R >L - - dL - - dL R L >R - -', 60, 3),
  rudiment(40, 'Triple Ratamacue', 'Drags', 24, 'dR - - dR - - dR L R >L - - dL - - dL - - dL R L >R - -', 60),
];

// ---------- Library of the player's own charts ----------
const CHARTS_KEY = 'drumhero.charts.v1';
let userCharts = store.get(CHARTS_KEY, []);
const saveCharts = () => store.set(CHARTS_KEY, userCharts);
// ---------- Worship pack: imported once from the player's own folder and kept in this browser. Never shipped with the app. ----------
const PACK_KEY = 'drumhero.pack.v1';
let packCharts = store.get(PACK_KEY, []);
const savePack = () => store.set(PACK_KEY, packCharts);
const allCharts = () => [...LESSONS, ...packCharts, ...userCharts];
// The pack's folders in playing order: hi-hat grooves, ride, toms, then builds and fills; any other folder after them by name.
const PACK_ORDER = [/closed/i, /open/i, /ride/i, /tom/i, /build/i, /fill/i];
const packRank = n => { const i = PACK_ORDER.findIndex(r => r.test(n)); return i < 0 ? PACK_ORDER.length : i; };
const packFolders = () => [...new Set(packCharts.map(c => c.pack))].sort((a, b) => packRank(a) - packRank(b) || a.localeCompare(b));
const chartById = id => allCharts().find(c => c.id === id);
const newId = () => 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

// ---------- Fills ----------
// A fill from the worship pack (a chart in a folder with "fill" in its name) is practised in a setting: three bars of
// a groove, the fill, then a crash on beat one of the bar after it. The groove is chosen in Settings, Play, Fill
// groove: any 4/4 chart of the pack that is not a fill, or any built-in 4/4 lesson. Everything plays at one tempo,
// because notes are placed by their beat, not by the time they had in their own chart.
const isFill = c => !!c && !!c.packed && /fill/i.test(c.pack);
const grooveList = () => [...packCharts.filter(c => c.ts === '4/4' && !isFill(c)), ...LESSONS.filter(c => c.ts === '4/4' && !/^Rudiments/.test(c.pack))];
function fillGroove() { const l = grooveList(); return l.find(c => c.id === prefs.fillGroove) || l.find(c => c.id === 'g-chorus') || l[0]; }
function fillChart(c) {
  const gr = fillGroove(), pl = c.pulses, eps = 1e-6, notes = [];
  for (let b = 0; b < 3; b++) {
    const gb = b % gr.bars;
    for (const n of gr.notes) if (n.p >= gb * pl - eps && n.p < (gb + 1) * pl - eps) notes.push(Object.assign({}, n, { p: n.p + (b - gb) * pl }));
  }
  for (const n of c.notes) notes.push(Object.assign({}, n, { p: n.p + 3 * pl }));
  notes.push({ p: (3 + c.bars) * pl, pad: 'crash1', v: 110 });
  const out = Object.assign({}, c, { notes, bars: c.bars + 4, sections: [{ name: c.title, bar: 0 }], fillOf: c.id, grooveId: gr.id });
  delete out.tempo;
  sortNotes(out);
  return out;
}

// ---------- Song builder ----------
// A song is put together from blocks: any chart of the worship pack, any built-in lesson that is not a rudiment, and
// six built-in one-bar fills. A song has one time signature (4/4, 6/8, 3/4 or 12/8) and takes the blocks written in it. A song has up to 12 named sections; each takes its bars from one block, from the block's first bar
// on, going round again if the section is longer than the block. "End with fill" puts the first bar of a fill in the
// place of the section's last bar. Notes are placed by their beat, so every block plays at the song's tempo.
const FILLS = [['fill-snare', 'Snare 16ths fill', P.F1], ['fill-toms', 'Snare to toms fill', P.F2], ['fill-round', 'Round the kit fill', P.F4]]
  .map(([id, name, part]) => lesson({ id, pack: 'Built-in fills', name, bpm: 76, parts: { A: part }, form: [['Fill', 'A']] }))
  .concat([
    ['fill-68', '6/8 snare to toms fill', '6/8', 54, { snare: 'xxxxxx ......', tom1: '...... xx....', tom2: '...... ..xx..', tom3: '...... ....xx', kick: 'x..... x.....' }],
    ['fill-34', '3/4 snare to toms fill', '3/4', 96, { hihat: 'x.x. .... ....', snare: '.... xxxx ....', tom1: '.... .... xx..', tom3: '.... .... ..xx', kick: 'x... .... x...' }],
    ['fill-128', '12/8 round the kit fill', '12/8', 52, { snare: 'xxx ... ... ...', tom1: '... xxx ... ...', tom2: '... ... xxx ...', tom3: '... ... ... xxx', kick: 'x.. x.. x.. x..' }],
  ].map(([id, name, ts, bpm, part]) => lesson({ id, pack: 'Built-in fills', name, ts, grid: 12, bpm, parts: { A: part }, form: [['Fill', 'A']] })));
const blockById = id => chartById(id) || FILLS.find(c => c.id === id);
const fillBlocks = (ts = '4/4') => [...FILLS, ...packCharts.filter(isFill)].filter(c => c.ts === ts);
// The blocks, in groups: the built-in lesson categories, the built-in fills, then the pack's folders.
function blockKinds(ts = '4/4') {
  const out = PACKS.filter(p => !/^Rudiments/.test(p.name)).map(p => ({ name: p.name, charts: LESSONS.filter(c => c.pack === p.name && c.ts === ts) }));
  out.push({ name: 'Built-in fills', charts: FILLS.filter(c => c.ts === ts) });
  for (const n of packFolders()) out.push({ name: n, charts: packCharts.filter(c => c.pack === n && c.ts === ts) });
  return out.filter(k => k.charts.length);
}
// The time signatures a song can be in: those that have at least one block.
const songMeters = () => ['4/4', '6/8', '3/4', '12/8'].filter(ts => blockKinds(ts).length);
const MAX_SECTIONS = 12;
const STARTERS = [
  { name: 'Verse and chorus', bpm: 74, sections: [['Intro', 'g-verse', 4], ['Verse', 'g-verse', 8], ['Chorus', 'g-chorus', 8, 'fill-snare'], ['Verse 2', 'g-verse', 8], ['Chorus 2', 'g-chorus', 8, 'fill-toms'], ['Outro', 'g-verse', 4]] },
  { name: 'Slow build', bpm: 72, sections: [['Verse', 'g-half', 8], ['Pre-chorus', 'b-snare8', 4], ['Chorus', 'g-wash', 8, 'fill-toms'], ['Bridge', 't-floor8', 8], ['Build', 'b-16', 4], ['Big chorus', 'g-wash', 8], ['Outro', 'g-verse', 4]] },
  { name: 'Driving song', bpm: 112, sections: [['Intro', 'g-floor4', 4], ['Verse', 'g-floor4', 8], ['Chorus', 'g-chorus', 8, 'fill-round'], ['Bridge', 't-tribal', 8, 'fill-snare'], ['Chorus 2', 'g-chorus', 8], ['Ending', 'g-floor4', 4]] },
].map(s => ({ name: s.name, bpm: s.bpm, sections: s.sections.map(([name, block, bars, fill]) => ({ name, block, bars, fill: fill || '' })) }));
// Turns a form { title, bpm, ts, sections: [{ name, block, bars, fill }] } into a chart. Blocks of another time
// signature than the song's are left out.
function buildSong(form, id) {
  const ts = TS[form.ts] ? form.ts : '4/4', pl = TS[ts], eps = 1e-6, notes = [], sections = [];
  let bar = 0, sub = ts === '4/4' ? 4 : 1;
  for (const s of form.sections) {
    const blk = blockById(s.block), f0 = s.fill && blockById(s.fill), fill = f0 && f0.ts === ts ? f0 : null;
    if (!blk || blk.ts !== ts) continue;
    if (ts !== '4/4') sub = Math.max(sub, blk.sub, fill ? fill.sub : 1);
    sections.push({ name: s.name, bar });
    for (let b = 0; b < s.bars; b++) {
      const src = fill && b === s.bars - 1 ? fill : blk, sb = src === fill ? 0 : b % src.bars;
      for (const n of src.notes) if (n.p >= sb * pl - eps && n.p < (sb + 1) * pl - eps) notes.push(Object.assign({}, n, { p: n.p + (bar + b - sb) * pl }));
    }
    bar += s.bars;
  }
  const c = { id: id || newId(), title: form.title, pack: 'My songs', user: true, ts, pulses: pl, sub, bpm: form.bpm, bars: bar, notes, sections,
    form: { bpm: form.bpm, ts, sections: form.sections.map(s => ({ name: s.name, block: s.block, bars: s.bars, fill: s.fill || '' })) } };
  return sortNotes(c);
}

// ---------- Timing ----------
// Returns a function that turns a position in clicks into milliseconds at the chart's own tempo.
function timeMap(chart) {
  const tm = (chart.tempo && chart.tempo.length ? chart.tempo : [{ p: 0, bpm: chart.bpm }]).slice().sort((a, b) => a.p - b.p);
  const seg = []; let t = 0;
  tm.forEach((s, i) => { if (i) t += (s.p - tm[i - 1].p) * 60000 / tm[i - 1].bpm; seg.push({ p: s.p, t, bpm: s.bpm }); });
  return p => { let s = seg[0]; for (const x of seg) { if (x.p <= p) s = x; else break; } return s.t + (p - s.p) * 60000 / s.bpm; };
}
const sectionAt = (chart, bar) => { let k = -1; chart.sections.forEach((s, i) => { if (s.bar <= bar) k = i; }); return k; };

// Turn a chart (or a bar range of it, repeated) into timed notes for one run.
function buildRun(chart, opt) {
  const ms = timeMap(chart), rate = opt.bpm / chart.bpm, pl = chart.pulses;
  const from = opt.from || 0, to = opt.to == null ? chart.bars : opt.to, reps = opt.repeats || 1;
  const p0 = from * pl, p1 = to * pl, t0 = ms(p0), span = ms(p1) - t0;
  const run = { chart, rate, from, to, reps, t0, span, notes: [], beats: [], marks: [], secNames: chart.sections.map(s => s.name) };
  const eps = 1e-6;
  for (let r = 0; r < reps; r++) {
    const off = r * span;
    for (const n of chart.notes) {
      if (n.p < p0 - eps || n.p >= p1 - eps) continue;
      run.notes.push({ t: (ms(n.p) - t0 + off) / rate - (n.lead || 0), pad: n.pad, v: n.v || 90, art: n.art, hand: n.hand, grace: n.grace,
        sec: sectionAt(chart, Math.floor((n.p + eps) / pl)), rep: r, judged: null });
    }
    for (let b = from; b < to; b++) {
      for (let j = 0; j < pl; j++) run.beats.push({ t: (ms(b * pl + j) - t0 + off) / rate, bar: j === 0 });
      chart.sections.forEach((s, i) => { if (s.bar === b || (b === from && sectionAt(chart, b) === i)) run.marks.push({ t: (ms(b * pl) - t0 + off) / rate, name: s.name, sec: i }); });
    }
  }
  run.notes.sort((a, b) => a.t - b.t);
  run.end = reps * span / rate;
  run.passT = Array.from({ length: reps }, (_, r) => r * span / rate);
  run.beatMs = (ms(p0 + 1) - t0) / rate;
  return run;
}

// ---------- Library: four headings, each holding categories. Every chart is in exactly one category. ----------
const HEADS = [{ id: 'lessons', name: 'Lessons' }, { id: 'pack', name: 'Worship pack' }, { id: 'mine', name: 'My songs' }, { id: 'rudiments', name: 'Rudiments' }];
function categories(headId) {
  if (headId === 'lessons' || headId === 'rudiments') {
    const rud = headId === 'rudiments';
    return PACKS.filter(p => /^Rudiments/.test(p.name) === rud)
      .map(p => ({ id: p.name, name: p.name.replace('Rudiments: ', ''), charts: LESSONS.filter(c => c.pack === p.name), info: p }));
  }
  if (headId === 'pack') {
    // One category per folder. A folder of more than 16 charts is split into numbered parts, so no category is ever over 16.
    const out = [];
    for (const n of packFolders()) {
      const all = packCharts.filter(c => c.pack === n), parts = Math.ceil(all.length / 16), size = Math.ceil(all.length / parts);
      for (let i = 0; i < parts; i++) out.push({ id: 'pack:' + n + (parts > 1 ? '#' + (i + 1) : ''), name: parts > 1 ? `${clipWords(n, 3)} ${i + 1}` : n, charts: all.slice(i * size, i * size + size) });
    }
    return out;
  }
  return [{ id: 'mine', name: 'My songs', charts: songEntries() }];
}
function placeOf(chart) {
  for (const h of HEADS) for (const cat of categories(h.id)) if (cat.charts.includes(chart)) return { head: h.id, cat: cat.id };
  if (chart && chart.user) return { head: 'mine', cat: 'mine' };
  return null;
}
// ---------- V2: one entry per song in My songs ----------
// "Way Maker (Easy)", "Way Maker (Medium)" and "Way Maker" are three versions of one song. My songs shows the song once;
// the Ready screen's Version row moves between its versions. A song with no "(Easy)"-style ending is its Full version.
const VER_RE = /\s*\((easy|medium|hard|full)\)\s*$/i, VER_ORDER = ['Easy', 'Medium', 'Hard', 'Full'];
const songBase = c => c.title.replace(VER_RE, '').trim();
const verName = c => { const m = c.title.match(VER_RE); return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : 'Full'; };
const sameSong = (a, b) => !!a && !!b && !!a.user && !!b.user && songBase(a).toLowerCase() === songBase(b).toLowerCase();
function versionsOf(c) {
  if (!c || !c.user) return c ? [c] : [];
  return userCharts.filter(x => sameSong(x, c)).sort((a, b) => VER_ORDER.indexOf(verName(a)) - VER_ORDER.indexOf(verName(b)));
}
// The version a song opens on: the one played most recently, or, never played, the easiest.
function pickVersion(vs) {
  if (vs.length < 2) return vs[0];
  let best = null, bestD = -1;
  for (const c of vs) for (let i = runLog.length - 1; i >= 0; i--) if (runLog[i].id === c.id) { if (runLog[i].d > bestD) { bestD = runLog[i].d; best = c; } break; }
  return best || vs.slice().sort((a, b) => VER_ORDER.indexOf(verName(a)) - VER_ORDER.indexOf(verName(b)))[0];
}
function songEntries() {
  const groups = new Map();
  for (const c of userCharts) { const b = songBase(c).toLowerCase(); if (!groups.has(b)) groups.set(b, []); groups.get(b).push(c); }
  return [...groups.values()].map(pickVersion);
}

// ---------- Difficulty, 1 to 5 ----------
// points = busiest bar's hand notes per second (kick and hi-hat foot not counted, grace notes not counted, at the chart's own tempo)
//          + 0.4 for every pad used beyond the first
//          + 1.5 if the chart has grace notes (flams or drags)
//          + 0.5 if it has both ghost notes (under 55) and accents (over 108)
// level:  under 3.2 is 1, under 4.2 is 2, under 5.4 is 3, under 6.8 is 4, otherwise 5.
const diffMemo = new WeakMap();
function difficultyPoints(c) {
  const ms = timeMap(c), main = c.notes.filter(n => !n.grace);
  let peak = 0;
  for (let b = 0; b < c.bars; b++) {
    const p0 = b * c.pulses, p1 = p0 + c.pulses, secs = (ms(p1) - ms(p0)) / 1000;
    const hands = main.filter(n => n.p >= p0 - 1e-6 && n.p < p1 - 1e-6 && n.pad !== 'kick' && n.pad !== 'hhpedal').length;
    if (secs > 0) peak = Math.max(peak, hands / secs);
  }
  const pads = new Set(main.map(n => n.pad)).size;
  const grace = c.notes.some(n => n.grace);
  const range = main.some(n => n.v < 55) && main.some(n => n.v > 108);
  return peak + 0.4 * Math.max(0, pads - 1) + (grace ? 1.5 : 0) + (range ? 0.5 : 0);
}
// V2: a whole song of one's own is scored on a wider scale, because a real song's busiest bar is far busier than a
// groove's: on the built-in scale every Medium and Full church song showed five dots. The built-in lessons and the
// pack keep their scale, so the career path is not reshuffled.
const SONG_STEPS = [3.5, 5.5, 8, 11];   // measured on Michael's charts: Easy 3.5-4.8, Medium 6.9-8.1, Full 9.5-13.4
function difficulty(c) {
  const sig = c.notes.length + '|' + c.bpm + '|' + c.bars;
  const m = diffMemo.get(c);
  if (m && m.sig === sig) return m.level;
  const pts = difficultyPoints(c), st = c.user ? SONG_STEPS : [3.2, 4.2, 5.4, 6.8];
  const level = pts < st[0] ? 1 : pts < st[1] ? 2 : pts < st[2] ? 3 : pts < st[3] ? 4 : 5;
  diffMemo.set(c, { sig, level });
  return level;
}
