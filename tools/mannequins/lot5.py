# lot 5 : haut du corps, priorite 3 (variantes et gestes propres)
import exos,lot1,lot2,lot3,lot4,inspect
from lot4 import *
def v5(fn,name,*subs,src=None):
    """comme lot3.var, mais connait aussi les outils du lot 4 ; accepte une source deja modifiee"""
    s=src or inspect.getsource(fn)
    for a,b in subs:assert s.count(a)>=1,(name,a);s=s.replace(a,b)
    g=dict(vars(lot2));g.update(vars(lot3));g.update(vars(lot4));g.update(globals());exec(s,g);return g[fn.__name__]
def disque(S,c,ax,r=14,e=2.4):
    S.cy(c-ax*e,c+ax*e,r,'caoutchouc',1);S.cy(c-ax*(e+.15),c+ax*(e+.15),r*.7,'accent',.2);S.cy(c-ax*(e+.3),c+ax*(e+.3),r*.62,'caoutchouc',.4);S.cy(c-ax*(e+.6),c+ax*(e+.6),3,'acier',.3)
def lest(S,P):
    """disque pendu a la ceinture"""
    c=P+A(15,-44,0);disque(S,c,X,13)
    for s in(1,-1):S.cy(c+Y*11,P+A(9,3,s*9),.8,'acier')
def etrier(S,g,q,ax,pu):
    r=g+q*9
    for k in(1,-1):S.cy(g+ax*k*6,r,.7,'acier')
    S.cy(g-ax*6,g+ax*6,1.6,'caoutchouc');S.cy(r,pu,.55,'cable')
def plat_banc(S,x,h,w=42,l=15):
    S.bx(A(x,h-4,0),(l,4,w),'coussin',rd=2);S.bx(A(x,h-9,0),(7,1.2,w-4),'cadre')
    for z in(w-14,14-w):S.cy(A(x,2,z),A(x,h-9,z),2.4,'cadre');S.bx(A(x,1.6,z),(18,1.6,3),'cadre',rd=1)
def slerp(a,b,t):w=np.arccos(np.clip(a@b,-1,1));return (a*np.sin((1-t)*w)+b*np.sin(t*w))/np.sin(w)
# ---- pectoraux
chest_dec=lambda e:mach(e,-10,lambda p0,p1,T:(T(15.5,22),p1+D2(-30)*60),78,1,(33,27),lambda s,e:Z,lambda s,e:D2(-20),lambda s,e:N(A(-.3,-.5,s*1)),lambda e:dict(pec=e,triceps=e*.6),((-1.6,-1),(-1.6,-1)))
fly_dec=v5(lot3.decline,'fly-dec',("else:lo=T(11.5,27);hy=p[1]+np.sqrt(D0**2-1);h=both(lambda s:(A(lerp(lo[0],p[0]+1,1-(1-e)**1.5),lerp(lo[1],hy,e),s*lerp(43,18.5,e**1.25)),N(Z+X*s*.2*(1-e)),X,exos.pole(n,s,e)))",
 "else:\n        f=np.radians(lerp(84,-9.5,e));Rr=lambda s:Y*np.cos(f)+Z*s*np.sin(f);Ii=lambda s:Y*np.sin(f)-Z*s*np.cos(f);h=both(lambda s:(shoulder(P,pp,cp,sh,s)+Rr(s)*59+X*2+Ii(s)*1.7,X,Ii(s),N(-Ii(s)+X*.15)))"))
def dips_assist(e):
    S=Scene();cp=lerp(20,10,e);H=128;d=lerp(27,D0-1.2,e);sh=(1,lerp(3,-.5,e));p=shoulder(A(0,0,0),cp*.8,cp,sh,1);P=A(lerp(9,3,e)-p[0],H+d-p[1],0)
    J=body(S,P,cp*.8,cp,cp*.5,both(lambda s:(A(0,H,s*27),X,-Y,N(A(-1,.15,s*.45)))),both(lambda s:(P+A(3-39,-41.5,s*8),N(A(-1,-.15,0)),N(A(1,-.1,0)),N(A(-.2,1,0)))),dict(pec=e*.6,triceps=e),sh=sh);k=xy(J[1]['kn']);c=k+A(-9,-9.3,0)
    S.bx(c,(17,3.5,14),'coussin',rd=2);S.bx(A((c[0]+52)/2,c[1]-6,0),((52-c[0])/2+4,2.4,3),'cadre',rd=.8);S.bx(A(52,c[1]-6,0),(4,8,6),'cadre',rd=1)
    for s in(1,-1):
        S.cy(A(52,4,s*4),A(52,170,s*4),1.4,'acier');S.cy(A(-14,H,s*27),A(40,H,s*27),2.0,'acier');S.cy(A(38,3,s*27),A(38,H,s*27),2.2,'cadre');S.bx(A(16,2,s*27),(36,2,4),'cadre',rd=1)
    S.bx(A(38,60,0),(2,2,27),'cadre');S.bx(A(52,170,0),(4,3,10),'cadre',rd=1);S.bx(A(52,2,0),(26,2,5),'cadre',rd=1);pile(S,74,160,lerp(22,0,e));return S,J
