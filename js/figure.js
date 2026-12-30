// The 3D man on the workout screen: loads figure/man.bin, poses him with rig.js and draws him
// with WebGL 2. The files in figure/ are made by tools/build-figure.py.

import { makeRig, flow, recorded, settle, alive, rotate, add, sub, mul, dot, unit, cross } from './rig.js';
import { MOVES, REGIONS } from './moves.js';
import { MOTIONS } from './motions.js';
import { EX } from './data.js';

export const hasFigure = (exId) => !!MOVES[exId];
/** Does he do both sides himself, rep by rep? (Otherwise the picture is mirrored for the right side.) */
export const bothSides = (exId) => !!MOVES[exId]?.swap;

/* ---------- Model file ---------- */

let modelPromise = null;
export function loadModel() {
  modelPromise ||= (async () => {
    const res = await fetch(new URL('../figure/man.bin', import.meta.url));
    if (!res.ok) throw new Error(`figure: ${res.status}`);
    let buf = await res.arrayBuffer();
    if (new DataView(buf).getUint16(0) === 0x1f8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();   // some servers unpack it themselves
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    const types = { position: Uint16Array, normal: Int8Array, bone: Uint8Array, weight: Uint8Array, uv: Uint16Array, part: Uint8Array, crease: Int8Array, muscle: Uint8Array, index: Uint32Array };
    const a = {};
    for (const [k, [at, size]] of Object.entries(head.arrays)) a[k] = new types[k](buf, 4 + n + at, size);
    const picture = async (name) => createImageBitmap(await (await fetch(new URL(`../figure/${name}.jpg`, import.meta.url))).blob());
    const [skin, eye] = await Promise.all([picture('skin'), picture('eye')]);
    return { ...head, a, skin, eye, solve: makeRig(head.joints, head.bones) };
  })().catch((e) => { modelPromise = null; throw e; });
  return modelPromise;
}

/* ---------- Shaders ---------- */

const LIGHT = `
uniform vec3 eye, KEY, RIM, RIM2;   // the lamps turn with the camera, so he is lit well from any side
uniform mat4 lightVP; uniform highp sampler2D shade;
// Soft shadow of the key light. The depths are compared here, because the built-in comparison
// (sampler2DShadow) always answers "in shadow" in the iOS simulator.
float lit(vec3 p, vec3 n) {
  vec4 s = lightVP * vec4(p + n * 0.012, 1.0); vec3 c = s.xyz * 0.5 + 0.5; float size = float(textureSize(shade, 0).x), v = 0.0;
  if (c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0) return 1.0;
  vec2 q = c.xy * size - 0.5, f = fract(q); ivec2 at = ivec2(floor(q)) - 1, last = ivec2(int(size) - 1);
  vec4 wx = vec4(1.0 - f.x, 1.0, 1.0, f.x), wy = vec4(1.0 - f.y, 1.0, 1.0, f.y);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) v += step(c.z - 0.0022, texelFetch(shade, clamp(at + ivec2(i, j), ivec2(0), last), 0).r) * wx[i] * wy[j];
  return v / 9.0;
}
vec3 light(vec3 p, vec3 n, vec3 col, float gloss, float shine, float open) {
  vec3 v = normalize(eye - p), k = normalize(KEY), h = normalize(k + v);
  float nl = dot(n, k), sh = lit(p, n), d = mix(max(nl, 0.0), smoothstep(-0.16, 1.0, nl), 0.45) * mix(0.10, 1.0, sh);
  vec3 sky = mix(vec3(0.075, 0.08, 0.095), vec3(0.24, 0.255, 0.29), n.y * 0.5 + 0.5) * open;
  vec3 warm = mix(vec3(1.0), vec3(1.16, 0.86, 0.74), (1.0 - smoothstep(0.0, 0.5, nl)) * 0.7);
  float edge = pow(1.0 - max(dot(n, v), 0.0), 2.6);
  vec3 rim = vec3(0.75, 0.85, 1.0) * (max(dot(n, normalize(RIM)), 0.0) * 0.55 + max(dot(n, normalize(RIM2)), 0.0) * 0.28) * (0.25 + edge * 1.6) * open;
  return col * (sky + vec3(1.34, 1.23, 1.10) * d * warm * open + rim) + vec3(1.0, 0.96, 0.9) * pow(max(dot(n, h), 0.0), gloss) * shine * sh * open + rim * shine * 0.5;
}
vec3 film(vec3 c) { c *= 1.05; c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }`;

const SKIN = (bones) => `
layout(location=0) in vec3 position; layout(location=2) in uvec4 bone; layout(location=3) in vec4 weight;
uniform vec4 B[${bones * 3}]; uniform vec3 lo, span;
mat4x3 blend() { mat3x4 m = mat3x4(0.0); for (int i = 0; i < 4; i++) { int k = int(bone[i]) * 3; m += mat3x4(B[k], B[k + 1], B[k + 2]) * weight[i]; } return transpose(m); }
vec3 rest() { return lo + position * span; }`;

const BODY_VS = (bones) => `#version 300 es
precision highp float; ${SKIN(bones)}
layout(location=1) in vec3 normal; layout(location=4) in vec2 uv; layout(location=5) in float crease; layout(location=6) in vec2 work; layout(location=7) in uint part;
uniform mat4 VP; out vec3 wp, wn; out vec2 tx, wk; out float cr; flat out uint kind;
void main() { mat4x3 m = blend(); wp = m * vec4(rest(), 1.0); wn = mat3(m) * normal; tx = uv; wk = work; cr = crease; kind = part; gl_Position = VP * vec4(wp, 1.0); }`;

const BODY_FS = `#version 300 es
precision highp float; ${LIGHT}
in vec3 wp, wn; in vec2 tx, wk; in float cr; flat in uint kind; uniform float glow; uniform sampler2D skin, iris; out vec4 o;
void main() {
  vec3 n = normalize(wn), col; float gloss = 24.0, shine = 0.13, open = 1.0 - clamp(cr, 0.0, 1.0) * 0.30, lay = 0.0;
  if (kind == 0u) {
    col = texture(skin, tx).rgb; col = pow(col, vec3(2.2));
    float skinny = smoothstep(0.03, 0.10, col.r);          // hair is nearly black
    shine *= mix(0.25, 1.0, skinny); lay = mix(0.30, 0.74, skinny);
  } else { col = pow(texture(iris, tx).rgb, vec3(2.2)) * 0.6; shine = 0.5; gloss = 120.0; }
  float y = smoothstep(0.22, 0.78, wk.y), r = smoothstep(0.22, 0.78, wk.x), tone = clamp(dot(col, vec3(0.3, 0.6, 0.1)) * 3.4, 0.35, 1.25);
  col = mix(col, vec3(0.86, 0.50, 0.03) * tone, y * lay * (1.0 - r)); col = mix(col, vec3(0.86, 0.06, 0.04) * tone, r * lay);
  vec3 c = light(wp, n, col, gloss, shine, open); c += vec3(0.34, 0.02, 0.01) * r * glow * lay;
  o = vec4(film(c), 1.0);
}`;

const GEAR_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 position; layout(location=1) in vec3 normal; uniform mat4 VP, M; out vec3 wp, wn;
void main() { wp = (M * vec4(position, 1.0)).xyz; wn = mat3(M) * normal; gl_Position = VP * vec4(wp, 1.0); }`;
const GEAR_FS = `#version 300 es
precision highp float; ${LIGHT}
in vec3 wp, wn; uniform vec3 color; uniform vec2 finish; out vec4 o;
void main() { o = vec4(film(light(wp, normalize(wn), color, finish.x, finish.y, 1.0)), 1.0); }`;

const FLOOR_FS = `#version 300 es
precision highp float; ${LIGHT}
in vec3 wp, wn; out vec4 o; uniform vec3 near;
void main() {
  float r = length(wp.xz - near.xz), pool = exp(-r * r * 0.30), sh = lit(wp, vec3(0.0, 1.0, 0.0));
  float under = 1.0 - 0.5 * exp(-r * r * 7.0);
  vec3 c = vec3(0.105, 0.115, 0.135) * pool * mix(0.30, 1.0, sh) * under; o = vec4(film(c), smoothstep(2.8, 1.1, r));   // gone before the lens cuts it off
}`;

const DEPTH_VS = (bones) => `#version 300 es
precision highp float; ${SKIN(bones)} uniform mat4 VP; void main() { gl_Position = VP * vec4(blend() * vec4(rest(), 1.0), 1.0); }`;
const DEPTH_GEAR_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 position; uniform mat4 VP, M; void main() { gl_Position = VP * M * vec4(position, 1.0); }`;
const DEPTH_FS = `#version 300 es
precision mediump float; void main() {}`;

/* ---------- Small matrix kit (column-major) ---------- */

const mat = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const lookAt = (e, t) => { const z = unit(sub(e, t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); const d = (v) => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]); };
const lens = (fov, asp, n, f) => { const s = 1 / Math.tan(fov * Math.PI / 360); return new Float32Array([s / asp, 0, 0, 0, 0, s, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const box = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const place = (q, p, k = 1) => { const x = mul(rotate(q, [1, 0, 0]), k), y = mul(rotate(q, [0, 1, 0]), k), z = mul(rotate(q, [0, 0, 1]), k); return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...p, 1]); };

/* ---------- Gear, built from tubes and turned shapes ---------- */

function tube(path, radius, sides = 14, closed = false) {
  const P = [], N = [], I = [], n = path.length;
  let ref = [0, 0, 1];
  path.forEach((p, i) => {
    const t = unit(sub(path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], path[closed ? (i + n - 1) % n : Math.max(0, i - 1)]));
    const u = unit(sub(ref, mul(t, ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2]))), w = cross(t, u); ref = u;
    const r = typeof radius === 'function' ? radius(i / (n - 1)) : radius;
    for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2, d = add(mul(u, Math.cos(a)), mul(w, Math.sin(a))); P.push(...add(p, mul(d, r))); N.push(...d); }
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < sides; k++) { const a = i * sides + k, b = i * sides + (k + 1) % sides, c = ((i + 1) % n) * sides + k, d = ((i + 1) % n) * sides + (k + 1) % sides; I.push(a, b, c, b, d, c); }
  return { P, N, I };
}
function ball(r, flat = -1, c = [0, 0, 0]) {   // a sphere with its underside cut flat at `flat`
  const P = [], N = [], I = [], a = 28, b = 20;
  for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const t = j / b * Math.PI, f = i / a * Math.PI * 2, d = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)], cut = d[1] * r < flat; P.push(c[0] + d[0] * r, c[1] + Math.max(d[1] * r, flat), c[2] + d[2] * r); N.push(...(cut ? [0, -1, 0] : d)); }
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const k = j * (a + 1) + i; I.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); }
  return { P, N, I };
}
const join = (...ms) => ms.reduce((o, m) => { const k = o.P.length / 3; o.P.push(...m.P); o.N.push(...m.N); o.I.push(...m.I.map((i) => i + k)); return o; }, { P: [], N: [], I: [] });

