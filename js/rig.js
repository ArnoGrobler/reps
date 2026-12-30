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
/** pitch: lean forward · yaw: turn to his left · roll: tip to his left · twist: turn to his left about his own length (lying down) */
export const euler = ([pitch = 0, yaw = 0, roll = 0, twist = 0] = []) => { const q = qMul(turn([0, 1, 0], yaw), qMul(turn([1, 0, 0], pitch), turn([0, 0, 1], -roll))); return twist ? qMul(q, turn([0, 1, 0], twist)) : q; };

/** Halfway (t: 0–1) from one rotation to another, the short way round. */
export function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = Math.min(1, d * s);
  const w = Math.acos(d), n = Math.sin(w), [u, v] = n < 1e-4 ? [1 - t, t] : [Math.sin((1 - t) * w) / n, Math.sin(t * w) / n], q = a.map((x, i) => x * u + b[i] * v * s), l = Math.hypot(...q);
  return q.map((x) => x / l);
}
/** The shortest turn from direction a to direction b. */
const between = (a, b) => { const c = cross(a, b), l = len(c); return l < 1e-6 ? [0, 0, 0, 1] : turn(mul(c, 1 / l), Math.atan2(l, dot(a, b)) / RAD); };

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

const THUMB = [0.476, -0.704, 0.528];   // how the thumb's own joints bend

