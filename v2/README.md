# Worship Drummer V2 (test build)

A separate copy of Drum Hero (started from build 46dd0538) with the fixes and upgrades from the 2026-12-22 audit.
The original Drum Hero in `game/` and `game-src/` is not changed by anything in this folder.

## How V2 stays apart from the original

| | Original Drum Hero | Worship Drummer V2 |
| --- | --- | --- |
| Folder on the Mac Studio | `Drum Hero/game` | `Drum Hero/game-v2` (a copy of `v2/game` here) |
| Opened by | `Open Drum Hero.command` | `Open Worship Drummer V2.command` |
| Address | http://127.0.0.1:43217 | http://127.0.0.1:43218 |
| Saved songs, scores, settings | Chrome's storage for :43217 | Chrome's storage for :43218 (separate: Chrome keeps each address apart) |
| Lessons | `game/lessons` | `game-v2/lessons` if it exists, otherwise **read only** from `game/lessons` |

V2 starts empty. To try it with your own progress: in the original, Settings > Backup > Save file; in V2,
Settings > Backup > Restore. That only reads the original. Lesson recordings come back by themselves from the lessons folder.

## What is new in V2

Storage faults fixed:
1. **Lessons reach every player who is not a young player**, whoever played last. Each player keeps their own record of
   installed lessons. Lessons are matched by a fixed key, not by title, so renaming a song keeps its corrections, video and slowed copies.
2. **Songs are kept in IndexedDB**, which holds hundreds of songs (the check saves 404, about 12 MB). Songs from a backup or an
   older build move there by themselves. A save that fails shows a message, and the lesson loader never says "Added" unless the songs were saved.
   Chrome is asked to protect the game's storage.
3. **Restore brings recordings back**: lesson recordings are fetched again from the lessons folder; a recording attached by hand
   is named in a message so it can be attached again. Backups now also hold every player's songs.
4. **Practice left early counts**: quitting a loop or a Build-up level after 10 seconds or more logs the time played (minutes, days,
   streak), marked "left early" in History. It never gives stars or a new best.

Scoring and feel:
- **Extra hits cost**: past a small allowance (2% of the notes, at least 2), each extra hit takes half a note off the accuracy,
  20 points off the score and ends the streak. A second stroke on the same pad within 40 ms is a double trigger and is ignored.
  Mashing every pad nonstop now scores 0%, not 100%. Drum school (young players) is not marked down.
- **The wrong sound costs half a note** (closed hi-hat for open, full snare for cross-stick, ride for bell), and half the points.
- **Difficulty dots for your own songs** use a wider scale measured on your charts: Easy versions show 1 to 2 dots, Medium 3 to 4,
  Full songs 4 to 5. The built-in lessons and the pack keep their scale, so the career path is not reshuffled.
- **The song pauses itself** when the game is out of sight (another window in front, the Mac asleep).
- **The screen stays awake** while a song runs.

Church songs first:
- **Home: Keep learning** opens the song of your own you played last, on its weakest part (under 90%) from your latest run.
  With no songs of your own it is the career path's next chart, as before.
- **One entry per song in My songs**: "Way Maker (Easy)", "Way Maker (Medium)" and "Way Maker" show as one row with its versions
  (E M F). The Ready screen has a Version row under Play to move between them. Each lesson recording is stored once and shared by
  every version and player, instead of once per version (I Know A Name had four copies of a 183 MB file).

Server:
- A malformed address no longer stops the server.
- A dated backup of everything is saved to `game-v2/backups/` once a day (the last 30 are kept).

Not in V2 yet (from the audit list): the new sound engine for slowed recordings, a separate picture-latency setting, songs that change
time signature, the bar-by-bar strip on Results, the Sunday run-through, merging Tempo ladder and Tempo ramp, and moving My songs and
Setlist out of Settings.

## Build and test

```
python3 build.py                   # builds dist/index.html from src/
cp dist/index.html game/index.html # the installed copy
node rig/check-v2.js               # the 23 checks for what V2 adds (starts its own server with made-up lessons)
node rig/check-stage1.js           # ...and the rest of the rig, as before (see rig/README.md)
```
