#!/usr/bin/env python3
"""Lesson to Drum Hero chart.

Turns a drum lesson's sheet music (PDF or image) into Drum Hero charts, one per exercise, and lines them up with the
lesson's audio so the chart follows the real performance. Everything runs on this Mac, for private practice only.

    python lesson2chart.py sheet  LESSON.pdf                  # read the sheet: MusicXML, one chart + MIDI per exercise, a check image
    python lesson2chart.py align  OUT/LESSON AUDIO [--stem DRUMS.wav] [--only 2] [--play-along]
    python lesson2chart.py stem   AUDIO                       # Demucs drum stem (fallback when Moises is not used)

Steps
  1. sheet: Audiveris reads the sheet (drum notation switch on) and exports MusicXML. Each exercise is a group of bars
     that ends with a final barline or a new line of music. Notes are mapped to pads by General MIDI drum number
     (from Audiveris' drum-set), with the staff position and note head as a fallback.
  2. stem: the drum stem comes from Moises (Studio Pro or the Moises app) or, as a fallback, Demucs.
  3. align: onsets are found on the drum stem in three bands (kick, snare/toms, cymbals). Each exercise's pattern is
     searched for over every tempo and start time; the best run of repeats is kept. Each beat is then placed on the
     hits actually played there, which gives a tempo map, so the chart follows the performance. With --play-along
     the audio has no drums (a backing track): the chart is put on the music's beat grid instead.
  4. Import: Drum Hero, Settings, My songs, Import chart, pick the .drumhero.json; then Attach audio and pick the
     matching .clip.wav written next to it.
"""
import argparse, glob, json, math, os, re, shutil, struct, subprocess, sys, tempfile, zipfile
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIVERIS = os.path.join(HERE, 'tools', 'Audiveris.app', 'Contents', 'MacOS', 'Audiveris')

# General MIDI drum notes to Drum Hero pads (same table as the game's MIDI import, plus a few Audiveris sounds).
GM_IN = {
    35: ('kick', None), 36: ('kick', None), 37: ('snare', 'xstick'), 38: ('snare', None), 39: ('snare', None), 40: ('snare', None),
    41: ('tom3', None), 43: ('tom3', None), 58: ('tom3', None), 45: ('tom2', None), 47: ('tom2', None), 48: ('tom1', None), 50: ('tom1', None),
    42: ('hihat', None), 22: ('hihat', None), 44: ('hhpedal', None), 46: ('hihat', 'open'), 26: ('hihat', 'open'),
    49: ('crash1', None), 55: ('crash1', None), 57: ('crash2', None), 52: ('crash2', None), 51: ('ride', None), 59: ('ride', None),
    53: ('ride', 'bell'),
}
OUT_NOTE = {('kick', None): 36, ('snare', None): 38, ('snare', 'xstick'): 37, ('tom1', None): 48, ('tom2', None): 45,
            ('tom3', None): 43, ('hihat', None): 42, ('hihat', 'open'): 46, ('hhpedal', None): 44, ('crash1', None): 49,
            ('crash2', None): 57, ('ride', None): 51, ('ride', 'bell'): 53}
# Fallback when a note has no instrument: (display step+octave, note head) to pad, after the common (PAS / Weinberg) key.
POS_IN = {
    ('A5', 'x'): ('crash1', None), ('A5', 'circle-x'): ('crash1', None), ('B5', 'x'): ('crash2', None),
    ('G5', 'x'): ('hihat', None), ('G5', 'circle-x'): ('hihat', 'open'), ('F5', 'x'): ('ride', None), ('F5', 'diamond'): ('ride', 'bell'),
    ('F5', None): ('tom1', None), ('E5', None): ('tom1', None), ('D5', None): ('tom2', None), ('C5', None): ('snare', None),
    ('C5', 'x'): ('snare', 'xstick'), ('C5', 'circle-x'): ('snare', 'xstick'), ('A4', None): ('tom3', None), ('G4', None): ('tom3', None),
    ('F4', None): ('kick', None), ('E4', None): ('kick', None), ('D4', 'x'): ('hhpedal', None),
}
LANE_ORDER = ['crash1', 'crash2', 'ride', 'hihat', 'tom1', 'snare', 'tom2', 'tom3', 'kick', 'hhpedal']
BAND = {'kick': 0, 'hhpedal': 2, 'snare': 1, 'tom1': 1, 'tom2': 1, 'tom3': 1, 'hihat': 2, 'ride': 2, 'crash1': 2, 'crash2': 2}


# ============================================================ 1. sheet ============================================================

