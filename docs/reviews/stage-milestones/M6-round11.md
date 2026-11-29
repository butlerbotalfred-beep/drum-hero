VERDICT: FAIL

M6 (Count-in, pause and loop), review round 11, by an independent reviewer.

- App tested: /home/claude/drumhero/dist/index.html, sha256 67eea4836d8916129fbd5d2d61efe0ffaab0fdf08718a97c09b83ed332a5b5c2. I did not rebuild it.
- Window sizes: 1280x720 (all tests), plus 1440x800 and 1920x1080 for 6.1, 6.2, 6.4 and 6.6. 6.5, 6.7 and 6.8 ran at 1280x720 only. The pack check ran at 1440x800.
- Setup: headless Chromium through Playwright, one browser at a time. Every request that was not file:, blob: or data: was refused, and window.open was stubbed. A stand-in for navigator.requestMIDIAccess was added before the page loaded, offering an input "Roland TD-17", an optional second input "IAC Bus 1" and two outputs. I then pressed the app's own Connect kit button. Every pad hit and every drummed note was a note-on message (0x99, note, velocity) delivered to the input's onmidimessage with a device time stamp. The judged counts confirm that the app scored those messages (for example 64 of 64 perfect after three resumes).
- Songs used: built-in lessons and rudiments, MIDI files I wrote and imported through the app's own #midiFile input, hand-made charts added with addUserChart, and the worship pack read in place with setInputFiles('#packDir', ...). I copied nothing from the pack. Recordings were click-track WAVs I wrote and attached through the app's #audioFile input, with audioFor set to the song. That is the same path the Attach audio button takes, minus the click that opens the file chooser.

## 6.1 PASS: one-bar numbered count-in with clicks in 4/4, 3/4, 6/8 and 12/8
Reading: before the first note there is exactly one bar at the chosen tempo. It shows the numbers 1..N in order, one per counted beat (4, 3, 2 dotted quarters and 4). Each count has a click, the first one accented. The number has gone by the first note.
What I did: 17 runs at 1280x720 and 4 each at the other two sizes:
- built-in 4/4, 3/4 at 100% and 60%, 6/8 at 100% and 130%, and 12/8
- Perform mode, the metronome off, and a later section looped
- imported 6/8 (160 dotted), 12/8 (26.67 dotted, very slow), 3/4 at 250 and 4/4 at 300
- hand-made 3/4 at 30, 6/8 at 260 and 12/8 at 200, one of them with a long title

I sampled #countNum every frame and logged every OscillatorNode start (frequency and scheduled time).
Observed: every run showed the right numbers (1,2,3,4 / 1,2,3 / 1,2). The count-in length equalled the bar length to 0.1 ms in every case: for example 3333.3 ms at 72, 461.5 ms at 6/8 260, and 8998.9 ms at 12/8 26.67. There were N clicks, the first at 1600 Hz and the rest at 1000 Hz. They fell within about 11 ms of the beat times; the scatter is from my reading of AudioContext.currentTime. The number was on screen at every size and was gone within one frame (2 to 16 ms) of the first note.

## 6.2 PASS: Space or Escape pauses within 100 ms
Reading: from the key event, the song clock stops, the recording stops and the pause menu is painted on screen, all within 100 ms.
What I did: pressed Space and Escape with real Playwright key presses during the count-in, mid-song, in Perform (6/8) and in a loop. I did this at all three sizes, with the auto drummer playing. A MutationObserver plus two animation frames timed the paint.
Observed: the menu was shown 0.7 to 1.1 ms after the key and painted 17.6 to 40.1 ms after it (worst 40.1 ms at 1920x1080). The clock stopped 0.2 to 2.4 ms after the key, and songAudio was paused. Holding Escape for 0.9 s paused once and did not quit.

## 6.3 PASS: pause menu offers Resume, Restart, Slower, Quit and works with pads
Reading: the four items are shown. The default menu pads move (Tom 1 / Tom 2), select (Snare) and go back (Tom 3), and each of the four actions does what it says when chosen by pad.
Observed:
- The items read "Resume|Restart|Slower|Quit" with Resume focused. The legend reads Tom 1 Left / Tom 2 Right / Snare Select / Tom 3 Quit.
- Tom 2 stepped to Restart, Slower and Quit, then wrapped to Resume. Tom 1 wrapped back to Quit.
- Kick, hi-hat and Crash 2 did nothing.
- A Tom 2 hit within 500 ms of the pause was ignored. That is by design, so the stroke being played cannot press a button.
- Restart by Snare: song time back to -3331 ms, countTo 0, score 0, nothing judged.
- Slower by Snare: 72 to 67 BPM, restarted, and Ready remembers 67.
- Tom 3 went to Ready, and so did Select on Quit.
- A mouse click on Resume also works (used in 6.4).

## 6.4 PASS: Resume rewinds to the start of the bar and counts in one bar
Reading: after a resume, play starts again at the start of the bar the pause fell in. I worked out that bar myself from the bar length at the current tempo. One bar of count-in comes first (numbers 1..N, N clicks, the first accented, as long as one bar). Notes from that bar on are taken back and judged again.
What I did: 12 pause positions at 1280x720 and one each at the other sizes:
- 15 ms after a bar line, mid-bar, and 25 ms before a bar line
- during the first count-in, and in the first bar
- 3/4, 6/8, and 12/8 at 130%
- a pause inside the count-in that follows a resume
- three resumes in one rudiment run

