#!/usr/bin/env python3
"""Builds the YASSIN website pages from one shared layout."""
import json, pathlib, re

HERE = pathlib.Path(__file__).parent
MARKS = json.load(open(HERE / 'marks.json'))  # traced from Yassin's own three sketches
_rn = lambda d: re.sub(r'-?\d+\.\d+', lambda m: str(round(float(m.group()))), d)
for _m in MARKS.values(): _m['paths'] = [_rn(p) for p in _m['paths']]
MARK = MARKS['IMG_1002']  # the Pharaonic profile = the logo
MW, MH, MD = MARK['w'], MARK['h'], ' '.join(MARK['paths'])
SYMBOL = (f'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="mk" viewBox="0 0 {MW} {MH}"><path d="{MD}" fill-rule="evenodd"/></symbol>'
          + '<defs>' + ''.join(f'<path id="mf-{k}" d="{" ".join(m["paths"])}" fill-rule="evenodd"/>' for k, m in MARKS.items()) + '</defs></svg>\n')
def mark(cls='mk'):
    return f'<svg class="{cls}" viewBox="0 0 {MW} {MH}" aria-hidden="true"><use href="#mk"/></svg>'
UID = [0]
def drawn_mark(key='IMG_1002', cls='ld'):
    m = MARKS[key]; w, h, ps = m['w'], m['h'], m['paths']; UID[0] += 1; mid = f'mm{UID[0]}'
    n = len(ps)
    strokes = ''.join(f'<path d="{d}" pathLength="1" style="--d:{i*min(.09, 1.6/n):.3f}s;--s:{i/n*.55:.3f}"/>' for i, d in enumerate(ps))
    return (f'<svg class="mk draw {cls}" viewBox="0 0 {w} {h}" aria-hidden="true"><defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-30" y="-30" width="{w+60}" height="{h+60}">'
            f'<g fill="none" stroke="#fff" stroke-width="64" stroke-linecap="round" stroke-linejoin="round">{strokes}</g></mask></defs>'
            f'<use href="#mf-{key}" mask="url(#{mid})"/></svg>')
def stamp():
    sc = 200 / MH
    return (f'<svg class="stamp" viewBox="0 0 400 400" aria-hidden="true"><defs><path id="ringP" d="M200,200 m-150,0 a150,150 0 1,1 300,0 a150,150 0 1,1 -300,0"/></defs>'
            '<g class="ring"><circle cx="200" cy="200" r="186" fill="none" stroke="currentColor" stroke-width="3"/>'
            '<text font-family="Playfair Display, Georgia, serif" font-size="40" fill="currentColor"><textPath href="#ringP" textLength="900" lengthAdjust="spacing">YASSINDRAWS ✦</textPath></text></g>'
            '<circle cx="200" cy="200" r="118" fill="none" stroke="currentColor" stroke-width="1.5"/>'
            f'<g transform="translate({200-MW*sc/2:.1f},{200-MH*sc/2:.1f}) scale({sc:.4f})"><use href="#mk" width="{MW}" height="{MH}"/></g></svg>')
PAGES = [('index.html', 'Home'), ('works.html', 'Works'), ('studio.html', 'Studio'), ('clothing.html', 'Clothing'),
         ('story.html', 'Story'), ('press.html', 'Press'), ('game.html', 'Play'), ('contact.html', 'Contact')]

def head(title, desc, extra=''):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#FAF7F0">
<link rel="icon" href="assets/mark.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@400;500;600&family=Alexandria:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/site.css">
{extra}</head>
<body>
''' + SYMBOL

def nav(active):
    items = ''.join(
        f'<li><a href="{f}"{" class=\"here\"" if n == active else ""}>{n}</a></li>'
        for f, n in PAGES[1:])
    return f'''<nav class="nav" id="nav">
  <a class="logo" href="index.html" aria-label="YASSIN home">{drawn_mark("IMG_1002", "ld nv")}</a>
  <a class="cartlink" href="checkout.html" aria-label="Cart">Cart <b id="cartN">0</b></a>
  <button class="burger" aria-label="Menu">Menu</button>
  <ul>{items}</ul>
</nav>
'''

def footer():
    links = ''.join(f'<a href="{f}">{n}</a>' for f, n in PAGES[1:])
    marks = drawn_mark("IMG_1004", "sd") + drawn_mark("IMG_1002", "sd main") + drawn_mark("IMG_1003", "sd")
    return f'''<footer><div class="ft-marks" aria-hidden="true">{marks}</div><div class="ft-word">YASSINDRAWS</div><div class="wrap"><nav>{links}</nav><span>© YASSIN · Cairo</span></div></footer>
