# premier lot : 17 exercices, memes conventions que exos.py (e=1 : muscle contracte)
import exos
from exos import *
from body import *
D0=62.3   # epaule -> prise, coude a ~172 deg
D2=lambda a:A(np.cos(np.radians(a)),np.sin(np.radians(a)),0)
def torso(P,pp,cp):
    pf,pu=rot(pp);cf,cu=rot(cp);W=P+pu*7+N(pu+cu)*7;return lambda f,u,z=0:W+f*cf+u*cu+Z*z
both=lambda f:{s:f(s) for s in(1,-1)}
# ---- materiel
def pad(S,c,ang,L,w,h=4):S.bx(c,(L,h,w),'coussin',D2(ang),D2(ang+90),2)
def banc(S,top=45):
    S.bx(A(-33,top-4,0),(48,4,14),'coussin',rd=2);S.bx(A(-33,top-9,0),(46,1.2,6),'cadre')
    for x in(5,-66):S.cy(A(x,2,0),A(x,top-8,0),2.6,'cadre');S.bx(A(x,1.6,0),(3,1.6,22),'cadre',rd=1)
    S.bx(A(-30,8,0),(36,2,2.4),'cadre')
def siege(S,P,cp,L=34,top=None,w=14):
    """assise + dossier incline comme le buste"""
    top=P[1]-9.5 if top is None else top;cf,cu=rot(cp);b=torso(P,cp,cp)
    S.bx(A(P[0]+5,top-3.5,0),(17,3.5,w),'coussin',rd=2)
    c=b(-13.6,16+L*.12);pad(S,c,np.degrees(np.arctan2(cu[1],cu[0])),L,w)
    S.cy(c-cf*4,A(c[0]-cf[0]*4-2,4,0),2.4,'cadre');S.cy(A(P[0]+8,2,0),A(P[0]+8,top-7,0),2.8,'cadre')
    x0=min(c[0]-10,-20);S.bx(A((x0+P[0]+22)/2,3,0),((P[0]+22-x0)/2,2.2,3),'cadre')
    for x in(x0,P[0]+20):S.bx(A(x,1.6,0),(3,1.6,20),'cadre',rd=1)
def pile(S,x,H,lift,z=0,n=7):
    for s in(1,-1):S.cy(A(x,4,z+s*9),A(x,H,z+s*9),1.1,'acier')
    for i in range(12):S.bx(A(x,11+i*5.4+(lift if i>=n else 0),z),(7,2.4,15),'pile',rd=.5)
    S.bx(A(x,10+12*5.4+lift,z),(5,1.6,12),'accent',rd=.5);S.bx(A(x,H,z),(9,2.5,17),'cadre',rd=1);S.bx(A(x,2,z),(11,2,19),'cadre',rd=1)
def halteres(S,J,ax):
    for s in(1,-1):dumbbell(S,J[s]['gr'],N(ax(s)))
DEB=lambda x=0,z=11:FEET(x,z)
ASSIS=lambda x=41,z=15:both(lambda s:(A(x,7.7,s*z),N(A(1,0,s*.2)),N(A(.3,1,s*.12))))
COUCHE=both(lambda s:(A(38,7.7,s*19),N(A(1,0,s*.3)),N(A(.5,1,s*.2))))
# ---- biceps, triceps debout
def curl_bar(e):
    S=Scene();P=A(0,92.3,0);sh=(-.6,-.6);p=shoulder(P,0,-1,sh,1);up=np.radians(lerp(7.5,10,sm(.6,1,e)));th=np.radians(lerp(9,128,e))
    el=p+A(np.sin(up),-np.cos(up),0)*LU;a=up+th;d=A(np.sin(a),-np.cos(a),0);fl=A(np.cos(a),np.sin(a),0);bar=el+d*(LF+LG-.2)+fl*1.7;bar[2]=0
    J=body(S,P,0,-1,2,both(lambda s:(bar+Z*s*20.5,Z,fl,N(A(-.7,-1,0)))),DEB(),dict(biceps=e),sh=sh);barbell(S,bar,62,44,11.5);return S,J
