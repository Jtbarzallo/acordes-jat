import sys,glob,numpy as np,onnxruntime as ort,librosa
sys.path.insert(0,'.'); import ref, evaluar as E
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession('rasgueo_w16.onnx',so,providers=['CPUExecutionProvider']); RUN=lambda g: S.run(None,{'audio':g})
A=sorted(glob.glob(E.D+'recording_1*.strums'))[::2][:12]; AUD={fs: librosa.load(fs.replace('.strums','_phone.wav'),sr=16000)[0] for fs in A}
OBJ=float(sys.argv[1])
def norm(x):  # ganancia única para toda la canción: el 95 % más fuerte de los cuadros a un nivel fijo
  w=x[:len(x)//1600*1600].reshape(-1,1600); e=np.sqrt((w**2).mean(1)); nivel=np.percentile(e,95)
  return x*min(OBJ/max(nivel,1e-6),100.0)
for nom,f in [('base',lambda x:x),('base normalizado',norm),('-30 dB normalizado',lambda x:norm(x*0.03)),('-15 dB normalizado',lambda x:norm(x*0.18)),('+ saturado normalizado',lambda x:norm(np.clip(x*8,-1,1)))]:
  R=[E.medir(E.leer(fs),ref.golpes(*ref.salidas(RUN,f(AUD[fs]).astype(np.float32)))) for fs in A]
  print(f'{nom:24s}',{k: round(float(np.nanmean([r[k] for r in R])),3) for k in R[0]},flush=True)
