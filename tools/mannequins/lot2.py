# lot 2 : 31 exercices de priorite 1
import exos,lot1
from lot1 import *
from lot1 import _all
def poulie(S,p,q=None):
    """poulie centree sous p"""
    S.cy(p+A(0,0,-1.8),p+A(0,0,1.8),7,'acier',.5);S.cy(p+A(0,0,-2.2),p+A(0,0,2.2),2,'accent',.3)
def corde(S,J,ring,ax):
    for s in(1,-1):
        g=J[s]['gr'];a=N(ax(s));S.cy(g-a*6,ring,1.1,'cable');S.cy(g-a*9,g-a*5,2.3,'caoutchouc',1);S.cy(g-a*5,g+a*5,1.3,'cable')
def ez(S,c,fl):
    """barre EZ : tronc coude, disques aux bouts ; renvoie prise et axe"""
    k=lambda z:c+Z*z+fl*(2.6*(1-abs(((abs(z)-3)%18)/9-1))-1.3 if 3<abs(z)<30 else -1.3);zs=[-60,-30,-21,-12,-3,3,12,21,30,60]
    for a,b in zip(zs[:-1],zs[1:]):S.cy(k(a),k(b),1.35,'acier')
    for s in(1,-1):S.cy(c+fl*-1.3+Z*s*40,c+fl*-1.3+Z*s*44,11,'caoutchouc',1);S.cy(c+fl*-1.3+Z*s*39.6,c+fl*-1.3+Z*s*44.4,6,'accent',.2);S.cy(c+fl*-1.3+Z*s*39,c+fl*-1.3+Z*s*45,4.6,'caoutchouc',.3)
    return lambda s,z:(k(s*z),N(k(s*z+2)-k(s*z-2)))
def colonne(S,x,z,H,lift):
    S.bx(A(x,H/2,z),(3,H/2,3),'cadre',rd=1);S.bx(A(x,2,z),(16,2,12),'cadre',rd=1)
# ---- pectoraux
def chest_press(e):
    S=Scene();P=A(0,60,0);cp=-10;sh=(-1.6,-1);p=shoulder(P,-6,cp,sh,1);R=80;gy=p[1]-10;x0=p[0]+13;x1=p[0]+np.sqrt(D0**2-10**2-(29-p[2])**2);pv=A((x0+x1)/2,0,0);y0=gy+R-4
    x=lerp(x0,x1,e);y=y0-np.sqrt(R*R-(x-pv[0])**2);h=both(lambda s:(A(x,y,s*lerp(33,29,e)),Z,X,N(Z*s-Y*.62-X*.45)))
    J=body(S,P,-6,cp,-2,h,ASSIS(),dict(pec=e,triceps=e*.6),sh=sh);siege(S,P,cp,L=33)
    for s in(1,-1):
        g=J[s]['gr'];o=A(pv[0],y0,s*47);S.cy(g-Z*s*7,A(x,y,s*47),1.7,'caoutchouc');S.cy(A(x,y,s*47),o,2.4,'cadre');S.cy(o-Z*4,o+Z*4,4.5,'acier',.5);S.cy(o,A(-34,y0+3,s*30),2.6,'cadre')
    S.bx(A(-34,y0+3,0),(4,3,34),'cadre',rd=1);S.bx(A(-34,y0/2,0),(3.5,y0/2,5),'cadre',rd=1);pile(S,-54,150,lerp(0,30,e));return S,J
def cable_cross(e):
    S=Scene();P=A(0,90.9,0);cp=lerp(9,13,e);sh=(lerp(-1.5,1.5,e),0);h={};c={}
    for s in(1,-1):
        p=shoulder(P,4,cp,sh,s);a=N(X*.10+Z*s-Y*.06);b=N(X*.97-Y*.16-Z*s*.17)   # vis-a-vis : poulies a hauteur d'epaule
        f=lambda t:N(a*np.sin((1-t)*1.65)+b*np.sin(t*1.65)) ;d=f(e);v=N(b-a);i=N(v-d*np.dot(v,d));g=p+d*59+i*1.7
        pu=A(-14,143,s*112);q=N(pu-g);ax=N(np.cross(d,i));h[s]=(g,ax,i,N(-i+Y*.25-X*.1));c[s]=(g,q,pu,ax)
    J=body(S,P,4,cp,6,h,{1:(A(17,7.7,10),N(X+Z*.1),N(X+Z*.15)),-1:(A(-22,9,-10),N(X-Z*.15-Y*.12),N(X-Z*.15))},dict(pec=e),sh=sh)
    for s in(1,-1):
        g,q,pu,ax=c[s];r=g+q*9
        for k in(1,-1):S.cy(g+ax*k*6,r,.7,'acier')
        S.cy(g-ax*6,g+ax*6,1.6,'caoutchouc');S.cy(r,pu,.55,'cable');S.cy(pu-Z*1.8+Y*4,pu+Z*1.8+Y*4,6,'acier',.5)
        x=A(-14,0,s*122);S.bx(x+Y*104,(3.5,104,3.5),'cadre',rd=1);S.bx(x+Y*2,(24,2,8),'cadre',rd=1)
    S.bx(A(-14,209,0),(3.5,3,124),'cadre',rd=1);return S,J
def dips(e):
    S=Scene();cp=lerp(24,14,e);H=128;d=lerp(27,D0-1.2,e);sh=(1,lerp(3,-.5,e));P=A(0,0,0);p=shoulder(P,cp*.8,cp,sh,1);P=A(lerp(9,3,e)-p[0],H+d-p[1],0)
    J=body(S,P,cp*.8,cp,cp*.5,both(lambda s:(A(0,H,s*27),X,-Y,N(A(-1,.15,s*.55)))),both(lambda s:(P+A(-40,-50,s*7),N(A(-.5,-1,0)),N(A(1,-.25,s*.1)),A(-1,.4,0))),dict(pec=e,triceps=e*.7),sh=sh)
    for s in(1,-1):
        S.cy(A(-34,H,s*27),A(34,H,s*27),2.0,'acier')
        for x in(-32,32):S.cy(A(x,3,s*27),A(x,H,s*27),2.2,'cadre')
        S.bx(A(0,2,s*27),(40,2,4),'cadre',rd=1)
    S.bx(A(-32,40,0),(2,2,27),'cadre');return S,J
