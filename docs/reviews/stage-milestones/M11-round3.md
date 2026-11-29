VERDICT: PASS

App tested: /home/claude/drumhero/dist/index.html, sha256 e74da2a185b4b8297732d70ccf4748169f9917c9c37569a8d358509912735780 (not rebuilt). I opened it from the file in Playwright Chromium, one browser at a time, and refused every request that was not file:, data: or blob:. No outside request was attempted in any run.
Window sizes: 1280x720, 1440x800 and 1920x1080.
Inputs: I gave the page a stand-in for navigator.requestMIDIAccess before it loaded, with one input, and pressed the app's own "Connect kit" button. After that, all Library navigation was done with MIDI note-on messages (0x99, note, velocity 96) sent to the input's onmidimessage, which the app had attached itself. Tom 1 was up, Tom 2 down, Snare select, Tom 3 back and Crash 1 info. Each 11.3 and 11.4 walk was driven by these hits alone. The script checked the app's position after every move and stopped if a hit had not landed.

## 11.1 PASS: all 40 rudiments match the PAS sheet

How I read the test: each rudiment's notes, read from the running page (`allCharts()`, rudiment charts `rud1` to `rud40`), must match the sheet in four things: hand per stroke, accents (the loudest level, 118, against 76 for plain strokes), grace notes (number, hand, and that they come before the main note) and where each stroke falls. The pattern must also repeat whole across the chart's length, with no cut-off group at the end. Where the sheet prints two sticking rows, I accepted a group if it matched either printed row, and I checked every group of the chart. Most charts use the upper row all the way through. 3 (Single Stroke Seven) and 23 (Flamacue) switch between the upper and lower row group by group. Both rows are printed on the sheet, so every group played is one the sheet shows. A stricter reading, upper row only, would fail 3 and 23. I don't think that reading is reasonable: the sheet prints the lower row as an equal alternative.

How I read the sheet's notation:
- The sheet has no time signatures, so I measured durations in beats (quarter = 1). The app puts the patterns on a 4/4 grid and lets groups run across bar lines (17, 19, 21, 30, 33, 36, 39). I count that as correct, since the sheet has no bars.
- Roll slashes mean subdivision to 32nd notes, played as doubles starting on the hand printed. A quarter note with three slashes is 8 strokes (RRLLRRLL). An 8th with two slashes is 4 strokes. A dotted 8th with two slashes is 6 strokes. A 16th with one slash is 2 strokes. A half note with three slashes is 16 strokes.
  - With this reading, rudiments 7 to 15 have exactly the stroke counts in their names (5, 6, 7, 9, 10, 11, 13, 15 and 17). Rudiment 6 is continuous 32nd-note RRLL.
- Rudiment 4 is a half note with a z and no sticking printed. I read it as an unbroken buzz roll. The app plays it as alternating buzz strokes on 16ths (`art: 'buzz'`, R L), with no gaps. Hand and stroke rate aren't printed on the sheet, so I accepted this. A reader who wants a literal half-note value would disagree.
- Rudiment 21 (Flam Accent) is printed as plain beamed 8ths with no triplet mark. The app plays straight 8ths in groups of three, which matches the sheet as printed.
- Rudiment 35: the 16th with one slash is read as a diddle, two 32nds on the same hand.
- Flam: one grace note by the other hand. The app plays it 30 ms early at velocity 34. Drag: two grace notes by the other hand. The app plays them 64 ms and 32 ms early.

What I did: I wrote the sheet out myself from 300 dpi images of both pages (pdftoppm), in my own notation, separately from the app's pattern strings (rud.js). The script expanded my reading and checked every stroke of every chart against the notes the page had built. Result: 40 of 40 match, with no problems found.

