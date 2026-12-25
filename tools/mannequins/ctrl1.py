import sys,os;from ctrl import *;from body import sexe,coiffe;sexe(os.environ.get("SEXE","h"));import lot1,lot2,lot3,lot4,lot5,lot6
def ring(p):
    a,b=np.array(p[3:6]),np.array(p[6:9]);u=N(b-a);v1=N(np.cross(u,Y+.13*X));v2=np.cross(u,v1);return [a+(b-a)*t+p[9]*(np.cos(k*.5236)*v1+np.sin(k*.5236)*v2) for t in(0,.25,.5,.75,1) for k in range(12)]
for n in (sys.argv[1:] or [*lot1.NEW,*lot2.NEW]):
    coiffe(n);R=run(n,31);q=lambda k:[r[2][1][k] for r in R];J0,J1=R[0][1][1],R[-1][1][1];ke=lambda j:180-deg(j['kn']-j['hip'],j['an']-j['kn'])
    ec=max(max(r[2][s]['ecart'] for s in(1,-1)) for r in R) if n not in("pushup","leg-raise","row-db") else 0;el=np.array(q('el'));st=np.abs(np.diff(el,axis=0)).max();leg=max(np.linalg.norm(r[1][1]['an']-r[1][1]['hip']) for r in R)
    m=(9,'');fl=(99,)
    for i in range(0,31,5):
        S=R[i][0];sk=('main','avbras','peau') 
        P=[p for p in S.p if p[0]==1 and p[1] in(100,101,102)] or [[1,100,0,0,-50,0,0,-50,1,1]+[0]*14];pts=np.array([x for p in P for x in ring(p)]);d,w=dist(S,pts,('main','avbras'));k=int(d.argmin());m=min(m,(round(d[k],1),w[k],i))
        fl=min(fl,(round(min(min(p[4]-p[9],p[7]-p[11]) for p in S.p if p[0]==0),1),i))
    print(f'{n:13s} coude {q("coude")[0]:.0f}->{q("coude")[-1]:.0f} ecart {ec:.2f} genou {ke(J0):.0f}->{ke(J1):.0f} hanche-cheville max {leg:.1f}/85 coude bouge {np.round(np.ptp(el,0),1)} saut {st:.1f} av/vert {q("fv")[0]:.0f}->{q("fv")[-1]:.0f} acier/corps {m} sol {fl} prise {np.round(J0["gr"],0)}->{np.round(J1["gr"],0)}')
