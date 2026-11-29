VERDICT: FAIL

M6 (Count-in, pause and loop), round 7. Tests 6.5 and 6.7 fail; 6.1, 6.2, 6.3, 6.4, 6.6 and 6.8 pass. Both failures concern an attached recording in loop mode.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `703ad8ef6dc506b806beae43818176289eff61b4ee2f1cfb3c362cf37857c859` (not rebuilt, not changed).
- Window sizes: 1280 by 720 (every check), 1440 by 800 and 1920 by 1080 (a shorter set of each test except 6.5, 6.7's recording part and 6.8, which do not depend on the window).
- Method: my own Playwright scripts, headless Chromium, one browser at a time, the app opened from the file. A stand-in for `navigator.requestMIDIAccess` is installed before the page loads and the app's own "Connect kit" button is pressed. Every pad hit is a MIDI note-on (0x99) delivered to the handler the app put on the input, and my stand-in logs each delivery. Outside requests were refused by a route on the browser context: none was attempted in any run, and no page error or console error occurred in any run.
- Sound was measured two ways: every oscillator the app starts (its clicks are 1600 Hz and 1000 Hz) with the time it is scheduled for, and a tap on what reaches the audio output (peak level per 256-sample block).
- The recording was sampled about every 4 ms: `songAudio` read afresh each time (paused, volume, currentTime, seeking) against the game clock. "Heard" means not paused, not seeking, volume above 0.01.
- I ran none of the builder's check scripts.

## 6.1 A one-bar numbered count-in with clicks precedes the first note in 4/4, 3/4, 6/8 and 12/8 — PASS

Reading used: before the first note is due there is exactly one bar of the song's meter at the tempo being played; a number is on screen for each beat of that bar, counting up from 1; each beat has a click that really sounds. For 6/8 I accepted two counts (the two dotted-quarter beats, which is what the song's own metronome and tempo use) and for 12/8 four. A reading that wants six and twelve numbers would fail; I do not think that reading is the reasonable one, but the owner should know which was built.

What I did: 41 runs. For each I sampled the count number every frame, logged every click, and had my robot play the first notes at the moment the count-in ended.

| Case | Counts seen | Clicks | Bar measured against bar expected |
|---|---|---|---|
| Built-in 4/4 (g-verse, 72 BPM) | 1 2 3 4 | 4, first accented | clicks at -3333, -2500, -1667, -833 ms before the first note; expected bar 3333.3 ms |
| Built-in 3/4 (s-34, 96) | 1 2 3 | 3 | -1875, -1250, -625; expected 1875.0 |
| Built-in 6/8 (s-68, 54) | 1 2 | 2 | -2222, -1111; expected 2222.2 |
| Built-in 12/8 (s-128, 52) | 1 2 3 4 | 4 | -4615, -3461, -2308, -1154; expected 4615.4 |

- The same held for: 60%, 130% and 40% tempo; Click setting off (count-in clicks still sound); backing off; Perform in all four meters; a section that starts mid-song (3/4, 6/8, 4/4), with and without loop; hand-made songs in 3/4, 6/8, 12/8; a 40 BPM song at 16 BPM and a 260 BPM song at 338; MIDI files I wrote and imported in all four meters; a run started with Enter instead of the snare pad; two pack charts and a pack fill (all 50 pack charts are 4/4).
- The first three notes were judged "perfect" at 0.0 ms in every run, so the first note falls exactly where the count-in ends.
- The number is drawn at 144 px (1280), 162 px (1440), 216 px (1920), inside the window, and appeared within 35 ms of its click. It is cleared within 35 ms of the first note.
- Every click reached the output (peak 0.55 to 0.93 of full scale in the tap).
- Click timing: of 135 count-in clicks, all but four were within 1.5 ms of the beat. The four: 5.7, 8.6 and 11.5 ms early, and 19.3 ms late (the last was the first click of the first song after loading the page at 1920 by 1080). I do not count this against the test; see concerns.

## 6.2 Space or Escape pauses within 100 ms — PASS

Reading used: from the key event to all three of these: the pause menu on screen, the song clock stopped (nothing more judged, picture frozen), and no sound from the run. All within 100 ms.