Resumes were by Space, by Snare pad and by click.
Observed:
- The resume bar matched my bar start in every case: for example a pause at 8376 ms went to 6666.7, at 6649 to 3333.3, at 4755 (3/4) to 3750, and at 3832 (12/8 at 68) to 3529.4.
- Count-in length equalled the bar to 0.1 ms. The clicks were A--- / A-- / A- at the beat times (within 1 ms).
- Every note from the bar on was un-judged and judged again.
- A pause during a count-in counted the same bar in again; it never went back a further bar.
- The rudiment with three resumes ended 64 perfect, 0 miss.
- My first-count-in and inside-the-count-in cases flagged a number shown before the count. That number was the one frozen on screen while paused, not a fault.

## 6.5 PASS: after a resume, the attached recording is within 30 ms of the chart
Reading: at every frame after a resume while the recording is heard (playing, volume above 0.01), songAudio.currentTime is within 30 ms of the chart position. I read songAudio afresh every frame and compared it with chartPos at that instant. The run ends only after the song or after more than 3 s past each resume. I also report how long the recording stays unheard after the resume bar line.
What I did: 24 runs. Song A (imported 4/4, 100 BPM, 8 bars, sections at bars 0 and 4) with a click WAV:
- whole song at 100%, 60% and 130%, with resumes mid-file, near bar lines and at the very top of the file
- section B looped, with a resume in the first bar of pass 2
- section A (top of file) looped
- three resumes at the top at 77 BPM
- section A at 60%

Song C (4/4, 200 BPM, one-bar sections) at 260 BPM, eight passes with a resume in pass 2, both mid-file and at the top of the file, with the loop repeats that follow.
Observed:
- No heard frame after a resume was more than 30 ms off. The worst per run ranged from 3.5 to 26.4 ms, over 212 to 1109 heard frames per run.
- After a mid-file resume the recording was heard within 0 to 16 ms of the bar line.
- At the top of the file it came in 67 to 102 ms after the bar line, and 201 to 233 ms in 3 of 4 runs at 260 BPM. It was in step when it came in.

## 6.6 PASS: unplugging the kit pauses and shows one line asking to reconnect
Reading: when the kit's input leaves the device list, or stays listed with state "disconnected" (onstatechange fired), the song pauses and the pause panel shows exactly one line of text asking for the kit.
What I did: unplugged by deleting the port and by marking it disconnected:
- mid-song, during the count-in, while already paused, in Perform and in a loop
- with a second input (IAC bus) present
- at all three sizes

I also removed a non-kit input, brought the kit back under its old id and under a new id, and resumed by pad after replugging.
Observed:
- The song paused 1.1 to 1.6 ms after the statechange, and the recording stopped.
- The line read "Kit unplugged. Plug it in again." on one rendered line (50, 56 and 75 px tall, one line height at each size), followed by the four actions.
- The other input was never adopted; its hits did nothing.
- Replug: the line went back to "Paused", the menu stayed, and Snare resumed.
- A non-kit input leaving did not pause.
- A kit returning under a new id was taken and listened to.

## 6.7 PASS (as amended 18 Nov 2026): loop repeats with no gap over one beat, shows pass number and each pass's accuracy
Reading: I measured the time added at each repeat (pass start minus previous pass start minus the section length at tempo); it must be under one beat. #passTag must show "pass/total" and the accuracy of every finished pass, and must equal floor(hits*100/notes), which I computed from the judged notes. A mid-file recording must not be unheard after a repeat for longer than one beat. Where the section starts at the very top of the file, it may be unheard for up to 0.4 s, which I measured.
What I did:
- Song A section B (mid-file) x4 at 100, with deliberate misses.
- Song A section A (top of file) x4 at 100, 3 runs, and x2 at 60, 3 runs.
- Song C bar 1 (top of file) x8 at 260 (beat 231 ms), 11 runs, misses in alternate passes.
- Song C bar 3 (mid-file) x8 at 260, 9 runs.
- Song C bar 1 x8 at 200 and at 120, 3 runs each.
- A pack chart looped twice.
Observed:
- Time added at every repeat: 0.00 ms in every case. Note gaps across a repeat equalled the chart's own gap (300 ms).
- Pass readout: "1/4", "2/4 100%", "3/4 100% 96%", ... It matched my own figures in every run, for example 100/87/100/62/100/37/100/12 and 100/96/90/100.
- Mid-file recording: unheard 1 to 9 ms after each repeat.
- Top of file: of 84 repeats measured (60 at 260 BPM), the longest unheard stretch was 380 ms, so none was over 0.4 s. At 260 BPM 7 of the 60 were longer than one beat, all within the amended 0.4 s. At 200 BPM the most was 245 ms; at 100 BPM, 43 to 90 ms.
- The pass readout fitted on screen at 1280x720. I did not measure it at the other sizes.

