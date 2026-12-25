import numpy as np, struct
A=lambda *a:np.array(a,float)
def N(v):return v/(np.linalg.norm(v)+1e-9)
Z=A(0,0,1);Y=A(0,1,0);X=A(1,0,0)
# identifiants des muscles
IDS=dict(peau=0,pec=1,delt=2,biceps=3,brach=4,triceps=5,avbras=6,dors=7,trap=8,lomb=9,abdo=10,obl=11,cou=12,fess=13,quad=14,isch=15,add=16,mollet=17,tibia=18,main=19,tete=20,chaussure=21,grand_rond=22,short=23,delt_a=24,delt_p=25,quad_l=26,quad_m=27,triceps_l=28,mollet_l=29,isch_m=30,brassiere=31,cheveux=32,elastique=33,bonnet=34,
 acier=100,caoutchouc=101,accent=102,coussin=103,cadre=104,cable=105,pile=106,semelle=107)
# morphologie : largeurs (cm), epaisseurs relatives, volume des muscles
MORPH=dict(h=dict(sh=18.3,hip=9,tw=1,td=1,arm=1,fore=1,leg=1,shank=1,neck=1,head=1,b=1,bt=1,bl=1,pelv=1),
 f=dict(sh=15.4,hip=9.6,tw=.80,td=.84,arm=.80,fore=.80,leg=.97,shank=.88,neck=.76,head=.94,b=.62,bt=.55,bl=.86,pelv=.98))
M=dict(MORPH['h'],sexe='h')
def sexe(x):M.update(MORPH[x],sexe=x)
def AB():return .05 if M['sexe']=='f' else 0   # epaules plus etroites, hanches plus larges : bras pendants un peu plus ouverts
def GR():return 2.4 if M['sexe']=='f' else 0   # prise un peu moins large, a la mesure de ses epaules
# coiffure de la femme : chignon quand la queue toucherait le banc, la barre ou le sol (liste donnee par hairf.py)
CHIGNON=set('''abductor adductor arnold bench bench-inc bench-inc-bb cable-crunch calf-press chest-press chest-press-conv chest-press-dec chest-press-inc close-bench crunch crunch-decl crunch-machine crunch-rev curl-machine db-bench db-decline db-pullover dead-bug decline dips-seated floor-press fly fly-dec fly-inc glute-bridge glute-drive good-morning hip-thrust hipthrust-uni incline-curl lateral-machine leg-ext leg-press leg-raise legcurl-seated legpress-h legpress-high legpress-uni ohp-db pec-deck pullover-m pushup-weighted roman-raise seated-ohp shoulder-press-m skull skull-db smith-bench smith-incline smith-ohp smith-squat squat tri-machine v-up'''.split())
def coiffe(n):M['chignon']=n in CHIGNON
class Scene:
    def __init__(s):s.p=[];s.k=1;s.b=1
    def sp(s,a,b,r0,m,r1,id,n=None,flat=1,bow=None,k=.9,skew=1):
        s.p.append([0,IDS[id],k,*a,*b,r0*s.k,m*s.b,r1*s.k,skew,*(N(n) if n is not None else X),flat,*(bow if bow is not None else (0,0,0)),0,0,0,0])
    def cy(s,a,b,r,id,rd=.3):s.p.append([1,IDS[id],0,*a,*b,r,0,rd,1,0,0,0,1,0,0,0,0,0,0,0])
    def bx(s,c,h,id,ux=X,uy=Y,rd=.6):s.p.append([2,IDS[id],0,*c,*ux,0,0,rd,1,*uy,1,*h,0,0,0,0])
def ik(a,t,l1,l2,pole):
    d=t-a;L=np.linalg.norm(d);L2=min(L,(l1+l2)*.9995);u=d/L;x=(L2*L2+l1*l1-l2*l2)/(2*L2);h=np.sqrt(max(l1*l1-x*x,0))
    p=pole-u*np.dot(pole,u);p=N(p);return a+u*x+p*h,p
