# Drum Hero test rig

Everything a reviewer needs to check milestone M0, and the tools later milestones are tested with.
Paths are relative to the project folder (`drum-hero/source/` in the project files). Node with Playwright and Python 3 are the only requirements.

## What is here

| Path | What it is | Plan test |
|---|---|---|
| `baseline/v2/index.html` | Frozen copy of Drum Hero v2, the app being replaced | 0.1 |
| `build.py`, `src/` | One-command build of the single-file app | 0.2 |
| `rig/robot.js` | Robot drummer: plays any chart through a simulated MIDI kit | 0.3 |
| `rig/check-robot.js` | Self-check of the robot against v2's scoring | 0.3 |
| `rig/snapshot.js` | Capture and restore everything the app saves in the browser | 0.4 |
| `rig/make-snapshot.js` | Builds the saved-data snapshot by driving v2 (file pickers and robot runs; the pad mapping and setlist are set through v2's own functions) | 0.4 |
| `rig/fixtures/v2-snapshot.json` | The saved v2 data: pad mapping, settings, practice log, two user songs, setlist, one attached recording | 0.4 |
| `rig/fixtures/click-74bpm.wav` | The recording attached in the snapshot | 0.4 |
| `rig/pack_reference.py` | Separate MIDI parser (Python, shares no code with the app) that counts notes per drum per file | 0.5 |
| `rig/fixtures/pack-reference.json` | Its output for the 50 files of the worship pack: counts only, no note positions | 0.5 |
| `rig/audit.js` | Measures text, scrolling and controls on every screen | 0.1 |
| `rig/fixtures/v2-audit.json` | Its output for v2 at 1440 by 800 | 0.1 |
| `dist/index.html` | The arcade build under test from Stage 1 onward (built from `src/` by `build.py`) | 1.x to 3.x |
| `rig/robot-arcade.js` | Robot drummer for the arcade build: pad hits as MIDI, screen reader, chart player | Stage 1 on |
| `rig/check-stage1.js` | The builder's own run of the 26 Stage 1 tests. Not a substitute for review | 1.x to 3.x |
| `rig/check-robot-arcade.js` | The 0.3 scoring checks run against the arcade build | regression |
| `rig/loudness.js` | How loud the app's own sounds are (peak, LUFS), rendered offline through the app's sound code | sound level |
| `rig/smoke.js` | Opens every screen and saves a screenshot of each | - |

The worship pack's MIDI files are not in this folder and must never be copied into it, into the app, or anywhere
shared. The licence allows one user on up to two of their own computers and forbids redistribution. Only counts are kept.

## Commands

```
python3 build.py                                   # builds dist/index.html and prints its size and sha256
node rig/audit.js [app.html] [width] [height]      # default: baseline v2 at 1440 x 800
node rig/check-robot.js [app.html]                 # about 13 minutes, charts are played in real time
node rig/make-snapshot.js                          # about 3 minutes, rewrites rig/fixtures/v2-snapshot.json
python3 -I rig/pack_reference.py "<pack folder>" rig/fixtures/pack-reference.json
```

Run timing-sensitive commands (`check-robot`, `make-snapshot`) one at a time. Hits are delivered by timers, so a
busy machine can make a hit arrive late. The time stamped on each MIDI message is always the intended time, which
is what the app scores, so late delivery normally does not change a result, but a hit delivered after its note has
already been counted as missed will be lost.

## 0.1 Audit definitions

The window is 1440 by 800 CSS pixels unless stated. Each screen is opened with its tab in the top bar. For the
visible screen (the element with class `view` that is not hidden):

- **Words**: the screen's rendered text (`innerText`), split on white space, empty pieces dropped.
- **Controls**: elements matching `button, select, input, a, [onclick]` that have a non-zero width and height.
- **Page height**: `document.documentElement.scrollHeight`. **Screens tall** is page height divided by window height.
- **Text items**: visible elements that directly contain non-blank text. **Median font** is the middle value of their
  computed `font-size`. **Under 14 px** counts those with a font size below 14.
- **Charts visible without scrolling** (Lessons): `.card` elements whose box overlaps the window before any scrolling.
- **Highway share** (Play): the area of the `#highway` canvas divided by the area of the window.
- **Settings beside the highway** (Play): visible `select`, `input` and `button` elements in the side panel,
  not counting Start and Stop.
- **Start needs scrolling**: the bottom edge of the Start button is below the window.
- **Tips**: the hint paragraph a chart shows under its title on the Play screen (the chart's `tip` text). Words are
  counted per distinct tip, so the one tip shared by the 40 rudiments counts once. There are 44 distinct tips.
- **Tabs**: buttons in the top bar that switch screens.

Numbers recorded in the plan for v2 at 1440 by 800:

| Measure | Value |
|---|---|
| Lessons: words | 1,656 |
| Lessons: controls | 115 |
| Lessons: page height, screens tall | 3,262 px, 4.1 |
| Lessons: charts visible without scrolling | 14 of 83 |
| Lessons: median font, text items under 14 px | 12 px, 290 |
| Play: words | 154 |
| Play: page height, screens tall | 1,048 px, 1.3 |
| Play: highway size and share of window | 1,082 by 608, 57% |
| Play: settings beside the highway | 12 |
| Play: Start needs scrolling | yes |
| Kit setup: words | 176 |
| Tips: average words, longest | 14, 29 |
| Tabs | 6 |

A reviewer should measure these with their own script from the definitions above and compare. `rig/audit.js` is
there to show one way to do it, not to be trusted.

## 0.2 Build

`python3 build.py` joins `src/shell.html` and the `src/*.js` files (in name order) into `dist/index.html`. The output
depends only on those files. When M0 was reviewed, `src/` held the v2 sources and the output was 109,708 bytes with
sha256 `a29ad22f82da7666da581815343a5503d68a8506c0124d91f5e89a61cee25942`, identical to `baseline/v2/index.html`.
From Stage 1 on, `src/` is the arcade build. The v2 sources are kept unchanged in `baseline/v2/src/`.

## 0.3 Robot drummer

`robot.open(file)` starts Chromium with a stand-in for Web MIDI: the page sees one input called "Robot TD-17" and
one output. The robot presses the app's own Connect button, so it arrives the way a real kit does.

`robot.perform(page, options)` picks a chart, sets the Play controls, presses Start, then sends one note-on
(status `0x99`, channel 10) per chart note, each stamped with the time the note is due plus the timing error asked for.
Options: `chart`, `range`, `repeat`, `tempo`, `offsetMs` (positive is late), `jitterMs`, `seed`, `velocity`
(`'chart'` or a fixed number), `velScale`, `dropArt`, `skipEvery`, `dyn`. It returns the Perfect, Good, OK and Miss
counts shown on the results screen, the stars, and the practice log entry the app saved.

v2 scores a hit Perfect within 35 ms, Good within 75 ms, OK within 120 ms, and credits it to the nearest unplayed note
on that pad. So at 0 and 30 ms late every note is Perfect, at 60 ms every note is Good, at 100 ms every note is OK,
provided two notes on one pad are more than twice the lateness apart. The single stroke roll at its own tempo has
notes 167 ms apart, so `check-robot.js` slows it to 60 BPM for the timing table and checks the nearest-note case
separately.

v2 remembers the last tempo used for each chart. The robot therefore always sets the tempo: to `tempo` when given,
otherwise to the chart's own tempo.

What the robot depends on inside the app, which later versions must keep available: `playChart(id)` to open a
chart, the Play controls `#range #repeat #bpm #dyn #backing #start` (set by script, not by clicking), `game.notes`,
`game.start`, `game.lat`, `mapping`, `runLog`, the results markup, and delivery through the input's `onmidimessage`
hook. It sends note-on messages only (no note-off, hi-hat pedal position or choke) and switches backing drums off.

## 0.4 Saved-data snapshot

`rig/fixtures/v2-snapshot.json` has these parts:

- `madeWith`: which app file produced it and that file's sha256.
- `snapshot.localStorage`: every key starting `drumhero.` exactly as v2 wrote it (`mapping.v1`, `charts.v1`,
  `play.v2`, `log.v1`, `set.v1`).
- `snapshot.indexedDB`: every record of the `audio` store in the `drumhero` database, as base64 with its key, file
  name, type, size and sha256.
- `expected`: what v2 itself reports after loading that data: the pad mapping (Tom 1 has an extra note 60, cross-stick
  has an extra note 39), settings (latency 12 ms, note speed 1.3, click off, a remembered tempo for five charts), six practice runs,
  two user songs (one with four named sections and an attached recording), and a three-item setlist.

`restore(page, snapshot)` from `rig/snapshot.js` writes all of it into a page's storage and reloads the page.
`make-snapshot.js` ends by restoring into a brand-new browser profile and checking that v2 shows the same data.

## 0.5 Pack reference

`rig/fixtures/pack-reference.json` lists, for each of the 50 files: folder, title, sha256 of the file, time signature,
tempo, length in bars, note count, notes per MIDI pitch, notes per drum, velocity range, and how many notes share a
drum and a moment with another note.

Drum assignment (plan test 8.4): 36 kick; 38 and 40 snare; 42 closed hi-hat; 46 open hi-hat; 48 and 50 Tom 1;
45 Tom 2; 41 and 43 Tom 3; 49 Crash 1; 57 Crash 2; 51 and 52 ride.

Totals: 50 files, 2,953 notes. Eight times, two snare notes sound at the same moment: four in "Verse Ready"
(pitches 38 and 40 together) and four in "Vibey Toms" (the same pitch twice). On a real snare that is one hit, so the
pack holds 2,945 distinct hits. `notesByDrum` counts every note; `hitsByDrum` counts such a pair once.

## Notes carried forward from the M0 review

The reviewer's full report is in `reviews/M0-round1.md`. Points later milestones must respect:

- Count anything a player can click as a control, including clickable cards, not only buttons and links.
- Measure tip length per chart as shown, as well as per distinct tip (v2: 21 and 14 words).
- Compare pixel measurements only on the same machine: fonts differ between this Linux rig and a Mac.
- The simple timing table (0 and 30 ms Perfect, 60 Good, 100 OK) only applies where notes on one pad are more than
  twice the lateness apart. Flam and drag rudiments never qualify. Keep test offsets away from 35, 75 and 120 ms.
- The snapshot has no tempo-change chart, no audio offset, no MP3 or M4A and no `drumhero.play.v1` entry, and its log
  is dated 11 November 2026 (v2's readiness figures only count the last 30 days). Widen it before the migration tests.

# Stage 1: the arcade build

`dist/index.html` is the app under test. Open it in Chromium straight from the file. Nothing in it needs a network.

## How it is driven

There are six screens: Home, Library, Ready, Play, Results, Settings (`section.screen`, ids `home library ready play
results settings`). One is shown at a time. The others carry the `hidden` attribute.

Every menu screen is driven by five actions. Each can be given three ways:

| Action | Pad (default) | Keyboard | Mouse |
|---|---|---|---|
| Up / previous | Tom 1 | Arrow up, Shift+Tab | click the item, or the legend entry |
| Down / next | Tom 2 | Arrow down, Tab | click the item, or the legend entry |
| Select | Snare | Enter | click the item |
| Back | Tom 3 | Escape, Backspace | click the Back entry in the legend |
| Info | Crash 1 | `?` or `/` | click the Info entry in the legend |

- A click on an item focuses it and selects it. The pad legend at the bottom of each menu screen is clickable, which
  is how the mouse reaches Back and Info.
- Arrow left and right change the focused value on Ready and in Settings (on Results they move between the buttons).
- Letter keys play pads (`f` snare, `g` Tom 1, `k` Tom 2, `l` Tom 3, `r` Crash 1, `u` Crash 2, `o` ride, `j` hi-hat,
  space kick), so they drive the menus exactly as the pads do.
- Lists wrap around: Up on the first item goes to the last. This holds on Home, at every level of the Library, on
  Ready, on Results and in Settings. The shortest route to an item can therefore be upward.
- "Inputs" in the plan means pad hits sent as simulated MIDI note-on messages.

Pad rules in menus (tests 1.7, 1.8):

- Only the five menu pads do anything. Kick, hi-hat, ride and Crash 2 are ignored (with the default assignment).
- A hit softer than velocity 20 is ignored.
- A second hit on the same pad 150 ms or less after an accepted hit on that pad is ignored (compared on the time
  stamp of the MIDI message).
- For 1 second after a song ends on Results, and for half a second after a song is quit, pad hits are ignored, so a
  last stroke or a ringing cymbal cannot press a button. A menu pad's stroke made during that pause (kick, hi-hat, ride and Crash 2 have no effect on it) stretches it to 0.6 seconds
  after that stroke, so playing on past the end cannot press a button either. Keyboard and mouse are not held back.
- During a song no pad navigates. A song is left with Escape or the Esc button in the corner.
- Two Settings states listen to the whole kit. In both, the legend shows exactly what the pads do, soft touches
  (under 20) and double triggers are ignored as everywhere else, and the menu pads cannot be lost:
  - **Waiting for a menu pad** (Settings, Menu pads, Select on a row; at most 6 seconds). The legend shows one
    entry: the Back pad cancels. Any other of the nine pads becomes the row's pad; a pad already in use swaps places.
    Anything that is not one of the nine pads (the hi-hat pedal, an unmapped note) is ignored. To move Back itself,
    use the Back row: the pad hit there swaps with it. Escape or a click also cancels.
  - **Kit Learn** (Settings, Kit; a row with no hit is skipped after 10 seconds). The focus sits on the row being
    taught. The legend shows the Select pad as Skip and the Back pad as Stop. A note that belongs to another menu pad
    is never taken from it (Up, Down and Info pads are simply ignored on other rows); to change a menu pad's notes,
    teach it on its own row, where it is taught like any pad and its legend entry is left out. The first hit sets
    the row's note (a note the row already has leaves its other zones alone), more hits within 3 seconds add zones.
    A second hit 150 ms or less after a hit that was taught is ignored, whichever zone it comes from, so a double
    trigger teaches one note; a second zone is added by a separate stroke (found by the M1 round 4 review).
    The stroke that opened the listening (Select on a Learn button, or a skip in Learn all pads) counts as the first
    hit of such a pair, so its own double trigger is not taught on the Select pad's rows (M1 round 7 review).
    A menu pad's own row never gives away its last note, not even to its own Cross-stick, Open or Bell row, and a
    note that a row lets go of goes back to the row that has it on a Roland kit, so the snare head cannot end up
    with no note (found by the M1 round 3 review, 15 November 2026).
    Enter skips, Escape stops, and a click anywhere else stops.
- Things that need a file chooser or a typed answer (Import, New chart, Add worship pack, Load mapping, Attach audio,
  Delete, Remove pack, Restore, the Setlist name) never open for a pad hit: a banner asks for the mouse or keyboard.
  A tutorial link chosen by pad is opened with `window.open`; if the browser blocks it, a banner says so.
- In Settings, Kit, the kit picture and the MIDI monitor show every hit, including ignored pads. They do not move
  the focus or change a setting.

Messages (the red strip):

- A message is a strip across the very top of the window (`#banner`), shown for nine seconds. It is not drawn over a
  menu screen: the screen moves down by the strip's height (`--bn`) and gets that much shorter, so a message can
  never cover or cut the focused item, whatever its length. On Play it lies over the top of the highway.
- A message belongs to the screen it appeared on. Going to another screen removes it. The sound hint is shown after
  the pad hit has done its work, so it appears on the screen the hit led to.
- A message appearing or leaving does not restart the song preview.
- Only three messages can appear on Home (no MIDI in this browser, MIDI blocked, click once for sound). Each is six
  words or fewer. Home's own text is at most 32 words (the Continue title is cut to four words, the kit name to three,
  and the legend is at most twelve words when every menu pad has a two-word name), so Home is 38 words at its fullest
  with a message showing.
- A message raised by something in Settings (an import, the pack, a backup) is shown in Settings only. If the player
  has already left Settings when it arrives, it goes to the MIDI log instead of the strip.
- The Library at its fullest is 147 words: four headings (6 words), six categories of four words, eight song rows of
  eleven words (title cut to eight), the top bar (8), the legend (15) and a six-word message. An info panel at its
  fullest is 142: title cut to ten words, tip to 32 (the longest built-in tip is 29), at most five links (the most
  any built-in chart has) with titles cut to eleven words and channel names to three, and a six-word message.

Where things are:

- **Home**: Continue (focused on arrival, opens Ready for the suggested song: since Stage 4 the next chart on the path, before that the last song opened), Library,
  Setlist, Warm-up, Settings. Crash 1 on Home is a shortcut that opens the Library in one hit.
- **Library**: three levels. Headings (Lessons, Worship pack, My songs, Rudiments), then the heading's categories,
  then the category's songs. Opening the Library from Home always starts on the first heading. Select goes one level
  in, Back one level out. A heading with a single category opens its songs directly. Eight song rows are drawn at a
  time and the window of eight follows the focus. The eight rows are sized by the page's own layout (a grid of eight
  equal rows), so they are right from the first drawing after a reload. A title too long for one line takes a second
  line. At most six categories are drawn at a time; with more, the window of six moves with the focus. With "Show: Not played" on and nothing
  left in a category, the list says "All played." and Select shows a message saying how to see the songs again.
  A worship pack folder holding more than 16 charts is split into numbered categories ("Name 1", "Name 2") of 16 or
  fewer; a long folder name is cut to three words before the number, so the parts never read the same. Info on a song or a category opens its tip, its tutorial links
  and "Add to setlist". Sort and Show (top right, mouse) are also in Settings, Library, for pads.
- **Ready**: Play (focused on arrival), Section, Tempo, Loop, Mode. Select on a choice starts adjusting it: Up and
  Down change the value, Select or Back ends (Back does not undo the change). On Tempo, Up and Down move through 60, 70, 80, 90 and 100% of the song's
  tempo, and Info switches to steps of one BPM. Mode switches between Practice and Perform. Perform plays the whole
  song once at its own tempo, so the other three choices are greyed out.
  The arrows of a choice (and − and + on Tempo) are drawn only on the row that has the focus or the mouse over it,
  so the screen stays under its 60 words at its fullest: 55 words with a hand-made eight-word title, a four-word
  section name, stars, a two-word Select pad, Tempo being adjusted and a six-word message showing; 57 with the
  mouse resting on another row. Each whole-BPM step reads as its own percentage (68 BPM of a 75 BPM song is the
  90% step and says 90%), so the five steps always read 60, 70, 80, 90 and 100%; a tempo between two steps reads
  as the nearest whole percent.
  A practice tempo runs from 40% to 130% of the song's own tempo, with no fixed floor or ceiling (after M3 review
  round 1: a 30 BPM floor kept slow hand-made songs from reaching 60%). The share is taken from the song's exact
  tempo. Tempos are whole BPM and a fine step is one BPM, with two exceptions (after M3 review round 2): a song
  slower than 30 BPM, which only a MIDI import can be, is held to a tenth of a BPM and its fine step is a tenth, so
  fine steps always reach tempos between two big steps; and a song whose own tempo is not a whole number (92.5 BPM)
  is held to a tenth too, so its 100% and Perform are its real tempo. The floor and the ceiling read 40% and 130%.
  In Perform the greyed choices show no arrows.
