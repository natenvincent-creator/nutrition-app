/*
 * Dessins fixes de l'intro et de l'accueil : jungle, cloche, socle, plantes, lettres. S'exécute dans une page Chromium
 * (canvas 2D), lancée par scripts/intro/render.mjs, qui enregistre le résultat en images WebP. Repère : 390 x 844.
 */
const W = 390, H = 844;
let Q = 2.5; // pixels par unité de dessin
const cl=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mk=(w,h,q=Q)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*q);c.height=Math.ceil(h*q);const g=c.getContext('2d');g.scale(q,q);c.w=w;c.h=h;return[c,g]};
const hex=(a,b,k)=>{const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=p(a),y=p(b);return`rgb(${x.map((v,i)=>Math.round(mix(v,y[i],k))).join()})`};
/** Flou des plans rapprochés (profondeur de champ). */
function soft(src,f){const[c,g]=mk(src.w,src.h,1);g.filter=`blur(${f}px)`;g.drawImage(src,0,0,src.w,src.h);return c}

/* ---------- Feuilles. Chaque sprite : base en (ox,oy), pousse vers +x ---------- */
const TINT={ // sombre, milieu, clair, liseré
 deep:['#050D0C','#0B1E1A','#143029','#3E6E63'],in:['#071C16','#14503C','#2F8463','#B9F2DA'],far:['#070B12','#0C1420','#121E2C','#26364A'],lit:['#0C2026','#1F564E','#64A99F','#F4EEFF'],fg:['#020405','#040809','#070E0F','#0C1716']};
function rim(c,col,dx,dy,a){const[r,g]=mk(c.w,c.h);g.drawImage(c,0,0,c.w,c.h);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.w,c.h);g.globalCompositeOperation='destination-out';g.drawImage(c,dx,dy,c.w,c.h);const x=c.getContext('2d');x.save();x.setTransform(Q,0,0,Q,0,0);x.globalAlpha=a;x.drawImage(r,0,0,c.w,c.h);x.restore();return c}
const lightDir=ang=>{const a=ang*Math.PI/180;return[-Math.cos(a),Math.sin(a)]};

