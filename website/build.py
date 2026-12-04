#!/usr/bin/env python3
"""Builds the YASSIN website pages from one shared layout."""
import json, pathlib

HERE = pathlib.Path(__file__).parent
MARKS = json.load(open(HERE / 'marks.json'))  # traced from Yassin's own three sketches
MARK = MARKS['IMG_1002']  # the Pharaonic profile = the logo
MW, MH, MD = MARK['w'], MARK['h'], ' '.join(MARK['paths'])
SYMBOL = f'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="mk" viewBox="0 0 {MW} {MH}"><path d="{MD}" fill-rule="evenodd"/></symbol></svg>\n'
def mark(cls='mk'):
    return f'<svg class="{cls}" viewBox="0 0 {MW} {MH}" aria-hidden="true"><use href="#mk"/></svg>'
UID = [0]
def drawn_mark(key='IMG_1002', cls='ld'):
    m = MARKS[key]; w, h, ps = m['w'], m['h'], m['paths']; UID[0] += 1; mid = f'mm{UID[0]}'
    n = len(ps)
    strokes = ''.join(f'<path d="{d}" pathLength="1" style="--d:{i*min(.09, 1.6/n):.3f}s;--s:{i/n*.55:.3f}"/>' for i, d in enumerate(ps))
    return (f'<svg class="mk draw {cls}" viewBox="0 0 {w} {h}" aria-hidden="true"><defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-30" y="-30" width="{w+60}" height="{h+60}">'
            f'<g fill="none" stroke="#fff" stroke-width="64" stroke-linecap="round" stroke-linejoin="round">{strokes}</g></mask></defs>'
            f'<path d="{' '.join(ps)}" fill-rule="evenodd" stroke="#fff" stroke-width="16" stroke-linejoin="round" mask="url(#{mid})"/></svg>')
def stamp():
    sc = 200 / MH
    return (f'<svg class="stamp" viewBox="0 0 400 400" aria-hidden="true"><defs><path id="ringP" d="M200,200 m-150,0 a150,150 0 1,1 300,0 a150,150 0 1,1 -300,0"/></defs>'
            '<g class="ring"><circle cx="200" cy="200" r="186" fill="none" stroke="currentColor" stroke-width="3"/>'
            '<text font-family="Playfair Display, Georgia, serif" font-size="36" letter-spacing="7" fill="currentColor"><textPath href="#ringP">YASSINDRAWS · ORIGINAL · YASSINDRAWS · ORIGINAL ·</textPath></text></g>'
            '<circle cx="200" cy="200" r="118" fill="none" stroke="currentColor" stroke-width="1.5"/>'
            f'<g transform="translate({200-MW*sc/2:.1f},{200-MH*sc/2:.1f}) scale({sc:.4f})"><use href="#mk" width="{MW}" height="{MH}"/></g></svg>')
PAGES = [('index.html', 'Home'), ('works.html', 'Works'), ('clothing.html', 'Clothing'),
         ('story.html', 'Story'), ('press.html', 'Press'), ('contact.html', 'Contact')]

def head(title, desc):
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
</head>
<body>
''' + SYMBOL

def nav(active):
    items = ''.join(
        f'<li><a href="{f}"{" class=\"here\"" if n == active else ""}>{n}</a></li>'
        for f, n in PAGES[1:])
    return f'''<nav class="nav" id="nav">
  <a class="logo" href="index.html" aria-label="YASSIN home">{mark()}</a>
  <button class="burger" aria-label="Menu">Menu</button>
  <ul>{items}</ul>
</nav>
'''

def footer():
    links = ''.join(f'<a href="{f}">{n}</a>' for f, n in PAGES[1:])
    return f'''<footer><div class="wrap"><span class="logo">{mark()}</span><nav>{links}</nav><span>© YASSIN · Cairo</span></div></footer>
