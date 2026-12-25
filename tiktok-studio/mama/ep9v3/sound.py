"""Музыка и звуковой дизайн серии + финальный микс с голосом.

python3 sound.py <папка серии>
  читает build/timeline.json и build/voice.wav, пишет build/mix.wav
"""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
ep = sys.argv[1]; B = os.path.join(ep, "build")
tl = json.load(open(os.path.join(B, "timeline.json"), encoding="utf-8"))
voice, _ = sf.read(os.path.join(B, "voice.wav"), dtype="float32")
DUR = tl["duration"]; N = int(DUR * SR) + SR
rng = np.random.default_rng(42)
L = tl["lines"]

def sc(name):
    for s in tl["scenes"]:
        if s["name"] == name: return s["start"], s["end"]
    raise KeyError(name)

def word_t(i, sub):
    for w in L[i]["words"]:
        if sub in w["w"].lower(): return w["t"]
    return L[i]["start"]

def T(sec): return int(sec * SR)

def tt(n): return np.arange(n) / SR

def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x, axis=0)

def env_ad(n, a, d=None):
    e = np.ones(n)
    na = min(n, T(a)); e[:na] = np.linspace(0, 1, na)
    if d:
        nd = min(n, T(d)); e[-nd:] *= np.linspace(1, 0, nd)
    return e

def fade_window(n, a, r):
    return env_ad(n, a, r)

def stereo(x, pan=0.0):
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l, x * r], 1)

def place(bus, st, sig):
    s = T(st)
    if s < 0: sig = sig[-s:]; s = 0
    if s >= len(bus): return
    e = min(len(bus), s + len(sig)); bus[s:e] += sig[:e - s]

def noise(n): return rng.standard_normal(n).astype(np.float32)

def midi(m): return 440 * 2 ** ((m - 69) / 12)

def pad(notes, st, en, gain=0.06, bright=900, att=1.2, rel=1.5):
    n = T(en - st + rel); t = tt(n); out = np.zeros((n, 2))
    for m in notes:
        f = midi(m)
        for ch, det in ((0, -0.08), (1, 0.08)):
            for v, dv in enumerate((-1, 0, 1)):
                ff = f * 2 ** ((det + dv * 0.06) / 12)
                ph = rng.random() * 6.28
                sig = np.zeros(n)
                for h in range(1, 10):  # мягкая «пила»
                    if ff * h > 6000: break
                    sig += np.sin(2 * np.pi * ff * h * t + ph * h) / h ** 1.3
                out[:, ch] += sig
    out = filt(out, "low", bright)
    # медленное дыхание
    out *= (0.85 + 0.15 * np.sin(2 * np.pi * 0.18 * t))[:, None]
    out *= env_ad(n, att, rel)[:, None]
    out /= np.abs(out).max() + 1e-9
    place(music, st, (out * gain).astype(np.float32))

def pluck(f, st, gain=0.08, dec=1.6):
    n = T(dec * 2); t = tt(n)
    sig = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3.01 * f * t))
    sig *= np.exp(-t / dec * 3) * np.minimum(1, t / 0.004)
    place(music, st, stereo(sig * gain, (rng.random() - 0.5) * 0.6).astype(np.float32))

def bed_noise(st, en, lp, hp, gain, mod=0.0, modf=0.1, att=0.6, rel=0.8):
    n = T(en - st); x = np.stack([noise(n), noise(n)], 1)
    x = filt(filt(x, "low", lp), "high", hp)
    x /= np.abs(x).max() + 1e-9
    if mod: x *= (1 - mod + mod * (0.5 + 0.5 * np.sin(2 * np.pi * modf * tt(n) + rng.random() * 6)))[:, None]
    x *= env_ad(n, att, rel)[:, None]
    place(amb, st, (x * gain).astype(np.float32))

def boom(st, gain=0.5, f0=70, f1=32, dec=1.6):
    n = T(dec * 2.5); t = tt(n)
    f = f1 + (f0 - f1) * np.exp(-t * 4)
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dec * 2)
    hit = filt(noise(n), "low", 1800) * np.exp(-t * 18) * 0.5
    place(sfx, st, stereo((sig + hit) * gain).astype(np.float32))

