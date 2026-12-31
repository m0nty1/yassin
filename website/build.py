import re
import hashlib
#!/usr/bin/env python3
"""Builds the YASSIN website pages from one shared layout."""
import json, pathlib, re
import fonts_local

HERE = pathlib.Path(__file__).parent
MARKS = json.load(open(HERE / 'marks.json'))  # traced from Yassin's own three sketches
_rn = lambda d: re.sub(r'-?\d+\.\d+', lambda m: str(round(float(m.group()))), d)
for _m in MARKS.values(): _m['paths'] = [_rn(p) for p in _m['paths']]
MARK = MARKS['IMG_1002']  # the Pharaonic profile = the logo
MW, MH, MD = MARK['w'], MARK['h'], ' '.join(MARK['paths'])
# only the two paper filters are used (by the linocut/charcoal headings in site.css); the logo shapes are drawn from img/marks,
# so they are no longer inlined in every page (that was ~140 KB of unused path data per page)
SYMBOL = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true">'
          + '<filter id="fRough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>'
          + '<filter id="fPrint" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="8"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>'
          + '</svg>\n')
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
# the marks as Yassin's team picked them: line cuts (take any colour), night cuts (cream + sunflower), and canvases
from PIL import Image as _PI
_MS = {f.stem: _PI.open(f).size for f in (HERE / 'img/marks').glob('*.webp') if not f.stem.endswith('-s')}
def cut(name, cls='', small=False):
    w, h = _MS[name]; u = f'url(img/marks/{name}{"-s" if small else ""}.webp)'
    return f'<i class="ic cut {cls}" style="aspect-ratio:{w}/{h};-webkit-mask-image:{u};mask-image:{u}"></i>'
def mpic(name, cls=''):
    w, h = _MS[name]
    return (f'<img class="ic {cls}" src="img/marks/{name}-s.webp" srcset="img/marks/{name}-s.webp 460w, img/marks/{name}.webp 900w" '
            f'sizes="(max-width:760px) 62vw, 460px" width="{w}" height="{h}" alt="" decoding="async">')
def solo(name, cls=''):  # one logo per scene, as it was drawn, no frame; the menu logo is the second one and never repeats its family
    fam, tq = name.split('-')
    body = cut(name) if ('sc' in cls.split() and tq != 'inverted') else mpic(name)
    return f'<div class="duo {cls}" data-mk="{fam if fam != "sign" else ""}" data-tq="{tq}" aria-hidden="true">{body}</div>'
def logo_loop():
    return '<span class="lg" aria-hidden="true">' + cut('profile-icon', 'profile', True) + cut('eye-icon', 'eye', True) + cut('totem-icon', 'totem', True) + '</span>'
DUOS = {  # every logo of the family is used once; each scene is set in the technique of its logo
    'works': ('eye-paint', 'v-w'), 'band-works': ('profile-charcoal', 'v-side'), 'museum': ('profile-paint', 'v-c'),
    'clothing': ('profile-linocut', ''), 'band-clothing': ('eye-stamp', 'v-c v-spin'), 'band-story': ('totem-full', 'v-r'),
    'press': ('profile-cutout', 'v-r'), 'collab': ('eye-inverted', 'v-bg'), 'contact': ('totem-paint', 'v-tall'),
    'cart': ('eye-full', 'v-k'), 'done': ('totem-stamp', 'v-c'), 'game': ('profile-horiz', 'v-c v-g')}
def pduo(key, cls='big'):
    name, v = DUOS[key]
    return solo(name, f'{cls} {v}'.strip())
PAGES = [('index.html', 'Home'), ('works.html', 'Works'), ('studio.html', 'Museum'), ('clothing.html', 'Clothing'),
         ('story.html', 'Story'), ('press.html', 'Press'), ('game.html', 'Play'), ('contact.html', 'Contact')]

# page loader: the header's three icons are inked in one after another while the page and its pictures and videos load; a counter and a line run from 0% to 100%
PGL_CSS = '<style>.pgl{position:fixed;inset:0;z-index:2147483000;background:#FAF7F0;color:#1C1C1C;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;transition:opacity .5s ease,visibility .5s;animation:pglOff .5s 12s forwards}.pgl.out{opacity:0;visibility:hidden}.pgl.in{opacity:0;animation:none}.pgl.in.on{opacity:1}' \
  '.pgl .pms{position:relative;width:150px;height:150px}.pgl .pm{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;width:100%;height:100%;fill:rgba(28,28,28,0);stroke:currentColor;stroke-width:4;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:var(--len,9000);stroke-dashoffset:var(--len,9000);opacity:0;animation:pglDraw 4.8s cubic-bezier(.5,0,.3,1) infinite}.pgl .pm.m1{animation-delay:1.6s}.pgl .pm.m2{animation-delay:3.2s}' \
  '.pgl .pgb{width:min(220px,56vw);display:flex;flex-direction:column;align-items:center;gap:12px}.pgl .pgt{position:relative;width:100%;height:2px;background:rgba(28,28,28,.12);border-radius:2px}.pgl .pgf{position:absolute;inset:0 auto 0 0;width:0;background:#1C1C1C;border-radius:2px}.pgl .pgf:after{content:"";position:absolute;right:-4px;top:50%;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;background:#F2B705;box-shadow:0 0 0 4px rgba(242,183,5,.18)}[dir=rtl] .pgl .pgf{inset:0 0 0 auto}[dir=rtl] .pgl .pgf:after{right:auto;left:-4px}' \
  '.pgl .pgn{display:flex;align-items:baseline;gap:10px;font:600 30px/1 Caveat,"Segoe Script",cursive}.pgl .pgn i{font:500 11px/1 Inter,Arial,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#6B645A;font-style:normal}[dir=rtl] .pgl .pgn i{font:500 13px/1 Alexandria,sans-serif;letter-spacing:0}.pgl .pgn b{font-weight:600;min-width:2.6ch;text-align:center;font-variant-numeric:tabular-nums}' \
  '@keyframes pglDraw{0%{stroke-dashoffset:var(--len,9000);fill:rgba(28,28,28,0);opacity:1}19%{stroke-dashoffset:0;fill:rgba(28,28,28,0)}25%{fill:rgba(28,28,28,1)}30%{opacity:1}33.3%,100%{stroke-dashoffset:0;fill:rgba(28,28,28,1);opacity:0}}@keyframes pglOff{to{opacity:0;visibility:hidden}}' \
  '@media(prefers-reduced-motion:reduce){.pgl .pm{animation:none;stroke-dashoffset:0;fill:currentColor}.pgl .pm.m0{opacity:1}}' \
  'img.ldg{background:linear-gradient(100deg,rgba(28,28,28,.07) 35%,rgba(28,28,28,.02) 50%,rgba(28,28,28,.07) 65%) 0 0/300% 100%;animation:ldg 1.4s linear infinite}@keyframes ldg{from{background-position:100% 0}to{background-position:0 0}}</style>\n'
_IC = json.load(open(HERE / 'icons.json'))  # the header's three icons, traced by trace_icons.py
_PMS = ''.join(f'<svg class="pm m{i}" viewBox="0 0 {_IC[k]["w"]} {_IC[k]["h"]}" preserveAspectRatio="xMidYMid meet"><path d="{_IC[k]["d"]}" fill-rule="evenodd"/></svg>' for i, k in enumerate(['profile', 'eye', 'totem']))
PGL = ('<div class="pgl" id="pgl" aria-hidden="true"><div class="pms">' + _PMS + '</div><div class="pgb"><div class="pgt"><span class="pgf"></span></div><div class="pgn"><i>Loading</i><b>0%</b></div></div></div>\n'
  + "<script>(function(){var d=document,L=d.getElementById('pgl'),t0=Date.now(),gone=0,tot=1,dn=0,shown=0,ready=0,F=L.querySelector('.pgf'),N=L.querySelector('.pgn b');\n"
  + "[].forEach.call(L.querySelectorAll('.pm path'),function(p){try{p.parentNode.style.setProperty('--len',Math.ceil(p.getTotalLength()))}catch(e){}});\n"
  + "window.PGL=L.outerHTML;\n"
  + "function hide(){if(gone)return;gone=1;L.classList.add('out');setTimeout(function(){L.remove()},550)}\n"
  + "function tick(){if(gone)return;var tg=ready&&dn>=tot?100:Math.min(99,dn/tot*100);shown+=(tg-shown)*(tg>=100?.22:.09);if(tg-shown<.4)shown=tg;var v=Math.floor(shown);F.style.width=shown+'%';N.textContent=v+'%';if(v>=100&&Date.now()-t0>500){setTimeout(hide,180);return}requestAnimationFrame(tick)}requestAnimationFrame(tick);\n"
  + "function one(){dn++}\n"
  + "function want(el){if(el.pglw||gone)return;el.pglw=1;if(el.tagName==='IMG'){if(!el.getAttribute('src')||el.complete)return;if(el.loading==='lazy'){var r=el.getBoundingClientRect();if(!r.width||r.top>innerHeight*1.5)return}tot++;el.classList.add('ldg');var f=function(){el.removeEventListener('load',f);el.removeEventListener('error',f);el.classList.remove('ldg');one()};el.addEventListener('load',f);el.addEventListener('error',f);setTimeout(function(){if(el.pglw===1){el.pglw=2;f()}},6000)}\n"
  + " else if(el.tagName==='VIDEO'){if(el.readyState>=2||el.preload==='none')return;var q=el.getBoundingClientRect();if(q.top>innerHeight*1.5)return;tot++;var g=function(){if(el.pglw===2)return;el.pglw=2;one()};el.addEventListener('loadeddata',g);el.addEventListener('error',g);setTimeout(g,6000)}}\n"
  + "function scan(x){if(x.nodeType!==1)return;if(x.tagName==='IMG'||x.tagName==='VIDEO')want(x);x.querySelectorAll&&[].forEach.call(x.querySelectorAll('img,video'),want)}\n"
  + "d.addEventListener('load',function(e){var t=e.target;if(t.tagName==='IMG')t.classList.remove('ldg')},true);d.addEventListener('error',function(e){var t=e.target;if(t.tagName==='IMG')t.classList.remove('ldg')},true);\n"
  + "new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==='attributes'){var t=m.target;if(t.tagName==='IMG'&&!t.complete){if(gone)t.classList.add('ldg');else{t.pglw=0;want(t)}}}else m.addedNodes.forEach(function(x){if(gone){if(x.nodeType===1)[].forEach.call(x.tagName==='IMG'?[x]:(x.querySelectorAll?x.querySelectorAll('img'):[]),function(i){if(i.getAttribute('src')&&!i.complete)i.classList.add('ldg')})}else scan(x)})})}).observe(d.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});\n"
  + "d.addEventListener('DOMContentLoaded',function(){scan(d.body);ready=1;(d.fonts&&d.fonts.ready||Promise.resolve()).then(one,one)});\n"
  + "setTimeout(function(){ready=1;dn=tot},10000);\n"
  + "addEventListener('pageshow',function(e){if(e.persisted)[].forEach.call(d.querySelectorAll('.pgl'),function(x){x.remove()})});})();</script>\n")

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
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@400;500;600&family=Alexandria:wght@400;500&family=Caveat:wght@600&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&text=%D8%B9&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/site.css">
{PGL_CSS}{extra}</head>
<body>
''' + SYMBOL + PGL

# the menu is a gallery wall: each page hangs as a framed picture of what it holds
MENU = {'works.html': ('works', 'All the paintings'), 'studio.html': ('museum', 'Walk through the hall'),
        'clothing.html': ('clothing', 'Painted by hand'), 'story.html': ('story', 'Where it all began'),
        'press.html': ('press', 'On screen and in print'), 'game.html': ('play', 'Bring the colour back'),
        'contact.html': ('contact', 'Come to the studio')}
SOCIAL = ''.join(f'<a href="{u}" target="_blank" rel="noopener">{n}</a>' for n, u in (
    ('Instagram', 'https://instagram.com/yassindraws'), ('TikTok', 'https://www.tiktok.com/@yassindraw'),
    ('YouTube', 'https://www.youtube.com/@yassindraws'), ('Facebook', 'https://www.facebook.com/yassindraws/'),
    ('X', 'https://x.com/yassindraws')))
_MAR = {}
def menu_ar(key):
    if key not in _MAR:
        w, h = _PI.open(HERE / f'img/menu/{key}.webp').size
        _MAR[key] = round(w / h, 3)
    return _MAR[key]

def nav(active):
    items = ''.join(
        f'<li data-ar="{menu_ar(MENU[f][0])}"><i class="wire" aria-hidden="true"></i><a href="{f}"{" class=\"here\"" if n == active else ""}>'
        f'<span class="fr" aria-hidden="true"><img data-src="img/menu/{MENU[f][0]}.webp" alt=""></span>'
        f'<span class="mlb"><b><sup>0{k + 1}</sup><span>{n}</span></b><small>{MENU[f][1]}</small></span></a></li>'
        for k, (f, n) in enumerate(PAGES[1:]))
    return f'''<nav class="nav" id="nav">
  <a class="logo" href="index.html" aria-label="YASSIN home">{logo_loop()}</a>
  @@LANG@@
  <a class="cartlink" href="checkout.html" aria-label="Cart">Cart <b id="cartN">0</b></a>
  <button class="burger" aria-label="Menu">Menu</button>
  <ul>{items}<li class="soc"><span>Follow me</span>{SOCIAL}</li></ul>