- **Results**: Retry (focused), Next, Library. Info swaps the stars and score for the details (per drum, per
  section) and back again, so the screen never needs scrolling. Back returns to Ready.
- **Settings**: a rail of twelve sections on the left. Select opens the section, Back returns to the rail. Rows with
  arrows are adjusted like the choices on Ready. The chart editor is mouse and keyboard only; a field being typed in
  carries the one focus mark itself, and Escape or Enter leaves it. Progress shows one table at a time (Charts or
  Last 20 runs), six rows a page, so pads reach every row.

## Definitions used for the Stage 1 tests

- **Screen text / words**: `innerText` of the one visible screen, split on white space, empty pieces dropped. The
  legend counts. Arrow glyphs on value rows count as words.
- **Menu text**: every text node inside a visible menu screen (all screens except Play). Font size is the computed
  `font-size` of its parent element. Text inside the kit picture (an SVG that scales) is multiplied by the picture's
  scale. Text drawn on the Play canvas is not menu text.
- **Long names**: titles are cut to a fixed number of words wherever they are shown (8 in a song row and on Ready, 10 on
  Results and the info panel, 5 on Home, section and category names 4), so a long title cannot push a screen over
  its word limit.
- **Sound**: Chrome lets a page make sound only after one click or key press. A pad hit does not count. The first
  pad hit that the menu accepts before that raises a banner at the top, once. A hit the menu ignores (a soft touch,
  a double trigger, a pad that is not a menu pad, an unmapped note) raises nothing (M1 round 5 review).
