// Feuillages pré-rendus (webp) : node scripts/jungle/render.cjs [nom…]. Demande Playwright et Pillow.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),{chromium}=require('playwright');
(async()=>{const only=process.argv.slice(2),d=__dirname,out=path.join(d,'../../assets/plants');fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
const js=['draw.js','comps.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8')).join('\n').replace('const W=390,H=844,Q=2','const W=390,H=844,Q=3');
await p.setContent('<canvas></canvas>');await p.addScriptTag({content:js+`
GV=glowSprite([[0,'rgba(150,120,255,.55)'],[.5,'rgba(110,80,230,.18)'],[1,'rgba(90,60,200,0)']]);GW=glowSprite([[0,'rgba(255,255,255,.95)'],[.35,'rgba(226,214,255,.4)'],[1,'rgba(200,180,255,0)']]);
window.names=Object.keys(COMPS);window.draw=n=>{const C=COMPS[n],[c,g]=mk(C.w,C.h,3);C.f(g);if(C.fade){g.globalCompositeOperation='destination-in';const l=g.createLinearGradient(0,C.h-C.fade,0,C.h);l.addColorStop(0,'#000');l.addColorStop(1,'transparent');g.fillStyle=l;g.fillRect(0,0,C.w,C.h)}return c.toDataURL('image/png').slice(22)};`});
for(const n of await p.evaluate(()=>names)){if(only.length&&!only.includes(n))continue;const t=path.join(require('os').tmpdir(),n+'.png');fs.writeFileSync(t,Buffer.from(await p.evaluate(n=>draw(n),n),'base64'));
const o=path.join(out,n+'.webp');execFileSync('python3',['-c','import sys;from PIL import Image;im=Image.open(sys.argv[1]);k=2/3 if im.size[0]>900 else 1;im=im.resize((round(im.size[0]*k),round(im.size[1]*k)),Image.LANCZOS);im.save(sys.argv[2],quality=84,method=6)',t,o]);console.log(n,Math.round(fs.statSync(o).size/1024)+' Ko')}
await b.close()})();
