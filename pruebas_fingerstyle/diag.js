global.window = global; require('../acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const b = fs.readFileSync('on.bin'), on = new Uint8Array(b.buffer, b.byteOffset, b.length), nT = +fs.readFileSync('nT', 'utf8');
const T = A.tecnicas(on, nT, []); const ib = fs.readFileSync('ia.bin'); const g = A.golpesIA(ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.length));
const TR = A.tramosConIA(T.tramos, g);
const resumen = tr => { const s = {}; for(const [a, b, k] of tr) s[k] = (s[k] || 0) + (b - a); return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.round(v) + ' s'])); };
console.log('Solo reglas de notas:', JSON.stringify(resumen(T.tramos)));
console.log('Después de la IA:    ', JSON.stringify(resumen(TR)));
const conf = g.map(x => x[3]).sort((a, b) => a - b); console.log('golpes IA', g.length, 'seguridad mediana', conf[conf.length >> 1]);
console.log('tramos reglas:', T.tramos.map(([a, b, k]) => `${a.toFixed(0)}-${b.toFixed(0)} ${k}`).join(' | '));
