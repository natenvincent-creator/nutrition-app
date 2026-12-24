# Génère l'identité sonore d'Olos (style Éclat). Usage : python3 scripts/gen-sounds.py assets/sounds
import numpy as np, wave, sys, os
SR=32000
rng=np.random.default_rng(7)
def t(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,dec=0.3):
    x=np.arange(n)/SR; e=np.exp(-x/dec); at=np.minimum(1,x/a); return e*at
def f(n): return 440*2**((n-69)/12)
NOTE={'A3':57,'E4':64,'A4':69,'B4':71,'C#5':73,'E5':76,'F#5':78,'A5':81,'B5':83,'C#6':85,'E6':88,'A6':93,'D5':74,'G#5':80,'F5':77,'C5':72,'D6':86}
def bell(freq,d=1.2,dec=0.45,glass=1.0,warm=0.6):
    x=t(d); y=np.zeros_like(x)
    # glass partials (slightly inharmonic) + warm harmonic body
    for r,a,dm in [(1,1,1),(2.01,.35,.6),(2.76,.18*glass,.35),(4.07,.1*glass,.2),(5.4,.05*glass,.12)]:
        y+=a*np.sin(2*np.pi*freq*r*x+0.3*np.sin(2*np.pi*5*x)*0)*np.exp(-x/(dec*dm))
    y+=warm*0.5*np.sin(2*np.pi*freq*0.5*x)*np.exp(-x/(dec*1.2))
    y*=np.minimum(1,x/0.004)
    return y
def place(buf,sig,at,g=1.0):
    i=int(at*SR); n=min(len(sig),len(buf)-i)
    if n>0: buf[i:i+n]+=sig[:n]*g
def reverb(y,tail=1.1,mix=0.28):
    n=int(SR*tail); x=np.arange(n)/SR
    ir=rng.standard_normal(n)*np.exp(-x/(tail*0.28)); ir[0]=0
    ir=np.convolve(ir,np.ones(6)/6,'same')  # darker tail
    L=len(y)+n; w=np.fft.irfft(np.fft.rfft(y,L)*np.fft.rfft(ir,L),L)
    w*=np.max(np.abs(y))/ (np.max(np.abs(w))+1e-9)
    out=np.zeros(L); out[:len(y)]+=y*(1-mix*0.5); out+=w*mix*1.6
    return out
def shimmer(d,f0,f1,amt=1.0):
    x=t(d); fr=np.linspace(f0,f1,len(x)); ph=2*np.pi*np.cumsum(fr)/SR
    y=np.sin(ph)+0.5*np.sin(2.01*ph)
    e=np.sin(np.pi*np.linspace(0,1,len(x)))**2
    return y*e*amt
def noise_sweep(d,f0,f1,q=0.9):
    x=t(d); n=rng.standard_normal(len(x))
    # crude bandpass sweep via modulated tone-noise mix
    fr=np.linspace(f0,f1,len(x)); ph=2*np.pi*np.cumsum(fr)/SR
    y=(n*0.25+np.sin(ph))*np.sin(np.pi*np.linspace(0,1,len(x)))**2
    # lowpass noise part
    k=np.ones(8)/8; y=np.convolve(y,k,'same'); return y*q
def drone(d,fr,g=1.0,swell=True):
    x=t(d); y=sum(a*np.sin(2*np.pi*fr*m*x+i) for i,(m,a) in enumerate([(1,1),(1.5,.5),(2,.35),(3,.15)]))
    e=np.sin(np.pi*np.linspace(0,1,len(x)))**1.5 if swell else 1
    return y*e*g
def save(name,y,peak=0.85,fade=0.02):
    peak=min(.92,peak*1.8)  # niveaux relevés : trop discrets sur haut-parleur de téléphone
    y=y/ (np.max(np.abs(y))+1e-9)*peak
    n=int(SR*fade); y[-n:]*=np.linspace(1,0,n)
    os.makedirs(OUT,exist_ok=True)
    with wave.open(f'{OUT}/{name}.wav','wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype(np.int16).tobytes())
    print(name,round(len(y)/SR,2),'s')
OUT=sys.argv[1]
def mk(d): return np.zeros(int(SR*d))

base=sys.argv[1]

r=np.random.default_rng(11)
def ma(x,k): return np.convolve(x,np.ones(k)/k,'same')
def thump(d=.5,f0=85,f1=42,dec=.14):
    f0*=1.7; f1*=1.7  # les haut-parleurs de téléphone coupent sous ~120 Hz
    x=t(d); fr=f1+(f0-f1)*np.exp(-x/.05); y=np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-x/dec)*np.minimum(1,x/.004)
    return y+0.7*np.sin(2*np.pi*np.cumsum(fr*2)/SR)*np.exp(-x/(dec*.6))+0.35*np.sin(2*np.pi*np.cumsum(fr*3)/SR)*np.exp(-x/(dec*.4))
