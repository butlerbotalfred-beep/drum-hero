VERDICT: FAIL

M1 (Screen flow and pad navigation), review round 6. Nine of the ten tests pass. Test 1.8 fails on its first half under the stricter reading: in the pause after a song, a kick, hi-hat, ride or Crash 2 stroke changes what the menu then does.

- App tested: /home/claude/drumhero/dist/index.html
- sha256: cb3ef90fdd60e1875dbc0574db53f67fe2000c2f0161306bf4c0821ebcddff40 (171,815 bytes, not rebuilt, not changed)
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Chromium through Playwright, opened from the file, network blocked.
- Pad hits were MIDI note-on messages (0x99, note, velocity) handed to the handler the app itself attached to a stand-in MIDI input after its own "Connect kit" button was pressed. I checked this myself: before Connect the app had attached no handler and a hit did nothing; after it, a spy on the handler saw the exact bytes, the app's MIDI log printed "note 45 vel 90 Tom 2", and note-off, note-on with velocity 0, aftertouch, controller, program change and pitch bend moved nothing.
- I did not run the builder's check script and did not read earlier reviews.

## The tests

### 1.1 Exactly six screens exist, and the v2 tab bar is gone. PASS

Reading: the page holds exactly six screen elements, never more than one is shown, nothing else acts as a screen, and nothing of v2's top bar of view buttons is left.

What I saw: six `section.screen` elements (home, library, ready, play, results, settings) and no other `section`. The body's only other children are the message strip, a hidden parts holder and the script. No `nav`, no `[data-view]` buttons, no `.view` elements, no tab roles, none of the v2 view ids. In all 770 states of the crawl (below), at each of the three sizes, exactly one screen was shown. Settings has a list of ten sections down its left side; I did not count that as the v2 tab bar, since it is inside one screen and is driven like any other list.

### 1.2 The loop completes three times in a row using pads only, then keyboard only, then mouse only. PASS

Reading: one cycle is Home, Library, a song, Ready, Play to the song's own end, Results, Next (Ready must show a different song), then back to Home with the same device. Three cycles with no reload, each device in its own fresh browser, and no other device touched. In the third cycle the next song is also played to its end. For the pad run the one click on "Connect kit" comes first (a browser needs it); for the keyboard and mouse runs no kit was connected at all.

What I saw, at each of the three sizes: pads 3/3, keyboard 3/3, mouse 3/3 (script loop.js; at 1280 the mouse run was repeated after I fixed a selector in my own script that looked for "Rudiments" in the wrong case). Each song took 14.7 to 16.4 s from Play to Results and ended by itself; Next went from "1. Single Stroke Roll" to the following rudiment each time. In the pad run I hit pads all through every song (snare, Tom 3, Crash 1, Tom 1, Tom 2, kick in turn, 297 note-ons in the 1280 run) and three more snare strokes just after each end: the song never left Play and nothing on Results was pressed. The mouse used real clicks at screen positions: tiles, list rows, the Play row, the Next button, and the legend's Back entry to return home. The keyboard used the arrow keys, Enter and Escape only. No page errors.

### 1.3 From Home, the suggested song is playing after 2 inputs. PASS

Reading: on arriving at Home, two pad hits and nothing else, and the song named on the Continue tile must be the one running on the Play screen. "Playing" means the run has started (Play screen up, count-in running); the first note comes after the count-in.

What I saw, at each of the three sizes (script inputs13.js): two snare hits, exactly two MIDI messages delivered, and the Play screen was up with a run of the suggested song in five situations: a fresh profile (Verse pocket with cross-stick), again after a reload, after a reload when the last song opened was a rudiment (18. Triple Paradiddle), with Mode left on Perform, and after a reload when the last song opened was a worship pack chart. The first note was 2.7 to 3.4 s after the second hit (the count-in), and 4.5 s later the song clock was 1.2 to 1.9 s into the notes.

One thing to know: my first version of this script sent the two hits within the half-second pause after quitting a song and they were ignored (see 1.8 and the concerns). That was my script arriving at Home by a shortcut no player has; with the pause over, every case passed.