def close_bench(e):
    z=20;S=Scene();top=45;P=A(0,54.5,0);sh=(-1.4,-.6);p=shoulder(P,-95,-84,sh,1);hi=p[1]+np.sqrt(D0**2-(z-p[2])**2-1)
    b=A(lerp(-31,p[0]+1,1-(1-e)**1.7),lerp(top+23.6,hi,e),0);J=body(S,P,-95,-84,-88,both(lambda s:(b+Z*s*z,Z,X,N(A(1,-.7,s*.38)))),COUCHE,dict(pec=e*.6,triceps=e),sh=sh);barbell(S,b);banc(S)
    for s in(1,-1):S.bx(A(-76,57,s*41),(3,57,3),'cadre',rd=1);S.bx(A(-69.5,107,s*41),(5,1.2,2.6),'acier',rd=.5);S.bx(A(-65.3,109.5,s*41),(1.2,3.6,2.6),'acier',rd=.5);S.bx(A(-72,1.6,s*41),(22,1.6,3.2),'cadre',rd=1)
    S.bx(A(-76,30,0),(2.4,2.4,41),'cadre');return S,J
# ---- dos
def pullup(e):
    S=Scene();H=218;cp=lerp(-3,-16,e);sh=(lerp(0,-1.8,e),lerp(5,-1.5,sm(0,.5,e)));z=33;p=shoulder(A(0,0,0),cp*.7,cp,sh,1);dn=lerp(np.sqrt(D0**2-(z-p[2])**2-4),21,e);P=A(lerp(-1,-11,e)-p[0],H-dn-p[1],0)
    J=body(S,P,cp*.7,cp,lerp(2,-12,e),both(lambda s:(A(0,H,s*z),Z,X,exos.pole('pullup',s,e))),both(lambda s:(P+A(-22,-75,s*6),N(A(.15,-1,0)),N(A(1,0,s*.1)),A(-1,-.1,0))),dict(dors=e,biceps=e*.6),sh=sh)
    S.cy(A(0,H,-66),A(0,H,66),1.6,'acier')
    for s in(1,-1):S.bx(A(0,H/2,s*68),(3.5,H/2+2,3),'cadre',rd=1);S.bx(A(0,2,s*68),(34,2,4),'cadre',rd=1)
    return S,J
def row_db(e):
    S=Scene();th=74;P=A(-20,90.9,0);T=torso(P,72,th);sh=(lerp(2.5,-2,e),0);p=shoulder(P,72,th,sh,1);lo=A(p[0]+1,p[1]-D0+.4,p[2]+1);hi=T(5,9,21);t=e;g=lerp(lo,hi,t)-A(0,0,0)
    q=shoulder(P,72,th,sh,-1);ft={1:(A(-10,7.7,23),N(A(1,0,.25)),N(A(1,0,.3))),-1:(A(-62,55.6,-9),A(-1,0,0),N(A(.3,-1,0)),A(0,1,0))}
    J=body(S,P,72,th,58,{1:(g,X,-Z,N(A(-1,.7,.25))),-1:(A(q[0]+3,49.2,-19),X,-Y,N(A(-1,.1,-.5)),'plat')},ft,dict(dors=e,biceps=e*.4),sh=sh);dumbbell(S,J[1]['gr'],X)
    S.bx(A(-12,45,-13),(62,4,15),'coussin',rd=2);S.bx(A(-12,40,-13),(58,1.2,7),'cadre')
    for x in(-58,34):S.cy(A(x,2,-13),A(x,40,-13),2.6,'cadre');S.bx(A(x,1.6,-13),(3,1.6,20),'cadre',rd=1)
    return S,J
# ---- epaules
def ohp(e):
    S=Scene();P=A(0,92.3,0);cp=lerp(-5,0,sm(.4,1,e));sh=(0,lerp(0,2.2,e));z=25;p=shoulder(P,-1,cp,sh,1);hi=p[1]+np.sqrt(D0**2-(z-p[2])**2-1);b=A(p[0]+lerp(13.5,1,sm(.4,1,e)),lerp(p[1]+2,hi,e),0)
    J=body(S,P,-1,cp,lerp(-9,3,sm(.4,1,e)),both(lambda s:(b+Z*s*z,Z,X,N(A(.45,-1,s*.35)))),DEB(),dict(delt=e,triceps=e*.6),sh=sh);barbell(S,b,r=17.5);return S,J
def shoulder_m(e):
    S=Scene();P=A(0,60,0);cp=-8;sh=(0,lerp(0,2.2,e));p=shoulder(P,-5,cp,sh,1);R=92;ya=p[1]+6;yb=p[1]+np.sqrt(D0**2-8**2-3);y0=(ya+yb)/2;x0=p[0]+4-np.sqrt(R*R-((yb-ya)/2)**2)-1;y=lerp(ya,yb,e);x=x0+np.sqrt(R*R-(y-y0)**2)
    J=body(S,P,-5,cp,-1,both(lambda s:(A(x,y,s*lerp(34,26,e)),Z,X,exos.pole('ohp-db',s,e))),ASSIS(41,18),dict(delt=e,triceps=e*.6),sh=sh);siege(S,P,cp,L=36)
    for s in(1,-1):
        g=J[s]['gr'];o=A(x0,y0,s*49);S.cy(g-Z*s*7,A(x,y,s*49),1.7,'caoutchouc');S.cy(A(x,y,s*49),o,2.4,'cadre');S.cy(o-Z*4,o+Z*4,4.5,'acier',.5);S.bx(A(x0,y0/2,s*49),(3,y0/2+4,3),'cadre',rd=1)
    S.bx(A(x0,3,0),(3,3,52),'cadre',rd=1);S.bx(A(x0,y0,0),(3,3,46),'cadre',rd=1);S.bx(A((x0-10)/2,3,0),((-x0-10)/2,2.4,3),'cadre');pile(S,x0+1,130,lerp(0,34,e));return S,J
