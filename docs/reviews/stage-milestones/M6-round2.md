VERDICT: FAIL

M6 fails on test 6.8 only. Tests 6.1 to 6.7 pass. The 6.8 failure is narrow: a loop pass that is truly under 95% but rounds to 95% (18 of 19 notes, 94.74%) raises the tempo. Every other 6.8 check passed.

App tested: /home/claude/drumhero/dist/index.html, sha256 84c13e49b5484289d9c1ced6ee34d89e5315d75518078c2e00ebb1d11782a21c (not rebuilt, unchanged at the end of the review).
Window sizes: 1280x720, 1440x800, 1920x1080.

How I tested: my own Playwright scripts, Chromium started with no options, every request that was not a local file refused (none was attempted). The kit is my own stand-in for `navigator.requestMIDIAccess`, connected by pressing the app's "Connect kit" button; every pad hit is a note-on message (0x99, note, velocity) delivered to the input's `onmidimessage`. No page errors in any run. The review was interrupted twice by container restarts; the scripts and outputs survived and nothing below rests on an interrupted run (the one run that was cut short, 6.2/6.3 at 1440x800, was run again in full).

## Tests

**6.1 A one-bar numbered count-in with clicks precedes the first note in 4/4, 3/4, 6/8 and 12/8: PASS**

- Reading: the count-in lasts exactly one bar of the song at the tempo being played and ends on the first note; every count shows a number and has a click that really sounds; the number of counts is the number of beats the song is clicked in (4 in 4/4, 3 in 3/4, 2 in 6/8, 4 in 12/8). I accepted 6/8 counted in two and 12/8 in four as the normal way to count those meters; a reading that wants six and twelve counts would fail.
- What I did: 74 count-ins (26 at 1280x720 including two pack songs, 24 at each other size). Built-in songs in all four meters, a rudiment, my own imported charts in all four meters, a 34 BPM and a 250 BPM song, MIDI imports in 3/4, 6/8, 12/8 and one with a tempo change, a start from a later section, Perform, metronome off, 40% and 130% tempo, a loop, a message strip showing, backing drums on. I read the numbers from the screen every frame, logged every click the app scheduled, listened to the app's sound output for each click, and sent one hit at "first click plus one bar" worked out from my own arithmetic.
- Observed: 74 of 74 right. Numbers shown were 1234, 123, 12, 1234. Each count had one click, the first accented, all found in the sound output. Click spacing was within 10.7 ms of the beat. The number appeared 0 to 28 ms after its click and cleared 1 to 27 ms after the bar began. My independent hit was judged Perfect every time, at most 10.7 ms off. The pack is all 4/4 (50 of 50 charts), so pack songs cover 4/4 only.

**6.2 Space or Escape pauses within 100 ms: PASS**

- Reading: from the key event to the pause menu being on screen (the frame after it), with the song clock stopped and the app's sound silent.
- What I did: 70 key presses (26 at 1280 with the densest pack song, 22 at each other size), Space and Escape alternating, in the count-in, mid-song, in a loop, in Perform, with a message strip, at 250 and 34 BPM, at 60% tempo, in a built-in 6/8 song and a rudiment, with backing drums sounding.
- Observed: paused in the same event, 0.2 to 4.4 ms after the key; the next frame was done 2.4 to 18.7 ms after the key. Sound output was 0.0000 from 130 ms after the key in every case (0.31 to 0.88 before). A held Escape (eight repeats) paused once and did not quit.
- Not counted as a failure: in the 1.2 seconds between the end of the last bar and Results, Space and Escape do nothing. The song is over by then.

**6.3 The pause menu offers Resume, Restart, Slower and Quit, and works with pads: PASS**

- Reading: all four are on screen and each can be reached and carried out with pad hits alone.
- What I did, at all three sizes, with MIDI hits: Tom 2 four times then Tom 1 twice; Snare on each action; Tom 3; kick, hi-hat, ride, crash 2 and a soft snare; menu pads moved to other pads; a pause in a loop's count-in.
- Observed: the menu read Resume, Restart, Slower, Quit with Resume focused, fully in view. Focus moved Restart, Slower, Quit, Resume, Quit, Slower. Slower restarted at 95 BPM from 100 with score 0. Restart kept the tempo and zeroed the score. Resume closed the menu and the song ran on. Quit and Tom 3 went to Ready. Non-menu pads and a velocity-15 snare did nothing. With the menu pads moved, the new pads worked and the old Snare did nothing; the legend followed.
- By design: a pad hit in the first 500 ms of a pause is ignored (seen: a Snare at 100 ms did nothing, at 0.9 s it resumed).

