VERDICT: FAIL

M17 Xbox 360 era look, review round 2 (independent reviewer, 25 November 2026)

- App tested: /home/claude/vox/dist/index.html, sha256 03ddff0e327fc9cebbf03ccb8fdfbe36b5ffb14a18fb7894d54ddf7c18a88920 (not rebuilt).
- Comparison build: M16 /home/claude/vox/logs3/app.html, sha256 b822d449e38830b39554ee62f2d615eb1aa8b40bb53e0f184cff000c9a61a146.
- Window sizes: 1280x720, 1440x800 and 1920x1080. Headless Chromium through Playwright, deviceScaleFactor 1, one browser at a time.
- Network: every request other than file:, data: and blob: was aborted and logged. In every run the only request was the app file, and 0 were refused.
- Inputs: my own fake Web MIDI kit (lib.js). I pressed the app's Connect kit button.
  - Every menu action and every hit was a 0x99 note-on, time-stamped, handed to the input's `onmidimessage`.
  - The message log held only status 0x99. Counts matched the scheduled hits plus the Snare that starts each run: 121, then 242 in the perf runs; 65/93/126/217/346 in the score runs.
- I used app internals only to set runs up (openReady, prefs, go, showBanner) and to read state (SK, game, lastResult, C3). I did not run the builder's check scripts.
- The crowd's picture sheets were ready 21 to 25 s after load.

Summary: 17.2, 17.3, 17.4, 17.5 and 17.8 pass. 17.1, 17.6, 17.7 and 17.9 fail.

Round 1 items, checked again:
- **Frame times: fixed.** p95 is 16.8 ms, the same as M16.
- **Crowd after a switch to Flat or a resize: fixed.**
- **Text shadows: fixed.** All 934 menu text nodes per size carry a shadow.
- **Monospace Kit text: fixed.** Exo 2 only.
- **Flat-view rectangles: fixed.** Snare and tom notes and plates are now round. But flat and stand-in drums have no lugs and no chrome hoops (17.9).
- **Clapping: improved, but not fixed for every person.** Some wide-bodied people still cross their forearms instead of clapping (17.6).
- **New regression:** the focused "RUDIMENTS" heading now breaks mid-word (17.1, 17.7).

## Tests

**17.1 FAIL.**
- Reading (strict):
  - every text node on every menu screen, every Settings section, Results and the Play overlays must be a smooth bold face (not the pixel font), with a soft shadow, at or above the Stage 1 minimum
  - text must fit its box. The brief's note for 17.1 and 17.2, and 16.10, say this.
- Method (menus.js), at all three sizes, by pads. 28 views per size, 934 text nodes per size:
  - Home, and Home with a message strip
  - Library: headings, categories, songs, focus moved, info panel, Rudiments heading and list
  - Ready, and Ready with Tempo being adjusted
  - Setlist and Warm-up
  - the Settings rail and all 12 sections
  - Results and Results details
- What passes:
  - **Typeface:** every node is Exo 2. No Blockhead and no monospace, Kit included.
  - **Shadows:** 0 nodes without a text-shadow, at every size.
  - **Sizes:** smallest text 16 px at 1280, 18 at 1440, 24 at 1920.
  - **Play overlays (extra.js):** streak, judgement word, Score label, multiplier, section tag and lane plates are Exo 2 800 with a shadow. The score digits have `text-shadow: none` but a `filter: drop-shadow`, which I accept as a soft shadow.
  - The type is smooth in every screenshot.
- **Why it fails:** the focused Library heading "Rudiments" does not fit its board.
  - It breaks mid-word as "RUDIMENT / S" at all three sizes (shots/menus/crop-rud-heads.png, crop-rud-heads2.png, shots/rud-head-new.png).
  - Cause: Range client rects 2 with `word-break: keep-all; overflow-wrap: anywhere` in the new app. The M16 build shows it on one line (rects 1, shots/rud-head-m16.png).
  - Under a looser reading (only text drawn outside its box counts), 17.1 would pass.
- Other spills found were only the line boxes of large titles (Continue, the Ready title, Home tiles at 1920), 4 to 7 px taller than the element. Nothing looks cut.
- Data: menus-new-*.json.

**17.2 PASS.**
- Reading: panels, rows and buttons must have a light top edge and a dark bottom edge, smooth grain, a soft drop shadow, and a gold glow when focused.
- What I saw:
  - Every tile, row, song sign, Settings row and button is a rounded wooden board, with a lighter top line, a darker lower band, smooth fine grain and a soft shadow on the blurred barn.
  - The focused item has a gold ring and a warm glow (Retry, Continue, focused song, Settings section).
