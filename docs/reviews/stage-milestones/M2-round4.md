VERDICT: PASS

# M2 Library, review round 4

- App tested: `/home/claude/drumhero/dist/index.html`, 172,109 bytes, sha256 `f027873ab83f0c3a1b5ed5c1aacf48b27ce5c2e204670dffd4009d681f519c57`. Not rebuilt, not changed.
- Window sizes: 1280 by 720, 1440 by 800 and 1920 by 1080, every test at all three unless stated.
- Browser: Playwright Chromium, opened from the file, every request that is not `file:` refused (none was attempted), `window.open` replaced by a recorder so no tutorial link could load.
- Inputs: my own stand-in for `navigator.requestMIDIAccess`, added before the page loads; the app's own Connect kit button is clicked. Every pad hit is a message `[0x99, note, velocity]` handed to the input's `onmidimessage`. My stand-in logs each message and whether the app had a handler: across the walks, 807 to 1,376 messages per run, all note-on, none undelivered. I also checked that a note-off (0x89) and a control change (0xB9) on Tom 2's note do not move the focus, that kick does nothing, that a Tom 2 hit at velocity 10 does nothing, and that a Tom 2 note-on at 90 moves it.
- States used: A, a fresh profile (83 charts); B, the real worship pack added with `setInputFiles('#packDir', ...)` plus 7 songs of my own imported as MIDI files (140 charts); C, a made-up pack of my own (9 folders, 75 files, one folder of 37 and one of 17, one long folder name) plus the 7 songs (165 charts). The real pack was read in place only; nothing from it was copied.
- No page error and no console error in any run.

## The tests

**2.1 PASS. Home, Library, Ready, Play and Results never scroll the page.**
Reading: at each of the three sizes, in every state I could reach, the document and the body are no taller or wider than the window, and an attempt to scroll the window and the body (`scrollTo(500, 5000)`, `body.scrollTop = 5000`) leaves both at 0. I also tried to scroll the screen element itself.
What I did: measured that after every single input of a full pad walk of the Library (every heading, category, song row, every info panel and every line in it, down and then up with wrap), 696 states per size in A, 999 in B, 1,142 in C; then Ready (every choice focused, Tempo being adjusted, fine steps), Play (at the start and mid-song) and Results (stars view, details view, each button focused) in real time for 9 songs at 1280 and 3 at each other size, plus a song with a 26-word title; with a message strip showing; after sort and filter (2,065 states per size); after resizing the window while the focus sat on the last row of the longest list.
Seen: scrollHeight equal to the window height and scrollWidth equal to the window width every time, scroll positions always 0, the screen element never scrollable. 0 failures.

**2.2 PASS. Library 150 words or fewer, Home 40 or fewer.**
Reading: every word visible in the window (`document.body.innerText` split on white space), so the top bar, the legend and a message strip all count; the worst state I could build, not the usual one.
Seen: Library, built-in content: at most 102 (list) and 97 (info panel), both with the "New tab blocked. Click the link." message showing. Library at its fullest: 145 words at 1280 (six four-word categories, eight rows with eight-word titles, stars and tempo, a six-word message) and 140 at the other two sizes (there I had played 3 songs, not 9, so fewer star words). Info panel at its fullest (an imported chart with a 60-word tip and 8 links with long titles): 140; the tip is cut to 32 words and the links to 5. Home: 27 fresh, 28 with a long Continue title, 36 with the longest Home message.
Two of those worst cases use a message I put up with the app's own `showBanner` (the "All played" text on a full list, and "MIDI is blocked in site settings." on Home), because I could not raise them naturally in that state. Without the injected message the same screens hold six words fewer (139 and 134 for the Library) and Home held 28.

**2.3 PASS. No menu text under 16 px, song titles 22 px or more, focused row 28 px or more.**
Reading: the widest one. Menu text is every visible text node on Home, Library, Ready, Results and Settings, plus the text of buttons and inputs, plus generated (::before/::after) text; the kit picture's text is scaled by the picture's size. A song title is the title wherever a menu shows it. "Focused row" is whatever carries the focus mark on any menu screen, and every text node inside it must be 28 px or more.
Seen (smallest computed size, at 1280 / 1440 / 1920): any menu text 16 / 18 / 24 px; song titles in Library rows 22.4 / 25.2 / 33.6; Continue title on Home 28.8 / 32.4 / 43.2; Ready title 48 / 54 / 72; Results title 32 / 36 / 48; titles in Settings (My songs, Setlist, Progress) 22.4 / 25.2 / 33.6; smallest text inside a focused item 28.8 / 32.4 / 43.2 on all five screens, including all ten Settings sections with every row reachable by pads; kit picture text 18 / 20.2 / 27. No generated text. 0 failures. The root font size is `clamp(16px, 1.25vw, 26px)`, and I also saw 16 px as the floor at 1024 by 600 and 800 by 600.

