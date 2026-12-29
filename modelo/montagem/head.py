from sdf import *
import lids
from lids import EX,EY,ER,RB
CW=33.6
def UL(x): a=np.abs(x); return np.interp(a,[0,3,12,21,24.5,29,CW,60],[309.5,309.4,308.8,308.5,307.9,307.0,306.4,306.4]).astype(F)     # opening: upper edge
def LL(x): a=np.abs(x); return np.interp(a,[0,4,11,16,21,25,29,CW,60],[317.2,317.0,315.9,314.4,312.4,310.4,308.6,306.6,306.6]).astype(F)  # lower edge
def ML(x): return (UL(x)+LL(x))/2
PROF=np.array([(150,657.5),(158,656),(165,655.3),(178,652.7),(189,648),(200,643.6),(207,641.5),(213,640.6),(218,643),(222,645.4),(227,645.2),(232,642),(241,635),(252,626),(261,618.6),(266,615),(271,614),(276,615.2),(281,619.5),(285,627.5),(288,634),(292,636.4),(296,635.8),(300,634.5),(304,634.6),(308,637),(311,638.6),(314,638),(317,636),(321,634.6),(325,635.3),(329,637.7),(333,639),(337,638.2),(343,635.9),(351,635),(357,636.6),(362,641.5),(366,648)],float)
def earbox(Y,R): return Y-6.2,(R-227.8)/1.085+221.5
def build(h=1.1):
    X,Y,R,org,h=grid(-118,118,606,892,84,436,h); A=np.abs(X)
    rows=np.array([90,91,93,96,100,106,114,124,136,150,166,184,205,225,240,256,270,288,304,320,330,337,345,355,363,369,374])
    q=np.sqrt(np.clip(1-((186-rows)/97.)**2,0,1)); q=np.where(rows>186,1,q)
    hw=np.where(rows<=186,86*q,0); hw[rows>186]=[86.5,86.5,86,85.5,85,84,81.8,76,70.5,65.5,56.5,44,32,20,6]
    yf=np.where(rows<=186,769-112*q,0); yf[rows>186]=[652,656,656,655,654,651,647,645,645,645,645,645,647,652,662]
    yb=np.where(rows<=186,769+112*q,0); yb[rows>186]=[880,878,874,868,860,844,824,803,790,776,762,744,722,704,680]
    f=loft(X,Y,R,h,rows.tolist(),[0]*len(rows),hw,(yf+yb)/2,(yb-yf)/2,2.0,sq=True); f=np.maximum(f,90-R); f=norm(f,h); f=gaussian_filter(f,2.2).astype(F); f=smax(f,R-369.8,6)
    # neck
    nyf=np.array([694,693,692,692.5,693,706,715,711,703,697,694.]); nyb=np.array([800,806,811.5,811.5,814,814,814,815,816,816,816.]); nk=np.maximum(296-R,loft(X,Y,R,h,[290,320,345,358,370,382,392,402,412,424,436],[0]*11,[56,57,58.5,58.5,59,60,60,61,62,63,64],(nyf+nyb)/2,(nyb-nyf)/2,2.05)); f=smin(f,nk,12)
    for s in(-1,1): f=smin(f,ell(X,Y,R,(s*49,694,289),(30,31,30)),20)          # cheeks
    f=smin(f,ell(X,Y,R,(0,663,345),(37,29,22)),18)                                # chin
    f=smin(f,ell(X,Y,R,(0,676,309),(41,42,27)),16)                                # muzzle
    for s in(-1,1): f=smin(f,tube(X,Y,R,smooth_pts([(s*8,656,212),(s*26,659,209.5),(s*45,668,210.5),(s*58,681,214.5)],12),np.linspace(4.2,2.0,12)),22)
    # nose
    n=cap(X,Y,R,(0,660,222),(0,640,256),8.5,14.5); n=smin(n,ell(X,Y,R,(0,630.5,268),(17.5,17,15.5)),10)
    for s in(-1,1): n=smin(n,ell(X,Y,R,(s*17.0,644.5,274.5),(8.8,14.5,9.0)),6)
    f=smin(f,n,8+7*np.clip((262-R)/20,0,1))
    # fit the middle line to the profile
    ix=np.abs(X[:,0,0])<2.2; yy=Y[0,:,0]
    def front(f): 
        g=f[ix].mean(0); i=(g<0).argmax(0); j=np.maximum(i-1,0); k=np.arange(g.shape[1]); a,b=g[j,k],g[i,k]; return yy[j]+(yy[i]-yy[j])*np.clip(a/(a-b+1e-6),0,1)
    r=R[0,0,:]; wd=np.interp(r,[150,205,222,240,262,284,292,300,330,345,370],[70,46,20,15,17,17,22,30,32,38,40]); en=np.clip((r-140)/25,0,1)*np.clip((368-r)/7,0,1)
    for it in range(3):
        d=(np.interp(r,PROF[:,0],PROF[:,1])-front(f))*en; d=gaussian_filter(d,1.2/h); print('perfil',it,np.abs(d).max().round(2),np.abs(d).mean().round(2))
        dy=(d[None,:]*np.exp(-(X[:,0,:]/wd[None,:])**2))[:,None,:]*np.clip((715-Y)/50,0,1); I=[(X-org[0])/h,(Y-dy-org[1])/h,(R-org[2])/h]; f=map_coordinates(f,I,order=1,mode='nearest',output=F)
    front_=np.clip((705-Y)/30,0,1); xm,rm=X[:,0,:],R[:,0,:]; d=np.zeros_like(xm)
    g=gaussian_filter(f,1.5); w=np.exp(-((R-287)/8)**4)*np.clip((664-Y)/8,0,1)*(np.abs(X)<34); f=(f*(1-w)+g*w).astype(F)
    # nostrils, wing crease, philtrum, folds
    for s in(-1,1):
        f=smax(f,-ell(X,Y,R,(s*11.6,636.5,284.6),(4.6,5.8,2.9)),1.6)
        q=smooth_pts([(s*22,257),(s*26.2,264),(s*28.2,272),(s*27.5,280),(s*22.5,285.5)],24); d-=1.5*gauss(polyd(xm,rm,q),2.2)
        q=smooth_pts([(s*29,276),(s*36,284),(s*43,294),(s*47,304),(s*47,314)],24); d-=.7*gauss(polyd(xm,rm,q),3.4)
        d-=1.7*gauss(np.hypot(xm-s*(CW+1.8),(rm-306.5)),4.2); d+=.8*gauss(np.hypot(xm-s*43,rm-306),6)
    d-=.9*gauss(xm,3)*gauss(rm-293,7); d-=.6*gauss(rm-338,5)*gauss(xm,24); d-=.25*gauss(np.abs(xm)-5,1.6)*gauss(rm-206,9)
    f=(f-d[:,None,:]*front_).astype(F)
    # lips: soft volumes either side of the opening
    lipu=np.clip(1-(np.abs(xm)/CW)**2.4,0,1); d=2.0*gauss(rm-(UL(xm)-3.2),3.0)*lipu+2.6*gauss(rm-(LL(xm)+5.0),4.6)*lipu; f=(f-d[:,None,:]*np.clip((668-Y)/10,0,1)*np.exp(-(X/26)**2)*0-d[:,None,:]*front_*np.clip(np.abs(X)/10,0,1)).astype(F)
    # eyes
    for s in(-1,1):
        ex=s*EX; u=(X-ex)*s
        f=smax(f,-ell(X,Y,R,(ex-s*1,659,ER+.5),(25,14,12.5)),11)
        ball=np.sqrt((X-ex)**2+(Y-EY)**2+(R-ER)**2); lid=np.maximum(ball-(RB+3.6),Y-EY-4); f=smin(f,lid,5)
        t_=ER+lids.top(u); b_=ER+lids.bot(u); op=np.maximum(np.maximum(t_-R,R-b_),np.maximum(-20.2-u,u-19.4)); op=np.maximum(op,Y-EY)
        f=smax(f,-op.astype(F),1.5); f=np.maximum(f,-(ball-(RB+.75)))
        f=smin(f,ell(X,Y,R,(ex-s*22,680,222),(9,10,14)),8); f=np.maximum(f,-(ball-(RB+.75))); f=smax(f,-op.astype(F),1.1)
        cr=smooth_pts([(ex-s*17,ER-5.5),(ex-s*8,ER-9.8),(ex+s*3,ER-11.2),(ex+s*13,ER-8.8),(ex+s*20,ER-3)],20); f=f+.55*gauss(polyd(xm,rm,cr),1.4)[:,None,:]*front_
        bg=smooth_pts([(ex-s*17,ER+11),(ex-s*4,ER+17.5),(ex+s*12,ER+15)],16); f=f+.6*gauss(polyd(xm,rm,bg),2.2)[:,None,:]*front_
    # mouth opening + cavity
    sl=np.maximum(np.maximum(UL(X)-R,R-LL(X)),np.maximum(A-CW+.6,Y-690)); cav=np.maximum(ell(X,Y,R,(0,672,312),(30,29,13)),A-31)
    f=smax(f,-cav,1.0); f=smax(f,-sl.astype(F),.9)
    # ears
    Y_,R_=earbox(Y,R); P=lambda q:[(x/4+630,y/4+90) for x,y in q]
    for s in(-1,1):
        a=np.deg2rad(13); y0=768.; x0=s*87.6
        def L(pts,n=0.0):
            o=[]
            for i,(py,pr) in enumerate(pts): nn=(n[i] if np.ndim(n) else n)-max(pr-236,0)*.20; u=(py-y0)/np.cos(a); o.append((x0+s*(u*np.sin(a)+nn*np.cos(a)),y0+u*np.cos(a)-nn*np.sin(a),pr))
            return o
        U=(X-x0)*s*np.sin(a)+(Y_-y0)*np.cos(a); N=(X-x0)*s*np.cos(a)-(Y_-y0)*np.sin(a)+np.maximum(R_-236,0)*.20; uu=lambda py:(py-y0)/np.cos(a)
        e=np.sqrt(((U-uu(790.5)+(R_-250)*.18)/22.5)**2+((R_-251)/28.5)**2); plate=np.maximum((e-1)*22,np.abs(N+1.6)-4.4); lob=ell(U,N,R_,(uu(776.5),1.2,279.5),(9.6,5.4,8.2)); E=smin(plate.astype(F),lob,8)
        hel=smooth_pts(P([(612,642),(600,594),(622,556),(666,545),(708,572),(728,628),(716,686),(682,730),(642,764),(604,777),(572,764)]),40); hn=np.interp(np.linspace(0,1,40),[0,.15,.5,.85,1],[1,4.6,5.6,4.6,2.8])
        E=smin(E,tube(X,Y_,R_,L(hel,hn),np.interp(np.linspace(0,1,40),[0,.2,.6,1],[2.6,4.4,4.6,4.8])),2.6)
        ah=smooth_pts(P([(655,590),(690,625),(690,675),(655,712),(610,722)]),24); E=smin(E,tube(X,Y_,R_,L(ah,3.9),np.linspace(2.4,3.6,24)),2.0)
        E=smax(E,-ell(U,N,R_,(uu(783),5.5,256.5),(8.8,6.8,12.5)),1.8); E=smax(E,-ell(U,N,R_,(uu(789.5),6,236),(4.6,4.6,7)),1.8); E=smin(E,ell(U,N,R_,(uu(773.5),3.0,254),(4.6,4.2,7.5)),3); E=smin(E,ell(U,N,R_,(uu(777),2.0,279),(9.2,5.4,8)),4)
        f=smin(f,E,4.5)
    f=np.maximum(f,R-430); return f.astype(F),org,h
if __name__=='__main__':
    import time;t=time.time(); f,o,h=build(); f=gaussian_filter(f,.55); v,k=mesh(f,o,h); np.savez('head_raw.npz',v=v,t=k); np.savez('head_sdf.npz',f=f,o=o,h=h); print(v.shape,k.shape,time.time()-t)
    from clay import compare; compare([(v,k,(150,180,225))],'/tmp/h.png',rows=(76,400),w=300,s=3)
