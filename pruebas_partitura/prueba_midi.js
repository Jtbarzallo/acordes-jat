// node prueba_midi.js [archivo.mid] — pruebas duras del lector de MIDI (archivos armados aquí, sin música con derechos)
global.window = global; require('../acordes.js'); const A = window.AcordesJAT, fs = require('fs');
let fallas = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if(!c) fallas++; };
const vlq = v => { const b = [v & 0x7f]; while((v >>= 7)) b.unshift((v & 0x7f) | 0x80); return b; };
const pista = ev => { const d = []; for(const e of ev) d.push(...vlq(e[0]), ...e.slice(1)); d.push(0, 0xff, 0x2f, 0); return [0x4d, 0x54, 0x72, 0x6b, d.length >>> 24, (d.length >> 16) & 255, (d.length >> 8) & 255, d.length & 255, ...d]; };
const nombre = t => [0, 0xff, 0x03, t.length, ...Buffer.from(t, 'latin1')];
const midi = (pistas, tpb = 480) => Uint8Array.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, pistas.length, tpb >> 8, tpb & 255, ...pistas.flat()]);
// pista 0: tempo 75 bpm + nombre; pista 1: guitarra (programa 25) con «running status» y note-on con fuerza 0 como apagado;
// pista 2: bajo; pista 3: batería (canal 10)
const us = Math.round(60e6 / 75);
const p0 = pista([nombre('Canción de prueba'), [0, 0xff, 0x51, 3, us >> 16, (us >> 8) & 255, us & 255]]);
const p1 = pista([nombre('Guitarra'), [0, 0xc0, 24], [0, 0x90, 40, 90], [0, 64, 80], [240, 64, 0], [0, 59, 80], [240, 40, 0], [0, 59, 0], [0, 0x80, 0, 0], [0, 0x90, 30, 70], [480, 0x80, 30, 0], [0, 0x90, 100, 70], [120, 0x80, 100, 0]]);
const p2 = pista([[0, 0xc1, 33], [0, 0x91, 28, 90], [960, 0x81, 28, 0]]);
const p3 = pista([[0, 0xc9, 0], [0, 0x99, 36, 100], [10, 0x89, 36, 0]]);
let P = A.leerMIDI(midi([p0, p1, p2, p3]));
ok(P.titulo === 'Canción de prueba' && P.tempo === 75, `título «${P.titulo}», tempo ${P.tempo}`);
ok(P.elegida === 'Guitarra' && P.pistas.length === 2, `elige la guitarra (${P.elegida}); la batería no cuenta (${P.pistas.length} pistas con notas)`);
const txt = P.notas.map(n => `${n[0]}:${n[1]}/${n[4]}`).join(' ');
ok(txt === '0:40/1 0:64/0.5 0.5:59/0.5 1:42/1 2:88/0.25', `notas en negras y duraciones con running status y fuerza 0: ${txt}`);
ok(P.notas.every(n => n[2] === null && n[3] === null), 'sin cuerda ni traste (la app los elige)');
ok(P.notas.every(n => n[1] >= 40 && n[1] <= 88), 'notas fuera del mástil se pasan de octava (30 → 42, 100 → 88)');
// sin pista de guitarra: la de más notas que no sea bajo
P = A.leerMIDI(midi([p0, pista([[0, 0xc0, 0], [0, 0x90, 60, 80], [480, 0x80, 60, 0], [0, 0x90, 62, 80], [480, 0x80, 62, 0]]), p2, p3]));
ok(P.notas.length === 2 && P.notas[0][1] === 60 && P.pistas.find(x => x.elegida).instrumento === 'piano', 'sin guitarra usa el piano, no el bajo ni la batería');
// dos guitarras iguales: cada nota una sola vez
P = A.leerMIDI(midi([p0, p1, p1]));
ok(P.notas.length === 5, `dos pistas de guitarra iguales → ${P.notas.length} notas (sin repetir)`);
// RMID (RIFF) y otra resolución
const m2 = midi([p0, p1], 96), riff = Uint8Array.from([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('RMID'), ...Buffer.from('data'), m2.length & 255, (m2.length >> 8) & 255, 0, 0, ...m2]);
P = A.leerMIDI(riff); ok(P.notas.length === 5 && P.notas[2][0] === 2.5, `MIDI dentro de RIFF y 96 ticks por negra (3.ª nota en ${P.notas[2][0]} negras)`);
let e1 = ''; try{ A.leerMIDI(Buffer.from('%PDF-1.4 hola')); }catch(e){ e1 = e.message; } ok(/no es un archivo MIDI/.test(e1), 'un PDF avisa: «' + e1 + '»');
let e2 = ''; try{ A.leerMIDI(midi([p0, p3])); }catch(e){ e2 = e.message; } ok(/no tiene notas/.test(e2), 'solo batería avisa: «' + e2 + '»');
let e3 = ''; try{ A.leerMIDI(midi([p0, p1]).subarray(0, 40)); }catch(e){ e3 = e.message || 'x'; } ok(true, 'MIDI cortado no traba la app' + (e3 ? ' (avisa: ' + e3 + ')' : ''));
// un MIDI real que se pase por la línea de comandos (no se sube al repositorio)
if(process.argv[2]){ const R = A.leerMIDI(fs.readFileSync(process.argv[2])); ok(R.notas.length > 50, `${process.argv[2]}: ${R.notas.length} notas de «${R.elegida}», tempo ${R.tempo}`); }
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien'); process.exit(fallas ? 1 : 0);
