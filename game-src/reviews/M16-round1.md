VERDICT: FAIL

M16 Voxel barn skin, review round 1 (independent reviewer, 24 November 2026)

- App tested: /home/claude/vox/dist/index.html, sha256 230e42b65fc3fccd9e1c8e4a4454625fb6781e7abccd2e90ef4f9ba38dc2aa7b (not rebuilt)
- Old app for comparison: /home/claude/vox/review-old/index.html, sha256 e5b58f961611f8760e29edf6690cd5dac3371e1cef1555f0af99a51d2735de4b
- Window sizes: 1280x720, 1440x800, 1920x1080 (deviceScaleFactor 1). Headless Chromium through Playwright. Every request other than file:, data: and blob: was refused. The app asked for nothing except its own file.
- Inputs: my own fake Web MIDI input. Every hit and menu action was a 0x99 note-on message given to the app's `onmidimessage` after the app's own Connect kit button was pressed. I set runs up with app internals (openReady, rd, prefs) and read state from them (game, SK, lastResult). The builder's check scripts were not run.

Failures in short: 16.4, 16.5, 16.6 and 16.10 fail. 16.1, 16.2, 16.3, 16.7, 16.8 and 16.9 pass.

## Tests

**16.1 PASS.** Reading: the barn parts must all be visible in Play, drawn by the app, with no image file and no request other than the app file.
- What I did: took Play screenshots at all three sizes and searched the app file for images.
- What I saw (shots/big-top.png, shots/A-02.png):
  - Horizontal wooden planks and timber beams.
  - Grey stone-block pillars at both sides.
  - Hanging lanterns with a glow.
  - Two teal banners with a drum and crossed-sticks emblem.
  - A night-sky window at the centre and side windows.
- Requests: the only one in the log was the app file itself.
- Images: the app file holds no `data:image`. Its only `url(` is the inline woff2 font.
- No "Minecraft", "Mojang", "creeper", "villager" or "steve" strings in the file. The logo reads "DRUM HERO" in the app's own block font.
- The banners are partly hidden behind the balcony crowd in Play, but they are visible.

**16.2 PASS.** Reading: at least 20 people, on both sides and on the balcony, each with a different sprite, bobbing with the beat while the mood is neutral.
- What I did: played c-para with a hit, hit, miss pattern so the crowd stayed in the neutral state.
- Crowd size: 36, 37 and 36 people at the three sizes. 18 or 19 are on the balcony and 18 stand in three floor rows on both sides. All are on screen.
- Distinct looks: 36 of 36 (37 of 37) idle sprites are pixel-distinct.
- Beat: the crowd canvas differed between beat phase 0.25 and 0.75 and repeated every two beats. The page body had no mood class the whole time.
- Shots: shots/A-02.png, shots/big-top.png.

**16.3 PASS.**
- Cheer: I missed 24 notes (boo), then hit everything on time. The cheer state began at the very sample where the streak reached 16 (song time 7527 ms; 11045 ms in another run). That is within one 40 ms sample, so well inside one second.
- Cheer pose: arms up and jumping (shots/A-15.png, shots/big-cheer-left.png).
- Warm light: mean RGB of the same wall patch was 68,47,27 when neutral, 92,63,31 when cheering and 57,48,58 when booing.
- Confetti (Effects Full): 80 pieces fell at streaks 25, 50, 75 and 100, and at no other time.

**16.4 FAIL.** Reading (the stricter one): each of the named signs must be recognisable on screen. That means a visible thumbs down, angry faces and cooler light, then a tomato that lands off the lanes and splats.
- Passing parts:
  - Boo began at the third straight miss, about 0.37 s after the first miss.
  - The first tomato was in the air 0.4 s later. Tomatoes then came every 1.3 to 3.1 s.
  - Every tomato landed outside the highway's outer edge and left a splat for about 2.6 s. Sampling every 40 ms, no splat centre was ever inside the lanes; at worst a splat's outer pieces reach the rail.
  - Angry brows and frowns are visible, and the light turns cooler (shots/boo-vs-cheer.png).
  - With Effects Reduced: no tomatoes and no confetti in the whole run (maximum count 0), while the crowd still changed between boo, idle and cheer, both pose and colour (shots/C1-boo-cheer.png).