- **Focused item**: an element with class `focus` inside the visible screen that has a box on screen.
- **Focused row, 28 px** (test 2.3): built to the widest reading. Whatever carries the focus mark on any menu screen
  is 1.8 rem (28.8 px in a 1280 px window), every word of it: Library headings, categories, song rows (title, stars
  and tempo) and info-panel lines (title and channel name), the choices on Ready, the buttons on Results, the item
  under the focus on Home, and in Settings the sections, the value rows, the small buttons (Learn, Save mapping and
  the like) and a chart editor field while it is being typed in. List rows keep room for the larger text; a row of
  small Settings buttons can rewrap when one of them grows.
- **Song titles, 22 px** (test 2.3): a song title is 1.4 rem (22.4 px in a 1280 px window) or more wherever a menu
  shows one: Library rows, the info panel, Home, Ready, Results, and in Settings the My songs list, the Setlist, both
  Progress tables and the editor's Title field.
- **Legend**: the `span` elements inside `.legend` of the visible screen. Each has a swatch (`i.sw`) in the pad's
  colour, the pad's name and one or two words.
- **Song row**: `#rows .song`. Its four children are the title (`.ti`), difficulty pips (`.pips`, five dots, `u.on`
  is a filled one), best stars (`.stars`, empty until a whole-song run exists) and tempo (`.bpm`).
