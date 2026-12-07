# Simula lo que hará el celular: audio -> modelo por ventanas -> archivo de bytes; compara golpes Python vs JS
import sys,glob,json,subprocess,numpy as np,onnxruntime as ort,librosa
sys.path.insert(0,'.'); import ref, evaluar as E
so=ort.SessionOptions(); so.intra_op_num_threads=2
S=ort.InferenceSession('rasgueo_w16.onnx',so,providers=['CPUExecutionProvider']); RUN=lambda g: S.run(None,{'audio':g})
def archivo(st,ch,fn):
  q=np.clip(np.concatenate([st,ch],1)*255,0,255).astype(np.uint8)  # (int)(x*255) trunca, igual que Kotlin toInt()
  open(fn,'wb').write(np.int32(q.shape[0]).tobytes()+q.tobytes()); return q
R=[];Rq=[]
for fs in sorted(glob.glob(E.D+'recording_1*.strums'))[1:6]:
  x,_=librosa.load(fs.replace('.strums','_phone.wav'),sr=16000)
  st,ch=ref.salidas(RUN,x); q=archivo(st,ch,'/tmp/r.bin')
  py=ref.golpes(q[:,:3]/255.,q[:,3:]/255.)
  js=json.loads(subprocess.run(['node','-e',"global.window=global;require('/home/claude/acordes-jat/acordes.js');const b=require('fs').readFileSync('/tmp/r.bin');console.log(JSON.stringify(window.AcordesJAT.golpesIA(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))))"],capture_output=True,text=True).stdout)
  ig=len(py)==len(js) and all(abs(a[0]-b[0])<0.002 and a[1]==b[1] and ref.CH[[*ref.CH].index(a[2])]==ref.CH[b[2]] for a,b in zip(py,js))
  gt=E.leer(fs); R.append(E.medir(gt,ref.golpes(st,ch))['todo']); Rq.append(E.medir(gt,js and [(a,b,0) for a,b,c in js])['todo'])
  print(fs[-20:],'golpes',len(py),len(js),'iguales' if ig else 'DIFERENTES', round(R[-1],3), round(Rq[-1],3))
print('F1 sin redondear',round(np.mean(R),3),'| con bytes (lo del celular)',round(np.mean(Rq),3))