- Screenshots: shots/menus/MONTAGE-new-1280.png, MONTAGE-new-1440.png, new-1920-26-results.png.

**17.3 PASS.**
- Reading: in Full effects, the Results stars must be 3D gold (shaded faces and a highlight) when earned and dark metal when not, appearing one by one with a short shine.
- 5-star run at 1440 (stars.js; shots/res5-seq-MONTAGE.png, 150 to 2500 ms after Results):
  - All five start as dark faceted metal.
  - They light one at a time at about 450, 700, 950, 1200 and 1450 ms, each with a white sparkle that fades.
  - They end as faceted gold stars with light and dark faces.
- 1-star run at 1920 (shots/res-seq-MONTAGE.png): star 1 lights with a shine; stars 2 to 5 stay dark metal.

**17.4 PASS.**
- Reading: behind every menu, a lit 3D barn drawn by the app, with no image, video or network, softly blurred, with warm lanterns and no visible pixel blocks at 1920x1080.
- File check:
  - 0 `data:image`, 0 `<img`, 0 `<video`.
  - The only `url(` values are three inline woff2 fonts.
- Page check: document.images 0, videos 0. The canvases are barn, barnBlur, crowd, emblem and contArt. Requests: the app file only.
- With the menu screens hidden (shots/barn-behind-menus-1920.png):
  - The barn is softly blurred, with lanterns glowing warm, banners, a window, the balcony and a hazy back crowd.
  - No pixel blocks are visible.

**17.5 PASS.**
- Reading: in Play, sculpted-clay blocky people with these features:
  - squarish heads, boxy torso, block limbs, softened edges, a matte surface
  - no spheres or capsules and no voxel grid
  - at least 20 modelled people, each with their own look, plus a hazy back crowd
  - nothing copied from another game
- Meshes and looks (sheets.js):
  - Every part of every person, in all 6 moods and 4 frames, is the soft-block `vox` mesh (33,424 parts; 0 sphere, capsule or disc).
  - 36 people, with 36 distinct looks.
- Sheets and Play shots (shots/sheet-*.png, mood-1920-full-*.png): squarish heads, boxy bodies, block limbs, rounded edges and a matte, slightly lumpy clay surface, with no grid. The hazy dark back crowd is seen behind the balcony and the floor rows.
- People count:
  - 36 modelled people at 1920: 18 on the balcony and 18 on the floor.
  - 37 at 1440.
  - I counted all modelled people as the "front rows", against the hazy back crowd. If only the floor rows count, that is 18.
- Round 1 cases (views.js):
  - **Flat chosen, straight into Play:** the crowd is drawn (198,969 sampled crowd pixels; 726 person draws in 2.5 s). The flat set's own sheets were not ready, so pictures at the old size are scaled (shots/flat-1920-b.png).
  - **Resize during a song** (1920 to 1440, then to 1280): the crowd stays (shots/resize-1440-a.png, resize-1280-a.png).
  - **Straight after load** (allowed by the brief): no crowd until the sheets are made, about 21 to 25 s.
- Nothing from Minecraft or another game: no names in the file, and no villager noses or robes.

**17.6 FAIL.**
- Reading (strict): in Full effects:
  - every mood must show its named action at 1x: excited (jumping, arms up), happy (clapping), neutral (swaying), hesitant (arms crossed, heads shaking), angry or mocking (fists shaking, thumbs down, pointing and laughing, tomatoes)
  - a change spreads over about a second
  - Effects Reduced keeps the poses and drops jumping, tomatoes and confetti
- Method (mood.js): c-song at 1920. Each MIDI hit's timing (0, 50 or 100 ms, or no hit) was chosen from the live mood to hold each mood. Each person's mood was sampled every 40 ms (mood-1920-full.json).
- Moods held (people at the end of each phase):

  | Mood | People |
  |---|---|
  | neutral | 36 |
  | happy | 36 |
  | excited | 31 (+5 happy) |
  | hesitant | 31 (+5 neutral) |
  | angry | 27 (+9 mocking) |
  | mocking | 29 (+7 angry) |

- Poses at 1x (shots/crop-L-*.png, crop-R-*.png, mood-1920-full-*.png):
  - Excited: arms up, jumping.
  - Hesitant: arms crossed.
  - Angry: a raised fist.
  - Mocking: arms out with thumbs down, or pointing.
  - A tomato thrown and splatting beside the lanes (max 1 in the air, 2 splats).
  - Confetti: 80 pieces at a streak of 25.
