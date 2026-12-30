"""eyeballs, teeth, tongue, buttons: (name, v, f(quads), uv(quads,4,2), texture)"""
import numpy as np,cv2,os
from props import sweep,rrect
from lids import EX,ER,EY,RG,CXO,CY,front
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
RE=18.2; IR,PR=7.2,2.6; IC={-1:(.9,.7),1:(.5,.7)}   # iris centre: outward offset, row offset
def ring(f): return np.array([q if len(q)==4 else (*q,q[-1]) for q in f])
def out(v,f):
    n=np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]]); return f if ((v[f].mean(1)-v.mean(0))*n).sum()>0 else f[:,::-1]
def eyetex(N=1024):
    """each eye: half atlas, polar map t in 0..pi -> radius"""
    O=[]
    for s in(-1,1):
        y,x=(np.mgrid[0:N,0:N]+.5)/N*2-1; t=np.hypot(x,y)*np.pi*.5; a=np.arctan2(y,x); X=RE*np.sin(np.minimum(t,np.pi/2))*np.cos(a)*s; R=RE*np.sin(np.minimum(t,np.pi/2))*np.sin(a)  # X outward, R down
        c=np.array((238,231,229.))*np.ones((N,N,3)); e=ss(5,15.5,np.abs(X))[...,None]; c=c+(np.array((188,164,158.))-c)*.85*e; c=c+(np.array((214,150,138.))-c)*.55*ss(4.2,7.4,R)[...,None]; ct=ss(-10.5,-15.5,X)[...,None]; c=c+(np.array((226,138,128.))-c)*.8*ct; c=c*(1-.50*ss(-1.2,-7.,R)[...,None]*np.array((1,1.03,1.03)))
        ix,ir=IC[s]; dx,dy=X-ix,R-ir; d=np.hypot(dx,dy); an=np.arctan2(dy,dx); rng=np.random.default_rng(5); fib=sum(np.cos(an*k+rng.uniform(0,6.28))*w for k,w in((23,.5),(41,.5),(67,.4),(97,.3)))
        q=d/IR; I=np.array((140,147,152.))*np.ones((N,N,3)); I=I*(1+.045*fib*ss(.35,.6,q)*ss(1.,.8,q))[...,None]; I=I+(np.array((178,188,196.))-I)*(.55*np.exp(-((dy-3.2)/3.)**2-(dx/5.5)**2))[...,None]; I=I+(np.array((112,120,130.))-I)*(.35*np.exp(-((q-.52)/.10)**2))[...,None]
        I=I+(np.array((66,72,84.))-I)*(ss(.70,.97,q)*.80)[...,None]; I=I*(1-.30*ss(-1.5,-6.5,dy))[...,None]; k=ss(1.07,.90,q)[...,None]; c=c*(1-k)+I*k
        px,py=(X-ix)*s-.8,R-ir+.8; p=ss(PR+.75,PR-.75,np.hypot(px,py))[...,None]; c=c*(1-p)+np.array((11,11,14.))*p
        hx=(X*s)-(ix*s)-.9; hy=R-ir+2.75; h=ss(1.9,.6,np.hypot(hx/1.15,hy/.8))[...,None]; c=c*(1-h)+np.array((255,255,255.))*h; h=.0*ss(1.3,.3,np.hypot(hx+3.6,hy-5.6))[...,None]; c=c*(1-h)+np.array((230,238,245.))*h
        O.append(c)
    return np.clip(np.hstack(O)*np.array((.95,.94,.93)),0,255).astype(np.uint8)[...,::-1]
def eyeball(s,na=64,nt=34):
    q=np.load('eyes_ict.npz'); n_=0 if s<0 else 1; c,R0=q['c'][n_],float(q['R'][n_]); ex,er={-1:(265.9-305.5,227.6),1:(345.1-305.5,228.2)}[s]; d=np.array([ex-c[0],0,er-c[2]]); d[1]=-np.sqrt(R0**2-d[0]**2-d[2]**2); n=d/R0; b=np.array([0,0,1.])-n*n[2]; b/=np.linalg.norm(b); a=np.cross(b,n); a=a if a[0]>0 else -a
    V=[]
    for t in np.linspace(0,1.75,nt+1):
        for k in range(na): p=2*np.pi*k/na; V.append(c+R0*(np.cos(t)*n+np.sin(t)*(np.cos(p)*a+np.sin(p)*b)))
    V=np.array(V); X=V[:,0]-ex; R=V[:,2]-er; far=(V-c)@n<R0*.35; q=np.hypot(X,R); g=np.minimum(q,17.9)/np.maximum(q,1e-6); X=X*g; R=R*g; q=np.hypot(X,R); rr=np.arcsin(np.clip(q/RE,0,1))/(np.pi/2); co=X/np.maximum(q,1e-6); si=R/np.maximum(q,1e-6)
    U=np.c_[.25+.5*(s>0)+.25*rr*co,.5-.5*rr*si]; f=np.array([(i*na+k,(i+1)*na+k,(i+1)*na+(k+1)%na,i*na+(k+1)%na) for i in range(nt) for k in range(na)]); m=V[f].mean(1)-c; nn=np.cross(V[f[:,2]]-V[f[:,0]],V[f[:,3]]-V[f[:,1]]); f=f if (m*nn).sum()>0 else f[:,::-1]; return V,f,U[f]
