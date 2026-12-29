from build import *
from head import ML
import lids
from shoe import loc
from mathutils import Vector,Matrix,Euler
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1)); gs=lambda d,s:np.exp(-(d/s)**2)
q_=lambda x:305.5-x
J={'Hips':((0,757,640),(0,757,592)),'Spine':((0,757,592),(0,760,530)),'Spine1':((0,760,530),(0,765,460)),'Spine2':((0,765,460),(0,770,368)),'Neck':((0,770,368),(0,772,330)),'Head':((0,772,330),(0,775,98))}
PAR={'Hips':None,'Spine':'Hips','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck'}
def side(S,s):
    def add(n,a,b,p): J[S+n]=((s*a[0],a[1],a[2]),(s*b[0],b[1],b[2])); PAR[S+n]=p
    add('Shoulder',(16,768,384),(82,774,398),'Spine2'); add('Arm',(82,774,398),(125.5,776,526),S+'Shoulder'); add('ForeArm',(125.5,776,526),(137.5,745,622),S+'Arm'); add('Hand',(137.5,745,622),(139,732,668),S+'ForeArm')
    from body import FING
    for n,(p,rx,ry) in FING.items():
        p=np.array(p,float); d=p[-1]-p[-2]; d/=np.linalg.norm(d); k=p[0]*.45+p[1]*.55 if n!='Pinky' else p[0]*.5+p[1]*.5; m=p[2]; m2=p[3]; t=p[-1]+d*rx[-1]*.9
        k,m,m2,t=[(q_(z[0]),z[1],z[2]) for z in(k,m,m2,t)]
        add('Hand'+n+'1',k,m,S+'Hand');add('Hand'+n+'2',m,m2,S+'Hand'+n+'1');add('Hand'+n+'3',m2,t,S+'Hand'+n+'2')
    a,b,c,d=(q_(176),731,634),(q_(188),715.5,651),(q_(191.6),707.6,669),(q_(192.6),705,688)
    add('HandThumb1',a,b,S+'Hand');add('HandThumb2',b,c,S+'HandThumb1');add('HandThumb3',c,d,S+'HandThumb2')
    add('UpLeg',(50,757,656),(58.5,766,790),'Hips');add('Leg',(58.5,766,790),(58,781,918),S+'UpLeg');add('Foot',(58,781,918),(83,707,945),S+'Leg');add('ToeBase',(83,707,945),(95,672,947),S+'Foot')
    add('Eye',(37.5,694.5,220.5),(37.5,670,220.5),'Head')
side('Left',1);side('Right',-1)
PRE='mixamorig:'
def armature():
    a=bpy.data.armatures.new('Esqueleto'); o=bpy.data.objects.new('Elemarzinho',a); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n,(h,t) in J.items():
        b=a.edit_bones.new(PRE+n); b.head=Vector(P([h])[0]); b.tail=Vector(P([t])[0])
    for n,p in PAR.items():
        b=a.edit_bones[PRE+n]
        if p: b.parent=a.edit_bones[PRE+p]; b.use_connect=(b.head-b.parent.tail).length<1e-5
        d=(b.tail-b.head).normalized(); ref=Vector((0,-1,0)) if abs(d.y)<.8 else Vector((0,0,1)); b.align_roll(ref)
    bpy.ops.object.mode_set(mode='OBJECT'); a.display_type='OCTAHEDRAL'; o.show_in_front=True
    grp={'Tronco':[n for n in J if not n.startswith(('Left','Right'))],'Braços':[n for n in J if any(k in n for k in('Shoulder','Arm')) or n.endswith('Hand')],'Dedos':[n for n in J if 'Hand' in n and not n.endswith('Hand')],'Pernas':[n for n in J if any(k in n for k in('Leg','Foot','Toe'))],'Olhos':[n for n in J if 'Eye' in n]}
    for g_,l in grp.items():
        c=a.collections.new(g_); [c.assign(a.bones[PRE+n]) for n in l]
    return o
def seg(p,n):
    a,b=(np.array(k,float) for k in J[n]); d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); return np.linalg.norm(p-a-t[:,None]*d,axis=1),t
