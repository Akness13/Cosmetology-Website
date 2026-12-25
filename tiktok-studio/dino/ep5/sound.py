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



def drum(st, gain=.12, f=62):   # низкий том: пульс марша
    n = T(.5); tq = tt(n); x = np.sin(2 * np.pi * (f + 30 * np.exp(-tq * 30)) * tq) * np.exp(-tq * 7) + filt(noise(n), "low", 300) * np.exp(-tq * 30) * .3
    place(music, st, stereo(x * gain).astype(np.float32))
def gravel(st, gain=.04, pan=0.):   # шаг по сухой глине
    n = T(.12); tq = tt(n); x = filt(noise(n), "band", [700, 4000]) * np.exp(-tq * 45) * (1 + .5 * np.sin(2 * np.pi * 90 * tq))
    place(sfx, st, stereo(x * gain, pan).astype(np.float32))
def crowd(a, b, density=3.0, gain=.03, fade=None):   # шаги колонны: много людей вразнобой
    t0 = a
    while t0 < b:
        g = gain if fade is None else gain * max(0., 1 - (t0 - a) / fade)
        gravel(t0, g * (.5 + rng.random()), (rng.random() - .5) * 1.2); t0 += rng.exponential(1 / density)
def fire_crackle(a, b, gain=.05):
    t0 = a
    while t0 < b:
        n = T(.02); tq = tt(n); x = filt(noise(n), "high", 2000) * np.exp(-tq * 300)
        place(sfx, t0, stereo(x * gain * rng.random(), -.4).astype(np.float32)); t0 += rng.exponential(.08)


def hiss(a, b, gain=.03):
    n = T(b - a); x = filt(noise(n), "band", [2000, 8000]) * env_ad(n, .5, .8) * (0.7 + 0.3 * np.sin(2 * np.pi * .4 * tt(n)))
    place(amb, a, stereo(x * gain, -.2).astype(np.float32))

# ---------- звуки мелового леса ----------
def insects(a, b, gain=.02):   # стрекот: несколько «цикад» на разных частотах, пульсирующих
    n = T(b - a); tq = tt(n); out = np.zeros((n, 2))
    for k in range(4):
        fc = 3500 + k * 1300 + rng.random() * 400; rate = 18 + rng.random() * 25
        x = filt(noise(n), "band", [fc * .93, fc * 1.07])
        pulse = (0.5 + 0.5 * np.sin(2 * np.pi * rate * tq)) ** 3 * (0.4 + 0.6 * (np.sin(2 * np.pi * (.08 + rng.random() * .1) * tq + rng.random() * 6) > -.2))
        out += stereo(x * pulse / (np.abs(x).max() + 1e-9), (rng.random() - .5) * 1.4)
    out *= env_ad(n, 1.2, 1.2)[:, None]
    place(amb, a, (out * gain).astype(np.float32))
def bird(st, gain=.03, kind=0):   # короткие трели — не наши птицы, а «чужие» свистки
    pan = (rng.random() - .5) * 1.4
    if kind == 0:
        for k in range(rng.integers(2, 5)):
            n = T(.12); tq = tt(n); f0 = 2200 + rng.random() * 1500
            f = f0 + 900 * np.sin(np.pi * tq / .12)
            x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tq / .12) ** 2
            place(amb, st + k * .16, stereo(x * gain, pan).astype(np.float32))
    else:   # низкий «ух» с подъёмом
        n = T(.5); tq = tt(n); f = 380 + 160 * tq / .5
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tq / .5) ** 2 * (1 + .3 * np.sin(2 * np.pi * 22 * tq))
        place(amb, st, stereo(filt(x, "low", 1500) * gain * 1.2, pan).astype(np.float32))
def birds(a, b, rate=.6, gain=.025):
    t0 = a + rng.random()
    while t0 < b - .6:
        bird(t0, gain * (.5 + rng.random() * .7), int(rng.random() < .3)); t0 += rng.exponential(1 / rate)
def frogs(a, b, gain=.02):
    t0 = a
    while t0 < b - .3:
        n = T(.09); tq = tt(n); x = filt(np.sign(np.sin(2 * np.pi * 420 * tq)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 60 * tq))), "band", [300, 1600]) * np.sin(np.pi * tq / .09)
        place(amb, t0, stereo(x * gain, -.5 + rng.random()).astype(np.float32)); t0 += .25 + rng.random() * .5
def rain(a, b, gain=.05):
    bed_noise(a, b, 6000, 900, gain, mod=.2, modf=.3, att=.8, rel=.6)
    t0 = a
    while t0 < b:
        n = T(.015); tq = tt(n); x = filt(noise(n), "high", 2500) * np.exp(-tq * 400)
        place(amb, t0, stereo(x * gain * .7 * rng.random(), (rng.random() - .5) * 1.6).astype(np.float32)); t0 += rng.exponential(.02)