def pushup_incl(e):
    S=Scene();h=40;an=A(0,17.5,0);sn=lambda y:np.degrees(np.arcsin((y-17.5)/135.3));at=sn(h+59);a=lerp(sn(h+21),at,e);u=D2(a);P=an+u*84.6;pp=90-a;sh=(lerp(-1,1,e),0);x=shoulder(an+D2(at)*84.6,90-at,90-at,(1,0),1)[0]+9
    J=body(S,P,pp,pp,pp-14,both(lambda s:(A(x,h+.8,s*25),N(X-Z*s*.12),-Y,N(A(-1,.35,s*.95)),'plat')),both(lambda s:(an+Z*s*7,N(A(.22,-1,0)),D2(a-90),A(-1,-.2,0))),dict(pec=e,triceps=e),sh=sh);plat_banc(S,x+4,h,44,17);return S,J
pushup_dia=v5(lot1.pushup,'pushup-dia',("s*27),N(X-Z*s*.12)","s*6.5),N(X-Z*s*.55)"),("N(A(-1,.35,s*.95))","N(A(-1,.35,s*.45))"),("dict(pec=e,triceps=e)","dict(pec=e*.6,triceps=e)"))
pushup_w=v5(lot1.pushup,'pushup-weighted',("sh=sh);return S,J","sh=sh);cf,cu=rot(pp);disque(S,torso(P,pp,pp)(-14.5,25),cf,17);return S,J"))
def pullover(e):
    S=Scene();P=A(0,54.5,0);cp=-84;sh=(lerp(-.5,-1.5,e),lerp(3,-.5,e));p=shoulder(P,-95,cp,sh,1);d=D2(lerp(196,97,e));g=xy(p)+d*59;ax=D2(lerp(196,97,e)-90)
    J=body(S,P,-95,cp,-88,both(lambda s:(g+Z*s*5.5,ax,N(-Z*s+d*.3),N(A(-.3,.5,s*1)))),COUCHE,dict(dors=e,pec=e),sh=sh);banc(S);c_=g+d*9.5;S.cy(c_-d*7,c_+d*7,1.5,'acier')
    for s in(1,-1):S.cy(c_+d*s*6,c_+d*s*12.5,7.6,'caoutchouc',.8);S.cy(c_+d*s*12.4,c_+d*s*13,3,'acier',.2)
    return S,J
def floor_press(e):
    S=Scene();P=A(0,12.8,0);cp=-88;sh=(-1.8,-1);p=shoulder(P,-88,cp,sh,1);h={}
    for s in(1,-1):h[s]=(A(lerp(p[0]+12,p[0]+1.5,1-(1-e)**1.5),lerp(38.8,p[1]+np.sqrt(D0**2-1),e),s*lerp(41,18.5,e**1.25)),N(Z+X*s*.22*(1-e)),X,N(A(.75,-1,s*1.1)))
    J=body(S,P,-88,cp,-88,h,both(lambda s:(A(47,9.3,s*12),N(A(1,0,s*.12)),N(A(0,1,s*.1)))),dict(pec=e,triceps=e),sh=sh);halteres(S,J,lambda s:h[s][1]);tapis(S,-10,92);return S,J
chest_conv=v5(lot2.chest_press,'chest-press-conv',("s*lerp(33,29,e)","s*lerp(36,13,e)"))
# ---- dos
_nt=("(A(0,H,s*z),Z,X,exos.pole('pullup',s,e))","(A(0,H,s*z),X,-Z*s,N(A(.7,-1,s*.25)))")
pullup_n=v5(lot2.pullup,'pullup-neutral',("z=33","z=17"),_nt,("S.cy(A(0,H,-66),A(0,H,66),1.6,'acier')","S.cy(A(13,H,-66),A(13,H,66),1.6,'acier');[S.cy(A(13,H,s*17),A(-9,H,s*17),1.6,'caoutchouc') for s in(1,-1)]"),("S.bx(A(0,H/2,s*68)","S.bx(A(13,H/2,s*68)"))
pullup_w=v5(lot2.pullup,'pullup-weighted',("S.cy(A(0,H,-66)","lest(S,P);S.cy(A(0,H,-66)"))
dips_w=v5(lot2.dips,'dips-weighted',("lerp(27,D0","lerp(43,D0"),("cp=lerp(24,14,e)","cp=lerp(7,3,e)"),("lerp(9,3,e)-p[0]","lerp(5,1,e)-p[0]"),("s*27),X,-Y,N(A(-1,.15,s*.55))","s*25),X,-Y,N(A(-1,.15,s*.12))"),("s*27","s*25"),("dict(pec=e,triceps=e*.7)","dict(pec=e*.4,triceps=e)"),("    for s in(1,-1):\n        S.cy(A(-34","    lest(S,P)\n    for s in(1,-1):\n        S.cy(A(-34"))
row_yates=v5(lot1.row_bar,'row-yates',("th=56;P=A(-21,84,0)","th=42;P=A(-16,85.5,0)"),("z=26","z=21"),("shoulder(P,50,","shoulder(P,38,"),("torso(P,50,","torso(P,38,"),("body(S,P,50,th,38","body(S,P,38,th,26"),("T(14.0,6)","T(14.2,1)"),("-X if e<.4 else N(A(-1,-.4,0)),N(A(-1,.55,s*.35))","N(X+Y*.3*e),N(A(-1,.2,s*.1))"),("biceps=e*.4","biceps=e*.8"))
def pendlay(e):
    S=Scene();th=80;z=28;t=sm(.12,1,e);sh=(lerp(1.5,-2.2,e),lerp(.5,-.5,e));lo,hi=55,92
    for _ in range(24):
        y=(lo+hi)/2;p=shoulder(A(-25,y,0),76,th,(1.5,.5),1);lo,hi=(y,hi) if p[1]-np.sqrt(D0**2-(z-p[2])**2-2)<22.5 else (lo,y)
    P=A(-25,y,0);p=shoulder(P,76,th,sh,1);bar=lerp(A(p[0]+1.5,22.5,0),torso(P,76,th)(14.0,11),t)
    J=body(S,P,76,th,58,both(lambda s:(bar+Z*s*z,Z,-X if e<.4 else N(A(-1,-.4,0)),N(A(-1,.55,s*.45)))),DEB(0,12),dict(dors=e,biceps=e*.4),sh=sh);barbell(S,bar,r=21.5);return S,J