| # | Rudiment | Sheet, as I read it | App as built (grid/bar, bars, strokes, grace notes, velocities) | Sticking row | Match |
|---|---|---|---|---|---|
| 1 | Single Stroke Roll | 32nds R L alternating | 1/32 bar grid, 4 bars, 128 strokes, 0 graces, v 76 | upper | yes |
| 2 | Single Stroke Four | 3 sixteenth-triplets + 8th: R L R L (rows RLRL / LRLR) | 1/24 bar grid, 4 bars, 64 strokes, 0 graces, v 76 | upper | yes |
| 3 | Single Stroke Seven | 16th sextuplet + quarter: R L R L R L R (rows RLRLRLR / LRLRLRL) | 1/24 bar grid, 4 bars, 56 strokes, 0 graces, v 76 | upper, lower in turn | yes |
| 4 | Multiple Bounce Roll | half note with z (buzz roll); no sticking printed | 1/16 bar grid, 4 bars, 64 strokes, 0 graces, v 76 | upper | yes |
| 5 | Triple Stroke Roll | 16th triplets R R R L L L | 1/24 bar grid, 4 bars, 96 strokes, 0 graces, v 76 | upper | yes |
| 6 | Double Stroke Open Roll | half note, 3 slashes = 32nds, R R L L | 1/32 bar grid, 4 bars, 128 strokes, 0 graces, v 76 | upper | yes |
| 7 | Five Stroke Roll | 8th w/2 slashes (RRLL 32nds) tied to >8th R; then L L | 1/32 bar grid, 4 bars, 80 strokes, 0 graces, v 76/118 | upper | yes |
| 8 | Six Stroke Roll | >16th R, 8th w/2 slashes (LLRR), >16th L; upper row R..L | 1/32 bar grid, 4 bars, 96 strokes, 0 graces, v 76/118 | upper | yes |
| 9 | Seven Stroke Roll | dotted 8th w/2 slashes (RRLLRR) + >16th L; upper row | 1/32 bar grid, 4 bars, 112 strokes, 0 graces, v 76/118 | upper | yes |
| 10 | Nine Stroke Roll | quarter w/3 slashes (8 strokes) tied to >quarter R; then L | 1/32 bar grid, 4 bars, 72 strokes, 0 graces, v 76/118 | upper | yes |
| 11 | Ten Stroke Roll | quarter w/3 slashes + >16th R >16th L + 8th rest; upper row | 1/32 bar grid, 4 bars, 80 strokes, 0 graces, v 76/118 | upper | yes |
| 12 | Eleven Stroke Roll | quarter w/3 slashes + 16th w/1 slash (RR) + >16th L + 8th rest; upper row | 1/32 bar grid, 4 bars, 88 strokes, 0 graces, v 76/118 | upper | yes |
| 13 | Thirteen Stroke Roll | quarter w/3 slashes + 8th w/2 slashes (4) + >8th R; then L | 1/32 bar grid, 4 bars, 104 strokes, 0 graces, v 76/118 | upper | yes |
| 14 | Fifteen Stroke Roll | quarter w/3 slashes + dotted 8th w/2 slashes (6) + >16th L; upper row | 1/32 bar grid, 4 bars, 120 strokes, 0 graces, v 76/118 | upper | yes |
| 15 | Seventeen Stroke Roll | half w/3 slashes (16) tied to >quarter R; then L | 1/32 bar grid, 3 bars, 68 strokes, 0 graces, v 76/118 | upper | yes |
| 16 | Single Paradiddle | 16ths >RLRR >LRLL | 1/16 bar grid, 4 bars, 64 strokes, 0 graces, v 76/118 | upper | yes |
| 17 | Double Paradiddle | 16ths >RLRLRR >LRLRLL | 1/16 bar grid, 3 bars, 48 strokes, 0 graces, v 76/118 | upper | yes |
| 18 | Triple Paradiddle | 16ths >RLRLRLRR >LRLRLRLL | 1/16 bar grid, 4 bars, 64 strokes, 0 graces, v 76/118 | upper | yes |
| 19 | Single Paradiddle-diddle | 16ths >RLRRLL x2 (rows upper / lower) | 1/16 bar grid, 3 bars, 48 strokes, 0 graces, v 76/118 | upper | yes |
| 20 | Flam | quarters, flam R then flam L, no accent | 1/8 bar grid, 4 bars, 16 strokes, 16 graces (30 ms), v 34/76 | upper | yes |
| 21 | Flam Accent | 8ths (no triplet mark) F>R L R F>L R L | 1/8 bar grid, 3 bars, 24 strokes, 8 graces (30 ms), v 34/76/118 | upper | yes |
| 22 | Flam Tap | 16ths F>R R F>L L | 1/16 bar grid, 4 bars, 64 strokes, 32 graces (30 ms), v 34/76/118 | upper | yes |
| 23 | Flamacue | 16ths FR >L R L + quarter FR (rows upper / lower) | 1/16 bar grid, 4 bars, 40 strokes, 16 graces (30 ms), v 34/76/118 | upper, lower in turn | yes |
| 24 | Flam Paradiddle | 16ths F>R L R R F>L R L L | 1/16 bar grid, 4 bars, 64 strokes, 16 graces (30 ms), v 34/76/118 | upper | yes |
| 25 | Single Flammed Mill | 16ths F>R R L R F>L L R L | 1/16 bar grid, 4 bars, 64 strokes, 16 graces (30 ms), v 34/76/118 | upper | yes |
| 26 | Flam Paradiddle-diddle | 16ths F>R L R R L L F>L R L L R R | 1/16 bar grid, 3 bars, 48 strokes, 8 graces (30 ms), v 34/76/118 | upper | yes |
| 27 | Pataflafla | 16ths F>R L R F>L x2 | 1/16 bar grid, 4 bars, 64 strokes, 32 graces (30 ms), v 34/76/118 | upper | yes |
| 28 | Swiss Army Triplet | 16th triplets F>R R L x2 (rows upper / lower) | 1/24 bar grid, 4 bars, 96 strokes, 32 graces (30 ms), v 34/76/118 | upper | yes |
| 29 | Inverted Flam Tap | 16ths F>R L F>L R x2 | 1/16 bar grid, 4 bars, 64 strokes, 32 graces (30 ms), v 34/76/118 | upper | yes |
| 30 | Flam Drag | 8th F>R, 16ths L L, 8th R; F>L R R L | 1/16 bar grid, 3 bars, 32 strokes, 8 graces (30 ms), v 34/76/118 | upper | yes |
| 31 | Drag | quarters, drag R then drag L | 1/8 bar grid, 4 bars, 16 strokes, 32 graces (32/64 ms), v 34/76 | upper | yes |
| 32 | Single Drag Tap | 8ths DR >L DL >R | 1/8 bar grid, 4 bars, 32 strokes, 32 graces (32/64 ms), v 34/76/118 | upper | yes |
| 33 | Double Drag Tap | 8ths DR DR >L DL DL >R | 1/8 bar grid, 3 bars, 24 strokes, 32 graces (32/64 ms), v 34/76/118 | upper | yes |
| 34 | Lesson 25 | 16th DR, 16th L, >8th R (rows upper / lower) | 1/16 bar grid, 4 bars, 48 strokes, 32 graces (32/64 ms), v 34/76/118 | upper | yes |
| 35 | Single Dragadiddle | 16ths >R with slash (RR 32nds) L R R; >LL R L L | 1/16 bar grid, 4 bars, 80 strokes, 0 graces, v 70/76/118 | upper | yes |
| 36 | Drag Paradiddle #1 | >8th R, 16ths DR L R R; mirrored | 1/16 bar grid, 3 bars, 40 strokes, 16 graces (32/64 ms), v 34/76/118 | upper | yes |
| 37 | Drag Paradiddle #2 | >8th R, 8th DR, 16ths DR L R R; mirrored | 1/16 bar grid, 4 bars, 48 strokes, 32 graces (32/64 ms), v 34/76/118 | upper | yes |
| 38 | Single Ratamacue | 16th triplet DR L R + >8th L; mirrored | 1/24 bar grid, 4 bars, 64 strokes, 32 graces (32/64 ms), v 34/76/118 | upper | yes |
| 39 | Double Ratamacue | 8th DR, triplet DR L R, >8th L; mirrored | 1/24 bar grid, 3 bars, 40 strokes, 32 graces (32/64 ms), v 34/76/118 | upper | yes |
| 40 | Triple Ratamacue | 8ths DR DR, triplet DR L R, >8th L; mirrored | 1/24 bar grid, 4 bars, 48 strokes, 48 graces (32/64 ms), v 34/76/118 | upper | yes |


