// node prueba_midi_alinear.js archivo.mid — junta el MIDI con grabaciones sintéticas (otro tempo, rubato, intro, notas que faltan, ruido)
global.window = global; require('../acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const P = A.leerMIDI(fs.readFileSync(process.argv[2])).notas;
let seed=7; const r=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
for(const [bpm, rub, intro, falta] of [[86,0,2,0.05],[80,0.15,5,0.1],[92,0.25,0.5,0.15],[70,0.1,3,0.08]]){
  // mapa negras→seg con rubato suave
  const nb=Math.ceil(P[P.length-1][0])+2, seg=[intro]; for(let i=1;i<=nb;i++) seg[i]=seg[i-1]+60/bpm*(1+rub*Math.sin(i/7)+rub*0.3*(r()-0.5));
  const ver=b=>{const i=Math.min(nb-1,Math.floor(b)); return seg[i]+(seg[i+1]-seg[i])*(b-i);};
  const oid=[]; for(let i=0;i<intro;i+=0.3) oid.push([i,50+Math.floor(r()*20)]);
  for(const n of P){ if(r()<falta) continue; oid.push([ver(n[0])+(r()-0.5)*0.03, r()<0.1? n[1]+12:n[1]]); if(r()<0.05) oid.push([ver(n[0])+0.1, 45+Math.floor(r()*30)]); }
  oid.sort((a,b)=>a[0]-b[0]);
  const t0=Date.now(), al=A.alinearPartitura(P,oid), ms=Date.now()-t0;
  const at=new Set(P.map(n=>n[0])).size, junto=al?Math.round(al.anclas.length/at*100):0;
  const err=P.map(n=>Math.abs(A.negrasASeg(al.anclas,n[0])-ver(n[0]))*1000).sort((a,b)=>a-b);
  console.log(`bpm ${bpm} rubato ${rub} intro ${intro}s faltan ${falta*100}% → junto ${junto}%  mediana ${err[err.length>>1].toFixed(0)} ms  <80ms ${(err.filter(e=>e<80).length/err.length*100).toFixed(0)}%  ${ms} ms`);
}