/** Origin at the middle of the grip, handle on top, bell below. */
function kettlebell() {
  const path = []; for (let i = 0; i <= 26; i++) { const a = Math.PI * (1.16 - 1.32 * i / 26); path.push([Math.cos(a) * 0.061, Math.sin(a) * 0.052 - 0.006 - Math.max(0, -Math.sin(a)) * 0.05, 0]); }
  return join(tube(path, (t) => 0.0158 + 0.005 * Math.abs(t * 2 - 1) ** 6), ball(0.094, -0.082, [0, -0.142, 0]));
}

/** Hexagonal dumbbell, handle along x, its middle at the origin. */
function dumbbellHeads() {
  const P = [], N = [], I = [], rings = [[0.062, 0.030], [0.062, 0.046], [0.070, 0.054], [0.122, 0.054], [0.130, 0.046], [0.130, 0]];
  for (const side of [1, -1]) for (let k = 0; k < 6; k++) for (let i = 0; i < rings.length - 1; i++) {   // flat faces, each with its own corners
    const at = ([x, r], j) => { const a = (j + 0.5) * Math.PI / 3; return [x * side, Math.cos(a) * r, Math.sin(a) * r]; };
    const q = [at(rings[i], k), at(rings[i + 1], k), at(rings[i + 1], k + 1), at(rings[i], k + 1)]; let n = unit(cross(sub(q[1], q[3]), sub(q[2], q[0])));
    const out = sub(mul(add(q[0], q[2]), 0.5), [0.096 * side, 0, 0]); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = mul(n, -1);
    const o = P.length / 3; for (const p of q) { P.push(...p); N.push(...n); } I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return { P, N, I };
}
function slab() {
  const P = [], N = [], I = [];
  for (const axis of [0, 1, 2]) for (const side of [1, -1]) { const n = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0]; n[axis] = side; u[(axis + 1) % 3] = 0.5; v[(axis + 2) % 3] = 0.5; const o = P.length / 3, c = mul(n, 0.5);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...add(c, add(mul(u, a), mul(v, b)))); N.push(...n); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  return { P, N, I };
}
export const SHAPES = {
  kettlebell: { build: kettlebell, color: [0.035, 0.038, 0.045], finish: [34, 0.32] },
  heads: { build: dumbbellHeads, color: [0.035, 0.038, 0.045], finish: [26, 0.22] },
  bar: { build: () => tube([[-0.066, 0, 0], [-0.03, 0, 0], [0, 0, 0], [0.03, 0, 0], [0.066, 0, 0]], (t) => 0.0145 + 0.0025 * Math.cos((t * 2 - 1) * Math.PI / 2)), color: [0.32, 0.33, 0.35], finish: [60, 0.6] },
  band: { build: () => tube([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], 1, 10), color: [0.42, 0.62, 0.05], finish: [20, 0.10] },   // stretched from point to point
  block: { build: slab, color: [0.10, 0.115, 0.14], finish: [18, 0.05] },   // wall, door post, seat: a box of 1 × 1 × 1 m, stretched to size
  foam: { build: slab, color: [0.20, 0.24, 0.30], finish: [14, 0.04] },
  grip: { build: () => tube([[0, 0, 0], [0, 0.002, 0], [0, 0.5, 0], [0, 0.998, 0], [0, 1, 0]], (t) => (t < 0.1 || t > 0.9 ? 0.02 : 1), 12), color: [0.03, 0.033, 0.04], finish: [26, 0.2] },
};
const both = (f) => [f('L'), f('R')].flat(), middle = (a, b) => mul(add(a, b), 0.5);
const frame = (x, y) => { const X = unit(x), Z = unit(cross(X, y)), Y = cross(Z, X); return (p) => new Float32Array([...X, 0, ...Y, 0, ...Z, 0, ...p, 1]); };   // x and roughly y → matrix at p
const dumbbell = (m) => [{ shape: 'heads', m }, { shape: 'bar', m }];
const across = (held, s) => { const { f, n } = held[s]; return cross(f, n); };                       // the line a bar takes through the fist
const cord = (a, b, r = 0.0065) => { const d = sub(b, a), y = unit(d), x = unit(cross(y, Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), z = cross(x, y); return { shape: 'band', m: new Float32Array([...mul(x, r), 0, ...d, 0, ...mul(z, r), 0, ...a, 1]) }; };

/** His limbs and trunk as rounded sticks: from, to, and how thick at each end. */
function sticks({ bones }, more = 0) {
  const at = (k) => bones[k].p, side = (s) => [[at(`arm${s}`), at(`fore${s}`), 0.075, 0.062], [at(`fore${s}`), at(`hand${s}`), 0.058, 0.046], [at(`thigh${s}`), at(`shin${s}`), 0.128, 0.086], [at(`shin${s}`), at(`foot${s}`), 0.072, 0.052]];
  return { L: side('L'), R: side('R'), trunk: [[at('pelvis'), at('chest'), 0.155 + more, 0.165 + more], [at('chest'), at('neck'), 0.165 + more, 0.075 + more], [at('armL'), at('armR'), 0.07 + more, 0.07 + more]] };
}
/** A band from a to b, pulled tight around whatever is in between. bow: which way it starts out, before it tightens. */
function tight(a, b, around, bow, n = 16, r) {
  const P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return add(add(a, mul(sub(b, a), t)), mul(bow, Math.sin(Math.PI * t))); });
  for (let pass = 0; pass < 140; pass++) for (let i = 1; i < n; i++) {
    let p = mul(add(P[i - 1], P[i + 1]), 0.5);
    for (const [c, e, r0, r1] of around) { const v = sub(e, c), t = Math.min(1, Math.max(0, dot(sub(p, c), v) / dot(v, v))), d = sub(p, add(c, mul(v, t))), l = Math.hypot(...d), w = r0 + (r1 - r0) * t; if (l < w) p = add(p, mul(d, (w - l) / (l || 1))); }
    P[i] = p;
  }
  return P.slice(1).map((p, i) => cord(P[i], p, r));
}
/** The band from foot to hand, around the outside of the leg. */
const bandSide = (s, solved) => tight(underfoot(s, solved.bones), solved.held[s].p, sticks(solved)[s], [s === 'L' ? 0.34 : -0.34, 0, 0]);
/** The end of a band in each fist. */
const ends = ({ held }, r = 0.0145) => both((s) => { const a = mul(across(held, s), 0.056); return [{ ...cord(sub(held[s].p, a), add(held[s].p, a), r), shape: 'grip' }]; });
/* The outline of his left thigh above the knee: [to his left, ahead] of the bone, measured on the model */
const THIGH = [[0.051, 0], [0.053, 0.025], [0.044, 0.055], [0.017, 0.074], [-0.019, 0.085], [-0.065, 0.081], [-0.099, 0.047], [-0.109, 0], [-0.102, -0.049], [-0.071, -0.089], [-0.025, -0.108], [0.021, -0.09], [0.043, -0.054], [0.045, -0.022]];
/** A mini band pulled tight around both thighs, `up` metres above the knees; `room`: how much thicker they are there. */
function loop({ bones }, up = 0.1, room = 1.16) {
  const w = unit(add(...['L', 'R'].map((s) => unit(sub(bones[`thigh${s}`].p, bones[`shin${s}`].p))))), u = unit(sub(bones.shinL.p, bones.shinR.p)), v = unit(cross(u, w)), x = cross(w, v);
  const pts = ['L', 'R'].flatMap((s) => THIGH.map(([a, b]) => { const p = add(bones[`shin${s}`].p, rotate(bones[`thigh${s}`].q, [a * room * (s === 'L' ? 1 : -1), up, b * room])); return { p, a: dot(p, x), b: dot(p, v) }; })).sort((m, n) => m.a - n.a || m.b - n.b);
  const half = (list) => list.reduce((h, q) => { while (h.length > 1 && (h.at(-1).a - h.at(-2).a) * (q.b - h.at(-2).b) - (h.at(-1).b - h.at(-2).b) * (q.a - h.at(-2).a) <= 0) h.pop(); return [...h, q]; }, []);
  const ring = [...half(pts).slice(0, -1), ...half([...pts].reverse()).slice(0, -1)].map((q) => q.p);
  return [-0.018, -0.006, 0.006, 0.018].flatMap((lift) => ring.map((p, i) => cord(add(p, mul(w, lift)), add(ring[(i + 1) % ring.length], mul(w, lift)), 0.008)));
}
const underfoot = (s, bones) => { const f = bones[`foot${s}`]; return add(f.p, rotate(f.q, [0.062 * (s === 'L' ? 1 : -1), 0.002 - f.p[1], 0.05])); };

