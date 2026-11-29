VERDICT: PASS

# M10 Song builder, round 2: independent review

- App tested: /home/claude/drumhero/dist/index.html
- sha256: 0187e180967da0d53843998eb77484aee6382d1b3a71c7fd41e00487d0abb6a3 (the same before and after the review; not rebuilt, nothing under the working folder changed except this report)
- Window sizes used: 1280 by 720, 1440 by 800, 1920 by 1080 (which run used which size is stated per test)
- Every input in the builder, Library, Ready, Results and Settings was a simulated MIDI note-on (status 0x99, the Roland note numbers) delivered to the handler the app itself installed after its "Connect kit" button was clicked. The only exceptions: free-text names (keyboard Enter on the row, then the browser prompt), the file chooser for MIDI import and the pack folder, Delete and Remove worship pack (the app asks for mouse or keyboard for these), and Escape to pause a song.
- No outside request was made in any run (all http/https routes were refused and none was attempted); no page error or console error in any run.
- App insides (`sb`, `userCharts`, `game`, `runLog`, `lastResult`, `rd`) were read to know when to stop hitting a pad and to read results. They were never used to set the builder's state, except one probe that is marked below.

All six frozen tests passed. Findings that are not test failures are under "Concerns outside the tests"; four of them are real (small) defects in the app.

## 10.1 A song form of up to 12 named sections can be built from any grooves, builds and fills, each with a bar count: PASS

