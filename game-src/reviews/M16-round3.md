VERDICT: PASS

M16 Voxel barn skin, review round 3 (independent reviewer, 24 November 2026)

- App tested: /home/claude/vox/dist/index.html, sha256 b822d449e38830b39554ee62f2d615eb1aa8b40bb53e0f184cff000c9a61a146 (not rebuilt).
- Old app for comparison: /home/claude/vox/review-old/index.html, sha256 e5b58f961611f8760e29edf6690cd5dac3371e1cef1555f0af99a51d2735de4b.
- Window sizes: 1280x720, 1440x800, 1920x1080, deviceScaleFactor 1, headless Chromium through Playwright. One extra look at 1024x768.
- Network: every request other than file:, data: and blob: was refused and logged. In every run the only request was the app file.
- Inputs: my own fake Web MIDI input (lib.js). The app's Connect kit button was pressed. Every hit and every menu action was a 0x99 note-on handed to the input's `onmidimessage`, with the MIDI time stamp set to the intended time. The message counts matched the scheduled hits + 1 (the Snare that starts the run); the only status byte seen was 0x99. I used app internals only to set runs up (openReady, rd, prefs) and to read state (game, SK, geom, lastResult). I did not run the builder's check scripts.

Summary: all ten tests pass. The round 2 failures are fixed (details under 16.4, 16.6, 16.10). Several things worth the owner's attention are listed under Concerns; none of them breaks a test's wording as I read it.

## Round 2 items, checked again
- 16.4 thumbs down: changed. Each person now holds both fists out to the sides at shoulder height, outlined in dark brown, with a narrower thumb pointing down from the outer edge. At 1x I can read it as a thumbs down on the light-skinned people in the front and middle rows at all three sizes. It is weak on dark-skinned people under the blue boo light, and hidden by the railing on the balcony (see 16.4).
- 16.6 missed notes in 3D: fixed. The missed note itself turns red and slides on below the hit line (seen at +139 ms and +205 ms after its time, gone by +290 ms).
- 16.6 kick: fixed. On time, a white-hot line in an orange glow lies along the hit line over the plates. Early or late gives a flat orange bar. A miss gives a flat red bar, and the red kick beam slides on below the line.
- 16.6 first miss as a flat red frame: not seen. The first miss of every lane I captured (hi-hat, crash 1, snare, toms, kick, crash 2, ride) was a red 3D note.
- 16.10 Settings, Path: fixed. It no longer scrolls at any size, and the note under the tiers is fully shown.
- Concern, 9 misses to boo after a cheer: fixed. Now one miss drops the crowd from cheer to idle and the fourth miss makes it boo (0.5 s at 6 notes a second).
- Concern, "118 BPM" on the focused row: fixed. It sits inside its sign (shots/menus/new-1280-lib-songs-3.png).

## Tests

**16.1 PASS.** Reading: every named barn part is visible in Play, drawn by the app itself, with no image file, no request other than the app file, and no name, logo or character from another game.
- Seen in Play at all three sizes (shots/mood/1920-neutral.png, 1280-neutral.png, 1440-cheer.png):
  - plank walls and timber beams
  - grey stone-block pillars at both edges
  - hanging lanterns with a warm glow
  - two teal banners with a drum and crossed-sticks emblem (partly behind the balcony crowd)
  - a night-sky window at the centre and side windows
- File check:
  - 0 `data:image`, 0 `<img`, no .png/.jpg/.gif/.webp names.
  - The only `url(` is the inline woff2 font.
  - None of minecraft, mojang, creeper, villager, steve, notch or enderman appears.
  - The only http(s) strings are an SVG namespace and three tutorial/credit links, which are never requested.
- Request log: only the app file, in every run.

**16.2 PASS.** Reading: at least 20 people on both sides and on the balcony, each with a different look, moving with the beat while the mood is neutral (default Effects Full).
- Crowd size: 36 at 1280x720, 37 at 1440x800, 36 at 1920x1080, all on screen.
  - Balcony: 18 or 19.
  - Floor: 9 on the left and 9 on the right.
- Looks: every person's idle sprite is pixel-distinct (36 of 36, 37 of 37, 36 of 36).
- Beat: during neutral play I compared the crowd canvas at beat phase 0.2 and 0.7 of two beats in a row.
  - Same phase, one beat apart: 0 pixels differed, at every size.
  - Different phases: 63,458 pixels differed at 1280, 72,260 at 1440 and 134,692 at 1920.
  - So the crowd moves, and the movement repeats exactly with the beat.
- With Effects Reduced the crowd does not bob (0 pixels differ); see Concerns.

