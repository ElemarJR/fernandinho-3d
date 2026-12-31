"""Conserva a rigidez dos solados ao ajustar o apoio em cada pose."""

import bpy
import numpy as np
from mathutils import Vector

from calibrar import recortes

apoios = [
    ((94, 138, 381), (166, 211, 381)),
    ((379, 439, 375), (446, 492, 379)),
    ((671, 745, 380), (671, 745, 380)),
    ((1031, 1070, 378), (958, 998, 378)),
    ((269, 326, 324), (397, 449, 337)),
    ((233, 302, 747), (423, 481, 742)),
    ((738, 795, 748), (871, 919, 751)),
    ((766, 825, 349), (822, 870, 357)),
]


def instalar(s, grupo, criar):
    for j, side in enumerate(("D", "E")):
        colecao = [s.objects[p + "_" + side] for p in ("sola", "tenis", "cadarco")]
        for o in colecao:
            o.modifiers.remove(o.modifiers["Volume por gesto"])
        t = bpy.data.lattices.new("Apoio do solado")
        t.points_u = t.points_v = t.points_w = 2
        t.interpolation_type_u = t.interpolation_type_v = t.interpolation_type_w = "KEY_LINEAR"
        ob = criar("Apoio · " + side, grupo, t)
        ob.hide_render = True
        ob.hide_set(True)
        ob.rotation_mode = "QUATERNION"
        ob.shape_key_add(name="Base")
        base = np.array([v.co_deform[:] for v in t.points])
        for i, (n, (cx, cy)) in enumerate(recortes.items()):
            f = 1 + 20 * i
            s.frame_set(f)
            c = s.camera
            unit = c.data.ortho_scale / 390
            e = colecao[0].evaluated_get(bpy.context.evaluated_depsgraph_get())
            m = np.array(c.matrix_world.inverted() @ e.matrix_world)
            a = np.empty((len(e.data.vertices), 3), "f")
            e.data.vertices.foreach_get("co", a.ravel())
            vs = (a @ m[:2, :3].T + m[:2, 3]) * [1, -1] / unit + [cx, cy]
            x0, x1 = vs[:, 0].min(), vs[:, 0].max()
            y = vs[:, 1].max()
            esquerda, r, chao = apoios[i][j]
            ob.location = c.matrix_world @ Vector((((x0 + x1) / 2 - cx) * unit, (cy - y) * unit, -5))
            ob.rotation_quaternion = c.matrix_world.to_quaternion()
            ob.scale = (200 * unit, 180 * unit, 2.0)
            for p in ("location", "rotation_quaternion", "scale"):
                ob.keyframe_insert(data_path=p, frame=f)
            arr = base.copy()
            arr[:, 0] *= np.clip((r - esquerda) / (x1 - x0), 0.72, 1.43)
            arr[:, 0] += (r + esquerda - x0 - x1) / 400
            arr[:, 1] += (y - chao) / 180
            k = ob.shape_key_add(name=n, from_mix=False)
            k.data.foreach_set("co", arr.astype("f").ravel())
            for fr in (f - 20, f, f + 20):
                if 1 <= fr <= 141:
                    k.value = float(fr == f)
                    k.keyframe_insert(data_path="value", frame=fr)
        for o in colecao:
            mod = o.modifiers.new("Apoio", "LATTICE")
            mod.object = ob
    s.frame_set(1)