def whoosh(st, dur, gain=0.12, f_from=300, f_to=4000, rev=False):
    n = T(dur); x = noise(n); out = np.zeros(n)
    seg = 2048
    for i in range(0, n, seg):
        k = i / n; fc = f_from * (f_to / f_from) ** k
        out[i:i + seg] = filt(x[i:i + seg], "band", [fc * 0.7, min(fc * 1.4, 20000)])
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    if rev: e = np.linspace(0, 1, n) ** 3
    place(sfx, st, stereo(out * e * gain).astype(np.float32))

def step(st, gain=0.12, lp=900, wet=False):
    n = T(0.18); t = tt(n)
    x = filt(noise(n), "low", lp) * np.exp(-t * 40)
    x += np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30) * 0.5
    if wet: x += filt(noise(n), "high", 3000) * np.exp(-t * 25) * 0.25
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .3).astype(np.float32))

def horn(st, dur=3.4, gain=0.12):
    n = T(dur); t = tt(n); out = np.zeros(n)
    for f, a in ((55, 1), (82.4, .6), (110.5, .4)):
        out += a * sum(np.sin(2 * np.pi * f * h * t * (1 + 0.003 * np.sin(2 * np.pi * 0.7 * t))) / h for h in range(1, 8))
    out = filt(out, "low", 420) * env_ad(n, 0.6, 1.4)
    out /= np.abs(out).max()
    place(sfx, st, stereo(out * gain, -0.3).astype(np.float32))

def heartbeat(st, gain=0.25):
    for o, a in ((0, 1), (0.16, .7)):
        n = T(0.25); t = tt(n)
        x = np.sin(2 * np.pi * 52 * t) * np.exp(-t * 22) * a
        place(sfx, st + o, stereo(x * gain).astype(np.float32))

def scratch(st, dur, gain=0.09):
    n = T(dur); t = tt(n)
    x = filt(noise(n), "band", [2500, 7000])
    rough = (0.4 + 0.6 * (np.sin(2 * np.pi * 37 * t) > 0)) * np.sin(np.pi * np.linspace(0, 1, n))
    place(sfx, st, stereo(x * rough * gain, (rng.random() - .5) * .4).astype(np.float32))

def ring(st, dur, gain=0.05, fs=(1760, 1866, 2637)):
    n = T(dur); t = tt(n)
    x = sum(np.sin(2 * np.pi * f * t) for f in fs) * env_ad(n, 0.8, 1.2)
    place(sfx, st, stereo(x * gain / len(fs)).astype(np.float32))

def cluster(st, dur, gain=0.07):
    n = T(dur); t = tt(n); x = np.zeros(n)
    for m in (62, 63, 66, 67, 70, 73):
        x += np.sin(2 * np.pi * midi(m) * t + rng.random() * 6) * (1 + 0.3 * np.sin(2 * np.pi * 6.2 * t))
    x = x * env_ad(n, 0.05, dur * 0.7)
    place(sfx, st, stereo(x * gain / 6).astype(np.float32))

def reverb(x, dur=2.6, mix=0.25, lp=5000):
    n = T(dur); t = tt(n)
    ir = np.stack([noise(n), noise(n)], 1) * np.exp(-t * 6.9 / dur)[:, None]
    ir = filt(ir, "low", lp); ir[:T(0.02)] *= np.linspace(0, 1, T(0.02))[:, None]
    ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)
    return (x * (1 - mix) + wet * mix).astype(np.float32)