**16.3 PASS.**
- Cheer, run 1 (rud1 at 45 BPM: 30 notes neutral, then 56 on time, then misses).
  - The cheer began at song time 5517 ms, when the mood passed 0.68 at streak 4. That is earlier than the streak of 16 (7516 ms), and the crowd was still cheering when the streak reached 16.
  - All three sizes were the same within 25 ms.
- Cheer from the streak alone (Reduced run, 24 misses first):
  - The crowd was booing (mood 0.42), and then 16 hits in a row.
  - Cheer started in the same 20 ms sample in which the streak reached 16 (6794 ms; the mood was only 0.48).
- Pose: arms up, alternating, jumping with Full (shots/mood/1280-cheer.png, 1440-confetti.png).
- Light: mean RGB of the same wall patch.

  | Size | Neutral | Cheer | Boo |
  |---|---|---|---|
  | 1280 | 85,52,25 | 106,67,29 | 69,51,56 |
  | 1440 | 85,50,24 | 106,64,29 | 69,49,55 |
  | 1920 | 86,53,25 | 107,67,29 | 70,52,56 |

  The cheer light is warmer.
- Confetti with Full: 80 pieces at streak 25 (9.02 s) and at streak 50 (13.20 s) at every size, and at no other time. It is visible as small falling pieces (shots/mood/1440-confetti.png).

**16.4 PASS.** Reading: each sign must be seen on screen at normal size (1x).
- What must be seen: thumbs down, angry faces and cooler light within 1 s of the boo; within 5 s a tomato that lands beside the lanes and splats.
- Effects Reduced: no tomato or confetti, and the pose still changes.
- Boo timing:
  - From cheering: the first miss (≈14.48 s) moved the crowd to idle, and the boo began at 14.98 s (the fourth miss) at every size.
  - From neutral play (Reduced run): the boo began at 0.47 s, at the third miss.
- Thumbs down at 1x (shots/mood/crop-1280-boo-left.png, crop-1440-boo-right.png, crop-1920-boo-right.png, full frames 1280-boo1.png, 1440-boo1.png, 1920-boo-tom2.png):
  - Every floor person holds dark-outlined fists out at the sides with a thumb pointing down.
  - It reads as a thumbs down on the lighter-skinned people of the front and middle rows at all three sizes.
  - It is hard to see on dark-skinned people under the blue boo light, and the balcony railing hides the balcony's hands. See Concerns.
  - The 4x zoom (zoom4-boo-front.png) only confirms the shape. I judged at 1x.
- Faces and light:
  - Angry brows and down-turned mouths on everyone.
  - Cooler light (RGB above).
- Tomato timing: the first tomato was thrown 18 to 19 ms after the boo began, at every size.
- Tomato landing points against the lane edges at the same height (px outside the edge):

  | Size | Distances outside the lane edge |
  |---|---|
  | 1280 | 24, 59, 27, 18 |
  | 1440 | 27, 33, 37, 59 |
  | 1920 | 51, 23, 75, 35 |

  - Every one landed outside the lanes.
  - Each splatted (about 2.6 s) on the floor or the wooden rail (1920-boo-tom2.png).
  - Tomatoes in flight pass over the lanes, which the test does not forbid.
- Effects Reduced (24 misses, 56 hits, misses):
  - 0 tomatoes, 0 splats and 0 confetti in the whole run.
  - The crowd changed idle, then boo, then cheer, then boo, in pose and light (shots/mood/reduced-boo-vs-cheer.png).

**16.5 PASS.** Reading: every clause, in the default perspective view, plus a working flat view.
- Lanes: eight, in the order Hi-hat, Crash 1, Snare, Tom 1, Tom 2, Tom 3, Crash 2, Ride, each in its own colour (yellow, green, red, teal, blue, purple, lime, copper).
- Perspective: true perspective toward a vanishing point.
- Floor: a light, satin, lane-tinted surface. Notes cast soft dark shadows on it (judge crops, e.g. shots/judge/c-around-1280/S-snare-a.png).
- Drum notes: modelled drums with a coloured shell, lighter head, chrome hoop and lugs; the sides are visible.
- Cymbal notes: metal discs with a bell in the lane colour (S-hihat-a.png, s-34ch-1280/S-ride-a.png, b-swell-1920/S-crash2-a.png).
- Home plates:
  - Chrome rings with a coloured inner ring for the cymbals.
  - Chrome frames with a glowing coloured inner frame for snare and toms.
