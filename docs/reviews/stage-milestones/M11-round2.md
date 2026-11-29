VERDICT: FAIL

M11 (Content cleanup), round 2. Independent blind review.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `6a825e5ab39dcdac81d5685ae28f47c994b278780010063f2e78aea2526567fc`. I did not rebuild it. Its sha256 was the same at the start and at the end.
- Window sizes: 1280x720, 1440x800 and 1920x1080. All three were used for 11.3. The other tests ran at 1280x720.
- The browser was Playwright Chromium with my own simulated MIDI kit, called "Review Kit". It is a stand-in for `navigator.requestMIDIAccess`, and it is connected with the app's own "Connect kit" button. Every menu input was a real MIDI note-on message: `[0x99, note, 96]` delivered to the input's `onmidimessage`. Every request that was not a file, data or blob URL was aborted, and none were attempted. No tutorial link was opened. The only extra page was the context's first about:blank page.

## 11.1 FAIL: the 40 rudiments against the PAS sheet

**Reading.** I compare the notes the running app builds with /mnt/project-files/drum-hero/pas-rudiments.pdf. I rendered the sheet at 300 dpi and read every rudiment from it. I read the notes from the page (`LESSONS`, the `rud1` to `rud40` charts). I checked rudiment 1 again as the game loads it for a run started with the Snare pad.

- **Note values.** I used the strict reading: written note values, with a quarter note equal to one beat (one click) of the app's 4/4. The sheet has no time signature, but its note values relative to a quarter are definite. The app uses the sheet's literal values everywhere else: quarters for #20 and #31, 32nd roll strokes for #6–#15, and 16th sextuplets for #3.
- **Roll slashes.** I read the slashes and the beams together as 32nd strokes: 3 slashes on a quarter or half note, 2 slashes on an 8th, 1 slash on a 16th. Each roll is written out stroke by stroke as doubles that carry on from the previous stroke. For example, #12 is a quarter roll (RRLLRRLL), then a 16th with a slash (RR), then an accented L. The diddle in #35 (a 16th with a slash) counts as two 32nd strokes on the same hand.
- **#4 buzz roll.** A half note with z is a sustained buzz for that length. Any steady run of buzz strokes that alternate hands and fill the length matches.
- **Grace notes.** A flam is one grace note by the other hand. A drag is two grace notes by the other hand.
- **Two sticking rows.** Where the sheet shows two rows, I accept each group of the app's pattern if it is wholly in the upper row or wholly in the lower row. The sheet offers both rows.
- **Other checks.** The chart must also end on a whole group, use only the snare, and carry no accents where the sheet has none. The app marks an accent with velocity 118 and a plain stroke with 76.

**Result.** 39 of the 40 rudiments match exactly. Rudiment 1 does not.

- **Rudiment 1, Single Stroke Roll.** The sheet writes it with three beams, so it is 32nd notes (RLRLRLRL). The app builds 16th notes: grid 16, 64 notes in 4 bars, 6 units apart where the sheet needs 3. In a run at the chart's 60 BPM the game's notes are 250 ms apart, which is a 16th. The sticking and the absence of accents are right. Under a looser reading that compares only proportions, #1 would match, but that is not the stricter reading. This is unchanged from v2 (`rudiment(1, …, 16, 'R L', …)` in baseline/v2/src).

40-row comparison. "u" means the upper sticking row was used and "u/l" means the groups alternate between the rows. The note counts include grace notes.

