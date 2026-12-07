// node eval.js [ruta acordes.js]
global.window = global; require(process.argv[2] || '../acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const casos = [...require('./lista.json'), 'sting_g'];
const ESP = {rasgueo: ['rasgueo'], travis: ['fingerstyle'], finger: ['fingerstyle'], pima: ['arpegio', 'fingerstyle'], melodia: ['punteo'], sting: ['fingerstyle', 'arpegio']};
let tot = 0, ok = 0; const por = {};
for(const c of casos){
  const b = fs.readFileSync(c + '.on'), on = new Uint8Array(b.buffer, b.byteOffset, b.length), nT = +fs.readFileSync(c + '.nT', 'utf8');
  const ib = fs.readFileSync(c + '.ia'), g = A.golpesIA(ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.length));
  const TR = A.tramosConIA(A.tecnicas(on, nT, []).tramos, g);
  const s = {}; let dur = 0; for(const [a, z, k] of TR){ s[k] = (s[k] || 0) + z - a; dur += z - a; }
  const esp = ESP[c.split('_')[0]], bien = esp.reduce((x, k) => x + (s[k] || 0), 0) / Math.max(dur, 1e-9);
  tot += 1; ok += bien; (por[c.split('_')[0]] = por[c.split('_')[0]] || []).push(bien);
  console.log(c.padEnd(12), (bien * 100).toFixed(0).padStart(3) + ' % bien  ', Object.entries(s).map(([k, v]) => `${k} ${Math.round(v / dur * 100)}%`).join(' · '));
}
console.log('\nPROMEDIO', (ok / tot * 100).toFixed(1) + ' %', Object.entries(por).map(([k, v]) => `${k} ${(v.reduce((a, b) => a + b) / v.length * 100).toFixed(0)}%`).join(' | '));
