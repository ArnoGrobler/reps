// Kettlebell exercises. A bell in one hand turns over with `bellL` (0 hangs on from the fingers, -100 lies on the
// back of the forearm: rack and overhead); one held by the sides of its handle turns with `tip`.

import { D, HIP_WIDTH, LUNGE, arm, flat, gait, goblet, kneel, leg, over, plant, racked, reach, stand } from './kit.js';

const RACK = -100, IN = [-1, 0, 0];
const rackL = { handL: racked, bellL: RACK };
const up = (deg = 177, out = 3) => reach(D(deg, out), [-0.35, 0, 1], 1);                        // locked out overhead, palm forward
const halfway = arm([0.8, 0.05, 0.5], [-0.06, 1, 0.04], [-0.7, 0, 0.75], 1);
const free = (deg = 6, out = 16) => reach(D(deg, out), IN, 0.3);                                // the other arm
const pair = (deg) => reach(D(deg, -11.05), D(deg - 90), 1);                                     // both hands on one handle, arms long
const one = (deg, out = -9) => reach(D(deg, out), D(deg - 90), 1);
const low = (y, z, elbow = [1, 0, -0.4]) => ({ on: 'shoulders', at: [0.063, y, z], fingers: [-0.1, -1, 0.1], palm: [0, 0, -1], elbow, curl: 1, wrist: 24 });
const swingFeet = plant(0.34, -0.03, 26, 0, { knee: [1.1, 0, 1] }), upright = { at: [0, -0.02, 0.01], turn: [-2, 0, 0] }, hinge = { at: [0, -0.22, -0.22], turn: [54, 0, 0] }, half = { at: [0, -0.08, -0.13], turn: [32, 0, 0] };
const flatBack = { back: [4, 0, 0], head: [-30, 0, 0] }, tall = { back: [0, 0, 0], head: [0, 0, 0] };
const hike = { hips: hinge, ...flatBack, handL: one(-11, -16), handR: free(-34, 30), bellL: 0 };
const kneesUp = plant(0.14, 0.3, 4, 0, { knee: [0.05, 1, 0.5] });
const onBack = { hips: { at: [0, -0.88, 0], turn: [-91, 0, 0] }, head: [5, 0, 0] };
const overhead = { red: ['shoulders', 'triceps'], yellow: ['core'] };
const lunge = (a, b, stand0, more = {}) => [
  [0, { hips: stand, feet: HIP_WIDTH, ...stand0 }],
  [0.16, { hips: { at: [0.02, -0.06, -0.08], turn: [4, 0, 0] }, footR: { ...plant(0.12, -0.45, 3, 38), at: [0.12, 0.05, -0.45] } }],
  [0.3, { hips: { at: [0, -0.24, -0.33], turn: [5, 0, 0] }, footR: plant(0.12, LUNGE.back - 0.43, 0, LUNGE.heel) }],
  [0.5, { hips: { at: [0, LUNGE.deep, -0.43], turn: [5, 0, 0] } }],
  [0.7, { hips: { at: [0, -0.24, -0.33] } }],
  [0.85, { hips: { at: [0.02, -0.06, -0.08], turn: [4, 0, 0] }, footR: { ...plant(0.12, -0.45, 3, 38), at: [0.12, 0.05, -0.45] } }],
];

