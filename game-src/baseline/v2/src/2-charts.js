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
    tip: 'Sticking is shown on each note. The kit cannot tell which hand you used, so the score covers rhythm and accents. Check the written rudiment on the PAS sheet.' };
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
  bFloor: ['Building with the Floor Tom and Snare', 'Worship Catalyst', YT('lHgPVEyNZwc')],
  bFix: ['Fix Your Worship Drumming Builds FOREVER', 'Adam Z Drumming', YT('x7ElX4_Rcx8')],
  bBig: ['The BEST Groove for the HUGE Worship Moments', 'DeBoltDrumming', YT('AOmZCwKKIzI')],
  bSoft: ['How to play softly in church - but still use STICKS!', 'Stephen Clark', YT('Tu7QTM5r2oI')],
  s68: ['3 Steps to playing in 6/8 in CHURCH', 'Stephen Clark', YT('b-cBqXDcj9Q')],
  s34: ['3 steps to playing in 3/4 time without wrecking the band', 'Stephen Clark', YT('aDh8xdFz5Oc')],
  s68b: ['How To Play 6/8 Drum Beats', 'Jon Dittert Drums', YT('eWy1gkCP7iI')],
  s68f: ['5 Worship Drum Fills for Beginners in 6/8', 'Adam Z Drumming', YT('rEyuxafK7uk')],
  ghost: ['Perfect Ghost Notes Techniques and Exercises', 'Noah Alexxander', YT('0-08d_jnei4')],
  parts: ['5 Must Learn Worship Drum Parts for Beginners', 'Timothy Cincala', YT('Duu3YOTaeW4')],
  new7: ['7 things I wish I knew as a new church drummer', 'Stephen Clark', YT('NEXM-BkLfCU')],
  pas: ['International Drum Rudiments', 'Percussive Arts Society', 'https://www.pas.org/resources/rudiments'],
  para: ['Rudiment Lessons: Single Paradiddle', 'Vic Firth', YT('vOLzV8dWCgw')],
  pdd: ['Rudiment Lessons: Paradiddle-diddle', 'Vic Firth', YT('gXlB9bBUMK4')],
  flamp: ['Flam Paradiddle - Drum Rudiment Lesson', 'Drumeo', YT('4_xWnXHYiR4')],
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
  lesson({ id: 'g-verse', pack: G, name: 'Verse pocket with cross-stick', bpm: 72, video: [V.g90, V.g5],
    tip: 'Keep everything under the vocal. Cross-stick on 2 and 4, soft hi-hat.',
    parts: P, form: [['Verse', 'VX VX VX VX VX VX VX VX', 0.75]] }),
  lesson({ id: 'g-chorus', pack: G, name: 'Chorus groove, straight 8ths', bpm: 76, video: [V.g90, V.g4],
    tip: 'Crash on the first beat of each four-bar phrase. Snare backbeat is the loudest thing you play.',
    parts: P, form: [['Chorus', 'CHc CH CH CH CHc CH CH CH']] }),
  lesson({ id: 'g-floor4', pack: G, name: 'Four on the floor', bpm: 118, video: [V.g5],
    tip: 'Kick on every beat. The chorus moves the right hand to open hi-hat on the off-beats.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... x... x... x...' },
             Bc: { crash1: 'X... .... .... ....', hho: '..x. ..x. ..x. ..x.', snare: '.... X... .... X...', kick: 'x... x... x... x...' },
             B: { hho: '..x. ..x. ..x. ..x.', snare: '.... X... .... X...', kick: 'x... x... x... x...' } },
    form: [['Verse', 'A A A A', 0.75], ['Chorus', 'Bc B B B']] }),
  lesson({ id: 'g-half', pack: G, name: 'Half-time feel', bpm: 70, video: [V.g4],
    tip: 'One backbeat per bar, on beat 3. Leave the space alone.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... .... X... ....', kick: 'x... ..x. .... ..x.' } },
    form: [['Half-time', 'A A A A A A A A', 0.9]] }),
  lesson({ id: 'g-16', pack: G, name: 'Ballad with 16th-note hi-hat', bpm: 64, video: [V.g5],
    tip: 'Two hands on the hi-hat, right hand drops to the snare on 2 and 4. Lean on the 8th notes.',
    parts: { A: { hihat: 'xmxm .mxm xmxm .mxm', snare: '.... X... .... X...', kick: 'x... ...x x.x. ....', stick: 'RLRL RLRL RLRL RLRL' } },
    form: [['Ballad', 'A A A A A A A A', 0.85]] }),
  lesson({ id: 'g-wash', pack: G, name: 'Washy chorus on the crash', bpm: 74, video: [V.g4, V.bBig],
    tip: 'Quarter notes on the crash, played like a ride. Big but even.',
    parts: P, form: [['Chorus', 'BIGc BIG BIG BIG BIGc BIG BIG BIG']] }),
  lesson({ id: 'g-kicks', pack: G, name: 'Same hands, four kick patterns', bpm: 76, video: [V.g90],
    tip: 'The hands never change. Each section moves the kick, the way you would follow a bass player.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... .... x... ....' },
             B: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' },
             C2: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x..x .... x.x. ....' },
             D: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X... .... X...', kick: 'x.x. ..x. ..x. ..x.' } },
    form: [['Kick 1', 'A A'], ['Kick 2', 'B B'], ['Kick 3', 'C2 C2'], ['Kick 4', 'D D']] }),
  lesson({ id: 'g-form', pack: G, name: 'Verse into chorus', bpm: 74, video: [V.g90, V.bFix],
    tip: 'Quiet verse, a two-bar build, then the chorus. Hit the crash and the kick together on the downbeat.',
    parts: P, form: [['Verse', 'VX VX VX VX', 0.7], ['Build', 'B8 B8', 0.4, 1], ['Chorus', 'CHc CH CH CH'], ['Down', 'VX VX', 0.6]] }),

  // ----- Tom grooves -----
  lesson({ id: 't-floor8', pack: T, name: 'Floor tom 8ths', bpm: 76, video: [V.t3, V.t5],
    tip: 'Right hand on the floor tom instead of the hi-hat. Snare still on 2 and 4.',
    parts: P, form: [['Toms', 'TF TF TF TF TF TF TF TF', 0.9]] }),
  lesson({ id: 't-floor16', pack: T, name: 'Floor tom 16th pulse', bpm: 66, video: [V.t3],
    tip: 'Alternate hands on the floor tom, kick on every beat. Accent the beat, keep the rest low.',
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
  lesson({ id: 't-build', pack: T, name: 'Tom bridge that builds into a chorus', bpm: 72, video: [V.t3, V.bFloor],
    tip: 'Eight bars of toms that grow from half volume to full, then land on the chorus.',
    parts: P, form: [['Bridge', 'TF TF TF TF TF TF BT BT', 0.5, 1], ['Chorus', 'BIGc BIG BIG BIG']] }),

  // ----- Builds and dynamics -----
  lesson({ id: 'b-snare8', pack: B, name: 'Snare 8th-note build', bpm: 76, video: [V.bFix],
    tip: 'Start softer than feels natural. The loudness bar on the right shows where you should be.',
    parts: P, form: [['Groove', 'CH CH', 0.8], ['Build', 'B8 B8 B8 B8', 0.35, 1], ['Chorus', 'CHc CH CH CH']] }),
  lesson({ id: 'b-floor', pack: B, name: 'Floor tom and snare build', bpm: 72, video: [V.bFloor],
    tip: 'Both hands together, eight bars. Save the last 20 percent for the final bar.',
    parts: P, form: [['Build', 'BT BT BT BT BT BT BT BT', 0.3, 1], ['Chorus', 'BIGc BIG BIG BIG']] }),
  lesson({ id: 'b-16', pack: B, name: 'Two-bar 16th-note build', bpm: 72, video: [V.bFix],
    tip: 'Alternating strokes on the snare, quiet to loud in two bars.',
    parts: P, form: [['Groove', 'CH CH', 0.8], ['Build', 'B16 B16', 0.35, 1], ['Chorus', 'CHc CH CH CH']] }),
  lesson({ id: 'b-subdiv', pack: B, name: 'Subdivision build', bpm: 72, video: [V.bFix, V.bFloor],
    tip: 'The build gets denser as well as louder: quarters, then 8ths, then 16ths.',
    parts: { Q: { snare: 'x... x... x... x...', tom3: 'x... x... x... x...', kick: 'x... x... x... x...' }, E: P.BT, S16: P.B16, CHc: P.CHc, CH: P.CH },
    form: [['Build', 'Q E S16 S16', 0.4, 1], ['Chorus', 'CHc CH CH CH']] }),
  lesson({ id: 'b-whisper', pack: B, name: 'Whisper groove, with sticks', bpm: 72, video: [V.bSoft],
    tip: 'The whole chart is quiet. Low stick height, same timing. Loud hits are marked down.',
    parts: P, form: [['Quiet', 'CH CH CH CH CH CH CH CH', 0.42]] }),
  lesson({ id: 'b-ladder', pack: B, name: 'Dynamics ladder', bpm: 76, video: [V.bSoft, V.bFix],
    tip: 'One groove at three volumes. Only the height of your sticks changes.',
    parts: P, form: [['Soft', 'CH CH', 0.45], ['Medium', 'CH CH', 0.72], ['Loud', 'CH CH', 1], ['Medium again', 'CH CH', 0.72], ['Soft again', 'CH CH', 0.45]] }),
  lesson({ id: 'b-big', pack: B, name: 'The big moment', bpm: 74, video: [V.bBig],
    tip: 'Build, hold the big chorus without rushing, then drop straight to a quiet verse.',
    parts: P, form: [['Build', 'BT BT BT B16', 0.4, 1], ['Big chorus', 'BIGc BIG BIG BIG BIGc BIG BIG BIG'], ['Down', 'VX VX VX VX', 0.55]] }),
  lesson({ id: 'b-swell', pack: B, name: 'Cymbal swell into the downbeat', bpm: 70, video: [V.bFix],
    tip: 'A soft roll on the crash that grows for one bar, then a clean crash and kick on 1.',
    parts: { SW: { crash2: 'xxxx xxxx xxxx xxxx', stick: 'RLRL RLRL RLRL RLRL' }, VX: P.VX, CHc: P.CHc, CH: P.CH },
    form: [['Verse', 'VX VX VX', 0.6], ['Swell', 'SW', 0.25, 0.9], ['Chorus', 'CHc CH CH CH']] }),

  // ----- 6/8 and 3/4 -----
  lesson({ id: 's-68', pack: S, name: 'Basic 6/8', ts: '6/8', grid: 6, bpm: 54, video: [V.s68, V.s68b],
    tip: 'Count 1 2 3 4 5 6. Kick on 1, snare on 4. The click plays on 1 and 4.',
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
    tip: 'Two hands on the hi-hat. The right hand moves to the snare on 4.',
    parts: { A: { hihat: 'Xmxmxm.mxmxm', snare: '......X.....', kick: 'x.........x.', stick: 'RLRLRLRLRLRL' } },
    form: [['6/8', 'A A A A A A A A', 0.9]] }),
  lesson({ id: 's-68ride', pack: S, name: '6/8 chorus on the ride', ts: '6/8', grid: 6, bpm: 56, video: [V.s68],
    tip: 'Crash on the first bar of each phrase, then ride.',
    parts: { Ac: { crash1: 'X.. ...', ride: '.xx Xxx', snare: '... X..', kick: 'x.. ..x' }, A: { ride: 'Xxx Xxx', snare: '... X..', kick: 'x.. ..x' } },
    form: [['Chorus', 'Ac A A A Ac A A A']] }),
  lesson({ id: 's-68fill', pack: S, name: 'Three 6/8 fills', ts: '6/8', grid: 12, bpm: 52, video: [V.s68f],
    tip: 'Three bars of groove, one bar of fill, and a crash on the way back in.',
    parts: { G1: { hihat: 'X.x.x...x.x.', snare: '......X.....', kick: 'x...........' },
             Gc: { crash1: 'X...........', hihat: '..x.x...x.x.', snare: '......X.....', kick: 'x...........' },
             F1: { hihat: 'x.x.x.......', kick: 'x...........', snare: '......x.x...', tom3: '..........x.' },
             F2: { hihat: 'x.x.x.......', kick: 'x...........', snare: '......xxx...', tom1: '.........x..', tom2: '..........x.', tom3: '...........x' },
             F3: { snare: 'xxxxxx......', tom1: '......xx....', tom2: '........xx..', tom3: '..........xx', kick: 'x.....x.....', stick: 'RLRLRLRLRLRL' } },
    form: [['Fill 1', 'G1 G1 G1 F1'], ['Fill 2', 'Gc G1 G1 F2'], ['Fill 3', 'Gc G1 G1 F3'], ['Land', 'Gc G1']] }),
  lesson({ id: 's-68build', pack: S, name: '6/8 build', ts: '6/8', grid: 6, bpm: 54, video: [V.s68, V.bFloor],
    tip: 'Floor tom and snare together on every 8th note, four bars from quiet to full.',
    parts: { V1: { hihat: 'mmm mmm', xs: '... x..', kick: 'x.. ...' }, BU: { snare: 'xxx xxx', tom3: 'xxx xxx', kick: 'x.. x..' },
             Ac: { crash1: 'X.. ...', ride: '.xx Xxx', snare: '... X..', kick: 'x.. ..x' }, A: { ride: 'Xxx Xxx', snare: '... X..', kick: 'x.. ..x' } },
    form: [['Verse', 'V1 V1 V1 V1', 0.7], ['Build', 'BU BU BU BU', 0.35, 1], ['Chorus', 'Ac A A A']] }),
  lesson({ id: 's-34', pack: S, name: 'Basic 3/4', ts: '3/4', grid: 6, bpm: 96, video: [V.s34],
    tip: 'Kick on 1, snare on 3. Do not rush beat 2.',
    parts: { A: { hihat: 'x.x.x.', snare: '....X.', kick: 'x.....' }, A2: { hihat: 'x.x.x.', snare: '....X.', kick: 'x....x' } },
    form: [['3/4', 'A A A A2 A A A A2', 0.9]] }),
  lesson({ id: 's-34x', pack: S, name: '3/4 verse, cross-stick on 2 and 3', ts: '3/4', grid: 6, bpm: 92, video: [V.s34],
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
    tip: 'Small gems are ghost notes: barely lift the stick. The backbeat stays loud.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.... X..o .... X...', kick: 'x... .... x.x. ....' } },
    form: [['Ghosts', 'A A A A A A A A']] }),
  lesson({ id: 'c-ghost2', pack: C, name: 'Ghost notes between the backbeats', bpm: 70, video: [V.ghost],
    tip: 'More ghosts, same loud 2 and 4. Dynamics scoring will tell you if the ghosts creep up.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x.x.', snare: '.o.. X..o .o.. X..o', kick: 'x... .... x.x. ....' } },
    form: [['Ghosts', 'A A A A A A A A']] }),
  lesson({ id: 'c-open', pack: C, name: 'Open hi-hat on the "and" of 4', bpm: 78, video: [V.parts],
    tip: 'Hollow hi-hat gems are open. Close it with your foot on the next downbeat.',
    parts: { A: { hihat: 'x.x. x.x. x.x. x...', hho: '.... .... .... ..x.', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' } },
    form: [['Groove', 'A A A A A A A A']] }),
  lesson({ id: 'c-fills', pack: C, name: 'Fills that land on 1', bpm: 76, video: [V.parts, V.new7],
    tip: 'A one-beat fill, a two-beat fill and a full bar. Each one ends with a crash and kick exactly on 1.',
    parts: P, form: [['One beat', 'CH CH CH F1'], ['Two beats', 'CHc CH CH F2'], ['Full bar', 'CHc CH CH F4'], ['Land', 'CHc CH']] }),
  lesson({ id: 'c-trans', pack: C, name: 'Verse to chorus transition', bpm: 74, video: [V.new7, V.parts],
    tip: 'Change sound, volume and cymbal in one bar without changing tempo.',
    parts: { VX: P.VX, CH: P.CH, CHc: P.CHc,
             TR: { hihat: 'm.m. m.m. .... ....', xs: '.... x... .... ....', snare: '.... .... x.x. xxxx', kick: 'x... .... x... x...' } },
    form: [['Verse', 'VX VX VX TR', 0.7], ['Chorus', 'CHc CH CH CH'], ['Verse 2', 'VX VX VX TR', 0.7], ['Chorus 2', 'CHc CH CH CH']] }),
  lesson({ id: 'c-foot', pack: C, name: 'Ride with hi-hat foot on 2 and 4', bpm: 80, video: [V.parts],
    tip: 'The short yellow bar is the hi-hat pedal. It keeps time when your hand is on the ride.',
    parts: { A: { ride: 'x.x. x.x. x.x. x.x.', hhp: '.... x... .... x...', snare: '.... X... .... X...', kick: 'x... ..x. x... ....' } },
    form: [['Ride', 'A A A A A A A A']] }),
  lesson({ id: 'c-para', pack: C, name: 'Paradiddle groove', bpm: 68, video: [V.para],
    tip: 'A single paradiddle split between hi-hat (right) and snare (left). Only beats 2 and 4 are loud.',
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
    tip: 'An original chart in a typical worship song shape. Use the Practice menu to loop one section.',
    parts: P, form: [['Intro', 'VX VX', 0.6], ['Verse', 'VX VX VX VX', 0.68], ['Pre-chorus', 'B8 B8', 0.45, 1], ['Chorus', 'CHc CH CH F1'],
      ['Verse 2', 'CHc CH CH CH', 0.75], ['Chorus 2', 'CHc CH CH CH'], ['Bridge', 'TF TF TF TF', 0.5, 0.8], ['Bridge build', 'BT BT BT B16', 0.8, 1],
      ['Big chorus', 'BIGc BIG BIG BIG BIGc BIG BIG BIG'], ['Outro', 'VX VX', 0.5]] }),

  // ----- The 40 PAS rudiments -----
  rudiment(1, 'Single Stroke Roll', 'Rolls', 16, 'R L', 90),
  rudiment(2, 'Single Stroke Four', 'Rolls', 12, 'R L R >L - - L R L >R - -', 80),
  rudiment(3, 'Single Stroke Seven', 'Rolls', 24, 'R L R L R L >R - - - - - L R L R L R >L - - - - -', 60),
  rudiment(4, 'Multiple Bounce Roll', 'Rolls', 16, 'zR zL', 70),
  rudiment(5, 'Triple Stroke Roll', 'Rolls', 12, 'R R R L L L', 80),
  rudiment(6, 'Double Stroke Open Roll', 'Rolls', 16, 'R R L L', 90),
  rudiment(7, 'Five Stroke Roll', 'Rolls', 32, 'R R L L >R - - - L L R R >L - - -', 70),
  rudiment(8, 'Six Stroke Roll', 'Rolls', 32, '>R - L L R R >L -', 70),
  rudiment(9, 'Seven Stroke Roll', 'Rolls', 32, 'R R L L R R >L - L L R R L L >R -', 70),
  rudiment(10, 'Nine Stroke Roll', 'Rolls', 32, 'R R L L R R L L >R - - - - - - - L L R R L L R R >L - - - - - - -', 70),
  rudiment(11, 'Ten Stroke Roll', 'Rolls', 32, 'R R L L R R L L >R - >L - - - - -', 70),
  rudiment(12, 'Eleven Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R >L - - - - - L L R R L L R R L L >R - - - - -', 70),
  rudiment(13, 'Thirteen Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R L L >R - - - L L R R L L R R L L R R >L - - -', 70),
  rudiment(14, 'Fifteen Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R L L R R >L - L L R R L L R R L L R R L L >R -', 70),
  rudiment(15, 'Seventeen Stroke Roll', 'Rolls', 32, 'R R L L R R L L R R L L R R L L >R - - - - - - - - - - - - - - - L L R R L L R R L L R R L L R R >L - - - - - - - - - - - - - - -', 70),
  rudiment(16, 'Single Paradiddle', 'Paradiddles', 16, '>R L R R >L R L L', 80, 4, [V.para]),
  rudiment(17, 'Double Paradiddle', 'Paradiddles', 12, '>R L R L R R >L R L R L L', 80),
  rudiment(18, 'Triple Paradiddle', 'Paradiddles', 16, '>R L R L R L R R >L R L R L R L L', 90),
  rudiment(19, 'Single Paradiddle-diddle', 'Paradiddles', 12, '>R L R R L L', 80, 4, [V.pdd]),
  rudiment(20, 'Flam', 'Flams', 8, 'f>R - f>L -', 80),
  rudiment(21, 'Flam Accent', 'Flams', 12, 'f>R L R f>L R L', 70),
  rudiment(22, 'Flam Tap', 'Flams', 16, 'f>R R f>L L', 66),
  rudiment(23, 'Flamacue', 'Flams', 16, 'fR >L R L fR - - - fL >R L R fL - - -', 70),
  rudiment(24, 'Flam Paradiddle', 'Flams', 16, 'f>R L R R f>L R L L', 70, 4, [V.flamp]),
  rudiment(25, 'Single Flammed Mill', 'Flams', 16, 'f>R R L R f>L L R L', 64),
  rudiment(26, 'Flam Paradiddle-diddle', 'Flams', 12, 'f>R L R R L L f>L R L L R R', 70),
  rudiment(27, 'Pataflafla', 'Flams', 16, 'f>R L R f>L', 58),
  rudiment(28, 'Swiss Army Triplet', 'Flams', 12, 'f>R R L', 70),
  rudiment(29, 'Inverted Flam Tap', 'Flams', 16, 'f>R L f>L R', 58),
  rudiment(30, 'Flam Drag', 'Flams', 24, 'f>R - L L R - f>L - R R L -', 60),
  rudiment(31, 'Drag', 'Drags', 8, 'dR - dL -', 80),
  rudiment(32, 'Single Drag Tap', 'Drags', 8, 'dR >L dL >R', 70),
  rudiment(33, 'Double Drag Tap', 'Drags', 12, 'dR dR >L dL dL >R', 60),
  rudiment(34, 'Lesson 25', 'Drags', 16, 'dR L >R -', 70),
  rudiment(35, 'Single Dragadiddle', 'Drags', 16, '2>R L R R 2>L R L L', 70),
  rudiment(36, 'Drag Paradiddle #1', 'Drags', 12, '>R - dR L R R >L - dL R L L', 66),
  rudiment(37, 'Drag Paradiddle #2', 'Drags', 16, '>R - dR - dR L R R >L - dL - dL R L L', 66),
  rudiment(38, 'Single Ratamacue', 'Drags', 12, 'dR L R >L - - dL R L >R - -', 70),
  rudiment(39, 'Double Ratamacue', 'Drags', 12, 'dR - dR L R >L dL - dL R L >R', 60),
  rudiment(40, 'Triple Ratamacue', 'Drags', 16, 'dR - dR - dR L R >L dL - dL - dL R L >R', 60),
];

// ---------- Library of the player's own charts ----------
const CHARTS_KEY = 'drumhero.charts.v1';
let userCharts = store.get(CHARTS_KEY, []);
const saveCharts = () => store.set(CHARTS_KEY, userCharts);
const allCharts = () => [...LESSONS, ...userCharts];
const chartById = id => allCharts().find(c => c.id === id);
const newId = () => 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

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
        sec: sectionAt(chart, Math.floor((n.p + eps) / pl)), judged: null });
    }
    for (let b = from; b < to; b++) {
      for (let j = 0; j < pl; j++) run.beats.push({ t: (ms(b * pl + j) - t0 + off) / rate, bar: j === 0 });
      chart.sections.forEach((s, i) => { if (s.bar === b || (b === from && sectionAt(chart, b) === i)) run.marks.push({ t: (ms(b * pl) - t0 + off) / rate, name: s.name, sec: i }); });
    }
  }
  run.notes.sort((a, b) => a.t - b.t);
  run.end = reps * span / rate;
  run.beatMs = (ms(p0 + 1) - t0) / rate;
  return run;
}