smith_row=v5(lot1.row_bar,'smith-row',("lo=A(p[0]+1.5,p[1]-np.sqrt(D0**2-(z-p[2])**2-2),0);hi=T(14.0,6)","hi=T(14.0,7);lo=A(hi[0],p[1]-np.sqrt(D0**2-(z-p[2])**2-(hi[0]-p[0])**2-.5),0)"),("barbell(S,bar);","barbell(S,bar,r=17.5);rails(S,bar[0],bar[1]);"))
def prone(S,P,cp,L=30,w=10,u=12):
    """banc incline, face contre le dossier"""
    cf,cu=rot(cp);c=torso(P,cp,cp)(15.9,u);S.bx(c,(3.6,L,w),'coussin',cf,cu,2);S.bx(c+cf*5,(1.4,L-4,6),'cadre',cf,cu);b=c-cu*(L-6)+cf*6;t=c+cu*(L-14)+cf*6
    S.cy(b,A(b[0],3,0),2.8,'cadre');S.cy(t,A(t[0]+4,3,0),2.8,'cadre');S.bx(A((b[0]+t[0])/2,3,0),((t[0]-b[0])/2+6,2.4,3),'cadre')
    for x in(b[0],t[0]+4):S.bx(A(x,1.6,0),(3,1.6,22),'cadre',rd=1)
_pf=lambda x=-46,z=15:both(lambda s:(A(x,14.2,s*z),N(A(.8,-.6,s*.05)),N(A(1,.2,s*.1)),N(A(-.6,-.8,0))))
def chest_row(e):
    S=Scene();cp=50;P=A(-20,72,0);sh=(lerp(1.5,-2.2,e),lerp(.5,-.5,e));T=torso(P,cp,cp);h={}
    for s in(1,-1):p=shoulder(P,cp,cp,sh,s);lo=p+N(A(.03,-1,s*.12))*D0;h[s]=(lerp(lo,T(4,9,s*24),e),N(X+Z*s*.35*(1-e)),-Z*s,N(A(-1,.75,s*.25)))
    J=body(S,P,cp,cp,cp-16,h,_pf(),dict(dors=e,biceps=e*.4),sh=sh);halteres(S,J,lambda s:h[s][1]);prone(S,P,cp);return S,J
def y_raise(e):
    S=Scene();cp=52;P=A(-20,72,0);sh=(lerp(1.5,0,e),lerp(.5,3,e));cf,cu=rot(cp);h={}
    for s in(1,-1):p=shoulder(P,cp,cp,sh,s);r=slerp(N(-Y+Z*s*.1),N(cu*.87+Z*s*.5-cf*.05),e);v=N(cu*.87+Z*s*.5+Y*.6);v=N(v-r*(v@r));ax=N(np.cross(r,Z*s));ax=ax if ax@N(cf*-1+X)*1>=0 else -ax;h[s]=(p+r*59-N(Z*s-r*r[2]*s)*1.7,N(ax-N(Z*s-r*r[2]*s)*0),-N(Z*s-r*r[2]*s),N(-v+Z*s*.5))
    J=body(S,P,cp,cp,cp-14,h,_pf(),dict(trap=e,delt=e*.7),sh=sh);halteres(S,J,lambda s:h[s][1]);prone(S,P,cp);return S,J
def spider(e):
    S=Scene();cp=50;P=A(-20,72,0);sh=(1.5,0);p=shoulder(P,cp,cp,sh,1);u=D2(-88);el=xy(p)+u*LU;a=lerp(-80,38,e);d=D2(a);fl=D2(a+90);bar=el+d*(LF+LG-.2)+fl*1.7
    J=body(S,P,cp,cp,cp-10,both(lambda s:(bar+Z*s*19,Z,fl,N(A(-1,-.1,0)))),_pf(),dict(biceps=e),sh=sh);halteres(S,J,lambda s:Z);prone(S,P,cp);return S,J