/** A kettlebell in one fist. The bell hangs on from the fingers at 0°, lies on the back of the forearm at -100° (rack, overhead). */
const bell = (held, s, deg = 0) => { const { f, n, p } = held[s], a = deg * Math.PI / 180, to = unit(add(mul(f, Math.cos(a)), mul(n, Math.sin(a)))); return { shape: 'kettlebell', m: frame(across(held, s), mul(to, -1))(add(p, mul(f, 0.01))) }; };
const block = (at, size, shape = 'block') => ({ shape, m: new Float32Array([size[0], 0, 0, 0, 0, size[1], 0, 0, 0, 0, size[2], 0, ...at, 1]) });

/** What he holds: solved pose, the pose as written and the move → the shapes to draw and where. */
const GEAR = {
  bellL: ({ held }, pose) => [bell(held, 'L', pose.bellL)],
  bellR: ({ held }, pose) => [bell(held, 'R', pose.bellR)],
  bells: ({ held }, pose) => both((s) => [bell(held, s, pose[`bell${s}`])]),
  two: ({ held }) => { const f = unit(add(held.L.f, held.R.f)); return [{ shape: 'kettlebell', m: frame(sub(held.L.p, held.R.p), mul(f, -1))(middle(held.L.p, held.R.p)) }]; },   // both hands on the handle, the bell on from the fingers
  horns: ({ held }, pose) => {   // held by both sides of the handle; tip: how far the bell is turned over (0 hangs below the hands, 180 stands on top)
    const x = unit(sub(held.L.p, held.R.p)), f = unit(add(held.L.f, held.R.f)), g = cross(x, f), a = ((pose.tip || 0) + 63) * Math.PI / 180, up = add(mul(f, Math.cos(a)), mul(g, -Math.sin(a)));
    return [{ shape: 'kettlebell', m: frame(x, up)(add(middle(held.L.p, held.R.p), mul(up, 0.012))) }];
  },
  wall: (_, __, { wall }) => [block(wall.at, wall.size)],
  seat: (_, __, { seat }) => [block(seat.at, seat.size, 'foam')],     // chair, block, cushion
  loop: (solved, _, { above, room }) => loop(solved, above, room),
  stretch: (solved) => [cord(solved.held.L.p, solved.held.R.p, 0.0075), ...ends(solved)],                                            // held between the hands
  stretchBack: (solved) => [...tight(solved.held.L.p, solved.held.R.p, sticks(solved, 0.03).trunk, rotate(solved.bones.chest.q, [0, 0.02, -0.5]), 22), ...ends(solved)],   // from hand to hand around his back
  anchor: (solved, _, { anchor }) => [...both((s) => [cord(anchor, solved.held[s].p)]), ...ends(solved)],                              // from a door to both hands
  anchorTwo: (solved, _, { anchor }) => [cord(anchor, middle(solved.held.L.p, solved.held.R.p), 0.0085), ...ends(solved)],              // both hands on one end
  bandNeck: (solved) => { const { bones } = solved, up = (s) => add(bones.chest.p, rotate(bones.chest.q, [s === 'L' ? 0.14 : -0.14, 0.14, 0.05])), back = add(bones.chest.p, rotate(bones.chest.q, [0, 0.12, -0.135]));   // under the feet, over the shoulders
    const front = both((s) => tight(underfoot(s, bones), up(s), [...sticks(solved)[s], ...sticks(solved, 0.035).trunk], rotate(bones.chest.q, [s === 'L' ? 0.05 : -0.05, 0, 0.3])));
    return [...front, ...tight(up('L'), up('R'), sticks(solved, 0.035).trunk, rotate(bones.chest.q, [0, 0.05, -0.3]), 12), cord(underfoot('L', bones), underfoot('R', bones)), cord(back, back)].slice(0, -1); },
  bandFoot: (solved) => { const f = underfoot('L', solved.bones), out = f, inn = add(f, [-0.128, 0, 0]), st = sticks(solved);   // under the front foot only
    return [...tight(out, solved.held.L.p, st.L, [0.3, 0, 0.1]), ...tight(inn, solved.held.R.p, [...st.L, ...st.trunk], [-0.3, 0, 0.1]), cord(out, inn), ...ends(solved)]; },
  goblet: ({ held, bones }) => [{ shape: 'kettlebell', m: place(bones.chest.q, add(middle(held.L.p, held.R.p), rotate(bones.chest.q, [0, 0.012, 0]))) }],   // by the horns
  hanging: ({ held }) => [{ shape: 'kettlebell', m: frame(sub(held.L.p, held.R.p), [0, 1, 0])(add(middle(held.L.p, held.R.p), [0, -0.006, 0])) }],                               // both hands on the handle
  rack: ({ held }) => [bell(held, 'L', -100)],   // on the outside of the left forearm
  upright: ({ held, bones }) => dumbbell(frame(rotate(bones.chest.q, [0, 1, 0]), rotate(bones.chest.q, [0, 0, 1]))(add(middle(held.L.p, held.R.p), rotate(bones.chest.q, [0, -0.052, 0])))),   // one dumbbell on end, hands under the top
  pair: ({ held }) => both((s) => dumbbell(frame(across(held, s), held[s].f)(held[s].p))),
  band: (solved) => [...both((s) => bandSide(s, solved)), cord(underfoot('L', solved.bones), underfoot('R', solved.bones)),
    ...ends(solved)],
};