'''


# ---------- images: light WebP copies in a few widths (made once, kept in img/r/) ----------
from PIL import Image as _Im
RW = (480, 720, 1080, 1800)
GRID3 = '(max-width:700px) 92vw, (max-width:1100px) 46vw, 30vw'
GRID4 = '(max-width:700px) 46vw, (max-width:1100px) 31vw, 23vw'
_VC = {}
def variants(src):
    """[(url, width)] for a source image, smallest first; the last one is the sharpest."""
    if src in _VC: return _VC[src]
    p = (HERE / src).resolve(); W, Hh = _Im.open(p).size; out = []
    for w in sorted({min(w, W) for w in RW}):
        dst = HERE / 'img' / 'r' / f'{p.stem}-{w}.webp'
        if not dst.exists():
            dst.parent.mkdir(exist_ok=True)
            im = _Im.open(p).convert('RGB')
            if w < W: im = im.resize((w, round(Hh * w / W)), _Im.LANCZOS)
            im.save(dst, 'WEBP', quality=82 if w >= 1800 or w == W else 80, method=6)
        out.append((f'img/r/{dst.name}', w))
    _VC[src] = (out, (W, Hh)); return _VC[src]
def big(src):
    return variants(src)[0][-1][0]
def pic(src, sizes, alt='', lazy=True):
    v, (W, Hh) = variants(src)
    mid = next((u for u, w in v if w >= 720), v[-1][0])
    load = 'loading="lazy" decoding="async"' if lazy else 'fetchpriority="high" decoding="async"'
    return f'<img src="{mid}" srcset="{", ".join(f"{u} {w}w" for u, w in v)}" sizes="{sizes}" alt="{alt}" {load}>'

# ---------- data ----------
P = '../identity/img/'
WORKS = [
    ('img/whale.jpg', 'The Whale', 'animals'), ('img/paperboat.jpg', 'Paper Boat', 'places'),
    (P+'p0118.jpg', 'Yellow Flowers', 'flowers'), (P+'i2370.jpg', 'Hands and Yellow Flowers', 'flowers'),
    (P+'p0104.jpg', 'The Field', 'places'), (P+'a107.jpg', 'Street Cat', 'animals'),
    (P+'p0105.jpg', 'Stone Head', 'stone'), (P+'i1839.jpg', 'The Eye', 'places'),
    (P+'i2268.jpg', 'Flowers in a Glass', 'flowers'), (P+'b50.jpg', 'Dunes', 'places'),
    (P+'p0121.jpg', 'Cat and Roses', 'animals'), (P+'alex.jpg', 'Stone Head on Red', 'stone'),
    (P+'i1869.jpg', 'Two Women', 'people'), (P+'b85.jpg', 'The Reeds', 'places'),
    (P+'p0120.jpg', 'Orange Flower', 'flowers'), (P+'a106.jpg', 'The Bearded Head', 'stone'),
    (P+'i1867.jpg', 'Woman with Flowers', 'people'), (P+'b65.jpg', 'The Rose', 'people'),
    (P+'j83.jpg', 'Blue', 'places'),
]
WCAT = {'flowers': 'Flowers', 'stone': 'Stone heads', 'places': 'Places', 'animals': 'Animals', 'people': 'People'}

C = 'img/clothes/'
CLOTHES = [  # (front, back or None, working name, category)
    ('6287', '6292', 'Night Swirl Jacket', 'jackets'),
    ('6306', '6299', 'Painted Puffer', 'jackets'),
    ('6286', None, 'Gold Panel Denim Jacket', 'jackets'),
    ('6304', None, 'Stone Head Work Jacket', 'jackets'),
    ('6303', None, 'Golden Hair Hoodie', 'hoodies'),
    ('6307', None, 'One Tear Hoodie', 'hoodies'),
    ('6294', None, 'Hidden Face Hoodie', 'hoodies'),
    ('6296', None, 'Hidden Face Hoodie, Gold', 'hoodies'),
    ('6302', None, 'Portrait Tee', 'tees'),
    ('6577', None, 'Blue Flowers Tee', 'tees'),
    ('6576', None, 'Water Jar Tee', 'tees'),
    ('6575', None, 'Big Mouth Tee', 'tees'),
    ('6584', None, 'Colour Riot Tee', 'tees'),
    ('6305', None, 'Falcon Tee', 'tees'),
    ('6327', None, 'Pharaoh Tees', 'tees'),
    ('6583', None, 'Painted Eye Vest', 'tees'),
    ('6316', None, 'Venus Jeans', 'denim'),
    ('6319', None, 'Moon Girl Jeans', 'denim'),
    ('6312', None, 'Mona Lisa Jeans, Yellow', 'denim'),
    ('6321', None, 'Mona Lisa Jeans, Smoke', 'denim'),
    ('6313', None, 'Two Faces Jeans', 'denim'),
    ('6315', None, 'Gold Bust Jeans', 'denim'),
    ('6320', None, 'Eye of Horus Jeans', 'denim'),
    ('6310', None, 'The Figure Jeans', 'denim'),
    ('6309', None, 'Statue Carpenter Jeans', 'denim'),
    ('6578', None, 'Sunflower Trousers', 'trousers'),
    ('6572', None, 'Pearl Earring Trousers', 'trousers'),
    ('6573', None, 'Half Face Trousers', 'trousers'),
    ('6571', None, 'Mona Lisa Tote', 'bags'),
]
PRICES = {'Night Swirl Jacket': 25000, 'Painted Puffer': 25000, 'Gold Panel Denim Jacket': 18000, 'Stone Head Work Jacket': 18000, 'Golden Hair Hoodie': 16000, 'One Tear Hoodie': 15000, 'Hidden Face Hoodie': 15000, 'Hidden Face Hoodie, Gold': 16000, 'Portrait Tee': 10000, 'Blue Flowers Tee': 10000, 'Water Jar Tee': 10000, 'Big Mouth Tee': 10000, 'Colour Riot Tee': 11000, 'Falcon Tee': 10000, 'Pharaoh Tees': 12000, 'Painted Eye Vest': 8000, 'Venus Jeans': 15000, 'Moon Girl Jeans': 15000, 'Mona Lisa Jeans, Yellow': 15000, 'Mona Lisa Jeans, Smoke': 15000, 'Two Faces Jeans': 15000, 'Gold Bust Jeans': 16000, 'Eye of Horus Jeans': 15000, 'The Figure Jeans': 15000, 'Statue Carpenter Jeans': 18000, 'Sunflower Trousers': 13000, 'Pearl Earring Trousers': 13000, 'Half Face Trousers': 13000, 'Mona Lisa Tote': 8000}  # approximate, inside the 8K-25K range of the clothing deck (Ayman asked for estimates)
CCAT = {'jackets': 'Jackets', 'hoodies': 'Hoodies', 'tees': 'Tees', 'denim': 'Denim', 'trousers': 'Trousers', 'bags': 'Bags'}

PRESS = [
    ('girona', 'Film · Spain', 'Girona Film Festival', '141, official selection', 'https://cinemaegypt.com/141-%D8%B1%D8%AD%D9%84%D8%A9-%D9%81%D9%86%D9%8A%D8%A9-%D9%88%D8%A5%D9%86%D8%B3%D8%A7%D9%86%D9%8A%D8%A9-%D8%A5%D9%84%D9%89-%D8%B9%D8%A7%D9%84%D9%85-%D8%A7%D9%84%D8%B1%D8%B3%D8%A7%D9%85/'),
    ('primed', 'Film · France', 'PriMed', '141 in competition', 'https://cmca-med.org/film/141/'),
    ('lebanon', 'Film · Beirut', 'Lebanon Short Film Festival', '141 screened, 13th edition', None),
    ('youm7', 'Press · Egypt', 'Youm7', '“The painter who won Egyptian hearts.”', 'https://www.youtube.com/watch?v=jX4h863gMqA'),
    ('mcd', 'Radio', 'Monte Carlo Doualiya', 'An interview on Hawa El Ayam', None),
    ('dayman', 'TV', 'Masr Dayman', 'A full episode', 'https://www.youtube.com/watch?v=mzB5Iy4LXkc'),
    ('supersat', 'YouTube', 'Super Saturday', 'About 408K views', 'https://www.youtube.com/watch?v=uWnNHVsinE8'),
    ('insider', 'Interview', 'The Insider', 'A long talk about the work', 'https://www.youtube.com/watch?v=6eao-joNFys'),
]
PRESS_ALL = json.load(open(HERE / 'press.json'))
_pu = {r[2]: r[4] for r in PRESS_ALL}
PRESS = [p[:4] + (p[4] or _pu.get({'lebanon': 'Lebanon Short Film Festival', 'mcd': 'Monte Carlo Doualiya, Hawa El Ayam'}[p[0]]),) for p in PRESS]
# logo strip: file in img/press/, outlet, link
LOGOS = [('reuters', 'Reuters'), ('ft', 'Financial Times'), ('ap', 'Associated Press'), ('drawingcenter', 'The Drawing Center, New York'),
         ('merip', 'MERIP, Middle East Report'), ('mcd', 'Monte Carlo Doualiya, Hawa El Ayam'), ('youm7', 'Youm7'), ('euronews', 'Euronews'),
         ('voa', 'Voice of America'), ('inkstick', 'Inkstick'), ('raseef22', 'Raseef22'), ('qantara', 'Qantara.de'),
         ('arabnews', 'Associated Press'), ('manassa', 'Al Manassa'), ('dailysabah', 'Daily Sabah'), ('africanews', 'Africanews')]

# ---------- pages ----------
def page_index():
    thumbs = lambda pics: '<div class="th">' + ''.join(f'<img src="{H(p)}" alt="" loading="lazy" decoding="async">' for p in pics) + '</div>'
    H = lambda p: ('img/home/' + p.rsplit('/', 1)[1][:-4] + '.webp') if ('identity/img/' in p or 'img/clothes/' in p) else variants(p)[0][0][0]
    def panel(i, side, kicker, title, text, href=None, pics=None, extra=''):
        k = drawn_mark(ICONS[i], 'sc') + (f'<div class="k">{kicker}</div>' if kicker else '')
        t = f'<p class="t">{text}</p>' if text else ''
        m = f'<a class="more" href="{href}">Open</a>' if href else ''
        return f'<article class="pn {side}" data-i="{i}">{k}<h2>{title}</h2>{t}{thumbs(pics) if pics else ""}{m}{extra}</article>\n'
    ICONS = {1: 'IMG_1004', 2: 'IMG_1003', 3: 'IMG_1002', 4: 'IMG_1004', 5: 'IMG_1003', 6: 'IMG_1002'}
    panels = (
        '<article class="pn c hero" data-i="0">' + drawn_mark() +
        '<h1>Every painting holds a <em>true story.</em></h1>'
        '<div class="cue">Scroll to step inside<i></i></div></article>\n'
        + panel(1, 'l', 'Who I am', 'The Egyptian artist who turned pain into <em>colour.</em>', '',
                extra='<p class="ar">ياسين هو الفنان المصري اللي حوّل الوجع لألوان، وكل لوحة عنده حكاية حقيقية.</p>')
        + panel(2, 'r', '01 · Works', 'Every painting on <em>its own wall.</em>', 'Flowers, stone heads, streets and faces. Open any painting and look closer.', 'works.html', [P+'p0118.jpg', P+'p0105.jpg', P+'p0121.jpg'])
        + panel(3, 'l', '02 · Clothing', 'Paintings you can <em>wear.</em>', 'Jackets, hoodies, tees and denim, painted with the same hand.', 'clothing.html', [C+'6287.jpg', C+'6316.jpg', C+'6577.jpg'])
        + panel(4, 'r', '03 · Story &amp; Studio', 'I paint what <em>I lived.</em>', 'Where the paintings come from, and the room where they start.', 'story.html', [P+'st2.jpg', P+'st5.jpg', P+'st6.jpg'], extra='<a class="more" href="studio.html">Walk into the studio</a>')
        + panel(5, 'l', '04 · Press', 'Already <em>on air.</em>', 'Festivals, TV, radio and the papers.', 'press.html', ['../press/girona.jpg', '../press/youm7.jpg', '../press/mcd.jpg'])
        + '<article class="pn c end" data-i="6">' + drawn_mark('IMG_1002', 'sc') + '<div class="k">Contact</div><h2>Ask about a painting, or <em>a commission.</em></h2>'
          '<div class="btns"><a class="btn light" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram · @yassindraws</a>'
          '<a class="btn ghost" href="contact.html">All the ways to reach me</a></div></article>\n'
    )
    names = ['Start', 'YASSIN', 'Works', 'Clothing', 'Story', 'Press', 'Contact']
    ticks = ''.join(f'<button data-i="{i}" aria-label="{n}"><span>{n}</span></button>' for i, n in enumerate(names))
    return head('YASSIN · Paintings from Cairo', 'Original paintings by YASSIN, Cairo. Every painting holds a true story.', '<link rel="preload" as="image" href="film/seven/d/000.webp" media="(min-width:900px)" fetchpriority="high">\n<link rel="preload" as="image" href="film/seven/m/000.webp" media="(max-width:899px)" fetchpriority="high">\n') + nav('Home') + f'''
