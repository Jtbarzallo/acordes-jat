// Corre las reglas de la app sobre los ataques de Basic Pitch: node analiza.js on.bin nT seg.json
global.window = global; require('/home/claude/acordes-jat/acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const [,, fon, nT, fseg] = process.argv; const b = fs.readFileSync(fon); const on = new Uint8Array(b.buffer, b.byteOffset, b.length);
const seg = JSON.parse(fs.readFileSync(fseg, 'utf8'));
const L = A.lineaNotas(on, +nT), P = A.pasajes(on, +nT, seg), T = A.tecnicas(on, +nT, seg);
console.log(JSON.stringify({notas: L.notas, rasgueos: L.rasgueos, pasajes: P.map(p => ({t0: p.t0, t1: p.t1, tipo: p.tipo, notas: p.notas})), tramos: T.tramos}));