What I did: 68 real key presses (34 Space, 34 Escape) through Playwright's keyboard.

- States covered: mid-song in Practice, during the count-in, in a x4 loop, in Perform, with a message strip showing, a dense song at 130%, a slow 12/8 song at 40%, a Listen pass, backing drums sent to a MIDI output; at all three sizes.
- Pause menu shown: 0.3 to 3.6 ms after the key event in every case.
- Last audible block of sound after the key: 0 to 23.8 ms (worst case at 1920 by 1080).
- 400 ms later: still paused, no further note judged, score unchanged, canvas image identical.
- MIDI-out backing: no note-on stamped more than 100 ms after the key (only 0 to 2 note-ons fell in each of those windows, so this part is thinly sampled).
- A held Escape (20 auto-repeats) pauses once and does not quit. Space on the menu resumes. Escape twice leaves to Ready.
- Not a pause: in the 1.2 s between the end of the last bar and Results, neither key does anything (2 presses, Results arrived as normal). The song is over by then, so I do not count it.

## 6.3 The pause menu offers Resume, Restart, Slower and Quit, and works with pads — PASS

Reading used: the four actions are on screen inside the window, and each can be reached and chosen with the default menu pads sent as MIDI.

- The menu reads "Paused / Resume / Restart / Slower / Quit" at all three sizes, all four inside the window, focus on Resume. The legend reads "Tom 1 Left, Tom 2 Right, Snare Select, Tom 3 Quit".
- Tom 2 four times then Tom 1 twice moved the focus Restart, Slower, Quit, Resume, Quit, Slower (wraps both ways).
- Snare on Resume: menu gone, count-in to the bar.
- Snare on Restart: same tempo, score 1700 back to 0, clock back in the first count-in, nothing judged.
- Snare on Slower: restarted at 85 from 90 BPM; Ready then shows 85. In Perform, Slower restarts at 113 from 118 and turns the run and Ready to Practice.
- Snare on Quit, and Tom 3 anywhere on the menu: Ready screen.
- Kick, hi-hat, ride, crash 2, crash 1 and hits softer than 20 change nothing. Drum hits while paused are not judged.
- Also works when paused in the count-in, in a x4 section loop, in the calibration run (Quit leads back to Settings), after the kit is plugged back in, and with the menu pads moved to other pads.
- 169 note-ons were delivered in the 1280 run of this script.
- Slower at the floor: 26 goes to 24 (40% of 60); at 24 it restarts at 24.
- One thing a player could trip on, not counted as a failure: pad hits are ignored for 0.5 s after the pause, and each menu-pad hit inside that time extends it by 0.6 s. Tapping the snare every 400 ms from the moment of the pause was never accepted in 10 taps (4 s). A single hit 0.8 s after the pause works.

## 6.4 Resume rewinds to the start of the bar and counts in for one bar — PASS

Reading used: after Resume the song is at the start of the bar the pause fell in (my own bar arithmetic: bar length = beats times 60000 / tempo), everything judged from that bar line on is taken back, and exactly one bar of numbered clicks precedes it.

What I did: 22 resumes at 1280 and one each at the other sizes, resumed by Space, by the Snare pad and by a click.

- The bar line counted in to matched my own figure to 0.1 ms in every case. Examples: paused at 5235 ms in a 2051.3 ms bar, resumed to 4102.6; 25 ms after a bar line, resumed to that line; 25 ms before a bar line, resumed to the line before.
- Count-in after the resume: 4, 3, 2, 4 numbers and clicks for 4/4, 3/4, 6/8, 12/8, first click accented, clicks within 0.3 ms of the beats, bar length exact.
- Score went back to exactly the sum of the points earned before the bar line (for example 10700 to 7100), with no note from the bar on still judged.
- Played on to the end by the robot: every note hit once (64 of 64, 256 of 256 and so on), and the number of accented bar clicks after the count-in equalled the bars left.
- Covered: built-in, hand-made and imported songs in all four meters; 338 BPM and 24 BPM; Perform; a section loop; pass 3 of a x4 loop; 60 ms into pass 2; the last bar; a 5 s pause.
- A pause in the first count-in counts bar 1 in again. A pause 0.7 s into the count-in after a resume counts the same bar in again (not a bar further back). A third pause in the same bar still returns to that bar.

