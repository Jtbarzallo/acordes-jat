import sys, json, glob, numpy as np, librosa, onnxruntime as ort
sys.path.insert(0, '/home/claude/rasgueo'); import ref
so = ort.SessionOptions(); so.intra_op_num_threads = 2
S = ort.InferenceSession('/home/claude/rasgueo/rasgueo_w16.onnx', so, providers=['CPUExecutionProvider'])
def picos(x16):
  w = x16[:len(x16) // 1600 * 1600].reshape(-1, 1600); e = np.sqrt((w ** 2).mean(1)); g = min(0.22 / max(np.percentile(e, 95), 1e-6), 100)
  st, ch = ref.salidas(lambda s: S.run(None, {'audio': s}), (x16 * g).astype(np.float32))
  b, _ = ref.binarizar(st, 0.3); v = st.max(1); return v[b.max(1) > 0], st.max(1)
def resumen(nom, xs):
  P = np.concatenate([picos(x)[0] for x in xs]); print(f'{nom:34s} golpes {len(P):5d} · fuerza p10/50/90 {np.round(np.percentile(P, [10, 50, 90]), 2)} · >0.8: {np.mean(P > 0.8):.2f}', flush=True)
casos = json.load(open('casos.json'))
resumen('arpegios (muestras reales)', [librosa.load(c['wav'], sr=16000)[0] for c in casos if c['tipo'] == 'arpegio'][::3])
resumen('melodías (muestras reales)', [librosa.load(c['wav'], sr=16000)[0] for c in casos if c['tipo'] == 'punteo'][::2])
resumen('melodía eléctrica real GOAT (di, amp)', [librosa.load(f, sr=16000)[0] for f in ['/tmp/goat/audio-examples/example1/example1_di.wav', '/tmp/goat/audio-examples/example1/example1_amp1.wav']])
D = '/tmp/klang/g/dataset/klangio-gst-mm-2025/'
resumen('rasgueo real (Klangio celular)', [librosa.load(f.replace('.strums', '_phone.wav'), sr=16000)[0] for f in sorted(glob.glob(D + 'recording_1*.strums'))[::2][:8]])
resumen('rasgueo real (Klangio cable)', [librosa.load(f.replace('.strums', '_line.wav'), sr=16000)[0] for f in sorted(glob.glob(D + 'recording_1*.strums'))[::2][:8]])
