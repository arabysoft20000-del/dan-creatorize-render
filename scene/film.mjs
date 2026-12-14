// Dan Shechtman short — Stage 1 Build on the extracted Creatorize cartoon engine.
// v2: Opus 5.5 wrote camera/pan/env code in small chunks, integrated verbatim below (2026-12-14).
// Original engine API verbatim: one mega-set, 15 rooms at x = i*100, hard cuts
// on the voice, glide/push inside each shot. v5 (Araby 2026-12-14): NO_SLOP
// literally — no red verdict plaques; place/date labels + physical evidence only.
// Voice is the clock: every beat below is keyed to timings.txt word times.
// No voice file in this folder (captions/audio are a later stage).
// Stage 3 (environment overhaul): richer sets/materials/ground only — cast,
// acts, props, shots and timings are locked stage-1 and untouched. Dressing
// proportions follow env/dan-env-kit.glb (Blender Forge assets + Blender kit).
// Env-v2 (Araby: richer environment): dressing/materials only — cast, acts,
// props, shots, signs, timings locked. No plant/tree indoors; every room gets
// 6-10 named props in the 9:16 frame band, a visible practical light source
// agreeing with places.mjs, layered rug + finer floor grain, foreground depth.
import { makePost } from './post.mjs';   // stage 4: haze/DoF/glow/grade per place
import { makeShade } from './shade.mjs'; // stage 5: character shading from each place's visible source
const F = (t, eyes, brow, mouth, react = false, x = {}) => ({ t, eyes, brow, mouth, react, ...x });
const k = (t, pos, target, fov = 28, roll = 0) => ({ t, pos, target, fov, roll });
const C = i => i * 100;                       // room centre x
const P = (i, dx, y, z) => [C(i) + dx, y, z];

// ---------- world: 15 dressed rooms ----------
const walls = [], ground = [], boxes = [], signs = [], tables = [], counters = [], benches = [], stools = [], stripes = [];
const BOOKC = ['#a8402f', '#2f5a7a', '#3a6a4a', '#c8a03a', '#6a4a7a', '#8a5a3a'];
function shelf(i, dx, jars) {                 // bookcase / jar shelf against back wall
  boxes.push({ size: [2.6, 4.6, .5], at: P(i, dx, 0, -2.7), color: '#6b4a32', tex: 'planks' });
  for (let s = 0; s < 4; s++) {
    boxes.push({ size: [2.4, .1, .55], at: P(i, dx, .7 + s * 1.05, -2.65), color: '#8a623f' });
    for (let b = 0; b < 6; b++) boxes.push(jars
      ? { size: [.3, .55, .3], at: P(i, dx - 1 + b * .4, .82 + s * 1.05, -2.65), color: ['#7fb3c8', '#a8c8a0', '#e0c890', '#c898b0'][b % 4], shape: 'cyl' }
      : { size: [.26, .8, .36], at: P(i, dx - 1 + b * .4, .82 + s * 1.05, -2.65), color: BOOKC[(b + s) % 6] });
  }
}
function room(i, o) {
  ground.push({ kind: o.ground || 'floor', color: o.floor || '#d8c8a8', x: [C(i) - 9, C(i) + 9], z: [-3, 16], tile: o.tile || 2.4 });
  if (o.rug) { stripes.push({ at: [C(i), 1.1], size: [9.2, 4.8], color: o.rug });
    stripes.push({ at: [C(i), 1.1], size: [8.3, 4.0], color: '#e3d3ae', y: .004 }); }
  walls.push({ x: C(i), z: -3, w: 18, h: 8.5, color: o.wall, tex: o.wallTex || 'plaster', trim: '#7a5a44', skirting: '#7a5a44',
    door: o.door === false ? undefined : { x: o.doorX ?? 5.6, h: 3.6, color: o.doorC || '#5a3a2a' },
    windows: o.win === false ? [] : [{ x: o.winX ?? -5.4, y: 2.6, w: 2.6, h: 2.6, glass: o.glass || '#93aec2' }],
    sign: o.sign ? { text: o.sign, x: 0, y: 5.15, w: Math.min(3.8, 1.6 + o.sign.length * .5), h: 1.0, /* v2 cap: sign fits whole */ bg: o.signBg || '#2f4a3e', fg: '#f0d890' } : undefined });
  for (const sd of [-1, 1]) walls.push({ x: C(i) + sd * 9, z: 2, w: 10, h: 8.5, ry: sd * -90,
    color: o.side || o.wall, tex: o.wallTex || 'plaster', trim: '#7a5a44', skirting: '#7a5a44', windows: [] });
  const doorX = o.door === false ? 99 : (o.doorX ?? 5.6);   // wainscot + chair rail, split around the door
  for (const [x0, x1] of [[-9, doorX - 1.0], [doorX + 1.0, 9]]) if (x1 - x0 > .4) {
    boxes.push({ size: [x1 - x0, 1.35, .12], at: P(i, (x0 + x1) / 2, 0, -2.93), color: o.wains || '#5a6a58', tex: 'planks' });
    boxes.push({ size: [x1 - x0, .14, .2], at: P(i, (x0 + x1) / 2, 1.35, -2.9), color: '#7a5a44' }); }
  boxes.push({ size: [18, .1, .14], at: P(i, 0, 6.95, -2.9), color: '#7a5a44' });          // picture rail
  for (const sd of [-1, 1]) { boxes.push({ size: [.55, 8.5, .3], at: P(i, sd * 8.55, 0, -2.85), color: o.wains || '#5a6a58', tex: 'planks' });
    boxes.push({ size: [.85, .35, .42], at: P(i, sd * 8.55, 7.55, -2.82), color: '#c8a86a' }); }   // pilasters + capitals
  if (o.pendants !== false) for (const sd of [-1, 1]) {                                     // visible light source, in frame
    boxes.push({ size: [.05, 2.0, .05], at: P(i, sd * 2.6, 6.5, -.5), color: '#2b2026', shape: 'cyl' });
    boxes.push({ size: [1.0, .5, 1.0], at: P(i, sd * 2.6, 5.05, -.5), color: '#2e5a44', shape: 'cyl' });
    boxes.push({ size: [.38, .3, .38], at: P(i, sd * 2.6, 4.78, -.5), color: '#ffe9a0', shape: 'cyl', ink: .01 });
    boxes.push({ size: [.9, .07, .9], at: P(i, sd * 2.6, 4.72, -.5), color: '#ffedb0', shape: 'cyl', ink: .008 }); }
  if (o.win !== false) { const wx = o.winX ?? -5.4;                                         // window curtains + valance
    for (const sd of [-1, 1]) boxes.push({ size: [.48, 3.05, .16], at: P(i, wx + sd * 1.58, 2.32, -2.82), color: o.curtain || '#8a5a6a', tex: 'cloth' });
    boxes.push({ size: [3.7, .42, .18], at: P(i, wx, 5.32, -2.82), color: o.curtain || '#8a5a6a', tex: 'cloth' }); }
  if (o.shelfL !== false) shelf(i, -6.9, o.jars);
  if (o.shelfR) shelf(i, 6.9, o.jars);
  boxes.push({ size: [.9, .9, .18], at: P(i, 4.4, 4.6, -2.85), color: '#f2ead8', shape: 'cyl' });          // wall clock
  boxes.push({ size: [.08, .55, .05], at: P(i, 4.4, 4.75, -2.72), color: '#2b2026', ink: .01 });
  if (o.win !== false) { const wx = o.winX ?? -5.4;                                                 // radiator under the window
    boxes.push({ size: [2.3, 1.15, .3], at: P(i, wx, .18, -2.78), color: '#d8d2c4', tex: 'cabinet' });
    for (let n = 0; n < 6; n++) boxes.push({ size: [.12, 1.0, .1], at: P(i, wx - .92 + n * .37, .26, -2.6), color: '#b8b0a0' });
    boxes.push({ size: [2.5, .1, .12], at: P(i, wx, .06, -2.62), color: '#8a8074', shape: 'cyl' }); }
  for (const cx of [-3.4, 3.4]) {                                                                   // wall panel mouldings
    boxes.push({ size: [3.5, .12, .08], at: P(i, cx, 4.95, -2.94), color: o.wains || '#5a6a58' });
    boxes.push({ size: [3.5, .12, .08], at: P(i, cx, 1.62, -2.94), color: o.wains || '#5a6a58' });
    for (const sd of [-1, 1]) boxes.push({ size: [.12, 3.45, .08], at: P(i, cx + sd * 1.72, 1.62, -2.94), color: o.wains || '#5a6a58' }); }
  for (const s of o.signs || []) signs.push({ text: s[0], x: C(i) + s[1], y: s[2], z: -2.8, w: s[3], h: s[4], bg: s[5] || '#f2ead8', fg: s[6] || '#8a2a2a' });
  for (const b of o.boxes || []) boxes.push({ size: b[0], at: P(i, b[1], b[2], b[3]), color: b[4], shape: b[5], tex: b[6], ry: b[7] });
  for (const t of o.tables || []) tables.push({ x: C(i) + t[0], z: t[1], w: t[2] || 3.4, d: 1.6, h: 1.15, color: '#8a623f' });
  for (const t of o.counters || []) counters.push({ x: C(i) + t[0], z: t[1], w: t[2] || 6, d: 1.4, h: 1.25, color: t[3] || '#7a9a8a', top: '#efe8dc' });
  for (const t of o.benches || []) benches.push({ x: C(i) + t[0], z: t[1], w: t[2] || 4.4, ry: t[3] || 0, color: '#7a4a3a' });
  for (const t of o.stools || []) stools.push({ x: C(i) + t[0], z: t[1], h: .55 });
}
const curtain = (i, col) => { for (let n = 0; n < 9; n++) boxes.push({ size: [.85, 7.6, .15], at: P(i, -4 + n, 0, -2.92), color: n % 2 ? col : '#5a2430' }); };
const dots = (i, dx, y) => {                  // 10-dot diffraction board: 5+5 glowing dots
  boxes.push({ size: [3.6, 2.6, .18], at: P(i, dx, y, -2.85), color: '#22303c' });
  for (let r = 0; r < 2; r++) for (let n = 0; n < 5; n++)
    boxes.push({ size: [.34, .34, .1], at: P(i, dx - 1.3 + n * .65, y + .55 + r * .85, -2.72), color: '#ffe9a0', ink: .01 });
};
const microscope = (i, dx, z) => {
  boxes.push({ size: [1.1, .22, .8], at: P(i, dx, 1.25, z), color: '#3a3f48' });
  boxes.push({ size: [.24, 1.15, .24], at: P(i, dx - .3, 1.45, z), color: '#4a505c', shape: 'cyl' });
  boxes.push({ size: [.34, 1.25, .34], at: P(i, dx + .12, 1.9, z), color: '#2c3038', shape: 'cyl' });
  boxes.push({ size: [.8, .1, .7], at: P(i, dx + .12, 1.72, z), color: '#8fa9bc' });
  boxes.push({ size: [.5, .3, .5], at: P(i, dx + .75, 1.25, z + .2), color: '#c8b890' });
};

// ---------- stage 3 hero dressing (env/dan-env-kit.glb proportions) ----------
const B = (i, size, dx, y, z, color, shape, tex, ry) =>
  boxes.push({ size, at: P(i, dx, y, z), color, shape, tex, ry });
function bankerLamp(i, dx, y, z) { B(i, [.42, .08, .42], dx, y, z, '#8a6a1e', 'cyl');
  B(i, [.07, .5, .07], dx, y + .08, z, '#8a6a1e', 'cyl');
  B(i, [.72, .3, .45], dx, y + .56, z, '#1e6a44', 'cyl'); B(i, [.5, .1, .3], dx, y + .5, z + .05, '#ffe9a0', null, null); }
function paperStack(i, dx, y, z, n = 3) { for (let s = 0; s < n; s++)
  B(i, [.85 - s * .07, .09, .62 - s * .05], dx, y + s * .095, z, s % 2 ? '#e8e2d2' : '#f6f0e0', null, null, s * 7 - 7); }
function filingCabinet(i, dx, z) { B(i, [1.15, 2.5, .75], dx, 0, z, '#6a7078', null, 'cabinet');
  B(i, [.8, .28, .55], dx, 2.5, z, '#a8402f'); }
function noticeBoard(i, dx, y) { B(i, [2.6, 1.9, .12], dx, y, -2.9, '#8a623f', null, 'planks');
  for (let n = 0; n < 6; n++) B(i, [.62, .78, .06], dx - .8 + (n % 3) * .8, y + .18 + (n > 2 ? .92 : 0), -2.82,
    ['#f6f0e0', '#f0d890', '#bfe0d8'][n % 3], null, null, n * 5 - 8); }
function lectern(i, dx, z) { B(i, [.95, 1.55, .7], dx, 0, z, '#6b4a32', null, 'planks');
  B(i, [1.1, .12, .82], dx, 1.55, z, '#8a623f'); B(i, [.72, .05, .55], dx, 1.67, z + .04, '#f6f0e0');
  B(i, [.06, 1.9, .06], dx + .85, 0, z + .25, '#2b2026', 'cyl'); B(i, [.3, .42, .3], dx + .72, 1.9, z + .25, '#4a505c', 'cyl'); }
function footlights(i) { for (let n = 0; n < 7; n++) { B(i, [.3, .22, .3], -4.5 + n * 1.5, 0, -.15, '#3a3f48', 'cyl');
    B(i, [.2, .16, .2], -4.5 + n * 1.5, .22, -.15, '#ffe9a0', 'cyl'); }
  B(i, [11.5, .16, .34], 0, 0, -.15, '#5a3a2a', null, 'planks'); }
function valance(i, col) { B(i, [9.6, .75, .22], 0, 7.35, -2.84, col, null, 'cloth');
  for (let n = 0; n < 17; n++) B(i, [.14, .3, .1], -4.4 + n * .55, 7.05, -2.8, '#d9a832', 'cyl'); }
