VERDICT: FAIL

# M1 review, round 7: Screen flow and pad navigation

- App tested: /home/claude/drumhero/dist/index.html
- sha256: cb66bfffd98240de4d8fb5b72e836bc5c61cf8b9e9b0db5bf0d9f5652fc6b163 (171,943 bytes; not rebuilt, not changed)
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Tests 1.5, 1.6 and 1.9 were run at all three. Tests 1.1 to 1.4, 1.7, 1.8 and 1.10 were run at 1280 by 720 only (they do not depend on layout).
- All checks are my own scripts (Playwright, Chromium, one browser at a time). I did not run the builder's check script. Pad hits were sent as MIDI note-on messages (0x99, note, velocity) to a stand-in MIDI input that the app picked up through its own Connect kit button. I confirmed the app's own handler was the one attached, that hits sent before connecting were dropped, and that note-off, velocity-0 note-on, CC and aftertouch messages do nothing.
- No page errors or console errors in any run.

Ten tests: 8 pass, 2 fail. Both failures come from one defect, in Kit Learn (see 1.7 and 1.8).

## The defect that fails the milestone

In Settings, Kit, when the Learn button of the **Snare** row or the **Cross-stick** row is chosen with the Snare pad (the Select pad), a second trigger of that same stroke 150 ms or less later is not ignored. It is taken as the note being taught. So two hits on one pad within 150 ms count twice: once as Select, once as a taught note.

Seen on the real clock, one snare stroke sending note 38 twice:

| Row | Gap | Result |
|---|---|---|
| Cross-stick | 33 ms | Mapping changed and saved: Snare "38, 40" became "40", Cross-stick "37" became "38". After a reload the snare head (38) resolves to cross-stick. |
| Cross-stick | 148 ms | Same change. |
| Snare | 31 ms | The second trigger is taught (the row already had 38, so the mapping is unchanged), and learning ends 3 s later as if the player had hit the pad. |
| Kick (control) | 31 ms | Correct: second trigger ignored, still learning Kick, nothing stored. |

With device time stamps the same happened for 38 then 38 at 100 ms, 38 then 40 at 60 ms (taught, mapping unchanged), and 38 then 37 at 60 ms on the Snare row (Snare became "37" only, Cross-stick became empty, so the snare head 38 was left unmapped and would no longer work as Select).

The double-trigger guard in Kit Learn only compares against the last hit that was taught. It does not know about the Select stroke that opened the listening, when the row being taught belongs to the Select pad itself. On every other row the stroke is recognised as the Select pad and is debounced correctly.

## Tests

**1.1 Exactly six screens exist, and the v2 tab bar is gone. PASS**
- Reading: the page holds exactly six screen elements, one shown at a time, and nothing like the v2 bar of six tab buttons exists.
- Seen: six `section.screen` elements (home, library, ready, play, results, settings), no other `section`, one visible at a time in every state of every crawl (about 10,500 state checks, never 0 or 2 screens). No `nav`, tab, tablist or dialog element. The v2 baseline has a `nav` with six buttons (Lessons, Play, My songs, Setlist, Progress, Kit setup); the new app has none.

