VERDICT: FAIL

M6 (Count-in, pause and loop), round 3, reviewed from nothing on 17 November 2026.
Six of the eight tests pass. 6.5 and 6.8 fail on the stricter reading of their wording; both pass on a narrower reading, and I say below exactly where the line is so the owner can decide.

- App tested: /home/claude/drumhero/dist/index.html, sha256 8158e6fbcf590ac9ba853a0b1dc769d9464ca3242b6313762ccacb23e41714fc (not rebuilt, unchanged at the end of the review).
- Window sizes: 1280x720 for everything; 1440x800 and 1920x1080 for repeat runs of 6.1, 6.2, 6.3, 6.4, 6.6, 6.7 and 6.8 (listed per test). 6.5 was run at 1280x720 only.
- How I tested: my own Playwright scripts. A simulated Web MIDI device is put in place before the page loads and the app's own "Connect kit" button is pressed. Every pad hit is a note-on message (0x99) on that input; I confirmed the app's MIDI log shows each one ("note 43 vel 90 Tom 3"). Runs are set up through the app's insides (openReady, rd, prefs) and started with a Snare hit sent as MIDI. Outside requests were refused in the test browser; none was attempted. No page errors or console errors in any run.
- Independent clocks: clicks were observed two ways, by recording every oscillator the page starts and by a tap on what reaches the speakers (onset time and pitch). The robot drummer places its hits from the first count-in click plus one bar at the tempo I chose; it never reads the game clock to place a hit.

## 6.1 A one-bar numbered count-in with clicks precedes the first note in 4/4, 3/4, 6/8 and 12/8: PASS

Reading used: before the first note of every run there is exactly one bar of the song's meter at the chosen tempo, each count has an audible click and a number on screen, and the first note falls exactly one bar after the first click. In 6/8 the app counts "1 2" (two dotted-quarter beats, the same beats its metronome and tempo use) and in 12/8 "1 2 3 4". I accepted that as a numbered one-bar count-in; a reading that wants six and twelve counts would fail it.

What I did: 16 runs at 1280x720, 5 each at 1440x800 and 1920x1080, 2 pack charts, 3 imported MIDI files. Built-in lessons in 4/4 (rud1, g-verse), 3/4 (s-34), 6/8 (s-68), 12/8 (s-128); Perform mode; a loop; 40% and 130% tempo; hand-made songs in all four meters, from 12 BPM (30 BPM song at 40%) to 338 BPM (260 at 130%), one starting at its second section; MIDI files I wrote in 6/8, 12/8 and 3/4 and imported through the app's own file input.

Observed in every run:
- Clicks before the first note: 4, 3, 2, 4 for 4/4, 3/4, 6/8, 12/8. First click accented (1600 Hz), the rest 1000 Hz. At the speakers the tap heard each one (about 1581 Hz and 998 Hz measured).
- Click spacing equal to one beat within 0.2 ms in most runs (worst 2.1 ms, see the jitter note under Concerns).
- First click to first note: within 2.3 ms of one bar in all runs (for example 3/4 at 96 BPM: 1874.9 ms seen, 1875 wanted; 12/8 at 52: 4615.2 against 4615.4; 4/4 at 12 BPM: 19999.8 against 20000; 4/4 at 338 BPM: 710.0 against 710.1).
- Numbers "1,2,3,4", "1,2,3" or "1,2" appeared 0 to 16 ms after their click and were gone 0 to 15 ms after the bar line. The number is 144 px high at 1280x720 (162 at 1440, 216 at 1920), inside the window.
- A robot hit placed at first click plus one bar scored 0 to 2 ms off.
- Pack: all 50 pack charts are 4/4, so the pack adds nothing for the other meters; two pack charts counted in correctly.

## 6.2 Space or Escape pauses within 100 ms: PASS

Reading used: from the key event reaching the page to (a) the pause menu being in the page, (b) the second animation frame after it, with the game clock stopped at the moment of the key, the highway not changing afterwards and no sound starting later than 160 ms after the key (100 ms plus the 60 ms delay of my speaker tap).

What I did: 34 pauses at 1280x720 and 13 at 1440x800, alternating Space and Escape: in the first count-in, mid song, with backing drums on, in Perform (3/4 and 6/8), in loop pass 2 with the ladder on, at a pass boundary at 117 BPM, at 36 BPM, in the count-in after a resume, and with a message strip showing.

Observed: key to pause menu 0.3 to 0.9 ms; key to second frame 16.7 to 31.9 ms (median 25); game clock stopped 0 to 0.3 ms after the key; highway image identical 0.7 s and 1.1 s later; no sound onsets after the pause in any trial; 47 of 47 passed. A held Escape (12 repeats) pauses once and does not go on to quit; a held Space pauses once and does not resume. The pause icon also pauses.