### 1.4 Any built-in or pack chart can be started from Home in 20 inputs or fewer, and the median is 10 or fewer. PASS

Reading: for every chart, from Home in a fresh profile with the pack added, I really send the hits and the chart must be the one running. I counted the route Crash 1 (Library), shortest way round to the heading, Select, shortest way round to the category, Select, shortest way round to the song, Select, Select. A shorter route may exist; this is an upper bound. I also looked at the two groups separately.

What I saw (script inputs.js, 1280 by 720; the counts do not depend on the window): 133 charts (83 built-in, 50 pack), 133 started, each confirmed by the app's current chart and the Play screen. Fewest 5, most 14, median 9. Built-in alone: most 13, median 9. Pack alone: most 14, median 10. None over 20. Spread: 5 inputs 1 chart, 6: 6, 7: 16, 8: 25, 9: 26, 10: 23, 11: 18, 12: 11, 13: 6, 14: 1.

### 1.5 Exactly one item is visibly focused at all times on every menu screen. PASS

Reading: in every state of every menu screen there is exactly one element carrying the focus mark anywhere in the page; it is drawn, whole inside the window, not cut by a scrolling box, not covered, and looks different from its unfocused neighbours; and the browser's own focus ring never adds a second one.

What I saw:
- Crawl (crawl.js, 1280 by 720, pack loaded): 770 states, 3,790 pad transitions, the check made after every transition. No failures. (30 lines were flagged by my own colour check in states where the crawl had just reassigned a menu pad; the legend there correctly showed the new pad's colour, so these are faults of my check, not of the app.)
- The same 770 states revisited at 1440 by 800 and at 1920 by 1080 (sweep.js): 768 menu states each, no failures, and the focused item had the same text as at 1280 in every state.
- Hunting (focus.js, 326 checks at each size, no failures): Tab and Shift+Tab, left and right arrows, mouse hover over items and empty areas, clicks on nothing, the Library's Sort and Show buttons, the mouse wheel, a message strip on each screen including a two-line one while stepping through Library rows, resizing the window between all three sizes on each screen with the focus on a last row, a hand-made song with a 170-character title in the Library, its info panel, Ready, Home and the Setlist, every field of the chart editor while being typed in, an empty Worship pack heading, and a rudiment family with "Not played" on and every song played.
- Results (results.js, 60 checks at each size), both listening screens, and every row of "Learn all pads": one focus each, in view.

### 1.6 Each menu screen shows a pad legend of 5 entries or fewer, in the pad colours. PASS

Reading: in every menu state the legend is on screen with one to five entries, and each entry's swatch has the computed colour of the pad that performs that action (compared with the app's own pad colours).

What I saw: over the 768 menu states at each size, the legend had 1 entry in 18 states (waiting for a menu pad, and teaching the Select pad's or the Back pad's own row), 2 in 32 (teaching), 4 in 610 and 5 in 108. Never 0, never more than 5, every entry inside the window, every swatch the right colour. Results has 5 (Left, Right, Select, Back, Details). After reassigning all five pads the legends showed the new pads' names and colours on Home, Library and Settings, before and after a reload.

### 1.7 Menu hits softer than velocity 20 are ignored, and two hits on one pad within 150 ms count once. PASS

Reading: "ignored" means the screen's markup and everything in storage are unchanged. Velocity 19 is ignored and 20 acts. A second hit on the same pad 150 ms or less after an accepted one changes nothing; at 151 ms it counts.

What I saw (vel.js, 1280 by 720), in 22 kinds of menu state (Home; Library headings, categories, songs, both info panels; Ready, on a row, adjusting Tempo, adjusting Section; Results; Settings rail, seven panes, adjusting a value), each case from a fresh reload:
- 330 soft cases (each of the five menu pads at velocity 1, 10 and 19): nothing changed in any.
- Velocity 20 gave the same result as velocity 90 in all 110 cases, and a velocity-10 touch 60 ms before a real hit did not swallow the real hit.
- 440 double hits at 1, 75, 149 and 150 ms: all equal to one hit. 220 double hits at 151 and 200 ms: all equal to two hits.
- In real time (rt.js: second hit sent by a timer and stamped by the clock, and also with no time stamp at all): gaps of 7 to 146 ms moved the Home focus once, 161 to 401 ms moved it twice, 20 of 20 as expected.
- In the two listening screens (listen.js): see 1.8.

