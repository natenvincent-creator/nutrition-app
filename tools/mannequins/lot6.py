# lot 6 : jambes, abdos, avant-bras et gestes avec rotation du buste
import exos,lot1,lot2,lot3,lot4,lot5,inspect
from lot5 import *
from lot5 import _p,_a
import body as _B
INV={v:k for k,v in _B.IDS.items()}
BRAS=[_B.IDS[k] for k in('biceps','brach','triceps','triceps_l','avbras','main')];JAMBE=[_B.IDS[k] for k in('quad','quad_l','quad_m','isch','isch_m','add','mollet','mollet_l','tibia','chaussure','semelle','fess')]
def Rm(ax,deg):
    ax=N(ax);t=np.radians(deg);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def seg(p,a,b):t=np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1);return np.linalg.norm(p-a-(b-a)*t)
def tourne(S,J,P,up,ax,deg,lo=2,hi=30):
    """tourne le buste (bras et tete compris) autour de ax passant par P ; le bassin et les jambes restent fixes"""
    def w(h):t=np.clip((h-lo)/(hi-lo),0,1);return t*t*(3-2*t)
    C0=P+up*8
    def T(p,k):R=Rm(ax,deg*k);return C0+R@(p-C0)
    near=lambda p,ks:min(seg(p,J[s][a],J[s][b]) for s in(1,-1) for a,b in ks)
    for q in S.p:
        if q[0]!=0 and q[1]!=_B.IDS['semelle']:continue
        a,b=np.array(q[3:6]),np.array(q[6:9])
        if q[0]==2 or q[1] in JAMBE:continue
        m=(a+b)/2;bras=q[1] in BRAS or(q[1]==0 and near(m,[('sh','el'),('el','w')])<3.5)
        if q[1]==0 and not bras and near(m,[('hip','kn'),('kn','an')])<3.5 :continue
        ka=1 if bras else w((a-P)@up);kb=1 if bras else w((b-P)@up);km=(ka+kb)/2;Rk=Rm(ax,deg*km)
        q[3:6]=T(a,ka);q[6:9]=T(b,kb);q[13:16]=Rk@np.array(q[13:16]);q[17:20]=Rk@np.array(q[17:20])
    R=Rm(ax,deg)
    for s in(1,-1):
        for k in('sh','el','w','gr'):J[s][k]=C0+R@(J[s][k]-C0)
    return lambda p:C0+R@(p-C0),lambda v:R@v
def poignet(S,J,s,ax,deg,garde=None):
    """plie le poignet : tourne la main autour de w"""
    w=J[s]['w'];R=Rm(ax,deg)
    for q in S.p:
        if q[0]==0 and q[1]==_B.IDS['main'] and (q[5]-0)*s>0:
            for i in(3,6):q[i:i+3]=w+R@(np.array(q[i:i+3])-w)
            for i in(13,17):q[i:i+3]=R@np.array(q[i:i+3])
    J[s]['gr']=w+R@(J[s]['gr']-w);return R
def un_cote(f,ids):
    """seule la jambe qui travaille (z > 0) s'allume"""
    ids=[_B.IDS[k] for k in ids]
    def g(e):
        S,J=f(e)
        for q in S.p:
            if q[0]==0 and q[1] in ids and q[5]+q[8]<0:q[1]=_B.IDS['tibia']
        return S,J
    return g
_IS=('isch','isch_m');_MO=('mollet','mollet_l');_QU=('quad','quad_l','quad_m')
# ---- jambes
def lunge_side(e):
    S=Scene();q=sm(.3,.97,e);t=1-e;P=A(lerp(-17,0,sm(.05,.95,e)),lerp(58,91.4,1-t**1.35),lerp(26,-28,sm(.1,1,e)));cp=lerp(24,1,e);T=torso(P,cp*.7,cp);g=T(19,27)
    f1=A(0,7.7+8*np.sin(np.pi*q),lerp(42,-19,q))
    J=body(S,P,cp*.7,cp,cp*.3,{s:(g+Z*(P[2]*0+s*3.2),N(cf_y(cp)),N(-Z*s),N(A(.1,-1,s*.6))) for s in(1,-1)},{1:(f1,N(X+Z*.25),N(X+Z*.28)),-1:(A(0,7.7,-37),N(X-Z*.1),N(X-Z*.05))},dict(quad=e,fess=.7+.3*e),sh=(0,0));c_=g-Y*9;S.cy(c_-Y*7,c_+Y*7,1.5,'acier')
    for s in(1,-1):S.cy(c_+Y*s*6,c_+Y*s*12.5,7.6,'caoutchouc',.8);S.cy(c_+Y*s*12.4,c_+Y*s*13,3,'acier',.2)
    return S,J
cf_y=lambda cp:X
def jump_squat(e):
    S=Scene();e1=np.clip(e/.62,0,1);air=np.clip((e-.62)/.38,0,1);t=1-sm(0,1,e1);up=26*np.sin(air*np.pi/2);P=A(lerp(0,-20,t**.9),lerp(92.0,52,t)+up,0);c=lerp(0,36,t);h={};f=np.radians(lerp(-22,40,t))
    for s in(1,-1):p=shoulder(P,c*.8,c,(0,0),s);a=np.radians(lerp(-24,46,t));r=N(X*np.sin(a)-Y*np.cos(a)+Z*s*.22);d_=r;h[s]=(p+r*57,N(np.cross(r,Z*s)*s),-Z*s,N(-X+Z*s*.3))
    g=lerp(0,38,sm(0,.5,air));ff=D2(-g)
    J=body(S,P,c*.8,c,c*.3,h,both(lambda s:(A(-3*sm(0,.5,air),7.7+up*1.0-0+ (0 if air<=0 else .0),s*14),N(ff+Z*s*.25*np.cos(np.radians(g))),N(A(1,.1,s*.4)),-D2(90-g))),dict(quad=e1,fess=.7+.3*e1),sh=(0,0));return S,J
def _solve(f,cible,lo=45,hi=92):
    for _ in range(24):
        y=(lo+hi)/2;lo,hi=(y,hi) if f(y)<cible else (lo,y)
    return y
def trapbar(e):
    S=Scene();z=29;dz=lambda p:np.sqrt(D0**2-(z-p[2])**2-1);th=lerp(43,0,sm(.22,1,e));sx=lerp(2,0,e);pp=lambda y,th,sx:shoulder(A(0,y,0),th*.93,th,(0,-1.5),1)
    y=lerp(_solve(lambda y:pp(y,43,2)[1]-dz(pp(y,43,2)),23.5),91.8,1-(1-e)**2.1);p=pp(y,th,sx);P=A(sx+4-p[0],y,0);p=shoulder(P,th*.93,th,(0,-1.5),1);b=A(4,p[1]-dz(p),0)
    J=body(S,P,th*.93,th,th*.6,both(lambda s:(b+Z*s*z,X,-Z*s,N(A(-1,0,s*.2)))),DEB(0,12),dict(quad=e,fess=.5+.5*e,isch=e),sh=(0,-1.5))
    for s in(1,-1):
        S.cy(b+Z*s*z-X*7,b+Z*s*z+X*7,1.6,'caoutchouc')
        for k in(1,-1):S.cy(b+Z*s*z+X*k*7,b+Z*s*z+X*k*20,1.5,'acier');S.cy(b+Z*s*z+X*k*20,b+Z*s*13+X*k*36,1.5,'acier');S.cy(b+Z*s*z+X*k*20,b+Z*s*44,1.5,'acier')
        S.cy(b+Z*s*43,b+Z*s*72,2.4,'acier');disque(S,b+Z*s*52,Z,21,3);S.cy(b+Z*s*55.5,b+Z*s*60,15,'caoutchouc',1)
    for k in(1,-1):S.cy(b-Z*13+X*k*36,b+Z*13+X*k*36,1.5,'acier')
    return S,J
