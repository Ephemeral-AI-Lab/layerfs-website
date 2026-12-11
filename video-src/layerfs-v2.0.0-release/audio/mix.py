"""Music + foley → one stereo mix for the LayerFS 2.0 release film: 48 kHz, exactly the film's length (136.0 s), integrated loudness about −16 LUFS
(core/render/mux.sh masters to −14 later), sample and 4× true peaks under −1.5 dBFS, a quiet room tone under everything, silent for the last 0.4 s.
Voice (VOICE=narration.json; warm lines get less presence, more body, gentler compression) ducks the score 8 dB and foley 4 dB; otherwise the score leads; the foley bus is lightly limited so slams sit in the music rather than on top of it.
Prints a diagnostic: per foley type, its peak and how far it stands above the score around it (local RMS, and per-band audibility).
Usage: mix.py <score.wav> <sfx.wav> <out mix.wav> [sfx_gain_db, default 0]   (reads <sfx>.json from foley.py for the diagnostic if present)"""
import sys, os, json
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d

SR = 48000; DUR = float(os.environ.get('DUR', 136.0)); N = int(round(DUR * SR)); END = DUR - .4
TARGET_LUFS = -16.0; CEIL_DB = -1.5
rng = np.random.default_rng(3)

def read(p):
    x, sr = sf.read(p, always_2d=True, dtype='float64')
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    x = np.nan_to_num(x[:, :2], nan=0., posinf=0., neginf=0.)
    if sr != SR:
        import soxr; x = soxr.resample(x, sr, SR)
    return x[:N] if len(x) >= N else np.vstack([x, np.zeros((N - len(x), 2))])
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def bpf(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def dB(x): return 20 * np.log10(np.maximum(x, 1e-12))

def lufs(x):
    """ITU-R BS.1770-4 integrated loudness (K-weighting at 48 kHz, 400 ms blocks, 75 % overlap, −70 LUFS absolute and −10 LU relative gates)"""
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    y = lfilter([1., -2., 1.], [1, -1.99004745483398, .99007225036621], y, axis=0)
    blk, hop = int(.4 * SR), int(.1 * SR); ms = (y ** 2).sum(1)
    cs = np.concatenate([[0], np.cumsum(ms)]); st = np.arange(0, len(ms) - blk + 1, hop)
    z = (cs[st + blk] - cs[st]) / blk; l = -.691 + 10 * np.log10(np.maximum(z, 1e-15))
    z = z[l > -70]
    if not len(z): return -99.
    rel = -.691 + 10 * np.log10(z.mean()) - 10; z2 = z[-.691 + 10 * np.log10(z) > rel]
    return float(-.691 + 10 * np.log10(z2.mean()))
def truepeak(x): return float(np.abs(resample_poly(x, 4, 1, axis=0)).max())

def limiter(x, ceil, look=.004, rel=.08):
    """look-ahead brickwall: gain from the stereo-linked peak envelope; min-filter then moving average so the gain is already down at the peak"""
    W = max(3, int(look * SR)) | 1; a = np.abs(x).max(1)
    g = np.minimum(1, ceil / np.maximum(a, 1e-9)); g = minimum_filter1d(g, 2 * W + 1); g = uniform_filter1d(g, W)
    # vectorised approximation of "fast down, slow up": take the min of g and a released version of the block minima
    blk = int(.005 * SR); nb = len(g) // blk + 1; bm = np.array([g[i * blk:(i + 1) * blk].min() if i * blk < len(g) else 1 for i in range(nb)])
    rb = np.exp(-blk / (rel * SR)); out = np.empty(nb); cur = 1.
    for i in range(nb): cur = bm[i] if bm[i] < cur else cur * rb + bm[i] * (1 - rb); out[i] = cur
    gr = np.interp(np.arange(len(g)), np.arange(nb) * blk + blk / 2, out)
    gs = np.minimum(g, gr)
    return x * gs[:, None], gs

m = read(sys.argv[1]); f = read(sys.argv[2]); OUT = sys.argv[3]
sfx_db = float(sys.argv[4]) if len(sys.argv) > 4 else 0.

# the score sets the level: about −18 LUFS on its own; the foley bus at a fixed offset, slams limited to the music's peak region
gm = 10 ** ((-18.0 - lufs(m)) / 20); m = m * gm
gf = 10 ** ((sfx_db + 6.0) / 20); f = f * gf
fl, flg = limiter(f, 10 ** (-7 / 20), .003, .12)
# room tone: a quiet pink-ish rumble and air, about −60 dBFS RMS, slowly breathing
def pink(n):
    w = np.fft.rfft(rng.standard_normal(n)); k = np.arange(len(w)); k[0] = 1
    return np.fft.irfft(w / np.sqrt(k), n)
room = np.stack([pink(N), pink(N)], 1); room = lp(hp(room, 40), 900) + .15 * bpf(np.stack([pink(N), pink(N)], 1), 2000, 6000)
room *= (1 + .15 * np.sin(2 * np.pi * np.arange(N) / SR / 9.0))[:, None]
room *= 10 ** (-60 / 20) / np.sqrt(np.mean(room ** 2))
fi = int(1.0 * SR); room[:fi] *= np.linspace(0, 1, fi)[:, None]
# narration (optional): VOICE=<narration.json>, one WAV per line in wav/ beside it; lines placed at their "t"
vo = np.zeros((N, 2)); VO = os.environ.get('VOICE')
if VO:
    import soxr
    vdir = os.path.join(os.path.dirname(VO), 'wav'); act = np.zeros(N); warm = np.zeros(N)
    for l in json.load(open(VO)):
        x, sr = sf.read(os.path.join(vdir, l['id'] + '.wav'), dtype='float64')
        if x.ndim > 1: x = x.mean(1)
        if sr != SR: x = soxr.resample(x, sr, SR)
        i = int(round(l['t'] * SR)); j = min(N, i + len(x)); vo[i:j, 0] += x[:j - i]; act[max(0, i - int(.18 * SR)):min(N, j + int(.3 * SR))] = 1
        if 'fable' in l.get('voice', ''): warm[i:j] = 1                              # warm lines (George + Fable blend)
    warm = uniform_filter1d(warm, int(.05 * SR))
    v = hp(vo[:, 0], 90); v = v + .35 * (1 - .6 * warm) * bpf(v, 2500, 6000) + .3 * warm * bpf(v, 180, 450)   # trim rumble, a little presence; warm lines: less presence, more body
    env = np.sqrt(uniform_filter1d(v ** 2, int(.012 * SR)) + 1e-12)                # 3:1 above −24 dB re peak: TTS is peaky
    thr = env.max() * 10 ** (-24 / 20); r = 2 / 3 - .25 * warm; gr = np.where(env > thr, (thr / env) ** r, 1.)   # 3:1, about 1.7:1 on warm lines
    v = v * uniform_filter1d(gr, int(.006 * SR))
    v *= 10 ** ((-17.0 - lufs(np.stack([v, v], 1))) / 20); vo = np.stack([v, v], 1)
    # duck the score 8 dB and the foley 4 dB under speech (fast down, slow back up)
    a = uniform_filter1d(act, int(.12 * SR)); a = np.maximum(a, uniform_filter1d(a, int(.4 * SR)))
    m = m * (10 ** (-8 * a / 20))[:, None]; fl = fl * (10 ** (-4 * a / 20))[:, None]
    print(f'voice {len(json.load(open(VO)))} lines, speech {act.sum() / SR:.1f} s')
mix = m + fl + room + vo

# end: everything out 0.4 s before the end
e0, e1 = int((END - .35) * SR), int(END * SR)
env = np.ones(N); env[e0:e1] = np.cos(np.linspace(0, np.pi / 2, e1 - e0)) ** 2; env[e1:] = 0
mix *= env[:, None]

ceil = 10 ** ((CEIL_DB - .4) / 20); g_final = 1.
for it in range(4):
    gi = 10 ** ((TARGET_LUFS - lufs(mix)) / 20); g_final *= gi; mix *= gi
    mix, _ = limiter(mix, ceil)
    L = lufs(mix); tp = truepeak(mix)
    if abs(L - TARGET_LUFS) < .25 and dB(tp) < CEIL_DB: break
if dB(truepeak(mix)) >= CEIL_DB: gi = 10 ** ((CEIL_DB - .1) / 20) / truepeak(mix); g_final *= gi; mix *= gi
mix *= env[:, None]
L = lufs(mix); sp = np.abs(mix).max(); tp = truepeak(mix)
sf.write(OUT, mix.astype(np.float32), SR, subtype='PCM_24')
rms = lambda x: dB(np.sqrt(np.mean(x ** 2)))
print(f'mix {len(mix)/SR:.2f} s  loudness {L:.2f} LUFS  sample peak {dB(sp):.2f} dBFS  true peak {dB(tp):.2f} dBTP  → {OUT}')
print(f'stems (pre-master): music {lufs(m):.1f} LUFS peak {dB(np.abs(m).max()):.1f}  |  foley rms {rms(fl):.1f} peak {dB(np.abs(f).max()):.1f} → limited {dB(np.abs(fl).max()):.1f}  |  room {rms(room):.1f} dBFS rms')

# ---------------- diagnostic: per foley type vs the score around it ----------------
side = os.path.splitext(sys.argv[2])[0] + '.json'
if os.path.exists(side):
    LOG = json.load(open(side))['ev']
    mm = m.mean(1) * g_final; ff = fl.mean(1) * g_final
    bands = [('low', 40, 300), ('mid', 300, 3000), ('high', 3000, 12000)]
    MB = [bpf(mm, lo, hi) for _, lo, hi in bands]; FB = [bpf(ff, lo, hi) for _, lo, hi in bands]
    rows = {}
    for t, ty, pk, d in LOG:
        i = int(t * SR); w = int(np.clip(d, .03, 1.0) * SR)   # the sound's own length (up to 1 s)
        if i >= N - 10: continue
        a0, a1 = max(0, i - SR), min(N, i + SR)
        mloc = np.sqrt(np.mean(mm[a0:a1] ** 2)) + 1e-9
        pkdb = dB(pk * gf * g_final * float(flg[i:i + w].min()))
        snr = max(dB(np.sqrt(np.mean(FB[k][i:i + w] ** 2))) - dB(np.sqrt(np.mean(MB[k][i:i + w] ** 2)) + 1e-9) for k in range(3))
        rows.setdefault(ty, []).append((pkdb, pkdb - dB(mloc), snr))
    print(f'\n{"type":10s} {"n":>4s} {"peak dBFS":>9s} {"over score RMS (med/min/max)":>30s} {"best-band SNR med":>18s}  verdict')
    for ty in sorted(rows, key=lambda k: -np.median([r[1] for r in rows[k]])):
        r = np.array(rows[ty]); pkm, ov, sn = np.median(r[:, 0]), r[:, 1], np.median(r[:, 2])
        verdict = 'ok'
        if sn < -3 and np.median(ov) < 6: verdict = 'BURIED?'
        elif r[:, 0].max() > -4 or ov.max() > 26: verdict = 'HARSH?'
        print(f'{ty:10s} {len(r):4d} {pkm:9.1f} {np.median(ov):10.1f} {ov.min():9.1f} {ov.max():9.1f} {sn:18.1f}  {verdict}')
