#!/usr/bin/env python3
"""Makes the press kit that the Press page offers: kit/yassin-press-kit-en.pdf, kit/yassin-press-kit-ar.pdf and kit/yassin-press-kit.zip (the PDF with the photos, marks and paintings as files).
Run from website/: python3 kit/make_kit.py  (needs Node with Playwright for the PDF). Then run build.py, so the page shows the new file size.
The words are in WORDS below; the list of exhibitions is website/cv.json; the press names come from website/press.json."""
import json, pathlib, subprocess, sys, zipfile, base64, tempfile
HERE = pathlib.Path(__file__).parent; SITE = HERE.parent
sys.path.insert(0, str(SITE))
from i18n_ar import AR

PHOTOS = SITE.parent / 'identity' / 'img'          # st1..st7: the studio portraits already on the site
LOGOS = HERE / 'src' / 'logos'                      # the three marks, transparent PNG
PAINTINGS = ['site-whale', 'ART-0060', 'ART-0053', 'ART-0074', 'ART-0107', 'ART-0115', 'ART-0118', 'ART-0085', 'ART-0003']  # never a sensitive one

def data(p, mime): return f'data:{mime};base64,' + base64.b64encode(p.read_bytes()).decode()

PDFS = {'en': HERE / 'yassin-press-kit-en.pdf', 'ar': HERE / 'yassin-press-kit-ar.pdf'}
# the outlets whose logo the site already shows (img/press/<file>.png), and the name each one covers in press.json
OUTLETS = [('reuters', 'Reuters'), ('ap', 'Associated Press'), ('ft', 'Financial Times'), ('euronews', 'Euronews'), ('voa', 'Voice of America'), ('africanews', 'Africanews'), ('mcd', 'Monte Carlo Doualiya'), ('youm7', 'Youm7'),
           ('merip', 'MERIP'), ('inkstick', 'Inkstick'), ('raseef22', 'Raseef22'), ('qantara', 'Qantara.de'), ('manassa', 'Al Manassa'), ('dailysabah', 'Daily Sabah'), ('arabnews', 'Arab News'), ('drawingcenter', 'The Drawing Center')]
WHATSAPP = '+20 103 073 3181'
SOCIAL = [('Instagram', '@yassindraws'), ('TikTok', '@yassindraw'), ('YouTube', '@yassindraws'), ('Facebook', 'yassin1911'), ('X', '@yassindraws')]
SHOTS = [('img/clothes/6287.jpg', 'Night Swirl Jacket')]

def pic(path, w, q=82):
    """A picture small enough for a PDF, as a data link."""
    from PIL import Image; import io
    im = Image.open(path).convert('RGB'); im.thumbnail((w, w * 2)); b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

