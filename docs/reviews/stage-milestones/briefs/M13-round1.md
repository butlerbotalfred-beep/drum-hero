You are an independent reviewer for one milestone of a software rebuild. You did not build it and you gain nothing if it passes. Decide PASS or FAIL for the milestone by running every frozen test below yourself and reporting exactly what you saw.

# What is being reviewed

Drum Hero is a single-file browser app (a note-highway drum trainer driven by an electronic drum kit over Web MIDI). Version 2 is being rebuilt as an "arcade" version. You are reviewing **M13: Setlist, progress and My songs**.

- Working folder: /home/claude/drumhero
- App under test: /home/claude/drumhero/dist/index.html (open it in Chromium from the file; record its sha256 in your report and do not rebuild it)
- The old version it replaces, for comparison: /home/claude/drumhero/baseline/v2/index.html (its sources are in baseline/v2/src/)
- How the new app is driven, and the builder's definitions of terms: /home/claude/drumhero/rig/README.md, sections "Stage 1: the arcade build", "Stage 2: gameplay feel", "Stage 3" and "Stage 4". Read them. It is the builder's description, so check that the app really behaves as it says.
- Source of the app, if you want to read it: /home/claude/drumhero/src/

# The frozen tests (verbatim from the approved plan; they may not be changed)

13.1 A setlist plays through song after song with one input between songs
13.2 Each setlist song shows a readiness meter, and the list is ordered and edited with pads
13.3 The progress screen shows streak, minutes this week, total stars and a 14-day chart in 80 words or fewer
13.4 My songs is a Library category, and MIDI import, audio attach and the editor are reachable from it
13.5 The chart editor still works with the mouse. It is exempt from the word, scroll and pad rules

Notes that are part of the plan: "Inputs" means pad hits sent as simulated MIDI. The default menu pads are Tom 1 up or previous, Tom 2 down or next, Snare select, Tom 3 back, Crash 1 info (tip and tutorial links). The three window sizes are 1280 by 720, 1440 by 800 and 1920 by 1080.

The rig README's section "Stage 4", part "Setlist, progress and My songs (M13)", says where each of these lives in the app and gives the builder's definitions (readiness, streak, minutes this week, total stars, the 14-day chart). Check that the app does what it says, and judge whether those definitions meet the tests' wording. An earlier approved test (1.1) fixes the app at exactly six screens (Home, Library, Ready, Play, Results, Settings), so "the progress screen" is the Progress section of Settings and the setlist is edited in the Setlist section of Settings. The practice log is the app's stored list of runs (`drumhero.log.v1` in localStorage, `runLog` in the page); for 13.2 and 13.3 you may write log entries of your own into storage to set up known dates and scores, as long as you also see real played runs counted. For 13.1 count the inputs between the end of one song and the first note of the next. A browser will not open a file chooser for a pad hit, so choosing a MIDI or audio file takes the mouse or the keyboard; the plan allows that. For 13.5 use the mouse only. Sound cannot be heard in this test browser: to check that something sounds, observe the app's Web Audio activity yourself (for example by wrapping AudioContext methods before the page loads), not the app's own counters.

# Rules for the review

You are reviewing from nothing: do not read anything under /home/claude/drumhero/reviews/ (other than writing your own report there) and do not read any other review-* folder in the scratchpad. This is the first review of this milestone.

1. A test passes only if you ran it and saw it pass. A test you could not run is a FAIL, with the reason. The milestone passes only if every test passes.
2. Write your own checks. Node with Playwright is installed: `require('playwright')` works from any directory and `chromium.launch()` needs no options. Do not install Playwright or any browser. The builder's own check scripts (rig/check-stage1.js, rig/check-m2b.js, rig/check-stage2.js, rig/check-stage3.js, rig/check-stage4.js and rig/check-robot-arcade.js) are not evidence: do not run them and report their output as your result. You may read rig/robot.js and rig/robot-arcade.js to see how a simulated MIDI kit is given to the page (a stand-in for navigator.requestMIDIAccess added before the page loads, then the app's own "Connect kit" button is pressed), and you may reuse that idea, but check for yourself that hits really arrive as MIDI note-on messages.
3. Where a test's wording can be read more than one way, use the stricter reasonable reading and say which reading you used. Do not soften a test, and do not fix or change the app. If you think a test is wrong or cannot be met as written, say so in the report and still give the verdict the wording requires.
4. Look for ways the app could fail a test that a friendly check would miss (other window sizes, other screens and states, special states such as a choice being adjusted, Perform mode, a message showing at the top, songs of every tempo including very slow and very fast ones, hand-made songs, imported songs and pack songs, more than one MIDI input or output, a device that is unplugged, long titles, repeated use, a reload). Report anything worrying even where no test covers it, clearly separated from the verdicts.
5. In this test browser a page opened from a file sometimes reloads with completely empty storage, and the old data is back on the next reload (a bare page with no app does the same). Guard your reload checks against it: read a marker value from storage before any app code runs, and reload again when it is missing. Songs play in real time. Prefer short charts (the rudiments are four bars). A browser restart can be tested with a persistent profile folder (chromium.launchPersistentContext on a folder in your scratch area, closed and opened again). Run one browser at a time and nothing else heavy alongside it, because other work on the machine can delay simulated hits.
6. Put your own scripts and scratch files in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M13-r1/ (create it). Do not change anything under /home/claude/drumhero except writing your report.
7. The worship drum pack is licensed to one user and may not be copied or redistributed. A copy is staged at "/mnt/user-data/uploads/Downloads/Ultimate Worship MIDI Drum Pack/" (50 MIDI files in 6 folders). Read it in place only. Never copy its files or any of its note data anywhere: not into your scratch folder, your scripts, your report or your final message. Your scripts may read the files where they are and compare in memory; anything they write to disk must be counts and names only, and delete any browser profile folder you made when you finish. Counts and file names are fine. The app can load it for a test with `page.setInputFiles('#packDir', '<that folder>')` (the same as choosing the folder under Settings, My songs, Add worship pack), which stores it only in that throwaway browser profile. If you run Python on those files use `python3 -I`. Do not open, list the contents of, or read any other file under /mnt/user-data/uploads/Downloads/ : that folder holds private documents, including a licence PDF with personal details.
8. Nothing here needs the network. Do not send anything to any outside service. Make your test browser refuse outside requests (the app has tutorial links; never let one load).
9. Aim to finish in about 60 minutes. Do not start subagents; do the whole review yourself.

# Report

Write the report to /home/claude/drumhero/reviews/M13-round1.md and give the same text as your final message. Use this shape:

- First line: `VERDICT: PASS` or `VERDICT: FAIL` for M13.
- The sha256 of the app file you tested, and the window sizes used.
- One entry per test, in order: the test number, PASS or FAIL, the reading of the wording you used, what you did, and the numbers you observed.
- "Concerns outside the tests": anything else a careful user or a later milestone should know.
- The scripts you wrote (paths) and how to run them.

Write plainly and report failures as readily as passes. An honest FAIL is more useful than a generous PASS.
