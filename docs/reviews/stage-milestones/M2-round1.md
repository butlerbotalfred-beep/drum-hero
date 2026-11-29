VERDICT: FAIL

# M2 Library, review round 1

- App tested: `/home/claude/drumhero/dist/index.html`, sha256 `ceee661042d8720959b30f02ce200edc32d5627556d9165611e756851d9109a5` (157,135 bytes; same hash before and after the review; not rebuilt).
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080 (CSS pixels, scale 1), headless Chromium from Playwright 1.63.0, opened from the file.
- Result: 8 tests pass, 2 fail (2.3 and 2.10). 2.10 fails on any reading. 2.3 fails only on the stricter reading I was told to use; it passes on the narrow one.

## How the app was driven

- All navigation was by pad hits. Each hit is a three-byte MIDI note-on (`0x99`, note, velocity) handed to the `onmidimessage` hook of a stand-in MIDI input that I wrote (`lib.js`). The app's own "Connect kit" button was clicked first.
- I checked that hits really arrive as MIDI:
  - before Connect, the input has no listener and a hit does nothing (`requestMIDIAccess` calls: 0 before, 1 after);
  - a note-off, a note-on with velocity 0, a control change and an unmapped note do nothing;
  - Tom 2, Tom 1, Crash 1 and Snare note-ons move the focus as the plan says.
- Three data states were used:
  - a fresh profile (83 charts);
  - one song of my own added (84 charts);
  - the worship pack loaded through `#packDir`, read in place, plus 22 songs of my own (155 charts).
- The 22 songs are 21 MIDI files I generated and one chart JSON. They include a 23-word title, a 107-character single word and a title containing HTML markup.
- Every non-file request was refused and `window.open` was replaced by a recorder. Nothing left the machine. One deliberate mouse click on a tutorial link tried to open YouTube and was refused locally.
- No page errors or console errors occurred in any run.

## Tests

### 2.1 PASS: the five screens never scroll the page

- Reading: at each of the three sizes, on Home, Library, Ready, Play and Results, the document is never taller or wider than the window, and its scroll position cannot be moved by script, mouse wheel, PageDown or End.
- What I did:
  - Walked Home and the whole Library by pads at each size with 155 charts: every heading, category, song, info panel and info line, 546 states per size. Did the same on a fresh profile at 1280 by 720 (337 states).
  - Per size, measured Ready on arrival, on each of its five rows and while adjusting Section and Tempo; Play at 15, 50 and 85 percent of a song; Results on arrival, with details open, and on each button.
- Observed:
  - 0 states where the page was larger than the window; forced scroll offsets stayed at 0 in every state.
  - The wheel and key attempts on Ready, Play and Results left the scroll at 0.
  - No box of the visible screen was outside the window and no inner element had been scrolled.
  - Also 0 bad states at six sizes outside the plan (1024 by 768, 1366 by 768, 1280 by 600, 1600 by 900, 2560 by 1440, 800 by 600) and after resizing the window with the focus on a last row.

### 2.2 PASS: Library 150 words or fewer, Home 40 or fewer

- Reading: the visible screen's rendered text split on white space, with the legend and top bar counted. A banner drawn over the screen is not counted (see concern 2).
- Observed:
  - Library: at most 96 words in every one of 541 Library states per size. The maximum is the Lessons, CCM kit exercises list. Info panels reach at most 91.
  - Home: 27 words with a kit connected, 29 with no kit, 29 with the 23-word title on Continue, 28 at most during the random walk.

### 2.3 FAIL: text sizes (on the stricter reading)

- "No menu text is under 16 px": holds.
  - I measured every text node on Home, the Library in all states, Ready, Results, all ten Settings sections, the chart editor, the kit picture (scaled) and banners.
  - Smallest text: 16 px at 1280 by 720, 18 px at 1440 by 800, 24 px at 1920 by 1080. Kit picture labels are 18.0, 20.2 and 27.0 px. There is no pseudo-element text.