</nav>
'''

def footer():
    links = ''.join(f'<a href="{f}">{n}</a>' for f, n in PAGES[1:])
    return f'''<footer><div class="wrap"><nav>{links}<a href="commission.html">Order a painting</a><a href="#" data-cookies>Cookies</a></nav><div class="ft-end"><span>© YASSIN · Cairo</span>{credit()}</div></div></footer>
'''

AYMAN_WA = 'https://wa.me/201016090663'
def credit(label='Created by'):
    """Ayman's signature: a quiet line, his name in italic with a sunflower brush stroke that draws itself in."""
    return (f'<p class="credit"><span class="cr-k">{label}</span>'
            f'<a href="{AYMAN_WA}" target="_blank" rel="noopener" aria-label="Message Ayman Magdy on WhatsApp (opens in a new tab)"><span class="cr-n">Ayman Magdy</span>'
            '<svg class="cr-s" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 13c22-6 46-7 70-4s40 5 62 1 38-7 62-3"/></svg></a></p>')


# ---------- images: light WebP copies in a few widths (made once, kept in img/r/) ----------
from PIL import Image as _Im
RW = (480, 720, 1080, 1800)
GRID3 = '(max-width:700px) 92vw, (max-width:1100px) 46vw, 30vw'
GRID4 = '(max-width:700px) 46vw, (max-width:1100px) 31vw, 23vw'
_VC = {}
def _rgb(im):
    """A cut-out picture (a round canvas) keeps its transparency; every other picture is plain RGB."""
    return im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') and 'A' in im.convert('RGBA').getbands() and im.convert('RGBA').getextrema()[3][0] < 255 else im.convert('RGB')
def is_cut(src):
    """True when the picture is cut out of its background, so its shadow has to follow its own shape."""
    if src not in _CUT: _CUT[src] = _rgb(_Im.open((HERE / src).resolve())).mode == 'RGBA'
    return _CUT[src]
_CUT = {}
def variants(src):
    """[(url, width)] for a source image, smallest first; the last one is the sharpest."""
    if src in _VC: return _VC[src]
    p = (HERE / src).resolve(); W, Hh = _Im.open(p).size; out = []
    for w in sorted({min(w, W) for w in RW}):
        dst = HERE / 'img' / 'r' / f'{p.stem}-{w}.webp'
        if not dst.exists():
            dst.parent.mkdir(exist_ok=True)
            im = _rgb(_Im.open(p))
            if w < W: im = im.resize((w, round(Hh * w / W)), _Im.LANCZOS)
            im.save(dst, 'WEBP', quality=82 if w >= 1800 or w == W else 80, method=6)
        out.append((f'img/r/{dst.name}', w))
    _VC[src] = (out, (W, Hh)); return _VC[src]
TW = (360, 640, 960)
GRIDW = '(max-width:700px) 46vw, (max-width:1100px) 31vw, 22vw'
def tsrc(src, w):
    """URL of one grid thumbnail (made by thumb())."""
    p = (HERE / src).resolve(); W = _Im.open(p).size[0]; thumb(src, ''); return f'img/r/{p.stem}-t{min(w, W)}.webp'
def thumb(src, sizes, alt=''):
    """Light grid picture: small WebP copies (q66) made only for the grid; the big view still uses variants()."""
    p = (HERE / src).resolve(); W, Hh = _Im.open(p).size; v = []
    for w in sorted({min(w, W) for w in TW}):
        dst = HERE / 'img' / 'r' / f'{p.stem}-t{w}.webp'
        if not dst.exists():
            im = _rgb(_Im.open(p))
            if w < W: im = im.resize((w, round(Hh * w / W)), _Im.LANCZOS)
            im.save(dst, 'WEBP', quality=66, method=6)
        v.append((f'img/r/{dst.name}', w))
    h = round(Hh * v[-1][1] / W)
    return f'<img src="{v[min(1, len(v)-1)][0]}" srcset="{", ".join(f"{u} {w}w" for u, w in v)}" sizes="{sizes}" width="{v[-1][1]}" height="{h}" alt="{alt}" loading="lazy" decoding="async">'
def big(src):
    return variants(src)[0][-1][0]
def pic(src, sizes, alt='', lazy=True):
    v, (W, Hh) = variants(src)
    mid = next((u for u, w in v if w >= 720), v[-1][0])
    load = 'loading="lazy" decoding="async"' if lazy else 'fetchpriority="high" decoding="async"'
    return f'<img src="{mid}" srcset="{", ".join(f"{u} {w}w" for u, w in v)}" sizes="{sizes}" alt="{alt}" {load}>'

# ---------- data ----------
P = '../identity/img/'
# Works page: Ayman's picks (Dec 2026). Data lives in works.json (also read by the 3D studio). Titles are working names.
WORKS_DATA = json.load(open(HERE / 'works.json', encoding='utf-8'))
WORKS = [(w['src'], w['en'], w['cat']) for w in WORKS_DATA]
WCAT = {'egypt': 'Ancient Egypt', 'people': 'People', 'places': 'Places', 'flowers': 'Flowers', 'animals': 'Animals', 'dreams': 'Dreams', 'stories': 'Stories'}

C = 'img/clothes/'
# Clothing: edited in the dashboard (admin.html), brought here by content_sync.py. Hidden pieces are not in the file.
CLOTHES_DATA = json.load(open(HERE / 'clothing.json', encoding='utf-8'))
def look_id(c): return re.sub(r'[^A-Za-z0-9]', '_', c['front'].rsplit('/', 1)[-1].rsplit('.', 1)[0])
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
def fresh(html):
    """Add a short content stamp to our own scripts and styles, so a browser never keeps an old copy after an update."""
    def v(m):
        f = HERE / m.group(2)
        return m.group(0) if not f.exists() else f'{m.group(1)}"{m.group(2)}?v={hashlib.md5(f.read_bytes()).hexdigest()[:8]}"'
    html = re.sub(r'((?:src|href)=)"(assets/[\w./-]+\.(?:js|css))"', v, html)
    # the 3D library is imported by the museum script without a stamp; a stamped preload made phones download it twice
    return re.sub(r'(rel="modulepreload" href="assets/three/[\w.-]+\.js)\?v=\w+', r'\1', html)

from names import REAL_EN, REAL_AR  # Yassin's real name, the second name beside YASSIN
def page_index():
    thumbs = lambda pics: '<div class="th">' + ''.join(f'<img src="{H(p)}" alt="" loading="lazy" decoding="async">' for p in pics) + '</div>'
    H = lambda p: ('img/home/' + p.rsplit('/', 1)[1][:-4] + '.webp') if ('identity/img/' in p or 'img/clothes/' in p or 'img/works/' in p) else variants(p)[0][0][0]
    def panel(i, side, kicker, title, text, href=None, pics=None, extra=''):
        k = solo(ICONS[i][0], ('sc ' + ICONS[i][1]).strip()) + (f'<div class="k">{kicker}</div>' if kicker else '')
        t = f'<p class="t">{text}</p>' if text else ''
        m = f'<a class="more" href="{href}">Open</a>' if href else ''
        return f'<article class="pn {side}" data-i="{i}">{k}<h2>{title}</h2>{t}{thumbs(pics) if pics else ""}{m}{extra}</article>\n'
    ICONS = {1: ('eye-oneline', 'v-o'), 2: ('totem-inverted', 'v-up'), 3: ('profile-oneline', 'v-o'), 4: ('sign-horiz', 'v-h'), 5: ('totem-oneline', 'v-t')}
    panels = (
        '<article class="pn c hero" data-i="0">' + solo('profile-inverted', 'sc') +
        '<h1>Every painting holds a <em>true story.</em></h1>'
        '<div class="cue">Scroll to step inside<i></i></div></article>\n'
        + panel(1, 'l', 'Who I am', 'The Egyptian artist who turned pain into <em>colour.</em>', '',
                extra='<p class="ar">ياسين هو الفنان المصري اللي حوّل الوجع لألوان، وكل لوحة عنده حكاية حقيقية.</p>' + (f'<p class="aka">YASSIN, aka {REAL_EN}</p>' if REAL_EN else ''))
        + panel(2, 'r', '01 · Works', 'Every painting on <em>its own wall.</em>', 'Flowers, stone heads, streets and faces. Open any painting and look closer.', 'works.html', ['img/works/ART-0007.jpg', 'img/works/ART-0060.jpg', 'img/works/ART-0005.jpg'])
        + panel(3, 'l', '02 · Clothing', 'Paintings you can <em>wear.</em>', 'Jackets, hoodies, tees and denim, painted with the same hand.', 'clothing.html', [C+'6287.jpg', C+'6316.jpg', C+'6577.jpg'])
        + panel(4, 'r', '03 · Story &amp; Studio', 'I paint what <em>I lived.</em>', 'Where the paintings come from, and the room where they start.', 'story.html', [P+'st4.jpg', P+'st3.jpg', P+'st7.jpg'], extra='<a class="more" href="studio.html">Walk through the museum</a>')
        + panel(5, 'l', '04 · Press', 'Already <em>on air.</em>', 'Festivals, TV, radio and the papers.', 'press.html', ['../press/girona.jpg', '../press/youm7.jpg', '../press/mcd.jpg'])
        + '<article class="pn c end" data-i="6">' + solo('profile-stamp', 'sc v-spin') + '<div class="k">Contact</div><h2>Ask about a painting, or <em>a commission.</em></h2>'
          '<div class="btns"><a class="btn light" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram · @yassindraws</a>'
          '<a class="btn ghost" href="contact.html">All the ways to reach me</a></div></article>\n'
    )
    names = ['Start', 'YASSIN', 'Works', 'Clothing', 'Story', 'Press', 'Contact']
    ticks = ''.join(f'<button data-i="{i}" aria-label="{n}"><span>{n}</span></button>' for i, n in enumerate(names))
    return head('YASSIN · Paintings from Cairo', 'Original paintings by YASSIN, Cairo. Every painting holds a true story.', '<link rel="preload" as="image" href="film/seven/d/000.webp" media="(min-width:700px), (min-resolution:2.5dppx)" fetchpriority="high">\n<link rel="preload" as="image" href="film/seven/m/000.webp" media="(max-width:699px) and (max-resolution:2.49dppx)" fetchpriority="high">\n') + nav('Home') + f'''
