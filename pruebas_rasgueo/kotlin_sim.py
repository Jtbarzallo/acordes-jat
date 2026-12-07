# Copia línea por línea de la lógica de Rasgueo.kt (ventanas, cuadros útiles, bytes) para compararla con el original
import sys,glob,numpy as np,onnxruntime as ort,librosa
sys.path.insert(0,'.'); import ref, evaluar as E
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession('rasgueo_w16.onnx',so,providers=['CPUExecutionProvider'])
SEG=160000; MEDIO=80000; CU=1001
def kotlin(audio0):
  n0=len(audio0); nPad=((n0+SEG-1)//SEG)*SEG; audio=np.zeros(nPad,np.float32); audio[:n0]=audio0
  nVen=(nPad-SEG)//MEDIO+1; nF=n0//160+1; out=np.zeros((nF,27),np.uint8); esc=0
  for v in range(nVen):
    g,a=S.run(None,{'audio':audio[v*MEDIO:v*MEDIO+SEG][None]}); g=g[0]; a=a[0]
    util=CU-1; desde=0 if (nVen==1 or v==0) else util//4; hasta=CU if nVen==1 else (util if v==nVen-1 else util*3//4)
    for f in range(desde,hasta):
      if esc>=nF: break
      out[esc,:3]=np.clip((g[f]*255).astype(np.int64),0,255); out[esc,3:]=np.clip((a[f]*255).astype(np.int64),0,255); esc+=1
  return out
for fs,corte in [(sorted(glob.glob(E.D+'recording_1*.strums'))[2],None),(sorted(glob.glob(E.D+'recording_1*.strums'))[3],7*16000),(sorted(glob.glob(E.D+'recording_1*.strums'))[3],160000)]:
  x,_=librosa.load(fs.replace('.strums','_phone.wav'),sr=16000); x=x[:corte] if corte else x
  st,ch=ref.salidas(lambda g:S.run(None,{'audio':g}),x)
  q=np.clip(np.concatenate([st,ch],1)*255,0,255).astype(np.uint8)
  k=kotlin(x); n=min(len(k),len(q))
  print(f'{len(x)/16000:6.1f} s  cuadros kotlin {len(k)} original {len(q)}  iguales en los comunes: {np.array_equal(k[:n],q[:n])}  resto del original vacío: {q[n:].max() if len(q)>n else 0}')
