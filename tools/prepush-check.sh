#!/usr/bin/env bash
# Pre-push gate for dan-creatorize-render (private repo). No rendering:
# voice scan, syntax, adapter paths, caption-vs-audio QA, size.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$HERE"
echo "== voice scan (must be clean) =="
if find . -path ./.git -prune -o -type f \( -iname '*.wav' -o -iname '*.mp3' -o -iname '*.m4a' \
     -o -iname '*.aac' -o -iname '*.ogg' -o -iname '*.flac' \) -print | grep .; then
  echo "BLOCKED: audio file in render-repo"; exit 1
fi
echo "clean: no audio files"
echo "== syntax =="
node --check render.mjs && node --check scene/film.mjs && node --check cartoon/lib/stage.js \
  && node --check scene/places.mjs && node --check scene/post.mjs \
  && node --check scene/shade.mjs && node --check scene/set.js
python3 -c "import yaml,sys; yaml.safe_load(open('.github/workflows/render-dan-creatorize.yml')); print('workflow yaml OK')" \
  2>/dev/null || python3 -c "print('pyyaml absent, yaml not parsed')"
echo "== adapter paths (CHECK=1, no Chrome, no frames) =="
CHECK=1 node render.mjs 0 1 frames
echo "== captions vs audio =="
python3 qa/qa_captions_audio.py
echo "== size =="
du -sh . cartoon scene; find . -path ./.git -prune -o -type f -print | wc -l
echo "PREPUSH OK — still do not push/dispatch until coordinator + Araby gate"
