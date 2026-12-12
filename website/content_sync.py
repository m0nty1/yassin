#!/usr/bin/env python3
"""Brings the clothing and the paintings from the site's database (edited in the dashboard, admin.html)
into clothing.json and works.json, which build.py reads. Pictures uploaded from the dashboard are saved in img/up/, voice notes in audio/voice/ (turned into .m4a, which every phone plays).
Prints CHANGED when a file changed, so the GitHub workflow knows to rebuild. Run: python3 website/content_sync.py"""
import json, pathlib, sys, urllib.request, urllib.parse, re, io, shutil, subprocess

HERE = pathlib.Path(__file__).parent
DB = 'https://ghrdgnwveywfqmthozso.supabase.co'
KEY = 'sb_publishable_zpkP-JrkZpOqAVbIe_W-Tg_ssC1iQHe'  # public key, read only
UP = HERE / 'img' / 'up'
VOICE = HERE / 'audio' / 'voice'


def get(path):
    r = urllib.request.Request(DB + path, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    with urllib.request.urlopen(r, timeout=60) as f:
        return f.read()


def picture(src):
    """A dashboard upload is a full storage link: keep a copy in img/up/ and point at it. Site paths stay as they are."""
    if not src or not src.startswith(DB + '/storage/v1/object/public/site-uploads/'):
        return src, None
    name = re.sub(r'[^A-Za-z0-9._-]', '-', urllib.parse.unquote(src.rsplit('/', 1)[1]))[:80]
    dest = UP / name
    if not dest.exists():
        UP.mkdir(parents=True, exist_ok=True)
        data = get(src[len(DB):])
        from PIL import Image, ImageOps
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert('RGB')
        im.thumbnail((2000, 2000))
        dest = dest.with_suffix('.jpg')
        im.save(dest, 'JPEG', quality=88)
    from PIL import Image
    with Image.open(dest) as im:
        size = im.size
    return 'img/up/' + dest.name, size


def ffmpeg():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    subprocess.run([sys.executable, '-m', 'pip', 'install', '--quiet', 'imageio-ffmpeg'], check=True)
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def voice(src):
    """A voice note recorded or uploaded in the dashboard: keep a copy as audio/voice/<name>.m4a (AAC, mono, even loudness, 3 minutes at most)."""
    if not src:
        return ''
    if src.startswith('audio/voice/'):
        return src
    if not src.startswith(DB + '/storage/v1/object/public/site-uploads/'):
        return ''
    stem = re.sub(r'[^A-Za-z0-9_-]', '-', urllib.parse.unquote(src.rsplit('/', 1)[1]).rsplit('.', 1)[0])[:80]
    dest = VOICE / (stem + '.m4a')
    if not dest.exists():
        VOICE.mkdir(parents=True, exist_ok=True)
        raw = VOICE / ('.in-' + stem)
        raw.write_bytes(get(src[len(DB):]))
        try:
            subprocess.run([ffmpeg(), '-y', '-loglevel', 'error', '-i', str(raw), '-t', '185', '-vn', '-ac', '1', '-ar', '44100',
                            '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', str(dest)], check=True)
        finally:
            raw.unlink(missing_ok=True)
    return 'audio/voice/' + dest.name


def write(name, rows):
    p = HERE / name
    new = json.dumps(rows, ensure_ascii=False, indent=0) + '\n'
    old = p.read_text(encoding='utf-8') if p.exists() else ''
    if json.loads(old or 'null') == rows:
        return False
    p.write_text(new, encoding='utf-8')
    return True


def main():
    cl = json.loads(get('/rest/v1/clothing?select=*&hidden=eq.false&order=sort.asc,en.asc'))
    pa = json.loads(get('/rest/v1/paintings?select=*&hidden=eq.false&order=sort.asc,en.asc'))
    if len(cl) < 1 or len(pa) < 1:
        sys.exit('The database answered with an empty list; nothing changed.')
    clothing = []
    for c in cl:
        front, _ = picture(c['front']); back, _ = picture(c['back']) if c['back'] else (None, None)
        clothing.append({'id': c['id'], 'en': c['en'], 'ar': c['ar'], 'cat': c['cat'], 'price': c['price'], 'front': front, 'back': back,
                         'sizes': c['sizes'] or ['S', 'M', 'L', 'XL'], 'sold_out': c['sold_out']})
    works = []
    for w in pa:
        src, size = picture(w['src'])
        ww, hh = size or (w['w'], w['h'])
        works.append({'id': w['id'], 'src': src, 'w': ww, 'h': hh, 'en': w['en'], 'ar': w['ar'], 'cat': w['cat'], 'sens': w['sens'],
                      'lowres': w['lowres'], 'size': w['size'], 'med': w['med'], 'year': w['year'], 'sold': w['sold'], 'status': w.get('status') or ('sold' if w['sold'] else ''),
                      'cap_en': w['cap_en'], 'cap_ar': w['cap_ar'], 'voice': voice(w.get('voice')), 'video': w.get('video') or ''})
    a = write('clothing.json', clothing)
    b = write('works.json', works)
    print('CHANGED' if a or b else 'same', len(clothing), 'pieces,', len(works), 'paintings')


if __name__ == '__main__':
    main()
