"""Озвучка серии ОДНИМ дублем (живая интонация без склеек) + тайминги букв.

python3 eleven_whole.py <папка серии> [--force]
Подряд идущие озвучиваемые реплики собираются в блоки (беззвучные кадры и "block_break" разрывают блок).
Каждый блок → voice/block_NN.mp3 + voice/block_NN.json (границы реплик и слов в секундах).
tts.py, увидев voice/blocks.json, собирает голос из блоков вместо пофразовых файлов.
Ключ подставляет сетевой прокси среды (xi-api-key), в коде его нет.
"""
import base64, json, os, re, sys, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import accent

ep = sys.argv[1]; FORCE = "--force" in sys.argv
cfg = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
el = cfg.get("eleven", {})
VOICE, MODEL = el["voice_id"], el.get("model", "eleven_multilingual_v2")
out = os.path.join(ep, "voice"); os.makedirs(out, exist_ok=True)
clean = lambda x: re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", x)).strip()

# ударения и чистка знаков — accent.py (RUAccent + stress_fix), результат в поле "say" реплик
if "--accent" in sys.argv or any("say" not in L for L in cfg["lines"] if not L.get("silent")):
    accent.prepare(ep); cfg = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))

blocks, cur = [], []
for i, L in enumerate(cfg["lines"]):
    if L.get("silent"):
        if cur: blocks.append(cur); cur = []
        continue
    if cur and (L.get("block_break") or L.get("voice") != cfg["lines"][cur[-1]].get("voice")): blocks.append(cur); cur = []   # смена голоса — новый блок
    cur.append(i)
if cur: blocks.append(cur)

def retime(mp3, tempo, max_pause):
    """Живой темп: длинные паузы (> max_pause) укорачиваются, затем atempo без смены высоты.
    Возвращает функцию пересчёта времени исходного аудио во время нового. Исходник — *_raw.mp3."""
    import subprocess, numpy as np, soundfile as sf
    raw = mp3.replace(".mp3", "_raw.mp3"); os.replace(mp3, raw); wav = mp3 + ".wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-ac", "1", "-ar", "44100", wav], check=True)
    a, sr = sf.read(wav, dtype="float32"); hop = sr // 100
    rms = np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, "same"))[::hop]; quiet = rms < 10 ** (-42 / 20) * max(1e-6, np.percentile(rms, 99))
    cuts, i = [], 0   # [начало, конец) вырезаемых кусков, сек
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if max_pause and (j - i) / 100 > max_pause and i > 0 and j < len(quiet):
                keep = max_pause / 2; cuts.append(((i / 100) + keep, (j / 100) - keep))
            i = j
        else: i += 1
    parts, pos = [], 0
    for c0, c1 in cuts: parts.append(a[int(pos * sr):int(c0 * sr)]); pos = c1
    parts.append(a[int(pos * sr):]); sf.write(wav, np.concatenate(parts), sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", f"atempo={tempo}", "-c:a", "libmp3lame", "-b:a", "128k", mp3], check=True); os.remove(wav)
    def tmap(t):
        rem = sum(min(c1, max(t, c0)) - c0 for c0, c1 in cuts if t > c0)
        return round((t - rem) / tempo, 3)
    if cuts: print(f"  паузы: укорочено {len(cuts)} шт., −{sum(c1 - c0 for c0, c1 in cuts):.1f} с; темп ×{tempo}")
    return tmap

def say(i):
    L = cfg["lines"][i]; emo = L.get("emo") if MODEL == "eleven_v3" else None
    return (f"[{emo}] " if emo else "") + clean(L["say"])
manifest = []
for b, idx in enumerate(blocks):
    parts = [say(i) for i in idx]; text = " ".join(parts)
    mp3 = os.path.join(out, f"block_{b + 1:02d}.mp3"); js = os.path.join(out, f"block_{b + 1:02d}.json")
    if not (os.path.exists(mp3) and os.path.exists(js)) or FORCE:
        who = cfg["lines"][idx[0]].get("voice"); vc = dict(el, **cfg.get("voices", {}).get(who, {})) if who else el
        stab = vc.get("stability", 0.5)
        if MODEL == "eleven_v3": stab = min((0.0, 0.5, 1.0), key=lambda v: abs(v - stab))   # v3 принимает только 0 / 0.5 / 1
        vs = {"stability": stab, "similarity_boost": vc.get("similarity", 0.8),
              "style": vc.get("style", 0.3), "use_speaker_boost": True, "speed": vc.get("speed", 1.0)}
        payload = {"text": text, "model_id": MODEL, "voice_settings": vs}
        if b > 0 and MODEL != "eleven_v3": payload["previous_text"] = " ".join(say(i) for i in blocks[b - 1])[-400:]
        if b + 1 < len(blocks) and MODEL != "eleven_v3": payload["next_text"] = " ".join(say(i) for i in blocks[b + 1])[:400]
        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/text-to-speech/{vc.get('voice_id', VOICE)}/with-timestamps?output_format=mp3_44100_128",
            data=json.dumps(payload).encode(), headers={"xi-api-key": "proxy-injected", "Content-Type": "application/json"})
        try:
            d = json.load(urllib.request.urlopen(req, timeout=300))
        except urllib.error.HTTPError as e:
            sys.exit(f"ElevenLabs {e.code}: {e.read().decode(errors='replace')[:400]}")
        open(mp3, "wb").write(base64.b64decode(d["audio_base64"]))
        al = d["alignment"]; chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
        if el.get("tempo", 1.0) != 1.0 or el.get("max_pause"):
            tmap = retime(mp3, el.get("tempo", 1.0), el.get("max_pause"))
            st, en = [tmap(x) for x in st], [tmap(x) for x in en]
        assert "".join(chars) == text, "выравнивание не совпало с текстом"
        if any(cfg["lines"][i].get("emo") for i in idx): print("  теги:", [cfg["lines"][i].get("emo") for i in idx])
        lines, pos = [], 0
        for i, p in zip(idx, parts):
            a, z = pos, pos + len(p)
            tg = re.match(r"^(\[[^\]]*\]\s*)+", p); a += len(tg.group()) if tg else 0; p = p[len(tg.group()):] if tg else p   # тег эмоции — не слово
            words, k = [], a
            orig = accent.tokens(cfg["lines"][i]["text"])   # субтитры — по исходному тексту (тире приклеено к слову)
            for k, m in enumerate(re.finditer(r"\S+", p)):
                words.append({"w": orig[k] if k < len(orig) else m.group().replace("\u0301", ""), "t": round(st[a + m.start()], 3)})
            last = max(j for j in range(a, z) if chars[j].strip())
            lines.append({"i": i, "start": round(st[a], 3), "end": round(en[last], 3), "words": words})
            pos = z + 1
        json.dump({"text": text, "lines": lines}, open(js, "w"), ensure_ascii=False, indent=1)
        print(f"блок {b + 1}: {len(text)} симв., {lines[-1]['end']:.1f} с")
    manifest.append({"file": os.path.basename(mp3), "meta": os.path.basename(js), "lines": idx})
json.dump(manifest, open(os.path.join(out, "blocks.json"), "w"), indent=1)
