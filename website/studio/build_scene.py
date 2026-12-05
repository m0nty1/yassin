#!/usr/bin/env python3
"""Turns the iPhone LiDAR room scan (src/Studio.usdz, Apple RoomPlan) into scene.json for studio.js,
and hangs the paintings on the free wall space. Run: python3 studio/build_scene.py"""
import json, math, pathlib, re, zipfile, io
from PIL import Image

HERE = pathlib.Path(__file__).parent
SITE = HERE.parent
NUM = r'-?[\d.]+(?:e-?\d+)?'

# ---------- read the scan ----------
z = zipfile.ZipFile(HERE / 'src' / 'Studio.usdz')
parts = []
for n in sorted(z.namelist()):
    if not n.startswith('assets/Mesh/') or not n.endswith('.usda'): continue
    t = z.read(n).decode()
    cat = re.search(r'string Category = "([^"]+)"', t).group(1)
    is_open = 'Isopen: True' in cat
    cat = cat.split('(')[0]
    pts = [tuple(map(float, m)) for m in re.findall(rf'\(({NUM}), ({NUM}), ({NUM})\)', re.search(r'point3f\[\] points = \[(.*?)\]', t, re.S).group(1))]
    idx = list(map(int, re.search(r'int\[\] faceVertexIndices = \[(.*?)\]', t, re.S).group(1).split(',')))
    M = [tuple(map(float, r)) for r in re.findall(rf'\(({NUM}), ({NUM}), ({NUM}), ({NUM})\)', re.search(r'matrix4d xformOp:transform = \((.*?)\)\s*\n', t).group(1))]
    group = n.split('/')[3] if '/Walls/' in n else None
    parts.append(dict(name=n.rsplit('/', 1)[1][:-5], cat=cat, open=is_open, local=pts, idx=idx, M=M, group=group))

def world(p, M):
    x, y, zz = p
    return tuple(x * M[0][i] + y * M[1][i] + zz * M[2][i] + M[3][i] for i in range(3))

floor = next(p for p in parts if p['cat'] == 'Floor')
FY = min(world(q, floor['M'])[1] for q in floor['local'])  # floor height: becomes y = 0
for p in parts:
    p['pos'] = [(a, b - FY, c) for a, b, c in (world(q, p['M']) for q in p['local'])]
    ys = [q[1] for q in p['pos']]; p['y0'], p['y1'] = min(ys), max(ys)

walls = [p for p in parts if p['cat'] == 'Wall']
CEIL = round(min(p['y1'] for p in walls if p['y1'] - p['y0'] > 3.6), 3)  # the full-height walls' top

# ---------- 2D helpers (x, z) ----------
ftris = [[(floor['pos'][i][0], floor['pos'][i][2]) for i in floor['idx'][k:k + 3]] for k in range(0, len(floor['idx']), 3)]
def in_tri(p, t):
    (ax, az), (bx, bz), (cx, cz) = t
    d = lambda x1, z1, x2, z2, x3, z3: (x1 - x3) * (z2 - z3) - (x2 - x3) * (z1 - z3)
    d1, d2, d3 = d(*p, ax, az, bx, bz), d(*p, bx, bz, cx, cz), d(*p, cx, cz, ax, az)
    return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))
on_floor = lambda p: any(in_tri(p, t) for t in ftris)

def slice_at(p, h):
    """cut a mesh with the horizontal plane y = h, return 2D segments"""
    segs = []
    for k in range(0, len(p['idx']), 3):
        v = [p['pos'][i] for i in p['idx'][k:k + 3]]
        cut = []
        for a, b in ((v[0], v[1]), (v[1], v[2]), (v[2], v[0])):
            if (a[1] - h) * (b[1] - h) < 0:
                s = (h - a[1]) / (b[1] - a[1]); cut.append((a[0] + s * (b[0] - a[0]), a[2] + s * (b[2] - a[2])))
        if len(cut) == 2 and math.dist(*cut) > 1e-3: segs.append(cut)
    return segs

def cross(p1, p2, q1, q2):
    o = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    return o(p1, p2, q1) * o(p1, p2, q2) < 0 and o(q1, q2, p1) * o(q1, q2, p2) < 0

# collision: walls and closed doors at hip height, furniture at knee and chest height, and the edge of the floor
coll = []
for p in parts:
    if p['cat'] == 'Wall' or (p['cat'] == 'Door' and not p['open']): coll += slice_at(p, 1.0)
    elif p['cat'] not in ('Floor', 'Window', 'Door'): coll += slice_at(p, 0.3) + slice_at(p, 1.25)
