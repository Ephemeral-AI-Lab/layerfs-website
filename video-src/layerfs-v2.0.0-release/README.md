# LayerFS 2.0 release video: source

> The site now serves a later cut of the film (2026-12-12, 960 × 544, a new layout and end
> card), which was not built from this folder. This folder is the source of the first cut
> (2026-12-11, 1080p), which `public/video/layerfs-v2.0.0-release.mp4` held before.

The source of the first `public/video/layerfs-v2.0.0-release.mp4` (2:16, flat 2D in the style of the 1.0
release video), made in code with the [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)
library: Canvas 2D scenes rendered headless in Chrome, a synthesized score and foley, and Kokoro
narration. Nothing here is part of the site build.

```
src/            the picture: main.js (acts, timing, transitions), acts/*.js (one file per scene),
                hud.js (captions, burned-in subtitles), art.js / kit.js / chapter.js (drawing)
audio/          compose.py (score), foley.py (sound effects from the scene events), mix.py (master)
vo/             narration.json (lines, voices, timing) and the recorded takes in vo/wav/
tools/          srt.py (subtitles_en.srt and src/subs.js), camspeed.mjs
assets/, fonts/ provider marks (Simple Icons, Lima) and the site's fonts
build.sh        the whole pipeline
VO-SCRIPT.md    the narration with its timings; SCRIPT-FLAT.md the first script; BENCH-DATA.md
                where the benchmark card's numbers come from
CREDITS         credits and licences
```

## Build

Needs Node, ffmpeg, Python, Google Chrome and a lemo-opuscar checkout with its Python environment
(`sh setup.sh deps voice music` in the library).

```
LIB=~/lemo-opuscar sh video-src/layerfs-v2.0.0-release/build.sh
```

This writes `layerfs-2.0-release-flat.mp4` and `subtitles_en.srt` here (about 90 s on an M-series
Mac). The build reuses the takes in `vo/wav/`; it does not re-record the narration. For the site
the film is re-encoded two-pass to stay under the 25 MiB Workers asset limit
(`public/video/`, see `src/components/main/hero/VideoDialog.astro`):

```
ffmpeg -i layerfs-2.0-release-flat.mp4 -c:v libx264 -preset slow -b:v 1250k -pass 1 -an -f mp4 /dev/null
ffmpeg -i layerfs-2.0-release-flat.mp4 -c:v libx264 -preset slow -b:v 1250k -pass 2 -profile:v high \
  -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart layerfs-v2.0.0-release.mp4
```
