VERDICT: FAIL

# M6 round 4: Count-in, pause and loop

M6 fails on test 6.5, and on test 6.7 under the stricter reading. Tests 6.1, 6.2, 6.3, 6.4, 6.6 and 6.8 pass.

- **App tested:** `/home/claude/drumhero/dist/index.html`, sha256 `088c251d696d3b64baebd74751d2068d41aa58e5b8a9bcd3ff3630f4e26d23c6`. It was opened from the file in Chromium and not rebuilt.
- **Window sizes:** 1280 by 720, 1440 by 800 and 1920 by 1080.
  - 6.1, 6.3, 6.6 and the 6.7 readout ran at all three sizes.
  - 6.2 ran at 1280 by 720 and 1920 by 1080.
  - 6.4, 6.5, 6.8 and the 6.7 timing ran at 1280 by 720 only, because they do not depend on layout.
- **Rig:** my own stand-in for `navigator.requestMIDIAccess`, added before the page loads; the app's own "Connect kit" button is then clicked. Every pad hit is a note-on (0x99) handed to the input's `onmidimessage`. A hit sent with no handler attached did nothing, so hits do go through the MIDI path.
- **Network:** every request that was not a file, blob or data URL was refused. None was attempted.
- **Page errors:** none in any run.

## Tests

### 6.1 PASS: one-bar numbered count-in with clicks in 4/4, 3/4, 6/8 and 12/8

**Reading.** Before the first note there is exactly one bar of the song's meter at the chosen tempo. Each count has a click that really sounds and a number on screen, and the first note falls one bar after the first click. For 6/8 I accepted two counts (dotted quarters) and for 12/8 four, since the song is clicked that way; the bar length was still checked.

**What I did.** 19 cases at each of the three sizes:
- built-in 4/4, 3/4, 6/8 and 12/8 songs, at 40%, 60%, 100% and 130%;
- Practice and Perform, a section start, a loop;
- started by Snare pad and by Enter;
- imported MIDI songs: 4/4 at 200 BPM, 3/4 at 40 and at 16 BPM, 6/8 at 120 and 156, 12/8 at 33.

Also, at 1280 by 720: four songs made with New chart (3/4, 6/8, 12/8, 4/4) and three worship pack charts, including a fill in its setting.

Clicks were read from every oscillator the page started and from a level tap on what reaches the speakers. Numbers were read from `#countNum`. One MIDI hit was sent exactly on the first note to tie the clock to the judging.

**What I saw.**
- All 57 cases plus the 7 extras passed.
- Clicks: 4, 3, 2 and 4 for the four meters. The first is 1600 Hz, the rest 1000 Hz.
- First click to first note against one bar: off by at most 1.2 ms at 1280 and 1920, and 8.6 ms at 1440.
- Click spacing against one beat: off by at most 11.7 ms.
- Every click was heard at the output (peak 0.71 to 0.93).
- Numbers read 1234, 123, 12 and 1234. Each showed within 22 ms of its click, in view, at 144, 162 and 216 px for the three sizes, and cleared at the bar line.
- The hit on the first note was judged Perfect at 0.0 ms.

**Limit.** In the New chart cases my clicks on the editor grid placed no notes, so I stored two notes the way the app stores them. I did not look into whether that was my selector.

### 6.2 PASS: Space or Escape pauses within 100 ms

**Reading.** From the key event to all of: the clock stopped, the pause layer painted, the highway frozen and the sound off. All within 100 ms, in every state where a song is running.

**What I did.** 24 cases at each of 1280 by 720 and 1920 by 1080, 12 states for each key:
- the count-in, and the 300 ms before it;
- mid-song, and the busiest built-in song in Perform;
- a loop, a ladder loop, a slow 6/8;
- a message strip showing, a Listen pass;
- reduced effects with the flat highway;
- while the robot was hitting notes;
- the count-in after a resume.

Then 15 pause and resume cycles in one run with alternating keys.

**What I saw.**

