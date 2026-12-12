"""Search and sharing data for every page: titles, descriptions, canonical links,
share cards and the facts search engines read about the artist. build.py calls apply()."""
import json, pathlib, re, html as _h
from i18n_ar import AR, META_AR

HERE = pathlib.Path(__file__).parent
SITE = 'https://yassindraw.com/website/'
NAME = 'Yassin Mohamed'
OG = SITE + 'img/og.jpg'

# page: (title, description)
META = {
    'index.html': ('YASSIN · Yassin Mohamed, Egyptian painter from Cairo',
                   'Original paintings by Yassin Mohamed (YASSIN), an Egyptian painter working in Cairo. Every painting holds a true story.'),
    'works.html': ('Paintings by Yassin Mohamed · Original Egyptian art · YASSIN',
                   '{n} original paintings by Egyptian painter Yassin Mohamed, made in Cairo. Each one is one of one. Open a painting and ask for it.'),
    'story.html': ('The story of Yassin Mohamed, the painter · YASSIN',
                   'From pain, colour. The story of Egyptian painter Yassin Mohamed, in his own words.'),
    'press.html': ('Press, festivals and exhibitions · Yassin Mohamed · YASSIN',
                   'Festivals, exhibitions, TV, radio and press about Egyptian painter Yassin Mohamed, and how to ask for a collaboration.'),
    'clothing.html': ('Painted clothing by YASSIN · Wearable art from Cairo',
                      'Jackets, hoodies, tees and denim painted by Yassin Mohamed. Paintings you can wear.'),
    'studio.html': ('The museum · Walk through Yassin’s paintings in 3D · YASSIN',
                    'Walk through a white museum on the Nile, built for the paintings of Yassin Mohamed.'),
    'game.html': ('Play · Bring the colour back · YASSIN',
                  'Bring the colour back: a small painting game made from Yassin Mohamed’s paintings.'),
    'contact.html': ('Contact YASSIN · Paintings, clothing and commissions',
                     'Ask Yassin Mohamed about a painting, a piece of clothing or a commission.'),
    'commission.html': ('Order a painting from Yassin Mohamed · Commissions in Egypt and the Gulf · YASSIN',
                        'Order a painting made for you by Egyptian painter Yassin Mohamed: on canvas, on a wall or on clothing. Painted by hand, delivered in Egypt and the Gulf.'),
    'checkout.html': ('Cart · YASSIN', 'Your YASSIN clothing order.'),
}
SITEMAP = ['index.html', 'works.html', 'studio.html', 'clothing.html', 'story.html', 'press.html', 'game.html', 'contact.html', 'commission.html']
PAINTINGS = []  # slugs of the paintings that have their own page (build.py fills this in)

# The names people type when they look for him, in English and Arabic.
ALSO = ['YASSIN', 'Yassin', 'yassindraw', 'yassindraws', 'Yassin Draws',
        'ياسين محمد', 'ياسين الرسام', 'الرسام ياسين محمد', 'الفنان ياسين محمد', 'ياسين']
SAME = ['https://www.instagram.com/yassindraws/', 'https://www.tiktok.com/@yassindraw', 'https://www.facebook.com/yassin1911',
        'https://www.youtube.com/@yassindraws', 'https://x.com/yassindraws']
PERSON = {
    '@type': 'Person', '@id': SITE + '#yassin', 'name': NAME, 'alternateName': ALSO,
    'jobTitle': ['Painter', 'Visual artist', 'رسام', 'فنان تشكيلي'],
    'description': 'Egyptian painter working in Cairo. Every painting holds a true story.',
    'nationality': {'@type': 'Country', 'name': 'Egypt'},
    'workLocation': {'@type': 'Place', 'name': 'Cairo, Egypt'},
    'url': SITE, 'image': OG, 'sameAs': SAME,
}
WEBSITE = {'@type': 'WebSite', '@id': SITE + '#site', 'url': SITE, 'name': 'YASSIN', 'alternateName': ['yassindraw', 'Yassin Mohamed'],
           'inLanguage': 'en', 'publisher': {'@id': SITE + '#yassin'}}
KIND = {'works.html': 'CollectionPage', 'story.html': 'ProfilePage', 'press.html': 'CollectionPage', 'contact.html': 'ContactPage'}


def url(name, lang='en'):
    base = SITE + ('ar/' if lang == 'ar' else '')
    return base if name == 'index.html' else base + name


def _works():
    return [w for w in json.load(open(HERE / 'works.json', encoding='utf-8')) if w.get('en')]


