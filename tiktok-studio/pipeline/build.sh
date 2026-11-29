#!/usr/bin/env bash
# Полная сборка серии: голос → картинка → звук → финальный MP4
# использование: pipeline/build.sh mayak/ep1
set -euo pipefail
EP="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"
NAME="$(basename "$(dirname "$EP")")_$(basename "$EP")"
python3 "$HERE/tts.py" "$EP"
node "$HERE/render.js" "$EP" --workers "${WORKERS:-4}"
if [ -f "$EP/sound.py" ]; then python3 "$EP/sound.py" "$EP"; else python3 "$HERE/sound.py" "$EP"; fi
ffmpeg -v error -y -i "$EP/build/video.mp4" -i "$EP/build/mix.wav" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 19 -profile:v high -pix_fmt yuv420p -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 256k -shortest "$EP/$NAME.mp4"
echo "готово: $EP/$NAME.mp4"
