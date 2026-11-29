VERDICT: FAIL

M6 (count-in, pause and loop), review round 9, independent reviewer.

App tested: /home/claude/drumhero/dist/index.html, sha256 153aeca9c9881801b75a5e74af297a5200299a8a6a215836a1475ecf0adcd80a (263488 bytes, not rebuilt). It was opened from the file in Playwright's Chromium, with every non-file request refused (0 were attempted) and window.open stubbed.
Window sizes: 1280x720, 1440x800 and 1920x1080. Every test was run at all three sizes, except the recording-over-repeats part of 6.7 and all of 6.8, which ran at 1280x720 only (they are timing tests, not layout tests).

Seven of the eight tests pass. 6.8 fails on its ceiling: for songs whose 130% is not a whole BPM, the ladder goes past 130%.

Harness: a stand-in navigator.requestMIDIAccess with a kit input "Rev TD-17", an optional second input "IAC Bus 1" and one output. The kit is connected with the app's own "Connect kit" button. Every hit and menu pad is a MIDI note-on (0x99) delivered to the input's onmidimessage with a timestamp. I confirmed that hits arrive this way: a kick at velocity 77 showed up in the app's MIDI log as "note 36 vel 77". Clicks were measured by wrapping OscillatorNode.prototype.start, which gives each click's scheduled time in performance.now() terms. That is independent of the app's own figures. Hand-made songs went in through the app's Import chart input (#chartFile), imported songs through Import MIDI (#midiFile, files I generated with 12/8 and 3/4 time signatures), and the worship pack through #packDir (50 charts, all 4/4, kept only in the throwaway profile). Recordings were WAV click tracks written by my script and attached through #audioFile, the app's Attach audio input.

## 6.1 PASS: one-bar numbered count-in with clicks before the first note in 4/4, 3/4, 6/8, 12/8
Reading used (the stricter one): the count-in lasts exactly one bar of the song at the chosen tempo. It has one click per beat, with the first click accented. The visible number runs 1..N, one number per beat. The count-in ends on the first bar line, and no note is scheduled before it.
What I did: 20 cases at each of the three sizes: rud1 (4/4) at 100%, 40% and 130%; s-34 (3/4); s-68 (6/8), including Perform mode; the s-68k pickup lesson; rud20 (a flam); a hand-made 12/8 song at 60 BPM and at 130%; an imported MIDI 12/8 song (66 dotted-quarter BPM); an imported MIDI 3/4 song; a hand-made 6/8 song at 30 BPM and at 12 BPM (40%); a hand-made 4/4 song at 260 and 338 BPM; a hand-made 3/4 song at 220; a later section (Chorus); a loop; and a worship pack chart (107 BPM).
Numbers seen: 4/4 gave 4 clicks (1600/1000/1000/1000 Hz). 3/4 gave 3 clicks, 6/8 gave 2 (dotted quarters) and 12/8 gave 4. Clicks fell at exactly -bar, -bar+beat and so on, for example 4/4 at 90: -2665, -2000, -1333, -666 ms against a 2666.7 ms bar; 12/8 at 60: -4000, -3000, -2000, -1000. Numbers "1234", "123" or "12" appeared within 3 to 16 ms of each click. Every case at every size passed, and no note fell before the bar line.
The one exception: rud20's flam grace note sounds 30 ms before the bar line, inside the count-in's last beat. That is how the chart is written, and its main note is on the bar line, so I did not count it against the test.

## 6.2 PASS: Space or Escape pauses within 100 ms
Reading used: from the key event's own timestamp to (a) the clock stopping and (b) the pause menu being shown and painted (the next animation frame) must be 100 ms or less. The run's scheduled sound must be muted too.
What I did: 10 situations, 3 times each, at each size (90 pauses in all): Space and Escape mid-song; Space and Escape during the count-in; Perform mode; a loop; a message strip showing; a song at 260 BPM with built-in backing; a 6/8 song at 30 BPM; and backing plus metronome.
Numbers seen: the clock stopped 0.1 to 1.4 ms after the key, and the menu was shown 0.6 to 1.9 ms after it. The worst painted time was 16.3 ms (1280), 16.5 ms (1440) and 17.0 ms (1920). The run's audio buses were muted every time, and the line read "Paused". A held Escape (auto-repeat) stayed paused on Play and did not quit. Space resumed.

## 6.3 PASS: the pause menu offers Resume, Restart, Slower and Quit, and works with pads
Reading used: the four actions are shown and in view. Tom 1 and Tom 2 move, Snare selects, and Tom 3 backs out, all through MIDI. Each action does what its name says.
Numbers seen (identical at all three sizes):
- Actions shown: Resume, Restart, Slower, Quit, all inside the window. The legend reads "Tom 1 Left, Tom 2 Right, Snare Select, Tom 3 Quit".
- Focus starts on Resume. A Tom 2 hit about 60 ms into the pause was ignored (the 500 ms lock).
- Tom 2 moved Resume, Restart, Slower, Quit and back to Resume; Tom 1 moved back up. Kick, hi-hat, ride, Crash 2 and Crash 1 changed nothing, and no note was judged while paused.
- Snare on Resume resumed. Snare on Restart started a new run (score 0, count-in again, same 90 BPM).
- Snare on Slower started a new run at 85 BPM (from 90), and Ready's tempo became 85.
- Snare on Quit, and Tom 3, both went to Ready.
- Keyboard (ArrowDown) and mouse (clicking Resume) also worked.

## 6.4 PASS: Resume rewinds to the start of the bar and counts in for one bar
Reading used: after Resume, play restarts from the bar line of the bar the pause fell in (or the bar being counted in), after a full one-bar numbered, clicked count-in. Everything judged from that bar on is taken back.
What I did: 21 resume cases at 1280 and again at 1920:
- bar 3; the first bar; during the first count-in; 20 ms after a bar line; 30 ms before a bar line
- 60%, 80% and 130% tempo; a later section
- the first bar of pass 2 of a loop; the middle of pass 3
- a mid-file loop section
- recording offsets of -600 and +1200 ms
- a 5-second pause; four repeated pauses in one session
- 3/4 and 6/8 songs
Every note was played by MIDI before and after each pause.
Numbers seen: every rewind landed on the expected bar line, for example a pause at 5768 ms rewound to 4800, and one at 7177 ms rewound to 4800. Count-ins lasted exactly one bar (2400 ms at 100 BPM, 1846 at 130 BPM, 1875 in 3/4 with 3 clicks, 2222 in 6/8 with 2 clicks), with numbers 1..N. The score went back to its value at the bar line (for example 4100 to 2700). Every later note was hit again, with 0 misses.
Two cases were first flagged by my own script and both were faults in the script, not the app: a default value for a rewind to bar 0, and the count number "3" left from the pause being read as part of the new count.

## 6.5 PASS: after a resume, an attached recording is within 30 ms of the chart
Reading used: every animation frame while the recording is heard (element playing with volume above 0.01), from the bar line after the resume onward, must be within 30 ms of the chart's position. The position is computed by my own formula (t0 + songT x rate mod span + offset). The recording must actually be heard.
Numbers seen: the same 19 audio resume cases at 1280 and at 1920, about 360 heard frames each. The worst heard offset was 26.6 ms (1280; offset -600, first-bar case, median -26.2 ms) and 23.6 ms (1920; first bar, median -21.8). All other cases were within 25.5 ms, most within 10. The recording was first heard 15 to 108 ms after the bar line (705 ms with the -600 ms offset, as expected), and never while the chart was still before the bar.
Caveat: this measures the media element's reported currentTime, not the sound itself. The 26.6 ms margin is close to the limit.

## 6.6 PASS: unplugging the kit pauses the song and shows one line asking to reconnect
Reading used: when the kit input leaves the device list, or stays in it marked "disconnected", the song pauses at once. The pause box shows exactly one line, on one rendered row, asking for the kit to be plugged back in. Another input must not be adopted as the kit.
What I did: 7 cases at each size, with an IAC bus present: removed from the list mid-song; state "disconnected"; during the count-in; while already paused; in Perform; in a loop; with a message showing. I also tested reconnecting under a new id.
Numbers seen: the song paused 0.0 to 0.2 ms after the statechange. The box text was exactly ["Kit unplugged. Plug it in again.", "Resume", "Restart", "Slower", "Quit"], and the line was one row, inside the window. Neither input was listened to while the kit was gone, and an IAC hit or IAC statechange did not adopt the bus. On reconnect the line went back to "Paused", the menu stayed, and Space resumed with the kit listened to again. A kit coming back under a new id was taken.

## 6.7 PASS: loop repeats with no gap longer than one beat, shows pass number and each pass's accuracy; top-of-file recording may be unheard up to 0.4 s (amended 18 Nov)
Reading used:
- No interval between consecutive metronome clicks may exceed one beat, measured from the oscillator start times, and no count-in may come between passes.
- Every note in every pass must be playable and hit.
- The readout must show the current pass and every finished pass's accuracy (hits over notes, rounded down) and be in view.
- For a recording: after each repeat, the unheard stretch must be at most 0.4 s where the section starts at the very top of the file. Elsewhere it must be at most one beat (my stricter reading of "no gap").

Numbers seen:
- Gaps: 5 loops at each size (4/4 at 120 and 156, rud1 whole song x2, 6/8 one bar x8, 3/4 x2). The largest click interval anywhere was beat + 0.3 ms (for example 500.2 against a 500 ms beat, and 1000.2 against 1000). Clicks over each repeat landed exactly one beat apart. There was no count-in after the start, and every note was hit in every pass.
- Readout: on an x8 loop with chosen misses, it read "1/8" from the count-in on, then "2/8 77%" and so on up to "8/8 77% 100% 88% 0% 100% 66% 100% 88%", matching the expected figures exactly and in view at every size (screenshot shot-readout-1440.png). Each figure appeared 0.13 s after its pass ended. The last pass's figure was on screen for about 1.04 s before Results.
- Recording over repeats (1280, each case run twice):
  - Top of file: unheard 66 to 103 ms after a repeat, worst 247 ms (1 bar at 260 BPM), all under 400.
  - Mid-file: 0 to 10 ms, against a 231 to 600 ms beat.
  - With the ladder on: top 70 to 92 ms, mid 0 to 9 ms.
  - Heard offsets were within 30 ms, with one exception: a single sample of 7197 ms at the final frame of a mid-file run at 130%. It equals one section length, so I judge it a wrap in my own measurement formula at the run's end, not a real offset.

## 6.8 FAIL: tempo ladder, +5 BPM per pass at 95% or better, up to 130% of the song's tempo (amended 17 Nov)
Reading used (the stricter one, as the brief asks): the ladder climbs in 5 BPM steps. The last step is the smaller one that lands on 130% of the song's own tempo, and the tempo must never go above 130%.
What I did: 12 ladder runs at 1280. Each tempo was read from the app's own timing (segs) and measured independently from the metronome click intervals in each pass.
Passing cases:
- 100 BPM from 100: 100>105>110>115>120>125>130>130 (clicks agree to 0.02 BPM).
- 100 BPM from 90; from 128 (128>130); and starting at the ceiling (no rise).
- 60 BPM from 70: 70>75>78.
- 3/4 at 130 from 150: 150>155>160>165>169.
- 25 BPM (tenths) from 30: 30>32.5.
- rud1 whole song from 100.
- 95% boundary with 21-note passes: one miss (20/21 = 95%) raised the next pass; two misses (90%) did not.
Failing cases (all confirmed by click measurement):
- 75 BPM song: 75>80>85>90>95>98. 130% is 97.5, so 98 is 130.67%.
- 85 BPM song from 100: 100>105>110>111. 130% is 110.5, so 111 is 130.59%.
- 92.5 BPM song (held to tenths by the app): ...117.5>120.3. 130% is 120.25, so 120.3 is 130.05%.
- 6/8 at 45: 45>50>55>59. 130% is 58.5, so 59 is 131.11%.
Cause: the ceiling is roundBpm(bpm x 1.3) (tempoRange in src/3-game.js), which rounds half up. So the ceiling lands above 130% whenever 130% falls on a half BPM (or on a twentieth, for songs held to tenths).
If the owner reads "130%" as 130% rounded to the app's tempo resolution, every run I made would pass. Under the plain wording ("no further"), it fails.

## Concerns outside the tests
1. A late ladder decision leaks into the next pass. If a pass falls from 95% or above to below 95% on its last notes, the next pass starts at the raised tempo and is put back about 0.14 s in. Example: pass 2 at 90% gave pass 3 segments 4686@110 then 4830@105, and the click-measured tempo of pass 3 was 105.41. So the pass after a sub-95% pass briefly runs raised. The README documents this behaviour.
2. On Ready, the 130% label covers the same rounding: a 75 BPM song's top tempo of 98 reads "130%".
3. The count-in for odd meters may be longer than a bar. The count-in length is round(pulses) beats, so an imported 5/8 or 7/8 song (pulses 2.5 or 3.5) would get 3 or 4 quarter-note counts, longer than its bar. This comes from reading the source; I did not run it, and it is outside 6.1's four meters.
4. While a pause falls inside a count-in, the frozen count number (for example "3") stays on screen beside the pause menu. This is cosmetic.
5. Slower at the 40% floor restarts at the same tempo (36 to 36), with no message saying so.
6. Recording sync after a resume from the top of the file sat at about -22 to -26 ms, consistently, in two cases. That passes, but with little margin, and other machines may differ (the README itself describes different behaviour on a MacBook).
7. Worship pack: all 50 charts are 4/4. No pack chart exercises the other meters.

## Scripts (in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r9/)
- lib.js: the shared harness (fake MIDI, click recorder, import and attach helpers, starting a song by Snare pad).
- t61-countin.js [w h]: test 6.1. It loads the worship pack in place.
- t62-63-pause.js [w h]: tests 6.2 and 6.3.
- t64-65-resume.js [w h]: tests 6.4 and 6.5.
- t66-unplug.js [w h]: test 6.6.
- t67-68-loop.js [w h] [gap,tag,rec,lad]: tests 6.7 and 6.8.

Run them one at a time from that folder, for example `node t67-68-loop.js 1280 720 gap,tag,rec,lad`. Each takes 2 to 15 minutes. Outputs: out-6465-1280.txt, out-6768-1280.txt, out-sizes.txt. The 6.1 output for 1280 and the 6.2/6.3 output for 1280 are only in this report; I did not save them to files. Temporary chart, MIDI and WAV files in the folder (tmp-*) are my own; none holds pack data.
