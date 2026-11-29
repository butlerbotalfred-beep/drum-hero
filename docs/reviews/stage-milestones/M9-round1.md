VERDICT: PASS

Milestone M9 (Loop and fill practice), round 1. All six frozen tests passed when I ran them myself. Several concerns are listed after the verdicts; none of them breaks a test as worded, but two deserve a decision (Listen first is silent at Backing volume 0%, and two pairs of pack grooves read the same in the Fill groove row).

- App tested: /home/claude/drumhero/dist/index.html, sha256 90c13e2ec1f68f9a2857c4efdd1134f56edc39956716a8e0e4feeae374317fb9 (227,193 bytes). Not rebuilt, nothing under /home/claude/drumhero changed except this report.
- Window sizes: 1280x720 (everything), 1440x800 (9.1, 9.5, 9.6), 1920x1080 (9.2, 9.4, 9.5, 9.6). 9.3 and the Listen edge cases were run at 1280x720 only.
- Set-up: Chromium from the file, every non-file request refused (none was attempted; window.open was never called). My own stand-in for navigator.requestMIDIAccess, connected through the app's "Connect kit" button. Every hit I sent was logged at the point of delivery: all were status 0x99 note-on messages handed to the input's onmidimessage handler the app had attached. Sound was observed with my own wrappers put in before the page loads (OscillatorNode/AudioBufferSourceNode start() times, plus an analyser tapped onto whatever connects to the audio destination), not with the app's counters. The pack was loaded with setInputFiles on #packDir (50 charts, 0 failed) in throwaway profiles, since deleted. Zero page errors and zero console errors in every run.

## Tests

**9.1 Pack grooves open in loop mode by default, with a pass counter and stars for each pass: PASS**

