VERDICT: FAIL

# M6 (Count-in, pause and loop), review round 1

- App tested: `/home/claude/drumhero/dist/index.html`, sha256 `46fe83016824955cb6d69c5587376830845263982e683eaa942da13b7add6463` (not rebuilt, not changed).
- Window sizes: 1280 by 720 (every check), 1440 by 800 and 1920 by 1080 (a shorter set of 6.1 to 6.7; 6.8, the tempo ladder, does not depend on the window and was run at 1280 by 720 only).
- Chromium through Playwright, opened from the file, offline, every non-file request refused (none was attempted). One browser at a time.
- Result: 6.1, 6.2, 6.3, 6.7 and 6.8 pass. **6.6 fails** (plainly). **6.5 fails in one state** and **6.4 fails in one state under the stricter reading**; both are narrow and are described so the owner can rule on them.

How the checks worked (all my own code):
- A stand-in for `navigator.requestMIDIAccess` is added before the page loads, and the app's own "Connect kit" button is pressed with a real mouse click (which also lets the browser make sound). I checked that the handler the app puts on the input is its own `onMidi`, that a note-on (0x99) reaches the app's MIDI log and moves the menu, and that a note-off and a note-on with velocity 0 do nothing.
- Sound is measured, not assumed: everything any AudioContext sends to the speakers is also fed to a listener of mine that timestamps each sound against reference ticks at exact quarter seconds of audio time. A count-in click is recognised by its pitch (about 1600 Hz accented, 1000 Hz plain). Audio time is tied to the page clock from the last 5 s of readings; this carries a few ms of uncertainty, and the clicks consistently read 0 to 20 ms early against the game clock (see Concerns).
- What is on screen is recorded with a MutationObserver (time of every change of `#countNum`, `#pause`, `#pauseLine`, `#passTag`).
- Songs are played by a small drummer in the page that sends each due note as a MIDI note-on on the simulated kit, and can leave notes out per pass.

## 6.1 A one-bar numbered count-in with clicks precedes the first note in 4/4, 3/4, 6/8 and 12/8: PASS

Reading used: before the first note there must be exactly one bar (as long as a bar of the song at the chosen tempo), a number on screen for each count, a click that can be heard on each count, and no ordinary note before the bar line. A count is one beat the song is clicked in, so 6/8 counts "1 2" on the dotted quarters and 12/8 counts "1 2 3 4"; I accepted that as a numbered one-bar count-in (a stricter reader who wants six numbers in 6/8 would not).

What I did: 29 starts at 1280 by 720 (each started by a Snare hit sent as MIDI on Ready), 5 at each other size. For each I compared the count-in length with the bar length worked out from the chart, the times the numbers appeared, and the clicks heard.

| Song | Meter, tempo | Counts | Count-in / bar (ms) | Numbers (ms before bar line) | Clicks heard (ms before bar line, Hz) |
|---|---|---|---|---|---|
| Rudiment 1 | 4/4, 90 | 4 | 2666.7 / 2666.7 | 2665, 1998, 1332, 665 | 2673/1600, 2009/1000, 1341/1000, 671/1000 |
| Basic 3/4 | 3/4, 96 | 3 | 1875.0 / 1875.0 | 1865, 1248, 615 | 1886/1600, 1256/1000, 637/1000 |
| Basic 6/8 | 6/8, 54 | 2 | 2222.2 / 2222.2 | 2210, 1110 | 2229/1600, 1118/1000 |
| Slow 12/8 ballad | 12/8, 52 | 4 | 4615.4 / 4615.4 | 4604, 3455, 2305, 1138 | 4618/1600, 3468/1000, 2312/1000, 1156/1000 |

Also passing, same checks: 3/4 at 40%, 6/8 at 130%, 12/8 at 40% (count-in 11.4 s), 4/4 at 130%, Perform mode in 12/8 and 3/4, a loop, a later section of a lesson, imported MIDI songs in 4/4, 3/4, 6/8 and 12/8, imported songs at 25 BPM and 250 BPM, hand-made chart files in all four meters, the slowest and fastest pack songs (the pack holds 50 charts, all 4/4), and 6/8 with the metronome and backing drums switched off (the count-in still clicks). In every case: count-in length equals the bar length to 0.1 ms, the numbers 1..N each appear within 17 ms of their beat and the number is cleared within 17 ms of the bar line, N clicks are heard with the first one higher pitched, and no ordinary note lies before the bar line. The number is 144 px tall at 1280 (162 px at 1440, 216 px at 1920), centred, fully inside the window.

