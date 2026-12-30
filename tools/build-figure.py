#!/usr/bin/env python3
"""Build figure/man.bin and its skin picture, the 3D man shown during workouts.

Source: a rigged FBX with a Mixamo skeleton ("Realistic male character, survivor") and its two
textures. Usage: build-figure.py <model folder> <out folder>

man.bin (gzipped): u32 header length, JSON header, then the arrays it lists, each 4-byte
aligned. Units are metres, Y up, the man faces +Z, his left is +X, soles at Y = 0.
"""
import glob, gzip, json, os, struct, subprocess, sys, zlib
import numpy as np

SRC, OUT = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/')
HEIGHT = 1.80
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
band = lambda x, a, b, s: smooth(a - s, a + s, x) * (1 - smooth(b - s, b + s, x))   # 1 between a and b

# ---------- FBX ----------
def read(path):
    b=open(path,'rb').read(); ver=struct.unpack_from('<I',b,23)[0]; big=ver>=7500; hs=25 if big else 13
    def prop(o):
        t=chr(b[o]); o+=1
        s={'Y':'<h','C':'<?','I':'<i','F':'<f','D':'<d','L':'<q'}
        if t in s: v=struct.unpack_from(s[t],b,o)[0]; return v,o+struct.calcsize(s[t])
        if t in 'SR': n=struct.unpack_from('<I',b,o)[0]; d=b[o+4:o+4+n]; return (d.decode('utf8','replace') if t=='S' else d),o+4+n
        n,enc,cl=struct.unpack_from('<III',b,o); o+=12; d=b[o:o+cl]; d=zlib.decompress(d) if enc else d
        return np.frombuffer(d,{'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'u1','c':'u1'}[t],n),o+cl
    def node(o):
        end,np_,pl=struct.unpack_from('<QQQ' if big else '<III',b,o); nl=b[o+hs-1]; 
        if end==0: return None,o+hs
        name=b[o+hs:o+hs+nl].decode(); o+=hs+nl; ps=[]; q=o
        for _ in range(np_): v,q=prop(q); ps.append(v)
        o+=pl; kids=[]
        while o<end:
            k,o=node(o)
            if k is None: break
            kids.append(k)
        return (name,ps,kids),end
    o=27; out=[]
    while o<len(b)-200:
        n,o=node(o)
        if n is None: break
        out.append(n)
    return ver,out
def kid(n,name): return next((k for k in n[2] if k[0]==name),None)

_, tree = read(glob.glob(SRC + '/source/*.fbx')[0])
objects = next(n for n in tree if n[0] == 'Objects')[2]; links = [c[1] for c in next(n for n in tree if n[0] == 'Connections')[2]]
name = {n[1][0]: n[1][1].split('\0')[0].replace('mixamorig:', '') for n in objects}; kind = {n[1][0]: n[0] for n in objects}
def mesh(geo):
    """Points, corners (point index per corner), UV per corner, and the size of each face."""
    pts = kid(geo, 'Vertices')[1][0].reshape(-1, 3); c = kid(geo, 'PolygonVertexIndex')[1][0].copy(); end = np.where(c < 0)[0]; c[end] = ~c[end]
    layer = kid(geo, 'LayerElementUV'); uv = kid(layer, 'UV')[1][0].reshape(-1, 2)[kid(layer, 'UVIndex')[1][0]]
    return pts, c, uv * [1, -1] + [0, 1], np.diff(np.concatenate([[-1], end]))
geos = [n for n in objects if n[0] == 'Geometry']; geos.sort(key=lambda g: -kid(g, 'Vertices')[1][0].size)
pts, corner, cuv, size = mesh(geos[0])

# ---------- Skeleton: Mixamo names to ours ----------
BONES = ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head']
for s in 'LR':
    BONES += [f'{b}{s}' for b in ('clav', 'arm', 'fore', 'twist', 'hand', 'thigh', 'shin', 'foot', 'toe')]
    BONES += [f'f{i}{j}{s}' for i in range(1, 6) for j in range(1, 4)]
OURS = {'Hips': 'pelvis', 'Spine': 'spine1', 'Spine1': 'spine2', 'Spine2': 'chest', 'Neck': 'neck', 'Head': 'head', 'HeadTop_End': 'head'}
for side, s in (('Left', 'L'), ('Right', 'R')):
    OURS.update({side + a: b + s for a, b in (('Shoulder', 'clav'), ('Arm', 'arm'), ('ForeArm', 'fore'), ('Hand', 'hand'), ('UpLeg', 'thigh'), ('Leg', 'shin'), ('Foot', 'foot'), ('ToeBase', 'toe'), ('Toe_End', 'toe'))})
    for i, f in enumerate(('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'), 1): OURS.update({f'{side}Hand{f}{j}': f'f{i}{min(j, 3)}{s}' for j in (1, 2, 3, 4)})
bone_of = {b: name[a] for kd, a, b, *_ in links if kd == 'OO' and kind.get(a) == 'Model' and name[a] in OURS}
W = np.zeros((len(pts), len(BONES))); bind, world = {}, None
for n in objects:
    if n[0] == 'Deformer' and n[1][2] == 'Cluster':
        b = bone_of[n[1][0]]; link = kid(n, 'TransformLink')[1][0].reshape(4, 4).T; bind[b] = link
        world = link @ kid(n, 'Transform')[1][0].reshape(4, 4).T
        if kid(n, 'Indexes'): W[kid(n, 'Indexes')[1][0], BONES.index(OURS[b])] += kid(n, 'Weights')[1][0]
to = lambda m, p: p @ m[:3, :3].T + m[:3, 3]
P = to(world, pts); low, k = P[:, 1].min(), HEIGHT / np.ptp(P[:, 1]); mid = (P[:, 0].max() + P[:, 0].min()) / 2
fit = lambda p, origin=np.array([mid, low, 0]), k=k: (p - origin) * k
P = fit(P); J = {b: fit(m[:3, 3]) for b, m in bind.items()}; zc = (J['LeftFoot'][2] + J['RightFoot'][2]) / 2 + 0.03; P[:, 2] -= zc
for b in J: J[b][2] -= zc
JOINT = {OURS[b]: p for b, p in J.items() if b not in ('HeadTop_End',) and not b.endswith(('Toe_End', '4'))}
JOINT['pelvis'] = (JOINT['thighL'] + JOINT['thighR']) / 2 + [0, 0.02, 0]
for side, s in (('Left', 'L'), ('Right', 'R')):
    JOINT[f'twist{s}'] = (JOINT[f'fore{s}'] + JOINT[f'hand{s}']) / 2
    for i, f in enumerate(('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'), 1):
        if f'{side}Hand{f}4' in J: JOINT[f'f{i}4{s}'] = J[f'{side}Hand{f}4']
        else: JOINT[f'f{i}4{s}'] = 2 * JOINT[f'f{i}3{s}'] - JOINT[f'f{i}2{s}']
    # The lower half of the forearm turns with the hand
    a, b = JOINT[f'fore{s}'], JOINT[f'hand{s}']; t = (P - a) @ (b - a) / ((b - a) @ (b - a)); fi, ti = BONES.index(f'fore{s}'), BONES.index(f'twist{s}')
    share = smooth(0.25, 0.75, t); W[:, ti] = W[:, fi] * share; W[:, fi] *= 1 - share
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

# ---------- Bare hips: no briefs, just plain, smooth body, like a shop mannequin ----------
# The briefs are a second surface about 1 cm outside a complete body, and split from it when he bends.
PX = 2048
skin = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/textures/Personagem_BaseColor.png', '-vf', f'scale={PX}:{PX}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout, 'u1').reshape(PX, PX, 3).astype(float)
def layout(size):
    start = np.concatenate([[0], np.cumsum(size)[:-1]]); face = np.repeat(np.arange(len(size)), size); pos = np.arange(size.sum()) - start[face]
    return start, face, start[face] + (pos + 1) % size[face]
texel = lambda uv: tuple(np.clip((uv[:, ::-1] * PX).astype(int), 0, PX - 1).T)
# Take the briefs off: the largest surface, joined edge to edge, that lies wholly around the hips
start, face, nxt = layout(size); _, inv, cnt = np.unique(np.sort(np.stack([corner, corner[nxt]], 1), 1), axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1)
by = face[np.argsort(inv, kind='stable')]; two = np.concatenate([[0], np.cumsum(cnt)[:-1]])[cnt == 2]; fa, fb = by[two], by[two + 1]; part_ = np.arange(len(size))
while True:
    m = np.minimum(part_[fa], part_[fb]); r = part_.copy(); np.minimum.at(r, fa, m); np.minimum.at(r, fb, m); r = r[r]
    if (r == part_).all(): break
    part_ = r
fy = np.bincount(face, weights=P[corner, 1]) / size; ids, count = np.unique(part_, return_counts=True)
briefs = max((c, g) for g, c in zip(ids, count) if fy[part_ == g].min() > 0.75 and fy[part_ == g].max() < 1.15 and np.abs(P[corner[part_[face] == g], 0]).max() < 0.25)[1]
bare = part_ != briefs; print('briefs removed:', int((~bare).sum()), 'faces of', len(size)); corner, cuv, size = corner[bare[face]], cuv[bare[face]], size[bare]
kept = np.unique(corner); renum = np.zeros(len(P), int); renum[kept] = np.arange(len(kept)); corner = renum[corner]; P, W = P[kept], W[kept]
# Close the pinholes they were hiding: walk each open edge loop and fill it
start, face, nxt = layout(size); edges = set(zip(corner.tolist(), corner[nxt].tolist())); follow = {}
for i, (p, q) in enumerate(zip(corner.tolist(), corner[nxt].tolist())):
    if (q, p) not in edges and 0.74 < P[p, 1] < 1.16 and abs(P[p, 0]) < 0.26: follow.setdefault(p, []).append((q, i))
loops = []
while follow:
    first = p = next(iter(follow)); loop = []
    while p in follow:
        q, i = follow[p].pop(); loop.append((p, i))
        if not follow[p]: del follow[p]
        p = q
        if p == first: break
    if p == first and 3 <= len(loop) <= 60: loops.append(loop)
for loop in loops:
    ids = [x[0] for x in loop]; c = len(P); P = np.concatenate([P, P[ids].mean(0)[None]]); W = np.concatenate([W, W[ids].mean(0)[None]])
    for (p, i), (q, _) in zip(loop, loop[1:] + loop[:1]): corner = np.concatenate([corner, [q, p, c]]); cuv = np.concatenate([cuv, cuv[[i] * 3]]); size = np.append(size, 3)
print('pinholes closed:', [(len(l), P[[x[0] for x in l]].mean(0).round(3).tolist()) for l in loops])
start, face, nxt = layout(size); link = np.unique(np.sort(np.stack([corner, corner[nxt]], 1), 1), axis=0); link = np.concatenate([link, link[:, ::-1]]); links_n = np.maximum(np.bincount(link[:, 0], minlength=len(P)), 1)
mean = lambda A: np.stack([np.bincount(link[:, 0], weights=A[link[:, 1], c], minlength=len(P)) for c in range(A.shape[1])], 1) / links_n[:, None]
def grow(m, rings):
    for _ in range(rings): m = m | (np.bincount(link[:, 0], weights=m[link[:, 1]], minlength=len(P)) > 0)
    return m
# The skin that was under them is painted black. Cloth is dark and grey; skin in shadow is dark but brown
fcol = skin[texel(np.stack([np.bincount(face, weights=cuv[:, c]) for c in (0, 1)], 1) / size[:, None])]; fmid = np.stack([np.bincount(face, weights=P[corner, c]) for c in range(3)], 1) / size[:, None]
cloth_f = (fcol.mean(1) < 85) & (np.ptp(fcol, axis=1) < 26) & (fmid[:, 1] > 0.76) & (fmid[:, 1] < 1.14) & (np.abs(fmid[:, 0]) < 0.24)
cloth = np.zeros(len(P), bool); cloth[corner[cloth_f[face]]] = True; cloth = ~grow(~grow(cloth, 2), 2)
soft = grow(cloth, 3).astype(float)[:, None]
for _ in range(4): soft = mean(soft)
for _ in range(60): P = P + (mean(P) - P) * 0.50 * soft; P = P - (mean(P) - P) * 0.515 * soft                      # smooth and plain, same volume
for _ in range(6): W = W + (mean(W) - W) * 0.5 * soft                                                              # and it bends as one piece
W /= W.sum(1, keepdims=True)
# His own skin tone, spread inward from the skin around it
keep = ~grow(cloth, 4); tone = np.stack([np.bincount(corner, weights=skin[texel(cuv)][:, c], minlength=len(P)) for c in range(3)], 1) / np.maximum(np.bincount(corner, minlength=len(P)), 1)[:, None]
ring = grow(~keep, 4) & keep & (tone.mean(1) > 95); base = np.median(tone[ring], 0); fill = np.where(keep[:, None], tone, base)
for _ in range(2500): fill = np.where(keep[:, None], fill, mean(fill))
fill = np.where(keep[:, None], tone, fill * 0.45 + base * 0.55); cover = grow(cloth, 3).astype(float)[:, None]
for _ in range(3): cover = np.maximum(mean(cover), cloth[:, None])
paint = np.where((np.bincount(face, weights=cover[corner, 0]) > 0.01))[0]; painted = np.zeros(len(size), bool); painted[paint] = True
def raster(fs, spread, visit):
    for f in fs:
        idx = np.arange(start[f], start[f] + size[f])
        for j in range(1, size[f] - 1):
            t = idx[[0, j, j + 1]]; q = cuv[t] * PX - 0.5; d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
            if abs(d) < 1e-6: continue
            x0, y0 = np.maximum(np.floor(q.min(0) - spread).astype(int), 0); x1, y1 = np.minimum(np.ceil(q.max(0) + spread).astype(int), PX - 1)
            if x1 < x0 or y1 < y0: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); l1 = ((gx - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (gy - q[0, 1])) / d; l2 = ((q[1, 0] - q[0, 0]) * (gy - q[0, 1]) - (gx - q[0, 0]) * (q[1, 1] - q[0, 1])) / d
            L = np.stack([1 - l1 - l2, l1, l2], -1); edge = np.array([np.linalg.norm(q[(m + 1) % 3] - q[(m + 2) % 3]) for m in range(3)]) / abs(d)   # weight lost per pixel outside
            hit = (L >= -spread * edge - 1e-6).all(-1); visit(gy[hit], gx[hit], np.clip(L[hit], 0, 1), corner[t])
taken = np.zeros((PX, PX), bool)
def others(y, x, L, t): taken[y, x] = True
raster(np.where(~painted)[0], 0, others); result, grain = skin.copy(), np.random.default_rng(3).normal(0, 2.2, (PX, PX, 1))
def colour(spill):
    def visit(y, x, L, t):
        if spill: ok = ~taken[y, x]; y, x, L = y[ok], x[ok], L[ok]
        L = L / L.sum(1, keepdims=True); m = np.clip(L @ cover[t], 0, 1); result[y, x] = skin[y, x] * (1 - m) + (L @ fill[t] + grain[y, x]) * m
        if not spill: taken[y, x] = True
    return visit
raster(paint, 0, colour(False)); raster(paint, 5, colour(True)); skin = np.clip(result, 0, 255)
print('repainted', int(cloth.sum()), 'points in skin tone', base.round())

# ---------- Softer knees: the bend spreads over more skin, so the outside does not fold through itself ----------
for s_ in 'LR':
    near = 1 - smooth(0.075, 0.14, np.linalg.norm(P - JOINT[f'shin{s_}'], axis=1))
    for _ in range(45): W = W + (mean(W) - W) * (0.8 * near)[:, None]
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

# ---------- One Catmull-Clark step: smoother outlines, finer borders for the muscle colours ----------
start = np.concatenate([[0], np.cumsum(size)[:-1]]); face = np.repeat(np.arange(len(size)), size); pos = np.arange(len(corner)) - start[face]
nxt = start[face] + (pos + 1) % size[face]; prv = start[face] + (pos - 1) % size[face]; n, f = len(P), len(size)
A = np.concatenate([P, W], 1); add = lambda idx, val, m: np.stack([np.bincount(idx, weights=val[:, c], minlength=m) for c in range(val.shape[1])], 1)
centre = add(face, A[corner], f) / size[:, None]
E, inv, cnt = np.unique(np.sort(np.stack([corner, corner[nxt]], 1), 1), axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1)
mids = A[E].mean(1); edge = np.where((cnt == 2)[:, None], (mids * 2 + add(inv, centre[face], len(E))) / 4, mids)
val = np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]; fc = np.maximum(np.bincount(corner, minlength=n), 1)[:, None]
moved = (add(corner, centre[face], n) / fc + 2 * add(E.ravel(), np.repeat(mids, 2, 0), n) / val + (val - 3) * A) / val
fixed = np.zeros(n, bool); fixed[E[cnt != 2].ravel()] = True; moved[fixed] = A[fixed]
allv = np.concatenate([moved, centre, edge]); P, W = allv[:, :3], np.maximum(allv[:, 3:], 0); W[W < 0.004] = 0; W /= W.sum(1, keepdims=True)
Q = np.stack([corner, inv + n + f, face + n, inv[prv] + n + f], 1)
fuv = add(face, cuv, f) / size[:, None]; quv = np.stack([cuv, (cuv + cuv[nxt]) / 2, fuv[face], (cuv[prv] + cuv) / 2], 1)
def normals(P, Q):
    nn = np.zeros_like(P); a = np.cross(P[Q[:, 2]] - P[Q[:, 0]], P[Q[:, 3]] - P[Q[:, 1]])
    for c in range(4): np.add.at(nn, Q[:, c], a)
    return unit(nn)
