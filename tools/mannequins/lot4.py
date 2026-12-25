# lot 4 : machines, poulies et poids du corps de priorite 2
import exos,lot1,lot2,lot3
from lot3 import *
from lot3 import _all
xy=lambda v:v*A(1,1,0)
def arc(lo,hi,R,side):
    """trajet en arc de cercle de lo a hi, bras de levier de longueur constante"""
    v=hi-lo;n=side*N(A(-v[1],v[0],0));o=(lo+hi)/2+n*np.sqrt(max(R*R-(v@v)/4,1));a0=np.arctan2(*(lo-o)[[1,0]]);a1=np.arctan2(*(hi-o)[[1,0]]);da=(a1-a0+np.pi)%(2*np.pi)-np.pi
    return o,lambda e:o+R*A(np.cos(a0+da*e),np.sin(a0+da*e),0)
def ventre(S,P,pp,cp,x1=42,H=150,u=20):
    """siege avec appui contre la poitrine"""
    S.bx(A(P[0],P[1]-13,0),(17,3.5,15),'coussin',rd=2);S.cy(A(P[0]+4,2,0),A(P[0]+4,P[1]-16,0),2.8,'cadre');c=torso(P,pp,cp)(15.8,u);cf,cu=rot(cp);S.bx(c,(3.5,15,11),'coussin',cf,cu,2)
    S.bx(A((c[0]+x1)/2+2,c[1],0),((x1-c[0])/2,2.5,2.5),'cadre');S.bx(A(x1,H/2,0),(3.5,H/2,5),'cadre',rd=1);S.bx(A((P[0]+x1)/2,3,0),((x1-P[0])/2,2.2,3),'cadre');S.bx(A(P[0],1.6,0),(3,1.6,18),'cadre',rd=1)
def mach(e,cp,lohi,R,side,z,ax,pal,pole,act,sh=((0,0),(0,0)),pp=None,hp=None,dos=1,zl=42,px=None,H=160,L=34,feet=None,lift=32,post=1):
    S=Scene();P=A(0,60,0);cp0,cp1=cp if isinstance(cp,tuple) else (cp,cp);c=lerp(cp0,cp1,e);pp=c*.6 if pp is None else pp;hp=c*.4 if hp is None else hp;s_=(lerp(sh[0][0],sh[1][0],e),lerp(sh[0][1],sh[1][1],e))
    lo,hi=lohi(shoulder(P,pp,cp0,sh[0],1)*A(1,1,0),shoulder(P,pp,cp1,sh[1],1)*A(1,1,0),torso(P,pp,cp1));o,f=arc(lo,hi,R,side);b=f(e);zz=lerp(z[0],z[1],e)
    J=body(S,P,pp,c,hp,both(lambda s:(b+Z*s*zz,ax(s,e),pal(s,e),pole(s,e))),feet or (ASSIS() if dos else both(lambda s:(A(24,7.7,s*24),N(A(1,0,s*.3)),N(A(.6,1,s*.7))))),act(e),sh=s_)
    if dos:siege(S,P,cp0,L=L);pile(S,px or -56,H,lerp(0,lift,e))
    else:ventre(S,P,pp,cp0);pile(S,px or 62,H,lerp(0,lift,e))
    for s in(1,-1):
        g=J[s]['gr'];a=ax(s,e);S.cy(g-a*7,g+a*7,1.7,'caoutchouc');k=A(b[0],b[1],s*zl);S.cy(g,k,1.7,'cadre') if abs(a[2])<.5 else S.cy(g,k,1.6,'cadre');S.cy(k,o+Z*s*zl,2.3,'cadre');S.cy(o+Z*s*(zl-4),o+Z*s*(zl+4),4.5,'acier',.5)
        if post:S.bx(A(o[0],o[1]/2,s*zl),(3,o[1]/2+3,3),'cadre',rd=1);S.bx(A(o[0],2,s*zl),(14,2,3.5),'cadre',rd=1)
    S.bx(o,(2.4,2.4,zl),'cadre',rd=.8);return S,J
# ---- machines guidees
chest_inc=lambda e:mach(e,-24,lambda p0,p1,T:(T(15.5,30),p1+D2(46)*60),78,1,(33,28),lambda s,e:Z,lambda s,e:D2(-20),lambda s,e:N(A(-.2,-.8,s*1)),lambda e:dict(pec=e,triceps=e*.6),((-1.6,-1),(-1.6,-1)))
seal=lambda e:mach(e,8,lambda p0,p1,T:(p0+D2(-9)*61.5,T(9,13)),95,-1,(20,22),lambda s,e:Y,lambda s,e:-Z*s,lambda s,e:N(A(-1,-.35,s*.25)),lambda e:dict(dors=e,biceps=e*.4),((2,.5),(-2,-1)),dos=0,zl=40,px=68)
high_row=lambda e:mach(e,6,lambda p0,p1,T:(p0+D2(50)*61.5,T(9,20)),62,1,(24,25),lambda s,e:N(Z*s+X*.3) if 0 else N(A(.45,-.2,s)),lambda s,e:N(A(1,-.6,-s*.3)),lambda s,e:N(A(-.55,-1,s*.35)),lambda e:dict(dors=e,biceps=e*.4),((1.5,3),(-2,-1)),dos=0,zl=42,px=92,H=170)
low_row=lambda e:mach(e,8,lambda p0,p1,T:(p0+D2(-34)*61.5,T(8,9)),92,-1,(20,22),lambda s,e:N(A(.35,1,0)),lambda s,e:-Z*s,lambda s,e:N(A(-1,-.1,s*.25)),lambda e:dict(dors=e,biceps=e*.4),((2,0),(-2,-1)),dos=0,zl=40,px=68)
dips_seat=lambda e:mach(e,(3,3),lambda p0,p1,T:(xy(p0)+A(9,-28,0),xy(p1)+A(9,-60.4,0)),58,-1,(25,24),lambda s,e:X,lambda s,e:-Y,lambda s,e:N(A(-1,.15,s*.25)),lambda e:dict(pec=e*.4,triceps=e),((0,2),(0,-.5)),zl=40,px=-78,H=140,L=30)
def lat_var(e,close):
    return LC(e) if close else LW(e)
