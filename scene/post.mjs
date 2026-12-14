// Dan stage 4 (post processing): what each place gets from world/look/post.js.
// Plain data, same shape as the engine's own examples/s4_shade/post.mjs.
// Rules kept: hard cuts on the voice (moves: [] — settings switch, never blend),
// characters are never in the haze/DoF/bloom targets (post.js draws actors sharp
// on top; only the grade touches them), focus auto-picks the acting character
// except the four beats named below, signs the story reads stay near focus
// (aperture 18-24, maxBlur 22: the wall softens, the words survive).
import { zones, roomPlaces } from './places.mjs';

// dust in the light: one slow layer per interior, lit by the place's own rig
const dust = (count, color, alpha = .5) => [{ mode: 'box', count, box: [16, 6, 11],
  vel: [.02, -.012, .015], velVar: [.04, .025, .04], sway: .3, swaySpeed: .12,
  size: .005, sizeVar: 1.4, color, alpha, lit: 1.25, ambient: .02, twinkle: .5,
  nearFade: [2, 4], farFade: .03 }];

const PLACES = {
  // warm office air, window light hanging in it; the book/manager stay sharp
  office: {
    air: { density: .007, start: [7, 15], far: 55, color: [.30, .24, .16], lights: .2, g: .3,
      noise: .18, noiseScale: .3, noiseSpeed: .05, perLight: { window: 1.2 } },
    dof: { aperture: 20, nearK: .55, dead: .5 }, bloom: { k: .10, thr: .92 },
    grade: { gamma: 1.05, contrast: 1.06, saturation: 1.04, gr: 1.02, gb: .98, vignette: .46 },
    particles: dust(240, [1, .9, .74]),
  },
  // cooler lab air; the diffraction board is the thing that glows
  lab: {
    air: { density: .009, start: [6, 14], far: 55, color: [.20, .26, .28], lights: .22, g: .3,
      noise: .2, noiseScale: .3, noiseSpeed: .05, perLight: { screen: 1.6 } },
    dof: { aperture: 22, nearK: .55, dead: .5 }, bloom: { k: .16, thr: .86 },
    grade: { gamma: 1.04, contrast: 1.07, saturation: .98, gr: .98, gb: 1.04, vignette: .48 },
    particles: dust(200, [.85, .95, 1], .42),
  },
  labclose: {
    air: { density: .010, start: [6, 13], far: 50, color: [.20, .26, .28], lights: .26, g: .35,
      noise: .2, noiseScale: .3, noiseSpeed: .05, perLight: { screen: 1.8 } },
    dof: { aperture: 22, nearK: .55, dead: .5 }, bloom: { k: .19, thr: .84 },
    grade: { gamma: 1.04, contrast: 1.08, saturation: 1.0, gr: .98, gb: 1.04, vignette: .5 },
    particles: dust(200, [.9, .95, 1], .45),
  },
  // the dome: gold haze under the stars, gentlest DoF (the pattern is the story)
  dome: {
    air: { density: .011, start: [6, 14], far: 55, color: [.32, .25, .15], lights: .3, g: .4,
      noise: .25, noiseScale: .22, noiseSpeed: .04, perLight: { stars: 1.7 } },
    dof: { aperture: 18, nearK: .55, dead: .55 }, bloom: { k: .20, thr: .82 },
    grade: { gamma: 1.06, contrast: 1.05, saturation: 1.08, gr: 1.03, gb: .97, vignette: .44 },
    particles: dust(340, [1, .86, .6], .6),
  },
  // walked out: thinner, greyer air than the office he is leaving
  corridor: {
    air: { density: .008, start: [7, 15], far: 55, color: [.26, .25, .23], lights: .18, g: .3,
      noise: .15, noiseScale: .3, noiseSpeed: .05, perLight: { door: 1.2 } },
    dof: { aperture: 20, nearK: .55, dead: .5 }, bloom: { k: .10, thr: .92 },
    grade: { gamma: 1.03, contrast: 1.06, saturation: .94, gb: 1.02, vignette: .5 },
    particles: dust(160, [.95, .92, .85], .4),
  },
  // lecture hall: stage light in dusty air, curtain red in the murk, audience soft
  hall: {
    air: { density: .010, start: [6, 14], far: 55, color: [.26, .17, .13], lights: .26, g: .35,
      noise: .22, noiseScale: .26, noiseSpeed: .04, perLight: { stage: 1.3, curtain: .6 } },
    dof: { aperture: 24, nearK: .55, dead: .5 }, bloom: { k: .14, thr: .88 },
    grade: { gamma: 1.04, contrast: 1.08, saturation: 1.02, gr: 1.02, gb: .98, vignette: .54 },
    particles: dust(300, [1, .88, .7], .5),
  },
  // journal office: the greyest room in the film, almost nothing glows
  journal: {
    air: { density: .008, start: [7, 15], far: 55, color: [.24, .26, .28], lights: .16, g: .25,
      noise: .15, noiseScale: .3, noiseSpeed: .04 },
    dof: { aperture: 20, nearK: .55, dead: .5 }, bloom: { k: .06, thr: .95 },
    grade: { gamma: 1.02, contrast: 1.07, saturation: .88, gb: 1.04, vignette: .52 },
    particles: dust(150, [.9, .93, 1], .38),
  },
  // reprints/press: warm again, FOUND! carries a little glow
  press: {
    air: { density: .007, start: [7, 15], far: 55, color: [.30, .25, .17], lights: .2, g: .3,
      noise: .18, noiseScale: .3, noiseSpeed: .05, perLight: { window: 1.2 } },
    dof: { aperture: 20, nearK: .55, dead: .5 }, bloom: { k: .14, thr: .88 },
    grade: { gamma: 1.06, contrast: 1.06, saturation: 1.06, gr: 1.02, gb: .98, vignette: .44 },
    particles: dust(220, [1, .9, .74]),
  },
  // phones round the world: blue window (right), screens glow, air a touch electric
  phones: {
    air: { density: .009, start: [6, 14], far: 55, color: [.18, .25, .30], lights: .24, g: .3,
      noise: .2, noiseScale: .3, noiseSpeed: .06, perLight: { screens: 1.6, window: 1.1 } },
    dof: { aperture: 22, nearK: .55, dead: .5 }, bloom: { k: .16, thr: .86 },
    grade: { gamma: 1.05, contrast: 1.06, saturation: 1.02, gr: .98, gb: 1.03, vignette: .46 },
    particles: dust(180, [.82, .92, 1], .45),
  },
  // Nobel: the hall gilded; confetti falls once, on the medal raise (51.1s)
  nobel: i => ({
    air: { density: .010, start: [6, 14], far: 55, color: [.32, .23, .14], lights: .3, g: .4,
      noise: .22, noiseScale: .26, noiseSpeed: .04, perLight: { stage: 1.4, curtain: .6 } },
    dof: { aperture: 22, nearK: .55, dead: .5 }, bloom: { k: .18, thr: .85 },
    grade: { gamma: 1.07, contrast: 1.06, saturation: 1.1, gr: 1.04, gb: .96, vignette: .5 },
    particles: [...dust(300, [1, .86, .6], .55),
      { mode: 'burst', t0: 51.05, stagger: .35, life: 1.6, count: 200, at: [i * 100, 6.6, .4],
        spread: [10, 1, 4.5], vel: [0, -.7, 0], velVar: [.5, .3, .5], gravity: -.7, drag: .8,
        size: .032, sizeVar: 1.2, sway: .25, swaySpeed: 2.4, shape: 'puff',
        color: [1, .82, .45], alpha: .85, opaque: .55, lit: 1.5, ambient: .04, nearFade: [2, 4] }],
  }),
  // kitchen dawn: warmest air in the film, the pan star glows, softest focus
  kitchen: {
    air: { density: .008, start: [6, 14], far: 55, color: [.34, .26, .16], lights: .24, g: .35,
      noise: .2, noiseScale: .28, noiseSpeed: .04, perLight: { window: 1.3, stove: 1.5 } },
    dof: { aperture: 18, nearK: .55, dead: .55 }, bloom: { k: .15, thr: .87 },
    grade: { gamma: 1.07, contrast: 1.05, saturation: 1.08, gr: 1.04, gb: .96, vignette: .42 },
    particles: dust(260, [1, .86, .62], .55),
  },
};

export const makePost = () => ({
  quality: 'auto', maxBlur: 22, blend: .14,
  zones: zones(),
  moves: [],   // every change of place is a hard cut on the voice: switch, never blend
  // where the story looks when the automatic pick (big and central) is not it:
  // the impossible thing, the FOUND! paper, the medal, the final point at WRONG
  focus: [[8.16, 10.3, 'dan2'], [44.17, 45.3, 'dan11'], [51.1, 52.3, 'dan13'], [59.44, 61.07, 'dan15']],
  places: roomPlaces(PLACES),
});
