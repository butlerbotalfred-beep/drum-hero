VERDICT: FAIL

M7 (Results) fails on tests 7.2 and 7.6, both on the stricter reading the brief asks for. Tests 7.1, 7.3, 7.4, 7.5 and 7.7 pass. Everything that a plain run of the five scripted performances exercises works at all three sizes.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `8062054fcc29114ba8cfeb27ba5a2c7140cb35cc9881a5d1dfd23f1c48df7827`. Not rebuilt, nothing under /home/claude/drumhero changed except this report.
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080.
- Method: my own Playwright scripts and my own stand-in MIDI input ("Reviewer TD-17"), connected through the app's Connect kit button. Every hit was a note-on message (status 0x99); my log of what was sent shows 0 messages of any other kind and 0 sent while the app had no handler attached. Outside requests were refused by the browser; none were attempted. No page errors or console errors in any run.
- Where I used the app's insides: to open a song on Ready and set its choices before a run (`openReady`, `rd`, `prefs`), to read the notes to play (`game.notes`), to store hand-made test charts (`userCharts`, `saveCharts`) and once to raise the app's own six-word message (`showBanner`). All menu inputs on Results were pad hits unless stated.

## Tests

**7.1 Results show stars, score, accuracy, best streak and a new-best flag, in 60 words or fewer: PASS**

- Reading: the Results screen as it arrives (details not opened), at its fullest, counting every word in the visible screen including the pad legend, plus any message strip. I did not apply the 60-word limit to the details view, because 7.6 asks for a per-drum and per-section table that cannot fit in 60 words; the details view is 45 to 213 words (see concerns).
- Did: ran 6 performances at each of the three sizes and about 25 more at 1280 by 720, reading the screen from the DOM.
- Saw: stars (for example ★★★★☆), score (19,900), tiles "100% Accuracy", "81% Volume", "64 Streak", and "NEW BEST" when the run beat earlier runs. Numbers checked by hand: 64 perfect hits score 19,900 (x2, x3, x4 at streaks 10, 20, 30), 64 good hits 13,930; accuracy 77 of 97 = 79%; streak 57.
- Word counts of the default view: 33 to 45 across all runs. Fullest case built: 12-word hand-made title (cut to 6), New best, four actions, a message showing: 40 words on screen plus 6 in the message = 46. With remapped two-word menu pads: 36.
- New best: shown on the first run above zero; not shown on an equal or worse run; not shown on a run with nothing hit (score 0); still correct after a reload (a worse run was not flagged, a better one was).
- Layout at all three sizes: title, flag, stars, score, sentence, tiles, actions and legend all inside the window, none overlapping, no page scrolling (document height equals window height).

**7.2 One coaching sentence of 14 words or fewer names the biggest measured problem: FAIL**

- Reading: "measured problem" means anything the app itself measures and reports on Results, not only the five kinds listed in 7.3. This is the stricter of two reasonable readings.
- What passes: exactly one sentence is shown on every run (6 to 13 words in everything I ran; the longest form is 13). For misses, rushing, dragging, too loud and too soft it names the kind with the largest count (for example 7 early hits against 3 misses gives "Rushing: 7 of 13 hits early, by about 60 ms, so lay back.").
- What fails: three problems the app measures and prints in its own details panel are never named, and the sentence says the opposite.
  - Every cross-stick note played as a plain snare hit (16 of 16): sentence "Nothing to fix: every note in time and at the right volume.", 5 stars, 100%. Details say "16 with the wrong sound (cross-stick, open hi-hat or bell)".
  - 16 extra hits on a tom between the notes: same "Nothing to fix" sentence. Details say "16 extra hits".
  - Rudiment 20, Flam, played with no grace note at all: same "Nothing to fix" sentence, 5 stars, NEW BEST. Details say "0 of 16 grace notes caught".
- On the narrower reading (only the five kinds of 7.3) this test would pass.

**7.3 Five scripted performances each produce the right coaching sentence: PASS**

Each run at all three sizes with identical results. Volume strictness Strict, no level learnt beforehand.

| Script | Sentence shown |
|---|---|
| rud1, every hit 50 ms early | "Rushing: 64 of 64 hits early, by about 50 ms, so lay back." |
| rud1, every hit 50 ms late | "Dragging: 64 of 64 hits late, by about 50 ms, so push on." |
| rud1, as written but every fifth hit at 127 | "Too loud on Snare: 12 of 64 hits at 127, aim 85." |
| rud1, as written but every fifth hit at 20 | "Too soft on Snare: 12 of 64 hits at 20, aim 66." |
| g-floor4, every second Chorus note left out | "Most misses in Chorus: 20 of 41 notes." |

The app's measured offsets were exactly -50 and +50 ms. I sent 13 loud (or soft) hits and 12 were flagged; the first falls before the app has a level for the drum.

**7.4 The actions are Retry, Next and Library, and all work with pads: PASS**

- Did, at all three sizes, with pad hits only: Tom 2 and Tom 1 walk the focus (Retry, Next, Library, Practice, wrapping both ways). Snare on Retry started the same song with the same range, loop, tempo and mode. Snare on Next opened Ready on the next song of the category (rud2 to rud3; from the last of its category, rud15, it wraps to rud1). Snare on Library opened the Library with the song just played focused.
- A Snare hit sent the instant Results appeared did nothing (the one-second guard); the same pad worked after it.
- With the menu pads remapped (Hi-hat, Ride, Kick, Crash 2, Tom 1) the legend followed and the new pads drove Results; the old Snare did nothing.
- After the kit was unplugged on Results the keyboard still worked, and pads worked again once it was plugged back in.

