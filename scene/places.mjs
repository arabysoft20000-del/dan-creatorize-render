// Dan stage 4/5 shared table: the 15 rooms of film.mjs (room i stands at x = i*100)
// and what kind of place each one is. post.mjs (stage 4), shade.mjs (stage 5) and
// set.js (the light rig) all read this one table, so a room can never get the
// office's haze with the hall's key light. Plain data, no engine imports.
export const ROOMS = ['office', 'lab', 'labclose', 'dome', 'office', 'corridor',
  'hall', 'hall', 'hall', 'journal', 'press', 'phones', 'nobel', 'kitchen', 'office'];
// the hard cuts of the locked film (shots in film.mjs): light steps on these, never blends
export const CUTS = [1.8, 3.59, 5.87, 6.96, 8.16, 9.05, 10.39, 11.63, 13.01, 14.36, 15.68, 16.87, 18.61, 20.01, 22.1, 23.97, 24.82, 26.51, 28.92, 30.39, 31.18, 33.34, 34.51, 35.86, 37.26, 38.33, 39.44, 40.28, 42.18, 43.41, 44.69, 45.4, 47.03, 47.86, 49.64, 51.1, 52.37, 53.4, 54.4, 56.0, 58.37]; // v4 D4: every shot cut, not old scene cuts
export const zones = () => Object.fromEntries(ROOMS.map((_, i) => ['r' + i, [i * 100, 0]]));
// one settings object per room from a per-kind preset table; a preset may be a
// function of the room index when it needs world coordinates (particle bursts)
export const roomPlaces = presets => Object.fromEntries(ROOMS.map((kind, i) =>
  ['r' + i, typeof presets[kind] === 'function' ? presets[kind](i) : presets[kind]]));

// ---- the light rig (world/look/lights.js data): every place's visible source ----
// Window rooms: the key is a spot AT the window the set already draws (left wall,
// x-5.4, except phones where film.mjs puts it right, x+5.4), aimed into the room.
// Hall/Nobel: a stage spot from front-top (the house light) + red curtain bounce.
// Lab/dome/kitchen: the glowing thing in frame (diffraction board, star signs,
// pan) is a real point light, so haze, dust and faces all agree where light is.
// Colours/powers are linear; sky/ground is the hemisphere the faces fall back to.
const win = (i, side, color, power) => ({ id: 'window', kind: 'spot', pos: [i * 100 + side * 5.4, 4.4, -2.2],
  dir: [-side * .55, -.35, .75], cone: [35, 72], color, power, fall: .02, range: 28, wrap: .25 });
const fill = (i, color, power) => ({ id: 'room', kind: 'point', pos: [i * 100 + 3, 5.2, 4.5],
  color, power, fall: .03, range: 26, wrap: .4 });
const stage = (i, color, power) => ({ id: 'stage', kind: 'spot', pos: [i * 100, 7.5, 7],
  dir: [0, -.75, -.66], cone: [30, 58], color, power, fall: .012, range: 32, wrap: .2 });
const bounce = (i, power) => ({ id: 'curtain', kind: 'point', pos: [i * 100, 3.2, -2.0],
  color: [.9, .34, .3], power, fall: .05, range: 16, wrap: .5 });
const glow = (i, id, dx, y, z, color, power, fall = .06) => ({ id, kind: 'point',
  pos: [i * 100 + dx, y, z], color, power, fall, range: 14, wrap: .5 });

const RIG = {
  office:  i => ({ sky: [.42, .38, .30], ground: [.26, .22, .17],
    lights: [win(i, -1, [1, .9, .72], 2.6), fill(i, [.75, .8, .95], .55)] }),
  lab:     i => ({ sky: [.34, .40, .42], ground: [.20, .24, .24],
    lights: [win(i, -1, [.82, .95, 1], 2.4), glow(i, 'screen', -3.4, 3.4, -2.4, [1, .85, .45], .8), fill(i, [.8, .88, .95], .4)] }),
  labclose: i => ({ sky: [.33, .39, .41], ground: [.19, .23, .23],
    lights: [win(i, -1, [.82, .95, 1], 2.1), glow(i, 'screen', -.6, 3.8, -2.4, [1, .85, .45], 1.15), fill(i, [.8, .88, .95], .35)] }),
  dome:    i => ({ sky: [.40, .36, .30], ground: [.24, .20, .16],
    lights: [glow(i, 'stars', 0, 5.2, -2.2, [1, .82, .45], 1.7, .04),
      { id: 'side', kind: 'point', pos: [i * 100 + 5, 4.6, 3.5], color: [.6, .7, 1], power: .55, fall: .03, range: 24, wrap: .4 }] }),
  corridor: i => ({ sky: [.38, .37, .34], ground: [.23, .22, .20],
    lights: [{ id: 'door', kind: 'spot', pos: [i * 100 - 5.8, 3.8, -2.4], dir: [.55, -.3, .75], cone: [35, 72],
      color: [1, .88, .7], power: 2.3, fall: .02, range: 26, wrap: .25 }, fill(i, [.72, .8, .95], .45)] }),
  hall:    i => ({ sky: [.30, .24, .20], ground: [.18, .13, .11],
    lights: [stage(i, [1, .88, .7], 3.2), bounce(i, .5)] }),
  journal: i => ({ sky: [.36, .38, .40], ground: [.22, .23, .24],
    lights: [win(i, -1, [.9, .95, 1], 2.0), glow(i, 'desk', 1.4, 2.6, -.6, [1, .85, .6], .45, .09), fill(i, [.8, .85, .95], .35)] }),
  press:   i => ({ sky: [.44, .40, .32], ground: [.27, .23, .18],
    lights: [win(i, -1, [1, .92, .76], 2.7), glow(i, 'press', 4.5, 4.2, -2.2, [1, .9, .7], .6), fill(i, [.8, .85, .95], .5)] }),
  phones:  i => ({ sky: [.36, .42, .46], ground: [.21, .25, .27],
    lights: [win(i, 1, [.75, .9, 1], 2.5), glow(i, 'screens', 0, 2.9, 1.2, [.65, .85, 1], .75, .07), fill(i, [.85, .9, 1], .4)] }),
  nobel:   i => ({ sky: [.38, .30, .22], ground: [.22, .16, .12],
    lights: [stage(i, [1, .82, .5], 3.6), bounce(i, .7)] }),
  kitchen: i => ({ sky: [.46, .38, .28], ground: [.28, .22, .16],
    lights: [win(i, -1, [1, .78, .52], 2.8), glow(i, 'stove', .45, 2.0, .95, [1, .6, .35], .85, .08), fill(i, [1, .9, .78], .5)] }),
};
export const rigPlaces = () => roomPlaces(RIG);