def hammer(e):
    S=Scene();P=A(0,92.3,0);h={}
    for s in(1,-1):
        sh=shoulder(P,0,-1,(-.6,-.6),s);up=np.radians(lerp(0,3.5,sm(.6,1,e)));el=sh+N(A(np.sin(up),-np.cos(up),s*(.17+AB())))*LU;a=up+np.radians(lerp(6,132,e))
        d=N(A(np.sin(a),-np.cos(a),s*(lerp(.12,.05,e)+AB())));ax=N(np.cross(d,Z));h[s]=(el+d*(LF+LG)-Z*s*1.7,ax,-Z*s,N(el-(sh+el+d*LF)/2))
    J=body(S,P,0,-1,2,h,DEB(),dict(biceps=e*.8),sh=(-.6,-.6));halteres(S,J,lambda s:h[s][1]);return S,J
def tri_ext(e):
    S=Scene();P=A(-8,91.8,0);cp=10;sh=(0,-1.2);p=shoulder(P,3,cp,sh,1);el=p+D2(-84)*LU;a=np.radians(lerp(103,9,e));d=A(np.sin(a),-np.cos(a),0);fl=A(np.cos(a),np.sin(a),0)
    bar=el+d*(LF+LG-.2)-fl*1.7;bar[2]=0
    J=body(S,P,3,cp,6,both(lambda s:(bar+Z*s*14,Z,-fl,N(A(-1,-.8,0)))),DEB(-2),dict(triceps=e),sh=sh)
    S.cy(bar-Z*24,bar+Z*24,1.4,'acier');px=33;H=196
    for s in(1,-1):S.cy(bar+Z*s*24,bar+Z*s*25.5,2.2,'caoutchouc')
    top=A(px,H-7,0);S.cy(bar,bar+N(top-bar)*5,1.6,'acier');S.cy(bar+N(top-bar)*5,top,.55,'cable');S.cy(A(px+7,H-3,-1.8),A(px+7,H-3,1.8),7,'acier',.5);S.cy(A(px+7,H-3,-2.2),A(px+7,H-3,2.2),2,'accent',.3)
    S.bx(A(66,H+5,0),(36,3,4),'cadre',rd=1);pile(S,92,H+4,np.linalg.norm(top-bar)-LMIN['tri']);return S,J
LMIN=dict(tri=75,row=20)
# ---- pectoraux
def db_bench(e):
    S=Scene();P=A(0,54.5,0);cp=-84;sh=(-1.8,-1);p=shoulder(P,-95,cp,sh,1);h={}
    zt=18.5;top=np.sqrt(D0**2-(zt-p[2])**2)
    for s in(1,-1):
        t=1-(1-e)**1.5;g=A(lerp(p[0]+12.5,p[0]+1.5,t),lerp(p[1]+9.5,p[1]+top,e),s*lerp(44,zt,e**1.25));h[s]=(g,N(Z+X*s*.22*(1-e)),X,exos.pole('db-bench',s,e))
    J=body(S,P,-95,cp,-88,h,COUCHE,dict(pec=e,triceps=e*.6),sh=sh);halteres(S,J,lambda s:h[s][1]);banc(S);return S,J
