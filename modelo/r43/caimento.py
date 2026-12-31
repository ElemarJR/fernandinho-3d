"""Ajustes da barra da polo e do quadril nas poses com flexão de tronco."""

import bpy
import numpy as np
from mathutils import Vector

from gestos import fichas


def transicao(t):
    q = np.clip(t, 0, 1)
    return q * q * (3 - 2 * q)


def instalar(s, arm, criar, grupo):
    lat = bpy.data.lattices.new("Bainha da polo")
    lat.points_u, lat.points_v, lat.points_w = 40, 40, 3
    guia = criar("Cintura · ações", grupo, lat)
    guia.rotation_mode = "QUATERNION"
    guia.hide_render = True
    guia.hide_set(True)
    guia.shape_key_add(name="Base")
    p = np.array([v.co_deform[:] for v in lat.points])
    for i, (n, ((cx, cy), px, *_)) in enumerate(fichas.items()):
        fr = 81 + 20 * i
        s.frame_set(fr)
        m = s.camera.matrix_world
        u, v = [(357, 233), (356, 612), (849, 602), (822, 215)][i]
        guia.location = m @ Vector(((u - cx) / px, (cy - v) / px, -5))
        guia.rotation_quaternion = m.to_quaternion()
        guia.scale = (4 / px, 4 / px, 105 / px)
        for prop in ("rotation_quaternion", "scale", "location"):
            guia.keyframe_insert(data_path=prop, frame=fr)
        x = u + p[:, 0] * 4
        y = v - p[:, 1] * 4
        z = 105 * p[:, 2]
        dx, dy, dz = np.zeros((3, len(x)))
        if n == "Janelas":
            # A camisa acompanha a inclinação do quadril. O centro da barra
            # fica acima da entreperna e adiante do cós ao agachar.
            w = transicao((y - 191) / 84)
            dy -= w * (16 + 0.16 * (360 - x))
            dz += w * (52 - 0.34 * z)
            dx -= w * 4
        elif n == "Defender":
            w = transicao((y - 572) / 82)
            dx += w * (2 + (x - 346) * 0.082)
            dy += w * np.clip((x - 335) * 0.12, -3, 6)
            dz += w * (18 + 0.38 * z)
            dy -= w * (
                3 * np.exp(-(((x - 361) / 19) ** 2))
                + 4.4 * np.exp(-(((x - 336) / 13) ** 2))
                + 6.3 * np.exp(-(((x - 375) / 11) ** 2))
            )
            dx -= w * 5.8 * transicao((x - 356) / 30)
        elif n == "Carregar":
            w = transicao((y - 566) / 69)
            dz += w * 14
            dy -= w * 0.052 * (x - 834)
            dx -= w * 4.3 * transicao((836 - x) / 40)
        else:
            dz += 8 * transicao((y - 201) / 43)
        key = guia.shape_key_add(name=n, from_mix=False)
        key.data.foreach_set("co", (p + np.stack([dx / 4, -dy / 4, dz / 105], 1)).astype("f").ravel())
        for t in (fr - 20, fr, fr + 20):
            key.value = float(t == fr)
            key.keyframe_insert(data_path="value", frame=t)
    ob = s.objects["camisa"]
    mod = ob.modifiers.new("Comprimento da polo", "LATTICE")
    mod.object = guia
    for f in (1, 80, 81, 141):
        mod.show_render = mod.show_viewport = f >= 81
        for prop in ("show_viewport", "show_render"):
            mod.keyframe_insert(data_path=prop, frame=f)
    s.frame_set(1)


def suave(a, b, k):
    return np.minimum(a, b) - np.maximum(k - abs(a - b), 0) ** 2 / (4 * k)


def sarja(n, medidas):
    from scipy.ndimage import gaussian_filter, map_coordinates
    from skimage.measure import marching_cubes

    from contornos import curvas

    x, y, z, rx, ry, rz, ang = medidas
    pernas = np.vstack(curvas[n][:2])
    passo = 1.39
    origem = np.minimum(pernas[:, :3].min(0) - 42, [x - rx - 8, y - ry - 8, z - rz - 8])
    alto = np.maximum(pernas[:, :3].max(0) + 42, [x + rx + 8, y + ry + 8, z + rz + 8])
    tam = tuple(np.ceil((alto - origem) / passo).astype(int))
    xx, yy, zz = [
        a.astype("f") * passo + o - c
        for a, o, c in zip(np.ogrid[tuple(slice(k) for k in tam)], origem, [x, y, z])
    ]
    u = xx * np.cos(ang) + yy * np.sin(ang)
    v = yy * np.cos(ang) - xx * np.sin(ang)
    pelvis = ry * ((abs(u / rx) ** 2.25 + abs(v / ry) ** 2.25 + abs(zz / rz) ** 2.25) ** (1 / 2.25) - 1)
    campos = [pelvis]
    eixos = []
    for pontos in curvas[n][:2]:
        p = np.array(pontos, float)
        eixos.append(p)
        d = np.full(tam, 100.0, "f")
        for a, b in zip(p, p[1:]):
            vetor = b[:3] - a[:3]
            w = [t + (c - r) for t, c, r in zip([xx, yy, zz], [x, y, z], a)]
            f = np.clip(sum(t * componente for t, componente in zip(w, vetor)) / (vetor @ vetor), 0, 1)
            dist = (
                np.sqrt(sum((t - componente * f) ** 2 for t, componente in zip(w, vetor)))
                - a[3]
                - f * (b[3] - a[3])
            )
            d = suave(d, dist, 4.8)
        normal = p[-1, :3] - p[-2, :3]
        normal /= np.linalg.norm(normal)
        s = sum(t * (a + (c - r)) for t, a, c, r in zip(normal, [xx, yy, zz], [x, y, z], p[-1]))
        d -= (
            1.9 * np.exp(-(((s + 3) / 2.6) ** 2))
            - 1.6 * np.exp(-(((s + 6.4) / 1.5) ** 2))
            + 0.7 * np.exp(-(((s + 11 + np.sin(xx * 0.11) * 2) / 2.7) ** 2))
        )
        d = -suave(-d, -s, 2.55)
        campos.append(d)
    campo = suave(pelvis, suave(*campos[1:], 10), 14)
    campo = gaussian_filter(campo, 0.71)
    v, f, _, _ = marching_cubes(campo, 0, allow_degenerate=False)
    # Distâncias locais para a transição de pesos na virilha.
    pontos = v * passo + origem
    d = np.stack([map_coordinates(c, v.T, order=1) for c in campos], 1)
    w = np.exp(-d / 6)
    w /= np.sum(w, axis=1, keepdims=True)
    partes = [w[:, 0]]
    for j, p in enumerate(eixos):
        joelho = p[-2, :3]
        fim = p[-1, :3]
        u = (pontos - joelho) @ (fim - joelho) / np.linalg.norm(fim - joelho)
        a = transicao((u + 18) / 34)
        partes.extend([w[:, j + 1] * (1 - a), w[:, j + 1] * a])
    pesos = np.stack(partes, 1)
    normais = np.stack([map_coordinates(t, v.T, order=1) for t in np.gradient(campo)], 1)
    from sarja import acabamento

    luz = 0.77 + 0.24 * np.clip(normais[:, 2], 0, 1)
    pontos, luz = acabamento(n, pontos, normais, pesos, eixos, luz)
    assert len(pontos) - len(f) // 2 == 2, (n, len(pontos), len(f))
    return pontos, f, pesos, luz