<section class="film" id="top">
  <div class="stage" id="stage">
    <div id="cvWrap"><canvas id="cv" aria-hidden="true"></canvas></div>
    <canvas id="brush" aria-hidden="true"></canvas>
    <div class="load" id="load">Loading the painting</div>
    <div class="panels">
{panels}    </div>
    <nav class="ticks" id="ticks" aria-label="Sections">{ticks}</nav>
    <div class="prog" id="prog"><i></i></div>
  </div>
</section>
<div class="cur" id="cur"><span>Open</span></div>
''' + footer() + SCRIPTS + '''<script src="assets/film.js"></script>
</body>
</html>
'''

# the small shared database behind the live museum visitors, the visitor numbers and the game board (public key, safe in the page)
NET = '<script>window.YNET = { url: "https://xaubkdzqplafbclmldvu.supabase.co", key: "sb_publishable_ToERYDHltBtVzlGG8OdPeQ_cVFHu1HG" };</script>\n'
SCRIPTS = '''<script src="assets/i18n.js"></script>
<script src="../identity/js/gsap.min.js"></script>
<script src="../identity/js/ScrollTrigger.min.js"></script>
<script src="../identity/js/lenis.min.js"></script>
<script src="assets/site.js"></script>
<script src="assets/brush.js"></script>
<script src="assets/art.js"></script>
'''

import os, urllib.parse
WA_NUMBER = '201030733181'  # the WhatsApp number people write to, with the country code (201xxxxxxxxx). Empty: no WhatsApp buttons anywhere.
WA = re.sub(r'\D', '', os.environ.get('YASSIN_WA') or WA_NUMBER)
WA_ICON = '<svg class="wa-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 8.5c-.6.5-.8 1.3-.4 2.3.7 1.7 2.1 3.1 3.8 3.8 1 .4 1.8.2 2.3-.4l.3-.6-1.6-1-.7.6c-.9-.3-1.9-1.3-2.2-2.200l.6-.7-1-1.6-.6.3Z" fill="currentColor"/></svg>'
def wa(label, text='', cls='', attrs=''):
    """A WhatsApp button. The opening words ride in data-label (so the Arabic page gets its own); art.js puts them in the link."""
    if not WA: return ''
    return f'<a class="{("btn wa " + cls).strip()}"{attrs} href="https://wa.me/{WA}" data-label="{text}" target="_blank" rel="noopener">{WA_ICON}<span>{label}</span></a>'

def contact_band(key):
    return f'''<section class="contact">
  <div class="wrap">
    {pduo('band-' + key)}
    <h2 class="split">Ask about a painting, or <em>a commission.</em></h2>
    <div class="btns rv">
      <a class="btn fill" href="contact.html">Write to me</a>
      <a class="btn" href="commission.html">Order a painting</a>
      <a class="btn" href="https://instagram.com/yassindraws" target="_blank" rel="noopener">Instagram · @yassindraws</a>
    </div>
  </div>
</section>
'''

def phead(kicker, title, lede, icon, extra=''):
    return f'''<header class="phead"><div class="wrap">
  {pduo(icon)}
  <div class="kicker rv">{kicker}</div>
  <h1 class="page split">{title}</h1>
  <p class="lede rv">{lede}</p>{extra}
</div></header>
'''

def field(name, label, kind='text', req=True, opts=None, full=False):
    r = ' required' if req else ''
    cls = ' class="full"' if full else ''
    if kind == 'select':
        o = ''.join(f'<option value="{x}">{x}</option>' for x in opts)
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

BASIC = [field('name', 'Your name'), field('email', 'Email', 'email'), field('phone', 'Phone', 'tel'), field('country', 'Country', 'text', False)]

def product_view(kind):
    if kind == 'painting':
        f = ('<p class="pv-gone" id="pvGone" hidden>This painting has found its home. <a href="commission.html">Ask me to paint one for you</a></p>'
             + '<div class="pv-acts">' + wa('Ask on WhatsApp', '', 'pv-wa', ' id="pvWa"') + '<button class="btn pv-share" id="pvLink" type="button" hidden>Share this painting</button></div>'
             + form('painting', 'Painting inquiry', BASIC + [field('message', 'Anything you want to ask', 'area', False)], 'I want this painting'))
    else:
        sizes = ''.join(f'<button type="button" data-s="{s}"{" class=\"on\"" if s == "M" else ""}>{s}</button>' for s in ['S', 'M', 'L', 'XL'])
        f = f'''<div class="buy" id="buy">
      <div class="opt"><span>Size</span><div class="sizes" id="sizes">{sizes}</div></div>
      <div class="opt"><span>Quantity</span><div class="qty"><button type="button" data-d="-1" aria-label="Less">−</button><b id="qty">1</b><button type="button" data-d="1" aria-label="More">+</button></div></div>
      <button class="btn fill add" id="addCart" type="button">Add to cart</button>
      <p class="msg" id="addMsg" role="status"></p>
      <form class="inq nt" id="pvNotify" data-kind="notify" data-subject="Tell me when it is back" novalidate hidden>
        <input type="text" name="_honey" class="hp" tabindex="-1" autocomplete="off">
        <p class="nt-l">Sold out. Leave your number, and we tell you if a piece like it is painted again.</p>
        <div class="nt-row"><label><span>Mobile number</span><input type="tel" name="phone" required></label><button class="btn fill" type="submit">Let me know</button></div>
        <p class="msg" role="status"></p>
      </form>
      {wa('Ask on WhatsApp', '', 'pv-wa', ' id="pvWa"')}
      <button class="btn pv-share" id="pvShare" type="button">Share this piece</button>
      <p class="cod">Cash on delivery across Egypt. We call you to confirm the price and delivery before anything ships.</p>
    </div>'''
    return f'''<div class="pv" id="pv" data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="pvTitle">
  <button class="close" aria-label="Close">Close</button>
  <div class="pv-img"><div class="tilt" id="pvTilt"><img id="pvImg" alt=""></div><p class="pv-zh" id="pvZh" hidden>Scroll or click to zoom</p><div class="thumbs" id="pvThumbs"></div></div>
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

STATUS = {'available': 'Available', 'sold': 'Sold Out', 'collection': 'In a collection'}
def status(w):
    return w.get('status') if w.get('status') in STATUS else ('sold' if w.get('sold') else '')

def page_works():
    def rows(w):
        r = [['Artist', 'YASSIN']] + ([['Arabic title', w['ar']]] if w['ar'] else []) + [['Medium', w['med'] or 'Original painting']]
        if w['size']: r.append(['Size', w['size']])
        if w['year']: r.append(['Year', w['year']])
        r.append(['Edition', 'One of one'])
        if status(w): r.insert(0, ['Status', STATUS[status(w)]])
        return r
    items = [{'id': 'w-' + slug(w['en']), 'src': next((u for u, x in variants(w['src'])[0] if x >= 1080), big(w['src'])), 'title': w['en'], 'cat': WCAT[w['cat']], 'rows': rows(w), 'zoom': big(w['src']), 'cut': is_cut(w['src']), 'sold': bool(w.get('sold')), 'st': status(w), 'page': slug(w['en']), 'cap': w.get('cap_en') or '', 'cap_ar': w.get('cap_ar') or '', 'voice': w.get('voice') or '', 'video': w.get('video') or ''} for w in WORKS_DATA]
    def card(i, w):
        st = status(w); tag = f'<i class="stag st-{st}">{STATUS[st]}</i>' if st else ''
        yr = (re.findall(r'(?:19|20)\d\d', str(w.get('year') or '')) or ['0'])[-1]
        find = _hh.escape((w['en'] + ' ' + (w.get('ar') or '') + ' ' + i18n_build.TR.get(w['en'], '') + ' ' + WCAT[w['cat']] + ' ' + i18n_build.TR.get(WCAT[w['cat']], '') + ' ' + str(w.get('year') or '') + ' ' + (w.get('med') or '')).lower(), quote=True)
        return (f'<figure class="card paint wk{" cut" if is_cut(w["src"]) else ""}" data-c="{w["cat"]}" data-i="{i}" data-y="{yr}" data-st="{st}" data-find="{find}">'
                f'<div class="pic">{thumb(w["src"], GRIDW, w["en"])}{tag}</div><figcaption><b>{w["en"]}</b><span>{WCAT[w["cat"]]}</span></figcaption></figure>')
    cards = ''.join(card(i, w) for i, w in enumerate(WORKS_DATA))
    sorts = ''.join(f'<option value="{k}">{v}</option>' for k, v in (('hung', 'As Yassin hung them'), ('az', 'Name, A to Z'), ('new', 'Newest first'), ('avail', 'Available first')))
    n = len(WORKS_DATA); cnt = {k: sum(w['cat'] == k for w in WORKS_DATA) for k in WCAT}
    tabs = f'<button class="on" data-f="all" data-n="{n}">All<sup>{n}</sup></button>' + ''.join(
        f'<button data-f="{k}" data-n="{cnt[k]}">{v}<sup>{cnt[k]}</sup></button>' for k, v in WCAT.items() if cnt[k])
    by = {w['id']: w for w in WORKS_DATA}; stack = ''
    for k, i in enumerate(('ART-0060', 'ART-0007', 'ART-0118', 'FB-05', 'ART-0005', 'ART-0115')):
        w = by[i]; u = tsrc(w['src'], 640); cw = 170 if k != 2 else 200; ch = round(cw * w['h'] / w['w'])
        stack += f'<div class="cv" style="--w:{cw}px;--h:{ch}px;"><div class="cvb"><img src="{u}" alt="" decoding="async">' + ''.join(f'<i class="sd {k}" style="background-image:url({u})"></i>' for k in 'lrtb') + '</div></div>'
    return head('Works · YASSIN', 'Original paintings by YASSIN.') + nav('Works') + f'''
<header class="wh"><div class="wrap">
  <div class="wh-top">
    <div class="wh-main">
      {pduo('works')}
      <h1 class="wh-t" id="whT">Works</h1>
      <div class="wh-sub"><p class="wh-l">Original paintings by Yassin, made in Cairo. Open one. If it speaks to you, ask for it.</p>
      <a class="wh-link" href="studio.html">Walk through the museum <span aria-hidden="true">→</span></a>
      <a class="wh-link" href="#find">Which painting is you? <span aria-hidden="true">→</span></a>
      <a class="wh-link" href="commission.html">Order a painting <span aria-hidden="true">→</span></a></div>
    </div>
    <div class="wh-3d" id="wh3d" aria-hidden="true"><div class="s3">{stack}</div></div>
  </div>
</div></header>
<div class="wh-bar"><div class="wrap wh-bar-in">
  <div class="wh-tabs" id="filters">{tabs}</div>
  <span class="wh-n" aria-live="polite"><b id="whN">{n}</b> paintings</span>
</div></div>
''' + f'''<main class="wrap">
<div class="wtools" id="wtools">
  <label class="wsearch"><span class="sr">Search the paintings</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.500 15.500 5 5"/></svg><input type="search" id="wq" placeholder="Search a painting" autocomplete="off" enterkeyhint="search"><button type="button" id="wqx" aria-label="Clear the search" hidden>×</button></label>
  <label class="wsort"><span>Sort</span><select id="wsort" aria-label="Sort the paintings">{sorts}</select></label>
</div>
<div class="grid g4" id="grid">{cards}</div>
<p class="wnone" id="wnone" hidden>No painting by that name. <button type="button" id="wreset">Show them all</button></p>
</main>
<section class="fd" id="find"><div class="wrap">
  <div class="kicker">Three questions</div>
  <h2>Which painting <em>is you?</em></h2>
  <div class="fd-box">
    <p class="fd-p">Answer three small questions and one of Yassin’s paintings will be yours to keep on a card.</p>
    <div class="fd-a"><button class="btn fill" id="fdStart" type="button">Find mine</button></div>
  </div>
</div></section>
''' + contact_band('works') + footer() + product_view('painting') + SCRIPTS + f'''<script>
window.FIND_WORKS = {json.dumps([{'id': w['id'], 'pid': 'w-' + slug(w['en']), 'src': next((u for u, x in variants(w['src'])[0] if x >= 1080), big(w['src'])), 'name': w['en'], 'cat': w['cat']} for w in WORKS_DATA if not w.get('sens') and w.get('en')], ensure_ascii=False)};
window.worksPv = products({json.dumps(items)});
</script>
<script src="assets/works.js"></script>
<script src="assets/share.js"></script>
<script src="assets/play.js"></script>
</body>
</html>
'''