def thunder(st, gain=.45, dist=1.0):
    n = T(4.0); tq = tt(n)
    crackle = filt(noise(n), "low", 2500 / dist) * np.exp(-tq * 2.2) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 3 * tq * (1 + rng.random()))))
    rumble = filt(noise(n), "low", 120) * np.exp(-tq * .9) * 3
    x = (crackle * env_ad(n, .02 * dist) + rumble); x /= np.abs(x).max()
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .6).astype(np.float32))
def tstep(st, gain=.5):   # шаг тираннозавра: глубокий удар + хруст
    boom(st, gain, 48, 22, 1.4)
    n = T(.35); tq = tt(n); x = filt(noise(n), "band", [200, 1800]) * np.exp(-tq * 14)
    place(sfx, st + .02, stereo(x * gain * .35).astype(np.float32))
def growl(st, dur=2.2, gain=.2):   # утробное дыхание-рык
    n = T(dur); tq = tt(n)
    f = 38 + 8 * np.sin(2 * np.pi * .7 * tq)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * tq))
    x += filt(noise(n), "band", [80, 500]) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tq)) * .8
    x *= np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5
    place(sfx, st, stereo(x / (np.abs(x).max() + 1e-9) * gain).astype(np.float32))
def sniff(st, gain=.16):   # шумный вдох ноздрями
    n = T(.45); tq = tt(n); x = filt(noise(n), "band", [300, 2600]) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * (0.7 + 0.3 * np.sin(2 * np.pi * 30 * tq))
    place(sfx, st, stereo(x * gain, .35).astype(np.float32))
def tinnitus(st, dur=3.0, gain=.04):
    n = T(dur); tq = tt(n); x = np.sin(2 * np.pi * 6200 * tq) * np.exp(-tq * 1.2)
    place(sfx, st, stereo(x * gain).astype(np.float32))
def brush(a, b, gain=.03):
    t0 = a
    while t0 < b: scratch(t0, .25, gain); t0 += .45


# ---------- звуки серии 2 ----------
def honk(st, f0=95, dur=1.4, gain=.1):   # низкий трубный зов трицератопса
    n = T(dur); tq = tt(n); f = f0 * (1 + .12 * np.sin(np.pi * np.linspace(0, 1, n))) 
    ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 8))
    x = filt(x, "band", [f0 * 1.5, f0 * 9]) * np.sin(np.pi * np.linspace(0, 1, n)) ** .7
    place(sfx, st, stereo(x / (np.abs(x).max() + 1e-9) * gain, (rng.random() - .5) * .6).astype(np.float32))
def thud(st, gain=.12):   # шаг трицератопса
    boom(st, gain, 60, 35, .5)
def water(a, b, gain=.04):
    n = T(b - a); x = filt(noise(n), "band", [400, 3500]) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.3 * tt(n)) * np.sin(2 * np.pi * .37 * tt(n)))
    x *= env_ad(n, .6, .8); place(amb, a, stereo(x * gain, -.2).astype(np.float32))
def slurp(st, gain=.06):
    n = T(.25); tq = tt(n); x = filt(noise(n), "band", [500, 2500]) * np.exp(-tq * 14) * (0.6 + 0.4 * np.sin(2 * np.pi * 40 * tq))
    place(sfx, st, stereo(x * gain, .1).astype(np.float32))
def blip(st, f=1400, gain=.05, dur=.09):
    n = T(dur); tq = tt(n); x = np.sin(2 * np.pi * f * tq) * np.exp(-tq * 30)
    place(sfx, st, stereo(x * gain).astype(np.float32))
def snort(st, gain=.22):
    n = T(.7); tq = tt(n); x = filt(noise(n), "band", [150, 1800]) * np.exp(-tq * 5) * (1 - np.exp(-tq * 60))
    place(sfx, st, stereo(x * gain, .3).astype(np.float32)); boom(st, gain * .5, 80, 40, .5)

D = 50
def words_t(i, subs):
    return [w["t"] for w in L[i]["words"] if any(s in w["w"].lower() for s in subs)]
def click(st, gain=.06):   # щелчок фонарика
    n = T(.05); tq = tt(n); x = filt(noise(n), "high", 2500) * np.exp(-tq * 120)
    place(sfx, st, stereo(x * gain).astype(np.float32))
def squelch(st, gain=.05):   # шаг по жиже
    n = T(.3); tq = tt(n); x = filt(noise(n), "band", [180, 1400]) * np.exp(-tq * 11) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * tq))
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .4).astype(np.float32))

