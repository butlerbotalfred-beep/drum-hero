VERDICT: PASS

M13 (Setlist, progress and My songs), round 1. All five frozen tests passed when I ran them myself. Several things outside the tests' wording are wrong or weak and are listed under "Concerns outside the tests"; two of them contradict the rig README.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `088c251d696d3b64baebd74751d2068d41aa58e5b8a9bcd3ff3630f4e26d23c6` (not rebuilt, not changed).
- Window sizes: 1280 by 720, 1440 by 800 and 1920 by 1080. Every test was run at all three, except the variants named as "1280 only".
- How it was driven: my own stand-in for `navigator.requestMIDIAccess` (input "Reviewer TD-17"), connected through the app's own Connect kit button. Every pad hit was a note-on message (0x99) delivered to the input's `onmidimessage`. I confirmed hits arrive as MIDI: a song played with no hits scored 0%, the same song with hits scored 100%.
- Outside requests were refused by a route on the browser context and `window.open` was stubbed. Nothing was requested (blocked list empty in every run). No page errors or console errors in any run.
- None of the builder's check scripts were run.

## 13.1 A setlist plays through song after song with one input between songs: PASS

Reading used: after a song ends, exactly one pad hit (Snare, the Select pad), sent after Results appears, must start the next song's count-in directly, with no stop on Ready and no other input before the first note. The hit that starts the first song is not "between songs". I waited out the app's 1 second pad lock on Results before sending the hit.

What I did: added three rudiments to the setlist with pads only (Library, Info panel, Add to setlist), went Home, Setlist (pads), Play on Ready, and played each song by MIDI.

Observed, identical at all three sizes:
- Between songs 1 and 2: 1 input sent, screen went Results to Play, current song rud2, game running, first note 3.29 s later (after one count-in bar).
- Between songs 2 and 3: 1 input, straight to Play on rud3, first note 4.29 s later.
- After song 3 the first action reads Finish; 1 input goes Home.
- Results actions were Next, Retry, Library with Next focused; log held three whole runs (100% each).

Variants, 1280 only, all still one input:
- A run with no hits at all (0%, a fourth action Practice appears): Next is still first and focused.
- A hit during the 1 second lock is ignored (stays on Results); the one hit after it works.
- Details panel toggled on and off, then Retry, then Back to Ready and Play again: Next still continues to song 3.
- Pause and Quit in the middle of song 3, Play again from Ready: Finish still goes Home.
- Started from Settings, Setlist, Play on song 2 (pads), in Perform mode: Next goes to song 3, then Finish.
- Mixed setlist (my own imported song with a recording attached, a worship pack chart, a rudiment, a lesson): one input between each. The recording was heard on the own song (audio element playing above volume 0.01 in 64 samples).
- Two Snare strokes 170 ms apart on Results did not skip a song.

## 13.2 Each setlist song shows a readiness meter, and the list is ordered and edited with pads: PASS

Reading used: every row in Settings, Setlist must draw a visible bar whose fill matches a readiness figure I work out myself from the log; and adding, reordering and removing must all be possible with pad hits alone, with the result stored.

Meter, at all three sizes:
- Before any run: each of 3 songs has a bar (144, 162 and 216 px wide at the three sizes, 11 px high at 1280), fill 0, text "Not played lately".
- After real played runs (rud1 all notes at full tempo; rud2 with every fourth note left out; rud3 all notes at 54 of 60 BPM, tempo set with pads on Ready): my figures 100, 75, 90; the app showed 100, 75, 90, fills 144/144, 108/144, 129.6/144 px.
- My own log entries written to storage, then a guarded reload: a 100% run 40 days old, a 100% run of one section, a 31-day-old run: figures unchanged (100, 75, 90). A whole run 10 days old at 72 of 80 BPM with 90%: rud2 rose to 81 (fill 116.6/144), as I expected.
- The same bar is on Ready during a setlist (90% for rud3, in view).
- The builder's definition (best over whole runs of the last 30 days of accuracy times share of full tempo) is what the app does, and I judge it meets "readiness meter".