row_uni=v5(lot1.row_cable,'row-cable-uni',("both(lambda s:(g+Z*s*5.5,ax,-Z*s,N(A(-1,-.7,s*.12))))","{1:(g+Z*9,ax,-Z,N(A(-1,-.7,.12))),-1:(A(24,63,-11),N(X-Y*.15),-Y,N(A(-1,.1,-.5)),'plat')}"),("for s in(1,-1):S.cy(g+Z*s*5.5-ax*6.5,g+Z*s*5.5+ax*6.5,1.6,'caoutchouc');[S.cy(g+Z*s*5.5+ax*6.5*k,g+q*13,1.0,'acier') for k in(1,-1)]","g=g+Z*9;pu=pu+Z*4;S.cy(g-ax*6.5,g+ax*6.5,1.6,'caoutchouc');[S.cy(g+ax*6.5*k,g+q*11,1.0,'acier') for k in(1,-1)]"),("S.cy(g+q*13,pu","S.cy(g+q*11,pu"))
def pullover_c(e):
    S=Scene();P=A(-24,88.5,0);cp=lerp(50,24,e);pp=lerp(40,18,e);sh=(lerp(1,-1,e),lerp(3,-1.5,sm(0,.5,e)));p=shoulder(P,pp,cp,sh,1);th=lerp(28,-72,e);d=D2(th);h={}
    for s in(1,-1):z=lerp(7,17,e);h[s]=(xy(p)+d*np.sqrt(60.5**2-(z-p[2])**2)+Z*s*z,d if 0 else D2(th+90),-Z*s,N(D2(th+90)*.5+Z*s))
    J=body(S,P,pp,cp,lerp(30,14,e),h,DEB(-14,12),dict(dors=e),sh=sh);m=(J[1]['gr']+J[-1]['gr'])/2;top=A(74,186,0);q=N(top-m);r=m+q*18;ax=D2(th+90)
    corde(S,J,r,lambda s:ax if ax@q>0 else -ax);S.cy(r-q*2,r+q*2,1.6,'acier');S.cy(r,top,.55,'cable');poulie(S,top+A(5,5,0));S.bx(A(88,193,0),(18,3,4),'cadre',rd=1);pile(S,104,197,np.linalg.norm(top-m)-PC0);return S,J
PC0=0
def superman(e):
    S=Scene();P=A(0,14,0);cp=lerp(89,68,e);p=shoulder(P,90,cp,(0,2),1);a=lerp(-3,20,e);b=lerp(180.5,166,e);v=D2(b);n=D2(b-90);d=D2(a)
    J=body(S,P,90,cp,lerp(84,58,e),both(lambda s:(xy(p)+d*56+Z*s*21-Y*1,d,-Y,N(A(-.2,-.2,s*1)),'plat')),both(lambda s:(P-Y*1.5*(1-e)+v*84.2+Z*s*9,N(v*.85-n*.5),-Y,N(v*.5+n*.85))),dict(fess=e),sh=(0,2));tapis(S,-4,100);return S,J
pulldown_conv=lambda e:mach(e,(-2,-6),lambda p0,p1,T:(p0+D2(74)*61.3,T(10,29)),70,1,(33,24),lambda s,e:N(Z*s+X*.3),lambda s,e:N(X-Y*.2),lambda s,e:N(A(-.2,-1,s*.5)),lambda e:dict(dors=e,biceps=e*.4),((1,4),(-1.8,-1.5)),dos=0,zl=42,px=92,H=190)
def PM(ax,m,b):
    m=m-ax*(m@ax);return N(m if np.linalg.norm(m)>.25 else b-ax*(b@ax))
def lat_uni(e):
    S=Scene();P=A(0,54,0);cp=lerp(-1,-8,e);sh=(lerp(0,-1.8,e),lerp(4,-1.5,sm(0,.5,e)));p=shoulder(P,-2,cp,sh,1);pu=A(p[0]+15,206,17);v=N(pu-p);lo=p+v*61.2;hi=torso(P,-2,cp)(10,33,20);g=lerp(lo,hi,e);q=N(pu-g);ax=N(X+Z*lerp(-.2,-.9,e));ax=N(ax-q*(ax@q))
    J=body(S,P,-2,cp,0,{1:(g,ax,PM(ax,-Z,X),N(A(.45,-1,.45))),-1:(A(27,65,-12),N(X-Y*.1),-Y,N(A(-1,.1,-.5)),'plat')},ASSIS(40,14),dict(dors=e,biceps=e*.4),sh=sh);etrier(S,g,q,ax,pu);poulie(S,pu+A(6,3,0));S.bx(A(46,212,8),(36,3,4),'cadre',rd=1)
    S.bx(A(-1,40.5,0),(17,3.5,16),'coussin',rd=2);S.cy(A(0,2,0),A(0,37,0),2.8,'cadre');S.cy(A(26,70,3),A(26,70,20),4.6,'coussin',1.3);S.cy(A(26,70,-20),A(26,70,3),4.6,'coussin',1.3) if 0 else None;S.bx(A(35,3,0),(46,2.4,3),'cadre',rd=1);S.bx(A(0,1.6,0),(3,1.6,18),'cadre',rd=1);S.cy(A(26,70,3),A(56,58,0),2,'cadre');S.bx(A(56,30,0),(3,30,3),'cadre',rd=1);pile(S,78,208,np.linalg.norm(pu-g)-LU0);return S,J