Reading used: with pad hits alone, a form of 12 sections can be made, a 13th cannot; every section has a name and a bar count; every groove, build and fill the app holds (built-in, and the pack's when it is loaded) can be chosen as a section's block, in each of the four time signatures; and the saved song holds exactly the bars asked for. "Named" was taken as: a name chosen by pads from the list, or free text by keyboard.

What I did and saw:
- Without the pack (1280 by 720 and again at 1440 by 800): built a 12-section 4/4 song by pads using blocks from all five built-in kinds (Core worship grooves, Tom grooves, Builds and dynamics, CCM kit exercises, Built-in fills), bar counts 1, 32, 3, 2, 2, 13, 1, 9, 5, 1, 4, 11 (84 bars), three sections with a fill, tempo set by pads to 93. At 12 sections "Add section" was gone and the note read "12 of 12 sections, 84 bars." Song name and one section name typed by keyboard (with accents and a cross sign); a pad hit on Song name gave the banner "That one needs the mouse or the keyboard..." and no prompt. Move up and Move down worked by pads. The saved chart was compared with my own construction of the song from the block charts (my code, not the app's `buildSong`): 1,149 notes, identical in pad, place, loudness, sound and sticking; 12 sections at the right bars with the names given.
- Songs in 6/8 (4 sections, 24 bars), 3/4 (2 sections, 17 bars) and 12/8 (2 sections, 10 bars) built by pads, each with a built-in fill of that time and with a fill used as a section's own block: 257, 108 and 168 notes, identical to my own build.
- Every built-in block can be reached by pads: by cycling Kind and Block in an open section I reached 35 of 35 blocks in 4/4, 8 of 8 in 6/8, 4 of 4 in 3/4 and 2 of 2 in 12/8 (49 = 43 lessons that are not rudiments + 6 built-in fills).
- With the pack loaded (1920 by 1080; "Worship pack: 50 imported, 0 failed."): 85 of 85 blocks in 4/4 reached by pads, 50 of them pack charts, each with its own row text; End with fill offered No, 3 built-in fills and 4 pack fills. A 12-section song built by pads from pack grooves, pack builds, a pack fill used as a block, and built-in blocks (28 bars) saved with exactly the form given, 454 notes identical to my own build.
- Every block against my own build, calling the app's `buildSong` directly: 672 cases without the pack (49 blocks, bar counts 1, the block's length, one more than its length, and 32, with and without each fill of its time) and 1,600 cases for the 50 pack blocks (same bar counts, no fill and each of the 7 fills). No difference in any case.
- My own reading of the 50 pack files, in place and in memory only: all 50 block tempos equal the files' tempos, and every note of every pack block lies within 21 ticks of a file note on the same drum (2,953 file notes, 2,945 block notes, as the README says).
- Limits by pads: bars stop at 1 and 32, tempo at 40 and 200. A soft hit (velocity 10) and a double trigger (100 ms) were ignored in the builder; kick, hi-hat, ride and Crash 2 did nothing.
- The focus mark was single and fully inside the window at every pad step of every run at all three sizes (0 exceptions), including while a message strip was showing.

## 10.2 All blocks play at the song's tempo, whatever tempo they were written at: PASS

Reading used: in one song made of blocks written at widely different tempos, every note on the highway and every sound falls on beat times of the song's tempo (place in beats times 60000 / song tempo), at a very fast and a very slow song tempo, in Practice and Perform, and in a compound time.

What I did and saw (pack loaded, 1920 by 1080):
- The 12-section song above uses blocks written at 64, 73, 74, 76, 78, 80, 81, 84, 107 and 118 BPM (the slowest and the fastest pack charts, built-in grooves and fills, pack fills). Song tempo 200, set by pads. Ready read "200 BPM · 100%".
- Whole song in Practice at 200: I computed each note's time myself as beat x 300.0 ms from the block charts, and sent every hit at my times. The app's 454 highway note times differed from mine by 0 ms at worst; all 454 hits were judged Perfect, 0 misses. Web Audio observed by wrapping `OscillatorNode.start` and `AudioBufferSourceNode.start` before the page loaded (context state "running"): 712 drum-sound starts, one or more at every one of the 277 note moments (worst 8.5 ms from my time); a click on every one of the 112 beats (worst 0.3 ms); count-in clicks 298.8, 300.0, 300.1 ms apart.
- Same song in Perform at 200: 454 of 454 Perfect, worst highway difference 0 ms, sound at all 277 moments (worst 0.3 ms).
- Edit form by pads to 40 BPM (the notes stayed the same, Ready opened at "40 BPM · 100%"). Section "Verse" (built-in groove written at 118 plus a pack fill) at 40: 32 of 32 Perfect at my times (beat x 1500 ms), sound at all 20 moments within 0.2 ms, count-in clicks 1500 ms apart. Section "Chorus" (the fastest pack groove plus a built-in fill written at 76): 52 of 52, sound at all 40 moments within 0.2 ms.
- 6/8 (no pack, 1280 by 720): a song of blocks written at 50, 56 and 54 with the song at 150 (dotted-quarter beats, 400 ms): 60 of 60 Perfect at my times, worst highway difference under 0.001 ms, sound at every moment, two count-in clicks and clicks every 400 ms.
- No block and no built song carries a tempo map (checked: 0 of 99 blocks; the saved songs have no `tempo` field), and the exported files hold a single tempo event.

## 10.3 An End with fill option replaces the last bar of a section with a chosen fill: PASS

Reading used: with a fill chosen by pads, the section keeps its bar count, its last bar holds exactly the fill's notes and nothing of the groove, the bars before it are the groove's; for built-in and pack fills; also seen on the highway.

What I did and saw:
- Starter "Verse and chorus", section Chorus (8 bars, Snare 16ths fill): bar 20 of the song holds the fill's 14 notes exactly, bar 19 is the groove's bar, and the fill differs from the groove bar it replaced.
- Played that Chorus from Ready (loop 2, 74 BPM, 1440 by 800): the eighth bar of the run on the highway held exactly the fill's 14 notes at the song's tempo; 210 of 210 hits Perfect; a drum sound at each of the 132 note moments (worst 11 ms).
- Pack song: six sections ending with a fill (4 pack fills, 2 built-in, one of the sections a single bar): each last bar equals the fill, each bar before it equals the groove.
- The 2,272 `buildSong` cases under 10.1 include every fill on every block of its time, with 1-bar sections and sections longer than the block.
- All fills in the app are one bar long (6 built-in, 4 pack), so "the fill's first bar" is the whole fill.

## 10.4 The built song is saved under My songs, behaves like any other chart, and survives MIDI export and re-import with the same notes: PASS

Reading used: after Save the song is in Settings, My songs and in the Library under My songs; it opens Ready with Section, Tempo, Loop and Mode; it plays and scores in Practice and Perform, loops, gives results and shows in Progress; it is still there after a reload and after a browser restart; and a song exported with Save MIDI, read by my own MIDI reader and imported again, has every note the same (pad, place, loudness, sound, sticking), plus the same sections, length, time signature and tempo.

What I did and saw:
- Saved: banner "Saved under My songs: 40 bars."; the song is listed in Settings, My songs with Play, Edit, Edit form, Attach audio, Add to setlist, Save MIDI, Save chart, Delete.
- Library (pads, 1440 by 800): My songs listed "My song 1 74 BPM" and "My song 2 72 BPM", chart count 85; the preview started for the built song (2 bars, 26 notes).
- Ready: "Play, Section Whole song, Tempo 74 BPM · 100%, Loop Off, Mode Practice"; Section offered Whole song and all six section names; Perform greyed Section, Tempo and Loop.
- Perform: "Slow build" whole, 534 of 534 Perfect, 5 stars, logged as a whole run at 72 BPM with its seven sections; sound at all 357 note moments.
- Practice with real misses: "Verse and chorus" whole at the tempo ceiling (96 BPM, "130%", set by pads in fine steps), every fifth note left out: 420 Perfect, 105 missed, 80%, 3 stars, coaching line "Hi-hat: 64 of 310 notes missed.", the Practice action offered for "Outro" (79%); the details listed the six sections with 79 to 81%.
- "Driving song" whole in Practice at 100% (1280 by 720): 515 of 515 Perfect, 5 stars.
- Loop: Chorus looped twice: pass readout "1/2", two passes of five stars, logged with range "Chorus".
- Listen first, pause and resume (1440 by 800): Info on Ready played the Intro itself with sound (80 drum-sound starts, readout "Listen", nothing logged), then the run started; Escape paused ("Paused, Resume, Restart, Slower, Quit"), the Snare pad resumed, the run finished 56 of 56 and was logged for "Intro".
- Progress: "3 runs", both songs listed with stars, clean tempo and runs.
- Reload (persistent profile, marker read before any app code): songs with their forms, setlist, log and the remembered section were identical after the reload (the first reload came back with empty storage, the second had everything; see concerns); the Library row and Ready (Section remembered) were right. After closing and reopening the browser the same data was back, Home, Setlist opened the song and its remembered section played 32 of 32. In a separate run of 14 reloads in a row, 2 came back empty and the song was present and identical in all 12 others.
- Edit form after the restart opened the saved form ("1. Verse Half-time feel · 2 bars · fill"); changing a bar count and the tempo and saving kept the song's id and its setlist entry, gave 39 bars at 80 BPM and forgot the remembered tempo, as the README says.
- Export and re-import, eight songs: the three starters, the 12-section built-in song, the 6/8, 3/4 and 12/8 songs (real downloads, at 1280 by 720 and again at 1440 by 800), and the 12-section pack song (bytes taken in memory from the blob the app hands to the download, nothing written to disk). For each: the file read with my own reader has the same notes as the song before export (525, 534, 515, 1,149, 257, 108, 168 and 454 notes; all on channel 10; no unknown note numbers), one tempo event with the right value (for example 810,811 microseconds for 74 BPM, 740,741 for 54 dotted quarters in 6/8, 300,000 for 200), the right time signature, a marker for every section on its bar line, and the "dh:end" marker at the song's length. The app's import of the same bytes gave a chart with the same notes, sections, bars, time signature and tempo, and no tempo map. Sticking came through in both readings (126, 42 and 40 notes with sticking in three of the songs, carried as cues).
- Grace notes and buzz strokes: no block has any (the rudiments, which hold them, are not blocks), so a built song cannot contain one and that part of the comparison had nothing to compare. This is not a failure of the test as worded.
- The imported copy behaves like a chart too: it opened from the Library, Ready offered its 12 sections, and its last section played 13 of 13.

## 10.5 Three starter forms ship using only built-in grooves, so the builder works without the pack: PASS

Reading used: in a profile that has never had the pack, each of the three starters can be chosen, saved and played, and none of its blocks or fills is a pack chart.

What I did and saw (fresh profiles, `drumhero.pack.v1` absent, 0 pack charts; 1280 by 720 and 1440 by 800):
- "Verse and chorus": 6 sections, 40 bars, 74 BPM, blocks g-verse and g-chorus with fill-snare and fill-toms; 525 notes equal to my own build.
- "Slow build": 7 sections, 44 bars, 72 BPM, blocks g-half, b-snare8, g-wash, t-floor8, b-16, g-verse with fill-toms; 534 notes equal to my own build.
- "Driving song": 6 sections, 40 bars, 112 BPM, blocks g-floor4, g-chorus, t-tribal with fill-round and fill-snare; 515 notes equal to my own build.
- All block ids are built-in lessons or built-in fills. Each starter was chosen by pads ("Start from"), saved by pads and played whole: see 10.4 (515 of 515; 534 of 534 in Perform; 420 of 525 with every fifth note left out on purpose).
- Without the pack the builder offered 49 blocks in four time signatures, and the builder opens on the first starter, so Save works at once.

## 10.6 A built song can be added to the setlist and practised by section: PASS

Reading used: by pads, a built song can be put in the setlist from the Library's Info panel and from Settings, My songs; it can be opened from Home, Setlist and from Settings, Setlist; and one named section of it can be chosen on Ready and played, looped and scored as that section.

What I did and saw (1440 by 800, pads only):
- Library, My songs, Info on the song: "Add to setlist" selected; the panel then read "Remove from setlist" and the setlist held the song.
- Settings, My songs: "Add to setlist" on the second song; both rows then read "In setlist".
- Settings, Setlist listed "1. My song 1 74 BPM ..." and "2. My song 2 72 BPM ..." with Play, Move and Remove; Play there opened Ready on the song (separate run, "Driving song").
- Home, Setlist opened Ready on the first setlist song. Section set to Chorus and Loop to 2 times by pads; the run covered bars 13 to 20 twice, the section tag on Play read "CHORUS", 210 of 210 Perfect, logged with range "Chorus" and not as a whole run, two passes of five stars.
- Results, Next opened Ready on the second setlist song.
- After a browser restart Home, Setlist opened the song on its remembered section and it played 32 of 32; after the form was edited the song was still in the setlist.
- A built song deleted while in the setlist left the setlist; Home, Setlist then opened Settings, Setlist with "Nothing in the setlist yet."

## Concerns outside the tests

Real defects, all small:
1. Back pad out of an open section puts the focus one row too high. With section 1 open, Tom 3 closed the section and the focus landed on "Time", not on "1. Intro" (the Done button lands on the right row). A player who then hits Select starts adjusting Time, and changing Time resets every section's block and fill. In `src/6-settings.js` the Back branch uses `3 + sb.open` where Done uses 4.
2. "Start from" and "Time" replace work without asking. Stepping through "Start from" by pads replaces all sections with the starter's at each step (a form of one section became the starter's six), and changing Time gives every section the first block of the new time and clears its fill. The README says this is intended; there is no undo and no warning, so a nearly finished form can be lost with one adjustment.
3. A section name with a control character does not come back the same from MIDI: a name typed as "Tab<tab>here" was exported as "Tab here" and re-imported as "Tab here". Notes, bars and all other names were the same. A name "dh:end" is stored as "dh end", a name over 30 characters is cut to 30, a name of only spaces is refused.
4. The song title is not in the MIDI file; the imported song takes the file's name. A title with characters a file name cannot hold comes back changed: 'AC/DC: "Back"? <1>|*' was saved as "AC_DC_ _Back__ _1___.mid" and imported with that title.

