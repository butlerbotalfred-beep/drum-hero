#!/usr/bin/env python3
"""Drum Hero transcription helper.

Turns a song you own into a draft drum chart for Drum Hero. Everything runs on this Mac.

    python transcribe.py "My Song.mp3"
    python transcribe.py "My Song.mp3" --compound      # for 6/8 and 12/8 songs
    python transcribe.py --selftest                    # checks the chart writer without any AI models

It writes two files next to the song:
    My Song.drumhero.json   import with "Import chart file" in My songs (keeps the audio offset)
    My Song.drums.mid       a plain drum MIDI file for any other program

Steps: Demucs separates the drum stem, ADTOF transcribes it, beat_this finds beats and bar lines,
then the hits are snapped to a grid. Expect a draft that needs fixing in the chart editor.
See transcription-setup.md for the one-time install.
"""
import argparse, json, os, struct, subprocess, sys, tempfile

# ADTOF's five classes arrive as General MIDI notes; anything else in this table is accepted too.
GM = {35: ('kick', None), 36: ('kick', None), 37: ('snare', 'xstick'), 38: ('snare', None), 40: ('snare', None),
      41: ('tom3', None), 43: ('tom3', None), 45: ('tom2', None), 47: ('tom2', None), 48: ('tom1', None), 50: ('tom1', None),
      42: ('hihat', None), 44: ('hhpedal', None), 46: ('hihat', 'open'), 49: ('crash1', None), 57: ('crash2', None),
      51: ('ride', None), 53: ('ride', 'bell')}
OUT_NOTE = {('kick', None): 36, ('snare', None): 38, ('snare', 'xstick'): 37, ('tom1', None): 48, ('tom2', None): 45, ('tom3', None): 43,
            ('hihat', None): 42, ('hihat', 'open'): 46, ('hhpedal', None): 44, ('crash1', None): 49, ('crash2', None): 57,
            ('ride', None): 51, ('ride', 'bell'): 53}