def incline(e,bar):
    S=Scene();P=A(0,55,0);cp=-58;pp=-64;sh=(-1.6,-1);T=torso(P,pp,cp);p=shoulder(P,pp,cp,sh,1);n='bench-inc-bb' if bar else 'bench-inc'
    if bar:
        z=32;lo=T(14.3,29.5);hi=p+Y*np.sqrt(D0**2-(z-p[2])**2)+X*1;hi[2]=0;b=A(lerp(lo[0],hi[0],1-(1-e)**1.6),lerp(lo[1],hi[1],e),0);h=both(lambda s:(b+Z*s*z,Z,X,exos.pole(n,s,e)))
    else:
        lo=T(12.5,33);hy=p[1]+np.sqrt(D0**2-1);h=both(lambda s:(A(lerp(lo[0],p[0]+1,1-(1-e)**1.5),lerp(lo[1],hy,e),s*lerp(43,18.3,e**1.25)),N(Z+X*s*.2*(1-e)),X,exos.pole(n,s,e)))
    J=body(S,P,pp,cp,cp+4,h,both(lambda s:(A(42,7.7,s*19),N(A(1,0,s*.3)),N(A(.4,1,s*.2)))),dict(pec=e,triceps=e*.7),sh=sh)
    siege(S,P,cp,L=42)
    if bar:
        barbell(S,b)
        for s in(1,-1):
            x=hi[0]-22;y=hi[1]-9;S.bx(A(x,y/2,s*41),(3,y/2+4,3),'cadre',rd=1);S.bx(A(x+7,y,s*41),(6,1.2,2.6),'acier',rd=.5);S.bx(A(x+12,y+3,s*41),(1.2,3.6,2.6),'acier',rd=.5);S.bx(A(x+6,1.6,s*41),(22,1.6,3.2),'cadre',rd=1)
        S.bx(A(x,26,0),(2.4,2.4,41),'cadre')
    else:halteres(S,J,lambda s:h[s][1])
    return S,J
def fly(e):
    S=Scene();P=A(0,54.5,0);cp=-84;sh=(-1.8,-1);h={}
    for s in(1,-1):
        p=shoulder(P,-95,cp,sh,s);f=np.radians(lerp(84,-9.5,e));R=59;r=Y*np.cos(f)+Z*s*np.sin(f);i=Y*np.sin(f)-Z*s*np.cos(f);h[s]=(p+r*R+X*2+i*1.7,X,i,N(-i+X*.15))
    J=body(S,P,-95,cp,-88,h,COUCHE,dict(pec=e),sh=sh);halteres(S,J,lambda s:X);banc(S);return S,J
def pec_deck(e):
    S=Scene();P=A(0,60,0);cp=-6;sh=(-1.6,-1);R=58.5;h={};H=182
    for s in(1,-1):
        p=shoulder(P,-4,cp,sh,s);f=np.radians(lerp(88,-14.2,e));r=X*np.cos(f)+Z*s*np.sin(f);i=X*np.sin(f)-Z*s*np.cos(f);g=p+r*R-Y*11;h[s]=(g,Y,i,N(-i-Y*.45))
        o=A(p[0],H-6,p[2]);k=g+r*3.5;S.cy(o+Y*9,o-Y*4,3.6,'acier');S.cy(o,A(k[0],H-6,k[2]),2.4,'cadre');S.cy(A(k[0],H-6,k[2]),k-Y*8,2.0,'cadre')
        for v in(7.5,-7.5):S.cy(k+Y*v,g+Y*v,1.3,'cadre')
        S.cy(g-Y*8,g+Y*8,1.7,'caoutchouc')
    J=body(S,P,-4,cp,0,h,ASSIS(),dict(pec=e),sh=sh);siege(S,P,cp,L=33)
    S.bx(A(-14,H+4,0),(24,3,24),'cadre',rd=1);S.bx(A(-36,H/2,0),(3.5,H/2,5),'cadre',rd=1);pile(S,-54,150,lerp(0,34,e));return S,J
def pushup(e):
    S=Scene();an=A(0,17.5,0);a=lerp(-1.6,18.6,e);u=D2(a);P=an+u*84.6-D2(a+90)*0;pp=90-a;sh=(lerp(-1,1,e),0);x=shoulder(an+D2(18.6)*84.6,71.4,71.4,(1,0),1)[0]
    ft=both(lambda s:(an+Z*s*7,N(A(.22,-1,0)),D2(a-90),A(-1,-.2,0)))
    J=body(S,P,pp,pp,pp-14,both(lambda s:(A(x+3,0.8,s*27),N(X-Z*s*.12),-Y,N(A(-1,.35,s*.95)),'plat')),ft,dict(pec=e,triceps=e),sh=sh);return S,J
