VERDICT: FAIL

M3 (Ready screen and Settings), round 2. Five of the six tests pass. Test 3.3 fails on one narrow case: for imported songs of about 11 BPM or slower, the "fine" tempo adjustment is not finer than the 10% steps (below 10 BPM it is coarser). Every built-in, pack and hand-made song passes 3.3.

- App tested: `/home/claude/drumhero/dist/index.html`, sha256 `619953fc9d36c01e176e66bdea7df06b3a84ff1b2fafcb2c3dfd65f98be18568` (163,937 bytes; not rebuilt; it is byte-identical to what `src/` builds to, checked in memory).
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080.
- Browser: headless Chromium through Playwright, one at a time, opened from the file. Every non-file request was refused and recorded: none was attempted. No page errors or console errors in any run.
- Pad hits were sent as MIDI note-on messages (0x99, note, velocity) to the input the app listens on after its own Connect button was clicked. I checked that a note-off, a note-on with velocity 0, a control change and an aftertouch message on the same note do nothing, and that the note-on moves the focus and appears in the app's MIDI monitor ("note 45 vel 90 Tom 2").

## 3.1 Ready offers at most four choices: section, tempo, loop, and Perform or Practice — PASS

Reading used: besides Play (which 3.2 expects), nothing on Ready may be chosen or changed except those four, in any state, for any song, by pad, key or mouse.

What I did: opened Ready for every chart and walked every state by pads (arrival, each row focused, each choice being adjusted, up, down, tempo in fine steps, Perform, and poking the greyed rows in Perform by pad and by clicking their arrows).

- 1280 by 720: 2,565 states over 135 charts (83 built-in, 50 pack, 1 hand-made, 1 imported). 1440 by 800 and 1920 by 1080: 285 states over 15 charts each. A further 1,615 states over 85 charts without the pack.
- In every state the rows were exactly Play, Section, Tempo, Loop, Mode, and Mode read Practice or Perform.
- Everything clickable inside Ready: the 5 rows, 10 small buttons (two arrows on each choice, plus − and + on Tempo), and the legend entries. No links, no fields.
- In Perform the other three rows were greyed and none of their values changed after pad hits or clicks on their arrows.
- 64 key presses (letters, digits, arrows, punctuation, Home/End and so on) and 5 pads on Ready changed nothing stored except tempo, section, loop and mode.

Note: while Tempo is being adjusted, the Info pad switches between big steps and fine steps. I counted that as part of Tempo, not a fifth choice.

## 3.2 Ready shows 60 words or fewer, and Play is focused on arrival — PASS