function press(i, dx, z) { B(i, [.2, 1.9, 1.0], dx - .75, 0, z, '#3a3f48'); B(i, [.2, 1.9, 1.0], dx + .75, 0, z, '#3a3f48');
  B(i, [1.35, .62, .62], dx, 1.25, z, '#8fa9bc', 'cyl'); B(i, [1.35, .48, .48], dx, .55, z, '#2c3038', 'cyl');
  B(i, [1.1, .05, .95], dx, .98, z + .72, '#f6f0e0'); B(i, [.85, .85, 1.15], dx + 1.45, 0, z + .15, '#e8e2d2', 'cyl'); }
function beakers(i, dx, y, z) { for (let n = 0; n < 4; n++)
  B(i, [.3, .5 + (n % 2) * .22, .3], dx + n * .48, y, z, ['#7fb3c8', '#a8c8a0', '#e0c890', '#c898b0'][n], 'cyl'); }
function gasBottles(i, dx, z) { for (let n = 0; n < 3; n++) { B(i, [.48, 1.85, .48], dx + n * .56, 0, z,
    ['#3a6a8a', '#7a8a3a', '#8a5a3a'][n], 'cyl'); B(i, [.2, .24, .2], dx + n * .56, 1.85, z, '#c8c8c8', 'cyl'); } }
function officeDress(i) { bankerLamp(i, 1.95, 1.15, -1.72); paperStack(i, -.15, 1.15, -1.75);
  filingCabinet(i, -5.15, -2.35); B(i, [.62, .16, .5], 3.4, 1.72, -2.2, '#2b2026');          // hat on the coat stand
  B(i, [1.5, 2.0, .1], 3.1, 2.9, -2.9, '#2f4a5e'); B(i, [1.25, 1.75, .12], 3.1, 3.02, -2.88, '#d8e2dc'); }  // framed chart

// S1 office expulsion / S15 loop office (same dressing; v5: no verdict plaque —
// S15 carries the 10-dot evidence board on the wall instead, added below)
for (const i of [0, 14]) room(i, { wall: '#e3d3ae', sign: 'LAB DIRECTOR', shelfR: true, ground: 'boards', floor: '#b08a5e', tile: 3.2,
  wains: '#4a5a48', rug: '#8a3a34', glass: '#b8c8c0', tables: [[0, -1.35, 4.2]], stools: [[-2.6, .6]],
  signs: [['MATERIALS LAB', -1.7, 4.35, 2.4, .6, '#2f4a5e', '#f0e6cc']],
  boxes: [[[1.2, .5, .9], -1.4, 1.15, -.6, '#a8402f'], [[.9, .35, .7], 1.5, 1.15, -.7, '#2f5a7a'],
    [[.5, 1.5, .5], 3.4, 0, -2.2, '#7a8a7a', 'cyl'], [[1.4, 1.0, 1.1], -3.6, 0, .4, '#c8a870', null, 'planks']] });
officeDress(0); officeDress(14);
dots(14, 0, 2.55); // v5 finale evidence: the pattern itself on the office wall
// S2 corridor -> lab bench, microscope
room(1, { wall: '#cfd8c8', sign: 'LAB · 1982', jars: true, floor: '#c2cec0', tile: 1.8, wains: '#3e5a54',
  glass: '#a8c8d8', counters: [[1.8, -1.6, 6.5]], stools: [[1.8, -.2]],
  signs: [['AL–Mn', -2.3, 3.9, 2.4, .75, '#22303c', '#ffe9a0'], ['SAMPLE 7', 2.0, 3.9, 2.2, .7, '#f2ead8', '#2f4a5e']],
  boxes: [[[.8, .8, .8], -3.4, 1.25, -1.7, '#9ab8c8'], [[.6, 1.1, .6], 4.4, 1.25, -1.7, '#c89858', 'cyl'],
    [[2.2, 1.6, .2], -3.4, 2.6, -2.85, '#2e4038']] });
microscope(1, .95, -1.0); // v4: beside Dan's face, on counter edge
B(1, [4.6, .78, .55], 1.8, 4.75, -2.68, '#7a9a8a', null, 'cabinet');       // upper lab cabinets
gasBottles(1, -5.35, -2.35); beakers(1, 3.35, 1.25, -1.95);
B(1, [7.5, .16, .16], 1.4, 6.55, -2.82, '#8fa9bc'); B(1, [.34, .34, .2], 4.9, 6.42, -2.8, '#c84a3a', 'cyl');  // wall pipe + valve
// S3 lab close: 10-dot board vs the book
room(2, { wall: '#d8dcc4', sign: 'DIFFRACTION', jars: true, floor: '#b8c2ae', tile: 1.8, wains: '#3e5a54', counters: [[0, -1.7, 7]],
  signs: [['5-FOLD', -2.5, 4.5, 2.2, .75, '#22303c', '#ffe9a0'], ['AL–Mn', 2.3, 4.5, 2.0, .7, '#22303c', '#ffe9a0']] });
dots(2, -.6, 2.7); microscope(2, 2.6, -1.6);
beakers(2, -3.5, 1.25, -1.95); B(2, [7, .05, .55], 0, 0, -.55, '#c8a03a', null, 'stripes');   // hazard line
for (let n = 0; n < 5; n++) B(2, [.5, .07, .07], 1.35 - n * .42, 1.95 + n * .3, -2.5, '#2b2026');  // stepped cable to the screen
B(2, [2.2, 1.5, .1], -4.35, 3.1, -2.9, '#2e4038');                        // chalkboard
for (let n = 0; n < 4; n++) B(2, [1.7 - n * .25, .06, .05], -4.45, 4.25 - n * .32, -2.83, '#e8f0e8');
// S4 dome: stepped arch + star pattern, never repeats
room(3, { wall: '#e8dcbc', sign: 'PATTERN', win: false, ground: 'paving', floor: '#d8c096', tile: 3,
  wallTex: 'brick', wains: '#7a5a3a', rug: '#2a3a5e',
  signs: [['✦ ✦ ✦ ✦ ✦', 0, 4.55, 3.8, .85, '#2a3a5e', '#ffe9a0'], ['✦ ✦ ✦ ✦', 0, 3.55, 3.2, .8, '#2a3a5e', '#ffe9a0'],
    ['ARABESQUE', -2.7, 2.2, 2.4, .7, '#7a2e4a', '#f0d890']] });
for (let n = 0; n < 7; n++) { const a = Math.PI * n / 6;
  boxes.push({ size: [.95, .95, .18], at: P(3, Math.cos(a) * 4.6, 1.0 + Math.sin(a) * 3.9, -2.88), color: n % 2 ? '#c8a86a' : '#8ab0c0' }); }
for (let n = 0; n < 7; n++) { const a = Math.PI * n / 6;                  // inner arch ring
  B(3, [.62, .62, .2], Math.cos(a) * 3.55, 1.35 + Math.sin(a) * 3.05, -2.86, n % 2 ? '#8a2e4a' : '#d9a832'); }
for (const sd of [-1, 1]) { B(3, [.8, 5.6, .55], sd * 5.7, 0, -2.7, '#c8b490', null, 'brick');
  B(3, [1.1, .4, .75], sd * 5.7, 5.6, -2.68, '#c8a86a'); B(3, [1.1, .35, .75], sd * 5.7, 0, -2.68, '#c8a86a'); }  // columns
B(3, [4.8, .04, 4.8], 0, 0, .9, '#2a3a5e', 'cyl'); B(3, [3.7, .05, 3.7], 0, 0, .9, '#c8a86a', 'cyl');
B(3, [2.6, .06, 2.6], 0, 0, .9, '#7a2e4a', 'cyl');                        // floor medallion
// S5 office: professor vs the book
room(4, { wall: '#e3d3ae', sign: 'LAB DIRECTOR', shelfR: true, ground: 'boards', floor: '#b08a5e', tile: 3.2,
  wains: '#4a5a48', rug: '#8a3a34', glass: '#b8c8c0', tables: [[.6, -1.35, 4.2]],
  signs: [['MATERIALS LAB', -1.7, 4.35, 2.4, .6, '#2f4a5e', '#f0e6cc']] });
frameArt(4, .4, 3.0, 3.4, 1.9, '#22303c', true); // v5: dot-pattern chart, not a verdict
bankerLamp(4, 2.55, 1.15, -1.72); paperStack(4, .1, 1.15, -1.75, 4); filingCabinet(4, -5.15, -2.35);
// S6 corridor out: the book is right
room(5, { wall: '#d8cfc0', sign: 'CORRIDOR', doorX: -5.8, shelfL: false, ground: 'paving', floor: '#cbb894',
  tile: 2.6, wallTex: 'brick', wains: '#5a4a3a', rug: '#6a3a3a',
  signs: [['EXIT →', -5.8, 3.9, 2.2, .75, '#2f5a3e', '#f0e6cc']],
  boxes: [[[1.3, 1.0, 1.1], 3.8, 0, .2, '#c8a870', null, 'planks'], [[.9, .7, .9], 3.7, 1.0, .2, '#b89868', null, 'planks', 18]] });
noticeBoard(5, 2.4, 1.55); B(5, [1.95, 3.8, .14], 6.1, 0, -2.9, '#4a3226');
B(5, [1.6, 3.6, .16], 6.1, 0, -2.87, '#6b4a32', null, 'planks'); B(5, [.14, .14, .12], 6.65, 1.6, -2.78, '#d9a832');
for (const dx of [-2.6, 4.9]) { B(5, [.16, .5, .16], dx, 3.3, -2.82, '#8a6a1e', 'cyl');
  B(5, [.42, .34, .42], dx, 3.8, -2.8, '#ffe9a0', 'cyl'); }              // corridor sconces
// S7 Pauling hall entrance
room(6, { wall: '#d9c4b0', sign: 'CHEMISTRY', win: false, shelfL: false, ground: 'boards', floor: '#9a7248',
  tile: 3.4, wains: '#5a3436', rug: '#7a3040', benches: [[-3.6, 2.2, 4.4, 24], [3.6, 2.2, 4.4, -24]],
  signs: [['NOBEL ×2', 0, 4.15, 3.2, .9, '#8a6a1e', '#fff2cc']] });
curtain(6, '#7a3040');
lectern(6, 2.1, -1.6); footlights(6); valance(6, '#7a3040');
// S8 Pauling lecture
room(7, { wall: '#d9c4b0', sign: 'LECTURE', win: false, shelfL: false, ground: 'boards', floor: '#9a7248',
  tile: 3.4, wains: '#5a3436', rug: '#7a3040', benches: [[-3.6, 2.2, 4.4, 24], [3.6, 2.2, 4.4, -24]],
  signs: [['CHEMISTRY', 0, 4.35, 3.0, .8, '#2f4a5e', '#f0e6cc']] });
frameArt(7, -2.9, 3.1, 2.6, 1.7, '#2e4038', false); // chalkboard, lines only
curtain(7, '#7a3040');
lectern(7, 2.1, -1.6); footlights(7); valance(7, '#7a3040');
// S9 lecture loop + calendar years
room(8, { wall: '#d9c4b0', sign: 'LECTURE', win: false, shelfL: false, ground: 'boards', floor: '#9a7248',
  tile: 3.4, wains: '#5a3436', rug: '#7a3040', benches: [[-3.6, 2.2, 4.4, 24], [3.6, 2.2, 4.4, -24]],
  signs: [['1984', 2.6, 4.4, 1.9, .8, '#f6f0e0', '#2f4a5e'], ['1985', 2.6, 3.4, 1.9, .8, '#f6f0e0', '#2f4a5e'],
    ['1986', 2.6, 2.4, 1.9, .8, '#f6f0e0', '#2f4a5e']] });
frameArt(8, -2.9, 3.1, 2.6, 1.7, '#2e4038', false);
curtain(8, '#6a2a38');
lectern(8, 2.1, -1.6); footlights(8); valance(8, '#6a2a38');
paperStack(8, 4.5, 0, -2.2, 5);
// S10 journal office: the letter is handed back (acting, no plaque)
room(9, { wall: '#d5d8dc', sign: 'JOURNAL OFFICE', shelfR: true, ground: 'boards', floor: '#a8825c', tile: 3.2,
  wallTex: 'brick', wains: '#4a4e57', rug: '#3a4a5e', tables: [[0, -1.35, 4.4]],
  signs: [['MANUSCRIPTS', -2.0, 4.6, 2.8, .7, '#2f4a5e', '#f0e6cc']] ,
  boxes: [[[1.1, .45, .8], -1.5, 1.15, -.6, '#4a4e57'], [[.8, .6, .6], 1.6, 1.15, -.7, '#e8e2d2'], [[.5, .8, .5], 2.5, 1.15, -.6, '#a8402f', 'cyl']] });
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)                   // journal pigeonholes
  B(9, [.66, .52, .4], 3.95 + c * .72, 1.35 + r * .58, -2.72, ['#8a623f', '#a87c52', '#6b4a32'][(r + c) % 3], null, 'cabinet');
B(9, [.95, .32, .75], .15, 1.15, -1.62, '#3a3f48'); B(9, [.7, .5, .06], .15, 1.42, -1.82, '#f6f0e0');  // typewriter + sheet
paperStack(9, -2.9, 0, -2.1, 5); frameArt(9, -.4, 3.2, 3.2, 1.8, '#d8e2dc', true); // dot chart on journal wall
// S11 allies, reprints, press
room(10, { wall: '#e0d8c4', sign: 'REPRINTS', jars: true, floor: '#d0c4a4', tile: 2.2, wains: '#5a6a4a',
  rug: '#4a6a4a', tables: [[0, -1.2, 5.2]],
  signs: [['THE PRESS', 2.2, 4.7, 2.4, .7, '#22303c', '#f0e6cc']],
  boxes: [[[1.0, .3, .75], -1.2, 1.15, -.4, '#f2ead8'], [[1.0, .3, .75], .9, 1.15, -.5, '#e8e2d2', null, null, 14]] });
