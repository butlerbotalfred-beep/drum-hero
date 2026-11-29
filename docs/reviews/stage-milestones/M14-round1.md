VERDICT: FAIL

M14 "Nothing lost", round 1. Six of the seven tests pass. 14.2 fails on the stricter reading: performances played well away from the written volume, with volume scoring on, do not get the same stars as in version 2. That comes from the volume rule the README records as Michael's decision of 14 November, so the remedy is a decision on the test's wording, not necessarily a code change (see 14.2).

- App tested: /home/claude/drumhero/dist/index.html, sha256 `7cbc4e6a80f30efb86a507bce4b7fba3a7856db575e45e678e36319c8edb7184`, 254,388 bytes, opened from the file, not rebuilt.
- Compared with: /home/claude/drumhero/baseline/v2/index.html, sha256 `a29ad22f…e25942`.
- Window sizes: 1280 by 720 for every test; 1440 by 800 and 1920 by 1080 as well for the screen walk in 14.7. Scoring, the recording and the tools were not repeated at the two larger sizes.
- Every browser I started refused requests that were not file, data or blob addresses. None was ever attempted.
- Hits were MIDI note-on messages (status 0x99) handed to the handler the app itself put on a simulated input after its own Connect button was pressed. My stand-in logged each delivery: for example 1,229 of 1,229 delivered with the app's handler present in the main scoring session, and the app's MIDI monitor listed them.
- The worship pack was not loaded or read: no M14 test needed it.

## 14.1 The v2 data snapshot loads with pad mapping, every logged run, user charts, setlist and attached audio intact: PASS

Reading used: the data must be unchanged in storage, held unchanged by the app, and visible on its screens, after the real upgrade path (version 2 has the data in a browser profile, the browser is closed, the arcade app is opened in that profile), and still there after a reload.

What I did (t141.js): wrote rig/fixtures/v2-snapshot.json into a fresh persistent profile on the v2 page, read what v2 held, closed the browser, opened dist/index.html in the same profile, read storage directly, then drove the screens with pad hits.

Observed:
- Storage after the arcade app loaded: mapping, log (6 runs), charts and setlist keys equal to the snapshot; the recording in IndexedDB (`audio:umwbj3oyn1jn`, click-74bpm.wav, 882,044 bytes) has the snapshot's sha256 (`fcb0f9ea…f843a`). The settings key is rewritten with new settings added, and every value v2 stored is kept (latency 12, note speed 1.3, click off, five remembered tempos).
- The app's own copies (mapping, runLog, userCharts, setData) equal v2's and the snapshot's `expected` block.
- Screens: Home "SETLIST 3 songs". Library, My songs: "Sunday opener 74 BPM", "Six eight hymn ★★★★★ 52 BPM". Settings, Setlist: "Sunday 15 November" with the three songs in order. Settings, Kit: "Tom 1 48, 50, 60", "Cross-stick 37, 39", all 13 rows as in the snapshot. Settings, History: "6 runs", and "Last 20 runs" lists all six with the logged tempo, hit and volume figures (including the part run "Verse into chorus, Build, 74, 100%, 50%" and "dragging 60 ms").
- The mapping is in force: note 60 moved the focus as Tom 1 (Up); note 39 resolves to cross-stick.
- The recording: opening "Sunday opener" loaded it (20 s long), and in play it ran in step with the chart (within 2 ms at eleven samples over the first 4.7 s; the full measurement is under 14.5).
- After a reload all four keys and the recording's hash were unchanged. In a separate session (t145.js snap) two new runs were added and the six old runs were still the first six of the log.

## 14.2 20 scripted performances score the same percentage and stars as in v2: FAIL

Reading used (the stricter one): a scripted performance is timing offsets, jitter, skipped notes and velocities, played with the app's default volume scoring; any such performance must get the same percentage and stars in both apps. The narrower reading, which the builder's README uses ("give both apps hits at the written velocity, or turn Dynamics off"), would pass: see below.

What I did (perf.js): my own in-page scheduler, the same code in both apps, sends one note-on per chart note stamped with its due time plus the error asked for, from one seeded random stream. For each run I compared Perfect, Good, OK and Miss counts, hit percentage, volume percentage, the combined figure (`eff`), stars logged and stars shown, the results notes, per-drum counts, and a hash of the run's note list (identical in both apps every time). All 83 built-in charts are note-for-note identical in the two apps (inv.js). Hits were delivered at most 17 ms after their stamped time.

The 20 I fixed before running anything (main group), not all perfect: 20 of 20 the same.

