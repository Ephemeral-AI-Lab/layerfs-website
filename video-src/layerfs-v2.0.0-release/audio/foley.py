"""Foley for the LayerFS 2.0 release film (Tabletop App Flythrough): every on-screen action gets a sound, all synthesized (paper, wood, plastic toys,
keyboard, bells). Pitched sounds take their notes from the score's chord for the current bar (music/harmony.json) and sit on the 16th grid
(0.125 s at 120 BPM); their noisy transients stay on the picture's frame. Camera whips get a whoosh sized by the measured camera speed.
Usage: foley.py <events.json> <camspeed.json> <harmony.json> <out sfx.wav>
  events.json   {"ev": [{"t": s, "type": ..., ...}], "dur": 120}   (core/render/events.mjs)
  camspeed.json [[t, turn rad/s, translation / subject distance per s], ...] per frame (tools/camspeed.mjs)
Optional event fields: k (index: picks the chord tone / pitch step), big (louder pop), n + d (type: n chars over d s), d (length for
data / slide / wobble / route / pulse / spill), v (gain, default 1), pan (-1..1) or x (world x, -1.8..1.8, mapped to pan), enter (type: false = no Return).
Also writes <out minus .wav>.json beside the wav (out/sfx.json): per placed sound {t, type, peak, dur} for mix.py's diagnostic."""
import sys, os, json
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
ev = json.load(open(sys.argv[1])); DUR = float(ev.get('dur', 120.0)); ev = ev['ev']
cam = json.load(open(sys.argv[2])); HAR = json.load(open(sys.argv[3])); OUT = sys.argv[4]
N = int(DUR * SR); dry = np.zeros((N + 4 * SR, 2)); wet = np.zeros_like(dry)
rng = np.random.default_rng(7)

def tt(d): return np.arange(int(round(d * SR))) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR / 2 - 100)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def ex(d, tau): return np.exp(-tt(d) / tau)
def at(n, d): return np.minimum(1, np.arange(n) / max(1, d * SR))
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
q16 = lambda t: round(t * 8) / 8

# ---------------- harmony ----------------
def chord(t):
    b = max(0, min(len(HAR) - 1, int(t // 2))); h = HAR[b]
    return h['notes'] if isinstance(h, dict) else list(h)
def note(t, deg, octv=1):
    """deg-th chord tone at time t (0 = lowest pitch class from C), octv octaves above the C4 octave"""
    ns = sorted(set(n % 12 for n in chord(t))); return 60 + ns[deg % len(ns)] + 12 * (octv + deg // len(ns))

# ---------------- sound recipes (mono, peak about 1 before gain) ----------------
def marimba(f, d=.6):
    tau = float(np.clip(.4 * (523 / f) ** .7, .08, .9)); t = tt(min(d, tau * 5))
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / tau) + .25 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / (tau * .2))
    return norm(x * np.minimum(1, t / .001))
def bell(f, d=1.0):
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau) for r, a, tau in [(1, 1, .45), (2.0, .35, .25), (3.0, .2, .14), (4.17, .12, .08)])
    return norm(x * np.minimum(1, t / .0008))
def blip(f, d=.09):
    t = tt(d); return norm(np.sin(2 * np.pi * f * t) * np.exp(-t / (d / 4)) * np.minimum(1, t / .002))
def sweep(f0, f1, d, tau=None):
    t = tt(d); f = f0 + (f1 - f0) * t / d; x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return norm(x * (np.exp(-t / tau) if tau else np.sin(np.pi * t / d)) * np.minimum(1, t / .002))
def tap(f=900, d=.1):   # finger / card corner on paper over wood
    t = tt(d); x = bp(noise(len(t)), f * .6, f * 2.4) * np.exp(-t / .012) + np.sin(2 * np.pi * f * .32 * t) * np.exp(-t / .025) * .7
    return norm(x)
def thump(f=85, d=.35):
    t = tt(d); return norm(np.sin(2 * np.pi * f * t * (1 - .25 * t)) * np.exp(-t / .07) + lp(noise(len(t)), 320) * np.exp(-t / .02) * .5)
