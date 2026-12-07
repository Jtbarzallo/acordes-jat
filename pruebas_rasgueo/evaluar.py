import sys, glob, time, numpy as np, librosa, mir_eval
sys.path.insert(0,'/home/claude/rasgueo'); import ref
D='/tmp/klang/g/dataset/klangio-gst-mm-2025/'
def leer(fn):
  r=[l.rstrip('\n').split('\t') for l in open(fn) if l.strip()]
  return [(float(a),b,c.replace('-major',':maj').replace('-minor',':min')) for a,b,c in r]
def medir(gt, est):
  g=lambda L,a=None: np.array(sorted(t for t,x,*_ in L if a is None or x==a))
  def f(r,e): return np.nan if len(r)==0 else mir_eval.onset.f_measure(r,e)[0]
  return dict(todo=f(g(gt),g(est)), abajo=f(g(gt,'D'),g(est,'D')), arriba=f(g(gt,'U'),g(est,'U')))
def correr(run, archivos, tipo='phone', mod=None, th=0.3):
  R=[]
  for fs in archivos:
    gt=leer(fs); x,_=librosa.load(fs.replace('.strums',f'_{tipo}.wav'),sr=16000,mono=True)
    if mod: x=mod(x)
    st,ch=ref.salidas(run,x); est=ref.golpes(st,ch,th); R.append(medir(gt,est))
  return {k: round(float(np.nanmean([r[k] for r in R])),3) for k in R[0]}
if __name__=='__main__':
  m=ref.cargar(); run=ref.torch_run(m)
  A=sorted(glob.glob(D+'recording_1*.strums'))
  t=time.time(); print('phone',correr(run,A,'phone'), round(time.time()-t,1),'s'); print('line',correr(run,A,'line'))