<section class="film" id="top">
  <div class="stage" id="stage">
    <div id="cvWrap"><canvas id="cv" aria-hidden="true"></canvas></div>
    <canvas id="brush" aria-hidden="true"></canvas>
    <div class="load" id="load">Loading the painting</div>
    <div class="panels">
{panels}    </div>
    <nav class="ticks" id="ticks" aria-label="Sections">{ticks}</nav>
    <div class="prog" id="prog"><i></i></div>
    {stamp()}
  </div>
</section>
<div class="cur" id="cur"><span>Open</span></div>
''' + behind_band() + footer() + SCRIPTS + '''<script src="assets/film.js"></script>
</body>
</html>
'''

SCRIPTS = '''<script src="../identity/js/gsap.min.js"></script>
<script src="../identity/js/ScrollTrigger.min.js"></script>
<script src="../identity/js/lenis.min.js"></script>
<script src="assets/site.js"></script>
<script src="assets/brush.js"></script>
<script src="assets/art.js"></script>
'''

def contact_band():
    return f'''<section class="contact">
  <div class="wrap">
    {drawn_mark('IMG_1004', 'sd big')}
    <h2 class="split">Ask about a painting, or <em>a commission.</em></h2>
    <div class="btns rv">
      <a class="btn fill" href="contact.html">Write to me</a>
      <a class="btn" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram · @yassindraws</a>
    </div>
  </div>
</section>
'''

def phead(kicker, title, lede, icon, extra=''):
    return f'''<header class="phead"><div class="wrap">
  {drawn_mark(icon, 'sd big')}
  <div class="kicker rv">{kicker}</div>
  <h1 class="page split">{title}</h1>
  <p class="lede rv">{lede}</p>{extra}
</div></header>
'''

def field(name, label, kind='text', req=True, opts=None, full=False):
    r = ' required' if req else ''
    cls = ' class="full"' if full else ''
    if kind == 'select':
        o = ''.join(f'<option>{x}</option>' for x in opts)
        return f'<label{cls}><span>{label}</span><select name="{name}"{r}>{o}</select></label>'
    if kind == 'area':
        return f'<label class="full"><span>{label}</span><textarea name="{name}" rows="4"{r}></textarea></label>'
    return f'<label{cls}><span>{label}</span><input type="{kind}" name="{name}"{r}></label>'

def form(kind, subject, fields, button='Send'):
    return f'''<form class="inq" data-kind="{kind}" data-subject="{subject}" novalidate>
  <input type="text" name="_honey" class="hp" tabindex="-1" autocomplete="off">
  <div class="fields">{''.join(fields)}</div>
  <button class="btn fill" type="submit">{button}</button>
  <p class="msg" role="status"></p>
</form>'''

BASIC = [field('name', 'Your name'), field('email', 'Email', 'email'), field('phone', 'Phone (optional)', 'tel', False), field('country', 'Country', 'text', False)]

def product_view(kind):
    if kind == 'painting':
        f = form('painting', 'Painting inquiry', BASIC + [field('message', 'Anything you want to ask', 'area', False)], 'I want this painting')
    else:
        sizes = ''.join(f'<button type="button" data-s="{s}"{" class=\"on\"" if s == "M" else ""}>{s}</button>' for s in ['S', 'M', 'L', 'XL'])
        f = f'''<div class="buy" id="buy">
      <div class="opt"><span>Size</span><div class="sizes" id="sizes">{sizes}</div></div>
      <div class="opt"><span>Quantity</span><div class="qty"><button type="button" data-d="-1" aria-label="Less">−</button><b id="qty">1</b><button type="button" data-d="1" aria-label="More">+</button></div></div>
      <button class="btn fill add" id="addCart" type="button">Add to cart</button>
      <p class="msg" id="addMsg" role="status"></p>
      <p class="cod">Cash on delivery across Egypt. We call you to confirm the price and delivery before anything ships.</p>
    </div>'''
    return f'''<div class="pv" id="pv" role="dialog" aria-modal="true" aria-labelledby="pvTitle">
  <button class="close" aria-label="Close">Close</button>
  <div class="pv-img"><div class="tilt" id="pvTilt"><img id="pvImg" alt=""></div><div class="thumbs" id="pvThumbs"></div></div>
  <div class="pv-info">
    <small id="pvCat"></small>
    <h2 id="pvTitle"></h2>
    <dl id="pvRows"></dl>
    {f}
  </div>
