VERDICT: FAIL

M4 (Full-screen stage) fails on one test, 4.2, on a narrow point: after a reload with "Full screen On" kept, the first press of W does nothing visible. The other seven tests pass. Details below so the owner can weigh it.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `0f3e6ad0ba9a5a92272f8737a6d82544f3a22262e209e89a5d72066be8a8aa2b` (204,654 bytes). Not rebuilt, not changed.
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Full screen was also checked at 1920 by 1080 and 2560 by 1440.
- Browser: Playwright Chromium, headless, launched with no options, one at a time. Every request that was not a local file was refused; none was attempted.
- Inputs: my own stand-in for `navigator.requestMIDIAccess` (input "Reviewer TD-17"), then the app's own Connect kit button. The stand-in logs each message and whether the app's handler took it: hits arrive as note-on messages (status 0x99, note, velocity) on `input.onmidimessage`, and a snare hit moved Home to Ready to Play.

## Tests

### 4.1 No sidebar, highway covers 75% or more of the window: PASS

Reading: the highway is the area drawn as lanes, measured from the canvas pixels (every pixel that is not the surround colour), as a share of the window. Checked while a song runs.

- No sidebar. The Play screen holds one canvas the size of the window (0,0 to 1280 by 720 and likewise at the other sizes) and only small overlays: score, streak and stars top left, multiplier and its meter top right, the section name top centre, a pause icon bottom right. The old version had a 320 px settings column and a canvas of 54.7% of the window.
- Highway area in Perspective: 77.04% at 1280 by 720, 77.04% at 1440 by 800, 77.03% at 1920 by 1080, 77.02% at 2560 by 1440. In Flat: 100%.
- Stricter variant, for information: subtracting the boxes of the overlays that lie on the highway (section name and pause icon) removes 0.8 to 1.05 points with pack and lesson section names, leaving about 76%. A hand-made section name of three very long words would wrap and could take this variant under 75%; I did not use this variant for the verdict because the text is transparent and the lanes show through.

### 4.2 Full-screen toggle from keyboard and Settings, layout correct in and out: FAIL

Reading: each press of the key, and each use of the Settings row, switches full screen on or off in every state a player can reach, including after a reload (the brief names a reload as a state to probe). A looser reading (the toggle works within a session) would pass.

What passed:
- W (and Shift+W) switches full screen on and off on Home, Library, Ready, Play (song running), the pause menu, Results and Settings. `document.fullscreenElement` and the Settings row ("Full screen On/Off") agree each time. W during a song does not pause it and raises no message.
- Settings, Play, "Full screen": Enter on the row switches it on, Enter again off, a mouse click switches it too. A pad hit on the row does not switch it and shows "That one needs the mouse or the keyboard: click it, or press Enter on it." (browsers refuse full screen for a pad hit).
- Layout with a real change of size (1280 by 720 to 1920 by 1080, 1440 by 800 to 1920 by 1080, 1920 by 1080 to 2560 by 1440, and back): on every screen tried, no page scroll, nothing outside the window, exactly one focused item and it is in view, root font follows the window (16, 18, 24, 26 px). On Play the canvas and its backing store take the new size at once (running and paused), the highway is 77.0%, far/near 0.541, and the eight lane names sit within 1 px of the lane centres.
- After a reload with the setting On, the first other key (Arrow down) or a click puts full screen back.

What failed:
- With "Full screen On" kept and the page reloaded (full screen is dropped by the browser, `prefs.full` stays true), the first press of W changes nothing on screen: it only sets the setting to Off. The second press enters full screen. Seen three ways: W straight after the reload; pads first, then W; and W during a song started by pads. Sequence observed: after reload `fs false, pref true`; W gives `fs false, pref false`; W gives `fs true, pref true`.
- This is the usual start of a session if the tab was closed while in full screen: the window is not full, the player presses W, nothing happens.
- Cause, from the source: `toggleFull` works from `isFull() || prefs.full` instead of from what the window is actually doing.

Limits of my check: headless Chromium enters full screen without changing its window size, so I gave the size change through device metrics right after each toggle. That worked once per fresh browser, so each screen was checked in a fresh browser.

### 4.3 Perspective, far end 60% or less of near width, notes grow, Flat option in Settings: PASS

Reading: far width against near width measured two ways from canvas pixels: near as the bottom edge of the window, and near as the hit line (the stricter one).

- Far/near (bottom edge): 0.543, 0.542, 0.542 at the three sizes. Far/near (hit line): 0.579, 0.579, 0.578. Both are under 0.60.
- Notes grow: a Tom 2 note in a 16th-note stream measured 19 by 65 px near the top and 30 by 102 px just above the hit line at 1280 by 720 (22 by 72 to 32 by 113 at 1440 by 800, 28 by 97 to 43 by 152 at 1920 by 1080), growing at every step.
- Flat option: Settings, Play, "Highway", reached and changed by pad hits alone (Perspective to Flat). In Flat the far/near ratio is 1.000 and lane edges are vertical.