- **Chart count**: the text of `#libTotal`.
- **Difficulty** (to be published properly in M9): points = hand notes per second in the busiest bar (kick, hi-hat
  foot and grace notes not counted, at the chart's own tempo) + 0.4 for each pad used beyond the first + 1.5 if the
  chart has grace notes + 0.5 if it has both ghost notes (under 55) and accents (over 108). Under 3.2 points is
  level 1, under 4.2 is 2, under 5.4 is 3, under 6.8 is 4, otherwise 5.
- **Played** (the "not played" filter): the practice log holds at least one run of the chart, whole or part.
- **Preview**: one second after the focus lands on a song row, the first two bars are played with the built-in drum
  sounds at the backing volume. `lastPreview` records the last one started: `{ id, at, bars, notes, ms }`. Moving the
  focus or leaving the screen stops it. Chrome only lets a page make sound after a click or a key press, so a preview
  cannot sound before the first one.
- **Remembered devices** (after M3 review round 1): the kit input chosen in Settings, Kit is stored (`prefs.midiIn`,
  id and name) and is the kit again after a reload; without a stored one the app takes an input that looks like a
  Roland kit, else the first. The EZdrummer output is stored by name; if it is unplugged another output stands in
  without replacing the stored choice. Choosing EZdrummer as backing drums, or switching pad forwarding on, asks
  Chrome for MIDI when the kit is not connected yet (as version 2 did). The Progress table choice (the row is called Table) is stored too. Before MIDI
  is connected, the EZdrummer output row names the stored output and the Kit row reads "Connect" plus the stored kit.
- **Remembered per song**: the tempo and section last chosen on Ready (`prefs.bpmBy`, `prefs.secBy`). Loop and Mode
  are remembered once for all songs.
- **Worship pack**: not part of the app file. Settings, My songs, "Add worship pack" reads a folder of MIDI files
  into this browser's storage (`drumhero.pack.v1`). Tests that mention pack charts need the pack added first. In a
  test, `page.setInputFiles('#packDir', folder)` does the same as choosing the folder. The pack must be read in
  place and never copied (see the top of this file). The full pack tests are milestone M8, not Stage 1.

App insides a check may read (top-level names in the page): `screen`, `lib` (Library position), `rd` and `rdUi`
(Ready), `resUi`, `st` (Settings position), `prefs`, `game`, `lastResult`, `runLog`, `lastPreview`, `HEADS`,
`categories(headId)`, `allCharts()`, `LESSONS`, `packCharts`, `userCharts`, `difficulty(chart)`, `openReady(id, ctx)`,
`go(name, params)`, `padLockUntil`, `mapping`, `learning` (rows still to teach), `capturePad` (set while waiting for
a menu pad).

## Commands

```
python3 build.py
node rig/smoke.js [app.html] [outDir] [width] [height]
PACK_DIR="<pack folder>" node rig/check-stage1.js [app.html] [width] [height] [phases]   # about 6 minutes a size
node rig/check-robot-arcade.js [app.html]                                                 # about 13 minutes
```

## Sound level (13 November 2026)

Michael's first test at the kit: the app was very quiet in headphones on the Mac. Measured with `rig/loudness.js`, the
delivered build (8f687d01) played a song's backing drums at about -21 to -25 LUFS and the click at -28 LUFS, where
streaming music sits near -14. The cause was in the app: sounds went straight to the speakers at cautious levels, and
Backing volume was applied as a softer hit (velocity), which the sound code then cubed down further.

Rules since then:
- Every sound the app makes (click, backing drums, pad sounds, Library preview) goes to `master`, is raised by `LOUD`
  (2.5) and passes a soft ceiling (`ceilingCurve`, a wave shaper: straight up to half scale, rounded off to 0.97 above).
  The ceiling adds no delay. `wireAudio()` builds this once, when the audio context is made.
- Backing volume is a real volume on `backBus` (the setting squared, so 80% is about 4 dB down), set when a song
  starts and when the setting changes. With EZdrummer backing it still scales the velocity, the only handle MIDI gives. Notes for a MIDI output are
  handed over at most 70 ms (plus a frame) before they sound, built-in sounds 120 ms: a MIDI note cannot be taken
  back, so a pause leaves nothing sounding 100 ms later (round 5 of the M6 review measured up to 116 ms before).
- A song's own audio file (the `audio` element) does not pass the master; its volume is Song audio volume as before.
- Measured after the change: backing at 80% is -14.7 to -17.7 LUFS, at 100% -11.7 to -14, click alone -20.6, and
  nothing goes over the ceiling (peak -0.3 dBFS).

## Results: which drum went wrong (13 November 2026)

Michael's second finding at the kit: a low score on Four on the floor, many hits "too soft", and no way to see which
pads. Added to build 340295d3:
- `lastResult.problem`: one sentence of 14 words or fewer naming the drum that lost the most notes (missed, too soft
  or too loud; at least 2 notes and 15% of that drum's notes), shown in orange under the result line. With volume it
  gives the player's average hit and what the song asks, on the kit's 1 to 127 scale. Hidden while details show.
- The details table (Info) has a header row and a volume column per drum: soft and loud counts and
  "yours / song" averages. `lastResult.drums[]` carries `soft, loud, vel, want`.
- A robot playing g-floor4 at a steady 62 passes kick and hi-hat but fails the chorus snare (asks 118, floor 90 at
  Normal strictness). Whether to judge volume against the player's own level is with Michael on a decision card.
- My checks on this build: 87 of 87 at all three sizes and every scoring robot check.

## Volume is judged against the player's own level (14 November 2026)

Michael chose "Fit to my playing" on a decision card: how hard a hit reads depends on the module's sensitivity, so
fixed numbers punished a steady player. Rules (3-game.js, "The player's own level"):
- `prefs.lvl[key] = { b, n }`: for each drum, and separately for cross-stick, open hi-hat and bell (`pad:art`), `b` is
  how far the player's hits usually sit from the written velocity and `n` how many hits that rests on (capped at 64).
- A hit is judged against the aim: written velocity + `b`, held between 20 and 127. Tolerances are unchanged
  (Relaxed 40, Normal 28, Strict 18).
- `b` is fixed for the length of a song (`game.lvl`), so a verse and a chorus played alike still show, and is updated
  from the song when the song ends or is quit (`keepLevels`), weighted by hit counts. The song's figure is the
  middle value (median) of hit minus written, not the average, so a share of hits played far too loud or too soft
  does not pull the level towards itself (changed 16 November 2026; it holds while most notes are played as
  written). Only a hit that surely belongs to its note teaches the level (changed 18 November 2026): graded Perfect
  or Good, and with no other note for the same drum within 150 ms of its note (a grace note, a double), because a
  hit near two notes may have been meant for the other one; a flam chart played late used to teach the level the
  grace strokes' volume. A drum with no level on record is judged against the written volume until four such hits
  are in, then from the song so far, and when the last note has gone every hit of such a drum is judged again
  against the whole song's level (`settleLevels`), which is what Results, the star meter's last state and the score
  then show. A song with fewer than four teaching hits for a drum is judged against the written volume, as version 2
  did. Grace notes and the calibration
  run neither count nor learn. With strictness Off the level is still learnt.
- Results quotes the aim, not the written number: the details column reads "yours / aim", and the problem line
  gives the average of the hits that were off and the aim for those same notes.
- Known limits: a swell of less than about 55 velocity from softest to loudest passes at Normal even when played
  flat; after a change of pad sensitivity the first song or two read too loud or too soft.
- `rig/check-robot-arcade.js` covers this: a steady 62 on g-floor4, a kit at 40%, the saved level, a jump in level,
  ghost notes played flat, strictness off. Each case starts with `prefs.lvl = {}`.

# Stage 2: gameplay feel

Full screen after a reload (M4 review round 2): `toggleFull` works from what the window is doing, not from the kept choice, so one press of W after a reload goes full screen. Check: `node rig/check-full-reload.js dist/index.html`. An accented kick has a white edge on its brackets, like every accented note.

Stage 2 (M4 to M7) changes the Play and Results screens. Everything in "Stage 1: the arcade build" still holds
except where this section says otherwise.

## What changed from Stage 1

- **Play is the highway and nothing else.** No sidebar. A thin strip over the top of the canvas carries score,
  streak, the star meter, the multiplier with its meter, and the section name. In a loop it also carries the pass
  readout (see "Loop and ladder"). The pause button at the bottom right is an icon with no words. A message strip, when one shows, pushes
  the strip of numbers down by its own height.
- **Lane order follows the kit picture, left to right:** Hi-hat, Crash 1, Snare, Tom 1, Tom 2, Tom 3, Crash 2, Ride
  (`LANES` in 3-game.js). Colours are the kit screen's (`padColor`). The kick is a bar across all lanes with
  brackets at the edges of the hit line; the hi-hat pedal is a thin bar in the hi-hat lane.
- **Lane names** are DOM labels in `#laneNames`, placed on the hit line. They show during a count-in (start and
  after a resume), not while paused in mid-song, and are hidden once playing starts, so they do not count against the words on
  screen during play.
- **Perspective:** `geom()` gives the far end 54% of the near width (`FAR`), and notes scale with the lane width as
  they come nearer. Settings, Play, "Highway" switches to Flat (`prefs.flat`).
- **Note kinds without text** (`gem()`): accent = larger with a white edge (hollow notes get it outside their coloured outline, the pedal bar grows and gets it too); ghost = small and faint; cross-stick =
  hollow bar with a cross; open hi-hat = hollow diamond; ride bell = disc with a white core; grace = small, at the
  left of its lane; buzz = zigzag; left or right hand, where a chart gives it = white wedge on that side.
- **No text is drawn on the canvas.** All words on Play are DOM text, so `document.body.innerText` (or the rig's
  `RT.words()`) is the complete list.
- **Keys on Play:** Space or Escape pauses. Space resumes. Back on the pause menu (Escape, or the Back pad) quits
  the song to Ready, so Back still leads home from every screen; a song is left with Escape twice. `W` toggles full screen on every screen (F is the snare key). The keyboard kick key is now `b`.
  Full screen can also be switched in Settings, Play, "Full screen". Browsers only allow full screen from a real
  key press or click, so the Settings row cannot be switched by a pad (`byHand`). The choice is kept in `prefs.full`: a browser drops
  full screen on a reload, and the app puts it back on the first key press or click after one.
- **Results** has stars, score, three tiles (Accuracy, Volume, Streak), a "New best" flag, one coaching sentence
  and the actions Retry, Next, Library (plus Practice when a section scored under 80%). Info (Crash 1 or `?`)
  shows the per-drum and per-section breakdown; it is hidden on arrival.

## Hit feedback (M5)

- Every judged note, hit or missed, adds one effect at the hit line in its lane (`addFx`). Shapes: Perfect = pale
  gold burst of eight rays; Good = teal ring; OK = small grey square; Miss = large red cross. Too loud = pink up
  arrow, too soft = pale blue down arrow (`FX_LOUD`, `FX_SOFT`; neither is a pad colour). The arrow sits on the note,
  which is drawn again at the hit line for it (the kick as its bar across the lanes), and the grade shape is drawn
  on top of both with a dark edge, so grade and arrow can both be read from the first frame. There are no words.
- `game.fxAll` keeps every effect of the run with `born` (the frame number when it was judged), `first` (the frame
  number it was first drawn), `grade`, `dyn` and `lane`. `game.frameNo` counts drawn frames and `game.ft` holds the
  time between frames in ms. These exist for checking and cost nothing in play.
- Multiplier: x2, x3, x4 at streaks of 10, 20 and 30, back to x1 on a miss. `#mult` is the label, `#multMeter` the
  meter (role=meter, aria-valuenow = progress to the next step, 0 to 10).
- Star meter `#starMeter` (role=meter): `liveStars(g)` runs the same sum as Results with notes not reached yet
  counted as not hit, so it only grows and ends on the Results star count. `data-part` is the fill of the next star.
- Timing windows are `WIN = { perfect: 35, good: 75, ok: 120 }`, as in v2.
- Settings, Play, "Effects": Reduced (`prefs.fxLow`) draws no particles (`game.partsMade` stays 0) and never shakes
  the screen (`game.shakes` stays 0). The hit shapes and arrows stay, because they are the judgement.

## Count-in, pause and loop (M6)

- **Count-in:** one bar of the song's own meter before the first note, one count per beat the song is
  clicked in (`chart.pulses`, the same beats as the metronome and the tempo): 4 in 4/4, 3 in 3/4, 2 in 6/8 (dotted
  quarters) and 4 in 12/8. The bar is exactly as long as a bar of the song at the chosen tempo. `#countNum` shows the number, each count has a click and the first is accented.
  Clicks are scheduled through `clickAt(time, accent, dest)`.
- **Pause:** Space, Escape, the pause icon, or the kit input disappearing (no pad pauses: during a song every pad
  is a drum). `pauseGame(why)` stops the
  clock, silences the run (`muteRun`) and shows `#pause` with one line ("Paused", or "Kit unplugged. Plug it in
  again.") and four actions: Resume, Restart, Slower, Quit. Pads: Tom 1 and Tom 2 move, Snare selects (Resume has
  the focus on arrival), Tom 3 quits. Pad hits are ignored for the first 500 ms of a pause so the stroke being played cannot press a button
  (keys work at once). Slower restarts the run 5 BPM slower. Drum hits while paused are not judged.
- **Resume** rewinds to the start of the bar the pause fell in (`rewindTo`): notes from that bar on are un-judged and
  the score, streak and multiplier go back to what they were at that bar line. Then one bar of count-in, then play.
  When the kit comes back after an unplug the line clears and the menu stays, so the player chooses when to go on.
  A pause while a bar is being counted in (the first count-in, or the one after a resume) counts that same bar in
  again; it never steps back a further bar. A held Escape pauses once: the key's own repeats are ignored, so
  holding it does not go on to quit.
- **Kit unplugged:** the kit is gone when its input leaves the browser's list or stays in it with state
  "disconnected". In a song this pauses and shows the line whatever other MIDI inputs are present: another input
  that was there when the kit went (say an IAC bus) is never adopted as the kit. The song waits for the kit's own
  port or for any input that was not there at that moment (a kit that comes back under a new id). Outside a song
  the app still falls back to another input as before.
- **Attached recording:** the song audio follows the game clock. It starts up to 3 s before the bar, too quiet to
  hear (volume 0.001, not 0: a muted element is moved to another output and jumps about 30 ms when it comes back),
  and is steered onto the clock by playing a touch fast or slow (a jump only when it is more than 100 ms off). At
  tempos away from 100% small corrections carry on while the song is heard; near 100% the steering ends 0.9 s before
  the bar and the audio then plays at exactly the song's speed (`audShift` learns the few ms the browser moves the
  sound when it stops changing speed). Measure with `songAudio.currentTime` against
  `(game.t0 + chartPos(game, performance.now() - game.start).pos % game.span + audioOffset) / 1000`.
  **From the very top of the file** (the first bar of a song, or a recording that comes in after bar 1, which is a
  negative audio offset) there is nothing to play early, and a player takes a machine-dependent tenth of a second
  or so to get going. So during the count-in the start is rehearsed at volume 0.001 (played for a moment, the delay
  measured into `audStart`, then parked at the top), and play is pressed that much before the chart reaches the
  top of the file. While play has been pressed but the chart has not reached the top, the element reports
  "playing" near position 0 with the volume still at 0.001: it is not heard then. The volume comes up only when the
  file is really moving and within about 23 ms of the chart (`game.audTop` is 0); if it came in further off it is
  put right with a short push of speed while still at 0.001, so the recording can come in up to about a third of
  a second late (roughly one start in six on the build machine) but is not heard out of step. "Heard" therefore
  means playing with `songAudio.volume` above 0.01. `rig/check-m6-extra.js` checks every frame of 60 such starts.
  **In a looped section** there are two players for the recording (`songAudio`, the one that is heard, and
  `audAlt`). For the last two seconds or so of a pass the second player is run in at volume 0.001 towards the start
  of the section, steered exactly as at the first start, while the first plays the pass out untouched. At the pass
  boundary the two change places (`audChange`; the names swap too, so `songAudio` is always the player that is
  heard). The change is made by a timer that lands on the boundary to well under a millisecond, not on a frame.
  So mid-file the recording carries over a repeat with no break. When the section starts at the very top of the
  file there is nothing to run in, and the second player starts as at a first start from the top: the recording
  is then unheard for roughly 50 to 100 ms after the repeat, and for about a quarter of a second on the occasions
  when the start lands more than about 25 ms off and is put right with one corrective jump (`seekLag`, learnt, is
  how long a jump takes). In a pass shorter than
  about 1.3 s the second player is started as soon as the pass begins, so those carry over the same way; at the
  very top of the file with passes under a second (one bar at 260 BPM) a corrective jump can take the unheard
  stretch to about a quarter of a second, which is then just over one beat. The player being heard is brought to
  full volume at the moment the second one is started (round 5 of the M6 review found it left silent in passes of
  1.3 to 2.3 s). Test 6.7 was amended by Michael on 18 November 2026: at the very top of the file the recording may
  be unheard for up to 0.4 s after a repeat. To stay inside that, a recording that is being put right after a start
  is let be heard as soon as it is within 14 ms during a timed push, and from 0.3 s after the repeat as soon as it
  is within 25 ms; from the very top of the file at most one corrective jump is made before the timed push. While it is heard at normal speed and has fallen more than 28 ms behind (the player hiccuped), it
  is hushed, moved and let be heard again in step (a short drop-out), because switching the speed changer on would
  first set it back further; ahead of the chart by more than 22 ms it is steered. In a loop the second player is only started while the one being heard is within 28 ms (once it is started the first is left alone), so a recording that came in off after a resume with a short count-in is put right first; passes under about 1.6 s start the second player up to 0.36 s before the repeat. Once the chart is past the end of
  a recording shorter than its song, the recording stays stopped (round 2 of the M14 review found it restarting
  over and over; version 2 did the same). A run of one section pauses the recording where the section ends (it does not play
  on into the next section before Results).
  **A resume into the first bar of a later pass** runs the recording in from just before the section (`game.audPre`),
  as at the first start, not from the end of the pass before; so it is in step at the bar line (round 4 of the M6
  review found it a whole section away there).
  To measure across a repeat, read `songAudio` afresh at every sample (do not keep a reference to the element),
  and compare with the chart position worked out from the clock at that same instant.
- **Loop and ladder:** a looped section repeats with no rest between passes. `#passTag` reads like "2/4 100%": the
  pass being played, how many there are, and the accuracy of each finished pass; finished passes are kept in
  `game.passPct` (they are not shown on Results). A pass's figure is notes hit over notes, rounded down (18 of 19 reads 94%), and the ladder goes by that same figure, so a pass under 95% never raises the tempo. During the count-in after a resume the readout already shows the pass being counted in. Settings, Play, "Tempo ladder" (`prefs.ladder`): when a pass ends at 95% or better
  the next pass is 5 BPM faster (`retime`), up to the song's ceiling. Since 18 November 2026 the raise is written in
  ahead of time: while the pass being played can still reach 95% (misses so far allow it) the chart from the coming
  repeat on is already at the new tempo (`game.ladPred`), and it is taken out again the moment 95% is out of reach.
  So the new tempo begins exactly on the repeat, and the recording's second player is run in at that tempo; nothing
  changes speed in mid-pass. Only when the very last notes decide it (within 150 ms of the repeat, or a last note
  left unplayed) is the tempo put right about 0.13 s into the next pass, as before; the recording is then hushed and
  moved (a drop-out of about a fifth of a second) instead of being bent, because a change of speed while it is
  heard sets a browser's player back by a few hundredths of a second. `game.curBpm` is the tempo of the pass being
  played. Accuracy of a pass = notes hit / notes, grace
  notes left out.
- Test 4.6 was amended by Michael on 16 November 2026 ("Allow it in loop mode"): in a loop the pass number and pass
  accuracy may be on screen during play, inside the 15 words. Outside a loop the readout is not shown.

## Results and coaching (M7)

- `coach(result)` returns exactly one sentence of 14 words or fewer. It picks the largest of: missed notes, hits
  too loud, hits too soft, hits early by more than 35 ms, hits late by more than 35 ms (a kind needs at least 2 notes
  and 15% of the notes to count as the problem; if none reaches that, the largest that happened at all is named, and
  a run with nothing wrong says so). Notes hit with the wrong sound (a cross-stick, open hi-hat or bell note played
  plain, or the other way round), grace notes left out and extra hits are counted and compared in the same way.
  Forms:
  "Rushing: 12 of 60 hits early by about 48 ms, so lay back." / "Dragging: ... late by about 48 ms, so push on." /
  "Most misses in Chorus: 9 of 24 notes." (when one section holds at least half the misses) /
  "Snare: 9 of 24 notes missed." / "Missed 20 of 60 notes, spread over the kit." (no drum holds half the misses) /
  "Wrong sound on 16 of 16 notes: play the cross-stick, open hi-hat or bell." /
  "Grace notes: 0 of 16 caught, so add the soft note before each." / "16 extra hits: play only the notes written." /
  "Too loud on Snare: 9 of 24 hits at 120, aim 92." / "Too soft on ...".
- Volume is judged against the player's own level (see the section above), so a script that plays every note at one
  velocity is not "too loud": the level follows it. To script too loud or too soft, play most notes as written and a
  share of them (for example every fifth) at 127 or at 20, with strictness Strict (`prefs.dyn = 18`), from an empty
  `prefs.lvl`.
- The breakdown (Info) lists every drum and every section: up to ten sections one under another with hit and volume
  percentages, more than ten in columns with the hit percentage. A song with one section has no section list.
- `lastResult.fix` is the lowest section under 80% (judged on the unrounded figure, so 79.5% counts as under) (`{ sec, name }`) on a whole-song run; it adds the Practice
  action, which opens Ready on that section with loop 4, Practice mode and tempo 85% of the song's own.
- "New best" shows when the run beats every earlier logged run of the same song and range (the first run of a song
  is a new best when it scored above zero).
- The log entry has v2's fields: `id, title, d, bpm, native, pct, dyn, eff, stars, off, whole, range, dur, secs`.

## Commands

    node rig/check-stage2.js dist/index.html 1280 720          # all 31 tests; add m4,m5,m6,m7 to run some
    PACK_DIR="..." node rig/check-stage1.js dist/index.html 1280 720
    node rig/check-robot-arcade.js dist/index.html
    node rig/smoke.js dist/index.html

In-page helpers the Stage 2 check adds to the page (not part of the app): `RT.play(pred, offsetMs, vel)` hits every
due note through the simulated MIDI input, `RT.stop()`, `RT.clicks`, `RT.words()`.

# Stage 3 (M8 pack import, M9 loop and fill practice, M10 song builder)

## Worship pack (M8)

- Settings, My songs, "Add worship pack" opens one folder picker (`<input id="packDir" webkitdirectory>`). Every
  `.mid` file under the chosen folder is read; the folder a file sits in becomes its Library category under the
  "Worship pack" heading. The message afterwards reads "Worship pack: 50 imported, 0 failed."
  In a script: `page.setInputFiles('#packDir', PACK_DIR)`.
- Note map (`PACK_IN` in `src/4-midi.js`): 36 kick, 38 and 40 snare, 42 closed hi-hat, 46 open hi-hat, 48 and 50
  Tom 1, 45 Tom 2, 41 and 43 Tom 3, 49 Crash 1, 57 Crash 2, 51 and 52 ride.
- Each note is moved to the nearest 32nd-note or 16th-note-triplet place (the most any note of the pack moves is
  21 ticks of 480). Two snare notes at the same moment (the same tick) become one hit at the louder volume, which
  happens 8 times in the pack and is why its 2,953 notes are 2,945 hits. Nothing else is merged.
- The Library lists the pack's folders in playing order: Closed Hat, Open Hat, Ride, Tom, Builds, Fills (10, 10, 6,
  10, 10 and 4 charts); a folder with another name comes after them. Mac side files ("._name.mid") are passed over.
