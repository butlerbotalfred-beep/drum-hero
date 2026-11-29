// Robot drummer for the arcade build of Drum Hero (Stage 1 onward). rig/robot.js stays as the robot for the frozen v2.
// Everything the robot does to the app arrives as MIDI note-on messages on the simulated input "Robot TD-17",
// except where a function says it uses the app's insides.
//
//   const robot = require('./robot-arcade');
//   const { browser, page, errors } = await robot.open('dist/index.html', { viewport: { width: 1280, height: 720 } });
//   await robot.pad(page, 'tom2');            // one menu input
//   const r = await robot.perform(page, { chart: 'g-verse', offsetMs: 30 });
const base = require('./robot');

// The notes a Roland module sends, which are also the app's default pad mapping.
const NOTE = { kick: 36, snare: 38, tom1: 48, tom2: 45, tom3: 43, hihat: 42, crash1: 49, crash2: 57, ride: 51 };

const open = (file, opts) => base.open(file, opts);

// One pad hit, delivered now, then a pause long enough that the next hit on the same pad is not a double trigger.
async function pad(page, name, vel = 90, gapMs = 180) {
  await page.evaluate(([n, v]) => window.__robot.send(0x99, n, v), [NOTE[name], vel]);
  if (gapMs) await page.waitForTimeout(gapMs);
}
async function pads(page, names, vel = 90, gapMs = 180) { for (const n of names) await pad(page, n, vel, gapMs); }
// Many pad hits without waiting in real time: each message is stamped 200 ms after the one before, as a device would stamp them.
async function padsFast(page, names, vel = 90) {
  await page.evaluate(([names, NOTE, vel]) => {
    let t = Math.max(window.__robotT || 0, performance.now());
    for (const n of names) { t += 200; window.__robot.send(0x99, NOTE[n], vel, t); }
    window.__robotT = t;
  }, [names, NOTE, vel]);
}

// What is on screen, read from the page only (no app insides).
function look(page) {
  return page.evaluate(() => {
    const shown = [...document.querySelectorAll('.screen')].filter(s => !s.hidden && s.getClientRects().length);
    const el = shown[0];
    const foc = [...el.querySelectorAll('.focus')].filter(x => x.getClientRects().length);
    const r = foc[0] && foc[0].getBoundingClientRect();
    return {
      shown: shown.map(s => s.id), id: el.id, focusCount: foc.length,
      focusText: foc[0] ? foc[0].innerText.replace(/\s+/g, ' ').trim() : null,
      focusInView: !!r && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5 && r.width > 0 && r.height > 0,
      focusBox: r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null,
      legend: [...el.querySelectorAll('.legend span')].map(x => ({ text: x.innerText.replace(/\s+/g, ' ').trim(), color: getComputedStyle(x.querySelector('i')).backgroundColor })),
      words: el.innerText.split(/\s+/).filter(Boolean).length,
      page: { scrollHeight: document.documentElement.scrollHeight, scrollWidth: document.documentElement.scrollWidth, bodyHeight: document.body.scrollHeight,
        bodyWidth: document.body.scrollWidth, x: scrollX, y: scrollY, w: innerWidth, h: innerHeight },
    };
  });
}

function seeded() {
  return function (seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
}

/**
 * Play one chart and return what the app scored. Same options as rig/robot.js:
 * chart, range ('all' or a section index), repeat, tempo, offsetMs, jitterMs, velocity, velScale, dropArt, skipEvery, dyn, seed.
 * Uses the app's insides to set the run up (openReady, rd, prefs) and to read the notes to play (game) and the result
 * (lastResult, runLog). The run is started by a snare hit on the Ready screen and every note is a MIDI message.
 */
async function perform(page, o) {
  o = Object.assign({ range: 'all', repeat: 1, offsetMs: 0, jitterMs: 0, velocity: 'chart', velScale: 1, dropArt: false, skipEvery: 0, seed: 1 }, o);
  const before = await page.evaluate(o => {
    if (game) stopGame(false);
    padLockUntil = 0;
    openReady(o.chart, { back: 'home' });
    prefs.backing = 'off'; if (o.dyn != null) prefs.dyn = +o.dyn; savePrefs();
    rd.mode = 'practice'; rd.section = o.range === 'all' ? 'all' : +o.range; rd.loop = +o.repeat;
    rd.bpm = Math.round(o.tempo || chartById(o.chart).bpm);
    screenApi.ready.render();
    return runLog.length;
  }, o);
  await pad(page, 'snare', 90, 0);
  await page.waitForFunction(() => !!game, null, { timeout: 3000 });
  const plan = await page.evaluate(([o, mk]) => {
    const rnd = (new Function('return ' + mk)())()(o.seed);
    const g = game, R = window.__robot;
    const noteFor = n => {
      if (!o.dropArt) {
        if (n.art === 'xstick') return mapping.xstick[0];
        if (n.art === 'open') return mapping.hhopen[0];
        if (n.art === 'bell') return mapping.bell[0];
      }
      return mapping[n.pad][0];
    };
    let played = 0, skipped = 0;
    g.notes.forEach((n, i) => {
      if (o.skipEvery && (i + 1) % o.skipEvery === 0) { skipped++; return; }
      const vel = Math.max(1, Math.min(127, Math.round((o.velocity === 'chart' ? n.v : o.velocity) * o.velScale)));
      const when = g.start + n.t + g.lat + o.offsetMs + (o.jitterMs ? (rnd() * 2 - 1) * o.jitterMs : 0);
      R.hitAt(noteFor(n), vel, when); played++;
    });
    return { waitMs: g.start - performance.now() + g.end, notes: g.notes.length, played, skipped, bpm: g.bpm };
  }, [o, seeded.toString()]);
  await page.waitForFunction(n => runLog.length > n && !document.getElementById('results').hidden, before, { timeout: plan.waitMs + 15000, polling: 100 });
  const res = await page.evaluate(() => {
    const L = lastResult;
    return { perfect: L.perfect, good: L.good, ok: L.ok, miss: L.miss, stars: ($('resStars').textContent.match(/★/g) || []).length,
      text: [$('results').innerText.replace(/\n+/g, ' | '), ...lastResult.notes].join(' | '), log: runLog[runLog.length - 1] };
  });
  return Object.assign(res, plan);
}

module.exports = { open, pad, pads, padsFast, look, perform, NOTE };