| # | chart, tempo | performance | v2 P/G/O/M, %, stars | arcade |
|---|---|---|---|---|
| P01 | rud1, 60 | exact | 64/0/0/0, 100, 5 | same |
| P02 | rud1, 60 | 55 ms late | 0/64/0/0, 100, 5 | same |
| P03 | rud2, 80 | 95 ms early | 0/0/32/0, 100, 5 | same |
| P04 | rud5, 80 | +20 ms, jitter 30, every 5th skipped, volume x0.85 | 28/11/0/9, 81, 3 | same |
| P05 | s-34 (3/4), 96 | every 3rd skipped | 28/0/0/14, 67, 2 | same |
| P06 | s-34, 96 | +40 ms, jitter 60 | 17/19/6/0, 100, 5 | same |
| P07 | s-68 (6/8), 54 | -30 ms, jitter 20, every 9th skipped, volume jitter 15 | 42/15/0/7, 89, 3 | same |
| P08 | s-68, 65 | 100 ms late, a quarter skipped at random | 0/0/46/18, 72, 2 | same |
| P09 | s-128 (12/8), 65 | +10 ms, jitter 25, every 12th skipped | 125/0/0/11, 92, 4 | same |
| P10 | g-floor4, 118 | +30 ms, jitter 40, every 7th skipped | 57/27/0/13, 87, 3 | same |
| P11 | g-verse, 90 | every 4th skipped | 78/0/0/26, 75, 2 | same |
| P12 | g-floor4, 118 | open hi-hat played closed, -20 ms, 5% skipped | 92/0/0/5, 95, 4 | same |
| P13 | rud20 (flams), 80 | exact, plus 5 extra hits | 16/0/0/0, 100, 5 | same |
| P14 | rud21, 70 | jitter 25, every 6th skipped, volume x1.15 | 40/0/0/8, 83 (combined 81, volume 90), 3 | same |
| P15 | own song with bell, cross-stick, open hi-hat, flams, 100 | +15 ms, jitter 20 | 48/0/0/0, 100, 5 | same |
| P16 | own 12/8 song, 60 | 60 ms late, every 5th skipped | 0/40/0/9, 82, 3 | same |
| P17 | g-form, section "Build", 74 | jitter 50 | 33/19/0/0, 100, 5 | same |
| P18 | rud9, 70 | 110 ms late | 96/0/15/1, 99 (combined 92, volume 72), 4 | same |
| P19 | rud3, 60 | 40% skipped, volume scoring off, every hit at 127 | 39/0/0/17, 70, 2 | same |
| P20 | s-34ch, 110 | -60 ms, jitter 30, volume scoring off, every hit at 100 | 4/48/20/0, 100, 5 | same |

The only difference in those 20 is the order of the per-drum rows.

Six more that I set aside before running because I expected the volume rule to matter (vel group, volume scoring on, run one after another in one session as a player would): 2 of 6 the same.

| # | performance | v2 | arcade |
|---|---|---|---|
| V1 | rud1 at 60, every hit at 127 | 100% hit, volume 0%, combined 75, 2 stars | volume 100%, combined 100, 5 stars |
| V2 | g-floor4, every hit at 62 | volume 91%, combined 98, 5 stars | volume 84%, combined 96, 4 stars |
| V3 | rud2, every hit exactly as written (straight after V1 and V2) | volume 100%, 5 stars | "24 too soft", volume 25%, combined 81, 3 stars |
| V4 | s-34, every hit at half the written volume | volume 0%, combined 75, 2 stars | volume 24%, combined 81, 3 stars |
| V5 | rud5, every 4th hit at 127, Strict | combined 94, 4 stars | same |
| V6 | rud1 at 60, as written | 100, 5 stars | same |

The hit percentage and the Perfect/Good/OK/Miss counts are the same in all 26 runs. What differs is the volume figure and so the stars. The cause is the rule in the README section "Volume is judged against the player's own level (14 November 2026)", which it says Michael chose on a decision card (I could not check that card). Two things follow from it that a user would see as "not as in v2":
- a steadily loud or soft player is no longer marked down (V1, V4), which is the intent;
- a run played exactly as written can lose stars when the earlier runs were at another level (V3: 3 stars against 5), so even the builder's own definition ("hits at the written velocity") only holds from an empty or matching learnt level.

My view of the test: as written it cannot be met for volume-dependent performances while that decision stands. Tests 8.3 and 8.6 were amended when a decision changed them; 14.2 was not. If the owner amends 14.2 to something like "with hits at the written volume from a fresh level, or with volume scoring off", what I observed passes it (the 20 above, and the 14 in 14.4). Until then the wording requires FAIL.

