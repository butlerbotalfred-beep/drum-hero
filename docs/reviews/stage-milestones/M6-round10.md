VERDICT: FAIL

M6 (Count-in, pause and loop), review round 10, done independently from nothing on 20 November 2026.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `92ab2c6fdcb8a3da19236e12b54899e734353a71c0581f42a73df4d953953afb`. I checked the hash at the start and at the end, and the file did not change. I did not rebuild it.
- Window sizes: 1280x720, 1440x800 and 1920x1080. Each test ran at one or more of these sizes, as listed in its entry.
- How the tests were driven: I wrote my own simulated MIDI access, installed before the page loads. It has one input "Roland TD-17" that can be removed, marked disconnected, put back or joined by a second input, plus one output. The app's own "Connect kit" button is pressed to connect it. Every pad hit and every played note reaches the app as a note-on (0x99) delivered through the input's `onmidimessage`, with the intended time on `timeStamp`. A small in-page driver plays each note of the running game at its note time. I confirmed that the hits arrive and are scored: runs score 100% Perfect with score equal to the sum of note points, deliberate skips show up as misses, and the pause menu reacts to pad notes. App internals (openReady, rd, prefs, game) are used only to set up a run and to read state. Songs are started with the Snare pad on Ready. Network requests are refused by the browser context: 0 were attempted in any run.

## 6.1 PASS: one-bar numbered count-in with clicks before the first note in 4/4, 3/4, 6/8 and 12/8
- **Reading used:** all of these must hold.
  - The count shows the numbers 1..N on screen, one per counted beat: 4 in 4/4, 3 in 3/4, 2 dotted quarters in 6/8, 4 in 12/8.
  - There is one click per count, and the first click is accented.
  - The count-in lasts exactly one bar at the chosen tempo.
  - The last count click comes before the first note.
  - Clicks are present even with the metronome turned off.
- **What I did:** I recorded each oscillator start (frequency and scheduled time, mapped to performance.now()) and sampled `#countNum` on every frame. Cases:
  - Built-in charts: rud1 (4/4), rud20 (4/4 with flams), s-34, s-68, s-68k (pickup), s-128, s-34 in Perform, s-128 at 40% (21 BPM) with Click off, and s-68fill starting at section 3.
  - Eight MIDI files I imported through the app's Import MIDI, in each meter at very slow and very fast tempos: 4/4 at 40 and 240, 3/4 at 35 and 200, 6/8 at 30 and 150, 12/8 at 30 and 120.
  - Two imported songs starting at section B in a loop.
  - All of these at 1280x720 and 1920x1080: 19 cases at each size, all OK.
  - One worship pack song (4/4; all 50 pack songs are 4/4) at 1920x1080.
- **Numbers:**
  - Count length equalled the bar length every time. Examples: 4/4 at 240 gave 1000 = 1000 ms; 3/4 at 96 gave 1875 = 1875; 6/8 at 54 gave 2222.2 = 2222.2 with 2 counts; 12/8 at 52 gave 4615.4 = 4615.4 with 4 counts; 12/8 at 21 BPM gave 11428.6 = 11428.6.
  - The numbers shown were exactly 1,2,3,4 / 1,2,3 / 1,2 / 1,2,3,4, each appearing within about 15 ms of its click.
  - The first click was accented (1600 Hz) and the others were 1000 Hz.
  - The last count click came one beat before t = 0 (the first note) in every case.
  - The count clicks sounded with Click off. That run had no metronome clicks after the count, as expected.
  - Pack song: 4 counts, 2963 ms count for a 2963 ms bar.
- **Note:** in rud20 the flam's grace note sits 30 ms before beat 1, so it falls after the last count click (at -750 ms) but inside the counted bar. I treated this as the count-in still preceding the music.

## 6.2 PASS: Space or Escape pauses within 100 ms
- **Reading used:** within 100 ms of the key's keydown, all of these must have happened:
  - the game clock stops,
  - the run's sound buses are silenced,
  - the pause menu is visible and painted.
- **What I did:**
  - Pressed Space or Escape mid-bar on five charts (4/4, 3/4, 6/8, 12/8 and a 240 BPM import) at all three sizes.
  - Paused during the first count-in and during the count-in after a resume.
  - Clicked the pause icon.
  - Unplugged the kit (see 6.6).
