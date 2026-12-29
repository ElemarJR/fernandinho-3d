"""O rosto como no vídeo do jogo: pele lisa, sobrancelha marcada, íris azul-escura, dentes inteiros e brancos, queixo largo e cabelo em mechas grandes.
Age sobre as malhas e texturas prontas, na hora da montagem. Os arquivos de origem não mudam. DESENHO=0 no ambiente monta a versão anterior."""
import os,numpy as np,cv2
LIGADO=os.environ.get('DESENHO','1')!='0'
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
OLHO=((-35.9,672.,227.6),(38.,672.,228.2)); RO,KO=40.,.82
def _meialua(v,s):
    """o canto da boca sobe e abre, e leva a bochecha junto"""
    x,y,r=v[:,0],v[:,1],v[:,2]; w=np.exp(-((r-309)/15)**2)*ss(10,38,x*s)*ss(74,46,x*s)*ss(760,690,y); l=ss(-10,10,x*s)*ss(40,20,np.abs(x))*ss(668,652,y); c=-4.2*np.exp(-((r-303)/7.5)**2)*l+3.6*np.exp(-((r-320)/8)**2)*l   # os lábios se afastam e mostram os dentes
    return np.c_[s*4.5*w,2.0*w,-9.5*w+c]
def _olho(p):
    """olhos maiores: pálpebra, órbita e globo crescem juntos. Devolve o ponto e quanto cresceu"""
    p=np.array(p,float); e=np.zeros(len(p))
    for c in OLHO:
        d=p-c; u=np.sqrt(d[:,0]**2+(d[:,1]*.55)**2+d[:,2]**2)/RO; w=KO*np.where(u<1,(1-u*u)**2,0); p=np.c_[c[0]+d[:,0]*(1+w*.62)+np.sign(c[0])*w*1.6,p[:,1]-w*4.6,c[2]+d[:,2]*(1+w)]; e=np.maximum(e,w)
    return p,e
def cabeca(v):
    if not LIGADO: return v
    v,_=_olho(v); x,y,r=v.T; f=ss(760,690,y)
    k=.085*ss(272,322,r)*ss(392,352,r)*ss(800,720,y)                 # queixo e bochechas mais largos
    m=.10*np.exp(-((r-312)/13)**2)*np.exp(-(np.abs(x)/36)**4)*f       # boca mais larga
    n=-.07*np.exp(-((r-266)/15)**2)*np.exp(-(x/24)**4)*f             # nariz afinado na ponta
    return np.c_[x*(1+k+m+n),y-4.2*np.exp(-((r-267)/11)**2)*np.exp(-(x/15)**4)*f,r]
def expressoes(v0,D):
    if not LIGADO: return D
    _,e=_olho(v0); r=v0[:,2]; x,y=v0[:,0],v0[:,1]; D=dict(D)
    for n,s in(('mouthSmileLeft',1),('mouthSmileRight',-1)): D[n]=D[n]+_meialua(v0,s)
    q=np.exp(-((r-203)/17)**2)*ss(3,12,np.abs(x))*ss(46,20,np.abs(x))*ss(760,690,y); D['browInnerUp']=D['browInnerUp']*.55+np.c_[0*q,1.5*q,-11.*q]
    for n,s in(('browDownLeft',1),('browDownRight',-1)): D[n]=D[n]+np.c_[-1.5*s*q,-1.2*q,7.5*q]*ss(0,4,x*s)[:,None]   # bravo: a ponta de dentro desce e fecha o V. No susto:   # no susto o V se desfaz: sobe só a ponta de dentro
    G={'mouthSmileLeft':1.22,'mouthSmileRight':1.22,'browDownLeft':1.35,'browDownRight':1.35,'eyeWideLeft':2.1,'eyeWideRight':2.1,'browInnerUp':1.,'browOuterUpLeft':1.15,'browOuterUpRight':1.15}
    return {n:d*(1+(e if n.startswith(('eye','brow')) else 0*e))[:,None]*G.get(n,1) for n,d in D.items()}
