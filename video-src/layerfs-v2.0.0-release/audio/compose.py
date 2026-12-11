"""Score for the LayerFS 2.0 release film (Tabletop App Flythrough). 136.0 s (120 s as written plus the INS bars), 120 BPM (beat 0.5 s, bar 2 s from 0.0), D major, one chord a bar.
No voice-over, so the score is the lead: a bright warm acoustic band, all synthesized here (no sample packs):
marimba melody (modal synthesis), vibraphone under the long notes, plucked bass, soft sine-sweep kick, noise claps and shaker, a quiet detuned-saw string pad.
The theme is a 4-bar mallet phrase over D A Bm G (I V vi IV) with an 8-bar answer; sections and accents follow SCRIPT-DESK.md.
Writes music/score.wav (24-bit, 48 kHz stereo, exactly the film's length) and music/harmony.json (one entry per bar: {bar, t0, chord, notes, root}; notes = MIDI pitch set
used by foley.py). Run:  ~/lemo-opuscar/.venv/bin/python -I desk/audio/compose.py   [out_dir, default desk/music]"""
import sys, os, json
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUTDIR = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'music')
SR = 48000; BAR = 2.0; BEAT = .5
# bars added after the score was written: eight for the real case.
# INS = [(original time, bars)]; SH maps an original time to the final timeline
INS = [(94.0, 8)]
def SH(t): return t + BAR * sum(n for x, n in INS if t >= x)
DUR = SH(120.0); N = int(DUR * SR)
rng = np.random.default_rng(2026)

# ---------------- DSP helpers ----------------
def tt(d): return np.arange(int(round(d * SR))) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR / 2 - 100)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)
def mf(m): return 440.0 * 2 ** ((m - 69) / 12)
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(s):
    if isinstance(s, (int, float)): return int(s)
    n = NAMES[s[0]]; i = 1
    while i < len(s) and s[i] in '#b': n += 1 if s[i] == '#' else -1; i += 1
    return n + 12 * (int(s[i:]) + 1)
def fade_tail(x, d):
    n = min(len(x), int(d * SR))
    if n > 0: x[-n:] *= np.linspace(1, 0, n) ** 2
    return x

# ---------------- instruments (mono, float) ----------------
def marimba(f, v=.8, dur=None):
    """tuned bar: modes 1 : 3.93 : 9.2 (tuned marimba bars), soft-mallet transient, higher notes decay faster"""
    tau = float(np.clip(.42 * (523.0 / f) ** .75, .1, 1.1)); d = min(tau * 5, 3.0); t = tt(d)
    br = .55 + .45 * v   # harder strike, brighter
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    if f * 3.93 < 18000: x += .22 * br * np.sin(2 * np.pi * f * 3.93 * t + .3) * np.exp(-t / (tau * .22))
    if f * 9.2 < 18000: x += .06 * br * br * np.sin(2 * np.pi * f * 9.2 * t + 1.1) * np.exp(-t / (tau * .07))
    m = int(.004 * SR); x[:m] += lp(noise(m), 2500 + 2500 * v) * np.exp(-np.arange(m) / (.001 * SR)) * .25 * br
    x *= np.minimum(1, t / .0012)
    if dur is not None and dur + .08 < d:   # damped (players let marimba ring; only mute very short notes a little)
        k = int((dur + .08) * SR); x[k:] *= np.exp(-np.arange(len(x) - k) / (.06 * SR))
    return x * v

def vibes(f, v=.5, dur=1.0):
    """vibraphone: modes 1 : 4 : 10, long ring, motor tremolo 5.6 Hz, damped by the pedal at dur"""
    tau = float(np.clip(2.4 * (440.0 / f) ** .5, .8, 4.0)); d = dur + .45; t = tt(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / tau) + .18 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / (tau * .12))
    if 10 * f < 18000: x += .04 * np.sin(2 * np.pi * 10 * f * t) * np.exp(-t / (tau * .03))
    x *= (1 - .28 * (.5 + .5 * np.sin(2 * np.pi * 5.6 * t))) * np.minimum(1, t / .003)
    k = int(dur * SR); x[k:] *= np.exp(-np.arange(len(x) - k) / (.12 * SR))
    return x * v