function monstera(L,tn,seed=1){const R=rng(seed),T=TINT[tn],ox=L*.26,oy=L*.62,[c,g]=mk(L*1.32,L*1.24);c.ox=ox;c.oy=oy;g.translate(ox,oy);
 const side=s=>{const j=1+(R()-.5)*.08;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.10*L,-.02*L*s,-.23*L,-.16*L*s,-.17*L,-.31*L*s*j);g.bezierCurveTo(-.10*L,-.50*L*s*j,.14*L,-.55*L*s*j,.36*L,-.48*L*s*j);g.bezierCurveTo(.60*L,-.41*L*s*j,.78*L,-.27*L*s,.87*L,-.10*L*s);g.quadraticCurveTo(.92*L,-.02*L*s,L,.012*L);g.bezierCurveTo(.7*L,.02*L,.3*L,.0,0,0);g.closePath()};
 for(const s of[1,-1]){side(s);const gr=g.createLinearGradient(0,0,.35*L,-.5*L*s);gr.addColorStop(0,T[0]);gr.addColorStop(.45,T[1]);gr.addColorStop(1,s>0?T[2]:hex(T[1],T[2],.45).replace(/^/,''));g.fillStyle=gr;g.fill()}
 const root=t=>[t*L,.012*L*t],vein=(t,s)=>{const[x,y]=root(t),a=mix(1.5,.62,t),l=mix(.6,.3,t)*L;return[x,y,x+Math.cos(a)*l*.55-.02*L,y-Math.sin(a)*l*.62*s,x+Math.cos(a)*l+.07*L,y-Math.sin(a)*l*s]};
 g.globalCompositeOperation='source-atop';g.lineCap='round';
 for(const s of[1,-1])for(let k=0;k<7;k++){const v=vein(.03+k*.125,s);for(const[w,a]of[[.085,.10],[.045,.10]]){g.globalAlpha=a;g.strokeStyle=T[3];g.lineWidth=L*w;g.beginPath();g.moveTo(v[0]+.012*L,v[1]);g.quadraticCurveTo(v[2]+.014*L,v[3],v[4]+.02*L,v[5]);g.stroke()}
  g.globalAlpha=.42;g.lineWidth=Math.max(.5,L*.0055);g.beginPath();g.moveTo(v[0],v[1]);g.quadraticCurveTo(v[2],v[3],v[4],v[5]);g.stroke()}
 g.globalAlpha=.75;g.lineWidth=Math.max(.8,L*.012);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.5*L,-.004*L,.97*L,.012*L);g.stroke();g.globalAlpha=1;
 g.globalCompositeOperation='destination-out';
 for(const s of[1,-1])for(let k=0;k<5;k++){const t=.10+k*.128+(R()-.5)*.012,v=vein(t,s),d=mix(.34,.44,R()),w=L*mix(.036,.05,R())*(1-.07*k);
  const P=u=>{const i=1-u;return[i*i*v[0]+2*i*u*v[2]+u*u*v[4],i*i*v[1]+2*i*u*v[3]+u*u*v[5]]},p0=P(d),p1=P(mix(d,1,.5)),p2=[P(1)[0]+(P(1)[0]-P(.8)[0])*1.6,P(1)[1]+(P(1)[1]-P(.8)[1])*1.6],nx=p2[1]-p0[1],ny=-(p2[0]-p0[0]),n=Math.hypot(nx,ny),ux=nx/n,uy=ny/n;
  g.beginPath();g.moveTo(p0[0],p0[1]);g.bezierCurveTo(p0[0]+ux*w*.9,p0[1]+uy*w*.9,p1[0]+ux*w*.5,p1[1]+uy*w*.5,p2[0]+ux*w*1.5,p2[1]+uy*w*1.5);g.lineTo(p2[0]-ux*w*1.5,p2[1]-uy*w*1.5);g.bezierCurveTo(p1[0]-ux*w*.5,p1[1]-uy*w*.5,p0[0]-ux*w*.9,p0[1]-uy*w*.9,p0[0],p0[1]);g.fill();
  if(k<4&&k>0){const h=P(.2),h2=P(.29);g.save();g.translate((h[0]+h2[0])/2+.03*L,(h[1]+h2[1])/2);g.rotate(Math.atan2(h2[1]-h[1],h2[0]-h[0]));g.beginPath();g.ellipse(0,0,L*.034,L*.011,0,0,7);g.fill();g.restore()}}
 g.globalCompositeOperation='source-over';return c}

function fern(L,tn,seed=1,bend=.7){const R=rng(seed),T=TINT[tn],[c,g]=mk(L*1.25,L*1.3);c.ox=L*.1;c.oy=L*.72;g.translate(c.ox,c.oy);const N=34,p=[[0,0,-bend*.28]];
 for(let i=1;i<=N;i++){const t=i/N,a=-bend*.28+bend*Math.pow(t,1.7)*1.25,q=p[i-1];p.push([q[0]+Math.cos(a)*L/N,q[1]+Math.sin(a)*L/N,a])}
 for(const s of[-1,1])for(let i=4;i<=N;i++){const t=i/N,[x,y,a]=p[i],l=L*.27*Math.pow(Math.sin(Math.PI*Math.min(1,.16+.84*Math.pow(t,.9))),.85)*(.95+R()*.1)+L*.012,b=a+s*mix(1.28,.62,t*t),w=Math.max(.8,L*.0185*(1-.45*t)),ex=x+Math.cos(b-s*.12)*l,ey=y+Math.sin(b-s*.12)*l,mx=x+Math.cos(b+s*.1)*l*.5,my=y+Math.sin(b+s*.1)*l*.5,nx=-Math.sin(b)*w,ny=Math.cos(b)*w;
  const gr=g.createLinearGradient(x,y,ex,ey);gr.addColorStop(0,T[0]);gr.addColorStop(.35,T[1]);gr.addColorStop(1,s<0?T[2]:hex(T[1],T[2],.4));g.fillStyle=gr;g.beginPath();g.moveTo(x-nx*.5,y-ny*.5);g.quadraticCurveTo(mx+nx*1.5,my+ny*1.5,ex,ey);g.quadraticCurveTo(mx-nx*1.5,my-ny*1.5,x+nx*.5,y+ny*.5);g.fill();
  g.globalAlpha=.3;g.strokeStyle=T[3];g.lineWidth=.45;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,mix(x,ex,.9),mix(y,ey,.9));g.stroke();g.globalAlpha=1}
 g.lineCap='round';for(let i=1;i<=N;i++){g.strokeStyle=hex(T[0],T[2],.55);g.lineWidth=mix(L*.017,L*.004,i/N);g.beginPath();g.moveTo(...p[i-1]);g.lineTo(p[i][0],p[i][1]);g.stroke()}
 return c}