</div>
'''

def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')

def page_works():
    items = [{'id': 'w-' + slug(t), 'src': big(s), 'title': t, 'cat': WCAT[c],
              'rows': [['Artist', 'YASSIN'], ['Medium', 'Original painting'], ['Edition', 'One of one']]} for s, t, c in WORKS]
    cards = ''.join(f'<figure class="card paint" data-c="{c}" data-i="{i}"><div class="pic">{pic(s, GRID3, t)}</div><figcaption><b>{t}</b><span>{WCAT[c]}</span></figcaption></figure>' for i, (s, t, c) in enumerate(WORKS))
    return head('Works · YASSIN', 'Original paintings by YASSIN.') + nav('Works') + phead(
        'Works', 'Every painting on <em>its own wall.</em>', 'Open a painting. If it speaks to you, ask for it.', 'IMG_1003', '<a class="more st-link" href="studio.html">Or walk through the studio and see them on the wall</a>' + filters(WCAT)) + f'''
<main class="wrap"><div class="grid" id="grid">{cards}</div></main>
''' + contact_band() + footer() + product_view('painting') + SCRIPTS + f'''<script>
products({json.dumps(items)});
</script>
</body>
</html>
'''

def page_studio():
    S = json.load(open(HERE / 'studio' / 'scene.json'))
    items = [{'id': w['id'], 'src': big(w['src']), 'title': w['title'], 'cat': w['cat'],
              'rows': [['Artist', 'YASSIN'], ['Medium', 'Original painting'], ['Edition', 'One of one']]} for w in S['works']]
    stick = '<div class="st-stick" id="stStick" aria-hidden="true"><i></i></div>'
    return head('The studio · YASSIN', 'Walk through YASSIN\'s studio in Cairo and see the paintings on its walls.',
                '<link rel="modulepreload" href="assets/three/three.module.min.js">\n<link rel="modulepreload" href="assets/three/three.core.min.js">\n<link rel="preload" href="studio/scene.json" as="fetch" crossorigin>\n') + nav('Studio') + f'''
<main class="studio" id="studio">
  <div class="st-intro" id="stIntro">
    <div class="st-in">
      {drawn_mark('IMG_1003', 'sd big')}
      <div class="kicker">The studio</div>
      <h1 class="page">Come <em>inside.</em></h1>
      <p class="lede">This is the real room where the paintings start, with the work on its walls. Walk around, and open any painting you want to see closer.</p>
      <ul class="st-how mouse-only"><li><b>W A S D</b> walk</li><li><b>Mouse</b> look around</li><li><b>Click</b> a painting to see it closer</li><li><b>Esc</b> free the mouse</li></ul>
      <ul class="st-how touch-only"><li><b>Left thumb</b> walk</li><li><b>Right thumb</b> look around</li><li><b>Tap</b> the floor to walk there, or a painting to see it</li></ul>
      <div class="st-load"><i id="stBar"></i><span>Hanging the paintings</span></div>
      <div class="btns"><button class="btn fill" id="stEnter" type="button">Walk in</button><a class="btn ghost" href="works.html">See the works as a list</a></div>
    </div>
  </div>
  <div class="st-aim" id="stAim" aria-hidden="true"></div>
  <div class="st-hud">
    <button class="st-pill" id="stTour" type="button">Next painting</button>
    <button class="st-pill mouse-only" id="stLook" type="button">Mouse look</button>
  </div>
  <p class="st-hint" id="stHint"><span class="mouse-only">W A S D to walk · mouse to look · click a painting</span><span class="touch-only">Left thumb to walk · right thumb to look · tap a painting</span></p>
  {stick}
  <section class="st-card" id="stCard" hidden aria-live="polite">
    <small id="stCat"></small>
    <h2 id="stTitle"></h2>
    <p>Original painting · One of one</p>
    <div class="st-acts">
      <button class="btn fill" id="stAsk" type="button">Ask about this painting</button>
      <div class="st-nav"><button id="stPrev" type="button" aria-label="Previous painting">‹</button><button id="stNext" type="button" aria-label="Next painting">›</button><button id="stBack" type="button">Keep walking</button></div>
    </div>
  </section>
  <div class="st-nogl"><p>Your browser could not open the 3D studio.</p><a class="btn fill" href="works.html">See the works</a></div>
</main>
''' + product_view('painting') + SCRIPTS + f'''<script>
window.studioPv = products({json.dumps(items)});
</script>
<script type="module" src="assets/studio.js"></script>
</body>
</html>
'''

def page_clothing():
    items, cards = [], []
    for i, (f, b, t, c) in enumerate(CLOTHES):
        items.append({'id': 'c-' + slug(t), 'src': big(C+f+'.jpg'), 'back': big(C+b+'.jpg') if b else None, 'title': t, 'cat': CCAT[c], 'price': PRICES[t],
                      'rows': [['Price', f'{PRICES[t]:,} EGP'], ['Line', 'YASSIN clothing'], ['Made', 'Painted by hand']]})
        back = f'<div class="face back">{pic(C+b+'.jpg', GRID4)}</div>' if b else ''
        cards.append(f'<figure class="card wcard{" flips" if b else ""}" data-c="{c}" data-i="{i}"><div class="pic3d"><div class="face front">{pic(C+f+'.jpg', GRID4, t)}</div>{back}</div><figcaption><b>{t}</b><span>{PRICES[t]:,} EGP</span></figcaption></figure>')
    ring_pics = [CLOTHES[k] for k in (0, 1, 4, 8, 16, 2, 9, 18, 5, 25, 10, 28)]
    ring = ''.join(f'<div class="r3" style="--k:{k}">{pic(C+p[0]+'.jpg', '260px')}</div>' for k, p in enumerate(ring_pics))
    return head('Clothing · YASSIN', 'Paintings you can wear. Clothing by YASSIN.') + nav('Clothing') + f'''
<section class="ring-hero">
  <div class="ring-stage" id="ringStage"><div class="ring3d" id="ring3d" style="--n:{len(ring_pics)}">{ring}</div></div>
  <div class="ring-copy">
    {drawn_mark('IMG_1003', 'sd big')}
    <div class="kicker rv">Clothing</div>
    <h1 class="page split">It’s not clothes. <em>It’s just art.</em></h1>
    <p class="lede rv">Painted by hand, one by one.</p>
  </div>
</section>
<main class="wrap">{filters(CCAT)}<div class="wear" id="grid">{''.join(cards)}</div></main>
''' + contact_band() + footer() + product_view('clothing') + SCRIPTS + f'''<script>
products({json.dumps(items)});
</script>
</body>
</html>
'''

def page_story():
    return head('Story · YASSIN', 'The story behind the paintings, and the studio where they start.') + nav('Story') + f'''
