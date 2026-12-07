global.window = global; require('/home/claude/acordes-jat/acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const casos = JSON.parse(fs.readFileSync('casos.json')); const ac = (seg, t) => { let a = 'N'; for(const [t0, n] of seg) if(t0 <= t + 0.05) a = n; return a; };
for(const tipo of ['arpegio', 'punteo']){
  let ok = 0, n = 0, dentro = 0, forma = 0;
  for(const c of casos.filter(c => c.tipo === tipo)) for(const [t, m, cu] of c.ev){ const L = A.lugarNota(m, ac(c.seg, t), 0, 0); n++; if(L && L.c === cu) ok++; if(L && L.dentro) dentro++; if(L && L.enForma) forma++; }
  console.log(`${tipo}: cuerda correcta ${(ok / n).toFixed(3)} · se ve dentro del dibujo ${(dentro / n).toFixed(3)} · es nota del acorde ${(forma / n).toFixed(3)} (${n} notas)`);
}
// transportar +2 y cejilla 2: la forma dibujada cambia y la nota debe seguir cayendo en la misma cuerda de la forma
let ok = 0, n = 0;
for(const c of casos.filter(c => c.tipo === 'arpegio')) for(const [t, m, cu] of c.ev){
  const raw = ac(c.seg, t), dib = A.transportar(raw, 2 - 2); const L = A.lugarNota(m, dib, 2, 2); n++; if(L && L.c === cu && L.enForma) ok++; }
console.log(`arpegio con transportar +2 y cejilla 2: cuerda correcta ${(ok / n).toFixed(3)}`);
// paridad de la regla con Python
const D = JSON.parse(fs.readFileSync('clasif_datos.json')); let ig = 0;
const py = JSON.parse(fs.readFileSync('/tmp/py_reclas.json'));
D.forEach((d, i) => { const js = A.tramosConIA(d.tramos, d.ia.map(([t, v]) => [t, 'D', 0, Math.round(v * 100) / 100])); if(JSON.stringify(js.map(x => x[2])) === JSON.stringify(py[i])) ig++; });
console.log(`regla rasgueo/arpegio: JS igual a Python en ${ig}/${D.length} grabaciones`);