export const KETTLEBELL = {
  'kb-cossack-squat': {
    view: { turn: 12, up: 8 }, gear: 'goblet', swap: true, down: true,
    frames: [
      [0, { hips: { at: [0, -0.1, -0.02], turn: [6, 0, 0] }, ...tall, hands: goblet, feet: { on: 'spot', at: [0.55, 0.116, -0.03], toes: [0.3, 0, 1], sole: [0, -1, 0] } }],
      [0.46, { hips: { at: [0.36, -0.49, -0.15], turn: [28, 0, 0] }, back: [8, 0, 0], head: [-18, 0, 0], footR: { on: 'spot', at: [0.55, 0.1, -0.03], toes: [0.5, 0.75, 0.6], sole: [0.3, -0.6, 0.75] } }],
      [0.54, {}],
    ],
  },
  'kb-reverse-lunge': { view: { turn: -56, up: 7 }, gear: 'goblet', frames: lunge(0, 0, { hands: goblet }) },
  'kb-lateral-lunge': {
    view: { turn: -14, up: 7 }, gear: 'goblet',
    frames: [
      [0, { hips: stand, ...tall, footL: plant(0.1, -0.03, 4), footR: plant(0.1, -0.03, 4), hands: goblet }],
      [0.14, { hips: { at: [0.1, -0.05, -0.02], turn: [6, 0, 0] }, footL: { ...plant(0.44, -0.03, 6, 8), at: [0.44, 0.06, -0.03] } }],
      [0.26, { hips: { at: [0.34, -0.12, -0.06], turn: [14, 0, 0] }, footL: plant(0.8, -0.03, 10) }],
      [0.5, { hips: { at: [0.64, -0.37, -0.2], turn: [36, 0, 0] }, back: [4, 0, 0], head: [-22, 0, 0] }],
      [0.74, { hips: { at: [0.34, -0.12, -0.06], turn: [14, 0, 0] }, ...tall }],
      [0.87, { hips: { at: [0.1, -0.05, -0.02], turn: [6, 0, 0] }, footL: { ...plant(0.44, -0.03, 6, 8), at: [0.44, 0.06, -0.03] } }],
    ],
  },
  'kb-walking-lunge': {   // the floor moves under him
    view: { turn: -56, up: 7 }, gear: 'goblet', swap: true,
    frames: [
      [0, { hips: { at: [0, LUNGE.deep, 0], turn: [4, 0, 0] }, ...tall, hands: goblet, footL: plant(0.12, LUNGE.front, 3), footR: plant(0.12, LUNGE.back, 0, LUNGE.heel) }],
      [0.3, { hips: { at: [0.02, -0.2, 0.02], turn: [6, 0, 0] }, footL: plant(0.12, 0.17, 3), footR: { ...plant(0.12, -0.5, 0, 60), at: [0.12, 0.06, -0.5] } }],
      [0.52, { hips: { at: [0.02, -0.05, 0], turn: [3, 0, 0] }, footL: plant(0.12, -0.04, 3, 0), footR: { ...plant(0.12, -0.02, 2, 24), at: [0.12, 0.15, -0.02] } }],
      [0.74, { hips: { at: [0, -0.16, 0], turn: [3, 0, 0] }, footL: plant(0.12, -0.33, 1, 34), footR: { ...plant(0.12, 0.5, 3, 4), at: [0.12, 0.03, 0.5] } }],
    ],
  },
  'kb-sumo-deadlift': {
    view: { turn: 32, up: 8 }, gear: 'two',
    frames: [
      [0, { hips: { at: [0, -0.4, -0.24], turn: [52, 0, 0] }, back: [4, 0, 0], head: [-26, 0, 0], feet: plant(0.36, -0.03, 34), hands: low(-0.585, 0.06) }],
      [0.46, { hips: { at: [0, -0.06, 0.01], turn: [0, 0, 0] }, ...tall, hands: low(-0.52, 0.29) }],
      [0.58, {}],
    ],
  },
  'kb-rdl': {
    red: ['hamstrings', 'glutes'], yellow: ['lower back'], view: { turn: -112, up: 9 }, gear: 'two',
    frames: [
      [0, { hips: stand, ...tall, feet: plant(0.13, -0.03, 6), hands: low(-0.52, 0.29) }],
      [0.5, { hips: { at: [0, -0.1, -0.24], turn: [78, 0, 0] }, back: [2, 0, 0], head: [-26, 0, 0], hands: low(-0.585, 0.1) }],
    ],
  },
  'kb-single-leg-deadlift': {
    red: ['hamstrings', 'glutes'], yellow: ['core'], view: { turn: -108, up: 9 }, gear: 'bellR', calm: 0.4,
    frames: [
      [0, { hips: { at: [0.05, -0.02, 0], turn: [2, 0, 0] }, ...tall, footL: plant(0.08, -0.03, 4), footR: leg(D(-2, 3), D(-62, 3), 30), handR: reach(D(6, 14), IN, 1), handL: free(4, 18), bellR: 0 }],
      [0.5, { hips: { at: [0.05, -0.075, -0.13], turn: [80, 0, 0] }, back: [2, 0, 0], head: [-18, 0, 0], footR: leg(D(-82, 2), D(-88, 2), 20), handR: reach(D(2, 0), IN, 1), handL: free(2, 34) }],
    ],
  },
  'kb-swing': {
    red: ['glutes', 'hamstrings'], yellow: ['core'], view: { turn: -56, up: 7, tall: 1.95 }, gear: 'two', fast: true,
    frames: [
      [0, { hips: upright, ...tall, feet: swingFeet, hands: pair(88) }],
      [0.2, { hips: { at: [0, -0.02, -0.01], turn: [2, 0, 0] }, hands: pair(56) }],
      [0.34, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], hands: pair(12) }],
      [0.5, { hips: hinge, ...flatBack, hands: pair(-11) }],
      [0.66, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], hands: pair(8) }],
      [0.8, { hips: { at: [0, -0.02, 0], turn: [0, 0, 0] }, ...tall, hands: pair(48) }],
    ],
  },
  'kb-single-arm-swing': {
    red: ['glutes', 'hamstrings'], yellow: ['core', 'obliques'], view: { turn: -56, up: 7, tall: 1.95 }, gear: 'bellL', fast: true,
    frames: [
      [0, { hips: upright, ...tall, feet: swingFeet, handL: one(88), handR: free(16, 26), bellL: 0 }],
      [0.2, { hips: { at: [0, -0.02, -0.01], turn: [2, 0, 0] }, handL: one(56) }],
      [0.34, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(12), handR: free(-6, 28) }],
      [0.5, hike],
      [0.66, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(8), handR: free(-6, 28) }],
      [0.8, { hips: { at: [0, -0.02, 0], turn: [0, 0, 0] }, ...tall, handL: one(48), handR: free(10, 26) }],
    ],
  },
  'kb-clean': {
    red: ['glutes', 'hamstrings'], yellow: ['core'], view: { turn: -50, up: 7 }, gear: 'bellL', fast: true,
    frames: [
      [0, { hips: upright, ...tall, feet: swingFeet, ...rackL, handR: free(8, 22) }],
      [0.12, {}],
      [0.27, { hips: { at: [0, -0.04, -0.03], turn: [10, 0, 0] }, handL: arm(D(24, 6), D(70, -4), IN, 1), bellL: -40 }],
      [0.38, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(10), handR: free(-6, 28), bellL: 0 }],
      [0.5, hike],
      [0.62, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(8), handR: free(-6, 28) }],
      [0.74, { hips: upright, ...tall, handL: arm(D(-14, 14), D(82, 4), IN, 1), handR: free(8, 24), bellL: -18 }],
      [0.87, { hips: { at: [0, -0.06, 0], turn: [0, 0, 0] }, ...rackL }],
    ],
  },
  'kb-clean-and-press': {
    red: ['shoulders', 'glutes'], yellow: ['core'], view: { turn: -46, up: 7, tall: 2.45 }, gear: 'bellL', fast: true,
    frames: [
      [0, { hips: upright, ...tall, feet: swingFeet, ...rackL, handR: free(8, 22) }],
      [0.06, {}],
      [0.16, { handL: halfway }], [0.27, { handL: up() }], [0.33, {}], [0.44, { handL: halfway }],
      [0.53, { handL: racked }], [0.57, {}],
      [0.65, { hips: { at: [0, -0.04, -0.03], turn: [10, 0, 0] }, handL: arm(D(24, 6), D(70, -4), IN, 1), bellL: -40 }],
      [0.71, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(10), handR: free(-6, 28), bellL: 0 }],
      [0.78, hike],
      [0.85, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(8), handR: free(-6, 28) }],
      [0.91, { hips: upright, ...tall, handL: arm(D(-14, 14), D(82, 4), IN, 1), handR: free(8, 24), bellL: -18 }],
    ],
  },
  'kb-snatch': {
    red: ['glutes', 'shoulders'], yellow: ['hamstrings', 'core'], view: { turn: -50, up: 7, tall: 2.45 }, gear: 'bellL', fast: true,
    frames: [
      [0, { hips: upright, ...tall, feet: swingFeet, handL: up(), handR: free(8, 22), bellL: RACK }],
      [0.12, {}],
      [0.27, { handL: arm(D(96, 14), D(118, 4), [-0.8, -0.6, 0], 1), bellL: -60 }],
      [0.38, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(22), handR: free(-6, 28), bellL: 0 }],
      [0.5, hike],
      [0.62, { hips: half, back: [2, 0, 0], head: [-14, 0, 0], handL: one(10), handR: free(-6, 28) }],
      [0.74, { hips: upright, ...tall, handL: arm(D(48, 34), D(98, 0), [-0.8, -0.6, 0], 1), handR: free(8, 24), bellL: -10 }],
      [0.84, { handL: arm(D(116, 24), D(160, 2), [-0.6, -0.2, 0.8], 1), bellL: -70 }],
      [0.92, { handL: up(), bellL: RACK }],
    ],
  },
  'kb-high-pull': {
    red: ['glutes', 'traps'], yellow: ['shoulders', 'hamstrings'], view: { turn: 30, up: 8 }, gear: 'two',
    frames: [
      [0, { hips: { at: [0, -0.38, -0.24], turn: [52, 0, 0] }, back: [4, 0, 0], head: [-26, 0, 0], feet: plant(0.36, -0.03, 32, 0, { knee: [1.1, 0, 1] }), hands: low(-0.585, 0.08) }],
      [0.28, { hips: { at: [0, -0.06, 0.01], turn: [0, 0, 0] }, ...tall, hands: low(-0.5, 0.29, [1, 0.2, -0.2]) }],
      [0.48, { hands: low(-0.1, 0.3, [1, 0.75, -0.1]) }],
      [0.56, {}],
      [0.74, { hands: low(-0.5, 0.29, [1, 0.2, -0.2]) }],
    ],
  },
  'kb-thruster': {
    red: ['quads', 'glutes'], yellow: ['shoulders'], view: { turn: 32, up: 6, tall: 2.45 }, gear: 'horns',
    frames: [
      [0, { hips: stand, ...tall, feet: plant(0.2, -0.03, 20), hands: { ...goblet, on: 'chest' }, tip: 0 }],
      [0.34, { hips: { at: [0, -0.48, -0.2], turn: [30, 0, 0] }, back: [6, 0, 0], head: [-20, 0, 0] }],
      [0.56, { hips: { at: [0, -0.03, 0], turn: [2, 0, 0] }, ...tall, hands: { ...goblet, at: [0.064, 0.2, 0.27], elbow: [0.6, -1, 0] } }],
      [0.72, { hips: stand, hands: { ...goblet, at: [0.064, 0.6, 0.11], elbow: [0.9, -0.2, 0.3] } }],
      [0.8, {}],
      [0.92, { hands: { ...goblet, at: [0.064, 0.2, 0.27], elbow: [0.6, -1, 0] } }],
    ],
  },
  'kb-turkish-get-up': (() => {   // up from the floor to standing under the bell, and back down the same way
    const hand = reach([0, 1, 0], [-0.35, 0, 1], 1), prop = { ...flat(0.47, -0.34, 120), elbow: [0.4, 0, -1] };
    const lie = { hips: { at: [0, -0.815, 0], turn: [-91, 0, 0] }, back: [0, 0, 0], head: [6, 6, 0], footL: plant(0.21, 0.3, 8, 0, { knee: [0.25, 1, 0.5] }), footR: leg(D(89, 14), D(89, 14), 5), handR: { ...flat(0.55, -0.12, 60), elbow: [0.6, 0.5, -1] } };
    const elbow = { hips: { at: [0, -0.83, 0], turn: [-63, -6, 0] }, back: [14, -22, -6], head: [0, 26, 0], handR: { ...flat(0.52, -0.2, 90), elbow: [0.9, -0.5, -0.7] } };
    const palm = { hips: { at: [0, -0.83, 0], turn: [-48, -10, 0] }, back: [12, -20, -8], head: [-4, 28, 0], handR: prop };
    const bridge = { hips: { at: [-0.03, -0.64, -0.03], turn: [-62, -10, -8] }, back: [2, -14, -10], head: [-4, 26, 0], footR: { on: 'spot', at: [0.17, 0.118, 0.74], point: 4 } };
    const slide = { hips: { at: [-0.04, -0.6, -0.045], turn: [-54, -12, -18] }, back: [2, -12, -12], head: [-5, 27, 2], footR: { on: 'spot', at: [0.17, 0.17, 0.48], point: 14, knee: [0.4, 0.6, 0.7] } };
    const tuck = { hips: { at: [-0.05, -0.57, -0.06], turn: [-46, -14, -30] }, back: [2, -10, -14], head: [-6, 28, 4], footR: { on: 'spot', at: [0.16, 0.222, 0.22], point: 10, knee: [0.7, 0.1, 0.7] } };
    const pass = { hips: { at: [-0.06, -0.48, -0.1], turn: [-18, -18, -50] }, back: [2, -9, -18], head: [-6, 29, 7], footR: { on: 'spot', at: [0.25, 0.25, -0.14], point: 26, knee: [0.6, -0.2, 0.8] } };
    const back = { hips: { at: [-0.055, -0.43, -0.11], turn: [-6, -19, -58] }, back: [2, -9, -23], footR: { on: 'spot', at: [0.21, 0.17, -0.44], point: 62, knee: [0.4, -0.6, 0.8] } };
    const sweep = { hips: { at: [-0.05, -0.385, -0.12], turn: [8, -20, -62] }, back: [2, -8, -26], head: [-6, 30, 10], footR: { on: 'knee', at: [0.17, 0.062, -0.16], shin: [0.1, 0.03, -1], point: 60 } };
    const kneeling = { hips: { at: [0, -0.47, -0.1], turn: [0, 0, 0] }, back: [0, 0, 0], head: [-6, 6, 0], handR: free(6, 22), footR: { on: 'knee', at: [0.13, 0.062, -0.16], shin: [0, 0.03, -1], point: 60 } };
    const rise = { hips: { at: [0.02, -0.24, 0.08], turn: [12, 0, 0] }, back: [2, 0, 0], footR: { on: 'spot', at: [0.13, 0.22, -0.32], point: 48 } }, through = { hips: { at: [0.02, -0.1, 0.2], turn: [7, 0, 0] }, footR: { on: 'spot', at: [0.13, 0.25, 0.12], point: 0 } }, stood = { hips: { at: [0.02, -0.02, 0.29], turn: [0, 0, 0] }, head: [-4, 4, 0], footR: plant(0.13, 0.28, 6) };
    const all = { ...lie }, up = [[0.03, {}], [0.1, elbow], [0.17, palm], [0.22, bridge], [0.25, slide], [0.28, tuck], [0.31, pass], [0.335, back], [0.36, sweep], [0.405, kneeling], [0.44, rise], [0.47, through], [0.495, stood]].map(([t, p]) => [t, { ...Object.assign(all, p) }]);
    return { red: ['shoulders', 'core'], yellow: ['glutes'], view: { turn: -40, up: 12, tall: 2.45 }, gear: 'bellL', down: true, frames: [[0, { ...lie, handL: hand, bellL: RACK }], ...up, ...up.map(([t, p]) => [1.02 - t, p]).reverse()] };
  })(),
  'kb-floor-press': {
    red: ['chest', 'triceps'], yellow: ['shoulders'], view: { turn: -58, up: 18 }, rest: true, gear: 'bellL',
    frames: [
      [0, { ...onBack, feet: kneesUp, handL: arm([0.72, -0.12, 0.68], [0.02, 1, 0.02], [-0.5, 0, 0.85], 1), handR: reach([0.8, -0.13, 0.6], [0, -1, 0], 0.16), bellL: RACK }],
      [0.08, {}],
      [0.5, { handL: arm([0.03, 1, 0.12], [0.0, 1, 0.02], [-0.5, 0, 0.85], 1) }],
      [0.6, {}],
    ],
  },
  'kb-bottoms-up-floor-press': {
    red: ['chest', 'triceps'], yellow: ['forearms'], view: { turn: -58, up: 18 }, rest: true, gear: 'bellL',
    frames: [
      [0, { ...onBack, feet: kneesUp, handL: arm([0.72, -0.12, 0.68], [0.02, 1, 0.02], [-0.5, 0, 0.85], 1), handR: reach([0.8, -0.13, 0.6], [0, -1, 0], 0.16), bellL: 0 }],
      [0.08, {}],
      [0.5, { handL: arm([0.03, 1, 0.12], [0.0, 1, 0.02], [-0.5, 0, 0.85], 1) }],
      [0.6, {}],
    ],
  },
  'kb-half-kneeling-press': {
    ...overhead, view: { turn: -44, up: 7 }, gear: 'bellL', down: true,
    frames: [
      [0, { hips: { at: over(0, -0.16, -0.18), turn: [-2, 0, 0] }, footL: kneel(0.12, -0.18), footR: plant(0.14, 0.27, 3), ...rackL, handR: free(10, 24) }],
      [0.07, {}], [0.27, { handL: halfway }], [0.48, { handL: up() }], [0.6, {}], [0.8, { handL: halfway }],
    ],
  },
  'kb-press': {
    ...overhead, view: { turn: -40, up: 6 }, gear: 'bellL', calm: 0.4,
    frames: [
      [0, { hips: stand, feet: plant(0.14, -0.03, 7), ...rackL, handR: free(8, 20) }],
      [0.07, {}], [0.27, { handL: halfway }], [0.48, { handL: up() }], [0.6, {}], [0.8, { handL: halfway }],
    ],
  },
  'kb-push-press': {
    red: ['shoulders', 'triceps'], yellow: ['quads'], view: { turn: -40, up: 6 }, gear: 'bellL',
    frames: [
      [0, { hips: stand, feet: plant(0.14, -0.03, 7), ...rackL, handR: free(8, 20) }],
      [0.18, { hips: { at: [0, -0.12, -0.02], turn: [2, 0, 0] } }],
      [0.32, { hips: { at: [0, -0.012, 0], turn: [0, 0, 0] }, handL: halfway }],
      [0.45, { handL: up() }], [0.6, {}], [0.78, { handL: halfway }],
      [0.92, { hips: { at: [0, -0.05, -0.01], turn: [1, 0, 0] }, handL: racked }],
    ],
  },
  'kb-bottoms-up-press': {
    red: ['shoulders', 'forearms'], yellow: ['core'], view: { turn: -40, up: 6, tall: 2.5 }, gear: 'bellL', calm: 0.4,
    frames: [
      [0, { hips: stand, feet: plant(0.14, -0.03, 7), handL: arm([0.5, -0.66, 0.52], [-0.05, 1, 0.06], IN, 1), handR: free(8, 20), bellL: 0 }],
      [0.08, {}], [0.28, { handL: arm([0.85, 0.02, 0.5], [-0.05, 1, 0.04], [-0.8, 0, 0.6], 1) }], [0.48, { handL: arm([0.1, 1, 0.08], [0.02, 1, 0.02], [-0.6, 0, 0.8], 1) }], [0.58, {}], [0.79, { handL: arm([0.85, 0.02, 0.5], [-0.05, 1, 0.04], [-0.8, 0, 0.6], 1) }],
    ],
  },
  'kb-row': {
    red: ['lats', 'upper back'], yellow: ['biceps'], view: { turn: -110, up: 16 }, gear: 'bellL', calm: 0.5,
    frames: [
      [0, { hips: { at: [0, -0.16, -0.12], turn: [66, 0, 0] }, back: [2, 6, 0], head: [-28, 0, 0], footL: plant(0.12, -0.38, 6, 14), footR: plant(0.13, 0.2, 4), handL: arm(D(2, 2), D(1, 0), IN, 1), bellL: 0, handR: { on: 'thighR', at: [0.02, -0.33, 0.12], fingers: [-0.3, -0.9, 0], palm: [0, 0, -1], elbow: [1, 0, -0.5], curl: 0.2 } }],
      [0.46, { back: [0, -6, 0], handL: arm(D(-64, 30), D(0, 9), IN, 1) }],
      [0.56, {}],
    ],
  },
  'kb-gorilla-row': {
    red: ['lats', 'upper back'], yellow: ['core'], view: { turn: 34, up: 9 }, gear: 'bells', swap: true, calm: 0.5, down: true,
    frames: [
      [0, { hips: { at: [0, -0.21, -0.3], turn: [84, 0, 0] }, back: [2, 0, 0], head: [-30, 0, 0], feet: plant(0.5, -0.03, 32, 0, { knee: [1.02, 0, 1] }), hands: { at: [0.115, 0.232, 0.13], fingers: [0, -1, 0], palm: IN, elbow: [1, 0, -0.5], curl: 1, wrist: 20 }, bellL: 0, bellR: 0 }],
      [0.44, { back: [2, 12, 0], handL: arm(D(-40, 24), D(18, -4), IN, 1) }],
      [0.56, {}],
    ],
  },
  'kb-halo': (() => {   // the bell goes around his head: front, left, over the crown, behind the neck, and back on the right
    const at = (c, x, f, elbowL, elbowR) => { const h = (s, elbow) => ({ on: 'shoulders', at: [s * c[0] + 0.062 * x[0], c[1] + s * 0.062 * x[1], c[2] + s * 0.062 * x[2]], fingers: [s * f[0], f[1], f[2]], palm: [-x[0], -s * x[1], -s * x[2]], elbow, curl: 1, wrist: 40 }); return { handL: h(1, elbowL), handR: h(-1, elbowR) }; };
    const flip = ({ handL, handR }) => ({ handL: handR, handR: handL });
    const front = at([0, -0.02, 0.29], [1, 0, 0], [0, 0.95, 0.3], [0.6, -1, 0], [0.6, -1, 0]), left = at([0.23, 0.2, 0.2], [0.62, 0, -0.78], [0.6, 0.7, 0.4], [1, -0.2, -0.2], [0.4, 0.3, 1]);
    const over = at([0.1, 0.49, -0.02], [0.95, 0, -0.3], [0.25, 0.4, -0.88], [1, 0, 0.2], [1, 0.2, 0.3]), back = at([0, 0.22, -0.25], [1, 0, 0], [0, -0.9, -0.42], [1, 0.9, 0.3], [1, 0.9, 0.3]);
    return { red: ['shoulders', 'upper back'], yellow: ['core'], view: { turn: 30, up: 8, tall: 2.1 }, gear: 'horns', swap: true, calm: 0.4, frames: [
      [0, { hips: stand, feet: plant(0.14, -0.03, 7), head: [0, 0, 0], tip: 117, ...front }], [0.2, { ...left, head: [0, 0, 6] }], [0.36, { ...over, head: [6, 0, 3] }],
      [0.5, { ...back, head: [8, 0, 0] }], [0.64, { ...flip(over), head: [6, 0, -3] }], [0.8, { ...flip(left), head: [0, 0, -6] }]] };
  })(),
  'kb-windmill': {
    red: ['obliques', 'shoulders'], yellow: ['hamstrings'], view: { turn: 14, up: 7, tall: 2.35 }, gear: 'bellL', calm: 0.5,
    frames: [
      [0, { hips: { at: [0.02, -0.06, 0], turn: [0, -14, 0] }, back: [0, 0, 0], head: [-14, 18, 0], footL: plant(0.27, -0.03, -24), footR: plant(0.27, -0.03, 48), handL: reach([0.05, 1, 0], [-0.35, 0, 1], 1), handR: reach([0.24, -1, 0.3], IN, 0.2), bellL: RACK }],
      [0.48, { hips: { at: [0.14, -0.1, -0.08], turn: [38, -34, -46] }, back: [10, 38, -12], head: [-8, 46, 0], handL: reach([0.04, 1, 0], [-0.35, 0, 1], 1), handR: reach([0.1, -1, 0.28], IN, 0.15) }],
      [0.56, {}],
    ],
  },
  'kb-dead-bug': {
    red: ['core'], yellow: ['shoulders'], view: { turn: -58, up: 15 }, rest: true, swap: true, gear: 'horns',
    frames: [
      [0, { ...onBack, hands: { on: 'shoulders', at: [0.062, 0.575, 0.0], fingers: [0, 0.55, 0.83], palm: IN, elbow: [1, 0, 0], curl: 1, wrist: 60 }, tip: 27, feet: leg(D(178, 3), D(90, 2), 5) }],
      [0.46, { footL: leg(D(103, 2), D(98, 2), 20) }],
      [0.56, {}],
    ],
  },
  'kb-russian-twist': {
    red: ['obliques', 'core'], view: { turn: -30, up: 14 }, rest: true, swap: true, gear: 'goblet',
    frames: [
      [0, { hips: { at: [0, -0.88, -0.24], turn: [-42, 0, 0] }, back: [14, 48, 0], head: [4, 14, 0], feet: plant(0.12, 0.38, 4), hands: { ...goblet, at: [0.064, 0.06, 0.27], elbow: [0.9, -0.7, 0] } }],
      [0.1, {}],
    ],
  },
  'kb-rack-carry': {
    red: ['core', 'shoulders'], yellow: ['upper back'], view: { turn: -42, up: 6 }, gear: 'bellL', pace: 0.8,
    frames: gait((swing) => ({ ...rackL, handR: free(8 - 16 * swing, 16) })),
  },
  'kb-suitcase-carry': {
    red: ['obliques', 'forearms'], yellow: ['core'], view: { turn: -42, up: 6 }, gear: 'bellL', pace: 0.8,
    frames: gait((swing) => ({ handL: reach(D(3 + 3 * swing, 14), IN, 1), bellL: 0, handR: free(8 - 16 * swing, 16) })),
  },
  'kb-overhead-carry': {
    red: ['shoulders', 'core'], yellow: ['upper back'], view: { turn: -42, up: 6 }, gear: 'bellL', pace: 0.8,
    frames: gait((swing) => ({ handL: up(178, 3), bellL: RACK, handR: free(8 - 16 * swing, 18) })),
  },
};