### 4.4 Lane order and colours match the kit screen, lane names only at the hit line: PASS

Reading: order is left to right by pad position in the kit picture (Settings, Kit); colours are compared as RGB values; "only at the hit line" means the names are placed at the hit-line targets and nowhere else on the highway.

- Kit picture, left to right (kick left out, it has no lane): Hi-hat, Crash 1, Snare, Tom 1, Tom 2, Tom 3, Crash 2, Ride. Lanes, left to right: the same eight in the same order, at all three sizes, in Perspective and Flat.
- Colours: note pixels are exactly the kit picture's stroke colours: Hi-hat 245,208,32; Crash 1 34,197,94; Snare 232,51,59; Tom 1 245,208,32; Tom 2 47,123,255; Tom 3 34,197,94; Crash 2 168,85,247; Ride 47,123,255. Kick is the kit's orange 255,138,31.
- Lane names: eight labels directly under the hit-line targets (top of text 24 px below the line at 720), centred on their lanes, shown during the count-in (at the start and after a resume). Hidden once notes run and in the pause menu. No lane name is drawn anywhere else on the highway.
- Note: the pause menu's legend at the bottom names pads ("Tom 1 Left", "Snare Select"). I read those as the menu legend, not lane names.

### 4.5 At 120 BPM with 16th notes, neighbouring notes in one lane never overlap at default speed: PASS

Reading: consecutive 16th notes on the same lane's pad, every kind of note, at note speed 1.0. A grace note and the note it belongs to are not "16th notes" and are reported under concerns; so is the kick bar, which has no lane.

- Hand-made charts imported through the app's Import chart input, 120 BPM, 16ths in all eight lanes: all normal; all accents (including accented open hi-hat, accented cross-stick, bell, buzz, sticking wedges); mixed accents, ghosts and flams; hi-hat pedal 16ths; kick 16ths with hi-hat and ride. Ready showed "120 BPM · 100%", the run reported 120 BPM and speed 1.
- Method: 14 canvas grabs per chart per size; for each lane, runs of note pixels down the lane centre, and runs of "any note pixel in the lane".
- Smallest clear gap between neighbouring notes on the lane centre:
  - Normal notes: 7 px (1280 by 720), 8 px (1440 by 800), 11 px (1920 by 1080).
  - Accents, solid notes: 4 px or more.
  - Mixed accents and ghosts: 3 to 6 px.
  - Pedal: 21 px or more.
  - Accented hollow notes (accented open hi-hat, accented cross-stick): 1 px at the far end at all three sizes. By geometry the gap there is 0.3 to 0.9 px, so the white edges touch but do not overlap.
- Every lane showed 14 or 15 separate notes above the hit line in every grab; no two merged.

### 4.6 Only score, streak, multiplier, section name and star progress, plus pass number and pass accuracy in a loop, 15 words or fewer: PASS

Reading: "during play" is from the end of the count-in to the end of the song, pause menu excluded. The count-in shows the count number and the lane names; test 4.4 requires lane names on this screen, so the count-in cannot count as play without the two tests contradicting each other. Words are the visible text nodes split on white space (the same count as `document.body.innerText`).

- Sampled every third frame for whole runs, 180 to 635 samples each.
- Loop 8, long section name, every note hit: at most 15 words, "199,100 Streak 512 x4 8/8 100% 100% 100% 100% 100% 100% 100% 100% Pre Chorus…". That is exactly the limit, reached in the last second after the eighth pass is settled; before that 14.
- Loop 4 with the tempo ladder on: at most 12.
- Perform, nothing hit: 7. Lesson g-form whole song at 130%: 5. Worship pack songs (longest title, fastest, slowest): 6 to 7.
- Text seen came only from the score, "Streak" and its number, the multiplier, the pass readout and the section name. Stars and meters are shapes. No text is drawn on the canvas. No message strip appeared during play in any run, including a run started by pads with no click or key at all.
- Count-in, for information: 18 to 19 words at the start (lane names, count number), 16 after a resume in mid-song, when notes are already scrolling.

### 4.7 Accents, ghost notes, cross-stick, open hi-hat, ride bell and grace notes each visually distinct without text: PASS

Reading: each kind must differ in shape, size or fill from a plain note in the same lane and from the other kinds, with no letters. Judged from screenshots and from pixel measurements of each note at the same height on the highway.

- Plain: solid rounded bar (drums) or solid diamond (cymbals), height 0.257 of the lane width.
- Accent: larger with a white edge (white share of the note's pixels 12 to 22%, none on a plain note's body edge at distance).
- Ghost: about half the height and width (0.13 by 0.51 of the lane against 0.26 by 0.74) and dimmed to 60%.
- Cross-stick: hollow bar with a white cross. Accented: the same with a white outer edge. Ghost: small hollow bar with a cross.
- Open hi-hat: hollow diamond. Accented: hollow with a white edge.
- Ride bell: round disc with a white core, 0.24 of the lane wide against 0.63 for a ride diamond.
- Grace note: a small block low on the left of the lane, joined to its main note (one step for a flam, two for a drag).
- Also distinct: buzz (zigzag), hi-hat pedal (thin short bar), sticking (white wedge on that side). The same shapes hold in Flat and at 1920 by 1080.
- Weak point: an accented kick differs from a plain kick only by thickness, with no white edge: 10 px against 7 px mid-highway at 720 (ghost 4 px), about 6.5 against 4.4 px at the far end.