**7.5 When a section scores under 80%, a fourth action opens Ready on that section with loop on and tempo at 85%: PASS**

- Reading: "scores" is the section's score as the app computes and logs it (hit share reduced by volume when volume is judged); "tempo at 85%" is the whole BPM nearest 85% of the song's own tempo, shown as 85%.
- Saw, by pads: g-floor4 (118 BPM) with the Chorus at 51%: fourth action "Practice"; Snare on it opened Ready reading Section Chorus, Tempo 100 BPM · 85%, Loop 4 times, Mode Practice; Play then started bars 4 to 8, 4 passes, 100 BPM. Same at all three sizes, and the run before it was in Perform mode, so the mode is switched to Practice.
- Threshold: a section at 8 of 10 (80%) gives three actions; 7 of 10 (70%) gives four.
- Several weak sections (100, 50, 25, 75%): Practice opened the 25% section. A looped single-section run under 80% opened that same section.
- Tempos: 33 BPM song gives 28 BPM · 85%; 250 gives 213; 200 gives 170; a pack song at 81 gives 69. Using the app's own functions for every whole tempo from 30 to 260 plus seven decimal tempos (238 songs), all read 85%; the real share is furthest off for slow songs (30 BPM gives 26 BPM, 86.7%).
- Songs with a single section (an imported MIDI file, a worship pack song, any rudiment): Practice opens Ready on "Whole song", loop 4, 85%, which is that one section.

**7.6 The per-drum and per-section breakdown is one input away and hidden by default: FAIL**

- Reading: the breakdown must cover every drum and every section of the run. This is the stricter reading.
- What passes: hidden on every arrival, including after Retry pressed with the details open. One Crash 1 hit shows it, a second hides it. Per-drum rows were right (g-floor4: Kick 24/32, Hi-hat 40/48, Crash 1 1/1, Snare 12/16, adding up to the 77 hits sent and 97 notes) and per-section rows were right (Verse 100%, Chorus 51%). With ten drums and long section names nothing was cut off and the actions stayed in view at all three sizes.
- What fails: a hand-made song with 12 sections shows only 10 of them. Sections 7 and 10 (both 80%) were left out with nothing saying so, and no input reaches them. The source confirms a limit of ten ("the ten that went worst are shown"). No built-in chart has more than ten sections, so this only affects a player's own songs.
- Also: a song with a single section shows no per-section row at all. That covers all 40 rudiments, all 50 pack charts and every imported MIDI file. I did not count this as the failure, since there is nothing to break down.

**7.7 The run is logged with the same fields as v2: PASS**

- Did: played the same scripted performance (g-floor4, mixed timing, half the Chorus missed) in the old version and in the new one, each in its own browser, and compared the stored entry under `drumhero.log.v1`.
- Saw: the same 14 fields in the same order with the same types (`id, title, d, bpm, native, pct, dyn, eff, stars, off, whole, range, dur, secs`, with `secs` a list of `name` and `eff`), and identical values apart from the timestamp.
- Also: a looped section run logs `whole:false`, `range:"Chorus"`, and `dyn:null` with volume off; a Perform run logs like any other; a song quit from the pause menu logs nothing; the log survived a reload unchanged and was loaded back (the empty-storage glitch did not occur; my marker guard needed no extra reload). Imported and pack songs log the same 14 fields.

## Concerns outside the tests

- **New best follows the percentage, not the score.** On one song: a run scoring 6,660 (96%), then a run scoring 4,970 (100%) was flagged NEW BEST beside a lower score, then a run scoring 7,100 (100%) was not flagged. A clean run at 60% tempo counts the same as one at full tempo.
- **Practice changes what is remembered.** After using it, the next song opened (rud1) arrived on Ready with "Loop 4 times", and the practised song keeps 85% as its remembered tempo.
- **Rounding at the 80% line.** A section at 35 of 44 notes (79.5%) shows as 80% and gets no Practice action.
- **Misleading drum in the sentence.** With 20 of 60 notes missed evenly over ten drums, plus 20 hits early and 20 late, the sentence was "Kick: 2 of 6 notes missed." Accuracy was 67%.
- **Volume judging on sparse drums.** In that same run a quarter of the hits were at 127 with strictness Strict and no level learnt, and Volume read 100% with nothing flagged; each drum had only six notes. The "aim" quoted in the sentence also moves with the run (85 where the chart writes 76).
- **Details view is long.** 45 to 81 words on built-in songs, 213 on my ten-drum, 12-section song.
- **Not tested:** more than one MIDI input or output, a song with an attached recording, the calibration result screen, Next from a Setlist or the Warm-up, and pack songs beyond one (the pack loaded as 50 charts in 6 categories; all are one section and 3 to 15 seconds long).

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r1/ . Run from that folder, one at a time.

- `lib.js`: the stand-in MIDI device, outside-request blocking, reload guard, DOM readers, the run player.
- `node t1.js <width> <height>`: the five scripted performances plus a clean run; default view, sentence, details and log entry for each (about 2 minutes a size).
- `node t2.js <width> <height>`: Retry, Next, Library and Practice by pads (about 90 seconds a size).
- `node t3.js <width> <height> [phases]`: edge cases with quick hand-made charts. Phases: `art,thr,low,big,tempo,nb,zero,remap,off` (about 3 minutes for all).
- `node t4.js [phases]`: old version against new for the log, reload, unplug, grace notes, a MIDI import, the worship pack. Phases: `v2,reload,unplug,grace,import,pack` (about 3 minutes).
- Output I kept: `chain.log` (t2, t3 and t1 at the two larger sizes), `t4.log`, and screenshots `shot-*.png`. The MIDI file in `mymidi/` is one I generated; nothing from the worship pack was copied.
