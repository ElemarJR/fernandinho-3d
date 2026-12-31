"""Dobra da sarja presa à perna, nas quatro vistas da pose neutra."""

import bpy
import numpy as np


def instalar(s, arm, criar, grupo):
    n = 96
    t = np.arange(n) * 2 * np.pi / n
    for lado, sign in (("Left", 1), ("Right", -1)):
        perf = [
            (-0.021, -0.009),
            (-0.022, -0.003),
            (-0.020, 0.001),
            (-0.016, 0.004),
            (0.011, 0.005),
            (0.016, 0.004),
            (0.019, 0.002),
            (0.020, -0.003),
            (0.019, -0.008),
            (0.014, -0.013),
            (-0.018, -0.014),
        ]
        aneis = []
        for altura, esp in perf:
            raio = esp + 0.0019 * np.cos(t * 4 + 0.2) - 0.0019 * np.exp(-((np.sin(t) * 19) ** 2))
            x = 0.151 * sign + (0.085 + raio) * np.cos(t)
            y = 0.021 + (0.102 + raio) * np.sin(t)
            z = (
                0.145
                + altura
                - 0.014 * np.sin(t)
                - 0.004 * np.cos(t) * sign
                + 0.0025 * np.sin(t * 3 - 0.8)
            )
            aneis.append(np.stack([x, y, z], 1))
        v = np.vstack(aneis)
        faces = []
        for j in range(len(perf)):
            for i in range(n):
                a = j * n + i
                b = j * n + (i + 1) % n
                faces.append([a, b, (b + n) % len(v), (a + n) % len(v)])
        me = bpy.data.meshes.new("Barra de sarja · " + lado)
        me.from_pydata(v.tolist(), [], faces)
        me.update()
        for f in me.polygons:
            f.use_smooth = True
        ob = criar(me.name, grupo, me)
        ob.parent = arm
        # A correção da calça na vista oblíqua desloca também a dobra.
        ob.shape_key_add(name="Base")
        key = ob.shape_key_add(name="Três quartos", from_mix=False)
        delta = 0.024 if sign > 0 else 0.033
        key.data.foreach_set(
            "co", (v + [delta * 0.863, -delta * 0.506, 0.004 if sign > 0 else 0.010]).astype("f").ravel()
        )
        for fr in (1, 21, 41):
            key.value = float(fr == 21)
            key.keyframe_insert(data_path="value", frame=fr)
        g = ob.vertex_groups.new(name="mixamorig:" + lado + "Leg")
        g.add(list(range(len(v))), 1.0, "REPLACE")
        for mod in s.objects["calca"].modifiers:
            if mod.type == "ARMATURE":
                ob.modifiers.new(mod.name, mod.type).object = mod.object
        mat = bpy.data.materials.get("Sarja · barra")
        if not mat:
            mat = bpy.data.materials.new("Sarja · barra")
            mat.use_nodes = True
            b = mat.node_tree.nodes.get("Principled BSDF")
            b.inputs[0].default_value = (0.747, 0.498, 0.306, 1)
            b.inputs["Roughness"].default_value = 0.88
        me.materials.append(mat)
        for fr in [1, 80, 81, 141]:
            ob.hide_render = ob.hide_viewport = fr >= 81
            for prop in ["hide_render", "hide_viewport"]:
                ob.keyframe_insert(data_path=prop, frame=fr)
