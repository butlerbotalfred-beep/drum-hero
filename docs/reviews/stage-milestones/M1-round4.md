VERDICT: FAIL

# M1 review, round 4: Screen flow and pad navigation

Nine of the ten tests pass. Test 1.8 fails on one of the conditions attached to its amendment: in Kit Learn a double trigger is not always counted once. Everything else I could think of to try passed.

- App tested: `/home/claude/drumhero/dist/index.html`, sha256 `bc909ff873b89d21c37176c008d68cb1913ad6dbb58a52ae731d0f4630c200ce` (not rebuilt, same hash before and after the review).
- Window sizes used: 1280 by 720, 1440 by 800, 1920 by 1080.
- Input: my own stand-in for Web MIDI, added before the page loads. Every hit goes through the app's own `onmidimessage` handler as a three-byte note-on on channel 10 (status 153). I checked that note-off, a note-on with velocity 0 and other message types do nothing. For the pads-only runs the kit connected by itself (MIDI permission reported as already granted), so those runs contain no click and no key press at all.
- The worship pack (50 files, 6 folders) was read in place by the app into throwaway browser profiles only.

## The tests

**1.1 Exactly six screens exist, and the v2 tab bar is gone. PASS**
- Reading: the page holds exactly six screen sections, exactly one is shown at a time, and nothing like the v2 navigation bar exists anywhere in the page.
- At all three sizes: six `section.screen` elements (home, library, ready, play, results, settings), one visible. No `nav`, tab or tab-list element. The v2 baseline has a `nav` with Lessons, Play, My songs, Setlist, Progress, Kit setup; the new app has none.
- In every crawl visit (11,623 across the three sizes) exactly one screen was showing.