_hb=("hands={s:(bar+Z*s*(PG-GR())-Y*(PG-GR()-26)*sl,N(Z-Y*s*sl),X,pole('pulldown',s,e)) for s in(1,-1)}","hands={s:(bar+Z*s*6.2,X,-Z*s,N(A(.55,-1,s*.35))) for s in(1,-1)}")
LC=var(exos.pulldown,'lat-close',_hb,("S.cy(bar-Z*26,bar+Z*26,1.3,'acier')","S.cy(bar+Y*9-Z*2,bar+Y*9+Z*2,2,'acier')"),("for s in(1,-1):S.cy(bar+Z*s*26,bar+Z*s*50-Y*5.5,1.3,'acier');S.cy(bar+Z*s*30-Y*4*sl,bar+Z*s*47-Y*21*sl,1.7,'caoutchouc')","for s in(1,-1):S.cy(bar+Z*s*6.2-X*6.5,bar+Z*s*6.2+X*6.5,1.7,'caoutchouc');[S.cy(bar+Z*s*6.2+X*6.5*q,bar+Y*9,1,'acier') for q in(1,-1)]"),("S.cy(bar,bar+Y*5,1.6,'acier');S.cy(bar+Y*5","S.cy(bar+Y*9,bar+Y*12,1.6,'acier');S.cy(bar+Y*12"),("y1=P[1]+51","y1=P[1]+44"))
LW=var(exos.pulldown,'lat-wide',("bar-Z*26,bar+Z*26","bar-Z*26,bar+Z*26"));LC.__globals__.update(PX=8.5,PADY=exos.PADY);LW.__globals__.update(PG=43.0,PADY=exos.PADY,PX=exos.PX)
for F in(LC,LW):
    a,b=80,130
    for _ in range(18):
        m=(a+b)/2;F.__globals__['PY']=m;j=F(0)[1][1];u,v=N(j['el']-j['sh']),N(j['w']-j['el']);a,b=(m,b) if 180-np.degrees(np.arccos(np.clip(u@v,-1,1)))<171 else (a,m)
def assist_pullup(e):
    S=Scene();H=218;cp=lerp(-2,-13,e);sh=(lerp(0,-1.8,e),lerp(5,-1.5,sm(0,.5,e)));z=33;p=shoulder(A(0,0,0),cp*.7,cp,sh,1);dn=lerp(np.sqrt(D0**2-(z-p[2])**2-4),21,e);P=A(lerp(-1,-9,e)-p[0],H-dn-p[1],0)
    J=body(S,P,cp*.7,cp,lerp(2,-10,e),both(lambda s:(A(0,H,s*z),Z,X,exos.pole('pullup',s,e))),both(lambda s:(P+A(3-39,-41.5,s*8),N(A(-1,-.15,0)),N(A(1,-.1,0)),N(A(-.2,1,0)))),dict(dors=e,biceps=e*.6),sh=sh);S.cy(A(0,H,-60),A(0,H,60),1.6,'acier')
    k=xy(J[1]['kn']);c=k+A(-9,-9.3,0);S.bx(c,(17,3.5,16),'coussin',rd=2);S.bx(A((c[0]+44)/2,c[1]-6,0),((44-c[0])/2+4,2.4,3),'cadre',rd=.8);S.bx(A(44,c[1]-6,0),(4,8,6),'cadre',rd=1)
    for s in(1,-1):S.cy(A(44,4,s*4),A(44,H,s*4),1.4,'acier');S.bx(A(20,H/2,s*62),(3.5,H/2+2,3),'cadre',rd=1);S.bx(A(10,H,s*62),(12,2.5,3),'cadre',rd=1);S.bx(A(20,2,s*62),(34,2,4),'cadre',rd=1)
    S.bx(A(44,H,0),(4,3,10),'cadre',rd=1);S.bx(A(32,H,0),(12,2.5,2.5),'cadre',rd=1);S.bx(A(20,H,0),(2.5,2.5,62),'cadre',rd=1);S.bx(A(44,2,0),(30,2,5),'cadre',rd=1);pile(S,66,170,lerp(22,0,e));return S,J
