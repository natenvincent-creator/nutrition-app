# lot 3 : variantes tres courantes, construites sur les gestes des lots 1 et 2
import exos,lot1,lot2,inspect
from lot2 import *
from lot2 import _all
def var(fn,name,*subs):
    """meme geste, quelques valeurs changees"""
    s=inspect.getsource(fn)
    for a,b in subs:assert s.count(a)>=1,(name,a);s=s.replace(a,b)
    g=dict(vars(lot2));g.update(globals());exec(s,g);return g[fn.__name__]
def rails(S,x,y,H=205,z=47):
    for s in(1,-1):
        S.cy(A(x,6,s*z),A(x,H,s*z),1.4,'acier');S.bx(A(x-9,H/2,s*z),(3,H/2,3),'cadre',rd=1);S.bx(A(x-4,H,s*z),(8,3,3),'cadre',rd=1);S.bx(A(x,2,s*z),(26,2,4),'cadre',rd=1);S.bx(A(x,y,s*z),(3,5.5,2.4),'cadre',rd=.8)
    S.bx(A(x-9,H,0),(3,3,z),'cadre',rd=1)
PEND=lambda P,pp,cp,sh,s:shoulder(P,pp,cp,sh,s)+N(A(.03,-1,s*(.13+AB())))*D0
REPOS=lambda P,pp,cp,sh,s:(PEND(P,pp,cp,sh,s),X,-Z*s,N(A(-1,0,s*.2)))
# ---- pectoraux
def smith_bench(e):
    S=Scene();P=A(0,54.5,0);sh=(-1.8,-1);p=shoulder(P,-95,-84,sh,1);x=-41.5;z=33;b=A(x,lerp(69.0,p[1]+np.sqrt(D0**2-(z-p[2])**2-(x-p[0])**2),e),0)
    J=body(S,P,-95,-84,-88,both(lambda s:(b+Z*s*z,Z,X,exos.pole('smith-bench',s,e))),COUCHE,dict(pec=e,triceps=e*.6),sh=sh);barbell(S,b);banc(S);rails(S,x,b[1]);return S,J
def smith_inc(e):
    S=Scene();P=A(0,55,0);cp=-58;pp=-64;sh=(-1.6,-1);T=torso(P,pp,cp);p=shoulder(P,pp,cp,sh,1);z=32;lo=T(14.6,31.5);x=lo[0];b=A(x,lerp(lo[1],p[1]+np.sqrt(D0**2-(z-p[2])**2-(x-p[0])**2),e),0)
    J=body(S,P,pp,cp,cp+4,both(lambda s:(b+Z*s*z,Z,X,exos.pole('smith-incline',s,e))),both(lambda s:(A(42,7.7,s*19),N(A(1,0,s*.3)),N(A(.4,1,s*.2)))),dict(pec=e,triceps=e*.7),sh=sh);siege(S,P,cp,L=42);barbell(S,b);rails(S,x,b[1]);return S,J
def fly_inc(e):
    S=Scene();P=A(0,55,0);cp=-58;pp=-64;sh=(-1.6,-1);h={}
    for s in(1,-1):
        p=shoulder(P,pp,cp,sh,s);f=np.radians(lerp(84,-9.5,e));r=Y*np.cos(f)+Z*s*np.sin(f);i=Y*np.sin(f)-Z*s*np.cos(f);h[s]=(p+r*59+X*2+i*1.7,X,i,N(-i+X*.15))
    J=body(S,P,pp,cp,cp+4,h,both(lambda s:(A(42,7.7,s*19),N(A(1,0,s*.3)),N(A(.4,1,s*.2)))),dict(pec=e),sh=sh);halteres(S,J,lambda s:X);siege(S,P,cp,L=42);return S,J
def cable_fly(e,low):
    S=Scene();P=A(0,90.9,0);cp=lerp(4,6,e) if low else lerp(10,16,e);sh=(lerp(-1.5,1.5,e),0);h={};c={};py=20 if low else 200
    for s in(1,-1):
        p=shoulder(P,3,cp,sh,s);a=N(X*.12+Z*s*.72-Y*.72) if low else N(X*.12+Z*s+Y*.22);b=N(X*.95+Y*.12-Z*s*.17) if low else N(X*.5-Y*.82-Z*s*.17)
        w=np.arccos(a@b);d=(a*np.sin((1-e)*w)+b*np.sin(e*w))/np.sin(w);v=N(b-a);i=N(v-d*np.dot(v,d));g=p+d*59+i*1.7
        pu=A(-14,py,s*112);q=N(pu-g);ax=N(np.cross(d,i));h[s]=(g,ax,i,N(-i+Y*(.0 if low else .25)-X*.1));c[s]=(g,q,pu,ax)
    J=body(S,P,3,cp,4,h,{1:(A(17,7.7,10),N(X+Z*.1),N(X+Z*.15)),-1:(A(-22,9,-10),N(X-Z*.15-Y*.12),N(X-Z*.15))},dict(pec=e),sh=sh)
    for s in(1,-1):
        g,q,pu,ax=c[s];r=g+q*9
        for k in(1,-1):S.cy(g+ax*k*6,r,.7,'acier')
        S.cy(g-ax*6,g+ax*6,1.6,'caoutchouc');S.cy(r,pu,.55,'cable');y=-4 if low else 4;S.cy(pu-Z*1.8+Y*y,pu+Z*1.8+Y*y,6,'acier',.5)
        x=A(-14,0,s*122);S.bx(x+Y*104,(3.5,104,3.5),'cadre',rd=1);S.bx(x+Y*2,(24,2,8),'cadre',rd=1)
    S.bx(A(-14,209,0),(3.5,3,124),'cadre',rd=1);return S,J
