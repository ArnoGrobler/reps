#!/usr/bin/env python3
"""Turn motion-capture recordings (BVH) into js/motions.js, the real movement behind an exercise.

Usage: build-motion.py <folder with the .bvh files> <figure/man.bin> <js/motions.js>

What is kept of a recording: how the hips travel and turn, how the trunk leans and twists, where the
head looks and how the knees track, each measured from the person's own standing pose. Form is
tidied where the person's own is poor: the lean is carried by the hips instead of a rounded lower
back, the eyes stay up, the knees travel over the toes, and he favours one side less. Feet and hands
come from the exercise itself (js/moves.js), so feet stay planted and hands stay on the weight.
Every rep is stretched to phase 0-1, starting and ending in the same standing pose.

Recordings: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu (free for any use), in
Bruce Hahne's BVH conversion.
"""
import gzip, json, struct, sys
import numpy as np

SRC, MODEL, OUT = sys.argv[1:4]
RATE = 20      # samples kept per second
EVEN = 0.45    # how much of the leaning and twisting to one side is kept
TRACK = 10     # degrees: the least the knees open, so they travel over the toes
CLIPS = {
    # name: seconds per rep, and the reps (file, first frame, last frame, share of the recorded depth)
    'squat': {'sec': 3.0, 'reps': [('13_29', 3811, 4115, 0.88), ('13_29', 4183, 4480, 0.88), ('13_30', 1453, 1668, 1)]},
}

# ---------- BVH ----------
def rot(axis, d):
    a = np.radians(d); c, s = np.cos(a), np.sin(a); o, z = np.ones_like(a), np.zeros_like(a)
    m = {'X': [o, z, z, z, c, -s, z, s, c], 'Y': [c, z, s, z, o, z, -s, z, c], 'Z': [c, -s, z, s, c, z, z, z, o]}[axis]
    return np.stack(m, -1).reshape(a.shape + (3, 3))
def load(path):
    """Rotation and position of every joint in every frame, and the time per frame."""
    names, parent, off, chan, stack, cur = [], [], [], [], [], None; lines = iter(open(path, encoding='latin1'))
    for l in lines:
        w = l.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT', 'End'): names.append(w[1] if w[0] != 'End' else names[cur] + '_end'); parent.append(stack[-1] if stack else -1); off.append(None); chan.append([]); cur = len(names) - 1
        elif w[0] == '{': stack.append(cur)
        elif w[0] == '}': stack.pop(); cur = stack[-1] if stack else None
        elif w[0] == 'OFFSET': off[cur] = np.array([float(x) for x in w[1:4]])
        elif w[0] == 'CHANNELS': chan[cur] = w[2:]
        elif w[0] == 'Frame': dt = float(w[-1]); break
    D = np.array([[float(x) for x in l.split()] for l in lines if l.strip()]); n = len(D); R, P, k = {}, {}, 0
    for i, nm in enumerate(names):
        t = np.tile(off[i], (n, 1)); r = np.tile(np.eye(3), (n, 1, 1))
        for c in chan[i]:
            v = D[:, k]; k += 1
            if c.endswith('position'): t[:, 'XYZ'.index(c[0])] += v
            else: r = r @ rot(c[0], v)
        p = names[parent[i]] if parent[i] >= 0 else None
        R[nm], P[nm] = (r, t) if p is None else (R[p] @ r, P[p] + np.einsum('nij,nj->ni', R[p], t))
    return R, P, dt

# ---------- Our man ----------
b = gzip.open(MODEL).read(); n = struct.unpack_from('<I', b)[0]; J = {k: np.array(v) for k, v in json.loads(b[4:4 + n])['joints'].items()}
LEG = np.linalg.norm(J['shinL'] - J['thighL']) + np.linalg.norm(J['footL'] - J['shinL']); HIP = (J['thighL'] + J['thighR']) / 2 - J['pelvis']

