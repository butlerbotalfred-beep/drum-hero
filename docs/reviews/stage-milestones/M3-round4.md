VERDICT: PASS

# M3 (Ready screen and Settings), review round 4

- App tested: /home/claude/drumhero/dist/index.html, sha256 `f027873ab83f0c3a1b5ed5c1aacf48b27ce5c2e204670dffd4009d681f519c57` (172,109 bytes). Not rebuilt, nothing under /home/claude/drumhero changed except this report.
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Tests 3.1, 3.2 and 3.5 were run at all three; 3.6 at 1280 and 1440; 3.3 and 3.4 at 1280 (neither depends on layout).
- Reviewed from nothing: I did not read any earlier review or any other review folder, and did not run the builder's check scripts. All checks are my own (Playwright, Chromium opened from the file).
- Inputs: a stand-in for `navigator.requestMIDIAccess` is added before the page loads and the app's own "Connect kit" button is pressed. I checked that hits really arrive as MIDI: before Connect a hit has no handler to go to; after it, a note-on (0x99) moves the focus, while a note-off, a note-on with velocity 0 and a control change do nothing.
- Outside requests were refused (routing plus a resolver rule; a test fetch to an outside host was refused). No tutorial link was opened.
- Songs used: the 83 built-in charts, the 50 pack charts (loaded in place through `#packDir`; nothing of the pack was copied or written anywhere), and 20 songs of my own making added through the app's own Import buttons: hand-made charts from 30 to 260 BPM, one with a 17-word title and six long section names, and MIDI imports at 7, 20, 92.5, 117.3 and 300 BPM plus one with a tempo map (100 then 140 BPM).
- No page error or console error was raised by the app in any run.

## The tests

### 3.1 Ready offers at most four choices: section, tempo, loop, and Perform or Practice. PASS

Reading used (the stricter one): a "choice" is anything on Ready the player can set, other than starting (Play) and the navigation in the pad legend. So I counted every operable element on the screen, not just the rows, and also looked for hidden keyboard choices.

What I did and saw:
- Ready has five rows: Play, then Section, Tempo, Loop, Mode, in that order. Four choices.
- Every operable element in `#ready` (buttons, links, inputs, anything with a click handler) sits in one of those five rows or in the legend: Play 1, Section 3 (the row and its two arrows), Tempo 5 (row, two arrows, minus, plus), Loop 3, Mode 3, legend 4. Nothing else; the top bar holds only the word "Ready".
- Values offered, stepped through by pads: Section = Whole song plus the song's sections (7 values on my six-section song), Loop = Off, 2, 4, 8 times, Mode = Practice and Perform only. While one choice was adjusted, the other three never changed.
- 34 keys that are neither navigation nor pad keys (letters, digits, F2, Home, End, PageDown, + - = , .) changed nothing on Ready.
- In Perform the other three choices are greyed and do nothing (3 rows greyed, seen at all three sizes).

### 3.2 Ready shows 60 words or fewer, and Play is focused on arrival. PASS

Reading used: words = everything readable while Ready is showing, including the pad legend, arrow glyphs and a message strip at the top if one is showing (the strip is outside the Ready element, so I added it). Counted two ways that agreed every time: `innerText` split on white space, and my own walk over visible text nodes. "Focused on arrival" = Play carries the one focus mark, and a Select hit starts the song, on every route into Ready.

Words:
- Fullest state I could build: 17-word hand-made title (shown cut to 8), stars, a named section (cut to 4 words), Loop "8 times", Tempo being adjusted, the mouse resting on the Section row, all five menu pads with two-word names (Select moved to Crash 2), and a six-word message: **57 words** (51 on Ready plus 6). Same at all three sizes.
- That fullest state with a real message on screen ("MIDI is blocked in site settings.", made to arrive while Ready was showing): 56 words without stars at 1280, 1440 and 1920 (stars add one). The message did not cover anything: title, five rows and legend all inside the window and below the strip, nothing spilling out of a row, no page scroll. Screenshot checked by eye.
- Full enumeration (2 modes x 5 focus positions x adjusting / fine x mouse on none or any row) on three songs at three sizes: at most 57, 50 and 48 with a six-word message added.
- All 142 charts then loaded (83 built-in, 50 pack, 9 mine), three states each (arrival; Tempo adjusted with the mouse on Section; Section adjusted with the mouse on Tempo): at most 44 with a six-word message added.
- The longest message that can show on Ready is six words (the two MIDI messages and the sound hint; the longer ones are raised in Settings only).

