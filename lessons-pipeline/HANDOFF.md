# Lesson to Drum Hero chart: handoff

Built on Dorcas's Mac mini on 2026-11-22. This bundle moves it to the Mac Studio (/Users/AlfredOS/Drum Hero).

## Contents
- `lesson2chart.py` the pipeline: `sheet` (Audiveris OMR to one chart + MIDI per exercise, check picture),
  `stem` (Demucs drum stem), `align` (find each exercise in the lesson audio, fit beats, tempo map, audio clip).
- `dl/` the three pilot sheets (Falk, Cincala, Rob Brown) and Falk's official play-along MP3s.
- `out/falk/` finished Falk charts (5 exercises, lined up with the click play-along, 109.99 BPM, 2-bar count-in).
- `tests/` synthetic test: `make_test.py` builds a drum performance; alignment recovered 4 passes, beats within 14 ms.

## Setup on a new Mac (about 10 minutes)
    cd "/Users/AlfredOS/Drum Hero"
    python3 -m venv venv
    ./venv/bin/pip install numpy scipy soundfile librosa mido music21 pymupdf pillow imageio-ffmpeg demucs
    mkdir -p tools && cd tools
    curl -LO https://github.com/Audiveris/audiveris/releases/download/5.11.0/Audiveris-5.11.0-macosx-arm64.dmg
    # Michael approved the AGPL v3 licence (2026-11-23). The DMG shows the licence on mount; to mount it in a script:
    hdiutil convert Audiveris-5.11.0-macosx-arm64.dmg -format UDTO -o plain
    hdiutil attach -nobrowse -readonly -mountpoint /tmp/aud plain.cdr && cp -R /tmp/aud/Audiveris.app . && hdiutil detach /tmp/aud && rm plain.cdr

## Findings so far
- Falk sheet: Audiveris misses the percussion clef and reads it as treble. Falk's key is non-standard (snare on the
  middle line). Works with `--key "B4=snare,C5=tom2,E5=tom1,A4=tom3,F4=kick,G5x=hihat"`. All 5 fills checked against the sheet.
- Falk MP3s are a backing track with no drums, so `align --play-along --lead-in 2` is used (beat grid within 20 ms of the click on 91% of beats).
- Cincala sheet is small; OMR needs a 500 dpi crop of the music area (Audiveris refuses images over 20 Mpixel). Still
  weak: first bar of each build comes out empty, crash (x above the staff, C6x/A5x) unmapped. Next: per-build crops, add crash to the key, check bar 1.
- Rob Brown: patterns 1-2 on page 1, Beats 3-4 span several lines (split by double barline, the default).
- Cincala and Rob Brown need the lesson video's audio (YouTube); Michael to supply it or approve a download. Then Moises (or `stem`) for the drum stem, then `align ... --stem`.

## Mac Studio, 2026-11-23
- Setup done as above; Audiveris at `tools/Audiveris.app`, venv at `../venv`. Falk re-run (`out/falk-mac-studio`) is identical to `out/falk`.
- Michael approved downloading the lesson audio for private practice. `dl/cincala/4-drum-builds-lesson.wav` and
  `dl/robbrown/alt-ccm-tom-beats-lesson.wav` (yt-dlp, in the venv), drum stems `*.drums.wav` (Demucs). Rob Brown captions: `.en.vtt`.
- Cincala and Rob Brown sheets are now read by hand (`sheets-by-hand/*.py`), which beats Audiveris on these small sheets.
  Cincala: 4 builds (crash on the A5 ledger, open hi-hat x with o). Rob Brown: page 1 patterns only; pages 3-4
  ("7 against 4") are not played in this video.
- Alignment: Cincala builds 1-2 at ~70 BPM (36 s, 51 s; build 2 searched with --start 47 --end 128), builds 3-4 6/8 at ~53 BPM
  (128 s, 144 s). Build 2 is the weakest match (32nd snare). Rob Brown pattern 1 at 124 BPM from 366 s (--start 255 --end 400),
  pattern 2 at 80 BPM from 510 s (--start 450 --end 620), 90%+ of hits within 30 ms.
- Game check (2026-11-23): `tools/game-rig/check-lessons.js` (Playwright, in "/Users/AlfredOS/Drum Hero/tools/game-rig") imports each chart
  and clip into the arcade build (dist/index.html from the rig bundle), robot-plays it (all 6: every note perfect, no page errors)
  and writes the game's note times to out/game-check.json for an audio sync check.
- New `align --passes N`: search assumed 2+ passes back to back. Cincala plays Build 2 once at a time (rolls at ~54.5, 66, 87 s);
  now aligned with `--only 2 --passes 1 --start 64 --end 70` (snare/toms 90% within 30 ms, was 45%). Old script: lesson2chart.py.bak-20261123.

## Band backing for Rob Brown (2026-11-24)
- `backing/make_band.py` writes an original band (pad, bass, clean guitar with dotted-eighth echo, piano, plus synth/strings)
  that follows each chart's tempo map, rendered with FluidSynth + GeneralUser GS. Output in `out/robbrown-band/`:
  `.band.wav`, `.drums.wav` (the lesson clip), `.mix.wav`, and `.stems.wav` (4 channels: 1-2 band, 3-4 drums).
- The game lessons now use the `.stems.wav` (manifest rev 3, chart `drumStem: true`). The game routes such charts through
  Web Audio; Settings, Sound, "Lesson drums volume" sets the drum level. Band mixer page: http://127.0.0.1:43217/mixer
- Test: `tools/game-rig/check-band.js` against a copy served on port 43218.
- Update 2026-11-24 (Michael's ask): Rob Brown's recorded drums are dropped. make_band.py now renders our own drums from the
  chart notes on the game's kit (Big Rusty Drums) at a steady tempo (124 / 80 BPM, chart tempo map removed), band on the
  same clock. Manifest rev 4; the old Rob Brown clip.wav files were removed from game/lessons (originals stay in out/robbrown-hand).