def crinkle(d, dens=180, lo=1800, hi=9000):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(max(1, int(dens * d))):
        i = rng.integers(0, max(1, n - 300)); L = int(rng.integers(40, 260)); s = noise(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(.3, 1)
        x[i:i + L] += s[:n - i]
    return norm(bp(x, lo, hi))
def swish(d=.3, f0=500, f1=3500):
    t = tt(d); n = len(t); src = noise(n); y = np.zeros(n); B = 8
    for k in range(B):
        a, b = k * n // B, (k + 1) * n // B; fc = f0 + (f1 - f0) * (k + .5) / B; y[a:b] = bp(src, fc * .6, fc * 1.6)[a:b]
    return norm(y * np.abs(np.sin(np.pi * t / t[-1])) ** 1.5)
def key(pitch=1.0, heavy=False):   # a dry laptop key: plastic click + short scissor-switch rattle + a little body
    d = .045 if not heavy else .07; t = tt(d)
    x = hp(noise(len(t)), 2500) * np.exp(-t / .0018) * .9
    x += sum(a * np.sin(2 * np.pi * f * pitch * t + rng.random() * 6) * np.exp(-t / tau) for f, a, tau in [(2300, .4, .006), (3700, .25, .004), (1100, .3, .008)])
    x += np.sin(2 * np.pi * (170 if heavy else 240) * pitch * t) * np.exp(-t / (.012 if heavy else .006)) * (.6 if heavy else .3)
    i2 = int(.012 * SR)   # key release, quieter
    if heavy: x[i2:] += hp(noise(len(t) - i2), 3000) * np.exp(-np.arange(len(t) - i2) / (.0015 * SR)) * .4
    return norm(x)
def clack(pitch=1.0):   # wooden block / commit cube on card
    d = .12; t = tt(d); p = pitch * (.93 + rng.random() * .14)
    x = hp(noise(len(t)), 1200) * np.exp(-t / .003) + sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t / tau) for f, a, tau in [(1150, .6, .025), (2250, .45, .012), (420, .5, .035)])
    return norm(x)
def slam(f=52, d=1.4):
    t = tt(d)
    sub = np.sin(2 * np.pi * f * t * (1 - .18 * t)) * np.exp(-t / .26)
    body = lp(noise(len(t)), 450) * np.exp(-t / .06); crack = hp(noise(len(t)), 2500) * np.exp(-t / .01)
    paper = bp(noise(len(t)), 1500, 7000) * np.exp(-t / .18) * .22
    return norm(sub + body * .8 + crack * .45 + paper)
def plate(d=1.2):   # metal press plate: inharmonic partials
    t = tt(d); return norm(sum(a * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / tau) for f, a, tau in [(310, 1, .3), (742, .6, .2), (1190, .45, .14), (1873, .3, .1), (2614, .2, .07)]))
def crumble(d=.6, n=30, pitch=1.0):
    o = np.zeros(int((d + .15) * SR))
    for k in range(n):
        c = clack(pitch * (.8 + rng.random() * 1.2)) * (.25 + rng.random() * .75); s = int(rng.random() ** 1.6 * d * SR); o[s:s + len(c)] += c[:len(o) - s]
    return norm(o)
def wrong():   # the film's one "bad" sound: a muted low two-note fall a semitone apart, plus a soft buzz
    o = np.zeros(int(.75 * SR))
    for k, (f, s0, d) in enumerate([(174.6, 0, .17), (164.8, .15, .5)]):
        t = tt(d); x = sum(a * np.sin(2 * np.pi * f * h * t) for h, a in [(1, 1), (2, .5), (3, .32), (4, .18), (5, .1)])
        x = lp(x * np.exp(-t / (.18 if k else .07)) * np.minimum(1, t / .006), 1400); i = int(s0 * SR); o[i:i + len(x)] += x[:len(o) - i]
    t = tt(.4); bz = lp(np.sign(np.sin(2 * np.pi * 82 * t)) + np.sign(np.sin(2 * np.pi * 87.5 * t)), 900) * np.exp(-t / .12) * .22
    o[:len(bz)] += bz
    return norm(o)
def fall(d=.3):
    t = tt(d); f = 1700 * (1 - .65 * t / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2)
def liquid(d=1.3):   # coffee spreading: low gurgle bubbles + a wet hiss
    o = lp(noise(int(d * SR)), 900) * .15 * np.sin(np.pi * tt(d) / d) ** .7
    for k in range(int(d * 16)):
        s = rng.uniform(0, d * .85); bd = rng.uniform(.03, .07); t = tt(bd); f0 = rng.uniform(220, 600)
        b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.5 * t / bd)) / SR) * np.sin(np.pi * t / bd) * rng.uniform(.3, 1)
        i = int(s * SR); o[i:i + len(b)] += b[:len(o) - i]
    return norm(lp(o, 2500))
