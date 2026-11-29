VERDICT: FAIL

M12 (Career path and warm-up) fails on 12.5, and on 12.2 under the literal reading of its wording. 12.1, 12.3, 12.4 and 12.6 pass.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `6e2fe8f200f2e3dd6769738edfbf4929a00f2bd4cc1f16150ba9183752d598fa` (same at the start and the end of the review; not rebuilt).
- Window sizes used: 1280 by 720, 1440 by 800, 1920 by 1080 (12.1 at all three; the played runs at 1280 by 720 and 1440 by 800; 12.6 asked again at 1920 by 1080 and 1440 by 800).
- How it was driven: my own stand-in for `navigator.requestMIDIAccess`, added before the page loads, then the app's "Connect kit" button. Every menu input and every drum note was a note-on message (0x99) given to the input's `onmidimessage`. Outside requests were refused by the browser context (none were attempted) and `window.open` was replaced. No page errors or console errors in any run.
- Where I used the app's insides, it is said in the entry (reading `pathTiers()`, `warmupSet()`, `game`; opening Ready on a chosen chart with `openReady` as set-up; jumping to warm-up item 3 with `openWarm` in two timing runs).

## Tests

### 12.1 A path of 8 tiers orders charts by difficulty and mixes grooves, rudiments and pack loops — PASS

Reading used: there are exactly 8 tiers; along the whole path the difficulty dots (1 to 5) never go down; every tier holds each kind that exists (grooves and rudiments without the pack; grooves, rudiments and pack loops with it). I did not require the finer difficulty points to rise inside one dot level, because the kinds take turns there.

What I did: walked Settings, Path by pads (Tom 1 from Home to Settings, Tom 2 to Path, Snare, then into each tier and down every chart row), at the three window sizes, without the pack and with it loaded (six walks). Read the rows from the page. Worked out each chart's difficulty with my own code from the published formula and compared.

Observed:
- Without the pack: 83 charts, tiers of 10, 11, 10, 11, 10, 10, 11, 10. Dot ranges per tier 1-2, 2-2, 2-3, 3-3, 3-3, 3-4, 4-5, 5-5; never down. Grooves/rudiments per tier: 5/5, 6/5, 8/2, 5/6, 5/5, 4/6, 4/7, 6/4.
- With the pack: 133 charts, tiers of 17, 16, 17, 17, 16, 17, 16, 17. Dot ranges 1-2, 2-2, 2-3, 3-3, 3-3, 3-4, 4-4, 5-5; never down. Grooves/rudiments/pack loops per tier: 5/5/7, 5/5/6, 10/3/4, 5/6/6, 4/6/6, 6/6/5, 1/5/10, 7/4/6.
- My difficulty level agreed with the app's for all 133 charts (0 mismatches). Every chart is in the path exactly once. The rows on screen are in the same order as `pathTiers()`.
- Every tier row and every chart row took the one focus mark and was inside the window when focused, at all three sizes; no page overflow.
- Notes: the longest run of one kind in a row is 8 charts without the pack (grooves, across tiers 2 and 3) and 6 with it. Tier 7 with the pack has one groove. "Pack loop" covers every pack chart, fills and builds included. Two pack charts have the same title (same file name in two folders) and read identically in the path list.

### 12.2 A tier opens when 4 of the charts in the tier before it have 3 stars or more, and Settings can open all tiers — FAIL (literal reading); the usual course passes

Reading used: the stricter, literal one. Tier N is open whenever 4 charts of tier N-1 have 3 stars or more, and not before. The app adds a condition the wording does not have: the tier before must itself be open (README: "A tier is open when the tier before it is open and 4 of that tier's charts have 3 stars").

