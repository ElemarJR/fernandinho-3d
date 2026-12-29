"""glasses, eyes, laces -> explicit quad meshes (px coords)"""
from sdf import *
import pickle
def sweep(pts,prof,up,scale=None,closed=False,caps=True):
    """sweep 2D closed profile (n,2) along pts; frame: N=up-ish, B=T x N ; scale (m,2)"""
    pts=np.asarray(pts,float);m=len(pts);n=len(prof)
    T=np.gradient(pts,axis=0) if not closed else np.roll(pts,-1,0)-np.roll(pts,1,0); T/=np.linalg.norm(T,axis=1)[:,None]
    U=np.broadcast_to(np.asarray(up,float),(m,3)); N=U-(U*T).sum(1)[:,None]*T; N/=np.linalg.norm(N,axis=1)[:,None]; B=np.cross(T,N)
    sc=np.ones((m,2)) if scale is None else np.asarray(scale,float)
    V=pts[:,None]+B[:,None]*(prof[None,:,0:1]*sc[:,None,0:1])+N[:,None]*(prof[None,:,1:2]*sc[:,None,1:2])
    F_=[];M=m if closed else m-1
    for i in range(M):
        j=(i+1)%m
        for k in range(n): l=(k+1)%n; F_.append((i*n+k,i*n+l,j*n+l,j*n+k))
    V=V.reshape(-1,3)
    if caps and not closed:
        V=np.r_[V,[V[:n].mean(0)],[V[-n:].mean(0)]]; a=len(V)-2
        for k in range(n): l=(k+1)%n; F_+= [(a,l,k,k)[:3]]; F_+=[(a+1,(m-1)*n+k,(m-1)*n+l)]
    return V,F_
def rrect(w,h,r,k=4):
    o=[]
    for cx,cy,a in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(k+1): t=np.deg2rad(a+90*i/k); o.append((cx+r*np.cos(t),cy+r*np.sin(t)))
    return np.array(o)