def median(xs):
    s = sorted(xs)
    return s[len(s) // 2] if s else 0.0


def beats_per_bar(beats, downbeats):
    """Most common number of beats between two downbeats."""
    counts = {}
    for a, b in zip(downbeats, downbeats[1:]):
        n = sum(1 for t in beats if a - 0.02 <= t < b - 0.02)
        if 1 <= n <= 12:
            counts[n] = counts.get(n, 0) + 1
    return max(counts, key=counts.get) if counts else 4


def build_chart(title, hits, beats, downbeats, compound=False, quantize=True):
    """hits: [(seconds, midi_note, velocity)], beats/downbeats: seconds. Returns a Drum Hero chart dict."""
    beats = sorted(float(b) for b in beats)
    if len(beats) < 4:
        raise SystemExit('Fewer than four beats were found, so no chart could be made.')
    downbeats = sorted(float(d) for d in downbeats)
    per_bar = beats_per_bar(beats, downbeats) if len(downbeats) > 1 else 4
    # Start the chart on the first downbeat that is also a beat.
    first = 0
    if downbeats:
        first = min(range(len(beats)), key=lambda i: abs(beats[i] - downbeats[0]))
    beats = beats[first:]
    t0 = beats[0]
    # A song played to a click gets one steady tempo; anything else keeps a tempo change per beat.
    n = len(beats)
    period = (beats[-1] - beats[0]) / (n - 1)
    steady = max(abs(beats[i] - (t0 + i * period)) for i in range(n)) < 0.035
    if steady:
        grid = [t0 + i * period for i in range(n)]
    else:
        grid = beats
    last_gap = grid[-1] - grid[-2]

    def position(t):
        """Seconds to a position in beats, interpolating between tracked beats."""
        if t >= grid[-1]:
            return (n - 1) + (t - grid[-1]) / last_gap
        lo, hi = 0, n - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if grid[mid] <= t:
                lo = mid
            else:
                hi = mid
        return lo + (t - grid[lo]) / (grid[hi] - grid[lo])

    steps = [k / 6 for k in range(7)] if compound else sorted({k / 4 for k in range(5)} | {k / 3 for k in range(4)})
    notes, seen = [], set()
    for t, pitch, vel in hits:
        if pitch not in GM or t < t0 - 0.06:
            continue
        p = max(0.0, position(t))
        if quantize:
            whole = int(p)
            p = whole + min(steps, key=lambda s: abs((p - whole) - s))
        pad, art = GM[pitch]
        key = (pad, art, round(p, 4))
        if key in seen:
            continue
        seen.add(key)
        note = {'p': round(p, 4), 'pad': pad, 'v': int(max(12, min(127, vel)))}
        if art:
            note['art'] = art
        notes.append(note)
    notes.sort(key=lambda x: x['p'])
    if not notes:
        raise SystemExit('No drum hits were found in that track.')
    bpm = 60.0 / period
    chart = {'title': title, 'pack': 'My songs', 'user': True,
             'ts': ('%d/8' % (per_bar * 3)) if compound else ('%d/4' % per_bar),
             'pulses': per_bar, 'sub': 6 if compound else 4, 'bpm': round(bpm, 2),
             'bars': int(notes[-1]['p'] // per_bar) + 1, 'notes': notes,
             'sections': [{'name': 'Song', 'bar': 0}], 'audioOffset': round(t0 * 1000)}
    if not steady:
        tempo = []
        for i in range(n - 1):
            b = 60.0 / (grid[i + 1] - grid[i])
            if not tempo or abs(tempo[-1]['bpm'] - b) > 0.05:
                tempo.append({'p': i, 'bpm': round(b, 3)})
        chart['tempo'] = tempo
    return chart


def vlq(v):
    out = [v & 0x7F]
    v >>= 7
    while v:
        out.insert(0, (v & 0x7F) | 0x80)
        v >>= 7
    return bytes(out)


def chart_to_midi(chart):
    """A type 0 MIDI file. One chart beat is one quarter note, or a dotted quarter in compound time."""
    ppq = 480
    compound = chart['ts'].endswith('/8')
    ticks = int(ppq * 1.5) if compound else ppq
    num, den = (int(x) for x in chart['ts'].split('/'))
    ev = [(0, 0, bytes([0xFF, 0x58, 4, num, {4: 2, 8: 3}[den], 24, 8]))]
    for t in chart.get('tempo') or [{'p': 0, 'bpm': chart['bpm']}]:
        us = int(round(60e6 / (t['bpm'] * ticks / ppq)))
        ev.append((int(round(t['p'] * ticks)), 1, bytes([0xFF, 0x51, 3]) + us.to_bytes(3, 'big')))
    for nt in chart['notes']:
        tick = int(round(nt['p'] * ticks))
        pitch = OUT_NOTE[(nt['pad'], nt.get('art'))]
        ev.append((tick, 3, bytes([0x99, pitch, nt['v']])))
        ev.append((tick + 60, 2, bytes([0x89, pitch, 0])))
    ev.sort(key=lambda e: (e[0], e[1]))
    body, last = b'', 0
    for tick, _, data in ev:
        body += vlq(tick - last) + data
        last = tick
    body += b'\x00\xFF\x2F\x00'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, ppq) + b'MTrk' + struct.pack('>I', len(body)) + body


def separate_drums(audio, workdir):
    print('1/4  Separating the drums with Demucs (a few minutes on the first run)...')
    cmd = [sys.executable, '-m', 'demucs', '--two-stems=drums', '-n', 'htdemucs', '-o', workdir, audio]
    if subprocess.run(cmd).returncode != 0:
        raise SystemExit('Demucs failed. Check the install steps in transcription-setup.md.')
    stem = os.path.join(workdir, 'htdemucs', os.path.splitext(os.path.basename(audio))[0], 'drums.wav')
    if not os.path.exists(stem):
        raise SystemExit('Demucs finished but drums.wav was not found at ' + stem)
    return stem


def transcribe(stem, workdir):
    print('2/4  Transcribing the drum stem with ADTOF...')
    try:
        from adtof_pytorch import transcribe_to_midi
        import pretty_midi
    except ImportError as e:
        raise SystemExit('ADTOF-pytorch is not installed (%s). See transcription-setup.md.' % e)
    raw = os.path.join(workdir, 'raw.mid')
    transcribe_to_midi(stem, raw)
    hits = []
    for inst in pretty_midi.PrettyMIDI(raw).instruments:
        for nt in inst.notes:
            hits.append((nt.start, nt.pitch, nt.velocity))
    return sorted(hits)


def loudness_velocities(stem, hits):
    """ADTOF gives no reliable loudness, so estimate it from the drum stem: peak level just after each hit,
    scaled within each drum so its loudest hits land near 118."""
    print('3/4  Estimating how hard each hit was played...')
    try:
        import librosa, numpy as np
    except ImportError:
        return hits
    y, sr = librosa.load(stem, sr=22050, mono=True)
    peaks = []
    for t, pitch, _ in hits:
        a = int(t * sr)
        seg = y[a:a + int(0.04 * sr)]
        peaks.append(float(np.max(np.abs(seg))) if len(seg) else 0.0)
    out = []
    for i, (t, pitch, _) in enumerate(hits):
        same = sorted(p for p, h in zip(peaks, hits) if h[1] == pitch)
        ref = same[int(len(same) * 0.95)] if same else 1.0
        ratio = min(1.0, peaks[i] / ref) if ref > 0 else 1.0
        out.append((t, pitch, int(30 + 88 * ratio ** 0.6)))
    return out


def find_beats(audio):
    print('4/4  Finding beats and bar lines with beat_this...')
    try:
        from beat_this.inference import File2Beats
    except ImportError as e:
        raise SystemExit('beat_this is not installed (%s). See transcription-setup.md.' % e)
    beats, downbeats = File2Beats(checkpoint_path='final0', device='cpu', dbn=False)(audio)
    return list(beats), list(downbeats)


def selftest():
    # A steady 100 BPM song that starts 0.5 s into the audio, with slightly loose playing.
    period, t0 = 0.6, 0.5
    beats = [t0 + i * period for i in range(32)]
    downbeats = beats[::4]
    hits = []
    for i in range(32):
        hits.append((beats[i] + 0.008, 42, 80))
        hits.append((beats[i] + period / 2 - 0.01, 42, 60))
        if i % 4 == 0:
            hits.append((beats[i] - 0.012, 35, 110))
        if i % 4 in (1, 3):
            hits.append((beats[i] + 0.015, 38, 115))
    chart = build_chart('selftest', hits, beats, downbeats)
    assert chart['ts'] == '4/4' and chart['pulses'] == 4, chart['ts']
    assert abs(chart['bpm'] - 100) < 0.01 and 'tempo' not in chart, chart['bpm']
    assert chart['audioOffset'] == 500 and chart['bars'] == 8, (chart['audioOffset'], chart['bars'])
    assert all(abs(n['p'] * 4 - round(n['p'] * 4)) < 1e-6 for n in chart['notes'])
    assert len(chart['notes']) == 32 * 2 + 8 + 16, len(chart['notes'])
    # A song that speeds up gets a tempo map.
    t, beats2 = 0.0, []
    for i in range(24):
        beats2.append(t)
        t += 0.6 - i * 0.004
    wob = build_chart('wobble', [(b, 36, 100) for b in beats2], beats2, beats2[::3])
    assert wob['pulses'] == 3 and len(wob['tempo']) > 10
    assert all(abs(n['p'] - round(n['p'])) < 1e-6 for n in wob['notes'])
    six = build_chart('six', [(b + 0.2, 42, 80) for b in beats[:8]], beats[:8], beats[:8:2], compound=True)
    assert six['ts'] == '6/8' and six['pulses'] == 2 and six['sub'] == 6
    mid = chart_to_midi(chart)
    assert mid[:4] == b'MThd' and mid[14:18] == b'MTrk'
    out = os.path.join(tempfile.gettempdir(), 'drumhero-selftest')
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, 'selftest.drumhero.json'), 'w') as f:
        json.dump(chart, f)
    with open(os.path.join(out, 'selftest.drums.mid'), 'wb') as f:
        f.write(mid)
    with open(os.path.join(out, 'six.drums.mid'), 'wb') as f:
        f.write(chart_to_midi(six))
    print('Self-test passed. Sample files are in', out)


