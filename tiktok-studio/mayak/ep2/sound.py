"""Звук серии 2 (сгенерировано из pipeline/sound.py + свой сценарий событий)."""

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
def scs(name):  # все вхождения сцены
    return [(s["start"], s["end"]) for s in tl["scenes"] if s["name"] == name]
def li_of(shot, k=0):
    return [i for i, x in enumerate(L) if x.get("shot") == shot][k]

chords = {
    "shout":   ([D - 12, D - 11, D - 5, D + 1], 900),
    "face":    ([D - 12, D - 5, D, D + 3], 800),
    "eyelids": ([D - 17, D - 10, D - 5], 500),
    "hands":   ([D - 16, D - 9, D - 4], 600),
    "lantern": ([D - 16, D - 9, D - 4, D + 3], 1100),
    "blink":   ([D - 12, D - 5, D, D + 4], 1300),
    "journal": ([D - 14, D - 7, D - 3, D + 2], 900),
    "page":    ([D - 14, D - 7, D - 3, D + 2], 1000),
    "aerial":  ([D - 19, D - 12, D - 7, D - 3, D + 2], 800),
    "choice":  ([D - 12, D - 11, D - 5, D + 1, D + 6], 1200),
}
for s in tl["scenes"]:
    if s["name"] in chords:
        notes, br = chords[s["name"]]
        pad(notes, s["start"] - 0.3, s["end"] + 0.2, gain=0.055, bright=br, att=0.8, rel=1.2)

# дед кричит в зрачке: гул + звон
(s0, e0), = scs("shout")
ring(s0, e0 - s0 + .5, 0.03)
bed_noise(s0, e0, 300, 40, 0.06)
# «Зажмурься!» — удар и вспышка, потом провал в тишину
bw = [i for i, x in enumerate(L) if x.get("bigword")][0]
whoosh(L[bw]["start"] - .7, .75, .1, 200, 6000, rev=True)
boom(L[bw]["start"] - .05, .6, 75, 28, 1.8)
cluster(L[bw]["start"] - .05, 2.0, .06)
# веки: глухое сердцебиение и подводный гул
for es, ee in scs("eyelids"):
    bed_noise(es, ee, 180, 30, .1, .3, .2)
    t0 = es + .3
    while t0 < ee: heartbeat(t0, .3); t0 += 60 / 64
# на ощупь: металл, стекло, фитиль — по словам
def clink(st, f0, gain=.06, dec=.6):
    n = T(dec * 2); t = tt(n)
    x = sum(np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * (3 + m * 2)) / m for m in (1, 2.76, 5.4, 8.9))
    place(sfx, st, stereo(x * gain, (rng.random() - .5) * .5).astype(np.float32))
hi = li_of("hands", 1)
for w, f0 in (("металл", 420), ("стекло", 1650), ("фитиль", 900)):
    tw = word_t(hi, w); clink(tw + .05, f0, .07 if w != "фитиль" else .03)
(hs, he), = scs("hands")
t0 = hs + .4
while t0 < he - .5: step(t0, .03, 500); t0 += .9 + rng.random() * .6   # шорох по камню
# спичка и пламя
lt = word_t(li_of("lantern"), "зажгл")
n = T(.5); tq = tt(n)
strike = filt(noise(n), "band", [2000, 9000]) * np.exp(-tq * 9) * (1 + (tq < .08) * 2)
place(sfx, lt - .08, stereo(strike * .12).astype(np.float32))
whoosh(lt - .02, .5, .07, 300, 1500)
fire_end = scs("page")[0][1]
n = T(fire_end - lt); tq = tt(n)
crack = filt(noise(n), "low", 900) * .4
clicks = (rng.random(n) > .9993) * rng.standard_normal(n) * 3
fire = filt(crack + filt(clicks, "high", 1500), "high", 80) * env_ad(n, .4, 1.0)
place(amb, lt, stereo(fire * .05).astype(np.float32))
# моргание: низкий влажный удар и разрешение
bt = word_t(li_of("blink"), "моргнул")
boom(bt + .25, .45, 55, 25, 2.2)
n = T(.9); tq = tt(n)
wet = filt(noise(n), "low", 260) * np.sin(np.pi * np.linspace(0, 1, n))
place(sfx, bt + .05, stereo(wet * .18).astype(np.float32))
# журнал и страницы: шелест + перо
def rustle(st, dur=.6, gain=.06):
    n = T(dur); x = filt(noise(n), "band", [1500, 7000])
    e = np.abs(np.sin(np.linspace(0, 7, n))) ** 3 * np.sin(np.pi * np.linspace(0, 1, n))
    place(sfx, st, stereo(x * e * gain).astype(np.float32))
(js, je), = scs("journal"); rustle(js + .3, .8, .05)
for ps, pe in scs("page"): rustle(ps + .05, .6, .07)
for i, x in enumerate(L):
    if x.get("page"):
        chars = len(x["page"].replace("\n", ""))
        for k in range(chars):
            scratch(x["start"] + k * (x["end"] - x["start"]) / (chars * 1.1), .07, .035)
# вид сверху: море, ветер, далёкий гудок
(as_, ae), = scs("aerial")
bed_noise(as_ - .3, ae + .3, 700, 50, .09, .6, .12)
bed_noise(as_ - .3, ae + .3, 3000, 600, .025, .8, .3)
horn(L[li_of("aerial", 0)]["end"] + .1, 3.2, .06)
# выбор: тиканье часов и нарастающий гул до самого конца
(cs, ce), = scs("choice")
t0 = cs + .2; k = 0
while t0 < ce - .05:
    n = T(.05); tq = tt(n)
    tick = filt(noise(n), "band", [2500, 6000]) * np.exp(-tq * 120)
    place(sfx, t0, stereo(tick * (.09 if k % 2 == 0 else .06), .25 if k % 2 else -.25).astype(np.float32))
    t0 += .5; k += 1
n = T(ce - cs); tq = tt(n)
rise = np.sin(2 * np.pi * np.cumsum(55 + 25 * (tq / tq[-1])) / SR) * (tq / tq[-1]) ** 1.5
place(music, cs, stereo(rise * .08).astype(np.float32))
for i, x in enumerate(L):
    if x.get("card") is not None: boom(x["start"] - .05, .2, 90, 50, .6)
    if x.get("cta"): ring(x["start"], ce - x["start"], .03, (880, 932, 1318))

# музыка проваливается после «Зажмурься!»
mute = np.ones(N)
a = T(L[bw]["start"] - .05); b = T(L[bw + 1]["start"])
mute[a:b] = 0.2
music *= mute[:, None].astype(np.float32)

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
venv = np.sqrt(np.convolve(v ** 2, np.ones(T(0.05)) / T(0.05), "same"))
duck = np.clip(venv / 0.05, 0, 1)
duck = np.convolve(duck, np.ones(T(0.25)) / T(0.25), "same")
gain = (1 - 0.45 * duck)[:, None]
mix = vst * 1.0 + music * gain * 1.35 + amb * gain * 1.2 + sfx * (1 - 0.3 * duck)[:, None] * 0.9
mix = mix[:T(DUR)]
# мягкий лимитер
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
sf.write(os.path.join(B, "mix.wav"), mix, SR, subtype="PCM_24")
print("mix.wav", mix.shape[0] / SR, "s; peak", float(np.abs(mix).max()))