def creak(d=1.0):
    t = tt(d); f0 = 85; saw = 2 * ((np.cumsum(f0 * (1 + .25 * np.sin(2 * np.pi * 3.3 * t))) / SR) % 1) - 1
    return norm(bp(saw, 350, 2600) * np.abs(np.sin(2 * np.pi * 2.2 * t)) ** 2 * np.sin(np.pi * t / d))
def whoosh(d=.4):
    n = int(d * SR); src = noise(n); out = np.zeros(n)
    for i in range(0, n, 480):
        j = min(n, i + 480); f = 500 + 2300 * np.sin(np.pi * i / n); out[i:j] = bp(src[max(0, i - 2000):j], f * .7, f * 1.35)[-(j - i):]
    return norm(out * np.sin(np.pi * np.arange(n) / SR / d) ** 2)

# ---------------- placement ----------------
LOG = []; CUR = None   # CUR: [t, type, peak, dur] of the event being voiced (its parts are summed into one diagnostic row)
def put(x, t, pan=0., g=1., send=.15, ty=None):
    x = np.asarray(x, float) * g; i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x))
    if j <= i: return
    x = x[:j - i]; l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    dry[i:j, 0] += x * l * (1 - send * .4); dry[i:j, 1] += x * r * (1 - send * .4)
    wet[i:j, 0] += x * l * send; wet[i:j, 1] += x * r * send
    if ty: LOG.append([round(t, 4), ty, float(np.abs(x).max()), round(len(x) / SR, 3)])
    elif CUR is not None: CUR[2] = max(CUR[2], float(np.abs(x).max())); CUR[3] = max(CUR[3], round(t + len(x) / SR - CUR[0], 3))
def panof(e, default=0.):
    if 'pan' in e: return float(np.clip(e['pan'], -1, 1))
    if 'x' in e: return float(np.clip(e['x'] / 1.8 * .75, -.8, .8))
    return float(np.clip(default + rng.uniform(-.2, .2), -.8, .8))
def db(x): return 10 ** (x / 20)

KNOWN = set('pop hop land type print cube arrive conflict tick merge publish flip rise sticker shipped spill slide data stack wobble press debris stamp drop pulse route blink'.split())
unknown = {}
evs = sorted([e for e in ev if isinstance(e, dict) and 't' in e and 'type' in e], key=lambda e: e['t'])
# crowd control: events of one type within 40 ms (six tiles popping at once) share the level; pitched parts play once per 16th slot
crowd = {}
for e in evs: crowd.setdefault(e['type'], []).append(e['t'])
def crowdgain(e):
    ts = np.array(crowd[e['type']]); return 1 / np.sqrt(max(1, np.sum(np.abs(ts - e['t']) < .04)))
slots = set()
def slot(kind, t, k=0):
    s = (kind, round(t * 8), k)
    if s in slots: return False
    slots.add(s); return True