def quadril(s, arm, criar, grupo):
    from sarja import pe

    for i, n in enumerate(["Repouso", *fichas], start=-1):
        fr = 1 if i < 0 else 81 + i * 20
        s.frame_set(fr)
        (cx, cy), px, *_ = fichas.get(n, ((195, 195), 390 / s.camera.data.ortho_scale))
        medidas = [
            (354, 254, -50, 46, 25, 46, 0.065),
            (344, 652, -12, 34, 21, 31, 0.21),
            (831, 636, -9, 32, 21, 30, 0.27),
            (824, 252, -8, 34, 24, 33, 0.04),
        ][i]
        pontos, f, pesos, luz = pe() if i < 0 else sarja(n, medidas)
        m = np.array(arm.matrix_world.inverted() @ s.camera.matrix_world)
        v = ((pontos - [cx, cy, 0]) * [1, -1, 1] / px - [0, 0, 5]) @ m[:3, :3].T + m[:3, 3]
        nomes = ["mixamorig:" + t for t in ["Hips", "LeftUpLeg", "LeftLeg", "RightUpLeg", "RightLeg"]]
        ossos = [arm.pose.bones[t] for t in nomes]
        matrizes = [np.array(b.matrix @ b.bone.matrix_local.inverted()) for b in ossos]
        pesos = np.round(pesos * 80) / 80
        pesos /= pesos.sum(1, keepdims=True)
        inv = np.linalg.inv(np.einsum("ij,jkl->ikl", pesos, matrizes))
        local = np.einsum("ijk,ik->ij", inv[:, :3, :3], v) + inv[:, :3, 3]
        me = bpy.data.meshes.new("Sarja · " + n)
        me.from_pydata(local.tolist(), [], f.tolist())
        me.update()
        for poly in me.polygons:
            poly.use_smooth = True
        o = criar(me.name, grupo, me)
        o.parent = arm
        for j, nome in enumerate(nomes):
            g = o.vertex_groups.new(name=nome)
            for peso in np.unique(pesos[:, j]):
                if peso > 0:
                    g.add(np.flatnonzero(pesos[:, j] == peso).tolist(), float(peso), "REPLACE")
        o.modifiers.new("Articulação", "ARMATURE").object = arm
        if i < 0:
            # A postura em três quartos inclina o peso para a perna de apoio.
            s.frame_set(21)
            u = s.camera.data.ortho_scale / 390
            dir = np.array(arm.matrix_world.inverted() @ s.camera.matrix_world)[:3, 0]
            desloc = transicao((pontos[:, 1] - 264) / 44) * 5.18
            desloc += 1.12 * transicao((pontos[:, 1] - 320) / 18)
            o.shape_key_add(name="Base")
            inclina = o.shape_key_add(name="Apoio em três quartos", from_mix=False)
            dados = local + np.einsum("ijk,k->ij", inv[:, :3, :3], dir) * (u * desloc[:, None])
            inclina.data.foreach_set("co", dados.astype("f").ravel())
            for quadro in (1, 21, 41):
                inclina.value = float(quadro == 21)
                inclina.keyframe_insert(data_path="value", frame=quadro)
        attr = me.color_attributes.new(name="Modelado", type="BYTE_COLOR", domain="POINT")
        attr.data.foreach_set("color", np.c_[luz, luz, luz, np.ones(len(v))].astype("f").ravel())
        me.materials.append(bpy.data.materials["Sarja · movimento"])
        for t in (1, 80, 81, 100, 101, 120, 121, 140, 141):
            o.hide_render = o.hide_viewport = not (t < 81 if i < 0 else fr <= t < fr + 20)
            for prop in ("hide_render", "hide_viewport"):
                o.keyframe_insert(data_path=prop, frame=t)
    s.frame_set(1)
