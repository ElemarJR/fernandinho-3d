"""Monta o Fernandinho: malhas prontas (*.npz) + texturas (tex_*.png) + esqueleto, expressões e animações.
uso: python3 montar.py [lo|hi] [pasta de saída]"""
import os,sys,subprocess; AQUI=os.path.dirname(os.path.abspath(__file__)); TAG=sys.argv[1] if len(sys.argv)>1 else 'lo'; SAIDA=os.path.join(os.path.abspath(sys.argv[2] if len(sys.argv)>2 else AQUI+'/..'),''); os.chdir(AQUI)
for c in('rast','rz','zb'):
    if not os.path.exists(c+'.so'): subprocess.check_call(['cc','-O3','-shared','-fPIC',c+'.c','-o',c+'.so','-lm'])
import rig; rig.TAG=TAG
from anim import *
import fixanim
OUT=SAIDA; os.makedirs(OUT,exist_ok=True)
if TAG=='lo':
    R_={'cabelo':.44,'camisa':.32,'gola':.8,'calca':.36,'braco_E':.34,'braco_D':.34,'tenis_E':.4,'tenis_D':.4,'sola_E':.5,'sola_D':.5,'olho_E':.8,'olho_D':.8,'botoes':.5}
    ob,ok=rig.bind,rig.addkeys
    def seamverts(o):
        me=o.data; u=np.zeros(len(me.loops)*2); me.uv_layers.active.data.foreach_get('uv',u); u=u.reshape(-1,2); vi=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',vi); lo=np.full((len(me.vertices),2),9.); hi=-lo; np.minimum.at(lo,vi,u); np.maximum.at(hi,vi,u); return np.nonzero((hi-lo).max(1)>2e-4)[0]
    def bind(o,arm,w):
        ob(o,arm,w); r=R_.get(o.name)
        if not r: return
        m=o.modifiers.new('d','DECIMATE'); m.ratio=r; m.use_collapse_triangulate=True; sv=seamverts(o); g=o.vertex_groups.new(name='_d'); x,y,r_=Pinv(np.array([q.co[:] for q in o.data.vertices])).T; k=np.zeros(len(x))
        if o.name=='cabeca': k=np.maximum(gs(np.hypot(np.abs(x)-39.5,r_-228),24)*(y<705),gs(np.hypot((x-1.3)*.55,r_-312),26)*(y<700))
        for lv in np.unique(np.round(k,1)): g.add(np.nonzero(np.round(k,1)==lv)[0].tolist(),float(0 if lv>=.6 else 1-lv*.92),'REPLACE')
        g.add(sv.tolist(),0.0,'REPLACE'); m.vertex_group='_d'; m.vertex_group_factor=1.0; bpy.context.view_layer.objects.active=o; o.modifiers.move(len(o.modifiers)-1,0); bpy.ops.object.modifier_apply(modifier='d'); o.data.shade_smooth(); o.vertex_groups.remove(o.vertex_groups['_d'])
    def addkeys(o,D):
        if o.name=='cabeca': assert len(o.data.vertices)==len(next(iter(D.values())))   # a cabeça não é reduzida aqui: as expressões de rig.py valem
        ok(o,D)
    rig.bind,rig.addkeys=bind,addkeys
reset(); O,arm=rig.full(); print('TRIS',sum(len(p.vertices)-2 for o in O.values() for p in o.data.polygons),'VERTS',sum(len(o.data.vertices) for o in O.values()),'OSSOS',len(arm.data.bones))
bake_anims(O,arm); name=OUT+('fernandinho_alta.glb' if TAG=='hi' else 'fernandinho_jogo.glb')
bpy.ops.export_scene.gltf(filepath=name,export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='AUTO',export_apply=False,export_yup=True,export_morph=True,export_morph_normal=True,export_try_sparse_sk=True,export_skins=True,export_influence_nb=4,export_force_sampling=True,export_optimize_animation_size=True,export_tangents=False,export_extras=False,export_cameras=False,export_lights=False)
fixanim.fix(name,ANIM); fixanim.check(name); import luta; luta.glb(name); print('GLB',os.path.getsize(name)/1e6)
if TAG=='hi':
    for tr in arm.animation_data.nla_tracks: tr.mute=tr.name!='Parado'
    for o in O.values():
        if o.type=='MESH' and o.data.shape_keys and o.data.shape_keys.animation_data:
            for tr in o.data.shape_keys.animation_data.nla_tracks: tr.mute=tr.name!='Parado'
    s=bpy.context.scene; s.frame_start=0; s.frame_end=150; cd=bpy.data.cameras.new('Camera'); c=bpy.data.objects.new('Camera',cd); s.collection.objects.link(c); c.location=(0,-6.2,1.0); c.rotation_euler=(np.pi/2,0,0); cd.lens=85; s.camera=c; l=bpy.data.lights.new('Sol','SUN'); l.energy=2.5; lo=bpy.data.objects.new('Sol',l); s.collection.objects.link(lo); lo.rotation_euler=(.8,.2,.5); w=bpy.data.worlds.new('Mundo'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.98,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8
    bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=OUT+'fernandinho.blend',compress=True); luta.blend(OUT+'fernandinho.blend',name); print('BLEND',os.path.getsize(OUT+'fernandinho.blend')/1e6)
