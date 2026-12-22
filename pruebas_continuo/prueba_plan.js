// node prueba_plan.js — pruebas duras del plan de rasgueo (toda la canción), datos dañados y clasificación de archivos
const A = require('../acordes.js');
let fallas = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if(!c) fallas++; };
let sd = 5; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
// canción inventada: partes [[forma, compases, técnica]], con golpes que faltan, dirección equivocada y golpes de más
function cancion({bpm, partes, comp = 4, mal = 0, falta = 0, extra = 0, hueco, rubato = 0}){
  const golpes = [], TG = [], TR = [], seg = [], ver = []; let t = 1.3, nb = 0, sp = 60 / bpm;
  for(const [pat, bars, tipo] of partes){
    const P = A.PATRONES[pat], t0 = t;
    for(let b = 0; b < bars; b++){
      sp = 60 / bpm * (1 + rubato * Math.sin(nb / 5)); ver.push([t, pat, tipo || 'rasgueo']); seg.push([t, ['C', 'G', 'Am', 'F'][nb++ % 4]]);
      for(let k = 0; k < comp; k++) golpes.push(t + k * sp + (rn() - .5) * .02);
      if(tipo) for(let q = 0; q < 5; q++) TG.push([t + rn() * comp * sp, 'D']);
      else { for(let c = 0; c < comp; c += P.comp) for(const e of P.g){ if(rn() < falta) continue; const d = e[1] === 'U' ? 'U' : e[1] === 'M' ? 'X' : 'D'; TG.push([t + (e[0] + c) * sp + (rn() - .5) * .04, rn() < mal ? (d === 'U' ? 'D' : 'U') : d]); }
        if(rn() < extra) TG.push([t + rn() * comp * sp, rn() < .5 ? 'D' : 'U']); }
      t += comp * sp;
    }
    TR.push([t0, t, tipo || 'rasgueo']);
  }
  TG.sort((x, y) => x[0] - y[0]);
  return {a: {seg, golpes: hueco ? golpes.filter(x => x < hueco[0] || x > hueco[1]) : golpes, fase: 0, bpm, sug: 'balada'}, o: {pat: 'auto', dur: t + 6, golpes: TG, tramos: TR}, ver, fin: t};
}
const firma = P => P.g.map(e => e[0].toFixed(2) + (e[1] === 'U' ? 'U' : e[1] === 'M' ? 'M' : 'D')).join();
function huecoMax(p){ let m = p.E[0][0]; for(let i = 1; i < p.E.length; i++) m = Math.max(m, p.E[i][0] - p.E[i - 1][0]); return Math.max(m, p.dur - p.E[p.E.length - 1][0]) / p.per; }
function acierto(x, p){ let b = 0; for(const [t, pat] of x.ver){ const s = p.S.find(s => t + 0.3 >= s.t0 && t + 0.3 < s.t1); if(s && (s.k === pat || firma(s.P) === firma(A.PATRONES[pat]))) b++; } return b / x.ver.length; }

// 1) sin huecos y cambios bien detectados (limpio)
const limpias = [
  {bpm: 96, partes: [['balada', 16], ['rock', 16], ['sencillo', 12]]},
  {bpm: 120, partes: [['pop', 12], ['sencillo', 12], ['pop', 12], ['rock', 12]]},
  {bpm: 80, partes: [['reggaeton', 12], ['balada', 12]]},
  {bpm: 130, comp: 3, partes: [['vals', 30]]},
  {bpm: 70, partes: [['lento', 10], ['balada', 16]]}, {bpm: 88, partes: [['seisoch', 16], ['sencillo', 16]]}];
for(const c of limpias){ const x = cancion(c), p = A.planRasgueo(x.a, x.o), q = acierto(x, p);
  ok(q >= 0.95 && huecoMax(p) < 4.3 && p.S.length === c.partes.length, `${c.partes.map(z => z[0]).join(' → ')}: ${Math.round(q * 100)} % de compases, ${p.S.length} partes, hueco máximo ${huecoMax(p).toFixed(1)} golpes`); }