Play focused on arrival, by pads unless said, at each of the three sizes (20 arrival checks per size, 60 of 60 passed): Home Continue; Home Warm-up; Library song; coming back after leaving Ready with Tempo mid-adjustment (not adjusting on return); Home Setlist; a song quit with Escape; quit with the Esc button; Results Back (in Perform); Results Next; Continue by mouse; Continue by Enter key; Continue after a reload. Also from Settings, My songs, Play (keyboard), and for all 142 charts opened one after another. In each case exactly one focus mark, on Play, and a Select hit on arrival started the song.

### 3.3 Tempo has steps at 60, 70, 80, 90 and 100% plus fine adjustment. PASS

Reading used: with Tempo being adjusted, the Up and Down pads move through exactly five steps whose labels read 60, 70, 80, 90 and 100% and whose BPM is that share of the song's own tempo, to the nearest tempo the app can hold (a whole BPM; a tenth of a BPM for songs under 30 BPM or with a non-whole tempo); and there is a separate finer adjustment. I also required that the tempo shown is the tempo played.

What I did and saw:
- 153 charts (83 built-in, 50 pack, 20 mine; own tempos from 7 to 300 BPM, two non-whole, one with a tempo map), all by pad hits: Tempo, Select, Down five times then Up five times read 90, 80, 70, 60, 60, 70, 80, 90, 100, 100% on every chart, with the right BPM each time and five different tempos per chart. 0 failures.
- Largest gap between a step's label and its true share: 1.29 points (a 31 BPM song: 19 BPM is 61.3% and reads 60%). This is whole-BPM rounding; I accepted it under the reading above.
- Fine adjustment, all 153 charts by pads: the Info pad switches the legend to "Big steps" and each hit then moves one BPM (0.1 BPM on the songs under 30 BPM), below and above 100%. From an off-step tempo, big steps go to the next step (101 goes down to 100, then 90). 0 failures.
- On a 75 BPM song fine steps went 74, 73 ... 30 one at a time and stopped at 30 (40%), and up to 98 (130%) and stopped. 68, 60, 53 and 45 BPM read 90, 80, 70 and 60%; tempos between read their nearest whole percent.
- Mouse: the two arrows are big steps, minus and plus are one BPM. Keys: Left and Right move one BPM.
- Tempo played, measured outside the app's own numbers from the time between backing notes sent to the simulated MIDI output: 260 BPM song at 60% = 156.0, at 100% = 260.0; 97 BPM song at 80% = 78.0; 20 BPM import at 100% = 20.0; the tempo-map song at 60% = 60.0 then 84.0 (both halves scaled). The run log recorded the same tempos.

### 3.4 Every v2 setting exists exactly once in Settings. PASS