## 6.8 FAIL: tempo ladder +5 BPM per pass at 95% or better, up to 130%
Reading: a pass at 95% or better makes the whole next pass exactly 5 BPM faster, and the last raise is the smaller step that lands exactly on 130%. I took the stricter reasonable reading, that only such a pass raises the next pass: after a pass under 95%, the next pass is played at the unchanged tempo all the way through. I measured each pass's real tempo from its length (bars x beats x 60000 / pass length) and also sampled game.curBpm.
What I did: 12 cases, each with a hand-made or built-in song:

| Song and start | Tempo of each pass |
|---|---|
| 100 from 100 | 100, 105, 110, 115, 120, 125, 130, 130 |
| 100 from 97 | 97, 102, 107, 112, 117, 122, 127, 130 |
| 72 from 72 | 72, 77, 82, 87, 92, 93.6, 93.6, 93.6 |
| 92.5 from 92.5 | 92.5, 97.5, ..., 117.5, 120.25, 120.25 |
| 200 from 250 | 250, 255, 260, 260 |
| 30 from 30 | 30, 35, 39, 39 |
| 72 from 43 | 43, 48, 53, ..., 78 |
| rudiment 1 (90) from 110 | 110, 115, 117, 117 |

Every one of these was exactly as expected, measured from pass length and from curBpm. A 19-note pass with one miss (94%) did not raise. A 20-note pass with one miss (95%) did raise. A 90% pass did not raise.

The failure: a song at 200 BPM with 19 notes in a one-bar pass and only the last note of pass 1 missed (94%), run 3 times. Pass 2 started at 205 BPM and was put back to 200 about 133 to 143 ms after the repeat. Its measured tempo was 200.556, 200.611 and 200.574 instead of 200, so pass 2 was about 3 ms short and its later notes came about 3 ms early. curBpm read 205 from 1205-1217 ms to 1334-1347 ms in the three runs. So a pass under 95% raised the next pass for its first ~0.14 s.

The builder's README describes this ("Only when the very last notes decide it ... the tempo is put right about 0.13 s into the next pass"). It happens when the last note of a pass is missed and its miss is judged after the repeat, that is, when the last note lies closer than about 120 ms plus latency to the end of the pass. Under a looser reading (net tempo per pass rounded to whole BPM, or only "good passes raise") 6.8 would pass. The ceiling part of 6.8 passes fully.

## Concerns outside the tests
1. Recording out of step in a loop without any resume: 6 frames 30 to 38 ms behind, near the repeat into pass 8, in one of 9 runs of song C bar 3 x8 at 260 BPM (mid-file). Also 4 frames up to 31 ms in one of 3 runs of song A section A x2 at 60 BPM (top of file). 6.5 covers only "after a resume", so this is not a verdict, but the recording can be heard over 30 ms off in plain loop play.
2. At the very top of a file the recording comes in 45 to 105 ms after the bar line, sometimes about 0.2 to 0.38 s, on a first start, after a resume and after each repeat. It is in step when it comes in, but a downbeat at the very top of a recording is not heard.
3. Unplugged kit: the pause menu still offers Resume, and a keyboard or mouse Resume plays on with no kit (not tried by me beyond the replugged case). A song started with no kit connected plays without any notice on Play.
4. Clicks are scheduled from AudioContext.currentTime, so they scatter about 10 ms against the clock. That is fine for a count-in.
5. I did not check whether drum hits during a pause are judged; my counter for that was wrong. The pause menu ignored kick, hi-hat and Crash 2.
6. Pack: 50 charts loaded, all 4/4, 73 to 107 BPM. The pack chart I tried (a fill played in its setting) had a count-in of exactly one bar (2963 ms at 81) and resumed at the right bar line (pause at 4444 to 2963). My count-number recorder did not run for it, so I saw no numbers there.
7. No page errors or console errors in any run.

## Scripts (in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r11/)
- lib.js: shared harness (simulated MIDI kit with unplug and replug, network blocked, oscillator and key logging, an in-page auto drummer that sends note-ons with time stamps, a MIDI file writer, a WAV writer, import and attach helpers).
- t61.js [sizes]: 6.1. `node t61.js 1280x720,1440x800,1920x1080`
- t62_64.js [sizes]: 6.2, 6.3 (1280 only) and 6.4. `node t62_64.js 1280x720` (about 3 min), then `node t62_64.js 1440x800,1920x1080`
- t66.js: 6.6 at all three sizes. `node t66.js`
- t65_67.js 65|67: 6.5 and 6.7 (writes songA/songC .mid and click WAVs). `node t65_67.js 65`; `node t65_67.js 67` (about 8 min); options `ONLY67="x8 at 260" REPS=8 node t65_67.js 67` and `EXTRA65=1 node t65_67.js 65`
- t68.js [filter]: 6.8. `node t68.js`, or `node t68.js "late decision"` for the failing case
- tpack.js: pack check (reads the pack in place). `node tpack.js`
Logs: t61.log, t62_64.log, t66.out, t65.out, t65b.out, t67.out, t67b.out, t68.out and tpack.log in the same folder.
