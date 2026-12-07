# Grabaciones reales de SOLO rasgueo (Klangio): ¿cuánto inventa la app como arpegio/punteo?
import sys, glob, json, numpy as np, librosa
import medir as Mx
D = '/tmp/klang/g/dataset/klangio-gst-mm-2025/'; tot = 0; dur = 0; nvis = 0; tipos = {'rasgueo': 0, 'arpegio': 0, 'punteo': 0}
for fs in sorted(glob.glob(D + 'recording_1*.strums'))[::2][:12]:
  x, _ = librosa.load(fs.replace('.strums', '_phone.wav'), sr=22050); d = len(x) / 22050; dur += d
  gt = [l.split('\t') for l in open(fs) if l.strip()]; seg = []
  for l in gt:
    n = l[2].strip().replace('-major', '').replace('-minor', 'm')
    if not seg or seg[-1][1] != n: seg.append([float(l[0]) - 0.05, n])
  r = Mx.reglas(x, seg)
  for a, b, k in r['tramos']: tipos[k] += b - a
  nvis += sum(len(p['notas']) for p in r['pasajes'])
print('solo rasgueo, %.1f min: tiempo marcado como rasgueo %.0f %%, arpegio %.0f %%, punteo %.0f %%; notas sueltas mostradas por minuto: %.1f' % (
  dur / 60, 100 * tipos['rasgueo'] / dur, 100 * tipos['arpegio'] / dur, 100 * tipos['punteo'] / dur, nvis / (dur / 60)))