function blade(L,tn,seed=1,wd=.2){const T=TINT[tn],[c,g]=mk(L*1.1,L*.9);c.ox=L*.04;c.oy=L*.5;g.translate(c.ox,c.oy);
 const mid=u=>[u*L,-.16*L*Math.sin(u*2.1)+.12*L*u*u*u],prof=u=>wd*L*Math.pow(Math.sin(Math.PI*Math.pow(u,.8)),.9);
 for(const s of[1,-1]){g.beginPath();g.moveTo(0,0);for(let i=0;i<=40;i++){const[x,y]=mid(i/40);g.lineTo(x,y)}for(let i=40;i>=0;i--){const u=i/40,[x,y]=mid(u);g.lineTo(x,y-s*prof(u))}g.closePath();
  const gr=g.createLinearGradient(0,0,L*.2,-s*wd*L);gr.addColorStop(0,T[0]);gr.addColorStop(.6,s>0?T[1]:T[0]);gr.addColorStop(1,s>0?T[2]:T[1]);g.fillStyle=gr;g.fill();g.save();g.clip();g.strokeStyle=T[3];
  for(let i=1;i<15;i++){const u=i/16,[x,y]=mid(u),[x2,y2]=mid(Math.min(1,u+.17));g.globalAlpha=.07;g.lineWidth=L*.026;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+.05*L,y-s*prof(u)*.6,x2,y2-s*prof(u)*1.1);g.stroke();g.globalAlpha=.2;g.lineWidth=.5;g.stroke()}g.restore();g.globalAlpha=1}
 g.strokeStyle=T[3];g.globalAlpha=.6;g.lineWidth=Math.max(.8,L*.007);g.beginPath();for(let i=0;i<=40;i++)g.lineTo(...mid(i/40));g.stroke();g.globalAlpha=1;return c}

/** ang en degrés ; lum = direction de la lumière dans l'écran, pour poser le liseré du bon côté */
function leaf(kind,L,tn,o={}){let c=kind==='m'?monstera(L,tn,o.seed):kind==='f'?fern(L,tn,o.seed,o.bend):blade(L,tn,o.seed,o.wd);const{ox,oy}=c;
 const a=(o.ang||0)*Math.PI/180,lx=o.lx??0,ly=o.ly??-1,dx=(Math.cos(a)*lx+Math.sin(a)*ly)*(o.flip?1:1),dy=(-Math.sin(a)*lx+Math.cos(a)*ly)*(o.flip?-1:1);
 if(o.rim!==0)rim(c,TINT[tn][3],-dx*1.1,-dy*1.1,o.rim??.55);if(o.blur){c=soft(c,o.blur);}c.ox=ox;c.oy=oy;return c}
function put(g,c,x,y,ang,s=1,flip=false,al=1){if(al<=0)return;g.save();g.globalAlpha*=al;g.translate(x,y);g.rotate(ang*Math.PI/180);g.scale(s,flip?-s:s);g.drawImage(c,-c.ox,-c.oy,c.w,c.h);g.restore()}

