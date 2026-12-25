"""Синтез закадрового голоса и таймлайна серии.

python3 tts.py <папка серии>
  читает script.json, пишет build/voice.wav и build/timeline.json
"""
import json, os, re, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

SR = 48000
ep = sys.argv[1]
cfg = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
out = os.path.join(ep, "build"); os.makedirs(out, exist_ok=True)
voice = cfg.get("voice", "arina")
rate = str(cfg.get("rate", 94))

VOWELS = set("аеёиоуыэюяАЕЁИОУЫЭЮЯ")

def load_custom(i):
    # своя запись реплики: voice/01.wav, voice/02.mp3 ... (нумерация с 01)
    for ext in ("wav", "mp3", "m4a", "ogg", "flac"):
        f = os.path.join(ep, "voice", f"{i + 1:02d}.{ext}")
        if os.path.exists(f):
            wav = os.path.join(out, "_c.wav")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-ac", "1", "-ar", str(SR), wav], check=True)
            a, _ = sf.read(wav, dtype="float32"); os.remove(wav)
            idx = np.where(np.abs(a) > 0.01)[0]
            a = a[max(0, idx[0] - 480): idx[-1] + 2400]
            # выравнивание громкости реплики (шёпот не должен тонуть): RMS активной речи → цель
            act = a[np.abs(a) > 0.02]
            rms = np.sqrt(np.mean(act ** 2)) if len(act) else 0.1
            g = min(4.0, 0.12 / (rms + 1e-9))
            a = a * g
            pk = np.abs(a).max()
            return a / pk * 0.95 if pk > 0.95 else a
    return None

def synth(text, path):
    subprocess.run(["RHVoice-test", "-p", voice, "-q", "max", "-r", rate,
                    "-R", "24000", "-o", path], input=text.encode(), check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a, sr = sf.read(path, dtype="float32")
    if a.ndim > 1: a = a.mean(1)
    a = resample_poly(a, SR, sr).astype(np.float32)
    # обрезка тишины по краям
    env = np.abs(a) > 0.01
    idx = np.where(env)[0]
    a = a[max(0, idx[0] - 480): idx[-1] + 2400]
    return a

def word_times(text, start, dur):
    words = text.split()
    # вес слова: гласные (слоги) + небольшой бонус за длину и паузу после знаков
    w = []
    for x in words:
        v = sum(c in VOWELS for c in x)
        w.append(max(v, 1) + 0.15 * len(x) + (0.6 if re.search(r"[.,:!?]$", x) else 0))
    w = np.array(w); w = w / w.sum() * dur
    t = start; res = []
    for x, d in zip(words, w):
        res.append({"w": x, "t": round(t, 3)}); t += d
    return res

# простая обработка голоса: срез низа, лёгкая «presence», компрессия
def process(a):
    a = sosfilt(butter(2, 90, "hp", fs=SR, output="sos"), a)
    pres = sosfilt(butter(2, [2500, 6000], "bp", fs=SR, output="sos"), a)
    a = a + (0.06 if USED_CUSTOM else 0.25) * pres
    if USED_CUSTOM:  # немного тепла в низах
        a = a + 0.12 * sosfilt(butter(2, 260, "lp", fs=SR, output="sos"), a)
    # мягкий компрессор по огибающей
    env = np.sqrt(np.convolve(a * a, np.ones(960) / 960, "same")) + 1e-6
    thr = 0.08
    gain = np.where(env > thr, (thr / env) ** ((0.12 if WHOLE else 0.28) if USED_CUSTOM else 0.45), 1.0)
    a = a * gain
    return a / (np.abs(a).max() + 1e-9) * 0.89

USED_CUSTOM = False
t = cfg.get("lead_in", 0.3)
clips, lines = [], []
tmp = os.path.join(out, "_l.wav")
BLK = os.path.join(ep, "voice", "blocks.json")
WHOLE = os.path.exists(BLK)   # озвучка одним дублем (eleven_whole.py): реплики режем по таймингам букв
blk_of = {}
if WHOLE:
    for B in json.load(open(BLK)):
        meta = json.load(open(os.path.join(ep, "voice", B["meta"]), encoding="utf-8"))
        for k, i in enumerate(B["lines"]): blk_of[i] = (B, meta, k)
for i, L in enumerate(cfg["lines"]):
    if WHOLE and i in blk_of:
        B, meta, k = blk_of[i]
        if k == 0:   # начало блока: кладём весь дубль целиком
            wav = os.path.join(out, "_b.wav")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(ep, "voice", B["file"]), "-ac", "1", "-ar", str(SR), wav], check=True)
            a, _ = sf.read(wav, dtype="float32"); os.remove(wav)
            a = a / (np.abs(a).max() + 1e-9) * 0.9
            clips.append((t, a)); USED_CUSTOM = True; t0 = t
        m = meta["lines"][k]
        lines.append({**L, "i": i, "start": round(t0 + m["start"], 3), "end": round(t0 + m["end"], 3),
                      "words": [{"w": w["w"], "t": round(t0 + w["t"], 3)} for w in m["words"]]})
        if k == len(meta["lines"]) - 1: t = t0 + m["end"] + L.get("pause", 0.3)
        continue
    if L.get("silent"):  # беззвучный кадр: только пауза нужной длины, без субтитров
        d = L.get("hold", 2.5)
        lines.append({**L, "i": i, "start": round(t, 3), "end": round(t + d, 3), "words": []})
        t += d + L.get("pause", 0.2)
        continue
    a = load_custom(i)
    if a is None: a = synth(L["text"], tmp)
    else: USED_CUSTOM = True
    d = len(a) / SR
    lines.append({**L, "i": i, "start": round(t, 3), "end": round(t + d, 3),
                  "words": word_times(L["text"], t, d * 0.96)})
    clips.append((t, a))
    t += d + L.get("pause", 0.3)