N = normals(P, Q); on_skin = np.ones(len(P), bool)

# ---------- Muscles: a 0–1 mask per muscle, from where a point sits in the rest pose ----------
def along(p, a, b):
    """How far along a→b (0–1), and the part of p perpendicular to it."""
    d = b - a; t = ((p - a) @ d) / (d @ d); return t, p - a - t[:, None] * d
def angle(r, axis, front):
    """Angle around the limb from `front`, 0–180°."""
    ax = unit(axis); f = unit(front - (front @ ax) * ax); u = unit(r); return np.degrees(np.arccos(np.clip(u @ f, -1, 1)))
X, Y, Z = P.T; ax_ = np.abs(X)
owner = lambda *bs: sum(W[:, BONES.index(b)] for b in bs)
torso = owner('pelvis', 'spine1', 'spine2', 'chest', 'clavL', 'clavR', 'neck')
M = {k: np.zeros(len(P)) for k in ('chest', 'front_delt', 'side_delt', 'rear_delt', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'lats',
     'traps', 'rhomboids', 'lower_back', 'glutes', 'hip_abductors', 'hip_flexors', 'quads', 'adductors', 'hamstrings', 'calves', 'shins')}
def put(name, m): M[name] = np.maximum(M[name], np.clip(m, 0, 1))
front_n = N[:, 2]
for s, sg in (('L', 1), ('R', -1)):
    sh, el, wr = JOINT[f'arm{s}'], JOINT[f'fore{s}'], JOINT[f'hand{s}']; side = smooth(-0.01, 0.01, X * sg)
    up = el - sh; flex = wr - el                       # the forearm bends toward the biceps side
    t, r = along(P, sh, el); a = angle(r, up, flex); near = smooth(0.35, 0.6, owner(f'arm{s}') + owner(f'fore{s}') * (t < 1.02))
    put('biceps', near * band(t, 0.30, 0.93, 0.05) * (1 - smooth(52, 68, a)))
    put('triceps', near * band(t, 0.24, 0.95, 0.05) * smooth(88, 104, a))
    # Deltoid: a cap over the shoulder that narrows to a point a third of the way down the arm
    out = unit(np.array([sg * 1.0, 0.35, 0.0])); rel = P - sh; arm_ish = smooth(0.12, 0.4, owner(f'arm{s}', f'clav{s}')) * side
    lat = unit(rel) @ out; reach = 1 - smooth(0.36, 0.46, t); spread = smooth(-0.30 + 0.9 * np.clip(t, 0, 1), -0.10 + 0.9 * np.clip(t, 0, 1), lat)
    inward = smooth(-0.045, -0.02, (P - sh) @ np.array([sg, 0, 0])); below = 1 - smooth(0.0, 0.05, -(P - sh)[:, 1] - 0.10 - 0.35 * t)
    cap = arm_ish * reach * spread * inward * below; fz = rel[:, 2]
    put('front_delt', cap * smooth(0.012, 0.028, fz)); put('side_delt', cap * band(fz, -0.022, 0.02, 0.008)); put('rear_delt', cap * (1 - smooth(-0.03, -0.014, fz)))
    t, r = along(P, el, wr)
    put('forearms', smooth(0.4, 0.6, owner(f'fore{s}', f'twist{s}', f'arm{s}')) * band(t, 0.06, 0.78, 0.05))
    # Legs
    h, k, an = JOINT[f'thigh{s}'], JOINT[f'shin{s}'], JOINT[f'foot{s}']; fwd = np.array([0, 0, 1.0])
    t, r = along(P, h, k); a = angle(r, k - h, fwd); inner = (unit(r) @ np.array([-sg, 0, 0.0])); leg = smooth(0.4, 0.6, owner(f'thigh{s}') + owner(f'shin{s}') * (t < 1.03)) * side
    put('quads', leg * band(t, 0.10, 0.985, 0.03) * (1 - smooth(84, 98, a + 26 * smooth(0.45, 0.0, t) * smooth(0.1, 0.8, inner))))
    put('hamstrings', leg * band(t, 0.20, 0.86 + 0.12 * np.abs(unit(r) @ np.array([1.0, 0, 0])), 0.04) * smooth(106, 122, a))
    put('adductors', leg * band(t, 0.02, 0.62, 0.05) * smooth(0.45, 0.65, inner) * band(a, 62, 128, 8))
    t, r = along(P, k, an); a = angle(r, an - k, fwd); shin = smooth(0.4, 0.6, owner(f'shin{s}'))
    put('calves', shin * band(t, 0.03, 0.53 + 0.09 * np.abs(unit(r) @ np.array([1.0, 0, 0])), 0.05) * smooth(72, 88, a)); put('shins', shin * band(t, 0.08, 0.75, 0.05) * (1 - smooth(48, 62, a)))
    # Hips
    c = np.array([sg * 0.085, h[1] - 0.035, h[2] - 0.075]); d = (P - c) / np.array([0.105, 0.108, 0.13])
    put('glutes', side * (1 - smooth(0.92, 1.08, np.linalg.norm(d, axis=1))) * (1 - smooth(-0.02, 0.012, Z - h[2])))
    c = np.array([sg * 0.165, h[1] + 0.045, h[2]]); d = (P - c) / np.array([0.07, 0.085, 0.08]); put('hip_abductors', side * (1 - smooth(0.9, 1.1, np.linalg.norm(d, axis=1))))
    c = np.array([sg * 0.095, h[1] + 0.005, h[2] + 0.1]); d = (P - c) / np.array([0.055, 0.075, 0.08]); put('hip_flexors', side * (1 - smooth(0.9, 1.1, np.linalg.norm(d, axis=1))))