def curl_stand(e):
    S=Scene();P=A(0,92.0,0);cp=14;f=lerp(-93,-196,e);d=D2(f);n=D2(f+90);hp=P+Z*9;kn=P+Z*9-Y*42.9+X*2;p=shoulder(P,8,cp,(1,0),1)
    J=body(S,P,8,cp,6,both(lambda s:(A(p[0]+37,p[1]-26,s*15),Y,-Z*s,N(A(-.5,-1,s*.5)))),{1:(kn+d*(LS-.05),n,X,d),-1:(A(1,7.7,-9),X,X)},dict(isch=e),sh=(1,0));x=p[0]+37
    for s in(1,-1):S.cy(A(x,p[1]-34,s*15),A(x,p[1]-18,s*15),1.6,'caoutchouc');S.cy(A(x,p[1]-33,s*15),A(x+12,p[1]-33,0),1.4,'cadre')
    S.bx(A(x+13,p[1]/2,0),(3.5,p[1]/2+6,5),'cadre',rd=1);S.bx(A(13,60,4),(3,7,18),'coussin',rd=1.8);S.bx(A((13+x+13)/2+1,60,0),((x)/2,2.4,3),'cadre',rd=.8);r=kn+d*35-n*9.2;S.cy(r-Z*7,r+Z*9,4.6,'coussin',1.2);q=kn+Z*16;S.cy(q-Z*3,q+Z*3,5.5,'acier',.5);S.cy(q,r+Z*16,2.1,'cadre');S.cy(r+Z*16,r+Z*8,1.4,'acier');S.cy(q+Z*1,A(x+10,kn[1],20),2,'cadre');S.cy(A(x+10,kn[1],20),A(x+12,kn[1],0),2,'cadre')
    S.bx(A(26,1.4,0),(44,1.4,20),'cadre',rd=.8);pile(S,x+34,140,lerp(0,26,e));return S,J
hip_uni=v5(lot2.hip_thrust,'hipthrust-uni',("(bar+Z*s*29,Z,-f,N(A(-.6,-.5,s*.9)))","(bar+u*9+Z*s*10.5,f if 0 else u,-Z*s,N(A(-.6,-.5,s*.9)))"),("both(lambda s:(A(30,7.7,s*14),N(A(1,0,s*.25)),N(A(.1,1,s*.18))))","{1:(A(30,7.7,11),N(A(1,0,.2)),N(A(.1,1,.15))),-1:(P+D2(lerp(38,14,e))*81-Z*10,D2(lerp(38,14,e)+80),N(Y+X*.2),D2(lerp(38,14,e)))}"),("barbell(S,bar,r=14);S.cy(bar-Z*14,bar+Z*14,3.6,'coussin',1)","disque(S,bar+u*9+f*1.5,f,11.5,2)"))
def kick_mach(e):
    S=Scene();P=A(0,92.0,0);cp=lerp(26,30,e);pp=lerp(18,24,e);sh=(1,0);p=shoulder(P,pp,cp,sh,1);f=lerp(-62,-124,e);d=D2(f);R=lerp(66,84.2,sm(0,.8,e));an=P+d*R;ff=D2(f+90);gx=p[0]+34;gy=p[1]-26
    J=body(S,P,pp,cp,14,both(lambda s:(A(gx,gy,s*17),Y,-Z*s,N(A(-.4,-1,s*.5)))),{1:(an+Z*9,N(ff+d*-.0),X,d),-1:(A(1,7.7,-9),X,X)},dict(fess1=1.,fess=.95+.6*e,isch=e*.6),sh=sh);k=J[1]['an'];o=A(8,P[1]-8,28);pl=k+d*9.6+ff*5
    S.bx(pl,(12,1.4,7),'semelle',ff,-d,.5);S.cy(pl+Z*6+d*1,pl+Z*19+d*1,1.8,'cadre');S.cy(pl+Z*19+d*1,o-Z*9,2.4,'cadre');S.cy(o-Z*13,o+Z*2,4.5,'acier',.5);S.bx(A(o[0],o[1]/2,30),(3,o[1]/2+4,3),'cadre',rd=1);S.bx(A(30,2,30),(36,2,3.5),'cadre',rd=1)
    for s in(1,-1):S.cy(A(gx,gy-8,s*17),A(gx,gy+8,s*17),1.6,'caoutchouc');S.cy(A(gx,gy-7,s*17),A(gx+12,gy-7,s*5),1.4,'cadre')
    c=torso(P,pp,cp)(16,17);S.bx(c,(3,10,12),'coussin',*rot(cp),1.8);S.cy(c+X*4,A(gx+13,c[1]-6,0),2.2,'cadre');S.bx(A(gx+14,gy/2,0),(3.5,gy/2+4,5),'cadre',rd=1);S.bx(A(gx-10,1.4,0),(28,1.4,18),'cadre',rd=.8);S.cy(A(gx+14,20,0),A(o[0]+20,3,30),2,'cadre');pile(S,gx+34,150,lerp(0,26,e));return S,J
def mollet(e,kind):
    """kind : uni, db, smith"""
    S=Scene();h0=14;a=lerp(20,-36,e);ff=D2(a);dn=-D2(a+90);ball=A(11,h0,0);an=ball-ff*10.5-dn*7.4;P=A(an[0]*.6-1,an[1]+84.6,0);sh=(-1.5,.8) if kind=='smith' else (0,-1);ft={s:(an+Z*s*9,ff,X,dn) for s in(1,-1)};T=torso(P,0,0)
    if kind=='uni':ft[-1]=(A(P[0]-27,an[1]+25,-8),D2(-58),N(X-Y*.2),D2(-148))
    if kind=='smith':bar=T(-10.6,39.6);h=both(lambda s:(bar+Z*s*36,Z,N(A(1,-.25,0)),N(A(-.75,-1,s*.1))))
    elif kind=='db':h={s:REPOS(P,0,0,sh,s) for s in(1,-1)}
    else:h={1:REPOS(P,0,0,sh,1),-1:(A(38,118,-20),Y,Z,N(A(-.3,-1,-.5)))}
    J=body(S,P,0,0,2,h,ft,dict(),sh=sh);S.bx(A(22,h0/2-.6,0),(14,h0/2-.6,24),'semelle',rd=.8)
    if kind=='smith':barbell(S,bar,r=17.5);rails(S,bar[0],bar[1])
    elif kind=='db':halteres(S,J,lambda s:X)
    else:dumbbell(S,J[1]['gr'],X);S.bx(A(38,75,-20),(2,75,2),'cadre',rd=.8);S.bx(A(38,1.6,-20),(16,1.6,12),'cadre',rd=1)
    return S,J
def pull_through(e):
    S=Scene();t=1-e;th=lerp(1,66,t);P=A(lerp(0,-25,t),lerp(91.2,83,t**1.3),0);sh=(lerp(0,.5,t),-1);p=shoulder(P,th*.93,th,sh,1);f=lerp(-81,-112,t);z=4.5;g=xy(p)+D2(f)*np.sqrt(60.5**2-(p[2]-z)**2);ax=D2(f+90);pu=A(-96,22,0)
    J=body(S,P,th*.93,th,th*.55,both(lambda s:(g+Z*s*z,ax,-Z*s,N(A(-.5,0,s*1)))),both(lambda s:(A(0,7.7,s*19),N(A(1,0,s*.3)),N(A(1,.1,s*.4)))),dict(fess1=1.,fess=.6+.6*e,isch=e),sh=sh);q=N(pu-g);r=g+q*13;corde(S,J,r,lambda s:-ax);S.cy(r,pu,.55,'cable');poulie(S,pu+A(-4,-5,0));S.bx(A(-106,16,0),(12,3,4),'cadre');pile(S,-122,205,np.linalg.norm(pu-g)-PT0);return S,J