/* ---------- Cristal de l'accueil : même solide, même pose que celui de film.ts ---------- */
const glow=(g,x,y,r,a,cols)=>{const q=g.createRadialGradient(x,y,0,x,y,r);cols.forEach(([o,c])=>q.addColorStop(o,c));g.save();g.globalAlpha*=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()};
const VIOLET=[[0,'rgba(196,176,255,.85)'],[.3,'rgba(155,123,255,.42)'],[.65,'rgba(124,82,255,.12)'],[1,'rgba(124,82,255,0)']],WHITE=[[0,'rgba(255,253,246,1)'],[.25,'rgba(236,226,255,.7)'],[.6,'rgba(190,165,255,.18)'],[1,'rgba(170,140,255,0)']];
/* ---------- Cristal en volume (vrai solide : il tourne et s'incline, jamais deux dessins) ---------- */
const RINGS=[[-7,13.5],[21,9.5]],PHI0=.26;
function crystal(g,x,y,o={}){const{s=1,phi=PHI0,tilt=0,al=1,noGlow}=o;if(al<=0||s<=0)return;
 if(!noGlow){glow(g,x,y,70*s,.42*al,VIOLET);glow(g,x,y,26*s,.35*al,WHITE)}
 const v=(a,[yy,r])=>[Math.sin(a)*r,yy,Math.cos(a)*r],F=[];
 for(let i=0;i<6;i++){const a=phi+i*Math.PI/3,b=a+Math.PI/3;const A=v(a,RINGS[0]),B=v(b,RINGS[0]),C=v(b,RINGS[1]),D=v(a,RINGS[1]);F.push([[0,-34,0],A,B],[A,D,C,B],[D,[0,34,0],C])}
 g.save();g.globalAlpha*=al;g.translate(x,y);g.rotate(tilt);g.scale(s,s);
 for(const pass of[-1,1])for(const f of F){const[a,b,c]=f,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n);n=n.map(q=>q/l);if((n[2]>0?1:-1)!==pass)continue;
  const k=cl(.42-n[0]*.38-n[1]*.55+Math.pow(cl(n[2]),8)*.12),col=k<.5?hex('#4A2BB8','#9A7BFF',k*2):hex('#9A7BFF','#F6F1FF',k*2-1);
  g.beginPath();f.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fillStyle=col;const ga=g.globalAlpha;g.globalAlpha=ga*(pass<0?1:.88);g.fill();g.lineWidth=.35;g.strokeStyle=pass<0?col:'rgba(246,241,255,.55)';g.stroke();g.globalAlpha=ga}
 glow(g,0,1,17,.6,WHITE);g.restore()}


/* ---------- Cloche ---------- */
const DOME='M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406';
const RIBS=[[105,140],[150,170],[240,220],[285,250]].map(([a,b])=>new Path2D(`M${a} 406 L${a} ${Math.round(264-Math.abs(195-a)*.25)} C${a} 184 ${b} 114 195 98`));

/* ---------- Calques ---------- */
const layer=(y,h,fn,q=Q)=>{const[c,g]=mk(W,h,q);g.translate(0,-y);fn(g);return c};

/** Jungle du fond : lointaine et brumeuse, puis proche. */
function jungle(g){
 for(const[k,s,x,y,a,sd]of[['b',250,-20,330,-62,3],['b',230,30,360,-80,4],['b',260,410,330,-118,5],['b',220,360,370,-98,6],['f',250,-30,250,-30,7],['f',250,420,240,-150,8]])put(g,leaf(k,s,'far',{seed:sd,ang:a,blur:5,rim:0}),x,y,a,1,x>195,.8);
 for(const[k,s,x,y,a,sd,f]of[['m',150,-26,150,-28,11,false],['f',210,-14,330,-52,12,false],['m',132,420,196,-158,13,true],['f',200,404,350,-126,14,true]])put(g,leaf(k,s,'deep',{seed:sd,ang:a,flip:f,lx:x<195?.8:-.8,ly:.3,rim:.5}),x,y,a,1,f)}
/** Feuilles qui pendent en haut de l'écran. `tn` : 'deep' (repos) ou 'lit' (l'éclat passe). */
function canopy(g,tn){for(const[k,s,x,y,a,sd,f]of[['m',176,-52,-26,40,41,false],['m',150,436,-14,140,42,true],['b',170,66,-60,82,43,false],['f',190,330,-60,112,44,true]])put(g,leaf(k,s,tn,{seed:sd,ang:a,flip:f,lx:tn==='lit'?(x<195?.6:-.6):0,ly:tn==='lit'?.8:1,rim:tn==='lit'?1:.4}),x,y,a,1,f)}
function glass(g){const r=g.createLinearGradient(60,0,330,0);[[0,.11],[.22,.02],[.8,.015],[1,.085]].forEach(([o,a])=>r.addColorStop(o,`rgba(221,232,240,${a})`));g.fillStyle=r;g.fill(new Path2D(DOME+'Z'));
 g.strokeStyle='rgba(220,215,240,.24)';g.lineWidth=.8;RIBS.forEach(p=>g.stroke(p));g.beginPath();g.moveTo(72,204);g.quadraticCurveTo(195,174,318,204);g.moveTo(60,334);g.lineTo(330,334);g.stroke();
 g.strokeStyle='rgba(226,222,242,.62)';g.lineWidth=1.8;g.stroke(new Path2D(DOME));g.lineCap='round';g.strokeStyle='rgba(255,255,255,.42)';g.beginPath();g.moveTo(146,128);g.bezierCurveTo(104,152,76,206,78,328);g.stroke();g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1.2;g.beginPath();g.moveTo(290,180);g.quadraticCurveTo(315,226,314,300);g.stroke();
 g.fillStyle='#8B87A0';g.beginPath();g.arc(195,96,3.2,0,7);g.fill()}
