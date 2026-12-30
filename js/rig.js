// Pose solver for the workout figure. A pose says where the hips, feet and hands are and how the
// back bends; this works out every joint. Knees and elbows are solved from the feet and hands, so
// planted feet never slide and hands stay on the weight.
//
// Units: metres, Y up, the man faces +Z, his left is +X. Angles are in degrees.
// Rotations are quaternions [x, y, z, w], each measured from the rest pose.

const RAD = Math.PI / 180;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => mul(a, 1 / (len(a) || 1));
const across = (v, axis) => sub(v, mul(axis, dot(v, axis)));   // the part of v at right angles to axis

export const qMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qInv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const turn = (axis, deg) => { const h = deg * RAD / 2, s = Math.sin(h); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(h)]; };
export const rotate = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
/** pitch: lean forward · yaw: turn to his left · roll: tip to his right */
export const euler = ([pitch = 0, yaw = 0, roll = 0] = []) => qMul(turn([0, 1, 0], yaw), qMul(turn([1, 0, 0], pitch), turn([0, 0, 1], -roll)));

function fromAxes(x, y, z) {   // quaternion of the matrix with these columns
  const t = x[0] + y[1] + z[2]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  return q;
}
/** The rotation that takes direction a0 to a1, with b0 ending up as close to b1 as it can. */
function aim(a0, b0, a1, b1) {
  const f = (a, b) => { const x = unit(a), y = unit(across(b, x)); return fromAxes(x, y, cross(x, y)); };
  return qMul(f(a1, b1), qInv(f(a0, b0)));
}

/** Middle joint of a two-bone limb from `a` to `t`, bending toward `pole`. */
function bend(a, t, l1, l2, pole) {
  let d = sub(t, a), L = len(d); const max = (l1 + l2) * 0.9995;
  if (L > max) { d = mul(d, max / L); L = max; }
  const dir = unit(d), p = unit(across(pole, dir)), x = (L * L + l1 * l1 - l2 * l2) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return { mid: add(a, add(mul(dir, x), mul(p, y))), end: add(a, d), hinge: cross(p, dir) };
}

