You are an independent reviewer for one milestone of a software project. You did not build it and you gain nothing if it passes. Decide PASS or FAIL for the milestone by running every test below yourself and reporting exactly what you saw.

# What is being reviewed

Drum Hero is a single-file browser app (a note-highway drum trainer driven by an electronic drum kit over Web MIDI). Its owner asked for a full change of look to match three mockup pictures. You are reviewing **M16: Voxel barn skin**.

- Working folder: /home/claude/vox
- App under test: /home/claude/vox/dist/index.html (open it in Chromium from the file; record its sha256 in your report and do not rebuild it)
- The app before the change, for comparison: /home/claude/vox/review-old/index.html (same game, old look)
- The owner's three mockups: /home/claude/vox/review-mockups/ (barn-miss.png, barn-perfect.png, song-select.png). They show the intended look. They were made by an image generator: the reviewer should judge the app against the tests, using the mockups only to understand what the tests mean.
- How the app is driven and the builder's description of this milestone: /home/claude/vox/rig/README.md, sections "Voxel barn skin (M16)" and "The 3D highway" and, for driving the app, "Stage 1: the arcade build". It is the builder's description, so check that the app really behaves as it says.
- Source: /home/claude/vox/src/ (the skin is src/8-skin.js; the 3D highway is src/9-hw3d.js; the flat highway and game loop are in src/3-game.js)


# This is round 2

Round 1 (reviews/M16-round1.md, a different reviewer) failed the milestone. The builder says these were fixed; check each again with your own eyes and do not take their word for it:
- 16.4: thumbs down was not recognisable, and about a quarter of the crowd stayed idle while booing.
- 16.5: ghost and cross-stick notes looked see-through over the kick bar; accented cymbals turned into white blobs; cymbals were all gold rather than in their lane colours.
- 16.6: a late cymbal did not turn orange and a missed cymbal did not turn red (gold dominated).
- 16.10: the Settings rail scrolled at 1440 by 800 (a regression). The wording of 16.10 was clarified after round 1 (see the test text): the Settings right-hand pane scrolling for long lists such as Kit, as it did before this milestone, is allowed; compare against review-old/index.html to tell new scrolling from old.
- Concerns: missed notes sliding over the name plates; the balcony crowd over the star meter at 1280 by 720; the struck-cymbal glow looking like the accent.
Still run every test, not only these: a fix can break something that passed.

# The tests

# M16: Voxel barn skin (tests written 24 November 2026 from Michael's request and his three mockups)

Michael's words: "a complete user interface overhaul to match with these mockups ... the crowd to be cheering when you
do well, and ... booing when you do bad ... the note highway to have ... nice polished 3D imagery, but I still want the
kick drum to be a bar that goes all the way across all the notes, and I want the notes to glow when you have a correct
hit, and to turn orange when you're early or late, and red when you miss."

16.1 Play shows a blocky barn stage behind the highway: wooden planks and beams, stone pillars, hanging lanterns that
     glow, teal banners with a drum emblem and windows; it is drawn by the app itself (no image file, no request
     other than the app file) and shows no name, logo or character from another game.
16.2 A blocky crowd of at least 20 people stands on both sides of the highway and along a balcony, each person with
     their own look; while the playing is neither good nor bad they move with the beat.
16.3 After 16 notes hit in a row the crowd cheers (arms up, jumping) within one second and the light turns warm; with
     Effects on Full, confetti falls each time the streak passes a multiple of 25.
16.4 After a run of misses the crowd boos within one second (thumbs down, angry faces, cooler light), and within five
     seconds at least one tomato is thrown, lands beside the highway (not on a lane) and splats. With Effects on
     Reduced no tomato or confetti is drawn, and the crowd still changes pose.