music = np.zeros((N, 2), np.float32)
sfx = np.zeros((N, 2), np.float32)
amb = np.zeros((N, 2), np.float32)
D = 50
def scs(name): return [(s["start"], s["end"]) for s in tl["scenes"] if s["name"] == name]
def li_of(shot, k=0): return [i for i, x in enumerate(L) if x.get("shot") == shot][k]
def clink(st, f0, gain=.06, dec=.6):
    n = T(dec * 2); t = tt(n)
    x = sum(np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * (3 + m * 2)) / m for m in (1, 2.76, 5.4, 8.9))
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .5).astype(np.float32))
def ticks(a, b, period=.5, gain=.07, band=(2500, 6000)):
    t0 = a; k = 0
    while t0 < b - .05:
        n = T(.05); tq = tt(n); tick = filt(noise(n), "band", list(band)) * np.exp(-tq * 120)
        place(sfx, t0, stereo(tick * (gain if k % 2 == 0 else gain * .7), .25 if k % 2 else -.25).astype(np.float32)); t0 += period; k += 1
def choice_block():
    (chs, che), = scs("choice"); ticks(chs + .2, che)
    n = T(che - chs); tq = tt(n)
    rise = np.sin(2 * np.pi * np.cumsum(55 + 25 * (tq / tq[-1])) / SR) * (tq / tq[-1]) ** 1.5
    place(music, chs, stereo(rise * .07).astype(np.float32))
    for i, x in enumerate(L):
        if x.get("card") is not None: boom(x["start"] - .05, .18, 90, 50, .6)
        if x.get("cta"): ring(x["start"], che - x["start"], .012, (880, 932, 1318))
def voted_block():
    (vs, ve), = scs("voted"); boom(vs + .55, .4, 80, 40, 1.4); whoosh(vs, .6, .06, 300, 5000, rev=True)
def pluck(f, st, gain=0.08, dec=1.6):
    n = T(dec * 2); t = tt(n)
    sig = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3.01 * f * t))
    sig *= np.exp(-t / dec * 3) * np.minimum(1, t / 0.004)
    place(music, st, stereo(sig * gain, (rng.random() - 0.5) * 0.6).astype(np.float32))





chords = {
    "eye":     ([D - 12, D - 11, D - 6, D - 5], 1100),
    "sms":     ([D - 17, D - 10, D - 5], 600),
    "ring":    ([D - 12, D - 11, D - 6, D - 5], 900),
    "turn":    ([D - 12, D - 11, D - 6, D - 5], 900),
    "kitchen": ([D - 15, D - 8, D - 3, D + 1], 800),
    "closet":  ([D - 17, D - 10, D - 5], 600),
    "steps":   ([D - 12, D - 11, D - 6], 700),
    "coat":    ([D - 15, D - 8, D - 3], 800),
    "note":    ([D - 15, D - 8, D - 3, D + 2], 1000),
    "top":     ([D - 24, D - 17], 400),
    "breath":  ([D - 12, D - 11, D - 6, D - 5], 900),
    "slit":    ([D - 17, D - 11, D - 5], 900),
    "dark":    ([D - 24, D - 17, D - 11], 500),
    "knock":   ([D - 24, D - 17], 450),
    "fingers": ([D - 12, D - 11, D - 6, D - 5], 1300),
    "call":    ([D - 17, D - 10, D - 5], 600),
    "withdraw":([D - 12, D - 11, D - 6], 700),
    "answer":  ([D - 15, D - 8, D - 3], 800),
    "look":    ([D - 12, D - 11, D - 6, D - 5], 1100),
    "behind":  ([D - 12, D - 11, D - 6, D - 5], 1300),
    "choice":  ([D - 12, D - 11, D - 5, D + 1, D + 6], 1200),
    "open":    ([D - 12, D - 11, D - 6, D - 5], 1000),
    "hall":    ([D - 17, D - 10, D - 5], 600),
    "floor":   ([D - 15, D - 8, D - 3], 800),
    "herohall":([D - 12, D - 11, D - 6], 800),
    "balcony": ([D - 15, D - 8, D - 3, D + 2], 1000),
    "latch":   ([D - 17, D - 10, D - 5], 700),
    "glass":   ([D - 15, D - 8, D - 3, D + 2], 1100),
}
chords.update({"hold": ([D - 17, D - 10, D - 5], 700), "handle": ([D - 24, D - 17], 450), "dawn": ([D - 15, D - 8, D - 3, D + 2, D + 7], 1400), "hands": ([D - 12, D - 11, D - 6, D - 5], 1200)})
chords.update({"ladder": ([D - 17, D - 10, D - 5], 700), "roof": ([D - 15, D - 8, D - 3, D + 2], 1000), "roofmom": ([D - 15, D - 8, D - 3, D + 2], 900), "door": ([D - 24, D - 17], 450), "city": ([D - 12, D - 11, D - 6, D - 5], 1000), "plank": ([D - 17, D - 11, D - 5], 800), "torch": ([D - 12, D - 11, D - 6, D - 5], 1200)})
chords.update({"enter": ([D - 15, D - 8, D - 3, D + 2], 900), "night9": ([D - 17, D - 10, D - 5, D + 2], 900), "inside": ([D - 12, D - 11, D - 6, D - 5], 1000),
    "hug": ([D - 15, D - 8, D - 3, D + 2], 1000), "empty": ([D - 24, D - 17], 450), "down": ([D - 17, D - 11, D - 5], 700), "below": ([D - 12, D - 11, D - 6, D - 5], 1300)})
