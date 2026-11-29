VERDICT: PASS

# M8 Pack import: independent review, round 1

- App tested: /home/claude/drumhero/dist/index.html, sha256 `6130cbc7317a7a343469afc0f4e7bc4a8f8eda83c7c190ea21d7757b11c150cd` (not rebuilt, not changed).
- Window sizes: 1280 by 720, 1440 by 800 and 1920 by 1080 (Library walk and one looped run at each; the import and file comparison at 1280 by 720).
- All nine tests passed on the readings stated below. Two readings matter to the verdict and are the owner's call: the order of the categories in 8.2, and the silent first bar of one chart in 8.7. On the stricter alternative reading of either, that test would fail.
- All checks are my own scripts. None of the builder's check scripts was run. Menu inputs and drum hits went in as MIDI note-on messages through my own stand-in kit, connected with the app's Connect kit button; every message sent was delivered (for example 620 of 620 in one run). No outside request was attempted in any run, no page error, no pop-up.
- The M0 reference was checked against the files with my own MIDI reader, for all 50 files rather than a sample: notes per drum, hits per drum, totals, tempo, bars, and lowest, highest and summed velocity all agree. 2,953 notes, 2,945 hits; the only same-drum same-moment notes are 8 snare pairs.

## Tests

**8.1 PASS.** Reading: one press of "Add worship pack", one folder chooser, one folder chosen, no further prompt of any kind, and the app's own message gives the counts.
In a fresh browser: Settings, My songs, clicked "Add worship pack". Exactly 1 file chooser opened (the folder input `packDir`), I gave it the pack folder, 0 dialogs followed, and the message read "Worship pack: 50 imported, 0 failed." 50 charts with 50 distinct ids were in the app, each matching exactly one file. The import took about 0.6 s.

**8.2 PASS.** Reading: each of the six folders is one category under "Worship pack", named exactly as the folder, holding that folder's files. I did not require the order the test lists the counts in, because the test names no order of folders.
Walked by pad hits at all three window sizes: Builds 10, Closed Hat Grooves 10, Fills 4, Open Hat Grooves 10, Ride Grooves 6, Tom Grooves 10. Every row walked matched one file by title and tempo, with no layout problem (no title overflow, no row outside the window, no page scroll). The total read "133 charts" (83 built in plus 50).
The app lists the categories alphabetically, so the counts read 10, 10, 4, 10, 6, 10. The test's order (10, 10, 6, 10, 10, 4) would be Closed, Open, Ride, Tom, Builds, Fills. If the owner meant that order, this test fails.

**8.3 PASS.** Reading: for each of the 50 files, the chart's hits per drum equal the reference's `hitsByDrum` exactly, with open and closed hi-hat counted apart as the reference does.
50 of 50 files match, both against the reference and against my own count from the files. Total 2,945 hits.

**8.4 PASS.** Reading: every listed note number lands on the named pad, and open hi-hat is the hi-hat pad with the open sound.
Two checks. On the pack: all 14 note numbers occur (36: 786, 38: 572, 40: 4, 41: 80, 42: 375, 43: 277, 45: 37, 46: 310, 48: 28, 49: 71, 50: 86, 51: 91, 52: 160, 57: 76) and every hit was matched one to one, per drum and in time order, to a chart note on the expected pad. On a hand-made file with one note per number: 36 kick, 38 and 40 snare, 42 hi-hat, 46 hi-hat open, 48 and 50 Tom 1, 45 Tom 2, 41 and 43 Tom 3, 49 Crash 1, 57 Crash 2, 51 and 52 ride. Numbers outside the list (35, 37, 44, 47, 53, 55, 59, 60) are dropped; the pack has none.

**8.5 PASS.** Reading: each chart's tempo equals the file's tempo, each hit carries the file's velocity, the tempo actually played is the file's, and soft and loud notes are drawn differently.
- Tempo: the largest difference between a chart and its file is 0.00006 BPM (files hold values like 83.99997, charts 84). Every file has one tempo; the pack runs from 73 to 107 BPM. The Library row and Ready show the same whole number.
- Velocity: 0 mismatches over 2,945 hits; each merged snare pair carries the louder value.
- In play: three charts were looped four times at the app's default 100%, with my hits timed from the file's own ticks and tempo rather than from the app's note list. "Ghost Notes" 272 of 272 Perfect, "Syncopated Build" 548 of 548 Perfect, "Simple Roll" (a fill in its five-bar setting) 192 of 192 Perfect. No misses, no extra hits, 100% volume.
- Display: the pack has 255 hits under 55 and 664 over 108, and the running game held the file's counts (18 ghosts and 5 accents per pass in "Ghost Notes"). A screenshot during play showed ghost snare and hi-hat notes small and faint and the accented snare larger with a white edge. I deleted the screenshots afterwards because they picture pack notes.