# The words. Simple on purpose. Only what the site already says in public; nothing about his private story.
WORDS = {
 'en': dict(kit='Press kit', role='Egyptian painter · Cairo', line='Every painting has a true story behind it.',
    about='About', about_h='Yassin <em>Mohamed</em>',
    about_p=['Yassin Mohamed is an Egyptian painter. He lives and works in Cairo, and signs his paintings YASSIN.',
             'He paints what he has lived: his father’s field, the streets and faces around him, flowers, and the faces of ancient Egypt.',
             'He works in oil, acrylic, pastel and ink. He paints on canvas, on walls and on clothes, and often paints live, in front of people.'],
    facts=[('Name', 'Yassin Mohamed'), ('Signs as', 'YASSIN'), ('Based in', 'Cairo, Egypt'), ('Paints with', 'Oil, acrylic, pastel, ink'), ('Paints on', 'Canvas, walls, clothes'), ('Takes orders', 'Yes, in Egypt and the Gulf')],
    know='Good to know', know_l=['Shown in New York in 2019, at The Drawing Center and at apexart.', 'A museum bought one of his paintings in 2023.', 'One painting was seen three million times in a single day.', '«141», a film about him by Saif Eldouh, travelled to festivals in Spain, France and Lebanon.', 'Close to a million people follow him on TikTok.'],
    works='Paintings', works_h='A few <em>paintings</em>', works_n='All the paintings: yassindraw.com/website/works.html',
    cv='Exhibitions, festivals, live painting', cv_h='Where his work <em>has been</em>',
    press='Press', press_h='On screen <em>and in print</em>', tv='As seen in', pr='Also on',
    wear='YASSIN clothing', wear_p='Jackets, denim and tees painted by hand, one by one. No two are the same.',
    order='Order a painting', order_p='Yassin paints on order: a canvas, a wall, a ceiling or a piece of clothing. Delivered in Egypt and the Gulf.',
    contact='Contact', contact_h='Write <em>to us</em>', site='Website', wa='WhatsApp', credit='Please credit', credit_v='YASSIN (Yassin Mohamed), yassindraw.com',
    use='The photos and paintings in this kit are free to use in press about Yassin, with the credit above.'),
 'ar': dict(kit='الملف الصحفي', role='رسام مصري · القاهرة', line='كل لوحة وراها حكاية حقيقية.',
    about='عن ياسين', about_h='ياسين محمد',
    about_p=['ياسين محمد رسام مصري. عايش وبيشتغل في القاهرة، وبيوقّع لوحاته باسم YASSIN.',
             'بيرسم اللي عاشه: غيط والده، والشوارع والوشوش اللي حواليه، والورد، ووشوش مصر القديمة.',
             'بيرسم بالزيت والأكريليك والباستيل والحبر. على كانفاس وعلى حيطان وعلى هدوم، وكتير بيرسم لايف قدام الناس.'],
    facts=[('الاسم', 'ياسين محمد'), ('التوقيع', 'YASSIN'), ('المكان', 'القاهرة، مصر'), ('بيرسم بـ', 'زيت، أكريليك، باستيل، حبر'), ('بيرسم على', 'كانفاس، حيطان، هدوم'), ('لوحات بالطلب', 'أيوه، في مصر والخليج')],
    know='معلومات سريعة', know_l=['رسوماته اتعرضت في نيويورك سنة 2019، في The Drawing Center وفي apexart.', 'متحف اقتنى لوحة من لوحاته سنة 2023.', 'لوحة من لوحاته اتشافت 3 مليون مرة في يوم واحد.', 'فيلم «141» عنه، لسيف الضوح، اتعرض في مهرجانات في إسبانيا وفرنسا ولبنان.', 'قريب من مليون متابع على تيك توك.'],
    works='اللوحات', works_h='شوية من اللوحات', works_n='كل اللوحات: yassindraw.com/website/ar/works.html',
    cv='معارض ومهرجانات ورسم لايف', cv_h='شغله اتعرض فين',
    press='الصحافة', press_h='على الشاشة وفي الصحافة', tv='اتكلموا عنه', pr='وكمان في',
    wear='هدوم ياسين', wear_p='جواكت وجينز وتيشيرتات مرسومة بالإيد، قطعة قطعة. مفيش قطعتين زي بعض.',
    order='اطلب لوحة', order_p='ياسين بيرسم بالطلب: كانفاس أو حيطة أو سقف أو قطعة هدوم. والتوصيل في مصر والخليج.',
    contact='تواصل', contact_h='اكتبلنا', site='الموقع', wa='واتساب', credit='الكريدت', credit_v='YASSIN (Yassin Mohamed), yassindraw.com',
    use='الصور واللوحات اللي في الملف متاحة للنشر في أي مادة صحفية عن ياسين، مع الكريدت اللي فوق.'),
}

