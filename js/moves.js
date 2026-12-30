// How each exercise moves, for the workout figure: real recorded movement
// where there is some, otherwise a few key frames per rep.
//
//   red / yellow   main and supporting muscles (names as in the exercise library)
//   view           camera: turn (degrees around him, 0 = facing us), height, distance, aim height;
//                  tall, wide: metres the whole movement takes up, if not a man standing
//   gear           what he holds or uses
//   motion, hold   recorded movement (motions.js), and what this exercise adds: hands, feet, stance
//   frames         or, where nothing is recorded, key frames blended smoothly:
//                  at: when in the rep (0–1) · pose: hips, back, head, hands, feet (see rig.js)
//
// Hands and feet are written for the left side and mirrored, unless handL/handR or footL/footR differ.

import { MOBILITY } from './moves/mobility.js';
import { STRENGTH } from './moves/strength.js';
import { KETTLEBELL } from './moves/kettlebell.js';
import { BANDS } from './moves/bands.js';
import { goblet, racked } from './moves/kit.js';
import { FIT } from './moves/fit.js';

const both = (hand) => ({ handL: hand, handR: hand });

const wide = { at: [0.2, 0, -0.03], out: 22 }, square = { at: [0.15, 0, -0.03], out: 8 }, sumo = { at: [0.36, 0, -0.03], out: 38 };

/* Hands that move with the squat: `up` standing, `down` at the bottom, easing between them */
const mix = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t : a.map((v, i) => v + (b[i] - v) * t));
const between = (up, down) => (low) => { const t = low * low * (3 - 2 * low); return { ...up, ...Object.fromEntries(Object.keys(down).filter((k) => k !== 'on').map((k) => [k, mix(up[k], down[k], t)])) }; };
/* A free arm: hangs at his side and swings up nearly straight as he goes down, for balance.
   `lift`: how far it swings (degrees) · `out`: how far to the side, standing and at the bottom */
const swing = (lift, out, clear = 0.3) => (low) => {   // clear: how far around the thighs they go on the way
  const t = low * low * (3 - 2 * low), a = (5 + lift * t) * Math.PI / 180, y = -Math.sin(a), z = -Math.cos(a);   // y, z: toward the back of the arm
  return { on: 'free', at: [mix(...out, t) + clear * Math.sin(Math.PI * Math.min(1, t * 1.6) ** 0.7), z, -y], straight: 0.985, palm: [0.6 * t - 1, y * t, z * t], elbow: [0.25 + 0.55 * t, y, z], curl: 0.3 };
};
const reach = swing(80, [0.25, -0.02]), balance = swing(76, [0.25, 0.22], 0.2);
const sides = (low) => ({ on: 'free', at: [0.20 + 0.10 * Math.sin(Math.min(1, low / 0.55) * Math.PI / 2), -1, -0.06], straight: 0.99, palm: [-1, 0, 0], elbow: [0.25, 0, -1], curl: 1 });   // out around the knees
const handle = between({ on: 'shoulders', at: [0.057, -0.515, 0.30], fingers: [-0.1, -1, 0.1], palm: [0, 0, -1], elbow: [1, 0, -0.4], curl: 1, wrist: 18 }, { at: [0.057, -0.57, 0.182] });   // in front of the hips, then between the legs
const cup = { on: 'chest', at: [0.056, 0.05, 0.225], fingers: [-0.12, 0.45, 0.88], palm: [-0.86, 0.45, -0.2], elbow: [0.7, -0.9, 0.05], curl: 0.42, wrist: 35 };
const shoulders = { on: 'chest', at: [0.19, 0.14, 0.125], fingers: [0, 1, 0.1], palm: [-1, 0, 0], elbow: [0.1, -0.5, 1], curl: 1, wrist: 14 };

const SQUAT = { turn: 32, up: 6, far: 4.3, aim: 0.9 };

export const MOVES = {
  'kb-goblet-squat': {
    red: ['quads', 'glutes'], yellow: ['core', 'adductors'],
    view: SQUAT,
    gear: 'goblet',
    motion: 'squat', hold: { ...both(goblet), feet: wide, stand: [0, -0.018, 0] },
  },
  'bodyweight-squat': {
    red: ['quads', 'glutes'], yellow: ['core', 'adductors'], view: SQUAT,
    motion: 'squat', hold: { arms: (low) => both(reach(low)), feet: wide, stand: [0, -0.018, 0] },
  },
  'kb-sumo-squat': {
    red: ['adductors', 'glutes'], yellow: ['quads'], view: { ...SQUAT, turn: 24 }, gear: 'hanging',
    motion: 'squat', hold: { arms: (low) => both(handle(low)), feet: sumo, stand: [0, -0.06, 0.01], shape: { depth: 0.8, lean: 0.45, back: 0.4 } },
  },
  'kb-front-squat': {
    red: ['quads', 'glutes'], yellow: ['core', 'adductors'], view: SQUAT, gear: 'rack',
    motion: 'squat', hold: { arms: (low) => ({ handL: racked, handR: balance(low) }), feet: wide, stand: [0, -0.018, 0], shape: { lean: 0.75, back: 0.9 } },
  },
  'db-goblet-squat': {
    red: ['quads', 'glutes'], yellow: ['core', 'adductors'], view: SQUAT, gear: 'upright',
    motion: 'squat', hold: { ...both(cup), feet: wide, stand: [0, -0.018, 0] },
  },
  'db-squat': {
    red: ['quads', 'glutes'], yellow: ['adductors'], view: SQUAT, gear: 'pair',
    motion: 'squat', hold: { arms: (low) => both(sides(low)), feet: square, stand: [0, -0.014, 0] },
  },
  'db-front-squat': {
    red: ['quads', 'glutes'], yellow: ['core', 'adductors'], view: SQUAT, gear: 'pair',
    motion: 'squat', hold: { ...both({ ...shoulders, at: [0.198, 0.14, 0.14] }), feet: wide, stand: [0, -0.018, 0], shape: { lean: 0.75, back: 0.9 } },
  },
  'band-squat': {
    red: ['quads', 'glutes'], yellow: ['adductors'], view: SQUAT, gear: 'band',
    motion: 'squat', hold: { ...both(shoulders), feet: wide, stand: [0, -0.018, 0], shape: { lean: 0.85 } },
  },
  ...MOBILITY, ...STRENGTH, ...KETTLEBELL, ...BANDS,
};
for (const [id, fit] of Object.entries(FIT)) if (MOVES[id]) MOVES[id].fit = fit;   // small corrections so no skin goes into other skin

/** Library muscle names → regions painted on the figure. */
export const REGIONS = {
  quads: ['quads'], glutes: ['glutes'], hamstrings: ['hamstrings'], calves: ['calves'], adductors: ['adductors'], 'inner thighs': ['adductors'],
  'hip flexors': ['hip_flexors'], 'hip abductors': ['hip_abductors'], 'hip rotators': ['glutes'], hips: ['hip_abductors', 'glutes'], ankles: ['shins'],
  core: ['abs', 'obliques'], obliques: ['obliques'], 'lower back': ['lower_back'], 'upper back': ['traps', 'rhomboids'], traps: ['traps'], lats: ['lats'],
  chest: ['chest'], shoulders: ['front_delt', 'side_delt', 'rear_delt'], 'rear delts': ['rear_delt'], triceps: ['triceps'], biceps: ['biceps'], forearms: ['forearms'],
};