Reading used: every pack chart (all six folders, not only the ones named "Grooves") must open on Ready with Loop on, whatever loop and mode the player last used on other songs, by every route I could find; while playing there must be a visible pass counter, and each finished pass must get its own star rating on screen (the last pass's rating at the latest on Results).

- By pads only from Home (Crash 1, Tom 2, Snare, Snare, Tom 2, Snare) to a Closed Hat groove: Ready read "Loop 4 times", "Mode Practice". Beforehand I had set the remembered settings to Loop Off and Perform.
- All 50 pack charts opened in turn with the remembered settings at Loop Off + Perform: 50 of 50 read "Loop 4 times" and "Practice". A built-in lesson opened next still read "Loop Off / Perform", and the remembered settings were untouched.
- Played that groove (4 bars x 4 passes, 74 BPM, 208 notes) with the robot: pass 1 every note, pass 2 every other note, pass 3 nothing, pass 4 every note. The readout went "1/4", "2/4 100%", "3/4 100% 50%", "4/4 100% 50% 0%", then "4/4 100% 50% 0% 100%"; a row of five stars appeared for each finished pass within about 150 ms of the pass ending: 5, 1, 1, 5. Results showed the same four rows (5, 1, 1, 5), all inside the window. My own count of hits per pass: 52/52, 26/52, 0/52, 52/52. Same at 1440x800.
- 8 passes at 139 BPM (130%), 1280x720, passes 3 and 6 played with gaps: readout ended "8/8 100% 100% 79% 100% 100% 67% 100% 100%", stars 5,5,3,5,5,2,5,5; the counter and every star row stayed inside the window and did not overlap the score, streak, star meter or multiplier (boxes compared every 60 ms); Results showed 8 rows in view with no scrolling. Words on Play peaked at 15.
- Changing one pack chart to "2 times" by pads kept 2 for that chart and 4 for the others, after a guarded reload and after closing and reopening the browser (persistent profile). Home, Continue on a pack chart after the reload opened Ready at "4 times / Practice".

**9.2 A fill plays as three bars of a groove, the fill, then a crash on beat one of the next bar: PASS**

Reading used: for each of the pack's fills, what is put on the highway and what is sounded must be exactly bars 1 to 3 of the groove, then the fill's own notes, then a single Crash 1 exactly on beat one of the following bar and nothing else in that bar; in a loop every pass must have that shape; and the crash must be a real scored note.

- The fill's notes were checked against my own reading of the MIDI files (my own parser, in memory): all 4 fills identical to what the app holds (18, 10, 7 and 8 hits).
- All 4 fills over all 78 grooves (312 combinations): the app's chart equals my own construction in every case; the last bar always holds exactly one note, Crash 1 at offset 0.
- Real run, by pads (Library, Worship pack, Fills, first fill): Ready showed "Over Chorus groove, straight 8ths", Loop 4 times. The 232 notes on the highway matched my construction to the millisecond for all four passes: notes per bar 13, 13, 13, 18, 1; the last bar is "crash1 at 0 ms"; run length 59,259 ms = 4 passes x 5 bars at 81 BPM. The robot played all of it as MIDI (232 note-ons): 100%, pass stars 5,5,5,5, all 8 Crash 1 notes hit from 8 Crash 1 note-ons. Same at 1920x1080.
- Also held in Perform mode (one pass of 5 bars) and at a changed tempo (see 9.3), and with a 5-bar pack chart and an 8-bar lesson as the groove.

**9.3 The groove under a fill can be changed to any pack or built-in 4/4 groove, and both play at one tempo: PASS**

Reading used: every 4/4 pack chart that is not a fill and every built-in 4/4 lesson (rudiments are not grooves) must be selectable, by pads; after the change the fill really plays over that groove; and the groove bars, the fill bar and the crash bar all run at the single tempo chosen on Ready, even when the groove's own tempo is very different.

- By pads: Home, Up (wraps to Settings), Select, Play section, down to "Fill groove", Select, then Tom 1 seventy-eight times as MIDI. 78 different stored choices were reached and the 78th hit returned to the start. They are exactly the 46 pack 4/4 non-fill charts plus the 32 built-in 4/4 lessons (none missing; the 11 lessons in 6/8, 3/4 and 12/8 and the 40 rudiments are not offered). The row stayed inside the window.
- Chose "Four on the floor" by pads; the row and Ready ("Over Four on the floor") both said so.
- Four started runs, highway compared with my own construction, all identical:
  - Four on the floor (own tempo 118) under a fill at 81 BPM: every beat gap 740.74 ms through all 5 bars, run 59,259 ms.
  - The fastest pack groove (own tempo 107) under a fill slowed by pads to 73 BPM (90%): every beat gap 821.92 ms, run 65,753 ms.
  - Ballad with 16th-note hi-hat (own tempo 64) in Perform mode: 81 BPM, 740.74 ms, one pass.
  - A 5-bar pack build (own tempo 78): 81 BPM, 740.74 ms.
- Sound, with the click switched off: a Listen pass of a fill over Four on the floor produced sound onsets at all 34 expected moments at 81 BPM and none anywhere else; the last onset was at 11,852 ms, which is beat one of bar 5 at 81 BPM.

**9.4 A Listen first pass plays the pattern with sound and takes no score: PASS**

Reading used: started from Ready by the Info pad (Crash 1) as MIDI; the pattern chosen on Ready must be sounded by the app itself (seen in Web Audio, including with Backing drums Off); during it nothing may be scored, logged, learnt or stored even if the player plays along; the scored run must follow.

- Fill, Backing drums Off, 1280x720 and 1920x1080: Ready's legend read "Crash 1 Listen". After the pad hit the game was in Listen with one pass (58 notes, 14.8 s). Audio context "running"; a sound source was started at all 37 of 37 distinct note moments (110 sources in all); the only other sounds were the four count-in clicks and three metronome clicks in the crash bar. My analyser on the output saw a peak of 0.95 to 0.97 in each of the five bars.
- While it listened I sent correctly timed MIDI hits on real notes: score stayed "0", streak 0, no hit effects, star meter hidden, readout "Listen", no pass stars. Play log length unchanged (0). Then the scored run started by itself with its count-in (4 passes, 232 notes), and was scored normally (see 9.2).
- Built-in lesson, section 2 only, Loop 4, 96 BPM, playing along with every note: Listen played bars 5 to 6 once (16 of 16 note moments sounded, peak 0.97); afterwards localStorage was byte-for-byte unchanged (no key differed), log 0; the following run was the same section, 4 passes, score 0 at its start.
- Perform mode, by the "?" key: listened once at the song's own tempo. Space paused it ("Paused Resume Restart Slower Quit"); no sound source was started in 1.2 s of pause; Restart by pads listened again (readout "Listen"); Escape twice left to Ready with nothing logged and no result.
- A mouse click on the "Listen" legend entry also starts it.

**9.5 Every chart, built-in and pack, has a difficulty from 1 to 5 from one published formula: PASS**

Reading used: each of the 133 charts (43 lessons, 40 rudiments, 50 pack) must show five dots with 1 to 5 lit, both on its Library row and on Ready, and that level must equal the formula published in rig/README.md worked out independently, with no chart handled by a different rule.

- I wrote the formula from the README text in my own code (not calling difficulty or difficultyPoints) and applied it to every chart's notes; for the 50 pack charts I also applied it to notes I read from the MIDI files with my own parser.
- At 1280x720, 1440x800 and 1920x1080: 133 of 133 charts showed five dots, lit dots contiguous from the left, visible inside the window, on the Library row and on Ready, and the lit count equalled my level in all 133 cases, from both note sources for the pack (points agree to 0.001, note counts and tempos agree for all 50).
- Spread: lessons 2/14/13/7/7 at levels 1 to 5, rudiments 3/7/15/11/4, pack 5/9/15/15/6. No chart has a tempo map and no pack file has an unmapped note.
- Two charts land exactly on a boundary (Tom and snare bridge at 3.2, a pack tom groove at 5.4); "under" is applied as written, so they are levels 2 and 4.
- The formula in src/2-charts.js is the README's. A fill's dots are for the fill alone, as the README says.

**9.6 The reviewer recomputes the difficulty of 10 charts by hand from the formula and matches all 10: PASS**

I chose 12. The ingredients (hand notes in the busiest bar, pads, grace notes, soft and loud) come from my own count over each chart's notes, and the arithmetic below is mine. For Tom and snare bridge, Basic 3/4, Four on the floor and the four rudiments I also counted the notes by eye from the pattern strings and tokens in src/2-charts.js and got the same ingredients; for the three pack charts the notes are from my own reading of the MIDI files. All 12 match the dots in the Library and on Ready at all three sizes.

| Chart | Busiest bar: hand notes / seconds | Pads | Extras | Points | Level | Dots shown |
|---|---|---|---|---|---|---|
| Washy chorus on the crash (lesson, 74 BPM) | 6 / 3.2432 = 1.85 | 3 (+0.8) | none | 2.65 | 1 | 1 |
| Basic 3/4 (lesson, 96 BPM) | 4 / 1.875 = 2.1333 | 3 (+0.8) | none | 2.9333 | 1 | 1 |
| Tom and snare bridge (lesson, 72 BPM) | 8 / 3.3333 = 2.4 | 3 (+0.8) | none | 3.2 | 2 | 2 |
| Four on the floor (lesson, 118 BPM) | 10 / 2.0339 = 4.9167 | 4 (+1.2) | none | 6.1167 | 4 | 4 |
| 6/8 build (lesson, 54 BPM, 2 beats a bar) | 12 / 2.2222 = 5.4 | 6 (+2.0) | soft and loud +0.5 | 7.9 | 5 | 5 |
| 1. Single Stroke Roll (90 BPM) | 16 / 2.6667 = 6.0 | 1 | none | 6.0 | 4 | 4 |
| 5. Triple Stroke Roll (80 BPM) | 12 / 3 = 4.0 | 1 | none | 4.0 | 2 | 2 |
| 21. Flam Accent (70 BPM) | 12 / 3.4286 = 3.5 | 1 | grace +1.5 | 5.0 | 3 | 3 |
| 31. Drag (80 BPM) | 4 / 3 = 1.3333 | 1 | grace +1.5 | 2.8333 | 1 | 1 |
| Pack, Fills: Before Your 2nd Chorus (81 BPM) | 12 / 2.963 = 4.05 | 3 (+0.8) | none | 4.85 | 3 | 3 |
| Pack, Builds: Build Before The Build (81 BPM) | 8 / 2.963 = 2.7 | 2 (+0.4) | none | 3.1 | 1 | 1 |
| Pack, Builds: Cymbal Wash (78 BPM) | 31 / 3.0769 = 10.075 | 5 (+1.6) | soft and loud +0.5 | 12.175 | 5 | 5 |

## Concerns outside the tests

1. **Listen first is silent when Backing volume is 0%.** With Backing volume at 0 and the click off, a Listen pass started 66 sound sources but my analyser on the output read a peak of exactly 0 (0.74 at 80%). The README promises sound "also when Backing drums is Off"; a player who turned the backing down to nothing instead of Off gets a silent Listen with only the click. I passed 9.4 because the player set a volume to zero, but it is worth a decision.
2. **With Backing drums set to EZdrummer and a MIDI output present, Listen makes no sound in the app.** It sent note-ons to the MIDI output (27 in 4 s) and started zero Web Audio sources. That is silent if EZdrummer is not running on that output.
3. **Two pairs of pack grooves read identically in the Fill groove row and in "Over ..." on Ready**: "Phil Wickham Style 2" and "Straight Up" each exist in both Closed Hat Grooves and Open Hat Grooves. Both of each pair can be chosen, but the player cannot tell which one is set.
4. **A pass in which nothing was hit gets 1 star** (0% showed one lit star, as a whole run does). A pass's percentage is rounded down but its stars use the rounded figure: a pass shown as "79%" got 3 stars (the 3-star line is 80).
5. With 8 passes the star rows are small (about 14 px) and wrap to two lines that lie over the top right of the highway, where far-away notes pass under them.
6. The "Fill groove" row exists only once a pack with a Fills folder is loaded, and the choice is one setting for all fills. It is reached in Settings, Play; changing it needs 1 to 39 pad hits since the list has 78 entries and wraps.
7. Ready describes a fill as "1 bar" although the run is 5 bars; the Library preview of a fill plays the fill alone.
8. While a Ready choice is being adjusted the Crash 1 pad does not start Listen (the legend drops the entry, and on Tempo it switches fine steps). This matches the legend.
9. Not covered by me: hand-made and imported songs' difficulty dots, Listen with an attached recording, Listen when the kit is unplugged mid-pass, the tempo ladder inside a pack loop, and 9.3 and the Listen edge cases at the two larger window sizes.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M9-r1/ . Run each as `node <script> [WIDTHxHEIGHT]` (default 1280x720), one at a time. They read the pack in place and write counts and names only.

- lib.js: the harness (network block, MIDI stand-in with a delivery log, Web Audio wrappers and output analyser).
- midi.js: my own MIDI reader for the pack files (memory only).
- t-diff.js: 9.5 and 9.6. Output diff-<size>.json (ingredients, points, level and dots for all 133 charts).
- t-loop.js: 9.1 (pads, a 4-pass run, all 50 charts, per-chart memory, reload, browser restart). About 90 s.
- t-loop8.js: 9.1 with 8 passes at 130%. About 70 s.
- t-fill.js: 9.2 and 9.4 on a fill (312 combinations, Listen with audio, the scored loop). About 100 s.
- t-groove.js: 9.3 (Fill groove by pads, four started runs, a Listen with audio). About 60 s.
- t-listen.js: 9.4 edge cases (section and loop, Perform, pause, restart, quit, key, mouse, volume 0, EZdrummer). About 70 s.
- Logs: loop-*.log, loop8-*.log, fill-*.log, groove-*.log, listen-*.log; screenshots of Ready and Results only (screenshots of the highway were deleted because they show pack notes).