| Measure | 1280 by 720 | 1920 by 1080 |
|---|---|---|
| Key to clock stopped, worst | 0.8 ms | 2.2 ms |
| Key to pause layer painted, worst | 16.2 ms | 15.6 ms |
| 15 cycles, worst | 14.4 ms | 14.2 ms |

- The highway was identical 60 ms and 460 ms after the key.
- No sound came from 100 ms after the key.
- A held Escape, and a held Space, pause once and neither quits nor resumes. A second Escape then quits to Ready.
- In the 1.2 s between the last bar line and Results, Space does nothing. I do not count that against the test, since the song is over.

### 6.3 PASS: the pause menu offers Resume, Restart, Slower and Quit, and works with pads

**Reading.** Exactly those four, visible and uncovered, and each one can be reached and carried out with simulated MIDI pad hits alone.

**What I did.** 29 checks at each size. 28 passed at every size. The 29th is a keyboard matter the test does not cover (see Concerns).

**What I saw.**
- The menu shows "Paused" and Resume, Restart, Slower, Quit, with Resume focused. All four are in view and uncovered, also with a message strip showing. The legend reads Tom 1 Left, Tom 2 Right, Snare Select, Tom 3 Quit.
- Tom 2 and Tom 1 move the focus and wrap around.
- Snare on Resume resumes.
- Snare on Restart starts again from the count-in at the same tempo with score 0.
- Snare on Slower restarts 5 BPM slower. A run at 90 restarted at 85, with click spacing of 705.8 to 706.0 ms against 705.9. Ready then shows 85.
- Snare on Quit, and Tom 3, go to Ready.
- Kick, hi-hat, ride, Crash 2, a hit at velocity 15, note-offs and a second hit 100 ms later do nothing.
- A Snare 100 ms into the pause is ignored (the 500 ms guard). One a second later resumes.
- No pad pauses or leaves a running song.
- Perform: same menu. Slower restarted a 118 BPM song at 113.
- Slower two above the floor stops at 40%.
- Paused in the count-in: the menu and pads work.
- Re-assigned menu pads drive it, and the old ones stop.
- Six pause and Snare-resume cycles all worked.

### 6.4 PASS: Resume rewinds to the start of the bar and counts in for one bar

**Reading.** After a resume the song is at the bar line of the bar the pause fell in. Everything judged from that line on is taken back, including the score. Exactly one bar of numbered clicks at the bar's tempo comes before that line. The bar is then played and scored once.

**What I did.** 18 cases, with a robot playing every note:
- 4/4 mid-bar, 30 ms after a bar line, 40 ms before one, in bar 1, and in the last bar at 130%;
- 3/4, 6/8 at 60%, an imported 6/8, 12/8;
- an imported song with a tempo map, in its 140 and its 80 BPM bars;
- loop passes, including just after a pass boundary;
- a section run, Perform;
- a pause in the first count-in, and a second pause during the resume count-in;
- resumed by Space, by Snare pad and by mouse.

I worked out the expected bar line from tempo arithmetic, not from the app.

**What I saw, in all 18.**
- The bar line matched to under 1 ms.
- The count-in had 4, 3, 2 or 4 clicks with numbers.
- First click to bar line was within 0.2 ms of one bar. Spacing was within 1 ms of the beat, including the tempo-map bars (428.6 and 750 ms).
- The first click came 291 to 298 ms after the resume.
- The score went back to exactly the sum of points before the bar line. No note at or after the line stayed judged, and none before it was lost.
- Every run ended with all notes hit once, 100%, 0 misses and 0 extra hits.
- The second pause during the resume count-in counted the same bar in again.

### 6.5 FAIL: after a resume, an attached recording is within 30 ms of the chart

**Reading.** From the bar line after a resume, whenever the recording can be heard (playing, volume above 0.01) its position is within 30 ms of the chart position, and it is not heard during the count-in. This is the builder's own definition, so it is not a harsh one.

