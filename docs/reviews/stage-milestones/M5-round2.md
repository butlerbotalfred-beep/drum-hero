VERDICT: PASS

# M5 round 2: Hit feedback and streaks

- App tested: /home/claude/drumhero/dist/index.html, sha256 `8062054fcc29114ba8cfeb27ba5a2c7140cb35cc9881a5d1dfd23f1c48df7827` (not rebuilt; a build of src/ worked out in memory gives the same hash).
- Window sizes used: 1280 by 720, 1440 by 800, 1920 by 1080 (headless Chromium, device pixel ratio 1).
- All eight tests passed on my own checks. Outside requests were refused in every run and none was attempted; no page errors or console errors in any run.
- Not run: an imported song, a hand-made song, a second MIDI input, and an unplug during a song. The 5.5 runs were at 1280 by 720 only.

How the checks worked:
- Hits were MIDI note-on messages (status 0x99) on a stand-in input given to the page before it loads, connected with the app's own "Connect kit" button. Every run was started by a Snare hit on Ready. My log shows every message was handed to the app's `onmidimessage` handler.
- Songs were set up through the app's insides (`openReady`, `rd`, `prefs`).
- For 5.1 to 5.3 and 5.8 I wrapped `requestAnimationFrame` so my code runs straight after each app frame and reads the canvas pixels around the hit line with `getImageData`. Lane positions were computed from the canvas size, not taken from the app.
- For 5.7 nothing was wrapped: a separate `requestAnimationFrame` loop of mine recorded frame times.
- The app's counters are honest. `game.frameNo` equalled my own frame count on every frame of every run. `fxAll.first - born` was 1 for every effect, which agreed with the pixels. `game.ft` gave the same figures as my own frame clock (for example 99.97% and a 33.3 ms maximum on both, for the 123-second song).

## Tests

**5.1 Every judged hit shows an effect at the hit line on the next drawn frame: PASS**

Reading: every note that gets a grade (Perfect, Good, OK or Miss) must have its effect in the canvas pixels at the hit line, in its own lane, on the first frame drawn after the judgement. For a hit that is the frame after the MIDI message; for a miss it is the frame in which the note is given up. Where the lane had been idle for 450 ms, the frame before must not show it.

Each run mixed on-time, 55 ms and 100 ms early and late hits, left-out notes, and hits at velocity 127 and 20. For each judged note I counted pixels of that grade's colour in a window of 1.7 units either side of the lane centre (the kick at the centre of the highway).

| Run | Size | Judged notes | Effect on that frame | Idle-lane "not there the frame before" |
|---|---|---|---|---|
| t-talk at 60%, Reduced | 1280 | 82 | 82 | 80 of 80 |
| t-talk at 60%, Full | 1280 | 82 | 82 | 80 of 80 |
| c-around at 60% (7 pads) | 1440 | 144 | 144 | 125 of 125 |
| c-foot, Flat highway (ride, hi-hat pedal) | 1920 | 120 | 120 | 68 of 68 |
| c-ghost2 (ghost notes) | 1280 | 136 | 136 | 92 of 92 |
| Pack chart "Syncopated Build", Perform | 1920 | 137 | 137 | 21 of 21 |
| rud21 Flam Accent (grace notes) | 1280 | 62 | 62 | 5 of 5 |
| rud2, no hits at all (32 misses) | 1440 | 32 | 32 | 8 of 8 |
| rud2 at 130%, loop 2, tempo ladder, latency 40 ms | 1280 | 64 | 64 | 16 of 16 |
| s-128 at 40% (21 BPM) | 1280 | 136 | 136 | 136 of 136 |

- Total: 995 judged notes, 995 effects on the right frame.
- The smallest pixel count for any effect was 156; the threshold was 60.
- Where I compared frames, every hit was first seen judged exactly one frame after the frame in which its MIDI message was sent (for example 111 of 111, 117 of 117, 64 of 64).
- `fxAll` held one entry per judged note in every run.
- In the dense-chart runs for 5.7 (137, 89, 120 and 497 notes), effects not drawn on the next frame: 0.

