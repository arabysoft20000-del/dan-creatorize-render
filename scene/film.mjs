// Dan Shechtman short — Stage 1 Build on the extracted Creatorize cartoon engine.
// Team-written (Opus 5.5 via Bansos timed out with no output, 2026-12-14).
// Original engine API verbatim: one mega-set, 15 rooms at x = i*100, hard cuts
// on the voice, glide/push inside each shot, in-world signs as stamps.
// Voice is the clock: every beat below is keyed to timings.txt word times.
// No voice file in this folder (captions/audio are a later stage).
// Stage 3 (environment overhaul): richer sets/materials/ground only — cast,
// acts, props, shots and timings are locked stage-1 and untouched. Dressing
// proportions follow env/dan-env-kit.glb (Blender Forge assets + Blender kit).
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
    sign: o.sign ? { text: o.sign, x: 0, y: 5.6, w: Math.min(11, 2 + o.sign.length * .62), h: 1.15, bg: o.signBg || '#2f4a3e', fg: '#f0d890' } : undefined });
  for (const sd of [-1, 1]) walls.push({ x: C(i) + sd * 9, z: 2, w: 10, h: 8.5, ry: sd * -90,
    color: o.side || o.wall, tex: o.wallTex || 'plaster', trim: '#7a5a44', skirting: '#7a5a44', windows: [] });
  const doorX = o.door === false ? 99 : (o.doorX ?? 5.6);   // wainscot + chair rail, split around the door
  for (const [x0, x1] of [[-9, doorX - 1.0], [doorX + 1.0, 9]]) if (x1 - x0 > .4) {
    boxes.push({ size: [x1 - x0, 1.35, .12], at: P(i, (x0 + x1) / 2, 0, -2.93), color: o.wains || '#5a6a58', tex: 'planks' });
    boxes.push({ size: [x1 - x0, .14, .2], at: P(i, (x0 + x1) / 2, 1.35, -2.9), color: '#7a5a44' }); }
  boxes.push({ size: [18, .1, .14], at: P(i, 0, 6.95, -2.9), color: '#7a5a44' });          // picture rail
  for (const sd of [-1, 1]) { boxes.push({ size: [.55, 8.5, .3], at: P(i, sd * 8.55, 0, -2.85), color: o.wains || '#5a6a58', tex: 'planks' });
    boxes.push({ size: [.85, .35, .42], at: P(i, sd * 8.55, 7.55, -2.82), color: '#c8a86a' }); }   // pilasters + capitals
  if (o.pendants !== false) for (const sd of [-1, 1]) {                                     // visible light source
    boxes.push({ size: [.05, 1.7, .05], at: P(i, sd * 6.3, 6.8, 1.2), color: '#2b2026', shape: 'cyl' });
    boxes.push({ size: [1.05, .55, 1.05], at: P(i, sd * 6.3, 5.95, 1.2), color: '#2e5a44', shape: 'cyl' });
    boxes.push({ size: [.36, .3, .36], at: P(i, sd * 6.3, 5.68, 1.2), color: '#ffe9a0', shape: 'cyl', ink: .01 }); }
  if (o.win !== false) { const wx = o.winX ?? -5.4;                                         // window curtains + valance
    for (const sd of [-1, 1]) boxes.push({ size: [.48, 3.05, .16], at: P(i, wx + sd * 1.58, 2.32, -2.82), color: o.curtain || '#8a5a6a', tex: 'cloth' });
    boxes.push({ size: [3.7, .42, .18], at: P(i, wx, 5.32, -2.82), color: o.curtain || '#8a5a6a', tex: 'cloth' }); }
  if (o.shelfL !== false) shelf(i, -6.9, o.jars);
  if (o.shelfR) shelf(i, 6.9, o.jars);
  boxes.push({ size: [.9, .9, .18], at: P(i, 4.4, 4.6, -2.85), color: '#f2ead8', shape: 'cyl' });          // wall clock
  boxes.push({ size: [.08, .55, .05], at: P(i, 4.4, 4.75, -2.72), color: '#2b2026', ink: .01 });
  boxes.push({ size: [.7, .9, .7], at: P(i, -4.6, 0, -2.3), color: '#b0583a', shape: 'cyl' });            // plant pot
  boxes.push({ size: [1.1, 1.1, 1.1], at: P(i, -4.6, .8, -2.3), color: '#5f8a4a', shape: 'cyl' });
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

// S1 office expulsion / S15 loop office (same dressing, stamp differs)
for (const [i, stamp] of [[0, null], [14, 'WRONG']]) room(i, { wall: '#e3d3ae', sign: 'LAB DIRECTOR', shelfR: true, ground: 'boards', floor: '#b08a5e', tile: 3.2,
  wains: '#4a5a48', rug: '#8a3a34', glass: '#b8c8c0', tables: [[0, -1.35, 4.2]], stools: [[-2.6, .6]],
  signs: [...(stamp ? [[stamp, 0, 3.1, 6.4, 1.7, '#f6f0e0', '#b02020']] : [['READ IT', 0, 3.6, 3.6, .9]]),
    ['MATERIALS LAB', -3.4, 4.35, 3.4, .7, '#2f4a5e', '#f0e6cc']],
  boxes: [[[1.2, .5, .9], -1.4, 1.15, -.6, '#a8402f'], [[.9, .35, .7], 1.5, 1.15, -.7, '#2f5a7a'],
    [[.5, 1.5, .5], 3.4, 0, -2.2, '#7a8a7a', 'cyl'], [[1.4, 1.0, 1.1], -3.6, 0, .4, '#c8a870', null, 'planks']] });
officeDress(0); officeDress(14);
// S2 corridor -> lab bench, microscope
room(1, { wall: '#cfd8c8', sign: 'LAB · 1982', jars: true, floor: '#c2cec0', tile: 1.8, wains: '#3e5a54',
  glass: '#a8c8d8', counters: [[1.8, -1.6, 6.5]], stools: [[1.8, -.2]],
  signs: [['AL–Mn', -3.2, 3.9, 2.6, .8, '#22303c', '#ffe9a0'], ['SAMPLE 7', 4.6, 3.9, 2.8, .8]],
  boxes: [[[.8, .8, .8], -3.4, 1.25, -1.7, '#9ab8c8'], [[.6, 1.1, .6], 4.4, 1.25, -1.7, '#c89858', 'cyl'],
    [[2.2, 1.6, .2], -3.4, 2.6, -2.85, '#2e4038']] });
