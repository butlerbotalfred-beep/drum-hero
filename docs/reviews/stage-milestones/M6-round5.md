VERDICT: FAIL

M6 (Count-in, pause and loop), round 5, reviewed from nothing.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `05f50a2c6e8aab2ac8c42d27e7a6ecbe3d038c8909d720d0669e93a890c2eff3` (not rebuilt, not changed).
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Tests 6.1, 6.2, 6.3 and 6.6 were run at all three. Tests 6.4, 6.5, 6.8 and the timing part of 6.7 were run at 1280 by 720 only (they are clock and audio behaviour, not layout); the layout part of 6.7 was run at all three.
- Kit: my own stand-in for `navigator.requestMIDIAccess` (one input "TD-17 Reviewer", optionally a second input "IAC Bus 1", one output "EZ out"), added before the page loads; the app's own "Connect kit" button was pressed. Every pad hit was a note-on (status 0x99) handed to the handler the app itself put on the input port; I counted deliveries and checked the app was listening on that port. Runs were started with a Snare hit on Ready.
- Network: every request that was not file:, blob: or data: was refused. None was attempted. No page errors in any run.

Summary: 6.1, 6.3, 6.4, 6.6 and 6.8 pass. 6.2, 6.5 and 6.7 fail on the stricter reading; each has a looser reading under which it passes, and I say so in the entry. The 6.5 and 6.7 failures are one bug.

## The tests

### 6.1 A one-bar numbered count-in with clicks precedes the first note in 4/4, 3/4, 6/8 and 12/8 — PASS

Reading: before the first bar line of the run there is exactly one bar at the chosen tempo, with a visible number and a click on every beat the song is counted in, the first click accented, and no note before the bar line. For 6/8 I accepted two counts (dotted quarters) and for 12/8 four, because that is the beat the song's tempo is given in and version 2 did the same; a reader who wants six counts in 6/8 would fail this.

What I did: 22 runs at each of the three sizes (66 in all): rudiments and lessons in 4/4, 3/4, 6/8 and 12/8, hand-made songs in all four meters, tempos from 16 to 260 BPM, a section starting in mid-song, a loop, Perform, a long title, a song whose first note comes in bar 2. Then 8 more at 1280: four MIDI files I made and imported through the app's file input (3/4 with a tempo change, 6/8, 12/8, 4/4 at 24 BPM) and four worship pack charts (pack loaded in place through `#packDir`; 50 charts, all 4/4, 4 of them fills). I logged every oscillator the page started (clicks are 1600 Hz accented, 1000 Hz plain) and sampled `#countNum` every frame.