chords.update({"cold": ([D - 12, D - 11, D - 6, D - 5], 900), "recap": ([D - 17, D - 10, D - 5], 700)})
chords.update({"ask": ([D - 15, D - 8, D - 3, D + 2], 1000), "hutopen": ([D - 15, D - 8, D - 3, D + 2, D + 7], 1300), "stairs": ([D - 12, D - 5, D + 0, D + 4], 1000),
    "hall": ([D - 12, D - 11, D - 6, D - 5], 900), "entry": ([D - 24, D - 17], 450), "peep": ([D - 12, D - 11, D - 6, D - 5], 900), "kitchen": ([D - 17, D - 16, D - 10, D - 5], 800)})
for s_ in tl["scenes"]:
    notes, br = chords[s_["name"]]
    if s_["name"] in ("behind", "empty"): continue   # перед ударом — тишина, музыка входит на ударе
    pad(notes, s_["start"] - 0.3, s_["end"] + 0.2, gain=0.035, bright=br, att=0.8, rel=1.2)
def hum(a, b, f=50, gain=.03):
    n = T(b - a); tq = tt(n); x = sum(np.sin(2 * np.pi * f * h * tq) / h for h in range(1, 6)) * env_ad(n, .3, .4)
    place(amb, a, stereo(x * gain).astype(np.float32))
def wind(a, b, gain=.06):   # вой ветра: шум через медленно гуляющую полосу
    n = T(b - a); x = noise(n); out = np.zeros(n); seg = 4096
    for i in range(0, n, seg):
        fc = 500 + 350 * np.sin(2 * np.pi * .07 * (a + i / SR)) + 150 * np.sin(2 * np.pi * .19 * (a + i / SR))
        out[i:i + seg] = filt(x[i:i + seg], "band", [fc * .8, fc * 1.25])
    out *= env_ad(n, .8, .8) * (0.6 + 0.4 * np.sin(2 * np.pi * .11 * tt(n)) ** 2)
    place(amb, a, stereo(out / (np.abs(out).max() + 1e-9) * gain, .2).astype(np.float32))
def bugle(st, gain=.07):  # горн: натуральный звукоряд до (своя мелодия)
    seq = [(72, .22), (76, .22), (79, .5), (76, .22), (79, .22), (84, .9)]
    t0 = st
    for m, du in seq:
        n = T(du + .05); tq = tt(n); f = midi(m) * (1 + .004 * np.sin(2 * np.pi * 5.5 * tq))
        x = sum(np.sin(2 * np.pi * f * h * tq) / h ** .8 for h in range(1, 9))
        x = filt(x, "band", [400, 3500]) * env_ad(n, .03, .06)
        place(sfx, t0, stereo(x * gain, -.2).astype(np.float32)); t0 += du
