# planche des mains : chaque prise agrandie, pour verifier pouce et poignee (python3 mains.py sortie.jpg ids... ; lit fr/)
import sys;from vid2 import proj,CAM,EXO;import lot1,lot2,lot3,lot4,lot5,lot6
from PIL import Image,ImageDraw
ids=sys.argv[2:];w=190;c=10;S=Image.new('RGB',(c*w,-(-len(ids)//c)*w));d=ImageDraw.Draw(S);ez=lambda t:t*t*(3-2*t)
for k,n in enumerate(ids):
    im=Image.open(f'fr/{n}_4_30.png').convert('RGB');f=im.width/720;J=EXO[n](ez(.5))[1]
    x,y=[float(v)*f for v in proj(CAM[n],J[1]['gr'])][:2];r=48*f
    S.paste(im.crop((int(x-r),int(y-r),int(x+r),int(y+r))).resize((w,w),3),(k%c*w,k//c*w));d.text((k%c*w+4,k//c*w+3),n,fill='yellow')
S.save(sys.argv[1],quality=88)