def rear_fly(e):
    S=Scene();th=68;P=A(-24,84.5,0);sh=(lerp(1.8,-1.8,e),0);h={}
    for s in(1,-1):
        p=shoulder(P,62,th,sh,s);f=np.radians(lerp(3,80,e));r=N(-Y*np.cos(f)+Z*s*np.sin(f)+X*.16);i=N(-Y*np.sin(f)-Z*s*np.cos(f));h[s]=(p+r*60+i*1.7,X,i,N(-i+X*.05))
    J=body(S,P,62,th,48,h,DEB(0,11),dict(delt=e*.8,dors=0),sh=sh);halteres(S,J,lambda s:X);return S,J
def rear_m(e):
    S=Scene();P=A(0,60,0);cp=5;sh=(lerp(1.4,-2,e),-.5);R=58.5;h={};H=182
    for s in(1,-1):
        p=shoulder(P,3,cp,sh,s);f=np.radians(lerp(-12.5,86,e));r=X*np.cos(f)+Z*s*np.sin(f);i=X*np.sin(f)-Z*s*np.cos(f);g=p+r*R-Y*2;h[s]=(g,Y,i,N(-i-Y*.3));o=A(p[0],H-6,p[2]);k=g-i*0+r*3.5
        S.cy(o+Y*9,o-Y*4,3.6,'acier');S.cy(o,A(k[0],H-6,k[2]),2.4,'cadre');S.cy(A(k[0],H-6,k[2]),k-Y*8,2.0,'cadre');S.cy(g-Y*8,g+Y*8,1.7,'caoutchouc')
        for v in(7.5,-7.5):S.cy(k+Y*v,g+Y*v,1.3,'cadre')
    J=body(S,P,3,cp,4,h,both(lambda s:(A(26,7.7,s*24),N(A(1,0,s*.3)),N(A(.6,1,s*.7)))),dict(delt=e*.8),sh=sh)
    S.bx(A(0,47,0),(17,3.5,15),'coussin',rd=2);S.cy(A(4,2,0),A(4,44,0),2.8,'cadre');T=torso(P,3,cp);c=T(15.5,20);S.bx(c,(3.5,17,11),'coussin',rd=2)
    S.bx(A(30,c[1],0),(12,2.5,2.5),'cadre');S.bx(A(42,H/2,0),(3.5,H/2,5),'cadre',rd=1);S.bx(A(20,H+4,0),(24,3,24),'cadre',rd=1);S.bx(A(20,3,0),(28,2.2,3),'cadre');S.bx(A(0,1.6,0),(3,1.6,18),'cadre',rd=1);pile(S,62,150,lerp(0,34,e));return S,J
def face_pull(e):
    S=Scene();P=A(-4,90.9,0);cp=lerp(-3,-7,e);sh=(lerp(1.5,-2,e),lerp(0,.8,e));p=shoulder(P,-1,cp,sh,1);pu=A(105,162,0);h={};ax={}
    for s in(1,-1):
        lo=A(p[0]+59.5,p[1]+6,s*6);hi=A(p[0]+13,p[1]+15,s*25);g=lerp(lo,hi,e)+A(0,0,s*4*np.sin(np.pi*e)*.5);a=N(lerp(N(Y+X*.1),N(Y*.8+X*.1-Z*s*.35),e));ax[s]=a;h[s]=(g,a,N(-Z*s+X*.6*e),N(A(-.4,lerp(-.4,.25,sm(0,.6,e)),s*1.0)))
    J=body(S,P,-1,cp,0,h,{1:(A(13,7.7,10),X,X),-1:(A(-15,7.7,-10),X,X)},dict(delt=e*.8),sh=sh)
    m=(J[1]['gr']+J[-1]['gr'])/2;q=N(pu-m);r=m+q*lerp(14,16,e);corde(S,J,r,lambda s:ax[s]);S.cy(r-q*2,r+q*2,1.6,'acier');S.cy(r,pu,.55,'cable');poulie(S,pu+Y*-6);S.bx(A(116,pu[1]-6,0),(12,3,3),'cadre');pile(S,128,205,np.linalg.norm(m-pu)*-1+PULL0);return S,J
PULL0=0
def shrug(e):
    S=Scene();P=A(0,92.3,0);sh=(0,lerp(-1.5,5.5,e));h={}
    for s in(1,-1):p=shoulder(P,0,1,sh,s);h[s]=(p+N(A(.03,-1,s*.13))*D0,X,-Z*s,N(A(-1,0,s*.2)))
    J=body(S,P,0,1,3,h,DEB(),dict(trap=e),sh=sh);halteres(S,J,lambda s:X);return S,J
# ---- bras
def curl_ez(e):
    S=Scene();P=A(0,92.3,0);sh=(-.6,-.6);p=shoulder(P,0,-1,sh,1);up=np.radians(lerp(7.5,10,sm(.6,1,e)));a=up+np.radians(lerp(9,128,e));el=p+A(np.sin(up),-np.cos(up),0)*LU;d=A(np.sin(a),-np.cos(a),0);fl=A(np.cos(a),np.sin(a),0);bar=el+d*(LF+LG-.2)+fl*1.7;bar[2]=0
    k=ez(S,bar,d);J=body(S,P,0,-1,2,both(lambda s:(*k(s,16.5),fl,N(A(-.7,-1,0)))),DEB(),dict(biceps=e),sh=sh);return S,J