def typewriter(a, b, chars):
    for k in range(chars):
        st = a + k * (b - a) / max(1, chars)
        n = T(.04); tq = tt(n); x = filt(noise(n), "band", [1500, 6000]) * np.exp(-tq * 120) + np.sin(2 * np.pi * 180 * tq) * np.exp(-tq * 80) * .3
        place(sfx, st, stereo(x * .05, (rng.random() - .5) * .3).astype(np.float32))
    n = T(.5); tq = tt(n); bell_ = np.sin(2 * np.pi * 2200 * tq) * np.exp(-tq * 6)
    place(sfx, b + .05, stereo(bell_ * .03).astype(np.float32))
def knock(st, gain=.2):
    n = T(.14); tq = tt(n); x = filt(noise(n), "low", 1300) * np.exp(-tq * 40) + np.sin(2 * np.pi * 120 * tq) * np.exp(-tq * 35) * .8
    place(sfx, st, stereo(x * gain, .15).astype(np.float32))
def static_burst(st, dur=.12, gain=.06):
    n = T(dur); place(sfx, st, stereo(filt(noise(n), "high", 800) * gain).astype(np.float32))

def buzz(st, gain=.12):
    for o in (0, .45):
        n = T(.32); tq = tt(n); x = (np.sin(2 * np.pi * 150 * tq) + .5 * np.sin(2 * np.pi * 300 * tq)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 28 * tq))) * env_ad(n, .01, .05)
        place(sfx, st + o, stereo(x * gain).astype(np.float32))
def doorbell(st, gain=.09):  # советский электрический звонок
    n = T(1.3); tq = tt(n); x = np.sign(np.sin(2 * np.pi * 50 * tq)) * .5 + np.sin(2 * np.pi * 950 * tq) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 50 * tq)))
    x = filt(x, "band", [300, 3500]) * env_ad(n, .02, .1)
    place(sfx, st, stereo(x * gain).astype(np.float32))
def crack(st, gain=.14):  # хруст шеи
    for k in range(7):
        n = T(.05); tq = tt(n); x = filt(noise(n), "band", [600, 4000]) * np.exp(-tq * 90)
        place(sfx, st + k * .07 + rng.random() * .03, stereo(x * gain * (.6 + rng.random() * .6)).astype(np.float32))
    n = T(.9); tq = tt(n); creak2 = filt(noise(n), "band", [180, 500]) * (0.5 + 0.5 * np.sin(2 * np.pi * (9 + 5 * tq) * tq)) * np.sin(np.pi * np.linspace(0, 1, n))
    place(sfx, st, stereo(creak2 * gain * .8).astype(np.float32))
def metal_click(st, gain=.12):
    n = T(.12); tq = tt(n); x = filt(noise(n), "band", [2500, 8000]) * np.exp(-tq * 60) + sum(np.sin(2 * np.pi * f * tq) for f in (2100, 3300)) * np.exp(-tq * 40) * .3
    place(sfx, st, stereo(x * gain, .2).astype(np.float32))

def breath(a, b, gain=.05, rate=.32):  # сдерживаемое дыхание героя
    t0 = a
    while t0 < b - 1:
        for o, du, f in ((0, 1.1, [400, 1800]), (1.4, 1.3, [300, 1500])):
            n = T(du); x = filt(noise(n), "band", f) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
            place(sfx, t0 + o, stereo(x * gain).astype(np.float32))
        t0 += 1 / rate
def creak_floor(st, gain=.07):
    n = T(.5); tq = tt(n); x = filt(noise(n), "band", [250, 700]) * (0.5 + 0.5 * np.sin(2 * np.pi * (14 + 10 * tq) * tq)) * np.sin(np.pi * np.linspace(0, 1, n))
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .4).astype(np.float32))
def ringtone(a, b, gain=.06):  # мамина мелодия звонка, глухо из кармана
    mel = [76, 79, 84, 79, 81, 76, 72, 74]; t0 = a; k = 0
    while t0 < b:
        f = midi(mel[k % len(mel)]); n = T(.2); tq = tt(n)
        x = (np.sin(2 * np.pi * f * tq) + .4 * np.sin(2 * np.pi * 2 * f * tq)) * np.exp(-tq * 9)
        place(sfx, t0, stereo(filt(x, "low", 1600) * gain, .2).astype(np.float32)); t0 += .18; k += 1
        if k % 8 == 0: t0 += .4