def run_audiveris(pdf, outdir):
    """Audiveris in batch mode with drum notation on. Returns the MusicXML (.mxl) paths it wrote."""
    if not os.path.exists(AUDIVERIS):
        raise SystemExit('Audiveris is not installed at ' + AUDIVERIS)
    os.makedirs(outdir, exist_ok=True)
    cmd = [AUDIVERIS, '-batch', '-transcribe', '-export', '-output', outdir,
           '-constant', 'org.audiveris.omr.sheet.ProcessingSwitches.drumNotation=true', '--', os.path.abspath(pdf)]
    print('Reading the sheet with Audiveris...')
    r = subprocess.run(cmd, capture_output=True, text=True)
    with open(os.path.join(outdir, 'audiveris.log'), 'w') as f:
        f.write(r.stdout + '\n' + r.stderr)
    found = sorted(glob.glob(os.path.join(outdir, '**', '*.mxl'), recursive=True) + glob.glob(os.path.join(outdir, '**', '*.xml'), recursive=True))
    found = [p for p in found if not p.endswith('.omr')]
    if not found:
        raise SystemExit('Audiveris wrote no MusicXML. See ' + os.path.join(outdir, 'audiveris.log'))
    return found


def read_musicxml(path):
    if path.endswith('.mxl'):
        with zipfile.ZipFile(path) as z:
            names = [n for n in z.namelist() if not n.startswith('META-INF') and n.endswith('.xml')]
            try:
                c = ET.fromstring(z.read('META-INF/container.xml'))
                names = [c.find('.//rootfile').get('full-path')]
            except KeyError:
                pass
            return ET.fromstring(z.read(names[0]))
    return ET.parse(path).getroot()


def strip_ns(root):
    for el in root.iter():
        if '}' in el.tag:
            el.tag = el.tag.split('}', 1)[1]
    return root


def parse_score(root):
    """MusicXML to a list of measures: {number, ts, notes:[(quarter_offset, pad, art, vel, grace)], new_system, final, words}."""
    root = strip_ns(root)
    inst_note = {}
    for si in root.iter('score-part'):
        for mi in si.iter('midi-instrument'):
            u = mi.findtext('midi-unpitched')
            if u:
                inst_note[mi.get('id')] = int(u) - 1   # MusicXML midi-unpitched is 1-based
    measures = []
    divisions, ts = 1, (4, 4)
    for part in root.findall('part')[:1]:
        for m in part.findall('measure'):
            pr = m.find('print')
            new_system = pr is not None and (pr.get('new-system') == 'yes' or pr.get('new-page') == 'yes')
            new_page = pr is not None and pr.get('new-page') == 'yes'
            attr = m.find('attributes')
            if attr is not None:
                if attr.findtext('divisions'):
                    divisions = int(float(attr.findtext('divisions')))
                t = attr.find('time')
                if t is not None and t.findtext('beats'):
                    ts = (int(t.findtext('beats').split('+')[0]), int(t.findtext('beat-type')))
            words = [w.text.strip() for w in m.iter('words') if w.text and w.text.strip()]
            final = any(b.findtext('bar-style') in ('light-heavy', 'heavy', 'light-light', 'heavy-heavy') for b in m.findall('barline')
                        if b.get('location', 'right') == 'right')
            pos, last_start, notes, unknown = 0, 0, [], []
            for el in m:
                if el.tag == 'backup':
                    pos -= int(el.findtext('duration'))
                elif el.tag == 'forward':
                    pos += int(el.findtext('duration'))
                elif el.tag == 'note':
                    grace = el.find('grace') is not None
                    dur = 0 if grace else int(el.findtext('duration') or 0)
                    start = last_start if el.find('chord') is not None else pos
                    if el.find('chord') is None and not grace:
                        last_start = pos
                        pos += dur
                    if el.find('rest') is not None:
                        continue
                    hit = map_note(el, inst_note)
                    if not hit:
                        unknown.append(describe(el))
                        continue
                    pad, art = hit
                    vel = 90
                    if el.find('notations/articulations/accent') is not None or el.find('notations/articulations/strong-accent') is not None:
                        vel = 118
                    nh = el.find('notehead')
                    if nh is not None and nh.get('parentheses') == 'yes':
                        vel = 38
                    if el.find('notations/technical/open') is not None or el.find('notations/technical/open-string') is not None:
                        if pad == 'hihat':
                            art = 'open'
                    notes.append([start / divisions, pad, art, vel, grace])
            # A grace note belongs to the main note right after it (same voice); it takes that note's place.
            measures.append({'number': m.get('number'), 'ts': ts, 'len_q': ts[0] * 4 / ts[1], 'notes': notes,
                             'new_system': new_system, 'new_page': new_page, 'final': final, 'words': words, 'unknown': unknown})
    return measures


def describe(el):
    src = el.find('unpitched') if el.find('unpitched') is not None else el.find('pitch')
    if src is None:
        return 'unknown'
    step = (src.findtext('display-step') or src.findtext('step') or '?') + (src.findtext('display-octave') or src.findtext('octave') or '?')
    return step + ('x' if el.findtext('notehead') in ('x', 'cross') else 'o' if el.findtext('notehead') == 'circle-x' else '')


