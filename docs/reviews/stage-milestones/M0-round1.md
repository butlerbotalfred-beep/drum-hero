**Verdict: PASS** (milestone M0 "Baseline and test rig", review round 1)

All five tests pass. I re-did every measurement with my own scripts and found no reason to fail any of them. I did find a number of things that are loosely worded, fragile, or likely to cause trouble in later milestones; they are listed in section 4 and none of them breaks the wording of a test.

My scripts and raw results are in `/home/claude/review-M0-r1/`. Nothing under `/home/claude/drumhero` was changed except `dist/index.html` (rebuilt, byte-identical) and this report.

## 1. Summary table

| Test | Result | One-line reason |
|---|---|---|
| 0.1 Audit numbers re-measured within 5% | PASS | My own script gives every number exactly (largest difference 0.8%, from rounding). |
| 0.2 One-command build, two builds byte-identical | PASS | Seven builds under different conditions all gave the same file; it is one self-contained file that runs offline with no errors. |
| 0.3 Robot drummer, scored as expected at 0/30/60/100 ms | PASS | 98 runs on 43 built-in charts plus one imported chart: every hit went through the simulated MIDI device exactly as asked, and v2's score matched its own rules every time. |
| 0.4 Saved snapshot of v2 data | PASS | Loaded into brand-new browser profiles, v2 shows the pad mapping, practice log, two user charts, setlist and a playable 20-second recording. |
| 0.5 Reference note counts for the 50 pack files | PASS | My own separate parser agrees with the reference on every file and every drum: 0 differences. |

## 2. Test by test

### 0.1 Re-measure v2 (PASS)