## 6.5 After a resume, an attached recording is within 30 ms of the chart — FAIL

Reading used: from the bar line a resume counts in to, for as long as the run goes on, the recording that is heard is within 30 ms of where the chart is. The narrower reading (only the first second or so after the bar line) fails too, in the same case.

What passed: 33 resumes with no tempo ladder and passes of 1.2 s or longer, measured for 3.4 s after the bar line.

- Worst offset while heard: 22.2 ms. Mid-file resumes were typically within 10 ms.
- Covered: 100%, 60%, 80%, 97%, 101%, 115% and 130% tempo; resume into bar 1 (the top of the file) and mid-file; recording offset +350 ms and -700 ms; Perform; a single section; the first bar of a later loop pass; two resumes in one run; a second pause inside the resume count-in; a 6 s pause; resume by pad; songs at 90, 120 and 200 BPM.
- Both players were stopped during every pause, and the recording was never heard during a count-in.
- Into bar 1 the recording comes in 49 to 92 ms after the bar line (unheard until then).

What failed: a resume inside a loop with the tempo ladder on, where a pass is shorter than about 2.4 s.

| Run | Offset of the recording when each note is due, after the resume |
|---|---|
| 100 BPM song, one-bar section x8, ladder on, all notes played, paused in pass 3 | -17, -48, -71 ms in the bar resumed into; then 1, -22, -41, -66; then -96 to -200 ms in every later pass |
| Same, paused in pass 2 | 8, -14, -43, -72 in the bar resumed into; reaching -203 ms later |
| Same, ladder off | within 6 ms at every note, to the end |
| 200 BPM song at 120, one-bar section x8 (2 s passes), ladder on | -43 ms in the pass resumed into, -78 to -85 ms later |
| 120 BPM song, two-bar section x4 from 110 (4 s passes), ladder on | within 28 ms: passes |

- The per-note figures are my own sum that uses no formula of the app's (these songs have a note on every beat, so when note j of a pass is due the recording should be at beat j of the section). The README's formula gives the same picture: -103 ms in the pass resumed into, -204 to -218 ms worst.
- The same offsets are there in that kind of run with no pause at all (up to -252 ms), so the cause is the ladder, not the resume. But a resume does not put it right: the recording is out by more than 30 ms within about 1.2 s of the bar line.
- What I saw, as a pointer for the builder: in these short passes the second player's run-in for the next repeat starts before the tempo raise is applied (about 130 ms into the pass). The player being heard keeps the previous pass's speed for the whole pass (it drifts about 25 ms a beat), and the change-over to the second player happens at the old boundary, about 100 ms after the notes have started again.

A second, smaller case, with no ladder: a 260 BPM song, one-bar section x8 at 100% (0.92 s passes). After a resume in pass 3 the recording sat at -34 ms for the whole of pass 6 (the other passes were within 24 ms; a second such run stayed within 20 ms). Without a pause the same loop shows 30 to 41 ms near 12 of 21 repeats.

## 6.6 Unplugging the kit pauses the song and shows one line asking to reconnect — PASS

Reading used: the kit's MIDI input leaves the browser's list (or stays listed as "disconnected"), a statechange is fired, and within 100 ms the song is paused and silent, with exactly one line of text asking for the kit, drawn on a single visual line, and no second message anywhere.

