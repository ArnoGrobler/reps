// Building blocks for writing movements (see rig.js for what a pose can say).
// Metres and degrees; he faces +Z, his left is +X. Hands and feet are written for the left side.

const RAD = Math.PI / 180, S = (d) => Math.sin(d * RAD), C = (d) => Math.cos(d * RAD);

/** A direction seen from the side: 0 straight down, 90 ahead, 180 up, -90 behind; `out` degrees out to his side. */
export const D = (deg, out = 0) => [S(out), -C(deg) * C(out), S(deg) * C(out)];

/** A foot on the floor: how far to the side and ahead, toes turned out, heel lifted (degrees). */
export const plant = (x, z, out = 8, heel = 0, more) => ({ at: [x, 0, z], out, heel, ...more });
/** A leg that is off the floor or lying on it: thigh and shin directions, toes pointed (0 = foot at a right angle). */
export const leg = (thigh, shin, point = 0, more) => ({ on: 'free', thigh, shin, point, ...more });
/** An arm by the directions of its two halves. */
export const arm = (up, low, palm = [-1, 0, 0], curl = 0.3, more) => ({ on: 'bend', up, low, palm, curl, ...more });
/** A straight arm in one direction. */
export const reach = (at, palm = [-1, 0, 0], curl = 0.25, more) => ({ on: 'free', at, straight: 0.985, palm, elbow: [0.3, -0.5, -0.8], curl, ...more });
/** A hand flat on the floor, fingers ahead, turned in or out by `turn` degrees. */
export const flat = (x, z, turn = 0, more) => ({ at: [x, 0.029, z], fingers: [S(turn), 0, C(turn)], palm: [0, -1, 0], elbow: [0.65, 0.1, -0.75], curl: 0.14, ...more });

/* Standing */
export const SHOULDER_WIDTH = plant(0.15, -0.03, 8), HIP_WIDTH = plant(0.12, -0.03, 6);
export const stand = { at: [0, -0.014, 0], turn: [0, 0, 0] };
export const sides = reach([0.17, -1, 0.04], [-1, 0, 0.1], 0.35);   // arms hanging

/** Ankle above and ahead of the ball of the foot, with the heel lifted. */
const ankle = (heel) => [0.077 * C(heel) + 0.1125 * S(heel) + 0.039, 0.077 * S(heel) - 0.1125 * C(heel)];
/**
 * Straight from shoulders to feet, face down, hands under him at z = 0 (plank, push-up).
 * high: height of the shoulder joints · ahead: how far they are ahead of the hands · bend: hips above the line (degrees)
 */
export function prone(high, { ahead = 0, bend = 0, heel = 78, wide = 0.13, knees = false } = {}) {
  const [ay, az] = knees ? [0.055, 0] : ankle(heel), below = knees ? 0.45 : 0.87; let a = 75;
  for (let i = 0; i < 30; i++) { const f = 0.43 * C(a - bend) + 0.049 * S(a - bend) + below * C(a + bend) - (high - ay); a += f / 1.3 / RAD; }
  const up = a - bend, low = a + bend, y = high - 0.43 * C(up) - 0.049 * S(up), z = ahead - 0.43 * S(up) + 0.049 * C(up);
  return { hips: { at: [0, y - 0.987, z - 0.019], turn: [up, 0, 0] }, z: z - below * S(low), footZ: z - below * S(low) - az - 0.1125, feet: plant(wide, z - below * S(low) - az - 0.1125, 0, heel) };
}

export const akimbo = { on: 'pelvis', at: [0.2, 0.115, 0.02], fingers: [-0.35, -0.55, 0.75], palm: [-1, 0, -0.35], elbow: [1, 0.1, -0.7], curl: 0.35 };   // hands on the hips

export const guard = { on: 'chest', at: [0.075, 0, 0.28], fingers: [-0.35, 0.85, 0.3], palm: [-1, -0.3, -0.1], elbow: [0.5, -1, 0], curl: 0.95 };   // loose fists in front of the chest
export const lying = leg(D(90, 4), D(90, 4), 35);   // on his back, legs straight along the floor
export const down = reach(D(84, 14), [0, -1, 0], 0.16);   // on his back, arms along his sides

/* Lunges: how deep, with the back knee just off the floor, and where the feet are from the hips */
export const LUNGE = { deep: -0.445, front: 0.40, back: -0.55, heel: 55 };

/* Kettlebells: held by the horns against the chest, and lying on the back of the left forearm */
export const goblet = { on: 'chest', at: [0.064, 0, 0.25], fingers: [-0.1, 0.45, 0.9], palm: [-1, 0, -0.1], elbow: [0.55, -1, 0], curl: 1, wrist: 24 };
export const racked = { on: 'chest', at: [0.095, 0.035, 0.185], fingers: [-0.22, 0.97, 0.05], palm: [-0.96, -0.22, -0.15], elbow: [0.25, -1, -0.1], curl: 1, wrist: 12 };

/**
 * Walking on the spot, the floor moving under him: one stride of each leg.
 * `arms(swing)`: the hands, for swing from -1 (left foot ahead) to 1 (right foot ahead).
 */
export function gait(arms) {
  // where a foot is in its stride: when, how far ahead, how high, heel lifted
  const path = [[0, 0.3, 0, 0], [0.125, 0.17, 0, 0], [0.25, 0.03, 0, 0], [0.375, -0.11, 0, 6], [0.5, -0.25, 0, 30], [0.625, -0.27, 0.05, 56], [0.75, -0.02, 0.1, 34], [0.875, 0.24, 0.055, 4]];
  const foot = (i) => { const [, z, y, heel] = path[i % 8]; return { ...plant(0.1, z, 5, heel), at: [0.1, y, z] }; };
  return path.map(([t], i) => [t, { hips: { at: [0.018 * S(360 * t), -0.036 - 0.012 * C(720 * t), 0], turn: [2, -5 * C(360 * t), 0] }, back: [0, 5 * C(360 * t), 0], head: [0, 0, 0], footL: foot(i), footR: foot(i + 4), ...arms(-C(360 * t)) }]);
}

/* On hands and knees: knees under the hips, hands under the shoulders */
const KNEE = 0.058, THIGH = 0.43;
/** Hips over knees that stay where they are: x to his left, z ahead → hips.at. */
export const over = (x, z, kneeZ = -0.2, kneeX = 0.12) => { const dz = z - kneeZ, dx = Math.max(Math.abs(x), 0); return [x, KNEE + Math.sqrt(THIGH ** 2 - dz ** 2 - dx ** 2) + 0.02 - 0.987, z - 0.019]; };
export const kneel = (x = 0.12, z = -0.2, shin = D(-90), point = 78, more) => ({ on: 'knee', at: [x, KNEE, z], shin, point, ...more });
export const fours = { hips: { at: over(0, -0.2), turn: [92, 0, 0] }, hands: flat(0.19, 0.31), feet: kneel(), head: [-8, 0, 0] };

/* Cameras: turn (0 faces us, 90 his right side is nearest... negative shows his left), height */
export const front = { turn: 30, up: 6 }, side = { turn: -62, up: 9 }, floor = { turn: -58, up: 16 };
