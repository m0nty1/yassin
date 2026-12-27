#!/usr/bin/env python3
"""Lays out the white museum for studio.js: a long high hall, side galleries off it, and every work
from works.json hung on a wall with air around it. Writes studio/scene.json and the wall textures.
Run: python3 studio/build_scene.py [works.json]   (default: ../works.json)"""
import json, math, pathlib, re, sys
from PIL import Image

HERE = pathlib.Path(__file__).parent
SITE = HERE.parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else SITE / 'works.json'
WORKS = json.load(open(SRC))
# The museum hangs the paintings that are still with Yassin; a sold one stays on the Works page with its Sold Out mark (Ayman, 27 Dec).
WORKS = [w for w in WORKS if not w.get('sold') and (w.get('status') or '') != 'sold'] or WORKS
OUT = SITE / 'img' / 'museum'; OUT.mkdir(parents=True, exist_ok=True)

# ---------- the building, in metres ----------
NAVE_W = 9.0        # half width of the great hall (Ayman, design editor, 13 Dec)
NAVE_H = 26.0       # Ayman, design editor (13 Dec)
WALL_T = .6
ROOM_D = 13.0       # gallery depth (Ayman, 14 Dec: a little smaller; it was 17)
ROOM_L = 12.0       # gallery length, along the hall
ROOM_H = 16.0    # Ayman, design editor (13 Dec): very high gallery ceilings
ROOM_GAP = 5.0      # solid wall between two galleries
FIRST = 4.0         # hall before the first gallery
LOBBY = 8.0
ROOMS = 7           # painting galleries, three hanging walls each
MIN_END = 1.2       # never less air than this between a work and the corner of its wall
ORDER = ['egypt', 'people', 'stories', 'places', 'flowers', 'animals', 'dreams']  # the visit, theme by theme

# ---------- how big each work hangs ----------
DEFAULT_LONG = 1.0  # a work with no size in the catalogue hangs with its long side at 1 m, until its real size is filled in in the dashboard
def hang_size(w):
    """Real size when the catalogue has it (Ayman, 13 Dec: show the works at their real sizes), never blown up or shrunk."""
    a = w['w'] / w['h']
    m = re.match(r'\s*(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)', str(w.get('size') or ''))
    if m:  # the real size in cm; the catalogue does not say which side is the width, so follow the picture
        p, q = float(m.group(1)) / 100, float(m.group(2)) / 100
        W, H = (max(p, q), min(p, q)) if a >= 1 else (min(p, q), max(p, q))
        if abs(W / H - a) > .25 * a:  # the photo is cropped differently: keep the real long side and the picture's shape
            W, H = (W, W / a) if a >= 1 else (H * a, H)
        real = True
    else:
        W, H = (DEFAULT_LONG, DEFAULT_LONG / a) if a >= 1 else (DEFAULT_LONG * a, DEFAULT_LONG)
        real = False
    return round(W, 3), round(H, 3), real

slug = lambda t: re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')
items = []
for w in WORKS:
    W, H, real = hang_size(w)
    items.append(dict(id=w['id'], title=w.get('en') or '', ar=w.get('ar') or '', cat=w.get('cat') or '', year=str(w.get('year') or ''),
                      size=w.get('size') or '', med=w.get('med') or '', src=w['src'], tex='img/museum/' + slug(w['id']), w=W, h=H, real=real))
rest = sorted(items, key=lambda i: ORDER.index(i['cat']) if i['cat'] in ORDER else len(ORDER))  # stable: keeps the Works order inside a theme

# ---------- every work on a wall, the same air between them everywhere (Ayman, 13 Dec) ----------
# The works keep their order (theme by theme) and are dealt out over every hanging wall of every gallery, with one and the same gap between
# two neighbours on every wall of the museum, each row centred on its wall: no crowded wall, no empty one.
rooms, walls = [], []
nxt = {-1: -FIRST, 1: -FIRST}                 # where the next gallery starts, on each side of the hall
for k in range(ROOMS):
    s = -1 if k % 2 == 0 else 1
    z0, L = nxt[s], ROOM_L
    x0 = s * (NAVE_W + WALL_T)
    walls += [  # (gallery, length, start point, direction along the wall, facing)
        (k, ROOM_D, (x0, z0), (s, 0), math.pi),
        (k, L, (x0 + s * ROOM_D, z0), (0, -1), -s * math.pi / 2),
        (k, ROOM_D, (x0 + s * ROOM_D, z0 - L), (-s, 0), 0.0),
    ]
    rooms.append(dict(s=s, z0=round(z0, 3), l=L))
    nxt[s] = z0 - L - ROOM_GAP