// 2) con errores como los reales: faltan golpes, dirección equivocada, golpes de más, velocidad que varía
{ const pats = ['balada', 'sencillo', 'rock', 'pop', 'reggaeton', 'shuffle', 'pop2']; let s = 0, n = 0, sobra = 0, hm = 0;
  for(let i = 0; i < 60; i++){ const partes = []; let u = ''; for(let k = 0; k < 4; k++){ let q; do q = pats[Math.floor(rn() * pats.length)]; while(q === u); u = q; partes.push([q, 10 + Math.floor(rn() * 8)]); }
    const x = cancion({bpm: 70 + rn() * 70, partes, falta: .12, mal: .08, extra: .4, rubato: .04}), p = A.planRasgueo(x.a, x.o); s += acierto(x, p); n++; sobra += Math.max(0, p.S.length - 4); hm = Math.max(hm, huecoMax(p)); }
  ok(s / n > 0.85, `60 canciones con errores: ${Math.round(s / n * 100)} % de compases con la forma correcta`);
  ok(sobra / n < 0.5, `cambios inventados: ${(sobra / n).toFixed(2)} por canción`); ok(hm < 4.3, `nunca queda vacío (hueco máximo ${hm.toFixed(1)} golpes)`); }
// 3) punteo / solo: misma base, sin cortarse
for(const tipo of ['punteo', 'arpegio', 'fingerstyle']){
  const x = cancion({bpm: 100, partes: [['rock', 12], ['rock', 10, tipo], ['rock', 12]], falta: .1}), p = A.planRasgueo(x.a, x.o), t0 = x.ver[12][0], t1 = x.ver[22][0];
  const n1 = p.E.filter(e => e[0] >= t0 - .01 && e[0] < t1 - .01).length, n0 = p.E.filter(e => e[0] >= x.ver[1][0] - .01 && e[0] < x.ver[11][0] - .01).length;
  ok(p.S.length === 1 && p.S[0].k === 'rock' && Math.abs(n1 - n0) <= 1, `${tipo}: sigue el rock igual (${n1} golpes en el solo, ${n0} fuera)`); }
{ const x = cancion({bpm: 100, partes: [['rock', 12], ['rock', 8, 'punteo'], ['sencillo', 12]]}), p = A.planRasgueo(x.a, x.o);
  ok(p.S.length === 2 && Math.abs(p.S[1].t0 - x.ver[20][0]) < 0.3, `el cambio después del solo entra justo al volver el rasgueo (${p.S[1] && p.S[1].t0.toFixed(1)} s; real ${x.ver[20][0].toFixed(1)})`); }
