VERDICT: PASS

# M12 (Career path and warm-up), round 3, independent review

- App tested: /home/claude/drumhero/dist/index.html, sha256 `76f16e8936912cdd36c4e8436eb20da470bdd9292ed96faf81b4d74945df6714` (same before and after the review; not rebuilt).
- Window sizes: 1280 by 720 (all play and navigation), plus 1440 by 800 and 1920 by 1080 for Home, and 1920 by 1080 for one determinism pass.
- Everything was run by my own scripts in Chromium through Playwright. None of the builder's check scripts was run. The kit was my own stand-in for `navigator.requestMIDIAccess`, connected with the app's "Connect kit" button; every pad hit reached the app's own `onmidimessage` handler as a 3-byte note-on (`[153, note, velocity]`, channel 10; sample captured: `[153,45,90]`, `[153,38,90]`). All outside requests were refused; none was attempted. No page or console errors in any run.
- Each state was checked without the worship pack (83 path charts) and with it loaded (133).

All six tests pass. Two things outside the tests are worth fixing and are under "Concerns": stars and opened tiers are lost once the practice log passes 3,000 runs, and loading the pack can lock a tier the player had already opened.

## 12.1 PASS: a path of 8 tiers orders charts by difficulty and mixes grooves, rudiments and pack loops

Reading used: "difficulty" is the app's published 1 to 5 dots (test 9.5); the dots must never go down along the path; every tier must hold more than one kind, and all three kinds once the pack is loaded; every built-in and pack chart is in the path exactly once. I did not require the finer difficulty points to rise as well, because taking turns between kinds inside one level cannot keep both (reported below).

What I did: read the path from the app, and separately walked Settings, Path by pads (Tom 2 and Snare), opening each of the eight tiers and counting the rows shown.

| | Without pack | With pack |
|---|---|---|
| Charts in path / unique / left out | 83 / 83 / 0 | 133 / 133 / 0 |
| Tier sizes | 10 11 10 11 10 10 11 10 | 17 16 17 17 16 17 16 17 |
| Places where the dots go down | 0 | 0 |
| Grooves per tier | 5 6 8 5 5 4 4 6 | 5 5 10 5 4 6 1 7 |
| Rudiments per tier | 5 5 2 6 5 6 7 4 | 5 5 3 6 6 6 5 4 |
| Pack charts per tier | none | 7 6 4 6 6 5 10 6 |
| Longest run of one kind | 8 | 6 |

- Dots per tier: without pack 1-2, 2, 2-3, 3, 3, 3-4, 4-5, 5; with pack 1-2, 2, 2-3, 3, 3, 4, 4, 5.
- The rows on screen match: each tier's row count equals the app's list, every row carries its kind ("Groove", "Rudiment", "Pack loop"), and the focused row stayed inside the window on every row of every tier.
- Own songs (ten imported) are not in the path.
- Seen but not failing: inside one dot level the difficulty points go down 27 times (54 with the pack), a result of the kinds taking turns. The pack's 4 fills count as "pack loops" (3 in tier 1, 1 in tier 4). Mixing is uneven where one kind runs out: tier 3 without the pack reads G G G G G G R G R G, tier 7 with the pack has 1 groove among 16.

## 12.2 PASS: a tier opens when 4 charts of the tier before have 3 stars or more, and Settings can open all tiers

Reading used: exactly 4 charts at 3 or more stars in the tier before, no fewer; a locked tier cannot be played from the path; the Settings switch works by pads and is remembered.

Really played by MIDI, from a fresh profile, without and with the pack (same result both times):
- Start: tier 1 Open, tiers 2 to 8 Locked. Selecting the first chart of tier 2 by pad stayed in Settings with "Tier 2 is locked. Get 3 stars on 4 charts of tier 1."
- Continue, play, 5 stars; next chart played with every second note left out: 1 star, count stays "1 of 10"; played again properly: "2 of 10". After 3 charts: "3 of 10", tier 2 still Locked and still refused. After the 4th: "Tier 1 Open · 4 of 10", "Tier 2 Open · 0 of 11", and selecting a tier 2 chart opened Ready on it. With the pack one of the four was a pack loop (4 passes, 88 notes by MIDI), and it counted.
- Open all tiers, set by pads: all eight rows read Open, a tier 8 chart opened Ready, the setting was still on after a reload. Switched off again by pads: tiers lock again (`10000000`).

Boundaries set up with log entries I wrote (state read after a reload):
- 3 charts at 3 stars plus one at 2: locked. 4 at exactly 3: open. The last four charts of the tier rather than the first: open.
- 4 charts at 5 stars from section-only runs: locked (only whole runs count).
- A 4-star run followed by a 1-star run on each of 4 charts: open (best run counts).
- All of tier 1 at 3: tier 2 open, tier 3 locked.

Seen but not failing: a tier depends only on the tier before, so 4 charts at 3 stars in tier 2 (played from the Library) open tier 3 while tier 2 itself is locked, and Home then reads "Tier 3/8". That is the literal wording of the test.

## 12.3 PASS: Continue on Home starts the next unfinished chart in the path