**6.4 Resume rewinds to the start of the bar and counts in for one bar: PASS**

- Reading: after Resume the song is at the first beat of the bar the pause fell in, preceded by a full one-bar numbered count-in at that bar's tempo, and the bar is scored once.
- What I did: 14 scenarios with 23 resumes on my own charts, played by a robot that never reads the app's note times (it plays from my chart, the tempo and the count-in clicks), so a wrong rewind makes it miss. All four meters, bar 1 to the last bar, 25 ms before and 39 ms after a bar line, three pauses in one bar, a pause in the first count-in and in a resume's count-in, an import with a tempo change, 70% and 130%, Perform, a two-pass loop; resumed by pad, Space, Enter and mouse. Three more runs on a built-in 12/8 song, a rudiment and a pack song. 1280x720 only.
- Observed: every resume counted 1234, 123 or 12 with one click each at the bar's own beat (429 ms in the 140 BPM bars of the tempo-change song, 667 ms in its 90 BPM bar). The first click came 301 to 326 ms after Resume. The score went back to exactly the bar-line value each time. Every run ended with every note hit once, no extra hits, worst offset 0.2 ms, and the same score as an unpaused perfect run. A pause in a count-in counted the same bar in again.

**6.5 After a resume, an attached recording is within 30 ms of the chart: PASS, with a caveat**

- Reading: at every frame the recording can be heard after a resume (playing, volume above 0.01), its position is within 30 ms of the chart's. Position is `songAudio.currentTime` against my own arithmetic from the game clock.
- What I did: a 40-second click-track WAV attached through Settings, My songs, Attach audio and the file chooser. 27 resumes measured for 3.5 s each: mid-song at 100%, 80%, 125% and 60%, into bar 1 (top of the file), offsets of +350 ms and -1500 ms, a loop, Perform, a pause in the count-in.
- Observed: 27 of 27 within 30 ms while heard; worst 18.9 ms, mid-song resumes 0.4 to 9.4 ms. Never heard during a count-in.
- Caveat: resumes into the bar holding the top of the file came in 74 to 88 ms after the bar (five times) and once 726 ms after it, when it was also 43 ms out of step while still silent. Mid-song resumes came in 19 to 33 ms after the bar. If the test is read as "sounding and in step from the bar's first 30 ms", resumes into bar 1 fail.

**6.6 Unplugging the kit pauses the song and shows one line asking to reconnect: PASS**

- Reading: when the kit's input leaves the list or is marked disconnected during a song, the song pauses and one line of text, on one line of the screen, asks for the kit.
- What I did: 46 checks. Both kinds of unplug at all three sizes; in the count-in, a loop, Perform, a 40 BPM song, with a message strip, while already paused; three rounds in one song, the last under a new port id; on Home; with a second input present in either order; after a reload.
- Observed: paused 0.1 to 0.7 ms after the change every time. The line "Kit unplugged. Plug it in again." sat on one line, in view, above the four actions, with no other message raised. The song stayed at the same position. Plugging back in changed the line to "Paused" and left the menu; Snare then resumed and the song played to the end (64 of 64). Unplugging the other input did not pause; a Snare note on it did not resume. On Home nothing paused.

**6.7 In loop mode the section repeats with no gap longer than one beat, and shows the pass number and each pass's accuracy: PASS**

- Reading: the time from the last beat of one pass to the first beat of the next is no more than one beat, and the pass number and the accuracy of every finished pass, the last included, are on screen during play.
- What I did: four passes of a 2-bar section with 0, 1, 2 and 4 notes left out, at all three sizes (once with a message strip); eight passes at 130 BPM; a whole 3/4 song twice; a 6/8 song four times; loop off; a pause in pass 2; a pack song twice.
- Observed: readout went "1/4", "2/4 100%", "3/4 100% 94%", "4/4 100% 94% 88%", "4/4 100% 94% 88% 75%", matching the notes I left out. Last click of a pass to first click of the next: 599.9 to 600.1 ms at 100 BPM, 461.4 to 461.7 at 130, 476.3 in 3/4, 1000 in 6/8, 740.8 on the pack song; passes were 4800 ms each. Longest gap between notes 300 ms. The eight-pass readout fitted on one line at 1280x720 (847 to 1256 px, 17.6 px type), clear of everything else, 15 words on screen at most. Loop off shows no readout.
- Two things short of ideal: the last pass's figure is on screen for 1.05 s before Results, and Results does not show pass figures. For about 133 ms after each pass the new pass number shows before the finished pass's figure.

