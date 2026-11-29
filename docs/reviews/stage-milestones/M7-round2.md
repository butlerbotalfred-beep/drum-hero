VERDICT: FAIL

M7 (Results) fails on test 7.3 only, under the stricter reading. Tests 7.1, 7.2, 7.4, 7.5, 7.6 and 7.7 pass. If the owner accepts the narrower reading of 7.3 described below, every test passes.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `7b75dc115403e79ba8f67b6bf675107d029ad597c27ae2041249590b950e22f4` (not rebuilt, not changed).
- Window sizes: 1280 by 720, 1440 by 800 and 1920 by 1080.
- How hits were sent: my own stand-in for `navigator.requestMIDIAccess`, added before the page loads, then the app's own Connect button. Every hit is a note-on (0x99) handed to the input's `onmidimessage`. My harness counts each message and whether the app's handler received it: every run showed sent = note-on = received (for example 33/33/33 on a 32-note rudiment plus the Snare hit that starts it, 476/476/476 on the longest lesson).
- The browser refused every request that was not the local file. None was attempted. No page errors in any run.

## Tests

### 7.1 Results show stars, score, accuracy, best streak and a new-best flag, in 60 words or fewer: PASS

Reading: all five things are visible on arrival, without any input, and the whole window (the screen, its legend and any message strip) holds 60 words or fewer. The details view (7.6) is a different state and is not held to 60 words.

What I did: played Four on the floor with half the Chorus left out, then the same again, then a clean retry, then a worse run, at each of the three sizes. Read the screen from the DOM only.

Observed, the same at all three sizes:
- Stars `★★☆☆☆`, score `19,000`, tiles `78% Accuracy`, `100% Volume`, `57 Streak`. Accuracy matched my own count (76 of 97 notes hit).
- New best: shown on the first run, not shown on an identical second run, shown on a better retry, not shown on a worse run after it.
- Words on screen: 38 to 46 across about 40 results. The fullest case I could build (hand-made song with a 15-word title, a long section name in the sentence, four actions, New best, every menu pad with a two-word name, and a six-word message strip) was 52 words in the whole window.
- Nothing clipped and no scrolling at any size.

Two things to know: the tile is labelled "Streak", not "Best streak" (the number is the best streak). The flag follows the percentage (accuracy weighted by volume), not the points shown, so a run with more points but the same percentage gets no flag.

### 7.2 One coaching sentence of 14 words or fewer names the biggest measured problem: PASS

Reading: exactly one sentence is shown on every result, 14 words or fewer, and it names the kind of fault with the largest count of notes in that run. "Biggest" is the app's count-based measure.

Observed: one sentence on every result, 6 to 14 words. Longest seen: "Wrong sound on 16 of 16 notes: play the cross-stick, open hi-hat or bell." (14). Others seen, with numbers that matched what I scripted:
- "Rushing: 13 of 26 hits early, by about 55 ms, so lay back." when 13 notes were early and 6 missed.
- "Snare: 16 of 32 notes missed." when 16 were missed and 4 early.
- "Missed 28 of 82 notes, spread over the kit." (every third note of a four-drum song).
- "Grace notes: 0 of 16 caught, so add the soft note before each."
- "12 extra hits: play only the notes written."
- "Too soft on Hi-hat pedal: 3 of 16 hits at 20, aim 78." (13 words, the longest drum name).
- "Most misses in Part number 8 with…: 6 of 8 notes." (section name cut to four words).
- A clean run reads "Nothing to fix: every note in time and at the right volume."

### 7.3 Five scripted performances each produce the right coaching sentence: FAIL

Reading used (stricter): a performance scripted the way the plan's note says (most notes as written, a share much louder or softer, Strict, no level learnt beforehand) must get the matching sentence whatever the size of that share, as long as most notes are as written. Under the narrower reading (the five performances with a share of one in five, the builder's own example) this test passes.

What passed, at 1280 by 720:

| Script | Sentence shown |
|---|---|
| Every note 50 ms early | Rushing: 32 of 32 hits early, by about 50 ms, so lay back. |
| Every third note 60 ms early | Rushing: 11 of 32 hits early, by about 60 ms, so lay back. |
| Every note 50 ms late | Dragging: 32 of 32 hits late, by about 50 ms, so push on. |
| Every third note 60 ms late | Dragging: 11 of 32 hits late, by about 60 ms, so push on. |
| Perform mode, every note 55 ms late | Dragging: 32 of 32 hits late, by about 55 ms, so push on. |
| Every fifth note at 127 (one drum) | Too loud on Snare: 5 of 32 hits at 127, aim 81. |
| Every fifth, and every fourth, hi-hat at 127 | Too loud on Hi-hat: 12 of 62 hits at 127, aim 96. / 14 of 62 |
| Every fifth note at 20 (one drum) | Too soft on Snare: 6 of 32 hits at 20, aim 76. |
| Every fifth, and every fourth, hi-hat at 20 | Too soft on Hi-hat: 12 of 62 hits at 20, aim 79. / 14 of 62 |
| Half the Chorus left out | Most misses in Chorus: 21 of 41 notes. |
| All of "Kick 3" left out (four sections) | Most misses in Kick 3: 28 of 28 notes. |

