# Drum Hero → Piano Hero handoff

Written 18 November 2026 for the Claude working on **Piano Hero**, a piano version of Drum Hero. You cannot see the
Drum Hero project, so everything you need is in this folder. Michael (the owner of both projects) plays on a Mac and
opens the apps in Chrome.

## 1. What Drum Hero is

A browser game in the style of Rock Band / Guitar Hero for a real Roland electronic drum kit (TD-17, TD-25) over USB
MIDI. Notes scroll down a colour-coded highway toward a hit line; the player hits real pads; the game scores timing
and volume, shows stars, and coaches. Around the game sits a training app: 43 church/worship lessons, the 40 PAS
rudiments, loop and fill practice, a song builder, a career path of 8 tiers, a warm-up, setlists, progress, MIDI
import/export and backup.

Key product rules Michael has set (they will very likely apply to Piano Hero too):

- **Arcade feel, not a web form.** Big type, few words, no page scrolling, six screens. His verdict on an earlier
  text-heavy version: "good, but sloppy. Too much text and scrolling... should feel more like Rock Band or Guitar Hero."
- **Drivable from the instrument.** Five pads act as menu buttons (up, down, select, back, info), so he never needs
  the mouse while seated at the kit. Keyboard and mouse do the same five actions.
- **Original look.** Genre conventions only; never copy a real game's names, art or layouts.
- **Never self-certify.** Work is cut into milestones with frozen, numbered tests. A fresh reviewer agent with a blind
  brief must pass every test before a milestone counts. A failed round gets a new reviewer. Changing a test needs
  Michael's approval and a logged amendment.

## 2. What is in this folder

| Path | What it is |
|---|---|
| `src/` | The source, six JS modules plus `shell.html` (HTML and CSS) |
| `build.py` | One command: `python3 build.py` → `dist/index.html` (byte-identical builds, prints sha256) |
| `dist/index.html` | The current build (sha256 starts `703ad8ef`). Open it in Chrome; no server needed |
| `rig/` | Test rig: robot drummer, screen auditor, per-stage check scripts, `README.md` (68 KB of design notes and test definitions) |
| `rig/fixtures/` | Only the small fixtures (see "Left out" below) |
| `plan/tests-stage3-5.md` | Copy of the frozen tests for Stages 3 to 5, to show what a test list looks like |

**Left out on purpose:**
- Anything from Michael's licensed "Ultimate Worship MIDI Drum Pack" (its licence forbids redistribution), including
  `rig/fixtures/pack-reference.json`, which lists the pack's files. Do not ask for or copy that pack.
- `rig/fixtures/v2-snapshot.json` (1.2 MB of saved v2 data) and `click-74bpm.wav`. Checks that need them
  (`check-robot.js`, `make-snapshot.js`, parts of `check-stage5.js`, and the pack phases of `check-stage1/3/4.js`) will not run here. They are drum-only anyway.
- The old v2 baseline app. Not needed for piano.

## 3. Architecture

Single HTML file, plain JavaScript, no framework, no build tools beyond `build.py`, no network. `build.py` pastes the
six modules, in order, into `shell.html` at the `/*__JS__*/` marker. All modules share one global scope, so later
files call earlier ones freely.

