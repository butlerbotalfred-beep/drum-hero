// Robot drummer for Drum Hero.
// Plays any chart through a simulated Web MIDI input, at a chosen timing error and volume.
// The page sees an ordinary MIDI device ("Robot TD-17") and receives ordinary note-on messages on channel 10.
//
//   const robot = require('./robot');
//   const { browser, page } = await robot.open('/path/to/index.html');
//   const result = await robot.perform(page, { chart: 'g-verse', offsetMs: 30 });
//
// Hits reach the app only as MIDI messages on the simulated input. To set a run up and read the result the robot
// also uses the app's insides: playChart(id), the Play controls (set by script), game.notes, game.start, game.lat,
// mapping, runLog and the results markup. See rig/README.md for the full list a later version has to keep.
const { chromium } = require('playwright');
const path = require('path');

// Runs inside the page before the app's own script.
function fakeMidi() {
  const input = { id: 'robot-in', name: 'Robot TD-17', manufacturer: 'Robot', state: 'connected', connection: 'open', type: 'input', onmidimessage: null };
  const sent = [];
  const output = { id: 'robot-out', name: 'Robot out', manufacturer: 'Robot', state: 'connected', connection: 'open', type: 'output',
    send(data, t) { sent.push({ data: Array.from(data), t: t == null ? performance.now() : t }); } };
  const access = { inputs: new Map([[input.id, input]]), outputs: new Map([[output.id, output]]), onstatechange: null, sysexEnabled: false };
  Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => access, configurable: true });
  window.__robot = {
    input, output, sent, access, timers: [],
    // Deliver one MIDI message. `when` is the performance.now() time stamped on the event, as a real device would.
    send(status, d1, d2, when) {
      if (input.onmidimessage) input.onmidimessage({ data: new Uint8Array([status, d1, d2]), timeStamp: when == null ? performance.now() : when, target: input });
    },
    hitAt(note, vel, when) { this.timers.push(setTimeout(() => this.send(0x99, note, vel, when), Math.max(0, when - performance.now()))); },
    cancel() { this.timers.forEach(clearTimeout); this.timers = []; },
  };
}

async function open(file, opts = {}) {
  // opts.profile: a folder that holds the browser's own stored data, so a second open with the same folder is a
  // browser that was closed and started again.
  const args = ['--autoplay-policy=no-user-gesture-required'], viewport = opts.viewport || { width: 1440, height: 800 };
  let browser, context;
  if (opts.profile) { context = await chromium.launchPersistentContext(opts.profile, { args, viewport }); browser = { close: () => context.close() }; }
  else { browser = await chromium.launch({ args }); context = await browser.newContext({ viewport }); }
  const page = context.pages()[0] || await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  page.on('dialog', d => d.accept());
  await page.addInitScript(fakeMidi);
  // V2 starts once its saved songs are read from IndexedDB (window.dhReady). A reload first lets every song save
  // reach the disk (window.dhFlush), as closing the tab after a moment would.
  const ready = () => page.evaluate(() => window.dhReady || null).catch(() => {});
  const reload = page.reload.bind(page);
  page.reload = async (o) => { await page.evaluate(() => window.dhFlush ? window.dhFlush() : null).catch(() => {}); const r = await reload(o); await ready(); return r; };
  await page.goto(/^https?:/.test(file) ? file : 'file://' + path.resolve(file));
  await ready();
  await page.waitForTimeout(300);
  if (opts.connect !== false) await connectKit(page);
  return { browser, context, page, errors };
}

// Presses the app's own "Connect kit" button, so the robot arrives the way a real kit does.
async function connectKit(page) {
  await page.click('#connect');
  await page.waitForFunction(() => !!window.__robot.input.onmidimessage, null, { timeout: 3000 });
}

// Small seeded random generator so jittered runs repeat exactly.
function seeded() {
  return function (seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
}

/**
 * Play one chart and return what the app scored.
 * o.chart      chart id (built-in such as 'g-verse', or a user chart id)
 * o.range      'all' (default) or a section index
 * o.repeat     1 (default), 2, 4 ... as offered by the Repeat menu
 * o.tempo      BPM to play at; omit for the chart's own tempo (not the tempo the app remembers from last time)
 * o.offsetMs   timing error added to every hit: positive is late, negative is early (default 0)
 * o.jitterMs   extra random error, uniform in +/- jitterMs (default 0)
 * o.velocity   'chart' (default: the written velocity), or a fixed number 1..127
 * o.velScale   multiplies the velocity (default 1)
 * o.dropArt    true plays cross-stick, open hi-hat and bell notes as plain hits
 * o.skipEvery  n > 0 leaves out every nth note
 * o.dyn        value for the Dynamics scoring menu ('0' off, '40', '28', '18'); omit to leave as is
 * o.seed       seed for jitter (default 1)
 */
async function perform(page, o) {
  o = Object.assign({ range: 'all', repeat: 1, offsetMs: 0, jitterMs: 0, velocity: 'chart', velScale: 1, dropArt: false, skipEvery: 0, seed: 1 }, o);
  await page.evaluate(async o => {
    await playChart(o.chart);
    $('range').value = String(o.range); $('repeat').value = String(o.repeat);
    $('backing').value = 'off'; $('backing').dispatchEvent(new Event('change'));
    // The app remembers the last tempo used for each chart, so the tempo is always set: to o.tempo, or to the chart's own.
    $('bpm').value = o.tempo || chartById(o.chart).bpm; $('bpm').dispatchEvent(new Event('input'));
    if (o.dyn != null) { $('dyn').value = String(o.dyn); $('dyn').dispatchEvent(new Event('change')); }
  }, o);
  const before = await page.evaluate(() => runLog.length);
  await page.click('#start');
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
  await page.waitForFunction(n => runLog.length > n && !$('results').hidden, before, { timeout: plan.waitMs + 15000, polling: 100 });
  const res = await page.evaluate(() => {
    const t = [...document.querySelectorAll('#resultsBody .tally b')].map(b => b.textContent);
    return { perfect: +t[0], good: +t[1], ok: +t[2], miss: +t[3], volume: t[4], stars: (document.querySelector('#resultsBody .stars').textContent.match(/★/g) || []).length,
      text: $('resultsBody').innerText.replace(/\n+/g, ' | '), log: runLog[runLog.length - 1] };
  });
  return Object.assign(res, plan);
}

module.exports = { open, connectKit, perform, fakeMidi };
