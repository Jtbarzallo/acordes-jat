import sys,glob,time,numpy as np,onnxruntime as ort,librosa,soundfile as sf
sys.path.insert(0,'.'); import ref, evaluar as E
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession('rasgueo_w16.onnx',so,providers=['CPUExecutionProvider']); RUN=lambda g: S.run(None,{'audio':g})
rng=np.random.default_rng(3); SR=16000
def det(x): st,ch=ref.salidas(RUN,x.astype(np.float32)); return ref.golpes(st,ch)
def prom(R): return {k: round(float(np.nanmean([r[k] for r in R])),3) for k in R[0]}
# 1) grabaciones independientes 2022
for tipo in ['phone','line']:
  R=[]
  for fs in sorted(glob.glob('/tmp/klang/g2/dataset/*.strums')):
    gt=E.leer(fs); x,_=librosa.load(fs.replace('.strums',f'_{tipo}.wav'),sr=SR); R.append(E.medir(gt,det(x)))
  print('independiente 2022',tipo,prom(R),flush=True)
# 2) silencio y ruido puro (no debería ver golpes)
for nom,x in [('silencio 60 s',np.zeros(60*SR)),('ruido de fondo 60 s',rng.normal(0,0.02,60*SR)),
              ('voz/hablado sintético 60 s',sum(np.sin(2*np.pi*f*(1+0.02*np.sin(2*np.pi*5*np.arange(60*SR)/SR))*np.arange(60*SR)/SR)/(i+1) for i,f in enumerate([180,360,540,720]))*0.1*(np.sin(2*np.pi*0.7*np.arange(60*SR)/SR)>0))]:
  print(f'{nom}: golpes falsos = {len(det(x))}',flush=True)
# 3) guitarra sintética (cuerdas pulsadas) con patrón conocido
def cuerda(f,n,sr=SR):
  N=int(sr/f); buf=rng.uniform(-1,1,N); out=np.zeros(n)
  for i in range(n): out[i]=buf[i%N]; buf[i%N]=0.996*0.5*(buf[i%N]+buf[(i+1)%N])
  return out
MIDI=[40,47,52,56,59,64]  # Mi mayor
FR=[440*2**((m-69)/12) for m in MIDI]
TAB=[[cuerda(f,int(1.2*SR)) for _ in range(3)] for f in FR]
def guitarra(patron,bpm,comp=4,dur=30):
  y=np.zeros(dur*SR+SR); gt=[]; g=60/bpm; t=0.5
  while t<dur:
    for b,d in patron:
      tt=t+b*g
      if tt>=dur: break
      orden=range(6) if d=='D' else range(5,1,-1); dt=0.012 if d=='D' else 0.008; f=1.0 if d=='D' else 0.7
      for k,c in enumerate(orden):
        i=int((tt+k*dt)*SR); w=TAB[c][rng.integers(3)]; m=min(len(w),len(y)-i); y[i:i+m]+=w[:m]*f*0.15
      gt.append((tt,d,'N'))
    t+=comp*g
  return y[:dur*SR],gt
for nom,pat,bpm in [('balada ↓ ↓↑ ↑↓↑',[(0,'D'),(1,'D'),(1.5,'U'),(2.5,'U'),(3,'D'),(3.5,'U')],90),('rock ↓↑ x4',[(b/2,'DU'[b%2]) for b in range(8)],110),('lento ↓',[(0,'D'),(2,'D')],70)]:
  x,gt=guitarra(pat,bpm); print('guitarra sintética',nom,prom([E.medir(gt,det(x))]),flush=True)
# 4) "canción completa": guitarra real + batería + bajo + voz sintética
fs=sorted(glob.glob(E.D+'recording_1*.strums'))[4]; g,_=librosa.load(fs.replace('.strums','_phone.wav'),sr=SR); gt=E.leer(fs)
def rms(x): return np.sqrt(np.mean(x**2))
n=len(g); t=np.arange(n)/SR
voz=sum(np.sin(2*np.pi*f*(1+0.01*np.sin(2*np.pi*5.5*t))*t)/(i+1) for i,f in enumerate([330,660,990]))*(np.sin(2*np.pi*0.25*t)>-0.3)
bajo=np.sin(2*np.pi*82*t)*(0.6+0.4*np.sign(np.sin(2*np.pi*1.5*t)))
import duras_bateria as DB
bat=DB.bateria(np.zeros(n),bpm=96)
for nivel in [0.5,1.0]:
  mezcla=g+nivel*(voz/rms(voz)+bajo/rms(bajo)+bat/rms(bat))*rms(g)/1.7
  print(f'canción completa (acompañamiento x{nivel})',prom([E.medir(gt,det(mezcla))]),flush=True)