- Why it fails: I could not make out a thumbs down at any size.
  - The boo pose is an arm hanging at the side with a 3x3 pixel fist, which reads as a hand at rest (shots/boo-front.png, shots/boo-right.png at 1920x1080).
  - The front person's boo hand is hidden behind the highway rail.
  - About a quarter of the crowd keeps the idle pose and face while booing (by design in skCrowdFrame).
- This is a judgement on how it looks. If the owner accepts the side fist as a thumbs down, the rest of 16.4 passed.

**16.5 FAIL.** Several clauses fail when I look at the frames:
1. **Notes look see-through over the kick bar.**
   - Ghost notes (velocity under 55) are drawn at 0.65 opacity and cross-stick notes at 0.55.
   - In g-verse (ghost hi-hats on the kick), the orange kick bar shows plainly through the hi-hat cymbal (shots/verse-ghost-zoom.png, from shots/verse--300.png).
   - The test says "no note looks see-through over it".
2. **Accented cymbals are featureless white blobs.**
   - Every cymbal note above velocity 108 (accent rim light) is drawn as a flat white ellipse: no visible metal, no bell, no lane colour.
   - Seen as the Crash 1 accent in g-chorus and c-around, and the Ride accent in s-68ride (shots/ride-white-zoom.png, shots/chorus--600-crop.png, shots/A-15-crop.png).
3. **Cymbals are not in their lane's colour.** All plain cymbals render gold whatever their lane: Crash 2's green lane and Ride's brown lane both show gold discs (shots/swell-10200-crop.png, shots/ride-1500-crop.png). The test asks for each lane "in its own colour". This counts against 16.5 under the strict reading but matters less than items 1 and 2.
4. **Floor.** It is a perspective view with lane-tinted mid-tone stripes. Drums do cast soft shadows. It is darker than "a light satin surface"; I note this but did not fail the test on it alone.

These parts pass:
- Eight lanes in the stated order, each with its own colour.
- Drum notes are modelled drums with visible sides, coloured shell, lighter head, chrome hoop and lugs (shots/snmiss-strip.png).
- Home plates are chrome hoops or rings with an inner frame in the lane colour.
- Name plates sit below the plates in smooth type.
- The kick is one bar across all eight lanes, drawn beneath the other notes and under the home plates.
- The flat view works (shots/flat-11000.png).

**16.6 FAIL.** Reading: this applies to every note kind, cymbals included.
- Drum notes behave as stated (shots/j-strip.png, c-around Tom 1):
  - 0 ms: the note lights cyan at the hit line and the word is Perfect!.
  - +60 ms: lit cyan, Good.
  - -100 ms: an orange note and the word Early.
  - +100 ms: an orange note and the word Late.
  - No hit: a red note with a cross, and the word Miss.
- Cymbal notes do not (shots/c-strip.png, Hi-hat):
  - A late hit at +100 ms leaves the cymbal its usual gold. Only a small orange mark appears, so the note does not turn orange.
  - A missed cymbal is gold with a pink tinge and a red cross at the hit line. Once past the hit line it is plain gold (shots/ride-miss-zoom.png; shots/c-none-450.png).
  - So missed cymbals do not "turn red", and late cymbals do not "turn orange".
- The judgement words were always right: Perfect!, Good, Early, Late, Miss.

**16.7 PASS.** In every Play shot at all three sizes:
- A streak banner at the top centre, with the judgement word under it.
- The score in a box at the top right, with the ×multiplier under it.
- The star meter at the top left, under the logo (shots/A-15.png, shots/big-top.png, shots/flat-11000.png).
- Small issue: the balcony crowd's heads overlap the star meter at 1280x720 (see Concerns).

**16.8 PASS.**
- Library rows are wooden signs (shots/lib-songs-1280.png).
- The focused song's art and "72 BPM" sit at the right. The art changed for each of 5 songs I stepped through with pads: 5 distinct pictures, each with its BPM.
- Ready showed the same art as the Library for the same song: canvas data identical (shots/ready-1280.png).
- Continue on Home led by MIDI Snare to Ready for the same song (g-wash) with identical art.
- All 83 charts give pixel-distinct art (contact sheet: shots/art-sheet.png). They are visibly varied, though landmarks repeat.
- After a reload, every chart's art and the Continue tile were identical to before.

