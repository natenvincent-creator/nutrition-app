# style retenu : mat, corps en degrade de noir, traits blancs a la plume, muscle au travail violet
from style import *
def ds(a,k):return a.reshape(a.shape[0]//k,k,a.shape[1]//k,k,*a.shape[2:]).mean((1,3))
LUT=np.zeros((256,3),'f4')
def _s(d):
    for k,h in d.items():LUT[IDS[k]]=C(h)
for i in range(40):LUT[i]=C('6E6A80')
_s(dict(brassiere='1C1A26',bonnet='1C1A26',cheveux='4A4659',elastique='B9B5CC',peau='625E74',main='77738A',tete='6E6A80',cou='625E74',short='1C1A26',chaussure='25222F',semelle='8F8AA0',acier='D3D6E0',caoutchouc='3B3A46',accent='7A45E6',coussin='2C2740',cadre='4A4857',cable='C9CAD4',pile='34323D'))
VIO,HOT,INK=C('8B4DFF'),C('C6A2FF'),C('F4F1FF')
def render(g,q,act,fl,e,ctr,out=720,fg=0):
    H,W=g.shape[:2];id=g[...,3].astype(int)-1;n=g[...,:3];ao=np.floor(g[...,4]/10)/100
    body=(id>=0)&(id<100);gear=id>=100;on=id>=0
    a=np.zeros((H,W),'f4')
    act=dict(act,bonnet=.8*act.get('pec',0))   # le pectoral se voit a travers la brassiere, comme le fessier a travers le short
    for k,v in act.items():a[id==IDS[k]]=v
    am=np.where(body,blur(a,H/480),0)[...,None]
    kd=np.clip(n@N(A(-.5,.78,.5)),0,1);hl=n[...,1]*.5+.5;fr=np.clip(1-n[...,2],0,1);sp=np.clip(n@N(A(-.35,.65,.9)),0,1)
    ok,X,Zz,sh=fl;ok,sh=up(ok*1.,H,W),up(sh,H,W);r=up(np.sqrt((X-ctr[0])**2+(Zz-ctr[1])**2),H,W)
    yy=np.linspace(0,1,H)[:,None];xx=np.linspace(-1,1,W)[None]
    v=np.clip(1-((xx*.85)**2+(yy*1.7-.80)**2),0,1);v=v*v*(3-2*v)
    img=C('100E19')+v[...,None]*(C('30294C')-C('100E19'))*.85+(np.clip(1.1-r/125,0,1)*ok)[...,None]*C('2E2650')*.45
    img=img*(1-.8*sh*ok)[...,None]
    li=(.10+.95*kd**1.3+.16*hl)*(.2+.8*ao**1.4)
    fall=1.0-.45*np.clip((yy-.35)/.65,0,1)   # degrade vers le noir
    col=LUT[id]*li[...,None]*np.where(body,fall,1.0)[...,None]+(sp**26*np.where(gear,.22,.07))[...,None]
    ac=VIO*(.42+.10*e+.95*(kd*(.35+.65*ao)))[...,None]*(.80+.35*e)+HOT*(sp**12*.38*(.35+.65*e))[...,None];ac/=np.maximum(1,ac.max(-1,keepdims=True))
    col=col*(1-am)+ac*am
    img=np.where(on[...,None],col,img)
    # halo discret puis traits
    img+=blurq(a*body*(.2+.6*e),H/40)[...,None]*VIO*.45
    l1,l2,l3=q[...,0:1],q[...,1:2],q[...,2:3]
    img=img*(1-l3*.8)+C('B9B8C8')*l3*.8
    ink2=C('E4DEFF')*(1-am)+C('F3EAFF')*am;img=img*(1-l2*.85)+ink2*l2*.85
    img=img*(1-l1*.97)+INK*l1*.97
    if fg:
        # couleur premultipliee sur noir + couverture ; ombre au sol legere
        c=np.where(on[...,None],col,0);al=np.maximum(on*1.,.42*np.clip(sh*ok,0,1)*(~on))[...,None]
        for l,k,ink in((l3,.8,C('B9B8C8')),(l2,.85,ink2),(l1,.97,INK)):c=c*(1-l*k)+ink*l*k;al=al*(1-l*k)+l*k
        c=np.clip(ds(np.concatenate([np.minimum(c,al),al],-1),H//fg),0,1);im2=Image.fromarray((c*255+.5).astype('u1'),'RGBA')
    im=(np.clip(ds(img,H//out),0,1)*255+.5).astype('u1');im=Image.fromarray(im);return (im,im2) if fg else im
