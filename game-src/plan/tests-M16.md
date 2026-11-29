# M16: Voxel barn skin (tests written 24 November 2026 from Michael's request and his three mockups)

Michael's words: "a complete user interface overhaul to match with these mockups ... the crowd to be cheering when you
do well, and ... booing when you do bad ... the note highway to have ... nice polished 3D imagery, but I still want the
kick drum to be a bar that goes all the way across all the notes, and I want the notes to glow when you have a correct
hit, and to turn orange when you're early or late, and red when you miss."

16.1 Play shows a blocky barn stage behind the highway: wooden planks and beams, stone pillars, hanging lanterns that
     glow, teal banners with a drum emblem and windows; it is drawn by the app itself (no image file, no request
     other than the app file) and shows no name, logo or character from another game.
16.2 A blocky crowd of at least 20 people stands on both sides of the highway and along a balcony, each person with
     their own look; while the playing is neither good nor bad they move with the beat.
16.3 After 16 notes hit in a row the crowd cheers (arms up, jumping) within one second and the light turns warm; with
     Effects on Full, confetti falls each time the streak passes a multiple of 25.
16.4 After a run of misses the crowd boos within one second (thumbs down, angry faces, cooler light), and within five
     seconds at least one tomato is thrown, lands beside the highway (not on a lane) and splats. With Effects on
     Reduced no tomato or confetti is drawn, and the crowd still changes pose.
16.5 The highway has eight lanes, Hi-hat, Crash 1, Snare, Tom 1, Tom 2, Tom 3, Crash 2, Ride, each in its own colour,
     drawn as a lit 3D scene in true perspective (Michael, 24 November: "I want it to look three dimensional ... actual
     modeled assets"): the floor is a light satin surface on which each note casts a shadow; drum notes are modelled
     small drums (coloured shell, lighter head, chrome hoop) whose sides are visible, cymbal notes are metal discs with a
     bell; each lane has a home plate at the hit line (chrome hoop or ring with a glowing inner frame in the lane colour)
     and a name plate in the lane colour below it, in smooth (not pixel) type. The kick is one bar across all eight
     lanes that always lies beneath every other note and passes under the home plates; no note looks see-through over it.
     The flat view (Settings, Highway: Flat) still works.
16.6 A hit within 75 ms makes the note light up in its own colour at the hit line; a hit 76 to 120 ms off turns the
     note orange and the word Early or Late (by which side) appears; a missed note turns red and slides on past the hit
     line with the word Miss. A Perfect hit shows Perfect!.
16.7 While playing: a streak banner at the top centre with the judgement word under it, the score in a box at the top
     right with the multiplier under it, the star meter at the top left.
16.8 Library rows are wooden signs; the song in focus shows its own pixel art and its BPM on the right; Ready and the
     Home Continue tile show the same art for the same song; different songs get different art, the same song the same
     art after a reload.
16.9 Timing and scoring are unchanged: the Stage 1 to 5 rigs pass (with the amendments to 4.1, 4.4, 4.6, 4.8a, 5.2 and 5.3
     described in rig/README.md), and frame times on the densest chart at 1920 by 1080 still meet 5.7.
16.10 Every menu screen keeps the wooden look at 1280 by 720, 1440 by 800 and 1920 by 1080 with no text spilling out
     of its box; the page itself never scrolls, and no part of a screen scrolls that did not already scroll in the app
     before this milestone (the Stage 1 layout tests still pass). (Clarified after round 1: the Settings right-hand pane
     has scrolled with the pads by design since Stage 1, for long lists such as Kit; the original wording "nothing
     scrolling" did not mean to forbid that. A new scrolling region, such as the Settings rail at 1440 by 800 in round 1,
     still fails.)