'''

LIGHTBOX = '''<div class="lb" id="lb" role="dialog" aria-modal="true">
  <button class="close" aria-label="Close">×</button>
  <div class="img" id="lbImgWrap"><img id="lbImg" alt=""></div>
  <div class="meta">
    <small id="lbCat"></small>
    <h3 id="lbTitle"></h3>
    <div class="thumbs"></div>
    <dl></dl>
    <a class="btn sun" id="lbAsk" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Ask on Instagram</a>
  </div>
</div>
'''

SCRIPTS = '''<script src="../identity/js/gsap.min.js"></script>
<script src="../identity/js/ScrollTrigger.min.js"></script>
<script src="../identity/js/lenis.min.js"></script>
<script src="assets/site.js"></script>
'''

def contact_band():
    return '''<section class="contact">
  <div class="wrap">
    <div class="kicker rv">Contact</div>
    <h2 class="rv">Ask about a painting, or <em>a commission.</em></h2>
    <div class="btns rv">
      <a class="btn fill" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram · @yassindraws</a>
      <a class="btn" href="contact.html">All the ways to reach me</a>
    </div>
  </div>
</section>
'''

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
CCAT = {'jackets': 'Jackets', 'hoodies': 'Hoodies', 'tees': 'Tees', 'denim': 'Denim', 'trousers': 'Trousers', 'bags': 'Bags'}

PRESS = [
    ('girona', 'Film · Spain', 'Girona Film Festival', '141, official selection'),
    ('primed', 'Film · France', 'PriMed', '141 in competition'),
    ('lebanon', 'Film · Beirut', 'Lebanon Short Film Festival', '141 screened, 13th edition'),
    ('youm7', 'Press · Egypt', 'Youm7', '“The painter who won Egyptian hearts.”'),
    ('mcd', 'Radio', 'Monte Carlo Doualiya', 'An interview on Hawa El Ayam'),
    ('dayman', 'TV', 'Masr Dayman', 'A full episode'),
    ('supersat', 'YouTube', 'Super Saturday', 'About 408K views'),
    ('insider', 'Interview', 'The Insider', 'A long talk about the work'),
]

def filters(cats):
    b = '<button class="on" data-f="all">All</button>' + ''.join(f'<button data-f="{k}">{v}</button>' for k, v in cats.items())
    return f'<div class="filters rv" id="filters">{b}</div>'

FILTER_JS = '''document.getElementById('filters').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('on',x===b));
  const f=b.dataset.f;
  document.querySelectorAll('[data-c]').forEach(c=>c.classList.toggle('off',f!=='all'&&c.dataset.c!==f));
  ScrollTrigger.refresh();
});
'''

# ---------- pages ----------
def page_index():
    thumbs = lambda pics: '<div class="th">' + ''.join(f'<img src="{p}" alt="" loading="lazy">' for p in pics) + '</div>'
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
        + panel(4, 'r', '03 · Story &amp; Studio', 'I paint what <em>I lived.</em>', 'Where the paintings come from, and the room where they start.', 'story.html', [P+'st3.jpg', P+'st1.jpg', P+'st4.jpg'])
        + panel(5, 'l', '04 · Press', 'Already <em>on air.</em>', 'Festivals, TV, radio and the papers.', 'press.html', ['../press/girona.jpg', '../press/youm7.jpg', '../press/mcd.jpg'])
        + '<article class="pn c end" data-i="6">' + drawn_mark('IMG_1002', 'sc') + '<div class="k">Contact</div><h2>Ask about a painting, or <em>a commission.</em></h2>'
          '<div class="btns"><a class="btn light" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram · @yassindraws</a>'
          '<a class="btn ghost" href="contact.html">All the ways to reach me</a></div></article>\n'
    )
    names = ['Start', 'YASSIN', 'Works', 'Clothing', 'Story', 'Press', 'Contact']
    ticks = ''.join(f'<button data-i="{i}" aria-label="{n}"><span>{n}</span></button>' for i, n in enumerate(names))
    return head('YASSIN · Paintings from Cairo', 'Original paintings by YASSIN, Cairo. Every painting holds a true story.') + nav('Home') + f'''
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
''' + footer() + SCRIPTS + '''<script src="assets/film.js"></script>
</body>
</html>
'''

def page_works():
    items = [{'src': s, 'title': t, 'cat': WCAT[c], 'rows': [['Artist', 'YASSIN'], ['Medium', 'Original painting'], ['Status', 'Ask about this painting']]} for s, t, c in WORKS]
    cards = ''.join(f'<figure class="card" data-c="{c}" data-i="{i}"><div class="pic"><img src="{s}" alt="{t}" loading="lazy"></div><figcaption><b>{t}</b><span>{WCAT[c]}</span></figcaption></figure>' for i, (s, t, c) in enumerate(WORKS))
    return head('Works · YASSIN', 'Original paintings by YASSIN.') + nav('Works') + f'''