export function makeRig(J, BONES) {
  const id = [0, 0, 0, 1];
  const hands = {}, legs = {};
  for (const s of ['L', 'R']) {
    const wr = J[`hand${s}`], f = unit(sub(J[`f31${s}`], wr));
    const n = unit(across(sub(J[`f34${s}`], J[`f31${s}`]), f));                       // fingers curl toward the palm
    const up = sub(J[`fore${s}`], J[`arm${s}`]), low = sub(wr, J[`fore${s}`]), side = cross(f, n), way = s === 'L' ? 1 : -1;
    const about = ([x, y, z]) => add(mul(add(mul(f, x), mul(n, y)), way), mul(side, z));   // an axis in the hand's own directions, mirrored for the other hand
    hands[s] = {
      fist: [[...about([0.4767, 0.1242, 0.0906]), 0.8655], turn(about(THUMB), 26), turn(about(THUMB), 22)],   // the thumb closed over the fingers
      f, n, up, low, l1: len(up), l2: len(low), hinge: unit(cross(up, [0, 0, 1])),       // elbows bend forward
      grip: add(mul(sub(J[`f31${s}`], wr), 0.86), mul(n, 0.034)),                     // where a bar sits in the hand
    };
    const th = sub(J[`shin${s}`], J[`thigh${s}`]), sh = sub(J[`foot${s}`], J[`shin${s}`]);
    legs[s] = { th, sh, l1: len(th), l2: len(sh), ball: sub(J[`toe${s}`], J[`foot${s}`]) };
  }

  const EASE = 0.012;   // metres over which the hips slow down near a straight leg
  const footing = (s, f) => {
    const sg = s === 'L' ? 1 : -1, ball = legs[s].ball;
    const yaw = turn([0, 1, 0], (f.out || 0) * sg), qf = qMul(yaw, turn([1, 0, 0], f.heel || 0)), flat = [f.at[0] * sg, (f.at[1] || 0) + J[`foot${s}`][1], f.at[2]];
    return { yaw, qf, ankle: sub(add(flat, rotate(yaw, ball)), rotate(qf, ball)) };   // the heel lifts around the ball of the foot
  };

  /**
   * pose → { bone: { q, p } } plus the grip point and rotation of each hand. A pose has
   *   hips   { at: metres from standing, turn } · back, head: bends
   *   pin    { by, at } instead of hips.at: this joint (or `shoulders`, the point between them) is at this spot; the hips follow
   *   sink   metres to lower everything that is not planted (worked out by settle)
   *   feet   planted { at, out, heel, knee }: on the floor, the heel lifting around the ball of the foot
   *          { on: 'free', thigh, shin, point }: directions of the thigh and the shin; point: toes down (degrees) from a right angle
   *          { on: 'knee', at, shin, point }: kneeling, the knee at a spot
   *          { on: 'spot' or a bone, at, point or toes and sole }: the ankle at a spot, or resting on another part of him
   *   hands  see `arm` below; `on` can also name a bone (measured as if he were standing)
   * A limb or pin can also be { mix: [a, b], t }: on its way from one kind to another.
   */
  return function solve(pose) {
    const B = {}, put = (b, q, p) => { B[b] = { q, p }; return B[b]; };
    const child = (b, parent, q) => put(b, q, add(B[parent].p, rotate(B[parent].q, sub(J[b], J[parent]))));
    const local = (b, parent, e, k = 1) => child(b, parent, qMul(B[parent].q, euler(e.map((v) => (v || 0) * k))));
    const footOf = (s) => pose[`foot${s}`] || pose.feet, handOf = (s) => pose[`hand${s}`] || {}, sign = (s) => (s === 'L' ? 1 : -1);
    const joint = (k) => add(B.chest.p, rotate(B.chest.q, sub(J[k], J.chest)));
    const planted = (f) => !f.on && !f.mix;

    // Trunk: the bend is shared between three joints; the head can hold its own angle to the floor
    const lean = euler(pose.hips.turn), trunk = (at) => {
      put('pelvis', lean, at);
      const back = [0, 1, 2].map((i) => pose.back?.[i] || 0);
      local('spine1', 'pelvis', back, 0.3); local('spine2', 'spine1', back, 0.35); local('chest', 'spine2', back, 0.35);
      const look = [0, 1, 2].map((i) => pose.head?.[i] || 0);
      local('neck', 'chest', look, 0.45); local('head', 'neck', look, 0.55);
    };
    const root = (pin) => {
      if (pin?.mix) { const [a, b] = pin.mix.map(root); return add(mul(a, 1 - pin.t), mul(b, pin.t)); }
      if (!pin?.by) return add(J.pelvis, pose.hips.at || [0, 0, 0]);
      trunk([0, 0, 0]); let p = pin.by === 'shoulders' ? mul(add(joint('armL'), joint('armR')), 0.5) : B[pin.by]?.p;
      if (!p) { const s = pin.by.slice(-1); legOf(s, footOf(s)).forEach((q, i) => { B[[`thigh${s}`, `shin${s}`, `foot${s}`][i]] = { q }; }); p = add(rotate(lean, sub(J[`thigh${s}`], J.pelvis)), rotate(B[`thigh${s}`].q, legs[s].th)); if (pin.by.startsWith('foot')) p = add(p, rotate(B[`shin${s}`].q, legs[s].sh)); }
      return sub(pin.at, p);
    };
    /** Rotations of thigh, shin, foot and toes. */
    const legOf = (s, f) => {
      if (f.mix) return blend(lean, legOf(s, f.mix[0]), legOf(s, f.mix[1]), f.t);
      const sg = sign(s), L = legs[s], hip = add(B.pelvis.p, rotate(lean, sub(J[`thigh${s}`], J.pelvis))), base = f.of ? B[f.of].q : id;
      const dir = (v) => unit(rotate(base, [v[0] * sg, v[1], v[2]]));
      let g, foot = null;
      const kneecap = (line) => (f.knee ? dir(f.knee) : rotate(between(rotate(lean, [0, -1, 0]), line), rotate(lean, [0, 0, 1])));   // straight ahead of the hip joint, however far the leg is lifted
      if (planted(f)) {
        const { yaw, qf, ankle } = footing(s, f), k = f.knee ? [f.knee[0] * sg, f.knee[1], f.knee[2]] : rotate(yaw, [0, 0, 1]);
        g = bend(hip, ankle, L.l1, L.l2, k); foot = [qf, f.heel ? yaw : qf];
      } else if (f.on === 'free') {
        const mid = add(hip, mul(dir(f.thigh), L.l1)), end = add(mid, mul(dir(f.shin), L.l2)), line = unit(sub(end, hip)), p = unit(across(add(sub(mid, hip), mul(kneecap(line), 0.03)), line));
        g = { mid, end, hinge: cross(p, line) };
      } else if (f.on === 'knee') {   // kneeling: the knee stays at a spot
        const mid = add(hip, mul(unit(sub([f.at[0] * sg, f.at[1], f.at[2]], hip)), L.l1)), end = add(mid, mul(dir(f.shin), L.l2)), line = unit(sub(end, hip));
        g = { mid, end, hinge: cross(unit(across(add(sub(mid, hip), mul(kneecap(line), 0.03)), line)), line) };
      } else {
        const o = B[f.on], end = o ? add(o.p, rotate(o.q, [f.at[0] * sg, f.at[1], f.at[2]])) : [f.at[0] * sg, f.at[1], f.at[2]];
        g = bend(hip, end, L.l1, L.l2, kneecap(unit(sub(end, hip))));
      }
      const up = sub(g.mid, hip), low = sub(g.end, g.mid), qs = aim(L.sh, [1, 0, 0], low, g.hinge);
      if (!foot) { const q = f.toes ? aim([0, 0, 1], [0, -1, 0], dir(f.toes), dir(f.sole)) : qMul(qs, turn([1, 0, 0], f.point || 0)); foot = [q, qMul(q, turn([1, 0, 0], -(f.curl || 0)))]; }
      return [aim(L.th, [1, 0, 0], up, g.hinge), qs, ...foot];
    };
    /** The same chain of joints, `t` of the way from a to b, each joint turning about its parent. */
    const blend = (base, a, b, t) => { const out = []; a.forEach((q, i) => { const pa = i ? a[i - 1] : base, pb = i ? b[i - 1] : base; out.push(qMul(i ? out[i - 1] : base, slerp(qMul(qInv(pa), q), qMul(qInv(pb), b[i]), t))); }); return out; };
    const setLeg = (s) => {
      const [t, k, f, toe] = legOf(s, footOf(s)), L = legs[s], hip = add(B.pelvis.p, rotate(lean, sub(J[`thigh${s}`], J.pelvis))), knee = add(hip, rotate(t, L.th));
      put(`thigh${s}`, t, hip); put(`shin${s}`, k, knee); put(`foot${s}`, f, add(knee, rotate(k, L.sh))); child(`toe${s}`, `foot${s}`, toe);
    };

    const at = root(pose.pin); at[1] -= pose.sink || 0;
    if (pose.stands) for (const s of ['L', 'R']) {   // recorded hips can rise past what his legs reach: ease off before the knee locks
      const L = legs[s], h = add(at, rotate(lean, sub(J[`thigh${s}`], J.pelvis))), a = footing(s, footOf(s)).ankle, full = (L.l1 + L.l2) * 0.993;
      const most = a[1] + Math.sqrt(Math.max(0, full * full - (h[0] - a[0]) ** 2 - (h[2] - a[2]) ** 2)); at[1] -= EASE * Math.log1p(Math.exp((h[1] - most) / EASE));
    }
    trunk(at);
    const names = (spec, bone) => (spec?.mix ? spec.mix.some((m) => names(m, bone)) : spec?.on === bone);
    const order = (of, bones) => (bones.some((b) => names(of('L'), `${b}R`)) ? ['R', 'L'] : ['L', 'R']);   // a limb that rests on the other one comes second
    for (const s of order(footOf, ['thigh', 'shin', 'foot'])) setLeg(s);

    /**
     * Rotations of shoulder blade, upper arm, forearm and hand. `at` is where a bar would sit in the hand, measured
     *   on: 'chest'       from the chest, leaning with it (or any other bone by name)
     *   on: 'shoulder', 'shoulders'   from the shoulder, or the point between both, staying level (arms that hang or reach)
     *   nothing           from the floor
     *   on: 'free'        instead: the arm hangs or swings in the direction `at`, `straight` (0–1) of its length
     *   on: 'bend'        instead: directions of the upper arm (`up`) and forearm (`low`), and of the hand if not in line; of: a bone they lean with
     */
    const chest = B.chest, held = {};
    const armOf = (s, h) => {
      if (h.mix) return blend(chest.q, armOf(s, h.mix[0]), armOf(s, h.mix[1]), h.t);
      const sg = sign(s), H = hands[s], flip = (v) => [v[0] * sg, v[1], v[2]], part = B[h.on];   // poses are written for the left side
      const base = part ? part.q : h.of ? B[h.of].q : id, world = (v) => rotate(base, v), dir = (v) => unit(world(flip(v)));
      const origin = part ? part.p : h.on === 'shoulder' ? joint(`arm${s}`) : h.on === 'shoulders' ? mul(add(joint('armL'), joint('armR')), 0.5) : [0, 0, 0];
      const free = h.on === 'free', bent = h.on === 'bend', far = (H.l1 + H.l2) * (h.straight ?? 0.985), pole = world(flip(h.elbow || [0.35, -0.6, -0.8]));
      let F = dir(h.fingers || [0, -1, 0]); const N = dir(h.palm || [-1, 0, 0]);
      let qh = aim(H.f, H.n, F, N); const grip = add(origin, world(flip(h.at || [0.26, -0.55, 0.05])));
      let wrist = sub(grip, rotate(qh, H.grip));
      // Shoulder blade: rides up and forward as the arm lifts and reaches
      let arm; let qc = chest.q; const collar = add(chest.p, rotate(chest.q, sub(J[`clav${s}`], J.chest)));
      for (let pass = 0; pass < (h.wrist == null ? 2 : 6); pass++) {
        const sh = add(collar, rotate(qc, sub(J[`arm${s}`], J[`clav${s}`])));
        if (bent) { const mid = add(sh, mul(dir(h.up), H.l1)), end = add(mid, mul(dir(h.low), H.l2)), line = unit(sub(end, sh)), p = unit(across(add(sub(mid, sh), mul(unit(pole), 0.02)), line)); arm = { mid, end, hinge: cross(p, line) }; }
        else arm = bend(sh, free ? add(sh, mul(dir(h.at), far)) : wrist, H.l1, H.l2, pole);
        arm.from = sh;
        const d = rotate(qInv(chest.q), unit(sub(arm.mid, sh))), lift = Math.max(0, d[1] + 0.35) * 24, reach = Math.max(-0.4, d[2]) * 12;
        qc = qMul(chest.q, qMul(turn([0, 1, 0], -reach * sg), turn([0, 0, 1], lift * sg)));
        if (h.wrist != null) {   // `wrist`: the most it may bend (degrees); past that the hand follows the forearm, the grip stays put
          const low = unit(sub(arm.end, arm.mid)), want = dir(h.fingers || [0, -1, 0]), side = unit(across(want, low)), a = Math.min(h.wrist * RAD, Math.acos(Math.min(1, Math.max(-1, dot(want, low)))));
          F = add(mul(low, Math.cos(a)), mul(side, Math.sin(a))); qh = aim(H.f, H.n, F, N); wrist = sub(grip, rotate(qh, H.grip));
        }
      }
      const up = sub(arm.mid, arm.from), low = sub(arm.end, arm.mid);
      if (free || (bent && !h.fingers)) qh = aim(H.f, H.n, unit(low), N);
      return [qc, aim(H.up, H.hinge, up, arm.hinge), aim(H.low, H.hinge, low, arm.hinge), qh];
    };
    const curlOf = (h) => (h.mix ? curlOf(h.mix[0]) * (1 - h.t) + curlOf(h.mix[1]) * h.t : h.curl ?? 0.35);
    for (const s of order(handOf, ['arm', 'fore', 'hand'])) {
      const sg = sign(s), H = hands[s], h = handOf(s), [qc, qa, qf, qh] = armOf(s, h);
      child(`clav${s}`, 'chest', qc);
      const from = add(B[`clav${s}`].p, rotate(qc, sub(J[`arm${s}`], J[`clav${s}`]))), mid = add(from, rotate(qa, H.up)), end = add(mid, rotate(qf, H.low));
      put(`arm${s}`, qa, from); put(`fore${s}`, qf, mid);
      // Turning the hand over twists the lower half of the forearm half as much
      const rel = qMul(qInv(qf), qh), ax = unit(H.low), tw = dot([rel[0], rel[1], rel[2]], ax), half = Math.atan2(tw, rel[3]);
      const wrapped = Math.abs(half) > Math.PI / 2 ? half - Math.sign(half) * Math.PI : half;
      child(`twist${s}`, `fore${s}`, qMul(qf, [ax[0] * Math.sin(wrapped / 2), ax[1] * Math.sin(wrapped / 2), ax[2] * Math.sin(wrapped / 2), Math.cos(wrapped / 2)]));
      put(`hand${s}`, qh, end);
      held[s] = { p: add(end, rotate(qh, H.grip)), q: qh, f: rotate(qh, H.f), n: rotate(qh, H.n) };
      const c = curlOf(h), bendAxis = unit(cross(H.f, H.n));
      for (let i = 1; i <= 5; i++) {
        for (let j = 1; j <= 3; j++) {
          const a = i === 1 ? [18, 34, 40][j - 1] * c : [62, 78, 46][j - 1] * (c - 0.12);
          let q = qMul(B[j === 1 ? `hand${s}` : `f${i}${j - 1}${s}`].q, turn(bendAxis, a));
          if (i === 1 && j === 1) q = qMul(q, turn(H.f, 34 * c * sg));                 // the thumb swings across the palm
          if (i === 1 && c > 0.5) { const base = B[j === 1 ? `hand${s}` : `f1${j - 1}${s}`].q; q = qMul(base, slerp(qMul(qInv(base), q), H.fist[j - 1], Math.min(1, (c - 0.5) / 0.4))); }
          child(`f${i}${j}${s}`, j === 1 ? `hand${s}` : `f${i}${j - 1}${s}`, q);
        }
      }
    }
    for (const b of BONES) if (!B[b]) put(b, id, J[b]);
    return { bones: B, held };
  };
}