# ---- epaules
def ohp_db(e):
    S=Scene();P=A(0,59.5,0);cp=-9;sh=(0,lerp(0,2.2,e));h={}
    for s in(1,-1):
        p=shoulder(P,-6,cp,sh,s);t=np.sqrt(D0**2-1);h[s]=(A(p[0]+lerp(7,3,e),lerp(p[1]+8,p[1]+t,e),s*lerp(43,19,e**1.4)),N(Z+X*s*.15*(1-e)),X,exos.pole('ohp-db',s,e))
    J=body(S,P,-6,cp,-2,h,ASSIS(41,18),dict(delt=e,triceps=e*.6),sh=sh);halteres(S,J,lambda s:h[s][1]);siege(S,P,cp,L=36);return S,J
def lat_raise(e):
    S=Scene();P=A(0,92.3,0);sh=(0,lerp(-.5,1,e));h={};k=np.radians(18)
    for s in(1,-1):
        p=shoulder(P,2,4,sh,s);o=Z*s*np.cos(k)+X*np.sin(k);f=np.radians(lerp(9,87,e));r=o*np.sin(f)-Y*np.cos(f);i=-o*np.cos(f)-Y*np.sin(f);ax=N(X*np.cos(k)-Z*s*np.sin(k));h[s]=(p+r*61+i*1.7,ax,i,N(-ax-i*.25))
    J=body(S,P,2,4,2,h,DEB(),dict(delt=e),sh=sh);halteres(S,J,lambda s:h[s][1]);return S,J
# ---- jambes et chaine arriere
def squat(e):
    S=Scene();t=1-e;P=A(lerp(0,-25,t**.9),lerp(92.3,46,t),0)
    f=lambda c:torso(P,c*.8,c)(-10.6,39.6)
    lo,hi=-5,70
    for _ in range(26):
        c=(lo+hi)/2;lo,hi=(c,hi) if f(c)[0]<lerp(-7,4,t) else (lo,c)
    bar=f(c);J=body(S,P,c*.8,c,c*.35,both(lambda s:(bar+Z*s*36,Z,N(A(1,-.25,0)),N(A(-.75,-1,s*.1)))),both(lambda s:(A(0,7.7,s*15),N(A(1,0,s*.42)),N(A(1,.1,s*.5)))),dict(quad=e,fess=.7+.3*e),sh=(-1.5,.8))
    barbell(S,bar,r=17.5);return S,J
def hinge(P,th,z,barx,feet,act,hp,sh=(0,-1.5),r=20.5,S=None):
    S=S or Scene();p=shoulder(P,th*.93,th,sh,1);bar=A(barx,p[1]-np.sqrt(D0**2-(z-p[2])**2-(barx-p[0])**2),0)
    J=body(S,P,th*.93,th,hp,both(lambda s:(bar+Z*s*z,Z,-X,N(A(-1,0,s*.25)))),feet,act,sh=sh);barbell(S,bar,r=r);return S,J,bar
def rdl(e):
    t=1-e;th=lerp(1,70,t);P=A(lerp(0,-25,t),lerp(90.8,85.3,t**1.3),0);return hinge(P,th,23,lerp(12.6,11.5,t),DEB(0,10),dict(isch=e,fess=.5+.5*e),th*.72)[:2]
DLX=12.2
def deadlift(e):
    th=lerp(56,0,sm(.22,1,e));x=lerp(13,0,sm(.25,1,e));p0=50.4
    def P_(y):return A(0,y,0)
    # hauteur du bassin : genoux d'abord, hanches ensuite
    y=lerp(DLY,92.0,1-(1-e)**2.3);P=A(0,y,0);P[0]=x-(shoulder(P,th*.93,th,(0,-1.5),1)[0])
    return hinge(P,th,24,lerp(DLX,12.5,e),DEB(0,10),dict(fess=.5+.5*e,isch=e),th*.6,r=22)[:2]
DLY=60
# ---- dos
def row_bar(e):
    S=Scene();th=56;P=A(-21,84,0);sh=(lerp(1.5,-2.2,e),lerp(.5,-.5,e));p=shoulder(P,50,th,sh,1);T=torso(P,50,th);z=26
    lo=A(p[0]+1.5,p[1]-np.sqrt(D0**2-(z-p[2])**2-2),0);hi=T(14.0,6);bar=lerp(lo,hi,e)
    J=body(S,P,50,th,38,both(lambda s:(bar+Z*s*z,Z,-X if e<.4 else N(A(-1,-.4,0)),N(A(-1,.55,s*.35)))),DEB(0,11),dict(dors=e,biceps=e*.4),sh=sh);barbell(S,bar);return S,J
