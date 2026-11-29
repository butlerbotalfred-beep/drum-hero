VERDICT: FAIL

M14 "Nothing lost", round 2, reviewed from nothing on 18 November 2026. Tests 14.2 and 14.5 fail; 14.1, 14.3, 14.4, 14.6 and 14.7 pass.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `703ad8ef6dc506b806beae43818176289eff61b4ee2f1cfb3c362cf37857c859` (not rebuilt; same hash at the end).
- Compared with: /home/claude/drumhero/baseline/v2/index.html.
- Window sizes: 14.1 at 1280 by 720 and 1920 by 1080; 14.7 at all three sizes; everything else at 1280 by 720.
- Every hit was a simulated MIDI note-on (status 0x99) delivered to the app's own `onmidimessage` hook after pressing the app's Connect button. My harness recorded 1,584 (v2) and 1,606 (arcade) deliveries in the 14.2 batch, all note-ons, all received by a hooked input.
- Outside requests were refused in every browser. None was attempted, except the one tutorial link I chose on purpose in 14.7, which was blocked.
- No page errors or console errors in any run.

## 14.1 The v2 data snapshot loads with pad mapping, every logged run, user charts, setlist and attached audio intact: PASS

Reading used: after version 2's stored data is in the browser, the arcade app must hold the same mapping, runs, songs, setlist and recording, byte for byte, and show them on its screens.

What I did: wrote rig/fixtures/v2-snapshot.json into a browser profile with version 2 open (my own writer, not rig/snapshot.js), confirmed version 2 saw it, closed the browser, then opened the arcade app on the same profile. Done at 1280 and at 1920.

What I saw:

- **Storage after load and after browsing every Settings section:** `drumhero.mapping.v1`, `drumhero.log.v1`, `drumhero.charts.v1` and `drumhero.set.v1` are byte-identical to the snapshot. The in-page `mapping`, `runLog`, `userCharts` and `setData` equal the snapshot.
- **Recording:** the IndexedDB record `audio:umwbj3oyn1jn` is click-74bpm.wav, 882,044 bytes, sha256 `fcb0f9ea…f843a`, the same as the fixture. It plays with its song (the 14.5 runs used it straight from this storage).
- **Kit screen:** Tom 1 reads "48, 50, 60" and Cross-stick "37, 39". Note 60 acted as Tom 1 (Up) and note 39 as the snare.
- **History:** "6 runs"; Last 20 runs lists all six with the right tempo, hit and volume figures, including the part run "Build" and "dragging 60 ms".
- **Songs:** Settings, My songs shows "Sunday opener 4/4 · 74 BPM · 38 bars · click-74bpm.wav" and "Six eight hymn 6/8 · 52 BPM · 14 bars · no audio". Library, My songs (reached by pads) lists both, with five stars on Six eight hymn.
- **Setlist:** Home reads "SETLIST 3 songs"; Settings, Setlist shows "Sunday 15 November" with the three songs in order.
- **Settings carried over:** latency 12 ms, note speed 1.3×, click off.
- **After nine further runs** (the 14.5 session): mapping and setlist unchanged, the snapshot's song unchanged, the six old runs still the first six entries of the log.

One README statement is not true: "Nothing is converted or rewritten on load". `drumhero.play.v2` is rewritten on load with the arcade app's extra settings. Every version 2 setting in it kept its value, and settings are not in this test's list.

## 14.2 20 scripted performances score the same percentage and stars as in v2, with hits at the written volume from a fresh learnt level, or with volume scoring off (as amended): FAIL

Reading used: each performance is given to both apps with the same hits (I compared the hit lists and the note lists and they were identical every time). "Same" means the logged hit percentage, the overall percentage and the stars. "Fresh learnt level" I took the builder's way, the level emptied before every performance, which is the more lenient of the two readings. It fails on that reading too.

What I did: 22 performances of my own (p01 to p20 are the 20; p21 and p22 are extras). Nineteen at the written volume with volume scoring Normal or Strict, three with volume scoring off. They cover offsets from 50 ms early to 100 ms late, jitter up to ±110 ms, skipped notes, wrong pads, double hits, extra hits, left-out grace notes, sections, a repeat, changed tempos, 3/4, 6/8 and 12/8, and one run with nothing played.

Result with the level emptied before each performance: 21 of 22 the same, 1 different.