**6.8 With the tempo ladder on, a pass at 95% or better raises the next pass by 5 BPM: FAIL**

- Reading: the next pass is 5 BPM faster when, and only when, the pass's accuracy (notes hit / notes) is 0.95 or more. The plain wording states only the "when"; I took the "only when" as part of it, because a ladder that also rises below 95% is not the rule the test describes.
- What I did: switched the ladder on by clicking Settings, Play, Tempo ladder (stored, row read "On"). Measured each pass's tempo from the spacing of the metronome clicks.
- Observed, passing: 20-note section, passes 100%, 95% (19 of 20), 90%, 100%: 100, 105, 110, 110 BPM. 16-note section, 93.75% then 100%: 100, 100, 105. From 60 BPM, four perfect passes: 60, 65, 70, 75. 6/8: 60, 65, 70. Pack song: 81, 86. Ladder off: 100, 100, 100. A pause and resume in a raised pass kept the ladder going (110 at the end).
- Observed, failing: 19-note section, pass 1 with 18 of 19 notes hit (94.74%): the next pass was 105 BPM. The readout showed that pass as "95%". Same result in two separate runs. The app compares the rounded percentage, so any pass from 94.5% up raises the tempo (35 of 37, 52 of 55, 121 of 128).
- If the owner reads the test as "the figure on screen is 95% or more", this test passes and so does M6.
- Also seen: the first beat of a raised pass is partly at the old tempo (578 ms instead of 571 at 105), because the pass is settled about 130 ms into the next one. At the ceiling the rise is smaller or nil (128, 130, 130 on a 100 BPM song).

## Concerns outside the tests

- **The start of a recording is cut off from the top of the file.** On a first start and on a resume into bar 1 the recording is silent for the first 50 to 90 ms of the bar, and once for 726 ms. A recording with a strong first downbeat loses it.
- **Count-in and metronome clicks can sound up to about 10 ms off the beat** in this browser. The on-screen clock and scoring are not affected.
- **Wrong pass number during a resume's count-in in a loop.** After a pause in pass 2 the readout showed "1/3 94%" until the count-in reached pass 2's start.
- **Slower at the lowest tempo** restarts the song at the same tempo with no message.
- **Slower in Perform** restarts as a Practice run of the whole song at 5 BPM less and changes the tempo kept for that song.
- **A pause 25 ms before a bar line** rewinds a whole bar.
- **After a ladder run** the log and Ready show the starting tempo (100), not the tempo reached (110).
- **Flam rudiments:** a grace note written before beat 1 falls inside the last count of the count-in by its lead time. Not run.
- **After a reload the kit is not connected until Connect is pressed** in this test browser.
- Not covered: 6.4 and 6.5 at 1440x800 and 1920x1080; pack songs in any meter other than 4/4 (the pack has none); real hardware.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/ . Run one at a time from that folder.

- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/lib.js : the harness (simulated kit with unplug and replug, click log, sound tap, chart, MIDI and WAV writers).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/t61.js : 6.1. `node t61.js 1280 720 pack` (leave out `pack` to skip the pack; about 2 minutes a size).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/t62.js : 6.2 and 6.3. `node t62.js 1280 720 pack` (about 5 minutes).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/t64.js : 6.4. `node t64.js 1280 720 pack` (about 8 minutes).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/t65.js : 6.5. `node t65.js 1280 720 ABCDEFGHI` (about 6 minutes).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/t66.js : 6.6. `node t66.js` (about 6 minutes).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/t67.js : 6.7 and 6.8. `node t67.js pack` (about 7 minutes). Its "in view and unclipped" flag is wrong (it also samples after Results has replaced Play) and marks several 6.7 lines BAD for that reason alone; the readout's place was checked with dbg2.js instead. The two pause-in-a-loop lines are BAD for the wrong pass number described under Concerns. The real failure is the line "19-note section x3".
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r2/dbg2.js : prints where the loop readout sits and saves a screenshot. `node dbg2.js`.
- Outputs of my runs are the o6*.txt files in the same folder (o67b.txt is the 6.7/6.8 run reported here).
