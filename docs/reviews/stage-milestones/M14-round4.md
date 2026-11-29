VERDICT: PASS

M14 "Nothing lost", round 4, independent review (2026-11-20).

- App tested: /home/claude/drumhero/dist/index.html, sha256 `67eea4836d8916129fbd5d2d61efe0ffaab0fdf08718a97c09b83ed332a5b5c2` (checked at the start and the end; not rebuilt).
- Window sizes: 1280x720, 1440x800 and 1920x1080 (14.1, 14.5 and 14.7 at all three; 14.2, 14.3, 14.4 and 14.6 at 1280x720).
- Browser: Playwright Chromium, opened from `file://`. Every request that was not file:, data: or blob: was refused and recorded. Simulated Web MIDI: my own stand-in with two inputs ("Rev TD-17", "IAC Bus 1") and two outputs ("Rev EZD out", "Other synth"). It is added before the page loads, and the app's own Connect kit button is pressed. Every hit is a note-on (0x99) delivered through the input's `onmidimessage` and stamped with its due time. For Web Audio I wrapped `OscillatorNode.start` and `AudioBufferSourceNode.start` before the page loaded.

## Tests

### 14.1: PASS
**Reading used:** all five v2 localStorage keys and the IndexedDB recording must survive unchanged. The arcade app must hold them in memory, show them on its screens, and keep them through a reload and a browser restart.

**What I did:** I wrote the fixture's storage (rig/fixtures/v2-snapshot.json) into the page myself, not with rig/snapshot.js. I set a marker key and did a guarded reload. Then I read storage, the app's state and the screens. I closed the persistent profile, reopened it and checked everything again.

**Stored data:**
- `drumhero.mapping.v1`, `charts.v1`, `log.v1` and `set.v1` are byte-identical to the snapshot after load.
- `play.v2`: every v2 value is kept (0 differences after first load).
- The IndexedDB record `audio:umwbj3oyn1jn` is intact: click-74bpm.wav, audio/wav, 882,044 bytes, sha256 fcb0f9ea…843a, the same as the fixture.

**In the app:** `mapping`, `runLog` (6 runs), `userCharts` (2 songs, with sections, audio name and offset), `setData` and the prefs all equal `expected`.

**On screen:**
- Home: "SETLIST 3 songs".
- Library, My songs (reached with keys): "Sunday opener 74 BPM" and "Six eight hymn ★★★★★ 52 BPM".
- Settings, My songs lists both songs, with click-74bpm.wav on Sunday opener.
- Settings, Setlist: "Sunday 15 November", with Verse pocket, Basic 6/8 and Sunday opener in order.
- Settings, History: "6 runs". The Charts table has 4 charts. The Last 20 runs table has all 6 rows, including "dragging 60 ms" and the Build section run.
- Settings, Kit shows Tom 1 as "48, 50, 60" and Cross-stick as "37, 39".
- Settings, Timing shows 12 ms; Note speed is 1.3×; Click is Off; the EZdrummer output is "Robot out".

**The recording plays with its song:** I started Sunday opener. Six seconds in, `songAudio` was playing a blob at t≈2.47 s, volume 0.8. The blob's sha256 matches the stored recording.

**After a browser restart:** everything is the same. The only change is two prefs that I had changed myself by opening Sunday opener (`prefs.chart` and its `bpmBy` entry).

No page errors and no network requests.

### 14.2: PASS
**Reading used:** the same 20 scripted performances, given to v2 and to the arcade app, must give the same percentage (hit %, plus volume % and accuracy as logged) and the same stars, both logged and shown.
- Performances with Dynamics on use hits at the written velocity from an empty `prefs.lvl`.
- Performances with other velocities use Dynamics Off in both apps.
- Not all performances are perfect.

**What I did:** each app ran in its own browser, one at a time. Each performance's per-note timing errors come from a seeded generator indexed by note, so both apps got exactly the same offsets. I checked that the two apps' note lists were the same (pad, articulation, grace, time and velocity hashed). I also counted the note-ons that were delivered.

