VERDICT: FAIL

# M1 review, round 5: Screen flow and pad navigation

Tests 1.7 and 1.8 fail, both from one cause in one state; the other eight tests pass. Before the browser has allowed sound (desktop Chrome's state until the first click or key press), any hit shows the red strip "Click once to turn sound on." and moves the menu down 36 px for nine seconds. That includes a kick, hi-hat, ride or Crash 2 hit, a snare touch at velocity 5, and a note that belongs to no pad. I read "do nothing" and "ignored" as "the menu does not react at all", and by that reading these hits are not ignored. If the owner reads the two tests as "performs no menu action", both pass and the milestone passes.

- **App tested:** `/home/claude/drumhero/dist/index.html`, sha256 `97cdd1364bc0b32721e452ea3b13746e0b04dae5ce14d0035956b139c7e2f084`. The hash was the same after the machine restart, and nothing was rebuilt.
- **Window sizes:** 1280 by 720, 1440 by 800, 1920 by 1080. Each entry says which sizes it ran at.
- **How hits were sent:** my own stand-in for `navigator.requestMIDIAccess`, added before the page loads. Every hit is a note-on on channel 10 (status 0x99) handed to the handler the app attached to the input. In the pads-only run, all 45 messages delivered appeared in the app's own MIDI monitor as note lines.
- **Interruption:** the restart stopped one extra run (1.7 at 1440 by 800). Everything a verdict rests on finished.

## Tests

**1.1 PASS.** Reading: six top-level screens; Settings sections and the Library info panel are states of a screen.
- At all three sizes there are exactly six `section.screen` elements (home, library, ready, play, results, settings) and one is shown at start.
- No `nav`, tab or tablist element exists. The v2 baseline has a `NAV` reading "Lessons Play My songs Setlist Progress Kit setup"; the new file has none.
- During every later run, a per-frame monitor never saw more or fewer than one screen shown.

**1.2 PASS.** Reading: each loop starts on Home, goes Library, Ready, Play, Results (by the song really ending), Next to the following song's Ready, then back to Home with the same device. Three loops run in one session per device, with no other device used.
- **Pads only:** MIDI permission was pre-granted, so not one click or key press was used.
- **Keyboard only and mouse only:** no kit attached. Keyboard used arrows, Enter and Escape; mouse used clicks on items and legend entries.
- **Result:** 9 loops at each of the three sizes, 27 in all, every one complete.
- **Songs played:** rudiments 1, 17 and 22, taking 14.7 to 19.7 s each. Next led to rudiments 2, 18 and 23, and Home was 4 Back presses away.
- No focus or legend fault on any frame.

**1.3 PASS.** Reading: two pad hits from Home, after which the Play screen is up, a game is running on the chart Home named, and its clock is advancing (it starts in the count-in).
- Two Snare hits passed in five situations: fresh profile (g-verse), after wandering on Home, after opening another song (the suggestion became rud2), after a reload, and with Perform set after a visit to Settings.
- Each situation passed both after a Connect click and with no click ever, at all three sizes: 30 of 30.
- With sound blocked (emulated) the song still starts after two hits, silently.

**1.4 PASS.** Reading: inputs are pad hits counted from Home with the Library at its default sort, by the Library route for every chart (no credit for Continue). Every chart was actually started, not just counted.
- The pack was loaded in place: 50 charts in 6 categories. With the 83 built-in charts that makes 133.
- Each chart's hits were sent and I checked that the chart was playing and that exactly that many messages were delivered.
- This ran in real time (160 ms apart) at 1280 by 720 and with stamped hits at 1920 by 1080; 133 of 133 started both times. It was not run at 1440 by 800.

| | Most inputs | Median |
|---|---|---|
| All 133 charts | 14 | 9 |
| Built-in (83) | 13 | 9 |
| Pack (50) | 14 | 10 |

- The fewest was 5 and the mean 9.32. Histogram (inputs: charts): 5:1, 6:6, 7:16, 8:25, 9:26, 10:23, 11:18, 12:11, 13:6, 14:1.
- Computed but not executed: sorting by Difficulty or Name gives the same 14 and 9.

**1.5 PASS.** Reading: on every animation frame of every menu screen, exactly one element carries the focus mark, and it is fully visible.
- **What "visible" meant:** it has a box, lies wholly inside the window and inside every scrolling parent, and has a visible border or outline. No other element may hold the browser's own focus.
- **Coverage:** the monitor ran through every script, about 114,000 frames in the three crawls alone, plus 18,106 full checks after single inputs.
  - Every row of all ten Settings sections, selected by pad.
  - Every Library heading, category and song row with the pack loaded, the info panels and Ready rows.
  - A hand-made chart with a very long title (about 30 words).
  - "Not played" with nothing left.
  - 2,600 random pad hits, 664 key presses and 636 clicks, with the window resized between the three sizes during the walk.
- **Result:** zero violations at all three sizes.
- By eye, on screenshots of the Library and Ready at 1280 by 720, the focus is a white border with a glow, clearly one item.

**1.6 PASS.** Reading: every menu state shows a legend of 1 to 5 entries, each fully on screen, each naming a current menu pad with a swatch in that pad's own colour.
- Checked in the same crawls and per frame, with zero violations.
- 21 distinct legends were seen. The largest has 5 entries and the smallest 1 ("Tom 3 Cancel", "Tom 3 Stop", "Snare Skip").
- After reassignment the legend follows: "Kick Up / Hi-hat Down / Ride Select / Crash 2 Back", in those pads' colours.
- Play has no legend; it is not a menu screen.

**1.7 FAIL**, on one point; everything else passed. Reading: a hit under 20 causes nothing at all; a second hit on the same pad (any zone) 150 ms or less after a counted one causes nothing.
- **The failure:** with sound still blocked, a snare hit at velocity 5 on Home brings up "Click once to turn sound on." and moves the screen from top 0 to top 36. It does this once per page load.
- **How I saw it:** headless Chromium never blocks sound, so I made the page's AudioContext report "suspended", as desktop Chrome does before a click (`extra2.js`, `extra3.js`). The builder's README describes the same behaviour.
- **What passed with sound running (1280 by 720):** 34 state-and-pad pairs over 12 menu states, 510 comparisons, all good; the same 34 passed at 1440 by 800 before the restart.
  - Velocities 1, 10 and 19 change nothing seen or stored; velocity 20 counts.
  - Gaps of 0, 1, 75, 149 and 150 ms count once, by time stamp and also with a real 100 ms wait.
  - Head then rim 60 ms apart counts once.
  - A soft touch then a real hit counts once.
  - Gaps of 151, 200 and 400 ms count twice.
- **Results screen:** all five pads at velocity 19 do nothing, a Tom 2 double trigger moves one button, and a Crash 1 double trigger opens details once.
- **In the two listening states:** hits under 20 assign or teach nothing (including a soft Back or Select), and a double trigger assigns once or teaches one note.

**1.8 FAIL**, on the same point; everything else passed. Reading: these pads cause no navigation, no focus move, no change to anything shown or stored, and no message. I did not count the kit picture, level bar and MIDI monitor in Settings, Kit, whose only job is to show hits.
- **The failure:** with sound blocked, one hit of kick, hi-hat, ride or Crash 2 on Home each brought up the strip and moved the menu 36 px. The same happened for a kick in the Library, a ride on Ready and Crash 2 in Settings. A second kick after the strip had gone did nothing.
- **In menus, with sound running:** in 12 menu states, 12 inputs each at velocities 20, 100 and 127, plus a burst of all of them, changed nothing seen or stored: 0 differences.
  - The inputs were kick, hi-hat bow and edge, open hi-hat, hi-hat pedal, ride bow, edge and bell, Crash 2 bow and edge, and an unmapped note.
  - The same held on Results.
- **During a song:**
  - 131 hits across every pad and zone, count-in included, never left Play, and Results came once at the song's end.
  - Thirty more hits over 3 s after the end pressed nothing; pads worked again after 0.7 s of quiet.
  - Snare strokes for 1.2 s after Escape did not restart the song.
  - Pads during the calibration run did not navigate.
  - In the random walks, 132 songs were entered and nine pads hit in each; none left the song.
- **The amendment's conditions for the two listening states all hold:**
  - **Opened only by a deliberate Select.** Up, Down, Info and the four other pads over every row of Menu pads and Kit never started one, and in 2,600 random hits none started without Select. Enter or a click also starts one; arrows and mouse movement do not.
  - **The screen says it is listening.** The row reads "Hit a pad…" with legend "Tom 3 Cancel", or "Hit it now…" and "Hit Ride now." with legend "Snare Skip / Tom 3 Stop".
  - **They end by themselves.**

    | State | Ended after |
    |---|---|
    | Waiting for a menu pad | 5.87 s |
    | One Learn row, no hit | 9.88 s |
    | One Learn row, after a taught hit | 2.96 s |
    | Learn all pads, no hit at all | 130 s |

  - **Test 1.7 holds in them**, apart from the sound strip above.
  - **A pad leads out.** Back does, in both. On the Back pad's own Learn row the legend shows only "Snare Skip", and Snare leads out at once.

**1.9 PASS.** Reading: from every screen and state other than Home, Back moves one step towards Home by pad, Escape, Backspace and mouse. On Home, which has nothing behind it, Back must be harmless. During a song the Back pad must not act (test 1.8), so Escape or the Esc button stands in. No dead end means Home is reachable from every state found.
- **Table of 19 states by 4 ways, at 1280 by 720:** 76 of 76 as expected. The states include both listening states, the empty Worship pack heading, Settings reached from the Library, Ready reached from the Library, Play and Results.
  - On Home, Back returns the focus to Continue and the legend has no Back entry.
  - On Play, the Back pad does nothing; Escape, Backspace and the Esc button go to Ready.
- **Crawls at all three sizes:** 387 Back-to-Home runs from systematic and random states, by Back pad, keyboard only or mouse only. All reached Home, in 5 presses at most.
- **One run I count as my own artefact:** at 1280 by 720, on the Tom 3 Learn row, 12 stamped Tom 3 hits fired within half a second did not leave. That row teaches Tom 3, so each hit restarts its 3 s. In real time it ended 2.0 s after the last hit, and Snare (Skip) left at once.

**1.10 PASS.** Reading: each of the five actions is moved to a new pad in Settings using pads only; the new pads then drive the menus and the old ones do nothing; and this holds after a reload and in a new page of the same profile.
- With pads only I set Up to Kick, Down to Hi-hat, Select to Ride, Back to Crash 2 and Info to Tom 1. It was held in `prefs` and in localStorage.
- Snare, Tom 2, Tom 3 and Crash 1 then did nothing.
- After a reload and in a new page: the assignment was kept, the Home legend read "Kick Up / Hi-hat Down / Ride Select / Tom 1 Library", two Ride hits started the song, and the new menu pads did not navigate during it.
- A pad already in use swaps places.
- Arrow right (keyboard), the arrow button (mouse) and click-then-hit all change a pad, and the changes survive a reload.
- Reset restores the defaults, and they survive a reload.
- 32 of 32 checks at 1280 by 720 and again at 1920 by 1080.

## Concerns outside the tests

- **The sound strip.** Showing it only after a hit that the menu accepts would clear both failures.
- **Sound blocking could not be reproduced for real.** Headless Chromium reported sound "running" with no click, even with the autoplay flag set. The failing state rests on my emulation plus the README; it should be confirmed once in desktop Chrome.
- **Learn all pads takes 130 s to end by itself** if nobody hits anything. Back stops it at any time.
- **On the Back pad's own Learn row, Back does not go back.** Each Tom 3 hit is taught and restarts the 3 s. A player tapping Tom 3 to get out stays in until they stop or hit Snare. The same applies to the Snare and Cross-stick rows, which show only "Tom 3 Stop".
- **A pads-only player cannot leave a song.** This follows from 1.8. With Loop at 8 on a long song that is a long wait; only Escape or the Esc button ends it.
- **Pads are dead for a while after a song.** They are ignored for 1 s after it ends, and each stroke in that time adds 0.6 s. A quick Select straight after the last note does nothing.
- **Things pads cannot do.** Import, New chart, Add or Remove pack, Load mapping, Attach audio, Delete, Restore and the Setlist name show "That one needs the mouse or the keyboard" for a pad hit. The chart editor is mouse and keyboard only.
- **Any MIDI channel counts.** A note-on on channel 1 is taken as a pad hit, the same as channel 10.
- **Double triggers are judged on the MIDI time stamp.** Exactly 150 ms counts once and 151 ms twice. Three hits at 0, 100 and 200 ms count as two.
- **Not exercised:** the Kit section's monitor and picture do show a kick outside Learn, as the README says (I saw one log line and one flash). Tutorial links were not opened; all web requests were blocked and `window.open` was stubbed.
- **Size coverage:** 1.7 and 1.8 state tests and the 1.9 table ran at 1280 by 720 only (1.7 menus also at 1440 by 800). Their logic does not depend on window size, and the crawls covered all three.

## Scripts

All are in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r5/`. Run each from that folder, one at a time, as `node <script> [WIDTHxHEIGHT]`. Saved outputs are the `out-*.txt` files beside them.

| Script | What it covers | Notes |
|---|---|---|
| `lib.js` | Simulated MIDI input, per-frame focus and legend monitor, helpers | Used by all the others |
| `states.js` | Builds each menu state; fingerprint of what is seen and stored | Used by t17, t18, t19 |
| `t11.js` | 1.1 | Runs all three sizes itself |
| `t12.js` | 1.2 and 1.3 | About 4 minutes a size |
| `t14.js` | 1.4 | Add `fast` for stamped hits; reads the pack in place; about 9 minutes in real time |
| `t17.js` | 1.7 and the listening states | Add `menus` to skip the listening part |
| `t18.js` | 1.8, plus 1.7 on Results | About 6 minutes |
| `t19.js` | 1.9 Back table | About 2 minutes |
| `t110.js` | 1.10 | About 1 minute |
| `crawl.js` | 1.5, 1.6, 1.9 | `node crawl.js 1280x720 <seed> <steps>`; used seeds 1, 2, 3 with 1200, 700, 700 steps |
| `extra.js`, `extra2.js`, `extra3.js` | Back pad's own Learn row, non-note-on messages, sound-blocked emulation | |
| `shots.js` | Three screenshots | |
| `long-chart.json` | My own test chart with a very long title | Not pack data |