def ict(n):      # dentes, gengiva e língua; a cor cai para o fundo e, nos dentes, escurece na emenda entre um e outro
    d=np.load(n+'_ict.npz'); v,f=d['v'].astype(float),d['f'].astype(int); u=np.clip((v[:,1]-638)/62,0.02,.98); w=0*u+.5
    if n=='tooth':
        import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
        k=list(d['names']).index('jawOpen'); low=np.linalg.norm(d['d'][k],axis=1)>1; e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]); nc,c=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(v),)*2),directed=False); w=np.zeros(len(v))
        for i in range(nc):
            j=np.nonzero(c==i)[0]
            if len(j)<6: continue
            q=v[j]; t=np.array([1.,.55*np.sign(q[:,0].mean()-1.5)]) if abs(q[:,0].mean()-1.5)>7 else np.array([1.,0.]); a=q[:,:2]@(t/np.linalg.norm(t)); a=2*(a-a.min())/np.ptp(a)-1; h=(q[:,2]-q[:,2].min())/np.ptp(q[:,2]); h=1-h if low[j].mean()>.5 else h; w[j]=np.clip(np.maximum(.8*np.abs(a)**5,(.6*ss(.14,.34,h) if low[j].mean()<.5 else .3)),0,1)
        v[~low,2]-=2.5; fr_=~low&(v[:,1]<668); v[fr_,0]=1.5+(v[fr_,0]-1.5)*(1+.12*ss(668,655,v[fr_,1])); v[low,2]-=1.5; v[:,1]+=.8*ss(668,650,v[:,1]); q=v[f].mean(1); g=~(low[f].all(1)&(q[:,1]>664)); f=f[g]; w=np.clip(w,.03,.97)
    if n=='gum': k=list(d['names']).index('jawOpen'); lo_=np.linalg.norm(d['d'][k],axis=1)>1; v[lo_&(v[:,1]<672),2]+=7.; v[np.linalg.norm(d['d'][k],axis=1)<=1,2]-=2.5; v[:,1]+=3.2*ss(668,650,v[:,1])
    return v,f,np.c_[u,w][f]
def ramp(a,b,p): t=np.linspace(0,1,64)[None,:,None]**p; return np.clip(np.repeat(np.array(a,float)*(1-t)+np.array(b,float)*t,8,0),0,255).astype(np.uint8)[...,::-1]
def toothtex():
    H,W=256,128; O=[]; v=np.linspace(0,1,H)[:,None,None]; u=np.linspace(-1,1,W)[None,:,None]
    for i,k in enumerate((1.,.92,.80,.60,.34)):
        c=np.array((214,205,197.))*np.ones((H,W,1)); c=c+(np.array((190,166,152.))-c)*.8*ss(.72,.38,v); c=c*(1-.30*ss(.70,1.,np.abs(u))**1.4); c=c*(1-.10*ss(.94,1.,v)); c=c+(np.array((240,231,222.))-c)*.5*np.exp(-((u+.1)/.5)**2-((v-.88)/.10)**2); O.append(c*k)
    O.append(np.ones((H,W,1))*np.array((178,84,82.))); return np.clip(np.hstack(O)*np.array((1.02,.97,.93)),0,255).astype(np.uint8)[...,::-1]
def teeth(up):
    W=[10.4,6.1,4.9,5.6] if up else [5.4,5.6,6.0,5.8,5.6]; cut=[0,1.5,1.9,2.4,3.0] if up else [0,.1,.4,1.0,1.7]; H=(10.-1.3*np.arange(5)) if up else 9.*np.ones(5)
    gx=np.linspace(0,36,200); gy=(642.6 if up else 645.4)+(.0175*gx**2+.0000085*gx**4 if up else .026*gx**2+.00001*gx**4); gl=np.r_[0,np.cumsum(np.hypot(np.diff(gx),np.diff(gy)))]; Vs=[];Fs=[];Us=[];n0=0;s0=.0; ox=1.5
    for i,wd in enumerate(W):
        for sg in(-1,1):
            n=9; u=np.linspace(-1,1,n); s=s0+wd*(u*.475+.5); x=np.interp(s,gl,gx); y=np.interp(s,gl,gy); q=np.abs(u); e=314.1+(.5 if up else .1)-.0040*x**2
            if up: lo=e-cut[i]-.8*q**4; hi=lo-H[i]
            else: hi=e+1.1+cut[i]*.6+.5*q**4-.0010*x**2; lo=hi+H[i]
            th=2.6*(1-.42*q**3); yy=y+.9*q**2.4+7*ss(18,29,x); p=np.c_[x*sg+ox,yy,(lo+hi)/2]; v_,f_=sweep(p,rrect(1,1,.34,4),(0,0,1),np.c_[th,(lo-hi)]); xx=(v_[:,0]-ox)*sg; uu=np.clip((np.interp(xx,gx,gl)-s0)/wd,0,1); top=np.interp(xx,x,hi); bt=np.interp(xx,x,lo); vv=np.clip((v_[:,2]-top)/(bt-top),0,1); vv=vv if up else 1-vv
            f_=out(v_,ring(f_)); Vs.append(v_); Us.append(np.c_[(i+.04+.92*uu)/6,1-(.02+.96*vv)]); Fs.append(f_+n0); n0+=len(v_)
        s0+=wd+.25
    x=np.linspace(-17,17,33); a=np.abs(x); y=np.interp(a,gx,gy)+3.4; c=(314.1-.004*a**2-12.0) if up else (314.1-.004*a**2+10.5); v_,f_=sweep(np.c_[x+ox,y,c],rrect(1,1,.4,4),(0,0,1),np.c_[3.2*np.ones(33),7*np.ones(33)]); Vs.append(v_); Us.append(np.tile([[5.5/6,.5]],(len(v_),1))); Fs.append(out(v_,ring(f_))+n0)
    V=np.concatenate(Vs);F_=np.concatenate(Fs);U=np.concatenate(Us); return V,F_,U[F_]
