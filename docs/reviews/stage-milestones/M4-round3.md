VERDICT: PASS

# M4 Full-screen stage, review round 3

- App tested: /home/claude/drumhero/dist/index.html, sha256 `46fe83016824955cb6d69c5587376830845263982e683eaa942da13b7add6463` (not rebuilt, not changed).
- Window sizes: 1280 by 720, 1440 by 800, 1920 by 1080. Full screen was tested from each of them (onto a 1920 by 1080 screen for the first two, 2560 by 1440 for the third). Two extra runs used a finer pixel grid (device pixel ratio 2 and 4).
- Browser: Playwright's headless Chromium 153, opened from the file, every non-file request refused (none was attempted: 0 blocked, 0 windows opened). No page errors or console errors in any run.
- Hits were sent as MIDI note-on messages (status 0x99) to the `onmidimessage` handler the app installed on my own stand-in input after its "Connect kit" button was pressed. I counted deliveries and checked that the app reacted (Ready to Play on a Snare hit, score and streak rising).
- All eight tests pass. Three results are close to their limit or rest on a reading that I state below: 4.1 (77% against 75%), 4.5 in the Flat option (half a pixel of clearance for one kind of note) and 4.6 (exactly 15 words at the fullest; count-in not counted as play).

## Tests

### 4.1 No sidebar, highway 75% or more of the window: PASS

Reading used: "highway" is the area of the drawn lanes only, measured in pixels on the app's canvas (per row, from the leftmost to the rightmost pixel that is not the page background), as a share of the whole window. The dark corners beside the perspective lanes do not count. The score, stars and multiplier are see-through text over the picture and were not subtracted.

What I did: started songs with a Snare hit, read the canvas pixels during the count-in, during play, while paused, during the screen shake, in and out of full screen, and listed every visible element on the Play screen.

Observed:
- Canvas box equals the window at every size (0,0,1280,720 / 1440,800 / 1920,1080, and 1920,1080 / 2560,1440 in full screen).
- Visible elements on Play: score, "Streak n", star meter, multiplier and its meter, section name, lane names and count number (count-in only), pause icon (42 by 38 px, bottom right). Nothing else; no side panel. The old version's `<aside>` panel is gone.
- Highway share, Perspective (the default): 77.07% at 1280x720, 77.06% at 1440x800, 77.05% at 1920x1080, 77.05% in full screen. Flat: 100.00%.
- Smallest share during the shake when the multiplier steps up: 76.50%, 76.42%, 76.41% (the lanes move by a few pixels for 160 ms).
- No message strip can sit on Play in the routes I found: with the browser's sound lock imitated, "Click once to turn sound on." appeared on Ready and was gone 0.3 s after the Snare hit that started the song; none appeared after unplug, replug and Resume by pad.

The margin is 2 points. Any later change that puts something solid over the lanes (a message strip is about 3 points) would fail this test.

### 4.2 Full-screen toggle from keyboard and Settings, layout correct in and out: PASS

Reading used: both ways must really switch the browser's full screen on and off, and after each switch, on every screen, the page must fit the new window: no page scrolling, the one screen fills the window, no text outside the window, exactly one focus mark in view, and on Play the canvas matches the window, the lanes reach the window edges, lane names sit on their lanes and the numbers stay inside.

What I did: `m4full.js` at each size, in a headless browser given a screen larger than its window so that full screen really changes the window size. 62 checks per size, all passed at all three sizes.

Observed:
- W (and capital W) on Home, Library (all three levels), Ready, Play during the count-in, Play during the song, the pause menu, Results, Results details and six Settings sections: the window went 1280x720 to 1920x1080 and back (1440x800 to 1920x1080; 1920x1080 to 2560x1440), and the layout checks passed in both states each time.
- W during a song did not pause it or break the run (streak 10, score 1,100 right after), and the canvas was redrawn at the new size: share 77.05 to 77.07%, far/near 0.5403 to 0.5406, lane names within 0.7 px of their lane centres. W while paused kept it paused and redrew the board.
- Settings, Play, "Full screen": Enter switched it on (row read "On", window full) and off; a mouse click did the same. The row followed W ("On" after W) and followed the browser leaving full screen by itself (`exitFullscreen`: row and stored choice went to off).
- A Snare pad hit on that row does not switch (a browser only allows full screen from a key or a click). It showed "That one needs the mouse or the keyboard: click it, or press Enter on it."
- Reload while full: the browser drops full screen (expected). One W went straight back to full screen; the next W left it. In separate reloads, the first other key (Arrow down) and the first click put full screen back, and one W then left it. My reload guard needed 1 or 2 reloads each time; one earlier run at 1440x800 never got its storage back in 15 reloads and was repeated.