frameArt(10, -.6, 3.3, 3.6, 2.0, '#22303c', true); // v5: pattern chart over the reprint table
press(10, 5.15, -1.95); paperStack(10, -2.1, 1.15, -1.35, 4); paperStack(10, 2.3, 1.15, -1.3, 3);
B(10, [.9, .9, 1.2], -5.7, 0, -2.15, '#e8e2d2', 'cyl'); B(10, [.7, .7, 1.0], -5.6, .9, -2.1, '#f2ead8', 'cyl');  // paper rolls
// S12 phones round the world
room(11, { wall: '#d8e2dc', sign: 'TELEPHONES', winX: 5.4, floor: '#bccac2', tile: 2, wains: '#3a5a6a',
  rug: '#2f4a5e', glass: '#9fc4e0', curtain: '#3a5a7a', tables: [[-3.4, -.8, 2.6], [3.4, -.8, 2.6]],
  signs: [['☎ ☎ ☎', 0, 3.7, 3.8, 1.0, '#22303c', '#bfe8ff']] });
for (const dx of [-4.7, 4.7]) { B(11, [.62, 1.0, .3], dx, 1.95, -2.8, '#2c2c34');   // wall phones
  B(11, [.4, .4, .12], dx, 2.45, -2.62, '#d9a832', 'cyl'); B(11, [.16, .55, .16], dx - .42, 2.2, -2.72, '#2c2c34', 'cyl'); }
signs.push({ text: 'WORLD', x: C(11) - 3.1, y: 4.45, z: -2.8, w: 2.6, h: .75, bg: '#2a3a5e', fg: '#bfe8ff' });
B(11, [2.4, 1.5, .1], -3.1, 2.95, -2.9, '#7fb3c8');                       // world map board
for (const [dx, dy, w] of [[-5.0, 3.7, .8], [-4.1, 3.35, .6], [-3.8, 3.85, .5], [-4.7, 3.1, .45]])
  B(11, [w, .42, .06], dx, dy, -2.83, '#5f8a4a', 'cyl');
// S13 Nobel, 29 years
room(12, { wall: '#e6d9bc', sign: 'NOBEL 2011', win: false, shelfL: false, ground: 'boards', floor: '#a87c4c',
  tile: 3.4, wains: '#6a2430', rug: '#8a2432', benches: [[-3.6, 2.4, 4.4, 24], [3.6, 2.4, 4.4, -24]],
  signs: [['29 YEARS', 0, 4.25, 3.9, 1.05, '#8a6a1e', '#fff2cc'], ['CHEMISTRY', 0, 3.05, 3.6, .85, '#2f4a5e', '#f0e6cc']] });
curtain(12, '#8a2432');
lectern(12, 2.3, -1.6); footlights(12); valance(12, '#8a2432');
for (let n = 0; n < 13; n++) { const a = Math.PI * n / 12;                // gold garland arc
  B(12, [.26, .26, .12], Math.cos(a) * 5.2, 5.1 + Math.sin(a) * 1.9, -2.78, '#d9a832', 'cyl'); }
// v4: static confetti boxes deleted (sat on sign text all scene); post burst only
// S14 kitchen pan star
room(13, { wall: '#e8d6a8', sign: 'NON-STICK PAN', floor: '#e0d2ae', tile: 1.6, wains: '#7a9a8a',
  rug: '#c84a3a', glass: '#f0c890', curtain: '#c8843a', counters: [[1.6, -1.9, 7.5, '#7a9a8a']], tables: [[-3.2, .8, 2.8]], stools: [[-4.4, .8], [-2.0, .8]],
  signs: [['✦', 2.6, 2.9, 1.6, 1.3, '#22303c', '#ffe9a0']],
  boxes: [[[1.5, 3.7, 1.3], -5.6, 0, -2.2, '#e8ecee'],
    [[.55, .5, .55], .4, 1.25, -2.0, '#c84a3a', 'cyl']] });   // hero pan is foreground, below

B(13, [7.5, 1.55, .1], 1.6, 1.28, -2.92, '#a8c8b8', null, 'floor');      // kitchen tile backsplash
for (const dx of [4.85, 5.55]) { B(13, [.05, .5, .05], dx, 3.75, -2.8, '#2b2026', 'cyl');
  B(13, [.58, .58, .12], dx, 3.15, -2.8, '#4a505c', 'cyl'); }             // hanging pans
B(13, [2.2, .1, .45], -1.9, 3.35, -2.72, '#8a623f');
for (let n = 0; n < 5; n++) B(13, [.3, .48, .3], -2.75 + n * .44, 3.45, -2.72, BOOKC[n % 6], 'cyl');  // spice jars
for (let n = 0; n < 6; n++) B(13, [.16, .16, .06], -6.05 + (n % 3) * .45, 2.5 + (n > 2 ? .55 : 0), -1.52, BOOKC[n % 6], 'cyl');  // fridge magnets
B(13, [.55, .62, .55], -.55, 1.25, -2.0, '#8fa9bc', 'cyl'); B(13, [.3, .18, .3], -.55, 1.87, -2.0, '#2b2026', 'cyl');  // kettle
// S14 HERO PAN (pan-acting v2): the payoff is a foreground macro, not a counter
// prop. Island top y1.25 at z.95; pan Ø1.7 centred dx.45, handle reaching to
// Dan's hand at dx-.85; fried egg (white Ø.95 + yolk) centre dx.55; the
// quasicrystal coating reads as a 10-fold gold star ringed round the egg:
// 10 discs at r.68 + 10 radial spokes. In the 54.4 macro shot the pan spans
// ~the full frame width, egg/star centre-right, Dan's face upper-left.
B(13, [2.3, 1.25, 1.55], .25, 0, .95, '#7a9a8a', null, 'planks');        // kitchen island
B(13, [2.5, .1, 1.75], .25, 1.25, .95, '#efe8dc');                       // island top
B(13, [1.15, .1, 1.15], .45, 1.35, .95, '#3b3a40', 'cyl');               // burner
B(13, [.95, .07, .95], .45, 1.38, .95, '#e07a2e', 'cyl');                // flame ring peeking out
B(13, [1.7, .16, 1.7], .45, 1.45, .95, '#2e2c33', 'cyl');                // pan body
B(13, [1.52, .07, 1.52], .45, 1.58, .95, '#565a63', 'cyl');              // pan coating surface
B(13, [.95, .09, .24], -.72, 1.5, .95, '#2b2026');                       // handle to Dan's hand
B(13, [1.1, .07, 1.1], .55, 1.62, .9, '#f6f0e0', 'cyl');                 // egg white
B(13, [.46, .09, .46], .55, 1.67, .9, '#e8a81c', 'cyl');                  // yolk
for (let n = 0; n < 10; n++) { const a = n * Math.PI / 5;                 // 10-fold star
  B(13, [.17, .04, .17], .55 + Math.cos(a) * .68, 1.615, .9 + Math.sin(a) * .68, '#ffe9a0', 'cyl');
  B(13, [.34, .035, .1], .55 + Math.cos(a) * .56, 1.61, .9 + Math.sin(a) * .56, '#d9a832', null, null, -a * 180 / Math.PI); }
B(13, [.5, .16, .5], -.62, 1.35, 1.42, '#2f5a7a', 'cyl');                // bowl of the material
for (let n = 0; n < 5; n++) B(13, [.11, .08, .11], -.74 + (n % 3) * .13, 1.5, 1.36 + (n > 2 ? .14 : 0), '#ffe9a0', 'cyl');
B(13, [.62, .05, .16], 1.18, 1.37, 1.48, '#8a623f', null, null, -24);    // spatula handle
B(13, [.34, .05, .4], 1.42, 1.37, 1.34, '#4a505c', null, null, -24);     // spatula blade
signs.push({ text: '✦', x: C(13) + 1.28, y: 3.6, z: -2.8, w: .55, h: .55, bg: '#22303c', fg: '#ffe9a0' });


// ---------- env-v2 named dressing: 6-10 props/room inside the frame band ----------
// Back-wall props z<=-2.2, foreground depth at |x|>=4.3,z>=3.3 (cropped edges,
// fills the empty floor foreground); nothing on actor marks/paths or sign text.
function frameArt(i, dx, y, w, h, art, dotsArt) { B(i, [w, h, .1], dx, y, -2.9, '#4a3226', null, 'planks');
  B(i, [w - .24, h - .24, .12], dx, y + .12, -2.88, art);
  if (dotsArt) for (let n = 0; n < 5; n++) B(i, [.17, .17, .06], dx - w / 2 + .45 + n * (w - .9) / 4, y + h / 2 - .1, -2.8, '#ffe9a0', 'cyl');
  else for (let n = 0; n < 3; n++) B(i, [w - .7 - n * .3, .07, .05], dx - .1, y + h - .55 - n * .34, -2.8, '#5a6a72'); }
function sconce(i, dx, y = 3.7) { B(i, [.16, .55, .16], dx, y, -2.82, '#8a6a1e', 'cyl');
  B(i, [.46, .38, .46], dx, y + .52, -2.78, '#ffe9a0', 'cyl'); B(i, [.62, .1, .62], dx, y + .9, -2.78, '#8a6a1e', 'cyl'); }
function bin(i, dx, z, col = '#6a7078') { B(i, [.62, .95, .62], dx, 0, z, col, 'cyl'); B(i, [.68, .12, .68], dx, .92, z, '#4a505c', 'cyl');
  B(i, [.3, .22, .3], dx + .45, 0, z + .3, '#f6f0e0', 'cyl'); }                                     // waste bin + crumpled paper
function floorBooks(i, dx, z, n = 4) { for (let s = 0; s < n; s++)
  B(i, [.95 - s * .08, .24, .7 - s * .05], dx, s * .25, z, BOOKC[s % 6], null, null, s * 11 - 14); }
function crateFG(i, sd, col = '#c8a870') { B(i, [1.6, 1.15, 1.25], sd * 4.45, 0, 3.55, col, null, 'planks');
  B(i, [1.15, .8, .95], sd * 4.35, 1.15, 3.5, '#b89868', null, 'planks', sd * 14);
  B(i, [.8, .22, .6], sd * 4.3, 1.95, 3.45, BOOKC[sd > 0 ? 1 : 0], null, null, sd * -9); }           // foreground crate stack
function chairBack(i, dx, z, col = '#6b4a32') { B(i, [1.05, .16, .95], dx, .62, z, col, null, 'planks');
  B(i, [1.05, 1.25, .14], dx, .78, z - .42, col, null, 'planks'); B(i, [.85, .5, .08], dx, 1.35, z - .34, '#8a623f');
  for (const sx of [-1, 1]) B(i, [.13, .62, .13], dx + sx * .42, 0, z + .34, '#4a3226'); }
function deskSet(i, dx, y, z) { B(i, [.72, .3, .55], dx, y, z, '#2c2c34');                           // rotary phone
  B(i, [.42, .42, .12], dx, y + .3, z + .12, '#d9a832', 'cyl'); B(i, [.85, .16, .2], dx, y + .52, z, '#2c2c34');
  B(i, [.3, .42, .3], dx + .95, y, z + .1, '#a8402f', 'cyl');                                       // mug
  B(i, [.26, .4, .26], dx - .9, y, z + .08, '#2f5a7a', 'cyl');                                      // pencil cup
  for (let n = 0; n < 3; n++) B(i, [.05, .55, .05], dx - .97 + n * .08, y + .35, z + .08, BOOKC[n], 'cyl'); }
function calendar(i, dx, y) { B(i, [1.15, 1.5, .08], dx, y, -2.9, '#f6f0e0'); B(i, [1.15, .34, .1], dx, y + 1.16, -2.88, '#a8402f');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) B(i, [.13, .13, .04], dx - .38 + c * .19, y + .18 + r * .22, -2.84, '#8a9aa2'); }
function coatHooks(i, dx) { B(i, [1.7, .22, .12], dx, 3.15, -2.9, '#6b4a32', null, 'planks');
  for (let n = 0; n < 3; n++) { B(i, [.12, .3, .12], dx - .55 + n * .55, 2.9, -2.84, '#d9a832', 'cyl');
    if (n !== 1) { B(i, [.55, 1.15, .22], dx - .55 + n * .55, 1.72, -2.82, n ? '#5a4a6a' : '#4a5a48', null, 'cloth');
      B(i, [.62, .14, .5], dx - .55 + n * .55, 2.9, -2.8, '#2b2026', 'cyl'); } } }                   // coats + hats on hooks
function sheetsFloor(i, list) { for (const [dx, z, ry] of list) B(i, [.85, .035, .62], dx, .012, z, '#f6f0e0', null, null, ry); }
function chartGrid(i, dx, y, w = 2.0, h = 1.5) { B(i, [w, h, .09], dx, y, -2.9, '#e8e2d2');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++)
    B(i, [w / 8, h / 6.5, .05], dx - w / 2 + .28 + c * w / 6.4, y + .16 + r * h / 4.6, -2.84, BOOKC[(r + c) % 6]); }
function benchLamp(i, dx, y, z) { B(i, [.5, .1, .5], dx, y, z, '#3a3f48', 'cyl');                    // visible bench practical
  B(i, [.08, .95, .08], dx - .18, y + .1, z, '#3a3f48', 'cyl'); B(i, [.08, .08, .75], dx - .18, y + 1.02, z + .3, '#3a3f48');
  B(i, [.55, .34, .55], dx - .18, y + .72, z + .62, '#2e5a44', 'cyl'); B(i, [.36, .14, .36], dx - .18, y + .64, z + .62, '#ffe9a0', 'cyl'); }
function trayStack(i, dx, y, z) { for (let s = 0; s < 3; s++) { B(i, [1.05, .09, .78], dx, y + s * .3, z, '#8a623f', null, 'planks');
    B(i, [.9, .16, .64], dx, y + .09 + s * .3, z, '#f2ead8'); } }                                    // in/out trays
function aisleRunner(i, col) { stripes.push({ at: [C(i), 2.6], size: [2.5, 7.6], color: col, tex: 'sand', tile: 1.0, y: .01 });
  stripes.push({ at: [C(i), 2.6], size: [2.0, 7.6], color: '#e3d3ae', tex: 'sand', tile: 1.0, y: .014 }); }
function stageSteps(i) { B(i, [3.4, .28, 1.0], 0, 0, -.55, '#6b4a32', null, 'planks');
  B(i, [3.4, .28, .7], 0, .28, -.85, '#7a5638', null, 'planks'); B(i, [11.5, .5, .18], 0, 0, -.02, '#4a3226', null, 'planks'); }