| Performance | v2 | Arcade |
|---|---|---|
| p08 rud33 (Double Drag Tap), offsets cycling 0, ±40, ±90, ±130 ms, written volume | 67% hit, volume 0%, overall 50%, 1 star | 67% hit, volume 100%, overall 67%, 2 stars |

The cause is general, so I ran four simple probes (rig-free script t142x.js, level emptied before each):

| Probe, every hit at the written volume | v2 | Arcade |
|---|---|---|
| rud20 (flams), every hit 30 ms late | 100% hit, volume 0%, overall 75%, 2 stars | 100%, volume 100%, overall 100%, 5 stars |
| rud20 (flams), every hit 60 ms late | overall 75%, 2 stars | overall 100%, 5 stars |
| rud31 (drags), every hit 50 ms late | overall 75%, 2 stars | overall 100%, 5 stars |
| c-ghost1 at 90 BPM, every hit 90 ms late | overall 100%, 5 stars | overall 100%, 5 stars (same) |

Why: on a flam or drag chart played a little late, the soft grace stroke lands nearest the main note and is credited to it in both apps. Version 2 then calls every main note too soft. The arcade app, starting from an empty level, takes the level from the song itself (the middle value of hit minus written), finds every credited hit about 66 below the written volume, and calls them all right. So a flam rudiment played 30 ms late scores 2 stars in version 2 and 5 in the arcade app.

A second effect, seen in my first batch where the level was emptied once at the start and then left to learn (the stricter reading): p08 left a learnt snare level of −42, and three later written-volume runs then lost stars against version 2. In that batch 5 of 22 differed:

- p10 g-floor4 chorus: v2 5 stars, arcade 4 (volume 100% against 80%).
- p11 s-34: v2 2 stars, arcade 1.
- p12 s-68: v2 5 stars, arcade 4.
- p16 rud9: same stars, overall 93% against 94%.
- p08 as above.

The three runs with volume scoring off, and all 18 other written-volume runs, matched exactly, including the Perfect, Good, OK and Miss counts. Full table: out/142-summary-freshEach.txt and out/142-summary-freshOnce.txt.

The wording requires a FAIL: one of my 20 does not score the same, on either reading. I think the test can only be met as written if grace-note charts are excluded or the level is not taken from the song when hits are credited to a neighbouring note; that is for the owner to decide.

## 14.3 Charts in 4/4, 3/4, 6/8 and 12/8 all play and score: PASS

Reading used: in each meter a built-in chart and an imported MIDI file must count in in that meter, run to Results, and score the same as version 2 for the same performance.

- **Built-in charts** (from the 14.2 batch, imperfect runs, all identical to v2):
  - 4/4: many, for example rud1, count-in 1 2 3 4.
  - 3/4: s-34 (67%, 2 stars) and s-34ch (90%, 3 stars), count-in 1 2 3.
  - 6/8: s-68 (100%, 5 stars) and s-68x, count-in 1 2.
  - 12/8: s-128 (88%, 3 stars), count-in 1 2 3 4.
- **Imported MIDI**, four files I wrote, loaded through each app's own file input. Both apps made the same chart (time signature, beats per bar, tempo, bars, every note):

| File | Chart in both apps | Result in both apps | Count-in |
|---|---|---|---|
| 4/4, 110 BPM, 3 bars, 31 notes | 4/4, 4 beats | 81%, 3 stars | 1 2 3 4 |
| 3/4, 126 BPM, 4 bars, 34 notes | 3/4, 3 beats | 76%, 2 stars | 1 2 3 |
| 6/8, 4 bars, 34 notes | 6/8, 2 beats, 88 BPM | 85%, 3 stars | 1 2 |
| 12/8, 3 bars, 43 notes | 12/8, 4 beats, 84 BPM | 86%, 3 stars | 1 2 3 4 |

Not tested: a song built in the song builder in each meter, and worship pack charts (I did not load the pack).

## 14.4 Cross-stick, open hi-hat, ride bell and grace notes are detected and scored as in v2: PASS

Reading used: the four kinds must be recognised from the same MIDI as in version 2, and a run that plays them right, plays them plain, plays plain notes as them, or leaves grace notes out must score the same and report the same "wrong sound" and "grace notes caught" counts. Differences that come only from volume judging I counted under 14.2, not here; if the owner reads 14.4 to include them, the flam and drag probes above fail it too.