- "Song titles are 22 px or more": holds. Unfocused titles are 22.4, 25.2 and 33.6 px.
- "The focused row is 28 px or more": this is where the reading matters.
  - Reading used: whichever row carries the focus in a Library list (heading, category, song or info-panel line), its name text is 28 px or more.
  - Why: the plan says "song row" where it means songs (2.4) and uses "the focused row" generically (2.10).
  - Observed:

    | Focused row | 1280 by 720 | 1440 by 800 | 1920 by 1080 |
    |---|---|---|---|
    | Song title | 28.8 | 32.4 | 43.2 |
    | Heading | 21.6 | 24.3 | 32.4 |
    | Category | 18.4 | 20.7 | 27.6 |
    | Info-panel line (links, Add to setlist, Close) | 19.2 | 21.6 | 28.8 |

  - Headings, categories and info lines are under 28 px at the two smaller sizes, and categories at all three.
  - Inside a focused song row the tempo is 17.6, 19.8 and 26.4 px (measured). The stars are set to 1.15 rem in the stylesheet, which works out to 18.4, 20.7 and 27.6 px (not measured). I did not count either against the test.
- On the narrow reading (only the focused song's title must be 28 px) this test passes at all three sizes. The plan owner should say which reading is meant. If it is the narrow one, 2.3 is a pass and 2.10 is the only failure.

### 2.4 PASS: a song row shows only title, pips, stars and tempo

- Reading: each drawn row has exactly those four parts and no other text.
- What I did: inspected every row drawn while walking every category, 1,300 row drawings per size and 702 on the fresh profile.
- Observed:
  - Children are always exactly `ti, pips, stars, bpm`, and at most 8 rows are drawn at once.
  - The row text is always the title, optional stars and "N BPM"; there are five pips with 1 to 5 filled.
  - Stars are empty until a whole-song run. After I played "1. Single Stroke Roll" through by MIDI (64 of 64 Perfect), its row showed five stars and still had only the four parts.
  - The pips carry a hover tooltip ("Difficulty N of 5"), which is not drawn text.

### 2.5 PASS: four headings, no built-in or pack category over 16, every chart in exactly one

- Reading: checked on screen by walking, and against the app's own lists.
- Observed:
  - Headings drawn: Lessons, Worship pack, My songs, Rudiments.
  - Songs reached by Tom 2 until the list wrapped:

    | Heading | Categories and chart counts |
    |---|---|
    | Lessons | Core worship grooves 8, Tom grooves 6, Builds and dynamics 8, 6/8 and 3/4 11, CCM kit exercises 10 |
    | Rudiments | Rolls 15, Paradiddles 4, Flams 11, Drags 10 |
    | Worship pack | Builds 10, Closed Hat Grooves 10, Fills 4, Open Hat Grooves 10, Ride Grooves 6, Tom Grooves 10 |
    | My songs | 22 |

  - The pack counts match the 50 files in 6 folders on disk.
  - Largest built-in or pack category: 15.
  - The app's lists hold 155 chart ids, each in exactly one category, with no duplicate ids. Every walked category count equals the app's count.
  - On a fresh profile, Worship pack and My songs are empty and Select on them opens Settings, My songs.

### 2.6 PASS: chart count is built-in plus pack plus own

- Reading: the count shown in the Library top bar and on the Home Library tile.
- Observed:
  - Fresh profile: "83 charts" in both places; 83 songs reached by walking. v2 also has 83 charts.
  - One own song added: "84 charts".
  - Pack plus 22 own songs, after a reload: "155 charts" in both places; 155 songs reached by walking; 83 + 50 + 22 = 155.
  - The count stays at the total while the "not played" filter is on.
- Not tested: the count after deleting a song or removing the pack.

### 2.7 PASS: tips and links hidden by default, one input to open, every v2 link present

- Reading: "open" means the tip and links become visible. One Crash 1 hit on a focused song or category must show them. Every link v2 shows must be reachable on the same chart or category.
- Observed:
  - With no info panel open, 0 Library states showed any tip or link text.
  - One Crash 1 hit opened a panel on every song and every category, and Tom 3 closed it back onto the same song. Every panel line was fully inside the panel and none was cut.
  - v2, read from its rendered pages: 23 links on pack sections, 59 on charts, none elsewhere, 20 distinct addresses.
  - New app: all 82 placements present on the matching chart or category with the same title; 20 distinct addresses; none missing and none extra.
  - All 83 v2 tips and all 9 category blurbs are shown in full.
  - Snare on a link line calls `window.open` with the right address. Links carry `target="_blank" rel="noopener"`.

### 2.8 PASS: one-second hold plays a two-bar preview, and it can be switched off

- Reading: sound must start about one second after the focus lands, not before; last two bars of that song; stop when the focus moves; and there must be a switch reachable by pads.
- How sound was observed: I recorded every Web Audio source start and metered the signal reaching the output. The app's `lastPreview` record was not used as evidence.
- Observed at 1280 by 720:
  - 900 ms after landing: 0 sources started, meter silent.
  - First sound 1,051 to 1,066 ms after the focus landed, in six trials.
  - Length against two bars worked out from the chart:

    | Song | Time | Tempo | First to last sound | Last note in two bars | Two bars |
    |---|---|---|---|---|---|
    | 1. Single Stroke Roll | 4/4 | 90 | 5,163 ms | 5,167 ms | 5,333 ms |
    | Basic 6/8 | 6/8 | 54 | 4,075 ms | 4,074 ms | 4,444 ms |
    | Basic 3/4 | 3/4 | 96 | 3,125 ms | 3,125 ms | 3,750 ms |
    | Slow 12/8 ballad | 12/8 | 52 | 8,848 ms | 8,846 ms | 9,231 ms |

  - For 1. Single Stroke Roll the meter went quiet 6,342 ms after landing, which is the end of bar two plus the decay.
  - Moving on after 600 ms: the song left early never sounded.
  - Moving during a preview: silent at once, and the next song started one second later.
  - Crash 1, Tom 3 and Snare during a preview each stopped it.
  - Switched off by pads (Home, Settings, Library, Song preview): the row read "Off"; holding 4 s and 3 s on two songs gave 0 sources and a silent meter. It was still off after a reload. Switched back on by pads, the preview sounded again.
- Not testable here: headless Chromium does not enforce Chrome's rule that a page is silent until a click or key press, even with the flag for it. I could not check what a pads-only player hears, or the README's banner for that case.

### 2.9 PASS: sort by difficulty or name, filter to not yet played

- Reading: order checked as a player meets it, by walking the list with Tom 2. "Not yet played" means no finished run of the chart.
- Observed:
  - Rolls, sorted with the on-screen button: 15 songs in every order, same set each time.
    - Default pips: 4 1 2 3 2 4 4 5 5 3 4 4 5 5 3.
    - Difficulty pips: 1 2 2 3 3 3 4 4 4 4 4 5 5 5 5, non-decreasing.
    - Name: 1 to 15 in number order (numbers compare as numbers).
  - Core worship grooves, sorted by pads through Settings, Library: by name it is alphabetical (Ballad…, Chorus…, Four…, Half-time…, Same…, Verse into…, Verse pocket…, Washy…); by difficulty the pips run 1 2 2 2 3 3 3 4.
  - Filter set by pads to "Not played yet": Rolls showed 14 songs, without the one I had played.
  - A song started and quit part-way stayed listed, and the log did not grow.
  - My own song was listed, then gone after I played it; the list then said "All played."
  - Sort and filter survived a reload. Turning the filter off with the mouse brought back 15 songs, with the stars on the played one.

### 2.10 FAIL: the focused row is not always fully visible

- Reading: the focused row's whole box must be inside the list's visible area and the window, with nothing drawn over it, in every state.
- What holds:
  - In every state of the full walks at all three sizes, including wrap-around both ways and info-panel lines, and after sort changes, filter changes and window resizes, the focused row was fully visible and the window of eight rows followed the focus.
  - A 400-hit random pad walk at 1280 by 720 with 155 charts gave 386 good states. The other 14, and 1 of the 36 mouse-wheel steps that followed, all had the focus on a first row with its top edge covered, which is the signature of finding 2 below.
- Finding 1 (the failure): the first time the Library is drawn after the page loads, the song rows are sized before the legend exists, so eight rows are taller than the list. If that first drawing puts the focus in the eighth slot, the bottom of the focused row is cut off under the legend.
  - To reproduce with pads only:
    1. Open any song that sits eighth or later in its category (I used Lessons, Core worship grooves, "Verse into chorus").
    2. Reload the page and connect the kit.
    3. Home, Continue, play the song to the end.
    4. On Results choose Library.
  - Measured (pixels from the top of the window):

    | Size | Focused row top to bottom | List ends at | Cut off |
    |---|---|---|---|
    | 1280 by 720 | 611 to 689 | 670 | 19 px |
    | 1440 by 800 | 674 to 760 | 744 | 16 px |
    | 1920 by 1080 | 914 to 1031 | 1006 | 25 px |

  - The row's bottom border is missing; see `shot-first-entry-1280.png` in the scratch folder. The next pad hit redraws the list correctly.
  - 24 of the 83 built-in charts sit eighth or later in their category.
  - The same wrong sizing happens on the plain first entry from Home, where the eighth row, not focused, is cut by 18 px until the first hit.
- Finding 2 (smaller): a two-line banner at the top overlaps the top 5 to 7 px of a focused first row for up to nine seconds. I saw it after choosing a tutorial link by pad (banner "The browser blocked the new tab…", bottom edge at 70 px, first row top at 65 px, at 1280 by 720), and likewise at the other two sizes.

## Concerns outside the tests

1. Focused titles are cut more than unfocused ones. The focused title grows to 28.8 px in the same column (391 px at 1280 by 720), so 10 of the 83 built-in titles end in "…" when focused although they show in full when not, for example "Verse pocket with cross-…". It is the same at all three sizes, while the stars column beside it is usually empty.
2. Banners add words. Home with no kit is 29 words. The "MIDI access was blocked…" and "This browser has no Web MIDI…" banners are 17 words each, so the window then shows 46 words. I did not count banners for 2.2.
3. Following a link by pad probably needs the mouse in real Chrome. The app uses `window.open` from a MIDI event, which is not a user gesture, so Chrome is likely to block it and the app then shows its "blocked" banner. I could only test that the right address is requested.
4. The sound rule could not be tested (see 2.8). A returning player whose kit connects by itself and who touches only pads would, per the README, hear no preview until one click or key press.
5. Sort and Show are mouse-only on the Library screen. By pads they are in Settings, Library, about a dozen hits away from a song list and back.
6. With the filter on, Results then Library after playing the last unplayed song of a heading lands on the heading with "All played." Select there does nothing and says nothing.
7. Sorting Rudiments by name gives the same order as Default, because the names start with their numbers.
8. The 16-chart limit is not enforced for the pack. A pack category is simply a folder. The real pack tops out at 10; a folder with more than 16 files would make a category over 16.
9. A very long unbroken word as a title is cut off at the right edge of the info panel heading (content 1,918 px wide in a 1,280 px window). The page does not scroll. Ready wraps it and Home clips it.
10. Rig note, not an app fault: Playwright here could not hand the page a file with an accented name ("Élan vital.mid"), so the accented title was tested through a chart JSON instead.
11. Clean-up: my full-walk output files held pack file names and tempos, so I deleted them after analysis. Five throwaway browser profiles left in `/tmp` by crashed runs held the imported pack and were deleted too. Nothing from the pack is in the scripts or this report beyond folder names and counts.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M2-r1/`. Run from that folder, one at a time.

| Script | What it does | Run |
|---|---|---|
| `lib.js` | Stand-in MIDI kit, audio taps, network block, pad and screen-reading helpers | used by the others |
| `measure.js` | Screen measurement shared by the scripts | used by the others |
| `mkmidi.js` | Writes my own 21 test songs into `mysongs/` (the accented one is `mycharts/elan.drumhero.json`) | `node mkmidi.js` |
| `t0-explore.js` | MIDI delivery checks and a first look | `node t0-explore.js` |
| `t1-walk.js` | Pads-only walk of Home and the whole Library; writes `walk-<size>-<mode>.json` (2.1 to 2.7, 2.10) | `node t1-walk.js 1280 720 bare`; `node t1-walk.js <w> <h> full` (about 2.5 minutes a size) |
| `analyse-walk.js` | Prints the numbers from a walk file | `node analyse-walk.js walk-1280x720-bare.json` |
| `t5-v2links.js` | v2 links against the new info panels (2.7); needs the bare walk analysed first | `node t5-v2links.js` |
| `t3-preview.js` | Preview timing, length, stop and off switch (2.8) | `node t3-preview.js` (about 90 s) |
| `t4-play-sort.js` | Ready, Play and Results scrolling, stars in a row, sort and filter (2.1, 2.4, 2.9) | `node t4-play-sort.js 1280 720 full`; `node t4-play-sort.js 1440 800`; `node t4-play-sort.js 1920 1080` |
| `t6-edge.js` | `first` is the 2.10 failure; `long` long titles; `random` 400 hits, wheel, resize; `sizes` other windows; `link` | `node t6-edge.js first`, and likewise for the other parts |
| `t7-misc.js` | Home words with banners, Settings text sizes, sound-rule attempt | `node t7-misc.js` |
| `t8-editor.js` | Text sizes in the chart editor and Kit section | `node t8-editor.js` |
| `dbg-cover.js` | Shows the banner overlapping the first row | `node dbg-cover.js` |

The review took about 40 minutes.
