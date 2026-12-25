import numpy as np
from PIL import Image,ImageFilter,ImageDraw
from body import N,A,IDS
inv={v:k for k,v in IDS.items()}
def blur(a,r):return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r)),'f4')/255
def dil(m,n):return np.asarray(Image.fromarray(m.astype('u1')*255).filter(ImageFilter.MaxFilter(n)))>0
def blurq(a,r):
    h,w=a.shape;q=Image.fromarray((np.clip(a,0,1)*255).astype('u1')).resize((w//4,h//4),Image.BOX).filter(ImageFilter.GaussianBlur(r/4));return np.asarray(q.resize((w,h),Image.BILINEAR),'f4')/255
C=lambda h:np.array([int(h[i:i+2],16)/255 for i in(0,2,4)],'f4')
def floor(c,H,W,prims):
    h,w=H//4,W//4;e=np.array(c[:3]);R=np.array(c[3:6]);U=np.array(c[6:9]);D=np.array(c[9:12]);f=c[12]
    x=(2*(np.arange(w)+.5)-w)/h*f;y=(h-2*(np.arange(h)+.5))/h*f
    d=D+x[None,:,None]*R+y[:,None,None]*U;t=-e[1]/np.minimum(d[...,1],-1e-4);X=e[0]+t*d[...,0];Zz=e[2]+t*d[...,2];ok=d[...,1]<-1e-3
    sh=np.zeros((h,w))
    for p in prims:
        a,b=np.array(p[3:6]),np.array(p[6:9])
        if p[0]==2:pts=[(np.array(p[3:6])+A(1,0,0)*p[17]*k,max(min(p[17],p[19]),4)) for k in(-.8,-.4,0,.4,.8)];
        else:pts=[(a+(b-a)*k,max(p[9],3)+p[10]) for k in(0,.5,1)]
        for q,r in pts:
            hgt=max(q[1],0);s=r+3+hgt*.22;sh=np.maximum(sh,np.minimum(1,(r/s))**1.5*np.exp(-((X-q[0])**2+(Zz-q[2])**2)/(2*s*s)))
    return ok,X,Zz,sh
def up(a,H,W):return np.asarray(Image.fromarray(a.astype('f4')).resize((W,H),Image.BILINEAR))
def render(g,st,act,fl,e,ctr):
    H,W=g.shape[:2];id=g[...,3].astype(int)-1;id[id<-1]=-1;n=g[...,:3];ao=np.floor(g[...,4]/10)/100;gap=g[...,4]%10;dep=np.where(id<0,1e4,g[...,5])
    body=(id>=0)&(id<100);gear=id>=100
    # contours
    sil=np.zeros((H,W),bool);idl=np.zeros((H,W),bool)
    for ax in(0,1):
        d2=np.roll(dep,-1,ax);i2=np.roll(id,-1,ax);j=np.abs(dep-d2)>3.0;sil|=j;m=(i2!=id)&~j;idl|=m&((id<100)|gear)
    ns=np.zeros((H,W))
    for ax in(0,1):ns=np.maximum(ns,1-np.sum(n*np.roll(n,-2,ax),-1))
    crease=(ns>.16)&(id>=0)&~sil
    a=np.zeros((H,W),'f4')
    for k,v in act.items():a[id==IDS[k]]=v
    a=np.where(body,a,0);amb=blur(a,3)*body
    L=N(A(-.45,.75,.55));k=n@L;kd=np.clip(k,0,1);fres=np.clip(1-n[...,2],0,1);rim=np.clip(n@N(A(.85,.25,-.35)),0,1)
    ok,X,Zz,sh=fl;ok,sh=up(ok*1.,H,W),up(sh,H,W);r=up(np.sqrt((X-ctr[0])**2+(Zz-ctr[1])**2),H,W)
    yy=np.linspace(0,1,H)[:,None];xx=np.linspace(-1,1,W)[None]
    PAL={1:('EDEBF6','8C86A8','3A3560'),2:None,3:None}
    lut=np.zeros((256,3),'f4')
    def setc(d):
        for kk,h in d.items():lut[IDS[kk]]=C(h)
    vio=C('8B4DFF');hot=C('C9A6FF')
    if st==1: # planche : aplats nets, encre
        bg=C('17142A')*(1-.55*yy[...,None])+C('0B0A10')*(.55*yy[...,None]);disc=np.clip(1.15-r/115,0,1)**.8*ok;img=np.broadcast_to(bg,(H,W,3)).copy();img+=disc[...,None]*C('2A2350')*.55;img*=(1-.75*sh*ok)[...,None]
        for i in range(24):lut[i]=C('B9B4CF')
        setc(dict(peau='A29CBD',main='C6C1DA',tete='C6C1DA',cou='ADA7C6',short='2E2752',chaussure='3C3466',semelle='CFCBE0',acier='DDE1EA',caoutchouc='34323F',accent='8B4DFF',coussin='4A3F78',cadre='727089',cable='F2F0FA',pile='4B495C'))
        base=lut[id];t=np.where(k*(.45+.55*ao)>.42,1.,np.where(k*(.5+.5*ao)>.08,.74,.5));t=blur(t,1.0);t=t*(.75+.25*ao)
        hi=(k>.93)&gear
        col=base*t[...,None];col=np.where(hi[...,None],col*1.15,col)
        ac=(vio*(.62+.5*t[...,None])+(C('E3CCFF')-vio)*np.clip((t[...,None]-.86)*4,0,1)*.45*(.4+.6*e));col=col*(1-a[...,None])+ac*a[...,None]
        img=np.where((id>=0)[...,None],col,img)
        ink=C('16122B');ln=blur((dil(idl|(crease&gear),3))*1.,.8)*.85;img=img*(1-ln[...,None])+ink*ln[...,None]
        s=blur(dil(sil,3)*1.,.8);img=img*(1-s[...,None])+ink*s[...,None]
        out=dil(id>=0,5)&(id<0);o=blur(out*1.,.7);img=img*(1-o[...,None])+C('F1EEFF')*.9*o[...,None]
        gl=blurq(a*(.35+.65*e),26);img+=gl[...,None]*vio*.55
    elif st==2: # matiere mate, sculptee
        bg=C('221B3D')*np.clip(1-((xx*.9)**2+(yy*1.6-.75)**2),0,1)[...,None]+C('0C0A14');disc=np.clip(1.1-r/120,0,1)*ok;img=bg+disc[...,None]*C('2B2348')*.5;img=img*(1-.85*sh*ok)[...,None]
        for i in range(24):lut[i]=C('6F6A86')
        setc(dict(peau='625D78',main='7D7895',tete='7D7895',cou='69647F',short='1B1828',chaussure='23202F',semelle='B9B5CC',acier='C9CDD8',caoutchouc='1E1D25',accent='8B4DFF',coussin='352D55',cadre='4B495A',cable='D8D8E2',pile='34323F'))
        base=lut[id];hl=(n[...,1]*.5+.5);sp=np.clip(n@N(A(-.35,.6,.95)),0,1)
        li=(.22+.95*kd+.28*hl)*(.25+.75*ao**1.3);col=base*li[...,None]*1.25+(sp**22*.16*np.where(gear,1.6,1))[...,None]
        am=amb[...,None];ac=vio*(.35+.95*li[...,None])*(.75+.45*e)+hot*(sp**9*.35*(.4+.6*e))[...,None];ac=ac/np.maximum(1,ac.max(-1,keepdims=True));col=col*(1-am)+ac*am
        col+=(rim*fres**1.6*1.25)[...,None]*C('A78BFF')
        ln=blur(dil(idl&body,3)*1.,1.4)*.42;col*=(1-ln)[...,None]
        img=np.where((id>=0)[...,None],col,img);s=blur(dil(sil,3)*1.,1.2)*.35;img*=(1-s*(id>=0))[...,None]
        gl=blurq(amb*(.3+.7*e),34);img+=gl[...,None]*vio*.7
    else: # trait lumineux
        bg=C('0A0912');disc=np.exp(-((r-95)/1.1)**2)*ok*.35+np.clip(1-r/95,0,1)*ok*.10;img=np.broadcast_to(bg,(H,W,3)).copy();img+=disc[...,None]*C('6E55D8')
        f=np.clip(fres,0,1);col=C('15112B')+(f**2.2*.55)[...,None]*C('5B43C4')+(kd*.10*ao)[...,None]*C('8C7BE0')
        col=np.where(gear[...,None],C('14141C')+(kd*.22*ao+f**2*.25)[...,None]*C('AEB6CC'),col);col=np.where((id==102)[...,None],vio,col);col=np.where((id==107)[...,None],C('B9B0E8'),col)
        am=a[...,None];col=col*(1-am)+(vio*(.5+.7*kd[...,None])+C('F3E9FF')*(kd**2*.55*e)[...,None])*am
        img=np.where((id>=0)[...,None],col,img)
        l1=blur((idl&body)*1.,.7)*1.0;l2=blur(((crease|idl)&gear)*1.,.7)*1.0;s=blur(dil(sil,3)*1.,.8)
        near=np.minimum(id,np.where(id<0,999,id));gs=np.where(dil(gear,3)&~dil(body,3),1.,0)
        img+=l1[...,None]*C('A592FF')*1.0+l2[...,None]*C('9AA3BD')*.9
        sc=C('D9D0FF')*(1-gs[...,None])+C('C5CCDC')*gs[...,None];img=img*(1-s[...,None])+sc*s[...,None]
        gl=blurq(s*.5*(1-gs)+a*(.4+.6*e),16);img+=gl[...,None]*C('6B45F0')*.6
    im=Image.fromarray((np.clip(img,0,1)*255).astype('u1')).resize((720,720),Image.LANCZOS)
    return im