**How it was measured.** Every frame I read `songAudio.currentTime` and compared it with a chart position I computed myself from tempo, section start and offset. That is the position the browser reports, not captured sound.

**What I did.** I made a 40 s click-track WAV and attached it through Settings, My songs, Attach audio, with a real file chooser, to imported 120 BPM songs. Offsets were set the way the app stores them.

**What passed.** 49 resumes with data:
- tempos of 100%, 97%, 95%, 80%, 60% and 130%;
- Space and Snare pad;
- from the top of the file, six times;
- a pause in the first count-in;
- offsets of +700 and -3000 ms;
- a single section; later bars of looped sections.

Worst error while heard was 20.9 ms. Mid-file it was typically 1 to 10 ms, and 14 to 20 ms from the top of the file. The recording was never heard during a count-in. It was heard from the bar line mid-file, and 58 to 110 ms after it from the top of the file.

**What failed.** A resume into the first bar of the second or a later pass of a loop: 12 of 12 tries.

| Case | Worst error while heard | Heard more than 30 ms off for |
|---|---|---|
| Section x4 at 100%, pass 2, three tries | 95, 99, 104 ms behind | 1.35 to 1.55 s |
| Section x4 at 100%, pass 3 | 96 ms | 1.37 s |
| Section x4 at 80% | 81 ms | 3.08 s |
| Section x2 at 130% | 139 ms | 0.57 s |
| Whole 4-bar song x4 at 100% | about 8 s away, then 102 ms behind | 0.2 s, then 1.8 s |

- The first run showed the same in 5 more resumes (82 to 99 ms off, still there half a second after the bar line).
- In the whole-song loop the recording plays on past the end of the looped range for about 0.2 s before it lands.
- Controls in the same runs were clean: the second bar of pass 2, and the first bar of pass 1, were 2 to 3 ms off.

**Likely cause, from the source.** During the resume count-in the recording is run in silently from the end of the section. The early jump back used at ordinary repeats needs `songT > g.audFrom`, so it does not fire. At the bar line the volume comes up with the recording a whole section away. It is then jumped while audible and steered back at no more than 5%.

### 6.6 PASS: unplugging the kit pauses the song and shows one line asking to reconnect

**Reading.** When the kit's input leaves the device list, or stays listed as disconnected, a running song pauses at once. The pause layer shows exactly one line of text besides the four actions. That line asks for the kit, sits on one visual line, in view and uncovered.

**What I did.** 15 checks at each of the three sizes, then 9 more with several devices.

**What I saw, at each size.**
- Port removed mid-song: paused 0.1 ms after the state change. The line is "Kit unplugged. Plug it in again.", one visual line at 38.4, 43.2 and 57.6 px. The clock stayed stopped and the sound was off.
- Port still listed but disconnected: the same.
- The same during the count-in, in Perform with a message strip, in a ladder loop and in a Listen pass.
- Unplugged while already paused: the line appears.
- Kit back: the line changes to "Paused" and the menu stays. Snare resumes, and the run then ends 100%, so hits are judged again.
- Five replug and unplug rounds all behaved.
- Outside a song nothing is shown.

**With three inputs and two outputs.**
- Unplugging another input does not pause.
- Unplugging the kit pauses with the line. The other input is not adopted: its Snare does nothing.
- The kit back under a new id clears the line, and its Snare resumes.
- Every input gone at once pauses with the line.
- A hand-chosen kit that does not look like a Roland behaves the same.

### 6.7 FAIL under the stricter reading: loop repeats with no gap over one beat, and shows pass number and each pass's accuracy

**Reading.** Two parts:
- (a) Nothing of the repeating section stops for longer than one beat at a repeat: the chart, the click, and the song's recording where one is attached.
- (b) The pass number and each finished pass's accuracy are on screen during play, correct and visible.

I took "gap" to include the recording because that is what a player looping a section of a song hears. If the owner means the chart only, this test passes.

