# examen: guitarra real anotada, sola (l) y metida en una canción con voz y batería y vuelta a separar (m)
import numpy as np,onnxruntime as o,subprocess,sys,glob,os
D='/tmp/klang/dataset/klangio-gst-mm-2025/';W='/tmp/w/ex/';os.makedirs(W,exist_ok=True)
def ff(src,sr,ch=1,raw=None): return np.frombuffer(subprocess.run(['ffmpeg','-v','error']+(['-f','f32le','-ar',str(raw),'-ac','1'] if raw else [])+['-i',src,'-ac',str(ch),'-ar',str(sr),'-f','f32le','-'],stdout=subprocess.PIPE).stdout,np.float32)
op=o.SessionOptions();op.intra_op_num_threads=2
R=o.InferenceSession('/tmp/w/r.onnx',op);B=o.InferenceSession('/home/claude/acordes-jat/android/app/src/main/assets/nmp.onnx',op)
def ia(a0,f):
  a0=a0/max(1e-6,np.abs(a0).max())*.9;G=160000;M=80000;n0=len(a0);nP=-(-n0//G)*G;a=np.zeros(nP,np.float32);a[:n0]=a0;nV=(nP-G)//M+1;nF=n0//160+1;out=np.zeros((nF,27),np.uint8);e=0
  for v in range(nV):
    g,c=R.run(None,{'audio':a[v*M:v*M+G][None]});g=g[0];c=c[0];d=0 if v==0 else 250;h=1000 if v==nV-1 else 750;k=min(h-d,nF-e);out[e:e+k,:3]=np.clip(g[d:d+k]*255,0,255);out[e:e+k,3:]=np.clip(c[d:d+k]*255,0,255);e+=k
  open(f,'wb').write(np.int32(nF).tobytes()+out.tobytes())
def bp(a,f):
  N=43844;OL=7680;nT=len(a)//256;on=[];i=0;b=np.concatenate([np.zeros(OL//2,np.float32),a,np.zeros(N,np.float32)])
  while len(on)*142<nT: on.append(B.run(['StatefulPartitionedCall:2'],{B.get_inputs()[0].name:b[i:i+N][None,:,None]})[0][0,15:157]);i+=N-OL
  m=np.clip(np.concatenate(on)[:nT]*255,0,255).astype(np.uint8);open(f,'wb').write(np.int32(nT).tobytes()+m.tobytes())
modo=sys.argv[1]
if modo=='l':
  for s in sorted(glob.glob(D+'recording_1*.strums')):
    q=os.path.basename(s)[10:14];w=s.replace('.strums','_phone.wav');ff(w,11025).tofile(W+q+'l.f32');ia(ff(w,16000),W+q+'l.bin');bp(ff(w,22050),W+q+'l.on');print(q,flush=True)
else:
  op=o.SessionOptions();op.graph_optimization_level=o.GraphOptimizationLevel.ORT_DISABLE_ALL;op.enable_cpu_mem_arena=False;op.enable_mem_pattern=False;op.intra_op_num_threads=2
  S=o.InferenceSession('/tmp/w/g.onnx',op);voz=np.fromfile('/tmp/w/p_voz44.f32',np.float32)[44100*24:];rg=np.random.default_rng(3)
  for q in sys.argv[2:]:
    g=ff(D+f'recording_{q}_phone.wav',44100)[:44100*40];g=g/np.sqrt((g**2).mean())*.09;v=voz[:len(g)];v=v/np.sqrt((v**2).mean())*.08
    t=np.array([float(l.split('\t')[0]) for l in open(D+f'recording_{q}.strums')]);x=np.zeros(len(g),np.float32)
    # batería en el pulso de la anotación (primer golpe + múltiplos de 2 veces el espacio más corto común)
    d=np.diff(t);p=np.median(d[d<np.percentile(d,60)]) if len(d)>4 else .5
    while p<.4:p*=2
    env=np.arange(8000)/44100;k=0
    for u in np.arange(t[0],len(g)/44100-.3,p):
      i=int(u*44100);y=np.sin(2*np.pi*(50*env+30*np.exp(-env*30)/-30))*np.exp(-env*18)*.5 if k%2==0 else rg.normal(size=8000)*np.exp(-env*25)*.18
      x[i:i+8000]+=y.astype(np.float32);k+=1
    mix=g+v+x;N=343980;ov=N//4;st=N-ov;ven=np.ones(N,np.float32);r=np.linspace(0,1,ov,dtype=np.float32);ven[:ov]=r;ven[-ov:]=r[::-1];out=np.zeros(len(g)+N,np.float32);pw=out.copy()
    for i in range(0,len(g),st):
      b=np.zeros((1,2,N),np.float32);c=mix[i:i+N];b[0,:,:len(c)]=c;y=S.run(None,{S.get_inputs()[0].name:b})[0].reshape(6,2,N);out[i:i+N]+=y[4].mean(0)*ven;pw[i:i+N]+=ven
    ou=(out/np.maximum(pw,1e-8))[:len(g)];ou.tofile('/tmp/w/t.f32');mix.astype(np.float32).tofile('/tmp/w/t2.f32')
    ff('/tmp/w/t2.f32',11025,raw=44100).tofile(W+q+'m.f32');ia(ff('/tmp/w/t.f32',16000,raw=44100),W+q+'m.bin');bp(ff('/tmp/w/t.f32',22050,raw=44100),W+q+'m.on');print(q,flush=True)