def _graph(name, title, desc, lang='en'):
    page = {'@type': KIND.get(name, 'WebPage'), '@id': url(name, lang) + '#page', 'url': url(name, lang), 'name': title, 'description': desc,
            'isPartOf': {'@id': SITE + '#site'}, 'about': {'@id': SITE + '#yassin'}, 'inLanguage': lang}
    g = [WEBSITE, PERSON, page]
    if name == 'story.html':
        page['mainEntity'] = {'@id': SITE + '#yassin'}
    if name == 'works.html':
        items = []
        for i, w in enumerate([w for w in _works() if not w.get('sens')], 1):
            a = {'@type': 'VisualArtwork', 'name': (w.get('ar') or AR.get(w['en']) or w['en']) if lang == 'ar' else w['en'], 'artform': 'Painting', 'creator': {'@id': SITE + '#yassin'},
                 'image': SITE + w['src'], 'artEdition': 1}
            alt = w['en'] if lang == 'ar' else w.get('ar')
            if alt and alt != a['name']: a['alternateName'] = alt
            if w.get('med'): a['artMedium'] = w['med']
            if w.get('year'): a['dateCreated'] = str(w['year'])
            if w.get('size'): a['size'] = w['size']
            items.append({'@type': 'ListItem', 'position': i, 'item': a})
        page['mainEntity'] = {'@type': 'ItemList', 'numberOfItems': len(items), 'itemListElement': items}
    return json.dumps({'@context': 'https://schema.org', '@graph': g}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def apply(name, page, lang='en'):
    """Put the search and sharing tags into a built page (English, or the Arabic copy in ar/)."""
    if name not in META: return page
    title, desc = (META_AR if lang == 'ar' else META)[name]
    desc = desc.format(n=len(_works()))
    t, d, u = _h.escape(title), _h.escape(desc, quote=True), url(name, lang)
    page = re.sub(r'<title>.*?</title>', lambda m: f'<title>{t}</title>', page, count=1, flags=re.S)
    page = re.sub(r'<meta name="description" content="[^"]*">', lambda m: f'<meta name="description" content="{d}">', page, count=1)
    alts = '' if name == 'checkout.html' else (f'<link rel="alternate" hreflang="en" href="{url(name)}">\n<link rel="alternate" hreflang="ar" href="{url(name, "ar")}">\n'
                                              f'<link rel="alternate" hreflang="x-default" href="{url(name)}">')
    tags = f'''<link rel="canonical" href="{u}">
<meta name="author" content="{NAME}">
<meta property="og:type" content="{'profile' if name == 'story.html' else 'website'}">
<meta property="og:site_name" content="YASSIN">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{OG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{'لوحة لياسين محمد' if lang == 'ar' else 'A painting by Yassin Mohamed'}">
<meta property="og:locale" content="{'ar_AR' if lang == 'ar' else 'en_US'}">
<meta property="og:locale:alternate" content="{'en_US' if lang == 'ar' else 'ar_AR'}">
{alts}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@yassindraws">
<meta name="twitter:creator" content="@yassindraws">
<script type="application/ld+json">{_graph(name, title, desc, lang)}</script>
'''
    page = page.replace('</head>', tags + '</head>', 1)
    # Arabic lines say they are Arabic, so search engines and screen readers read them right
    page = re.sub(r'<(p|span|div|h\d|b|em)( class="ar[ "])', r'<\1 lang="ar"\2', page)
    if name == 'works.html' and lang == 'en':  # the picture's text carries both names of the painting and the painter
        for w in _works():
            en = _h.escape(w['en'], quote=True)
            full = en + (' · ' + _h.escape(w['ar'], quote=True) if w.get('ar') else '') + f', painting by {NAME}'
            page = page.replace(f'alt="{en}"', f'alt="{full}"')
    return page


def write_site_files():
    """robots.txt and sitemap.xml at the root of the domain."""
    root = HERE.parent
    import subprocess, datetime
    def day(f):
        try:
            s = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', f], cwd=HERE, capture_output=True, text=True).stdout.strip()
        except Exception: s = ''
        return s or datetime.date.today().isoformat()
    alt = lambda n: ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{url(n, l)}"/>' for h, l in (('en', 'en'), ('ar', 'ar'), ('x-default', 'en')))
    rows = ''.join(f'  <url><loc>{url(n, l)}</loc><lastmod>{day(n)}</lastmod>{alt(n)}</url>\n' for l in ('en', 'ar') for n in SITEMAP)
    for sl in PAINTINGS:
        u = {l: SITE + ('ar/' if l == 'ar' else '') + 'p/' + sl + '.html' for l in ('en', 'ar')}
        for l in ('en', 'ar'):
            rows += f'  <url><loc>{u[l]}</loc><lastmod>{day("works.json")}</lastmod><xhtml:link rel="alternate" hreflang="en" href="{u["en"]}"/><xhtml:link rel="alternate" hreflang="ar" href="{u["ar"]}"/></url>\n'
    (root / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + rows + '</urlset>\n', encoding='utf-8')
    (root / 'robots.txt').write_text('User-agent: *\nAllow: /\n\nSitemap: https://yassindraw.com/sitemap.xml\n', encoding='utf-8')
