# Pruebas duras del detector de rasgueo (sobre 12 grabaciones de prueba con micrófono de celular)
import sys,glob,time,numpy as np,onnxruntime as ort,librosa,scipy.signal as sg,subprocess,os,tempfile
sys.path.insert(0,'.'); import evaluar as E, ref
MOD=sys.argv[1]; so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession(MOD,so,providers=['CPUExecutionProvider']); RUN=lambda seg: S.run(None,{'audio':seg})
A=sorted(glob.glob(E.D+'recording_1*.strums'))[::2][:12]
rng=np.random.default_rng(7)
AUD={fs: librosa.load(fs.replace('.strums','_phone.wav'),sr=16000)[0] for fs in A}
def rms(x): return np.sqrt(np.mean(x**2)+1e-12)
def ruido(db): return lambda x: x+rng.normal(0,1,len(x))*rms(x)/10**(db/20)
def bateria(x, bpm=100):
  y=np.zeros_like(x); sr=16000; p=int(sr*60/bpm/2); t=np.arange(int(.15*sr))/sr
  kick=np.sin(2*np.pi*(55+60*np.exp(-t*40))*t)*np.exp(-t*25)
  snare=rng.normal(0,1,len(t))*np.exp(-t*30); hat=sg.lfilter([1,-1],[1],rng.normal(0,1,len(t)))*np.exp(-t*80)*.4
  for k,i in enumerate(range(0,len(x)-len(t),p)):
    y[i:i+len(t)]+=hat
    if k%4==0: y[i:i+len(t)]+=kick*2
    if k%4==2: y[i:i+len(t)]+=snare
  return x+y*rms(x)/rms(y)
def pasabajos(fc): b,a=sg.butter(6,fc/8000); return lambda x: sg.lfilter(b,a,x)
def mp3(x):
  with tempfile.TemporaryDirectory() as d:
    import soundfile as sf; sf.write(d+'/a.wav',x,16000)
    subprocess.run(['ffmpeg','-loglevel','quiet','-i',d+'/a.wav','-b:a','64k',d+'/a.mp3']); return librosa.load(d+'/a.mp3',sr=16000)[0][:len(x)]
CASOS=[('base',None,1),('ruido fuerte (10 dB)',ruido(10),1),('ruido muy fuerte (0 dB)',ruido(0),1),
  ('volumen muy bajo (-30 dB)',lambda x:x*0.03,1),('saturado',lambda x:np.clip(x*8,-1,1),1),
  ('sin agudos (pasa-bajos 4 kHz)',pasabajos(4000),1),('mp3 64 kbps',mp3,1),
  ('tono +3 semitonos',lambda x:librosa.effects.pitch_shift(x,sr=16000,n_steps=3),1),
  ('tono -3 semitonos',lambda x:librosa.effects.pitch_shift(x,sr=16000,n_steps=-3),1),
  ('15 % más rápido',lambda x:librosa.effects.time_stretch(x,rate=1.15),1/1.15),
  ('con batería encima',bateria,1)]
solo=sys.argv[2:]
for nom,f,esc in CASOS:
  if solo and not any(s in nom for s in solo): continue
  R=[]; t0=time.time()
  for fs in A:
    gt=[(t*esc,a,c) for t,a,c in E.leer(fs)]; x=AUD[fs]; x=f(x) if f else x
    st,ch=ref.salidas(RUN,x.astype(np.float32)); R.append(E.medir(gt,ref.golpes(st,ch)))
  print(f'{nom:32s}', {k: round(float(np.nanmean([r[k] for r in R])),3) for k in R[0]}, f'{time.time()-t0:.0f}s', flush=True)