def straight_arm(e):
    S=Scene();P=A(-12,91,0);cp=lerp(20,12,e);pp=lerp(13,8,e);sh=(lerp(1,-1,e),lerp(2.5,-1.5,sm(0,.5,e)));p=shoulder(P,pp,cp,sh,1);th=lerp(32,-66,e);d=D2(th);b=xy(p)+d*60.2;pal=D2(th-90)
    J=body(S,P,pp,cp,8,both(lambda s:(b+Z*s*20,Z,pal,N(D2(th+90)*.5+Z*s))),DEB(-8),dict(dors=e),sh=sh);S.cy(b-Z*28,b+Z*28,1.4,'acier')
    for s in(1,-1):S.cy(b+Z*s*28,b+Z*s*29.5,2.2,'caoutchouc')
    top=A(74,186,0);q=N(top-b);S.cy(b,b+q*5,1.6,'acier');S.cy(b+q*5,top,.55,'cable');poulie(S,top+A(5,5,0));S.bx(A(88,193,0),(18,3,4),'cadre',rd=1);pile(S,104,197,np.linalg.norm(top-b)-SA0);return S,J
SA0=0
def tbar(e):
    S=Scene();th=54;P=A(-21,84,0);sh=(lerp(1.5,-2.2,e),lerp(.5,-.5,e));p=shoulder(P,48,th,sh,1);T=torso(P,48,th);pv=A(-88,5,0);lo=A(p[0]+2,p[1]-np.sqrt(D0**2-12.3**2-4),0);R=np.linalg.norm(lo-pv);f0=np.arctan2(lo[1]-5,lo[0]+88);yh=T(24,8)[1];f1=np.arcsin((yh-5)/R);f=lerp(f0,f1,e);u=A(np.cos(f),np.sin(f),0);n=A(-u[1],u[0],0);g=pv+u*R
    J=body(S,P,48,th,36,both(lambda s:(g+Z*s*6.2,u,-Z*s,N(A(-1,.55,s*.3)))),DEB(0,18),dict(dors=e,biceps=e*.4),sh=sh)
    b=g-n*7;b0=pv-n*7*0;ub=N(b-pv);S.cy(pv,b+ub*42,1.5,'acier');S.cy(b+ub*22,b+ub*42,2.4,'acier');S.cy(b+ub*24,b+ub*29,13.5,'caoutchouc',1);S.cy(b+ub*23.8,b+ub*29.2,10,'accent',.2);S.cy(b+ub*23.5,b+ub*29.5,8.8,'caoutchouc',.5);S.cy(b+ub*29.5,b+ub*34,13.5,'caoutchouc',1)
    for s in(1,-1):S.cy(g+Z*s*6.2-u*6.5,g+Z*s*6.2+u*6.5,1.6,'caoutchouc');[S.cy(g+Z*s*6.2+u*6.5*k,b+u*3*k,1,'acier') for k in(1,-1)]
    S.bx(pv+A(-2,-2.5,0),(9,2.4,9),'cadre',rd=1);S.cy(pv-Z*4,pv+Z*4,3.4,'acier',.5);return S,J
def hyperext(e):
    S=Scene();u=D2(45);n=D2(-45);P=A(8,82,0);pp=lerp(84,46,e);cp=lerp(128,46,e);hp=lerp(116,44,e);hf,hu=rot(hp);hc=torso(P,pp,cp)(.3,46)+hu*10;an=P-u*84.2
    J=body(S,P,pp,cp,hp,both(lambda s:(hc+hu*1-hf*4+Z*s*12.5,N(hu+hf*.3),-Z*s,N(-hf*.3+hu*.2+Z*s*1.2))),both(lambda s:(an+Z*s*9,n,n,-u)),dict(fess=.6+.4*e,isch=e),sh=(0,0))
    c=P-u*10+n*13;S.bx(c,(12,3.8,17),'coussin',u,n,2);S.cy(c+n*3,A(c[0]+n[0]*3+4,3,0),2.8,'cadre');r=an+D2(135)*9.5+u*3;S.cy(r-Z*18,r+Z*18,4.4,'coussin',1.2);f=an-u*9.4+n*5;S.bx(f,(17,1.6,19),'semelle',n,u,.6)
    q=f-u*3;S.cy(A(q[0],3,0),q,2.6,'cadre');S.cy(q,c+n*6-u*2,2.4,'cadre');S.cy(r,f+D2(135)*16,2,'cadre');S.bx(A((q[0]+c[0])/2+4,3,0),((c[0]-q[0])/2+16,2.2,3),'cadre',rd=1)
    for x in(q[0]-6,c[0]+16):S.bx(A(x,1.6,0),(3,1.6,24),'cadre',rd=1)
    return S,J
