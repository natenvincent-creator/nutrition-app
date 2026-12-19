import math, random
from gen import leaf  # simple fallback
W,H=390,844
OX,OY=195,234   # Olos (seule source de lumière), dans la cloche décalée de 34
gid=[0]
def lgrad(x0,y0,light,dark):
    # dégradé orienté vers Olos : face éclairée côté Olos
    gid[0]+=1; i=gid[0]
    dx,dy=OX-x0,OY-y0; L=math.hypot(dx,dy) or 1
    x1,y1=x0+dx/L*60,y0+dy/L*60
    return f'g{i}', f'<linearGradient id="g{i}" gradientUnits="userSpaceOnUse" x1="{x0:.0f}" y1="{y0:.0f}" x2="{x1:.0f}" y2="{y1:.0f}"><stop offset="0" stop-color="{dark}"/><stop offset="1" stop-color="{light}"/></linearGradient>'

def monstera(cx,cy,size,ang,light,dark,vein,rnd,torn=0):
    """Feuille de monstera : cœur découpé en lobes séparés par des fentes, nervures, bord irrégulier."""
    defs=[]; out=[]
    gidn,gd=lgrad(cx+math.cos(math.radians(ang))*size*0.5, cy+math.sin(math.radians(ang))*size*0.5, light, dark); defs.append(gd)
    a=math.radians(ang)
    def T(x,y): return (cx+x*math.cos(a)-y*math.sin(a), cy+x*math.sin(a)+y*math.cos(a))
    # outline in leaf space: base at (0,0), tip at (size,0)
    def edge(t, side):  # t in [0,1] along leaf
        w=size*0.78*math.sin(math.pi*min(1,t*1.05))**0.8*(1-0.25*t) * (1+rnd.uniform(-0.04,0.04))
        if t<0.12: w*=t/0.12*0.9+0.1
        return (size*t + size*0.12*(1-t)**3*(-1), side*w)
    nseg=7
    for side in (-1,1):
        cuts=sorted([0.18+0.72*k/nseg+rnd.uniform(-0.02,0.02) for k in range(nseg)])
        bounds=[0.04]+cuts+[1.0]
        for k in range(len(bounds)-1):
            t0,t1=bounds[k]+0.012,bounds[k+1]-0.012
            if t1<=t0: continue
            if torn and rnd.random()<0.15: t1-= (t1-t0)*0.35
            pts=[]
            # midrib points (slit goes deep toward midrib: depth 70%)
            m0=(size*t0*0.92,0); m1=(size*t1*0.92,0)
            pts.append(m0)
            # inner slit edge toward outer
            for s in range(0,9):
                tt=t0+(t1-t0)*s/8
                x,y=edge(tt,side)
                pts.append((x,y))
            pts.append(m1)
            # keep slit depth: first segment near base no slit
            d='M'+' L'.join(f'{T(x,y)[0]:.1f} {T(x,y)[1]:.1f}' for x,y in pts)+'Z'
            out.append(f'<path d="{d}" fill="url(#{gidn})" stroke="{dark}" stroke-width=".4"/>')
            # lateral vein
            vx,vy=edge((t0+t1)/2,side)
            p0=T(size*(t0+t1)/2*0.92,0); p1=T(vx*0.96,vy*0.9)
            out.append(f'<path d="M{p0[0]:.1f} {p0[1]:.1f} Q{(p0[0]+p1[0])/2+rnd.uniform(-3,3):.1f} {(p0[1]+p1[1])/2+rnd.uniform(-3,3):.1f} {p1[0]:.1f} {p1[1]:.1f}" stroke="{vein}" stroke-width=".6" fill="none" opacity=".28"/>')
    b=T(-size*0.1,0); e=T(size*0.98,0)
    out.append(f'<path d="M{b[0]:.1f} {b[1]:.1f} L{e[0]:.1f} {e[1]:.1f}" stroke="{vein}" stroke-width="1" opacity=".35"/>')
    # small holes near midrib
    for k in range(3):
        t=0.35+0.18*k; side=rnd.choice((-1,1)); x,y=size*t, side*size*0.16
        p=T(x,y); out.append(f'<ellipse cx="{p[0]:.1f}" cy="{p[1]:.1f}" rx="{size*0.045:.1f}" ry="{size*0.018:.1f}" transform="rotate({ang+side*35:.0f} {p[0]:.1f} {p[1]:.1f})" fill="{dark}"/>')
    return ''.join(defs),''.join(out)

