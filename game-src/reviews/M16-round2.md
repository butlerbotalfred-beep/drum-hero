VERDICT: FAIL

M16 Voxel barn skin, review round 2 (independent reviewer, 24 November 2026)

- App tested: /home/claude/vox/dist/index.html, sha256 3d9d3bfcca8566fd5981f158545b3900e40611b236665f5f2b9bbdd8ab8d9fd8 (not rebuilt)
- Old app for comparison: /home/claude/vox/review-old/index.html, sha256 e5b58f961611f8760e29edf6690cd5dac3371e1cef1555f0af99a51d2735de4b
- Window sizes: 1280x720, 1440x800, 1920x1080, deviceScaleFactor 1, headless Chromium through Playwright.
- Network: every request other than file:, data: and blob: was refused. The only request logged was the app file itself.
- Inputs: my own fake Web MIDI input (lib.js). The app's own Connect kit button was pressed. Every hit and every menu action was a 0x99 note-on message passed to the input's `onmidimessage`. Message counts matched: chart notes + 1 (the Snare that starts the run). I used app internals only to set runs up (openReady, rd, prefs) and to read state (game, SK, lastResult, runLog). I did not run the builder's check scripts.

Summary: 16.4, 16.6 and 16.10 fail. 16.1, 16.2, 16.3, 16.5, 16.7, 16.8 and 16.9 pass.

The round 1 items:
- Fixed: the 1440x800 Settings rail; cymbal lane colours; accent cymbals; late and missed cymbal colours; ghost notes over the kick; the whole crowd now boos.
- Still failing: the thumbs down is still hard to recognise.
- New failures: two that round 1 did not report (16.6 and 16.10, below).

## Tests

**16.1 PASS.** Reading: every named barn part is visible in Play and on the menus, drawn by the app itself, with no image file and no request other than the app file.
- Seen in Play and on Ready at all three sizes:
  - plank walls and timber beams
  - grey stone-block pillars at both edges
  - hanging lanterns with a glow
  - two teal banners with a drum and crossed-sticks emblem
  - a night-sky window at the centre and side windows
- Screenshots: shots/A-1280-c-around-06.png, shots/menus/new-1280-ready.png, shots/G-1920-b-swell-persp-12900.png.
- Requests: the only one was the app file.
- The app file holds no `data:image`, `<img`, .png, .jpg or .gif. Its only `url(` is the inline woff2 font.
- No "minecraft", "mojang", "creeper", "villager", "steve" or "notch" anywhere in the file.
- In Play the banners are partly hidden behind the balcony crowd.

**16.2 PASS.** Reading: at least 20 people, on both sides and on the balcony, each with a different look, moving with the beat while the mood is neutral.
- Crowd size (mood.js): 36 at 1280x720 and 1920x1080, 37 at 1440x800. All were on screen.
  - Balcony: 18 or 19.
  - Floor rows: 9 on the left and 9 on the right.
- Looks: the idle sprites are pixel-distinct (36 of 36, 37 of 37).
- Beat: in the neutral (idle) state I hashed the crowd canvas at beat phases 0.1 and 0.6. The two hashes differed, and each one repeated exactly one beat later. The crowd moves with the beat.

**16.3 PASS.**
- Cheer timing: rud6, 24 misses first, then every note hit on time by MIDI. The cheer state began in the same 25 ms sample in which the streak reached 16 (song time 4913 ms; 4906 ms with Effects Reduced). That is well within one second.
- Pose: arms up, jumping (shots/M-1280-cheer.png, shots/A-1280-c-around-13.png).
- Light: mean RGB of the same wall patch was 73,47,21 neutral, 93,60,25 cheering, and 61,46,49 booing. The cheer light is warmer.
- Confetti with Effects Full: 80 pieces at streaks 25, 50, 75 and 100, and at no other time. In c-around it came at 25 again after a reset.

