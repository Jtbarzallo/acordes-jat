import sys, json, subprocess, numpy as np, onnxruntime as ort, librosa, struct
so = ort.SessionOptions(); so.intra_op_num_threads = 2
x2 = np.fromfile(sys.argv[1], dtype=np.float32).reshape(-1, 2); mono = x2.mean(1)
# --- Basic Pitch (igual que medir.py / Notas.kt) ---
S = ort.InferenceSession('nmp.onnx', so, providers=['CPUExecutionProvider'])
ent = S.get_inputs()[0].name; outs = [o.name for o in S.get_outputs()]; SAL = [o for o in outs if o.endswith(':2')] or [outs[1]]
N = 43844; OLAP = 30; OLEN = OLAP * 256; PASO = N - OLEN
x = librosa.resample(mono, orig_sr=44100, target_sr=22050)
n0 = len(x); nT = n0 // 256; on = np.zeros((nT, 88), np.uint8); esc = 0; i = 0; tot = n0 + OLEN // 2
while i < tot and esc < nT:
  v = np.zeros(N, np.float32); k = np.arange(N) + i - OLEN // 2; ok = (k >= 0) & (k < n0); v[ok] = x[k[ok]]
  y = S.run(SAL, {ent: v[None, :, None]})[0].reshape(172, 88)
  for f in range(OLAP // 2, 172 - OLAP // 2):
    if esc >= nT: break
    on[esc] = np.clip(y[f] * 255, 0, 255).astype(np.uint8); esc += 1
  i += PASO
on.tofile('on.bin'); open('nT', 'w').write(str(nT))
# --- IA de rasgueo (igual que Rasgueo.kt) ---
R = ort.InferenceSession('rasgueo_w16.onnx', so, providers=['CPUExecutionProvider'])
a16 = librosa.resample(mono, orig_sr=44100, target_sr=16000).astype(np.float32); n0 = len(a16)
SEG = 160000; MED = SEG // 2; CU = SEG // 160 + 1
nPad = -(-n0 // SEG) * SEG; au = np.zeros(nPad, np.float32); au[:n0] = a16
e = np.sort(np.sqrt((au[:n0 // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1))); niv = e[min(len(e) - 1, int(0.95 * (len(e) - 1)))]
au[:n0] *= min(0.22 / max(niv, 1e-6), 100)
nV = (nPad - SEG) // MED + 1; nF = n0 // 160 + 1; out = bytearray(struct.pack('<i', nF)) + bytearray(nF * 27); w = 0
for v in range(nV):
  g, a = R.run(None, {'audio': au[v * MED:v * MED + SEG][None]})[:2]; g = g.reshape(-1, 3); a = a.reshape(-1, 24)
  util = CU - 1; d = 0 if (nV == 1 or v == 0) else util // 4; h = CU if nV == 1 else (util if v == nV - 1 else util * 3 // 4)
  for f in range(d, h):
    if w >= nF: break
    o = 4 + w * 27
    out[o:o + 3] = bytes(np.clip((g[f] * 255).astype(int), 0, 255).tolist()); out[o + 3:o + 27] = bytes(np.clip((a[f] * 255).astype(int), 0, 255).tolist()); w += 1
open('ia.bin', 'wb').write(out)