Not a failure, but note: in the 1.2 s between the end of the last bar and the Results screen, Space and Escape do nothing (there are no notes left).

## 6.3 The pause menu offers Resume, Restart, Slower and Quit, and works with pads: PASS

Reading used: exactly those four items are shown, all inside the window, and every one of them can be reached and carried out with pad hits sent as MIDI alone.

What I did (1280x720 in full, repeated in full at 1440x800): paused with a key, then used only MIDI hits.
- Items read "Resume, Restart, Slower, Quit", Resume focused, one line "Paused", legend "Tom 1 Left, Tom 2 Right, Snare Select, Tom 3 Quit".
- Tom 2 four times: Restart, Slower, Quit, Resume (wraps). Tom 1 four times: Quit, Slower, Restart, Resume.
- Snare on Slower: new run from the top, 90 to 85 BPM, score 0, in its count-in. Snare on Restart: new run from the top at the same tempo, score 0, nothing judged. Snare on Resume: menu gone, count-in running. Snare on Quit: Ready screen (showing 85 BPM). Tom 3: Ready screen.
- Kick, hi-hat, ride, Crash 2 and Crash 1 do nothing. Velocity 19 ignored, 20 accepted. A double trigger 40 ms apart moves one step.
- A pad hit 100 ms after the pause does nothing (the app holds pads back for 500 ms so the stroke in progress cannot press a button); hits from 600 ms on work.
- Same four items and working pads when paused in a count-in, in Perform (Slower turns the run into Practice at 5 BPM less: 52 to 47, 72 to 67) and in an 8-pass loop (54 to 49).
- With the menu pads moved in Settings (Hi-hat, Ride, Kick, Crash 2) the pause menu and its legend follow them.
- While a song runs, Tom 3, Tom 1, Tom 2, Snare and Crash 1 neither pause nor leave it.

Note: Slower at the bottom of the tempo range (36 BPM for a 90 BPM song) restarts at the same 36 BPM with no message.

## 6.4 Resume rewinds to the start of the bar and counts in for one bar: PASS

Reading used: after Resume the chart starts again at the first beat of the bar the pause fell in (not an earlier or later bar), exactly one bar after the first count-in click, with one numbered click per beat; what was scored in that bar is taken back so the bar is played and scored once.

What I did: 17 scenarios at 1280x720 (one of them an uninterrupted run for comparison; 24 resumes) and 2 at 1440x800. The robot played every note from its own clock, was stopped at the pause, and after the resume played from "first new click plus one bar = the bar line I expect". A wrong bar or a wrong count-in length would show as misses or extra hits.
- Pauses mid bar 3; 25 ms after a bar line (stays in that bar); 25 ms before a bar line (goes back to the bar just ending); three pauses in three bars; twice in the same bar; in the last bar after its last note; in the first count-in; in the count-in after a resume (the same bar is counted in again, not the one before); in 3/4, 6/8 and 12/8; in pass 2 of a loop; 30 ms into pass 2; in the second section of a sectioned lesson at a slower tempo. Resumed with Space, with the Snare pad and with a mouse click.

Observed in every resume: 4, 3 or 2 clicks, first accented, one beat apart; numbers 1 to N; the chart was at the expected bar line within 0.2 ms of "first click plus one bar" (one case 8.6 ms, which is click placement jitter, see Concerns); the first click comes about 300 ms after Resume. Score and streak went back to their value at the bar line (for example 10,700 at the pause, 7,500 and streak 33 at the bar line). Every scenario ended with every note hit exactly once, no misses, no extra hits; the eight rud1 scenarios ended on 19,900 points and a best streak of 64, the same as an uninterrupted perfect run.

## 6.5 After a resume, an attached recording is within 30 ms of the chart: FAIL

Reading used (the stricter one): after a resume, whenever the recording can be heard, its position is within 30 ms of the chart, for the rest of the run and in every mode, including a looped section. Under that reading it fails in loop mode. Under a narrower reading (only the stretch straight after the resume, no loop) it passes.

What I did: wrote a 50 s click track as a WAV, made a 16-bar hand-made song at 90 BPM with three sections, and attached the file through the app's own audio file input (the Settings button itself opens a file chooser my script could not click, so I set the input the button opens). I sampled, every frame, songAudio.currentTime, paused, volume and playbackRate against the chart position the README gives. "Heard" means playing with volume above 0.01. This is the audio element's reported position, not a recording of the speakers.

Passing part: 27 resumes outside the loop problem, at 100%, 60%, 97%, 104% and 130% tempo, in bar 1 (top of the file) and later bars, audio offsets +700 ms and -3000 ms, pauses of 150 ms and 6 s, in the first count-in. While heard, the largest error was 19.6 ms (typically under 8 ms). The recording was never heard during a count-in.