microscope(1, 1.8, -1.55);
B(1, [4.6, .78, .55], 1.8, 4.75, -2.68, '#7a9a8a', null, 'cabinet');       // upper lab cabinets
gasBottles(1, -5.35, -2.35); beakers(1, 3.35, 1.25, -1.95);
B(1, [7.5, .16, .16], 1.4, 6.55, -2.82, '#8fa9bc'); B(1, [.34, .34, .2], 4.9, 6.42, -2.8, '#c84a3a', 'cyl');  // wall pipe + valve
// S3 lab close: 10-dot board vs the book
room(2, { wall: '#d8dcc4', sign: 'DIFFRACTION', jars: true, floor: '#b8c2ae', tile: 1.8, wains: '#3e5a54', counters: [[0, -1.7, 7]],
  signs: [['IMPOSSIBLE', 3.9, 3.2, 3.8, .95, '#f6f0e0', '#b02020'], ['5-FOLD?', -4.1, 4.5, 2.6, .8, '#22303c', '#ffe9a0']] });
dots(2, -.6, 2.7); microscope(2, 2.6, -1.6);
beakers(2, -3.5, 1.25, -1.95); B(2, [7, .05, .55], 0, 0, -.55, '#c8a03a', null, 'stripes');   // hazard line
for (let n = 0; n < 5; n++) B(2, [.5, .07, .07], 1.35 - n * .42, 1.95 + n * .3, -2.5, '#2b2026');  // stepped cable to the screen
B(2, [2.2, 1.5, .1], -4.35, 3.1, -2.9, '#2e4038');                        // chalkboard
for (let n = 0; n < 4; n++) B(2, [1.7 - n * .25, .06, .05], -4.45, 4.25 - n * .32, -2.83, '#e8f0e8');
// S4 dome: stepped arch + star pattern, never repeats
room(3, { wall: '#e8dcbc', sign: 'NEVER REPEATS', win: false, ground: 'paving', floor: '#d8c096', tile: 3,
  wallTex: 'brick', wains: '#7a5a3a', rug: '#2a3a5e',
  signs: [['✦ ✦ ✦ ✦ ✦', 0, 4.7, 6.5, 1.0, '#2a3a5e', '#ffe9a0'], ['✦ ✦ ✦ ✦', 0, 3.55, 5.2, .9, '#2a3a5e', '#ffe9a0'],
    ['ARABESQUE', -4.3, 2.2, 3.0, .75, '#7a2e4a', '#f0d890']] });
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
  signs: [['NOT IN THE BOOK', 0, 3.5, 5.6, 1.0, '#f6f0e0', '#b02020']] });
bankerLamp(4, 2.55, 1.15, -1.72); paperStack(4, .1, 1.15, -1.75, 4); filingCabinet(4, -5.15, -2.35);
// S6 corridor out: the book is right
room(5, { wall: '#d8cfc0', sign: 'CORRIDOR', doorX: -5.8, shelfL: false, ground: 'paving', floor: '#cbb894',
  tile: 2.6, wallTex: 'brick', wains: '#5a4a3a', rug: '#6a3a3a',
  signs: [['THE BOOK IS RIGHT', 1.2, 3.8, 6.2, 1.05, '#f6f0e0', '#8a2a2a'], ['EXIT →', -5.8, 3.9, 2.4, .8, '#2f5a3e', '#f0e6cc']],
  boxes: [[[1.3, 1.0, 1.1], 3.8, 0, .2, '#c8a870', null, 'planks'], [[.9, .7, .9], 3.7, 1.0, .2, '#b89868', null, 'planks', 18]] });
noticeBoard(5, 2.4, 1.55); B(5, [1.95, 3.8, .14], 6.1, 0, -2.9, '#4a3226');
B(5, [1.6, 3.6, .16], 6.1, 0, -2.87, '#6b4a32', null, 'planks'); B(5, [.14, .14, .12], 6.65, 1.6, -2.78, '#d9a832');
for (const dx of [-2.6, 4.9]) { B(5, [.16, .5, .16], dx, 3.3, -2.82, '#8a6a1e', 'cyl');
  B(5, [.42, .34, .42], dx, 3.8, -2.8, '#ffe9a0', 'cyl'); }              // corridor sconces
// S7 Pauling hall entrance
room(6, { wall: '#d9c4b0', sign: 'CHEMISTRY', win: false, shelfL: false, ground: 'boards', floor: '#9a7248',
  tile: 3.4, wains: '#5a3436', rug: '#7a3040', benches: [[-3.6, 2.2, 4.4, 24], [3.6, 2.2, 4.4, -24]],
  signs: [['NOBEL ×2', 0, 4.15, 4.2, 1.0, '#8a6a1e', '#fff2cc']] });
curtain(6, '#7a3040');
lectern(6, 2.1, -1.6); footlights(6); valance(6, '#7a3040');
// S8 Pauling lecture
room(7, { wall: '#d9c4b0', sign: 'LECTURE', win: false, shelfL: false, ground: 'boards', floor: '#9a7248',
  tile: 3.4, wains: '#5a3436', rug: '#7a3040', benches: [[-3.6, 2.2, 4.4, 24], [3.6, 2.2, 4.4, -24]],
  signs: [['NO QUASICRYSTALS', 0, 4.2, 6.8, 1.05, '#f6f0e0', '#b02020'], ['ONLY SCIENTISTS…', 0, 3.0, 5.4, .85]] });
curtain(7, '#7a3040');
lectern(7, 2.1, -1.6); footlights(7); valance(7, '#7a3040');
// S9 lecture loop + calendar years
room(8, { wall: '#d9c4b0', sign: 'LECTURE', win: false, shelfL: false, ground: 'boards', floor: '#9a7248',
  tile: 3.4, wains: '#5a3436', rug: '#7a3040', benches: [[-3.6, 2.2, 4.4, 24], [3.6, 2.2, 4.4, -24]],
  signs: [['1984', 4.5, 4.4, 2.2, .85, '#f6f0e0', '#2f4a5e'], ['1985', 4.5, 3.4, 2.2, .85, '#f6f0e0', '#2f4a5e'],
    ['1986', 4.5, 2.4, 2.2, .85, '#f6f0e0', '#b02020'], ['NO QUASICRYSTALS', -1.2, 4.2, 6.2, .95, '#f6f0e0', '#b02020']] });
curtain(8, '#6a2a38');
lectern(8, 2.1, -1.6); footlights(8); valance(8, '#6a2a38');
paperStack(8, 4.5, 0, -2.2, 5);
// S10 journal rejection stamp
room(9, { wall: '#d5d8dc', sign: 'JOURNAL OFFICE', shelfR: true, ground: 'boards', floor: '#a8825c', tile: 3.2,
  wallTex: 'brick', wains: '#4a4e57', rug: '#3a4a5e', tables: [[0, -1.35, 4.4]],
  signs: [['NOT OF INTEREST', 0, 3.3, 7.2, 1.5, '#f6f0e0', '#b02020'], ['REJECTED', -4.2, 4.6, 3.0, .8]] ,
  boxes: [[[1.1, .45, .8], -1.5, 1.15, -.6, '#4a4e57'], [[.8, .6, .6], 1.6, 1.15, -.7, '#e8e2d2'], [[.5, .8, .5], 2.5, 1.15, -.6, '#a8402f', 'cyl']] });
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)                   // journal pigeonholes
  B(9, [.66, .52, .4], 3.95 + c * .72, 1.35 + r * .58, -2.72, ['#8a623f', '#a87c52', '#6b4a32'][(r + c) % 3], null, 'cabinet');
