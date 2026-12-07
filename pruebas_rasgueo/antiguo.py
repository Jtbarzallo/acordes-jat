# Método actual de la app: Basic Pitch (nmp.onnx, como Notas.kt) + AcordesJAT.tecnicas → golpes ↓↑. Mismas grabaciones.
import sys,glob,json,subprocess,numpy as np,onnxruntime as ort,librosa
sys.path.insert(0,'.'); import evaluar as E
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession('nmp.onnx',so,providers=['CPUExecutionProvider'])
ent=S.get_inputs()[0].name; outs=[o.name for o in S.get_outputs()]; sal=[o for o in outs if o.endswith(':2')] or [outs[1]]
N=43844; OLAP=30; OLEN=OLAP*256; PASO=N-OLEN
def notas(x):
  n0=len(x); nT=n0//256; out=np.zeros((nT,88),np.uint8); esc=0; i=0; tot=n0+OLEN//2
  while i<tot and esc<nT:
    v=np.zeros(N,np.float32); k=np.arange(N)+i-OLEN//2; ok=(k>=0)&(k<n0); v[ok]=x[k[ok]]
    y=S.run(sal,{ent:v[None,:,None]})[0].reshape(172,88)
    for f in range(OLAP//2,172-OLAP//2):
      if esc>=nT: break
      out[esc]=np.clip(y[f]*255,0,255).astype(np.uint8); esc+=1
    i+=PASO
  return out
A=sorted(glob.glob(E.D+'recording_1*.strums'))[::2][:12]; R=[]
for fs in A:
  x,_=librosa.load(fs.replace('.strums','_phone.wav'),sr=22050); on=notas(x)
  open('/tmp/on.bin','wb').write(on.tobytes())
  js=subprocess.run(['node','-e',f"global.window=global;require('/home/claude/acordes-jat/acordes.js');const b=require('fs').readFileSync('/tmp/on.bin');const r=window.AcordesJAT.tecnicas(new Uint8Array(b.buffer,b.byteOffset,b.length),{on.shape[0]},[]);console.log(JSON.stringify(r.golpes))"],capture_output=True,text=True)
  g=json.loads(js.stdout); R.append(E.medir(E.leer(fs),[(t,d,0) for t,d,*_ in g]))
  print(fs[-20:],len(g),{k:round(v,3) for k,v in R[-1].items()},flush=True)
print('MÉTODO ANTERIOR',{k: round(float(np.nanmean([r[k] for r in R])),3) for k in R[0]})
