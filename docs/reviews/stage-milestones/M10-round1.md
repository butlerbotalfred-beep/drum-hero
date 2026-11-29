VERDICT: FAIL

M10 (Song builder), round 1. One test fails on the stricter reading of its wording (10.1); the other five pass. The failure is one of scope, not of a defect in what was built: everything the builder offers worked in every check I ran.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `03f6476a9c3ce2a533eb521c208e84fa973053f94aa71dc8d60bc99487ada4f7` (227,483 bytes). Not rebuilt, not changed.
- Window sizes: 1280x720, 1440x800 and 1920x1080 for 10.1, 10.3 and 10.5 (building); 1280x720 and 1440x800 for 10.2; 1280x720 only for 10.4; 1280x720 and 1920x1080 for 10.6.
- How it was driven: my own stand-in for `navigator.requestMIDIAccess`, added before the page loads, then the app's own Connect button. Every menu input was a MIDI note-on (0x99, note, velocity) delivered to the app's `onmidimessage` handler. Checked: no handler exists before Connect; a note-off and a note-on with velocity 0 move nothing; a Tom 2 note-on moves the focus. The only non-pad inputs were typed names (Enter on the row, then the prompt), one mouse click to let Chrome make sound, Escape to pause and quit, and one mouse click on "Remove worship pack".
- Outside requests: all refused by the test browser; none were attempted (0 blocked). `window.open` was replaced; nothing was opened. No page errors or console errors in any run.
- Focus: across about 9,000 screen readings while driving the builder, Library, Ready, Results and Settings at the three sizes, there was always exactly one focused item, fully inside the window, and the page never scrolled.

## Tests

### 10.1 A song form of up to 12 named sections can be built from any grooves, builds and fills, each with a bar count: FAIL

Reading used: "any grooves, builds and fills" means every groove, build and fill the app holds, built-in and pack (the brief says to check both). "Up to 12" means 1 to 12 and no way to a 13th. "Named" means a name can be chosen by pad and any text typed by keyboard. Built by pads alone.