def frond(x,y,L,ang,light,dark,rnd,curl=0.35):
    """Fougère : rachis courbe, pinnules de tailles décroissantes, éclairées côté Olos."""
    defs=[]; out=[]
    gidn,gd=lgrad(x,y,light,dark); defs.append(gd)
    a=math.radians(ang); pts=[]
    for i in range(30):
        t=i/29; aa=a+curl*t*t
        if i==0: px,py=x,y
        else: px,py=pts[-1][0]+math.cos(aa)*L/29, pts[-1][1]+math.sin(aa)*L/29
        pts.append((px,py,aa))
    out.append('<path d="M'+' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in pts)+f'" stroke="{dark}" stroke-width="1.3" fill="none"/>')
    for i in range(2,29,1):
        px,py,aa=pts[i]; t=i/29; l=(1-t)**0.8*L*0.2+2+rnd.uniform(-1.5,1.5)
        for sgn in (-1,1):
            if rnd.random()<0.06: continue
            b=aa+sgn*(1.05+rnd.uniform(-0.12,0.12))
            ex,ey=px+math.cos(b)*l, py+math.sin(b)*l
            nx,ny=-math.sin(b)*l*0.18, math.cos(b)*l*0.18
            out.append(f'<path d="M{px:.1f} {py:.1f} Q{(px+ex)/2+nx:.1f} {(py+ey)/2+ny:.1f} {ex:.1f} {ey:.1f} Q{(px+ex)/2-nx:.1f} {(py+ey)/2-ny:.1f} {px:.1f} {py:.1f}Z" fill="url(#{gidn})"/>')
    return ''.join(defs),''.join(out)

def vine(x,y,L,rnd,light,dark):
    defs=[];out=[]
    gidn,gd=lgrad(x,y+L*0.5,light,dark); defs.append(gd)
    pts=[(x,y)]
    for i in range(1,40):
        t=i/39; pts.append((x+math.sin(t*5+1)*8*t+t*10, y+L*t))
    out.append('<path d="M'+' L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in pts)+f'" stroke="{dark}" stroke-width="1.1" fill="none"/>')
    for i in range(3,39,3):
        px,py=pts[i]; s=rnd.choice((-1,1)); l=7+rnd.uniform(0,6)
        ex,ey=px+s*l, py+l*0.4
        out.append(f'<path d="M{px:.1f} {py:.1f} C{px+s*l*0.2:.1f} {py-l*0.5:.1f} {ex:.1f} {ey-l*0.6:.1f} {ex:.1f} {ey:.1f} C{ex-s*l*0.3:.1f} {ey+l*0.3:.1f} {px:.1f} {py+l*0.3:.1f} {px:.1f} {py:.1f}Z" fill="url(#{gidn})"/>')
    return ''.join(defs),''.join(out)

DOMECLIP='<clipPath id="domeS"><path d="M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406Z"/></clipPath>'
SWAY=[]  # plantes exportées à part pour bouger dans l'app : (defs, svg, pivot x, pivot y)
def scene2(app=False):
    rnd=random.Random(5); D=[]; O=[]
    D.append('''
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05060A"/><stop offset=".4" stop-color="#0A0E10"/><stop offset=".7" stop-color="#0B1311"/><stop offset="1" stop-color="#040506"/></linearGradient>
<radialGradient id="olight" cx="195" cy="234" r="330" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#EDE6FF" stop-opacity=".30"/><stop offset=".25" stop-color="#9B7BFF" stop-opacity=".12"/><stop offset=".6" stop-color="#3A2A80" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="core" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#E2D8FF"/><stop offset=".7" stop-color="#A68BFF"/><stop offset="1" stop-color="#6C47E8"/></radialGradient>
<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#D9CCFF" stop-opacity=".45"/><stop offset=".5" stop-color="#9B7BFF" stop-opacity=".1"/><stop offset="1" stop-color="#9B7BFF" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#DDE8F0" stop-opacity=".09"/><stop offset=".25" stop-color="#DDE8F0" stop-opacity=".02"/><stop offset=".8" stop-color="#DDE8F0" stop-opacity=".015"/><stop offset="1" stop-color="#DDE8F0" stop-opacity=".07"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A97A8"/><stop offset=".2" stop-color="#4A4858"/><stop offset="1" stop-color="#15141C"/></linearGradient>
<linearGradient id="steelH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1E1D27"/><stop offset=".35" stop-color="#6F6C80"/><stop offset=".5" stop-color="#CFCADF"/><stop offset=".65" stop-color="#6F6C80"/><stop offset="1" stop-color="#1E1D27"/></linearGradient>
<linearGradient id="sap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDBEFF" stop-opacity=".9"/><stop offset=".12" stop-color="#8A6BF0" stop-opacity=".7"/><stop offset="1" stop-color="#2A1868" stop-opacity=".75"/></linearGradient>
<linearGradient id="vP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EDE5FF"/><stop offset=".1" stop-color="#B9A3FF"/><stop offset="1" stop-color="#5B3BCF"/></linearGradient>
<linearGradient id="vG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1D6"/><stop offset=".1" stop-color="#E9B872"/><stop offset="1" stop-color="#8A5A22"/></linearGradient>
<linearGradient id="vL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6FFF4"/><stop offset=".1" stop-color="#8FD9B6"/><stop offset="1" stop-color="#1F6B52"/></linearGradient>
<linearGradient id="vW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4FAFF"/><stop offset=".1" stop-color="#BCD9F5"/><stop offset="1" stop-color="#3E6E9A"/></linearGradient>
<linearGradient id="brassH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1E1D27"/><stop offset=".35" stop-color="#6F6C80"/><stop offset=".5" stop-color="#CFCADF"/><stop offset=".65" stop-color="#6F6C80"/><stop offset="1" stop-color="#1E1D27"/></linearGradient>
<filter id="b1"><feGaussianBlur stdDeviation="1"/></filter><filter id="b2"><feGaussianBlur stdDeviation="2"/></filter><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter><filter id="b10"><feGaussianBlur stdDeviation="10"/></filter>
<clipPath id="domeClip"><path d="M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406Z"/></clipPath>
''')
    if app:
        D.append('<linearGradient id="skyA" x1="0" y1="80" x2="0" y2="844" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#05060A" stop-opacity="0"/><stop offset=".12" stop-color="#05060A" stop-opacity=".85"/><stop offset=".45" stop-color="#0A0E10"/><stop offset=".85" stop-color="#07090A"/><stop offset="1" stop-color="#07090A" stop-opacity="0"/></linearGradient>')
        O.append(f'<rect width="{W}" height="{H}" fill="url(#skyA)"/>')
    else:
        O.append(f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
    # fond : jungle lointaine en couches, très sombre, irrégulière
    for (yb,col,amp,seed) in ((330,'#0A1310',40,1),(400,'#08100D',30,2)):
        r=random.Random(seed); y=yb; pts=[]
        for x in range(-10,W+30,14):
            pts.append(f'L{x} {yb-amp*abs(math.sin(x/53+seed))-r.uniform(0,amp*0.6):.0f}')
        O.append(f'<path d="M-10 {H} L-10 {yb} {" ".join(pts)} L{W+20} {H}Z" fill="{col}"/>')
    # fond : grandes palmes en contre-jour à droite (asymétrie)
    for (x,y,L,a) in ((360,300,170,-150),(380,250,150,-130)):
        d,o=frond(x,y,L,a,'#163028','#070D0B',rnd,0.5); D.append(d); O.append(f'<g opacity=".8">{o}</g>')
    # lumière d'Olos qui baigne la scène (une seule source)
    O.append(f'<rect width="{W}" height="{H}" fill="url(#olight)"/>')
    # sol / paillasse sous la cloche
    O.append('<path d="M0 470 L390 470 L390 844 L0 844Z" fill="url(#skyA)"/>' if app else '<path d="M0 470 L390 470 L390 844 L0 844Z" fill="#07090A"/>')
    O.append('<ellipse cx="195" cy="462" rx="190" ry="14" fill="#000" opacity=".6" filter="url(#b6)"/>')
    # intérieur de la cloche : plantes éclairées par Olos
    inner=[]
    inner.append('<rect x="60" y="96" width="270" height="320" fill="#060A09" opacity=".5"/>')
    for (x,y,L,a,c) in ((78,406,150,-78,0.3),(96,406,118,-62,0.45),(312,406,130,-104,-0.4),(286,406,104,-122,-0.3),(150,406,84,-86,0.2)):
        d,o=frond(x,y,L,a,'#4FA582','#0B1B15',rnd,c)
        if app: SWAY.append((d+DOMECLIP,'<g clip-path="url(#domeS)">'+o+'</g>',x,y))
        else: D.append(d); inner.append(o)
    for (cx,cy,s,a) in ((104,406,92,-118),(292,406,86,-58)):
        d,o=monstera(cx,cy,s,a,'#3E9A74','#0A1B14','#7FD3AE',rnd)
        if app: SWAY.append((d+DOMECLIP,'<g clip-path="url(#domeS)">'+o+'</g>',cx,cy))
        else: D.append(d); inner.append(o)
    # sève (= calories consommées) au pied de la cloche
    if not app: inner.append('<rect x="60" y="370" width="270" height="40" fill="url(#sap)"/>')
    if not app:
        inner.append('<path d="M60 370 C110 365 150 375 195 370 S290 364 330 370" stroke="#EFE8FF" stroke-width="1.2" fill="none"/>')
    O.append('<g clip-path="url(#domeClip)">'+''.join(inner)+'</g>')
    # Olos : halo retenu + flamme à trois couches + yeux
    if app:
        O.append(f'<circle cx="{OX}" cy="{OY}" r="64" fill="url(#halo)"/>')
        O.append(f'<g transform="translate({OX} {OY})"><path d="M0 -34 L13 -8 L9 22 L0 34 L-10 20 L-13 -6Z" fill="#7C5CE6"/><path d="M0 -34 L13 -8 L0 0Z" fill="#E9E2FF"/><path d="M0 -34 L-13 -6 L0 0Z" fill="#B9A3FF"/><path d="M-13 -6 L0 0 L-10 20Z" fill="#8F72FF"/><path d="M13 -8 L9 22 L0 0Z" fill="#6A4BD6"/><path d="M0 0 L9 22 L0 34 L-10 20Z" fill="#5B3BCF"/><circle r="9" fill="#fff" opacity=".55" filter="url(#b2)"/></g>')
    else:
        O.append(f'<circle cx="{OX}" cy="{OY}" r="70" fill="url(#halo)"/>')
        O.append(f'''<g transform="translate({OX} {OY})">
    <path d="M-24 8 C-28 -14 -14 -26 -6 -44 C-2 -32 6 -34 8 -46 C18 -32 28 -18 24 8 C22 24 10 30 0 30 C-12 30 -22 24 -24 8Z" fill="#8F72FF" opacity=".5" filter="url(#b2)"/>
    <path d="M-16 6 C-18 -8 -8 -16 -3 -28 C0 -20 5 -21 7 -29 C13 -18 17 -8 15 6Z" fill="#E6DDFF" opacity=".55" filter="url(#b1)"/>
    <circle r="22" fill="#8A6BF0"/><circle r="22" fill="url(#core)" opacity=".55"/>
    <ellipse cx="-7.5" cy="-1" rx="3" ry="5.4" fill="#fff"/><ellipse cx="7.5" cy="-1" rx="3" ry="5.4" fill="#fff"/>
    </g>''')
    # cloche : verre + armature fine en acier, reflets du côté opposé à la lumière
    O.append('<path d="M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406Z" fill="url(#glass)"/>')
    st='stroke="#B9C2C8" fill="none"'
    O.append(f'<path d="M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406" {st} stroke-opacity=".45" stroke-width="1.8"/>')
    for x0,cx in ((105,140),(150,170),(240,220),(285,250)):
        O.append(f'<path d="M{x0} 406 L{x0} {264-abs(195-x0)*0.25:.0f} C{x0} 184 {cx} 114 195 98" {st} stroke-opacity=".22" stroke-width=".8"/>')
    O.append(f'<path d="M60 334 L330 334" {st} stroke-opacity=".18" stroke-width=".7"/><path d="M72 204 C130 184 260 184 318 204" {st} stroke-opacity=".18" stroke-width=".7"/>')
    O.append('<path d="M78 330 C76 236 100 168 146 128" stroke="#fff" stroke-opacity=".28" stroke-width="1.6" fill="none"/><path d="M314 300 C316 250 306 210 290 180" stroke="#fff" stroke-opacity=".12" stroke-width="1" fill="none"/>')
    O.append('<circle cx="195" cy="96" r="3" fill="url(#steel)"/>')
    # socle acier
    O.append('<rect x="44" y="406" width="302" height="8" rx="2" fill="url(#steelH)"/><rect x="52" y="414" width="286" height="34" fill="#0C0C12"/><rect x="52" y="414" width="286" height="1" fill="#fff" opacity=".08"/><rect x="44" y="448" width="302" height="5" rx="2" fill="url(#steelH)"/>')
    O.append('<rect x="88" y="418" width="214" height="26" rx="3" fill="#07070B" stroke="#C9B8FF" stroke-opacity=".35"/>')
    O.append('<path d="M70 456 L320 456 L300 520 L90 520Z" fill="#9B7BFF" opacity=".05" filter="url(#b6)"/>')
    # quelques lucioles placées à la main, près des plantes, côté ombre
    for (x,y,r) in ((52,382,1.4),(338,352,1.2),(24,300,1.0),(362,420,1.3),(118,500,1.0)):
        O.append(f'<circle cx="{x}" cy="{y}" r="{r*4}" fill="#B6F5D8" opacity=".12" filter="url(#b2)"/><circle cx="{x}" cy="{y}" r="{r}" fill="#D8FFEE" opacity=".85"/>')
    # liane qui tombe en haut à gauche, devant la cloche
    d,o=vine(30,-10,260,rnd,'#2E6A54','#08120E')
    if app: SWAY.append((d,o,30,-10))
    else: D.append(d); O.append(o)
    # premier plan : grande monstera en bas à gauche + fougère en bas à droite, dans l'ombre (contre-jour)
    d,o=monstera(-30,700,210,-38,'#183B2E','#030605','#2A5444',rnd,torn=1); D.append(d); O.append(o)
    d,o=frond(420,760,190,-150,'#163128','#030605',rnd,0.4); D.append(d); O.append(o)
    return '<defs>'+''.join(D)+'</defs>'+''.join(O)