**16.4 FAIL.** Reading (the stricter one): each sign named in the test must be recognisable at normal size on screen: thumbs down, angry faces, cooler light, then a tomato that lands beside the highway and splats.
- Passing parts:
  - Boo timing from neutral play: boo began at song time 380 ms (405 ms with Reduced). The first miss was judged at about 120 ms, so the crowd booed at the third miss.
  - First tomato in the air 0.03 s after the boo began; in c-around, 0.3 s.
  - Every person now takes the boo pose (shots/z-boo-left.png, shots/z-boo1920-left.png). The idle quarter from round 1 is gone.
  - Angry brows and frowns are visible. The light turns cooler (RGB 61,46,49 against 73,47,21 neutral).
  - Every splat centre I recorded was outside the lane edge, by 11 to 51 px at 1280x720 (centres 251,445 / 1023,462 / 1095,572 / 999,411 / about 1032,523, against geom's lane edges). Each splat stayed about 2.6 s.
  - Effects Reduced: 0 tomatoes, 0 splats and 0 confetti in the whole run. The crowd still changed between idle, boo and cheer, in pose and colour (shots/M-1280-red-boo.png).
- Why it fails: the new boo pose is not a recognisable thumbs down at normal size.
  - What it is: two skin-coloured blocks raised beside the head, each with a narrow skin stub below it on the outer side.
  - At 1280x720 and at 1920x1080 at 1x and 2x, it reads as hands held up by the ears. The stub looks like a wrist, not a thumb (shots/z-boo-left.png, shots/z-boo1920-left.png).
  - Only at 4x zoom can the stub be read as a thumb pointing down (shots/z-boo-front.png).
  - Compare the mockup (review-mockups/barn-miss.png): there, arms reach forward with large, unmistakable thumbs.
  - On the balcony the railing hides the hands.
- This is a judgement on looks. If the owner accepts this gesture as a thumbs down, everything else in 16.4 passed.

**16.5 PASS.** Reading: every clause, cymbals in their own lane colour, and no note seen through over the kick bar.
- Lanes: eight, in the stated order, each in its own colour, drawn as a perspective 3D scene. Name plates are smooth HTML type in the lane colour under the home plates.
- Home plates:
  - Hi-hat, crash and ride: chrome rings with a coloured inner ring.
  - Snare and toms: chrome frames with a coloured inner frame.
- Drum notes: modelled drums with a coloured shell, lighter head, chrome hoop and lugs; the sides are visible.
- Cymbals: metal discs with a bell, in their lane's colour:
  - Hi-hat: gold.
  - Crash 1: green.
  - Crash 2: olive-lime.
  - Ride: copper-brown.
  - Screenshots: shots/G-1920-b-swell-persp-12900.png, shots/z-ride.png.
- Accent cymbals (velocity 118) keep their lane colour and bell, with a white rim. They are no longer white blobs (Crash 1 in the b-swell shot, the ride in shots/z-ride.png).
- Ghost hi-hats (velocity 48) crossing a kick bar are solid. No kick shows through (shots/z-ghost-kick.png, from shots/G-1280-g-verse-persp-2600.png). The code draws unmissed notes at alpha 1.
- Cross-stick over the kick: I could not see one. In the charts I checked (g-verse, s-34x), no cross-stick falls at the same time as a kick, so no cross-stick ever sits on a kick bar.
- Notes cast soft shadows.
- The kick is one bar across all eight lanes, beneath the other notes, and passes under the home plates.
- The floor is lane-tinted, mid-tone and satin-shaded. It is darker than "light", but I did not fail it for that alone.
- The flat view works (shots/F-1280-c-around-flat-6000.png).

**16.6 FAIL.** Reading: this applies to every note kind in the default (perspective) view, the kick included. "Slides on past the hit line" means the missed note is visibly drawn moving below the hit line.
- What I did: judge.js captured exact frames (barn, crowd and highway canvases) at 25, 120 and 250 ms after each hit, and at 60 to 480 ms after each missed note's time. Lanes covered: hi-hat, crash 1, snare, toms, kick, crash 2 and ride.
- Passing parts:
  - On-time hits light the note in its own colour with a halo: hi-hat yellow, crash 2 lime, snare red, tom 2 light blue, ride pale copper.
  - Hits 100 ms early or late turn the note orange on every drum and cymbal (shots/S-hihat-grades.png, shots/S-crash2.png, shots/S-ride.png, shots/S-tom2.png).
  - Missed cymbals and drums are drawn red-tinted with a red cross.
  - The words were always right: Perfect!, Good, Early, Late, Miss.
- Failure 1: in the perspective view a missed note never slides past the hit line.
  - A miss is judged 120 ms after the note's time.
  - At 1280x720 the sliding note's alpha is 0.114 at 50 ms past the line and 0 from 100 ms on (slide.js; formula in hw3Draw: `min(0.9, 1 - (1-d)*HW3_Z0/0.42)`). So the note is already invisible when it is judged.
  - What the player sees instead is a red copy that stays at the hit line and fades over 380 ms (shots/S-snare-miss.png, shots/S-hihat-miss.png).
  - In the flat view the red note does slide down past the line (shots/S-flat-snare-miss.png), which shows the difference.
  - This change seems to come from the round 1 concern about notes sliding over the name plates.
- Failure 2: the kick does not visibly light up, turn orange or turn red.
  - The struck kick is drawn under the home plates. Only thin slivers show in the gaps between plates, plus a small grade mark (shots/S-kick-full.png: rows are before the hit, Perfect, Late, Miss 130 ms, Miss 260 ms).
  - Note the tension here: 16.5 asks for the kick under the plates.
- Smaller issue: the first miss of a note kind can be drawn as a flat red frame instead of the 3D note, because its picture is not made yet (shots/S-snare-miss.png panel 2, shots/S-tom2.png panel 6).

**16.7 PASS.** In every Play shot at all three sizes, perspective and flat:
- The streak banner at the top centre, with the judgement word directly under it.
- The score in a framed box at the top right, with the ×multiplier under it.
- The star meter at the top left, under the logo.
- Screenshots: shots/A-1280-c-around-13.png, shots/G-1920-b-swell-persp-12900.png, shots/F-1280-c-around-flat-6000.png.

**16.8 PASS.** (art.js, all by MIDI pads)
- Library rows are wooden signs (shots/menus/new-1280-lib-songs-3.png).
- The focused song's art and BPM are at the right, and changed for each of 6 songs (6 different pictures, BPM 72, 76, 118, 70, 64, 74).
- Library to Ready (g-wash): identical canvas pixels.
- Home Continue (g-wash) to Ready, by Snare: identical canvas pixels.
- All 83 charts give distinct art.
- After a reload, all 83 pictures and the Continue art were identical.

**16.9 PASS.**
- Scoring: the same scripted MIDI performances in the old and new apps (score.js).
  - Charts: rud2 on time, -40, +90, -110 and +130 ms; rud20 (flams) with a mixed pattern; s-34 (3/4) with every 4th note missed and the rest +30 ms; g-verse (cross-stick and ghosts) mixed and with ±70 ms spread; c-around with 76, 110, -121 and +121 ms edge offsets.
  - In all 10 runs these were identical: perfect, good, OK and miss counts, stars, score and accuracy, and every one of 746 notes' grade and hit offset. Differences found: 0.
- Frame times at 1920x1080, perspective view, all hits by MIDI, after the first second (perf.js):

  | Chart | p95 | Max | Frames over 50 ms | Frames over 20 ms |
  |---|---|---|---|---|
  | rud14 (densest, 8.4 notes a second), run 1 | 16.8 ms | 50.0 ms | 0 | 28 of 955 |
  | rud14, run 2 | 16.8 ms | 50.0 ms | 0 | 25 |
  | b-big | 16.8 ms | 50.0 ms | 0 | 79 of 3193 |
  | old app, rud14 | 16.8 ms | 16.8 ms | 0 | 0 |

  This meets 5.7 to the letter, but the maximum sits exactly at the limit (see Concerns).
- I did not run the builder's Stage 1 to 5 rig scripts (the brief says they are not evidence). This verdict rests on my own comparison and frame-time measurement.

**16.10 FAIL.** Reading: the clarified wording. The Settings right-hand pane may scroll only where it already scrolled in the old app, judged section by section against review-old.
- What I did (menus.js): at all three sizes, in both apps, I opened by MIDI pads Home, Library (headings, categories, songs, info panel, Rudiments), Ready, the Settings rail, all 12 Settings sections, Results and Results details. For each I took a screenshot, listed scrolling elements and looked for text outside its box.
- Fixed since round 1: the Settings rail no longer scrolls at 1440x800, and "History" is fully shown (shots/menus/new-1440-set-rail.png).
- Settings, Kit scrolls at all sizes in both apps, so it is allowed.
- Page scroll: none on any screen.
- **Failure: Settings, Path is a new scrolling region at 1280x720 and 1920x1080.**
  - setPane scrollHeight against clientHeight: 606/595 at 1280x720, 908/892 at 1920x1080.
  - The note under the tiers ("A tier opens with 4 charts at 3 stars in the tier before...") is cut in half at the bottom (shots/menus/new-1280-set-10-Path.png, shots/z-path1920.png).
  - The old app fits at both sizes with the note fully shown (shots/menus/old-1280-set-10-Path.png).
  - At 1440x800 both apps scroll there (682/673), so that size is not new.
- Minor: on the focused Library row, "118 BPM" runs 13 to 19 px past its own element and touches the row's gold focus frame (shots/z-bpm1280.png). It stays inside the sign, so I did not fail the test on it.
- The wooden look is kept on every screen at every size.

## Concerns outside the tests
- **Turning to boos after a cheer is slow.** After a cheer, the crowd needs 9 straight misses before it boos (mood 1.0, -0.085 per miss). In c-around that took 2.1 s of continuous missing (shots/A-1280-c-around-21.png). On slower songs it will take longer. From neutral play it boos at the third miss.
- **Tomato splats reach onto the lanes.** Splat centres are 11 to 51 px outside the lane edge, but the pieces spread about ±31 px. Several pieces fall on the outer lane (Ride or Hi-hat) (shots/z-splat-r.png). Tomatoes in flight cross over the lanes, which the test does not forbid.
- **The ride's "orange" is close to its own colour.** The ride is copper-orange, so an orange (early or late) ride looks much like a normal one. The cross or box mark is what tells them apart.
- **Frame-time spikes.** The new app now has single frames of exactly 50.0 ms on rud14 (the old app's maximum was 16.8 ms). On the long chart c-song (497 notes) there were 2 frames of 66.7 ms (p95 16.8). c-song is not the densest chart, so this does not decide 16.9, but it is close to the limit.
- **Name plates and the star meter.** In the perspective view a missed note no longer reaches the name plates (it is hidden; see 16.6). At 1280x720 the balcony crowd's heads still sit right beside and behind the star meter and multiplier bar.
- **Struck-cymbal glow.** It is a pale wash in the lane colour (yellow for the hi-hat, pale copper for the ride), different from the accent's white rim, but light colours can look alike on the hi-hat.
- **Minecraft.** I found no names, logo or textures. The people are generic square-headed pixel figures, not the long-nosed villager design. The style is close in spirit to Minecraft, but I saw nothing copied.
- **Not checked for lack of time:** the red message strip over Play, the paused state, loop mode, very fast songs in 3D, a long user title in Play, and the c-song frame time in the old app. I give no verdict on these.

## Scripts (all in /home/claude/review-m16-r2)
- lib.js: fake MIDI kit (0x99 note-ons), network blocked, run setup and scheduling.
- playA.js: neutral, streak, miss run, with 30 ms state samples and screenshots each second.
- mood.js: crowd count and distinct looks, beat bobbing, boo and cheer timing, confetti, Reduced.
- judge.js: exact-frame captures per lane and grade (16.6). Output in shots/judge/.
- slide.js: the sliding missed note's position and alpha after the hit line.
- shots.js: screenshots at chosen song times.
- menus.js: menus and Settings sections, old against new, three sizes. Output in shots/menus/.
- art.js: song art.
- score.js: old against new scoring, note for note (score-old.json, score-new.json).
- perf.js: frame times.
- crop.py, strip.py: zooms and strips.

Screenshots are in /home/claude/review-m16-r2/shots. Results of the scoring and frame-time runs are in score-perf.txt.
