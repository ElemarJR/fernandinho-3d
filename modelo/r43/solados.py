"""Tênis de couro compartilhados pelo par, com apoio calculado pelo solado."""

import bpy
import numpy as np
from mathutils import Matrix
from scipy.interpolate import PchipInterpolator

from calibrar import recortes

# Meio da base, chão, azimute, inclinação do pé, elevação da vista, profundidade e escala.
apoios = [
    [(116, 381, -17, 0, 8, -5, 1), (188, 381, 17, 0, 8, -5, 1)],
    [(409, 375, -47, 0, 5, -16, 0.99), (469, 379, -13, 0, 7, 13, 1)],
    [(708, 380, -76, 0, 4, -30, 1.025), (708, 380, -76, 0, 4, 30, 1.025)],
    [(1051, 378, 165, 0, 3, 5, 1), (978, 378, -165, 0, 3, 5, 1)],
    [(297, 324, -29, 10, 9, -61, 1.05), (423, 337, 33, 14, 6, -38, 1.05)],
    [(268, 747, -60, 0, 3, -31, 1), (452, 742, -143, 0, 3, 27, 1)],
    [(767, 748, -54, -24, 8, -34, 0.99), (894, 751, -23, 43, 4, 18, 0.98)],
    [(796, 349, -54, 0, 4, -31, 0.98), (846, 357, -21, 0, 5, 29, 1)],
]


def modelo():
    # O comprimento vai do calcanhar (-35) à biqueira (+35).
    perfil = np.array(
        [
            (-35, 0.315, 6.5),
            (-34.5, 5, 19),
            (-33, 10, 25),
            (-29, 14.5, 30),
            (-23, 16.1, 32),
            (-16, 16.3, 33.8),
            (-9, 16.2, 33.6),
            (-2, 16.74, 30),
            (6, 17.4, 26.4),
            (13, 18.1, 22.6),
            (18, 18.18, 19.7),
            (24, 17.48, 17.45),
            (29, 14.9, 16.6),
            (32, 11.6, 14.3),
            (34, 7.45, 12.1),
            (34.7, 4.2, 10.7),
            (35, 0.315, 6.6),
        ]
    )
    largura, altura = [PchipInterpolator(perfil[:, 0], v) for v in perfil.T[1:]]
    malha = bpy.data.meshes.new("Tênis · couro e borracha")
    for nome, valor in [
        ("Couro", 0.791),
        ("Borracha", 0.811),
        ("Vira", 0.951),
        ("Painel", 0.775),
        ("Linha", 0.717),
        ("Cadarço", 0.98),
        ("Ilhós", 0.585),
        ("Piso", 0.44),
    ]:
        mat = bpy.data.materials.new("Tênis · " + nome)
        mat.use_nodes = True
        bs = mat.node_tree.nodes.get("Principled BSDF")
        bs.inputs[0].default_value = (valor, valor * 0.948, valor * 0.963, 1)
        bs.inputs["Roughness"].default_value = 0.66
        bs.inputs["Specular IOR Level"].default_value = 0.21
        malha.materials.append(mat)
    vs = []
    fs = []
    materiais = []

    def grade(p, m, ciclo=False, tampas=False):
        linhas, colunas, _ = p.shape
        base = len(vs)
        vs.extend(p.reshape(-1, 3).tolist())
        for i in range(linhas - 1):
            for j in range(colunas if ciclo else colunas - 1):
                a = base + i * colunas + j
                b = base + i * colunas + (j + 1) % colunas
                fs.append((a, b, b + colunas, a + colunas))
                materiais.append(m if np.isscalar(m) else m[i])
        if tampas:
            fs.extend([tuple(range(base, base + colunas))[::-1], tuple(range(len(vs) - colunas, len(vs)))])
            materiais.extend([7, 0])

    def pele(v, t, folga=0):
        v, t = np.broadcast_arrays(v, t)
        c = np.maximum(np.cos(t), 0)
        return np.stack(
            [(largura(v) - 0.31 + folga) * np.sin(t), v, 6.35 + (altura(v) - 6.35 + folga) * c**0.77], -1
        )

    # Sola contínua e ligeiramente arredondada, com filete na borda superior.
    a = np.arange(160) * (np.pi / 80)
    v = -34.999 * np.cos(a)
    u = largura(v) * np.sign(np.sin(a))
    anel = []
    for z, r in [
        (0, -0.34),
        (0.22, 0.38),
        (0.83, 0.86),
        (1.65, 1.02),
        (5.44, 0.97),
        (5.92, 0.74),
        (6.15, 0.61),
        (6.35, 0.81),
        (6.93, 0.71),
        (7.3, 0.23),
        (7.34, -0.85),
    ]:
        anel.append(
            np.stack([u * (1 + r / 17), v * (1 + r / 35), z + 0.64 * np.clip((v - 18) / 17, 0, 1) ** 2], 1)
        )
    grade(np.array(anel), [7, 1, 1, 1, 1, 1, 2, 2, 2, 1], True, True)
    v = -35.0 * np.cos(np.linspace(0, np.pi, 106))[:, None]
    t = np.linspace(-np.pi / 2, np.pi / 2, 65)[None, :]
    grade(pele(v, t), 0)

    def tubo(p, raio, m, achatamento=1):
        def normal(x):
            return x / np.linalg.norm(x, axis=1, keepdims=True)

        d = normal(np.gradient(p, axis=0))
        ref = np.eye(3)[np.max(abs(d), axis=0).argmin()]
        lado = normal(np.cross(d, ref))
        cima = np.cross(d, lado)
        a = np.arange(10) * np.pi / 5
        grade(
            p[:, None, :]
            + raio
            * (
                lado[:, None, :] * np.cos(a)[None, :, None]
                + achatamento * cima[:, None, :] * np.sin(a)[None, :, None]
            ),
            m,
            True,
        )

    for sinal in [-1, 1]:
        t = np.linspace(0.3, 1.57, 38)
        tubo(pele(16.4 - 3.8 * (t - 0.8) ** 2, sinal * t, 0.01), 0.133, 4)
        tubo(pele(3.2 - 9.6 * (t - 0.3) ** 1.5, sinal * t, 0.02), 0.115, 4)
        t = np.linspace(0.46, 1.57, 35)
        tubo(pele(-27.7 + 8.6 * (t - 0.46) ** 0.92, sinal * t, 0.05), 0.123, 4)
        v = np.linspace(-12, 16, 44)
        t = 0.83 - 0.14 * np.maximum(v / 17, 0) ** 2
        faixa = np.linspace(0, 1, 15)[None, :]
        grade(pele(v[:, None], sinal * (0.32 + faixa * (t[:, None] - 0.32)), 0.32), 3)
        tubo(pele(v, sinal * t, 0.29), 0.123, 4)
        tubo(pele(v, sinal * 0.32, 0.3), 0.24, 3)
    for i, v in enumerate([14.65, 10.6, 6.55, 2.5, -1.55]):
        a = np.linspace(-1, 1, 31)
        t = (0.437 + 0.008 * i) * a
        for sinal in [-1, 1]:
            anel = np.linspace(0, 2 * np.pi, 21)
            tubo(pele(v + np.sin(anel) * 0.93, sinal * t[-1] + 0.057 * np.cos(anel), 0.38), 0.225, 6)
        tubo(pele(v + 0.38 * (1 - a * a), t, 0.39 + 0.41 * (1 - a**6)), 0.74, 5, 0.84)
    if not np.isfinite(vs).all():
        raise ValueError("Coordenadas inválidas no tênis")
    malha.from_pydata(vs, [], fs)
    malha.update()
    for face, m in zip(malha.polygons, materiais):
        face.material_index = m
        face.use_smooth = len(face.vertices) == 4
    # Uniformiza a orientação das ilhas de couro.
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(malha)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(malha)
    bm.free()
    return malha