PT0=0
def good_morning(e):
    S=Scene();t=1-e;th=lerp(2,64,t);P=A(lerp(0,-25,t),lerp(91.2,85.0,t**1.3),0);bar=torso(P,th*.93,th)(-10.6,39.6);cf,cu=rot(th)
    J=body(S,P,th*.93,th,th*.8,both(lambda s:(bar+Z*s*36,Z,N(cf-cu*.25),N(-cf*.75-cu+Z*s*.1))),DEB(0,11),dict(isch=e,fess=.5+.5*e),sh=(-1.5,.8));barbell(S,bar,r=17.5);return S,J
def rack_pull(e):
    th=lerp(40,0,sm(.05,1,e));x=lerp(11,0,sm(.05,1,e));f=lambda y,th:shoulder(A(0,y,0),th*.93,th,(0,-1.5),1);y0=_solve(lambda y:f(y,40)[1]-61.6,50);y=lerp(y0,92.0,1-(1-e)**1.8);P=A(0,y,0);P[0]=x-f(y,th)[0]
    S,J,b=hinge(P,th,24,lerp(14,12.6,e),DEB(0,11),dict(fess=.5+.5*e,isch=e),th*.6,r=20.5)
    for s in(1,-1):S.bx(A(20,46.4,s*41),(26,2,2.4),'cadre',rd=.8);S.bx(A(44,60,s*41),(3,60,3),'cadre',rd=1);S.bx(A(-4,60,s*41),(3,60,3),'cadre',rd=1) if 0 else S.bx(A(-3,22,s*41),(2.6,22,2.6),'cadre',rd=1);S.bx(A(20,2,s*41),(28,2,3.4),'cadre',rd=1)
    S.bx(A(44,118,0),(3,3,41),'cadre',rd=1);return S,J
def sldl(e):
    t=1-e;th=lerp(1,79,t);P=A(lerp(0,-19,t),lerp(91.9,90.0,t**1.3),0);return hinge(P,th,23,lerp(12.6,11.0,t),DEB(0,9),dict(isch=e,fess=.5+.5*e),th*.75)[:2]
legpress_high=v5(lot2.leg_press,'legpress-high',("n*lerp(9,2,e)","n*lerp(19,14,e)"),("+n*6;S.bx(pl,","+n*8;S.bx(pl,"),("dict(quad=e,","dict(isch=e,quad=e*.6,"))
legpress_uni=v5(lot2.leg_press,'legpress-uni',("both(lambda s:(an+Z*s*12,N(n+Z*s*.18),N(n+Z*s*.3),v))","{1:(an+Z*11,N(n+Z*.18),N(n+Z*.3),v),-1:(A(42,7.7,-24),N(X-Z*.2),N(A(-.3,1,-.6)))}"))
def legpress_h(e):
    S=Scene();P=A(0,56,0);cp=-24;lam=lerp(44,83.2,e);an=P+A(lam,lerp(5,3,e),0)
    J=body(S,P,-18,cp,-8,both(lambda s:(A(4,51,s*25),X,N(-Y-Z*s*.3),N(A(-1,0,s*.35)))),both(lambda s:(an+Z*s*11,N(Y+Z*s*.15),N(Y+Z*s*.25),X)),dict(quad=e,fess=.6+.4*e),sh=(-.5,-1));siege(S,P,cp,L=33,w=16);x=an[0]+9;S.bx(A(x,an[1]+5,0),(1.6,21,25),'semelle',rd=.6);S.bx(A(x+4,an[1]+5,0),(2.4,18,20),'cadre',rd=.8);S.bx(A(x+6,24,0),(3,24,4),'cadre',rd=1);S.bx(A(x+6,13,0),(8,3.5,18),'cadre',rd=1)
    for s in(1,-1):S.cy(A(30,10,s*14),A(136,10,s*14),1.8,'acier');S.cy(A(-4,51,s*25),A(12,51,s*25),1.5,'caoutchouc');S.cy(A(-3,51,s*25),A(-3,42,s*15),1.2,'cadre')
    for x_ in(30,136):S.bx(A(x_,5,0),(3,5,20),'cadre',rd=1)
    S.bx(A(20,3,0),(16,2.2,3),'cadre');pile(S,154,150,lerp(0,30,e));return S,J
smith_lunge=v5(lot3.barbell_lunge,'smith-lunge',("cp=lerp(3,6,t);bar=","cp=lerp(3,4,t);P[0]-=torso(P,cp*.6,cp)(-10.6,39.6)[0]+9;bar="),("barbell(S,bar,r=17.5)","barbell(S,bar,r=17.5);rails(S,bar[0],bar[1])"))
def pendulum(e):
    S=Scene();o=A(-46,196,0);an=A(36,22,0);R=112;a=lerp(-60.5,-85.5,1-e) if 0 else 0
    cp=lerp(-14,-30,e);u=D2(90-cp);f=D2(-cp);lam=lerp(46,84.2,e);P=an+N(lerp(A(-20,42,0),A(-46,70.5,0),e))*lam;ff=D2(18)
    J=body(S,P,cp,cp,cp+8,both(lambda s:(P+u*41+f*10+Z*s*25,u,-Z*s,N(-u*1+Z*s*.5))),both(lambda s:(an+Z*s*13,N(ff+Z*s*.2),N(f+Z*s*.25),-D2(108))),dict(quad=e,fess=.7+.3*e),sh=(0,0));b=P-f*13.6;S.bx(b+u*24,(33,3.6,15),'coussin',u,f,2)
    for s in(1,-1):S.cy(P+u*51+Z*s*11-f*10,P+u*51+Z*s*11+f*9,4.6,'coussin',1.4);S.cy(P+u*35+f*10+Z*s*25,P+u*56+f*10+Z*s*25,1.6,'caoutchouc');S.cy(P+u*56+f*10+Z*s*25,P+u*56-f*18+Z*s*22,1.5,'cadre');m=b-f*6+u*46;S.cy(b-f*6+u*4+Z*s*18,m+Z*s*18,2.6,'cadre');S.cy(m+Z*s*18,A(-84,m[1]+18,s*18) if 0 else PV+Z*s*18,2.8,'cadre');S.bx(A(PV[0],PV[1]/2,s*26),(3.4,PV[1]/2+4,3.4),'cadre',rd=1);S.bx(A(-30,2,s*26),(70,2,4),'cadre',rd=1);k=lerp(m,PV,-.12);S.cy(k+Z*s*18,k+Z*s*42,2.2,'acier');disque(S,k+Z*s*32,Z,17,3.4)
    S.cy(PV-Z*30,PV+Z*30,4,'acier',.5);S.bx(an-D2(108)*9.4+ff*6,(24,1.6,26),'semelle',ff,D2(108),.6);S.bx(A(42,6,0),(4,6,20),'cadre',rd=1);return S,J
