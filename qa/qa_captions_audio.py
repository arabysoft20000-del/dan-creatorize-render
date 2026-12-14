#!/usr/bin/env python3
"""Caption-vs-audio QA for Dan Creatorize (Pompeii gate, both caption routes).

The render burns captions with the ENGINE's wordChunks() (97 chunks), while
captions.json holds the house chunking (88, used by dan.ass overlay). Both
must sit on the voice: no caption leads its first word, lag <= 1.5 frames,
every word covered once in order, 1-2 words per chunk, inside the voice.

Usage:
  qa_captions_audio.py [--timings timings.txt] [--voice voice.wav]
                       [--scene-dir ../scene] [--selftest]
Defaults: scene data next to this repo; timings/voice from the dan short
folder if present (local assembly machine), else captions.json duration.
Exit 1 on any FAIL. --selftest: must-fail mutations must be caught.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FPS, MAX_LAG_F = 30, 1.5
SPOT = ["اقراه", "اطلع", "مستحيلة", "شبه", "مش", "غلط"]  # RENDER-SFX.md §4


def engine_chunks(words):
    """Faithful port of cartoon/lib/film/resolve.js wordChunks(), single
    narrator line (all words line 1, no sentence-end tokens in Dan)."""
    out, i = [], 0
    while i < len(words):
        a, b = words[i], words[i + 1] if i + 1 < len(words) else None
        two = bool(b and (b["start"] - a["end"] < 0.2)
                   and len(a["word"]) + len(b["word"]) <= 11
                   and (len(a["word"]) <= 4 or len(b["word"]) <= 3))
        ws = [a, b] if two else [a]
        out.append({"text": " ".join(w["word"] for w in ws), "words": [w["word"] for w in ws],
                    "showFrom": a["start"], "wordStart": a["start"],
                    "wordEnd": ws[-1]["end"], "showTo": None})
        i += len(ws)
    for j, c in enumerate(out):
        n = out[j + 1] if j + 1 < len(out) else None
        c["showTo"] = n["showFrom"] if n and n["showFrom"] - c["wordEnd"] < 0.5 else c["wordEnd"] + 0.3
    return out


def check_chunks(chunks, words, voice_dur, label):
    fails = []
    flat = [w for c in chunks for w in c["words"]]
    if flat != [w["word"] for w in words]:
        fails.append(f"{label}: chunks do not cover every word once, in order")
    prev_to = 0.0
    for c in chunks:
        if not 1 <= len(c["words"]) <= 2:
            fails.append(f"{label}: chunk has {len(c['words'])} words: {c['text']}")
        lead = c["wordStart"] - c["showFrom"]
        if lead > 1e-9:
            fails.append(f"{label}: caption leads voice by {lead:.2f}s: {c['text']}")
        lag_f = (c["showFrom"] - c["wordStart"]) * FPS
        if lag_f > MAX_LAG_F:
            fails.append(f"{label}: caption lags {lag_f:.1f} frames: {c['text']}")
        if c["showFrom"] < prev_to - 1e-9:
            fails.append(f"{label}: caption overlaps previous: {c['text']}")
        if c["showTo"] <= c["showFrom"]:
            fails.append(f"{label}: empty window: {c['text']}")
        prev_to = max(prev_to, c["showTo"])
    if chunks and chunks[-1]["showTo"] > voice_dur + 0.35:
        fails.append(f"{label}: last caption ends {chunks[-1]['showTo']:.2f} past voice {voice_dur:.2f}")
    return fails


def spot_report(chunks, words):
    """Spot words: caption showing that word must start within 1.5 frames
    of the word's audio start (frame = t*30, caption first visible frame)."""
    rows, fails = [], []
    for spot in SPOT:
        hits = [w for w in words if w["word"] == spot]
        if not hits:
            fails.append(f"spot word missing from timings: {spot}"); continue
        w = hits[0]
        c = next((c for c in chunks if spot in c["words"]
                  and abs(c["wordStart"] - w["start"]) < 2.0), None)
        if not c:
            fails.append(f"spot {spot}: no caption chunk"); continue
        # chunk may start on the previous word (1-2 word caption); the gate is
        # the spot word is ON SCREEN for its whole audio window, and the chunk
        # itself started on its first word (checked in check_chunks).
        lag_f = (c["showFrom"] - c["wordStart"]) * FPS
        rows.append(f"  spot {spot}: audio {w['start']:.2f}-{w['end']:.2f}s f{round(w['start']*FPS)} "
                    f"caption '{c['text']}' {c['showFrom']:.2f}-{c['showTo']:.2f}s chunk-lag {lag_f:+.1f}f")
        if c["showFrom"] > w["start"] + MAX_LAG_F / FPS or c["showTo"] < w["end"] - MAX_LAG_F / FPS:
            fails.append(f"spot {spot}: not on screen for its audio window")
    return rows, fails