# Torso landmarks
neck, waist = JOINT['neck'], JOINT['thighL'] + [0, 0.005, 0]; ch = neck[1] - waist[1]; v = (Y - waist[1]) / ch   # 0 at the waist, 1 at the neck base
sx = JOINT['armL'][0]; u = ax_ / sx                                                                        # 0 midline, 1 shoulder joint
is_front, is_back = smooth(-0.05, 0.15, front_n), smooth(0.05, -0.15, front_n)
pec_low = 0.565 + 0.10 * smooth(0.55, 1.05, u); pec_top = 0.915 - 0.10 * smooth(0.45, 1.05, u)
put('chest', torso * is_front * smooth(pec_low - 0.018, pec_low + 0.018, v) * (1 - smooth(pec_top - 0.03, pec_top + 0.03, v)) * band(u, 0.05, 1.02, 0.03))
ab_edge = 0.10 + 0.24 * smooth(-0.10, 0.16, v) + 0.12 * smooth(0.10, 0.40, v) - 0.03 * smooth(0.42, 0.56, v)   # narrows to a V at the bottom
put('abs', torso * is_front * band(v, -0.03, 0.555 + 0.045 * smooth(0.05, 0.4, u), 0.025) * (1 - smooth(ab_edge - 0.02, ab_edge + 0.05, u)))
put('obliques', torso * band(v, 0.11 + 0.10 * smooth(0.45, 0.9, u), 0.50 - 0.10 * smooth(0.6, 1.0, u), 0.05) * smooth(ab_edge - 0.03, ab_edge + 0.02, u) * smooth(-0.35, 0.0, front_n))
low_edge, high_edge = 0.17 + 0.25 * smooth(0.12, 0.80, u), 0.50 + 0.26 * u       # a V from the low spine up to the armpit
put('lats', torso * smooth(0.12, -0.08, front_n - 0.45 * smooth(0.45, 0.62, v) * smooth(0.7, 0.95, u)) * smooth(-0.03, 0.03, v - low_edge) * (1 - smooth(-0.025, 0.025, v - high_edge)) * smooth(0.07, 0.14, u))
put('traps', torso * is_back * (v > 0.3) * (1 - smooth(-0.03, 0.03, u - np.interp(v, [0.36, 0.62, 0.84, 0.95, 1.05, 1.25], [0.02, 0.26, 0.86, 0.62, 0.34, 0.26]))))
put('traps', torso * band(v, 0.93, 1.16, 0.03) * (1 - smooth(0.66, 0.78, u + 1.6 * np.clip(v - 0.95, 0, 1))) * (1 - smooth(0.2, 0.5, front_n)))
put('rhomboids', torso * is_back * band(v, 0.55, 0.84, 0.03) * (1 - smooth(0.62, 0.74, u)))
put('lower_back', torso * is_back * band(v, -0.02, 0.36, 0.03) * (1 - smooth(0.24, 0.32, u)))
# ---------- Definition: each muscle swells into a soft dome and is cut in along its border ----------
DEFINE = 0.35   # the model already has muscle shape; this only sharpens it
nbr = np.concatenate([Q[:, [k, (k + 1) % 4]] for k in range(4)] + [Q[:, [(k + 1) % 4, k]] for k in range(4)]); deg = np.bincount(nbr[:, 0], minlength=len(P))
def blur(m, times):
    for _ in range(times): m = 0.4 * m + 0.6 * np.bincount(nbr[:, 0], weights=m[nbr[:, 1]], minlength=len(P)) / deg
    return m
