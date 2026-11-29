VERDICT: FAIL

M17 Xbox 360 era look, review round 1 (independent reviewer, 25 November 2026)

- App tested: /home/claude/vox/dist/index.html, sha256 b097e8bdaa762e1db2a9448c5ee3ee07a9ceba555601cf96320c593f51e66966 (not rebuilt).
- Comparison: M16 build /home/claude/vox/logs3/app.html, sha256 b822d449e38830b39554ee62f2d615eb1aa8b40bb53e0f184cff000c9a61a146.
- Window sizes: 1280x720, 1440x800 and 1920x1080, deviceScaleFactor 1, headless Chromium through Playwright. One browser at a time.
- Network: every request other than file:, data: and blob: was refused and logged. In every run the only request was the app file, and nothing was refused because nothing else was asked for.
- Inputs: my own fake Web MIDI kit (lib.js). I pressed the app's Connect kit button. Every menu action and every hit was a 0x99 note-on, time-stamped, handed to the input's `onmidimessage`.
  - The message log in score.js held 65, 130, 195 ... 535 messages: the scheduled hits plus one Snare per run to start it. The only status byte seen was 0x99.
  - I used app internals only to set runs up (openReady, rd, prefs, go, st) and to read state (SK, game, lastResult, C3).
  - I did not run the builder's check scripts.
- The crowd's picture sheets took 27 to 28 s after load on this machine.

Summary: 17.2, 17.3 and 17.4 pass. 17.1, 17.5, 17.6, 17.7, 17.8 and 17.9 fail. In short:
- 17.8 / 17.7: frame times on the densest chart have regressed to p95 33.3 ms. The M16 build measures 16.8 ms on this machine.
- 17.6: the happy crowd's "clapping" reads as arms crossed.
- 17.9: in the flat view, snare and tom notes and plates are still rectangles.
- 17.5: in three normal situations there is no crowd at all in Play: just after load, after switching to Flat, and after a resize.
- 17.1: most menu text has no shadow, and the Kit section uses a second, monospace face.

## Tests

**17.1 FAIL.**
- Reading (strict): every text node on every menu screen, every Settings section, Results and the Play overlays must meet all of these:
  - be in one smooth bold typeface, not the pixel font
  - carry a soft shadow
  - be at least the Stage 1 minimum (menu text 16 px)
- Method (menus.js): at all three sizes I walked these screens by pads, and read each text node's computed family, weight, text-shadow and size:
  - Home, and Home with a message strip
  - Library: headings, categories, songs, focus moved, info panel, Rudiments
  - Ready, twice
  - Setlist and Warm-up
  - the Settings rail and all 12 sections
  - Results and Results details
- Play overlays (play.js) were read the same way.
- What passes:
  - The pixel font is gone. Blockhead appears nowhere: every menu text is Exo 2, apart from the Kit exception below.
  - The minimum size is met: smallest text 16.0 px at 1280, 18.0 at 1440, 24.0 at 1920.
  - The Play overlays are all Exo 2 800 with a shadow (streak, Streak, judgement word, Score label, multiplier, section tag), except the score digits. Those use a gradient fill in a framed box and have no text-shadow.
  - The type looks smooth in every screenshot.
- Why it fails:
  - Most menu text has no text shadow. Only headings, tile titles, buttons such as Play, screen titles and the score carry `--sh`. Text nodes without a shadow, at 1280:

    | Screen | No shadow / text nodes |
    |---|---|
    | Home | 14 of 21 |
    | Library song list | 35 of 40 |
    | Settings rail | 42 of 43 |
    | Kit section | 80 of 81 |
    | Results | 18 of 23 |

    Examples: song row titles, BPM, the Continue song name, the Settings rows, the legend.
  - Settings, Kit uses a second typeface, `ui-monospace`, for the pad-mapping note numbers and the MIDI log (14 text nodes at each size).
  - The info panel's link channel names ("Stephen Clark", "Worship Leader Hangout") are set at weight 400. Only the 600 and 800 faces are embedded, so they render at 600.
- Under a looser reading (shadows only on titles), only the monospace Kit text would stand against it.
- Data: menus-new-1280.json, menus-new-1440.json, menus-new-1920.json, menus-run-new-*.txt. Screenshots: shots/menus/new-*.png.

**17.2 PASS.**
- Reading: panels, rows and buttons must show all of these:
  - a visible light top edge and a dark bottom edge
  - smooth grain, not single-pixel blocks
  - a soft drop shadow on the background
  - a gold glow on the focused one
- What I saw at all three sizes:
  - Every tile, row, song sign, Settings section and button is a rounded wood board.
  - Each has a light inner top line, a darker lower band, fine smooth vertical grain and a soft shadow on the barn.
  - Close-up: shots/panel-crop-1920.png.
  - Full screens: shots/menus/new-1440-07-ready.png, new-1280-05-lib-songs-3.png, new-1280-19-set-4-Kit.png.
