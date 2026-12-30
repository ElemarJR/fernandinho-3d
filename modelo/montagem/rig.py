"""assemble the parts in Blender, skeleton (54 bones, mixamorig names), weights, ARKit-named expressions"""
from rend import *; import cv2,sys,os
from head import UL,LL,ML,CW
import lids
from mathutils import Vector,Matrix,Euler
from extra import items
S_=S
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1)); gs=lambda d,s:np.exp(-(d/s)**2)
q_=lambda x:305.5-x
EYE={1:(40.3,689.5,228.6),-1:(-38.1,689.5,227.9)}; MX=1.3
J={'Hips':((0,752,640),(0,752,596)),'Spine':((0,752,596),(0,753,535)),'Spine1':((0,753,535),(0,758,468)),'Spine2':((0,758,468),(0,768,392)),'Neck':((0,768,392),(0,774,345)),'Head':((0,774,345),(0,775,92))}
PAR={'Hips':None,'Spine':'Hips','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck'}
def side(S,s):
    def add(n,a,b,p): J[S+n]=((s*a[0],a[1],a[2]),(s*b[0],b[1],b[2])); PAR[S+n]=p
    add('Shoulder',(17,766,394),(86,777,413),'Spine2'); add('Arm',(86,777,413),(120.5,780,533),S+'Shoulder'); add('ForeArm',(120.5,780,533),(130.3,756,622),S+'Arm'); add('Hand',(130.3,756,622),(135,745,664),S+'ForeArm')
    from body import FING,THUMB
    for n,(p,rx,ry) in FING.items():
        p=np.array(p,float); d=p[-1]-p[-2]; d/=np.linalg.norm(d); k=p[0]*.45+p[1]*.55 if n!='Pinky' else p[0]*.5+p[1]*.5; m=p[2]; m2=p[3]; t=p[-1]+d*rx[-1]*.9
        k,m,m2,t=[(q_(z[0]),z[1],z[2]) for z in(k,m,m2,t)]
        add('Hand'+n+'1',k,m,S+'Hand');add('Hand'+n+'2',m,m2,S+'Hand'+n+'1');add('Hand'+n+'3',m2,t,S+'Hand'+n+'2')
    a,b,c,d=[(q_(z[0]),z[1],z[2]) for z in THUMB]; d=(d[0]-1,d[1]-1,d[2]+7)
    add('HandThumb1',a,b,S+'Hand');add('HandThumb2',b,c,S+'HandThumb1');add('HandThumb3',c,d,S+'HandThumb2')
    add('UpLeg',(47,752,664),(54,774,785),'Hips');add('Leg',(54,774,785),(63,785,906),S+'UpLeg');add('Foot',(63,785,906),(83,712,933),S+'Leg');add('ToeBase',(83,712,933),(91,672,935),S+'Foot')
    q_e=np.load('eyes_ict.npz')['c'][0 if s<0 else 1]; add('Eye',(abs(q_e[0]),q_e[1],q_e[2]),(abs(q_e[0]),665,q_e[2]),'Head')
side('Left',1);side('Right',-1)
PRE='mixamorig:'; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ossos.py')).read()
def cut(a,b): return src[src.index(a):src.index(b)]
exec(cut('def armature','def W_head').replace("'Elemarzinho'","'Fernandinho'"))
exec(cut('def chain_r','def W_shirt')); exec(cut('def bind','# -----')); exec(cut('def addkeys','def full')); exec(cut('def pose','if __name__').replace('S_CALE','S'))
def W_head(v,f):
    x,y,r=v.T; w=Wt(len(v)); h=1-ss(346,390,r); h=np.maximum(h,ss(752,728,y)*ss(394,382,r)); lo=ss(386,410,r)*(1-h); w.add('Head',h); w.add('Spine2',lo); w.add('Neck',1-h-lo); return w
def sleeve(v,f):
    """below the armpit the slit really separates sleeve and chest: tell them apart by connectivity"""
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]); ok=v[:,2]>470; e=e[ok[e].all(1)]; n=len(v); k,c=connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False); o=np.zeros(n,bool)
    for s in(-1,1): o|=c==c[(v[:,0]*s-1e6*(~ok)).argmax()]
    a=np.abs(v[:,0]); print('manga',o.sum(),v[o][:,2].max().round(1)); return o|(~ok&(a>82.6))
