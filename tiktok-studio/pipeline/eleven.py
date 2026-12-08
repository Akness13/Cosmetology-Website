"""Озвучка серии через ElevenLabs: каждая реплика → voice/NN.mp3 (лучший из нескольких дублей).

python3 eleven.py <папка серии> [--takes 2] [--only 3,7] [--force]
Ключ подставляет сетевой прокси среды (заголовок xi-api-key), в коде его нет.
Настройки голоса берутся из script.json → "eleven": {"voice_id", "model", "stability"}.
Текст для озвучки — поле "say" реплики (с эмоциональными пометками [whispers] и т.п.),
иначе "text". Субтитры всегда строятся по "text".
"""
import json, os, re, subprocess, sys, urllib.request, urllib.error

ep = sys.argv[1]
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
TAKES = int(arg("--takes", 2))
ONLY = {int(x) for x in arg("--only", "").split(",") if x}
FORCE = "--force" in sys.argv

cfg = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
el = cfg.get("eleven", {})
VOICE = el.get("voice_id", "EXAVITQu4vr4xnSDxMaL")
MODEL = el.get("model", "eleven_v3")
STAB = el.get("stability", 0.5)
KEY = os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")  # прокси заменяет значение
out = os.path.join(ep, "voice"); os.makedirs(out, exist_ok=True)
tmpd = os.path.join(ep, "build", "takes"); os.makedirs(tmpd, exist_ok=True)

V2 = not MODEL.startswith("eleven_v3")
def clean(x):  # v2 не понимает [пометки] — убираем, интонацию задаёт пунктуация
    return re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", x)).strip()
def tts(text, path, voice=None, prev="", nxt=""):
    vs = {"stability": STAB}
    if V2:
        text = clean(text)
        vs.update({"similarity_boost": el.get("similarity", 0.8), "style": el.get("style", 0.15),
                   "use_speaker_boost": True, "speed": el.get("speed", 0.95)})
    payload = {"text": text, "model_id": MODEL, "voice_settings": vs}
    if V2:
        if prev: payload["previous_text"] = clean(prev)
        if nxt: payload["next_text"] = clean(nxt)
    body = json.dumps(payload).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice or VOICE}?output_format=mp3_44100_128",
        data=body, headers={"xi-api-key": KEY, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r, open(path, "wb") as f:
            f.write(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs {e.code}: {e.read().decode(errors='replace')[:400]}")

def speech_dur(path):
    # длительность без тишины по краям
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_threshold=-45dB:stop_duration=0.4",
                        "-ac", "1", "-ar", "44100", "-f", "wav", "-"], capture_output=True)
    return max(0.0, (len(r.stdout) - 44) / (44100 * 2 * 1))  # s16 mono по умолчанию для mp3 моно

for i, L in enumerate(cfg["lines"]):
    if ONLY and i not in ONLY: continue
    if L.get("silent"): continue  # беззвучный кадр (SMS, надпись)
    dst = os.path.join(out, f"{i + 1:02d}.mp3")
    if os.path.exists(dst) and not FORCE: continue
    say = L.get("say", L["text"])
    for w, acc in cfg.get("stress", {}).items():  # словарь ударений: знак ударения после гласной
        say = re.sub(r"(?<![\w\u0301])" + re.escape(w) + r"(?![\w\u0301])", lambda m: (acc[0].upper() + acc[1:]) if m.group(0)[0].isupper() else acc, say, flags=re.IGNORECASE)
    chars = len(L["text"])
    takes = []
    for k in range(TAKES):
        p = os.path.join(tmpd, f"{i + 1:02d}_{k}.mp3")
        lines = cfg["lines"]; vid = L.get("voice_id")
        same = lambda j: 0 <= j < len(lines) and lines[j].get("voice_id") == vid
        prev = lines[i - 1].get("say", lines[i - 1]["text"]) if same(i - 1) else ""
        nxt = lines[i + 1].get("say", lines[i + 1]["text"]) if same(i + 1) else ""
        tts(say, p, vid, prev, nxt)
        d = speech_dur(p)
        takes.append((p, d))
    # ожидаемая длительность: ~11 символов/с для медленного повествования, минимум 0.6 с
    exp = max(0.6, chars / 11.0)
    # отбрасываем подозрительные (обрыв или «прочитанные вслух» пометки): вне 0.5–2.2 от ожидания
    ok = [t for t in takes if 0.5 * exp <= t[1] <= 2.2 * exp] or takes
    best = min(ok, key=lambda t: abs(t[1] - exp * 1.15))
    os.replace(best[0], dst)
    print(f"{i + 1:02d} {L['text'][:40]:40s} дубли {[round(t[1], 2) for t in takes]} → {best[1]:.2f}s")
