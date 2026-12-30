// Warm-ups, stretches and yoga holds.

import { D, HIP_WIDTH, akimbo, arm, flat, fours, kneel, leg, lying, over, plant, prone, reach, sides, stand } from './kit.js';

const low = { turn: -64, up: 13 };

export const MOBILITY = {
  'cat-cow': {
    red: ['lower back', 'upper back'], yellow: ['core'], view: low, down: true,
    frames: [
      [0, { ...fours }],
      [0.27, { hips: { turn: [114, 0, 0], at: over(0, -0.19) }, back: [-58, 0, 0], head: [-40, 0, 0] }],
      [0.5, { hips: { turn: [92, 0, 0], at: over(0, -0.2) }, back: [0, 0, 0], head: [-8, 0, 0] }],
      [0.77, { hips: { turn: [62, 0, 0], at: over(0, -0.21) }, back: [66, 0, 0], head: [40, 0, 0] }],
    ],
  },
  'cat-cow-circles': {
    red: ['hips', 'lower back'], yellow: ['forearms'], view: { turn: -42, up: 18 }, down: true,   // elbows and fingers toward the knees
    frames: [
      [0, { ...fours, hands: { ...flat(0.19, 0.11, 180), elbow: [0.05, 0, -1] }, footL: kneel(0.13, -0.2, [-0.52, 0.02, -0.85], 70), footR: kneel(0.13, -0.2, [-0.52, 0.2, -0.83], 70), hips: { at: over(0.1, -0.2), turn: [92, 0, 6] }, back: [6, 0, -8] }],
      [0.25, { hips: { at: over(0, -0.31), turn: [78, 0, 0] }, back: [26, 0, 0], head: [6, 0, 0] }],
      [0.5, { hips: { at: over(-0.1, -0.2), turn: [92, 0, -6] }, back: [6, 0, 8], head: [-8, 0, 0] }],
      [0.75, { hips: { at: over(0, -0.1), turn: [102, 0, 0] }, back: [-20, 0, 0], head: [-14, 0, 0] }],
    ],
  },
  'downward-dog': {
    red: ['hamstrings', 'calves'], yellow: ['shoulders'], view: low, down: true, pace: 0.24,
    frames: [
      [0, { hips: { at: [0, -0.15, -0.05], turn: [139, 0, 0] }, back: [-6, 0, 0], head: [14, 0, 0], hands: flat(0.2, 0.68), footL: plant(0.13, -0.53, 2, 6), footR: plant(0.13, -0.53, 2, 26) }],
      [0.5, { footL: plant(0.13, -0.53, 2, 26), footR: plant(0.13, -0.53, 2, 6) }],
    ],
  },
  'one-handed-dog': {
    red: ['shoulders', 'hamstrings'], yellow: ['core'], view: { turn: -56, up: 14 }, down: true, swap: true,
    frames: [
      [0, { hips: { at: [0, -0.15, -0.05], turn: [139, 0, 0] }, back: [-6, 0, 0], head: [10, 0, 0], hands: flat(0.2, 0.68), feet: plant(0.15, -0.53, 2, 14) }],
      [0.1, {}],
      [0.3, { hips: { at: [0, -0.145, -0.08], turn: [142, -3, 0] }, back: [0, -14, 0], head: [13, -8, 0], handL: { ...flat(0.1, 0.22), at: [0.1, 0.2, 0.22], fingers: [-0.4, -0.4, 0.5], palm: [0, -0.7, -0.6] } }],
      [0.5, { hips: { at: [0, -0.14, -0.1], turn: [146, -6, 0] }, back: [4, -30, 0], head: [16, -14, 0], handL: { ...flat(-0.1, 0), at: [-0.1, 0.22, -0.33], fingers: [-0.75, -0.6, -0.2], palm: [0, 0.2, -1], curl: 0.4 } }],
      [0.68, {}],
      [0.86, { hips: { at: [0, -0.145, -0.08], turn: [142, -3, 0] }, back: [0, -14, 0], head: [13, -8, 0], handL: { ...flat(0.1, 0.22), at: [0.1, 0.2, 0.22], fingers: [-0.4, -0.4, 0.5], palm: [0, -0.7, -0.6] } }],
    ],
  },
  'worlds-greatest-stretch': {
    red: ['hip flexors', 'hamstrings'], yellow: ['upper back'], view: { turn: -48, up: 14 }, down: true,   // his chest passes inside the front knee
    frames: [
      [0, { hips: { at: [-0.07, -0.57, -0.04], turn: [80, 0, 0] }, back: [6, 0, 0], head: [-20, 0, 0], handL: flat(0.05, 0.52), handR: { ...flat(0.31, 0.52), at: [0.31, flat(0, 0).at[1] + 0.004, 0.52] }, footL: plant(0.33, 0.33, 16, 0, { knee: [0.6, 0.6, 0.5] }), footR: plant(0.1, -0.9, 0, 62) }],
      [0.19, { hips: { at: [-0.07, -0.61, -0.04], turn: [82, 0, 0] }, back: [12, 5, 0], head: [-10, 0, 0], handL: { ...flat(0.05, 0.54, -25), elbow: [-0.2, -1, -0.6] } }],
      [0.25, {}],
      [0.32, { hips: { at: [-0.07, -0.59, -0.04], turn: [80, 0, 0] }, back: [6, 16, 0], head: [-8, 10, 0], handL: { at: [0.05, 0.26, 0.66], fingers: [-0.2, 0.25, 1], palm: [-0.6, -0.8, 0], elbow: [-0.1, -1, -0.4], curl: 0.14 } }],
      [0.41, { hips: { at: [-0.07, -0.57, -0.04], turn: [79, 0, 0] }, back: [4, 36, 0], head: [-6, 26, 0], handL: arm([0.4, 0.5, 0.75], [0.15, 0.5, 0.85], [-0.5, 0, 0.8], 0.15) }],
      [0.53, { hips: { at: [-0.07, -0.56, -0.04], turn: [78, 0, 0] }, back: [2, 62, 0], head: [-4, 42, 0], handL: arm([0.45, 1, 0.05], [0.4, 1, 0.05], [0, 0, 1], 0.15) }],
      [0.6, {}],
      [0.7, { hips: { at: [-0.07, -0.57, -0.04], turn: [79, 0, 0] }, back: [4, 30, 0], head: [-6, 22, 0], handL: arm([0.35, 0.4, 0.85], [0.1, 0.2, 1], [-0.6, 0, 0.8], 0.15) }],
      [0.8, { hips: { at: [-0.07, -0.56, -0.05], turn: [81, 0, 0] }, back: [6, 0, 0], head: [-16, 0, 0], handL: flat(0.05, 0.52) }],
      [0.91, { hips: { at: [-0.07, -0.37, -0.22], turn: [108, 0, 0] }, back: [10, 0, 0], head: [2, 0, 0] }],
    ],
  },
  'band-arm-circles': {
    red: ['shoulders', 'chest'], yellow: ['upper back'], view: { turn: 36, up: 6 }, gear: 'stretch',
    frames: [20, 62, 110, 155, 200, 245, 290, 325].map((a, i) => [i * 0.5 / 7, { hips: stand, feet: HIP_WIDTH, back: [a > 200 ? -4 : 0, 0, 0], head: [0, 0, 0], hands: reach(D(a, 40), D(a - 90), 1) }])
      .flatMap((f, i, all) => (i < 7 ? [f] : [f, ...all.slice(1, 7).reverse().map((g, k) => [0.5 + (k + 1) * 0.5 / 7, g[1]])])),
  },
  'squat-to-stand': {
    red: ['hamstrings', 'adductors'], yellow: ['hip flexors'], view: { turn: -50, up: 9 }, down: true,   // holding his toes, elbows inside the knees
    frames: [
      [0, { hips: { at: [0, -0.07, -0.14], turn: [106, 0, 0] }, back: [62, 0, 0], head: [22, 0, 0], hands: { at: [0.17, 0.075, 0.17], fingers: [0.1, -0.8, -0.6], palm: [0, 0.5, -0.86], elbow: [0.5, 0, 1], curl: 0.55 }, feet: plant(0.2, -0.05, 20, 0, { knee: [0.5, 0, 1] }) }],
      [0.12, {}],
      [0.5, { hips: { at: [0, -0.64, -0.2], turn: [24, 0, 0] }, back: [38, 0, 0], head: [-34, 0, 0], feet: plant(0.2, -0.05, 20, 0, { knee: [1, 0, 0.75] }), hands: { at: [0.17, 0.075, 0.17], fingers: [0.1, -0.8, -0.6], palm: [0, 0.5, -0.86], elbow: [-0.35, -0.2, 0.6], curl: 0.55 } }],
      [0.62, {}],
    ],
  },
  'pigeon-stretch': {
    red: ['glutes', 'hip rotators'], yellow: ['hip flexors'], view: { turn: -46, up: 24 }, rest: true, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.83, -0.1], turn: [44, 0, 0] }, back: [26, 0, 0], head: [2, 0, 0], hands: { ...flat(0.2, 0.62), elbow: [1, -0.5, -0.4] }, footL: leg(D(80, 42), [-0.93, -0.03, -0.3], 45), footR: leg(D(-86, 1), D(-88, 1), 78) }],
      [0.5, { hips: { turn: [48, 0, 0] }, back: [32, 0, 0], head: [8, 0, 0] }],
    ],
  },
  'bridge-pose': {
    red: ['glutes', 'hip flexors'], yellow: ['chest'], view: low, rest: true, pace: 0.18,
    frames: [
      [0, { pin: { by: 'shoulders', at: [0, 0.1, -0.45] }, hips: { turn: [-118, 0, 0] }, back: [0, 0, 0], head: [28, 0, 0], hands: reach(D(84, 14), [0, -1, 0], 0.16), feet: plant(0.13, 0.27, 2) }],
      [0.5, { hips: { turn: [-120, 0, 0] }, head: [30, 0, 0] }],
    ],
  },
  'plow-pose': {
    red: ['upper back', 'hamstrings'], yellow: ['lower back'], view: low, rest: true, pace: 0.18,
    frames: [
      [0, { pin: { by: 'shoulders', at: [0, 0.1, 0] }, hips: { turn: [-186, 0, 0] }, back: [48, 0, 0], head: [46, 0, 0], hands: reach(D(86, 12), [0, -1, 0], 0.16), feet: leg(D(-60), D(-62), 0) }],
      [0.5, { hips: { turn: [-189, 0, 0] }, back: [50, 0, 0], head: [47, 0, 0] }],
    ],
  },
  'childs-pose': {
    red: ['lower back', 'lats'], yellow: ['glutes'], view: low, rest: true, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.76, -0.3], turn: [88, 0, 0] }, back: [22, 0, 0], head: [-6, 0, 0], hands: flat(0.17, 0.66), feet: leg(D(57, 18), D(-90, -14), 80) }],
      [0.5, { back: [27, 0, 0], head: [-9, 0, 0] }],
    ],
  },
  'cobra-stretch': {
    red: ['core', 'hip flexors'], yellow: ['lower back'], view: low, rest: true, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.88, -0.1], turn: [76, 0, 0] }, back: [-58, 0, 0], head: [-14, 0, 0], hands: flat(0.24, 0.34), feet: leg(D(-88, 3), D(-90, 3), 80) }],
      [0.5, { hips: { turn: [74, 0, 0] }, back: [-64, 0, 0], head: [-18, 0, 0] }],
    ],
  },
  'figure-4-stretch': {
    red: ['glutes', 'hip rotators'], view: { turn: -52, up: 22 }, rest: true, pace: 0.18,
    frames: [
      [0, { lift: 0.004, hips: { at: [0, -0.88, 0], turn: [-92, 0, 0] }, head: [8, 0, 0], footR: leg(D(158, 6), D(88, 4), 10), footL: { on: 'shinR', at: [-0.09, 0.05, 0.125], point: 0, knee: [1, 0.35, 0.25] },
        handR: { on: 'thighR', at: [0.105, -0.25, -0.03], fingers: [-0.1, -0.75, -0.65], palm: [-1, 0, 0], elbow: [1, -0.2, -0.4], curl: 0.25 }, handL: { on: 'thighL', at: [0.02, -0.24, 0.13], fingers: [-0.2, -0.9, 0], palm: [0, 0, -1], elbow: [1, 0.2, 0], curl: 0.2 } }],
      [0.5, { footR: leg(D(163, 6), D(92, 4), 10) }],
    ],
  },
  'supine-twist': {
    red: ['lower back', 'obliques'], yellow: ['glutes'], view: { turn: 40, up: 34 }, rest: true, pace: 0.18,
    frames: [
      [0, { pin: { by: 'shoulders', at: [0, 0.1, -0.4] }, hips: { turn: [-90, 0, 0, -62] }, back: [0, 54, 0], head: [2, 40, 0], hands: reach([1, -0.12, 0.05], [0, 1, 0], 0.2), footL: leg([-0.72, 0.02, 0.69], [-0.35, -0.12, 0.93], 25), footR: leg(D(89, -2), D(89, -2), 35) }],
      [0.5, { hips: { turn: [-90, 0, 0, -67] }, back: [0, 58, 0] }],
    ],
  },
  'hip-flexor-stretch': {
    red: ['hip flexors'], yellow: ['quads'], view: { turn: -56, up: 8 }, down: true, pace: 0.18,
    frames: [
      [0, { hips: { at: over(0, 0.02, -0.18), turn: [-6, 0, 0] }, back: [-2, 0, 0], hands: akimbo, footL: kneel(0.12, -0.18), footR: plant(0.13, 0.46, 3) }],
      [0.5, { hips: { at: over(0, 0.06, -0.18), turn: [-9, 0, 0] } }],
    ],
  },
  'standing-quad-stretch': {
    red: ['quads'], yellow: ['hip flexors'], view: { turn: -64, up: 5 }, pace: 0.18, calm: 0.5,
    frames: [
      [0, { hips: { at: [-0.05, -0.012, 0], turn: [0, 0, 0] }, footR: plant(0.09, -0.03, 6), footL: leg(D(-4, -1), D(-157, 0), 28), handL: { on: 'footL', at: [0.02, 0.022, 0.1], fingers: [-1, 0.1, 0], palm: [0, -0.8, -0.6], elbow: [0.6, 0, -1], curl: 0.2 }, handR: { ...akimbo } }],
      [0.5, { footL: leg(D(-7, -1), D(-160, 0), 28) }],
    ],
  },
  'hamstring-stretch': {
    red: ['hamstrings'], yellow: ['calves'], view: { turn: -62, up: 7 }, down: true, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.10, -0.19], turn: [48, 0, 0] }, back: [0, 0, 0], head: [-18, 0, 0], footL: { on: 'spot', at: [0.12, 0.085, 0.36], point: -2 }, footR: plant(0.13, -0.10, 6), handL: { on: 'shinR', at: [0.05, 0.13, 0.085], fingers: [-0.5, -0.8, 0.1], palm: [0, 0, -1], elbow: [0.8, 0.2, -0.5], curl: 0.25 }, handR: { on: 'shinR', at: [0.05, 0.12, 0.08], fingers: [-0.4, -0.8, 0.1], palm: [-0.3, 0, -1], elbow: [0.8, 0.2, -0.5], curl: 0.25 } }],
      [0.5, { hips: { turn: [53, 0, 0] } }],
    ],
  },
  'chest-stretch': {
    red: ['chest'], yellow: ['shoulders'], view: { turn: 24, up: 6 }, gear: 'wall', wall: { at: [0.5, 1.06, 0.115], size: [0.09, 2.12, 0.11] }, pace: 0.18, calm: 0.6,
    frames: [
      [0, { hips: { at: [0, -0.05, 0.08], turn: [2, -8, 0] }, back: [0, -10, 0], head: [0, -8, 0], footL: plant(0.12, 0.27, 4), footR: plant(0.12, -0.27, 8, 14), handL: arm([0.97, 0.02, -0.22], [0.02, 1, -0.02], [0, 0, 1], 0.12, { elbow: [1, 0, -0.5] }), handR: sides }],
      [0.5, { hips: { at: [0, -0.052, 0.1], turn: [2, -10, 0] }, back: [0, -15, 0], handL: arm([0.94, 0.02, -0.32], [0.02, 1, -0.02], [0, 0, 1], 0.12, { elbow: [1, 0, -0.5] }) }],
    ],
  },
  'cross-body-shoulder-stretch': {
    red: ['rear delts'], yellow: ['shoulders'], view: { turn: -26, up: 8 }, pace: 0.18, calm: 0.6,
    frames: [
      [0, { hips: stand, feet: HIP_WIDTH, handL: arm([-0.42, -0.06, 0.9], [-0.97, 0.05, 0.22], [0, 0, -1], 0.25), handR: { on: 'chest', at: [-0.05, 0.02, 0.32], fingers: [-0.3, 0.95, 0.05], palm: [0, 0, -1], elbow: [0.25, -1, -0.1], curl: 0.3 } }],
      [0.5, { handL: arm([-0.5, -0.05, 0.86], [-0.98, 0.05, 0.16], [0, 0, -1], 0.25), handR: { on: 'chest', at: [-0.035, 0.02, 0.305], fingers: [-0.3, 0.95, 0.05], palm: [0, 0, -1], elbow: [0.25, -1, -0.1], curl: 0.3 } }],
    ],
  },
  'hero-cow-face-arms': {
    red: ['shoulders', 'triceps'], yellow: ['chest'], view: { turn: 148, up: 10 }, rest: true, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.76, -0.1], turn: [2, 0, 0] }, back: [-2, 0, 0], head: [2, 0, 0], feet: leg(D(60, 12), D(-90, -6), 82), handL: { on: 'chest', at: [0.01, 0.075, -0.165], fingers: [-0.12, -1, 0.05], palm: [0, 0, 1], elbow: [0.25, 1, 0.05], curl: 0.45 }, handR: { on: 'chest', at: [0.01, -0.03, -0.175], fingers: [-0.1, 1, 0.05], palm: [0, 0, -1], elbow: [0.6, -1, -0.4], curl: 0.45 } }],
      [0.5, { back: [-5, 0, 0] }],
    ],
  },
  'reclined-hero': {
    red: ['quads', 'hip flexors'], yellow: ['ankles'], view: { turn: -58, up: 20 }, rest: true, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-82, 0, 0] }, back: [-10, 0, 0], head: [6, 0, 0], hands: reach([0.85, -0.14, 0.45], [0, 1, 0], 0.2), feet: leg(D(84, 6), D(-91, 20), 80) }],
      [0.5, { back: [-13, 0, 0] }],
    ],
  },
  'supported-fish': {
    red: ['chest', 'upper back'], yellow: ['shoulders'], view: { turn: -60, up: 18 }, rest: true, gear: 'seat', seat: { at: [0, 0.045, -0.36], size: [0.32, 0.09, 0.15] }, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-76, 0, 0] }, back: [-34, 0, 0], head: [2, 0, 0], hands: reach([0.92, -0.33, 0.12], [0, 1, 0.1], 0.2), feet: lying }],
      [0.5, { back: [-38, 0, 0], head: [4, 0, 0] }],
    ],
  },
  'happy-baby': {
    red: ['hips', 'inner thighs'], yellow: ['lower back'], view: { turn: -40, up: 22 }, rest: true, pace: 0.3, swap: true,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-112, 0, 0, 0] }, back: [23, 0, 0], head: [2, 0, 0], feet: leg([0.54, 0.3, -0.74], [0.1, 0.9, -0.42], -8), handL: { on: 'shinL', at: [-0.09, -0.2, 0], fingers: [0, 0.5, -0.85], palm: [1, 0, 0], elbow: [0.2, -1, 0.3], curl: 0.55 }, handR: { on: 'shinR', at: [-0.09, -0.2, 0], fingers: [0, 0.5, -0.85], palm: [1, 0, 0], elbow: [0.2, -1, 0.3], curl: 0.55 } }],
      [0.5, { hips: { turn: [-112, 0, 0, 3] } }],
    ],
  },
  'legs-on-chair': {
    red: ['lower back'], yellow: ['hips'], view: { turn: -62, up: 14, seen: [[0, 0, 0.62]] }, rest: true, gear: 'seat', seat: { at: [0, 0.21, 0.43], size: [0.52, 0.42, 0.46] }, pace: 0.18,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-90, 0, 0] }, head: [4, 0, 0], hands: reach(D(88, 30), [0, 1, 0], 0.25), feet: leg(D(176, 2), D(91, 2), 8) }],
      [0.5, { back: [1.5, 0, 0] }],
    ],
  },
  'stir-the-pot': {
    red: ['hips', 'lower back'], yellow: ['core'], view: { turn: -46, up: 18 }, down: true, pace: 0.27,
    frames: [
      [0, { ...fours, hips: { at: over(0.12, -0.2), turn: [92, 0, 7] }, back: [2, 0, -10] }],
      [0.25, { hips: { at: over(0, -0.36), turn: [84, 0, 0] }, back: [12, 0, 0] }],
      [0.5, { hips: { at: over(-0.12, -0.2), turn: [92, 0, -7] }, back: [2, 0, 10] }],
      [0.75, { hips: { at: over(0, -0.07), turn: [100, 0, 0] }, back: [-16, 0, 0] }],
    ],
  },
  'thoracic-rotation': {
    red: ['upper back'], yellow: ['obliques'], view: { turn: -40, up: 14 }, down: true,
    frames: [
      [0, { ...fours, handL: { on: 'head', at: [0.055, 0.1, -0.1], fingers: [-0.9, 0.35, 0], palm: [0, 0, 1], elbow: [1, 0, 0.35], curl: 0.3 } }],
      [0.25, { back: [10, -34, 0], head: [6, -12, 0] }],
      [0.68, { back: [-2, 56, 0], head: [0, 22, 0] }],
      [0.76, {}],
    ],
  },
  'inchworm': (() => {   // legs straight: the hips swing over the feet while the hands walk out, on the fingertips at first
    const F = prone(0.53).footZ, hand = (z, lift, tilt) => ({ at: [0.2, 0.029 + 0.1 * Math.sin(tilt * Math.PI / 180) + lift, z], fingers: D(90 - tilt), palm: D(-tilt), elbow: [0.65, 0.1, -0.75], curl: 0.14 });
    // when · hips: height, ahead, tilt · back · heels · left hand: ahead, lifted, tilt · right hand
    const out = [
      [0.12, -0.029, -0.074, 109, 30, 0, 0.44, 0, 66, 0.44, 0, 66], [0.17, -0.026, 0.071, 109, 25, 1, 0.6, 0.05, 60, 0.44, 0, 66], [0.22, -0.047, 0.217, 118, 20, 4, 0.72, 0, 44, 0.44, 0, 66],
      [0.26, -0.084, 0.362, 120, 15, 10, 0.72, 0, 36, 0.78, 0.05, 40], [0.3, -0.146, 0.499, 127, 11, 18, 0.72, 0, 24, 1, 0, 6], [0.345, -0.248, 0.677, 117, 6, 32, 1, 0.05, 6, 1, 0, 0],
      [0.39, -0.388, 0.835, 103, 3, 50, -F, 0, 0, 1, 0, 0], [0.43, -0.511, 0.935, 82, 1, 66, -F, 0, 0, 1.2, 0.04, 0], [0.47, -0.607, 0.99, 70, 0, 78, -F, 0, 0, -F, 0, 0],
    ].map(([t, y, z, turn, back, heel, ...h]) => [t, { hips: { at: [0, y, F + z], turn: [turn, 0, 0] }, back: [back, 0, 0], head: [back / 2 - 8, 0, 0], feet: plant(0.13, F, 2, heel), handL: hand(F + h[0], h[1], h[2]), handR: hand(F + h[3], h[4], h[5]) }]);
    return { red: ['hamstrings', 'shoulders'], yellow: ['core'], view: { turn: -66, up: 9 }, down: true, frames: [
      [0, { hips: { at: [0, -0.012, F + 0.03], turn: [0, 0, 0] }, back: [0, 0, 0], head: [0, 0, 0], hands: sides, feet: plant(0.13, F, 2, 0) }],
      ...out, ...out.map(([t, p]) => [1.02 - t, p]).reverse()] };
  })(),
  'leg-swings': {
    red: ['hip flexors', 'hamstrings'], yellow: ['glutes'], view: { turn: -58, up: 6 }, gear: 'wall', wall: { at: [-0.72, 0.8, 0], size: [0.06, 1.6, 0.9] }, calm: 0.4,
    frames: [
      [0, { hips: { at: [-0.05, -0.016, 0], turn: [9, 0, 0] }, back: [-3, 0, 0], footR: plant(0.09, -0.03, 6), footL: leg(D(-32, 2), D(-52, 2), 25), handL: akimbo, handR: { on: 'shoulder', at: [0.42, -0.08, 0.16], fingers: [0.25, 0.75, 0.6], palm: [1, 0, 0], elbow: [0.2, -1, -0.3], curl: 0.15 } }],
      [0.22, { footL: leg(D(14, 4), D(-44, 3), 0) }],
      [0.5, { hips: { turn: [-7, 0, 0] }, back: [4, 0, 0], footL: leg(D(58, 2), D(48, 2), 5) }],
      [0.76, { footL: leg(D(14, 4), D(-48, 3), 0) }],
    ],
  },
  'arm-circles': {
    red: ['shoulders'], view: { turn: 24, up: 6 }, pace: 0.8,
    frames: Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return [i / 8, { hips: stand, feet: HIP_WIDTH, hands: reach([1, 0.02 + 0.24 * Math.cos(a), 0.24 * Math.sin(a)], [0, -1, 0], 0.2) }]; }),
  },
};