**Chart and click: no gap.** Eight loop runs:
- whole song x2, sections x2 and x4 in 4/4, 3/4 and 6/8;
- an imported 180 BPM song x8 at 234 BPM, a rudiment x8;
- a pack groove at its default loop (4), a pack fill x2.

Results:
- The right number of clicks, every one a beat apart across every repeat. The largest spacing was the beat plus at most 11.6 ms.
- The first note of each pass was exactly one section length after the first note of the pass before (0 ms off).
- No count-in number and no pause between passes.

**Readout: correct and visible.**
- `#passTag` read "1/8" from the count-in on. It then stepped like "2/4 100%", "3/4 100% 88%", up to "8/8 93% 100% 87% 100% 0% 100% 81% 100%".
- It matched the hits I sent in every run, rounded down (15 of 16 reads 93%).
- The pass number changed 3 to 17 ms after the boundary. A pass's accuracy appeared 131 to 147 ms after its end.
- The last pass's figure is on screen for about 1.06 s before Results.
- It is in view at all three sizes (17.6, 19.8 and 26.4 px), and moves below a message strip.
- With eight passes the Play screen holds 15 words.

**With a recording attached: the failure.** At an ordinary repeat the recording is not heard for 183 to 217 ms, and is never heard out of step. That is under a beat even at 234 BPM (256 ms).

But at the song's own tempo (120 BPM, beat 500 ms), in 5 of 5 fresh sessions one of the first two repeats left the recording unheard for 783 to 817 ms, about 1.6 beats. It ran from roughly 95 ms before the repeat to 700 ms after. The same showed once in a longer session (800 ms on the first repeat). At 60% one repeat was 467 ms against a beat of 833 ms. At 80% and 130% all were about 217 ms.

### 6.8 PASS: tempo ladder, +5 BPM after a pass at 95% or better, up to 130%

**Reading.** As amended. After each pass at 95% or better the next pass is 5 BPM faster. The last raise is the smaller step onto the ceiling, and nothing goes above it. For "130%" I used the app's own top tempo, which Ready also uses: the whole BPM nearest to 130% of the song's tempo, or a tenth of a BPM for songs with a fractional or very slow tempo. On an exact reading (never above 1.3 times the tempo) five of the songs below go over by up to half a BPM; see the table.

**What I did.** 20 runs, with the ladder switched on by a click in Settings, Play. The tempo of every pass was measured from the spacing of the clicks that sounded, not from the app's own figure.

**Ladders seen.** Measured within 0.1 BPM of these.

| Song (own tempo) | Start | Passes measured | Top, as % of own tempo |
|---|---|---|---|
| Import, 100 | 100 | 100, 105, 110, 115, 120, 125, 130, 130 | 130.00 |
| Import, 100 | 113 | 113, 118, 123, 128, 130, 130, 130, 130 | 130.00 |
| Import, 100 | 127 | 127, 130, 130, 130 | 130.00 |
| Import, 100 | 130 | 130, 130, 130, 130 | 130.00 |
| Import, 100 | 60 | 60, 65, 70, 75 | not reached |
| Import, 200 | 232 | 232, 237, 242, 247, 252, 257, 260, 260 | 130.00 |
| Import, 24 | 24 | 24, 29, 31.2, 31.2 | 130.00 |
| rud1, 90 | 105 | 105, 110, 115, 117 | 130.00 |
| Import, 75 | 75 | 75, 80, 85, 90, 95, 98, 98, 98 | 130.67 (exact 97.5) |
| Import, 35 | 37 | 37, 42, 46, 46 | 131.43 (exact 45.5) |
| Import 6/8, 66 | 72 | 72, 77, 82, 86, 86, 86, 86, 86 | 130.30 (exact 85.8) |
| g-kicks section, 76 | 88 | 88, 93, 98, 99 | 130.26 (exact 98.8) |
| Import, 92.5 | 103 | 103, 108, 113, 118, 120.3, then 120.3 | 130.05 (exact 120.25) |
| s-128 12/8, 52 | 61 | 61, 66 | not reached (top would be 68, 130.77) |

