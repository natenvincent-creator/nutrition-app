/* Dessins de l'intro : feuilles, cristal, Olos, cloche. Repère 390 x 844. */
const W=390,H=844,Q=2;
const cl=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
const out=x=>1-Math.pow(1-x,3),io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,inn=x=>x*x*x;
const back=x=>{const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mk=(w,h,q=Q)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*q);c.height=Math.ceil(h*q);const g=c.getContext('2d');g.scale(q,q);c.w=w;c.h=h;return[c,g]};
const hex=(a,b,k)=>{const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=p(a),y=p(b);return`rgb(${x.map((v,i)=>Math.round(mix(v,y[i],k))).join()})`};
/** Flou bon marché : réduit puis agrandi (marche sur tous les navigateurs). */
function soft(src,f){const[e,q]=mk(src.w,src.h,1);if('filter' in q){q.filter=`blur(${f}px)`;q.drawImage(src,0,0,src.w,src.h);return e}const[c,g]=mk(src.w,src.h,1/f*1);g.imageSmoothingQuality='high';g.drawImage(src,0,0,src.w,src.h);const[d,h]=mk(src.w,src.h,1);h.imageSmoothingQuality='high';h.drawImage(c,0,0,src.w,src.h);return d}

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

/* ---------- Lueurs ---------- */
function glowSprite(stops){const[c,g]=mk(128,128,2),r=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(([o,k])=>r.addColorStop(o,k));g.fillStyle=r;g.fillRect(0,0,128,128);return c}
let GV,GW,DARK;
const glow=(g,s,x,y,r,a)=>{if(a<=.003||r<=0)return;const o=g.globalAlpha;g.globalAlpha=o*Math.min(1,a);g.drawImage(s,x-r,y-r,2*r,2*r);g.globalAlpha=o};

/* ---------- Cristal en volume (vrai solide : il tourne et s'incline, jamais deux dessins) ---------- */
const RINGS=[[-7,13.5],[21,9.5]],PHI0=.26;
function crystal(g,x,y,o={}){const{s=1,phi=PHI0,tilt=0,al=1,heat=0,noGlow}=o;if(al<=0||s<=0)return;
 if(!noGlow){glow(g,GV,x,y,78*s,.62*al);glow(g,GW,x,y,30*s,.55*al)}
 const v=(a,[yy,r])=>[Math.sin(a)*r,yy,Math.cos(a)*r],F=[];
 for(let i=0;i<6;i++){const a=phi+i*Math.PI/3,b=a+Math.PI/3;const A=v(a,RINGS[0]),B=v(b,RINGS[0]),C=v(b,RINGS[1]),D=v(a,RINGS[1]);F.push([[0,-34,0],A,B],[A,D,C,B],[D,[0,34,0],C])}
 g.save();g.globalAlpha*=al;g.translate(x,y);g.rotate(tilt);g.scale(s,s);
 for(const pass of[-1,1])for(const f of F){const[a,b,c]=f,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n);n=n.map(q=>q/l);if((n[2]>0?1:-1)!==pass)continue;
  const k=cl(.42-n[0]*.38-n[1]*.55+Math.pow(cl(n[2]),8)*.12),col=k<.5?hex('#4A2BB8','#9A7BFF',k*2):hex('#9A7BFF','#F6F1FF',k*2-1);
  g.beginPath();f.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fillStyle=col;const ga=g.globalAlpha;g.globalAlpha=ga*(pass<0?1:.88);g.fill();g.lineWidth=.35;g.strokeStyle=pass<0?col:'rgba(246,241,255,.55)';g.stroke();g.globalAlpha=ga}
 glow(g,GW,0,1,17,.75);if(heat>0){g.globalAlpha*=heat;g.fillStyle='#FFFDF8';g.beginPath();for(const p of HULL)g.lineTo(p[0],p[1]);g.fill()}g.restore()}
const HULL=[[0,-34],[13.5,-7],[9.5,21],[0,34],[-9.5,21],[-13.5,-7]];

