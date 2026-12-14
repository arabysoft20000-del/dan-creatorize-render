#!/usr/bin/env python3
"""Freeze / dead-frame scan for a Dan 360 test (mp4) or downloaded frame dir.

Usage:
  freeze_scan.py VIDEO.mp4 [--fps 30] [--allow allow.json] [--json report.json]
  freeze_scan.py FRAMES_DIR [--expected 1832] [--fps 30] ...

Why not just exact-duplicate hashing (qa_frames.py)? A frozen scene with
burned-in captions changing on top, or JPEG/H.264 re-encode noise, is never
byte-identical. So every frame is decoded to 180x320 gray and compared with
its predecessor twice: full frame, and caption-masked (rows 60-80% of height
excluded, captions sit centred at ~70%). The masked number is the verdict:
caption churn must not hide a dead scene, and a caption pop must not fake
motion.

Metrics per frame pair: MAD (mean abs gray diff, 0-255), changed-pixel
fraction (|diff| > 12). Calibration on dan-sen-test-360p-v2.mp4 (1832f):
median MAD 3.2, p10 1.2; its one real freeze (33.4-34.5s) sits at MAD ~0.

Verdicts (30fps; frame counts scale with --fps):
  FAIL  exact-duplicate run        >= 0.40s   (12f)
  FAIL  near-freeze masked MAD<0.08 >= 0.40s   (12 diffs)
  WARN  near-freeze masked MAD<0.08 >= 0.27s   ( 8 diffs)  eyeball it
  WARN  dead-slow   masked MAD<0.35 >= 1.00s   (30 diffs)  camera creep /
        blinking only? deliberate hold or doll-slide -> human call
  FAIL  black frames (mean luma<8)  >= 0.10s   ( 3f) unless allowlisted
        (microscope vignette beat)
Allowlist JSON: [{"start_s":9.0,"end_s":10.4,"reason":"microscope vignette"}]
downgrades FAILs fully inside a window to ALLOWED (still printed).
Also reports: hard-cut candidates (full MAD > 18; expect ~one per shot,
each must land ON a spoken word), chunk-boundary MADs (91/92 ... 1747/1748
for 20x92 chunking; a boundary cut is only OK if it is also a shot cut).
Exit 1 on any FAIL. Needs ffmpeg + numpy + PIL (frame dirs).
"""
import argparse, hashlib, json, re, subprocess, sys
from pathlib import Path

import numpy as np

W, H = 180, 320
MASK = np.ones((H, W), bool)
MASK[int(H * .60):int(H * .80), :] = False  # caption band


def frames_mp4(path):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path),
           "-vf", f"scale={W}:{H},format=gray", "-f", "rawvideo", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    while True:
        buf = p.stdout.read(W * H)
        if len(buf) < W * H:
            break
        yield buf
    p.wait()


def frames_dir(path, expected):
    from PIL import Image
    indexed = []
    for p in Path(path).rglob("*"):
        if p.is_file() and p.suffix.lower() in (".jpg", ".jpeg", ".png"):
            m = re.search(r"(\d+)$", p.stem)
            if m:
                indexed.append((int(m.group(1)), p))
    indexed.sort(key=lambda t: (t[0], str(t[1])))
    idx = [i for i, _ in indexed]
    if len(idx) != expected or idx != list(range(expected)):
        print(f"NOT A SEQUENCE: {len(idx)} indexed frames, expected "
              f"contiguous 0..{expected-1} (proof stills are not a test)")
        sys.exit(2)
    for _, p in indexed:
        im = Image.open(p).convert("L").resize((W, H))
        yield im.tobytes()