- A pack chart: `{ id: 'pk-<folder>-<title>', title, pack: <folder>, packed: true, ts, pulses, sub, bpm, bars, notes, sections }`
  in `packCharts`, stored in the browser under `drumhero.pack.v1` (so it is part of the backup file). Importing
  again replaces charts with the same id.
- A chart's title is its file name without the extension. A name over 28 characters is cut at a word and ends in an
  ellipsis, so it fits its Library row (`fitTitle`); the whole file name is kept in the chart's `file` field.
- The pack's tempo is read from the file's first tempo event and kept to two decimals.
- Nothing of the pack is in the app file or in `src/`. `rig/fixtures/pack-reference.json` holds counts only.

## Loop and fill practice (M9)

- A pack chart opens on Ready in Practice with Loop "4 times", until the player picks another loop count for that
  chart (`prefs.loopBy[id]`). Built-in charts and own songs keep the one remembered loop setting.
- In a loop the pass readout is as before (`#passTag`: "2/4 94%"), and under it `#passStars` holds one small row
  of five drawn stars for each finished pass (`.ps`, `data-stars`, with an aria-label). Results shows the same rows
  (`#resPasses`); `lastResult.passes` is the list. A pass's stars come from that pass's notes the way a run's stars
  come from all its notes.
- A fill (a pack chart in a folder with "fill" in its name; `isFill(c)`) is played in a setting, `fillChart(c)`:
  three bars of the groove, the fill, then one Crash 1 on beat one of the next bar (that bar is otherwise empty).
  So a one-bar fill is a five-bar run, and in a loop every pass is those five bars. Ready shows "Over <groove>".