def page_studio():
    import subprocess, sys
    subprocess.run([sys.executable, str(HERE / 'studio' / 'build_scene.py')], check=True, stdout=subprocess.DEVNULL)   # hang the works afresh, so a size or a painting saved in the dashboard reaches the museum too
    S = json.load(open(HERE / 'studio' / 'scene.json'))
    def rows(w):
        r = [['Artist', 'YASSIN'], ['Medium', w.get('med') or 'Original painting']]
        if w.get('size'): r.append(['Size', w['size']])
        if w.get('year'): r.append(['Year', w['year']])
        return r + [['Edition', 'One of one']]
    items = [{'id': w['id'], 'src': w['tex'] + '.webp', 'title': w.get('title') or w.get('ar') or 'Untitled', 'cat': WCAT.get(w.get('cat'), 'The museum'), 'rows': rows(w)} for w in S['works']]
    stick = '<div class="st-stick" id="stStick" aria-hidden="true"><i></i></div>'
    return head('The museum · YASSIN', 'Walk through a white museum built for YASSIN\'s paintings.',
                '<link rel="modulepreload" href="assets/three/three.module.min.js">\n<link rel="modulepreload" href="assets/three/three.core.min.js">\n<link rel="preload" href="studio/scene.json" as="fetch" crossorigin>\n') + nav('Museum') + f'''
<main class="studio" id="studio">
  <div class="st-intro" id="stIntro">
    <div class="st-in">
      {pduo('museum')}
      <div class="kicker">The museum</div>
      <h1 class="page">Come <em>inside.</em></h1>
      <p class="lede">A white hall in a garden by the Nile, built for the paintings. Walk through, and stop at any painting you want to see closer.</p>
      <ul class="st-how mouse-only"><li><b>W A S D</b> walk</li><li><b>Mouse</b> look around</li><li><b>Click</b> a painting to see it closer</li><li><b>Esc</b> free the mouse</li></ul>
      <ul class="st-how touch-only"><li><b>Left thumb</b> walk</li><li><b>Right thumb</b> look around</li><li><b>Tap</b> the floor to walk there, or a painting to see it</li></ul>
      <div class="st-load"><i id="stBar"></i><span>Hanging the paintings</span></div>
      <div class="btns"><button class="btn fill" id="stEnter" type="button">Walk in</button><button class="btn ghost" id="stInvite0" type="button">Invite a friend</button><a class="btn ghost" href="works.html">See the works as a list</a></div>
    </div>
  </div>
  <div class="st-aim" id="stAim" aria-hidden="true"></div>
  <div class="st-hud">
    <button class="st-pill" id="stTour" type="button">Next painting</button>
    <button class="st-pill" id="stInvite" type="button">Invite a friend</button>
    <button class="st-pill" id="stMusic" type="button" aria-pressed="true">Music on</button>
    <button class="st-pill mouse-only" id="stLook" type="button">Mouse look</button>
  </div>
  <section class="st-card st-music" id="stPlayer" hidden aria-label="Music">
    <div class="st-mb">
      <small>The gramophone</small>
      <h2 id="stTrack"></h2>
      <p><span id="stBy"></span> · <a id="stCredit" target="_blank" rel="noopener"></a></p>
      <ol class="st-tracks" id="stTracks"></ol>
      <div class="st-acts">
        <button class="btn fill" id="stMClose" type="button">Back to the hall</button>
        <div class="st-nav"><button id="stMPrev" type="button" aria-label="Previous track">&#8249;</button><button id="stMNext" type="button" aria-label="Next track">&#8250;</button></div>
      </div>
    </div>
  </section>
  <p class="st-hint" id="stHint"><span class="mouse-only">W A S D to walk · mouse to look · click a painting</span><span class="touch-only">Left thumb to walk · right thumb to look · tap a painting</span></p>
  {stick}
  <section class="st-card" id="stCard" hidden aria-live="polite">
    <small id="stCat"></small>
    <h2 id="stTitle"></h2>
    <p id="stFacts"></p>
    <div class="st-acts">
      <button class="btn fill" id="stAsk" type="button">Ask about this painting</button>
      <button class="btn" id="stSnap" type="button">Souvenir photo</button>
      <div class="st-nav"><button id="stPrev" type="button" aria-label="Previous painting">‹</button><button id="stNext" type="button" aria-label="Next painting">›</button><button id="stBack" type="button">Keep walking</button></div>
    </div>
  </section>
  <div class="st-nogl"><p>Your browser could not open the 3D museum.</p><a class="btn fill" href="works.html">See the works</a></div>
</main>
''' + product_view('painting') + SCRIPTS + f'''<script>
window.studioPv = products({json.dumps(items)});
</script>
<script>window.STUDIO_NOSHARE = {json.dumps(sorted(w['id'] for w in WORKS_DATA if w.get('sens')))};</script>
<script>window.STUDIO_WEAR = {json.dumps([dict(id=x['id'], en=x['en'], ar=x.get('ar') or '', cat=x['cat'], price=x.get('price') or 0, front=x['front'], back=x.get('back'), sold=bool(x.get('sold_out'))) for x in CLOTHES_DATA], ensure_ascii=False)};</script>
{NET}<script src="assets/share.js"></script>
<script type="module" src="assets/studio.js"></script>
</body>
</html>
'''

def page_clothing():
    items, cards = [], []
    for i, x in enumerate(CLOTHES_DATA):
        f, b, t, c, pr = x['front'], x['back'], x['en'], x['cat'], x['price']
        rows = [['Price', f'{pr:,} EGP' if pr else 'Price on call'], ['Line', 'YASSIN clothing'], ['Made', 'Painted by hand']]
        if x['sold_out']: rows.insert(0, ['Status', 'Sold out'])
        items.append({'id': x['id'], 'src': big(f), 'back': big(b) if b else None, 'title': t, 'cat': CCAT[c], 'price': pr,
                      'sizes': x['sizes'], 'sold': x['sold_out'], 'rows': rows})
        back = f'<div class="face back">{pic(b, GRID4)}</div>' if b else ''
        tag = 'Sold out' if x['sold_out'] else (f'{pr:,} EGP' if pr else 'Price on call')
        cards.append(f'<figure class="card wcard{" flips" if b else ""}{" sold" if x["sold_out"] else ""}" data-c="{c}" data-i="{i}"><div class="pic3d"><div class="face front">{pic(f, GRID4, t)}</div>{back}</div><figcaption><b>{t}</b><span>{tag}</span></figcaption></figure>')
    pick = (0, 1, 4, 8, 16, 2, 9, 18, 5, 25, 10, 28)
    ring_pics = [CLOTHES_DATA[k % len(CLOTHES_DATA)]['front'] for k in pick] if len(CLOTHES_DATA) >= 12 else [CLOTHES_DATA[k % len(CLOTHES_DATA)]['front'] for k in range(12)]
    ring = ''.join(f'<div class="r3" style="--k:{k}">{pic(p, '260px')}</div>' for k, p in enumerate(ring_pics))
    return head('Clothing · YASSIN', 'Paintings you can wear. Clothing by YASSIN.') + nav('Clothing') + f'''
<section class="ring-hero">
  <div class="ring-stage" id="ringStage"><div class="ring3d" id="ring3d" style="--n:{len(ring_pics)}">{ring}</div></div>
  <div class="ring-copy">
    {pduo('clothing')}
    <div class="kicker rv">Clothing</div>
    <h1 class="page split">It’s not clothes. <em>It’s just art.</em></h1>
    <p class="lede rv">Painted by hand, one by one.</p>
  </div>
</section>
<main class="wrap">{filters(CCAT)}<div class="wear" id="grid">{''.join(cards)}</div></main>
<section class="lk" id="look"><div class="wrap">
  <div class="kicker">Play with it</div>
  <h2>Put a look <em>together.</em></h2>
  <p class="lk-l">Flip through the tops and the bottoms until the two belong together. Then keep it on a card.</p>
  <div class="lk-rows">
    {''.join(f'<div class="lk-row" data-row="{k}"><button type="button" data-d="-1" aria-label="Previous {k}">‹</button><figure><img alt="" decoding="async"><figcaption><small>{lab}</small><b></b></figcaption></figure><button type="button" data-d="1" aria-label="Next {k}">›</button></div>' for k, lab in (('top', 'Top'), ('bottom', 'Bottom')))}
  </div>
  <div class="btns"><button class="btn" id="lkMix" type="button">Surprise me</button><button class="btn fill" id="lkShare" type="button">Share my look</button></div>
</div></section>
''' + contact_band('clothing') + footer() + product_view('clothing') + SCRIPTS + f'''<script>
window.LOOK = {json.dumps({g: [{'id': look_id(x), 'pid': x['id'], 'src': big(x['front']), 'name': x['en']} for x in CLOTHES_DATA if x['cat'] in cs and not x['sold_out']] for g, cs in (('top', ('jackets', 'hoodies', 'tees')), ('bottom', ('denim', 'trousers')))})};
window.wearPv = products({json.dumps(items)});
</script>
<script src="assets/share.js"></script>
<script src="assets/play.js"></script>
</body>
</html>
'''