def runs(mask):
    """[(start,end)] inclusive index runs where mask is True."""
    out, s = [], None
    for i, v in enumerate(mask):
        if v and s is None:
            s = i
        if s is not None and (not v or i == len(mask) - 1):
            out.append((s, i if v and i == len(mask) - 1 else i - 1))
            s = None
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("--fps", type=float, default=30)
    ap.add_argument("--expected", type=int, default=1832)
    ap.add_argument("--allow", help="allowlist JSON")
    ap.add_argument("--json", help="write JSON report here")
    a = ap.parse_args()
    fps = a.fps
    allow = json.loads(Path(a.allow).read_text()) if a.allow else []

    src = frames_dir(a.input, a.expected) if Path(a.input).is_dir() \
        else frames_mp4(a.input)
    hashes, luma, mad_full, mad_mask, changed = [], [], [], [], []
    prev = None
    for buf in src:
        hashes.append(hashlib.md5(buf).hexdigest())
        cur = np.frombuffer(buf, np.uint8).reshape(H, W).astype(np.int16)
        luma.append(float(cur.mean()))
        if prev is not None:
            d = np.abs(cur - prev)
            mad_full.append(float(d.mean()))
            mad_mask.append(float(d[MASK].mean()))
            changed.append(float((d[MASK] > 12).mean()))
        prev = cur
    n = len(hashes)
    mad_full, mad_mask = np.array(mad_full), np.array(mad_mask)
    print(f"frames={n} fps={fps} dur={n/fps:.2f}s "
          f"MAD(masked) median={np.median(mad_mask):.2f} "
          f"p10={np.percentile(mad_mask,10):.2f} min={mad_mask.min():.3f}")

    findings = []  # (level, kind, f0, f1, detail)

    def add(level, kind, f0, f1, detail=""):
        t0, t1 = f0 / fps, (f1 + 1) / fps
        for w in allow:
            if w["start_s"] <= t0 and t1 <= w["end_s"]:
                level, detail = "ALLOWED", f"{detail} [{w.get('reason','')}]"
        findings.append((level, kind, f0, f1, detail))

    # exact duplicates: run of identical hashes
    same = [hashes[i] == hashes[i - 1] for i in range(1, n)]
    for s, e in runs(same):
        length = e - s + 2  # frames in run
        if length >= round(.40 * fps):
            add("FAIL", "exact-duplicate", s, e + 1, f"{length}f")
    # near-freeze / dead-slow on masked MAD (diff i is frame i -> i+1)
    for th, secs, level, kind in [(.08, .40, "FAIL", "near-freeze"),
                                  (.08, .27, "WARN", "near-freeze"),
                                  (.35, 1.00, "WARN", "dead-slow")]:
        for s, e in runs(mad_mask < th):
            if e - s + 1 >= round(secs * fps):
                if kind == "near-freeze" and level == "WARN" and \
                        e - s + 1 >= round(.40 * fps):
                    continue  # already FAIL above
                if kind == "dead-slow" and (mad_mask[s:e + 1] < .08).mean() > .8:
                    continue  # same event already reported as near-freeze
                add(level, kind, s, e + 1,
                    f"MAD<{th} for {e-s+2}f, maxMAD={mad_mask[s:e+1].max():.3f}")
    for s, e in runs(np.array(luma) < 8):
        if e - s + 1 >= max(3, round(.10 * fps)):
            add("FAIL", "black", s, e, f"mean luma {np.mean(luma[s:e+1]):.1f}")

    cuts = [int(i + 1) for i in np.where(mad_full > 18)[0]]
    bounds = {c * 92: float(mad_mask[c * 92 - 1])
              for c in range(1, 20) if c * 92 < n}
    print(f"hard-cut candidates (MAD>18): {len(cuts)} at frames {cuts}")
    print("chunk-boundary masked MAD:",
          " ".join(f"{b-1}/{b}:{v:.2f}" for b, v in bounds.items()))

    seen = set()
    for level, kind, f0, f1, detail in sorted(findings, key=lambda x: x[2]):
        key = (kind, f0, f1)
        if key in seen:
            continue
        seen.add(key)
        print(f"{level} {kind} frames {f0}-{f1} "
              f"({f0/fps:.2f}-{ (f1+1)/fps:.2f}s) {detail}")
    fails = [f for f in findings if f[0] == "FAIL"]
    print("FREEZE QA PASS" if not fails else f"FREEZE QA FAIL ({len(fails)})")
    if a.json:
        Path(a.json).write_text(json.dumps({
            "input": a.input, "frames": n, "fps": fps,
            "mad_masked_median": float(np.median(mad_mask)),
            "cuts": cuts, "boundaries": bounds,
            "findings": [dict(level=l, kind=k, f0=f0, f1=f1,
                              t0=round(f0 / fps, 2), t1=round((f1 + 1) / fps, 2),
                              detail=d) for l, k, f0, f1, d in findings],
        }, indent=1), encoding="utf-8")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
