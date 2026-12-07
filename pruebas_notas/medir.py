import sys, json, subprocess, numpy as np, onnxruntime as ort, librosa, soundfile as sf
so = ort.SessionOptions(); so.intra_op_num_threads = 2
S = ort.InferenceSession('/home/claude/rasgueo/nmp.onnx', so, providers=['CPUExecutionProvider'])
ent = S.get_inputs()[0].name; outs = [o.name for o in S.get_outputs()]; SAL = [o for o in outs if o.endswith(':2')] or [outs[1]]
N = 43844; OLAP = 30; OLEN = OLAP * 256; PASO = N - OLEN
CU = [40, 45, 50, 55, 59, 64]
FORMAS = {'C':[-1,3,2,0,1,0],'G':[3,2,0,0,0,3],'Am':[-1,0,2,2,1,0],'Em':[0,2,2,0,0,0],'D':[-1,-1,0,2,3,2],'F':[1,3,3,2,1,1],'Dm':[-1,-1,0,2,3,1],'E':[0,2,2,1,0,0],'A':[-1,0,2,2,2,0]}
def ataques(x):   # igual que Notas.kt
  n0 = len(x); nT = n0 // 256; out = np.zeros((nT, 88), np.uint8); esc = 0; i = 0; tot = n0 + OLEN // 2
  while i < tot and esc < nT:
    v = np.zeros(N, np.float32); k = np.arange(N) + i - OLEN // 2; ok = (k >= 0) & (k < n0); v[ok] = x[k[ok]]
    y = S.run(SAL, {ent: v[None, :, None]})[0].reshape(172, 88)
    for f in range(OLAP // 2, 172 - OLAP // 2):
      if esc >= nT: break
      out[esc] = np.clip(y[f] * 255, 0, 255).astype(np.uint8); esc += 1
    i += PASO
  return out
def reglas(x, seg):
  on = ataques(x); open('/tmp/on2.bin', 'wb').write(on.tobytes()); json.dump(seg, open('/tmp/seg.json', 'w'))
  r = subprocess.run(['node', 'analiza.js', '/tmp/on2.bin', str(on.shape[0]), '/tmp/seg.json'], capture_output=True, text=True)
  return json.loads(r.stdout)
def acorde(seg, t):
  a = 'N'
  for t0, n in seg:
    if t0 <= t + 0.05: a = n
  return a
# ---- cuerda en el dibujo del acorde (lo que se va a implementar) ----
def cuerda_en_forma(midi, ac):
  fo = FORMAS.get(ac)
  if not fo: return None
  for c in range(6):
    if fo[c] >= 0 and CU[c] + fo[c] == midi: return (c, fo[c], 'acorde')
  # fuera del acorde: lugar más cercano a la ventana de trastes del dibujo (0..max+1), primero cuerdas sin usar por el acorde
  tr = [t for t in fo if t > 0]; lo = 0; hi = max(tr + [3]) + 1
  mejor = None
  for c in range(6):
    t = midi - CU[c]
    if t < 0 or t > 15: continue
    dist = 0 if lo <= t <= hi else min(abs(t - lo), abs(t - hi))
    costo = dist * 10 + (0.5 if t == 0 else 0) * -1 + t * 0.1
    if mejor is None or costo < mejor[0]: mejor = (costo, c, t, 'cerca' if dist == 0 else 'lejos')
  return (mejor[1], mejor[2], mejor[3]) if mejor else None
def evaluar(caso, r, tol=0.07):
  gt = caso['ev']; det = r['notas']; usados = set(); ok = 0; cuerdas_ok = 0; cuerdas_n = 0; lejos = 0
  vistos = [n for p in r['pasajes'] for n in p['notas']]
  for t, m, c in gt:
    best = None
    for j, (td, md) in enumerate(det):
      if j in usados or md != m or abs(td - t) > tol: continue
      if best is None or abs(td - t) < abs(det[best][0] - t): best = j
    if best is not None:
      usados.add(best); ok += 1
      cf = cuerda_en_forma(m, acorde(caso['seg'], t)); cuerdas_n += 1
      if cf and cf[0] == c: cuerdas_ok += 1
      if cf and cf[2] == 'lejos': lejos += 1
  P = ok / max(1, len(det)); R = ok / len(gt); F = 2 * P * R / max(1e-9, P + R)
  # en los pasajes (lo que ve el usuario): notas con la altura correcta
  okv = sum(1 for td, md in vistos if any(abs(td - t) <= tol and md == m for t, m, c in gt))
  # tipo: % del tiempo de las notas que cae en un tramo del tipo correcto
  tipo_ok = np.mean([any(a <= t <= b and k == caso['tipo'] for a, b, k in r['tramos']) for t, m, c in gt])
  cubre = len([1 for t, m, c in gt if any(p['t0'] - 0.1 <= t <= p['t1'] for p in r['pasajes'])]) / len(gt)
  return dict(F=F, P=P, R=R, cuerda=cuerdas_ok / max(1, cuerdas_n), lejos=lejos / max(1, cuerdas_n), tipo=tipo_ok,
              en_pasajes=cubre, pasaje_ok=okv / max(1, len(vistos)))
if __name__ == '__main__':
  casos = json.load(open('casos.json')); res = []
  for c in casos:
    x, _ = librosa.load(c['wav'], sr=22050); r = reglas(x, c['seg']); e = evaluar(c, r); res.append((c, e))
    print(f"{c['nombre']:48s}", {k: round(v, 2) for k, v in e.items()}, flush=True)
  for tipo in ['arpegio', 'punteo']:
    E = [e for c, e in res if c['tipo'] == tipo]
    print('PROMEDIO', tipo, {k: round(float(np.mean([e[k] for e in E])), 3) for k in E[0]})