- The groove under fills is one setting: Settings, Play, "Fill groove" (shown when the pack has fills;
  `prefs.fillGroove`, `grooveList()`, `fillGroove()`). The choices are every 4/4 pack chart that is not a fill and
  every built-in 4/4 lesson. Until one is chosen it is "Chorus groove, straight 8ths". Notes are placed by their
  beat, so groove and fill play at the fill's tempo (the tempo chosen on Ready).
- Listen first: on Ready the Info pad (Crash 1 by default, or the ? key) is "Listen". The game plays the chosen
  section once itself, with the drum sounds (also when Backing drums is Off), taking no score: `game.listen` is
  true, the star meter is hidden, `#passTag` reads "Listen", pad hits only light their target, nothing is logged.
  A Listen pass is never quieter than Backing volume at 60%
  (gain 0.36), so it is heard with the volume turned to 0. When it ends the normal run starts with its count-in. Restart in the pause menu while listening listens again.
- Difficulty, 1 to 5 (`difficultyPoints(c)`, `difficulty(c)` in `src/2-charts.js`), the same formula for every chart:

      points = the busiest bar's hand notes per second
               (hand notes: every note except kick, hi-hat pedal and grace notes; seconds: that bar at the chart's own tempo)
             + 0.4 for every pad used beyond the first (kick and hi-hat pedal count as pads; grace notes are not counted;
               open and closed hi-hat are one pad, snare and cross-stick are one pad, ride and bell are one pad)
             + 1.5 if the chart has grace notes
             + 0.5 if it has both a note under 55 and a note over 108 in volume (grace notes not counted)
      level  = 1 under 3.2, 2 under 4.2, 3 under 5.4, 4 under 6.8, otherwise 5

  A fill's difficulty is that of the fill itself, not of the fill in its setting.

## Song builder (M10)

- Settings, My songs, "Build a song". The form: Song name, Tempo, "Start from" (Your own form, or one of three
  starter forms: choosing a starter replaces the sections, the tempo and the time), Time, one row per section, then
  Add section (gone at 12 sections), Save song, Cancel. Selecting a section row opens it: Section name (a list of
  usual names; Rename takes any text, mouse or keyboard), Kind and Block (the block the bars come from), Bars (1 to
  32), End with fill (No, or a fill), and Done, Rename, Move up, Move down, Remove. Back closes the section.
- Time: a song has one time signature, 4/4, 6/8, 3/4 or 12/8 (`songMeters()`), and is built from the blocks written
  in it, so every groove, build and fill in the app can go into a song. Changing Time keeps the sections' names and
  bar counts, gives each section the first block of the new time, clears its fill and sets the tempo to that block's.
- Blocks (`blockKinds(ts)`): the built-in lessons by category (all but the rudiments), six built-in one-bar fills
  (`FILLS`: three in 4/4, one each in 6/8, 3/4 and 12/8), and every chart of the pack by folder, each under the time
  it is written in. Fills for "End with fill" (`fillBlocks(ts)`): the built-in fills and the pack's, in the song's time.
- `buildSong(form, id)`: a section takes the block's bars from its first bar on, going round again when the section
  is longer than the block. End with fill puts the fill's first bar in the place of the section's last bar. Notes
  keep their beat and their volume; the song has one tempo and no tempo map.
- Saving a form whose tempo or time changed forgets the tempo Ready remembered for that song, so it opens at the new
  tempo. Opening "Edit form" on a song whose pack blocks are gone (pack removed) says how many sections are left out.
- The saved song is a normal own chart (`userCharts`, `pack: 'My songs'`, `user: true`) that also keeps its form
  (`c.form`), so "Edit form" opens it again in the builder. Saving an edited form keeps the song's id.
- MIDI export (`chartToMidi`) now also writes section names as markers, the song's length as a last marker
  ("dh:end"; text is UTF-8), and a cue beside each note that has sticking, a grace note's lead or a buzz; `midiToChart` reads them
  back. Other programs ignore them.

## Commands

    PACK_DIR="..." node rig/check-stage3.js dist/index.html 1280 720      # add m8,m9,m10 to run some

## Content cleanup (M11)

- Every built-in chart has one tip (`chart.tip`, a string of 12 words or fewer), shown in the Library's Info panel.
- Every built-in title is 28 characters or fewer; the Library's song column is wide enough for 28 characters on one
  line at the focused size (1.8 rem) at all three window sizes.
- Rudiments (`rudiment()` in `src/2-charts.js`): each is a pattern of steps on a grid of `grid` steps per 4/4 bar,
  repeated for `bars` bars. A token is a stroke (`R`/`L`), `-` a rest, `>` an accent, `f` a flam (one grace note by
  the other hand 30 ms before), `d` a drag (two grace notes by the other hand, 64 and 32 ms before), `2` a double
  (the same hand again half a step later), `z` a buzz. Rolls are written out stroke by stroke as double strokes on
  the grid of the sheet's roll slashes (32nd notes), so a "nine stroke roll" is eight roll strokes and a ninth note.
  Where the sheet shows two sticking rows, the chart plays the upper row, or both in turn where each group of the
  sheet ends on the other hand. The patterns were checked against the PAS sheet on 22 November 2026 and nine
  were corrected (2, 3, 9, 12, 14, 15, 20, 39, 40).
- Tutorial links: each is `[title, channel, url]` in `V` in `src/2-charts.js`. The titles and channels are the ones
  YouTube's oEmbed service gave on 17 November 2026, kept in `rig/fixtures/video-titles.json` (this machine cannot
  reach YouTube, so the check script compares with that file). One link is not a video: the Percussive Arts Society's
  rudiment page, kept because test 2.7 keeps every link version 2 had. The Info panel shows up to 12 words of a title.
- MIDI export and import: see the song builder section. A built-in chart exported and imported again has the same
  notes (place, drum, sound, volume, sticking, grace notes with their lead), sections, length, time signature and tempo.

# Stage 4: career path, warm-up, setlist, progress

    PACK_DIR="..." node rig/check-stage4.js dist/index.html 1280 720            # m12 and m13
    node rig/check-stage4.js dist/index.html 1280 720 warm                      # plays one whole warm-up, about 6 minutes

The app still has exactly six screens (test 1.1), so the path, the progress page and the setlist editor live in
Settings; Home shows the summary.

## Career path (M12)

- The path (`pathOrder()`): every built-in chart (43 lessons and 40 rudiments) and every worship pack chart once it
  is loaded, in one order. First by difficulty, the 1 to 5 dots of test 9.5, so the dots never go down along the
  path. Inside one difficulty the three kinds take turns, groove, rudiment, pack loop ("groove" is a built-in lesson
  that is not a rudiment; a "pack loop" is any pack chart), each kind in order of its difficulty points.
- Tiers (`pathTiers()`): the built-in charts are cut into 8 parts of equal size (10 or 11 charts each), and a pack
  chart joins the tier of the built-in chart before it in the order (12 to 22 charts a tier with the pack). So
  loading or removing the pack never moves a built-in chart to another tier, and cannot lock a tier that was opened
  with built-in charts. Own songs are not in the path.
- The practice log keeps the last 3000 runs, and of the older ones the best whole run of each chart when no kept
  run has as many stars (`trimLog()`), so stars and opened tiers are not lost as the log fills.
- Opening (`pathState()`): tier 1 is open. Any other tier is open when 4 charts of the tier before it have 3
  stars or more, whether or not that tier before is open itself (stars can be earned on any chart from the Library).
  Stars are the best of the chart's whole runs (a run of one section does not count), the same figure the Library
  shows. Settings, Path, "Open all tiers" opens every tier and is remembered.
- Where it shows: Settings, Path lists the eight tiers ("Open" or "Locked", and how many of its charts have 3 stars).
  Selecting a tier lists its charts with their kind and stars; selecting a chart opens Ready on it; in a locked tier
  it says the tier is locked instead. Locking only applies to the path: every chart can always be played from the
  Library (tests 1.4 and 2.6 need that).
- Continue on Home (`pathNext()`): the next unfinished chart, that is the first chart in path order, among the open
  tiers, with fewer than 3 stars. With all of them at 3 stars it is the first with fewer than 5, then the first chart.
- Home shows, on the Continue tile: the chart's title, "Tier N/8" (N is the furthest tier opened by stars, whatever
  "Open all tiers" says), four dots for the 4 charts needed to open the next tier (lit for each one done in tier N),
  and "★" with the total stars (`totalStars()`: the best stars of every chart, own songs included, added up). All
  of it is worked out from the practice log, so it is the same after a reload.

## Warm-up (M12)

- Home, Warm-up builds a set of three items (`warmupSet()`) and opens Ready on the first, with its section, tempo
  and number of passes already set and "Warm-up 1 of 3" among the facts. After each item, Next (the first, focused
  action on Results) opens the next item; after the third it reads Finish and goes Home. Ready is unchanged (Play and four choices); a warm-up item does not
  change the tempo, section or loop remembered for that song.
- The three items:
  1. One rudiment: the rudiment played longest ago (one never played comes first, in their number order).
  2. One groove: the next unfinished groove of the path, that is the first chart in path order, among the open
     tiers, that is not a rudiment and not a pack fill and has fewer than 3 stars. With all at 3 stars, the groove
     played longest ago.
  3. The weakest recent section: over the last 20 logged runs, take the latest score of each section; the section
     with the lowest score is the one (the later run wins a tie). Sections are told apart by their place in the
     song, so two sections with one name are two sections (each logged section score carries its place, `i`; a run
     logged before that is matched in order when it is a whole run, by name otherwise). A chart with one section
     counts as that section. With an empty log it is the last section of the groove.
