# Referencia: modelo de Klangio en PyTorch + posproceso igual al original
import sys, numpy as np, torch, librosa
sys.path.insert(0, '/home/claude/rasgueo')
from kmodel import RegressionWithChordsCRNN
IDX = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
CH = [n+':maj' for n in IDX]+[n+':min' for n in IDX]
def cargar(p='/tmp/klang/m.ckpt'):
  ck = torch.load(p, map_location='cpu', weights_only=False)
  m = RegressionWithChordsCRNN(100, 3, 24)
  m.load_state_dict({k[6:]: v for k, v in ck['state_dict'].items()}); m.eval(); return m
def enframe(x, S):
  b=[]; p=0
  while p+S <= x.shape[1]: b.append(x[:, p:p+S]); p += S//2
  return np.concatenate(b,0)
def deframe(x):
  if x.shape[0]==1: return x[0]
  x=x[:,0:-1,:]; N,S,_=x.shape
  y=[x[0,0:int(S*.75)]]+[x[i,int(S*.25):int(S*.75)] for i in range(1,N-1)]+[x[-1,int(S*.25):]]
  return np.concatenate(y,0)
def salidas(run, x, seg=10.0):
  S=int(16000*seg); x=x[None,:]; n=x.shape[1]
  x=np.concatenate((x,np.zeros((1,int(np.ceil(n/S))*S-n))),1)
  segs=enframe(x,S).astype(np.float32)
  outs=[run(segs[i:i+1]) for i in range(len(segs))]
  st=deframe(np.concatenate([o[0] for o in outs],0)); ch=deframe(np.concatenate([o[1] for o in outs],0))
  return st, ch
def binarizar(r, th, nb=2):
  F,C=r.shape; b=np.zeros_like(r); s=np.zeros_like(r)
  for k in range(C):
    x=r[:,k]
    for n in range(nb,F-nb):
      if x[n]>th and all(x[n-i]>=x[n-i-1] for i in range(nb)) and all(x[n+i]>=x[n+i+1] for i in range(nb)):
        b[n,k]=1
        s[n,k]=(x[n+1]-x[n-1])/(x[n]-x[n+1])/2 if x[n-1]>x[n+1] else (x[n+1]-x[n-1])/(x[n]-x[n-1])/2
  return b,s
def golpes(st, ch, th=0.3):
  b,s=binarizar(st,th); res=[]
  for i in range(b.shape[0]):
    for k,a in enumerate('DUX'):
      if b[i,k]==1 and (i==0 or b[i-1,k]==0):
        t=(i+s[i,k])/100; idx=min(int(round(t*100)),ch.shape[0]-1)
        res.append((t,a,CH[int(np.argmax(ch[idx]))]))
  return res
def torch_run(m):
  def r(seg):
    with torch.no_grad(): o=m(torch.from_numpy(seg))
    return o['reg_strums_output'].numpy(), o['chords_output'].numpy()
  return r