## 14.3 Charts in 4/4, 3/4, 6/8 and 12/8 all play and score: PASS

Reading used: for each meter a built-in chart, and also a hand-made or imported one, must count in, run its full length at the right bar length, judge hits and log a result.

Observed:
- Built-in, scored the same as v2 (table above): 4/4 (ten charts), 3/4 s-34 and s-34ch, 6/8 s-68, 12/8 s-128. Run lengths match bars x beats x tempo exactly: s-34 15,000 ms (8 bars of 3 at 96), s-68 17,778 ms (8 bars of 2 dotted quarters at 54), s-128 29,538 ms at 65 BPM, rud1 16,000 ms at 60.
- Count-in (t147.js): the numbers shown were 1 2 3 4 in 4/4, 1 2 3 in 3/4, 1 2 in 6/8 and 1 2 3 4 in 12/8, each over one bar of the song, with sound starts on the audio context during it.
- Hand-made: my own 12/8 song (P16) and my own 3/4 song (A10 under 14.4: 0/31/0/5, 86%, 3 stars) scored the same in both apps. The snapshot's hand-made 6/8 song is listed with its 5 stars.
- Imported (t143.js): MIDI files of s-34, s-68 and s-128, exported by the app and brought back through Settings, My songs, Import MIDI, kept 3/4, 6/8 and 12/8, the bar count, tempo and note count (42, 64, 136). Played in Perform mode with every 10th note left out they scored 90%, 91% and 90%, 3 stars each, with exactly the expected 4, 6 and 13 misses.

## 14.4 Cross-stick, open hi-hat, ride bell and grace notes are detected and scored as in v2: PASS

Reading used: the same performance given to both apps, with hits at the written volume from a fresh session, must give the same grades, percentage, stars and the same counts of wrong-sound and grace notes. No built-in chart has a ride bell, so I used the same hand-made songs in both apps (rv-bell: bell, cross-stick, open hi-hat and flams; rv-34: bell and cross-stick in 3/4).

Observed (perf.js art): 14 of 14 the same in every compared field.
- Cross-stick, g-verse at 93: played on note 37, 104/0/0/0, 100%, 5 stars, no wrong-sound note; played on the plain snare, same score and "16 with the wrong sound" in both.
- Open hi-hat, c-open at 100: note 46, no wrong sound; plain note 42, "8 with the wrong sound"; note 42 with the pedal controller (CC4) open before each open note, no wrong sound, so the pedal position is detected as in v2; every hit on the last note mapped to its pad (rim and edge notes) and 50 ms late, 0/104/0/0 and "56 with the wrong sound" in both.
- Ride bell, rv-bell: note 53, 48/0/0/0, 5 stars, "4 of 4 grace notes caught"; bell, cross-stick and open notes played plain, "20 with the wrong sound"; plain notes played as bell, cross-stick and open, "36 with the wrong sound"; all the same in both. rv-34 with every 7th note skipped and 45 ms early: 0/31/0/5, 86%, 3 stars in both.
- Grace notes: rud20 with no grace note played, 16/0/0/0, 100%, 5 stars, "0 of 16 grace notes caught"; rud33 with jitter, "64 of 64"; rud22 with only the grace notes played, 0/0/0/64, 0%, 1 star, "32 of 32"; rud31 with every 4th note skipped, 100% hit, combined 81, 3 stars, "20 of 32", "12 too soft"; all the same in both.

## 14.5 An attached recording stays within 30 ms of the chart at 100% and 75% tempo: PASS

Reading used: every sample taken while the recording can be heard (playing, not ended, volume above 0.01), over a whole song, must be within 30 ms; at exactly 100% and exactly 75%; and also from a mid-song start, across a loop repeat, after a pause, in Perform mode and with an audio offset.

