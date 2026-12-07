import sys, json, glob, numpy as np, librosa, scipy.signal as sg, subprocess, tempfile, soundfile as sf
import medir as Mx
sys.path.insert(0, '/home/claude/rasgueo'); import duras_bateria as DB
casos = json.load(open('casos.json')); rng = np.random.default_rng(9)
def rms(x): return np.sqrt(np.mean(x ** 2) + 1e-12)
def ruido(db): return lambda x: x + rng.normal(0, 1, len(x)) * rms(x) / 10 ** (db / 20)
def eco(x):
  h = rng.normal(0, 1, int(0.8 * 22050)) * np.exp(-np.arange(int(0.8 * 22050)) / (0.25 * 22050)); h[0] = 8
  y = sg.fftconvolve(x, h)[:len(x)]; return y / np.abs(y).max() * 0.8
def mp3(x):
  with tempfile.TemporaryDirectory() as d:
    sf.write(d + '/a.wav', x, 22050); subprocess.run(['ffmpeg', '-loglevel', 'quiet', '-i', d + '/a.wav', '-b:a', '64k', d + '/a.mp3'])
    return librosa.load(d + '/a.mp3', sr=22050)[0][:len(x)]
def mezcla(x):
  n = len(x); t = np.arange(n) / 22050
  voz = sum(np.sin(2 * np.pi * f * (1 + 0.01 * np.sin(2 * np.pi * 5.5 * t)) * t) / (i + 1) for i, f in enumerate([330, 660, 990])) * (np.sin(2 * np.pi * 0.25 * t) > -0.3)
  bajo = np.sin(2 * np.pi * 82 * t) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 1.5 * t)))
  bat = librosa.resample(DB.bateria(np.zeros(int(n * 16000 / 22050) + 1), bpm=96), orig_sr=16000, target_sr=22050)[:n]
  return x + 0.5 * (voz / rms(voz) + bajo / rms(bajo) + bat / rms(bat)) * rms(x) / 1.7
FORM = Mx.FORMAS
def mostrado(caso, r, seg, tol=0.07):
  """Lo que vería el usuario: en arpegios solo notas que están en la forma del acorde; en punteo todas."""
  gt = caso['ev']; vis = []
  for p in r['pasajes']:
    for t, m in p['notas']:
      if p['tipo'] == 'arpegio':
        fo = FORM.get(Mx.acorde(seg, t))
        if not fo or not any(fo[c] >= 0 and Mx.CU[c] + fo[c] == m for c in range(6)): continue
      vis.append((t, m))
  ok = sum(1 for t, m in vis if any(abs(t - tg) <= tol and m == mg for tg, mg, _ in gt))
  cub = sum(1 for tg, mg, _ in gt if any(abs(t - tg) <= tol and m == mg for t, m in vis))
  return ok / max(1, len(vis)), cub / len(gt)
def seg_mal(seg):  # acorde equivocado: se corre la progresión un lugar
  return [[t, seg[(i + 1) % len(seg)][1]] for i, (t, _) in enumerate(seg)]
COND = [('limpio', None, False), ('ruido 20 dB', ruido(20), False), ('ruido 10 dB', ruido(10), False), ('eco de sala', eco, False),
        ('mp3 64 kbps', mp3, False), ('volumen muy bajo (-30 dB)', lambda x: x * 0.03, False),
        ('canción completa encima', mezcla, False), ('acorde mal detectado', None, True)]
solo = sys.argv[1:]
for nom, f, mal in COND:
  if solo and not any(s in nom for s in solo): continue
  R = {'arpegio': [], 'punteo': []}
  for c in casos[::2]:
    x, _ = librosa.load(c['wav'], sr=22050); x = f(x).astype(np.float32) if f else x
    seg = seg_mal(c['seg']) if mal else c['seg']
    r = Mx.reglas(x, seg); e = Mx.evaluar(c, r); pv, cv = mostrado(c, r, seg)
    R[c['tipo']].append([e['F'], e['tipo'], pv, cv])
  for k, v in R.items():
    a = np.mean(v, 0); print(f'{nom:28s} {k:8s} notas F {a[0]:.2f} · tipo bien {a[1]:.2f} · lo mostrado está bien {a[2]:.2f} · notas reales mostradas {a[3]:.2f}', flush=True)
