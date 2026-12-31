"""Sombras suaves de contato nas vistas ortográficas."""

import bpy
from mathutils import Vector

from calibrar import recortes


def montar(s, criar, c):
    for j, (n, (cx, cy)) in enumerate(recortes.items()):
        fr = 1 + j * 20
        s.frame_set(fr)
        cam = s.camera
        unit = cam.data.ortho_scale / 390
        elipses = [(cx, 376, 85, 10, 0.14), (cx - 36, 378, 35, 6, 0.36), (cx + 36, 378, 35, 6, 0.36)]
        if n == "Perfil":
            elipses = [(710, 377, 74, 8, 0.17), (702, 379, 42, 5, 0.37)]
        if n == "Tres":
            elipses = [(438, 374, 82, 9, 0.16), (396, 373, 39, 4, 0.32), (477, 376, 37, 5, 0.33)]
        if n == "Janelas":
            elipses = [(340, 345, 152, 23, 0.23), (316, 357, 104, 9, 0.39), (419, 336, 35, 7, 0.32)]
        if n == "Apoio":
            elipses = [(827, 350, 105, 13, 0.24), (797, 347, 37, 6, 0.34), (850, 354, 33, 6, 0.33)]
        if n == "Carregar":
            elipses = [(825, 751, 155, 12, 0.21), (779, 751, 44, 6, 0.41), (888, 753, 39, 6, 0.37)]
        if n == "Defender":
            elipses = [(353, 739, 159, 12, 0.23), (262, 743, 50, 6, 0.38), (450, 739, 46, 6, 0.41)]
        # O apoio curto segue a parte da sola que toca o piso em cada passo.
        pontos = [
            [(110, 380, 23), (194, 380, 23)],
            [(402, 374, 34), (465, 378, 24)],
            [(707, 379, 43)],
            [(1048, 377, 26), (980, 377, 26)],
            [(432, 336, 21)],
            [(264, 746, 40), (452, 741, 36)],
            [(787, 748, 20), (881, 750, 20)],
            [(790, 348, 36), (841, 356, 25)],
        ]
        elipses = elipses[:1] + [(x, y, w, 3, 0.73) for x, y, w in pontos[j]]
        if n == "Janelas":
            elipses.append((316, 357, 104, 9, 0.39))
        for k, (x, y, w, h, op) in enumerate(elipses):
            me = bpy.data.meshes.new("Base de estúdio")
            me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
            ob = criar("Contato · " + n, c, me)
            ob.matrix_world = cam.matrix_world.copy()
            ob.location = cam.matrix_world @ Vector(((x - cx) * unit, (cy - y) * unit, -6.5 - 0.002 * k))
            ob.scale = (w * unit * 2, h * unit * 2, 1)
            ob.visible_shadow = False
            for i in (1, fr - 1, fr, fr + 1, 141):
                ob.hide_render = ob.hide_viewport = i != fr
                for p in ("hide_render", "hide_viewport"):
                    ob.keyframe_insert(data_path=p, frame=i)
            mat = bpy.data.materials.new("Sombra · " + n)
            mat.use_nodes = True
            me.materials.append(mat)
            t = mat.node_tree
            t.nodes.clear()

            def node(tipo):
                return t.nodes.new("ShaderNode" + tipo)

            def link(a, b, i=0):
                t.links.new(a.outputs[0], b.inputs[i])

            tx = node("TexCoord")
            dist = node("VectorMath")
            dist.operation = "DISTANCE"
            dist.inputs[1].default_value = (0.5, 0.5, 0.5)
            link(tx, dist)
            sq = node("Math")
            sq.operation = "MULTIPLY"
            for inp in sq.inputs[:2]:
                t.links.new(dist.outputs["Value"], inp)
            scale = node("Math")
            scale.operation = "MULTIPLY"
            scale.inputs[1].default_value = -19
            link(sq, scale)
            exp = node("Math")
            exp.operation = "EXPONENT"
            link(scale, exp)
            mul = node("Math")
            mul.operation = "MULTIPLY"
            mul.inputs[1].default_value = op
            link(exp, mul)
            mix = node("MixShader")
            link(mul, mix)
            link(node("BsdfTransparent"), mix, 1)
            esc = node("Emission")
            esc.inputs[0].default_value = (0.014, 0.008, 0.02, 1)
            link(esc, mix, 2)
            link(mix, node("OutputMaterial"))
    s.frame_set(1)
