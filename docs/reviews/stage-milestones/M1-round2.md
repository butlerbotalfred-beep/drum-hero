VERDICT: PASS

# M1 review, round 2: Screen flow and pad navigation

- App tested: `/home/claude/drumhero/dist/index.html`, 157,135 bytes, sha256 `ceee661042d8720959b30f02ce200edc32d5627556d9165611e756851d9109a5` (hashed before the first run and again after the last one; unchanged, not rebuilt).
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Where a test was only run at 1280 by 720 the entry says so.
- Everything below is from my own scripts. I did not run `rig/check-stage1.js`. I read `rig/README.md`, `rig/robot.js`, `rig/robot-arcade.js` and `src/`. I did not open anything in `reviews/` (I listed the folder's file names once, to be sure of not overwriting anything, and read none of them).
- The review took far longer than the 45 minutes aimed for, mostly real-time song runs and getting the crawl to finish.
- The verdict depends on how two tests are read (1.8 and 1.9). Both readings are spelled out in their entries, with what I saw under the stricter literal wording, so the verdict can be overruled without rerunning anything.

How hits were sent: a stand-in for `navigator.requestMIDIAccess` is added before the page loads and the app's own "Connect kit" button is clicked. Checked: before Connect a hit has no handler and nothing moves; after Connect the handler on the MIDI input is the app's own `onMidi`; a note-on (0x99, note 45, velocity 90) moves the Home focus; note-off, note-on with velocity 0, control change and aftertouch on the same note move nothing; a note-on on channel 1 is also accepted. Hits in 1.2, 1.3, 1.4 and during songs were sent in real time. The crawl and the menu-state checks of 1.7 to 1.10 sent time-stamped messages without waiting, with stamps 200 to 400 ms apart unless the test was about the gap; the app's 150 ms rule works on those stamps. The test browser refused every request that was not the app file (20 different outside addresses were asked for during the crawl, all by Select on tutorial links, all refused; new tabs were closed at once).

## The tests

**1.1 Exactly six screens exist, and the v2 tab bar is gone. PASS**
- Reading: a screen is a full-window view. Exactly six may exist in the page, no other full-window view or dialog, only one shown at a time; no v2 tab bar markup and no row of items across the top that names the other views.
- Did: counted in the page, then reached all six by pad hits and looked at each of 8 stops. Ran my tab-bar detector on baseline v2 as a control.
- Saw: `section.screen` = home, library, ready, play, results, settings (6, and 6 `.screen` elements in all). `nav`, `[data-view]`, tab elements: 0; none of the six v2 view ids present. Control on v2: tab bar found (Lessons / Play / My songs / Setlist / Progress / Kit setup). Exactly one screen shown at every stop. Same at all three sizes (25 checks per size including 1.3 and the MIDI proof, 0 failures).

**1.2 The loop completes three times in a row with pads only, then keyboard only, then mouse only. PASS**
- Reading: one page session per window size. Each loop starts on Home, goes through the Library to a song, Ready, Play until the song ends by itself, Results, Next (Ready must show the song in the row after the one played), then back to Home, all with that one device. At 1280 by 720 the next song was also played to its end in every loop. I counted inputs per device per loop; the other two counts must be 0.
- Did: pads = MIDI note-ons in real time, keyboard = arrow keys, Enter, Escape, mouse = real clicks at the items' positions (the legend's Back entry to go back). During songs the pad loops kept hitting all nine pads and the keyboard loops kept pressing pad letter keys.
- Saw, 1280 by 720: 9 loops, 18 songs played to their end, 164 checks, 0 failures. Inputs per loop: pads 148 / 155 / 165, keys 154 / 152 / 180, mouse clicks 12 / 12 / 12, the other devices 0 each time. 1440 by 800 and 1920 by 1080 (next song opened on Ready, not played): 9 loops, 9 songs to the end, 128 checks, 0 failures at each size. Focus and legend were checked at every stop (see 1.5, 1.6).
- Notes: the single click on "Connect kit" before the first loop is not part of any loop. My first 1280 by 720 run printed one failure that was my own harness counting its own page as a "new tab"; I fixed the harness and reran the whole test (the first log is kept as `keep_t12_1280_firstrun.txt`).

