# examen de dedos: guitarra de nylon real (muestras de la app), notas conocidas, sola y dentro de una canción separada
import numpy as np,subprocess,json,sys,os,glob
sys.argv=['x','m'];src=open('/tmp/w/prep.py').read().split("modo=sys.argv[1]")[0];exec(src)
M='/home/claude/acordes-jat/muestras/nylon/';S={int(os.path.basename(f)[:-4]):ff(f,44100) for f in glob.glob(M+'[0-9]*.ogg')}
rg=np.random.default_rng(7)
def nota(m):
  k=min(S,key=lambda q:abs(q-m));a=S[k];r=2**((m-k)/12);n=int(min(len(a)/r,44100*1.6));y=np.interp(np.arange(n)*r,np.arange(len(a)),a);y[-4000:]*=np.linspace(1,0,4000);return y
AC=[[45,52,57,60,64],[41,53,57,60,65],[48,52,55,60,64],[43,50,55,59,67],[40,52,56,59,64],[50,57,62,65,69]]
def pieza(tipo,bpm):
  sp=60/bpm;L=[];t=.8;b=0
  while t<34:
    A=AC[b%len(AC)]if b%2 else AC[(b//2)%len(AC)]
    if tipo=='16': P=[(i/4,[A[[0,2,3,4,3,2,3,2][i%8]]]) for i in range(16)]
    if tipo=='pinch': P=[(0,[A[0],A[4]]),(.5,[A[2]]),(1,[A[3]]),(1.5,[A[2]]),(2,[A[1],A[4]+2]),(2.5,[A[2]]),(3,[A[3],A[0]]),(3.5,[A[2]])]
    if tipo=='tres': P=[(0,[A[0]]),(.5,[A[2],A[3],A[4]]),(1.5,[A[2],A[3],A[4]]),(2,[A[1]]),(2.5,[A[2],A[3],A[4]]),(3.5,[A[4]])]
    if tipo=='mel': P=[(x,[A[4]+int(rg.integers(0,5))]) for x in (0,.75,1,1.5,2.5,3,3.5)]+[(0,[A[0]]),(2,[A[1]])]
    for x,n in P:
      for k,m in enumerate(n): L.append((t+x*sp+rg.normal()*.008+k*.006,m,rg.uniform(.6,1)))
    t+=4*sp;b+=1
  x=np.zeros(44100*37,np.float32)
  L.sort(); 
  for u,m,v in L:
    y=nota(m)*v;i=int(u*44100);x[i:i+len(y)]+=y[:len(x)-i]
  return x,L
voz=np.fromfile('/tmp/w/p_voz44.f32',np.float32)[44100*24:]
W='/tmp/w/ex2/';os.makedirs(W,exist_ok=True)
op=o.SessionOptions();op.graph_optimization_level=o.GraphOptimizationLevel.ORT_DISABLE_ALL;op.enable_cpu_mem_arena=False;op.enable_mem_pattern=False;op.intra_op_num_threads=2
Q=o.InferenceSession('/tmp/w/g.onnx',op)
for i,(tp,bpm) in enumerate([('16',72),('pinch',84),('tres',96),('mel',90),('16',105),('pinch',120)]):
  g,L=pieza(tp,bpm);g=g/np.sqrt((g**2).mean())*.09;q=f'{i}{tp}';json.dump([[float(a),int(b)] for a,b,c in L],open(W+q+'.json','w'))
  g.tofile('/tmp/w/t.f32');bp(ff('/tmp/w/t.f32',22050,raw=44100),W+q+'l.on');ia(ff('/tmp/w/t.f32',16000,raw=44100),W+q+'l.bin')
  v=voz[:len(g)];v=v/np.sqrt((v**2).mean())*.08;x=np.zeros(len(g),np.float32);env=np.arange(8000)/44100;k=0
  for u in np.arange(.8,36,60/bpm):
    j=int(u*44100);y=np.sin(2*np.pi*(50*env-np.exp(-env*30)))*np.exp(-env*18)*.5 if k%2==0 else rg.normal(size=8000)*np.exp(-env*25)*.18;x[j:j+8000]+=y.astype(np.float32);k+=1
  mix=g+v+x;N=343980;ov=N//4;st=N-ov;ven=np.ones(N,np.float32);r=np.linspace(0,1,ov,dtype=np.float32);ven[:ov]=r;ven[-ov:]=r[::-1];out=np.zeros(len(g)+N,np.float32);pw=out.copy()
  for z in range(0,len(g),st):
    b=np.zeros((1,2,N),np.float32);c=mix[z:z+N];b[0,:,:len(c)]=c;y=Q.run(None,{Q.get_inputs()[0].name:b})[0].reshape(6,2,N);out[z:z+N]+=y[4].mean(0)*ven;pw[z:z+N]+=ven
  (out/np.maximum(pw,1e-8))[:len(g)].tofile('/tmp/w/t.f32');bp(ff('/tmp/w/t.f32',22050,raw=44100),W+q+'m.on');ia(ff('/tmp/w/t.f32',16000,raw=44100),W+q+'m.bin');print(q,len(L),flush=True)