Not tested, because this browser cannot show it: Chrome's own handling of the Esc key in full screen, and a real macOS full-screen window. See concerns.

### 4.3 Perspective, far end 60% or less of near width, notes grow, Flat option in Settings: PASS

Reading used: far width is the lane block's width on the top row of the window. I compared it both with the bottom row (the near end) and, more strictly, with the width at the hit line. "Grow" means the drawn width and height of the same note increase on every sample as it comes nearer.

Observed (canvas pixels):
- Lane block width top / hit line / bottom: 692 / 1198 / 1280 px at 1280x720 (0.5406 of the near end, 0.5776 of the hit line); 778 / 1348 / 1440 at 1440x800 (0.5403, 0.5772); 1038 / 1798 / 1920 at 1920x1080 (0.5406, 0.5773). Same in full screen.
- One plain snare note sampled seven times on its way down, width by height: 76x19, 81x20, 86x21, 92x23, 100x25, 108x26, 119x29 px at 1280x720; 96x28 up to 152x44 at 1920x1080. Every lane grew the same way.
- Settings, Play, "Highway" offers Perspective and Flat. I switched it with pads only (Snare, Tom 1, Snare). In Flat the lane block is 1280 px wide on every row and a note stays 133x31 px all the way down (169x46 at 1920x1080). Switching back restored perspective.

### 4.4 Lane order and colours match the kit screen, lane names only at the hit line: PASS

Reading used: order is the left-to-right order of the pad centres in the kit picture (Settings, Kit), with the kick left out because it is not a lane. Colours must be identical values. Names must be at the hit line and nowhere else, and (because of 4.6) not on screen while notes are being played.

Observed:
- Kit picture, left to right, with fill colours read from the rendered picture: Hi-hat rgb(245,208,32), Crash 1 rgb(34,197,94), Snare rgb(232,51,59), Tom 1 rgb(245,208,32), Kick, Tom 2 rgb(47,123,255), Tom 3 rgb(34,197,94), Crash 2 rgb(168,85,247), Ride rgb(47,123,255).
- Lanes, left to right, colour of the centre pixel of a plain note in each lane: f5d020, 22c55e, e8333b, f5d020, 2f7bff, 22c55e, a855f7, 2f7bff. Same order, same colours, at all three sizes and in Flat. Cymbals are diamonds and drums are rounded bars in both places.
- Lane names during the count-in: Hi-hat, Crash 1, Snare, Tom 1, Tom 2, Tom 3, Crash 2, Ride, each centred on its lane (within 0.7 px), top edge 24 px below the hit line at 1280x720 (hit line y 619, names y 643 to 664), 27 px at 800 high, 36 px at 1080 high, directly under the targets. No lane name anywhere else on the screen.
- Names were hidden in every frame sampled during play (0 of about 30,000 frames across the text runs), hidden in the pause menu, and shown again during the count-in after a resume.

### 4.5 At 120 BPM with 16th notes, neighbours in one lane never overlap at default speed: PASS

Reading used: the stricter one on scope: every lane, the largest kinds of note (accents, accented open hi-hat, accented bell, hand marks), both highway options, all three sizes, speed as found in a new profile (1.0×, checked in storage and on the Settings row). "Overlap" means the drawn shapes of two neighbouring notes intersect. I measured the rows of clear lane colour between neighbours down the centre of each lane.

What I did: imported a hand-made chart (120 BPM, three bars of 16ths in all eight lanes; confirmed in the run: 120 BPM, notes 125 ms apart) through the app's own Import chart input and read the canvas on 12 frames per run, with nothing hit.

Observed, smallest clear gap in pixels, over about 1,200 neighbour pairs per run:
- Perspective, 1280x720: 2 px (accented open hi-hat, accented snare and tom at the far end); per lane 2, 4, 2, 7, 8, 2, 8, 3. 1440x800: 3 px. 1920x1080: 3 px. On a four-times finer grid at 1280x720: 2.75 px or more in every lane.
- Flat, all lanes but the hi-hat: 3 to 4 px or more at every size.
- Flat, accented open hi-hat 16ths: the white edges of neighbours come within half a pixel. On an ordinary screen (pixel ratio 1) there is no clear row between them and they read as a chain of diamonds touching tip to tip. On the finer grid the gap is real: 0.5 CSS px at 1280x720 (2 device px at ratio 4), 0.5 at 1440x800 and 0.5 at 1920x1080 (1 device px at ratio 2). They touch but do not overlap, so the test passes; the clearance in Flat for this one kind is too small to see.