Numbers:
- Counts shown: 4 in 4/4, 3 in 3/4, 2 in 6/8, 4 in 12/8, always 1 upward, in all 74 runs. Example 3/4 at 96 BPM (bar 1875 ms): numbers first seen at -1844, -1227, -594 ms from the bar line; clicks scheduled at -1875.0, -1250.0, -625.0.
- Each number appeared within 34 ms of its beat (one frame plus my sampler's frame). Clicks were scheduled within 1.6 ms of the beat, with one click 11.5 ms off in one run.
- The count-in bar was the length of a bar at the chosen tempo in every run (923 ms at 260 BPM to 11429 ms at 21 BPM). First note never before the bar line.
- The number is 144 px high at 1280, 162 px at 1440, 216 px at 1080p, centred and inside the window.
- The audio context was running and the click bus was open in every run. In this browser the sound leaves the output about 31 to 40 ms after the scheduled time (output latency of the test machine, the same for every click).
- Also seen: the Listen pass has its own count-in (3 numbers, 3 clicks in 3/4) and so has the run after it; Restart and Slower start with a count-in.

### 6.2 Space or Escape pauses within 100 ms — FAIL (stricter reading)

Reading used: 100 ms after the key press the song is stopped in every respect: clock frozen, pause menu on screen, and no further sound of the song. Under the looser reading (the game stops and shows the menu) this test passes easily.

What I did: real key presses (Playwright), time taken from the key event's own time stamp to (a) `game.paused` and (b) the first frame after `#pause` became visible. 58 trials at 1280 by 720 (Space and Escape; mid-song, in the count-in, in the first 200 ms of a run, Perform, pass 2 of a loop, a message strip showing, a robot playing with built-in backing, a Listen pass, calibration, 3/4 fast, 12/8 slow), 14 each at the other two sizes. For built-in sound I tapped the app's master with an analyser; for EZdrummer backing I recorded what was sent to the MIDI output.

Numbers:
- Clock stopped 0.2 to 1.9 ms after the key. Menu painted 13.8 to 18.1 ms after the key (median 14.8) at 1280; at most 15.1 ms at 1440 and 15.2 ms at 1080p. Frame counter did not advance afterwards. A held Space or Escape pauses once (12 and 24 key repeats did nothing more).
- Built-in sound (backing, click): silent by 100 ms in every trial; the last non-silent sample was at most 0.1 ms after the key. The recording element was paused.
- Backing = EZdrummer (MIDI out): the app hands each backing note to the output up to 120 ms ahead with a future time stamp and sends nothing to take it back when the pause comes. In 7 of 24 unaimed pauses on a dense chart a backing note was stamped to sound 102.7 to 114.2 ms after the key press. With the key press aimed about 112 ms before a note, 23 of 24 pauses had a note sounding later than 100 ms, the worst 115.7 ms. Each of those notes had been sent 1.5 to 19 ms before the key press.

So with EZdrummer backing the song can still sound a drum up to about 116 ms after Space or Escape (in theory up to 120 ms plus a frame). That is over the limit by a small margin, in one backing setting, but it is the setting a user of EZdrummer plays with. With backing off or built-in the worst case is 18 ms.

### 6.3 The pause menu offers Resume, Restart, Slower and Quit, and works with pads — PASS

Reading: the menu shows those four actions; each can be reached and chosen with pad hits alone, and does what its name says.

What I did (15 checks at each size, 45 in all, all passed; 105 MIDI note-ons per run):
- Menu text is exactly Resume, Restart, Slower, Quit, with Resume focused, one line "Paused", all inside the window, 28.8 px at 1280; legend "Tom 1 Left, Tom 2 Right, Snare Select, Tom 3 Quit". Same four in Perform.
- Tom 2 steps Restart, Slower, Quit, Resume (wraps); Tom 1 steps back the other way. Two Tom 2 hits 60 ms apart move one step.
- Snare on Resume: menu gone, clock running, same run. Snare on Restart: same run from the top, score 0 (was 5000), nothing judged, in the count-in. Snare on Slower: 90 to 85 BPM (beat 705.9 ms), from the top; from a pause in a 3/4 count-in 60 to 55. Snare on Quit: Ready, no game. Tom 3 on the menu: Ready.
- A Snare 100 ms after the pause is ignored (the 500 ms guard). Kick, hi-hat, ride, both crashes and a snare at velocity 12 do nothing; score and judged notes unchanged while paused. While the song runs, Tom 3, Snare and Tom 1 neither pause nor navigate.
- Mouse click on Resume also works.

### 6.4 Resume rewinds to the start of the bar and counts in for one bar — PASS

Reading: after Resume, play starts again at the first beat of the bar the pause fell in, after one bar of numbered clicks; what was played in that bar is taken back. A pause inside a count-in counts the same bar in again.

What I did: 16 scenarios, 22 resumes, at 1280 by 720, a robot playing every note through MIDI. Bar start worked out by me from tempo and meter (from the app's beat list only for the ladder and tempo-change cases). Resumes by Snare, Space and mouse. Pauses mid-bar, 45 ms before a bar line, 12 ms after one, in bar 1, in the last bar, in the first count-in, in the count-in after a resume, in passes 2 and 3 of a loop, after a ladder raise, in Perform, 3/4 at 125, 6/8 section, 12/8, a song with a tempo change, 260 BPM with four pauses in the same bar, and after an unplug.

Numbers:
- The bar counted in was the bar of the pause in all 22 (for example pause at 5299.7 ms, 45 ms before the bar line at 5333.3: bar 2666.7; pause at 5350.0: bar 5333.3).
- Count-in length equals the bar to 0.1 ms in all 22 (923.1 ms at 260 BPM to 4444.4 ms at 54). Time from the resume input to the bar line: bar + 300 to 341 ms.
- Numbers 1 to N and N clicks (first accented) in every one, clicks within 0.3 ms of the beat (two were 8.6 and 11.5 ms off).
- Notes of the bar un-judged (0 left judged) and score back to the bar-line value in all 22 (for example 7100 at pause, 2300 after; four pauses in one bar at 260 BPM each went back to 4400).
- Every run then finished with every note hit once: 0 misses, 0 unjudged, and the score of an unbroken perfect run (for example 19900 for rud1).
- My script flagged two of these (the two pauses inside a count-in). That was my check, not the app: the digit left on screen from the paused count-in is still there for one sample (under one frame) after Resume, before the app draws its first frame. The count that follows is 1 2 3 4. See concerns.

### 6.5 After a resume, an attached recording is within 30 ms of the chart — FAIL (stricter reading)

Reading used: from the bar line after a resume the recording must be playing so that it can be heard, and whenever it is heard its position must be within 30 ms of the chart position. "Heard" is the builder's definition: playing with volume above 0.01. On position alone, ignoring whether it can be heard, this test passes in every resume I ran.

What I did: four hand-made songs with click-track WAVs I wrote, attached through the app's own Settings, My songs, "Attach audio" button and file chooser (stored sizes checked). Every frame I read `songAudio` afresh and compared `currentTime` with the chart position worked out by me from the clock, tempo, section start and audio offset (the app's own tempo segments only in the ladder case). 57 resumes measured (4 more were pauses made inside a count-in, checked only for silence during the count).

Numbers, the 51 resumes that are fine:
- Mid-song, 100%: worst 2.1 to 6.9 ms; 70%: 3.6; 130%: 8.7 and 8.8; 60% of a 60 BPM song: 3.1; 3/4 at 92.5: 4.9; 200 BPM: 7.9; Perform: 3.8; after unplug and replug: 3.4; five pauses in a row: at most 5.9; ladder loop: 5.5; offset +400 ms: 4.9; offset -1500 ms: 1.3 to 2.3. Ten more mid-song resumes at 72 to 150 BPM: at most 7.9 ms. Heard from 18 to 33 ms after the bar line (one or two frames).
- Top of the file (pause in bar 1), 13 resumes: worst 21.4 ms while heard; heard from 57 to 105 ms after the bar line. First bar of pass 2 of a looped section: 5.6 ms (mid-file), 11.3 ms (top of file).
- Never heard during a count-in. No heard frame over 30 ms in any of the 57.

The failure, 6 of 6 tries: a looped section, pause in a bar that starts between about 1.3 and 2.3 seconds before the pass ends, resume. After the count-in the recording is in position (within 0.3 to 6.8 ms) but stays at volume 0.001 for the whole bar and only comes back at the repeat.
- 120 BPM (bar 2.0 s), last bar of pass 1 of a 4-bar section, Snare: 0 of 115 frames heard, 1.9 s.
- Same with Space: 0 of 115.
- Whole song looped twice, last bar: 0 of 115.
- 150 BPM (bar 1.6 s): 0 of 91, 1.5 s.
- 3/4 at 92.5 BPM (bar 1.95 s): 0 of 112, 1.85 s.
- Controls that are fine: last bar at 100 BPM (bar 2.4 s) 138 of 139 heard; second-to-last bar at 120 BPM 210 of 211; last bar of the last pass 114 of 115.
- My first run of this (pass 3 of 4, last bar, 120 BPM) showed the same: first heard 2004 ms after the bar line.

In 4/4 that window is the last bar of every pass but the last at roughly 104 to 185 BPM, so a player who loops a section of a song with a recording and pauses in its last bar gets a count-in and then a silent bar.

### 6.6 Unplugging the kit pauses the song and shows one line asking to reconnect — PASS

Reading: when the kit's input leaves the browser's list, or stays listed as disconnected, a running song pauses at once and exactly one line on screen asks for the kit; nothing else is taken as the kit.

What I did (19 checks at each size, 57 in all, all passed):
- Port removed mid-song with a robot playing: paused in the same call (0 ms), clock stays stopped. The line is "Kit unplugged. Plug it in again.", one row high (38.4 px at 1280), inside the window, the only line on the page that mentions plugging, no message strip added. Screen text then: score, streak, section name, the line, the four actions, the legend.
- Port still listed but "disconnected", during the count-in after a resume: paused, same line.
- Unplugged while already paused by Escape: "Paused" changes to the line; it goes back to "Paused" when the kit returns.
- In the first count-in, in Perform, in pass 2 of a 6/8 loop, in 12/8, with another message strip showing: paused, one line.
- Kit back: line clears, menu stays, the app listens again, Snare resumes.
- An output going away does not pause.
- Two inputs: the other input going away or coming back does not pause and does not change the kit. Kit unplugged: pauses with the line and the other input is not listened to. Kit back under a new id: adopted, line cleared, still paused, Snare on the new port resumes.
- Space while the kit is still unplugged resumes the song (keyboard play); not counted against the test.

### 6.7 In loop mode the section repeats with no gap longer than one beat, and shows the pass number and each pass's accuracy — FAIL (stricter reading)

Reading used: across every repeat nothing of the song stops for longer than one beat: beats, notes, clicks, and an attached recording where there is one. The pass number and the accuracy of every finished pass are on screen. If the test is read as covering the chart only (notes, beats, clicks), it passes.

Chart, clicks and readout, 7 loops at 1280 plus 2 pack charts, robot leaving out a planned number of notes per pass:
- Every pass starts exactly one pass length after the one before; the scheduled gap between consecutive beats over the whole run never exceeds one beat (576.92 for a 576.9 ms beat, and so on). Sounded metronome clicks: 576.7 to 577.1 ms apart at 104 BPM over all four passes, 230.6 to 231.0 at 260 BPM, 2499.9 to 2500.2 at 24 BPM. Two runs had one click 9 to 12 ms off its beat.
- Last note of a pass to first note of the next equals the chart's own spacing in every case (576.9 ms in rud2, 115.4 ms at 260 BPM, 2500 ms in a hand-made section with rests at both ends, which is the chart's own rest).
- No count number between passes; frames keep coming over each boundary (largest frame gap 16.9 to 18.8 ms).
- Readout `#passTag`, rud2 x4 with 0, 3, 1, 0 notes left out of 32: "1/4", "2/4" 18 ms into pass 2, "2/4 100%" at 151 ms, "3/4 100% 90%", "4/4 100% 90% 96%", then "4/4 100% 90% 96% 100%" 158 ms after the end, on screen about one second before Results. 8 passes in 6/8: "8/8 100% 96% 93% 90% 87% 83% 80% 77%". Every figure equals my own count (notes hit over notes, rounded down); the pass number changes within 60 ms of the boundary and the accuracy within 400 ms.
- Pack charts open with their own default loop of 4: "4/4 100% 96% 100% 100%" and, for a fill in its setting, "4/4 98% 100% 100% 100%".
- Layout, last pass of 8, all three sizes: the readout is inside the window, overlaps nothing, 14 words on screen. Font 17.6 px at 1280, 19.8 at 1440, 26.4 at 1080p.