function sideTable(i, dx, z) { B(i, [1.15, .12, .9], dx, 1.02, z, '#6b4a32', null, 'planks');
  for (const sx of [-1, 1]) B(i, [.13, 1.02, .13], dx + sx * .45, 0, z, '#4a3226');
  B(i, [.34, .55, .34], dx - .25, 1.14, z, '#bfe0d8', 'cyl'); B(i, [.26, .34, .26], dx + .3, 1.14, z + .1, '#f2ead8', 'cyl'); }  // pitcher + glass

// office x3 (0,4,14): framed print, calendar, coat hooks, chair, phone set, bin, floor books, crate, sheets
for (const i of [0, 4, 14]) { frameArt(i, -3.35, 3.15, 1.9, 1.45, '#22303c', true); calendar(i, 4.55, 2.15);
  coatHooks(i, -4.55); chairBack(i, i === 4 ? .6 : 0, -2.15); deskSet(i, -1.15, 1.15, -1.85);
  bin(i, 4.65, -2.25); floorBooks(i, -4.7, -1.55, 5); crateFG(i, 1); sheetsFloor(i, [[-3.1, 3.4, 18], [2.9, 4.1, -24], [.4, 4.7, 8]]); }
// lab (1): bench lamp, chart grid, sample trays, sink+faucet, extra stool, crate, cable trunking, bin
benchLamp(1, 4.35, 1.25, -2.0); chartGrid(1, 3.35, 3.3); trayStack(1, -.7, 1.25, -2.05);
B(1, [1.5, .3, 1.0], -.7, .95, -1.75, '#9ab8c8'); B(1, [.1, .7, .1], -1.25, 1.25, -2.15, '#c8c8c8', 'cyl');
B(1, [.1, .1, .6], -1.25, 1.92, -1.9, '#c8c8c8'); stools.push({ x: C(1) + 3.3, z: -.15, h: .55 });
crateFG(1, -1, '#9aa88e'); B(1, [9.5, .18, .14], 0, 2.05, -2.9, '#8fa9bc'); bin(1, -4.7, -2.25, '#3e5a54');
// labclose (2): oscilloscope, bench lamp, chart, sample boxes, stool, crate, bin, floor books
B(2, [1.35, 1.05, .95], -3.55, 1.25, -1.95, '#4a505c'); B(2, [.95, .72, .08], -3.65, 1.45, -1.45, '#9fe8c8');
for (let n = 0; n < 3; n++) B(2, [.16, .16, .1], -2.95, 1.42 + n * .3, -1.45, '#d9a832', 'cyl');
benchLamp(2, 4.45, 1.25, -2.0); chartGrid(2, 4.35, 3.55, 1.7, 1.25); floorBooks(2, 4.75, -1.5, 4);
stools.push({ x: C(2) - 3.5, z: -.1, h: .55 }); crateFG(2, 1, '#9aa88e'); bin(2, -4.75, -2.25, '#3e5a54');
sheetsFloor(2, [[2.6, 3.6, -16], [-2.8, 4.3, 22]]);
// dome (3): 3 hanging lanterns (the stars' source), tile band, cushion benches, brass posts, floor stars, niches
for (const dx of [-3.1, 3.1]) { B(3, [.05, 1.3, .05], dx, 6.9, -1.2, '#2b2026', 'cyl');
  B(3, [.46, .6, .46], dx, 6.32, -1.2, '#ffe9a0', 'cyl'); B(3, [.6, .12, .6], dx, 6.92, -1.2, '#8a6a1e', 'cyl');
  B(3, [.6, .1, .6], dx, 6.24, -1.2, '#8a6a1e', 'cyl'); }
for (let n = 0; n < 17; n++) B(3, [.46, .46, .08], -4.8 + n * .6, 1.52, -2.9, n % 2 ? '#2a3a5e' : '#c8a86a');
for (const sd of [-1, 1]) { B(3, [2.6, .55, 1.0], sd * 4.35, 0, -1.9, '#7a2e4a', null, 'cloth');
  B(3, [2.6, .3, .35], sd * 4.35, .55, -2.25, '#c8a86a', null, 'cloth'); frameArt(3, sd * 4.45, 3.0, 1.5, 1.9, '#2a3a5e', true);
  B(3, [.18, 1.15, .18], sd * 2.9, 0, 2.9, '#8a6a1e', 'cyl'); B(3, [.34, .3, .34], sd * 2.9, 1.15, 2.9, '#d9a832', 'cyl'); }
for (const [dx, z] of [[-2.2, 4.2], [1.8, 4.8], [3.6, 3.4], [-3.8, 3.2]])
  stripes.push({ at: [C(3) + dx, z], size: [.85, .85], color: '#c8a86a', y: .012, ry: 45 });
// corridor (5): bench, posters, handrail, door mat, bin, floor books, crate, sconce pair in frame
benches.push({ x: C(5) + 4.15, z: -2.15, w: 3.2, ry: 0, color: '#7a4a3a' });
frameArt(5, -3.3, 3.2, 1.7, 1.35, '#d8e2dc', true); frameArt(5, -.4, 3.35, 1.5, 1.2, '#f0d890', false);
B(5, [12.5, .14, .16], 0, 1.95, -2.86, '#8a623f', null, 'planks');
stripes.push({ at: [C(5) - 5.8, -.9], size: [2.6, 1.7], color: '#5a4a3a', tex: 'sand', tile: .9, y: .01 });
bin(5, -4.55, -2.3); floorBooks(5, 5.15, -1.35, 3); sconce(5, -4.35); sconce(5, 4.35); // v4: no corridor crateFG (hid fired man)
// hall x3 (6,7,8): sconces, stage steps/skirting, side table, aisle runner, curtain tiebacks, seat-back FG, crate
for (const i of [6, 7, 8]) { sconce(i, -4.6, 3.9); sconce(i, 4.6, 3.9); stageSteps(i); sideTable(i, -3.15, -1.75);
  aisleRunner(i, '#7a3040'); stools.push({ x: C(i) - 1.9, z: 3.1, h: .55 }); // v4: Dan aisle seat, no hall crateFG
  B(i, [5.2, .14, .3], 0, 6.75, 2.6, '#3a3f48'); for (let n = 0; n < 5; n++) B(i, [.34, .26, .34], -2 + n, 6.45, 2.6, '#ffe9a0', 'cyl'); // house-light bar = stage spot fixture
  for (const sd of [-1, 1]) { B(i, [.3, 1.5, .3], sd * 4.55, 1.1, -2.72, '#d9a832', 'cyl');
    B(i, [1.5, 1.05, .28], sd * 4.55, 0, 4.35, '#5a3436', null, 'cloth'); } }                        // tieback + foreground seat back
paperStack(6, -4.6, 0, -2.1, 4); paperStack(7, 4.6, 0, -2.1, 4);                                   // lecture notes stacks
// journal (9): desk lamp, trays, calendar, chair, bin, crate, sheets, coat hooks
bankerLamp(9, -2.15, 1.15, -1.8); trayStack(9, 2.85, 1.15, -1.95); calendar(9, -4.55, 2.3);
chairBack(9, 0, -2.15, '#4a4e57'); bin(9, 4.7, -2.25); crateFG(9, -1, '#a89880'); coatHooks(9, 4.55);
sheetsFloor(9, [[-2.7, 3.5, 14], [1.9, 4.2, -20], [3.8, 3.3, 30]]);
// press (10): hanging bulb over press, ink cans, drying rack+sheets, stool, crate, poster, bin, floor books
B(10, [.05, 1.9, .05], 5.15, 6.4, -1.6, '#2b2026', 'cyl'); B(10, [.42, .42, .42], 5.15, 6.0, -1.6, '#ffe9a0', 'cyl');
B(10, [.75, .3, .75], 5.15, 6.42, -1.6, '#2e5a44', 'cyl');
for (let n = 0; n < 4; n++) B(10, [.4, .55, .4], -3.6 + n * .55, 1.15, -1.85, BOOKC[n], 'cyl');
for (const sd of [-1, 1]) B(10, [.12, 2.6, .12], -4.35 + (sd > 0 ? 2.2 : 0), 0, -2.35, '#6b4a32');
B(10, [2.35, .12, .12], -3.25, 2.5, -2.35, '#6b4a32');
for (let n = 0; n < 3; n++) B(10, [.62, .85, .05], -3.95 + n * .72, 1.6, -2.33, '#f6f0e0', null, null, n * 6 - 6);
stools.push({ x: C(10) + 3.6, z: -.2, h: .55 }); crateFG(10, 1); frameArt(10, -3.4, 3.7, 1.8, 1.3, '#f6f0e0', false);
bin(10, -4.75, -1.6); floorBooks(10, 4.75, -.9, 3);
// phones (11): desk lamps x2, directory stacks, chairs, cable trunking, calendar, crate, bin, sheets
bankerLamp(11, -4.35, 1.15, -1.15); bankerLamp(11, 4.35, 1.15, -1.15);
floorBooks(11, -4.75, -2.2, 5); floorBooks(11, 4.75, -2.2, 4);
chairBack(11, -3.4, -1.85, '#3a5a6a'); chairBack(11, 3.4, -1.85, '#3a5a6a');
B(11, [11.5, .18, .14], 0, 1.7, -2.9, '#7a9ab0'); calendar(11, .2, 4.35);
crateFG(11, -1, '#8aa0a8'); bin(11, 4.85, -1.35, '#3a5a6a'); sheetsFloor(11, [[-2.2, 3.8, 12], [2.4, 4.4, -18]]);
// nobel (12): sconces, gold stanchions+rope, flower stands, stage steps, aisle runner, side table, crate
sconce(12, -4.6, 3.9); sconce(12, 4.6, 3.9); stageSteps(12); aisleRunner(12, '#8a2432'); sideTable(12, 3.3, -1.75);
for (const sd of [-1, 1]) { B(12, [.16, 1.25, .16], sd * 1.85, 0, 1.9, '#8a6a1e', 'cyl');
  B(12, [.32, .3, .32], sd * 1.85, 1.25, 1.9, '#d9a832', 'cyl');
  B(12, [.55, 1.5, .55], sd * 4.55, 0, -2.1, '#6a2430', null, 'planks');
  B(12, [.42, .6, .42], sd * 4.55, 1.5, -2.1, '#d8e2dc', 'cyl');
  for (let n = 0; n < 5; n++) B(12, [.3, .3, .3], sd * 4.55 - .35 + (n % 3) * .35, 2.05 + (n > 2 ? .3 : 0), -2.1, BOOKC[n], 'cyl'); }
B(12, [3.7, .14, .14], 0, 1.08, 1.9, '#8a2432', null, 'cloth'); crateFG(12, 1, '#a88a5a');
// kitchen (13): pendant over counter, utensil rail, fruit bowl, dish rack, oven front, towel, recipe card, crate, bin
B(13, [.05, 1.8, .05], 1.6, 6.5, -1.5, '#2b2026', 'cyl'); B(13, [.95, .48, .95], 1.6, 5.05, -1.5, '#c8843a', 'cyl');
B(13, [.4, .3, .4], 1.6, 4.78, -1.5, '#ffe9a0', 'cyl');
B(13, [3.4, .1, .1], 3.9, 3.05, -2.8, '#8a623f');
for (let n = 0; n < 4; n++) { B(13, [.07, .75, .07], 2.7 + n * .8, 2.3, -2.78, '#4a505c', 'cyl');
  B(13, [.22, .3, .08], 2.7 + n * .8, 2.02, -2.78, '#9aa4ac'); }                                      // hanging utensils
B(13, [.95, .32, .95], -3.2, 1.15, .8, '#7a9a8a', 'cyl');
for (let n = 0; n < 5; n++) B(13, [.34, .34, .34], -3.5 + (n % 3) * .32, 1.42 + (n > 2 ? .26 : 0), .8, ['#c84a3a', '#e0a83a', '#8ab84a'][n % 3], 'cyl');
B(13, [1.25, .14, .8], 4.6, 1.25, -1.95, '#8a623f', null, 'planks');
for (let n = 0; n < 4; n++) B(13, [.62, .62, .07], 4.25 + n * .24, 1.39, -1.95, '#f2ead8', 'cyl');    // dish rack plates
B(13, [1.7, 1.05, .12], .1, .08, -1.12, '#3b3a40'); B(13, [1.35, .62, .08], .1, .28, -1.05, '#565a63');
B(13, [1.45, .1, .1], .1, 1.02, -1.02, '#c8c8c8', 'cyl');                                           // oven front + handle
B(13, [.55, .95, .08], 1.35, .25, -1.08, '#c84a3a', null, 'cloth');                                 // tea towel
frameArt(13, -3.35, 3.35, 1.5, 1.15, '#f6f0e0', false); bin(13, -4.8, -1.5, '#7a9a8a'); // v4: no kitchen crateFG


// ---------- env-v5 (Araby: raise environment, Blender Forge proportions) ----------
// Forge assets generated 2026-12-14 in env/forge/{trophy,telephone,microscope,
// chalkboard} (prompt recognition imperfect: mug/table/abstract kinds — used
// for proportions only, dressing built in-engine like env-v2). All additions
// sit at frame edges / back wall / foreground corners, never on actor marks.
function trophyShelf(i, dx) { B(i, [2.2, .12, .55], dx, 3.1, -2.72, '#6b4a32', null, 'planks');
  for (let n = 0; n < 3; n++) { const x = dx - .7 + n * .7;
    B(i, [.34, .1, .34], x, 3.22, -2.72, '#4a3226'); B(i, [.12, .34, .12], x, 3.32, -2.72, '#d9a832', 'cyl');
    B(i, [.44, .42, .44], x, 3.66, -2.72, '#e8b83a', 'cyl'); B(i, [.5, .08, .5], x, 4.08, -2.72, '#d9a832', 'cyl'); } }