STORY = [  # (number, title, English, Arabic as he wrote or said it). Sources: his Facebook posts, the press list, the brief, the documentary.
    ('01', 'The field', 'My father’s field. Women carrying water through the wheat, our cow and her calf, the old pump, winter nights by the fire. I keep going back to paint it.', 'في ٢٠٢١ رسمت اللوحة دي لبقرة وبنتها في الغيط بتاع والدي كنت جبتها لما بعت لوحات وجالي مبلغ كويس اول مرة من الفن'),
    ('02', 'Tools in the bag', 'I can’t go anywhere without my tools anymore.', 'اخدت معايا ادواتي لاني مبقتش اعرف اروح اي مكان من غيرهم'),
    ('03', 'Anything is a canvas', '', 'الرسمة دي عملتها علي حيطة محل نجار · ورسمت اسكتش على زير · اول تجربة في حياتي ارسم سقف ورسمته كله بالعصا · رسمت الجاكيت بتاعي المفضل'),
    ('04', 'Seen', 'Then people started looking at my paintings.', 'اللوحة انتشرت اكتر من لوحات صفحة متحف اللوفر نفسه في يوم واحد ٣ مليون مشاهدة ، الفن المصري يكسب !'),
    ('05', 'Kept', 'I thought I was drawing for myself. Then I found my mother had kept every drawing, one file after another.', 'كنت فاكر إني برسمها لنفسي، لقيتها عاملالي فايل فايل لكل الحاجات اللي برسمها ومحافظة عليها.'),
    ('06', 'Given back', 'A sketch for a stranger on a bus. My dogs, who put up with me. A painting auctioned for blankets.', 'قاعد في الباص المشوار طويل رسمت اسكتش لشاب كان نايم 💤 ولما قام اهديتهاله وانبسط اوي ❤️'),
    ('07', 'What got me through', 'Art is what got me through.', 'الفن هو اللي خلّاني أسلك.'),
]
SURF = [  # chapter 3: each phrase arrives with its own picture (image, phrase, caption)
    (P + 'p0121.jpg', 'A canvas.', 'On canvas'),
    ('img/story/fb10.jpg', 'A carpenter’s wall.', 'A carpenter’s wall, Dahab, 2023'),
    ('img/story/fb06.jpg', 'A clay water jar.', 'Four paintings and a clay jar, the Greek Club, Cairo, 2022'),
    ('img/story/fb46.jpg', 'A ceiling.', 'My first ceiling, painted with a stick, 2026'),
    (C + '6287.jpg', 'The jacket on my back.', 'The jacket I wear, Night Swirl'),
]
ROAD = [  # stops on the road: (place, year, image, his words in English)
    ('Sharm El Sheikh', '2021', 'img/story/fb05.jpg', 'Sunset, with artists from across the Arab world.'),
    ('The Greek Club, Cairo', '2022', 'img/story/fb06.jpg', 'Four oil paintings in one night, in front of people.'),
    ('Dahab', '2023', 'img/story/fb10.jpg', 'A carpenter’s wall. He made me an easel and wouldn’t take a thing for it.'),
    ('Alexandria', '2024', 'img/story/fb12.jpg', 'A man fishing on the Corniche. I painted him live.'),
    ('Grand Egyptian Museum', '2025', 'img/story/fb41.jpg', 'A live sketch in front of the kings.'),
]
SEEN = [  # (year, line) only facts from the press list and his own posts
    ('2019', 'My drawings go up at The Drawing Center, New York'),
    ('2023', 'A museum buys one of my paintings. My first.'),
    ('2023', 'One of my paintings gets 3 million views in a single day'),
    ('2025', '«141», a film about me by Saif Eldouh, goes to Girona, PriMed and Lebanon'),
    ('Today', 'Close to a million people follow me on TikTok'),
]
FILM_ID = 'uCxdfqGouEY'

def page_story():
    S = {n: (t, en, ar) for n, t, en, ar in STORY}
    def head_(n, cls=''):
        t, en, ar = S[n]
        return (f'<div class="s-copy {cls}"><div class="s-num"><b>{n}</b><span>{t}</span></div>'
                f'<p class="s-q">{en}</p><p class="ar s-ar">{ar}</p></div>')
    ROADD = 'M-60 560 C200 640 260 360 470 400 S760 640 900 460 S1080 600 1280 520'
    stops = ''.join(f'<figure class="stop{' dn' if i % 2 else ''}" style="--k:{.14 + i * .15:.3f}">{pic(src, "14vw", place)}<figcaption><b>{place}</b><small>{yr}</small><span>{line}</span></figcaption></figure>' for i, (place, yr, src, line) in enumerate(ROAD))
    seen = ''.join(f'<li style="--i:{i}"><b>{y}</b><span>{t}</span></li>' for i, (y, t) in enumerate(SEEN))
    tunnel = [P+'p0118.jpg', P+'i1839.jpg', 'img/whale.jpg', P+'p0121.jpg', P+'i2370.jpg', P+'b65.jpg', P+'p0105.jpg', P+'i2268.jpg']
    cards = [P+'sketch.jpg', P+'p0120.jpg', P+'a107.jpg', P+'b50.jpg', P+'i1867.jpg', P+'j83.jpg']
    rail = ''.join(f'<a href="#ch{n}" data-i="{i}"><b>{n}</b><span>{t}</span></a>' for i, (n, t, _, _) in enumerate(STORY))
    return head('Story · YASSIN', 'From pain, colour. Yassin’s story, in his own words.', '<link rel="stylesheet" href="assets/story.css">\n') + nav('Story') + f'''
<nav class="s-rail" aria-label="Chapters">{rail}</nav>
<section class="s-intro">
  <div class="s-bg"><img src="film/story/intro.jpg" onerror="this.src='{big(P+'st5.jpg')}'" alt="" fetchpriority="high"></div>
  <div class="s-in">
    {solo('profile-full', 'sc s-mk')}
    <div class="kicker">The story</div>
    <h1 class="s-title"><span class="pain">From pain,</span> <span class="col" style="background-image:url({big(P+'p0118.jpg')})">colour.</span></h1>
    <p class="ar s-tag">حوّل الوجع لألوان</p>
    <p class="s-lede">My story, in my own words.</p>{f'<p class="s-real">My name is {REAL_EN}. YASSIN is the name I paint under.</p>' if REAL_EN else ''}
  </div>
  <div class="s-cue"><i></i>Scroll</div>
</section>

<section class="ch ch1" id="ch01"><div class="stage">
  <figure class="win">{pic(P+'p0104.jpg', '100vw', 'The Field, a painting by YASSIN')}</figure>
  {head_('01')}
  <figure class="note n1">{pic('img/story/fb44.jpg', '22vw', 'A cow and her calf in his father’s field, 2021')}<figcaption>“I painted this cow and her calf in my father’s field in 2021. I’d bought her when I sold some paintings and, for the first time, made good money from art.”</figcaption></figure>
  <div class="minis">{pic('img/story/fb34.jpg', '12vw', 'The water pump in the field, 2022')}{pic('img/story/fb43.jpg', '12vw', 'A winter night in the field, 2022')}</div>
</div></section>

<section class="ch ch2" id="ch02"><div class="stage">
  <svg class="road" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path class="r0" d="{ROADD}"/>
    <path class="r1" pathLength="1" d="{ROADD}"/>
  </svg>
  <img class="boat" src="{big('img/paperboat.jpg')}" alt="Paper Boat, a painting by YASSIN">
  <div class="stops">{stops}</div>
  {head_('02')}
</div></section>

<section class="ch ch3" id="ch03"><div class="stage">
  <div class="s-copy"><div class="s-num"><b>03</b><span>{S['03'][0]}</span></div>
    <p class="s-q ph-q">{''.join(f'<span class="ph">{t}</span> ' for _, t, _ in SURF)}<span class="ph last">If it stands still, I paint on it.</span></p>
    <p class="ar s-ar">{S['03'][2]}</p></div>
  <div class="surf">{''.join(f'<figure style="--r:{r}deg">{pic(src, "40vw", cap)}<figcaption>{cap}</figcaption></figure>' for (src, _, cap), r in zip(SURF, (-3, 2.5, -1.5, 3, -2)))}</div>
  <a class="more surf-more" href="clothing.html">I still paint on clothes</a>
</div></section>

<section class="ch ch4" id="ch04"><div class="stage">
  <div class="tunnel" aria-hidden="true">{''.join(f'<figure style="--i:{i}">{pic(src, "40vw")}</figure>' for i, src in enumerate(tunnel))}</div>
  {head_('04')}
  <ol class="seen">{seen}</ol>
</div></section>

<section class="ch ch5" id="ch05"><div class="stage">
  <div class="files" aria-hidden="true">{''.join(f'<figure style="--i:{i}">{pic(src, "30vw")}</figure>' for i, src in enumerate(cards))}</div>
  {head_('05')}
</div></section>

<section class="ch ch6" id="ch06"><div class="stage">
  {head_('06')}
  <div class="gifts">
    <figure class="g g1">{pic('img/story/fb31.jpg', '24vw', 'A sketch of a young man asleep on a bus')}<figcaption>On a long bus ride I drew a young man who was asleep. When he woke up I gave it to him.</figcaption></figure>
    <figure class="g g2">{pic('img/story/fb25.jpg', '24vw', 'A painting of his dogs')}<figcaption>Dogs taught me to be kind, to myself and to life. They put up with me through the hard times and the good ones.</figcaption></figure>
    <figure class="g g3 txt"><blockquote>&ldquo;It’s very cold, and a lot of people on the street are freezing. I’m thinking of auctioning my painting and buying blankets with every pound of it, to hand out in Cairo.&rdquo;</blockquote><p class="ar">الجو برد جدا والناس في الشارع كتير بردانين بفكر أعرض لوحتي في مزاد … وهشتري بكل المبلغ بطاطين هوزعها في القاهرة</p><figcaption>December 2026</figcaption></figure>
  </div>
</div></section>

<section class="ch ch7" id="ch07"><div class="stage">
  <div class="s-num c"><b>07</b><span>{S['07'][0]}</span></div>
  <h2 class="kin"><span>Art</span> <span>is what</span> <span>got me</span> <span><em>through.</em></span></h2>
  <p class="ar s-ar c">{S['07'][2]}</p>
  <blockquote class="said">&ldquo;I love art. So much.&rdquo;<cite>Yassin</cite></blockquote>
</div></section>

<section class="s-film" id="film">
  <div class="wrap">
    <div class="kicker rv">The documentary</div>
    <h2 class="split">The whole story, <em>21 minutes.</em></h2>
    <button class="filmbox rv" data-yt="{FILM_ID}" aria-label="Play the documentary">
      <img src="film/story/poster.jpg" onerror="this.src='{big(P+'st6.jpg')}'" alt="" loading="lazy"><i class="play"></i>
    </button>
    <p class="credit rv">Documentary by Ahmed Fathi · <a href="https://www.youtube.com/watch?v={FILM_ID}" target="_blank" rel="noopener">Watch on YouTube</a></p>
    <p class="s-end rv">In the end, you choose who you become.<span class="ar">إنت اللي بتختار عايز تبقى إيه.</span></p>
  </div>
</section>
''' + contact_band('story') + footer() + SCRIPTS + '''<script src="assets/story.js"></script>
</body>
</html>
'''