def smoothW(W,f,it):
    e=np.unique(np.sort(np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,3]],f[:,[3,0]]],1),axis=0); e=e[e[:,0]!=e[:,1]]; n=len(W); import scipy.sparse as sp
    A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for _ in range(it): W=.5*W+.5*(A@W)
    return W
class Wt:
    def __init__(s,n): s.n=n; s.d={}
    def add(s,b,w): s.d[b]=s.d.get(b,0)+w
def W_head(v,f):
    x,y,r=v.T; w=Wt(len(v)); h=np.where(y<722,1.,1-ss(330,366,r+.0*(y-770))); h=np.maximum(h,1-ss(330,366,r)); front=ss(735,715,y)*ss(352,344,r); h=np.maximum(h,front); lo=ss(362,386,r)*(1-h); w.add('Head',h); w.add('Spine2',lo); w.add('Neck',1-h-lo); return w
def chain_r(r,nodes):
    o={}; names=[n for n,_ in nodes]; R=np.array([a for _,a in nodes],float)   # decreasing r upward
    idx=np.interp(-r,-R,np.arange(len(R)))
    for i,n in enumerate(names): o[n]=np.clip(1-np.abs(idx-i),0,1)
    return o
def W_shirt(v,f,lab,slv,asd=None):
    x,y,r=v.T; a=np.abs(x); w=Wt(len(v)); arm=np.interp(r,[345,372,400,440,480,500],[104,101,97,91,88.5,88]); vl=np.zeros(len(v),bool); vl[f[np.isin(lab,(3,4,8,9))|slv].ravel()]=True
    top=ss(-15,15,a-arm); low=np.where(vl,ss(-2.5,5,a-arm+np.maximum(r-458,0)*.3),0); t=ss(415,462,r); aw=top*(1-t)+low*t
    if asd is not None: g=ss(430,462,r); aw=np.where(asd,top+(1-top)*g,top*(1-g)); aw=np.where(r>496,0,aw)
    aw=smoothW(aw[:,None],f,7)[:,0]
    cl=ss(28,78,a)*ss(440,385,r)*.6*(1-aw)*np.maximum(ss(53,74,np.hypot(x,y-767)),ss(365,400,r))
    c=chain_r(r,[('Hips',612),('Spine',555),('Spine1',490),('Spine2',425)]); rest=1-aw-cl
    nk=ss(362,342,r)*.25*(a<62)*rest; rest=rest-nk; w.add('Neck',nk)
    leg=np.where(y<760,.07,.0)*ss(585,617,r)*rest; 
    for S,s in(('Left',1),('Right',-1)):
        m=x*s>0; w.add(S+'Arm',aw*m); w.add(S+'Shoulder',cl*m); w.add(S+'UpLeg',leg*ss(-25,25,x*s))
    for k in c: w.add(k,c[k]*(rest-leg))
    return w