Ordering and editing with pads, at all three sizes:
- Add: Library, Info, Add to setlist, three times: `["rud1","rud2","rud3"]` in the page and in storage.
- Move down on song 1: rud2, rud1, rud3. Move up on song 3: rud2, rud3, rud1. Remove: rud2, rud3. The page, memory and `drumhero.set.v1` agreed each time; focus stayed in view.
- After a guarded reload the order was still rud2, rud3 and Home, Setlist opened rud2.
- A 12-song list with a 17-word hand-made title: all 47 focusable items reached by Tom 2, each with exactly one focus mark, in view, its song's meter in view, no page scroll. Title cut to six words.

## 13.3 The progress screen shows streak, minutes this week, total stars and a 14-day chart in 80 words or fewer: PASS

Reading used: the whole visible Settings screen with Progress chosen (section rail and pad legend included) must be 80 words or fewer, and all four things must be on it without scrolling and agree with figures I work out myself.

Observed, identical at all three sizes:
- Words: 39 with default pads, 40 with two-word pad names on every menu pad. A message strip is outside the screen element; the longest Settings message is 14 words, so 54 at most.
- Empty log: "0 day streak", "0 minutes this week", "0 total stars", heading "Last 14 days", 14 bars.
- After three real runs played in a setlist (11, 12 and 16 s; 5, 3 and 5 stars): streak 1, 1 minute, 13 stars, today's bar 1 minute. All as I expected.
- With my own entries on known dates (clock Tue 17 Nov 2026; yesterday 890 s; Sunday 1500 s at 23:54; Saturday a 120 s section run; nothing on Friday; 60 min on Thursday; 15 min 13 days ago; 100 min 14 days ago): I expected streak 4, 15 minutes this week (Sunday left out), 26 stars (the 5-star section run not counted, the 14-day-old 5 stars counted), bars 15,0,0,0,0,0,0,0,60,0,2,25,15,1. The app showed exactly that, bar heights in proportion (142 px for 60 min, 35.5 for 15 at 1280). Home's Continue tile also read ★26.
- All 14 bars and the three figures inside the pane, no pane or page scroll.
- The builder's definitions (streak ends today or yesterday; week from Monday 00:00 local; stars as on Home) are what the app does and I judge them reasonable readings.

## 13.4 My songs is a Library category, and MIDI import, audio attach and the editor are reachable from it: PASS

Reading used: "My songs" must appear in the Library itself, and starting from it each of the three things must be reached and must really work (a file imported, a recording stored and heard, the editor open on the song). Pads may lead up to the file chooser; the chooser itself needs mouse or keyboard, as the plan allows.

