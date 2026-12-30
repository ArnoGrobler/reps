// Bodyweight strength and cardio.

import { D, HIP_WIDTH, LUNGE, akimbo, arm, down, flat, fours, guard, kneel, leg, over, plant, prone, reach, stand } from './kit.js';

const straight = (deg, out = 3) => leg(D(deg, out), D(deg, out), 40);
/** Push-ups: the toes (or knees) stay where they are while the shoulders go from `high` to `low`. */
const pressUp = (high, low, more = {}) => { const a = prone(high, more), z = more.knees ? 'z' : 'footZ', b = prone(low, { ...more, ahead: a[z] - prone(low, more)[z] }); return [a, b]; };
const elbows = [0.8, 0.35, -0.8];

export const STRENGTH = {
  'jumping-jacks': {
    view: { turn: 14, up: 6 }, fast: true, air: true,
    frames: [
      [0, { hips: { at: [0, -0.03, 0], turn: [3, 0, 0] }, feet: plant(0.09, -0.03, 6, 8), hands: reach(D(4, 12), [-1, 0, 0], 0.25) }],
      [0.12, { hips: { at: [0, -0.07, 0], turn: [4, 0, 0] } }],
      [0.32, { hips: { at: [0, 0.03, 0], turn: [0, 0, 0] }, feet: { ...plant(0.23, -0.03, 10, 34), at: [0.23, 0.05, -0.03] }, hands: reach([1, 0.12, 0.12], [0, 0, 1], 0.2) }],
      [0.5, { hips: { at: [0, -0.07, 0] }, feet: plant(0.36, -0.03, 14, 14), hands: reach([0.28, 1, 0.08], [-1, 0, 0.3], 0.2) }],
      [0.6, { hips: { at: [0, -0.09, 0] } }],
      [0.8, { hips: { at: [0, 0.03, 0] }, feet: { ...plant(0.23, -0.03, 10, 34), at: [0.23, 0.05, -0.03] }, hands: reach([1, 0.05, 0.12], [0, 0, 1], 0.2) }],
    ],
  },
  'high-knees': {
    red: ['hip flexors', 'quads'], yellow: ['calves'], view: { turn: -44, up: 6 }, swap: true, pace: 2.4, fast: true, air: true,
    frames: [
      [0, { hips: { at: [-0.02, 0.02, 0], turn: [-3, -5, 0] }, back: [3, 9, 0], footL: leg(D(88, 3), D(-8, 0), 12), footR: { ...plant(0.08, -0.03, 4, 32), at: [0.08, 0.005, -0.03] }, handL: arm(D(-48, 14), D(48, 4), [-1, 0, 0], 0.9), handR: arm(D(34, 12), D(132, -10), [-1, 0, 0], 0.9) }],
      [0.5, { hips: { at: [0, 0.045, 0], turn: [-1, 0, 0] }, back: [3, 0, 0], footL: leg(D(38, 3), D(-30, 0), 28), footR: leg(D(30, 3), D(-46, 0), 34), handL: arm(D(-6, 14), D(84, -4), [-1, 0, 0], 0.9), handR: arm(D(-6, 14), D(84, -4), [-1, 0, 0], 0.9) }],
    ],
  },
  'jump-squat': {
    view: { turn: 34, up: 6, tall: 2.45 }, fast: true, air: true,
    frames: [
      [0, { hips: { at: [0, -0.05, -0.01], turn: [6, 0, 0] }, back: [4, 0, 0], head: [0, 0, 0], feet: plant(0.17, -0.03, 14, 0), hands: reach(D(12, 18), [-1, 0, 0], 0.3) }],
      [0.28, { hips: { at: [0, -0.4, -0.2], turn: [40, 0, 0] }, back: [8, 0, 0], head: [-26, 0, 0], hands: reach(D(-26, 20), [-1, 0, 0], 0.3) }],
      [0.44, { hips: { at: [0, 0.03, 0], turn: [2, 0, 0] }, back: [-4, 0, 0], head: [-6, 0, 0], feet: plant(0.17, -0.03, 14, 38), hands: reach(D(84, 14), [-1, 0, 0], 0.25) }],
      [0.56, { hips: { at: [0, 0.26, 0], turn: [0, 0, 0] }, back: [-6, 0, 0], feet: { ...plant(0.17, -0.03, 14, 52), at: [0.17, 0.2, -0.03] }, hands: reach(D(150, 10), [-1, 0, 0], 0.2) }],
      [0.68, { hips: { at: [0, 0.03, 0], turn: [4, 0, 0] }, back: [0, 0, 0], feet: plant(0.17, -0.03, 14, 34), hands: reach(D(120, 16), [-1, 0, 0], 0.25) }],
      [0.82, { hips: { at: [0, -0.2, -0.08], turn: [22, 0, 0] }, back: [6, 0, 0], head: [-12, 0, 0], feet: plant(0.17, -0.03, 14, 0), hands: reach(D(50, 20), [-1, 0, 0], 0.3) }],
    ],
  },
  'reverse-lunge': {
    view: { turn: -56, up: 7 },
    frames: [
      [0, { hips: stand, feet: HIP_WIDTH, hands: akimbo }],
      [0.16, { hips: { at: [0.02, -0.06, -0.08], turn: [4, 0, 0] }, footR: { ...plant(0.12, -0.45, 3, 38), at: [0.12, 0.05, -0.45] } }],
      [0.3, { hips: { at: [0, -0.24, -0.33], turn: [5, 0, 0] }, footR: plant(0.12, LUNGE.back - 0.43, 0, LUNGE.heel) }],
      [0.5, { hips: { at: [0, LUNGE.deep, -0.43], turn: [5, 0, 0] } }],
      [0.7, { hips: { at: [0, -0.24, -0.33] } }],
      [0.85, { hips: { at: [0.02, -0.06, -0.08], turn: [4, 0, 0] }, footR: { ...plant(0.12, -0.45, 3, 38), at: [0.12, 0.05, -0.45] } }],
    ],
  },
  'lateral-lunge': {
    view: { turn: -14, up: 7 },
    frames: [
      [0, { hips: stand, back: [0, 0, 0], head: [0, 0, 0], footL: plant(0.1, -0.03, 4), footR: plant(0.1, -0.03, 4), hands: guard }],
      [0.14, { hips: { at: [0.1, -0.05, -0.02], turn: [6, 0, 0] }, footL: { ...plant(0.44, -0.03, 6, 8), at: [0.44, 0.06, -0.03] } }],
      [0.26, { hips: { at: [0.34, -0.12, -0.06], turn: [16, 0, 0] }, footL: plant(0.8, -0.03, 10) }],
      [0.5, { hips: { at: [0.64, -0.37, -0.2], turn: [42, 0, 0] }, back: [6, 0, 0], head: [-24, 0, 0] }],
      [0.74, { hips: { at: [0.34, -0.12, -0.06], turn: [16, 0, 0] }, back: [0, 0, 0], head: [0, 0, 0] }],
      [0.87, { hips: { at: [0.1, -0.05, -0.02], turn: [6, 0, 0] }, footL: { ...plant(0.44, -0.03, 6, 8), at: [0.44, 0.06, -0.03] } }],
    ],
  },
  'split-squat': {
    view: { turn: -58, up: 7 },
    frames: [
      [0, { hips: { at: [0, -0.12, -0.02], turn: [3, 0, 0] }, footL: plant(0.12, LUNGE.front, 3), footR: plant(0.12, LUNGE.back, 0, LUNGE.heel), hands: akimbo }],
      [0.5, { hips: { at: [0, LUNGE.deep, 0], turn: [4, 0, 0] } }],
    ],
  },
  'jumping-lunge': {
    view: { turn: -50, up: 7, tall: 2 }, swap: true, fast: true, air: true,
    frames: [
      [0, { hips: { at: [0, LUNGE.deep, 0], turn: [8, 0, 0] }, back: [0, 6, 0], footL: plant(0.12, LUNGE.front, 3), footR: plant(0.12, LUNGE.back, 0, LUNGE.heel), handL: arm(D(-40, 18), D(44, 6), [-1, 0, 0], 0.8), handR: arm(D(38, 15), D(128, -8), [-1, 0, 0], 0.8) }],
      [0.3, { hips: { at: [0, -0.06, 0], turn: [2, 0, 0] }, back: [0, 0, 0], footL: plant(0.12, LUNGE.front - 0.04, 3, 30), footR: plant(0.12, LUNGE.back + 0.06, 0, 66), handL: arm(D(0, 22), D(80, 0), [-1, 0, 0], 0.8), handR: arm(D(0, 22), D(80, 0), [-1, 0, 0], 0.8) }],
      [0.5, { hips: { at: [0, 0.12, 0], turn: [0, 0, 0] }, footL: { ...plant(0.12, -0.07, 3, 46), at: [0.12, 0.14, -0.07] }, footR: { ...plant(0.12, -0.07, 3, 46), at: [0.12, 0.14, -0.07] } }],
      [0.7, { hips: { at: [0, -0.1, 0], turn: [3, 0, 0] }, footL: plant(0.12, LUNGE.back, 0, 62), footR: plant(0.12, LUNGE.front, 3, 0) }],
    ],
  },
  'glute-bridge': {
    red: ['glutes', 'hamstrings'], view: { turn: -60, up: 13 }, rest: true,
    frames: [
      [0, { pin: { by: 'shoulders', at: [0, 0.1, -0.45] }, hips: { turn: [-91, 0, 0] }, head: [4, 0, 0], hands: down, feet: plant(0.13, 0.49, 4, 0, { knee: [0, 1, 0.5] }) }],
      [0.4, { hips: { turn: [-117, 0, 0] }, head: [27, 0, 0] }],
      [0.58, {}],
    ],
  },
  'single-leg-glute-bridge': {
    red: ['glutes', 'hamstrings'], yellow: ['core'], view: { turn: -60, up: 13 }, rest: true,
    frames: [
      [0, { pin: { by: 'shoulders', at: [0, 0.1, -0.45] }, hips: { turn: [-91, 0, 0] }, head: [4, 0, 0], hands: down, footL: plant(0.1, 0.45, 2, 0, { knee: [0, 1, 0.5] }), footR: leg(D(140, 2), D(138, 2), 15) }],
      [0.4, { hips: { turn: [-116, 0, 0] }, head: [26, 0, 0], footR: leg(D(118, 2), D(116, 2), 15) }],
      [0.58, {}],
    ],
  },
  'single-leg-rdl': {
    red: ['hamstrings', 'glutes'], yellow: ['core'], view: { turn: -62, up: 7 }, calm: 0.4,
    frames: [
      [0, { hips: { at: [0.05, -0.02, 0], turn: [2, 0, 0] }, back: [0, 0, 0], head: [0, 0, 0], footL: plant(0.08, -0.03, 4), footR: leg(D(-2, 3), D(-62, 3), 30), hands: reach(D(5, 8), [-0.6, 0, -0.8], 0.25) }],
      [0.5, { hips: { at: [0.05, -0.075, -0.13], turn: [80, 0, 0] }, back: [2, 0, 0], head: [-18, 0, 0], footR: leg(D(-82, 2), D(-88, 2), 20), hands: reach(D(3, 2), [-0.6, 0, -0.8], 0.25) }],
    ],
  },
  'wall-sit': {
    view: { turn: -58, up: 8, seen: [[0, 1.75, -0.45]] }, gear: 'wall', wall: { at: [0, 0.95, -0.49], size: [1.15, 1.9, 0.06] }, down: true, pace: 0.2,
    frames: [
      [0, { hips: { at: [0, -0.42, -0.31], turn: [0, 0, 0] }, back: [0, 0, 0], feet: plant(0.13, 0.12, 6), hands: arm(D(6, 14), D(62, -6), [-0.2, -1, 0], 0.2) }],
      [0.5, { back: [1, 0, 0] }],
    ],
  },
  'pistol-squat': {
    view: { turn: -54, up: 7 }, calm: 0.4,
    frames: [
      [0, { hips: { at: [0.05, -0.02, 0], turn: [2, 0, 0] }, back: [0, 0, 0], head: [0, 0, 0], footL: plant(0.09, -0.03, 6), footR: leg(D(22, 0), D(12, 0), 5), hands: reach(D(40, 4), [-0.4, -1, 0], 0.25) }],
      [0.25, { hips: { at: [0.05, -0.28, -0.17], turn: [30, 0, 0] }, footR: leg(D(66, 0), D(62, 0), 0), hands: reach(D(84, 2), [-0.4, -1, 0], 0.25) }],
      [0.5, { hips: { at: [0.04, -0.62, -0.24], turn: [38, 0, 0] }, back: [26, 0, 0], head: [-20, 0, 0], footR: leg(D(93, 0), D(91, 0), -5), hands: reach(D(90, 2), [-0.4, -1, 0], 0.25) }],
      [0.75, { hips: { at: [0.05, -0.28, -0.17], turn: [34, 0, 0] }, back: [6, 0, 0], head: [-12, 0, 0], footR: leg(D(66, 0), D(62, 0), 0), hands: reach(D(84, 2), [-0.4, -1, 0], 0.25) }],
    ],
  },
  'push-up': (() => { const [a, b] = pressUp(0.53, 0.205);
    return { view: { turn: -58, up: 13 }, down: true, frames: [
      [0, { hips: a.hips, head: [-14, 0, 0], hands: { ...flat(0.27, 0.02, -6), elbow: elbows }, feet: a.feet }],
      [0.48, { hips: b.hips, head: [-18, 0, 0] }],
      [0.55, {}],
    ] }; })(),
  'knee-push-up': (() => { const [a, b] = pressUp(0.53, 0.205, { knees: true });
    return { view: { turn: -58, up: 13 }, down: true, frames: [
      [0, { hips: a.hips, head: [-14, 0, 0], hands: { ...flat(0.27, 0.02, -6), elbow: elbows }, feet: { ...kneel(0.12, a.z, D(-128), 60), at: [0.12, 0.075, a.z] } }],
      [0.48, { hips: b.hips, head: [-18, 0, 0] }],
      [0.55, {}],
    ] }; })(),
  'diamond-push-up': (() => { const [a, b] = pressUp(0.52, 0.225);
    return { red: ['triceps', 'chest'], yellow: ['shoulders'], view: { turn: -52, up: 15 }, down: true, frames: [
      [0, { hips: a.hips, head: [-14, 0, 0], hands: { ...flat(0.075, 0.06, -34), elbow: [0.9, 0.2, -0.9] }, feet: a.feet }],
      [0.48, { hips: b.hips, head: [-18, 0, 0] }],
      [0.55, {}],
    ] }; })(),
  'pike-push-up': {
    red: ['shoulders', 'triceps'], yellow: ['upper back'], view: { turn: -60, up: 10 }, down: true,
    frames: [
      [0, { hips: { at: [0, -0.12, -0.05], turn: [148, 0, 0] }, back: [-4, 0, 0], head: [6, 0, 0], hands: { ...flat(0.24, 0.42, -8), elbow: elbows }, feet: plant(0.13, -0.47, 0, 24) }],
      [0.48, { hips: { at: [0, -0.19, 0.09], turn: [142, 0, 0] }, back: [-6, 0, 0], head: [-14, 0, 0], feet: plant(0.13, -0.47, 0, 44) }],
      [0.55, {}],
    ],
  },
  'prone-ytw': (() => {
    const hang = [-0.8, -0.5, 0.3], Y = (y) => arm([0.5, y, 0.86], [0.42, y, 0.9], hang, 0.2, { elbow: [0.6, 1, -0.4] }), T = (y) => arm([1, y, 0.02], [1, y, 0.06], [0, -0.4, 1], 0.2, { elbow: [0, 1, -0.6] }), W = (y) => arm([0.86, y, -0.5], [0.34, y, 0.94], hang, 0.2, { elbow: [0.5, 1, -0.6] });
    const low = -0.13, up = 0.2, rise = { back: [-9, 0, 0], head: [-6, 0, 0] }, lie = { back: [0, 0, 0], head: [0, 0, 0] };
    return { red: ['rear delts', 'upper back'], yellow: ['traps'], view: { turn: -42, up: 26 }, rest: true, frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [89, 0, 0] }, ...lie, feet: leg(D(-89, 4), D(-90, 4), 82), hands: Y(low) }], [0.12, { ...rise, hands: Y(up) }], [0.17, {}], [0.29, { ...lie, hands: Y(low) }],
      [0.37, { hands: T(low) }], [0.47, { ...rise, hands: T(up) }], [0.52, {}], [0.62, { ...lie, hands: T(low) }],
      [0.7, { hands: W(low) }], [0.79, { ...rise, hands: W(up) }], [0.84, {}], [0.92, { ...lie, hands: W(low) }],
    ] };
  })(),
  'superman': {
    red: ['lower back', 'glutes'], yellow: ['upper back'], view: { turn: -58, up: 12 }, rest: true,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [89, 0, 0] }, back: [0, 0, 0], head: [-4, 0, 0], feet: leg(D(-89, 4), D(-90, 4), 82), hands: reach([0.22, -0.13, 1], [-0.5, -1, 0], 0.2) }],
      [0.34, { back: [-30, 0, 0], head: [-10, 0, 0], feet: leg(D(-106, 5), D(-104, 5), 82), hands: reach([0.22, 0.32, 1], [-0.5, -1, 0], 0.2) }],
      [0.62, {}],
    ],
  },
  'plank': (() => { const P = prone(0.345);
    return { view: { turn: -60, up: 12 }, down: true, pace: 0.2, frames: [
      [0, { hips: P.hips, head: [-10, 0, 0], hands: arm([0.02, -1, 0.02], [-0.18, -0.03, 1], [-1, 0, 0], 0.85), feet: P.feet }],
      [0.5, { back: [1.5, 0, 0] }],
    ] }; })(),
  'side-plank': {
    red: ['obliques', 'core'], yellow: ['shoulders'], view: { turn: 12, up: 9 }, rest: true, pace: 0.2,
    frames: [
      [0, { hips: { at: [0, -0.627, 0], turn: [0, 0, 72] }, back: [0, 0, 0], head: [0, 0, -8], footL: leg([-0.97, -0.24, 0], [-0.97, -0.24, 0], 0), footR: leg([0.905, -0.425, 0.02], [0.905, -0.425, 0.02], 0), handL: arm([0.03, -1, 0.02], [-0.1, -0.03, 1], [0, -1, 0], 0.2), handR: reach([0.02, 1, 0], [0, 0, 1], 0.2) }],
      [0.5, { back: [0, 0, -1.5] }],
    ],
  },
  'dead-bug': {
    red: ['core', 'hip flexors'], view: { turn: -58, up: 15 }, rest: true, swap: true,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-91, 0, 0] }, head: [6, 0, 0], hands: reach([0.02, 1, 0.05], [-1, 0, 0], 0.2), feet: leg(D(178, 3), D(90, 2), 5) }],
      [0.46, { footL: leg(D(103, 2), D(98, 2), 20), handR: reach([0.12, 0.2, -1], [-1, 0, 0], 0.2) }],
      [0.56, {}],
    ],
  },
  'bird-dog': {
    red: ['core', 'glutes'], yellow: ['lower back'], view: { turn: -58, up: 13 }, down: true, swap: true,
    frames: [
      [0, { ...fours }],
      [0.14, { hips: { at: over(-0.04, -0.2), turn: [92, 0, 0] }, footL: { on: 'spot', at: [0.12, 0.12, -0.66], point: 70 }, handR: { ...flat(0.16, 0.42), at: [0.16, 0.16, 0.42] } }],
      [0.42, { hips: { at: over(-0.04, -0.21), turn: [94, 0, 0] }, back: [-4, 0, 0], head: [-14, 0, 0], footL: leg(D(-90, 1), D(-90, 1), 25), handR: reach([0.06, 0.06, 1], [-1, 0, 0], 0.2) }],
      [0.62, {}],
      [0.88, { hips: { at: over(-0.04, -0.2), turn: [92, 0, 0] }, back: [0, 0, 0], head: [-8, 0, 0], footL: { on: 'spot', at: [0.12, 0.12, -0.66], point: 70 }, handR: { ...flat(0.16, 0.42), at: [0.16, 0.16, 0.42] } }],
    ],
  },
  'hollow-hold': {
    red: ['core', 'hip flexors'], view: { turn: -60, up: 12 }, rest: true, pace: 0.25,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-86, 0, 0] }, back: [26, 0, 0], head: [12, 0, 0], feet: straight(103), hands: reach([0.2, 0.34, -0.92], [-1, 0, 0], 0.2) }],
      [0.5, { back: [27.5, 0, 0], feet: straight(104.5) }],
    ],
  },
  'bicycle-crunch': {
    red: ['obliques', 'core'], view: { turn: -52, up: 18 }, rest: true, swap: true,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-88, 0, 0] }, back: [36, 28, 0], head: [8, 6, 0], footL: leg(D(196, 10), D(92, 6), 10), footR: leg(D(108, 3), D(106, 3), 30), hands: { on: 'head', at: [0.085, 0.09, -0.1], fingers: [-0.85, 0.5, -0.1], palm: [0, 0, 1], elbow: [1, 0, 0.3], curl: 0.2 } }],
      [0.12, {}],
      [0.56, { back: [36, 0, 0], head: [8, 0, 0], footL: leg(D(152, 6), D(84, 4), 15), footR: leg(D(152, 6), D(84, 4), 15) }],
    ],
  },
  'leg-raise': {
    red: ['core', 'hip flexors'], view: { turn: -60, up: 13 }, rest: true,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-90, 0, 0] }, head: [4, 0, 0], feet: straight(95, 1.5), hands: down }],
      [0.42, { feet: straight(172, 1.5) }],
      [0.52, {}],
    ],
  },
  'russian-twist': {
    red: ['obliques', 'core'], view: { turn: -30, up: 14 }, rest: true, swap: true,
    frames: [
      [0, { hips: { at: [0, -0.88, -0.2], turn: [-34, 0, 0] }, back: [16, 46, 0], head: [4, 14, 0], feet: plant(0.12, 0.34, 4), hands: { on: 'chest', at: [-0.018, -0.2, 0.31], fingers: [0, -0.25, 1], palm: [-1, 0, 0], elbow: [1, -0.4, 0], curl: 0.2 } }],
      [0.1, {}],
    ],
  },
  'v-up': {
    red: ['core', 'hip flexors'], view: { turn: -60, up: 12 }, rest: true,
    frames: [
      [0, { hips: { at: [0, -0.88, 0], turn: [-90, 0, 0] }, back: [0, 0, 0], head: [2, 0, 0], feet: straight(93, 1.5), hands: reach([0.16, -0.04, -1], [-1, 0, 0], 0.2) }],
      [0.24, { hips: { turn: [-74, 0, 0] }, back: [26, 0, 0], head: [6, 0, 0], feet: straight(118, 1.5), hands: reach([0.16, 1, -0.2], [-1, 0, 0], 0.2) }],
      [0.46, { hips: { turn: [-46, 0, 0] }, back: [40, 0, 0], head: [0, 0, 0], feet: straight(140, 1.5), hands: reach([0.1, 0.75, 0.7], [-1, 0, 0], 0.2) }],
      [0.54, {}],
      [0.78, { hips: { turn: [-74, 0, 0] }, back: [26, 0, 0], head: [6, 0, 0], feet: straight(118, 1.5), hands: reach([0.16, 1, -0.2], [-1, 0, 0], 0.2) }],
    ],
  },
  'shoulder-taps': (() => { const P = prone(0.53, { wide: 0.2 }), h = flat(0.2, 0.01), tap = { on: 'chest', at: [-0.15, 0.05, 0.17], fingers: [-0.9, 0.35, 0], palm: [0, 0, -1], elbow: [0.5, -1, 0.4], curl: 0.2 }, hips = (x) => ({ at: [x, P.hips.at[1], P.hips.at[2]], turn: P.hips.turn });
    return { red: ['core', 'shoulders'], yellow: ['obliques'], view: { turn: -38, up: 12 }, down: true, swap: true, frames: [
      [0, { hips: hips(0), head: [-12, 0, 0], hands: h, feet: P.feet }],
      [0.2, { hips: hips(-0.035), handL: { ...h, at: [0.13, 0.17, 0.06], fingers: [-0.4, 0, 0.9], palm: [0, -0.8, -0.6] } }],
      [0.46, { handL: tap }], [0.58, {}],
      [0.84, { handL: { ...h, at: [0.13, 0.17, 0.06], fingers: [-0.4, 0, 0.9], palm: [0, -0.8, -0.6] } }],
    ] }; })(),
  'mountain-climber': (() => { const P = prone(0.53, { bend: 3 }), at = (z, y, heel) => ({ ...plant(0.08, z, 0, heel), at: [0.08, y, z] }), mid = at(-1.16, 0.075, 74), hips = (y) => ({ at: [0, P.hips.at[1] + y, P.hips.at[2]], turn: [P.hips.turn[0] + y * 90, 0, 0] });
    return { view: { turn: -60, up: 11 }, down: true, swap: true, pace: 2, fast: true, frames: [
      [0, { hips: hips(0.01), back: [8, 0, 0], head: [-16, 0, 0], hands: { ...flat(0.23, 0.01), elbow: [0.9, 0.1, -0.4] }, footL: at(-0.64, 0.05, 56), footR: P.feet }],
      [0.1, { hips: hips(0.03) }],
      [0.3, { hips: hips(0.115), footL: at(-0.94, 0.11, 66) }],
      [0.5, { hips: hips(0.115), footL: mid, footR: mid }],
      [0.74, { hips: hips(0.115), footL: P.feet, footR: at(-0.94, 0.11, 66) }],
    ] }; })(),
  'skater-jumps': (() => {
    const on = plant(0.36, -0.03, 8, 0), off = leg([-0.28, -0.9, -0.3], [-0.42, -0.2, -0.9], 30), fwd = arm(D(36, 4), D(100, -34), [-1, 0, 0], 0.6), back = arm(D(-44, 22), D(-18, 14), [-1, 0, 0], 0.6);
    return { view: { turn: -16, up: 7 }, swap: true, pace: 1.1, fast: true, air: true, frames: [
      [0, { hips: { at: [0.29, -0.2, -0.1], turn: [30, 8, 0] }, back: [6, 0, 0], head: [-18, 0, 0], footL: on, footR: off, handL: back, handR: fwd }],
      [0.1, { hips: { at: [0.29, -0.24, -0.12], turn: [34, 10, 0] } }],
      [0.26, { hips: { at: [0.2, -0.1, -0.06], turn: [22, 4, 0] }, footR: leg([0.02, -0.86, -0.02], [0.0, -0.22, -0.97], 30) }],
      [0.44, { hips: { at: [0.06, 0.02, -0.02], turn: [12, 0, 0] }, footL: { ...plant(0.36, -0.03, 8, 38), at: [0.36, 0.005, -0.03] }, footR: leg([0.25, -0.93, 0.08], [0.2, -0.72, -0.62], 25), handL: arm(D(0, 24), D(50, 10), [-1, 0, 0], 0.6), handR: arm(D(0, 24), D(50, 10), [-1, 0, 0], 0.6) }],
      [0.58, { hips: { at: [-0.06, 0.06, -0.02], turn: [12, 0, 0] }, footL: leg([0.24, -0.9, -0.1], [0.1, -0.6, -0.8], 14), footR: leg([0.3, -0.93, 0.1], [0.24, -0.93, -0.1], 10) }],
      [0.74, { hips: { at: [-0.17, -0.03, -0.04], turn: [17, -2, 0] }, footL: leg([0.02, -0.86, -0.02], [0.0, -0.22, -0.97], 30), footR: { ...on, heel: 22 } }],
      [0.86, { hips: { at: [-0.25, -0.12, -0.07], turn: [22, -5, 0] }, footL: off, footR: { ...on, heel: 6 }, handL: fwd, handR: back }],
    ] }; })(),
  'bear-crawl': (() => {
    const foot = (t) => { const f = ((t % 1) + 1) % 1, z = -0.66; return f < 0.6 ? plant(0.13, z + 0.09 - 0.18 * f / 0.6, 0, 66 + 6 * f) : { ...plant(0.13, z - 0.09 + 0.18 * (f - 0.6) / 0.4, 0, 72), at: [0.13, 0.055 * Math.sin((f - 0.6) / 0.4 * Math.PI), z - 0.09 + 0.18 * (f - 0.6) / 0.4] }; };
    const hand = (t) => { const f = ((t % 1) + 1) % 1, z = 0.33; const h = flat(0.19, f < 0.6 ? z + 0.09 - 0.18 * f / 0.6 : z - 0.09 + 0.18 * (f - 0.6) / 0.4); return f < 0.6 ? h : { ...h, at: [0.19, 0.029 + 0.07 * Math.sin((f - 0.6) / 0.4 * Math.PI), h.at[2]] }; };
    return { view: { turn: -56, up: 13 }, down: true, pace: 0.8, fast: true, frames: Array.from({ length: 10 }, (_, i) => { const t = i / 10; return [t, { hips: { at: [0.012 * Math.cos(t * 2 * Math.PI), -0.425, -0.2], turn: [90, 0, 3 * Math.cos(t * 2 * Math.PI)] }, head: [-12, 0, 0], handL: hand(t), handR: hand(t + 0.5), footL: foot(t + 0.5), footR: foot(t) }]; }) };
  })(),
  'burpee': (() => {   // weight well over the hands on the way in and out, so his thighs never press into his belly
    const IN = [-1, 0, 0], P = prone(0.53), H = 0.5, far = P.footZ + H, hold = flat(0.17, H), wide = (heel = 0) => plant(0.3, -0.03, 24, heel, { knee: [0.9, 0, 1] }), hop = (z, y, heel, x = 0.2) => ({ ...plant(x, z, 8, heel, { knee: [0.4, 0, 1] }), at: [x, y, z] });
    const bend = { hips: { at: [0, -0.24, 0.03], turn: [62, 0, 0] }, back: [6, 0, 0], head: [-18, 0, 0], feet: wide(), hands: { ...hold, at: [0.19, 0.38, H + 0.02] } }, crouch = { hips: { at: [0, -0.4, 0.1], turn: [104, 0, 0] }, back: [6, 0, 0], head: [-24, 0, 0], feet: wide(20) };
    const plank = { hips: { at: [0, P.hips.at[1], P.hips.at[2] + H], turn: P.hips.turn }, back: [0, 0, 0], head: [-14, 0, 0], feet: plant(0.17, far, 0, 78, { knee: [0.02, 0, 1] }) }, fly = { hips: { at: [0, -0.46, (0.1 + P.hips.at[2] + H) / 2], turn: [(104 + P.hips.turn[0]) / 2 + 13, 0, 0] }, back: [2, 0, 0], head: [-20, 0, 0], feet: hop((far - 0.03) / 2, 0.08, 62) };
    return { red: ['quads', 'chest'], yellow: ['core', 'shoulders'], view: { turn: -56, up: 8, tall: 2.45 }, fast: true, air: true, frames: [
      [0, { hips: { at: [0, -0.04, 0], turn: [6, 0, 0] }, back: [2, 0, 0], head: [0, 0, 0], feet: plant(0.2, -0.03, 14, 0), hands: reach(D(20, 14), IN, 0.25) }],
      [0.08, bend], [0.16, { ...crouch, hands: hold }], [0.2, {}], [0.27, fly], [0.35, plank], [0.45, {}], [0.53, fly], [0.6, crouch], [0.63, {}], [0.7, bend],
      [0.76, { hips: { at: [0, -0.1, 0.01], turn: [26, 0, 0] }, back: [2, 0, 0], head: [-14, 0, 0], feet: { ...plant(0.25, -0.03, 18, 14), at: [0.25, 0.008, -0.03] }, hands: reach(D(74, 14), IN, 0.25) }],
      [0.81, { hips: { at: [0, 0.03, 0], turn: [2, 0, 0] }, back: [-4, 0, 0], head: [-6, 0, 0], feet: plant(0.2, -0.03, 14, 38), hands: reach(D(130, 14), IN, 0.25) }],
      [0.87, { hips: { at: [0, 0.22, 0], turn: [0, 0, 0] }, feet: hop(-0.03, 0.16, 50), hands: reach(D(170, 10), IN, 0.2) }],
      [0.93, { hips: { at: [0, 0.03, 0], turn: [3, 0, 0] }, back: [0, 0, 0], head: [0, 0, 0], feet: plant(0.2, -0.03, 14, 32), hands: reach(D(110, 16), IN, 0.25) }],
    ] };
  })(),
};