LU0=0
def pullup_aus(e):
    S=Scene();H=92;an=A(0,9.5,0);sn=lambda y:np.degrees(np.arcsin((y-9.5)/135.3));at=sn(H-20);ab=sn(H-56);a=lerp(ab,at,e);bx_=-np.cos(np.radians(at))*135.3+13;u=D2(180-a);P=an+u*84.2;pp=a-90;sh=(lerp(1.5,-2,e),0)
    J=body(S,P,pp,pp,pp+8,both(lambda s:(A(bx_,H,s*30),Z,N(A(1,.2,0)),N(A(.3,-1,s*.45)))),both(lambda s:(an+Z*s*7,N(A(.35,1,0)),D2(90-a),N(A(1,-.35,0)))),dict(dors=e,biceps=e*.4),sh=sh);S.cy(A(bx_,H,-66),A(bx_,H,66),1.6,'acier')
    for s in(1,-1):S.bx(A(bx_,55,s*68),(3.5,55,3),'cadre',rd=1);S.bx(A(bx_,2,s*68),(30,2,4),'cadre',rd=1);S.bx(A(bx_,H,s*65),(4,5,2),'cadre',rd=.8)
    return S,J
# ---- epaules et trapezes
smith_ohp=v5(lot3.seated_ohp,'smith-ohp',("lerp(14.5,3,sm(.4,1,e))","13"),("(z-p[2])**2-1)","(z-p[2])**2-170)"),("cp=lerp(-9,-6,sm(.4,1,e))","cp=-10"),("lerp(-13,-3,sm(.4,1,e))","-14"),("siege(S,P,-9,L=30)","siege(S,P,-10,L=36);rails(S,b[0],b[1])"))
def pike(e):
    S=Scene();an=A(0,17.5,0);a=lerp(44,60,e);b=lerp(-58,-40,e);u=D2(a);P=an+u*84.4;pp=lerp(112,104,e);cp=90-b;sh=(lerp(0,1,e),lerp(1,2.5,e))
    J=body(S,P,pp,cp,cp+lerp(16,14,e),both(lambda s:(A(106,.8,s*24),N(X-Z*s*.15),-Y,N(A(-.7,.35,s*.8)),'plat')),both(lambda s:(an+Z*s*7,N(A(.35,-1,0)),N(D2(a-90)),A(-1,-.35,0))),dict(delt=e,triceps=e*.6),sh=sh);return S,J
lat_seated=v5(lot1.lat_raise,'lateral-seated',("P=A(0,92.3,0)","P=A(0,54.5,0)"),("DEB()","COUCHE"),("lerp(9,87,e)","lerp(17,87,e)"),("halteres(S,J,lambda s:h[s][1])","halteres(S,J,lambda s:h[s][1]);banc(S)"))
def upright(e,cable):
    S=Scene();P=A(0,92.3,0);sh=(0,lerp(-1.2,2,e));z=22;p=shoulder(P,0,0,sh,1);b=A(lerp(13.2,15.5,sm(0,.6,e)),lerp(p[1]-60.9,p[1]-17,e),0)
    J=body(S,P,0,0,2,both(lambda s:(b+Z*s*z,Z,-X,N(A(.12,lerp(-.1,.5,sm(0,.6,e)),s*1)))),DEB(),dict(delt=e,trap=e),sh=sh)
    if not cable:barbell(S,b,62,44,11.5);return S,J
    S.cy(b-Z*30,b+Z*30,1.4,'acier');pu=A(52,14,0);q=N(pu-b)
    for s in(1,-1):S.cy(b+Z*s*30,b+Z*s*31.5,2.2,'caoutchouc')
    S.cy(b,b+q*5,1.6,'acier');S.cy(b+q*5,pu,.55,'cable');poulie(S,pu+A(3,-4,0));S.bx(A(62,10,0),(12,3,4),'cadre');pile(S,78,205,np.linalg.norm(pu-b)-UP0);return S,J
UP0=0
def shrug_cable(e):
    S=Scene();P=A(0,92.3,0);sh=(0,lerp(-1.5,5.5,e));p=shoulder(P,0,0,sh,1);b=A(14,p[1]-np.sqrt(D0**2-196-9),0);J=body(S,P,0,0,2,both(lambda s:(b+Z*s*21,Z,-X,N(A(-1,0,s*.25)))),DEB(),dict(trap=e),sh=sh);S.cy(b-Z*30,b+Z*30,1.4,'acier');pu=A(52,14,0);q=N(pu-b)
    for s in(1,-1):S.cy(b+Z*s*30,b+Z*s*31.5,2.2,'caoutchouc')
    S.cy(b,b+q*5,1.6,'acier');S.cy(b+q*5,pu,.55,'cable');poulie(S,pu+A(3,-4,0));S.bx(A(62,10,0),(12,3,4),'cadre');pile(S,78,205,(np.linalg.norm(pu-b)-SC0)*1);return S,J