PV=A(-96,176,0)
def belt_squat(e):
    S=Scene();h=16;t=1-e;P=A(lerp(0,-19,t**.9),lerp(92.0,50,t)+h,0);c=lerp(2,20,t);p=shoulder(P,c*.8,c,(0,0),1);gy=lerp(112,96,t)+h*.6
    J=body(S,P,c*.8,c,c*.3,both(lambda s:(A(36,118,s*16),Z*s if 0 else Z,-Y+X*.3,N(A(-.4,-1,s*.5)))),both(lambda s:(A(0,7.7+h,s*19),N(A(1,0,s*.42)),N(A(1,.1,s*.5)))),dict(quad=e,fess=.7+.3*e),sh=(0,0));pf,pu=rot(c*.8);b=P+pu*6
    S.cy(b-pu*3.4,b+pu*3.4,15.2,'cuir' if 'cuir' in _B.IDS else 'caoutchouc',1);S.p[-1][0]=0;S.p[-1][3:]=[*(b-Z*3.5),*(b+Z*3.5),12.6,.2,12.6,1,*pf,.92,0,0,0,0,0,0,0];S.p[-1][2]=.3
    k=b+pf*13-pu*3;S.cy(b+pf*12.5-Z*6,k-Y*6,.8,'acier');S.cy(b+pf*12.5+Z*6,k-Y*6,.8,'acier');S.cy(k-Y*6,A(k[0],9,0),.6,'cable');S.cy(A(k[0]-1 if 0 else 0,8,-10),A(0,8,10),.1,'acier')
    for s in(1,-1):S.bx(A(4,h/2-.6,s*22),(24,h/2-.6,12),'semelle',rd=.8);S.cy(A(36,118,s*26),A(40,4,s*36),2,'cadre');S.bx(A(20,2,s*36),(42,2,3),'cadre',rd=1)
    S.cy(A(36,118,-26),A(36,118,26),1.6,'caoutchouc');S.bx(A(46,8,0),(3,3,36),'cadre',rd=1);S.cy(A(k[0],8,0),A(46,8,0),1.6,'cadre');pile(S,72,150,lerp(0,34,e));return S,J
def hack_rev(e):
    S=Scene();cp=28;u=D2(62);f=D2(-28);an=A(-42,24,0);lam=lerp(48,84.0,e);P=an+u*lam-f*lerp(15,1,e);Q=an+u*lam-f*1;cp2=lerp(40,28,e)
    J=body(S,P,cp2+6 if e<1 else cp2,cp2,cp2-6,both(lambda s:(shoulder(P,cp2+6 if e<1 else cp2,cp2,(0,0),s)+f*15+u*3+Z*s*7,u,-Z*s,N(-u*1+Z*s*.5))),both(lambda s:(an+Z*s*13,N(f+Z*s*.2),N(f+Z*s*.25),-u)),dict(fess1=1.,fess=.6+.6*e,quad=e),sh=(0,0));T=torso(P,cp2,cp2);cf,cu=rot(cp2);b=T(15.8,22);S.bx(b,(16,3.6,13),'coussin',cu,cf,2);m=b+cf*5
    for s in(1,-1):
        sp_=shoulder(P,cp2,cp2,(0,0),s);S.cy(sp_+cu*9.5-cf*8-Z*s*3,sp_+cu*9.5+cf*12-Z*s*3,4.4,'coussin',1.4);S.cy(sp_+cu*9.5+cf*11-Z*s*3,m+cu*8+Z*s*10,1.6,'cadre');g=J[s]['gr'];S.cy(g-u*6,g+u*6,1.6,'caoutchouc');S.cy(g+u*5,m+cu*10+Z*s*12,1.4,'cadre')
        r0=an+f*40-u*6+Z*s*22;S.cy(r0,r0+u*150,2.2,'acier');c_=r0+u*((m-r0)@u);S.cy(c_-u*14,c_+u*14,3.6,'cadre',1);S.cy(m+Z*s*8,c_,2.2,'cadre');k=r0+u*148;S.bx(A(k[0],k[1]/2,s*22),(3,k[1]/2,3),'cadre',rd=1);S.cy(c_,c_+Z*s*22,2.2,'acier');disque(S,c_+Z*s*14,Z,17,4)
    S.bx(an-u*9.4+f*6,(24,1.6,26),'semelle',f,u,.6);S.bx(A(20,2.4,0),(66,2.4,3),'cadre',rd=1);S.bx(A(-44,7,0),(4,7,20),'cadre',rd=1);return S,J
legcurl_uni=v5(lot2.leg_curl,'legcurl-uni',("both(lambda s:(kn+d*LS+Z*s*9,n,N(-Y-X*.01),d))","{1:(kn+d*LS+Z*9,n,N(-Y-X*.01),d),-1:(kn+D2(181)*LS-Z*9,D2(271),N(-Y-X*.01),D2(181))}"),("S.cy(r-Z*17,r+Z*17,4.6","r=r+Z*9;S.cy(r-Z*7,r+Z*8,4.6"),("q=kn-Z*25","q=kn+Z*25"),("r-Z*25,2.2","r+Z*16,2.2"),("S.cy(r-Z*25,r-Z*16,1.4,'acier')","S.cy(r+Z*16,r+Z*7,1.4,'acier')"),("S.bx(A(-40,54,-25)","S.bx(A(-40,54,25)"),("S.bx(A(-32,46,-16)","S.bx(A(-32,46,16)"))
def nordic(e):
    S=Scene();kn=A(0,12.6,0);a=lerp(27,86,e);u=D2(a);P=kn+u*42.8;pp=90-a;cp=pp+lerp(2,0,e);T=torso(P,pp,cp);an=kn+A(-41.9,.6,0)
    J=body(S,P,pp,cp,cp-lerp(14,0,e),both(lambda s:(T(26,33,s*17),rot(cp)[1],rot(cp)[0],N(-rot(cp)[1]+Z*s*.3),'plat')),both(lambda s:(an+Z*s*9,N(A(-1,-.35,0)),D2(a-90),N(A(-.35,1,0)))),dict(isch=e),sh=(0,0));S.bx(A(-8,1.6,0),(22,1.6,20),'coussin',rd=1.2);r=an+Y*9.4+X*4;S.cy(r-Z*20,r+Z*20,4.4,'coussin',1.2)
    for s in(1,-1):S.bx(A(r[0],r[1]/2,s*22),(2.6,r[1]/2+3,2.6),'cadre',rd=.8)
    S.bx(A(r[0],1.6,0),(4,1.6,26),'cadre',rd=1);return S,J
def ghr(e):
    S=Scene();h=74;kn=A(0,h,0);a=lerp(2,84,e);u=D2(a);P=kn+u*42.8;pp=90-a;cp=pp;T=torso(P,pp,cp);an=kn+A(-41.9,1.0,0);cf,cu=rot(cp)
    J=body(S,P,pp,cp,cp-lerp(8,0,e),both(lambda s:(T(20,29,s*4),N(cu*.4+Z*s*.0+cu),-Z*s,N(-cu+Z*s*.8))),both(lambda s:(an+Z*s*9,N(A(-.12,-1,0)),D2(a-90),A(-1,0,0))),dict(isch=e,fess=.5+.5*e),sh=(0,0));S.cy(A(6,h-15,-17),A(6,h-15,17),10,'coussin',2)
    r=an+A(8,9.2,0);S.cy(r-Z*18,r+Z*18,4.2,'coussin',1.2);r2=an+A(10,-9.2,0);S.cy(r2-Z*18,r2+Z*18,4.2,'coussin',1.2);S.bx(an+A(-9.4,-4,0),(1.6,15,19),'semelle',rd=.6);S.bx(A(an[0]-12,h/2-4,0),(3,h/2+2,4),'cadre',rd=1);S.cy(A(6,4,0),A(6,h-24,0),3,'cadre');S.bx(A(-22,3,0),(40,2.4,3),'cadre',rd=1)
    for x in(an[0]-12,14):S.bx(A(x,1.6,0),(3,1.6,24),'cadre',rd=1)
    S.cy(r-Z*0+X*0,A(an[0]-10,r[1],0),1.8,'cadre');S.cy(r2,A(an[0]-10,r2[1],0),1.8,'cadre');return S,J
