# Canciones de prueba con muestras REALES de guitarra (FreePats acero/nylon): se sabe la nota, la cuerda y el momento
import json, numpy as np, soundfile as sf, librosa, os
SR = 22050; M = '/home/claude/acordes-jat/muestras/'
CU = [40, 45, 50, 55, 59, 64]
FORMAS = {'C':[-1,3,2,0,1,0],'G':[3,2,0,0,0,3],'Am':[-1,0,2,2,1,0],'Em':[0,2,2,0,0,0],'D':[-1,-1,0,2,3,2],'F':[1,3,3,2,1,1],'Dm':[-1,-1,0,2,3,1],'E':[0,2,2,1,0,0],'A':[-1,0,2,2,2,0]}
_cache = {}
def muestra(son, midi):
  k = (son, midi)
  if k not in _cache:
    disp = sorted(int(f[:-4]) for f in os.listdir(M + son) if f.endswith('.ogg'))
    b = min(disp, key=lambda d: abs(d - midi))
    x, sr = sf.read(f'{M}{son}/{b}.ogg', dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = librosa.resample(x, orig_sr=sr, target_sr=SR)
    if b != midi: x = librosa.resample(x, orig_sr=SR * 2 ** ((midi - b) / 12), target_sr=SR)   # cambia el tono
    _cache[k] = x[:int(SR * 2.5)] / (np.abs(x).max() + 1e-9)
  return _cache[k]
def render(eventos, dur, son, rng):
  y = np.zeros(int(dur * SR) + SR * 3); ult = {}
  for t, midi, c, f in sorted(eventos):
    i = int(t * SR)
    w = muestra(son, midi) * f * (0.85 + 0.3 * rng.random())
    y[i:i + len(w)] += w[:len(y) - i]; ult[c] = i
  y = y[:int(dur * SR)]
  return (y / (np.abs(y).max() + 1e-9) * 0.8).astype(np.float32)
def arpegio(prog, patron, nota_s, son, rng, dur=30):
  ev, seg, t, k = [], [], 0.5, 0
  while t < dur - 1:
    ac = prog[k % len(prog)]; fo = FORMAS[ac]; seg.append([round(t, 3), ac])
    usadas = [c for c in range(6) if fo[c] >= 0]; bajo = usadas[0]
    for p in patron:
      c = bajo if p == 'B' else (bajo + 1 if p == 'B2' and bajo + 1 < 6 else p)
      if fo[c] < 0: c = usadas[0]
      ev.append((round(t + rng.normal(0, 0.008), 4), CU[c] + fo[c], c, 1.0 if p in ('B', 'B2') else 0.8)); t += nota_s
    k += 1
  return ev, seg
# melodía en primera posición (trastes 0–3), Do mayor; cada nota tiene un solo lugar ahí
POS = {}
for c in range(6):
  for tr in range(0, 4):
    m = CU[c] + tr
    if m % 12 in (0, 2, 4, 5, 7, 9, 11) and m not in POS: POS[m] = (c, tr)
def melodia(nota_s, son, rng, dur=30, legato=True):
  notas = sorted(m for m in POS if 48 <= m <= 72); ev = []; seg = []; t = 0.5; i = len(notas) // 2
  prog = ['C', 'Am', 'F', 'G']; k = 0
  while t < dur - 1:
    if abs(t - (0.5 + k * 8 * nota_s)) < 1e-6 or not seg: seg.append([round(t, 3), prog[k % 4]]); k += 1
    i = int(np.clip(i + rng.choice([-2, -1, -1, 1, 1, 2, 0]), 0, len(notas) - 1)); m = notas[i]
    ev.append((round(t + rng.normal(0, 0.008), 4), m, POS[m][0], 0.9)); t += nota_s * (rng.choice([1, 1, 2]) if legato else 1)
  # acordes cada 8 notas aprox
  seg = [[round(0.5 + j * 8 * nota_s, 3), prog[j % 4]] for j in range(int(dur / (8 * nota_s)) + 1)]
  return ev, seg
if __name__ == '__main__':
  rng = np.random.default_rng(5); casos = []
  os.makedirs('wav', exist_ok=True)
  PAT = {'pima (B 3 2 1 2 3)': ['B', 3, 4, 5, 4, 3], 'sube y baja (B 2 3 4 5 4 3 2)': ['B', 2, 3, 4, 5, 4, 3, 2], 'bajo alterno (B 3 B2 4)': ['B', 3, 'B2', 4, 'B', 5, 'B2', 4]}
  for son in ['acero', 'nylon']:
    for pn, pat in PAT.items():
      for bpm, sub in [(70, 2), (100, 2), (130, 2), (90, 4)]:
        ns = 60 / bpm / sub; ev, seg = arpegio(['C', 'G', 'Am', 'Em', 'D', 'F'], pat, ns, son, rng)
        casos.append(dict(tipo='arpegio', nombre=f'{son} · {pn} · {bpm} bpm x{sub}', ev=ev, seg=seg))
    for bpm, sub in [(70, 2), (100, 2), (130, 2), (100, 4)]:
      ns = 60 / bpm / sub; ev, seg = melodia(ns, son, rng)
      casos.append(dict(tipo='punteo', nombre=f'{son} · melodía · {bpm} bpm x{sub}', ev=ev, seg=seg))
  for i, c in enumerate(casos):
    y = render(c['ev'], 30, 'acero' if 'acero' in c['nombre'] else 'nylon', rng); fn = f'wav/caso{i:02d}.wav'
    sf.write(fn, y, SR); c['wav'] = fn; c['ev'] = [list(e[:3]) for e in c['ev']]
  json.dump(casos, open('casos.json', 'w'), ensure_ascii=False); print(len(casos), 'casos')