def tongue():
    na,nt=24,14; V=np.array([(14*np.sin(np.pi*i/nt)*np.cos(2*np.pi*k/na),668-15*np.cos(np.pi*i/nt),322.5-4*np.sin(np.pi*i/nt)*np.sin(2*np.pi*k/na)) for i in range(nt+1) for k in range(na)]); f=np.array([(i*na+k,i*na+(k+1)%na,(i+1)*na+(k+1)%na,(i+1)*na+k) for i in range(nt) for k in range(na)]); f=out(V,f); return V,f,np.full((len(f),4,2),.5)
def bag():
    """dark wall in the middle of the mouth, so light never crosses it from side to side"""
    g=[(648.5,304),(656,302),(668,303),(669,312),(666,318),(656,319),(649,318)]; n=len(g); V=np.array([(1.5+s*.25,y,r) for s in(-1,1) for y,r in g]); f=[(0,k,k+1,k+1) for k in range(1,n-1)]+[(n,n+k+1,n+k,n+k) for k in range(1,n-1)]; f=np.array(f); return V,f,np.full((len(f),4,2),.5)
def buttons():
    from body import button; V=[];F_=[];U=[];n0=0
    for r,y,n in((427.3,689.0,(-.02,-.93,-.35)),(449.3,682.0,(-.02,-.96,-.27))):
        v,f=button(2.5,y,r,n); f=ring(f); V.append(v);F_.append(f+n0);n0+=len(v); U.append(np.c_[.5+(v[:,0]-2.5)/10,.5-(v[:,2]-r)/10])
    V=np.concatenate(V);F_=np.concatenate(F_);U=np.concatenate(U); n=np.cross(V[F_[:,2]]-V[F_[:,0]],V[F_[:,3]]-V[F_[:,1]]); 
    if n[:,1].sum()>0: F_=F_[:,::-1]
    return V,F_,U[F_]
def buttex():
    N=256; y,x=(np.mgrid[0:N,0:N]+.5)/N*10-5; d=np.hypot(x,y); c=np.array((128,128,133.))*np.ones((N,N,3)); c=c*(1-.55*ss(4.4,3.9,d)*ss(3.0,3.5,d))[...,None]; c=c*(1+.18*ss(3,-3,y+x)-.08)[...,None]; c=c*(1-.62*ss(1.7,.7,d))[...,None]; c=c*(1-.5*ss(4.0,4.5,d))[...,None]; return np.clip(c,0,255).astype(np.uint8)[...,::-1]
def dente():
    u=np.linspace(0,1,64); y=638+62*u; c=np.stack([np.interp(y,[640,646,651,656,661,668,690],[k0,k1,k2,k3,k4,k5,k6]) for k0,k1,k2,k3,k4,k5,k6 in((214,208,176,112,62,40,30),(197,189,154,90,44,24,18),(185,176,141,80,38,21,16))],1); e=np.linspace(1,0,64)[:,None,None]; return (c[None]*(1-e**1.3*np.array((.30,.36,.40)))).clip(0,255).astype(np.uint8)[...,::-1]
_c={}
def laces():
    d=np.load('laco_fin.npz'); v,f,u=d['v'].astype(float),d['f'].astype(int),d['uv']; return [('cadarco_E',v,f,u,'laco'),('cadarco_D',v*[-1,1,1],f[:,::-1],u[:,::-1],'laco')]
def items():
    if not _c: _c.update(eye=eyetex(),but=buttex(),tooth=dente(),laco=np.full((16,16,3),(228,232,238),np.uint8),ton=ramp((196,98,92),(60,20,22),.8)); [cv2.imwrite(f'tex_{k}.png',i) for k,i in _c.items()]
    return [('olho_D',*eyeball(-1),'eye'),('olho_E',*eyeball(1),'eye'),('dentes',*ict('tooth'),'tooth'),('gengiva',*ict('gum'),'ton'),('botoes',*buttons(),'but')]+laces()
def extras(): return [(v,f,u,_c[t]) for n,v,f,u,t in items()]
