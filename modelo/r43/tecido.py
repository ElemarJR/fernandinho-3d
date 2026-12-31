"""Compensa variações de luz nos materiais do corpo por atributos de vértice."""

from pathlib import Path

import bpy
import cv2
import numpy as np

from calibrar import recortes


def pintar(s, corpo):
    fonte = np.load(Path(__file__).with_name("volume.npz"))
    materiais = set()
    for i, n in enumerate(recortes):
        s.frame_set(1 + 20 * i)
        dg = bpy.context.evaluated_depsgraph_get()
        for o in corpo.objects:
            if o.type != "MESH" or o.name.startswith("Apoio palmar"):
                continue
            m = o.data.materials[0]
            materiais.add(m)
            ev = o.evaluated_get(dg)
            a = np.empty((len(ev.data.vertices), 3), "f")
            assert len(a) == len(o.data.vertices), o.name
            ev.data.vertices.foreach_get("co", a.ravel())
            t = np.array(s.camera.matrix_world.inverted() @ ev.matrix_world)
            pos = (a @ t[:2, :3].T + t[:2, 3]) * [1, -1] * (390 / s.camera.data.ortho_scale) + 195
            campo = cv2.GaussianBlur(fonte[n][:, :, 2:].astype("f"), (0, 0), 1.6)
            dif = cv2.remap(campo, pos.reshape(-1, 1, 2).astype("f") / 3, None, cv2.INTER_LINEAR).reshape(
                -1, 3
            )
            escuro = o.name in ("camisa", "gola")
            ganho = np.exp(dif / (42 if escuro else 102)).clip(0.57, 1.52)
            if o.name.startswith("braco"):
                ganho *= np.array([1, 0.90, 0.87])
            if o.name.startswith(("tenis", "sola")):
                ganho = ganho * 0.56 + 0.39
            if escuro:
                ganho *= 0.91
            attr = o.data.color_attributes.new(name="Luz " + n, type="BYTE_COLOR", domain="POINT")
            attr.data.foreach_set("color", np.c_[ganho * 0.5, np.ones(len(a))].astype("f").ravel())
    s.frame_set(1)
    for m in materiais:
        t = m.node_tree
        bs = next(a for a in t.nodes if a.type == "BSDF_PRINCIPLED")
        tex = bs.inputs[0].links[0].from_socket if bs.inputs[0].links else None
        last = None
        for i, n in enumerate(recortes):
            attr = t.nodes.new("ShaderNodeVertexColor")
            attr.layer_name = "Luz " + n
            attr.location = (-1900 + i * 185, -680)
            if i:
                mix = t.nodes.new("ShaderNodeMixRGB")
                mix.location = (-1880 + i * 185, -390)
                t.links.new(last, mix.inputs[1])
                t.links.new(attr.outputs[0], mix.inputs[2])
                for fr in (1 + 20 * (i - 1), 1 + 20 * i, 1 + 20 * (i + 1)):
                    mix.inputs[0].default_value = float(fr == 1 + 20 * i)
                    mix.inputs[0].keyframe_insert(data_path="default_value", frame=fr)
                last = mix.outputs[0]
            else:
                last = attr.outputs[0]
        mult = t.nodes.new("ShaderNodeVectorMath")
        mult.operation = "MULTIPLY"
        mult.location = (-240, -250)
        t.links.new(last, mult.inputs[0])
        if tex:
            t.links.new(tex, mult.inputs[1])
        else:
            mult.inputs[1].default_value = bs.inputs[0].default_value[:3]
        scale = t.nodes.new("ShaderNodeVectorMath")
        scale.operation = "SCALE"
        scale.inputs["Scale"].default_value = 2
        scale.location = (-40, -250)
        t.links.new(mult.outputs[0], scale.inputs[0])
        t.links.new(scale.outputs[0], bs.inputs[0])
        if tex:
            t.links.new(scale.outputs[0], bs.inputs["Emission Color"])
    s.frame_set(1)
