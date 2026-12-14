#!/usr/bin/env python3
"""Frame QA for downloaded dan-creatorize artifacts (360 test or 1080 final).

Usage: qa_frames.py FRAMES_DIR [--expected 1832] [--width 360 --height 640]
FRAMES_DIR: flat 0000.jpg..1831.jpg or parent of dan-creatorize-frames-*/
Checks: count/contiguity/duplicates, uniform resolution, chunk-boundary
frames present (91/92 ... 1747/1748 — eyeball these for pops), exact-byte
duplicate runs >= 12 frames (0.4s freeze bar; deliberate holds with camera
creep are not byte-identical). Writes qa-frames-report.json next to CWD.
Exit 1 on FAIL.
"""
import argparse, hashlib, json, re, struct, sys
from pathlib import Path

BOUNDARIES = [b for c in range(1, 20) for b in (c * 92 - 1, c * 92)]


def jpeg_size(p):
    d = p.read_bytes()[:65536]
    i = 2
    while i < len(d) - 9:
        if d[i] != 0xFF:
            i += 1; continue
        marker = d[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack(">HH", d[i + 5:i + 9]); return w, h
        if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
            i += 2; continue
        i += 2 + struct.unpack(">H", d[i + 2:i + 4])[0]
    return None


def png_size(p):
    d = p.read_bytes()[:24]
    return struct.unpack(">II", d[16:24]) if d[:8] == b"\x89PNG\r\n\x1a\n" else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames_dir"); ap.add_argument("--expected", type=int, default=1832)
    ap.add_argument("--width", type=int); ap.add_argument("--height", type=int)
    a = ap.parse_args()
    root = Path(a.frames_dir)
    indexed = []
    for p in root.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".jpg", ".jpeg", ".png"):
            m = re.search(r"(\d+)$", p.stem)
            if m:
                indexed.append((int(m.group(1)), p))
    indexed.sort(key=lambda t: (t[0], str(t[1])))
    fails, idx = [], [i for i, _ in indexed]
    dups = sorted({i for i in idx if idx.count(i) > 1})
    missing = [i for i in range(a.expected) if i not in set(idx)]
    extra = [i for i in idx if i >= a.expected]
    if len(idx) != a.expected:
        fails.append(f"frame count {len(idx)} != {a.expected}")
    if dups:
        fails.append(f"duplicate indices {dups[:10]}")
    if missing:
        fails.append(f"missing indices {missing[:10]}")
    if extra:
        fails.append(f"indices beyond {a.expected - 1}: {extra[:10]}")
    sizes = {}
    for i, p in indexed:
        s = png_size(p) if p.suffix.lower() == ".png" else jpeg_size(p)
        sizes.setdefault(s, []).append(i)
    if len(sizes) != 1:
        fails.append(f"non-uniform frame sizes: { {k: len(v) for k, v in sizes.items()} }")
    size = next(iter(sizes), None)
    if a.width and size != (a.width, a.height):
        fails.append(f"frame size {size} != {a.width}x{a.height}")
    if size and size not in ((360, 640), (1080, 1920)):
        fails.append(f"unexpected frame size {size} (want 360x640 test or 1080x1920 final)")
    hashes = [hashlib.md5(p.read_bytes()).hexdigest() for _, p in indexed]
    runs, run = [], 1
    for j in range(1, len(hashes)):
        run = run + 1 if hashes[j] == hashes[j - 1] and idx[j] == idx[j - 1] + 1 else 1
        if run >= 12:
            runs.append((idx[j] - run + 1, idx[j], run))
    if runs:
        fails.append(f"exact-duplicate runs >=0.4s (freeze): {runs[:5]}")
    report = {"frames": len(idx), "expected": a.expected, "size": size,
              "duplicates": dups, "missing": missing[:50],
              "boundary_frames": [b for b in BOUNDARIES if b in set(idx)],
              "freeze_runs": runs, "fails": fails}
    Path("qa-frames-report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(f"frames={len(idx)}/{a.expected} size={size} dups={dups or 'none'} "
          f"missing={len(missing)} freeze_runs={runs or 'none'}")
    print("chunk boundaries to eyeball:", " ".join(f"{c*92-1}/{c*92}" for c in range(1, 20)))
    for f in fails:
        print("FAIL", f)
    print("QA PASS" if not fails else f"QA FAIL ({len(fails)})")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