### 1.8 Kick, hi-hat, ride and Crash 2 do nothing in menus, and no pad hit navigates during a song (with the amendment for the two listening screens). FAIL

Reading: "do nothing in menus" has two reasonable readings: (a) these pads never cause a menu action, and (b) these pads have no effect on the menus at all, including on what a later menu pad does. I used (b), the stricter. I did not count the kit picture and MIDI monitor in Settings, Kit lighting up as "doing something", nor pad sounds.

What passes:
- In the 22 kinds of menu state, 572 hits at velocity 127 and 64 from kick, hi-hat, ride, Crash 2, the hi-hat pedal, open hi-hat, hi-hat edge, ride bell, ride edge, Crash 2 edge and three unmapped notes changed nothing on screen or in storage, and a snare hit 300 ms afterwards did exactly what a snare hit alone does (vel.js).
- During a song (play8.js): 130 hard hits from every pad and zone through the count-in and the whole song, and 117 through a calibration run. The Play screen stayed up, the same run kept going, and each ended by itself on Results. Twelve more strokes straight after the end pressed nothing. Enter, arrows, Tab, "?" and the letter keys did not navigate during a song either.
- The amendment's conditions for the two listening screens (listen.js at 1280 by 720; the crawl for the first condition; the focus and legend of these screens were also checked at the other two sizes by sweep.js):
  - Only a deliberate Select opens them: in the crawl all 38 ways into a listening state were Select; on every Menu pads row and on a Learn button, Crash 1, kick, hi-hat, ride, Crash 2, the pedal and an unmapped note opened nothing. (By mouse, a click on a row, a Learn button or a pad in the kit picture also opens one; I took a click as deliberate.)
  - The screen says it is listening: the row reads "Hit a pad…" with the note "Select a row, then hit the pad you want. A pad already in use swaps places. Tom 3 cancels." and the legend "Tom 3 Cancel"; the Learn button reads "Hit it now…" with "Hit Kick now. Snare skips, Tom 3 stops." and the legend "Snare Skip, Tom 3 Stop".
  - They end by themselves: waiting for a menu pad ended at 6.03 s, with soft hits and unmapped notes arriving meanwhile and nothing changed. A single Learn row ended at 10.02 s; after a hit, 3.01 s after the last one. In "Learn all pads" I watched the last six rows time out one after another (63.3 s); I did not sit through all thirteen (it would be about 130 s).
  - 1.7 still holds: velocity 19 assigned and taught nothing, 20 did; a second snare 100 ms after the Select that opened the wait was not taken as the pad; a second kick 100 ms after the kick that was assigned did nothing; two different notes 100 ms and 149 ms after a taught note were not taught, and the same note as a separate stroke was.
  - A pad leads back out: Tom 3 cancelled the wait and stopped Learn with nothing changed, and two more Tom 3 hits reached Home. On the Back row, Tom 3 cancels and another pad swaps with it and then cancels and leads home. While Tom 3's own row is taught, Tom 3 is taught like any pad and the legend shows only "Snare Skip", which worked. Up, Down and Info pads were ignored while teaching another row and kept their notes.

What fails (lock.js, run alone, times measured inside the page; every repeat gave the same result):

| Where | Extra stroke | Then Tom 2 (Down) | Down accepted? |
|---|---|---|---|
| Results, after a song ended | none | at 1150 ms | yes, 2 of 2 |
| Results, after a song ended | kick at 900 ms | at 1150 ms | no, 0 of 2 |
| same | hi-hat, ride, Crash 2 at 900 ms | at 1150 ms | no, 0 of 2 each |
| Ready, after Escape quit a song | none | at 700 ms | yes, 3 of 3 |
| Ready, after Escape quit a song | kick, hi-hat, ride, Crash 2 at 350 ms | at 700 ms | no, 0 of 3 each |
| Ready, 1.5 s after Escape | kick or ride at 1500 ms | at 1750 ms | yes |
| Ready, after Escape | kick every 400 ms (7 strokes) | once, at 3000 ms | no |
| Ready, after Escape | hi-hat pedal every 400 ms | once, at 3000 ms | no |
| Ready, after Escape | none | once, at 3000 ms | yes |

