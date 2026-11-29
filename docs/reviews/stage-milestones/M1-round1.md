VERDICT: FAIL

# M1 review, round 1: Screen flow and pad navigation

- App tested: `/home/claude/drumhero/dist/index.html`, 149,942 bytes, sha256 `c3fb34072258100ddfb659a5c9430bfc067d1fe6526c90be2fcbf26b06417de4` (same hash before and after the review; not rebuilt, nothing under the project changed except this report).
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Chromium through Playwright, opened from the file.
- How hits were sent: my own stand-in for Web MIDI (not the builder's), installed before the page loads; the app's own "Connect kit" button was clicked. Every hit is a note-on handed to the handler the app attached to the input (`0x99`, note, velocity). Checked: before Connect a hit goes nowhere; note-off, note-on with velocity 0, CC, aftertouch and program change do nothing; a note-on moves the focus.
- The builder's check script was not run.

**Why it fails, in one paragraph.** The ordinary paths are solid: every numbered test passed on every ordinary state I could reach, at all three sizes. The failures are in two special Settings states. (1) While Settings, Menu pads is waiting for a pad, a hi-hat pedal note (note 44, the foot "chick") is accepted as the new pad. The page throws an error, Settings is left with no focused item and no rows, legends stop being drawn on every screen, and on reload all menu-pad changes are thrown away. That breaks 1.5, 1.6 and 1.10. (2) Kit "Learn" has no velocity floor and swallows the Back pad, which under the strict reading breaks 1.7 and 1.9. Details below.

## Results by test

| Test | Result |
|---|---|
| 1.1 | PASS |
| 1.2 | PASS |
| 1.3 | PASS |
| 1.4 | PASS |
| 1.5 | FAIL |
| 1.6 | FAIL |
| 1.7 | FAIL (strict reading; passes on the builder's narrower reading) |
| 1.8 | PASS |
| 1.9 | FAIL (strict reading; passes on the narrower reading) |
| 1.10 | FAIL (ordinary reassignment passes; one accepted reassignment does not survive) |

### 1.1 Exactly six screens exist, and the v2 tab bar is gone. PASS

Reading: six top-level screens, one shown at a time, and nothing left of v2's `<nav>` tab bar or any bar that stays on screen across screens.

Observed: six `section.screen` elements (`home library ready play results settings`), six `section` elements in total. `nav`, `header`, `.tabs`, `.tab`, `[data-view]`, `[role=tab]`, `.view`: zero of each. The only things outside the six screens are the banner and a parts holder, both hidden. In about 2,500 state checks and a 1,900-state crawl exactly one screen was visible every time. The Library info panel, the Results details view, calibration and the chart editor are states inside these six screens, not extra screens.

### 1.2 The loop completes three times in a row by pads, then keyboard, then mouse. PASS

Reading (strict): each loop starts at Home, goes Home, Library, Ready, Play, Results, then Next, and Ready must show the next song in the list. Then the same device alone has to get back to Home for the next loop. Nine loops in one page session with no reload, pads first, then keyboard, then mouse. Run at all three sizes.

Observed: 9 of 9 loops complete at each size (27 loops). Songs were Rolls 1, 3 and 5; "Next" gave 2, 4 and 6 each time. Getting home took 4 Back presses each time. Pads used only MIDI (434 to 436 messages per run), keyboard only arrows, Enter and Escape, mouse only clicks on items and on the legend's Back entry. The songs were left to end by themselves. No page errors.

Note: the kit has to be connected with one mouse click on "Connect kit" before pads do anything. I did not count that as part of the loop.

### 1.3 From Home, the suggested song is playing after 2 inputs. PASS

Reading: after two pad hits from a freshly opened Home, the Play screen is showing, a run of the song named on the Continue tile exists, and the highway is moving. The run starts with a count-in (2.9 to 3.5 s seen); I counted that as playing.

Observed at each size (4 checks each, all pass): fresh profile, Home suggests "Verse pocket with cross-stick", two snare hits, Play showing for that song, still on Play 0.7 s into the song, canvas redrawing. After opening another song from the Library and backing out, Home suggested that song and two hits started it. Same with Mode left on Perform. Exactly 2 MIDI messages each time.

### 1.4 Any built-in or pack chart in 20 inputs or fewer, median 10 or fewer. PASS

Reading: for every chart there is a route of pad hits from Home that ends with that chart's run started. I planned one route per chart (Crash 1 to the Library, shortest way round each list using wrap-around, Select, Select) and then really sent it as MIDI, with a page reload before each chart, checking that the run that started was for that chart and that the number of note-ons sent equals the route length. These are upper bounds on the true minimum.

Observed at 1280 by 720, pack loaded (83 built-in + 50 pack = 133 charts): 133 of 133 started. Longest 14 ("Mixed In Toms"), shortest 5, median 9. Spread: 5:1, 6:6, 7:16, 8:25, 9:26, 10:23, 11:18, 12:11, 13:6, 14:1. Built-in only: median 9, longest 13. Pack only: median 10, longest 14. 36 charts need more than 10. A second pass without reloading (quit, Back pad to Home, start again) worked for 10 of 10. Samples of 23 charts at 1440 by 800 and at 1920 by 1080 all started, with the same counts for those charts (longest 14, sample median 9).

The median has little room: it relies on the one-hit Crash 1 shortcut from Home to the Library and on wrap-around. Without the shortcut every count rises by one and the pack-only median would be 11.

### 1.5 Exactly one item is visibly focused at all times on every menu screen. FAIL

Reading: at every moment a menu screen is showing, exactly one element has the focus highlight (white border), has a box, is not clipped by a scrolling parent, is not covered, and nothing else looks focused.

What passed: 578 checks at each of the three sizes (395 distinct states: every Home item, every Library heading, category and song row, info panels, Ready rows and adjusting states for a lesson and for a chart with a 65-letter unbroken title, Results with and without details, every Settings section and item, after a resize), 733 checks with the pack loaded, and all 1,731 non-Play states of the crawl: one visible focus every time.

What failed:

1. **Zero focused items.** Home, Settings, Menu pads, Select on "Up" (the row reads "Hit a pad…"), then one hi-hat pedal note (note 44, velocity 64). Result: page error `Cannot read properties of undefined (reading 'name')`; Settings shows the ten section names and nothing else: 0 elements with the focus mark, 0 rows, 0 legend entries. Further Down hits leave it like that. Two Back hits reach Home. Reproduced in two separate runs at 1280 by 720 (it is a logic fault, not a layout one), screenshot `shot-1280-bug-settings.png`. Note 44 is what a Roland module sends when the hi-hat pedal is closed with the foot, and the wait lasts up to 6 seconds.
2. Lesser, mouse only: clicking the Name field in Settings, Setlist puts the browser's focus ring on the text field while the white menu highlight stays on "Setlist" in the rail, so two things look focused (`shot-1280-textfield.png`).

### 1.6 Each menu screen shows a pad legend of 5 entries or fewer, in the pad colours. FAIL

Reading: on every menu screen, in every state, a legend is visible, has 1 to 5 entries, each fully on screen, each naming a pad, with a swatch in that pad's colour (compared with the app's own colour for that pad, `--tom1` and so on; I did not compare with the pixels drawn on the highway).

What passed: in every ordinary state above (all three sizes, with and without the pack) the legend had 4 or 5 entries, never more, every swatch matched its pad's colour, nothing was clipped. After reassigning pads the legend showed the new pad names in the new pads' colours.

What failed:

1. After the hi-hat pedal capture in 1.5, the legend is no longer drawn anywhere: Settings 0 entries; Library 0 entries at headings, categories and songs; Ready 0 entries. Home keeps an out-of-date legend that says "Tom 1 Up" when Tom 1 no longer does anything and the hi-hat pedal moves the focus up (`shot-1280-bug-library.png`, `shot-1280-bug-ready.png`). This lasts until the page is reloaded.
2. By design, the legend is blank (0 entries) while Settings waits for a pad (up to 6 s) and during Learn (9.8 s for one row with no hit; my Learn-all run lasted 141 s, 16 s of that with hits). During Learn the focused item reads "Stop learning", but no pad can press it and nothing on screen says how to leave. On the strict reading, a blank bar is not "shows a pad legend".

Worth knowing: Tom 3 and Crash 1 are the same green, Tom 1 and Hi-hat the same yellow, Tom 2 and Ride the same blue. In the default legend, Back (Tom 3) and Info (Crash 1) differ only by shape, a dot against a diamond.

### 1.7 Hits softer than 20 are ignored, two hits on one pad within 150 ms count once. FAIL on the strict reading

Reading (strict): "menu hits" are pad hits made while a menu screen is showing, whatever the menu is doing with them. The builder's narrower reading is hits that drive the five menu actions.

What passed (25 checks at each size): 15 hits at velocity 1, 10 and 19 on the five menu pads changed nothing on Home, Library headings, Library songs, Ready, Ready while adjusting tempo and the Settings rail. Velocity exactly 20 is accepted. A velocity-10 hit while Settings waits for a pad is ignored. Two hits stamped 1, 50, 100, 149 and 150 ms apart count once; 151 and 200 ms apart count twice; five hits 30 ms apart count once; soft then hard and hard then soft count once. Real-time doubles 80 and 130 ms apart count once, 260 ms apart twice. Two zones of one pad 40 ms apart count once. Snare head then rim 120 ms apart from Home opens Ready and does not start the song.

What failed: during Kit, Learn there is no velocity floor. Settings, Kit, Learn on the Tom 1 row; Tom 1 at velocity 100; then note 45 (Tom 2) at velocity 6, as crosstalk from the next pad would arrive. Saved mapping afterwards: Tom 1 = 48, 45 and Tom 2 = 47. The velocity-6 hit was learned and Tom 2's main note was taken away, so Tom 2 stops working as Down. On the narrower reading this test passes in full; the plan owner should say which reading is meant.

### 1.8 Kick, hi-hat, ride and Crash 2 do nothing in menus, and no pad hit navigates during a song. PASS

Reading: with the default pads, a hit on any of those four changes nothing on a menu screen: not the screen, the focus, any value, the legend, the banner or saved data. I left out the two Settings functions whose job is to listen for any pad (waiting for a menu pad, and Learn); with them included the test could not be met by any app that can learn a kick. During a song, no pad hit changes the screen or stops the run.

Observed, menus: at 128 states per size (143 with the pack) I sent 11 notes (kick 36; hi-hat 42, 22, 46, 26; hi-hat pedal 44; ride 51, 59, 53; Crash 2 57, 52) at velocity 100 and compared the screen's markup and everything in storage before and after: no difference anywhere. In Settings, Kit (19 states) the kit picture, velocity bar and MIDI monitor show the hit, which is their purpose; focus and settings did not change.

Observed, during a song: in the pad loops I sent 104 to 164 hits per song (386 to 388 per run, three runs) across the count-in and the song, on all nine pads plus rims, cross-stick, open hi-hat, bell and hi-hat pedal, hard and soft. The screen stayed on Play and the run kept going every time. A Tom 3 hit at velocity 110 right after the start did nothing. A snare hit 0.1 to 0.3 s after the song ended did not press Retry.

Exceptions the plan owner should know: while Settings waits for a pad, Kick is accepted as a menu pad (that is how 1.10 works), and the hi-hat pedal is accepted and breaks the screen (1.5).

### 1.9 Back works from every screen, and a crawl of every transition finds no dead end. FAIL on the strict reading

Reading (strict): on every screen, in every state, Back gets you out by each input device that can act there, and no state reachable by pad hits leaves a pads-only player unable to get back to Home. Narrower reading: keyboard or mouse may be used to get out, and a state that ends by itself counts as having a way out.

What passed:

- Crawl at 1280 by 720 (built-in charts plus one chart of mine): 1,900 states, 8,719 transitions, 15,998 inputs, every one of the five pads tried in every menu state. No state without a route to Home. From all 1,703 menu states whose Back chain was fully crawled, pressing the Back pad repeatedly arrives at Home in 5 presses or fewer (Home itself: 1 state, 1 press: 24, 2: 26, 3: 282, 4: 1,040, 5: 330). No menu state where Back does nothing, other than Home itself, where it puts the focus on Continue. Two states were left with an untried action because my crawler had changed the setlist. A first crawl with the pack was cut short by my own time limit (353 states, 1,032 transitions) and also found nothing.
- Back by pad, Escape, Backspace and a click on the legend's Back entry all land in the same place from Library headings, categories, songs and the info panel, Ready (from Home and from the Library), Results, the Settings rail and a Settings section. From Play, Escape, Backspace and the Esc button return to Ready; pads do not, as 1.8 requires, and songs end by themselves.
- Calibration: Escape returns to Settings, and waiting it out reaches a Results screen with Done and Again.

What failed:

1. **Learn swallows Back and can strand a pads-only player.** Home, Settings, Kit, Down, Select on "Learn all pads" (9 hits). The legend goes blank and the focus sits on "Stop learning". I then did what a player would: Back (Tom 3) four times, then Select (snare) four times. All eight hits were learned as Crash 1. Learning carried on by itself for a further 125 s. Saved mapping afterwards: Crash 1 = 43, 38; Snare = 40; Tom 3 = 58. The snare head and the Tom 3 head now both act as Info. After a reload this persists: from Home, Down then the snare lands on the Library headings (Info is the Library shortcut), and from there the Back pad did nothing. By the saved mapping no pad's head note is Select or Back any more; only a rim shot (notes 40 and 58), the keyboard or the mouse gets out.
2. **Waiting for a menu pad swallows Back.** Select on the Up row, then the Back pad: Tom 3 becomes Up and Tom 1 becomes Back. There is no pad that cancels; with no hit it ends by itself after 5.8 s.
3. Lesser, keyboard: with the caret in the Setlist name field, Escape, arrows and Enter do nothing. Pads still work, and clicking elsewhere frees it.
4. Lesser, mouse: while a value is being adjusted on Ready or in Settings the legend has no Back entry to click. The Back pad and Escape do end the adjustment.

On the narrower reading this test passes.

### 1.10 The five menu pads can be reassigned in Settings, and the change survives a reload. FAIL

Reading: each of the five actions can be given another pad in Settings, the new pads work and the old ones stop, and every reassignment the app accepts is still there after a reload.

What passed (9 checks at each size): using pads only, I set Up to Ride, Down to Kick, Select to Crash 2, Back to Hi-hat and Info to Snare. Storage showed exactly that, the rows and legend showed the new names and colours, and after a reload the new pads drove Home and the Library, the four old pads did nothing, and Crash 2 twice from Home started the song. "Reset menu pads" by pad restored the defaults. Reassigning with the mouse arrow and with the keyboard arrow also survived a reload. A pad already in use swaps places, so the five stay different.

What failed: I set Info to Crash 2 (saved), then selected Up and the hi-hat pedal note arrived. The app accepted and saved Up = "hhpedal". After a reload all five were back to the defaults: the pedal assignment was gone and so was the good Info to Crash 2 change made before it. No message is shown. Same defect as 1.5 and 1.6; refusing a pad the menus cannot use would clear all three.

A question for the plan owner: 1.8 says kick, hi-hat, ride and Crash 2 do nothing in menus, while the app lets any of them be made a menu pad. I read 1.8 as applying to the default assignment.

## Concerns outside the tests

1. **Tutorial links chosen by pad may not open in real Chrome.** Select on a link in the info panel calls a click on a new-tab link. When the hit came from a timer, with no recent click, the browser reported no user gesture. My test browser allows pop-ups regardless and tried to open youtube.com (pas.org for some rudiments); ordinary Chrome blocks pop-ups that have no gesture behind them. I could not check that here; it needs trying once with the real kit. If the tab does open, it takes the player away from the app with no pad way back. My harness refused every outside request (211 in the crawl), so nothing left the machine.
2. **Stroke after the lock.** Pads are ignored for 1 s after a song ends, with Retry focused. A stroke later than that restarts the song.
3. **Sections with nothing to focus.** Settings, Progress and an empty Setlist have no focusable item: Select does nothing visible. From the source, the Progress tables sit in a scrolling pane that pads cannot scroll, so a long practice log would be out of reach by pad. Not tested with a long log.
4. **Back from Ready after "Next"** returns to the Library focused on the song first chosen, not the song now on Ready.
5. **Select on a Library heading** reopens the category used last, not the first. Routes in 1.4 are unaffected because the Library always starts fresh when opened from Home.
6. **Hidden leftovers.** Hidden parts of the Library keep an old focus mark (seen in about two thirds of states). It is invisible today, but a later layout change could show two highlights.
7. **Sizes outside the three.** At 1024 by 600, with the 65-letter title as the suggestion, a Home tile ran off the right edge. No fault at the three required sizes.
8. **Connect after reload.** With my stand-in, every reload needed a click on "Connect kit" before pads worked. The app says a kit allowed before connects by itself; that path could not be exercised here.
9. My crawl treats "pad waiting" and "Learn" states specially (it sends only the pad already assigned, or Escape) so the kit map stays intact while crawling. What pad hits do in those states is covered by the separate runs in 1.9.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r1/`. Run from that folder, one at a time. Width and height default to 1280 720. The pack was read in place by the browser's folder picker only; the `out-*.json` files hold chart titles, input counts and screen states, no note data.

| Script | What it does | Run | Time |
|---|---|---|---|
| `lib.js` | Stand-in MIDI, pad hits, screen reader, refuses all outside requests | (used by the rest) | |
| `t-walk.js` | 1.1, 1.5, 1.6, menu half of 1.8 | `node t-walk.js 1280 720` (add `pack` to load the pack) | 15 s |
| `t-loop.js` | 1.2, and pads during a song for 1.8 | `node t-loop.js 1280 720` | 3 min |
| `t-rules.js` | 1.3, 1.7, 1.10 and the MIDI sanity checks | `node t-rules.js 1280 720` | 1.5 min |
| `t-reach.js` | 1.4 | `node t-reach.js 1280 720` (a third argument N tests every Nth chart) | 6 min for all 133 |
| `t-crawl.js` | 1.9 crawl | `node t-crawl.js 1280 720 nopack 12` | 5.5 min |
| `t-extra.js` | Hi-hat pedal, Learn, Back by each device, text field, screenshots | `node t-extra.js 1280 720` (a third argument such as `"E4 Learn all pads chosen by a pads-only player who then tries to back out"` runs one part) | 5 min |
| `t-extra2.js` | The hi-hat pedal defect step by step with screenshots, pad-wait time-out, link without a gesture | `node t-extra2.js 1280 720` | 1 min |

Logs of the longer runs are the `log-*.txt` files there (the walk and the 1280 by 720 rules run were read from the terminal and not saved); screenshots are `shot-1280-*.png`.