def rustle(st, dur=.6, gain=.05, band=(1200, 6000)):
    n = T(dur); x = filt(noise(n), "band", list(band)) * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5 * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 11 * tt(n))))
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .4).astype(np.float32))
def exhale(st, dur=1.6, gain=.12):  # медленный выдох прямо в затылок
    n = T(dur); x = filt(noise(n), "band", [250, 2200]) * np.sin(np.pi * np.linspace(0, 1, n) ** .6) ** 2
    place(sfx, st, stereo(x * gain, -.35).astype(np.float32))
def tap(st, gain=.035):
    n = T(.03); tq = tt(n); x = filt(noise(n), "band", [1800, 6000]) * np.exp(-tq * 160)
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .2).astype(np.float32))


# ---------------- события: серия 8, выбор 2 «держать дверь» ----------------
def door_knock(st, gain=.3):
    n = T(.35); tq = tt(n); x = filt(noise(n), "low", 700) * np.exp(-tq * 30) + np.sin(2 * np.pi * 95 * tq) * np.exp(-tq * 16) * .8
    place(sfx, st, stereo(x * gain, .1).astype(np.float32))
def squeak(st, dur=.7, gain=.05, f0=900, f1=600):   # ржавая ручка
    n = T(dur); tq = tt(n); f = np.linspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + .5 * np.sin(2.01 * ph)) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * tq)) * np.sin(np.pi * np.linspace(0, 1, n)) ** .7
    place(sfx, st, stereo(filt(x, "band", [400, 3500]) * gain, .15).astype(np.float32))
def beep(st, d, gain=.02, f=1250):
    n = T(d); tq = tt(n); x = np.sin(2 * np.pi * f * tq) * env_ad(n, .01, .02)
    place(sfx, st, stereo(filt(x, "low", 2500) * gain, .35).astype(np.float32))
def crow(st, gain=.03, pan=-.4):   # ворона вдалеке
    for k in range(2):
        n = T(.32); tq = tt(n); f = 520 - 120 * tq / .32
        x = filt(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + noise(n) * .4, "band", [500, 2500]) * np.sin(np.pi * np.linspace(0, 1, n))
        place(sfx, st + k * .45, stereo(filt(x, "low", 1800) * gain, pan).astype(np.float32))
def kettle(st, dur=2.5, gain=.01):
    n = T(dur); tq = tt(n); x = np.sin(2 * np.pi * (2300 + 40 * np.sin(2 * np.pi * 5 * tq)) * tq) * env_ad(n, 1.2, .5) + filt(noise(n), "band", [2000, 3000]) * .3 * env_ad(n, 1.2, .5)
    place(sfx, st, stereo(filt(x, "low", 2600) * gain, .5).astype(np.float32))