/* ---------- Motion between frames ---------- */

const LIMBS = ['handL', 'handR', 'footL', 'footR', 'pin'];
const other = (name) => name.replace(/[LR]$/, (c) => (c === 'L' ? 'R' : 'L'));

/** A spec's numbers as one flat list, and its shape: which numbers there are, and every word in it. */
const flat = (o) => (typeof o === 'number' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(flat) : []);
const shape = (o) => (typeof o === 'number' ? '#' : o && typeof o === 'object' ? `{${Object.entries(o).map(([k, v]) => `${k}:${shape(v)}`)}}` : String(o));
const refill = (o, list) => { let i = 0; const go = (v) => (typeof v === 'number' ? list[i++] : Array.isArray(v) ? v.map(go) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, go(x)])) : v); return go(o); };

/** The same pose done with the other side. (Hands and feet are written side-neutral already.) */
export function mirrored(pose) {
  const spec = (v) => (v && typeof v === 'object' && v.on ? { ...v, on: other(v.on) } : v), out = {};
  for (const [k, v] of Object.entries(pose)) {
    if (k === 'hips') out.hips = { at: [-v.at[0], v.at[1], v.at[2]], turn: [v.turn[0], -v.turn[1], -v.turn[2], -v.turn[3]] };
    else if (k === 'back' || k === 'head') out[k] = [v[0], -v[1], -v[2]];
    else if (k === 'pin') out.pin = v.by ? { by: other(v.by), at: [-v.at[0], v.at[1], v.at[2]] } : v;
    else out[/[LR]$/.test(k) ? other(k) : k] = spec(v);
  }
  return out;
}