# ---- epaules
def lat_machine(e):
    S=Scene();P=A(0,60,0);cp=-4;sh=(0,lerp(-.5,1,e));h={};q={};f=np.radians(lerp(14,86,e))
    for s in(1,-1):
        p=shoulder(P,-2,cp,sh,s);r=Z*s*np.sin(f)-Y*np.cos(f);i=-Z*s*np.cos(f)-Y*np.sin(f);el=p+N(r+X*.12)*LU;w=el+X*(LF+LG);h[s]=(w+i*1.7,r,i,lambda a,t,el=el:N(el-(a+t)/2));q[s]=(p,r,i,el)
    J=body(S,P,-2,cp,0,h,ASSIS(),dict(delt=e),sh=sh);siege(S,P,cp,L=33)
    for s in(1,-1):
        p,r,i,el=q[s];S.bx(el-i*7.4+X*7,(10,2.6,5.5),'coussin',X,i,1.6);o=A(-26,p[1],s*p[2]);a=el-i*11+X*7;b=A(-26,0,0)+(a-A(a[0],0,0));S.cy(a,b,1.9,'cadre');S.cy(b,o,2.2,'cadre');S.cy(o-X*4,o+X*4,4.5,'acier',.5);g=J[s]['gr'];S.cy(g-r*6,g+r*6,1.5,'caoutchouc');S.cy(g-r*6,el-i*10-r*6*0+X*14,1.2,'cadre')
    S.bx(A(-34,p[1],0),(4,3.5,24),'cadre',rd=1);S.bx(A(-38,p[1]/2+4,0),(3.5,p[1]/2+4,5),'cadre',rd=1);pile(S,-58,150,lerp(0,30,e));return S,J
def rear_cable(e):
    S=Scene();P=A(0,91.4,0);cp=4;sh=(lerp(1.4,-2,e),-.5);h={};c={}
    for s in(1,-1):
        p=shoulder(P,2,cp,sh,s);f=np.radians(lerp(-13,84,e));r=X*np.cos(f)+Z*s*np.sin(f);i=X*np.sin(f)-Z*s*np.cos(f);g=p+r*58.5+Y*s*2.2*(1-e);h[s]=(g,Y,i,N(-i-Y*.3));c[s]=g
    J=body(S,P,2,cp,2,h,{1:(A(14,7.7,10),X,X),-1:(A(-14,7.7,-10),X,X)},dict(delt=e*.8),sh=sh)
    for s in(1,-1):
        g=c[s];pu=A(46,150,-s*112);q=N(pu-g);r=g+q*9
        for k in(1,-1):S.cy(g+Y*k*6,r,.7,'acier')
        S.cy(g-Y*6,g+Y*6,1.6,'caoutchouc');S.cy(r,pu,.55,'cable');S.cy(pu-X*1.8+Y*0,pu+X*1.8,6,'acier',.5);x=A(46,0,s*122);S.bx(x+Y*104,(3.5,104,3.5),'cadre',rd=1);S.bx(x+Y*2,(24,2,8),'cadre',rd=1);S.bx(A(46,150,s*117),(4,6,3),'cadre',rd=.8)
    S.bx(A(46,209,0),(3.5,3,124),'cadre',rd=1);return S,J
# ---- bras
def pupitre(e,kind):
    """kind : ez, machine (pupitre), curl (dossier), tri (extension)"""
    S=Scene();P=A(0,60,0);dos=kind in('curl','tri');cp=-5 if dos else 9;ua=dict(ez=-50,machine=-46,curl=-30,tri=-24)[kind];sh=(2.6,0);p=shoulder(P,cp*.6,cp,sh,1);u=D2(ua);el=xy(p)+u*LU;th=ua+(lerp(118,7,e) if kind=='tri' else lerp(8,122,e));d=D2(th);fl=D2(th+90);sg=-1 if kind=='tri' else 1;z=14 if kind=='tri' else 16.5;neu=kind=='tri';bar=el+d*(LF+LG-.2)+(fl*1.7*sg if not neu else 0)
    if kind=='ez':k=ez(S,bar,d);h=both(lambda s:(*k(s,z),fl,N(-D2(ua+90))))
    elif neu:h=both(lambda s:(bar+Z*s*z,fl,-Z*s,N(-D2(ua+90))))
    else:h=both(lambda s:(bar+Z*s*z,Z,fl*sg,N(-D2(ua+90))))
    J=body(S,P,cp*.6,cp,cp+6,h,ASSIS() if dos else both(lambda s:(A(30,7.7,s*25),N(A(1,0,s*.3)),N(A(.7,1,s*.6)))),dict(triceps=e) if neu else dict(biceps=e),sh=sh)
    c=el-u*3-D2(ua+90)*8.4;S.bx(c,(13,3.2,22),'coussin',u,D2(ua+90),1.8);b=c-D2(ua+90)*3
    if dos:siege(S,P,cp,L=33)
    else:S.bx(A(P[0]-2,P[1]-13,0),(16,3.5,15),'coussin',rd=2);S.cy(A(0,2,0),A(0,P[1]-16,0),2.8,'cadre');S.bx(A(0,1.6,0),(3,1.6,20),'cadre',rd=1)
    x=b[0]+6;S.cy(b,A(x,b[1]-8,0),2.6,'cadre');S.cy(A(x,3,0),A(x,b[1]-8,0),2.8,'cadre');S.bx(A(x/2,3,0),(x/2+4,2.2,3),'cadre');S.bx(A(x,1.6,0),(3,1.6,22),'cadre',rd=1)
    if kind!='ez':
        zl=30
        for s in(1,-1):
            o=el+Z*s*zl;k=bar+Z*s*zl;S.cy(o-Z*3,o+Z*3,5,'acier',.5);S.cy(o,k,2.1,'cadre')
            if neu:S.cy(bar+Z*s*z-fl*6.5,bar+Z*s*z+fl*6.5,1.7,'caoutchouc');S.cy(bar+Z*s*z+d*3.5,k+d*3.5,1.5,'cadre');S.cy(k,k+d*3.5,2.1,'cadre')
            S.cy(o,A(x,b[1]-10,s*zl),2,'cadre')
        S.cy(A(x,b[1]-10,-zl),A(x,b[1]-10,zl),2.2,'cadre')
        if not neu:S.cy(bar-Z*zl,bar+Z*zl,1.5,'caoutchouc')
        pile(S,x+30,140,lerp(0,30,e));S.bx(A(x+15,3,0),(18,2.2,3),'cadre')
    return S,J
