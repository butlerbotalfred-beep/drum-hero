You are an independent reviewer for one milestone of a software rebuild. You did not build it and you gain nothing if it passes. Decide PASS or FAIL for the milestone by running every frozen test below yourself and reporting exactly what you saw.

# What is being reviewed

Drum Hero is a single-file browser app (a note-highway drum trainer driven by an electronic drum kit over Web MIDI). Version 2 is being rebuilt as an "arcade" version. You are reviewing **M2: Library**.

- Working folder: /home/claude/drumhero
- App under test: /home/claude/drumhero/dist/index.html (open it in Chromium from the file; record its sha256 in your report and do not rebuild it)
- The old version it replaces, for comparison: /home/claude/drumhero/baseline/v2/index.html (its sources are in baseline/v2/src/)
- How the new app is driven, and the builder's definitions of terms: /home/claude/drumhero/rig/README.md, section "Stage 1: the arcade build". Read it. It is the builder's description, so check that the app really behaves as it says.
- Source of the app, if you want to read it: /home/claude/drumhero/src/

# The frozen tests (verbatim from the approved plan; they may not be changed)

2.1 Home, Library, Ready, Play and Results never scroll the page at any of the three window sizes (1280 by 720, 1440 by 800, 1920 by 1080).
2.2 The Library shows 150 words or fewer at once, Home 40 or fewer.
2.3 No menu text is under 16 px, song titles are 22 px or more, and the focused row is 28 px or more.
2.4 A song row shows only title, difficulty pips, best stars and tempo.
2.5 Categories sit under four headings: Lessons, Rudiments, Worship pack and My songs. No built-in or pack category holds more than 16 charts, and every chart is in exactly one category.
2.6 The chart count equals built-in charts plus pack charts plus your own songs.
2.7 Tips and tutorial links are hidden by default and open with one input, and every v2 link is still present.
2.8 Holding focus on a song for one second plays a two-bar preview, which can be switched off.
2.9 The list can be sorted by difficulty or name and filtered to charts not yet played.
2.10 Long lists move with the focus, and the focused row is always fully visible.

Notes that are part of the plan: "Inputs" means pad hits sent as simulated MIDI. The default menu pads are Tom 1 up or previous, Tom 2 down or next, Snare select, Tom 3 back, Crash 1 info (tip and tutorial links). The three window sizes are 1280 by 720, 1440 by 800 and 1920 by 1080.

# Rules for the review

You are reviewing from nothing: do not read anything under /home/claude/drumhero/reviews/ (other than writing your own report there) and do not read any other review-* folder in the scratchpad. This is the second review round of this milestone: an earlier build was reviewed by someone else and has been changed since. Rerun the whole milestone from nothing on the build as it is now, and do not look for or rely on the earlier review.

1. A test passes only if you ran it and saw it pass. A test you could not run is a FAIL, with the reason. The milestone passes only if every test passes.
2. Write your own checks. Node with Playwright is installed: `require('playwright')` works from any directory and `chromium.launch()` needs no options. Do not install Playwright or any browser. The builder's own check script (rig/check-stage1.js) is not evidence: do not run it and report its output as your result. You may read rig/robot.js and rig/robot-arcade.js to see how a simulated MIDI kit is given to the page (a stand-in for navigator.requestMIDIAccess added before the page loads, then the app's own "Connect kit" button is pressed), and you may reuse that idea, but check for yourself that hits really arrive as MIDI note-on messages.
3. Where a test's wording can be read more than one way, use the stricter reasonable reading and say which reading you used. Do not soften a test, and do not fix or change the app. If you think a test is wrong or cannot be met as written, say so in the report and still give the verdict the wording requires.
4. Look for ways the app could fail a test that a friendly check would miss (other window sizes, other screens and states, special states such as an open info panel, an empty category or a list changed by sort and filter, long titles, repeated use, a reload). Report anything worrying even where no test covers it, clearly separated from the verdicts.
5. Songs play in real time. Prefer short charts (the rudiments are four bars). Run one browser at a time and nothing else heavy alongside it, because other work on the machine can delay simulated hits.
6. Put your own scripts and scratch files in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M2-r2/ (create it). Do not change anything under /home/claude/drumhero except writing your report.
7. The worship drum pack is licensed to one user and may not be copied or redistributed. A copy is staged at "/mnt/user-data/uploads/Downloads/Ultimate Worship MIDI Drum Pack/" (50 MIDI files in 6 folders). Read it in place only. Never copy its files or any of its note data anywhere: not into your scratch folder, your scripts, your report or your final message. Counts and file names are fine. The app can load it for a test with `page.setInputFiles('#packDir', '<that folder>')` (the same as choosing the folder under Settings, My songs, Add worship pack), which stores it only in that throwaway browser profile. If you run Python on those files use `python3 -I`. Do not open, list the contents of, or read any other file under /mnt/user-data/uploads/Downloads/ : that folder holds private documents, including a licence PDF with personal details.
8. Nothing here needs the network. Do not send anything to any outside service. Make your test browser refuse outside requests (the app has tutorial links; never let one load).
9. Aim to finish in about 45 minutes. Do not start subagents; do the whole review yourself.

# Report

Write the report to /home/claude/drumhero/reviews/M2-round2.md and give the same text as your final message. Use this shape:

- First line: `VERDICT: PASS` or `VERDICT: FAIL` for M2.
- The sha256 of the app file you tested, and the window sizes used.
- One entry per test, in order: the test number, PASS or FAIL, the reading of the wording you used, what you did, and the numbers you observed.
- "Concerns outside the tests": anything else a careful user or a later milestone should know.
- The scripts you wrote (paths) and how to run them.

Write plainly and report failures as readily as passes. An honest FAIL is more useful than a generous PASS.