**5.2 Perfect, Good, OK and Miss differ by shape or colour, not only by a word: PASS**

Reading: each pair of grades must be told apart by the drawing alone.

I saved crops of the first frame of each grade on each kind of pad at all three sizes and looked at them:
- Perfect: pale gold burst of eight rays (255, 243, 176).
- Good: teal ring (94, 234, 212).
- OK: small grey square (154, 163, 181).
- Miss: red diagonal cross (255, 59, 59), with no pad flash under it.

Each grade matched only its own colour: on idle lanes the count of the other grades' colours on the same frame was 0 (at most 1 pixel in one run). There are no words: the app file contains no `fillText` or `strokeText`, and the only text on screen during play was score, "Streak n", "xN", the section name, and the lane names and count number during the count-in.

**5.3 Too loud and too soft show as an arrow on the note, with no sentence: PASS**

Reading: a hit judged too loud or too soft must show an arrow drawn on a picture of the note at the hit line, the two must be distinguishable, and no words may appear during play. The note is used up when hit, so the app draws it again at the hit line with the arrow on it; I accepted that as "on the note".

Volume strictness was Strict from an empty learnt level, most notes as written and some at 127 or 20.
- 127 too-loud and 121 too-soft hits across the runs above, on snare, the three toms, hi-hat, ride, hi-hat pedal and kick, at all three sizes.
- Every one had the arrow colour in its lane on the first frame: pink (255, 90, 200) for loud, at least 369 pixels; pale blue (191, 233, 255) for soft, at least 378 pixels. None had the other arrow's colour.
- Every loud arrow had its narrow tip above the hit line and every soft arrow below it.
- The note was drawn again under the arrow (full pad colour on both sides of it; the kick as its orange bar across the lanes; the hi-hat pedal as its thin bar). The grade shape sits on top with a dark edge and is still readable in the crops.
- In the three sparse runs, hits judged right for volume (49, 83 and 79 of them) showed 0 arrow pixels.
- No sentence, no message strip and no new words appeared during play. The sentences about volume are on Results only.

**5.4 The multiplier climbs to x2, x3 and x4 at streaks of 10, 20 and 30, resets on a miss, and is shown as a meter: PASS**

Reading: the label must change exactly at those streaks, a missed note must put it back to x1 at once, and a drawn meter must be on screen and follow the streak.

rud5: 36 hits in a row (two of them far too loud), one note left out, then 11 more. I recorded the top strip on every frame at 1280 (Practice), 1440 (Practice) and 1920 (Perform).
- 50 states per run, 37 different streak values, 0 states breaking the rule.
- "x2" first appeared at streak 10, "x3" at 20, "x4" at 30. At streak 36 it read x4.
- On the frame the miss was judged it read x1 with streak 0 and an empty meter; afterwards it climbed again to x2 at streak 10.
- `#multMeter` has role=meter. Its fill was streak mod 10 tenths of its width on every state (full at x4), in a box of 144 by 11, 162 by 13 and 216 by 17 px, inside the window.
- A real screenshot at streak 24 shows "x3" and a ten-segment bar with four segments lit.
- With a message strip showing, the strip of numbers moved down (top 60 to 96 px at 1280) and stayed fully in view.

**5.5 A star meter fills during the song and ends on the same star count the results show: PASS**

Reading: the meter must be on screen throughout, must grow as the song goes, and its last state before Results must light exactly the number of stars Results shows.

14 runs at 1280 by 720: clean, misses of 1 in 12, 1 in 6, 1 in 4 and 1 in 2, no hits at all, half the hits too loud (Strict), late start, early stop, Perform, loop 2, one section, a flam rudiment, and volume strictness off.
- In all 14 the last meter state equalled the stars on Results, by `aria-valuenow`, by the painted star boxes and by the ★ count on Results. End counts seen: 5, 4, 3, 2 and 1.
- The lit count never went down in any run.
- The meter grew in up to 53 steps a run.
- The meter starts with one star lit, because Results never shows fewer than one.
- At the last note the part-filled next star is emptied, so the meter shows the final count. That one step was the only decrease in fill I saw.
- Screenshots at all three sizes show the stars under the streak.