CV = json.load(open(HERE / 'cv.json', encoding='utf-8'))  # exhibitions, festivals and live painting: [year, where, what]; only what the press list and his own posts already say
KIT = HERE / 'kit' / 'yassin-press-kit.zip'
def press_kit():
    mb = f'{KIT.stat().st_size / 1e6:.0f} MB' if KIT.exists() else ''
    pdf = HERE / 'kit' / 'yassin-press-kit-en.pdf'; pmb = f'{pdf.stat().st_size / 1e6:.0f} MB' if pdf.exists() else ''
    rows = ''.join(f'<li><span class="yr">{y}</span><b>{w}</b><em>{t}</em></li>' for y, w, t in CV)
    return f'''<section class="kit" id="kit"><div class="wrap kit-grid">
  <div class="kit-l">
    <div class="kicker rv">For galleries, festivals and press</div>
    <h2 class="split">The press kit, <em>in one file.</em></h2>
    <p class="lede rv">Who Yassin is, his paintings, where his work has been shown and how to reach us.</p>
    <div class="btns rv"><a class="btn fill" href="kit/yassin-press-kit-en.pdf" target="_blank" rel="noopener" data-kit>Download the press kit<small>PDF · {pmb}</small></a></div>
  </div>
  <div class="kit-r rv">
    <h3 class="pl-h"><span>Exhibitions, festivals and live painting</span><sup>{len(CV)}</sup></h3>
    <ul class="cvl">{rows}</ul>
  </div>
</div></section>'''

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
        'Press kit', 'Already <em>on air.</em>', f'Festivals, exhibitions, TV, radio and the papers. {len(PRESS_ALL)} so far.', 'press', f'\n  <p class="real rv">YASSIN is his name as an artist. His own name is {REAL_EN}.</p>' if REAL_EN else '') + f'''
{strip}
{press_kit()}
<main class="wrap"><section class="wall-h"><div class="kicker rv">On screen and on air</div><h2 class="split">Watch, listen, <em>read.</em></h2></section>
<div class="wall">{cards}</div>
<section class="pl-all"><div class="kicker rv">Everything</div><h2 class="split">Every place that <em>told the story.</em></h2>{lists}</section>
</main>
<section class="formband" id="collab"><div class="wrap fb-grid">
  <div>{pduo('collab')}<div class="kicker rv">Collaborations</div><h2 class="split">Let’s make something <em>together.</em></h2><p class="lede rv">Festivals, galleries, press and brands. My team answers every request.</p></div>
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
    <div class="g-hud" aria-live="polite"><span id="gLvl">1 / 20</span><span class="g-lives" id="gLives" role="img" aria-label="Brushes left"></span><span class="g-score"><b id="gScore">0</b><small>points</small></span><span class="g-pct"><b id="gPct">0%</b><span id="gBar"><i></i></span></span><b id="gTime">40s</b></div>
  </div>
  <div class="g-stage wrap"><div class="g-box" id="gBox"><canvas id="gCv"></canvas>
    <div class="g-screen" id="gScreen"><div class="g-card">
      {pduo('game')}
      <h2>The grey took <em>the colour.</em></h2>
      <p>Paint it back. Wipe the grey blots. Catch a sunflower for a bigger brush.</p>
      <button class="btn fill" type="button">Start painting</button>
      <button class="btn g-share" id="gShare" type="button" hidden>Share your painting</button>
      <form class="g-join" id="gJoin" hidden><input type="text" maxlength="16" placeholder="Your name" aria-label="Your name"><button type="submit">Join this week's board</button></form>
      <small>20 paintings, each one harder than the last · three brushes · bring back 80% before the time runs out</small>
      <small class="g-rank" id="gRank" aria-live="polite"></small>
    </div></div>
  </div></div>
  <section class="g-board wrap" id="gBoard">
    <div class="kicker">This week</div>
    <h2>The highest <em>scores.</em></h2>
    <p>Ten names. The board starts again every Monday.</p>
    <div class="g-cols" id="gCols"></div>
  </section>
</main>
''' + SCRIPTS + NET + '<script>window.GAME_WORKS = ' + json.dumps([{'id': w['id'], 'src': big(w['src']), 'name': w['en']} for w in WORKS_DATA if not w.get('sens') and not w.get('lowres') and w.get('en')], ensure_ascii=False) + ''';</script>
<script src="assets/share.js"></script>
<script src="assets/game.js"></script>
</body>
</html>
'''

def page_contact():
    WAY_LI = f'\n      <li><a class="wa" href="https://wa.me/{WA}" data-label="Hello Yassin" target="_blank" rel="noopener"><small>WhatsApp</small><b>Write on WhatsApp</b><i aria-hidden="true">↗</i></a></li>' if WA else ''
    f = form('contact', 'Message from the website', [field('name', 'Your name'), field('email', 'Email', 'email'), field('phone', 'Phone (optional)', 'tel', False),
                                                     field('about', 'About', 'select', True, ['A painting', 'Clothing', 'A commission', 'Press or collaboration', 'Something else']),
                                                     field('message', 'Your message', 'area')])
    return head('Contact · YASSIN', 'Ask about a painting, a piece of clothing or a commission.') + nav('Contact') + f'''
<section class="formband first ct"><div class="wrap ct-grid">
  <div class="ct-l">
    <div class="ct-top">
      {pduo('contact')}
      <div><div class="kicker rv">Contact</div>
      <h1 class="page split">Write <em>to me.</em></h1></div>
    </div>
    <p class="lede rv">About a painting, a piece, or a commission.</p>
    <p class="lede ship rv">I paint on order too, and ship worldwide from Egypt.</p>
    <p class="lede ship rv"><a class="ct-cm" href="commission.html">How ordering a painting works <span aria-hidden="true">→</span></a></p>
    <ul class="ct-ways rv">{WAY_LI}
      <li><a href="https://instagram.com/yassindraws" target="_blank" rel="noopener"><small>Instagram</small><b>@yassindraws</b><i aria-hidden="true">↗</i></a></li>
      <li><a href="https://www.tiktok.com/@yassindraw" target="_blank" rel="noopener"><small>TikTok</small><b>@yassindraw</b><i aria-hidden="true">↗</i></a></li>
      <li><a href="https://www.facebook.com/yassindraws/" target="_blank" rel="noopener"><small>Facebook</small><b>yassindraws</b><i aria-hidden="true">↗</i></a></li>
    </ul>
  </div>
  <div class="ct-card rv"><div class="ct-h">Send a message</div>{f}</div>
</div></section>
''' + footer() + SCRIPTS + '''</body>
</html>
'''

def page_commission():
    steps = [('01', 'Tell me', 'Write what you want painted, where it will hang, and the size you have in mind. A photo of the wall helps.'),
             ('02', 'We agree', 'We agree on the idea, the size, the price and the time. Nothing starts before that.'),
             ('03', 'I paint', 'By hand, in my studio in Cairo. One painting, made once.'),
             ('04', 'It comes to you', 'Packed with care, and shipped from Egypt to anywhere in the world.')]
    surf = [(P + 'p0121.jpg', 'On canvas', 'Oil, acrylic, pastel or ink'), ('img/story/fb10.jpg', 'On a wall', 'A carpenter’s wall, Dahab, 2023'),
            ('img/story/fb46.jpg', 'On a ceiling', 'My first ceiling, painted with a stick, 2026'), (C + '6287.jpg', 'On what you wear', 'The jacket I wear, Night Swirl')]
    qa = [('How long does it take?', 'It depends on the size and the idea. We agree on the time before I start.'),
          ('How much is it?', 'Every painting has its own price. You know it before anything begins.'),
          ('Where do you deliver?', 'Anywhere in the world. Every painting ships from Egypt.')]
    f = form('commission', 'Commission request', [field('name', 'Your name'), field('phone', 'Mobile or WhatsApp number', 'tel'), field('email', 'Email (optional)', 'email', False),
                                                  field('country', 'Country', 'select', True, COUNTRIES),
                                                  field('surface', 'What should I paint on?', 'select', True, ['Canvas', 'A wall', 'Clothing', 'Not sure yet']),
                                                  field('size', 'Size you have in mind (optional)', 'text', False),
                                                  field('message', 'The story, the person or the place', 'area')], 'Send my request')
    return head('Order a painting · YASSIN', 'Order a painting from YASSIN.') + nav('Contact') + f'''
<header class="cm-h"><div class="wrap cm-h-in">
  <div class="cm-hl">
    <div class="kicker rv">Commissions</div>
    <h1 class="page split">A painting made <em>for you.</em></h1>
    <p class="lede rv">Tell me the story, the person or the place. I paint it by hand, one of one, and it ships to you from Egypt, anywhere in the world.</p>
    <div class="btns rv"><a class="btn fill" href="#ask">Start here</a>{wa('Ask on WhatsApp', 'Hello Yassin, I want to order a painting.')}</div>
  </div>
  <div class="cm-hr rv" aria-hidden="true">{pic(surf[0][0], '(max-width:800px) 80vw, 34vw', lazy=False)}</div>
</div></header>
<main>
<section class="cm-steps"><div class="wrap">
  <div class="kicker rv">How it goes</div>
  <h2 class="split">Four steps, <em>no surprises.</em></h2>
  <ol class="cm-ol">{''.join(f'<li class="rv"><span>{n}</span><b>{t}</b><p>{d}</p></li>' for n, t, d in steps)}</ol>
</div></section>
<section class="cm-surf"><div class="wrap">
  <div class="kicker rv">Anything is a canvas</div>
  <h2 class="split">Where I can <em>paint it.</em></h2>
  <div class="cm-tiles">{''.join(f'<figure class="rv">{pic(s, "(max-width:700px) 46vw, 23vw", t)}<figcaption><b>{t}</b><span>{c}</span></figcaption></figure>' for s, t, c in surf)}</div>
</div></section>
<section class="cm-qa"><div class="wrap">
  <div class="kicker rv">Good to know</div>
  <dl>{''.join(f'<div class="rv"><dt>{q}</dt><dd>{a}</dd></div>' for q, a in qa)}</dl>
</div></section>
</main>
<section class="formband" id="ask"><div class="wrap fb-grid">
  <div>{pduo('contact')}<div class="kicker rv">Your painting</div><h2 class="split">Tell me <em>about it.</em></h2><p class="lede rv">I read every request. My team or I answer you.</p></div>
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
    {pduo('cart')}
    <div class="kicker rv">Your cart</div>
    <h1 class="page split">Almost <em>yours.</em></h1>
    <div id="cartList" class="cart-list"></div>
    <div class="cart-sum" id="cartSum"></div>
    <p class="cart-empty" id="cartEmpty">Your cart is empty. <a href="clothing.html">See the clothing</a></p>
  </div>
  <div class="co-form" id="coForm">
    <div class="kicker">Delivery details</div>
    {f}
    {('<p class="co-wa" id="coWaLine" hidden><span>Easier on WhatsApp?</span> ' + wa('Send this order on WhatsApp', '', 'sm', ' id="coWa"') + '</p>') if WA else ''}
  </div>
  <div class="co-done" id="coDone" hidden>
    {pduo('done')}
    <h2>Thank you. <em>Your order is in.</em></h2>
    <p class="lede">Order <b id="orderNo"></b>, total <b id="orderTotal"></b>. We will call you to confirm the delivery day.</p>
    <a class="btn" href="clothing.html">Back to clothing</a>
  </div>
</div></section>
''' + footer() + SCRIPTS + '''<script>checkout();</script>
</body>
</html>
'''