/* ---------- Olos (dessin validé de l'appli, repère 200) ---------- */
const nums=s=>s.match(/-?[\d.]+|[A-Za-z]/g),lerpP=(a,b,k)=>a.map((v,i)=>isNaN(v)?v:v===b[i]?v:(+v+(b[i]-v)*k).toFixed(2)).join(' ');
const B=['M100 87 C121 86 135 102 135 122 C135 142 120 157 100 157 C80 157 65 142 65 122 C65 102 79 88 100 87 Z','M101 86 C123 88 136 104 134 123 C132 143 119 156 99 157 C79 156 64 141 66 121 C68 102 80 85 101 86 Z','M99 88 C120 85 134 101 136 121 C137 142 121 158 101 156 C81 158 64 143 64 123 C64 103 78 90 99 88 Z'].map(nums);
const FL=['M100 34 C114 60 148 86 148 122 A48 48 0 0 1 52 122 C52 94 72 80 82 60 C88 70 94 74 98 72 C96 58 96 46 100 34 Z','M106 31 C117 62 145 88 148 122 A48 48 0 0 1 52 122 C52 97 70 82 80 65 C86 72 92 76 98 74 C100 60 101 45 106 31 Z','M95 37 C112 58 150 84 148 122 A48 48 0 0 1 52 122 C52 92 74 78 85 57 C90 68 96 72 100 70 C97 57 92 48 95 37 Z'].map(nums);
const cyc=(A,p,o=0)=>{p=((p%1)+1)%1*3;const i=Math.floor(p),k=p-i;return new Path2D(lerpP(A[(i+o)%3],A[(i+1+o)%3],k*k*(3-2*k)))};
const lin=(g,y0,y1,st)=>{const l=g.createLinearGradient(0,y0,0,y1);st.forEach((c,i)=>l.addColorStop(i/(st.length-1),c));return l};
/** o.fy/fx : étirement de la flamme ; heat : matière encore blanche ; eyes 0..1 ; look -1..1 ; shape : contour remplaçant le corps */
function olos(g,x,y,size,t,o={}){const{al=1,fy=1,fx=1,flame=1,heat=0,eyes=1,look=0,lookY=0,pulse=0,sq=0,shape,rot=0}=o;if(al<=0||size<=1)return;const s=size/200;
 g.save();g.globalAlpha*=al;g.translate(x,y);g.rotate(rot);g.scale(s*(1+sq),s*(1-sq));g.translate(-100,-122);
 glow(g,GV,100,120,(96+4*Math.sin(t*2))*(1+.35*pulse),.8+.4*pulse);
 if(flame>0){g.save();g.globalAlpha*=flame;g.translate(100,158);g.scale(fx,fy);g.translate(-100,-158);
  g.fillStyle=lin(g,170,30,['rgba(139,92,246,.6)','rgba(216,180,254,.06)']);g.fill(cyc(FL,t/3.4));
  g.save();g.translate(100,156);g.scale(.8,.8);g.translate(-100,-156);g.fillStyle=lin(g,170,30,['rgba(139,92,246,.8)','rgba(216,180,254,.1)']);g.fill(cyc(FL,t/3.4,2));g.restore();
  g.translate(100,136);g.scale(.52,.52);g.translate(-100,-136);g.fillStyle=lin(g,170,30,['rgba(255,255,255,.9)','rgba(216,180,254,.55)','rgba(216,180,254,0)']);g.fill(cyc(FL,t/3.4,1));g.restore()}
 const b=shape||cyc(B,t/6);let r=g.createRadialGradient(100,128,0,100,128,43);r.addColorStop(0,'#2A0E5C');r.addColorStop(.7,'#8B5CF6');r.addColorStop(1,'#D8B4FE');g.fillStyle=r;g.fill(b);
 g.save();g.clip(b);glow(g,GV,104-8*Math.sin(t*.6),138,24,.9);glow(g,GV,90+10*Math.sin(t*.9),122-8*Math.sin(t*1.8),22,.8);glow(g,GW,112-11*Math.sin(t*.7),118+8*Math.cos(t*.7),17,.45);glow(g,GW,92,108,36,.5);
 if(heat>0){g.globalAlpha*=heat;const q=g.createRadialGradient(100,118,4,100,122,46);q.addColorStop(0,'#FFFDF8');q.addColorStop(.45,'#F3EBFF');q.addColorStop(1,'#A98BFF');g.fillStyle=q;g.fill(b)}g.restore();
 g.lineWidth=1.6;g.strokeStyle=lin(g,86,158,['rgba(255,255,255,.95)','rgba(216,180,254,.15)','rgba(216,180,254,.35)']);g.stroke(b);
 g.save();g.globalAlpha*=.55*(1-heat);g.translate(86,101);g.rotate(-.56);g.fillStyle='#fff';g.beginPath();g.ellipse(0,0,8,3.8,0,0,7);g.fill();g.restore();
 if(eyes>0){g.fillStyle='#fff';g.globalAlpha*=cl(eyes*4);for(const e of[90,110]){g.beginPath();g.ellipse(e+look*7,124+lookY*7,5.5,8*Math.max(.09,eyes),0,0,7);g.fill()}}
 g.restore()}