SWELL = {'chest': 14, 'front_delt': 8, 'side_delt': 9, 'rear_delt': 8, 'biceps': 11, 'triceps': 11, 'forearms': 4, 'obliques': 3, 'lats': 12, 'traps': 7, 'lower_back': 5,
         'quads': 11, 'adductors': 4, 'hamstrings': 9, 'calves': 9, 'shins': 2}   # millimetres at the middle
CUT = {'chest': 3.4, 'front_delt': 1.2, 'side_delt': 1.6, 'rear_delt': 1.4, 'biceps': 2.6, 'triceps': 2.2, 'lats': 1.8, 'traps': 1.2, 'quads': 1.8, 'hamstrings': 1.2, 'calves': 1.8, 'obliques': 1.6}
push = np.zeros(len(P))
for k, mm in SWELL.items(): push += mm * blur(M[k], 14) ** 1.3 * M[k]
for k, mm in CUT.items(): m = blur(M[k], 2); push -= mm * (4 * m * (1 - m)) ** 2
# Six-pack: a line down the middle and three across, with a pad between each
pad = blur(M['abs'], 1); rows = [0.17, 0.315, 0.445]
line = np.maximum(1 - smooth(0.002, 0.013, ax_), sum((1 - smooth(0.004, 0.024, np.abs(v - r - 0.035 * u))) for r in rows) * (1 - smooth(0.30, 0.42, u)))
push += pad * (5.5 * (1 - line) - 2.2 * line) - 2.4 * (4 * pad * (1 - pad)) ** 2 * (v > 0.12)
# Outer thigh, inner teardrop and the line between them; the split of the calf; the spine's groove
for s, sg in (('L', 1), ('R', -1)):
    h, k, an = JOINT[f'thigh{s}'], JOINT[f'shin{s}'], JOINT[f'foot{s}']; side = smooth(-0.01, 0.01, X * sg)
    t, r = along(P, h, k); lateral = (unit(r) @ np.array([sg, 0, 0.0])); q = M['quads'] * side
    push += q * band(t, 0.62, 0.95, 0.06) * smooth(0.25, 0.7, -lateral) * 6 + q * band(t, 0.30, 0.82, 0.10) * smooth(0.35, 0.8, lateral) * 4
    push -= q * band(t, 0.25, 0.88, 0.08) * (np.exp(-((lateral - 0.42) / 0.10) ** 2) + np.exp(-((lateral + 0.38) / 0.10) ** 2)) * 2.4
    t, r = along(P, k, an); push -= M['calves'] * side * band(t, 0.10, 0.50, 0.08) * np.exp(-((unit(r) @ np.array([1.0, 0, 0])) / 0.13) ** 2) * 2.0
