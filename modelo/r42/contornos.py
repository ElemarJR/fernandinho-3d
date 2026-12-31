"""Volumes corretivos articulados pelas poses da prancha Fight."""

import bpy
import numpy as np
from scipy.interpolate import PchipInterpolator

from gestos import fichas

# Pontos da linha central, com profundidade e raio em unidades da ficha.
curvas = {
    "Defender": [
        [
            (314, 646, -24, 4),
            (334, 653, -20, 20),
            (351, 661, -8, 22),
            (385, 678, 14, 21),
            (404, 688, 22, 20),
            (433, 703, 22, 19),
            (454, 714, 22, 18),
        ],
        [
            (365, 648, -27, 7),
            (350, 652, -21, 29),
            (319, 659, -26, 27),
            (293, 664, -28, 23),
            (280, 670, -30, 21),
            (279, 689, -30, 19),
            (282, 719, -28, 18),
        ],
        [
            (380, 562, 16, 3),
            (356, 562, 14, 9),
            (349, 561, 30, 14),
            (341, 559, 46, 16),
            (331, 554, 58, 17),
            (311, 539, 60, 16),
            (285, 511, 56, 11),
        ],
        [(375, 553, -31, 9), (333, 540, -55, 16), (305, 521, -69, 15), (268, 478, -73, 11)],
    ],
    "Carregar": [
        [
            (814, 616, 3, 5),
            (828, 641, -6, 22),
            (841, 662, 18, 23),
            (850, 677, 18, 21),
            (865, 688, 17, 21),
            (902, 713, 17, 18),
        ],
        [
            (835, 625, -27, 6),
            (816, 636, -29, 24),
            (792, 661, -31, 21),
            (783, 678, -31, 19),
            (783, 700, -31, 18),
            (783, 723, -30, 16),
        ],
        [
            (867, 552, 17, 3),
            (846, 554, 22, 10),
            (834, 554, 46, 16),
            (820, 553, 62, 15.3),
            (803, 545, 66, 14),
            (786, 536, 64, 11.7),
        ],
        [(868, 543, -35, 10), (825, 544, -47, 15), (788, 537, -69, 14), (748, 534, -94, 10)],
    ],
    "Janelas": [
        [
            (323, 233, -90, 8),
            (358, 240, -75, 29),
            (386, 254, -39, 25),
            (402, 273, -19, 22),
            (405, 282, -19, 21.8),
            (413, 302, -34, 19.6),
        ],
        [
            (379, 239, -78, 7),
            (345, 244, -77, 31),
            (311, 250, -42, 26),
            (303, 257, -40, 22),
            (304, 279, -50, 19),
            (302, 306, -61, 18),
        ],
        [(395, 207, -9, 3), (391, 226, 7, 15), (389, 240, 30, 17), (385, 257, 48, 17), (370, 316, 80, 12)],
        [
            (304, 207, -9, 4),
            (301, 225, 10, 14),
            (300, 241, 30, 17),
            (298, 255, 47, 17),
            (305, 316, 79, 12),
        ],
    ],
    "Apoio": [
        [(810, 218, 3, 8), (822, 242, 5, 24), (828, 277, 7, 22), (836, 299, 12, 19), (845, 331, 23, 18)],
        [
            (810, 218, -32, 9),
            (805, 249, -32, 23),
            (805, 274, -30, 21),
            (811, 299, -29, 19),
            (815, 324, -31, 18),
        ],
        [(855, 177, 9, 4), (872, 193, 44, 14), (881, 207, 61, 13.9), (875, 241, 69, 11.7)],
        [
            (788, 178, -26, 4),
            (781, 191, 9, 12),
            (776, 200, 48, 14.5),
            (787, 205, 67, 14),
            (808, 211, 71, 11.8),
        ],
    ],
}


