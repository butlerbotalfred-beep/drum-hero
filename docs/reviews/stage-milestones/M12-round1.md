VERDICT: FAIL

M12 (Career path and warm-up), round 1. Five of the six tests pass. 12.5 fails on the player's own songs: the warm-up can run 7 minutes instead of 5, and it can drill the wrong section.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `4bb7f81152baa778d958116ba6146eff65883d197c6358bc4a7f58f28b8a2896` (same before and after; not rebuilt).
- Window sizes: 1280 by 720, 1440 by 800 and 1920 by 1080.
- Inputs: my own stand-in MIDI input ("Reviewer TD-17"), connected with the app's Connect button. Every hit is a note-on message handed to the input's `onmidimessage`; in each played run the count of messages delivered equalled the notes sent (for example 576 of 576).
- Outside requests: refused in the browser; none were attempted. No page errors in any run.

## Tests

### 12.1 A path of 8 tiers orders charts by difficulty and mixes grooves, rudiments and pack loops — PASS

Reading used: the difficulty dots never go down along the path, there are exactly 8 tiers, and every tier holds more than one kind (all three kinds once the pack is loaded). Without the pack there can be no pack loops, since the pack is not part of the app.

What I did: walked Settings, Path by pads, opened each tier, stepped onto every row and read the lists from the screen. Done without the pack at 1280, and with the pack at 1440 and 1920.

| | Without pack | With pack |
|---|---|---|
| Charts in the path | 83 (43 grooves, 40 rudiments), each once | 133 (plus 50 pack charts), each once |
| Tier sizes | 10, 11, 10, 11, 10, 10, 11, 10 | 17, 16, 17, 17, 16, 17, 16, 17 |
| Dots along the path | never go down (1-2, 2, 2-3, 3, 3, 3-4, 4-5, 5) | never go down (1-2, 2, 2-3, 3, 3, 4, 4, 5) |
| Kinds in every tier | grooves and rudiments (fewest: 2 rudiments in tier 3) | all three (fewest: 1 groove in tier 7, 3 rudiments in tier 3) |
| Rows that went out of view while stepping | 0 | 0 |

- The dots match the Library's dots for every chart, and the kind label matches the Library heading.
- Inside one difficulty level the kinds take turns as the README says, until a kind runs out. The longest run of one kind is 6 grooves (tier 3).

### 12.2 A tier opens when 4 of the charts in the tier before it have 3 stars or more, and Settings can open all tiers — PASS

Reading used: 4 charts with a best whole-song result of 3 stars or more open the next tier, and 3 do not. The app also requires the tier before to be open itself, which I accepted (see the note below).

Really played (1280, no pack), following Continue:
- Three tier 1 charts at 5 stars: Path showed "Tier 1 Open · 3 of 10, Tier 2 Locked". Selecting a tier 2 chart by pad stayed in Settings with "Tier 2 is locked. Get 3 stars on 4 charts of tier 1."
- Fourth chart played badly (1 star): tier 2 still locked.
- Fourth chart played well (5 stars): "Tier 1 Open · 4 of 10, Tier 2 Open · 0 of 11", and a tier 2 chart then opened Ready.

Written logs, read back from the Path screen by pads (12 cases without the pack, 3 with it, all as expected):
- 3 charts at 3 stars: locked. 4 at 3 stars: open. 3 at 5 stars plus 5 at 2 stars: locked.
- 4 charts at 5 stars on section runs only: locked.
- 4 at 3 stars each followed by a later 1-star run: open (best result counts).
- The last 4 charts of the tier rather than the first 4: open.
- 4 in each of tiers 1 to 7: all eight open. 4 in tiers 1 to 6 and 3 in tier 7: tier 8 locked.
- With the pack: 3 of 17 locked; 4 of 17 (pack charts only) open.

Open all tiers, by pads from an empty log:
- Select on "Open all tiers" set it On and all eight tiers read Open.
- The first chart of tier 8 opened Ready and started on Select.
- Still On after a reload. Switching it Off by pad locked tiers 2 to 8 again.

Note on the wording: with 4 charts done in tier 2 and none in tier 1, tier 3 stays locked. Read literally, the test would open it. I took the chain reading as the reasonable one for a path.

### 12.3 Continue on Home starts the next unfinished chart in the path — PASS