push -= torso * is_back * band(v, 0.05, 0.95, 0.08) * (1 - smooth(0.003, 0.026, ax_)) * 2.6
push[~on_skin] = 0
P = P + N * (push * DEFINE * 0.001)[:, None]
own = normals(P, Q); N = own


for k in M: M[k] = blur(M[k], 5)   # soft borders, so the colour melts into the skin

# Creases: how far a point sits below its neighbours, so the shader can darken the lines between muscles
near = np.stack([np.bincount(nbr[:, 0], weights=P[nbr[:, 1], c], minlength=len(P)) for c in range(3)], 1) / deg[:, None]
crease = np.clip(blur(((near - P) * N).sum(1), 2) / 0.0008, -1, 1)

# ---------- Eyes: two small balls that move with the head ----------
eyes = []
for g in geos[1:]:
    ep, ec, eu, es = mesh(g); model = next(b for kd, a, b, *_ in links if kd == 'OO' and a == g[1][0])
    lcl = {p[1][0]: np.array(p[1][4:7], float) for p in kid(next(o for o in objects if o[1][0] == model), 'Properties70')[2] if p[1][0].startswith('Lcl')}
    rx, ry, rz = np.radians(lcl.get('Lcl Rotation', np.zeros(3))); c, s = np.cos, np.sin
    R = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]]) @ np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]) @ np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]])
    g_ = np.eye(4); g_[:3, :3] = R * lcl.get('Lcl Scaling', np.ones(3)); g_[:3, 3] = lcl.get('Lcl Translation', np.zeros(3))
    ep = fit(to(bind['Head'] @ g_, ep)); ep[:, 2] -= zc; st = np.concatenate([[0], np.cumsum(es)[:-1]])
    tris = np.concatenate([[[a, a + j, a + j + 1] for j in range(1, m - 1)] for a, m in zip(st, es)]); eyes.append((ep[ec], unit(ep[ec] - ep.mean(0)), eu, tris)); print('eye', ep.mean(0).round(3), np.ptp(ep, 0).round(3))