Failing part: a looped section. I resumed in pass 1 and let the loop run. At every pass boundary the recording jumps back and then lags the chart, at full volume:
- Verse x4 at 100%: 60 to 109 ms behind, more than 30 ms off for 1.4 to 1.7 s after each boundary (73 to 102 frames). Error at 100, 200, 400, 800, 1200, 1600 ms after the boundary: -81, -106, -95, -70, -55, -33 ms.
- Intro x4 at 100% (wraps to the top of the file): about 150 ms of the old position, then up to 111 ms behind; over 30 ms for 1.65 to 1.95 s.
- Verse x4 at 80%: up to 98 ms behind; over 30 ms for 3.3 to 4.35 s after each boundary (the correction is slower away from 100%).
- Same with the tempo ladder on. It is not caused by the resume: a looped run with no pause at all does the same (Chorus x2: 103 ms, 1.65 s).
The cause I can see in src/3-game.js: after the jump the file comes in up to about 100 ms late and is then pulled back at no more than 5% speed (2% away from 100% tempo).

Also seen, and reported whichever reading is used:
- From the top of the file the recording is not heard for the first 79 to 116 ms after the bar line (4 of 5 such resumes), and in the fifth for 435 ms (104% tempo); with the -3000 ms offset it came in 82 and 87 ms after the top of the file. Its position was within 20 ms throughout, except six unheard frames at 36.5 ms in the 435 ms case. A song whose recording starts on the downbeat loses that downbeat after a resume in bar 1.
- When a run of a section ends, the recording goes on playing the next 1.2 s of the file at full volume until Results appears.

## 6.6 Unplugging the kit pauses the song and shows one line asking to reconnect: PASS

Reading used: when the kit's input leaves the browser's list, or stays listed as disconnected, a running song pauses at once and the pause menu shows a single line of text asking for the kit; this must hold in a count-in, in Perform, in a loop, with other MIDI inputs present and on repeated unplugging.

What I did: 26 checks at 1280x720 and the same 26 at 1920x1080, with a statechange delivered the way a browser does.

Observed:
- Port removed, and port left listed as disconnected: paused 0.4 to 1.2 ms after the statechange, clock stopped, line "Kit unplugged. Plug it in again." on one rendered line (38.4 px at 1280, 57.6 px at 1920), inside the window, with the four menu items.
- Same in the first count-in, in Perform 6/8, in a ladder loop, in the count-in after a resume, and with another message strip showing.
- Already paused by Space, then unplugged: the line changes from "Paused" to the reconnect line.
- Kit back: still paused, line back to "Paused", pads drive the menu again, Resume resumes.
- With an "IAC Driver Bus 1" input also present: unplugging the IAC bus does not pause; unplugging the kit pauses with the line, the IAC bus is not adopted and its hits do not drive the pause menu; a kit that returns under a new id is adopted, its Snare resumes and its hits reach the song; unplugging it again pauses again.

Notes: Space or Resume by keyboard or mouse while the kit is still unplugged starts the song with no kit, and nothing stops it again. Unplugging in the 1.2 s after the last bar does not pause (the song is over).

## 6.7 In loop mode the section repeats with no gap longer than one beat, and shows the pass number and each pass's accuracy: PASS

Reading used: the time from the last beat of one pass to the first beat of the next is no longer than one beat, and the notes of the next pass follow on with no extra time; during play (not only when paused) the screen shows which pass is being played and the accuracy of each finished pass, and the figures are right.

What I did: 10 looped runs at 1280x720 (2, 4 and 8 passes, 4/4, 3/4 and 6/8, ladder on and off), one each at 1440x800 and 1920x1080. The robot played all passes on one unbroken clock and left out a chosen number of notes per pass.

Observed:
- Click from the last beat of a pass to the first of the next equals one beat within 0.2 ms at every boundary (666.8 against 666.7; 1111.1 against 1111.1; 512.7 to 512.9 against 512.8). The largest gap between any two clicks in a run was one beat.
- The robot's hits in later passes scored 0 to 1 ms off with the ladder off, so there is no added time.
- Readout (#passTag, top right under the multiplier, 17.6 px grey at 1280x720, one line, inside the window, seen in a screenshot): "1/4", then "2/4 100%", "3/4 100% 93%", "4/4 100% 93% 100%". The pass number changes 2 to 21 ms after the boundary and the finished pass's figure appears about 140 ms after it. Figures matched my own counts in every pass (60 of 64 reads 93%, 57 of 64 reads 89%, 44 of 64 reads 68%, 19 of 20 reads 95%, 18 of 19 reads 94%).
- Eight passes: "8/8 100% 96% 84% 100% 68% 100% 98%" fits on one line (374 px wide at 1280); 14 words on screen in all.
- The last pass's figure is shown only for about one second, between the end of the song and the Results screen; Results does not list the passes.

## 6.8 With the tempo ladder on, a pass at 95% or better raises the next pass by 5 BPM: FAIL

Reading used (the stricter one): every pass at 95% or better is followed by a pass 5 BPM faster. Under that reading it fails, because the app stops at 130% of the song's own tempo. Under a narrower reading (raises by 5 BPM while there is room under the app's tempo ceiling) it passes.

