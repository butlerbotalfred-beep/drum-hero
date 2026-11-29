import json, sys
c = json.load(open(sys.argv[1])); t = json.load(open(sys.argv[2])); pre = float(sys.argv[3]) if len(sys.argv) > 3 else 3
tm = sorted(c.get('tempo') or [{'p': 0, 'bpm': c['bpm']}], key=lambda s: s['p'])
def ms(p):
    tt = 0; prev = tm[0]
    for s in tm[1:]:
        if s['p'] <= p: tt += (s['p'] - prev['p']) * 60000 / prev['bpm']; prev = s
    return tt + (p - prev['p']) * 60000 / prev['bpm']
clip0 = max(0, t['beats'][0] - pre)
n = c['bars'] * c['pulses'] + 1
errs = [(clip0 + (ms(i) + c['audioOffset']) / 1000 - b) * 1000 for i, b in enumerate(t['beats'][:n])]
print('passes', c['bars'] // 2, 'bpm', c['bpm'], 'beat errors ms: max %.1f mean %.1f' % (max(map(abs, errs)), sum(errs) / len(errs)))
