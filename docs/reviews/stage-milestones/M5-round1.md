VERDICT: FAIL

M5 (Hit feedback and streaks), round 1. Six of the eight tests pass. 5.2 and 5.3 fail on the stricter reading; both failures come from how the too-loud / too-soft arrow is drawn.

- App tested: /home/claude/drumhero/dist/index.html, sha256 bafe985a26f72bf83087a3b7cb3bf412e534ba4d2241adbc2cee690b1a573721 (200,521 bytes; identical to what build.py's recipe gives from src/, computed in memory, nothing rebuilt).
- Window sizes used: 1280 by 720, 1440 by 800, 1920 by 1080 (device pixel ratio 1, headless Chromium, opened from the file).
- Every hit was a MIDI note-on (0x99) on a stand-in input; my stand-in logs each message and whether the app's handler was attached. Outside requests were refused by the test browser; none were attempted. No page errors in any run.
- How I looked: the app's requestAnimationFrame is wrapped so my code runs straight after each app frame, reads canvas pixels there, and counts frames itself. My frame count matched `game.frameNo` in every run (for example 1190 and 1190).

## Tests

**5.1 Every judged hit shows an effect at the hit line on the next drawn frame: PASS**
- Reading: every judgement, misses included, must put a visible mark (a grade shape or a volume arrow) at the hit line in that drum's lane on the first frame drawn after it was judged. The kick's place is the centre of the hit line.
- What I did: six runs with a mix of on-time, early, late, skipped, loud and soft notes. On the first frame where a note was seen judged, I counted pixels of the effect colours in a box at that lane's hit line.
- Seen (hits with a mark / hits, misses with a red cross / misses):
  - 1280x720 Four on the floor: 89/89, 8/8
  - 1440x800 3/4 chorus on the ride: 66/66, 6/6
  - 1920x1080 Cymbal swell: 98/98, 9/9
  - 1280x720 Flam Tap (grace notes): 88/88, 5/5
  - 1440x800 Perform mode, Flat highway, Reduced effects: 89/89, 8/8
  - 1280x720 loop of 2 with a message strip showing: 150/150, 14/14
  - Total 580/580 hits and 50/50 misses.
- The app's own counter agrees: `first - born` was 1 for all 630 effects. Hits delivered in real time 95 to 100 ms early or late were graded OK, not lost.
- Not covered: a hit followed by a frame gap longer than 380 ms (the effect would expire undrawn; I could not provoke such a gap), pause and resume, kit unplug.

**5.2 Perfect, Good, OK and Miss differ by shape or colour, not only by a word: FAIL**
- Reading (stricter): for every judged note the player must be able to tell the four grades apart by a drawn shape or colour. A note that is also too loud or too soft is still a judged note.
- On a hit at the right volume the four are clearly different, at all three sizes, also Flat and Reduced. First frame at 1280x720 (median pixels, bounding box): Perfect pale gold burst of eight rays, 312 px, 36x36; Good teal ring, 351 px, 37x38; OK small grey square, 180 px, 18x18; Miss red cross, 344 px, 38x38. No word is drawn (0 canvas text calls).
- Why it fails: when the hit is too loud or too soft, the note and the arrow are drawn on top of the grade shape.
  - On the first drawn frame, Perfect, Good and OK with an arrow look the same. Grade shape not visible on that frame: 10 of 17 arrow hits (1280x720), 4 of 11 (1440x800), 4 of 16 (1920x1080), 4 of 17 (Flam Tap), 16 of 17 (Flat and Reduced), 13 of 26 (loop).
  - Frame-by-frame pictures (rud1 at 36 BPM, snare, 417 ms between notes): the Perfect rays show from about 60 ms, the Good ring only from about 120 to 180 ms, and the OK square never shows on a pad at any point of its 380 ms. An OK hit that is too loud is told from a Good one only by the ring arriving late, and has no mark of its own.
  - On the kick the OK square is faintly visible behind the arrow shaft late in its life, when it is nearly faded.
- Pictures: `life-montage.png` (snare) and `life-kick-montage.png` (kick), rows grade x volume, columns 0 to 350 ms; `montage-a720.png` first frames.
- On the looser reading (the four shapes exist and differ) this test passes.

**5.3 Too loud and too soft show as an arrow on the note, with no sentence: FAIL**
- Reading (stricter): the arrow must sit on a drawn note of the drum it belongs to, for every drum, and no words about volume may appear.
- Passes for the eight pads: too loud is an orange up arrow, too soft a blue down arrow, drawn on the note redrawn at the hit line. Direction and colour checked by pixels (arrow box centre above the hit line for loud, below for soft), about 850 to 900 arrow pixels at 720. Arrows found on 100 of 104 flagged hits; the other 4 were my check tripping on the orange kick bracket flashing inside the hi-hat box (the blue arrow was there, 841 to 1980 px).
- No sentence: 0 canvas text calls; the only texts on Play in all runs were score, "Streak n", "xn", the section name, lane names and count number during the count-in, and the pass readout in a loop. No message strip was raised by the app.
- Why it fails: for the kick the arrow is drawn at the centre of the hit line, on the boundary between the Tom 1 and Tom 2 targets, and no kick note is drawn with it (the code skips the note for the kick). So it is an arrow on no note, and nothing ties it to the kick. See the `ok+loud` and `ok+soft` rows of `life-kick-montage.png`. The kick is in almost every song.
- Related: the too-loud arrow is #ff8a1f, exactly the kick's colour.
- On the looser reading (an arrow appears at the hit line instead of a sentence) this test passes.
- Volume follows the "Fit to my playing" rule, so not every note I played at 127 or 20 was flagged (for example 9 loud played, 8 flagged; 10 soft played, 6 flagged). I did not treat that as a fault.

**5.4 Multiplier x2, x3, x4 at streaks of 10, 20 and 30, resets on a miss, shown as a meter: PASS**
- Reading: the label changes at exactly 10, 20 and 30; one miss returns it to x1; a drawn meter shows progress.
- What I did: rud1 with notes 36 and 51 left out, all else on time, at all three sizes; plus nine other runs at 1280x720 and two more at each larger size. Read `#streak`, `#mult` and the meter's fill width on every frame.
- Seen: first streak shown with x2, x3, x4 was 10, 20, 30 at every size. Highest streak 35, as played. After each miss the frame showed streak 0, x1, meter 0 (2 of 2 resets; in other runs 3/3, 7/7, 12/12, 24/24, 11/11, 22/22). On every frame of every run the label equalled min(4, 1 + floor(streak/10)) and the fill equalled (streak mod 10)/10, full at x4: 0 mismatches.
- The meter is a ten-segment bar under the label (role=meter), yellow on dark, at (1112,60)-(1256,71) in a 1280 window; seen in screenshots `hud-mult-*.png`.

**5.5 A star meter fills during the song and ends on the same star count the results show: PASS**
- Reading: the meter visibly rises through the song and its final state equals the stars on Results.
- What I did: Triple Stroke Roll played to land on each star count, a volume-penalised run, Perform mode with a message strip, a loop of 2; three sizes.
- Seen (meter at end / Results stars): 5/5 (100%), 4/4 (94%), 3/3 (85%), 2/2 (75%), 1/1 (50%), 1/1 (nothing played), 3/3 (every other note too loud, 82%), 3/3 (Perform), 3/3 (loop), 4/4 (rud1). Same at 1440x800 and 1920x1080 for the runs repeated there. The meter took 25 to 59 distinct values per run.
- Notes: the meter starts with one star lit before anything is played (Results never gives fewer than one). The part-filled star is emptied at the very end, so the last step is a small drop to the whole-star count; that was the only drop in any run.
- Not covered: pause and resume (the README says a resume takes back the bar, so the meter can step down there).

**5.6 Timing windows unchanged from v2: 35, 75 and 120 ms: PASS**
- Reading: the grade boundaries, measured by behaviour, sit at 35, 75 and 120 ms either side, and match v2.
- What I did: time-stamped MIDI hits at 0, ±34.999, ±35.001, ±74.999, ±75.001, ±119.999, ±120.001, ±150 ms on rud1 at 40 BPM, in the arcade build, in baseline v2, and in the arcade build with latency set to 40 ms.
- Seen, identical in all three: 0 and ±34.999 Perfect; ±35.001 and ±74.999 Good; ±75.001 and ±119.999 OK; ±120.001 and ±150 Miss. The source constant is the same in both (`WIN = { perfect: 35, good: 75, ok: 120 }`).

**5.7 On the densest chart at 1920 by 1080, 95% of frames take 20 ms or less: PASS**
- Reading: densest of all 133 charts (83 built in plus the 50 pack charts), by notes per second and also by most notes on the highway at once (1.8 s); frame time = gap between animation frames measured by my own callback; full effects, perspective highway, every note hit.
- Seen at 1920x1080 (canvas 1920x1080):
  - densest by notes per second, a pack chart (137 notes, 8.9 per second): 99.92% of 1200 frames at 20 ms or less; median 16.7, 95th percentile 16.7, max 33.3 ms
  - most notes in view, another pack chart (30 in 1.8 s): 99.90% of 1020 frames; 95th percentile 16.7, max 33.3 ms
  - densest built in, rud14 (8.75 per second): 99.91% of 1125 frames; 95th percentile 16.7 ms
- The app's `game.ft` gave the same figures as my timing. The app's work per frame was 0.5 ms at the 95th percentile, 3.8 ms at most. Idle Home screen on this machine: 16.7 ms.
- Limit: headless Chromium, so this measures the frame callback rate, not paint on a real display.

**5.8 A reduced-effects setting removes particles and screen shake: PASS**
- Reading: with the setting on, no particle and no shake is drawn at any point; the setting is reachable by pads and survives a reload.
- What I did: set Settings, Play, Effects to Reduced by pads alone (row read "Effects ◀ Full ▶" then "Effects ◀ Reduced ▶"). Played rud1 perfectly (multiplier steps at 10, 20, 30) with Full, with Reduced, and again after a reload (storage marker checked).
- Seen at 1280x720, Full then Reduced:
  - small pale-gold squares drawn: 11,394 then 0
  - draws shifted by a shake: 29 (up to 4.96 px) then 0
  - left edge of the highway on one row: moved between x=141 and 150 then fixed at 147 on all 712 frames
  - pale-gold pixels away from the hit target: 9,629 over 339 frames then 12 over 4 frames (11 after the reload). With zero particle draw calls I take those 12 as my colour filter catching something else, but I did not track down what.
- The grade shapes and arrows stay (64 effects in each run). Also seen in the 5.1 run at 1440x800 with Reduced: `partsMade` 0, `shakes` 0.

## Concerns outside the tests

1. A message strip on Play lies over the top of the HUD. A one-line strip covers the top of the score and of the "x2" label (strip 0-36 px, label 16-55 px at 1280x720); the two meters stay clear. A two-line strip would reach the multiplier meter (60-71 px). I forced a strip to test this; I could not make the app raise one on Play itself (my browser allows sound without a click, so the "Click once to turn sound on" hint never fired).
2. The too-loud arrow and the kick share one colour (#ff8a1f); the kick bracket flashing under the hi-hat and ride lanes is the same orange as a too-loud arrow next to it.
3. Effects stack: at 118 BPM an older Good ring is still on screen around the next note's Perfect burst in the same lane (seen in first-frame pictures). Readable, but busy on fast single-lane parts.
4. Not exercised for M5 in this round: pause and resume, kit unplug, more than one MIDI input, hand-made and imported songs (pack songs were used for 5.7 only), very slow and very fast tempos beyond 31 to 118 BPM, long titles.
5. The worship pack was read in place by the app's own folder input in a throwaway profile; no note data was copied.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M5-r1/ (run from that folder, one at a time):

- `lib.js`: stand-in MIDI kit, frame hook, network block.
- `node fx.js '{"w":1280,"h":720,"chart":"g-floor4","save":true,"tag":"a720"}'`: 5.1, 5.2, 5.3 pixel checks (options: mode, loop, section, flat, fxLow, banner). Outputs `out-*.json`, `fx-*.png`, `shot-*.png`.
- `node life.js` and `node life.js kick`: frame-by-frame life of each grade x volume; montages `life-montage.png`, `life-kick-montage.png` (built with the inline Python in my session; the raw frames are in `life.json`, `life-kick.json`).
- `node hud.js 1280 720 [names]`: 5.4 and 5.5. Output of the full run in `hud-1280.txt`.
- `node win.js`: 5.6, arcade against v2.
- `node perf.js auto|peak|<chart id> 0 1920 1080`: 5.7 (reads the pack in place).
- `node fxlow.js 1280 720`: 5.8.
- `node extra.js`: pad-only start with MIDI already allowed.
- `probe.js`: chart list and densities.
