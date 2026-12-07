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