MAIN_CUISSE=(27,56.8,-27)   # main libre posee sur la cuisse
def conc(e):
    S=Scene();P=A(0,54.5,0);cp=46;pp=34;sh=(1.5,0);p=shoulder(P,pp,cp,sh,1);el=p+N(A(.10,-1,-.12))*LU;a=np.radians(lerp(6,128,e));d=N(A(np.sin(a)*.95,-np.cos(a),-.30*np.sin(a)));fl=N(A(np.cos(a),np.sin(a),0));ax=N(Z-d*d[2]);m=N(np.cross(ax,d));m=m if m@fl>0 else -m;q=shoulder(P,pp,cp,sh,-1)
    J=body(S,P,pp,cp,58,{1:(el+d*(LF+LG)+m*1.7,ax,fl,lambda a_,t:N(el-(a_+t)/2)),-1:(A(*MAIN_CUISSE),N(X*1-Z*.45-Y*.12),-Y,N(A(-.3,.2,-1)),'plat')},both(lambda s:(A(40,7.7,s*31),N(A(1,0,s*.5)),N(A(.8,1,s*.7)))),dict(biceps=e),sh=sh);dumbbell(S,J[1]['gr'],ax);banc(S);return S,J
def bench_dips(e):
    S=Scene();y=lerp(75.5,101.5,e);cp=lerp(2,-3,e);sh=(lerp(1,-.5,e),lerp(2.5,0,e));p=shoulder(A(0,0,0),cp,cp,sh,1);P=A(lerp(9.5,2,e)-p[0]-7,y-p[1],0)
    J=body(S,P,cp,cp,0,both(lambda s:(A(-10,45.6,s*21),N(X+Z*s*.15),-Y,N(A(-1,.2,s*.15)),'plat')),both(lambda s:(A(70,9.4,s*9),N(A(.45,1,0)),N(A(.3,1,0)),N(A(1,-.45,0)))),dict(triceps=e,pec=e*.4),sh=sh)
    S.bx(A(-24,41,0),(17,4,48),'coussin',rd=2);S.bx(A(-24,36,0),(8,1.2,44),'cadre')
    for z in(34,-34):S.cy(A(-24,2,z),A(-24,36,z),2.4,'cadre');S.bx(A(-24,1.6,z),(18,1.6,3),'cadre',rd=1)
    return S,J
# ---- jambes
def step_up(e):
    S=Scene();h=38;q=sm(.12,.95,e);P=A(lerp(-13,13,sm(0,.75,e)),lerp(89.5,h+92.2,sm(.05,1,e)),0);cp=lerp(12,1,e);sh=(0,-1.5);r=lerp(A(-26,10,-10),A(13,7.7+h,-10),q)+Y*13*np.sin(np.pi*q)-X*6*np.sin(np.pi*q);g=lerp(12,0,q)+22*np.sin(np.pi*q)
    J=body(S,P,cp*.6,cp,cp*.4,{s:REPOS(P,cp*.6,cp,sh,s) for s in(1,-1)},{1:(A(14,7.7+h,10),N(A(1,0,.08)),N(A(1,.2,.12))),-1:(r,D2(-g),N(A(1,.1,-.08)))},dict(quad=e,fess=.7+.3*e),sh=sh);halteres(S,J,lambda s:X)
    S.bx(A(16,h-4.2,0),(20,4,40),'coussin',rd=1.6);S.bx(A(16,h-9,0),(14,1.2,36),'cadre')
    for z in(28,-28):S.cy(A(16,2,z),A(16,h-9,z),2.6,'cadre');S.bx(A(16,1.6,z),(20,1.6,3),'cadre',rd=1)
    return S,J
