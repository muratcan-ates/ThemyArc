import cadquery as cq, numpy as np, math as m
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[1]/'CAD'
# Editable STEP bodies also serve as an independent analytic reference.
def exportstep(s,name):
 fn=str(root/(name+'.step'))
 cq.exporters.export(s,fn)
 body=cq.importers.importStep(fn)
 assert body.val().isValid() and len(body.solids().vals()) == 1
 return body.val().Volume()
def link(d):
 s=cq.Workplane("XY").center(50,0).slot2D(118,18).extrude(4)
 s=s.faces('>Z').workplane(centerOption='CenterOfBoundBox').slot2D(70,6).cutThruAll()
 return s.faces('>Z').workplane(centerOption='CenterOfBoundBox').pushPoints([(-50,0),(50,0)]).hole(d)
def sample():
 s=cq.Workplane('XY').polyline([(0,0),(50,0),(50,14),(3,14),(0,11)]).close().extrude(4)
 for i in range(5):
  s=s.cut(cq.Workplane("XY").center(5+10*i,7).circle((3+.15*i)/2).extrude(4))
 return s
def checkmesh(fn,dim,holes,vol_ref):
 t=np.fromfile(fn,dtype=np.dtype([('norm','<f4',3),('p','<f4',(3,3)),('attr','u2')]),offset=84)['p'].astype(float)
 assert len(t)==int.from_bytes(Path(fn).read_bytes()[80:84],'little')
 dim2=np.ptp(t.reshape(-1,3),axis=0)
 assert np.allclose(dim,dim2,atol=1e-4)
 edges=Counter()
 pts=set()
 for u,v,w in t:
  a,b,c=map(tuple,(u,v,w))
  pts.update([a,b,c]); edges.update([(a,b),(b,c),(c,a)])
 assert all(k==1 and edges[(b,a)]==1 for (a,b),k in edges.items())
 assert len(pts)-len(edges)//2+len(t)==2-2*holes
 assert np.min(np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1))>1e-7
 vol=np.einsum("ij,ij->",t[:,0],np.cross(t[:,1],t[:,2]))/6
 assert abs(vol-vol_ref)/vol_ref<1e-4
 print(Path(fn).name,dim2,len(t),'facets, closed manifold, volume',round(vol,3),'vs STEP',round(vol_ref,3))
for d in [3.,3.15,3.30,3.45,3.60]:
 name=f'Kol_{d:.2f}mm'
 s=link(d)
 v=exportstep(s,name)
 checkmesh(root/(name+'.stl'),[118,18,4],3,v)
v=exportstep(sample(),'Numune')
checkmesh(root/'Numune.stl',[50,14,4],5,v)