# ---------- Write ----------
# A point on a texture seam is stored once per side
key = np.concatenate([Q.reshape(-1, 1), np.round(quv.reshape(-1, 2) * 8192).astype(int)], 1)
u, first, idx = np.unique(key, axis=0, return_index=True, return_inverse=True); at = u[:, 0]; UV = quv.reshape(-1, 2)[first]; q = idx.reshape(-1, 4)
tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]], 1).reshape(-1, 3)
Pv, Nv, Wv, cv = P[at], N[at], W[at], crease[at]; part = np.zeros(len(at), int); Mv = {k_: M[k_][at] for k_ in M}
for ep, en, eu, tris in eyes:
    tri = np.concatenate([tri, tris + len(Pv)]); w = np.zeros((len(ep), len(BONES))); w[:, BONES.index('head')] = 1
    Pv, Nv, Wv, UV, cv, part = np.concatenate([Pv, ep]), np.concatenate([Nv, en]), np.concatenate([Wv, w]), np.concatenate([UV, eu]), np.concatenate([cv, np.zeros(len(ep))]), np.concatenate([part, np.ones(len(ep), int)])
    Mv = {k_: np.concatenate([m, np.zeros(len(ep))]) for k_, m in Mv.items()}
top4 = np.argsort(-Wv, 1)[:, :4]; w4 = np.take_along_axis(Wv, top4, 1); w4 /= w4.sum(1, keepdims=True)
wq = np.round(w4 * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
lo, hi = Pv.min(0), Pv.max(0); names = list(M)
arrays = [('position', np.round((Pv - lo) / (hi - lo) * 65535).astype('<u2')), ('normal', np.round(Nv * 127).astype('i1')), ('bone', top4.astype('u1')), ('weight', wq.astype('u1')),
          ('uv', np.round(np.clip(UV, 0, 1) * 65535).astype('<u2')), ('part', part.astype('u1')), ('crease', np.round(cv * 127).astype('i1')),
          ('muscle', np.round(np.stack([Mv[k_] for k_ in names]) * 255).astype('u1')), ('index', tri.astype('<u4'))]
head = {'vertices': len(Pv), 'triangles': len(tri), 'lo': lo.round(5).tolist(), 'hi': hi.round(5).tolist(), 'bones': BONES,
        'joints': {k_: v_.round(5).tolist() for k_, v_ in JOINT.items()}, 'muscles': names, 'arrays': {}}
blob = b''
for k_, a in arrays:
    blob += b'\0' * (-len(blob) % 4); head['arrays'][k_] = [len(blob), a.size]; blob += a.tobytes()
h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(OUT + '/man.bin', 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + blob, 9, mtime=0))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{PX}x{PX}', '-i', '-', '-q:v', '3', f'{OUT}/skin.jpg'], input=skin.round().astype('u1').tobytes(), check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/textures/Olho_BaseColor.png', '-vf', 'scale=256:-1:flags=lanczos', '-q:v', '3', f'{OUT}/eye.jpg'], check=True)
print(len(Pv), 'vertices', len(tri), 'triangles', os.path.getsize(OUT + '/man.bin'), 'bytes')
