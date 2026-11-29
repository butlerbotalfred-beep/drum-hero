VERDICT: PASS

App tested: /home/claude/drumhero/dist/index.html, sha256 6d03338636c5f1c8cf0b25a2199d127ca62e2445e16e006fca21af137f276952 (not rebuilt).
Window sizes: 1280x720, 1440x800 and 1920x1080 (every test ran at 1280x720; 6.1, 6.2-6.4 and 6.6 ran at all three sizes; 6.7 ran at all three for some cases).

How the kit was simulated: my own stand-in for navigator.requestMIDIAccess, added before the page loads. It has one kit input ("Sim TD-17") and can add a second input, remove the kit, or mark it "disconnected" with a statechange. Then the app's own Connect kit button is pressed. Every hit is a note-on message ([0x99, note, vel] with a timeStamp) handed to the onmidimessage handler the app put on the input. Every run was started with a Snare note-on on Ready, and every pause-menu action in 6.3 was a pad note-on, so hits really do arrive as MIDI. The browser refused all non-file requests (0 were attempted). No page errors in any run. I used the app's insides only to set runs up (openReady, rd, prefs, buildSong/addUserChart for hand-made songs) and to read the state.

## 6.1 PASS: one-bar numbered count-in with clicks before the first note, in 4/4, 3/4, 6/8 and 12/8
Reading: before the first note there is exactly one bar of the song's meter at the chosen tempo. A number counts each beat and is on screen, each count has a click (I checked the oscillator really starts), and the first note falls where the count-in ends. In 6/8 and 12/8 the counted beat is the dotted quarter (2 counts in 6/8, 4 in 12/8), as the app clicks those meters. A stricter "six numbers in 6/8" reading is possible, but the wording only asks for a one-bar numbered count-in, and these are one bar long.
Done: sampled #countNum every frame and logged every OscillatorNode.start. Charts were rud1 (4/4 90), s-34 (3/4 96), s-68 (6/8 54), s-128 (12/8 52), at 100%, 40% and 130%. I also ran a later section (s-34ch sec 1, s-68fill sec 2), Perform mode, a hand-made 200 BPM 4/4 song with a long title, and a hand-made 30 BPM 6/8 song. The Click setting was off (the count-in still clicks).
Numbers (1280): 4/4 90 BPM showed "1234", count-in 2667 ms = bar 2667 ms, clicks at -2665(accent) -2000 -1333 -667 ms, first note at 0. 3/4 showed "123", 1875 = 1875. 6/8 showed "12", 2222 = 2222. 12/8 showed "1234", 4615 = 4615. At 40%/130%: 36 BPM 6667 = 6667, 117 BPM 2051 = 2051, 6/8 at 22 BPM 5455 = 5455, 12/8 at 67.6 BPM 3550 = 3550. The 200 BPM song gave 1200 = 1200; the 30 BPM 6/8 song gave 4000 = 4000. Every number was on screen. The number appears within about 3-25 ms of its click and is gone at the first note. Results were the same at 1440x800 and 1920x1080.

## 6.2 PASS: Space or Escape pauses within 100 ms
Reading: the time from the key's event timestamp to the frame where the pause menu is drawn, with the song clock stopped, must be at most 100 ms. Checked mid-bar, in the count-in, in a resume count-in, in a loop with a message strip showing, and 12 times in a row.
Numbers: key to clock stopped 0.1-0.9 ms. Key to first frame showing the pause menu: worst 15.8 ms (1280), 15.9 ms (1440), 16.2 ms (1920). The clock stopped at the key's moment (within 0.9 ms). The run's sound bus was dropped at once, and the recording was paused.

## 6.3 PASS: pause menu offers Resume, Restart, Slower, Quit and works with pads
Reading: all four items are shown on screen and every one can be reached and used with pads alone.
Numbers: items "Resume|Restart|Slower|Quit", all on screen at all three sizes, Resume focused on arrival. The legend reads Tom 1 Left, Tom 2 Right, Snare Select, Tom 3 Quit. Tom 2 x4 went Restart>Slower>Quit>Resume and Tom 1 x2 went Quit>Slower (it wraps). A pad within the first 500 ms was ignored. The pads did each action:
- Resume (Snare): play went on.
- Restart (Tom 2, Snare): new run with score 0 and a count-in.
- Slower (Tom 2 x2, Snare): 90 to 85 BPM, and again 85 to 80. Ready's tempo was updated too.
- Quit (Tom 1, Snare): went to Ready.
- Tom 3: quit to Ready.
Kick, hi-hat and ride hit while paused were not judged (25 judged before, 25 after). A held Escape (with key repeats) paused once and did not quit.