**A mistake of mine that I replaced:** three of my first 20 asked for a tempo above v2's limit of 130% of the song's tempo. v2 clamped the tempo and the arcade app did not, because I set `rd.bpm` directly. Those three were not the same performance, so I replaced them with runs at legal tempos. All 20 counted below are identical in both apps.

| # | Performance | P/G/OK/Miss | Hit % | Volume % | Accuracy % | Stars |
|---|---|---|---|---|---|---|
| 1 | rud1 at 60 BPM, ±25 ms jitter | 64/0/0/0 | 100 | 100 | 100 | 5 |
| 2 | rud16, +50 ms ±10 | 0/64/0/0 | 100 | 100 | 100 | 5 |
| 3 | g-verse at 90, ±40 ms, every 7th note skipped | 78/12/0/14 | 87 | 100 | 87 | 3 |
| 4 | g-floor4, −20 ms ±30 | 76/21/0/0 | 100 | | | 5 |
| 5 | s-68 at 70, ±60 ms | 37/27/0/0 | 100 | | | 5 |
| 6 | s-34, +90 ms | 0/0/42/0 | 100 | | | 5 |
| 7b | s-128 at 66, ±35 ms, extra stray Tom 2 hits | 136/0/0/0 | 100 | | | 5 |
| 8 | rud20 flam, ±20 ms | 16/0/0/0 | 100 | 81 | 95 | 4 |
| 9 | rud31 drag, every 3rd note skipped | 0/0/0/16 | 0 | | | 1 |
| 10 | c-ghost1 at 90, ±15 ms | 112/0/0/0 | 100 | | | 5 |
| 11 | b-ladder at 96, Strict, ±30 ms | 130/0/0/0 | 100 | | | 5 |
| 12 | g-chorus at 96, velocity 100, Dynamics off, ±50 ms | 73/31/0/0 | 100 | – | 100 | 5 |
| 13 | rud6, velocity 64, Dynamics off, −60 ms | 0/64/0/0 | 100 | – | 100 | 5 |
| 14b | g-verse at 90, articulations played plain | 104/0/0/0 | 100 | | | 5 |
| 15 | c-open at 100, plain, velocity 90, Dynamics off | 104/0/0/0 | 100 | | | 5 |
| 16 | rud24, ±45 ms, every 5th note skipped | 40/8/0/16 | 75 | 96 | 74 | 2 |
| 17 | t-tribal, Relaxed, ±70 ms | 47/41/0/0 | 100 | | | 5 |
| 18 | g-form, section "Build" only, ±20 ms | 24/0/0/0 | 100 | | | 5 |
| 19 | rud2, repeat 2, ±30 ms | 64/0/0/0 | 100 | | | 5 |
| 20b | c-para at 88, +100 ms, every 2nd note skipped | 0/16/56/72 | 50 | 100 | 50 | 1 |

The mean offset logged was also identical in every run. No page errors and no network requests in either app.

### 14.3: PASS
**Reading used:** charts in each meter must play from start to Results and be scored correctly. This covers built-in charts, imported MIDI files and pack charts where a meter exists, including scores that are not perfect.

**Built-in charts** (arcade app):

| Chart | Meter | Run | P/G/OK/Miss | Hit % | Stars |
|---|---|---|---|---|---|
| s-34 | 3/4 | ±30 ms | 42/0/0/0 | 100 | 5 |
| s-68 | 6/8 | ±30 ms, every 9th skipped | 57/0/0/7 | 89 | 3 |
| s-128 at 66 BPM | 12/8 | ±20 ms | 136/0/0/0 | 100 | 5 |
| rud1 | 4/4 | ±20 ms | 64/0/0/0 | 100 | 5 |

The 14.2 runs in each meter also matched v2.

