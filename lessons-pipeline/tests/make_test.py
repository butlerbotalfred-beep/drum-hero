# Builds a small MusicXML (Falk exercise 1 as a drum part) and a synthetic drum performance of it, for testing.
import json, sys, numpy as np, soundfile as sf
NOTES = {'hh': ('G', 5, 'x', 43), 'sn': ('C', 5, None, 39), 'bd': ('F', 4, None, 37), 't1': ('E', 5, None, 49), 't2': ('D', 5, None, 46), 't3': ('A', 4, None, 42)}
def note(kind, dur, chord=False, voice=1, accent=False, typ='eighth'):
    s, o, head, mid = NOTES[kind]
    x = '<note>' + ('<chord/>' if chord else '') + f'<unpitched><display-step>{s}</display-step><display-octave>{o}</display-octave></unpitched>'
    x += f'<duration>{dur}</duration><instrument id="P1-I{mid}"/><voice>{voice}</voice><type>{typ}</type>'
    if head: x += f'<notehead>{head}</notehead>'
    if accent: x += '<notations><articulations><accent/></articulations></notations>'
    return x + '</note>'
div = 4
groove = ''.join(note('hh', 2) + (note('bd', 2, True) if i in (0, 4) else note('sn', 2, True) if i in (2, 6) else '') for i in range(8))
fill = ''.join(note(k, 2) for k in ['sn', 'sn', 't1', 't1', 't2', 't2', 't3', 't3'])
insts = ''.join(f'<score-instrument id="P1-I{m}"><instrument-name>{k}</instrument-name></score-instrument><midi-instrument id="P1-I{m}"><midi-unpitched>{m}</midi-unpitched></midi-instrument>' for k, (_, _, _, m) in NOTES.items())
xml = f'''<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Drums</part-name>{insts}</score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>{div}</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>percussion</sign></clef></attributes>{groove}</measure>
<measure number="2">{fill}<barline location="right"><bar-style>light-heavy</bar-style></barline></measure>
<measure number="3"><print new-system="yes"/>{groove}</measure><measure number="4">{''.join(note(k, 1, typ='16th') for k in ['sn']*4+['t1']*4+['t2']*4+['t3']*4)}</measure></part></score-partwise>'''
open('falk-test.xml', 'w').write(xml)

# Synthetic performance: talking-like noise, then exercise 1 four times at ~96 BPM drifting to 99, then noise.
sr = 44100
rng = np.random.default_rng(1)
def burst(kind):
    n = int(0.15 * sr); t = np.arange(n) / sr
    if kind == 'bd': return np.sin(2 * np.pi * (55 + 60 * np.exp(-t * 30)) * t) * np.exp(-t * 18)
    if kind == 'hh': w = rng.standard_normal(n); w = np.diff(w, prepend=0); return 0.25 * w * np.exp(-t * 60)
    f = {'sn': 200, 't1': 180, 't2': 140, 't3': 100}[kind]
    return 0.6 * np.sin(2 * np.pi * f * t) * np.exp(-t * 20) + (0.5 * rng.standard_normal(n) * np.exp(-t * 25) if kind == 'sn' else 0)
dur = 40.0
y = 0.02 * rng.standard_normal(int(dur * sr))
start = 8.0
pat = [(i * 0.5, 'hh') for i in range(8)] + [(0, 'bd'), (2, 'bd'), (1, 'sn'), (3, 'sn')] + [(4 + i * 0.5, k) for i, k in enumerate(['sn', 'sn', 't1', 't1', 't2', 't2', 't3', 't3'])]
truth = []
t, beat = start, 60 / 96
beats = []
for rep in range(4):
    for b in range(8):
        beats.append(t)
        for p, k in pat:
            if b <= p < b + 1:
                tt = t + (p - b) * beat + rng.normal(0, 0.006)
                s = burst(k); i = int(tt * sr); y[i:i + len(s)] += s
                truth.append((rep * 8 + p, k, tt))
        t += beat
        beat = 60 / (96 + 3 * (len(beats) / 32))
beats.append(t)
sf.write('falk-test-drums.wav', y.astype('float32'), sr)
json.dump({'start': start, 'beats': beats}, open('falk-test-truth.json', 'w'))
print('first beat', start, 'last beat', round(t, 3))