Things to know:
5. A fill chosen under End with fill stays when the section's Kind or Block is changed, and a one-bar section with a fill is the fill alone (the row does show "· fill"). My own driver tripped over this once; a player could too.
6. In this test browser a title with any non-ASCII character was downloaded under the name "download" with no extension. A bare page with no app does the same here, and with a UTF-8 locale (LANG=C.UTF-8) both the bare page and the app give the right name ("Twelve part song ✝ ... .mid", imported with the same title and the same 534 notes). So this is the test machine, not the app.
7. Reload: one run gave empty storage on six reloads in a row and my guard gave up before the reload checks; my own marker key was missing too, so it was the browser's storage and not the app's data. The reload and restart checks were then run separately and passed, and 14 reloads in a row showed 2 empty loads with the song intact in the other 12.
8. An imported copy of a built song is a plain chart: it has no form, so no "Edit form". Its `sub` value was 6 where the built 12/8 song had 3 (notes identical).
9. Hand-made and imported charts and the rudiments cannot be used as blocks. I read "any grooves, builds and fills" as the built-in ones and the pack's.
10. Importing a MIDI file opens the chart editor on the new chart, as for any MIDI import.
11. Mode is remembered for all songs: after a Perform run the next song opened from the Library was in Perform, where Section, Tempo and Loop are greyed, until Mode was switched back.
12. Removing the pack leaves a built song's notes intact (454 notes still there and playable); "Edit form" then said "9 of 12 sections need the worship pack and are left out." Saving that edited form would shorten the song.
13. The default name is "My song N" with N one more than the number of built songs, so after a delete two songs can share a name. A pad-only player cannot name a song, as the plan allows.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M10-r2/ . Run one at a time with `node <script>` from any directory. Logs (`*.log`) and results (`*.json`) are beside them; they hold counts and names only. No pack file or pack note was written anywhere, and the browser profiles were deleted.