What passed:
- With the pack loaded (50 files on disk, 50 charts in the app, all 4/4), the builder offers 11 kinds and 85 blocks: Core worship grooves 8, Tom grooves 6, Builds and dynamics 8, CCM kit exercises 10, Built-in fills 3, Closed Hat Grooves 10, Open Hat Grooves 10, Ride Grooves 6, Tom Grooves 10, Builds 10, Fills 4. Every one of the 50 pack charts is offered. Without the pack: 5 kinds, 35 blocks. No two blocks of a kind show the same label.
- I put every block into a song through the screen (pads only): 9 songs with the pack (7 of 12 sections, one of 1 section, one fill song of 10), 4 songs without. Bar counts used: 1, 2, 3, 4, 5, 8, 9, 10, 11, 13, 15, 16, 17, 18, 21, 25, 32, including sections shorter than, equal to and longer than their block. Each saved song was compared, note for note, with my own construction from the blocks' notes (place, drum, volume, sound, sticking): 0 notes missing and 0 extra in all 13 songs at 1280x720 (for example 1,424 / 1,793 / 1,644 / 904 / 986 / 636 / 835 / 8 / 1,049 notes with the pack), and the same at 1440x800 and 1920x1080. Section names and start bars matched, total bars matched (113, 123, 116, 57, 57, 57, 45, 1, 79).
- 12 is the limit: at 12 sections "Add section" is gone, the note reads "12 of 12 sections", and walking every item by pad shows only Song name, Tempo, Start from, the 12 rows, Save song and Cancel. A song of 1 section saves.
- Names: 15 names by pad. Rename by pad shows "That one needs the mouse or the keyboard: click it, or press Enter on it."; by keyboard any text is taken. A 90-character song title was cut to 60 and shown as six words.
- Tempo: 40 to 200 by pad, steps of 5, single BPM with the Info pad (40, 65, 75, 85, 90, 100, 120, 150, 200 all reached and saved).
- Move up, Move down, Remove, Done, Back, Cancel, Edit form all work by pad (Edit form keeps the song's id; Cancel saves nothing).

Why it fails: 11 built-in charts that are grooves, fills or a build cannot be used in any song, because the builder only offers 4/4 charts and a built song is always 4/4. They are the whole "6/8 and 3/4" category: Basic 6/8, 6/8 with a kick pickup, 6/8 verse with cross-stick, 6/8 with 16th-note hi-hat, 6/8 chorus on the ride, Three 6/8 fills, 6/8 build, Basic 3/4, 3/4 verse with cross-stick, 3/4 chorus on the ride, Slow 12/8 ballad. That kind does not appear under Kind at all, and there is no way to make a 6/8 or 3/4 song. (The 40 rudiments are also left out; I do not count those, since they are not grooves, builds or fills.) The rig README states the 4/4 limit openly, but that is the builder's narrowing of a frozen test. On the softer reading ("any groove, build or fill that fits a 4/4 song") this test passes with nothing else against it; the plan's owner may want to decide which reading was meant.

### 10.2 All blocks play at the song's tempo, whatever tempo they were written at: PASS

Reading used: every note of every section sits at beat x 60 / song tempo, on the highway and in the sound, whatever the block's own tempo; no tempo map in the song.

What I did: one song of four two-bar sections from the slowest and fastest pack blocks (written at 73 and 107 BPM) and the slowest and fastest built-in grooves (64 and 118 BPM), built by pad, saved at 200, then 40, then 100 BPM through Edit form. Played at each tempo at 100%, 1280x720 (200 BPM again at 1440x800).
- Highway: I sent each of the 134 notes at my own computed time (beat x 60000 / tempo from the first bar line), not at the app's. Result at 200, 40 and 100 BPM: 134 Perfect, 0 Good, 0 OK, 0 missed, average offset 0 ms. The app's own note times differed from mine by 0 ms at most. Run lengths 9.6 s, 48 s and 19.2 s; at the blocks' own tempos the same bars would last 22.6 s.
- Sound (Listen on Ready, Web Audio `start` calls caught by my own wrapper, audio context "running"): 224 sound starts each time. All 92 distinct note times had a sound. On the audio clock the worst error was 6.9 ms (200 BPM), 7.9 ms (40), 3.6 ms (100), 7.8 ms (200 at 1440x800), mean 0.9 to 2.1 ms; first to last sound 9,448 / 47,252 / 18,899 ms against my 9,450 / 47,250 / 18,900. No sound fell anywhere but on a note or a beat.
- All 13 songs of 10.1 were saved with one tempo and no tempo map, from blocks written at 64 to 118 BPM.

See concern 1: after the song's tempo is changed in Edit form, Ready does not open at the new tempo.

### 10.3 An End with fill option replaces the last bar of a section with a chosen fill: PASS

Reading used: with a fill chosen, the section's last bar holds exactly the fill's (first) bar and nothing of the block; every other bar is unchanged; with "No" the section is untouched.

What I did: "End with fill" offers No, the 3 built-in fills and, with the pack, its 4 fills (8 choices; 4 without the pack). By pad I built a song of 10 sections, one for each of the 7 fills plus a one-bar section, a section more than twice as long as its block (18 bars of an 8-bar block) and a 32-bar section. For every section: the last bar equals the fill's bar (14, 17, 20, 18, 10, 7, 8, 17, 14 and 8 notes), it does not equal the block's bar for that place, and the bar before it equals the block's bar. Whole song against my construction: 1,049 of 1,049 notes, 0 missing, 0 extra. Same at 1440x800 and 1920x1080, and for the 6-section fill song without the pack (824 notes). In play (10.6): the Chorus of the first starter, which ends with the Snare 16ths fill, showed 105 notes on the highway that matched my 105 for that section, fill included, and all 105 were hit.

All four pack fills are one bar long, so "the first bar of a longer fill" could not be tried with real pack data.

### 10.4 The built song is saved under My songs, behaves like any other chart, and survives MIDI export and re-import with the same notes: PASS

Reading used: the brief's list (Library, Ready with four choices, Perform and Practice play and scoring, loop, results, progress, reload), plus a browser restart; and for the MIDI part, every note's drum, sound, place, loudness and sticking the same in the file (by my own reading of the bytes) and in the song the app makes from it.

Two songs built by pad at 1280x720 with the pack loaded: "Kit song" (4 sections, 32 bars, 200 BPM, 481 notes from built-in blocks: 160 with sticking, 16 cross-stick, 16 open hi-hat, 16 hi-hat pedal) and "Pack song" (6 sections of 2 bars, one from each pack folder, two with fills, 190 BPM, 142 notes, 54 different volumes).
- My songs: both listed in Settings, My songs ("4/4 · 200 BPM · 32 bars · no audio") with Play, Edit, Edit form, Attach audio, Add to setlist, Save MIDI, Save chart, Delete; both under Library, My songs, with difficulty dots and tempo; Info opens a panel with Add to setlist and Close.
- Ready: Play, Section, Tempo, Loop, Mode. Section lists Whole song and every section name; Loop lists Off, 2, 4, 8 times; legend shows Crash 1 Listen.
- Perform, whole song: 481 of 481 and 142 of 142 Perfect, 5 stars, "NEW BEST", log entry whole, at 200 and 190 BPM, with 4 and 6 section scores; 853 and 295 sound starts observed.
- Practice, one section, loop 2, 80%: Ready showed "160 BPM · 80%" and "152 BPM · 80%"; 2 passes, 2 pass rows on Results, log range "Verse".
- A poor run (every third note left out, the rest 50 ms late): 139 Good and 69 missed, 2 stars, 67%, "Dragging: 139 of 139 hits late, by about 50 ms, so push on.", and the Practice action appeared (30 Good, 14 missed, 68% for the pack song).
- Results: Retry, Next, Library; Info shows the per-drum table; Back returns to Ready. Pause by Escape shows the pause menu; Escape again returns to Ready.
- Progress: "Kit song ★★★★★ 200 of 200 BPM 1" and "Pack song ★★★★★ 190 of 190 BPM 1" in the Charts table. Home's Continue reads "Pack song".
- Reload (marker read before app code; the marker was present): both songs byte-for-byte the same in storage, best stars 5 and 5, Library rows show the stars. Browser closed and opened again on the same profile: the same.
- Export, by pad on "Save MIDI": "Kit song.mid" arrived as a real download (7,171 bytes); the pack song's file was caught in memory and never written to disk (1,318 bytes). My own reader: format 0, one track, 480 ticks, 4/4, one tempo (200 and 190), all notes on channel 10, 481 and 142 note-ons with as many note-offs, no unknown notes, 160 and 0 cues, markers equal to the section names and bars plus "dh:end" at bar 32 and 12. File against song: 481 of 481 and 142 of 142, 0 missing, 0 extra.
- Re-import through the app's Import MIDI: same 481 and 142 notes in the same order with the same fields, largest time difference 0 beats, same bars, tempo, 4/4, sections; sticking 160 before and after. The run the app makes from the imported song has the same note times as the original's. Played in Perform from the Library: 481 of 481 and 142 of 142, 5 stars.
- Every block, through the app's functions rather than the screen: 380 two-section songs (each of the 85 blocks, with and without fills, 100 of them from the pack) built, exported, read by my reader and imported again: 380 of 380 the same in the file, 380 of 380 the same after import, bars, tempo and sections the same. Tempo survives for every whole tempo from 40 to 200.

Not exercisable: no block the builder offers has grace notes, bell or buzz (only rudiments have them), so a built song cannot carry them.

### 10.5 Three starter forms ship using only built-in grooves, so the builder works without the pack: PASS

Reading used: in a profile that has never held the pack, each of the three starters can be chosen, saved and played, and every block in them is built-in.

Fresh profile (0 pack charts, nothing stored under the pack's key), pads only. "Start from" offers Verse and chorus, Slow build, Driving song, Your own form. Each starter was read section by section through the screen and saved: 6 sections, 40 bars, 74 BPM, 525 notes; 7 sections, 44 bars, 72 BPM, 534 notes; 6 sections, 40 bars, 112 BPM, 515 notes. Every block and fill is a built-in lesson or built-in fill. Each saved song matched my own construction with 0 notes missing and 0 extra, at all three window sizes. Played whole from the Library at 1280x720: 525 of 525 (Practice, 74 BPM, 130 s), 534 of 534 (Practice, 72 BPM, 147 s), 515 of 515 (Perform, 112 BPM, 86 s), all Perfect, 5 stars, with 896, 1,004 and 894 sound starts.

### 10.6 A built song can be added to the setlist and practised by section: PASS

Reading used: all three routes in the brief work by pad, and from the setlist a single section of the built song can be chosen and played alone.

Fresh profile, two built songs, 1280x720 and 1920x1080, same results at both:
- Library, My songs, Info on the song, "Add to setlist": setlist 0 to 1, the line turns to "Remove from setlist".
- Settings, My songs, the second song's "Add to setlist": 1 to 2, both buttons read "In setlist".
- Settings, Setlist lists "1. My song 1 74 BPM" and "2. My song 2 112 BPM" with Play, Move, Remove. Play on the second opens Ready for it; Section offers Whole song and its six sections; Intro alone played 56 of 56, log range "Intro", 9 s.
- Home shows "SETLIST 2 songs"; selecting it opens Ready for the first song. Chorus alone: 105 notes on the highway, the same as my 105 for bars 12 to 19, all hit, range "Chorus", 26 s. Outro alone: 52 of 52, range "Outro", 13 s. "Next" on Results opens Ready for the second song of the setlist.
- After a reload the setlist still holds 2 songs (one reload came back with empty storage and was repeated, as the brief warns). "Remove from setlist" in the Info panel takes it back to 1.

## Concerns outside the tests

1. **Old tempo after Edit form.** Ready remembers the last tempo per song. After I changed a played song's tempo in Edit form from 200 to 40, Ready opened at "52 BPM · 130%"; after 40 to 100 it opened at "40 BPM · 40%". The player has to put Tempo back to 100% by hand; Perform is not affected. A player who changes a song from 74 to 100 will find it still at 74.
2. **Removing the pack silently shortens a song on Edit form.** A built song keeps its notes when the pack is removed (checked: same notes). But Edit form then opens with the pack sections missing (5 of 6 rows, no message), and Save song saved 36 bars where there were 40.
3. **Section names in the MIDI file.** Characters outside plain ASCII become "?" ("Refrão é" came back "Refr?o ?"). A section named exactly "dh:end" is lost on import. A re-imported song is a plain chart: it has no Edit form and takes the file's name.
4. **"1 bars".** A one-bar song says "Saved under My songs: 1 bars." and "1 of 12 sections, 1 bars."
5. **Sound timing.** Backing and Listen sounds start up to about 8 ms from the exact note time on the audio clock (mean 1 to 2 ms), because each is scheduled from the audio clock's current reading. Not new in M10 and small, but measurable.
6. **Edit form keeps the song's id** (seen: one song, same id). From reading the code, the old stars and progress therefore stay with a song whose form has since changed; I did not test that.
7. **An unsaved form stays open** when Settings is left and entered again (seen). It lives in memory only, so I expect a reload to lose it; not tested.
8. Not tested for want of time: two MIDI inputs or an unplugged kit while the builder is open, 10.4 at the two larger windows, 10.2 at 1920x1080, a song with attached audio, a message strip showing during play of a built song.
9. One honest limit of my method: the block notes my comparisons start from were read from the app (lessons, fills, pack charts as the app holds them). The building, the timing, the MIDI reading and the comparisons are my own.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M10-r1/ (outputs in its `out` folder; counts and names only, no pack notes; the one saved MIDI file, out/kit-song-export.mid, holds built-in notes only; the browser profile folder was deleted).

- lib.js: browser, simulated kit, Web Audio wrapper, pad helpers, my MIDI reader. builder.js: drives the builder by pad. common.js: my model of a built song, note comparison, robot player.
- `node t0.js`: kit and builder smoke check.
- `node t1.js 1280x720 play` (about 7 minutes; `noplay` builds only; a fourth argument 0, 1 or 2 plays one starter): 10.5.
- `node t2.js 1280x720` (also `1440x800`, `1920x1080`, and `1280x720 nopack`; 15 s each): 10.1 and 10.3.
- `node t3.js 1280x720 200,40,100` (about 3 minutes): 10.2.
- `node t4.js 1280x720` (about 6 minutes; `SKIP_BEH=1` runs only the MIDI part): 10.4.
- `node t5.js 1280x720` (about 90 s): 10.6.
- `node t6.js`: extras (move, cancel, Edit form, pack removed).
