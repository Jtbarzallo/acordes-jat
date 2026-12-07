import json, glob, numpy as np, librosa
import medir as Mx, clasif_fn as C
import umbral as U
fs = sorted(glob.glob('/tmp/klang/g2/dataset/*_phone.wav')) + [f.replace('.strums', '_phone.wav') for f in sorted(glob.glob('/tmp/klang/g/dataset/klangio-gst-mm-2025/recording_1*.strums'))[::2][:6]]
antes = []; despues = []
for f in fs:
  x = librosa.load(f, sr=22050)[0]; r = Mx.reglas(x, []); ia = C.ia(librosa.resample(x, orig_sr=22050, target_sr=16000)); d = len(x) / 22050
  antes.append(U.pct(r['tramos'], d, ('arpegio', 'punteo'))); despues.append(U.pct(U.reclasificar(r['tramos'], ia, 0.70), d, ('arpegio', 'punteo')))
  print(f[-28:], f'{antes[-1]:.2f} → {despues[-1]:.2f}', flush=True)
print(f'GRABACIONES NO USADAS ({len(fs)}): rasgueo marcado como arpegio/punteo {np.mean(antes):.2f} → {np.mean(despues):.2f}')
