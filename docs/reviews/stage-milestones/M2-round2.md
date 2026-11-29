VERDICT: FAIL

# M2 Library, review round 2

Eight of the ten tests pass. Two fail on the stricter reading the review rules ask for: 2.3 (song titles in Settings are 16 px and 18 px at the two smaller window sizes) and 2.2 (Home reaches 41 words in one state, one over the limit). Both are narrow, and both would pass on a narrower reading, which I give under each test so the plan owner can decide.

- App tested: `/home/claude/drumhero/dist/index.html`
- sha256: `b3121cb67897b3edfb7b4a297e877860b995614a797ba9f30fb9c720f9bc72d5` (same before and after the review; not rebuilt)
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Every layout test was run at all three.
- Reviewed from nothing. I did not read anything else under `reviews/` or any other review folder, and did not run the builder's check scripts.

## How the app was driven

My own stand-in for `navigator.requestMIDIAccess` is added before the page loads, then the app's own "Connect kit" button is clicked. I checked that hits really arrive as MIDI:

- Before Connect, a hit is not delivered (the app has set no handler). After Connect the kit chip reads "Review TD-17 Kit".
- A note-off (`89 2d 00`), a note-on with velocity 0 and a controller message do not move the focus. A note-on `99 2d 5a` (Tom 2) moves it down, `99 30 5a` (Tom 1) up.
- Kick, hi-hat, ride and Crash 2 do nothing in the menus.

The test browser refused every request that was not the local file. Two tutorial links were asked for during the link test and both were refused; nothing outside was loaded. No page errors or console errors in any run.

Each measurement below is taken from the page as drawn (boxes, computed font sizes, visible text). About 4,300 screen states were measured in total.

## The tests

### 2.1 Home, Library, Ready, Play and Results never scroll the page: PASS

Reading used: the page cannot be scrolled at all. The document and body are no taller or wider than the window, the scroll position stays at 0, and the screen's own box is not scrolled either. I also tried to force it: mouse wheel down and sideways, Page Down, End, Space, and `scrollTo(0, 5000)` on the window, document, body and the screen.

What I did, at each of the three sizes:

- Home: all five focus positions, with and without a message showing.
- Library: every heading, every category, every song row of all 83 built-in charts, the 50 pack charts and 20 songs of my own, every info panel and every line in it, empty headings, "All played", with messages showing.
- Ready: all five rows, while adjusting Section, Tempo and Loop, and with a 12-word title and a long section name.
- Play: during the count-in, mid-song, and after pad hits.
- Results: stars view, details view, all three buttons, and with an 86-letter title.

Observed: 0 states where the page could scroll, at any size. Scroll position stayed 0 after every attempt.

### 2.2 The Library shows 150 words or fewer at once, Home 40 or fewer: FAIL (Home, by one word, in one state)

Reading used: everything readable in the window at once while that screen is up. That is the screen's visible text split on white space, plus the message strip when one is showing. The README makes the same claim for Home ("Home stays at 40 words or fewer with one showing").

Library, observed (limit 150):

| State | Words |
|---|---|
| Most in any list or category state, built-in charts | 97 |
| Most in any info panel, built-in charts (6/8 build) | 91 |
| Most with the real pack loaded and nothing else | 85 |
| Info panel plus the "browser blocked the new tab" message | 86 |
| "All played" plus its message | 68 |
| Rail with 11 pack categories (real pack plus my made-up folders) | 133 |

Home, observed (limit 40):

| State | Words |
|---|---|
| Kit connected | 28 |
| No kit | 29 |
| Kit connected, "Worship pack: 50 charts added." showing | 33 |
| Fullest state with default menu pads (see below) | 40 |
| Same state with Select moved to Crash 2 | **41** |

The fullest state is: no kit, the browser refusing MIDI so "MIDI is blocked. Allow it in site settings." shows, a song of six or more words as Continue ("Tom bridge that builds into a…"), and a setlist that is not empty. With default pads that is exactly 40. I then moved Select to Crash 2 the way the app offers it (Settings, Menu pads, Select, hit Crash 2), which makes the legend "Crash 2 Select" instead of "Snare Select". Home then shows 33 words plus the 8-word message, 41 in all.

On a narrower reading (message strip not counted, or default menu pads only) this test passes: Home's own text never went above 33.

### 2.3 No menu text under 16 px, song titles 22 px or more, focused row 28 px or more: FAIL (song titles in Settings)

