"""Готовит текст для озвучки: ударения по смыслу (RUAccent) + чистка знаков, которые модель «читает».

python3 accent.py <папка серии> [--show]
Для каждой озвучиваемой реплики пишет в script.json поле "say":
  * ударение — знак U+0301 после ударной гласной (eleven_v3 его слушается, проверено замерами);
    у односложных слов и слов с «ё» знак не ставится;
  * омографы (замок/замок, все/всё) RUAccent решает по контексту фразы;
  * правки поверх модели — словарь "stress_fix" в script.json: {"слово": "сло́во"}
    (ключ — слово без ударения в нижнем регистре; значение без знака = «не ставить ударение»);
  * тире → запятая, кавычки «» "" убираются, многоточие → три точки:
    тире модель озвучивала звуком («же»), кавычки и знак ударения рядом с ними давали запинки.
Количество слов в "say" совпадает с субтитрами (tokens()), по нему eleven_whole.py раскладывает тайминги.
"""
import json, os, re, sys

VOW = "аеёиоуыэюяАЕЁИОУЫЭЮЯ"
PUNCT_ONLY = re.compile(r"^[—–\-…,.!?:;«»\"„“”]+$")
ACC = "\u0301"


def tokens(text):
    """Слова субтитров: отдельно стоящие знаки (тире) приклеиваются к соседнему слову."""
    raw = re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", text)).strip().split()
    out = []
    for t in raw:
        if PUNCT_ONLY.match(t) and out: out[-1] += " " + t
        else: out.append(t)
    if len(out) > 1 and PUNCT_ONLY.match(out[0]): out[1] = out[0] + " " + out[1]; out.pop(0)
    return out


def clean_token(t):
    """Одно слово субтитров → слово для озвучки (без пробелов внутри)."""
    t = t.replace("…", "...")
    lead_dash = bool(re.match(r"^[—–]\s", t))
    t = re.sub(r"^[—–]\s*", "", t)
    trail = re.search(r"\s[—–]$", t) is not None
    t = re.sub(r"\s*[—–]$", "", t)
    t = re.sub(r"[«»\"„“”]", "", t)
    if trail and not re.search(r"[,.!?:;]$", t): t += ","
    t = t.replace(" ", "")
    return t or ","


def strip_acc(w): return w.replace(ACC, "")


def nvow(w): return sum(c in VOW for c in w)


def plus_to_acute(w):
    return re.sub(r"\+([" + VOW + "])", lambda m: m.group(1) + ACC, w)


_ra = None
WARN = []
def ra():
    global _ra
    if _ra is None:
        from ruaccent import RUAccent
        _ra = RUAccent(); _ra.load(omograph_model_size="turbo3.1", use_dictionary=True, tiny_mode=False)
    return _ra


def accent_words(words, fixes, minimal=False):
    """words — уже очищенные слова одной реплики; возвращает их же с ударениями."""
    text = " ".join(words)
    out = ra().process_all(text).split()
    if len(out) != len(words):   # модель поменяла разбиение — размечаем по словам без контекста
        out = [ra().process_all(w) for w in words]
    res = []
    for src, acc in zip(words, out):
        a = plus_to_acute(acc)
        core = re.sub(r"[^\w\u0301-]", "", src).lower()
        if core in fixes:
            fx = fixes[core]
            m = re.match(r"^(\W*)(.*?)(\W*)$", src)
            fx = (fx[0].upper() + fx[1:]) if m.group(2)[:1].isupper() else fx
            res.append(m.group(1) + fx + m.group(3)); continue
        plain = strip_acc(a)
        # модель иногда меняет е→ё («все»→«всё», «теплом»→«тёплом»): буквы оставляем авторские,
        # ударение — где поставила модель, и выводим предупреждение — такие слова проверяются вручную
        if plain != src and len(plain) == len(src) and plain.lower().replace("ё", "е") == src.lower().replace("ё", "е"):
            k, b2 = 0, ""
            for ch in a:
                if ch == ACC: b2 += ch
                else: b2 += src[k]; k += 1
            WARN.append(f"{src} → модель: {plain}, взято: {b2}")
            a = b2
        if nvow(strip_acc(a)) < 2 or "ё" in a.lower(): a = strip_acc(a)
        # minimal: знак на каждом слове заставлял модель читать по слогам — оставляем только омографы (за́мок/замо́к)
        if minimal and core not in ra().omographs: a = strip_acc(a)
        res.append(a)
    return res


def phrase_fix(s):
    """Ударения, которые падают не на само слово: «не́ было», «не́ был», «не́ были» (но «не была́»)."""
    return re.sub(r"\b([Нн])е(\s+)бы\u0301?л(о|и)?\b", lambda m: m.group(1) + "е\u0301" + m.group(2) + "был" + (m.group(3) or ""), s)


def prepare(ep, show=False):
    path = os.path.join(ep, "script.json")
    cfg = json.load(open(path, encoding="utf-8"))
    fixes = {k.lower(): v for k, v in cfg.get("stress_fix", {}).items()}
    for L in cfg["lines"]:
        if L.get("silent") or not L.get("text"): continue
        toks = tokens(L["text"])
        words = [clean_token(t) for t in toks]
        say = accent_words(words, fixes, cfg.get("accent_mode") == "minimal")
        assert len(say) == len(toks)
        L["say"] = phrase_fix(" ".join(say))
        if show: print(L["say"])
    for w in WARN: print("  ! ё:", w)
    WARN.clear()
    json.dump(cfg, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    prepare(sys.argv[1], "--show" in sys.argv)