def cable_curl(e):
    S=Scene();P=A(0,92.3,0);sh=(-.6,-.6);p=shoulder(P,0,-3,sh,1);up=np.radians(lerp(8.5,11,sm(.6,1,e)));a=up+np.radians(lerp(9,126,e));el=p+A(np.sin(up),-np.cos(up),0)*LU;d=A(np.sin(a),-np.cos(a),0);fl=A(np.cos(a),np.sin(a),0);bar=el+d*(LF+LG-.2)+fl*1.7;bar[2]=0
    J=body(S,P,0,-3,0,both(lambda s:(bar+Z*s*19,Z,fl,N(A(-.7,-1,0)))),DEB(),dict(biceps=e),sh=sh);S.cy(bar-Z*27,bar+Z*27,1.4,'acier')
    for s in(1,-1):S.cy(bar+Z*s*27,bar+Z*s*28.5,2.2,'caoutchouc')
    pu=A(62,14,0);q=N(pu-bar);S.cy(bar,bar+q*5,1.6,'acier');S.cy(bar+q*5,pu,.55,'cable');poulie(S,pu+A(3,-4,0));S.bx(A(70,10,0),(10,3,4),'cadre');pile(S,84,205,np.linalg.norm(pu-bar)-68);return S,J
def rope_ext(e):
    S=Scene();P=A(-8,91.8,0);cp=12;sh=(0,-1.2);p=shoulder(P,3,cp,sh,1);el=p+D2(-84)*LU;a=np.radians(lerp(104,7,e));h={};axs={}
    for s in(1,-1):
        d=N(A(np.sin(a),-np.cos(a),s*lerp(-.36,.06,sm(.3,1,e))));e_=A(el[0],el[1],s*el[2]);ax=N(A(-np.cos(a),-np.sin(a),0)*-1);axs[s]=ax;i=-Z*s;i=N(i-d*np.dot(i,d));h[s]=(e_+d*(LF+LG)+i*1.7,ax,i,N(A(-1,-.8,0)))
    J=body(S,P,3,cp,6,h,DEB(-2),dict(triceps=e),sh=sh);m=(J[1]['gr']+J[-1]['gr'])/2;px=33;H=196;top=A(px,H-7,0);q=N(top-m);r=m+q*17
    corde(S,J,r,lambda s:-axs[s]);S.cy(r-q*2,r+q*3,1.6,'acier');S.cy(r,top,.55,'cable');poulie(S,A(px+7,H-3,0));S.bx(A(66,H+5,0),(36,3,4),'cadre',rd=1);pile(S,92,H+4,np.linalg.norm(top-m)-ROPE0);return S,J
ROPE0=0
def skull(e):
    S=Scene();P=A(0,54.5,0);sh=(-1,-.5);p=shoulder(P,-95,-84,sh,1);u=D2(lerp(100,93,e));el=p+u*LU;a=lerp(207,95,e);d=D2(a);pal=D2(a-90);bar=el+d*(LF+LG-.2)+pal*1.7*1;bar[2]=0
    k=ez(S,bar,d);J=body(S,P,-95,-84,-88,both(lambda s:(*k(s,16.5),pal,N(A(1,.4,s*.06)))),COUCHE,dict(triceps=e),sh=sh);banc(S);return S,J
# ---- jambes
def goblet(e):
    S=Scene();t=1-e;P=A(lerp(0,-19,t**.9),lerp(92.3,46,t),0);c=lerp(0,24,t);T=torso(P,c*.7,c);g=T(21,28)
    J=body(S,P,c*.7,c,c*.3,both(lambda s:(g+Z*s*5.5+Y*0,N(X*.25+Z*s*.0+Y*.1+X),N(-Z*s*.6+Y),N(A(.1,-1,s*.35)))),both(lambda s:(A(0,7.7,s*17),N(A(1,0,s*.5)),N(A(1,.1,s*.62)))),dict(quad=e,fess=.7+.3*e),sh=(0,0))
    c_=g-Y*9;S.cy(c_-Y*7,c_+Y*7,1.5,'acier')
    for s in(1,-1):S.cy(c_+Y*s*6,c_+Y*s*12.5,7.6,'caoutchouc',.8);S.cy(c_+Y*s*12.4,c_+Y*s*13,3,'acier',.2)
    return S,J
def hack(e):
    S=Scene();cp=-32;u=D2(90+32);f=D2(32);an=A(34,24,0);lam=lerp(43,84.4,e);P=an+u*lam-f*4
    J=body(S,P,cp,cp,cp+8,both(lambda s:(P+u*41+f*10+Z*s*25,u,-Z*s,N(-u*1+Z*s*.5))),both(lambda s:(an+Z*s*13,N(f+Z*s*.2),N(f+Z*s*.25),-u)),dict(quad=e,fess=.7+.3*e),sh=(0,0))
    b=P-f*13.6;S.bx(b+u*24,(33,3.6,15),'coussin',u,f,2)
    for s in(1,-1):
        S.cy(P+u*51+Z*s*11-f*10,P+u*51+Z*s*11+f*9,4.6,'coussin',1.4);S.cy(P+u*35+f*10+Z*s*25,P+u*56+f*10+Z*s*25,1.6,'caoutchouc');S.cy(P+u*56+f*10+Z*s*25,P+u*56-f*18+Z*s*22,1.5,'cadre')
        r0=an-f*22+Z*s*22-u*6;S.cy(r0,r0+u*150,2.2,'acier');S.cy(b-f*5+u*10+Z*s*22,b-f*5+u*38+Z*s*22,3.6,'cadre',1);k=r0+u*148;S.bx(A(k[0],k[1]/2,s*22),(3,k[1]/2,3),'cadre',rd=1)
        S.cy(b-f*3+u*42+Z*s*22,b-f*3+u*42+Z*s*44,2.2,'acier');S.cy(b-f*3+u*42+Z*s*30,b-f*3+u*42+Z*s*40,19,'caoutchouc',1);S.cy(b-f*3+u*42+Z*s*29.7,b-f*3+u*42+Z*s*40.3,12,'accent',.2);S.cy(b-f*3+u*42+Z*s*29.4,b-f*3+u*42+Z*s*40.6,10.5,'caoutchouc',.3)
    S.bx(an-u*9.4+f*6,(24,1.6,26),'semelle',f,u,.6);S.bx(A(-20,2.4,0),(66,2.4,3),'cadre',rd=1);S.bx(A(40,7,0),(4,7,20),'cadre',rd=1);return S,J
