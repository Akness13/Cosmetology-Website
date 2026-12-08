#!/usr/bin/env bash
# Полная сборка серии: голос → картинка → звук → финальный MP4
# использование: pipeline/build.sh mayak/ep1
set -euo pipefail
EP="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"
NAME="$(basename "$(dirname "$EP")")_$(basename "$EP")"
python3 "$HERE/tts.py" "$EP"
node "$HERE/render.js" "$EP" --workers "${WORKERS:-4}"
POST=$(python3 -c "import json; print(json.load(open('$EP/script.json')).get('post',''))")
if [ -n "$POST" ]; then  # кинопостобработка: свечение, цвет, зерно
  ffmpeg -v error -y -i "$EP/build/video.mp4" -filter_complex "$(python3 "$HERE/post.py" "$POST")" -c:v libx264 -preset medium -crf 14 -pix_fmt yuv420p "$EP/build/video_post.mp4"
  mv "$EP/build/video_post.mp4" "$EP/build/video.mp4"
fi
if [ -f "$EP/sound.py" ]; then python3 "$EP/sound.py" "$EP"; else python3 "$HERE/sound.py" "$EP"; fi
if python3 -c "import json,sys; sys.exit(0 if 'cover' in json.load(open('$EP/script.json')) else 1)"; then
  # обложка: отдельный PNG + первые 2 кадра видео (зритель не замечает, в TikTok выбирается обложкой)
  node "$HERE/render.js" "$EP" --cover
  cp "$EP/build/cover.png" "$EP/${NAME}_cover.png"
  ffmpeg -v error -y -loop 1 -framerate 30 -t 0.1 -i "$EP/build/cover.png" -i "$EP/build/video.mp4" -i "$EP/build/mix.wav" \
    -filter_complex "[0:v]format=yuv420p,setsar=1[c];[1:v]setsar=1[m];[c][m]concat=n=2:v=1:a=0[v];[2:a]adelay=100|100,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
    -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 19 -profile:v high -pix_fmt yuv420p -movflags +faststart \
    -ar 48000 -c:a aac -b:a 256k "$EP/$NAME.mp4"
else
ffmpeg -v error -y -i "$EP/build/video.mp4" -i "$EP/build/mix.wav" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 19 -profile:v high -pix_fmt yuv420p -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 256k -shortest "$EP/$NAME.mp4"
fi
echo "готово: $EP/$NAME.mp4"