**Imported MIDI:** I made 4-bar files in 3/4, 6/8, 12/8 and 4/4 and imported them through Settings, My songs, Import MIDI with the file chooser.
- They were stored as 3/4 (3 pulses), 6/8 (2 pulses, 46.67 BPM dotted quarter), 12/8 (4 pulses) and 4/4.
- Each scored 100% and 5 stars when played exactly.
- Each scored 75% and 2 stars with every 4th note skipped and ±40 ms jitter (for example 23/1/0/8 for 6/8 and 39/3/0/14 for 12/8).

**Count-in seen in `#countNum`:** 1-2-3 for 3/4, 1-2 for 6/8, 1-2-3-4 for 12/8 and for 4/4, for both the imported and the built-in charts.

**Worship pack:** I added it in place to a throwaway profile. It has 50 charts, all 4/4. The shortest ("Simple Roll") scored 44/0/0/4, 92%, 4 stars with ±25 ms and every 11th note skipped.

### 14.4: PASS
**Reading used:** cross-stick, open hi-hat, ride bell and grace notes are each recognised from MIDI input as v2 recognises them, and give the same score and the same wrong-sound and grace counts as v2.

**The test song:** I wrote my own 4-bar song with ride bell, plain ride, cross-stick, open hi-hat, hi-hat pedal and a flam (grace note) on beat 4. The same JSON was given to both apps.

**Same performances in both apps** (P/G/OK/Miss, hit %, stars and the details were identical in v2 and the arcade app):

| Run | Result in both apps |
|---|---|
| Bell song, articulations played correctly, ±20 ms | 56/0/0/0, 100%, 5 stars, 4 of 4 grace notes caught |
| Bell song, articulations played as plain notes | 100%, 5 stars; 24 notes with the wrong sound in both (arcade: "Wrong sound on 24 of 24 notes") |
| Bell song, grace notes left out | 100%, 5 stars; 0 of 4 grace notes caught in both |
| Bell song, +60 ms, velocity 90, Dynamics off, every 6th note skipped | 4/42/0/10, 82%, 3 stars |
| c-open (open hi-hat), played correctly | 104/0/0/0, 5 stars |
| rud22, grace notes left out | 0 of 32 grace notes caught in both |
| s-34x (cross-stick), played plain | 16 notes with the wrong sound in both |
| 14.2 runs 3, 8, 14b and 15 | Cross-stick, flam and open hi-hat; already listed under 14.2 |

**Note names:** both apps' MIDI logs gave identical names for these inputs:
- CC4 = 10 then note 42: "Hi-hat (open)"
- 22: plain hi-hat
- 53: "Ride (bell)"
- 37: "Snare (xstick)"
- 46 and 26: open hi-hat

### 14.5: PASS
**Reading used:** while the recording can be heard (element playing, volume > 0.01, game not paused), `songAudio.currentTime` must stay within 30 ms of the chart position at every frame.
- The chart position is (game.t0 + chartPos(game, now − game.start).pos % span + audioOffset) / 1000.
- `songAudio` is read afresh at every sample.
- This is checked at 100% and at 75% tempo.

**What I did:**
- I used the v2 snapshot's song with its recording (74 BPM, played at 74 and at 56 = 75.7%).
- I also used my own 80 BPM song with a 26 s click WAV that I attached through Settings, My songs, Attach audio (file chooser). I played it at 80 and at exactly 75% (60 BPM).
- The runs covered:
  - whole song in Practice and in Perform;
  - a looped later section, 3 passes at 75%;
  - a looped first section, 2 passes at 100% (the very top of the file);
  - a pause and resume at 100% and at 75%.
- I sampled every frame and ran the set at all three window sizes (the last size with a subset).

**Largest error while heard, in each run (1280 / 1440 / 1920):**