- Name plates: in the lane colour below the plates, in smooth (HTML, not pixel) type.
- Kick:
  - One orange beam across all eight lanes, drawn under every other note (cymbals over it are solid).
  - It passes under the home plates (K-kick-stack.png row 1, c-around kick frames).
- Flat view: works (shots/judge/c-around-1280-flat/S-snare-a.png, shots/extra/flat-gverse.png).

**16.6 PASS.** Reading: every lane, the kick included, in the 3D view (and checked flat too). "Slides on past the hit line" means drawn moving below the line after it is judged.
- Method (judge.js): frames captured at set times around each hit and each miss. Offsets were 0, +55, −100 and +100 ms, and misses.
- Charts:
  - c-around at 1280: hi-hat, crash 1, snare, toms, kick.
  - s-34ch at 1280: ride.
  - b-swell at 1920: crash 2.
  - c-around flat at 1280.
- What I saw:
  - Within 75 ms: the note lights up in its own colour with a halo at the hit line. Perfect adds gold rays and the word Perfect!; Good shows a mint ring.
  - Lane by lane, on time: hi-hat glowing yellow, crash 2 lime, snare pale red, tom 3 violet, ride pale copper.
  - The kick on time: a white-hot line in an orange glow over the plates (K-kick-stack.png row 2).
  - 100 ms early or late: the note turns orange, and the word Early or Late appears by sign. This held for every lane. For the kick it is a flat orange bar (rows 3 and 4).
  - Missed: the note turns red and slides below the hit line, fading. Captured at about +139 ms and +205 ms, gone by about +290 ms. A red cross marks the plate, and the word is Miss.
  - The missed kick: a red beam below the line, plus a red bar along the plates (rows 5 and 6).
  - The same held in the flat view.
- Words: Perfect!, Good, Early, Late and Miss always matched the grade and sign.

