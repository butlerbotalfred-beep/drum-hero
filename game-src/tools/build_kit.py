#!/usr/bin/env python3
"""Builds src/7-kit.js: the game's drum kit, from recordings of a real kit.

Source: Big Rusty Drums by Karoryfer Samples (CC0 1.0, public domain), https://github.com/sfzinstruments/karoryfer.big-rusty-drums
kept in kit-source/big-rusty-drums with its LICENSE. For every pad a few loudness layers are taken (soft to hard),
the close and overhead microphones are mixed to mono, trimmed, faded out and levelled, then all of them are joined
into one Ogg Vorbis stream that is written into the app as text. The app cuts it apart again by the table of places.

    ../venv/bin/python tools/build_kit.py        (needs numpy, soundfile, imageio-ffmpeg)
"""
import base64, json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HERE, 'kit-source', 'big-rusty-drums', 'Samples')
SR = 44100
GAP = 0.03          # silence between sounds in the joined stream, seconds

# key: (folder, file stem, close-mic folders with gains, overhead gain, layers, round robins, seconds kept, level)
# level is the peak of the hardest layer; softer layers keep that same peak and the app turns them down by velocity.
P = lambda **k: k
PIECES = {
    'kick':        P(dir='kick_24/kick', stem='k', close={'kick': 1.0}, oh=0.5, layers=[3, 7, 11, 14], rr=[1], keep=0.7, level=1.0),
    'snare':       P(dir='snare_14/center', stem='sn_center', close={'top': 1.0, 'btm': 0.35}, oh=0.7, layers=[2, 5, 8, 10], rr=[1, 2], keep=0.8, level=0.95),
    'snare.xstick': P(dir='snare_14/sidestick', stem='sn_ss', close={'top': 1.0}, oh=0.7, layers=[2, 4], rr=[1, 2], keep=0.4, level=0.55),
    'tom1':        P(dir='tom_14/center', stem='t14', close={'cl': 1.0}, oh=0.6, layers=[2, 4, 6], rr=[1], keep=1.3, level=0.9),
    'tom2':        P(dir='tom_15/center', stem='t15', close={'cl': 1.0}, oh=0.6, layers=[2, 5, 7], rr=[1], keep=1.4, level=0.9),
    'tom3':        P(dir='tom_18/center', stem='t18', close={'cl': 1.0}, oh=0.6, layers=[3, 6, 8], rr=[1], keep=1.6, level=0.95),
    'hihat':       P(dir='hihat_14/tc', stem='ht_tc', close={'cl': 1.0}, oh=0.5, layers=[2, 4, 6, 8], rr=[1, 2], keep=0.3, level=0.42),
    'hihat.open':  P(dir='hihat_14/open', stem='ht_open', close={'cl': 1.0}, oh=0.5, layers=[2, 4, 6], rr=[1], keep=1.6, level=0.48),
    'hhpedal':     P(dir='hihat_14/chik', stem='ht_chik', close={'cl': 1.0}, oh=0.5, layers=[2, 4], rr=[1], keep=0.3, level=0.3),
    'ride':        P(dir='ride_22/rd', stem='rd', close={'cl': 1.0}, oh=0.6, layers=[3, 6, 9], rr=[1], keep=2.6, level=0.42),
    'ride.bell':   P(dir='ride_22/bl', stem='rd_bl', close={'cl': 1.0}, oh=0.6, layers=[2, 4], rr=[1], keep=2.6, level=0.48),
    'crash1':      P(dir='crash_17/cr', stem='cr', close={'cl': 1.0}, oh=0.7, layers=[2, 4, 5], rr=[1], keep=3.2, level=0.62),
    'crash2':      P(dir='crash_sizzle_17/cr', stem='crs', close={'cl': 1.0}, oh=0.7, layers=[2, 4, 6], rr=[1], keep=3.2, level=0.62),
}

def load(path):
    y, sr = sf.read(path, always_2d=True)
    assert sr == SR, path
    return y.mean(axis=1)

def one(p, layer, rr):
    name = '%s_vl%d_rr%d.flac' % (p['stem'], layer, rr)
    parts = [g * load(os.path.join(SRC, p['dir'], mic, name)) for mic, g in p['close'].items()]
    parts.append(p['oh'] * load(os.path.join(SRC, p['dir'], 'oh', name)))
    n = min(len(x) for x in parts)
    y = sum(x[:n] for x in parts)
    # Start exactly at the stroke: cut anything before the first sample that reaches 2% of the peak, less 1 ms.
    first = int(np.argmax(np.abs(y) > 0.02 * np.abs(y).max()))
    y = y[max(0, first - SR // 1000):]
    y = y[:int(p['keep'] * SR)].copy()
    fade = int(len(y) * 0.45)
    y[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    y[:8] *= np.linspace(0, 1, 8)
    return y * (p['level'] / np.abs(y).max())

def main():
    table, chunks, at = {}, [], 0
    gap = np.zeros(int(GAP * SR))
    for key, p in PIECES.items():
        rows = []
        for layer in p['layers']:
            row = []
            for rr in p['rr']:
                y = one(p, layer, rr)
                row.append([at, len(y)])
                chunks += [y, gap]; at += len(y) + len(gap)
            rows.append(row)
        table[key] = rows
    audio = np.concatenate(chunks)
    import imageio_ffmpeg
    with tempfile.TemporaryDirectory() as tmp:
        wav, ogg = os.path.join(tmp, 'kit.wav'), os.path.join(tmp, 'kit.ogg')
        sf.write(wav, audio, SR, subtype='PCM_24')
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libvorbis', '-q:a', sys.argv[1] if len(sys.argv) > 1 else '6', ogg], check=True)
        data = open(ogg, 'rb').read()
        back, sr2 = sf.read(ogg)                      # the decoded stream must be the same length, so the places hold
        assert sr2 == SR and abs(len(back) - len(audio)) < 64, (len(back), len(audio))
        sf.write(os.path.join(HERE, 'kit-source', 'kit-preview.wav'), back, SR)
    b64 = base64.b64encode(data).decode()
    out = ("// ---------- The drum kit: recordings of a real kit ----------\n"
           "// Made by tools/build_kit.py from Big Rusty Drums by Karoryfer Samples (CC0 1.0, public domain):\n"
           "// https://github.com/sfzinstruments/karoryfer.big-rusty-drums . Do not edit by hand.\n"
           "// KIT_MAP: for each sound, its loudness layers from soft to hard; each layer is a list of takes [start, length]\n"
           "// in samples at KIT_RATE within the one sound stream KIT_OGG (Ogg Vorbis, as base64).\n"
           "const KIT_RATE = %d;\nconst KIT_MAP = %s;\nconst KIT_OGG = '%s';\nloadKit();\n" % (SR, json.dumps(table, separators=(',', ':')), b64))
    open(os.path.join(HERE, 'src', '7-kit.js'), 'w').write(out)
    print('%d sounds, %.1f s, ogg %d KB, 7-kit.js %d KB' % (sum(len(r) for rows in table.values() for r in rows), len(audio) / SR, len(data) // 1024, len(out) // 1024))

if __name__ == '__main__':
    main()
