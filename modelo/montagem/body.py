from sdf import *
import sys
def shirt(h=1.1):
    X,Y,R,org,h=grid(-146,146,656,846,362,636,h); A=np.abs(X)
    rows=[364,372,378,384,390,396,404,412,420,440,460,480,500,520,540,560,580,600,612,632]
    hw=[44,55,64,75,84,89,91,90.5,89,86,84,83,82.5,82,83.5,86.5,88.5,91,92.2,92.2]
    yf=np.array([750,744,737,729,721,712,703,695.5,692,686,679.5,676,674,673,673,673,674,675,675.5,675.5]); yb=np.array([806,812,816,819,821.5,823.5,826,828.5,830.5,832.5,832,829.5,826,822,819.5,820.5,823,825.5,826,826])
    f=loft(X,Y,R,h,rows,[0]*20,hw,(yf+yb)/2,(yb-yf)/2,[1.65]*4+[1.62,1.65,1.7,1.76,1.85,2.1,2.35]+[2.45]*9); f=np.maximum(f,366-R); f=norm(f,h); f=gaussian_filter(f,1.5).astype(F)
    yk=loft(X,Y,R,h,[366,372,378,384,390,396,402,410],[0]*8,[36,54,73,89.5,101,107,109,108],[779]*8,[9,15,21,27,32,36,39,38],2.0); yk=norm(np.maximum(yk,np.maximum(370-R,R-408)),h); f=smin(f,gaussian_filter(yk,1.0).astype(F),7)
    a0=[86.,777,413.]; b0=[114.,779,496.5]
    for s in(-1,1):
        a=np.array([s*a0[0],a0[1],a0[2]]); b=np.array([s*b0[0],b0[1],b0[2]]); d=b-a; L=np.linalg.norm(d); d/=L
        t=(X-a[0])*d[0]+(Y-a[1])*d[1]+(R-a[2])*d[2]; e1=np.array([d[2],0,-d[0]]); u=(X-a[0])*e1[0]+(R-a[2])*e1[2]; v=(Y-a[1])-t*d[1]
        tt=np.clip(t/L,-.4,1.1); ru=31.+.4*tt+6.2*np.sin(np.pi*np.clip(tt,0,1))**1.3; rv=45-5*tt; cone=(np.sqrt((u/ru)**2+(v/rv)**2)-1)*np.minimum(ru,rv); sph=(np.sqrt((u/ru)**2+(v/rv)**2+(np.minimum(t,0)/23)**2)-1)*30
        sl=np.where(t<0,sph,cone); sl=sl-(1.3*np.clip((t-L+14.5)/1.5,0,1)-1.0*gauss(t-L+14.5,1.6))*(t<L); f=smin(f,smax(sl,t-L,2.5),9)
        hol=np.maximum(np.maximum(cone+3.2,(L-26)-t),np.maximum(t-L-8,87-X*s)); f=np.where(t>L-40,smax(f,-hol.astype(F),1.2),f)
    # real slit between sleeve and body
    top=459+.0022*(Y-778)**2; slit=smax(np.abs(A-(82.6+0*R))-1.7,(top-R).astype(F),1.5); slit=np.maximum(slit,R-512); f=smax(f,-slit.astype(F),1.0)
    # neck opening + V
    nk=np.maximum((np.sqrt((X/57)**2+((Y-762)/49)**2)-1)*49,R-394); V=np.maximum((R-(415.5-np.abs(X-1.5)*.735))*.8,Y-722); f=smax(f,-np.minimum(nk,V).astype(F),1.6)
    ed=np.abs((R-(415.5-np.abs(X-1.5)*.735))*.8-3.6); f=f+(.8*gauss(ed,1.1)*(Y<722)*(R<414)*(A>1)).astype(F)
    # placket, hem band
    pl=np.maximum(np.maximum(np.abs(X-2.2)-10.8,R-465.5),411-R); f=f-(1.1*np.clip(-pl/1.2+.3,0,1)*(Y<720)).astype(F)
    hb=606.8+4.5*((Y-750)/76)**2; f=f-(1.0*np.clip((R-hb)/1.5,0,1)-1.0*gauss(R-hb,1.6)).astype(F)*(A<98)
    f=smax(f,(R-(622+5*((Y-750)/76)**2)).astype(F),3)
    inn=loft(X,Y,R,h,rows,[0]*20,np.array(hw)-3.6,(yf+yb)/2,(yb-yf)/2-3.6,2.45); f=smax(f,-np.maximum(inn,600-R).astype(F),1.2)
    return f.astype(F),org,h