- The focused item has a gold ring with a warm outer glow on every screen I looked at: Continue, focused song row, Play, Retry, Settings section.

**17.3 PASS.**
- Reading: in Full effects, the Results stars must be:
  - rendered 3D gold with shaded faces and a highlight
  - lit if earned, dark metal if not
  - appearing one by one with a short shine
- Method: rud2 with every third note missed (2 stars), captured 100 to 3200 ms after Results opened (shots/results-1920-seq-*.png, montage shots/results-1920-seq-MONTAGE.png).
- What I saw:
  - All five begin as dark faceted metal stars.
  - Star 1 lights and swells with a white sparkle at about 450 ms, star 2 at about 700 ms. Each shine fades, leaving faceted gold stars with light and dark faces.
  - Stars 3 to 5 stay dark metal.
  - A 5-star run looks the same (shots/menus/new-1280-results-early.png, new-1280-27-results.png).
- With Effects Reduced the stars are drawn at once with no shine (code: `p = 1` when fxLow). The test does not mention Reduced.

**17.4 PASS.**
- Reading: behind every menu, the barn must be:
  - drawn by the app, with no image, video or network
  - softly blurred
  - lit by warm lanterns
  - free of single-pixel blocks at 1920x1080
- File check:
  - 0 `data:image`, 0 `<img`, 0 `<video`.
  - The only `url(` values are the three inline woff2 fonts.
  - No .png/.jpg/.gif/.webp/.mp4 names.
- Page check: document.images 0, videos 0, CSS background images with url 0. Request log: the app file only.
- The barn is the `#barn` canvas (1920x1080), shown behind the menus as a blurred copy, `#barnBlur`.
- With the menu screens hidden for the shot (shots/barn-behind-menus-1920.png, 2x zoom shots/barn-zoom2x.png):
  - The barn is softly blurred.
  - Lanterns glow warm.
  - No pixel blocks are visible.
- It reads as a room with depth: back wall, balcony, beams, floor. It is painted on a 2D canvas, not rendered in WebGL. I accept it as "a lit 3D scene drawn by the app".
- The song art on Library, Ready and Home is still 48x48 pixel art with visible blocks. That is not the barn; see Concerns.

**17.5 FAIL.**
- Reading: the crowd during Play must be sculpted-clay blocky people, with all of these:
  - squarish head, boxy chest and waist, block limbs, softened edges, matte clay surface
  - no spheres or capsules, no voxel grid, no pixel blocks
  - at least 20 modelled people, each with their own look, plus a darker, hazy back crowd
  - nothing copied from another game

  It must hold whenever the player is in Play. The brief allows only the first load (about a minute) for the pictures to be made.
- What passes (after the sheets are made):
  - Every part of every person is built from the soft-block mesh `vox`, a superellipsoid of power 8. I counted 8,356 parts over six moods; no sphere, capsule or disc mesh is used.
  - Squarish heads, boxy torsos, block arms and legs, softened edges.
  - The shader adds gentle lumps and colour variation. The surface reads matte, with no grid or pixel blocks (shots/zoom-front-person.png, shots/SHEET-moods-big.png, sheet-*.png).
  - 36 modelled people: 18 on the balcony and 18 on the floor (10, 6 and 2 in three rows). All 36 have different looks (36 distinct specs).
  - A dark, blurred back crowd of heads and shoulders stands behind the balcony and floor rows (shots/barn-behind-menus-1920.png, crop-mocking-balc.png).
  - I saw nothing from Minecraft or another game.
- Why it fails: the sheets are made only off the Play screen, for one exact layout. In three ordinary situations Play shows **no crowd at all** (0 people, empty barn) until the player leaves Play for about 20 seconds (extra.js):
  - Starting a song straight after load: shots/x-play-at-once.png. The brief allows this case.
  - Turning Settings, Play, Highway to Flat. The Flat layout is a different crowd set, which was not ready (it took another 21 s at Home). Going straight to Play would show no crowd.
  - Resizing the window during Play (1920x1080 to 1440x800): the crowd vanished and stayed away for the rest of the song (shots/x-resize-1440.png).
- Count reading: if "front rows" means the floor rows only, that is 18 people, under 20. I used the reading "the modelled people as against the hazy back crowd" (36), so this was not part of the fail.

**17.6 FAIL.**
- Reading: in Full effects, all of these:
  - five or more moods that follow the playing, each with the named action visible on screen:
    - excited: jumping, arms up
    - happy: clapping
    - neutral: swaying with the beat
    - hesitant: arms crossed, heads shaking
    - angry or mocking: fists shaking, thumbs down, pointing and laughing, tomatoes
  - a change spreading over about a second
  - Reduced keeping the poses and dropping jumping, tomatoes and confetti