def instalar(s, grupo, criar):
    me = modelo()
    rig = s.objects["Fernandinho"]
    v = np.array([p.co[:] for p in me.vertices])
    for j, suf in enumerate(["D", "E"]):
        for base in ["tenis", "sola", "cadarco"]:
            o = s.objects[base + "_" + suf]
            o.hide_render = o.hide_viewport = True
        ob = criar("Tênis · " + suf, grupo, me)
        ob.parent = rig
        ob.parent_type = "BONE"
        ob.parent_bone = "mixamorig:" + ("Right" if j == 0 else "Left") + "Foot"
        ob.rotation_mode = "QUATERNION"
        for i, (_, (cx, cy)) in enumerate(recortes.items()):
            fr = 1 + i * 20
            s.frame_set(fr)
            c = s.camera
            unit = c.data.ortho_scale / 390
            x, chao, a, b, e, prof, k = apoios[i][j]

            def rot(grau, eixo):
                return np.array(Matrix.Rotation(np.radians(grau), 3, eixo))

            # Eixos do calçado para o plano de imagem e a profundidade.
            R = rot(e, "X") @ rot(a, "Y") @ np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]]) @ rot(-b, "X")
            if i == 6 and j == 1:
                R = rot(-1, "Z") @ rot(-14, "X") @ R
            R = R @ np.diag([0.936, 1.0, 0.98])
            q = v @ R.T * k
            centro = (q[:, 0].min() + q[:, 0].max()) / 2
            tornozelo = (R @ [0, -17.0, 27.0])[2] * k
            alvo = np.eye(4)
            alvo[:3, :3] = R * (unit * k)
            alvo[:3, 3] = [
                (x - cx - centro) * unit,
                (cy - chao - q[:, 1].min()) * unit,
                -5 + (prof - tornozelo) * unit,
            ]
            ob.matrix_world = c.matrix_world @ Matrix(alvo)
            for prop in ["location", "rotation_quaternion", "scale"]:
                ob.keyframe_insert(data_path=prop, frame=fr)
    s.frame_set(1)