CSS = """
@page{size:A4;margin:0}*{box-sizing:border-box}
body{margin:0;color:#1C1C1C;font:12pt/1.6 Inter,Helvetica,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:210mm;height:297mm;background:#FAF7F0;padding:16mm 18mm 14mm;display:flex;flex-direction:column;page-break-after:always;position:relative;overflow:hidden}
.pg:last-child{page-break-after:auto}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:9mm}
.top img{height:15mm}.top span,.k{font-size:8pt;letter-spacing:.2em;text-transform:uppercase;color:#946B00;font-weight:600}
.no{margin-top:auto;padding-top:5mm;border-top:.2mm solid #DCD4C4;display:flex;justify-content:space-between;font-size:8pt;color:#6B645A}
h1{font:400 34pt/1.08 'Playfair Display',Georgia,serif;margin:2.5mm 0 7mm;letter-spacing:-.01em}h1 em{font-style:italic}
h3{font:600 8pt/1 Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#946B00;margin:0 0 3mm;padding-bottom:2.5mm;border-bottom:.3mm solid #1C1C1C}
p{margin:0 0 3.4mm}
.cover{padding:0;background:#F2ECDF}
.cover .ph{position:absolute;inset:0 0 96mm 0;background-size:cover;background-position:center 30%}
.cover .card{position:absolute;left:0;right:0;bottom:0;height:96mm;padding:12mm 18mm;display:flex;align-items:flex-end;justify-content:space-between;gap:10mm;background:#FAF7F0}
.cover .card img{height:58mm}
.cover b{display:block;font:400 54pt/1 'Playfair Display',Georgia,serif;letter-spacing:.04em;margin:3mm 0 4mm}
.cover i{display:block;font:italic 400 14pt/1.4 'Playfair Display',Georgia,serif;color:#3B3731}
.cover .r{font-size:10pt;color:#6B645A;margin-top:5mm}
.two{display:grid;grid-template-columns:1fr 60mm;gap:11mm;align-items:start}.end{display:grid;grid-template-columns:1fr 62mm;gap:12mm;align-items:start}
.big p{font-size:14.5pt;line-height:1.6}
.shot{background:#fff;padding:2.4mm;box-shadow:0 10mm 16mm -10mm rgba(28,28,28,.5);rotate:1.5deg}.shot img{display:block;width:100%}
dl{margin:0;display:grid;grid-template-columns:36mm 1fr}dl.wide{grid-template-columns:44mm 1fr;font-size:14pt}dl.wide dt,dl.wide dd{padding:3.6mm 0}dl.wide dt{font-size:11pt;padding-top:4.6mm}dt,dd{margin:0;padding:2.1mm 0;border-bottom:.2mm solid #DCD4C4}dt{color:#6B645A;font-size:10pt;padding-top:2.8mm}
ul{list-style:none;margin:0;padding:0}
.know li{padding:2.1mm 0 2.1mm 6mm;border-bottom:.2mm solid #DCD4C4;position:relative}.know li:before{content:'';position:absolute;left:0;top:4.4mm;width:2.2mm;height:2.2mm;border-radius:50%;background:#F2B705}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-top:8mm}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm 6mm}
.grid figure{margin:0}.grid .im{height:50mm;background:#F2ECDF;display:flex;align-items:center;justify-content:center;padding:2mm}.grid img{max-width:100%;max-height:100%;display:block;box-shadow:0 3mm 5mm -3mm rgba(28,28,28,.45)}
.grid figcaption{font:400 12pt/1.3 'Playfair Display',Georgia,serif;margin-top:2mm}.grid small{display:block;font:400 8.6pt/1.4 Inter,sans-serif;color:#6B645A}
.cv li{display:grid;grid-template-columns:18mm 1fr;padding:4.2mm 0;border-bottom:.2mm solid #DCD4C4}.cv span{color:#6B645A;font-size:10.5pt;padding-top:1.2mm}
.cv b{font:400 16pt/1.3 'Playfair Display',Georgia,serif;display:block}.cv em{font-style:normal;color:#6B645A;font-size:11pt}
.lgs{display:grid;grid-template-columns:repeat(4,1fr);gap:0;border-top:.2mm solid #DCD4C4;margin-top:-3mm}.lgs div{height:23mm;display:flex;align-items:center;justify-content:center;border-bottom:.2mm solid #DCD4C4;padding:4mm 5mm}.lgs img{max-width:100%;max-height:100%;filter:grayscale(1) contrast(1.1);opacity:.85;mix-blend-mode:multiply}
.names{font:400 11.5pt/1.8 'Playfair Display',Georgia,serif}.names s{text-decoration:none;color:#F2B705;padding:0 1.6mm}
.band{background:#F2ECDF;padding:5mm 7mm;font-size:11pt;display:grid;grid-template-columns:34mm 1fr;gap:8mm;align-items:center;margin-top:7mm}.band img{width:34mm;display:block}.band+.band{margin-top:5mm;grid-template-columns:1fr}
.note{font-size:10pt;color:#6B645A;margin-top:5mm}
[dir=rtl]{font-family:Alexandria,Tahoma,sans-serif;font-weight:300;line-height:1.8}
[dir=rtl] h1{font:500 28pt/1.35 Alexandria,sans-serif;letter-spacing:0}
[dir=rtl] h3,[dir=rtl] .top span,[dir=rtl] .k{letter-spacing:0;font:500 10pt/1.2 Alexandria,sans-serif}
[dir=rtl] .cover i{font:400 14pt/1.6 Alexandria,sans-serif}
[dir=rtl] .grid figcaption,[dir=rtl] .cv b{font-family:Alexandria,sans-serif}[dir=rtl] .cv b{font-size:14.5pt}[dir=rtl] .big p{font-size:14pt;line-height:1.85}[dir=rtl] dd .ltr,[dir=rtl] dt .ltr{display:inline-block}
[dir=rtl] .know li{padding:2.1mm 6mm 2.1mm 0}[dir=rtl] .know li:before{left:auto;right:0;top:5.2mm}
[dir=rtl] .shot{rotate:-1.5deg}
.ltr{direction:ltr;unicode-bidi:isolate;font-family:Inter,sans-serif;font-weight:400}
"""