- Method:
  - mood.js and mood2.js run c-song with a closed-loop controller that picks each MIDI hit's timing (0, 50, 100 ms or no hit) from the live mood, to hold each mood about 6 s.
  - Each person's mood was sampled every 40 ms.
  - Data: mood2-1920-full.json. Shots: shots/m2-1920-full-*.png and crops c2-*.png.
- Moods seen. Each was held, with these shares of the 36 people:

  | Mood | People |
  |---|---|
  | neutral | 36 |
  | happy | 36 |
  | excited | 31 (+5 happy) |
  | hesitant | 31 (+5 neutral) |
  | angry | 27 (+9 mocking) |
  | mocking | 29 (+7 angry) |

- Poses on screen:
  - Excited: arms up, jumping.
  - Hesitant: arms crossed, heads turning.
  - Angry: one fist raised and shaking.
  - Mocking: arms out with thumbs down, or pointing and laughing.
  - Tomatoes thrown and splatting beside the lanes (shots/mood-1920-full-angry.png). Confetti: 80 pieces at streak 25.
- Spread: on each target change the people switched over about 0.6 to 0.94 s (first switch at 0 to 165 ms, median about 0.45 s, last at about 0.9 s). The most people changing between two 40 ms samples was 10 of 36.
- Effects Reduced (1440, extra.js):
  - 0 tomatoes or splats and 0 confetti, through cheer and boo.
  - Poses still changed (excited arms up, then mocking thumbs down).
  - People were frozen in frame 0, with no jumping.
- **Why it fails:** "happy (clapping)" does not read as clapping.
  - In all four frames the hands stay together at the chest, with forearms crossing (shots/happy-vs-hesitant.png, SHEET-moods-big.png row 2).
  - On screen at 1x it looks almost the same as the hesitant arms-crossed pose (shots/c2-happy1a-right.png against c2-hesitant4b-left.png).
  - The hands never visibly come apart and meet.

**17.7 FAIL.**
- Reading: 16.1 to 16.10 still hold, with 16.2 replaced by 17.5. Timing and scoring must be unchanged, judged by my own old-against-new comparison; the builder's rigs are not evidence and were not run.
- Fails on 16.9: frame times (see 17.8).
- Also, 16.2's replacement, 17.5, fails.
- What still holds:
  - **Scoring (score.js), 8 scripted MIDI performances in the M16 build and the new app:**
    - rud2 at 0, −40, +90 and −110/+130 ms
    - rud20
    - s-34 with every 4th note missed
    - g-verse at ±36/70/76 ms with misses
    - c-around at 76/110/±121/0 ms with misses

    For all 578 notes, offset and points were identical. Perfect/good/OK/miss counts, score, stars, accuracy and effort were also identical. 0 differences (score-run.txt).
  - **16.1 barn:** walls, beams, stone pillars, lanterns, teal drum banners and windows are seen in every Play shot. No image file, no request.
  - **16.3 / 16.4:**
    - Cheer: arms up, warm light, confetti at 25.
    - Boo: cooler light and a tomato within about 1 s. It landed beside the lanes and splatted (mood-*.json: max 1 tomato in the air, 2 splats).
    - Reduced: no tomatoes or confetti, and the poses change.
  - **16.5:** 3D highway, cymbal discs, round 3D drums, the kick bar across all lanes beneath the plates. The flat view works (but see 17.9 and 17.5).
  - **16.7:** streak banner at top centre with the word under it, score box top right with the multiplier, star meter top left.
  - **16.10:**
    - No page scroll on any screen at any size.
    - The only scrolling regions are Settings, Kit (`#setPane`, `#log`), at every size. That is exactly the same set as the M16 build.
    - Text outside its box: only the line boxes of large titles ("Continue", "Library", the Ready title), 4 to 7 px taller than their element. Nothing looks cut.
- Not fully re-checked this round:
  - 16.6: only seen in passing (lit notes, Perfect!/Good/Early/Late/Miss words, a red missed note).
  - 16.8: art seen on Library, Ready and Home; no reload check.

**17.8 FAIL.**
- Reading: p95 frame time of 20 ms or less and no frame over 50 ms after the first second, on the densest chart at 1920x1080, plus working with no network.
- Method (perf.js): rud14 (120 notes in 13.7 s, 8.75 a second, the densest per M16 round 3) at 1920x1080, 3D, every hit by MIDI on time. Frame times were taken from requestAnimationFrame deltas after the first second of the song. In the new app the crowd sheets were ready first.

  | App | Run | Frames | p50 | p95 | Max | Frames over 20 ms | Frames over 50 ms |
  |---|---|---|---|---|---|---|---|
  | new (M17) | 1 | 703 | 16.7 | **33.3** | 50.1 | 58 | 1 |
  | new (M17) | 2 | 704 | 16.7 | **33.3** | 50.0 | 55 | 0 |
  | M16 build | 1 | 737 | 16.7 | 16.8 | 50.0 | 25 | 0 |
  | M16 build | 2 | 732 | 16.7 | 16.8 | 50.0 | 30 | 0 |