<section class="sx-hero">
  <figure class="paint">{pic(P+'st5.jpg', '(max-width:900px) 100vw, 50vw', 'YASSIN facing a blank canvas in the studio', lazy=False)}</figure>
  <div class="sx-copy">
    {drawn_mark('IMG_1002', 'sd big')}
    <div class="kicker rv">Story</div>
    <h1 class="page split">I paint what <em>I lived.</em></h1>
    <p class="lede rv">Every painting starts from something real. Colour is how I say it.</p>
  </div>
</section>
<section class="sx-film">
  <div class="wrap sx-grid">
    <figure class="paint tall">{pic(P+'st2.jpg', '(max-width:900px) 100vw, 50vw', 'YASSIN with sunflowers')}</figure>
    <div>
      <div class="kicker rv">The film</div>
      <h2 class="split">My story, <em>on screen.</em></h2>
      <div class="facts">
        <div class="rv"><b class="count" data-to="141">141</b><span>The film</span></div>
        <div class="rv"><b>Girona</b><span>Official selection</span></div>
        <div class="rv"><b>PriMed</b><span>In competition</span></div>
        <div class="rv"><b>Beirut</b><span>Screened</span></div>
      </div>
    </div>
  </div>
</section>
<section class="sx-studio">
  <div class="wrap">
    <div class="kicker rv">Studio</div>
    <h2 class="split">Where every painting <em>starts.</em></h2>
    <div class="sx-strip">
      <figure class="paint big">{pic(P+'st6.jpg', '(max-width:900px) 100vw, 60vw', 'YASSIN holding a brush toward the camera')}</figure>
      <figure class="paint sk">{pic(P+'sketch.jpg', '(max-width:900px) 100vw, 40vw', 'My own sketch of the mark')}<figcaption>The mark, from my sketchbook.</figcaption></figure>
    </div>
  </div>
</section>
''' + contact_band() + footer() + SCRIPTS + '''</body>
</html>
'''

def page_press():
    yid = lambda u: u.split('v=')[1] if 'youtube.com/watch' in u else None
    vids = [r for r in PRESS_ALL if yid(r[4]) and (HERE / 'img/press/v' / (yid(r[4]) + '.webp')).exists()]
    films = [('girona', 'Film · Spain'), ('primed', 'Film · France'), ('lebanon', 'Film · Beirut'), ('mcd', 'Radio')]
    fx = {p[0]: p for p in PRESS}
    tiles = []
    for k, kick in films:
        p = fx[k]
        tiles.append(f'<a class="tile rv" href="{p[4]}" target="_blank" rel="noopener">{pic('../press/' + k + '.jpg', GRID3, p[2])}<span class="tl"><small>{kick}</small><b>{p[2]}</b><em>{p[3]}</em></span></a>')
    for r in sorted(vids, key=lambda r: r[0] or '0000', reverse=True):
        v = yid(r[4]); kick = (r[0][:4] + ' · ' if r[0] else '') + ('Radio' if r[1] == 'radio' else 'On screen')
        tiles.append(f'<a class="tile vid rv" href="{r[4]}" data-yt="{v}" target="_blank" rel="noopener"><img src="img/press/v/{v}.webp" alt="{r[2]}" loading="lazy" decoding="async"><i class="play" aria-hidden="true"></i><span class="tl"><small>{kick}</small><b>{r[2]}</b><em>{r[3]}</em></span></a>')
    # interleave: one film/radio tile after every few videos
    f_t, v_t = tiles[:4], tiles[4:]
    order = []
    for i, t in enumerate(v_t):
        order.append(t)
        if i % 3 == 1 and f_t: order.append(f_t.pop(0))
    order += f_t
    cards = ''.join(order)
    img_of = {r[4]: f'img/press/v/{yid(r[4])}.webp' for r in vids}
    img_of.update({fx[k][4]: variants(f'../press/{k}.jpg')[0][0][0] for k, _ in films})
    alt = {'arabnews': 'Arab News'}
    logo = lambda k, o: f'<a href="{_pu[o]}" target="_blank" rel="noopener" title="{alt.get(k, o.split(",")[0])}"><img src="img/press/{k}.png" alt="{alt.get(k, o.split(",")[0])}" loading="lazy"></a>'
    half = len(LOGOS) // 2
    row = lambda L, cls: f'<div class="lg-row {cls}"><div class="lg-track">' + ''.join(logo(*x) for x in L) * 2 + '</div></div>'
    strip = '<section class="lg" aria-label="As seen in"><div class="kicker">As seen in</div>' + row(LOGOS[:half], 'l') + row(LOGOS[half:], 'r') + '<div class="lg-nav"><button type="button" data-d="-1" aria-label="Scroll logos left">←</button><span>Drag</span><button type="button" data-d="1" aria-label="Scroll logos right">→</button></div></section>'
    groups = [('film', 'Film &amp; festivals'), ('show', 'Exhibitions'), ('press', 'Press'), ('tv', 'TV, radio &amp; video')]
    key = lambda r: r[0] or '0000'
    def rows(g):
        items = sorted([r for r in PRESS_ALL if r[1] == g or (g == 'tv' and r[1] == 'radio')], key=key, reverse=True)
        return ''.join(f'<li><a href="{r[4]}" target="_blank" rel="noopener"' + (f' data-img="{img_of[r[4]]}"' if r[4] in img_of else '') + f'><span class="yr">{r[0][:4] or "&nbsp;"}</span><b>{r[2]}</b><em>{r[3]}</em><i aria-hidden="true">↗</i></a></li>' for r in items), len(items)
    lists = ''
    for g, name in groups:
        html, n = rows(g)
        lists += f'<div class="pl-group"><h3 class="pl-h"><span>{name}</span><sup>{n}</sup></h3><ul class="pl">{html}</ul></div>'
    f = form('collab', 'Collaboration request', [field('name', 'Your name'), field('org', 'Organisation', 'text', False), field('email', 'Email', 'email'),
                                                 field('type', 'Kind of collaboration', 'select', True, ['Festival', 'Gallery or exhibition', 'Press or interview', 'Brand', 'Other']),
                                                 field('message', 'Tell me about it', 'area')], 'Send request')
    return head('Press · YASSIN', 'Festivals, exhibitions, TV, radio and press about YASSIN, and collaboration requests.') + nav('Press') + phead(
        'Press kit', 'Already <em>on air.</em>', f'Festivals, exhibitions, TV, radio and the papers. {len(PRESS_ALL)} so far.', 'IMG_1004') + f'''
{strip}
<main class="wrap"><section class="wall-h"><div class="kicker rv">On screen and on air</div><h2 class="split">Watch, listen, <em>read.</em></h2></section>
<div class="wall">{cards}</div>
<section class="pl-all"><div class="kicker rv">Everything</div><h2 class="split">Every place that <em>told the story.</em></h2>{lists}</section>
</main>
<section class="formband" id="collab"><div class="wrap fb-grid">
  <div>{drawn_mark('IMG_1003', 'sd big')}<div class="kicker rv">Collaborations</div><h2 class="split">Let’s make something <em>together.</em></h2><p class="lede rv">Festivals, galleries, press and brands. My team answers every request.</p></div>
  {f}