def malha(pontos, perna, manga=False):
    linha = np.array(pontos, dtype=float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(linha[:, :3], axis=0), axis=1))]
    am = PchipInterpolator(d, linha, axis=0)
    u = np.linspace(0, d[-1], 69)
    pts = am(u)
    tang = np.gradient(pts[:, :3], axis=0)

    def unit(a):
        return a / np.linalg.norm(a, axis=1)[:, None]

    tang = unit(tang)
    normal = unit(np.cross(tang, [0, 0, 1]))
    lateral = np.cross(tang, normal)
    a = np.linspace(0, np.pi * 2, 48, endpoint=False)[None, :]
    q = d[-1] - u[:, None]
    r = pts[:, 3, None] * np.ones_like(a)
    if manga:
        r += 1.1 * np.exp(-(((q - 3) / 2.6) ** 2)) - 0.83 * np.exp(-(((q - 6) / 0.87) ** 2))
        r -= 1.1 * np.exp(-((q / 1.25) ** 2))
    if perna:
        r += 0.42 * np.sin(q * 0.33 + np.sin(a) * 2.8) + 0.27 * np.cos(q * 0.6 + np.cos(a) * 3)
        r += (
            1.65 * np.exp(-(((q - 3) / 2.2) ** 2))
            - 1.6 * np.exp(-(((q - 6) / 1.3) ** 2))
            + 1.12 * np.exp(-(((q - 10 - np.sin(a) * 3) / 2.6) ** 2))
        )
        r -= np.exp(-(((q - 18 + np.sin(a) * 5) / 1.8) ** 2))

    def faixa(x):
        return x[:, :, None]

    coords = (
        pts[:, None, :3]
        + faixa(r * np.cos(a)) * normal[:, None, :]
        + faixa(r * np.sin(a)) * lateral[:, None, :]
    )
    faces = []
    for i in range(68):
        for j in range(48):
            k = i * 48 + j
            h = i * 48 + (j + 1) % 48
            faces.append((k, k + 48, h + 48, h))
    faces.extend([tuple(range(48)), tuple(reversed(range(68 * 48, 69 * 48)))])
    return coords.reshape(-1, 3), faces


def material(nome, rgb):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    t = m.node_tree
    bs = t.nodes.get("Principled BSDF")
    oc = t.nodes.new("ShaderNodeAmbientOcclusion")
    oc.inputs["Distance"].default_value = 0.19
    oc.samples = 6
    oc.inputs["Color"].default_value = (*rgb, 1)
    oc.location = (-250, 160)
    tonal = t.nodes.new("ShaderNodeVertexColor")
    tonal.layer_name = "Modelado"
    mix = t.nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1
    t.links.new(oc.outputs["Color"], mix.inputs[1])
    t.links.new(tonal.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], bs.inputs[0])
    bs.inputs["Roughness"].default_value = 0.8
    bs.inputs["Specular IOR Level"].default_value = 0.16
    return m


