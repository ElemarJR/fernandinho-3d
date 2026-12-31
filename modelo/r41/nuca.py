"""Ajustes do volume occipital, fechamento da nuca e direção dos fios."""

import bpy
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter

from calibrar import raiz, recortes


def faixa(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def projeção(s, o):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    t = np.array(s.camera.matrix_world.inverted() @ e.matrix_world)
    a = np.empty((len(e.data.vertices), 3), "f")
    e.data.vertices.foreach_get("co", a.ravel())
    return (a @ t[:3, :3].T + t[:3, 3]) * [1, -1, 1] * 390 / s.camera.data.ortho_scale + [
        195,
        195,
        1950 / s.camera.data.ortho_scale,
    ]


def aplicar(s):
    s.frame_set(61)
    o = s.objects["Coroa, costeletas e nuca"]
    u, v = np.meshgrid(np.arange(441), np.arange(165))
    d = np.minimum(u, 440 - u)
    p = projeção(s, o).reshape(165, 441, 3)
    x, y, z = p.transpose(2, 0, 1)
    # Arredonda o contorno, estreita as têmporas atrás das orelhas.
    peso = faixa((v - 109) / 52) * faixa((101 - d) / 24)
    linha = np.interp(
        d, [0, 16, 32, 45, 55, 66, 75, 87, 101], [151, 150, 149, 147, 145, 141, 135, 122, 105]
    )
    dz = (y[160] - linha + 1.6) * peso * 0.47
    encoste = faixa((v - 149) / 14) * faixa((85 - d) / 18)
    lateral = faixa((d - 40) / 38) * faixa((113 - d) / 20) * faixa((y - 65) / 58)
    q = np.array([r.co[:] for r in o.data.vertices]).reshape(165, 441, 3)
    f = np.sign(q[:, :, 0])
    dx = -f * (lateral * 3.6 - 5.25 * np.exp(-(((d - 74) / 11) ** 2) - ((v - 149) / 19) ** 2))
    dy = -9 * encoste - 0.8 * faixa((v - 124) / 28) * faixa((96 - d) / 24)
    delta = np.stack([dx, dy, dz], axis=-1) / 453
    delta = gaussian_filter(delta, (1, 2, 0))
    delta = (delta + gaussian_filter(q, (2.3, 3.5, 0)) - q) * faixa((119 - d) / 24)[:, :, None]
    delta[:, 0] = delta[:, -1] = (delta[:, 0] + delta[:, -1]) / 2
    k = o.shape_key_add(name="Nuca · encaixe Fight", from_mix=False)
    k.data.foreach_set("co", (q + delta).astype("f").ravel())
    k.value = 1.0
    o.data.update()
    bpy.context.view_layer.update()
    p = projeção(s, o)
    x, y, z = p.T
    img = cv2.imread(str(raiz.parent / "fight" / "ficha.png"))[:, :, ::-1]
    refx, refy = recortes["Costas"]
    # Amostragem de pigmento apenas no cabelo. Limita as bordas à cor dos fios.
    coords = (p[:, :2] + [refx - 195, refy - 195]) * img.shape[1] / 1170
    cor = (
        cv2.remap(img, coords.reshape(165, 441, 2).astype("f"), None, cv2.INTER_CUBIC)
        .reshape(-1, 3)
        .astype(float)
    )
    fundo = faixa((cor[:, 0] - cor[:, 2] - 13) / 31) * faixa((205 - cor[:, 1]) / 60)
    mascara = (
        faixa((z - 13) / 27)
        * faixa((108 - d.ravel()) / 23)
        * faixa((156 - y) / 7)
        * faixa((141 + 35 * faixa((50 - np.abs(x - 195)) / 27) - y) / 21)
    )
    cor *= 1.08
    fundo *= 1 - faixa((cor[:, 0] - 156) / 40) * faixa((y - 70) / 30)
    for c in o.data.color_attributes:
        a = np.empty((len(x), 4), "f")
        c.data.foreach_get("color_srgb", a.ravel())
        a[:, :3] += ((cor / 255) - a[:, :3]) * (0.91 * fundo * mascara)[:, None]
        c.data.foreach_set("color_srgb", a.ravel())
    s.frame_set(41)
    px, py, pz = projeção(s, o).T
    faixa_nuca = (
        faixa((px - 207) / 15)
        * faixa((py - 84) / 26)
        * faixa((pz + 4) / 34)
        * faixa((d.ravel() - 41) / 32)
    )
    onda = (
        1
        + 0.078 * np.sin(0.57 * px + 0.34 * py + np.sin(px * 0.16))
        + 0.03 * np.sin(1.57 * px + py * 0.96)
    )
    pigmento = (
        np.array([80, 43, 24])[None, :] * onda[:, None] * (1 + 0.42 * faixa((146 - py) / 47))[:, None]
    )
    for c in o.data.color_attributes:
        a = np.empty((len(x), 4), "f")
        c.data.foreach_get("color_srgb", a.ravel())
        a[:, :3] += (pigmento / 255 - a[:, :3]) * (faixa_nuca * 0.86)[:, None]
        c.data.foreach_set("color_srgb", a.ravel())
    # Costeleta e continuação do arco temporal
    for fr, canal in [(21, "Sorriso lateral"), (41, "Sorriso amplo")]:
        s.frame_set(fr)
        xx, yy, zz = projeção(s, o).T
        alvo = 215 if fr == 21 else 193
        peso = np.exp(-(((xx - alvo) / 20) ** 2) - ((yy - 62) / 29) ** 2) * faixa((zz - 9) / 18)
        c = o.data.color_attributes[canal]
        a = np.empty((len(x), 4), "f")
        c.data.foreach_get("color_srgb", a.ravel())
        a[:, :3] += (np.array([117, 69, 41]) / 255 - a[:, :3]) * (peso * 0.74)[:, None]
        c.data.foreach_set("color_srgb", a.ravel())
    s.frame_set(1)


def base_cranio(s, suporte, corpo, criar):
    # Fecha o volume abaixo da linha de corte, entre o pescoço e o osso occipital.
    import math

    s.frame_set(61)
    cam = s.camera
    t = np.array(suporte.matrix_world.inverted() @ cam.matrix_world)
    v = []
    faces = []
    for j in range(25):
        a = j / 24
        raio = np.interp(a, [0, 0.28, 0.50, 0.75, 1], [24, 24, 23, 21, 18])
        for i in range(64):
            b = math.tau * i / 64
            x = 195 + raio * math.cos(b)
            y = 128 + 36 * a
            z = 12 + np.interp(a, [0, 0.4, 0.71, 1], [19, 18, 15, 6]) * math.sin(b)
            v.append([x, y, z])
            if j:
                indice = j * 64 + i
                h = j * 64 + (i + 1) % 64
                faces.append((indice - 64, h - 64, h, indice))
    pts = (np.array(v) - [195, 195, 0]) * [1, -1, 1] * (cam.data.ortho_scale / 390) - [0, 0, 5]
    me = bpy.data.meshes.new("Base occipital")
    me.from_pydata((pts @ t[:3, :3].T + t[:3, 3]).tolist(), [], faces)
    me.update()
    for f in me.polygons:
        f.use_smooth = True
    ob = criar("Base occipital", corpo, me)
    ob.parent = suporte
    # O volume posterior acompanha a flexão cervical nos gestos.
    for i in range(8):
        ob.scale = (1.0, 1.0, 1.0) if i == 3 else (0.76, 0.74, 0.78)
        ob.location = (0, 0, 0) if i == 3 else (0.0, 0.0, -0.021)
        ob.keyframe_insert(data_path="scale", frame=1 + 20 * i)
        ob.keyframe_insert(data_path="location", frame=1 + 20 * i)
    m = bpy.data.materials.new("Nuca · transição")
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs[0].default_value = (0.57, 0.213, 0.103, 1)
    bs.inputs["Roughness"].default_value = 0.92
    me.materials.append(m)
    s.frame_set(1)