What I did: measured each pass's tempo from its clicks, with the robot playing each pass at the tempo I expected.

Works as written below the ceiling:
- rud1 from 90, passes at 100%, 98%, 93%, 100%: tempos 90, 95, 100, 100 (the 93% pass did not raise).
- Exactly 95% (19 of 20 notes), then 90%, then 100%: 150, 155, 155, 160.
- 18 of 19 notes (94.7%, shown as 94%) did not raise; the following 19 of 19 did: 150, 150, 155, 155.
- 3/4 lesson from 58: 58, 63. Ladder off, perfect passes: 150, 150.
- The setting can be switched on in Settings, Play, and is still on after a reload.

Fails at the ceiling:
- Ordinary use: rud1 from its own 90 BPM, loop 8, every pass 100%. Tempos seen: 90, 95, 100, 105, 110, 115, 117, 117. Pass 7 rose by 2 BPM and pass 8 by nothing.
- rud1 from 110, loop 4, every pass 100%: 110, 115, 117, 117.
The ceiling is 130% of the song's tempo, so on the slower lessons it comes sooner (a 52 BPM song stops at 68, three raises and a part raise from its own tempo). Nothing on screen says the ladder has stopped. The README states the ceiling ("up to the song's ceiling"); the test does not allow for it. If the owner accepts the ceiling, the test should be amended to say so; as written it is not met.

Smaller points on the ladder:
- The raise takes effect about 140 ms into the next pass, not on its first beat: the first beat of a raised pass is 639 ms where 631.6 was due (90 to 95 BPM), and each raised pass starts about 7 ms later than pure arithmetic gives. The robot still scored every note Perfect.
- The current tempo is not shown during play, and Results and the practice log record the starting tempo (90) for a run that ended at 117.

## Concerns outside the tests

1. Recording in a loop (see 6.5): 60 to 110 ms behind for 1.2 to 4.4 s after every pass boundary, with or without a pause. This is audible against the click and the highway.
2. Recording from the top of the file is silent for the first 80 to 115 ms, sometimes over 400 ms; and it plays on for 1.2 s past the end of a section run.
3. After "Kit unplugged", a keyboard or mouse Resume starts the song with no kit connected.
4. Click placement: clicks are scheduled from the audio clock's coarse reading. In this browser the audible click sat up to about 12 ms from its ideal place (click spacings of 655 to 678 ms where 666.7 was due, measured in the audio clock). No M6 test sets a limit, but it is the reference the player hears during a count-in.
5. Escape in real full screen: Chrome uses Escape to leave full screen before a page sees it, so the first Escape may leave full screen instead of pausing. A scripted browser cannot show this either way; worth one try on the real machine. Space is not affected.
6. Slower at the 40% floor silently restarts at the same tempo.
7. The pass readout is 17.6 px grey text at 1280x720, the smallest text on the Play screen; it may be hard to read from a drum stool.
8. The 6/8 count-in is two counts and the 12/8 count-in four. If the owner expected six and twelve, 6.1 needs a second look.
9. Limits of this review: everything ran in headless Chromium with a simulated MIDI device and a silent audio device. Recording sync was read from the audio element's reported position, not from sound. The worship pack holds only 4/4 charts. 6.5 was not repeated at the two larger window sizes. The JSON for the full 6.4 run at 1280x720 was overwritten by later partial runs; the figures above are from its console output.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/ ; results as JSON in its out/ folder. Run one at a time from that folder.

- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/lib.js : harness (simulated MIDI, audio observation, network block, guarded reload)
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t61.js : 6.1. `node t61.js 1280 720`, `node t61.js 1440 800 short`, `node t61.js 1280 720 pack`
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t62.js : 6.2 and 6.3. `node t62.js 1280 720`, `node t62.js 1440 800 quick`
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t64.js : 6.4. `node t64.js 1280 720 ["part of a scenario name"]`
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t65.js : 6.5 resumes. `node t65.js`
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t65b.js : 6.5 loop boundaries. `node t65b.js`
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t66.js : 6.6. `node t66.js 1280 720`
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t67.js : 6.7 and 6.8. `node t67.js 1280 720 ["part of a case name"]`
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r3/t69.js : extras (ladder setting over a reload, recording over a reload, imported MIDI count-ins). `node t69.js` after t65.js has written click90.wav