def cable_leg(e,ab):
    """jambe tendue ecartee (ab) ou ramenee (add) contre un cable bas"""
    S=Scene();P=A(0,91.8,0);sh=(0,0);f=np.radians(lerp(-3,38,e) if ab else lerp(30,-15,e));d=N(Z*np.sin(f)-Y*np.cos(f)+X*(.13 if ab else .20));hp=P+Z*9;an=hp+d*84.3;zz=-1 if ab else 1;p=shoulder(P,0,0,sh,-1)
    J=body(S,P,0,lerp(0,1,e),2,{-1:(A(16,p[1]-30,-46),Y,Z,N(A(-.4,-1,-.3))),1:(shoulder(P,0,0,sh,1)+N(A(.12,-.8,.62))*60,X,N(-Z-Y*.5),N(A(-1,0,.2)))},{1:(an,N(X),X,d),-1:(A(0,7.7,-9),X,X)},dict(fess1=1.,fess=.6+.6*e) if ab else dict(add1=1.,add=.5+.5*e),sh=sh);k=J[1]['an']-d*3;S.cy(k-d*2.5,k+d*2.5,5.0,'caoutchouc',.8);pu=A(10,13,zz*92);S.cy(k+N(pu-k)*4.8,pu,.55,'cable');S.cy(pu-X*1.8-Y*3,pu+X*1.8-Y*3,6,'acier',.5)
    S.bx(A(16,75,-46),(2,75,2),'cadre',rd=.8);S.bx(A(16,1.6,-46),(14,1.6,10),'cadre',rd=1);S.bx(A(10,10,zz*100),(4,3,8),'cadre');pile(S,10,170,lerp(0,24,e),z=zz*120);return S,J
def sumo_squat(e):
    S=Scene();t=1-e;P=A(lerp(0,-15,t**.9),lerp(87.6,50,t),0);c=lerp(0,18,t);p=shoulder(P,c*.8,c,(0,-1.5),1);x=lerp(17.5,14,t);y=p[1]-np.sqrt(60.8**2-(p[2]-5.5)**2-(x-p[0])**2);g=A(x,y,0)
    J=body(S,P,c*.8,c,c*.3,both(lambda s:(g+Z*s*5.5,X,N(-Z*s*.8-Y*.6),N(A(-.5,0,s*1)))),both(lambda s:(A(0,7.7,s*33),N(A(.8,0,s*.62)),N(A(.8,.1,s*.75)))),dict(quad=e,add1=1.,add=.5+.5*e,fess=.7+.3*e),sh=(0,-1.5));c_=g-Y*9;S.cy(c_-Y*7,c_+Y*7,1.5,'acier')
    for s in(1,-1):S.cy(c_+Y*s*6,c_+Y*s*12.5,7.6,'caoutchouc',.8);S.cy(c_+Y*s*12.4,c_+Y*s*13,3,'acier',.2)
    return S,J
# ---- abdominaux
_mt=lambda s:(A(1,2.2,s*24),X,-Y,N(A(0,.6,s*.6)),'plat')
def crunch_rev(e):
    S=Scene();P=A(lerp(0,-5,e),lerp(12.8,22,e),0);a=lerp(92,136,e);b=lerp(2,38,e);an=P+D2(a)*LT+D2(b)*(LS-.05);v=D2(b)
    J=body(S,P,lerp(-90,-124,e),-88,-86,both(_mt),both(lambda s:(an+Z*s*7,N(v*.6+D2(b+90)*.8),N(D2(a)*1+D2(a-90)*-.3+X*-.2),N(v*.8-D2(b+90)*.6))),dict(),sh=(0,-1.5));tapis(S,-14,92);return S,J
crunch_decl=v5(lot3.decline,'crunch-decl',("cp=-104;pp=-112","cp=lerp(-106,-48,sm(.05,1,e));pp=lerp(-110,-74,e)"),("else:lo=T(11.5,27);hy=p[1]+np.sqrt(D0**2-1);h=both(lambda s:(A(lerp(lo[0],p[0]+1,1-(1-e)**1.5),lerp(lo[1],hy,e),s*lerp(43,18.5,e**1.25)),N(Z+X*s*.2*(1-e)),X,exos.pole(n,s,e)))",
 "else:\n        hp=cp+lerp(8,18,e);hf,hu=rot(hp);hc=T(.3,46)+hu*10;h=both(lambda s:(hc+hu*1-hf*4+Z*s*12.5,N(hu+hf*.3),-Z*s,N(-hf*lerp(.15,.6,e)+hu*.2+Z*s*1.2)))"),("body(S,P,pp,cp,cp+6","body(S,P,pp,cp,hp"),("cf,cu=rot(cp-4);c=T(-13.4,14)","cf,cu=rot(-108);c=torso(P,-112,-104)(-13.4,14)"),("sh=(-1.6,-1)","sh=(1,0)"),("else:halteres(S,J,lambda s:h[s][1])","else:pass"))
def mountain(e):
    S=Scene();an=A(0,17.5,0);u=D2(18.6);P=an+u*84.6+Y*3*np.sin(np.pi*e);pp=71.4;x=shoulder(P,pp,pp,(1,0),1)[0];ft={}
    for s in(1,-1):
        k=e if s<0 else 1-e;k=sm(0,1,k);b=an+Z*s*7;f=A(90,17,s*7);g=lerp(b,f,k)+Y*9*np.sin(np.pi*k);ft[s]=(g,N(lerp(N(A(.22,-1,0)),N(A(.45,-1,0)),k)),N(lerp(D2(-71.4),N(A(1,.25,0)),min(1,k*2.5))),N(lerp(A(-1,-.2,0),A(-1,-.45,0),k)))
    J=body(S,P,pp,pp+3*0,pp-14,both(lambda s:(A(x+3,.8,s*22),N(X-Z*s*.12),-Y,N(A(-1,.2,s*.6)),'plat')),ft,dict(quad=.5),sh=(1,0));return S,J
def dead_bug(e):
    S=Scene();P=A(0,12.8,0);p=shoulder(P,-90,-88,(0,0),1);h={};ft={}
    for s in(1,-1):
        k=max(0,1-2*e) if s>0 else max(0,2*e-1);k=k*k*(3-2*k);j=max(0,2*e-1) if s>0 else max(0,1-2*e);j=j*j*(3-2*j)
        d=D2(lerp(90,172,k));h[s]=(A(p[0],p[1],s*p[2])+d*60,d,N(-Z*s),N(A(0,.3,s*1)),'plat');a=lerp(91,9,j);b=lerp(2,6,j);v=D2(b);ft[s]=(P+D2(a)*LT+v*(LS-.1)+Z*s*8,N(v*.45+D2(b+90)*.9),N(D2(a)+Y*.3),N(v*.9-D2(b+90)*.45))
    J=body(S,P,-91,-88,-86,h,ft,dict(),sh=(0,0));tapis(S,-6,98);return S,J
def v_up(e):
    S=Scene();P=A(0,lerp(12.8,14.5,e),0);cp=lerp(-88,-38,e);pp=lerp(-90,-66,e);sh=(lerp(0,1,e),lerp(2,1,e));p=shoulder(P,pp,cp,sh,1);a=lerp(4,60,e);v=D2(a);n=D2(a+90);d=D2(lerp(183,33,e))
    J=body(S,P,pp,cp,cp+lerp(2,12,e),both(lambda s:(xy(p)+d*57+Z*s*15,d,N(-Z*s) if 0 else N(D2(lerp(183,33,e)-90)),N(A(0,.2,s*1)),'plat')),both(lambda s:(P+v*84.3+Z*s*6,N(v*.75+n*.65),n,N(v*.65-n*.75))),dict(),sh=sh);tapis(S,-4,96);return S,J