Two things to know, neither counted as a failure:
- In the flam and drag rudiments (tested 20 and 31) the grace note of the first stroke is written 30 and 64 ms before the bar line, so it sounds inside the last count of the count-in. All four counts and clicks still come before it.
- The clicks need the browser's permission to make sound, which a pad hit does not give. A player who has never clicked or pressed a key gets no clicks; the app shows its "Click once to turn sound on." strip.

## 6.2 Space or Escape pauses within 100 ms: PASS

Reading used: from the moment the browser receives the real key press (the event's own time stamp), within 100 ms the song clock must be stopped, the pause menu must be in the page and painted, and no sound of the run may go on. I also checked nothing moves for the next 0.7 s (song position, score, judged notes, frame count, recording position, new sounds).

What I did: real key presses (trusted events). 44 presses at 1280 by 720: Space and Escape each in mid-song, in the count-in, just before a note, in Perform mode, in the second pass of a loop, with a message strip showing, on 16th notes at 260 BPM, in 12/8 at 40%, on a song with a recording attached, on the pack song with the most notes, 300 ms before the end of the last bar, with the key held 0.7 s, and twenty more presses at spread moments. 8 presses at each other size.

Numbers: song stopped 0.1 to 1.8 ms after the key; pause menu in the page at most 2.3 ms (2.1 at 1440, 2.8 at 1920); first painted frame with it at most 17.1 ms (17.1, 15.7); the last sound of the run always ended before the key time as measured (latest: 1.2 ms before), never after; the attached recording was paused. Everything stayed frozen after all 60 of those presses.

Not counted (two more presses): in the 1.2 s between the end of the last bar and the Results screen, Space and Escape do nothing (by design, "the song is over"); Results appears as usual.

## 6.3 The pause menu offers Resume, Restart, Slower and Quit, and works with pads: PASS

Reading used: the four actions must be on screen, and each must be reachable and carried out with pad hits sent as MIDI only (the pause itself needs a key or the pause icon, because during a song every pad is a drum).

What I saw (20 checks, all passing at all three sizes):
- Items read exactly Resume, Restart, Slower, Quit; Resume has the focus on arrival; all four and the legend ("Tom 1 Left, Tom 2 Right, Snare Select, Tom 3 Quit") are inside the window and do not overlap (28.8 px at 1280, 32.4 at 1440, 43.2 at 1920).
- Tom 2 steps on, Tom 1 steps back, the list wraps (Restart, Slower, Quit, Resume, Quit, Slower).
- Kick, hi-hat, ride, Crash 2, Crash 1, hits under velocity 20, a note-off and velocity 0 change nothing. A double trigger 30 ms apart moves one step.
- Snare on Resume: menu closes, song runs. Snare on Restart: same run from the top, score 6300 to 0, no note judged, fresh count-in, same tempo. Snare on Slower: 90 to 85 BPM (beat 705.9 ms; clicks heard 705.5, 709.0, 708.2 ms apart), three times in a row 90, 85, 80, 75; it keeps the section and the loop. Snare on Quit and Tom 3 both leave for Ready.
- With other menu pads set (Crash 2, Ride, Hi-hat, Kick) the menu follows them and the legend names them.
- Mouse: the pause icon pauses, Space after it resumes (does not quit), a click on Restart restarts.

To know: a pad hit in the first 500 ms of a pause is ignored and pushes the guard on by 0.6 s (documented). Slower at the 40% floor restarts at the same tempo (36 to 36 BPM) and says nothing. Slower in Perform mode gives a slower Practice run and leaves Ready on Practice (72 to 67 BPM).

## 6.4 Resume rewinds to the start of the bar and counts in for one bar: FAIL (one state, stricter reading; everything else passes)

Reading used: after Resume (by Space, by the Snare pad, or by a click) the song must stand at the start of the bar the player had reached, nothing from that bar on may stay judged, the score and streak must be what they were at that bar line, and one bar of numbers and clicks must run before the bar's first note. Stricter point: "the bar" is the bar the player was in or was being counted into, not the bar the stopped clock happens to lie in.

Passing (1280 by 720; 3/4, 6/8 and the three ways to resume repeated at the other sizes): middle of bar 2 by Space, pad and click; first bar; last beat of the last bar; 5 ms after and 5 ms before a bar line (bar 3 and bar 2, correctly); in the first count-in; 3/4, 6/8, 12/8; 6/8 at 130%; 4/4 at 40%; a flam rudiment; second pass of a loop; a later section; Perform mode; a crash on every beat; a 6 s pause; two pauses in one bar; latency setting 120 ms. In each: resumed bar line equals the start of the paused bar, count-in exactly one bar (for example 2667, 1875, 2222, 4615 ms), first count 301 to 346 ms after the input, numbers 1..N within 17 ms of the beat, N clicks with the first accented (0 to 21 ms early as measured), no drum or recording sound in the count-in, score back to the bar-line value (for example 4700 to 2300), and the first note judged afterwards is the first note of that bar. Runs played to the end showed every note judged once (64 of 64, 128 of 128, 16 of 16; 100%).

Failing state: **a pause during the count-in that follows a resume.** Paused in bar 3 (bar line at 5333 ms), resumed, paused again one second into the count-in for bar 3, resumed: the song went back to **bar 2** (2667 ms), not bar 3, and the score went from 7100 back to 2300 (the bar-2 value). Each further pause in a resume count-in steps back one more bar. The first count-in of a song is handled correctly (it stays on bar 1); only a count-in after a resume does this. Under the builder's own definition ("the bar the pause fell in", by clock position) this is as designed, so the owner may prefer to rule it a pass; I report it as a failure because the player lands a bar earlier than the bar being counted in.

## 6.5 After a resume, an attached recording is within 30 ms of the chart: FAIL (one state; everything else passes)

Reading used: from the bar line the resume counts into, for as long as the recording is heard, its position must be within 30 ms of where the chart is, at every moment. Measured the way the app's notes describe but with my own sampling: on every frame, `songAudio.currentTime` against the chart position worked out from the game clock, tempo and audio offset. The recording was a 60 s click track (a WAV my script wrote) attached to an imported 24-bar song through the app's own Attach audio button and file chooser.

Passing (worst difference over the 6 s after the bar line; 12 s where marked):

| Case | Worst (ms) |
|---|---|
| 100% tempo, four resumes in one song (pauses of 0.8, 3, 0.25 and 1 s) | 5.6, 6.0, 1.5, 1.1 (12 s) |
| 100%, resume into bar 1, and a pause in the first count-in | 6.0, 1.6 |
| 80% tempo, two resumes | 4.3, 4.2 |
| 130% tempo, two resumes | 7.2, 8.3 |
| 60% tempo | 3.2 |
| 97% tempo (116 BPM) | 5.8 |
| audio offset +250 ms, resume into bar 3 and into bar 1 | 12.5, 17.7 |
| audio offset -120 ms, resume into bar 4 | 10.1 |
| Perform mode | 3.4 |
| paused again in the resume count-in | 9.9 |
| 1440 by 800 (100% twice, 80%, 130%, first bar, offset -120 into bar 4) | 1.8, 1.3, 4.4, 8.5, 13.3, 8.8 |
| 1920 by 1080 (the same, and offset +250 into bar 1) | 2.9, 0.7, 4.3, 13.0, 13.8, 10.8, 14.5 |

The recording became audible 17 to 32 ms after the bar line (one frame or two). As a cross-check I also listened to the recording's real sound in a separate run: after two resumes at 100% each of its 12 clicks fell at the same place against the chart to within 6 ms (71.6 to 78.0), so the sound is as steady as the clock says. That fixed 72 ms is the listening path of this machine, which has no sound card, so the true offset at the ears cannot be measured here (see Concerns).

Failing state: **a song whose recording starts after bar 1 (negative audio offset), resumed into bar 1.** With offset -120 ms the recording should come in 120 ms after the bar line. Three runs of three: it came in 44 to 68 ms after the bar line and was 64.6, 87.4 and 58.1 ms ahead of the chart for 3 to 5 frames (about 50 to 70 ms), then settled inside 20 ms. The same happens on a plain start of such a song (offsets -120, -300, -1000 ms: 46 to 84 ms ahead at the top of the file; once it stayed over 30 ms for 0.78 s). A resume into any later bar of the same song is fine.

## 6.6 Unplugging the kit pauses the song and shows one line asking to reconnect: FAIL

Reading used: when the input the app is using as the kit goes away (taken out of the browser's list, or left in it marked disconnected), the song must stop and one line asking for the kit must show, whatever other MIDI devices are present.

Passing (all three sizes): with the kit as the only input and the port taken out of the list (what Chrome does), the song stopped 0.4 to 0.8 ms later and "Kit unplugged. Plug it in again." showed on one line (38.4 px at 1280) above Resume, Restart, Slower, Quit. Same in the count-in, in Perform mode, in a loop, with a MIDI output also present, and when already paused by Space (the line changes to the unplug line). Plugging in again clears the line, keeps the menu and the pause; the pads then drive the menu; a second unplug pauses again; a kit that comes back under a new port id works.

Failing:
1. **A second MIDI input is present** (I used "IAC Driver Bus 1" beside "TD-17"; an IAC bus is what the EZdrummer backing needs on a Mac, and it shows up as an input as well as an output). Kit removed in mid-song: no pause, no line, the song runs on, the connection dot stays lit, and the app quietly starts listening to the other input. Three seconds later the streak was 0 with 17 notes missed, and the song ran to Results (20% accuracy, 51 notes missed) with no kit. It fails the same way when the kit had been chosen by hand in Settings. Seen at all three sizes. (Control: removing the other input while the kit stays does not pause, which is right, and removing the kit after that does pause.)
2. **The port stays in the list marked disconnected** (state "disconnected", a statechange delivered): no pause, no line, dot stays lit. Chrome removes a disconnected port from the list, so this second form matters less in practice, but the brief counts it as an unplug.

## 6.7 In loop mode the section repeats with no gap longer than one beat, and shows the pass number and each pass's accuracy: PASS

Reading used: across every pass boundary the time from the last click of one pass to the first click of the next, as heard, may not exceed one beat, no rest or second count-in may be added, and during play the screen must show which pass is being played and the accuracy of every finished pass, each matching what was actually played.

What I did: loops of 4 and 8 of a hand-made two-bar song (leaving out a different number of notes each pass), a 3/4 lesson twice, a 6/8 lesson at 130% twice, the second section of a lesson twice; loop of 8 again at the other two sizes.

Numbers: every pass the same length to 0.1 ms (4000 ms; 15000; 13714.3; 6315.8) with its first note at the same place. Clicks heard across the boundaries: 499.2, 496.4, 499.2 ms (beat 500); 621.5 (625); 857.6 (857.1); 781.5 (789.5); seven boundaries of the loop of 8 between 490.5 and 502.3. Longest gap between any two clicks in a run 508.0 ms against a 500 ms beat, which is the click jitter, not a rest. One count-in only. (One run reported a 1583 ms gap; that was my own pitch filter dropping a click read as 1650 Hz. I re-ran the song twice listing every beat and every click was there.)

Readout (`#passTag`, top right): "1/4", "2/4 100%", "3/4 100% 75%", "4/4 100% 75% 95%", then "4/4 100% 75% 95% 50%" for the last second; I had played 20, 15, 19 and 10 of 20. Loop of 8: "8/8 100% 95% 90% 85% 80% 75% 70% 0%", matching 20, 19, 18, 17, 16, 15, 14, 0 of 20. A pass's figure appears about 135 ms after the pass ends. The readout is inside the window at all three sizes (right edge 1256 of 1280, 1413 of 1440, 1884 of 1920) and Play showed at most 14 words once the count-in was over.

## 6.8 With the tempo ladder on, a pass at 95% or better raises the next pass by 5 BPM: PASS

Reading used: with the ladder switched on in Settings, after a pass of 95% or more the beats of the next pass, and the clicks heard, must be 5 BPM faster; after a lower pass they must not change; with the ladder off nothing changes.

What I did: switched "Tempo ladder" on in Settings, Play with the mouse (stored: `prefs.ladder` true in storage). Loop of 4 at 120 BPM playing 20, 19, 18 and 20 of 20 notes.

Numbers (tempo of the chart's beats / tempo of the clicks heard): pass 1 120 / 120.06; pass 2 (after 100%) 125 / 125.33; pass 3 (after exactly 95%, 19 of 20) 130 / 129.88; pass 4 (after 90%) 130 / 129.88. The drummer's hits still landed after each change (20, 19, 18, 20 of 20). After 85% no change (120, 120). In 6/8: 54 to 59. Ladder off with perfect passes: 120, 120.

To know, not counted as failures:
- The pass figure is rounded before the comparison, so a pass of 18 of 19 notes (94.74%) and one of 189 of 200 (94.50%) also raised the tempo; the readout showed them as 95%.
- The new tempo starts about 146 ms into the next pass (when the last note of the old pass can no longer be hit), so the first beat of a raised pass is 485.9 ms rather than 480.
- At the 130% ceiling a perfect pass changes nothing (156, 156); 3 BPM under it the rise is 3 BPM (153 to 156).
- Results and the practice log give the starting tempo (120) for a run that ended at 130.

## Concerns outside the tests

1. **Escape held down quits the song.** The first key-down pauses; the keyboard's own repeat of Escape (about half a second later) counts as Back on the pause menu and leaves for Ready, losing the run. Space ignores repeats; Escape does not. Seen with a repeated key-down.
2. **Unplug with a second input, continued.** Besides not pausing (6.6), the app adopts the other input as the kit without saying so and the dot stays lit, so a player sees a running song that no longer hears the kit.
3. **Clicks run slightly early and jitter.** Count-in and metronome clicks read 0 to 21 ms early against the game clock, with spacing that wanders by about 8 ms (for example 661.8, 667.6, 670.4 ms for a 666.7 ms beat). This is within the Perfect window (35 ms) but is not sample-steady.
4. **Sound could not be judged at the ears.** This machine has no sound card. Recording against chart (6.5) is judged on the media element's clock, and the app's clicks on audio-context time. Whether recording, clicks and highway line up through real headphones on the Mac needs a check at the kit.
5. **Recording during the count-in.** While counting in, the recording plays at volume 0.001 (60 dB down, not silent) and is steered at speeds from 0.77 to 1.24, up to 61 ms off. I heard nothing above my listener's floor, but in a quiet count-in on loud headphones a faint warble is possible.
6. **Slower at the tempo floor** restarts at the same tempo with no message.
7. **Pass accuracy is not on Results.** The rig notes say finished passes are kept "on Results"; neither the Results screen nor its Details showed the per-pass figures. The pass readout itself is small (17.6 px at 1280) and grey.
8. **No pause from the kit.** A song can only be paused with a key or the mouse; from the stool, mid-song, there is no way. This matches the plan as written.
9. Storage reloads were not part of this review (no test here depends on one). Loop wrap with a recording attached, and the ladder with a recording attached, were not measured.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M6-r1/`. Each takes a window size, for example `node t61.js 1440 800`; `QUICK=1` runs the shorter set used at the two larger sizes. Run one at a time.

- `lib.js`: simulated MIDI, the sound listener, the screen recorder, the in-page drummer. `mk.js`: writes my test MIDI files, chart files and the WAV click track into `files/`.
- `smoke.js`: checks that hits arrive as MIDI note-ons and that the listener hears clicks.
- `t61.js` (6.1; `PACK="<pack folder>"` adds two pack songs, read in place), `t62.js` (6.2), `t63.js` (6.3), `t64.js` (6.4), `t65.js` (6.5; `TAP=1` also listens to the recording's sound), `t65b.js` (the negative-offset state), `t66.js` (6.6), `t67.js` (6.7 and 6.8; `ONLY=7` or `ONLY=8`), `t6x.js` (held keys, two inputs), `miss.js` (every click against every beat of a looped section).
- Outputs kept beside them as `out6N-<width>.txt`, `out65-tap.txt`, `out65b.txt`, `out6x.txt`, `outmiss.txt`. In those files some lines read BAD where my own check was too tight (the pause in the 1.2 s tail in `out62`, grace notes and click tolerance in `out61` and `out64`, "heard from" in `out65-1280.txt`, the pitch filter and count-in words in `out67-1280.txt`); the verdicts above are from the numbers, as explained in each entry.