SC0=0
def shrug_mach(e):
    S=Scene();P=A(0,92.3,0);sh=(0,lerp(-1.5,5.5,e));o=A(66,64,0);h={}
    for s in(1,-1):p=shoulder(P,0,1,sh,s);h[s]=(p+N(A(.05,-1,s*.16))*D0,X,-Z*s,N(A(-1,0,s*.2)))
    J=body(S,P,0,1,3,h,DEB(),dict(trap=e),sh=sh)
    for s in(1,-1):
        g=J[s]['gr'];S.cy(g-X*7,g+X*7,1.7,'caoutchouc');ks=A(20,g[1],s*36);S.cy(g+X*7,ks,1.6,'cadre');q=o+Z*s*36;S.cy(ks,q,2.3,'cadre');S.cy(q-Z*4,q+Z*4,4.5,'acier',.5);S.bx(A(66,33,s*36),(3,33,3),'cadre',rd=1);S.bx(A(46,2,s*36),(38,2,4),'cadre',rd=1);m=lerp(ks,q,.35);S.cy(m,m+Z*s*18,2,'acier');disque(S,m+Z*s*10,Z,15,3)
    S.bx(A(66,64,0),(3,3,36),'cadre',rd=1);return S,J
def push_press(e):
    S=Scene();t=sm(.22,1,e);dip=np.sin(np.pi*np.clip(e/.42,0,1))**1.3;P=A(-3*dip,92.3-11*dip,0);cp=lerp(-5,0,sm(.4,1,t));sh=(0,lerp(0,2.2,t));z=25;p=shoulder(P,-1,cp,sh,1);hi=p[1]+np.sqrt(D0**2-(z-p[2])**2-1);b=A(p[0]+lerp(13.5,1,sm(.4,1,t)),lerp(p[1]+2,hi,t),0)
    J=body(S,P,-1,cp,lerp(-9,3,sm(.4,1,t)),both(lambda s:(b+Z*s*z,Z,X,N(A(.45,-1,s*.35)))),DEB(),dict(delt=t,triceps=t*.6,quad=dip),sh=sh);barbell(S,b,r=17.5);return S,J
def cable_front(e):
    S=Scene();P=A(0,92.0,0);sh=(0,lerp(-.5,1,e));p=shoulder(P,1,2,sh,1);f=lerp(-66,-1,e);d=D2(f);b=xy(p)+d*59.8;fl=D2(f+90)
    J=body(S,P,1,2,2,both(lambda s:(b+Z*s*15,Z,-fl,N(fl+Z*s*.6))),DEB(0,20),dict(delt=e),sh=sh);S.cy(b-Z*24,b+Z*24,1.4,'acier');pu=A(-16,12,0);q=N(pu-b)
    for s in(1,-1):S.cy(b+Z*s*24,b+Z*s*25.5,2.2,'caoutchouc')
    S.cy(b,b+q*5,1.6,'acier');S.cy(b+q*5,pu,.55,'cable');poulie(S,pu+A(-3,-4,0));S.bx(A(-30,8,0),(14,3,4),'cadre');pile(S,-50,205,np.linalg.norm(pu-b)-CF0);return S,J
CF0=0
def landmine(e):
    S=Scene();P=A(0,91.6,0);cp=lerp(3,14,e);sh=(lerp(0,1.5,e),lerp(0,2.5,e));p=shoulder(P,2,cp,sh,1);pv=A(150,5,0);b0=A(20,133,0);R=np.linalg.norm(b0-pv);a0=np.degrees(np.arctan2(*(b0-pv)[[1,0]]));a=lerp(a0,a0-18.2,e);u=D2(a);g=pv+u*R
    J=body(S,P,2,cp,2,both(lambda s:(g+Z*s*3+u*0,N(u+Z*s*.0) if 0 else u,-Z*s,N(A(-.2,-1,s*.6)))),{1:(A(12,7.7,11),X,X),-1:(A(-14,7.7,-11),X,X)},dict(delt=e,pec=e*.6),sh=sh);S.cy(pv,g-u*20,1.5,'acier');S.cy(g-u*22,g+u*9,2.4,'acier');disque(S,g-u*17,u,16,3);S.bx(pv+A(2,-2.5,0),(9,2.4,9),'cadre',rd=1);S.cy(pv-Z*4,pv+Z*4,3.4,'acier',.5);return S,J
