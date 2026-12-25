import sys,subprocess,os,json,numpy as np
from concurrent.futures import ProcessPoolExecutor
from exos import *
import lot1,lot2,lot3,lot4,lot5,lot6
import plume,style
W=960
ACT=dict(curl=dict(biceps=1,brach=.5,avbras=.18),bench=dict(pec=1,triceps=.5,triceps_l=.5,delt_a=.5),pulldown=dict(dors=1,grand_rond=.6,biceps=.4,brach=.3,delt_p=.3,trap=.3))
CTR=dict(curl=(4,0),bench=(-16,0),pulldown=(30,0))
for L in(lot1,lot2,lot3,lot4,lot5,lot6):ACT.update(L.ACT1);CTR.update({n:(L.CEN.get(n,0),0) for n in L.ACT1})
def job(a):
    n,i,e=a;sx=os.environ.get('SEXE','h');sexe(sx);coiffe(n);S,J=EXO[n](e);c=CAM[n];b=f'tmp/{n}{i}{sx}'
    write(b+'.b',W,W,[(S,c)]);subprocess.check_call(['./sdf',b+'.b',b+'.o'],env={**os.environ,'OMP_NUM_THREADS':'1'})
    r=np.fromfile(b+'.o','f4');os.remove(b+'.o');os.remove(b+'.b');g=r[:W*W*6].reshape(W,W,6);q=r[W*W*6:].reshape(W,W,3)
    k='4' if sx=='h' else 'f';im,fg=plume.render(g,q,ACT[n],style.floor(c,W,W,S.p),e,CTR[n],fg=480);im.save(f'fr/{n}_{k}_{i:02d}.png');fg.save(f'fg/{n}_{"h" if sx=="h" else "f"}_{i:02d}.png')
    return n,i,{s:[float(x) for x in J[s]['gr']] for s in(1,-1)}
if __name__=='__main__':
    os.makedirs('tmp',exist_ok=True);os.makedirs('fg',exist_ok=True);M=int(sys.argv[1]);ez=lambda t:t*t*(3-2*t)
    ks=range(M) if len(sys.argv)<4 else (range(0,61,2) if sys.argv[3]=='app' else [int(x) for x in sys.argv[3].split(',')])
    jobs=[(n,i,ez(i/(M-1))) for n in sys.argv[2].split(',') for i in ks]
    with ProcessPoolExecutor(4) as ex:R=list(ex.map(job,jobs))
    if len(sys.argv)<4:
        for n in sys.argv[2].split(','):json.dump([r for r in R if r[0]==n],open(f'grips_{n}{"" if os.environ.get("SEXE","h")=="h" else "_f"}.json','w'))