/** The different specs a movement uses for one kind of thing (hand, foot, hips…), in order: what `fit` numbers its corrections by. */
export const specsOf = (list, kind) => { const seen = new Map(); for (const { pose } of list) for (const k of kind === 'hand' || kind === 'foot' ? [`${kind}L`, `${kind}R`] : [kind]) if (pose[k]) { const s = JSON.stringify(pose[k]); if (!seen.has(s)) seen.set(s, pose[k]); } return seen; };

/**
 * Frames as written, [at, changes since the frame before], to whole poses. fit: small corrections that keep skin from
 * going into skin, { hand: [[…], …], back: … }: added to the numbers of each different spec, in order (moves/fit.js).
 */
export function fill(frames, fit = {}) {
  let pose = { hips: { at: [0, 0, 0], turn: [0, 0, 0, 0] }, back: [0, 0, 0], head: [0, 0, 0], pin: {}, lift: 0 };
  const list = frames.map(([at, { hands, feet, hips, ...rest }]) => {
    if (hips?.turn) hips = { ...hips, turn: [0, 1, 2, 3].map((i) => hips.turn[i] || 0) };
    pose = { ...pose, ...(hands ? { handL: hands, handR: hands } : {}), ...(feet ? { footL: feet, footR: feet } : {}), ...(hips ? { hips: { ...pose.hips, ...hips } } : {}), ...rest };
    return { at, pose };
  });
  for (const f of list) for (const k of Object.keys(pose)) f.pose[k] ??= pose[k];
  for (const [kind, all] of Object.entries(fit)) {
    const fixed = new Map([...specsOf(list, kind)].map(([s, spec], i) => [s, all[i]?.length ? refill(spec, flat(spec).map((v, c) => v + (all[i][c] || 0))) : spec]));
    for (const f of list) for (const k of kind === 'hand' || kind === 'foot' ? [`${kind}L`, `${kind}R`] : [kind]) if (f.pose[k]) f.pose = { ...f.pose, [k]: fixed.get(JSON.stringify(f.pose[k])) };
  }
  return list;
}

