const A=require('/home/claude/acordes-jat/acordes.js'),V=require('/tmp/w/viejo.js'),fs=require('fs'),W='/tmp/w/ex2/';const F=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
function me(G,E,tol,p){const u=new Set();let k=0;for(const g of G)for(let i=0;i<E.length;i++)if(!u.has(i)&&(!p||E[i][1]===g[1])&&Math.abs(E[i][0]-g[0])<tol){u.add(i);k++;break;}return 2*k/(G.length+E.length);}
const at=L=>{const r=[];for(const n of L)if(!r.length||n[0]-r[r.length-1][0]>.045)r.push(n);return r;};
const D=[];for(const M of 'lm')for(const f of fs.readdirSync(W).filter(f=>f.endsWith('.json'))){const q=f.slice(0,-5);D.push([M,q,JSON.parse(fs.readFileSync(W+f)),new Uint8Array(F(W+q+M+'.on'),4),A.golpesIA(F(W+q+M+'.bin'))]);}
const run=(n,fn)=>{const o={l:[0,0],m:[0,0]};for(const d of D){const E=fn(d);o[d[0]][0]+=me(d[2],E,.05,1)/6;o[d[0]][1]+=me(at(d[2]),at(E),.04,0)/6;}console.log(n.padEnd(26),'sola nota',o.l[0].toFixed(3),'ritmo',o.l[1].toFixed(3),'| en canción nota',o.m[0].toFixed(3),'ritmo',o.m[1].toFixed(3));};
run('antes',([M,q,G,on])=>{const nT=on.length/88,L=[];V.pasajes(on,nT,[]).forEach(p=>p.notas.forEach(n=>L.push(n)));L.sort((a,b)=>a[0]-b[0]);return V.notasParaSonar(L,V.tecnicas(on,nT,[]).tramos,-1,1e9)});
run('nuevo sin IA',([M,q,G,on])=>A.notasTocadas(on,on.length/88));
for(const seg of [.4,.45])for(const su of [30,45,60,80])run('con IA '+seg+' '+su,([M,q,G,on,H])=>A.notasTocadas(on,on.length/88,H,0,0,0,seg,su));
