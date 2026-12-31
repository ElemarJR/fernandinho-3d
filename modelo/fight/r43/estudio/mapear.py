"""Registra os intervalos de vértices e a transformação de cada osso na pose frontal."""

import json
import sys
from pathlib import Path

import bpy as b
import numpy as np

b.ops.wm.open_mainfile(filepath=sys.argv[1])
s = b.context.scene
s.frame_set(1)
dg = b.context.evaluated_depsgraph_get()
a = np.load("Livre.npz")
verts = a["p"]
t = a["tri"]
grupos = {}
for o in s.objects:
    if o.type != "MESH" or o.hide_render or o.name.startswith("Contato"):
        continue
    ob = o.evaluated_get(dg)
    if abs(ob.matrix_world.determinant()) < 1e-14:
        continue
    nome = ob.data.materials[0].name
    if nome in ("Pele · cor de estúdio", "Castanho · fibra", "Olhos", "Esmalte"):
        nome = "face"
    grupos.setdefault(nome, []).append(ob)
arm = s.objects["Fernandinho"]
nomes = [x.name for x in arm.pose.bones]


def pesos(ob):
    m = ob.data
    w = np.zeros((len(m.vertices), len(nomes)), "f")
    indices = {g.index: nomes.index(g.name) for g in ob.vertex_groups if g.name in nomes}
    for v in m.vertices:
        for g in v.groups:
            if g.group in indices:
                w[v.index, indices[g.group]] = g.weight
    return w


marcas = []
arqs = {}
i = j = 0
for n, nv, nt in a["partes"]:
    for ob in grupos[n]:
        m = ob.data
        v = len(m.vertices)
        q = len(m.loop_triangles)
        assert t[j : j + q].min() >= i and t[j : j + q].max() < i + v
        if n != "face":
            w = pesos(ob)
            arqs[ob.name] = w
        marcas.append(dict(nome=ob.name, i=i, j=j, n=v, t=q, grupo=str(n)))
        i += v
        j += q
assert i == len(verts) and j == len(t)
gl = np.eye(4)
gl[:3, :3] = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]
arqs["mats"] = np.array(
    [
        gl @ np.array(k.matrix) @ np.linalg.inv(np.array(k.bone.matrix_local)) @ gl.T
        for k in arm.pose.bones
    ]
)
np.savez("pesos.npz", **arqs)
Path("marcas.json").write_text(json.dumps(marcas))
