VERDICT: FAIL

M3 (Ready screen and Settings), round 1. Tests 3.1, 3.2, 3.4 and 3.6 pass. Test 3.3 fails for hand-made songs slower than 50 BPM. Test 3.5 fails on one setting (which MIDI input is the kit) under the strict reading I used.

- App tested: /home/claude/drumhero/dist/index.html, sha256 `792d15696650d7221af497c220818180096eaba7a882b822e1499ecfb115b5c8` (162,340 bytes). Not rebuilt. An in-memory build from src/ gives the same hash, so the sources I read are the app I tested.
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080.
- Browser: headless Chromium through Playwright, opened from the file. Outside requests were refused (request filter, or the browser set offline); none was attempted in any run. No page errors in any run.
- Inputs: pad hits were MIDI note-on messages (status 0x99) handed to the handler the app itself put on a stand-in MIDI input after its own Connect (or after its own automatic connect when MIDI was already allowed). The app's MIDI monitor logged them as notes ("note 38 vel 90 Snare"). The long sweeps stamp the hits 200 ms apart instead of waiting in real time; the route, tempo, memory and Settings checks send them in real time. Where a check used the app's insides (to open a chart quickly, or to read a value) it is said below.
- Charts used: 83 built-in (lessons and rudiments), the 50 worship pack charts (read in place by the app's own folder input, never copied), and 7 hand-made charts of my own (imported with the app's Import chart, one made with the app's New chart).

## The tests

### 3.1 Ready offers at most four choices: section, tempo, loop, and Perform or Practice — PASS

Reading used: a "choice" is anything on Ready the player can set, other than the Play button and the pad legend. Strict form: in every state, for every chart, there are never more than four, they are exactly these four, and nothing else on the screen can be pressed.

What I did: for all 140 charts at each of the three sizes, opened Ready (app insides) and drove it with pad hits through 3,974 screen states per size: arrival, each row focused, each choice being adjusted, every section value, five tempo steps down and up, fine tempo, loop up and down, Perform, and Select on each greyed row in Perform.

Seen:
- Rows were always Play, Section, Tempo, Loop, Mode, in that order: 0 exceptions in 3 x 3,974 states.
- Other pressable things on Ready (buttons, fields, links, focus items outside the five rows): 0.
- Section offered "Whole song" plus every section of the chart. Loop went Off, 2, 4, 8 times and back. Mode switched Practice and Perform.
- In Perform the other three rows were greyed, read Whole song / 100% / Off, and Select on them did nothing (140 of 140 charts, with one exception that belongs to 3.3: the 30 BPM hand-made song read "30 BPM · 60%" in Perform).

### 3.2 Ready shows 60 words or fewer, and Play is focused on arrival — PASS

Reading used: "words" is every piece of text drawn in the window while Ready is showing, split on spaces: title, facts, stars, rows, arrows, the "·", the legend and the message strip at the top. Counted two ways (visible text nodes, and innerText of the screen plus the strip) and the larger taken. "Focused on arrival" must hold for every way of reaching Ready, with exactly one focus mark.

Word count:
- Sweep of all 140 charts in every state above, no message showing, default pads: most was 44 words, at all three sizes. 0 states over 60.
- Fullest screen I could build, reached by a player's own steps: hand-made chart with a 13-word title (shown cut to 8), five stars earned by playing it, a long section name (cut to 4), Loop at "2 times", Select moved to Crash 2 so all five legend pads have two-word names, Tempo being adjusted, the mouse resting on another row, and the message "Click once to turn sound on." showing. Result: 57 words at 1280, 1440 and 1920. (Same without the mouse on another row: 55.)
- To get the message honestly I had to stand in for a Chrome rule the headless browser does not apply (no sound before a click) and play the hits from page timers after a reload, because Playwright's own script calls count as a click.

Play focused on arrival (pads unless said):
- 1280 by 720, 19 ways, all with Play focused and one focus mark: Home Continue (pad, Enter key, mouse), Continue again after leaving with Tempo mid-adjust, Warm-up, Library song (pads, mouse click on a row, keyboard), with Mode set to Perform, Results Back, Esc key during a song, the Esc button by mouse, Results Next, Home Setlist, Settings Setlist Play, Settings My songs Play, the editor's "Play this chart", across a window resize, and after a reload with the first input a pad hit.
- 1440 by 800 and 1920 by 1080: 7 ways each plus the reload case, same result.
- Where I then hit Select straight away (5 of the ways at 1280, 2 at each other size), the song started each time.

### 3.3 Tempo has steps at 60, 70, 80, 90 and 100% plus fine adjustment — FAIL

Reading used: for every song the app lets a player have, the Tempo choice moves through exactly those five steps of that song's tempo, the label says the step, the tempo is that share of the song's tempo to the nearest whole BPM, and a one-BPM adjustment exists, all by pads. The brief asks for songs of every tempo and hand-made songs.

What passes:
- All 83 built-in charts (50 to 118 BPM) and all 50 pack charts (73 to 107 BPM), at all three sizes, by pads: labels 100, 90, 80, 70, 60, five different tempos, each within half a BPM of its share; a further Down stays at 60%, a further Up stays at 100%.
- Fine adjustment by pad (Info switches to "Fine steps", then Up and Down move one BPM), by keyboard (Left and Right) and by mouse (− and +). Range for a 100 BPM song: 40 to 130 BPM.
- The step is what is played. Hand-made 100 BPM song, eight snare notes on eight beats, hits placed by my own clock from the tempo shown: at 100% all 8 perfect with hits 600 ms apart; at 60% all 8 perfect at 1000 ms apart and the song 1.667 times as long; at 63 BPM (fine, by pad) all 8 perfect at 952 ms apart.

What fails: hand-made songs slower than 50 BPM. The app accepts 30 to 260 BPM in New chart and in the editor.
- 44 BPM song in 6/8, made with the app's own New chart: steps read "44 · 100%, 40 · 90%, 35 · 80%, 31 · 70%, 30 · 60%". The last is 68% of the song, not 60%.
- 40 BPM song: "40 · 100%, 36 · 90%, 32 · 80%", then "30 BPM · 60%". There is no 70% step, and the step labelled 60% is 75%. A run started there played at 30 BPM (read from the run).
- 45 BPM song: the step labelled 60% is 30 BPM, which is 67%.
- 30 BPM song: reads "30 BPM · 60%" at its own full tempo, also in Perform, and no step moves it.
- Same at all three sizes.

Cause, from the source: tempos are held at 30 BPM or more (src/3-game.js, `tempoRange`), and the label takes the first step that lands on the tempo shown (src/5-screens.js, `pctOf`), so a tempo held at the floor is labelled 60%. The old version had the same 30 BPM floor but showed the true percentage.

Under a narrower reading (built-in and pack songs only) this test would pass. Smaller thing seen: a song with a tempo that is not a whole number (67.5 BPM) gets a 70% step of 48 BPM, 0.75 BPM off, because the song's tempo is rounded before the share is taken.

### 3.4 Every v2 setting exists exactly once in Settings — PASS

Reading used: each setting named in the test is one item in Settings, reachable by pads, found once and only once anywhere in Settings, not also offered on another screen, and it does its job. I also checked the two other v2 settings not in the list (the MIDI device chooser and the setlist name).

What I did: walked all ten sections with pad hits at each size and wrote down every item the focus can land on (46 items), then changed every setting by pads and checked the effect.

Seen:
- Exactly one item each for: Latency, Calibration (Timing); Note speed, Volume strictness, Click (Play); Backing drums, EZdrummer output, Backing volume, Song audio volume, Pad sounds, Pad forwarding to EZdrummer (Sound); Learn all pads, Reset to Roland defaults, Save mapping, Load mapping and 13 Learn items, one per pad row (Kit); Back up and Restore (Backup). Also one Kit chooser and one Setlist name. Same at 1280, 1440 and 1920; every item was fully in view with the one focus mark when reached.
- A loose word search over all 46 labels found no second copy under another name. Home, Library, Ready, Results and Play hold none of these settings (Home has Connect kit; the Library's Sort and Show buttons are new, not v2 settings).
- Changed by pads and confirmed in the app: Note speed 1.0 to 1.3, strictness Normal to Strict, Click off, Backing drums to EZdrummer, output to "Third out" of three, Backing volume 80 to 65, Song audio volume 80 to 95, Pad sounds on, Pad forwarding on, Latency 0 to 17 (big steps then fine steps).
- In a run afterwards: latency 17 and the strict window (18) in use, no click during the song (4 count-in clicks only), backing notes sent as MIDI to "Third out" only, at 65% of the written loudness (76 became 49), a pad hit sounded and was forwarded to "Third out" only.
- Calibration by pads: 16 hits 40 ms late set the latency to 40 ms (41 in another run) and Done returned to Timing.
- Kit mapping by pads: Learn on the Crash 2 row, a hit on note 60, and note 60 was Crash 2 while the old note 57 became unmapped.
- Backup by pad saved drumhero-backup.json holding exactly this browser's stored entries. Restore by pad is refused with a message asking for mouse or keyboard; by file, in a clean browser, it brought back every Settings row.
- Not observed: the effect of Note speed on the moving notes (drawn on a canvas). I confirmed the value only.

### 3.5 All settings survive a reload — FAIL

Reading used: every value a player can set on the Settings screen that changes how the app behaves reads the same and acts the same after the page is reloaded. I did not count the Progress section's "Show" (Charts or Last 20 runs) and its page number, which choose what a report shows.

What I did: changed 17 things by pads (those in 3.4, plus Song preview, Sort, Show, the Kit input, a taught pad note, the Info menu pad, and the setlist name by mouse), wrote down every row of all ten sections from the screen, reloaded, and wrote them down again. Done at 1280 and at 1440.

What survives (rows identical before and after, stored values identical, and the effects in 3.4 were measured after the reload):
- Note speed, Volume strictness, Click, Song preview, Sort, Show, Backing drums, EZdrummer output, Backing volume, Song audio volume, Pad sounds, Pad forwarding, Latency (set by hand and set by calibration), the kit mapping, the menu pads (the Ride worked as Info after the reload), the setlist name.
- A value changed but not yet confirmed with Done (Note speed 1.5) also survived.
- Changes made by mouse and by keyboard survived (Backing volume 85, Pad sounds on, Latency 2, Backing drums EZdrummer).
- Ready's Loop and Mode (one value for all songs) survived.

What does not survive: Settings, Kit, the "Kit" row (which MIDI input is the kit). With two inputs present I chose "Second input"; after the reload the row read "Robot TD-17" and the app was listening to that one again. Seen in all three full runs. The choice is not stored at all (src/1-core.js, `inputId`); on each load the app takes an input whose name looks like a Roland kit, else the first. The old version did not remember it either, but there it was not on a Settings screen. With one MIDI input there is nothing to lose.

Under a narrower reading (only the settings named in 3.4) this test would pass.

One thing I saw that I put down to the test browser, not the app (details under Concerns, item 1): in a few reloads the page came up with every setting at its default.

### 3.6 The last tempo and section used for each song are remembered — PASS

Reading used: for each song separately, the section and tempo last chosen on Ready are shown the next time that song is opened, by any way in, after other songs have been used and after a reload, and a run then uses them. "Used" covers both chosen-then-left and chosen-then-played.

What I did (pads, 1280 by 720): gave four songs four different choices, then came back to each.
- Lesson "Verse into chorus": section Build, 80% (59 BPM), left with Back, never played.
- A pack chart: three steps down then three fine steps down (54 BPM, 67%), played briefly, quit with Esc.
- Hand-made chart: second section, 90% (180 BPM), played to the end. The run used that section (4 notes) and 180 BPM.
- Rudiment 1: five fine steps up (95 BPM, 106%), left with Back.

Seen:
- Each song showed its own section and tempo on arrival through the Library; an untouched song still showed Whole song and 100%.
- Home, Continue showed the last song's values.
- After a reload all four still showed their own values, and a run of the lesson used them (59 BPM, section "Build").
- Playing in Perform (whole song, 74 BPM) did not wipe them: back in Practice the lesson still showed Build and 59 BPM. I read this as correct; a reader who takes "last tempo used" to include a Perform run would expect 100% instead.
- Choosing the pack folder again (Update worship pack) kept the pack chart's tempo.
- Limit of the check: all 50 pack charts have a single section, so section memory could only be shown on lessons and hand-made songs.

## Concerns outside the tests

1. Settings read as defaults after some reloads in my test browser. In one of three full Settings runs, and in 2 of 8 cycles of a shorter loop, the reloaded page had empty storage; on the next reload the old data was back untouched (including values the "empty" page could not have known). The app has no code that removes stored data. A page with no app in it did the same under my request filter (1 swap in 200 reloads, 1 in 100) and never without the filter (0 in 300). It also happened in 5 of 11 reloads of my fullest-screen script (three of the five confirmed as empty storage, the other two not looked into), some without the filter, and I could not find what makes it frequent there. I believe it is the headless browser giving a file page a different storage area, but I could not prove it cannot happen in real Chrome. Worth one check by hand in the real browser: change a setting, reload a dozen times.
2. EZdrummer without a connected kit. With no MIDI connection, setting Backing drums to EZdrummer leaves "EZdrummer output" at "None" with arrows that do nothing, and no hint. The old version asked for MIDI access when EZdrummer or pad forwarding was chosen. After a reload the row also reads "None" until the kit connects.
3. If the stored output is absent when the kit connects, the app picks another output and stores that in its place (src/1-core.js, `refreshOutputs`). Read from the source, not run.
4. Slow songs: besides the wrong label, a song at or under 30 BPM cannot be slowed at all, and one between 30 and 50 BPM cannot reach 60%.
5. A song at 260 BPM cannot be pushed above 100% (the range stops at 260).
6. The tempo is remembered in BPM, not percent. If a song's tempo is edited later, the old BPM is kept (held inside the new range). Read from the source, not run.
7. Settings, Progress, "Show" goes back to Charts after a reload.
8. All 50 pack charts load with one section, so Section offers only "Whole song" for them. For the pack milestone.
9. With Pad forwarding on, menu pad hits are forwarded to the output as well (my Select hit arrived at "Third out").
10. The arrow buttons on Ready carry hover tips ("One BPM slower" and so on). I did not count tip text as words on the screen.
11. My own mistakes, so the logs are not misread: two checks in t_settings.js first reported failures that were errors in my script (it counted my own forwarded hit as a backing note, then read the wrong field); the data was right both times and the corrected run passes. In t_extra.js two "NOTE" lines are my errors (a wrong pad sequence for the menu pads, and expecting "4 times" on a Loop row that correctly reads "Off" in Perform). The t_tempo_mem.js line "three of them a section" fails only because the pack chart has one section.
12. I went well past the 45 minutes, mostly on item 1.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/ . Run from any directory with `node <script>`; one at a time.

- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/lib.js — the harness: stand-in MIDI, outside requests refused, word counter, pad hits.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_sweep.js `<width> <height>` — 3.1, 3.2 and 3.3 over all 140 charts (needs the pack folder in place). Summarise with `node sum.js sweep-<width>.txt` after redirecting the output to that file.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_full.js — 3.2, the fullest Ready screen with a message showing, three sizes. Can stop with "NO SNAPSHOTS" when the browser swaps storage (concern 1); run again.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_ready.js — 3.2, Play focused on every way of arriving (its part A is superseded by t_full.js and reports six failures that are the harness's, explained in 3.2).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_tempo_mem.js — 3.3 real runs and the New chart slow song; 3.6.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_settings.js `<width> <height> [walkonly]` — 3.4 and 3.5.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_extra.js — no kit connected, mouse and keyboard changes, the 40 BPM song's real tempo.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_repro.js, t_repro2.js `<width> <height> <cycles> [noroute]`, t_plain.js, t_plain2.js — the storage question in concern 1.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/t_packinfo.js — pack counts (50 charts, 6 categories, one section each, 73 to 107 BPM).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M3-r1/charts/ — my seven hand-made charts. Saved outputs: sweep-1280.txt, sweep-1440.txt, sweep-1920.txt, ready.txt, settings-1280.txt, settings-1440.txt, settings-1440b.txt, settings-1920.txt, full-run2.txt, full-run3.txt in the same folder.

Nothing under /home/claude/drumhero was changed other than this report. The pack was read in place by the app's folder input only; no pack file or note data was copied into the scratch folder, the scripts or this report.
