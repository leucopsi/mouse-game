"""tune.py: run after samples.mjs. Makes the samples of one instrument equally loud, cuts the slow start of each, and gives the timpani their measured pitch.
Rewrites samples.json as instrument -> [midi, file, gain, seconds to skip]. The harp files above 93 are copies of lower ones in the library and are left out."""
import json, subprocess, os, numpy as np
D = os.path.join(os.path.dirname(__file__), '../../game/public/assets/music/'); man = json.load(open(D + 'samples.json')); DRUM = [41.45, 46.7, 49.45, 52.5, 54.6]; out = {}
for k, l in man.items():
    rows = []; slow = k in ('cello', 'clar')
    for i, e in enumerate(l):
        n, f = e[:2]
        if k == 'harp' and n > 93: continue
        a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', D + f, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32); on = np.argmax(abs(a) > abs(a).max() * .3) / 48000; q = float(max(0, on - (.05 if slow else .004))); b = a[int(q * 48000):]; b = b[4800:72000] if slow else b[:24000]
        rows.append([DRUM[i] if k == 'timp' else n, f, 20 * np.log10(np.sqrt((b ** 2).mean())), round(q, 3) if q > .004 else 0])
    mid = np.median([r[2] for r in rows]); out[k] = [[n, f, round(float(10 ** (np.clip(mid - r, -6, 8) / 20)), 2), q] for n, f, r, q in rows]
json.dump(out, open(D + 'samples.json', 'w', newline=''), separators=(',', ':'))