def filters(cats):
    b = '<button class="on" data-f="all">All</button>' + ''.join(f'<button data-f="{k}">{v}</button>' for k, v in cats.items())
    return f'<div class="filters rv" id="filters">{b}</div>'

import html as _hh
import seo  # titles, share cards and search data live in seo.py
import i18n_build  # the Arabic pages, in website/ar/
RING = '<svg class="lang-o" viewBox="0 0 64 64" aria-hidden="true"><path pathLength="1" d="M33 6C18 5 7 16 7 31s11 27 26 27 25-12 25-26C58 17 47 7 31 8c-6 0-11 3-14 6"/></svg>'
def lang_link(name, to):
    if to == 'ar':
        href = 'ar/' + ('' if name == 'index.html' else name)
        return f'<a class="lang" href="{href}" hreflang="ar" lang="ar" title="اقرا الموقع بالعربي">{RING}<b>ع</b><span>عربي</span></a>'
    href = '../' + ('' if name == 'index.html' else name)
    return f'<a class="lang" href="{href}" hreflang="en" lang="en" title="Read the site in English">{RING}<b>En</b><span>English</span></a>'
if REAL_EN:  # the Arabic pages say the same three lines
    i18n_build.TR.update({f'YASSIN, aka {REAL_EN}': f'ياسين، واسمه {REAL_AR}',
                          f'My name is {REAL_EN}. YASSIN is the name I paint under.': f'اسمي {REAL_AR}. وياسين هو الاسم اللي برسم بيه.',
                          f'YASSIN is his name as an artist. His own name is {REAL_EN}.': f'ياسين هو اسمه الفني. واسمه هو {REAL_AR}.'})
KEYS = i18n_build.js_keys()
(HERE / 'ar').mkdir(exist_ok=True)
for name, fn in [('index.html', page_index), ('works.html', page_works), ('studio.html', page_studio), ('clothing.html', page_clothing),
                 ('story.html', page_story), ('press.html', page_press), ('contact.html', page_contact), ('commission.html', page_commission), ('checkout.html', page_checkout), ('game.html', page_game)]:
    page = fresh(fn().replace('</body>', '<script defer src="assets/track.js"></script>\n</body>'))  # visitor numbers and the cookie notice, last and after the page
    (HERE / name).write_text(fonts_local.apply(seo.apply(name, page.replace('@@LANG@@', lang_link(name, 'ar')))), encoding='utf-8')
    ar = i18n_build.ar_page(name, page.replace('@@LANG@@', '@@LANGEN@@'), KEYS).replace('@@LANGEN@@', lang_link(name, 'en')).replace('yassin-press-kit-en.pdf', 'yassin-press-kit-ar.pdf')
    (HERE / 'ar' / name).write_text(fonts_local.apply(seo.apply(name, ar, 'ar'), '../'), encoding='utf-8')
    print('wrote', name, '+ ar/' + name)

# ---------- every painting has its own light page: its own link, its own picture when the link is sent ----------
from PIL import ImageFilter as _IF, ImageEnhance as _IE
def og_card(w, dest):
    """1200 x 630 picture for the link preview: the whole painting, never cropped, on a soft blur of its own colours."""
    im = _Im.open(HERE / w['src'])
    if im.mode != 'RGB': flat = _Im.new('RGBA', im.size, (250, 247, 240, 255)); flat.alpha_composite(im.convert('RGBA')); im = flat.convert('RGB')
    bg = im.resize((1200, round(1200 * im.height / im.width))) if im.width / im.height < 1200 / 630 else im.resize((round(630 * im.width / im.height), 630))
    x, y = (bg.width - 1200) // 2, (bg.height - 630) // 2
    bg = _IE.Brightness(bg.crop((x, y, x + 1200, y + 630)).filter(_IF.GaussianBlur(38))).enhance(.62)
    k = min(1040 / im.width, 550 / im.height); fg = im.resize((round(im.width * k), round(im.height * k)), _Im.LANCZOS)
    sh = _Im.new('RGBA', (1200, 630), (0, 0, 0, 0)); px, py = (1200 - fg.width) // 2, (630 - fg.height) // 2
    sh.paste((0, 0, 0, 150), (px + 6, py + 12, px + fg.width + 6, py + fg.height + 12)); sh = sh.filter(_IF.GaussianBlur(16))
    bg = _Im.alpha_composite(bg.convert('RGBA'), sh).convert('RGB'); bg.paste(fg, (px, py))
    bg.save(dest, 'JPEG', quality=84, optimize=True, progressive=True)

PCSS = (':root{--canvas:#FAF7F0;--linen:#F2ECDF;--ink:#1C1C1C;--grey:#6B645A;--rule:#DCD4C4;--sun:#946B00}*{box-sizing:border-box}'
        'body{margin:0;background:var(--canvas);color:var(--ink);font:16px/1.6 Inter,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}'
        '[dir=rtl] body{font-family:Alexandria,Tahoma,sans-serif}a{color:inherit}'
        '.top{display:flex;align-items:center;justify-content:space-between;padding:18px clamp(18px,4vw,48px)}.top img{height:64px;width:auto;display:block}'
        '.top a.l{font-size:14px;text-decoration:none;border:1px solid var(--rule);border-radius:999px;padding:8px 16px}'
        'main{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(24px,5vw,72px);align-items:center;max-width:1280px;margin:0 auto;padding:clamp(8px,2vw,28px) clamp(18px,4vw,48px) 72px}'
        'figure{margin:0;background:var(--linen);padding:clamp(14px,3vw,40px);display:grid;place-items:center}figure img{display:block;max-width:100%;max-height:78vh;width:auto;height:auto;box-shadow:0 30px 60px -30px rgba(28,28,28,.55)}'
        'small.k{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--sun)}h1{font:400 clamp(34px,5vw,58px)/1.08 "Playfair Display",Georgia,serif;margin:10px 0 6px}'
        '[dir=rtl] h1{font-family:Alexandria,Tahoma,sans-serif;font-weight:500;line-height:1.3}.alt{font-size:18px;color:var(--grey);margin:0 0 22px}'
        'dl{display:grid;grid-template-columns:auto 1fr;gap:6px 20px;font-size:15px;margin:0 0 24px;padding:16px 0;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}dt{color:var(--grey)}dd{margin:0}'
        '.cap{font-size:17px;line-height:1.7;margin:0 0 26px;white-space:pre-line}.btns{display:flex;flex-wrap:wrap;gap:10px}'
        '.btn{display:inline-flex;align-items:center;gap:8px;padding:14px 24px;border-radius:999px;border:1px solid var(--ink);text-decoration:none;font-size:15px;font-weight:500}.btn.fill{background:var(--ink);color:#FFFDF8}.btn svg{width:19px;height:19px}'
        'footer{border-top:1px solid var(--rule);padding:22px clamp(18px,4vw,48px);font-size:13px;color:var(--grey);display:flex;gap:18px;flex-wrap:wrap;justify-content:space-between}footer a{text-decoration:none}'
        '.vid{margin:0 0 26px}.vid button{display:inline-flex;align-items:center;gap:12px;padding:12px 20px 12px 12px;border-radius:999px;border:1px solid var(--rule);background:#FFFDF8;font:inherit;font-size:15px;cursor:pointer;color:var(--ink)}'
        '[dir=rtl] .vid button{padding:12px 12px 12px 20px}.vid button i{width:36px;height:36px;border-radius:50%;background:var(--ink);display:grid;place-items:center}.vid button i:after{content:"";border-style:solid;border-width:7px 0 7px 11px;border-color:transparent transparent transparent #FFFDF8;margin-left:3px}'
        '.vid button small{display:block;color:var(--grey);font-size:12px}.vid .fr{width:min(100%,340px);aspect-ratio:9/16;max-height:78vh;border:0;border-radius:14px;background:#000;display:block}.vid .tl{display:inline-block;margin-top:8px;font-size:13px;color:var(--grey)}'
        '.voice{margin:0 0 26px}.voice b{display:block;font-weight:500;font-size:15px;margin-bottom:6px}.voice audio{width:min(100%,360px)}'
        '.ft-end{display:flex;flex-direction:column;align-items:flex-end;gap:14px}.credit{margin:0;display:flex;align-items:baseline;gap:10px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--grey)}.credit a{position:relative;display:inline-block;text-decoration:none;color:var(--ink);padding-bottom:6px}.credit .cr-n{font-family:"Playfair Display",Georgia,serif;font-style:italic;font-size:19px;letter-spacing:.01em;text-transform:none;transition:color .35s}.credit .cr-s{position:absolute;left:-4%;bottom:-2px;width:108%;height:12px;overflow:visible}.credit .cr-s path{fill:none;stroke:#F2B705;stroke-width:3.2;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:0;opacity:.85}.credit.go .cr-s path{animation:crdraw 1.4s cubic-bezier(.6,0,.2,1) .2s both}.credit a:hover .cr-n,.credit a:focus-visible .cr-n{color:#946B00}.credit a:hover .cr-s path{animation:crdraw .9s cubic-bezier(.6,0,.2,1) both}@keyframes crdraw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}[dir=rtl] .ft-end{align-items:flex-start}[dir=rtl] .credit .cr-k{letter-spacing:0;font-size:13px}@media(max-width:760px){.ft-end{align-items:flex-start;width:100%}}@media(prefers-reduced-motion:reduce){.credit .cr-s path{animation:none!important}}footer .credit{flex-basis:100%;justify-content:flex-end}[dir=rtl] footer .credit{justify-content:flex-start}'
        '@media(max-width:800px){main{grid-template-columns:1fr;gap:22px}figure img{max-height:62vh}.top img{height:52px}.btn{flex:1 1 100%;justify-content:center}}')

