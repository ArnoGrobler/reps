// How each exercise moves, for the workout figure: a few key frames per rep, blended smoothly.
//
//   red / yellow   main and supporting muscles (names as in the exercise library)
//   view           camera: turn (degrees around him, 0 = facing us), height, distance, aim height;
//                  tall, wide: metres the whole movement takes up, if not a man standing
//   gear           what he holds or uses
//   frames         at: when in the rep (0–1) · pose: hips, back, head, hands, feet (see rig.js)
//
// Hands and feet are written for the left side and mirrored, unless handL/handR or footL/footR differ.

const both = (hand) => ({ handL: hand, handR: hand });

/* Kettlebell held by the horns against the chest; `drop` lets it sink a little with its own weight */
const goblet = (drop = 0) => ({ on: 'chest', at: [0.064, -drop, 0.238 + drop * 0.5], fingers: [-0.1, 0.45, 0.9], palm: [-1, 0, -0.1], elbow: [0.3 - drop * 4, -1, -0.1], curl: 1 });
const wide = { at: [0.2, 0, -0.03], out: 22 };

/** One squat frame: how far down and back the hips are, the lean, the back's own bend, the bell's sag. */
const squat = (at, y, z, lean, back, drop) => ({ at, pose: { hips: { at: [0, y, z], turn: [lean, 0, 0] }, back: [back, 0, 0], head: [2 - (lean + back) * 0.62, 0, 0], ...both(goblet(drop)), feet: wide } });

export const MOVES = {
  'kb-goblet-squat': {
    red: ['quads', 'glutes'], yellow: ['core', 'adductors'],
    view: { turn: 32, up: 6, far: 4.3, aim: 0.9 },
    gear: 'goblet',
    // The hips break back before the knees bend, he sinks and settles at the bottom, the hips lead
    // the chest on the way up, and he stands tall for a moment before the next one.
    frames: [
      squat(0, -0.018, 0, 1, -1, 0), squat(0.07, -0.035, -0.035, 7, 0, 0), squat(0.2, -0.19, -0.115, 19, 1, 0.004),
      squat(0.34, -0.4, -0.18, 27, 2, 0.01), squat(0.43, -0.482, -0.195, 27, 4, 0.016), squat(0.48, -0.492, -0.192, 26, 5, 0.02),
      squat(0.56, -0.43, -0.2, 29.5, 3, 0.018), squat(0.68, -0.23, -0.15, 25, 1, 0.008), squat(0.8, -0.045, -0.045, 8.5, -1, 0),
      squat(0.86, -0.0125, 0.008, -1, -2.5, -0.004), squat(0.94, -0.018, 0, 1, -1, 0),
    ],
  },
};

/** Library muscle names → regions painted on the figure. */
export const REGIONS = {
  quads: ['quads'], glutes: ['glutes'], hamstrings: ['hamstrings'], calves: ['calves'], adductors: ['adductors'], 'inner thighs': ['adductors'],
  'hip flexors': ['hip_flexors'], 'hip abductors': ['hip_abductors'], 'hip rotators': ['glutes'], hips: ['hip_abductors', 'glutes'], ankles: ['shins'],
  core: ['abs', 'obliques'], obliques: ['obliques'], 'lower back': ['lower_back'], 'upper back': ['traps', 'rhomboids'], traps: ['traps'], lats: ['lats'],
  chest: ['chest'], shoulders: ['front_delt', 'side_delt', 'rear_delt'], 'rear delts': ['rear_delt'], triceps: ['triceps'], biceps: ['biceps'], forearms: ['forearms'],
};