| Module | Lines | What it does | Piano reuse |
|---|---|---|---|
| `1-core.js` | 436 | Storage wrapper (`store`, survives blocked storage), `PADS` (9 pads: id, name, colour, cymbal flag, kit-picture position, keyboard key), note→pad mapping and **pad Learn** (hit each pad to map it), **Web MIDI input** (`connect`, `onMidi`, `onHit`, device lost/regained), keyboard play, **audio core** (`ensureAudio`, `master` gain + soft ceiling in `wireAudio`, synthesized drum sounds), MIDI out to EZdrummer, IndexedDB helpers | MIDI input, storage, audio core reusable. `PADS`, mapping/Learn and drum synthesis are drum-specific |
| `2-charts.js` | 527 | **Chart format** (see below), the lesson library written as text grids, rudiments, pack folders, fills, song builder (`buildSong`), tempo maps (`timeMap`), **difficulty formula** (`difficultyPoints`, `difficulty` 1 to 5) | Format idea reusable; needs pitch and duration. Content is all drum |
| `3-game.js` | 1115 | Play prefs, **game loop** (`startGame`, `frame`), **timing windows and scoring** (`WIN = {perfect:35, good:75, ok:120}` ms, `POINTS`, multiplier, stars), **volume judging** against the player's learnt level, pause/resume/rewind, **loop mode** with two audio players handing over at loop boundaries, **3D-ish highway canvas** (`geom`, `quad`, `gem`, `drawBoard`, hit effects), backing playback, **latency calibration** (`CALIB`, `startCalib`, `finishCalib` → `prefs.latency`), results, coaching, run log, **career path** (8 tiers), warm-up, readiness | The core of Piano Hero. Lanes per pad become lanes per key (or a falling-notes piano roll) |
| `4-midi.js` | 183 | Standard MIDI File parser and writer (`parseMidi`, `midiToChart`, `chartToMidi`), GM drum map, pack import | Parser/writer reusable; replace the GM drum map with pitch + note-off/duration handling |
| `5-screens.js` | 626 | Six screens (Home, Library, Ready, Play, Results, Settings), **five-action navigation** (`act`, `keyAction`, `menuHit`) shared by pads/keys/mouse, Library categories, Ready choices (section, tempo, loop, Perform/Practice), previews, fullscreen | Reusable almost as is; menu "pads" become menu keys (e.g. lowest five white keys, or pedal + keys) |
| `6-settings.js` | 598 | Settings sections, the kit and menu-pad setup, My songs, MIDI import, song builder UI, chart grid editor, setlist, progress/history, **backup and restore** of all `drumhero.*` storage | Structure reusable; rename storage keys to `pianohero.*` |

**Chart format** (top of `2-charts.js`):
```
{ id, title, ts, pulses /*clicks per bar*/, sub /*grid cells per click*/, bpm, bars,
  notes: [{ p /*position in clicks*/, pad, v /*target velocity*/, art, hand, grace, lead }],
  sections: [{ name, bar }], tempo: [{ p, bpm }], video, tip, audioName, audioOffset }
```
For piano you will need at least `pitch` (MIDI note) instead of `pad`, a **duration** (drums have none; held notes
and sustain pedal matter on piano), and probably `hand` as L/R. Chords are just several notes at one `p`.

**Input path:** `onMidi` reads note-on (0x90, velocity > 0) and hi-hat CC4, then calls
`onHit(note, velocity, 'midi', timestamp)`. The MIDI timestamp, minus `prefs.latency`, is what is scored, so timer
jitter does not change results. For piano you also need note-off (0x80, or 0x90 with velocity 0) and CC64 (sustain).

**Saved data:** localStorage keys `drumhero.mapping.v1`, `drumhero.play.v2`, `drumhero.charts.v1`,
`drumhero.pack.v1`, `drumhero.log.v1`, `drumhero.set.v1`; attached audio in IndexedDB `drumhero`. If storage is
blocked the app runs from memory and says so once.

**Hard-won lessons:**
- Starting, seeking or changing the speed of an `<audio>` element costs 70 to 120 ms, machine dependent. Anything that
  must be in step at an exact moment has to be started silently beforehand (see `audChange` in `3-game.js`).
- All sound goes through one `master` gain with a soft ceiling; Michael listens on headphones and found an early build
  far too quiet.
- Volume judging uses the player's own learnt level per drum, not the raw written velocity, because every kit and
  player differs. A piano's velocity curve will need the same idea.

## 4. Build and run

```
python3 build.py              # builds dist/index.html
open dist/index.html          # Chrome; Web MIDI needs Chrome or Edge
```
Without an instrument, the letter keys play pads and arrows/Enter/Escape drive the menus.

