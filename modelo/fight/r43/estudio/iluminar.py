import os
import sys
import time

import bpy as b
import numpy as np

b.ops.wm.open_mainfile(filepath=sys.argv[1])
s = b.context.scene
s.frame_set(int(sys.argv[2]))
if len(sys.argv) > 4:
    expressao = sys.argv[4]
    for ob in s.objects["Encaixe R40"].children:
        if ob.type != "MESH" or not ob.data.shape_keys:
            continue
        ch = ob.data.shape_keys
        ch.animation_data_clear()
        for k in list(ch.key_blocks)[1:]:
            if k.name != "Nuca · encaixe Fight":
                k.value = float(k.name == expressao)
    for mat in b.data.materials:
        if mat.name not in ("Pele · cor de estúdio", "Castanho · fibra", "Olhos", "Esmalte"):
            continue
        mat.node_tree.animation_data_clear()
        for n in mat.node_tree.nodes:
            if n.type == "MIX_RGB" and n.inputs[2].is_linked:
                n.inputs[0].default_value = float(n.inputs[2].links[0].from_node.layer_name == expressao)
    b.context.view_layer.update()
dg = b.context.evaluated_depsgraph_get()
inicio = time.time()
objs = []
for ob in list(s.objects):
    if ob.type != "MESH" or ob.hide_render or ob.name.startswith("Contato"):
        continue
    o = ob.evaluated_get(dg)
    m = b.data.meshes.new_from_object(o, preserve_all_data_layers=True, depsgraph=dg)
    if not m.vertices:
        continue
    if abs(o.matrix_world.determinant()) < 1e-14:
        continue
    m.transform(o.matrix_world)
    if ob.name.startswith(("Flexão ·", "Sarja ·")):
        m.flip_normals()
    m.update()
    objs.append((ob.name, m))
print("malhas", len(objs), sum(len(m.vertices) for n, m in objs))
for ob in list(s.objects):
    if ob.type == "MESH":
        ob.hide_render = True
        ob.hide_set(True)
b.ops.object.select_all(action="DESELECT")


def ler(a, n, k, d="f"):
    v = np.empty((len(a), k), dtype=d)
    a.foreach_get(n, v.ravel())
    return v


grupos = {}
for n, m in objs:
    ob = b.data.objects.new("Studio " + n, m)
    s.collection.objects.link(ob)
    nome = m.materials[0].name
    if nome in ("Pele · cor de estúdio", "Castanho · fibra", "Olhos", "Esmalte"):
        nome = "face"
    grupos.setdefault(nome, []).append(ob)
alvos = []
for nome, lista in grupos.items():
    for ob in lista:
        ob.select_set(True)
    b.context.view_layer.objects.active = lista[0]
    if len(lista) > 1:
        b.ops.object.join()
    ob = lista[0]
    m = ob.data
    c = m.color_attributes.new("Iluminacao", "FLOAT_COLOR", "POINT")
    m.color_attributes.active_color = c
    m.color_attributes.render_color_index = m.color_attributes.find("Iluminacao")
    alvos.append((nome, ob))
    b.ops.object.select_all(action="DESELECT")
for nome, ob in alvos:
    ob.select_set(True)
b.context.view_layer.objects.active = alvos[0][1]
print("preparo", time.time() - inicio)
s.cycles.samples = int(os.environ.get("SPP", "3"))
s.cycles.max_bounces = 3
s.cycles.use_denoising = False
s.render.bake.use_pass_glossy = False
s.render.bake.use_pass_transmission = False
print("bake", time.time() - inicio)
b.ops.object.bake(type="COMBINED", target="VERTEX_COLORS")
print("feito", time.time() - inicio)
V = []
N = []
C = []
T = []
marcas = []
base = 0
for nome, ob in alvos:
    m = ob.data
    c = m.color_attributes["Iluminacao"]
    cores = ler(c.data, "color", 4)[:, :3]
    print(nome, len(m.vertices), cores.mean(0).round(3), cores.max(0).round(3), list(m.uv_layers.keys()))
    V.append(ler(m.vertices, "co", 3))
    N.append(ler(m.vertices, "normal", 3))
    C.append(cores)
    T.append(ler(m.loop_triangles, "vertices", 3, "i") + base)
    marcas.append((nome, len(m.vertices), len(m.loop_triangles)))
    base += len(m.vertices)
np.savez(
    sys.argv[3],
    p=np.vstack(V),
    n=np.vstack(N),
    cor=np.vstack(C),
    tri=np.vstack(T),
    cam=np.array(s.camera.matrix_world),
    escala=s.camera.data.ortho_scale,
    partes=np.array(marcas),
)
