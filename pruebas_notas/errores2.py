import json, numpy as np, librosa, collections
import medir as Mx
casos = json.load(open('casos.json'))
dist=[]; rel=collections.Counter(); off=[]; perd=collections.Counter()
for c in casos[::3]:
  x, _ = librosa.load(c['wav'], sr=22050); r = Mx.reglas(x, c['seg']); gt = c['ev']
  for td, md in r['notas']:
    ok=[t for t,m,_ in gt if m==md and abs(t-td)<=0.07]
    if ok: off.append(td-min(ok,key=lambda t:abs(t-td))); continue
    if any(abs(t-td)<=0.07 for t,_,_ in gt): continue
    j=min(range(len(gt)),key=lambda i:abs(gt[i][0]-td)); dist.append(td-gt[j][0])
    prev=[g for g in gt if g[0]<td]; 
    if prev: rel[('misma altura que una nota anterior que sigue sonando' if any(m==md for _,m,_ in prev[-6:]) else 'otra')]+=1
  for t,m,_ in gt:
    if any(abs(td-t)<=0.07 and md==m for td,md in r['notas']): continue
    prev=[g for g in gt if g[0]<t][-1:] 
    perd['misma cuerda/altura que la anterior' if prev and prev[0][1]==m else ('más grave que la anterior' if prev and m<prev[0][1] else 'más aguda que la anterior')]+=1
print('retraso de notas bien detectadas (ms): mediana %.0f, p10 %.0f, p90 %.0f'%tuple(np.percentile(np.array(off)*1000,[50,10,90])))
print('notas de más: distancia a la nota real más cercana (ms) percentiles 10/50/90:', np.round(np.percentile(np.array(dist)*1000,[10,50,90])))
print(rel); print('perdidas:',perd)