So on Results and Ready, which are menus, a kick, hi-hat, ride or Crash 2 stroke inside the pause after a song stretches that pause to 0.6 s after the stroke, and a menu pad that would have worked is ignored. The rig README describes this stretch as intended ("playing on past the end cannot press a button"), but for these four pads it protects nothing, because they cannot press a button anyway. Its only effect is to hold the menu shut. A player who keeps a foot going on the kick or hi-hat pedal after a song, at anything faster than one stroke per 0.6 s, gets no response from the menu pads for as long as the foot keeps going, with nothing on screen to say why. Outside the pause these pads had no effect at all.

Under reading (a) this test would pass. The wording says "do nothing", so I give the verdict the wording requires. If the owner means (a), an amendment would settle it; otherwise the stretch should apply only to hits from the five menu pads.

### 1.9 Back works from every screen, and a crawl of every transition finds no dead end. PASS

Reading: from every state the pads can reach, pressing all five menu pads leads only to states from which Home can still be reached by pads; and the Back pad pressed again and again reaches Home. Play is left with Escape, Backspace or the on-screen Esc button, since 1.8 forbids a pad from doing it. Home is the root, so Back there has nowhere to go.

What I saw:
- Crawl (crawl.js, 1280 by 720, pack loaded, each transition replayed from a clean reload as MIDI hits): 770 states (Home 5, Library 449, Ready 42, Settings 272, Play 2) and 3,790 transitions. No state without a pad route to Home. No state where all five pads do nothing. From every state the Back pad alone reached Home in at most 5 presses, except the two states where Tom 3's own row is being taught (there Select skips out, and it times out after 10 s).
- Results, which the crawl cannot reach without playing (results.js, each size): from each of the three buttons, with and without Details, all five pads: Back goes to Ready, Retry to Play, Next to Ready, Library to the Library on the song, Info toggles Details.
- Play: Escape, Backspace and a click on the Esc button (53 by 31 px, inside the window) each went to Ready with Play focused; calibration ended on its own Results, and Back from there went to Settings on "Calibration Start".
- Keyboard: Escape from Ready, each Library level and Results back to Home (loop.js). Mouse: the legend's Back entry on Ready, at each Library level and on Results (I did not click the Back entry in Settings with the mouse; a click on empty space there cancelled a listening state).

Limits of the crawl, so nobody reads more into it: song rows are grouped by position (first, second, eighth, ninth, last but one, last, any other), so not every one of the 133 rows was expanded in every direction (all 133 were opened and started in 1.4); states reached after a menu pad was reassigned were recorded but not expanded (1.10 drives a reassigned layout home); the Results re-entry in results.js uses the app's own `go('results')` after one real run.

### 1.10 The five menu pads can be reassigned in Settings, and the change survives a reload. PASS

Reading: all five, by pads alone, to five pads none of which is a default menu pad for that action; the new pads must drive the menus and the old ones must not; and all of it must still hold after a reload. Also by keyboard and by mouse.

What I saw (remap.js, each size): by pads only, in Settings, Menu pads, each row in turn: Select, the row read "Hit a pad…", then the new pad. Result: Up kick, Down hi-hat, Select ride, Back Crash 2, Info Tom 2, stored at once. Before and after a reload: hi-hat moved down, kick moved up, Tom 2 opened the Library from Home, ride selected, Crash 2 went back to Home; Tom 1, snare, Tom 3 and Crash 1 changed nothing; legends showed the new names and colours. The layout was the same after a second reload and in a new tab, and the Settings rows named the new pads. "Reset menu pads" by pad restored the defaults, also after a reload. By keyboard (right and left arrows on a row) and by mouse (the arrow buttons) changes were made, swapped with the pad already in use, and survived a reload. Stored values I damaged on purpose (five times the same pad, unknown names, null) came back as five different real pads.

