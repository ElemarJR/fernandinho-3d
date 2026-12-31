"""Une as pegadas aos braços e recupera os pesos da articulação."""

import bpy
import numpy as np
from scipy.spatial import cKDTree

from gestos import fichas


def unir(s, arm, criar):
    grupo = bpy.data.collections["11 · Pegadas"]
    tubos = [
        ob
        for ob in bpy.data.collections["10 · Flexão e caimento"].objects
        if ob.data.materials[0].name == "Pele · movimento"
    ]
    apagar = set(tubos)
    for j, n in enumerate(fichas):
        fr = 81 + 20 * j
        s.frame_set(fr)
        for i, lado in enumerate(("Left", "Right")):
            mao = s.objects[
                ("Apoio palmar" + (".001" if i else "")) if j == 0 else "Pegada · " + n + " · " + lado
            ]
            apagar.add(mao)
            pulso = tubos[i]
            dg = bpy.context.evaluated_depsgraph_get()
            verts = []
            faces = []
            for ob in (pulso, mao):
                e = ob.evaluated_get(dg)
                mat = np.array(arm.matrix_world.inverted() @ e.matrix_world)
                a = np.empty((len(e.data.vertices), 3), "f")
                e.data.vertices.foreach_get("co", a.ravel())
                pts = a @ mat[:3, :3].T + mat[:3, 3]
                off = len(verts)
                faces.extend([tuple(idx + off for idx in f.vertices) for f in e.data.polygons])
                verts.extend(pts)
                if ob == pulso:
                    linha = pts.reshape(69, 48, 3).mean(axis=1)
            me = bpy.data.meshes.new("Flexão · " + n + " · " + lado)
            me.from_pydata(verts, [], faces)
            me.update()
            obj = criar(me.name, grupo, me)
            obj.parent = arm
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)
            me.remesh_voxel_size = 0.0054
            me.use_remesh_preserve_volume = True
            bpy.ops.object.voxel_remesh()
            obj.select_set(False)
            me = obj.data
            # A reconstrução por voxels pode deixar ilhas minúsculas entre as falanges.
            import bmesh
            from scipy.sparse import coo_matrix
            from scipy.sparse.csgraph import connected_components

            edges = np.empty((len(me.edges), 2), "i")
            me.edges.foreach_get("vertices", edges.ravel())
            graph = coo_matrix((np.ones(len(edges)), edges.T), shape=(len(me.vertices),) * 2)
            components, labels = connected_components(graph, directed=False)
            if components > 1:
                counts = np.bincount(labels)
                assert counts.sum() - counts.max() < 80
                mesh = bmesh.new()
                mesh.from_mesh(me)
                mesh.verts.ensure_lookup_table()
                bmesh.ops.delete(
                    mesh,
                    geom=[mesh.verts[int(v)] for v in np.flatnonzero(labels != counts.argmax())],
                    context="VERTS",
                )
                mesh.to_mesh(me)
                mesh.free()
                me.update()
            for poly in me.polygons:
                poly.use_smooth = True
            me.materials.append(bpy.data.materials["Pele · palma"])
            v = np.empty((len(me.vertices), 3), "f")
            me.vertices.foreach_get("co", v.ravel())
            u = cKDTree(linha).query(v)[1] / 68
            w = np.clip((u - 0.39) / 0.26, 0, 1)
            h = np.clip((u - 0.84) / 0.16, 0, 1)
            weights = np.stack((1 - w, w - h, h), axis=1)
            mats = []
            for index, sufixo in enumerate(["Arm", "ForeArm", "Hand"]):
                nome = "mixamorig:" + lado + sufixo
                b = arm.pose.bones[nome]
                mats.append(np.array(b.matrix @ b.bone.matrix_local.inverted()))
                grp = obj.vertex_groups.new(name=nome)
                for a in np.unique(weights[:, index]):
                    if a > 0:
                        grp.add(np.flatnonzero(weights[:, index] == a).tolist(), float(a), "REPLACE")
            inv = np.linalg.inv(np.einsum("ij,jkl->ikl", weights, np.array(mats)))
            pos = np.einsum("ijk,ik->ij", inv[:, :3, :3], v) + inv[:, :3, 3]
            me.vertices.foreach_set("co", pos.astype("f").ravel())
            me.update()
            mod = obj.modifiers.new("Articulação", "ARMATURE")
            mod.object = arm
            mod = obj.modifiers.new("Transição do pulso", "SMOOTH")
            mod.factor = 0.65
            mod.iterations = 6
            for k in (1, 80, 81, 100, 101, 120, 121, 140, 141):
                obj.hide_render = obj.hide_viewport = not fr <= k < fr + 20
                for prop in ("hide_render", "hide_viewport"):
                    obj.keyframe_insert(data_path=prop, frame=k)
    for o in apagar:
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if not me.users:
            bpy.data.meshes.remove(me)
    s.frame_set(1)
