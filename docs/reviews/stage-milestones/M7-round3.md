VERDICT: PASS

# M7 (Results), review round 3

- App tested: /home/claude/drumhero/dist/index.html
- sha256: 4f258e198ca162f4c6ab5ec289c49e7d10d724268af269f230fda348ec197ada (not rebuilt, not changed)
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080
- Browser: Playwright Chromium, one at a time, every request that was not a local file refused (none was attempted: the blocked list stayed empty in every script). No page error or console error in any run.
- How hits were sent: my own stand-in for `navigator.requestMIDIAccess` (scratch `lib.js`), added before the page loads, then the app's own "Connect kit" button. The stand-in records every message it hands to the app's `onmidimessage`. In every scripted performance the count of delivered messages equalled the notes played plus the one Snare hit that started the song, all of them were note-on (0x99, velocity above 0), none was dropped. Without the handler (kit unplugged) pad hits did nothing.
- App insides I used, and nothing else: setting a run up (`openReady`, `rd`, `prefs.dyn`, `prefs.lvl = {}`, backing off), reading the notes to play (`game.notes`, `game.start`, `game.lat`), reading `lastResult` and `runLog` to cross-check what the screen showed. All navigation on Results, and one whole journey from Home, was by pad hits.

## Tests

### 7.1 Results show stars, score, accuracy, best streak and a new-best flag, in 60 words or fewer: PASS

Reading used: the Results screen as it arrives (details hidden, as 7.6 requires) must show all five things, and all the text on screen, including the legend and a message strip if one is showing, must be 60 words or fewer, at all three sizes, also in the fullest case I could build. I did not apply the 60 words to the details view, because 7.6 demands a per-drum and per-section breakdown there and that cannot fit in 60 words. Under the other reading (every state of the screen) the test would fail: the details view was 45 to 210 words. The owner should know that this reading was a choice.

What I did and saw:
- Six scripted runs at each of the three sizes (18 runs). Each Results screen showed the title, five star glyphs (for example ★★★★☆), the score (19,900), tiles "100% Accuracy", "81% Volume", "64 Streak", the coaching sentence and the actions. Words on screen: 40 to 43 at every size. No scrolling, nothing outside the window, nothing cut.
- Stars, score, accuracy and streak matched the run: a clean 64-note run gave 5 stars, 100%, streak 64; a run with the 41 chorus notes left out gave 1 star, 58%, streak 56.
- "Best streak" is labelled "Streak". The number is the best streak of the run (6 in a run where the streak kept breaking).
- New-best flag ("NEW BEST", a yellow tag under the title): shown on the first run of a song, and when a run beat every earlier run of the same song and range (Chorus 67% then 100%: flag on the second). Not shown on a tie (100 after 100) or a worse run (50 after 100).
- Fullest case: a hand-made song with a 15-word title, 8-word section names, New best, the Practice action, the Volume tile, five two-word menu pads in the legend: 46 words; with the longest message the app can raise there ("Full screen needs the W key or a click.", 9 words) 55 words, at all three sizes. By my count from the source the ceiling is 58 (title cut to 6, flag 2, stars 1, score 1, sentence 14, tiles 6, actions 4, legend 15, message 9).
- With volume strictness Off the Volume tile is left out (39 words).

### 7.2 One coaching sentence of 14 words or fewer names the biggest measured problem: PASS

Reading used: exactly one sentence on the default Results screen, never more than 14 words whatever the song or the names in it, and it must name the largest problem in the run as counted in notes.

Seen across about 45 runs: always exactly one sentence, 8 to 13 words. Sentences seen:
- "Nothing to fix: every note in time and at the right volume." (12)
- "Rushing: 64 of 64 hits early, by about 50 ms, so lay back." (13)
- "Dragging: 64 of 64 hits late, by about 50 ms, so push on." (13)
- "Too loud on Snare: 12 of 64 hits at 127, aim 76." (12)
- "Too soft on Snare: 12 of 64 hits at 20, aim 76." (12)
- "Most misses in Chorus: 41 of 41 notes." (8)
- "Most misses in Supercalifragilistic expialidocious extraordinarily longwinded…: 32 of 32 notes." (11; an 8-word section name is cut to 4 words)
- "Missed 27 of 82 notes, spread over the kit." (9)
- "Snare: 8 of 32 notes missed." (6)
- "12 extra hits: play only the notes written." (8)