With a recording attached (23 loops, heard = volume above 0.01):
- Passes longer than about 2.3 s, mid-file: one frame unheard at the very start and nothing at the repeats (4-bar section at 84, 120, 156 and 200 BPM; 2-bar at 200; 3-bar at 260). Top of the file: 67 to 98 ms unheard after each repeat (0.16 of a beat at 100 to 120 BPM). Whole song at 156: 234 ms at the start (0.61 beat). One-bar loop at 200 BPM (pass 1.2 s): 184 to 217 ms unheard around each repeat, 0.72 of a 300 ms beat. All inside one beat.
- Passes between about 1.3 and 2.3 s fail, every time:
  - one bar mid-file at 120 BPM (pass 2.0 s), x4: unheard for the whole first pass, 2000 ms = 4 beats;
  - one bar mid-file at 150 BPM (1.6 s): 1600 ms = 4 beats;
  - two bars mid-file at 240 BPM (2.0 s): 2000 ms = 8 beats;
  - one bar at the top of the file at 120 BPM, x4: unheard for the first three passes, 6083 and 6100 ms (two runs) = 12 beats; heard only in the last pass;
  - one bar at the top at 150 BPM, x8: unheard for 11266 ms = 28 beats, seven of the eight passes.
  - Controls at 100 BPM (pass 2.4 s): fine, at most 98 ms.
