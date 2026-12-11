#!/bin/sh
# LayerFS 2.0 release film, flat 2D (1.0 style): picture (30 fps) + synthesized score and foley + master.
# Run from anywhere: sh build.sh   (LIB defaults to ~/lemo-opuscar; Chrome is used for the headless renders)
set -e
LIB=${LIB:-$HOME/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
export PLAYWRIGHT_CHROME=${PLAYWRIGHT_CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
FPS=30
mkdir -p "$HERE/out" "$HERE/music"
cd "$LIB"
python3 "$HERE/tools/srt.py" "$HERE/subtitles_en.srt"   # also writes src/subs.js, burned into the picture
node core/render/events.mjs "$HERE" --out "$HERE/out/events.json"
node "$HERE/tools/camspeed.mjs" "$HERE/out/camspeed.json"
"$PY" -I "$HERE/audio/compose.py"
"$PY" -I "$HERE/audio/foley.py" "$HERE/out/events.json" "$HERE/out/camspeed.json" "$HERE/music/harmony.json" "$HERE/out/sfx.wav"
VOICE="$HERE/vo/narration.json" "$PY" -I "$HERE/audio/mix.py" "$HERE/music/score.wav" "$HERE/out/sfx.wav" "$HERE/out/mix.wav"
node core/render/video.mjs "$HERE" --fps $FPS --workers ${WORKERS:-6} --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/layerfs-2.0-release-flat.mp4" $FPS 0
echo "done: $HERE/layerfs-2.0-release-flat.mp4"