- Five minutes: the rudiment and the groove play at their own tempo, the section at 85% of its song's tempo. Each
  loops, 1 to 32 passes, for about 100 seconds each, and the three pass counts are chosen together so that the
  whole set, count-in bars included, comes nearest to 300 seconds. Lengths are taken from what a run really plays:
  the song's tempo map if it has one, and for a pack fill its five-bar setting (three bars of groove, the fill, the
  crash bar). So that this works for any song, a groove whose one pass is over 60 seconds, or a section whose one
  pass is over 45 seconds, plays only its first bars (as many whole bars as fit that limit, at least one); Ready
  then also says "First N bars", and that run is logged under the range "Warm-up". The tempo ladder does not act in
  a warm-up, since it would shorten the set. With every section of every built-in and pack chart taken as the weak
  one, the set is within 3 seconds of 300; the only songs that can be further off are ones where a single bar lasts
  longer than those limits, since a bar is not cut.
- A loop of more than 8 passes shows the pass number and the last eight passes' results while playing (test 4.6's
  word limit); Results shows a row of stars for every pass, smaller when there are more than eight.
- The set is a pure function of the practice log (and of which charts exist and whether all tiers are open): no
  clock and no chance in it, so the same log always gives the same set.

## Setlist, progress and My songs (M13)

- Setlist play: Home, Setlist (or Play on a song in Settings, Setlist) opens Ready on a song. From then on Results
  puts "Next" first, already focused: one input starts the next song at once, with the tempo, section, loop and mode
  remembered for it, without stopping at Ready. After the last song the first action reads "Finish" and goes Home.
  Retry, Library (and Practice for a weak section) are still there. Outside a setlist Results is as before.
- Settings, Setlist: each song has a readiness meter, a bar filled to its readiness (`readiness()`: over the whole
  runs of the last 30 days, the best of accuracy times the share of full tempo; empty when not played), with the
  figure beside it; the same bar is on Ready while a setlist is being played. Play, Move up, Move down and Remove
  are pad buttons; songs are added with "Add to setlist" in a
  song's Info panel in the Library, or in Settings, My songs.
- Settings, Progress shows four things (`progressStats()`): the day streak (days in a row with at least one run,
  ending today, or yesterday if nothing was played yet today), minutes this week (run time since Monday 00:00,
  local time), total stars (as on Home) and a chart of the last 14 days, one bar a day for the minutes played,
  today last and in another colour. The figures and tables version 2 had on its progress page (runs, minutes played,
  days practised, lessons at 4 stars, the charts table and the last 20 runs) are under Settings, History.
- My songs is one of the four Library headings and its one category. With no songs yet, opening it goes to
  Settings, My songs, where Import MIDI, New chart and the builder are. With songs, the Info panel of a song offers
  Edit (opens the chart editor on it), Attach audio or Change audio, Import MIDI, and Add to setlist (and shows at
  most four tutorial links, one fewer than elsewhere, to stay inside the Library's 150 words; its actions share one
  line so the panel stays inside the window). Choosing a file
  needs the mouse or the keyboard (a browser will not open a file chooser for a pad hit), and the app says so.
- The chart editor is the mouse editor of version 2, in Settings, My songs.

- After the M13 review: importing a MIDI file or attaching a recording from a song's Info panel in the Library
  stays in the Library and says what happened in the message strip ('Imported "…".', 'Recording attached to "…".');
  a failed import says so there too. In Settings, Setlist the focus follows a song that is moved up or down.
  Today's bar in the 14-day chart has its own colour.

# Stage 5: nothing lost, robustness

My check: `PACK_DIR=... node rig/check-stage5.js dist/index.html 1280 720 [m14a,perf,m15,loop30]` (default m14a,
perf, m15; `loop30` is the 30 minute run of 15.2 and is run alone).

## Nothing lost (M14)

- **Saved data (14.1).** The arcade app reads the same storage version 2 wrote: the `drumhero.*` localStorage keys
  (pad mapping, practice log, own songs, setlist, settings) and the `drumhero` IndexedDB (attached recordings, key
  `audio:<song id>`). The data keys are not converted or rewritten on load; the settings key (`drumhero.play.v2`) is written back with the arcade app's extra settings added and every version 2 value kept. The snapshot is `rig/fixtures/v2-snapshot.json`
  (section 0.4). Where it shows: the songs under Library, My songs; the setlist on Home ("Setlist, 3 songs") and in
  Settings, Setlist; the runs in Settings, History; the mapping in Settings, Kit; the recording plays with its song.
  The log keeps the last 3,000 runs plus each chart's best whole run from before that.
- **Scoring (14.2, 14.4).** Judging windows, points, accuracy, stars and the handling of cross-stick, open hi-hat,
  ride bell and grace notes are version 2's (`2-charts.js` and the judge in `3-game.js`). A note written as
  cross-stick, open hi-hat or bell is hit by its own pad note or by the plain drum (snare, hi-hat, ride): both count,
  as in version 2. Grace notes are not judged on their own. Volume judging (against the player's own level, see
  "Volume is judged against the player's own level") is a later, approved change: to compare with version 2 give
  both apps hits at the written velocity from an empty level (`prefs.lvl = {}`), or turn Dynamics off in both
  (test 14.2 as amended on 18 November 2026). `rig/robot.js` (version 2) and
  `rig/robot-arcade.js` take the same performance description.
- **Meters (14.3).** Built-in charts in 4/4 (most), 3/4 (`s-34`), 6/8 (`s-68`) and 12/8 (`s-128`); imported MIDI
  keeps its time signature.
- **Recording (14.5).** See "Attached recording" under M6. Away from the start, a loop repeat or a resume it is one
  player following the clock; at 75% the browser's speed changer is on and small corrections carry on.
- **The tools (14.6).** Settings, Timing: latency calibration (16 clicks, hit the snare on each; the result is the
  median offset, stored as `prefs.latency`; with fewer than 8 hits near a click nothing is changed). Settings, Sound: Backing drums Off, Built-in sounds or EZdrummer
  (`prefs.backing` 'midi': every chart note is sent as a note-on on channel 10 to the chosen MIDI output, with the
  General MIDI note numbers), "EZdrummer output" (which MIDI output), Pad sounds (a hit on the kit plays the built-in drum), "Pad forwarding to
  EZdrummer" (a hit on the kit is sent on to the MIDI output). Settings, Kit: Learn all pads or one pad (hit the pad; its note is stored), Reset
  to Roland defaults, and the MIDI monitor (`#log`, the lines under the mapping, which name each note received). Settings, Backup: Save
  file downloads one JSON file with the five localStorage keys; Restore reads it back. Attached recordings are not
  in the backup file (as in version 2).
- **One file (14.7).** `dist/index.html` holds all script and style; there is no image, font or script from
  outside, and the only links are the tutorial links, opened only when chosen.

## Robustness (M15)

- **Storage blocked (15.4).** Every read and write of localStorage and IndexedDB is inside try/catch (`store` in
  `1-core.js`); `store.ok` is found by a probe at start. When it is false the app keeps everything in memory for as
  long as the page is open (stars, the log, settings all work) and shows one line once, at the start: "Storage is
  blocked in this browser: nothing will be saved." Backup then says there is nothing to back up.
- **No Web MIDI (15.5).** With no `navigator.requestMIDIAccess` the app shows one line at the start: "This browser
  has no MIDI. The keyboard still plays." (If storage is blocked too, the two lines are shown one after the other.)
  Connect kit then answers "MIDI needs Chrome or Edge." Keyboard: arrows, Enter, Escape, Backspace for the menus;
  pads on f snare, b kick, j hi-hat, h hi-hat pedal, g tom 1, k tom 2, l tom 3, r crash 1, u crash 2, o ride,
  d cross-stick, i open hi-hat, p bell; z held makes a ghost note; Space pauses.
- **Resize and full screen (15.3).** The board is redrawn to the window on every resize (`relayout`), at the
  screen's pixel density; a song carries on through it.
- **Long runs (15.2).** Per-frame work allocates nothing that grows: finished notes and effects are dropped, the
  frame-time list is capped, sounds are one-shot nodes that the browser frees.
- A message strip stays for 9 seconds. Connecting the kit clears only a message about MIDI.

## Recording sync on fast machines (added 20 November 2026)

On a MacBook Pro (headless Chromium at about 120 frames a second) the audio player's clock stands still for 2 to 5 frames about 50 to 140 ms after a start or jump, then runs 30 to 45 ms behind. The app now:
- treats the player as frozen when, while heard, its error grows by more than 6 ms in one frame at frame times under 12 ms, or it stands exactly still two frames running at slower frame rates; it then hushes the player and settles it again (state 3) without learning a new jump lead from that event;
- never lets a player be heard for the first time while more than 28.5 ms out of step (same player, not during a hand-over, error under 0.3 s): it jumps it first;
- judges "moving" by frame time and rate instead of a fixed 8 ms a frame, kicks a quiet player that has stood still 150 ms, lets the learnt jump lead fall to 0 ms, and learns how far a speed push really moves the player (`pulseK`).
Mac results (3 runs): heard offsets never past 31 ms; one run had quiet stretches of 2.4 s and 1.4 s. `rig-ms/check-m6-extra.js` (quiet measured in ms, not frames) is the version run on the Mac.

# Voxel barn skin (M16, added 24 November 2026)