**1.2 The loop completes three times in a row using pads only, then keyboard only, then mouse only. PASS**
- Reading: Home, Library, Ready, Play, Results, then Next to the following song's Ready screen, then back to Home with the same device, three times without a reload. A different song each time. The song must reach Results by itself.
- Pads only (1280 by 720): 3 of 3 loops, 147 MIDI hits, 0 keys, 0 clicks. Pads were also struck throughout each song and never left it. Songs played: rudiments 2, 18, 23; Next gave 3, 19, 24.
- Keyboard only (1440 by 800, arrows, Enter, Escape): 3 of 3, 48 key presses, no kit connected.
- Mouse only (1920 by 1080, clicking items and the legend's Back entry): 3 of 3, 30 clicks, no kit connected.

**1.3 From Home, the suggested song is playing after 2 inputs. PASS**
- Reading: two pad hits from a freshly opened Home, and the song named on the Continue tile is running on the Play screen.
- Fresh profile: Snare, Snare gave Ready then Play with "Verse pocket with cross-stick"; 3.5 s later the song clock was running.
- After opening another song ("17. Double Paradiddle") and going Home: 2 hits started that song. After a reload: the same, with exactly 2 MIDI messages delivered. Same at 1440 by 800 and 1920 by 1080.

**1.4 Any built-in or pack chart can be started from Home in 20 inputs or fewer, median 10 or fewer. PASS**
- Reading: the shortest pad route for each chart, really played from Home, with the chart that starts checked. Default sort and filter.
- I mapped the Library by walking it with pad hits, then played a route for all 133 charts (83 built-in, 50 pack). 133 of 133 started the right chart on the Play screen, 133 distinct charts.
- Inputs: maximum 14, median 9, mean 9.32. Spread: 5 inputs for 1 chart, 6 for 6, 7 for 16, 8 for 25, 9 for 26, 10 for 23, 11 for 18, 12 for 11, 13 for 6, 14 for 1.
- These routes use two things the app offers: Crash 1 on Home opens the Library in one hit, and lists wrap (Up from the first item goes to the last). See the concerns for the figures without wrapping.

**1.5 Exactly one item is visibly focused at all times on every menu screen. PASS**
- Reading: after every input, the showing menu screen has exactly one element carrying the focus mark. That element must be fully inside the window and inside every clipping container, on top at its centre, and drawn with the white border (or white outline for a typed field). Nothing else may carry a white border or a browser focus ring.
- Checked on every state visit of the pad crawl: 4,421 visits at 1280 by 720 with the pack, 3,601 at 1440 by 800 and 3,601 at 1920 by 1080 without it. No failures.
- Also checked at all three sizes, no failures: titles of 24 long words and of one 120-letter word (Home, Library row, info panel, Ready, Results, Results details, Settings My songs); the chart editor's title field; after clicking Sort and Show; after Tab; mouse resting on another row; empty lists; "All played".
- Also checked at 1280 by 720 only, no failures: every row of "Learn all pads", calibration Results, Progress with runs in it.

**1.6 Each menu screen shows a pad legend of 5 entries or fewer, in the pad colours. PASS**
- Reading: in every state of every menu screen the legend is on screen with 1 to 5 entries. Each entry names the pad now assigned to that action, and its swatch is that pad's own colour (the same colour variable the highway uses).
- Same visits as 1.5. Legend sizes seen: 1 entry (waiting for a menu pad), 2 (Kit Learn), 4 and 5. Never 0, never more than 5. Every swatch matched and every entry was inside the window.
- After reassigning all five pads the legend showed the new names and colours (Kick orange, Hi-hat yellow, Ride blue, Crash 2 purple, Tom 1 yellow).

**1.7 Menu hits softer than velocity 20 are ignored, and two hits on one pad within 150 ms count once. PASS**
- Reading: velocity 19 and below does nothing, velocity 20 acts. A second hit on the same pad 150 ms or less after the first has no effect of its own, including a hit on the pad's other zone. Judged by comparing the whole screen and stored data against a single hit.
- Tested in 12 ordinary menu states (Home; Library headings, categories, songs, info panel; Ready; Ready adjusting tempo; Settings rail, pane, adjusting, Menu pads pane, Kit pane) and on Results.
- Soft: 50 hits at velocity 1 and 19 over every note of every pad changed nothing in any state. Velocity 19 ignored and velocity 20 accepted on each of the five pads.
- Double: for each of the five pads, a second hit 1, 75, 149 and 150 ms later counted once; at 151 and 200 ms it counted twice. Three hits inside the window counted once. Head then rim 100 ms later counted once. Two hits 100 ms apart by the real clock, with no device time stamp, counted once.
- The same holds while waiting for a menu pad. It does not fully hold in Kit Learn; the plan puts that under 1.8, where it is recorded.

**1.8 Kick, hi-hat, ride and Crash 2 do nothing in menus, and no pad hit navigates during a song; the two listening screens only on their conditions. FAIL**
- Reading: "do nothing" means no change to the screen's content, focus, any value or stored data. The kit picture, velocity meter and MIDI monitor on Settings, Kit are left out, since showing hits is their job. For the amendment, each of the five conditions must hold in both listening screens, with 1.7 read exactly as above.
- Non-menu pads, PASS: in the 12 menu states and on Results, loud hits on kick, hi-hat (both zones, open, pedal), ride (bow, edge, bell), Crash 2 (both zones) and three unmapped notes changed nothing, singly and as a flurry.
- During a song, PASS: every note of every pad at velocity 127 and 30, then the five menu pads, during the count-in and during the song: still on Play, same run. Same during calibration. Playing on past the end (all five menu pads, 180 ms apart, for 2.4 s after Results appeared) pressed nothing; pads worked again 650 ms after the last stroke.
- Listening for a menu pad, all five conditions PASS:
  - Only Select opens it (crawl: all 38 entries into a listening state were Select).
  - The row reads "Hit a pad…" and the legend is one entry, "Tom 3 Cancel".
  - It ended by itself after 6.03 s with nothing changed.
  - Velocity 19 was ignored and 20 taken. A double trigger of the new pad counted once. A double trigger of the Select hit that opened it was not taken as the pad. The pedal and unmapped notes were ignored.
  - The Back pad cancelled on all five rows. After Back was moved to Kick, Kick cancelled and led Home.
- Kit Learn, four conditions PASS:
  - Only Select opens it.
  - It says "Hit Crash 1 now. Snare skips, Tom 3 stops.", the focus sits on the row being taught, and the legend shows Skip and Stop.
  - One row ended by itself after 10.04 s. "Learn all pads" with no hit ended after 130 s, one row every 10 s. The mapping was unchanged both times.
  - Tom 3 stopped it on every row but its own; on Tom 3's own row Snare skipped and so ended it. Menu pad notes were not taken by other rows.
- Kit Learn, the condition "test 1.7 still holds" FAILS. Soft hits are ignored, and double triggers of the Skip and Stop pads count once. A double trigger of the pad being taught is not filtered:
  - Teaching the Kick row, Ride struck once (note 51): the table read Kick 51, Ride 59.
  - Teaching the Kick row, Ride struck twice 100 ms apart (51, then its edge 59): Kick 51, 59 and Ride with no note at all. Both hits counted.
  - Teaching the Hi-hat row, Crash 2 struck twice 100 ms apart (57, 52): Hi-hat 57, 52 and Crash 2 with no note. One hit gave Hi-hat 57, Crash 2 52.
  - The same note twice gives the same table as once, because a row cannot hold a note twice. The second hit is still acted on: the row closed 3.15 s after the first hit instead of 3.01 s.
- Why I count this as a failure: in every ordinary menu the app itself treats a pad's two zones within 150 ms as one hit, and `rig/README.md` says double triggers are ignored in Kit Learn "as everywhere else". They are not, and the result differs from a single hit. It is a narrow case; a real double trigger usually repeats the same note, which is harmless here. If the owner decides that two zone notes in Kit Learn are meant to count separately, this entry would pass as it stands.

**1.9 Back works from every screen, and a crawl of every transition finds no dead end. PASS**
- Reading: from every state reachable by pads, pressing Back alone must arrive at Home, and Home must be reachable from every state. On Play, where 1.8 forbids pad navigation, Back means Escape and the Esc button. Home is the root, so Back there only puts the focus on Continue.
- Crawl by MIDI pad hits only, all five pads tried from every state, each state reached from a clean reload:
  - 1280 by 720 with the pack: 886 states, 4,420 transitions.
  - 1440 by 800 and 1920 by 1080 without the pack: 722 states, 3,600 transitions each.
  - No dead end, no state where every pad does nothing, no script errors.
- Back alone reached Home from every state in 5 presses or fewer, with one exception: while Tom 3's own row is being taught, Tom 3 is the pad being heard, so Snare (Skip) leads out. The amendment allows that.
- Play: Escape and the Esc button both returned to Ready. Results: Back returned to Ready by pad, by Escape and by the legend. Retry, Next and Library each went where they say. Calibration Results went back to Settings.
- Keyboard and mouse Back were walked separately through Library (three levels and the info panel), Ready, Play, Results and Settings (rail, pane, adjusting): all worked.

**1.10 The five menu pads can be reassigned in Settings, and the change survives a reload. PASS**
- Reading: all five, by pads alone, to pads that were not menu pads before; afterwards the new pads drive the menus and the old ones do nothing; still so after a reload and after closing and reopening the browser.
- By pads: Up to Kick, Down to Hi-hat, Select to Ride, Back to Crash 2, Info to Tom 1. Stored correctly after each step.
- Before the reload, after it and after a browser restart: the stored assignment was the same, the new pads moved, selected, went back and opened the Library, and Tom 2, Snare, Tom 3 and Crash 1 did nothing.
- "Reset menu pads" by pads restored the defaults, also after a reload. Reassignment by keyboard (arrow right on a row) and by mouse (click a row then hit a pad; the arrow button) also survived a reload. The five pads were always different.

## Concerns outside the tests

- **1.4 depends on wrap-around.** Pressing only Down, the longest route is 22 inputs and the median 12. With wrapping but without the Crash 1 shortcut each route is one input longer, so 15 and 10 (worked out, not run).
- **Two legend entries are the same colour.** Tom 3 (Back) and Crash 1 (Info) are both green; Tom 1 and Hi-hat are both yellow, Tom 2 and Ride both blue. They are the pad colours, so 1.6 passes, but Back and Info differ only by the swatch's shape.
- **Kit Learn can leave a pad with no note.** Seen above for Ride and Crash 2, and teaching Hi-hat with one new note dropped 42 and 22 altogether. A menu pad's last note is protected; other pads are not. I did not test giving a menu action to a pad with no note by keyboard or mouse.
- **"Learn all pads" takes 130 s to end by itself.** For that time Up, Down and Info do nothing; Skip and Stop work.
- **The pause after a song follows the player.** Pads stay held for 1 s after a song ends even if the player has already gone elsewhere by mouse or keyboard, and each stroke in the pause adds 0.6 s. This first looked like dead pads in one of my own checks.
- **The sound hint was not seen.** Headless Chromium let the page make sound with no click, so I never saw "Click once to turn sound on" or a silent cold start. That path is untested here.
- **`rig/README.md` is wrong on one point:** it says double triggers are ignored in Kit Learn as everywhere else.
- **Coverage limits.** The pad crawl treats Ready and Results as the same for every song and does not vary sort, filter or user charts; those were sampled separately. Keyboard and mouse loops ran at one size each. 1.4 was run at 1280 by 720 only.
- **A fault in my own harness, not the app.** My first crawl cleared storage from a script that runs before the page; about one load in ten then saw an empty store. I threw that crawl away and reran with the page clearing its own storage (300 of 300 reloads kept the pack and a changed menu pad).

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r4/`. Run one at a time from that folder with `node <script>`; sizes are optional arguments such as `1440 800`.

| Script | What it covers | Time |
|---|---|---|
| `lib.js` | The stand-in MIDI kit, the on-screen checks, clean reload | |
| `t_basic.js` | 1.1, proof that hits are MIDI, 1.3 fresh | 15 s |
| `t_loop.js pads\|keys\|mouse [w h]` | 1.2 | 1 min each |
| `t_reach.js` | 1.4 (reads the pack in place) | 1 min |
| `t_crawl.js [w h] [nopack]` then `analyse_crawl.js crawl-<size>.json` | 1.9, and 1.5 and 1.6 on every state | 10 to 12 min a size |
| `t_hits.js` | 1.7 and the non-menu pads of 1.8 in 16 states | 2 min |
| `t_play.js` | 1.8 during a song, the pause after it, Results, calibration | 2.5 min |
| `t_listen.js [quick]` | The five conditions of the two listening screens | 4 min (1.5 with `quick`) |
| `t_learn_double.js` | The Kit Learn double trigger, read off the mapping table | 30 s |
| `t_pads.js` | 1.10, with a reload and a browser restart | 20 s |
| `t_misc.js [w h]` | Long titles, mouse and keyboard focus, empty lists, setlist, 1.3 after a reload | 40 s |
| `t_back.js` | 1.9 by keyboard and by mouse, Progress with runs | 1 min |
| `t_packreload.js`, `t_packreload2.js` | The harness storage check | 30 s each |

Outputs of my runs are beside the scripts (`*.log`, `crawl-*.json`, `hits-1280x720.json`). None of them holds pack note data.
