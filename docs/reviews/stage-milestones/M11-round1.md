VERDICT: FAIL

M11 (Content cleanup), review round 1, blind independent review, 22 November 2026.

- App tested: /home/claude/drumhero/dist/index.html, sha256 8ead92102e93394b81fa5f3b5501a6328266f327f8e9c83069c55f02194eb37b (the same before and after testing; not rebuilt).
- Window sizes: 1280x720, 1440x800 and 1920x1080 for 11.3; 1280x720 for 11.1, 11.2, 11.4 and 11.5. Extra sizes for concerns only: 1024x768, 1366x768, 800x600.
- Browser: Playwright Chromium, one at a time. Every request that was not file:, data: or blob: was refused (0 were attempted). window.open was replaced before the app loaded, so no tutorial link was ever loaded.
- Inputs: a stand-in navigator.requestMIDIAccess, then the app's own "Connect kit" button. Every pad hit was a note-on message [0x99, note, 96] passed to the input's onmidimessage. 170 of 170 hits were delivered at each size in 11.3, and the Library position moved exactly as expected after every hit.

Results: 11.1 FAIL, 11.2 PASS, 11.3 PASS, 11.4 FAIL, 11.5 PASS.

## 11.1 FAIL: rudiments match the PAS sheet

Reading used: the sheet has no time signatures. I read a written quarter note as one beat of the app's 4/4 bar. This is the stricter reading, and it is the one the app itself follows for most rudiments: 16ths at 4 per beat, 32nd rolls at 8 per beat, and #37, #39 and #40 at their exact written values.

How I read the roll notation: slashes are added to the note's beams, so 3 slashes on a quarter or half note, 2 on an 8th and 1 on a 16th all give 32nd notes, played as double strokes starting on the written hand. So the nine stroke roll is a quarter of 8 roll strokes, tied to an accented quarter. A group whose length does not divide the 4/4 bar is simply repeated across bar lines.