Observed at all three sizes:
- Library headings: Lessons, Worship pack, My songs, Rudiments. `categories('mine')` is one category "My songs".
- With no songs: the row reads "No songs yet. Select to import."; Select goes to Settings, My songs; Import MIDI is focused 3 pad hits later. A pad hit on it opens no chooser and shows "That one needs the mouse or the keyboard: click it, or press Enter on it." A mouse click opens the chooser; my 4-bar file became "Reviewer groove" (100 BPM, 4 bars, 48 notes) and the editor opened.
- With a song: Library, My songs lists it; Info shows Add to setlist, Edit, Attach audio, Import MIDI, Close (29 words, all inside the window, no page scroll).
- Attach audio: pad gives the same message; Enter opens the chooser; my WAV was stored (882,044 bytes in the browser's database, `audioName` tone.wav), survived a guarded reload, and was heard when the song was played (audio element playing above volume 0.01 in 98 samples, reaching 10.1 s; 48 notes hit, 100%).
- Import MIDI from the panel: mouse click opens the chooser, a second song was added.
- Edit by pad: Settings, My songs with the editor visible on that song (title field "Reviewer groove", 13 drum rows), focus in view. Back, Back returns to the song in the Library.

## 13.5 The chart editor still works with the mouse: PASS

Reading used: with real mouse clicks at screen coordinates and the wheel only, every editor control that version 2 had must do its job and the result must be stored. The editor's controls and code are the same as version 2's (same 13 element ids; I compared the two sources: the differences are how it is opened and the removed list refresh). Typing a title or section list needs the keyboard in both versions; I tested those separately and marked them as keyboard.

Observed at all three sizes (mouse only unless marked):
- Reached with the mouse: Home, Settings tile, My songs in the rail, Import MIDI (chooser), then Edit.
- One click in each of the 13 rows on an empty column: 48 to 61 notes, each cell "on", each note stored with the right drum and sound (ride bell, open hi-hat, cross-stick included) at volume 90.
- Clicking one Snare cell three more times: accent (118), ghost (38), gone.
- Last column of bar 4 (k=63): note stored at beat 15.75.
- Add 4 bars: 8 bars. Next and Previous: "Bars 5 to 8 of 8" and back. Copy these 4 bars to the next 4: 61 notes in bars 1 to 4 and 61 in bars 5 to 8. Remove last bar: 7 bars, 109 notes, none beyond bar 7.
- 16th-triplet grid at 1280 and 1440 is wider than the pane (1576 against 901 px at 1280): a cell off to the right was reached with the wheel and clicked, note stored. (Exempt from the scroll rule.)
- Tempo field: its spinner answers mouse clicks (100 to 101 and back).
- Play this chart, then a click on Play: the game ran with 110 notes, the same as the chart.
- After a guarded reload the chart was as edited (7 bars, 110 notes, sections and title).
- Not done with the mouse: the Grid list was changed with Playwright's `selectOption`, because headless Chromium does not draw a drop-down to click. 8ths gave 32 cells, 16th triplets 96.
- Keyboard: Sections "1:Intro, 3:Verse, 5:Chorus" and a new title were stored; one focus mark while typing.

One harness note: at 1920 my reload guard twice reported the marker missing 20 times running with a 300 ms wait after reload. With a 500 ms wait the marker and the data were there on the first reload (and missing once in six, the known behaviour). I take this as my script reading too early, not the app losing data, but I could not prove which.

## Concerns outside the tests

1. **Today's bar is not in another colour.** The README says "today last and in another colour". The CSS gives today `--hihat` and the other days `--tom1`, and both are #f5d020. I measured rgb(245, 208, 32) for all 14 bars.
2. **The 14-day chart has no labels.** No dates, no scale, no figures. Each bar's day and minutes are only in a mouse tooltip, which a pad player cannot reach. A day with under 30 seconds played shows the same 2 px stub as an empty day, though it counts for the streak.
3. **A failed MIDI import from the Library panel says nothing.** Choosing a broken file there showed no message on the Library; the text "Could not read that MIDI file: Not a MIDI file" went only to the MIDI monitor in Settings, Kit.
4. **A successful import or attach from the Library panel gives no feedback.** After Import MIDI the panel of the other song stays up and the new song is not listed until the panel is closed. After Attach audio the item still reads "Attach audio" until the panel is drawn again.
5. **Focus does not follow a moved song.** After Move up or Move down the focus stays at the same place in the list, now on a different song. Moving the last of 12 songs to the top took my simple routine 308 pad hits; a careful player needs about five per step.
6. **The Setlist pane grows without limit.** With 12 songs the Settings screen holds 191 words and the pane scrolls inside itself (it follows the focus; the page does not scroll). If earlier word or scroll rules apply to Settings, a long setlist breaks them.
7. **A setlist "song" can be a part or a loop.** Next uses what Ready remembers. A worship pack chart played four passes (a one-bar fill became 62 seconds). From reading the code, a song with a remembered single section would play only that section and, not being a whole run, would not count for readiness; I did not run that case.
8. Small wording: "1 minutes this week". Editing a title in the editor does not refresh the song's name in the My songs list above it until the pane is drawn again (version 2 refreshed it).
9. Not tested: more than one MIDI input, an unplugged kit during a setlist, very slow or very fast imported songs in a setlist, a midnight or daylight-saving change for the streak.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M13-r1/ . Run from that folder, one at a time. Each writes its output to an `out-*.txt` file there. Browser profile folders are deleted at the end of each run; none remain.

- `lib.js`: the harness (simulated MIDI input, refused network, Web Audio spy, guarded reload).
- `node t131.js <width> <height>`: 13.1 main run. `node t131.js 1280 720 var`: the variants.
- `node t132.js <width> <height>`: 13.2.
- `node t133.js <width> <height>`: 13.3.
- `node mkfix.js`: makes my own test MIDI files and WAV in `fix/`. Run once before the next three.
- `node t134.js <width> <height>`: 13.4.
- `node t135.js <width> <height>`: 13.5.
- `node textra.js`: tempo spinner, broken file from the Library panel, mixed setlist and double tap. It reads the worship pack in place through the app's folder input; only counts and one chart title are written out.
- `t135dbg.js`, `dbg.js`, `explore.js`: scratch scripts used to look into the reload guard and the first screens.