**1.2 The loop Home, Library, Ready, Play, Results, next song, three times in a row, pads only, keyboard only, mouse only. PASS**
- Reading (strict): each loop starts on Home, goes through the Library tile (not the Crash 1 shortcut), picks a song, plays it to its natural end, chooses Next on Results, and must land on Ready for a different song; then it returns Home with the same device and starts again. No other device may be used during a mode.
- Pads only: 3 loops, 42 MIDI messages in total, no click or key at all (the kit connected by itself because MIDI permission was already granted to the profile). Songs: Single Stroke Roll (14.6 s), Single Stroke Four (16.3 s), Single Stroke Seven (21.3 s); each Next opened the following song; 4 Backs to Home each time.
- Keyboard only (arrows, Enter, Escape): 3 loops, 0 MIDI messages.
- Mouse only (clicks on tiles, rows, buttons and the legend's Back entry): 3 loops, 0 MIDI messages.
- 3 runs logged in each mode.

**1.3 From Home, the suggested song is playing after 2 inputs. PASS**
- Reading: on arriving at Home, two pad hits (Snare, Snare) must leave the Play screen showing with a run in progress for the song named on the Continue tile.
- Fresh profile: Continue named "Verse pocket with cross-stick"; after hit 1 Ready for it; after hit 2 Play, run in progress for g-verse, still running 1.5 s later. 2 MIDI messages.
- After opening another song (18. Triple Paradiddle) and going Home: same, for that song. Same again after a reload.

**1.4 Any built-in or pack chart can be started from Home in 20 inputs or fewer, median 10 or fewer. PASS**
- Reading: from Home as it arrives (focus on Continue), with default sort and filter, the shortest pad route to each chart, counting every hit up to and including the one that starts the song. I did not use Continue, Setlist or Warm-up as shortcuts. Each route was actually played as MIDI hits and the run checked to be for the right chart.
- Pack loaded: 133 charts in the Library (83 built-in, 50 pack, 133 different ids). All 133 started.
- All: min 5, max 14, median 9. Built-in: max 13, median 9. Pack: max 14, median 10. Without the pack: 83 charts, max 13, median 9.
- Counts by route length (all): 5:1, 6:6, 7:16, 8:25, 9:26, 10:23, 11:18, 12:11, 13:6, 14:1.
- The 11 longest and a few others were repeated in real time (170 ms between hits): all started.
- Note: this depends on two things the app provides, the Crash 1 shortcut from Home to the Library and lists that wrap. A player who goes through the Library tile and only ever presses Down needs up to 23 inputs, median 13.

**1.5 Exactly one item is visibly focused at all times on every menu screen. PASS**
- Reading: after every input, in the one visible menu screen, exactly one element carries the focus mark; no other visible element anywhere carries it; it lies wholly inside the window, is not cut by a scrolling box, is not covered; and no button keeps the browser's own focus ring. "At all times" was also sampled on every animation frame during the random walks.
- Breadth-first crawl with pads from Home, pack loaded plus one hand-made chart with a 25-word title, run to exhaustion at each of the three sizes: 709 states, 3,455 transitions, about 3,490 state checks per size (home 56, ready 232, library 2,688, settings 512). Problems: none at any size.
- Random walks with pads (including reassigned menu pads and stray non-menu hits): 4,000 and 2,500 inputs at 1280 by 720, 2,500 at 1920 by 1080. Frame sampler: 8,543 + 4,776 + 4,997 frames, 0 with a focus count other than one.
- Results (which the crawl cannot reach without a finished song): 9 states at each size including the details view: one focus each time.
- The focus mark is a white border with a glow and larger text; I looked at one screenshot (Library, 1280 by 720) and it is plain to see.
- Not covered: the chart editor fields (mouse and keyboard only) and states reached only by the mouse wheel.

**1.6 Each menu screen shows a pad legend of 5 entries or fewer, in the pad colours. PASS**
- Reading: in every state of every menu screen the legend is on screen with 1 to 5 entries, each with a visible swatch whose colour is the app's colour for the pad it names (the same CSS colour the highway and the kit picture use, which are also the v2 colours), no pad named twice.
- Checked in the same crawls and walks as 1.5 at all three sizes: no problems. Legends seen have 4 entries on Home, 4 or 5 in the Library, Ready, Results and Settings, 1 while waiting for a menu pad ("Tom 3 Cancel"), 1 or 2 in Kit Learn.
- After reassigning, the legend names and colours follow the new pads (for example "Crash 2 Up" purple, "Kick Select" orange).
- Colours: Snare red, Tom 1 yellow, Tom 2 blue, Tom 3 green, Crash 1 green, Crash 2 purple, Kick orange, Hi-hat yellow, Ride blue. Three pairs share a colour, as in v2; cymbals are drawn as a diamond and drums as a circle.

**1.7 Menu hits softer than velocity 20 are ignored, and two hits on one pad within 150 ms count once. FAIL**
- Reading: on every menu state, a hit on any menu pad with velocity 1 to 19 changes nothing and velocity 20 is accepted; a second hit on the same pad (any zone) stamped 150 ms or less after the first has no effect of any kind, wherever the first hit led.
- Passing parts:
  - Soft hits: on 13 menu states (Home, Library headings, categories, songs, info panel, Ready, Ready adjusting, Settings rail, pane, adjusting, Kit, Menu pads, Progress) plus Results, 20 hits at velocity 1, 10 and 19 (including rim and edge notes) changed nothing; velocity 20 was accepted. (On the Progress pane my "velocity 20 moves the focus" check reported a miss because that pane has one item, so Down returns to it; that is my check, not the app.)
  - Double triggers on Home with device stamps: gaps of 1, 50, 100, 149 and 150 ms moved the focus one step; 151 and 200 ms moved it two. Head then rim (45, 47) 60 ms apart counted once. On the real clock: same instant and 101 ms counted once, 191 ms twice.
  - Snare twice 120 ms apart on Home opened Ready and did not start the song.
  - Same result on Library (4 levels), Ready, Settings (4 states) and Results.
  - While waiting for a menu pad: soft hits ignored; kick twice 100 ms apart assigned kick once and the second hit did nothing; the Select stroke's own double trigger did not get assigned.
  - Kit Learn on the Kick row: soft hits ignored; notes 70 and 71 100 ms apart taught one note.
- Failing part: the defect described at the top. Selecting Learn on the Snare or Cross-stick row with a snare that double-triggers counts the stroke twice, and on the Cross-stick row it rewrites and saves the mapping.

**1.8 Kick, hi-hat, ride and Crash 2 do nothing in menus, and no pad hit navigates during a song; the two listening screens may hear any pad (amended). FAIL**
- Reading: "do nothing" means no change to the screen text, focus, legend, message strip, stored data or mapping. The amendment's five conditions are each required.
- Passing parts:
  - On 13 menu states, 45 hits each (kick, closed and open hi-hat, pedal, ride, bell, Crash 2 with both notes, unmapped notes; velocities 20, 90, 127) changed nothing. No "click for sound" message was raised by them. In Settings, Kit, the kit picture and the MIDI monitor do show the hit; nothing else changes.
  - During a song: 310 MIDI messages (every pad at four velocities, the menu pads repeatedly, then all 128 note numbers) across the count-in and the song; the Play screen and the same run stayed (69 checks, 0 changes). Tom 3 during the count-in did not leave. The calibration run also ignored pads. Escape and the Esc button leave a song.
  - Playing on past the end: Snare and Tom 3 alternately every 170 ms through the end of a song and for 4 s after; the screen stayed on Results with the focus on Retry, one run logged. After a 0.7 s pause Tom 3 went Back.
  - Only a deliberate Select opens the listening: on a Menu pads row and on a Learn button, Up, Down, Back, Info, kick, hi-hat, ride and Crash 2 did not start it; arrow keys did not either.
  - The screen says it is listening: the row reads "Hit a pad…" with the note "Tom 3 cancels"; Kit Learn reads "Hit Kick now. Snare skips, Tom 3 stops." and "Hit it now…".
  - They end by themselves: waiting for a menu pad ended after 6,010 ms; Kit Learn ended 3,001 ms after a taught hit and after 10,009 ms with no hit; Learn all pads with no hit ended after 131 s, mapping unchanged.
  - A pad leads back out: Tom 3 cancels the wait (also on the Back row) and stops Kit Learn; on the Tom 3 row, where Tom 3 is the pad being taught, the legend shows "Snare Skip" and Snare leads out.
  - The menu pads were never lost: in the crawl, 16 states reached with reassigned pads all got Home with whatever pad was Back at that moment.
- Failing part: the condition "test 1.7 still holds in them" is not met in Kit Learn (the defect at the top). By the wording of the amendment the listening screen is allowed only if that condition holds, so 1.8 fails with it.

**1.9 Back works from every screen, and a crawl of every transition finds no dead end. PASS**
- Reading: from every state of every screen, Back (Tom 3, Escape, Backspace, or the legend's Back entry) goes one step toward Home; every state reached by any sequence of the five menu pads can get Home; and the Back pad alone gets Home from every menu state. Play is left with Escape or the Esc button only, because 1.8 forbids pads there. Home is the root: Back there stays on Home (and Home shows no Back entry).
- Crawl (all five pads from every state, each path replayed from Home, run until no new state was found), at each of the three sizes: 709 states, 3,455 transitions; 0 states that cannot reach Home; most Backs needed 5; both Play states (song, calibration) left by Escape to Ready and Settings.
- One state where the Back pad does not go back: Kit Learn on the Tom 3 row, where Tom 3 is the pad being taught. The legend there shows only "Snare Skip", Snare leaves it, and it ends by itself. I read that as allowed by the 1.8 amendment, not as a dead end.
- Random walks: 224 tries of "Back pad only until Home" from wherever the walk was: 0 failed, at most 5 Backs.
- Results: Retry, Next, Library, Back and Details each led where they should; Library opened on the song just played and Tom 3 led Home in 3.
- Escape, Backspace and the mouse (legend Back, Esc button on Play) each went back correctly from the Library info panel, songs, categories, headings, Ready, Ready adjusting, Settings adjusting, pane and rail, Play, and the wait for a menu pad.
- Not crawled: states after menu pads were reassigned were checked for Back only, not expanded; the chart editor; mouse-only paths beyond those above.

**1.10 The five menu pads can be reassigned in Settings, and the change survives a reload. PASS**
- Reading: all five actions can be moved to other pads using the pads themselves, the new pads then drive the menus and the old ones do not, and all of it is the same after a reload.
- With pads only, in Settings, Menu pads: Up to Crash 2, Down to Ride, Select to Kick, Back to Hi-hat, Info to Tom 1. Stored value matched. Ride moved down, Crash 2 up, Tom 1 opened the Library from Home, Kick selected, Hi-hat went back; Tom 2, Snare, Tom 3 and Crash 1 then did nothing.
- After a reload: same stored value, same behaviour, legend shows the new names and colours. A new tab in the same profile had them too.
- "Reset menu pads", chosen with the reassigned pads, restored the defaults and that survived a reload.
- Mouse arrows and keyboard left and right arrows on a row also change the pad (a pad in use swaps), and that survived a reload with five different pads.

## Concerns outside the tests

1. The same hole probably exists inside "Learn all pads": when Snare (Skip) moves the teaching on to the Snare row, a double trigger of that skip stroke would be taught. I read this in the source and did not run it.
2. Kit Learn on a menu pad's own row can re-teach that pad to a note that leaves its head unmapped (seen above: Snare became "37" only). The pad still has a note, so it is not lost, but the player would have to find it. This came from the double-trigger defect; done on purpose it is the intended behaviour.
3. "Learn all pads" takes 131 s to end by itself (13 rows of 10 s). The Back pad stops it at any time except on the Tom 3 row, where Snare skips.
4. Pads-only use still needs one click the first time: Chrome asks for MIDI permission through the Connect kit button, and sound needs one click or key press (the app says so in a message). With permission already granted the kit connects by itself.
5. Three hits on one pad at 0, 100 and 200 ms count as two (the first and the third). Each pair within 150 ms counts once, so the test is met, but a pad that rings for longer than 150 ms can step twice.
6. After a song ends pads are ignored for 1 s, and after a quit for 0.5 s; strokes in that pause extend it by 0.6 s. A player who keeps tapping never gets through until they stop for about 0.6 s. This worked as described.
7. Hi-hat and Tom 1 share yellow, Ride and Tom 2 share blue, Crash 1 and Tom 3 share green. With default pads the legend shows Tom 3 (green circle) and Crash 1 (green diamond) side by side; only the shape and the name tell them apart.
8. In Settings, Kit, the kit picture and MIDI monitor react to every hit, including pads that are ignored. I did not count that as "doing something" for 1.8.
9. Test 1.4 passes only with the wrap-around and the Crash 1 shortcut; nothing on Home's tiles says the lists wrap.
10. Test 1.2 was run at one window size and with short rudiments only; I did not play notes during those songs.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/ . Run each with `node <script> [width] [height]` from any directory; sizes default to 1280 720.

- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/lib.js : the stand-in MIDI input, pad senders, the screen reader and the 1.5 / 1.6 checker.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/t11_12_13.js : tests 1.1, 1.2, 1.3 (about 3 minutes).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/t14.js : test 1.4, every chart (reads the pack in place through the app).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/t17.js : test 1.7 on the menu screens. Reports 1 miss on the Progress pane that is the script's own (single-item pane).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/t18.js : test 1.8 and the listening-screen conditions; add `long` as a third argument for the Learn all pads timeout (`node t18.js 1280 720 long`). Reports 7 misses: 5 are the defect; 2 are the script's own (a wrong text pattern for "Up ◀ Kick ▶", and a check made before the song had ended).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/t18b.js : real-clock confirmation of the defect and of the end-of-song pause.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/crawl.js : breadth-first crawl for 1.5, 1.6, 1.9 (`node crawl.js <w> <h> <seconds budget>`; about 2.5 minutes a size; writes crawl-<w>x<h>.json beside it, which holds state names and edges only).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/t15_16.js : random walk (`node t15_16.js <w> <h> <steps> <seed>`). The first run's "covered at its centre" reports came from my own check sampling the rounded corners; fixed in lib.js before the later runs.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/t19_110.js : Results, Back by keyboard and mouse, and test 1.10 (add `short` as a third argument for the Results part only).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r7/longchart.drumhero.json : my own test chart with a long title (no pack data).

No pack file or pack note data was copied anywhere; the pack was loaded only into throwaway browser profiles through `#packDir`.