(The "5 of 32" too-loud count is right: one of my six loud hits fell on an accent written at 118.)

What failed: with the share at one note in three, still Strict and still from an empty level, the sentence names the opposite fault.

| Script (all other notes exactly as written) | Sentence shown | Counts |
|---|---|---|
| Every third snare note at 20 (2. Single Stroke Four) | Too loud on Snare: 16 of 32 hits at 87, aim 66. | 16 loud, 9 soft |
| Every third hi-hat note at 20 (Chorus groove) | Too loud on Hi-hat: 38 of 62 hits at 90, aim 67. | 38 loud, 19 soft |
| Every third hi-hat note at 127 (Whisper groove, written 38 to 50) | Too soft on Hi-hat: 40 of 64 hits at 38, aim 67. | 20 loud, 40 soft |
| Every other snare note at 20 (Chorus groove) | Too loud on Snare: 6 of 16 hits at 118, aim 69. | 6 loud, 6 soft |

Why: with no level learnt, the app takes the player's level from the average of the song so far. A third of the hits far off pulls that average so far that the notes played exactly as written fall outside the Strict tolerance on the other side, and they outnumber the bad ones. Every third hi-hat at 127 on Chorus groove (written 90) still read correctly, because 127 is only 37 above.

With a level already learnt it is right: after one clean run of the same song, the every-third-at-20 script gave "Too soft on Hi-hat: 20 of 62 hits at 20, aim 90." So this bites on a drum's first song, or after the level has been cleared, which is exactly the condition the plan's note sets for the scripted test.

### 7.4 The actions are Retry, Next and Library, and all work with pads: PASS

Reading: on a result with no weak section the actions are exactly those three, in that order; each can be reached and pressed with pad hits alone and does what its name says.

Observed at all three sizes (27 of 27 checks at each):
- Actions `Retry, Next, Library`, Retry focused on arrival. With a weak section a fourth, `Practice`, is added.
- Tom 2 and Tom 1 move the focus and wrap: Next, Library, Practice, Retry, then Tom 1 back to Practice.
- Snare on Retry starts the same song with the same range and tempo (153 BPM, bars 0 to 8, once). It also works while the details are showing.
- Snare on Next opens Ready on the next song of the category (2. Single Stroke Four to 3. Single Stroke Seven). On the last song of a category it goes round to the first.
- Snare on Library opens the Library with the focus on the song just played.
- Tom 3 goes back to Ready.

Also run once with pads only from Home (Library, Rudiments, Rolls, song, Play, then Retry, Next, Library, Back): 9 of 9. A Snare stroke in the first second after the song ended did not press Retry. Next works from a hand-made song (to the next of My songs) and from a worship pack song (to another pack song).

### 7.5 When a section scores under 80%, a fourth action opens Ready on that section with loop on and tempo at 85%: PASS

Reading: "scores" is the section's own result (accuracy weighted by volume), under 80 on the unrounded figure. "Tempo at 85%" is 85% of the song's own tempo, to the nearest tempo the app can hold. I also pressed Play to check the run really is that section, looped, at that tempo.

Observed:
- Four on the floor, Chorus at 49%: Practice by pad opens Ready reading `Section Chorus`, `Tempo 100 BPM · 85%`, `Loop 4 times`, `Mode Practice`. Snare on Play then ran bars 4 to 8, four passes, 100 BPM (118 × 0.85 = 100.3). Same at all three sizes.
- Boundary, hand-made song with ten notes a section: 8 of 10 (exactly 80%) gives three actions; 7 of 10 gives Practice.
- Two weak sections (70% and 40%): Practice opens the lower one.
- After a Perform run: Ready opens in Practice mode on the section, loop 4, 85%.
- After a run of one section only, under 80%: Practice is offered for that section.
- One-section songs (a rudiment at 75%, a pack song at 67%): Practice opens Ready on the whole song, loop 4, 85% (68 of 80 BPM, 69 of 81 BPM).
- Other tempos: 240 BPM gives 204; 92.5 BPM gives 78.6; 25 BPM gives 21.3; 200 BPM gives 170. All read "85%".

### 7.6 The per-drum and per-section breakdown is one input away and hidden by default: PASS

Reading: hidden on every arrival at Results, including after it was opened on the result before; one pad hit (Crash 1) shows it; it lists every drum played and every section, fully in view.

Observed:
- Hidden on arrival in every run, including the retry started while it was open.
- One Crash 1 hit shows it; a second hides it. It takes the place of the stars, score and tiles; the actions stay.
- Four on the floor: Kick 24/32, Hi-hat 40/48, Crash 1 0/1, Snare 12/16, each with volume "yours / aim" and timing; Verse 100% hit, Chorus 49% hit, each with volume.
- Sunday run-through (10 sections, 5 drums): all 5 drum rows and 10 section rows, nothing clipped, no scrolling, at all three sizes.
- Hand-made song with 8 drums and 12 sections: all listed and in view at all three sizes.