export function makeRig(J, BONES) {
  const id = [0, 0, 0, 1];
  const hands = {}, legs = {};
  for (const s of ['L', 'R']) {
    const wr = J[`hand${s}`], f = unit(sub(J[`f31${s}`], wr));
    const n = unit(across(sub(J[`f34${s}`], J[`f31${s}`]), f));                       // fingers curl toward the palm
    const up = sub(J[`fore${s}`], J[`arm${s}`]), low = sub(wr, J[`fore${s}`]);
    hands[s] = {
      f, n, up, low, l1: len(up), l2: len(low), hinge: unit(cross(up, [0, 0, 1])),       // elbows bend forward
      grip: add(mul(sub(J[`f31${s}`], wr), 0.86), mul(n, 0.034)),                     // where a bar sits in the hand
    };
    const th = sub(J[`shin${s}`], J[`thigh${s}`]), sh = sub(J[`foot${s}`], J[`shin${s}`]);
    legs[s] = { th, sh, l1: len(th), l2: len(sh), ball: sub(J[`toe${s}`], J[`foot${s}`]) };
  }

  const EASE = 0.012;   // metres over which the hips slow down near a straight leg
  const footing = (s, pose) => {
    const sg = s === 'L' ? 1 : -1, f = pose[`foot${s}`] || pose.feet, ball = legs[s].ball;
    const yaw = turn([0, 1, 0], (f.out || 0) * sg), qf = qMul(yaw, turn([1, 0, 0], f.heel || 0)), flat = [f.at[0] * sg, (f.at[1] || 0) + J[`foot${s}`][1], f.at[2]];
    return { yaw, qf, ankle: sub(add(flat, rotate(yaw, ball)), rotate(qf, ball)) };   // the heel lifts around the ball of the foot
  };

  /** pose → { bone: { q, p } } plus the grip point and rotation of each hand */
  return function solve(pose) {
    const B = {}, put = (b, q, p) => { B[b] = { q, p }; return B[b]; };
    const child = (b, parent, q) => put(b, q, add(B[parent].p, rotate(B[parent].q, sub(J[b], J[parent]))));
    const local = (b, parent, e, k = 1) => child(b, parent, qMul(B[parent].q, euler(e.map((v) => (v || 0) * k))));

    // Trunk: the bend is shared between three joints; the head can hold its own angle to the floor
    const at = add(J.pelvis, pose.hips.at), lean = euler(pose.hips.turn), step = { L: footing('L', pose), R: footing('R', pose) };
    if (pose.stands) for (const s of ['L', 'R']) {   // recorded hips can rise past what his legs reach: ease off before the knee locks
      const L = legs[s], h = add(at, rotate(lean, sub(J[`thigh${s}`], J.pelvis))), a = step[s].ankle, full = (L.l1 + L.l2) * 0.993;
      const most = a[1] + Math.sqrt(Math.max(0, full * full - (h[0] - a[0]) ** 2 - (h[2] - a[2]) ** 2)); at[1] -= EASE * Math.log1p(Math.exp((h[1] - most) / EASE));
    }
    put('pelvis', lean, at);
    const back = [0, 1, 2].map((i) => pose.back?.[i] || 0);
    local('spine1', 'pelvis', back, 0.3); local('spine2', 'spine1', back, 0.35); local('chest', 'spine2', back, 0.35);
    const look = [0, 1, 2].map((i) => pose.head?.[i] || 0);
    local('neck', 'chest', look, 0.45); local('head', 'neck', look, 0.55);

    const chest = B.chest, held = {};
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, H = hands[s], h = pose[`hand${s}`] || {};
      const flip = (v) => [v[0] * sg, v[1], v[2]];                                    // poses are written for the left side
      // `at` is measured from the chest and leans with it; or from the shoulder, or the point between
      // both shoulders, staying level (arms that hang or reach); or else from the floor
      const world = (v) => (h.on === 'chest' ? rotate(chest.q, v) : v), joint = (k) => add(chest.p, rotate(chest.q, sub(J[k], J.chest)));
      const origin = h.on === 'chest' ? chest.p : h.on === 'shoulder' ? joint(`arm${s}`) : h.on === 'shoulders' ? mul(add(joint('armL'), joint('armR')), 0.5) : [0, 0, 0];
      // A `free` arm swings from the shoulder at a set length (`at` is its direction), and its hand carries on in line with the forearm
      const free = h.on === 'free', far = (H.l1 + H.l2) * (h.straight ?? 0.985);
      let F = unit(world(flip(h.fingers || [0, -1, 0]))); const N = unit(world(flip(h.palm || [-1, 0, 0])));
      let qh = aim(H.f, H.n, F, N); const grip = add(origin, world(flip(h.at || [0.26, -0.55, 0.05])));
      let wrist = sub(grip, rotate(qh, H.grip)); const pole = world(flip(h.elbow || [0.35, -0.6, -0.8]));
      // Shoulder blade: rides up and forward as the arm lifts and reaches
      let arm; let qc = chest.q;
      for (let pass = 0; pass < (h.wrist == null ? 2 : 6); pass++) {
        child(`clav${s}`, 'chest', qc);
        const sh = add(B[`clav${s}`].p, rotate(qc, sub(J[`arm${s}`], J[`clav${s}`])));
        arm = bend(sh, free ? add(sh, mul(unit(flip(h.at)), far)) : wrist, H.l1, H.l2, pole); arm.from = sh;
        const d = rotate(qInv(chest.q), unit(sub(arm.mid, sh))), lift = Math.max(0, d[1] + 0.35) * 24, reach = Math.max(-0.4, d[2]) * 12;
        qc = qMul(chest.q, qMul(turn([0, 1, 0], -reach * sg), turn([0, 0, 1], lift * sg)));
        if (h.wrist != null) {   // `wrist`: the most it may bend (degrees); past that the hand follows the forearm, the grip stays put
          const low = unit(sub(arm.end, arm.mid)), want = unit(world(flip(h.fingers || [0, -1, 0]))), side = unit(across(want, low)), a = Math.min(h.wrist * RAD, Math.acos(Math.min(1, Math.max(-1, dot(want, low)))));
          F = add(mul(low, Math.cos(a)), mul(side, Math.sin(a))); qh = aim(H.f, H.n, F, N); wrist = sub(grip, rotate(qh, H.grip));
        }
      }
      const up = sub(arm.mid, arm.from), low = sub(arm.end, arm.mid);
      if (free) { F = unit(low); qh = aim(H.f, H.n, F, N); }
      const qa = aim(H.up, H.hinge, up, arm.hinge), qf = aim(H.low, H.hinge, low, arm.hinge);
      put(`arm${s}`, qa, arm.from); put(`fore${s}`, qf, arm.mid);
      // Turning the hand over twists the lower half of the forearm half as much
      const rel = qMul(qInv(qf), qh), ax = unit(H.low), tw = dot([rel[0], rel[1], rel[2]], ax), half = Math.atan2(tw, rel[3]);
      const wrapped = Math.abs(half) > Math.PI / 2 ? half - Math.sign(half) * Math.PI : half;
      child(`twist${s}`, `fore${s}`, qMul(qf, [ax[0] * Math.sin(wrapped / 2), ax[1] * Math.sin(wrapped / 2), ax[2] * Math.sin(wrapped / 2), Math.cos(wrapped / 2)]));
      put(`hand${s}`, qh, arm.end);
      held[s] = { p: add(arm.end, rotate(qh, H.grip)), q: qh, f: F, n: N };
      const c = h.curl ?? 0.35, bendAxis = unit(cross(H.f, H.n));
      for (let i = 1; i <= 5; i++) {
        for (let j = 1; j <= 3; j++) {
          const a = i === 1 ? [18, 34, 40][j - 1] * c : [62, 78, 46][j - 1] * (c - 0.12);
          let q = qMul(B[j === 1 ? `hand${s}` : `f${i}${j - 1}${s}`].q, turn(bendAxis, a));
          if (i === 1 && j === 1) q = qMul(q, turn(H.f, 34 * c * sg));                 // the thumb swings across the palm
          child(`f${i}${j}${s}`, j === 1 ? `hand${s}` : `f${i}${j - 1}${s}`, q);
        }
      }
    }

    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, L = legs[s], f = pose[`foot${s}`] || pose.feet;
      const { yaw, qf, ankle } = step[s];
      const hip = add(B.pelvis.p, rotate(B.pelvis.q, sub(J[`thigh${s}`], J.pelvis)));
      const knee = f.knee ? [f.knee[0] * sg, f.knee[1], f.knee[2]] : rotate(yaw, [0, 0, 1]);
      const g = bend(hip, ankle, L.l1, L.l2, knee), up = sub(g.mid, hip), low = sub(g.end, g.mid);
      put(`thigh${s}`, aim(L.th, [1, 0, 0], up, g.hinge), hip); put(`shin${s}`, aim(L.sh, [1, 0, 0], low, g.hinge), g.mid);
      put(`foot${s}`, qf, g.end); child(`toe${s}`, `foot${s}`, f.heel ? yaw : qf);
    }
    for (const b of BONES) if (!B[b]) put(b, id, J[b]);
    return { bones: B, held };
  };
}