def breath(d,lo=300,hi=2200,shape='swell'):
    n=r.standard_normal(int(SR*d)); y=ma(n,max(2,int(SR/hi)))-ma(n,max(3,int(SR/lo)))
    x=np.linspace(0,1,len(y))
    e={'swell':np.sin(np.pi*x)**2,'rise':x**2*(1-x)**.3,'fall':(1-x)**2*np.minimum(1,x*40)}[shape]
    return y*e/ (np.max(np.abs(y))+1e-9)
def tick(freq=None):
    freq=freq or r.uniform(3000,6500); x=t(.05)
    c=np.diff(r.standard_normal(len(x)+1))*np.exp(-x/.0015)*.5
    return c+np.sin(2*np.pi*freq*x)*np.exp(-x/.012)*.6
def crackle(d,dens,rise=False,g=.5):
    b=mk(d)
    for i in range(int(d*dens)):
        p=r.random()**(.5 if rise else 1)*d; place(b,tick(),p,g*r.uniform(.3,1))
    return b
def glow(freq,d,vib=.004,att=.15,dec=None,beat=1.5,glide=None):
    x=t(d); vf=1+vib*np.sin(2*np.pi*4.6*x)*np.minimum(1,x/.5)
    fr=freq*vf if glide is None else np.linspace(freq*glide,freq,len(x))*vf
    ph=2*np.pi*np.cumsum(fr)/SR
    y=np.sin(ph)+.4*np.sin(2*ph+.5)+.18*np.sin(3*ph)+.5*np.sin(ph*(1+beat/freq))
    e=np.minimum(1,x/att)*(np.exp(-x/dec) if dec else np.sin(np.pi*np.minimum(1,x/d*.5+.5))**1)
    return y*e

OUT=base
import numpy as np
NOTE.update({'A2':45,'A3':57,'G#3':56,'B3':59})
def out(n,y,p=.5): save(n,y,peak=p)
def hb(b,at,g=1,f0=85): place(b,thump(.5,f0,42),at,g); place(b,thump(.5,f0*.9,40),at+.2,g*.7)
def fm(freq,d,ratio=3.5,idx=3,dec=.3):
    x=t(d); m=idx*np.exp(-x/(dec*.6)); return np.sin(2*np.pi*freq*x+m*np.sin(2*np.pi*freq*ratio*x))*np.exp(-x/dec)*np.minimum(1,x/.002)
def growl(d,fr=55,trem=13):
    fr*=1.7
    x=t(d); ph=2*np.pi*np.cumsum(np.linspace(fr*1.3,fr,len(x)))/SR
    y=np.tanh(2.2*np.sin(ph))*(0.6+0.4*np.sin(2*np.pi*trem*x)); return y*np.exp(-x/(d*.45))*np.minimum(1,x/.02)
def rev(y): return y[::-1]
def plop(d=.25,f0=1100,f1=320):
    x=t(d); fr=f1+(f0-f1)*np.exp(-x/.04); return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-x/.07)*np.minimum(1,x/.003)
def chirp(f0,f1,d=.12,g=1):
    x=t(d); fr=np.linspace(f0,f1,len(x)); return (np.sin(2*np.pi*np.cumsum(fr)/SR)+.3*np.sin(4*np.pi*np.cumsum(fr)/SR))*np.sin(np.pi*np.linspace(0,1,len(x)))**.7*g
