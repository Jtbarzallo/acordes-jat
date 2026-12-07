import json, numpy as np, librosa, collections
import medir as Mx
casos = json.load(open('casos.json')); tipos = collections.Counter(); falt = collections.Counter()
for c in casos[::3]:
  x, _ = librosa.load(c['wav'], sr=22050); r = Mx.reglas(x, c['seg']); gt = c['ev']
  for td, md in r['notas']:
    cerca = [(abs(t - td), m) for t, m, _ in gt if abs(t - td) <= 0.07]
    if any(m == md for _, m in cerca): continue
    if not cerca: tipos['nota de más (no hay nota real cerca)'] += 1; continue
    d = md - min(cerca)[1]
    tipos[f'altura equivocada: {d:+d} semitonos'] += 1
  for t, m, _ in gt:
    if any(abs(td - t) <= 0.07 and md == m for td, md in r['notas']): continue
    near = [td for td, md in r['notas'] if abs(td - t) <= 0.07]
    falt['perdida, no hay nada' if not near else 'perdida, salió otra altura'] += 1
    # ¿cerca de otra nota real? (notas muy juntas se juntan)
    if any(0 < abs(t2 - t) < 0.06 for t2, _, _ in gt): falt['(nota pegada a otra)'] += 1
print('NOTAS DE MÁS / EQUIVOCADAS:'); [print(' ', k, v) for k, v in tipos.most_common(12)]
print('NOTAS PERDIDAS:'); [print(' ', k, v) for k, v in falt.most_common()]