### 4.6 Only score, streak, multiplier, section name, star progress (and pass number and accuracy in a loop), 15 words or fewer: PASS

Reading used: "during play" runs from the end of the count-in to the Results screen, including the 1.2 s after the last note. The count-in (the count number and the lane names, 18 to 19 words) and the pause menu (21 to 26 words) are not play. I chose this because test 4.4 requires lane names to appear, which is only possible outside play; if the count-in counted as play this test would fail at 18 words. Words are `document.body.innerText` split on spaces. I also listed every visible text node with the element it belongs to, and recorded every text-drawing call on the canvas.

What I did: sampled once per drawn frame through 13 runs at 1280x720 and 9 at each other size: a lesson with every note hit, a rudiment in Perform mode, a rudiment with nothing hit, a hand-made chart with a 16-word title and 9 and 10-word section names (loop 8 of a section, loop 4 with every third note missed, whole song looped twice), a 30 BPM chart, a 240 BPM chart hit 60 ms late, a lesson with pause, resume, kit unplugged, kit back and a second MIDI input added, and four worship pack charts out of the 50 loaded (shortest in Perform, slowest and fastest looped twice, longest title).

Observed:
- Text elements seen during play, in every run: score, the word "Streak" and its number, multiplier ("x1" to "x4"), section name, and in loops the pass readout ("2/4 67%"). Nothing else. Star progress is a meter with no text. Canvas text calls: 0 in every run. Message strip: never shown. No text outside the window.
- Most words: 5 to 7 outside loops; 9 to 12 in loops of 2 and 4; loop of 8: 14 during the notes and exactly 15 after the last pass settles ("71,100 Streak 192 x4 8/8 100% 100% 100% 100% 100% 100% 100% 100% SECOND EXTREMELY…"). Long section names are cut to three words, two when a loop has more than four passes. Same figures at all three sizes.
- Outside a loop no pass readout was shown.

### 4.7 Accents, ghost notes, cross-stick, open hi-hat, ride bell and grace notes each distinct without text: PASS

Reading used: each kind must differ from a plain note of the same pad, and from the other kinds, by shape, size, fill or position alone, in both highway options and at the far end as well as near the hit line.

What I did: imported a hand-made chart with plain, accent, ghost, cross-stick or open or bell, grace, and the accented form of each, in the hi-hat, crash, snare, tom and ride lanes; measured each note on the canvas and looked at the screenshots.

Observed at 1280x720 (Perspective figures; Flat agrees), against a plain note:
- Accent: taller (34 px against 29 px at the same distance) with a white edge (about 10% of its pixels white on drums, 17% on cymbals; plain 0%).
- Ghost: about half the height and width (59x15 px where a plain note is about 97 wide), drawn at 60% strength (brightness 138 against 229).
- Cross-stick: hollow red bar (dark inside) with a white cross through the centre.
- Open hi-hat: hollow diamond (centre pixel 3a3616 against solid f5d020).
- Ride bell: a small round disc (25 to 27 px wide against 83 px for the ride diamond) with a white centre.
- Grace: the smallest (36x10 px), full strength, and set 0.30 of a lane to the left of centre, where every other kind is centred.
- Accented cross-stick, open hi-hat and bell keep their shape and add the white edge. Kick accents and ghosts are thicker or thinner brackets (accent with a white edge).
- No text is drawn on the canvas (0 calls), so none of this depends on letters.

### 4.8 Nothing copied from an existing game: PASS

Reading used: as the brief sets it, the Play screen's logo, name, fonts, artwork and layout, compared from my own knowledge (no network) with Guitar Hero (including World Tour drums), Rock Band (including Pro Drums), Clone Hero and YARG, Fortnite Festival, Beat Saber, Dance Dance Revolution, Beatmania IIDX and DJMAX, osu!mania, Taiko no Tatsujin, and the drum trainers Melodics and Paradiddle. Shared genre conventions alone do not count as a copy.

