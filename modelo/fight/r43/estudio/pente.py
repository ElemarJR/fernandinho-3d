"""Penteado da R43 no espaço da malha. A direção acompanha cada faixa de vértices do Blender."""

import json

import numpy as np
from numpy import cos, pi, sin
from scipy.ndimage import gaussian_filter

m = json.load(open("marcas.json"))
d = dict(np.load("Livre.npz"))
p = d["p"][:, [0, 2, 1]] * [1, 1, -1]
c = d["cor"]
perfil = np.load("Perfil.npz")["cor"]
costas = np.load("Costas.npz")["cor"]


def S(x):
    a = np.clip(x, 0, 1)
    return a * a * (3 - 2 * a)


def G(x):
    return np.exp(-x * x)


def mist(a, b, k):
    return a + (b - a) * k[:, None]


uv = np.zeros((len(p), 2), "f")
for g in m:
    i = g["i"]
    n = g["n"]
    nome = g["nome"]
    j = i + n
    P = p[i:j]
    C = c[i:j]
    x, h, z = P.T
    if nome.startswith("Arrepio"):
        t, r = np.indices((49, 85)).reshape(2, -1)
        uv[i:j] = np.stack([t / 48 + 0.081 * sin(r / 18 + i), 0.12 + 0.765 * r / 84], 1)
    if nome.startswith("Face"):
        # Evita a exposição do couro cabeludo na lateral e no vértice.
        k = S((h - 1.54) / 0.19) * S((0.24 - z) / 0.12)
        h -= 0.048 * k
        x *= 1 - 0.049 * k
        z += 0.052 * S((-z - 0.085) / 0.070) * S((1.48 - h) / 0.125)
        h += 0.058 * S((-z - 0.045) / 0.06) * S((1.39 - h) / 0.16)
        x *= 1 - 0.105 * S((-z - 0.08) / 0.06) * S((1.40 - h) / 0.13)
    if nome.startswith("Coroa") or nome.startswith("Têmpora") or nome[:2].isdigit():
        lateral = S((abs(x) - 0.135) / 0.135) * S((0.245 - z) / 0.15)
        atras = S((-z - 0.085) / 0.154)
        k = S((1.43 - h) / 0.23) * S((-z - 0.045) / 0.13)
        # Aproxima a nuca do pescoço e arredonda a silhueta sobre as orelhas.
        h += 0.047 * k
        z += 0.029 * k
        x *= 1 - 0.052 * k
        h += 0.027 * G((h - 1.73) / 0.20) * G((z + 0.113) / 0.152)
        h += 0.021 * G((z - 0.128) / 0.133) * S((h - 1.68) / 0.15)
        h -= 0.019 * G((z + 0.19) / 0.12) * S((h - 1.68) / 0.17)
        z += 0.022 * S((-z - 0.19) / 0.14) * S((1.82 - h) / 0.20)
        z -= 0.023 * S((h - 1.48) / 0.23) * G((z + 0.16) / 0.18)
        z += 0.016 * S((z - 0.16) / 0.127) * G((h - 1.67) / 0.083)
        C[:] = mist(C, perfil[i:j], 0.56 * lateral)
        C[:] = mist(C, costas[i:j], 0.87 * atras)
        # Limita os reflexos brancos da raiz.
        lum = C[:, 0].clip(0.008, 0.68)
        C[:] = mist(
            C,
            np.stack([lum, 0.435 * lum**1.06, 0.198 * lum**1.08], 1),
            0.52 + S((C[:, 1] / lum - 0.55) / 0.15) * 0.47,
        )
        if nome.startswith("Coroa"):
            r, t = np.indices((165, 441)).reshape(2, -1)
            u = r / 164
            ang = t / 440 * 2 * pi
            w = ang + 0.22 * sin(u * 4.45 + ang * 2) + 0.108 * sin(6 * u - ang * 3) + 0.10 * u
            # Canaletas que se curvam da coroa até a nuca.
            uv[i:j] = np.stack(
                [
                    (
                        3 * w
                        + 0.12 * sin(6 * ang - 3 * u)
                        + 0.09 * sin(9 * ang + 4 * u)
                        + 0.37 * sin(9 * u + ang)
                    )
                    / (2 * pi),
                    0.12 + 0.765 * u,
                ],
                1,
            )
            fase = 13 * w + 0.78 * sin(4 * ang + 5 * u) + 0.46 * sin(6 * w + u * 2)
            relevo = 0.7 * sin(fase) + 0.33 * sin(2 * fase + u * 5) + 0.18 * sin(4 * fase - u * 2)
            k = S(u / 0.31) * S((1.03 - u) / 0.19)
            P += (
                np.stack([x / 0.27, (h - 1.49) / 0.37, z / 0.32], 1)
                * ((0.0046 + 0.0054 * atras) * relevo * k)[:, None]
            )
            fator = (
                0.15 * relevo
                + 0.12 * sin(fase + 1.14)
                + 0.074 * sin(81 * w - 3 * u)
                + 0.058 * sin(127 * w + 4 * u)
            ) * k
        else:
            t, r = np.indices((105, 164)).reshape(2, -1)
            u = r / 163
            ang = t / 104 * 2 * pi
            w = ang + 0.21 * sin(4.2 * u + i) + 0.105 * cos(2 * ang + i) + 0.29 * u
            uv[i:j] = np.stack([w / (2 * pi), 0.12 + 0.765 * u], 1)
            centro = P.reshape(105, 164, 3).mean(0)[r]
            k = sin(u * pi) ** 0.63
            relevo = sin(6 * w) + 0.52 * sin(12 * w + 2 * u) + 0.26 * sin(22 * w - 3 * u)
            P += (P - centro) * (0.067 * relevo * k)[:, None]
            fator = k * (
                0.21 * relevo
                + 0.145 * sin(7 * w + 1.2)
                + 0.115 * sin(22 * w + 3 * u)
                + 0.09 * sin(34 * w - 4 * u)
            )
            if nome.startswith(("01", "02", "03", "04")):
                z += 0.009 * S((z - 0.177) / 0.11)
                h -= 0.006 * k
                if nome.startswith("01"):
                    # Une o lado inferior da onda à linha da testa.
                    h += 0.014 * S((1.67 - h) / 0.044) * S((z - 0.18) / 0.083)
                    z -= 0.022 * S((1.68 - h) / 0.073) * S((z - 0.14) / 0.1)
                    z += 0.013 * G((h - 1.719) / 0.043)
            if nome.startswith(("02", "07", "08")):
                z -= 0.023 * k
            if nome.startswith(("05", "06", "07")):
                C[:] *= 0.67
                z += 0.030 * G((h - 1.68) / 0.13)
                x += 0.004 * k
            if nome.startswith(("03", "04")):
                h += 0.025 * k
            if nome.startswith("Têmpora"):
                C[:] *= 1 - 0.24 * S((0.17 - z) / 0.12)[:, None]
                z += 0.022 * G((h - 1.64) / 0.14)
        if nome.startswith("Coroa"):
            # Suaviza o vértice sem aplainar o volume da nuca.
            v = P.reshape(165, 441, 3)
            v += (gaussian_filter(v, (2.6, 3.9, 0)) - v) * S((h.reshape(165, 441, 1) - 1.65) / 0.17)
            C[:] *= 1 - 0.19 * S((1.64 - h) / 0.18)[:, None]
        C[:] *= (1 + fator[:, None]) * (1.31 + 0.09 * atras[:, None])
        if nome.startswith("Coroa"):
            # A mesma tangente e o mesmo pigmento nas duas bordas do meridiano posterior.
            for campo in (P, C):
                v = campo.reshape(165, 441, 3)
                anel = v[:, :440]
                suave = gaussian_filter(anel, (1, 3.1, 0), mode=("nearest", "wrap", "nearest"))
                peso = G(np.minimum(np.arange(440), 440 - np.arange(440)) / 8)
                anel += (suave - anel) * peso[None, :, None]
                v[:, -1] = v[:, 0]