16.5 The highway has eight lanes, Hi-hat, Crash 1, Snare, Tom 1, Tom 2, Tom 3, Crash 2, Ride, each in its own colour,
     drawn as a lit 3D scene in true perspective (Michael, 24 November: "I want it to look three dimensional ... actual
     modeled assets"): the floor is a light satin surface on which each note casts a shadow; drum notes are modelled
     small drums (coloured shell, lighter head, chrome hoop) whose sides are visible, cymbal notes are metal discs with a
     bell; each lane has a home plate at the hit line (chrome hoop or ring with a glowing inner frame in the lane colour)
     and a name plate in the lane colour below it, in smooth (not pixel) type. The kick is one bar across all eight
     lanes that always lies beneath every other note and passes under the home plates; no note looks see-through over it.
     The flat view (Settings, Highway: Flat) still works.
16.6 A hit within 75 ms makes the note light up in its own colour at the hit line; a hit 76 to 120 ms off turns the
     note orange and the word Early or Late (by which side) appears; a missed note turns red and slides on past the hit
     line with the word Miss. A Perfect hit shows Perfect!.
16.7 While playing: a streak banner at the top centre with the judgement word under it, the score in a box at the top
     right with the multiplier under it, the star meter at the top left.
16.8 Library rows are wooden signs; the song in focus shows its own pixel art and its BPM on the right; Ready and the
     Home Continue tile show the same art for the same song; different songs get different art, the same song the same
     art after a reload.
16.9 Timing and scoring are unchanged: the Stage 1 to 5 rigs pass (with the amendments to 4.1, 4.4, 4.6, 4.8a, 5.2 and 5.3
     described in rig/README.md), and frame times on the densest chart at 1920 by 1080 still meet 5.7.
16.10 Every menu screen keeps the wooden look at 1280 by 720, 1440 by 800 and 1920 by 1080 with no text spilling out
     of its box; the page itself never scrolls, and no part of a screen scrolls that did not already scroll in the app
     before this milestone (the Stage 1 layout tests still pass). (Clarified after round 1: the Settings right-hand pane
     has scrolled with the pads by design since Stage 1, for long lists such as Kit; the original wording "nothing
     scrolling" did not mean to forbid that. A new scrolling region, such as the Settings rail at 1440 by 800 in round 1,
     still fails.)

Notes: "Inputs" means pad hits sent as simulated MIDI. The default menu pads are Tom 1 up, Tom 2 down, Snare select, Tom 3 back, Crash 1 info. The three window sizes are 1280 by 720, 1440 by 800 and 1920 by 1080. Effects (Full or Reduced) is a row in Settings, Play. For 16.6 the timing windows are Perfect within 35 ms, Good within 75 ms, OK within 120 ms. For 16.9, check timing and scoring yourself: play the same scripted performances (on time, early and late by set amounts, with misses) in the old app and the new one and compare the scores, grades and stars note for note, and measure frame times on the densest chart at 1920 by 1080 (5.7 asks for the 95th percentile frame time at 20 ms or less and no frame over 50 ms after the first second). For 16.10 look at every menu screen and every Settings section at all three sizes.

# Rules for the review

1. A test passes only if you ran it and saw it pass. A test you could not run is a FAIL, with the reason. The milestone passes only if every test passes.
2. Write your own checks. Node with Playwright is installed: `require('playwright')` works from any directory and `chromium.launch()` needs no options. Do not install Playwright or any browser. The builder's check scripts under rig/ (check-*.js) and tools/ are not evidence: do not run them and report their output as your result. You may read rig/robot.js and rig/robot-arcade.js to see how a simulated MIDI kit is given to the page, and reuse that idea, but check for yourself that hits arrive as MIDI note-on messages.
3. Looks matter in this milestone: take screenshots (deviceScaleFactor 1) and look at them yourself. Where a test's wording can be read more than one way, use the stricter reasonable reading and say which. Do not soften a test, and do not fix or change the app. If you think a test is wrong or cannot be met as written, say so and still give the verdict the wording requires.
4. Look for ways the app could fail that a friendly check would miss (other window sizes, a message strip at the top, paused state, loop mode, very slow and very fast songs, flat highway view, Effects Reduced, long titles, a reload). Report anything worrying even where no test covers it, clearly separated from the verdicts. Say plainly if anything looks copied from another game (Minecraft especially: its name, logo, textures or its villager characters).
5. Songs play in real time. Prefer short charts (the rudiments are four bars). Run one browser at a time and nothing else heavy alongside it.
6. Put your scripts and screenshots in /home/claude/review-m16-r2 (create it). Do not change anything under /home/claude/vox except writing your report.
7. Nothing here needs the network. Make your test browser refuse outside requests.
8. Aim to finish in about 75 minutes. Do not start subagents.

# Report

Write the report to /home/claude/vox/reviews/M16-round2.md and give the same text as your final message:
- First line: `VERDICT: PASS` or `VERDICT: FAIL`.
- The sha256 of the app file you tested, and the window sizes used.
- One entry per test: number, PASS or FAIL, the reading you used, what you did, what you saw (numbers, screenshot paths).
- "Concerns outside the tests".
- Your scripts (paths).

Write plainly and report failures as readily as passes.