LU,LF,LG=29,25.5,8.0;LT,LS=43,42
def rot(p):  # inclinaison (deg) : 0 = debout, + = vers l'avant
    r=np.radians(p);return A(np.cos(r),-np.sin(r),0),A(np.sin(r),np.cos(r),0)
def shoulder(P,pp,cp,sh,s):
    pf,pu=rot(pp);cf,cu=rot(cp);W=P+pu*7+N(pu+cu)*7;return W+cf*sh[0]+cu*(36.5+sh[1])+Z*s*M['sh']
def free_elbow(s,axis,ab,wt=.35,ref=None):
    """coude libre : avant-bras le plus vertical possible, bras a ~ab deg de l'axe du buste"""
    def f(a,t):
        u=N(t-a);v1=N(np.cross(u,X));v2=np.cross(u,v1);d=min(np.linalg.norm(t-a),(LU+LF)*.9995);x=(d*d+LU*LU-LF*LF)/(2*d);h=np.sqrt(max(LU*LU-x*x,0))
        th=np.linspace(0,2*np.pi,1441);p=np.cos(th)[:,None]*v1+np.sin(th)[:,None]*v2;el=a+u*x+p*h;fa=(t-el)/LF;up=(el-a)/LU
        c=np.degrees(np.arccos(np.clip(fa[:,1],-1,1)))**2+wt*(np.degrees(np.arccos(np.clip(up@axis,-1,1)))-ab)**2+1e4*((el[:,2]-a[2])*s<0)
        return p[int(c.argmin())]
    return f
