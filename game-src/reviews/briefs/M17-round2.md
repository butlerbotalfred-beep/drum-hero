You are an independent reviewer for one milestone of a software project. You did not build it and you gain nothing if it passes. Decide PASS or FAIL for the milestone by running every test below yourself and reporting exactly what you saw.

# What is being reviewed

Drum Hero is a single-file browser app (a note-highway drum trainer driven by an electronic drum kit over Web MIDI). M16 (a wooden barn skin with a 3D highway) passed review; its report is reviews/M16-round3.md. The owner then judged the menus "16-bit" and asked for an Xbox 360 era ("128-bit") look for the menus and the gameplay crowd. You are reviewing **M17: Xbox 360 era look**.

- Working folder: /home/claude/vox
- App under test: /home/claude/vox/dist/index.html (open it in Chromium from the file; record its sha256 in your report and do not rebuild it)
- The M16 app for comparison: /home/claude/vox/review-old/index.html is the app BEFORE M16; the M16 tests and report are plan/tests-M16.md and reviews/M16-round3.md. For 17.7 run the M16 tests' checks again on the new app (you may compare timing and scoring against review-old/index.html as the M16 reviewer did).
- Builder's notes: rig/README.md (driving the app: section "Stage 1: the arcade build"; the skin: "Voxel barn skin (M16)" and "The 3D highway"). New in M17: src/10-crowd3d.js (the clay crowd, drawn in WebGL2 into picture sheets made only off the Play screen), src/11-barnhd.js (smooth barn, logo, 3D Results stars, tomatoes and confetti, hazy back crowd), tools/skin.css (menus; built into src/shell.html by tools/patch_shell.py). The font is Exo 2 under the SIL Open Font Licence (tools/exo2-OFL.txt), embedded in the file.
- The crowd's pictures take time to make in this software-rendered machine (up to about a minute after load); go through the menus first and wait for them before judging the crowd (in the page, `C3_MOODS.every(m => c3Ready(c3Set(skPeopleFor('play')), m))` becomes true).

# This is round 2

Round 1 (reviews/M17-round1.md, another reviewer) failed the milestone on:
- 17.8 (and 17.7 via 16.9): frame times on rud14 at 1920 by 1080 in 3D had p95 33.3 ms (55 to 58 frames over 20 ms of about 700), against 16.8 ms for the M16 build on the same machine.
- 17.6: the happy pose did not read as clapping (hands crossed at the chest, close to the hesitant pose).
- 17.9: the flat view (Settings, Highway: Flat) still drew snare and tom notes and their plates as rectangles; the same 2D drawing stands in for a 3D note whose picture is not made yet.
- 17.5: no crowd in Play after a switch to Flat or a window resize during a song.
- 17.1: most menu text had no text shadow (read strictly as "all text"); Settings, Kit used a monospace font.
The builder says these were changed: the crowd layer is redrawn only when a pose frame changes, with all frames stepping together; the happy pose claps with hands wide apart then palms together in front of the chest; flat-view snare and tom notes and plates are drawn as round drums (shell between two ellipses, light head, hoop); after a resize or view change the same people are drawn from their pictures at the old size, scaled, until their new pictures are made off the Play screen; every text has a soft shadow; Kit and the lane plates use Exo 2. Check each with your own eyes. Still run every test, not only these: a fix can break something that passed. Judge the clapping at normal size (1x screenshots), not zoomed.

# The tests

# M17: Xbox 360 era look for menus, Results and the crowd (tests written 24 November 2026)

Michael's words (24 November, on the Results screen): "Please upgrade to xbox-xbox360 at 128 bit look. same thing for
audience during game play ... a crowd ... that can change from cheerfully excited to hesitant to angry and mocking."
He judged the M16 menus "16-bit" (pixel font, chunky sprites, flat wall, plain buttons).

17.1 No menu screen, Results, or the Play overlays (streak banner, score box, judgement word, star meter, legend) uses
     the pixel font: all text is a smooth bold typeface with soft shadows, at the Stage 1 minimum sizes or larger.
17.2 Panels, rows and buttons are lit 3D wooden boards: visible bevel (light top edge, dark bottom edge), grain that
     is smooth (not single-pixel blocks), and a soft drop shadow on the background; the focused one glows gold.
17.3 Results shows its stars as rendered 3D gold stars (shaded faces, a highlight), earned ones lit and unearned ones
     dark metal; they appear one by one with a short shine.
17.4 Behind every menu the barn is a lit 3D scene drawn by the app (no image or video file, no network), softly
     blurred behind the menu, with warm lantern light and no single-pixel blocks visible at 1920 by 1080.