function diploma(i, dx, y) { B(i, [1.3, 1.0, .08], dx, y, -2.9, '#8a6a1e'); B(i, [1.12, .84, .1], dx, y + .08, -2.88, '#f6f0e0');
  B(i, [.3, .3, .06], dx, y + .18, -2.82, '#d9a832', 'cyl');
  for (let n = 0; n < 3; n++) B(i, [.8 - n * .18, .06, .04], dx, y + .62 - n * .16, -2.82, '#5a6a72'); }
function easelBoard(i, dx, z) { for (const sx of [-1, 1]) B(i, [.1, 2.6, .1], dx + sx * .85, 0, z, '#6b4a32', 'cyl');
  B(i, [2.0, 1.5, .1], dx, 1.15, z, '#2e4038'); B(i, [2.1, .1, .16], dx, 1.08, z + .04, '#8a623f');
  for (let n = 0; n < 4; n++) B(i, [1.5 - n * .22, .06, .05], dx - .1, 2.35 - n * .3, z + .07, '#e8f0e8'); }
function phoneTable(i, dx, z) { sideTable(i, dx, z); deskSet(i, dx, 1.14, z - .05); }
function globeStand(i, dx, z) { B(i, [.14, 1.15, .14], dx, 0, z, '#6b4a32', 'cyl');
  B(i, [.85, .85, .85], dx, 1.15, z, '#7fb3c8', 'cyl'); B(i, [.5, .4, .2], dx - .18, 1.45, z + .34, '#5f8a4a', 'cyl');
  B(i, [.4, .3, .2], dx + .22, 1.25, z + .36, '#c8a86a', 'cyl'); }
for (const i of [6, 7, 8, 12]) { trophyShelf(i, -4.6); diploma(i, 4.7, 3.3); }        // hall/Nobel honours
for (const i of [7, 8]) easelBoard(i, 4.55, -1.9);                                    // lecture chalkboards
phoneTable(11, -4.55, -1.6); phoneTable(11, 4.55, -1.6); globeStand(11, -4.7, .6);   // phones round world
globeStand(5, -4.7, -1.9); trophyShelf(0, 4.6); diploma(14, -4.7, 3.3); diploma(4, 4.7, 3.3);
microscope(1, 3.1, -1.55); microscope(2, -4.3, -1.55);                                // second bench scopes
for (const i of [0, 1, 2, 4, 5, 9, 10, 13, 14]) { sconce(i, -5.9); sconce(i, 5.9); }  // practical wall light
for (const i of [9, 10]) { floorBooks(i, 4.75, -1.4, 6); trayStack(i, 4.4, 0, -2.2); }
for (let n = 0; n < 6; n++) B(13, [.3, .55, .3], -4.9 + n * .44, 4.35, -2.72, BOOKC[n % 6], 'cyl'); // kitchen shelf jars
B(13, [2.9, .1, .45], -3.8, 4.28, -2.72, '#8a623f');
for (const i of [3, 6, 12]) for (const sd of [-1, 1]) chairBack(i, sd * 4.7, 3.4, '#5a3a2a'); // fg audience backs

// ---------- cast ----------
const cast = {}, acts = {};
const add = (id, spec, i, dx, z, ry) => { cast[id] = { spec, at: [C(i) + dx, z], ry }; };
const act = (id, clips = [], face = [], look = [], walk) => { acts[id] = { clips, face, look, ...(walk ? { walk } : {}) }; };
const lookAt = (i, dx, y, z, t = 0) => ({ t, at: P(i, dx, y, z), gaze: 'hold' }); // v4 B2: pupils never expire mid-scene
const AUD = ['townsperson', 'mara', 'greta', 'blind4_rosa', 'postman', 'ruby'];
function audience(i, t0, laugh, waveAt) { // v4 B3/B4: laugh releases <=1.2s; waves start on their word
  AUD.forEach((spec, n) => { const id = `aud${i}_${n}`, side = n < 3 ? -1 : 1;
    add(id, spec, i, side * (2.6 + (n % 3) * 1.25), 2.2, side * -28);
    const on = laugh ? t0 + .6 + n * .22 : (waveAt ?? t0 + .4) + n * .15;
    act(id, [{ clip: 'sit', t0: 0, params: { seat: .55 } },
      ...(laugh ? [{ clip: 'react', t0: t0 + .5 + n * .22, params: { kind: 'jolt', deg: 7, hold: 16, back: 8 } }] : []),
      ...(laugh === false ? [{ clip: 'wave', t0: on, params: { side: n % 2 ? 'L' : 'R', hold: 14 } }] : [])],
      [F(t0, 'open', 'up', 'smile'), F(on, laugh ? 'arc' : 'wide', 'up', laugh ? 'crescent' : 'o'),
       F(on + 1.1, 'open', 'up', 'smile')],
      [lookAt(i, 0, 2.6, -1, t0)]); });
}

// S1 0-5.6 office expulsion (manager / book / shame / OUT)
add('mgr1', 'boss', 0, 1.5, .2, -24); add('dan1', 'engineer', 0, -1.5, .7, 22); add('col1', 'blind2_ines', 0, -3.2, -.4, 14);
act('mgr1', [{ clip: 'point', t0: .55, params: { side: 'R', dir: [-.7, .05, .55] }, hold: 1.1, out: 5 },
  { clip: 'talk_hands', t0: 2.58, params: { dur: .8, side: 'R', seed: 3 } },
  { clip: 'shake', t0: 1.55, params: { side: 'R', count: 5, amp: .09 } },
  { clip: 'point', t0: 3.55, params: { side: 'L', dir: [-.55, .35, .6] }, hold: .8, out: 5 },
  { clip: 'point', t0: 4.7, params: { side: 'R', dir: [.85, .1, .45] }, hold: .9, out: 6 },
  { clip: 'akimbo', t0: 5.35, params: { side: 'L' } }],
  [F(0, 'angry', 'knit', 'grid'), F(1.54, 'wide', 'knit', 'o'), F(3.55, 'angry', 'knit', 'grid'), F(4.7, 'stare', 'knit', 'flat')],
  [lookAt(0, -1.5, 2.3, .7)]);
act('dan1', [{ clip: 'react', t0: 1.8, params: { kind: 'recoil', deg: 11, hold: 22, back: 9 } },
  { clip: 'react', t0: 3.77, params: { kind: 'slump', deg: 13, hold: 30, back: 10 } },
  { clip: 'react', t0: 4.75, params: { kind: 'jolt', deg: 9, hold: 14, back: 8 } }],
  [F(0, 'open', 'worried', 'tight'), F(1.8, 'wide', 'up', 'o'), F(3.77, 'sad', 'worried', 'frown'), F(4.75, 'wide', 'worried', 'tight')],
  [lookAt(0, 1.5, 2.4, .2), lookAt(0, 5.6, 2.2, -2.6, 4.8)]);
act('col1', [{ clip: 'react', t0: 3.6, params: { kind: 'jolt', deg: 8, hold: 18, back: 8 } }],
  [F(0, 'open', 'up', 'flat'), F(3.6, 'wide', 'worried', 'o'), F(4.8, 'sad', 'worried', 'tight')], [lookAt(0, 0, 2.3, .5)]);

// S2 5.6-10.3 corridor/lab: microscope, impossible thing
add('dan2', 'engineer', 1, -.4, .55, 18); add('col2', 's4_wire', 1, 4.3, .2, -18); // v4 A1 cast = walk start
act('dan2', [{ clip: 'point', t0: 5.87, params: { side: 'R', dir: [.7, .1, .5] }, hold: .6, out: 5 },
  { clip: 'lean_over', t0: 6.7, params: { deg: 26 } },
  { clip: 'react', t0: 8.16, params: { kind: 'recoil', deg: 15, hold: 34, back: 10 } },
  { clip: 'point', t0: 9.05, params: { side: 'R', dir: [.2, .3, .8] }, hold: 1.0, out: 6 }],
  [F(5.6, 'stare', 'knit', 'tight'), F(6.25, 'wide', 'up', 'o'), F(6.7, 'stare', 'knit', 'flat'), F(8.16, 'wide', 'up', 'o'), F(9.05, 'wide', 'up', 'smile'), F(9.6, 'open', 'up', 'smile')],
  [lookAt(1, .95, 2.3, -1.0, 5.6), lookAt(1, .95, 2.6, -2.6, 8.2)],
  [{ t0: 5.87, path: [[C(1) - .4, .55], [C(1) + 1.15, .1]], speed: 2.0, face: 12 }]);
act('col2', [{ clip: 'react', t0: 8.3, params: { kind: 'jolt', deg: 8, hold: 18, back: 8 } }],
  [F(5.6, 'half', 'down', 'flat'), F(8.3, 'wide', 'up', 'o')], [lookAt(1, 1.8, 2.2, .2, 5.6)]);

// S3 10.3-14.3 lab: atoms ordered, book says impossible
add('dan3', 'engineer', 2, -1.9, .7, 16); add('col3', 'br_w4', 2, 2.3, .5, -20);
act('dan3', [{ clip: 'point', t0: 10.9, params: { side: 'R', dir: [.35, .55, .5] }, hold: 1.6, out: 6 },
  { clip: 'point', t0: 11.37, params: { side: 'L', dir: [.2, .5, .6] }, hold: .5, out: 5 },
  { clip: 'shake', t0: 12.4, params: { side: 'R', count: 4, amp: .07 } },
  { clip: 'point', t0: 13.5, params: { side: 'L', dir: [.8, .35, .4] }, hold: .7, out: 5 }],
  [F(10.3, 'wide', 'up', 'smile'), F(11.63, 'stare', 'knit', 'tight'), F(13.01, 'angry', 'knit', 'grid')],
  [lookAt(2, -.6, 3.6, -2.7, 10.3), lookAt(2, 3.9, 3.6, -2.7, 13.0)]);
act('col3', [{ clip: 'shake', t0: 13.1, params: { side: 'both', count: 3, amp: .05 } },
  { clip: 'react', t0: 13.53, params: { kind: 'recoil', deg: 10, hold: 20, back: 8 } }],
  [F(10.3, 'open', 'up', 'flat'), F(12.38, 'wide', 'worried', 'o'), F(13.53, 'stare', 'knit', 'tight'), F(14.0, 'open', 'up', 'flat')], [lookAt(2, -.6, 3.4, -2.7, 10.3)]);

// S4 14.3-18.5 dome: regular, never repeats
add('dan4', 'engineer', 3, -.6, 1.0, 8); add('col4a', 'mara', 3, -3.4, .4, 26); add('col4b', 'townsperson', 3, 2.8, .4, -24);
act('dan4', [{ clip: 'point', t0: 14.68, params: { side: 'R', dir: [-.5, .8, .3] }, hold: 1.2, out: 6 },
  { clip: 'point', t0: 16.0, params: { side: 'L', dir: [.6, .75, .3] }, hold: 1.0, out: 6 },
  { clip: 'talk_hands', t0: 15.16, params: { dur: .5, side: 'R', seed: 4 } },
  { clip: 'shake', t0: 17.3, params: { side: 'both', count: 4, amp: .08 } }],
  [F(14.3, 'wide', 'up', 'o'), F(15.68, 'wide', 'up', 'smile'), F(16.87, 'stare', 'knit', 'smile'), F(18.0, 'open', 'up', 'smile')],
  [lookAt(3, -3, 5.6, -2.5, 14.3), lookAt(3, 3, 5.6, -2.5, 16.0), lookAt(3, 0, 4.2, -2.7, 17.3)]);
for (const [id, dx] of [['col4a', -3.4], ['col4b', 2.8]])
  act(id, [{ clip: 'react', t0: 15.7, params: { kind: 'recoil', deg: 9, hold: 26, back: 9 } }],
    [F(14.3, 'open', 'up', 'flat'), F(15.7, 'wide', 'up', 'o'), F(17.3, 'wide', 'worried', 'tight')],
    [lookAt(3, -dx * .6, 5.4, -2.5, 14.3)]);

// S5 18.5-22.0 professor: not in the book
add('dan5', 'engineer', 4, -1.45, .8, 20); add('mgr5', 'boss', 4, 1.45, .1, -22);
act('dan5', [{ clip: 'react', t0: 18.93, params: { kind: 'recoil', deg: 9, hold: 20, back: 8 } },
  { clip: 'point', t0: 20.4, params: { side: 'L', dir: [.75, .3, .5] }, hold: .6, out: 6 },
  { clip: 'react', t0: 21.15, params: { kind: 'slump', deg: 11, hold: 26, back: 9 } }],
  [F(18.5, 'stare', 'knit', 'tight'), F(19.14, 'angry', 'knit', 'grid'), F(20.88, 'wide', 'knit', 'o')],
  [lookAt(4, 1.45, 2.4, .1, 18.5), lookAt(4, 0, 3.9, -2.7, 20.6)]);
act('mgr5', [{ clip: 'point', t0: 18.61, params: { side: 'R', dir: [-.7, .1, .55] }, hold: .7, out: 5 },
  { clip: 'akimbo', t0: 19.14, params: { side: 'both' } },
  { clip: 'shake', t0: 20.01, params: { side: 'R', count: 5, amp: .09 } },
  { clip: 'point', t0: 20.88, params: { side: 'L', dir: [-.6, .3, .55] }, hold: .7, out: 6 }],
  [F(18.5, 'angry', 'knit', 'flat'), F(19.14, 'wide', 'up', 'o'), F(20.88, 'angry', 'knit', 'grid')], [lookAt(4, -1.45, 2.3, .8, 18.5)]);

// S6 22.0-26.4 walked out, book is right, man fired
add('dan6', 'engineer', 5, -1.6, .7, -14); add('col6a', 'blind2_ines', 5, 4.6, -.3, -30); add('col6b', 's4_wire', 5, .6, -.5, 24); // v4 A3 cast = walk start
act('dan6', [{ clip: 'react', t0: 22.42, params: { kind: 'slump', deg: 12, hold: 40, back: 10 } },
  { clip: 'shake', t0: 23.14, params: { side: 'R', count: 4, amp: .07 } },
  { clip: 'react', t0: 24.82, params: { kind: 'jolt', deg: 7, hold: 14, back: 8 } },
  { clip: 'react', t0: 25.31, params: { kind: 'jolt', deg: 9, hold: 18, back: 8 } }],
  [F(22.0, 'sad', 'worried', 'frown'), F(23.97, 'half', 'worried', 'tight'), F(25.31, 'wide', 'worried', 'o'), F(25.75, 'sad', 'worried', 'frown')],
  [lookAt(5, -5.8, 2.2, -2.6, 22.0), lookAt(5, -3.2, 2.4, 8, 25.0)], // face to camera on مطرود
  [{ t0: 22.1, path: [[C(5) - 1.6, .7], [C(5) - 4.4, .1]], speed: 1.7, face: -38 }]);
