"""measure.py <dir with wav files> [name filter] [--pic out.png]: level, clipping, clicks and spectrum of what game/tools/sound.mjs rendered.
Columns: seconds that sound, integrated loudness and loudest 0.4 s (LUFS, BS.1770), peak dBFS, samples at or over full scale, spectral centre in Hz,
share of energy below 150 Hz, 150 to 2000 and above, attack in ms, largest jump between two samples against the peak (clicks)."""
import sys, os, re, json, glob, numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter, spectrogram
def kw(x):  # K weighting at 48 kHz
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); return lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], x, axis=0)
def lufs(x, r=48000):
    n = int(.4 * r); y = kw(x) ** 2; c = np.vstack([np.zeros((1, y.shape[1])), np.cumsum(y, 0)]); i = np.arange(0, max(1, len(y) - n + 1), n // 4); p = ((c[np.minimum(i + n, len(y))] - c[i]) / n).sum(1); L = -.691 + 10 * np.log10(p + 1e-12)
    g = p[L > -70]; m = L.max(); return (-99, m) if not len(g) else ((lambda t: -.691 + 10 * np.log10(g[g > t].mean()))(10 ** ((-.691 + 10 * np.log10(g.mean()) - 10 + .691) / 10)), m)
def look(f):
    r, x = wavfile.read(f); x = np.atleast_2d(x.astype(float).T).T; m = np.abs(x).max(1); pk = m.max()
    if pk < 1e-5: return None, r, x
    on = np.where(m > pk * .01)[0]; a, b = on[0], on[-1]; e = np.convolve(m, np.ones(96) / 96, 'same'); at = (np.argmax(e[a:b + 1] > e.max() * .7)) / r * 1000; y = x[a:b + 1].mean(1); X = np.abs(np.fft.rfft(y * np.hanning(len(y)) if b - a > r else y, max(len(y), r))) ** 2; q = np.fft.rfftfreq(max(len(y), r), 1 / r); T = X.sum()
    I, M = lufs(x, r); return dict(sec=(b - a) / r, I=I, M=M, pk=20 * np.log10(pk), over=int((m >= .999).sum()), hz=(X * q).sum() / T, lo=X[q < 150].sum() / T, mid=X[(q >= 150) & (q < 2000)].sum() / T, hi=X[q >= 2000].sum() / T, att=at, jump=np.abs(np.diff(x, axis=0)).max() / pk, end=20 * np.log10(np.abs(x[-480:]).max() + 1e-9)), r, x
if __name__ == '__main__':
    a = [v for v in sys.argv[1:] if not v.startswith('--')]; pic = '--pic' in sys.argv and a.pop(); F = [f for f in sorted(glob.glob(os.path.join(a[0], '*.wav'))) if len(a) < 2 or re.search(a[1], os.path.basename(f))]; print(f"{'':16} {'sec':>5} {'LUFS':>6} {'max':>6} {'peak':>6} {'over':>4} {'Hz':>6}  low  mid high  {'att':>5} jump  end"); S = []
    for f in F:
        d, r, x = look(f); n = os.path.basename(f)[:-4]; S.append((n, r, x)); print(f"{n:16} SILENT" if d is None else f"{n:16} {d['sec']:5.2f} {d['I']:6.1f} {d['M']:6.1f} {d['pk']:6.1f} {d['over']:4d} {d['hz']:6.0f} {d['lo']:4.2f} {d['mid']:4.2f} {d['hi']:4.2f} {d['att']:6.1f} {d['jump']:4.2f} {d['end']:4.0f}")
    if pic:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; c = min(8, len(S)); w = -(-len(S) // c); fig, A = plt.subplots(w, c, figsize=(c * 2.3, w * 1.9), squeeze=False)
        for q in A.flat: q.axis('off')
        for q, (n, r, x) in zip(A.flat, S): y = x.mean(1); fr, t, Z = spectrogram(y, r, nperseg=1024, noverlap=768); Z = 10 * np.log10(Z + 1e-14); q.imshow(np.array([Z[np.searchsorted(fr, h).clip(0, len(fr) - 1)] for h in np.geomspace(47, 16000, 90)]), origin='lower', aspect='auto', vmin=Z.max() - 70, vmax=Z.max(), cmap='magma'); q.set_title(f"{n} {len(y) / r:.1f}s", fontsize=7)
        fig.tight_layout(pad=.3); fig.savefig(pic, dpi=80)