| # | Rudiment | Sheet (as I read it) | App builds | Rows | Result |
|---|---|---|---|---|---|
| 1 | Single Stroke Roll | 32nds RLRL…, no accents | 16ths RLRL…, 64 notes | u | **FAIL: 16ths, not 32nds** |
| 2 | Single Stroke Four | 3 16th-triplets + 8th, RLRL / LRLR | same, 64 notes | u | match |
| 3 | Single Stroke Seven | 6 16th-sextuplets + quarter, RLRLRLR / LRLRLRL | same, 56 notes | u/l | match |
| 4 | Multiple Bounce Roll | half note, z | 64 buzz 16ths, RLRL, no accents | – | match (z read as filled buzz) |
| 5 | Triple Stroke Roll | 16th triplets RRRLLL | same, 96 | u | match |
| 6 | Double Stroke Open Roll | half note, 3 slashes = 32nds RRLL | same, 128 | u | match |
| 7 | Five Stroke Roll | 8th roll (RRLL 32nds) + >R 8th; LLRR >L | same, 80 | u | match |
| 8 | Six Stroke Roll | >R 16th, LLRR 32nds, >L 16th | same, 96 | u | match |
| 9 | Seven Stroke Roll | dotted-8th roll (6 × 32nds) + >L 16th | same, 112 | u | match |
| 10 | Nine Stroke Roll | quarter roll (8) + >R quarter; L version | same, 72 | u | match |
| 11 | Ten Stroke Roll | quarter roll + >R >L 16ths + 8th rest | same, 80 | u | match |
| 12 | Eleven Stroke Roll | quarter roll + RR (16th with slash) + >L 16th + 8th rest | same, 88 | u | match |
| 13 | Thirteen Stroke Roll | quarter roll + 8th roll + >R 8th | same, 104 | u | match |
| 14 | Fifteen Stroke Roll | quarter roll + dotted-8th roll + >L 16th | same, 120 | u | match |
| 15 | Seventeen Stroke Roll | half roll (16) + >R quarter; L version | same, 68 (3 bars) | u | match |
| 16 | Single Paradiddle | 16ths >RLRR >LRLL | same, 64 | u | match |
| 17 | Double Paradiddle | 16ths >RLRLRR >LRLRLL | same, 48 | u | match |
| 18 | Triple Paradiddle | 16ths >RLRLRLRR >LRLRLRLL | same, 64 | u | match |
| 19 | Single Paradiddle-diddle | 16ths >RLRRLL ×2 / LRLLRR | same, 48 | u | match |
| 20 | Flam | quarters lR rL, no accent | same, 32 (16 grace) | u | match |
| 21 | Flam Accent | 8ths lR> L R rL> R L | same, 32 (8 grace) | u | match |
| 22 | Flam Tap | 16ths lR> R rL> L | same, 96 (32 grace) | u | match |
| 23 | Flamacue | lR, >L, R, L (16ths) + lR quarter; lower row | same, 56 (16 grace) | u/l | match |
| 24 | Flam Paradiddle | 16ths lR> L R R rL> R L L | same, 80 | u | match |
| 25 | Single Flammed Mill | 16ths lR> R L R rL> L R L | same, 80 | u | match |
| 26 | Flam Paradiddle-diddle | 16ths lR> L R R L L rL> R L L R R | same, 56 | u | match |
| 27 | Pataflafla | 16ths lR> L R rL> | same, 96 | u | match |
| 28 | Swiss Army Triplet | 16th triplets lR> R L | same, 128 | u | match |
| 29 | Inverted Flam Tap | 16ths lR> L rL> R | same, 96 | u | match |
| 30 | Flam Drag | lR> 8th, L L 16ths, R 8th; mirrored | same, 40 | u | match |
| 31 | Drag | quarters llR rrL | same, 48 (32 grace) | u | match |
| 32 | Single Drag Tap | 8ths llR >L rrL >R | same, 64 | u | match |
| 33 | Double Drag Tap | 8ths llR llR >L; mirrored | same, 56 | u | match |
| 34 | Lesson 25 | llR L (16ths) >R 8th | same, 80 | u | match |
| 35 | Single Dragadiddle | >RR (32nds) L R R; LL R L L | same, 80 | u | match |
| 36 | Drag Paradiddle #1 | >R 8th, llR L R R 16ths; mirrored | same, 56 | u | match |
| 37 | Drag Paradiddle #2 | >R 8th, llR 8th, llR L R R 16ths; mirrored | same, 80 | u | match |
| 38 | Single Ratamacue | llR L R 16th-triplets + >L 8th; mirrored | same, 96 | u | match |
| 39 | Double Ratamacue | llR 8th + llR L R triplets + >L 8th | same, 72 | u | match |
| 40 | Triple Ratamacue | llR llR 8ths + llR L R triplets + >L 8th | same, 96 (48 grace) | u | match |

The grace notes in every flam and drag are by the other hand, and every flam and drag has the right count (1 or 2). Rudiment 15 is the only one to use 3 bars where the README says 4 is the default, and it still ends on a whole group. The same is true of #17, #19, #21, #26, #30, #33, #36 and #39.

## 11.2 PASS: one tip of 12 words or fewer per built-in chart

**Reading.** Every built-in chart has exactly one tip, counted in words split on whitespace. I checked it in the chart data and also in what the Library's Info panel shows for each chart.

**What I did.** I walked all 83 built-in charts (43 lessons and 40 rudiments) by pad. For each one, Crash 1 opened Info, I read the panel, and Tom 3 closed it.