- On the same machine the M16 build meets 5.7 and M17 does not: p95 is 33.3 ms. About 8% of frames miss a 60 Hz frame, against about 4% for M16. Run 1 also had one frame of 50.1 ms, over 50.
- No network: every run had outside requests refused and the app worked (0 refused, 1 request).
- perf-run.txt.

**17.9 FAIL.**
- Reading: every snare and tom note, and the snare and tom plates, must be round in every view the app offers. No rectangle anywhere ("make all the drum parts round, no rectangles").
- 3D view (shots/play-1920-3d-*.png, mood shots):
  - Snare and tom notes are lathed round drums: coloured shell with visible side, light head, chrome hoops, eight lugs.
  - The plates are round chrome hoops with a glowing ring in the lane colour and six bolts.
  - The kick is one orange bar across all eight lanes, beneath the other notes and the plates.
  - This passes.
- **Flat view** (Settings, Play, Highway: Flat; shots/play-1920-flat.png, x-flat-after-wait.png):
  - The snare note is a flat red rectangle with a rectangular inner frame.
  - The snare and tom home plates are rectangular outlines.
  - The code confirms it: drawBoard2d / gem() draws drums with blockPath.
  - The same 2D drawing is also used in 3D for any note whose picture is not ready yet, and in any browser without WebGL 2.

## Concerns outside the tests
- **No crowd in Play in common situations** (also the reason 17.5 fails): after load (about 28 s at 1920 on this machine), after changing Highway view, and after any window resize during or before Play. The barn is then empty. The README says this happens until the sheets exist, but a resize mid-song keeps the crowd away for the whole song.
- **Song art is still chunky 48x48 pixel art** on Library, Ready and Home (shots/menus/new-1280-05-lib-songs-3.png). Michael called the M16 look "16-bit" for chunky sprites. No M17 test covers the art, and 16.8 asks for pixel art, but it is the most "16-bit" thing left on the menus.
- **Effects Reduced freezes the whole crowd** in frame 0: no swaying, clapping or head shaking. The poses do change with mood.
- **Lane name plates use "Arial Black"**, which is not embedded. They fall back to whatever the system has, so the look varies by machine. The plates are not in 17.1's list.
- **Results stars with Effects Reduced** appear all at once, with no one-by-one or shine.
- **Mood thresholds:** "happy" in the M17 crowd exists only between mood 0.6 and 0.84 and below streak 25. In my runs it was brief unless I steered the hits.
- **Minecraft:** no name, logo, texture or villager design found (searched the file for minecraft, mojang, creeper, villager, steve, notch, enderman). The square-headed block people and the stone and plank barn are close in spirit to Minecraft, but they are generic and I saw nothing copied. The people have no long noses or villager robes.
- **Checked and fine:**
  - paused (Escape)
  - message strip on Home
  - Play at 1440 after a resize (highway fine)
  - no page errors in any run
- **Not checked:** loop mode, very slow or very fast songs (beyond rud14), long user titles, worship pack charts, 1024x768.

## Scripts and output (all in /home/claude/review-m17-r1)
- lib.js: fake MIDI kit (0x99 note-ons with time stamps), network refused, frame timer, run setup and scheduling.
- explore.js, charts.js: first look, chart list.
- menus.js: every menu screen and Settings section, three sizes, new and M16. Output in menus-{new,m16}-{1280,1440,1920}.json, menus-run-*.txt and shots/menus/.
- mood.js, mood2.js: crowd moods, spread and tomato/confetti counts. Output in mood-*.json, mood2-*.json and shots/mood-*.png, m2-*.png, c2-*.png.
- sheets.js: exports the crowd picture sheets and checks meshes and distinct looks (shots/sheet-*.png, SHEET-moods-big.png, happy-vs-hesitant.png).
- play.js: 3D and flat Play shots, Play overlay text, Results star sequence (shots/play-1920-*.png, results-1920-*.png).
- extra.js: Play right after load, flat view crowd, resize during Play, Escape, Effects Reduced (shots/x-*.png).
- barn.js: barn behind the menus at 1920 (shots/barn-*.png, panel-crop-1920.png).
- score.js: M16 against M17 scoring, note for note (score.json, score-run.txt).
- perf.js: frame times (perf-run.txt).
