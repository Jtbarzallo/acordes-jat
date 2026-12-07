import sys, json, glob, numpy as np, librosa
import medir as Mx
def grupos(on, gap=4, ev_min=90):
  nT = on.shape[0]; ev = []
  for t in range(1, nT - 1):
    v = on[t]; pk = np.where((v >= ev_min) & (v > on[t - 1]) & (v >= on[t + 1]))[0]
    for f in pk: ev.append((t, int(f), int(v[f])))
  G = []
  for e in ev:
    if G and e[0] - G[-1][-1][0] <= gap: G[-1].append(e)
    else: G.append([e])
  return [g for g in G if max(e[2] for e in g) >= 153]
def rasgos(g):
  alt = sorted(set(e[1] for e in g)); fuertes = len(set(e[1] for e in g if e[2] >= 153))
  med = len(set(e[1] for e in g if e[2] >= 110))
  return len(alt), med, fuertes, g[-1][0] - g[0][0]
casos = json.load(open('casos.json'))
A = [rasgos(g) for i in range(len(casos)) for g in grupos(np.load(f'on/{i:02d}.npy'))]
D = '/tmp/klang/g/dataset/klangio-gst-mm-2025/'; B = []
for fs in sorted(glob.glob(D + 'recording_1*.strums'))[::2][:12]:
  x, _ = librosa.load(fs.replace('.strums', '_phone.wav'), sr=22050); B += [rasgos(g) for g in grupos(Mx.ataques(x))]
A = np.array(A); B = np.array(B)
for j, n in enumerate(['alturas (>=90)', 'alturas (>=110)', 'alturas fuertes (>=153)', 'duración del grupo (cuadros)']):
  print(f'{n:28s} arpegio/melodía p10/50/90 {np.percentile(A[:, j], [10, 50, 90])}  ·  rasgueo real {np.percentile(B[:, j], [10, 50, 90])}')
for k in [2, 3, 4, 5, 6]:
  print(f'regla "rasgueo si alturas>=110 son >= {k}": arpegios mal marcados {np.mean(A[:,1]>=k):.2f} · rasgueos bien {np.mean(B[:,1]>=k):.2f}')
for k in [3, 4, 5, 6]:
  print(f'regla "rasgueo si alturas>=90 son >= {k}": arpegios mal marcados {np.mean(A[:,0]>=k):.2f} · rasgueos bien {np.mean(B[:,0]>=k):.2f}')