def pages(lang, im):
    T = WORDS[lang]; ar = lang == 'ar'; tr = (lambda t: AR.get(t, t)) if ar else (lambda t: t)
    cv = json.load(open(SITE / 'cv.json', encoding='utf-8'))
    works = {w['id']: w for w in json.load(open(SITE / 'works.json', encoding='utf-8'))}
    press = [r for r in json.load(open(SITE / 'press.json', encoding='utf-8')) if 'prison' not in (r[2] + r[3]).lower()]
    names = lambda kinds: '<s>·</s>'.join(dict.fromkeys(r[2].split(',')[0].replace('&amp;', '&') for r in press if r[1] in kinds))
    n = [0]
    def pg(body, cls=''):
        n[0] += 1
        return f'<section class="pg {cls}" dir="{"rtl" if ar else "ltr"}" lang="{lang}"><div class="top"><img src="{im["mark"]}" alt="YASSIN"><span>{T["kit"]}</span></div>{body}<div class="no"><span class="ltr">yassindraw.com</span><span>{n[0] + 1}</span></div></section>'
    cover = f'<section class="pg cover" dir="{"rtl" if ar else "ltr"}" lang="{lang}"><div class="ph" style="background-image:url({im["cover"]})"></div><div class="card"><div><span class="k">{T["kit"]}</span><b class="ltr">YASSIN</b><i>{T["line"]}</i><div class="r">{T["role"]}</div></div><img src="{im["mark"]}" alt=""></div></section>'
    about = pg(f'<span class="k">{T["about"]}</span><h1>{T["about_h"]}</h1><div class="two"><div class="big">{"".join(f"<p>{x}</p>" for x in T["about_p"])}</div><div class="shot"><img src="{im["portrait"]}" alt=""></div></div>'
               f'<div class="cols"><div><h3>{T["about"]}</h3><dl>{"".join(f"<dt>{a}</dt><dd>{b}</dd>" for a, b in T["facts"])}</dl></div><div><h3>{T["know"]}</h3><ul class="know">{"".join(f"<li>{x}</li>" for x in T["know_l"])}</ul></div></div>')
    def fig(k):
        w = works[k]; assert not w['sens'], k
        sub = ' · '.join(x for x in (tr(w.get('med') or ''), (w.get('size') or '').replace('cm', 'سم') if ar else (w.get('size') or ''), str(w.get('year') or '')) if x)
        return f'<figure><div class="im"><img src="{im[k]}" alt=""></div><figcaption>{(w.get("ar") or tr(w["en"])) if ar else w["en"]}<small>{sub}</small></figcaption></figure>'
    paint = pg(f'<span class="k">{T["works"]}</span><h1>{T["works_h"]}</h1><div class="grid">{"".join(fig(k) for k in PAINTINGS)}</div><p class="note"><span class="ltr">{T["works_n"].split(": ")[1]}</span></p>')
    shows = pg(f'<span class="k">{T["cv"]}</span><h1>{T["cv_h"]}</h1><ul class="cv">{"".join(f"<li><span>{y}</span><div><b>{tr(w)}</b><em>{tr(t)}</em></div></li>" for y, w, t in cv)}</ul>')
    have = {n for _, n in OUTLETS}
    rest = '<s>·</s>'.join(x for x in dict.fromkeys(r[2].split(',')[0].replace('&amp;', '&') for r in press if r[1] in ('tv', 'radio', 'press')) if x not in have)
    last = pg(f'<span class="k">{T["press"]}</span><h1>{T["press_h"]}</h1><h3>{T["tv"]}</h3><div class="lgs">{"".join(f"<div><img src={im[chr(108) + k]} alt={chr(34)}{n}{chr(34)}></div>" for k, n in OUTLETS)}</div><h3 style="margin-top:6mm">{T["pr"]}</h3><p class="names ltr">{rest}</p>'
              f'<div class="band"><img src="{im["wear"]}" alt=""><div><h3>{T["wear"]}</h3><p style="margin:0">{T["wear_p"]}</p></div></div><div class="band"><div><h3>{T["order"]}</h3><p style="margin:0">{T["order_p"]}</p></div></div>')
    row = lambda a, b, lat=False: f'<dt>{f"<span class=ltr>{a}</span>" if lat else a}</dt><dd><span class="ltr">{b}</span></dd>'
    end = pg(f'<span class="k">{T["contact"]}</span><h1>{T["contact_h"]}</h1><div class="end"><dl class="wide">{row(T["site"], "yassindraw.com")}{row(T["wa"], WHATSAPP)}'
             + ''.join(row(a, b, True) for a, b in SOCIAL) + f'</dl><div class="shot"><img src="{im["end"]}" alt=""></div></div>'
             f'<div style="margin-top:12mm"><h3>{T["credit"]}</h3><p><span class="ltr">{T["credit_v"]}</span></p><p class="note">{T["use"]}</p></div>')
    return cover + about + paint + shows + last + end

