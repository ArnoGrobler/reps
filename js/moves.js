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

const both = (hand) => ({ handL: hand, handR: hand });

/* Kettlebell held by the horns against the chest */
const goblet = { on: 'chest', at: [0.064, 0, 0.238], fingers: [-0.1, 0.45, 0.9], palm: [-1, 0, -0.1], elbow: [0.3, -1, -0.1], curl: 1 };
const wide = { at: [0.2, 0, -0.03], out: 22 };

export const MOVES = {
  'kb-goblet-squat': {
    red: ['quads', 'glutes'], yellow: ['core', 'adductors'],
    view: { turn: 32, up: 6, far: 4.3, aim: 0.9 },
    gear: 'goblet',
    motion: 'squat', hold: { ...both(goblet), feet: wide, stand: [0, -0.018, 0] },
  },
};

/** Library muscle names → regions painted on the figure. */
export const REGIONS = {
  quads: ['quads'], glutes: ['glutes'], hamstrings: ['hamstrings'], calves: ['calves'], adductors: ['adductors'], 'inner thighs': ['adductors'],
  'hip flexors': ['hip_flexors'], 'hip abductors': ['hip_abductors'], 'hip rotators': ['glutes'], hips: ['hip_abductors', 'glutes'], ankles: ['shins'],
  core: ['abs', 'obliques'], obliques: ['obliques'], 'lower back': ['lower_back'], 'upper back': ['traps', 'rhomboids'], traps: ['traps'], lats: ['lats'],
  chest: ['chest'], shoulders: ['front_delt', 'side_delt', 'rear_delt'], 'rear delts': ['rear_delt'], triceps: ['triceps'], biceps: ['biceps'], forearms: ['forearms'],
};
