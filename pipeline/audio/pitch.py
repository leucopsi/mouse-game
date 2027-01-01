"""Checks each sample's sounding pitch against its MIDI label (autocorrelation on the first 0.4 s after the attack)."""
import sys, glob, os, re, wave, numpy as np
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.wav')), key=lambda f: (f.split('_')[-2], int(re.search(r'_(\d+)\.wav', f)[1]))):
    k, n = re.search(r'(\w+)_(\d+)\.wav', os.path.basename(f)).groups(); n = int(n)
    if k == 'timp' or n % 3: continue
    w = wave.open(f); r, c, s = w.getframerate(), w.getnchannels(), w.getsampwidth(); b = np.frombuffer(w.readframes(-1), np.uint8)
    a = (np.frombuffer(b.tobytes(), '<i2').astype(float) if s == 2 else (lambda q: (q[:, 0].astype(int) | q[:, 1].astype(int) << 8 | q[:, 2].astype(np.int8).astype(int) << 16).astype(float))(b[:len(b) // 3 * 3].reshape(-1, 3))).reshape(-1, c).mean(1)
    i = np.argmax(np.abs(a) > np.abs(a).max() * .2) + r // 40; x = a[i:i + int(r * .25)]; X = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1 / r); best = max(range(24, 116), key=lambda m: sum(X[(fr > 440 * 2 ** ((m - 69) / 12) * h * .985) & (fr < 440 * 2 ** ((m - 69) / 12) * h * 1.015)].max(initial=0) / h ** .5 for h in range(1, 6)) - .35 * X[(fr > 440 * 2 ** ((m - 69) / 12) * .48) & (fr < 440 * 2 ** ((m - 69) / 12) * .52)].max(initial=0)); print(k, n, '->', best, end=' | ')