total = t + cfg.get("tail", 3.0)
if os.path.exists(tmp): os.remove(tmp)

track = np.zeros(int(total * SR) + SR, np.float32)
for st, a in clips:
    s = int(st * SR); track[s:s + len(a)] += a
track = process(track)
sf.write(os.path.join(out, "voice.wav"), track, SR)

# сцены: время начала каждой сцены = начало её первой реплики
scenes = []
for L in lines:
    L.setdefault("scene", L.get("shot"))
    if not scenes or scenes[-1]["name"] != L["scene"]:
        scenes.append({"name": L["scene"], "start": L["start"]})
for a, b in zip(scenes, scenes[1:]): a["end"] = b["start"]
scenes[-1]["end"] = lines[-1]["end"] + 0.5
# финальная карточка (или финал-выбор, который тянется до конца ролика)
if cfg.get("end") == "choice":
    scenes[-1]["end"] = total
else:
    scenes.append({"name": "title", "start": scenes[-1]["end"], "end": total})

# огибающая громкости голоса, 30 к/с, 0..1 — по ней открывается рот у говорящего персонажа
_hop = SR // 30; _rms = np.sqrt(np.convolve(track.astype(np.float64) ** 2, np.ones(_hop) / _hop, "same"))[::_hop]
env = [round(float(x), 2) for x in np.clip(_rms / (np.percentile(_rms[_rms > 1e-4], 95) + 1e-9), 0, 1)] if cfg.get("env") else None
json.dump({"title": cfg["title"], "episode": cfg["episode"], "duration": round(total, 3),
           "end": cfg.get("end", "title"), "tag": cfg.get("tag"), "choice": cfg.get("choice"), "voted": cfg.get("voted"), "r3d": cfg.get("r3d"), "rule_title": cfg.get("rule_title"), "cover": cfg.get("cover"), "season": cfg.get("season"), "number": cfg.get("number"), "phone": cfg.get("phone"), "title_card": cfg.get("title_card"),
           "line_offset": cfg.get("line_offset", 0), "juicy": cfg.get("juicy"), "badge_line": cfg.get("badge_line"), "env": env,
           "lines": lines, "scenes": scenes},
          open(os.path.join(out, "timeline.json"), "w", encoding="utf-8"),
          ensure_ascii=False, indent=1)
print(f"duration {total:.2f}s, lines {len(lines)}")
if total < 65: print(f"ВНИМАНИЕ: серия {total:.1f} с — короче 65 с (TikTok платит только за ролики длиннее минуты). Добавь сюжетных реплик, озвучку не замедлять.")
for s in scenes: print(f"  {s['name']:8s} {s['start']:6.2f} – {s['end']:6.2f}")
