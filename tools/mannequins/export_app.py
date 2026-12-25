"""Exporte les poses calculees vers l'application : film WebP transparent (31 poses) + image fixe (fixes/), planches de 4 images fixes, et src/sport/plumeMap.ts.
usage : [SEXE=f] python3 export_app.py <depot> id[:source] ..."""
import sys,os,glob,numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
REPO=sys.argv[1]
def pose(n,sx,i):
    a=np.asarray(Image.open(f'fg/{n}_{sx}_{i:02d}.png')).astype('f4')/255;c,al=a[...,:3],a[...,3]
    al=np.where((c.max(-1)<.004)&(al<.5),0,al)   # ombre au sol retiree : elle triple le poids
    al=np.round(al*15)/15;al[al<.08]=0;rgb=np.where(al[...,None]>0,c/np.maximum(a[...,3:],.02),0).clip(0,1)
    return Image.fromarray((np.dstack([rgb,al])*255+.5).astype('u1'),'RGBA')
def one(x):
    id,src,sx=x;G=[pose(src,sx,i) for i in range(0,61,2)];b=np.array([g.getbbox() for g in G]);x0,y0=b[:,:2].min(0);x1,y1=b[:,2:].max(0)
    # cadrage serre commun a toutes les poses, carre, marge 3 %
    s=min(480,int(max(x1-x0,y1-y0)*1.06));cx,cy=(x0+x1)/2,(y0+y1)/2;L=int(round(min(max(cx-s/2,0),480-s)));T=int(round(min(max(cy-s/2,0),480-s)))
    G=[g.crop((L,T,L+s,T+s)) for g in G];o=f'{REPO}/assets/plume/{id}-{sx}'
    G[0].save(o+'.webp',save_all=True,append_images=G[1:],duration=33,loop=0,quality=52,alpha_quality=90,method=6)
    G[13].resize((min(s,330),)*2,Image.LANCZOS).save(f'{REPO}/tools/mannequins/fixes/{id}-{sx}.webp',quality=78,method=6);return id,s,os.path.getsize(o+'.webp')//1024
CELL,PAD=330,2
def planches():
    """Quatre images fixes par fichier : une mise a jour Expo est limitee a 2 000 fichiers, Android et iOS ensemble."""
    K=sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{REPO}/tools/mannequins/fixes/*.webp'));P=f'{REPO}/assets/plume/planche-'
    for f in glob.glob(P+'*.webp'):os.remove(f)
    C=CELL+2*PAD;rows=[];req=[]
    for sx in 'hf':
        L=[k for k in K if k[-1]==sx]
        for a in range(0,len(L),4):
            S=Image.new('RGBA',(2*C,2*C));n=f'{sx}{a//4+1:02d}';req.append(n)
            for j,k in enumerate(L[a:a+4]):
                S.paste(Image.open(f'{REPO}/tools/mannequins/fixes/{k}.webp').convert('RGBA').resize((CELL,CELL),Image.LANCZOS),(j%2*C+PAD,j//2*C+PAD))
                rows.append(f"  '{k[:-2]}|{sx}': {{ film: require('../../assets/plume/{k}.webp'), sheet: {n}, cell: {j} }},\n")
            S.save(f'{P}{n}.webp',quality=82,method=6)
    with open(f'{REPO}/src/sport/plumeMap.ts','w') as f:
        f.write("// Généré par tools/mannequins/export_app.py, ne pas modifier à la main.\n/** Film (31 poses, du départ à la contraction) et image fixe d'un mannequin à la plume, rangée par quatre sur une planche (case 0 à 3). Clé : \"<id d'exercice>|h\" ou \"|f\". */\nexport interface PlumeAnim { film: number; sheet: number; cell: number }\n")
        f.write(f"/** Côté d'une image et marge autour d'elle, en pixels de la planche. */\nexport const CELL = {CELL}, PAD = {PAD};\n\n")
        for n in req:f.write(f"const {n}: number = require('../../assets/plume/planche-{n}.webp');\n")
        f.write("\nexport const PLUME: Record<string, PlumeAnim> = {\n"+''.join(rows)+"};\n")
if __name__=='__main__':
    J=[(a.split(':')[0],a.split(':')[-1],os.environ.get('SEXE','h')) for a in sys.argv[2:]]
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one,J):print(*r)
    planches()
