"""Проверка озвучки распознаванием (ElevenLabs Scribe): лишние/пропущенные/искажённые слова по блокам.

python3 voice_check.py <папка серии>
Сравнивает текст, распознанный из voice/block_NN.mp3, с тем, что отправлялось на озвучку.
"""
import difflib, json, os, re, subprocess, sys
ep = sys.argv[1]; vd = os.path.join(ep, "voice")
norm = lambda s: re.sub(r"[^а-яa-z0-9 ]", " ", s.lower().replace("\u0301", "").replace("ё", "е")).split()
bad = 0
for m in json.load(open(os.path.join(vd, "blocks.json"))):
    meta = json.load(open(os.path.join(vd, m["meta"]), encoding="utf-8"))
    r = subprocess.run(["curl", "-s", "-X", "POST", "https://api.elevenlabs.io/v1/speech-to-text", "-H", "xi-api-key: proxy-injected",
                        "-F", "model_id=scribe_v1", "-F", "language_code=rus", "-F", "tag_audio_events=true",
                        "-F", f"file=@{os.path.join(vd, m['file'])}"], capture_output=True, text=True)
    heard = json.loads(r.stdout)["text"]
    a, b = norm(meta["text"]), norm(heard.replace("тэ", "т"))
    ops = [o for o in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if o[0] != "equal"]
    nums = {"70": "семьдесят", "300": "трехстах"}
    ops = [o for o in ops if not (o[0] == "replace" and " ".join(nums.get(w, w) for w in b[o[3]:o[4]]) == " ".join(a[o[1]:o[2]]))]
    print(f"{m['file']}: {'OK' if not ops else str(len(ops)) + ' расхожд.'}")
    for t, i1, i2, j1, j2 in ops:
        print(f"   {t}: текст «{' '.join(a[i1:i2])}» → слышно «{' '.join(b[j1:j2])}»")
    bad += len(ops)
    if "--full" in sys.argv: print("   ", heard)
print("ИТОГО расхождений:", bad)