def decline(e,bar):
    S=Scene();cp=-104;pp=-112;P=A(8,66,0);sh=(-1.6,-1);T=torso(P,pp,cp);p=shoulder(P,pp,cp,sh,1);z=33;n='decline' if bar else 'db-decline'
    if bar:lo=T(14.0,23);hi=A(p[0]+1,p[1]+np.sqrt(D0**2-(z-p[2])**2-1),0);b=A(lerp(lo[0],hi[0],1-(1-e)**1.6),lerp(lo[1],hi[1],e),0);h=both(lambda s:(b+Z*s*z,Z,X,exos.pole(n,s,e)))
    else:lo=T(11.5,27);hy=p[1]+np.sqrt(D0**2-1);h=both(lambda s:(A(lerp(lo[0],p[0]+1,1-(1-e)**1.5),lerp(lo[1],hy,e),s*lerp(43,18.5,e**1.25)),N(Z+X*s*.2*(1-e)),X,exos.pole(n,s,e)))
    kn=A(46,81,0);an=A(62,43,0);J=body(S,P,pp,cp,cp+6,h,both(lambda s:(an+Z*s*10,N(A(.75,.65,0)),N(A(.6,1,0)),N(A(-.4,-1,0)))),dict(pec=e,triceps=e*.6),sh=sh)
    cf,cu=rot(cp-4);c=T(-13.4,14);S.bx(c,(46,4,14),'coussin',cu,cf,2);S.bx(c-cf*5,(42,1.2,6),'cadre',cu,cf)
    for q,H in((c+cu*34,0),(c-cu*34,0)):S.cy(A(q[0],2,0),q-cf*5,2.8,'cadre');S.bx(A(q[0],1.6,0),(3,1.6,22),'cadre',rd=1)
    S.bx(A(c[0]+4,6,0),(36,2,2.4),'cadre')
    k=J[1]['kn'];a_=J[1]['an'];mid=(k+a_)/2*A(1,1,0);n_=N(A(-(a_-k)[1],(a_-k)[0],0))
    S.cy(k*A(1,1,0)+A(-7,-11,0)-Z*22,k*A(1,1,0)+A(-7,-11,0)+Z*22,5,'coussin',1.5);r=a_*A(1,1,0)+N(A(.9,.45,0))*9.5+Y*3;S.cy(r-Z*22,r+Z*22,4.6,'coussin',1.5)
    q=k*A(1,1,0)+A(-7,-11,0);S.cy(q,A(q[0],2,0),2.6,'cadre');S.cy(A(q[0],30,0),A(r[0],30,0),2.2,'cadre');S.cy(A(r[0]+3,30,0),r,2.2,'cadre');S.bx(A(q[0],1.6,0),(3,1.6,22),'cadre',rd=1);S.bx(A((q[0]+c[0]-32)/2+20,6,0),(30,2,2.4),'cadre')
    if bar:
        barbell(S,b);x=hi[0]-22;y=hi[1]-9
        for s in(1,-1):S.bx(A(x,y/2,s*41),(3,y/2+4,3),'cadre',rd=1);S.bx(A(x+7,y,s*41),(6,1.2,2.6),'acier',rd=.5);S.bx(A(x+12,y+3,s*41),(1.2,3.6,2.6),'acier',rd=.5);S.bx(A(x+6,1.6,s*41),(22,1.6,3.2),'cadre',rd=1)
        S.bx(A(x,20,0),(2.4,2.4,41),'cadre')
    else:halteres(S,J,lambda s:h[s][1])
    return S,J
pushup_close=var(lot1.pushup,'pushup-close',("s*27),N(X-Z*s*.12)","s*12),N(X-Z*s*.25)"),("N(A(-1,.35,s*.95))","N(A(-1,.35,s*.22))"),("dict(pec=e,triceps=e)","dict(pec=e*.6,triceps=e)"))
def pushup_feet(e):
    S=Scene();h=30;an=A(0,17.5+h,0);sn=lambda y:np.degrees(np.arcsin((y-an[1])/135.3));a=lerp(sn(23),sn(60.4),e);u=D2(a);P=an+u*84.6;pp=90-a;sh=(lerp(-1,1,e),0);a1=sn(60.4);x=shoulder(an+D2(a1)*84.6,90-a1,90-a1,(1,0),1)[0]
    J=body(S,P,pp,pp,pp-24,both(lambda s:(A(x+3,0.8,s*27),N(X-Z*s*.12),-Y,N(A(-1,.35,s*.95)),'plat')),both(lambda s:(an+Z*s*7,N(A(.22,-1,0)),D2(a-90),A(-1,-.2,0))),dict(pec=e,triceps=e),sh=sh)
    S.bx(A(0,h-4,0),(15,4,42),'coussin',rd=2);S.bx(A(0,h-9,0),(7,1.2,38),'cadre')
    for z in(28,-28):S.cy(A(0,2,z),A(0,h-9,z),2.4,'cadre');S.bx(A(0,1.6,z),(18,1.6,3),'cadre',rd=1)
    return S,J