</div></section>
<dialog class="yt" id="ytBox"><button class="yt-x" type="button" aria-label="Close">×</button><div class="yt-f"></div><a class="yt-out" target="_blank" rel="noopener">Open on YouTube ↗</a></dialog>
<img class="pl-peek" id="plPeek" alt="" aria-hidden="true">
''' + footer() + SCRIPTS + '''<script src="assets/press.js"></script>
</body>
</html>
'''

def page_game():
    return head('Play · YASSIN', 'Bring the colour back: a small painting game by YASSIN.') + nav('Play') + f'''
<main class="game">
  <div class="g-bar wrap">
    <div class="g-title"><span class="kicker">Play</span><b>Bring the colour <em>back</em></b></div>
    <div class="g-hud" aria-live="polite"><span id="gLvl">1 / 3</span><span class="g-pct"><b id="gPct">0%</b><span id="gBar"><i></i></span></span><b id="gTime">40s</b></div>
  </div>
  <div class="g-stage wrap"><div class="g-box" id="gBox"><canvas id="gCv"></canvas>
    <div class="g-screen" id="gScreen"><div class="g-card">
      <h2>The grey took <em>the colour.</em></h2>
      <p>Paint it back. Wipe the grey blots. Catch a sunflower for a bigger brush.</p>
      <button class="btn fill" type="button">Start painting</button>
      <small>3 paintings · bring back 80% before the time runs out</small>
    </div></div>
  </div></div>
</main>
''' + SCRIPTS + '''<script src="assets/game.js"></script>
</body>
</html>
'''

def page_contact():
    f = form('contact', 'Message from the website', [field('name', 'Your name'), field('email', 'Email', 'email'), field('phone', 'Phone (optional)', 'tel', False),
                                                     field('about', 'About', 'select', True, ['A painting', 'Clothing', 'A commission', 'Press or collaboration', 'Something else']),
                                                     field('message', 'Your message', 'area')])
    return head('Contact · YASSIN', 'Ask about a painting, a piece of clothing or a commission.') + nav('Contact') + f'''
<section class="formband first"><div class="wrap fb-grid">
  <div>
    {drawn_mark('IMG_1002', 'sd big')}
    <div class="kicker rv">Contact</div>
    <h1 class="page split">Write <em>to me.</em></h1>
    <p class="lede rv">About a painting, a piece, or a commission.</p>
    <div class="socials rv">
      <a href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram</a>
      <a href="https://www.tiktok.com/@yassindraw" target="_blank" rel="noopener">TikTok</a>
      <a href="https://facebook.com/yassin1911" target="_blank" rel="noopener">Facebook</a>
    </div>
  </div>
  {f}
</div></section>
''' + footer() + SCRIPTS + '''</body>
</html>
'''

COUNTRIES = ['Egypt', 'Saudi Arabia', 'United Arab Emirates', 'Kuwait', 'Qatar', 'Bahrain', 'Oman', 'Jordan', 'Lebanon', 'Morocco', 'Tunisia', 'United Kingdom', 'France', 'Germany', 'Italy', 'Spain', 'Netherlands', 'United States', 'Canada', 'Other']
GOVS = ['Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Sharqia', 'Dakahlia', 'Gharbia', 'Monufia', 'Beheira', 'Kafr El Sheikh', 'Damietta', 'Port Said', 'Ismailia', 'Suez', 'North Sinai', 'South Sinai', 'Red Sea', 'Fayoum', 'Beni Suef', 'Minya', 'Asyut', 'Sohag', 'Qena', 'Luxor', 'Aswan', 'New Valley', 'Matrouh']

def page_checkout():
    ship = [field('name', 'Full name', full=True), field('phone', 'Mobile number', 'tel'), field('phone2', 'Another number (optional)', 'tel', False),
            field('email', 'Email (optional)', 'email', False), field('country', 'Country', 'select', True, COUNTRIES),
            field('governorate', 'Governorate', 'select', True, GOVS).replace('<label>', '<label id="govWrap">', 1),
            field('region', 'State or region', 'text', False).replace('<label>', '<label id="regWrap" hidden>', 1),
            field('city', 'City or area'), field('address', 'Street and building', full=True),
            field('apartment', 'Floor and apartment', 'text', False), field('landmark', 'Nearby landmark (optional)', 'text', False),
            field('notes', 'Delivery notes (optional)', 'area', False)]
    pay = '''<fieldset class="pay"><legend>Payment</legend>
      <label class="po on" id="codOpt"><input type="radio" name="payment" value="Cash on delivery" checked><span><b>Cash on delivery</b>Pay when your piece arrives. Inside Egypt.</span></label>
      <p class="abroad" id="abroadNote" hidden>Outside Egypt, we will contact you about shipping and payment before anything ships.</p>
      <label class="po off"><input type="radio" name="payment" value="Online" disabled><span><b>Card or bank transfer</b>Coming soon.</span></label>
    </fieldset>'''
    f = form('order', 'New clothing order', ship, 'Place order').replace('<button class="btn fill" type="submit">', pay + '<button class="btn fill" type="submit">')
    return head('Cart · YASSIN', 'Your YASSIN clothing order.') + nav('Clothing') + f'''
<section class="formband first checkout"><div class="wrap co-grid">
  <div class="co-cart">
    {drawn_mark('IMG_1003', 'sd big')}
    <div class="kicker rv">Your cart</div>
    <h1 class="page split">Almost <em>yours.</em></h1>
    <div id="cartList" class="cart-list"></div>
    <div class="cart-sum" id="cartSum"></div>
    <p class="cart-empty" id="cartEmpty">Your cart is empty. <a href="clothing.html">See the clothing</a></p>
  </div>
  <div class="co-form" id="coForm">
    <div class="kicker">Delivery details</div>
    {f}
  </div>
  <div class="co-done" id="coDone" hidden>
    {drawn_mark('IMG_1004', 'sd big')}
    <h2>Thank you. <em>Your order is in.</em></h2>
    <p class="lede">Order <b id="orderNo"></b>, total <b id="orderTotal"></b>. We will call you to confirm the delivery day.</p>
    <a class="btn" href="clothing.html">Back to clothing</a>
  </div>