**5.6 Timing windows are unchanged from v2: 35, 75 and 120 ms: PASS**

Reading: by behaviour, on both versions, with the same hits.

s-34 at 96 BPM, 42 notes, every note hit at one of 13 offsets (0 and ±34.5, ±35.5, ±74.5, ±75.5, ±119.5, ±120.5 ms). Each message carried its exact time stamp and was delivered 40 ms ahead of it, so delivery jitter could not move the result.
- New app: ±34.5 Perfect, ±35.5 and ±74.5 Good, ±75.5 and ±119.5 OK, ±120.5 no match and the note a Miss. 42 of 42 as expected (9 Perfect, 12 Good, 14 OK, 7 Miss).
- New app with latency set to 60 ms: the same 42 of 42.
- Version 2 (baseline/v2/index.html), driven through its own controls with the same hits: the identical table and the same tally 9, 12, 14, 7.
- Both files contain `WIN = { perfect: 35, good: 75, ok: 120 }`.
- A third run without explicit time stamps differed only at the half-millisecond edges, in line with my timers firing up to 1.2 ms early. That is my harness, not the app.

**5.7 On the densest chart at 1920 by 1080, 95% of frames take 20 ms or less: PASS**

Reading: time between successive drawn frames, on my own frame clock, from two seconds before the first note to the end of the song, with default settings (Full effects, built-in backing drums, click on). "Densest" was taken over all 133 charts with the pack loaded (50 pack charts), by three measures, and I ran the winner of each:
- Most notes per second: pack chart "Syncopated Build" (137 notes, 8.9 a second).
- Most notes on the highway at once: pack chart "Classic Tom Snare Rolls" (30 notes in 1.8 s).
- Densest without the pack: rud14 (8.75 a second).

| Run at 1920 by 1080 | Frames | 20 ms or less | Median | 99th percentile | Longest |
|---|---|---|---|---|---|
| Syncopated Build, every note hit | 859 | 100% | 16.7 | 16.8 | 16.8 |
| Syncopated Build, mixed hits, misses, loud | 858 | 100% | 16.7 | 16.8 | 16.8 |
| Syncopated Build, note speed 0.5, Flat | 859 | 100% | 16.7 | 16.8 | 16.8 |
| Classic Tom Snare Rolls, every note hit | 858 | 100% | 16.7 | 16.8 | 16.8 |
| Classic Tom Snare Rolls, no hits | 859 | 100% | 16.7 | 16.8 | 16.8 |
| rud14, every note hit | 943 | 100% | 16.7 | 16.8 | 16.8 |
| c-song (longest, 123 s, 497 notes), mixed | 7513 | 99.97% | 16.7 | 16.8 | 33.3 |

- Measured on the callback clock (`performance.now()` inside the frame callback) instead: 99.5% to 99.8% at 20 ms or less, longest 42.9 ms.
- The app's own work per frame: median 0.2 ms, longest 3.9 ms.
- The machine at rest gave 100% at 16.7 ms.
- Caveat: this is headless Chromium with software drawing on the test machine. It shows the app's script is nowhere near the limit; it cannot show how a particular Mac's graphics card behaves in full screen.

**5.8 A reduced-effects setting removes particles and screen shake: PASS**

Reading: the setting must be reachable by a user, and with it on, the pixels must show no particles and no movement of the board, while with it off both must be there (so the check can tell the difference).

Settings, Play, Effects was switched with the mouse and arrow keys, then the same clean run played Full, Reduced, Full, at all three sizes (rud2 at 1280 and 1920, rud1 at 1440).

| | Full | Reduced |
|---|---|---|
| Frames with pale-gold pixels away from the hit targets | 297 to 574 a run, up to 507 px a frame | 0 to 2 a run, at most 6 px |
| Left edge of the top lane, top row | 16 to 20 frames moved 2 px or more, all within 116 ms of the multiplier steps at streaks 10, 20, 30; range up to ±9 px | fixed to within 1 px for the whole run, 0 frames moved |
| App counters `partsMade` / `shakes` | 264 or 456 / 3 | 0 / 0 |

