# traces the three header icons (identity/logos-cut/*-icon.png) to SVG paths for the page loader -> icons.json
import potrace, numpy as np, json, sys
from PIL import Image
out={}
for f in ['profile','eye','totem']:
    im=Image.open(f'/mnt/project-files/identity/logos-cut/{f}-icon.png').convert('RGBA')
    a=im.split()[3]; bb=a.getbbox(); a=a.crop(bb)
    s=500/max(a.size); a=a.resize((round(a.width*s),round(a.height*s)),Image.LANCZOS)
    bm=potrace.Bitmap(np.array(a)<=128)
    pl=bm.trace(turdsize=6,alphamax=1.0,opticurve=True,opttolerance=0.4)
    d=[]
    for c in pl:
        p=c.start_point; seg=[f'M{p.x:.0f} {p.y:.0f}']
        for sg in c.segments:
            if sg.is_corner: seg.append(f'L{sg.c.x:.0f} {sg.c.y:.0f} {sg.end_point.x:.0f} {sg.end_point.y:.0f}')
            else: seg.append(f'C{sg.c1.x:.0f} {sg.c1.y:.0f} {sg.c2.x:.0f} {sg.c2.y:.0f} {sg.end_point.x:.0f} {sg.end_point.y:.0f}')
        d.append(''.join(seg)+'Z')
    out[f]={'w':a.width,'h':a.height,'d':''.join(d)}
    print(f,a.size,len(out[f]['d']),len(pl))
json.dump(out,open(sys.argv[1] if len(sys.argv)>1 else 'icons.json','w'))