def tr_(p,k=0):   # finger lines measured on the first sheet -> this one (front px relative to 305.5, profile px, row)
    p=np.array(p,float); q=p.copy(); q[:,0]=p[:,0]+13.0; q[:,1]=p[:,1]+15.0-k; q[:,2]=p[:,2]-7.6*np.clip((p[:,2]-662)/42,0,1.15); return [tuple(a) for a in q]
FING=dict(
 Index=(tr_([(164.5,707.2,660),(168.6,705.6,676),(173.2,706,690),(181,708,699.5),(186.8,710.3,704.5)]),[9.2,8.9,8.5,8.0,7.2],[7.2,6.7,6.7,6.6,6.2]),
 Middle=(tr_([(157.5,719.8,660),(158.8,719.6,678),(163,720.0,692),(170.3,722.3,702.5),(179,724.6,709),(183.8,725.4,711.4)]),[9.4,8.8,8.4,7.9,7.4,6.9],[7.2,6.8,6.7,6.6,6.2,5.8]),
 Ring=(tr_([(156.5,735.0,660),(158.2,735.4,678),(162,736.0,691),(169.3,737.6,701),(179,739.2,707.4),(185,739.9,709.4)],1.7),[9.2,8.6,8.2,7.7,7.3,6.8],[7.2,6.6,6.5,6.4,6.1,5.7]),
 Pinky=(tr_([(156.0,750.4,660),(158,750.8,676),(161.5,750.9,687),(168.3,751.3,695.8),(176,751.7,702.3)],3.4),[8.4,7.7,7.2,6.8,6.3],[6.8,6.3,6.2,6.1,5.8]))
THUMB=[(194.5,744,634),(199.5,730,650),(202.4,723,664),(205.0,720.5,673.6)]
def arm(h=.65):
    X,Y,R,org,h=grid(74,158,698,834,448,722,h)
    rows=[448,470,490,505,520,540,560,580,600,612,622,634,646,654,662,672]
    cx=[113,114,115,117,119.2,123.0,124.8,127.3,129.6,130.4,130.2,128.6,130.8,133.2,135.2,136.0]; hw=[17,20.5,22.8,26.4,27.2,27.6,27.0,23.8,19.6,18.2,18.4,20.8,20.6,18.4,16.2,15.0]
    cy=[779,780,780,781,781.5,778.8,775.2,769.3,762.2,757.6,753.4,749.0,746.4,745.6,745.4,744.6]; hd=[25,28.5,30,31.4,30.5,32.2,32.6,28.8,24.6,22.4,21.6,24.8,28.6,29.8,30.2,29.2]
    f=loft(X,Y,R,h,rows,cx,hw,cy,hd,2.12); f=norm(f,h); f=smax(f,(R-671.5).astype(F),9); f=np.maximum(f,454-R); q=lambda x:305.5-x
    import os
    if os.path.exists('hand_sdf.npz'):      # forearm from the sheet, hand from the anatomical base
        d=np.load('hand_sdf.npz'); from sdf import sample; pts=np.stack([X.ravel(),Y.ravel(),R.ravel()],1).astype(F); H=sample(d['f'],d['o'],float(d['h']),pts).reshape(X.shape); o_,e_=d['o'],d['o']+(np.array(d['f'].shape)-1)*float(d['h']); out=np.zeros(X.shape,F)
        for A_,k in((X,0),(Y,1),(R,2)): out=np.maximum(out,np.maximum(o_[k]-A_,A_-e_[k]))
        H=np.maximum(H,out*(out>0)+H*(out<=0)); f=f+(np.clip(R-606,0,60)*.30).astype(F); f=smax(f,(R-648).astype(F),12); H=smax(H.astype(F),(612-R).astype(F),6); f=smin(f,H,9); return f.astype(F),org,h
    f=smin(f,ell(X,Y,R,(q(179),763,650),(12,13,17)),6)
    def fcap(p,rx,ry):
        o=None
        for i in range(len(p)-1):
            s=.5*(rx[i]/ry[i]+rx[i+1]/ry[i+1]); a,b=p[i],p[i+1]; c=cap(X,Y*F(s),R,(q(a[0]),a[1]*s,a[2]),(q(b[0]),b[1]*s,b[2]),rx[i],rx[i+1])/F(.5*(1+s)); o=c if o is None else smin(o,c,1.2)
        return o
    fs=None
    for n,(p,rx,ry) in FING.items(): k=fcap(p,rx,ry); fs=k if fs is None else np.minimum(fs,k)
    f=smin(f,fs,5.0); T=[(q(a),b,c) for a,b,c in THUMB]
    f=smin(f,cap(X,Y,R,T[0],T[1],12.4,9.6),7); th=smin(cap(X,Y,R,T[1],T[2],9.0,7.7),cap(X,Y,R,T[2],T[3],7.8,7.1),2.0); f=smin(f,th,2.6)
    f=smin(f,ell(X,Y,R,(q(206.0),714.2,673.4),(4.2,1.2,4.6)),.6); return f.astype(F),org,h
