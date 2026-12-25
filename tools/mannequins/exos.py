from body import *
lerp=lambda a,b,t:a+(b-a)*t
FEET=lambda x=0,z=11,y=7.7,ang=12,kp=X:{s:(A(x,y,s*z),A(np.cos(np.radians(ang)),0,s*np.sin(np.radians(ang))),N(kp+Z*s*.15)) for s in(1,-1)}
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
_P={}
_F=dict(bench=lambda s:free_elbow(s,X,62),pulldown=lambda s:free_elbow(s,-Y,40,.05))
def pole(n,s,e):  # direction du coude, lissee dans le temps
    if (n,s) not in _P:return _F[n](s)
    t=e*60;i=min(59,int(t));a=_P[n,s];return N(a[i]+(a[i+1]-a[i])*(t-i))
def _smooth():
    for n in _F:
        raw={s:[] for s in(1,-1)}
        for i in range(61):
            J=EXO[n](i/60)[1]
            for s in raw:j=J[s];u=N(j['w']-j['sh']);v=j['el']-j['sh'];raw[s].append(N(v-u*np.dot(v,u)))
        for s in raw:
            a=np.array(raw[s]);k=np.exp(-np.arange(-18,19)**2/(2*7.**2));k/=k.sum();p=np.pad(a,((18,18),(0,0)),'edge');_P[n,s]=np.stack([np.convolve(p[:,c],k,'valid') for c in range(3)],1)
def curl(e):
    """debout, coudes fixes pres du buste ; paume vers la cuisse puis vers le haut avant l'horizontale"""
    S=Scene();P=A(0,92.3,0);hands={}
    for s in(1,-1):
        sh=shoulder(P,0,-1,(-.6,-.6),s);th=np.radians(lerp(6,137,e));up=np.radians(lerp(0,3.5,sm(.6,1,e)));el=sh+N(A(np.sin(up),-np.cos(up),s*.17))*LU
        a=up+th;d=N(A(np.sin(a),-np.cos(a),s*lerp(.13,.04,e)))
        t=sm(0,.56,e);side=N(np.cross(d,Z));flex=A(np.cos(a),np.sin(a),0);c,k=np.cos(t*np.pi/2),np.sin(t*np.pi/2)
        ax=N(-side*c+Z*s*k);ax=N(ax-d*np.dot(ax,d));pal=N(-Z*s*c+flex*k);m=N(np.cross(ax,d));m=m if np.dot(m,pal)>0 else -m
        w=el+d*LF;hands[s]=(w+d*LG+m*1.7,ax,pal,N(el-(sh+w)/2))
    J=body(S,P,0,-1,2,hands,FEET(0,11),dict(biceps=e),sh=(-.6,-.6))
    for s in(1,-1):dumbbell(S,J[s]['gr'],hands[s][1])
    return S,J
B_TOUCH,B_GRIP,B_LOCK=(-36.5,23.2),33.0,70.2   # contact bas du sternum ; prise = 1,8 x largeur d'epaules
def bench(e):
    """e=0 barre sur le bas des pectoraux, e=1 bras tendus au-dessus de l'epaule ; trajectoire en J"""
    S=Scene();top=45;P=A(0,top+9.5,0);xs=-49.6;yt=top+B_LOCK
    bar=A(lerp(B_TOUCH[0],xs,1-(1-e)**1.8),lerp(top+B_TOUCH[1],yt,e),0)
    hands={s:(bar+Z*s*(B_GRIP-GR()),Z,X,pole('bench',s,e)) for s in(1,-1)}
    feet={s:(A(38,7.7,s*19),N(A(1,0,s*.3)),N(A(.5,1,s*.2))) for s in(1,-1)}
    J=body(S,P,-95,-84,-88,hands,feet,dict(pec=e,triceps=e),sh=(-1.8,-1))
    barbell(S,bar)
    S.bx(A(-33,top-4,0),(48,4,14),'coussin',rd=2);S.bx(A(-33,top-9,0),(46,1.2,6),'cadre')
    for x in(5,-66):S.cy(A(x,2,0),A(x,top-8,0),2.6,'cadre');S.bx(A(x,1.6,0),(3,1.6,22),'cadre',rd=1)
    S.bx(A(-30,8,0),(36,2,2.4),'cadre')
    for s in(1,-1):
        S.bx(A(-76,57,s*41),(3,57,3),'cadre',rd=1);S.bx(A(-69.5,top+62,s*41),(5,1.2,2.6),'acier',rd=.5);S.bx(A(-65.3,top+64.5,s*41),(1.2,3.6,2.6),'acier',rd=.5);S.bx(A(-72,1.6,s*41),(22,1.6,3.2),'cadre',rd=1)
    S.bx(A(-76,30,0),(2.4,2.4,41),'cadre')
    return S,J