edges = {}
for k in range(0, len(floor['idx']), 3):
    t = floor['idx'][k:k + 3]
    for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
        key = tuple(sorted((floor['pos'][a][0::2], floor['pos'][b][0::2])))
        edges[key] = edges.get(key, 0) + 1
coll += [list(k) for k, c in edges.items() if c == 1]
wall_segs = [(p['name'], s) for p in walls for s in slice_at(p, 1.0)]

# furniture boxes (for keeping paintings clear of them)
furn = []
for p in parts:
    if p['cat'] in ('Floor', 'Wall', 'Door', 'Window'): continue
    xs = [q[0] for q in p['local']]; zs = [q[2] for q in p['local']]
    furn.append(dict(cat=p['cat'], M=p['M'], ext=(min(xs), max(xs), min(zs), max(zs)), top=p['y1']))
def furn_top_near(pt, r=0.55):
    """highest furniture top within r metres of a floor point"""
    top = 0
    for f in furn:
        R, T = f['M'], f['M'][3]
        dx, dz = pt[0] - T[0], pt[1] - T[2]
        lx = dx * R[0][0] + dz * R[0][2]; lz = dx * R[2][0] + dz * R[2][2]  # back to local (rows are unit axes)
        ex = max(f['ext'][0] - lx, 0, lx - f['ext'][1]); ez = max(f['ext'][2] - lz, 0, lz - f['ext'][3])
        if math.hypot(ex, ez) < r: top = max(top, f['top'])
    return top

# ---------- free wall space ----------
spans = []
for w in walls:
    M = w['M']; ax = (M[0][0], M[0][2]); nz = (M[2][0], M[2][2])
    T = (M[3][0], M[3][2])
    xs = [q[0] for q in w['local'] if abs(q[2]) < 1e-3]
    x0, x1 = min(xs), max(xs)
    holes = []
    for o in parts:
        if o['group'] == w['group'] and o['cat'] in ('Door', 'Window'):
            proj = [(q[0] - T[0]) * ax[0] + (q[2] - T[1]) * ax[1] for q in o['pos']]
            holes.append((min(proj) - .18, max(proj) + .18))
    top = w['y1']
    for side, off in ((1, 0.0), (-1, -0.16)):
        n = (nz[0] * side, nz[1] * side)
        run, runs = [], []
        x = x0 + .3
        while x <= x1 - .3:
            face = (T[0] + ax[0] * x + nz[0] * off, T[1] + ax[1] * x + nz[1] * off)
            a = (face[0] + n[0] * .03, face[1] + n[1] * .03); b = (face[0] + n[0] * .9, face[1] + n[1] * .9)
            ok = (not any(h0 < x < h1 for h0, h1 in holes) and on_floor(b) and on_floor((face[0] + n[0] * .3, face[1] + n[1] * .3))
                  and not any(cross(a, b, *s) for nm, s in wall_segs if nm != w['name']))
            ft = furn_top_near((face[0] + n[0] * .3, face[1] + n[1] * .3)) if ok else 0
            if ok and ft < 1.15: run.append((x, ft))  # nothing hangs behind tall furniture
            elif run: runs.append(run); run = []
            x += .05
        if run: runs.append(run)
        for r in runs:
            if r[-1][0] - r[0][0] < .8: continue
            spans.append(dict(wall=w['name'], a=r[0][0], b=r[-1][0], ax=ax, n=n, T=T, off=off, nz=nz, top=top, furn=max(f for _, f in r), samples=r))

# ---------- the paintings ----------
P = '../identity/img/'
HANG = [  # (source, title, category) from the Works page; no people paintings here
    ('img/whale.jpg', 'The Whale', 'Animals'), ('img/paperboat.jpg', 'Paper Boat', 'Places'),
    (P + 'p0118.jpg', 'Yellow Flowers', 'Flowers'), (P + 'i2370.jpg', 'Hands and Yellow Flowers', 'Flowers'),
    (P + 'p0104.jpg', 'The Field', 'Places'), (P + 'a107.jpg', 'Street Cat', 'Animals'),
    (P + 'p0105.jpg', 'Stone Head', 'Stone heads'), (P + 'i1839.jpg', 'The Eye', 'Places'),
    (P + 'i2268.jpg', 'Flowers in a Glass', 'Flowers'), (P + 'b50.jpg', 'Dunes', 'Places'),
    (P + 'p0121.jpg', 'Cat and Roses', 'Animals'), (P + 'alex.jpg', 'Stone Head on Red', 'Stone heads'),
    (P + 'b85.jpg', 'The Reeds', 'Places'), (P + 'p0120.jpg', 'Orange Flower', 'Flowers'),
    (P + 'a106.jpg', 'The Bearded Head', 'Stone heads'), (P + 'j83.jpg', 'Blue', 'Places'),
]
slug = lambda t: re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')
out_img = SITE / 'img' / 'studio'; out_img.mkdir(parents=True, exist_ok=True)
works = []
for src, title, cat in HANG:
    im = Image.open(SITE / src).convert('RGB'); w, h = im.size
    for size, suf in ((1024, ''), (512, '-s')):
        k = size / max(w, h); im.resize((round(w * k), round(h * k)), Image.LANCZOS).save(out_img / f'{slug(title)}{suf}.webp', quality=82, method=6)
    a = w / h
    H = 1.05 if a < .8 else .92 if a < 1.25 else .78   # tall works hang taller
    works.append(dict(id='w-' + slug(title), title=title, cat=cat, src=src, tex=f'img/studio/{slug(title)}', w=round(H * a, 3), h=H))