### 4.8 Nothing copied from an existing game: PASS for the Play screen, with two close matches to report

Reading: as the brief sets it, screenshots of the Play screen compared from my own knowledge (no network) with Guitar Hero, Rock Band (including Pro Drums), Clone Hero, Fortnite Festival, Beat Saber, Dance Dance Revolution, Beatmania IIDX, osu!mania, Taiko no Tatsujin, Synthesia and Melodics.

- Logo and name: none on the Play screen.
- Font: the system UI font in white and yellow. None of those games' lettering.
- Artwork: none. Flat dark lanes, plain gems, no fretboard texture, no ring targets, no characters or venue.
- Layout: eight lanes, score and stars top left, multiplier top right, section name top centre. A highway to a hit line with score and streak is the genre's convention; no screen of those games would be mistaken for this one. Flat mode is the generic falling-note layout of osu!mania and similar.

Close matches the owner should know about:
1. The app's name. "Drum Hero" is the Guitar Hero name with the instrument changed (Activision also used DJ Hero and Band Hero). It is not on the Play screen, but it is the wordmark on Home ("DRUM HERO", HERO in red) and the tab title. Read over the whole app, the first sentence of 4.8 ("no ... name ... is copied") would fail on this. The name is the owner's, so this is his call, not the builder's.
2. Rock Band Pro Drums conventions: red snare, yellow hi-hat and tom, blue ride and tom, green crash and tom, an orange kick drawn as a bar across the whole highway, cymbals shaped differently from drums, x2, x3, x4 at streaks of 10, 20 and 30, and five gold stars. These are conventions rather than a copied look, and test 4.4 requires the kit screen's colours.

## Concerns outside the tests

- Escape in full screen. In real Chrome, Escape leaves full screen and the page does not get the key, so in full screen Escape will not pause a song or go back; it drops full screen and sets the setting to Off. The app does not lock the key. I could not reproduce this in the test browser (it does not act on Escape); it is how Chrome behaves. Space still pauses.
- Section name over the notes. The section name sits top centre, on the far end of the Tom 1 and Tom 2 lanes, so notes enter underneath the letters.
- Flat mode HUD. In Flat the score, "Streak" and stars lie on the Hi-hat lane and the multiplier on the Ride lane for the top 17% of the screen; notes and the kick bracket pass under them.
- Lane names against the kick bracket. The "Hi-hat" and "Ride" labels are crossed by the outline of the kick bracket at the hit line at all three sizes.
- Grace notes overlap their own note. A flam's grace note is drawn joined to its main note, and the two grace notes of a drag run into each other at the far end. This reads as one flam symbol, but it is an overlap in one lane if 4.5 is read to include grace notes.
- Kick against edge-lane notes. The kick's brackets lie inside the Hi-hat and Ride lanes. An accented hi-hat or ride note with an accented kick on the same beat touches the bracket (about 2 px at the hit line), at any tempo. With 16th kicks the brackets and hi-hat notes are 1 to 3 px apart.
- Word count has no headroom. Loop 8 reaches exactly 15 words. In a locale that groups thousands with a space the score would count as two words.
- Pack tempo. The pack's 50 charts (6 folders) run from 73 to 107 BPM, so 4.5 was tested on hand-made charts at 120, not on pack songs.
- Not reproduced: the "Click once to turn sound on." strip. The test browser lets sound start without a click, so I could not see where it lands; by the source it shows on the screen the first accepted pad hit leads to, which is never Play.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r2/ (screenshots `s*.png` and raw results `r*.json` are there too). Run with `node <script>` from any directory.

- `lib.js`: the simulated kit, outside-request block, chart import, visible-text reader.
- `t0.js`: smoke run and proof that hits arrive as MIDI.
- `t1.js [WxH]`: 4.1, 4.3, 4.4 at the three sizes, Perspective and Flat, driven by pads.
- `t5.js [WxH] [charts]`: 4.5 pixel scan (charts n, a, m, k, p).
- `t7.js [WxH] [flat]`: 4.7 note kinds, measurements and screenshots.
- `t6.js [WxH]`: 4.6 word sampling over whole runs. `t6b.js`: pads-only start, unplug, resume.
- `t2.js`: 4.2 toggles on every screen and the reload. `t2c.js <window> <full> [screens]`: layout with a size change. `t2d.js`: the reload failure, five ways.
- `t9.js`: worship pack on Play (read in place, counts only) and the old version's canvas for comparison.
