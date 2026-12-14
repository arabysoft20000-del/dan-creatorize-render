#!/usr/bin/env bash
# Re-sync scene/ from the authored dan-creatorize folder after stage
# integration (coordinator runs this, then prepush-check.sh, before push).
# scene/film.mjs is a verbatim copy; captions/voice fields are injected by
# render.mjs host page, never edited into the film copy.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="${1:-$HERE/..}"   # dan-creatorize/
cp "$SRC/film.mjs" "$HERE/scene/film.mjs"
# stage 4/5 modules film.mjs imports (./post.mjs, ./shade.mjs) + the 'own'
# set the engine loads as scene/set.js (imports ./places.mjs)
cp "$SRC/places.mjs" "$SRC/post.mjs" "$SRC/shade.mjs" "$SRC/set.js" "$HERE/scene/"
cp "$SRC/captions/voice-words.json" "$SRC/captions/captions.json" "$HERE/scene/"
cp "$SRC/captions/CairoCapBlack.ttf" "$HERE/cartoon/lib/fonts/"
echo "synced film.mjs + places/post/shade/set.js + voice-words.json + captions.json + CairoCapBlack.ttf from $SRC"
grep -q "CairoCapBlack" "$HERE/cartoon/lib/stage.js" \
  || { echo "ERROR: Arabic patch missing from cartoon/lib/stage.js"; exit 1; }
echo "arabic patch present in cartoon/lib/stage.js"