- Spread: each change ran over about 0.45 to 1.0 s, with at most 3 to 6 of 36 people changing in one 40 ms step.
- Effects Reduced, 1440 (mood-1440-red.json, shots/reduced-poses.png):
  - 0 tomatoes, splats or confetti, even at a streak of 39.
  - Poses still change: excited arms up, angry, mocking.
  - People stay in frame 0, so there is no jumping.
- **Why it fails: happy.** It is much better than round 1, but not every happy person claps at normal size.
  - All happy people share one frame per redraw (clap.js), stepping 0-1-2-3-2-1 on the beat. Each person has their own phase baked into the sheets.
  - For many people (the green front-right man, the purple and blue middle row) the hands go wide at shoulder height, then come in to the chest. In motion at 1x this reads as clapping (shots/clap-R-seq.png).
  - For wider-bodied people the hands pass each other and the forearms cross in an X at the chest, instead of meeting palm to palm:
    - The most prominent figure, the large front-left man in the orange shirt, is crossed in 3 of his 4 frames.
    - The man in the cream shirt is crossed in 1 of 4.
    - Shots: shots/happy-vs-hes-sheet.png (1x sheet cells, happy 0 to 3 against hesitant), clap-orange-8.png (8 Play screenshots at 1x), clap-1x-pair.png.
  - At 1x the orange man reads as arms crossed or hugging, close to his hesitant pose. This is the same fault as round 1, now on fewer people.
  - Under a looser reading (the crowd as a whole reads as clapping), this item would pass.