def leg_press(e):
    S=Scene();P=A(0,38,0);v=D2(47);n=D2(137);cp=-52;lam=lerp(47,83.4,e);c0=P+n*6;an=P+v*lam+n*lerp(9,2,e)
    J=body(S,P,cp-3,cp,cp+16,both(lambda s:(A(6,38,s*27),D2(30),N(-Y-Z*s*.2),N(A(-1,.1,s*.5)))),both(lambda s:(an+Z*s*12,N(n+Z*s*.18),N(n+Z*s*.3),v)),dict(quad=e,fess=.6+.4*e),sh=(0,-1))
    cf,cu=rot(cp);T=torso(P,cp-3,cp);c=T(-13.6,18);S.bx(c,(33,4,16),'coussin',cu,cf,2);S.bx(A(4,24.6,0),(15,3.6,16),'coussin',D2(14),D2(104),2);S.cy(T(-13,44)-Z*10,T(-13,44)+Z*10,5,'coussin',1.5)
    pl=P+v*(lam+8.6)+n*6;S.bx(pl,(1.7,24,27),'semelle',v,n,.6);S.bx(pl+v*4,(2.4,20,22),'cadre',v,n,.8)
    for s in(1,-1):
        r0=P+v*30-n*20+Z*s*33;S.cy(r0,r0+v*112,2.4,'acier');q=pl-n*22+v*5;S.cy(q+Z*s*18,q+Z*s*33,2,'cadre');w=pl+v*12+n*0;S.cy(w,w+Z*s*52,2.2,'acier')
        for k in(33,40):S.cy(w+Z*s*k,w+Z*s*(k+5.4),14,'caoutchouc',1)
        S.cy(w+Z*s*45.2,w+Z*s*45.8,9.5,'accent',.2);S.cy(w+Z*s*45.3,w+Z*s*46.1,8.3,'caoutchouc',.2)
        k=r0+v*110;S.bx(A(k[0],k[1]/2,s*33),(3,k[1]/2,3),'cadre',rd=1);S.cy(A(6,38,s*27)-D2(30)*7,A(6,38,s*27)+D2(30)*7,1.6,'caoutchouc');S.cy(A(6,38,s*27)-D2(30)*6,A(-2,6,s*27),1.6,'cadre');S.bx(A(40,3,s*30),(64,2.4,3),'cadre',rd=1)
    S.bx(A(-22,3,0),(3,2.4,32),'cadre',rd=1);S.cy(A(c[0]-3,3,0),c-cf*4,2.6,'cadre');S.cy(A(6,3,0),A(6,22,0),2.8,'cadre');return S,J
def split(e,bulg):
    S=Scene();t=1-e;P=A(lerp(-4,-9,t) if bulg else lerp(-3,-1,t),lerp(87.6,55,t) if bulg else lerp(84.2,53,t),0);cp=lerp(6,16,t) if bulg else lerp(2,6,t);sh=(0,-1.5);h={}
    for s in(1,-1):p=shoulder(P,cp*.6,cp,sh,s);h[s]=(p+N(A(.0,-1,s*(.13+AB())))*D0,X,-Z*s,N(A(-1,0,s*.2)))
    ft={1:(A(22 if bulg else 30,7.7,9),N(A(1,0,.08)),N(A(1,.1,.12)))}
    if bulg:ft[-1]=(A(-69,55,-9),N(A(-1,-.12,0)),N(A(.6,-1,0)),A(-.1,1,0))
    else:
        g=lerp(35,68,t);ff=D2(-g);ft[-1]=(A(-46,3.4,-9)-ff*13+D2(90-g)*4.2,ff,N(A(1,-.35,0)),-D2(90-g))
    J=body(S,P,cp*.6,cp,cp*.4,h,ft,dict(quad=e,fess=.7+.3*e),sh=sh);halteres(S,J,lambda s:X)
    if bulg:
        S.bx(A(-80,44,0),(15,4,36),'coussin',rd=2);S.bx(A(-80,39,0),(7,1.2,33),'cadre')
        for z in(24,-24):S.cy(A(-80,2,z),A(-80,39,z),2.4,'cadre');S.bx(A(-80,1.6,z),(18,1.6,3),'cadre',rd=1)
    return S,J
def leg_curl(e):
    S=Scene();P=A(0,66,0);kn=A(-43,64.5,0);f=lerp(181,72,e);d=D2(f);n=D2(f+90)
    J=body(S,P,90,86,70,both(lambda s:(A(63,44,s*22),X,N(-Z*s*.3-Y),N(A(-.4,-.6,s*1)))),both(lambda s:(kn+d*LS+Z*s*9,n,N(-Y-X*.01),d)),dict(isch=e),sh=(1,0))
    S.bx(A(19,50.5,0),(54,4,17),'coussin',rd=2);S.bx(A(15,45,0),(54,1.6,8),'cadre')
    for x in(-26,54):S.cy(A(x,3,0),A(x,44,0),2.8,'cadre');S.bx(A(x,1.6,0),(3,1.6,24),'cadre',rd=1)
    S.bx(A(14,8,0),(42,2,2.4),'cadre');r=kn+d*36-n*9.4;S.cy(r-Z*17,r+Z*17,4.6,'coussin',1.2);q=kn-Z*25;S.cy(q-Z*3,q+Z*3,6,'acier',.5);S.cy(q,r-Z*25,2.2,'cadre');S.cy(r-Z*25,r-Z*16,1.4,'acier');S.bx(A(-40,54,-25),(9,2.5,2.4),'cadre',rd=1);S.bx(A(-32,46,-16),(2.4,2.4,11),'cadre')
    for s in(1,-1):S.cy(A(56,44,s*22),A(70,44,s*22),1.6,'caoutchouc');S.cy(A(57,44,s*22),A(54,44,0),1.4,'cadre')
    return S,J
