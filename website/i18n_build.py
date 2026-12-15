"""Makes the Arabic pages (website/ar/) from the English ones: same layout, text from i18n_ar.py, right to left.
build.py calls ar_page(name, html) for every page after it is built."""
import json, re, html as _h, pathlib
from i18n_ar import AR

HERE = pathlib.Path(__file__).parent
_W = json.load(open(HERE / 'works.json', encoding='utf-8'))
TR = dict(AR)
TR.update({w['en']: w['ar'] for w in _W if w.get('en') and w.get('ar')})  # Yassin's own Arabic names first
TR.update({c['en']: c['ar'] for c in json.load(open(HERE / 'clothing.json', encoding='utf-8')) if c.get('ar')})  # clothing names from the dashboard
MISSING = set()

LATIN = re.compile(r'[A-Za-z]{2,}')
KEEP = {'Ayman Magdy', 'YASSIN', 'YASSINDRAW', 'W A S D', 'Esc', 'S', 'M', 'L', 'XL', '×', '·'}


DIMS = r'([\d.]+ × [\d.]+) cm'


def tr(s, where=''):
    """Arabic for one piece of English text; the text itself if there is none."""
    k = s.strip()
    if not k: return s
    if k in TR:
        return s[:len(s) - len(s.lstrip())] + TR[k] + s[len(s.rstrip()):]
    m = re.fullmatch(r'([\d,]+) EGP', k)
    if m: return s.replace(k, TR['{n} EGP'].format(n=m.group(1)))
    m = re.fullmatch(DIMS, k)          # painting sizes: "100 × 200 cm" reads "100 × 200 سم"
    if m: return s.replace(k, m.group(1) + ' سم')
    if LATIN.search(k) and k not in KEEP and not k.startswith(('@', 'http', '#')): MISSING.add((where, k))
    return s


def _text(seg):
    """A text node between two tags (may hold entities)."""
    raw = _h.unescape(seg)
    out = tr(raw, 'text').replace('→', '←')
    return seg if out == raw else _h.escape(out, quote=False)


ROOTED = re.compile(r'^(?!https?:|//|mailto:|tel:|data:|#|javascript:|\.\./|/)([\w-]+/)')


def _path(u):
    """A file path one folder up, as seen from website/ar/ (pages next to each other stay as they are)."""
    if u.startswith('../'): return '../' + u
    if u == 'marks.json' or u.startswith('marks.json'): return '../' + u
    return ROOTED.sub(r'../\1', u)


def _attrs(tag):
    def a(m):
        k, q, v = m.group(1), m.group(2), m.group(3)
        if k in ('src', 'href', 'poster', 'data-src'):
            v = _path(v)
        elif k == 'srcset' or k == 'imagesrcset':
            v = ', '.join(' '.join([_path(p.split()[0])] + p.split()[1:]) for p in v.split(','))
        elif k in ('alt', 'placeholder', 'aria-label', 'title', 'data-label', 'label'):
            raw = _h.unescape(v); t = tr(raw, 'attr:' + k)
            if t != raw: v = _h.escape(t, quote=True)
        elif k == 'style' and 'url(' in v:
            v = re.sub(r'url\(([^)]+)\)', lambda u: 'url(' + _path(u.group(1).strip('\'"')) + ')', v)
        return f'{k}={q}{v}{q}'
    return re.sub(r'([\w:-]+)=(["\'])(.*?)\2', a, tag, flags=re.S)


STR = re.compile(r'"((?:[^"\\\n]|\\.)*)"|\'((?:[^\'\\\n]|\\.)*)\'')


def _script(body):
    """Text and file paths inside a page's own small scripts (the data the scripts read)."""
    def s(m):
        q = '"' if m.group(1) is not None else "'"
        inner = m.group(1) if q == '"' else m.group(2)
        try: v = json.loads('"' + inner.replace('\\\'', "'") + '"') if q == '"' else inner.replace("\\'", "'")
        except Exception: return m.group(0)
        n = v
        if v.strip() in TR or re.fullmatch(r'[\d,]+ EGP', v.strip()) or re.fullmatch(DIMS, v.strip()): n = tr(v)
        elif re.match(r'^(img|film|assets|studio|audio)/', v) or v.startswith('../'): n = _path(v)
        if n == v: return m.group(0)
        return json.dumps(n, ensure_ascii=False) if q == '"' else "'" + n.replace("'", "\\'") + "'"
    return STR.sub(s, body)


def ar_page(name, page, i18n_keys):
    out, i = [], 0
    # scripts and styles are handled apart from the text
    parts = re.split(r'(<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>|<!--.*?-->)', page, flags=re.S)
    for p in parts:
        if p.startswith('<script'):
            m = re.match(r'(<script\b[^>]*>)(.*?)(</script>)', p, flags=re.S)
            open_, body, close = m.groups()
            open_ = _attrs(open_)
            if 'ld+json' not in open_ and body.strip(): body = _script(body)
            out.append(open_ + body + close)
        elif p.startswith('<style') or p.startswith('<!--'):
            out.append(p)
        else:
            out.append(re.sub(r'(<[^>]*>)|([^<]+)', lambda m: _attrs(m.group(1)) if m.group(1) else _text(m.group(2)), p))
    page = ''.join(out)
    page = page.replace('<html lang="en">', '<html lang="ar" dir="rtl">', 1)
    page = page.replace('family=Alexandria:wght@400;500', 'family=Alexandria:wght@300;400;500;600', 1)
    page = page.replace('family=Aref+Ruqaa:wght@700&amp;text=%D8%B9', 'family=Aref+Ruqaa:wght@400;700', 1).replace('family=Aref+Ruqaa:wght@700&text=%D8%B9', 'family=Aref+Ruqaa:wght@400;700', 1)
    import hashlib
    v = hashlib.md5((HERE / 'assets/rtl.css').read_bytes()).hexdigest()[:8]
    page = page.replace('</head>', f'<link rel="stylesheet" href="../assets/rtl.css?v={v}">\n</head>', 1)
    # the scripts read their Arabic words from here, and find files one folder up
    words = {k: TR[k] for k in sorted(i18n_keys) if k in TR}
    cfg = '<script>window.ROOT="../";window.I18N=' + json.dumps(words, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';</script>\n'
    page = re.sub(r'(<script src="\.\./assets/i18n\.js)', lambda m: cfg + m.group(1), page, count=1)
    return page


def js_keys():
    """English sentences the scripts ask T() for."""
    src = ''.join(f.read_text(encoding='utf-8') for f in (HERE / 'assets').glob('*.js'))
    keys = set()
    for k in TR:
        if ("'" + k + "'") in src or ('"' + k + '"') in src or ('`' + k + '`') in src or ("'" + k.replace("'", "\\'") + "'") in src:
            keys.add(k)
    # painting and clothing names arrive as data, so the scripts may ask for any of them
    keys.update(w['en'] for w in _W if w.get('en'))
    return keys
