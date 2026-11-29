VERDICT: FAIL

M6 (Count-in, pause and loop), review round 12. I reviewed from nothing and did not read any earlier review.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `67eea4836d8916129fbd5d2d61efe0ffaab0fdf08718a97c09b83ed332a5b5c2` (263,617 bytes). I opened it from the file and did not rebuild it.
- Window sizes: 1280x720, 1440x800 and 1920x1080. Tests 6.1, 6.2, 6.3, 6.4, 6.5 and 6.6 ran at all three sizes. For 6.7, part B (the readout) ran at all three sizes and parts A and C ran at 1280x720 and 1920x1080. Test 6.8 ran at 1280x720, because its outcome does not depend on window size.
- Driving: my own harness. A stand-in `navigator.requestMIDIAccess` is installed before the page loads. It supports several inputs, unplugging by removal or by a "disconnected" state, and an output that logs what it is sent. The app's own "Connect kit" button is then pressed. Every pad hit is a MIDI note-on (0x99) delivered to the input's `onmidimessage` with a time stamp. I confirmed that hits arrive as MIDI: the app's MIDI log shows `note 38 vel 90 Snare` for my message.
- Evidence for clicks: every oscillator start is logged with its scheduled time. A tap on the audio destination also measures energy at 1000 and 1600 Hz in what really reaches the output.
- Network: all outside requests were refused, and none was made.

Summary: 6.1 PASS, 6.2 PASS, 6.3 PASS, 6.4 FAIL, 6.5 FAIL, 6.6 PASS, 6.7 FAIL, 6.8 FAIL. The 6.4, 6.5 and 6.7 failures are small and rare. The 6.8 failure happens every time in an ordinary setting (Settings, Latency above about 10 ms).

---

## 6.1 PASS: one-bar numbered count-in with clicks before the first note (4/4, 3/4, 6/8, 12/8)

**Reading.** Before the first bar of the run there is exactly one bar of the song's meter at the chosen tempo, counted on the song's click pulse: 4 in 4/4, 3 in 3/4, 2 dotted quarters in 6/8, 4 in 12/8. Each count is a click that is really output, with the first accented. `#countNum` shows 1..N in time with the clicks. The count-in ends at the bar line where the first note is, and no number is shown after it. The count-in clicks must sound even with the Click setting off.

**What I did.** I ran 23 cases at each of the three sizes (69 runs):
- built-in 4/4 at 100%, 60% and 130%, in Perform mode, and with Click off;
- a 4/4 section that starts at bar 5;
- 3/4 at 100% and at 40% (38 BPM), and a 3/4 later section;
- 6/8 at 100% and 130%, and a 6/8 later section;
- 12/8 at 100%, at 60% (31 BPM) and in Perform;
- imported songs: 4/4 at 240 and 312 BPM, 3/4 at 28 BPM, 6/8 at a 200 BPM dotted quarter, and 12/8 at 180;
- a song whose first note is in bar 2;
- two rudiments.

I also ran two worship-pack charts, one groove and one fill. All 50 pack charts are 4/4.

**Observed.**
- Every run had exactly N count-in clicks (4/3/2/4) spaced one beat apart, ending one beat before the bar line. The first was at 1600 Hz and the rest at 1000 Hz. The bar length matched the song's bar at the chosen tempo, from 600 ms (6/8 at a 200 BPM dotted quarter) to 7742 ms (12/8 at 31 BPM).
- The numbers 1..N appeared 20 to 35 ms after their click times, which is the next drawn frame. One exception: number 1 showed 50 ms late once at 38 BPM.
- The output tap heard the clicks; its own callbacks sometimes dropped a block.
- The first note was at the bar line in every case.
- Most click times were within 3 ms. A few single clicks were 6 to 12 ms off, which I put down to reading the AudioContext clock against `performance.now()`.
- `#countNum` is 144/162/216 px, centred, and inside the window at all sizes.

**Note.** In the Flam rudiment, the grace note of beat 1 is placed 30 ms before the bar line, inside the last count. I did not count this against the test, because a grace note leads into its beat and is not scored.

## 6.2 PASS: Space or Escape pauses within 100 ms

**Reading.** From the key event to all of the following, within 100 ms:
- the run's clock stopped;
- the pause menu shown and drawn;
- the highway frozen;
- no click, backing drum or MIDI backing note sounding later than 100 ms after the key.