def row_cable(e):
    S=Scene();P=A(0,50,0);cp=lerp(8,-3,sm(0,.7,e));sh=(lerp(2.2,-2,sm(0,.6,e)),lerp(.8,-1,e));T=torso(P,cp*.5,cp);p=shoulder(P,cp*.5,cp,sh,1);pu=A(118,66,0)
    v=N(pu-p*A(1,1,0));lo=p*A(1,1,0)+v*np.sqrt(D0**2-13**2);hi=T(16.5,14);g=lerp(lo,hi,e)
    q=N(pu-g);ax=N(Y-q*q[1]);J=body(S,P,cp*.5,cp,cp*.3,both(lambda s:(g+Z*s*5.5,ax,-Z*s,N(A(-1,-.7,s*.12)))),both(lambda s:(A(79,33,s*10),A(-.12,1,0),N(A(.1,1,s*.1)),A(1,.12,0))),dict(dors=e,biceps=e*.4),sh=sh)
    for s in(1,-1):S.cy(g+Z*s*5.5-ax*6.5,g+Z*s*5.5+ax*6.5,1.6,'caoutchouc');[S.cy(g+Z*s*5.5+ax*6.5*k,g+q*13,1.0,'acier') for k in(1,-1)]
    S.cy(g+q*13,pu,.55,'cable');S.cy(pu+A(3,-7,-1.8),pu+A(3,-7,1.8),7,'acier',.5);S.cy(pu+A(3,-7,-2.2),pu+A(3,-7,2.2),2,'accent',.3)
    S.bx(A(-8,36.8,0),(30,3.5,15),'coussin',rd=2);S.bx(A(40,29,0),(78,3,4),'cadre',rd=1)
    for x in(-26,30):S.bx(A(x,14,0),(3,14,3),'cadre');S.bx(A(x,1.6,0),(3,1.6,20),'cadre',rd=1)
    for s in(1,-1):S.bx(A(88.2,38,s*11),(1.4,14,7),'semelle',N(A(1,.12,0)),N(A(-.12,1,0)),.6)
    S.bx(A(95,31,0),(6,2.5,14),'cadre');pile(S,134,150,np.linalg.norm(pu-lo)*-1+np.linalg.norm(pu-g));S.bx(A(121,52,0),(3,24,3),'cadre');return S,J
def leg_ext(e):
    S=Scene();P=A(0,60,0);cp=-14;hipz=9;f=lerp(-103,-6,e);d=D2(f);n=D2(f+90);kn=A(43,61.5,0)
    J=body(S,P,-10,cp,-6,both(lambda s:(A(2,54,s*25),X,N(-Y-Z*s*.3),N(A(-1,0,s*.35)))),both(lambda s:(kn+d*LS+Z*s*9,n,Y+X*.01,d)),dict(quad=e),sh=(-.5,-1))
    siege(S,P,cp,L=33,w=17);S.bx(A(26,46.8,0),(13,3.2,17),'coussin',rd=2)
    r=kn+d*35+n*9.2;S.cy(r-Z*17,r+Z*17,4.6,'coussin',1.2);q=kn-Z*26
    S.cy(q-Z*3,q+Z*3,6,'acier',.5);S.cy(q,r-Z*26,2.2,'cadre');S.cy(r-Z*26,r-Z*16,1.4,'acier');S.bx(A(40,44,-26),(4,15,2.4),'cadre',rd=1);S.bx(A(20,30,-26),(24,2.5,2.4),'cadre',rd=1)
    for s in(1,-1):S.cy(A(-7,54,s*25),A(10,54,s*25),1.5,'caoutchouc');S.cy(A(-6,54,s*25),A(-6,43,s*18),1.2,'cadre')
    return S,J