for (const id of ['col6a', 'col6b'])
  act(id, [{ clip: 'react', t0: 24.36, params: { kind: 'recoil', deg: 8, hold: 22, back: 8 } }],
    [F(22.0, 'open', 'up', 'flat'), F(24.36, 'smug', 'on', 'smirk'), F(25.31, 'half', 'down', 'flat')],
    [lookAt(5, 1.2, 4.2, -2.7, 22.0), lookAt(5, -3, 2.0, .5, 24.8)]);

// S7 26.4-30.3 Pauling arrives, Nobel x2
add('paul7', 'tycoon', 6, -2.2, -.6, 0); add('dan7', 'engineer', 6, -1.9, 3.1, 24); // v4 A4 aisle seat, neighbours behind
audience(6, 26.4, null);
act('paul7', [{ clip: 'point', t0: 26.81, params: { side: 'R', dir: [.3, .3, .85] }, hold: .6, out: 5 },
  { clip: 'talk_hands', t0: 27.35, params: { dur: .9, side: 'R', seed: 7 } },
  { clip: 'raise_prop', t0: 28.92, params: { side: 'R', to: 'up', prop: 'medal7' }, hold: 1.2, out: 7 },
  { clip: 'raise_prop', t0: 29.3, params: { side: 'R', to: 'up', prop: 'medal7' }, hold: 1.2, out: 7 },
  { clip: 'wave', t0: 29.68, params: { side: 'L', hold: 12 } }],
  [F(26.4, 'smug', 'on', 'smirk'), F(27.72, 'open', 'up', 'smile'), F(28.92, 'wide', 'up', 'smile'), F(29.68, 'wide', 'up', 'crescent'), F(30.15, 'open', 'up', 'smile')],
  [lookAt(6, 0, 2.6, 8, 26.4)],
  [{ t0: 26.51, path: [[C(6) - 2.2, -.6], [C(6), -1.1]], speed: 1.7, face: 6 }]);
act('dan7', [{ clip: 'sit', t0: 0, params: { seat: .55 } },
  { clip: 'react', t0: 29.22, params: { kind: 'slump', deg: 10, hold: 26, back: 9 } }],
  [F(26.4, 'open', 'worried', 'tight'), F(29.22, 'sad', 'worried', 'frown')], [lookAt(6, 0, 2.7, -1.1, 26.4)]);

// S8 30.3-34.4 Pauling lecture denial (acting)
add('paul8', 'tycoon', 7, 0, -1.1, 0); add('dan8', 'engineer', 7, -1.9, 3.1, 24);
audience(7, 30.3, true);
act('paul8', [{ clip: 'point', t0: 30.62, params: { side: 'R', dir: [.3, .35, .85] }, hold: 1.1, out: 5 },
  { clip: 'shake', t0: 32.02, params: { side: 'R', count: 6, amp: .11 } },
  { clip: 'point', t0: 33.34, params: { side: 'L', dir: [-.6, .2, .7] }, hold: .9, out: 6 }],
  [F(30.3, 'angry', 'knit', 'grid'), F(31.78, 'stare', 'knit', 'flat'), F(33.34, 'smug', 'on', 'smirk')],
  [lookAt(7, -2, 2.2, 6, 30.3), lookAt(7, -1.9, 1.9, 3.1, 33.3)]);
act('dan8', [{ clip: 'sit', t0: 0, params: { seat: .55 } },
  { clip: 'react', t0: 32.02, params: { kind: 'slump', deg: 14, hold: 44, back: 10 } },
  { clip: 'hand_to_temple', t0: 33.4, params: { side: 'R', hold: 20 } }],
  [F(30.3, 'wide', 'worried', 'o'), F(32.02, 'sad', 'worried', 'frown'), F(33.74, 'half', 'worried', 'tight')],
  [lookAt(7, 0, 2.7, -1.1, 30.3), lookAt(7, -1.9, .8, 4.5, 33.4)]);

// S9 34.4-39.3 repeat every lecture, 2 years, nobody believes
add('paul9', 'tycoon', 8, -.8, -1.1, 8); add('dan9', 'engineer', 8, -1.9, 3.1, 24);
audience(8, 34.4, true);
act('paul9', [{ clip: 'point', t0: 34.79, params: { side: 'R', dir: [.3, .35, .85] }, hold: .8, out: 5 },
  { clip: 'point', t0: 35.86, params: { side: 'L', dir: [-.5, .3, .75] }, hold: .8, out: 5 },
  { clip: 'shake', t0: 37.26, params: { side: 'both', count: 4, amp: .08 } },
  { clip: 'point', t0: 38.33, params: { side: 'R', dir: [-.5, .2, .75] }, hold: .5, out: 5 },
  { clip: 'shake', t0: 38.67, params: { side: 'L', count: 4, amp: .08 } }],
  [F(34.4, 'angry', 'knit', 'grid'), F(36.04, 'stare', 'knit', 'flat'), F(37.26, 'angry', 'knit', 'grid'), F(38.33, 'smug', 'on', 'smirk'), F(38.67, 'stare', 'knit', 'flat')],
  [lookAt(8, 0, 2.4, 7, 34.4)]);
act('dan9', [{ clip: 'sit', t0: 0, params: { seat: .55 } },
  { clip: 'react', t0: 37.26, params: { kind: 'slump', deg: 13, hold: 48, back: 10 } }],
  [F(34.4, 'sad', 'worried', 'tight'), F(37.59, 'half', 'worried', 'frown'), F(38.67, 'sad', 'worried', 'frown')],
  [lookAt(8, 4.5, 3.6, -2.7, 34.4), lookAt(8, -.8, 2.7, -1.1, 37.3)]);

// S10 39.3-42.1 journal: letter handed back
add('ed10', 'blind2_ines', 9, 1.35, -.1, -20); add('dan10', 'engineer', 9, -1.6, .8, 20);
act('ed10', [{ clip: 'point', t0: 39.73, params: { side: 'L', dir: [-.6, .1, .6] }, hold: .5, out: 5 },
  { clip: 'knock', t0: 40.28, params: { side: 'R', to: [-.2, .35, .75], rise: 5, back: 4 } },
  { clip: 'shake', t0: 40.93, params: { side: 'L', count: 4, amp: .07 } },
  { clip: 'point', t0: 41.26, params: { side: 'R', dir: [-.7, .15, .6] }, hold: .7, out: 5 }],
  [F(39.3, 'half', 'down', 'flat'), F(39.73, 'stare', 'knit', 'tight'), F(40.93, 'angry', 'knit', 'grid')],
  [lookAt(9, -1.6, 2.3, .8, 39.3), lookAt(9, 0, 1.3, -.4, 40.2)]);
act('dan10', [{ clip: 'react', t0: 40.4, params: { kind: 'jolt', deg: 10, hold: 16, back: 8 } },
  { clip: 'react', t0: 41.26, params: { kind: 'slump', deg: 13, hold: 26, back: 10 } }],
  [F(39.3, 'open', 'up', 'smile'), F(40.4, 'wide', 'up', 'o'), F(41.26, 'sad', 'worried', 'frown')],
  [lookAt(9, 1.35, 2.4, -.1, 39.3), lookAt(9, -.4, 4.0, -2.7, 41.3)]);

// S11 42.1-45.3 allies' hands, reprints, press
add('dan11', 'engineer', 10, -1.6, .9, 18); add('ally11a', 'walter', 10, 1.2, .3, -18);
add('ally11b', 'inspector', 10, 2.5, .7, -30); add('ally11c', 'br_w4', 10, -3.1, .5, 28);
act('dan11', [{ clip: 'point', t0: 42.91, params: { side: 'R', dir: [.6, .2, .7] }, hold: 1.0, out: 5 },
  { clip: 'talk_hands', t0: 42.42, params: { dur: .5, side: 'R', seed: 11 } },
  { clip: 'raise_prop', t0: 44.17, params: { side: 'R', to: 'up', prop: 'paper11' }, hold: 1.0, out: 7 },
  { clip: 'raise_prop', t0: 44.5, params: { side: 'R', to: 'up', prop: 'paper11' }, hold: 1.0, out: 7 },
  { clip: 'hop_bounce', t0: 44.69, params: { height: .3, count: 2 } }],
  [F(42.1, 'stare', 'knit', 'tight'), F(43.41, 'wide', 'up', 'smile'), F(44.69, 'wide', 'up', 'crescent'), F(45.15, 'open', 'up', 'smile')],
  [lookAt(10, 1.2, 2.4, .3, 42.1), lookAt(10, -.6, 4.2, -2.7, 44.7)]);
for (const [id, t] of [['ally11a', 43.15], ['ally11b', 43.41], ['ally11c', 42.91]])
  act(id, [{ clip: 'raise_prop', t0: t, params: { side: 'R', to: 'chest', prop: 'paper_' + id }, hold: 1.4, out: 7 },
    { clip: 'wave', t0: 44.75, params: { side: 'L', hold: 12 } }],
    [F(42.1, 'open', 'up', 'flat'), F(t, 'wide', 'up', 'smile'), F(44.69, 'wide', 'up', 'crescent'), F(45.15, 'open', 'up', 'smile')],
    [lookAt(10, -1.6, 2.3, .9, 42.1)]);

// S12 45.3-49.5 phones round the world
add('dan12', 'engineer', 11, 0, 1.0, 0);
[['ph12a', 'mara', -2.8, .3, 30], ['ph12b', 'townsperson', 2.8, .3, -30],
 ['ph12c', 'blind4_rosa', -2.1, -.7, 20], ['ph12d', 'postman', 2.1, -.7, -20]].forEach(([id, spec, dx, z, ry], n) => {
  add(id, spec, 11, dx, z, ry);
  act(id, [{ clip: 'raise_prop', t0: 45.71 + n * .3, params: { side: 'R', to: [.68, 2.18, .12], prop: 'phone' + n }, hold: 2.6, out: 8 }, // phone to ear
    { clip: 'wave', t0: 47.86 + n * .15, params: { side: 'L', hold: 14 } }],
    [F(45.3, 'open', 'up', 'flat'), F(45.71 + n * .3, 'wide', 'up', 'o'), F(47.86, 'wide', 'up', 'crescent'), F(48.9, 'open', 'up', 'smile')],
    [lookAt(11, 0, 2.4, 1.0, 45.3)]); });
act('dan12', [{ clip: 'react', t0: 45.71, params: { kind: 'recoil', deg: 10, hold: 22, back: 9 } },
  { clip: 'hop_bounce', t0: 47.86, params: { height: .34, count: 3 } },
  { clip: 'wave', t0: 48.55, params: { side: 'both', hold: 16 } }],
  [F(45.3, 'open', 'worried', 'tight'), F(45.71, 'wide', 'up', 'o'), F(47.86, 'wide', 'up', 'crescent'), F(48.9, 'open', 'up', 'smile')],
  [lookAt(11, -2.8, 2.4, .3, 45.3), lookAt(11, 2.8, 2.4, .3, 46.7), lookAt(11, 0, 4.1, -2.7, 48.6)]);

// S13 49.5-52.3 29 years, Nobel
add('dan13', 'engineer', 12, 0, -.6, 0); add('phot13', 'proof_june', 12, -2.6, 1.2, 26);
audience(12, 49.5, false, 51.1); // waves on خد نوبل, not before
act('dan13', [{ clip: 'point', t0: 49.64, params: { side: 'L', dir: [-.4, .5, .6] }, hold: .5, out: 5 },
  { clip: 'react', t0: 50.13, params: { kind: 'slump', deg: 9, hold: 24, back: 9 } },
  { clip: 'raise_prop', t0: 51.1, params: { side: 'R', to: 'up', prop: 'medal13' }, hold: 1.1, out: 8 },
  { clip: 'raise_prop', t0: 51.45, params: { side: 'R', to: 'up', prop: 'medal13' }, hold: 1.1, out: 8 },
  { clip: 'wave', t0: 51.79, params: { side: 'L', hold: 14 } }],
  [F(49.5, 'half', 'worried', 'smile'), F(50.58, 'wide', 'up', 'o'), F(51.1, 'wide', 'up', 'crescent'), F(52.0, 'open', 'up', 'smile')],
  [lookAt(12, 0, 4.6, -2.7, 49.5), lookAt(12, 0, 2.6, 8, 51.2)]);
act('phot13', [{ clip: 'raise_prop', t0: 51.15, params: { side: 'R', to: 'chest', prop: 'cam13' }, hold: 1.0, out: 7 }],
  [F(49.5, 'open', 'up', 'smile'), F(51.15, 'stare', 'knit', 'smile')], [lookAt(12, 0, 2.5, -.6, 49.5)]);