## 11.2 PASS: every built-in chart has one tip of 12 words or fewer

How I read the test: each of the 83 built-in charts (43 lessons and 40 rudiments) must carry one `tip` string of 1 to 12 words. The Info panel the game shows for that chart must show that tip as its only tip paragraph, with nothing else in the panel that reads as a second tip.

What I did: at 1280x720, using pad hits only, I opened the Info panel (Crash 1) on every one of the 83 built-in charts and read `#libInfoBox`.
- In all 83 panels there was exactly one `<p>`, and it was the chart's own tip, word for word.
- Apart from that, each panel held only the title, the tutorial links, "Add to setlist" and "Close".
- The longest tip is 12 words. No chart is missing a tip.
- All 40 rudiments share the same 11-word tip ("Sticking is on each note. Only rhythm and accents are scored.").

## 11.3 PASS: every title is 28 characters or fewer and fits its row without wrapping

How I read the test: every built-in title and every worship pack title must be 28 characters or fewer. In its Library song row, the title must sit on one line, with no wrapping and no hidden overflow. This must hold both when the row has the focus mark (1.8 rem) and when it doesn't (1.4 rem), at all three window sizes, and the row must be inside the window. I counted lines as the distinct line tops of a Range over the title text. "Clipped" meant scrollHeight greater than clientHeight, or the text box running past the title cell or the row.