/* ---------- Motion between frames ---------- */

/** Every number in a pose, as a flat list of paths. */
function paths(o, at = []) { return typeof o === 'number' ? [at] : o && typeof o === 'object' ? Object.keys(o).flatMap((k) => paths(o[k], [...at, k])) : []; }
const get = (o, path) => path.reduce((v, k) => v?.[k], o);
const clone = (o) => (Array.isArray(o) ? o.map(clone) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, clone(v)])) : o);

/**
 * One smooth, looping movement through a list of frames [{ at, pose }] sorted by `at` (0–1).
 * He glides through the frames in between and only comes to rest where a value turns around or
 * holds (a monotone cubic, so nothing overshoots). Returns phase → pose; the pose is reused.
 */
export function flow(frames) {
  const n = frames.length, t = frames.map((f) => f.at), pose = clone(frames[0].pose);
  const gap = t.map((v, i) => (i < n - 1 ? t[i + 1] - v : t[0] + 1 - v));
  const tracks = paths(pose).map((path) => {
    const y = frames.map((f) => get(f.pose, path) ?? get(pose, path)), slope = y.map((v, i) => (y[(i + 1) % n] - v) / gap[i]);
    const speed = y.map((_, i) => { const p = (i + n - 1) % n, a = slope[p], b = slope[i]; if (a * b <= 0) return 0; const u = 2 * gap[i] + gap[p], w = gap[i] + 2 * gap[p]; return (u + w) / (u / a + w / b); });
    return { into: get(pose, path.slice(0, -1)), key: path[path.length - 1], y, speed, still: y.every((v) => v === y[0]) };
  }).filter((k) => !k.still);
  return (phase) => {
    const p = ((phase % 1) + 1) % 1; let i = n - 1; for (let k = 0; k < n; k++) if (t[k] <= p) i = k;
    const h = gap[i], x = Math.min(1, ((p - t[i] + 1) % 1) / h), x2 = x * x, x3 = x2 * x, j = (i + 1) % n;
    for (const k of tracks) k.into[k.key] = k.y[i] * (2 * x3 - 3 * x2 + 1) + k.speed[i] * h * (x3 - 2 * x2 + x) + k.y[j] * (3 * x2 - 2 * x3) + k.speed[j] * h * (x3 - x2);
    return pose;
  };
}