<header class="phead"><div class="wrap">
  <div class="kicker rv">Works</div>
  <h1 class="page rv">Every painting on <em>its own wall.</em></h1>
  <p class="lede rv">Tap a painting to see it close. Every one is an original.</p>
  {filters(WCAT)}
</div></header>
<main class="wrap"><div class="grid" id="grid">{cards}</div><p class="note" style="margin-top:-12vh;padding-bottom:12vh">Titles are working titles.</p></main>
''' + contact_band() + footer() + LIGHTBOX + SCRIPTS + f'''<script>
const ITEMS={json.dumps(items)};
const open=lightbox(ITEMS);
document.getElementById('grid').addEventListener('click',e=>{{const c=e.target.closest('.card');if(c)open(+c.dataset.i);}});
{FILTER_JS}cardsIn('.card');
</script>
</body>
</html>
'''

def page_clothing():
    items, cards = [], []
    for i, (f, b, t, c) in enumerate(CLOTHES):
        items.append({'src': C+f+'.jpg', 'back': (C+b+'.jpg') if b else None, 'title': t, 'cat': CCAT[c],
                      'rows': [['Line', 'YASSIN clothing'], ['Type', CCAT[c][:-1] if c not in ('denim',) else 'Denim'], ['Status', 'Ask about this piece']]})
        back = f'<img class="back" src="{C}{b}.jpg" alt="" loading="lazy"><span class="flip">Front · back</span>' if b else ''
        cards.append(f'<figure class="card" data-c="{c}" data-i="{i}"><div class="pic"><img class="front{" has-back" if b else ""}" src="{C}{f}.jpg" alt="{t}" loading="lazy">{back}</div><figcaption><b>{t}</b><span>{CCAT[c]}</span></figcaption></figure>')
    return head('Clothing · YASSIN', 'Paintings you can wear. Clothing by YASSIN.') + nav('Clothing') + f'''
<header class="phead"><div class="wrap">
  <div class="kicker rv">Clothing</div>
  <h1 class="page rv">Paintings you can <em>wear.</em></h1>
  <p class="lede rv">The same brush, on jackets, hoodies, tees and denim. Tap a piece to see it close.</p>
  {filters(CCAT)}
</div></header>
<main class="wrap"><div class="wear" id="grid">{''.join(cards)}</div></main>
<section class="manifesto"><div class="wrap"><p class="rv">It’s not clothes. <em>It’s just art.</em></p><small class="rv">YASSIN clothing</small></div></section>
''' + contact_band() + footer() + LIGHTBOX + SCRIPTS + f'''<script>
const ITEMS={json.dumps(items)};
const open=lightbox(ITEMS);
document.getElementById('grid').addEventListener('click',e=>{{const c=e.target.closest('.card');if(c)open(+c.dataset.i);}});
{FILTER_JS}cardsIn('.card');
</script>
</body>
</html>
'''

def page_story():
    return head('Story · YASSIN', 'The story behind the paintings, and the studio where they start.') + nav('Story') + f'''
<header class="phead"><div class="wrap">
  <div class="kicker rv">Story</div>
  <h1 class="page rv">I paint what <em>I lived.</em></h1>
  <p class="lede rv">Every painting starts from something real: a street, a face, a feeling I could not say out loud. Colour is how I say it.</p>
