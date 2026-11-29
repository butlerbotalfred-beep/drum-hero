VERDICT: FAIL

# M1 review, round 3: Screen flow and pad navigation

Nine of the ten tests passed. Test 1.5 failed: after "Import MIDI" in Settings, My songs, no item on the Settings screen is visibly focused. One more serious problem is listed under "Concerns outside the tests": Kit Learn can leave the Snare (the default Select pad) with no note, so pads can no longer select anything.

- App tested: `/home/claude/drumhero/dist/index.html`, sha256 `eb06e924d8b28d11f401f57916f38ea13b9bf9b0a02e1f763337db5dab97d60b` (same before and after; not rebuilt, nothing under the project changed except this report).
- Window sizes: 1280 by 720 (every test), 1440 by 800 and 1920 by 1080 (tests 1.1, 1.3, 1.5, 1.6 and a second crawl at 1440 by 800). Tests 1.2, 1.4, 1.7, 1.8 and 1.10 were run at 1280 by 720 only.
- Hits were sent as MIDI note-on messages (status 0x99) to the handler the app itself put on a simulated input after its "Connect kit" button was pressed. I checked this: before Connect nothing is delivered; after it the handler is the app's own `onMidi`; note-off, note-on with velocity 0, control change and aftertouch do nothing; a note-on moves the focus.
- The review took about two and a half hours, not 45 minutes.

## Tests

**1.1 Exactly six screens exist, and the v2 tab bar is gone. PASS**
Reading: six top-level screens, one shown at a time, and nothing like the v2 row of screen buttons.
The page has six `section.screen` elements (home, library, ready, play, results, settings) and exactly one is visible, at all three sizes. There is no `nav`, `header`, tab or `data-view` element. The v2 file has a tab bar of six buttons (Lessons, Play, My songs, Setlist, Progress, Kit setup); none of those appear as buttons on any screen I visited. Two crawls (99,595 painted frames in all) never saw two screens or no screen showing.