**16.7 PASS.** In every Play shot at all sizes, 3D and flat, paused and with a message strip:
- The streak banner is at the top centre with the judgement word directly under it.
- The score is in a framed box at the top right, with the ×multiplier under it.
- The star meter is at the top left, under the logo.
- Screenshots: shots/mood/*.png, shots/extra/MONTAGE-extra.png.

**16.8 PASS.** (art.js, all by MIDI pads)
- Library rows are wooden signs (shots/menus/new-1280-lib-songs-3.png).
- The focused song's own art and its BPM are on the right. Six songs gave 6 different pictures, with BPM 72, 76, 118, 70, 64, 74 matching the rows.
- Home Continue art = Ready art for that song (identical pixels).
- Library focus art = Ready art for the same song (identical).
- All 83 charts give distinct art.
- After a reload, all 83 pictures and the Continue art are identical.

**16.9 PASS.** Reading: timing and scoring unchanged, checked by my own old-against-new comparison (the brief bars the builder's rigs as evidence), and 5.7 on the densest chart at 1920x1080.
- Scoring (score.js): 9 scripted MIDI performances in each app.
  - Charts and offsets:
    - rud2 at 0, −40, +90 and −110/+130 ms.
    - rud20 (flams), mixed.
    - s-34 (3/4) with every 4th note missed.
    - g-verse (cross-stick, ghosts) at ±36/70/76 ms with misses.
    - c-around at 76, 110, ±121 and 0 ms with misses.
    - b-swell with spread offsets of ±120 ms.
  - Results: every one of 685 notes had the same grade, offset, points and dynamics in both apps.
  - Stars, score, accuracy, perfect, good, OK and miss counts were identical in all 9 runs.
  - One difference: in one of three new-app c-around runs, the Results "Streak" (best streak) read 3 against 2. Two more new runs and all three old runs read 2. See Concerns.
- Densest chart by notes per second: rud14 (8.75 a second). Frame times at 1920x1080, 3D, all hits by MIDI, after the first second (perf.js):

  | App | Chart | Frames | p95 | Max | Frames over 20 ms | Frames over 50 ms |
  |---|---|---|---|---|---|---|
  | new | rud14, run 1 | 795 | 16.8 ms | 50.0 ms | 37 | 0 |
  | new | rud14, run 2 | 794 | 16.8 ms | 50.0 ms | 39 | 0 |
  | old | rud14 | 834 | 16.7 ms | 16.8 ms | 0 | 0 |

  This meets 5.7 (p95 ≤ 20 ms, no frame over 50 ms), with the maximum exactly at the limit.

**16.10 PASS.** Reading: the clarified wording, judged section by section against the old app.
- Coverage (menus.js), at all three sizes in both apps, by MIDI pads:
  - Home, and Home with a message strip.
  - Library: headings, categories, songs, focus moved, info panel, Rudiments.
  - Ready.
  - The Settings rail and all 12 Settings sections.
  - Results and Results details.
- Page scroll: none, on any screen, at any size.
- Scrolling regions in the new app: only Settings, Kit (setPane and the MIDI log). The old app scrolls there too at every size, so it is allowed.
- Settings, Path: no scroll at any size, and the note is fully shown (new-1280-set-10-Path.png). The old app scrolled there at 1440.
- Text outside its box:
  - Results' star line (★★★☆☆) has a glyph line box 5 to 6 px taller than its element. The old app shows the same, and nothing is visibly cut (new-1920-results.png).
  - Otherwise none in the new app.
  - The old app had more such cases (Home tile titles, Ready title).
- The wooden look is on every screen and section at all sizes (shots/menus/MONTAGE-new-1440.png, MONTAGE-new-1280.png).

## Concerns outside the tests
- **The kick's colour is orange, so "lit" and "orange" look alike on the kick.**
  - On time: a white-hot line in an orange glow.
  - Early or late: a flat orange bar.
  - They differ, but not strongly; the Early/Late word does most of the work.
  - Likewise, the snare's own colour is red, so a missed snare looks much like an unplayed one apart from the red cross.
  - The ride (copper) turned orange is close to its own colour.
- **Best streak can differ when frames stall.** In 1 of 3 new-app c-around runs, the Results streak was 3 where the old app always gave 2, with every note's grade identical. In that pattern a hit 110 ms late lands 10 ms before a neighbour's miss is judged. A long frame (the new app has frames of up to 50 to 83 ms) can delay the hit's handling past the miss judgement, which changes the streak order. Score and multiplier were not affected in my runs, but they could be.
- **Frame-time spikes on longer charts at 1920x1080:**

  | App | Chart | p95 | Max | Frames over 20 ms | Frames over 50 ms |
  |---|---|---|---|---|---|
  | new | b-big | 16.8 ms | 66.7 ms | 110 | 4 |
  | new | c-song | 16.8 ms | 83.3 ms | 208 | 4 |
  | old | c-song | 16.7 ms | 100.1 ms | 9 | 1 |

  These are not the densest chart, so they do not decide 16.9, but the new app hitches far more often.
- **The thumbs down is hard to see on part of the crowd.**
  - It is hard to see on dark-skinned people under the blue boo tint (crop-1440-boo-left.png).
  - On the balcony the railing hides it.
  - It reads best on lighter-skinned figures in the front two rows.
- **Effects Reduced stops the beat bobbing.** In Reduced the crowd stands still while neutral. 16.2 does not mention Effects, and I did not fail it on this.
- **Splat pieces reach the wooden rail.** Splat pieces spread about ±31 px (1280) to ±46 px (1920) around the landing point. They can reach the rail beside the hi-hat or ride lane. I saw none on a lane.
- **The message strip covers part of the logo in Play.** It covers the top of the DRUM HERO logo (shots/extra/banner-play.png), as the README says it lies over the top of Play.
- **Minecraft.** No name, logo, texture or villager design found. The people are generic square-headed pixel figures with no long nose. The overall blocky barn style is close in spirit to Minecraft, as the mockups are, but I saw nothing copied.
- **Checked and fine:**
  - paused (3D)
  - loop pass 2
  - very slow (s-128 at 21 BPM)
  - fast (rud14 at 91 BPM)
  - flat view with misses
  - 1024x768 Play
  - reload
  - no page errors in any run
- **Not checked:** a long user-made title in Play and on Ready, and worship pack charts (the pack is not in the app file). I give no verdict on these.

## Scripts and output (all in /home/claude/review-m16-r3)
- lib.js: fake MIDI kit (0x99 note-ons with time stamps), network blocked, run setup and scheduling.
- explore.js, lanes.js: chart list, lanes per chart, densest chart.
- mood.js, mood-pat.js: crowd count and looks, beat test, cheer, boo, tomato and confetti timing and positions, Reduced. Data in mood-*.json; shots in shots/mood/.
- judge.js, sheet.py: per-lane frame captures for 16.6. Output in shots/judge/<chart-size>/ (SHEET-*.png, S-*.png, K-kick-stack.png).
- menus.js: menus and Settings, old against new, three sizes. Output in menus-*.json, menus-all.txt, shots/menus/.
- art.js: song art.
- score.js: old against new scoring, note for note. Output in score-old.json, score-new.json, score-*-ca*.json, score-run.txt.
- perf.js: frame times (perf-run.txt).
- extra.js: paused, banner, loop, slow, fast, flat, 1024x768 (shots/extra/).
