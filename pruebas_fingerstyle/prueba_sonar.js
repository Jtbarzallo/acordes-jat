// Prueba dura del programador de notas (arpegio/punteo que suenan): node prueba_sonar.js
global.window = global; require('../acordes.js'); const A = window.AcordesJAT;
let fallas = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if(!c) fallas++; };
function simular(L, TR, golpes, vel, salto){
  // como acProgramar: cada 40 ms (con saltos de reloj), mira 0,3 s adelante
  const sonadas = [], rasg = []; let ult = null;
  for(let t = 0; t < 60; t += 0.04 + (salto ? (Math.random() < 0.05 ? 0.2 : 0) : 0)){
    const hasta = t + 0.3 * vel;
    if(ult == null || t < ult - 0.5 || t > ult + 1) ult = t;
    for(const n of A.notasParaSonar(L, TR, ult, hasta)) sonadas.push(n);
    for(const ev of golpes) if(ev > ult && ev <= hasta && !A.enTramoNotas(TR, ev, 0)) rasg.push(ev);
    ult = hasta;
  }
  return {sonadas, rasg};
}
// canción inventada: 0-20 rasgueo, 20-40 punteo, 40-50 arpegio, 50-60 rasgueo
const TR = [[0, 20, 'rasgueo'], [20, 40, 'punteo'], [40, 50, 'arpegio'], [50, 60, 'rasgueo']];
const L = []; for(let t = 0.13; t < 60; t += 0.37) L.push([+t.toFixed(3), 52 + Math.floor(t * 7) % 20]);
const golpes = []; for(let t = 0; t < 60; t += 0.25) golpes.push(t);
const esperadas = L.filter(n => A.enTramoNotas(TR, n[0]));
for(const [vel, salto] of [[1, false], [0.5, false], [1, true], [0.4, true]]){
  const {sonadas, rasg} = simular(L, TR, golpes, vel, salto);
  const unicas = new Set(sonadas.map(n => n[0]));
  ok(sonadas.length === esperadas.length && unicas.size === sonadas.length, `vel ${vel * 100} %${salto ? ' con saltos de reloj' : ''}: ${sonadas.length}/${esperadas.length} notas, sin repetidas`);
  ok(!rasg.some(ev => ev > 20 && ev < 50), `vel ${vel * 100} %${salto ? ' con saltos' : ''}: no rasguea dentro del punteo/arpegio (${rasg.length} rasgueos fuera)`);
  ok(!sonadas.some(n => n[0] < 19.8 || n[0] > 50.2), `vel ${vel * 100} %: no suenan notas en las partes de rasgueo`);
}
// casos límite
ok(A.notasParaSonar([], TR, 0, 10).length === 0, 'sin notas: no falla');
ok(A.notasParaSonar(L, [], 0, 60).length === 0, 'sin tramos de punteo: no suena nada extra');
ok(A.notasParaSonar(L, TR, 25, 25).length === 0, 'ventana vacía: nada');
// la nota suena en la cuerda que marca el dibujo, también con transportar y cejilla
const l1 = A.lugarNota(64, 'C', 0, 0), l2 = A.lugarNota(64, A.transportar('C', 0), 2, 2);
ok(l1 && A.CUERDAS[l1.c] + l1.traste === 64, `Mi4 sobre Do: cuerda ${6 - l1.c}, traste ${l1.traste}, suena la misma nota`);
ok(l2 && A.CUERDAS[l2.c] + l2.traste + 2 === 66, `transportar +2 y cejilla 2: suena 2 semitonos arriba (cuerda ${6 - l2.c}, traste ${l2.traste})`);
// rendimiento: 5000 notas, 1500 llamadas
const LL = []; for(let i = 0; i < 5000; i++) LL.push([i * 0.05, 60]);
const t0 = Date.now(); for(let k = 0; k < 1500; k++) A.notasParaSonar(LL, TR, k * 0.04, k * 0.04 + 0.3);
ok(Date.now() - t0 < 200, `rápido: 1500 llamadas en ${Date.now() - t0} ms`);
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien');
process.exit(fallas ? 1 : 0);