NEW={'curl-bar':curl_bar,'hammer':hammer,'tri-ext':tri_ext,'db-bench':db_bench,'bench-inc-bb':lambda e:incline(e,1),'bench-inc':lambda e:incline(e,0),'fly':fly,'pec-deck':pec_deck,'pushup':pushup,'ohp-db':ohp_db,'lat-raise':lat_raise,'squat':squat,'rdl':rdl,'deadlift':deadlift,'row-bar':row_bar,'row-cable':row_cable,'leg-ext':leg_ext}
EXO.update(NEW)
for n,a in(('db-bench',60),('bench-inc-bb',60),('bench-inc',60)):exos._F[n]=lambda s,a=a:free_elbow(s,X,a)
exos._F['ohp-db']=lambda s:free_elbow(s,-Y,80,.02)
cf_=lambda y,x=0:A(x,y,0)
CAM.update({'curl-bar':cam(cf_(88,6),40,6,455),'hammer':cam(cf_(88,6),38,6,455),'tri-ext':cam(cf_(100,34),-28,7,570),'db-bench':cam(cf_(66,-14),36,11,480),'bench-inc-bb':cam(cf_(72,-16),52,16,540),'bench-inc':cam(cf_(72,-10),52,14,500),'fly':cam(cf_(64,-14),42,13,500),
 'pec-deck':cam(cf_(94,0),64,13,560),'pushup':cam(cf_(34,74),58,5,440),'ohp-db':cam(cf_(92,8),56,9,510),'lat-raise':cam(cf_(90,4),62,6,470),'squat':cam(cf_(84,-2),27,8,520),'rdl':cam(cf_(80,-4),-38,8,520),'deadlift':cam(cf_(80,0),-40,8,520),'row-bar':cam(cf_(74,0),-42,14,520),'row-cable':cam(cf_(74,48),-32,10,560),'leg-ext':cam(cf_(70,22),34,9,470)})
ACT1={'curl-bar':dict(biceps=1,brach=.5,avbras=.25),'hammer':dict(biceps=.8,brach=1,avbras=.5),'tri-ext':dict(triceps=1,triceps_l=1),'db-bench':dict(pec=1,triceps=.4,triceps_l=.4,delt_a=.5),'bench-inc-bb':dict(pec=1,delt_a=.6,triceps=.5,triceps_l=.5),'bench-inc':dict(pec=1,delt_a=.6,triceps=.4,triceps_l=.4),
 'fly':dict(pec=1,delt_a=.4),'pec-deck':dict(pec=1,delt_a=.35),'pushup':dict(pec=1,triceps=.5,triceps_l=.5,delt_a=.5,abdo=.25),'ohp-db':dict(delt_a=1,delt=1,delt_p=.5,triceps=.28,triceps_l=.28),'lat-raise':dict(delt=1,delt_a=.5,delt_p=.35),
 'squat':dict(quad=1,quad_l=1,quad_m=1,fess=.6,add=.4,lomb=.3),'rdl':dict(isch=1,isch_m=1,fess=.6,lomb=.45),'deadlift':dict(lomb=1,fess=.6,isch=.5,isch_m=.5,trap=.4,dors=.35),'row-bar':dict(dors=1,trap=.5,grand_rond=.6,biceps=.35,brach=.3,lomb=.25,delt_p=.35),'row-cable':dict(dors=1,trap=.5,grand_rond=.6,biceps=.35,brach=.3,delt_p=.35),'leg-ext':dict(quad=1,quad_l=1,quad_m=1)}
CTR1={n:(c[0]+c[9]*0+0,0) for n,c in ()} 
EXO_={k:EXO[k] for k in EXO}
_all=dict(exos._F);[exos._F.pop(k) for k in('bench','pulldown')];exos._smooth();exos._F.update(_all)
LMIN['tri']=min(np.linalg.norm(A(33,189,0)-(EXO['tri-ext'](0)[1][1]['gr'])*A(1,1,0)),999)
CEN={'tri-ext':20,'pushup':70,'row-cable':50,'leg-ext':20,'db-bench':-16,'fly':-16,'bench-inc-bb':-12,'bench-inc':-8}