# put the widest works on the longest walls; every wall gets at most what fits with air around it
spans.sort(key=lambda s: -(s['b'] - s['a']))
load = {id(s): [] for s in spans}
used_walls = {}
for wk in sorted(works, key=lambda w: -w['w']):
    best = None
    for s in spans:
        need = sum(x['w'] for x in load[id(s)]) + wk['w'] + .45 * (len(load[id(s)]) + 1)
        if need > s['b'] - s['a']: continue
        score = (s['b'] - s['a'] - need) - 2.5 * len(load[id(s)]) - 1.5 * used_walls.get(s['wall'], 0)
        if best is None or score > best[0]: best = (score, s)
    if best: load[id(best[1])].append(wk); used_walls[best[1]['wall']] = used_walls.get(best[1]['wall'], 0) + 1
    else: print('no wall left for', wk['title'])

hung = []
for s in spans:
    ws = load[id(s)]
    if not ws: continue
    gap = ((s['b'] - s['a']) - sum(w['w'] for w in ws)) / (len(ws) + 1)
    x = s['a'] + gap
    for wk in ws:
        cx = x + wk['w'] / 2; x += wk['w'] + gap
        ftop = max(f for sx, f in s['samples'] if abs(sx - cx) <= wk['w'] / 2 + .1)
        cy = max(1.55, ftop + .2 + wk['h'] / 2)
        if cy + wk['h'] / 2 > min(s['top'], CEIL) - .15: cy = min(s['top'], CEIL) - .15 - wk['h'] / 2
        px = s['T'][0] + s['ax'][0] * cx + s['nz'][0] * s['off'] + s['n'][0] * .035
        pz = s['T'][1] + s['ax'][1] * cx + s['nz'][1] * s['off'] + s['n'][1] * .035
        hung.append(dict(wk, x=round(px, 3), y=round(cy, 3), z=round(pz, 3), rot=round(math.atan2(s['n'][0], s['n'][1]), 4), wall=s['wall']))

# ---------- write ----------
def soup(ps):
    pos, idx = [], []
    for p in ps:
        base = len(pos) // 3
        for q in p['pos']: pos += [round(v, 3) for v in q]
        idx += [i + base for i in p['idx']]
    return dict(pos=pos, idx=idx)
furniture = []
for p in parts:
    if p['cat'] in ('Floor', 'Wall', 'Door', 'Window'): continue
    xs = [q[0] for q in p['local']]; ys = [q[1] for q in p['local']]; zs = [q[2] for q in p['local']]
    R = p['M']; c = world(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2), R)
    furniture.append(dict(cat=p['cat'], c=[round(c[0], 3), round(c[1] - FY, 3), round(c[2], 3)],
                          s=[round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3), round(max(zs) - min(zs), 3)],
                          ax=[round(v, 4) for r in R[:3] for v in r[:3]]))  # local x, y, z axes in world
scene = dict(
    ceil=CEIL,
    floor=soup([floor]), walls=soup(walls),
    doors=[dict(soup([p]), open=p['open']) for p in parts if p['cat'] == 'Door'],
    windows=soup([p for p in parts if p['cat'] == 'Window']),
    furniture=furniture,
    coll=[[round(v, 3) for pt in s for v in pt] for s in coll],
    works=hung,
)
(HERE / 'scene.json').write_text(json.dumps(scene, separators=(',', ':')))
print(len(hung), 'paintings hung;', len(spans), 'free wall spans;', len(coll), 'collision lines; ceiling', CEIL)
for h in hung: print(f"  {h['title']:28s} {h['wall']:7s} {h['w']:.2f}x{h['h']:.2f} y={h['y']}")
