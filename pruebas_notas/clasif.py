import sys, json, glob, numpy as np, librosa, onnxruntime as ort
sys.path.insert(0, '/home/claude/rasgueo'); import ref
import medir as Mx
so = ort.SessionOptions(); so.intra_op_num_threads = 2
S = ort.InferenceSession('/home/claude/rasgueo/rasgueo_w16.onnx', so, providers=['CPUExecutionProvider'])
def ia(x16):
  w = x16[:len(x16) // 1600 * 1600].reshape(-1, 1600); e = np.sqrt((w ** 2).mean(1)); g = min(0.22 / max(np.percentile(e, 95), 1e-6), 100)
  st, ch = ref.salidas(lambda s: S.run(None, {'audio': s}), (x16 * g).astype(np.float32))
  b, sh = ref.binarizar(st, 0.3); out = []
  for i in range(len(b)):
    for k in range(3):
      if b[i, k] and (i == 0 or not b[i - 1, k]): out.append((float((i + sh[i, k]) / 100), float(st[i, k])))
  return out
datos = []
casos = json.load(open('casos.json'))
for c in casos[::2]:
  x = librosa.load(c['wav'], sr=22050)[0]; r = Mx.reglas(x, c['seg'])
  datos.append(dict(nom=c['nombre'], tipo=c['tipo'], dur=30, tramos=r['tramos'], ia=ia(librosa.resample(x, orig_sr=22050, target_sr=16000)), ev=c['ev']))
for f in ['/tmp/goat/audio-examples/example1/example1_di.wav', '/tmp/goat/audio-examples/example1/example1_amp1.wav']:
  x = librosa.load(f, sr=22050)[0]; r = Mx.reglas(x, [])
  datos.append(dict(nom='GOAT ' + f[-12:], tipo='punteo', dur=len(x) / 22050, tramos=r['tramos'], ia=ia(librosa.resample(x, orig_sr=22050, target_sr=16000)), ev=None))
D = '/tmp/klang/g/dataset/klangio-gst-mm-2025/'
for fs in sorted(glob.glob(D + 'recording_1*.strums'))[1::2][:10]:
  for v in ['phone', 'line']:
    x = librosa.load(fs.replace('.strums', f'_{v}.wav'), sr=22050)[0]; r = Mx.reglas(x, [])
    datos.append(dict(nom=fs[-20:] + v, tipo='rasgueo', dur=len(x) / 22050, tramos=r['tramos'], ia=ia(librosa.resample(x, orig_sr=22050, target_sr=16000)), ev=None))
json.dump(datos, open('clasif_datos.json', 'w')); print('guardado', len(datos))
