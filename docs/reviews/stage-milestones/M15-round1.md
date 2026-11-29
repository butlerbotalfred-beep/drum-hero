VERDICT: PASS

M15 Robustness, round 1. All five frozen tests passed in my own runs. Read the verdict with these limits, each set out below:
- 15.1 rests on three crawls plus three short scripts, not on one unbroken crawl: my own Settings pass re-taught the kit mapping part-way through each crawl, so two states (Results details by pad, Listen) had to be checked separately.
- 15.3: full screen was really toggled, but this environment cannot enlarge a window on full screen, so the change of size was imposed by me.
- A Chrome sound warning that would count against 15.1 cannot appear in this test browser, so it is neither confirmed nor ruled out.
- Deleting a song with storage blocked throws an uncaught error. It does not break 15.4 as worded, but it is a real fault.

- App tested: /home/claude/drumhero/dist/index.html, sha256 7cbc4e6a80f30efb86a507bce4b7fba3a7856db575e45e678e36319c8edb7184 (unchanged at the end; not rebuilt).
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Extra sizes for 15.3 only: 800 by 600, 2560 by 1440, 720 by 1280, 1024 by 500, 640 by 360.
- Browser: Playwright's headless Chromium, opened from the file, every non-file request refused (one was attempted and refused: the YouTube link I chose on purpose).
- One slip against the brief: while checking that this report had been written I listed the first ten file names in the reviews folder (reports of M0, M1 and M10). I opened none of them, none is about M15, and nothing in this report comes from them.
- Hits were MIDI note-on messages (0x99, note, velocity) handed to the handler the app itself attached to a stand-in input after its own "Connect kit" button was clicked. I counted them in my own stand-in (9,356 delivered in the long run) and the app scored them (1,280 of 1,280 perfect per run).

## 15.1 A crawl of every screen plus 10 full songs produces no console errors or warnings: PASS