def instalar(s, arm, criar, col):
    tecido = material("Sarja · movimento", (0.72, 0.47, 0.29))
    mangas = material("Polo · mangas", (0.021, 0.023, 0.053))
    for j in (0, 1, 4, 5):
        formas = []
        lado = "Left" if j % 2 == 0 else "Right"
        ossos = ["mixamorig:" + lado + a for a in (("UpLeg", "Leg") if j < 2 else ("Arm", "ForeArm"))]
        pesos = np.clip((np.linspace(0, 1, 69) - 0.37) / 0.29, 0, 1)
        pesos = pesos * pesos * (3 - 2 * pesos)
        pesos = np.stack((1 - pesos, pesos), axis=1)
        for n, (centro, px, *_) in fichas.items():
            s.frame_set(81 + 20 * len(formas))
            if j >= 4:
                cortes = {
                    "Janelas": [
                        [(391, 179, 1, 5), (394, 205, 17, 22), (392, 223, 44, 22), (392, 235, 47, 20)],
                        [(305, 182, 2, 4), (303, 205, 16, 21), (301, 223, 43, 22), (301, 235, 46, 20)],
                    ],
                    "Defender": [
                        [(389, 567, 20, 12), (372, 566, 32, 21), (352, 562, 38, 19), (349, 561, 43, 20)],
                        [(386, 556, -32, 14), (367, 552, -40, 17), (356, 549, -43, 18)],
                    ],
                    "Carregar": [
                        [(879, 551, 21, 14), (861, 554, 32, 21), (843, 555, 38, 19), (844, 555, 39, 20)],
                        [(873, 552, -40, 15), (858, 553, -44, 19), (841, 550, -45, 18)],
                    ],
                    "Apoio": [
                        [(841, 167, 13, 11), (852, 175, 28, 19), (864, 184, 42, 19), (869, 192, 45, 19)],
                        [(792, 172, -9, 12), (785, 182, 12, 18), (781, 193, 26, 18)],
                    ],
                }
                p, f = malha(cortes[n][j - 4], False, True)
            else:
                p, f = malha(curvas[n][j], j < 2)
            t = np.array(arm.matrix_world.inverted() @ s.camera.matrix_world)
            v = (p - [*centro, 0]) * [1, -1, 1] / px - [0, 0, 5]
            # Volta ao espaço de repouso do esqueleto, antes da deformação linear.
            pts = (v @ t[:3, :3].T + t[:3, 3]).reshape(69, 48, 3)
            mats = []
            for nome in ossos:
                bone = arm.pose.bones[nome]
                mats.append(np.array(bone.matrix @ bone.bone.matrix_local.inverted()))
            inv = np.linalg.inv(np.einsum("ij,jkl->ikl", pesos, np.array(mats)))
            local = np.einsum("ijk,ilk->ilj", inv[:, :3, :3], pts) + inv[:, None, :3, 3]
            formas.append(local.reshape(-1, 3).astype("f"))
        me = bpy.data.meshes.new("Caimento" if j < 2 else "Braço em flexão")
        me.from_pydata(formas[0].tolist(), [], f)
        me.update()
        for poly in me.polygons:
            poly.use_smooth = len(poly.vertices) == 4
        o = criar(me.name, col, me)
        o.parent = arm
        attr = me.color_attributes.new(name="Modelado", type="BYTE_COLOR", domain="POINT")
        ring, angulo = np.meshgrid(
            np.linspace(0, 1, 69), np.linspace(0, 2 * np.pi, 48, endpoint=False), indexing="ij"
        )
        luz = 0.60 + 0.39 * np.sin(angulo) ** 2
        luz *= 0.73 + 0.27 * np.clip(ring / 0.33, 0, 1)
        if j < 2:
            luz *= 1 - 0.17 * np.exp(-(((ring - 0.95) / 0.012) ** 2))
        attr.data.foreach_set(
            "color", np.stack((luz, luz, luz, np.ones_like(luz)), axis=-1).astype("f").ravel()
        )
        me.materials.append(tecido if j < 2 else mangas)
        for m, nome in enumerate(ossos):
            grp = o.vertex_groups.new(name=nome)
            for indice, w in enumerate(pesos[:, m]):
                if w > 0:
                    grp.add(list(range(indice * 48, indice * 48 + 48)), float(w), "REPLACE")
        mod = o.modifiers.new("Articulação", "ARMATURE")
        mod.object = arm
        o.shape_key_add(name="Base")
        for i, n in enumerate(fichas):
            k = o.shape_key_add(name=n, from_mix=False)
            k.data.foreach_set("co", formas[i].ravel())
            for indice in range(4):
                k.value = float(i == indice)
                k.keyframe_insert(data_path="value", frame=81 + 20 * indice)
        for fr in [1, 80, 81, 141]:
            o.hide_viewport = o.hide_render = fr < 81
            for prop in ("hide_viewport", "hide_render"):
                o.keyframe_insert(data_path=prop, frame=fr)
    for n in ["calca", "braco_D", "braco_E"]:
        ob = s.objects[n]
        for fr in (1, 80, 81, 141):
            ob.hide_viewport = ob.hide_render = fr > 80
            for prop in ("hide_viewport", "hide_render"):
                ob.keyframe_insert(data_path=prop, frame=fr)
    s.frame_set(1)