B(9, [.95, .32, .75], .15, 1.15, -1.62, '#3a3f48'); B(9, [.7, .5, .06], .15, 1.42, -1.82, '#f6f0e0');  // typewriter + sheet
paperStack(9, -2.9, 0, -2.1, 5);
// S11 allies, reprints, press
room(10, { wall: '#e0d8c4', sign: 'REPRINTS', jars: true, floor: '#d0c4a4', tile: 2.2, wains: '#5a6a4a',
  rug: '#4a6a4a', tables: [[0, -1.2, 5.2]],
  signs: [['FOUND!', 0, 3.6, 5.2, 1.45, '#f6f0e0', '#1e6a3a'], ['THE PRESS', 4.5, 4.7, 3.0, .8, '#22303c', '#f0e6cc']],
  boxes: [[[1.0, .3, .75], -1.2, 1.15, -.4, '#f2ead8'], [[1.0, .3, .75], .9, 1.15, -.5, '#e8e2d2', null, null, 14]] });
press(10, 5.15, -1.95); paperStack(10, -2.1, 1.15, -1.35, 4); paperStack(10, 2.3, 1.15, -1.3, 3);
B(10, [.9, .9, 1.2], -5.7, 0, -2.15, '#e8e2d2', 'cyl'); B(10, [.7, .7, 1.0], -5.6, .9, -2.1, '#f2ead8', 'cyl');  // paper rolls
// S12 phones round the world
room(11, { wall: '#d8e2dc', sign: 'WE FOUND IT TOO', winX: 5.4, floor: '#bccac2', tile: 2, wains: '#3a5a6a',
  rug: '#2f4a5e', glass: '#9fc4e0', curtain: '#3a5a7a', tables: [[-3.4, -.8, 2.6], [3.4, -.8, 2.6]],
  signs: [['☎ ☎ ☎', 0, 3.7, 4.4, 1.1, '#22303c', '#bfe8ff'], ['EVERYWHERE', 0, 2.55, 4.6, .85]] });
for (const dx of [-4.7, 4.7]) { B(11, [.62, 1.0, .3], dx, 1.95, -2.8, '#2c2c34');   // wall phones
  B(11, [.4, .4, .12], dx, 2.45, -2.62, '#d9a832', 'cyl'); B(11, [.16, .55, .16], dx - .42, 2.2, -2.72, '#2c2c34', 'cyl'); }
signs.push({ text: 'WORLD', x: C(11) - 4.4, y: 4.45, z: -2.8, w: 2.6, h: .75, bg: '#2a3a5e', fg: '#bfe8ff' });
B(11, [2.4, 1.5, .1], -4.4, 2.95, -2.9, '#7fb3c8');                       // world map board
for (const [dx, dy, w] of [[-5.0, 3.7, .8], [-4.1, 3.35, .6], [-3.8, 3.85, .5], [-4.7, 3.1, .45]])
  B(11, [w, .42, .06], dx, dy, -2.83, '#5f8a4a', 'cyl');
// S13 Nobel, 29 years
room(12, { wall: '#e6d9bc', sign: 'NOBEL 2011', win: false, shelfL: false, ground: 'boards', floor: '#a87c4c',
  tile: 3.4, wains: '#6a2430', rug: '#8a2432', benches: [[-3.6, 2.4, 4.4, 24], [3.6, 2.4, 4.4, -24]],
  signs: [['29 YEARS', 0, 4.25, 4.6, 1.1, '#8a6a1e', '#fff2cc'], ['CHEMISTRY', 0, 3.05, 4.2, .85, '#2f4a5e', '#f0e6cc']] });
curtain(12, '#8a2432');
lectern(12, 2.3, -1.6); footlights(12); valance(12, '#8a2432');
for (let n = 0; n < 13; n++) { const a = Math.PI * n / 12;                // gold garland arc
  B(12, [.26, .26, .12], Math.cos(a) * 5.2, 5.1 + Math.sin(a) * 1.9, -2.78, '#d9a832', 'cyl'); }
for (let n = 0; n < 26; n++) boxes.push({ size: [.22, .3, .05],
  at: P(12, -4.5 + (n * 1.73) % 9, 3.4 + (n * .61) % 2.6, -.5 + (n % 4) * .7), color: BOOKC[n % 6], ink: .008, ry: n * 37 });
// S14 kitchen pan star
room(13, { wall: '#e8d6a8', sign: 'NON-STICK PAN', floor: '#e0d2ae', tile: 1.6, wains: '#7a9a8a',
  rug: '#c84a3a', glass: '#f0c890', curtain: '#c8843a', counters: [[1.6, -1.9, 7.5, '#7a9a8a']], tables: [[-3.2, .8, 2.8]], stools: [[-4.4, .8], [-2.0, .8]],
  signs: [['✦', 2.6, 2.9, 1.6, 1.3, '#22303c', '#ffe9a0']],
  boxes: [[[1.5, 3.7, 1.3], -5.6, 0, -2.2, '#e8ecee'], [[1.7, .14, 1.7], 2.6, 1.25, -1.9, '#3b3a40', 'cyl'],
    [[1.45, .22, 1.45], 2.6, 1.39, -1.9, '#565a63', 'cyl'], [[1.1, .06, .22], 4.15, 1.45, -1.9, '#2b2026'],
    [[.55, .5, .55], .4, 1.25, -2.0, '#c84a3a', 'cyl'], [[.34, .5, .34], 2.25, 1.62, -1.9, '#eef2f4', 'cyl'],
    [[.26, .42, .26], 2.95, 1.62, -1.85, '#eef2f4', 'cyl']] });

B(13, [7.5, 1.55, .1], 1.6, 1.28, -2.92, '#a8c8b8', null, 'floor');      // kitchen tile backsplash
for (const dx of [4.85, 5.55]) { B(13, [.05, .5, .05], dx, 3.75, -2.8, '#2b2026', 'cyl');
  B(13, [.58, .58, .12], dx, 3.15, -2.8, '#4a505c', 'cyl'); }             // hanging pans
B(13, [2.2, .1, .45], -1.9, 3.35, -2.72, '#8a623f');
for (let n = 0; n < 5; n++) B(13, [.3, .48, .3], -2.75 + n * .44, 3.45, -2.72, BOOKC[n % 6], 'cyl');  // spice jars
for (let n = 0; n < 6; n++) B(13, [.16, .16, .06], -6.05 + (n % 3) * .45, 2.5 + (n > 2 ? .55 : 0), -1.52, BOOKC[n % 6], 'cyl');  // fridge magnets
B(13, [.55, .62, .55], -.55, 1.25, -2.0, '#8fa9bc', 'cyl'); B(13, [.3, .18, .3], -.55, 1.87, -2.0, '#2b2026', 'cyl');  // kettle