**1.2 The loop completes three times in a row using pads only, then keyboard only, then mouse only. PASS**
Reading (strict): each loop starts on Home, goes through the Library to Ready, plays a song to its end, reaches Results, chooses Next, and the next song is then played to its end as well; then Back to Home, and again, three times, with one input method only. A fresh browser for each method.
- Pads: 3 loops in 125 s, 6 songs finished, 48 MIDI messages, no other input after the one click on "Connect kit".
- Keyboard (arrows, Enter, Escape): 3 loops in 116 s, 6 songs finished, no kit attached, 0 MIDI messages.
- Mouse (tiles, rows, buttons, the legend's Back entry): 3 loops in 115 s, 6 songs finished, no kit attached.
Each loop showed home, library, ready, play, results, ready (a different song), play, results, home. No page errors. Run at 1280 by 720 only.

**1.3 From Home, the suggested song is playing after 2 inputs. PASS**
Reading: two MIDI hits from Home as it first appears; "playing" means the Play screen is up, a game is running, its clock is advancing, and the song is the one named on the Continue tile.
At all three sizes: fresh profile, Snare twice: after 1 input Ready, after 2 Play with "Verse pocket with cross-stick", clock running (3 s later it had passed its fifth note). After opening another song (18. Triple Paradiddle) and going Home the tile named it and two hits played it; the same after a reload. Also with the kit attaching by itself (MIDI already allowed, no click or key): two hits played the song.

**1.4 Any built-in or pack chart can be started from Home in 20 inputs or fewer, and the median is 10 or fewer. PASS**
Reading: every one of the 83 built-in and 50 pack charts, each started from Home with pad hits only, counting every hit until the song is running; fresh profile, default sort, pack added through `#packDir`.
All 133 started, each confirmed on Play with the right chart and with exactly the counted number of MIDI messages.
- All 133: fewest 5, median 9, most 14. None over 20. 36 need more than 10.
- Built-in (83): median 9, most 13. Pack (50): median 10, most 14.
My routes are the short way round the wrapping lists; a shorter route may exist, so these are upper limits. Not tested with Sort set to Name or Difficulty, which moves songs within a category.

**1.5 Exactly one item is visibly focused at all times on every menu screen. FAIL**
Reading: on every menu screen exactly one item carries the focus mark, and that item is on screen, inside its scrolling box and not covered.
What fails: Settings, My songs, click "Import MIDI", choose a file (real file chooser, a one-bar MIDI file of my own). The chart editor opens by itself and the pane scrolls down to it. The one focused item, "Import MIDI", is scrolled out of sight, so nothing on the Settings screen is visibly focused. It stays that way until the next input (still so 2 s later).
- 1280 by 720: focus box at -126..-77, pane 62..669.
- 1440 by 800: -140..-86, pane 70..742.
- 1920 by 1080: -183..-113, pane 93..1003. A screenshot shows the rail with "My songs" in yellow and no focus mark anywhere.
The same code path is taken by Enter on "Import MIDI", and I expect by "New chart" (not run).
Everything else I tried held: two pad crawls (332 states, 0 problems in any state, 0 of 99,595 frames with a focus count other than one); every item of every Settings section, every row of every pack category, the info panels, a 150-character title with no spaces, long section names, messages showing, the mouse resting on another item, the Sort and Show buttons, the mouse wheel, resizing through the three sizes, a reload, the empty "All played" list, a field being typed in, and opening the editor from a song's Edit button with pads, keys and mouse.

**1.6 Each menu screen shows a pad legend of 5 entries or fewer, in the pad colours. PASS**
Reading: every menu screen and sub-state shows one legend with 1 to 5 entries, each fully on screen, each named after the pad now assigned to that action and with a swatch in the colour the app uses for that pad.
Checked in every state of both crawls and in all the states listed under 1.5, at three sizes, and after reassigning all five pads: no problems. Home shows 4 entries, lists 4 or 5, waiting for a menu pad 1, Kit Learn 1 or 2.
Note: the app's pad colours repeat. Tom 3 and Crash 1 are the same green, Tom 1 and hi-hat the same yellow, Tom 2 and ride the same blue. With the default pads, Back and Info are both green and differ only in shape (circle and diamond).

**1.7 Menu hits softer than velocity 20 are ignored, and two hits on one pad within 150 ms count once. PASS**
Reading: velocity 19 and below does nothing and 20 acts; a second hit on the same pad up to and including 150 ms after an accepted one does nothing. Checked by comparing everything the screen shows and stores, in 15 menu states (Home, Library headings, categories, songs and info, Ready and Ready adjusting, Settings rail, pane, adjusting, Kit pane, Menu pads pane, Results and Results details), for each of the five menu pads.
- Velocities 1, 10 and 19: ignored 225 of 225.
- Velocity 20 did the same as a normal hit: 75 of 75.
- Two hits 40, 149 and 150 ms apart (stamped), and 90 ms apart in real time: counted once 300 of 300. A soft touch followed 60 ms later by a real hit counted once, 75 of 75.
- 151, 160 and 200 ms apart counted twice. Five hits 100 ms apart counted three times.
In the two listening screens: while waiting for a menu pad, hits at 5 and 19 and two non-pad notes changed nothing, and kick twice 100 ms apart was taken once (Up became kick and the focus did not move). In Kit Learn, hits at 5, 10 and 19 taught nothing, the Select pad twice 100 ms apart skipped one row, and a new note twice 100 ms apart was stored once.

**1.8 Kick, hi-hat, ride and Crash 2 do nothing in menus, and no pad hit navigates during a song; the two listening screens may hear any pad. PASS**
Reading: "do nothing" means no menu action: no focus move, no selection, no screen change, no setting, mapping or setlist change, no message. I did not count the MIDI monitor and kit picture in Settings, Kit, which record every hit. A reading under which nothing at all may be displayed would fail there; the owner may want to rule on that.
- Kick, hi-hat, ride and Crash 2 at velocities 20, 90 and 127, each twice, plus the hi-hat pedal and two unmapped notes, in the same 15 menu states: nothing changed, 225 of 225.
- During a song: 81 hits on all nine pads from the count-in on, 0 navigated. Both crawls: 15 pad transitions tried on Play, all stayed. 16 hits played from 0.6 s before the end to 1.6 s after it pressed nothing on Results; pads worked again afterwards.
- Amendment conditions, all seen:
  - Only Select opens them: in both crawls every entry into either listening state was by Select; on the Menu pads row the other eight pads did not open it; walking the 18 items of the Kit pane hitting Crash 1, kick, hi-hat, ride and Crash 2 started learning 0 times.
  - The screen says it is listening: the row reads "Hit a pad…" with a legend of "Tom 3 Cancel"; Kit Learn shows "Hit Crash 1 now. Snare skips, Tom 3 stops." in view.
  - They end by themselves: waiting for a pad after 6.0 s; "Learn all pads" left alone after 131 s, mapping unchanged.
  - 1.7 holds in them (above).
  - A pad leads out: the Back pad cancelled waiting and stopped Kit Learn; after Back was moved to Crash 2, Crash 2 led out and Tom 3 did nothing. On the Tom 3 row of Kit Learn the legend shows only "Snare Skip", on the Snare and Cross-stick rows only "Tom 3 Stop".
- Not tested: the "Click once to turn sound on" message that the README says any pad hit raises once while the browser has sound locked. This headless Chromium started sound without a click, so I could not see whether a kick raises it.

**1.9 Back works from every screen, and a crawl of every transition finds no dead end. PASS**
Reading: from every screen and sub-level Back goes one step towards Home, with pad, keyboard and mouse, and repeated Back always reaches Home. Two exceptions follow from the other tests. On Home there is nowhere to go back to: the Back pad and Escape put the focus on Continue, and the legend has no Back entry. On Play, 1.8 forbids pads from navigating, so Back there is Escape or the Esc button.
- Crawl by pad at 1280 by 720: 3,078 MIDI hits, 332 states (5 Home, 164 Library with every built-in song row, 28 Ready, 3 Play, 10 Results, 122 Settings), 1,587 transitions. No state without a way to Home. Following Back alone reached Home from 302 of the 303 states where Back was tried; the one exception is Kit Learn on the Back pad's own row (last bullet). A second crawl at 1440 by 800 (2,863 hits, 326 states) agreed.
- The crawl left 78 transitions untried (the Setlist pane with songs in it, and Results with details showing). I ran those separately: 55 transitions over the 11 items of a three-song setlist, and Results details: all returned to Home by Back.
- Back from 16 places with pad, Escape and the mouse: all went to the expected parent and reached Home in at most 4 presses. The pack was not loaded in the crawl; its lists were walked row by row under 1.5 and every pack chart was started under 1.4.
- In Kit Learn on Tom 3's own row the Back pad is taught, not obeyed; Snare skips and the row ends by itself after 10 s.

**1.10 The five menu pads can be reassigned in Settings, and the change survives a reload. PASS**
Reading: all five, changed with pads only, still in force after a reload and after closing and reopening the browser, with the old pads then doing nothing.
With pads alone: Up to kick, Down to hi-hat, Select to ride, Back to Crash 2, Info to Tom 1. Stored at once. After a reload and after a browser restart the assignment was the same, the legend showed the new pads in their colours, Snare, Tom 2, Tom 3 and Crash 1 did nothing, and each new pad did its job (two ride hits started the suggested song). Changing a row with the arrow keys and with the mouse also worked, kept five different pads, and survived a reload.

## Concerns outside the tests

1. **Kit Learn can take the Snare's notes away, and then pads cannot select anything.** Default pads, pads only: Settings, Kit, Learn on the Cross-stick row, hit the snare head (note 38): the Snare row drops to note 40 and 38 becomes the cross-stick. Learn Cross-stick again and play a rim shot (40): the Snare row is empty and note 38 is unmapped. The snare head then does nothing in the menus, also after a reload; only the mouse or keyboard (Reset to Roland defaults) repairs it. Back still works, so I did not count it as a dead end under 1.9, but the README's claim that the menu pads cannot be lost is not true. After the first step alone, every snare-head hit is read as a cross-stick.
2. **One observation I could not explain.** In the first crawl, at some point after the crawl itself had swapped menu pads and run Kit Learn, the Info action on Home four times moved the focus up one place instead of opening the Library. That crawl kept no log. The second crawl, with a log, showed only the lost Snare note (Info then on the Snare did nothing). I did not reproduce the "moved up" case.
3. With pads only there is no way out of a running song (required by 1.8). A long song looped eight times has to be sat through or stopped from the keyboard.
4. Legend colours repeat (see 1.6), so colour alone does not tell Back from Info.
5. A pad that retriggers every 100 ms is counted on every second hit (five hits moved the focus three places).
6. Sound before the first click could not be examined here (see 1.8).
7. Set-up shortcuts I used, none for the hits under test: the app's own `openReady`, `go('results')` and resetting `prefs` between cases in the 1.7, 1.8 and Back scripts. One check in `tmisc.js` opened the editor with `openEditor`; its two failures are not counted, and the counted 1.5 failure comes from the real file chooser.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r3/`, run from any directory with `node <script> [width height]`; logs of my runs are beside them.

- `lib.js`: simulated kit, screen reader and the focus and legend audit used by the others.
- `tmidi.js`: which MIDI messages count as a hit.
- `tmisc.js W H`: 1.1, 1.3 and the extra 1.5 and 1.6 states (about 3 minutes a size).
- `t12.js W H [pads|keys|mouse]`: 1.2 (about 6 minutes).
- `t14.js W H`: 1.4, loads the pack in place (about 7 minutes).
- `crawl.js W H [minutes]`: 1.9 crawl with 1.5 and 1.6 checked in every state (about 14 minutes); `STOP_ON_ANOMALY=1` stops when Info misbehaves; writes `crawl-WxH.json` and a step log.
- `tback.js W H`: Back from 16 places by pad, keyboard and mouse.
- `tset.js`: the Setlist pane transitions the crawl left out.
- `t17.js W H`: 1.7, 1.8 and the amendment conditions (about 17 minutes).
- `t110.js W H`: 1.10.
- `tedit.js W H`, `tedit2.js`: the 1.5 failure (`tedit2.js` runs all three sizes and saves screenshots `edit2-*.png`).
- `tlearn.js`: concern 1.
- `tsound.js`: the attempt to test with sound locked.
