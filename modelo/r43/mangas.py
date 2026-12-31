"""Mangas de repouso com retorno de tecido e faixa de acabamento."""

import bpy
import numpy as np


def instalar(s, arm, criar, grupo):
    s.frame_set(1)
    # A camisa inclui as mangas originais. Conserva o tronco e as cavas.
    from nuca import projeção

    camisa = s.objects["camisa"]
    # Preserva a costura original no ombro e recolhe a manga por baixo
    # do acabamento, no espaço da pose avaliada.
    desligados = []
    for mod in camisa.modifiers:
        if mod.show_viewport and mod.type in ("WELD", "SMOOTH"):
            mod.show_viewport = False
            desligados.append(mod)
    bpy.context.view_layer.update()
    p = projeção(s, camisa)
    for mod in desligados:
        mod.show_viewport = True
    k = camisa.data.shape_keys.key_blocks["Cavas e barra"]
    base = np.array([v.co[:] for v in k.data])
    x, y, z = p.T
    sinal = np.sign(x - 195)
    u = np.abs(x - 195) - 48.45
    axial = 0.451 * u + 0.892 * (y - 209)
    radial = 0.892 * u - 0.451 * (y - 209)
    t = np.clip((axial + 6.1) / 10, 0, 1)
    t = t * t * (3 - 2 * t) * np.clip((u + 17) / 4, 0, 1) * np.clip((36 - y + 209) / 16, 0, 1)
    # A extremidade volta para dentro da bainha, com transição até o bíceps.
    r = -0.13 * t * radial
    d = -np.maximum(axial + 2, 0) * t
    delta = np.stack(
        [sinal * (0.451 * d + 0.892 * r), -0.892 * d + 0.451 * r, -t * (z + 7.2) * 0.20], axis=1
    )
    mat = np.array(camisa.matrix_world.inverted() @ s.camera.matrix_world)
    base += delta @ mat[:3, :3].T * s.camera.data.ortho_scale / 390
    k.data.foreach_set("co", base.astype("f").ravel())
    camisa.data.update()

    # Distância axial, raio do tecido e tom local. A última volta entra
    # no braço sob o acabamento, fechando a borda interna da manga.
    secoes = [
        (-35, 3, 0.73),
        (-33, 7, 0.84),
        (-30, 10.8, 0.93),
        (-26, 13.45, 0.98),
        (-21, 15.30, 1),
        (-16, 16.24, 1),
        (-12, 16.15, 0.97),
        (-9, 16.02, 0.97),
        (-7, 15.91, 1),
        (-6, 15.55, 0.85),
        (-5.6, 15.46, 0.75),
        (-5.3, 15.95, 0.94),
        (-4.9, 16.15, 1),
        (-1.4, 16.13, 0.97),
        (-0.5, 15.96, 0.87),
        (0, 15.53, 0.72),
        (0.12, 14.9, 0.5),
        (-0.21, 14.25, 0.36),
        (-0.9, 13.48, 0.33),
        (-2, 10.1, 0.32),
        (-3, 5, 0.24),
    ]
    qtd = 64
    a = np.arange(qtd) * 2 * np.pi / qtd
    rot = np.array(arm.matrix_world.inverted() @ s.camera.matrix_world)
    for lado, sinal in (("Left", 1), ("Right", -1)):
        pontos = []
        tons = []
        faces = []
        for j, (d, r, cor) in enumerate(secoes):
            prega = np.sin(a * 3.0 + 0.23 * d) * np.exp(-(((d + 13) / 6.6) ** 2))
            u = (r + 0.4 * prega) * np.cos(a)
            v = (r * 0.995 + 0.27 * prega) * np.sin(a)
            ajuste = np.clip((-d - 5) / 10, 0, 1)
            u *= 1 - 0.43 * ajuste
            v *= 1 - 0.42 * ajuste
            x = 245.1 + 0.451 * d + 0.892 * u
            y = 212.3 + 0.892 * d - 0.451 * u
            z = -9.6 + v
            pontos.extend(np.stack((sinal * (x - 195), 195 - y, z), axis=1))
            tons.extend((0.26 + 0.74 * cor) * (0.82 + 0.15 * np.sin(a) ** 2 + 0.043 * prega))
            if j:
                for i in range(qtd):
                    k = (j - 1) * qtd
                    h = (i + 1) % qtd
                    faces.append((k + i, k + h, k + qtd + h, k + qtd + i))
        faces.extend([tuple(reversed(range(qtd))), tuple(range(len(pontos) - qtd, len(pontos)))])
        if sinal < 0:
            faces = [face[::-1] for face in faces]
        v = np.asarray(pontos) * s.camera.data.ortho_scale / 390 - [0, 0, 5]
        nome = "mixamorig:" + lado + "Arm"
        bone = arm.pose.bones[nome]
        inv = np.array(bone.bone.matrix_local @ bone.matrix.inverted()) @ rot
        local = v @ inv[:3, :3].T + inv[:3, 3]
        me = bpy.data.meshes.new("Manga · " + lado)
        me.from_pydata(local.tolist(), [], faces)
        me.update()
        for p in me.polygons:
            p.use_smooth = True
        attr = me.color_attributes.new("Modelado", "BYTE_COLOR", "POINT")
        attr.data.foreach_set("color", np.c_[tons, tons, tons, np.ones(len(v))].astype("f").ravel())
        me.materials.append(bpy.data.materials["Polo · mangas"])
        obj = criar(me.name, grupo, me)
        obj.parent = arm
        obj.vertex_groups.new(name=nome).add(list(range(len(v))), 1, "REPLACE")
        obj.modifiers.new("Ombro", "ARMATURE").object = arm
        mod = obj.modifiers.new("Bainha", "SUBSURF")
        mod.levels = mod.render_levels = 1
        for f in (1, 80, 81, 141):
            obj.hide_render = obj.hide_viewport = f >= 81
            for prop in ("hide_render", "hide_viewport"):
                obj.keyframe_insert(data_path=prop, frame=f)
    s.frame_set(1)