**1.3 From Home, the suggested song is playing after 2 inputs. PASS**
- Reading: on Home as it is on arrival, two pad hits and nothing else. "Playing" means the Play screen is showing, a run is going on the chart the Continue tile names, and the song clock has passed zero 1.5 s after the count-in.
- Did: Snare, Snare, 250 ms apart, in five situations: fresh profile; after opening another song from the Library and coming Home by Back; Perform mode remembered and the Home focus moved away and back; saved settings pointing at a chart that no longer exists; pack added and a pack song opened last.
- Saw: all five pass at all three sizes. Exactly 2 MIDI messages used each time; after hit 1 Ready, after hit 2 Play, on the chart named on the tile.

**1.4 Any built-in or pack chart in 20 inputs or fewer, median 10 or fewer. PASS**
- Reading: every built-in chart and every pack chart, default sort and filter. Each one is really started from Home by pad hits (real time, 170 ms apart) and the app must be on Play with that chart. Every hit counts, including Select on Ready. My route is the Crash 1 shortcut plus the short way round the wrap-around lists, so my numbers are an upper bound on the minimum.
- Saw (1280 by 720 only; the count does not depend on the window): 83 built-in charts, 50 pack charts (50 files in, 50 charts), 133 tried, 133 started on the right chart. Inputs: min 5, median 9, max 14. Histogram: 5:1, 6:6, 7:16, 8:25, 9:26, 10:23, 11:18, 12:11, 13:6, 14:1. Built-in only: median 9, max 13. Pack only: median 10, max 14. Every chart is in exactly one Library place.

**1.5 Exactly one item is visibly focused at all times on every menu screen. PASS**
- Reading: after every single input, in every sub-state: exactly one element carries the focus mark; at least 98% of its box is inside the window and inside any scrolling box; it is not covered at its centre; it has the white border or outline; nothing else on the screen has a white border or a browser focus ring.
- Did: checked after every input of the pad crawl (see 1.9), after every stop of 1.2, and in a separate script for what pads cannot make: Tab and Shift+Tab, mouse clicks on arrow buttons, Sort and Show, a tutorial link, the chart editor's five fields and three of its buttons, a wheel step, a 23-word title ending in an 80-character word, a banner, and resizing each screen through 1280x720, 1440x800, 1920x1080, 1024x600 and 2560x1440.
- Saw: 0 problems. Looks judged: final crawl at 1280 by 720 13,551; two earlier crawl runs at that size 27,017 and 32,013; 1440 by 800 14,974; 1920 by 1080 14,259; the extra script 113 at each size. Also clean in the capture and Kit Learn states and on Results (both views) and the calibration result.
- Note: in Perform mode the three greyed-out Ready rows can still be focused, and the mark is then drawn at 45% strength. It is still the only marked item (screenshot `shot_1280x720_ready_perform_greyed_focus.png`).

**1.6 Each menu screen shows a pad legend of 5 entries or fewer, in the pad colours. PASS**
- Reading: every menu screen in every sub-state shows a legend of 1 to 5 entries, fully inside the window; each entry names the pad that currently has that action and its swatch is exactly that pad's colour. The pad colours are the v2 ones, which the app also uses for the Play lanes (kick ff8a1f, snare e8333b, Tom 1 f5d020, Tom 2 2f7bff, Tom 3 22c55e, hi-hat f5d020, ride 2f7bff, Crash 1 22c55e, Crash 2 a855f7). Must still hold after pads are reassigned.
- Saw: checked at every look listed under 1.5, 0 problems. Final crawl at 1280 by 720: legends of 1 entry at 43 looks, 2 at 66, 4 at 8,971, 5 at 4,457; never 0, never more than 5; 26 different legends. The crawl reassigns the menu pads many times through the capture state (it ended with Up on Tom 3, Down on Crash 1, Select on Tom 1, Back on Tom 2, Info on Snare) and the names and colours followed every time. 1.10 checks the same with Kick, Hi-hat, Ride and Crash 2 as menu pads.
- Note: Home's legend has four entries and no Back (there is nowhere to go back to).

