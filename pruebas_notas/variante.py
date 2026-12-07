# Copia de lineaNotas (acordes.js) con opciones, para probar mejoras sobre los mismos ataques
import json, numpy as np, sys
import medir as Mx
def tiempoCuadro(k):
  off = (256 / 22050) * (172 - 43844 / 256) + 0.0018
  return k * 256 / 22050 - off * np.floor(k / 172)
def linea(on, gap=4, umbral=153, ev_min=90, t_mejor=False, armonico=False, multi=False):
  nT = on.shape[0]; ev = []
  for t in range(1, nT - 1):
    v = on[t]; pk = np.where((v >= ev_min) & (v > on[t - 1]) & (v >= on[t + 1]))[0]
    for f in pk: ev.append((t, int(f), int(v[f])))
  grupos = []
  for e in ev:
    if grupos and e[0] - grupos[-1][-1][0] <= gap: grupos[-1].append(e)
    else: grupos.append([e])
  notas = []
  for g in grupos:
    b = max(g, key=lambda e: e[2]); fuertes = sum(1 for e in g if e[2] >= 153)
    if fuertes >= 6: continue
    if b[2] < umbral: continue
    if armonico:   # si hay una nota 12 o 19 semitonos más abajo bastante fuerte en el grupo, la real es la de abajo
      for d in (12, 19, 24):
        baja = [e for e in g if e[1] == b[1] - d and e[2] >= 0.45 * b[2]]
        if baja: b = max(baja, key=lambda e: e[2]); break
    t = tiempoCuadro(b[0] if t_mejor else g[0][0])
    notas.append([float(t), b[1] + 21])
  return notas
def F(caso, notas, tol=0.07):
  gt = caso['ev']; usados = set(); ok = 0
  for t, m, c in gt:
    cand = [j for j, (td, md) in enumerate(notas) if j not in usados and md == m and abs(td - t) <= tol]
    if cand: usados.add(min(cand, key=lambda j: abs(notas[j][0] - t))); ok += 1
  P = ok / max(1, len(notas)); R = ok / len(gt); return P, R, 2 * P * R / max(1e-9, P + R)
casos = json.load(open('casos.json')); ON = [np.load(f'on/{i:02d}.npy') for i in range(len(casos))]
VAR = {'actual': {}, 'momento de la nota más fuerte': dict(t_mejor=True), '+ corregir armónicos': dict(t_mejor=True, armonico=True),
       '+ grupos más cortos (2)': dict(t_mejor=True, armonico=True, gap=2), '+ grupos 3': dict(t_mejor=True, armonico=True, gap=3),
       '+ umbral 128': dict(t_mejor=True, armonico=True, gap=3, umbral=128), '+ umbral 110': dict(t_mejor=True, armonico=True, gap=3, umbral=110)}
for nom, o in VAR.items():
  R = [F(c, linea(on, **o)) for c, on in zip(casos, ON)]
  for tipo in ['arpegio', 'punteo']:
    E = [r for r, c in zip(R, casos) if c['tipo'] == tipo]
    print(f'{nom:32s} {tipo:8s} P %.3f R %.3f F %.3f' % tuple(np.mean(E, 0)), flush=True)