def W_shirt(v,f,lab):
    x,y,r=v.T; a=np.abs(x); w=Wt(len(v)); arm=np.interp(r,[345,395,420,446,520],[106,103,92,83,82.6]); vl=sleeve(v,f)
    top=ss(-26,17,a-arm); low=np.where(vl,ss(-2.5,5,a-arm+np.maximum(r-458,0)*.3),0); t=ss(430,470,r); top=top*(.5+.5*ss(382,412,r)); aw=top*(1-t)+low*t; asd=a>arm
    asd=np.where(r>459,vl,asd); g=ss(445,471,r); aw=np.where(asd,top+(1-top)*g,top*(1-g)); aw=np.where((r>464)&~vl,aw*ss(488,464,r),aw); aw=smoothW(aw[:,None],f,7)[:,0]
    cl=ss(28,78,a)*ss(446,392,r)*.75*(1-aw)*ss(376,390,r); c=chain_r(r,[('Hips',618),('Spine',560),('Spine1',498),('Spine2',435)]); rest=1-aw-cl; nk=ss(392,372,r)*.25*(a<66)*rest; rest=rest-nk; w.add('Neck',nk); leg=np.where(y<756,.07,.0)*ss(590,622,r)*rest
    for S,s in(('Left',1),('Right',-1)):
        m=x*s>0; w.add(S+'Arm',aw*m); w.add(S+'Shoulder',cl*m); w.add(S+'UpLeg',leg*ss(-25,25,x*s))
    for k in c: w.add(k,c[k]*(rest-leg))
    return w
def near(v,v0,w0,k=6):
    """weights of the closest cloth"""
    from scipy.spatial import cKDTree
    d,i=cKDTree(v0).query(v,k=k); g=1/(d+.5); g/=g.sum(1)[:,None]; w=Wt(len(v))
    for n,q in w0.d.items(): w.add(n,(q[i]*g).sum(1))
    return w
_a=cut('def W_arm','def W_jeans').replace("ss(505,549,","ss(511,555,").replace("r>677","r>670").replace("ss(664,677,r)","ss(657,670,r)"); exec(_a)
def W_pants(v,f):
    x,y,r=v.T; w=Wt(len(v)); h=1-ss(646,720,r+np.abs(x)*.10-8); k=ss(757,813,r+(y-772)*.1)
    for S,s in(('Left',1),('Right',-1)):
        m=np.where(r<706,ss(-9,9,x*s),(x*s>0)*1.); w.add(S+'UpLeg',(1-h)*(1-k)*m); w.add(S+'Leg',(1-h)*k*m)
    w.add('Hips',h); return w
def W_foot(v,S): t=ss(726,700,v[:,1]); w=Wt(len(v)); w.add(S+'ToeBase',t); w.add(S+'Foot',1-t); return w
def shapes(v=None):
    d=np.load('head_keys.npz'); return {str(n):q.astype(float) for n,q in zip(d['names'],d['d'])}
