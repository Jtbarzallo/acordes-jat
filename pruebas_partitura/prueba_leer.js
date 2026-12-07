// node prueba_leer.js — lee la Romanza (tablatura) y revisa notas, cuerdas y trastes
global.window = global; require('../acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const {DOMParser} = require(process.env.XMLDOM || '/tmp/node_modules/@xmldom/xmldom');
let fallas = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if(!c) fallas++; };
const doc = new DOMParser().parseFromString(fs.readFileSync(__dirname + '/romanza_tab.musicxml', 'utf8'), 'text/xml');
const P = A.leerMusicXML(doc);
ok(P.titulo === 'Romanza' && P.tempo === 60, `título «${P.titulo}», tempo ${P.tempo}`);
ok(P.notas.length === 156, `${P.notas.length} notas para tocar (162 escritas − 6 ligadas que no se vuelven a tocar)`);
ok(Math.abs(P.negras - 51) < 1e-6, `largo: ${P.negras} negras (17 compases de 3/4)`);
const n0 = P.notas.filter(n => n[0] === 0).map(n => `${6 - n[2]}/${n[3]}=${n[1]}`).sort();
ok(JSON.stringify(n0) === JSON.stringify(['1/7=71', '6/0=40']), `1.er golpe: ${n0.join(' + ')} (Si4 en la 1.ª cuerda traste 7 + Mi grave)`);
ok(P.notas.every(n => n[2] != null && A.CUERDAS[n[2]] + n[3] === n[1]), 'cada nota suena igual a su cuerda + traste');
const t2 = P.notas.filter(n => Math.abs(n[0] - 1 / 3) < 1e-6);
ok(t2.length === 1 && t2[0][1] === 59, '2.ª nota del tresillo: Si3 (2.ª cuerda al aire) a 1/3 de negra');
const fin = P.notas.filter(n => n[0] === 45);
ok(fin.length === 6 && fin.every(n => Math.abs(n[4] - 6) < 1e-6), `acorde final Mi menor: 6 notas que duran ${fin[0] && fin[0][4]} negras (ligado al compás 17)`);
const c10 = P.notas.filter(n => n[0] === 27).map(n => `${6 - n[2]}/${n[3]}`).sort();
ok(JSON.stringify(c10) === JSON.stringify(['1/11', '6/7']), `compás 10: ${c10.join(' + ')} (la nota más aguda: traste 11)`);
// sin tablatura: misma partitura quitando <technical> → usa la nota escrita bajando 1 octava
const sinTab = fs.readFileSync(__dirname + '/romanza_tab.musicxml', 'utf8').replace(/<technical>.*?<\/technical>/g, '');
const P2 = A.leerMusicXML(new DOMParser().parseFromString(sinTab, 'text/xml'));
ok(P2.notas.length === 156 && P2.notas.every((n, i) => n[1] === P.notas[i][1] && n[2] === null), 'sin tablatura: mismas notas (lee la transposición de octava)');
let error = ''; try{ A.leerMusicXML(new DOMParser().parseFromString('<w:document xmlns:w="x"/>', 'text/xml')); }catch(e){ error = e.message; }
ok(/no es un archivo MusicXML/.test(error), 'un Word convertido avisa: «' + error + '»');
console.log(fallas ? `\n${fallas} FALLAS` : '\nTodo bien'); process.exit(fallas ? 1 : 0);