**17.7 FAIL.**
- Reading:
  - M16's tests 16.1 to 16.10 still hold, with 16.2 replaced by 17.5.
  - Timing and scoring are unchanged, judged by my own old-against-new comparison, as the M16 and M17 round 1 reviewers did (the builder's rigs are not evidence).
- **Fails on 16.10:** "no text spilling out of its box". The new "RUDIMENT / S" break (see 17.1) is a text-fit regression from M16, which shows the word on one line.
- What holds:
  - **Scoring (score.js, score-run.txt): 5 scripted MIDI performances in the M16 build and the new app:**
    - rud2 at 0/−40/+90/−110/+130 ms
    - rud20 mixed with a miss
    - s-34 with every 4th note missed
    - g-verse at ±36/70/76 ms with misses
    - c-around at 76/110/±121/0 ms with misses

    Stars, score, accuracy, effort and the whole Results text were identical in all 5 runs (0 differences).
  - **16.9:** frame times meet 5.7 (see 17.8).
  - **16.1:** barn parts are seen in Play, with no image or request.
  - **16.3 / 16.4:** cheer, boo, tomatoes, confetti and Reduced (see 17.6).
  - **16.5:** eight lanes in colour, 3D drums and cymbals, round plates, the kick bar under everything. Flat works.
  - **16.7:** streak banner at top centre with the word under it, score box top right with ×multiplier, star meter top left (shots/play-1920-overlays.png).
  - **16.10, the rest:**
    - No page scroll on any screen at any size.
    - The only scrolling regions are Settings, Kit (`setPane`, `log`), as in M16.
- Not fully re-checked this round:
  - 16.6: only seen in passing (Perfect!, lit notes, red missed notes).
  - 16.8: song art present on Library, Ready and Home. No reload comparison.

**17.8 PASS.**
- Reading: on the densest chart at 1920x1080, p95 frame time of 20 ms or less and no frame over 50 ms after the first second; the app works with outside requests refused.
- Method (perf.js):
  - Densest chart: rud14 (charts.js; about 8.4 notes a second).
  - 1920x1080, 3D, every hit on time by MIDI (120 of 120 Perfect).
  - Frame times are requestAnimationFrame deltas from 1 s after the start to the end.
  - In the new app the crowd sheets were ready first.

  | App | Run | Frames | p50 | p95 | Max | Frames over 20 ms | Frames over 50 ms |
  |---|---|---|---|---|---|---|---|
  | M17 | 1 | 768 | 16.7 | 16.8 | 50.0 | 13 | 0 |
  | M17 | 2 | 768 | 16.7 | 16.8 | 33.4 | 30 | 0 |
  | M16 build | 1 | 768 | 16.7 | 16.8 | 33.4 | 12 | 0 |
  | M16 build | 2 | 768 | 16.7 | 16.8 | 33.4 | 20 | 0 |

- One frame in M17 run 1 was 50.0 ms, exactly at the limit, not over it.
- Outside requests were refused in every run; the app worked (1 request, 0 refused). perf-run.txt.

**17.9 FAIL.**
- Reading (strict, as round 1): "every snare and tom note is a modelled round 3D drum (... chrome hoops, tension lugs)" and round plates with a chrome hoop, in every view the app offers and at all times during Play.
- **3D view, normal play:** passes.
  - Lathed round drums with a coloured shell, visible side, light head, chrome hoops and lugs.
  - Plates are round chrome hoops with a glowing ring in the lane colour.
  - The kick is one bar across all eight lanes, beneath the other notes.
  - Shots: shots/play-1920-overlays.png, mood-1920-full-*.png.
- **Why it fails:**
  1. **Flat view** (shots/flat-1920-b.png, flat-crop-snare.png):
     - Notes are now round (a red shell between two ellipses, a light head, a white rim), with no rectangles.
     - But they have no tension lugs and no chrome hoop.
     - The snare and tom plates are thin coloured ellipse outlines with no chrome hoop.
  2. **3D view after a resize:** the flat stand-in drawing is used for snare and tom notes (no lugs or chrome) while their 3D pictures are remade.
     - In standin.js, after a resize at 4 s, gem() drew snare and tom notes 131 times, from 0.28 s to 12.1 s after the resize.
     - On screen it is a flat red pill (shots/standin-1440-300ms.png, standin-crop.png). Cymbals are also drawn as flat stacks.
     - This did not happen in runs without a resize (0 stand-in draws, even straight after load).
- Under a looser reading (only "no rectangles", and the 3D view at steady state), 17.9 would pass.

## Concerns outside the tests
- **People stuck in an old mood.** When the crowd mood flickers faster than a person's own delay (up to 0.9 s), that person never switches. In one run, 5 people stayed happy or excited for about 8 s while the rest of the crowd went neutral, angry and mocking. This is because `p.c3.at` is pushed back on every change of target. Mixed real playing can cause this.
- **After a resize, all notes are 2D stand-ins for up to about 12 s** (see 17.9), and the crowd is scaled from the old pictures until it leaves Play.
- **No crowd for about 21 to 25 s after load** if a song starts at once (the brief allows this).
- **Fonts not embedded:**
  - Info-panel channel names ask for Exo 2 weight 400, and some titles 700 or 900. Only 600, 800 and 800 italic are embedded, so the browser uses the nearest face.
  - The CSS still names `ui-monospace` for `#log` and `td.notes`, but it is overridden: computed fonts were Exo 2 everywhere.
- **The Kick plaque in Play is 15.4 px at 1920**, under 16 px. It is not a menu text, and not in 17.1's list.
- **Song art is still 48x48 pixel art** on Library, Ready and Home. It is the most "16-bit" thing left on the menus (16.8 asks for pixel art).
- **The menu corner crowd keeps its mood after Results:** after a 1-star Results, Home showed the corner people with arms crossed.
- **Effects Reduced** freezes everyone in frame 0, so there is no swaying, clapping or head shaking; poses still change.
- **Minecraft:** nothing found (minecraft, mojang, creeper, villager, enderman, notch: 0 hits). The block people and barn are generic and nothing looks copied.
- **Checked and fine:**
  - paused (Escape) in Play
  - a message strip on Play and on Home
  - reload
  - Flat view with misses
  - resizes to 1440 and 1280 mid-song
  - no page errors in any run
- **Not checked:** loop mode, very slow songs, long user titles, worship pack charts, 1024x768.

## Scripts (all in /home/claude/review-m17-r2)
- lib.js: fake MIDI kit (0x99 note-ons with time stamps), network refused, run setup and helpers.
- explore.js, charts.js, charts2.js: first look, chart density and lengths.
- perf.js: frame times, new against M16 (perf-run.txt).
- mood.js: holds each mood by MIDI timing; samples moods, spread, tomatoes and confetti (mood-1920-full.json, mood-1440-red.json, shots/mood-*.png, crop-*.png).
- clap.js, sheets.js: happy-pose frames at 1x, sheet export, mesh and look counts (shots/clap-*.png, sheet-*.png, happy-vs-hes-sheet.png).
- views.js, standin.js: Flat view, resize during Play, stand-in drum counts (shots/flat-*.png, resize-*.png, standin-*.png).
- menus.js: every menu screen and Settings section at three sizes (menus-new-*.json, shots/menus/).
- rudm16.js: Rudiments heading, M16 against new.
- extra.js, stars.js: Play overlay text, pause, strip, reload, barn behind menus, Results star sequences.
- score.js: M16 against new scoring (score.json, score-run.txt).