def legcurl_s(e):
    S=Scene();P=A(0,60,0);cp=-14;f=lerp(-6,-108,e);d=D2(f);n=D2(f+90);kn=A(43,61.5,0)
    J=body(S,P,-10,cp,-6,both(lambda s:(A(28,77,s*17),X,N(-Y),N(A(-1,-.2,s*.5)))),both(lambda s:(kn+d*LS+Z*s*9,n,Y+X*.01,d)),dict(isch=e),sh=(-.5,-1))
    siege(S,P,cp,L=33,w=17);S.bx(A(22,46.8,0),(10,3.2,17),'coussin',rd=2);r=kn+d*36-n*9.2;S.cy(r-Z*17,r+Z*17,4.6,'coussin',1.2);q=kn-Z*26;S.cy(q-Z*3,q+Z*3,6,'acier',.5);S.cy(q,r-Z*26,2.2,'cadre');S.cy(r-Z*26,r-Z*16,1.4,'acier');S.bx(A(40,44,-26),(4,15,2.4),'cadre',rd=1);S.bx(A(20,30,-26),(24,2.5,2.4),'cadre',rd=1)
    S.cy(A(29,73.3,-20),A(29,73.3,20),4.4,'coussin',1.2);S.cy(A(29,72.8,-20),A(40,50,-26),1.8,'cadre')
    for s in(1,-1):S.cy(A(21,77,s*17),A(35,77,s*17),1.6,'caoutchouc')
    return S,J
def hip_thrust(e):
    S=Scene();cp=lerp(-60,-91,e);u=D2(90-cp);pv=A(-52,51.5,0);P=pv-u*38;P=P if e<1 else P;f=D2(-cp);bar=P+f*14.6+u*(-1.0)
    J=body(S,P,lerp(-52,-91,e),cp,lerp(-48,-62,e),both(lambda s:(bar+Z*s*29,Z,-f,N(A(-.6,-.5,s*.9)))),both(lambda s:(A(30,7.7,s*14),N(A(1,0,s*.25)),N(A(.1,1,s*.18)))),dict(fess1=1.,fess=.95+.6*e,isch=e*.6),sh=(0,-1))
    barbell(S,bar,r=14);S.cy(bar-Z*14,bar+Z*14,3.6,'coussin',1)
    S.bx(A(-62,37,0),(15,4,42),'coussin',rd=2);S.bx(A(-62,32,0),(7,1.2,38),'cadre')
    for z in(28,-28):S.cy(A(-62,2,z),A(-62,32,z),2.4,'cadre');S.bx(A(-62,1.6,z),(18,1.6,3),'cadre',rd=1)
    return S,J
def calf(e):
    S=Scene();h0=14;a=lerp(20,-36,e);ff=D2(a);dn=-D2(a+90);ball=A(11,h0,0);an=ball-ff*10.5-dn*7.4;P=A(an[0]*.6-1,an[1]+84.6,0);p=shoulder(P,0,0,(0,0),1)
    J=body(S,P,0,0,2,both(lambda s:(p*A(1,1,0)+A(17,3,s*21),X,N(-Z*s*.5-Y),N(A(-.2,-1,s*.6)))),both(lambda s:(an+Z*s*9,ff,X,dn)),dict(),sh=(0,0))
    S.bx(A(22,h0/2-.6,0),(14,h0/2-.6,24),'semelle',rd=.8);y=p[1]+9
    for s in(1,-1):S.bx(A(p[0]+3,y,s*14),(13,3.4,5),'coussin',rd=1.8);S.bx(A(p[0]+28,y+1,s*14),(16,2.2,2.4),'cadre');S.cy(A(p[0]+10,p[1]+3,s*21),A(p[0]+24,p[1]+3,s*21),1.6,'caoutchouc');S.cy(A(p[0]+23,p[1]+3,s*21),A(p[0]+24,y,s*15),1.4,'cadre')
    S.bx(A(46,y,0),(4,6,18),'cadre',rd=1);S.bx(A(46,96,0),(2.6,96,4),'cadre',rd=1);S.bx(A(40,2,0),(34,2,5),'cadre',rd=1);pile(S,62,190,y-CALF0);return S,J