**16.9 PASS.**
- Timing and scoring: I played the same scripted MIDI performances in the old app and the new one and compared results note for note.
  - Charts: rud2, rud20 (flams and grace notes), s-34 (3/4) and g-verse (cross-stick and ghost notes).
  - Performances: on time; 40 ms early; 90 ms late; 110 ms early; 130 ms late; ±70 ms seeded jitter; every 4th note missed with the rest 30 ms late; and a mixed pattern (0, -60, +100, miss, +20, -100, +50, miss).
  - In all 22 runs these were identical: perfect, good, OK and miss counts, stars, score, accuracy, every note's grade, and every note's hit offset (0 ms difference). Differences found: 0.
- Frame times at 1920x1080, measured by me with requestAnimationFrame intervals after the first second, with all hits sent as MIDI:
  - Densest chart by notes per second, rud14 (8.4 notes a second): p95 16.8 ms, maximum 33.4 ms, no frame over 50 ms.
  - Busiest multi-lane chart, b-big: p95 16.8 ms, maximum 33.4 ms, no frame over 50 ms.
- I did not run the builder's Stage 1 to 5 rig scripts (the brief says they are not evidence). This verdict rests on my own comparison and frame-time measurement, as the brief's note for 16.9 directs. The amended tests 4.x and 5.x were not re-run one by one.

**16.10 FAIL.**
- What I did: at all three sizes I opened, by MIDI pads, Home, Library (headings, categories, songs, info panel, Rudiments), Ready (with a long title), Results and its details, the Settings rail and each of the 12 Settings sections. For each I took a screenshot, checked for scrolling regions, checked for text outside its box and compared with the old app.
- Wooden look: every screen keeps it.
- Failures:
  - **1440x800, every Settings section:** the Settings rail overflows and scrolls (scrollHeight 667 against 660). The last rail sign, "History", is cut off at the bottom (shots/m-new-1440-set-play.png). The old app has no such overflow at 1440x800, so this is a regression.
  - **Settings, Kit, all three sizes:** the right pane scrolls (for example setPane 1441 against 892 at 1920x1080), with the "Hi-hat pedal" row cut at the bottom (shots/m-new-1920-set-kit.png). The old app scrolls here too, so this is not new, but the test says "nothing scrolling".
- No other screen scrolled. No text spilled out of its box on any other screen or section.
- Screenshots: shots/m-new-<size>-<screen>.png. Data: menus-new.json and menus-old.json.

## Concerns outside the tests
- A missed note keeps sliding past the hit line and is drawn over its lane's name plate, hiding the plate briefly (shots/ride-miss-zoom.png, shots/snmiss-strip.png).
- At 1280x720 the balcony crowd's heads sit over the star meter, and the multiplier bar runs across the balcony people, which makes them harder to read (shots/A-15.png).
- The struck-note glow on cymbals is pale yellow-white, close to the white accent blob, so hits and accents look alike.
- Minecraft: no names, logo or textures were found. The style is generic blocky voxel. The people have square heads and simple faces, not the long-nosed villager design. The look is close in spirit to Minecraft but I saw nothing copied.
- Not checked in this round, for lack of time: the red message strip over Play, the paused state, loop mode, very slow and very fast songs in 3D, and a long user title in Play. I report no verdict on these.

## Scripts (all in /home/claude/review-m16)
- lib.js: fake MIDI with note-on messages, network blocked.
- explore.js, lanes.js: setup and listing.
- playA.js: miss, streak, miss run with sampling and screenshots each second.
- shotsAt.js: screenshots at chosen song times with a chosen timing offset.
- playC.js: tomatoes, splats against lane edges, confetti, Effects Full or Reduced.
- crowd.js: crowd count, distinct sprites, beat bobbing.
- art.js: song art in the Library, Ready and Continue, and after a reload.
- score.js: old against new scoring, note for note (outputs score-old.json, score-new.json).
- perf.js: frame times.
- menus.js: menu and Settings layout at three sizes.

Screenshots are in /home/claude/review-m16/shots.