/** Table, socle d'acier et terre. */
function base(g){
 let r=g.createLinearGradient(0,440,0,560);r.addColorStop(0,'rgba(3,4,6,0)');r.addColorStop(.25,'rgba(4,5,8,.92)');r.addColorStop(1,'rgba(4,6,7,1)');g.fillStyle=r;g.fillRect(0,440,W,324);
 g.save();g.translate(195,470);g.scale(1,.16);glow(g,0,0,210,1,[[0,'rgba(150,125,240,.24)'],[1,'rgba(90,70,180,0)']]);g.restore();
 // le bas du dessin s'efface : pas de bord franc sur le fond de page
 g.save();g.globalCompositeOperation='destination-out';r=g.createLinearGradient(0,584,0,764);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,584,W,180);g.restore();
 const sh=(x0,x1)=>{const q=g.createLinearGradient(x0,0,x1,0);[[0,'#1E1D27'],[.35,'#6F6C80'],[.5,'#CFCADF'],[.65,'#6F6C80'],[1,'#1E1D27']].forEach(a=>q.addColorStop(...a));return q};
 g.fillStyle='#0C0B12';g.fillRect(52,412,286,38);g.fillStyle=sh(44,346);g.beginPath();g.roundRect(44,406,302,8,3);g.roundRect(44,448,302,5,2.5);g.fill();
 g.fillStyle='#050409';g.strokeStyle='#4A4760';g.lineWidth=1;g.beginPath();g.roundRect(88,418,214,26,4);g.fill();g.stroke();
 g.beginPath();g.moveTo(62,406);g.bezierCurveTo(90,392,130,396,165,398);g.bezierCurveTo(210,401,250,390,328,406);g.closePath();r=g.createLinearGradient(0,388,0,406);r.addColorStop(0,'#1A3229');r.addColorStop(1,'#060B0A');g.fillStyle=r;g.fill()}

/** Plantes de la cloche. À gauche un massif haut, à droite un massif bas : pas de miroir. d = moment où elles poussent. */
function plants(){const P=(k,s,x,y,a,f,o={})=>({c:leaf(k,s,o.tn||'in',{seed:o.sd,ang:a,flip:f,bend:o.bend,wd:o.wd,lx:(195-x)/120,ly:-.7,rim:.5}),x,y,a,f,d:o.d||0});
 return[P('f',134,98,402,-96,true,{sd:21,d:.04,tn:'deep'}),P('f',96,282,402,-84,false,{sd:22,d:.12,tn:'deep'}),
  P('f',104,112,402,-74,false,{sd:23,d:.1}),P('f',74,268,403,-118,true,{sd:24,d:.2}),P('f',66,128,403,-38,false,{sd:28,d:.3,bend:.9}),
  P('m',50,86,366,-64,false,{sd:26,d:.22}),P('m',40,303,380,-118,true,{sd:27,d:.3}),P('b',44,146,404,-58,false,{sd:30,d:.36,wd:.17}),P('b',52,284,404,-74,false,{sd:31,d:.34,wd:.15})]}
const STEMS=[[95,403,86,366,.18],[293,403,303,380,.26]];
const stem=(g,[x,y,x2,y2])=>{g.strokeStyle='#1B5A44';g.lineWidth=1.8;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x,mix(y,y2,.5),x2,y2);g.stroke()};