PAD_NAMES = {'kick': ('kick', None), 'snare': ('snare', None), 'xstick': ('snare', 'xstick'), 'tom1': ('tom1', None),
             'tom2': ('tom2', None), 'tom3': ('tom3', None), 'hihat': ('hihat', None), 'open': ('hihat', 'open'),
             'hhpedal': ('hhpedal', None), 'crash1': ('crash1', None), 'crash2': ('crash2', None), 'ride': ('ride', None),
             'bell': ('ride', 'bell')}


def apply_key(spec):
    """A sheet's own drum key, as staff positions: 'B4=snare,C5=tom2,G5x=hihat'. x after the position means an x note
    head, o a circled x. Positions are read as if the staff had a treble clef (bottom line E4, middle line B4)."""
    for tok in filter(None, (t.strip() for t in spec.split(','))):
        pos, pad = tok.split('=')
        head = {'x': 'x', 'o': 'circle-x'}.get(pos[-1]) if pos[-1] in 'xo' else None
        pos = pos[:-1] if head else pos
        if pad not in PAD_NAMES:
            raise SystemExit('Unknown pad %r in --key. Use one of: %s' % (pad, ', '.join(PAD_NAMES)))
        POS_IN[(pos.upper(), head)] = PAD_NAMES[pad]


def map_note(el, inst_note):
    inst = el.find('instrument')
    if inst is not None and inst.get('id') in inst_note and inst_note[inst.get('id')] in GM_IN:
        return GM_IN[inst_note[inst.get('id')]]
    u = el.find('unpitched')
    p = el.find('pitch')
    src = u if u is not None else p
    if src is None:
        return None
    step = (src.findtext('display-step') or src.findtext('step') or '') + (src.findtext('display-octave') or src.findtext('octave') or '')
    head = el.findtext('notehead')
    head = None if head in (None, 'normal') else 'x' if head == 'cross' else head
    return POS_IN.get((step, head))


def split_exercises(measures, mode='auto'):
    """An exercise ends at a double or final barline, or at a new page. If the sheet has no such barlines before its
    end (or mode is 'systems'), each line of music is an exercise instead."""
    if mode == 'auto':
        mode = 'barlines' if any(m['final'] for m in measures[:-1]) else 'systems'
    groups, cur = [], []
    for m in measures:
        if cur and (m['new_page'] or cur[-1]['final'] or (mode == 'systems' and m['new_system'])):
            groups.append(cur)
            cur = []
        cur.append(m)
    if cur:
        groups.append(cur)
    return groups


def exercise_chart(title, bars, pack='Lessons'):
    ts = bars[0]['ts']
    compound = ts[1] == 8 and ts[0] % 3 == 0 and ts[0] >= 6
    q_per_click = 1.5 if compound else 4 / ts[1]
    pulses = ts[0] // 3 if compound else ts[0] * 4 // ts[1] if ts[1] <= 4 else ts[0] // 2
    notes, at = [], 0.0
    for b in bars:
        for q, pad, art, vel, grace in b['notes']:
            p = round((at + q) / q_per_click, 4)
            n = {'p': p, 'pad': pad, 'v': vel}
            if art:
                n['art'] = art
            if grace:
                n['grace'] = True
                n['lead'] = 30
            notes.append(n)
        at += b['len_q']
    notes.sort(key=lambda n: (n['p'], -(n.get('lead') or 0)))
    seen, out = set(), []
    for n in notes:
        k = (n['p'], n['pad'], n.get('art'), n.get('grace', False))
        if k not in seen:
            seen.add(k)
            out.append(n)
    return {'title': title[:28], 'pack': 'My songs', 'user': True, 'ts': '%d/%d' % ts, 'pulses': pulses, 'sub': 6 if compound else 4,
            'bpm': 80, 'bars': len(bars), 'notes': out, 'sections': [{'name': 'Exercise', 'bar': 0}],
            'tip': 'Made from the lesson sheet by lesson2chart. Check it against the sheet.'}


def vlq(v):
    out = [v & 0x7F]
    v >>= 7
    while v:
        out.insert(0, (v & 0x7F) | 0x80)
        v >>= 7
    return bytes(out)


def chart_to_midi(chart):
    ppq = 480
    num, den = (int(x) for x in chart['ts'].split('/'))
    compound = den == 8 and num % 3 == 0 and num >= 6
    ticks = int(ppq * 1.5) if compound else ppq
    ev = [(0, 0, bytes([0xFF, 0x58, 4, num, {2: 1, 4: 2, 8: 3, 16: 4}[den], 24, 8]))]
    for t in chart.get('tempo') or [{'p': 0, 'bpm': chart['bpm']}]:
        us = int(round(60e6 / (t['bpm'] * ticks / ppq)))
        ev.append((int(round(t['p'] * ticks)), 1, bytes([0xFF, 0x51, 3]) + us.to_bytes(3, 'big')))
    for nt in chart['notes']:
        tick = max(0, int(round(nt['p'] * ticks)) - (12 if nt.get('grace') else 0))
        pitch = OUT_NOTE[(nt['pad'], nt.get('art'))]
        ev.append((tick, 3, bytes([0x99, pitch, max(1, min(127, nt['v']))])))
        ev.append((tick + 60, 2, bytes([0x89, pitch, 0])))
    end = int(round(chart['bars'] * chart['pulses'] * ticks))
    ev.sort(key=lambda e: (e[0], e[1]))
    body, last = b'', 0
    for tick, _, data in ev:
        body += vlq(tick - last) + data
        last = tick
    body += vlq(max(0, end - last)) + b'\xFF\x2F\x00'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, ppq) + b'MTrk' + struct.pack('>I', len(body)) + body