def body(S,P,pp,cp,hp,hands,feet,act={},sh=(0,0),short=True):
    TS={}
    """P bassin; pp/cp/hp inclinaisons bassin/buste/tete; hands[s]=(prise,axe,paume,coude); feet[s]=(cheville,dir pied,genou)"""
    pf,pu=rot(pp);cf,cu=rot(cp);hf,hu=rot(hp)
    W=P+pu*7+N(pu+cu)*7
    tw,td=M['tw'],M['td'];fem=M['sexe']=='f'
    C=lambda f,u,s:W+f*td*cf+u*cu+s*tw*Z
    B=lambda f,u,s:P+f*pf*M['pelv']+u*pu+s*Z*M['pelv']
    def reg(k,b):S.k,S.b=k,b
    reg(tw,M['bt'])
    g=lambda m:act.get(m,0)
    # tronc
    S.sp(C(-.3,7,0),C(-1,31,0),12.2,2.2+(1.6 if fem else 0),11.5,'peau',cf,.70 if not fem else .74,k=2)
    S.sp(B(0,-1,0),C(0,4,0),13.2*M['pelv']/tw,-1.0-(1.2 if fem else 0),12.2,'peau',pf,.72,k=3)
    S.sp(B(0,1,-6),B(0,1,6),9/tw,0,9/tw,'peau',pf,.95,k=3)
    J={}
    for s in (1,-1):
        shp=C(sh[0]/td,36.5+sh[1],s*M['sh']/M['tw'])
        gr,ax,pal,pole=hands[s][:4];plat=len(hands[s])>4
        w=gr-N(gr-shp)*LG
        for _ in range(0 if plat else 8):
            el,pd=ik(shp,w,LU,LF,pole(shp,w) if callable(pole) else pole);d=N(w-el);m=np.cross(ax,d);m=N(m)*(1 if np.dot(m,pal)>0 else -1);w=gr-d*LG-m*1.7
        if plat:w=gr-pal*3.4-ax*3.5;m=pal
        el,pd=ik(shp,w,LU,LF,pole(shp,w) if callable(pole) else pole);U=N(el-shp);d=N(w-el)
        w=el+d*LF
        # direction biceps : vers l'avant-bras dans le plan de flexion
        b=-pd; b=N(b-U*np.dot(b,U)); l=np.cross(b,U); l=N(l)
        if np.dot(l,Z)*s<0 and abs(np.dot(l,Z))>.15:l=-l
        elif abs(np.dot(l,Z))<=.15 and np.dot(l,cu)<0:l=-l
        T=lambda t,B_=0,L_=0:shp+U*LU*t+(b*B_+l*L_)*M['arm'];reg(M['arm'],M['b'])
        S.sp(C(-1.5,35.5,s*8),shp-Z*s*1.5,4.6,.6,4.4,'peau',k=2)
        S.sp(T(0),T(1),4.0,0,3.3,'peau',k=1.5)
        cb=g('biceps')
        S.sp(T(.08,1.6,-.6),T(.97,1.5,0),1.4,2.5+.9*cb,1.0,'biceps',bow=b*(1.1+.7*cb),skew=1.0+.1*cb,k=1.3)
        S.sp(T(.45,.2,1.6),T(1.08,.6,1.5),1.2,1.7,1.2,'brach',k=1.3)
        ct=g('triceps')
        S.sp(T(.06,-1.8,-1.3),T(.9,-1.6,-.4),1.4,2.5+.5*ct,1.0,'triceps',bow=-b*1.2,skew=.85,k=1.1)
        S.sp(T(.14,-1.3,1.8),T(.95,-1.5,.7),1.4,2.1+.5*ct,.9,'triceps_l',bow=-b*.9+l*.5,skew=.85,k=1.1)
        S.sp(T(.97,-1.4),T(1.03,-1.2),2.4,0,2.3,'peau',k=1.5)
        # deltoide 3 faisceaux -> V deltoidien, cote exterieur
        out=N(Z*s*1.0+cu*.35);out=N(out-U*np.dot(out,U)*.9)
        cd=1.1*g('delt')
        ov=max(0,min(1,(np.dot(U,cu)-.35)/.5))*g('delt');ins=shp+U*LU*(.43-.05*ov)+out*3.2*M['arm']
        S.sp(C(3.5+sh[0],37.8+sh[1],s*14),ins,1.5,2.7+cd,.8,'delt_a',bow=cf*1.7+out*1.7,skew=.85,k=1.2)
        S.sp(C(-.5+sh[0],38.2+sh[1],s*16.6),ins,1.7,2.8+cd,.8,'delt',bow=out*2.6,skew=.9,k=1.8)
        S.sp(C(-5+sh[0],37.4+sh[1],s*14.5),ins,1.5,2.6+cd*.7,.8,'delt_p',bow=-cf*1.8+out*1.6,skew=.85,k=1.8)
        # avant-bras
        fb=N(b-d*np.dot(b,d)) if abs(np.dot(b,d))<.95 else m
        fl=N(np.cross(d,fb));fl=fl if np.dot(fl,l)>0 else -fl
        F=lambda t,B_=0,L_=0:el+d*LF*t+(fb*B_+fl*L_)*M['fore'];reg(M['fore'],M['b'])
        S.sp(F(0),F(1),3.2,.5,2.2,'peau',k=1.4)
        S.sp(T(.80,.4,2.3),F(.72,.3,1.4),1.1,1.9,.8,'avbras',bow=l*.7,skew=.8,k=1.1)
        S.sp(F(.0,.8,-1.8),F(.82,.9,-.6),1.3,1.9,.8,'avbras',bow=fb*.4-fl*.4,skew=.7,k=1.1)
        S.sp(F(.02,-1.2,1.3),F(.85,-.9,.5),1.2,1.7,.8,'avbras',bow=-fb*.5,skew=.7,k=1.1)
        S.sp(F(1),F(1)+d*1.5,2.3,0,2.4,'main',m,.75,k=1.2)
        # main fermee sur la prise
        reg(.86 if fem else 1,1)
        if plat:
            sd=N(np.cross(ax,pal));sd=sd if sd[2]*s<0 else -sd
            S.sp(w,gr-pal*1.9+ax*4,2.7,.4,2.6,'main',pal,.62,k=1.2)
            for i in range(4):S.sp(gr-pal*1.5+ax*4+sd*(i-1.5)*1.7,gr-pal*1.1+ax*(11.5-.8*abs(i-1.3))+sd*(i-1.5)*2.5,1.15,0,.85,'main',k=.35)
            S.sp(w+ax*1.5+sd*1.5,gr-pal*1.2+ax*4.5+sd*6.2,1.5,0,1.0,'main',k=.8)
        else:
            S.sp(w+d*2-m*.2,gr-m*2.3+d*1.2,2.6,.5,2.9,'main',m,.55,k=1.2)
            for i in range(4):
                o=ax*(i-1.5)*1.95
                p0=gr+o-m*1.9+d*2.3;p1=gr+o+m*.9+d*3.0;p2=gr+o+m*2.6+d*.6;p3=gr+o+m*1.9-d*1.5
                S.sp(p0,p1,1.12,0,1.05,'main',k=.35);S.sp(p1,p2,1.05,0,1.0,'main',k=.35);S.sp(p2,p3,1.0,0,.9,'main',k=.35)
            ts=1 if np.dot(ax,np.cross(d,m))*s>0 else -1   # pouce cote anatomique : pronation = pouces vers l'interieur
            TS[s]=ts
            th=ax*ts*4.0
            S.sp(w+d*2.5+ax*ts*2,gr+th-m*1.2-d*1.6,1.5,0,1.25,'main',k=.8);S.sp(gr+th-m*1.2-d*1.6,gr+th*.75+m*2.3-d*1.9,1.2,0,1.0,'main',k=.5)
        # pectoraux
        reg(tw,M['bt'])
        hi=T(.22,0,0)+cf*1.6;ov=max(0,min(1,(np.dot(U,cu)-.35)/.5))*g('delt')
        if ov:hi=hi*(1-ov)+(T(.02,0,0)+cf*2.6-Z*s*1.5)*ov
        cpec=g('pec')
        S.sp(C(6.2,35.6,s*4.5),hi,1.6,2.0+.4*cpec,1.5,'pec',cf,.75,bow=cf*2.2+cu*.4,skew=.9,k=1.5)
        S.sp(C(8.0,29,s*2.4),hi,2.4,2.6+.5*cpec,1.5,'pec',cf,.72,bow=cf*2.9,skew=.8,k=2.6)
        if not fem:S.sp(C(8.3,23,s*3.0),hi+U*.8,2.2,2.5+.5*cpec,1.3,'pec',cf,.72,bow=cf*3.2-cu*1.2+Z*s*.8,skew=.8,k=2.6)
        reg(tw,M['bt'])
        # dos
        hb=T(.2)-cf*1.2;cl=g('dors')
        S.sp(C(-8.6,20,s*2.5),hb,1.5,2.5+.5*cl,1.2,'dors',cf,.7,bow=-cf*2.2+Z*s*1.5-cu*1.5,k=3.5)
        S.sp(C(-8.4,10,s*3),hb,1.5,2.9+.6*cl,1.2,'dors',cf,.75,bow=-cf*1.8+Z*s*3.6-cu*1.0,k=3.5)
        S.sp(C(-7.2,0,s*4),hb,1.2,2.9+.6*cl,1.2,'dors',cf,.8,bow=-cf*.6+Z*s*4.6,skew=1.4,k=3.5)
        S.sp(C(-9.0,26,s*8),T(.12)-cf*2,1.5,1.9,1.1,'grand_rond',cf,.8,bow=-cf*1.3,k=1.3)
        S.sp(C(-9.0,22,s*10),T(.18)-cf*1.8,1.3,1.7,1.1,'grand_rond',cf,.8,bow=-cf*1.0+Z*s*.5,k=1.3)
        S.sp(C(-3.5,45,s*2.6),C(-1.6+sh[0],39.5+sh[1],s*15),2.3,1.5,1.2,'trap',bow=-cu*1.0,k=1.2)
        S.sp(C(-8.8,33,s*1.4),C(-4.5+sh[0],38.5+sh[1],s*14),2.0,1.8,1.0,'trap',cf,.75,bow=-cf*1.2,k=.9)
        S.sp(C(-9.0,17,s*1.2),C(-8.5,33,s*8),1.0,1.6,1.4,'trap',cf,.7,bow=-cf*.6,k=.8)
        S.sp(B(-8.2,3,s*3),C(-8.6,14,s*2.8),1.5,1.7,1.2,'lomb',k=1.0)
        # abdos, obliques, dentele
        if fem:reg(tw*.92,.4)
        for j,u in enumerate((15.5,10.2,4.9)):
            if not fem:S.sp(C(8.3-.15*j,u,s*1.9),C(7.9-.15*j,u+.3,s*4.6),2.25,.25,2.0,'abdo',cf,.62,k=1.2 if not fem else 2.6)
        if fem:S.sp(C(7.9,19.5,s*2.7),B(6.6,5,s*2.3),2.4,.5,2.0,'abdo',cf,.7,bow=cf*.5,k=2.2)
        else:S.sp(C(8.0,.2,s*2.4),B(5.2,3,s*1.8),2.2,.5,1.0,'abdo',cf,.75,k=1.1)
        S.sp(C(5.0,14,s*10.2),B(6.0,6,s*8.2),1.5,1.7,1.2,'obl',bow=Z*s*.8,k=.9 if not fem else 4)
        S.sp(C(1.0,10,s*12.2),B(2.5,8.5,s*11),1.4,1.8,1.3,'obl',bow=Z*s*.6,k=.9 if not fem else 4)
        S.sp(C(-3.5,8,s*11.5),B(-2.5,8.5,s*10.8),1.4,1.6,1.3,'obl',bow=Z*s*.5,k=.9 if not fem else 4)
        for j in range(0 if fem else 3):S.sp(C(6.2-.3*j,20.0-3.6*j,s*(9.8+.2*j)),C(1.5,22.5-3.6*j,s*13.2),.8,1.0,.7,'obl',k=.5)
        reg(tw,M['bt'])
        S.sp(C(5.6,37.5,s*1.6),C(-.8,47.5,s*5.0),.9,.8,1.1,'cou',k=1.3)
        # jambes
        hip=P+Z*s*M['hip'];an,ff,kp=feet[s][:3]
        kn,q=ik(hip,an,LT,LS,kp);T_=N(kn-hip);Sd=N(an-kn);lt=N(np.cross(q,T_));lt=lt if lt[2]*s>0 else -lt
        H=lambda t,q_=0,l_=0:hip+T_*LT*t+(q*q_+lt*l_)*M['leg'];reg(M['leg'],M['bl'])
        cq=g('quad');cg=g('fess')
        S.sp(H(0),H(1),6.6,.3,4.2,'peau',k=2)
        S.sp(H(.02,3.2,.8),H(.93,2.2,0),1.6,3.0+.5*cq,1.4,'quad',bow=q*1.7,skew=.9,k=1.3)
        S.sp(H(.08,1.0,3.6),H(.95,1.6,2.4),1.6,3.0+.5*cq,1.2,'quad_l',bow=lt*1.4+q*.6,skew=1.0,k=1.3)
        S.sp(H(.32,1.8,-2.6),H(.99,1.4,-2.5),1.2,2.9+.5*cq,1.4,'quad_m',bow=q*.6-lt*.8,skew=1.7,k=1.3)
        fa=g('add1')  # adducteurs muscle principal : ils passent devant le short
        S.sp(H(.0+.05*fa,.5+3*fa,-3.2-2.2*fa),H(.62+.12*fa,-.5+2.5*fa,-2.6-.6*fa),2.4+.8*fa,2.0+2.0*fa,1.4,'add',bow=-lt*.6,k=1)
        S.sp(H(.08,-3.0,1.6),H(1.03,-2.0,2.4),1.6,2.7,1.0,'isch',bow=-q*1.4,k=1.3)
        S.sp(H(.08,-3.0,-1.4),H(1.03,-2.0,-2.2),1.6,2.6,1.0,'isch_m',bow=-q*1.2,k=1.3)
        S.sp(kn+q*1.6-T_*1.5,kn+q*1.5+Sd*2,2.6,0,2.2,'peau',k=1.6)
        fp=g('fess1')  # fessier muscle principal : il passe devant le short
        S.sp(B(-5.0-1.3*fp,8,s*(3.8+1.6*fp)),H(.30,-3.0,3.4),3.2,3.9+.6*cg+1.7*fp,1.4,'fess',bow=-pf*2.2+lt*.6,skew=.95,k=1.2)
        S.sp(B(-1,11.5,s*(8.6+1.8*fp)),H(.1,0,4.5),1.8,2.2+1.9*fp,1.8,'fess',bow=lt*.8,k=1.2)
        sq=N(q-Sd*np.dot(q,Sd));K=lambda t,q_=0,l_=0:kn+Sd*LS*t+(sq*q_+lt*l_)*M['shank'];reg(M['shank'],M['bl'])
        S.sp(K(0),K(1),4.3,.3,2.7,'peau',k=1.5)
        S.sp(K(.0,-1.4,-1.7),K(.62,-1.2,-.7),1.7,2.6,1.0,'mollet',bow=-sq*1.0-lt*.5,skew=.85,k=1.4)
        S.sp(K(.0,-1.4,1.7),K(.58,-1.2,.7),1.7,2.4,1.0,'mollet_l',bow=-sq*.9+lt*.6,skew=.85,k=1.4)
        S.sp(K(.3,-1.0,0),K(.95,-1.8,0),2.4,.8,1.1,'mollet',k=.8)
        S.sp(K(.06,1.4,1.3),K(.85,1.0,.3),1.3,1.1,.8,'tibia',k=1.3)
        ff=N(ff);dn=-Y if len(feet[s])<4 else N(feet[s][3]-ff*np.dot(feet[s][3],ff));reg(.9 if fem else 1,1)
        S.sp(an-ff*3.2+dn*3.2,an+ff*13.5+dn*4.4,3.5,.6,2.6,'chaussure',k=1.2);S.sp(an-dn*1.5,an+dn*2+ff*3,3.4,0,3.6,'chaussure',k=2)
        S.bx(an+ff*5.0+dn*6.6,(11.0,1.0,3.5),'semelle',ff,-dn,1.0)
        J[s]=dict(sh=shp,el=el,w=w,gr=gr,kn=kn,hip=hip,an=an,m=m,d=d,ts=TS.get(s))
    reg(1,1)
    if short:
        S.sp(B(0,3.5,-5.0),B(0,3.5,5.0),11.0,0,11.0,'short',pf,.93,k=1.5);S.sp(B(0,8.0,-5.2),B(0,8.0,5.2),*((8.4,0,8.4) if fem else (10.2,0,10.2)),'short',pf,.95,k=2)
        S.sp(B(0,-3,0),B(0,8.5,0),13.7*M['pelv'],(-.2 if fem else .3),(12.0 if fem else 14.2),'short',pf,.82,k=2)
        S.sp(B(0,-3.5,-3.5),B(0,-3.5,3.5),8.6,0,8.6,'short',pf,.9,k=4)
        for s in(1,-1):
            j=J[s];t=N(j['kn']-j['hip']);S.sp(j['hip']+t*2,j['hip']+t*(12 if fem else 15),9.9 if not fem else 9.7,0,9.3 if not fem else 8.9,'short',k=3)
    if not fem:S.sp(C(7.7,17,0),B(6.6,3,0),2.0,.3,2.0,'abdo',k=1.5)
    S.sp(C(-8.7,14,0),C(-8.6,32,0),2.0,1.2,1.4,'trap',cf,.6,k=2.5);S.sp(B(-7.6,4,0),C(-8.3,17,0),1.8,.8,2.0,'lomb',k=1.6)
    # cou et tete
    reg(tw,M['bt'])
    nb=C(-1.5,39,0);hc=C(.3,46,0)+hu*10.5
    hk=M['head'];H=lambda f,u,s:hc+(f*hf+u*hu+s*Z)*hk
    reg(M['neck'],1)
    S.sp(nb,H(-1.5,-5,0),5.8,-.3,5.3,'cou',k=1.6)
    reg(hk,1)
    S.sp(H(-2.2,3.2,0),H(1.6,3.4,0),8.0,.2,7.6,'tete',Z,.90,k=2)
    S.sp(H(2.6,1,0),H(4.2,-6.3,0),6.1,0,(2.9 if fem else 3.4),'tete',Z,(.92 if fem else .98),k=2.5)
    S.sp(H(-1,-4.5,5.0),H(4.2,-7.4,1.8),1.5,0,1.6,'tete',k=2);S.sp(H(-1,-4.5,-5.0),H(4.2,-7.4,-1.8),1.5,0,1.6,'tete',k=2)
    S.sp(H(8.6,1.6,0),H(9.6,-1.9,0),.7,0,1.15,'tete',k=1.2)
    S.sp(H(8.0,2.7,-3.2),H(8.0,2.7,3.2),.9,0,.9,'tete',k=1.5)
    S.sp(H(7.6,-4.6,-1.4),H(7.6,-4.6,1.4),.8,0,.8,'tete',k=1.0)
    for s in (1,-1):S.sp(H(-.8,1.8,s*7.3),H(-.2,-1.0,s*7.0),1.3,0,.9,'tete',Z,.5,k=.5)
    if fem:
        # brassiere de sport
        reg(1,1)
        S.sp(C(3.4,35.6,-8),C(3.4,35.6,8),3.0,0,3.0,'peau',bow=cf*.6,k=2.5)
        S.sp(C(.2,20.5,0),C(-.4,28.0,0),13.5*tw,.6,13.6*tw,'brassiere',cf,.80,k=1.0)
        for s in(1,-1):
            S.sp(C(6.2,26.6,s*7.0),C(8.9,24.9,s*7.2),5.6,0,5.0,'bonnet',k=3.5)
            S.sp(C(6.5,25.2,s*9.2),C(.5,23.0,s*14.2),4.6,0,2.6,'bonnet',k=2.5);S.sp(C(8.6,29.8,-s*1),C(8.6,30.0,s*5.5),2.6,0,2.6,'brassiere',k=1.5)
            tr=lambda f,u,z:C(f,u,s*z)
            for a_,b_ in((tr(10.6,28.5,7.6),tr(8.2,34.5,8.4)),(tr(8.2,34.5,8.4),tr(3.6,39.0,9.0)),(tr(3.6,39.0,9.0),tr(-3.5,40.6,8.6)),(tr(-3.5,40.6,8.6),tr(-9.6,35,6.2)),(tr(-9.6,35,6.2),tr(-10.6,27,4.0))):S.sp(a_,b_,1.35,0,1.35,'brassiere',k=.5)
        # cheveux tires en queue de cheval, balancement nul (tete fixe)
        reg(hk,1)
        S.sp(H(-2.9,3.7,0),H(.8,4.6,0),8.35,.2,7.75,'cheveux',Z,.92,k=1.0)
        if M.get('chignon'):   # queue remontee quand elle toucherait la barre, le banc ou le sol
            S.sp(H(-5.6,9.6,0),H(-6.6,10.8,0),2.2,0,2.2,'elastique',k=.5);S.sp(H(-6.6,12.2,-.9),H(-6.6,12.2,.9),3.1,.2,3.1,'cheveux',k=1.0)
        else:
            S.sp(H(-9.6,6.2,0),H(-11.4,6.6,0),2.3,0,2.3,'elastique',k=.5)
            S.sp(H(-11.0,6.6,0),H(-14.6,-1.5,0),2.2,1.6,2.4,'cheveux',Z,.8,bow=-hf*2.0+hu*1.4,k=1.0)
            S.sp(H(-14.6,-1.5,0),H(-12.6,-13.5,0),2.6,.7,.5,'cheveux',Z,.8,bow=-hf*1.6,k=1.4)
            S.sp(H(-13.2,3,1.0),H(-13.0,-11.5,1.2),1.3,.8,.4,'cheveux',bow=-hf*1.2,k=.5)
    reg(1,1)
    return J
