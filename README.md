# Drum Hero

A rhythm-game drum trainer for a Roland electronic kit (TD-17 / TD-25) over USB MIDI. It runs in Chrome as one HTML file: note highway, church/CCM lessons, the 40 rudiments, loop and tempo tools, MIDI import and a chart editor.

This repo is a private backup. It holds the app source, build, test rig, tools and planning/review notes. It does **not** hold licensed or copyrighted lesson material (see "Not in this repo").

## Layout

| Folder | What it is |
| --- | --- |
| `game/` | The installed build as it runs on the Mac Studio: `index.html`, the local server (`server.mjs`), `lessons-loader.js`, `mixer.html` and `Open Drum Hero.command`. |
| `game-src/` | Source of that build. `python3 build.py` joins `src/` into `dist/index.html` (byte-identical builds). `rig/` holds the Playwright test rig (see `rig/README.md`), `tools/` the skin/font helpers, `reviews/` the M16 and M17 review reports, `baseline/v2/` the frozen v2 app. |
| `tools/` | Mac-side test scripts (`t-*.js`, `check-*.js`) used when installing builds; `npm install` brings back `node_modules`. |
| `lessons-pipeline/` | Lesson-to-chart tooling (`lesson2chart.py`, `transcribe.py`, band backing maker, synthetic test maker). |
| `lesson-video/` | The lesson video add-on. |
| `docs/` | Plans, milestone tests, all independent review reports and briefs (M0 to M17), research lists, setup notes, screenshots. |
| `legacy/` | v1 and v2 single-file apps. |

## Run it

On the Mac Studio, double-click `game/Open Drum Hero.command` (starts the server at http://127.0.0.1:43217 and opens Chrome). Or open `game/index.html` straight in Chrome. Lessons that need audio are read from `game/lessons/`, which stays on the Mac only.

## Not in this repo (licence or copyright)

- The Ultimate Worship MIDI Drum Pack (its licence forbids redistribution; the app imports it from your own copy). Only note counts used by the tests are kept (`game-src/rig/fixtures/pack-reference.json`).
- Worship Drumming Academy charts, PDFs and videos, and the charts made from them.
- Downloaded YouTube lesson audio/video, stems and slowed copies, and hand transcriptions of third-party lessons.
- The PAS rudiment sheet and teacher PDFs.
- Raw drum samples (the built-in kit is Karoryfer Big Rusty Drums, CC0; see `game-src/kit-source/`).

`.gitignore` keeps all of these out.