# a painting's own page: the wheel or a click zooms into the picture; the large copy is fetched only then (Ayman, 27 Dec)
ZOOM_CSS = ('.zm{position:relative}.zm .zf{cursor:zoom-in;line-height:0}.zm .zf.on{cursor:zoom-out;overflow:hidden;touch-action:none}.zm .zf img{transition:transform .25s ease-out}'
            '.zm .zf.on img{transform:scale(var(--zk,1));box-shadow:none;filter:none}'
            '.zm.cut img{box-shadow:none;filter:drop-shadow(0 26px 22px rgba(40,30,20,.34))}'
            '.zh{margin:14px 0 0;text-align:center;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--grey)}[dir=rtl] .zh{letter-spacing:0;font-size:13px}')
ZOOM_JS = ('<script>(function(){var f=document.querySelector(".zm");if(!f)return;var b=f.querySelector(".zf"),i=b.querySelector("img"),h=f.querySelector(".zh"),z=f.dataset.zoom,k=1,got=0;'
           'if(h&&!matchMedia("(pointer:fine)").matches)h.textContent=h.dataset.m;'
           'function at(e){var r=b.getBoundingClientRect();i.style.transformOrigin=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)).toFixed(2)+"% "+Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100)).toFixed(2)+"%"}'
           'function to(n,e){k=Math.max(1,Math.min(5,n));if(k>1&&!got){got=1;var hi=new Image();hi.onload=function(){i.removeAttribute("srcset");i.removeAttribute("sizes");i.src=z};hi.src=z}'
           'if(k>1&&!b.classList.contains("on")){b.style.height=b.offsetHeight+"px"}b.classList.toggle("on",k>1);if(k===1)b.style.height="";i.style.setProperty("--zk",k);if(e)at(e)}'
           'b.addEventListener("wheel",function(e){if(k===1&&(e.deltaY>0||window.scrollY>0))return;e.preventDefault();to(k*(e.deltaY<0?1.25:.8),e)},{passive:false});'
           'b.addEventListener("click",function(e){to(k>1?1:2.5,e)});b.addEventListener("pointermove",function(e){if(k>1)at(e)});'
           '})();</script>')
VID_JS = ('<script>document.querySelectorAll(".vid button").forEach(function(b){b.onclick=function(){var d=b.parentNode,f=document.createElement("iframe");'
          'f.className="fr";f.src="https://www.tiktok.com/player/v1/"+d.dataset.id+"?music_info=0&description=0&rel=0&autoplay=1";f.allow="autoplay; fullscreen; encrypted-media; picture-in-picture";'
          'f.allowFullscreen=true;f.title="TikTok";d.replaceChild(f,b);if(window.YTrack)YTrack.ev("video_play",{item_id:d.dataset.id});};});</script>')

def painting_pages():
    from i18n_ar import AR as _AR
    tr = lambda t: i18n_build.TR.get(t, t)
    (HERE / 'p').mkdir(exist_ok=True); (HERE / 'ar' / 'p').mkdir(parents=True, exist_ok=True); (HERE / 'img' / 'og').mkdir(exist_ok=True)
    keep, made = set(), []
    for w in WORKS_DATA:
        if not w.get('en'): continue
        sl = slug(w['en']); keep.add(sl + '.html')
        og = HERE / 'img' / 'og' / (w['id'] + '.jpg')
        if not og.exists() or og.stat().st_mtime < (HERE / w['src']).stat().st_mtime: og_card(w, og)
        v, (W, Hh) = variants(w['src']); mid = next((u for u, x in v if x >= 1080), v[-1][0])
        for lang in ('en', 'ar'):
            ar = lang == 'ar'; up = '../../' if ar else '../'
            name = (w.get('ar') or tr(w['en'])) if ar else w['en']; other = w['en'] if ar else (w.get('ar') or '')
            facts = [x for x in (w.get('med'), w.get('size'), str(w.get('year') or '')) if x]
            if ar: facts = [i18n_build.tr(x) for x in facts]
            cap = ((w.get('cap_ar') or w.get('cap_en')) if ar else (w.get('cap_en') or '')) or ''
            title = (f'{name} · لوحة لياسين محمد · ياسين' if ar else f'{name} · painting by Yassin Mohamed · YASSIN')
            desc = cap.strip().replace('\n', ' ')[:170] or ((f'«{name}»، لوحة أصلية للرسام المصري ياسين محمد' + ('، ' + '، '.join(facts) if facts else '') + '. نسخة وحيدة.') if ar else
                                                            (f'{name}, an original painting by Egyptian painter Yassin Mohamed' + (': ' + ', '.join(facts) if facts else '') + '. One of one.'))
            url = seo.SITE + ('ar/' if ar else '') + 'p/' + sl + '.html'; alt_url = seo.SITE + ('' if ar else 'ar/') + 'p/' + sl + '.html'
            e = lambda t: _hh.escape(t, quote=True)
            rows = [('Artist', 'YASSIN')] + ([('Status', STATUS[status(w)])] if status(w) else []) + [('Medium', w.get('med') or 'Original painting')] + ([('Size', w['size'])] if w.get('size') else []) + ([('Year', str(w['year']))] if w.get('year') else []) + [('Edition', 'One of one')]
            if ar: rows = [(tr(a), i18n_build.tr(b) if b != 'YASSIN' else 'ياسين') for a, b in rows]
            ld = {'@context': 'https://schema.org', '@type': 'VisualArtwork', 'name': name, 'artform': 'Painting', 'artEdition': 1, 'url': url, 'image': seo.SITE + w['src'],
                  'creator': {'@type': 'Person', '@id': seo.SITE + '#yassin', 'name': seo.NAME, 'url': seo.SITE}}
            if other: ld['alternateName'] = other
            if w.get('med'): ld['artMedium'] = w['med']
            if w.get('year'): ld['dateCreated'] = str(w['year'])
            if w.get('size'): ld['size'] = w['size']
            L = {'ask': 'اسأل عن اللوحة دي' if ar else 'Ask about this painting', 'all': 'كل اللوحات' if ar else 'See all the paintings', 'wa': 'اسأل على واتساب' if ar else 'Ask on WhatsApp',
                 'lang': 'English' if ar else 'عربي', 'foot': '© ياسين · القاهرة' if ar else '© YASSIN · Cairo', 'museum': 'اتمشى في المتحف' if ar else 'Walk through the museum',
                 'voice': 'اسمع ياسين' if ar else 'Listen to Yassin', 'watch': 'شوف ياسين مع اللوحة دي' if ar else 'Watch Yassin with this painting',
                 'tt': 'الفيديو بتاعه من تيك توك' if ar else 'His video from TikTok', 'open': 'افتحه على تيك توك' if ar else 'Open on TikTok',
                 'hi': f'أهلاً، بسأل عن لوحة «{name}». {url}' if ar else f'Hello, I am asking about the painting “{name}”. {url}'}
            wab = f'<a class="btn" href="https://wa.me/{WA}?text={urllib.parse.quote(L["hi"])}" target="_blank" rel="noopener">{WA_ICON}{L["wa"]}</a>' if WA else ''
            page = f'''<!doctype html>
<html lang="{lang}"{' dir="rtl"' if ar else ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#FAF7F0">
<link rel="icon" href="{up}assets/mark.svg" type="image/svg+xml">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="{lang}" href="{url}">
<link rel="alternate" hreflang="{'en' if ar else 'ar'}" href="{alt_url}">
<meta name="author" content="{seo.NAME}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="YASSIN">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{seo.SITE}img/og/{w['id']}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(name)}">
<meta property="og:locale" content="{'ar_AR' if ar else 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@yassindraws">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500&family=Inter:wght@400;500&family=Alexandria:wght@400;500&display=swap" rel="stylesheet">
<style>{PCSS}{ZOOM_CSS}</style>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')}</script>
</head>
<body>
<header class="top"><a href="{up}{'ar/' if ar else ''}index.html" aria-label="YASSIN"><img src="{up}assets/mark.svg" alt="YASSIN" width="45" height="64"></a><a class="l" href="{alt_url}" hreflang="{'en' if ar else 'ar'}">{L['lang']}</a></header>
<main>
  <figure class="zm{' cut' if is_cut(w['src']) else ''}" data-zoom="{up}{big(w['src'])}"><div class="zf"><img src="{up}{mid}" srcset="{', '.join(f'{up}{u} {x}w' for u, x in v)}" sizes="(max-width:800px) 88vw, 50vw" width="{W}" height="{Hh}" alt="{e(name + (' · ' + other if other else '') + ('، لوحة لياسين محمد' if ar else ', painting by Yassin Mohamed'))}" fetchpriority="high"></div><figcaption class="zh" data-m="{'دوس عشان تقرّب' if ar else 'Tap to zoom'}">{'لف عجلة الماوس أو دوس عشان تقرّب' if ar else 'Scroll or click to zoom'}</figcaption></figure>
  <div>
    <small class="k">{e(tr(WCAT[w['cat']]) if ar else WCAT[w['cat']])}</small>
    <h1>{e(name)}</h1>
    {f'<p class="alt" lang="{"en" if ar else "ar"}" dir="{"ltr" if ar else "rtl"}">{e(other)}</p>' if other else ''}
    <dl>{''.join(f'<dt>{e(a)}</dt><dd>{e(b)}</dd>' for a, b in rows)}</dl>
    {f'<p class="cap">{e(cap)}</p>' if cap else ''}
    {f'<div class="voice"><b>{L["voice"]}</b><audio controls preload="none" src="{up}{e(w["voice"])}"></audio></div>' if w.get('voice') else ''}
    {f'<div class="vid" data-id="{e(w["video"])}"><button type="button"><i aria-hidden="true"></i><span>{L["watch"]}<small>{L["tt"]}</small></span></button><br><a class="tl" href="https://www.tiktok.com/@yassindraw/video/{e(w["video"])}" target="_blank" rel="noopener">{L["open"]}</a></div>' if w.get('video') else ''}
    <div class="btns"><a class="btn fill" href="../works.html#w-{sl}">{L['ask']}</a>{wab}<a class="btn" href="../works.html">{L['all']}</a></div>
  </div>
</main>
<footer><span>{L['foot']}</span><a href="../studio.html">{L['museum']}</a>{credit('من إبداع' if ar else 'Created by')}</footer>
<script defer src="{up}assets/track.js"></script>
{ZOOM_JS}
{VID_JS if w.get('video') else ''}
</body>
</html>
'''
            (HERE / ('ar/p' if ar else 'p') / (sl + '.html')).write_text(fonts_local.apply(page, '../../' if ar else '../'), encoding='utf-8')
        made.append(sl)
    for d in (HERE / 'p', HERE / 'ar' / 'p'):  # a painting that was hidden or renamed loses its old page
        for f in d.glob('*.html'):
            if f.name not in keep: f.unlink()
    return made
seo.PAINTINGS = painting_pages()
print('wrote', len(seo.PAINTINGS), 'painting pages, in English and Arabic')
seo.write_site_files()
print('wrote robots.txt, sitemap.xml')
if i18n_build.MISSING:
    print('no Arabic yet for', len(i18n_build.MISSING), 'lines:')
    for w, k in sorted(i18n_build.MISSING): print('  ', w, '|', k[:110])