What passed, by real play (1440 by 800, persistent profile; charts opened with Continue and played by MIDI):
- Fresh: Tier 1 Open, tiers 2 to 8 Locked. Selecting a chart in tier 2 stays in Settings with "Tier 2 is locked. Get 3 stars on 4 charts of tier 1."
- After three charts at 5 stars: "Tier 1 Open · 3 of 10", tier 2 Locked.
- Fourth chart at 2 stars (75%): still 3 of 10, tier 2 still locked.
- Fourth chart again at exactly 3 stars (88%): "Tier 1 Open · 4 of 10", "Tier 2 Open · 0 of 11", tier 3 Locked. A tier 2 chart now opens Ready; Back returns to Settings. Tier 3 chart: "Tier 3 is locked. Get 3 stars on 4 charts of tier 2."
- Runs of one section do not count (six written log entries with `whole: false` at 100%: tier 2 stays locked, 0 stars). This matches the stars the Library shows.
- Open all tiers: Snare on the row switches it On; all eight rows read Open; a tier 8 chart opens Ready; `prefs.allTiers` is true in storage and all eight are still Open after a reload; switching it Off locks tiers 3 to 8 again.

What fails: I opened four tier 2 charts outside the path (set-up with `openReady`, which is what the Library does; locking does not apply there) and played each by MIDI to 5 stars, with nothing played in tier 1. Settings, Path then shows "Tier 1 Open · 0 of 10", "Tier 2 Locked · 4 of 11", "Tier 3 Locked · 0 of 10". Selecting a tier 3 chart gives "Tier 3 is locked. Get 3 stars on 4 charts of tier 2." although 4 charts of tier 2 have 5 stars. The same screen carries the note "A tier opens with 4 charts at 3 stars in the tier before.", which is not what the screen is doing in that state. Same result from a written log with 5 of tier 2 and 3 of tier 1 done. Home reads "Tier 1/8".

If the plan's owner means tiers to open strictly in a chain, this test passes as built and only the on-screen sentence and the locked message need to say so. As worded, it fails.

### 12.3 Continue on Home starts the next unfinished chart in the path — PASS

Reading used: "starts" is opening the chart on Ready with Play focused (every song in this app starts through Ready; one more Snare begins the count-in). "Unfinished" is the builder's definition: fewer than 3 stars on a whole run, among the open tiers, in path order. I accept that because 3 stars is what the path itself counts.

Observed by real play (Continue selected with Snare each time):
- Fresh: Home shows "Washy chorus on the…"; Continue opens "Washy chorus on the crash" (path chart 1).
- After each 5-star run Continue moved on: "2. Single Stroke Four", "Basic 3/4", "20. Flam".
- "20. Flam" at 2 stars: Continue stays on "20. Flam". At 3 stars: moves to "31. Drag" (path chart 5).
Observed from written logs, read on Home and opened by pad:
- Charts 1 and 3 done: Continue is chart 2. All ten of tier 1 done: chart 11, the first of tier 2. Five of tier 2 and three of tier 1 done: chart 4 ("20. Flam"), the first unfinished in the open tier.
- Every chart at 3 stars: the first chart under 5 stars (chart 1). Every chart at 5 stars: chart 1.
- With the pack loaded: with the first n path charts at 3 stars, for 37 values of n from 0 to 133, Continue showed and opened chart n+1 every time (0 wrong), including three pack fills, each opening Ready.

### 12.4 Total stars and tier progress are shown on Home and survive a reload — PASS

Reading used: Home itself shows a total-star figure and the player's place in the tiers, and both read the same after a page reload and after the browser is closed and opened again.

Observed (Continue tile): "Tier N/8", four dots, "★total".
- Real play: ★0, 0 dots lit; then ★5 and 1 lit; ★10 and 2; ★15 and 3; ★17 after the 2-star run (3 lit); ★18 and "Tier 2/8" with 0 lit after the fourth chart reached 3 stars.
- Reload (storage marker present on the first try): identical ("31. Drag", Tier 2/8, 0 lit, ★18). Browser closed and reopened on the same profile: identical.
- Open all tiers does not change the Home figures (still Tier 2/8).
- Total stars count own songs: two own songs at 5 and 4 stars plus one built-in at 3 read ★12.
- Home was 28 to 30 words (limit 40). The dots are 66 by 13 px at 1280 by 720 and 74 by 14 at 1440 by 800, inside the window.
- Note: with everything done Home reads "Tier 8/8" with 4 dots lit; the dots are capped at 4.