def pushup_knees(e):
    S=Scene();kn=A(0,9.6,0);sn=lambda y:np.degrees(np.arcsin((y-kn[1])/93.3));a=lerp(sn(17),sn(60.4),e);u=D2(a);P=kn+u*42.8;pp=90-a;sh=(lerp(-1,1,e),0);a1=sn(60.4);x=shoulder(kn+D2(a1)*42.8,90-a1,90-a1,(1,0),1)[0]
    J=body(S,P,pp,pp,pp-lerp(18,8,e),both(lambda s:(A(x+3,2.4,s*27),N(X-Z*s*.12),-Y,N(A(-1,.35,s*.95)),'plat')),both(lambda s:(kn+D2(140)*LS+Z*s*(9-4),N(D2(150)),D2(a-90),D2(50))),dict(pec=e,triceps=e),sh=sh);tapis(S,35,78);return S,J
# ---- dos
chinup=var(lot2.pullup,'chinup',("z=33","z=20"),("Z,X,exos.pole('pullup',s,e)","Z,-X,N(A(.75,-1,s*.12))"),("dict(dors=e,biceps=e*.6)","dict(dors=e,biceps=e)"))
row_wide=var(lot1.row_cable,'row-wide',("13**2)","16**2)"),("T(16.5,14)","T(15.6,22)"),("g+Z*s*5.5,ax,-Z*s,N(A(-1,-.7,s*.12))","g+Z*s*33,Z,-Y,N(A(-1,-.15,s*.75))"),("for s in(1,-1):S.cy(g+Z*s*5.5-ax*6.5","S.cy(g-Z*45,g+Z*45,1.4,'acier')\n    for s in(1,-1):S.cy(g+Z*s*26,g+Z*s*44,1.7,'caoutchouc');S.cy(g+Z*s*9,g+q*13,1,'acier');continue;S.cy(g+Z*s*5.5-ax*6.5"))
def row_db2(e):
    S=Scene();th=56;P=A(-21,84,0);sh=(lerp(1.5,-2.2,e),lerp(.5,-.5,e));T=torso(P,50,th);h={}
    for s in(1,-1):p=shoulder(P,50,th,sh,s);lo=p+N(A(.03,-1,s*.06))*D0;hi=T(4,9,s*23.5);h[s]=(lerp(lo,hi,e),N(X+Z*s*.35*(1-e)),-Z*s,N(A(-1,.75,s*.2)))
    J=body(S,P,50,th,38,h,DEB(0,11),dict(dors=e,biceps=e*.4),sh=sh);halteres(S,J,lambda s:h[s][1]);return S,J
# ---- epaules
def seated_ohp(e):
    S=Scene();P=A(0,59.5,0);cp=lerp(-9,-6,sm(.4,1,e));sh=(0,lerp(0,2.2,e));z=25;p=shoulder(P,-6,cp,sh,1);hi=p[1]+np.sqrt(D0**2-(z-p[2])**2-1);b=A(p[0]+lerp(14.5,3,sm(.4,1,e)),lerp(p[1]+2,hi,e),0)
    J=body(S,P,-6,cp,lerp(-13,-3,sm(.4,1,e)),both(lambda s:(b+Z*s*z,Z,X,N(A(.45,-1,s*.35)))),ASSIS(41,18),dict(delt=e,triceps=e*.6),sh=sh);barbell(S,b,r=17.5);siege(S,P,-9,L=30);return S,J
def arnold(e):
    S=Scene();P=A(0,59.5,0);cp=-9;sh=(0,lerp(0,2.2,e));h={};f=np.pi*sm(.05,.8,e)
    for s in(1,-1):
        p=shoulder(P,-6,cp,sh,s);pal=-X*np.cos(f)-Z*s*np.sin(f);h[s]=(A(p[0]+lerp(23,3,e**.8),lerp(p[1]+4,p[1]+np.sqrt(D0**2-1),e),s*(lerp(15.5,19,e)+14*np.sin(np.pi*e))),N(np.cross(Y,pal)),pal,N(A(lerp(.9,.15,sm(0,.5,e)),-1,s*lerp(.05,1,sm(0,.5,e)))))
    J=body(S,P,-6,cp,-2,h,ASSIS(41,18),dict(delt=e,triceps=e*.6),sh=sh);halteres(S,J,lambda s:h[s][1]);siege(S,P,cp,L=36);return S,J