## Concerns outside the tests

1. After a song, menu pad hits closer together than 0.6 s keep being ignored. This is the same stretch as in 1.8 but for the menu pads themselves. My own script fell into it: after Escape, eight navigation hits 200 ms apart were all ignored. Nothing on screen says the pads are being held back. A player who quits a song and at once taps quickly through a menu will think the pads are dead until they pause.
2. Back and Info have the same colour in the default legend. Tom 3 and Crash 1 are both green (rgb 34, 197, 94), as in version 2's palette; the legend tells them apart only by a round or a diamond swatch and the name. The test asks for the pad colours and gets them, but from the drum stool two green entries are easy to confuse.
3. Teaching can leave a pad with no note. Teaching Tom 3's row with the kick's note gave Tom 3 note 36 and left Kick with no note at all, with no warning; only the menu pads are protected. The kick then cannot be played in any song until it is taught again or the mapping is reset. Afterwards the kick pedal worked as Back, so the menus were not lost.
4. "Learn all pads" takes up to about 130 s to end if it is left alone (ten seconds a row). On its Snare row the snare teaches itself instead of skipping, as the legend ("Tom 3 Stop" only) says.
5. In Settings, Kit at 1280 by 720, while a row low in the table is taught the line "Hit Kick now. Snare skips, Tom 3 stops." is scrolled out of sight; "Hit it now…" on the row and the legend stay visible.
6. Home's legend has no Back entry, and the Back pad there only returns the focus to Continue. Info on Home is a shortcut to the Library, not tips.
7. While waiting for a menu pad the legend shows one entry (Cancel) although eight other pads do something. The amendment allows this.
8. Sound without a click: I could not check the case of a returning player whose kit connects by itself and who never clicks (Chrome then refuses sound until a click or key press). This headless browser let sound run without one. With a faked "MIDI already allowed" the kit did connect by itself and two hits started the song.
9. Choosing a tutorial link by pad opened a new tab in this browser (I blocked its request). A real Chrome may block it as a pop-up; the app has a message for that, which I did not see fire.
10. A stored menu pad value that is a plain string is repaired correctly but leaves a stray key "0" in the stored object. Harmless.
11. How I ran things: the crawl and vel.js ran side by side, and later two queues ran side by side, against the brief's advice of one browser at a time. Nothing failed for timing reasons. The one timing-critical script, lock.js, ran alone and reports the times it really achieved. play8.js was not run at the other two sizes (I stopped it to save time); its results do not depend on the window. The review took about 100 minutes, not 45.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M1-r6/ and run as `node <script> <width> <height>` from that folder. Outputs are the .log and .json files beside them.

- lib.js: my own stand-in MIDI kit, the DOM-only "look" (shown screens, focus, legend), the page signature used for "nothing changed".
- t0-midi.js: hits arrive as MIDI; structure for 1.1.
- crawl.js `W H 1 [out.json]`: the pad crawl (about 20 minutes with the pack). Writes crawl-WxH.json.
- sweep.js `W H crawl-1280x720.json`: revisits every crawled state at another size.
- focus.js: the 1.5 and 1.6 hunt (mouse, keys, messages, resizing, long titles, editor, empty lists).
- results.js: every pad from every Results state.
- loop.js `W H [pads,keyboard,mouse]`: test 1.2.
- inputs.js: 1.3 (first version, see the note under 1.3) and 1.4. inputs13.js: 1.3 with the pause waited out.
- vel.js: 1.7 and the first half of 1.8 in 22 kinds of state (about 8 minutes).
- rt.js: 1.7 in real time.
- play8.js: pads during a song and calibration, Back from Play.
- lock.js: the pause after a song and the pads that are not menu pads (run it alone).
- listen.js `W H 1`: the two listening screens.
- remap.js: test 1.10.
- silent.js: the returning-player case in concern 8.
- queue.sh, qA.sh to qE.sh: the order I ran things in.

The pack was read in place through the app's own folder chooser in a throwaway browser profile. No pack file or note data is in my scripts, logs or this report; where a log had recorded the on-screen text of a pack row I replaced it with a placeholder.