def load_timings(path):
    out = []
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        m = re.match(r"\[(\d+):([\d.]+) - (\d+):([\d.]+)\]\s+(.+)", line.strip())
        if m:
            out.append({"word": m[5].strip(), "start": int(m[1]) * 60 + float(m[2]),
                        "end": int(m[3]) * 60 + float(m[4])})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--timings"); ap.add_argument("--voice")
    ap.add_argument("--scene-dir", default=str(HERE.parent / "scene"))
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    scene = Path(a.scene_dir)
    caps = json.loads((scene / "captions.json").read_text(encoding="utf-8"))
    words = json.loads((scene / "voice-words.json").read_text(encoding="utf-8"))
    fails = []
    if words != caps["words"]:
        fails.append("voice-words.json != captions.json words")
    dan = Path.home() / "workspace/cartoon-shorts-kit/shorts/dan"
    timings = a.timings or (dan / "timings.txt" if (dan / "timings.txt").exists() else None)
    if timings:
        tw = load_timings(timings)
        if len(tw) != len(words) or any(
                x["word"] != y["word"] or abs(x["start"] - y["start"]) > 0.005
                or abs(x["end"] - y["end"]) > 0.005 for x, y in zip(words, tw)):
            fails.append("words != timings.txt (audio alignment source)")
        else:
            print(f"timings: {len(tw)} words match {timings}")
    else:
        print("WARN no timings.txt found; checking internal consistency only")
    voice = a.voice or (dan / "voice.wav" if (dan / "voice.wav").exists() else None)
    voice_dur = caps["duration"]
    if voice:
        try:
            voice_dur = float(subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration",
                 "-of", "csv=p=0", str(voice)], text=True))
            print(f"voice: {voice} {voice_dur:.2f}s")
        except Exception as e:
            print(f"WARN ffprobe failed ({e}); using captions.json duration")
    if abs(voice_dur - caps["duration"]) > 0.05:
        fails.append(f"voice duration {voice_dur:.2f} != captions {caps['duration']}")
    if words[-1]["end"] > voice_dur:
        fails.append("last word ends after voice")
    house, engine = caps["chunks"], engine_chunks(words)
    if a.selftest:
        import copy
        d = copy.deepcopy(house); d[0]["showFrom"] -= 1.3
        e = copy.deepcopy(engine); e[3]["showFrom"] = e[3]["wordStart"] + 3 / FPS
        ok = True
        for name, label, mutated in [("house caption 1.3s early", "house", d),
                                     ("engine caption lags 3 frames", "engine", e)]:
            f = check_chunks(mutated, words, voice_dur, label)
            print(f"selftest {name}: {'CAUGHT' if f else 'MISSED'} {f[:1]}")
            ok &= bool(f)
        sys.exit(0 if ok else 1)
    fails += check_chunks(house, words, voice_dur, "house(88)")
    fails += check_chunks(engine, words, voice_dur, "engine(97)")
    for label, chunks in [("house", house), ("engine", engine)]:
        rows, sf = spot_report(chunks, words)
        print(f"{label} chunks={len(chunks)} spot words:"); print("\n".join(rows))
        fails += [f"{label}: {s}" for s in sf]
    gaps = [(round(y["start"] - x["end"], 2), x["word"]) for x, y in zip(words, words[1:])]
    big = [g for g in gaps if g[0] > 0.9]
    if big:
        print(f"WARN pauses >0.9s (approved take outranks trim rule): {big}")
    for f in fails:
        print("FAIL", f)
    print(f"words={len(words)} house={len(house)} engine={len(engine)} voice={voice_dur:.2f}s")
    print("QA PASS" if not fails else f"QA FAIL ({len(fails)})")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
