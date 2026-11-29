# Builds an original full-band backing (no drums) for the Rob Brown tom-beat lessons.
# Drums are our own: every written note of the chart, on a steady tempo, played on the game's kit (Rob Brown's
# recorded drums are no longer used). The band plays to the same steady clock.
#   python make_band.py            -> out/robbrown-band/<key>.{band,drums,mix}.wav and <key>.stems.wav (4 channels)
# Sounds: GeneralUser GS soundfont (free licence) rendered with FluidSynth. Music: original parts written here.
import json, os, subprocess, sys
import numpy as np, mido, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GAME_LESSONS = os.path.join(os.path.dirname(ROOT), 'game', 'lessons')
OUT = os.path.join(ROOT, 'out', 'robbrown-band')
SF2 = '/Users/AlfredOS/acestep/soundfonts/GeneralUser-GS.sf2'
SR = 44100
rng = np.random.default_rng(7)

NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'sus4': (0, 5, 7), 'add9': (0, 4, 7, 14), 'sus2': (0, 2, 7), '5': (0, 7)}

def chord(name):
    r = name[:2] if len(name) > 1 and name[1] in '#b' else name[:1]
    return NOTE[r], QUAL[name[len(r):]]

def tones(name, lo, hi):
    root, q = chord(name)
    pcs = {(root + i) % 12 for i in q}
    return [n for n in range(lo, hi + 1) if n % 12 in pcs]

def bass_note(name, lo=33):
    root, _ = chord(name)
    n = lo + ((root - lo) % 12)
    return n

# ---------- timing ----------
class Clock:
    """Maps chart beats to seconds in the lesson clip, following the chart's tempo map."""
    def __init__(self, c):
        tm = sorted(c['tempo'], key=lambda x: x['p']) if c.get('tempo') else [{'p': 0, 'bpm': c['bpm']}]
        nb = c['bars'] * 4
        def t_of(p):
            t = 0.0
            for i, s in enumerate(tm):
                e = tm[i + 1]['p'] if i + 1 < len(tm) else 1e9
                if p <= s['p']: break
                t += (min(p, e) - s['p']) * 60 / s['bpm']
            return t
        T = np.array([t_of(p) for p in range(nb + 1)])
        # Half the human push and pull, half a smooth local grid: tight with the drummer, never ragged.
        S = np.array([np.polyval(np.polyfit(np.arange(max(0, i - 6), min(len(T), i + 7)), T[max(0, i - 6):min(len(T), i + 7)], 1), i) for i in range(len(T))])
        self.B = 0.5 * T + 0.5 * S
        self.off = (c.get('audioOffset') or 0) / 1000
        self.nb = nb
        self.spb = (self.B[-1] - self.B[0]) / nb
    def __call__(self, b):
        B = self.B
        if b <= 0: return self.off + B[0] + b * (B[1] - B[0])
        if b >= self.nb: return self.off + B[-1] + (b - self.nb) * (B[-1] - B[-2])
        i = int(b); f = b - i
        return self.off + B[i] + f * (B[i + 1] - B[i])

# ---------- MIDI writing (absolute seconds) ----------
TPB, US = 960, 500000          # 120 BPM file tempo: 1920 ticks per second
def sec2tick(s): return int(round(s * TPB * 1e6 / US))

class Part:
    def __init__(self, program, ch=0, pan=64, rev=40, cho=0, vol=100):
        self.ev = []  # (sec, order, msg)
        self.ch = ch
        for cc, v in ((7, vol), (10, pan), (91, rev), (93, cho), (11, 127)):
            self.ev.append((0, 0, mido.Message('control_change', channel=ch, control=cc, value=v)))
        self.ev.append((0, 0, mido.Message('program_change', channel=ch, program=program)))
    def note(self, t, dur, n, v, jitter=0.0):
        if jitter: t += rng.normal(0, jitter)
        t = max(0.0, t); v = int(np.clip(v + rng.normal(0, 4), 1, 127))
        self.ev.append((t, 2, mido.Message('note_on', channel=self.ch, note=int(n), velocity=v)))
        self.ev.append((t + dur, 1, mido.Message('note_off', channel=self.ch, note=int(n), velocity=0)))
    def cc(self, t, num, val):
        self.ev.append((max(0.0, t), 0, mido.Message('control_change', channel=self.ch, control=num, value=int(np.clip(val, 0, 127)))))
    def ramp(self, t0, t1, v0, v1, num=11, steps=40):
        for k in range(steps + 1):
            self.cc(t0 + (t1 - t0) * k / steps, num, v0 + (v1 - v0) * k / steps)
    def save(self, path):
        mf = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mf.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=US))
        last = 0
        for t, _, m in sorted(self.ev, key=lambda e: (e[0], e[1])):
            tk = sec2tick(t); tr.append(m.copy(time=tk - last)); last = tk
        mf.save(path)