// ---------- cast ----------
const cast = {}, acts = {};
const add = (id, spec, i, dx, z, ry) => { cast[id] = { spec, at: [C(i) + dx, z], ry }; };
const act = (id, clips = [], face = [], look = [], walk) => { acts[id] = { clips, face, look, ...(walk ? { walk } : {}) }; };
const lookAt = (i, dx, y, z, t = 0) => ({ t, at: P(i, dx, y, z) });
const AUD = ['townsperson', 'mara', 'greta', 'blind4_rosa', 'postman', 'ruby'];
function audience(i, t0, laugh) {
  AUD.forEach((spec, n) => { const id = `aud${i}_${n}`, side = n < 3 ? -1 : 1;
    add(id, spec, i, side * (2.6 + (n % 3) * 1.25), 2.2, side * -28);
    act(id, [{ clip: 'sit', t0: 0, params: { seat: .55 } },
      ...(laugh ? [{ clip: 'react', t0: t0 + .5 + n * .22, params: { kind: 'jolt', deg: 7, hold: 16, back: 8 } }] : []),
      ...(laugh === false ? [{ clip: 'wave', t0: t0 + .4 + n * .18, params: { side: n % 2 ? 'L' : 'R', hold: 14 } }] : [])],
      [F(t0, 'open', 'up', 'smile'), F(t0 + .6 + n * .22, laugh ? 'arc' : 'wide', 'up', laugh ? 'crescent' : 'o', false, { hold: true })],
      [lookAt(i, 0, 2.6, -1, t0)]); });
}

