import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import map_coordinates, gaussian_filter
from skimage.measure import marching_cubes
F=np.float32
# coords: x (px-305.5, + = image right in front view), y = profile px (small=front), r = image row (down)
def grid(x0,x1,y0,y1,r0,r1,h):
    ax=[np.arange(a,b+h,h,dtype=F) for a,b in ((x0,x1),(y0,y1),(r0,r1))]
    X,Y,R=np.meshgrid(*ax,indexing='ij'); return X,Y,R,(ax[0][0],ax[1][0],ax[2][0]),h
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return (b*(1-h)+a*h-k*h*(1-h)).astype(F)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(X,Y,R,c,s,rot=None):
    dx,dy,dr=X-c[0],Y-c[1],R-c[2]
    if rot is not None:
        M=np.array(rot,F); dx,dy,dr=(M[i,0]*dx+M[i,1]*dy+M[i,2]*dr for i in range(3))
    k0=np.sqrt((dx/s[0])**2+(dy/s[1])**2+(dr/s[2])**2); k1=np.sqrt((dx/s[0]**2)**2+(dy/s[1]**2)**2+(dr/s[2]**2)**2)
    return (k0*(k0-1)/np.maximum(k1,1e-6)).astype(F)
def cap(X,Y,R,a,b,ra,rb):
    a=np.array(a,F);b=np.array(b,F);d=b-a
    t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(R-a[2])*d[2])/(d@d),0,1)
    q=np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(R-a[2]-t*d[2])**2)
    return (q-(ra+(rb-ra)*t)).astype(F)
def tube(X,Y,R,pts,rad,k=0):
    pts=np.array(pts,F); rad=np.broadcast_to(np.array(rad,F),(len(pts),)); o=None
    for i in range(len(pts)-1):
        c=cap(X,Y,R,pts[i],pts[i+1],rad[i],rad[i+1]); o=c if o is None else (np.minimum(o,c) if k==0 else smin(o,c,k))
    return o
def smooth_pts(p,n):
    p=np.array(p,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return CubicSpline(t,p)(np.linspace(0,t[-1],n))
def norm(f,h):
    g=np.gradient(f,h); m=np.sqrt(g[0]**2+g[1]**2+g[2]**2); return (f/np.maximum(m,1e-3)).astype(F)
def loft(X,Y,R,h,rows,cx,hw,cy,hd,p=2.0,sq=False):
    """generalised cylinder along r with interpolated centre/half sizes"""
    r=R[0,0,:]; 
    I=lambda v:PchipInterpolator(rows,v,extrapolate=True)(np.clip(r,rows[0],rows[-1])).astype(F)
    J=(lambda v:np.sqrt(np.maximum(I(np.square(v)),.25))) if sq else I
    CX,HW,CY,HD=I(cx),J(hw),I(cy),J(hd); P=I(p) if np.ndim(p) else np.full_like(CX,p)
    f=((np.abs((X-CX)/HW)**P+np.abs((Y-CY)/HD)**P)**(1/P)-1)*np.minimum(HW,HD)
    return f.astype(F)
def mesh(f,org,h,sm=0):
    if sm: f=gaussian_filter(f,sm)
    v,t,n,_=marching_cubes(f,0.0173,spacing=(h,)*3); return v+np.array(org),t
def sample(f,org,h,p):
    return map_coordinates(f,((p-np.array(org))/h).T,order=1,mode='nearest')
def gauss(d,s): return np.exp(-(d/s)**2)
def polyd(px,pr,pts):
    """distance from 2D points to polyline"""
    pts=np.array(pts,F); o=np.full(px.shape,1e9,F)
    for a,b in zip(pts[:-1],pts[1:]):
        d=b-a; t=np.clip(((px-a[0])*d[0]+(pr-a[1])*d[1])/(d@d+1e-9),0,1)
        o=np.minimum(o,(px-a[0]-t*d[0])**2+(pr-a[1]-t*d[1])**2)
    return np.sqrt(o)