/* ---------- Getting a move ready ---------- */

/** Key frames → phase → pose, how far to lower him so he rests on the floor, and the space the movement takes up as the camera sees it. */
export function prepare(move, model) {
  if (move.motion) return { poseAt: recorded(MOTIONS[move.motion], move.hold), sink: null, fits: null };
  const span = move.swap ? 2 : 1, poseAt = flow(move.frames, move.swap, move.fit), sink = move.rest ? settle(poseAt, model.solve, model.sample ||= thin(model), span) : null;
  const th = move.view.turn * Math.PI / 180, el = (move.view.up || 0) * Math.PI / 180, right = [Math.cos(th), 0, Math.sin(th)], back = [-Math.sin(th) * Math.cos(el), Math.sin(el), Math.cos(th) * Math.cos(el)], up = cross(back, right);
  const seen = [], see = (p, r) => seen.push([dot(p, right), dot(p, up), dot(p, back), r]);
  for (let i = 0; i < 24 * span; i++) {
    const phase = i / 24, pose = poseAt(phase); if (sink) pose.sink = sink(phase);
    const solved = model.solve(pose), { bones } = solved;
    see(add(bones.head.p, rotate(bones.head.q, [0, 0.12, 0.02])), 0.13); see(bones.pelvis.p, 0.16); see(bones.chest.p, 0.16);
    for (const s of ['L', 'R']) { see(bones[`f32${s}`].p, 0.09); see(bones[`fore${s}`].p, 0.06); see(bones[`shin${s}`].p, 0.07); see(bones[`foot${s}`].p, 0.07); see(bones[`toe${s}`].p, 0.08); see(add(bones[`toe${s}`].p, rotate(bones[`toe${s}`].q, [0, -0.01, 0.085])), 0.05); }
    for (const g of [move.gear || []].flat()) if (/^(bell|two|horns)/.test(g)) for (const { m } of GEAR[g](solved, pose, move)) see([m[12] - m[4] * 0.13, m[13] - m[5] * 0.13, m[14] - m[6] * 0.13], 0.1);
  }
  if (move.view.seen) for (const p of move.view.seen) see(p, 0.02);                                          // props worth showing whole
  const range = (f) => { const v = seen.map(f); return [Math.min(...v.map(([a, r]) => a - r)), Math.max(...v.map(([a, r]) => a + r))]; }, half = ([a, b]) => (a + b) / 2;
  let [x, y] = [0, 1].map((i) => range((s) => [s[i], s[3]])), cx = half(x), cy = half(y); const depth = half(range((s) => [s[2], 0]));
  for (let pass = 0; pass < 3; pass++) {   // what is closer to the camera takes up more of the picture (as far back as a phone needs)
    const far = Math.max((y[1] - y[0]) / 0.42, (x[1] - x[0]) / 0.46) / 0.48, near = (s) => far / (far - s[2] + depth);
    x = range((s) => [cx + (s[0] - cx) * near(s), s[3] * near(s)]); y = range((s) => [cy + (s[1] - cy) * near(s), s[3] * near(s)]); cx = half(x); cy = half(y);
  }
  const mid = add(add(mul(right, cx), mul(up, cy)), mul(back, depth)), tall = Math.max(y[1] - y[0] + 0.05, move.view.tall || 0), wide = Math.max(x[1] - x[0] + 0.09, move.view.wide || 0);
  return { poseAt, sink, fits: { tall, wide, middle: mid } };
}