What I did: at each window size I walked every category of Lessons and Rudiments with pad hits, putting the focus on every song in turn. After each move I measured every drawn row. I then repeated the walk with the worship pack loaded through `#packDir`, which read it in place: 50 charts, with 48 distinct titles because two names appear in two folders.

Results:
- Built-in: 83 titles, longest 28 characters (13 titles are 26 to 28).
  - 636 row measurements at each size, and every title was focused once.
  - Focused size: 28.8 px at 1280, 32.4 px at 1440, 43.2 px at 1920.
  - 0 rows wrapped, were clipped or were outside the window, at any size.
- Pack: 50 charts, longest title 27 characters (3 are cut with an ellipsis by `fitTitle`).
  - 372 row measurements at each size, with all 50 focused.
  - 0 wrapped, clipped or outside the window, at any size.

## 11.4 PASS: every tutorial link matches what the game shows (judged as amended on 22 November 2026)

How I read the test: every link the game shows, in the Info panel of each of the 83 charts and of each of the 9 categories, must point to a video. The title and channel the game shows must match YouTube's oEmbed title and author_name exactly, character for character, emoji included. For the one link that is not a video (pas.org), what the game shows must name the Percussive Arts Society and its International Drum Rudiments. The sheet's header reads "PERCUSSIVE ARTS SOCIETY INTERNATIONAL DRUM RUDIMENTS".

What I did:
- I read the link text from the rendered panels, using pad navigation: 92 panels, 230 link displays, 20 distinct URLs.
- For each of the 19 YouTube URLs, I fetched `https://www.youtube.com/oembed?format=json&url=<URL>` with the web fetch tool, and nothing else.
  - All 19 titles and channels match what the game shows.
  - That includes "The BEST Groove for the HUGE Worship Moments ⚡️" with U+26A1 U+FE0F, and the 12-word "Drum Training- Dynamic Techniques #5- Building with the Floor Tom and Snare" (Worship Catalyst). It is shown whole, with no ellipsis.
- The 20th link, https://www.pas.org/resources/rudiments, is shown as "International Drum Rudiments", with "Percussive Arts Society" as the channel. That names both, as on the sheet.
- Choosing a link by pad (Snare) on the Paradiddles panel called `window.open` with exactly the URLs shown: 3 out of 3. I stubbed `window.open`, so no link was ever loaded.

## 11.5 PASS: built-in charts build without errors and survive MIDI export and re-import

How I read the test:
- "Build with no errors": the page loads and builds all charts with no page error or console error.
- "Survives": after export and re-import, every note keeps its pad, articulation, position, velocity, hand, grace flag and lead. The sections, bar count, time signature and tempo must also be identical. The comparison is exact. I matched note lists after sorting and allowed no tolerance on position or velocity.