def main():
    ap = argparse.ArgumentParser(description='Make a draft Drum Hero chart from a song.')
    ap.add_argument('audio', nargs='?', help='the song file (wav, mp3, m4a, flac)')
    ap.add_argument('--compound', action='store_true', help='the song is in 6/8 or 12/8')
    ap.add_argument('--no-separate', action='store_true', help='the file is already a drums-only stem')
    ap.add_argument('--no-quantize', action='store_true', help='keep hits where they were played instead of snapping to a grid')
    ap.add_argument('--selftest', action='store_true', help='check the chart writer and exit')
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    if not a.audio or not os.path.exists(a.audio):
        ap.error('give the path to a song file')
    audio = os.path.abspath(a.audio)
    base = os.path.splitext(audio)[0]
    with tempfile.TemporaryDirectory() as work:
        stem = audio if a.no_separate else separate_drums(audio, work)
        hits = loudness_velocities(stem, transcribe(stem, work))
        beats, downbeats = find_beats(audio)
    chart = build_chart(os.path.basename(base), hits, beats, downbeats, compound=a.compound, quantize=not a.no_quantize)
    with open(base + '.drumhero.json', 'w') as f:
        json.dump(chart, f)
    with open(base + '.drums.mid', 'wb') as f:
        f.write(chart_to_midi(chart))
    print('\nDone: %d hits over %d bars, %s at about %d BPM%s.' % (len(chart['notes']), chart['bars'], chart['ts'], round(chart['bpm']),
          ' with tempo changes' if 'tempo' in chart else ''))
    print('Chart:', base + '.drumhero.json')
    print('MIDI: ', base + '.drums.mid')
    print('In Drum Hero: My songs, Import chart file, then Attach audio and pick the original song.')


if __name__ == '__main__':
    main()