front_raise=var(lot1.lat_raise,'front-raise',("np.radians(18)","np.radians(84)"),("lerp(9,87,e)","lerp(17,88,e)"),("body(S,P,2,4,2","body(S,P,0,0,2"),("shoulder(P,2,4","shoulder(P,0,0"))
def cable_lat(e):
    S=Scene();P=A(0,92.3,0);sh=(0,lerp(-.5,1,e));k=np.radians(14);s=1;p=shoulder(P,2,3,sh,1);o=Z*np.cos(k)+X*np.sin(k);f=np.radians(lerp(-4,87,e));r=N(o*np.sin(f)-Y*np.cos(f)+X*.34*(1-e));i=N(-o*np.cos(f)-Y*np.sin(f));ax=N(np.cross(r,i));g=p+r*61+i*1.7
    J=body(S,P,2,3,2,{1:(g,ax,i,N(A(-.6,0,.0)-i*.4)),-1:REPOS(P,2,3,sh,-1)},DEB(),dict(delt=e),sh=sh);pu=A(16,14,-74);q=N(pu-g);r_=g+q*9
    for j in(1,-1):S.cy(g+ax*j*6,r_,.7,'acier')
    S.cy(g-ax*6,g+ax*6,1.6,'caoutchouc');S.cy(r_,pu,.55,'cable');S.cy(pu-X*1.8-Y*3,pu+X*1.8-Y*3,6,'acier',.5);S.bx(A(16,10,-82),(4,3,8),'cadre');pile(S,16,190,np.linalg.norm(pu-g)-CL0,z=-104);return S,J
CL0=0
def shrug_bar(e):return hinge(A(0,92.3,0),0,26,12.8,DEB(),dict(trap=e),3,sh=(0,lerp(-1.5,5.5,e)))[:2]
# ---- bras
def incline_curl(e):
    S=Scene();P=A(0,55,0);cp=-40;pp=-46;sh=(-1,-1);h={};axs={};up=np.radians(lerp(0,5,sm(.6,1,e)));a=up+np.radians(lerp(8,132,e));d=A(np.sin(a),-np.cos(a),0);fl=A(np.cos(a),np.sin(a),0)
    for s in(1,-1):p=shoulder(P,pp,cp,sh,s);el=p+N(A(np.sin(up),-np.cos(up),s*.27))*LU;t=sm(.2,.75,e);c_,k_=np.cos(t*np.pi/2),np.sin(t*np.pi/2);dz=N(d+Z*s*(lerp(.2,.05,e)+.16*np.sin(np.pi*e)));ax=-np.cross(d,Z)*c_+Z*s*k_;ax=N(ax-dz*np.dot(ax,dz));pal=N(-Z*s*c_+fl*k_);m=N(np.cross(ax,dz));m=m if m@pal>0 else -m;axs[s]=ax;h[s]=(el+dz*(LF+LG)+m*1.7,ax,pal,N(el-(p+el+dz*LF)/2))
    J=body(S,P,pp,cp,cp+10,h,both(lambda s:(A(42,7.7,s*17),N(A(1,0,s*.3)),N(A(.4,1,s*.2)))),dict(biceps=e),sh=sh);halteres(S,J,lambda s:axs[s]);siege(S,P,cp,L=40,w=12);return S,J
def hammer_cable(e):
    S=Scene();P=A(0,92.3,0);sh=(-.6,-.6);p=shoulder(P,0,-3,sh,1);up=np.radians(lerp(13,14,sm(.6,1,e)));a=up+np.radians(lerp(20,124,e));h={};ax=A(np.cos(a),np.sin(a),0)
    for s in(1,-1):el=A(p[0]+np.sin(up)*LU,p[1]-np.cos(up)*LU,s*p[2]);d=N(A(np.sin(a),-np.cos(a),-s*.3));i=N(-Z*s-d*np.dot(-Z*s,d));h[s]=(el+d*(LF+LG)+i*1.7,ax,i,N(A(-.7,-1,0)))
    J=body(S,P,0,-3,0,h,DEB(),dict(biceps=e*.8),sh=sh);m=(J[1]['gr']+J[-1]['gr'])/2;pu=A(62,14,0);q=N(pu-m);r=m+q*16;corde(S,J,r,lambda s:-ax if ax@q<0 else ax);S.cy(r-q*2,r+q*2,1.6,'acier');S.cy(r,pu,.55,'cable');poulie(S,pu+A(3,-4,0));S.bx(A(70,10,0),(10,3,4),'cadre');pile(S,84,205,np.linalg.norm(pu-m)-HC0);return S,J
HC0=0
def tri_uni(e):
    S=Scene();P=A(-8,91.8,0);cp=8;sh=(0,-1.2);p=shoulder(P,3,cp,sh,1);el=p+D2(-84)*LU;a=np.radians(lerp(103,8,e));d=A(np.sin(a),-np.cos(a),0);fl=A(np.cos(a),np.sin(a),0);g=el+d*(LF+LG-.2)-fl*1.7
    J=body(S,P,3,cp,6,{1:(g,Z,-fl,N(A(-1,-.8,0))),-1:REPOS(P,3,cp,sh,-1)},DEB(-2),dict(triceps=e),sh=sh);px=33;H=196;top=A(px,H-7,g[2]);q=N(top-g);r=g+q*9
    for k in(1,-1):S.cy(g+Z*k*6,r,.7,'acier')
    S.cy(g-Z*6,g+Z*6,1.6,'caoutchouc');S.cy(r,top,.55,'cable');poulie(S,A(px+7,H-3,g[2]));S.bx(A(66,H+5,g[2]),(36,3,4),'cadre',rd=1);pile(S,92,H+4,np.linalg.norm(top-g)-TU0,z=g[2]);return S,J
