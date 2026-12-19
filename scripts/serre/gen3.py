import math, random, gen2
from gen2 import monstera, frond, vine
W,H=390,844
SRC=open('gen2.py').read()
COMMON=SRC.split("D.append('''")[1].split("''')")[0]

def olos(x,y,r=22,bandana=False):
    s=f'''<circle cx="{x}" cy="{y}" r="{r*3.2}" fill="url(#halo)"/><g transform="translate({x} {y}) scale({r/22})">
<path d="M-24 8 C-28 -14 -14 -26 -6 -44 C-2 -32 6 -34 8 -46 C18 -32 28 -18 24 8 C22 24 10 30 0 30 C-12 30 -22 24 -24 8Z" fill="#8F72FF" opacity=".5" filter="url(#b2)"/>
<path d="M-16 6 C-18 -8 -8 -16 -3 -28 C0 -20 5 -21 7 -29 C13 -18 17 -8 15 6Z" fill="#E6DDFF" opacity=".55" filter="url(#b1)"/>
<circle r="22" fill="#8A6BF0"/><circle r="22" fill="url(#core)" opacity=".55"/>
<ellipse cx="-7.5" cy="-1" rx="3" ry="5.4" fill="#fff"/><ellipse cx="7.5" cy="-1" rx="3" ry="5.4" fill="#fff"/>'''
    if bandana: s+='<path d="M-21 -9 C-8 -14 8 -14 21 -9 L21 -4 C8 -9 -8 -9 -21 -4Z" fill="#E9E4F5"/><path d="M20 -8 L30 -14 L27 -4Z" fill="#E9E4F5"/>'
    return s+'</g>'

def shard(x,y,sc=1):
    return f'<circle cx="{x}" cy="{y}" r="{60*sc}" fill="url(#halo)"/><g transform="translate({x} {y}) scale({sc})"><path d="M0 -34 L13 -8 L9 22 L0 34 L-10 20 L-13 -6Z" fill="#7C5CE6"/><path d="M0 -34 L13 -8 L0 0Z" fill="#E9E2FF"/><path d="M0 -34 L-13 -6 L0 0Z" fill="#B9A3FF"/><path d="M-13 -6 L0 0 L-10 20Z" fill="#8F72FF"/><path d="M13 -8 L9 22 L0 0Z" fill="#6A4BD6"/><path d="M0 0 L9 22 L0 34 L-10 20Z" fill="#5B3BCF"/><circle r="9" fill="#fff" opacity=".55" filter="url(#b2)"/></g>'