def biography():
    """The press kit as a PDF, one file in English and one in Arabic."""
    works = {w['id']: w for w in json.load(open(SITE / 'works.json', encoding='utf-8'))}
    im = {'mark': data(SITE / 'assets' / 'mark.svg', 'image/svg+xml'), 'cover': pic(PHOTOS / 'st1.jpg', 1500, 86), 'portrait': pic(PHOTOS / 'st4.jpg', 700), 'wear': pic(SITE / 'img/clothes/6287.jpg', 420), 'end': pic(PHOTOS / 'st6.jpg', 700)}
    for k in PAINTINGS: im[k] = pic(SITE / works[k]['src'], 520)
    for k, _ in OUTLETS: im['l' + k] = data(SITE / 'img' / 'press' / (k + '.png'), 'image/png')
    for lang, out in PDFS.items():
        html = (f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><title>YASSIN · {WORDS[lang]["kit"]}</title>'
                '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Inter:wght@400;500;600&family=Alexandria:wght@300;400;500&display=swap" rel="stylesheet">'
                f'<style>{CSS}</style></head><body>{pages(lang, im)}</body></html>')
        with tempfile.TemporaryDirectory() as d:
            src = pathlib.Path(d) / 'b.html'; src.write_text(html, encoding='utf-8')
            js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
                  f"await p.goto('file://{src}',{{waitUntil:'networkidle'}});await p.evaluate(()=>document.fonts.ready);"
                  f"await p.pdf({{path:'{out}',format:'A4',printBackground:true,preferCSSPageSize:true}});await b.close()}})()")
            subprocess.run(['node', '-e', js], check=True)
        print('wrote', out.name, round(out.stat().st_size / 1e6, 1), 'MB')

def kit():
    works = {w['id']: w for w in json.load(open(SITE / 'works.json', encoding='utf-8'))}
    out = HERE / 'yassin-press-kit.zip'
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_STORED) as z:
        z.write(PDFS['en'], 'YASSIN press kit/YASSIN - press kit (English).pdf'); z.write(PDFS['ar'], 'YASSIN press kit/YASSIN - press kit (Arabic).pdf')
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
                   'Inside: the press kit as a PDF, in English and in Arabic, seven portraits of Yassin in his studio, his marks, and a few paintings.\n\n'
                   'Paintings:\n' + '\n'.join('- ' + l for l in lines) + '\n\nPlease credit: YASSIN (Yassin Mohamed), yassindraw.com\n'
                   'Press and collaborations: https://yassindraw.com/website/press.html#collab\n')
    print('wrote', out.name, round(out.stat().st_size / 1e6, 1), 'MB')

if __name__ == '__main__':
    biography(); kit()