/** Retourne un dessin de haut en bas une fois pour toutes : l'appli n'a plus qu'à le poser et le tourner. */
function flipped(c){const[r,g]=mk(c.w,c.h,c.width/c.w);g.translate(0,c.h);g.scale(1,-1);g.drawImage(c,0,0,c.w,c.h);r.ox=c.ox;r.oy=c.h-c.oy;return r}
/** Même dessin, à une autre finesse (pixels par unité). */
function sized(c,q){const[r,g]=mk(c.w,c.h,q);g.imageSmoothingQuality='high';g.drawImage(c,0,0,c.w,c.h);r.ox=c.ox;r.oy=c.oy;return r}

async function render(){
 await document.fonts.load('500 46px Holmos');await document.fonts.load('400 10px Geist');const img={},url=(c,k=.9)=>c.toDataURL('image/webp',k);
 // --- accueil
 const PL=plants();
 img['decor-serre']=url(layer(0,H,g=>{jungle(g);canopy(g,'deep')}));
 img['scene-accueil']=url(layer(80,684,g=>{glow(g,195,234,330,1,[[0,'rgba(170,145,255,.24)'],[.35,'rgba(100,80,200,.10)'],[1,'rgba(60,40,130,0)']]);base(g);glass(g);
  for(const[x,y,q]of[[24,300,1],[340,352,1.2],[52,382,1.3],[362,420,1]]){glow(g,x,y,8*q,.3,WHITE);g.fillStyle='#CFEFE2';g.beginPath();g.arc(x,y,q*.9,0,7);g.fill()}crystal(g,195,234)}));
 const group=(x0,y0,w,h,left)=>{const[c,g]=mk(w,h);g.translate(-x0,-y0);PL.forEach((p,i)=>{if(i===5&&left)stem(g,STEMS[0]);if(i===6&&!left)stem(g,STEMS[1]);if((p.x<195)===left)put(g,p.c,p.x,p.y,p.a,1,p.f)});return c};
 const HOME_PLANTS=[[106,406,56,252,150,156,true],[288,406,212,284,116,124,false]].map(([x,y,bx,by,bw,bh,l],i)=>{img['plantes-'+i]=url(group(bx,by,bw,bh,l));return{x,y,bx,by,bw,bh}});
 // --- intro : plans fixes
 img['intro-jungle']=url(layer(0,H,jungle));img['intro-socle']=url(layer(380,384,base));img['intro-verre']=url(layer(80,330,glass));
 img['intro-canopee']=url(layer(-150,450,g=>canopy(g,'deep')));img['intro-canopee-lit']=url(layer(-150,450,g=>canopy(g,'lit'),1.8));
 // --- intro : sprites. Une image par dessin : le téléphone les garde en mémoire vidéo et ne fait que les déplacer.
 const T={PLANTS:[],STEM:[],DIVE:[],NEAR:[],LETTERS:{},FX:{}};
 const add=(name,c,k=.9)=>{img['intro-'+name]=url(c,k);return{src:'intro-'+name,w:c.w,h:c.h,ox:c.ox??c.w/2,oy:c.oy??c.h/2}};
 const pose=(name,c,q,k,{x,y,a,f,d})=>({...add(name,sized(f?flipped(c):c,q),k),x,y,a,...(d!=null&&{d,s:f?-1:1})});
 PL.forEach(({c,...p},i)=>T.PLANTS.push(pose('plante-'+i,c,Q,.9,p)));
 STEMS.forEach((s,i)=>{const[c,g]=mk(28,46);c.ox=14;c.oy=44;g.translate(c.ox-s[0],c.oy-s[1]);stem(g,s);T.STEM.push({...add('tige-'+i,c),x:s[0],y:s[1],d:s[4]})});
 for(const ch of'HOLMS'){const F='500 46px Holmos',m=mk(9,9)[1];m.font=F;const w=m.measureText(ch).width;const mkL=(glowing)=>{const[c,g]=mk(w+40,84);g.font=F;g.fillStyle=glowing?'#fff':'#EFE9FF';if(glowing){g.shadowColor='rgba(178,148,255,.9)';g.shadowBlur=20*Q/2;g.fillText(ch,20,58);g.shadowBlur=0}g.fillText(ch,20,58);return c};T.LETTERS[ch]={adv:w,plain:add('lettre-'+ch,mkL(false),.94),glow:add('lettre-'+ch+'-lueur',mkL(true),.94)}}
 {const[c,g]=mk(260,20);g.font='400 10.5px Geist';g.letterSpacing='3.6px';g.fillStyle='#A99BD6';g.textAlign='center';g.fillText('NUTRITION · PERFORMANCE',131.8,14);T.FX.tag=add('signature',c,.94)}
 // --- intro : feuillage traversé, éclairé ; l'appli pose l'ombre par-dessus (« lanterne »)
 [['m',250,-60,120,20],['b',260,440,40,150],['f',280,-30,330,-14],['m',230,440,300,168],['b',240,-40,560,24],['f',260,420,560,-164],['m',260,-70,760,-8],['m',210,450,800,-170]].forEach(([k,s,x,y,a],i)=>{const f=x>195;T.DIVE.push(pose('feuille-'+i,leaf(k,s,'lit',{seed:60+i,ang:a,flip:f,lx:x<195?.9:-.9,ly:0,rim:.9}),1.8,.86,{x,y:y+(i%4)*90,a,f}))});
 [['m',300,-70,800,-34,51,false,'deep',3],['f',300,450,770,-150,52,true,'deep',3],['m',420,-150,420,12,80,false,'fg',7],['m',400,540,640,176,81,true,'fg',7],['b',430,-120,900,-14,82,false,'fg',7]].forEach(([k,s,x,y,a,sd,f,tn,bl],i)=>T.NEAR.push(pose('flou-'+i,leaf(k,s,tn,{seed:sd,ang:a,flip:f,lx:x<195?.5:-.5,ly:-.9,rim:tn==='deep'?.5:0,blur:bl}),.75,.86,{x,y:y+(i>1?(i-2)*380+200:0),a,f})));
 // --- intro : cristal (un sixième de tour en CRYSTAL_N poses, qui se répète), sa silhouette chauffée à blanc, lueurs, anneau, traînée
 {const n=16,[c,g]=mk(36*n,72,4);for(let i=0;i<n;i++)crystal(g,18+36*i,36,{phi:PHI0+i*Math.PI/3/n,noGlow:true});T.FX.crystal=add('cristal',c,.94)}
 {const[c,g]=mk(36,72,4);g.translate(18,36);g.fillStyle='#FFFDF8';g.beginPath();[[0,-34],[13.5,-7],[9.5,21],[0,34],[-9.5,21],[-13.5,-7]].forEach(p=>g.lineTo(...p));g.fill();T.FX.hot=add('cristal-chaud',c,.94)}
 for(const[n,cols]of[['violet',VIOLET],['white',WHITE]]){const[c,g]=mk(2,2,128);glow(g,1,1,1,1,cols);T.FX[n]=add('lueur-'+n,c,1)}
 {const[c,g]=mk(2000,2000,.128),r=g.createRadialGradient(1000,1000,0,1000,1000,400);for(let i=0;i<=12;i++)r.addColorStop(i/12,`rgba(2,6,7,${.84*(1-Math.pow(1-i/12,1.2))})`);g.fillStyle=r;g.fillRect(0,0,2000,2000);T.FX.lantern=add('lanterne',c,1)}
 {const[c,g]=mk(274,24);g.strokeStyle='#F3ECFF';g.lineWidth=1.8;g.beginPath();g.ellipse(137,12,135,10,0,0,7);g.stroke();T.FX.ring=add('anneau',c)}
 {const[c,g]=mk(12,100);const r=g.createLinearGradient(0,0,0,100);r.addColorStop(0,'rgba(155,123,255,0)');r.addColorStop(1,'rgba(255,246,230,.7)');g.fillStyle=r;g.beginPath();g.moveTo(6,0);g.lineTo(10,100);g.lineTo(2,100);g.fill();c.oy=100;T.FX.trail=add('trainee',c)}
 img['intro-verre-lit']=url(layer(80,330,g=>{g.strokeStyle='#F3ECFF';g.lineWidth=1.8;g.stroke(new Path2D(DOME));g.lineWidth=.9;g.globalAlpha=.55;RIBS.forEach(p=>g.stroke(p))}));
 {const[c,g]=mk(390,1550,1);g.translate(0,1550);g.strokeStyle='#16352C';g.lineWidth=3;for(const x of[66,330]){g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+30,-402,x-20,-1542);g.stroke()}img['intro-lianes']=url(c)}
 return{img,meta:{...T,HOME_PLANTS}}}