What I did:
- The page loaded with 83 built-in charts and 0 errors in every run.
- For each of the 83 charts I ran the app's own export, `download(title + '.mid', new Blob([chartToMidi(c)]))`. That is exactly the code the "Save MIDI" button runs, called from the page. I saved the download it produced.
- I fed the saved file back through the app's own Import MIDI input (`#midiFile`).
- I compared the imported chart with the original inside the page, and separately parsed each file with my own MIDI reader in Node.

Results:
- All 83 charts: every note identical (8,505 notes, including 504 grace notes and 3,866 notes with sticking). Sections, bars, time signature (4/4, 6/8, 3/4, 12/8), tempo (45 to 118 BPM) and "no tempo map" were all identical.
- My own reading of the files agreed:
  - one note-on on channel 10 per note
  - one tempo event giving the chart's BPM
  - one time signature event
  - one marker per section, plus `dh:end` at exactly bars × beats per bar
  - one cue per note with sticking
  - no note at or after the end marker
- The only field that differed was `sub`, on 32 charts: the 6/8, 3/4 and 12/8 lessons and the rudiments on 32nd, triplet or 8th grids come back with sub 4. `sub` only sets the chart editor's starting grid and is not in the test's list. See Concerns.
- Caveat on method: built-in charts have no "Save MIDI" button in the UI (it exists only for My songs). So I called the export code from the page. A test that requires a player to export a built-in chart through the UI could not be done, because the UI has no way to do it.

## Concerns outside the tests

1. After a round trip, `sub` (the editor's starting grid) is lost. A built-in rudiment, 6/8 or 3/4 chart exported and imported comes back with grid 4, so its notes open off-grid in the chart editor until the player changes the grid. No note is lost.
2. Built-in charts can't be exported from the UI. "Save MIDI" exists only for own songs.
3. The first grace notes of a chart (the drag or flam on beat 1 of bar 1) are clamped to tick 0 in the exported file, so other programs play them together with the main note. The app restores them from its cues.
4. A slash in a title becomes "_" in the downloaded file name, so "Basic 6/8" is re-imported as "Basic 6_8".
5. The README says the song column holds 28 characters on one line at the focused size. That is not true for wide letters: 28 W's, 28 M's and "Wide Words Make Woeful Rows!" all wrap to 2 lines at all three sizes when focused. No current built-in or pack title triggers this. Pack titles are cut to 28 characters, so a future pack with wide letters could.
6. A MIDI file imported through Import MIDI keeps its whole file name as its title, with no 28-character cut. Own songs are outside 11.3 as the brief scoped it, but a long file name gives a two-line Library row.
7. Browser behaviour: Chrome stopped handing over automatic downloads after about 10 in one page. This is the browser's multiple-download guard, not the app, and I worked around it with a fresh browser context every 6 charts.

## Scripts

All are in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M11-r3/. Run each from that folder with `node <script>`, one at a time.
- common.js: the simulated MIDI kit, network refusal and the helper for one pad hit.
- dump.js: reads every built-in chart from the running page into builtins.json.
- rud.js: my own reading of the PAS sheet, compared with builtins.json (writes rud-result.json). table.js prints the 40-row table.
- ui.js `<WxH> [info]`: the Library walk by pads, measuring title rows, and with `info` reading every Info panel. Set `PACK_DIR="/mnt/user-data/uploads/Downloads/Ultimate Worship MIDI Drum Pack/"` to load the pack and walk its titles.
- checkinfo.js: checks the panels against the tips and the oEmbed results. Those results are written into the script; I fetched them on 22 November 2026.
- midi.js: export, re-import and comparison for all 83 built-in charts, with my own MIDI file reader. The files go to exports/ (built-in charts only).
- extra.js: choosing a link by pad goes to window.open; the stress titles.
- Page images: hi-1.png and hi-2.png, plus crops.

Nothing from the worship pack was written to disk except counts and file-name titles (in ui-*-pack.json). No persistent browser profile was created.
