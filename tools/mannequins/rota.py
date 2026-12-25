"""Controle de la rotation des avant-bras : paume perpendiculaire a la poignee, et angle de pronation/supination possible (0 = neutre, +90 = supination, -90 = pronation)."""
import sys,numpy as np,body as B
REC=[];_b=B.body
def spy(S,P,pp,cp,hp,hands,*a,**k):
    J=_b(S,P,pp,cp,hp,hands,*a,**k);REC.append((hands,J));return J
B.body=spy   # avant l'import des lots, qui copient body
import exos,lot1,lot2,lot3,lot4,lot5,lot6
N=lambda v:v/np.linalg.norm(v)
def J_b(j):
    U=N(j['el']-j['sh']);b=j['w']-j['el'];return N(b-U*(b@U))
def J_l(j,s,h):
    U=N(j['el']-j['sh']);l=N(np.cross(J_b(j),U));return -l if l[2]*s<0 and abs(l[2])>.15 else l
def audit(n):
    out={1:[],-1:[]};perp=0;th=set()
    for e in np.linspace(0,1,13):
        REC.clear();exos.EXO[n](e)
        if not REC:return None
        h,J=REC[-1]
        for s in(1,-1):
            j=J[s];ax,pal=N(np.array(h[s][1],float)),N(np.array(h[s][2],float));plat=len(h[s])>4
            if not plat:perp=max(perp,abs(ax@pal))
            f=N(j['w']-j['el'])
            u=j['sh']-j['el'];b=u-f*(u@f)
            if np.linalg.norm(b)<4:b=None
            if b is None:out[s].append(None);continue
            b=N(b)
            if not plat:
                m=N(np.cross(ax,f));m=m if m@pal>0 else -m;T=s*np.cross(f,m);bb=J_b(j);fb=N(bb-f*(f@bb)) if abs(bb@f)<.95 else m;l=J_l(j,s,h);fl=N(np.cross(f,fb));fl=fl if fl@l>0 else -fl;ts=1 if ax@(fl if abs(ax@fl)>.3 else fb)>0 else -1
                th.add('ok' if ts*(ax@T)>0 else 'pouce')
            pal=N(pal-f*(pal@f));med=-s*np.cross(f,b);out[s].append(round(np.degrees(np.arctan2(pal@b,pal@med))))
    return perp,out,th
if __name__=='__main__':
    for n in(sys.argv[1:] or open('/tmp/ids').read().split()):
        n={'curl-db':'curl','lat-pull':'pulldown'}.get(n,n)
        r=audit(n)
        if r is None:print(n,'?');continue
        p,o,th=r;v=[x for s in o for x in o[s] if x is not None];bad=p>.25 or 'pouce' in th or any(abs(x)>115 for x in v)
        if bad or sys.argv[1:]:print(n,sorted(th),'perp',round(p,2),'droite',o[1],'gauche',o[-1])