**2.4 PASS. A song row shows only title, difficulty pips, best stars and tempo.**
Reading: every drawn row has exactly four children (title, five pips, stars, tempo), no text of its own, no image, link or button, no generated text, and its visible text is exactly title + stars + tempo.
Seen: 1,428 rows drawn in state A, 2,327 in B and 2,592 in C per size; every one was `span.ti, span.pips, span.stars, span.bpm`, five pips, tempo of the form "72 BPM", stars empty or five star characters (seen filled in after real plays: "★☆☆☆☆"). A title with HTML in it (`<b>`, `<img onerror>`) is shown as plain text and adds nothing to the row. The pips carry a hover tooltip "Difficulty N of 5"; I did not count a tooltip as shown.

**2.5 PASS. Four headings; no built-in or pack category over 16; every chart in exactly one category.**
Reading: checked from the screen by pad walk, then against the app's own lists.
Seen: headings Lessons, Worship pack, My songs, Rudiments (in that order on screen). Lessons: Core worship grooves 8, Tom grooves 6, Builds and dynamics 8, 6/8 and 3/4 11, CCM kit exercises 10. Rudiments: Rolls 15, Paradiddles 4, Flams 11, Drags 10. Real pack: Builds 10, Closed Hat Grooves 10, Fills 4, Open Hat Grooves 10, Ride Grooves 6, Tom Grooves 10. My songs: one category of 7. Largest built-in or pack category: 15. With my made-up pack the folder of 37 became three categories of 13, 13 and 11 and the folder of 17 became 9 and 8. Walking every category by pads reached 83 rows in A, 140 in B and 165 in C, each a different chart, equal to the chart count; the app's own `categories()` agreed (no chart in none or in two, no duplicate id).

**2.6 PASS. Chart count = built-in + pack + own.**
Seen on the Library's counter and on Home's Library tile, at each size: fresh 83; pack added 133; one own song 134; seven 140; the same pack folder added a second time still 140; with "Show: Not played" on 140; after a reload 140; pack removed 90. 83 is also the number of charts in v2 (same ids), the pack folder holds 50 MIDI files, and the number of rows I could reach by pads matched each time.