def dumbbell(S,c,ax):
    if M['sexe']=='f':
        S.cy(c-ax*7,c+ax*7,1.3,'acier')
        for s in(1,-1):S.cy(c+ax*s*5.8,c+ax*s*11.0,4.6,'caoutchouc',.7);S.cy(c+ax*s*10.9,c+ax*s*11.5,1.9,'acier',.2)
        return
    S.cy(c-ax*7,c+ax*7,1.35,'acier')
    for s in (1,-1):
        S.cy(c+ax*s*6.2,c+ax*s*11.4,5.6,'caoutchouc',.7);S.cy(c+ax*s*11.2,c+ax*s*14.2,4.5,'caoutchouc',.6);S.cy(c+ax*s*14.0,c+ax*s*14.6,2.2,'acier',.2)
def barbell(S,c,half=76,pl=52,r=20.5):
    S.cy(c-Z*half,c+Z*half,1.35,'acier')
    for s in (1,-1):
        S.cy(c+Z*s*(pl-3),c+Z*s*half,2.4,'acier');S.cy(c+Z*s*(pl-3),c+Z*s*(pl-1),3.8,'acier')
        S.cy(c+Z*s*pl,c+Z*s*(pl+5),r,'caoutchouc',1.0);S.cy(c+Z*s*(pl-.2),c+Z*s*(pl+5.2),r*.74,'accent',.2);S.cy(c+Z*s*(pl-.5),c+Z*s*(pl+5.5),r*.66,'caoutchouc',.5);S.cy(c+Z*s*(pl-.8),c+Z*s*(pl+5.8),5,'acier',.4)
        S.cy(c+Z*s*(pl+5.5),c+Z*s*(pl+10),r*.68,'caoutchouc',1.0);S.cy(c+Z*s*(pl+10),c+Z*s*(pl+12.5),3.6,'acier',.4)