**What I did.** Wrote my own measuring script from the definitions in `rig/README.md` (without looking at the builder's `audit.js` first), opened `baseline/v2/index.html` in a 1440 by 800 window, and measured each screen. Command: `node audit01.js`.

| Measure | Document | Mine | Difference |
|---|---|---|---|
| Lessons: words | 1,656 | 1,656 | 0 |
| Lessons: clickable controls | 115 | 115 | 0 |
| Lessons: screens tall | 4.1 | 4.08 (3,262 px) | 0.5% |
| Lessons: charts visible without scrolling | 14 of 83 | 14 of 83 | 0 |
| Lessons: median text size | 12 px | 12 px | 0 |
| Lessons: text items under 14 px | 290 | 290 (of 382) | 0 |
| Play: highway share of window | 57% | 57.1% (1,082 by 608) | 0.2% |
| Play: settings in the sidebar | 12 | 12 | 0 |
| Play: screens tall | 1.3 | 1.31 (1,048 px) | 0.8% |
| Play: Start below the fold | yes | yes (button starts at 881 px, window ends at 800) | - |
| Tabs | 6 | 6 | 0 |
| Tips: average words (longest) | 14 (29) | 13.9 (29), 44 different tips | 0.8% |

The definitions were clear enough to reproduce without copying the builder's code. The other numbers in the README table (Play 154 words, Kit setup 176 words) also matched.

**Doubts.** Three of the definitions give a flattering or fragile number even though they reproduce exactly; see section 4, items 1 to 3. They do not affect the result of this test.

### 0.2 Build (PASS)

**What I did.**
- Ran `python3 build.py` three times in a row, then again from a different folder with a different time zone and language setting, then from two copies of the project in other locations (one with the source files created in reverse order and with different dates). All seven builds: 109,708 bytes, sha256 `a29ad22f...5942`. `cmp` confirms the result is byte-identical to `baseline/v2/index.html`.
- Read `build.py`: it joins `src/shell.html` and the five `src/*.js` files in name order. It uses no clock, no random numbers and nothing from the environment.
- Checked the output is one file: one inline script, one inline style block, no linked scripts, styles, fonts or images. The only web addresses in it are links the player can click (YouTube tutorials, the PAS rudiment sheet) and the SVG name tag.
- Loaded `dist/index.html` from `file://` with the network switched off (`node dist02.js`), visited all six tabs, pressed Connect, opened a chart by clicking its card and played it with the keyboard. The only thing the browser fetched was the file itself; no errors or warnings.

**Doubts.** None about the test. Small fragilities in the build script are in section 4, item 9.

### 0.3 Robot drummer (PASS)

**What I did.** I used `rig/robot.js` from my own script (`robot03.js`) and checked everything around it independently:

- **A spy on the simulated MIDI device** recorded every message the app received: the bytes, the time stamped on it, and when it really arrived.
- **My own note timing.** I recalculated when each note of each chart is due from the chart's written definition, rather than trusting the game's list. My times and the game's agreed exactly on every whole-chart run.
- **My own copy of v2's scoring rule**, taken from v2's source: Perfect within 35 ms, Good within 75 ms, OK within 120 ms, and each hit is credited to the nearest not-yet-played note on the same pad. I applied this to the recorded MIDI messages and compared the prediction with what v2 showed on its results screen, note by note.

**What was played.** 98 scored runs, about 34 minutes of playing, one browser at a time on an idle machine: 43 of the 83 built-in charts (all four time signatures: 4/4, 3/4, 6/8, 12/8; 16 of the 40 rudiments, including rolls, paradiddles, flams and drags; the longest chart, 38 bars), plus a chart I imported through v2's own "Import MIDI file" button from a MIDI file I wrote myself (with a tempo change, open hi-hat, hi-hat pedal, ride bell, toms and both crashes). Every pad and sound used anywhere in the 83 charts was covered. Ten charts were played at all four of 0, 30, 60 and 100 ms late; the rest once each, rotating through the four.

**Evidence.**

| Check | Result |
|---|---|
| Hits arrive as MIDI messages | 7,692 messages, all note-on on channel 10 (status `0x99`), all through the simulated device. Every hit the game scored matched one device message (same note, same loudness, same time stamp). Nothing reached the scoring any other way. |
| Timing error is what was asked | On all 95 runs with a fixed lateness, every message was stamped at exactly the note's time plus the lateness asked for (difference 0 ms). v2's own measurement of each hit agreed (for example 60.000 ms on every note at "60 ms late"). |
| Volume is what was asked | 0 wrong velocities in 95 runs. Fixed loudness, scaled loudness and "as written" all arrived as asked, and v2's volume score moved as its rule says (for example every hit at full force on a rudiment that is mostly medium strokes with a few accents: 25% at the right volume, predicted 25%). |
| v2's score equals the prediction from its own windows | 98 of 98 runs, with 0 individual notes judged differently. |
| Robot's reported result equals the results screen | 98 of 98. |
| Page errors | None. |

The drummer's rule of thumb (0 and 30 ms late: all Perfect; 60 ms: all Good; 100 ms: all OK) held in every run where it can apply, that is, where two notes on one pad are more than twice the lateness apart: 64 of 64 runs (22 at 0 ms, 16 at 30 ms, 16 at 60 ms, 10 at 100 ms). Examples at 0 / 30 / 60 / 100 ms:

| Chart | 0 ms | 30 ms | 60 ms | 100 ms |
|---|---|---|---|---|
| Four on the floor (4/4), 97 notes | 97 Perfect | 97 Perfect | 97 Good | 97 OK |
| Basic 6/8, 64 notes | 64 Perfect | 64 Perfect | 64 Good | 64 OK |
| 3/4 with cross-stick, 48 notes | 48 Perfect | 48 Perfect | 48 Good | 48 OK |
| 12/8, 136 notes | 136 Perfect | 136 Perfect | 136 Good | 136 OK |
| Multiple bounce (buzz) roll, 64 notes | 64 Perfect | 64 Perfect | 64 Good | 64 OK |
| My imported chart, 58 notes | 58 Perfect | 58 Perfect | 58 Good | 50 OK, 5 Good, 3 Miss (predicted exactly) |
| Single stroke roll at its own 90 BPM | 64 Perfect | 64 Perfect | 64 Good | 63 Good, 1 Miss (predicted exactly); slowed to 60 BPM: 64 OK |

Where notes on one pad are closer together than that, v2 credits a late hit to the following note, and the result is not "all OK". My prediction from v2's rule still matched v2 exactly in every such run (20 runs). I also tried 60 ms early, 130 ms late, skipping every 4th note, seeded random error (two runs gave identical timing), one section played twice, a latency setting of 40 ms, plain hits in place of cross-stick, an empty chart, and a tempo beyond the slider's range. All behaved as v2's rules predict.

**Doubts.**
- I played 43 of the 83 built-in charts, not all of them. No chart failed, and the 40 I did not play use no pad or sound that the others lack, but "any chart" is proven by a wide sample, not by exhaustion.
- "As expected" needs care. The simple expectation in the README only holds when notes on one pad are far enough apart. At each chart's own tempo that excludes 20 of the 83 charts at 30 ms late, 30 at 60 ms and 38 at 100 ms. The builder's own self-check (`check-robot.js`) covers only 4 charts, with volume scoring switched off and two of them slowed down, and never a flam or drag rudiment. I judged this test against v2's actual rule, which is what the test asks, and it passes on that basis. See section 4, items 4 and 5.
- Hits are delivered by a timer and arrived up to 9.7 ms after the time stamped on them (never more than 10 ms on this idle machine). v2 scores by the stamp, so this did not change any result, including at 110, 115 and 119 ms late. On a busy machine it could.

### 0.4 Saved-data snapshot (PASS)

**What I did.**
- Opened v2 in a brand-new browser profile and confirmed it was empty ("No runs yet", "No songs yet", "Nothing in the set yet", default pad mapping).
- Loaded `rig/fixtures/v2-snapshot.json` with my own restore code (`node snap04.js mine`), reloaded, and read what v2 itself displays. Repeated with the rig's `restore()` (`node snap04.js rig`): identical picture. Repeated in an on-disk profile, closed the browser, reopened it (`node persist04.js`): the data was still there.

| Kind of data | What v2 shows after loading the snapshot |
|---|---|
| Pad mapping | Kit setup lists Tom 1 as 48, 50, 60 and Cross-stick as 37, 39. Sending MIDI note 60 from my own stand-in device lights Tom 1; note 39 is read as cross-stick. |
| Practice log | Progress shows 6 runs, with six rows in Recent runs (one section-only run, one with volume scoring off, one "dragging 60 ms", one at 81%). |
| User charts | My songs lists "Sunday opener" (4/4, 74 BPM, 38 bars, 497 notes, sections Intro / Verse / Pre / Chorus) and "Six eight hymn" (6/8, 52 BPM, 14 bars). |
| Setlist | Named "Sunday 15 November", three items, with readiness figures for the two that have runs. |
| Attached audio | "Sunday opener" shows `click-74bpm.wav`. Opening the song shows the song-volume control; the browser decodes the file as 20.0 seconds of mono audio containing 25 clicks (74 BPM for 20 s is 24.7). Its 882,044 bytes have the same fingerprint as `rig/fixtures/click-74bpm.wav`. Pressing Start, v2 played it in step with the chart (audio position 0.45, 1.45, 2.45, 3.46 s at song time 0.48, 1.48, 2.48, 3.49 s). |
| Settings | Latency 12 ms, note speed 1.3x, click off, remembered tempos for five charts. |

- **Is it what v2 really writes?** I produced my own saved data from scratch by using v2 through its real controls (`node gen04.js`): taught Tom 1 and Cross-stick with the Learn buttons and MIDI hits, moved the sliders with the keyboard, imported a MIDI file and attached audio through the file pickers, used the "+ Set" buttons, typed a setlist name, and played a run with my own hit sender. v2 wrote the same five storage entries and the same single audio store as the snapshot, with the same fields in the same order (my imported chart has one extra field, for its tempo change, which the snapshot's charts do not have). The pad mapping my Learn session stored was character-for-character identical to the snapshot's. The chart ids and run times in the snapshot carry time stamps from one three-minute session that matches the file's date. After v2 loads the snapshot, all five entries remain unchanged. I am satisfied it is genuine v2 output.
- **Anything v2 stores that is missing?** No. v2 uses five browser-storage entries and one audio store; all are in the snapshot. No cookies or session storage are used.

**Doubts.** The snapshot is real but narrow, and one part of it will age. See section 4, items 6 and 7.

### 0.5 Pack reference counts (PASS)

**What I did.** Wrote my own MIDI reader (`mycount.py`, built differently from both the builder's and the app's, with stricter checks) and ran it over the pack in place: `python3 -I mycount.py "<pack folder>" rig/fixtures/pack-reference.json`. It compares, for every file: file fingerprint, note count, notes per pitch, notes per drum, distinct hits per drum, pile-up counts, time signature, tempo, bars, loudness range and MIDI channel.

| | Reference | My count |
|---|---|---|
| Files | 50 (Builds 10, Closed Hat Grooves 10, Fills 4, Open Hat Grooves 10, Ride Grooves 6, Tom Grooves 10) | 50, same folders |
| Total notes | 2,953 | 2,953 |
| Distinct hits | 2,945 | 2,945 |
| Kick / snare | 786 / 576 | 786 / 576 |
| Closed hi-hat / open hi-hat | 375 / 310 | 375 / 310 |
| Tom 1 / Tom 2 / Tom 3 | 114 / 37 / 357 | 114 / 37 / 357 |
| Crash 1 / Crash 2 / ride | 71 / 76 / 251 | 71 / 76 / 251 |
| Files or drums where we differ | - | **0** |

- In every file my reader also found as many note-offs as note-ons and a proper end marker, which is a good sign neither reader lost its place.
- I re-ran the builder's `rig/pack_reference.py` into my own folder: the output is byte-identical to `rig/fixtures/pack-reference.json`, so the reference really is that script's output.
- `pack_reference.py` is Python, imports only standard Python parts, and shares no code with the app (which is JavaScript). The reference file holds counts, file names and fingerprints only; no note positions. No copies of the pack's MIDI files exist in the materials I was given.

**Doubts.** The builder's parser is a separate program, but its steps follow the app's own MIDI reader closely, so it is not a fully independent design. My differently built reader agreeing on every count settles that for this pack.

## 3. Commands run

```
node audit01.js                                   # 0.1
python3 build.py  (7 times, various folders and settings); sha256sum; cmp; node dist02.js   # 0.2
node robot03.js runs.json runs.jsonl              # 0.3, 81 runs; also edge.json (7), extra.json (8), pilot.json (2); node blank03.js
node snap04.js mine; node snap04.js rig; node gen04.js; node persist04.js                   # 0.4
python3 -I mycount.py "<pack>" rig/fixtures/pack-reference.json                              # 0.5
python3 -I rig/pack_reference.py "<pack>" /home/claude/review-M0-r1/ref-rerun.json; cmp      # 0.5
```

## 4. Other problems found

None of these fails a test. They are listed roughly in order of how likely they are to bite later.

1. **"115 clickable controls" leaves out the 83 chart cards.** The definition only counts buttons, links and the like. Each chart card is itself clickable (that is how you open a chart), but the way v2 wires the click is invisible to the definition. A player can click 198 things on the Lessons page, not 115. A rebuilt app could raise or lower this count just by how it wires its clicks, without the page changing for the player.
2. **"Tips average 14 words" counts the long rudiment tip once.** That 29-word tip is shown on 40 of the 83 charts. Averaged over what a player actually sees, chart by chart, the figure is 21 words.
3. **Pixel measurements depend on the test machine's font.** This machine uses the Inter font; a Mac uses its own. Page heights and "charts visible" will differ a little on the owner's Mac. Later comparisons should always be made on the same machine as the baseline. Also, `audit.js` reports the upper-middle value as the "median" when there is an even number of items (Setlist: 15 px where the true median is 14); none of the frozen numbers is affected.
4. **The README's simple scoring expectation does not hold for much of the library.** It needs notes on one pad to be more than twice the lateness apart. At 100 ms late and the chart's own tempo that rules out 38 of 83 charts, including ordinary kit charts (the fills chart gave 186 OK and 8 Miss). Slowing down fixes some, but not the 20 flam and drag rudiments, whose grace notes sit a fixed 30 to 64 ms before the main note. No expected results for these charts are recorded in the rig.
5. **v2 scoring oddities the rebuild must knowingly keep or change** (found while checking 0.3; they are v2's behaviour, not rig faults):
   - Five stroke roll, every hit 100 ms late: v2 shows 64 Perfect and 16 Miss, because each late hit lands almost exactly on the next note.
   - The basic Flam and Drag rudiments, 30 ms late, with the default volume scoring: all Perfect, but 0% right volume and 2 stars, because the soft grace-note hit is credited to the main note. (Other flam and drag rudiments I played lost 25 to 50% of their volume score the same way.)
   - Exactly on a window edge the result is a coin toss: at exactly 35 ms v2 gave 27 Perfect and 5 Good; at exactly 75 ms, 23 Good and 9 OK; at exactly 120 ms, 23 OK and 9 Miss. Later tests should stay off the exact edges.
6. **The snapshot is narrow.** It has no chart with a tempo change, no audio offset other than 0, no user chart with open hi-hat, bell or hi-hat pedal, and no chart built in the editor. The only audio is a computer-made 20-second click track in WAV form, attached to a 2-minute song; there is no MP3 or M4A, which is what a drummer would really attach. It does not include the old `drumhero.play.v1` settings entry that v2 still reads if a browser has it from version 1. Migration tests built on this snapshot will not exercise those cases.
7. **The snapshot's practice log is dated 11 November 2026.** v2's readiness figures only count the last 30 days and the "day streak" depends on today's date, so what v2 displays from this snapshot will change with the calendar (from 11 December the setlist will read "not played in the last 30 days"). Tests that compare displayed values need to allow for this.
8. **The robot is tied to v2's insides more than its notes say.** The header of `robot.js` says it uses only the MIDI input and visible controls apart from reading the note list. In fact it also calls v2's internal chart-opening function, sets the controls by script rather than by clicking, and reads v2's practice log, pad mapping, start time and latency directly. It also delivers messages only through one particular hook (`onmidimessage`). A rebuilt app must keep all of these names and that hook or the robot stops working. Related limits: the robot sends only note-on messages (no note-off, no hi-hat pedal position, no cymbal choke), so v2's pedal-based open hi-hat detection is never exercised; it switches backing drums off as a side effect (which is why the snapshot stores "off"); an unknown chart id gives an unhelpful error; a tempo outside the slider's range is silently changed (the result does report the tempo actually used).
9. **Build script fragilities.** Any stray `.js` file left in `src/` is silently built into the app; files are ordered as text, so a file named `10-...` would come before `2-...`; and if the marker line in `shell.html` is lost, the build still reports success and produces an app with no code in it (I tried each in a copy).
10. **Small inaccuracies in the README.**
    - It says paths are relative to a `source/` folder; there is none (the folder is `drumhero/`).
    - It says the 8 doubled notes in the pack are "two pitches of the same drum, for example 41 and 43, both the floor tom". By the counts, all 8 are on the snare: 4 in "Verse Ready" are two snare pitches together, and 4 in "Vibey Toms" are the same pitch twice. The reference file itself is correct.
    - `make-snapshot.js` says it uses v2 "the way a player would", but it sets the pad mapping and setlist by calling v2's internal functions. (My real Learn session produced the identical stored mapping, so the result is sound.) It also sets volume scoring to Strict and then the robot puts it back to Normal, so the snapshot holds the default there.
11. **Worth knowing for the pack-import milestone.** Every note in the pack is on MIDI channel 1, not the usual drum channel 10. And v2's importer sends pitch 52 to Crash 2, where the agreed drum assignment says ride; the pack has 160 notes on that pitch.

## 5. Limits of this review

- 0.3: 43 of the 83 built-in charts were played (plus one imported chart and an empty one); the other 40 were not. Playing took about 34 minutes, slightly over the suggested budget. I did not test the robot on a busy machine.
- Everything ran in headless Chromium on Linux with a stand-in MIDI device. I did not use Chrome on a Mac or a real drum kit, and I did not listen to any sound; the audio was checked by decoding it and by watching v2's playback position.
- The snapshot was restored into new temporary and on-disk test profiles, not into an everyday Chrome profile.
- I was given `baseline/v2/index.html` as "the frozen v2". I cannot confirm it is the same file the owner has been using.
- The audit numbers and test wording were taken from the review brief; I did not see the plan document itself.
- For the pack I verified counts only, as required, and read the 50 `.mid` files in place. I cannot tell whether those 50 files are the whole licensed pack. I did not open the PDF or anything else in the uploads folder.
- I did not read the builder's `test/` or `helper/` folders or any notes. I read the builder's `check-robot.js`, `audit.js`, `make-snapshot.js` and saved outputs only to understand the claims, and used none of their output as evidence.