TU0=0
def tri_overhead_cable(e):
    S=Scene();P=A(0,89.7,0);cp=24;pp=16;sh=(1,2.5);p=shoulder(P,pp,cp,sh,1);u=D2(lerp(66,62,e));a=lerp(172,60,e);h={};d0=D2(a);ax=D2(a+90)
    for s in(1,-1):el=p*A(1,1,s)+N(u-Z*s*.16)*LU;d=N(d0-Z*s*lerp(.22,.02,e));i=N(-Z*s-d*np.dot(-Z*s,d));h[s]=(el+d*(LF+LG)+i*1.7,ax,i,N(A(.6,.8,0)))
    J=body(S,P,pp,cp,14,h,{1:(A(22,7.7,10),X,N(X+Z*.1)),-1:(A(-20,9,-10),N(X-Y*.12),X)},dict(triceps=e),sh=sh);m=(J[1]['gr']+J[-1]['gr'])/2;pu=A(-70,176,0);q=N(pu-m);r=m+q*17
    corde(S,J,r,lambda s:ax if ax@q>0 else -ax);S.cy(r-q*2,r+q*2,1.6,'acier');S.cy(r,pu,.55,'cable');poulie(S,pu+A(-5,3,0));S.bx(A(-82,179,0),(12,3,4),'cadre');pile(S,-98,205,np.linalg.norm(pu-m)-TO0);return S,J
TO0=0
def nuque(e,ezb):
    S=Scene();P=A(0,59.5,0);cp=-5;sh=(0,2);p=shoulder(P,-4,cp,sh,1);el=p+D2(lerp(84,87,e))*LU;a=lerp(212,92,e);d=D2(a);pal=D2(a-90)
    if ezb:bar=el+d*(LF+LG-.2)+pal*1.7;bar[2]=0;k=ez(S,bar,d);h=both(lambda s:(*k(s,16.5),pal,N(A(.6,1,s*.05))))
    else:
        g=el+d*(LF+LG)*.96;g[2]=0;ax=D2(a-90);h=both(lambda s:(g+Z*s*5.5,ax,N(-Z*s+Y*.2),N(A(.6,1,s*.35))));c_=g-Y*9;S.cy(c_-Y*7,c_+Y*7,1.5,'acier')
        for s in(1,-1):S.cy(c_+Y*s*6,c_+Y*s*12.5,7.6,'caoutchouc',.8);S.cy(c_+Y*s*12.4,c_+Y*s*13,3,'acier',.2)
    J=body(S,P,-4,cp,4,h,ASSIS(41,16),dict(triceps=e),sh=sh);siege(S,P,cp,L=24);return S,J
def kickback(e):
    S=Scene();th=60;P=A(-21,84.4,0);sh=(-1,-.5);cf,cu=rot(th);h={};ua=208;a=lerp(296,214,e);d=D2(a);ax=D2(a+90)
    for s in(1,-1):p=shoulder(P,54,th,sh,s);el=p+N(D2(ua)+Z*s*(.26+AB()))*LU;h[s]=(el+d*(LF+LG)-Z*s*1.7,ax,-Z*s,N(A(-.45,1,s*.1)))
    J=body(S,P,54,th,40,h,DEB(0,11),dict(triceps=e),sh=sh);halteres(S,J,lambda s:ax);return S,J
dips_tri=var(lot2.dips,'dips-tri',("lerp(27,D0","lerp(43,D0"),("cp=lerp(24,14,e)","cp=lerp(7,3,e)"),("lerp(9,3,e)-p[0]","lerp(5,1,e)-p[0]"),("s*27),X,-Y,N(A(-1,.15,s*.55))","s*25),X,-Y,N(A(-1,.15,s*.12))"),("s*27","s*25"),("dict(pec=e,triceps=e*.7)","dict(pec=e*.4,triceps=e)"))
# ---- jambes
def rdl_db(e):
    S=Scene();t=1-e;th=lerp(1,70,t);P=A(lerp(0,-25,t),lerp(90.8,85.3,t**1.3),0);sh=(0,-1.5);p=shoulder(P,th*.93,th,sh,1);x=lerp(18.0,14.5,t);y=p[1]-np.sqrt(D0**2-(x-p[0])**2-4)
    J=body(S,P,th*.93,th,th*.72,both(lambda s:(A(x,y,s*20),Z,-X,N(A(-1,0,s*.25)))),DEB(0,10),dict(isch=e,fess=.5+.5*e),sh=sh);halteres(S,J,lambda s:Z);return S,J
def sumo(e):
    th=lerp(43,0,sm(.22,1,e));x=lerp(7,0,sm(.25,1,e));y=lerp(SUY,87.4,1-(1-e)**2.1);P=A(0,y,0);P[0]=x-shoulder(P,th*.93,th,(0,-1.5),1)[0]
    return hinge(P,th,13,lerp(9,12.6,sm(.3,1,e)),both(lambda s:(A(0,7.7,s*35),N(A(.75,0,s*.62)),N(A(.75,.12,s*.8)))),dict(fess=.5+.5*e,isch=e,quad=e),th*.6,r=22)[:2]