n, m = len(rest), len(walls)
if n < m: raise SystemExit('fewer works than walls')
pre = [0.0]
for i in rest: pre.append(pre[-1] + i['w'])
def deal(g):
    """With g metres between two works, deal the works over the walls so the air left at the two ends of each wall is as close to g as it can be.
    Returns (how far off the worst wall end is, the cuts, the end margins)."""
    INF = float('inf')
    end = lambda j, a, b: (walls[j][1] - (pre[b] - pre[a]) - (b - a - 1) * g) / 2
    best = [[INF] * (n + 1) for _ in range(m + 1)]; cut = [[0] * (n + 1) for _ in range(m + 1)]; best[0][0] = 0
    for j in range(m):
        for a in range(n):
            if best[j][a] == INF: continue
            for b in range(a + 1, n + 1):
                e = end(j, a, b)
                if e < max(MIN_END, g / 2): break
                c = best[j][a] + (e - g) ** 2
                if c < best[j + 1][b]: best[j + 1][b] = c; cut[j + 1][b] = a
    if best[m][n] == INF: return INF, None, None
    cuts, b = [], n
    for j in range(m, 0, -1): a = cut[j][b]; cuts.append((a, b)); b = a
    cuts.reverse()
    ends = [end(j, a, b) for j, (a, b) in enumerate(cuts)]
    return max(abs(e - g) for e in ends), cuts, ends
tries = [(deal(g / 20), g / 20) for g in range(20, 81)]       # 1 m to 4 m, every 5 cm
(off, cuts, ends), GAP = min(tries, key=lambda t: t[0][0])
if cuts is None: raise SystemExit('the works do not fit the walls')
for (k, length, (px, pz), (dx, dz), rot), (a, b), e in zip(walls, cuts, ends):
    t = e
    for i in rest[a:b]:
        c = t + i['w'] / 2; t += i['w'] + GAP
        nx, nz = math.sin(rot), math.cos(rot)
        y = 1.55 if i['h'] <= 2.1 else .45 + i['h'] / 2
        i.update(x=round(px + dx * c + nx * .04, 3), z=round(pz + dz * c + nz * .04, 3), y=round(y, 3), rot=round(rot, 4), room=k)
print('air between two works: %.2f m everywhere; at the wall ends %.2f to %.2f m; works per wall: %s' % (GAP, min(ends), max(ends), ' '.join(str(b - a) for a, b in cuts)))
# the clothing gallery: a room of its own with no paintings, at the end of the shorter side
# it is as long as its pieces need: they hang on an oval ring, and each one gets WEAR_GAP metres of it to itself
WEAR_GAP, WEAR_OFF = 1.9, 2.3                # WEAR_OFF: from the ring to the walls, where people walk and stand at the mirrors
WEAR_D, WEAR_H, WEAR_MAX = 14.0, 9.0, 32.0   # a bigger room than the painting galleries: deeper, and much higher
def wear_len():
    try: n = len(json.loads((SITE / 'clothing.json').read_text()))
    except Exception: n = 0
    a, L = WEAR_D / 2 - WEAR_OFF, ROOM_L
    while L < WEAR_MAX:
        b = L / 2 - WEAR_OFF
        if math.pi * (3 * (a + b) - math.sqrt((3 * a + b) * (a + 3 * b))) >= n * WEAR_GAP: break
        L += .5
    return L
s = 1 if nxt[1] >= nxt[-1] else -1
rooms.append(dict(s=s, z0=round(nxt[s], 3), l=wear_len(), d=WEAR_D, h=WEAR_H, kind='wear'))
LEN = max(r['l'] - r['z0'] for r in rooms) + 6.0
order = rest  # no single work is singled out: the end wall of the hall carries only the name

# ---------- textures ----------
for i in order:
    p = SITE / i['src']
    im = Image.open(p)
    if im.mode != 'RGB':  # a round canvas: its cut-out corners take the colour of the wall
        flat = Image.new('RGBA', im.size, (236, 231, 221, 255)); flat.alpha_composite(im.convert('RGBA')); im = flat.convert('RGB')
    w, h = im.size
    for size, suf in ((1024, ''), (512, '-s')):
        f = OUT / f"{slug(i['id'])}{suf}.webp"
        if f.exists() and f.stat().st_mtime >= p.stat().st_mtime: continue
        q = min(1, size / max(w, h)); im.resize((round(w * q), round(h * q)), Image.LANCZOS).save(f, quality=80, method=6)

scene = dict(nave=dict(w=NAVE_W, h=NAVE_H, len=round(LEN, 3), t=WALL_T, lobby=LOBBY),
             room=dict(d=ROOM_D, l=ROOM_L, h=ROOM_H), rooms=rooms,
             works=[{k: v for k, v in i.items() if v != '' and k != 'real'} for i in order])
(HERE / 'scene.json').write_text(json.dumps(scene, ensure_ascii=False, separators=(',', ':')))
print('no size in the catalogue (hung at %g m):' % DEFAULT_LONG, ', '.join(i['id'] for i in order if not i['real']))
print(len(order), 'works in', len(rooms), 'galleries; hall', round(LEN, 1), 'm long')