### 12.5 Warm-up builds a five-minute set of one rudiment, one groove and the weakest recent section — FAIL

Reading used: the three items, played through with their count-ins, last 300 seconds give or take a small margin, whichever chart the weakest recent section comes from, the player's own songs and pack charts included. I took the builder's own stated bound (never off by more than 22.5 seconds, except a song with a bar longer than 45 seconds) as the widest margin I would allow.

What passed:
- A whole warm-up from an empty log, played through by pads at 1280 by 720 with the pack loaded (Home, Warm-up, Snare; Play; then Tom 2 to Next and Snare after each item). Ready read "Warm-up 1 of 3", "2 of 3", "3 of 3". Items: "1. Single Stroke Roll" 90 BPM, 9 passes, 100.2 s; "Washy chorus on the crash" 74 BPM, 4 passes, 108.6 s; the same chart at 63 BPM (85%), 3 passes, 96.8 s. Sum of the three play times, from the Play hit to Results: 305.6 s. From the first Play hit to the last Results, menus between included: 309.1 s. The third Next went Home. The remembered tempo, section, loop and mode were unchanged afterwards. Web Audio activity I counted during the set: 1,348 oscillator starts and 1,192 buffer starts, context running.
- The weakest-section rule behaves as defined (written logs with the real section names, each asked three times through the UI): the lowest section of a four-section chart is picked by its place; a lower score older than the last 20 runs is ignored; a later, better score of the same section replaces the earlier one; on a tie the later run wins; a chart with one section counts as that section. Two sections with one name in an own song are told apart (place 2 picked, not place 0).
- Every section of every built-in chart (130 cases) and every pack chart that is not a fill (46 cases) taken as the weak one: 297.9 to 302.4 s, using the app's own run builder for the length.
- A 150-bar own song: plays "First 15 bars", set 299 s. A 20 BPM import: 302 s. A 12/8 import at 22.67 BPM: 303 s.

What fails:
1. **A pack fill as the weakest section: the set is over ten minutes.** With the pack loaded I played a one-bar pack fill by MIDI with every second note left out (1 star, 50%). Warm-up then planned: rudiment 111.0 s, a pack loop 101.9 s, the fill at 69 BPM with 24 passes, planned 87.0 s, total 299.9 s. I played items 1 and 2 through by pads (112.5 s and 103.4 s) and started item 3. A fill plays in its five-bar setting, so each pass took 17.4 s on the app's own pass readout ("2/24" at 21.2 s, "3/24" at 38.6 s, "4/24" at 56.0 s), not the 3.5 s planned. Item 3 is 421 s (the engine's own figure 421.2 s) and the whole set about 637 s. The plan counts one bar a pass; the run plays five. All four fills of the pack give the same.
2. **An imported MIDI file with a tempo change: the set is six minutes.** My file "Tempo map" is 4 bars at 120 BPM then 8 bars at 60 BPM, with a marker on each part. Imported through Settings, My songs; played by MIDI with the slow part missed. Warm-up planned item 3 (the slow part, 3 passes) at 58.8 s; really played by pads it took 119.2 s. Set: 109.3 + 133.0 + 119.2 = 361.5 s. The plan uses the song's first tempo for every bar. (Item 3 was reached with `openWarm` to save playing items 1 and 2 again.)
3. **A short, fast section: the set is short.** My 3/4 import at 240 BPM with one-bar sections, played with one of them missed: item 3 is 32 passes (the most allowed), 30.7 s really played, set 273 s, 27 seconds short. A hand-made 4/4 chart at 200 BPM with a one-bar "Fill" section: 288.9 s.
4. As the README says, a song with a bar longer than 45 seconds is over too: my 4 BPM import gives 310 s.

Cases 1 and 2 are outside the builder's own stated bound, and case 1 needs nothing but the pack.

### 12.6 Given the same practice log, Warm-up always picks the same set — PASS

