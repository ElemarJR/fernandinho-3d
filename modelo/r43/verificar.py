"""Reabre a R43 no Blender. Opcionalmente renderiza os oito marcadores."""

import os
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

from calibrar import recortes


def superficie(o):
    """Exige uma superfície fechada e conexa, sem túneis."""
    me = o.data
    assert len(me.vertices) - len(me.edges) + len(me.polygons) == 2, o.name
    indices = np.empty(len(me.loops), dtype="i")
    me.loops.foreach_get("edge_index", indices)
    assert (np.bincount(indices, minlength=len(me.edges)) == 2).all(), o.name
    a = np.empty((len(me.edges), 2), "i")
    me.edges.foreach_get("vertices", a.ravel())
    g = coo_matrix((np.ones(len(a)), a.T), shape=(len(me.vertices),) * 2)
    assert connected_components(g, directed=False, return_labels=False) == 1, o.name
    return g, a


def sem_cruzamentos(ob, dg):
    """Verifica interseções entre faces sem vértices em comum após a pose."""
    arvore = BVHTree.FromObject(ob, dg)
    faces = ob.evaluated_get(dg).data.polygons
    for a, b in arvore.overlap(arvore):
        if a < b:
            assert set(faces[a].vertices).intersection(faces[b].vertices), (ob.name, a, b)


arquivo = Path(sys.argv[1]).resolve()
dest = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
bpy.ops.wm.open_mainfile(filepath=str(arquivo))
s = bpy.context.scene
rig = s.objects["Fernandinho"]
assert len(rig.pose.bones) == 54
tracks = rig.animation_data.nla_tracks
assert len(tracks) == 20 and all(t.mute and len(t.strips) for t in tracks)
assert len(s.timeline_markers) == 8
sup = s.objects["Encaixe R40"]
assert sup.parent == rig and sup.parent_type == "BONE" and sup.parent_bone == "mixamorig:Head"
assert s.objects["Face · anéis de expressão"].parent == sup
assert len([o for o in s.objects if o.name.startswith(("Superior ", "Inferior "))]) == 24
assert not [i.name for i in bpy.data.images if i.source == "FILE" and i.users and not i.packed_file]
assert "Nuca · encaixe Fight" in s.objects["Coroa, costeletas e nuca"].data.shape_keys.key_blocks
assert not [o.name for o in s.objects if o.type == "MESH" and o.data.validate()]
s.render.resolution_x = s.render.resolution_y = int(os.getenv("SIZE", s.render.resolution_x))
s.cycles.samples = int(os.getenv("SPP", s.cycles.samples))
pegadas = bpy.data.collections["11 · Pegadas"].objects
assert len(pegadas) == 10
selecoes = {}
for o in pegadas:
    assert o.modifiers["Articulação"].object == rig
    pontas = [g for g in o.vertex_groups if g.name.startswith("Ponta · ")]
    assert len(pontas) == 5
    me = o.data
    g, a = superficie(o)
    g = g.tocsr()
    ids = {grupo.index: i for i, grupo in enumerate(pontas)}
    qual = np.full(len(me.vertices), -1)
    for v in me.vertices:
        for peso in v.groups:
            if peso.group in ids:
                assert qual[v.index] == -1
                qual[v.index] = ids[peso.group]
    for i in range(5):
        sel = qual == i
        assert sel.sum() > 10
        assert connected_components(g[sel][:, sel], directed=False, return_labels=False) == 1
    selecoes[o.name] = qual
    u, v = qual[a.T]
    assert not ((u >= 0) & (v >= 0) & (u != v)).any(), o.name
