"""Corretivo em volume para a extensão das mãos sobre o tampo em Janelas."""

import bpy
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes


def palma(sinal, mesa, pulso, criar, col, arm):
    # Coordenadas locais do notebook. Palma e falanges se unem no mesmo volume.
    origem = mesa.matrix_world.inverted() @ pulso
    offset = np.array([origem.x - 0.026 * sinal, origem.y, 0.038])
    ponto = np.array(origem) - offset
    passo = 0.003
    base = np.array([-0.166, -0.249, -0.02])
    grid = np.mgrid[-0.166:0.166:0.003, -0.249:0.106:0.003, -0.02:0.192:0.003].astype("f")
    x, y, z = grid
    x *= sinal
    ponto[0] *= sinal
    campo = np.full(x.shape, 10.0, "f")

    def volume(c, r):
        nonlocal campo
        a, b, h = c
        u, v, w = r
        dist = (np.sqrt(((x - a) / u) ** 2 + ((y - b) / v) ** 2 + ((z - h) / w) ** 2) - 1) * min(r)
        campo = np.minimum(campo, dist)

    def lig(a, b, r1, r2):
        for t in np.linspace(0, 1, 12):
            r = r1 + (r2 - r1) * t
            volume((1 - t) * np.array(a) + t * np.array(b), (r, r, r))

    lig(ponto + [0, 0.033, 0.048], (0, -0.045, 0.046), 0.048, 0.055)
    volume((0, -0.065, 0.04), (0.079, 0.082, 0.042))
    for u, alvo, compr, r in [
        (-0.052, -0.101, 0.202, 0.022),
        (-0.014, -0.041, 0.215, 0.022),
        (0.024, 0.015, 0.20, 0.021),
        (0.058, 0.067, 0.167, 0.018),
    ]:
        a = (u, -0.084, 0.039)
        b = ((u + alvo) * 0.5, -0.077 - compr * 0.31, 0.034)
        c = (alvo, -compr, r + 0.001)
        lig(a, b, r * 1.19, r)
        lig(b, c, r, r * 0.91)
    lig((-0.047, -0.032, 0.042), (-0.103, -0.073, 0.031), 0.034, 0.025)
    lig((-0.103, -0.073, 0.031), (-0.124, -0.108, 0.025), 0.025, 0.022)
    campo = np.maximum(campo, -z)
    v, f, _, _ = marching_cubes(
        gaussian_filter(campo, 1.2), 0, spacing=(passo,) * 3, gradient_direction="ascent"
    )
    v += base + offset
    me = bpy.data.meshes.new("Mão espalmada")
    me.from_pydata(v.tolist(), [], f.tolist())
    me.update()
    for poly in me.polygons:
        poly.use_smooth = True
    mat = bpy.data.materials.get("Pele · palma")
    if mat is None:
        mat = bpy.data.materials.new("Pele · palma")
        mat.use_nodes = True
        b = mat.node_tree.nodes.get("Principled BSDF")
        ao = mat.node_tree.nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.062
        ao.inputs["Color"].default_value = (0.96, 0.388, 0.18, 1)
        ao.samples = 10
        t = mat.node_tree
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
        val.inputs[3].default_value = 0.62
        val.inputs[4].default_value = 1.09
        t.links.new(edge.outputs[0], val.inputs[0])
        mul = t.nodes.new("ShaderNodeVectorMath")
        mul.operation = "SCALE"
        t.links.new(ao.outputs[0], mul.inputs[0])
        t.links.new(val.outputs[0], mul.inputs["Scale"])
        t.links.new(mul.outputs[0], b.inputs[0])
        b.inputs["Roughness"].default_value = 0.75
    me.materials.append(mat)
    o = criar("Apoio palmar", col, me)
    o.parent = mesa
    for i in (1, 80, 81, 82, 141):
        o.hide_render = o.hide_viewport = i != 81
        for p in ("hide_render", "hide_viewport"):
            o.keyframe_insert(data_path=p, frame=i)


