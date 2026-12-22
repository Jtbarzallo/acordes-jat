// examen: node ex.js acordes.js [l|m] [v]
const A=require(require('path').resolve(process.argv[2])),fs=require('fs'),D='/tmp/klang/dataset/klangio-gst-mm-2025/',W='/tmp/w/ex/';
const F=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const f1=(G,E,dir,tol=.08)=>{const u=new Set();let k=0;for(const g of G){let m=-1,md=tol;E.forEach((e,i)=>{const d=Math.abs(e[0]-g[0]);if(!u.has(i)&&d<md&&(!dir||e[1]===g[1])){md=d;m=i;}});if(m>=0){u.add(m);k++;}}return 2*k/((G.length+E.length)||1);};
(async()=>{for(const modo of (process.argv[3]||'lm')){const R=[];for(const f of fs.readdirSync(W).filter(f=>f.endsWith(modo+'.bin'))){const q=f.slice(0,4),b=W+q+modo,jf=b+'.json';let J;
const d=new Float32Array(F(b+'.f32')),dur=d.length/11025;
if(fs.existsSync(jf))J=JSON.parse(fs.readFileSync(jf));else{const g=await A.analizarGolpes(d,11025),r=await A.analizar(d,11025);const a={seg:r.seg};if(g){Object.assign(a,{bpm:g.bpm,golpes:g.golpes},A.compas(g,r.seg));delete a._on;delete a._fps;}J=a;fs.writeFileSync(jf,JSON.stringify(a));}
const on=new Uint8Array(F(b+'.on'),4),H=A.golpesIA(F(b+'.bin')),T=A.tecnicas(on,on.length/88,J.seg),TR=(A.tramosReales||A.tramosConIA)(T.tramos,H),G=fs.readFileSync(D+'recording_'+q+'.strums','utf8').trim().split('\n').map(l=>l.split('\t')).map(x=>[+x[0],x[1]]).filter(x=>x[0]<dur);
if(H.length<1||J.seg.every(s=>s[1]==='N')){continue;}
const p=A.planRasgueo(J,{pat:'auto',dur,bpm:J.bpm,golpes:H,tramos:TR,notas:A.notasTocadas?A.notasTocadas(on,on.length/88):[]});const E=p.E.map(e=>[e[0],e[1]==='U'?'U':e[1]==='M'?'X':'D']);
const c=H.map(h=>h[3]).sort((x,y)=>x-y);R.push([q,f1(G,H),f1(G,H,1),f1(G,E),f1(G,E,1),E.length/G.length,c[c.length>>1],J.bpm||0]);}
if(process.argv[4])R.forEach(r=>console.log(modo,r[0],r.slice(1).map(v=>(+v).toFixed(2)).join('  ')));
const n=R.length,me=i=>R.reduce((s,r)=>s+r[i],0)/n;console.log(modo,n,'IA momento',me(1).toFixed(3),'dir',me(2).toFixed(3),'| LO QUE SUENA momento',me(3).toFixed(3),'dir',me(4).toFixed(3),'| golpes tocados/reales media',me(5).toFixed(2),'≥1,4×:',R.filter(r=>r[5]>=1.4).length);}})()