def W_arm(v,f,S):
    s=1 if S=='Left' else -1; p=v*[s,1,1]; Jp={}; r=p[:,2]; y=p[:,1]
    e=ss(505,549,r+(y-776)*.25); wr=ss(606,634,r); w=Wt(len(v)); up=1-e; fo=e*(1-wr); hd=wr
    # fingers
    from body import FING
    names=list(FING); B=['Hand']; d=[]
    # nearest finger decides (sideways distances count more, so neighbours never bleed across a gap)
    fd=[]
    for n in names:
        q=np.array(FING[n][0],float); q=np.c_[305.5-q[:,0],q[:,1]*1.3,q[:,2]]; pp=p*[1,1.3,1]; dd=[]
        for i in range(len(q)-1): e_=q[i+1]-q[i]; t=np.clip(((pp-q[i])@e_)/(e_@e_),0,1); dd.append(np.linalg.norm(pp-q[i]-t[:,None]*e_,axis=1))
        fd.append(np.min(dd,0))
    fd=np.array(fd).T; near=fd.argmin(1); X=np.zeros((len(v),1)); cols=[]
    lat=np.exp(-np.maximum(fd-fd.min(1)[:,None],0)/1.0); lat=np.where((r>677)[:,None],np.eye(4)[near],lat); lat/=lat.sum(1)[:,None]
    th=[seg(v,S+'HandThumb'+str(k))[0] for k in(1,2,3)]; tm=np.min(th,0); thumb=(1/(1+np.exp((tm-fd.min(1)*1.0-0.)/1.2)))*ss(632,652,r)*ss(13.5,10.5,tm+0*y)
    base_=ss(664,677,r); parts={'Hand':(1-thumb)*(1-base_)}
    for i,n in enumerate(names):
        a_,b_=(np.array(J[S+'Hand'+n+str(k)][1]) for k in(1,2)); 
        d1=np.array(J[S+'Hand'+n+'2'][1])-np.array(J[S+'Hand'+n+'1'][0]); d1/=np.linalg.norm(d1); u1=(v-a_)@d1; d2=np.array(J[S+'Hand'+n+'3'][1])-np.array(J[S+'Hand'+n+'2'][0]); d2/=np.linalg.norm(d2); u2=(v-b_)@d2
        s1=ss(-3.6,3.6,u1); s2=ss(-3.2,3.2,u2); g=(1-thumb)*base_*lat[:,i]; parts['Hand'+n+'1']=g*(1-s1); parts['Hand'+n+'2']=g*s1*(1-s2); parts['Hand'+n+'3']=g*s1*s2
    a_,b_=(np.array(J[S+'HandThumb'+str(k)][1]) for k in(1,2)); d1=b_-np.array(J[S+'HandThumb1'][0]); d1/=np.linalg.norm(d1); d2=np.array(J[S+'HandThumb3'][1])-a_; d2/=np.linalg.norm(d2); s1=ss(-5,5,(v-a_)@d1); s2=ss(-3.6,3.6,(v-b_)@d2)
    parts['HandThumb1']=thumb*(1-s1); parts['HandThumb2']=thumb*s1*(1-s2); parts['HandThumb3']=thumb*s1*s2
    B=list(parts); X=np.stack([parts[b] for b in B],1); X/=np.maximum(X.sum(1),1e-9)[:,None]; X=smoothW(X,f,2)
    w.add(S+'Arm',up); w.add(S+'ForeArm',fo)
    for i,b in enumerate(B): w.add(S+b,hd*X[:,i])
    return w
def W_jeans(v,f):
    x,y,r=v.T; w=Wt(len(v)); h=1-ss(640,714,r+np.abs(x)*.10-8); k=ss(762,818,r+(y-766)*.1)
    for S,s in(('Left',1),('Right',-1)):
        m=np.where(r<700,ss(-9,9,x*s),(x*s>0)*1.); w.add(S+'UpLeg',(1-h)*(1-k)*m); w.add(S+'Leg',(1-h)*k*m)
    w.add('Hips',h); return w
def W_foot(v,S):
    s=1 if S=='Left' else -1; a,_=loc(v[:,0]*s,v[:,1]); t=ss(84,108,a); w=Wt(len(v)); w.add(S+'ToeBase',t); w.add(S+'Foot',1-t); return w
def bind(o,arm,w):
    n=w.n; K=list(w.d); M=np.stack([w.d[k] for k in K],1); M[M<.004]=0
    if M.shape[1]>4: th=np.sort(M,1)[:,-4][:,None]; M=np.where(M>=th,M,0)
    M/=M.sum(1)[:,None]
    for i,k in enumerate(K):
        g=o.vertex_groups.new(name=PRE+k); nz=np.nonzero(M[:,i]>0)[0]
        vals=np.round(M[nz,i],3)
        for u in np.unique(vals): g.add(nz[vals==u].tolist(),float(u),'REPLACE')
    o.parent=arm; m=o.modifiers.new('Esqueleto','ARMATURE'); m.object=arm