def grid_text(chart):
    """The chart as one line per drum, a character per grid cell: X accent, x hit, o ghost, g grace, . rest."""
    cells = chart['pulses'] * chart['sub']
    total = chart['bars'] * cells
    rows = {}
    for n in chart['notes']:
        lane = n['pad'] + ('(' + n['art'] + ')' if n.get('art') else '')
        i = round(n['p'] * chart['sub'])
        if abs(n['p'] * chart['sub'] - i) > 0.01:
            lane += ' [off grid]'
            i = int(n['p'] * chart['sub'])
        row = rows.setdefault(lane, ['.'] * total)
        if 0 <= i < total:
            row[i] = 'g' if n.get('grace') else 'X' if n['v'] >= 110 else 'o' if n['v'] < 55 else 'x'
    def order(l):
        base = l.split('(')[0].split(' ')[0]
        return (LANE_ORDER.index(base) if base in LANE_ORDER else 99, l)
    lines = []
    for lane in sorted(rows, key=order):
        r = ''.join(rows[lane])
        lines.append('%-14s |%s|' % (lane, '|'.join(' '.join(r[b * cells + c * chart['sub']: b * cells + (c + 1) * chart['sub']]
                                                              for c in range(chart['pulses'])) for b in range(chart['bars']))))
    return '\n'.join(lines)


def check_image(exercises, dst):
    """One picture of every exercise as lanes on a grid, to hold up against the sheet."""
    from PIL import Image, ImageDraw, ImageFont
    cw, rh, lw = 16, 18, 120
    try:
        font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 13)
    except Exception:
        font = ImageFont.load_default()
    blocks = []
    for e in exercises:
        c = e['chart']
        cells = c['bars'] * c['pulses'] * c['sub']
        lanes = sorted({n['pad'] + ('-' + n['art'] if n.get('art') else '') for n in c['notes']},
                       key=lambda l: LANE_ORDER.index(l.split('-')[0]) if l.split('-')[0] in LANE_ORDER else 99)
        blocks.append((e, c, cells, lanes))
    W = lw + max(b[2] for b in blocks) * cw + 20
    H = sum(30 + len(b[3]) * rh + 16 for b in blocks) + 10
    im = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(im)
    y = 8
    for e, c, cells, lanes in blocks:
        d.text((8, y), 'Exercise %d  %s  (%s, %d bars)' % (e['index'], e['label'], c['ts'], c['bars']), fill='black', font=font)
        y += 24
        for li, lane in enumerate(lanes):
            d.text((8, y + li * rh + 2), lane, fill='black', font=font)
        for i in range(cells + 1):
            x = lw + i * cw
            strong = i % (c['pulses'] * c['sub']) == 0
            beat = i % c['sub'] == 0
            d.line([(x, y), (x, y + len(lanes) * rh)], fill='black' if strong else '#999' if beat else '#ddd', width=2 if strong else 1)
        for li in range(len(lanes) + 1):
            d.line([(lw, y + li * rh), (lw + cells * cw, y + li * rh)], fill='#ddd')
        for n in c['notes']:
            lane = n['pad'] + ('-' + n['art'] if n.get('art') else '')
            li = lanes.index(lane)
            x = lw + n['p'] * c['sub'] * cw
            cy = y + li * rh + rh / 2
            r = 3 if n.get('grace') or n['v'] < 55 else 7 if n['v'] >= 110 else 5
            col = '#c00' if n['v'] >= 110 else '#06c'
            d.ellipse([x - r, cy - r, x + r, cy + r], fill=col if not n.get('grace') else 'white', outline=col)
        y += len(lanes) * rh + 16
    im.save(dst)


