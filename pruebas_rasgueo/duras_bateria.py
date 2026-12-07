import numpy as np, scipy.signal as sg
rng=np.random.default_rng(11)
def bateria(x, bpm=100):
  y=np.zeros_like(x); sr=16000; p=int(sr*60/bpm/2); t=np.arange(int(.15*sr))/sr
  kick=np.sin(2*np.pi*(55+60*np.exp(-t*40))*t)*np.exp(-t*25)
  snare=rng.normal(0,1,len(t))*np.exp(-t*30); hat=sg.lfilter([1,-1],[1],rng.normal(0,1,len(t)))*np.exp(-t*80)*.4
  for k,i in enumerate(range(0,len(x)-len(t),p)):
    y[i:i+len(t)]+=hat
    if k%4==0: y[i:i+len(t)]+=kick*2
    if k%4==2: y[i:i+len(t)]+=snare
  return y