/**
 * Movement recorded from a person (js/motions.js) → phase → pose. `hold` is what the exercise adds:
 * hands, feet and where he stands. The recorded reps take turns, so 0.5 and 1.5 differ a little.
 *   arms    instead of fixed hands: how low he is (0 standing, 1 at the bottom) → { handL, handR }
 *   shape   share of the recorded { depth, lean, back } this exercise uses (back: how far the hips sit back)
 */
export function recorded({ reps }, hold) {
  const n = reps[0].length, r = reps.length, sample = (i) => { const k = ((i % (n * r)) + n * r) % (n * r); return reps[Math.floor(k / n)][k % n]; };
  const { stand = [0, 0, 0], feet, arms, shape = {}, ...hands } = hold, { depth = 1, lean = 1, back = 1 } = shape, lowest = -Math.min(...reps.flat().map((s) => s[1]));
  const foot = (knee) => ({ ...feet, knee: [Math.sin((feet.out + knee) * RAD), 0, Math.cos((feet.out + knee) * RAD)] });
  return (phase) => {
    const f = phase * n, i = Math.floor(f), t = f - i, [a, b, c, d] = [sample(i - 1), sample(i), sample(i + 1), sample(i + 2)];
    const v = b.map((_, k) => b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k]))));   // smooth between samples
    const deg = (at, k = 1) => [v[at] / 10 * k, v[at + 1] / 10, v[at + 2] / 10], low = Math.min(1, Math.max(0, -v[1] / lowest));
    return { ...hands, ...arms?.(low), stands: true, hips: { at: [stand[0] + v[0] / 1000, stand[1] + v[1] / 1000 * depth, stand[2] + v[2] / 1000 * back], turn: deg(3, lean) }, back: deg(6, lean), head: deg(9, lean), footL: foot(v[12] / 10), footR: foot(v[13] / 10) };
  };
}

/**
 * What keeps him from looking like a machine: he sways a little, breathes in on the way down and out
 * on the way up, and no two reps are quite the same depth or speed. `reps` counts reps, fractions
 * included; `sec` is how long one takes; `calm` (0–1) turns it down for holds.
 */
export function alive(pose, reps, sec = 3, calm = 0) {
  const k = 1 - calm * 0.6, t = reps * sec * Math.PI * 2, n = Math.floor(reps), odd = (a) => Math.sin(n * 12.9898 + a) * 0.5 + Math.sin(n * 4.1414 + a * 3) * 0.5;
  const w1 = Math.sin(t * 0.21) * 0.6 + Math.sin(t * 0.37 + 1.3) * 0.4, w2 = Math.sin(t * 0.17 + 2.1) * 0.6 + Math.sin(t * 0.43) * 0.4, breath = Math.sin(t / Math.max(sec, 3));
  const { at, turn: tn } = pose.hips, deep = 1 + 0.022 * odd(1) * k, plus = (v = [0, 0, 0], a, b, c) => [(v[0] || 0) + a, (v[1] || 0) + b, (v[2] || 0) + c];
  return { ...pose,
    hips: { at: [at[0] + w1 * 0.007 * k, at[1] * deep, at[2] * (1 + 0.04 * odd(2) * k) + w2 * 0.004 * k], turn: plus(tn, w2 * 0.5 * k, w2 * 0.9 * k, -w1 * 0.7 * k) },
    back: plus(pose.back, -breath * 1.3 * k, -w2 * 0.8 * k, w1 * 0.9 * k), head: plus(pose.head, breath * 0.9 * k - w2 * 0.6 * k, w1 * 1.4 * k, -w1 * 0.4 * k) };
}