def toes_bar(e):
    S=Scene();H=226;cp=lerp(0,-30,e);pp=lerp(2,-68,e);sh=(0,4);z=26;p=shoulder(A(0,0,0),pp,cp,sh,1);th=lerp(0,22,e);P=A(-1-p[0]-60*np.sin(np.radians(th)),H-np.sqrt(D0**2-(z-p[2])**2)*np.cos(np.radians(th))-p[1],0);a=lerp(-88,79,e);v=D2(a);an=P+v*lerp(84.6,84.2,e);n=D2(a+90)
    J=body(S,P,pp,cp,lerp(0,-6,e),both(lambda s:(A(0,H,s*z),Z,X,N(A(-1,0,s*.6)))),both(lambda s:(an+Z*s*8,N(n*.6+v*.8) if e>.3 else N(n*.9+v*.4),n,N(v*.7-n*.7))),dict(),sh=sh);S.cy(A(0,H,-66),A(0,H,66),1.6,'acier')
    for s in(1,-1):S.bx(A(0,H/2,s*68),(3.5,H/2+2,3),'cadre',rd=1);S.bx(A(0,2,s*68),(34,2,4),'cadre',rd=1)
    return S,J
def hollow(e):
    S=Scene();P=A(0,12.8,0);cp=-74+1.5*np.sin(np.pi*e);pp=-90;p=shoulder(P,pp,cp,(0,2),1);a=13+1.5*np.sin(np.pi*e);v=D2(a);n=D2(a+90);d=D2(158)
    J=body(S,P,pp,cp,cp+8,both(lambda s:(xy(p)+d*57+Z*s*15,d,D2(68),N(A(0,.2,s*1)),'plat')),both(lambda s:(P+v*84.3+Z*s*6,N(v*.8+n*.55),n,N(v*.55-n*.8))),dict(),sh=(0,2));tapis(S,-14,104);return S,J
def pallof(e):
    S=Scene();P=A(0,90.6,0);sh=(lerp(-.5,1.5,e),0);T=torso(P,2,2);p=shoulder(P,2,2,sh,1);g=lerp(T(18,26),A(p[0]+58.5,p[1]-3,0),e);pu=A(g[0]*0+34,p[1]-6,-118)
    J=body(S,P,2,2,2,both(lambda s:(g+A(0,s*2.8,s*.6),N(X*.12+Y) if 0 else Y,-Z*s,N(A(-.3,-1,s*.7)))),DEB(0,17),dict(),sh=sh);q=N(pu-g);r=g+q*10
    for k in(1,-1):S.cy(g+Y*k*7,r,.7,'acier')
    S.cy(g-Y*7,g+Y*7,1.6,'caoutchouc');S.cy(r,pu,.55,'cable');S.cy(pu-Y*1.8,pu+Y*1.8,6,'acier',.5);S.bx(pu-Z*8,(4,5,3),'cadre',rd=.8);S.bx(A(34,104,-130),(3.5,104,3.5),'cadre',rd=1);S.bx(A(34,2,-130),(16,2,12),'cadre',rd=1);pile(S,34,190,np.linalg.norm(pu-g)-PA0,z=-152);return S,J
PA0=0
def woodchop(e):
    """du haut (cote de la poulie, -z) vers le bas de l'autre cote"""
    S=Scene();P=A(0,lerp(90.4,86,e),0);cp=lerp(2,16,e);pp=cp*.6;sh=(1,lerp(2.5,-1,e));T=torso(P,pp,cp);p=shoulder(P,pp,cp,sh,1);th=lerp(30,-48,e);d=D2(th);g=xy(p)+d*59;ax=D2(th+90)
    J=body(S,P,pp,cp,cp*.4,both(lambda s:(g+ax*s*2.6+Z*s*.8,ax,-Z*s,N(A(-.2,-.6,s*1)))),both(lambda s:(A(0,7.7,s*20),N(A(1,0,s*.3)),N(A(1,.1,s*.4)))),dict(),sh=sh);tp,tv=tourne(S,J,P,Y,Y,lerp(52,-48,e));g=tp(g);ax=tv(ax);pu=A(8,196,-104);q=N(pu-g);r=g+q*10
    for k in(1,-1):S.cy(g+ax*k*7,r,.7,'acier')
    S.cy(g-ax*7,g+ax*7,1.6,'caoutchouc');S.cy(r,pu,.55,'cable');S.cy(pu-X*1.8+Y*4,pu+X*1.8+Y*4,6,'acier',.5);S.bx(pu+A(0,4,-10),(4,4,8),'cadre',rd=.8);pile(S,8,206,np.linalg.norm(pu-g)-WC0,z=-128);return S,J
WC0=0
def torso_rot(e):
    S=Scene();P=A(0,60,0);cp=2;T=torso(P,1,cp);pt=T(17,30);cf,cu=rot(cp);J=body(S,P,1,cp,0,both(lambda s:(T(21,33,s*21),Y,-Z*s,N(A(-.2,-1,s*.9)))),both(lambda s:(A(41,7.7,s*14),N(A(1,0,s*.1)),N(A(.3,1,s*.05)))),dict(),sh=(1,0));gr={s:J[s]['gr'].copy() for s in(1,-1)}
    tp,tv=tourne(S,J,P,Y,Y,lerp(-42,42,e));S.bx(A(1,46.5,0),(17,3.5,15),'coussin',rd=2);S.cy(A(0,2,0),A(0,43,0),3,'cadre')
    x,y,z=tv(X),Y,tv(Z);c=tp(T(-13.4,26));S.bx(c,(12,15,3),'coussin',z,y,1.8);o=tp(A(-22,0,0)*1+Y*(P[1]+40));S.cy(c-x*2,o,2.2,'cadre')
    for s in(1,-1):
        g=J[s]['gr'];S.cy(g-Y*7,g+Y*7,1.7,'caoutchouc');k=tp(A(gr[s][0],gr[s][1],s*31));S.cy(g+Y*6,k+Y*6,1.5,'cadre');k2=tp(A(-22,gr[s][1],s*31));S.cy(k+Y*6,k2+Y*6,2.0,'cadre');S.cy(k2+Y*6,tp(A(-22,gr[s][1],0))+Y*6,2.0,'cadre');S.cy(A(18,64,s*20)-X*6,A(18,64,s*20)+X*6,1,'cadre') if 0 else None
        S.bx(A(30,60,s*19.5),(9,6,2.4),'coussin',rd=1.4);S.cy(A(30,54,s*19.5),A(18,42,s*8),1.8,'cadre')
    a=A(0,0,0);S.cy(A(0,188,0),A(0,198,0),4.5,'acier',.5);h=tp(A(-22,150,0));S.cy(tp(A(-22,gr[1][1]+6,0)),tp(A(-22,192,0)),2.4,'cadre');S.cy(tp(A(-22,192,0)),A(0,192,0),2.4,'cadre');S.bx(A(-30,201,0),(34,3,5),'cadre',rd=1);S.bx(A(-60,100,0),(3.5,100,5),'cadre',rd=1);S.bx(A(-26,3,0),(38,2.4,3),'cadre',rd=1);S.bx(A(0,1.6,0),(3,1.6,20),'cadre',rd=1);pile(S,-78,160,abs(lerp(-26,26,e)) if 0 else lerp(0,28,e));return S,J