norm = np.linalg.norm
unit = lambda v: v / np.maximum(norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def soften(x, w=15):
    """Take out the jitter of the recording (a bell curve over about an eighth of a second)."""
    g = np.exp(-np.linspace(-2, 2, w) ** 2); g /= g.sum(); return np.stack([np.convolve(np.pad(c, w // 2, mode='edge'), g, 'valid') for c in x.T], 1)
def angles(M):
    """Rotation -> pitch, yaw, roll as euler() in js/rig.js builds them."""
    return np.degrees(np.stack([np.arcsin(np.clip(-M[:, 1, 2], -1, 1)), np.arctan2(M[:, 0, 2], M[:, 2, 2]), -np.arctan2(M[:, 1, 0], M[:, 1, 1])], 1))
turned = lambda M: np.swapaxes(M, 1, 2)
build = lambda a: rot('Y', a[:, 1]) @ rot('X', a[:, 0]) @ rot('Z', -a[:, 2])   # and back again

def rep(file, first, last, depth, sec):
    R, P, dt = load(f'{SRC}/{file}.bvh'); spare = max(0, round(sec / dt) - (last - first)); a = max(0, first - round(spare * 0.35)); z = min(len(P['Hips']) - 1, last + round(spare * 0.65)); s = slice(a, z + 1)
    P = {k: soften(v[max(0, a - 20):z + 21])[min(a, 20):][:z + 1 - a] for k, v in P.items()}; R = {k: v[s] for k, v in R.items()}
    still = np.r_[0:8, -8:0]                                              # standing, before and after
    side = (P['LeftUpLeg'] - P['RightUpLeg'])[still].mean(0); yaw = np.degrees(np.arctan2(side[2], side[0])); H = rot('Y', np.array([yaw]))[0]   # turn him to face us
    face = lambda v: v @ H.T
    def lean(j):   # how a part has turned since standing
        M = H @ R[j] @ H.T; U, _, V = np.linalg.svd(M[still].mean(0)); return M @ (U @ V).T
    pelvis, chest, head = lean('Hips'), lean('Spine1'), lean('Head')
    leg = norm(P['LeftLeg'] - P['LeftUpLeg'], axis=1).mean() + norm(P['LeftFoot'] - P['LeftLeg'], axis=1).mean()
    feet = (P['LeftFoot'] + P['RightFoot'])[len(P['Hips']) // 2] / 2; hip = face((P['LeftUpLeg'] + P['RightUpLeg']) / 2 - feet) / leg * LEG; hip -= hip[still].mean(0); hip[:, 1] *= depth; hip[:, 0] *= EVEN
    # The lean of the line from hips to neck is real; share it as a straight back would. Eyes up.
    up = face(P['Neck'] - (P['LeftUpLeg'] + P['RightUpLeg']) / 2); line = np.degrees(np.arctan2(up[:, 2], up[:, 1])); line -= line[still].mean()
    ap, ac, ah = angles(pelvis), angles(chest), angles(head); ap[:, 0], ac[:, 0], ah[:, 0] = line * 0.86, line, ah[:, 0] * 0.35
    for a in (ap, ac, ah): a[:, 1:] *= EVEN
    pelvis, chest, head = build(ap), build(ac), build(ah)
    at = hip + HIP - np.einsum('nij,j->ni', pelvis, HIP)
    out = [at * 1000, angles(pelvis) * 10, angles(turned(pelvis) @ chest) * 10, angles(turned(chest) @ head) * 10]
    knees = []
    for l, sg in (('Left', 1), ('Right', -1)):                            # which way the knee points, against the toes, in degrees outward
        h, k, f, t = (face(P[l + j]) for j in ('UpLeg', 'Leg', 'Foot', 'ToeBase')); ax = unit(f - h); pole = (k - h) - ((k - h) * ax).sum(1, keepdims=True) * ax
        way = lambda v: np.degrees(np.arctan2(v[:, 0] * sg, v[:, 2])); toe = way(t - f).mean(); bent = smooth((norm(pole, axis=1) / leg - 0.17) / 0.10)
        knees.append((way(pole) - toe) * bent); open_ = bent
    both = (knees[0] + knees[1]) / 2; out += [np.maximum(both + (k - both) * 0.35, TRACK * open_)[:, None] * 10 for k in knees]
    x = np.concatenate(out, 1); x[:, 3:12] = soften(x[:, 3:12]); x[:, 12:] = soften(x[:, 12:], 31)
    u = np.linspace(0, len(x) - 1, round(sec * RATE) + 1); i = np.minimum(u.astype(int), len(x) - 2); return x[i] + (x[i + 1] - x[i]) * (u - i)[:, None]

clips = {}
for name, c in CLIPS.items():
    reps = [rep(*r, c['sec']) for r in c['reps']]; stand = np.mean([(r[0] + r[-1]) / 2 for r in reps], 0); t = np.linspace(0, 1, len(reps[0]))[:, None]
    # Start and end every rep in the same standing pose, so any rep can follow any other
    reps = [r - (r[0] - stand) * (1 - smooth(t / 0.3)) - (r[-1] - stand) * smooth((t - 0.7) / 0.3) for r in reps]
    for r in reps: print(name, 'lowest', int(r[:, 1].min()), 'mm at', round(float(t[r[:, 1].argmin(), 0]), 2), 'back', int(r[:, 2].min()), 'mm, lean', round(r[:, 3].max() / 10), 'back', (r[:, 6].min() / 10).round(), (r[:, 6].max() / 10).round(), 'head', (r[:, 9].min() / 10).round(), 'knees out', (r[:, 12:].max(0) / 10).round())
    clips[name] = {'sec': c['sec'], 'reps': [np.round(r[:-1]).astype(int).tolist() for r in reps]}
with open(OUT, 'w') as f:
    f.write('''// Real movement, recorded from people: made by tools/build-motion.py, do not edit.
// The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with
// funding from NSF EIA-0196217. BVH conversion by Bruce Hahne.
//
// Per sample: hips x y z (mm) · hips, back, head: pitch yaw roll (tenths of a degree) · left and right
// knee, outward from the toes (tenths of a degree).

export const MOTIONS = {
''')
    for name, c in clips.items(): f.write(f"  '{name}': {{ sec: {c['sec']}, reps: [\n" + ''.join('    [' + ','.join('[' + ','.join(map(str, s)) + ']' for s in r) + '],\n' for r in c['reps']) + '  ] },\n')
    f.write('};\n')
