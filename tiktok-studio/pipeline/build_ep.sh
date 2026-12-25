# использование: build_ep.sh <папка серии> <имя>   (голос и timeline уже готовы)
set -euo pipefail
cd /home/user/Cosmetology-Website/tiktok-studio
EP=$1; NAME=$2; HERE=pipeline
node $HERE/render.js $EP --workers 4
ffmpeg -v error -y -i $EP/build/video.mp4 -filter_complex "$(python3 $HERE/post.py $(python3 -c "import json,sys;print(json.load(open(sys.argv[1]+\"/script.json\")).get(\"post\",\"camp\"))" $EP))" -c:v libx264 -preset medium -crf 14 -pix_fmt yuv420p $EP/build/video_post.mp4 && mv $EP/build/video_post.mp4 $EP/build/video.mp4
python3 $EP/sound.py $EP
node $HERE/render.js $EP --cover
cp $EP/build/cover.png $EP/${NAME}_cover.png
ffmpeg -v error -y -loop 1 -framerate 30 -t 0.1 -i $EP/build/cover.png -i $EP/build/video.mp4 -i $EP/build/mix.wav \
 -filter_complex "[0:v]format=yuv420p,setsar=1[c];[1:v]setsar=1[m];[c][m]concat=n=2:v=1:a=0[v];[2:a]adelay=100|100,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 19 -profile:v high -pix_fmt yuv420p -movflags +faststart -ar 48000 -c:a aac -b:a 256k $EP/$NAME.mp4
ffmpeg -v error -y -i $EP/$NAME.mp4 -c:v libx264 -preset slow -crf 23 -tune animation -pix_fmt yuv420p -movflags +faststart -c:a copy videos/$NAME.mp4
cp $EP/${NAME}_cover.png videos/${NAME}_cover.png
ffmpeg -hide_banner -i videos/$NAME.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
echo DONE $NAME