def pants(h=1.5):
    X,Y,R,org,h=grid(-108,108,670,834,600,910,h); A=np.abs(X)
    hip=loft(X,Y,R,h,[600,620,640,655,668,682],[0]*6,[84,84.5,90.3,91,91.3,91],[752,752,752,751.5,752,752],[62,63.5,69.0,64,59.5,57],2.55); hip=smax(norm(hip,h),(R-668).astype(F),12)
    rows=[602,625,645,660,680,700,720,740,760,780,800,820,840,860,880,896,910]
    c=np.array([46,46,46,46,46.8,48,49.5,50,52.5,54.5,55,56.5,57,60,61.5,63.8,64]); w=np.array([37,40,44.5,45,44.2,41.6,40,38.6,37,38,38.5,37,34,34.6,33.8,33,33])
    a=np.array([689,686,687,692,697,702.5,709,716,725.5,732.5,736.5,738,736,740,736,735,735.]); b=np.array([808,815,819,811,809,809,807,809.5,813,817,818,817,813.5,814.5,815,816.5,816.5]); o=None
    hemf=lambda:np.interp(Y[0,:,0],[730,738,748,760,772,784,796,820],[875,877,883,890,896,900.5,903,903.5]).astype(F)[None,:,None]
    H=hemf()+ (0)
    for s in(-1,1):
        l=norm(loft(X,Y,R,h,rows,s*c,w,(a+b)/2,(b-a)/2,2.25),h); l=l-(1.0*np.clip((R-H+15.5)/1.5,0,1)-1.0*gauss(R-H+15.5,1.6)).astype(F)*(R>845)
        l=smax(l,((R-H)*.85).astype(F),2.6); l=np.maximum(l,604-R); o=l if o is None else np.minimum(o,l)
    f=smin(hip,o,1+8*np.clip((R-640)/25,0,1)); f=gaussian_filter(f,.7).astype(F)
    for s in(-1,1): l=loft(X,Y,R,h,rows,s*c,w-3.4,(a+b)/2,(b-a)/2-3.4,2.25); f=smax(f,-np.maximum(l,858-R).astype(F),1.2)
    f=np.maximum(f,603-R); return f.astype(F),org,h
