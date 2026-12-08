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

music = np.zeros((N, 2), np.float32)
sfx = np.zeros((N, 2), np.float32)
amb = np.zeros((N, 2), np.float32)

# ---------------- музыка: тёмный пэд по сценам ----------------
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

D = 50  # D3
chords = [
    ("flare",  [D - 12, D - 5, D, D + 3], 700),          # Dm
    ("window", [D - 12, D - 5, D + 3, D + 7], 900),      # Dm (выше)
    ("bed",    [D - 16, D - 9, D - 4, D + 2], 800),      # Bb
    ("door",   [D - 16, D - 9, D - 4, D + 2], 1000),
    ("ships",  [D - 19, D - 12, D - 7, D - 4], 700),     # Gm низко
    ("stairs", [D - 12, D - 5, D, D + 1], 1100),         # Dm + b9 (тревога)
    ("step200",[D - 14, D - 7, D - 2, D + 1], 900),      # C с напряжением
    ("wall",   [D - 14, D - 7, D - 2, D + 1], 1200),
    ("breath", [D - 12, D - 11, D - 5], 600),            # кластер
    ("top",    [D - 12, D - 11, D - 5, D + 6], 1500),
]
for name, notes, br in chords:
    s, e = sc(name)
    pad(notes, s - 0.3, e + 0.2, gain=0.055, bright=br, att=0.8, rel=1.2)

# мотив «музыкальной шкатулки» в окне и у кровати — эмоция
def pluck(f, st, gain=0.08, dec=1.6):
    n = T(dec * 2); t = tt(n)
    sig = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3.01 * f * t))
    sig *= np.exp(-t / dec * 3) * np.minimum(1, t / 0.004)
    place(music, st, stereo(sig * gain, (rng.random() - 0.5) * 0.6).astype(np.float32))
ws, we = sc("window")
motif = [74, 69, 65, 64, 65, 62]  # D5 A4 F4 E4 F4 D4
for k, m in enumerate(motif):
    pluck(midi(m), ws + 0.4 + k * 0.95, 0.07)
bs, be = sc("bed")
for k, m in enumerate([74, 69, 65, 64]):
    pluck(midi(m), bs + 0.1 + k * 0.85, 0.055)

# пульс виолончели на лестнице (ускоряется)
ss, se = sc("stairs")
t0 = ss; bpm = 76
while t0 < se:
    n = T(0.5); t = tt(n); f = midi(D - 24)
    sig = sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, 7))
    sig *= np.exp(-t * 6) * np.minimum(1, t / 0.01)
    place(music, t0, stereo(filt(sig, "low", 500) * 0.11).astype(np.float32))
    bpm = min(bpm + 3.2, 132); t0 += 60 / bpm

# ---------------- эмбиент ----------------
def bed_noise(st, en, lp, hp, gain, mod=0.0, modf=0.1, att=0.6, rel=0.8):
    n = T(en - st); x = np.stack([noise(n), noise(n)], 1)
    x = filt(filt(x, "low", lp), "high", hp)
    x /= np.abs(x).max() + 1e-9
    if mod: x *= (1 - mod + mod * (0.5 + 0.5 * np.sin(2 * np.pi * modf * tt(n) + rng.random() * 6)))[:, None]
    x *= env_ad(n, att, rel)[:, None]
    place(amb, st, (x * gain).astype(np.float32))

fs, fe = sc("flare"); ds, de = sc("door"); shs, she = sc("ships")
bed_noise(0, fe + 0.4, 9000, 1500, 0.11, att=0.2)          # дождь
bed_noise(0, fe + 0.4, 700, 60, 0.16, 0.6, 0.12, att=0.2)   # море
bed_noise(ws - .3, be + .3, 2500, 400, 0.05)                # дождь за стеклом (приглушённый)
bed_noise(bs, be, 1200, 150, 0.06, 0.8, 0.35)               # порывы ветра в комнате
bed_noise(ds - .2, de + .3, 9000, 1500, 0.12)               # дождь у двери
bed_noise(shs - .2, she + .4, 8000, 1500, 0.06)
bed_noise(shs - .2, she + .4, 600, 50, 0.17, 0.6, 0.1)      # море
bed_noise(ss, sc("top")[1], 400, 40, 0.05)                  # гул башни

# ---------------- эффекты ----------------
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