- **Detection:** the MIDI monitor in both apps gave the same lines: 37 "Snare (xstick)", 46 "Hi-hat (open)", 53 "Ride (bell)", 42 with the pedal open (CC4 at 0) "Hi-hat (open)", 42 with the pedal closed "Hi-hat".
- **Scoring:** a four-bar song of mine (51 notes: 8 ride bells, cross-sticks, open hi-hats, 4 flams), the same file imported into both apps. All ten performances were identical in hit percentage, volume percentage, overall percentage, stars, grade counts and score:

| Performance | Both apps |
|---|---|
| Everything played as written | 100%, 5 stars, 14,700, 4 of 4 grace notes |
| Special notes played plain | 100%, 5 stars, "16 with the wrong sound" |
| Plain notes played as special | 100%, 5 stars, "27 with the wrong sound" |
| Grace notes left out | 100%, 5 stars, 13,100, "0 of 4 grace notes caught" |
| Jitter ±60 ms, every sixth note skipped | 85% hit, 84% overall, 3 stars, 3 of 4 grace notes |
| Open hi-hat by pedal position (CC4) | 100%, 5 stars, "11 with the wrong sound" |
| As written, Perform mode in the arcade app | 100%, 5 stars, 14,700 |
| 90 ms late, volume off, velocity 100 | 100%, 5 stars, 6,040, 2 of 4 grace notes, 2 extra hits |
| rud24, 30% of notes skipped | 69%, 2 stars, 8 of 16 grace notes |
| s-68x cross-sticks played plain, 50 ms late | 100%, 5 stars, "8 with the wrong sound" |

## 14.5 An attached recording stays within 30 ms of the chart at 100% and 75% tempo: FAIL