def bass(f, v=.8, dur=.5):
    """plucked upright-ish bass: decaying harmonics (upper ones faster), tiny pitch drop on the attack, finger thump"""
    d = dur + .12; t = tt(d); x = np.zeros(len(t))
    ph = 2 * np.pi * np.cumsum(f * (1 + .012 * np.exp(-t / .02))) / SR
    for k in range(1, 11):
        if f * k > 6000: break
        x += np.sin(k * ph + k * .7) * np.exp(-t * (2.2 + 2.6 * (k - 1))) / k ** 1.15
    x += lp(noise(len(t)), 300) * np.exp(-t / .008) * .3
    x *= np.minimum(1, t / .002)
    k = int(dur * SR); x[k:] *= np.exp(-np.arange(len(x) - k) / (.03 * SR))
    return lp(x, 2200) * v

def kick(v=.8):
    """soft synthetic kick: sine sweep 140 -> 48 Hz, short, a breath of click"""
    d = .32; t = tt(d); f = 48 + 92 * np.exp(-t / .03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .1) * np.minimum(1, t / .0015)
    x[:96] += hp(noise(96), 3000) * .15
    return x * v

def clap(v=.6):
    d = .3; t = tt(d); x = np.zeros(len(t)); src = bp(noise(len(t)), 900, 3800)
    for k, o in enumerate((0, .009, .018)):
        i = int(o * SR); e = np.exp(-np.arange(len(t) - i) / (.0035 * SR)); x[i:] += src[i:] * e * (.8 if k < 2 else 1)
    i = int(.02 * SR); x[i:] += src[i:] * np.exp(-np.arange(len(t) - i) / (.055 * SR)) * .6
    return x * v * .7

def shaker(v=.3, d=.09):
    t = tt(d); return hp(noise(len(t)), 5500, 3) * np.minimum(1, t / .007) * np.exp(-t / .028) * v

def pad(ms, dur, v=.3, att=.45, rel=.7):
    """string pad: three detuned saws per note (naive saw, lowpassed), slow attack, gentle vibrato"""
    d = dur + rel; t = tt(d); x = np.zeros(len(t))
    for m in ms:
        f = mf(m)
        for c in (-7, 0, 6):
            fr = f * 2 ** (c / 1200) * (1 + .002 * np.sin(2 * np.pi * (4.8 + c * .03) * t + rng.random() * 6))
            ph = np.cumsum(fr) / SR + rng.random(); x += 2 * (ph % 1) - 1
    x = lp(lp(x, 1900), 2600) / (3 * len(ms))
    env = np.minimum(1, t / att) * np.clip((d - t) / rel, 0, 1) ** 1.5
    return x * env * v

def swell(d=1.0, v=.3):
    """reversed noise wash that crescendos into a hit (ends exactly at the hit)"""
    t = tt(d); x = bp(noise(len(t)), 2500, 11000) * (t / d) ** 3
    return x * v

def shimmer(d=1.6, v=.2):
    t = tt(d); return bp(noise(len(t)), 4000, 12000) * np.exp(-t / .45) * np.minimum(1, t / .002) * v

def boom(v=.6):
    d = 1.4; t = tt(d); return np.sin(2 * np.pi * np.cumsum(38 + 30 * np.exp(-t / .05)) / SR) * np.exp(-t / .38) * v

# ---------------- buses ----------------
dry = np.zeros((N + SR * 4, 2)); wet = np.zeros_like(dry)
def put(x, t, pan=0., send=.2, g=1.):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    j = min(len(dry), i + len(x)); x = x[:j - i] * g
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    dry[i:j, 0] += x * l * (1 - send * .5); dry[i:j, 1] += x * r * (1 - send * .5)
    wet[i:j, 0] += x * l * send; wet[i:j, 1] += x * r * send

# ---------------- harmony ----------------
CHORD = {'D': ([62, 66, 69], 38), 'G': ([59, 62, 67], 43), 'A': ([61, 64, 69], 45), 'Bm': ([59, 62, 66], 47),
         'Em': ([59, 64, 67], 40), 'F#m': ([61, 66, 69], 42), 'Asus': ([62, 64, 69], 45)}