I measured from the keydown time stamp, using real key presses through Playwright.

**What I did.** At each size I tested:
- mid-song, the first count-in, Perform mode, the second pass of a 6/8 loop, 3/4, and 12/8 at 31 BPM;
- with a message strip showing;
- Space after the pause icon and Resume had been used with the mouse;
- built-in backing sound on (Space and Escape), and backing sent to a MIDI output;
- a held Escape with 10 key repeats, and Escape twice.

**Observed (largest over all runs).**
- Paused 0.2 to 2.9 ms after the key; menu shown at 3.6 ms or less; first drawn frame at 15.6 ms or less.
- The highway stopped drawing in every case.
- No click energy reached the output later than 100 ms after the key. The last backing-drum sound block was 47 to 58 ms after the key.
- MIDI backing: no note-on was stamped later than the key (the latest was 20 ms before it).
- A held Escape paused once and stayed paused, with 10 repeats ignored. A second press went to Ready.

## 6.3 PASS: the pause menu offers Resume, Restart, Slower and Quit, and works with pads

**Reading.**
- The four items are shown and inside the window.
- With pads only (MIDI): Tom 1 and Tom 2 move the focus, and Snare carries out each of the four. Tom 3 (Back) leads out.
- Non-menu pads and soft hits do nothing.

**Observed at all three sizes.**
- Items: Resume, Restart, Slower, Quit. Resume has the focus on arrival. The line, the items and the legend are all in view.
- Tom 2 within the first 500 ms was ignored, as designed. After that, Tom 2 x4 moved the focus 1, 2, 3, 0 and Tom 1 moved it from 0 to 3.
- Kick, hi-hat, Crash 1, ride and Crash 2 changed nothing, and a snare at velocity 10 was ignored.
- Snare on each item:
  - Resume: the run resumed into a count-in.
  - Restart: a new run from the count-in, score 0, same 72 BPM.
  - Slower: a new run at 67 BPM (72 - 5), saved on Ready.
  - Quit: Ready.
- Tom 3 went to Ready.
- In Perform, Slower started Practice at 67.
- With the menu pads remapped (Ride down, Tom 1 select), the new pads drove the menu and the legend showed them.

**Concern.** At the 40% floor, Slower restarts at the same tempo without any message (29 BPM stayed 29).

## 6.4 FAIL: Resume rewinds to the start of the bar and counts in for one bar

**Reading (the stricter one).** Resume puts the run back to its state at the start of the bar the pause fell in: the position, the notes from that bar on un-judged, and the score and streak as they were at that bar line. It then counts in for exactly one bar. On the looser reading (position and count-in only) this test would pass.

**What I did.** I ran 14 cases at each size, plus a tempo-ladder case:
- pause mid-bar; 30 ms after a bar line; 30 ms before a bar line;
- during the first count-in; during the count-in after a resume;
- 3/4, 6/8 and 12/8; Perform;
- Resume by Space, by the Snare pad and by mouse;
- the first bar of loop pass 2; the last bar after the last note; 312 BPM;
- pass 3 of a ladder run at 130 BPM.

**Observed.**
- In every case the run went back to the right bar: for example, paused at 9977 rewound to 6667, and paused at 10050 rewound to 10000.
- A pause in a count-in counted the same bar in again.
- Exactly one bar of count-in followed: N clicks at bar - N·beat … bar - beat, the first accented, numbers 1..N, and the ladder case at the new tempo (461.5 ms beats).
- Notes from the bar were un-judged, and the score equalled the points of the notes before the bar every time. The bar was then replayed and scored once (all Perfect).
- Two runs at 1440 flagged a single click 6 to 9 ms off its beat; this is the same clock-reading jitter as in 6.1, not a rewind error.

**Failure: the streak is not put back to its bar-line value when two notes on the bar line are hit in the order opposite to the app's note list.**
- It showed up by chance in the 1920x1080 run "resume by pad": the streak after the rewind was 14, but 13 notes had been hit before the bar.
- I reproduced it on purpose with `t64s.js` (g-verse, hi-hat plus kick on the bar line):
  - kick hit 3 ms after the hi-hat: streak after Resume is 13, correct;
  - hi-hat hit 3 ms after the kick: streak after Resume is 14, wrong.