</div></section>
''' + footer() + SCRIPTS + '''<script>checkout();</script>
</body>
</html>
'''

# ---------- behind the paintings: one page per project ----------
PROJECTS = [
  dict(slug='thutmose', cover='thutmose-1', title='King <em>Thutmose III</em>', name='King Thutmose III', kicker='Behind the painting · 01',
       facts=['100 × 200 cm', 'Oil, acrylic and ink on canvas'],
       ar='', en='My painting of King Thutmose III.',
       steps=[('thutmose-1', 'The finished painting.'), ('thutmose-2', 'Standing next to it in the studio.'),
              ('thutmose-3', 'Up close, the brush marks.'), ('thutmose-4', 'Two metres of canvas.')],
       reel='1798890527440792'),
  dict(slug='hatshepsut', cover='hatshepsut-3', title='Queen Hatshepsut and <em>Deir el-Bahari</em>', name='Hatshepsut and Deir el-Bahari', kicker='Behind the painting · 02',
       facts=['Painted outdoors, on a very large canvas'],
       ar='الملكة حتشبسوت ومعبد الدير البحري 🌷', en='Queen Hatshepsut and the Temple of Deir el-Bahari.',
       steps=[('hatshepsut-1', 'It starts as a bare canvas on the roof.'), ('hatshepsut-2', 'The queen and the temple, painted in the open air.'),
              ('hatshepsut-3', 'Finished, in the afternoon sun.'), ('hatshepsut-4', 'Standing back to see it whole.')],
       reel='1283512326682620'),
  dict(slug='ancient-egypt', cover='egypt-3', title='Ancient Egypt, <em>one canvas at a time</em>', name='Ancient Egypt', kicker='Behind the painting · 03',
       facts=['A series of large canvases'],
       ar='لوحاتي عن مصر القديمة', en='My paintings of Ancient Egypt.',
       steps=[('egypt-1', 'Tutankhamun: the first lines.'), ('egypt-2', 'Tutankhamun: gold going on.'), ('egypt-3', 'Tutankhamun: finished.'),
              ('egypt-4', 'Ramses II triptych, in progress.'), ('egypt-5', 'Ramses II triptych, done.'), ('egypt-6', 'Abu Simbel.'),
              ('egypt-7', "King Khufu's ship."), ('egypt-8', 'Akhenaten.'), ('egypt-9', 'The Egyptian scribe, painted all night.')],
       reel='665586736532402', more=[('Tutankhamun', '4072659026343295'), ('Ramses II triptych', '710394951723586')]),
  dict(slug='painting-live', cover='live-9', title='Painting <em>where I stand</em>', name='Painting live', kicker='Behind the painting · 04',
       facts=['Oil on canvas, painted on the spot'],
       ar='لما كنت في المصيف اخدت معايا ادواتي لاني مبقتش اعرف اروح اي مكان من غيرهم ورسمت لوحات زيتية كنت بركز من الناس اللي قاعدة على البحر وبحس اني عارف حاجات عنهم من غير ما اعرفهم ولا ياخدوا بالهم مني',
       en="On my summer holiday I took my tools with me, because I can't go anywhere without them anymore. I painted in oils, watching the people sitting by the sea. I feel I know things about them without knowing them, and without them noticing me.",
       steps=[('live-1', 'Two sisters by the sea. I gave them the painting.'), ('live-2', 'The easel on the sand, first layer.'),
              ('live-3', 'Same beach, the sun going down.'), ('live-4', 'A girl walking into the waves.'),
              ('live-5', 'Sunset, painted at an art gathering by the Red Sea.'), ('live-6', 'Painting at the Greek Club.'),
              ('live-7', 'Four oil paintings and a sketch that night.'), ('live-8', 'A man fishing on the Corniche, Alexandria, 2024.'),
              ('live-9', 'The street, and the street on canvas, 2022.')]),
  dict(slug='museum-sketch', cover='museum-1', title='Sketching at the <em>Grand Egyptian Museum</em>', name='Grand Egyptian Museum', kicker='Behind the painting · 05',
       facts=['Pencil, charcoal and ink, drawn on site'],
       ar='اسكتش لايف من المتحف المصري الكبير النهاردة ❤️', en='A live sketch at the Grand Egyptian Museum today ❤️',
       steps=[('museum-1', 'Akhenaten, in charcoal, in front of the statue.'), ('museum-2', 'Ramses II in the great hall.'),
              ('museum-3', 'Drawing between the visitors.'), ('museum-4', 'The face appears.'), ('museum-5', 'Almost there.')],
       reel='1553735912427685'),
  dict(slug='walls', cover='walls-1', title='Walls <em>as canvases</em>', name='Walls', kicker='Behind the painting · 06',
       facts=['Murals, painted by hand'],
       ar='الرسمة دي عملتها علي حيطة محل نجار انسان جميل جدا كنت طلبت منه يعملي ستاند للوحات اول ما جيت دهب لاني مكنش معايا الاستاند بتاعي كان سعيد وبيتفرج عليا وبعد ما خلصت كلمني بعدها بفترة بسيطة وصنع ليا استاند محترم اوي وقالي أنه مش عايز مني حاجة ودي هدية لانك هديتني بحاجة جميلة',
       en="I painted this on the wall of a carpenter's shop in Dahab. When I first came, I asked him to make me an easel, because I didn't have mine with me. He watched me paint. A little while after I finished, he called me. He had made me a really good easel, and he said he didn't want anything for it: it's a gift, because you gave me something beautiful.",
       steps=[('walls-1', 'A head of David, still in progress, the ladder still up.'), ('walls-2', 'A long wall by the sea, signed 2023.'),
              ('walls-3', 'Drawing a woman on a wall above the Nile, at an art festival.'), ('walls-4', 'A room in Cairo: Mona Lisa on the wall.'),
              ('walls-5', 'The same room at night.'), ('walls-6', "The carpenter's wall in Dahab.")]),
]
GALLERY = {
  'thutmose': ('', []),
  'hatshepsut': ('One more look', [('g-hatshepsut-2705', 'The finished painting, and me beside it.')]),
  'ancient-egypt': ('More from the series', [
      ('g-egypt-nefertiti', 'Nefertiti. 100 × 100 cm, oil, acrylic and ink on canvas.'),
      ('g-egypt-sphinxsketch', 'The Sphinx, drawn in front of the Sphinx, 2023.'),
      ('g-egypt-horus', 'Horus, by the studio door, 2023.'),
      ('g-egypt-night', 'The pyramids at night.'),
      ('g-egypt-king', 'A standing king, on a big board on the roof.'),
      ('g-egypt-akhenaten', 'Akhenaten, finished.'),
      ('g-egypt-pyrsketch', 'A pyramid, sketched on site at Giza.'),
      ('g-egypt-sphinx', 'The Sphinx, in paint.'),
      ('g-egypt-2748', 'Standing with Horus.'),
      ('g-egypt-statue', 'A queen against a desert sky.'),
      ('g-egypt-pyramiddog', 'A pyramid and a dog, 2024.'),
      ('g-egypt-ramses', 'A pharaoh on the easel, still in progress.')]),
  'painting-live': ('More from the road', [
      ('g-live-2542', 'At the easel, by the water.'),
      ('g-live-field', 'Yellow flowers in a green field, painted at sunset.'),
      ('g-live-nile', 'A man rowing on the Nile, drawn from the boat.'),
      ('g-live-swing', 'A swing on the beach. Pen and coloured pencil.'),
      ('g-live-camp', 'A camp by the sea, under the mountains, 2023.'),
      ('g-live-mango', 'Mangoes under the trees, 2022.'),
      ('g-live-palace', 'A crowd at the door of an old palace.')]),
  'museum-sketch': ('More museum sketches', [
      ('g-museum-gem', 'Two statues in the great hall.'),
      ('g-museum-head', 'A stone head, drawn in front of it, 2024.'),
      ('g-museum-serapis', 'A bearded head in marble.'),
      ('g-museum-6242', 'A marble bust, drawn beside it.'),
      ('g-museum-torso', 'A seated statue without its head, 2022.'),
      ('g-museum-figure', 'A painting on the museum wall, redrawn in pen.'),
      ('g-museum-2745', 'Another page from the museum.')]),
  'walls': ('More walls', [
      ('g-walls-hut', 'A beach hut by the sea.'),
      ('g-walls-7860', 'A boy in a red cloak.'),
      ('g-walls-7859', 'The same wall, from further back.'),
      ('g-walls-7692', 'A girl with a pearl earring, on a street wall.'),
      ('g-walls-7880', 'An eye, on a wall under a tree.'),
      ('g-walls-2588', 'A room of pharaohs and statues.'),
      ('g-walls-2429', 'A face in red.'),
      ('g-walls-7740', 'Fish and coral on a garden wall.'),
      ('g-walls-2563', 'A kitchen wall.'),
      ('g-walls-7709', 'Two hooded figures on an old wall.')]),
}
def reel_box(rid, label='Watch the video'):
    return f'<button class="pj-reel" data-reel="{rid}"><span class="pj-play"></span><span>{label}</span></button>'
def page_project(p):
    i = PROJECTS.index(p); nxt = PROJECTS[(i + 1) % len(PROJECTS)]
    first = p['cover']; cap = dict(p['steps'])[first]
    gtitle, gal = GALLERY.get(p['slug'], ('', []))
    facts = ''.join(f'<li>{f}</li>' for f in p['facts'])
    ar = f'<p class="ar px-ar" lang="ar">{p["ar"]}</p>' if p['ar'] else ''
    words = ''.join(f'<span class="w">{w} </span>' for w in p['en'].split())
    total = len(p['steps']) + len(gal)
    steps = ''.join(f'<figure class="px-step" data-i="{n-1}"><div class="px-ph">{pic(f"img/bts/{s}.jpg", "(max-width:900px) 86vw, 46vw", c)}</div>'
                    f'<figcaption><span class="px-n">{n:02d}</span>{c}</figcaption></figure>'
                    for n, (s, c) in enumerate(p['steps'], 1))
    lbi = [(f"img/bts/{s}.jpg", c) for s, c in p['steps']] + [(f"img/bts/{s}.jpg", c) for s, c in gal]
    cols = [[], [], []]
    for k, (s, c) in enumerate(gal):
        cols[k % 3].append(f'<figure class="px-g" data-i="{len(p["steps"]) + k}"><div class="px-gi">{pic(f"img/bts/{s}.jpg", "(max-width:700px) 46vw, 31vw", c)}</div><figcaption>{c}</figcaption></figure>')
    galsec = ''
    if gal:
        galsec = (f'<section class="px-gal"><div class="wrap"><div class="px-gh"><div class="kicker rv">{len(gal)} more photos</div>'
                  f'<h2 class="px-h2 split">{gtitle}</h2></div>'
                  f'<div class="px-cols">' + ''.join(f'<div class="px-col" data-c="{k}">{"".join(c)}</div>' for k, c in enumerate(cols)) + '</div></div></section>\n')
    vids = ''
    if p.get('reel'):
        extra = ''.join(reel_box(r, f'Watch: {t}') for t, r in p.get('more', []))
        vids = (f'<section class="pj-vid px-vid"><div class="wrap"><div class="kicker rv">The video</div><h2 class="px-h2 split">See it <em>move.</em></h2>'
                f'<div class="pj-reels">{reel_box(p["reel"])}{extra}</div><div class="pj-frame" id="pjFrame" hidden></div></div></section>')
    icon = ['IMG_1004', 'IMG_1003', 'IMG_1002'][i % 3]
    hero = pic(f"img/bts/{first}.jpg", "100vw", cap, lazy=False)
    nimg = pic(f"img/bts/{nxt['cover']}.jpg", "100vw", nxt['name'])
    lbjson = json.dumps([{'src': big(s), 'cap': c} for s, c in lbi], ensure_ascii=False)
    body = (f'<section class="px-hero"><div class="px-stage"><figure class="px-cover">{hero}</figure><div class="px-shade"></div>'
            f'<div class="px-title"><div class="kicker">{p["kicker"]}</div><h1>{p["title"]}</h1></div>'
            f'<div class="px-meta"><span>{total} photos</span><span class="px-cue">Scroll</span></div></div></section>\n'
            f'<section class="px-intro"><div class="wrap px-iw"><div class="px-side">{drawn_mark(icon, "sd big")}<ul class="pj-facts rv">{facts}</ul></div>'
            f'<div class="px-text">{ar}<p class="px-lede" id="pxLede">{words}</p></div></div></section>\n'
            f'<section class="px-track" id="pxTrack"><div class="px-pin"><div class="px-th"><div class="kicker">From the first line to the last</div>'
            f'<div class="px-count"><b id="pxNow">01</b> / {len(p["steps"]):02d}</div></div>'
            f'<div class="px-rail" id="pxRail">{steps}<div class="px-end"><span class="kicker">That was</span><b>{p["name"]}</b></div></div>'
            f'<div class="px-bar"><i id="pxBar"></i></div></div></section>\n'
            f'{galsec}{vids}\n'
            f'<a class="px-next" href="{nxt["slug"]}.html"><figure>{nimg}</figure><div class="px-nt"><span class="kicker">Next project</span><b>{nxt["name"]}</b><span class="px-go">Open</span></div></a>\n'
            f'<div class="px-all"><a href="index.html#behind" class="btn">All six projects</a></div>\n'
            f'<div class="px-lb" id="pxLb" hidden><button class="px-x" aria-label="Close">Close</button><button class="px-pv" aria-label="Previous">←</button>'
            f'<figure><img id="pxLbImg" alt=""><figcaption><span id="pxLbN"></span><span id="pxLbC"></span></figcaption></figure>'
            f'<button class="px-nx2" aria-label="Next">→</button></div>\n'
            f'<script>window.PX={lbjson};</script>\n')
    return (head(f'{p["name"]} · Behind the painting · YASSIN', f'How {p["name"]} came together, from the first lines to the last.')
            + nav('') + '<main class="px">' + body + '</main>' + contact_band() + footer() + SCRIPTS + '<script src="assets/project.js"></script>\n</body>\n</html>\n')
def behind_band():
    cards = ''.join(f'<a class="bh-card rv" href="{p["slug"]}.html"><figure>{pic("img/bts/" + p["cover"] + ".jpg", GRID3, p["name"])}</figure>'
                    f'<span class="kicker">{p["kicker"].split(" · ")[1]}</span><b>{p["name"]}</b></a>' for p in PROJECTS)
    return (f'<section class="behind" id="behind"><div class="wrap">{drawn_mark("IMG_1003", "sd big")}'
            f'<div class="kicker rv">Behind the paintings</div><h2 class="split">How six of them <em>came together.</em></h2>'
            f'<div class="bh-grid">{cards}</div></div></section>\n')

def filters(cats):
    b = '<button class="on" data-f="all">All</button>' + ''.join(f'<button data-f="{k}">{v}</button>' for k, v in cats.items())
    return f'<div class="filters rv" id="filters">{b}</div>'

for name, fn in [('index.html', page_index), ('works.html', page_works), ('studio.html', page_studio), ('clothing.html', page_clothing),
                 ('story.html', page_story), ('press.html', page_press), ('contact.html', page_contact), ('checkout.html', page_checkout), ('game.html', page_game)]:
    (HERE / name).write_text(fn(), encoding='utf-8')
    print('wrote', name)
for p in PROJECTS:
    (HERE / (p['slug'] + '.html')).write_text(page_project(p), encoding='utf-8')
    print('wrote', p['slug'])