Michael asked for a full look change to match his three mockups: a blocky barn stage, a crowd that cheers and boos,
a 3D-looking highway that keeps the kick as one bar across all lanes, notes that glow when hit on time, turn orange
when early or late and red when missed, and a song select of wooden signs with album art. The look is this game's
own blocky style (own characters, banners, drum emblem and font); nothing is copied from any other game.
Timing, scoring, audio sync and navigation are unchanged.

- **Files.** `src/8-skin.js` (new, last in build.py): the barn painter, the crowd, tomatoes, splats and confetti,
  song art, the judgement word, and hooks that draw art when Home, Library and Ready redraw. The highway drawing
  (`geom`, `gem`, `drawFx`, `drawBoard`) in `src/3-game.js` was redrawn. `src/shell.html` is made by
  `tools/patch_shell.py` from `tools/shell.orig.html` and `tools/skin.css` (run it after changing either), with the
  font from `tools/glyphs.py` and `tools/mkfont.py` (needs fonttools and brotli; output `tools/blockhead.woff2`).
- **Layers.** `#barn` (painted once per window size at about 200 pixel rows, scaled up with hard edges, lantern glow
  added), `#crowd` (redrawn about 30 times a second, never in step with the game clock: it reads it only to bob on
  the beat), `#moodTint`, `#dim` (darkens the barn behind the menus), then the screens. The highway canvas is
  cleared to transparent each frame and draws the highway, notes, effects, then tomatoes and confetti on top.
- **Highway.** Starts at 24% of the window height, hit line at 86%, near width min(74% of the width, 145% of the
  height), far end 46% of the near width, note unit 1.5% of the height (chosen so 4.5 still holds in both views).
  Drums are blocks with a lit top edge and a dark front face; cymbals are discs of five stacked slices with a bell;
  the kick is one block across all eight lanes. The floor is shaded a block darker every other beat, moving with the
  music. Lane names are coloured plaques under the hit line, always shown; the kick has a small plaque on its bar.
- **Hits.** Perfect and Good: the note lights up in its own colour where it was struck, with a halo, lifting a
  little (Perfect also gold rays, Good a mint ring). OK (76 to 120 ms off): the note turns orange (#ffa53a) in an
  orange frame. Miss: the note turns red (#ff3b3b) under a red cross, and the missed note slides on red past the hit
  line, fading. One word under the streak banner says Perfect!, Good, Early, Late or Miss (Early/Late from the sign
  of the offset), cleared after 0.9 s without a hit.
- **Crowd mood.** 0.5 at the start of each run; +0.045 Perfect, +0.03 Good, -0.012 OK, -0.085 Miss (a miss first drops a mood above 0.6 to 0.6, so a cheering crowd boos after about four misses in a row). Cheers when the
  streak is 16 or more or the mood is over 0.68 (stays until 0.6); boos under 0.32 (stays until 0.4). Cheering:
  arms up, jumping, gold rails and warm light, confetti every 25 in a row. Booing: everyone holds both arms out to the sides with a dark-outlined fist and a long thumb pointing down, frowning, angry faces, red rails,
  cool light, and every 1.3 to 3.1 s someone throws a tomato that lands beside the highway (never on the lanes) and
  splats for 2.6 s. Effects Reduced: no jumping, tomatoes or confetti; poses and colours still change. On Results the
  corner crowd cheers at 4 or 5 stars and boos at 0 or 1.
- **Song art.** 48 by 48 pixels made from the chart's id and title (sky, sun or moon, hills, trees, one landmark:
  church, radio tower, lighthouse, windmill, cabin or peak): the same song always gets the same picture. Shown on the
  Library's right (with BPM), on Ready and in the Continue tile.

Tests amended for this (logged in the plan): 4.1 (the highway is centred with its near end 70% or more of the window
width, as the crowd stands either side), 4.6 (lane plaques and the one judgement word are not counted, and the
plaques stay), 4.8a (the inline Blockhead font is allowed). New milestone tests 16.1 to 16.10 are in
`plan/tests-M16.md`.

## The 3D highway (src/9-hw3d.js, added 24 November 2026 after Michael's feedback)

- The perspective view is a WebGL 2 scene drawn with the camera geom() already describes (a pinhole camera whose
  horizon is vY; the hit line is HW3_Z0 = 14 lane widths away). Drawing it live costs about 300 ms a frame without a
  graphics card, so nothing is drawn live: the floor (with rails), the home plates, and each kind of note at each of
  18 distances are rendered once, read back asynchronously (pixel-pack buffer and fence, collected by hw3Poll a frame
  or two later, so the browser never stalls or warns) and kept as canvases. Every frame composes those pictures in 2D,
  scaled to each note's exact distance. Until a picture is ready the old flat drawing stands in for that frame or note.
- Order each frame: floor, beat panels and lines, neon rails and hit line, kick bars (and a struck kick), the home
  plates picture, plate flashes, every other note far to near, struck notes, then drawFx (halo, grade marks).
  The kick bar crosses at the hit line beneath the plates (HW3_KICK = 0).
- Notes: drum = coloured shell, lighter head, chrome hoop and lugs; cymbal = turned plate, bell, felt and wing nut;
  kick = beam with a light stripe and chrome caps. Shadows are soft quads cast toward the player.
- startGame calls hw3Prepare (floor, plates, the chart's notes at the hit line) before the clock runs and moves the
  start on by however long that took; a count-in click came 139 ms late before this (6.1).
- The flat view and a browser without WebGL 2 keep the 2D drawing (drawBoard2d).
- Further amendments: 4.4 searches the whole home plate (a lane wide, 2 units above the hit line to 1 below) for the
  pad colour and allows the name plates down to 17% of the window under the hit line; 4.6 allows 17 words (the Score
  and Streak labels); 5.2 and 5.3 draw the struck note through hw3FxNotes when the 3D view is on, and 5.3 measures the
  arrows against an un-lifted note (grade ok) drawn flat.
- Missed notes in 3D: the note itself turns red and slides on past the hit line, fading over the 0.3 s after it is
  judged (judged 120 ms after its time); no second red copy is drawn at the line. The kick lies under the plates, so
  its judgement is also drawn over them along the hit line: a white-hot line in a glow of the kick's colour (on time),
  a flat orange bar (early or late) or a flat red bar (missed), each fading over 0.38 s.
- hw3Warm queues each note's plain look first, then its red, orange and lit looks, so a first miss is already drawn
  as a red 3D note rather than the flat stand-in.
- Known in the cloud container: stage 5 phase m14a crashes the browser ("Target crashed") on the old app too.

## Xbox 360 era look (M17, added 24 November 2026)

Michael judged the M16 menus "16-bit" and asked for an Xbox 360 era look, menus and crowd. Tests: plan/tests-M17.md.
- Type: Exo 2 (SIL OFL, tools/exo2-*.woff2, licence tools/exo2-OFL.txt), embedded by tools/patch_shell.py; the Blockhead pixel font is no longer used. Panels are lit rounded wood boards with soft shadows (tools/skin.css); the barn behind menus is blurred (#dim backdrop-filter).
- Barn: src/11-barnhd.js paints it smooth at the window's resolution (same layout as the pixel painter). It also replaces skLogo, skEmblemCanvas and skinTop (tomatoes, splats, confetti), adds hdStarsFrame (3D gold stars drawn on a canvas over #resStars; the star text stays, transparent) and hdBackCrowd (hazy blocky silhouettes behind the Play crowd).
- Crowd: src/10-crowd3d.js. Each person is built from softened blocks (sculpted clay; Michael rejected round plastic people and a visible voxel grid, and approved this). Six moods (excited, happy, neutral, hesitant, angry, mocking), four frames each, rendered by WebGL2 into one picture sheet per mood and frame, only while not on the Play screen (async read-back, no stall). Each person switches mood after their own delay (up to 0.9 s), so a change ripples. Until the sheets exist no crowd is drawn (the old pixel crowd is used only without WebGL2).
- Drums: snare and tom notes are lathed round drums (shell, white head, chrome hoops, eight lugs) and their home plates are round with a glowing ring (src/9-hw3d.js hw3Drum, hw3PlateDrum). The kick is unchanged.
- Rig amendment (M17): stage 2 test 4.8a allows more than one font, as long as every font is inline (data: woff2); the type is now Exo 2 in three weights instead of the one Blockhead font. The logo words are drawn as outline shapes taken from the font by tools/logo_paths.py, so nothing is written on a canvas (4.6).
- Found by stage 2 phase m7 (six game windows at once): a live CSS blur behind the menus was redone each time the crowd moved and took enough processor from another window's song for the robot to miss notes. The menus now show a blurred copy of the barn made once (#barnBlur); the Results stars stop redrawing once they land.

## Players and Drum school (2026-11-29)

`src/12-kids.js` adds two screens: **Who's playing?** (`who`) and **Drum school** (`kids`). Each player keeps their own
My songs, run log, prefs (levels, high scores, settings) and setlist; the first player (`main`) keeps the original
storage keys, so progress from before players existed stays where it was. Kit mapping, worship pack and song audio are
shared. A normal start with two or more players opens Who's playing?; a test browser (`navigator.webdriver`) starts on
Home as before, so the older checks are unchanged. Stage 1 check 1.1 counts the six arcade screens without these two.

`node rig/check-kids.js` (about 2 minutes): old progress becomes the first player's untouched, kit settings carried to
new players, switching players, Drum school locking, forgiving timing (150 ms late still 3 stars), counting shown,
crowd never boos, the short pause menu, adding/removing a player, and the lesson row fitting at 1024x640 and 1920x1080.
