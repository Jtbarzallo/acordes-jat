import json, numpy as np
D = json.load(open('clasif_datos.json'))
def reclasificar(tramos, ia, U, minimo=3):
  out = []
  for a, b, k in tramos:
    if k in ('arpegio', 'punteo'):
      f = [v for t, v in ia if a <= t <= b]
      if len(f) >= minimo and np.median(f) >= U: k = 'rasgueo'
    out.append((a, b, k))
  return out
def pct(tramos, dur, tipos): return sum(b - a for a, b, k in tramos if k in tipos) / dur
if __name__ == '__main__':
  print('U     | rasgueo real: tiempo como arpegio/punteo | arpegios: tipo bien | melodías: tipo bien | GOAT eléctrica: como punteo')
  for U in [None, 0.65, 0.68, 0.70, 0.72, 0.75]:
    r = lambda d: d['tramos'] if U is None else reclasificar(d['tramos'], d['ia'], U)
    ras = np.mean([pct(r(d), d['dur'], ('arpegio', 'punteo')) for d in D if d['tipo'] == 'rasgueo'])
    def tipo_bien(d): T = r(d); return np.mean([any(a <= t <= b and k == d['tipo'] for a, b, k in T) for t, m, c in d['ev']])
    arp = np.mean([tipo_bien(d) for d in D if d['tipo'] == 'arpegio' and d['ev']]); mel = np.mean([tipo_bien(d) for d in D if d['tipo'] == 'punteo' and d['ev']])
    goat = np.mean([pct(r(d), d['dur'], ('punteo', 'arpegio')) / max(1e-9, pct(d['tramos'], d['dur'], ('punteo', 'arpegio'))) for d in D if d['nom'].startswith('GOAT')])
    print(f'{str(U):5s} | {ras:.2f} | {arp:.2f} | {mel:.2f} | {goat:.2f}')