- Cause: `rewindTo` restores `g.streak` from the `sb` of the first note in list order, not from the first note that was judged.
- A real player hits chords in either order, so about half of all rewinds at a chord are off by one, or more with three-note chords. The best streak is affected the same way.
- A streak that is too high can raise the multiplier one note early, so the score after a resume can be higher than the same playing without a pause.

## 6.5 FAIL: after a resume, an attached recording is within 30 ms of the chart

**Reading.** From the bar line the resume goes back to, until the next pause or 6 s later, the recording is within 30 ms of the chart at every drawn frame where it can be heard. "Heard" means playing with volume above 0.01. It must also actually be heard.

The chart position is my own formula from the run's clock, the tempo, the section start and `audioOffset`. I read `songAudio` afresh every frame.

**What I did.** I made a hand-made 8-bar 100 BPM song (Verse and Chorus) by importing my own MIDI file. I attached a WAV click track through the app's `#audioFile` input, with offsets 0, +400 ms and -4800 ms. There were 11 cases:
- mid-song at 100%, 70% and 130%;
- a pause in bar 1, so the resume is at the top of the file, at 100% and 80%;
- a pause during the count-in;
- offset +400; negative offset with the resume at bar 3;
- the Chorus section;
- loop x2 with the resume in the first bar of pass 2;
- five pauses in a row.

The cases ran 3 times at 1280x720 and once each at 1440x800 and 1920x1080, giving 73 resumed stretches.

**Observed.**
- In 71 of the 73 stretches the largest heard offset was 27.4 ms or less, usually under 15 ms.
- The recording was heard from about 20 ms after the bar line when resuming mid-file, and about 72 to 108 ms after it when resuming at the top of the file. The recording was paused while the run was paused, every time.
- Two stretches went over 30 ms:
  - 1280x720, resume at the top of the file (100%): heard 31.3 and 31.2 ms behind for two consecutive frames (124 and 141 ms after the bar line). A 150 ms quiet stretch followed later.
  - 1920x1080, mid-song at 100%: heard 37.6 ms behind for one frame (11.8 s), then hushed for 249 ms.
- These are brief and close to the limit, but they are over the stated 30 ms while heard.

## 6.6 PASS: unplugging the kit pauses the song and shows one line asking to reconnect

**Reading.** When the kit's input leaves the device list (statechange with the port gone, or still listed with state "disconnected"), a running song pauses at once. The screen shows a single rendered line asking for the kit to be plugged in again. This holds:
- when another MIDI input is present (and that input is not adopted);
- during a count-in, when already paused, in Perform, in a loop, with a message showing, and with a recording playing.

Plugging back in clears the line and leaves the menu.

**Observed at all three sizes.**
- Paused 0.1 to 0.2 ms after the statechange.
- `#pauseLine` reads "Kit unplugged. Plug it in again." on one rendered line (heights 50/56/75 px, line count 1). It is inside the window, with the menu below it and nothing else asking.
- The same held for the "disconnected" state, during the count-in, while already paused, in Perform, in a 6/8 loop with a long message strip showing, and with a recording playing (the recording paused).
- Unplugging a second input ("IAC Driver Bus 1") did not pause. Unplugging the kit with the bus present paused, and a hit on the bus did nothing.
- Plugging back in (same id, or a new id) changed the line to "Paused" and kept the menu. The Snare pad then resumed, and hits were judged again.

**Concerns.**
- If Restart is chosen with the keyboard while the kit is still unplugged, the new run plays on with no kit and no line.
- A song started with no kit present also plays on with no line.

## 6.7 FAIL: loop repeats with no gap longer than one beat, showing the pass number and each pass's accuracy (amended: at the very top of an attached recording's file, the recording may be unheard for up to 0.4 s after a repeat)

**Reading.**
- Notes and clicks: no gap is added between passes beyond the music's own, and no click interval longer than one beat.
- Readout: the pass number and every finished pass's accuracy are shown, correct, and in view.
- Recording, section starting mid-file: no unheard stretch longer than one beat.
- Recording, section starting at the very top of the file: unheard for at most 0.4 s after each repeat. I take the amendment's 0.4 s as the limit there, which is the stricter reading. On the looser reading, the larger of one beat and 0.4 s, the case below (beat 462 ms) would pass.