# melody bars: (beat, note, beats)
M = {
 'I0': [(0, 'A4', .5), (.5, 'D5', .5), (1, 'F#5', 1), (2, 'A5', 1.5), (3.5, 'F#5', .5)],
 'I1': [(0, 'B5', 1.5), (1.5, 'A5', .5), (2, 'G5', .5), (2.5, 'D5', .5), (3, 'E5', .25), (3.25, 'F#5', .25), (3.5, 'G5', .25), (3.75, 'A5', .25)],
 'D1': [(0, 'F#5', 1), (1, 'A5', .5), (1.5, 'B5', .5), (2, 'A5', 1), (3, 'F#5', .5), (3.5, 'E5', .5)],
 'A1': [(0, 'E5', 1.5), (1.5, 'C#5', .5), (2, 'E5', .5), (2.5, 'A5', 1.5)],
 'Bm1': [(0, 'B5', 1), (1, 'A5', .5), (1.5, 'F#5', .5), (2, 'D6', 1), (3, 'C#6', .5), (3.5, 'B5', .5)],
 'G1': [(0, 'B5', 1.5), (1.5, 'A5', .5), (2, 'G5', .5), (2.5, 'E5', .5), (3, 'D5', 1)],
 'D2': [(0, 'F#5', 1), (1, 'A5', .5), (1.5, 'B5', .5), (2, 'D6', 1.5), (3.5, 'C#6', .5)],
 'A2': [(0, 'E6', 1.5), (1.5, 'C#6', .5), (2, 'A5', 1), (3, 'B5', .5), (3.5, 'C#6', .5)],
 'G2': [(0, 'B5', 1), (1, 'D6', .5), (1.5, 'B5', .5), (2, 'G5', 1), (3, 'A5', 1)],
 'Aup': [(0, 'E5', .5), (.5, 'A5', .5), (1, 'C#6', .5), (1.5, 'E6', .5), (2, 'C#6', .5), (2.5, 'A5', .5), (3, 'E6', 1)],
 'G0': [(0, 'B5', 1), (1, 'A5', .5), (1.5, 'G5', .5), (2, 'D5', 2)],
 'A0': [(0, 'C#5', 1), (1, 'E5', .5), (1.5, 'A5', .5), (2, 'E5', 2)],
 'Bm0': [(0, 'D5', .5), (.5, 'F#5', .5), (1, 'B5', 1), (2, 'A5', 1), (3, 'F#5', .5), (3.5, 'E5', .5)],
 'B8': [(0, 'F#5', 2), (2, 'D5', 1.5), (3.5, 'E5', .5)],
 'B9': [(0, 'G5', 1), (1, 'A5', 1), (2, 'B5', .5), (2.5, 'C#6', .5), (3, 'D6', .5), (3.5, 'E6', .5)],
 'C18': [(0, 'B4', 1), (1.5, 'F#4', .5), (2, 'A4', 1), (3, 'G4', 1)],
 'C19': [(0, 'G4', 1), (1.5, 'E4', .5), (2, 'B4', 2)],
 'R20': [(2, 'F#5', 1), (3, 'A5', .5), (3.5, 'B5', .5)],
 'E32': [(0, 'B5', 1), (1, 'G5', 1), (2, 'E5', 1)],
 'T38': [(0, 'F#5', 2), (2, 'D5', 2)],
 'T39': [(0, 'G5', 2), (2, 'B5', 2)],
 'T40': [(0, 'G5', 1), (1, 'B5', 1), (2, 'E6', 2)],
 'T41': [(0, 'F#5', 1), (1, 'A5', 1), (2, 'C#6', 2)],
 'T42': [(k * .25, n, .25) for k, n in enumerate(['A4', 'C#5', 'D5', 'E5', 'A5', 'C#6', 'D6', 'E6', 'A5', 'C#6', 'D6', 'E6', 'A6', 'E6', 'C#6', 'E6'])][:15],
 'P47': [(0, 'E5', .5), (.5, 'A5', .5), (1, 'C#6', 1), (2, 'B5', .5), (2.5, 'A5', .5), (3, 'E5', .25), (3.25, 'F#5', .25), (3.5, 'G5', .25), (3.75, 'A5', .25)],
 'Afin': [(0, 'E6', 1), (1, 'C#6', .5), (1.5, 'A5', .5), (2, 'B5', 1), (3, 'C#6', 1)],
 'F58': [(0, 'D6', 7)],
}
# layer sets (0..1)
INTRO = dict(arp=.5, pad=.3)
LIGHT = dict(arp=.45, pad=.3, bass=.6, shk=.4)
VERSE = dict(arp=.4, pad=.28, bass=.7, shk=.5, kick=.45)
GROOVE = dict(arp=.38, pad=.3, bass=.8, shk=.55, kick=.7, clap=.55)
FULL = dict(arp=.42, pad=.42, bass=.85, shk=.6, kick=.8, clap=.6, dbl=1)
TENSE = dict(pad=.24, tbass=.42, arp=.1)
NEAR0 = dict(pad=.12)
# per bar: chord, melody id, layers, melody velocity
PLAN = [
 ('D', 'I0', dict(INTRO, warm=1), .55), ('G', 'I1', dict(INTRO, warm=1), .6), ('D', 'D1', dict(LIGHT, warm=1), .68),   # 0-6 intro, hit 4.0; warm pad under the hello
 ('G', 'G0', VERSE, .66), ('A', 'A0', VERSE, .66), ('Bm', 'Bm0', dict(VERSE, roll=1), .68),       # 6-12 recap; roll lifts into the 12.0 hit
 ('D', 'D1', FULL, .8), ('A', 'A1', GROOVE, .78),                                                # 12 lift
 ('Bm', 'B8', dict(arp=.45, pad=.3, bass=.6, kick=.4, shk=.35), .6), ('G', 'B9', dict(arp=.5, pad=.35, bass=.7, kick=.6, shk=.5, roll=1), .7),  # 16-20 build
 ('D', 'D2', FULL, .82), ('A', 'A2', GROOVE, .78),                                               # 20 hit
 ('D', 'D1', GROOVE, .76), ('A', 'A1', GROOVE, .76), ('Bm', 'Bm1', GROOVE, .78), ('G', 'G1', GROOVE, .76),   # 24-32 coordination
 ('D', 'D2', GROOVE, .78), ('A', 'Aup', GROOVE, .78),                                            # 32-36
 ('Bm', 'Bm1', dict(GROOVE, arp=.45), .76), ('G', 'G2', dict(GROOVE, arp=.45), .76),               # 36-40 sync (was the conflict)
 (('Asus', 'D'), 'R20', dict(GROOVE, split=1), .78),                                             # 40-42 resolve at 41.0
 ('A', 'A1', GROOVE, .78), ('Bm', 'Bm1', GROOVE, .78), ('G', 'G1', GROOVE, .78),                 # 42-48 merge
 ('D', 'D2', FULL, .84), ('A', 'A2', GROOVE, .78),                                               # 48 publish
 ('G', 'G0', LIGHT, .66), ('A', 'A0', dict(LIGHT, kick=.4), .68),                                # 52-56 sandboxes
 ('D', 'D1', FULL, .8), ('A', 'A1', GROOVE, .78), ('Bm', 'Bm1', GROOVE, .78), ('G', 'G1', GROOVE, .76),     # 56 hit
 ('G', 'G0', dict(LIGHT, warm=1), .62), ('A', 'A0', dict(LIGHT, kick=.4, roll=1), .64),            # 64-68 SQLite still here (playful), backups, near-miss spill 67.5
 ('D', 'D1', FULL, .8), ('A', 'A1', GROOVE, .78), ('Bm', 'Bm1', GROOVE, .76),                    # 68 hit
 ('G', 'G1', dict(arp=.4, pad=.32, bass=.6, shk=.4), .66),                                       # 74 compaction calm
 ('Bm', 'T38', dict(arp=.3, pad=.35, pbass=.55, shk=.35, kick=.4), .55),                          # 76-86 tension
 ('G', 'T39', dict(arp=.34, pad=.38, pbass=.6, shk=.45, kick=.5), .58),
 ('Em', 'T40', dict(arp=.38, pad=.42, pbass=.65, shk16=.45, kick=.6, clap=.45), .62),
 ('F#m', 'T41', dict(arp=.42, pad=.46, pbass=.72, shk16=.55, kick4=.65, clap=.5), .66),
 ('A', 'T42', dict(pad=.5, pbass=.8, shk16=.6, kick4=.7, roll=1, gap=1), .7),
 ('D', 'D2', dict(FULL, big=1), .86), ('A', 'A1', GROOVE, .8), ('Bm', 'Bm1', GROOVE, .8), ('G', 'G2', GROOVE, .78),   # 86 release
 ('A', 'P47', dict(pad=.35, bass=.5, arp=.3), .62),                                              # 94 benchmarks
 ('D', 'D1', FULL, .8), ('A', 'A2', GROOVE, .78),                                                # 96 stamp
 ('G', 'G2', dict(GROOVE, casc=1), .78), ('A', 'Aup', dict(GROOVE, roll=1), .8),                 # 100 curtain call
 ('D', 'D1', dict(FULL, warm=1), .84), ('A', 'A1', dict(FULL, warm=1), .82), ('Bm', 'Bm1', dict(FULL, warm=1), .82),
 ('G', 'G1', dict(FULL, warm=1), .82), ('D', 'D2', dict(FULL, warm=1), .84), ('A', 'Afin', dict(FULL, warm=1), .84),   # 104-116 theme
 ('D', 'F58', dict(final=1), .8), ('D', None, dict(final=2), 0),                                 # 116 final chord
]
assert len(PLAN) == 60, len(PLAN)
BREATH = dict(pad=.32, arp=.2, warm=1)
CASE = [('D', 'D1', dict(LIGHT, warm=1), .64), ('A', 'A1', LIGHT, .64), ('Bm', 'Bm1', dict(GROOVE, clap=.3), .7), ('G', 'G1', dict(GROOVE, clap=.3), .7),
        ('D', 'D2', GROOVE, .72), ('A', 'A1', GROOVE, .72), ('Bm', 'Bm1', GROOVE, .72), ('G', 'G2', dict(GROOVE, roll=1), .74)]   # the real case: settled, confident
