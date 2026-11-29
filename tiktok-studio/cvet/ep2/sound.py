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

def scs(name): return [(s["start"], s["end"]) for s in tl["scenes"] if s["name"] == name]

def li_of(shot, k=0): return [i for i, x in enumerate(L) if x.get("shot") == shot][k]

def play_motif(st, step=.42, gain=.06, transpose=0, n=8):
    for k, m in enumerate(motif[:n]): pluck(midi(m + transpose), st + k * step, gain, 1.4)

def sparkle(st, dur, gain=.035, base=86):
    t0 = st
    while t0 < st + dur:
        pluck(midi(base + int(rng.integers(0, 12))), t0, gain * (.5 + rng.random()), .8); t0 += .09 + rng.random() * .18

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
chords = {
    "redjar":   ([D - 12, D - 11, D - 5, D + 1], 900),
    "run":      ([D - 14, D - 7, D - 2, D + 3], 1300),
    "mom":      ([D - 15, D - 8, D - 3, D + 2], 1000),
    "heart":    ([D - 17, D - 10, D - 5, D + 2], 900),
    "knock":    ([D - 12, D - 11, D - 5], 700),
    "raincoat": ([D - 12, D - 5, D + 2, D + 6], 1500),
    "tower":    ([D - 14, D - 7, D - 3, D + 4], 1200),
    "choice":   ([D - 12, D - 11, D - 5, D + 1, D + 6], 1200),
}
for s in tl["scenes"]:
    notes, br = chords[s["name"]]
    pad(notes, s["start"] - 0.3, s["end"] + 0.2, gain=0.05, bright=br, att=0.8, rel=1.2)
motif = [74, 78, 81, 79, 78, 76, 74, 69]
def play_motif(st, step=.42, gain=.03, transpose=0, n=8):
    for k, m in enumerate(motif[:n]): pluck(midi(m + transpose), st + k * step, gain, 1.4)
# красная банка — сердцебиение в такт пульсу на экране (sin(t*7.5) → пик каждые 2π/7.5 с)
(rs, re_), = scs("redjar")
k = int(np.ceil((rs * 7.5 - np.pi / 2) / (2 * np.pi)))
while True:
    tb = (np.pi / 2 + 2 * np.pi * k) / 7.5; k += 1
    if tb > re_: break
    if tb >= rs: heartbeat(tb - .02, .26)
gone = word_t(li_of("redjar", 1), "исчез"); whoosh(gone - .2, .8, .07, 3000, 300)
for a, b in scs("redjar"): bed_noise(a, b, 500, 60, .04, .4, .07)
# бег: частые шаги, город, сбитое дыхание музыки
(us, ue), = scs("run"); t0 = us
while t0 < ue: step(t0, .06, 1100); t0 += np.pi / 15
bed_noise(us, ue, 500, 60, .05, .4, .07); bed_noise(us, ue, 3500, 900, .02, .7, .2)
# мама: скрип двери, тишина, мамин вопрос — нота-диссонанс
(ms, me), = scs("mom")
n = T(1.0); tq = tt(n); creak = filt(noise(n), "band", [700, 1000]) * (0.5 + 0.5 * np.sin(2 * np.pi * (12 + 6 * tq) * tq)) * np.sin(np.pi * np.linspace(0, 1, n))
place(sfx, L[li_of("mom", 0)]["start"], stereo(creak * .07).astype(np.float32))
q = li_of("mom", 2); pluck(midi(73), L[q]["end"] + .1, .05, 2.0); pluck(midi(62), L[q]["end"] + .1, .04, 2.0)
# сердце: удары затухают, когда красный «утекает»
(hs, he), = scs("heart"); lw = word_t(li_of("heart", 1), "любов")
k = int(np.ceil((hs * 7 - np.pi / 2) / (2 * np.pi)))
while True:
    tb = (np.pi / 2 + 2 * np.pi * k) / 7; k += 1
    if tb > lw + 2.2: break
    if tb >= hs: heartbeat(tb - .02, .25 * (1 - np.clip((tb - lw - .2) / 2.0, 0, 1)))
whoosh(lw + .2, 2.0, .05, 2500, 200)
# стук в окно
kn = L[li_of("knock", 0)]
for o in (0, .22, .44):
    n = T(.12); tq = tt(n); x = filt(noise(n), "low", 1600) * np.exp(-tq * 45) + np.sin(2 * np.pi * 180 * tq) * np.exp(-tq * 40) * .6
    place(sfx, kn["end"] + .05 + o, stereo(x * .14, .3).astype(np.float32))
(ks, ke), = scs("knock"); bed_noise(ks, ke, 1200, 200, .04, .7, .25)
cluster(L[li_of("knock", 1)]["start"], 4.0, .03)
# дождевик: тёплая тема шкатулки
(cs, ce), = scs("raincoat"); play_motif(cs + .2, .5, .012, 0, 8)
# башня: часы тикают, мерцание цветов
(ts, te), = scs("tower"); t0 = ts + .1; kk = 0
while t0 < te:
    n = T(.05); tq = tt(n); tick = filt(noise(n), "band", [1500, 4500]) * np.exp(-tq * 110)
    place(sfx, t0, stereo(tick * (.06 if kk % 2 == 0 else .04), .2 if kk % 2 else -.2).astype(np.float32)); t0 += 1.0; kk += 1
for i in range(10): pluck(midi(86 + int(rng.integers(0, 12))), ts + 1.0 + i * .5 + rng.random() * .2, .012, .9)
bed_noise(ts, te, 1500, 200, .05, .7, .2)
# выбор: тиканье и нарастание, как в «Маяке»
(chs, che), = scs("choice"); t0 = chs + .2; kk = 0
while t0 < che - .05:
    n = T(.05); tq = tt(n); tick = filt(noise(n), "band", [2500, 6000]) * np.exp(-tq * 120)
    place(sfx, t0, stereo(tick * (.08 if kk % 2 == 0 else .055), .25 if kk % 2 else -.25).astype(np.float32)); t0 += .5; kk += 1
n = T(che - chs); tq = tt(n)
rise = np.sin(2 * np.pi * np.cumsum(55 + 25 * (tq / tq[-1])) / SR) * (tq / tq[-1]) ** 1.5
place(music, chs, stereo(rise * .07).astype(np.float32))
for i, x in enumerate(L):
    if x.get("card") is not None: boom(x["start"] - .05, .18, 90, 50, .6)
    if x.get("cta"): ring(x["start"], che - x["start"], .012, (880, 932, 1318))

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
gain = (1 - 0.6 * duck)[:, None]
mix = vst * 1.0 + music * gain * 1.35 + amb * gain * 1.2 + sfx * (1 - 0.3 * duck)[:, None] * 0.9
mix = mix[:T(DUR)]
# мягкий лимитер
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
sf.write(os.path.join(B, "mix.wav"), mix, SR, subtype="PCM_24")
print("mix.wav", mix.shape[0] / SR, "s; peak", float(np.abs(mix).max()))
