// Chunk renderer for Dan on the extracted Creatorize cartoon engine.
//   node render.mjs <startFrame> <endFrameExclusive> <outDir>
// Env: W,H (default 360x640 test), CHROME (path), CAPTIONS=0 (silent picture,
// captions burned later via dan.ass overlay), CHECK=1 (serve + fetch key
// URLs and exit; no Chrome, no frames — local pre-push verification).
//
// Adapter contract (verified in cartoon/engine.js + lib/film/page.js):
// the extracted host does NOT expose sen's READY/FRAMES/renderFrame. Its API
// is initFilm({engineBase, projectBase, film, width, height, canvas,
// captions, lang}) -> F { info:{dur,N,fps,W,H,...}, frame(t)->{canvas},
// still(t) }. The host page below wraps that into the sen contract
// (window.READY / FRAMES / FRAME / renderFrame(f)) so the proven 20-chunk
// driver shape is unchanged. No extracted engine file is modified for this;
// the only engine-copy change is the Arabic caption patch in lib/stage.js.
//
// Voice NEVER enters this repo: film.voice.file is a dummy name. voiceOf()
// only requires the name + the word-timings JSON (numbers); frames never
// read the wav, and page.js firstOf() falls back without throwing when the
// file is absent. Captions/acting are clocked by scene/voice-words.json.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm, mkdtemp } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [start, end, outDir] = [+(process.argv[2] || 0), +(process.argv[3] || 1832), path.resolve(process.argv[4] || 'frames')];
const W = +(process.env.W || 360), H = +(process.env.H || 640);
const CAPTIONS = process.env.CAPTIONS !== '0';
const EXPECT = { frames: 1837, fps: 30, dur: 61.22 }; // engine floor: lastWord 60.92 + .3 (end.js); workflow renders 0..1831, assembly trims to voice 61.07s/1832f

const hostPage = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000">
<script type="module">
window.LOGS = [];
try {
  const { initFilm } = await import('/cartoon/engine.js');
  const film = (await import('/scene/film.mjs')).default;
  const words = await (await fetch('/scene/voice-words.json')).json();
  // Captions stage, injected here so scene/film.mjs stays a verbatim copy of
  // the authored film: Arabic words-style captions. Voice lines carry an
  // OWNER (QA acting #1: who:null meant no mouth ever spoke): each line is a
  // word-index slice of the 155 spoken words, so splitOwnWords still matches
  // 155/155 exactly, and the engine's say-visemes + listener gaze switch on
  // for the owner without touching locked acting/voice. Owner = the scene's
  // performing principal; quoted beats go to their speaker (col6a «الكتاب
  // صح», mgr15 accuses, dan15 «طلع هو الصح…غلط»). S5 owner is mgr5 (the
  // professor speaks; dan5 gestures/reacts) — flagged for Araby's verdict.
  const OWNERS = [['mgr1', 16], ['dan2', 9], ['dan3', 10], ['dan4', 9], ['mgr5', 10],
    ['dan6', 4], ['col6a', 2], ['dan6', 2], ['paul7', 11], ['paul8', 12], ['paul9', 12],
    ['ed10', 6], ['dan11', 8], ['dan12', 11], ['dan13', 8], ['dan14', 10],
    ['mgr15', 7], ['dan15', 8]];
  let at = 0;
  const lines = OWNERS.map(([who, n]) => ({ who,
    text: words.slice(at, at += n).map(w => w.word).join(' ') }));
  if (at !== words.length) throw new Error('OWNERS cover ' + at + ' of ' + words.length + ' words');
  film.captions = 'words'; film.language = 'ar';
  film.voice = { file: 'voice-never-in-repo.wav', words: 'voice-words.json', lines };
  const canvas = document.createElement('canvas'); document.body.append(canvas);
  const F = await initFilm({ engineBase: '/cartoon/', projectBase: '/scene/', film,
    width: ${W}, height: ${H}, canvas, captions: ${CAPTIONS}, lang: 'ar',
    log: (...a) => { window.LOGS.push(a.join(' ')); console.log(...a); } });
  window.F = F; window.INFO = F.info;
  window.FRAMES = F.info.N; window.FRAME = F.canvas;
  window.renderFrame = async f => { const r = await F.frame(f / F.info.fps); window.FRAME = r.canvas; return r; };
  window.READY = true;
} catch (e) { window.ERR = String(e && e.stack || e); console.error(window.ERR); }
</script>`;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ttf': 'font/ttf', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const roots = { '/cartoon/': path.join(here, 'cartoon'), '/scene/': path.join(here, 'scene') };
const server = createServer(async (req, res) => {
  try {
    const asked = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (asked === '/' || asked === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html' }); res.end(hostPage); return;
    }
    const prefix = Object.keys(roots).find(p => asked.startsWith(p));
    if (!prefix) { res.writeHead(404); res.end(); return; }
    const file = path.join(roots[prefix], asked.slice(prefix.length));
    if (!file.startsWith(roots[prefix])) throw 0;
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

if (process.env.CHECK === '1') { // no Chrome, no rendering: paths + data only
  const urls = ['/', '/cartoon/engine.js', '/cartoon/lib/film/page.js', '/cartoon/lib/stage.js',
    '/cartoon/vendor/three.module.js', '/cartoon/lib/fonts/CairoCapBlack.ttf',
    '/scene/film.mjs', '/scene/places.mjs', '/scene/post.mjs', '/scene/shade.mjs',
    '/scene/set.js', '/scene/voice-words.json', '/scene/captions.json'];
  let bad = 0;
  for (const u of urls) {
    const r = await fetch(`http://127.0.0.1:${port}${u}`, { method: 'HEAD' }).catch(() => null);
    console.log(`${r && r.ok ? 'OK  ' : 'FAIL'} ${u}`); if (!r || !r.ok) bad++;
  }
  const words = JSON.parse(readFileSync(path.join(here, 'scene/voice-words.json'), 'utf8'));
  console.log(`words=${words.length} first=${words[0].word}@${words[0].start} last=${words.at(-1).word}@${words.at(-1).end}`);
  server.close(); process.exit(bad ? 1 : 0);
}

