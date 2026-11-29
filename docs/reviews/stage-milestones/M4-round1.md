VERDICT: FAIL

M4 (Full-screen stage), round 1. Seven of the eight frozen tests pass. Test 4.7 fails: an accent is not visually distinct on an open hi-hat note or on a cross-stick note.

- App tested: /home/claude/drumhero/dist/index.html, sha256 4f258e198ca162f4c6ab5ec289c49e7d10d724268af269f230fda348ec197ada (same before and after the review; not rebuilt). It contains every file of src/ unchanged.
- Window sizes: 1280 by 720, 1440 by 800 and 1920 by 1080 (headless Chromium), plus one headed Chromium window on a virtual 1920 by 1080 display for full screen.
- Inputs were simulated MIDI note-on messages (status 0x99) on a stand-in for navigator.requestMIDIAccess, connected with the app's own "Connect kit" button. I checked that they arrive: each pad's hit lights that pad's lane and only that lane, and hits on a second, non-kit input do nothing.
- Outside requests were refused in every run; none was attempted. No page error or console error in any run.

## Tests

**4.1 PASS.** The play screen has no sidebar, and the highway covers 75% or more of the window.
- Reading used (the stricter one): "highway" is the lane surface actually drawn, not the canvas element. The canvas element itself is 100% of the window at every size.
- What I did: reached Play by pads only (Home, Select, Select), listed every element of the Play screen that has a box, and measured the lane surface row by row in screenshots.
- Sidebar: none. During play the screen holds the canvas, score, "Streak n", five star shapes, the multiplier and its meter, the section name and a pause icon. All sit over the canvas.
- Lane surface as a share of the window: 77.0% at 1280 by 720, 77.0% at 1440 by 800, 77.0% at 1920 by 1080 (perspective); 100% in the Flat option. Taking away every box of text, meter or button that lies over it: 76.5% during play, 76.0% in the count-in (lane names showing).
- The margin is small (77.0 against 75), and it is fixed by the 54% far end, so it is the same at every size.

**4.2 PASS, with a limit on what I could run.** A full-screen toggle works from the keyboard and from Settings, and layout is correct in and out of full screen.
- Reading used: the toggle must work from a real key press and from the Settings row by keyboard and by mouse; layout must be right on every screen in both states, including changes made in the middle of a song and while paused.
- Headed Chromium, real key presses and clicks (t3-fullscreen.js): W on Home turns full screen on and off (document.fullscreenElement true then false, the stored choice follows). Settings, Play, "Full screen": Enter on the row turns it on and the row reads "On", Enter again turns it off; a mouse click on the row does the same. The Select pad on that row does not switch it and shows "That one needs the mouse or the keyboard: click it, or press Enter on it." (a browser limit). W also works in the count-in, during play (the song keeps running) and while paused. After a reload with full screen on, the first key press puts it back.
- Limit: the virtual display has no window manager, so going full screen did not change the size of the page there (it stayed 1100 by 553). The size change was therefore given separately in headless Chromium (t3b-fullscreen-size.js): the page is resized to 1920 by 1080 the moment the full-screen state turns on and back when it turns off, from 1280 by 720 and from 1440 by 800. I did not see a real monitor switch.
- Layout in and out, at each step: Home, Library, Ready, Settings and the pause menu have no page scroll, no text outside the window and the focused item inside it, in both states. On Play the canvas bitmap matches the window in both states (1280 by 720 or 1440 by 800 out, 1920 by 1080 in), the far end stays 54% of the near width, the lane surface stays 77.0%, the lane names sit within 0.7 px of their lane centres, and no score or meter is outside the window. This holds in the count-in, during play, while paused (the board is redrawn) and after going back.

**4.3 PASS.** Lanes are drawn in perspective, with the far end 60% or less of the near width, and notes grow as they approach. A flat option exists in Settings.
- Reading used: "near width" both ways, the bottom edge of the window and the hit line; the stricter one is the hit line.
- Measured in screenshots: far end 692 px of 1280 (54.1% of the bottom edge), 778 of 1440 (54.0%), 1038 of 1920 (54.1%). Against the width at the hit line: 58.0%, 58.0%, 57.9%. Both are under 60%.
- Notes grow: with 16th notes at 120 BPM, an accented snare note measures 23 px tall and 66 px wide at the far end and 37 by 105 just above the hit line at 1280 by 720 (1.6 times); 25 by 72 to 41 by 119 at 1440 by 800; 34 by 97 to 56 by 160 at 1920 by 1080. Every lane grows the same way, steadily from top to bottom.
- Flat option: Settings, Play, "Highway", reached and changed by pads only ("Highway ◀ Perspective ▶" to "Highway ◀ Flat ▶"), stored as flat. In Flat the far end is 100% of the near width and notes keep one size (57 or 58 px tall from top to bottom at 1920 by 1080).