**A, notes and clicks (7 runs).** Rudiment x4; 3/4 x2; 6/8 x2; 12/8 at 31 BPM x2; a later section x4; a 1-bar song at 338 BPM x8 (710 ms passes) and at 104 BPM x4.
- Each pass's notes are the previous pass's shifted by exactly one pass length (error 0.00 ms), and the first note of each pass is on the repeat.
- The largest click interval was one beat plus at most 12 ms of clock jitter.
- No count number appeared at a repeat.

**B, readout (rudiment loop x8, with 0, 1, 2 … 7 notes left out per pass, a message strip showing at the start; all three sizes).**
- `#passTag` read exactly `1/8`, `2/8 100%`, `3/8 100% 98%`, … `8/8 100% 98% 96% 95% 93% 92% 90%`. After the last pass, before Results, it read `8/8 … 89%`.
- The figures equal hits/notes rounded down.
- It is in view at every size (17.6/19.8 px), below the message strip while one shows.
- Pack groove looped 8 times: the readout was correct the same way.

**C, recording across repeats (user songs, WAV click tracks; 1280x720 three times for the top-of-file cases and twice for mid-file; 1920x1080 once for each).**
- Mid-file (Chorus at 70/100/130%, offset +400, a 1-bar song at 182 BPM with offset +400): the recording carried over every repeat with 0 ms unheard. There was one exception at 1280x720 (Chorus at 100%), where pass 5 began 168 ms unheard, within one beat (600 ms).
- Top of file (Verse from bar 1 at 70/100/130%, 2-bar song, 1 bar at 260 and 338 BPM, a Chorus whose file starts at the Chorus): unheard after a repeat was usually 54 to 118 ms, sometimes 177 to 254 ms.
- **One repeat out of about 196 measured went over 0.4 s:** 1920x1080, "top of file: Verse, 130%", pass 6 started with the recording unheard for 449 ms.

## 6.8 FAIL: tempo ladder (95% raises the next pass by 5 BPM, up to exactly 130%; amended: a deciding note so close to the repeat that its result is only known after the next pass began may have the tempo put right within 0.15 s into that pass)

**Reading.** Each pass's tempo, measured from the run's beat plan and from the clicks that sounded:
- it rises by 5 BPM after a pass at 95% or more (by the shown, rounded-down figure), and not otherwise;
- it stops exactly at 130% of the song's own tempo, with the last step smaller;
- where the deciding note lies at the repeat, the tempo of the next pass is right by 0.15 s into that pass.

**Ceiling and steps: correct in every case.** Each line gives the song's tempo, the ceiling, then the tempo of each pass.

| Song and start | Ceiling | Tempo of each pass |
|---|---|---|
| 4/4 100, from 100 | 130 | 100 105 110 115 120 125 130 130 |
| 4/4 100, from 128 | 130 | 128 130 130 130 |
| 4/4 100, from 130 | 130 | 130 130 130 |
| 4/4 100, from 40 | 130 | 40 45 50 55 |
| 3/4 96, from 96 | 124.8 | 96 101 106 111 116 121 124.8 124.8 |
| 6/8 54, from 54 | 70.2 | 54 59 64 69 70.2 70.2 70.2 70.2 |
| 12/8 60, from 60 | 78 | 60 65 70 75 78 78 78 78 |
| 200, from 230 | 260 | 230 235 … 255 260 260 |
| 40, from 30 | 52 | 30 35 40 45 50 52 52 52 |
| 92.5, from 100 | 120.25 | 100 105 110 115 120 120.25 … |
| 77, from 77 | 100.1 | 77 82 87 92 97 100.1 … |

- A rudiment from 110% climbed by 5 per pass. A pack groove from 110% climbed +5, +10, +15, then reached exactly 1.3000 times its own tempo and stayed there.
- The beats inside each pass were even.
- In the 3/4 case, two passes measured 1 to 2% low from the clicks: there are only one or two click intervals per pass there, so the clock jitter dominates. The plan was exact.
- At the 95% boundary: 20-note passes at 95/90/100/95% gave 100 105 105 110 115. A 19-note pass with one miss (94%) gave no raise.

