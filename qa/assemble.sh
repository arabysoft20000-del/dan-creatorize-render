#!/usr/bin/env bash
# assemble.sh — Dan Creatorize test: frames + voice (as-is, NO SFX) -> mp4
# (adapted verbatim from dan-sen qa/assemble.sh; voice is a required local arg here)
#
# Usage:
#   assemble.sh FRAMES_DIR OUT.mp4 [VOICE.wav]
#
# FRAMES_DIR: flat dir of 0000.jpg..1831.jpg (or .png), OR a parent dir whose
#             subdirs hold the frames (e.g. unzipped GitHub artifacts
#             dan-creatorize-frames-*/NNNN.jpg) — frames are collected recursively
#             and ordered by numeric stem.
# VOICE.wav:  REQUIRED, local only — voice never enters the render repo.
#             Used exactly as-is: no trim, no gain, no SFX, no music.
# Final: WIDTH=1080 HEIGHT=1920 EXPECTED_FRAMES=1832 EXPECTED_DURATION=61.07
#
# Env overrides: FPS=30 WIDTH=360 HEIGHT=640 EXPECTED_FRAMES=1832 CRF=18
#                EXPECTED_DURATION=61.07 (seconds, tolerance 0.20)
#                ALLOW_FRAME_COUNT_MISMATCH=1  (assemble anyway, still warn)
#
# Verifies before encoding: frame count + contiguity 0..N-1, no dup indices.
# Verifies after encoding (ffprobe): resolution, fps, decoded frame count,
# video + container duration. Exits non-zero if any check fails.
# Writes to a temp file next to OUT and moves into place only on success,
# so a failed run never clobbers an existing OUT.mp4.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FPS="${FPS:-30}"
WIDTH="${WIDTH:-360}"
HEIGHT="${HEIGHT:-640}"
EXPECTED_FRAMES="${EXPECTED_FRAMES:-1832}"
EXPECTED_DURATION="${EXPECTED_DURATION:-61.07}"
CRF="${CRF:-18}"

if [[ $# -lt 2 || $# -gt 3 ]]; then
  echo "Usage: $0 FRAMES_DIR OUT.mp4 [VOICE.wav]" >&2
  exit 2
fi
FRAMES_DIR="$1"
OUT="$2"
VOICE="${3:-}"
[[ -n "$VOICE" ]] || { echo "ERROR: voice path required (local file, never in repo)" >&2; exit 2; }

[[ -d "$FRAMES_DIR" ]] || { echo "ERROR: frames dir not found: $FRAMES_DIR" >&2; exit 1; }
[[ -f "$VOICE" ]] || { echo "ERROR: voice file not found: $VOICE" >&2; exit 1; }
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null \
  || { echo "ERROR: ffmpeg/ffprobe not on PATH" >&2; exit 1; }

# ---- collect frames (recursive; numeric stem order) -----------------------
mapfile -t FRAME_FILES < <(
  find "$FRAMES_DIR" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) \
    -printf '%f\t%p\n' | sort -t$'\t' -k1,1V | cut -f2-
)
COUNT="${#FRAME_FILES[@]}"
echo "frames found : $COUNT (expected $EXPECTED_FRAMES) in $FRAMES_DIR"
if [[ "$COUNT" -eq 0 ]]; then
  echo "ERROR: no .jpg/.png frames under $FRAMES_DIR" >&2; exit 1
fi

# contiguity / duplicate check on numeric stems
python3 - "$EXPECTED_FRAMES" "${FRAME_FILES[@]}" <<'PYEOF'
import os, re, sys
expected = int(sys.argv[1]); files = sys.argv[2:]
idx = []
for f in files:
    stem = os.path.splitext(os.path.basename(f))[0]
    m = re.search(r'(\d+)$', stem)
    if not m:
        print(f"ERROR: frame filename has no numeric index: {f}"); sys.exit(1)
    idx.append(int(m.group(1)))
dups = sorted({i for i in idx if idx.count(i) > 1})
missing = [i for i in range(max(idx) + 1) if i not in set(idx)] if idx else []
print(f"frame indices: {min(idx)}..{max(idx)}  duplicates={dups[:10] or 'none'}"
      f"  missing={missing[:10] or 'none'}")
if dups or missing or min(idx) != 0:
    print("ERROR: frame sequence is not a clean 0..N-1 run"); sys.exit(1)
if len(idx) != expected and os.environ.get("ALLOW_FRAME_COUNT_MISMATCH") != "1":
    print(f"ERROR: {len(idx)} frames != expected {expected} "
          f"(set ALLOW_FRAME_COUNT_MISMATCH=1 to assemble anyway)"); sys.exit(1)
PYEOF

VOICE_DUR="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VOICE")"
echo "voice        : $VOICE (${VOICE_DUR}s, used as-is, no SFX)"
echo "output       : $OUT (${WIDTH}x${HEIGHT} @ ${FPS}fps)"

