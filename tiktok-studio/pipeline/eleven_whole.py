"""Озвучка серии ОДНИМ дублем (живая интонация без склеек) + тайминги букв.

python3 eleven_whole.py <папка серии> [--force]
Подряд идущие озвучиваемые реплики собираются в блоки (беззвучные кадры и "block_break" разрывают блок).
Каждый блок → voice/block_NN.mp3 + voice/block_NN.json (границы реплик и слов в секундах).
tts.py, увидев voice/blocks.json, собирает голос из блоков вместо пофразовых файлов.
Ключ подставляет сетевой прокси среды (xi-api-key), в коде его нет.
"""
import base64, json, os, re, sys, urllib.request, urllib.error

ep = sys.argv[1]; FORCE = "--force" in sys.argv
cfg = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
el = cfg.get("eleven", {})
VOICE, MODEL = el["voice_id"], el.get("model", "eleven_multilingual_v2")
out = os.path.join(ep, "voice"); os.makedirs(out, exist_ok=True)
clean = lambda x: re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", x)).strip()

blocks, cur = [], []
for i, L in enumerate(cfg["lines"]):
    if L.get("silent"):
        if cur: blocks.append(cur); cur = []
        continue
    if cur and (L.get("block_break") or L.get("voice") != cfg["lines"][cur[-1]].get("voice")): blocks.append(cur); cur = []   # смена голоса — новый блок
    cur.append(i)
if cur: blocks.append(cur)

def say(i):
    x = cfg["lines"][i].get("say") or cfg["lines"][i]["text"]
    for w, acc in cfg.get("stress", {}).items():  # словарь ударений (знак ударения после гласной)
        x = re.sub(r"(?<![\w\u0301])" + re.escape(w) + r"(?![\w\u0301])", lambda m: (acc[0].upper() + acc[1:]) if m.group(0)[0].isupper() else acc, x, flags=re.IGNORECASE)
    return clean(x)
manifest = []
for b, idx in enumerate(blocks):
    parts = [say(i) for i in idx]; text = " ".join(parts)
    mp3 = os.path.join(out, f"block_{b + 1:02d}.mp3"); js = os.path.join(out, f"block_{b + 1:02d}.json")
    if not (os.path.exists(mp3) and os.path.exists(js)) or FORCE:
        who = cfg["lines"][idx[0]].get("voice"); vc = dict(el, **cfg.get("voices", {}).get(who, {})) if who else el
        vs = {"stability": vc.get("stability", 0.4), "similarity_boost": vc.get("similarity", 0.8),
              "style": vc.get("style", 0.3), "use_speaker_boost": True, "speed": vc.get("speed", 1.0)}
        payload = {"text": text, "model_id": MODEL, "voice_settings": vs}
        if b > 0: payload["previous_text"] = " ".join(say(i) for i in blocks[b - 1])[-400:]
        if b + 1 < len(blocks): payload["next_text"] = " ".join(say(i) for i in blocks[b + 1])[:400]
        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/text-to-speech/{vc.get('voice_id', VOICE)}/with-timestamps?output_format=mp3_44100_128",
            data=json.dumps(payload).encode(), headers={"xi-api-key": "proxy-injected", "Content-Type": "application/json"})
        try:
            d = json.load(urllib.request.urlopen(req, timeout=300))
        except urllib.error.HTTPError as e:
            sys.exit(f"ElevenLabs {e.code}: {e.read().decode(errors='replace')[:400]}")
        open(mp3, "wb").write(base64.b64decode(d["audio_base64"]))
        al = d["alignment"]; chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
        assert "".join(chars) == text, "выравнивание не совпало с текстом"
        lines, pos = [], 0
        for i, p in zip(idx, parts):
            a, z = pos, pos + len(p)
            words, k = [], a
            orig = clean(cfg["lines"][i]["text"]).split()   # субтитры — по исходному тексту, без знаков ударения
            for k, m in enumerate(re.finditer(r"\S+", p)):
                words.append({"w": orig[k] if k < len(orig) else m.group().replace("\u0301", ""), "t": round(st[a + m.start()], 3)})
            last = max(j for j in range(a, z) if chars[j].strip())
            lines.append({"i": i, "start": round(st[a], 3), "end": round(en[last], 3), "words": words})
            pos = z + 1
        json.dump({"text": text, "lines": lines}, open(js, "w"), ensure_ascii=False, indent=1)
        print(f"блок {b + 1}: {len(text)} симв., {lines[-1]['end']:.1f} с")
    manifest.append({"file": os.path.basename(mp3), "meta": os.path.basename(js), "lines": idx})
json.dump(manifest, open(os.path.join(out, "blocks.json"), "w"), indent=1)
