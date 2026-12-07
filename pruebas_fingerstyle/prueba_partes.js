// Prueba dura de «practicar por partes» y «repetir un pedazo»: node prueba_partes.js
global.window = global; require('../acordes.js'); const A = window.AcordesJAT;
let fallas = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if(!c) fallas++; };
// partes: cada nota cae en una sola parte, y bajo + melodía = todas
let todas = 0, b = 0, m = 0, dos = 0;
for(const dib of ['C', 'G', 'Am', 'F', 'Em', 'D', null]) for(let n = 40; n <= 84; n++) for(const cej of [0, 2]){
  const l = A.lugarNota(n, dib, cej, 0), s = n + 0; todas++;
  const sb = A.sonaParte('bajo', l, s), sm = A.sonaParte('melodia', l, s), sd = A.sonaParte('dos', l, s);
  if(sb) b++; if(sm) m++; if(sd) dos++;
  if(sb === sm) { ok(false, `nota ${n} sobre ${dib}: está en las dos partes o en ninguna`); }
}
ok(b + m === todas && dos === todas, `cada nota en una sola parte: ${b} del bajo + ${m} de la melodía = ${todas}`);
ok(A.parteDeNota(A.lugarNota(43, 'G', 0, 0), 43) === 'bajo', 'Sol grave (cuerda 6) = bajo del pulgar');
ok(A.parteDeNota(A.lugarNota(64, 'C', 0, 0), 64) === 'melodia', 'Mi agudo (cuerda 1) = melodía');
ok(A.parteDeNota(null, 45) === 'bajo' && A.parteDeNota(null, 70) === 'melodia', 'sin lugar en el mástil: decide por lo grave o agudo');
ok(A.sonaParte(undefined, null, 70) && A.sonaParte('dos', null, 40), 'sin elegir (canciones viejas) suenan las dos');
// repetir
const [a1, z1] = A.pedazoRepetir(30, 90, 4, 200);
ok(Math.abs(a1 - 29.85) < 1e-6 && Math.abs(z1 - a1 - 4 * 4 * 60 / 90) < 1e-6, `4 compases a 90 golpes: ${a1.toFixed(2)} → ${z1.toFixed(2)} s (${(z1 - a1).toFixed(1)} s)`);
const [a2, z2] = A.pedazoRepetir(195, 90, 4, 200);
ok(z2 === 200 && z2 - a2 > 10.6, `cerca del final no se pasa de la canción: ${a2.toFixed(1)} → ${z2}`);
const [a3, z3] = A.pedazoRepetir(0.05, 0, 2, 0);
ok(a3 === 0 && z3 > 0, 'al inicio y sin golpes medidos: usa 90 golpes por minuto');
ok(A.pedazoRepetir(10, 1000, 2)[1] - 9.85 >= 2 * 4 * 60 / 220 - 1e-9, 'golpes absurdos se limitan (40–220)');
// simulación del bucle: tiempo que avanza, vuelve al inicio cada vez
let t = a1, vueltas = 0; const rep = [a1, z1];
for(let k = 0; k < 4000; k++){ t += 0.016 * 0.75; if(t >= rep[1] || t < rep[0] - 1){ t = rep[0]; vueltas++; } if(t < rep[0] || t > rep[1]) { ok(false, 'se salió del pedazo'); break; } }
ok(vueltas >= 3, `el pedazo se repite (${vueltas} vueltas en 64 s al 75 %)`);
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien'); process.exit(fallas ? 1 : 0);