def cmd_sheet(a):
    src = os.path.abspath(a.sheet)
    name = re.sub(r'[^A-Za-z0-9._-]+', '-', os.path.splitext(os.path.basename(src))[0])
    out = os.path.abspath(a.out or os.path.join(HERE, 'out', name))
    os.makedirs(out, exist_ok=True)
    if a.key:
        apply_key(a.key)
    xmls = [a.xml] if a.xml else run_audiveris(src, os.path.join(out, 'omr'))
    measures = []
    for x in xmls:
        measures += parse_score(read_musicxml(x))
    if not measures:
        raise SystemExit('No bars found in the MusicXML.')
    groups = split_exercises(measures, a.split)
    title = a.title or name
    exercises, report = [], []
    for i, bars in enumerate(groups, 1):
        label = next((w for b in bars for w in b['words'] if len(w) < 30), None) or 'Ex %d' % i
        c = exercise_chart('%s %s' % (title[:16], label) if not a.title else '%s %d' % (title[:24], i), bars)
        unknown = [u for b in bars for u in b['unknown']]
        exercises.append({'index': i, 'label': label, 'bars_from': bars[0]['number'], 'chart': c, 'unknown': unknown})
        report.append('Exercise %d (%s): %d bars, %s, %d notes%s\n%s\n' % (
            i, label, c['bars'], c['ts'], len(c['notes']), ('  NOT MAPPED: ' + ', '.join(sorted(set(unknown)))) if unknown else '', grid_text(c)))
        base = os.path.join(out, '%s-ex%d' % (name, i))
        with open(base + '.sheet.drumhero.json', 'w') as f:
            json.dump(c, f)
        with open(base + '.sheet.mid', 'wb') as f:
            f.write(chart_to_midi(c))
    with open(os.path.join(out, name + '.exercises.json'), 'w') as f:
        json.dump({'source': src, 'title': title, 'exercises': exercises}, f, indent=1)
    check_image(exercises, os.path.join(out, name + '.check.png'))
    with open(os.path.join(out, name + '.check.txt'), 'w') as f:
        f.write('\n'.join(report))
    print('\n'.join(report))
    print('%d exercises written to %s' % (len(exercises), out))
    return out


# ============================================================ 2. stem ============================================================

def ffmpeg():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def to_wav(src, dst, sr=44100):
    subprocess.run([ffmpeg(), '-y', '-loglevel', 'error', '-i', src, '-vn', '-ac', '2', '-ar', str(sr), dst], check=True)
    return dst


def cmd_stem(a):
    src = os.path.abspath(a.audio)
    out = os.path.splitext(src)[0] + '.drums.wav'
    with tempfile.TemporaryDirectory() as work:
        wav = to_wav(src, os.path.join(work, 'in.wav'))
        print('Separating the drums with Demucs (htdemucs). This takes a few minutes and uses all CPU cores.')
        r = subprocess.run([sys.executable, '-m', 'demucs', '--two-stems=drums', '-n', 'htdemucs', '-j', str(a.jobs), '-o', work, wav])
        if r.returncode:
            raise SystemExit('Demucs failed.')
        shutil.copy(os.path.join(work, 'htdemucs', 'in', 'drums.wav'), out)
    print('Drum stem:', out)
    return out


# ============================================================ 3. align ============================================================

SR, HOP = 22050, 220          # 10 ms frames


def load_mono(path):
    import numpy as np, soundfile as sf
    with tempfile.TemporaryDirectory() as work:
        try:
            y, sr = sf.read(path, always_2d=True)
        except Exception:
            y, sr = sf.read(to_wav(path, os.path.join(work, 'x.wav')), always_2d=True)
    y = y.mean(axis=1).astype('float32')
    if sr != SR:
        import librosa
        y = librosa.resample(y, orig_sr=sr, target_sr=SR)
    return y


def band_envelopes(y):
    """Onset strength in three bands: kick (<150 Hz), snare and toms (150 Hz to 2 kHz), cymbals (>5 kHz). Each is scaled to 0..1."""
    import numpy as np, librosa
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=HOP)) ** 0.5
    f = librosa.fft_frequencies(sr=SR, n_fft=2048)
    envs = []
    for lo, hi in ((30, 150), (150, 2000), (5000, 11000)):
        b = S[(f >= lo) & (f < hi)]
        flux = np.maximum(0, np.diff(b, axis=1, prepend=b[:, :1])).sum(axis=0)
        flux = flux - np.convolve(flux, np.ones(31) / 31, mode='same')          # take away the slow part
        flux = np.maximum(flux, 0)
        ref = np.percentile(flux, 99.5) or 1
        envs.append(np.minimum(flux / ref, 1.0))
    full = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP)
    full = np.minimum(full / (np.percentile(full, 99.5) or 1), 1.0)
    n = min(len(e) for e in envs + [full])
    return np.stack([e[:n] for e in envs]), full[:n]


def peaks(env, thresh=0.12, gap=3):
    import numpy as np
    idx = [i for i in range(1, len(env) - 1) if env[i] >= thresh and env[i] >= env[i - 1] and env[i] > env[i + 1]]
    out = []
    for i in idx:
        if out and i - out[-1] < gap:
            if env[i] > env[out[-1]]:
                out[-1] = i
        else:
            out.append(i)
    return np.array(out, dtype=int)


def pattern(chart):
    """Hits of one pass, per band: [(position in clicks, band, weight)]. Grace notes and ghost notes are left out."""
    hits = {}
    for n in chart['notes']:
        if n.get('grace') or n['v'] < 55:
            continue
        b = BAND[n['pad']]
        hits[(round(n['p'], 4), b)] = max(hits.get((round(n['p'], 4), b), 0), 1.0 if b != 2 else 0.6)
    return [(p, b, w) for (p, b), w in sorted(hits.items())]