Reading used: "unfinished" is fewer than 3 stars on a whole run (the same bar as 12.2); "starts" is one Select on Continue opening Ready on that chart with Play focused, and one more Select starting it. Ready between Home and Play is an earlier approved design.

- Fresh: Continue showed "Washy chorus on the…" (the first chart of the path), opened Ready on it, Snare started it.
- After a 5-star run Continue moved to the 2nd path chart; after a 1-star run on that it stayed on it; after a 5-star run it moved to the 3rd, then the 4th, then the 5th. Each time the title on the tile, the chart on Ready and the chart that played were the same, and it was the first chart in path order under 3 stars.
- With the pack the 3rd was a pack loop and Continue opened and played it.
- With log entries: charts earned out of order are skipped (last four of tier 1 at 4 stars: Continue is still the first chart of tier 1); all of tier 1 at 3 stars: first chart of tier 2; every chart at 3 or at 5: the first chart of the path.
- Also works with Enter and with a mouse click, and with the kit unplugged (keyboard).

## 12.4 PASS: total stars and tier progress are shown on Home and survive a reload

Reading used: both figures visible on Home at all three sizes, not clipped or covered, correct against the runs played, and identical after a reload and after the browser is closed and opened again.

- Home's Continue tile reads, for example, "Tier 2/8", four dots, "★20". After the four played charts: ★0, ★5, ★6 (a 1-star run), ★10, ★15, ★20; dots 0000, 1000, 1000, 1100, 1110, then "Tier 2/8" with 0000. Total stars equals the sum of each chart's best whole run; an own song's stars are included (★13 after the warm-up run: 5 + 5 + 3).
- Reload (guarded with a marker read before app code; the empty-storage glitch appeared several times and was reloaded past): identical. Browser closed and opened again on the same profile, without and with the pack: identical ("31. Drag | Tier 2/8 ★20").
- Three sizes with every chart at 5 stars and ten own songs ("Tier 8/8", four lit dots, "★465"; "★715" with the pack): each piece inside the tile and the window, topmost at its centre, no page scroll. Text is 28.8 / 32.4 / 43.2 px; dots are 13 / 14 / 19 px, lit `rgb(255,138,31)`, unlit `rgb(86,96,124)`. Home is 30 words.

## 12.5 PASS: Warm-up builds a five-minute set of one rudiment, one groove and the weakest recent section

Reading used: three items in that order; the third is the lowest-scoring section among the latest scores in the last 20 runs, told apart by place, not name; the set's playing time, count-ins included, within 10 seconds of 300 for any song a player could reasonably own; and the time really measured when played through.

Whole warm-up played through by pads (pack loaded, 1280 by 720). First I imported my own song "Twin quick" (Verse, Chorus, Verse) and played it from the Library by pads, missing half of the second Verse: logged 100 / 100 / 50. Then Home, Warm-up:

| Item | Ready showed | Passes | App's figure | Game clock | Measured |
|---|---|---|---|---|---|
| 1 rudiment | 1. Single Stroke Roll, 90 BPM 100%, "Warm-up 1 of 3" | 6 | 66.67 s | 66.96 s | 68.22 s |
| 2 groove | Washy chorus on the crash, 74 BPM 100%, "Warm-up 2 of 3" | 5 | 132.97 s | 133.26 s | 134.48 s |
| 3 section | Twin quick, Section Verse (the second one, place 2, bars 4 to 6), 102 BPM 85%, "Warm-up 3 of 3" | 21 | 101.18 s | 101.47 s | 102.72 s |

- Playing time, Snare on Ready to Results showing, three items: **305.4 s**. From pressing Warm-up to being back on Home, including my 1.2 s waits on each Results screen: 311.3 s. Each item runs about 1.25 s over the app's figure (0.3 s before the count-in and about 1 s before Results shows).
- 1,160 notes, all sent as MIDI, 5 stars each. Next on Results led to the next item, and Home after the third. The tempo ladder was off in the runs. Remembered tempo, section, loop and mode were unchanged afterwards.
- Sound, observed by wrapping Web Audio start calls before the page loaded: 868, 884 and 676 source and oscillator starts during the three items, context "running".