- **Numbers:**
  - keydown to paused: 0 to 0.2 ms.
  - keydown to `#pause` shown: 0.3 to 1.1 ms.
  - keydown to two frames after it was shown (painted): 16.8 to 31.8 ms.
  - The buses were muted (`g.bus`/`g.cbus` removed) in every case.
  - A held Escape with key repeats paused once and did not quit. Escape twice quits to Ready.

## 6.3 PASS: pause menu offers Resume, Restart, Slower, Quit, and works with pads
- **Reading used:** the menu shows exactly these four actions, and the default pads do all of these:
  - Tom 1 and Tom 2 move the focus.
  - Snare selects.
  - Tom 3 is Back, which quits.
  - Other pads do nothing.
  - Each of the four actions does what its name says.
- **What I did and saw, on five charts at all three sizes:**
  - The menu text was "Paused | Resume Restart Slower Quit" with the focus on Resume.
  - A Tom 2 hit 50 ms after the pause was ignored. This is the 500 ms guard against the stroke being played.
  - After that, Tom 2 moved the focus Restart > Slower > Quit > Resume (wrapping). Tom 1 moved it to Quit (wrapping) and then back up to Resume.
  - Kick, hi-hat and Crash 1 left the focus unchanged.
  - Snare on Resume resumed.
  - Snare on Restart started a new run at the same 96 BPM with a count-in.
  - Snare on Slower started a new run at 91 BPM (5 BPM slower) and stored 91 on Ready.
  - Snare on Quit went to Ready, and Tom 3 went to Ready.
  - Arrow keys and mouse clicks also worked.

## 6.4 PASS: resume rewinds to the start of the bar and counts in for one bar
- **Reading used:** after Resume, all of these must hold:
  - Play restarts from the bar line of the bar the pause fell in.
  - Notes from that bar on are un-judged and the score goes back to its value at that bar line.
  - Exactly one bar of numbered, clicked count-in comes first.
  - Every note ends up judged exactly once.
- **What I did:** paused in the middle of bar 2 on rud1, s-34, s-68, s-128 and a 240 BPM import, then resumed with the Snare pad, at all three sizes. I also paused inside the first count-in and inside a resume's count-in.
- **Numbers:**
  - Resume bar = the bar line before the pause every time: for example a pause at 4274 ms gave the bar at 2666.7; a pause at 7392 ms (12/8) gave the bar at 4615.4.
  - Count-in = one bar: 2666.7, 1875, 2222.2 and 4615.4 ms, equal to the bar length.
  - Counts shown were 1..N, with N clicks and the first accented.
  - Notes after the bar line had 0 judged.
  - At the end, every run had perfect = notes (64/64, 42/42, 64/64, 136/136, 8/8), 0 misses, and score equal to the sum of note points, so nothing was counted twice.
  - A pause in the first count-in counted the same bar 0 in again: count from -1875 to 0.
  - A pause in a resume's count-in counted the same bar (1875) in again, not the bar before.

## 6.5 PASS: after a resume, an attached recording is within 30 ms of the chart
- **Reading used:** at every frame from the resume on, while the recording is heard (playing with volume above 0.01), |songAudio.currentTime - chart position| must be 30 ms or less. Two further conditions:
  - The recording must actually be heard after the resume, so it cannot pass by being silent.
  - `songAudio` is read afresh at each sample.
- **What I did:**
  - Wrote a WAV click track and attached it to a song I imported, through the app's own `#audioFile` input. The song is 4/4 at 100 BPM, 8 bars, with sections every 2 bars.
  - Ran 15 resumes, each repeated twice (30 measured resumes), at 1280x720:
    - mid-song at 100%, 70% and 130%,
    - in bar 1 (the very top of the file),
    - in a looped section at the first bar of a later pass and in mid-pass,
    - in a top-of-file looped section,
    - with audio offset +400 ms and with -500 ms (the recording comes in after bar 1),
    - after an unplug and replug.
- **Numbers:**
  - Worst |error| while heard was 24.5 ms (a resume into pass 2 of a top-of-file loop). All other resumes were 2.2 to 15.7 ms.
  - 0 samples over 30 ms out of about 18,000 heard frames.
  - After the bar line the recording was heard in 89 to 99.9% of frames. It came in 17 to 33 ms after the bar line in mid-file cases and 73 to 100 ms after it at the top of the file. With offset -500 it came in at 635 to 647 ms, which is where that file begins.

## 6.6 PASS: unplugging the kit pauses the song and shows one line asking to reconnect
- **Reading used:** when the kit input leaves the browser's list, or stays in it marked disconnected, all of these must hold:
  - The running song pauses at once.
  - A single line asking for the kit is shown.
  - No other input is adopted as the kit.
