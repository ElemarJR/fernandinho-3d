"""Linhas centrais do carpo, do polegar e das quatro cadeias de falanges.

Os três primeiros números estão no espaço da prancha, incluindo profundidade.
O último é o raio da seção. As pontas dos dedos seguem a superfície da tampa.
"""

import bpy
import numpy as np


def forma(n, lado):
    esquerda = lado == "Left"
    if n == "Repouso":
        palma = [(264.8, 257, -4, 9.8), (266, 264, -3, 11.6), (268.45, 271, -2, 10.88)]
        polegar = [
            (265, 264, 1, 8.3),
            (261.4, 270, 9, 6.3),
            (260.5, 276, 14.1, 5.18),
            (259.1, 282.6, 17.7, 4.3),
        ]
        dedos = []
        for i, (z, fim, r) in enumerate(
            [(9.3, 295.1, 3.36), (2.4, 298.1, 3.64), (-4.4, 296.1, 3.39), (-10.55, 291.4, 2.92)]
        ):
            dedos.append(
                [
                    (270.4, 272, z - 1.5, r + 2.1),
                    (274.4 - 0.35 * i, 282 - 0.6 * i, z + 0.33, r + 1.38),
                    (273.45 - i * 0.42, fim - 5.9, z + 0.95 + 0.50 * i, r + 0.80),
                    (271.5 - i * 0.61, fim, z + 1.18 + 0.64 * i, r + 0.19),
                ]
            )
        palma.extend([(271, 277.9, z, r + 1.47) for _, _, z, r in (d[0] for d in dedos)])
        if not esquerda:
            for serie in [palma, polegar, *dedos]:
                serie[:] = [(390 - x, y, z, r) for x, y, z, r in serie]
    elif n == "Apoio" and not esquerda:
        palma = [(795, 208, 63, 11.9), (806, 211, 58, 12.35), (816, 213, 54, 13.3), (822, 214, 54, 10)]
        polegar = [(811, 210, 57, 7), (819, 205, 53, 6.6), (826, 204, 48, 4.7), (832, 205, 44, 4.8)]
        dedos = [
            [(819, 209, 57, 6), (830, 211, 56, 5.35), (839, 216, 52.6, 4.9), (844.9, 221.5, 48.2, 4.1)],
            [(818, 215, 57, 6.1), (827, 217, 57, 5.6), (836, 224, 54, 4.95), (841.3, 229.3, 49.9, 4.27)],
            [(815, 220, 57, 5.95), (822, 223, 57, 5.5), (829, 229, 55, 4.7), (833.7, 234.0, 50.1, 4.28)],
            [(810, 221, 56, 5.25), (815, 226, 56, 4.8), (821, 231, 54, 4.16), (825, 235.1, 50.5, 3.77)],
        ]
    elif n == "Apoio":
        palma = [(877, 226, 67, 11.2), (875, 237, 65, 12.8), (873, 246, 65, 12.8), (870, 251, 62, 10.8)]
        polegar = [(869, 241, 65, 8.3), (863, 242, 65, 6.85), (857, 247, 61, 5.85), (849.6, 251, 57, 4.86)]
        dedos = []
        for x, y, r in [(862.2, 254.5, 4.48), (870.5, 254.6, 4.82), (878.3, 252, 4.62), (885, 248, 4.02)]:
            dedos.append(
                [
                    (x + 1.2, y - 8, 65, r + 1.55),
                    (x - 0.4, y + 0.3, 69, r + 0.75),
                    (x - 2.1, y + 8.9, 65.7, r + 0.38),
                    (x - 6.25, y + 11.87, 53.1, r),
                    (x - 8.6, y + 7.3, 45, r - 0.43),
                ]
            )
    elif n == "Defender" and esquerda:
        palma = [(294, 524, 51, 11.6), (284, 519, 49, 12.4), (275, 516, 48, 12.2), (269, 516, 50, 9.6)]
        polegar = [(282, 508, 53, 8.5), (286, 499, 45, 6.7), (289, 491, 36, 5.85), (289, 485, 29, 4.7)]
        dedos = [
            [(278, 507, 57, 6.1), (271.3, 500.1, 61, 5.74), (265, 496, 56, 5.65), (263, 496, 48, 5.1)],
            [(274, 514, 56, 6.1), (264, 507.6, 61, 5.82), (258, 504, 55, 5.64), (258, 503, 47, 4.96)],
            [(271, 521, 53, 6.3), (261.4, 516, 59, 5.45), (255, 512, 54, 5.3), (255, 510, 46, 4.66)],
            [(269, 524, 50, 5.3), (260, 523, 51, 4.9), (255, 520.5, 49, 4.55), (256, 521, 40, 4.2)],
        ]
    elif n == "Defender":
        palma = [(275, 485, -73, 10), (269, 481, -75, 10), (261, 481, -73, 9)]
        polegar = [(273, 483, -72, 6), (281, 485, -68, 5.5), (282, 484, -56, 4.7)]
        dedos = []
        for x, y in [(261, 470.9), (255.6, 476.8), (250.2, 482.4), (245, 488.3)]:
            dedos.append(
                [
                    (x + 10, y + 10, -71, 5.8),
                    (x + 4, y + 2.5, -68, 5.35),
                    (x + 1, y - 0.5, -62, 4.84),
                    (x + 2.15, y - 1.0, -55, 4.27),
                ]
            )
    elif n == "Carregar" and esquerda:
        palma = [(795, 541, 62, 11.9), (783, 535, 62, 11.3), (773, 533, 61, 12.55), (764, 532, 57, 10.3)]
        polegar = [
            (780, 531, 65, 8.4),
            (776, 525, 67, 6.06),
            (769, 518, 67, 5.6),
            (760, 516.8, 62, 4.8),
        ]
        dedos = []
        for i in range(4):
            z = 61 - i * 7
            dedos.append(
                [
                    (769, 534 + i, z, 6),
                    (758 + i * 2, 535 - i * 0.18, z, 5.1),
                    (749 + i * 1.1, 534 - i * 0.54, z, 4.26),
                    (746 + i * 1.5, 532 - i * 0.45, z - 3, 3.8),
                ]
            )
    elif n == "Carregar":
        palma = [(754, 534, -94, 10), (740, 527, -88, 9.7), (735, 521, -86, 8)]
        polegar = [
            (739, 522, -86, 6),
            (736, 515, -82, 5.6),
            (731, 514, -78, 5.0),
            (726, 512, -69.4, 4.5),
        ]
        dedos = [
            [
                (742, 527, -77 + 8 * i, 5),
                (735, 527 + i * 0.3, -73 + 8 * i, 4.5),
                (723 + i * 0.85, 525.8 + i * 0.55, -70 + 8.5 * i, 4),
            ]
            for i in range(4)
        ]
    else:
        x = 367 if esquerda else 304
        sign = -1 if esquerda else 1
        palma = [
            (x - 2 * sign, 304, 73, 12.9),
            (x, 311, 84, 13.32),
            (x, 317, 97, 13.3),
            (x, 320, 105, 11.85),
        ]
        polegar = [
            (x + 7 * sign, 317, 93, 7.85),
            (x + 13 * sign, 321, 101, 6.8),
            (x + 19 * sign, 325, 109, 5.9),
            (x + 26.6 * sign, 326, 115, 5.12),
        ]
        dedos = []
        for i, (u, r) in enumerate([(12, 4.8), (0.4, 4.94), (-10.9, 4.56), (-21.1, 4.12)]):
            end = x + u * sign - (10 if esquerda else 0)
            base = x + (0.77 * u + 2.4) * sign
            dedos.append(
                [
                    (base, 319, 96, 6.65),
                    (base, 319.1 + i * 0.30, 108, 6.42),
                    (end + (3.4 if esquerda else 0.4), 323.55, 118, r + 0.71),
                    (end, [329.94, 330.34, 330.1, 328.44][i], [129, 134, 127, 117][i], r - 0.73),
                ]
            )
    if n == "Carregar" or (n == "Defender" and not esquerda):
        # Arco distal da palma. Cada cadeia parte do seu metacarpo.
        base = np.array([d[0] for d in dedos], float)
        base[:, 3] += 1.7
        palma.extend(base.tolist())
    return palma, polegar, dedos