for e in evs:
    t = float(e['t']); ty = e['type']; k = int(e.get('k', 0) or 0); v = float(e.get('v', 1)) * crowdgain(e)
    if t < 0 or t >= DUR: continue
    if ty not in KNOWN:
        unknown[ty] = unknown.get(ty, 0) + 1; continue
    tq = q16(t); P = lambda x, tm=t, g=1., pan=None, send=.15: put(x, tm, panof(e) if pan is None else pan, g * v, send)
    if CUR is not None and CUR[2] > 0: LOG.append(CUR)
    CUR = [round(t, 4), ty, 0., 0.]
    if ty == 'pop':
        g = 1.4 if e.get('big') else 1.0
        P(sweep(380 + 30 * (k % 5), 1250, .13, .04), g=db(-20) * g)
        P(crinkle(.1, 300), g=db(-30) * g)
        if slot('pop', tq, k % 3): P(marimba(hz(note(tq, k, 1))), tm=tq, g=db(-21) * g, send=.25)
        if e.get('big'): P(bell(hz(note(tq, k + 2, 2)), .9), tm=tq + .0625, g=db(-26), send=.3)
    elif ty == 'hop':
        P(swish(.12, 1500, 5000), g=db(-34))
        if slot('hop', tq): P(blip(hz(note(tq, k, 2)), .09), tm=tq, g=db(-27), send=.2)
    elif ty == 'land':
        P(thump(110, .25), g=db(-25), send=.05); P(tap(1300, .06), g=db(-31))
    elif ty == 'type':
        n = max(1, int(e.get('n', 20))); d = float(e.get('d', n * .07)); sp = d / n; pan = panof(e)
        for i in range(n):
            tk = t + i * sp + rng.uniform(-.3, .3) * sp * (0 < i < n - 1)
            space = rng.random() < .16; last = i == n - 1 and e.get('enter', True)
            x = key(1.25 if space else (.85 + .3 * rng.random()), heavy=space or last)
            put(x, tk, pan + rng.uniform(-.05, .05), db(-28 if not last else -25) * v * (.75 + .25 * rng.random()), 0., 'type')
    elif ty == 'print':
        for i in range(4):
            if slot('print', tq + i * .0625, i): P(blip(hz(note(tq, i, 2)), .06), tm=tq + i * .0625, g=db(-33 + 2 * i), send=.15)
        P(crinkle(.18, 160, 3000, 9000), g=db(-38))
    elif ty == 'cube':
        P(clack(1.25), g=db(-23), send=.1); P(swish(.25, 900, 3000), tm=t + .02, g=db(-36))
        if slot('cube', tq): P(marimba(hz(note(tq, 0, 2))), tm=tq, g=db(-29), send=.2)
    elif ty == 'arrive':
        P(clack(.9), g=db(-25), send=.1); P(thump(140, .2), g=db(-31))
        if slot('arrive', tq, k % 3): P(marimba(hz(note(tq, k, 1))), tm=tq, g=db(-21), send=.25)
    elif ty == 'conflict':
        P(wrong(), g=db(-15), send=.2); P(tap(600, .1), g=db(-24))
    elif ty == 'tick':
        P(bell(hz(note(tq, 1, 2)), .8), tm=tq, g=db(-22), send=.3); P(bell(hz(note(tq, 2, 2)), 1.0), tm=tq + .125, g=db(-21), send=.3)
    elif ty == 'merge':
        P(swish(.45, 600, 2500), g=db(-30))
        for i in range(3): P(bell(hz(note(tq, i, 2)), .9), tm=tq + i * .125, g=db(-23 + i), send=.3)
    elif ty == 'publish':
        P(slam(55), g=db(-13), send=.15)
        for i, dg in enumerate((0, 1, 2, 3)): P(bell(hz(note(tq, dg, 2)), 1.4), tm=tq + .02 + i * .0625, g=db(-22), send=.35)
    elif ty == 'flip':
        P(swish(.22, 900, 4500), g=db(-30)); P(tap(1600, .07), tm=t + .14, g=db(-28))
        if slot('flip', tq, k % 4): P(blip(hz(note(tq, k, 2)), .1), tm=tq + .125, g=db(-28), send=.2)
    elif ty == 'rise':
        P(swish(.2, 400, 2200), g=db(-34))
        if slot('rise', tq, k): P(marimba(hz(note(tq, k, 1))), tm=tq, g=db(-22), send=.25)
    elif ty == 'sticker':
        P(crinkle(.14, 400, 1500, 8000), g=db(-27)); P(tap(700, .09), tm=t + .02, g=db(-26))
    elif ty == 'shipped':
        P(crinkle(.1, 300), g=db(-32))
        for i, dg in enumerate((2, 4)): P(bell(hz(note(tq, dg, 2)), 1.0), tm=tq + i * .0625, g=db(-22), send=.35)
    elif ty == 'spill':
        P(clack(1.6), g=db(-20), send=.15); P(clack(1.3), tm=t + .09, g=db(-26), send=.15)
        P(liquid(float(e.get('d', 1.4))), tm=t + .12, g=db(-22), send=.2)
    elif ty == 'slide':
        d = float(e.get('d', .8)); P(crinkle(d, 90, 400, 3000) * np.sin(np.pi * tt(d) / d) ** .5, g=db(-29)); P(swish(d, 300, 1500), g=db(-31))
    elif ty == 'data':
        d = float(e.get('d', 1.0)); pan = panof(e)
        for i in range(int(d / .0625)):
            tk = q16(t) + i * .0625
            put(key(1.8 + .3 * rng.random()), tk, pan, db(-34) * v, .05, 'data')
            if i % 2 == 0: put(blip(hz(note(tk, i // 2, 3)), .05), tk, pan, db(-36) * v, .2, 'data')
    elif ty == 'stack':
        P(clack(.75 + .04 * k), g=db(-20), send=.12); P(thump(120, .2), g=db(-30))
        if slot('stack', tq): P(marimba(hz(note(tq, k, 1))), tm=tq, g=db(-23), send=.2)
    elif ty == 'wobble':
        d = float(e.get('d', 1.0)); P(creak(d), g=db(-22), send=.2)
    elif ty == 'press':
        P(slam(46, 1.6), g=db(-11), send=.15); P(plate(1.2), g=db(-22), send=.25); P(swish(.18, 2000, 6000), tm=t - .17, g=db(-30))
    elif ty == 'debris':
        P(crumble(.7, 34, 1.1), g=db(-20), send=.15)
    elif ty == 'stamp':
        P(thump(95, .3), g=db(-15), send=.1); P(tap(500, .12), g=db(-18)); P(crinkle(.12, 300, 1000, 6000), g=db(-26))
    elif ty == 'drop':
        P(fall(.3), tm=t - .3, g=db(-32)); P(thump(80, .4), g=db(-15), send=.12); P(swish(.25, 300, 1800), tm=t, g=db(-26))
        P(bell(hz(note(tq, 0, 2)), 1.5), tm=tq + .03, g=db(-24), send=.35); P(bell(hz(note(tq, 2, 2)), 1.3), tm=tq + .155, g=db(-26), send=.35)
    elif ty == 'pulse':
        d = float(e.get('d', .8)); tp = tt(d)
        x = sum(np.sin(2 * np.pi * hz(note(tq, i, 1)) * tp) for i in range(3)) * np.minimum(1, tp / .03) * np.exp(-tp / (d / 3))
        P(norm(x), tm=tq, g=db(-27), send=.35)
    elif ty == 'route':
        d = float(e.get('d', .6)); nd = int(e.get('n', max(3, round(d / .0625))))
        for i in range(nd): put(blip(hz(note(q16(t) + i * .0625, i, 2)), .05), q16(t) + i * d / nd, panof(e), db(-33 + 4 * i / nd) * v, .2, 'route')
    elif ty == 'blink':
        if slot('blink', tq): P(blip(hz(note(tq, 2, 3)), .06), tm=tq, g=db(-36), send=.2)

if CUR is not None and CUR[2] > 0: LOG.append(CUR)
CUR = None
# camera whips: one whoosh per burst of fast motion; length and level from the measured speed
cam = [c for c in cam if isinstance(c, (list, tuple)) and len(c) >= 3]
if cam:
    ts = np.array([c[0] for c in cam], float); sp = np.array([c[1] + .25 * c[2] for c in cam], float); i = 0; nwh = 0
    while i < len(sp):
        if sp[i] > .9:
            j = i
            while j < len(sp) and sp[j] > .5: j += 1
            a = max(0, i - 4); pk = float(sp[i:j].max()); d = float(np.clip((j - a) / 30 + .15, .3, 1.6))
            put(whoosh(d), ts[a], float(rng.uniform(-.4, .4)), db(-25 + 6 * np.clip((pk - .9) / 2.5, 0, 1)), .25, 'whoosh'); nwh += 1; i = j + 3
        else: i += 1
    print('whooshes', nwh)

for ty, c in sorted(unknown.items()): print(f'warning: foley ignores unknown event type {ty!r} ({c}x)')
# small paper-and-wood room
IRn = int(.7 * SR); te = np.arange(IRn) / SR
IR = np.stack([lp(noise(IRn), 6000), lp(noise(IRn), 6000)], 1) * np.exp(-te * 9)[:, None]; IR[:int(.006 * SR)] = 0; IR /= np.sqrt((IR ** 2).sum(0))
out = dry + np.stack([fftconvolve(wet[:, c], IR[:, c])[:len(wet)] for c in range(2)], 1) * .6
out = out[:N]
pk = float(np.abs(out).max()); g = min(1.0, .98 / max(pk, 1e-9)); out *= g   # fixed levels: mix.py sets the balance; only a safety trim here
for r in LOG: r[2] = round(r[2] * g, 5)
sf.write(OUT, out.astype(np.float32), SR, subtype='FLOAT')
json.dump({'gain': g, 'ev': LOG}, open(os.path.splitext(OUT)[0] + '.json', 'w'))
print('foley', len(evs), 'events,', len(LOG), 'sounds, peak', round(pk * g, 3), '→', OUT)