Reading used: "unfinished" is fewer than 3 stars on a whole run, and "next" is the first such chart in path order among the open tiers. "Starts" is read as: Continue opens that chart on Ready with Play focused, and one more Select begins it. If "starts" must mean playing after a single input, the app does not do that; no song in the app does.

- Really played: five times in a row Continue was focused on Home, one snare hit opened Ready on the chart my own model expected, and a second snare hit started it. After a 1-star run Continue stayed on the same chart.
- Written logs, 19 states, driven by pads: every one opened Ready on the expected chart, and the five I started ran that chart. (One line in my log reads BAD: my script had masked pack titles, so its title comparison failed; the chart id was right and it started.)
- States covered: empty log; a skipped chart (goes back to it); 2 stars only; 5 stars on a section run only; tier 2 open but tier 1 not finished (stays in tier 1); tier 1 finished (first chart of tier 2); stars in a locked tier (ignored); Open all tiers on; every chart at 3 stars (first chart under 5); every chart at 5 (first chart); Perform mode remembered (started in Perform); another song opened in between; four states with the pack, one where the next chart is a pack chart.

### 12.4 Total stars and tier progress are shown on Home and survive a reload — PASS

Reading used: Home shows a total-stars figure and the tier reached plus progress towards the next tier, readable at all three sizes, with the same values after a reload and after a browser restart.

- Home's Continue tile reads like "Tier 2/8 ★33" with four dots, lit for each of the 4 charts needed in the current tier.
- Really played: after each of 9 runs the tier number, lit dots and star total matched my own sum from the stored log (★0, 5, 10, 15, 16, 20, 23, then 33 after the warm-up; Tier 1/8 with 0 to 3 dots, then Tier 2/8).
- Same after a guarded reload, and same after closing and reopening the browser on a persistent profile.
- Written logs, 5 states at each of the three sizes plus 2 with the pack: all matched (from "Tier 1/8 ★0" to "Tier 8/8 ★415", and "★665" with the pack), and all were the same after a reload.
- The three parts sit inside the tile and the window, with Continue focused, not focused, and with a message strip showing. Text is 28.8 px focused at 1280 (20.8 and 18.4 px unfocused); dots are 13 px.
- Home was 28 to 30 words. No page scrolling.

### 12.5 Warm-up builds a five-minute set of one rudiment, one groove and the weakest recent section — FAIL

Reading used: the set has a rudiment, a groove, and the section with the lowest latest score in the last 20 runs, and playing it takes about five minutes, for any log the app can produce, including runs of the player's own and imported songs.

What passes (built-in and pack charts):
- Whole warm-up played by pads at 1280, after really playing a four-section song with its third section half missed (50%).
- The set was the three items I expected:

| Item | Chart | Tempo | Passes | Play to Results |
|---|---|---|---|---|
| 1 | 1. Single Stroke Roll (first rudiment never played) | 90 BPM, 100% | 9 | 100.2 s |
| 2 | Tom and snare bridge (first unfinished groove) | 72 BPM, 100% | 4 | 111.6 s |
| 3 | Same hands, four kicks, section "Kick 3" | 65 BPM, 85% | 12 | 93.9 s |

- Total 305.7 s of playing; 310.7 s from the first Select to Home, including my waits on Results. Ready showed "Warm-up 1 of 3", "2 of 3", "3 of 3"; Next after the third went Home.
- Sound: 1,420 oscillator starts and 1,040 buffer-source starts on the Web Audio context during the warm-up.
- The remembered tempo, section and loop of the three charts were unchanged.
- Asking the app for the set with every section of every chart in turn as the weak one (130 sections, 180 with the pack): totals 290.2 to 316.8 s, the first item always a rudiment, the second always a groove, the third always the section made weak.

Why it fails:

1. **Not five minutes with an imported song.**
   - I imported a plain 3-minute MIDI file of my own (90 bars at 120 BPM, no markers); the app makes it one section, "Song".
   - I played it by pads at 50%, then pressed Warm-up.
   - The set was rudiment 98.7 s, groove 107.0 s, and the whole imported song once at 102 BPM for 214.1 s: 419.8 s, 7.0 minutes.
   - I started item 3 by pad and the run was 211.8 s plus a 2.6 s count-in.
   - Any section longer than about 2 minutes at 85% does this; the minimum is one pass and nothing shortens it.