## 5. The test rig

Needs Node with Playwright and Python 3. Headless Chromium plays the built file; a fake Web MIDI device lets a
"robot" play charts with exact timing.

```
node rig/smoke.js dist/index.html                    # opens every screen and screenshots it
node rig/audit.js dist/index.html 1280 720           # words, controls, scrolling, font sizes per screen
node rig/check-stage2.js dist/index.html 1280 720    # builder's own run of a stage's tests (also stage1..5)
```
- `rig/robot-arcade.js`: pad hits as fake MIDI, `look` (reads the screen), `perform` (plays a chart, optionally with
  offsets). This is the most useful thing to port: replace pads with notes.
- `rig/audit.js`: the measuring stick for "too much text and scrolling".
- `rig/loudness.js`: renders the app's sound offline and measures LUFS.
- `rig/README.md`: every design rule and test definition, stage by stage. Read the Stage 1 section ("How it is
  driven") before designing Piano Hero navigation.
- Run timing-sensitive checks one at a time. Michael prefers long runs on his own Mac (always on) rather than a cloud
  machine that restarts.

## 6. The milestone and reviewer process

1. Write a plan: stages, milestones, and numbered tests (like `8.4`) that are concrete enough for a stranger to check.
   Michael approves it; then the tests are frozen. See `plan/tests-stage3-5.md` for the style.
2. Build a milestone and run your own checks (your rig is not proof).
3. Write a reviewer brief: what to test, where the build is, how to run the rig, the tests verbatim, and "read
   strictly". Give it the code, never your conclusions.
4. Launch a fresh reviewer agent. It must pass every test and writes a report with PASS/FAIL per test. Save the
   report unedited.
5. On a fail: fix, and a **different** fresh reviewer reviews the whole milestone again.
6. If a test turns out wrong or too strict, put it to Michael as a decision; never change it yourself. Log any
   amendment.
7. Collect everything only Michael can check on the real instrument into one list for a single sitting.

Lesson: each reviewer reads a little wider than the last, so build to the widest reasonable reading of every test.

Drum Hero ran 6 stages and 16 milestones (M0 audit and rig; Stage 1 arcade shell and navigation; Stage 2 gameplay feel;
Stage 3 content import, loops, song builder; Stage 4 career path, warm-up, setlist; Stage 5 nothing lost and
robustness). That order worked and would suit Piano Hero.

## 7. Drum-specific vs reusable

**Reusable nearly as is:** Web MIDI connect and device handling; storage wrapper and backup; audio core with master
gain and ceiling; the timing windows, points, multiplier and stars; latency calibration; pause, rewind, loop mode,
tempo ladder; the six-screen five-action navigation; Library/Ready/Results layout; lesson → path → warm-up → setlist
→ progress structure; MIDI file parser and writer; build script and test rig shape.

**Needs adapting:** chart format (pitch, duration, hands); highway geometry (88 keys or a chosen range, scrolling
range, black/white key lanes, a keyboard drawn at the hit line); scoring of held notes and chords; volume judging per
key range; difficulty formula (hand independence, span, accidentals, chord density); menu-key choice.

**Drum-only, drop:** `PADS`, kit picture, pad Learn, hi-hat pedal/CC4, drum synthesis, GM drum map, EZdrummer
backing, rudiments, worship pack import, fills, groove-based song builder content.

## 8. Suggested opening prompt for the Piano Hero thread

> I've put the Drum Hero code and a handoff note in `~/Desktop/drum-hero-handoff/`. Read `HANDOFF.md` first, then
> `rig/README.md` (Stage 1 section) and skim `src/`. Piano Hero should reuse Drum Hero's engine, arcade navigation,
> scoring, latency calibration, test rig and reviewer-milestone process, adapted for a MIDI keyboard. Start by
> proposing a staged plan with frozen, numbered tests, and list what you will reuse, adapt and drop. Ask me what
> keyboard I have and what I want to learn before you build.
