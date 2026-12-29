import bpy,numpy as np,math
S=.002; G0=944.
def P(v): v=np.asarray(v,float).reshape(-1,3); return np.c_[v[:,0],v[:,1]-765,G0-v[:,2]]*S
def Pinv(c): c=np.asarray(c,float)/S; return np.c_[c[:,0],c[:,1]+765,G0-c[:,2]]
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,col,rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a].default_value=v
    return m
def srgb(h): c=np.array([int(h[i:i+2],16) for i in(0,2,4)])/255; return tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))