def russian(e):
    S=Scene();P=A(0,13.5,0);cp=-38;T=torso(P,-44,cp);g=T(27,16);cu=rot(cp)[1];cf=rot(cp)[0]
    J=body(S,P,-44,cp,cp+22,both(lambda s:(g+Z*s*5.5,cf,N(-Z*s),N(-cu+Z*s*.6))),both(lambda s:(A(56,17,s*7),N(X*.45+Y),N(Y+X*-.1),N(X-Y*.45))),dict(),sh=(2,0));tp,tv=tourne(S,J,P,cu,cu,lerp(-56,56,e));g=tp(g);k=tv(cu)
    disque(S,g,tv(cf) if 0 else k,9.8,2.2) if 0 else [S.cy(g-tv(Z)*4,g+tv(Z)*4,9.5,'caoutchouc',1.6),S.cy(g-tv(Z)*4.2,g+tv(Z)*4.2,6.4,'accent',.2),S.cy(g-tv(Z)*4.4,g+tv(Z)*4.4,5.6,'caoutchouc',.4)];tapis(S,8,80);return S,J
def bicycle(e):
    S=Scene();P=A(0,12.6,0);cp=-64;hp=-46;hf,hu=rot(hp);T=torso(P,-90,cp);hc=T(.3,46)+hu*10;ft={}
    for s in(1,-1):
        k=e if s>0 else 1-e;k=sm(0,1,k);a=lerp(14,112,k);b=lerp(10,12,k);v=D2(b);ft[s]=(P+D2(a)*LT+v*(LS-.1)+Z*s*8,N(v*.6+D2(b+90)*.8),N(D2(a)+Y*.4),N(v*.8-D2(b+90)*.6))
    J=body(S,P,-90,cp,hp,both(lambda s:(hc+hu*1-hf*4+Z*s*12.5,N(hu+hf*.3),-Z*s,N(-hf*.35+hu*.2+Z*s*1.2))),ft,dict(),sh=(1,1));cu=rot(cp)[1];tourne(S,J,P,cu,cu,lerp(38,-38,sm(.1,.9,e)));tapis(S,2,98);return S,J
def side_plank(e):
    """planche laterale : corps bascule sur le cote droit, bassin qui se place dans l'axe"""
    S=Scene();w=lerp(-11,0,sm(0,.8,e));P=A(0,0,0);h={-1:(A(26,36.5+7-0,-18.3-29),X,Y*1,N(A(0,.0,-1)),'plat'),1:(A(11.5,8,17),N(-Y+X*.2),N(-Z),N(A(-.5,.3,1)))}
    sp=shoulder(P,0,0,(0,0),-1);h[-1]=(A(33,sp[1]-3,sp[2]-31.5),X,-Z,N(A(-.05,0,-1)),'plat')
    J=body(S,P,0,0,0,h,both(lambda s:(A(s*1.5,-84.3,s*5.2),X,X)),dict(),sh=(0,0));al=np.radians(lerp(16,20,1));R0=Rm(X,90)
    # repere : tete vers -z' ... couche sur le cote : y corps -> x monde, z corps -> y monde
    M_=np.array([[0,1,0],[0,0,1],[1,0,0]],float);t=np.radians(13.5);Q=np.array([[np.cos(t),-np.sin(t),0],[np.sin(t),np.cos(t),0],[0,0,1]])@M_
    T_=lambda p:Q@p
    for q in S.p:
        if q[0]==2:q[3:6]=T_(np.array(q[3:6]));q[6:9]=Q@np.array(q[6:9]);q[13:16]=Q@np.array(q[13:16]);continue
        for i in(3,6):q[i:i+3]=T_(np.array(q[i:i+3]))
        for i in(13,17):q[i:i+3]=Q@np.array(q[i:i+3])
    for s in(1,-1):
        for k in J[s]:J[s][k]=(Q@J[s][k]) if k not in('m','d') else Q@J[s][k]
    sag=lambda x:w*np.exp(-((x-2)/34.)**2)
    lo=min(min(q[4]-q[9],q[7]-q[11]) for q in S.p if q[0]==0 and q[1]==_B.IDS['chaussure']);el=J[-1]['el'];dy=5.2-el[1]
    for q in S.p:
        for i in((3,6) if q[0]!=2 else(3,)):q[i+1]+=dy+(sag(q[i]) if q[1] not in BRAS else 0)
    for s in(1,-1):
        for k in('sh','el','w','gr','hip','kn','an'):J[s][k]=J[s][k]+Y*dy
    tapis(S,0,100);return S,J
def plank_tap(e):
    S=Scene();an=A(0,17.5,0);u=D2(18.6);P=an+u*84.6;pp=71.4;p=shoulder(P,pp,pp,(1,0),1);k=sm(.05,1,e);cf,cu=rot(pp);q=torso(P,pp,pp)(12.2,35,-13);g0=A(p[0]+3,.8,17);g=lerp(g0,q,k)+(cf*9)*np.sin(np.pi*k)
    ax=N(lerp(X,N(-Z+cu*.5),k));pal=N(lerp(-Y,-cf,k));J=body(S,P,pp,pp,pp-14,{1:(g,ax,pal,N(lerp(N(A(-1,.2,.6)),N(A(-.2,-.8,.8)),k)),'plat'),-1:(A(p[0]+3,.8,-15),X,-Y,N(A(-1,.2,-.6)),'plat')},both(lambda s:(an+Z*s*13,N(A(.22,-1,0)),D2(-71.4),A(-1,-.2,0))),dict(),sh=(1,0));return S,J
def side_bend(e):
    S=Scene();P=A(0,92.0,0);sh=(0,-1);aa=np.radians(lerp(24,-9,e)+9);J=body(S,P,0,1,0,{1:(shoulder(P,0,1,sh,1)+N(A(.03,-np.cos(aa),np.sin(aa)))*D0,X,-Z,N(A(-1,0,.2))),-1:(A(-2,151,-26),N(Y+X*.3),N(Z+X*.1),N(A(-.1,.2,-1)))},DEB(0,13),dict(),sh=sh);tourne(S,J,P,Y,X,lerp(24,-9,e),lo=-2,hi=34);dumbbell(S,J[1]['gr'],X);return S,J
def pullover_m(e):
    S=Scene();P=A(0,60,0);cp=-10;sh=(lerp(-.5,1,e)*0,lerp(3,-1,sm(0,.6,e)));p=shoulder(P,-6,cp,sh,1);th=lerp(98,-38,e);d=D2(th);o=xy(p);el=p+N(d+Z*.12)*LU;f=th+lerp(38,42,e);fd=D2(f);b=o+d*29+fd*(LF+LG);pal=D2(f-90)
    J=body(S,P,-6,cp,-2,both(lambda s:(b+pal*1.7*0+Z*s*12,Z,pal,N(d+Z*s*.12) if 1 else 0)),ASSIS(),dict(dors=e),sh=sh);siege(S,P,cp,L=33);S.cy(b-Z*38,b+Z*38,1.7,'caoutchouc');o2=o+Y*1
    for s in(1,-1):S.cy(b+Z*s*38,o2+Z*s*38,2.2,'cadre');S.cy(o2+Z*s*34,o2+Z*s*42,5,'acier',.5);S.bx(A(o2[0]-4,o2[1]/2,s*45),(3,o2[1]/2+3,3),'cadre',rd=1);S.bx(A(-14,2,s*45),(28,2,3.4),'cadre',rd=1);e_=J[s]['el'];q=e_+d*0+pal*0+D2(th-90)*6.6;S.bx(A(q[0],q[1],s*27),(8,2.6,9),'coussin',d,D2(th+90),1.4);S.cy(A(q[0],q[1],s*34),o2+Z*s*38,1.6,'cadre')
    S.bx(A(-34,20,0),(3,3,45),'cadre',rd=1);pile(S,-58,150,lerp(0,32,e));return S,J