def olho(v): return _olho(v)[0] if LIGADO else v
def _baixos(v,f):
    """recua e abaixa a arcada de baixo, que furava a de cima no sorriso"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n=len(v); a=np.asarray(f); i=a.ravel(); j=np.roll(a,-1,1).ravel(); _,c=connected_components(coo_matrix((np.ones(len(i)),(i,j)),shape=(n,n)),directed=False); m=np.bincount(c,v[:,2])/np.bincount(c); b=m[c]>314.5; v=v.copy(); v[b]+=(0,6.5,3.2); v[~b]+=(0,4.5,-1.); return v
def dentes(v,f,uv,D):
    """uma faixa de dentes limpa, à frente dos dentes anatômicos de cima: é o que se lê de longe"""
    if not LIGADO: return v,f,uv,D
    if len(f): v=_baixos(np.asarray(v,float),f)
    n=57; x=np.linspace(-33.5,34.5,n); a=np.abs(x-.4); yf=641.4+.0205*a**2+.0000080*a**4; bo=315.6-.0052*a**2; al=297.6-.0045*a**2; V=[];U=[]
    s=np.cumsum(np.r_[0,np.hypot(np.diff(x),np.diff(yf))]); s-=s[n//2]; larg=np.array([0,8.6,15.6,22.6,29.6,36.6,60]); q=np.interp(np.abs(s),larg,np.arange(7)); fr=q-np.floor(q); corte=.75*np.abs(2*fr-1)**6
    pf=[(0.,-.2),(.10,-.75),(.45,-1.0),(.80,-.8),(.96,-.25),(1.,.9),(.9,2.2)]
    for t,dy in pf:
        for i in range(n): V.append((x[i],yf[i]+dy+.55*np.abs(2*fr[i]-1)**8,al[i]*(1-t)+(bo[i]-corte[i]*(t>.7))*t)); U.append((.02+.05*(1-min(t,1))**2+.10*(np.abs(2*fr[i]-1)>.93)+.22*ss(27,34.5,a[i]),.5))
    V=np.array(V);U=np.array(U); F=np.array([(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(len(pf)-1) for i in range(n-1)]); nn=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]); F=F if nn[:,1].sum()<0 else F[:,::-1]
    k=len(v); return np.r_[v,V],np.r_[f,F+k],np.r_[uv,U[F]],{a_:np.r_[d,np.zeros((len(V),3))+(d_pucker(a_,V))] for a_,d in {**{m:np.zeros((k,3)) for m in('mouthSmileLeft','mouthSmileRight')},**D}.items()}
def d_pucker(n,V):
    """no bico e no susto a faixa recua, para não furar o lábio"""
    if n.startswith('mouthSmile'):      # a faixa abre junto com o sorriso e enche os cantos
        s=1 if n.endswith('Left') else -1; t=ss(2,34,V[:,0]*s); return np.c_[s*11.*t,5.0*t,-7.5*t*t]
    return np.c_[-V[:,0]*.25,np.full(len(V),7.),np.full(len(V),-1.5)] if n in('mouthPucker','mouthFunnel') else np.zeros((len(V),3))
B=lambda *c:np.array(c[::-1],float)                                   # cor em RGB para a ordem do OpenCV
def _pol(W,p,b):
    m=np.zeros((W,W),np.float32); cv2.fillPoly(m,[np.round(np.array(p,float)*W/900*16).astype(np.int32)],1.,cv2.LINE_AA,4); return cv2.GaussianBlur(m,(0,0),b*W/900)[...,None]
def _curva(p,n=12):
    from scipy.interpolate import splprep,splev
    p=np.array(p,float); t,_=splprep(np.r_[p,p[:1]].T,s=0,per=1); return np.array(splev(np.linspace(0,1,len(p)*n),t)).T
def textura(n,I):
    if not LIGADO: return I
    if n=='hair':       # mechas grandes: some o fio fino, fica a onda; castanho menos laranja
        J=I[...,:3].astype(np.float32); W=J.shape[1]; k=W/2560; b=cv2.bilateralFilter(cv2.GaussianBlur(J,(0,0),3.5*k),0,26,9*k); g=cv2.GaussianBlur(J,(0,0),26*k); J=b*.62+g*.38+(b-g)*.42; l=J@np.array((.12,.55,.33),np.float32); J=J*.62+l[...,None]*np.array((.66,.98,1.30),np.float32)*.38; J=J*np.array((.90,.885,.93),np.float32)+2; I=I.copy(); I[...,:3]=np.clip(J,0,255); return I
    if n=='fio': J=I.astype(np.float32); l=J@np.array((.12,.55,.33),np.float32); J=J*.5+(l[...,None]*np.array((.66,.98,1.30),np.float32))*.5; return np.clip(J*.75+np.array(B(150,110,76))*.25,0,255).astype(np.uint8)   # os fios soltos somem na cor da mecha
    if n!='head': return I
    J=I[...,:3].astype(np.float32); W=J.shape[1]; k=W/900; yy,xx=np.mgrid[0:J.shape[0],0:W].astype(np.float32)/k; g=lambda x,y,sx,sy:np.exp(-((xx-x)/sx)**2-((yy-y)/sy)**2)[...,None]; C=282.
    # apaga sobrancelha, rugas e sombra pintada em volta dos olhos
    q=cv2.resize(J,(900,900),interpolation=cv2.INTER_AREA).astype(np.uint8); m=np.zeros((900,900),np.uint8)
    for s in(-1,1): cv2.ellipse(m,(int(C+s*98),190),(74,42),0,0,360,255,-1); cv2.ellipse(m,(int(C+s*84),268),(50,30),0,0,360,255,-1); cv2.ellipse(m,(int(C+s*88),236),(52,30),0,0,360,255,-1)
    q=cv2.inpaint(q,m,7,cv2.INPAINT_TELEA).astype(np.float32); q=cv2.GaussianBlur(q,(0,0),9); mm=cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32)/255,(0,0),4); q=cv2.resize(q,(W,W),interpolation=cv2.INTER_CUBIC); mm=cv2.resize(mm,(W,W))[...,None]; J=J*(1-mm)+q*mm
    # pele lisa e uniforme no rosto todo; o nariz guarda a narina, o lábio guarda a borda
    ros=_pol(W,_curva([(92,140),(180,96),(282,92),(384,96),(470,140),(478,380),(480,560),(400,630),(282,650),(165,630),(84,560),(88,380)]),10); fica=np.clip(_pol(W,_curva([(222,372),(282,360),(342,372),(338,410),(282,420),(226,410)]),6)+_pol(W,_curva([(206,455),(282,425),(358,455),(352,560),(282,588),(212,560)]),6),0,1)
    li=cv2.GaussianBlur(cv2.bilateralFilter(J,0,40,14*k),(0,0),7*k); mk=ros*(1-fica)*.92; J=J*(1-mk)+li*mk
    pele=np.array(B(236,166,130),np.float32); mk=ros*(1-fica)*.55; J=J*(1-mk)+(pele*(.35+.65*(li@np.array((.12,.55,.33),np.float32))[...,None]/182.))*mk
    # testa limpa: saem as mechas pintadas do retrato, fica a sombra da franja
    faixa=cv2.GaussianBlur(J[int(138*k):int(158*k)].mean(0,keepdims=True),(0,0),16*k); tz=_pol(W,[(70,96),(82,40),(130,4),(282,-6),(434,4),(482,40),(494,96),(476,150),(88,150)],7)*ss(152,128,yy)[...,None]; J=J*(1-tz)+faixa*(1-.20*ss(100,40,yy)[...,None])*tz
    # rubor
    for x,y,sx,sy,a in((C-112,384,62,50,.19),(C+112,384,62,50,.19),(C,380,34,24,.17),(C,548,60,30,.06),(C-262,370,30,60,.25),(C+262,370,30,60,.25)): w=g(x,y,sx,sy)*a; J=J*(1-w)+np.array(B(230,116,92),np.float32)*w
    # órbita: sombra morna em cima, junto do nariz
    for s in(-1,1): w=g(C+s*66,218,30,18)*.42+g(C+s*96,226,50,11)*.30; J=J*(1-w)+np.array(B(168,98,72),np.float32)*w; w=_pol(W,[(C+s*52-3,232),(C+s*120,228),(C+s*122,262),(C+s*52,262)],3)*.55; J=J*(1-w)+np.array(B(120,62,50),np.float32)*w
    # sobrancelha cheia, em V, com ponta fina para fora
    for s in(-1,1):
        p=[(C+s*a,b) for a,b in((26,200),(34,181),(64,167),(104,152),(140,155),(166,179),(140,173),(104,173),(66,188),(38,203))]; w=_pol(W,_curva(p),4.2); t=(.95+.05*np.sin((xx*s*.9+yy*.55)*.62+np.sin(yy*.21)*1.5))[...,None]; J=J*(1-w*.88)+np.array(B(126,82,50),np.float32)*t*w*.88; w=g(C+s*92,166,54,7)*.16; J=J*(1-w)+np.array(B(186,132,86),np.float32)*w
    # lábio mais discreto
    lb=_pol(W,_curva([(214,470),(282,436),(350,470),(346,552),(282,578),(218,552)]),5)*.80; ver=np.array(B(226,142,114),np.float32); bri=(J@np.array((.12,.55,.33),np.float32))[...,None]/132.; J=J*(1-lb)+ver*np.clip(bri,0,1.12)*lb
    I=I.copy(); I[...,:3]=np.clip(J,0,255); return I