SUY=55
def bw_squat(e):
    S=Scene();t=1-e;P=A(lerp(0,-22,t**.9),lerp(92.3,46,t),0);c=lerp(0,37,t);h={};f=np.radians(lerp(10,88,sm(0,.75,t)))
    for s in(1,-1):p=shoulder(P,c*.8,c,(0,0),s);r=X*np.sin(f)-Y*np.cos(f);i=N(-Y*np.sin(f)-X*np.cos(f));h[s]=(p+r*56+Z*s*lerp(3,-4,sm(0,.6,t))+i*2.5,r,i,N(-Y*np.sin(f)-X*np.cos(f)+Z*s*.5),'plat')
    J=body(S,P,c*.8,c,c*.3,h,both(lambda s:(A(0,7.7,s*15),N(A(1,0,s*.42)),N(A(1,.1,s*.5)))),dict(quad=e,fess=.7+.3*e),sh=(0,0));return S,J
def smith_squat(e):
    S=Scene();t=1-e;P=A(lerp(3,-15,t),lerp(91.4,46,t),0);f=lambda c:torso(P,c*.8,c)(-10.6,39.6);lo,hi=-9,60
    for _ in range(26):c=(lo+hi)/2;lo,hi=(c,hi) if f(c)[0]<-7 else (lo,c)
    bar=f(c);J=body(S,P,c*.8,c,c*.35,both(lambda s:(bar+Z*s*36,Z,N(A(1,-.25,0)),N(A(-.75,-1,s*.1)))),both(lambda s:(A(13,7.7,s*15),N(A(1,0,s*.42)),N(A(1,.1,s*.5)))),dict(quad=e,fess=.7+.3*e),sh=(-1.5,.8));barbell(S,bar,r=17.5);rails(S,bar[0],bar[1]);return S,J
def front_squat(e):
    S=Scene();t=1-e;P=A(lerp(-3,-21,t**.9),lerp(92.0,45.5,t),0);f=lambda c:torso(P,c*.8,c)(11.6,38.2);lo,hi=-8,60
    for _ in range(26):c=(lo+hi)/2;lo,hi=(c,hi) if f(c)[0]<lerp(8,7,t) else (lo,c)
    bar=f(c);J=body(S,P,c*.8,c,c*.25,both(lambda s:(bar+Z*s*25,Z,Y,N(A(1,.12,s*.12)))),both(lambda s:(A(0,7.7,s*16),N(A(1,0,s*.45)),N(A(1,.1,s*.55)))),dict(quad=e,fess=.7+.3*e),sh=(1.5,1.5));barbell(S,bar,r=17.5);return S,J
def lunge_move(e,rev,bar=0):
    """e=0 fente basse, e=1 debout ; rev=0 : pas avant, le pied avant revient ; 1 : pas arriere, le pied arriere revient ; 2 : marchee, la jambe arriere passe devant"""
    S=Scene();q=sm(.22,.95,e);t=1-e;x0=-21 if rev else -40;P=A(lerp(-22,-1,q) if rev else lerp(-1,-41,q),lerp(53,92.0,1-t**1.35),0);cp=lerp(8,1,e);sh=(0,-1.5);h={}
    for s in(1,-1):h[s]=REPOS(P,cp*.6,cp,sh,s)
    up=9*np.sin(np.pi*q);fr=A(9 if rev else lerp(30,-41,q),7.7+(0 if rev else up),lerp(9,10,q));ff0=N(A(1,0,.08))
    g=lerp(68,0,q);ff=D2(-g);bk=A(lerp(-67,-1,q)+0,3.4,-9) if rev else A(lerp(-46,-30,q),3.4,-9);ank=bk-ff*13+D2(90-g)*4.2+Y*(up if rev else 0)
    if rev==2:g=lerp(68,16,q);ff=D2(-g);ank=lerp(A(-67,3.4,-9)-D2(-68)*13+D2(22)*4.2,A(33,56,-9),q)
    if bar:sh=(-1.5,.8);br=torso(P,cp*.6,cp)(-10.6,39.6);h=both(lambda s:(br+Z*s*36,Z,N(A(1,-.25,0)),N(A(-.75,-1,s*.1))))
    ft={1:(fr,ff0,N(A(1,.1,.12))),-1:(ank,ff,N(A(1,-.35*(1-q),0)),-D2(90-g))}
    J=body(S,P,cp*.6,cp,cp*.4,h,ft,dict(quad=e,fess=.7+.3*e),sh=sh)
    if bar:barbell(S,br,r=17.5)
    else:halteres(S,J,lambda s:X)
    return S,J
def barbell_lunge(e):
    S=Scene();t=1-e;P=A(lerp(-3,-1,t),lerp(84.2,53,t),0);cp=lerp(3,6,t);bar=torso(P,cp*.6,cp)(-10.6,39.6);g=lerp(35,68,t);ff=D2(-g)
    J=body(S,P,cp*.6,cp,cp*.4,both(lambda s:(bar+Z*s*36,Z,N(A(1,-.25,0)),N(A(-.75,-1,s*.1)))),{1:(A(30,7.7,9),N(A(1,0,.08)),N(A(1,.1,.12))),-1:(A(-46,3.4,-9)-ff*13+D2(90-g)*4.2,ff,N(A(1,-.35,0)),-D2(90-g))},dict(quad=e,fess=.7+.3*e),sh=(-1.5,.8));barbell(S,bar,r=17.5);return S,J