Where the sheet shows two sticking rows (#2, 3, 8, 9, 11, 12, 14, 19, 23, 28, 34): each group must match either the upper or the lower row, and the first group must be the upper row. The app always starts on the upper row. In #3 and #23 it plays the lower row on alternate groups, which this reading accepts.

#4 (multiple bounce roll, a half note with Z) cannot be compared step by step. I judged the app's alternating buzz strokes, 16ths with no accents, to be a fair written-out buzz roll and counted it as matching.

What I did: I read every rudiment's notes from the running page (LESSONS, rud1 to rud40). For each I checked every group over the whole chart (4 bars, or 3 bars for #15 and #39):

- position, to 1e-6 beat
- hand
- accent (velocity over 108)
- buzz
- grace notes: one grace by the other hand for a flam, two for a drag

My expected patterns were written independently from the sheet, in rudexp.js. Where the strict check failed, I also tried scaling the whole pattern by a single factor, to see whether only the note values differ.

Numbers:
- 29 of 40 match: 28 exactly (#1, 2, 3, 7–16, 18, 20, 22–25, 27, 29, 31, 32, 34, 35, 37, 39 and 40) and #4 by judgement.
- 11 of 40 have the wrong note values: #5, 6, 17, 19, 21, 26, 28, 30, 33, 36 and 38. In all 11 the sticking, accents and grace notes are right, and the relative durations inside the pattern are right. But the app sets the pattern to the wrong beat grid:
  - #5 Triple Stroke Roll: written as 16th triplets, the app plays 8th triplets.
  - #6 Double Stroke Open Roll: 3 slashes mean 32nds, the app plays 16ths. This also contradicts the builder's own README, which says rolls are played on the 32nd grid. The sheet's 8 sticking letters under a half note do support 16ths, so this one is arguable.
  - #17 and #19: 16ths played as 8th triplets.
  - #21 and #33: plain 8ths played as 8th triplets.
  - #26: 16ths played as 8th triplets.
  - #28: 16th triplets played as 8th triplets.
  - #30 and #36: 8th + 16ths played on a triplet grid.
  - #38 Single Ratamacue: the 16th triplet + 8th is played twice as slow. Compare #39, which the app writes at the exact values.
- On the looser reading (only the durations inside each rudiment have to match), all 40 match. I applied the stricter reading as the brief requires, so 11.1 fails.

40-row comparison. "Note values" says by what factor the app's grid differs from the written one.

| # | Rudiment | Sheet (my reading) | App, first bar (f = flam grace, d = drag graces, > = accent, z = buzz) | Sticking, accents, graces | Note values (quarter = beat) |
|---|---|---|---|---|---|
| 1 | Single Stroke Roll | 16ths RLRL, no accents | R L R L R L R L R L R L R L … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 2 | Single Stroke Four | 16th-triplet RLR + 8th L (group = 1 beat); rows RLRL / LRLR | R L R L R L R L R L R L R L … (beats 0 0.167 0.333 0.5 1 1.167 1.333 1.5 …) | match | match |
| 3 | Single Stroke Seven | 16th sextuplet RLRLRL + quarter R (2 beats); rows R.. / L.. | R L R L R L R L R L R L R L (beats 0 0.167 0.333 0.5 0.667 0.833 1 2 …) | match | match |
| 4 | Multiple Bounce Roll | half note with Z (buzz roll), no sticking | zR zL zR zL zR zL zR zL zR zL zR zL zR zL … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | judged match: alternating buzz 16ths, no accents |
| 5 | Triple Stroke Roll | 16th triplets RRR LLL (6 per beat) | R R R L L L R R R L L L (beats 0 0.333 0.667 1 1.333 1.667 2 2.333 …) | match | MISMATCH: app is slower by x2 (relative values same) |
| 6 | Double Stroke Open Roll | half note, 3 slashes = 32nds, RRLL... | R R L L R R L L R R L L R R … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | MISMATCH: app is slower by x2 (relative values same) |
| 7 | Five Stroke Roll | 8th with 2 slashes (32nds RRLL) + accented 8th R; next group LLRR >L | R R L L >R L L R R >L R R L L … (beats 0 0.125 0.25 0.375 0.5 1 1.125 1.25 …) | match | match |
| 8 | Six Stroke Roll | >R 16th, 8th roll (32nds LLRR), >L 16th; rows R..L / L..R | >R L L R R >L >R L L R R >L >R L … (beats 0 0.25 0.375 0.5 0.625 0.75 1 1.25 …) | match | match |
| 9 | Seven Stroke Roll | dotted-8th roll (32nds RRLLRR) + >L 16th; rows R..L / L..R | R R L L R R >L R R L L R R >L … (beats 0 0.125 0.25 0.375 0.5 0.625 0.75 1 …) | match | match |
| 10 | Nine Stroke Roll | quarter roll (8 x 32nds) + accented quarter R; then L..L | R R L L R R L L >R L L R R L … (beats 0 0.125 0.25 0.375 0.5 0.625 0.75 0.875 …) | match | match |
| 11 | Ten Stroke Roll | quarter roll + >R >L 16ths + 8th rest; rows R..RL / L..LR | R R L L R R L L >R >L R R L L … (beats 0 0.125 0.25 0.375 0.5 0.625 0.75 0.875 …) | match | match |
| 12 | Eleven Stroke Roll | quarter roll + slashed 16th (RR) + >L 16th + 8th rest | R R L L R R L L R R >L R R L … (beats 0 0.125 0.25 0.375 0.5 0.625 0.75 0.875 …) | match | match |
| 13 | Thirteen Stroke Roll | quarter roll + 8th roll (4) + accented 8th R; then L..L | R R L L R R L L R R L L >R L … (beats 0 0.125 0.25 0.375 0.5 0.625 0.75 0.875 …) | match | match |
| 14 | Fifteen Stroke Roll | quarter roll + dotted-8th roll (6) + >L 16th; rows R..L / L..R | R R L L R R L L R R L L R R … (beats 0 0.125 0.25 0.375 0.5 0.625 0.75 0.875 …) | match | match |
| 15 | Seventeen Stroke Roll | half-note roll (16 x 32nds) + accented quarter R (3 beats); then L..L | R R L L R R L L R R L L R R … (beats 0 0.125 0.25 0.375 0.5 0.625 0.75 0.875 …) | match | match |
| 16 | Single Paradiddle | 16ths >RLRR >LRLL | >R L R R >L R L L >R L R R >L R … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 17 | Double Paradiddle | 16ths >RLRLRR >LRLRLL (6 16ths = 1.5 beats) | >R L R L R R >L R L R L L (beats 0 0.333 0.667 1 1.333 1.667 2 2.333 …) | match | MISMATCH: app is slower by x1.3333 (relative values same) |
| 18 | Triple Paradiddle | 16ths >RLRLRLRR >LRLRLRLL | >R L R L R L R R >L R L R L R … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 19 | Single Paradiddle-diddle | 16ths >RLRRLL x2 (1.5 beats each); rows R.. / L.. | >R L R R L L >R L R R L L (beats 0 0.333 0.667 1 1.333 1.667 2 2.333 …) | match | MISMATCH: app is slower by x1.3333 (relative values same) |
| 20 | Flam | quarters lR rL | fR fL fR fL (beats 0 1 2 3) | match | match |
| 21 | Flam Accent | 8ths: fl>R L R, fl>L R L (3 eighths = 1.5 beats) | f>R L R f>L R L f>R L R f>L R L (beats 0 0.333 0.667 1 1.333 1.667 2 2.333 …) | match | MISMATCH: app is faster by x0.6667 (relative values same) |
| 22 | Flam Tap | 16ths fl>R R fl>L L | f>R R f>L L f>R R f>L L f>R R f>L L f>R R … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 23 | Flamacue | 16ths fR >L R L + quarter fR; rows upper / lower | fR >L R L fR fL >R L R fL (beats 0 0.25 0.5 0.75 1 2 2.25 2.5 …) | match | match |
| 24 | Flam Paradiddle | 16ths fl>R L R R, fl>L R L L | f>R L R R f>L R L L f>R L R R f>L R … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 25 | Single Flammed Mill | 16ths fl>R R L R, fl>L L R L | f>R R L R f>L L R L f>R R L R f>L L … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 26 | Flam Paradiddle-diddle | 16ths fl>R L R R L L, fl>L R L L R R (1.5 beats each) | f>R L R R L L f>L R L L R R (beats 0 0.333 0.667 1 1.333 1.667 2 2.333 …) | match | MISMATCH: app is slower by x1.3333 (relative values same) |
| 27 | Pataflafla | 16ths fl>R L R fl>L (both groups) | f>R L R f>L f>R L R f>L f>R L R f>L f>R L … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 28 | Swiss Army Triplet | 16th triplets fl>R R L (group = 8th); rows R/L | f>R R L f>R R L f>R R L f>R R L (beats 0 0.333 0.667 1 1.333 1.667 2 2.333 …) | match | MISMATCH: app is slower by x2 (relative values same) |
| 29 | Inverted Flam Tap | 16ths fl>R L fl>L R | f>R L f>L R f>R L f>L R f>R L f>L R f>R L … (beats 0 0.25 0.5 0.75 1 1.25 1.5 1.75 …) | match | match |
| 30 | Flam Drag | 8th fl>R, 16ths L L, 8th R (1.5 beats); then fl>L R R L | f>R L L R f>L R R L f>R L L R f>L R … (beats 0 0.333 0.5 0.667 1 1.333 1.5 1.667 …) | match | MISMATCH: app is faster by x0.6667 (relative values same) |
| 31 | Drag | quarters llR rrL | dR dL dR dL (beats 0 1 2 3) | match | match |
| 32 | Single Drag Tap | 8ths llR >L, rrL >R | dR >L dL >R dR >L dL >R (beats 0 0.5 1 1.5 2 2.5 3 3.5) | match | match |
| 33 | Double Drag Tap | 8ths llR llR >L, rrL rrL >R (1.5 beats each) | dR dR >L dL dL >R dR dR >L dL dL >R (beats 0 0.333 0.667 1 1.333 1.667 2 2.333 …) | match | MISMATCH: app is faster by x0.6667 (relative values same) |
| 34 | Lesson 25 | 16ths llR L + 8th >R (1 beat); rows upper / lower | dR L >R dR L >R dR L >R dR L >R (beats 0 0.25 0.5 1 1.25 1.5 2 2.25 …) | match | match |
| 35 | Single Dragadiddle | 16ths: >R(32nd pair RR) L R R, >L(LL) R L L | >R R L R R >L L R L L >R R L R … (beats 0 0.125 0.25 0.5 0.75 1 1.125 1.25 …) | match | match |
| 36 | Drag Paradiddle #1 | 8th >R + 16ths llR L R R (1.5 beats); then L.. | >R dR L R R >L dL R L L (beats 0 0.667 1 1.333 1.667 2 2.667 3 …) | match | MISMATCH: app is slower by x1.3333 (relative values same) |
| 37 | Drag Paradiddle #2 | 8th >R, 8th llR, 16ths llR L R R (2 beats); then L.. | >R dR dR L R R >L dL dL R L L (beats 0 0.5 1 1.25 1.5 1.75 2 2.5 …) | match | match |
| 38 | Single Ratamacue | 16th-triplet llR L R + 8th >L (1 beat); then rrL.. | dR L R >L dL R L >R (beats 0 0.333 0.667 1 2 2.333 2.667 3) | match | MISMATCH: app is slower by x2 (relative values same) |
| 39 | Double Ratamacue | 8th llR + 16th-triplet llR L R + 8th >L (1.5 beats); then rrL.. | dR dR L R >L dL dL R L >R dR dR L R (beats 0 0.5 0.667 0.833 1 1.5 2 2.167 …) | match | match |
| 40 | Triple Ratamacue | 8ths llR llR + 16th-triplet llR L R + 8th >L (2 beats); then rrL.. | dR dR dR L R >L dL dL dL R L >R (beats 0 0.5 1 1.167 1.333 1.5 2 2.5 …) | match | match |

## 11.2 PASS: every built-in chart has exactly one tip of 12 words or fewer

Reading used: "built-in chart" means every chart the app ships in its Library, which is LESSONS (83 charts: 43 lessons and 40 rudiments). "Exactly one tip" means a single string in `chart.tip`, with no second tip-like field, and the Info panel shows that one text. Words are white-space separated.

What I did:
- Read every chart's `tip` from the page and counted its words.
- Checked each chart for any other tip, hint or blurb field.
- Opened the Info panel of all 83 charts with the Crash 1 pad and compared the shown paragraph with `chart.tip`.

Numbers:
- 83 of 83 charts have one string tip. Word counts: 4 (1 chart), 5 (2), 6 (1), 8 (1), 9 (3), 10 (6), 11 (58), 12 (11). The longest is 12 words.
- 0 charts have another tip field.
- 83 of 83 Info panels show exactly `chart.tip`.
- Note: all 40 rudiments share the same tip ("Sticking is on each note. Only rhythm and accents are scored.").

## 11.3 PASS: every title 28 characters or fewer, fitting its row without wrapping

Reading used:
- Every title in the Library: built-in, and worship pack after loading the pack with setInputFiles('#packDir', ...).
- At each of the three sizes, with each title in the focused row (1.8 rem) and every other title seen in an unfocused row.
- "Fits without wrapping" means the title's text spans exactly one line box (Range.getClientRects, distinct tops). It also means the shown text is the whole title (not cut by clipWords), it is not clipped (scrollWidth and scrollHeight are no larger than the client size), and it lies inside its row.

What I did: I reached every song row with pad hits only:
- Crash 1 on Home opens the Library.
- Tom 2 moves down, Snare opens, Tom 3 goes back.
- I measured at every song.

Numbers, the same at all three sizes:
- 133 titles checked: 83 built-in and 50 pack.
- 0 problems.
- The longest title is 28 characters ("Chorus groove, straight 8ths").
- Focused title font: 28.8 px at 1280, 32.4 px at 1440, 43.2 px at 1920.
- 170 pad hits sent, 170 MIDI note-ons delivered.
- No page errors.

I repeated the check with a six-word message strip showing, at 1280x720 and 1920x1080: 0 wraps. The 3 pack titles longer than 28 characters are shortened by the app on import, cut at a word and ending in "…".

## 11.4 FAIL: every tutorial link opens a video whose title and channel match what the game shows

Reading used: the stricter literal reading. Every link the game shows must open a video, and that video's oEmbed title and author must equal the title and channel text shown in the Info panel, character for character.

What I did:
- Opened the Info panel with the Crash 1 pad for all 83 built-in charts and all 9 built-in categories (92 panels).
- Read every link line and selected each one with the Snare pad: 230 selections. window.open recorded the URL instead of loading it, and every recorded URL equalled the link's href.
- Fetched YouTube oEmbed once for each YouTube URL (19 reads, and nothing else on the network).

Numbers:
- 20 distinct links are shown.
- 19 are YouTube videos. All 19 match exactly in title and channel, including the "⚡️" (U+26A1 U+FE0F) title and the 12-word "Drum Training- …" title. No title is cut.
- 1 is not a video: https://www.pas.org/resources/rudiments ("International Drum Rudiments", "Percussive Arts Society"). It is shown on all 40 rudiment charts and on the 4 rudiment categories.

So the test as written fails: that link does not open a video. I note that frozen test 2.7 requires every link of version 2 to be kept, and this link is one of them. As the tests stand, 11.4 and 2.7 cannot both pass while this link is shown. That is a conflict in the plan for the user to settle, not something this review can soften.

## 11.5 PASS: built-in charts build with no errors and survive MIDI export and re-import

Reading used:
- "Build" means all 83 charts are built when the page loads, with no page or console errors. Each chart must have at least one note, every note's position inside the chart, a known pad, velocity 1–127, notes sorted, and a first section at bar 0. openReady(id) must not throw.
- "Export" is the app's own chartToMidi. The app has no player-facing "Save MIDI" for built-in charts (only for My songs, as in version 2), so I called chartToMidi in the page.
- "Re-import" is the app's own MIDI import, the #midiFile input.

What I did:
- Exported all 83 charts and read every file with my own MIDI parser. I checked the header, one track, an end-of-track event, channel 10, note count, time signature, the single tempo, the section markers with their names and bar positions, the dh:end length marker, and each main note's tick, note number and velocity.
- Imported each file through #midiFile and compared, note by note: position, pad, articulation, velocity, hand (sticking), grace flag and lead, plus note order, sections, bars, time signature, tempo, pulses, and that no tempo map appeared.
- Then clicked the imported song's own "Save MIDI" button (Settings, My songs) for all 83 and compared each download byte for byte with the first export.

Numbers:
- Build: 83 of 83 fine, 0 page errors.
- Round trip: 83 of 83 identical (8,345 notes, 3,706 cue texts). 0 differences.
- 83 of 83 "Save MIDI" downloads are byte-identical to the first export. Every tenth click needed a retry before Chrome delivered the download, which looks like browser rate-limiting, not the app.
- Reading the files myself found one thing, see the first concern below. It does not affect the round trip.

## Concerns outside the tests

1. **A grace note on the first beat lands at tick 0 in exported MIDI.** In an exported flam or drag rudiment (#20–34, 38–40), the grace note(s) of the very first note are written at tick 0, the same tick as the main note, because the lead is clamped at 0. Another program would play that first flam or drag as a single doubled hit. The app reads the lead back from its cue, so the round trip is unaffected.
2. **No player-facing MIDI export for built-in charts.** "Save MIDI" exists only for My songs, as in version 2. A player cannot export a lesson or rudiment without copying it first.
3. **Titles wrap below 1280 wide.** At 1024x768, 77 of 133 titles wrap in the focused row; at 800x600 all 133 do. 1366x768 is fine. These sizes are outside the plan's three window sizes.
4. **The rudiment tempos depend on the grid choice.** Because of the 11.1 grid mismatch, the BPM shown for #5, 17, 19, 21, 26, 28, 30, 33, 36 and 38 does not mean what a drummer reading the sheet would expect. For example, Single Ratamacue at 70 BPM plays at half the speed of the written figure.
5. **All 40 rudiments share one generic tip.** It satisfies 11.2 but gives no rudiment-specific help.
6. **The built-in song-builder fills have no tip.** The six built-in fills (FILLS) are chart objects but are not in the Library. I did not count them as built-in charts for 11.2; if they count, 11.2 would fail for them.
7. **The README's 11.4 note** compares titles with its own fixture file. The live oEmbed answers agree with the app today, 22 November 2026.
8. I did not exercise reloads or persistent profiles; no test here depended on stored data. No browser profile folder was made. The pack was read in place into throwaway contexts only, and nothing of its note data was written; only counts and the built-in longest title appear in my output.

## Scripts

All are in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M11-r1/. Run with node from that folder, one at a time.

| Script | What it does | Time |
|---|---|---|
| common.js | Browser setup: outside requests refused, simulated MIDI kit, connected through the "Connect kit" button, pad helper | — |
| rudexp.js | My reading of the PAS sheet, as expected patterns | — |
| t1-rudiments-tips.js | 11.1 and 11.2; writes out/builtins.json and out/rudiments.json | about 5 s |
| table.js | Prints the 40-row table from out/rudiments.json | — |
| t2-titles.js | 11.3, all three sizes, by pad hits; loads the pack from its staged folder in place | about 2 min |
| t2b-extra-sizes.js | Extra sizes and the message strip, for concerns only | — |
| t3-links.js | 11.4, Info panels by pad, link selection; compares with oembed.json (the 19 oEmbed answers, fetched 22 November 2026) | about 3 min |
| t4-midi.js | 11.5; exported files in out/midi/, built-in charts only; log in out/t4.log | about 2 min |

The PAS sheet images I compared against are pas-1.png, pas-2.png and the c*.png crops.