glute_drive=var(lot2.hip_thrust,'glute-drive',("barbell(S,bar,r=14);","S.cy(bar-Z*30,bar+Z*30,1.8,'cadre');o_=A(80,54,0);[(S.cy(bar+Z*s*30,o_+Z*s*30,2.4,'cadre'),S.cy(o_+Z*s*26,o_+Z*s*34,4.5,'acier',.5),S.bx(A(80,27,s*30),(3,29,3),'cadre',rd=1),S.cy(lerp(bar,o_,.42)+Z*s*30,lerp(bar,o_,.42)+Z*s*46,2,'acier'),S.cy(lerp(bar,o_,.42)+Z*s*34,lerp(bar,o_,.42)+Z*s*39,15,'caoutchouc',1),S.cy(lerp(bar,o_,.42)+Z*s*33.7,lerp(bar,o_,.42)+Z*s*39.3,10,'accent',.2),S.cy(lerp(bar,o_,.42)+Z*s*33.4,lerp(bar,o_,.42)+Z*s*39.6,8.8,'caoutchouc',.3)) for s in(1,-1)];S.bx(A(80,2,0),(4,2,36),'cadre',rd=1);S.bx(A(10,2,0),(72,2,3),'cadre',rd=1);"),("3.6,'coussin',1)","4.6,'coussin',1.5)"),("dict(fess=.95","dict(fess1=1.,fess=.95") if "dict(fess=.95" in inspect.getsource(lot2.hip_thrust) else ("isch=e*.6","isch=e*.6"))
def kick_cable(e):
    S=Scene();P=A(0,91.6,0);cp=lerp(14,20,e);pp=lerp(6,13,e);sh=(1,0);p=shoulder(P,pp,cp,sh,1);f=lerp(-80,-121,e);d=D2(f);an=P+d*83.4;ff=D2(f+90)
    J=body(S,P,pp,cp,6,both(lambda s:(A(p[0]+43,p[1]-22,s*17),Z,-Y if 0 else N(X-Y),N(A(-.4,-1,s*.5)))),{1:(an+Z*9,ff,ff,d),-1:(A(1,7.7,-9),N(A(1,0,-.1)),N(A(1,0,-.1)))},dict(fess1=1.,fess=.95+.6*e,isch=e*.6),sh=sh)
    x=p[0]+43;S.cy(A(x,p[1]-22,-26),A(x,p[1]-22,26),1.6,'acier');S.bx(A(x+9,p[1]-22,0),(9,2,2),'cadre');k=xy(J[1]['an'])+Z*J[1]['an'][2]-d*3;S.cy(k-d*2.5,k+d*2.5,5.0,'caoutchouc',.8);pu=A(x+4,13,9);S.cy(k+ff*4.5,pu,.55,'cable');poulie(S,pu+A(5,-3,0));S.bx(A(x+14,10,4),(8,3,8),'cadre');pile(S,x+26,190,np.linalg.norm(k-pu)-KC0);return S,J
KC0=0
def cuisses(e,ab):
    S=Scene();P=A(0,60,0);cp=-14;f=np.radians(lerp(6,42,e) if ab else lerp(44,5,e));kn={};ft={}
    for s in(1,-1):
        u=N(X*np.cos(f)+Z*s*np.sin(f)-Y*.02);k=A(P[0],P[1]+1,s*9)+u*LT;kn[s]=(u,k);ft[s]=(k+N(-Y+u*.12)*LS,u,N(u+Y*.25))
    J=body(S,P,-10,cp,-6,both(lambda s:(A(2,54,s*27),X,N(-Y-Z*s*.3),N(A(-1,0,s*.35)))),ft,dict(add1=1.,add=.5+.5*e) if not ab else dict(fess1=1.,fess=.6+.6*e),sh=(-.5,-1));siege(S,P,cp,L=33,w=17)
    for s in(1,-1):
        u,k=kn[s];l=N(np.cross(Y,u))*(1 if np.cross(Y,u)[2]*s>0 else -1);g=1 if ab else -1;c=k+l*g*9.6-u*4;S.bx(c,(9,8,2.6),'coussin',u,Y,1.6);o=A(3,40,s*7);S.cy(c-Y*4+l*g*3,A(c[0],40,c[2])+l*g*3,1.9,'cadre');S.cy(A(c[0],40,c[2])+l*g*3,o,2.2,'cadre');S.cy(o-Y*3,o+Y*3,4,'acier',.5);q=ft[s][0];S.bx(q-Y*9+u*5,(12,1.4,5),'semelle',u,Y,.5);S.cy(q-Y*10+u*2,A(3,q[1]-10,s*7) if 0 else A(c[0]*.6,40,c[2]*.6),1.6,'cadre')
        S.cy(A(-7,54,s*27),A(10,54,s*27),1.5,'caoutchouc');S.cy(A(-6,54,s*27),A(-6,43,s*18),1.2,'cadre')
    pile(S,-56,150,lerp(0,26,e));return S,J