def glute_bridge(e):
    S=Scene();cp=lerp(-88,-121,e);pp=lerp(-88,-125,e);pv=A(-50,15,0);P=A(0,0,0);P=pv-(shoulder(P,pp,cp,(0,0),1)*A(1,1,0))
    J=body(S,P,pp,cp,-88,both(lambda s:(A(1,2.2,s*25),X,-Y,N(A(0,.6,s*.6)),'plat')),both(lambda s:(A(35,9.3,s*13),N(A(1,0,s*.12)),N(A(0,1,s*.1)))),dict(fess1=1.,fess=.95+.6*e,isch=e*.6),sh=(0,0));tapis(S,-14,92);return S,J
# ---- abdominaux
hang_leg=var(lot2.knee_raise,'hang-leg',("k=A(np.cos(a),np.sin(a),0)*LT","k=A(np.cos(a),np.sin(a),0)*LT*1.0"),("lerp(-86,24,e)","lerp(-86,2,e)"),("lerp(-92,-82,e)","lerp(-92,-7,e)"))
def roman(e):
    S=Scene();P=A(0,104,0);cp=-3;pp=lerp(-2,-22,e);sh=(0,3.5);p=shoulder(P,pp,cp,sh,1);ey=p[1]-28.6;a=np.radians(lerp(-88,-2,e));b=np.radians(lerp(-93,-12,e));an=P+A(np.cos(a),np.sin(a),0)*LT+A(np.cos(b),np.sin(b),0)*(LS-.05)
    J=body(S,P,pp,cp,4,both(lambda s:(A(p[0]+34.5,ey+5.5,s*24),N(Y+X*.15),-Z*s,N(A(-.6,-1,s*.15)))),both(lambda s:(an+Z*s*7,N(A(np.cos(b+1.2),np.sin(b+1.2),0)),N(A(-np.sin(a),np.cos(a),0)),A(np.cos(b),np.sin(b),0))),dict(),sh=sh)
    S.bx(A(-15,p[1]-14,0),(3.5,26,14),'coussin',rd=2);S.bx(A(-22,82,0),(3.5,82,5),'cadre',rd=1)
    for s in(1,-1):
        S.bx(A(p[0]+13,ey-7.6,s*22),(18,2.8,5.5),'coussin',rd=1.6);S.bx(A(p[0]-2,ey-12,s*22),(32,1.8,2.2),'cadre',rd=.8);S.cy(A(p[0]+34.5,ey-11,s*24),J[s]['gr']+N(Y+X*.15)*7,1.5,'caoutchouc');S.bx(A(-22,ey-12,s*12),(2.2,2.2,12),'cadre');S.bx(A(-4,2,s*30),(36,2,3),'cadre',rd=1)
    S.bx(A(-22,2,0),(3.5,2,33),'cadre',rd=1);return S,J
NEW={'smith-bench':smith_bench,'smith-incline':smith_inc,'fly-inc':fly_inc,'cable-fly-low':lambda e:cable_fly(e,1),'cable-fly-high':lambda e:cable_fly(e,0),'decline':lambda e:decline(e,1),'db-decline':lambda e:decline(e,0),'pushup-close':pushup_close,'pushup-feet':pushup_feet,'pushup-knees':pushup_knees,'chinup':chinup,'row-wide':row_wide,'row-db2':row_db2,'seated-ohp':seated_ohp,'arnold':arnold,'front-raise':front_raise,'cable-lat':cable_lat,'shrug-bar':shrug_bar,
 'incline-curl':incline_curl,'hammer-cable':hammer_cable,'tri-uni':tri_uni,'tri-overhead-cable':tri_overhead_cable,'tri-over':lambda e:nuque(e,0),'ez-overhead':lambda e:nuque(e,1),'kickback':kickback,'dips-tri':dips_tri,'rdl-db':rdl_db,'sumo-dl':sumo,'bw-squat':bw_squat,'smith-squat':smith_squat,'front-squat':front_squat,'lunge-rev':lambda e:lunge_move(e,1),'lunge-walk':lambda e:lunge_move(e,2),'barbell-lunge':lambda e:lunge_move(e,0,1),'glute-bridge':glute_bridge,'hang-leg':hang_leg,'roman-raise':roman}
EXO.update(NEW)
_f=dict(exos._F);exos._F.clear()
for n,a in(('smith-bench',62),('smith-incline',60),('decline',60),('db-decline',60)):exos._F[n]=lambda s,a=a:free_elbow(s,X,a)
exos._smooth();exos._F.update(_f)
lo,hi=40,75
for _ in range(22):
    SUY=(lo+hi)/2;y=EXO['sumo-dl'](0)[1][1]['gr'][1];lo,hi=(SUY,hi) if y<22 else (lo,SUY)