CALF0=0
def seated_calf(e):
    S=Scene();h0=12;a=lerp(18,-30,e);ff=D2(a);dn=-D2(a+90);ball=A(50,h0,0);an=ball-ff*10.5-dn*7.4;P=A(0,57,0);J=body(S,P,-2,4,4,both(lambda s:(A(33,71+(an[1]-16)*.7,s*7),Z,N(-Y),N(A(-.7,-.6,s*1)))),both(lambda s:(an+Z*s*9,ff,N(A(.2,1,0)),dn)),dict(),sh=(1.5,-.5))
    k=J[1]['kn'];S.bx(A(58,h0/2-.6,0),(10,h0/2-.6,22),'semelle',rd=.8);S.bx(A(-1,44,0),(17,3.5,16),'coussin',rd=2);S.cy(A(0,2,0),A(0,40,0),3,'cadre');S.bx(A(26,3,0),(42,2.4,4),'cadre',rd=1);S.bx(A(-8,1.6,0),(3,1.6,20),'cadre',rd=1)
    c=A(k[0]-6,k[1]+8.6,0);S.bx(c,(6.5,3.4,20),'coussin',rd=1.8);pv=A(86,44,0);S.cy(c+A(2,3.5,0),pv+A(0,8,0),2.4,'cadre');S.cy(pv-Z*4,pv+Z*4,4.5,'acier',.5);S.bx(A(86,23,0),(3,23,3),'cadre',rd=1);S.bx(A(74,3,0),(14,2.4,4),'cadre',rd=1)
    S.cy(A(33,71+(an[1]-16)*.7,-13),A(33,71+(an[1]-16)*.7,13),1.5,'caoutchouc');S.cy(A(33,71+(an[1]-16)*.7,0),c+A(3,3,0),1.5,'cadre');m=lerp(c+A(2,3.5,0),pv+A(0,8,0),.42)
    for s in(1,-1):S.cy(m,m+Z*s*30,2,'acier');S.cy(m+Z*s*22,m+Z*s*27,15,'caoutchouc',1);S.cy(m+Z*s*21.7,m+Z*s*27.3,10,'accent',.2);S.cy(m+Z*s*21.4,m+Z*s*27.6,8.8,'caoutchouc',.3)
    return S,J
# ---- abdominaux
def tapis(S,x,L):S.bx(A(x,.8,0),(L,.8,34),'coussin',rd=.6)
def crunch(e):
    S=Scene();P=A(0,12,0);cp=lerp(-88,-57,e);hp=lerp(-80,-34,e);p=shoulder(P,-88,cp,(0,0),1);hf,hu=rot(hp);hc=torso(P,-88,cp)(.3,46)+hu*10
    J=body(S,P,-88,cp,hp,both(lambda s:(hc+hu*1-hf*4+Z*s*12.5,N(hu+hf*.3),-Z*s,N(-hf*lerp(.15,.6,e)+hu*.2+Z*s*1.2))),both(lambda s:(A(47,9.3,s*12),N(A(1,0,s*.12)),N(A(0,1,s*.1)))),dict(),sh=(1,lerp(0,1.5,e)));tapis(S,-10,92);return S,J
def cable_crunch(e):
    S=Scene();P=A(lerp(-2,-9,e),51.5,0);cp=lerp(16,74,e);pp=lerp(10,30,e);hp=lerp(24,98,e);hf,hu=rot(hp);hc=torso(P,pp,cp)(.3,46)+hu*10;h={}
    for s in(1,-1):h[s]=(hc+hu*5+hf*8.5+Z*s*10.5,N(hu),-Z*s,N(-hu*.7+hf*.7+Z*s*.8))
    J=body(S,P,pp,cp,hp,h,both(lambda s:(A(-42,9.6,s*10),N(A(-1,-.25,0)),N(A(1,-.2,0)),N(A(-.2,1,0)))),dict(),sh=(2,2));m=(J[1]['gr']+J[-1]['gr'])/2;top=A(46,190,0);q=N(top-m);r=m+q*22
    for s in(1,-1):g=J[s]['gr'];S.cy(g-hu*5,g+hu*5,1.3,'cable');S.cy(g-hu*9,g-hu*5,2.3,'caoutchouc',1);S.cy(g+hu*5,r,1.1,'cable')
    S.cy(r-q*2,r+q*2,1.6,'acier');S.cy(r,top,.55,'cable');poulie(S,top+A(6,3,0));S.bx(A(70,199,0),(30,3,4),'cadre',rd=1);pile(S,90,200,np.linalg.norm(top-m)-CC0);tapis(S,-12,52);return S,J
CC0=0
def leg_raise(e):
    S=Scene();P=A(0,lerp(12.8,15.6,e),0);a=np.radians(lerp(5,86,e));v=A(np.cos(a),np.sin(a),0);n=A(-np.sin(a),np.cos(a),0)
    J=body(S,P,lerp(-90,-98,e),-88,-86,both(lambda s:(A(1,2.2,s*24),X,-Y,N(A(0,.6,s*.6)),'plat')),both(lambda s:(P+v*84.3+Z*s*6,N(v*.75+n*.65),n,N(v*.65-n*.75))),dict(),sh=(0,-1.5));tapis(S,-4,96);return S,J
def knee_raise(e):
    S=Scene();H=226;cp=lerp(0,-9,e);pp=lerp(2,-24,e);sh=(0,4);z=26;p=shoulder(A(0,0,0),pp,cp,sh,1);P=A(-1-p[0],H-np.sqrt(D0**2-(z-p[2])**2)-p[1],0);a=np.radians(lerp(-86,24,e));k=A(np.cos(a),np.sin(a),0)*LT;b=np.radians(lerp(-92,-82,e));an=P+k+A(np.cos(b),np.sin(b),0)*(LS-.05)
    J=body(S,P,pp,cp,lerp(0,8,e),both(lambda s:(A(0,H,s*z),Z,X,N(A(-1,0,s*.6)))),both(lambda s:(an+Z*s*8,N(A(1,-.35,0)),N(k-(an-P)*.4+Y*.05+X*.2),A(-.35,-1,0))),dict(),sh=sh);S.cy(A(0,H,-66),A(0,H,66),1.6,'acier')
    for s in(1,-1):S.bx(A(0,H/2,s*68),(3.5,H/2+2,3),'cadre',rd=1);S.bx(A(0,2,s*68),(34,2,4),'cadre',rd=1)
    return S,J
def plank(e):
    S=Scene();sy=34.5+.5*np.sin(np.pi*e);an=A(0,17.5,0);a=np.degrees(np.arcsin((sy-17.5)/135.2));u=D2(a);P=an+u*84.6;pp=90-a;p=shoulder(P,pp,pp,(1,0),1);el=A(p[0]+1,p[1]-28.9,0)
    J=body(S,P,pp,pp,pp-12,both(lambda s:(A(p[0]+1+LF+LG,6.4,s*p[2]*.92),N(Y),-Z*s,N(A(-.6,-1,0)))),both(lambda s:(an+Z*s*8,N(A(.22,-1,0)),D2(a-90),A(-1,-.2,0))),dict(),sh=(1,0));tapis(S,75,100);return S,J
