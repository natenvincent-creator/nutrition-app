# controle de l'execution, valeurs mesurees sur le squelette dessine
from exos import *
deg=lambda a,b:np.degrees(np.arccos(np.clip(np.dot(N(a),N(b)),-1,1)))
def run(n,M=61):
    R=[]
    for i in range(M):
        e=i/(M-1);S,J=EXO[n](e);r={}
        for s in(1,-1):
            j=J[s];r[s]=dict(coude=180-deg(j['el']-j['sh'],j['w']-j['el']),ecart=abs(np.linalg.norm(j['w']-j['gr'])-np.hypot(LG,1.7)),el=j['el'],sh=j['sh'],gr=j['gr'],fv=deg(j['w']-j['el'],Y),up=deg(j['el']-j['sh'],-Y),ab=deg(j['el']-j['sh'],X))
        R.append((S,J,r))
    return R
if __name__=='__main__':
    sk=('main','avbras')
    for n in EXO:
        R=run(n);q=lambda k:[r[2][1][k] for r in R];f=lambda v:f'{min(v):.1f}..{max(v):.1f}'
        print('==',n,'| coude',f'{q("coude")[0]:.0f} -> {q("coude")[-1]:.0f}','| ecart main',round(max(max(r[2][s]['ecart'] for s in(1,-1)) for r in R),3))
        el=np.array(q('el'));print('  deplacement coude cm',np.round(el.max(0)-el.min(0),1),'| avant-bras/vertical',f'{q("fv")[0]:.0f} -> {q("fv")[30]:.0f} -> {q("fv")[-1]:.0f}','| bras/vertical',f'{q("up")[0]:.0f}->{q("up")[-1]:.0f}','| bras/axe du corps(bas)',round(q('ab')[0]))
        gr=np.array(q('gr'));zs=np.linspace(-14,14,15)
        if n=='curl':
            for i in(0,20,40,60):
                S,J,_=R[i];c=J[1]['gr'];p=[x for x in S.p if x[1]==101 and x[5]>0];pts=[]
                for x in p:
                    a,b=np.array(x[3:6]),np.array(x[6:9]);u=N(b-a);v1=N(np.cross(u,Y+.1*X));v2=np.cross(u,v1)
                    for t in(0,.5,1):
                        for k in range(12):pts.append(a+(b-a)*t+x[9]*(np.cos(k*.5236)*v1+np.sin(k*.5236)*v2))
                d,w=dist(S,np.array(pts),('main',));print('  haltere/corps',i,round(d.min(),1),w[int(d.argmin())])
            print('  hauteur prise fin',round(gr[-1][1],1),'epaule',142.2)
        else:
            for i in(0,10,20,30,40,60):
                d,w=dist(R[i][0],np.array([[gr[i][0],0,z]+np.array([0,(gr[i][1] if n=='bench' else gr[i][1]+(PG-26)*5.5/24),0]) for z in zs]),sk);print('  barre/corps',i,round(d.min()-1.35,1),w[int(d.argmin())],end=' ')
            print()
            if n=='bench':print('  barre x',np.round(gr[::15,0],1),'y',np.round(gr[::15,1],1),'epaule',np.round(q('sh')[-1],1),'coude bas',np.round(el[0],1))
            else:
                print('  coude fin',np.round(el[-1],1),'epaule',np.round(q('sh')[-1],1))
                d,w=dist(R[0][0],np.array([[27,50+PADY,z] for z in(-9,9)]),only=('peau','quad','short'));print('  rouleau/cuisse',np.round(d-5.2,1))