# BAND_SOUNDS=hq: the same score through larger free libraries (Salamander Grand Piano for piano, MuseScore General
# for the rest); files get a '.hq' suffix and the game's lesson files are left alone.
HQ = os.environ.get('BAND_SOUNDS') == 'hq'
SFD = os.path.join(HERE, 'soundfonts')
def font_for(name):
    if not HQ: return SF2
    if name == 'pno': return os.path.join(SFD, 'SalamanderGrandPiano.sf2')
    return os.path.join(SFD, 'MuseScore_General.sf3')

def render(part, path_mid, path_wav, length, font=None):
    part.save(path_mid)
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.5', '-r', str(SR), '-o', 'synth.polyphony=1024', '-F', path_wav, font or SF2, path_mid], check=True, stdout=subprocess.DEVNULL)
    a, sr = sf.read(path_wav, dtype='float32', always_2d=True)
    assert sr == SR
    n = int(length * SR)
    a = a[:n] if len(a) >= n else np.vstack([a, np.zeros((n - len(a), 2), np.float32)])
    return a

def dotted_delay(a, d, fb=0.38, mix=0.32, taps=5, lp=0.35):
    """Worship-style dotted-eighth echo: each repeat a bit darker, alternating left/right."""
    out = a.copy(); x = a.copy(); n = int(d * SR)
    for k in range(1, taps + 1):
        y = np.zeros_like(x); y[n:] = x[:-n]
        for ch in range(2):  # one-pole low-pass per repeat
            s = y[:, ch]; z = np.empty_like(s); acc = 0.0
            # vectorised one-pole via lfilter
            from scipy.signal import lfilter
            z = lfilter([1 - lp], [1, -lp], s)
            y[:, ch] = z
        y *= fb if k > 1 else 1.0
        x = y
        g = mix * (fb ** (k - 1))
        pan = (0.35, 1.0) if k % 2 else (1.0, 0.35)
        out[:, 0] += x[:, 0] * g * pan[0]; out[:, 1] += x[:, 1] * g * pan[1]
    return out

def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x.astype(np.float64) ** 2)) + 1e-12)