const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
if (!chrome) { console.error('no chrome (set CHROME=...)'); server.close(); process.exit(3); }

const profile = await mkdtemp(path.join(os.tmpdir(), 'dan-creatorize-chrome-'));
const flags = ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0',
  '--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars', '--mute-audio',
  '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`, 'about:blank'];
const browser = spawn(chrome, flags, { stdio: 'ignore' });
const stop = async code => { browser.kill(); server.close(); await new Promise(r => setTimeout(r, 300));
  await rm(profile, { recursive: true, force: true }).catch(() => {}); process.exit(code); };

let target;
for (let i = 0; i < 120 && !target; i++) {
  await new Promise(r => setTimeout(r, 250));
  try {
    const p = readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
    target = (await (await fetch(`http://127.0.0.1:${p}/json/list`)).json()).find(t => t.type === 'page');
  } catch {}
}
if (!target) { console.error('browser did not start'); await stop(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 1; const waiting = new Map(); let pageError = null;
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') {
    pageError = m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text;
    console.error('PAGE ERROR', pageError);
  } else if (m.method === 'Runtime.consoleAPICalled')
    console.log('PAGE', m.params.type, m.params.args.map(a => a.value ?? a.description).join(' '));
  else if (m.method === 'Network.loadingFailed') console.error('NET FAIL', m.params.errorText, m.params.type);
});
const send = (method, params = {}) => new Promise(r => { const i = id++; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result.result.value;
};
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
const began = Date.now();
while (true) {
  const st = await evaluate('({ready: window.READY === true, err: window.ERR || null})').catch(() => ({}));
  if (st.ready) break;
  if (st.err || pageError || Date.now() - began > 180000) {
    console.error('FAILED', st.err || pageError || 'not ready in 180s');
    console.error('LOGS', await evaluate('window.LOGS').catch(() => []));
    await stop(1);
  }
  await new Promise(r => setTimeout(r, 500));
}
const info = await evaluate('({N: window.INFO.N, fps: window.INFO.fps, dur: window.INFO.dur, W: window.INFO.W, H: window.INFO.H, FRAMES: window.FRAMES, captions: window.INFO.captions, words: window.INFO.words.length})');
console.log('INFO', JSON.stringify(info));
const bad = [];
if (info.FRAMES !== EXPECT.frames || info.N !== EXPECT.frames) bad.push(`FRAMES ${info.FRAMES} != ${EXPECT.frames}`);
if (info.fps !== EXPECT.fps) bad.push(`fps ${info.fps} != ${EXPECT.fps}`);
if (Math.abs(info.dur - EXPECT.dur) > 0.05) bad.push(`dur ${info.dur} != ${EXPECT.dur}`);
if (info.W !== W || info.H !== H) bad.push(`size ${info.W}x${info.H} != ${W}x${H} (sen v1 bug class)`);
if (CAPTIONS && info.captions !== 'words') bad.push(`captions ${info.captions} != words`);
if (bad.length) { console.error('ADAPTER GATE FAIL:', bad.join('; ')); await stop(1); }
if (start < 0 || end > info.N || end <= start) { console.error(`bad range ${start}..${end} of ${info.N}`); await stop(1); }
console.log(`ready: rendering ${start}..${end - 1} at ${W}x${H} captions=${CAPTIONS}`);
await mkdir(outDir, { recursive: true });
const t0 = Date.now();
for (let f = start; f < end; f++) {
  const data = await evaluate(`renderFrame(${f}).then(() => window.FRAME.toDataURL('image/jpeg', 0.92))`);
  await writeFile(path.join(outDir, String(f).padStart(4, '0') + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
  if ((f - start) % 20 === 0) console.log(`frame ${f} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
console.log(`DONE ${end - start} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await stop(0);