</div></header>
<section class="story">
  <div class="wrap cols">
    <div>
      <div class="kicker rv">The film</div>
      <h2 class="rv">My story, <em>on screen.</em></h2>
      <p class="lede rv">141 is a short film about my story. It travelled further than I ever did.</p>
      <div class="facts rv">
        <div><b>141</b><span>The film about my story</span></div>
        <div><b>Girona</b><span>Official selection, 2025</span></div>
        <div><b>PriMed</b><span>In competition, 2025</span></div>
        <div><b>Beirut</b><span>Lebanon Short Film Festival, 2026</span></div>
      </div>
    </div>
    <figure class="rv"><img src="{P}st7.jpg" alt="YASSIN in the studio" loading="lazy"></figure>
  </div>
</section>
<section class="studio">
  <div class="wrap">
    <div class="kicker rv">Studio</div>
    <h2 class="rv">Where every painting <em>starts.</em></h2>
    <p class="lede rv">Green walls, paintings all around, paint on everything.</p>
    <div class="strip">
      <figure class="rv"><img src="{P}st3.jpg" alt="The studio" loading="lazy"></figure>
      <figure class="rv"><img src="{P}st1.jpg" alt="Painting in the studio" loading="lazy"></figure>
      <figure class="rv"><img src="{P}st4.jpg" alt="YASSIN with a painting" loading="lazy"></figure>
    </div>
    <div class="voice rv"><span class="dot"><i></i></span><p><b>Hear the painting</b>Every painting will carry a short voice note from me about one detail.</p></div>
  </div>
</section>
''' + contact_band() + footer() + SCRIPTS + '''</body>
</html>
'''

def page_press():
    cards = ''.join(f'<div class="item rv"><img src="../press/{p[0]}.jpg" alt="{p[2]}" loading="lazy"><div><small>{p[1]}</small><b>{p[2]}</b><span>{p[3]}</span></div></div>' for p in PRESS)
    return head('Press · YASSIN', 'Festivals, TV, radio and press about YASSIN.') + nav('Press') + f'''
<header class="phead"><div class="wrap">
  <div class="kicker rv">Press</div>
  <h1 class="page rv">Already <em>on air.</em></h1>
  <p class="lede rv">Festivals, TV, radio and the papers.</p>
</div></header>
<main class="wrap"><div class="press-grid">{cards}</div></main>
''' + contact_band() + footer() + SCRIPTS + '''</body>
</html>
'''

def page_contact():
    return head('Contact · YASSIN', 'Ask about a painting, a piece of clothing or a commission.') + nav('Contact') + '''
<section class="contact" style="padding-top:clamp(150px,24vh,240px);min-height:100vh">
  <div class="wrap">
    <div class="kicker rv">Contact</div>
    <h1 class="page rv" style="max-width:14ch;margin-left:auto;margin-right:auto">Ask about a painting, or <em>a commission.</em></h1>
    <div class="btns rv">
      <a class="btn fill" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram · @yassindraws</a>
      <a class="btn" href="https://www.tiktok.com/@yassindraw" target="_blank" rel="noopener">TikTok</a>
      <a class="btn" href="https://facebook.com/yassin1911" target="_blank" rel="noopener">Facebook</a>
    </div>
    <div class="ways">
      <div class="rv"><b>A painting</b><p>Send me the name of the painting from the Works page.</p></div>
      <div class="rv"><b>Clothing</b><p>Send me the name of the piece from the Clothing page.</p></div>
      <div class="rv"><b>Press &amp; festivals</b><p>Message me and my team will get back to you.</p></div>
    </div>
  </div>
</section>
''' + footer() + SCRIPTS + '''</body>
</html>
'''

for name, fn in [('index.html', page_index), ('works.html', page_works), ('clothing.html', page_clothing),
                 ('story.html', page_story), ('press.html', page_press), ('contact.html', page_contact)]:
    (HERE / name).write_text(fn(), encoding='utf-8')
    print('wrote', name)