Reading used: words are everything visible in the window while Ready shows, split on white space, including the message strip at the top, the legend and the arrow glyphs. I counted two ways (the screen's `innerText`, and a walk over every rendered text node) and took the larger. "Focused" means the app's one focus mark is on Play, it is inside the window, and Select then starts the song.

- Largest count over all states above: 51 words, same at all three sizes. That is the hand-made song with a ten-word title (shown cut to eight), one star, a six-word section name (cut to four), Loop 8 times, Tempo being adjusted in fine steps, the mouse resting on the Section row so its arrows show too, and Crash 2 as the Select pad so the legend is at its longest.
- With a message showing: 56 words at all three sizes ("MIDI is blocked in site settings.", six words, arriving on Ready after Connect was refused; same fullest state but that song had no star, so 57 with one). The focused row stayed fully in view under the strip.
- Play focused on arrival, at all three sizes, 14 routes each: Home Continue by pad, by mouse and by Enter; Library by pads (lesson, rudiment) and by mouse; Warm-up; Setlist; Results Back; Results Next; quitting a song with Esc; Settings My songs Play by pads; Settings Setlist Play. On the routes where I then hit Select, the song started.

Not observed: the "Click once to turn sound on." hint on Ready. My browser lets sound start without a click, so the hint never appears. It is six words, the same length as the message I did test.

## 3.3 Tempo has steps at 60, 70, 80, 90 and 100% plus fine adjustment — FAIL

Reading used: for every song the app can open, big steps land on five different tempos shown as 60, 70, 80, 90 and 100%, each the nearest tempo the app can show to that share of the song's tempo; and there is a fine adjustment whose step is smaller than a big step, so tempos between two steps can be reached.

What I did: 157 charts (83 built-in, 50 pack, 21 MIDI files of my own from 3.6 to 480 BPM including one with a tempo change and one in 6/8, 3 hand-made at 30, 97 and 260 BPM). For each, by pads: Tempo, Select, down to the bottom step, up through the five, one more up, Info for fine steps, fine down to the 90% step, on down to the floor, big steps back up, fine up to the ceiling, big step down.

The steps pass everywhere:
- All 157 charts read 60, 70, 80, 90, 100%, five different rising tempos, each within half a BPM of the exact share (within 0.05 BPM for songs under 10 BPM, which are shown in tenths). One more Up at 100% stays at 100%. From the floor, big steps land on the five steps; from the ceiling, one big step down lands on 100%.
- Distance from the stated percentage, songs of 30 BPM and faster: at most 1.05 points (my 47.5 BPM import); built-in songs at most 0.77 points (52 BPM songs, 70% is 36 BPM).
- A run really plays at the step: rudiment 1 at "54 BPM · 60%" ran with a beat of 1111.1 ms and took 23.73 s against 23.71 s expected; Results said 54 BPM.
- Mouse: ◀ and ▶ move through the same steps, − and + move one BPM. Keyboard: Enter then Up/Down move through the steps, Left/Right move one BPM, `?` switches to fine steps.

Fine adjustment passes for every built-in, pack and hand-made song: one BPM per press, with 4 to 11 tempos between the 90% and 100% steps on built-in songs (50 to 118 BPM), 6 to 10 on pack songs (73 to 107 BPM) and 2 to 25 on hand-made songs (30 to 260 BPM). The range ran from 39.3–40.7% to 129.3–130.8%.

Fine adjustment fails for very slow imported songs, because a fine press is always one whole BPM while a big step there is one BPM or less. Confirmed again with pads sent 220 ms apart in real time, with − / + by mouse and with the arrow keys:

| Song | Big steps | Fine presses from 100% |
|---|---|---|
| 5 BPM | 3, 3.5, 4, 4.5, 5 | 4 (80%), 3 (60%), 2 (40%) |
| 8 BPM | 4.8, 5.6, 6.4, 7.2, 8 | 7 (88%), 6 (75%), 5 (63%) |
| 10 BPM | 6, 7, 8, 9, 10 | 9, 8, 7: the same tempos as the big steps |
| 11 BPM | 7, 8, 9, 10, 11 | 10, 9, 8: the same tempos as the big steps |
| 20 BPM | 12, 14, 16, 18, 20 | 19, 18, 17: passes |

Also failing the same way: my imports at 3.6, 9.9 and 10.4 BPM. At 12.5 to 17.5 BPM a fine press equals the smallest big step but some tempos between steps can still be reached (marginal). From 20 BPM up it is fine.

How much this matters: only a MIDI import can be this slow (hand-made songs start at 30 BPM, the slowest built-in is 50, the pack has nothing near it). I would not expect a real drum part at 11 BPM. But the test has no tempo limit, the README says songs under 10 BPM are supported, and the brief asks for very slow songs, so the wording requires FAIL.

## 3.4 Every v2 setting exists exactly once in Settings — PASS

Reading used: each item in the list, and every other setting version 2 had on its Play panel, header, Setlist and Kit setup pages, appears in Settings as exactly one control, reachable by pads.

What I did: read all ten Settings sections as shown (Play, Library, Sound, Timing, Kit, Menu pads, My songs, Setlist, Progress, Backup), matched each item against the row labels, and compared with version 2's page.

| Item | Where, count |
|---|---|
| Latency | Timing / Latency, 1 |
| Calibration | Timing / Calibration, 1 |
| Note speed | Play / Note speed, 1 |
| Volume strictness | Play / Volume strictness, 1 |
| Click | Play / Click, 1 |
| Backing drums | Sound / Backing drums, 1 |
| EZdrummer output | Sound / EZdrummer output, 1 |
| Volumes | Sound / Backing volume, 1; Sound / Song audio volume, 1 |
| Pad sounds | Sound / Pad sounds, 1 |
| Pad forwarding | Sound / Pad forwarding to EZdrummer, 1 |
| Kit mapping | Kit: one table of 13 rows each with Learn; Learn all pads, Reset to Roland defaults, Save mapping, Load mapping, 1 each |
| Backup | Backup / Back up…, 1; Backup / Restore…, 1 |
| Also in v2: MIDI device menu | Kit / Kit, 1 |
| Also in v2: setlist name | Setlist / Name, 1 |

- None of these appears on Home, Library, Ready, Results or Play.
- Every row and button in every section was reached by pads with exactly one focus mark fully in view, at all three sizes (3, 3, 6, 2, 18, 6, 4, 1, 1, 2 items).
- They work, not just exist: see 3.5 (calibration set the latency, backup saved and restored, Learn and Load mapping changed the mapping, the chosen output received the backing drums and forwarded pads).

## 3.5 All settings survive a reload — PASS

Reading used: every setting in Settings, not only the v2 ones, changed through the app's own controls, reads the same in Settings after a reload and is actually in force.

What I did (three sizes, two MIDI inputs and three outputs): changed 21 things by a mix of pads, keyboard and mouse, reloaded, and read Settings again.

- Changed: Note speed 1.3×, Volume strictness Strict, Click Off, Song preview Off, Sort Name, Show Not played yet, Backing drums EZdrummer, EZdrummer output "Sim out C" (third of three), Backing volume 55%, Song audio volume 35%, Pad sounds On, Pad forwarding On, Latency 37 ms (big steps then fine), Info pad moved to Ride by hitting it, mapping loaded from a file (kick 35) then Snare taught note 60, Kit input set to the second input, an imported and a hand-made song, setlist name and order, Progress Show Last 20 runs.
- After the reload: all 21 as set. Before MIDI is connected again the Kit row says Connect and EZdrummer output says None (19 of 21 readable); after connecting, both are back.
- In force after the reload: the app listened on the chosen input; note 60 acted as Snare and 38 no longer did; Ride opened the Library from Home; a pad hit made a sound source (none before the change) and was forwarded to "Sim out C"; a run used latency 37, strictness 18, speed 1.3, audio volume 0.35, made only the 4 count-in clicks, and sent all 64 backing notes to "Sim out C" at 55% velocity (76 became 42).
- Calibration: 16 hits 62 ms late gave "Latency is now 62 ms"; still 62 ms after a reload.
- Unplugged devices: with the chosen input and output absent at load, the app used TD-17 and the IAC output as stand-ins; plugging them in brought back "Other Keys" and "Sim out C"; after two more reloads all 21 values were still as set.
- Backup: the saved file restored into an empty profile gave all 21 values.

Not measured: Note speed's effect on the highway (I confirmed only the stored value the drawing code reads), and song audio (I attached no audio file).

## 3.6 The last tempo and section used for each song are remembered — PASS

Reading used: whatever tempo and section were last set on Ready for a song (which is what a Practice run uses) come back for that song, separately per song, across other songs, routes and reloads. I did not require a Perform run (always whole song at the song's own tempo) to overwrite them.

What I did: seven songs (lesson with sections, lesson, rudiment, hand-made with four sections, imported MIDI at 92.5 BPM, two pack songs), each given a different tempo and, where it has sections, a section, by pads, leaving with Back without playing.

- Example values: "60 BPM · 81% / Build", "52 BPM · 72%", "57 BPM · 63%", "94 BPM · 94% / Intro", "79 BPM · 85%", "63 BPM · 78%", "51 BPM · 69%".
- Revisiting in the same session, after a reload, after changes by mouse and keyboard, after setting the floor (36 BPM · 40%) and the ceiling with the last section (130 BPM · 130% / Outro), after a second and third reload, and after reading the pack in again: all 7 as left every time. A song never touched stayed at 100%, Whole song.
- Other routes by pads: Home Continue and the Library showed the same values.
- A run used them: the rudiment ran at 57 BPM and Results said 57 BPM; the lesson quit with Esc ran at 60 BPM on "Build" and Ready still showed both.
- Perform: Ready showed 74 BPM · 100% / Whole song and ran that; Perform itself survived a reload; switching back to Practice showed "60 BPM · 81% / Build" again.
- Storage with the pack loaded: about 107,000 characters, far below the browser limit.

## Concerns outside the tests

1. **Reload tests can give false failures in this test browser.** A reloaded page sometimes starts with completely empty storage, then the old data is back on the next reload (anything written in between is lost). I first took this for the app losing every setting. It is not the app: with a marker value and nothing else, it happened on 14 of 120 reloads of the new app, 15 of 120 of version 2, and 7 of 120 of a bare page of my own (`dbg8.js`). My reload helper detects it (storage read before any app code runs) and reloads again; it retried twice in the 1920 by 1080 Settings run and not at all in the final 1280, 1440 and 3.6 runs. Anyone checking 3.5 or 3.6 here should guard against it. I could not test whether real Chrome on the user's machine ever does this with a file opened from disk; it is worth one manual check, because the app writes its defaults on start.
2. The fix for 3.3 looks small: below 10 BPM tempos are held in tenths but a fine press is still one whole BPM.
3. For slow imports the range labels drift from the stated 40% to 130%: a 10.4 BPM song goes from "4 BPM · 38%" to "14 BPM · 135%", an 11 BPM song from 36% to 127%.
4. A song whose tempo is not a whole number plays its 100% step, and Perform, at the rounded tempo: my 92.5 BPM import shows "93 BPM · 100%". Version 2's slider did the same. No pack song has a fractional tempo.
5. In my browser MIDI permission is not remembered, so after a reload the Kit row said Connect until clicked. With "EZdrummer" chosen as backing and no MIDI yet, backing is silent until then. Real Chrome reconnects by itself once permission was given; I simulated that only for the sound hint check.
6. Settings has two rows labelled "Show" (Library and Progress). They are different settings.
7. In Perform the greyed rows still show their arrows when focused or under the mouse, though they do nothing.
8. Loop and Mode are remembered once for all songs, so after a reload in Perform every song opens in Perform.
9. This review took about two hours, not 45 minutes; most of the overrun went on item 1.
10. A slip of mine: after writing this report I listed the file names in `/home/claude/drumhero/reviews/` once (a plain `ls`). I opened no file there and read no earlier review; the verdicts above were already written.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r2/`. Run from that folder, one at a time; each prints JSON with a `fails` list.

- `lib.js`: browser set-up, MIDI stand-in (several inputs and outputs, unplugging), word counting, reload helper.
- `node t-ready.js <width> <height> [pack]`: 3.1 and 3.2. Results: `ready-1280-nopack.json`, `ready-1280-pack.json`, `ready-1440-pack.json`, `ready-1920-pack.json`.
- `node t-banner.js`: 3.2 with a message showing at three sizes, and slow songs in real time (`banner.json`; its "sound hint" entries are the case my browser cannot produce). `node t-hint.js`: the same attempt on a fresh profile (`hint.json`).
- `node t-tempo.js pack`: 3.3 (`tempo.json`).
- `node t-settings.js <width> <height>`: 3.4 and 3.5 (`settings-1280.json`, `settings-1440.json`, `settings-1920.json`; the `-run1` and `-run2` files are earlier runs hit by concern 1).
- `node t-remember.js`: 3.6 (`remember.json`).
- `node dbg8.js 6 10`: the storage check behind concern 1 (about 7 minutes). `dbg1.js` to `dbg7.js` are my working checks.

The pack was read in place through the app's own folder input only; nothing from it was copied.