**4.4 PASS.** Lane order and colours match the kit screen, and lane names appear only at the hit line.
- Reading used: order is the left-to-right order of the pads in the kit picture (Settings, Kit); colours must be the same values; the names must sit at the hit line wherever they show and nowhere else on the Play screen.
- Kit picture, left to right by pad centre: Hi-hat, Crash 1, Snare, Tom 1, (Kick), Tom 2, Tom 3, Crash 2, Ride. Lanes, found by hitting each pad and seeing which lane lights: Hi-hat lane 1, Crash 1 lane 2, Snare 3, Tom 1 4, Tom 2 5, Tom 3 6, Crash 2 7, Ride 8, at all three sizes. The kick lights the two brackets at the edges of the hit line and no lane.
- Colours: note colour per lane read from the canvas is exactly the kit picture's colour for that pad: (245,208,32), (34,197,94), (232,51,59), (245,208,32), (47,123,255), (34,197,94), (168,85,247), (47,123,255); kick brackets (255,138,31). Three pairs share a colour in the kit picture too (hi-hat and Tom 1, Crash 1 and Tom 3, ride and Tom 2); on the highway cymbals are diamonds and drums are rounded bars.
- Lane names: eight labels in one row whose top is 24, 27 and 36 px under the hit line at the three sizes, each centred on its lane within 1.2 px, none overlapping its neighbour. They show in the count-in (at the start and after a resume) and for the 0.3 s before it begins (18 frames in every run). In 17 sampled runs they were never on screen after the count-in ended. They are not shown while paused in mid-song. No lane name appears anywhere else on the Play screen; the pause menu's legend names the four menu pads, which is a different thing.

**4.5 PASS.** At 120 BPM with 16th notes, neighbouring notes in one lane never overlap at the default speed.
- Reading used: consecutive notes of the same lane, in the worst case (every note an accent, which is the largest note), at the far end where they are closest, in both highway options, at all three sizes. The kick is not in a lane and is reported under concerns.
- What I did: imported my own chart (16ths at 120 BPM in all eight lanes: accents, alternating accent and open hi-hat, accented bells, ghost and accent alternating) through "Import chart", and a MIDI file of 16ths at 120 BPM on snare and hi-hat at velocity 127 through "Import MIDI". Ready read "120 BPM · 100%"; note speed was the default 1.0. For each I saved the canvas at three moments of the 16th-note cycle and counted, lane by lane, the rows with no note pixel between one note and the next (overlap.py). 36 frames, 180 lane readings.
- Smallest gap between two neighbouring notes: 3 px at 1280 by 720, 3 px at 1440 by 800, 4 px at 1920 by 1080 (perspective, at the far end, accented notes); 4, 5 and 7 px in Flat. Plain notes: 7 px or more. No lane in any frame had two notes run together.
- The margin at the far end is a few pixels. A faster note speed setting widens it; a slower one would close it, but the test names the default.

**4.6 PASS.** The only text during play is score, streak, multiplier, section name and star progress, and in loop mode the pass number and pass accuracy, 15 words or fewer.
- Reading used: "during play" is from the end of the count-in to the end of the song, not paused. The count-in is not counted, because test 4.4 asks for lane names on this screen and they cannot be shown in play. If the count-in were counted, the screen would have 17 to 19 words there (eight lane names are 13 words, plus the count number) and this test would fail; the owner should know that this reading decides it. Words are the page's visible text split on white space, read on every frame. Nothing is drawn as text on the canvas (no fillText in the app).
- Seen during play, over every run: score, "Streak n", "xN", the section name (cut to three words, two in a loop of more than four), and in a loop "p/n" followed by the accuracy of each finished pass. Stars and both meters are shapes.
- Largest counts: plain song 5 words ("0 Streak 0 x1 VERSE"); pack songs in Perform 6; a hand-made song with long names in Perform 7; loop of 4 with a long section name 12; loop of 2 on one section 10; loop of 8 at the end of the last pass exactly 15 ("7,100 Streak 32 x4 8/8 100% 100% 100% 100% 100% 100% 100% 100% VERSE ONE…"), with and without the tempo ladder. Also checked: 300 BPM, 20 BPM, a lesson at a changed tempo with misses, latency calibration (4 words, no section name).
- Two things at the edge, neither counted as a failure: (a) the loop-of-8 case has no margin at all; (b) in a browser set to French the score reads "7 100" with a space, and the same split gives 16. I count a number as one word.