- While heard the recording was within 26.4 ms in 22 of the 23 loops. In one run (3-bar section at 200 BPM, x4) it was 31 to 48.7 ms out for 18 frames; two repeats of a similar loop stayed within 8.1 ms.

### 6.8 Tempo ladder: a pass at 95% or better raises the next pass by 5 BPM, until the tempo reaches 130% of the song's tempo — PASS (see the note on rounding)

Reading used: "130% of the song's tempo" is the tempo the app itself calls 130%: 1.3 times the song's tempo rounded to the app's tempo unit (whole BPM; a tenth for songs kept in tenths). The Ready screen shows that same tempo as "130%" (98 BPM for a 75 BPM song reads "98 BPM · 130%"). Under an exact reading (never above 1.3 times the tempo, and landing on it) the test cannot be met with whole-BPM tempos for most songs, and the app would fail it for 6 of the 11 songs below by up to half a BPM. I flag it for the owner; I did not count it as a failure.

What I did: ladder switched on through Settings, Play, "Tempo ladder" with pads (Off to On, stored, still on after a reload with the storage marker present). 15 looped runs with the metronome on; the tempo of each pass measured by me from the sounded clicks (median click interval inside the pass), and from the pass length. Robot hits a planned share of each pass.

| Song (own tempo) | exact 130% | start | measured tempo per pass |
|---|---|---|---|
| rud2 (80) | 104 | 87 | 87, 92, 97, 102, 104, 104, 104, 104 |
| rud2 (80) | 104 | 84 | 84, 89, 94, 99, 104, 104, 104, 104 |
| rud2 (80) | 104 | 104 | 104, 104 |
| rud1 (90), passes at 95, 93, 100, 95, 100, 93, 100% | 117 | 100 | 100, 105, 105, 110, 115, 117, 117, 117 |
| s-34, 3/4 (96) | 124.8 | 113 | 113, 118, 123, 125 |
| s-68, 6/8 (54) | 70.2 | 58 | 58, 63, 68, 70 |
| s-128, 12/8 (52) | 67.6 | 66 | 66, 68 |
| hand-made (75) | 97.5 | 86 | 86, 91, 96, 98 |
| hand-made (85) | 110.5 | 104 | 104, 109, 111, 111 |
| hand-made 3/4 (92.5) | 120.25 | 108.5 | 108.5, 113.5, 118.5, 120.3 |
| hand-made (200) | 260 | 247 | 247, 252, 257, 260, 260, 260, 260, 260 |
| hand-made (35) | 45.5 | 38 | 38, 43, 46, 46 |
| hand-made (24, tenths) | 31.2 | 22.3 | 22.3, 27.3, 31.2, 31.2 |
| g-floor4 section (118), from 60% | 153.4 | 71 | 71, 76, 81, 86 |
| rud2, ladder off | | 87 | 87, 87 |