/**
 * One smooth, looping movement through the frames of a move. He glides through the frames in between and only comes
 * to rest where a value turns around or holds (a monotone cubic, so nothing overshoots). Where a hand or foot changes
 * from one kind of spec to another (planted, then free), its joints turn from the one to the other instead.
 * swap: the frames are one side; every second rep is the same with the other side. Returns phase → pose.
 */
export function flow(written, swap = false, fit) {
  let frames = fill(written, fit);
  if (swap) frames = [...frames, ...frames.map((f) => ({ at: f.at + 1, pose: mirrored(f.pose) }))];
  const span = swap ? 2 : 1, n = frames.length, t = frames.map((f) => f.at), gap = t.map((v, i) => (i < n - 1 ? t[i + 1] - v : t[0] + span - v)), prev = (i) => (i + n - 1) % n, next = (i) => (i + 1) % n;
  const keys = Object.keys(frames[0].pose).map((key) => {
    const specs = frames.map((f) => f.pose[key]), kind = specs.map(shape), same = specs.map((_, i) => kind[i] === kind[next(i)]), y = specs.map(flat);
    const speed = y.map((v, i) => v.map((_, c) => {
      if (!same[i] || !same[prev(i)]) return 0;
      const a = (v[c] - y[prev(i)][c]) / gap[prev(i)], b = (y[next(i)][c] - v[c]) / gap[i]; if (a * b <= 0) return 0;
      const u = 2 * gap[i] + gap[prev(i)], w = gap[i] + 2 * gap[prev(i)]; return (u + w) / (u / a + w / b);
    }));
    return { key, specs, same, y, speed, still: same.every(Boolean) && y.every((v) => v.every((x, c) => x === y[0][c])) };
  });
  return (phase) => {
    const p = ((phase % span) + span) % span; let i = n - 1; for (let k = 0; k < n; k++) if (t[k] <= p) i = k;
    const h = gap[i], x = Math.min(1, ((p - t[i] + span) % span) / h), x2 = x * x, x3 = x2 * x, j = next(i), pose = {};
    for (const { key, specs, same, y, speed, still } of keys) {
      if (still) pose[key] = specs[0];
      else if (same[i]) pose[key] = refill(specs[i], y[i].map((a, c) => a * (2 * x3 - 3 * x2 + 1) + speed[i][c] * h * (x3 - 2 * x2 + x) + y[j][c] * (3 * x2 - 2 * x3) + speed[j][c] * h * (x3 - x2)));
      else if (LIMBS.includes(key)) pose[key] = { mix: [specs[i], specs[j]], t: 3 * x2 - 2 * x3 };
      else throw new Error(`moves: ${key} changes shape`);
    }
    return pose;
  };
}