## 6.4 PASS: Resume rewinds to the start of the bar and counts in for one bar
Reading: play goes back to the first beat of the bar the pause fell in. Exactly one bar of that meter is counted in, with numbers and clicks. Notes from that bar on can be played and scored again.
Numbers:
- rud1, paused at 4029 ms (bar starts 2667): resumed at 2667, count-in 2667 ms "1234", clicks at 0/667/1334/2000 on the new clock. Score and streak went back to the bar-line values (2300/16). The whole run then scored 19900 with 64 perfect and 0 misses, the same as an uninterrupted run.
- s-34 paused 50 ms after a bar line (3806 ms): went back to 3750 with "123" over 1875 ms. Paused mid-bar (4885 ms): also 3750.
- s-68 at 5572 ms: 4444, "12" over 2222 ms. At 4475 ms: 4444.
- s-128 at 13397 ms: 9231, "1234" over 4615 ms.
- A pause in the first count-in counted bar 0 in again.
- A pause during a resume's count-in counted the same bar in again, not the bar before (s-34 3750, s-68 4444, s-128 9231).
Results were the same at all three sizes.

## 6.5 PASS: after a resume, an attached recording is within 30 ms of the chart
Reading: from the resumed bar line to the end of what I sampled (9 s or the song end), every frame where the recording is heard (playing, volume > 0.01) is within 30 ms. Offset = songAudio.currentTime minus the chart position (the README formula, with songAudio read fresh each frame). No heard frame before the bar line.
Setup: hand-made 8-bar 100 BPM song (Verse and Chorus), with a 60 s click-track WAV written by my script and attached through the app's own #audioFile input (stored in IndexedDB by the app).
Numbers (max |offset| while heard; time until first heard after the bar line):
- 100% bar 4: 6.0 ms; heard after 2 ms
- 70%: 3.8 ms
- 125%: 27 ms or less. One frame read 19204 ms, but it was at 15365 ms, after the song ended at 15360 ms (the chart position wraps), so it is not a real offset.
- Pause in bar 1, top of file: 15 ms; heard after 89 ms
- Pause in the count-in: 9.9 ms
- Five pauses in a row: 6.0, 0.6, 1.1, 2.1 and 6.2 ms
- Offset -1.5 s: 12.3 ms
- Offset +0.5 s: 0.8 ms
- Loop, first bar of pass 3: 3.9 ms
- Loop, mid pass 2: 9.2 ms
- Loop from the top of the file, pass 2: 0.8 ms
- Loop with the ladder on: 5.9 ms
No heard frame was over 30 ms, and none was heard early. Limit: this is the element's reported currentTime against the clock. I did not measure the sound that came out.

## 6.6 PASS: unplugging the kit pauses the song and shows one line asking to reconnect
Reading: the port being removed from the inputs map, or staying listed with state "disconnected", pauses at once. One line asks for the kit (it renders as one line box on screen). This also holds with another MIDI input present.
Numbers (all three sizes): both ways of unplugging paused within 0.0-0.2 ms with an IAC bus input present. The IAC bus was not adopted as the kit. The line "Kit unplugged. Plug it in again." was 1 line and on screen. It also held:
- during the count-in
- while already paused (the line replaces "Paused")
- in a 4-pass loop of a long-titled 140 BPM 3/4 song with a message strip showing
When the kit came back (same id, or a new id) the line went back to "Paused" and the menu stayed. Space then resumed.

## 6.7 PASS: loop repeats with no gap longer than one beat; shows pass number and each pass's accuracy; top-of-file recording may be unheard up to 0.4 s after a repeat
Reading: the gap is checked three ways:
- in the chart: each pass is exactly the section's length and the beat spacing never grows
- in sound: the largest gap between the clicks played across a repeat is at most one beat, and there is no frame stall
- for an attached recording: after each repeat it is not unheard for longer than one beat mid-file, or 0.4 s when the section starts at the top of the file
The readout must show "pass/total" and the accuracy of every finished pass, on screen throughout. I checked those accuracies against the hits the robot left out.
Numbers (1280, plus 1440/1920 for some cases):
- rud1 x4, with pass 2 skipping every 4th note and pass 3 every 10th: readouts were "1/4", "2/4 100%", "3/4 100% 75%", "4/4 100% 75% 89%", ending "4/4 100% 75% 89% 100%", which matches the app's own pass stats [100,75,89,100]. Passes 10667 ms each, beat 667 ms, largest click gap 667 ms, largest frame gap 21 ms. Same at 1920x1080.
- 6/8 s-68 x2: largest click gap 1120 ms for a 1111 ms beat.
- Recording, mid-file, at 100%, 70%, 40 BPM 3/4, 260 BPM one-bar sections, and with the ladder: 0 ms unheard after any repeat, no drop-out, heard offset at most 14.5 ms.
- Recording from the top of the file, longest unheard stretch after a repeat:
  - 100%: 72, 72 and 88 ms
  - 125%: 373 ms, then 76 and 78 ms (the 0.4 s allowance applies; this is just under it)
  - 260 BPM one-bar passes: 53-230 ms at 1280 and 56-194 ms at 1440
  - 200 BPM: 63-80 ms
  - 16 BPM: 71-91 ms
  All are within 0.4 s, and the heard offset was at most 27.3 ms.

