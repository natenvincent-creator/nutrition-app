"""Femme : exercices ou la queue de cheval toucherait le materiel ou le sol (coiffure remontee en chignon). usage : python3 hairf.py ids... ; CH=1 pour verifier le chignon"""
import sys,os,numpy as np;from ctrl import EXO;from body import *;import body as B,lot1,lot2,lot3,lot4,lot5,lot6
sexe('f');M['chignon']=os.environ.get('CH')=='1'
def gear(S,c):
    m=(99,'')
    for p in S.p:
        n={v:k for k,v in IDS.items()}[p[1]]
        if p[0]==1:
            a,b=np.array(p[3:6]),np.array(p[6:9]);ab=b-a;t=np.clip((c-a)@ab/(ab@ab+1e-9),0,1);q=c-a-ab*t;pl=(c-a)@N(ab);L=np.linalg.norm(ab);rad=np.linalg.norm((c-a)-N(ab)*pl);d=np.hypot(max(rad-p[9],0),max(pl-L,-pl,0)) if rad>p[9] or pl<0 or pl>L else -1
        elif p[0]==2:
            ux=N(np.array(p[6:9]));uy=N(np.array(p[13:16]));uz=np.cross(ux,uy);v=c-np.array(p[3:6]);h=np.array(p[17:20]);q=np.abs([v@ux,v@uy,v@uz])-h;d=np.linalg.norm(np.maximum(q,0)) if q.max()>0 else -1
        else:continue
        if d<m[0]:m=(d,n)
    return m
if __name__=='__main__':
    out=[]
    for n in sys.argv[1:]:
        m=(99,'',0)
        for e in(0,.25,.5,.75,1):
            S=EXO[n](e)[0]
            for p in S.p:
                if p[0]!=0 or p[1]!=IDS['cheveux'] or p is None:continue
                a,b=np.array(p[3:6]),np.array(p[6:9]);r0,r1=p[9],p[11]
                if r0>5:continue
                for t in(0,.5,1):
                    c=a+(b-a)*t+4*t*(1-t)*np.array(p[17:20]);r=r0+(r1-r0)*t;g=gear(S,c);m=min(m,(g[0]-r,g[1],e),(c[1]-r,'sol',e))
        out.append((round(float(m[0]),1),n,m[1],m[2]))
    for o in sorted(out):
        if o[0]<.5:print(*o)