A song with a single section shows no section list (its figures would repeat the Accuracy and Volume tiles). I did not count that against the test. All 50 pack charts have a single section.

### 7.7 The run is logged with the same fields as v2: PASS

Reading: the entry appended to the practice log has the same field names, in the same order, with the same types, as the old version writes, under the same storage key; and for the same playing the values agree.

What I did: ran the old version (baseline/v2/index.html) and the new app through the same five performances and compared the last log entry of each.

Observed, in all five (whole song with volume on; whole song with volume off and every fourth note missed; one section; one section looped twice; a two-section song with every third note missed):
- Fields in both: `id, title, d, bpm, native, pct, dyn, eff, stars, off, whole, range, dur, secs`, with `secs` a list of `{ name, eff }`. `dyn` is null with volume off in both.
- Every value identical apart from the date. For example the last case in both: pct 67, dyn 100, eff 67, stars 2, whole true, range "all", dur 16, secs Verse 68 and Chorus 66.
- Stored under `drumhero.log.v1`, as in v2.
- A Perform run and a pack song run are logged with the same fields. A run that is quit adds no entry.
- The log was intact after a reload (storage marker present on the first reload).

## Concerns outside the tests

1. First-song volume advice can point the wrong way (the 7.3 finding). A new player, or one whose level was cleared, who plays about a third or more of a drum's notes far off is told the opposite fault, with an aim that is neither the written level nor theirs.
2. A single fixed velocity can still read as too soft. Every note at 25 on a rudiment with accents written at 118 gave "Too soft on Snare: 7 of 32 hits at 25, aim 59." Every note at 127 gave "Nothing to fix". This follows the builder's stated rule (flat accents still show) but does not match the plan note's plain statement that a fixed velocity is neither.
3. One song at a very different level upsets the next. After the fixed-25 run, a run played exactly as written read "Too loud on Snare: 32 of 32 hits at 87, aim 29", 0% volume and two stars. The README lists this as a known limit.
4. With more than ten sections the breakdown cuts section names to two words and drops the volume figure. My twelve sections all read "Part number…". The smallest text there was 13.6 px at 1280 by 720.
5. The coaching sentence counts notes, so a small widespread fault outranks a concentrated one. On Sunday run-through with half the Bridge missed (22 notes) and one Chorus rushed (53 hits), the sentence was "Rushing: 53 of 475 hits early…" while the breakdown said "Weakest section: Bridge". Practice still offered the Bridge.
6. From reading the source, not from a run: Practice saves loop 4 as the remembered loop for all songs and 85% as that song's remembered tempo, so later visits to Ready start from those. Timing counts only hits more than 35 ms off, so a steady 30 ms early gets "Nothing to fix".
7. Unplugging the kit while on Results shows no message. The keyboard still works.
8. Not tested: a chart with only grace notes, a locale that writes thousands with a space, an imported MIDI file (hand-made charts were added through the app's own add-chart function, not the file chooser), the Setlist and Warm-up routes into Next.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r2/ . Run from any directory with `node <path>`; one at a time.

| File | What it does | Run |
|---|---|---|
| lib.js | Harness: simulated MIDI kit, blocked network, DOM readers, `perform` | used by the others |
| t73.js | Coaching sentences, 34 scripted cases | `node t73.js` or `node t73.js rush-all,hh-soft-3` (about 12 s a case) |
| t74.js | 7.1, 7.4, 7.5, 7.6 at one size | `node t74.js 1280 720` (also 1440 800, 1920 1080; about 2.5 minutes each) |
| t77.js | Log entry against the old version | `node t77.js`; `node t77.js tail` for Perform, quit and reload only |
| tedge.js | Hand-made songs, long names, 80% boundary, tempos, two inputs, unplug | `node tedge.js long`, `bound`, `tempo`, `dev` |
| tflow.js | Pads only from Home; worship pack song (read in place) | `node tflow.js flow`, `node tflow.js pack` |
| tsong.js | Breakdown of the 10-section song at three sizes | `node tsong.js` |

Outputs are the `out-*.json` files and `shot-*.png` screenshots in the same folder.

Mistakes in my own checks, so the raw outputs are not misread:
- t73 `loud-snare-multi` fails because that snare is written at 118, so 127 is not too loud.
- t73 `drag-perform` fails because it inherited the level learnt by the fixed-25 case before it (concern 3); `drag-perform2` is the clean rerun.
- tedge `long` marks the three breakdown rows FAIL because I expected a Ride row and my chart has no ride notes; all 8 drums and 12 sections were listed and in view.
- The first tedge run used a wrong note grid for the hand-made charts; the `long` and `bound` parts were rerun after the fix, and the `tempo` and `dev` results come from the first run, where those checks were unaffected.
- The first t77 run stopped at the quit check because my script hit Snare inside the one-second pad pause; the `tail` rerun covers it.