def collar():
    """fold-over collar as one clean strip: stand inside, roll on top, leaf outside. returns v,f"""
    T=np.array([(0,811,353),(28,809.5,352.8),(45,803,353.8),(54.5,791,357),(57.5,776,363),(54.5,757,371.5),(47.5,739,380.5),(39,725,388.2),(30.5,714,394.8)],float)
    B=np.array([(0,817.5,376),(34,815.5,376.5),(56,807,377.5),(66,794,379),(69,779,381.5),(67.5,761,388),(64.5,743,396.5),(60.5,728,404.5),(55.5,715.5,411.5)],float)
    I=np.array([(0,806.5,372),(25,805,372),(41,799,373),(50,788,375),(53,775,380),(50.5,757,388),(44,740,394),(36,727,399),(29.5,718.5,402)],float)
    n=61; f=lambda q:smooth_pts(q,n); T,B,I=f(T),f(B),f(I); O=[]
    d=np.load('shirt_sdf.npz'); F_s,og,hh=d['f'],d['o'],float(d['h']); GR=[gaussian_filter(g_,1.5) for g_ in np.gradient(F_s,hh)]     # the leaf rests on the shirt
    def rest(p,gap,k):
        p=p.copy()
        for _ in range(12):
            v=sample(F_s,og,hh,p); n_=np.stack([sample(g_,og,hh,p) for g_ in GR],1)+np.stack([p[:,0]*.004,(p[:,1]-765)*.012,0*p[:,0]],1); n_/=np.linalg.norm(n_,axis=1)[:,None]+1e-6; p=p+n_*np.clip(gap-v,0,3)[:,None]*k[:,None]
        return p
    kk=np.clip((B[:,2]-377)/4,0,1); B=rest(B,1.6,kk); M=.5*(T+B); M2=rest(M,1.9,np.clip((M[:,2]-376)/5,0,1)); dm=M2-M; T=rest(T,.6,np.clip((T[:,2]-384)/5,0,1))
    for i in range(n):
        t,b,k=T[i],B[i],I[i]; c=np.array([0,765.,t[2]]); o=(t-c)*[1,1,0]; o/=np.linalg.norm(o)
        e=np.clip((n-1-i)/7.,0,1)**.6; th=1.9+.9*e; m=.5*(t+b)+o*1.7+dm[i]; up=np.array([0,0,-1.])
        sec=[k-o*.4, .5*(k+t)-o*(th*.7), t-o*th*.8+up*-1.5, t+up*1.0, t+o*th*.9+up*-.6, .68*t+.32*b+o*2.3+dm[i]*.7, m, .28*t+.72*b+o*1.5+dm[i]*.7, b+o*1.0, b+o*.2-up*.9, b-o*1.6-up*.2, .28*t+.72*b-o*1.4+dm[i]*.7, m-o*3.3, .72*t+.28*b-o*1.0+dm[i]*.5, .5*(k+t)+o*(th*.3), k+o*1.0]
        O.append(sec)
    V=np.array(O); ns=V.shape[1]; L=V[::-1]*[-1,1,1]; V=np.concatenate([L[:-1],V]); m=len(V); v=V.reshape(-1,3); F_=[]
    for i in range(m-1):
        for j in range(ns): k=(j+1)%ns; F_.append((i*ns+j,i*ns+k,(i+1)*ns+k,(i+1)*ns+j))
    for e,rev in((0,1),(m-1,0)):
        for j in range(ns//2-1): q=(e*ns+j,e*ns+j+1,e*ns+ns-2-j,e*ns+ns-1-j); F_.append(q if not rev else q[::-1])
    f=np.array(F_); return v,f
def button(cx,cy,cr,nrm,R0=4.3):
    """little four-hole button"""
    a=np.linspace(0,2*np.pi,24,endpoint=False); prof=[(0,1.1),(1.6,1.0),(2.6,1.05),(3.3,1.7),(3.9,1.6),(4.3,.8),(4.2,-.4)]; n=np.array(nrm,float); n/=np.linalg.norm(n); u=np.cross(n,[0,0,1.]); u/=np.linalg.norm(u); w=np.cross(n,u); V=[np.array([cx,cy,cr])+n*prof[0][1]]; F_=[]
    for rr,hh in prof[1:]: V+=[np.array([cx,cy,cr])+n*hh+(u*np.cos(t)+w*np.sin(t))*rr*R0/4.3 for t in a]
    for k in range(24): F_.append((0,1+k,1+(k+1)%24,1+(k+1)%24))
    for j in range(len(prof)-2):
        for k in range(24): l=(k+1)%24; F_.append((1+j*24+k,1+(j+1)*24+k,1+(j+1)*24+l,1+j*24+l))
    return np.array(V),np.array(F_)
def shoe_map(v,sole):
    v=v.copy(); x,y,r_=v.T; S_=lambda a,b,q:(lambda t:t*t*(3-2*t))(np.clip((q-a)/(b-a),0,1)); z=960-r_
    z2=np.interp(z,[0,24.5],[0,17.2]) if sole else z*.965+1.5*S_(716,680,y)*S_(10,30,z); z2=z2+(2.6*S_(712,664,y)**1.5*(S_(2,9,z) if sole else S_(26,14,z)) if 1 else 0)
    return np.c_[31+(x-21)*.865,817-(821-y)*.9375,944-z2]
def shoes():
    import shoe0
    f,up,sole,o,h=shoe0.build(.9)
    for n,g in(('upper',up),('sole',sole)): g=gaussian_filter(g,.45); v,k=mesh(g,o,h); v=shoe_map(v,n=='sole'); np.savez(n+'_raw.npz',v=v,t=k); print(n,v.min(0),v.max(0))
if __name__=='__main__':
    for n in sys.argv[1:]:
        if n=='shoes': shoes(); continue
        f,o,h=globals()[n](); f=gaussian_filter(f,.5); v,k=mesh(f,o,h); np.savez(n+'_raw.npz',v=v,t=k); np.savez(n+'_sdf.npz',f=f,o=o,h=h); print(n,v.shape,v.min(0),v.max(0))