Reading used: at every sample where the recording can be heard (playing, not ended, volume above 0.01), `songAudio.currentTime`, read afresh, must be within 30 ms of the chart position worked out from the clock. I worked the chart position out myself (time since the run's start, times tempo over song tempo, wrapped to the pass, plus where the section starts); it agreed with the README's formula to 0.04 ms. Sampled every 5 ms. 75% of 74 BPM is not a whole BPM, so I used 55 and 56 BPM on the snapshot's song and exactly 63 BPM on an 84 BPM song of mine with the same recording attached through the app's file chooser.

It fails on two things.

**1. Once the chart is past the end of the recording, the start of the recording is replayed over and over at full volume.** The snapshot's recording is 20 s long and its song is 123 s. From 20 s on, the player ends, is restarted from 0, plays about 0.4 s, is thrown to the end again, and so on about every 0.53 s, at volume 0.8, for as long as the song runs. A section that starts after the end of the recording (Chorus, bar 8) does it from its first beat.

- Whole song at 100%: 1,096 heard samples between 20 s and 26 s, all 20 s or more from the chart.
- Chorus section at 74 BPM: 873 heard samples, none in step.
- Chorus section at 56 BPM: 4,945 heard samples, 25 to 45 s from the chart.
- Version 2 does the same thing (1,064 such samples in the same test), so this was not introduced by the rebuild, but the test is not relative to version 2.

**2. While the chart is inside the recording, one run of eighteen went outside 30 ms.** Run A3 (whole song, 100%) had 12 samples in a row (about 100 ms, around 9.2 s into the song) at −30 to −34.5 ms. It may have been a hiccup of this machine, but it is what the browser reported.

Inside the recording, the other seventeen runs stayed within 30 ms at every heard sample:

| Runs | Largest error per run (ms) | Notes |
|---|---|---|
| Whole song, 100%, 8 runs | 11.5, −21.8, **−34.5**, −17.9, −9.4, 10.2, −21.2, 10.9 | each run sits at its own fixed offset, between −14 and +11 ms on average |
| Whole song, 56 BPM, 2 runs | −5.0, 5.3 | |
| Whole song, 55 BPM | −21.6 | first heard 539 ms after the top |
| Verse looped twice, 100% | 7.2 | heard across the repeat |
| Verse looped twice, 56 BPM | −9.8 | heard across the repeat |
| My song, 84 BPM (100%), 3 runs | 5.2, −3.9, −21.6 | the third sat at −20.8 ms throughout |
| My song, 63 BPM (75%), 2 runs | −5.5, −9.9 | |

- The recording was heard for 97.8% to 100% of the time the chart was inside it, from 5 to 190 ms after the first beat in all but the one run noted.
- At 100% nothing corrects the offset a run starts with, so the margin is thin (two runs sat around −21 ms). At 75% the steering keeps it within 10 ms.
- Version 2, for comparison, went to 87 ms off inside the recording (27 samples over 30 ms), so inside the recording the arcade app is clearly better.
- Two pause-and-resume runs were taken, but both ran on past the end of the recording, and I did not separate their in-file samples from the replay in item 1. A resume is therefore not shown either way.

## 14.6 Latency calibration, EZdrummer MIDI output, pad sounds, pad forwarding, kit learn, the MIDI monitor, and backup and restore all work: PASS

Reading used: each tool must do its job when driven from its Settings screen, with the result observed outside the app's own counters (Web Audio calls and an analyser on the speaker output for sound, a simulated MIDI output for MIDI, storage and downloaded files for the rest).

- **Latency calibration** (Settings, Timing, reached and started by pads):
  - Sixteen click sounds were started in Web Audio within 15 ms of the sixteen click times (20 sound starts with the count-in).
  - 16 hits 40 ms late: "Your hits landed 40 ms after the click. Latency is now 40 ms."; stored 40; the Timing row reads 40 ms.
  - 5 hits only: "Only 5 of 16 hits landed near a click, so nothing was changed."; still 40.
  - 16 hits 25 ms early: −25. 16 hits 60 ms late: 60, still 60 after a reload.
  - The stored latency acts on judging: with 40 ms, rud2 hit exactly on the chart time gave 32 Good, average −40 ms; hit 40 ms after it gave 32 Perfect.
  - A calibration adds no run to the log.
- **EZdrummer MIDI output** (two simulated outputs, set through Settings, Sound by keyboard):
  - My 51-note song on "EZ bus 2" at Backing volume 80%: 51 note-ons and 51 note-offs, all on channel 10. All 51 matched the chart in drum (cross-stick 37, open hi-hat 46, bell 53), velocity (written × 0.8) and time (0 ms error). Nothing on the other output.
  - Each note was handed over at most 69 ms ahead and never late. No built-in backing drums sounded.
  - g-floor4 chorus at 89 BPM on the other output at 50%: 41 of 41 matched, nothing on the first.
  - A pause in mid-song: nothing was sent after it, and nothing already sent was due more than 100 ms after it.
  - The chosen output unplugged: the other stands in and the stored choice stays; the choice and the EZdrummer setting survive a reload.
- **Pad sounds:**
  - Off: a kick or ride hit starts no sound and the speaker tap stays at 0.
  - On: sound starts within 0 to 2 ms of the hit and the speaker tap rises (kick 0.96, ride 0.36, soft hi-hat 0.08, Crash 2 0.95, ride bell 0.38).
  - An unmapped note, or a hit on a second MIDI input that is not the kit, makes nothing. Off again: silent.
- **Pad forwarding:** on, each hit arrives at the chosen output as a note-on on channel 10 with the hit's velocity and a note-off 80 ms later. Kick 36, cross-stick 37, bell 53, open hi-hat 46, pedal 44, snare rim 40 as 38, ride edge 59 as 51, down to velocity 5. Unmapped notes and the other input send nothing. In a song, 32 hits gave 32 forwarded notes. Off again: nothing.
- **Kit learn:**
  - One pad (Tom 2, Learn clicked): note 62, then 63 within 3 s, gives "Tom 2 62, 63", stored; 62 then reads "Tom 2" in the monitor and moves the menu down.
  - Learn all pads (reached and started by pads): 13 rows taught notes 70 to 82, every row took its note, "Mapping saved.", stored, the same after a reload, and rud1 played with the taught notes scored 100%.
  - Reset to Roland defaults restores the default mapping in the app and in storage. Save mapping downloads it.
- **MIDI monitor:** one line per note-on with note, velocity and drum ("note 38 vel 1 Snare", "note 49 vel 127 Crash 1", "note 99 vel 64 unmapped", "Snare (xstick)"). Note-offs, velocity-0 note-ons and controller messages add no line. A note-on on another channel is shown and used.
- **Backup and restore** (with the snapshot's data):
  - Save file, pressed by pad, downloads drumhero-backup.json with the five keys, equal to storage.
  - Restore by pad is refused with "That one needs the mouse or the keyboard…".
  - In an empty browser, Restore by mouse and file chooser asks "Replace the progress, songs and settings in this browser with the backup?", reloads, and the six runs, two songs, setlist, mapping (note 60 is Tom 1) and settings (latency 12) are back, byte-equal for the four data keys.
  - A backup file made by version 2 from the same data restores the same way.
  - A file that is not a backup: "That file is not a Drum Hero backup." and nothing changes.

Not tested here: learning while a menu pad's own note is being re-used, and Load mapping from a file.

## 14.7 The app is one file that opens from disk and makes no network requests: PASS

Reading used: nothing may be fetched from anywhere but the one file, in any screen, with the browser offline; a tutorial link may be requested only when the player chooses it.

- dist/ holds only index.html (254,404 bytes): one inline script, one inline style.
- No script with a source, no link, image, frame, font-face, CSS import or CSS url. No fetch, XMLHttpRequest, WebSocket, beacon, worker or service worker anywhere in the file.
- Three outside addresses appear in the text: the SVG namespace, the YouTube prefix of the tutorial links, and the Percussive Arts Society page.
- Opened from file:// with the browser set offline and outside requests refused, at 1280, 1440 and 1920: Home, all twelve Settings sections, the Library at three levels with a preview and an Info panel, Ready, a song, pause and quit, a full run to Results with details, and a Warm-up. The only request was the file itself. No resource entries, no web fonts, no service worker, no errors.
- A tutorial link is requested only when chosen: nothing before; after Select on the link, one new tab asking for www.youtube.com, which my browser refused.

## Concerns outside the tests

- **Recording shorter than the song.** The replay loop described under 14.5 is audible rubbish for the rest of the song. Version 2 has it too. The recording should simply stay silent once the chart is past its end.
- **The learnt volume level can be dragged off by one sloppy run.** After p08 the snare level was −42, and the next songs, played exactly at the written volume, were marked too loud and lost a star each. The README says the middle value protects against this "while most notes are played as written"; a late flam or drag chart breaks that, because most credited hits are grace strokes.
- **A fresh level hides a real fault.** With no level on record, a flam rudiment whose main notes all receive the grace stroke's volume scores 100% volume and 5 stars.
- **Continue on Home** shows the career path's next chart ("Washy chorus on the…"), not the song last opened in version 2 (the snapshot's `prefs.chart`, Six eight hymn). The README's Stage 1 text still says Continue is the last song opened.
- **History, Charts table** leaves out a chart that has only part runs (Verse into chorus). It is in Last 20 runs.
- **The log keeps a run's old title.** "Verse pocket with cross-stick" in the runs table, "Verse pocket, cross-stick" everywhere else.
- **Restore adds, it does not replace.** Keys that are not in the backup file stay (a loaded worship pack would survive a restore of an older backup), although the question says "Replace".
- **The backup file carries the worship pack** when one is loaded (`drumhero.pack.v1`), per the README. That is licensed material in a file meant to be copied around.
- **Test browser.** One of my runs hit the empty-storage reload fault six times in a row and had to be started again; it is the browser, not the app.
- **Not covered by me:** the worship pack was not loaded in this review, so pack songs were not played against anything. Very slow and very fast songs were not tried for 14.5.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/ (outputs in its out/ folder). Run each with `node <file>` from that folder, one at a time.

- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/lib.js: harness (simulated MIDI inputs and outputs, Web Audio spy and speaker tap, outside requests refused, guarded reload).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/perf.js: the performer, one description played into v2 and into the arcade app.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/mkmidi.js: writes my four MIDI files and my song with special notes into mid/.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/t141.js: 14.1 (makes and then needs a profile folder `prof141`; I deleted mine).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/t142.js: 14.2, about 16 minutes. `FRESH=each node t142.js` empties the level before each performance; without it the level is emptied once. It resumes from out/142-*.json, so delete those to start afresh.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/t142x.js: the four flam, drag and ghost-note probes.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/t144.js: 14.3 imports and 14.4 (run mkmidi.js first; resumes from out/144-*.json).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/t145.js, t145b.js and t145v2.js in the same folder: 14.5 (first batch, second batch with raw traces past the end of the file, and version 2 for comparison).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/t146.js: 14.6; phases `calib,ez,sound,learn,fwd2,link,backup` as the first argument.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r2/t147.js: 14.7.