- **What I did and saw:**
  - Removed the kit from the input list mid-song at all three sizes. I also, at 1280:
    - marked it "disconnected" while it stayed in the list,
    - unplugged during the count-in, in Perform, during a 4-pass loop, and while already paused,
    - unplugged with a second input ("IAC Driver Bus 1") present,
    - unplugged with a message strip showing.
  - The pause came 1.1 to 2.4 ms after the statechange.
  - The pause text was exactly "Kit unplugged. Plug it in again." on one rendered line, followed by the menu.
  - The IAC bus was not adopted: the input stayed "". A Snare hit on the bus did not press Resume.
  - When the kit came back on its own id, the line changed to "Paused" and the menu stayed. Resuming then judged the following hits normally (7 hit, 0 missed).
  - A kit coming back under a new id was adopted.
  - Unplugging outside a song caused no pause and no message.

## 6.7 PASS: loop repeats with no gap longer than one beat, shows the pass number and each pass's accuracy; at the very top of the file the recording may be unheard up to 0.4 s after a repeat (amended 18 Nov)
- **Reading used:** all of these must hold.
  - Consecutive passes are exactly one section apart.
  - Beats and metronome clicks never have an interval longer than one beat across a repeat.
  - The first note of every pass sits at the same offset.
  - `#passTag` shows "current/total" plus the accuracy of each finished pass. The accuracy must equal floor(hit × 100 / notes).
  - For an attached recording that starts mid-file, the longest unheard stretch after a repeat must be at most one beat. I held this stricter mid-file case to one beat.
  - At the very top of the file, the longest unheard stretch after a repeat must be at most 0.4 s.
- **What I did:**
  - Five songs I imported, with 1-bar sections and click-track recordings attached: 4/4 at 120, 4/4 at 200 played at 260 (130%), 3/4 at 90 played at 36 (40%), and 6/8 at 50 (two of these). I looped them 2, 4 or 8 times, both at the top of the file and mid-file.
  - Built-in s-34ch chorus ×2 and s-128 ×2.
  - Pack song ×2.
  - At 1280x720 and 1920x1080.
  - In one run I deliberately missed notes.
- **Numbers:**
  - Pass spacing was exactly the section length: for example 2000/2000/2000 ms, 923.1 ×7, 5000, 15000, 28656.7.
  - The longest beat interval equalled the beat (500, 230.8, 1666.7, 1200, 625, 895.5).
  - The longest metronome click gap was beat + 0.2 to 11 ms.
  - The first note was at +0 ms in every pass.
  - The tag went "1/4" > "2/4" > "2/4 66%" > "3/4 66% 100%" > ... > "4/4 66% 100% 91% 100%". The figures match hits: 8/12 = 66 and 11/12 = 91, both rounded down.
  - Recording:
    - Mid-file repeats were unheard for 0 ms, with sync 1.5 to 8.1 ms.
    - Top-of-file repeats were unheard for 60 to 100 ms in most cases. The worst was 244 ms, once in 14 repeats at 260 BPM. That is over one beat (230.8 ms) but inside the amended 0.4 s.
    - Sync while heard was at most 26.9 ms.

## 6.8 FAIL: tempo ladder, +5 BPM after a pass at 95% or better, up to exactly 130% (amended 17 Nov)
- **Reading used:** this is the stricter of the two reasonable readings. A pass at 95% or better makes the whole next pass exactly 5 BPM faster, or the smaller step that lands exactly on 130%, and never more. A pass below 95% leaves the next pass at the same tempo for its whole length.
- **What passed:** every pass played at 95% or more raised the next pass by exactly 5 BPM and stopped exactly at 130%. I measured the tempo from the spacing of the beats the app actually used:
  - 4/4 song at 100, starting at 100: 100,105,110,115,120,125,130,130.
  - Starting at 60: 60..95 with no cap reached.
  - 3/4 song at 97, starting at 112: 112,117,122,126.1, and then held at 126.1.
  - 6/8 song at 54: 54,59,64,69,70.2, and then held at 70.2.
  - A 92.5 BPM song starting at 105: 105,110,115,120,120.25, and then held.
  - A 25 BPM import: 25,30,32.5,32.5.
  - A 240 BPM song starting at 300: 300,305,310,312, and then held at 312. Starting at 312 it stayed at 312.
  - 12/8 song at 90 starting at 100: 100,105,110,115,117.
  - Built-in s-68fill (52) starting at 60: 60,65,67.6,67.6.
  - rud1 at 110: 110,115.
  - Each of these passes had a constant tempo (beat-interval spread 0 ms).
  - The threshold: a pass at 19/20 (95%) raised the next one. The readout says 95%.
