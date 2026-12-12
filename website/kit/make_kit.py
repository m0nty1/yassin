#!/usr/bin/env python3
"""Makes the press kit that the Press page offers: kit/yassin-biography.pdf (English page, Arabic page) and kit/yassin-press-kit.zip.
Run from website/: python3 kit/make_kit.py  (needs Node with Playwright for the PDF). Then run build.py, so the page shows the new file size.
The words of the biography are in kit/src/biography.html; the list of exhibitions is website/cv.json."""
import json, pathlib, subprocess, sys, zipfile, base64, tempfile
HERE = pathlib.Path(__file__).parent; SITE = HERE.parent
sys.path.insert(0, str(SITE))
from i18n_ar import AR

PHOTOS = SITE.parent / 'identity' / 'img'          # st1..st7: the studio portraits already on the site
LOGOS = HERE / 'src' / 'logos'                      # the three marks, transparent PNG
PAINTINGS = ['site-whale', 'ART-0060', 'ART-0053', 'ART-0074', 'ART-0107', 'ART-0115', 'ART-0118', 'ART-0085']  # never a sensitive one

def data(p, mime): return f'data:{mime};base64,' + base64.b64encode(p.read_bytes()).decode()

def biography():
    cv = json.load(open(SITE / 'cv.json', encoding='utf-8'))
    li = lambda y, w, t: f'<li><span>{y}</span><div><b>{w}</b><em>{t}</em></div></li>'
    html = (HERE / 'src' / 'biography.html').read_text(encoding='utf-8')
    html = html.replace('CV_EN', ''.join(li(y, w, t) for y, w, t in cv)).replace('CV_AR', ''.join(li(y, AR.get(w, w), AR.get(t, t)) for y, w, t in cv))
    html = html.replace('MARK', data(SITE / 'assets' / 'mark.svg', 'image/svg+xml')).replace('PHOTO', data(PHOTOS / 'st4.jpg', 'image/jpeg'))
    with tempfile.TemporaryDirectory() as d:
        src = pathlib.Path(d) / 'b.html'; src.write_text(html, encoding='utf-8')
        js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
              f"await p.goto('file://{src}',{{waitUntil:'networkidle'}});await p.evaluate(()=>document.fonts.ready);"
              f"await p.pdf({{path:'{HERE / 'yassin-biography.pdf'}',format:'A4',printBackground:true,preferCSSPageSize:true}});await b.close()}})()")
        subprocess.run(['node', '-e', js], check=True)

def kit():
    works = {w['id']: w for w in json.load(open(SITE / 'works.json', encoding='utf-8'))}
    out = HERE / 'yassin-press-kit.zip'
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_STORED) as z:
        z.write(HERE / 'yassin-biography.pdf', 'YASSIN press kit/Yassin Mohamed - biography (English and Arabic).pdf')
        for i in range(1, 8):
            z.write(PHOTOS / f'st{i}.jpg', f'YASSIN press kit/Portraits/yassin-in-his-studio-{i}.jpg')
        for f in sorted(LOGOS.glob('*.png')):
            z.write(f, f'YASSIN press kit/Marks/{f.name}')
        lines = []
        for k in PAINTINGS:
            w = works[k]; assert not w['sens'], k
            name = ''.join(c if c.isalnum() else '-' for c in w['en'].lower()).strip('-')
            z.write(SITE / w['src'], f'YASSIN press kit/Paintings/{name}.jpg')
            lines.append(' · '.join(x for x in (w['en'], w.get('ar') or '', w.get('med') or '', w.get('size') or '', str(w.get('year') or '')) if x))
        z.writestr('YASSIN press kit/Read me.txt', 'YASSIN · press kit\n\nYassin Mohamed, Egyptian painter, Cairo.\nhttps://yassindraw.com\n\n'
                   'Inside: the biography in English and Arabic (PDF), seven portraits of Yassin in his studio, his three marks, and eight paintings.\n\n'
                   'Paintings:\n' + '\n'.join('- ' + l for l in lines) + '\n\nPlease credit: YASSIN (Yassin Mohamed), yassindraw.com\n'
                   'Press and collaborations: https://yassindraw.com/website/press.html#collab\n')
    print('wrote', out.name, round(out.stat().st_size / 1e6, 1), 'MB')

if __name__ == '__main__':
    biography(); kit()