DUR9 = tl["duration"]
bed_noise(0, DUR9, 4000, 1200, .01, mod=.5, modf=.2); hum(0, DUR9, 50, .005)
wind(0, L[6]["end"], .04)
for k, p_ in ((L[2]["start"] + 3, -.4), (L[5]["start"] + 1, .5)): crow(k, .025, p_)
# 1–3: вопрос-ловушка
t0 = L[2]["start"] + 1
while t0 < L[4]["start"]: heartbeat(t0, .08); t0 += 60 / 96
T_TRAP = word_t(4, "ловушк"); boom(T_TRAP + .2, .25, 60, 30, 1.4)
# 4: объятие — шорох одежды
rustle(L[5]["start"] + .4, .9, .04, (500, 3000))
# 5–6: дверь будки, лестница вниз
squeak(L[6]["start"] + .2, .9, .04, 700, 520)
for k in range(10): step(L[7]["start"] + .2 + k * .38, .07, 800)
# 7–8: прихожая: капли с пальто, пакет шуршит, мама ушла на кухню
for k in range(12): tap(L[8]["start"] + .3 + k * .61, .03)
rustle(word_t(8, "пакет"), .5, .03)
for k in range(5): step(word_t(9, "ушла") + .1 + k * .45, .05, 700)
# 9: пять ударов — мамин сигнал
T_K = word_t(10, "постуч") + .55
for a in (0, .42, .84, 1.26, 1.68): door_knock(T_K + a, .3)
boom(word_t(10, "сигнал") + .3, .35, 60, 28, 1.8); cluster(word_t(10, "сигнал"), 3.5, .03)
# 10–11: глазок — тишина, холод, шёпот
whoosh(L[11]["start"] + .1, .6, .04, 400, 4000); bed_noise(L[11]["start"], L[13]["start"], 2500, 600, .015, mod=.6, modf=.4)
t0 = L[11]["start"]
while t0 < L[13]["start"]: heartbeat(t0, .12); t0 += 60 / 118
boom(word_t(11, "синими") + .1, .3, 60, 30, 1.5)
# 12: чайник свистит и зов из кухни
T_KT = word_t(13, "засвист"); kettle(T_KT - .5, L[14]["start"] - T_KT + 1.0, .016)
T_C = word_t(13, "позвал"); whoosh(T_C - .3, .4, .05, 300, 5000, rev=True); boom(T_C + .1, .5, 60, 26, 2.2); cluster(T_C, 3.0, .035)
# ---- версия 2: холодный старт, «Ранее», тема сериала ----
def motif(st, gain=.05):   # тема «Мамы»: ля – фа – ми, как колыбельная со сбоем
    for k, (m, d) in enumerate(((69, .0), (65, .42), (64, .84), (57, 1.3))): pluck(midi(m), st + d, gain * (1.3 if k == 3 else 1), 2.4)
T0 = L[0]["start"]; bed_noise(0, L[1]["start"] + .3, 2500, 600, .02, mod=.6, modf=.4)
t0 = 0.1
while t0 < L[1]["start"]: heartbeat(t0, .11); t0 += 60 / 120
boom(L[1]["start"] - .05, .45, 60, 26, 1.8); whoosh(L[1]["start"] - .45, .45, .06, 300, 5000, rev=True)
motif(L[1]["start"] + .1, .05)
motif(word_t(13, "позвал") + 1.6, .045)
choice_block()

# ---------------- реверб ----------------
def reverb(x, dur=2.6, mix=0.25, lp=5000):
    n = T(dur); t = tt(n)
    ir = np.stack([noise(n), noise(n)], 1) * np.exp(-t * 6.9 / dur)[:, None]
    ir = filt(ir, "low", lp); ir[:T(0.02)] *= np.linspace(0, 1, T(0.02))[:, None]
    ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)
    return (x * (1 - mix) + wet * mix).astype(np.float32)

music = reverb(music, 3.2, 0.35)
sfx = reverb(sfx, 2.4, 0.22)
v = np.zeros(N, np.float32); v[:min(N, len(voice))] = voice[:N]
vst = stereo(v)
vst = reverb(vst, 1.4, 0.08, 4000)

# дакинг музыки и эмбиента под голос
venv = np.sqrt(np.maximum(fftconvolve(v ** 2, np.ones(T(0.05)) / T(0.05), "same"), 0))
duck = np.clip(venv / 0.05, 0, 1)
duck = fftconvolve(duck, np.ones(T(0.25)) / T(0.25), "same")
gain = (1 - 0.6 * duck)[:, None]
mix = vst * 1.0 + music * gain * 1.35 + amb * gain * 1.2 + sfx * (1 - 0.3 * duck)[:, None] * 0.9
mix = mix[:T(DUR)]
# мягкий лимитер
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
sf.write(os.path.join(B, "mix.wav"), mix, SR, subtype="PCM_24")
print("mix.wav", mix.shape[0] / SR, "s; peak", float(np.abs(mix).max()))