2. **Wrong section when section names repeat.**
   - I imported a chart whose four sections are named Verse, Chorus, Verse, Chorus (the app's own "Same hands, four kicks" with the sections renamed) and played it with the fourth section at 50% and the others at 100%.
   - Warm-up picked section 2 (the first "Chorus", bars 3 to 4, which I played at 100%), not section 4 (bars 7 to 8).
   - The app looks the section up by name and takes the first match. The song builder also produces repeated names: two sections both set to "Verse" came out as two "Verse" sections. No built-in or pack chart repeats a name.

The frozen wording needs the five-minute set and the weakest section, so 12.5 fails.

### 12.6 Given the same practice log, Warm-up always picks the same set — PASS

Reading used: for one stored log and the same charts, every press of Warm-up gives the same three items with the same section, tempo and passes, whatever the time, window size, reloads or other settings.

- 11 logs without the pack and 11 with it: empty, the real log from my played session, 3 charts done, two sections tied for weakest, 30 runs, a weak section older than the last 20 runs, all rudiments played, tier 1 done, everything at 5 stars, runs of charts that no longer exist, section-only runs.
- Each log: 6 presses of Home, Warm-up by pads across 3 reloads, with the clock moved 40 days forward and 400 days back, `Math.random` pinned high and low, and Library sort, mode, loop and every remembered tempo changed. All 6 identical for every log.
- Identical across the three window sizes (0 differences), and identical with "Open all tiers" switched on.
- Ready's first item matched the set each time. The empty log gives Single Stroke Roll, Washy chorus on the crash, and Washy chorus again at 85% (300.9 s).

## Concerns outside the tests

- **A run with no notes hit earns 1 star.** My deliberately bad run (0%) scored 1 star and raised the Home total from 15 to 16. Total stars can be collected by letting songs play.
- **Adding or removing the pack re-cuts the tiers.** One log read "Tier 2/8 ★12" with the pack and "Tier 1/8 ★9" after the pack was removed.
- **The log keeps the last 3,000 runs** (read in the source, not run). Stars earned only in older runs would drop out, so the total and the opened tiers could go down.
- **Home shows the tier earned by stars**, also when "Open all tiers" is on (it read "Tier 1/8" with all eight open). At Tier 8/8 the four dots count towards a next tier that does not exist.
- **Titles can be told apart less well with the pack.** Home cuts the Continue title to four words (the README says five); three pairs of pack charts share their first four words. In the tier lists (six words) two pairs read the same: 131 distinct titles for 133 charts.
- **Pack fills are labelled "Pack loop"** in the path (4 fills, 3 of them in tier 1), and Continue leads to them like any chart.
- **The third warm-up item is often a whole chart**, because most built-in charts have one section. It can be a rudiment, or the same chart as item 2 (as with an empty log).
- **A fill's runs are probably never the weak section**: a fill is played inside a groove, so its logged section names should not match the chart's own. Read in the source, not run.
- **Play is at exactly 15 words** in a warm-up loop of more than 8 passes ("208,300 Streak 535 x4 9/9" plus eight pass results plus a two-word section name).
- **README slips:** it says the Settings rail has ten sections (there are twelve) and that the Continue title is cut to five words (it is four).
- **Test browser quirk:** one of my runs died when a first page load came up with throwaway storage. I made the harness settle the marker first and reran that part; no app fault.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M12-r1/ . Run one at a time, from any directory; each writes a `.log` beside itself.

- `lib.js`: harness (stand-in MIDI input, Web Audio counters, guarded reload, outside requests refused).
- `node explore.js`: path and tier dump, without and with the pack (counts and kinds only for pack charts).
- `node t1-path.js`: 12.1, read from the screen by pads at three sizes.
- `node sessionA.js`: real play for 12.2, 12.3, 12.4 and the whole timed warm-up for 12.5; about 9 minutes. Uses and then deletes a browser profile folder.
- `node tB.js p2`, `p3`, `p4`, `p6`: written-log checks for 12.2, 12.3, 12.4 and 12.6 (p6 also holds the 12.5 scan of every section).
- `node sessionC.js`: real play of a chart with repeated section names (12.5, finding 2).
- `node sessionD.js`: real play of an imported 3-minute MIDI song (12.5, finding 1); `mkmidi.js` makes that file.
- No pack file or note data was copied; the logs hold counts, kinds and a few pack chart names only. No browser profile folder is left.
