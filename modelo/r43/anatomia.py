"""Controle de contorno da boca, mandíbula e expressão nas poses Fight."""

import bpy
import numpy as np
from mathutils import Vector

from calibrar import recortes


def instalar(s, cab, criar, grupo):
    lat = bpy.data.lattices.new("Expressão e contorno mandibular")
    lat.points_u = 64
    lat.points_v = 64
    lat.points_w = 2
    guia = criar("Mímica · R43", grupo, lat)
    guia.hide_set(True)
    guia.hide_render = True
    guia.rotation_mode = "QUATERNION"
    guia.shape_key_add(name="Base")
    pts = np.array([p.co_deform[:] for p in lat.points])
    for i, n in enumerate(recortes):
        f = i * 20 + 1
        s.frame_set(f)
        m = s.camera.matrix_world
        passo = 2.4
        cx, cy = {
            "Janelas": (206, 124),
            "Defender": (250, 107),
            "Carregar": (264, 97),
            "Apoio": (182, 94),
        }.get(n, (195, 98))
        escala = s.camera.data.ortho_scale / 390
        guia.location = m @ Vector(((cx - 195) * escala, (195 - cy) * escala, -5))
        guia.rotation_quaternion = m.to_quaternion()
        guia.scale = (passo * escala, passo * escala, 2)
        for prop in ["location", "rotation_quaternion", "scale"]:
            guia.keyframe_insert(data_path=prop, frame=f)
        x, y = cx + passo * pts[:, 0], cy - passo * pts[:, 1]

        def g(a, b, w, h):
            return np.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2)

        dx, dy, dz = np.zeros((3, len(x)))
        if n == "Perfil":
            # Leva a comissura para dentro e levanta o lábio sobre os molares.
            dx -= 4.0 * g(164, 129, 8, 8)
            dy -= 3.8 * g(161, 133, 8, 5.5) + 1.8 * g(153, 138, 6, 5)
            dy += 1.6 * g(160, 122, 8, 5)
            dz += 3.1 * g(167, 128, 11, 10)
            dx -= 2 * g(141, 153, 6, 8)
            dy -= 1.6 * g(162, 161, 11, 8)
            dx -= 3.35 * g(192, 104, 10, 9)
            dy -= 3.65 * g(223, 148, 18, 13)
            dx += 1.4 * g(200, 100, 8, 10)
        elif n in ("Tres", "Apoio"):
            if n == "Apoio":
                x = x + 14
                y = y + 24
            dx += 1.8 * g(150, 146, 9, 10) - 1.85 * g(156, 155, 8, 9) + 2 * g(181, 155, 13, 9)
            dy -= 2.6 * g(178, 159, 8, 7) + 1.5 * g(167, 138, 20, 9)
            dy += 1.6 * g(159, 162, 9, 7) - 2.1 * g(153, 158, 6, 7) + 1.55 * g(173, 159, 11, 8)
            dz += 3 * g(164, 149, 17, 12)
            dx += 1.7 * g(190, 131, 10, 7)
            dy += 2.1 * g(168, 139, 13, 6) - 0.85 * g(193, 126, 8, 7) - 1.9 * g(179, 91, 12, 5)
            dy += 1.3 * g(161, 95, 8, 6) - 2.1 * g(200, 87, 9, 6)
            dx -= 1.6 * g(147, 145, 9, 17)
            dy += 2.45 * g(180, 52, 21, 14) - 1.8 * g(157, 156, 9, 7)
            dy += 4.5 * g(183, 57, 28, 18) - 3.4 * g(175, 18, 28, 17)
        elif n == "Frente":
            dy += 2.6 * g(193, 141, 20, 4.8) - 1.6 * g(193, 135, 22, 4)
            dy += 1.5 * g(181, 135, 7, 6) + 1.5 * g(206, 135, 7, 6) - 0.98 * g(194, 139, 9, 7)
            dx += (x - 194) * 0.113 * g(195, 128, 38, 11)
        elif n == "Carregar":
            # Contorno do nariz, lábios e mento no esforço
            linha = np.interp(
                y,
                [66, 74, 80, 87, 94, 99, 104, 110, 115, 119, 124, 130, 135, 141, 150, 159],
                [0, 6, 9, 5, 0, 0, 4, 1, -2, 4, 7, 10, 6, -3, -4, 0],
            )
            dx += linha * np.exp(-(((x - 189) / 26) ** 2))
            dx += (
                -2.7 * g(198, 86, 10, 5)
                + 6.6 * g(196, 98, 10, 4)
                + 9 * g(189, 115, 13, 3)
                - 2 * g(198, 106, 9, 3)
                + 4.2 * g(186, 127, 12, 3.7)
                - 1.9 * g(194, 142, 11, 5)
            )
            dx += (
                9 * g(196, 76, 14, 5)
                + 3 * g(195, 100, 10, 3)
                + 2 * g(191, 137, 7, 2.8)
                - 1 * g(196, 145, 13, 4)
                + 3 * g(193, 115, 10, 2.4)
            )
            dx += 16.5 * g(189, 72.2, 15, 4.0) + 3.0 * g(192, 74.7, 12, 3)
            dx += 2.8 * g(193, 141, 13, 2.85) - 1.35 * g(186, 134, 10, 3.1) - 2.1 * g(194, 146, 13, 4)
            dy += 2.7 * g(206, 119, 12, 6) - 1.9 * g(211, 106, 16, 6)
            dy -= 2.6 * g(206, 142, 14, 6)
        elif n == "Defender":
            dy -= 2.9 * g(208, 139, 17, 6)
            dx -= 3.2 * g(216, 131, 11, 10)
        elif n == "Costas":
            dx += (x - 195) * 0.078 * g(195, 109, 79, 25)
            dy -= 3.2 * g(190, 153, 11, 6)
            dy += 1.65 * g(199, 150, 14, 10) - 3.8 * g(180, 148, 12, 9)
        nova = pts.copy()
        nova += np.stack([dx / passo, -dy / passo, dz * escala / 2], 1)
        key = guia.shape_key_add(name=n, from_mix=False)
        key.data.foreach_set("co", nova.astype("f").ravel())
        for pos in (f - 20, f, f + 20):
            if 1 <= pos <= 141:
                key.value = float(pos == f)
                key.keyframe_insert(data_path="value", frame=pos)
    for o in cab.children:
        if o.type == "MESH":
            mod = o.modifiers.new("Ajustes de anatomia", "LATTICE")
            mod.object = guia
    s.frame_set(1)


def mangas(s):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components

    ob = s.objects["camisa"]
    me = ob.data
    arestas = np.array([e.vertices[:] for e in me.edges])
    faces = coo_matrix((np.ones(len(arestas)), arestas.T), shape=(len(me.vertices),) * 2)
    k, idx = connected_components(faces, directed=False)
    pts = np.array([v.co[:] for v in me.vertices])
    grupo = ob.vertex_groups.new(name="Tronco e ombros")
    for parte in range(k):
        p = pts[idx == parte]
        if np.min(np.abs(p[:, 0])) > 0.155 and p[:, 2].min() > 0.79 and p[:, 2].min() < 1.03:
            continue
        grupo.add(np.flatnonzero(idx == parte).tolist(), 1.0, "REPLACE")
    mod = ob.modifiers.new("Cavas · poses", "MASK")
    mod.vertex_group = grupo.name
    ob.modifiers.move(len(ob.modifiers) - 1, 0)
    for fr in (1, 80, 81, 141):
        mod.show_render = mod.show_viewport = fr >= 81
        for prop in ("show_render", "show_viewport"):
            mod.keyframe_insert(data_path=prop, frame=fr)
    s.frame_set(1)