Observed on screenshots at all three sizes and in full screen:
- Logo and name: none on the Play screen.
- Fonts: the system interface font (`system-ui, -apple-system, "Segoe UI", sans-serif`) in heavy weights. No game typeface.
- Artwork: none. Flat rectangles, diamonds and discs on a near-black background. No fretboard texture, stage, characters, flames or gems with highlights.
- Layout: a perspective highway to a row of targets is the genre convention shared by Guitar Hero, Rock Band, Clone Hero and Fortnite Festival. This screen differs from each: eight lanes the full width of the window instead of four or five on a narrow central neck, score, streak and stars at the top left, multiplier and its bar at the top right, section name at the top centre, no crowd or energy meter, no star-power bar.
- No close match. The nearest relative is Rock Band's drum highway, and three borrowed conventions are worth knowing about: the kick drawn as an orange bar across all lanes; the pad colours (red snare, yellow hi-hat and tom, blue ride and tom, green crash and floor tom, with cymbals a different shape from drums of the same colour, as in Rock Band Pro Drums); and the multiplier rule (x2, x3, x4 at streaks of 10, 20 and 30, as in Guitar Hero and Rock Band) with a five-star progress meter. These are colours and rules, not a copied logo, name, font, artwork or screen layout.

## Concerns outside the tests

1. **The app's name.** Home and the browser tab read "DRUM HERO" (white and red, system font, no logo artwork). No released game has that exact name, but it follows the pattern of Activision's Guitar Hero, DJ Hero and Band Hero. It is not on the Play screen, so it is outside 4.8 as set, but anyone publishing this should decide on it knowingly.
2. **Flat option, HUD over the lanes.** In Flat the lanes run to the window corners, so the score, "Streak" and stars lie on top of the hi-hat lane's incoming notes and the multiplier on the ride lane's (see shots/16ths-Flat-1280x720.png). In Perspective they sit in the empty corners.
3. **Flat option, accented open hi-hat 16ths touch** (see 4.5): half a pixel of clearance at every size.
4. **Esc in full screen.** Escape is the app's pause and back key. In real Chrome, Esc in full screen leaves full screen and is normally not passed to the page. I could not test this here. Space still pauses. Worth a check at the real kit.
5. **Settings row after a reload.** After a reload with the choice kept, the row reads "Full screen On" while the window is not full screen, until the first key press or click puts it back. Reached by pads alone it stays wrong, and a pad cannot fix it.
6. **Full screen cannot be switched by pad** from Settings. This is a browser rule and the app says so; the test asks only for keyboard and Settings.
7. **Grace notes overlap their main note** by design (a flam's small note sits 30 ms ahead and to the left, partly over the main note; the two grace notes of a drag overlap each other). Test 4.5 is about 16th notes, so this is not counted there.
8. **Star meter starts with one star lit** at score 0, before any note, and a run with every note missed still ends on one star.
9. **Pad strokes still count in the pause menu.** After the first 500 ms of a pause, a Snare stroke presses Resume. A player who keeps drumming after pausing will resume by accident. In my first full-screen runs this is what un-paused the song (my simulated drummer kept playing); it was not caused by W.
10. **Settings, Kit** has more mapping rows than fit; the lower rows are scrolled out of view inside the pane at every size, windowed and full. Not a full-screen fault.
11. **Limits of this review.** Full screen was exercised in headless Chromium with an enlarged virtual screen, not on macOS. The browser's sound lock does not exist in this test browser and was imitated for the message-strip check. Only 4 of the 50 pack charts were played. No MIDI-imported song other than the pack was played. The pack was read in place by the app only; nothing from it was copied.

## Scripts

All in /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/ (run from that folder; one at a time).

- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/lib.js : browser, stand-in MIDI kit, request blocking, canvas-text recorder.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/nav.js : menu navigation by pads. probe.js : canvas pixel measurements. collector.js : per-frame text sampler.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/mkcharts.js : `node mkcharts.js` writes the hand-made charts (chart-*.json).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/m4a.js : `node m4a.js 1280 720` (tests 4.1, 4.3, 4.4, 4.5, 4.7; about 90 s a size). Output kept in out-m4a-*.txt.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/m4dsf.js : `node m4dsf.js 1280 720 4 Flat` (4.5 on a finer pixel grid; last argument Flat or Perspective).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/m4shake.js : `node m4shake.js 1280 720` (4.1 during the shake).
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/m4full.js : `node m4full.js 1280 720 1920 1080` (4.2; window size then screen size; about 2.5 minutes). Output in out-full-*.txt.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/m4text.js : `node m4text.js 1280 720 pack` (4.6; `pack` adds the worship pack runs; about 6 minutes). Output in out-text-*.txt.
- /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/m4banner.js and m4banner2.js : `node m4banner2.js` (message strip and Play, with the sound lock imitated).
- Screenshots: /tmp/claude-0/-home-claude/9964ab02-faa2-5cb7-8dca-33fcc1d08d83/scratchpad/review-M4-r3/shots/