BREATHS = []
for x, n in sorted(INS, reverse=True):
    i = int(x // BAR); nxt = PLAN[i][0]; nxt = nxt[0] if isinstance(nxt, tuple) else nxt
    PLAN[i:i] = CASE if n == 8 else list(PLAN[i - n:i]) if x == 104.0 else [(nxt, None, BREATH, 0)] * n
for x, n in INS:
    if n < 8 and x != 104.0: BREATHS.append(SH(x) - BAR)
assert len(PLAN) * BAR == DUR, (len(PLAN), DUR)
HITS = [(SH(t), g) for t, g in [(4.0, .6), (12.0, .8), (20.0, .9), (41.0, .55), (48.0, 1.0), (56.0, .8), (68.0, .85), (86.0, 1.1), (104.0, .95), (116.0, .7)]] + [(115.7, .8)]   # 115.7 (film): the layerfs.ai stamp

def chord_at(b, beat=0):
    c = PLAN[b][0]
    if isinstance(c, tuple): c = c[0] if beat < 2 else c[1]
    return c

for b, (c, mel, L, mv) in enumerate(PLAN):
    t0 = b * BAR; cut = L.get('cut', 4)
    for beat in range(4):
        if beat >= cut: break
        ch = chord_at(b, beat); tri, root = CHORD[ch]; t = t0 + beat * BEAT
        if L.get('split') and beat < 2:   # 40-41: the held Asus4 only (pad + one low bass note), the band comes back on 41.0
            if beat == 0: put(bass(mf(root), .4, .9), t, 0, .05)
            continue
        # bass
        if L.get('bass'):
            v = L['bass']
            pat = {0: [(0, root, .45, 1.)], 1: [(.5, root, .22, .55)], 2: [(0, root + 7 if ch != 'Asus' else root + 7, .45, .85)], 3: [(.5, root + 12, .2, .5)]}[beat]
            if L.get('split') and beat == 2: pat = [(0, CHORD['D'][1], .45, 1.)]
            for o, m, d, g in pat: put(bass(mf(m), v * g * .8, d), t + o * BEAT, 0, .04)
        if L.get('tbass'):   # tense: low muted pulses, root and the minor third above
            for o, m, g in [(0, root, 1.), (.75, root, .5), (2, root + 3, .8), (2.75, root, .5)]:
                if int(o) == beat: put(bass(mf(m), L['tbass'] * g * .7, .18), t0 + o * BEAT, 0, .05)
        if L.get('pbass'):   # pedal eighths, building
            for o in (0, .5): put(bass(mf(root), L['pbass'] * (.8 if o == 0 else .55) * .75, .2), t + o * BEAT, 0, .04)
        # drums
        if L.get('kick') and beat in (0, 2): put(kick(L['kick'] * (1 if beat == 0 else .8)), t, 0, .03)
        if L.get('kick') and beat == 1 and L is GROOVE and b % 2 == 1: put(kick(L['kick'] * .5), t + .5 * BEAT, 0, .03)
        if L.get('kick4'): put(kick(L['kick4'] * (1 if beat % 2 == 0 else .8)), t, 0, .03)
        if L.get('clap') and beat in (1, 3): put(clap(L['clap']), t, -.15, .22)
        if L.get('shk'):
            for k in range(2): put(shaker(L['shk'] * (.55 if k == 0 else .9) * .5), t + k * BEAT / 2, .35, .12)
        if L.get('shk16'):
            for k in range(4): put(shaker(L['shk16'] * (.4, .7, .5, .9)[k] * .5, .06), t + k * BEAT / 4, .35, .12)
        # marimba accompaniment: soft broken chord on 8ths (16ths in the tension), one octave under the tune
        if L.get('arp'):
            sub = 4 if 'pbass' in L else 2; seq = [0, 1, 2, 1] if sub == 2 else [0, 1, 2, 1]
            for k in range(sub):
                idx = (beat * sub + k); m = tri[seq[idx % 4]] + (12 if idx % 8 >= 4 and sub == 2 else 0)
                if L.get('casc'): m = tri[idx % 3] + 12 * (idx // 3 % 3)
                put(marimba(mf(m), L['arp'] * (.5 if k % 2 else .62), .2), t + k * BEAT / sub, -.35, .2)
    # pad, once a bar (twice for split bars)
    if L.get('pad'):
        if L.get('split'):
            put(pad(CHORD['Asus'][0], 1.0, L['pad'] * .9, .3, .25), t0, 0, .4); put(pad(CHORD['D'][0], 1.05, L['pad'], .2, .5), t0 + 1.0, 0, .4)
        else:
            n = cut * BEAT if cut < 4 else BAR + .05
            ms = CHORD[chord_at(b)][0] + ([CHORD[chord_at(b)][1] + 24] if L.get('warm') else [])
            put(pad(ms, n, L['pad'], .45 if cut == 4 else .3, .35 if cut < 4 else .7), t0, 0, .45)
    # melody: marimba lead, vibraphone doubling under long notes
    if mel:
        for (bt, n, d) in M[mel]:
            m = midi(n); t = t0 + bt * BEAT; acc = 1.0 if bt == 0 else (.9 if bt == 2 else .82)
            put(marimba(mf(m), mv * acc, d * BEAT), t, .08, .25)
            if L.get('dbl') and d >= 1: put(marimba(mf(m - 12), mv * .35, d * BEAT), t, -.1, .25)
            if d >= 1: put(vibes(mf(m), mv * .42 * (1.25 if L.get('warm') else 1), d * BEAT), t, -.12, .4)
    if L.get('roll'):   # clap roll crescendo through the second half, into the next downbeat
        for k in range(16):
            tk = t0 + 1.0 + k * .0625
            if L.get('gap') and k >= 14: break
            put(clap(.12 + .4 * (k / 15) ** 2) * .8, tk, .1, .2)
        put(swell(1.0, .22), t0 + 1.0, 0, .3)

# special moments
# near miss: the backup lands, then the spill at 67.5; a pickup into the 68.0 hit as the buckets show safe
put(swell(.9, .12), SH(67.1), 0, .3)
# chapter breaths: a soft swell into the next chapter
for tb in BREATHS: put(swell(1.2, .1), tb + .8, 0, .3)
for k, n in enumerate(['A4', 'B4', 'C#5', 'E5']): put(marimba(mf(midi(n)), .38 + .08 * k, .1), SH(67.5) + k * .125, .1, .25)
# 41.0 resolve: a bright chord stab
for m in CHORD['D'][0]: put(marimba(mf(m + 12), .5, .3), SH(41.0), .2, .3)
# the 4.0 pill: a little vib chord bloom
for m in CHORD['D'][0]: put(vibes(mf(m + 12), .2, 1.5), 4.0, .3, .5)
# tension 81: the tower wobbles: pad gets a slow detuned swell
put(pad([66, 73], 4.0, .14, 1.2, 1.2), SH(80.0), .3, .5)
# curtain call 100-102: stations hop left to right: glassy rising notes on the 8ths of bar 50's second half
for k, m in enumerate([74, 79, 83, 86, 91]): put(vibes(mf(m), .14, .4), SH(101.0) + k * .25, -.6 + .3 * k, .45)
# final chord 116: marimba roll on D major fading, vibes held, pad held, bass D
for k in range(int(3.2 / .0625)):
    tk = SH(116.0) + k * .0625; g = .45 * np.exp(-k * .0625 / 1.2)
    put(marimba(mf([74, 78, 81, 86][k % 4]), g * (.8 + .2 * rng.random()), .1), tk, -.3 + .2 * (k % 4), .35)
for m in [62, 66, 69, 74, 78]: put(vibes(mf(m), .2, 3.3), SH(116.0), -.2 + .1 * (m % 5), .5)
put(pad([50, 57, 62, 66, 69], 3.0, .45, .3, .45), SH(116.0), 0, .5)
put(bass(mf(38), .75, 3.0), SH(116.0), 0, .05)
# hits: kick + sub boom + chord stab + shimmer, with a swell before
for t, g in HITS:
    b = int(t // BAR); ch = chord_at(b, (t % BAR) / BEAT); tri, root = CHORD[ch]
    put(kick(min(1., .7 * g + .2)), t, 0, .05); put(boom(.45 * g), t, 0, .05)
    for m in tri: put(marimba(mf(m + 12), .42 * g, .4), t, .15, .3)
    put(shimmer(1.6, .12 * g), t, .25, .5)
    if t not in (SH(41.0), SH(68.0), SH(86.0)): put(swell(1.0, .1 * g), t - 1.0, 0, .3)
    if g >= .8: put(clap(.4 * g), t, -.15, .3)

# ---------------- room, end, write ----------------
IRn = int(2.2 * SR); te = np.arange(IRn) / SR
IR = np.stack([lp(noise(IRn), 7000), lp(noise(IRn), 7000)], 1) * np.exp(-te * 3.2)[:, None]
IR[:int(.012 * SR)] = 0; IR /= np.sqrt((IR ** 2).sum(0))
rv = np.stack([fftconvolve(wet[:, c], IR[:, c])[:len(wet)] for c in range(2)], 1)
mus = (dry + rv * .55)[:N]
mus = mus + np.stack([hp(mus[:, c], 2600, 2) for c in range(2)], 1) * .8   # gentle presence shelf (about +5 dB above 3 kHz): bright, not brittle
# gentle bus glue: soft-knee saturation on the sum (no pumping)
pk = np.abs(mus).max(); mus = np.tanh(mus / pk * 1.15) / np.tanh(1.15)
# end: the last chord rings to ~119.4, out by 119.6
e0, e1 = int(SH(118.9) * SR), int(SH(119.55) * SR)
mus[e0:e1] *= (np.cos(np.linspace(0, np.pi / 2, e1 - e0)) ** 2)[:, None]; mus[e1:] = 0
mus *= .5 / max(1e-9, np.abs(mus).max())
os.makedirs(OUTDIR, exist_ok=True)
sf.write(os.path.join(OUTDIR, 'score.wav'), mus.astype(np.float32), SR, subtype='PCM_24')
har = []
for b in range(len(PLAN)):
    c = chord_at(b, 3); tri, root = CHORD[c]
    har.append({'bar': b, 't0': b * BAR, 'chord': c, 'notes': tri, 'root': root})
json.dump(har, open(os.path.join(OUTDIR, 'harmony.json'), 'w'))
print('score', round(len(mus) / SR, 3), 's, peak', round(float(np.abs(mus).max()), 3), '→', OUTDIR)