def cam(target,yaw,pitch,dist,fov=24):
    y,p=np.radians(yaw),np.radians(pitch) # yaw 0 = de profil (cote +z), 90 = de face
    D=-A(np.sin(y)*np.cos(p),np.sin(p),np.cos(y)*np.cos(p));e=target-D*dist;R=N(np.cross(D,Y));U=np.cross(R,D)
    return [*e,*R,*U,*D,np.tan(np.radians(fov/2))]
def write(fn,W,H,frames):
    with open(fn,'wb') as f:
        f.write(struct.pack('iii',W,H,len(frames)))
        for S,c in frames:
            f.write(struct.pack('i',len(S.p)));f.write(np.array(c,'f4').tobytes());f.write(np.array(S.p,'f4').tobytes())

def dist(S,pts,skip=('main',),only=None):
    """distance (cm) des points au corps, hors parties ignorees"""
    pts=np.atleast_2d(pts);best=np.full(len(pts),1e9);who=[None]*len(pts);inv={v:k for k,v in IDS.items()}
    for p in S.p:
        n=inv[p[1]]
        if p[0]!=0 or n in skip or (only and n not in only):continue
        a,bb=np.array(p[3:6]),np.array(p[6:9]);ab=bb-a;q=pts-a;t=np.clip(q@ab/(ab@ab+1e-9),0,1);u=t**p[12];bu=4*u*(1-u);bu=bu*(1.6-.6*bu)
        r=p[9]+(p[11]-p[9])*t+p[10]*bu;q=q-t[:,None]*ab-(4*t*(1-t))[:,None]*np.array(p[17:20]);nn=np.array(p[13:16]);f=p[16]
        h=q@nn;pp=q-h[:,None]*nn;l2=(pp**2).sum(1);L=np.sqrt(l2+(h/f)**2)+1e-6;G=np.sqrt(l2+h**2/f**4)+1e-6;d=(L-r)*L/G
        for i in np.where(d<best)[0]:best[i]=d[i];who[i]=n
    return best,who