for j, n in enumerate(recortes):
    s.frame_set(1 + 20 * j)
    assert s.camera.name == n
    for lado in ("Left", "Right"):
        assert s.objects["braco_" + ("E" if lado == "Left" else "D")].hide_render
    if n == "Carregar":
        assert not any(
            "extern" in o.name.lower() and o.name.startswith(("Área", "Indicador")) for o in s.objects
        )
        tela = s.objects["Tela"]
        normal = tela.matrix_world.to_quaternion() @ Vector((0, 0, -1))
        vista = s.camera.matrix_world.to_quaternion() @ Vector((0, 0, 1))
        assert normal.dot(vista) > 0.1
        cima = s.camera.matrix_world.to_quaternion() @ Vector((0, 1, 0))
        assert (tela.matrix_world.translation - s.objects["Área de toque"].matrix_world.translation).dot(
            cima
        ) > 0
    assert s.objects["calca"].hide_render
    calcas = [o for o in s.objects if o.name.startswith("Sarja · ") and not o.hide_render]
    assert [o.name for o in calcas] == ["Sarja · " + ("Repouso" if j < 4 else n)]
    superficie(calcas[0])
    assert calcas[0].modifiers["Articulação"].object == rig
    assert (s.objects["Notebook"].scale.length > 0) == (j >= 4)
    assert all(np.isfinite(np.array(b.matrix)).all() for b in rig.pose.bones)
    assert all(np.isfinite(np.array(ob.matrix_world)).all() for ob in s.objects)
    assert abs(sup.matrix_world.determinant()) > 8
    visiveis = [o for o in pegadas if not o.hide_render]
    assert len(visiveis) == 2
    if j < 4:
        for ob in visiveis:
            chaves = ob.data.shape_keys.key_blocks
            assert np.isclose(chaves["Abertura da mão"].value, float(j == 1))
            assert np.isclose(chaves["Flexão das falanges"].value, [0.13, 0.24, 1, 0.15][j])
    dg = bpy.context.evaluated_depsgraph_get()
    sem_cruzamentos(calcas[0], dg)
    for lado in ("Left", "Right"):
        manga = s.objects["Manga · " + lado]
        assert manga.hide_render == (j >= 4)
        if j < 4:
            superficie(manga)
            sem_cruzamentos(manga, dg)
            assert manga.modifiers["Ombro"].object == rig

    # Verifica o encaixe em coordenadas mundiais, com a pose aplicada.
    def arvore_mundo(o):
        e = o.evaluated_get(dg)
        pontos = [e.matrix_world @ v.co for v in e.data.vertices]
        return BVHTree.FromPolygons(pontos, [p.vertices[:] for p in e.data.polygons])

    tecido = arvore_mundo(calcas[0])
    for letra, osso in [("E", "LeftFoot"), ("D", "RightFoot")]:
        pe = s.objects["Tênis · " + letra]
        assert pe.parent_bone == "mixamorig:" + osso and pe.parent == rig
        assert not pe.hide_render and s.objects["tenis_" + letra].hide_render
        assert tecido.overlap(arvore_mundo(pe)), (n, letra)
    assert s.objects["Tênis · E"].data == s.objects["Tênis · D"].data
    for ob in visiveis:
        assert ("Repouso" if j < 4 else n) in ob.name
        avaliado = ob.evaluated_get(dg)
        sem_cruzamentos(ob, dg)
        qual = selecoes[ob.name]
        xyz = np.empty((len(qual), 3), "f")
        avaliado.data.vertices.foreach_get("co", xyz.ravel())
        xyz = xyz @ np.array(avaliado.matrix_world.to_3x3()).T
        # Distância entre vértices das seleções após a deformação do esqueleto.
        # Esta amostragem não certifica colisões entre todas as faces.
        minimo = min(cKDTree(xyz[qual == i]).query(xyz[qual > i])[0].min() for i in range(4))
        print(ob.name, "distância mínima entre amostras de pontas", round(1000 * minimo, 2), "mm")
        assert minimo > 0.0005, ob.name
    for ob in bpy.data.collections["10 · Flexão e caimento"].objects:
        assert ob.hide_render == (j < 4)
        assert ob.modifiers["Articulação"].object == rig
    print("OK", s.frame_current, n, flush=True)
    if dest:
        dest.mkdir(exist_ok=True, parents=True)
        s.render.filepath = str(dest / (n + ".png"))
        bpy.ops.render.render(write_still=True)