calf_press=var(lot2.leg_press,'calf-press',("lam=lerp(47,83.4,e);","a_=np.radians(lerp(-20,34,e));ff_=n*np.cos(a_)+v*np.sin(a_);so_=v*np.cos(a_)-n*np.sin(a_);"),("an=P+v*lam+n*lerp(9,2,e)","an=P+v*83.6+n*4;ball=an+ff_*10.5+so_*7.4;lam=(ball-P)@v-7.0;q0=(ball-P)@n"),("(an+Z*s*12,N(n+Z*s*.18),N(n+Z*s*.3),v)","(an+Z*s*10,ff_,N(n+Z*s*.05),so_)"),("+n*6;S.bx(pl,","+n*31;S.bx(pl,"),("r0=P+v*30-n*20+Z*s*33","r0=P+v*30-n*8+Z*s*33"),("dict(quad=e,fess=.6+.4*e)","dict()"),("q=pl-n*22+v*5","q=pl-n*35+v*5"),("S.bx(pl+v*4,(2.4,20,22)","S.bx(pl+v*4-n*8,(2.4,28,22)"))
# ---- abdominaux
def crunch_m(e):
    S=Scene();P=A(0,60,0);cp=lerp(-5,38,e);pp=lerp(-4,6,e);T=torso(P,pp,cp);hp=lerp(0,44,e);cf,cu=rot(cp)
    J=body(S,P,pp,cp,hp,both(lambda s:(T(17,33,s*15),N(cu*.4+Z*s) if 0 else cu,N(-Z*s),N(-cu+Z*s*.35-cf*.1))),ASSIS(),dict(),sh=(1.5,0));siege(S,P,-5,L=26);c=T(15.8,28);S.bx(c,(3,8,9.5),'coussin',cf,cu,1.8);o=A(-1,P[1]+14,0)
    for s in(1,-1):g=T(17,33,s*15);S.cy(g-cu*6.5,g+cu*6.5,1.6,'caoutchouc');k=T(22,24);S.cy(g-cu*6.5,k+Z*s*8,1.4,'cadre');S.cy(c+cf*2,k,2,'cadre');S.cy(k,k+Z*s*27,2.1,'cadre');S.cy(k+Z*s*27,o+Z*s*27,2.3,'cadre');S.cy(o+Z*s*24,o+Z*s*31,5,'acier',.5);S.bx(A(o[0]-6,o[1]/2,s*29),(3,o[1]/2,2.6),'cadre',rd=1);S.bx(A(o[0]-6,2,s*24),(20,2,3),'cadre',rd=1)
    pile(S,-56,150,lerp(0,26,e));return S,J
def ab_wheel(e):
    S=Scene();kn=A(-34,9.6,0);f=lerp(42,84,e);P=kn+D2(f)*42.8;pp=lerp(80,62,e);cp=lerp(97,84,e);sh=(0,lerp(4,1,e));p=shoulder(P,pp,cp,sh,1);y=10.5;z=11;g=A(p[0]+np.sqrt(max(D0**2-(z-p[2])**2-(p[1]-y)**2,0)),y,0)
    J=body(S,P,pp,cp,lerp(92,76,e),both(lambda s:(g+Z*s*z,Z,N(A(.25,-1,0)),N(A(-.3,.5,s*1)))),both(lambda s:(kn+D2(178)*LS+Z*s*5+Y*0,N(A(-1,-.2,0)),D2(f-90),N(A(-.2,1,0)))),dict(),sh=sh);S.cy(g-Z*18,g+Z*18,1.5,'caoutchouc');S.cy(g-Z*2.4,g+Z*2.4,9.2,'caoutchouc',1);S.cy(g-Z*2.7,g+Z*2.7,6.4,'accent',.2);S.cy(g-Z*3,g+Z*3,5.2,'acier',.4);S.bx(A(-46,.8,0),(38,.8,30),'coussin',rd=.6);return S,J
# ---- fonctionnel
def farmer(e):
    """marche sur place, haltere dans chaque main"""
    S=Scene();P=A(0,91.8+.6*np.cos(4*np.pi*e)*0,0);sh=(0,-1);ft={}
    for s in(1,-1):
        q=e if s>0 else 1-e;k=max(0,2*q-1);k=k*k*(3-2*k);an=A(lerp(0,-3,k),lerp(7.7,33,k),s*9);ft[s]=(an,D2(-24*k),N(A(1,.2,s*.05)))
    J=body(S,P,0,1,2,{s:REPOS(P,0,1,sh,s) for s in(1,-1)},ft,dict(trap=1),sh=sh);halteres(S,J,lambda s:X);return S,J
def kb_swing(e):
    S=Scene();t=1-e;th=lerp(1,60,t);P=A(lerp(0,-25,t),lerp(91.6,78,t**1.2),0);sh=(lerp(1.5,0,t),0);p=shoulder(P,th*.93,th,sh,1);f=lerp(-4,-113,t);d=D2(f);z=5.5;g=xy(p)+d*np.sqrt(D0**2-(p[2]-z)**2)*.985
    J=body(S,P,th*.93,th,th*.6,both(lambda s:(g+Z*s*z,Z,D2(f-90),N(-D2(f-90)*.4+Z*s*.8-Y*.2))),both(lambda s:(A(0,7.7,s*18),N(A(1,0,s*.3)),N(A(1,.1,s*.35)))),dict(fess1=1.,fess=.6+.6*e,isch=e),sh=sh);S.cy(g-Z*9,g+Z*9,1.7,'acier',.8);c=g+d*17
    for s in(1,-1):S.cy(g+Z*s*9,c-d*6+Z*s*6.5,1.7,'acier',.8)
    S.sp(c-d*1,c+d*2.5,9.6,.4,9.0,'peau',k=.5);S.p[-1][0]=1 if 0 else S.p[-1][0];S.p[-1][1]=101;S.cy(c-Z*9.9,c+Z*9.9,5,'accent',1);S.cy(c+d*8,c+d*11,6.5,'caoutchouc',1);return S,J