def search(chart, envs, bpm_lo, bpm_hi, frames_lo=0, frames_hi=None, min_reps=1, reps=None):
    """Best (score, start frame, bpm, repeats) for the exercise looped back to back, over every tempo and start."""
    import numpy as np
    from scipy.signal import fftconvolve
    pat = pattern(chart)
    span = chart['bars'] * chart['pulses']
    n = envs.shape[1]
    frames_hi = frames_hi or n
    sm = np.stack([np.convolve(e, [0.5, 1, 0.5], mode='same') for e in envs])   # allow one frame of slop
    best = None
    clicks_per_beat = 1
    bpm = bpm_lo
    while bpm <= bpm_hi:
        fpc = 60.0 / bpm / (HOP / SR)            # frames per click
        loop = span * fpc
        reps_n = reps or max(min_reps, 2)
        L = int(math.ceil(loop * reps_n)) + 2
        score = np.zeros(n)
        for b in range(3):
            k = np.zeros(L)
            for r in range(reps_n):
                for p, bb, w in pat:
                    if bb == b:
                        k[int(round((r * span + p) * fpc))] += w
            if k.any():
                score += fftconvolve(sm[b], k[::-1], mode='full')[L - 1:L - 1 + n]
        score /= max(1, sum(w for _, _, w in pat) * reps_n)
        lo, hi = frames_lo, max(frames_lo + 1, min(frames_hi, n - L))
        i = lo + int(np.argmax(score[lo:hi]))
        if best is None or score[i] > best[0]:
            best = (float(score[i]), i, bpm, score, loop)
        bpm += 0.25 if bpm < 100 else 0.5
    # The best window may start on a later pass: step back a pass at a time while the earlier pass matches as well.
    s, i, bpm, score, loop = best
    while not reps:
        j0 = int(round(i - loop))
        if j0 - 6 < frames_lo:
            break
        j = j0 - 6 + int(np.argmax(score[j0 - 6:j0 + 7]))
        if score[j] < 0.7 * s:
            break
        i = j
    return s, i, bpm


def fit_beats(chart, envs, start, bpm, max_reps=64, tol=0.07, keep=0.35):
    """From a rough start and tempo, walk the exercise pass by pass, moving each beat onto the hits played there.
    Stops when a pass no longer matches. Returns (beat times in seconds, passes, per-note matches)."""
    import numpy as np
    fsec = HOP / SR
    pk = [peaks(e) * fsec for e in envs]
    pat = pattern(chart)
    span = chart['bars'] * chart['pulses']
    beat = 60.0 / bpm
    t0 = start * fsec
    beats = [t0]
    matched_all = []
    reps = 0
    while reps < max_reps:
        ok = 0
        for k in range(span):
            # Expected hits on this beat and the next half beat, from the beat's current time and tempo.
            expect = [(p - (reps * 0) - k, b, w) for p, b, w in pat if k <= p < k + 1]
            tb = beats[-1]
            diffs = []
            for p, b, w in expect:
                te = tb + (p) * beat
                arr = pk[b]
                if len(arr) == 0:
                    continue
                j = np.searchsorted(arr, te)
                cand = [arr[x] for x in (j - 1, j) if 0 <= x < len(arr)]
                d = min(cand, key=lambda c: abs(c - te)) - te if cand else None
                if d is not None and abs(d) <= tol:
                    diffs.append((d, w, p))
            if expect:
                hit_rate = len(diffs) / len(expect)
                ok += hit_rate
            if diffs:
                # Hits on the beat itself move the beat; later hits in the beat also tell the tempo.
                on = [d for d, w, p in diffs if p < 0.05]
                shift = float(np.median(on)) if on else float(np.median([d for d, w, p in diffs])) * 0.5
                beats[-1] += shift
                matched_all.append((reps, k, len(diffs), len(expect)))
                later = [(beats[-1] + p * beat + d - shift, p) for d, w, p in diffs if p >= 0.2]
                if later:
                    est = np.median([(t - beats[-1]) / p for t, p in later])
                    if 0.8 * beat < est < 1.25 * beat:
                        beat = 0.7 * beat + 0.3 * est
            beats.append(beats[-1] + beat)
        rate = ok / max(1, sum(1 for k in range(span) if any(k <= p < k + 1 for p, _, _ in pat)))
        if rate < keep:
            beats = beats[:len(beats) - span]
            break
        reps += 1
        # Smooth the tempo over the last pass.
        if len(beats) > 3:
            beat = 0.5 * beat + 0.5 * (beats[-1] - beats[-1 - min(span, len(beats) - 1)]) / min(span, len(beats) - 1)
    return beats, reps


def beat_grid(y):
    """Beat times of a backing track (no drums), from librosa's beat tracker, made steady by a straight-line fit."""
    import numpy as np, librosa
    tempo, bt = librosa.beat.beat_track(y=y, sr=SR, hop_length=HOP, units='time', tightness=200)
    bt = np.asarray(bt)
    i = np.arange(len(bt))
    period, t0 = np.polyfit(i, bt, 1)
    resid = bt - (t0 + period * i)
    keep = np.abs(resid) < 0.04
    period, t0 = np.polyfit(i[keep], bt[keep], 1)
    return t0, period, bt