- 18 unplugs of the kit during a song. The pause menu appeared 0.3 to 0.9 ms after the statechange; the last sound was 0 to 12 ms after.
- The line reads "Kit unplugged. Plug it in again." on one visual line, inside the window, at 38.4, 43.2 and 57.6 px for the three sizes. The whole overlay is that line plus the four actions. No message strip was added.
- Covered: port removed and port flagged disconnected; mid-song, in the count-in, in Perform, in a x4 loop, in a Listen pass, with a message strip already showing, and when already paused with Space (the line changes to the unplug line).
- Plugging in again: the line becomes "Paused", the menu stays, and the pads work again (Tom 2 moves, Snare resumes). A kit that comes back under a new id is taken up the same way.
- Three inputs (kit, an IAC bus, a keyboard) in either order, and two outputs: the app took the kit as the kit; unplugging the keyboard did not pause the song; unplugging the kit paused it; a snare note on the IAC bus was not accepted while the kit was gone.
- Observations, not failures: Space (or a click) resumes while the kit is still unplugged, and the song then runs with no kit. An unplug in the 1.2 s after the last bar shows nothing.

## 6.7 Loop mode: no gap longer than one beat, pass number and each pass's accuracy shown; at the very top of a recording's file, unheard for up to 0.4 s after a repeat (as amended 18 November 2026) — FAIL

Reading used:
- (a) The chart itself repeats with no rest.
- (b) During play the screen shows the pass being played, the number of passes, and the accuracy of every finished pass.
- (c) With a recording attached, the recording is never unheard for longer than one beat around a repeat; where the section starts at position 0 of the file, the unheard stretch at a repeat may be up to 0.4 s and the recording must be heard again by 0.4 s after the repeat.

(a) PASS. In 12 loops the longest space between metronome clicks over a whole run was the beat plus at most 12 ms (for example 585.6 ms on a 576.9 ms beat, which is the click jitter described under concerns). Pass start to pass start was exactly the section length every time (9231, 9231, 9231 ms and so on). The first note of each pass follows the last of the one before by no more than a beat, except in a pack fill whose own last bar is mostly rests.

(b) PASS at all three sizes.
- Example (32-note rudiment x4, my robot playing 32, 30, 16 and 31 notes): the readout went "1/4", "2/4", "2/4 100%", "3/4 100%", "3/4 100% 93%", "4/4 100% 93%", "4/4 100% 93% 50%", "4/4 100% 93% 50% 96%".
- The pass number changes within 30 ms of the boundary. The finished pass's figure appears about 130 ms later, once its last note can no longer be hit. Figures are rounded down and matched my own count in every run (30/32 = 93, 19/24 = 79, 55/64 = 85, 16/48 = 33, 0%).
- Checked on a x8 loop (all seven, then eight, figures on one line, 17.6 px, inside the window, at most 14 words on screen), section loops, 3/4 and 6/8, a 338 BPM one-bar loop, a hand-made song with a long title, a pack chart (opens with loop 4) and a pack fill.
- The last pass's figure is on screen for about 1 s before Results. Results does not list the passes.

(c) Mid-file: PASS on the gap. In about 190 repeats (tempos 60% to 130%, passes from 0.71 s to 6.7 s, ladder on and off, recording offset +350 ms) the recording was never unheard at a repeat at all: 0 ms every time.

(c) At the very top of the file: FAIL. About 380 repeats measured.

| | Result |
|---|---|
| Usual unheard stretch at a repeat | 50 to 110 ms |
| With a corrective jump | 200 to 340 ms, seen in roughly one repeat in 15 |
| Over the limit | 3 repeats |

The three over the limit:
1. 200 BPM song at 260 (0.92 s passes), ladder off: unheard from 90 ms before the repeat to 399 ms after it, 489 ms in one stretch. In that run the first start had also come in late (first heard 374 ms after the first bar line).
2. 100 BPM song, one-bar section, ladder on: unheard from 9 ms before the repeat to 407 ms after it (416 ms).
3. Same kind of run: the old player ran on for 100 ms past the repeat, then nothing was heard until 492 ms after the repeat (392 ms).