Reading used: with one stored log, pressing Warm-up gives the same three items, sections, tempos and pass counts every time, whatever the clock, chance, the window size, a reload, or the other settings are.

What I did: wrote 15 different logs into storage (empty; one chart with a weak section; 21 runs with an old weak one; ties; own songs with repeated section names, with and without stored places; a section-only run; a run of a song that no longer exists; all 40 rudiments played; a rudiment only), reloaded with the marker guard, and pressed Warm-up by pads three times for each. (In four of the first ten logs my section names did not match the charts', so those four only show that such entries are passed over the same way each time; the five logs of `t6.js` repeat those cases with the real names.) For the first ten logs, between the first and second press I moved `Date.now` on by 100 days, replaced `Math.random`, set Perform mode, loop 8, sort by name, the tempo ladder, a remembered tempo of 60% and a remembered section for every chart, and changed the window to 1920 by 1080; before the third I reloaded and changed to 1440 by 800. For the other five the three presses had a reload between the second and third.

Observed: the Ready screen for item 1 and the whole set were identical all three times for all 15 logs. The empty log gives "1. Single Stroke Roll" x9, "Washy chorus on the crash" x4, the same chart at 85% x3. Also 200 random logs of up to 60 runs each gave the same set when asked twice, and the same with Open all tiers on (0 differences), so the one setting the README names as an input never changed the answer. Items 2 and 3 can only be seen on screen by playing item 1 and 2; they matched the set in the two warm-ups I played through.

## Concerns outside the tests

- Tempo ladder: with Settings, Play, Tempo ladder on, warm-up items speed up 5 BPM after each clean pass, so a set played well is shorter than planned. In my run the first item took 92.2 s against 98.7 s planned, and my robot fell behind after the first step; a player who keeps up would finish sooner still.
- The groove item can be a pack loop of any folder that is not a fill, so "one groove" can be a build or a tom pattern.
- The groove and the weak section are often the same chart (from an empty log both are "Washy chorus on the crash", once at 100% and once at 85%).
- In the state described under 12.2 the Path screen's note and its locked message contradict each other.
- The Home dots carry their meaning only in a tooltip ("n of 4 charts at 3 stars"); a pad player never sees it.
- Home's Continue no longer returns to the last song opened (Stage 1's definition); it is always the path's next chart.
- Loop counts such as 9, 11, 24 or 32 appear on Ready in a warm-up. I did not test what happens when the player adjusts Loop, Tempo or Section on Ready during a warm-up.
- Not tested: more than one MIDI input, unplugging during a warm-up, a song made in the song builder (I used imported MIDI files and hand-made chart files), Perform mode beyond confirming the warm-up overrides it.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M12-r2/ ; outputs in its `out/` folder (counts and names only; pack titles are masked). Run one at a time with `node <script>` from any directory.

- `lib.js`: the simulated kit, request blocking, Web Audio counters, guarded reload, pad and play helpers.
- `mksongs.js`: writes my own test songs into `songs/` (five MIDI files, two chart files).
- `t0.js`: smoke test.
- `t1.js`: 12.1, six walks of Settings, Path (about 3 minutes).
- `t2.js 1440x800`: 12.2, 12.3, 12.4 by real play, reload and browser restart (about 4 minutes). The 1280x720 run stopped early because of a mistake in my script (grace notes in the drop count); its partial output agrees.
- `t3.js` and `t3.js pack`: warm-up length for every chart and section as the weak one.
- `t5.js`: 12.6 over ten logs, 12.3 and 12.4 states, real timing of item 3 for the tempo-map and fast songs, the ladder run (about 6 minutes).
- `t6.js`: the weakest-section rule with real section names, five logs.
- `t7.js`: 12.5, the whole warm-up played and timed, then the pack fill case (about 11 minutes).
- `t8.js`: the 12.2 corner by real play, and Continue along the path with the pack.

The two browser profile folders I made (`prof-t2`, `prof-t7`) are deleted. Nothing of the pack was copied or written out.