# ---------- arrangements ----------
def arrange_ex1(clk, nbars):
    """Rob Brown tom beat 1, ~124 BPM. Original alt-CCM groove in D: Bm G D A, building over three passes."""
    prog = ['Bm', 'G', 'D', 'A']
    chords = [prog[b % 4] for b in range(nbars - 1)] + ['D']
    pad, bass, gtr, pno, lead = Part(89, 0, 64, 80, 50, 92), Part(34, 1, 64, 10, 0, 112), Part(27, 2, 80, 30, 20, 88), Part(0, 3, 50, 55, 0, 96), Part(88, 4, 64, 80, 30, 70)
    # Lead-in: the pad swells in on the first chord over the three seconds before beat one.
    pad.ramp(0.3, clk(0), 10, 100)
    for n in tones(chords[0], 57, 71): pad.note(0.3, clk(0) - 0.3 + 0.02, n, 70)
    for b, ch in enumerate(chords):
        t0, t1 = clk(4 * b), clk(4 * b + 4)
        last = b == nbars - 1
        # Pad: whole-bar chord, a bit brighter on the last pass.
        for n in tones(ch, 57, 72 if b < 8 else 76): pad.note(t0, (t1 - t0) + (1.6 if last else 0.05), n, 72 if b < 4 else 84)
        root = bass_note(ch)
        if b < 4 or last:
            bass.note(t0, clk(4 * b + 2) - t0 - 0.03, root, 96); bass.note(clk(4 * b + 2), clk(4 * b + 3.5) - clk(4 * b + 2), root, 84)
            if not last: bass.note(clk(4 * b + 3.5), clk(4 * b + 4) - clk(4 * b + 3.5) - 0.02, root + 12 if b % 2 else root, 80)
            else: bass.note(t0, 1.6 + t1 - t0, root, 100)
        else:
            for e in range(8):  # driving eighths, push on the and of 4
                tb = 4 * b + e / 2; dur = clk(tb + 0.5) - clk(tb) - 0.025
                n = root + (12 if e == 7 and b % 4 == 3 else 0)
                bass.note(clk(tb), dur, n, 104 if e % 2 == 0 else 86, 0.003)
        # Piano: chord on one, answer on the and of two (with the floor tom), right hand only after pass 1.
        rh = tones(ch, 62, 76)[:4]
        pno.note(t0, clk(4 * b + 1.4) - t0, root - 12, 80)
        for n in rh: pno.note(t0, clk(4 * b + 1.4) - t0, n, 78, 0.004)
        if not last:
            for n in rh: pno.note(clk(4 * b + 1.5), clk(4 * b + 3.4) - clk(4 * b + 1.5), n, 66, 0.004)
            pno.note(clk(4 * b + 3.5), clk(4 * b + 4) - clk(4 * b + 3.5), rh[-1], 60, 0.004)
        else:
            for n in rh + [root - 12]: pno.note(t0, 1.6 + t1 - t0, n, 84, 0.004)
        # Clean guitar: eighth-note arpeggio from pass 2, dotted-eighth echo added in the mix.
        if 4 <= b and not last:
            g = tones(ch, 64, 81); pat = [0, 2, 1, 3, 2, 1, 3, 2]
            for e, k in enumerate(pat):
                tb = 4 * b + e / 2
                gtr.note(clk(tb), clk(tb + 0.5) - clk(tb) + 0.08, g[min(k, len(g) - 1)], 92 if e % 2 == 0 else 72, 0.004)
        elif last:
            for n in tones(ch, 62, 78): gtr.note(t0 + 0.01 * (n % 5), 1.6 + t1 - t0, n, 90)
        # Last pass: a high synth line over the top (whole notes on the chord's top tone).
        if 8 <= b < nbars - 1:
            top = tones(ch, 74, 86)
            lead.note(t0, clk(4 * b + 2) - t0, top[1], 76); lead.note(clk(4 * b + 2), clk(4 * b + 4) - clk(4 * b + 2), top[0], 70)
    return {'pad': (pad, 0.55, False), 'bass': (bass, 0.9, False), 'gtr': (gtr, 0.6, True), 'pno': (pno, 0.75, False), 'lead': (lead, 0.35, True)}

