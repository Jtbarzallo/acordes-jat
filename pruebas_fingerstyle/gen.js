// Canciones sintéticas para pruebas duras: node gen.js
global.window = global; require('../acordes.js'); const A = window.AcordesJAT, fs = require('fs');
const SR = 44100, DUR = 32, CU = A.CUERDAS;
const FO = {C: [-1, 3, 2, 0, 1, 0], Am: [-1, 0, 2, 2, 1, 0], F: [1, 3, 3, 2, 1, 1], G: [3, 2, 0, 0, 0, 3], Em: [0, 2, 2, 0, 0, 0], D: [-1, -1, 0, 2, 3, 2]};
const PROG = [['C', 'Am', 'F', 'G'], ['Em', 'C', 'G', 'D'], ['Am', 'F', 'C', 'G']];
const cache = new Map(); const pul = m => { if(!cache.has(m)) cache.set(m, A.cuerdaPulsada(SR, m)); return cache.get(m); };
function render(ev, semilla){
  let s = semilla; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = new Float32Array(SR * DUR); const fin = new Array(6).fill(Infinity), ini = new Array(6).fill(-1);
  ev.sort((a, b) => a[0] - b[0]);
  // cortar la cuerda cuando se vuelve a tocar
  const porC = [[], [], [], [], [], []]; ev.forEach(e => porC[e[1]].push(e));
  for(let c = 0; c < 6; c++) porC[c].forEach((e, i) => { e.push(i + 1 < porC[c].length ? porC[c][i + 1][0] : 99); });
  for(const [t, c, m, f, hasta] of ev){
    const d = pul(m), i0 = Math.round(t * SR), i1 = Math.min(out.length, i0 + d.length, Math.round(hasta * SR) + 200);
    const g = f * (0.85 + az() * 0.3);
    for(let i = i0; i < i1; i++){ let v = d[i - i0] * g; const k = i - Math.round(hasta * SR); if(k > 0) v *= 1 - k / 200; out[i] += v; }
  }
  let mx = 0; for(const v of out) mx = Math.max(mx, Math.abs(v)); for(let i = 0; i < out.length; i++) out[i] *= 0.5 / mx;
  return out;
}
const nota = (c, tr) => CU[c] + tr;
function estilo(tipo, prog, bpm, sem){
  const b = 60 / bpm, ev = []; let s = sem; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hum = () => (az() - 0.5) * 0.02;
  for(let comp = 0; comp * 4 * b < DUR - 2; comp++){
    const ac = prog[comp % prog.length], fo = FO[ac], t0 = comp * 4 * b;
    const usadas = [0, 1, 2, 3, 4, 5].filter(c => fo[c] >= 0), raiz = usadas[0], alt = raiz + 2 <= 3 ? raiz + 2 : 3;
    const agudas = [3, 4, 5].filter(c => fo[c] >= 0);
    if(tipo === 'rasgueo'){
      // ↓ ↓↑ ↑↓↑
      for(const [bt, dir] of [[0, 'D'], [1, 'D'], [1.5, 'U'], [2.5, 'U'], [3, 'D'], [3.5, 'U']]){
        const cs = dir === 'D' ? usadas : usadas.slice().reverse().slice(0, 4), t = t0 + bt * b + hum();
        cs.forEach((c, k) => ev.push([t + k * (0.008 + az() * 0.006), c, nota(c, fo[c]), dir === 'D' ? 1 : 0.7]));
      }
    } else if(tipo === 'travis' || tipo === 'finger'){
      // pulgar: raíz y cuerda alterna en cada tiempo; arriba: melodía en los contratiempos
      for(let bt = 0; bt < 4; bt++) ev.push([t0 + bt * b + hum(), bt % 2 ? alt : raiz, nota(bt % 2 ? alt : raiz, fo[bt % 2 ? alt : raiz]), 0.9]);
      const esc = [0, 2, 4, 5, 7, 9, 11, 12];
      for(const bt of [0, 0.5, 1.5, 2.5, 3, 3.5]){
        if(az() < 0.15) continue;
        let c, m;
        if(tipo === 'travis'){ c = agudas[Math.floor(az() * agudas.length)]; m = nota(c, fo[c]); }
        else { m = 64 + esc[(comp * 3 + Math.round(bt * 2) + Math.floor(az() * 2)) % esc.length]; c = m >= 64 ? 5 : 4; }
        ev.push([t0 + bt * b + hum() + (bt === 0 ? 0 : 0), c, m, 0.75]);
      }
    } else if(tipo === 'pima'){
      const ord = [raiz, 3, 4, 5, 4, 3, alt, 3];
      ord.forEach((c, k) => { if(fo[c] >= 0) ev.push([t0 + k * 0.5 * b + hum(), c, nota(c, fo[c]), 0.8]); });
    } else if(tipo === 'melodia'){
      const esc = [0, 2, 4, 5, 7, 9, 11, 12, 14];
      for(let k = 0; k < 8; k++){ if(az() < 0.1) continue; const m = 62 + esc[Math.floor(az() * 6) + (k % 3)]; ev.push([t0 + k * 0.5 * b + hum(), m >= 64 ? 5 : 4, m, 0.8]); }
    }
  }
  return ev;
}
const lista = [];
let n = 0;
for(const tipo of ['rasgueo', 'travis', 'finger', 'pima', 'melodia']) for(const [pi, bpm] of [[0, 80], [1, 100], [2, 120]]){
  const nom = `${tipo}_${bpm}`; const x = render(estilo(tipo, PROG[pi], bpm, 1234 + n * 77), 99 + n++);
  const st = new Float32Array(x.length * 2); for(let i = 0; i < x.length; i++){ st[2 * i] = x[i]; st[2 * i + 1] = x[i]; }
  fs.writeFileSync(nom + '.f32', Buffer.from(st.buffer)); lista.push(nom);
}
fs.writeFileSync('lista.json', JSON.stringify(lista)); console.log(lista.join(' '));