/**
 * Keeps a body that lies, sits or kneels exactly on the floor: how far his lowest skin is above or below it all
 * through the movement, leaving out what is planted. pose.lift holds him that much higher (a jump).
 * skin: { position, bone, weight, bones, joints } with every vertex to check. Returns phase → metres to lower him.
 */
export function settle(poseAt, solve, skin, span = 1) {
  const N = 32 * span, count = skin.position.length / 3, tail = ['shin', 'foot', 'toe'], hand = /^(fore|twist|hand|f\d\d)/;
  const world = (f) => (f?.mix ? f.mix.some(world) : f && (!f.on || f.on === 'spot' || f.on === 'knee'));
  const low = Array.from({ length: N }, (_, i) => {
    const pose = poseAt(i / N * span), { bones } = solve(pose), M = skin.bones.map((b) => { const { q, p } = bones[b], c = sub(p, rotate(q, skin.joints[b])), r = [rotate(q, [1, 0, 0])[1], rotate(q, [0, 1, 0])[1], rotate(q, [0, 0, 1])[1]]; return [...r, c[1]]; });
    const skip = skin.bones.map((b) => { const s = b.slice(-1); return (tail.some((k) => b === k + s) && world(pose[`foot${s}`])) || (hand.test(b) && /[LR]$/.test(b) && world(pose[`hand${s}`])); });
    let min = 9;
    for (let v = 0; v < count; v++) {
      if (skip[skin.bone[v * 4]]) continue;
      let y = 0; for (let k = 0; k < 4; k++) { const w = skin.weight[v * 4 + k]; if (w) { const m = M[skin.bone[v * 4 + k]]; y += w * (m[0] * skin.position[v * 3] + m[1] * skin.position[v * 3 + 1] + m[2] * skin.position[v * 3 + 2] + m[3]); } }
      if (y < min) min = y;
    }
    return min - (pose.lift || 0);
  });
  return (phase) => { const f = (((phase % span) + span) % span) / span * N, i = Math.floor(f), t = f - i, [a, b, c, d] = [-1, 0, 1, 2].map((k) => low[(i + k + N) % N]); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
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
export function alive(pose, reps, sec = 3, calm = 0, down = false) {   // down: on the floor or on his hands, where only his breathing shows
  const k = down ? 0.25 : 1 - calm * 0.6, t = reps * sec * Math.PI * 2, n = Math.floor(reps), odd = (a) => Math.sin(n * 12.9898 + a) * 0.5 + Math.sin(n * 4.1414 + a * 3) * 0.5;
  const w1 = Math.sin(t * 0.21) * 0.6 + Math.sin(t * 0.37 + 1.3) * 0.4, w2 = Math.sin(t * 0.17 + 2.1) * 0.6 + Math.sin(t * 0.43) * 0.4, breath = Math.sin(t / Math.max(sec, 3));
  const { at, turn: tn } = pose.hips, deep = 1 + 0.022 * odd(1) * k * (at[1] > -0.62 ? 1 : 0), plus = (v = [0, 0, 0], a, b, c) => [(v[0] || 0) + a, (v[1] || 0) + b, (v[2] || 0) + c];
  return { ...pose,
    hips: down ? pose.hips : { at: [at[0] + w1 * 0.007 * k, at[1] * deep, at[2] * (1 + 0.04 * odd(2) * k) + w2 * 0.004 * k], turn: plus(tn, w2 * 0.5 * k, w2 * 0.9 * k, -w1 * 0.7 * k) },
    back: plus(pose.back, -breath * 1.3 * k, -w2 * 0.8 * k, w1 * 0.9 * k), head: plus(pose.head, breath * 0.9 * k - w2 * 0.6 * k, w1 * 1.4 * k, -w1 * 0.4 * k) };
}
