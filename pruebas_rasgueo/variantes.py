import sys,glob,time,numpy as np,onnxruntime as ort
sys.path.insert(0,'.'); import evaluar as E
A=sorted(glob.glob(E.D+'recording_1*.strums'))
for nom in sys.argv[1:]:
  so=ort.SessionOptions(); so.intra_op_num_threads=2
  s=ort.InferenceSession(nom,so,providers=['CPUExecutionProvider'])
  t=time.time(); r=E.correr(lambda seg: s.run(None,{'audio':seg}),A,'phone'); print(nom,r,round(time.time()-t),'s',flush=True)