The longest form in the source ("Wrong sound on N of M notes: play the cross-stick, open hi-hat or bell.") is 14 words; I did not manage to produce it in a run (see concerns). The numbers in each sentence matched what I had scripted (12 of 64 at 127, 41 of 41 in the chorus, 12 stray kicks, 50 and 100 ms).

### 7.3 Five scripted performances each produce the right coaching sentence: PASS

Each was run at 1280 by 720, 1440 by 800 and 1920 by 1080 with the same result, Volume strictness Strict and no learnt level (`prefs.lvl = {}`) before each:

| Script | Song | Sentence shown |
|---|---|---|
| every hit 50 ms early | rud1, 64 notes | "Rushing: 64 of 64 hits early, by about 50 ms, so lay back." |
| every hit 50 ms late | rud1 | "Dragging: 64 of 64 hits late, by about 50 ms, so push on." |
| as written, every 5th note at 127 | rud1 | "Too loud on Snare: 12 of 64 hits at 127, aim 76." |
| as written, every 5th note at 20 | rud1 | "Too soft on Snare: 12 of 64 hits at 20, aim 76." |
| Verse played, Chorus left out | g-floor4, 97 notes | "Most misses in Chorus: 41 of 41 notes." |

Controls: a clean run gave "Nothing to fix…"; every note at a fixed 127 gave "Nothing to fix…" (as the owner's volume rule says it should); the too-loud script at Normal strictness with a level already learnt still gave "Too loud on Snare: 12 of 64 hits at 127, aim 76."; 100 ms early gave Rushing "by about 100 ms"; 8 of 41 chorus notes missed gave "Most misses in Chorus: 8 of 41 notes."

### 7.4 The actions are Retry, Next and Library, and all work with pads: PASS

Reading used: exactly those three, in that order, Retry focused on arrival, each reached and chosen with pad hits only, and each must do the right thing, not merely leave the screen. Run in full at 1280 by 720 and 1920 by 1080; Next, Library and a setlist also at 1440 by 800.

- Reached Results with pads alone from Home (Tom 2, Snare, Tom 1, Snare, Snare, Snare, Snare, then the song).
- Actions shown: Retry, Next, Library. Focus on Retry. Tom 2 moved Retry, Next, Library, and round to Retry; Tom 1 went back the other way.
- A Tom 2 hit in the first second after the song did nothing (the documented pause). A hit at velocity 10, and Kick, Hi-hat, Ride and Crash 2, did nothing.
- Retry (Snare): Play started on the same song with the same settings: rud1 at 90; g-floor4 Chorus, 2 passes, 130 BPM stayed Chorus, 2 passes, 130 BPM; a Perform run stayed Perform at the song's own tempo.
- Next: Ready opened on the next song of the list the player came from (rud1 to rud2; with the Library sorted by difficulty and "Not played" on, the next row as shown; in a setlist of two, the other song and then round again; a pack song to the next song of its pack category; from Home's Continue, the next song of the category). Back from that Ready landed in the Library on that song.
- Library: the Library opened with the song just played focused.
- Also seen: a double trigger on Snare (two hits 40 ms apart) started one Retry and logged one run; note-on on channel 1 worked the same; note-off, velocity 0 and a controller message did nothing; with Select moved from Snare to Crash 2 the legend showed "Crash 2 Select" and Crash 2 chose the actions; the actions worked while the details were showing and while a message strip was showing; Tom 3 went back to Ready with the settings kept.

### 7.5 When a section scores under 80%, a fourth action opens Ready on that section with loop on and tempo at 85%: PASS

Reading used: "scores" is the section's score as the app and the log use it (notes hit, weighted by volume when volume is judged), unrounded. The fourth action must appear when a section is under 80% and must not appear when none is. Ready must show that section, a loop and 85%, and pressing Play from there must really play that section looped at that tempo. "85%" is the song's own tempo times 0.85 rounded to the app's tempo step (whole BPM, or a tenth for songs with a fractional or very slow tempo).

- g-floor4 (118 BPM, Verse and Chorus), Chorus left out: actions Retry, Next, Library, Practice. Three Tom 2 hits (or one Tom 1) focused Practice. Snare opened Ready: "Section Chorus ; Tempo 100 BPM · 85% ; Loop 4 times ; Mode Practice". Snare again started a run of bars 4 to 8, 4 passes, 100 BPM, Practice mode (read from `game`). Seen at 1280 and 1920. The run before it was a Perform run, so the action also switches Perform to Practice.
- Boundary: 8 of 41 chorus notes missed (80.49%): no fourth action. 9 of 41 missed (78.05%): fourth action.
- Clean run: three actions only.
- A section-only run under 80% (Chorus looped, 50%) also offered Practice, and it opened the same Ready.
- A song with one section under 80% (a pack song at 50%): Practice opened "Section Whole song ; Tempo 69 BPM · 85% ; Loop 4 times".
- With 10, 12 and 30 sections the lowest one was opened (section 3 of each).
- Tempos: 300 BPM gave 255; 92.5 gave 78.6; 24.5 gave 20.8; 220 gave 187. Over all 90 built-in charts and all 50 pack songs the Ready label always read 85%; the real figure was 84.4% to 86.0% (the furthest is s-6816, 50 BPM, which gets 43 BPM).
- Not exercised: a section where every note is hit but wrong volume alone pulls the score under 80%. By the source it gets the action too.
- Not run with pads at 1440 by 800 (the two other sizes were); nothing in it depends on the window.

### 7.6 The per-drum and per-section breakdown is one input away and hidden by default: PASS

Reading used: on every arrival at Results the breakdown is not on screen; one pad hit (Crash 1) shows it; it must list every drum the song uses and every section, inside the window with no scrolling, at all three sizes.

- Hidden on arrival in every run, including after a Retry chosen while the details were showing.
- One Crash 1 hit showed it; a second hid it and brought back stars, score, sentence and tiles. The legend says "Crash 1 Details".
- Content matched the scripts. g-floor4 with the Chorus left out: "Kick 16/32, Hi-hat 32/48, Crash 1 0/1, Snare 8/16; Verse 100% hit 100% volume; Chorus 0% hit 0% volume; 56 perfect, 0 good, 0 OK, 41 missed · 118 BPM; Weakest section: Chorus." The too-loud run showed "12 loud 86 / 76"; the rushing run "rushing 50 ms".
- Layout at the three sizes: built-in songs, a pack song and hand-made songs with 10 drums and 2, 12 and 30 sections all fitted with nothing cut. With 12 and 30 sections the sections are set in columns with the hit percentage only and names cut to two words (11.5 px text at 1280 for 30 sections). All 30 were on screen.
- A song with one section has no section list (there is nothing to break down); the drum table is still shown.
- One extreme case is cut, see concerns: 10 drums and 10 sections whose names each wrap onto two lines. All drum rows and all section rows were still fully on screen; the summary lines under them were clipped.

### 7.7 The run is logged with the same fields as v2: PASS

Reading used: the stored entry must have the same field names in the same order with the same types as the entry the old version writes, and for the same performance the same values, in the same storage key, so the two versions can share one log.

- In one browser profile I played four scripted performances in the old version (baseline/v2/index.html), then the same four in the new app: a clean rudiment at Strict; g-floor4 whole with the Chorus left out and every hit 20 ms late at Normal; g-floor4 Chorus twice at 100 BPM, 20 ms early, volume Off; a flam rudiment (grace notes) with every 4th note left out at Relaxed.
- All four pairs: fields `id, title, d, bpm, native, pct, dyn, eff, stars, off, whole, range, dur, secs` in the same order, same types, and every value identical apart from the time stamp `d`. Examples from the new app: `"off":20, "whole":true, "range":"all", "dur":16, "secs":[{"name":"Verse","eff":100},{"name":"Chorus","eff":0}]`; `"dyn":null, "whole":false, "range":"Chorus", "dur":19` with volume Off.
- Same key (`drumhero.log.v1`). The new app loaded the old version's 4 entries and appended its own (8 stored, all with the 14 fields); the old version then read all 8.
- After a reload (marker read before app code, present on the first reload) the 8 entries were still there. In another run 11 entries survived a reload made while Results was showing.
- A song quit half way was not logged, as in v2.
- Songs with a fractional tempo log the exact `bpm` (92.5) and a rounded `native` (93), which is v2's formula.

## Concerns outside the tests

1. The Practice action changes what is remembered for every song. After choosing it, Loop is 4 and Mode is Practice for all songs: I set Mode to Perform and Loop off, used Practice on g-floor4, then opened rud1 and Ready showed "Loop 4 times ; Mode Practice". The song itself is also remembered at 85% and on that section. A player who uses Perform will find it switched off after one use of Practice.
2. Details view, extreme case: a hand-made song with 10 drums and 10 sections whose names are long enough to wrap onto two lines. The panel was 73 px (1280), 90 px (1440) and 101 px (1920) too tall for its space, and the lines under the section list ("N perfect, … missed · BPM", the too loud/too soft counts, "Weakest section") were cut off or pushed below the panel. Built-in and pack songs are not affected.
3. Grace notes are counted differently in two places. Flam rudiment, every 4th note left out: accuracy 50% (8 of 16 main notes), but the sentence read "Snare: 8 of 32 notes missed." and the drum table "24/32", because the drum totals include the 16 grace notes.
4. With volume strictness Off, a clean run still says "…and at the right volume", although volume was not judged.
5. A hit that is very early on a fast pattern is matched to the note before it. Every hit 130 ms early on rud3 (notes 167 ms apart) gave 86%, "Dragging: 48 of 48 hits late, by about 37 ms". The app cannot tell these apart, but the advice is the opposite of what the player did.
6. New best compares score only, per song and range. A clean run at a slower practice tempo counts as a new best over a full-tempo run (by the source; I did not exercise it). A tie is not a new best.
7. I could not produce the "Wrong sound…" sentence: rud4 with special sounds played plain gave "Nothing to fix". I did not find out whether rud4 has cross-stick, open or bell notes, so this may be my script and not the app. The 14-word form was therefore checked by reading, not by a run.
8. With "Show: Not played" on, the Library action lands on the category ("Rolls"), not on the song, because the song just played is now filtered out. Nothing breaks.
9. When the kit is unplugged while Results is showing there is no message; pads simply stop until it is back (keyboard still works, and pads worked again after replugging).
10. 30 sections in the details are 11.5 px at 1280 by 720 with names cut to two words ("Part 1…"). Readable, but small next to the rest of the screen.
11. The tile says "Streak", not "Best streak". The sentence, when a section name is cut, reads "…longwinded…: 32 of 32 notes." with the ellipsis straight before the colon.
12. rig/README.md says the title on Results is cut to 10 words; the app cuts it to 6. The app is the safer of the two for the word limit.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/ . Run from that folder with `node <script>`; nothing is written outside it. Outputs are the `out-*.txt` files beside them, screenshots the `shot-*.png` and `adv-*.png` files.

- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/lib.js : the simulated kit, request blocking, screen reader and run player used by the others.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/survey.js : lists the charts (tempo, bars, sections, length).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/t73.js : `node t73.js 1280 720` (also 1440 800 and 1920 1080). Tests 7.1, 7.2, 7.3, 7.6. About 2.5 minutes a size.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/t74.js : `node t74.js 1280 720` (also run at 1920 1080). Tests 7.4 and 7.5 with pads. About 5.5 minutes.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/t77.js : test 7.7, old version against new in one profile, reload, quit. About 3 minutes.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/adv1.js : hand-made songs (long names, 10, 12 and 30 sections, 24.5, 92.5 and 300 BPM), word counts and details layout at the three sizes, the 85% survey.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/adv2.js : coaching variants, odd MIDI messages, unplug, second input, double trigger, reload, worship pack song (pack read in place through the app's own folder input; 50 charts in 6 categories loaded; no pack data kept).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/adv3.js : Next and Library with "Not played" and sort by difficulty, a setlist, the grace-note count.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M7-r3/adv4.js : the Practice action's effect on the remembered Loop and Mode.
