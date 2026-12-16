"""Serve the Google fonts from the site itself (same files, same unicode ranges), so the first paint does not
wait for two extra connections to Google. `python3 fonts_local.py` downloads them again; the build only rewrites links."""
import hashlib, re, pathlib, urllib.request

HERE = pathlib.Path(__file__).parent
DIR = HERE / 'assets' / 'fonts'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
GURL = re.compile(r'https://fonts\.googleapis\.com/css2\?[^"\']+')
PRECONNECT = re.compile(r'<link rel="preconnect" href="https://fonts\.(?:googleapis|gstatic)\.com"(?: crossorigin)?>\n?')

def name(url):
    return 'f-' + hashlib.md5(url.replace('&amp;', '&').encode()).hexdigest()[:8] + '.css'

def fetch(url):
    url = url.replace('&amp;', '&')
    get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60).read()
    css = get(url).decode()
    def local(m):
        u = m.group(1); f = DIR / (hashlib.md5(u.encode()).hexdigest()[:12] + '.woff2')
        if not f.exists(): f.write_bytes(get(u))
        return f'url({f.name})'
    css = re.sub(r'url\((https://fonts\.gstatic\.com/[^)]+)\)', local, css)
    (DIR / name(url)).write_text(css, encoding='utf-8')

def apply(html, prefix=''):
    """Point every Google fonts stylesheet at its local copy (prefix = path back to website/) and drop the preconnects.
    No font preloads: on a slow phone they took bandwidth from site.css and made the first paint later."""
    def sub(m):
        if not (DIR / name(m.group(0))).exists(): fetch(m.group(0))
        return f'{prefix}assets/fonts/{name(m.group(0))}'
    return PRECONNECT.sub('', GURL.sub(sub, html))

if __name__ == '__main__':
    DIR.mkdir(parents=True, exist_ok=True)
    urls = set()
    for p in HERE.rglob('*.html'): urls |= set(GURL.findall(p.read_text(encoding='utf-8')))
    for u in sorted(urls): fetch(u); print('ok', u[:90])