- lib.js: harness (simulated MIDI input, Web Audio observation, refusal of outside requests, guarded reload, pad-only focus helpers)
- build.js: pad-only driving of the builder; ref.js: my own song construction, MIDI reader and note comparison; play.js: starts a run by pad and plays it as MIDI
- a1.js `[width height]`: no pack; starters, 12-section song, other time signatures, reach of every block, 672 build cases, export and import of seven songs. Run at 1280 720 and 1440 800 (49 of 50 checks each; the one miss is the "download" file name of concern 6). About 6 minutes.
- a2.js: no pack, 1440 by 800; Library, setlist routes, section practice, Perform, Practice with misses, results, Progress (19 checks passed, then stopped at the reload described in concern 7). About 8 minutes.
- b1.js `1920 1080`: with the pack read in place; reach of all 85 blocks, 1,600 build cases, 12-section pack song, tempo runs at 200 and 40, export and import in memory, pack removal (28 of 28). About 7 minutes.
- c1.js: probes (limits, soft hits, odd names, file names, empty form, Time and starter, 6/8 tempo run, delete); 14 of 17, the three misses are concerns 1, 3 and 6.
- d1.js: reload and browser restart with a persistent profile (8 of 9; the one miss was my own wrong expected bar count, 43 where 39 is right).
- e1.js: bare-page download name check; f1.js: 14 reloads in a row; g1.js: Settings, Setlist, Play, Listen, pause and resume (6 of 6); h1.js: non-ASCII title with `LANG=C.UTF-8 LC_ALL=C.UTF-8`.
- t0.js, t1.js, t2.js: first looks (t2 is the whole-song run of "Driving song").