**Observed.**
- 83 of 83 charts showed exactly one tip paragraph.
- The most words in any tip is 12, which six lesson tips reach. For example: "Groove, then single strokes from snare down to floor tom, then land."
- All 40 rudiments share the tip "Sticking is on each note. Only rhythm and accents are scored." (11 words).
- No chart had zero tips or two.

## 11.3 PASS: titles are 28 characters or fewer and fit their row

**Reading.** Every chart title, built-in and pack, must be 28 characters or fewer. Its Library row must show the whole title on one line, with no clipping, both when the row is focused (1.8 rem) and when it is not (1.4 rem).

**What I did.**
- I loaded the worship pack with `#packDir`. The message read "Worship pack: 50 imported, 0 failed."
- At each window size I walked every song in Lessons, Worship pack and Rudiments using only pads: Snare to go in, Tom 2 for the next song, Tom 3 to go back.
- I measured every focused row and every visible unfocused row. I counted line boxes with a Range over the title text, and checked scrollHeight and scrollWidth against the client size.
- I compared the shown text with the chart title.

**Observed.** The results were the same at all three sizes: 133 titles (83 built-in and 50 pack), 0 rows on two lines, 0 clipped, and the shown text equal to the title in every case.

| Window | Focused title font | Unfocused title font |
|---|---|---|
| 1280x720 | 28.8 px | 22.4 px |
| 1440x800 | 32.4 px | 25.2 px |
| 1920x1080 | 43.2 px | 33.6 px |

The longest title is 28 characters. Three pack file names are over 28 characters, and the app shows them cut at a word with an ellipsis (`fitTitle`). Those three count as passes on the shown title.

## 11.4 PASS: tutorial links (judged as amended on 22 November 2026)

**Reading.** For each link the game shows, the title and channel it shows must equal what YouTube's oEmbed service gives for that video. The game shows a title clipped to 12 words and a channel clipped to 3 words, and I compared exactly that. The pas.org link may be a page, and what the game shows for it must name the Percussive Arts Society and its International Drum Rudiments.

**What I did.**
- I collected every link from the Info panels of all 133 songs and of every category. Pack songs show no links.
- `dist/index.html` holds only two link targets: the youtube.com/watch?v= base and pas.org/resources/rudiments.
- That gave 20 distinct links: 19 YouTube videos and the PAS page.
- I fetched `https://www.youtube.com/oembed?format=json&url=<url>` for each of the 19 videos and fetched nothing else. Caveat: my fetch tool passes the response through a summarising model, so I could not see the raw JSON bytes.

**Observed.** 19 of 19 videos match the title and channel exactly. Each one is listed below as the title the game shows, then the channel:

1. DaXEZ5fHka8: "Play 90% of worship songs with this groove", Stephen Clark
2. r24vADVmTy0: "5 Grooves EVERY Church Drummer NEEDS to Know", Worship Artistry
3. MuIKbaoKUbs: "4 Grooves Every Worship Drummer Should Know", Worship Leader Hangout
4. AOmZCwKKIzI: "The BEST Groove for the HUGE Worship Moments ⚡️", DeBoltDrumming
5. x7ElX4_Rcx8: "Fix Your Worship Drumming Builds FOREVER (Easy Technique)", Adam Z Drumming
6. lGv51w504sc: "3 Essential Tom Grooves for Worship Drummers", Worship Artistry
7. cTTR8HdFeVc: "5 EASY Tom Beats EVERY Church Drummer Should Know", Drum Beats Online
8. lHgPVEyNZwc: "Drum Training- Dynamic Techniques #5- Building with the Floor Tom and Snare", Worship Catalyst. This is exactly 12 words, so it is shown whole.
9. Tu7QTM5r2oI: "How to play softly in church - but still use STICKS!", Stephen Clark
10. b-cBqXDcj9Q: "3 Steps to playing in 6/8 in CHURCH", Stephen Clark
11. aDh8xdFz5Oc: "3 steps to playing in 3/4 time without wrecking the band", Stephen Clark
12. eWy1gkCP7iI: "How To Play 6/8 Drum Beats", Jon Dittert Drums
13. rEyuxafK7uk: "5 Worship Drum Fills for Beginners in 6/8 (Easy to Learn!)", Adam Z Drumming
14. 0-08d_jnei4: "Perfect Ghost Notes Techniques and Exercises", Noah Alexxander
15. Duu3YOTaeW4: "5 Must Learn Worship Drum Parts for Beginners", Timothy Cincala
16. NEXM-BkLfCU: "7 things I wish I knew as a new church drummer", Stephen Clark
17. vOLzV8dWCgw: "Vic Firth Rudiment Lessons: Single Paradiddle", Vic Firth
18. gXlB9bBUMK4: "Vic Firth Rudiment Lessons: Paradiddle-diddle", Vic Firth
19. 4_xWnXHYiR4: "Flam Paradiddle - Drum Rudiment Lesson (Drumeo)", Drumeo