def pegada(n, lado, pulso, linhas, s, arm, col, criar):
    from gestos import fichas

    (cx, cy), px, *_ = fichas[n]
    campo = np.full((100, 100, 100), 99.0, "f")
    passo = 0.8
    origem = np.array(pulso) - 40

    def esfera(c, r):
        p = (np.array(c) - origem) / passo
        f = tuple(slice(max(0, int(x - r / passo - 3)), min(100, int(x + r / passo + 4))) for x in p)
        x, y, z = np.ogrid[f]
        dist = passo * np.sqrt((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2) - r
        np.minimum(campo[f], dist, out=campo[f])

    for linha in linhas:
        for a, b in zip(linha, linha[1:]):
            for v in np.linspace(a, b, 16):
                esfera(v[:3], v[3])
    v, f, _, _ = marching_cubes(gaussian_filter(campo, 0.91), 0, gradient_direction="ascent")
    p = (v * passo + origem - [cx, cy, 0]) * [1, -1, 1] / px - [0, 0, 5]
    me = bpy.data.meshes.new("Pegada · " + n)
    ob = criar("Pegada · " + n + " · " + lado, col, me)
    ob.parent = arm
    ob.parent_type = "BONE"
    ob.parent_bone = "mixamorig:" + lado + "Hand"
    bpy.context.view_layer.update()
    t = np.array(ob.matrix_world.inverted() @ s.camera.matrix_world)
    me.from_pydata((p @ t[:3, :3].T + t[:3, 3]).tolist(), [], f.tolist())
    me.update()
    for f in me.polygons:
        f.use_smooth = True
    me.materials.append(bpy.data.materials["Pele · palma"])
    for i in [1, 100, 101, 120, 121, 140, 141]:
        ob.hide_render = ob.hide_viewport = i != s.frame_current
        for prop in ("hide_render", "hide_viewport"):
            ob.keyframe_insert(data_path=prop, frame=i)


def segurar(s, arm, col, criar):
    s.frame_set(101)
    a = [
        [(291, 518, 56, 10), (282, 509, 55, 11), (273, 502, 49, 9)],
        [(287, 504, 53, 7), (288, 494, 42, 6), (291, 488, 32, 4)],
    ]
    for k in range(4):
        x = 277 - 5.7 * k
        y = 493 + 5.9 * k
        a.append(
            [
                (x + 5, y + 4, 54, 5.3),
                (x - 3, y - 2, 62, 3.75),
                (x - 9, y - 6, 56, 3.6),
                (x - 7, y - 6, 47, 3.7),
            ]
        )
    pegada("Defender", "Left", (279, 502, 52), a, s, arm, col, criar)
    a = [[(274, 484, -73, 11), (269, 482, -75, 10), (264, 487, -73, 8)]]
    for k in range(4):
        x = 268 - k * 5.5
        y = 469 + k * 5.9
        a.append(
            [(x + 7, y + 10, -72, 4.7), (x, y, -68, 4), (x - 1, y, -59, 3.85), (x + 5, y + 6, -54, 4.0)]
        )
    pegada("Defender", "Right", (260, 478, -69), a, s, arm, col, criar)
    s.frame_set(121)
    a = [
        [(776, 543, 81, 11), (766, 544, 82, 11), (748, 543, 80, 10)],
        [(762, 536, 85, 6.5), (757, 529, 83, 5.2), (744, 527, 79, 4.6)],
    ]
    for k in range(4):
        a.append(
            [
                (755, 542 + k * 1.3, 79 - k * 6, 4.9),
                (744, 544 + k * 0.6, 82 - k * 6, 4.5),
                (730 + k * 2, 541 + k, 79 - k * 6, 4.0),
            ]
        )
    pegada("Carregar", "Left", (760, 535, 80), a, s, arm, col, criar)
    a = [
        [(755, 536, -92, 10), (738, 530, -96, 10), (727, 521, -93, 9)],
        [(731, 521, -93, 6), (723, 516, -88, 5), (718, 515, -83, 4)],
    ]
    pegada("Carregar", "Right", (737, 527, -92), a, s, arm, col, criar)
    s.frame_set(141)
    a = [
        [(874, 238, 66, 12), (868, 250, 69, 12), (863, 258, 65, 8)],
        [(865, 248, 73, 7), (857, 253, 73, 6), (851, 259, 67, 5)],
    ]
    for k in range(4):
        x = 881 - 7.2 * k
        y = 252 + 2.3 * k
        a.append(
            [(x, y, 66, 5.8), (x - 1, y + 8, 70, 3.85), (x - 3, y + 13, 55, 3.9), (x - 5, y + 9, 48, 4.0)]
        )
    pegada("Apoio", "Left", (866, 254, 65), a, s, arm, col, criar)
    a = [
        [(807, 213, 73, 11), (821, 217, 77, 12), (829, 221, 76, 8)],
        [(821, 211, 75, 6), (832, 210, 72, 5), (840, 215, 66, 4.3)],
    ]
    for k in range(4):
        x = 829 - 4.8 * k
        y = 214 + 5.6 * k
        a.append(
            [
                (x, y, 78, 5.2),
                (x + 11, y + 6, 84, 3.75),
                (x + 17, y + 11, 77, 3.85),
                (x + 19, y + 14, 68, 3.85),
            ]
        )
    pegada("Apoio", "Right", (825, 222, 75), a, s, arm, col, criar)
    s.frame_set(1)