NEW={'chest-press-inc':chest_inc,'seal-row':seal,'high-row':high_row,'low-row':low_row,'dips-seated':dips_seat,'lat-wide':lambda e:LW(e),'lat-close':lambda e:LC(e),'assist-pullup':assist_pullup,'straight-arm':straight_arm,'tbar':tbar,'hyperext':hyperext,'lateral-machine':lat_machine,'rear-cable':rear_cable,'preacher':lambda e:pupitre(e,'ez'),'preacher-machine':lambda e:pupitre(e,'machine'),'curl-machine':lambda e:pupitre(e,'curl'),'tri-machine':lambda e:pupitre(e,'tri'),'conc-curl':conc,'bench-dips':bench_dips,
 'step-up':step_up,'glute-drive':glute_drive,'cable-kickback':kick_cable,'adductor':lambda e:cuisses(e,0),'abductor':lambda e:cuisses(e,1),'calf-press':calf_press,'crunch-machine':crunch_m,'ab-wheel':ab_wheel,'farmer':farmer,'kb-swing':kb_swing}
EXO.update(NEW)
SA0=np.linalg.norm(A(74,186,0)-(EXO['straight-arm'](0)[1][1]['gr'])*A(1,1,0));KC0=EXO['cable-kickback'](0) and 0
def _kc():
    S,J=kick_cable(0);x=shoulder(A(0,91.6,0),6,14,(1,0),1)[0]+43;return np.linalg.norm(J[1]['an']-A(x+4,13,9))
KC0=_kc()
CAM.update({'chest-press-inc':c(98,-4,50,10,600),'seal-row':c(92,26,-40,10,580),'high-row':c(98,34,-40,10,620),'low-row':c(92,26,-40,10,580),'dips-seated':c(84,-14,-12,9,560),'lat-wide':CAM['pulldown'],'lat-close':CAM['pulldown'],'assist-pullup':c(116,14,-140,4,700),'straight-arm':c(100,30,-28,7,590),'tbar':c(70,-14,-34,12,520),'hyperext':c(76,4,-34,8,500),'lateral-machine':c(88,-6,52,10,560),'rear-cable':c(104,18,-112,10,680),
 'preacher':c(76,14,40,9,470),'preacher-machine':c(80,26,36,9,540),'curl-machine':c(80,20,36,9,560),'tri-machine':c(80,20,-30,9,560),'conc-curl':c(62,6,52,8,430),'bench-dips':c(56,18,-28,10,460),'step-up':c(96,-2,32,7,580),'glute-drive':c(44,8,-22,8,540),'cable-kickback':c(94,18,-24,6,560),'adductor':c(76,-2,68,16,520),'abductor':c(76,-2,42,20,520),'calf-press':CAM['leg-press'],'crunch-machine':c(82,-6,38,8,520),'ab-wheel':c(38,14,28,8,470),'farmer':c(88,0,44,6,450),'kb-swing':c(88,8,-32,6,500)})
_b=dict(biceps=1,brach=.5,avbras=.2);_d=lot3.ACT1['row-db2'];_v=lot2.ACT1['pullup']
ACT1={'chest-press-inc':dict(pec=1,delt_a=.6,triceps=.4,triceps_l=.4),'seal-row':dict(_d,lomb=0),'high-row':dict(_d,lomb=0),'low-row':dict(_d,lomb=0),'dips-seated':dict(tr,pec=.5,delt_a=.35),'lat-wide':_v,'lat-close':_v,'assist-pullup':_v,'straight-arm':dict(dors=1,grand_rond=.7,triceps=.25),'tbar':_d,'hyperext':dict(lomb=1,fess=.6,isch=.5,isch_m=.5),'lateral-machine':dict(delt=1,delt_a=.4,delt_p=.35),'rear-cable':dict(delt_p=1,delt=.6,trap=.45),'preacher':_b,'preacher-machine':_b,'curl-machine':_b,'tri-machine':tr,'conc-curl':_b,'bench-dips':dict(tr,pec=.4,delt_a=.4),
 'step-up':dict(q4,fess=.6),'glute-drive':dict(fess=1,isch=.4,isch_m=.4),'cable-kickback':dict(fess=1,isch=.4,isch_m=.4),'adductor':dict(add=1),'abductor':dict(fess=1),'calf-press':mo,'crunch-machine':dict(abdo=1,obl=.3),'ab-wheel':dict(abdo=1,obl=.4,dors=.3),'farmer':dict(avbras=1,trap=.6,abdo=.3),'kb-swing':dict(fess=1,isch=.6,isch_m=.6,lomb=.5,delt_a=.3,delt=.3)}
CEN={'seal-row':30,'high-row':45,'low-row':30,'lat-wide':30,'lat-close':30,'assist-pullup':25,'straight-arm':40,'tbar':-15,'rear-cable':25,'preacher-machine':25,'curl-machine':15,'tri-machine':15,'bench-dips':20,'glute-drive':15,'cable-kickback':25,'calf-press':25,'ab-wheel':20,'crunch-machine':-15}