D = 50
chords = {
    "cold":     ([D - 14, D - 13, D - 7, D - 1], 700),
    "recap":    ([D - 12, D - 11, D - 6, D - 5], 900),
    "fire":     ([D - 12, D - 5, D + 0, D + 3], 1000),
    "oldclose": ([D - 14, D - 7, D - 2, D + 3], 900),
    "buzz":     ([D - 14, D - 13, D - 7, D - 1], 800),
    "sms":      ([D - 12, D - 11, D - 6, D - 5], 1000),
    "choice":   ([D - 12, D - 5, D + 2, D + 7], 1300),
}
for s_ in tl["scenes"]:
    notes, br = chords.get(s_["name"], chords["fire"])
    pad(notes, s_["start"] - 0.3, s_["end"] + 0.2, gain=0.04, bright=br, att=0.8, rel=1.2)
def page_flip(st, gain=.04):
    n = T(.18); tq = tt(n); x = filt(noise(n), "band", [1500, 7000]) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .3).astype(np.float32))
def drip(st, gain=.03):
    n = T(.25); tq = tt(n); f = 1400 - 600 * tq / .25; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tq * 30)
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .8).astype(np.float32))
D_END = tl["duration"]
bed_noise(0, D_END, 700, 50, .014, mod=.4, modf=.05); hum(0, D_END, 48, .006)
fire_crackle(0, L[7]["start"], .03); fire_crackle(L[9]["start"], D_END, .025)
for k in range(10): drip(1.5 + k * 4.7 + rng.random(), .022)
# холодный старт
t0 = .1
while t0 < L[1]["start"]: heartbeat(t0, .1); t0 += 60 / 110
boom(L[1]["start"] - .05, .4, 58, 26, 1.8); whoosh(L[1]["start"] - .45, .45, .06, 300, 5000, rev=True)
page_flip(L[1]["start"] + .3, .05); page_flip(L[1]["start"] + .55, .04)
# 1: подошёл
for k in range(4): gravel(L[2]["start"] + .3 + k * .5, .05, -.2)
boom(word_t(2, "кто") + .25, .25, 60, 30, 1.4)
# 2: ветка в огонь
T_T = word_t(3, "подброс"); whoosh(T_T + .1, .5, .04, 300, 2000); fire_crackle(T_T + .6, T_T + 2.4, .08)
boom(word_t(3, "двадцать") + .1, .3, 58, 28, 1.8)
# 3: шрам
boom(word_t(4, "шрам") + .1, .3, 60, 30, 1.6); tinnitus(word_t(4, "шрам") + .2, 2.0, .012)
# 4–5: «почему ты не вернулся» — тишина, сердце
t0 = word_t(5, "молчал")
while t0 < L[6]["start"] + .4: heartbeat(t0, .1); t0 += 60 / 80
T_R = word_t(6, "раз"); boom(T_R + .15, .4, 55, 26, 2.2); cluster(T_R, 3.0, .03)
# 6: телефон вибрирует
T_B = word_t(7, "завибрир")
for k in range(3):
    n = T(.45); tq = tt(n); x = (np.sin(2 * np.pi * 170 * tq) + .5 * np.sin(2 * np.pi * 340 * tq)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 30 * tq))) * env_ad(n, .02, .05)
    place(sfx, T_B + .1 + k * .7, stereo(x * .08).astype(np.float32))
blip(word_t(7, "сообщ") + .3, 1400, .04)
# 7: сообщение от папы
blip(L[8]["start"] + .7, 1250, .05); boom(word_t(8, "одного") + .2, .45, 55, 24, 2.4); cluster(word_t(8, "одного"), 3.5, .03)
# 8: «Отдай его мне»
t0 = L[9]["start"]
while t0 < L[10]["start"]: heartbeat(t0, .12); t0 += 60 / 118
boom(word_t(9, "отдай") + .1, .5, 58, 26, 2.4)
choice_block()


# ---------------- реверб и микс ----------------
music = reverb(music, 3.2, 0.35)
sfx = reverb(sfx, 2.2, 0.2)
v = np.zeros(N, np.float32); v[:min(N, len(voice))] = voice[:N]
vst = stereo(v)
vst = reverb(vst, 1.2, 0.06, 4000)
venv = np.sqrt(np.maximum(fftconvolve(v ** 2, np.ones(T(0.05)) / T(0.05), "same"), 0))
duck = np.clip(venv / 0.05, 0, 1)
duck = fftconvolve(duck, np.ones(T(0.25)) / T(0.25), "same")
gain = (1 - 0.6 * duck)[:, None]
mix = vst * 1.0 + music * gain * 1.35 + amb * gain * 1.2 + sfx * (1 - 0.3 * duck)[:, None] * 0.9
mix = mix[:T(DUR)]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
sf.write(os.path.join(B, "mix.wav"), mix, SR, subtype="PCM_24")
print("mix.wav", mix.shape[0] / SR, "s; peak", float(np.abs(mix).max()))
