# dan-creatorize-render (private)

Private-repo payload for the Dan short on the extracted Creatorize cartoon
engine. Prepared 2026-12-14 per `../RENDER-SFX.md`. Stages 2–5 integrated
2026-12-14 (camera angles, environment, post, shading) + QA fixes (voice
line owners for visemes, caption stroke); 360×640 test dispatched for
Araby's approve/edit verdict. No 1080, no publish before that verdict.

Film: 1832 frames @30fps = 61.07s, test 360×640 (workflow default), final
1080×1920 (explicit dispatch inputs). 20 chunks × 92 frames (chunk 19 =
1748–1831). Silent JPEG frames only.

## Voice never in repo
No wav/mp3/m4a anywhere (`.gitignore` + workflow preflight + prepush scan).
`scene/voice-words.json` is word timings (numbers) only. In `render.mjs`
the host page sets `film.voice.file = 'voice-never-in-repo.wav'` — a dummy
name: the engine's `voiceOf()` needs the name + timings JSON, frames never
read audio, and `page.js firstOf()` falls back silently when absent.
Voice + SFX are mixed locally at assembly (`qa/assemble.sh`, voice = required
local argument).

## Adapter (READY/FRAMES/renderFrame)
The extracted engine does **not** expose sen's contract. Verified in
`cartoon/engine.js` + `cartoon/lib/film/page.js`: `initFilm({engineBase,
projectBase, film, width, height, canvas, captions, lang})` →
`F.info {dur,N,fps,W,H}`, `F.frame(t)`, `F.still(t)`. The host page in
`render.mjs` wraps it into `window.READY / FRAMES / FRAME / renderFrame(f)`
(`f/30`s) and the driver hard-gates `FRAMES=1832, fps=30, dur≈61.07,
W×H = requested` before rendering a chunk (the sen-v1 wrong-size bug class).
Size goes through `initFilm width/height` (scale from film size 1080×1920),
never `location.search`. **Not yet proven in a browser** — first proof is the
GitHub 360 dispatch itself (no local rendering); `CHECK=1 node render.mjs`
verifies serving paths/data without Chrome.

Captions are injected by the host page (`captions:'words'`, `language:'ar'`,
18 owner lines = the 155 spoken words, word-index slices so the split is
exact; owners drive say-visemes + listener gaze) so `scene/film.mjs` stays a
verbatim copy of the authored film. Stage 4/5 modules (`places/post/shade.mjs`
+ `set.js`, the film's 'own' set) live beside it in `scene/`. `CAPTIONS=0` renders silent picture for
the `dan.ass` overlay route instead. Engine chunking = 97 chunks; house
chunking in `captions.json`/`dan.ass` = 88 — both QA'd on-voice, choice is
the coordinator's/Araby's at proof.

## cartoon/ — pruned extracted engine (12MB total repo)
Verbatim copy of `extracted-style/resources/templates/cartoon/` minus:
`examples/` (9.6MB, contains example voice wavs), `world/assets/` (115MB,
backrooms/s4 sets only — Dan's set is inline), `tools/`, `.github/`,
`.creatorize-signature.json`, agent instruction files. Kept: `engine/ lib/
specs/ src/ tracks/ vendor/ world/*.js+look+rbx cameras/ engine.js
models.js NOTICE.md`. three.js = vendored `cartoon/vendor/three.module.js`
(no npm install in workflow).

Only modification to the engine copy: Arabic caption patch
(`../captions/stage-arabic.patch` applied to `cartoon/lib/stage.js` +
`CairoCapBlack.ttf` in `cartoon/lib/fonts/`), with one fix — the patch as
written comments out its own `strokeText` call
(`// EM: .26 fills Arabic counters g.strokeText(...)`), so captions would
have had no stroke; fixed in this copy, **the patch file itself still needs
the same fix from its owner**. Extracted original untouched.

## Run sequence (after gates)
1. `tools/sync-scene.sh` (refresh film/captions from `../`), then
   `tools/prepush-check.sh` — must print PREPUSH OK.
2. Create **private** repo, push, dispatch default (360×640 test).
3. Download 20 artifacts → `qa/qa_frames.py <dir> --width 360 --height 640`
   → `qa/assemble.sh <dir> dan-creatorize-test-360p-v1.mp4 <local voice.wav>`
   (no SFX, no music) → contact sheet / boundary frames / caption listen-sync.
4. Araby verdict → one note = one change. Approved → dispatch 1080×1920,
   same QA, final assembly + SFX/loudness per `../RENDER-SFX.md` §5–6.