# 1 lancement / splash / logo : allumage
b=mk(4.2); hb(b,.2,.6); hb(b,1.0,.8); hb(b,1.8,1.0)
place(b,breath(2.6,200,1800,'rise'),.2,.5); place(b,crackle(2.6,22,True,.4),.2)
place(b,glow(f(57),3.2,att=.5),1.9,.5); place(b,glow(f(69),2.6,att=.3,vib=.006),2.1,.55); place(b,glow(f(76),2.2,att=.2,vib=.006),2.35,.4); place(b,crackle(1.2,26,False,.35),2.1)
L=reverb(b,1.8,.38); out('splash',L,.6); out('logo',L,.6)
# 3 fier : éruption solaire, éclats métalliques FM qui montent
b=mk(3.2); hb(b,0,.7)
for i,n in enumerate([69,73,76,81,85,88]): place(b,fm(f(n),1.6,3.5,2.5,.5),.25+i*.09,.5+.07*i)
place(b,glow(f(57),2.6,att=.3),.2,.5); place(b,glow(f(69),2.4,att=.25,vib=.007),.3,.4)
place(b,crackle(1.6,40,False,.35),.5); place(b,breath(1.2,2000,7000,'rise'),0,.25)
P=reverb(b,1.6,.36); out('proud',P,.6)
# versions courtes pour badge/pr/streak/goal
out('badge',reverb(b[:int(SR*1.8)]*np.linspace(1,0,int(SR*1.8)),1,.3),.55); out('pr',reverb(b[:int(SR*1.8)]*np.linspace(1,0,int(SR*1.8)),1,.3),.55)
# 4 énervé : grondement sec, tremblant, retombe
b=mk(1.7); place(b,growl(1.2,55,13),0,.9); place(b,growl(1.0,82,17),.0,.4); place(b,thump(.4,90,38,.1),.0,.8); place(b,thump(.4,90,38,.1),.4,.8)
place(b,crackle(.9,50,False,.5),.05); place(b,chirp(900,300,.35,.25),.1)
A_=reverb(b,.6,.15); out('warn',A_,.5); out('error',A_,.5)
# 5 repas : absorption (crépitement inversé qui aspire) puis goutte et lueur
b=mk(2.0); c=crackle(.6,55,False,.5); place(b,rev(c)*np.linspace(.2,1,len(c)),0)
place(b,plop(.3,1300,380),.62,.7); place(b,thump(.3,70,44,.08),.62,.5); place(b,glow(f(76),1.2,att=.04,dec=.45,vib=.004),.66,.45)
M=reverb(b,1,.3); out('meal',M,.5); out('absorb',M,.5)
# 6 fin de séance : exhale, battements qui ralentissent, résolution
b=mk(4.4); hb(b,0,1,80); hb(b,.9,.8,70); hb(b,1.9,.55,62); place(b,breath(2.8,200,1500,'fall'),.2,.5)
for i,n in enumerate([57,64,69,73]): place(b,glow(f(n),2.8,att=.4,vib=.005),1.2+i*.12,.5)
place(b,crackle(1.8,24,False,.3),2.0); G6=reverb(b,2,.4); out('goal',G6,.6)
b2=mk(3.0); hb(b2,0,.9,78); hb(b2,.7,.6,66); place(b2,breath(1.8,200,1400,'fall'),.1,.4)
for i,n in enumerate([57,64,69]): place(b2,glow(f(n),2.0,att=.3,vib=.005),.9+i*.1,.5)
out('streak',reverb(b2,1.4,.35),.55)
# 7 réfléchit : traitement de données, micro-pings stepped + geiger
b=mk(2.4); pn=[81,88,85,93,83,90,86,95,88,81]
for i,n in enumerate(pn): place(b,fm(f(n),.18,2.1,1.5,.06),.08+i*.13+(i%3)*.02,.25+.15*(i%2))
place(b,crackle(2.0,14,False,.3),0); place(b,glow(f(52),2.3,att=.9,vib=.012),0,.18)
T=reverb(b,.8,.28); out('scan',T,.3); out('think',T,.3)
# 8 parle : mini-syllabes chantées d'Olos
b=mk(.7); place(b,chirp(520,780,.1,.7),0); place(b,chirp(780,620,.09,.55),.12); place(b,chirp(640,940,.14,.6),.24); place(b,tick(5200),.38,.3)
out('speak',reverb(b,.35,.12),.28)
# utilitaires
b=mk(.3); place(b,tick(4800),0,.7); place(b,thump(.25,80,48,.05),0,.5); out('tap',reverb(b,.3,.1),.28)
b=mk(1.0); place(b,thump(.3,80,45,.07),0,.6); place(b,glow(f(76),.8,att=.02,dec=.3,vib=.003),.02,.5); place(b,glow(f(81),.7,att=.02,dec=.28),.12,.35); place(b,crackle(.3,20,False,.3),.05); out('ok',reverb(b,.7,.25),.45)
b=mk(1.4); place(b,thump(.3,80,45,.07),0,.6); place(b,thump(.3,70,44,.07),.15,.5); place(b,glow(f(76),1.0,att=.02,dec=.5),.18,.5); place(b,crackle(.5,22,False,.3),.1); out('set',reverb(b,.7,.25),.45)
b=mk(2.0); hb(b,0,.9); place(b,breath(1.0,300,2500,'rise'),0,.4); place(b,glow(f(57),1.6,att=.2),.25,.45); place(b,glow(f(69),1.5,att=.15),.45,.5); place(b,crackle(1.0,24,True,.3),.1); out('start',reverb(b,1.1,.3),.5)
b=mk(1.5); place(b,plop(.25,1500,500),0,.7); place(b,fm(f(88),.7,2.76,1.2,.25),.08,.3); out('water',reverb(b,.8,.28),.45)
# alarme (fin du repos) : trois pulsations nettes montantes + lueur, impossible à rater mais pas agressif
b=mk(2.6)
for i,(n,fr) in enumerate([(69,90),(73,100),(76,110)]): place(b,thump(.4,fr,48,.1),i*.32,.9); place(b,fm(f(n),.9,3.5,2.2,.4),i*.32+.03,.55)
place(b,glow(f(81),1.6,att=.1,vib=.006),1.0,.5); place(b,crackle(1,30,False,.35),.9); out('alarm',reverb(b,1.1,.3),.6)