**1.7 Hits softer than velocity 20 are ignored; two hits on one pad within 150 ms count once. PASS**
- Reading: velocity 1 to 19 does nothing and 20 acts. Two hits on the same pad (any zone) whose time stamps are 150 ms or less apart count once; 151 ms apart counts twice. "Nothing" means the screen text, focus, legend, banner and saved data are all unchanged.
- Did, 1280 by 720, in 15 menu states (Home; Library headings, categories, songs, info panel; Ready; Ready adjusting tempo; Settings rail, rows, adjusting a value, Kit rows, Menu pads rows; Results stars and details; calibration result) plus the two listening states.
- Saw, in every state: 33 hits at velocity 1, 10 and 19 on all zones of the five menu pads change nothing; on the Down pad velocity 19 does nothing and 20 acts; pairs 1, 30, 100, 149 and 150 ms apart count once, 151 and 200 ms count twice; head then rim of one pad 60 ms apart counts once. Waiting for a menu pad: Select followed by the same pad 100 ms later is not taken as the answer, and 16 soft hits are not taken. Kit Learn: Select plus 100 ms does not skip the first row, soft hits teach nothing, Select twice 120 ms apart skips one row. Across screens: on Home, Select and a second Select 100 ms later opens Ready and does not start the song. The script's 95 checks (1.7 and 1.8 together) had 0 failures.
- Notes: three hits 150 ms apart count as two (the second is dropped, the third is 300 ms after the first counted one). The test does not cover this. In my first run one line expected the wrong screen because I had miscounted my own hits; corrected and rerun (first log kept as `keep_t17_18_firstrun.txt`).

**1.8 Kick, hi-hat, ride and Crash 2 do nothing in menus, and no pad hit navigates during a song. PASS, on the reading below**
- Reading: with the default pads, on every menu screen and sub-state, a hit on any zone of those four pads at any velocity changes nothing at all (no move, no value, nothing saved). I made two exceptions and one allowance:
  - Exceptions: the two Settings states the player starts on purpose and whose whole job is to hear a pad, "Hit a pad…" for a menu pad and Kit Learn. For these I required that only a deliberate Select starts them, the screen says so, they end by themselves, 1.7 holds in them, and there is a pad way out.
  - Allowance: the MIDI monitor and kit picture in Settings, Kit, which show every hit and change nothing.
  - "During a song" includes the count-in, a Perform run, a looped run, the calibration run and the moment the song ends.
- **Under the bare wording this test would FAIL.** In "Hit a pad…" a kick at velocity 20 becomes the row's menu pad (seen: Up became Kick), and in Kit Learn a kick while Crash 2 is being taught is learnt as Crash 2 and Kick is left with no note. I did not use that reading because it would also forbid teaching the kick its own note anywhere in Settings. The capture state could have been built without listening (the rows already step through the nine pads with the arrows), so whoever owns the plan may want to rule on this.
- Saw, menus (1280 by 720, the same 15 states as 1.7): in each, 66 hits on kick, hi-hat (closed, open, pedal), ride (bow, edge, bell) and Crash 2 (both zones) at velocity 127, 64 and 20 change nothing, and 11 notes that belong to no pad change nothing. In "Hit a pad…" the hi-hat pedal and unmapped notes are not taken.
- Saw, songs: four runs with a hit every 110 to 170 ms on every pad and zone from the count-in to the end (144 hits in a practice run, 149 in Perform, 260 in a run looped twice, 85 in the calibration run): Play was never left and each run ended by itself. Carrying on for 4 s past the end (17 hits on the menu pads, 240 ms apart) pressed nothing on Results. In the crawl the five menu pads were hit on Play at 14 visits and never left it. The 1.2 pad loops hit all nine pads through 18 songs.