- Two more repeats came close (385 and 392 ms).
- Reading the amended sentence as leniently as it allows (count only the unheard time after the instant of the repeat), the figures are 399, 407 and 392 ms, so one repeat is still over, by 7 ms against a 4 ms sampling step.
- This is a thin failure: about 1 repeat in 130, and by tens of milliseconds. It is over the number the owner set on 18 November, so I report it as a fail; the owner may see it differently.
- With the ladder on and one-bar passes the old player was heard 60 to 100 ms past the repeat at most repeats, mid-file and at the top (it is playing the next section's start while the notes have begun again). That is the 6.5 defect seen from this side.

## 6.8 Tempo ladder: a pass at 95% or better raises the next pass by 5 BPM, until 130% of the song's tempo, the last raise being the smaller step (as amended 17 November 2026) — PASS

Reading used: the tempo of each pass, measured from the spacing of the metronome clicks actually scheduled, follows: +5 BPM after a pass at 95% or better, no change otherwise, and never past the ceiling, with a smaller last step. "130%" is taken at the app's own tempo step (whole BPM, or a tenth for a song whose tempo is not whole), which is the same ceiling Ready offers and labels 130%. See the note below: under an exact reading this test fails for many songs by up to half a BPM.

What I did: 19 runs, tempo of each pass from the clicks (and cross-checked against the run's beat times).

| Song (own tempo), start | Tempo of each pass (BPM) |
|---|---|
| 100, one-bar section x8 from 100 | 100, 105, 110, 115, 120, 125, 130, 130 |
| 100, x4 from 118 | 118, 123, 128, 130 |
| 100, x2 from 130 | 130, 130 |
| 100, 20 notes a pass: 19, 18, 20, 19, 0, 20 hit (95, 90, 100, 95, 0, 100%) | 100, 105, 105, 110, 115, 115 |
| 100, 17 notes a pass: 16, 17, 16, 17 hit (94, 100, 94, 100%) | 100, 100, 105, 105 |
| 100, ladder off | 100, 100, 100, 100 |
| 40, x4 from 44 | 44, 49, 52, 52 |
| 260, x4 from 325 | 325, 330, 335, 338 |
| Built-in 80, x4 from 95 | 95, 100, 104, 104 |
| Built-in 80, x8 from 48, pass 3 at 31% | 48, 53, 58, 58, 63, 68, 73, 78 |
| Built-in 6/8 at 54, x4 from 62 | 62, 67, 70, 70 |
| Built-in 3/4 at 96, section x4 from 116 | 116, 121, 125, 125 |
| Pack chart at 107, x4 from 131 | 131, 136, 139, 139 |
| 92.5, x4 from 110 | 110, 115, 120, 120.3 |
| 75, x4 from 85 | 85, 90, 95, 98 |
| 85, x4 from 100 | 100, 105, 110, 111 |
| 95, x4 from 112 | 112, 117, 122, 124 |
| 63, x4 from 70 | 70, 75, 80, 82 |

- The 95% line is exact: 19 of 20 raises, 16 of 17 (shown as 94%) does not.
- A pause and resume in pass 2 did not disturb the sequence (110, 115, 120, 125 by the run's beat times).
- The setting is the Tempo ladder row in Settings, Play; set by a click there, it was still on after a reload (storage marker present on the first reload).
- The ceiling to half a BPM: where 1.3 times the song's tempo is not a whole number the app rounds to the nearest whole BPM. So a 75 BPM song tops out at 98 (exact 130% is 97.5), 85 at 111 (110.5), 95 at 124 (123.5), 96 at 125 (124.8), 63 at 82 (81.9), 92.5 at 120.3 (120.25). Others stop just short: 54 at 70 (70.2), 107 at 139 (139.1). If "130% and no further" is meant exactly, this test fails for such songs by at most 0.5 BPM (0.7 of a percent). I judged that nearest-BPM is what "lands on 130%" means in an app whose tempos are whole BPM, and I flag it for the owner to confirm.
- The raise is applied about 130 ms into the next pass, so that pass's first beat is a few ms long (578 ms against 571 at 105 BPM); the rest of the pass is at the new tempo.

## Concerns outside the tests

1. Recording with the tempo ladder and short passes (the cause of the 6.5 failure). With passes under about 2.4 s the recording plays a tempo step behind for the whole pass and reaches 100 to 250 ms behind the chart, pause or no pause. It affects exactly the case the ladder is for: looping one hard bar with the song's recording attached.
2. Recording in very short passes without the ladder. A 0.92 s pass at 260 BPM mid-file showed 30 to 41 ms offsets near 12 of 21 repeats. Passes of 1.2 s and longer stayed within 22 ms.
3. First start at the top of the file. The recording is first heard 50 to 100 ms after the first bar line, and twice 241 and 374 ms after. No test covers the first start.
4. Click timing. The app turns a clock time into an audio time at the moment it schedules a click. In this test browser that put 4 of 135 count-in clicks 6 to 19 ms off the beat, and metronome clicks up to 12 ms off. Real audio hardware may behave better; worth a listen at the kit.
5. Pause menu lock. A player who keeps tapping a menu pad from the moment of the pause is never let in (each tap adds 0.6 s). Stopping for a second cures it, but nothing on screen says so.
6. Resume with the kit still unplugged. Space or a click resumes while "Kit unplugged" is showing, and the song then runs with no kit.
7. The 1.2 s after the last bar. Space, Escape and an unplug do nothing there.
8. Ladder bookkeeping. Ready and the run log keep the starting tempo of a ladder run (a run that climbed from 100 to 130 is logged as 100). Per-pass accuracy is not on Results.
9. 6/8 counts two and 12/8 counts four (dotted-quarter beats), not six and twelve.
10. Not covered by me: songs with a tempo map (tempo changes inside the song), songs under 30 BPM, a real kit and real audio output, and browsers other than this Chromium.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/ . Run from any directory with `node <path>`. Each writes an `out-*.txt` beside itself; screenshots are in `shots/`.

| Script | What it does | How to run |
|---|---|---|
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/lib.js | Harness: simulated MIDI (several ports, unplug and replug), click log, output tap, network block, robot | used by the others |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/aud.js | Sampling of the recording against the clock | used by t65, t65b, t67, t67b |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/mk.js and mk2.js | Make my test songs (chart JSON, MIDI) and click-track WAVs in `fx/` | `node mk.js; node mk2.js` first |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t61.js | 6.1 | `node t61.js 1280 720`, `node t61.js 1440 800`, `node t61.js 1920 1080`, `node t61.js 1280 720 pack` |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t62.js | 6.2 | `node t62.js 1280 720`; `node t62.js 1440 800 quick` |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t63.js | 6.3 | `node t63.js 1280 720` (and the other sizes) |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t64.js | 6.4 | `node t64.js 1280 720` (and the other sizes) |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t65.js | 6.5, the 33 resumes that pass | `node t65.js` |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t65b.js | 6.5 inside loops, to the end of the run (shows the failure) | `node t65b.js`; `node t65b.js short` for the three key runs |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t66.js | 6.6 | `node t66.js 1280 720` (and the other sizes) |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t67.js | 6.7: the repeat, pass number and accuracy; first pass over the recording | `node t67.js chart 1280 720`; `node t67.js rec` |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t67b.js | 6.7: every unheard stretch at every repeat | `node t67b.js top`, `node t67b.js ladder`, `node t67b.js mid` |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/t68.js | 6.8 | `node t68.js` |
| /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r7/tmisc.js | Count number on screen at each size; ladder setting over a reload | `node tmisc.js` |

Notes on the saved outputs:
- `out-t61-1280.txt` and `out-t61-1920-run1.txt` each carry one "BAD" line. Those are the 8.6 ms and 19.3 ms click-timing cases described under 6.1; I had set a 5 ms tolerance, later 15 ms.
- `out-t67-chart-1280.txt` marks every line "BAD" because of two faults in my own check (it did not expect the pass number to change 130 ms before the accuracy appears, and it tested "not covered" with a call that ignores the readout). The figures in those lines are the ones reported above, and the 1440 and 1920 outputs were made after the fix.
- `out-t64-1280.txt` has two "BAD" lines where my sampler caught the number left over from before the pause; the bar line, counts and clicks in those lines are right.
- `out-t68.txt` has one "BAD" line: the click-based tempo is not valid across a pause; the run's beat times in that line are right.
- The 489 ms repeat is in `out-t67-rec.txt`; the 416 ms repeat is in `out-t67b-ladder-run1.txt`.
- The worship pack was read in place by the app only. None of its files or notes are in my folder, scripts or this report.