- **What failed:** when a pass falls below 95% only through its last notes, the next pass starts raised. The tempo is then dropped back in mid-pass.
  - Case 1: a 20-note pass with its last two notes missed scored 90%. The next pass began at 105 BPM and was put back to 100 at 138 ms into the pass. In `lastRun.segs`, the segment starting at t=2400 is 105 BPM and the one starting at t=2538 is 100 BPM. The average tempo measured from the beats was 100.29 instead of 100, and beat intervals in that pass varied by 6.9 ms.
  - Case 2: a pass at 18/20 (90%, deciding miss 143 ms before the repeat) was followed by a pass that started at 110 and fell back to 105. Measured tempos were 100, 105, 105.31, 110 instead of 100, 105, 105, 110.
  - In both cases, with latency 0, the miss had already been judged before the repeat: at 2370 ms against a repeat at 2400, and at 2263 ms against 2286. So this cannot be put down to the judging window running past the repeat.
  - The builder's README describes this behaviour: the tempo is put right about 0.13 s into the next pass when the decision comes within 150 ms of the repeat.
- **Verdict:** under the literal wording alone (only the raise after a pass of 95% or better), this test would pass. Under the "and only then" reading I applied, a pass under 95% partly raises the next one, so it is a FAIL. The owner may choose to accept this as a design limit.
  - One case cannot be avoided: when the deciding note's 120 ms judging window runs past the repeat, no implementation can know the result before the next pass starts.
  - The cases I measured could have been avoided: in both, the result was known before the repeat.

## Concerns outside the tests
- **Odd meters:** a song imported in 7/8 or 5/8 gets a count-in longer than its bar. The count-in beats are rounded from `chart.pulses`.
  - 7/8 at 100: 4 counts lasting 2400 ms, for a 2100 ms bar.
  - 5/8: 3 counts lasting 1800 ms, for a 1500 ms bar.
  - 5/4 and 2/2 were correct.
  - The plan's four meters are unaffected.
- **Top-of-file loops at very fast tempos:** the recording drop-out after a repeat can exceed one beat. I saw 244 ms at 260 BPM, where a beat is 231 ms. This is allowed by the 18 November amendment but is audible.
- **Flams on beat 1:** the grace note of a flam on beat 1 of bar 1 sounds 30 ms before the counted bar ends (rud20). This is musically normal.
- **Margin on 6.5:** the worst resume sync seen was 24.5 ms against the 30 ms limit. This is the top-of-file corner, on this machine. The README reports different player behaviour on faster machines (Mac, 120 fps), which I could not test.
- **Uncovered:** I did not test a reload during or after a song (none of the M6 tests needs one), or more than one MIDI output.
- No page errors or console errors appeared in any run, and no outside request was attempted.

## Scripts
All my scripts are in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r10/. Run them with node from that folder, one at a time. Generated .mid and .wav files are written to the same folder; they are my own and contain no pack data.

| Script | What it does | Command |
|---|---|---|
| `lib.js` | Simulated MIDI with plug and unplug, oscillator click recorder, note driver, MIDI and WAV writers, import and attach helpers | (shared) |
| `audlib.js` | Per-frame recording sampler | (shared) |
| `t61.js` | 6.1 | `node t61.js <0\|1\|2 size>` (about 3 min) |
| `t62_4.js` | 6.2, 6.3, 6.4 | `node t62_4.js <size>` (about 3 min) |
| `t65.js` | 6.5 | `node t65.js <size> <repeats>` (about 6 min per repeat) |
| `t66.js` | 6.6, all three sizes | `node t66.js` |
| `t67.js` | 6.7 | `node t67.js <size> <repeats>` (about 4 min) |
| `t68.js` | 6.8 | `node t68.js` (about 5 min) |
| `t68b.js` | 6.8 detail of the late correction | `node t68b.js` |
| `tpack.js` | Worship pack song: count-in, pause, resume, loop. Reads the pack folder in place; nothing is copied. | `node tpack.js` |
| `todd.js` | Odd-meter count-in concern | `node todd.js` |

Raw outputs are in the same folder: t65-run1.txt, t66-run1.txt, t67-run1.txt, t67-run2.txt, t68-run1.txt, t61-run2.txt, t62-run2.txt, t62-run3.txt and tpack-run1.txt.