- Measured tempos equal the expected ones to within 0.02 BPM (0.15 on the 24 BPM song).
- 95% boundary on 64 notes: 61 of 64 (shown 95%) raises; 60 of 64 (shown 93%) does not. The figure shown in the readout is the figure the ladder goes by.
- The last raise is the smaller step (102 to 104, 123 to 125, 96 to 98, 257 to 260) and nothing goes above the app's ceiling afterwards.
- Against exact 130%: 104, 117, 260 and 31.2 land on it; 125 (+0.2), 68 (+0.4), 98 (+0.5), 111 (+0.5), 46 (+0.5, which is 131.4%) and 120.3 (+0.05) are above it; 70 (-0.2) is below it.
- The raise is applied about 130 ms into the next pass (when the last note of the pass before can no longer be hit), so the first beat of a raised pass is a little long: measured 90.93 BPM for the first beat of a 92 BPM pass, and the pass as a whole comes out at 91.93.

## Concerns outside the tests

1. Cause of the 6.5 and 6.7 failures, for the builder: in `frame()` (3-game.js) the block that arms the second player for a repeat (`nb - songT <= 2300 && nb - songT >= 1300`) runs in the first frame after `g.audFrom`, before the line that brings `songAudio` up from 0.001. From then on the volume line works on `audAlt`, so the heard player stays at 0.001 until the swap. At the top of the file the player swapped in is still in its start-up state, is left quiet, and is armed again at once, so pass after pass stays silent. Any check that looks only at frames where the volume is above 0.01 cannot see this.
2. EZdrummer backing and pause (6.2): nothing is sent to the output on pause. Keeping the MIDI look-ahead under 100 ms would be enough to meet the test.
3. The ladder ceiling is the rounded tempo (see 6.8). The owner should say whether up to half a BPM above exact 130% is acceptable.
4. Slower at the floor does nothing visible: at 36 BPM on a 90 BPM song it restarts at 36 with no message. Slower in Perform restarts in Practice at 5 BPM under the song's tempo (113 for 118) and sets Ready's Mode to Practice.
5. Space and Escape do nothing in the 1.2 seconds between the last bar line and Results (checked 150 ms after the last bar line).
6. On the pause menu, after the 500 ms guard every Tom 1, Tom 2, Snare and Tom 3 stroke acts. A player who is still playing when someone else presses Space can resume with a Snare or quit the run with Tom 3.
7. A pause inside a count-in leaves that count's digit visible behind the pause menu, and it is still there for one frame after Resume.
8. From the top of the file the recording is first heard 57 to 105 ms after the bar line after a resume, and 67 to 98 ms after each repeat of a top-of-file section. In step once heard.
9. The pass readout is 17.6 px at 1280 wide, much smaller than the rest of the strip. The last pass's accuracy is on screen for about one second, and Results does not list the passes.
10. A ladder run is logged at its starting tempo (87 for a run that ended at 104), and Ready keeps the starting tempo.
11. Metronome and count-in clicks are placed from `actx.currentTime`; five clicks in my runs were 8.6 to 11.6 ms off their beat. The sound in this browser is about 31 to 40 ms behind the schedule (the machine's output latency).
12. Limits of this review: a headless Chromium with no sound card and a simulated kit. Recording positions are `currentTime` of the audio element, not sound measured at a speaker. Twice a second test browser overlapped a run for a few seconds by my mistake (during the 6.6 run at 1440 and early in the main 6.5 run); I restarted the first and saw no effect in the second.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r5/ . Run from that folder, one at a time. Width and height are the first two arguments (default 1280 720). Logs are `log-*.txt`, results `out-*.json` and `out-*.jsonl`, screenshots `shot-*.png` in the same folder.

- `h.js` the harness (simulated MIDI access, hot-plug, robot, network refusal); `inst.js` in-page logging (oscillators, per-frame sampler, key times).
- `mkwav.js`, `mkmid.js` write my own click-track WAVs and MIDI files (run these first).
- 6.1: `node t61.js 1280 720` (also 1440 800, 1920 1080); `node t61b.js` (imports and pack; reads the pack in place).
- 6.2: `node t62.js 1280 720` (add `quick` as a third argument for the short set); `node t62b.js 24` (EZdrummer backing, aimed key presses).
- 6.3: `node t63.js 1280 720`.
- 6.4: `node t64.js 1280 720`; `node t64b.js` (stale digit, held keys, Listen pass, keys after the last bar).
- 6.5: `node t65.js 1280 720 main`, then `top`, `mid`, `last` in place of `main` (`last` is the failing case).
- 6.6: `node t66.js 1280 720`.
- 6.7: `node t67.js 1280 720` (add `pack` for the pack charts, `layout` for the layout check only); `node t67b.js` and `node t67c.js` (recording across repeats; `t67c.js` has the failing cases; in `t67b.js` three case names say "one-bar" where the section is three bars long).
- 6.8: `node t68.js 1280 720 a`, then `b`; `node t69.js` (what Ready calls the ceiling; the setting after a reload).