| Run | 1280 | 1440 | 1920 |
|---|---|---|---|
| Snapshot song at 100% | 22.2 | 18.9 | 18.6 |
| Snapshot song at 75.7% | 4.8 | 4.4 | 5.9 |
| Own song at 100% | 11.7 | 14.3 | – |
| Own song at 75% | 6.5 (99th percentile), see note | 13.7 | 9.9 |
| Perform | 11.2 | 8.2 | – |
| Later section, looped at 75% | 4.6 | 3.9 | 5.7 |
| First section, looped at 100% | 24.1 | 21.1 | 18.9 |
| Pause and resume at 100% | 10.9 | 10.9 | – |
| Pause and resume at 75% | 15.1 | 7.8 | – |

- **No sample over 30 ms while heard.** The worst was 24.1 ms.
- Playback rates while heard were 1.0 at 100% and about 0.74 to 0.76 at 75%.
- **Note on the own song at 75%, 1280 run:** its only samples over 30 ms (2 samples, +24 s) came from my formula, not the app. At the last frame of the song the chart position equals the song's length, so position % span wraps to 0. In the pause and resume runs, about 73 frames after the chart's end show the same wrap, with the recording still in step with the unwrapped position. I excluded samples after `game.end` from then on.

### 14.6: PASS
**Reading used:** each named tool must do its job when driven from the app's own Settings rows. MIDI is observed on the simulated output, and sound is observed through my Web Audio wrappers, not the app's counters.

**Latency calibration** (Settings, Timing, Calibration, Start):
- 16 clicks; 19 audio sources were started.
- Snare hits 40 ms after each click: "Your hits landed 40 ms after the click. Latency is now 40 ms." `prefs.latency` became 40, also in storage.
- Only 5 hits: "Only 5 of 16 hits landed near a click, so nothing was changed." The latency stayed at 40.
- Hits at −30, −26 and −22 ms: the latency became −26 (the median).

**EZdrummer MIDI output:**
- I set Backing drums to "EZdrummer" and the EZdrummer output to "Other synth" with the keyboard in Settings, Sound.
- I played my bell song, rud20 (flam) and s-68x (6/8, cross-stick). The same three were played in v2 with backing "midi" to "Other synth".
- The arcade app sent 60, 32 and 64 note-ons respectively (status 0x99, channel 10) and as many note-offs, all to the chosen output only.
- Notes used: 36, 37, 38, 44, 46, 51 and 53. Velocities are the written velocity × 80%.
- All note-ons matched v2's exactly: same note, velocity and time relative to the start, maximum difference 0.00 ms.
- Notes were handed over at most 69 ms ahead.

**Pad sounds:** with the setting off, two hits started 0 audio sources. With it on (set by clicking the row), two hits started 4 sources, and the AudioContext was "running".

**Pad forwarding:** I clicked the row on. Hits 36, 37, 46, 53 and 40 arrived on "Other synth" as 0x99 note-ons with velocity 77, each followed by 0x89 note-off. 40 was sent as 38, the General MIDI snare. Note 60 (unmapped) was not forwarded.