- The stray pixels in Reduced do not line up with hits or multiplier steps. They also appear in a Full run with no hits at all, where no particle can exist. They come from where the loudness meter's orange fill meets its white line.
- The grade shapes and arrows stay in Reduced: 82 of 82 in the Reduced run under 5.1.
- The setting is stored (`drumhero.play.v2`, `fxLow: true`) and was still on after a reload (guarded with a marker; the first reload came back with empty storage and was repeated). A run after the reload made 0 particles and 0 shakes.
- I also reached and switched it with pads alone: Tom 2 and Snare from Home to Settings, Play, Effects.

## Concerns outside the tests

1. **An effect is lost if the screen freezes for more than 380 ms right after a hit.** An effect is dropped once it is 380 ms old, even if it was never drawn. I forced a 450 ms freeze straight after a Perfect hit: the hit was scored, but its effect was never drawn (`first` stayed empty). In normal play frames are 17 ms apart, so I did not count this against 5.1, but a strict reader could.
2. **A hit on the wrong drum, or an extra hit, does not reset the streak and shows no grade effect.** At streak 12 (x2) two stray hits left the streak at 12 and x2 and added 2 to "extra hits". Only the pad's target flashes. Test 5.4 says "resets on a miss", which I read as a missed note. Version 2 has the same loop, as far as I read it.
3. **Skipped grace notes show nothing.** A grace note that is not played is marked "skip", not Miss, and gets no effect (2 in the flam run). A grace note that is played gets a grade effect like any note.
4. **The star meter starts with one star lit before any note, and empties the part-filled next star at the last note.** Both follow from Results giving at least one star; a player may read the first star as earned.
5. **Perfect on a too-soft hit is the weakest picture.** The pale gold burst on the pale blue arrow is readable because of the dark edge, but the contrast is low. The Miss cross and the snare share nearly the same red; the cross is still clear by shape.
6. **Volume arrows cannot appear for a drum's first four hits when no level is stored**, and the aim moves during a first song (for example the kick aim fell from 81 to 53 while I played some kicks at 20). That is the owner's "Fit to my playing" rule working as described, but early arrows in a first session can look inconsistent.
7. **Pad hits are ignored for half a second after a song is quit**, as the README says; my own script tripped over it once.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M5-r2/ . Run one at a time with `node` from any directory.

- `lib.js`: browser launch, stand-in MIDI kit, refusal of outside requests, optional frame hook.
- `play.js`: plays one song from a per-note plan and records per-frame pixel statistics at the hit line.
- `t51.js W H chart tempoPercent reduced(0/1) flat(0/1) tag`: tests 5.1, 5.2, 5.3. Environment: `PACK=1` loads the pack in place, `MODE=perform`, `LOOP=2`, `LAT=40`, `LADDER=1`, `PLAN=none|clean`. Writes `out-t51-<tag>.json` and `crops-<tag>/`.
- `sum51.js tag...`: prints the summary of those runs. `sheet.js crops-<tag> [scale]`: contact sheet of the crops.
- `t54.js W H [perform]`: test 5.4; writes `hud-<W>-<mode>.png`.
- `t55.js W H`: test 5.5 (14 runs, about 6 minutes).
- `t56.js`: test 5.6 on the new app and on version 2.
- `t57.js list`: density of every chart, pack loaded in place. `t57.js run <chartId> 1920 1080 [clean|mixed|none] ['{"speed":0.5}']`: test 5.7.
- `t58.js W H chart`: test 5.8, Full against Reduced.
- `t5x.js`: the setting by pads and after a reload, the freeze, wrong-pad hits, pause.
- Outputs kept beside them: `out-*.json`, `log-*.txt`, `crops-a` to `crops-j`, `hud-*.png`. No pack file or note data was copied; only chart ids, titles and counts appear.