**1.9 Back works from every screen, and a crawl of every transition finds no dead end. PASS, with two exceptions noted**
- Reading: Back is tried with the Back pad, Escape, Backspace and the mouse from every screen and sub-state. A dead end is a state where none of the five pads changes anything, or from which Home cannot be reached, or from which Back alone, pressed repeatedly, does not reach Home. Play is judged with the inputs the plan leaves it (1.8 forbids a pad).
- Crawl (1280 by 720; built-in charts, the 50 pack charts, one imported song of my own with a very long title, three setlist songs): every state the five pads reach, each of the five actions tried in each, all by MIDI note-ons on whichever pads the app had assigned at that moment. 933 menu states (Home 5, Library 794, Ready 21, Settings 113) plus Play; 4,665 state-action pairs. The crawl tried 4,578. It could not get back to the other 87: Back and Info on the Close line of 41 pack-song info panels (82 pairs) and 5 pairs on Remove rows of the Setlist section. A second script did those by hand, on all 50 pack songs and on a three-song setlist (106 pairs, all fine). Results can only be reached by finishing a song, so a third script did all 30 pairs there (3 buttons, 2 views, 5 actions; 12 songs to the end) and all 10 on the calibration result (4 runs).
- Saw: no state where nothing works; Home reachable from every state; Back alone reaches Home from every state but one, in at most 5 presses (1 press from 23 states, 2 from 92, 3 from 209, 4 from 564, 5 from 2; the 41 Close lines done by the second script take 4). No page errors, no dialogs.
- Back by four devices from 22 situations (every Library level, both info panels, Ready opened three ways, adjusting on Ready and in Settings, Settings rail and rows, waiting for a menu pad, Kit Learn, Settings reached from an empty Library heading or the empty Setlist tile, a running song, a running calibration): 88 checks, all as expected. From deep places Back alone needs 3 to 5 presses.
- Exceptions, both by design and both shown by the legend:
  1. On Play the Back pad does nothing (1.8). Escape, Backspace and the Esc button leave, and a song ends by itself. A player at the kit cannot leave a song early.
  2. In Kit Learn, on the row of the Back pad itself, the Back pad is taken as teaching and does not stop. The legend then shows only "Snare Skip". Ways out seen: Select skips at once; the row moves on 3 s after a hit and 10.0 s with no hit; Escape stops. On the next row Back stops again.
- Limit: the crawls at 1440 by 800 and 1920 by 1080 ran 2.5 minutes each and are partial (1,439 states seen, 2,341 pairs untried, no dead end among those tried). The complete crawl is at 1280 by 720.