**Deciding note at the repeat (a 20-note pass whose last note is 60 ms before the repeat).**
- In pass 1, one early miss plus the last note missed gives 90%. The raise had already been written in at the repeat, so it must be taken out.
- With Latency 0 (three runs, plus CPU slowed 4x and 6x), it was taken out 140.6 to 148 ms into the next pass. That is within 0.15 s, though barely.
- **With Settings, Play, Latency at 50 ms it was taken out 182.5 ms into the pass; at 100 ms, 243.4 ms; at 250 ms, 393.1 ms.** For that long, the pass after a 90% pass runs 5 BPM fast.
- Cause: the pass is settled at repeat + 120 ms + latency + 10 ms, plus one frame.
- Latency is an ordinary setting (range -150 to +250 ms), and the app's own calibration sets it. So the amended allowance is broken whenever the latency is more than about 10 ms. Even at 0 ms the margin is only 2 to 9 ms, so a slower frame could break it too.

---

## Concerns outside the tests

1. **Count-in in other meters** (`todd.js`; not one of the four meters in 6.1). The count is `max(2, round(pulses))` beats, so it is not one bar:

   | Meter (120 BPM) | Count-in | One bar |
   |---|---|---|
   | 7/8 | 4 counts, 2000 ms | 1750 ms |
   | 5/8 | 3 counts, 1500 ms | 1250 ms |
   | 1/4 | 2 counts, 1000 ms | 500 ms (so two bars) |

   5/4 and 2/4 are right.
2. **Recording in a loop (mid-file) was once heard well out of step.** At 1280x720, Chorus at 100%, pass 4 had a frame heard 165.7 ms behind, and pass 5 started 168 ms unheard. It did not happen in five further mid-file runs (once more 35.6 ms for two frames). Separately, in the top-of-file loops, the largest heard offset in a pass was 38.1 ms (2-bar song) and 34.2 to 35.3 ms elsewhere.
3. **Unplugged kit:** Restart while unplugged, or starting a song with no kit, plays on with no line asking for the kit (see 6.6).
4. **Slower at the 40% floor** silently restarts at the same tempo (see 6.3).
5. **A stale count number.** For one frame after Resume, `#countNum` can still hold the number it had when paused (seen in 2 of 14 resumes in one run).
6. **Flam count-in.** In the Flam rudiment, the grace note of beat 1 falls 30 ms before the bar line, inside the last count (see 6.1).
7. **Recording after a whole-song loop.** After the last pass of a whole-song loop, the recording keeps playing, heard, past the chart's end until Results appears (about 150 ms of frames measured).
8. **Click scheduling jitter.** Clicks are scheduled from `actx.currentTime`. Single clicks were sometimes 6 to 12 ms off their beat in this headless browser.
9. **My own error during the run.** I briefly ran two browsers at once by mistake. The three 1920x1080 mid-file loop cases it disturbed (my second process rewrote the WAV files, giving `ERR_UPLOAD_FILE_CHANGED`) were discarded and run again on their own. Every result in this report comes from a run with one browser.

## Scripts

All are in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r12/. Run them with `node <script> [width height] [part]`, one at a time. Logs are in `logs/`.

**Shared code**
- `lib.js`: harness (simulated MIDI with several inputs and unplugging, oscillator log, output tap, network block, in-page player and sampler, MIDI/WAV writers, import and attach helpers).
- `measure.js`: count-in measurement and checks.
- `audio.js`: offsets of the heard recording against the chart.

**By test**

| Test | Script | Arguments / notes |
|---|---|---|
| 6.1 | `t61.js` | `W H` |
| 6.2, 6.3 | `t62.js` | `W H` |
| 6.4 | `t64.js` | `W H` |
| 6.4 streak defect | `t64s.js` | |
| 6.5 | `t65.js` | `W H [repeats]` |
| 6.6 | `t66.js` | `W H` |
| 6.7 | `t67.js` | `W H a\|b\|c`; env `ONLY=<case text>`, `RUNS=n` |
| 6.7 frame detail | `t67d.js` | |
| 6.8 | `t68.js` | `W H a\|b` |
| 6.8 deciding note with latency and CPU slow-down | `t68c.js` | |
| Pack charts (count-in, loop, ladder) | `tpack.js` | reads the pack in place via `#packDir` only |
| Other meters | `todd.js` | |
| Batch of the 1440 and 1920 runs | `runall.sh` | |