def material():
    mat = bpy.data.materials.get("Pele · palma")
    if mat is None:
        mat = bpy.data.materials.new("Pele · palma")
        mat.use_nodes = True
        b = mat.node_tree.nodes.get("Principled BSDF")
        ao = mat.node_tree.nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.006
        ao.inputs["Color"].default_value = (0.97, 0.355, 0.153, 1)
        ao.samples = 10
        t = mat.node_tree
        pigmento = t.nodes.new("ShaderNodeVertexColor")
        pigmento.layer_name = "Tom da mão"
        t.links.new(pigmento.outputs["Color"], ao.inputs["Color"])
        geom = t.nodes.new("ShaderNodeNewGeometry")
        dot = t.nodes.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        t.links.new(geom.outputs["Incoming"], dot.inputs[0])
        t.links.new(geom.outputs["Normal"], dot.inputs[1])
        edge = t.nodes.new("ShaderNodeMath")
        edge.operation = "ABSOLUTE"
        t.links.new(dot.outputs["Value"], edge.inputs[0])
        # Contraste suave na lateral da pele e nas dobras dos dedos.
        val = t.nodes.new("ShaderNodeMapRange")
        val.inputs[1].default_value = 0.08
        val.inputs[2].default_value = 0.92
        val.inputs[3].default_value = 0.67
        val.inputs[4].default_value = 1.055
        t.links.new(edge.outputs[0], val.inputs[0])
        mul = t.nodes.new("ShaderNodeVectorMath")
        mul.operation = "SCALE"
        t.links.new(ao.outputs[0], mul.inputs[0])
        t.links.new(val.outputs[0], mul.inputs["Scale"])
        t.links.new(mul.outputs[0], b.inputs[0])
        b.inputs["Emission Color"].default_value = (0.92, 0.31, 0.12, 1)
        b.inputs["Emission Strength"].default_value = 0.083
        b.inputs["Roughness"].default_value = 0.75
        b.inputs["Subsurface Weight"].default_value = 0.16
        b.inputs["Subsurface Scale"].default_value = 0.020
    return mat