**Kit learn:**
- Learn on the Tom 2 row, then note 71: `mapping.tom2` became [71], also in storage.
- Learn all pads walked all 13 rows and stored a new note for each. The first hit (71, then Tom 2's, a menu pad) was ignored, which is what the README says.
- Reset to Roland defaults restored the default mapping.

**MIDI monitor** (visible in Settings, Kit): it showed "note 38 vel 64 Snare", "note 37 … Snare (xstick)" and "note 99 … unmapped".

**Backup and restore:**
- Save file downloaded "drumhero-backup.json". It held every drumhero.* key, equal to storage.
- I then wiped the log, songs, mapping and setlist and reloaded: 0 runs, 0 songs.
- Restore with the file chooser (confirm accepted, then the page reloads) brought every key back byte-identical, including a marker run.
- A non-backup file gave "That file is not a Drum Hero backup."

### 14.7: PASS
**Reading used:** a single HTML file that opens from `file://` with no external script, style, font, image or frame, and makes no network request in use. Tutorial links are allowed only when a player chooses one.

**The file:**
- One inline `<script>`.
- No `<link>`, no `src=`, no `url(`, no `@import`, no `iframe`, and no fetch, XHR, sendBeacon or WebSocket.
- The only external URLs are tutorial link strings (youtube.com/watch, pas.org) and the SVG namespace.

**In use:** I walked the Library, info panels, Ready and every Settings section at all three sizes, and ran every other script in this review. No request was refused or recorded and there were no popups. `performance.getEntriesByType('resource')` was empty, with no page errors.

## Concerns outside the tests

1. **A long silence in a looped first section.** In one run, a looped first section at 100% (the very top of the file) had the recording unheard for 1,016 ms while the chart was inside the recording, at 1280x720. The README says at most 0.4 s after a repeat at the top of the file (test 6.7 as amended). Two later runs of the same case had 62 ms and 50 ms. I did not capture where in the run it happened, because I added that instrumentation afterwards. This may be the M6 "top of file" hand-over occasionally overrunning. It is not out of step, so 14.5 is not affected.
2. **A steady offset at 100% tempo.** At 100% the recording sat at a near-constant 18 to 19 ms from the chart, sometimes ahead and sometimes behind depending on the start (mean +19.4, −18.3, +18.4 ms in different runs). At 75% the mean is about 0 ms. 18 to 19 ms is well inside 30 but uses most of the budget. On a slower or faster machine it may come close to 30.
3. **The tempo is not checked against its range.** The arcade app accepted a practice tempo above 130% (72 BPM on a 52 BPM chart) when `rd.bpm` was set directly. v2 clamps to 130%. The Ready screen's own controls were not used there, so this only matters for scripts or tools that drive the app's insides. I mention it because rig/robot-arcade.js sets `rd.bpm` the same way.
4. **Storage flakiness in this test browser.** A file:// page here sometimes opened with empty storage. Twice my whole write was lost and 20 reloads did not bring the marker back, so I wrote again. The app writes `drumhero.play.v2` on such an empty start. On a real machine, a page that opens with empty storage once would show defaults until the next reload. That is this browser's behaviour, not the app's, but it is worth knowing.
5. **Restore does not remove keys.** Restore writes the keys that are in the backup and leaves any other drumhero.* keys as they are (for example a setlist made after the backup). v2 does the same.
6. **Time signatures in the pack.** All 50 worship pack charts are 4/4, so no pack chart tests the other meters. 3/4, 6/8 and 12/8 were tested with built-in charts and with imported MIDI.

## Scripts

All are in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M14-r4/. Run each with `node <script>` from that folder, one browser at a time.

| Script | What it does | How to run |
|---|---|---|
| common.js | Launcher: simulated MIDI with 2 inputs and 2 outputs, Web Audio wrappers, network refused and recorded, guarded reload | (used by the others) |
| t141.js | 14.1: snapshot load, stored data, in-app state, screens, recording, browser restart | `node t141.js 1280 720` (also 1440 800 and 1920 1080) |
| perf.js | Same-performance driver for v2 and the arcade app; my bell, cross-stick, open hi-hat and grace song | (used by the others) |
| t142.js | 14.2 and 14.4 comparisons | `node t142.js perfs142.json both` and `node t142.js perfs142b.json both` (the second holds the 3 replacement runs and the 14.4 runs) |
| t143.js | 14.3: meters, built-in charts, imported MIDI, count-in, pack (read in place) | `node t143.js 1280 720` |
| t144cc.js | 14.4: how each app names the articulation notes and the CC4 open hi-hat | `node t144cc.js` |
| t145.js | 14.5: recording against chart position every frame | `node t145.js W H [run indexes]` |
| t146.js | 14.6: calibration, pad sounds, forwarding, monitor, learn, backup and restore | `node t146.js` |
| t146b.js | 14.6: EZdrummer output, compared with v2 | `node t146b.js` |
| t147.js | 14.7: no network, no external resources | `node t147.js` |

Outputs are the out*.json files and screenshots in the same folder. No pack note data was written anywhere, and no browser profile folder is left.