Reading used: "console" is everything Chromium reports as an error or warning (console messages of any type other than log, info and debug, uncaught page errors including unhandled promise rejections, and the browser's own Log entries at warning or error level, read through a CDP session). "Every screen" is the six screens plus all twelve Settings sections, the three Library levels, the pause menu and the Info panels. A full song is a whole-song run played to Results and logged as whole.

What I did, at 1280 by 720, driven by pads unless noted. The crawl at this size is two runs of crawl.js, not one: the first did Home and both Library passes and then stopped on a fault in my own script; the second did everything else. Each step of both runs recorded the console messages since the step before (60 of 60 steps empty in the first run).
- Home: all five items, wrap-around, non-menu pads, Info shortcut.
- Library, twice (built-in charts only, then with the 50-chart worship pack, an imported MIDI file with a long title and a song made in the builder): every heading, every category, every song row focused, the Info panel of every category and of the first and last song of every category with every line walked, one preview left to start, Sort and Show switched by mouse.
- Settings: all twelve sections (Play, Library, Sound, Timing, Kit, Menu pads, My songs, Setlist, Progress, Backup, Path, History), each row selected by pad and adjusted where it adjusts; Kit Learn ("Hit it now…"), the song builder (opened, edited, saved), path tiers and their chart lists. Waiting for a menu pad (each Menu pads row, cancelled with Back) and a calibration run started by pad were confirmed in a separate short script (extras2.js), because the crawl did not record which state each row had reached.
- Ready: Section, Tempo (with fine steps) and Loop adjusted by pad, Mode switched. Not reached in the crawl itself, and done in separate short scripts with the same console capture: Slower, Results details and a tutorial link chosen by pad (extras.js); Listen (extras2.js: the readout said "Listen", the star meter was hidden, 148 sounds started, then the normal run followed and scored 64 of 64). All clean.
- Play: count-in, pause by Space ("Paused Resume Restart Slower Quit"), the pause actions walked by pad and one selected twice (the song went on each time; the tempo did not change, so it was not Slower, which was done in extras.js: 90 to 85 BPM), kit unplugged mid-song ("Kit unplugged. Plug it in again."), plugged back, resumed by pad, quit with the pause button and the Back pad.
- 13 full songs, all logged as whole runs: Basic 3/4, Basic 6/8, Slow 12/8 ballad (Perform, set from script), Verse into chorus (no hits at all: 154 misses, Practice action offered), Verse pocket, 40. Triple Ratamacue (backing set to EZdrummer), the imported song, the 36-bar built song (473 notes), a pack fill in its five-bar setting, a pack build looped twice with the tempo ladder switched on, a pack tom groove with pad sounds and pad forwarding switched on, Four on the floor (flat highway, reduced effects, click off), Snare 8th-note build (every other note left out, 50%). For these I switched the settings on and watched the console; I did not check that each setting had its effect (for example that notes reached the MIDI output). After each: Results buttons walked, then Retry, Back or Next in turn.
- Home again: Setlist tile, Warm-up (Ready showed "Warm-up 1 of 3").
- At 1440 by 800 and 1920 by 1080: the same crawl with the pack (the first, pack-less Library pass left out) and 4 full songs each.

Observed: 0 errors, 0 warnings, 0 page errors, 0 browser log entries at all three sizes (the app printed nothing to the console at all). 21 full songs in total. The 30-minute run of 15.2, the no-MIDI runs and the four storage-blocked runs were also silent.

Limits of my crawl, stated plainly:
- I selected every Settings row by pad but did not exercise every nested state (the chart editor's note grid, a setlist with songs in it, Restore from a file).
- My Settings, Kit pass sent a hi-hat hit while each row was being taught, which re-taught the kit: Crash 1 ended on note 42 and note 49 mapped to nothing (replayed and confirmed in extras3.js). So in all three crawls everything after Settings ran on that altered mapping, and the Info pad was dead: Results "Details" never opened in any crawl (0 of 21 songs) and the crawl's Listen step never ran. Both were then done on a clean mapping in extras.js and extras2.js, where they worked and were silent. The songs still scored because my player sends whatever note the mapping holds.
- So 15.1 rests on the crawls plus those short scripts, not on one unbroken crawl.

## 15.2 After 30 minutes in loop mode, memory has grown under 20 MB and frame times have not drifted: PASS

Reading used: loop mode as a player can reach it. The Ready screen offers at most "8 times", so I played "Ballad with 16th-note hi-hat" (the busiest groove, 160 notes a pass) whole song, Loop 8 times, at its own tempo with built-in backing drums and the click on, reached and started by pad hits after one mouse click to let sound start, and pressed Retry by pad on Results each time, for 30 minutes of real time. One run, no other browser or test beside it; during it I read source files and wrote the other scripts, which is light work but not nothing. Memory is the JS heap after two forced collections (CDP HeapProfiler.collectGarbage, Runtime.getHeapUsage); frame times are the gaps between my own requestAnimationFrame calls, kept only while a song was playing; I also timed the work done inside every animation-frame callback. "Not drifted": the last minutes read the same as the first within 1 ms at the median and the 95th and 99th percentiles, and the count of long frames does not rise.

Numbers:
- 8 runs started, 7 finished, each 1,280 of 1,280 perfect, 5 stars; the app was in pass 3 of run 8 at 30:00. 14,017 Web Audio sources started (my own count), audio context running.
- JS heap after collection: Home before starting 2.56 MB; minute 1: 3.45; 5: 3.93; 10: 4.03; 15: 4.12; 20: 4.19; 25: 3.95; 30: 4.01 MB. Growth from minute 1 to minute 30: 0.56 MB (1.45 MB from the idle Home screen). DOM nodes 865 to 966, event listeners 139 to 147 (flat from minute 5).
- Whole browser (all Chromium processes, resident memory): 504.3 MB at minute 1, 514.8 MB at minute 30: 10.5 MB.
- Frame gaps while playing, minute 1 against minute 30: median 16.7 and 16.7 ms, 95th 16.7 and 16.8, 99th 16.8 and 16.8, mean 16.671 and 16.666. Every one of the 30 minutes had median 16.7 and 99th percentile 16.8. Frames over 20 ms: 6 in minutes 1 to 10, 7 in minutes 11 to 20, 2 in minutes 21 to 30; the single worst gap was 100 ms once (minute 28).
- Work inside the frame callbacks: mean 0.236 ms in minute 1, 0.243 ms in minute 30 (range over the run 0.19 to 0.25), 99th percentile 0.8 falling to 0.6 ms.
- No console message.

What this does not show: the builder's own check sets a loop count in the hundreds from script, which a player cannot do; I did not run that shape (the brief allowed one run). In the source the per-run effect list is capped at 20,000 and the frame list at 40,000. The headless browser paints at a fixed 60 Hz and its drawing is cheap, so this measures the app's own work, not a real GPU.

## 15.3 Resizing the window or toggling full screen mid-song leaves the layout correct: PASS

Reading used: "correct" means the same as if the song had been started at the new size: the canvas fills the window with one canvas pixel per screen pixel (I tested at a pixel ratio of 1 only, not on a high-density screen), the board is drawn to the new size, the numbers strip, pause button, lane names, count number and pause menu sit where a fresh start at that size puts them (within 1 px), there is no scrollbar or overflow, and the song carries on unpaused with no hit lost. Tested while playing, while paused and during a count-in, in a looped run (pass readout showing), with a perfect-playing MIDI robot.

Resize (resize.js, resize2.js):
- All six moves between the three sizes, each in its own browser. In every one: window, #play, canvas CSS size, canvas pixel size and the app's own W and H matched the reference; pause button, star meter, multiplier meter, the pause panel, its line and its four buttons, the eight lane names (count-in) and the count number matched the reference within 1 px; score, streak, multiplier, pass readout and section name were on the same line at the same height; no scroll. The song kept playing across the resize: about 118 frames and 7 more notes judged in the next 2 seconds, 0 misses. Resizing away and back while paused, and during the count-in after a resume, gave the same.
- Pixel check: the paused board after a mid-song resize, redrawn for the same song moment, against a browser started at the target size: 18 to 26 pixels differ out of 0.9 to 2.1 million (0.0013 to 0.002%), and the ones that differ clearly (8 to 22 of them) all lie in one 10 by 2 pixel spot at the same relative place in every pair, where the screenshot shows the marker of the narrow vertical meter at the right. I take that to be run state my two runs did not share (the reference had played 1.5 s, the test 7 s); I did not prove it. Everything else, the whole highway included, is the same pixel for pixel.
- Menu screens after a resize (Ready, Home, Library on a song, Settings Kit, Settings Play): one focus mark, in view, nothing outside the window, no scroll, for all six moves; on the four other than Ready every item was also in the same place as a fresh drawing at that size (Ready was not compared with a fresh drawing).
- My first comparison flagged every move; all were faults of my check, not the app (a browser warning caused by my own canvas read-back, a left-edge measure that moves with the notes, and a section name that is rightly present in a count-in after a resume but not in the first one). I replaced it with the pixel check above.
- Extra sizes from 1280 by 720: 800 by 600, 2560 by 1440, 720 by 1280 (upright), 1024 by 500: Play and menus correct. 640 by 360: Play correct; see concerns for the menus.

Full screen (full2.js, and resize.js full under Xvfb):
- W pressed as a real key during play: document.fullscreenElement became set, prefs.full true, the song did not pause, no miss. W while paused: left full screen, still paused. W during the count-in after a resume, W again while playing, and the browser itself leaving full screen (document.exitFullscreen): layout measures matched the reference each time, song never interrupted, prefs.full followed the window. In that run the window did not change size (next point), so it shows that the toggle disturbs nothing, not that a new size is handled.
- In this environment neither the headless browser nor a headed one under Xvfb (no window manager) enlarges the window on full screen (inner size stayed 1280 by 720, and 1280 by 713 headed). So I made the page the new size at the moment of the toggle with a device-metrics override: 1280 by 720 to 1920 by 1080 on W, back to 1280 by 720 on W while paused, to 1920 by 1080 again while playing, then 1440 by 800 as the browser left full screen. Each time canvas pixels, CSS size and the app's W and H equalled the window, the pause button was in view, no scroll, notes kept being judged (12, 16, 16 paused, 25, 29) with 0 misses. This run measured the canvas, the pause button and scrolling only, not the lane names or the pause menu. I looked at two screenshots (one playing after the toggle, one paused after a resize): board, strip and pause menu looked right.
- No console message in any of this.

## 15.4 With browser storage blocked, the game still plays and warns once: PASS

Reading used: storage blocked before any app code, localStorage and IndexedDB both. "Still plays": the app loads without error, a full song can be played and scored, and what was earned shows for the rest of the session. "Warns once": the storage warning appears exactly one time in a page's life, however long the session and whatever is done. I watched the message strip myself (an observer added before the app's code, recording every text it showed).

Four ways (storage.js), each a separate browser at 1280 by 720:
1. getters: reading window.localStorage, sessionStorage or indexedDB throws SecurityError (what Chrome does with site data blocked).
2. methods: the objects exist; every Storage method and indexedDB.open throw SecurityError.
3. quota: reads work, setItem throws QuotaExceededError, indexedDB.open fails asynchronously (a full disk).
4. missing: localStorage and indexedDB are undefined.
A fifth way, Chrome's own "block site data" content setting written into a profile, did not take effect for a page opened from a file in this browser (storage still worked), so it is not counted.

Observed, the same in all four:
- The page loaded with no error. 60 to 72 ms after load the strip read "Storage is blocked in this browser: nothing will be saved." on Home, one visual line (36 px high), gone by 11 seconds.
- It was shown once. Over the following minute (two full songs, Retry, Library, Home, all twelve Settings sections, a backup attempt, an import, an attach attempt) it did not come back.
- A full rudiment by MIDI pads: 100%, 5 stars, 19,900, "New best"; my count of Web Audio sources rose to 148 with the context running. Retry started. The Library row then read "1. Single Stroke Roll ★★★★★" and Home "★5": the session keeps its results in memory. A MIDI import worked and the imported song played to 100%.
- No console error or warning in these four runs.
- Asking for a backup answers "Storage is blocked in this browser, so there is nothing to back up." (ways 1, 2 and 4; way 3 can still read, so it downloads the file). I do not count this as a second warning: it is the answer to a button the player pressed, with different words. A reader who counts any mention of blocked storage would count it.

Related findings are under concerns (deleting a song throws; a recording cannot be attached).

## 15.5 In a browser without Web MIDI, the game shows one line saying so and still runs from the keyboard: PASS

Reading used: navigator.requestMIDIAccess removed before the page loads ('requestMIDIAccess' in navigator was false, checked). "One line": one message, shown once, on one visual line. "Runs from the keyboard": menus, a full scored song, pause and quit using real key presses only, no MIDI and no mouse.

Observed (nomidi.js, 1280 by 720, and again at 1440 by 800 with storage blocked as well):
- 61 ms after load the strip read "This browser has no MIDI. The keyboard still plays." on Home: one visual line (36 px; 40 px at 1440 wide with a 23.4 px line), shown once in the session. Home read "No kit / Connect kit". Clicking Connect kit answered "MIDI needs Chrome or Edge."
- All thirteen pad keys produced the right hit (my own listener on the app's hit event): f snare, b kick, j hi-hat, h pedal, g tom 1, k tom 2, l tom 3, r crash 1, u crash 2, o ride, d cross-stick, i open hi-hat, p bell; z held gave velocity 38, Shift gave 118.
- Keyboard only: Arrow down and Enter from Home into the Library, to Rudiments, a category, "1. Single Stroke Roll"; ? opened its Info panel, Escape closed it; Enter to Ready; arrows over the choices; Enter to play. I played the 64 notes with real key presses timed from Node: 64 perfect, 0 missed, 100%, 5 stars, 19,900. Web Audio sources started went from 0 to 148 during the song (context running), so it sounds. Enter on Retry started again; Space paused ("Paused Resume Restart Slower Quit"), arrow keys pressed, Space resumed, Escape twice quit to Ready, Backspace went back to the Library, where the row now showed five stars.
- Settings by keyboard: all twelve sections opened and walked, rows in Sound and Kit selected; "MIDI needs Chrome or Edge." appeared from the Sound section on (I did not record which row raised it). A song started with backing set to EZdrummer and pad forwarding set on from script, with no MIDI, ran without error.
- With storage blocked too: the storage line at 71 ms, the MIDI line at 9.27 s, one after the other, each once; the keyboard song again 64 of 64.
- No console error or warning.

## Concerns outside the tests

1. Deleting one of your own songs while storage is blocked throws an uncaught error. deleteChart calls idbDel without catching its failure; with IndexedDB blocked I saw "Uncaught (in promise): The operation is insecure." (way 1) and "Internal error opening backing store" (way 3). The song is removed and the game goes on, so 15.4 as worded still holds, but it is a console error in a storage-blocked session and contradicts the README's "every read and write ... is inside try/catch". One-line fix (catch on that call).
2. Chrome's sound warning cannot be seen in this test browser. A pad hit on a menu before any click or key press makes the app create its AudioContext (soundCheck and ensureAudio). Desktop Chrome then prints the console warning "The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture". Here the headless browser let audio run with no gesture even without the autoplay flag (the context read "running" before any click), so I could neither confirm nor rule this out. In a real Chrome, a kit that reconnects by itself and is played before the first click would probably put one warning in the console, which would matter for 15.1. Worth one manual look in desktop Chrome.
3. Full screen could not enlarge the window here (see 15.3). The toggle itself was real; the change of size was imposed by me. A look on a real screen is still worth having.
4. With storage blocked a recording cannot be attached to a song: "Could not store that audio file: The operation is insecure." (in way 4 the text is the raw "Cannot read properties of undefined (reading 'open')"). The README says everything is kept in memory for the session; recordings are not.
5. The storage warning is easy to miss. It shows for 9 seconds on Home only. Any other message replaces it, leaving Home removes it, and nothing in Settings says storage is blocked until Backup is pressed. A player who starts a song within 9 seconds may never read it and will lose a session's progress without knowing.
6. 15.2 was run as a player can reach it (8 passes, Retry). A single run of several hundred passes, which only a script can set, was not run by me.
7. At 640 by 360, well under the three sizes, some items on Ready (2), the Library (2) and Settings Kit (13) lie partly outside the window. Not a test size.
8. A tutorial link chosen by pad opens a new tab at once (window.open to www.youtube.com; refused by my test browser, no message shown, no error). That is as the README says; noted because it is the one thing in the app that reaches outside.
9. The README (Stage 2) still says Results details open with Crash 1 or `i`. `i` is now the open hi-hat key and does not open details; `?` does.
10. Chrome's own content setting for blocking site data could not be made to act on a file page in this browser, so 15.4 rests on four injected ways of blocking, not on the real setting.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M15-r1/ (run from that folder; results are the .jsonl files beside them):
- lib.js, spy.js: harness (stand-in MIDI input, auto player, refusal of outside requests, console and browser-log capture, audio, frame and message-strip observers, storage blocks).
- crawl.js: 15.1. `node crawl.js 1280 720 full` (first run, kept as crawl-1280x720.attempt1.jsonl), then `SKIPLIB1=1 SKIPLIB2=1 node crawl.js 1280 720 full`; `SKIPLIB1=1 node crawl.js 1440 800 few`; `SKIPLIB1=1 node crawl.js 1920 1080 few`. Reads the worship pack in place; writes names and counts only.
- extras.js: Slower, Results details, a link by pad, delete with storage blocked. `node extras.js` (its Listen step did not run: the song was already playing)
- extras2.js: Listen, calibration by pad, the Menu pads rows. `node extras2.js`
- extras3.js: replay of my crawl's Kit pass, showing it re-taught the mapping. `node extras3.js`
- loop30.js: 15.2. `node loop30.js 30 loop30.jsonl` (31 minutes, run alone).
- resize.js, resize2.js, pxdiff.js, full2.js: 15.3. `node resize.js resize`; `node resize2.js` then `node pxdiff.js`; `node full2.js`; `xvfb-run -a -s "-screen 0 1920x1080x24" node resize.js full`.
- storage.js: 15.4. `node storage.js getters|methods|quota|missing|chrome`
- nomidi.js: 15.5. `node nomidi.js 1280 720`; `node nomidi.js 1440 800 both`
No browser profile folder is left behind, and no pack file or note data was copied.
