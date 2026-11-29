# Song transcription helper: setup on your Mac

This turns a song file you own into a draft drum chart for Drum Hero. It runs entirely on your Mac. Nothing is uploaded anywhere.

**Status: the AI part is untested.** The chart-writing half of the script is tested and its output imports cleanly into Drum Hero. The three AI models (Demucs, ADTOF, beat_this) could not be installed or run where the script was written, so the first run on your Mac is the real test. If a step fails, copy the error text back into the thread.

## What to expect

- Kick and snare usually come out well. Hi-hat and cymbals are less reliable, and ghost notes are often missed.
- ADTOF only knows five sounds: kick, snare, hi-hat, toms and cymbals. Every tom lands on one tom lane and every cymbal on one cymbal lane, so you sort those out in the chart editor.
- Plan on 15 to 30 minutes of fixing per song in the editor. It is a head start, not a finished chart.

## One-time install (about 15 minutes, roughly 3 GB of downloads)

Open Terminal and paste these one block at a time.

1. Install Homebrew if you do not have it (see https://brew.sh), then:

```
brew install python@3.11 ffmpeg git
```

2. Make a private Python environment for the helper:

```
mkdir -p ~/DrumHeroHelper && cd ~/DrumHeroHelper
python3.11 -m venv venv
source venv/bin/activate
pip install -U pip
```

3. Install the three models:

```
pip install -U demucs
pip install beat-this tqdm einops soxr rotary-embedding-torch
git clone https://github.com/xavriley/ADTOF-pytorch
pip install -e ADTOF-pytorch
pip install pretty_midi librosa
```

4. Copy `transcribe.py` into `~/DrumHeroHelper`, then check it:

```
python transcribe.py --selftest
```

It should print "Self-test passed".

## Each time you transcribe a song

```
cd ~/DrumHeroHelper
source venv/bin/activate
python transcribe.py "/path/to/My Song.mp3"
```

Tip: type `python transcribe.py ` and then drag the song file from Finder into the Terminal window to fill in the path.

For a 6/8 or 12/8 song, add `--compound` at the end. The first run downloads the model files, so it takes longer. After that, expect a few minutes per song.

It writes two files next to the song:

- `My Song.drumhero.json` is the chart. It remembers where bar 1 starts in the recording.
- `My Song.drums.mid` is a plain drum MIDI file, in case you want it in EZdrummer or another program.

## Getting it into Drum Hero

1. Open Drum Hero, go to **My songs**, and click **Import chart file**. Pick the `.drumhero.json` file.
2. Click **Attach audio** on the new song and pick the original song file.
3. Click **Edit** to fix wrong notes, move toms and cymbals to the right lanes, and name the sections (for example `1:Intro, 5:Verse, 13:Chorus`).
4. If the chart and the recording feel out of step, nudge **Audio offset** in the editor.

## If something goes wrong

- **"No module named demucs"** or similar: you forgot `source venv/bin/activate` in this Terminal window.
- **The bar lines are off by a beat or two:** the beat finder guessed the wrong downbeat. Fix it with Audio offset in the editor, or tell me which song and I will add a manual option.
- **Notes are snapped to the wrong place:** run again with `--no-quantize` to keep hits exactly where they were played.
- **The song is already a drums-only stem:** add `--no-separate` to skip Demucs.

## Licences

Demucs and beat_this are MIT licensed. The original ADTOF model is released under CC BY-NC-SA 4.0, which means personal, non-commercial use only. Learning songs for your own playing is fine. Only transcribe recordings you own, and keep the charts for your own practice.