mkdir -p "$(dirname "$OUT")"
TMP_OUT="$(dirname "$OUT")/.$(basename "$OUT").tmp.$$.mp4"
LINK_DIR=""
cleanup() { rm -f "$TMP_OUT"; [[ -n "$LINK_DIR" ]] && rm -rf "$LINK_DIR"; }
trap cleanup EXIT

# ---- input: image2 pattern if flat & uniform, else concat demuxer ---------
FIRST_DIR="$(dirname "${FRAME_FILES[0]}")"
FIRST_EXT="${FRAME_FILES[0]##*.}"
FLAT=1
for f in "${FRAME_FILES[@]}"; do
  [[ "$(dirname "$f")" == "$FIRST_DIR" && "${f##*.}" == "$FIRST_EXT" ]] || { FLAT=0; break; }
done

INPUT_ARGS=()
if [[ "$FLAT" -eq 1 ]]; then
  # zero-pad width from first filename (0000.jpg -> %04d)
  STEM="$(basename "${FRAME_FILES[0]}" ".$FIRST_EXT")"
  PAD="${#STEM}"
  INPUT_ARGS=(-framerate "$FPS" -start_number 0 -i "$FIRST_DIR/%0${PAD}d.$FIRST_EXT")
else
  # Nested (artifact subdirs) or mixed dirs: build a temp symlink sequence
  # 0000.ext..NNNN.ext and feed image2 — exact 1/FPS timing. (The concat
  # demuxer's rounded per-file durations drift: tested, +2 frames.)
  LINK_DIR="$(mktemp -d /tmp/dan-assemble-frames.XXXXXX)"
  i=0
  for f in "${FRAME_FILES[@]}"; do
    ln -s "$(cd "$(dirname "$f")" && pwd)/$(basename "$f")" \
      "$(printf '%s/%04d.%s' "$LINK_DIR" "$i" "$FIRST_EXT")"
    i=$((i + 1))
  done
  INPUT_ARGS=(-framerate "$FPS" -start_number 0 -i "$LINK_DIR/%04d.$FIRST_EXT")
  echo "input mode   : symlink sequence (nested frames)"
fi

# ---- encode ----------------------------------------------------------------
# No -shortest, no audio filters: voice track runs its full natural length.
ffmpeg -hide_banner -loglevel error -y \
  "${INPUT_ARGS[@]}" \
  -i "$VOICE" \
  -map 0:v:0 -map 1:a:0 \
  -vf "scale=${WIDTH}:${HEIGHT}:flags=lanczos,format=yuv420p" \
  -r "$FPS" -fps_mode cfr \
  -c:v libx264 -preset medium -crf "$CRF" -profile:v high \
  -c:a aac -b:a 192k \
  -movflags +faststart \
  "$TMP_OUT"

# ---- verify ----------------------------------------------------------------
echo "--- verify $OUT ---"
python3 - "$TMP_OUT" "$WIDTH" "$HEIGHT" "$FPS" "$EXPECTED_FRAMES" "$EXPECTED_DURATION" <<'PYEOF'
import json, subprocess, sys
path, w, h, fps, exp_frames, exp_dur = sys.argv[1], *map(float, sys.argv[2:])
probe = json.loads(subprocess.check_output([
    "ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
    "-show_entries", "stream=width,height,r_frame_rate,nb_read_frames,duration",
    "-show_entries", "format=duration", "-of", "json", path]))
v = probe["streams"][0]
num, den = v["r_frame_rate"].split("/")
got_fps = float(num) / float(den)
frames = int(v["nb_read_frames"])
vdur, fdur = float(v["duration"]), float(probe["format"]["duration"])
checks = [
    ("resolution", f'{v["width"]}x{v["height"]}', v["width"] == w and v["height"] == h),
    ("fps", f"{got_fps:g}", abs(got_fps - fps) < 0.01),
    ("frame count (decoded)", str(frames), frames == exp_frames),
    ("video duration", f"{vdur:.3f}s", abs(vdur - exp_dur) <= 0.20),
    ("container duration", f"{fdur:.3f}s", abs(fdur - exp_dur) <= 0.20),
]
ok = True
for name, got, passed in checks:
    print(f"  {'PASS' if passed else 'FAIL'}  {name}: {got}")
    ok = ok and passed
sys.exit(0 if ok else 1)
PYEOF

mv "$TMP_OUT" "$OUT"
trap - EXIT
[[ -n "$LINK_DIR" ]] && rm -rf "$LINK_DIR"
ls -lh "$OUT"
echo "OK: $OUT"
