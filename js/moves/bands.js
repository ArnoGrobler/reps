// Resistance band exercises. The band itself is worked out from where his hands and feet are (see GEAR in figure.js).

import { D, HIP_WIDTH, LUNGE, SHOULDER_WIDTH, arm, down, kneel, over, plant, reach, stand } from './kit.js';

const IN = [-1, 0, 0], tall = { back: [0, 0, 0], head: [0, 0, 0] };
const atShoulders = { on: 'chest', at: [0.21, 0.1, 0.17], fingers: [0, 1, 0.1], palm: [-0.5, 0, 0.85], elbow: [0.4, -1, 0.1], curl: 1, wrist: 14 };   // fists by the shoulders, palms ahead
const grip = (deg, out) => reach(D(deg, out), IN, 1);
const hinge = (deg, y, z) => ({ hips: { at: [0, y, z], turn: [deg, 0, 0] }, back: [2, 0, 0], head: [-26, 0, 0] });

export const BANDS = {
  'band-split-squat': {
    red: ['quads', 'glutes'], view: { turn: -52, up: 7 }, gear: 'bandFoot', down: true,
    frames: [
      [0, { hips: { at: [0, -0.15, -0.03], turn: [3, 0, 0] }, ...tall, footL: plant(0.12, LUNGE.front, 3), footR: plant(0.12, LUNGE.back, 0, LUNGE.heel), hands: atShoulders }],
      [0.48, { hips: { at: [0, LUNGE.deep, -0.03], turn: [5, 0, 0] } }],
      [0.56, {}],
    ],
  },
  'band-good-morning': {
    red: ['hamstrings', 'glutes'], yellow: ['lower back'], view: { turn: -100, up: 9 }, gear: 'bandNeck',
    frames: [
      [0, { hips: stand, ...tall, feet: HIP_WIDTH, hands: { on: 'chest', at: [0.17, 0.13, 0.13], fingers: [-0.3, 0.9, 0.1], palm: [-0.4, 0, -0.9], elbow: [0.6, -1, 0.1], curl: 0.9 } }],
      [0.5, { ...hinge(76, -0.09, -0.24) }],
      [0.56, {}],
    ],
  },
  'band-deadlift': {
    red: ['glutes', 'hamstrings'], yellow: ['lower back'], view: { turn: -106, up: 9 }, gear: 'band',
    frames: [
      [0, { ...hinge(58, -0.3, -0.25), feet: HIP_WIDTH, hands: { on: 'shoulder', at: [0.09, -0.61, 0.03], fingers: [0, -1, 0], palm: IN, elbow: [0.5, 0, -1], curl: 1 } }],
      [0.46, { hips: { at: [0, -0.012, 0.01], turn: [-1, 0, 0] }, ...tall, hands: { on: 'shoulder', at: [0.1, -0.61, 0.04], fingers: [0, -1, 0], palm: IN, elbow: [0.5, 0, -1], curl: 1 } }],
      [0.58, {}],
    ],
  },
  'band-glute-bridge': {
    red: ['glutes', 'hamstrings'], yellow: ['hip abductors'], view: { turn: -58, up: 13 }, gear: 'loop', above: 0.19, room: 1.34, rest: true,
    frames: [
      [0, { pin: { by: 'shoulders', at: [0, 0.1, -0.45] }, hips: { turn: [-91, 0, 0] }, head: [4, 0, 0], hands: down, feet: plant(0.18, 0.49, 6, 0, { knee: [0.4, 1, 0.5] }) }],
      [0.42, { hips: { turn: [-117, 0, 0] }, head: [27, 0, 0] }],
      [0.58, {}],
    ],
  },
  'band-chest-press': {
    red: ['chest', 'triceps'], yellow: ['shoulders'], view: { turn: -42, up: 7 }, gear: 'stretchBack', calm: 0.5,
    frames: [
      [0, { hips: { at: [0, -0.04, 0.02], turn: [4, 0, 0] }, footL: plant(0.13, 0.2, 5), footR: plant(0.14, -0.26, 10, 16), hands: arm(D(-22, 42), D(84, -6), [0, -1, 0.1], 1) }],
      [0.44, { hands: reach(D(88, 1), [0, -1, 0], 1) }],
      [0.56, {}],
    ],
  },
  'band-shoulder-press': {
    red: ['shoulders', 'triceps'], view: { turn: 32, up: 6 }, gear: 'band', calm: 0.5,
    frames: [
      [0, { hips: stand, feet: SHOULDER_WIDTH, hands: arm([0.72, -0.62, 0.3], [0.05, 1, 0.05], [-0.1, 0, 1], 1) }],
      [0.22, { hands: arm([0.94, 0.08, 0.32], [-0.08, 1, 0.02], [-0.1, 0, 1], 1) }],
      [0.46, { hands: arm([0.22, 1, 0.08], [0.06, 1, 0.02], [-0.1, 0, 1], 1) }],
      [0.56, {}],
      [0.78, { hands: arm([0.94, 0.08, 0.32], [-0.08, 1, 0.02], [-0.1, 0, 1], 1) }],
    ],
  },
  'band-lateral-raise': {
    red: ['shoulders'], view: { turn: 24, up: 6 }, gear: 'band', calm: 0.5,
    frames: [
      [0, { hips: stand, feet: HIP_WIDTH, hands: reach(D(8, 15), IN, 1, { straight: 0.96 }) }],
      [0.46, { hands: reach(D(20, 86), [0, -1, 0], 1, { straight: 0.96 }) }],
      [0.56, {}],
    ],
  },
  'band-triceps-pushdown': {
    red: ['triceps'], view: { turn: -56, up: 6, tall: 2.2 }, gear: 'anchorTwo', anchor: [0, 2.12, 0.5], calm: 0.4,
    frames: [
      [0, { hips: { at: [0, -0.02, -0.03], turn: [9, 0, 0] }, feet: HIP_WIDTH, hands: arm(D(4, 11), D(122, -20), IN, 1) }],
      [0.44, { hands: arm(D(12, 10), D(22, -8), IN, 1) }],
      [0.56, {}],
    ],
  },
  'band-pull-apart': {
    red: ['rear delts', 'upper back'], view: { turn: 148, up: 10 }, gear: 'stretch', calm: 0.4,
    frames: [
      [0, { hips: stand, feet: SHOULDER_WIDTH, hands: reach(D(86, 1), [0, -1, 0], 1) }],
      [0.46, { hands: reach(D(86, 74), [0, -1, 0], 1) }],
      [0.58, {}],
    ],
  },
  'band-face-pull': {
    red: ['rear delts', 'upper back'], yellow: ['traps'], view: { turn: -132, up: 12 }, gear: 'anchor', anchor: [0, 1.62, 1.45], calm: 0.4,
    frames: [
      [0, { hips: { at: [0, -0.03, -0.02], turn: [-2, 0, 0] }, footL: plant(0.13, 0.12, 5), footR: plant(0.14, -0.2, 9, 8), hands: reach(D(98, -4), [0, -1, 0], 1) }],
      [0.46, { hands: arm([0.94, 0.06, 0.16], [-0.22, 0.52, 0.82], [-0.3, -0.7, 0.4], 1) }],
      [0.6, {}],
    ],
  },
  'band-bent-over-row': {
    red: ['lats', 'upper back'], yellow: ['biceps'], view: { turn: -112, up: 18 }, gear: 'band', calm: 0.5,
    frames: [
      [0, { ...hinge(62, -0.12, -0.21), feet: HIP_WIDTH, hands: grip(2, 11) }],
      [0.46, { hands: arm(D(-62, 26), D(-2, 12), IN, 1) }],
      [0.58, {}],
    ],
  },
  'band-lat-pulldown': {
    red: ['lats', 'upper back'], yellow: ['biceps'], view: { turn: -140, up: 10, tall: 2.35 }, gear: 'anchor', anchor: [0, 2.3, 0.55], down: true, calm: 0.4,
    frames: [
      [0, { hips: { at: over(0, -0.2), turn: [3, 0, 0] }, head: [-8, 0, 0], feet: kneel(0.13, -0.2), hands: reach(D(164, 14), [0, 0, 1], 1) }],
      [0.24, { hands: arm([0.86, 0.12, 0.42], [-0.12, 1, 0.14], [0, 0, 1], 1) }],
      [0.48, { back: [-5, 0, 0], hands: arm([0.56, -0.82, 0.02], [-0.02, 1, 0.22], [0, 0, 1], 1) }],
      [0.58, {}],
      [0.8, { back: [0, 0, 0], hands: arm([0.86, 0.12, 0.42], [-0.12, 1, 0.14], [0, 0, 1], 1) }],
    ],
  },
  'band-pallof-press': {
    red: ['obliques', 'core'], view: { turn: 24, up: 8 }, gear: 'anchorTwo', anchor: [1.3, 1.33, 0.26], calm: 0.3,
    frames: [
      [0, { hips: { at: [0, -0.05, -0.02], turn: [3, 0, 0] }, feet: plant(0.18, -0.03, 8), hands: { on: 'chest', at: [0.036, -0.06, 0.235], fingers: [-0.45, 0.2, 0.9], palm: [-1, 0, -0.35], elbow: [0.8, -1, 0], curl: 0.95 } }],
      [0.4, { hands: { on: 'chest', at: [0.036, -0.02, 0.6], fingers: [-0.2, 0.1, 1], palm: [-1, 0, -0.2], elbow: [0.6, -1, 0], curl: 0.95 } }],
      [0.64, {}],
    ],
  },
  'band-lateral-walk': (() => {   // the floor moves under him: the left foot steps out, the right follows partway
    const low = (x, y = 0) => ({ at: [x, -0.13 + y, -0.09], turn: [20, 0, 0] }), foot = (x, y = 0) => ({ ...plant(x, -0.03, 6), at: [x, y, -0.03] }), hands = { on: 'chest', at: [0.045, -0.07, 0.26], fingers: [-0.6, 0.7, 0.3], palm: [-0.8, -0.3, -0.5], elbow: [0.6, -1, 0], curl: 0.9 };
    return { red: ['hip abductors', 'glutes'], view: { turn: 20, up: 7 }, gear: 'loop', frames: [
      [0, { hips: low(0), head: [-10, 0, 0], hands, footL: foot(0.16), footR: foot(0.16) }],
      [0.24, { hips: low(-0.02, 0.012), footL: foot(0.31, 0.06), footR: foot(0.22) }],
      [0.46, { hips: low(0), footL: foot(0.29), footR: foot(0.29) }],
      [0.72, { hips: low(0.02, 0.012), footL: foot(0.22), footR: foot(0.24, 0.05) }],
    ] };
  })(),
  'band-dislocates': {
    red: ['shoulders', 'chest'], yellow: ['upper back'], view: { turn: 36, up: 6 }, gear: 'stretch',
    frames: [20, 62, 110, 155, 200, 245, 290, 325].map((a, i) => [i * 0.5 / 7, { hips: stand, feet: SHOULDER_WIDTH, back: [a > 200 ? -4 : 0, 0, 0], head: [0, 0, 0], hands: reach(D(a, 40), D(a - 90), 1) }])
      .flatMap((f, i, all) => (i < 7 ? [f] : [f, ...all.slice(1, 7).reverse().map((g, k) => [0.5 + (k + 1) * 0.5 / 7, g[1]])])),
  },
};
