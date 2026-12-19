import math, random
random.seed(11)
W,H=390,844

def leaf(cx,cy,L,Wd,ang,fill,vein,op=1):
    a=math.radians(ang)
    def R(x,y): return (cx+x*math.cos(a)-y*math.sin(a), cy+x*math.sin(a)+y*math.cos(a))
    p0=R(0,0);p1=R(L*0.3,-Wd);p2=R(L*0.75,-Wd*0.8);p3=R(L,0);p4=R(L*0.75,Wd*0.8);p5=R(L*0.3,Wd)
    d=f"M{p0[0]:.1f} {p0[1]:.1f} C{p1[0]:.1f} {p1[1]:.1f} {p2[0]:.1f} {p2[1]:.1f} {p3[0]:.1f} {p3[1]:.1f} C{p4[0]:.1f} {p4[1]:.1f} {p5[0]:.1f} {p5[1]:.1f} {p0[0]:.1f} {p0[1]:.1f}Z"
    s=f'<path d="{d}" fill="{fill}" opacity="{op}"/>'
    if vein:
        e=R(L*0.95,0); s+=f'<path d="M{p0[0]:.1f} {p0[1]:.1f} L{e[0]:.1f} {e[1]:.1f}" stroke="{vein}" stroke-width=".8" opacity="{op*0.8}"/>'
        for k in range(1,7):
            t=k/7; b=R(L*t,0); u=R(L*t+L*0.1,-Wd*0.7*(1-t*0.5)); v=R(L*t+L*0.1,Wd*0.7*(1-t*0.5))
            s+=f'<path d="M{b[0]:.1f} {b[1]:.1f} L{u[0]:.1f} {u[1]:.1f} M{b[0]:.1f} {b[1]:.1f} L{v[0]:.1f} {v[1]:.1f}" stroke="{vein}" stroke-width=".5" opacity="{op*0.6}"/>'
    return s

def fern(x,y,L,ang,col,op):
    s=''; a=math.radians(ang)
    for i in range(14):
        t=i/14; px=x+math.cos(a)*L*t; py=y+math.sin(a)*L*t; l=(1-t)*L*0.22+4
        for sgn in (-1,1):
            b=a+sgn*1.1
            s+=f'<path d="M{px:.1f} {py:.1f} q{math.cos(b)*l*0.5:.1f} {math.sin(b)*l*0.5-3:.1f} {math.cos(b)*l:.1f} {math.sin(b)*l:.1f}" stroke="{col}" stroke-width="1.6" fill="none" opacity="{op}" stroke-linecap="round"/>'
    s+=f'<path d="M{x} {y} L{x+math.cos(a)*L:.1f} {y+math.sin(a)*L:.1f}" stroke="{col}" stroke-width="1.2" opacity="{op}"/>'
    return s