**8.6 PASS.** Reading: every position is a whole number of 16ths, 32nds, 8th-note triplets or 16th-note triplets, and the only merged notes are the 8 snare pairs. I counted 16th-note triplets as "triplet positions".
- Of 2,945 hits: 2,878 on 16ths, 47 on 32nds only, 19 on 8th-triplets only, 1 on a 16th-triplet only, 0 anywhere else.
- Merges: 8, all snare pairs at the same tick, each kept at the louder velocity. Hits per drum equal the files' distinct (drum, tick) counts, so nothing else was merged, and note order on every drum is kept.
- How far notes move: 1,515 notes are already on the grid, 1,399 move 1 to 5 ticks of 480, 28 move 6 to 10, 7 move 11 to 15 and 4 move 16 to 21. The largest move is 21 ticks, about 33 ms at 80 BPM.

**8.7 PASS.** Reading: each chart's length is a whole number of bars equal to the file's length in bars, every note lies inside it, and each loop pass starts exactly one chart length after the last. I did not read "no gap" as "no silent bar inside the chart".
- All 50 charts are 4/4 with whole-bar lengths: 45 of 4 bars, 4 of 1 bar, 1 of 5 bars. Each equals the file's length from its last note-on and note-off, and equals the reference.
- In the three looped runs the pass starts were exact multiples of the pass length (11,428.57 ms for 4 bars at 84 BPM, 15,384.62 ms for 5 bars at 78, 14,814.81 ms for the 5-bar fill setting at 81). Hits timed from the file with a constant pass length were all Perfect (within 35 ms) in each of the four passes; the largest timing error over a whole run was 13.4 ms in "Ghost Notes" and 1.6 ms in the other two. I did not measure the error pass by pass.
- **One chart loops with a silent bar.** "Syncopated Build" is 5 bars with nothing in bar 1. That is how the file is: its first note, its tempo and its time signature all sit at the start of bar 2. So its loop is four bars of music and one bar of silence. On a reading where "no gap" means no silent bar, this chart fails 8.7.

**8.8 PASS.** Reading: after a reload, and after the browser is closed and started again on the same profile, the same 50 charts are there unchanged; the backup file holds them; a second import leaves 50 charts with the same ids and content.
- Used a persistent profile, with a marker read before app code runs. The empty-storage quirk appeared once and was retried.
- After two reloads and after two close-and-reopen cycles: 50 charts, 2,945 notes, 133 charts in the Library, and the fingerprint of the stored pack unchanged each time.
- Import twice: once more through "Update worship pack", then a third time, then the Fills folder alone ("4 imported, 0 failed"). Each time 50 charts, 50 distinct ids, same six categories and counts, same fingerprint. The same held after a further reload.
- Backup: Settings, Backup, "Save file" produced one file, drumhero-backup.json, holding the key `drumhero.pack.v1` with 50 charts and 2,945 notes and the same fingerprint. I captured the file in the page rather than letting it download, so pack data did not reach the disk. Restored from memory into a brand-new browser, it gave the same 50 charts, and importing the pack on top still left 50.
- The profile folder was deleted afterwards.

**8.9 PASS.** Reading: no encoding of the pack's notes (raw bytes, base64, hex, or lists of velocities, pitches, ticks, gaps or positions) is in dist/index.html or any file under src/, and the app as shipped holds no pack chart.
- Searched dist/index.html and all 7 files in src/ against all 50 files: 12-byte raw windows 0 hits, base64 windows 0, hex windows 0, 6-note velocity runs 0 (whole file and per drum), 8-note pitch runs 0, tick runs 0, tick-gap runs 0, file hashes 0. The method finds the data when pointed at a pack file itself.
- The only hits were 10 position runs that are plain counting sequences (35 to 40 and 36 to 41) matching the note-number table in src/4-midi.js. They are not pack data.
- No base64 or hex blob of any length, no data URI, no fetch or script load in the app file.
- In the running app before any import: 0 pack charts. Of the pack's 184 bars with six or more notes, 0 match any bar of the 83 built-in charts with volumes, and 0 of 2,119 six-note velocity runs occur in a built-in chart. Two bars match a built-in bar as a bare pattern with volumes ignored, which is what ordinary grooves do.
- Names, not note data: the words "Ghost Notes", "Builds", "Fills" and "Tom Grooves" occur in the source as built-in lesson and category names. The pack's own name does not occur.