# 2 page : à peine perceptible (un éclat minuscule, très doux) ; généré en dernier pour ne pas décaler les autres sons
b=mk(.45); place(b,tick(5400),.02,.5); place(b,breath(.22,900,3500),.0,.12); place(b,fm(f(93),.25,2.1,1.2,.06),.05,.12)
out('tab',reverb(b,.35,.15),.075)

# respiration guidée : inspirer (souffle qui monte, 4 s) et souffler (souffle qui retombe, 6 s), très doux, calés sur Olos
b=mk(4.0); place(b,breath(3.7,240,1500,'rise'),0,.5); place(b,glow(f(64),3.6,att=1.6,vib=.004),.1,.35); out('inhale',reverb(b,.8,.25),.2)
b=mk(6.0); place(b,breath(5.6,180,1100,'fall'),0,.5); place(b,glow(f(57),5.4,att=.6,vib=.004),.1,.35); out('exhale',reverb(b,.8,.25),.2)

# lancement « La descente dans la jungle » (intro de 9,2 s, calé sur src/orb/intro/film.ts et Stage.tsx) ; généré en dernier pour ne pas décaler les autres sons.
# 0,1-2,0 le cristal descend (grondement qui monte, éclats) · 2,0 il se pose dans la cloche · 2,15-3,55 les feuilles s'ouvrent
# 3,95-5,1 HOLMOS se grave · 5,1-5,45 le cristal fond · 5,45 Olos naît · 7,0-7,5 ses yeux s'ouvrent (4 pulsations) · 7,65-8,5 il rejoint son coin
b=mk(10.5)
place(b,breath(2.0,160,900,'rise'),.1,.55); place(b,glow(f(45),2.6,att=1.4,vib=.003),.0,.5); place(b,crackle(1.9,9,True,.3),.1)
place(b,shimmer(1.7,3800,1500,.12),.3)
hb(b,2.0,1.0,70); place(b,glow(f(57),3.4,att=.15,dec=1.6),2.0,.55); place(b,glow(f(69),2.6,att=.1,dec=1.2,vib=.005),2.04,.4); place(b,crackle(.8,24,False,.3),2.0)
place(b,breath(1.6,500,2600,'swell'),2.15,.25); place(b,crackle(1.5,8,False,.2),2.2)
place(b,breath(1.2,300,3000,'rise'),3.95,.3); place(b,crackle(1.2,22,True,.28),3.95); place(b,glow(f(64),1.3,att=.9,vib=.004),3.95,.2)
place(b,breath(.5,200,3500,'rise'),5.0,.4); place(b,thump(.5,85,45,.2),5.35,.5)
place(b,glow(f(69),3.0,att=.08,dec=1.5,vib=.006),5.45,.5); place(b,glow(f(76),2.6,att=.1,dec=1.2,vib=.006),5.5,.35); place(b,glow(f(81),2.2,att=.1,dec=1.0,vib=.007),5.55,.22); place(b,crackle(.9,26,False,.3),5.45)
for i in range(4): place(b,thump(.45,85,44,.12),7.02+i*.1,.55-.08*i)
place(b,tick(6200),7.0,.4)
place(b,breath(.9,400,2800,'swell'),7.7,.3); place(b,glow(f(81),2.2,att=.3,dec=1.1,vib=.006),8.2,.28); place(b,fm(f(93),.8,2.1,1.2,.18),8.3,.1)
L=reverb(b,1.6,.34); out('splash',L,.3)