17.5 The crowd during Play is modelled people in the style Michael approved on 24 November ("the sculpted clay people
     are perfect"): sculpted-clay characters with blocky shapes (a squarish head, a boxy chest and waist, block arms and
     legs, softened edges) and a matte, hand-worked clay surface. They are NOT round plastic toy figures (no sphere heads
     or capsule limbs, which Michael rejected) and show NO grid of small voxel cubes (also rejected). Smooth and lit, no
     pixel blocks; at least 20 in the front rows with their own looks, plus a darker, hazy back crowd. Nothing in it is
     copied from another game.
17.6 The crowd has at least five moods that follow the playing: excited (jumping, arms up), happy (clapping),
     neutral (swaying with the beat), hesitant (arms crossed, heads shaking), angry or mocking (fists shaking,
     thumbs down, pointing and laughing, tomatoes). A change of mood spreads across the crowd over about a second
     rather than switching everyone in one frame; Effects Reduced keeps the pose changes and drops jumping, tomatoes and confetti.
17.7 Everything that passed in M16 still passes (16.1 to 16.10, with 16.1's "blocky" read as "barn" and 16.2's
     "blocky crowd" replaced by 17.5), and the Stage 1 to 5 rigs pass with their recorded amendments.
17.8 Frame times on the densest chart at 1920 by 1080 still meet 5.7, and the app still works with no network.
17.9 Drum parts are round (Michael, 24 November: "make all the drum parts round, no rectangles and have the assets show
     as 3D snares and toms"): every snare and tom note is a modelled round 3D drum (round coloured shell whose side is
     visible, a light head, chrome hoops, tension lugs), and the home plates of the snare and three toms are round (a
     chrome hoop with a glowing ring in the lane colour). No snare or tom note or plate is a rectangle. The kick stays one
     bar across all eight lanes, beneath every other note.

Notes: "Inputs" means pad hits sent as simulated MIDI. The default menu pads are Tom 1 up, Tom 2 down, Snare select, Tom 3 back, Crash 1 info. The three window sizes are 1280 by 720, 1440 by 800 and 1920 by 1080. Effects (Full or Reduced) is a row in Settings, Play. Timing windows: Perfect within 35 ms, Good within 75 ms, OK within 120 ms. 5.7 asks for the 95th percentile frame time at 20 ms or less and no frame over 50 ms after the first second (the M16 reviewer saw spikes in this software-rendered machine; measure and report what you see). The M16 build that passed review is /home/claude/vox/logs3/app.html (sha256 starts b822d449): measure it the same way on this machine and report both, so the owner can tell the machine from the change; the verdict still follows the 20 ms wording. For 17.1 and 17.2 look at every menu screen and every Settings section at all three sizes, with text that must not spill out of its box and no new scrolling regions (as M16's 16.10). For 17.8 make the browser refuse outside requests.

# Rules for the review

1. A test passes only if you ran it and saw it pass. A test you could not run is a FAIL, with the reason. The milestone passes only if every test passes.
2. Write your own checks. Node with Playwright is installed: `require('playwright')` works from any directory and `chromium.launch()` needs no options. Do not install Playwright or any browser. The builder's check scripts under rig/ (check-*.js) and tools/ are not evidence: do not run them and report their output as your result. You may read rig/robot.js and rig/robot-arcade.js to see how a simulated MIDI kit is given to the page, and reuse that idea, but check for yourself that hits arrive as MIDI note-on messages.
3. Looks matter in this milestone: take screenshots (deviceScaleFactor 1) and look at them yourself. Where a test's wording can be read more than one way, use the stricter reasonable reading and say which. Do not soften a test, and do not fix or change the app. If you think a test is wrong or cannot be met as written, say so and still give the verdict the wording requires.
4. Look for ways the app could fail that a friendly check would miss (other window sizes, a message strip at the top, paused state, loop mode, very slow and very fast songs, flat highway view, Effects Reduced, long titles, a reload). Report anything worrying even where no test covers it, clearly separated from the verdicts. Say plainly if anything looks copied from another game (Minecraft especially: its name, logo, textures or its villager characters).
5. Songs play in real time. Prefer short charts (the rudiments are four bars). Run one browser at a time and nothing else heavy alongside it.
6. Put your scripts and screenshots in /home/claude/review-m17-r2 (create it). Do not change anything under /home/claude/vox except writing your report.
7. Nothing here needs the network. Make your test browser refuse outside requests.
8. Aim to finish in about 60 minutes. Do not start subagents.

# Report

Write the report to /home/claude/vox/reviews/M17-round2.md and give the same text as your final message:
- First line: `VERDICT: PASS` or `VERDICT: FAIL`.
- The sha256 of the app file you tested, and the window sizes used.
- One entry per test: number, PASS or FAIL, the reading you used, what you did, what you saw (numbers, screenshot paths).
- "Concerns outside the tests".
- Your scripts (paths).

Write plainly and report failures as readily as passes.