# зажигание маяка
fT = word_t(1, "загорел")
whoosh(fT - 0.9, 1.0, 0.10, 200, 6000, rev=True)
boom(fT, 0.55); cluster(fT, 2.5, 0.05)
# проходы луча (когда луч смотрит в камеру): a = t*1.1+1.2, пик при sin(a)=1
k = 0
while True:
    tb = ((np.pi / 2 + 2 * np.pi * k) - 1.2) / 1.1; k += 1
    if tb > sc("bed")[1]: break
    if tb > fT + 0.5: whoosh(tb - 0.5, 1.0, 0.035, 400, 1500)
# шаги бегом к двери (фаза t*11 → шаг на каждый пи)
t0 = np.ceil(ds * 11 / np.pi) * np.pi / 11
while t0 < de:
    step(t0, 0.10, 1200, wet=True); t0 += np.pi / 11
# скрип двери — медленный «стон» узкой полосой
n = T(1.2); tq = tt(n)
creak = filt(noise(n), "band", [600, 900]) * (0.5 + 0.5 * np.sin(2 * np.pi * (14 + 8 * tq) * tq)) * np.sin(np.pi * np.linspace(0, 1, n))
place(sfx, ds + 0.3, stereo(creak * 0.08, .4).astype(np.float32))
# гудки кораблей
horn(shs + 0.5, 3.6, 0.12); horn(shs + 3.0, 3.0, 0.08)
# сердце и шаги на лестнице
t0 = ss + 0.2; bpm = 72
while t0 < sc("step200")[0]:
    heartbeat(t0, 0.22); bpm = min(bpm + 2.6, 125); t0 += 60 / bpm
for li, ph in ((11, 7), (14, 11), (15, 11)):
    a = L[li]["start"] - 0.12; b = L[li + 1]["start"] - 0.12
    t0 = np.ceil(a * ph / np.pi) * np.pi / ph
    while t0 < b: step(t0, 0.09, 700); t0 += np.pi / ph
# ступень 200: удар и звон стекла фонаря
s2, _ = sc("step200")
boom(s2, 0.28, 90, 45, 0.8)
ring(s2 + 0.05, 2.0, 0.04, (2217, 2960, 3520))
# скрежет букв
w18 = L[18]; letters = 15
for i in range(letters):
    scratch(w18["start"] - 0.05 + i * (w18["end"] - w18["start"]) / letters, 0.11, 0.08)
# дыхание света
brs, bre = sc("breath")
n = T(bre - brs + 0.5); tq = tt(n)
br = 0.5 + 0.5 * np.sin((tq - 0.12) / 1.4 * 2 * np.pi - np.pi / 2)
breath = filt(noise(n), "band", [150, 900]) * br ** 2
place(sfx, brs, stereo(breath * 0.16).astype(np.float32))
# подъём к глазу: нарастание
eye_s, eye_e = sc("eye")
top_s, _ = sc("top")
whoosh(top_s, eye_s - top_s + 0.1, 0.10, 120, 5000, rev=True)
n = T(eye_s - top_s); tq = tt(n)
rise = np.sin(2 * np.pi * np.cumsum(110 + 330 * (tq / tq[-1]) ** 2) / SR) * (tq / tq[-1]) ** 2
place(sfx, top_s, stereo(rise * 0.05).astype(np.float32))
# глаз открывается
boom(eye_s + 0.1, 0.5, 60, 26, 2.2)
cluster(eye_s + 0.1, 3.0, 0.08)
n = T(1.0); tq = tt(n)
wet = filt(noise(n), "low", 300) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.5
place(sfx, eye_s + 0.05, stereo(wet * 0.12).astype(np.float32))
# зрачок: звенящая тишина и низкая нота на «дед»
ps, pe = sc("pupil")
ring(ps, pe - ps + 0.5, 0.035)
boom(word_t(23, "дед"), 0.35, 50, 30, 2.5)
# финальная карточка
ts_, te_ = sc("title")
boom(ts_ + 0.02, 0.6, 80, 30, 2.0)
pad([D - 12, D - 5, D + 3], ts_, te_, gain=0.05, bright=700, att=0.3, rel=1.0)

# музыка затихает к глазу (тишина перед ударом) и полностью молчит в зрачке
mute = np.ones(N)
a, b = T(eye_s - 0.15), T(eye_s + 0.1)
mute[a:b] = np.linspace(1, 0.15, b - a); mute[b:T(ts_)] = 0.15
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