def chart_from_beats(ex_chart, beats, reps, clip_start):
    """The exercise repeated reps times, with a tempo entry per beat from the performance, and the audio offset set."""
    c = json.loads(json.dumps(ex_chart))
    span = c['bars'] * c['pulses']
    notes = []
    for r in range(reps):
        for n in ex_chart['notes']:
            m = dict(n)
            m['p'] = round(n['p'] + r * span, 4)
            notes.append(m)
    c['notes'] = notes
    c['bars'] = ex_chart['bars'] * reps
    c['sections'] = [{'name': 'Pass %d' % (r + 1), 'bar': r * ex_chart['bars']} for r in range(reps)] if reps > 1 else c['sections']
    gaps = [beats[i + 1] - beats[i] for i in range(len(beats) - 1)][:span * reps]
    bpms = [60.0 / g for g in gaps]
    c['bpm'] = round(sorted(bpms)[len(bpms) // 2], 2)
    tempo = []
    for i, b in enumerate(bpms):
        if not tempo or abs(tempo[-1]['bpm'] - b) > 0.3:
            tempo.append({'p': i, 'bpm': round(b, 2)})
    if len(tempo) > 1:
        c['tempo'] = tempo
    else:
        c.pop('tempo', None)
    c['audioOffset'] = round((beats[0] - clip_start) * 1000)
    return c


def write_clip(audio, t0, t1, dst):
    subprocess.run([ffmpeg(), '-y', '-loglevel', 'error', '-ss', '%.3f' % max(0, t0), '-to', '%.3f' % t1, '-i', audio,
                    '-vn', '-ac', '2', '-ar', '44100', dst], check=True)


def cmd_align(a):
    import numpy as np
    base = a.lesson
    meta_path = base if base.endswith('.exercises.json') else glob.glob(os.path.join(base, '*.exercises.json'))[0]
    meta = json.load(open(meta_path))
    out = os.path.dirname(meta_path)
    name = os.path.basename(meta_path).replace('.exercises.json', '')
    audio = os.path.abspath(a.audio)
    print('Loading audio...')
    y = load_mono(a.stem or audio)
    dur = len(y) / SR
    todo = [e for e in meta['exercises'] if not a.only or e['index'] in a.only]
    results = []
    if a.play_along:
        t0, period, bt = beat_grid(y)
        if a.first_beat is not None:
            t0 = a.first_beat
        print('Backing track: %.2f BPM, first beat at %.3f s' % (60 / period, t0))
        for e in todo:
            ex = e['chart']
            span = ex['bars'] * ex['pulses']
            beats_per_click = 1.5 if ex['ts'].endswith('/8') and ex['pulses'] != int(ex['ts'].split('/')[0]) else 1
            click = period * beats_per_click
            start = t0 + a.lead_in * click * ex['pulses']
            reps = max(1, int((dur - start - 0.5) // (span * click)))
            beats = [start + i * click for i in range(span * reps + 1)]
            c = chart_from_beats(ex, beats, reps, 0.0)
            c['title'] = ex['title']
            c.pop('tempo', None)
            c['bpm'] = round(60 / click, 2)
            results.append((e, c, 0.0, dur, None))
    else:
        envs, _ = band_envelopes(y)
        frames = envs.shape[1]
        cursor = 0
        for e in todo:
            ex = e['chart']
            lo = int(a.start * SR / HOP) if a.start else 0
            hi = int(a.end * SR / HOP) if a.end else frames
            score, start, bpm = search(ex, envs, a.bpm_lo, a.bpm_hi, lo, hi, reps=a.passes)
            beats, reps = fit_beats(ex, envs, start, bpm, max_reps=a.passes or 64)
            span = ex['bars'] * ex['pulses']
            # Look one pass back at a time, at the tempo of the first pass found, for passes the search skipped.
            while reps and not a.passes:
                beat0 = (beats[span] - beats[0]) / span
                prev0 = beats[0] - span * beat0
                if prev0 < (a.start or 0) + 0.2:
                    break
                pb, pr = fit_beats(ex, envs, int(round(prev0 * SR / HOP)), 60 / beat0, max_reps=1)
                if pr != 1 or abs(pb[span] - beats[0]) > 0.08:
                    break
                beats = pb[:span] + beats
                reps += 1
            if reps == 0:
                print('Exercise %d: no clear performance found (best match %.2f at %.1f s, %.1f BPM).' % (e['index'], score, start * HOP / SR, bpm))
                continue
            beats = beats[:span * reps + 1]
            clip0 = max(0.0, beats[0] - a.pre)
            clip1 = min(dur, beats[-1] + a.post)
            c = chart_from_beats(ex, beats, reps, clip0)
            results.append((e, c, clip0, clip1, (score, bpm)))
            print('Exercise %d: %d passes from %.2f s, about %.1f BPM (match %.2f).' % (e['index'], reps, beats[0], c['bpm'], score))
    for e, c, clip0, clip1, info in results:
        b = os.path.join(out, '%s-ex%d' % (name, e['index']))
        with open(b + '.drumhero.json', 'w') as f:
            json.dump(c, f)
        with open(b + '.mid', 'wb') as f:
            f.write(chart_to_midi(c))
        if not a.no_clip and not a.play_along:
            write_clip(audio, clip0, clip1, b + '.clip.wav')
        if not a.play_along and not a.no_check:
            report_alignment(c, a.stem or audio, clip0, b + '.timing.txt')
    print('Done. In Drum Hero: Settings, My songs, Import chart (the .drumhero.json), then Attach audio (%s).' % (
        os.path.basename(audio) if a.play_along or a.no_clip else 'the matching .clip.wav'))


def report_alignment(c, audio, clip0, dst):
    """How far each chart note lands from the nearest hit in its band, for a check by eye."""
    import numpy as np
    y = load_mono(audio)
    envs, _ = band_envelopes(y)
    fsec = HOP / SR
    pk = [peaks(e) * fsec for e in envs]
    ms = time_map(c)
    errs = {0: [], 1: [], 2: []}
    for n in c['notes']:
        if n.get('grace'):
            continue
        t = clip0 + (ms(n['p']) + c.get('audioOffset', 0)) / 1000
        arr = pk[BAND[n['pad']]]
        if len(arr):
            d = arr[np.argmin(np.abs(arr - t))] - t
            errs[BAND[n['pad']]].append(d * 1000)
    with open(dst, 'w') as f:
        for b, name in ((0, 'kick'), (1, 'snare/toms'), (2, 'cymbals')):
            e = np.array(errs[b])
            if len(e):
                f.write('%-11s %4d notes: median %+5.1f ms, within 30 ms %3.0f%%, within 60 ms %3.0f%%\n' % (
                    name, len(e), np.median(e), 100 * np.mean(np.abs(e) <= 30), 100 * np.mean(np.abs(e) <= 60)))
    print(open(dst).read())


def time_map(chart):
    tm = sorted(chart.get('tempo') or [{'p': 0, 'bpm': chart['bpm']}], key=lambda s: s['p'])
    seg, t = [], 0.0
    for i, s in enumerate(tm):
        if i:
            t += (s['p'] - tm[i - 1]['p']) * 60000 / tm[i - 1]['bpm']
        seg.append((s['p'], t, s['bpm']))
    def ms(p):
        s = seg[0]
        for x in seg:
            if x[0] <= p:
                s = x
            else:
                break
        return s[1] + (p - s[0]) * 60000 / s[2]
    return ms


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('sheet', help='read a lesson sheet into one chart per exercise')
    s.add_argument('sheet')
    s.add_argument('--xml', help='use this MusicXML instead of running Audiveris')
    s.add_argument('--out')
    s.add_argument('--title')
    s.add_argument('--key', help="the sheet's drum key where it differs from the usual one, e.g. 'B4=snare,C5=tom2'")
    s.add_argument('--split', choices=['auto', 'barlines', 'systems'], default='auto', help='how exercises are told apart')
    s.set_defaults(fn=cmd_sheet)
    t = sub.add_parser('stem', help='make a drum stem with Demucs')
    t.add_argument('audio')
    t.add_argument('--jobs', type=int, default=1)
    t.set_defaults(fn=cmd_stem)
    l = sub.add_parser('align', help='line the exercise charts up with the lesson audio')
    l.add_argument('lesson', help='the folder (or .exercises.json) that "sheet" wrote')
    l.add_argument('audio', help='the lesson audio (any format ffmpeg reads, video files too)')
    l.add_argument('--stem', help='a drums-only stem of the same audio (Moises or Demucs); used for finding hits')
    l.add_argument('--only', type=int, nargs='+', help='exercise numbers to align')
    l.add_argument('--start', type=float, help='look for the exercise after this many seconds')
    l.add_argument('--end', type=float, help='and before this many seconds')
    l.add_argument('--bpm-lo', type=float, default=50)
    l.add_argument('--bpm-hi', type=float, default=180)
    l.add_argument('--pre', type=float, default=3.0, help='seconds of audio kept before the first beat')
    l.add_argument('--post', type=float, default=1.0)
    l.add_argument('--play-along', action='store_true', help='the audio is a backing track with no drums')
    l.add_argument('--first-beat', type=float, help='play-along: where the first beat is, in seconds, if the beat finder misses it')
    l.add_argument('--lead-in', type=int, default=0, help='play-along: bars of count-in before the exercise starts')
    l.add_argument('--passes', type=int, help='the exercise is played this many times in a row (1 when it is played once between other bars)')
    l.add_argument('--no-clip', action='store_true')
    l.add_argument('--no-check', action='store_true')
    l.set_defaults(fn=cmd_align)
    a = ap.parse_args()
    a.fn(a)


if __name__ == '__main__':
    main()
