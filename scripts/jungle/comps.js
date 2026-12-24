/* Compositions pré-rendues. f(g) dessine dans le repère w x h ; fade = fondu bas en unités. */
const P=(g,k,L,t,x,y,a,o={})=>put(g,leaf(k,L,t,{ang:a,seed:o.seed||1,bend:o.bend,wd:o.wd,blur:o.blur,rim:o.rim,lx:o.lx??0,ly:o.ly??-1,flip:o.flip}),x,y,a,1,!!o.flip,o.al??1);
const light=(g,x,y,r,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(92,66,190,${a})`);q.addColorStop(.5,`rgba(58,44,128,${a*.45})`);q.addColorStop(1,'rgba(20,16,48,0)');g.fillStyle=q;g.fillRect(0,0,390,560)};
const flies=(g,L)=>L.forEach(([x,y,r])=>{glow(g,GV,x,y,r*5,.5);glow(g,GW,x,y,r*2.4,1)});
/* Rideau du fond : silhouettes floues, à peine visibles */
const far=(g,s)=>{const R=rng(s);for(let i=0;i<9;i++){const L=90+R()*90,x=R()*390,up=R()<.45;P(g,R()<.5?'f':'m',L,'far',x,up?-10:300+R()*120,up?60+R()*60:-120+R()*60,{seed:s+i,blur:3,rim:0,al:.75})}};
const COMPS={
 // Fonds de page : largeur 390, ancrés en haut de l'écran
 'fond-canopee':{w:390,h:520,fade:300,f:g=>{light(g,195,150,260,.42);far(g,3);
  P(g,'f',190,'deep',-14,120,18,{seed:2,al:.9});P(g,'m',150,'deep',-30,4,38,{seed:3});P(g,'m',118,'deep',60,-34,72,{seed:8,al:.95});
  P(g,'m',160,'deep',420,-8,140,{seed:5,flip:true});P(g,'f',150,'deep',404,96,158,{seed:6,flip:true,al:.85});flies(g,[[42,250,1.1],[352,214,1.3]])}},
 'fond-fougeres':{w:390,h:520,fade:300,f:g=>{light(g,250,130,250,.40);far(g,11);
  P(g,'f',240,'deep',410,-6,128,{seed:4,flip:true,bend:.8});P(g,'f',190,'deep',404,130,168,{seed:9,flip:true,al:.85});P(g,'f',170,'deep',330,-26,104,{seed:12,flip:true,al:.9});
  P(g,'b',150,'deep',-22,10,46,{seed:2,wd:.2});P(g,'b',120,'deep',-20,96,24,{seed:3,wd:.18,al:.9});flies(g,[[86,206,1.2],[300,300,1]])}},
 'fond-lianes':{w:390,h:520,fade:300,f:g=>{light(g,130,140,250,.40);far(g,23);
  g.lineCap='round';for(const[x,l,s,b]of[[18,230,1,14],[44,150,5,-10],[352,300,9,-16],[378,190,13,8],[318,110,17,6]]){const R=rng(s);g.strokeStyle='#143029';g.lineWidth=1.6;g.beginPath();g.moveTo(x,-10);g.quadraticCurveTo(x+b,l*.5,x+b*.4,l);g.stroke();
   for(let y=14;y<l;y+=17){const u=y/l,i=1-u,X=i*i*x+2*i*u*(x+b)+u*u*(x+b*.4),q=R()<.5;P(g,'b',mix(34,17,u)*(.9+R()*.2),'deep',X,y,q?mix(28,60,R()):mix(152,120,R()),{seed:3,wd:.3,flip:!q})}}
  P(g,'m',120,'deep',-26,-14,48,{seed:7});flies(g,[[206,232,1],[70,300,1.2]])}},
 'fond-palmes':{w:390,h:520,fade:300,f:g=>{light(g,195,120,250,.40);far(g,31);
  for(const[a,L,s]of[[28,200,1],[52,170,2],[78,130,3]])P(g,'b',L,'deep',-26,-20,a,{seed:s,wd:.17});
  P(g,'m',170,'deep',424,20,152,{seed:4,flip:true});P(g,'m',120,'deep',372,-34,112,{seed:6,flip:true,al:.95});flies(g,[[330,262,1.2],[60,226,1]])}},
 // Avant-plan, bas de page à droite, à côté d'Olos
 'pied-droite':{w:250,h:230,f:g=>{P(g,'f',190,'deep',262,214,-150,{seed:3,flip:false,al:.9});P(g,'m',130,'in',268,190,-142,{seed:4,al:.75});P(g,'f',150,'in',250,238,-118,{seed:7,al:.8});P(g,'b',110,'in',244,240,-160,{seed:2,al:.8})}},
 // Touffes éclairées, base au ras de l'image
 'touffe-a':{w:150,h:130,f:g=>{P(g,'f',104,'in',78,130,-66,{seed:2,bend:.5});P(g,'f',92,'in',70,130,-116,{seed:5,bend:-.5});P(g,'m',62,'in',72,126,-128,{seed:3});P(g,'m',54,'in',82,128,-48,{seed:6});P(g,'b',50,'in',76,130,-84,{seed:4,wd:.24})}},
 'touffe-b':{w:150,h:130,f:g=>{P(g,'b',108,'in',72,130,-98,{seed:2,wd:.15});P(g,'b',92,'in',76,130,-66,{seed:3,wd:.16});P(g,'b',80,'in',70,130,-128,{seed:5,wd:.16});P(g,'f',68,'in',80,130,-42,{seed:8,bend:.5});P(g,'f',64,'in',68,130,-140,{seed:9,bend:-.5});P(g,'m',46,'in',74,128,-86,{seed:4})}},
 'touffe-c':{w:150,h:130,f:g=>{P(g,'m',86,'in',72,130,-104,{seed:2});P(g,'m',70,'in',78,130,-58,{seed:7});P(g,'m',56,'in',68,130,-148,{seed:5});P(g,'f',66,'in',82,130,-34,{seed:3,bend:.4});P(g,'b',58,'in',74,130,-82,{seed:2,wd:.2})}},
 // Remplace la fougère unique (même rapport 62 x 110)
 'fougere':{w:62,h:110,f:g=>{P(g,'f',88,'in',30,110,-88,{seed:2,bend:.2});P(g,'f',52,'in',32,110,-62,{seed:4,bend:.3});P(g,'f',50,'in',29,110,-116,{seed:6,bend:-.3})}},
};