def solid(o,arm,b): w=Wt(len(o.data.vertices)); w.add(b,np.ones(w.n)); bind(o,arm,w)
# --------------------------------------------------------------- face shapes (px space deltas)
def jaw_rot(p,deg):
    c=np.array([0,772,262.]); a=np.deg2rad(deg); q=p-c; # rotate so that front (y small) goes down (r bigger)
    ca,sa=np.cos(a),np.sin(a); y=q[:,1]*ca+q[:,2]*sa*1.0; r=-q[:,1]*sa+q[:,2]*ca; return np.c_[q[:,0],y,r]+c-p
def lipside():
    q=np.load('head_quad.npz')['v']; d=q[:,2]-ML(q[:,0]); return np.where((np.abs(d)<9)&(q[:,1]<706)&(np.abs(q[:,0])<36.6),np.sign(d),0)
def shapes(v,side):
    x,y,r=v.T; ax=np.abs(x); sd=r-ML(x); sd=np.where(np.abs(side)>.5,np.sign(side)*np.maximum(np.abs(sd),.4),sd); fr=ss(735,700,y); out={}
    e=np.maximum(ax-33,0); aa=np.minimum(.02+e*.8,13); bb=np.minimum(.02+e*1.2,26); jw=ss(0,1,(sd+aa)/(aa+bb)); jw=np.where(sd<-13,0,jw); fade=np.where(r<335,ss(778,722,y),ss(742,700,y)); t=ss(322,345,r); fade=ss(778,722,y)*(1-t)+ss(740,695,y)*t; jw=jw*fade*ss(356,345,r); jw=jw*(1-.62*np.clip(ax/37,0,1)**2.6*ss(30,4,sd)*(ax<37.0)-.62*(ax>=37.0)*ss(60,37,ax)*ss(30,4,sd))
    out['jawOpen']=jaw_rot(v,14.0)*jw[:,None]+np.c_[-x*.10*gs(sd,16)*fr*(ax<60),0*x,-1.6*gs(sd+3,7)*(sd<0)*np.clip(1-(ax/36)**2,0,1)*fr]
    Lp=lambda s:x*s
    lipU=gs(sd+3,7)*(sd<0)*np.clip(1-(ax/40)**3,0,1)*fr; lipL=gs(sd-5,8)*(sd>0)*np.clip(1-(ax/40)**3,0,1)*fr
    for S,s in(('Left',1),('Right',-1)):
        c=gs(np.sqrt((x-s*37)**2+(r-286)**2),16)*fr; ch=gs(np.hypot(x-s*52,r-270),17)*fr
        out['mouthSmile'+S]=np.c_[s*(4.0*c+1.0*ch),3.5*c-3.0*ch,-6.5*c-3.0*ch]; out['mouthFrown'+S]=np.c_[-s*2.0*c,1.0*c,11.0*c]
        hs=ss(-8,8,x*s); out['mouthUpperUp'+S]=np.c_[0*x,.8*lipU*hs,-4.2*lipU*hs]; out['mouthLowerDown'+S]=np.c_[0*x,.8*lipL*hs,4.8*lipL*hs]
        ex,ey,er=s*37.5,694.5,220.5; u=(x-ex)*s; t=np.clip((u+17)/34,0,1); top=er+lids.top(u); bot=er+lids.bot(u)
        R0=18.5; rho=np.sqrt(np.maximum(R0**2-np.clip(u,-17.9,17.9)**2,18)); ph=np.arctan2(-(r-er),-(y-ey)); pt=np.arcsin(np.clip((er-top)/rho,-1,1)); pb=np.arcsin(np.clip((er-bot)/rho,-1,1)); pc=pb*.80+pt*.20
        ball=np.sqrt((x-ex)**2+(y-ey)**2+(r-er)**2); rad=ss(10.0,4.8,ball-R0)*(y<ey+3)*ss(22,19,np.abs(u))
        uf=np.where(ph>=(pt+pb)/2,1,0)*np.clip(1-np.maximum(ph-pt-.10,0)/np.deg2rad(36),0,1)**2; lf=np.where(ph<(pt+pb)/2,1,0)*ss(np.deg2rad(45),0,np.maximum(pb-ph,0))
        def lid(k,kl):
            d=((pc-pt)*uf*k+(pc-pb)*lf*kl)*rad; q=np.hypot(y-ey,r-er); q2=q*(1+.045*max(k,0)*uf*rad*(kl==.5)); return np.c_[0*x,-q2*np.cos(ph+d)-(y-ey),-q2*np.sin(ph+d)-(r-er)]
        out['eyeBlink'+S]=lid(.10,.22); out['eyeWide'+S]=lid(-.22,-.12); out['eyeSquint'+S]=lid(.28,.75)+np.c_[0*x,-1.2*ch,-2.5*ch]
        bo=gs(np.hypot((x-s*54),(r-188)*1.05),17)*fr; bi=gs(np.hypot((x-s*27),(r-190)*1.05),15)*fr
        out['browOuterUp'+S]=np.c_[0*x,.9*bo,-5.0*bo]; out['browDown'+S]=np.c_[-s*2.2*bi,-.8*bi,5.0*bi+2.0*bo]
        out['cheekPuff'+S]=np.c_[s*6.5*gs(np.hypot(x-s*56,r-287),19)*fr,-3.5*gs(np.hypot(x-s*52,r-287),19)*fr,0*x]
    cc=gs(np.hypot(x*.8,(r-291)),21)*fr; bi=(gs(np.hypot((np.abs(x)-24),(r-190)*1.05),15)+.5*gs(np.hypot(x,(r-188)),12))*fr; out['browInnerUp']=np.c_[0*x,.8*bi,-5.0*bi]
    cw=np.exp(-(np.hypot(np.maximum(ax-37,0)*.9,(r-290)*.85)/19)**2)*fr; pk=(1-.0*ax); out['mouthPucker']=np.c_[-x*.44*cw,-7.0*cc+2.5*cw*(ax>30),0*x]; out['mouthFunnel']=np.c_[-x*.60*cw,-6.5*cc-1.5*(lipU+lipL)-2.0*cw,-5.6*lipU+9.0*lipL+3.2*gs(np.hypot(ax-37,r-286),12)*fr]
    out['cheekPuff']=out.pop('cheekPuffLeft')+out.pop('cheekPuffRight'); return out