def arrange_ex2(clk, nbars):
    """Rob Brown tom beat 2, ~80 BPM. Original slow worship build in G: Em C G D, swelling over 35 bars."""
    prog = ['Em', 'C', 'G', 'Dsus4']
    chords = [prog[b % 4] for b in range(32)] + ['C', 'D', 'G']
    chords = chords[:nbars]
    pad, bass, gtr, pno, strg = Part(89, 0, 64, 85, 50, 92), Part(33, 1, 64, 10, 0, 112), Part(27, 2, 82, 30, 20, 86), Part(0, 3, 48, 60, 0, 96), Part(48, 4, 70, 80, 0, 84)
    pad.ramp(0.3, clk(0), 10, 95)
    for n in tones(chords[0], 55, 71): pad.note(0.3, clk(0) - 0.3 + 0.02, n, 70)
    mel = {0: [(0, 2, 71), (2, 1, 67), (3, 1, 69)], 1: [(0, 3, 67), (3, 1, 64)], 2: [(0, 2, 62), (2, 2, 67)], 3: [(0, 2, 69), (2, 2, 66)]}
    for b, ch in enumerate(chords):
        t0, t1 = clk(4 * b), clk(4 * b + 4)
        last = b == nbars - 1
        ring = 1.0 if last else 0.0
        sec = 0 if b < 8 else 1 if b < 16 else 2 if b < 24 else 3 if b < 32 else 4
        for n in tones(ch.replace('sus4', 'sus4'), 55, 71 if sec < 3 else 76): pad.note(t0, t1 - t0 + 0.05 + ring, n, 68 + 6 * min(sec, 3))
        if ch == 'Dsus4':  # sus resolves on beat 3
            pad.note(clk(4 * b + 2), t1 - clk(4 * b + 2) + 0.05, 66, 60)
        root = bass_note(ch, 31)
        if sec == 0:
            if b >= 4: bass.note(t0, t1 - t0 - 0.05, root, 92)
        elif sec in (1, 4):
            bass.note(t0, clk(4 * b + 1.5) - t0 - 0.03, root, 98); bass.note(clk(4 * b + 1.5), clk(4 * b + 3) - clk(4 * b + 1.5) - 0.03, root, 82)
            bass.note(clk(4 * b + 3), t1 - clk(4 * b + 3) - 0.03 + ring, root if not last else root, 86)
        else:
            for e in range(8):
                tb = 4 * b + e / 2
                bass.note(clk(tb), clk(tb + 0.5) - clk(tb) - 0.03, root + (12 if e == 7 and b % 2 else 0), 102 if e % 2 == 0 else 84, 0.003)
        # Piano: half-note chords, octave melody from section 3.
        rh = tones(ch, 60, 74)[:4]
        for h in (0, 2):
            if last and h == 2: break
            th = clk(4 * b + h); dur = (clk(4 * b + h + 2) - th) if not last else t1 - t0 + ring
            pno.note(th, dur, root - 12 + 12, 74 if h == 0 else 62)
            for n in rh: pno.note(th + 0.004, dur, n, (70 if h == 0 else 58) + 4 * min(sec, 3), 0.004)
        if sec == 3:
            for (bb, d, n) in mel[b % 4]:
                pno.note(clk(4 * b + bb), clk(4 * b + bb + d) - clk(4 * b + bb), n + 12, 92, 0.003)
                pno.note(clk(4 * b + bb), clk(4 * b + bb + d) - clk(4 * b + bb), n, 80, 0.003)
        # Guitar: eighth arpeggio from bar 9, sixteenth sparkle in section 3, ring-out on the last chord.
        if 1 <= sec <= 3:
            g = tones(ch, 64, 81)
            if sec < 3:
                for e, k in enumerate([0, 2, 1, 3, 2, 1, 3, 2]):
                    tb = 4 * b + e / 2
                    gtr.note(clk(tb), clk(tb + 0.5) - clk(tb) + 0.1, g[min(k, len(g) - 1)], 88 if e % 2 == 0 else 70, 0.004)
            else:
                for e in range(16):
                    tb = 4 * b + e / 4; k = [0, 2, 3, 1][e % 4] + (1 if e >= 8 else 0)
                    gtr.note(clk(tb), clk(tb + 0.25) - clk(tb) + 0.08, g[min(k, len(g) - 1)], 84 if e % 4 == 0 else 64, 0.003)
        elif sec == 4:
            for n in tones(ch, 62, 78): gtr.note(t0 + 0.012 * (n % 5), t1 - t0 + ring, n, 84)
        # Strings: from section 2, long notes, wider in section 3.
        if sec >= 2:
            for n in tones(ch, 48, 60)[:2] + (tones(ch, 72, 84)[:2] if sec >= 3 else []):
                strg.note(t0, t1 - t0 + 0.08 + ring, n, 78 if sec == 2 else 90)
    return {'pad': (pad, 0.55, False), 'bass': (bass, 0.9, False), 'gtr': (gtr, 0.55, True), 'pno': (pno, 0.75, False), 'strg': (strg, 0.45, False)}

LESSONS = [('alt-ccm-tom-beats-ex1', arrange_ex1), ('alt-ccm-tom-beats-ex2', arrange_ex2)]

KIT = os.path.join(os.path.dirname(ROOT), 'game-src', 'tools')
PAN = {'kick': 0.0, 'snare': 0.0, 'hhpedal': -0.35, 'hihat': -0.35, 'tom1': -0.15, 'tom2': 0.15, 'tom3': 0.35, 'ride': 0.35, 'crash1': -0.3, 'crash2': 0.3}

