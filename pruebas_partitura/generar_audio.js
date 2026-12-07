// node generar_audio.js — Romanza tocada por la guitarra de la app, con tempo humano, en varias versiones
global.window = global; require('../acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const {DOMParser} = require(process.env.XMLDOM || '/tmp/node_modules/@xmldom/xmldom');
const P = A.leerMusicXML(new DOMParser().parseFromString(fs.readFileSync(__dirname + '/romanza_tab.musicxml', 'utf8'), 'text/xml')).notas;
const SR = 44100, cache = new Map(); const pul = m => { if(!cache.has(m)) cache.set(m, A.cuerdaPulsada(SR, m)); return cache.get(m); };
function version(nom, {bpm, rubato, intro, sem, ruido, quitar}){
  let s = sem; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // tempo que va cambiando suave (rubato) + error humano por nota
  const fase = az() * 6;
  const tempoEn = b => bpm * (1 + rubato * Math.sin(b / 7 + fase) + rubato * 0.5 * Math.sin(b / 2.3 + 2 * fase));
  const seg = []; let tt = intro; for(let b = 0; b <= 60; b += 1 / 30){ seg.push(tt); tt += (1 / 30) * 60 / tempoEn(b); }
  const bASeg = b => { const i = Math.min(seg.length - 2, Math.floor(b * 30)); return seg[i] + (seg[i + 1] - seg[i]) * (b * 30 - i); };
  const ver = [];   // [segundos verdaderos, nota]
  const out = new Float32Array(Math.ceil((bASeg(54) + 4) * SR));
  const ultimo = new Array(6).fill(-1);
  const ev = P.map(n => [bASeg(n[0]) + (az() - 0.5) * 0.024, n]).filter(() => az() >= (quitar || 0));
  // la cuerda se corta cuando se vuelve a tocar
  const sig = ev.map((e, i) => { for(let k = i + 1; k < ev.length; k++) if(ev[k][1][2] === e[1][2]) return ev[k][0]; return 99; });
  ev.forEach(([t, n], i) => {
    ver.push([t, n[1]]);
    const d = pul(n[1]), i0 = Math.round(t * SR), corte = Math.round(sig[i] * SR), g = (n[2] <= 2 ? 0.9 : 0.7) * (0.85 + az() * 0.3);
    for(let k = 0; k < d.length && i0 + k < out.length; k++){ let v = d[k] * g; if(i0 + k > corte){ const r = i0 + k - corte; if(r > 300) break; v *= 1 - r / 300; } out[i0 + k] += v; }
  });
  // introducción con otras notas (como un disco que empieza con otra cosa) y ruido
  if(intro > 1) for(let t = 0.3; t < intro - 0.6; t += 0.45){ const d = pul(52 + Math.floor(az() * 14)); const i0 = Math.round(t * SR); for(let k = 0; k < d.length && i0 + k < Math.round((intro - 0.3) * SR); k++) out[i0 + k] += d[k] * 0.5; }
  let mx = 0; for(let i = 0; i < out.length; i++){ out[i] += (az() - 0.5) * (ruido || 0); mx = Math.max(mx, Math.abs(out[i])); }
  const st = new Float32Array(out.length * 2); for(let i = 0; i < out.length; i++){ st[2 * i] = st[2 * i + 1] = out[i] * 0.5 / mx; }
  fs.writeFileSync(nom + '.f32', Buffer.from(st.buffer)); fs.writeFileSync(nom + '.ver.json', JSON.stringify({ver, bpmEsc: 60, seg: seg.filter((_, i) => i % 3 === 0)}));
  console.log(nom, 'dura', (out.length / SR).toFixed(1), 's');
}
version('rom_a', {bpm: 60, rubato: 0.08, intro: 0.5, sem: 11});
version('rom_b', {bpm: 52, rubato: 0.15, intro: 4, sem: 22, ruido: 0.02});
version('rom_c', {bpm: 75, rubato: 0.12, intro: 2, sem: 33, quitar: 0.15});
version('rom_d', {bpm: 45, rubato: 0.2, intro: 6, sem: 44, ruido: 0.04, quitar: 0.1});