// S14 52.3-55.9 kitchen pan, the star in the coating (pan-acting v2).
// Dan owns all 10 words (render.mjs OWNERS dan14=10, visemes on); a face key,
// a body clip and a held gaze land on EVERY word start (voice-words.json):
//   والمواد 52.37 point L at star   اللي 52.76 lean over pan
//   اكتشفها 53.02 point L at egg    بتدخل 53.40 flick material bowl->pan
//   دلوقتي 53.66 hop + gaze camera  في 54.23 lean in, gaze egg
//   الطاسة 54.40 macro cut: point L down at pan, wide eyes (no arc)
//   اللي 54.66 talk_hands R         بتطبخ 54.86 shake L = shake the pan
//   فيها 54.94 point at star + hop, gaze camera; wave fills the tail.
add('dan14', 'engineer', 13, -.35, .55, 16); add('cook14', 'chef', 13, 1.35, -.9, -22);
const PAN = [13, .55, 1.66, .9], CAM14 = [13, .2, 2.5, 9];
act('dan14', [{ clip: 'point', t0: 52.37, params: { side: 'L', dir: [.85, -.3, .45] }, hold: .3, out: 5 },
  { clip: 'lean_over', t0: 52.76, params: { deg: 15 } },
  { clip: 'point', t0: 53.02, params: { side: 'L', dir: [.9, -.38, .4] }, hold: .28, out: 5 },
  { clip: 'flick_toss', t0: 53.4, params: { side: 'L', hold: 6 } },
  { clip: 'lean_back', t0: 53.6, params: { to: 0 } },
  { clip: 'hop_bounce', t0: 53.66, params: { height: .2, count: 1 } },
  { clip: 'lean_over', t0: 54.23, params: { deg: 14 } },
  { clip: 'lean_back', t0: 54.4, params: { to: 0 } },
  { clip: 'point', t0: 54.4, params: { side: 'L', dir: [.85, -.45, .4] }, hold: .18, out: 5 },
  { clip: 'talk_hands', t0: 54.66, params: { dur: .55, side: 'R', seed: 14 } },
  { clip: 'shake', t0: 54.86, params: { side: 'L', count: 4, amp: .08 } },
  { clip: 'point', t0: 54.94, params: { side: 'L', dir: [.85, -.35, .45] }, hold: .5, out: 6 },
  { clip: 'hop_bounce', t0: 55.0, params: { height: .22, count: 1 } },
  { clip: 'wave', t0: 55.3, params: { side: 'R', hold: 10 } }],
  [F(52.3, 'open', 'up', 'smile', false), F(52.37, 'wide', 'up', 'o', false),
   F(52.76, 'stare', 'knit', 'smile', false), F(53.02, 'wide', 'up', 'smile', false),
   F(53.4, 'wide', 'up', 'o', false), F(53.66, 'wide', 'up', 'smile', false),
   F(54.23, 'stare', 'knit', 'tight', false), F(54.4, 'wide', 'up', 'o', false),
   F(54.66, 'open', 'up', 'smile', false), F(54.86, 'wide', 'knit', 'smile', false),
   F(54.94, 'open', 'up', 'crescent', false), F(55.5, 'open', 'up', 'smile', false)],
  [{ ...lookAt(...PAN, 52.3), gaze: 'hold' }, { ...lookAt(...PAN, 53.02), gaze: 'hold' },
   { ...lookAt(...CAM14, 53.66), gaze: 'hold' }, { ...lookAt(...PAN, 54.23), gaze: 'hold' },
   { ...lookAt(...PAN, 54.4), gaze: 'hold' }, { ...lookAt(...CAM14, 54.94), gaze: 'hold' }]);
act('cook14', [{ clip: 'point', t0: 52.37, params: { side: 'R', dir: [-.8, -.3, .5] }, hold: .9, out: 6 },
  { clip: 'react', t0: 53.4, params: { kind: 'jolt', deg: 9, hold: 16, back: 8 } },
  { clip: 'wave', t0: 53.66, params: { side: 'R', hold: 12 } }],
  [F(52.3, 'open', 'up', 'flat', false), F(53.4, 'wide', 'up', 'o', false),
   F(53.66, 'open', 'up', 'smile', false)],
  [{ ...lookAt(...PAN, 52.3), gaze: 'hold' }]);

// S15 55.9-61.07 loop office: he was right (evidence board, acting)
add('mgr15', 'boss', 14, 1.5, .2, -24); add('dan15', 'engineer', 14, -1.5, .7, 22); add('col15', 'blind2_ines', 14, -2.9, -.4, 14);
act('dan15', [{ clip: 'react', t0: 57.31, params: { kind: 'slump', deg: 10, hold: 26, back: 9 } },
  { clip: 'react', t0: 58.37, params: { kind: 'jolt', deg: 8, hold: 20, back: 8 } }, // listener: mgr15 owns مستحيلة
  { clip: 'point', t0: 59.44, params: { side: 'R', dir: [.7, .35, .55] }, hold: .7, out: 6 },
  { clip: 'hop_bounce', t0: 60.24, params: { height: .26, count: 2 } },
  { clip: 'point', t0: 60.81, params: { side: 'R', dir: [.7, .4, .55] }, hold: .4, out: 5 }],
  [F(55.9, 'sad', 'worried', 'tight'), F(58.37, 'wide', 'up', 'o'), F(59.76, 'wide', 'up', 'smile'), F(60.81, 'wide', 'up', 'o')], // eyes open on الصح/غلط
  [lookAt(14, 1.5, 2.4, .2, 55.9), lookAt(14, 0, 3.8, -2.7, 60.2)]);
act('mgr15', [{ clip: 'point', t0: 56.0, params: { side: 'R', dir: [-.7, .1, .55] }, hold: .6, out: 5 },
  { clip: 'shake', t0: 56.66, params: { side: 'R', count: 4, amp: .08 } },
  { clip: 'point', t0: 57.31, params: { side: 'L', dir: [-.65, .2, .55] }, hold: .6, out: 5 },
  { clip: 'shake', t0: 57.67, params: { side: 'both', count: 3, amp: .06 } },
  { clip: 'point', t0: 58.37, params: { side: 'R', dir: [-.7, .35, .55] }, hold: .7, out: 6 }, // مستحيلة
  { clip: 'react', t0: 60.24, params: { kind: 'recoil', deg: 8, hold: 22, back: 9 } },
  { clip: 'shake', t0: 60.6, params: { side: 'both', count: 5, amp: .09 } }],
  [F(55.9, 'angry', 'knit', 'grid'), F(57.31, 'stare', 'knit', 'grid'), F(58.37, 'wide', 'up', 'o'), F(59.44, 'wide', 'up', 'o'), F(60.73, 'stare', 'knit', 'tight')],
  [lookAt(14, -1.5, 2.3, .7, 55.9), lookAt(14, -.5, 2.6, 6, 60.35)]); // recoil small, gaze camera-side
act('col15', [{ clip: 'react', t0: 59.76, params: { kind: 'jolt', deg: 9, hold: 24, back: 8 } },
  { clip: 'wave', t0: 60.3, params: { side: 'R', hold: 14 } }],
  [F(55.9, 'sad', 'worried', 'tight'), F(59.76, 'wide', 'up', 'o'), F(60.3, 'wide', 'up', 'crescent'), F(60.9, 'open', 'up', 'smile')],
  [lookAt(14, 0, 2.4, .5, 55.9)]);

// ---------- props ----------
const props = [
  { id: 'book1', kind: 'book', owner: 'mgr1', in: 'hand:R', open: 0, color: '#a8402f', w: .42, h: .58, rot: [0, 0, -12] },
  { id: 'book5', kind: 'book', owner: 'mgr5', in: 'hand:R', open: 1, color: '#a8402f', w: .42, h: .58, rot: [25, 0, 0] },
  { id: 'book6', kind: 'book', owner: 'dan6', in: 'hand:L', open: 0, color: '#a8402f', w: .4, h: .55 },
  { id: 'letter10', kind: 'letter', owner: 'ed10', in: 'hand:R', paper: '#f6f0e0', stamp: '#f6f0e0', seal: '#f6f0e0' }, // v5: plain envelope, no stamp/seal marks; handed to dan10 at 40.93
  { id: 'paper11', kind: 'newspaper', owner: 'dan11', in: 'hand:R', title: 'SCIENCE', headline: 'AL–Mn' },
  ...['ally11a', 'ally11b', 'ally11c'].map(id => ({ id: 'paper_' + id, kind: 'letter', owner: id, in: 'hand:R',
    paper: '#f6f0e0', stamp: '#f6f0e0', seal: '#f6f0e0' })), // plain envelopes in hand from scene start
  { id: 'medal7', kind: 'ball', owner: 'paul7', in: 'hidden', r: .14, colors: ['#d9a832'],
    keys: [{ t: 28.92, owner: 'paul7', in: 'hand:R' }] }, // gold disc in fist on وخد نوبل
  { id: 'medal13', kind: 'ball', owner: 'dan13', in: 'hidden', r: .15, colors: ['#d9a832'],
    keys: [{ t: 51.1, owner: 'dan13', in: 'hand:R' }] }, // hidden until خد نوبل, was a mug at waist
  ...[0, 1, 2, 3].map(n => ({ id: 'phone' + n, kind: 'phone', owner: ['ph12a', 'ph12b', 'ph12c', 'ph12d'][n],
    in: 'hand:R', color: '#2c2c34', screen: '#bfe8ff', rot: [0, 90, 0] })),
  { id: 'cam13', kind: 'camera', owner: 'phot13', in: 'hand:R', flash: .6 },
  { id: 'book15', kind: 'book', owner: 'mgr15', in: 'hand:L', open: 0, color: '#a8402f', w: .42, h: .58, rot: [0, 0, 14] },
];