/** What he holds or uses in this pose: [{ shape, m: where }]. */
export const gearOf = (move, solved, pose) => (move.gear ? [move.gear].flat().flatMap((g) => GEAR[g](solved, pose, move)) : []);

/** Every 11th corner of his skin, in metres: enough to tell where he touches the floor. */
function thin({ a, vertices, bones, joints, lo, hi }) {
  const n = Math.floor(vertices / 11), position = new Float32Array(n * 3), bone = new Uint8Array(n * 4), weight = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const v = i * 11; for (let c = 0; c < 3; c++) position[i * 3 + c] = lo[c] + a.position[v * 3 + c] / 65535 * (hi[c] - lo[c]); for (let k = 0; k < 4; k++) { bone[i * 4 + k] = a.bone[v * 4 + k]; weight[i * 4 + k] = a.weight[v * 4 + k] / 255; } }
  return { position, bone, weight, bones, joints };
}

/* ---------- Renderer ---------- */

export async function createFigure(canvas) {
  const model = await loadModel();
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('figure: no WebGL 2');
  const { a, bones: BONES, joints: J, muscles } = model;

  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const body = compile(BODY_VS(BONES.length), BODY_FS), gear = compile(GEAR_VS, GEAR_FS), floor = compile(GEAR_VS, FLOOR_FS);
  const bodyDepth = compile(DEPTH_VS(BONES.length), DEPTH_FS), gearDepth = compile(DEPTH_GEAR_VS, DEPTH_FS);

  const attr = (loc, data, size, type, norm, int) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); if (int) gl.vertexAttribIPointer(loc, size, type, 0, 0); else gl.vertexAttribPointer(loc, size, type, norm, 0, 0); return b; };
  const elements = (data) => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW); };
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  attr(0, a.position, 3, gl.UNSIGNED_SHORT, true); attr(1, a.normal, 3, gl.BYTE, true); attr(2, a.bone, 4, gl.UNSIGNED_BYTE, false, true); attr(3, a.weight, 4, gl.UNSIGNED_BYTE, true);
  attr(4, a.uv, 2, gl.UNSIGNED_SHORT, true); attr(5, a.crease, 1, gl.BYTE, true); attr(7, a.part, 1, gl.UNSIGNED_BYTE, false, true);
  const work = new Uint8Array(model.vertices * 2), workBuf = attr(6, work, 2, gl.UNSIGNED_BYTE, true); elements(a.index);

  const picture = (bitmap) => {
    const t = gl.createTexture(), aniso = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  const skinTex = picture(model.skin), eyeTex = picture(model.eye);

  const mesh = (m) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, new Float32Array(m.P), 3, gl.FLOAT); attr(1, new Float32Array(m.N), 3, gl.FLOAT); elements(new Uint16Array(m.I)); return { v, n: m.I.length }; };
  const ground = mesh({ P: [-7, 0, -7, 7, 0, -7, 7, 0, 7, -7, 0, 7], N: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], I: [0, 2, 1, 0, 3, 2] }), gearMesh = {};

  const SHADOW = 1024, shadowTex = gl.createTexture(), shadowFbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let move = null, moveId = '', poseAt = null, sink = null, fits = null;
  const boneData = new Float32Array(BONES.length * 12);
  const span = sub(model.hi, model.lo);

  /** Colour the muscles: red and yellow lists of library names. */
  function paintMuscles(red = [], yellow = []) {
    work.fill(0);
    for (const [list, ch] of [[red, 0], [yellow, 1]]) for (const name of list) for (const region of REGIONS[name] || [name]) {
      const m = muscles.indexOf(region); if (m < 0) continue;
      const base = m * model.vertices; for (let i = 0; i < model.vertices; i++) work[i * 2 + ch] = Math.max(work[i * 2 + ch], a.muscle[base + i]);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, workBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, work);
  }

  function setMove(exId) {
    if (exId === moveId) return;
    moveId = exId; move = MOVES[exId] || null;
    if (!move) return;
    const list = EX[exId]?.muscles || [], first = list.length > 2 ? 2 : 1;                 // main muscles first in the library
    paintMuscles(move.red || list.slice(0, first), move.yellow || list.slice(first));
    ({ poseAt, sink, fits } = prepare(move, model));
  }

  /** His pose `phase` reps in. */
  const poseNow = (phase, sec) => {
    if (move.motion) return poseAt(phase);
    const p = phase * (move.pace || 1), pose = alive(poseAt(p), p, sec / (move.pace || 1), move.calm, !!move.rest || !!move.down);
    if (sink) pose.sink = sink(p);
    return pose;
  };

  /** Draw him `phase` reps in (2.5 = halfway through the third); view.sec: seconds per rep. view adds to the move's own camera: { turn, up, far, glow },
   *  or fit: { top, bottom, left, right } stands him inside that part of the canvas (0–1). */
  function draw(phase, view = {}) {
    if (!move) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr);
    if (!W || !H) return;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const pose = poseNow(phase, view.sec || 3), solved = model.solve(pose);
    BONES.forEach((b, i) => {
      const { q, p } = solved.bones[b], x = rotate(q, [1, 0, 0]), y = rotate(q, [0, 1, 0]), z = rotate(q, [0, 0, 1]), t = sub(p, rotate(q, J[b]));
      for (let r = 0; r < 3; r++) boneData.set([x[r], y[r], z[r], t[r]], i * 12 + r * 4);
    });
    const gearNow = gearOf(move, solved, pose).map(({ shape, m }) => ({ ...SHAPES[shape], M: m, mesh: gearMesh[shape] ||= mesh(SHAPES[shape].build()) }));

    const c = { ...move.view, ...view };
    if (view.fit) {   // far enough back that he fits, with his middle on the middle of that space
      const { tall = 1.9, wide = 1.15 } = fits || move.view, lensH = 2 * Math.tan((c.fov || 27) * Math.PI / 360), room = view.fit.bottom - view.fit.top;
      c.far = Math.max(tall / (room * lensH), wide / (W / H * (view.fit.right - view.fit.left) * lensH)); c.aim = tall / 2 - 0.02; if (fits) c.spot = fits.middle;
      c.shiftX = 1 - view.fit.left - view.fit.right; c.shiftY = view.fit.top + view.fit.bottom - 1;
    }
    const th = (move.view.turn + (view.turn || 0)) * Math.PI / 180, el = (c.up || 0) * Math.PI / 180, far = c.far;
    const aim = c.spot || [0, c.aim, c.z || 0], eye = add(aim, [-Math.sin(th) * Math.cos(el) * far, Math.sin(el) * far, Math.cos(th) * Math.cos(el) * far]);
    const P = lens(c.fov || 27, W / H, Math.max(0.3, far - 3), far + 9); P[8] = c.shiftX || 0; P[9] = c.shiftY || 0;
    if (view.fit && view.zoom) {   // closer in or further out from the middle of his space, then moved by `pan` (both in screen halves)
      const k = view.zoom, mid = [view.fit.left + view.fit.right - 1, 1 - view.fit.top - view.fit.bottom];
      P[0] *= k; P[5] *= k; for (const i of [0, 1]) P[8 + i] = k * P[8 + i] - mid[i] * (1 - k) - view.pan[i];
    }
    const lamp = (v) => [v[0] * Math.cos(th) - v[2] * Math.sin(th), v[1], v[0] * Math.sin(th) + v[2] * Math.cos(th)], key = lamp([-0.62, 0.78, 0.36]);
    const VP = mat(P, lookAt(eye, aim)), L = mat(box(1.35, 1.35, 0.1, 6), lookAt(add(aim, mul(unit(key), 3)), aim));

    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(bodyDepth.p); gl.uniform4fv(bodyDepth.u.B, boneData); gl.uniform3fv(bodyDepth.u.lo, model.lo); gl.uniform3fv(bodyDepth.u.span, span); gl.uniformMatrix4fv(bodyDepth.u.VP, false, L);
    gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, model.triangles * 3, gl.UNSIGNED_INT, 0);
    if (gearNow.length) { gl.useProgram(gearDepth.p); gl.uniformMatrix4fv(gearDepth.u.VP, false, L); }
    for (const { M, mesh: { v, n } } of gearNow) { gl.uniformMatrix4fv(gearDepth.u.M, false, M); gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [i, t] of [[1, skinTex], [2, eyeTex], [0, shadowTex]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }
    const use = (s) => { gl.useProgram(s.p); gl.uniformMatrix4fv(s.u.VP, false, VP); gl.uniformMatrix4fv(s.u.lightVP, false, L); gl.uniform3fv(s.u.eye, eye); gl.uniform1i(s.u.shade, 0); gl.uniform3fv(s.u.KEY, key); gl.uniform3fv(s.u.RIM, lamp([0.78, 0.34, -0.52])); gl.uniform3fv(s.u.RIM2, lamp([-0.8, 0.25, -0.55])); };
    const id = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); use(floor); gl.uniformMatrix4fv(floor.u.M, false, id); gl.uniform3fv(floor.u.near, solved.bones.pelvis.p); gl.bindVertexArray(ground.v); gl.drawElements(gl.TRIANGLES, ground.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND);
    use(body); gl.uniform4fv(body.u.B, boneData); gl.uniform3fv(body.u.lo, model.lo); gl.uniform3fv(body.u.span, span); gl.uniform1f(body.u.glow, view.glow || 0); gl.uniform1i(body.u.skin, 1); gl.uniform1i(body.u.iris, 2); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, model.triangles * 3, gl.UNSIGNED_INT, 0);
    if (gearNow.length) use(gear);
    for (const { M, color, finish, mesh: { v, n } } of gearNow) { gl.uniformMatrix4fv(gear.u.M, false, M); gl.uniform3fv(gear.u.color, color); gl.uniform2fv(gear.u.finish, finish); gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); }
  }

  return { setMove, paintMuscles, draw, solved: (phase, sec = 3) => { const pose = poseNow(phase, sec); return { pose, ...model.solve(pose) }; }, fit: () => fits, destroy: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}