def addkeys(o,D):
    o.shape_key_add(name='Basis',from_mix=False); n=len(o.data.vertices); b=np.zeros(n*3); o.data.vertices.foreach_get('co',b)
    for k,d in D.items():
        kb=o.shape_key_add(name=k,from_mix=False); w=np.c_[d[:,0],d[:,1],-d[:,2]]*S; kb.data.foreach_set('co',b+w.ravel()); kb.value=0
def full():
    O,M=assemble(); arm=armature(); W=lambda n:np.load(n+'_fin.npz')
    d=W('head'); hv=d['v']; ls=lipside(); hc=O['cabeca']
    for n_,k_ in(('_lo',1),('_up',-1)): g_=hc.vertex_groups.new(name=n_); g_.add(np.nonzero(ls==k_)[0].tolist(),1.0,'REPLACE')
    bind(hc,arm,W_head(hv,d['f'])); addkeys(hc,shapes(hv,ls))
    for n_ in('_lo','_up'):
        if n_ in hc.vertex_groups: hc.vertex_groups.remove(hc.vertex_groups[n_])
    d=W('shirt'); bind(O['camiseta'],arm,W_shirt(d['v'],d['f'],d['lab'],d['sl'],d['asd'] if 'asd' in d else None)); d=W('jeans'); bind(O['calca'],arm,W_jeans(d['v'],d['f']))
    d=W('arm')
    for S_,k,s in(('Left','E',1),('Right','D',-1)):
        v=d['v']*[s,1,1]; bind(O['braco_'+k],arm,W_arm(v,d['f'],S_))
        for n,b in(('tenis_','upper'),('sola_','sole')): bind(O[n+k],arm,W_foot(W(b)['v']*[s,1,1],S_))
        solid(O['olho_'+k],arm,S_+'Eye')
    for n in():
        o=O[n]; px=Pinv(np.array([q.co[:] for q in o.data.vertices])); w=Wt(len(px))
        for S_,s in(('Left',1),('Right',-1)):
            a,_=loc(px[:,0]*s,px[:,1]); t=ss(84,108,a); m=(px[:,0]*s>0)*1.; w.add(S_+'ToeBase',t*m); w.add(S_+'Foot',(1-t)*m)
        bind(o,arm,w)
    for n in('oculos_armacao','oculos_hastes','oculos_lentes','oculos_rebites','dentes_sup','dentes_inf','lingua'):
        if n in O: solid(O[n],arm,'Head')
    for n in('dentes_inf','lingua'):
        o=O[n]; px=Pinv(np.array([q.co[:] for q in o.data.vertices])); addkeys(o,{'jawOpen':jaw_rot(px,14.0)*(.97 if n=='dentes_inf' else .85),'mouthFunnel':np.c_[0*px[:,0],7+0*px[:,0],(7 if n=='dentes_inf' else 1)+0*px[:,0]]})
    import lidshell
    for s_,k_ in((1,'E'),(-1,'D')): solid(O['palpebra_'+k_],arm,'Head'); lidshell.key(O['palpebra_'+k_],s_)
    o=O['dentes_sup']; px=Pinv(np.array([q.co[:] for q in o.data.vertices])); addkeys(o,{'jawOpen':np.c_[0*px[:,0],0*px[:,0],4.2+0*px[:,0]],'mouthFunnel':np.c_[0*px[:,0],5+0*px[:,0],-3.0+0*px[:,0]]})
    return O,M,arm