Set lengths for other logs (the app's figure for the set, then checked by really starting each item and reading the count-in and length from the running game; real starts were 0.8 to 0.9 s over the figure in all 32 sets started):
- Every section of every built-in chart taken as the weak one (130 sections): 298.8 to 302.0 s. Every pack chart (50): 298.1 to 301.6 s. Every rudiment and groove coming up in turn (rotations of an all-3-stars log): 298.0 to 302.8 s over 83 rotations without the pack, 297.5 to 303.5 s over 133 with it.
- Own songs: 240 BPM song with a 56-bar section (plays "First 38 bars"): 299.8. A 200-bar one-section song ("First 19 bars"): 300.0. 30 BPM song with twin Verses: 299.7. Tempo-map song (100, 50, 140 BPM), each section: 299.9 to 300.4. 7/4 at 20 BPM: 299.9. 12/8 at 8 BPM: 299.6. 4/4 at 6 BPM: 299.8. 4/4 at 3.6 BPM (the slowest a MIDI file can say): 300.7.
- The one miss: a 15/4 song at 8 BPM, where one bar at 85% is 132 s. The set is 307.2 s (308.1 started for real), with every item at one pass. That is a bar no warm-up can cut and I do not count it as a failure.
- The third item was the right one in every case I worked out myself from the log (11 logs, without and with the pack), including entries with no place number, a chart that no longer exists, and sections sharing a name.
- Ready stayed at 37 to 46 words with the warm-up facts. With the ladder switched on in Settings the warm-up runs still had it off.

Seen but not failing: with an empty log there is no weakest section, and the third item is the groove again at 85% (same chart as item 2). When the weakest section belongs to a rudiment the set holds two rudiments. A warm-up item left half-way (Escape twice) returns to Ready on the same item, and Back goes Home.

## 12.6 PASS: given the same practice log, Warm-up always picks the same set

Reading used: the whole set (charts, sections, tempos, pass counts) must be identical for one log however often and whenever it is asked for, with nothing from the clock, chance, window size or remembered Ready choices leaking in.

Eleven logs, each written to storage and loaded: empty; 1, 5, 20, 60 and 400 seeded random runs over all charts including own songs; every section tied at 50; every section at 0; own songs only; old-style entries without place numbers; entries for a missing chart and with missing fields. For each, without and with the pack:
- three calls in a row, and a call on a copy of the log: identical;
- by pad on Home, twice: the set handed to Ready identical to the call;
- after a reload: identical;
- after the browser was closed and reopened with the clock moved 137 days on, `Math.random` fixed at one value, and a 1920 by 1080 window: identical;
- with other things remembered (every song's tempo at 60%, section, loop 8, Perform, ladder on, another Library sort): identical.

44 comparisons per pack state, all identical. Totals of the eleven sets: 299.4 to 302.0 s. In the played-through warm-up the second and third items matched the set fixed when Warm-up was pressed, although the log had grown by then.

Not counted against the test: "Open all tiers" is an input to the set as the README says (it widens which grooves are open). With my 20-run log it made no difference, but it can.

## Concerns outside the tests

1. **Stars and opened tiers are lost after 3,000 logged runs.** The log keeps the last 3,000 runs and stars are worked out from it. With a log of four 5-star runs followed by 2,996 section runs, Home read "Tier 2/8 ★20"; after one more really played run it read "Tier 1/8 ★15" and tier 2 was locked again. Version 2 had the same cap, but nothing hung on it then. At ten runs a day that is under a year.
2. **Loading the worship pack can lock a tier already opened.** The tiers are re-cut when the pack arrives (10-11 charts become 16-17). With the last four charts of tiers 1 to 5 at 3 stars, tiers read `11111100` without the pack and `11011100` with it: tier 3 closed. Removing the pack moves them again.
3. A tier can be open while the one before it is locked (see 12.2), and Home's "Tier N/8" then names a tier past a locked one.
4. Home's four dots have no label on screen (only a mouse tooltip), and when a tier opens they reset to empty, so "Tier 2/8" with four empty dots is what a player sees right after earning it.
5. A song with very long bars gets a very long count-in in a warm-up: one bar, 132 s for the 15/4 song above, 77 s for a 3.6 BPM song. This is the general count-in rule, not new to M12.
6. During a count-in the Play screen shows 19 words (lane names plus the pass readout). That belongs to test 4.6, not to M12, and I did not judge it.
7. Results in a warm-up focuses Retry, not Next, so going on takes one move and a Select (the setlist puts Next first).
8. Returning to Home from Settings by the Back pad leaves the focus on the Settings tile, not on Continue; the README says Continue is focused on arrival. My scripts move to Continue themselves.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M12-r3/ . Run from any directory with `node <script>`; one at a time.

- `lib.js`: harness (MIDI stand-in, Web Audio wrap, network refusal, guarded reload, pad helpers, note player).
- `mkmidi.js`: writes my own test songs into `mid/` (nothing from the pack).
- `t1_path.js`: 12.1, both pack states. Output `out_t1.json`.
- `t2_play.js nopack|pack`: 12.2, 12.3, 12.4 by real play, reload and browser restart. About 3 minutes each. Output `out_t2_n.json`, `out_t2_p.json`.
- `t3_static.js nopack|pack`: 12.2 boundaries, Home at three sizes, warm-up lengths and real starts. Output `out_t3_n.json`, `out_t3_p.json`; `node show3.js n|p` prints them.
- `t4_determ.js nopack|pack`: 12.6. Output `out_t4_n.json`, `out_t4_p.json`; `node show4.js n|p` prints them.
- `t5_warm.js pack`: the whole warm-up played through, about 6.5 minutes. Output `out_t5.json`.
- `t6_misc.js`: the 3,000-run cap and the pack's effect on tiers.
- `t7_quick.js`: Continue by keyboard and mouse, Open all tiers off again, a warm-up item left half-way, kit unplugged.

The pack was read in place through the app's own folder input only. My outputs hold chart names and counts, no note data. The browser profile folders I made are deleted.
