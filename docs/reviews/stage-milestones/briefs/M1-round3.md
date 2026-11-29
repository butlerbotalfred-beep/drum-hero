You are an independent reviewer for one milestone of a software rebuild. You did not build it and you gain nothing if it passes. Decide PASS or FAIL for the milestone by running every frozen test below yourself and reporting exactly what you saw.

# What is being reviewed

Drum Hero is a single-file browser app (a note-highway drum trainer driven by an electronic drum kit over Web MIDI). Version 2 is being rebuilt as an "arcade" version. You are reviewing **M1: Screen flow and pad navigation**.

- Working folder: /home/claude/drumhero
- App under test: /home/claude/drumhero/dist/index.html (open it in Chromium from the file; record its sha256 in your report and do not rebuild it)
- The old version it replaces, for comparison: /home/claude/drumhero/baseline/v2/index.html (its sources are in baseline/v2/src/)
- How the new app is driven, and the builder's definitions of terms: /home/claude/drumhero/rig/README.md, section "Stage 1: the arcade build". Read it. It is the builder's description, so check that the app really behaves as it says.
- Source of the app, if you want to read it: /home/claude/drumhero/src/

# The frozen tests (verbatim from the approved plan; they may not be changed)

1.1 Exactly six screens exist, and the v2 tab bar is gone.
1.2 The loop Home, Library, Ready, Play, Results, next song completes three times in a row using pads only, then keyboard only, then mouse only.
1.3 From Home, the suggested song is playing after 2 inputs.
1.4 Any built-in or pack chart can be started from Home in 20 inputs or fewer, and the median across those charts is 10 or fewer.
1.5 Exactly one item is visibly focused at all times on every menu screen.
1.6 Each menu screen shows a pad legend of 5 entries or fewer, in the pad colours.
1.7 Menu hits softer than velocity 20 are ignored, and two hits on one pad within 150 ms count once.
1.8 Kick, hi-hat, ride and Crash 2 do nothing in menus, and no pad hit navigates during a song. The two Settings screens that are opened on purpose to hear a pad (choosing a menu pad, and teaching the kit) may hear any pad. (Amended 13 November 2026 with the owner's approval.)
1.9 Back works from every screen, and a crawl of every transition finds no dead end.
1.10 The five menu pads can be reassigned in Settings, and the change survives a reload.

Notes that are part of the plan: For the 1.8 amendment, the two listening screens are allowed only on these conditions, which you must check: only a deliberate Select opens them, the screen says it is listening, they end by themselves, test 1.7 still holds in them, and a pad leads back out. "Inputs" means pad hits sent as simulated MIDI. The default menu pads are Tom 1 up or previous, Tom 2 down or next, Snare select, Tom 3 back, Crash 1 info (tip and tutorial links). The three window sizes are 1280 by 720, 1440 by 800 and 1920 by 1080.

# Rules for the review

This is review round 3 of this milestone. Earlier builds were reviewed by other people; the app has changed since (sound output, the Results screen, volume judging). You are rerunning the whole milestone from nothing: do not read anything under /home/claude/drumhero/reviews/ (other than writing your own report there) and do not read any other review-* folder in the scratchpad.

1. A test passes only if you ran it and saw it pass. A test you could not run is a FAIL, with the reason. The milestone passes only if every test passes.
2. Write your own checks. Node with Playwright is installed: `require('playwright')` works from any directory and `chromium.launch()` needs no options. Do not install Playwright or any browser. The builder's own check script (rig/check-stage1.js) is not evidence: do not run it and report its output as your result. You may read rig/robot.js and rig/robot-arcade.js to see how a simulated MIDI kit is given to the page (a stand-in for navigator.requestMIDIAccess added before the page loads, then the app's own "Connect kit" button is pressed), and you may reuse that idea, but check for yourself that hits really arrive as MIDI note-on messages.
3. Where a test's wording can be read more than one way, use the stricter reasonable reading and say which reading you used. Do not soften a test, and do not fix or change the app. If you think a test is wrong or cannot be met as written, say so in the report and still give the verdict the wording requires.
4. Look for ways the app could fail a test that a friendly check would miss (other window sizes, other screens and states, long titles, repeated use, a reload). Report anything worrying even where no test covers it, clearly separated from the verdicts.
5. Songs play in real time. Prefer short charts (the rudiments are four bars). Run one browser at a time and nothing else heavy alongside it, because other work on the machine can delay simulated hits.
6. Put your own scripts and scratch files in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r3/ (create it). Do not change anything under /home/claude/drumhero except writing your report.
7. The worship drum pack is licensed to one user and may not be copied or redistributed. A copy is staged at "/mnt/user-data/uploads/Downloads/Ultimate Worship MIDI Drum Pack/" (50 MIDI files in 6 folders). Read it in place only. Never copy its files or any of its note data anywhere: not into your scratch folder, your scripts, your report or your final message. Counts and file names are fine. The app can load it for a test with `page.setInputFiles('#packDir', '<that folder>')` (the same as choosing the folder under Settings, My songs, Add worship pack), which stores it only in that throwaway browser profile. If you run Python on those files use `python3 -I`. Do not open, list the contents of, or read any other file under /mnt/user-data/uploads/Downloads/ : that folder holds private documents, including a licence PDF with personal details.
8. Nothing here needs the network. Do not send anything to any outside service.
9. Aim to finish in about 45 minutes.

# Report

Write the report to /home/claude/drumhero/reviews/M1-round3.md and give the same text as your final message. Use this shape:

- First line: `VERDICT: PASS` or `VERDICT: FAIL` for M1.
- The sha256 of the app file you tested, and the window sizes used.
- One entry per test, in order: the test number, PASS or FAIL, the reading of the wording you used, what you did, and the numbers you observed.
- "Concerns outside the tests": anything else a careful user or a later milestone should know.
- The scripts you wrote (paths) and how to run them.

Write plainly and report failures as readily as passes. An honest FAIL is more useful than a generous PASS.