/** Goutte : le corps d'Olos dont le sommet reste tiré vers la pointe du cristal (pull en unités du repère 200) */
function dropShape(pull){const q=cl(pull/34),y=87-pull;return new Path2D(`M100 ${y} C${mix(121,101.5,q)} ${mix(86,y+pull*.55,q)} 135 ${mix(102,98,q)} 135 122 C135 142 120 157 100 157 C80 157 65 142 65 122 C65 ${mix(102,98,q)} ${mix(79,98.5,q)} ${mix(88,y+pull*.55,q)} 100 ${y} Z`)}
/* contours échantillonnés pour la transformation cristal -> corps d'Olos */
let MA,MB;const NP=96;
function sampleMorph(){const poly=[...HULL,HULL[0]],ln=[0];for(let i=1;i<poly.length;i++)ln.push(ln[i-1]+Math.hypot(poly[i][0]-poly[i-1][0],poly[i][1]-poly[i-1][1]));MA=[];for(let i=0;i<NP;i++){const d=ln[6]*i/NP;let j=1;while(ln[j]<d)j++;const k=(d-ln[j-1])/(ln[j]-ln[j-1]);MA.push([mix(poly[j-1][0],poly[j][0],k),mix(poly[j-1][1],poly[j][1],k)])}
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',B[0].join(' '));const L=p.getTotalLength();MB=[];for(let i=0;i<NP;i++){const q=p.getPointAtLength(L*i/NP);MB.push([q.x,q.y])}}
/** m 0..1 ; le bas fond d'abord, la pointe en dernier. Rendu dans le repère 200 d'Olos. */
function morphShape(m,size,t){const s=size/200,p=new Path2D(),pts=MA.map((a,i)=>{const h=(34-a[1])/68,k=io(seg(m,.42*h,.58+.42*h)),w=Math.sin(Math.PI*k)*2.2*Math.sin(i*.39+t*9);return[mix(100+a[0]*1.05/s,MB[i][0],k)+w*cl(m*8),mix(122+(a[1]*1.05-4)/s,MB[i][1],k)+w*.6]});
 const q=k=>pts[(k+NP)%NP];for(let i=0;i<NP;i++){const a=q(i),b=q(i+1),mm=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?p.quadraticCurveTo(a[0],a[1],mm[0],mm[1]):p.moveTo(mm[0],mm[1])}p.quadraticCurveTo(q(0)[0],q(0)[1],(q(0)[0]+q(1)[0])/2,(q(0)[1]+q(1)[1])/2);p.closePath();return p}

/* ---------- Cloche ---------- */
const DOME='M60 406 L60 264 C60 162 122 98 195 98 C268 98 330 162 330 264 L330 406';
const DL=new Path2D('M195 406 L60 406 L60 264 C60 162 122 98 195 98'),DR=new Path2D('M195 406 L330 406 L330 264 C330 162 268 98 195 98');
const RIBS=[[105,140],[150,170],[240,220],[285,250]].map(([a,b])=>new Path2D(`M${a} 406 L${a} ${Math.round(264-Math.abs(195-a)*.25)} C${a} 184 ${b} 114 195 98`));