_g=lambda n,k=1:EXO[n](0)[1][k]['gr'];_m=lambda n:(_g(n)+_g(n,-1))/2
CL0=np.linalg.norm(A(16,14,-74)-_g('cable-lat'));HC0=np.linalg.norm(A(62,14,0)-_m('hammer-cable'));TU0=np.linalg.norm(A(33,189,_g('tri-uni')[2])-_g('tri-uni'));TO0=np.linalg.norm(A(-70,176,0)-_m('tri-overhead-cable'))
c=lambda y,x,yaw,p,d:cam(A(x,y,0),yaw,p,d);C1,C2=lot1.CAM,lot2.CAM
CAM.update({'smith-bench':c(84,-26,50,14,640),'smith-incline':c(98,-20,52,10,650),'fly-inc':c(72,-10,46,13,500),'cable-fly-low':c(104,0,72,8,640),'cable-fly-high':c(104,0,72,8,640),'decline':c(68,0,48,16,560),'db-decline':c(66,4,46,14,520),'pushup-close':CAM['pushup'],'pushup-feet':c(36,74,58,6,450),'pushup-knees':c(34,40,52,7,400),'chinup':CAM['pullup'],'row-wide':c(74,48,-36,14,560),'row-db2':CAM['row-bar'],'seated-ohp':c(96,4,48,8,540),'arnold':c(92,8,50,8,510),'front-raise':c(90,14,42,6,480),'cable-lat':c(96,8,68,6,560),'shrug-bar':c(92,0,-148,8,470),
 'incline-curl':c(72,-8,44,9,480),'hammer-cable':CAM['cable-curl'],'tri-uni':CAM['tri-ext'],'tri-overhead-cable':c(104,-24,28,6,600),'tri-over':c(96,-2,-36,6,510),'ez-overhead':c(96,-2,-36,8,510),'kickback':c(74,-16,-30,9,460),'dips-tri':c(108,-2,-140,6,610),'rdl-db':CAM['rdl'],'sumo-dl':c(80,0,48,8,520),'bw-squat':c(84,0,30,7,480),'smith-squat':c(100,0,32,7,640),'front-squat':c(84,-2,36,7,520),'lunge-rev':c(80,-22,32,8,500),'lunge-walk':c(80,-16,32,8,500),'barbell-lunge':c(80,-4,34,9,520),'glute-bridge':c(26,-12,24,9,420),'hang-leg':c(120,10,36,2,690),'roman-raise':c(100,14,38,4,600)})
_p=dict(pec=1,delt_a=.5,triceps=.4,triceps_l=.4);_c=dict(CAM=0)
ACT1={'smith-bench':_p,'smith-incline':dict(_p,delt_a=.6),'fly-inc':dict(pec=1,delt_a=.5),'cable-fly-low':dict(pec=1,delt_a=.5),'cable-fly-high':dict(pec=1,delt_a=.35),'decline':_p,'db-decline':_p,'pushup-close':dict(tr,pec=.5,delt_a=.4,abdo=.25),'pushup-feet':dict(_p,abdo=.25,delt_a=.6),'pushup-knees':dict(_p,abdo=.2),'chinup':dict(dors=1,grand_rond=.6,biceps=.7,brach=.5,trap=.3),'row-wide':dict(dors=1,trap=.7,grand_rond=.6,delt_p=.5,biceps=.3),'row-db2':dict(dors=1,trap=.5,grand_rond=.6,biceps=.35,brach=.3,lomb=.25,delt_p=.35),
 'seated-ohp':lot2.ACT1['ohp'],'arnold':dict(delt_a=1,delt=1,delt_p=.4,triceps=.28,triceps_l=.28),'front-raise':dict(delt_a=1,delt=.5,pec=.25),'cable-lat':dict(delt=1,delt_a=.4,delt_p=.35),'shrug-bar':dict(trap=1),'incline-curl':dict(biceps=1,brach=.5,avbras=.2),'hammer-cable':dict(biceps=.8,brach=1,avbras=.5),'tri-uni':tr,'tri-overhead-cable':tr,'tri-over':tr,'ez-overhead':tr,'kickback':dict(tr,delt_p=.25),'dips-tri':dict(tr,pec=.45,delt_a=.4),
 'rdl-db':dict(isch=1,isch_m=1,fess=.6,lomb=.45),'sumo-dl':dict(fess=1,quad=.7,quad_l=.7,quad_m=.7,add=.7,isch=.5,isch_m=.5,lomb=.4,trap=.3),'bw-squat':dict(q4,fess=.6),'smith-squat':dict(q4,fess=.6),'front-squat':dict(q4,fess=.5),'lunge-rev':dict(q4,fess=.6),'lunge-walk':dict(q4,fess=.6),'barbell-lunge':dict(q4,fess=.6),'glute-bridge':dict(fess=1,isch=.4,isch_m=.4),'hang-leg':dict(abdo=1,obl=.3),'roman-raise':dict(abdo=1,obl=.3)}
CEN={'row-wide':50,'hammer-cable':30,'tri-uni':20,'tri-overhead-cable':-25,'pushup-close':70,'pushup-feet':70,'pushup-knees':35,'smith-bench':-20,'decline':10,'db-decline':10,'lunge-rev':-20,'lunge-walk':-20}
