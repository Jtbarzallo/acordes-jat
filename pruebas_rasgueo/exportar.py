import sys, torch, numpy as np
sys.path.insert(0,'/home/claude/rasgueo'); import ref
m=ref.cargar()
class W(torch.nn.Module):
  def __init__(s,m): super().__init__(); s.m=m
  def forward(s,x): o=s.m(x); return o['reg_strums_output'], o['chords_output']
w=W(m).eval(); x=torch.randn(1,160000)*0.1
torch.onnx.export(w,(x,),'rasgueo_fp32.onnx',input_names=['audio'],output_names=['golpes','acordes'],
  dynamic_axes={'audio':{1:'n'},'golpes':{1:'t'},'acordes':{1:'t'}},opset_version=17,dynamo=False)
print('ok')
