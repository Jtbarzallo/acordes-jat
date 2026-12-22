/* Acordes JAT — detecta los acordes de una canción escuchando el audio y dibuja cómo tocarlos en guitarra.
   Se usa en el Reproductor JAT (pantalla "Acordes") y en el ícono "Acordes JAT".
   JanOceans · JAT – Jorge Andrés Toledo · Cuenca, Ecuador · Dic 2026 */
(function(raiz){
'use strict';

const NOM = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const TIPOS = [
  {suf: '',  int: [0, 4, 7],     w: [1, 0.85, 0.9]},
  {suf: 'm', int: [0, 3, 7],     w: [1, 0.85, 0.9]},
  {suf: '7', int: [0, 4, 7, 10], w: [1, 0.8, 0.8, 0.65]}
];

// ---------- FFT ----------
function fft(re, im){
  const n = re.length;
  for(let i = 1, j = 0; i < n; i++){
    let b = n >> 1; for(; j & b; b >>= 1) j ^= b; j ^= b;
    if(i < j){ let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for(let len = 2; len <= n; len <<= 1){
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for(let i = 0; i < n; i += len){
      let cr = 1, ci = 0;
      for(let k = 0; k < h; k++){
        const p = i + k, q = p + h;
        const tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

const M_MIN = 28, M_MAX = 96, NM = M_MAX - M_MIN;   // de Mi1 (41 Hz) a Do7

// ---------- Análisis ----------
// d: Float32Array mono, sr: muestras por segundo (mejor 11025). progreso(0..1) opcional.
async function analizar(d, sr, progreso, P){
  P = Object.assign({cambio: 3, siete: 0.08, bajo: 0.3, bajo35: 0.2, diat: 0.05, agudo: 0.3, suav: 4, lam: 10, desfase: 0.1}, P || {});
  const N = 8192, HOP = Math.round(sr * 0.1);          // un cuadro cada 0,1 s
  const nF = Math.max(0, Math.floor((d.length - N) / HOP) + 1);
  const win = new Float64Array(N); for(let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const re = new Float64Array(N), im = new Float64Array(N);
  const kMin = Math.max(1, Math.floor(midiHz(M_MIN - 0.5) * N / sr)), kMax = Math.min(N / 2 - 1, Math.ceil(midiHz(M_MAX + 0.5) * N / sr));
  const espec = new Array(nF), energia = new Float64Array(nF);
  // 1) espectro y afinación (las grabaciones no siempre están en La 440 exacto)
  let afS = 0, afC = 0;
  const kMidi = new Float64Array(kMax + 1);
  for(let k = kMin; k <= kMax; k++) kMidi[k] = 69 + 12 * Math.log2(k * sr / N / 440);
  for(let f = 0; f < nF; f++){
    const o = f * HOP; let e = 0;
    for(let i = 0; i < N; i++){ const v = d[o + i]; re[i] = v * win[i]; im[i] = 0; }
    for(let i = 0; i < N; i += 4){ const v = d[o + i]; e += v * v; }
    energia[f] = Math.sqrt(e / (N / 4));
    fft(re, im);
    const mag = new Float32Array(kMax + 1);
    for(let k = kMin; k <= kMax; k++) mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
    espec[f] = mag;
    if(f % 3 === 0){
      for(let k = kMin + 1; k < kMax; k++){
        const m = mag[k];
        if(m > mag[k - 1] && m >= mag[k + 1] && kMidi[k] > 45){
          const a = mag[k - 1], c = mag[k + 1], den = a - 2 * m + c;
          const p = den ? 0.5 * (a - c) / den : 0;
          const midi = 69 + 12 * Math.log2((k + p) * sr / N / 440);
          const ang = 2 * Math.PI * (midi - Math.round(midi));
          afS += m * Math.sin(ang); afC += m * Math.cos(ang);
        }
      }
    }
    if(progreso && f % 150 === 0){ progreso(0.6 * f / nF); await new Promise(r => setTimeout(r, 0)); }
  }
  const afinacion = Math.atan2(afS, afC) / (2 * Math.PI);   // en semitonos (-0,5..0,5)
  // 2) cada cuadro → fuerza de cada nota (semitono), quitando armónicos
  const pesoK = [];   // para cada k: [nota, peso] repartido en dos semitonos vecinos
  for(let k = kMin; k <= kMax; k++){
    pesoK[k] = Math.round(kMidi[k] - afinacion - M_MIN);
  }
  const tre = new Array(nF), baj = new Array(nF);
  const S = new Float64Array(NM + 1);
  const ARM = [[12, 0.5], [19, 0.35], [24, 0.25], [28, 0.2]];
  for(let f = 0; f < nF; f++){
    S.fill(0);
    const mag = espec[f];
    for(let k = kMin; k <= kMax; k++){        // cada semitono toma su pico más fuerte (una nota es un pico, el ruido se reparte)
      const a = pesoK[k], v = mag[k];
      if(a >= 0 && a <= NM && v > S[a]) S[a] = v;
    }
    // blanqueo: se resta el promedio de alrededor (quita el "colchón" de ruido y bombo)
    const W = new Float64Array(NM + 1);
    for(let m = 0; m <= NM; m++){
      let s = 0, c = 0; for(let j = m - 6; j <= m + 6; j++) if(j >= 0 && j <= NM){ s += S[j]; c++; }
      W[m] = Math.max(0, S[m] - s / c);
    }
    // quitar armónicos: lo que suena en una nota grave también "suena" en su octava, quinta…
    for(let m = 0; m <= NM; m++){
      const v = W[m]; if(v <= 0) continue;
      for(const [h, w] of ARM){ const j = m + h; if(j <= NM) W[j] = Math.max(0, W[j] - v * w); }
    }
    const t = new Float64Array(12), b = new Float64Array(12);
    for(let m = 0; m <= NM; m++){
      const midi = m + M_MIN, pc = midi % 12, v = W[m];
      if(midi >= 52 && midi <= 84) t[pc] += midi < 72 ? v : v * P.agudo;                              // acompañamiento (Mi3..Do6)
      if(midi >= 36 && midi < 55) b[pc] += v * (midi < 48 ? 1 : 0.5);      // bajo (Do2..Fa#3)
    }
    tre[f] = t; baj[f] = b;
    espec[f] = null;
    if(progreso && f % 300 === 0){ progreso(0.6 + 0.25 * f / nF); await new Promise(r => setTimeout(r, 0)); }
  }
  // suavizado (los acordes duran: se promedia ±0,3 s)
  const suave = (arr, r) => arr.map((_, f) => {
    const s = new Float64Array(12); let c = 0;
    for(let j = f - r; j <= f + r; j++) if(j >= 0 && j < nF){ for(let p = 0; p < 12; p++) s[p] += arr[j][p]; c++; }
    for(let p = 0; p < 12; p++) s[p] /= c || 1;
    return s;
  });
  const T = suave(tre, P.suav), B = suave(baj, P.suav);
  // 4) cada cuadro contra cada acorde
  const ACS = [];
  for(let r = 0; r < 12; r++) for(let ti = 0; ti < TIPOS.length; ti++) ACS.push({r, ti});
  const plant = ACS.map(({r, ti}) => {
    const v = new Float64Array(12), tp = TIPOS[ti];
    tp.int.forEach((x, i) => v[(r + x) % 12] = tp.w[i]);
    let n = 0; for(const x of v) n += x * x; n = Math.sqrt(n);
    return v.map(x => x / n);
  });
  const nA = ACS.length, NADA = nA;   // último estado = sin acorde
  const umbralE = percentil(Array.from(energia), 0.5) * 0.08;
  const resolver = diat => {
  const punt = new Array(nF);
  for(let f = 0; f < nF; f++){
    const c = T[f], b = B[f];
    let n = 0; const cl = new Float64Array(12);
    for(let p = 0; p < 12; p++){ cl[p] = Math.log(1 + 20 * c[p]); }
    let mx = 0; for(let p = 0; p < 12; p++) mx = Math.max(mx, cl[p]);
    for(let p = 0; p < 12; p++){ cl[p] /= mx || 1; n += cl[p] * cl[p]; } n = Math.sqrt(n) || 1;
    let bs = 0; for(let p = 0; p < 12; p++) bs += b[p];
    const sc = new Float64Array(nA + 1);
    for(let a = 0; a < nA; a++){
      let s = 0; const pl = plant[a]; for(let p = 0; p < 12; p++) s += pl[p] * cl[p];
      s /= n;
      const {r, ti} = ACS[a];
      if(bs > 0){
        const br = b[r] / bs, b3 = b[(r + TIPOS[ti].int[1]) % 12] / bs, b5 = b[(r + 7) % 12] / bs;
        s += P.bajo * br + P.bajo35 * Math.max(b3, b5);
      }
      if(diat.has(nombreAc(r, ti))) s += P.diat;
      if(ti === 2) s -= P.siete;            // el 7 solo si se oye claro
      sc[a] = s;
    }
    sc[NADA] = energia[f] < umbralE || mx < 0.05 ? 2 : 0.35;
    punt[f] = sc;
  }
  // 5) camino más probable (Viterbi): cambiar de acorde cuesta, así no "parpadea"
  const LAM = P.lam, CAMBIO = P.cambio;
  let prev = new Float64Array(nA + 1), cur = new Float64Array(nA + 1);
  const atras = new Array(nF);
  for(let a = 0; a <= nA; a++) prev[a] = LAM * (punt[0] ? punt[0][a] : 0);
  for(let f = 1; f < nF; f++){
    let mejor = -Infinity, mA = 0;
    for(let a = 0; a <= nA; a++) if(prev[a] > mejor){ mejor = prev[a]; mA = a; }
    const bk = new Uint8Array(nA + 1);
    for(let a = 0; a <= nA; a++){
      const quedarse = prev[a], saltar = mejor - CAMBIO;
      if(quedarse >= saltar){ cur[a] = quedarse; bk[a] = a; } else { cur[a] = saltar; bk[a] = mA; }
      cur[a] += LAM * punt[f][a];
    }
    atras[f] = bk; [prev, cur] = [cur, prev];
  }
  const camino = new Int16Array(nF);
  if(nF){
    let a = 0, mx = -Infinity; for(let x = 0; x <= nA; x++) if(prev[x] > mx){ mx = prev[x]; a = x; }
    for(let f = nF - 1; f >= 0; f--){ camino[f] = a; if(f) a = atras[f][a]; }
  }
  return camino;
  };
  // 3) primero sin saber el tono; con esos acordes se calcula el tono y se repite prefiriendo sus acordes
  let camino = resolver(new Set());
  const dur = {};
  for(let f = 0; f < nF; f++) if(camino[f] !== NADA){ const {r, ti} = ACS[camino[f]]; const k = NOM[r] + (ti === 1 ? 'm' : ''); dur[k] = (dur[k] || 0) + 1; }
  const nomF = f => { const {r, ti} = ACS[camino[f]]; return NOM[r] + (ti === 1 ? 'm' : ''); };
  let primero = null, ultimo = null;
  for(let f = 0; f < nF; f++) if(camino[f] !== NADA){ primero = nomF(f); break; }
  for(let f = nF - 1; f >= 0; f--) if(camino[f] !== NADA){ ultimo = nomF(f); break; }
  let tono = {r: 0, m: false, v: -1};
  for(let r = 0; r < 12; r++) for(const m of [false, true]){
    const t = {r, m}, set = new Set(diatonicos(t).map(x => x.replace('7', '')));
    let v = 0; for(const k in dur) if(set.has(k)) v += dur[k];
    const tonica = NOM[r] + (m ? 'm' : '');
    v += 0.6 * (dur[tonica] || 0);
    if(primero === tonica) v += 0.1 * nF;          // las canciones suelen empezar y terminar en su tono
    if(ultimo === tonica) v += 0.1 * nF;
    if(v > tono.v) tono = {r, m, v};
  }
  camino = resolver(new Set(diatonicos(tono)));
  // 6) tramos, con el bajo (D/F#, G/B…) cuando se oye claro
  const off = (N / 2) / sr;   // el cuadro mira hacia adelante: su centro está N/2 después
  const seg = [];
  for(let f = 0; f < nF;){
    let g = f; while(g < nF && camino[g] === camino[f]) g++;
    const a = camino[f];
    let nombre = 'N';
    if(a !== NADA){
      const {r, ti} = ACS[a];
      nombre = nombreAc(r, ti);
      const bb = new Float64Array(12); for(let j = f; j < g; j++) for(let p = 0; p < 12; p++) bb[p] += baj[j][p];
      let top = 0; for(let p = 1; p < 12; p++) if(bb[p] > bb[top]) top = p;
      let sb = 0; for(let p = 0; p < 12; p++) sb += bb[p];
      const tonos = TIPOS[ti].int.map(x => (r + x) % 12);
      if(top !== r && tonos.includes(top) && sb > 0 && bb[top] / sb > 0.35 && bb[top] > 1.8 * bb[r]) nombre += '/' + NOM[top];
    }
    const t0 = Math.max(0, f === 0 ? 0 : f * HOP / sr + off + P.desfase);
    seg.push([Math.round(t0 * 100) / 100, nombre]);
    f = g;
  }
  // tramos muy cortos (< 0,6 s) se juntan con el anterior
  const limpio = [];
  for(let i = 0; i < seg.length; i++){
    const fin = i + 1 < seg.length ? seg[i + 1][0] : d.length / sr;
    if(limpio.length && fin - seg[i][0] < 0.6){ continue; }
    if(limpio.length && limpio[limpio.length - 1][1] === seg[i][1]) continue;
    limpio.push(seg[i]);
  }
  const res = {v: 2, dur: Math.round(d.length / sr * 100) / 100, tono: NOM[tono.r] + (tono.m ? 'm' : ''), seg: limpio};
  if(progreso) progreso(0.9);
  await new Promise(r => setTimeout(r, 0));
  const gol = await analizarGolpes(d, sr);
  if(gol){
    // los cambios de acorde se acercan al golpe más cercano (en la música cambian en el golpe)
    const G = gol.golpes, per = 60 / gol.bpm;
    for(const sg of res.seg){
      if(sg[0] === 0) continue;
      const j = cercano(G, sg[0]);
      if(j >= 0 && Math.abs(G[j] - sg[0]) < 0.4 * per) sg[0] = G[j];
    }
    res.seg = res.seg.filter((sg, i, A) => i === 0 || sg[0] > A[i - 1][0] + 0.05);
    Object.assign(res, gol, compas(gol, res.seg));
  }
  if(progreso) progreso(1);
  return res;
}


// ---------- Golpes (beats) de la canción ----------
function cercano(G, t){
  let lo = 0, hi = G.length - 1; if(hi < 0) return -1;
  while(hi - lo > 1){ const m = (lo + hi) >> 1; if(G[m] < t) lo = m; else hi = m; }
  return Math.abs(G[lo] - t) <= Math.abs(G[hi] - t) ? lo : hi;
}
// Devuelve {bpm, golpes:[segundos...], _on: fuerza de cada momento (para sugerir el rasgueo)}
async function analizarGolpes(d, sr){
  const N = 512, H = 128, nF = Math.floor((d.length - N) / H);
  if(nF < 200) return null;
  const re = new Float64Array(N), im = new Float64Array(N), win = new Float64Array(N);
  for(let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const K = N / 2, prev = new Float64Array(K), on = new Float32Array(nF);
  for(let f = 0; f < nF; f++){
    const o = f * H;
    for(let i = 0; i < N; i++){ re[i] = d[o + i] * win[i]; im[i] = 0; }
    fft(re, im);
    let s = 0;
    for(let k = 1; k < K; k++){ const m = Math.log(1 + 100 * Math.sqrt(re[k] * re[k] + im[k] * im[k])); const df = m - prev[k]; if(df > 0) s += df; prev[k] = m; }
    on[f] = s;
    if(f % 4000 === 0) await new Promise(r => setTimeout(r, 0));
  }
  // quitar el promedio de alrededor (1 s) y normalizar
  const fps = sr / H, W = Math.round(fps * 0.5), o = new Float32Array(nF);
  let acc = 0; const pre = new Float64Array(nF + 1); for(let i = 0; i < nF; i++){ acc += on[i]; pre[i + 1] = acc; }
  let sd = 0;
  for(let i = 0; i < nF; i++){ const a = Math.max(0, i - W), b = Math.min(nF, i + W + 1); o[i] = Math.max(0, on[i] - (pre[b] - pre[a]) / (b - a)); sd += o[i] * o[i]; }
  sd = Math.sqrt(sd / nF) || 1; for(let i = 0; i < nF; i++) o[i] /= sd;
  // tempo: autocorrelación con preferencia por ~110 golpes por minuto
  let best = 0, lagB = 0;
  const lMin = Math.round(fps * 60 / 180), lMax = Math.round(fps * 60 / 60);
  for(let lag = lMin; lag <= lMax; lag++){
    let s = 0; for(let i = lag; i < nF; i++) s += o[i] * o[i - lag];
    s /= (nF - lag);
    const bpm = 60 * fps / lag; s *= Math.exp(-0.5 * Math.pow(Math.log2(bpm / 110) / 0.9, 2));
    if(s > best){ best = s; lagB = lag; }
  }
  if(!lagB) return null;
  // seguimiento de golpes (programación dinámica): golpes donde hay fuerza, separados más o menos un periodo
  const P = lagB, score = new Float32Array(nF), atras = new Int32Array(nF).fill(-1), ALFA = 100;
  for(let i = 0; i < nF; i++){
    let m = 0, mj = -1;
    for(let j = i - 2 * P; j <= i - Math.round(P / 2); j++){
      if(j < 0) continue;
      const v = score[j] - ALFA * Math.pow(Math.log((i - j) / P), 2);
      if(mj < 0 || v > m){ m = v; mj = j; }
    }
    score[i] = o[i] + (mj >= 0 ? Math.max(0, m) : 0); atras[i] = mj >= 0 && m > 0 ? mj : -1;
  }
  let i = nF - 1, mx = -Infinity; for(let k = Math.max(0, nF - P); k < nF; k++) if(score[k] > mx){ mx = score[k]; i = k; }
  const golpes = [];
  while(i >= 0){ golpes.push(Math.round(((i * H + N / 2) / sr) * 1000) / 1000); i = atras[i]; }
  golpes.reverse();
  if(golpes.length < 8) return null;
  // tempo real = mediana de las distancias
  const dist = golpes.slice(1).map((g, k) => g - golpes[k]).sort((a, b) => a - b);
  const bpm = Math.round(60 / dist[dist.length >> 1]);
  return {bpm, golpes: golpes.map(g => Math.round(g * 100) / 100), _on: o, _fps: fps};
}
// Dónde empieza el compás (los acordes suelen cambiar en el golpe 1) y forma de rasguear sugerida
function compas(gol, seg){
  const G = gol.golpes, cnt = [0, 0, 0, 0];
  for(const sg of seg){ const j = cercano(G, sg[0]); if(j >= 0 && Math.abs(G[j] - sg[0]) < 0.08) cnt[j % 4]++; }
  let fase = 0; for(let k = 1; k < 4; k++) if(cnt[k] > cnt[fase]) fase = k;
  let sug = 'balada';
  if(gol._on){
    const o = gol._on, fps = gol._fps, perfil = new Float64Array(8);
    const val = t => { const i = Math.round(t * fps - 2); let m = 0; for(let k = i - 2; k <= i + 2; k++) if(k >= 0 && k < o.length) m = Math.max(m, o[k]); return m; };
    for(let j = fase; j + 4 < G.length; j += 4) for(let b = 0; b < 4; b++){
      perfil[b * 2] += val(G[j + b]); perfil[b * 2 + 1] += val((G[j + b] + G[j + b + 1]) / 2);
    }
    let mx = 0; for(const v of perfil) mx = Math.max(mx, v);
    for(let k = 0; k < 8; k++) perfil[k] /= mx || 1;
    let mejor = -2;
    for(const [k, p] of Object.entries(PATRONES)){
      if((p.comp !== 4 && p.comp !== 2) || k === 'punteo' || p.sinSug) continue;
      const v = new Float64Array(8);
      for(const [b, , f] of p.g) for(let r = 0; r < 4; r += p.comp){ const x = Math.round((b + r) * 2); if(x < 8) v[x] = Math.max(v[x], f); }
      let nu = 0, na = 0, nb = 0; for(let x = 0; x < 8; x++){ nu += v[x] * perfil[x]; na += v[x] * v[x]; nb += perfil[x] * perfil[x]; }
      const c = nu / Math.sqrt(na * nb || 1) - (k === 'lento' ? 0.1 : 0);
      if(c > mejor){ mejor = c; sug = k; }
    }
  }
  return {fase, sug, _on: undefined, _fps: undefined};
}

function midiHz(m){ return 440 * Math.pow(2, (m - 69) / 12); }
function percentil(a, q){ if(!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; }
function nombreAc(r, ti){ return NOM[r] + TIPOS[ti].suf; }
function estimarTono(c){
  const MAY = [6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88], MEN = [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
  const corr = (pf, t) => {
    let ma = 0, mb = 0; for(let i = 0; i < 12; i++){ ma += c[(i + t) % 12]; mb += pf[i]; } ma /= 12; mb /= 12;
    let nu = 0, da = 0, db = 0;
    for(let i = 0; i < 12; i++){ const x = c[(i + t) % 12] - ma, y = pf[i] - mb; nu += x * y; da += x * x; db += y * y; }
    return nu / Math.sqrt(da * db || 1);
  };
  let m = {v: -2, r: 0, m: false};
  for(let t = 0; t < 12; t++){ const a = corr(MAY, t), b = corr(MEN, t); if(a > m.v) m = {v: a, r: t, m: false}; if(b > m.v) m = {v: b, r: t, m: true}; }
  return m;
}
function diatonicos(t){
  const r = t.m ? (t.r + 3) % 12 : t.r;   // se usa la mayor relativa
  const ac = [[0,''],[2,'m'],[4,'m'],[5,''],[7,''],[9,'m'],[7,'7'],[4,''],[2,'']];
  return ac.map(([x, s]) => NOM[(r + x) % 12] + s);
}

// ---------- Nombres, transportar y cejilla ----------
const ALIAS = {'Db':'C#','D#':'Eb','Gb':'F#','G#':'Ab','A#':'Bb','Cb':'B','Fb':'E','E#':'F','B#':'C'};
function partes(n){
  const m = /^([A-G][#b]?)(m|7|m7|maj7)?(?:\/([A-G][#b]?))?$/.exec(n || '');
  if(!m) return null;
  const raizN = ALIAS[m[1]] || m[1], bajo = m[3] ? (ALIAS[m[3]] || m[3]) : null;
  return {r: NOM.indexOf(raizN), suf: m[2] || '', b: bajo ? NOM.indexOf(bajo) : -1};
}
function armar(p){ return NOM[p.r] + p.suf + (p.b >= 0 ? '/' + NOM[p.b] : ''); }
function transportar(n, s){
  const p = partes(n); if(!p) return n;
  p.r = ((p.r + s) % 12 + 12) % 12; if(p.b >= 0) p.b = ((p.b + s) % 12 + 12) % 12;
  return armar(p);
}
function simplificar(n){
  const p = partes(n); if(!p) return n;
  p.suf = p.suf === 'm7' ? 'm' : (p.suf === '7' || p.suf === 'maj7') ? '' : p.suf; p.b = -1;
  return armar(p);
}
// Cejilla que deja más acordes "abiertos" (fáciles, sin barra)
function mejorCejilla(nombres){
  const usados = [...new Set(nombres.filter(n => n && n !== 'N'))];
  if(!usados.length) return 0;
  let mejor = {c: 0, p: Infinity};
  for(let c = 0; c <= 7; c++){
    let p = c * 0.6;
    for(const n of usados){ const f = forma(transportar(n, -c)); p += !f ? 3 : f.barra ? 1.5 : 0; }
    if(p < mejor.p) mejor = {c, p};
  }
  return mejor.c;
}

// ---------- Formas de guitarra (cuerdas 6→1, -1 = no se toca) ----------
// [trastes, dedos, barra?]
const F = (t, dd, ba) => ({t: t.split(',').map(x => x === 'x' ? -1 : +x), d: dd ? dd.split(',').map(Number) : null, barra: ba || 0});
const FORMAS = {
  'C': F('x,3,2,0,1,0','0,3,2,0,1,0'),       'C#': F('x,4,6,6,6,4','0,1,2,3,4,1',4), 'D': F('x,x,0,2,3,2','0,0,0,1,3,2'),
  'Eb': F('x,6,8,8,8,6','0,1,2,3,4,1',6),     'E': F('0,2,2,1,0,0','0,2,3,1,0,0'),    'F': F('1,3,3,2,1,1','1,3,4,2,1,1',1),
  'F#': F('2,4,4,3,2,2','1,3,4,2,1,1',2),     'G': F('3,2,0,0,0,3','2,1,0,0,0,3'),    'Ab': F('4,6,6,5,4,4','1,3,4,2,1,1',4),
  'A': F('x,0,2,2,2,0','0,0,1,2,3,0'),        'Bb': F('x,1,3,3,3,1','0,1,2,3,4,1',1), 'B': F('x,2,4,4,4,2','0,1,2,3,4,1',2),
  'Cm': F('x,3,5,5,4,3','0,1,3,4,2,1',3),     'C#m': F('x,4,6,6,5,4','0,1,3,4,2,1',4),'Dm': F('x,x,0,2,3,1','0,0,0,2,3,1'),
  'Ebm': F('x,6,8,8,7,6','0,1,3,4,2,1',6),    'Em': F('0,2,2,0,0,0','0,2,3,0,0,0'),   'Fm': F('1,3,3,1,1,1','1,3,4,1,1,1',1),
  'F#m': F('2,4,4,2,2,2','1,3,4,1,1,1',2),    'Gm': F('3,5,5,3,3,3','1,3,4,1,1,1',3), 'Abm': F('4,6,6,4,4,4','1,3,4,1,1,1',4),
  'Am': F('x,0,2,2,1,0','0,0,2,3,1,0'),       'Bbm': F('x,1,3,3,2,1','0,1,3,4,2,1',1),'Bm': F('x,2,4,4,3,2','0,1,3,4,2,1',2),
  'C7': F('x,3,2,3,1,0','0,3,2,4,1,0'),       'C#7': F('x,4,6,4,6,4','0,1,3,1,4,1',4),'D7': F('x,x,0,2,1,2','0,0,0,2,1,3'),
  'Eb7': F('x,6,8,6,8,6','0,1,3,1,4,1',6),    'E7': F('0,2,0,1,0,0','0,2,0,1,0,0'),   'F7': F('1,3,1,2,1,1','1,3,1,2,1,1',1),
  'F#7': F('2,4,2,3,2,2','1,3,1,2,1,1',2),    'G7': F('3,2,0,0,0,1','3,2,0,0,0,1'),   'Ab7': F('4,6,4,5,4,4','1,3,1,2,1,1',4),
  'A7': F('x,0,2,0,2,0','0,0,2,0,3,0'),       'Bb7': F('x,1,3,1,3,1','0,1,3,1,4,1',1),'B7': F('x,2,1,2,0,2','0,2,1,3,0,4'),
  // con otro bajo
  'C/E': F('0,3,2,0,1,0','0,3,2,0,1,0'),      'C/G': F('3,3,2,0,1,0','3,4,2,0,1,0'),  'D/F#': F('2,x,0,2,3,2','1,0,0,2,4,3'),
  'D/A': F('x,0,0,2,3,2','0,0,0,1,3,2'),      'E/G#': F('4,x,2,1,0,0','4,0,2,1,0,0'), 'F/A': F('x,0,3,2,1,1','0,0,3,2,1,1'),
  'F/C': F('x,3,3,2,1,1','0,3,4,2,1,1'),      'G/B': F('x,2,0,0,0,3','0,1,0,0,0,3'),  'G/D': F('x,x,0,0,0,3','0,0,0,0,0,3'),
  'A/C#': F('x,4,2,2,2,0','0,4,1,2,3,0'),     'A/E': F('0,0,2,2,2,0','0,0,1,2,3,0'),  'Am/C': F('x,3,2,2,1,0','0,4,2,3,1,0'),
  'Am/E': F('0,0,2,2,1,0','0,0,2,3,1,0'),     'Em/G': F('3,x,2,0,0,0','3,0,2,0,0,0'), 'Em/B': F('x,2,2,0,0,0','0,2,3,0,0,0'),
  'Dm/F': F('1,x,0,2,3,1','1,0,0,2,3,1'),     'Dm/A': F('x,0,0,2,3,1','0,0,0,2,3,1'), 'B7/D#': F('x,6,4,4,4,5','0,4,1,1,1,2')
};
function forma(n){
  if(FORMAS[n]) return FORMAS[n];
  const p = partes(n); if(!p) return null;
  const sin = NOM[p.r] + p.suf;
  return FORMAS[sin] || FORMAS[NOM[p.r] + (p.suf.startsWith('m') ? 'm' : p.suf === '7' ? '7' : '')] || null;
}

// Dibujo grande del acorde (SVG). tam = ancho en px.
function diagrama(n, tam, oscuro){
  tam = tam || 160;
  const f = forma(n), tinta = oscuro ? '#fff' : '#111', suave = oscuro ? '#aab' : '#888';
  const W = 200, H = 250;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${tam}" height="${Math.round(tam * H / W)}" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,sans-serif">`;
  s += `<text x="${W / 2}" y="30" text-anchor="middle" font-size="32" font-weight="700" fill="${tinta}">${esc(n)}</text>`;
  if(!f){ s += `<text x="${W/2}" y="140" text-anchor="middle" font-size="18" fill="${suave}">sin dibujo</text></svg>`; return s; }
  const usados = f.t.filter(x => x > 0), mn = usados.length ? Math.min(...usados) : 1, mx = usados.length ? Math.max(...usados) : 1;
  const base = mx <= 4 ? 1 : mn;                  // primer traste que se dibuja
  s = s.replace('<svg ', `<svg data-base="${base}" `);
  const x0 = 35, x1 = 165, y0 = 70, dy = 34, nT = 5, dx = (x1 - x0) / 5;
  if(base === 1) s += `<rect x="${x0 - 1}" y="${y0 - 6}" width="${x1 - x0 + 2}" height="7" fill="${tinta}"/>`;
  else s += `<text x="${x0 - 10}" y="${y0 + dy * 0.68}" text-anchor="end" font-size="22" font-weight="700" fill="${tinta}">${base}</text>`;
  for(let i = 0; i <= nT; i++) s += `<line x1="${x0}" y1="${y0 + i * dy}" x2="${x1}" y2="${y0 + i * dy}" stroke="${tinta}" stroke-width="2"/>`;
  for(let c = 0; c < 6; c++) s += `<line x1="${x0 + c * dx}" y1="${y0}" x2="${x0 + c * dx}" y2="${y0 + nT * dy}" stroke="${tinta}" stroke-width="2"/>`;
  for(let c = 0; c < 6; c++){
    const x = x0 + c * dx, t = f.t[c];
    if(t < 0) s += `<text x="${x}" y="${y0 - 14}" text-anchor="middle" font-size="20" fill="${tinta}">×</text>`;
    else if(t === 0) s += `<circle cx="${x}" cy="${y0 - 21}" r="7" fill="none" stroke="${tinta}" stroke-width="2"/>`;
  }
  if(f.barra){
    const cs = f.t.map((t, i) => t === f.barra ? i : -1).filter(i => i >= 0);
    const a = Math.min(...cs), b = Math.max(...cs), y = y0 + (f.barra - base + 0.5) * dy;
    s += `<rect x="${x0 + a * dx - 11}" y="${y - 11}" width="${(b - a) * dx + 22}" height="22" rx="11" fill="${tinta}"/>`;
    s += `<text x="${x0 + (a + b) / 2 * dx}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${oscuro ? '#111' : '#fff'}">1</text>`;
  }
  for(let c = 0; c < 6; c++){
    const t = f.t[c]; if(t <= 0) continue;
    if(f.barra && t === f.barra && (!f.d || f.d[c] === 1)) continue;
    const x = x0 + c * dx, y = y0 + (t - base + 0.5) * dy;
    s += `<circle cx="${x}" cy="${y}" r="13" fill="${tinta}"/>`;
    if(f.d && f.d[c]) s += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="700" fill="${oscuro ? '#111' : '#fff'}">${f.d[c]}</text>`;
  }
  return s + '</svg>';
}
function esc(t){ return String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }


// ---------- 🎸 Guitarra que suena (rasgueo) ----------
// Cada cuerda se arma con el método Karplus-Strong (una cuerda que vibra y se apaga sola).
const CUERDAS = [40, 45, 50, 55, 59, 64];   // Mi2 La2 Re3 Sol3 Si3 Mi4 al aire
const PATRONES = {
  // decide la forma parte por parte según lo que escucha en la guitarra de la canción (ver planRasgueo)
  auto: {grupo: '⭐ De la canción', n: 'Rasgueo real de la canción', comp: 4, sinSug: true, auto: true, g: [[0,'D',1],[1,'D',.8],[1.5,'U',.6],[2.5,'U',.6],[3,'D',.8],[3.5,'U',.6]]},
  // toca exactamente los golpes ↓↑ que se reconocieron en la guitarra de la canción (técnica en vivo)
  cancion: {n: 'Igual que la canción (cada ↓↑ que escucha la app)', comp: 4, sinSug: true, cancion: true, g: [[0,'D',1],[1,'D',.8],[1.5,'U',.6],[2.5,'U',.6],[3,'D',.8],[3.5,'U',.6]]},
  balada:  {grupo: '🎸 Básicos', n: 'Balada (↓ ↓↑ ↑↓↑)', comp: 4, g: [[0,'D',1],[1,'D',.8],[1.5,'U',.6],[2.5,'U',.6],[3,'D',.8],[3.5,'U',.6]]},
  sencillo:{n: 'Sencillo (↓ ↓ ↓ ↓)',  comp: 4, g: [[0,'D',1],[1,'D',.8],[2,'D',.9],[3,'D',.8]]},
  rock:    {n: 'Rock (↓↑ ↓↑ ↓↑ ↓↑)',  comp: 4, g: [[0,'D',1],[.5,'U',.55],[1,'D',.8],[1.5,'U',.55],[2,'D',.9],[2.5,'U',.55],[3,'D',.8],[3.5,'U',.55]]},
  pop:     {n: 'Pop (↓ ↓↑ ↓↑)',       comp: 4, g: [[0,'D',1],[1,'D',.8],[1.5,'U',.6],[2,'D',.9],[3,'D',.8],[3.5,'U',.6]]},
  lento:   {n: 'Lento (un ↓ por compás)', comp: 4, g: [[0,'D',1]]},
  punteo:  {n: 'Punteo (nota por nota)', comp: 4, g: [[0,'B',1],[.5,'P3',.8],[1,'P2',.8],[1.5,'P1',.85],[2,'P2',.8],[2.5,'P3',.8],[3,'P2',.8],[3.5,'P1',.8]]},
  vals:    {n: 'Vals 3/4 (↓ ↓↑ ↓↑)',   comp: 3, g: [[0,'D',1],[1,'D',.7],[1.5,'U',.55],[2,'D',.7],[2.5,'U',.55]]},
  // golpes especiales: M = apagado seco (mano sobre las cuerdas), T = golpe en la tapa,
  // F = abajo con los dedos (cascada), A = abanico (pulgar arriba + dedos abajo)
  rockap:  {n: 'Rock con apagado (↓ ✕ ↓↑ ↓ ✕ ↓↑)', comp: 4, sinSug: true, g: [[0,'D',.95],[.5,'M',.65],[1,'D',.9],[1.5,'U',.72],[2,'D',.92],[2.5,'M',.65],[3,'D',.88],[3.5,'U',.75]]},
  // cantado por Jorge (22 dic 2026) y encontrado en «No te vayas nunca». giro: busca solo en qué parte del pulso entra cada canción
  chacatan:{n: 'Flamenco «tan tan, cha-ca-tán ×3» (↓ ↓ ↓↑↓ ↓↑↓ ↓↑↓)', comp: 4, sinSug: true, giro: true, g: [[0,'D',.95],[.5,'D',.8],[1,'D',.7],[1.25,'U',.55],[1.5,'D',.95],[2,'D',.7],[2.25,'U',.55],[2.5,'D',.95],[3,'D',.7],[3.25,'U',.55],[3.5,'D',.95]]},
  rumba:   {n: 'Rumba flamenca (↓ tapa ↑ ↓ ✕ ↑ abanico)', comp: 4, sinSug: true, g: [[0,'F',.95],[.5,'T',.85],[1,'U',.68],[1.5,'F',.82],[2,'M',.75],[2.5,'U',.66],[3,'A',.92]]},
  // fingerstyle (punteo con los dedos): dir = lista de cuerdas (0 = la más grave, 5 = la más aguda) que suenan juntas;
  // el 4.º valor es el retraso en ms entre cuerdas (cada una cae un poco después, como con los dedos)
  fingerstyle_balada: {n: 'Fingerstyle balada (dedos, cuerda por cuerda)', comp: 4, sinSug: true, g: [[0,[0],.9],[.5,[2],.55],[1,[3,4],.65,14],[1.5,[2],.55],[2,[1],.85],[2.5,[3],.58],[3,[4],.68],[3.5,[2,3],.6,12]]},
  // ---- Dic 2026: más ritmos. b en tiempos del compás (.5 = corchea, .25 = semicorchea, 1/3 = tresillo / 6/8).
  // 'B' bajo (cuerda más grave del acorde), 'B2' bajo alterno (la siguiente cuerda grave)
  // 🇪🇨 Ecuatorianos
  pasillo:   {grupo: '🇪🇨 Ecuador', n: 'Pasillo 3/4 (bajo ↓↑ ↓)', comp: 3, g: [[0,'B',.95],[1,'D',.7],[1.5,'U',.5],[2,'D',.75]]},
  pasillo2:  {n: 'Pasillo con apagado 3/4 (bajo ↓ ✕)', comp: 3, sinSug: true, g: [[0,'B',.95],[.5,'B2',.6],[1,'D',.75],[2,'M',.6]]},
  sanjuanito:{n: 'Sanjuanito 2/4 (↓ ↓↑ ↓ ↓↑)', comp: 2, g: [[0,'D',.95],[.5,'D',.7],[.75,'U',.6],[1,'D',.9],[1.5,'D',.7],[1.75,'U',.6]]},
  albazo:    {n: 'Albazo 6/8 (↓ ↑ ↓ ↓↑)', comp: 2, g: [[0,'D',.95],[2/3,'U',.6],[1,'D',.85],[4/3,'D',.6],[5/3,'U',.55]]},
  tonada:    {n: 'Tonada / pasacalle (bajo ↓↑ bajo ↓↑)', comp: 2, g: [[0,'B',.95],[.5,'D',.65],[.75,'U',.55],[1,'B2',.85],[1.5,'D',.65],[1.75,'U',.55]]},
  // 🌎 Latinos
  bolero:    {grupo: '🌎 Latinos', n: 'Bolero (bajo ↓↑↑ ↓ ↓↑)', comp: 4, g: [[0,'B',.9],[1,'D',.75],[1.5,'U',.55],[1.75,'U',.5],[2,'B2',.8],[3,'D',.75],[3.5,'U',.6]]},
  cumbia:    {n: 'Cumbia (bajo ↓↑ bajo ↓↑)', comp: 4, g: [[0,'B',.95],[1,'D',.7],[1.5,'U',.6],[2,'B2',.9],[3,'D',.7],[3.5,'U',.6]]},
  ranchera:  {n: 'Ranchera / corrido 2/4 (bajo ↓ bajo ↓)', comp: 2, g: [[0,'B',.95],[.5,'D',.65],[1,'B2',.85],[1.5,'D',.65]]},
  ranchvals: {n: 'Ranchera valseada 3/4 (bajo ↓ ↓)', comp: 3, g: [[0,'B',.95],[1,'D',.7],[2,'D',.7]]},
  bachata:   {n: 'Bachata (bajo y dedos)', comp: 4, sinSug: true, g: [[0,[0],.9],[.5,[3,4,5],.55,6],[1,[3,4,5],.55,6],[1.5,[2],.55],[2,[1],.85],[2.5,[3,4,5],.55,6],[3,[3,4,5],.55,6],[3.5,[2],.55]]},
  huayno:    {n: 'Huayno 2/4 (↓ ↓↑ ↓ ↑)', comp: 2, g: [[0,'D',.95],[.5,'D',.6],[.75,'U',.55],[1,'D',.85],[1.5,'U',.6]]},
  bossa:     {n: 'Bossa nova (bajo y dedos)', comp: 4, sinSug: true, g: [[0,'B',.85],[0,[2,3,4],.55],[.75,[2,3,4],.5],[1,'B2',.8],[1.5,[2,3,4],.55],[2,'B',.85],[2.5,[2,3,4],.55],[3,'B2',.8],[3.25,[2,3,4],.5]]},
  reggaeton: {n: 'Reggaetón (↓ . . ↓ . . ↑ .)', comp: 4, g: [[0,'D',.95],[.75,'D',.7],[1.5,'U',.6],[2,'D',.9],[2.75,'D',.7],[3.5,'U',.6]]},
  // 🎸 Más rasgueos
  pop2:      {grupo: '🎸 Más rasgueos', n: 'Pop sincopado (↓ ✕↑ ↑↓↑)', comp: 4, g: [[0,'D',1],[1,'M',.7],[1.5,'U',.6],[2.5,'U',.6],[3,'D',.8],[3.5,'U',.6]]},
  folk:      {n: 'Folk / country (bajo ↓↑ bajo alterno ↓↑)', comp: 4, g: [[0,'B',.95],[1,'D',.7],[1.5,'U',.5],[2,'B2',.9],[3,'D',.7],[3.5,'U',.5]]},
  reggae:    {n: 'Reggae (golpe corto en 2 y 4)', comp: 4, g: [[1,'D',.8],[1.2,'M',.6],[3,'D',.8],[3.2,'M',.6]]},
  ska:       {n: 'Ska (↑ en cada contratiempo)', comp: 4, g: [[.5,'U',.75],[.7,'M',.5],[1.5,'U',.75],[1.7,'M',.5],[2.5,'U',.75],[2.7,'M',.5],[3.5,'U',.75],[3.7,'M',.5]]},
  shuffle:   {n: 'Blues / shuffle (↓ ↑ con swing)', comp: 4, g: [[0,'D',.95],[2/3,'U',.55],[1,'D',.8],[5/3,'U',.55],[2,'D',.9],[8/3,'U',.55],[3,'D',.8],[11/3,'U',.55]]},
  seisoch:   {n: 'Balada 6/8 (↓ ↓↑ ↓ ↓↑)', comp: 2, g: [[0,'D',.95],[1/3,'D',.55],[2/3,'U',.55],[1,'D',.85],[4/3,'D',.55],[5/3,'U',.55]]},
  funk:      {n: 'Funk (semicorcheas con apagados)', comp: 4, sinSug: true, g: [[0,'D',.95],[.25,'U',.45],[.5,'M',.5],[.75,'U',.5],[1,'D',.8],[1.5,'M',.55],[1.75,'U',.5],[2,'D',.9],[2.25,'U',.45],[2.5,'M',.5],[3,'D',.8],[3.5,'M',.55],[3.75,'U',.5]]}
};

// Una cuerda pulsada (Karplus-Strong mejorado): más brillante, afinada exacto y con su propio color por cuerda
function cuerdaPulsada(sr, midi, semilla){
  let sem = semilla || (midi * 7919 + 13); const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  const dur = midi < 52 ? 3.2 : 2.4, L = Math.round(sr * dur), out = new Float32Array(L);
  const S = midi < 50 ? 0.42 : midi < 58 ? 0.34 : 0.28;           // pérdida de agudos (menor = más brillante)
  const T60 = midi < 50 ? 6 : midi < 58 ? 5 : 4.2;             // segundos hasta apagarse
  const g = Math.pow(10, -3 / (T60 * f));                           // pérdida por vuelta
  const D = sr / f - S, N = Math.floor(D - 0.2), fr = D - N;        // retardo exacto (afinación)
  const C = (1 - fr) / (1 + fr);
  // excitación: ruido + "punto de pulsación" cerca del puente (da el timbre de cuerda)
  const ex = new Float32Array(N); for(let i = 0; i < N; i++) ex[i] = azar() * 2 - 1;
  const pp = Math.max(1, Math.round(N * 0.14)), lin = new Float32Array(N);
  for(let i = 0; i < N; i++) lin[i] = ex[i] - 0.9 * ex[(i - pp + N) % N];
  let m = 0; for(let i = 0; i < N; i++) m += lin[i]; m /= N;
  for(let i = 0; i < N; i++) lin[i] -= m;
  let idx = 0, prev = 0, apX = 0, apY = 0;
  for(let i = 0; i < L; i++){
    const cur = lin[idx], nxt = lin[(idx + 1) % N];
    let y = g * ((1 - S) * cur + S * nxt);
    const a = C * y + apX - C * apY; apX = y; apY = a;               // ajuste fino de afinación
    out[i] = cur;
    lin[idx] = a; idx = (idx + 1) % N;
    prev = cur;
  }
  const atk = Math.round(sr * 0.002); for(let i = 0; i < atk; i++) out[i] *= i / atk;
  for(let i = 0; i < 400; i++) out[L - 1 - i] *= i / 400;
  return out;
}

// Sonidos de guitarra: grabaciones reales nota por nota (FreePats) o la cuerda sintética de respaldo
const SONIDOS = {
  acero: {n: 'Acero (brillante)', carpeta: 'muestras/acero/', g: 1.3},
  nylon: {n: 'Nylon (cálida)', carpeta: 'muestras/nylon/', g: 2.0},
  sintetica: {n: 'Sintética', carpeta: ''}
};

function Guitarra(ctx){
  const sr = ctx.sampleRate, cache = new Map();
  const salida = ctx.createGain(); salida.gain.value = 0.8;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -8; comp.ratio.value = 2.5; comp.attack.value = 0.005;
  comp.connect(salida); salida.connect(ctx.destination);
  // cadena de la cuerda sintética (cuerpo de madera + brillo)
  const cuerpo = ctx.createBiquadFilter(); cuerpo.type = 'peaking'; cuerpo.frequency.value = 200; cuerpo.Q.value = 0.8; cuerpo.gain.value = 2.5;
  const brillo = ctx.createBiquadFilter(); brillo.type = 'peaking'; brillo.frequency.value = 2500; brillo.Q.value = 0.7; brillo.gain.value = 2;
  cuerpo.connect(brillo); brillo.connect(comp);
  // cadena de las grabaciones: agudos +3 dB (3–6 kHz) y una sala de madera muy corta (12 %)
  const entradaM = ctx.createGain();
  const agudos = ctx.createBiquadFilter(); agudos.type = 'highshelf'; agudos.frequency.value = 4000; agudos.gain.value = 3;
  const sala = ctx.createConvolver(), salaG = ctx.createGain(); salaG.gain.value = 0.12;
  { const L = Math.floor(sr * 0.35), ir = ctx.createBuffer(2, L, sr); let sem = 3;
    const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647 * 2 - 1;
    for(let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for(let i = 0; i < L; i++) d[i] = az() * Math.exp(-i / (sr * 0.07)); }
    sala.buffer = ir; }
  entradaM.connect(agudos); agudos.connect(comp); agudos.connect(sala); sala.connect(salaG); salaG.connect(comp);
  // 🎚 rasgueo y punteo van por caminos separados: cada uno con su volumen y sus 6 cuerdas (el punteo no corta al rasgueo ni al revés)
  const via = v => { const m = ctx.createGain(), k = ctx.createGain(); m.gain.value = k.gain.value = v; m.connect(entradaM); k.connect(cuerpo); return {m, k, cu: new Array(6).fill(null)}; };
  const VR = via(1), VP = via(1), vivas = new Set();
  function volumen(ras, pun){ for(const [V, v] of [[VR, ras], [VP, pun]]) if(v != null) for(const n of [V.m, V.k]) n.gain.setTargetAtTime(v, ctx.currentTime, 0.015); }
  const sonando = VR.cu;
  let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  let tipo = 'sintetica', muestras = null, cargando = null;
  // carga las grabaciones (una vez por sonido); mientras tanto suena la sintética
  function sonido(t, base){
    if(!SONIDOS[t]) t = 'acero';
    tipo = t;
    if(t === 'sintetica'){ muestras = null; return Promise.resolve(true); }
    const mios = cargando && cargando.t === t ? cargando : (cargando = {t, p: (async () => {
      const url = (base || '') + SONIDOS[t].carpeta;
      const mapa = await (await fetch(url + 'mapa.json')).json();
      const m = new Map();
      await Promise.all(mapa.notas.map(async k => {
        try{ const b = await (await fetch(url + k + '.ogg')).arrayBuffer(); m.set(k, await ctx.decodeAudioData(b)); }catch(e){}
      }));
      if(!m.size) throw new Error('sin muestras');
      return m;
    })()});
    return mios.p.then(m => { if(tipo === t) muestras = m; return true; }).catch(() => { if(tipo === t) muestras = null; cargando = null; return false; });
  }
  function nota(midi){
    if(cache.has(midi)) return cache.get(midi);
    const d = cuerdaPulsada(sr, midi), buf = ctx.createBuffer(1, d.length, sr);
    buf.getChannelData(0).set(d);
    cache.set(midi, buf); return buf;
  }
  // la grabación más cercana (sin estirar más de 3 semitonos)
  function grabacion(midi){
    if(!muestras) return null;
    let mejor = null, dist = 99;
    for(const k of muestras.keys()){ const d = Math.abs(k - midi); if(d < dist || (d === dist && k > midi)){ dist = d; mejor = k; } }
    return dist <= 3 ? {buf: muestras.get(mejor), vel: Math.pow(2, (midi - mejor) / 12)} : null;
  }
  function pulsar(cuerda, midi, t, fuerza, apagada, V){
    V = V || VR; const prev = V.cu[cuerda];
    if(prev){ try{ prev.g.gain.cancelScheduledValues(t); prev.g.gain.setTargetAtTime(0, t, 0.015); prev.s.stop(t + 0.1); }catch(e){} }
    const s = ctx.createBufferSource(), g = ctx.createGain();
    const gr = grabacion(midi);
    let fin = null;
    if(apagada){                                   // nota apagada: suena un instante, sin brillo
      fin = ctx.createBiquadFilter(); fin.type = 'lowpass'; fin.frequency.value = 900; fin.Q.value = 0.5;
    }
    if(gr){ s.buffer = gr.buf; s.playbackRate.value = gr.vel; g.gain.value = fuerza * (SONIDOS[tipo].g || 1.5); }
    else { s.buffer = nota(midi); g.gain.value = fuerza; }
    s.connect(g);
    const destino = gr ? V.m : V.k;
    if(fin){ g.connect(fin); fin.connect(destino); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(0, t + 0.03, 0.025); }
    else g.connect(destino);
    s.start(t);
    if(fin) s.stop(t + 0.2);
    const voz = {s, g, V}; vivas.add(voz); s.onended = () => { vivas.delete(voz); try{ g.disconnect(); if(fin) fin.disconnect(); }catch(e){} };
    V.cu[cuerda] = apagada ? null : voz;
  }
  // golpe con la mano en la tapa de la guitarra (madera grave + chasquido)
  function tapa(t, fuerza){
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(75, t + 0.045);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(fuerza * 1.6, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g); g.connect(VR.k); o.start(t); o.stop(t + 0.08);
    const n = Math.floor(sr * 0.02), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    for(let i = 0; i < n; i++) d[i] = (azar() * 2 - 1) * Math.exp(-i / (sr * 0.004));
    const ns = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    ns.buffer = b; bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.9; ng.gain.value = fuerza * 1.2;
    ns.connect(bp); bp.connect(ng); ng.connect(VR.k); ns.start(t);
  }
  // nombre (forma que se toca), dir: 'D' abajo, 'U' arriba, 'B' bajo, 'P1'..'P3' una cuerda aguda (punteo); lento = rasgueo despacio
  function rasguear(nombre, dir, t, fuerza, cej, lento, retraso){
    const fo = forma(nombre); if(!fo) return;
    t = Math.max(t, ctx.currentTime); fuerza = (fuerza == null ? 1 : fuerza) * 0.3;
    const usadas = [0, 1, 2, 3, 4, 5].filter(c => fo.t[c] >= 0);
    const toca = (c, cuando, f) => pulsar(c, CUERDAS[c] + fo.t[c] + (cej || 0), cuando, f);
    if(dir === 'B'){ toca(usadas[0], t, fuerza); return; }
    if(dir === 'B2'){ toca(usadas[Math.min(1, usadas.length - 1)], t, fuerza); return; }   // bajo alterno
    if(Array.isArray(dir)){ let k = 0; for(const i of dir){ const c = usadas[Math.min(i, usadas.length - 1)]; if(c != null) toca(c, t + k * (retraso || 0), fuerza * (0.95 + azar() * 0.1)); k++; } return; } // fingerstyle: cuerdas con los dedos
    const barrido = (cuerdas, cuando, paso, f, apagada) => { let dt = 0; for(const c of cuerdas){ pulsar(c, CUERDAS[c] + fo.t[c] + (cej || 0), cuando + dt, f * (0.9 + azar() * 0.2), apagada); dt += paso; } };
    const agudas = usadas.slice(-4);
    if(dir === 'M'){ callar(t, 0.01); barrido(usadas.slice(0, 3), t, 0.008, fuerza * 0.7, true); return; }       // apagado seco
    if(dir === 'T'){ tapa(t, fuerza); return; }                                                                    // golpe en la tapa
    if(dir === 'F'){ barrido(usadas, t, 0.013, fuerza); barrido(agudas, t + 0.025, 0.01, fuerza * 0.85); return; } // cascada de dedos
    if(dir === 'A'){ barrido(agudas.slice().reverse(), t, 0.011, fuerza * 0.7); barrido(usadas, t + 0.045, 0.01, fuerza); return; } // abanico
    if(dir[0] === 'P'){ const k = +dir.slice(1) || 1, c = usadas[Math.max(1, usadas.length - k)]; if(c != null) toca(c, t, fuerza * 0.9); return; }
    const orden = dir === 'U' ? usadas.filter(c => c >= 2).reverse() : usadas;
    let dt = 0;
    for(const c of orden){
      toca(c, t + dt, fuerza * (dir === 'U' ? 0.75 : 1) * (0.9 + azar() * 0.2));
      dt += lento ? 0.06 : dir === 'U' ? 0.009 : 0.014;
    }
  }
  function callar(t, rapido){ t = t || ctx.currentTime; const k = rapido || 0.03; for(let c = 0; c < 6; c++){ const p = sonando[c]; if(p){ try{ p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, k); p.s.stop(t + k * 10); }catch(e){} sonando[c] = null; } } }
  // calla todo lo que suena y lo que ya estaba programado (cual: 'rasgueo', 'punteo' o nada = todo)
  function callarTodo(cual){ const t = ctx.currentTime; for(const v of [...vivas]){ if(cual && v.V !== (cual === 'rasgueo' ? VR : VP)) continue; try{ v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.02); v.s.stop(t + 0.15); }catch(e){} if(v.V.cu.includes(v)) v.V.cu[v.V.cu.indexOf(v)] = null; } }
  function preparar(nombres, cej){ for(const n of nombres){ const fo = forma(n); if(fo) fo.t.forEach((tr, c) => { if(tr >= 0) nota(CUERDAS[c] + tr + (cej || 0)); }); } }
  // una sola cuerda (para tocar tú en el mástil); muda = cuerda que no va en el acorde
  function cuerda(nombre, c, t, fuerza, cej){
    const fo = forma(nombre); if(!fo || fo.t[c] < 0) return false;
    pulsar(c, CUERDAS[c] + fo.t[c] + (cej || 0), Math.max(t, ctx.currentTime), (fuerza == null ? 1 : fuerza) * 0.3);
    return true;
  }
  return {nota: (midi, t, f, c) => pulsar(c == null ? 5 : c, midi, Math.max(t, ctx.currentTime), (f == null ? 1 : f) * 0.3, false, VP), rasguear, cuerda, callar: callarTodo, volumen, preparar, salida, ctx, sonido, tipo: () => (muestras ? tipo : 'sintetica')};
}

// ---------- 🧠 Rasgueo con IA (modelo de Klangio, ISMIR 2025, Apache-2.0) ----------
// El celular corre el modelo y deja un archivo: int32 cuadros + por cuadro (10 ms) 27 bytes 0–255:
// [↓, ↑, apagado, 24 acordes (12 mayores Do…Si, 12 menores)]. Aquí se sacan los golpes, igual que el código original
// (umbral 0,3, vecinos monótonos de 2 cuadros, corrimiento fino entre cuadros). Salida: [[t, 'D'|'U'|'X', acorde 0–23], …]
function golpesIA(buf, umbral){
  umbral = umbral == null ? 0.3 : umbral;
  const dv = new DataView(buf), nF = dv.getInt32(0, true), u = new Uint8Array(buf, 4, nF * 27), NB = 2;
  const v = (n, k) => u[n * 27 + k] / 255;
  const bin = [new Uint8Array(nF), new Uint8Array(nF), new Uint8Array(nF)], sh = [new Float32Array(nF), new Float32Array(nF), new Float32Array(nF)];
  for(let k = 0; k < 3; k++){
    for(let n = NB; n < nF - NB; n++){
      const x = v(n, k); if(!(x > umbral)) continue;
      let mono = true;
      for(let i = 0; i < NB; i++){ if(v(n - i, k) < v(n - i - 1, k)) mono = false; if(v(n + i, k) < v(n + i + 1, k)) mono = false; }
      if(!mono) continue;
      bin[k][n] = 1;
      const a = v(n - 1, k), b = v(n + 1, k);
      sh[k][n] = a > b ? (b - a) / (x - b) / 2 : (b - a) / (x - a) / 2;
    }
  }
  const res = [], DIR = ['D', 'U', 'X'];
  for(let i = 0; i < nF; i++) for(let k = 0; k < 3; k++){
    if(!bin[k][i] || (i > 0 && bin[k][i - 1])) continue;
    const t = (i + sh[k][i]) / 100, idx = Math.min(nF - 1, Math.round(t * 100));
    let mj = 0, mv = -1; for(let c = 0; c < 24; c++){ const z = u[idx * 27 + 3 + c]; if(z > mv){ mv = z; mj = c; } }
    res.push([Math.round(t * 1000) / 1000, DIR[k], mj, Math.round(u[i * 27 + k] / 2.55) / 100]);   // 4.º: seguridad del golpe (0–1)
  }
  return res;
}
const ACORDES_IA = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'].flatMap((n, i, L) => i ? [] : [...L, ...L.map(x => x + 'm')]);

// ---------- 🎶 Arpegio y punteo sobre el dibujo del acorde (dic 2026) ----------
// Un tramo marcado como arpegio/punteo vuelve a ser rasgueo si los golpes que ve la IA ahí son "seguros" (mediana ≥ 0,70).
// Probado: en grabaciones reales de solo rasgueo, el tiempo marcado como arpegio/punteo baja de 22 % a 5 %;
// en arpegios y melodías casi no cambia (ver pruebas_notas/BITACORA_NOTAS.md).
function tramosConIA(tramos, golpes, umbral, minimo){
  umbral = umbral == null ? 0.70 : umbral; minimo = minimo || 3;
  if(!golpes || !golpes.length || golpes[0][3] == null) return tramos;
  return tramos.map(([a, b, k]) => {
    if(k !== 'arpegio' && k !== 'punteo' && k !== 'fingerstyle') return [a, b, k];
    const f = golpes.filter(g => g[0] >= a && g[0] <= b).map(g => g[3]).sort((x, y) => x - y);
    if(f.length < minimo) return [a, b, k];
    const med = f.length % 2 ? f[f.length >> 1] : (f[f.length / 2 - 1] + f[f.length / 2]) / 2;
    return [a, b, med >= (k === 'fingerstyle' ? Math.max(umbral, 0.8) : umbral) ? 'rasgueo' : k];
  });
}
// 🎵 Punteo de verdad (21 dic 2026): TODAS las notas que toca la guitarra, juntas cuando van juntas y con su fuerza.
// Antes se guardaba una sola nota por ataque y solo en algunas frases: sonaba 1 de cada 8 y parecían notas al azar.
// → [[segundos, midi, null, null, 0, fuerza 0–1], …]
// golpes: los de la IA; oye mejor CUÁNDO se ataca. Ponen las notas en su momento exacto y rescatan ataques con notas suaves (así no quedan huecos en el ritmo).
function notasTocadas(on, nT, golpes, um, rel, oct, seg, su){
  um = um || 160; rel = rel || 0.8; oct = oct || 1.1; seg = seg || 0.4; su = su || 60; const ev = [], ult = new Float64Array(88).fill(-9), r = [];
  for(let t = 1; t < nT - 1; t++) for(let f = 0; f < 88; f++){
    const v = on[t * 88 + f]; if(v >= um && v > on[(t - 1) * 88 + f] && v >= on[(t + 1) * 88 + f]) ev.push([t, f + 21, v]);
  }
  for(let i = 0; i < ev.length;){
    let j = i + 1; while(j < ev.length && ev[j][0] - ev[i][0] <= 4) j++;                // ≤ 46 ms: se tocan juntas
    const g = ev.slice(i, j).sort((a, b) => b[2] - a[2]), mx = g[0][2], q = []; i = j;
    for(const e of g){
      if(e[1] < 40 || e[1] > 88 || e[2] < mx * rel || q.length > 5 || q.some(x => x[1] === e[1])) continue;
      if(g.some(b => b[1] < e[1] && [12, 19, 24, 28].includes(e[1] - b[1]) && b[2] >= e[2] * 0.75)) continue;   // eco de una nota más grave
      if(g.some(b => b[1] === e[1] + 12 && b[2] >= e[2] * oct)) continue;                     // sombra una octava abajo
      q.push(e);
    }
    const t = Math.round(tiempoCuadro(g[0][0]) * 1000) / 1000;
    for(const e of q.sort((a, b) => a[1] - b[1])){ if(t - ult[e[1] - 21] < 0.07) continue; ult[e[1] - 21] = t; r.push([t, e[1], null, null, 0, Math.round(e[2] / 2.55) / 100]); }
  }
  const H = (golpes || []).filter(h => h[3] >= seg), PCT = nT / tiempoCuadro(nT); if(H.length < 8) return r;   // PCT: cuadros por segundo
  const T = H.map(h => h[0]), con = new Uint8Array(T.length);
  for(const n of r){ const j = cercano(T, n[0]); if(Math.abs(T[j] - n[0]) <= 0.055){ n[0] = T[j]; con[j] = 1; } }
  for(let j = 0; j < T.length; j++){
    if(con[j]) continue; let mj = null;
    const k0 = Math.round(T[j] * PCT);
    for(let t = Math.max(1, k0 - 7); t < Math.min(nT - 1, k0 + 8); t++){ if(Math.abs(tiempoCuadro(t) - T[j]) > 0.055) continue;
      for(let m = 40; m <= 84; m++){ const v = on[t * 88 + m - 21]; if(v >= su && (!mj || v > mj[1])) mj = [m, v]; } }
    if(mj) r.push([T[j], mj[0], null, null, 0, Math.round(mj[1] / 2.55) / 100]);
  }
  r.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return r.filter((n, i) => !(i && r[i - 1][0] === n[0] && r[i - 1][1] === n[1]));
}
// Notas guardadas en poco espacio (~7 letras cada una): el respaldo no crece
function empacarNotas(N){ let u = 0, s = []; for(const n of N){ const t = Math.round(n[0] * 1000); s.push((t - u).toString(36) + '.' + (n[1] * 10 + Math.min(9, Math.floor((n[5] || 0) * 10))).toString(36)); u = t; } return s.join(' '); }
function abrirNotas(s){ let t = 0; return s ? s.split(' ').map(x => { const [a, b] = x.split('.'), k = parseInt(b, 36); t += parseInt(a, 36); return [t / 1000, Math.floor(k / 10), null, null, 0, (k % 10 + 0.5) / 10]; }).filter(n => num(n[0]) && num(n[1])) : []; }
// Notas que suenan juntas: cada una en su propia cuerda (si dos caen en la misma, la segunda pasa a la de al lado)
function lugaresGrupo(ms, nombre, cej, tr){
  const uso = new Set(), R = new Array(ms.length).fill(null);
  ms.map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]).forEach(([m, i]) => {
    let l = lugarNota(m, nombre, cej, tr); if(!l) return;
    if(uso.has(l.c)){ const x = m + (tr || 0) - (cej || 0); let k = null;
      for(let c = 0; c < 6; c++){ const t = x - CUERDAS[c]; if(!uso.has(c) && t >= 0 && t <= 12 && (!k || t < k.traste)) k = {c, traste: t, enForma: false, dentro: t <= 4, dedo: 0}; }
      if(!k) return; l = k; }
    uso.add(l.c); R[i] = l;
  });
  return R;
}
// Flechas corregidas a mano: cambia, agrega o quita un golpe
function corregirGolpes(g, F){
  const r = g.filter(h => !F.some(f => Math.abs(f[0] - h[0]) <= 0.06));
  for(const [t, d] of F) if(d) r.push([t, d, 0, 1]); return r.sort((a, b) => a[0] - b[0]);
}
// ¿Rasgueo o dedos? Lo dice la seguridad de la IA alrededor (±3 s). Medido: rasgueo real 0,67–0,85; guitarra con dedos 0,47–0,62.
// modo (lo elige Jorge por canción, su oído manda): 'ras' todo rasgueo · 'dedos' nada · 'dos' rasgueo y punteo a la vez
function tramosReales(tramos, H, umbral, modo){
  if(modo && H && H.length > 3){
    if(modo === 'dedos') return (tramos || []).map(x => [x[0], x[1], x[2] === 'rasgueo' ? 'fingerstyle' : x[2]]);
    const o = []; for(const h of H){ if(h[3] != null && h[3] < 0.35) continue; const u = o[o.length - 1]; if(u && h[0] - u[1] < 3.2) u[1] = h[0] + 0.3; else o.push([Math.max(0, h[0] - 0.05), h[0] + 0.3, modo !== 'ras' ? 'mixto' : 'rasgueo']); }
    return o;
  }
  if(!H || H.length < 4 || H[0][3] == null) return tramos || [];
  umbral = umbral || 0.66; const R = [];
  let a = 0, b = 0;
  for(const h of H){
    while(H[a][0] < h[0] - 3) a++; while(b < H.length && H[b][0] <= h[0] + 3) b++;
    const c = H.slice(a, b).map(x => x[3]).sort((x, y) => x - y); if(c.length < 3 || c[c.length >> 1] < umbral) continue;
    const u = R[R.length - 1]; if(u && h[0] - u[1] < 3.2){ u[1] = h[0]; u[3]++; } else R.push([h[0], h[0], 'rasgueo', 1]);
  }
  const S = R.filter(x => x[3] >= 4 && x[1] - x[0] >= 4).map(x => [Math.max(0, x[0] - 0.05), x[1] + 0.3, 'rasgueo']);
  // Donde duda pero hay golpes seguidos (≥ 1 por segundo, 6 s o más): rasgueo con la melodía encima. Mejor eso que una canción sin rasgueo (Jorge, 22 dic 2026)
  const D = []; for(const h of H){ if(h[3] < 0.4 || S.some(x => h[0] >= x[0] && h[0] <= x[1])) continue; const u = D[D.length - 1]; if(u && h[0] - u[1] < 2.5 && !S.some(x => x[0] > u[1] && x[0] < h[0])){ u[1] = h[0]; u[3]++; } else D.push([h[0], h[0], 'mixto', 1]); }
  for(const x of D) if(x[1] - x[0] >= 6 && x[3] >= x[1] - x[0]) S.push([Math.max(0, x[0] - 0.05), x[1] + 0.2, 'mixto']);
  S.sort((x, y) => x[0] - y[0]); const o = S.slice();
  for(const [p, q, k] of tramos || []){                       // lo demás: dedos
    let t = p; for(const s of S){ if(s[1] <= t || s[0] >= q) continue; if(s[0] > t + 0.05) o.push([t, s[0], k === 'rasgueo' ? 'fingerstyle' : k]); t = Math.max(t, s[1]); }
    if(q > t + 0.05) o.push([t, q, k === 'rasgueo' ? 'fingerstyle' : k]);
  }
  return o.sort((x, y) => x[0] - y[0]);
}
// Dónde se toca una nota (midi como suena en la canción) con la forma que se ve dibujada.
// nombre = acorde dibujado; cej = cejilla; tr = transportar (la nota se corre igual que los acordes).
// Devuelve {c: cuerda 0–5 (0 = 6.ª, la más grave), traste (relativo a la cejilla), enForma, dentro (se ve en el dibujo), dedo}
// ---------- 🔊 Notas sueltas que suenan (arpegio y punteo) ----------
// L: [[t, midi], …] ordenadas; tramos: [[t0, t1, 'rasgueo'|'arpegio'|'punteo'], …].
const esRas = k => k === 'rasgueo' || k === 'mixto';
const TEC_NOTAS = {mixto: 1, arpegio: 1, punteo: 1, fingerstyle: 1, partitura: 1};
function enTramoNotas(tramos, t, margen){
  const m = margen == null ? 0.2 : margen;
  for(const x of tramos || []) if(TEC_NOTAS[x[2]] && t >= x[0] - m && t <= x[1] + m) return true;
  return false;
}
// las notas con desde < t <= hasta que caen en un tramo de arpegio o punteo (cada una sale una sola vez)
// Las notas del punteo caen en el pulso (cuartos de tiempo, o tercios si ahí calzan mejor): se corren como mucho 60 ms
function notasAlPulso(L, plan){
  if(!L || !L.length || !plan || !plan.medidos) return L;
  const P = L.map(n => plan.pos(n[0])), er = k => { let e = 0; for(const p of P) e += Math.abs(p * k - Math.round(p * k)) / k; return e / P.length; }, k = er(3) < er(4) * 0.8 ? 3 : 4;
  const R = L.map((n, i) => { const t = plan.tiempo(Math.round(P[i] * k) / k); if(Math.abs(t - n[0]) > 0.06) return n; const c = n.slice(); c[0] = Math.max(0, t); return c; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return R.filter((n, i) => !(i && Math.abs(R[i - 1][0] - n[0]) < 0.004 && R[i - 1][1] === n[1]));
}
function notasParaSonar(L, tramos, desde, hasta){
  const r = []; if(!L || !L.length) return r;
  let lo = 0, hi = L.length;
  while(lo < hi){ const md = (lo + hi) >> 1; if(L[md][0] <= desde) lo = md + 1; else hi = md; }
  for(let i = lo; i < L.length && L[i][0] <= hasta; i++) {
    if(!enTramoNotas(tramos, L[i][0])) continue;
    if(tramos.length && tramos.some(x => x[2] === 'mixto' && L[i][0] >= x[0] && L[i][0] <= x[1])){          // encima del rasgueo, solo la melodía: la nota más aguda y clara
      if(L[i][1] < 57 || (L[i][5] || 1) < 0.75 || (L[i + 1] && L[i + 1][0] - L[i][0] < 0.004)) continue;
    }
    r.push(L[i]);
  }
  return r;
}

// ---------- 📄 Partituras y tablaturas (MusicXML: Flat, MuseScore, Guitar Pro…) ----------
// leerMusicXML(doc) → {titulo, tempo, notas: [[tiempo en negras, midi que suena, cuerda c (0 = Mi grave) | null, traste | null, duración en negras]]}
// Usa la tablatura (cuerda y traste) cuando la trae; si no, la nota escrita con su transposición (la guitarra se escribe 1 octava arriba).
const AFINACION = [40, 45, 50, 55, 59, 64];
function leerMusicXML(doc){
  const hijos = (el, nom) => el ? Array.from(el.childNodes || []).filter(x => x.nodeName === nom) : [];
  const uno = (el, nom) => hijos(el, nom)[0] || null;
  const txt = (el, nom) => { const x = nom ? uno(el, nom) : el; return x ? (x.textContent || '').trim() : ''; };
  const num = (el, nom, d) => { const v = parseFloat(txt(el, nom)); return isFinite(v) ? v : d; };
  const raiz = doc.documentElement;
  if(!raiz || (raiz.nodeName !== 'score-partwise')) throw new Error(raiz && raiz.nodeName === 'score-timewise' ? 'partitura «timewise»: expórtala como MusicXML normal' : 'no es un archivo MusicXML');
  const titulo = txt(uno(raiz, 'work'), 'work-title') || txt(raiz, 'movement-title') || '';
  const partes = hijos(raiz, 'part');
  if(!partes.length) throw new Error('la partitura no tiene partes');
  // elegir la parte de guitarra: la que trae tablatura, si no la que tiene más notas
  const conTab = partes.filter(pt => pt.getElementsByTagName('fret').length > 0);
  const nombres = {}; for(const sp of Array.from(raiz.getElementsByTagName('score-part'))) nombres[sp.getAttribute('id')] = txt(sp, 'part-name');
  const cand = conTab.length ? conTab : partes.filter(pt => /guit|gtr|guitarra/i.test(nombres[pt.getAttribute('id')] || '')).concat(partes);
  const parte = cand.reduce((a, b) => b.getElementsByTagName('note').length > a.getElementsByTagName('note').length && !conTab.length ? b : a, cand[0]);
  const PASO = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  let div = 1, oct = 0, cromat = 0, tempo = 0, afin = AFINACION.slice();
  let t = 0, tAnt = 0; const notas = [], ligadas = new Map();
  for(const comp of hijos(parte, 'measure')){
    let tC = t, maxT = t;
    for(const el of Array.from(comp.childNodes || [])){
      const n = el.nodeName;
      if(n === 'attributes'){
        div = num(el, 'divisions', div);
        const tr = uno(el, 'transpose'); if(tr){ oct = num(tr, 'octave-change', 0); cromat = num(tr, 'chromatic', 0); }
        const sd = uno(el, 'staff-details');
        if(sd){ const ls = hijos(sd, 'staff-tuning'); if(ls.length >= 4){ const L = []; for(const st of ls){ const ln = +st.getAttribute('line'); L[ln - 1] = 12 * (num(st, 'tuning-octave', 4) + 1) + PASO[txt(st, 'tuning-step')] + num(st, 'tuning-alter', 0); } if(L.length === 6 && L.every(isFinite)) afin = L; } }
      } else if(n === 'direction' || n === 'sound'){
        const so = n === 'sound' ? el : uno(el, 'sound'); if(so && so.getAttribute('tempo') && !tempo) tempo = +so.getAttribute('tempo');
        const mt = el.getElementsByTagName && el.getElementsByTagName('per-minute')[0]; if(mt && !tempo) tempo = parseFloat(mt.textContent);
      } else if(n === 'backup'){ tC -= num(el, 'duration', 0) / div; }
      else if(n === 'forward'){ tC += num(el, 'duration', 0) / div; maxT = Math.max(maxT, tC); }
      else if(n === 'note'){
        const d = num(el, 'duration', 0) / div, acorde = !!uno(el, 'chord'), gracia = !!uno(el, 'grace');
        if(gracia) continue;
        const ini = acorde ? tAnt : tC;
        if(!acorde){ tAnt = tC; tC += d; maxT = Math.max(maxT, tC); }
        if(uno(el, 'rest')) continue;
        const pi = uno(el, 'pitch'); let midi = null;
        if(pi) midi = 12 * (num(pi, 'octave', 4) + 1) + PASO[txt(pi, 'step')] + num(pi, 'alter', 0) + 12 * oct + cromat;
        let c = null, tr = null;
        const tec = el.getElementsByTagName('technical')[0];
        if(tec){ const cs = num(tec, 'string', NaN), fr = num(tec, 'fret', NaN); if(cs >= 1 && cs <= 6 && fr >= 0){ c = 6 - cs; tr = fr; midi = afin[cs <= afin.length ? 6 - cs : 0] + fr; } }
        if(midi == null) continue;
        // ligaduras: la nota que continúa no se vuelve a tocar; se alarga la anterior
        const ties = Array.from(el.getElementsByTagName('tie')).map(x => x.getAttribute('type'));
        const k = midi + '|' + c;
        if(ties.includes('stop') && ligadas.has(k)){ const nAnt = ligadas.get(k); nAnt[4] += d; if(!ties.includes('start')) ligadas.delete(k); continue; }
        const nota = [Math.round(ini * 1e6) / 1e6, midi, c, tr, d]; notas.push(nota);
        if(ties.includes('start')) ligadas.set(k, nota);
      }
    }
    t = Math.max(maxT, tC);
  }
  notas.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {titulo, tempo: tempo || 0, notas, negras: Math.round(t * 1e6) / 1e6};
}
// ---------- 🎹 MIDI (.mid / .midi: MuseScore, Flat, Guitar Pro, páginas de MIDI) ----------
// leerMIDI(bytes) → igual que leerMusicXML: {titulo, tempo, notas: [[negras, midi, null, null, duración en negras]], negras, pistas, elegida}
// El MIDI no trae cuerda ni traste: la app los elige con lugarNota. Se usan las pistas de guitarra (programas 25–32);
// si no hay, la que se llama guitarra; si no, la pista con más notas que no sea batería (canal 10) ni bajo.
function leerMIDI(u8){
  if(!(u8 instanceof Uint8Array)) u8 = new Uint8Array(u8);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), dec = new TextDecoder('latin1');
  const cad = (i, n) => String.fromCharCode(u8[i], u8[i + 1], u8[i + 2], u8[i + 3]);
  let p = 0;
  // algunos .mid vienen envueltos en RIFF (RMID)
  if(cad(0) === 'RIFF' && u8.length > 20){ for(let i = 12; i + 8 <= u8.length; ){ const id = cad(i), tam = dv.getUint32(i + 4, true); if(id === 'data'){ p = i + 8; break; } i += 8 + tam + (tam & 1); } }
  if(u8.length < p + 14 || cad(p) !== 'MThd') throw new Error('no es un archivo MIDI');
  const nPistas = dv.getUint16(p + 10), division = dv.getUint16(p + 12);
  if(division & 0x8000) throw new Error('MIDI con tiempo SMPTE: expórtalo de nuevo como MIDI normal');
  const tpb = division || 480;
  p += 8 + dv.getUint32(p + 4);
  const grupos = new Map(), nombres = [], tempos = []; let titulo = '';
  for(let k = 0; k < nPistas && p + 8 <= u8.length; k++){
    if(cad(p) !== 'MTrk'){ p += 8 + dv.getUint32(p + 4); k--; continue; }
    const fin = Math.min(u8.length, p + 8 + dv.getUint32(p + 4)); let i = p + 8, t = 0, run = 0;
    const prog = new Array(16).fill(0), abiertas = new Map();
    const vlq = () => { let v = 0, b; do{ b = u8[i++]; v = (v << 7) | (b & 0x7f); }while(b & 0x80 && i < fin); return v; };
    const cerrar = (ch, nt) => { const L = abiertas.get(ch * 128 + nt); if(L && L.length){ const n = L.shift(); n[4] = Math.max(1, t - n[0]); } };
    while(i < fin){
      t += vlq(); let st = u8[i];
      if(st & 0x80){ i++; if(st < 0xf0) run = st; } else st = run;
      if(st === 0xff){ const tipo = u8[i++], ln = vlq(), d = u8.subarray(i, i + ln); i += ln;
        if(tipo === 0x03){ nombres[k] = dec.decode(d).trim(); if(!titulo && k === 0) titulo = nombres[k]; }
        else if(tipo === 0x51 && ln === 3) tempos.push([t, (d[0] << 16) | (d[1] << 8) | d[2]]);
        else if(tipo === 0x2f) break;
        continue; }
      if(st === 0xf0 || st === 0xf7){ i += vlq(); continue; }
      const tipo = st & 0xf0, ch = st & 0x0f;
      if(tipo === 0xc0){ prog[ch] = u8[i++]; continue; }
      if(tipo === 0xd0){ i++; continue; }
      const a = u8[i++], b = u8[i++];
      if(tipo === 0x90 && b > 0){
        const g = k + '|' + ch; if(!grupos.has(g)) grupos.set(g, {pista: k, canal: ch, prog: prog[ch], notas: []});
        const n = [t, a, null, null, 0, g]; grupos.get(g).notas.push(n);
        const kk = ch * 128 + a; if(!abiertas.has(kk)) abiertas.set(kk, []); abiertas.get(kk).push(n);
      } else if(tipo === 0x80 || tipo === 0x90) cerrar(ch, a);
    }
    for(const L of abiertas.values()) for(const n of L) if(!n[4]) n[4] = tpb;   // notas sin apagar: 1 negra
    p = fin;
  }
  const G = Array.from(grupos.values()).filter(g => g.canal !== 9 && g.notas.length);
  for(const g of G) g.nombre = nombres[g.pista] || '';
  if(!G.length) throw new Error('el MIDI no tiene notas (solo batería o vacío)');
  const esGuit = g => g.prog >= 24 && g.prog <= 31, esBajo = g => g.prog >= 32 && g.prog <= 39 || /bajo|bass/i.test(g.nombre);
  let elegidos = G.filter(esGuit);
  if(!elegidos.length) elegidos = G.filter(g => /guit|gtr|chitarra|guitarra/i.test(g.nombre));
  if(!elegidos.length){ const sinBajo = G.filter(g => !esBajo(g)); elegidos = [(sinBajo.length ? sinBajo : G).reduce((a, b) => b.notas.length > a.notas.length ? b : a)]; }
  const notas = [];
  for(const g of elegidos) for(const n of g.notas){
    let m = n[1]; while(m < 40) m += 12; while(m > 88) m -= 12;   // fuera del mástil: se sube o baja de octava
    notas.push([Math.round(n[0] / tpb * 1e6) / 1e6, m, null, null, Math.round(n[4] / tpb * 1e6) / 1e6]);
  }
  notas.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // la misma nota dos veces en el mismo momento (dos pistas iguales) se toca una vez
  const unicas = notas.filter((n, i) => !(i && Math.abs(notas[i - 1][0] - n[0]) < 1e-6 && notas[i - 1][1] === n[1]));
  tempos.sort((a, b) => a[0] - b[0]);
  const INSTR = x => x >= 24 && x <= 31 ? 'guitarra' : x >= 32 && x <= 39 ? 'bajo' : x <= 7 ? 'piano' : x >= 16 && x <= 23 ? 'órgano/armónica' : x >= 40 && x <= 51 ? 'cuerdas' : x >= 52 && x <= 54 ? 'voz/coro' : x >= 56 && x <= 79 ? 'viento' : 'instrumento ' + (x + 1);
  // 🎹 MIDI solo: todas las notas con su altura real (para que suene como la grabación) y los cambios de tempo
  const todas = [];
  for(const g of G) for(const n of g.notas) todas.push([Math.round(n[0] / tpb * 1e6) / 1e6, n[1], Math.round(n[4] / tpb * 1e6) / 1e6]);
  todas.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {titulo, tempo: tempos.length ? Math.round(60e6 / tempos[0][1]) : 0, notas: unicas, todas,
    tempos: tempos.map(x => [x[0] / tpb, x[1]]),
    negras: unicas.length ? Math.max(...unicas.map(n => n[0] + n[4])) : 0,
    pistas: G.map(g => ({nombre: g.nombre, instrumento: INSTR(g.prog), canal: g.canal + 1, notas: g.notas.length, elegida: elegidos.includes(g)})),
    elegida: elegidos.map(g => g.nombre || INSTR(g.prog)).join(' + ')};
}
// 🎹 MIDI solo (sin la canción en audio): el mapa negras → segundos sale exacto de los cambios de tempo del MIDI.
// Devuelve anclas [[negras, segundos], …] para negrasASeg (entre dos anclas el tempo es parejo).
function anclasMIDI(P){
  const T = (P.tempos || []).filter(x => x[1] > 0).sort((a, b) => a[0] - b[0]);
  const an = [[0, 0]]; let q = 0, s = 0, us = 500000;   // sin tempo: 120 negras por minuto (lo que dice la norma MIDI)
  for(const [qt, u] of T){ if(qt > q){ s += (qt - q) * us / 1e6; q = qt; an.push([q, s]); } us = u; }
  const fin = Math.max(q + 1, (P.negras || 0) + 8);
  an.push([fin, s + (fin - q) * us / 1e6]);
  return an;
}
// Audio de la canción a partir del MIDI (sonido de piano sencillo), para que la app la pueda tocar, sacar sus acordes y correr la autopista.
// notas: [[segundos, midi, duración en segundos]]. Devuelve Float32Array mono. ceder(): pausa para no trabar la pantalla.
async function sonarMIDI(notas, sr, ceder){
  sr = sr || 22050;
  const fin = notas.reduce((m, n) => Math.max(m, n[0] + Math.min(n[2], 6) + 1.2), 0) + 0.5;
  const out = new Float32Array(Math.ceil(fin * sr));
  let t0 = Date.now();
  for(let k = 0; k < notas.length; k++){
    const [t, m, d] = notas[k], f = 440 * Math.pow(2, (m - 69) / 12);
    const i0 = Math.round(t * sr), suelta = Math.max(0.12, Math.min(d, 6)), rel = 0.35;
    const n = Math.min(out.length - i0, Math.round((suelta + rel) * sr)); if(n <= 0) continue;
    const T60 = Math.max(0.8, 4.5 - (m - 40) * 0.06);           // las graves suenan más tiempo, como en el piano
    const amp = 0.22 * (m < 48 ? 0.85 : m > 84 ? 0.7 : 1);
    for(let h = 1; h <= 6; h++){
      const fh = f * h * (1 + 0.0004 * h * h); if(fh > sr * 0.45) break;
      const a = amp / Math.pow(h, 1.4);
      const dec = Math.exp(-6.9078 * (1 + 0.7 * (h - 1)) / (T60 * sr));   // armónicos agudos se apagan antes
      const w = 2 * Math.PI * fh / sr, cw = Math.cos(w), sw = Math.sin(w);
      let x = 0, y = 1, g = a;                                   // oscilador que gira (sin llamar a Math.sin en cada muestra)
      const iS = Math.round(suelta * sr), relF = Math.exp(-6.9078 / (rel * sr)), ata = Math.round(0.004 * sr);
      for(let i = 0; i < n; i++){
        const nx = x * cw + y * sw; y = y * cw - x * sw; x = nx;
        g *= dec; if(i > iS) g *= relF;
        out[i0 + i] += x * g * (i < ata ? i / ata : 1);
      }
    }
    if(ceder && Date.now() - t0 > 12){ await ceder(); t0 = Date.now(); }
  }
  let pico = 0; for(let i = 0; i < out.length; i++){ const v = Math.abs(out[i]); if(v > pico) pico = v; }
  if(pico > 0){ const g = 0.89 / pico; for(let i = 0; i < out.length; i++) out[i] *= g; }
  return out;
}
// WAV de 16 bits mono
function wavDe(f, sr){
  const b = new ArrayBuffer(44 + f.length * 2), v = new DataView(b), e = (o, s) => { for(let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  e(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); e(8, 'WAVE'); e(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); e(36, 'data'); v.setUint32(40, f.length * 2, true);
  for(let i = 0; i < f.length; i++) v.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(f[i] * 32767))), true);
  return b;
}
// Juntar la partitura con la grabación: ataques de la partitura (en negras) contra notas oídas [[segundos, midi], …].
// Alineamiento dinámico (DTW) por nota: premia la misma nota o su octava; el resultado es un mapa monótono negras → segundos.
function alinearPartitura(P, oidas, opc){
  opc = opc || {};
  const A = []; for(const n of P){ const u = A[A.length - 1]; if(u && Math.abs(u[0] - n[0]) < 1e-6) u[1].push(n[1]); else A.push([n[0], [n[1]]]); }
  const O = []; for(const n of oidas){ const u = O[O.length - 1]; if(u && n[0] - u[0] < 0.045) u[1].push(n[1]); else O.push([n[0], [n[1]]]); }
  if(A.length < 4 || O.length < 4) return null;
  const nA = A.length, nO = O.length, INF = 1e9;
  // costo por grupo: qué parte de las notas coincide (la octava vale poco). Una nota oída de más baja la coincidencia:
  // así una cuerda que sigue sonando y se «vuelve a oír» con la nota siguiente no engaña.
  const costo = (a, o) => { let k = 0, extra = 0; for(const x of a[1]){ let m = 0; for(const y of o[1]){ const d = Math.abs(x - y); if(d === 0){ m = 1; break; } if(d % 12 === 0) m = 0.4; } k += m; }
    for(const y of o[1]) if(!a[1].some(x => x === y || Math.abs(x - y) % 12 === 0)) extra++;
    return (1 - k / a[1].length) + 0.1 * Math.min(3, extra); };
  // banda: la grabación puede ir entre la mitad y el doble de rápido que lo escrito
  const D = new Float32Array((nA + 1) * (nO + 1)).fill(INF), Pq = new Uint8Array((nA + 1) * (nO + 1));
  const W = nO + 1; D[0] = 0; for(let j = 1; j <= nO; j++){ D[j] = 0.2 * j; Pq[j] = 2; }   // se puede empezar más tarde (introducción)
  for(let i = 1; i <= nA; i++) for(let j = 1; j <= nO; j++){
    const c = costo(A[i - 1], O[j - 1]);
    const m = D[(i - 1) * W + j - 1] + c, s1 = D[(i - 1) * W + j] + 0.7, s2 = D[i * W + j - 1] + 0.35;   // 1 = emparejar, 2 = nota oída de más, 3 = nota de la partitura que no se oyó
    if(m <= s1 && m <= s2){ D[i * W + j] = m; Pq[i * W + j] = 1; } else if(s2 <= s1){ D[i * W + j] = s2; Pq[i * W + j] = 2; } else { D[i * W + j] = s1; Pq[i * W + j] = 3; }
  }
  let j = 1; for(let k = 1; k <= nO; k++) if(D[nA * W + k] < D[nA * W + j]) j = k;   // se puede terminar antes (final)
  let i = nA; const pares = [];
  while(i > 0 && j > 0){ const p = Pq[i * W + j]; if(p === 1){ if(costo(A[i - 1], O[j - 1]) < 0.5) pares.push([A[i - 1][0], O[j - 1][0]]); i--; j--; } else if(p === 2) j--; else i--; }
  pares.reverse();
  if(pares.length < 4) return null;
  // limpiar: recta robusta con las vecinas (±5 pares) en tiempo real; el tempo no salta un tresillo de golpe
  const limpiar = L0 => {
    const r = [];
    for(let k = 0; k < L0.length; k++){
      const xs = [], ys = [];
      for(let q = Math.max(0, k - 5); q <= Math.min(L0.length - 1, k + 5); q++) if(q !== k){ xs.push(L0[q][0]); ys.push(L0[q][1]); }
      if(xs.length < 3) continue;
      const pend = []; for(let u = 0; u < xs.length; u++) for(let w = u + 1; w < xs.length; w++) if(xs[w] - xs[u] > 0.3) pend.push((ys[w] - ys[u]) / (xs[w] - xs[u]));
      if(!pend.length) continue;
      pend.sort((x, y) => x - y); const m = pend[pend.length >> 1];
      if(!(m > 0)) continue;
      const res = xs.map((x, u) => ys[u] - m * (x - L0[k][0])).sort((x, y) => x - y), pred = res[res.length >> 1];
      if(Math.abs(L0[k][1] - pred) < 0.06){ const u = r[r.length - 1]; if(!u || (L0[k][0] > u[0] && L0[k][1] > u[1])) r.push([L0[k][0], L0[k][1]]); }
    }
    return r;
  };
  let an = limpiar(pares);
  if(an.length < 4) return null;
  // 2.ª y 3.ª pasada: con el mapa, cada ataque de la partitura busca su nota oída más cercana (±150 ms) y se vuelve a limpiar
  for(let pasada = 0; pasada < 2; pasada++){
    const cand = [];
    for(const a of A){
      const pr = negrasASeg(an, a[0]); let mejor = null, dm = 0.15;
      let lo = 0, hi = O.length; while(lo < hi){ const md = (lo + hi) >> 1; if(O[md][0] < pr - 0.15) lo = md + 1; else hi = md; }
      for(let k = lo; k < O.length && O[k][0] <= pr + 0.15; k++) if(costo(a, O[k]) < 0.5 && Math.abs(O[k][0] - pr) < dm){ dm = Math.abs(O[k][0] - pr); mejor = O[k]; }
      if(mejor) cand.push([a[0], mejor[0]]);
    }
    const nuevas = limpiar(cand);
    if(nuevas.length >= Math.max(4, an.length * 0.5)) an = nuevas;
  }
  // huecos sin anclas (el tempo cambió muy rápido y la recta las descartó): se rellenan con los pares del primer alineamiento
  // que queden en orden entre los dos extremos y con un tempo razonable (entre la mitad y el doble del general)
  const g = (an[an.length - 1][1] - an[0][1]) / Math.max(1e-6, an[an.length - 1][0] - an[0][0]), lleno = [];
  for(let k = 0; k < an.length; k++){
    lleno.push(an[k]);
    const b = an[k + 1]; if(!b || b[0] - an[k][0] <= 1.5) continue;
    let u = an[k];
    for(const p of pares) if(p[0] > u[0] && p[0] < b[0] && p[1] > u[1] && p[1] < b[1]){
      const r1 = (p[1] - u[1]) / (p[0] - u[0]), r2 = (b[1] - p[1]) / (b[0] - p[0]);
      if(r1 > g * 0.5 && r1 < g * 2 && r2 > g * 0.5 && r2 < g * 2){ lleno.push(p); u = p; }
    }
  }
  return {anclas: lleno, emparejadas: lleno.length, de: nA};
}
// negras → segundos con las anclas (interpola; fuera de ellas sigue el tempo de los extremos)
function negrasASeg(an, b){
  if(!an || !an.length) return b;
  const n = an.length;
  const ext = (p, q) => p[1] + (b - p[0]) * (q[1] - p[1]) / (q[0] - p[0]);
  if(b <= an[0][0]) return n > 1 ? ext(an[0], an[Math.min(n - 1, 4)]) : an[0][1];
  if(b >= an[n - 1][0]) return n > 1 ? ext(an[Math.max(0, n - 5)], an[n - 1]) : an[n - 1][1];
  let lo = 0, hi = n - 1; while(hi - lo > 1){ const md = (lo + hi) >> 1; if(an[md][0] <= b) lo = md; else hi = md; }
  return ext(an[lo], an[hi]);
}

// ---------- 🖐 Practicar por partes ----------
// ¿La nota es del pulgar (bajo: cuerdas 6-5-4) o de los dedos (melodía)? l = lugarNota(…) o null; m = nota que suena.
function parteDeNota(l, m){ return (l ? l.c <= 2 : m <= 52) ? 'bajo' : 'melodia'; }
function sonaParte(partes, l, m){ return !partes || partes === 'dos' || parteDeNota(l, m) === partes; }
// Pedazo para repetir: desde un poquito antes de t, n compases de 4 golpes.
function pedazoRepetir(t, bpm, compases, dur){
  const b = Math.max(40, Math.min(220, bpm || 90)), largo = compases * 4 * 60 / b;
  let a = Math.max(0, t - 0.15), z = a + largo;
  if(dur && z > dur){ z = dur; a = Math.max(0, z - largo); }
  return [a, z];
}

function lugarNota(midi, nombre, cej, tr){
  const f = forma(nombre); cej = cej || 0;
  const m = midi + (tr || 0) - cej;                     // altura relativa a la cejilla
  if(f){
    for(let c = 0; c < 6; c++) if(f.t[c] >= 0 && CUERDAS[c] + f.t[c] === m) return {c, traste: f.t[c], enForma: true, dentro: true, dedo: f.d ? f.d[c] : 0};
  }
  const us = f ? f.t.filter(x => x > 0) : [], mn = us.length ? Math.min(...us) : 1, mx = us.length ? Math.max(...us) : 1;
  const base = mx <= 4 ? 1 : mn, lo = base === 1 ? 0 : base, hi = base + 4;
  let mejor = null;
  for(let c = 0; c < 6; c++){
    const t = m - CUERDAS[c]; if(t < 0 || t > 15) continue;
    const dist = t >= lo && t <= hi ? 0 : Math.min(Math.abs(t - lo), Math.abs(t - hi));
    const costo = dist * 10 + t * 0.1 - (t === 0 ? 0.05 : 0);
    if(!mejor || costo < mejor.costo) mejor = {c, traste: t, costo, dentro: dist === 0};
  }
  return mejor ? {c: mejor.c, traste: mejor.traste, enForma: false, dentro: mejor.dentro, dedo: 0} : null;
}

// ---------- 🎼 Arpegios y escalas ----------
// Entrada: los "ataques" de cada nota que da el modelo Basic Pitch (Spotify), 86 cuadros por segundo × 88 notas (0–255).
// Salida: pasajes {t0, t1, tipo: 'escala'|'arpegio'|'punteo', nombre, notas: [[t, midi], …]}.
const NOTA_ES = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
const ESCALAS = [
  {n: 'pentatónica menor', i: [0, 3, 5, 7, 10]},
  {n: 'pentatónica mayor', i: [0, 2, 4, 7, 9]},
  {n: 'de blues', i: [0, 3, 5, 6, 7, 10]},
  {n: 'mayor', i: [0, 2, 4, 5, 7, 9, 11]},
  {n: 'menor', i: [0, 2, 3, 5, 7, 8, 10]},
  {n: 'menor armónica', i: [0, 2, 3, 5, 7, 8, 11]}
];
function tiempoCuadro(k){                     // igual que basic_pitch.note_creation.model_frames_to_time
  const off = (256 / 22050) * (172 - 43844 / 256) + 0.0018;
  return k * 256 / 22050 - off * Math.floor(k / 172);
}
// la línea de notas sueltas (una por ataque) y los rasgueos
function lineaNotas(on, nT){
  const ev = [];
  for(let t = 1; t < nT - 1; t++) for(let f = 0; f < 88; f++){
    const v = on[t * 88 + f];
    if(v >= 90 && v > on[(t - 1) * 88 + f] && v >= on[(t + 1) * 88 + f]) ev.push([t, f, v]);
  }
  const grupos = [];
  for(const e of ev){ const g = grupos[grupos.length - 1]; if(g && e[0] - g[g.length - 1][0] <= 4) g.push(e); else grupos.push([e]); }
  const notas = [], rasgueos = [];
  for(const g of grupos){
    let b = g[0]; for(const e of g) if(e[2] > b[2]) b = e;
    const fuertes = g.filter(e => e[2] >= 153).length;
    // dic 2026: el momento es el de la nota más fuerte (antes era el inicio del grupo y salía ~80 ms antes:
    // probado con guitarra real, aciertos de 80 % → 89 % en arpegios y 85 % → 95 % en melodías)
    const t = tiempoCuadro(fuertes >= 6 ? g[0][0] : b[0]);
    if(fuertes >= 6) rasgueos.push(t);
    else if(b[2] >= 153) notas.push([t, b[1] + 21]);
  }
  return {notas, rasgueos};
}
function acordeEn(seg, t){ let k = -1; for(let i = 0; i < seg.length; i++){ if(seg[i][0] <= t + 0.05) k = i; else break; } return k >= 0 ? seg[k][1] : 'N'; }
function tonosAcorde(n){
  const p = partes(n); if(!p || p.r < 0) return null;
  const int = p.suf === 'm' || p.suf === 'm7' ? [0, 3, 7] : [0, 4, 7];
  if(p.suf === '7' || p.suf === 'm7') int.push(10); if(p.suf === 'maj7') int.push(11);
  return int.map(x => (p.r + x) % 12);
}
function nombreEscala(notas, seg){
  const pcs = [...new Set(notas.map(n => n[1] % 12))];
  const primera = notas[0][1] % 12;
  let baja = notas[0][1]; for(const n of notas) if(n[1] < baja) baja = n[1];
  const ac = partes(acordeEn(seg, notas[0][0]));
  let mejor = null;
  for(let r = 0; r < 12; r++) for(const e of ESCALAS){
    const set = e.i.map(x => (r + x) % 12), fuera = pcs.filter(p => !set.includes(p)).length;
    if(fuera > (pcs.length >= 6 ? 1 : 0)) continue;
    let pts = -fuera * 3 - e.i.length * 0.4;
    if(r === primera) pts += 2; if(r === baja % 12) pts += 2;
    if(ac && ac.r === r) pts += 1.5 + ((ac.suf === 'm') === (e.n.includes('menor')) ? 1 : 0);
    if(!mejor || pts > mejor.pts) mejor = {pts, r, e};
  }
  return mejor ? `Escala ${mejor.e.n} de ${NOTA_ES[mejor.r]}` : 'Escala';
}
function pasajes(on, nT, seg){
  seg = seg || [];
  const {notas, rasgueos} = lineaNotas(on, nT);
  // frases: notas seguidas, sin rasgueo en medio y sin silencios largos
  const frases = []; let fr = [], ir = 0;
  for(const n of notas){
    while(ir < rasgueos.length && rasgueos[ir] < n[0]) ir++;
    const hubo = fr.length && rasgueos.some(r => r > fr[fr.length - 1][0] && r < n[0]);
    if(fr.length && (n[0] - fr[fr.length - 1][0] > 1.2 || hubo)){ frases.push(fr); fr = []; }
    fr.push(n);
  }
  if(fr.length) frases.push(fr);
  const out = [];
  const pasos = ns => { let k = 0; for(let i = 1; i < ns.length; i++){ const d = Math.abs(ns[i][1] - ns[i - 1][1]); if(d >= 1 && d <= 2) k++; } return ns.length > 1 ? k / (ns.length - 1) : 0; };
  for(const f of frases){
    if(f.length < 4) continue;
    const pcs = new Set(f.map(n => n[1] % 12));
    const t1 = f[f.length - 1][0] + 0.3;
    if(pasos(f) >= 0.6 && pcs.size >= 4){
      const sube = f[f.length - 1][1] > f[0][1], mx = Math.max(...f.map(n => n[1])), mn = Math.min(...f.map(n => n[1]));
      const vuelta = f[0][1] === mn && f[f.length - 1][1] === mn ? ' (sube y baja)' : f[0][1] === mx && f[f.length - 1][1] === mx ? ' (baja y sube)' : sube ? ' (subiendo)' : ' (bajando)';
      out.push({t0: f[0][0], t1, tipo: 'escala', nombre: nombreEscala(f, seg) + vuelta, notas: f});
      continue;
    }
    // arpegios: por cada acorde, si casi todas las notas son del acorde y saltan (no van de a pasos)
    const trozos = []; let tr = null;
    for(const n of f){ const a = acordeEn(seg, n[0]); if(!tr || tr.a !== a){ tr = {a, ns: []}; trozos.push(tr); } tr.ns.push(n); }
    const nombres = []; let enAc = 0;
    for(const x of trozos){
      const tonos = tonosAcorde(x.a); if(!tonos) continue;
      const k = x.ns.filter(n => tonos.includes(n[1] % 12)).length;
      enAc += k; if(k >= Math.max(2, x.ns.length * 0.7) && !nombres.includes(x.a)) nombres.push(x.a);
    }
    if(enAc >= f.length * 0.75 && pasos(f) < 0.5 && nombres.length){
      out.push({t0: f[0][0], t1, tipo: 'arpegio', nombre: (nombres.length > 1 ? 'Arpegios: ' : 'Arpegio de ') + nombres.join(' – '), notas: f});
    } else {
      out.push({t0: f[0][0], t1, tipo: 'punteo', nombre: 'Punteo (melodía nota por nota)', notas: f});
    }
  }
  // juntar pedazos seguidos del mismo tipo (una escala que sube y luego baja, arpegios de varios acordes)
  const junto = [];
  for(const p of out){
    const u = junto[junto.length - 1];
    const base = x => x.nombre.replace(/ \(.*\)$/, '');
    if(u && u.tipo === p.tipo && p.t0 - u.t1 < 3 && (p.tipo !== 'escala' || base(u) === base(p))){
      u.notas = u.notas.concat(p.notas); u.t1 = p.t1;
      if(p.tipo === 'escala'){ const f = u.notas, mn = Math.min(...f.map(n => n[1])), mx = Math.max(...f.map(n => n[1]));
        u.nombre = base(u) + (f[0][1] === mn || f[0][1] === mx ? (f[0][1] === mn ? ' (sube y baja)' : ' (baja y sube)') : ''); }
      if(p.tipo === 'arpegio'){ const ns = [...new Set((u.nombre.replace(/^Arpegios?: |^Arpegio de /, '') + ' – ' + p.nombre.replace(/^Arpegios?: |^Arpegio de /, '')).split(' – '))];
        u.nombre = (ns.length > 1 ? 'Arpegios: ' : 'Arpegio de ') + ns.join(' – '); }
    } else junto.push(Object.assign({}, p));
  }
  return junto;
}
// ---------- 🎸 Técnica en toda la canción: rasgueo / punteo / arpegio (dic 2026) ----------
// Con los mismos ataques de Basic Pitch. Un rasgueo es un grupo de 3+ notas que empiezan casi juntas
// (en menos de ~0,1 s); su dirección sale del orden: si las graves suenan primero es ↓ (abajo), si las agudas, ↑.
// Notas sueltas: arpegio si casi todas son del acorde y saltan entre cuerdas; punteo si van de a pasos (melodía).
// Salida: {tramos: [[t0, t1, 'rasgueo'|'punteo'|'arpegio'], …], golpes: [[t, 'D'|'U'], …]}
function eventosTecnica(on, nT, suave){
  const ev = [];
  for(let t = 1; t < nT - 1; t++) for(let f = 0; f < 88; f++){
    const v = on[t * 88 + f];
    if(v >= 90 && v > on[(t - 1) * 88 + f] && v >= on[(t + 1) * 88 + f]) ev.push([t, f, v]);
  }
  const grupos = [];
  for(const e of ev){ const g = grupos[grupos.length - 1]; if(g && e[0] - g[0][0] <= 9 && e[0] - g[g.length - 1][0] <= 4) g.push(e); else grupos.push([e]); }
  const notas = [], golpes = [];
  for(const g of grupos){
    // una nota sola trae "ecos" (octava, quinta) en el mismo instante; un rasgueo reparte sus notas en varios instantes
    const fuertes = g.filter(e => e[2] >= 140);
    if(!fuertes.length) continue;
    const cuadros = new Set(fuertes.map(e => e[0]));
    const ancho = fuertes[fuertes.length - 1][0] - fuertes[0][0];
    const t = tiempoCuadro(g[0][0]);
    if(suave ? (cuadros.size >= 2 || fuertes.length >= 4) : (cuadros.size >= 3 && ancho >= 3)){
      // dirección: en cada instante, la nota más grave que entra; si van subiendo de tono es ↓ (de la 6.ª a la 1.ª)
      const pri = [...cuadros].sort((x, y) => x - y).map(k => Math.min(...fuertes.filter(e => e[0] === k).map(e => e[1])));
      let sube = 0, baja = 0; for(let k = 1; k < pri.length; k++){ if(pri[k] > pri[k - 1]) sube++; else if(pri[k] < pri[k - 1]) baja++; }
      // además, el ↓ casi siempre trae las cuerdas graves (6.ª y 5.ª) y el ↑ solo las agudas
      const grave = Math.min(...fuertes.map(e => e[1])) + 21;
      const pts = (sube - baja) + (grave <= 47 ? 1.5 : grave >= 52 ? -1.5 : 0);
      golpes.push([t, pts < 0 ? 'U' : 'D']);
    } else {
      let b = fuertes[0]; for(const e of fuertes) if(e[2] > b[2]) b = e;
      notas.push([tiempoCuadro(b[0]), b[1] + 21]);
    }
  }
  notas.sort((a, b) => a[0] - b[0]);
  return {notas, golpes};
}
// 🖐 Fingerstyle: el pulgar toca bajos sueltos y los otros dedos notas agudas sueltas (no todas a la vez como el rasgueo).
// Junta los ataques en grupos (≤ 35 ms) y quita los "ecos" del modelo (octava, 12.ª, doble octava sobre otra nota del grupo).
// Devuelve [[t, notasReales, notaMasGrave], …].
function gruposDedos(on, nT, fuerza){
  fuerza = fuerza || 120;
  const ev = [];
  for(let t = 1; t < nT - 1; t++) for(let f = 0; f < 88; f++){
    const v = on[t * 88 + f];
    if(v >= fuerza && v > on[(t - 1) * 88 + f] && v >= on[(t + 1) * 88 + f]) ev.push([t, f + 21]);
  }
  const G = [];
  for(const e of ev){ const g = G[G.length - 1]; if(g && e[0] - g.t1 <= 3) { g.n.push(e[1]); g.t1 = e[0]; } else G.push({t0: e[0], t1: e[0], n: [e[1]]}); }
  return G.map(g => {
    const n = [...new Set(g.n)].sort((a, b) => a - b), reales = n.filter(m => !n.some(b => b < m && [12, 19, 24].includes(m - b)));
    return [tiempoCuadro(g.t0), reales.length, n[0]];
  });
}
// Probado con canciones sintéticas (travis, fingerstyle con melodía, p-i-m-a, rasgueo, melodía) y Shape of My Heart: pruebas_fingerstyle/
// Todas las notas atacadas (sin los ecos de octava/12.ª del modelo): [[segundos, midi], …] — para juntar con partituras
function ataquesNotas(on, nT, fuerza){
  fuerza = fuerza || 110; const ev = [];
  for(let t = 1; t < nT - 1; t++) for(let f = 0; f < 88; f++){
    const v = on[t * 88 + f];
    if(v >= fuerza && v > on[(t - 1) * 88 + f] && v >= on[(t + 1) * 88 + f]) ev.push([t, f + 21, v]);
  }
  const r = [];
  for(let i = 0; i < ev.length; i++){
    const [t, m, v] = ev[i]; let eco = false;
    for(let k = i - 12; k <= i + 12 && !eco; k++){ const e = ev[k]; if(!e || e === ev[i] || Math.abs(e[0] - t) > 2) continue; if(e[1] < m && [12, 19, 24].includes(m - e[1]) && e[2] >= v * 0.6) eco = true; }
    if(!eco) r.push([Math.round(tiempoCuadro(t) * 1000) / 1000, m]);
  }
  return r;
}
function esFingerstyle(G, t, V){
  let picados = 0, bajos = 0, agudos = 0, todos = 0;
  for(const [tg, k, lo] of G){
    if(tg < t - V) continue; if(tg > t + V) break;
    todos++;
    if(k <= 3){ picados++; if(lo <= 52) bajos++; else if(lo >= 55) agudos++; }
  }
  if(todos < 5) return false;
  return picados / todos >= 0.6 && bajos >= 2 && agudos >= 3 && bajos / todos >= 0.15;
}

function tecnicas(on, nT, seg){
  seg = seg || [];
  const {notas, golpes} = eventosTecnica(on, nT), suave = eventosTecnica(on, nT, true);
  const dur = tiempoCuadro(nT), PASO = 0.25, V = 1.5, et = [];
  const cuenta = (L, t) => { let k = 0; for(const x of L){ if(x[0] > t + V) break; if(x[0] >= t - V) k++; } return k; };
  let iN = 0, iG = 0;
  const GD = gruposDedos(on, nT); let iD = 0;
  for(let t = 0; t < dur; t += PASO){
    while(iD < GD.length && GD[iD][0] < t - V) iD++;
    while(iN < notas.length && notas[iN][0] < t - V) iN++;
    while(iG < golpes.length && golpes[iG][0] < t - V) iG++;
    const ns = []; for(let k = iN; k < notas.length && notas[k][0] <= t + V; k++) ns.push(notas[k]);
    let nG = 0; for(let k = iG; k < golpes.length && golpes[k][0] <= t + V; k++) nG++;
    let tipo = '';
    const gS = cuenta(suave.golpes, t), nS = cuenta(suave.notas, t);
    if(esFingerstyle(GD.slice(iD, iD + 80), t, V)) tipo = 'fingerstyle';
    else if(nG >= 2 && (nG >= ns.length * 0.4 || gS >= nS * 1.5)) tipo = 'rasgueo';
    else if(ns.length >= 3){
      let pasos = 0, saltos = 0, enAc = 0, conAc = 0;
      for(let k = 1; k < ns.length; k++){ const d0 = Math.abs(ns[k][1] - ns[k - 1][1]) % 12, d = Math.min(d0, 12 - d0); if(d >= 1 && d <= 2) pasos++; else if(d >= 3) saltos++; }
      for(const n of ns){ const to = tonosAcorde(acordeEn(seg, n[0])); if(to){ conAc++; if(to.includes(n[1] % 12)) enAc++; } }
      const pcs = new Set(ns.map(n => n[1] % 12)).size;
      const rP = pasos / Math.max(1, ns.length - 1), rS = saltos / Math.max(1, ns.length - 1);
      const delAc = conAc ? enAc / conAc : (pcs <= 4 ? 0.8 : 0.4);
      tipo = (rP < 0.45 && rS >= 0.45 && delAc >= 0.65) ? 'arpegio' : 'punteo';
    }
    et.push(tipo);
  }
  // suavizar: el tipo que más se repite alrededor (±1 s)
  const W = 4, liso = et.map((_, i) => {
    const c = {}; for(let k = Math.max(0, i - W); k <= Math.min(et.length - 1, i + W); k++) c[et[k]] = (c[et[k]] || 0) + 1;
    let m = et[i]; for(const k in c) if(c[k] > (c[m] || 0)) m = k; return m;
  });
  let tramos = [];
  for(let i = 0; i < liso.length; i++){
    const u = tramos[tramos.length - 1], t0 = i * PASO;
    if(u && u[2] === liso[i]) u[1] = t0 + PASO; else tramos.push([t0, t0 + PASO, liso[i]]);
  }
  // tramos muy cortos (menos de 2 s) se juntan con el vecino
  for(let pas = 0; pas < 3; pas++){
    const out = [];
    for(let i = 0; i < tramos.length; i++){
      const x = tramos[i];
      if(x[1] - x[0] < 2 && x[2] && out.length && i < tramos.length - 1 && out[out.length - 1][2] === tramos[i + 1][2]){ out[out.length - 1][1] = tramos[i + 1][1]; i++; continue; }
      const u = out[out.length - 1];
      if(u && u[2] === x[2]) u[1] = x[1]; else out.push(x.slice());
    }
    tramos = out;
  }
  tramos = tramos.filter(x => x[2]).map(x => [Math.round(x[0] * 100) / 100, Math.round(x[1] * 100) / 100, x[2]]);
  // dentro de las partes de rasgueo se buscan los golpes con una regla más suave (los ↑ tocan menos cuerdas y más rápido)
  const ras = tramos.filter(x => x[2] === 'rasgueo');
  const g2 = eventosTecnica(on, nT, true).golpes.filter(g => ras.some(x => g[0] >= x[0] - 0.2 && g[0] <= x[1] + 0.2));
  return {tramos, golpes: g2.map(g => [Math.round(g[0] * 100) / 100, g[1]])};
}
// dónde tocar cada nota en la guitarra (cuerda 0 = 6.ª grave … 5 = 1.ª aguda), cerca de donde va la mano
function digitar(notas){
  let mano = null; const res = [];
  for(const [, m] of notas){
    let mejor = null;
    for(let c = 0; c < 6; c++){
      const tr = m - CUERDAS[c]; if(tr < 0 || tr > 15) continue;
      const costo = mano == null ? tr * 0.3 : Math.abs(tr - mano) + (tr === 0 ? -0.5 : 0) + (tr > mano + 4 ? 3 : 0);
      if(!mejor || costo < mejor.costo) mejor = {c, tr, costo};
    }
    if(!mejor) mejor = {c: m < 40 ? 0 : 5, tr: -1};
    res.push([mejor.c, mejor.tr]);
    if(mejor.tr > 0) mano = mano == null ? mejor.tr : mano * 0.6 + mejor.tr * 0.4;
  }
  return res;
}
function nombreNota(m){ return NOTA_ES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); }

// ---------- 🎸 Plan de rasgueo de TODA la canción (21 dic 2026) ----------
// Una sola lista de golpes, de principio a fin: la usan el sonido, las flechas ↓↑ y la hoja de compases, así nunca se contradicen.
//  - la rejilla de golpes se completa (inicio, final y huecos) → el rasgueo no se queda vacío ni se corta;
//  - donde no se detectó acorde se mantiene el anterior;
//  - la forma se decide por compás escuchando los golpes de la guitarra (con memoria: no cambia por un compás raro);
//  - en punteos, solos y arpegios no se decide nada nuevo: sigue la misma base.
const num = x => typeof x === 'number' && isFinite(x);
function rejillaCompleta(golpes, dur, bpm, inicio){
  const G0 = (golpes || []).filter(num), G = [], map = new Map();
  if(G0.length < 9){ const p = 60 / (bpm || 90), t0 = inicio || 0, n = Math.ceil(t0 / p); for(let k = -n; t0 + k * p <= dur + p; k++) G.push(t0 + k * p); return {G, per: p, i0: n, medidos: false}; }
  const ds = G0.slice(1).map((g, i) => g - G0[i]).sort((a, b) => a - b), per = Math.max(0.2, ds[ds.length >> 1]);
  const antes = Math.ceil(G0[0] / per); for(let k = antes; k > 0; k--) G.push(G0[0] - k * per);
  G.push(G0[0]); map.set(0, G.length - 1);
  for(let i = 1; i < G0.length; i++){
    const u = G[G.length - 1], d = G0[i] - u; if(d < per * 0.45) continue;             // golpe repetido
    const n = d > per * 1.6 ? Math.round(d / per) : 1; for(let k = 1; k < n; k++) G.push(u + d * k / n);   // hueco: se rellena parejo
    G.push(G0[i]); map.set(i, G.length - 1);
  }
  while(G[G.length - 1] <= dur + per) G.push(G[G.length - 1] + per);
  return {G, per, i0: antes, map, medidos: true};
}
function relojRejilla(G){
  const n = G.length, d0 = G[1] - G[0], d1 = G[n - 1] - G[n - 2];
  return {
    pos: t => { if(t <= G[0]) return (t - G[0]) / d0; if(t >= G[n - 1]) return n - 1 + (t - G[n - 1]) / d1;
      let lo = 0, hi = n - 1; while(hi - lo > 1){ const m = (lo + hi) >> 1; if(G[m] <= t) lo = m; else hi = m; } return lo + (t - G[lo]) / (G[lo + 1] - G[lo]); },
    tiempo: b => { if(b <= 0) return G[0] + b * d0; if(b >= n - 1) return G[n - 1] + (b - n + 1) * d1; const j = Math.floor(b); return G[j] + (b - j) * (G[j + 1] - G[j]); }
  };
}
const esBajo = d => d === 'B' || d === 'B2' || Array.isArray(d);
// ¿los golpes de un compás se parecen a esta forma? 0–1 (cuenta los que faltan, los que sobran y la dirección)
function parecido(H, ev){
  let r = 0, w = 0, m = 0;
  const igual = (h, d) => (h === 'X') === (d === 'M') && (h === 'X' || (h === 'U') === (d === 'U')) ? 1 : 0.35;
  for(const [b, d, f] of ev){ let mj = 0; for(const h of H) if(Math.abs(h[0] - b) < 0.13) mj = Math.max(mj, igual(h[1], d)); r += mj * f * (esBajo(d) ? 0.9 : 1); w += f; }   // un bajo suelto no se distingue de un ↓: se prefiere ↓
  for(const h of H){ let mj = 0; for(const [b, d] of ev) if(Math.abs(h[0] - b) < 0.13) mj = Math.max(mj, igual(h[1], d)); m += mj; }
  const R = r / w, P = m / H.length; const F = R + P ? 2 * R * P / (R + P) : 0; return F * F;
}
const extender = (P, comp) => { const o = []; for(let k = 0; k < comp; k += P.comp) for(const e of P.g) if(e[0] + k < comp) o.push([e[0] + k, e[1], e[2]]); return o; };
const PASOS_C = [0, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1];
// forma propia de la canción: los golpes que se repiten en 3 de cada 4 compases
function formaPropia(Hs, comp){
  const c = new Map();
  for(const H of Hs){ const ya = new Set(); for(const [p, d] of H){ const e = Math.floor(p + 0.12), r = p - e; let q = 0; for(const x of PASOS_C) if(Math.abs(x - r) < Math.abs(q - r)) q = x;
    const k = Math.round((e + q) % comp * 12); if(ya.has(k)) continue; ya.add(k); const o = c.get(k) || {D: 0, U: 0, X: 0}; o[d]++; c.set(k, o); } }
  const g = [];
  for(const [k, o] of c){ const n = o.D + o.U + o.X; if(n < Hs.length * 0.75) continue; const d = o.X > o.D && o.X > o.U ? 'M' : o.U > o.D ? 'U' : 'D';
    g.push([k / 12, d, d === 'M' ? 0.6 : k === 0 ? 1 : k % 12 === 0 ? 0.85 : 0.6]); }
  return g.sort((a, b) => a[0] - b[0]);
}
function flechasDe(P){ return P.g.map(e => Array.isArray(e[1]) ? '•' : e[1] === 'U' ? '↑' : e[1] === 'M' ? '✕' : '↓').join(''); }
// Elige la forma de cada compás (Viterbi): cambia solo si la nueva calza mejor durante varios compases; sin información, sigue la misma
function formasPorCompas(H, info, comp, base){
  const E = Object.entries(PATRONES).filter(([k, p]) => !p.sinSug && k !== 'punteo' && (comp === 3 ? p.comp === 3 : p.comp !== 3)).map(([k, p]) => ({k, P: p, ev: extender(p, comp), menos: 0}));
  const con = []; for(let i = 0; i < H.length; i++) if(info[i]) con.push(i);
  if(con.length < 2) return null;
  const firmas = new Set();
  for(let i = 0; i + 4 <= con.length && firmas.size < 8; i += 2){
    const B = con.slice(i, i + 4); if(B[3] - B[0] > 6) continue;
    let mj = 0; for(const e of E){ let s = 0; for(const b of B) s += parecido(H[b], e.ev) - e.menos; mj = Math.max(mj, s / 4); }
    if(mj >= 0.74) continue;
    const g = formaPropia(B.map(b => H[b]), comp); if(g.length < 2) continue;
    const f = g.map(x => x[0].toFixed(2) + x[1]).join(); if(firmas.has(f)) continue; firmas.add(f);
    E.push({k: 'propio' + firmas.size, P: {n: '', comp, g, propio: true}, ev: g, menos: 0.04});
  }
  const CAMBIO = 0.9, nE = E.length, atras = [];
  let V = E.map(e => e.k === base ? 0.05 : 0);
  for(let i = 0; i < H.length; i++){
    let m = 0; for(let s = 1; s < nE; s++) if(V[s] > V[m]) m = s;
    const at = new Int16Array(nE), W = new Array(nE);
    for(let s = 0; s < nE; s++){ const c = V[m] - CAMBIO; if(i > 0 && c >= V[s] - 1e-9){ W[s] = c; at[s] = m; } else { W[s] = V[s]; at[s] = s; } if(info[i]) W[s] += parecido(H[i], E[s].ev) - E[s].menos; }
    atras.push(at); V = W;
  }
  let s = 0; for(let k = 1; k < nE; k++) if(V[k] > V[s]) s = k;
  const r = new Array(H.length); for(let i = H.length - 1; i >= 0; i--){ r[i] = E[s]; s = atras[i][s]; }
  return r;
}
// 🥁 Un guitarrista repite un patrón: cada compás se compara con todos y toma lo que hacen la mayoría de los que se le parecen.
// Así se van los golpes falsos, vuelven los que no se oyeron y todo cae parejo en el pulso (con el balance propio de la canción).
function patronParejo(C, tipo, comp, cuando){
  const claro = new Uint8Array(C.length), Q = comp * 4, n = C.length, V = [], ds = Array.from({length: Q}, () => []);
  for(let i = 0; i < n; i++){ const v = new Array(Q).fill(null); if(tipo[i]) for(const x of C[i]){ let q = Math.round(x[3] * 4); if(q < 0 || q >= Q) continue; ds[q].push(x[3] - q / 4); if(!v[q] || x[4] > v[q][4]) v[q] = x; } V.push(v); }
  const corr = ds.map(L => { if(L.length < 4) return 0; L.sort((a, b) => a - b); const m = L[L.length >> 1]; return Math.abs(m) <= 0.1 ? m : 0; });
  const par = (a, b) => { let y = 0, o = 0; for(let q = 0; q < Q; q++){ if(a[q] && b[q]) y++; if(a[q] || b[q]) o++; } return o ? y / o : 0; };
  for(let i = 0; i < n; i++){
    if(tipo[i] !== 'r' || C[i].length < 2) continue;
    const L = []; for(let j = 0; j < n; j++){ if(tipo[j] !== 'r') continue; const p = j === i ? 1 : par(V[i], V[j]); L.push([p * p * (Math.abs(i - j) <= 4 ? 1.5 : 1), j]); }
    L.sort((a, b) => b[0] - a[0]); const K = L.slice(0, 13); if(K.length < 4 || K.reduce((s, x) => s + Math.sqrt(x[0] / (Math.abs(i - x[1]) <= 4 ? 1.5 : 1)), 0) / K.length < 0.7) continue;   // sin patrón claro: no se inventa
    let W = 0; for(const x of K) W += x[0]; const R = [];
    for(let q = 0; q < Q; q++){
      let w = 0, f = 0, c = 0; const d = {D: 0, U: 0, M: 0}; for(const [p, j] of K){ const x = V[j][q]; if(!x) continue; w += p; f += p * x[2]; c += p * x[4]; d[x[1]] += p * x[4]; }
      if(w < W * 0.5) continue; const m = d.M > d.D + d.U ? 'M' : d.D >= d.U ? 'D' : 'U', b = q / 4 + corr[q];
      R.push([Math.max(0, cuando(i, b)), m, f / w, b, c / w]);
    }
    if(R.length){ C[i].splice(0, C[i].length, ...R); claro[i] = 1; }
  }
  return claro;
}
// Golpes reales por compás. Devuelve {C: [[t, ↓↑✕, fuerza]…] por compás, f: forma que se muestra, dedos}
function rasgueoReal(TG, TR, notas, pos, tiempo, fase, comp, m0, n, dur, sug, fix){
  const ras = TR.filter(x => esRas(x[2])), L = notas || [], C = Array.from({length: n}, () => []), tipo = new Array(n).fill('');
  let suma = 0; for(const x of ras) suma += x[1] - x[0];
  let tocada = 0; for(const x of TR) tocada += x[1] - x[0];
  const dedos = suma < Math.max(8, tocada * 0.15); if(dedos) for(let i = ras.length - 1; i >= 0; i--) if(ras[i][1] - ras[i][0] < 7) ras.splice(i, 1);   // un ratito suelto en una canción de dedos no es rasgueo
  // 1) golpes seguros, uno por momento (si hay ↓ y ↑ a la vez, el más seguro)
  const G = []; let r = 0;
  for(const g of TG){
    while(r < ras.length && ras[r][1] < g[0]) r++;
    if(r >= ras.length || g[0] < ras[r][0] || g[0] > dur) continue;
    const u = G[G.length - 1]; if(u && g[0] - u[0] < 0.07){ if(g[3] > u[3]) G[G.length - 1] = g; continue; }
    G.push(g);
  }
  const lugar = t => { const p = pos(t) - fase, m = Math.floor((p + 0.12) / comp); return [m - m0, p - m * comp]; };
  for(const g of G){ const [i, p] = lugar(g[0]); if(i < 0 || i >= n) continue; const d = g[1] === 'X' ? 'M' : g[1];
    C[i].push([g[0], d, d === 'M' ? 0.6 : (d === 'U' ? 0.6 : 0.8) + (Math.abs(p - Math.round(p)) < 0.12 && Math.round(p) % 2 === 0 ? 0.15 : 0), p, g[3]]); tipo[i] = 'r'; }
  const claro = patronParejo(C, tipo, comp, (i, b) => tiempo((i + m0) * comp + fase + b));
  // donde duda y no hay un patrón claro: una base sencilla y pareja, mejor que golpes sueltos sin ritmo
  const mx = TR.filter(x => x[2] === 'mixto'), B0 = (PATRONES[sug] && PATRONES[sug].comp === comp ? PATRONES[sug] : comp === 3 ? PATRONES.vals : PATRONES.balada).g;
  for(let i = 0; i < n; i++) if(tipo[i] && !claro[i]){ const t = tiempo((i + m0 + 0.5) * comp + fase); if(mx.some(x => t >= x[0] && t <= x[1])){ C[i] = B0.map(g => [tiempo((i + m0) * comp + fase + g[0]), g[1], g[2] * 0.85, g[0], 1]); tipo[i] = 'b'; } }
  // 2) compases sin rasgueo: ¿punteo/solo (sigue la base) o silencio?
  const hay = new Uint8Array(n); for(const x of L){ const [i] = lugar(x[0]); if(i >= 0 && i < n && hay[i] < 9) hay[i]++; }
  const enRas = t => ras.some(x => t >= x[0] && t <= x[1]);
  let baseG = null;
  if(!dedos) for(let i = 0; i < n; i++){
    if(tipo[i]){ if(C[i].length > 1 && (!C[i + 1] || C[i + 1].length > 1 || !baseG)) baseG = C[i].map(x => x.slice()); continue; }
    const t = tiempo((i + m0 + 0.5) * comp + fase); if(!baseG || hay[i] < 3 || enRas(t)) continue;      // la guitarra calla: silencio
    tipo[i] = 's'; for(const x of baseG) C[i].push([tiempo((i + m0) * comp + fase + x[3]), x[1], x[2], x[3]]);
  }
  // lo que Jorge corrigió a mano manda sobre todo lo demás
  for(const [t, d] of fix || []){ const [i, p] = lugar(t); if(i < 0 || i >= n) continue; C[i] = C[i].filter(x => Math.abs(x[0] - t) > 0.08); if(d){ C[i].push([t, d === 'X' ? 'M' : d, 0.85, p, 1]); if(!tipo[i]) tipo[i] = 'r'; } }
  const forma = (k, nom) => ({k, P: {n: nom, comp, g: [[0, 'D', 1]], real: true}});
  const F = {r: forma('real', '🎯 Rasgueo de la canción'), b: forma('base', '🥁 Base sencilla (aquí el rasgueo no se oye claro)'), s: forma('sigue', '🎵 Punteo: sigue la base'), d: forma('dedos', '🖐 Con dedos'), '': forma('silencio', '🤫 Silencio')};
  const f = tipo.map((t, i) => F[t || (hay[i] >= 2 ? 'd' : '')]);
  // un compás suelto distinto no parte la lista
  for(let i = 1; i + 1 < n; i++) if(f[i] !== f[i - 1] && f[i - 1] === f[i + 1]) f[i] = f[i - 1];
  return {C, f, dedos};
}
// a: análisis de la canción · o: {pat, dur, bpm, golpes (↓↑ reconocidos), tramos (técnica)}
// → {E: [[t, dirección, fuerza, retraso ms, acorde, compás]…], B: compases, S: partes con su forma, comp, fase, pos, tiempo}
function planRasgueo(a, o){
  const seg = a.seg, pri = seg.findIndex(s => s[1] !== 'N'), dur = o.dur || a.dur || seg[seg.length - 1][0] + 8;
  if(pri < 0) return null;
  const real = []; { let u = pri; for(let i = 0; i < seg.length; i++){ if(seg[i][1] !== 'N') u = i; real.push(u); } }   // «sin acorde» → se mantiene el anterior
  const acorde = t => { let lo = 0, hi = seg.length - 1, r = 0; while(lo <= hi){ const m = (lo + hi) >> 1; if(seg[m][0] <= t + 0.03){ r = m; lo = m + 1; } else hi = m - 1; } return real[r]; };
  const aj = (a.ajg || 0) / 1000, R = rejillaCompleta(a.golpes, dur, o.bpm || a.bpm, seg[pri][0]), G = R.G.map(t => t + aj), rel = relojRejilla(G), pos = t => rel.pos(t), tiempo = b => rel.tiempo(b);
  const fijo = PATRONES[o.pat] || null, auto = !fijo || !!(fijo.auto || fijo.cancion);
  const TR = o.tramos || [], TG = (o.golpes || []).filter(g => g && num(g[0]));
  let nota = 0, ras = 0, total = 0; for(const x of TR){ const d = x[1] - x[0]; total += d; if(x[2] === 'rasgueo') ras += d; else if(x[2] !== 'punteo') nota += d; }
  const dedos = auto && total > 0 && nota > total * 0.6 && ras < total * 0.15;     // canción entera de dedos: su base es el fingerstyle
  // ¿de cuántos tiempos es el compás y dónde empieza? (los acordes suelen cambiar en el 1)
  const cuenta = c => { const n = new Array(c).fill(0); let k = 0; for(const s of seg){ const p = pos(s[0] + aj), j = Math.round(p); if(s[0] > 0.05 && Math.abs(p - j) < 0.2){ n[((j % c) + c) % c]++; k++; } } let f = 0; for(let i = 1; i < c; i++) if(n[i] > n[f]) f = i; return {f, q: k ? n[f] / k : 0, k}; };
  let comp = auto ? 4 : fijo.comp;
  // ¿el pulso quedó corrido? Los ↓ casi siempre caen en el pulso y los ↑ en medio: si calza mucho mejor corrido, se corre todo el compás
  if(auto && TG.length > 15 && TG[0][3] != null && R.medidos){
    const P = TG.filter(g => TR.some(x => esRas(x[2]) && g[0] >= x[0] && g[0] <= x[1])).map(g => [pos(g[0]), g[1] === 'U' ? 0.5 : 0, g[1] === 'U' ? 0.6 : 1]);
    const nota = d => { let s = 0; for(const [q, c, w] of P){ let z = q - d - c; z -= Math.round(z); s += w * Math.exp(-z * z / 0.02); } return s; };
    if(P.length > 15 && P.length < 2.6 * (P[P.length - 1][0] - P[0][0])){ let m = 0, v = nota(0) * 1.25; for(let d = -0.5; d < 0.5; d += 0.05){ const x = nota(d); if(x > v){ v = x; m = d; } }
      if(m){ const G2 = G.map((_, i) => tiempo(i + m)); G2.forEach((x, i) => { G[i] = x; }); Object.assign(rel, relojRejilla(G)); } }
  }
  const c3 = cuenta(3), c4 = cuenta(4);
  if(auto && !dedos && c3.k >= 8 && c3.q > 0.6 && c3.q > c4.q + 0.2) comp = 3;
  const deA = num(a.fase) && comp !== 3 ? (R.map ? (R.map.get(a.fase) ?? R.i0 + a.fase) : R.i0) : null;
  const fase = (((deA != null ? deA : comp === 3 && c3.k ? c3.f : R.i0) % comp) + comp) % comp;
  // compases: del segundo 0 al final
  const m0 = Math.floor((pos(0) - fase) / comp + 1e-6), m1 = Math.floor((pos(Math.max(0, dur - 0.05)) - fase) / comp), n = m1 - m0 + 1;
  if(!(n > 0 && n < 3000)) return null;
  const H = Array.from({length: n}, () => []), conRas = TR.some(x => x[2] === 'rasgueo');
  let k = 0; const enRas = t => { if(!TR.length) return true; if(!conRas) return false; while(k < TR.length - 1 && TR[k][1] + 0.2 < t) k++; return TR[k][2] === 'rasgueo' && t >= TR[k][0] - 0.2 && t <= TR[k][1] + 0.2; };
  if(auto && !dedos){ let ult = -9; for(const g of TG){ if(g[0] - ult < 0.06 || !enRas(g[0])) continue; ult = g[0]; const p = pos(g[0]) - fase, m = Math.floor((p + 0.12) / comp) - m0; if(m >= 0 && m < n) H[m].push([p - (m + m0) * comp, g[1] === 'U' ? 'U' : g[1] === 'X' ? 'X' : 'D', g[0]]); } }
  const info = H.map(h => h.length > 0);
  const sug = comp === 3 ? 'vals' : PATRONES[a.sug] && PATRONES[a.sug].comp !== 3 ? a.sug : 'balada';
  const uno = q => ({k: q, P: PATRONES[q]});
  const F = !auto || (TG.length > 7 && TG[0][3] != null && !(fijo && fijo.cancion)) ? null : dedos ? null : formasPorCompas(H, info, comp, sug);
  const base = uno(!auto ? o.pat : dedos ? 'fingerstyle_balada' : sug);
  // 🎯 Rasgueo real (21 dic 2026): en «Automático» suenan los golpes que la guitarra toca (↓ ↑ ✕) en su momento; donde calla, silencio.
  // En punteos y solos sigue la última base; si la canción es de dedos, no se rasguea encima.
  const RL = auto && !(fijo && fijo.cancion) && TG.length > 7 && TG[0][3] != null ? rasgueoReal(TG, TR, o.notas, pos, tiempo, fase, comp, m0, n, dur, sug, o.fix) : null;
  // patrón con giro: ¿entra en el pulso o un cuarto, medio o tres cuartos después? donde haya más golpes de la guitarra
  let gi = 0; const enR = TR.filter(x => esRas(x[2]));
  if(!auto && fijo.giro && TG.length > 15){ const v = [0, 0, 0, 0]; for(const g of TG){ const q = Math.round((pos(g[0]) - fase) * 4) & 3; for(let d = 0; d < 4; d++) if(((q - d) & 3) < 3) v[d]++; } gi = v.indexOf(Math.max(...v)) / 4; }
  const E = [], B = [], S = [];
  for(let i = 0; i < n; i++){
    const m = i + m0, f = RL ? RL.f[i] : F ? F[i] : base, t0 = tiempo(m * comp + fase), t1 = tiempo((m + 1) * comp + fase);
    if(!S.length || S[S.length - 1].k !== f.k){ if(S.length) S[S.length - 1].t1 = t0; S.push({t0: Math.max(0, t0), t1: dur, k: f.k, P: f.P, n: f.P.propio ? 'Propio de la canción (' + flechasDe(f.P) + ')' : f.P.n}); }
    B.push({m, t0, t1, s: S.length - 1, ev: []});
    if(RL){ for(const x of RL.C[i]) E.push([x[0], x[1], x[2], 0, 0, i, x[4]]); continue; }
    const ev = extender(f.P, comp);
    if(fijo && fijo.cancion && H[i].length >= Math.max(1, Math.ceil(ev.length / 2)))       // ⭐ los golpes exactos que se escucharon
      for(const h of H[i]) E.push([h[2], h[1] === 'X' ? 'M' : h[1], h[1] === 'U' ? 0.65 : 0.9, 0, 0, i]);
    else for(let c = 0; c < comp; c += f.P.comp) for(const [b0, d, fu, ret] of f.P.g){ const b = (b0 + gi) % f.P.comp, z = f.P.giro && enR.length ? tiempo(m * comp + fase + c + b) : 0; if(b + c < comp && (!f.P.giro || !enR.length || enR.some(x => z >= x[0] - 0.15 && z <= x[1]))) E.push([tiempo(m * comp + fase + c + b), d, fu, ret || 0, 0, i]); }
  }
  // si un acorde nuevo entra y la forma no golpea pronto, un golpe lo marca (nunca queda sonando el acorde viejo)
  E.sort((x, y) => x[0] - y[0]);
  const extra = []; let e = 0, ant = null;
  if(!RL && !(fijo && fijo.giro && enR.length)) for(let i = 0; i < seg.length; i++){
    if(seg[i][1] === 'N' || seg[i][1] === ant) continue; ant = seg[i][1]; const t = seg[i][0];
    while(e < E.length && E[e][0] < t - 0.12) e++;
    if(t < dur - 0.3 && (e >= E.length || E[e][0] > t + R.per * 1.1)) extra.push([t, dedos ? 'B' : 'D', 0.8, 0, 0, Math.max(0, Math.min(n - 1, Math.floor((pos(t) - fase + 0.12) / comp) - m0))]);
  }
  const T = E.concat(extra).filter(x => x[0] >= -0.03 && x[0] < dur - 0.05).sort((x, y) => x[0] - y[0]);
  for(const x of T){ x[0] = Math.max(0, x[0]); x[4] = acorde(x[0]); const b = B[x[5]]; b.ev.push([pos(x[0]) - fase - b.m * comp, x[1], x[2], x[6] == null ? 1 : x[6]]); }
  return {E: T, B, S, G, per: R.per, comp, fase, medidos: R.medidos, dedos: RL ? RL.dedos : dedos, real: !!RL, pos, tiempo, acorde, dur};
}
// ---------- 🛡 Datos dañados o incompletos ----------
// Deja el análisis en buen estado o devuelve null (entonces la app lo vuelve a sacar). Nunca lanza un error.
function sanearAcordes(a){
  try{
    if(!a || typeof a !== 'object' || !Array.isArray(a.seg)) return null;
    const seg = a.seg.filter(s => Array.isArray(s) && num(s[0]) && s[0] >= 0 && (s[1] === 'N' || partes(s[1]))).sort((x, y) => x[0] - y[0]).filter((s, i, A) => !i || s[0] > A[i - 1][0]);
    if(!seg.some(s => s[1] !== 'N')) return null;
    if(seg.length < a.seg.length) a.roto = 1;                // le faltan pedazos: la app lo vuelve a sacar cuando se abra
    if(seg.length !== a.seg.length || seg.some((s, i) => s !== a.seg[i])) a.seg = seg;
    delete a._on; delete a._fps;
    if(a.golpes){ const G = Array.isArray(a.golpes) ? a.golpes.filter((t, i, A) => num(t) && (!i || t > A[i - 1])) : []; if(G.length < 9){ delete a.golpes; delete a.fase; } else if(G.length !== a.golpes.length) a.golpes = G; }
    if(a.bpm != null && !(num(a.bpm) && a.bpm >= 30 && a.bpm <= 300)) delete a.bpm;
    for(const k of ['tr', 'fase', 'ajg']) if(a[k] != null && !num(a[k])) delete a[k];
    if(a.cej != null && !num(a.cej)) a.cej = null;
    if(a.dur != null && !(num(a.dur) && a.dur > 0)) delete a.dur;
    if(!partes(a.tono)) a.tono = (seg.find(s => s[1] !== 'N') || [0, 'C'])[1].split('/')[0];
    if(a.fixR && !(Array.isArray(a.fixR) && a.fixR.every(f => Array.isArray(f) && num(f[0])))) delete a.fixR;
    const pares = L => Array.isArray(L) && L.every(x => Array.isArray(x) && num(x[0]));
    if(a.tecnica && !(pares(a.tecnica.tramos) && pares(a.tecnica.golpes))) delete a.tecnica;
    if(a.rasgueoIA && !pares(a.rasgueoIA.g)) delete a.rasgueoIA;
    if(a.pasajes && !(Array.isArray(a.pasajes.lista) && a.pasajes.lista.every(p => p && Array.isArray(p.notas)))){ delete a.pasajes; delete a.tecnica; }
    if(a.partitura && !(pares(a.partitura.notas) && a.partitura.notas.length)) delete a.partitura;
    return a;
  }catch(e){ return null; }
}
// 🗂 ¿Es una canción, o un MIDI, una pista suelta (Guitarra…, Voz…) o una muestra?
function tipoArchivo(ruta, artista){
  const n = String(ruta || '').split('/').pop(), r = String(ruta || '');
  if(/\.(mid|midi|kar|rmi)$/i.test(n)) return 'midi';
  if(/^ejemplo[_ -]*rasgueo/i.test(n) || /^(ejemplo|muestra|prueba)[_ -].*\.wav$/i.test(n)) return 'muestra';
  if(/^(guitarra|voz|punteo|rasgueo|bajo|bater[ií]a|piano|acompa[ñn]amiento)[ _]+g?[0-9a-f]{7,12}[ _]*-/i.test(n) || /(^|\/)(voces|guitarras|punteos|rasgueos)\/[^/]+$/i.test(r) && /JAT/i.test(r)) return 'pista';
  if(!String(artista || '').trim() && /^(guitarra|voz)([ _-]|\.)/i.test(n)) return 'pista';
  return 'cancion';
}
function nombreBase(n){ return String(n || '').split('/').pop().replace(/\.[^.]+$/, '').replace(/(\s*\(\d{1,2}\)|\s*-\s*copia|\s+copy)+$/i, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim(); }

const LISTA = [];   // todos los acordes que se pueden elegir al corregir
for(const t of ['', 'm', '7']) for(const r of NOM) LISTA.push(r + t);

// 💾 Escribe un MIDI (formato 0) con notas [segundos, midi, …, duración]: 480 pulsos por negra al tempo dado; programa 25 = guitarra de acero
function escribirMIDI(notas, bpm){
  const T = 480, sp = 60 / (bpm || 120), ev = [];
  for(const n of notas){ const m = Math.max(0, Math.min(127, Math.round(n[1]))), t0 = Math.max(0, Math.round(n[0] / sp * T)), d = Math.max(30, Math.round((n[4] || 0.3) / sp * T));
    ev.push([t0, 1, m], [t0 + d, 0, m]); }
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const vlq = v => { const b = [v & 127]; while(v >>= 7) b.unshift((v & 127) | 128); return b; };
  const us = Math.round(60e6 / (bpm || 120)), d = [0, 255, 81, 3, us >> 16 & 255, us >> 8 & 255, us & 255, 0, 192, 25];
  let ult = 0; for(const [t, on, m] of ev){ d.push(...vlq(t - ult), on ? 144 : 128, m, on ? 90 : 0); ult = t; }
  d.push(0, 255, 47, 0);
  const n32 = v => [v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255];
  return new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, T >> 8, T & 255, 77, 84, 114, 107, ...n32(d.length), ...d]);
}

raiz.AcordesJAT = {notasAlPulso, empacarNotas, abrirNotas, corregirGolpes, notasTocadas, lugaresGrupo, tramosReales, planRasgueo, sanearAcordes, tipoArchivo, nombreBase, flechasDe, esBajo, escribirMIDI, tramosConIA, lugarNota, ataquesNotas, leerMusicXML, leerMIDI, anclasMIDI, sonarMIDI, wavDe, alinearPartitura, negrasASeg, parteDeNota, sonaParte, pedazoRepetir, enTramoNotas, notasParaSonar, golpesIA, ACORDES_IA, pasajes, tecnicas, lineaNotas, digitar, nombreNota, tiempoCuadro, SONIDOS, analizarGolpes, compas, cercano, CUERDAS, cuerdaPulsada, Guitarra, PATRONES, analizar, diagrama, forma, transportar, simplificar, mejorCejilla, partes, NOM, LISTA, FORMAS};
if(typeof module !== 'undefined') module.exports = raiz.AcordesJAT;
})(typeof window !== 'undefined' ? window : globalThis);