def base_scene(ox,oy,seed,light_r=330,app=False):
    gen2.OX,gen2.OY=ox,oy; gen2.gid[0]=seed*1000
    rnd=random.Random(seed); D=[COMMON]; O=[]
    D.append(f'<radialGradient id="ol{seed}" cx="{ox}" cy="{oy}" r="{light_r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#EDE6FF" stop-opacity=".28"/><stop offset=".25" stop-color="#9B7BFF" stop-opacity=".11"/><stop offset=".6" stop-color="#3A2A80" stop-opacity=".035"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>')
    if app:
        D.append(f'<linearGradient id="skyA{seed}" x1="0" y1="60" x2="0" y2="844" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#05060A" stop-opacity="0"/><stop offset=".12" stop-color="#05060A" stop-opacity=".85"/><stop offset=".45" stop-color="#0A0E10"/><stop offset=".85" stop-color="#07090A"/><stop offset="1" stop-color="#07090A" stop-opacity="0"/></linearGradient>')
        O.append(f'<rect width="{W}" height="{H}" fill="url(#skyA{seed})"/>')
    else:
        O.append(f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
    for (yb,col,amp,sd) in ((300,'#0A1310',40,seed),(370,'#08100D',30,seed+1)):
        r=random.Random(sd); pts=[f'L{x} {yb-amp*abs(math.sin(x/53+sd))-r.uniform(0,amp*0.6):.0f}' for x in range(-10,W+30,14)]
        O.append(f'<path d="M-10 {H} L-10 {yb} {" ".join(pts)} L{W+20} {H}Z" fill="{col}"/>')
    return rnd,D,O

def lamp_glow(seed): return f'<rect width="{W}" height="{H}" fill="url(#ol{seed})"/>'

# ───────────── JOURNAL : la paillasse, un bocal par repas ─────────────
SWAY=[]
def sway(app,D,O,d,o,x,y):
    """Dans l'app, la plante part dans un calque à part (elle frémit quand Olos envoie sa lumière)."""
    if app: SWAY.append((d,o,x,y))
    else: D.append(d); O.append(o)

def journal(app=False):
    rnd,D,O=base_scene(195,150,21,360,app)
    d,o=frond(370,280,170,-140,'#163028','#070D0B',rnd,0.5); sway(app,D,O,d,f'<g opacity=".8">{o}</g>',370,280)
    O.append(lamp_glow(21))
    # suspension : Olos dans une lampe de verre au-dessus de la paillasse
    O.append('<path d="M195 0 L195 112" stroke="#6F6C80" stroke-width="1.2"/><path d="M160 120 C160 104 176 96 195 96 C214 96 230 104 230 120 L230 186 C230 206 214 214 195 214 C176 214 160 206 160 186Z" fill="url(#glass)" stroke="#B9C2C8" stroke-opacity=".4"/><rect x="178" y="90" width="34" height="8" rx="2" fill="url(#steelH)"/>')
    O.append(shard(195,160,0.8) if app else olos(195,160,20))
    # cône de lumière vers la paillasse
    O.append('<path d="M168 210 L40 420 L350 420 L222 210Z" fill="#D9CCFF" opacity=".05"/>')
    # paillasse
    O.append(('<path d="M0 418 L390 418 L390 844 L0 844Z" fill="url(#skyA21)"/>' if app else '<path d="M0 418 L390 418 L390 844 L0 844Z" fill="#07090A"/>')+'<rect x="0" y="414" width="390" height="5" fill="url(#steelH)"/><ellipse cx="195" cy="418" rx="200" ry="10" fill="#9B7BFF" opacity=".05" filter="url(#b6)"/>')
    # 4 bocaux (petit-déj, déjeuner, collation, dîner) : niveau = part de la journée
    jars=[(62,0.8,'#B9A3FF'),(150,0.95,'#E9B872'),(238,0.15,'#8FD9B6'),(326,0.0,'#BCD9F5')]
    for i,(x,lv,col) in enumerate([] if app else jars):
        h=96; y=318
        O.append(f'<ellipse cx="{x}" cy="{y+h+2}" rx="34" ry="5" fill="#000" opacity=".5" filter="url(#b2)"/>')
        O.append(f'<clipPath id="jc{i}"><rect x="{x-30}" y="{y}" width="60" height="{h}" rx="12"/></clipPath>')
        if lv>0:
            top=y+h-h*lv*0.9
            O.append(f'<g clip-path="url(#jc{i})"><rect x="{x-30}" y="{top:.0f}" width="60" height="{h}" fill="url(#sap)"/><path d="M{x-30} {top:.0f} q15 -3 30 0 t30 0" stroke="#EFE8FF" stroke-width="1" fill="none"/>')
            # petite pousse dans le bocal, plus haute si rempli
            d,o=frond(x-4,y+h-4,30+50*lv,-95+rnd.uniform(-8,8),'#4FA582','#0B1B15',rnd,0.2); D.append(d); O.append(o)
            O.append('</g>')
        O.append(f'<rect x="{x-30}" y="{y}" width="60" height="{h}" rx="12" fill="url(#glass)" stroke="#B9C2C8" stroke-opacity=".42"/>')
        O.append(f'<rect x="{x-24}" y="{y+8}" width="3" height="{h-26}" rx="1.5" fill="#fff" opacity=".22"/>')
        O.append(f'<rect x="{x-26}" y="{y-9}" width="52" height="10" rx="3" fill="url(#steelH)"/>')
    for (x,y,r) in ((30,250,1.2),(360,360,1.3),(110,470,1.0)):
        O.append(f'<circle cx="{x}" cy="{y}" r="{r*4}" fill="#B6F5D8" opacity=".12" filter="url(#b2)"/><circle cx="{x}" cy="{y}" r="{r}" fill="#D8FFEE" opacity=".85"/>')
    d,o=vine(370,-10,230,rnd,'#2E6A54','#08120E'); sway(app,D,O,d,o,370,-10)
    if not app:
        d,o=monstera(-40,820,200,-30,'#183B2E','#030605','#2A5444',rnd,torn=1); D.append(d); O.append(o)
    svg='<defs>'+''.join(D)+'</defs>'+''.join(O)
    ui='''<div class="top"><div><div class="date">Journal</div><div class="hello dsp">Aujourd'hui</div></div><div class="ava dsp">N</div></div>
<div class="jt" style="top:214px"><div class="hl">Total du jour · objectif 3 243</div><div class="big2 lum">1 085</div></div>
<div class="jl" style="left:22px">Petit-déj.<b class="lum">415</b></div><div class="jl" style="left:110px">Déjeuner<b class="lum">670</b></div><div class="jl" style="left:198px">Collation<b class="lum">0</b></div><div class="jl" style="left:286px">Dîner<b class="lum">0</b></div>
<div class="sec" style="top:500px"><span class="dsp">Petit-déjeuner</span><span class="sm lum" style="font-size:16px">415 <i style="font-style:normal;font-family:Geist;font-size:11px">kcal</i></span></div>
<div class="tags" style="top:534px">
<div class="tg"><span class="n lum">01</span><div class="tb"><div class="tn dsp">Flocons d'avoine</div><div class="ts">80 g · P 11 · G 50 · L 6</div></div><div class="tk lum">300<i>kcal</i></div></div>
<div class="tg"><span class="n lum">02</span><div class="tb"><div class="tn dsp">Lait demi-écrémé</div><div class="ts">250 g · P 8 · G 12 · L 4</div></div><div class="tk lum">115<i>kcal</i></div></div>
<div class="add">+ Ajouter un aliment</div>
</div>'''
    return svg,ui,1

# ───────────── SPORT : la chambre du réacteur ─────────────
def sport(app=False):
    rnd,D,O=base_scene(195,250,31,340,app)
    O.append('<radialGradient id="plasma" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F3EEFF" stop-opacity=".5"/><stop offset=".4" stop-color="#9B7BFF" stop-opacity=".2"/><stop offset="1" stop-color="#9B7BFF" stop-opacity="0"/></radialGradient>')
    d,o=frond(-10,300,160,-40,'#163028','#070D0B',rnd,-0.4); sway(app,D,O,d,f'<g opacity=".8">{o}</g>',-10,300)
    O.append(lamp_glow(31))
    # chambre : cylindre de verre vertical avec bagues d'acier
    O.append('<g transform="translate(0 22)">')
    O.append('<rect x="95" y="90" width="200" height="320" rx="100" fill="url(#glass)" stroke="#B9C2C8" stroke-opacity=".35"/>')
    O.append('<circle cx="195" cy="250" r="120" fill="url(#plasma)"/>')
    # anneaux de confinement inclinés
    for (rx,ry,rot,op) in ((150,34,-14,.55),(132,28,16,.4),(112,22,-4,.3)):
        O.append(f'<ellipse cx="195" cy="250" rx="{rx}" ry="{ry}" transform="rotate({rot} 195 250)" fill="none" stroke="#CFCADF" stroke-opacity="{op}" stroke-width="2"/>')
    # anneau de progression de la semaine (2/4) : arc lumineux autour du cylindre
    import math as m
    R=104; L=2*m.pi*R
    O.append(f'<circle cx="195" cy="250" r="{R}" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="5"/>')
    if not app:
        O.append(f'<circle cx="195" cy="250" r="{R}" fill="none" stroke="#C9B8FF" stroke-width="5" stroke-linecap="round" stroke-dasharray="{L*0.5:.0f} {L:.0f}" transform="rotate(-90 195 250)"/><circle cx="195" cy="250" r="{R}" fill="none" stroke="#9B7BFF" stroke-width="14" stroke-linecap="round" stroke-dasharray="{L*0.5:.0f} {L:.0f}" transform="rotate(-90 195 250)" opacity=".25" filter="url(#b2)"/>')
    O.append('<rect x="120" y="84" width="150" height="12" rx="3" fill="url(#steelH)"/><rect x="120" y="404" width="150" height="12" rx="3" fill="url(#steelH)"/>')
    O.append(shard(195,200,0.75) if app else olos(195,200,20,bandana=True))
    O.append('</g>')
    O.append(('<path d="M0 440 L390 440 L390 844 L0 844Z" fill="url(#skyA31)"/>' if app else '<path d="M0 440 L390 440 L390 844 L0 844Z" fill="#07090A"/>')+'<rect x="0" y="436" width="390" height="4" fill="url(#steelH)"/>')
    if not app:
        d,o=monstera(420,800,190,-150,'#183B2E','#030605','#2A5444',rnd,torn=1); D.append(d); O.append(o)
    d,o=vine(20,-10,200,rnd,'#2E6A54','#08120E'); sway(app,D,O,d,o,20,-10)
    svg='<defs>'+''.join(D)+'</defs>'+''.join(O)
    ui='''<div class="top"><div><div class="date">Sport</div><div class="hello dsp">Prêt à t'entraîner</div></div><div class="ava dsp">N</div></div>
<div class="jt" style="top:282px"><div class="big2 lum">2<span style="font-size:30px;color:#B9A3FF">/4</span></div><div class="hs">séances cette semaine</div></div>
<div class="stl"><div><b class="lum">8,4</b><i>t</i><span>Volume</span></div><div><b class="lum">96</b><i>min</i><span>Durée</span></div><div><b class="lum">1 240</b><i>kcal</i><span>Dépensées</span></div></div>
<div class="cta"><div class="go">Lancer Push</div><div class="go2">Séance libre</div></div>
<div class="tags" style="top:600px">
<div class="tg"><span class="n lum">01</span><div class="tb"><div class="tn dsp">Push</div><div class="ts">Développé couché, dips · 52 min</div></div><div class="tk lum">›</div></div>
<div class="tg"><span class="n lum">02</span><div class="tb"><div class="tn dsp">Pull</div><div class="ts">Tractions, rowing · 44 min</div></div><div class="tk lum">›</div></div>
</div>'''
    return svg,ui,2

# ───────────── PROGRÈS : la colonne graduée et la plante qui grandit ─────────────
def progres(app=False):
    rnd,D,O=base_scene(120,250,41,340,app)
    d,o=frond(380,260,180,-145,'#163028','#070D0B',rnd,0.5); sway(app,D,O,d,f'<g opacity=".8">{o}</g>',380,260)
    O.append(lamp_glow(41))
    # colonne graduée (poids) : de 72 à 86 kg, sève jusqu'à 74,9
    x0,y0,hh=100,120,300
    O.append(f'<rect x="{x0}" y="{y0}" width="40" height="{hh}" rx="20" fill="url(#glass)" stroke="#B9C2C8" stroke-opacity=".4"/>')
    lv=(74.9-72)/(86-72); top=y0+hh-hh*lv
    if not app: O.append(f'<clipPath id="col"><rect x="{x0+2}" y="{y0+2}" width="36" height="{hh-4}" rx="18"/></clipPath><g clip-path="url(#col)"><rect x="{x0}" y="{top:.0f}" width="40" height="{hh}" fill="url(#sap)"/><path d="M{x0} {top:.0f} q10 -3 20 0 t20 0" stroke="#EFE8FF" fill="none"/></g>')
    for k in range(0,15):
        y=y0+hh-hh*k/14; major=k%2==0
        O.append(f'<path d="M{x0+40} {y:.0f} h{10 if major else 5}" stroke="#fff" stroke-opacity="{.45 if major else .2}"/>')
        if major and not app: O.append(f'<text x="{x0+56}" y="{y+3:.0f}" fill="#8C9590" font-size="9" font-family="Holmos Display">{72+k}</text>')
    ty=y0+hh-hh*(85-72)/14
    if not app: O.append(f'<path d="M{x0-8} {ty:.0f} H{x0+52}" stroke="#C9B8FF" stroke-width="1.4" stroke-dasharray="3 3"/>')
    O.append(f'<rect x="{x0-4}" y="{y0+hh}" width="48" height="10" rx="3" fill="url(#steelH)"/>')
    if not app: O.append(olos(120,top-30,14))
    # plante qui grandit avec la progression, dans un pot de verre à droite
    O.append(('<path d="M0 430 L390 430 L390 844 L0 844Z" fill="url(#skyA41)"/>' if app else '<path d="M0 430 L390 430 L390 844 L0 844Z" fill="#07090A"/>')+'<rect x="0" y="426" width="390" height="4" fill="url(#steelH)"/>')
    O.append('<rect x="240" y="350" width="80" height="76" rx="14" fill="url(#glass)" stroke="#B9C2C8" stroke-opacity=".4"/><rect x="242" y="392" width="76" height="32" rx="12" fill="#0E1A15"/>')
    for (a,L) in ((-100,120),(-80,100),(-115,80),(-65,70)):
        d,o=frond(280,400,L,a,'#4FA582','#0B1B15',rnd,0.25); sway(app,D,O,d,o,280,400)
    if not app:
        d,o=monstera(-30,820,200,-35,'#183B2E','#030605','#2A5444',rnd,torn=1); D.append(d); O.append(o)
    svg='<defs>'+''.join(D)+'</defs>'+''.join(O)
    ui='''<div class="top"><div><div class="date">Progrès</div><div class="hello dsp">Poids</div></div><div class="ava dsp">N</div></div>
<div class="pw"><div class="hl" style="text-align:left">Poids actuel</div><div class="big2 lum">74,9<span style="font-size:18px;color:#8C9590"> kg</span></div><div class="hs" style="text-align:left">Objectif 85 kg<br>Encore 10,1 kg</div><div class="pill">Un peu lent</div></div>
<div class="stl" style="top:452px"><div><b class="lum">23</b><i>/100</i><span>Score semaine</span></div><div><b class="lum">+0,27</b><i>kg/sem</i><span>Rythme</span></div><div><b class="lum">22,1</b><span>IMC</span></div></div>
<div class="tags" style="top:540px">
<div class="tg"><span class="n lum">01</span><div class="tb"><div class="tn dsp">Corps</div><div class="ts">Mensurations et masse grasse</div></div><div class="tk lum">›</div></div>
<div class="tg"><span class="n lum">02</span><div class="tb"><div class="tn dsp">Sommeil</div><div class="ts">Dernière nuit · 7 h 40</div></div><div class="tk lum">›</div></div>
<div class="tg"><span class="n lum">03</span><div class="tb"><div class="tn dsp">Force</div><div class="ts">Développé couché · 1RM 82 kg</div></div><div class="tk lum">›</div></div>
</div>'''
    return svg,ui,4