**4.7 FAIL.** Accents, ghost notes, cross-stick, open hi-hat, ride bell and grace notes are each visually distinct without text.
- Reading used (the stricter one): each of the six kinds must be recognisable wherever the app draws it, including when two apply to one note. An accented open hi-hat is an accent and must look like one.
- What I did: imported a chart with one row per kind in every lane (plain, accent, ghost, the three special sounds, flam, drag, and the special sounds accented and ghosted), saved the canvas as each row came down, in perspective and in Flat, looked at them and measured them.
- What passes: an accent on a plain note is larger and has a white edge (38 against 31 px tall, Flat, 1280 by 720). A ghost note is small and faint. Cross-stick is a hollow bar with a white cross. Open hi-hat is a hollow diamond. Ride bell is a disc with a white core (and gets a white ring when accented). A grace note is a small gem low on the left of its main note; a drag shows two. A ghosted open hi-hat or cross-stick is small and faint. None uses text.
- What fails: an accented open hi-hat and an accented cross-stick have no white edge. They differ from the unaccented note only in height: 38 against 33 px (open hi-hat) and 38 against 34 px (cross-stick) at 1280 by 720 in Flat, the same width (102 and 118 px), the same outline and fill. In perspective, where every note changes size as it comes nearer, a 5 px difference cannot be read. Picture: /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r1/shots/accent-open-xstick-compare.png (rows: plain, accent, open hi-hat and cross-stick, the same two accented).
- This is real content, not only my test chart: the worship pack as the app imports it holds 59 accented open hi-hat notes in 10 of its 50 charts (310 open hi-hat notes in all). No built-in lesson has one. Any imported MIDI file can have them.
- Smaller, same cause: an accented hi-hat pedal note is identical to a plain one (4 by 52 px, same colour); a ghosted one is fainter.

**4.8 PASS, with resemblances reported.** No logo, name, font, artwork or screen layout is copied from an existing game.
- Reading used: "copied" means the same as, or a recognisable imitation of, a particular game's logo, name, font, artwork or layout. Shared conventions of the genre are not a copy. I compared from memory, with no network.
- Compared with: Guitar Hero (including World Tour and later drum play), Rock Band 1 to 4 (including Pro Drums), Clone Hero, YARG, DrumMania and GITADORA, Taiko no Tatsujin, Beat Saber, Dance Dance Revolution and StepMania, osu!mania, Fortnite Festival.
- Logo: "DRUM HERO" in plain wide-spaced capitals of the system font, "HERO" in red, on Home only. Nothing like the Guitar Hero or Rock Band logos. Nothing of it on the Play screen.
- Font: the system font only. The page loads no font file and no image.
- Artwork: flat shapes drawn by the app (diamonds for cymbals, rounded bars for drums, a thin line with a bracket at each edge for the kick). No characters, stage, fret board, gem artwork or textures. Not a match for any of the games.
- Layout: score, streak and stars top left, multiplier and its meter top right, section name top centre, the highway filling the whole window with no venue behind it. Guitar Hero and Rock Band put the multiplier and streak at the track and show a crowd or rock meter; none of the games has this arrangement. A highway in perspective with a hit line near the bottom is the genre's convention.
- Resemblances the owner should know about, none of which I judge a copied look:
  1. The name. "Drum Hero" is built the same way as Guitar Hero, and its publisher also used Band Hero and DJ Hero. It is not the name of any of the best-known games I compared with, so I did not count it as copied, but it is the closest match of anything here and is a matter for the owner rather than for this milestone (the old version already had it). I could not check whether a smaller game or a trademark uses this exact name.
  2. The colour code. Red snare, yellow hi-hat, blue ride, green crash, yellow, blue and green toms and an orange kick is the Rock Band Pro Drums colour layout. Colours are not in the test's list and the kit screen already used them. The app has eight lanes where Rock Band has four, and adds purple.
  3. The kick drawn across all lanes in orange is how Rock Band and Clone Hero show the kick. Here it is a thin line with two brackets, not a solid bar.