# ---- bras
curl_rev=v5(lot1.curl_bar,'curl-reverse',("+fl*1.7;bar[2]=0","-fl*1.7;bar[2]=0"),("s*20.5,Z,fl,","s*20.5,Z,-fl,"),("dict(biceps=e)","dict(biceps=e*.7)"))
hammer_x=v5(lot1.hammer,'hammer-cross',("    for s in(1,-1):\n","    for s in(1,-1):\n        E=e;e=e if s>0 else 0\n"),("s*(lerp(.12,.05,e)+AB())","s*(lerp(.12,-.48,sm(.1,.9,e))+AB())"),("ax=N(np.cross(d,Z))","ax=N(np.cross(d,Z*s))*s"),("h[s]=(el+d*(LF+LG)-Z*s*1.7,ax,-Z*s,N(el-(sh+el+d*LF)/2))","i=N(-Z*s-d*(d@(-Z*s)));h[s]=(el+d*(LF+LG)+i*1.7,ax,i,N(el-(sh+el+d*LF)/2));e=E"))
def curl_high(e):
    S=Scene();P=A(0,92.0,0);sh=(0,1);h={};c={}
    for s in(1,-1):
        p=shoulder(P,0,0,sh,s);el=p+N(Z*s+Y*.04+X*.12)*LU;f=np.radians(lerp(10,128,e));d=N(Z*s*np.cos(f)+Y*np.sin(f)+X*.05);i=N(-Z*s*np.sin(f)+Y*np.cos(f));pu=A(2,176,s*116);g=el+d*(LF+LG)+i*1.7;h[s]=(g,X,i,lambda a,t,el=el:N(el-(a+t)/2));c[s]=(g,pu)
    J=body(S,P,0,0,2,h,DEB(0,12),dict(biceps=e),sh=sh)
    for s in(1,-1):
        g,pu=c[s];etrier(S,g,N(pu-g),X,pu);S.cy(pu-X*1.8,pu+X*1.8,6,'acier',.5);S.bx(A(2,176,s*121),(4,6,3),'cadre',rd=.8);x=A(2,0,s*125);S.bx(x+Y*104,(3.5,104,3.5),'cadre',rd=1);S.bx(x+Y*2,(24,2,8),'cadre',rd=1)
    S.bx(A(2,209,0),(3.5,3,127),'cadre',rd=1);return S,J
tri_vbar=v5(lot1.tri_ext,'tri-vbar',("(bar+Z*s*14,Z,-fl","(bar+Z*s*9+d*4,N(Z+d*s*.55),-fl"),("+LG-.2)-fl","+LG-4.2)-fl"),("S.cy(bar-Z*24,bar+Z*24,1.4,'acier')","[S.cy(bar-d*1,bar+Z*s*16.5+d*8,1.6,'acier') for s in(1,-1)]"),("S.cy(bar+Z*s*24,bar+Z*s*25.5,2.2,'caoutchouc')","S.cy(bar+Z*s*16+d*7.8,bar+Z*s*17.2+d*8.4,2.4,'caoutchouc')"))
tri_rev=v5(lot1.tri_ext,'tri-reverse',("-fl*1.7;bar[2]=0","+fl*1.7;bar[2]=0"),("(bar+Z*s*14,Z,-fl","(bar+Z*s*14,Z,fl"))
def skull_db(e):
    S=Scene();P=A(0,54.5,0);sh=(-1,-.5);p=shoulder(P,-95,-84,sh,1);u=D2(lerp(100,93,e));a=lerp(212,95,e);d=D2(a);ax=D2(a+90);h=both(lambda s:(A(p[0],p[1],s*p[2])+u*LU+d*(LF+LG)-Z*s*1.7,ax,-Z*s,N(A(1,.4,s*.06))))
    J=body(S,P,-95,-84,-88,h,COUCHE,dict(triceps=e),sh=sh);halteres(S,J,lambda s:ax);banc(S);return S,J
NEW={'chest-press-dec':chest_dec,'fly-dec':lambda e:fly_dec(e,0),'dips-assisted':dips_assist,'pushup-incl':pushup_incl,'pushup-dia':pushup_dia,'pushup-weighted':pushup_w,'db-pullover':pullover,'floor-press':floor_press,'chest-press-conv':chest_conv,'pullup-neutral':pullup_n,'pullup-weighted':pullup_w,'dips-weighted':dips_w,'row-yates':row_yates,'pendlay':pendlay,'smith-row':smith_row,'chest-row':chest_row,'row-cable-uni':row_uni,'pullover':pullover_c,'superman':superman,'pulldown-conv':pulldown_conv,'lat-uni':lat_uni,'pullup-aus':pullup_aus,
 'smith-ohp':smith_ohp,'pike-pushup':pike,'lateral-seated':lat_seated,'upright-row':lambda e:upright(e,0),'cable-upright':lambda e:upright(e,1),'shrug-cable':shrug_cable,'shrug-machine':shrug_mach,'push-press':push_press,'cable-front':cable_front,'landmine-press':landmine,'y-raise':y_raise,'spider':spider,'curl-reverse':curl_rev,'hammer-cross':hammer_x,'curl-high':curl_high,'tri-vbar':tri_vbar,'tri-reverse':tri_rev,'skull-db':skull_db}