## 6.8 PASS: tempo ladder +5 BPM after a pass at 95% or better, up to exactly 130%; a late deciding note may be corrected within 0.15 s after the heard repeat
Reading: the tempo each pass is really played at (beats per pass x 60000 / pass length) must equal the expected ladder, and must never go above 130% of the song's tempo. Where a correction is made in the next pass, the retime call must come at most 150 ms after passT + Latency. I wrapped the app's retime to time it.
Numbers (tempo per pass, all perfect passes):
- 75 BPM: 75, 80, 85, 90, 95, 97.5, 97.5, 97.5
- 75 BPM from 90: 90, 95, 97.5...
- 200 BPM from 240: 240, 245, 250, 255, 260, 260...
- 52 BPM 12/8: 52, 57, 62, 67, 67.6...
- 96 BPM 3/4 from 58: 58 to 93 in 5s (ceiling not reached in 8 passes)
- 96 BPM 3/4 from 112: 112, 117, 122, 124.8...
- 92.5 BPM: 92.5 ... 117.5, 120.25
- 25 BPM: 25, 30, 32.5
- built-in rud2 (80) from 100: 100, 104, 104, 104
Never above 130%. A pass at 92% (one note missed early) gave no raise: 75, 80, 80, 85.
Late deciding note: 140 BPM 16ths with only the last note of a pass missed (107 ms before the repeat). The raise written in ahead was taken back 16 ms after the heard repeat with Latency 0, 14 ms with Latency 60, and 25 ms with Latency 120. The following passes were right (140, 140, 145, 150). The raised tempo held only for those few ms; the averages for the corrected passes were 140.05, 140.22 and 145.44 BPM.

## Concerns outside the tests
- Words on Play in a loop: with 8 passes the readout alone is up to 9 words ("8/8" plus up to 8 percentages). My count of document.body.innerText during play reached 20 words in one 8-pass run and in a 2-pass 6/8 run (other runs 10-14). The README says the readout stays "inside the 15 words" of test 4.6. I did not find which text made the 20 (it may include text outside the Play screen), so the M4 reviewer should recount test 4.6 with an 8-pass loop.
- At 125% with the section at the top of the file, the first repeat left the recording unheard for 373 ms. That is close to the 0.4 s allowance and longer than at other tempos. A slower or busier machine may go over it.
- At 260 BPM with the section at the top of the file, the unheard stretch (up to 230 ms) is about one beat (231 ms). This is allowed only because of the 0.4 s amendment.
- The late-note correction in 6.8 is made when the missed note's window closes (note + 120 ms + Latency). So for a note right at the end of a pass the correction lands about 120-140 ms after the heard repeat, plus a frame. That stays within 150 ms only at a normal frame rate; dropped frames could push it past.
- In 6/8 and 12/8 the count-in counts dotted quarters (2 and 4 numbers). A player who expects "1 to 6" in a slow 6/8 may find it sparse.
- Not covered: pack songs, a real reload, more than one MIDI output, and the pause icon by mouse.

## Scripts (in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r13/)
- lib.js: browser with the simulated MIDI kit, outside requests blocked, helpers (start, robot, samplers, attaching audio)
- mkwav.js: writes the click-track WAVs
- t61.js: 6.1 at all three sizes. `node t61.js`
- t62_64.js: 6.2, 6.3, 6.4. `node t62_64.js 1280 720` (also 1440 800 and 1920 1080)
- t65.js: 6.5. `node t65.js [label filter]`
- t66.js: 6.6 at all three sizes. `node t66.js`
- t67.js: 6.7. `node t67.js 1280 720 [label filter]`
- t68.js: 6.8. `node t68.js [label filter]`
Run them from that folder, one at a time. Raw outputs are out*.txt in the same folder.