TAG='hi'; TS=dict(hi=dict(cilio=8,orelha=1024,head=2560,hair=2560,shirt=2048,pants=2048,arm=1536,upper=1024,sole=768,collar=1024,eye=2048,tooth=64,but=256,ton=64,bag=8,lid=256,fio=32,laco=16),lo=dict(cilio=8,orelha=512,head=2048,hair=2048,shirt=1024,pants=1024,arm=1024,upper=1024,sole=1024,collar=512,eye=1024,tooth=64,but=128,ton=64,bag=8,lid=256,fio=32,laco=16))
MN=dict(head='pele_cabeca',hair='cabelo',orelha='pele_orelha',cilio='palpebra',shirt='camisa',collar='gola',pants='calca',arm='pele_bracos',upper='tenis',sole='sola',eye='olho',tooth='dentes',but='botao',ton='lingua',bag='boca',lid='palpebra',fio='fios',laco='cadarco')
SPEC=dict(upper=.12,sole=.12,eye=.10,tooth=.15,but=.35,ton=.2)
_m={}
def material(n):
    if n in _m: return _m[n]
    os.makedirs('tx',exist_ok=True); I=cv2.imread(f'tex_{n}.png',-1); s=TS[TAG][n]; h=int(I.shape[0]*s/I.shape[1]); I=cv2.resize(I,(s,h),interpolation=cv2.INTER_AREA) if I.shape[1]>s else I; p=os.path.abspath(f'tx/{TAG}_{n}.'+('png' if I.shape[2]==4 else 'jpg')); cv2.imwrite(p,I,[] if I.shape[2]==4 else [cv2.IMWRITE_JPEG_QUALITY,93 if TAG=='hi' else 89])
    AL=I.shape[2]==4; m=bpy.data.materials.new(MN[n]); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(p); i.image.name=MN[n]; t.links.new(i.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.35 if n in('eye','tooth','but','ton') else .75; b.inputs['Specular IOR Level'].default_value=SPEC.get(n,0.);
    if AL: t.links.new(i.outputs[1],b.inputs['Alpha']); m.surface_render_method='DITHERED'
    _m[n]=m; return m
def mesh(name,v,f,uv,m):
    f=np.asarray(f)[:,::-1]; uv=np.asarray(uv)[:,::-1]; fl=[];U=[];kp=[]
    for q,u in zip(f.tolist(),uv):
        mp={}; [mp.setdefault(a,b) for a,b in zip(q,u)]
        if len(mp)<3: continue
        fl.append(tuple(mp)); U+=list(mp.values())
    me=bpy.data.meshes.new(name); me.from_pydata(P(v).tolist(),[],fl); l=me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',np.array(U).ravel()); me.update(); n=np.zeros(len(fl)*3); 
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.shade_smooth(); me.materials.append(material(m)); return o
def normal(o,n):
    n=np.asarray(n,float); n=np.c_[n[:,0],n[:,1],-n[:,2]]; o.data.normals_split_custom_set_from_vertices((n/np.linalg.norm(n,axis=1)[:,None]).tolist())
def orient_out(v,f):
    from final import vnorm
    n=vnorm(v,f); return f if (n*(v-v.mean(0))).sum()>0 else f[:,::-1]
def load(n): d=np.load(n+'_fin.npz'); return d['v'].astype(float),d['f'].astype(int),d['uv'],d['lab']
def full():
    """builds everything; returns objects, armature"""
    O={}; arm=armature(); _m.clear()
    v,f,uv,L=load('head'); wh=W_head(v,f); k=shapes(v); O['cabeca']=o=mesh('cabeca',v,f,uv,'head'); bind(o,arm,wh); addkeys(o,k)
    v,f,uv,L=load('hair'); O['cabelo']=o=mesh('cabelo',v,f,uv,'hair'); normal(o,np.load('hair_fin.npz')['n']); solid(o,arm,'Head')
    v,f,uv,L=load('soltos'); O['fios']=o=mesh('fios',v,f,uv,'fio'); solid(o,arm,'Head')
    d=np.load('cilios_fin.npz'); f=d['f']; O['cilios']=o=mesh('cilios',d['v'].astype(float),f,np.full((len(f),4,2),.5),'cilio'); solid(o,arm,'Head'); addkeys(o,{str(n):q.astype(float) for n,q in zip(d['names'],d['d']) if np.abs(q).max()>.02})
    v,f,uv,L=load('orelha'); n=np.load('orelha_fin.npz')['n']
    for s,k in((1,'E'),(-1,'D')): O['orelha_'+k]=o=mesh('orelha_'+k,v*[s,1,1],f[:,::s],uv[:,::s],'orelha'); normal(o,n*[s,1,1]); solid(o,arm,'Head')
    v,f,uv,L=load('shirt'); O['camisa']=o=mesh('camisa',v,f,uv,'shirt'); ws=W_shirt(v,f,L); bind(o,arm,ws); vs=v
    v,f,uv,L=load('collar'); O['gola']=o=mesh('gola',v,f,uv,'collar'); bind(o,arm,near(v,vs,ws))
    v,f,uv,L=load('pants'); O['calca']=o=mesh('calca',v,f,uv,'pants'); bind(o,arm,W_pants(v,f))
    for S,k,s in(('Left','E',1),('Right','D',-1)):
        for n,b in(('braco_','arm'),('tenis_','upper'),('sola_','sole')):
            v,f,uv,L=load(b)
            if s<0: v=v*[-1,1,1]; f=f[:,::-1]; uv=uv[:,::-1]
            O[n+k]=o=mesh(n+k,v,f,uv,b); bind(o,arm,W_arm(v,f,S) if b=='arm' else W_foot(v,S))
    for n,v,f,uv,t in items():
        O[n]=o=mesh(n,v,f,uv,t)
        if n.startswith('olho'): solid(o,arm,('Left' if n.endswith('E') else 'Right')+'Eye')
        elif n=='botoes': bind(o,arm,near(v,vs,ws,3))
        elif n.startswith('cadarco'): bind(o,arm,W_foot(v,'Left' if n.endswith('E') else 'Right'))
        else: solid(o,arm,'Head')
    extrakeys(O)
    return O,arm
def extrakeys(O):
    for o,n in(('dentes','tooth'),('gengiva','gum')): d=np.load(n+'_ict.npz'); D={str(k):q.astype(float) for k,q in zip(d['names'],d['d']) if np.abs(q).max()>.05}; addkeys(O[o],D)
