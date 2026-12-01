"""Полная версия сезона для YouTube: все серии подряд в горизонтальном 16:9.

python3 compile.py <папка сериала> [выходной файл]
Из каждой серии вырезается то, что мешает смотреть подряд: кадры-обложки в начале,
экраны «Вы выбрали», голосование в конце и промежуточные титры. Между сериями — титр «Серия N».
"""
import glob, json, os, subprocess, sys

series = sys.argv[1].rstrip("/")
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(series, os.path.basename(series) + "_season1_16x9.mp4")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
work = os.path.join(series, "_compile"); os.makedirs(work, exist_ok=True)

def probe_frames(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0",
                        "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", path], capture_output=True, text=True)
    return int(r.stdout.strip())

eps = sorted(glob.glob(os.path.join(series, "ep*")), key=lambda p: int(os.path.basename(p)[2:]))
title = None; parts = []
for n, ep in enumerate(eps, 1):
    name = f"{os.path.basename(series)}_{os.path.basename(ep)}"
    src = os.path.join(ep, name + ".mp4")
    if not os.path.exists(src):
        print("нет видео:", src); continue
    tl = json.load(open(os.path.join(ep, "build", "timeline.json"), encoding="utf-8"))
    title = tl["title"]
    off = max(0, probe_frames(src) - round(tl["duration"] * 30)) / 30  # кадры-обложки в начале
    sc = {s["name"]: s for s in tl["scenes"]}
    a = sc["voted"]["end"] if "voted" in sc else 0.0
    if "choice" in sc: b = sc["choice"]["start"] + 0.3
    elif "title" in sc and n < len(eps): b = sc["title"]["start"] + 0.2
    else: b = tl["duration"]
    a += off; b += off
    seg = os.path.join(work, f"seg{n}.mp4")
    vf = ("split[o][g];[g]scale=1920:-2,crop=1920:1080,gblur=sigma=40,eq=brightness=-0.25[bg];"
          "[o]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0,fade=t=in:st=0:d=0.3,"
          f"fade=t=out:st={b - a - 0.4:.3f}:d=0.4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", src,
                    "-vf", vf, "-af", f"afade=t=in:st=0:d=0.2,afade=t=out:st={b - a - 0.4:.3f}:d=0.4",
                    "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", seg], check=True)
    if n > 1:  # титр между сериями
        card = os.path.join(work, f"card{n}.mp4")
        label = "ФИНАЛ" if tl.get("end") == "final" else f"СЕРИЯ {n}"
        vf = (f"drawtext=fontfile={FONT}:text='{label}':fontcolor=0xf0d9a8:fontsize=110:x=(w-tw)/2:y=(h-th)/2-30,"
              f"drawtext=fontfile={FONT}:text='{title}':fontcolor=0xc9a25f:fontsize=40:x=(w-tw)/2:y=(h/2)+80,"
              "fade=t=in:st=0:d=0.3,fade=t=out:st=1.7:d=0.3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=1920x1080:r=30:d=2",
                        "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", "2", "-vf", vf,
                        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "192k", card], check=True)
        parts.append(card)
    parts.append(seg)
    print(f"серия {n}: {a:.2f}–{b:.2f} с (обложка {off:.3f} с)")

lst = os.path.join(work, "list.txt")
open(lst, "w").write("\n".join(f"file '{os.path.abspath(p)}'" for p in parts))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", out], check=True)
print("готово:", out)
