import sys,glob,numpy as np,onnxruntime as ort,librosa,soundfile as sf
sys.path.insert(0,'.'); import ref, evaluar as E
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession('rasgueo_w16.onnx',so,providers=['CPUExecutionProvider']); RUN=lambda g: S.run(None,{'audio':g})
def caja(x,sr,SR=16000):  # igual que Notas.kt
  n0=int(len(x)*SR/sr); paso=sr/SR; r2=max(0,int(paso/2)); c=(np.arange(n0)*paso).astype(np.int64)
  acc=np.zeros(n0); k=np.zeros(n0)
  for j in range(-r2,r2+1):
    i=c+j; ok=(i>=0)&(i<len(x)); acc[ok]+=x[i[ok]]; k[ok]+=1
  return (acc/np.maximum(k,1)).astype(np.float32)
def fir(x,sr,SR=16000,T=48):  # pasa-bajos (sinc con ventana) a 7,2 kHz + interpolación lineal
  fc=0.45*SR/sr; n=np.arange(-T,T+1); h=2*fc*np.sinc(2*fc*n)*np.hanning(2*T+1); h/=h.sum()
  y=np.convolve(x,h,'same'); n0=int(len(x)*SR/sr); p=np.arange(n0)*sr/SR; i=p.astype(np.int64); f=p-i
  i1=np.minimum(i+1,len(y)-1); return (y[i]*(1-f)+y[i1]*f).astype(np.float32)
res={'librosa':[],'caja (como Notas)':[],'filtro + lineal':[]}
for fs in sorted(glob.glob(E.D+'recording_1*.strums'))[::3][:8]:
  x,sr=sf.read(fs.replace('.strums','_phone.wav'),dtype='float32'); gt=E.leer(fs)
  for nom,f in [('librosa',lambda x:librosa.resample(x,orig_sr=sr,target_sr=16000)),('caja (como Notas)',lambda x:caja(x,sr)),('filtro + lineal',lambda x:fir(x,sr))]:
    st,ch=ref.salidas(RUN,f(x)); res[nom].append(E.medir(gt,ref.golpes(st,ch)))
for k,R in res.items(): print(f'{k:20s}',{a: round(float(np.nanmean([r[a] for r in R])),3) for a in R[0]})