**2.7 PASS. Tips and links hidden by default, open with one input, every v2 link present.**
Reading: no tip text and no link is visible on Home, at any level of the Library, on Ready, Play or Results until Info is used; from a focused song or category one Crash 1 hit (or one `?` key, or one click on the legend's Info) shows the tip and the links; and every link v2 showed for a chart is in that chart's panel, every link v2 showed for a category is in that category's panel, with its title and channel.
Seen: 0 visible links and 0 tip paragraphs in every non-info Library state of the walks; none of the 53 tips and category blurbs appeared on Home, Ready, Play or Results. One Crash 1 hit opened the panel on all 83 built-in charts and all 9 built-in categories; `?` and the legend click did the same. v2 has 59 chart links and 23 category links, 20 different addresses (19 YouTube, 1 pas.org); all 82 were found in the right panel as real links with the same address, title and channel, at all three sizes; all 44 tips and 9 blurbs were shown word for word. Choosing a link by pad asked `window.open` for exactly that address. The most links in one panel is 5, which is also the panel's limit.

**2.8 PASS. One second on a song plays a two-bar preview, which can be switched off.**
Reading: the sound itself, not the app's record of it. I tapped everything the page sends to the audio output with an analyser and sampled the level every 20 ms. Nothing may sound in the first second; sound must start about one second after the focus lands and stop at two bars; moving on before a second must play nothing for that song; the switch must silence it and must hold over a reload. "Two-bar" I read as the first two bars of the chart, or the whole chart where it is shorter than two bars (see the concerns).
Seen: single stroke roll (90 BPM, two bars = 5,333 ms): silent until 1,060 ms after the focus landed, sound until 6,340 ms, the app's record shows 2 bars and 32 notes, which is the number of notes I counted in bars 1 and 2. Left after 0.8 s: no sound, no preview started; the next song then started at 1,080 ms. Moving the focus during a preview: silent within 40 ms. Back, Info and Select during a preview: silent at once. Song preview switched off by pads (Home, Settings, Library, Song preview, Snare): no sound in 3.5 s and 2.5 s holds; still off after a reload; switched on again: sound at 1,060 ms. Same at 1920 by 1080. Every chart in state B (83 built-in, 50 pack, 7 own) at 1440 by 800: preview started 987 to 1,017 ms after the focus landed, never any sound between 0.35 and 0.9 s, note count equal to the notes in the first two bars for all 140, length equal to two bars for all but the four one-bar charts.

**2.9 PASS. Sort by difficulty or name, filter to not yet played.**
Reading: in every category the order on screen must be non-decreasing in pips under Difficulty and in natural alphabetical order (numbers by value, case ignored) under Name, with the same songs as before; "not yet played" hides exactly the charts that have a finished run.
Seen: the Sort button cycles Default, Difficulty, Name. All 16 lists were re-read by pads under each: 124 neighbouring pairs in order each time, same songs; Difficulty reordered all 16 lists, Name 6. Setting the sort by pads in Settings, Library gave identical lists. Filter with nothing played hid nothing. After playing the four Paradiddles through, "Show: Not played" hid exactly those four and nothing else; the category then reads "All played.", Select on it raises "All played. Set Show to All.", and the focus stays visible. Filter with each sort stayed sorted. Both choices survived a reload. Show: All by pads brought all 140 back. Same at all three sizes.

**2.10 PASS. Long lists move with the focus and the focused row is always fully visible.**
Reading: after every input there is exactly one focused item; its box lies inside the window and inside every ancestor that clips; nothing lies over it (probed at seven points); and the ink of each line of its text lies inside every clipping box.
What I did: every song list down and up with wrap (longest: 15 rows built-in, 10 in the real pack, 13 in my made-up pack), every info panel line, 12 pack categories down, up with wrap and zigzag (six are drawn at a time), with a message strip showing, under each sort and the filter, after a wheel scroll, after returning from Results to the Library, and after resizing the window with the focus on the last row.
Seen: 0 failures in about 2,800 states per size in the walks and about 2,000 per size under sort and filter. The only flags my check raised were two titles made of one unbroken string of 76 and 104 characters: the title is held to two lines and ends in "…", so text is shortened, but the row itself is whole and inside the list. I count that as shortening, not as a row cut off.

## Concerns outside the tests

1. One-bar charts get a one-bar preview. Four pack charts (all in Fills) are one bar long; the preview plays that one bar once. Read to the letter, "a two-bar preview" is not met for those four. I passed 2.8 because a chart cannot supply bars it does not have and the test does not ask for looping, but the plan's owner should decide whether a one-bar fill should play twice.
2. A preview can begin with a long silence. One pack build starts with a rest: the first sound came 4.1 s after the focus landed (3.1 s into the preview). A one-bar fill first sounded at 2.7 s. A player may take that as "no preview".
3. A song quit with Escape is not logged (the log did not grow after 3.5 s of play), so it still counts as not played. The README's definition says "whole or part"; in practice only a finished run counts.
4. Titles are shortened in the Library to eight words (ten in the info panel) or to two lines, and the full title is not shown anywhere in the Library. Two songs that share their first eight words look the same in the list.
5. The info panel shows at most five links and 32 words of tip. No built-in chart is affected (the most is 5 links and 29 words), but an imported chart with more loses the rest without a sign.
6. The headings appear as Lessons, Worship pack, My songs, Rudiments, not in the order the test lists them. The test does not ask for an order.
7. With no pack and no songs of your own, Select on "Worship pack" or "My songs" leaves the Library for Settings, My songs. I did not test what follows there.
8. Info is offered on categories and songs only. A heading has no Info, and a heading with a single category (My songs) has no category panel.
9. The chart counter always shows the whole library, also while the filter hides songs.
10. Every preview test was made after the Connect kit click, which is the click Chrome needs before a page may make sound. I did not test a session with no click or key at all (for example a kit that reconnects by itself after a reload); the README says a preview cannot sound then.
11. With a message strip showing at 1280 by 720, a two-line focused title's line box is 3 px taller than its row. No ink was cut in any case I measured.
12. Limits of my own checks: a MIDI file with an accented name could not be imported in the test browser (Playwright never fired the file input's change event, so the app was not reached); the Settings walk covers what pads can reach, not the chart editor's fields; text drawn on the Play canvas was not measured; two worst-case word counts use an injected message, as said under 2.2.
13. Sizes outside the three (1024 by 600, 800 by 600, 1366 by 768, 1280 by 600, 2560 by 1440): no page scroll and the focused row whole, checked on one list only.

## Scripts

All in `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M2-r4/`. Run from that folder, one at a time. Each writes an `out_*.json` beside it.

- `/tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M2-r4/h.js`: harness (MIDI stand-in, audio tap, network refusal, DOM measurements, MIDI file maker).
- `node s1_walk.js <0|1|2> <A|B|C>`: full pad walk of the Library (2.1 to 2.7, 2.10). About 10 to 20 s each.
- `node s2_flow.js <0|1|2>`: Home, Library, Ready, Play, Results in real time, worst-case word counts. About 90 s.
- `node s3_links.js`: v2 links and tips against the walk results (run after the A and B walks).
- `node s4_preview.js <0|1|2> [full]`: preview by sound; `full` adds every chart (about 5 minutes; its walk misses Lessons). `node s4b_preview.js`: Lessons and the two late-starting pack charts.
- `node s5_sortfilter.js <0|1|2>`: sort and filter by mouse and by pads, real plays. About 2 minutes.
- `node s6_misc.js <0|1|2>`: counts, Settings text sizes, Info by key and mouse, resize, wheel.
- `node s7_extra.js <0|1|2>`: 12 categories, info panel upward, Setlist and Progress text sizes.
- `node s8_hostile.js`: an imported chart with a long tip, 8 links and markup in its title.
- `node s9_tiphidden.js`: tips and links absent from Home, Ready, Play and Results.
- `explore.js`, `dbg1.js` to `dbg4.js`: first look and the checks behind concerns 4 and 11.
- Test files I made myself are under `own/` in that folder (MIDI files and one chart JSON of my own; no pack data).
