"""Вырезать слова/реплики из готовой озвучки (eleven_whole) без переозвучки.

python3 cut_voice.py <ep> <line>:<w0>:<w1> [...]
  line — индекс реплики в script.json, w0..w1 — диапазон слов (w1 не включ.,
  пусто = до конца реплики). Если вырезана вся реплика — она удаляется из
  script.json. Аудио режется от начала слова w0 до начала следующего
  оставшегося слова, с короткими кроссфейдами. Оригиналы блоков не трогаются:
  пишутся block_XX_cut.wav / block_XX_cut.json, blocks.json перенаправляется.
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf

ep = sys.argv[1]
SR = 44100
V = os.path.join(ep, "voice")
cfg = json.load(open(os.path.join(ep, "script.json"), encoding="utf-8"))
blocks = json.load(open(os.path.join(V, "blocks.json")))
cuts = {}
for a in sys.argv[2:]:
    li, w0, w1 = a.split(":")
    cuts.setdefault(int(li), []).append((int(w0), int(w1) if w1 else None))

drop = set()
for B in blocks:
    if not any(i in cuts for i in B["lines"]): continue
    meta = json.load(open(os.path.join(V, B["meta"]), encoding="utf-8"))
    # плоский список слов блока: (line_k, word_j, t)
    flat = [(k, j, w["t"]) for k, L in enumerate(meta["lines"]) for j, w in enumerate(L["words"])]
    kill = set()
    for k, i in enumerate(B["lines"]):
        for w0, w1 in cuts.get(i, []):
            n = len(meta["lines"][k]["words"])
            for j in range(w0, n if w1 is None else w1): kill.add((k, j))
    # интервалы аудио к вырезке: от первого убитого слова до следующего живого
    spans, cur = [], None
    for idx, (k, j, t) in enumerate(flat):
        if (k, j) in kill:
            if cur is None: cur = t
        elif cur is not None:
            spans.append((cur, t)); cur = None
    if cur is not None: spans.append((cur, None))
    assert "_cut" not in B["file"], "блок уже резан — начните с оригинала"
    src = os.path.join(V, B["file"])
    tmp = os.path.join(V, "_t.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", str(SR), tmp], check=True)
    a, _ = sf.read(tmp, dtype="float32"); os.remove(tmp)
    fade = int(0.012 * SR)
    pieces, last = [], 0.0
    for s, e in spans:
        s2 = max(last, s - 0.03)   # чуть раньше начала слова — убрать вдох
        pieces.append((last, s2)); last = len(a) / SR if e is None else e - 0.03
    pieces.append((last, len(a) / SR))
    out = []
    for p, q in pieces:
        seg = a[int(p * SR): int(q * SR)].copy()
        if len(seg) > 2 * fade:
            seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        out.append(seg)
    a2 = np.concatenate(out)
    def remap(t):
        acc = 0.0
        for p, q in pieces:
            if t < q: return acc + max(0.0, t - p)
            acc += q - p
        return acc
    new_lines, new_idx = [], []
    for k, (i, L) in enumerate(zip(B["lines"], meta["lines"])):
        words = [dict(w, t=round(remap(w["t"]), 3)) for j, w in enumerate(L["words"]) if (k, j) not in kill]
        if not words: drop.add(i); continue
        lastw = [w for j, w in enumerate(L["words"]) if (k, j) not in kill][-1]
        end = remap(L["end"]) if (k, len(L["words"]) - 1) not in kill else remap(lastw["t"]) + 0.6
        new_lines.append({**L, "words": words, "start": words[0]["t"], "end": round(end, 3)})
        new_idx.append(i)
        if i in cuts:  # текст реплики = оставшиеся слова
            cfg["lines"][i]["text"] = " ".join(w["w"] for w in words)
            cfg["lines"][i].pop("say", None)
    base = B["meta"].replace("_cut", "").replace(".json", "")
    sf.write(os.path.join(V, base + "_cut.wav"), a2, SR)
    json.dump({**meta, "lines": new_lines}, open(os.path.join(V, base + "_cut.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    B["file"], B["meta"], B["lines"] = base + "_cut.wav", base + "_cut.json", new_idx
    print(f"{base}: -{len(a)/SR - len(a2)/SR:.2f} с")

# удалить пустые реплики и перенумеровать
keep = [i for i in range(len(cfg["lines"])) if i not in drop]
remap_i = {o: n for n, o in enumerate(keep)}
cfg["lines"] = [cfg["lines"][i] for i in keep]
for B in blocks: B["lines"] = [remap_i[i] for i in B["lines"]]
json.dump(blocks, open(os.path.join(V, "blocks.json"), "w"), indent=1)
json.dump(cfg, open(os.path.join(ep, "script.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("удалены реплики:", sorted(drop))
