# planches de relecture : depart, milieu, contraction (python3 pf.py dossier sexe ids...)
import sys;from PIL import Image,ImageDraw;import numpy as np
D,k=sys.argv[1:3];ids=sys.argv[3:];w=165;K={'h':'4','f':'f'}[k]
for p in range(0,len(ids),40):
    L=ids[p:p+40];S=Image.new('RGB',(12*w,-(-len(L)//4)*w));d=ImageDraw.Draw(S)
    for i,n in enumerate(L):
        I=[Image.open(f'{D}/fr/{n}_{K}_{q:02d}.png').convert('RGB') for q in(0,30,60)];A=np.max([np.asarray(x.convert('L')).astype(int) for x in I],0);W=A.shape[0]
        ys,xs=np.where(A>95);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max();s=int(max(x1-x0,y1-y0)*1.05);cx,cy=(x0+x1)//2,(y0+y1)//2
        for j,x in enumerate(I):S.paste(x.crop((cx-s//2,cy-s//2,cx-s//2+s,cy-s//2+s)).resize((w,w),3),((i%4*3+j)*w,i//4*w))
        d.text((i%4*3*w+3,i//4*w+2),n,fill='yellow')
    S.save(f'{D}/rev/p{p//40}.jpg',quality=86);print(S.size)