Reading used: each of the twelve named items is one and only one control in Settings (volumes = backing volume and song audio volume; kit mapping = the Kit section's kit input, Learn all, Reset, Save, Load and one Learn per mapping row; backup = save and restore), it can be reached with pads, it works, and it is not offered a second time on another screen. I compared against the controls in baseline/v2/index.html.

Walk of all ten sections with the Down pad only (every item reached):
- Play: Note speed, Volume strictness, Click
- Library: Song preview, Sort songs by, Show
- Sound: Backing drums, EZdrummer output, Backing volume, Song audio volume, Pad sounds, Pad forwarding to EZdrummer
- Timing: Latency, Calibration
- Kit: Kit, Learn all pads, Reset to Roland defaults, Save mapping, Load mapping, 13 Learn rows (9 pads, hi-hat pedal, 3 articulations)
- Menu pads: Up, Down, Select, Back, Info, Reset menu pads
- My songs, Setlist, Progress, Backup (Back up..., Restore...)

Counts: latency 1, calibration 1, note speed 1, volume strictness 1, click 1, backing drums 1, EZdrummer output 1, backing volume 1, song audio volume 1, pad sounds 1, pad forwarding 1, kit input 1, Learn all 1, Reset 1, Save mapping 1, Load mapping 1, backup 1, restore 1; 13 mapping rows each named once; no label appears twice anywhere in Settings; none of these words appears on Home, Library or Ready.

Each one works (pads unless said; 53 of 53 checks):
- Latency: steps of 5, fine steps of 1 (v2: steps of 1); set to -7 and a song used -7. Calibration started by pad, 16 hits played 40 ms late: "Latency is now 40 ms", and the Latency row then read 40 ms.
- Note speed 0.5 to 2.0 as in v2. Volume strictness Off, Relaxed, Normal, Strict as in v2; Strict reached the game (18).
- Click off: 4 clicks in a one-bar song (count-in only); on: 8.
- Backing drums Off / Built-in sounds / EZdrummer: Off sounded and sent nothing; Built-in sounded 4 notes and sent none; EZdrummer sent 4 notes and sounded none.
- EZdrummer output with two outputs: second chosen, notes went to it only. Backing volume 50%: velocity 90 sent as 45; with built-in sounds the backing gain was 0.25. Song audio volume 65% reached the audio element. Both run 0 to 100%.
- Pad sounds: off silent, on a Kick hit sounded. Pad forwarding: off nothing sent, on the Kick went to the chosen output (note 36, velocity 77).
- Kit input with two kits: second chosen, the first was no longer listened to. Learn: Kick taught note 35 by pad. Save mapping by pad downloaded it; Reset put 36 back; Load mapping by pad asked for mouse or keyboard, and by Enter key and file chooser brought 35 back.
- Backup by pad downloaded every `drumhero.*` key unchanged. Restore by pad asked for mouse or keyboard; by keyboard in a clean browser it asked to confirm and brought back the settings and the song.

Note: v2's Practice range, Repeat and Tempo controls are the Section, Loop and Tempo choices on Ready, not in Settings. They are not in the test's list, so I did not count them against it.

### 3.5 All settings survive a reload. PASS

Reading used: "all settings" = every row of every Settings section, plus the mapping table, the menu pads, the setlist and its name, my own songs, the Progress table choice, Loop and Mode on Ready and Sort and Show in the Library. "Survive" = after a reload the screen shows the same values, and they are in force in a song. Reloads were guarded with a marker read before any app code ran.

What I did: set everything away from its default through the app (by pads; the setlist name by keyboard): Note speed 0.7, strictness Relaxed, Click off, Song preview off, Sort Name, Show Not played yet, Backing EZdrummer, output "Second out", Backing volume 35%, Song audio volume 15%, Pad sounds on, Pad forwarding on, Latency 123 ms, Info pad moved to Crash 2, a song added to the setlist, setlist renamed, Progress table "Last 20 runs", Loop 4 times, Mode Perform, Kick taught notes 35 and 33, kit input "Second kit". I checked that every value row really differed from its default first.

What I saw (18 of 18 checks in each complete run):
- Three guarded reloads in a row: everything listed above read the same each time (no differences), and the stored preferences were byte-for-byte the same after reload and a full re-walk.
- Before the kit was connected again, the Kit row read "Connect Second kit" and the output row "Second out". After connecting, the second kit was the kit again and the first was not listened to.
- In force after reload: note 36 was no longer a pad, note 35 was the Kick and was forwarded to Second out; a song ran with latency 123, strictness 40, Perform, and 16 backing notes to Second out at velocity 32 (35% of 90).
- Chosen kit and output missing at the next start: the others stood in and the stored choices were kept; plugged in again and reloaded: every setting as set. A start with no MIDI in the browser at all: nothing lost.
- Changes made by mouse (kit, output, backing volume, pad sounds) also survived and were in force.
- Complete passing runs: 1280 by 720 once, 1440 by 800 once, 1920 by 1080 three times.

Two more runs at 1920 by 1080 stopped at their first reload because my marker did not come back in eight tries. I do not count these against the app, for these reasons: the app has no code that removes anything from storage (only `getItem`, `setItem`, `key`, `length`); the marker is my own key, not the app's; and a bare page with no app, in the same harness, did the same in 5 of 40 launches (marker missing on all five reloads), with 67 of 200 reloads showing empty storage. It is the test browser's known storage fault in a longer-lasting form. In an earlier run of the same script at 1280 only my own comparison was at fault (it compared an open chart editor and readiness figures, which are not settings); I narrowed it and reran.

### 3.6 The last tempo and section used for each song are remembered. PASS

Reading used (the stricter one): whatever tempo and section were last chosen on Ready for a song come back the next time that song is opened, whether or not the song was actually played with them, separately for each song, and across leaving the screen, other songs and reloads. Perform has no tempo or section choice, so I read "used" as the Practice choices (see the first concern below).

What I did and saw (62 of 62 checks, at 1280 by 720 and again at 1440 by 800):
- Seven songs given different choices by pads, each then started and quit: a lesson reached through the Library by pads (second section, 81 BPM, 69%), a hand-made song (section A, 45 BPM, 60%), a pack chart (80%), a 20 BPM import (18.3 BPM), a rudiment (9 BPM over its tempo), a 92.5 BPM import (64.8 BPM, 70%), the six-section song (sixth section, 180 BPM). The game played exactly the bars and tempo shown each time. An eighth song was left untouched.
- All eight came back as left: in the same session, after a guarded reload, and after a second one. The untouched song stayed at its own tempo and whole song.
- "Last": one song changed again to 98 BPM (130%) and played to the end; Results, Next opened a different song with its own values, not these; the changed song came back at 98.
- A Perform run of a song (whole song at 118) did not disturb its remembered Practice section and tempo, nor any other song's.
- Setting a song back to Whole song was remembered too.
- The pack chart was still remembered after "Update worship pack", and after the pack was removed, the page reloaded and the pack added again.
- All 153 charts each given its own tempo (and a section where the song has more than one) by keyboard without playing, then a reload: every one came back (137 different values, none left at default).
- A song edited down to one section while a section was remembered: Ready showed Whole song and kept the tempo, no error.
- After 300 mixed key presses on Ready, what was shown equalled what was stored.

## Concerns outside the tests

None of these changes a verdict.

1. **Perform does not count as "last used".** After a Perform run (whole song, 100%), switching back to Practice shows the earlier Practice section and tempo, not whole song at 100%. I think that is the intended meaning, but 3.6 could be read the other way.
2. **Choosing the kit input by pad can cut the kit off.** The Kit row applies the new input the moment it changes, while still being adjusted. With two inputs, the "Done" hit had to come from the newly chosen input; the old kit was no longer heard. A player who steps to an input that is not their kit (on a Mac, a virtual MIDI bus also shows as an input) loses the pads until they use the mouse or keyboard.
3. **Stepping a Menu pads row with the arrows reshuffles other rows.** Each step swaps with whichever row holds that pad. Stepping Select from Snare to Crash 2 with the arrow keys left Back on Snare and Info on Kick. Hitting the wanted pad (the "Hit a pad…" way) swaps only the two rows involved. "Reset menu pads" puts it right.
4. **A backup file would contain the worship pack.** From reading the source (not run, so as not to write pack data to a file): backup saves every `drumhero.*` key, and the pack is stored under `drumhero.pack.v1`. A backup made with the pack loaded would carry the licensed charts, which matters if a backup is ever shared. Song audio (kept in IndexedDB) is not in the backup, as in v2.
5. **Step labels are nominal.** On slow songs a step's label can be up to about 1.3 points from the true share (19 BPM of 31 reads 60%).
6. **Big steps stop at 100%.** Above 100% (up to 130%) is reachable only by fine steps; the legend does not say so.
7. **A message can arrive on Ready that was raised elsewhere.** A slow MIDI refusal asked for on Home or in Settings showed on Ready when it arrived. It is six words and covered nothing, but the README says a message belongs to the screen it appeared on.
8. **Headroom on 3.2 is three words.** 57 of 60 at the fullest. Any added word on Ready (a longer label, a second fact under the title) should be checked against this state.
9. **The sound hint on Ready was not produced.** In my harness the click on "Connect kit" unlocks sound, so "Click once to turn sound on." never showed; I used the six-word MIDI message instead for the real-message check.
10. **Not run:** two tabs of the app open at once (preferences are saved as one object, so the last writer would win); the stored EZdrummer choice being replaced if the player presses the output row while a stand-in is in use (seen in the source only).
11. **Test browser storage fault.** In this machine's Chromium a page opened from a file often reloads with empty storage, sometimes for many reloads in a row, with or without the app. Reload checks need the marker guard, and a run can still have to be repeated.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r4/ . Run one at a time with `node <file>` from any directory.

- `lib.js`: harness (simulated MIDI with several inputs and outputs, outside requests refused, guarded reload, pad and Settings helpers).
- `gen.js`: makes my fixture songs into `fixtures/` (run first).
- `t0-midi.js`: hits arrive as MIDI note-on messages; outside request refused. 11 checks.
- `t1-ready.js [pack]`: 3.1 and the word counts of 3.2, three sizes. 22 checks.
- `t2-arrive.js`: 3.2 arrival routes by pads, three sizes (about 3 minutes). 60 checks.
- `t2b-message.js`: 3.2 fullest Ready with a real message showing, three sizes, with screenshots `ready-1280.png`, `ready-1440.png`, `ready-1920.png`. 12 checks.
- `t3-tempo.js [pack]`: 3.3 (about 3 minutes). 12 checks.
- `t4-inventory.js`: 3.4 (about 4 minutes). 53 checks. Writes `out-mapping.json` and `out-backup.json` (no pack data in either).
- `t5-persist.js [WxH]`: 3.5 (about 4 minutes). 18 checks. `RVDEBUG=1` prints each reload try.
- `t6-remember.js [WxH]`: 3.6, needs the pack folder (about 5 minutes). 62 checks.
- `t7-extra.js`: devices unplugged while open, mouse changes, 300 key presses. 7 checks.
- `bare3.js bare|app route|noroute`: the storage fault on a bare page and on the app.
- `dbg.js`, `q.js`, `bare.js`, `bare2.js`: small probes used along the way.
