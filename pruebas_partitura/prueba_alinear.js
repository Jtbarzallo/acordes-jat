// node prueba_alinear.js <carpeta con rom_*.on> — junta la partitura con la grabación y mide el error en milisegundos
global.window = global; require('../acordes.js'); const A = window.AcordesJAT, fs = require('fs'), path = require('path');
const {DOMParser} = require(process.env.XMLDOM || '/tmp/node_modules/@xmldom/xmldom');
const dir = process.argv[2] || '.';
const P = A.leerMusicXML(new DOMParser().parseFromString(fs.readFileSync(__dirname + '/romanza_tab.musicxml', 'utf8'), 'text/xml')).notas;
let fallas = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if(!c) fallas++; };
for(const v of fs.readdirSync(dir).filter(f => /^rom_.*\.on$/.test(f)).map(f => f.slice(0, -3))){
  const b = fs.readFileSync(path.join(dir, v + '.on')), on = new Uint8Array(b.buffer, b.byteOffset, b.length), nT = +fs.readFileSync(path.join(dir, v + '.nT'), 'utf8');
  const {seg} = JSON.parse(fs.readFileSync(path.join(dir, v + '.ver.json'), 'utf8'));
  const verdad = bt => { const x = bt * 10, i = Math.min(seg.length - 2, Math.floor(x)); return seg[i] + (seg[i + 1] - seg[i]) * (x - i); };
  const oidas = A.ataquesNotas(on, nT);
  const t0 = Date.now(), r = A.alinearPartitura(P, oidas), ms = Date.now() - t0;
  if(!r){ ok(false, `${v}: no se pudo juntar (${oidas.length} notas oídas)`); continue; }
  const err = P.filter(n => n[0] < 45).map(n => Math.abs(A.negrasASeg(r.anclas, n[0]) - verdad(n[0])) * 1000).sort((x, y) => x - y);
  const med = err[err.length >> 1], p90 = err[Math.floor(err.length * 0.9)], bien = err.filter(e => e < 80).length / err.length;
  ok(med < 50 && bien >= 0.9, `${v}: ${oidas.length} notas oídas, ${r.anclas.length} anclas · error mediano ${med.toFixed(0)} ms, 90 % bajo ${p90.toFixed(0)} ms · ${(bien * 100).toFixed(0)} % a tiempo (<80 ms) · ${ms} ms de cálculo`);
}
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien'); process.exit(fallas ? 1 : 0);