## Concerns outside the tests

1. The loudness meter is drawn inside the ride lane in perspective. It starts near the lane's right edge and, because the lane slants, ends about a third of the way into the lane at the hit line, on top of the ride notes (visible in every perspective screenshot). In Flat it stays at the edge.
2. In Flat, the score, streak and stars lie over the top of the hi-hat lane and the multiplier over the top of the ride lane, so notes at the far end of those two lanes pass under text.
3. Kick against hi-hat and ride notes. The kick's brackets cover most of the hi-hat lane and the ride lane. An accented hi-hat or ride note touches the bracket of a kick played with it, and with 16th notes at 120 BPM in both, the accented notes and the kick brackets touch at the far end with no gap. I saw this in my all-accent chart (shots/crop-kick-top.png); I did not measure plain notes against the kick. If test 4.5 were read to include the kick, this would matter.
4. In the count-in the "Hi-hat" and "Ride" labels are drawn over the kick brackets. Still readable.
5. A message strip on the Play screen covers the section name: the score moves down by the strip's height but the section name does not. The only message I found that can appear during a song is "Full screen needs the W key or a click." when the browser refuses full screen. I forced the strip to see this; it adds 9 words to the screen for nine seconds.
6. Escape. In Chrome, Escape leaves full screen before the page sees the key, so in full screen the first Escape will leave full screen and not pause or go back. I could not run this (scripted keys do not go through the browser's own handling); it is from knowledge of Chrome. Pads and Space are not affected.
7. The star meter shows one star lit from the first frame, before anything is played.
8. A very long single-word section name wraps to three lines over the top of the highway (648 by 100 px at 1280 by 720). In a loop of 8 the pass readout is 353 px wide and could meet it.
9. rig/README.md says lane names show while paused and that the pass readout gives "the accuracy of the pass so far". Neither is what the app does: names are hidden in a mid-song pause, and the readout lists finished passes only.
10. Not covered: a real kit, a real monitor going full screen, a display with a pixel ratio other than 1, windows smaller than 1280 by 720 (in a 1100 by 553 window the Settings rail is cut off).

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r1/ . Run from that folder, one at a time.

- lib.js: the harness (simulated MIDI, outside requests refused, element probe, per-frame word sampler).
- mkcharts.js, mk2.js: write my test charts and MIDI file into charts/. `node mkcharts.js && node mk2.js`
- t0-explore.js: lists the built-in charts. `node t0-explore.js`
- t1-layout.js: Play reached by pads, layout, lane for each pad, kit picture (4.1, 4.4, 4.6). `node t1-layout.js 1280 720` (also 1440 800, 1920 1080)
- geom.py: highway share and widths from a screenshot (4.1, 4.3). `python3 -I geom.py shots/1280x720-playing.png out-t1-1280x720.json playing`
- t2-notes.js: plays the 16th-note and kinds charts and saves canvases (4.3, 4.5, 4.7). `node t2-notes.js 1280 720` and `node t2-notes.js 1280 720 flat` (and the other sizes)
- overlap.py: gaps and sizes of notes per lane (4.5, 4.3). `python3 -I overlap.py shots/1280x720-Sixteenths_at_120-0.canvas.png`; all results are in overlap-results.txt
- t3-fullscreen.js: full screen in headed Chromium (4.2). `xvfb-run -a -s "-screen 0 1920x1080x24" node t3-fullscreen.js 1920 1080`
- t3b-fullscreen-size.js: the same walk with the size change given (4.2). `node t3b-fullscreen-size.js 1280 720 1920 1080`, `node t3b-fullscreen-size.js 1440 800 1920 1080`
- t4-words.js: words on every frame in loops, long names, Perform, fast, slow, unplug, message strip, calibration (4.6). `node t4-words.js 1280 720`; one case with `ONLY=loop8 node t4-words.js 1280 720 fr-FR`
- t5-pack.js: pack songs, counts only, read in place (4.6, 4.7). `node t5-pack.js`
- t6-devices.js: two inputs and two outputs, Home screenshot (4.8). `node t6-devices.js`
- t7-pedal.js: hi-hat pedal kinds (4.7). `node t7-pedal.js`
- Screenshots and canvases are in shots/ ; raw results in out-*.json and log-*.txt. Nothing from the worship pack was copied: only counts were printed.
