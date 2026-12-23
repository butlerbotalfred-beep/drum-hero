#!/usr/bin/env python3
"""Reference note counts for the Ultimate Worship MIDI Drum Pack (plan test 0.5).

This parser is deliberately separate from the game: it shares no code with it and is written in a
different language. It reads every .mid file under the pack folder and writes, for each file, how many
notes fall on each MIDI pitch and on each drum, plus tempo, length and velocity range.

It stores counts only. It never writes note positions, so the output is not a copy of the pack.

    python3 -I rig/pack_reference.py "/path/to/Ultimate Worship MIDI Drum Pack" rig/fixtures/pack-reference.json
"""
import hashlib, json, os, struct, sys

# Drum assignment fixed by plan test 8.4.
DRUM = {36: 'kick', 38: 'snare', 40: 'snare', 42: 'hihat', 46: 'hihat-open', 48: 'tom1', 50: 'tom1', 45: 'tom2',
        41: 'tom3', 43: 'tom3', 49: 'crash1', 57: 'crash2', 51: 'ride', 52: 'ride'}


def varlen(d, o):
    v = 0
    while True:
        b = d[o]; o += 1
        v = (v << 7) | (b & 0x7F)
        if not b & 0x80:
            return v, o


def read_midi(path):
    d = open(path, 'rb').read()
    if d[:4] != b'MThd':
        raise ValueError('not a MIDI file')
    hlen, fmt, ntracks, division = struct.unpack('>IHHH', d[4:14])
    if division & 0x8000:
        raise ValueError('SMPTE time division is not supported')
    o = 8 + hlen
    notes, tempos, sigs = [], [], []
    for _ in range(ntracks):
        if d[o:o + 4] != b'MTrk':
            raise ValueError('bad track header')
        tlen = struct.unpack('>I', d[o + 4:o + 8])[0]
        o += 8
        end = o + tlen
        tick, running = 0, 0
        while o < end:
            delta, o = varlen(d, o)
            tick += delta
            status = d[o]
            if status & 0x80:
                o += 1
                if status < 0xF0:
                    running = status
            else:
                status = running
            if status == 0xFF:
                kind = d[o]; o += 1
                ln, o = varlen(d, o)
                if kind == 0x51:
                    tempos.append((tick, 60000000 / int.from_bytes(d[o:o + 3], 'big')))
                elif kind == 0x58:
                    sigs.append((tick, d[o], 1 << d[o + 1]))
                o += ln
            elif status in (0xF0, 0xF7):
                ln, o = varlen(d, o)
                o += ln
            else:
                kind = status & 0xF0
                d1 = d[o]; o += 1
                d2 = 0
                if kind not in (0xC0, 0xD0):
                    d2 = d[o]; o += 1
                if kind == 0x90 and d2 > 0:
                    notes.append((tick, d1, d2, status & 0x0F))
        o = end
    return {'format': fmt, 'ppq': division, 'notes': notes, 'tempos': tempos, 'sigs': sigs, 'sha256': hashlib.sha256(d).hexdigest()}


def main():
    root, out = sys.argv[1], sys.argv[2]
    files = []
    for folder in sorted(os.listdir(root)):
        fp = os.path.join(root, folder)
        if not os.path.isdir(fp):
            continue
        for name in sorted(os.listdir(fp)):
            if not name.lower().endswith('.mid'):
                continue
            m = read_midi(os.path.join(fp, name))
            num, den = (m['sigs'][0][1], m['sigs'][0][2]) if m['sigs'] else (4, 4)
            bar_ticks = m['ppq'] * 4 * num / den
            last = max(n[0] for n in m['notes'])
            by_pitch, by_drum, unmapped = {}, {}, 0
            for _, pitch, _, _ in m['notes']:
                by_pitch[str(pitch)] = by_pitch.get(str(pitch), 0) + 1
                if pitch in DRUM:
                    by_drum[DRUM[pitch]] = by_drum.get(DRUM[pitch], 0) + 1
                else:
                    unmapped += 1
            # Two notes on the same pitch at the same tick would be one hit on a real drum.
            seen, same_tick = set(), 0
            for tick, pitch, _, _ in m['notes']:
                if (tick, pitch) in seen:
                    same_tick += 1
                seen.add((tick, pitch))
            # Two different pitches of one drum at the same tick (for example 41 and 43, both the floor tom)
            # are also a single hit on a three-tom kit. hitsByDrum counts such a pile-up once.
            hits, same_drum = {}, 0
            seen_drum = set()
            for tick, pitch, _, _ in m['notes']:
                drum = DRUM.get(pitch)
                if drum is None:
                    continue
                if (tick, drum) in seen_drum:
                    same_drum += 1
                    continue
                seen_drum.add((tick, drum))
                hits[drum] = hits.get(drum, 0) + 1
            vels = [n[2] for n in m['notes']]
            files.append({
                'folder': folder, 'title': name[:-4], 'sha256': m['sha256'],
                'timeSignature': '%d/%d' % (num, den), 'bpm': round(m['tempos'][0][1], 3) if m['tempos'] else 120.0,
                'tempoChanges': len(m['tempos']), 'ppq': m['ppq'],
                'bars': int(last // bar_ticks) + 1,
                'notes': len(m['notes']), 'notesByPitch': dict(sorted(by_pitch.items(), key=lambda kv: int(kv[0]))),
                'notesByDrum': dict(sorted(by_drum.items())), 'unmappedNotes': unmapped, 'samePitchSameTick': same_tick,
                'hitsByDrum': dict(sorted(hits.items())), 'hits': sum(hits.values()), 'sameDrumSameTick': same_drum,
                'velocityMin': min(vels), 'velocityMax': max(vels), 'velocitySum': sum(vels),
                'midiChannels': sorted({n[3] + 1 for n in m['notes']}),
            })
    folders = {}
    for f in files:
        folders[f['folder']] = folders.get(f['folder'], 0) + 1
    total_pitch = {}
    for f in files:
        for k, v in f['notesByPitch'].items():
            total_pitch[k] = total_pitch.get(k, 0) + v
    ref = {'pack': os.path.basename(os.path.normpath(root)), 'drumAssignment': {str(k): v for k, v in sorted(DRUM.items())},
           'fileCount': len(files), 'filesPerFolder': folders, 'totalNotes': sum(f['notes'] for f in files), 'totalHits': sum(f['hits'] for f in files),
           'totalNotesByPitch': dict(sorted(total_pitch.items(), key=lambda kv: int(kv[0]))), 'files': files}
    with open(out, 'w') as fh:
        json.dump(ref, fh, indent=1)
    print('%d files, %d notes, folders %s' % (len(files), ref['totalNotes'], folders))
    print('unmapped notes:', sum(f['unmappedNotes'] for f in files), ' same pitch same tick:', sum(f['samePitchSameTick'] for f in files))
    print('distinct hits:', ref['totalHits'], ' same drum same tick:', sum(f['sameDrumSameTick'] for f in files),
          [(f['title'], f['sameDrumSameTick']) for f in files if f['sameDrumSameTick']])
    print('bars:', sorted({(f['bars']) for f in files}), ' tempo changes max:', max(f['tempoChanges'] for f in files))


if __name__ == '__main__':
    main()