from rend import S as S_CALE
def pose(arm,D):
    for n,e in D.items():
        b=arm.pose.bones[PRE+n]; b.rotation_mode='QUATERNION'
        # rotations given in world axes (x,y,z degrees) relative to rest
        es=e if np.ndim(e)==2 else [e]; R=Matrix.Identity(3)
        for q_e in es: R=Euler([np.deg2rad(k) for k in q_e],'XYZ').to_matrix()@R
        m=b.bone.matrix_local.to_3x3(); b.rotation_quaternion=(m.inverted()@R@m).to_quaternion()
def keys(O,**k):
    for o in O.values():
        if o.type=='MESH' and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks[1:]: kb.value=k.get(kb.name,0)
if __name__=='__main__':
    reset(); O,M,arm=full(); 
    for m in('head','arm'): M[m].node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=0
    stage((560,560),12); s=bpy.context.scene
    tests=[('p1',dict(LeftArm=(0,-95,0),LeftForeArm=(0,-50,0),RightArm=(-35,0,0),RightForeArm=(-70,0,0),Head=(0,0,18),LeftUpLeg=(-55,0,0),LeftLeg=(60,0,0),Spine1=(0,0,-12)),{},(20,(0,765,520),1050,5,(620,720))),
           ('p2',dict(RightArm=(0,78,0),LeftArm=(0,-78,0),RightUpLeg=(25,0,0),RightLeg=(35,0,0),RightFoot=(-10,0,0),RightToeBase=(-25,0,0),Neck=(12,0,0)),{},(205,(0,765,520),1050,5,(620,720)))]
    F=(8,(0,765,250),215,3,(480,480))
    tests+=[('e1',{},dict(jawOpen=.9),F),('e2',{},dict(eyeBlinkLeft=1,eyeBlinkRight=1,mouthSmileLeft=1,mouthSmileRight=1),F),('e3',{},dict(browInnerUp=1,browOuterUpLeft=1,browOuterUpRight=1,mouthFunnel=1,jawOpen=.3,eyeWideLeft=1,eyeWideRight=1),F),('e4',dict(LeftHandIndex1=(0,40,0)),dict(browDownLeft=1,browDownRight=1,mouthFrownLeft=1,mouthFrownRight=1,eyeSquintLeft=1,eyeSquintRight=1),F)]
    for n,p,k,(az,t,sc,el,res) in tests:
        if len(sys.argv)>1 and n not in sys.argv[1:]: continue
        for b in arm.pose.bones: b.rotation_quaternion=(1,0,0,0)
        pose(arm,p); keys(O,**k); s.render.resolution_x,s.render.resolution_y=res; cam(az,t,sc,el); shot(f'r_{n}.png')
