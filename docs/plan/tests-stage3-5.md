# Frozen tests, Stages 3 to 5 (copied from the plan doc 2026-11-17; the plan doc is the authority)
## M8 Pack import
8.1 One Add pack action on the folder imports all 50 files with no per-file prompt, and reports 50 imported and 0 failed
8.2 The six folders become six Library categories with the pack's own titles: 10, 10, 6, 10, 10 and 4 charts
8.3 For every file, the hits per drum match the M0 reference count exactly, where two snare notes at the same moment count as one hit (2,945 hits across the pack). Amended 12 November 2026
8.4 Notes map as follows: 36 kick, 38 and 40 snare, 42 closed hi-hat, 46 open hi-hat, 48 and 50 Tom 1, 45 Tom 2, 41 and 43 Tom 3, 49 Crash 1, 57 Crash 2, 51 and 52 ride
8.5 Tempo and velocity of every note match the file, so ghost notes and accents display
8.6 Every hit sits on a 16th, 32nd or triplet position, and no two notes on one drum are merged, except two snare notes at the same moment, which become one hit at the louder of the two volumes. Amended 12 November 2026
8.7 Each chart is a whole number of bars, so it loops with no gap
8.8 The pack survives a reload and a browser restart, is included in the backup file, and importing twice creates no duplicates
8.9 The built app file and the source folder contain none of the pack's note data
## M9 Loop and fill practice
9.1 Pack grooves open in loop mode by default, with a pass counter and stars for each pass
9.2 A fill plays as three bars of a groove, the fill, then a crash on beat one of the next bar
9.3 The groove under a fill can be changed to any pack or built-in 4/4 groove, and both play at one tempo
9.4 A Listen first pass plays the pattern with sound and takes no score
9.5 Every chart, built-in and pack, has a difficulty from 1 to 5 from one published formula
9.6 The reviewer recomputes the difficulty of 10 charts by hand from the formula and matches all 10
## M10 Song builder
10.1 A song form of up to 12 named sections can be built from any grooves, builds and fills, each with a bar count
10.2 All blocks play at the song's tempo, whatever tempo they were written at
10.3 An End with fill option replaces the last bar of a section with a chosen fill
10.4 The built song is saved under My songs, behaves like any other chart, and survives MIDI export and re-import with the same notes
10.5 Three starter forms ship using only built-in grooves, so the builder works without the pack
10.6 A built song can be added to the setlist and practised by section
## M11 Content cleanup
11.1 All 40 rudiments match the official PAS International Drum Rudiments sheet for sticking, accents, grace notes and note values, with a 40-row comparison in the review report
11.2 Every built-in chart has exactly one tip of 12 words or fewer
11.3 Every chart title is 28 characters or fewer and fits its row without wrapping
11.4 Every tutorial link opens a video whose title and channel match what the game shows
11.5 Built-in charts still build with no errors, and each survives MIDI export and re-import
## M12 Career path and warm-up
12.1 A path of 8 tiers orders charts by difficulty and mixes grooves, rudiments and pack loops
12.2 A tier opens when 4 of the charts in the tier before it have 3 stars or more, and Settings can open all tiers
12.3 Continue on Home starts the next unfinished chart in the path
12.4 Total stars and tier progress are shown on Home and survive a reload
12.5 Warm-up builds a five-minute set of one rudiment, one groove and the weakest recent section
12.6 Given the same practice log, Warm-up always picks the same set
## M13 Setlist, progress and My songs
13.1 A setlist plays through song after song with one input between songs
13.2 Each setlist song shows a readiness meter, and the list is ordered and edited with pads
13.3 The progress screen shows streak, minutes this week, total stars and a 14-day chart in 80 words or fewer
13.4 My songs is a Library category, and MIDI import, audio attach and the editor are reachable from it
13.5 The chart editor still works with the mouse. It is exempt from the word, scroll and pad rules
## M14 Nothing lost
14.1 The v2 data snapshot loads with pad mapping, every logged run, user charts, setlist and attached audio intact
14.2 20 scripted performances score the same percentage and stars as in v2
14.3 Charts in 4/4, 3/4, 6/8 and 12/8 all play and score
14.4 Cross-stick, open hi-hat, ride bell and grace notes are detected and scored as in v2
14.5 An attached recording stays within 30 ms of the chart at 100% and 75% tempo
14.6 Latency calibration, EZdrummer MIDI output, pad sounds, pad forwarding, kit learn, the MIDI monitor, and backup and restore all work
14.7 The app is one file that opens from disk and makes no network requests
## M15 Robustness
15.1 A crawl of every screen plus 10 full songs produces no console errors or warnings
15.2 After 30 minutes in loop mode, memory has grown under 20 MB and frame times have not drifted
15.3 Resizing the window or toggling full screen mid-song leaves the layout correct
15.4 With browser storage blocked, the game still plays and warns once
15.5 In a browser without Web MIDI, the game shows one line saying so and still runs from the keyboard