def kit_hits():
    """The game's own kit (Big Rusty Drums, CC0): every loudness layer and round robin of every pad, mono."""
    sys.path.insert(0, KIT); import build_kit as bk
    out = {}
    for pad, p in bk.PIECES.items():
        out[pad] = [[bk.one(p, layer, rr) for rr in p['rr']] for layer in p['layers']]
    return out

def render_drums(c, clk, n):
    """Our own drummer: every note of the chart, exactly on its beat, through the game's kit."""
    hits = kit_hits(); out = np.zeros((n, 2), np.float32); rr = {}
    for x in c['notes']:
        pad = x['pad'] + ('.' + x['art'] if x.get('art') in ('open', 'bell', 'xstick') else '')
        pad = {'hihat.xstick': 'hihat', 'snare.bell': 'snare'}.get(pad, pad)
        if pad not in hits: pad = x['pad']
        layers = hits[pad]; v = x.get('v', 100) / 127
        li = min(len(layers) - 1, int(v * len(layers)))
        k = rr.get(pad, 0); rr[pad] = k + 1
        y = layers[li][k % len(layers[li])] * (0.35 + 0.65 * v ** 1.5)
        at = int(round(clk(x['p']) * SR)); m = min(len(y), n - at)
        if m <= 0: continue
        pan = PAN.get(x['pad'], 0.0)
        out[at:at + m, 0] += y[:m] * np.sqrt((1 - pan) / 2) * 1.41
        out[at:at + m, 1] += y[:m] * np.sqrt((1 + pan) / 2) * 1.41
    return out

def steady(c):
    """The lesson at one steady tempo: the written notes and nothing of the video's timing."""
    c = dict(c); c.pop('tempo', None); c['bpm'] = float(round(c['bpm'])); c['drumStem'] = True
    return c

def build(key, arrange):
    c = steady(json.load(open(os.path.join(GAME_LESSONS, key + '.drumhero.json'))))
    clk = Clock(c)
    L = clk(clk.nb) + 2.0            # the last chord rings two seconds past the final bar
    n = int(L * SR)
    drums = render_drums(c, clk, n)
    parts = arrange(clk, c['bars'])
    tmp = os.path.join(OUT, 'parts'); os.makedirs(tmp, exist_ok=True)
    band = np.zeros((n, 2), np.float32)
    for name, (p, gain, echo) in parts.items():
        sx = '.hq' if HQ else ''
        a = render(p, os.path.join(tmp, f'{key}.{name}.mid'), os.path.join(tmp, f'{key}.{name}{sx}.wav'), L, font_for(name))
        if echo: a = dotted_delay(a, 0.75 * clk.spb)
        band += a * gain
    f = int(0.6 * SR); band[-f:] *= np.linspace(1, 0, f)[:, None]; drums[-f:] *= np.linspace(1, 0, f)[:, None]
    on = slice(int(clk(0) * SR), int(clk(clk.nb) * SR))
    # Levels: drums at about -19 dB RMS while playing, the band about 2 dB under them.
    drums *= 10 ** ((-19 - rms_db(drums[on])) / 20)
    band *= 10 ** ((rms_db(drums[on]) - 2 - rms_db(band[on])) / 20)
    mix = band + drums
    peak = float(np.abs(mix).max())
    if peak > 0.97:
        s = 0.97 / peak; band *= s; drums *= s; mix = band + drums
    for name, a in (('band', band), ('drums', drums), ('mix', mix)):
        sf.write(os.path.join(OUT, f'{key}{sx}.{name}.wav'), a, SR, subtype='PCM_16')
    # One 4-channel file for the game: 1-2 band (left, right), 3-4 drums (left, right).
    sf.write(os.path.join(OUT, key + sx + '.stems.wav'), np.hstack([band, drums]), SR, subtype='PCM_16')
    if not HQ: json.dump(c, open(os.path.join(OUT, key + '.drumhero.json'), 'w'))
    print(key, f'{L:.1f}s at {c["bpm"]:g} BPM', 'band', round(rms_db(band[on]), 1), 'dB, drums', round(rms_db(drums[on]), 1), 'dB, peak', round(float(np.abs(mix).max()), 3))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:]
    for key, fn in LESSONS:
        if not only or any(o in key for o in only): build(key, fn)