What I did (t145.js): `songAudio.currentTime` read afresh on every animation frame, compared with my own chart position (clock time since the run's start x tempo ratio, wrapped to the played range, plus the offset). The app's own `chartPos` gave the same figures. Song: my own 24-bar song at 80 BPM (so 75% is exactly 60 BPM) with a 75 s click recording I generated and attached through Settings, My songs, Attach audio with the mouse. Also the snapshot's song with its 20 s recording.

| Run | Samples heard | Largest error | 99th percentile | Over 30 ms |
|---|---|---|---|---|
| Whole song, 100% (72 s) | 4,315 | 28.7 ms | 6.7 | 0 |
| Whole song, 75% (96 s) | 5,755 | 11.5 ms | 3.8 | 0 |
| Section B looped twice, 75% | 1,917 | 22.4 ms | 14.2 | 0 |
| Section C looped twice, 100% | 2,879 | 8.3 ms | 6.1 | 0 |
| 100%, paused at 6 s and resumed | 794 | 7.2 ms | 6.8 | 0 |
| Perform mode, first 15 s | 895 | 16.0 ms | 14.3 | 0 |
| Audio offset +350 ms, 75% | 896 | 11.7 ms | 4.6 | 0 |
| Audio offset -500 ms, 100% | 867 | 5.7 ms | 0.8 | 0 |
| Section D once, 100% | 1,439 | 3.4 ms | 3.3 | 0 |
| Snapshot song, 100%, 20 s | 1,179 | 18.2 ms | 16.1 | 0 |
| Snapshot song, 56 of 74 BPM (75.7%, the nearest whole BPM) | 1,560 | 8.8 ms | 6.4 | 0 |
| 7 more starts at 100%, 7 s each | about 416 each | 7.6 to 18.5 ms | | 0 |
| 7 more starts at 75%, 7 s each | about 416 each | 3.9 to 14.1 ms | | 0 |

The recording was heard for 99.4% to 100% of each run. From the very top of the file it is not heard for the first 65 to 110 ms, as the README says.

## 14.6 Latency calibration, EZdrummer MIDI output, pad sounds, pad forwarding, kit learn, the MIDI monitor, and backup and restore all work: PASS

Reading used: each tool must be reachable, do its job as observed from outside the app (MIDI arriving at a simulated output, Web Audio starts seen by my own wrapper around the audio nodes, storage, downloaded files), and its result must hold after a reload where it is a setting.

Observed (t146.js):
- **Latency calibration.** Reached by pads (Settings, Timing, Calibration). 16 clicks: a sound start on a running audio context within 25 ms of each of the 16 click times. 16 snare hits about 42 ms late gave "Your hits landed 43 ms after the click. Latency is now 43 ms.", stored and shown on the Timing row. 4 hits: "Only 4 of 16 hits landed near a click, so nothing was changed." and the value stayed. About 25 ms early gave -24; about 63 ms late gave 64. The value is used: with latency 64, rud1 played 63 ms after every note scored 64 Perfect, and played on the note scored 64 Good. 64 was still set after a reload.
- **EZdrummer MIDI output.** With two simulated outputs, Backing drums was set to EZdrummer and the output to the second one, by pads. For a 16-note song of mine using every pad and sound, g-floor4 (97 notes) and rud20 (32 notes): one note-on per chart note on channel 10 (0x99) and one note-off, only on the chosen output, General MIDI numbers (36 kick, 38 snare, 37 cross-stick, 42, 46 open, 44 pedal, 48, 45, 43, 49, 57, 51, 53 bell), velocity = written x 80% backing volume, time stamps on the note times to 0.00 ms. The sequences are identical to v2's for all three charts. The arcade app hands a note over 52 to 70 ms ahead (v2 103 to 120 ms). After a pause, 2 notes already handed over were still due, the last 27 ms later, and nothing after that. With the chosen output unplugged the other output stood in and the stored choice stayed.
- **Pad sounds.** Off: 0 audio starts for any hit. On (set by pads): 1 or 2 audio starts per hit for kick, hi-hat, hi-hat edge, open hi-hat, crash 2, ride and bell, on a running context; an unmapped note made none. Sounds also start for hits during a song.
- **Pad forwarding.** On: each hit arrived at the output as a note-on with the same velocity and the General MIDI note of its pad and sound (bell 53, open hi-hat 46, hi-hat edge 22 becomes 42), plus a note-off; in a song, snare and cross-stick hits arrived as 38 and 37. Off: nothing. An unmapped note is not forwarded.
- **Kit learn.** One pad started with the mouse: Crash 2 taught note 61, a second stroke within 3 s added 62, stored. One pad started by a pad hit (Snare on Tom 2's Learn): taught 63; note 63 then moved the focus down and the old note 45 did nothing; both survived a reload. Reset to Roland defaults restored the default mapping exactly. Learn all pads walked the 13 rows in order and took 13 new notes (70 to 82), one per row; cross-stick, open hi-hat and bell resolve to their sounds; the mapping was the same after a reload and the new Tom 2 note moved the focus on Home.
- **MIDI monitor.** Settings, Kit lists each note received from the kit: "note 36 vel 101 Kick", "note 53 vel 77 Ride (bell)", "note 99 vel 33 unmapped", "note 22 vel 5 Hi-hat", "note 42 vel 66 Hi-hat (open)" (after the pedal controller opened), "note 44 vel 70 Hi-hat pedal". A note from a second MIDI input that is not the chosen kit is not listed.
- **Backup and restore.** Save file (Select by pad) downloaded drumhero-backup.json with the five keys, each equal to storage, and the four data keys equal to a backup v2 made from the same data. Restore by a pad hit opens no file chooser and says "That one needs the mouse or the keyboard: click it, or press Enter on it." In a fresh browser a wrong file gave "That file is not a Drum Hero backup."; the arcade backup, and separately the v2 backup, restored with the mouse: storage equal to the file, 6 runs in History, 2 songs, "SETLIST 3 songs", Tom 1 mapped to 48, 50, 60, latency 12. Recordings are not in the backup file, as in v2 (the README says so).

## 14.7 The app is one file that opens from disk and makes no network requests: PASS

Reading used: the file alone in an empty folder must run fully, and no request other than for that file may be made in normal use, not counting a tutorial link the player chooses to open.

Observed:
- The file read as text: one script block, one style block; no script, link, image, iframe, font, `url()`, `@import`, fetch, XMLHttpRequest, WebSocket, beacon or worker. `window.open` occurs once, for a tutorial link the player selects.
- t147.js: the file copied alone into an empty folder and opened from there at all three window sizes. Home, the Library, a song's Info panel (tutorial links shown, none chosen), Ready, 5 s of play with preview and count-in sound, and all twelve Settings sections: the only request was the file itself, no resource entries, no outside request attempted, no pop-up, no page or console error, no page overflow.
- Across every other session of this review (about 100 runs, calibration, MIDI out, import, attach, backup, restore) no outside request was attempted and no page error was logged.

## Concerns outside the tests

1. **Volume scoring depends on what was played before** (detail under 14.2). After a spell at a very different level, a run played exactly as written was marked "24 too soft" and got 3 stars where v2 gives 5. The README lists this as a known limit ("after a change of pad sensitivity the first song or two read too loud or too soft"). It deserves the owner's eye because it changes stars and so tier opening.
2. **100% tempo margin on the recording.** At 100% the recording runs at plain speed with no further correction, so whatever offset it starts with stays: I saw steady offsets up to 16 to 18 ms and one sample at 28.7 ms in a 72 s run. All inside 30 ms here; a slower machine has less room.
3. **Test browser storage.** In about one script run in five, data written straight after the first load of a file page never came back in 8 to 30 reloads (it happened with v2's page too, and once with a persistent profile). I reran those scripts; no result above comes from such a run. It looks like the known quirk of this browser, but it is worse than "back on the next reload".
4. **EZdrummer after a reload.** With Backing drums stored as EZdrummer, the page did not ask for MIDI by itself after a reload in this browser (it does so only when Chrome reports MIDI as already allowed, or on Connect). Not compared with v2.
5. **Naming.** History's Charts table shows the new short title ("Verse pocket, cross-stick") while Last 20 runs shows the title stored with the run ("Verse pocket with cross-stick"). Cosmetic.
6. **Cross-stick is the Select pad in menus** (it belongs to the snare). A rim click while browsing selects. Probably intended; noted because it surprised my own script.
7. **Not covered here:** worship pack charts in the v2 comparison (v2 has no pack), scoring and tools at the two larger window sizes, MP3 or M4A recordings, songs with a tempo map, and a real kit or real EZdrummer.
8. This review took longer than the 75 minutes asked for: the paired scoring runs play in real time.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r1/ , each run with `node <script>` from any directory; results are written beside them as .json and .log. If a script stops with "marker never came back" (concern 3), run it again.

- lib.js: harness (simulated MIDI inputs and outputs, audio wrapper, request blocking, storage reads, guarded reload).
- inv.js: compares the built-in charts of both apps.
- t141.js: 14.1 (t141a.js was my first look, without the profile).
- perf.js: 14.2 and 14.4: `node perf.js main`, `node perf.js art`, `node perf.js vel` (about 15, 11 and 5 minutes).
- t143.js: 14.3 imported MIDI in 3/4, 6/8 and 12/8.
- t145.js: 14.5: `node t145.js own`, `node t145.js snap`, `node t145.js starts`.
- t146.js: 14.6: `node t146.js calib`, `ez`, `pads`, `learn`, `backup`.
- t147.js: 14.7 and the count-in check for 14.3.

The browser profile folders I made are deleted. Nothing under /home/claude/drumhero was changed except this report.