**1.10 The five menu pads can be reassigned in Settings, and the change survives a reload. PASS**
- Reading: each of the five can be moved, with pads only, including onto the four pads that are not menu pads by default; afterwards the new pads drive every menu, the old ones do nothing, the legend follows; all of it still true after a page reload. Also tried by keyboard and by mouse.
- Did and saw (42 checks, 0 failures, at each of the three sizes): by pads, Up to Crash 2, Down to Ride, Select to Hi-hat, Back to Kick, Info to Tom 1, each row showing "Hit a pad…" with a one-entry legend while waiting. Saved as exactly that. New pads drive Home, Ready and Library; the old defaults do nothing. After reload: same saved pads, legend names and colours right on Home, Library, Ready, the new pads drive the menus, a song starts with the new Select pad, the new menu pads hit during it do not navigate, the old pads still do nothing. A pad already in use swaps places. The Back pad on the Back row cancels. "Reset menu pads" by pad restores the defaults, which also survive a reload. Keyboard (Right arrow on a row; Enter then a pad key) and mouse (the row's arrow button) changes survive a reload too. Damaged saved values come up as five different real pads.

## Concerns outside the tests

1. **The two listening states take any pad** (see 1.8). A stray kick while "Hit a pad…" is showing becomes a menu pad, and while a Kit Learn row is waiting it is learnt into that row and removed from Kick. Both are undone from the kit (Reset menu pads, Reset to Roland defaults). Menu pads could not be lost in anything I tried.
2. **No way to leave a song from the kit.** A long song looped 8 times has to be played out or stopped at the computer.
3. **Back and Info look alike in the legend.** Tom 3 and Crash 1 are the same green (22c55e) in the v2 palette; Tom 1 and hi-hat share yellow, Tom 2 and ride share blue. The legend tells them apart only by a dot against a diamond, and by name.
4. **The legend is not always the whole truth.** Back on Home moves the focus back to Continue although Home shows no Back entry. Info inside an info panel closes it although it is not shown. In Perform mode the greyed Section, Tempo and Loop rows show "Snare Change" but Select does nothing. Up and Down are shown on a one-item list where they do nothing.
5. **"Show: Not played" hides played songs from the Library.** Changing that setting from Home and coming back took 10 pad hits, so a played chart that is not the Continue song would need up to 24 inputs in that state (10 measured plus the measured route of up to 14; not run end to end). 1.4 was measured with the default filter.
6. **The pad hold after a song is 1 s**, stretched by 0.6 s after each stroke. A Snare stroke that lands just after that presses Retry, which starts the song again with no question.
7. **Sound without a click**: the builder says Chrome keeps sound off until one click or key press. I could not see this here; headless Chromium ran audio without one. Worth one check in real Chrome with the kit reconnecting by itself.
8. **Tutorial links by pad** call `window.open`. Real Chrome may block that for a pad hit. The app has a banner for it; I could not trigger a real block.
9. Small things: a title that fits on an unfocused Library row can be cut when the row is focused, because the focused row uses bigger type ("Verse pocket with cross-…"). An imported one-bar song shows "1 bars". A saved `menuPads` value that is a string loads as five correct pads but leaves stray keys in the saved object.
10. 1.4, 1.7, 1.8, the Back checks and the complete crawl were run at 1280 by 720 only. 1.1, 1.2, 1.3, 1.5, 1.6 and 1.10 were run at all three sizes.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r2/`. Run from that folder, one at a time, as `node <script> [width height]`. Logs are the `out_*.txt` files beside them; `keep_*.txt` are earlier runs; `shot_*.png` are screenshots.

| Script | What it does | Time |
|---|---|---|
| `lib.js` | harness: simulated kit, outside requests refused, the focus and legend judge | |
| `t11_13.js W H` | MIDI proof, 1.1, 1.3 | 1 min |
| `t12.js W H full` or `lite` | 1.2 (full also plays the next song) | 5.5 or 2.5 min |
| `t14.js` | 1.4, all 133 charts; adds the pack from its folder, read in place | 8 min |
| `t_crawl.js W H minutes` | pad crawl for 1.5, 1.6, 1.9; writes `out_crawl_WxH.json` | stops when done, about 2.5 min |
| `t_crawl_rest.js` | the 87 pairs the crawl could not get back to | 1 min |
| `t_results_all.js` | every pair on Results and the calibration result | 5 min |
| `t15_extra.js W H [shots]` | 1.5 and 1.6 by mouse, Tab, editor, resizing, long title | 20 s |
| `t17_18.js` | 1.7 and 1.8 in every menu state and during songs | 3.5 min |
| `t17_fix.js` | double triggers across screens; three hits 150 ms apart | 5 s |
| `t19_extra.js` | Back by four devices from 22 situations | 3.5 min |
| `t_learn_back.js` | Kit Learn on the Back and Select pads' own rows | 40 s |
| `t110.js W H` | 1.10 | 6 s |
| `t_probe.js` | probes for concerns 4, 5 and 7 | 40 s |

The pack was only ever loaded through the app's own folder chooser into throwaway browser profiles. My logs and the crawl file hold pack file names (as chart titles) and counts, no note data.