# As caras de perfil e costas da R43 usam ajustes próprios de câmera.
# Transfere o pigmento das superfícies expostas para os vértices da malha única.
ids = np.concatenate(
    [
        np.arange(g["i"], g["i"] + g["n"])
        for g in m
        if g["nome"].startswith(("Coroa", "Têmpora")) or g["nome"][:2].isdigit()
    ]
)


def amostrar(arquivo, eixo, prof, sinal, consulta):
    a = np.load(arquivo + ".npz")
    pontos = a["p"][ids][:, [0, 2, 1]] * [1, 1, -1]
    rgb = a["cor"][ids]
    grade = pontos[:, [eixo, 1]]
    dist = pontos[:, prof] * sinal
    import bpy  # noqa: F401  Inicializa o módulo mathutils incluído no Blender.
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    tri = a["tri"][: int(a["partes"][0, 2])]
    h = np.zeros(len(a["p"]), bool)
    h[ids] = 1
    tri = tri[h[tri[:, 0]]]
    indices = np.zeros(len(a["p"]), int)
    indices[ids] = np.arange(len(ids))
    tri = indices[tri]
    pts = np.column_stack((grade, dist))
    tree = BVHTree.FromPolygons(pts.tolist(), tri.tolist(), all_triangles=True)
    direcao = Vector((0, 0, -1))
    hit = np.array([(tree.ray_cast(Vector((u, v, 1)), direcao)[2]) for u, v in consulta], dtype=object)
    mask = hit != None
    faces = tri[np.array(hit[mask], int)]
    A, B, D = grade[faces].transpose((1, 0, 2))

    def cross(a, b):
        return a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]

    z = consulta[mask] - A
    det = cross(B - A, D - A)
    det[np.abs(det) < 1e-14] = 1e-14
    b = np.clip(cross(z, D - A) / det, 0, 1)
    e = np.clip(cross(B - A, z) / det, 0, 1)
    cor = c[ids].copy() / 1.28
    cor[mask] = np.einsum("ij,ijk->ik", np.stack([1 - b - e, b, e], 1), rgb[faces])
    return cor


x, h, z = p[ids].T
# A distribuição original da pigmentação muda com a geometria da nuca.
atras = S((-z - 0.105) / 0.172)
B = amostrar("Costas", 0, 2, -1, np.stack([0.965 * x - 0.009, (h - 1.15) * 0.963 + 1.160], 1))
l = B[:, 0].clip(0.012, 0.62)
B = np.stack((l, 0.431 * l**1.06, 0.207 * l**1.105), 1)
C = c[ids]
c[ids] = mist(C, B * 1.28, atras * 0.91)
z -= 0.018 * G((h - 1.54) / 0.19) * S((-z - 0.17) / 0.115)
p[ids, 2] = z
uv.tofile("fios.uv")
d["p"] = (p[:, [0, 2, 1]] * [1, -1, 1]).astype("f")
np.savez("Pente.npz", **d)
