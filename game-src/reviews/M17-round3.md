VERDICT: PASS

M17 Xbox 360 era look, review round 3 (independent reviewer, 25 November 2026)

- App tested: /home/claude/vox/dist/index.html, sha256 acf3e7f7d139e19dadfc24edefe0256084cf8e64438cfb97315d689c5bbe1c11 (not rebuilt).
- Comparison: M16 build /home/claude/vox/logs3/app.html, sha256 b822d449e38830b39554ee62f2d615eb1aa8b40bb53e0f184cff000c9a61a146.
- Window sizes: 1280x720, 1440x800 and 1920x1080, plus 1024x768 as an extra. Headless Chromium through Playwright, deviceScaleFactor 1, one browser at a time.
- Network: every request other than file:, data: and blob: was aborted.
  - In every run the app's only request was its own file.
  - To show the block works, a test `fetch('https://example.com/x')` from the page was refused ("Failed to fetch").
- Inputs: my own fake Web MIDI kit (lib.js), connected through the app's own Connect kit button. Every menu action and every hit was a channel 10 note-on (0x99) with a time stamp, handed to the input's `onmidimessage`. The message log held only status 153 (0x99) in every run.
- App internals were used only to set runs up (openReady, rd, prefs, go, showBanner) and to read state (SK, game, lastResult, the crowd's picture sheets). I wrapped `gem` to count stand-in drawings, which changes nothing in the app. I did not run the builder's check scripts.
- The crowd's picture sheets were ready 22 to 25 s after load.

Summary: all nine tests pass. Each round 2 failure was checked by eye and is fixed:
- **RUDIMENTS heading:** on one line at all sizes.
- **Happy pose:** palms meet at chin height, with no crossed forearms.
- **Flat-view drums:** they have hoops and lugs, and the plates have a hoop and a glowing ring.
- **After a resize:** no stand-in drums.
- **Stuck moods:** none.

Some smaller things are listed under Concerns.

## Tests

**17.1 PASS**
- Reading (strict), every one of these must hold:
  - Every visible text node on every menu screen, every Settings section, Results and the Play overlays is Exo 2 (not the pixel font), bold, with a soft shadow.
  - Sizes are at or above the Stage 1 minimums: test 2.3 asks for menu text 16 px or more, song titles 22 px or more, and a focused row 28 px or more.
  - No word breaks mid-word, and no text spills out of its box.
- Method (menus.js): driven by pads at all three sizes, 31 views per size, 1,026 text nodes per size.
  - Views covered: Home, and Home with a message strip; Library headings, Rudiments heading, categories, songs, a moved focus, the info panel, Rudiments categories and songs; Ready, and Ready with Tempo being adjusted; Setlist; Warm-up; the Settings rail and all 12 sections (Play, Library, Sound, Timing, Kit, Menu pads, My songs, Setlist, Progress, Backup, Path, History); Results, and Results details.
  - For each word I checked whether its Range covered more than one line box (a mid-word break).
- What I saw:
  - **Fonts:** only Exo 2 (weights 600, 700, 800, 900, and 400 twice). No Blockhead and no monospace.
  - **Shadows:** every node has a text-shadow except the Results "★★★★★" text, which is drawn transparent under the 3D star canvas.
  - **Sizes:** the smallest text is 16 px at 1280, 18 at 1440 and 24 at 1920.
  - **Mid-word breaks:** none at any size.
  - **RUDIMENTS:** the focused heading sits on one line inside its gold-ringed board at all three sizes (shots/rudheads.png, from shots/m/new-*-09-lib-rud-focus.png).
  - **Spills:**
    - The only one flagged was a MIDI log line inside the Settings, Kit pane, which already scrolls. M16 shows the same (menus-m16-1440.json).
    - I saw no text drawn outside its box in any screenshot (shots/mont-1280-a/b/c.png, shots/m/).
  - **Focused text sizes:** every focused item is 1.8 rem or more, except the focused Library heading. It is now 1.75 rem: 28.0 px at 1280, 31.5 at 1440 and 42 at 1920. That meets test 2.3's "28 px or more" exactly at 1280. See Concerns.
- Play overlays (overlays.js), at 1280 and 1920: streak, "Streak", judgement word, Score label, multiplier, section name, Paused, the pause buttons and the pause legend are all Exo 2, weight 800 or 900, with a text-shadow. The score digits use `filter: drop-shadow`, which I accept as a soft shadow.
- Type is smooth in every screenshot.

**17.2 PASS**
- Reading: panels, rows and buttons are wooden boards with a light top edge, a dark bottom edge, smooth grain (not single-pixel blocks), a soft drop shadow on the background, and a gold glow when focused.
- What I saw:
  - Every tile, heading, category, song row, Ready choice, Settings rail item, value row, small button and Results button is a rounded wood board. Each has a lighter top line, a darker lower band, fine smooth vertical grain and a soft shadow on the blurred barn (shots/crop-rows-1440.png, a 1.5x crop).
  - The focused item has a gold rim and a warm glow: Continue, the RUDIMENTS heading, songs, the Tempo row, Settings rows and Retry.
  - Looked at for all views at 1280 (montages shots/mont-1280-a/b/c.png), and at 1440, 1920 and 1024 in shots/m/.

**17.3 PASS**
- Reading: the Results stars are rendered 3D gold stars with shaded faces and a highlight. Earned stars are lit and unearned ones are dark metal. They appear one by one with a short shine.
- 5-star run (stars.js, 1440, rud20 all on time; shots/stars-five-seq.png, 22 frames about 130 ms apart):
  - All five start as dark faceted metal.
  - They light left to right, one at a time. Each flashes white-gold with a four-point sparkle, then settles to faceted gold with light and dark faces.
- 1-star run (1920; shots/stars-low-3.png): star 1 lights with a sparkle, and stars 2 to 5 stay dark metal.

**17.4 PASS**
- Reading: behind every menu, a lit 3D barn drawn by the app (no image, video or network), softly blurred, with warm lantern light and no visible single-pixel blocks at 1920x1080.
- File check of dist/index.html:
  - 0 `data:image`, 0 `<img`, 0 `<video`.
  - The only `url(` values are three inline woff2 fonts.
  - The only http strings are tutorial links, a sound-library credit and the SVG namespace.
- Page check (extra.js): 0 images and 0 videos. The canvases are barn, barnBlur, crowd, emblem and contArt. The app's only request was its own file.
- Screen check: with the menu screens hidden at 1920 (shots/barn-behind-1920.png, and 1:1 crops shots/barn-top-1x.png, lantern.png, barn-crop-1920.png):
  - The barn is softly blurred: walls, beams, banners, a window with the moon, the balcony and a hazy crowd.
  - The lanterns glow warm.
  - No pixel blocks are visible at 1:1. (A banding I saw first was only from downscaling the montage.)

**17.5 PASS**
- Reading: sculpted clay people with all of these:
  - squarish heads, boxy chest and waist, block limbs, softened edges, and a matte hand-worked surface
  - no sphere heads, no capsule limbs and no voxel grid
  - at least 20 modelled people in the front rows, each with their own look, plus a darker hazy back crowd
  - nothing copied from another game
- "Front rows" means the modelled people on the balcony and the floor, in front of the hazy back crowd, as in M16's 16.2 (balcony included).
- People count (count.js):

  | Window | Modelled people | Balcony | Distinct looks |
  |---|---|---|---|
  | 1280x720 | 36 | 18 | 36 |
  | 1440x800 | 37 | 19 | 37 |
  | 1920x1080 | 36 | 18 | 36 |

  The counts are the same in the flat view.
- What I saw:
  - At 1x (shots/people-left-1x.png, balcony-1x.png) and on the crowd's own sheets (shots/sheet-happy-all.png): squarish heads, boxy bodies, block arms and legs, rounded edges, and a matte, slightly lumpy clay surface. There are no spheres, no capsules and no cube grid.
  - People vary in hats (straw hat, cap, beanie), beards, jackets, shirt and skin colours.
  - The back crowd layer (exported from the page, shots/backcrowd-layer.png) is blurred dark block silhouettes behind the balcony and the floor rows.
  - Minecraft: the file has 0 hits for minecraft, mojang, creeper, villager, enderman, notch, steve or herobrine. The people have no villager noses or robes, and nothing looks copied.

**17.6 PASS**
- Reading (strict), in Full effects:
  - Each of the five named moods shows its action at 1x: excited (jumping, arms up), happy (clapping), neutral (swaying), hesitant (arms crossed, head shaking), angry or mocking (fist, thumbs down, pointing and laughing, tomatoes).
  - A change spreads over about a second.
  - Effects Reduced keeps the pose changes and drops jumping, tomatoes and confetti.
- Method (mood.js), 1920, Full: rud4 on loop x8 (512 notes).
  - Each hit's timing was picked live from the crowd mood: on time, 40 or 100 ms late, or no hit.
  - Every person's mood was sampled every 40 ms (mood-full-1920.json).
- Moods reached: all six (neutral, happy, excited, hesitant, angry, mocking).
- People at the end of each phase:

  | Phase | People |
  |---|---|
  | neutral | 36 neutral |
  | excited | 31 excited, 5 happy |
  | hesitant | 31 hesitant, 5 neutral |
  | mocking | 29 mocking, 7 angry |

- Poses at 1x (shots/moodmont.png, mood-full-1920-*.png, mock-seq.png):
  - Excited: arms up, jumping.
  - Hesitant: arms crossed.
  - Mocking: arms out with thumbs down, or pointing.
  - Angry: raised fists.
  - Boo: cool blue light, and tomatoes in flight that splat beside the highway (left and right of the rails).
  - Confetti: 80 pieces each time the streak reached 25 and 50.
- Happy (the round 2 failure), checked two ways:
  1. The crowd's own sheets for every person: happy frames 0 and 2 against hesitant (shots/happy-grid.png, sheet-orange.png, orange-cells.png).
     - The orange-shirt front man (the largest figure) and the cream-shirt man go from hands wide at shoulder height to palms meeting in an upright V at chin height.
     - The forearms never cross.
     - The hesitant pose (arms folded low across the waist) is clearly different.
     - All 36 people show the same: hands meet at the chin, with no X.
  2. Play at 1x (clap.js): 16 screenshots taken while all 36 people were happy (shots/happy-play-*.png, orange-16.png, happy-play-crops.png).
     - The orange man claps: hands apart in some frames and together at the chin in others.
     - The green and purple people show the same.
- Spread: each change that then held (22 cases) reached every person 0.23 to 0.90 s after the crowd's target changed, with at most 2 to 6 of 36 people changing in one 40 ms step.
- Timing:
  - Cheering began at once (state) when the streak reached 16; 90% of people were cheering within 0 to 0.8 s when the cheer lasted.
  - 90% were booing within 0.85 s of a lasting boo.
  - The first tomato flew within 50 ms of the boo.
- Stuck people (the round 2 concern): no person stayed off their own wanted mood for more than 2 s, in either the Full or the Reduced run, even though the crowd mood flickered often.
- Effects Reduced, 1440 (mood-reduced-1440.json, shots/red-mont.png):
  - 0 tomatoes, 0 splats and 0 confetti, even at a streak of 56.
  - Poses still change: 32 excited (arms up), 30 mocking and 7 angry.
  - Everyone stays in frame 0, so there is no jumping. Crowd pixels between frames changed little: 132 to 9,563 pixels, against about 45,000 in Full.

**17.7 PASS**
- Reading:
  - M16's 16.1 and 16.3 to 16.10 still hold; 16.1's "blocky" is read as "barn", and 16.2 is replaced by 17.5.
  - The brief directs that 17.7 is run as the M16 tests' checks, with timing and scoring compared against an earlier build. The builder's Stage 1 to 5 rig scripts are not evidence and I did not run them. So "the rigs pass" is judged by my own equivalent checks: scoring identical to M16, menus driven by pads, no page scroll, no new scroll regions, and frame times.
- **16.1:** Play shows plank walls, beams, stone pillars, glowing lanterns, teal banners with a drum emblem, and windows. Nothing comes from an image or a request, and no other game's name appears.
- **16.3:** cheer within 1 s of a streak of 16, warm light, and confetti at 25 and 50 (see 17.6).
- **16.4:** boo within 1 s, with cooler light. A tomato was thrown within 5 s and splatted beside the highway, not on a lane. In Reduced there are no tomatoes or confetti, and poses still change.
- **16.5:** eight coloured lanes; drum notes are modelled drums; cymbals are discs with a bell; there are round chrome home plates with glowing rings, and name plates in Exo 2. The kick bar lies across all lanes under the plates. Flat view works (shots/d3mont.png, flatmont.png).
- **16.6:** Perfect! appeared with the note lit. An early OK hit turned the note orange with "Early" (shots/play-strip.png, judge-2.png), and a late one showed "Late" (shots/mood-full-1920-hesitant.png). A miss turned the note red with a red cross, and it slid on past the line with "Miss" (mock-seq.png).
- **16.7:** streak banner at top centre with the word under it, score box at top right with the multiplier, and the star meter at top left.
- **16.8:** song art is shown on the Library, Ready and Continue. The canvas hash of rud2's art matched after a reload and on a second visit, and g-verse's art was different (extra.js).
- **16.9 / scoring (score.js, score-run.txt):**
  - The same scripted MIDI performances were played in the M16 build and the new app:
    - rud2 at 0/−40/+90/−110/+130/−20/+60 ms
    - rud20 with misses and ±30 to 100 ms errors
    - rud21 missing every 4th note
    - g-verse with ±36/70/76 ms errors and misses
  - lastResult and the whole Results text were identical in all 4 (0 differences).
  - Frame times: see 17.8.
- **16.10:** checked at all three sizes, plus 1024x768.
  - The page never scrolls.
  - The only scrolling regions are Settings, Kit (setPane, log), the same as in M16.
  - No text spills and no word breaks (see 17.1).
- Message strip on Home and on Play, and Pause: all work (shots/m/*-01-home-strip.png, shots/play-strip.png, play-paused.png).

**17.8 PASS**
- Reading: on the densest chart at 1920x1080, the 95th percentile frame time is 20 ms or less and no frame is over 50 ms after the first second, with outside requests refused.
- Method (perf.js):
  - Densest chart: rud14, 8.75 notes a second (density.js). It was 120 of 120 MIDI hits on time, 3D view, Full effects.
  - Frame times are requestAnimationFrame deltas from 1 s after the start to the end.
  - The new app's crowd sheets were ready before the run.
- Results:

  | App | Run | Frames | p50 | p95 | Max | Over 20 ms | Over 50 ms |
  |---|---|---|---|---|---|---|---|
  | M17 | 1 | 741 | 16.7 | 16.8 | 50.0 | 20 | 0 |
  | M17 | 2 | 736 | 16.7 | 16.8 | 49.9 | 26 | 0 |
  | M16 build | 1 | 715 | 16.7 | 33.3 | 50.0 | 45 | 0 |
  | M16 build | 2 | 744 | 16.7 | 16.8 | 33.4 | 19 | 0 |

- One M17 frame was 50.0 ms, exactly at the limit and not over it. The machine produces such frames for both builds.
- Outside requests were refused, and the app played and scored normally (5 stars).

**17.9 PASS**
- Reading (strict): every snare and tom note, in both views and at all times in Play, is round, with all of these:
  - a coloured shell whose side shows
  - a light head
  - chrome hoops
  - tension lugs

  The snare and tom plates are round chrome hoops with a glowing ring in the lane colour. There are no rectangles, and the kick stays one bar under everything.
- 3D view (shots/z3d.png, a 2x crop at 1920):
  - The snare note is a lathed drum: dark red shell with its side showing, light head, chrome top and bottom hoops and chrome lugs.
  - The plates are round chrome hoops with bolts and a glowing ring in the lane colour.
  - The kick is one orange bar across all eight lanes, under the plates.
- Flat view (shots/zflat.png, a 4x crop, and flatmont.png):
  - Notes are round: a red shell side, a light head, white or grey top and bottom hoops, and grey lugs.
  - Plates are round, with a light hoop and a ring in the lane colour.
  - There are no rectangles. The hoops are flat light grey rather than shaded chrome, which I accept for the flat view.
- After a resize (drums.js, standin.js):
  - c-around, resized mid-song from 1920 to 1440, and in a second run from 1920 to 1280.
  - The flat stand-in drew 0 notes in the 8 to 10 s after the resize.
  - The screenshots 100 ms to 6 s after the resize show 3D drums scaled from the old pictures (shots/d3mont.png, standin-1280-150ms.png).
- Steady 3D play: one small case remains. See Concerns.

## Concerns outside the tests
- **Stand-in drums for a few frames at the start of a run (3D view).** In c-around at 1920 straight after the crowd was ready:
  - `gem` (the flat drawing) drew one snare note for 4 frames (about 66 ms) at 1.0 s into the song.
  - It drew hi-hat notes for 11 frames during the count-in and 2 frames at 2.3 s.
  - The cause is that the note's 3D picture at that distance was not made yet.
  - The stand-in now has hoops and lugs and is round, so it still matches 17.9's description, and it is barely visible.
  - It does not happen with rud2, or after a resize.
- **The focused Library heading is 1.75 rem (28.0 px at 1280).** rig/README.md's definition says whatever carries the focus is 1.8 rem (28.8 px). Test 2.3's own threshold is 28 px, so it meets the test with no margin.
- **The lane name plates in Play are 12.2 px at 1280** (Kick 10.9 px; 18.2 and 16.3 px at 1920). That is under 16 px, but they are not in 17.1's list, and M16 had the same sizes.
- **Song art is still 48x48 pixel art.** 16.8 asks for it, but it is the most "16-bit" thing left on the menus.
- **Happy is short-lived by design.** OK hits still count toward the streak, so with mixed playing the crowd often goes to cheering through the streak (16+), and to excited at 25. This happened even with the mood at 0.22, where it would otherwise be angry. This is M16's rule, not new.
- **No crowd in Play for about 22 to 25 s after load,** if a song is started at once (the brief allows this).
- **Effects Reduced freezes everyone in frame 0,** so there is no swaying, clapping or head shaking; the poses still change.
- **Minecraft and other games:** nothing found, and nothing looks copied.
- **Checked and fine:**
  - loop mode (rud4 x8)
  - pause
  - message strip on Play and on Home
  - Flat view
  - resizes mid-song
  - reload (the art is the same)
  - 1024x768 menus
  - no page errors in any run
- **Not checked:**
  - very slow (under 45 BPM) and very fast songs
  - long user titles
  - worship pack charts
  - the Stage 1 to 5 rig scripts themselves (not to be run, as rule 2 says)
- shots/menus/ holds only partial screenshots from an early run; the current set is shots/m/.

## Scripts (all in /home/claude/review-m17-r3)
- lib.js: fake MIDI kit (0x99 note-ons, logged), outside requests refused, run helpers.
- explore.js, density.js, count.js: first look, chart density, people counts and looks.
- menus.js: every menu screen and Settings section at one size: fonts, shadows, sizes, focused size, mid-word breaks, spills, scroll regions, screenshots. Outputs: menus-*.json, menus-run.txt, shots/m/.
- mood.js: holds moods by MIDI timing, samples moods, spread, stuck people, tomatoes and confetti. Outputs: mood-full-1920.json, mood-reduced-1440.json, mood-*-run.txt.
- clap.js: happy pose from the sheets and in Play (shots/sheet-happy-all.png, happy-play-*.png).
- stars.js: Results star sequences.
- drums.js, standin.js: 3D and flat drums, resize, stand-in counts (drums-run.txt).
- perf.js: frame times, new against M16 (perf-run.txt).
- score.js: scoring, M16 against new (score.json, score-run.txt).
- extra.js, overlays.js, overlays-m16.js, backcrowd.js: refusal proof, barn behind menus, song art reload, judgement words, strip and pause, Play overlay fonts, back crowd layer.