def _fente(e):
    from lot3 import lunge_move   # pas en avant puis retour debout
    return lunge_move(e,0)
NEW={'chest-press':chest_press,'cable-cross':cable_cross,'dips':dips,'close-bench':close_bench,'pullup':pullup,'row-db':row_db,'ohp':ohp,'shoulder-press-m':shoulder_m,'rear-fly':rear_fly,'rear-machine':rear_m,'face-pull':face_pull,'shrug':shrug,'curl-ez':curl_ez,'cable-curl':cable_curl,'rope-ext':rope_ext,'skull':skull,
 'goblet':goblet,'hack':hack,'leg-press':leg_press,'bulgarian':lambda e:split(e,1),'lunge':lambda e:_fente(e),'leg-curl':leg_curl,'legcurl-seated':legcurl_s,'hip-thrust':hip_thrust,'calf':calf,'seated-calf':seated_calf,'crunch':crunch,'cable-crunch':cable_crunch,'leg-raise':leg_raise,'knee-raise':knee_raise,'plank':plank}
EXO.update(NEW)
_f=dict(exos._F);exos._F.clear();exos._F['pullup']=lambda s:free_elbow(s,-Y,40,.05);exos._smooth();exos._F.update(_f)
for k in(0,1):
    m=lambda n:(EXO[n](0)[1][1]['gr']+EXO[n](0)[1][-1]['gr'])/2
    PULL0=0;PULL0=np.linalg.norm(m('face-pull')-A(105,162,0));ROPE0=np.linalg.norm(A(33,189,0)-m('rope-ext'));CC0=np.linalg.norm(A(46,190,0)-m('cable-crunch'));CALF0=0;CALF0=shoulder(A(0,0,0),0,0,(0,0),1)[1]+EXO['calf'](0)[1][1]['hip'][1]+9
q4=dict(quad=1,quad_l=1,quad_m=1);tr=dict(triceps=1,triceps_l=1);mo=dict(mollet=1,mollet_l=1);ds_=dict(dors=1,trap=.4,grand_rond=.6,biceps=.4,brach=.3,delt_p=.3)
c=lambda y,x,yaw,p,d:cam(A(x,y,0),yaw,p,d)
CAM.update({'chest-press':c(94,2,50,10,570),'cable-cross':c(104,0,72,8,640),'dips':c(108,-2,60,6,610),'close-bench':c(62,-12,48,20,500),'pullup':c(116,-4,-142,2,690),'row-db':c(66,-6,-28,16,440),'ohp':c(116,2,44,7,610),'shoulder-press-m':c(94,-6,52,9,580),'rear-fly':c(74,0,-52,20,460),'rear-machine':c(94,14,-122,14,560),'face-pull':c(104,42,-34,9,580),'shrug':c(92,0,-152,8,460),
 'curl-ez':c(88,6,42,6,455),'cable-curl':c(98,34,34,7,560),'rope-ext':c(100,34,-28,7,570),'skull':c(62,-16,34,16,470),'goblet':c(84,0,42,7,480),'hack':c(84,-10,34,8,560),'leg-press':c(66,30,22,10,560),'bulgarian':c(76,-22,34,9,500),'lunge':c(80,-14,32,8,500),'leg-curl':c(58,2,-36,22,480),'legcurl-seated':c(70,22,24,2,470),'hip-thrust':c(44,-10,-20,4,460),'calf':c(96,16,-38,6,560),'seated-calf':c(60,30,-36,8,450),'crunch':c(28,-8,30,19,430),'cable-crunch':c(102,18,30,6,590),'leg-raise':c(46,2,26,15,510),'knee-raise':c(118,0,44,2,690),'plank':c(26,88,42,3,450)})
ACT1={'chest-press':dict(pec=1,delt_a=.5,triceps=.4,triceps_l=.4),'cable-cross':dict(pec=1,delt_a=.4),'dips':dict(pec=1,triceps=.6,triceps_l=.6,delt_a=.4),'close-bench':dict(tr,pec=.5,delt_a=.35),'pullup':ds_,'row-db':ds_,'ohp':dict(delt_a=1,delt=1,delt_p=.5,triceps=.28,triceps_l=.28,trap=.3),'shoulder-press-m':dict(delt_a=1,delt=1,delt_p=.5,triceps=.28,triceps_l=.28),
 'rear-fly':dict(delt_p=1,delt=.6,trap=.45),'rear-machine':dict(delt_p=1,delt=.6,trap=.45),'face-pull':dict(delt_p=1,delt=.6,trap=.5),'shrug':dict(trap=1),'curl-ez':dict(biceps=1,brach=.5,avbras=.25),'cable-curl':dict(biceps=1,brach=.5,avbras=.2),'rope-ext':tr,'skull':tr,
 'goblet':dict(q4,fess=.6,add=.4),'hack':dict(q4,fess=.6),'leg-press':dict(q4,fess=.6,add=.4),'bulgarian':dict(q4,fess=.6),'lunge':dict(q4,fess=.6),'leg-curl':dict(isch=1,isch_m=1),'legcurl-seated':dict(isch=1,isch_m=1),'hip-thrust':dict(fess=1,isch=.4,isch_m=.4),'calf':mo,'seated-calf':mo,'crunch':dict(abdo=1),'cable-crunch':dict(abdo=1,obl=.3),'leg-raise':dict(abdo=1),'knee-raise':dict(abdo=1,obl=.3),'plank':dict(abdo=1,obl=.6)}
CEN={'face-pull':40,'cable-curl':30,'rope-ext':20,'leg-press':25,'plank':80,'hack':-5,'skull':-16,'close-bench':-16}