// S1 0-5.6 office expulsion (manager / book / shame / OUT)
add('mgr1', 'boss', 0, 1.5, .2, -24); add('dan1', 'engineer', 0, -1.5, .7, 22); add('col1', 'blind2_ines', 0, -3.9, -.4, 14);
act('mgr1', [{ clip: 'point', t0: .55, params: { side: 'R', dir: [-.7, .05, .55] }, hold: 1.1, out: 5 },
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
add('dan2', 'engineer', 1, -3.2, .9, 18); add('col2', 's4_wire', 1, 4.3, .2, -18);
act('dan2', [{ clip: 'lean_over', t0: 6.9, params: { deg: 26 } },
  { clip: 'react', t0: 8.16, params: { kind: 'recoil', deg: 15, hold: 34, back: 10 } },
  { clip: 'point', t0: 9.05, params: { side: 'R', dir: [.2, .3, .8] }, hold: 1.0, out: 6 }],
  [F(5.6, 'stare', 'knit', 'tight'), F(6.96, 'stare', 'knit', 'flat'), F(8.16, 'wide', 'up', 'o'), F(9.05, 'wide', 'up', 'smile')],
  [lookAt(1, 1.8, 2.0, -1.5, 5.6), lookAt(1, 1.8, 2.6, -2.6, 8.2)],
  [{ t0: 5.65, path: [[C(1) - .4, .55], [C(1) + 1.15, .1]], speed: 2.0, face: 12 }]);
act('col2', [{ clip: 'react', t0: 8.3, params: { kind: 'jolt', deg: 8, hold: 18, back: 8 } }],
  [F(5.6, 'half', 'down', 'flat'), F(8.3, 'wide', 'up', 'o')], [lookAt(1, 1.8, 2.2, .2, 5.6)]);

// S3 10.3-14.3 lab: atoms ordered, book says impossible
add('dan3', 'engineer', 2, -2.2, .7, 16); add('col3', 'br_w4', 2, 2.9, .5, -20);
act('dan3', [{ clip: 'point', t0: 10.9, params: { side: 'R', dir: [.35, .55, .5] }, hold: 1.6, out: 6 },
  { clip: 'shake', t0: 12.4, params: { side: 'R', count: 4, amp: .07 } },
  { clip: 'point', t0: 13.5, params: { side: 'L', dir: [.8, .35, .4] }, hold: .7, out: 5 }],
  [F(10.3, 'wide', 'up', 'smile'), F(11.63, 'stare', 'knit', 'tight'), F(13.01, 'angry', 'knit', 'grid')],
  [lookAt(2, -.6, 3.6, -2.7, 10.3), lookAt(2, 3.9, 3.6, -2.7, 13.0)]);
act('col3', [{ clip: 'shake', t0: 13.1, params: { side: 'both', count: 3, amp: .05 } },
  { clip: 'react', t0: 13.53, params: { kind: 'recoil', deg: 10, hold: 20, back: 8 } }],
  [F(10.3, 'open', 'up', 'flat'), F(12.38, 'wide', 'worried', 'o'), F(13.53, 'stare', 'knit', 'tight')], [lookAt(2, -.6, 3.4, -2.7, 10.3)]);

// S4 14.3-18.5 dome: regular, never repeats
add('dan4', 'engineer', 3, -.6, 1.0, 8); add('col4a', 'mara', 3, -3.4, .4, 26); add('col4b', 'townsperson', 3, 2.8, .4, -24);
act('dan4', [{ clip: 'point', t0: 14.68, params: { side: 'R', dir: [-.5, .8, .3] }, hold: 1.2, out: 6 },
  { clip: 'point', t0: 16.0, params: { side: 'L', dir: [.6, .75, .3] }, hold: 1.0, out: 6 },
  { clip: 'shake', t0: 17.3, params: { side: 'both', count: 4, amp: .08 } }],
  [F(14.3, 'wide', 'up', 'o'), F(15.68, 'arc', 'up', 'crescent', false, { hold: true }), F(16.87, 'stare', 'knit', 'smile')],
  [lookAt(3, -3, 5.6, -2.5, 14.3), lookAt(3, 3, 5.6, -2.5, 16.0), lookAt(3, 0, 4.2, -2.7, 17.3)]);
for (const [id, dx] of [['col4a', -3.4], ['col4b', 2.8]])
  act(id, [{ clip: 'react', t0: 15.7, params: { kind: 'recoil', deg: 9, hold: 26, back: 9 } }],
    [F(14.3, 'open', 'up', 'flat'), F(15.7, 'wide', 'up', 'o'), F(17.3, 'wide', 'worried', 'tight')],
    [lookAt(3, -dx * .6, 5.4, -2.5, 14.3)]);

// S5 18.5-22.0 professor: not in the book
add('dan5', 'engineer', 4, -1.7, .8, 20); add('mgr5', 'boss', 4, 1.8, .1, -22);
act('dan5', [{ clip: 'point', t0: 18.93, params: { side: 'R', dir: [-.15, .25, .85] }, hold: .8, out: 5 },
  { clip: 'point', t0: 20.4, params: { side: 'L', dir: [.75, .3, .5] }, hold: 1.2, out: 6 },
  { clip: 'shake', t0: 21.15, params: { side: 'L', count: 5, amp: .09 } }],
  [F(18.5, 'stare', 'knit', 'tight'), F(19.14, 'angry', 'knit', 'grid'), F(20.88, 'wide', 'knit', 'o')],
  [lookAt(4, 1.8, 2.4, .1, 18.5), lookAt(4, 0, 3.9, -2.7, 20.6)]);
act('mgr5', [{ clip: 'akimbo', t0: 18.6, params: { side: 'both' } },
  { clip: 'react', t0: 20.88, params: { kind: 'recoil', deg: 12, hold: 24, back: 9 } }],
  [F(18.5, 'angry', 'knit', 'flat'), F(19.14, 'wide', 'up', 'o'), F(20.88, 'angry', 'knit', 'grid')], [lookAt(4, -1.7, 2.3, .8, 18.5)]);

// S6 22.0-26.4 walked out, book is right, man fired
add('dan6', 'engineer', 5, 2.6, .9, -14); add('col6a', 'blind2_ines', 5, 4.6, -.3, -30); add('col6b', 's4_wire', 5, .6, -.5, 24);
act('dan6', [{ clip: 'react', t0: 22.42, params: { kind: 'slump', deg: 12, hold: 40, back: 10 } },
  { clip: 'react', t0: 25.31, params: { kind: 'jolt', deg: 8, hold: 18, back: 8 } }],
  [F(22.0, 'sad', 'worried', 'frown'), F(23.97, 'half', 'worried', 'tight'), F(25.31, 'sad', 'worried', 'frown')],
  [lookAt(5, -5.8, 2.2, -2.6, 22.0)],
  [{ t0: 22.1, path: [[C(5) - 1.6, .7], [C(5) - 4.4, .1]], speed: 1.7, face: -38 }]);
for (const id of ['col6a', 'col6b'])
  act(id, [{ clip: 'react', t0: 24.36, params: { kind: 'recoil', deg: 8, hold: 22, back: 8 } }],
    [F(22.0, 'open', 'up', 'flat'), F(24.36, 'smug', 'on', 'smirk'), F(25.31, 'half', 'down', 'flat')],
    [lookAt(5, 1.2, 4.2, -2.7, 22.0), lookAt(5, -3, 2.0, .5, 24.8)]);

// S7 26.4-30.3 Pauling arrives, Nobel x2
add('paul7', 'tycoon', 6, 0, -1.1, 0); add('dan7', 'engineer', 6, -3.4, 2.2, 28);
audience(6, 26.4, null);
act('paul7', [{ clip: 'raise_prop', t0: 28.92, params: { side: 'R', to: 'up' }, hold: 1.2, out: 7 },
  { clip: 'wave', t0: 29.68, params: { side: 'L', hold: 12 } }],
  [F(26.4, 'smug', 'on', 'smirk'), F(27.72, 'open', 'up', 'smile'), F(29.68, 'arc', 'up', 'crescent', false, { hold: true })],
  [lookAt(6, 0, 2.6, 8, 26.4)],
  [{ t0: 26.5, path: [[C(6) - 2.2, -.6]], speed: 1.6, face: 6 }]);
act('dan7', [{ clip: 'sit', t0: 0, params: { seat: .55 } },
  { clip: 'react', t0: 29.22, params: { kind: 'slump', deg: 10, hold: 26, back: 9 } }],
  [F(26.4, 'open', 'worried', 'tight'), F(29.22, 'sad', 'worried', 'frown')], [lookAt(6, 0, 2.7, -1.1, 26.4)]);

// S8 30.3-34.4 Pauling: no quasicrystals, only scientists…
add('paul8', 'tycoon', 7, 0, -1.1, 0); add('dan8', 'engineer', 7, -3.4, 2.2, 28);
audience(7, 30.3, true);
act('paul8', [{ clip: 'point', t0: 30.62, params: { side: 'R', dir: [.3, .35, .85] }, hold: 1.1, out: 5 },
  { clip: 'shake', t0: 32.02, params: { side: 'R', count: 6, amp: .11 } },
  { clip: 'point', t0: 33.34, params: { side: 'L', dir: [-.6, .2, .7] }, hold: .9, out: 6 }],
  [F(30.3, 'angry', 'knit', 'grid'), F(31.78, 'stare', 'knit', 'flat'), F(33.34, 'smug', 'on', 'smirk')],
  [lookAt(7, -2, 2.2, 6, 30.3), lookAt(7, -3.4, 1.9, 2.2, 33.3)]);
act('dan8', [{ clip: 'sit', t0: 0, params: { seat: .55 } },
  { clip: 'react', t0: 32.02, params: { kind: 'slump', deg: 14, hold: 44, back: 10 } },
  { clip: 'hand_to_temple', t0: 33.4, params: { side: 'R', hold: 20 } }],
  [F(30.3, 'wide', 'worried', 'o'), F(32.02, 'sad', 'worried', 'frown'), F(33.74, 'half', 'worried', 'tight')],
  [lookAt(7, 0, 2.7, -1.1, 30.3), lookAt(7, -3.4, .8, 4, 33.4)]);

// S9 34.4-39.3 repeat every lecture, 2 years, nobody believes
add('paul9', 'tycoon', 8, -.8, -1.1, 8); add('dan9', 'engineer', 8, -3.4, 2.2, 28);
audience(8, 34.4, true);
act('paul9', [{ clip: 'point', t0: 34.79, params: { side: 'R', dir: [.3, .35, .85] }, hold: .8, out: 5 },
  { clip: 'point', t0: 35.86, params: { side: 'L', dir: [-.5, .3, .75] }, hold: .8, out: 5 },
  { clip: 'shake', t0: 37.26, params: { side: 'both', count: 4, amp: .08 } }],
  [F(34.4, 'angry', 'knit', 'grid'), F(36.04, 'stare', 'knit', 'flat'), F(38.33, 'smug', 'on', 'smirk')],
  [lookAt(8, 0, 2.4, 7, 34.4)]);
act('dan9', [{ clip: 'sit', t0: 0, params: { seat: .55 } },
  { clip: 'react', t0: 37.26, params: { kind: 'slump', deg: 13, hold: 48, back: 10 } }],
  [F(34.4, 'sad', 'worried', 'tight'), F(37.59, 'half', 'worried', 'frown'), F(38.67, 'sad', 'worried', 'frown')],
  [lookAt(8, 4.5, 3.6, -2.7, 34.4), lookAt(8, -.8, 2.7, -1.1, 37.3)]);

// S10 39.3-42.1 journal: NOT OF INTEREST
add('ed10', 'blind2_ines', 9, 1.4, -.1, -20); add('dan10', 'engineer', 9, -1.9, .8, 20);
act('ed10', [{ clip: 'knock', t0: 40.28, params: { side: 'R', to: [-.2, .35, .75], rise: 5, back: 4 } },
  { clip: 'shake', t0: 40.93, params: { side: 'L', count: 4, amp: .07 } },
  { clip: 'point', t0: 41.26, params: { side: 'R', dir: [-.7, .15, .6] }, hold: .7, out: 5 }],
  [F(39.3, 'half', 'down', 'flat'), F(39.73, 'stare', 'knit', 'tight'), F(40.93, 'angry', 'knit', 'grid')],
  [lookAt(9, -1.9, 2.3, .8, 39.3), lookAt(9, 0, 1.3, -.4, 40.2)]);
act('dan10', [{ clip: 'react', t0: 40.4, params: { kind: 'jolt', deg: 10, hold: 16, back: 8 } },
  { clip: 'react', t0: 41.26, params: { kind: 'slump', deg: 13, hold: 26, back: 10 } }],
  [F(39.3, 'open', 'up', 'smile'), F(40.4, 'wide', 'up', 'o'), F(41.26, 'sad', 'worried', 'frown')],
  [lookAt(9, 1.4, 2.4, -.1, 39.3), lookAt(9, 0, 3.9, -2.7, 41.3)]);

// S11 42.1-45.3 allies' hands, reprints, press FOUND!
add('dan11', 'engineer', 10, -1.6, .9, 18); add('ally11a', 'walter', 10, 1.2, .3, -18);
add('ally11b', 'inspector', 10, 3.4, .7, -30); add('ally11c', 'br_w4', 10, -3.8, .5, 28);
act('dan11', [{ clip: 'point', t0: 42.91, params: { side: 'R', dir: [.6, .2, .7] }, hold: 1.0, out: 5 },
  { clip: 'raise_prop', t0: 44.17, params: { side: 'R', to: 'up', prop: 'paper11' }, hold: 1.0, out: 7 },
  { clip: 'hop_bounce', t0: 44.69, params: { height: .3, count: 2 } }],
  [F(42.1, 'stare', 'knit', 'tight'), F(43.41, 'wide', 'up', 'smile'), F(44.69, 'arc', 'up', 'crescent', false, { hold: true })],
  [lookAt(10, 1.2, 2.4, .3, 42.1), lookAt(10, 0, 4.2, -2.7, 44.7)]);
for (const [id, t] of [['ally11a', 43.15], ['ally11b', 43.41], ['ally11c', 42.91]])
  act(id, [{ clip: 'raise_prop', t0: t, params: { side: 'R', to: 'chest' }, hold: 1.4, out: 7 },
    { clip: 'wave', t0: 44.75, params: { side: 'L', hold: 12 } }],
    [F(42.1, 'open', 'up', 'flat'), F(t, 'wide', 'up', 'smile'), F(44.69, 'arc', 'up', 'crescent', false, { hold: true })],
    [lookAt(10, -1.6, 2.3, .9, 42.1)]);

// S12 45.3-49.5 phones: we found it too, everywhere
add('dan12', 'engineer', 11, 0, 1.0, 0);
[['ph12a', 'mara', -3.3, .3, 30], ['ph12b', 'townsperson', 3.3, .3, -30],
 ['ph12c', 'blind4_rosa', -2.1, -.7, 20], ['ph12d', 'postman', 2.1, -.7, -20]].forEach(([id, spec, dx, z, ry], n) => {
  add(id, spec, 11, dx, z, ry);
  act(id, [{ clip: 'raise_prop', t0: 45.71 + n * .3, params: { side: 'R', to: 'chest', prop: 'phone' + n }, hold: 2.6, out: 8 },
    { clip: 'wave', t0: 47.86 + n * .15, params: { side: 'L', hold: 14 } }],
    [F(45.3, 'open', 'up', 'flat'), F(45.71 + n * .3, 'wide', 'up', 'o'), F(47.86, 'arc', 'up', 'crescent', false, { hold: true })],
    [lookAt(11, 0, 2.4, 1.0, 45.3)]); });
act('dan12', [{ clip: 'react', t0: 45.71, params: { kind: 'recoil', deg: 10, hold: 22, back: 9 } },
  { clip: 'hop_bounce', t0: 47.86, params: { height: .34, count: 3 } },
  { clip: 'wave', t0: 48.55, params: { side: 'both', hold: 16 } }],
  [F(45.3, 'open', 'worried', 'tight'), F(45.71, 'wide', 'up', 'o'), F(47.86, 'arc', 'up', 'crescent', false, { hold: true })],
  [lookAt(11, -3.3, 2.4, .3, 45.3), lookAt(11, 3.3, 2.4, .3, 46.7), lookAt(11, 0, 4.1, -2.7, 48.6)]);

// S13 49.5-52.3 29 years, Nobel
add('dan13', 'engineer', 12, 0, -.6, 0); add('phot13', 'proof_june', 12, -3.2, 1.2, 26);
audience(12, 49.5, false);
act('dan13', [{ clip: 'react', t0: 50.13, params: { kind: 'slump', deg: 9, hold: 24, back: 9 } },
  { clip: 'raise_prop', t0: 51.1, params: { side: 'R', to: 'up', prop: 'medal13' }, hold: 1.1, out: 8 },
  { clip: 'wave', t0: 51.79, params: { side: 'L', hold: 14 } }],
  [F(49.5, 'half', 'worried', 'smile'), F(50.58, 'wide', 'up', 'o'), F(51.1, 'arc', 'up', 'crescent', false, { hold: true })],
  [lookAt(12, 0, 4.6, -2.7, 49.5), lookAt(12, 0, 2.6, 8, 51.2)]);
act('phot13', [{ clip: 'raise_prop', t0: 51.15, params: { side: 'R', to: 'chest', prop: 'cam13' }, hold: 1.0, out: 7 }],
  [F(49.5, 'open', 'up', 'smile'), F(51.15, 'stare', 'knit', 'smile')], [lookAt(12, 0, 2.5, -.6, 49.5)]);

// S14 52.3-55.9 kitchen pan, the star in the coating
add('dan14', 'engineer', 13, .2, .4, 14); add('cook14', 'chef', 13, -3.4, .2, 24);
act('dan14', [{ clip: 'point', t0: 53.02, params: { side: 'R', dir: [.75, .05, .5] }, hold: 1.1, out: 6 },
  { clip: 'react', t0: 54.4, params: { kind: 'recoil', deg: 9, hold: 24, back: 9 } },
  { clip: 'shake', t0: 54.86, params: { side: 'both', count: 3, amp: .06 } }],
  [F(52.3, 'open', 'up', 'smile'), F(53.4, 'wide', 'up', 'o'), F(54.4, 'arc', 'up', 'crescent', false, { hold: true })],
  [lookAt(13, 2.6, 1.7, -1.9, 52.3), lookAt(13, 2.6, 3.4, -2.7, 54.4)]);
act('cook14', [{ clip: 'react', t0: 53.4, params: { kind: 'jolt', deg: 8, hold: 20, back: 8 } },
  { clip: 'wave', t0: 54.66, params: { side: 'R', hold: 12 } }],
  [F(52.3, 'open', 'up', 'flat'), F(53.4, 'wide', 'up', 'o'), F(54.66, 'arc', 'up', 'smile', false, { hold: true })],
  [lookAt(13, 2.6, 1.7, -1.9, 52.3)]);

// S15 55.9-61.07 loop office: he was right, the book was WRONG
add('mgr15', 'boss', 14, 1.5, .2, -24); add('dan15', 'engineer', 14, -1.5, .7, 22); add('col15', 'blind2_ines', 14, -3.9, -.4, 14);
act('dan15', [{ clip: 'react', t0: 57.31, params: { kind: 'slump', deg: 10, hold: 26, back: 9 } },
  { clip: 'point', t0: 59.44, params: { side: 'R', dir: [.7, .35, .55] }, hold: 1.5, out: 8 },
  { clip: 'hop_bounce', t0: 60.24, params: { height: .26, count: 2 } }],
  [F(55.9, 'sad', 'worried', 'tight'), F(58.37, 'wide', 'up', 'o'), F(59.76, 'arc', 'up', 'crescent', false, { hold: true })],
  [lookAt(14, 1.5, 2.4, .2, 55.9), lookAt(14, 0, 3.8, -2.7, 60.2)]);
act('mgr15', [{ clip: 'point', t0: 56.0, params: { side: 'R', dir: [-.7, .1, .55] }, hold: 2.6, out: 6 },
  { clip: 'react', t0: 60.24, params: { kind: 'recoil', deg: 16, hold: 30, back: 10 } },
  { clip: 'shake', t0: 60.6, params: { side: 'both', count: 5, amp: .09 } }],
  [F(55.9, 'angry', 'knit', 'grid'), F(59.44, 'wide', 'up', 'o'), F(60.73, 'stare', 'knit', 'tight')],
  [lookAt(14, -1.5, 2.3, .7, 55.9), lookAt(14, 0, 3.8, -2.7, 60.3)]);
act('col15', [{ clip: 'react', t0: 59.76, params: { kind: 'jolt', deg: 9, hold: 24, back: 8 } },
  { clip: 'wave', t0: 60.3, params: { side: 'R', hold: 14 } }],
  [F(55.9, 'sad', 'worried', 'tight'), F(59.76, 'wide', 'up', 'o'), F(60.3, 'arc', 'up', 'crescent', false, { hold: true })],
  [lookAt(14, 0, 2.4, .5, 55.9)]);

// ---------- props ----------
const props = [
  { id: 'book1', kind: 'book', owner: 'mgr1', in: 'hand:R', open: 0, color: '#a8402f', w: .42, h: .58, rot: [0, 0, -12] },
  { id: 'book5', kind: 'book', owner: 'mgr5', in: 'hand:R', open: 1, color: '#a8402f', w: .42, h: .58, rot: [25, 0, 0] },
  { id: 'book6', kind: 'book', owner: 'dan6', in: 'hand:L', open: 0, color: '#a8402f', w: .4, h: .55 },
  { id: 'letter10', kind: 'letter', owner: 'dan10', in: 'hand:R', paper: '#f6f0e0', stamp: '#b02020', seal: '#8a2a2a' },
  { id: 'paper11', kind: 'newspaper', owner: 'dan11', in: 'hand:R', title: 'SCIENCE', headline: 'FOUND!' },
  ...[0, 1, 2, 3].map(n => ({ id: 'phone' + n, kind: 'phone', owner: ['ph12a', 'ph12b', 'ph12c', 'ph12d'][n],
    in: 'hand:R', color: '#2c2c34', screen: '#bfe8ff', rot: [0, 90, 0] })),
  { id: 'medal13', kind: 'mug', owner: 'dan13', in: 'hand:R', color: '#d9a832' },
  { id: 'cam13', kind: 'camera', owner: 'phot13', in: 'hand:R', flash: .6 },
  { id: 'book15', kind: 'book', owner: 'mgr15', in: 'hand:L', open: 0, color: '#a8402f', w: .42, h: .58, rot: [0, 0, 14] },
];

// ---------- shots: Stage 2 camera angles (cameras/dread_cuts recipe, file kept as-is) ----------
// Hard cut on a word start (captions/voice-words.json) or locked action beat, every
// 0.9-2.9s, never two near-identical angles in a row. Lens fov 26-33 (close 26-28),
// camera at chest-to-head height (y 2.35-3.0, face target y~2.5; seated dan y~1.95).
// Every shot moves: push-in ~10-15% (z -0.9..-1.6) plus a lateral glide (x 0.5-1.4,
// ~7-12deg orbit feel); roll 2.5-3.5deg, sign alternates shot to shot. Word owner
// is framed close (head ~1/3 frame width) or in a two-shot with the reactor; wide
// only to establish a room/sign. Last shot pushes in on dan, the one who knows.
// Acting/voice/timings/cast/sets/props untouched: this block replaces shots only.
// Row: [room, t0, t1, cam0, target0, cam1, target1, fov, roll]  (dx,y,z rel. room)
const SHOTS = [
  [0, 0, 1.8, [1.4, 2.75, 14.6], [0, 2.35, 0], [0.5, 2.65, 13.2], [0, 2.35, 0], 33, 2.5], // mgr+dan two-shot, book
  [0, 1.8, 3.59, [-0.1, 2.6, 9.8], [-1.5, 2.45, 0.5], [-0.8, 2.55, 8.7], [-1.5, 2.45, 0.5], 27, -3], // dan recoil close
  [0, 3.59, 4.75, [2.7, 2.65, 9.6], [1.5, 2.5, 0.2], [2, 2.6, 8.5], [1.5, 2.5, 0.2], 27, 3], // mgr shame close
  [0, 4.75, 5.6, [0.2, 2.6, 13.2], [0, 2.35, 0], [-0.5, 2.55, 12], [-0.3, 2.35, 0], 31, -2.5], // OUT point, both
  [1, 5.6, 6.96, [-1.6, 2.65, 12.7], [-0.4, 2.3, 0.5], [0.2, 2.6, 11.6], [1, 2.3, 0.2], 30, 2.5], // follow dan walk to bench
  [1, 6.96, 8.16, [2.9, 2.6, 9.6], [1.5, 2.2, -0.8], [2.2, 2.55, 8.6], [1.5, 2.25, -0.8], 27, -3], // dan+microscope lean
  [1, 8.16, 10.3, [0.4, 2.65, 9.4], [1.15, 2.45, 0.1], [1, 2.6, 8.3], [1.15, 2.45, 0.1], 26, 3.5], // dan impossible recoil close
  [2, 10.3, 11.63, [-3.2, 2.8, 13], [-1.4, 2.7, -1], [-2.5, 2.7, 11.8], [-1.4, 2.7, -1], 31, -2.5], // dan+10-dot board
  [2, 11.63, 13.01, [-1, 2.65, 9.6], [-2, 2.55, 0], [-1.6, 2.6, 8.5], [-2, 2.55, 0], 27, 3], // dan ordered atoms close
  [2, 13.01, 14.3, [3.9, 2.75, 10.8], [2.9, 2.6, -0.5], [3.2, 2.65, 9.7], [2.9, 2.6, -0.5], 28, -3], // colleague+IMPOSSIBLE
  [3, 14.3, 15.68, [0, 3, 13.2], [0, 3, -1], [-0.7, 2.9, 12], [-0.2, 2.9, -1], 33, 2.5], // dome wide, dan centre
  [3, 15.68, 16.87, [0.6, 2.7, 9.8], [-0.6, 2.55, 0.6], [-0.1, 2.65, 8.7], [-0.6, 2.55, 0.6], 27, -3], // dan arabesque close
  [3, 16.87, 18.5, [-1.8, 2.8, 13.4], [-0.3, 2.7, 0], [-1, 2.7, 12.2], [-0.3, 2.7, 0], 31, 3], // never repeats, dan+cols
  [4, 18.5, 20.01, [2.8, 2.65, 10], [1.8, 2.5, 0.1], [2.1, 2.6, 8.9], [1.8, 2.5, 0.1], 27, -3], // professor mgr close
  [4, 20.01, 22, [-0.5, 2.65, 9.8], [-1.6, 2.5, 0.5], [-1.2, 2.6, 8.7], [-1.6, 2.5, 0.5], 27, 3], // dan not-in-book close
  [5, 22, 23.97, [-0.4, 2.65, 12.4], [-1.6, 2.35, 0.6], [-1.8, 2.6, 11.3], [-2.9, 2.3, 0.4], 30, -2.5], // follow dan slump walk
  [5, 23.97, 24.82, [5.4, 2.65, 9.6], [4.6, 2.5, -0.3], [4.9, 2.6, 8.6], [4.6, 2.5, -0.3], 27, 3], // colleague smug, book is right
  [5, 24.82, 26.4, [-8.2, 2.8, 6.4], [-4, 2.35, 0.3], [-8.6, 2.75, 5.4], [-4.4, 2.3, 0.1], 28, -3], // dan fired, walk out follow
  [6, 26.4, 28.92, [1.2, 2.75, 13.6], [0, 2.55, -1], [0.4, 2.65, 12.4], [-0.8, 2.55, -0.8], 31, 2.5], // Pauling arrives, aud fg edges
  [6, 28.92, 30.3, [-1.2, 2.7, 13.2], [-2.4, 2.4, 0], [-1.8, 2.65, 12], [-2.4, 2.4, 0], 30, -3], // Pauling Nobel x2 + dan slump edge
  [7, 30.3, 32.02, [1.1, 2.7, 10.4], [0, 2.6, -1], [0.5, 2.65, 9.3], [0, 2.6, -1], 27, 3], // Pauling denial close
  [7, 32.02, 33.34, [-1.2, 2.7, 10.2], [0, 2.6, -1], [-0.6, 2.65, 9.1], [0, 2.6, -1], 27, -3], // Pauling quasicrystals close, opp side
  [7, 33.34, 34.4, [-1, 2.7, 13], [-1.2, 2.45, 0], [-1.6, 2.65, 11.9], [-1.4, 2.45, 0], 30, 2.5], // only scientists, Pauling+dan
  [8, 34.4, 37.26, [0.4, 2.75, 11.8], [-0.8, 2.6, -1], [-0.3, 2.65, 10.6], [-0.8, 2.6, -1], 30, -2.5], // Pauling repeats lecture
  [8, 37.26, 38.33, [-0.8, 3.3, 14.2], [-2.8, 2.15, 1.2], [-1.4, 3.2, 13], [-2.8, 2.15, 1.2], 30, 3], // dan two years, aisle medium (face down in locked slump)
  [8, 38.33, 39.3, [-1.4, 2.7, 13.4], [-1.8, 2.45, 0], [-2, 2.65, 12.2], [-1.8, 2.45, 0], 31, -3], // nobody believes, both
  [9, 39.3, 40.28, [2.5, 2.65, 10], [1.4, 2.5, -0.1], [1.9, 2.6, 8.9], [1.4, 2.5, -0.1], 27, 3], // editor rejection close
  [9, 40.28, 42.1, [-0.7, 2.7, 11.6], [-1.7, 2.6, 0.4], [-1.3, 2.65, 10.5], [-1.7, 2.6, 0.4], 28, -3], // dan+NOT OF INTEREST
  [10, 42.1, 44.17, [0.2, 2.7, 13.6], [-0.2, 2.45, 0.4], [-0.5, 2.65, 12.4], [-0.2, 2.45, 0.4], 32, 2.5], // dan+allies hands
  [10, 44.17, 45.3, [-0.4, 2.7, 9.8], [-1.6, 2.6, 0.6], [-1, 2.65, 8.7], [-1.6, 2.6, 0.6], 27, -3], // dan FOUND paper close
  [11, 45.3, 47.86, [0, 2.75, 14], [0, 2.45, 0.4], [0.7, 2.65, 12.8], [0, 2.45, 0.4], 32, 2.5], // dan centre, phones edges
  [11, 47.86, 49.5, [1, 2.65, 9.8], [0, 2.55, 0.8], [0.4, 2.6, 8.7], [0, 2.55, 0.8], 27, -3], // we found it too, dan hop close
  [12, 49.5, 51.1, [0.9, 2.8, 12.8], [0, 2.7, -0.6], [0.3, 2.7, 11.6], [0, 2.7, -0.6], 30, 2.5], // 29 YEARS dan medium
  [12, 51.1, 52.3, [-0.9, 2.7, 10], [0, 2.6, -0.6], [-0.4, 2.65, 8.9], [0, 2.6, -0.6], 27, -3], // Nobel dan close
  [13, 52.3, 54.4, [1.8, 2.65, 12.4], [1.3, 2.2, -0.8], [1.2, 2.6, 11.3], [1.3, 2.25, -0.8], 30, 2.5], // dan+pan
  [13, 54.4, 55.9, [1.3, 2.7, 9.8], [0.4, 2.6, 0], [0.8, 2.65, 8.7], [0.4, 2.6, 0], 27, -3], // dan pan star close
  [14, 55.9, 58.37, [-1.2, 2.7, 13.8], [0, 2.4, 0], [-0.4, 2.65, 12.6], [0, 2.4, 0], 32, -2.5], // loop office echo, closer
  [14, 58.37, 59.76, [-0.3, 2.65, 9.6], [-1.5, 2.55, 0.5], [-0.9, 2.6, 8.5], [-1.5, 2.55, 0.5], 27, 3], // dan impossible->right close
  [14, 59.76, 61.07, [0.6, 2.7, 12.2], [-0.6, 2.65, 0], [0, 2.65, 10.6], [-0.6, 2.65, 0], 28, -3], // final push dan+WRONG, mgr edge
];
const shots = SHOTS.map(([i, t0, t1, c0, g0, c1, g1, fov, roll]) => ({ t0, t1,
  camera: { move: 'path', keys: [
    k(t0, P(i, ...c0), P(i, ...g0), fov, roll),
    k(t1, P(i, ...c1), P(i, ...g1), fov, -roll * .7) ] } }));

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
};