The PAS link shows "International Drum Rudiments" with the source "Percussive Arts Society". This matches the sheet's heading, "PERCUSSIVE ARTS SOCIETY INTERNATIONAL DRUM RUDIMENTS". The link appears on all 4 rudiment categories and on every rudiment chart.

## 11.5 PASS: built-in charts build, and survive MIDI export and re-import

**Reading.** The page must load with no errors and build all built-in charts. Each chart is exported with the app's own MIDI export and imported again with the app's own Import MIDI. After that, every note must be the same in pad, place, velocity, articulation, sticking, grace flag and grace lead. The sections, length in bars, time signature and tempo (including any tempo map) must be equal too.

**What I did.**
- Built-in charts have no "Save MIDI" button in the UI; only My songs has one. So for each of the 83 charts I called the function behind that button, `chartToMidi`, in the page, and saved the bytes to out/mid/.
- I imported each file through `#midiFile`, the app's Import MIDI input, and compared the resulting user chart with the original.
- I parsed every file myself with an independent SMF reader. I checked the note-ons on channel 10 against the chart's note count and each main note's tick and velocity. I also checked the time signature, tempo, section and end markers, and the cue texts for grace notes and sticking.
- I imported #22, pressed its UI "Save MIDI" button in Settings, and compared the downloaded file with the original export.

**Observed.**
- The page logged 0 errors, and all 83 charts were built.
- For 83 of 83 charts, every note matched. Notes, bars, sections, time signature, BPM and tempo map were all identical. My own reading of every file agreed with the chart.
- The UI download is byte-identical to the original export (3115 bytes).
- The only field that changed is `sub`, the editor's grid cells per click, on 31 charts. That field is not in the test's list; see the concerns below.

## Concerns outside the tests

1. **`sub` is lost on re-import.** Re-importing changes `sub` on 31 built-in charts:
   - 6/8 and 12/8 charts: 3 becomes 6
   - 3/4 charts: 2 becomes 4
   - 32nd-note rudiments: 8 becomes 4
   - triplet rudiments: 6 becomes 4
   - #20, #21 and #31–#33: 2 becomes 4

   It only affects the chart editor's grid. The editor offers grids of 2, 3, 4 and 6 only, so a re-imported 32nd-note rudiment opens on a 16th grid that cannot show its notes.
2. **Long titles in hand-made songs still wrap.** A hand-made song titled with 28 "W"s wraps to two lines when focused, at all three sizes. The README says the column fits 28 characters. That holds for every real built-in and pack title, but not for wide characters in user titles.
3. **Rudiment 1 is unchanged from v2.** It is the only rudiment whose written note value differs from the sheet. A fix would be grid 32 (or keep 16ths and say why in the README).
4. **No MIDI export for built-in charts.** There is no UI path to save a built-in chart as MIDI. Export is reachable only for My songs.
5. **oEmbed caveat.** Each 11.4 oEmbed answer was read through my fetch tool's summariser, not as raw bytes.

## Scripts

All scripts are in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M11-r2/. Run them with `node <script>` from that folder. They need Playwright and nothing else.

- `h.js`: shared helpers. It holds the fake MIDI kit, which sends real note-on messages; blocks outside requests; and connects through the app's "Connect kit" button.
- `rud.js`: 11.1. Holds my transcription of the sheet and writes out/rudiments.json.
- `walk.js W H [info]`: 11.2, 11.3 and the 11.4 display check. It loads the pack in place, walks every song by pad, and writes out/walk-WxH.json (titles, counts and links only, no pack note data). Run `node walk.js 1280 720 info`, `node walk.js 1440 800` and `node walk.js 1920 1080`.
- `rt.js`: 11.5 export and re-import with my own parser. Writes out/mid/*.mid (built-in charts only) and out/roundtrip.json.
- `extra.js`: the UI Save MIDI download check and the wide-title check. `rud1game.js`: rudiment 1's note spacing in a real run.
- img/: renders of the PAS sheet, made with `pdftoppm`.

No persistent browser profile was made. No pack file or pack note data was copied anywhere.