// 4) datos incompletos: golpes con hueco, sin golpes, sin acorde a mitad, sin técnica, un solo acorde
{ const x = cancion({bpm: 90, partes: [['balada', 30]], hueco: [20, 31]}), p = A.planRasgueo(x.a, x.o); ok(huecoMax(p) < 1.6, `golpes con un hueco de 11 s: se rellena (hueco ${huecoMax(p).toFixed(2)})`); ok(p.S.length === 1 && p.S[0].k === 'balada', 'y no inventa un cambio'); }
{ const x = cancion({bpm: 90, partes: [['balada', 20]]}); delete x.a.golpes; delete x.a.fase; const p = A.planRasgueo(x.a, {pat: 'auto', dur: 80, bpm: 90}); ok(huecoMax(p) < 1.7 && p.E[0][0] < 1, `sin golpes medidos ni técnica: suena igual de 0 a ${p.E[p.E.length - 1][0].toFixed(0)} s`); }
{ const x = cancion({bpm: 90, partes: [['rock', 20]]}); for(let i = 5; i < 12; i++) x.a.seg[i][1] = 'N'; x.a.seg[0][1] = 'N'; const p = A.planRasgueo(x.a, x.o); ok(huecoMax(p) < 1.1 && p.E.every(e => x.a.seg[e[4]][1] !== 'N'), 'partes «sin acorde»: se mantiene el acorde anterior, no se calla'); }
ok(A.planRasgueo({seg: [[0, 'N']]}, {pat: 'auto', dur: 60}) === null, 'canción sin ningún acorde: no falla (null)');
{ const p = A.planRasgueo({seg: [[0, "C"], [22, "G"]], bpm: 60}, {pat: 'lento', dur: 40, bpm: 60}); ok(p.E.some(e => Math.abs(e[0] - 22) < .15), 'un acorde nuevo siempre se marca aunque la forma sea lenta'); }
for(const k of Object.keys(A.PATRONES)){ const x = cancion({bpm: 100, partes: [['balada', 16]]}); x.o.pat = k; const p = A.planRasgueo(x.a, x.o); if((!A.PATRONES[k].giro && huecoMax(p) > 4.3) || p.E.some((e, i) => i && e[0] < p.E[i - 1][0])) ok(false, 'forma ' + k + ' con hueco o desorden'); }
ok(true, `las ${Object.keys(A.PATRONES).length} formas cubren toda la canción`);
{ const x = cancion({bpm: 110, partes: [['balada', 20]]}); x.o.pat = 'cancion'; const p = A.planRasgueo(x.a, x.o), en = p.E.filter(e => x.o.golpes.some(g => Math.abs(g[0] - e[0]) < .001)).length; ok(en > p.E.length * .85, `⭐ igual que la canción: ${en} de ${p.E.length} golpes son los escuchados`); }
{ const x = cancion({bpm: 80, partes: [['balada', 20, 'fingerstyle']]}), p = A.planRasgueo(x.a, x.o); ok(p.dedos && p.S.length === 1, 'canción entera de dedos: su base es el fingerstyle'); }
{ const x = cancion({bpm: 120, partes: Array.from({length: 12}, (_, i) => [['rock', 'balada'][i % 2], 25])}), t0 = performance.now(); const p = A.planRasgueo(x.a, x.o); const ms = performance.now() - t0; ok(ms < 60, `300 compases en ${ms.toFixed(0)} ms (una sola vez por canción)`); }
// 5) datos dañados
const buena = () => ({seg: [[0, 'C'], [2, 'G'], [4, 'Am']], golpes: Array.from({length: 20}, (_, i) => i * .5), bpm: 120, tono: 'C', dur: 12});
ok(A.sanearAcordes(null) === null && A.sanearAcordes(undefined) === null && A.sanearAcordes('x') === null && A.sanearAcordes({}) === null && A.sanearAcordes({seg: null}) === null && A.sanearAcordes({seg: []}) === null, 'null, vacío o sin acordes → se vuelve a sacar');
{ const b = buena(), s = b.seg; ok(A.sanearAcordes(b) === b && b.seg === s && b.golpes.length === 20, 'un análisis bueno no se toca'); }
{ const b = buena(); b.seg.push(null, [NaN, 'C'], [1, 'H#'], [6, 'F']); b.golpes = [null, 3, 'x']; b.tecnica = {tramos: null}; b.rasgueoIA = {}; b.pasajes = {}; b.bpm = 0; b.tr = 'z'; b.partitura = {notas: [null]}; const r = A.sanearAcordes(b);
  ok(r && r.seg.length === 4 && !r.golpes && !r.tecnica && !r.rasgueoIA && !r.pasajes && !r.bpm && r.tr === undefined && !r.partitura, 'análisis a medias: queda lo bueno, se quita lo dañado'); ok(A.planRasgueo(r, {pat: 'auto', dur: 20}).E.length > 10, 'y aun así rasguea'); }
// 6) clasificación
const T = [['Shape of My Heart.mid', '', 'midi'], ['x/Marriage.MIDI', '', 'midi'], ['Guitarra 0a1b2c3d - Lamento Boliviano.m4a', '', 'pista'], ['Voz 0a1b2c3d - De Música Ligera.m4a', 'X', 'pista'], ['Guitarra Lamento.mp3', '', 'pista'], ['Voz_cancion.wav', '', 'pista'],
  ['Punteo 0a1b2c3d - Hola.m4a', '', 'pista'], ['ejemplo_rasgueo_guitarra_limpia.wav', '', 'muestra'], ['ejemplo_rasgueo_guitarra_limpia (2).wav', '', 'muestra'], ['Download/ReproductorJAT/Voces/algo.m4a', '', 'pista'],
  ['Guitarra Mía.mp3', 'José Feliciano', 'cancion'], ['Lamento Boliviano.mp3', '', 'cancion'], ['Guitarras al viento.mp3', '', 'cancion'], ['Vozarrón.mp3', '', 'cancion'], ['Música/Voces/Coro.mp3', 'Coro', 'cancion']];
const mal = T.filter(([n, a, t]) => A.tipoArchivo(n, a) !== t); ok(!mal.length, `${T.length} nombres bien clasificados ${JSON.stringify(mal)}`);
ok(A.nombreBase('Hotel California (1).mp3') === A.nombreBase('Hotel California.mp3') && A.nombreBase('Tema (2) (1).mp3') === 'tema' && A.nombreBase('1979.mp3') === '1979' && A.nombreBase('Tema (Live).mp3') !== 'tema', 'repetidas (1)/(2) se reconocen sin confundir otras versiones');
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien'); process.exit(fallas ? 1 : 0);