**The 95% line.**
- A 20-note pass: 19 of 20 (95%) raised, 18 of 20 (90%) did not. Tempos were 120, 125, 125, 130.
- rud1: 60 of 64 (93.75%, shown 93%) did not raise, 61 of 64 (95.3%) did. Tempos were 100, 100, 105, 110.
- Every hit at velocity 21 still raises: accuracy is hits, not volume.

**Other cases.**
- Ladder off: 100, 100, 100.
- Loop of one pass: no raise.
- A pause and resume in pass 3: it carried on, 115 then 120.

**One detail.** The change lands about 135 ms into the new pass, once the pass before is settled. So the first beat of a raised pass is about 1 BPM slower than the rest (103.86 for the first beat of a 105 pass), and the pass as a whole runs 0.1 to 0.2 BPM under its figure.

## Concerns outside the tests

1. **Arrow keys on the pause menu.** The legend says Left and Right, but Arrow left and Arrow right do nothing there. Arrow up and down, the pads and the mouse work.
2. **Resume with the kit still unplugged.** Space resumes the song with no kit and the line goes away. The song then plays with nothing able to hit it and nothing saying why.
3. **Another device adopted as the kit.** A different MIDI device plugged in while the kit is gone is taken as the kit and the line clears. I saw this with a keyboard. The README describes it as intended.
4. **Other meters.** An imported 7/8 song gets four quarter-note counts (2000 ms for a 1750 ms bar). A 3/8 song gets two (1000 ms for 750 ms). 2/4, 5/4 and 9/8 are exact.
5. **Ladder and the log.** The practice log and Results record the starting tempo (100) for a run that climbed to 130.
6. **Count-in after a resume in a raised pass.** In the first bar of a raised pass the count-in beat was 552 ms where the tempo's beat is 545 ms.
7. **Read from the source, not run.**
   - Slower in the pause menu takes 5 off the run's starting tempo, not the tempo the ladder has reached.
   - The ladder is switched off in Warm-up runs even when the setting is on.
8. **Slower from Perform** restarts in Practice and leaves the song in Practice on Ready.
9. **Pass accuracy rounding.** It is rounded down (15 of 16 shows 93%), while Results rounds to the nearest percent. The last pass's figure is visible for about a second only.
10. **Play screen word count.** With eight passes it is at 15 words, the limit of test 4.6 as amended.
11. **Sound before a first click.** In this test browser sound ran without any click or key, so I could not judge the case where a session driven by pads alone has no count-in clicks until the first click.
12. **Scratch folder.** The folder named in the brief already held another reviewer's files from an earlier round. I did not read them and worked in a subfolder.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/r4/`. Run each from that folder with `node <script>`. Logs and JSON are in `out/`, test songs and the WAV in `songs/`.

| Script | What it covers |
|---|---|
| `lib.js` | fake MIDI, audio taps, network block, robot, MIDI writer |
| `t61.js [WxH]` | 6.1 main cases |
| `t61b.js` | 6.1 hand-made and pack songs, pads-only session |
| `t61c.js` | other meters (concern 4) |
| `t62.js [WxH]`, `t62b.js` | 6.2; held keys and the tail after the song |
| `t63.js [WxH]` | 6.3 |
| `t64.js` | 6.4 |
| `mkwav.js` | makes the click-track WAV for 6.5 |
| `t65.js`, `t65b.js` | 6.5; the failing case with its time series |
| `t66.js` | 6.6, all three sizes |
| `t67.js [WxH] [nopack]` | 6.7 timing and readout |
| `t67b.js` | 6.7 readout visibility at three sizes; screenshots `out/pass-*.png` |
| `t67c.js`, `t67d.js` | 6.7 with a recording; fresh sessions |
| `t68.js [case letters]` | 6.8 |

`t61b.js` and `t67.js` read the worship pack in place through `#packDir`. No pack file or note data was copied anywhere.
