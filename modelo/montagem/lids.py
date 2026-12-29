"""eyelid opening traced on the sheet; u = outward distance from the eye centre, value = row offset from 228.4"""
import numpy as np
from scipy.interpolate import PchipInterpolator as _P
_t=np.array([(18.7,231.0),(16.1,227.0),(12.8,224.3),(9.5,222.3),(5,220.9),(.3,220.4),(-4.5,221.4),(-8.9,223.3),(-12.5,225.8),(-15.8,229.0),(-19.4,232.2)])[::-1]
_b=np.array([(18.7,231.0),(16.4,232.2),(12.8,233.6),(6.1,235.2),(0,235.6),(-5,235.1),(-10.5,233.9),(-15.5,232.9),(-19.4,232.2)])[::-1]
EX,EY,ER,RB=40.,689.5,228.4,18.5
_T=_P(_t[:,0],_t[:,1]-ER);_B=_P(_b[:,0],_b[:,1]-ER)
UI,UO=-19.4,18.7
def top(u): return _T(np.clip(np.asarray(u,float),UI,UO)).astype(np.float32)
def bot(u): return _B(np.clip(np.asarray(u,float),UI,UO)).astype(np.float32)

# the eyeball: a bigger sphere centred nearer the nose, so the eye turns with the face and the iris shows in profile
RG,CXO,CY=32.,12.,702.2      # radius, how far the centre sits inwards of the opening, depth of the centre
def front(u,w,rad):          # depth of the sphere's front at outward offset u, row offset w
    return CY-np.sqrt(np.maximum(rad**2-(np.asarray(u,float)+CXO)**2-np.asarray(w,float)**2,0))