def scene(variant='night'):
    o=[]
    o.append('''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06070B"/><stop offset=".35" stop-color="#0E1018"/><stop offset=".62" stop-color="#111A18"/><stop offset="1" stop-color="#05070A"/></linearGradient>
<radialGradient id="core" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6E6"/><stop offset=".12" stop-color="#EDE5FF" stop-opacity=".95"/><stop offset=".3" stop-color="#B79CFF" stop-opacity=".55"/><stop offset=".6" stop-color="#7C52FF" stop-opacity=".18"/><stop offset="1" stop-color="#7C52FF" stop-opacity="0"/></radialGradient>
<radialGradient id="bloom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#C9B8FF" stop-opacity=".35"/><stop offset="1" stop-color="#C9B8FF" stop-opacity="0"/></radialGradient>
<radialGradient id="moss" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2E8C6A" stop-opacity=".55"/><stop offset="1" stop-color="#0F5A44" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8F2FF" stop-opacity=".10"/><stop offset=".45" stop-color="#E8F2FF" stop-opacity=".02"/><stop offset="1" stop-color="#C9B8FF" stop-opacity=".07"/></linearGradient>
<linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCD6EE"/><stop offset=".45" stop-color="#6E6886"/><stop offset="1" stop-color="#1C1928"/></linearGradient>
<linearGradient id="brassH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2A2638"/><stop offset=".3" stop-color="#8C86A6"/><stop offset=".55" stop-color="#E6E1F5"/><stop offset=".8" stop-color="#6E6886"/><stop offset="1" stop-color="#2A2638"/></linearGradient>
<linearGradient id="sap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7DCFF" stop-opacity=".9"/><stop offset=".08" stop-color="#9B7BFF" stop-opacity=".75"/><stop offset="1" stop-color="#3B1F8C" stop-opacity=".55"/></linearGradient>
<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9CCFF" stop-opacity=".2"/><stop offset="1" stop-color="#F6D9A8" stop-opacity="0"/></linearGradient>
<linearGradient id="vP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EDE5FF"/><stop offset=".1" stop-color="#B9A3FF"/><stop offset="1" stop-color="#5B3BCF"/></linearGradient>
<linearGradient id="vG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1D6"/><stop offset=".1" stop-color="#E9B872"/><stop offset="1" stop-color="#8A5A22"/></linearGradient>
<linearGradient id="vL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6FFF4"/><stop offset=".1" stop-color="#8FD9B6"/><stop offset="1" stop-color="#1F6B52"/></linearGradient>
<linearGradient id="tag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A1724" stop-opacity=".92"/><stop offset="1" stop-color="#0E0C15" stop-opacity=".92"/></linearGradient>
<filter id="b2"><feGaussianBlur stdDeviation="2"/></filter><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter><filter id="b14"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
<clipPath id="domeClip"><path d="M60 372 L60 230 C60 128 122 64 195 64 C268 64 330 128 330 230 L330 372Z"/></clipPath>
</defs>''')
    o.append(f'<rect width="{W}" height="{H}" fill="url(#sky)"/><g transform="translate(0 34)">')
    # far jungle silhouettes
    for (y,col,op) in ((300,'#0D1A16',1),(360,'#0B1512',1)):
        pts=' '.join(f'L{x} {y-18*math.sin(x/37+y)-random.uniform(0,30):.0f}' for x in range(0,W+20,20))
        o.append(f'<path d="M0 {H} L0 {y} {pts} L{W} {H}Z" fill="{col}" opacity="{op}"/>')
    o.append('<ellipse cx="60" cy="520" rx="160" ry="120" fill="url(#moss)"/><ellipse cx="350" cy="300" rx="140" ry="110" fill="url(#moss)" opacity=".7"/>')
    # mist
    o.append('<ellipse cx="195" cy="390" rx="260" ry="26" fill="#9FB8C8" opacity=".06" filter="url(#b14)"/>')
    # light rays from core through dome
    for ang in (-62,-38,-14,12,36,58):
        a=math.radians(ang+90)
        x2=195+math.cos(a)*520; y2=210+math.sin(a)*520
        o.append(f'<path d="M195 205 L{x2-34:.0f} {y2:.0f} L{x2+34:.0f} {y2:.0f}Z" fill="url(#ray)" opacity=".55"/>')
    # dome interior: plants inside
    inner=[]
    inner.append('<rect x="60" y="60" width="270" height="320" fill="#0B1411" opacity=".55"/>')
    inner.append('<circle cx="195" cy="205" r="170" fill="url(#core)" opacity=".75"/>')
    for i,(x,y,L,a) in enumerate([(70,372,120,-70),(90,372,100,-55),(320,372,120,-110),(300,372,100,-125),(150,372,70,-80),(240,372,74,-100)]):
        inner.append(fern(x,y,L,a,'#2F7A5F',.85))
    for (cx,cy,L,Wd,a) in [(80,372,90,22,-60),(312,372,92,22,-120),(120,372,70,16,-75),(270,372,70,16,-105)]:
        inner.append(leaf(cx,cy,L,Wd,a,'#15382D','#4FAE88',.95))
    # sap reservoir level inside dome base (= calories eaten ~ 33%)
    inner.append('<rect x="60" y="334" width="270" height="40" fill="url(#sap)" opacity=".85"/>')
    inner.append('<path d="M60 334 C100 328 140 340 195 334 S290 328 330 334" stroke="#F1EAFF" stroke-width="1.4" fill="none" opacity=".9"/>')
    for k in range(14):
        bx=random.uniform(70,320); by=random.uniform(338,368); inner.append(f'<circle cx="{bx:.0f}" cy="{by:.0f}" r="{random.uniform(.8,2):.1f}" fill="#F1EAFF" opacity=".6"/>')
    o.append('<g clip-path="url(#domeClip)">'+''.join(inner)+'</g>')
    # Olos core inside dome (orb with flame)
    o.append('<circle cx="195" cy="196" r="64" fill="url(#bloom)"/>')
    o.append('<g transform="translate(195 200)"><path d="M-30 8 C-36 -22 -16 -36 -6 -58 C-2 -42 8 -46 10 -62 C24 -42 36 -22 30 6 C28 26 12 34 0 34 C-14 34 -28 26 -30 8Z" fill="#7C52FF" opacity=".45" filter="url(#b6)"/><path d="M-26 6 C-30 -18 -14 -30 -4 -46 C-2 -34 6 -36 8 -48 C18 -34 30 -20 26 4 C24 22 10 30 0 30 C-12 30 -24 22 -26 6Z" fill="#B79CFF" opacity=".7" filter="url(#b2)"/><path d="M-16 4 C-18 -10 -8 -18 -2 -30 C2 -20 8 -22 10 -30 C16 -18 20 -8 16 6Z" fill="#F3EEFF" opacity=".55" filter="url(#b2)"/><circle r="24" fill="#9B7BFF"/><circle r="24" fill="url(#core)" opacity=".8"/><ellipse cx="-8" cy="-2" rx="4" ry="6.5" fill="#fff"/><ellipse cx="8" cy="-2" rx="4" ry="6.5" fill="#fff"/></g>')
    # dome iron structure
    o.append('<path d="M60 372 L60 230 C60 128 122 64 195 64 C268 64 330 128 330 230 L330 372Z" fill="url(#glass)"/>')
    st='stroke="#C9D2D6" stroke-opacity=".38" fill="none"'
    o.append(f'<path d="M60 372 L60 230 C60 128 122 64 195 64 C268 64 330 128 330 230 L330 372" {st} stroke-width="2.2"/>')
    for x0,cx in ((105,140),(150,170),(195,195),(240,220),(285,250)):
        o.append(f'<path d="M{x0} 372 L{x0} {230-abs(195-x0)*0.25:.0f} C{x0} 150 {cx} 80 195 64" {st} stroke-width="1"/>')
    for y in (300,230):
        o.append(f'<path d="M60 {y} L330 {y}" {st} stroke-width=".8"/>')
    o.append(f'<path d="M72 170 C130 150 260 150 318 170" {st} stroke-width=".8"/><path d="M104 112 C150 98 240 98 286 112" {st} stroke-width=".8"/>')
    # ornament finial
    o.append('<circle cx="195" cy="62" r="3.5" fill="url(#brass)"/><path d="M186 70 Q195 60 204 70" stroke="#C9B8FF" stroke-width="1.2" fill="none"/>')
    # glass reflections
    o.append('<path d="M80 300 C78 200 104 130 150 92" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" fill="none" filter="url(#b2)"/><path d="M92 300 C92 220 110 160 140 120" stroke="#fff" stroke-opacity=".12" stroke-width="6" fill="none" filter="url(#b2)"/>')
    # rivets
    for x in range(64,330,22): o.append(f'<circle cx="{x}" cy="300" r="1.1" fill="#C9B8FF" opacity=".55"/>')
    # brass base with engraved plaque
    o.append('<rect x="44" y="372" width="302" height="10" rx="2" fill="url(#brassH)"/><rect x="52" y="382" width="286" height="34" fill="#0E0C16"/><rect x="52" y="382" width="286" height="34" fill="url(#brass)" opacity=".28"/><rect x="44" y="416" width="302" height="6" rx="2" fill="url(#brassH)"/>')
    o.append('<rect x="88" y="386" width="214" height="26" rx="3" fill="#08070D" stroke="#C9B8FF" stroke-opacity=".55"/>')
    # fireflies / spores
    for k in range(26):
        x=random.uniform(0,W); y=random.uniform(60,560); r=random.uniform(.6,1.8)
        col=random.choice(['#B6F5D8','#FFFFFF','#C9B8FF'])
        o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r*3:.1f}" fill="{col}" opacity=".12" filter="url(#b2)"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" fill="{col}" opacity=".8"/>')
    o.append('</g>')
    # foreground leaves (dark, framing)
    for (cx,cy,L,Wd,a) in [(-20,150,170,40,-20),(-30,470,190,46,10),(410,90,170,40,200),(420,520,200,46,165),(-20,800,180,40,-35),(410,820,170,40,215)]:
        o.append(leaf(cx,cy,L,Wd,a,'#050807','#1C3A2F',1))
    return ''.join(o)

FG = scene()