// ---------- shots: camera v2 (Araby note: one dizzy move repeated -> variety) ----------
// Grammar from cameras/dread_cuts.json literally (Araby 2026-12-14: cameras are
// CUTS not pulls): hard cut on a line/action every 1.2-3.5 s, never two
// near-identical angles in a row, fov 26-32, every shot moves — push 10-15% or
// orbit 10-15 deg; NO pull-back anywhere (v5 converted every pull/crane row to
// a push over the same framing). Dead still only for silence (static rows creep
// 7% so no freeze). found_footage whip between speakers + one_take track for
// walkers kept from their camera files. NO template:
// every row declares its move and no move repeats back-to-back. Roll is 0 or a
// constant +-1 deg inside a shot (v1 flipped +-2.5..3.5 -> -0.7x every 1-2 s:
// the horizon seesaw Araby felt). Moving shots glide, LAND (stop key at 62%),
// then micro-drift; static rows park while the acting carries the frame.
// Owner ~half frame height on singles (dist ~10-11.5, fov 26-29); wide pull
// rows are the wide shots (room + evidence whole in frame) before cutting close.
// Lecture Dan is framed dead-centre frontal so audience neighbours overlap only
// his edges, never his face; Pauling singles are close enough that the narrow
// 9:16 frame excludes foreground audience heads entirely.
// Row: [room, t0, t1, move, cam0, target0, cam1, target1, fov, roll, opt?]
// opt: { whipAt } aim-whip lands on that word; { landAt, fov1 } late land.
const SHOTS = [
  [0, 0, 1.8, 'push', [0, 2.55, 13.6], [0, 2.0, 0.3], [0.2, 2.6, 12.8], [0, 2.0, 0.3], 31, 0], // mgr+dan+book reveal
  [0, 1.8, 3.59, 'orbit', [-2.2, 2.5, 12.9], [-0.2, 1.9, 0.4], [-0.9, 2.45, 13.1], [-0.2, 1.9, 0.4], 29, 0], // dan recoil arc
  [0, 3.59, 5.87, 'whip', [2.3, 2.55, 11.5], [1.5, 1.9, 0.2], [2.3, 2.55, 11.5], [-0.8, 1.95, 0.5], 29, 1, { whipAt: 4.75 }], // mgr shame -> whip to dan on اطلع
  [1, 5.87, 6.96, 'track', [-1.6, 2.55, 11.4], [-0.4, 1.9, 0.55], [0.2, 2.5, 11.4], [1.15, 1.85, 0.1], 28, 0], // follow dan to bench
  [1, 6.96, 8.16, 'push', [1.9, 2.5, 10.8], [1.05, 1.85, -0.3], [1.8, 2.45, 10.1], [1.05, 1.85, -0.3], 27, 0], // dan+microscope, scope clear of head
  [1, 8.16, 9.05, 'orbit', [0.4, 2.5, 10.7], [1.15, 1.9, 0.1], [1.8, 2.45, 10.9], [1.15, 1.9, 0.1], 26, 0], // recoil arc
  [1, 9.05, 10.39, 'static', [1.9, 2.5, 10.6], [1.15, 1.85, 0.1], [1.9, 2.5, 10.6], [1.15, 1.85, 0.1], 26, 0], // park on مستحيلة + silence
  [2, 10.39, 11.63, 'push', [-2.2, 2.6, 12.6], [-1.1, 2.2, -1], [-2.4, 2.6, 11.6], [-1.1, 2.2, -1], 30, 0], // dan+10-dot board whole
  [2, 11.63, 13.01, 'push', [-1.4, 2.5, 10.9], [-2.2, 1.85, 0.6], [-1.5, 2.45, 10.2], [-2.2, 1.85, 0.6], 27, 0], // ordered atoms close
  [2, 13.01, 14.36, 'whip', [0.2, 2.55, 14.4], [-1.9, 1.9, 0.6], [0.2, 2.55, 14.4], [0.1, 2.0, 0.2], 32, 0, { whipAt: 13.53 }], // dan -> colleague on مستحيل
  [3, 14.36, 15.68, 'push', [-0.2, 2.85, 14.4], [0, 2.7, -1], [0, 2.9, 13.6], [0, 2.7, -1], 32, 0], // dome + star signs whole
  [3, 15.68, 16.87, 'orbit', [-1.6, 2.5, 10.8], [-0.6, 1.85, 0.9], [0.4, 2.45, 11], [-0.6, 1.85, 0.9], 27, 0], // arabesque arc
  [3, 16.87, 18.61, 'static', [-0.4, 2.55, 12], [-0.6, 1.9, 0.8], [-0.4, 2.55, 12], [-0.6, 1.9, 0.8], 29, 0], // never repeats, held
  [4, 18.61, 20.01, 'push', [2.4, 2.55, 10.9], [1.45, 1.9, 0.1], [2.3, 2.5, 10.2], [1.45, 1.9, 0.1], 27, 0], // professor close
  [4, 20.01, 22.1, 'push', [0, 2.65, 13.6], [0, 2.2, -0.3], [-0.3, 2.6, 12.4], [0, 2.2, -0.3], 31, 0], // office wide, chart whole
  [5, 22.1, 23.97, 'track', [-1.4, 2.55, 12.6], [-1.8, 1.9, 0.65], [-4.0, 2.5, 12.6], [-4.35, 1.85, 0.15], 31, 0], // follow slump walk
  [5, 23.97, 24.82, 'orbit', [3.9, 2.5, 10.7], [4.6, 1.9, -0.3], [5.2, 2.45, 10.9], [4.6, 1.9, -0.3], 27, 0], // colleague smug arc
  [5, 24.82, 26.51, 'push', [-3.4, 2.7, 14.6], [-4.2, 2.2, -0.6], [-3.6, 2.65, 12.8], [-4.2, 2.2, -0.6], 32, 0], // fired: dan+EXIT whole
  [6, 26.51, 28.92, 'track', [-1.6, 2.7, 12.2], [-1.4, 2.2, -0.8], [0.3, 2.65, 12.2], [0, 2.2, -1], 30, 0], // Pauling entrance, NOBEL x2 whole
  [6, 28.92, 30.39, 'static', [-1.2, 2.7, 12.6], [-1.05, 1.95, 0.8], [-1.2, 2.7, 12.6], [-1.05, 1.95, 0.8], 30, 0], // dan seated frontal, face clear
  [7, 30.39, 31.18, 'push', [1.8, 2.85, 15.0], [0.2, 2.6, -1], [1.6, 2.8, 14.0], [0.2, 2.6, -1], 32, 0], // lecture wide, hat clear of sign
  [7, 31.18, 33.34, 'push', [-1.1, 2.6, 10.4], [0, 1.9, -1], [-1.0, 2.55, 9.7], [0, 1.9, -1], 27, 0], // Pauling denial close, no fg heads
  [7, 33.34, 34.51, 'static', [-1.2, 2.75, 12.6], [-1.05, 1.95, 0.8], [-1.2, 2.75, 12.6], [-1.05, 1.95, 0.8], 30, 0], // park on insult reaction
  [8, 34.51, 35.86, 'orbit', [-1.8, 2.6, 10.8], [-0.8, 1.8, -1], [0.2, 2.55, 11], [-0.8, 1.8, -1], 28, 0], // repeats lecture arc
  [8, 35.86, 37.26, 'track', [-0.6, 2.85, 12.8], [-0.8, 2.0, -0.5], [-1.9, 2.85, 12.4], [-1.9, 1.85, 2.2], 30, 0], // pan aisle Pauling -> dan
  [8, 37.26, 38.33, 'static', [-1.3, 2.75, 12.6], [-1.3, 1.95, 0.8], [-1.3, 2.75, 12.6], [-1.3, 1.95, 0.8], 30, 0], // سنتين frontal park
  [8, 38.33, 39.44, 'push', [-1.4, 2.7, 13.6], [-2.0, 2.0, 0.2], [-1.5, 2.65, 12.6], [-2.0, 2.0, 0.2], 31, 0], // nobody believes, both in frame
  [9, 39.44, 40.28, 'orbit', [0.7, 2.55, 10.8], [1.4, 1.9, -0.1], [2.0, 2.5, 11], [1.4, 1.9, -0.1], 27, 0], // editor arc
  [9, 40.28, 42.18, 'push', [-0.3, 2.7, 15.0], [-0.2, 2.4, -0.6], [-0.5, 2.65, 13.8], [-0.2, 2.4, -0.6], 32, 0], // journal wide, letter handover whole
  [10, 42.18, 43.41, 'track', [-1.6, 2.65, 13.4], [-1.6, 2.0, 0.6], [0.2, 2.6, 13.6], [0.2, 2.0, 0.5], 32, 0], // pan dan -> allies' hands
  [10, 43.41, 44.69, 'push', [-0.6, 2.7, 14.6], [-0.3, 2.4, -0.5], [-0.8, 2.65, 13.2], [-0.3, 2.4, -0.5], 32, 0], // press wide, chart whole
  [10, 44.69, 45.4, 'static', [-1.2, 2.6, 11.4], [-1.6, 1.85, 0.9], [-1.2, 2.6, 11.4], [-1.6, 1.85, 0.9], 28, 0], // park for hop (law 9)
  [11, 45.4, 47.03, 'track', [-1.1, 2.65, 13.2], [-1.1, 2.0, 0.2], [1.1, 2.65, 13.2], [1.1, 2.0, 0.2], 31, 0], // pan phones L -> R, dan centre
  [11, 47.03, 47.86, 'orbit', [-0.7, 2.55, 11], [0, 1.9, 1], [0.7, 2.5, 11.2], [0, 1.9, 1], 28, 0], // dan arc
  [11, 47.86, 49.64, 'static', [-0.7, 2.6, 12.4], [-1.3, 1.9, 0.8], [-0.7, 2.6, 12.4], [-1.3, 1.9, 0.8], 32, 0], // park: ph12a speaks إحنا كمان لقيناها + dan hop, both in frame
  [12, 49.64, 51.1, 'push', [1.9, 3.15, 14.4], [0.5, 2.6, -0.6], [1.4, 2.15, 13.4], [0.3, 2.5, -0.6], 31, 0], // 29 YEARS whole, head clear of text
  [12, 51.1, 52.37, 'push', [-1.0, 2.6, 10.8], [0, 1.9, -0.6], [-0.9, 2.55, 10.1], [0, 1.9, -0.6], 27, 0], // Nobel close
  [13, 52.37, 53.4, 'track', [0.1, 2.6, 12.2], [0.3, 1.9, 0], [1.2, 2.55, 12.2], [1.25, 1.8, -0.7], 30, 0], // dan -> pan+star
  [13, 53.4, 54.4, 'orbit', [0.2, 2.55, 11.6], [0.5, 1.9, -0.1], [1.1, 2.5, 11.9], [0.55, 1.9, -0.1], 29, 0], // cook jolt arc (was out of frame)
  [13, 54.4, 56.0, 'push', [0.0, 2.45, 8.4], [0.1, 1.8, 0.3], [0.0, 2.4, 7.6], [0.1, 1.8, 0.3], 27, 0], // dan+pan star held
  [14, 56.0, 58.37, 'orbit', [2.2, 2.65, 13], [0, 2.0, 0.4], [0, 2.6, 13.2], [0, 2.0, 0.4], 31, -1], // loop office two-shot arc
  [14, 58.37, 61.07, 'push', [0.1, 2.65, 13.4], [0, 2.35, -0.5], [-0.6, 2.6, 12.6], [-0.2, 2.0, 0.4], 30, 0, { landAt: 60.81, fov1: 32 }], // dan close -> evidence board whole, land on غلط, hold
];
const L3 = (a, b, s) => a.map((v, j) => v + (b[j] - v) * s);
const shots = SHOTS.map(([i, t0, t1, move, c0, g0, c1, g1, fov, roll, opt = {}]) => {
  const f1 = opt.fov1 ?? fov, K = (t, c, g, f, stop) =>
    ({ ...k(t, P(i, ...c), P(i, ...g), f, roll), ...(stop ? { stop: true } : {}) });
  let keys;
  if (move === 'static') { // v3 freeze fix: parked framing + constant creep push-in (never a dead hold)
    const ce = L3(c0, g0, .07); ce[0] += .22; ce[1] -= .04;
    keys = [K(t0, c0, g0, fov), K((t0 + t1) / 2, L3(c0, ce, .5), g0, fov), K(t1, ce, g0, fov)]; }
  else if (move === 'whip') keys = [K(t0, c0, g0, fov), K(opt.whipAt - .2, c0, g0, fov),
    K(opt.whipAt, c1, g1, fov, true), K(t1, c1, g1, fov)];
  else if (move === 'track') keys = [K(t0, c0, g0, fov), K((t0 + t1) / 2, L3(c0, c1, .5), L3(g0, g1, .5), fov),
    K(t1, c1, g1, f1, true)];
  else { const tl = opt.landAt ?? t0 + (t1 - t0) * .62;   // glide -> land -> micro-drift hold
    keys = [K(t0, c0, g0, fov), K(tl, L3(c0, c1, .88), L3(g0, g1, .88), fov + (f1 - fov) * .88, true),
      K(t1, c1, g1, f1)]; }
  return { t0, t1, camera: { move: 'path', keys } };
});

// ---------- Opus 5.5 code, integrated verbatim (2026-12-14, small English chunks via Bansos) ----------
// Mechanical adapters only, documented: (1) opusCameraVariety runs on a clone as the
// variety/roll auditor — camera-v2 table implements its pull/orbit/static/track/push cycle
// with authored framing; applying its raw .55x distances would break owner framing.
// (2) opusPanActs t0 fields were 0 with times in out: adapter sets t0=out, merges clips
// into existing acts (act() overwrites). (3) opusEnvDress units scaled /40 into kitchen room 13.
function opusCameraVariety(shots){
  // census: 5-shot cycle = pull:1 orbit:1 static:1 track:1 push:1; roll:0.
  const moves=["pull","orbit","static","track","push"];
  const get=(v,k)=>Array.isArray(v)?+v[k]||0:v&&typeof v==="object"?+v[k]||0:0;
  const vec=v=>[get(v,0),get(v,1),get(v,2)];
  const put=(base,a)=>Array.isArray(base)?a.slice():base&&typeof base==="object"?{...base,x:a[0],y:a[1],z:a[2]}:a[0];
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const mul=(a,s)=>a.map(x=>x*s);
  const mag=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0));
  const len=a=>mag(a)||1;
  const norm=a=>mul(a,1/len(a));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  for(let i=0;i<shots.length;i++){
    const s=shots[i],t0=vec(s[4]),t1=vec(s[6]),t=mul(add(t0,t1),.5);
    let base=sub(vec(s[3]),t0);
    if(mag(base)<1e-6)base=[0,0,5];
    const d=Math.max(2,len(base)),dir=norm(base);
    let side=cross(dir,[0,1,0]);
    if(mag(side)<1e-6)side=[1,0,0];
    side=norm(side);
    const m=moves[i%moves.length];
    let c0,c1;
    if(m==="pull"){
      c0=add(t,mul(dir,d*.55));
      c1=add(t,mul(dir,d*1.15));
    }else if(m==="orbit"){
      const a=-.45,b=.45;
      c0=add(t,add(mul(dir,Math.cos(a)*d),mul(side,Math.sin(a)*d)));
      c1=add(t,add(mul(dir,Math.cos(b)*d),mul(side,Math.sin(b)*d)));
    }else if(m==="static"){
      c0=add(t,mul(dir,d));
      c1=c0.slice();
    }else if(m==="track"){
      c0=add(t0,mul(dir,d));
      c1=add(t1,mul(dir,d));
    }else{
      c0=add(t,mul(dir,d*1.15));
      c1=add(t,mul(dir,d*.55));
    }
    s[3]=put(s[3],c0);
    s[5]=put(s[5],c1);
    s[8]=0;
  }
  return shots;
}
function opusPanActs(act){act("dan14",[{clip:"point",t0:0,hold:0,out:54.4},{clip:"hop",t0:0,hold:0,out:55.2}]);act("cook14",[{clip:"recoil",t0:0,hold:0,out:54.8}])}
function opusEnvDress(boxes, signs) {
  boxes.push(
    [0, 0, 0, 120, 4, 32, 0x8a5a2b],   // shelf plank
    [0, 4, 0, 4, 44, 32, 0x6b4423],    // left riser
    [116, 4, 0, 4, 44, 32, 0x6b4423],  // right riser
    [18, 4, 4, 28, 5, 24, 0x2f3437],   // pan body
    [46, 6, 14, 18, 2, 3, 0x1b1e20],   // pan handle
    [20, 9, 6, 24, 1, 20, 0x111111]    // pan base
  );
  signs.push(["★ KITCHEN", 60, 50, 10]);
}
const _opusCensus = opusCameraVariety(SHOTS.map(r => r.map(v => Array.isArray(v) ? [...v] : v)));
if (SHOTS.filter(r => r[9] !== 0).length > 3) throw new Error('roll audit: >3 tilted shots'); // v4 B9: roll is index 9, fov is 8
// v4 B8: opusPanActs/opusEnvDress kept as authored code but NOT merged — they duplicated
// authored S14 acts and dropped a cropped ★KITCHEN clutter block into the kitchen.

export default {
  _doc: 'Dan: expelled for seeing the impossible; 29 years later Nobel. 15 scenes, acting on every word beat.',
  fps: 30, size: [1080, 1920], duration: 61.07, endHold: false, tail: .5,
  // 'own' set (set.js): the same locked rooms (stage-3 sun/stripes kept in desc),
  // plus the stage 4/5 look wired in. A description-object set never returns
  // `look`, so post/shade need set.js. (Stage45 hunk merged by hand over stage 3.)
  world: { set: 'own', setOpts: { desc: { name: 'dan_rooms', sky: 'indoor', sun: { dir: [-.5, .74, .45], warm: '#fff2dc', cool: '#9aa4d6' },
    ground, walls, boxes, signs, tables, counters, benches, stools, stripes,
    bounds: { x: [-14, 1414], z: [-3.5, 8] } }, post: { ...makePost(), shade: makeShade() } } },
  cast, props, acts, shots,
  captions: 'words', language: 'ar',
  // voice owners live in the film (render.mjs reads this; word-index slices of 155)
  // v5 Araby correction: characters speak ONLY their own dialogue lines;
  // everything else is narrator (who=null: no lip-sync, acting reaction only).
  // Dialogue: mgr1 اقراه + إنت عار علينا اطلع بره, mgr5 أنا بروفيسور…الكتاب أصلاً,
  // col6a الكتاب صح, paul8 ما فيش حاجة اسمها بلورات شبه في بس علماء شبه,
  // ed10 مش مهم, ph12a إحنا كمان لقيناها. 31 dialogue words, 124 narrator.
  OWNERS: [[null, 7], ['mgr1', 1], [null, 3], ['mgr1', 5], [null, 30],
    ['mgr5', 8], [null, 4], ['col6a', 2], [null, 15], ['paul8', 10],
    [null, 16], ['ed10', 2], [null, 16], ['ph12a', 3], [null, 33]],
  handovers: [
    { prop: 'book1', from: 'mgr1', to: 'dan1', t: 1.15, fromSide: 'R', toSide: 'R' }, // مدي له كتاب
    { prop: 'letter10', from: 'ed10', to: 'dan10', t: 40.93, fromSide: 'R', toSide: 'R' }, // مش مهم
  ],
};