Reading used: the test names no screen, so it applies to every menu screen, Settings included. The README also counts Settings as menu text.

Observed on Home, Library, Ready and Results, in every state measured:

| | 1280 by 720 | 1440 by 800 | 1920 by 1080 |
|---|---|---|---|
| Smallest text | 16.0 px | 18.0 px | 24.0 px |
| Song titles in Library rows | 22.4 px | 25.2 px | 33.6 px |
| Focused row, smallest text in it | 28.8 px | 32.4 px | 43.2 px |

Titles elsewhere on those screens are larger still (Home's Continue 28.8 px, info panel 32 px, Results 32 px, Ready 48 px, at 1280 by 720).

Observed in Settings (all ten sections walked by pads at 1280 by 720): smallest text 16.0 px, focused rail entries and value rows 28.8 px. So the 16 px part holds everywhere. But song titles there are plain 1 rem text:

| Where | 1280 by 720 | 1440 by 800 | 1920 by 1080 |
|---|---|---|---|
| Settings, My songs: each song's title | 16 px | 18 px | 24 px |
| Settings, Setlist: each song's title | 16 px | 18 px | 24 px |
| Settings, Progress: chart titles in the table | 16 px | 18 px | 24 px |

The 1280 and 1440 figures were measured. The 1920 figure follows from the same 1 rem style (the smallest text measured at that size is 24.0 px); I did not open Settings at 1920.

That is under 22 px at two of the three sizes. Also in Settings, My songs, the focus lands on small buttons (for example "Import MIDI") that stay at 16 px when focused; the README says it does not count these as rows, and I did not base the verdict on them.

On the narrower reading (song titles means titles in the Library's song rows) this test passes with the numbers in the first table.

### 2.4 A song row shows only title, difficulty pips, best stars and tempo: PASS

Reading used: a row may hold those four things and nothing else, in every state (focused or not, sorted, filtered, built-in, pack, own songs).

What I did: for every row drawn in every Library state, I checked its children, any loose text, any generated content before or after an element, and any background picture.

Observed: every row has exactly four parts (title, five pips, stars, tempo) and nothing else. The pips carry hover text "Difficulty N of 5", which I did not count as shown.

I also checked the four values are right:

- Titles match v2's titles for all 83 built-in charts.
- Pips match my own recount of the README's difficulty rule for all 83 (5, 21, 28, 18 and 11 charts at levels 1 to 5).
- Tempo matches the chart's tempo and v2's for all 83.
- Stars are empty until a whole-song run. After a perfect run played as MIDI hits, the row showed ★★★★★, the same as Results. After a run with no hits it showed ★☆☆☆☆.

Titles over eight words are cut to eight with "…".

### 2.5 Four headings, no built-in or pack category over 16, every chart in exactly one category: PASS

Reading used: the four headings are the only top-level entries, and each chart appears in one category only, checked both on screen and in the app's own lists.

Observed:

- Headings on screen: Lessons, Worship pack, My songs, Rudiments (in that order).
- Lessons: 8, 6, 8, 11, 10. Rudiments: 15, 4, 11, 10. Real pack: 10, 10, 4, 10, 6, 10 (six folders, 50 files). My songs: one category.
- Walking every category by pads with the pack and 20 own songs loaded, I saw 153 rows, 153 distinct, against a total of 153.
- To test the 16 limit I added a made-up folder of 35 MIDI files of my own. It was split into three parts of 12, 12 and 11. With that, 192 charts: 0 in no category, 0 in more than one.

### 2.6 Chart count equals built-in plus pack plus own songs: PASS

Reading used: the count on Home and the count in the Library, at every step of adding and removing.

| Step | Built-in + pack + own | Home | Library |
|---|---|---|---|
| Fresh | 83 + 0 + 0 | 83 charts | 83 charts |
| 20 own songs imported | 83 + 0 + 20 | 103 charts | |
| Real pack added | 83 + 50 + 20 | 153 charts | 153 charts |
| Made-up folders added (39 MIDI files, 1 text file ignored) | 83 + 89 + 20 | 192 charts | 192 charts |
| One own song deleted, pack removed | 83 + 0 + 19 | 102 charts | 102 charts |
| After a reload | | 102 charts | |

v2 also has 83 built-in charts. The count does not change when "Show: Not played" is on.

### 2.7 Tips and links hidden by default, open with one input, every v2 link present: PASS

Reading used: nothing of a tip or link is visible in the Library until asked for; one Crash 1 hit on a song or a category shows its tip and all its links, all visible without moving; and every link v2 showed for a chart or a category is in the new panel for that same chart or category, not just somewhere in the app.

Observed:

- No link and no tip text visible at heading, category or song level, in any state.
- One Crash 1 hit on a song opened a panel with the tip and links. On "Verse pocket with cross-stick": 0 links before, 3 after, tip visible. Tom 3 closes it.
- v2 showed 59 links on its 83 charts and 23 on its 9 categories, 20 distinct addresses. All 59 and all 23 are in the matching new panel, at all three sizes. Missing: 0.
- All 83 tips and all 9 category descriptions match v2 word for word. None is cut short.
- Every link line was fully visible in its panel at all three sizes.
- Snare on a link asked for exactly that link's address in a new tab, and a mouse click on a link did the same (both refused by my block).

### 2.8 One second on a song plays a two-bar preview, which can be switched off: PASS

Reading used: the sound must really be made (I tapped Web Audio to see every sound source started and to measure loudness), it must start about one second after the focus lands and not before, it must be the chart's first two bars and stop there, and switching it off must be possible by pads.

Observed at 1280 by 720, focus moved by pad hits:

| Chart | Start after focus | Note times heard vs first two bars | Sound ended |
|---|---|---|---|
| Verse pocket with cross-stick (72 BPM) | 1006 ms | 16 of 16, 0 extra | before bar 3 |
| Ballad with 16th-note hi-hat (64 BPM) | 1003 ms | 32 of 32, 0 extra | |
| Basic 6/8 (54 BPM) | 1003 ms | 12 of 12, 0 extra | before bar 3 |
| 1. Single Stroke Roll (90 BPM) | 1003 ms | 32 of 32, 0 extra | before bar 3 |

- Nothing sounded before 1000 ms. It did not repeat.
- Three moves 700 ms apart: no sound.
- Moving on, or opening the info panel, while it played: silent within 250 ms.
- Settings, Library, Song preview: one Snare hit set it to Off. Then 3.5 s on a row: no sound. Still off after a reload. One more Snare hit turned it on and the preview played again.

### 2.9 Sort by difficulty or name, filter to not yet played: PASS

Reading used: both sorts and the filter must work by pads (they do, through Settings, Library) as well as by the two mouse buttons, in every category, and together.

What I did at 1280 by 720: played "15. Seventeen Stroke Roll" as MIDI hits, then read every category's full list by pads in six settings.

Observed, for all nine built-in categories:

- Difficulty: pips never decrease down the list. Equal levels keep their default order. Same charts as before.
- Name: alphabetical, number-aware (2 before 10). Same charts as before.
- Not played: 82 rows instead of 83. The played chart is gone from Rolls (14 of 15) and from nowhere else. No row in a filtered list shows stars.
- Sort and filter together gave the sorted list minus the played chart, in all three sort orders.
- The mouse buttons cycle Default, Difficulty, Name and All, Not played. Both settings survive a reload.
- A category with nothing left says "All played." and Snare on it shows a message explaining how to see the songs again.

A song quit half way is not logged, so it still counts as not played.

### 2.10 Long lists move with the focus, focused row always fully visible: PASS

Reading used: the focused row's whole box must lie inside the list area and the window, with nothing drawn over it and no line of its text missing, at every step, in both directions, across the wrap, with a message showing, on the first drawing after a reload and after the window is resized.

What I did, at each size: walked every list down through the wrap and back up (the longest are Rolls 15, 6/8 11, Flams 11, Drags 10, My songs 20), every info panel line, and a rail of 15 entries.

Observed:

- Exactly one focused item in every state. Eight rows drawn. The window of eight followed the focus both ways and across the wrap.
- The focused row was inside the list box and the window in every state, with nothing over it. This held with a message strip showing (the screen moves down 36 to 52 px and the rows shrink).
- First drawing after a reload: Continue, play the song, Results, Library. The Library opened on row 15 of 15, fully visible, eight equal rows (75.5, 83.8 and 113.5 px high at the three sizes).
- Resizing the window between the three sizes while on that row: still fully visible each time.

One thing I did not count as a failure: on a focused title that takes two lines, the title's box is about 2 px shorter than its text. Comparing pictures with and without the clipping showed no ink lost on four of five such titles, and one pixel row (5 to 7 pixels, the tip of the "p" in "kick patterns") lost on the fifth, at all three sizes.

## Concerns outside the tests

1. **A chart file with many links breaks the info panel.** An imported chart file that carries a long tip and seven tutorial links (hand-made; nothing in the app produces one) gave an info panel of 212 to 224 words, with its last lines below the bottom of the window. The focus still followed. I did not count this against 2.2 because it needs a hand-edited file.
2. **Split pack folders can look identical.** A folder split into parts is named "Name 1", "Name 2", but the rail cuts names to four words, so my folder "Big Folder With Five Words" showed three entries all reading "Big Folder With Five…". The real pack is not affected (no folder over 16, names of three words or fewer).
3. **Very long unbroken titles.** An 86-letter title with no spaces is cut off at the right edge of Home's Continue tile, and cut to two lines with "…" in a Library row. A 12-word title is handled cleanly everywhere.
4. **Short windows.** At 1024 by 600, 1280 by 600 and 800 by 600 a focused two-line title no longer fits its row and is cut. 1366 by 768, 1600 by 900 and 2560 by 1440 were fine. The page did not scroll at any of them.
5. **Opening a link by pad in real Chrome is unverified.** The test browser allowed the new tab. Chrome normally refuses a new tab that no click or key press asked for; the app then shows a 19-word message asking for the mouse, which I confirmed by making the browser refuse.
6. **The "Sound is off" state could not be reproduced.** The test browser lets a page make sound without a click, even when told not to. So the README's account (a message, and no preview until the first click or key press) is unchecked.
7. **Settings, My songs scrolls inside its own pane.** With 19 songs the pane held 1,847 px of content in 607 px at 1280 by 720. Settings is not in 2.1's list, but a later milestone may care.
8. **README claim that is not true.** "Home stays at 40 words or fewer with one [message] showing" fails with Select on a two-word pad (see 2.2). The rest of the Stage 1 description matched what I saw.
9. One pack file name ends in a space, so its title does too. Harmless.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M2-r2/`. Run each from that folder with `node`, one at a time.

| Script | What it does | Run |
|---|---|---|
| `lib.js` | Stand-in kit, audio taps, request blocking, the page measurements | (used by the others) |
| `t0-midi.js` | Hits arrive as MIDI note-on messages | `node t0-midi.js` |
| `t1-walk.js` | Walks Home and the whole Library by pads (2.1 to 2.5, 2.7, 2.10) | `node t1-walk.js 1280 720`, then `node t1-walk.js 1440 800 pack` and `node t1-walk.js 1920 1080 pack` (about 4 minutes each) |
| `t2-play.js` | Ready, Play, Results, stars, first drawing, sort and filter (2.1, 2.4, 2.9, 2.10) | `node t2-play.js 1280 720`, then `node t2-play.js 1440 800 short`, `node t2-play.js 1920 1080 short` |
| `analyze-play.js` | Checks the lists `t2-play.js` read | `node analyze-play.js out-play-1280x720.json` |
| `t3-links.js` | v2's links and tips against the new panels (2.7); needs the `t1-walk.js` results | `node t3-links.js` |
| `t4-preview.js` | Preview timing, content and the off switch (2.8) | `node t4-preview.js 1280 720` |
| `t6-states.js` | Long titles, split folder, long rail, "All played", messages, chart count (2.5, 2.6) | `node t6-states.js 1280 720 counts`, `node t6-states.js 1440 800 counts`, `node t6-states.js 1920 1080` |
| `t7-misc.js` | Settings text sizes, pips and tempo recount, other window sizes | `node t7-misc.js` |
| `t8-ink.js` | Picture comparison for two-line focused titles | `node t8-ink.js` |
| `t10-home41.js` | Home's 41-word state | `node t10-home41.js` |
| `t11-packwords.js` | Word counts with the real pack only | `node t11-packwords.js` |
| `t9-corner.js` | Attempt at the "Sound is off" state (did not reproduce) | `node t9-corner.js` |

`own/` (20 chart files) and `bigpack/` (39 MIDI files) are made up by me for the tests and contain nothing from the worship pack. The pack was read in place only, through `#packDir`, in throwaway browser sessions that were closed; no profile folder was left behind. Saved results keep only counts for pack charts.