## Concerns outside the tests

1. **"Syncopated Build" starts with an empty bar** (see 8.7). In a loop the player waits a bar of silence on every pass, and Ready says "5 bars". Worth an owner decision on trimming it.
2. **Category order** is alphabetical, not the order of the counts in 8.2 (see 8.2).
3. **The merge rule is wider than 8.6 allows, though the pack never triggers it.** In a hand-made file, two notes on Tom 1 (48 and 50), on Tom 3 (41 and 43), on the ride (51 and 52) or on the kick at one moment became one hit. So did two snare notes 4 ticks apart, because both land on the same grid place, so a flam written as two close notes would be lost. A later pack or an updated one could hit this.
4. **Quantising moves 11 notes by 11 to 21 ticks** (up to about 33 ms at 80 BPM). A note within about 30 ticks of the end of the last bar would round into a new bar and lengthen the chart by one; no pack file does this.
5. **Three chart titles are cut** in the Library (the stored title itself is cut, so I expect the same on Ready and in play, which I did not look at for these three): "Halftime Feel (Great for a…", "Ultimate Worship MIDI Drum…" and "Cool Hits (Think ELEV…". The full name is kept in the chart but shown nowhere I found.
6. **Files that are not drum MIDI count as "failed".** A hand-made folder with a broken .mid, a .mid with no drum notes and a Mac "._name.mid" side file reported "3 imported, 3 failed". A pack copied through a non-Mac disk could therefore report failures that are not real. The staged pack has no such files.
7. **Any folder can be imported**, and each becomes a category under Worship pack (my hand-made folder appeared as a seventh category beside the six). "Remove worship pack" removes everything, after one confirmation.
8. **The import message shows only in Settings.** When I set the folder from Home by script nothing was shown, and Home's chart count stayed at "83 charts" until Home was next drawn. A real user is always in Settings at that point, so this is unlikely to be seen.
9. A pad hit on "Add worship pack" opens no chooser and shows "That one needs the mouse or the keyboard: click it, or press Enter on it.", as the README says.
10. The pack is stored as about 106,000 characters of browser storage; a failed write is swallowed silently by the app's storage helper. Not seen in any run.
11. Not tested: a real download of the backup to disk (deliberately avoided), Perform mode on a pack chart, tempos other than 100%, and more than one MIDI device with pack charts.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M8-r1/ . Run from any directory with `node <script>`; one at a time. They read the pack in place and write counts and names only.

- `midi.js`: my own MIDI reader and the note table. `lib.js`: browser helper (stand-in MIDI kit, outside requests refused, dialogs and choosers counted, guarded reload).
- `node facts.js`, `node facts2.js`: facts about the files and the comparison with the M0 reference.
- `node t1.js 1280x720`: import through the Settings button, then every chart against its file (8.1 to 8.7). Output `t1-1280.out`.
- `node t2.js <WxH> [play "Folder/Name"]`: Library walked by pads, then a looped run played from the file's timing. Outputs `t2-lib-1280.out`, `t2-1280.out`, `t2-1440.out`, `t2-1920.out`. A run with `play` takes about 80 s and writes a screenshot `play-<W>.png`; delete it afterwards.
- `node t8.js`: reload, restart, import twice, backup and restore (8.8). Output `t8.out`. Makes and deletes `profile-M8`.
- `node t9.js`, `node t9b.js`: the search of dist and src (8.9). Output `t9.out`.
- `node t4.js`: hand-made files for the note table and merge behaviour, built-in charts against pack bars, Remove pack, pad on the Add button. Output `t4.out`. Writes its own hand-made files to `handmade/` (no pack data).
- `node t5.js`: message wording with failing files, Home count. Output `t5.out`. Needs `handmade/` from t4.
