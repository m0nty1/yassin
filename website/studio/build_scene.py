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
OUT = SITE / 'img' / 'museum'; OUT.mkdir(parents=True, exist_ok=True)

# ---------- the building, in metres ----------
NAVE_W = 5.0        # half width of the great hall
NAVE_H = 26.0       # Ayman, design editor (13 Dec)
WALL_T = .6
ROOM_D = 9.0        # gallery depth used for hanging; studio.js widens the rooms to 14 m (Ayman, design editor, 13 Dec) and spreads the works
ROOM_L = 12.0       # gallery length, along the hall
ROOM_H = 16.0    # Ayman, design editor (13 Dec): very high gallery ceilings
ROOM_GAP = 5.0      # solid wall between two galleries
FIRST = 4.0         # hall before the first gallery
LOBBY = 8.0
GAP, EDGE = 1.15, .9  # air between works, and at the wall ends
ORDER = ['egypt', 'people', 'stories', 'places', 'flowers', 'animals', 'dreams']  # the visit, theme by theme

# ---------- how big each work hangs ----------
def hang_size(w):
    a = w['w'] / w['h']
    m = re.match(r'\s*(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)', str(w.get('size') or ''))
    if m:  # the real size in cm; the catalogue does not say which side is the width, so follow the picture
        p, q = float(m.group(1)) / 100, float(m.group(2)) / 100
        W, H = (max(p, q), min(p, q)) if a >= 1 else (min(p, q), max(p, q))
        if abs(W / H - a) > .25 * a: H = W / a  # the photo is cropped differently: keep the picture's shape
    else:
        long_side = 1.35
        W, H = (long_side, long_side / a) if a >= 1 else (long_side * a, long_side)
    k = max(1, 1.0 / max(W, H))            # small works are shown a little larger so they read on a screen
    k = min(k, 3.0 / (H * k) * k if H * k > 3.0 else k)
    return round(W * k, 3), round(H * k, 3)

slug = lambda t: re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')
items = []
for w in WORKS:
    W, H = hang_size(w)
    items.append(dict(id=w['id'], title=w.get('en') or '', ar=w.get('ar') or '', cat=w.get('cat') or '', year=str(w.get('year') or ''),
                      size=w.get('size') or '', med=w.get('med') or '', src=w['src'], tex='img/museum/' + slug(w['id']), w=W, h=H))
rest = sorted(items, key=lambda i: ORDER.index(i['cat']) if i['cat'] in ORDER else len(ORDER))  # stable: keeps the Works order inside a theme

# ---------- fill the galleries wall by wall ----------
def fill(queue, length):
    row, used = [], EDGE * 2 - GAP
    while queue and used + GAP + queue[0]['w'] <= length:
        used += GAP + queue[0]['w']; row.append(queue.pop(0))
    return row
MIN_ROOM = 5        # fewer works than this never get a gallery of their own: the gallery before them grows to take them
MAX_L = 26.0
def hang(k, s, z0, L, queue):
    """Hangs works from the front of the queue on the three walls of gallery k, and takes them off the queue."""
    x0 = s * (NAVE_W + WALL_T)
    walls = [  # (length, start point, direction along the wall, facing)
        (ROOM_D, (x0, z0), (s, 0), math.pi),
        (L, (x0 + s * ROOM_D, z0), (0, -1), -s * math.pi / 2),
        (ROOM_D, (x0 + s * ROOM_D, z0 - L), (-s, 0), 0.0),
    ]
    n0 = len(queue)
    for length, (px, pz), (dx, dz), rot in walls:
        row = fill(queue, length)
        if not row and queue and length == L: row = [queue.pop(0)]  # a work wider than the rule still gets the long wall
        if not row: continue
        gap = (length - sum(i['w'] for i in row)) / (len(row) + 1)
        t = gap
        for i in row:
            c = t + i['w'] / 2; t += i['w'] + gap
            nx, nz = math.sin(rot), math.cos(rot)
            y = 1.55 if i['h'] <= 2.1 else .45 + i['h'] / 2
            i.update(x=round(px + dx * c + nx * .04, 3), z=round(pz + dz * c + nz * .04, 3), y=round(y, 3), rot=round(rot, 4), room=k)
    return n0 - len(queue)

rooms, queue, k = [], list(rest), 0
nxt = {-1: -FIRST, 1: -FIRST}                 # where the next gallery starts, on each side of the hall
while queue:
    s = -1 if k % 2 == 0 else 1
    z0, L, before = nxt[s], ROOM_L, list(queue)
    if not hang(k, s, z0, L, queue): raise SystemExit('a work fits no wall: ' + queue[0]['id'])
    while 0 < len(queue) < MIN_ROOM and L < MAX_L:   # a few works left over: stretch this gallery along the hall until they fit
        L += .5; queue[:] = before; hang(k, s, z0, L, queue)
    rooms.append(dict(s=s, z0=round(z0, 3), l=L))
    nxt[s] = z0 - L - ROOM_GAP; k += 1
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
    im = Image.open(p).convert('RGB'); w, h = im.size
    for size, suf in ((1024, ''), (512, '-s')):
        f = OUT / f"{slug(i['id'])}{suf}.webp"
        if f.exists() and f.stat().st_mtime >= p.stat().st_mtime: continue
        q = min(1, size / max(w, h)); im.resize((round(w * q), round(h * q)), Image.LANCZOS).save(f, quality=80, method=6)

scene = dict(nave=dict(w=NAVE_W, h=NAVE_H, len=round(LEN, 3), t=WALL_T, lobby=LOBBY),
             room=dict(d=ROOM_D, l=ROOM_L, h=ROOM_H), rooms=rooms,
             works=[{k: v for k, v in i.items() if v != ''} for i in order])
(HERE / 'scene.json').write_text(json.dumps(scene, ensure_ascii=False, separators=(',', ':')))
print(len(order), 'works in', len(rooms), 'galleries; hall', round(LEN, 1), 'm long')
