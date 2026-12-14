// Dan stage 5 (shading pass): what each place wants from world/look/rigshade.js.
// Plain data, same shape as the engine's own examples/s4_shade/shade.mjs. Lights
// come from the rig in places.mjs (the visible window / stage spot / glowing
// board / stove), so the shadow side of every face points away from a source
// the audience can see. `floor` is the shadow-side multiplier (faces stay
// faces), `keyMin` the lit side, `hard` how drawn the terminator is, `low`
// the fall toward the feet, `chest` the head's shadow on the chest, `rim`
// the catch of light on the head's edge toward the source.
import { zones, roomPlaces, CUTS } from './places.mjs';

const PLACES = {
  // office: hard-ish window key from the left, warm lit side, neutral shadow
  office: { exposure: 1, sat: .96, keyTint: [1, .96, .88], hard: .58, front: .05,
    rim: .65, rimFill: .5, low: .56, chest: .36, floor: [.70, .66, .62], keyMin: [.99, .96, .90],
    aerial: { color: [.84, .76, .62], density: .012, max: .14 } },
  // lab: cooler key, the board's gold is the fill/rim side
  lab: { exposure: 1, sat: .94, keyTint: [.94, .98, 1.02], fillTint: [1.04, .98, .86], hard: .52, front: .05,
    rim: .7, rimFill: .65, low: .54, chest: .36, floor: [.60, .64, .66], keyMin: [.94, .98, 1.0],
    aerial: { color: [.70, .79, .82], density: .013, max: .15 } },
  labclose: { exposure: 1, sat: .95, keyTint: [.94, .98, 1.02], fillTint: [1.05, .98, .85], hard: .55, front: .05,
    rim: .78, rimFill: .75, low: .54, chest: .38, floor: [.59, .63, .65], keyMin: [.94, .98, 1.0],
    aerial: { color: [.70, .79, .82], density: .014, max: .16 } },
  // dome: softest terminator in the film, gold rim from the stars above-behind
  dome: { exposure: 1.02, sat: 1, keyTint: [1.02, .97, .86], hard: .42, front: .02,
    rim: .85, rimFill: .55, low: .6, chest: .32, floor: [.68, .63, .56], keyMin: [1.0, .96, .88],
    aerial: { color: [.86, .76, .58], density: .014, max: .16 } },
  // corridor: door light behind him, faces a little drained on the way out
  corridor: { exposure: .97, sat: .9, keyTint: [1, .95, .88], hard: .55, front: .05,
    rim: .7, rimFill: .5, low: .52, chest: .36, floor: [.62, .61, .59], keyMin: [.97, .94, .89],
    aerial: { color: [.78, .76, .71], density: .012, max: .14 } },
  // hall: stage spot from front-top — hardest key, deepest shadow floor, red rim
  hall: { exposure: 1, sat: .96, keyTint: [1.01, .95, .86], fillTint: [1.05, .82, .78], hard: .64, front: .3,
    rim: .8, rimFill: .8, low: .5, chest: .4, floor: [.58, .54, .52], keyMin: [1.0, .96, .89],
    aerial: { color: [.80, .66, .56], density: .014, max: .16 } },
  // journal: grey window, drained colour, the rejection reads cold
  journal: { exposure: .97, sat: .84, keyTint: [.95, .98, 1.02], hard: .56, front: .05,
    rim: .55, rimFill: .45, low: .53, chest: .36, floor: [.68, .70, .72], keyMin: [.94, .97, 1.0],
    aerial: { color: [.72, .76, .79], density: .012, max: .14 } },
  // press: warm window again, colour back in the faces
  press: { exposure: 1.01, sat: .98, keyTint: [1, .96, .88], hard: .52, front: .05,
    rim: .68, rimFill: .5, low: .57, chest: .35, floor: [.67, .63, .58], keyMin: [.99, .96, .90],
    aerial: { color: [.85, .77, .63], density: .011, max: .13 } },
  // phones: blue window from the RIGHT (the one room that flips), screen fill
  phones: { exposure: 1, sat: .96, keyTint: [.92, .97, 1.03], fillTint: [.88, .97, 1.05], hard: .52, front: .05,
    rim: .72, rimFill: .7, low: .55, chest: .35, floor: [.59, .64, .68], keyMin: [.92, .97, 1.0],
    aerial: { color: [.68, .78, .84], density: .013, max: .15 } },
  // Nobel: the hall gilded — warmest key, strongest rim, faces lift
  nobel: { exposure: 1.03, sat: 1, keyTint: [1.03, .95, .82], fillTint: [1.05, .84, .78], hard: .56, front: .3,
    rim: .95, rimFill: .85, low: .56, chest: .38, floor: [.64, .58, .52], keyMin: [1.01, .96, .87],
    aerial: { color: [.86, .71, .54], density: .014, max: .16 } },
  // kitchen dawn: soft warm key, stove glow as fill, gentlest shadows
  kitchen: { exposure: 1.02, sat: 1, keyTint: [1.03, .94, .82], fillTint: [1.05, .9, .8], hard: .42, front: .05,
    rim: .75, rimFill: .6, low: .6, chest: .32, floor: [.69, .63, .56], keyMin: [1.0, .95, .87],
    aerial: { color: [.88, .77, .60], density: .011, max: .13 } },
};

export const makeShade = () => ({
  zones: zones(),
  steps: CUTS,   // hard cuts: the light window never reads across a cut
  places: roomPlaces(PLACES),
  // story moods, keyed to the locked beats; in/out 0 where the mood starts on a cut
  moods: [
    // expulsion: the manager's light is hard, Dan falls a little out of it
    { t0: 0, t1: 5.6, in: 0, out: 0, hard: .68, who: { mgr1: 1.05, dan1: .94 } },
    // "impossible": the board's light finds Dan
    { t0: 8.16, t1: 10.3, in: .25, out: 0, exposure: 1.08, tintK: [1.03, 1, .94], who: { dan2: 1.1 } },
    // dome wonder: soft, warm, rim up
    { t0: 14.3, t1: 18.5, in: 0, out: 0, exposure: 1.1, hard: .38, rim: .95 },
    // fired: drained and dimmer in the corridor
    { t0: 22.0, t1: 26.4, in: 0, out: 0, exposure: .9, sat: .85, floorK: .92, who: { dan6: .92 } },
    // Pauling's lectures: hard stage light, Dan small in the audience
    { t0: 30.3, t1: 39.3, in: 0, out: 0, hard: .7, exposure: .97, who: { dan8: .9, dan9: .9 } },
    // NOT OF INTEREST: coldest faces in the film
    { t0: 39.3, t1: 42.1, in: 0, out: 0, exposure: .94, sat: .8 },
    // FOUND!: warmth comes back on the press beat
    { t0: 44.17, t1: 45.3, in: .2, out: 0, exposure: 1.12, tintK: [1.04, 1, .93] },
    // phones: everybody lit, Dan brightest
    { t0: 47.86, t1: 49.5, in: .25, out: 0, exposure: 1.1, who: { dan12: 1.08 } },
    // Nobel: Dan in the gold, audience a step down
    { t0: 49.5, t1: 52.3, in: 0, out: 0, exposure: 1.1, rim: 1.0, who: { dan13: 1.12, '*': .96 } },
    // kitchen: dawn softness, the star in the pan
    { t0: 52.3, t1: 55.9, in: 0, out: 0, exposure: 1.08, hard: .38 },
    // finale: he was right — Dan lifts, the manager drops out of the light
    { t0: 59.44, t1: 61.07, in: .25, out: 0, exposure: 1.13, hard: .5, who: { dan15: 1.12, mgr15: .92 } },
  ],
});
