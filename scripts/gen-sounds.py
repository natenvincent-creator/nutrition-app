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
    y=y/ (np.max(np.abs(y))+1e-9)*peak
    n=int(SR*fade); y[-n:]*=np.linspace(1,0,n)
    os.makedirs(OUT,exist_ok=True)
    with wave.open(f'{OUT}/{name}.wav','wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype(np.int16).tobytes())
    print(name,round(len(y)/SR,2),'s')
OUT=sys.argv[1]
def mk(d): return np.zeros(int(SR*d))
# --- MOTIF OLOS : A4 -> E5 -> C#6 (la majeur, quinte puis tierce montantes), "ignition"
def motif(at_scale=1.0,notes=('A4','E5','C#6'),gap=0.11,dur=1.4,gains=(.7,.85,1.0)):
    b=mk(dur)
    for i,n in enumerate(notes): place(b,bell(f(NOTE[n]),d=dur-i*gap),i*gap*at_scale,gains[i])
    return b
# tap : goutte de verre
b=mk(.35); place(b,bell(f(NOTE['E6']),.35,.07,.5,.2),0); save('tap',reverb(b,.4,.15))
# ok : motif court (validation)
y=motif(1,dur=1.3); save('ok',reverb(y,1.0,.25))
# warn : deux notes descendantes douces (pas agressif)
b=mk(1.0); place(b,bell(f(NOTE['E5']),.9,.3,.6,.9),0,.8); place(b,bell(f(NOTE['C5']),.8,.35,.5,1),.16,.9); save('warn',reverb(b,.8,.25))
# error (nouveau)
b=mk(.8); place(b,bell(f(NOTE['D5']),.7,.2,.3,1.2),0); place(b,bell(f(NOTE['A3']),.7,.3,.2,1.4),.0,.8); save('error',reverb(b,.6,.2))
# absorb : tourbillon de particules montant + note finale
b=mk(1.2)
for i in range(14):
    n=[69,73,76,81,85,88][i%6]+ (12 if i>8 else 0)
    place(b,bell(f(n),.3,.06,.4,.1),0.05+i*0.045,.35+i*.03)
place(b,shimmer(.6,500,2600,.5),0,.6); place(b,bell(f(NOTE['A5']),.8,.35,.6,.6),0.7,1); save('absorb',reverb(b,.9,.28))
# scan : faisceau qui balaie
b=mk(1.5); place(b,shimmer(1.4,400,3200,.5),0,1); place(b,noise_sweep(1.4,500,3000,.25),0,1)
for i in range(6): place(b,bell(f(81+ [0,4,7,12,7,4][i]),.25,.05,.3,0),0.2+i*.2,.25)
save('scan',reverb(b,.8,.25))
# alarm : fin du repos = motif x2, plus lumineux, impossible à rater
b=mk(2.6); place(b,motif(dur=1.3),0,1); place(b,motif(dur=1.3,notes=('E5','A5','C#6'),gains=(.8,.95,1)),0.9,1); place(b,bell(f(NOTE['A6']),1.0,.5,.7,.1),1.25,.6)
save('alarm',reverb(b,1.1,.3))
# logo : signature complète (écran titre / fin d'intro)
b=mk(3.0); place(b,drone(2.6,f(45),.35),0,1)
for i,(n,g) in enumerate([('A4',.7),('E5',.8),('C#6',.95)]): place(b,bell(f(NOTE[n]),2.2,.8,1,.8),.6+i*.14,g)
place(b,bell(f(NOTE['A6']),1.8,.9,1.2,.1),1.05,.7); place(b,shimmer(1.2,900,3800,.3),.6,.5)
save('logo',reverb(b,1.8,.4))
# splash : ignition d'Olos (montée sourde -> flash -> motif)
b=mk(4.2); place(b,drone(2.8,f(33),.5),0,1); place(b,noise_sweep(2.4,200,2400,.35),.2,1)
place(b,shimmer(1.8,300,4200,.45),.6,1)
place(b,bell(f(NOTE['A3']),3.0,1.2,.8,1),2.3,.9)
for i,n in enumerate(['A4','E5','C#6']): place(b,bell(f(NOTE[n]),2.0,.7,1,.8),2.3+i*.16,.9)
place(b,bell(f(NOTE['A6']),1.6,.8,1.2,0),2.9,.6)
save('splash',reverb(b,2.0,.4),peak=.8)
# tab : souffle d'énergie très discret
b=mk(.5); place(b,noise_sweep(.4,500,1800,.5),0,1); place(b,bell(f(NOTE['A5']),.4,.1,.3,.2),.12,.5); save('tab',reverb(b,.5,.2),peak=.45)
# water : goutte
b=mk(.6); x=t(.15); fr=np.linspace(700,1700,len(x)); place(b,np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-x/.04),0,1); place(b,bell(f(NOTE['E6']),.5,.15,.4,0),.1,.4); save('water',reverb(b,.6,.3),peak=.7)
# meal : repas validé = motif + pétillement
b=mk(1.6); place(b,motif(dur=1.4,notes=('E5','A5','C#6'),gap=.09),0,1)
for i in range(8): place(b,bell(f([85,88,93,90][i%4]),.3,.05,.3,0),.35+i*.05,.25)
save('meal',reverb(b,1.1,.3))
# set : série terminée (court, satisfaisant)
b=mk(.9); place(b,bell(f(NOTE['A4']),.5,.15,.6,.8),0,.8); place(b,bell(f(NOTE['E5']),.8,.3,.8,.6),.09,1); save('set',reverb(b,.6,.2))
# start : début de séance = ignition ascendante
b=mk(1.8); place(b,shimmer(.7,250,1800,.5),0,1); place(b,drone(1.2,f(45),.3),0,1)
for i,n in enumerate(['A4','E5','A5']): place(b,bell(f(NOTE[n]),1.2,.5,1,.7),.55+i*.1,.9)
save('start',reverb(b,1.1,.3))
# pr : record battu
b=mk(2.4)
for i,n in enumerate(['A4','C#5','E5','A5','C#6','E6']): place(b,bell(f(NOTE[n]),1.2,.4,1,.5),i*.08,.6+i*.07)
place(b,bell(f(NOTE['A6']),1.6,.8,1.2,.2),.6,.8); place(b,shimmer(1.0,1200,4500,.3),.4,.6); save('pr',reverb(b,1.4,.35))
# badge : médaille
b=mk(1.8)
for i,n in enumerate(['E5','A5','C#6']): place(b,bell(f(NOTE[n]),1.3,.5,1.2,.4),i*.12,.8)
place(b,bell(f(NOTE['E6']),1.4,.7,1.3,0),.45,.9); save('badge',reverb(b,1.2,.3))
# streak : flamme qui s'allume
b=mk(1.5); place(b,noise_sweep(.5,300,1500,.4),0,1); place(b,bell(f(NOTE['A4']),1,.4,.8,1),.2,.8); place(b,bell(f(NOTE['E5']),1,.4,.8,.8),.3,.8); place(b,bell(f(NOTE['C#6']),1.1,.5,1,.6),.4,.9)
save('streak',reverb(b,1,.3))
# goal : objectif atteint = célébration solaire
b=mk(4.0); place(b,drone(3.2,f(45),.35),0,1)
arp=['A4','C#5','E5','A5','C#6','E6','A6']
for i,n in enumerate(arp): place(b,bell(f(NOTE[n]),2.0,.7,1.1,.7),.15+i*.13,.55+i*.07)
for i in range(18): place(b,bell(f(NOTE[['E6','A6','C#6','B5'][i%4]]),.4,.07,.4,0),1.1+i*.07,.22)
place(b,shimmer(1.8,500,5000,.35),.2,.7); place(b,bell(f(NOTE['A3']),3,1.3,.6,1.2),1.1,.8)
for i,n in enumerate(['A4','E5','C#6']): place(b,bell(f(NOTE[n]),2.2,.9,1.1,.8),1.15+i*.04,.8)
save('goal',reverb(b,2.2,.42),peak=.85)