EXO.update(NEW)
_g=lambda n,k=1:EXO[n](0)[1][k]['gr'];_m=lambda n:(_g(n)+_g(n,-1))/2
PC0=np.linalg.norm(A(74,186,0)-_m('pullover'));UP0=np.linalg.norm(A(52,14,0)-_m('cable-upright'));SC0=np.linalg.norm(A(52,14,0)-_m('shrug-cable'));CF0=np.linalg.norm(A(-16,12,0)-_m('cable-front'))
_p=shoulder(A(0,54,0),-2,-1,(0,4),1);LU0=np.linalg.norm(A(_p[0]+15,206,17)-_g('lat-uni'))
C=CAM
CAM.update({'chest-press-dec':C['chest-press'],'fly-dec':C['db-decline'],'dips-assisted':c(104,16,60,6,640),'pushup-incl':c(56,66,56,6,480),'pushup-dia':C['pushup'],'pushup-weighted':c(38,74,50,10,440),'db-pullover':c(62,-30,30,10,500),'floor-press':c(34,-10,42,14,430),'chest-press-conv':C['chest-press'],'pullup-neutral':C['pullup'],'pullup-weighted':c(116,-4,40,2,690),'dips-weighted':c(108,-2,-14,6,610),'row-yates':C['row-bar'],'pendlay':C['row-bar'],'smith-row':c(96,0,-42,10,640),'chest-row':c(68,0,-46,14,500),'row-cable-uni':C['row-cable'],'pullover':C['straight-arm'],'superman':c(26,0,-26,14,500),'pulldown-conv':C['high-row'],'lat-uni':c(104,24,-32,6,640),'pullup-aus':c(58,-66,-34,10,560),
 'smith-ohp':c(100,-4,46,8,640),'pike-pushup':c(44,58,50,6,470),'lateral-seated':c(74,-10,58,10,480),'upright-row':c(88,4,44,6,470),'cable-upright':c(98,30,34,7,560),'shrug-cable':c(98,30,-146,7,560),'shrug-machine':c(86,16,-140,8,520),'push-press':C['ohp'],'cable-front':c(98,2,36,7,570),'landmine-press':c(80,58,26,8,600),'y-raise':c(78,4,-50,14,520),'spider':c(70,4,40,8,480),'curl-reverse':C['curl-bar'],'hammer-cross':C['hammer'],'curl-high':c(104,0,80,5,640),'tri-vbar':C['tri-ext'],'tri-reverse':C['tri-ext'],'skull-db':C['skull']})
_a=dict(lot2.ACT1);_a.update(lot1.ACT1);_a.update(lot3.ACT1);_a.update(lot4.ACT1);_o=_a['ohp']
ACT1={'chest-press-dec':_p0 if 0 else _a['decline'],'fly-dec':dict(pec=1,delt_a=.35),'dips-assisted':dict(pec=1,triceps=.6,triceps_l=.6,delt_a=.4),'pushup-incl':dict(_a['pushup-feet'],delt_a=.4),'pushup-dia':_a['pushup-close'],'pushup-weighted':_a['pushup'],'db-pullover':dict(pec=1,dors=.7,grand_rond=.5,triceps_l=.3),'floor-press':dict(pec=1,triceps=.6,triceps_l=.6,delt_a=.4),'chest-press-conv':_a['chest-press'],'pullup-neutral':_a['chinup'],'pullup-weighted':_a['pullup'],'dips-weighted':_a['dips-tri'],'row-yates':dict(_a['row-bar'],biceps=.6),'pendlay':dict(_a['row-bar'],trap=.7),'smith-row':_a['row-bar'],'chest-row':dict(_a['row-db2'],lomb=0),'row-cable-uni':_a['row-cable'],'pullover':_a['straight-arm'],'superman':dict(lomb=1,fess=.6,isch=.3,isch_m=.3),'pulldown-conv':_a['high-row'],'lat-uni':_a['high-row'],'pullup-aus':dict(_a['row-bar'],lomb=0),
 'smith-ohp':_o,'pike-pushup':dict(_o,trap=.2),'lateral-seated':_a['lat-raise'],'upright-row':dict(delt=1,delt_a=.5,trap=.7,biceps=.25),'cable-upright':dict(delt=1,delt_a=.5,trap=.7,biceps=.25),'shrug-cable':dict(trap=1),'shrug-machine':dict(trap=1),'push-press':dict(_o,quad=.4,quad_l=.4,quad_m=.4),'cable-front':_a['front-raise'],'landmine-press':dict(delt_a=1,delt=.6,pec=.6,triceps=.35,triceps_l=.35),'y-raise':dict(delt=1,delt_p=1,trap=.7),'spider':_a['preacher'],'curl-reverse':dict(avbras=1,brach=.9,biceps=.4),'hammer-cross':_a['hammer'],'curl-high':_a['curl-bar'],'tri-vbar':tr,'tri-reverse':tr,'skull-db':tr}
CEN={'dips-assisted':20,'pushup-incl':70,'pushup-dia':70,'pushup-weighted':70,'db-pullover':-30,'row-cable-uni':50,'pullover':40,'pulldown-conv':45,'lat-uni':30,'pullup-aus':-66,'pike-pushup':58,'cable-upright':30,'shrug-cable':30,'shrug-machine':25,'cable-front':30,'landmine-press':60,'tri-vbar':20,'tri-reverse':20,'skull-db':-16,'floor-press':-10}