# ---- avant-bras
def poignets(e,ext):
    S=Scene();P=A(0,54.5,0);cp=38;pp=26;sh=(2,-1);sg=-1 if ext else 1;w=A(50,64.5,0);el=w-X*LF;fl=Y*sg
    J=body(S,P,pp,cp,46,both(lambda s:(A(50+LG,63.8+1.7*sg,s*15),Z,fl,N(A(-1,.4,s*.1)))),both(lambda s:(A(42,7.7,s*15),N(A(1,0,s*.1)),N(A(.4,1,0)))),dict(),sh=sh);dg=(lerp(-42,40,e) if not ext else lerp(-46,32,e));banc(S)
    for s in(1,-1):poignet(S,J,s,Z,dg)
    b=(J[1]['gr']+J[-1]['gr'])/2;barbell(S,b,58,40,9.5);return S,J
NEW={'lunge-side':lunge_side,'jump-squat':jump_squat,'trapbar':trapbar,'leg-curl-stand':un_cote(curl_stand,_IS),'hipthrust-uni':un_cote(hip_uni,_IS+('fess',)),'glute-kick-m':un_cote(kick_mach,_IS+('fess',)),'calf-uni':un_cote(lambda e:mollet(e,'uni'),_MO),'calf-db':lambda e:mollet(e,'db'),'smith-calf':lambda e:mollet(e,'smith'),'pull-through':pull_through,'good-morning':good_morning,'rack-pull':rack_pull,'sldl':sldl,'legpress-high':legpress_high,'legpress-uni':un_cote(legpress_uni,_QU),'legpress-h':legpress_h,'smith-lunge':smith_lunge,'pendulum':pendulum,'belt-squat':belt_squat,'hack-reverse':hack_rev,'legcurl-uni':un_cote(legcurl_uni,_IS),'nordic':nordic,'ghr':ghr,
 'abductor-cable':lambda e:cable_leg(e,1),'adductor-cable':lambda e:cable_leg(e,0),'sumo-squat':sumo_squat,'crunch-rev':crunch_rev,'crunch-decl':lambda e:crunch_decl(e,0),'mountain':mountain,'dead-bug':dead_bug,'v-up':v_up,'toes-bar':toes_bar,'hollow':hollow,'pallof':pallof,'woodchop':woodchop,'torso-rot':torso_rot,'russian':russian,'bicycle':bicycle,'side-plank':side_plank,'plank-tap':plank_tap,'side-bend':side_bend,'pullover-m':pullover_m,'wrist-curl':lambda e:poignets(e,0),'wrist-ext':lambda e:poignets(e,1)}
EXO.update(NEW);C=CAM
_g=lambda n,k=1:EXO[n](0)[1][k]['gr'];_m=lambda n:(_g(n)+_g(n,-1))/2
CAM.update({'lunge-side':c(82,0,72,8,500),'jump-squat':c(98,-2,34,6,560),'trapbar':c(80,0,40,12,520),'leg-curl-stand':c(80,22,-26,8,540),'hipthrust-uni':C['hip-thrust'],'glute-kick-m':c(88,14,-26,7,560),'calf-uni':c(92,6,-36,5,480),'calf-db':c(92,4,-36,5,480),'smith-calf':c(104,0,-36,6,620),'pull-through':c(92,-46,-34,8,600),'good-morning':C['rdl'],'rack-pull':c(84,4,-40,8,540),'sldl':C['rdl'],'legpress-high':C['leg-press'],'legpress-uni':C['leg-press'],'legpress-h':c(68,50,26,9,560),'smith-lunge':c(100,-6,34,8,640),'pendulum':c(90,-30,30,6,640),'belt-squat':c(90,16,34,8,560),'hack-reverse':c(86,6,-30,8,600),'legcurl-uni':c(58,2,28,20,480),'nordic':c(56,24,28,8,470),'ghr':c(102,14,30,8,640),
 'abductor-cable':c(86,0,66,6,560),'adductor-cable':c(86,0,66,6,560),'sumo-squat':c(82,0,48,7,480),'crunch-rev':C['leg-raise'],'crunch-decl':c(66,10,34,12,500),'mountain':c(40,74,46,6,440),'dead-bug':c(44,0,28,18,520),'v-up':c(48,0,26,10,540),'toes-bar':c(126,6,36,2,700),'hollow':c(30,-6,26,12,520),'pallof':c(100,16,58,7,600),'woodchop':c(100,4,62,8,620),'torso-rot':c(100,-10,54,12,620),'russian':c(46,14,48,10,430),'bicycle':c(36,2,38,16,500),'side-plank':c(38,0,14,5,470),'plank-tap':c(38,76,60,6,440),'side-bend':c(90,0,64,6,470),'pullover-m':c(98,-10,42,8,600),'wrist-curl':c(70,16,38,12,400),'wrist-ext':c(70,16,38,12,400)})
WC0=np.linalg.norm(A(8,196,-104)-_m('woodchop'));PA0=np.linalg.norm(A(34,shoulder(A(0,90.6,0),2,2,(-.5,0),1)[1]-6,-118)-_m('pallof'));PT0=np.linalg.norm(A(-96,22,0)-_m('pull-through'))
_s=_a['squat'];_l=_a['lunge'];_f=dict(fess=1,isch=.5,isch_m=.5);_h=dict(isch=1,isch_m=1);_ab=dict(abdo=1,obl=.4)
ACT1={'lunge-side':dict(_l,add=.5),'jump-squat':dict(_l,mollet=.5,mollet_l=.5),'trapbar':dict(q4,fess=.8,isch=.4,isch_m=.4,lomb=.4,trap=.3),'leg-curl-stand':_h,'hipthrust-uni':_f,'glute-kick-m':_f,'calf-uni':mo,'calf-db':mo,'smith-calf':mo,'pull-through':dict(_f,lomb=.4),'good-morning':_a['rdl'],'rack-pull':dict(_a['deadlift'],trap=.7),'sldl':_a['rdl'],'legpress-high':dict(fess=1,isch=.7,isch_m=.7,quad=.5,quad_l=.5,quad_m=.5),'legpress-uni':_a['leg-press'],'legpress-h':_a['leg-press'],'smith-lunge':_l,'pendulum':_a['hack'],'belt-squat':_l,'hack-reverse':dict(fess=1,quad=.7,quad_l=.7,quad_m=.7),'legcurl-uni':_h,'nordic':dict(_h,fess=.3),'ghr':dict(_h,fess=.6,lomb=.4),'abductor-cable':dict(fess=1),'adductor-cable':dict(add=1),'sumo-squat':dict(add=1,quad=.7,quad_l=.7,quad_m=.7,fess=.6),
 'crunch-rev':dict(abdo=1),'crunch-decl':dict(abdo=1,obl=.3),'mountain':dict(abdo=1,obl=.4,quad=.4,delt_a=.3),'dead-bug':_ab,'v-up':dict(abdo=1,quad=.35,obl=.3),'toes-bar':_ab,'hollow':_ab,'pallof':dict(obl=1,abdo=.7),'woodchop':dict(obl=1,abdo=.6,delt=.25),'torso-rot':dict(obl=1,abdo=.4),'russian':dict(obl=1,abdo=.7),'bicycle':dict(obl=1,abdo=.8),'side-plank':dict(obl=1,abdo=.5,delt=.3),'plank-tap':dict(abdo=1,obl=.6,delt_a=.3),'side-bend':dict(obl=1,abdo=.3),'pullover-m':_a['straight-arm'],'wrist-curl':dict(avbras=1),'wrist-ext':dict(avbras=1)}
CEN={'leg-curl-stand':25,'pull-through':-45,'legpress-high':25,'legpress-uni':25,'legpress-h':50,'pendulum':-25,'belt-squat':20,'nordic':25,'ghr':20,'mountain':75,'plank-tap':70,'crunch-decl':10,'pallof':10,'torso-rot':-15,'pullover-m':-10,'glute-kick-m':20,'wrist-curl':15,'wrist-ext':15}