PX,PG=0.7,34.0  # aplomb du cable ; demi-prise
def pulldown(e): # e=1 barre en bas
    """assis, cuisses calees ; epaules abaissees d'abord, barre a la verticale jusqu'au haut de la poitrine"""
    S=Scene();seat=50;P=A(-2,seat+10,0);lean=lerp(-8,-15,sm(0,.8,e));y1=P[1]+51
    by=lerp(P[1]+PY,y1,e);bar=A(PX,by,0);sl=5.5/24
    hands={s:(bar+Z*s*(PG-GR())-Y*(PG-GR()-26)*sl,N(Z-Y*s*sl),X,pole('pulldown',s,e)) for s in(1,-1)}
    feet={s:(A(41,7.7,s*13),N(A(1,0,s*.15)),N(A(.3,1,s*.1))) for s in(1,-1)}
    J=body(S,P,-3,lean,lerp(-9,-7,e),hands,feet,dict(dors=e,biceps=e*.5),sh=(lerp(0,-1.6,sm(.2,1,e)),lerp(3.5,-1.5,sm(0,.45,e))))
    S.cy(bar-Z*26,bar+Z*26,1.3,'acier')
    for s in(1,-1):S.cy(bar+Z*s*26,bar+Z*s*50-Y*5.5,1.3,'acier');S.cy(bar+Z*s*30-Y*4*sl,bar+Z*s*47-Y*21*sl,1.7,'caoutchouc')
    H=212
    S.cy(bar,bar+Y*5,1.6,'acier');S.cy(bar+Y*5,A(PX,H-3,0),.55,'cable')
    S.cy(A(PX+7,H-3,-1.8),A(PX+7,H-3,1.8),7,'acier',.5);S.cy(A(PX+7,H-3,-2.2),A(PX+7,H-3,2.2),2,'accent',.3)
    S.bx(A(44,H+5,0),(48,3,4),'cadre',rd=1);S.cy(A(84,H-3,-1.8),A(84,H-3,1.8),7,'acier',.5);S.bx(A(97,112,0),(3.5,112,5),'cadre',rd=1)
    lift=P[1]+PY-by # cable direct : la charge monte d'autant que la barre descend
    S.cy(A(78,lift+78,0),A(78,H-4,0),.55,'cable')
    for s in(1,-1):S.cy(A(78,4,s*9),A(78,H+3,s*9),1.1,'acier')
    for i in range(12):
        y=8+i*5.4+(lift if i>=7 else 0);S.bx(A(78,y+3,0),(7,2.4,15),'pile',rd=.5)
    S.bx(A(78,8+12*5.4+lift+2,0),(5,1.6,12),'accent',rd=.5)
    S.bx(A(50,1.8,0),(50,1.8,5),'cadre',rd=1)
    for x in (-2,84):S.bx(A(x,1.8,0),(4,1.8,27),'cadre',rd=1)
    S.bx(A(-1,seat-3.5,0),(19,3.5,18),'coussin',rd=2);S.cy(A(2,2,0),A(2,seat-7,0),3,'cadre')
    S.cy(A(27,seat+PADY,-24),A(27,seat+PADY,24),5.2,'coussin',1.5);S.bx(A(52,seat+12,0),(2.8,14,3),'cadre');S.bx(A(40,seat+PADY,0),(13,2,2),'cadre');S.bx(A(66,seat,0),(30,2.4,2.6),'cadre')
    return S,J
PY,PADY=110.5,15.9
CAM=dict(curl=cam(A(6,88,0),38,6,455),bench=cam(A(-12,58,0),52,24,500),pulldown=cam(A(32,106,0),-138,9,590))
EXO=dict(curl=curl,bench=bench,pulldown=pulldown)

# amplitude complete : coude a 172 deg en position tendue
def _solve():
    global B_LOCK,PY
    def ang(J):j=J[1];u,v=N(j['el']-j['sh']),N(j['w']-j['el']);return 180-np.degrees(np.arccos(np.clip(u@v,-1,1)))
    for nm in('B_LOCK','PY'):
        lo,hi=(60,80) if nm=='B_LOCK' else (90,130)
        for _ in range(18):
            mid=(lo+hi)/2;globals()[nm]=mid;a=ang(bench(1)[1] if nm=='B_LOCK' else pulldown(0)[1]);lo,hi=(mid,hi) if a<172 else (lo,mid)
_solve();_smooth();_solve()
