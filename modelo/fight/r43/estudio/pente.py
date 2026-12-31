"""Penteado da R43 no espaço da malha. A direção acompanha cada faixa de vértices do Blender."""

import json
from textura import gravar, luz_cabelo

import numpy as np
from numpy import cos, pi, sin
from scipy.ndimage import gaussian_filter, gaussian_filter1d, maximum_filter1d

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
    """Amostra pigmento e profundidade por coordenadas baricêntricas na malha do Blender."""
    orig = ids
    if arquivo == "Perfil":
        orig = np.concatenate(
            [ids]
            + [np.arange(g["i"], g["i"] + g["n"]) for g in m if g["nome"].startswith("Raiz · perfil")]
        )
    a = np.load(arquivo + ".npz")
    pontos = a["p"][orig][:, [0, 2, 1]] * [1, 1, -1]
    rgb = a["cor"][orig]
    grade = pontos[:, [eixo, 1]]
    dist = pontos[:, prof] * sinal
    import bpy  # noqa: F401  Inicializa o módulo mathutils incluído no Blender.
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    tri = a["tri"][: int(a["partes"][0, 2])]
    h = np.zeros(len(a["p"]), bool)
    h[orig] = 1
    tri = tri[h[tri[:, 0]]]
    indices = np.zeros(len(a["p"]), int)
    indices[orig] = np.arange(len(orig))
    tri = indices[tri]
    distancia = dist
    pts = np.column_stack((grade, dist))
    tree = BVHTree.FromPolygons(pts.tolist(), tri.tolist(), all_triangles=True)
    direcao = Vector((0, 0, -1))
    hit = np.array([(tree.ray_cast(Vector((u, v, 1)), direcao)[2]) for u, v in consulta], dtype=object)
    mask = np.fromiter((i is not None for i in hit), bool)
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
    from scipy.spatial import cKDTree

    dist, viz = cKDTree(consulta[mask]).query(consulta[~mask])
    cor[~mask] = cor[mask][viz]
    peso = mask.astype(float)
    peso[~mask] = S((0.047 - dist) / 0.035)
    profundidade = np.full(len(consulta), -1.0)
    profundidade[mask] = np.einsum("ij,ij->i", np.stack((1 - b - e, b, e), 1), distancia[faces])
    return cor, peso, profundidade


# Unidade de cena do Blender. X vai de uma orelha à outra, h mede altura e z aponta para a frente.
x, h, z = p[ids].T
lateral = S((np.abs(x) - 0.11) / 0.126)
atras = S((-z - 0.04) / 0.21)
P = np.load("Perfil.npz")["p"][ids][:, [0, 2, 1]] * [1, 1, -1]
# A linha da franja encosta na testa e as ondas voltam por cima da orelha.

topo = S((h - 1.78) / 0.095)
frente = S((z - 0.095) / 0.17)
h += 0.012 * topo - 0.046 * G((z + 0.21) / 0.123) * S((h - 1.57) / 0.21)
h += 0.014 * G((z + 0.08) / 0.103) * S((h - 1.68) / 0.155)
h -= 0.031 * G((z - 0.237) / 0.094) * S((h - 1.71) / 0.114)
z -= 0.026 * frente * G((h - 1.72) / 0.133)
z -= 0.052 * S((-z - 0.08) / 0.19) * G((h - 1.56) / 0.17)
h += 0.022 * G((h - 1.21) / 0.092) * atras
h -= 0.012 * G((z - 0.097) / 0.128) * S((1.52 - h) / 0.099)
h -= 0.024 * G((z + 0.017) / 0.077) * S((1.562 - h) / 0.105)
# Perfil redondo, com a borda acompanhando a parte de trás da orelha.
z += 0.028 * G((z + 0.22) / 0.133) * S((1.39 - h) / 0.158)
h -= 0.009 * G((h - 1.21) / 0.108) * atras
x *= 1 + 0.09 * G((z + 0.126) / 0.066) * G((h - 1.31) / 0.103)
z -= 0.018 * G((z + 0.265) / 0.101) * G((h - 1.67) / 0.13)
h -= 0.016 * G((z + 0.065) / 0.159) * S((h - 1.78) / 0.089)
h += 0.028 * G((z + 0.157) / 0.061) * S((h - 1.65) / 0.143)
# Costura as pontas da franja na onda maior.
h -= 0.021 * G((h - 1.803) / 0.053) * S((z - 0.115) / 0.117)
z -= 0.033 * G((h - 1.797) / 0.062) * S((z - 0.113) / 0.142)
z += 0.018 * G((h - 1.681) / 0.05) * S((z - 0.19) / 0.099)

x *= 1 + 0.05 * atras - 0.157 * S((1.56 - h) / 0.17) * S((0.055 - z) / 0.1)
for g in m:
    if not g["nome"].startswith("Face"):
        continue
    v = p[: g["n"]]
    X, H, Z = v.T
    # Libera o dorso da orelha e arredonda o encontro do crânio com a gola.
    o = S((abs(X) - 0.215) / 0.055) * G((H - 1.37) / 0.106) * G((Z + 0.015) / 0.074)
    X *= 1 + 0.136 * o
    H -= 0.032 * S((abs(X) - 0.204) / 0.06) * G((H - 1.433) / 0.144) * G((Z + 0.015) / 0.10)
    H += 0.022 * G((H - 1.166) / 0.091) * S((0.23 - Z) / 0.117)
    Z -= 0.021 * o
    X *= 1 - 0.122 * S((-Z - 0.035) / 0.103) * S((1.32 - H) / 0.136)
    H += 0.067 * S((-Z - 0.069) / 0.078) * S((1.33 - H) / 0.145)
    Z += 0.049 * S((-Z - 0.08) / 0.107) * S((1.29 - H) / 0.133)


# Reconstrói o arco externo da coroa a partir da silhueta lateral do Blender.
def raio(u, v):
    """Raio do penteado em intervalos de meio grau no plano lateral."""
    r = np.hypot(u, v)
    ang = np.arctan2(v, u) * 180 / pi
    indice = np.rint(ang * 2).astype(int) % 720
    limite = np.zeros(720)
    np.maximum.at(limite, indice, r)
    return r, ang, gaussian_filter1d(maximum_filter1d(limite, 3, mode="wrap"), 3, mode="wrap")


def alinhar(u, v, destino):
    """Corrige apenas o volume externo. As raízes não se movem com a silhueta."""
    r, a, atual = raio(u, v)
    dif = np.interp(a * 2, np.arange(720), destino - atual, period=720)
    borda = np.interp(a * 2, np.arange(720), atual, period=720)
    k = S((r - borda + 0.125) / 0.125)
    return k * dif / np.maximum(r, 0.06)


contorno = raio(-P[:, 2] - 0.028, P[:, 1] - 1.51)[2]
k = alinhar(-z - 0.028, h - 1.51, contorno) * np.maximum(S((h - 1.61) / 0.079), S((-z - 0.085) / 0.123))
z += (z + 0.028) * k
h += (h - 1.51) * k
x *= 1 + 0.085 * G((z + 0.132) / 0.107) * G((h - 1.36) / 0.092)
# Consolida a primeira onda da franja.
h += 0.009 * G((h - 1.704) / 0.066) * S((z - 0.21) / 0.077)
z += 0.008 * G((h - 1.686) / 0.044) * S((z - 0.201) / 0.08)
h -= 0.023 * G((z - 0.015) / 0.08) * S((1.56 - h) / 0.12)
h += 0.01 * G((z - 0.102) / 0.07) * S((1.56 - h) / 0.12)
z += 0.012 * G((h - 1.728) / 0.037) * S((z - 0.221) / 0.081)
# Profundidade das raízes atrás da orelha.
z += 0.022 * G((h - 1.27) / 0.078) * S((-z - 0.18) / 0.077)
h += 0.009 * S((1.26 - h) / 0.072) * S((-z - 0.05) / 0.064)
x *= 1 + 0.096 * S((1.34 - h) / 0.122) * S((-z - 0.059) / 0.057)
for g in m:
    if g["nome"] == "Base occipital":
        V = p[g["i"] : g["i"] + g["n"]]
        V[:, 1] += 0.052
        V[:, 2] += 0.012
    if g["nome"].startswith("Pescoço"):
        V = p[g["i"] : g["i"] + g["n"]]
        V[:, 2] -= 0.005 * S((-V[:, 2] + 0.04) / 0.126) * S((V[:, 1] - 1.1) / 0.095)
        c[g["i"] : g["i"] + g["n"]] += S((0.02 - V[:, 2]) / 0.064)[:, None] * [0.145, 0.047, 0.021]
        V[:, 0] *= 1 - 0.155 * S((1.159 - V[:, 1]) / 0.088)
# A extremidade inferior da coroa acompanha uma curva contínua sobre a nuca.
acolher = S((1.34 - h) / 0.115) * S((-z - 0.035) / 0.055)
h += acolher * (1.176 + 2.21 * (x + 0.015) ** 2 - h) * 0.69
# A última fileira volta para dentro do volume cervical.
z -= acolher * S((z + 0.18) / 0.074) * 0.019
coroa = next(g for g in m if g["nome"].startswith("Coroa"))
ix = np.flatnonzero((ids >= coroa["i"]) & (ids < coroa["i"] + coroa["n"]))
r = np.repeat(np.arange(165), 441)
k = S((r - 149) / 15) * S((0.172 - abs(x[ix])) / 0.067) * S((-z[ix] - 0.037) / 0.053)
z[ix] += (-0.084 - z[ix]) * k
h[ix] += 0.031 * k
x *= 1 + 0.076 * acolher
# Homogeneíza o arco posterior e a junção da franja.
k = S((h - 1.47) / 0.204) * S((-z - 0.03) / 0.098)
x *= 1 - 0.053 * k * S((abs(x) - 0.02) / 0.166)
z += 0.006 * k * S((abs(x) - 0.052) / 0.186)
h += 0.005 * G((z - 0.159) / 0.089) * S((h - 1.682) / 0.091)
h += 0.011 * G((z - 0.238) / 0.088) * S((h - 1.683) / 0.093)
z += 0.012 * G((z - 0.212) / 0.07) * G((h - 1.751) / 0.069)
z -= 0.027 * S((z - 0.257) / 0.044)
# Franja volumosa e parte inferior arredondada.
for g in m:
    if g["nome"].startswith(("01", "02")):
        ix = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        centro = np.array([a[ix].reshape(105, 164).mean(0) for a in (h, z)])
        for var, meio in zip((h, z), centro):
            var[ix] += (var[ix] - np.tile(meio, 105)) * 0.28
        h[ix] += 0.003
        z[ix] += 0.008 - 0.028 * S((h[ix] - 1.71) / 0.059)
h -= 0.011 * G((z - 0.009) / 0.082) * S((1.53 - h) / 0.079)
x *= 1 + 0.041 * G((z - 0.016) / 0.078) * G((h - 1.45) / 0.062)
z += 0.038 * S((1.33 - h) / 0.152) * G((z + 0.204) / 0.102)
h += 0.018 * S((1.31 - h) / 0.129) * S((-z - 0.113) / 0.084)
x *= 1 - 0.093 * S((1.325 - h) / 0.098) * S((z + 0.166) / 0.072)
z += 0.013 * G((h - 1.73) / 0.088) * G((z + 0.284) / 0.093)
h += 0.019 * G((z + 0.243) / 0.083) * G((h - 1.74) / 0.116)
h += 0.011 * G((z - 0.031) / 0.062) * S((1.477 - h) / 0.072)
z -= 0.017 * S((z - 0.08) / 0.092) * G((h - 1.805) / 0.04)
for g in m:
    if not g["nome"].startswith(("01", "02", "03", "04", "07", "08")):
        continue
    ix = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
    if g["nome"].startswith(("01", "02")):
        h[ix] = P[ix, 1] * 0.89 + h[ix] * 0.11 + 0.004
        z[ix] = P[ix, 2] * 0.71 + z[ix] * 0.29 + 0.009
    elif g["nome"].startswith(("03", "04")):
        h[ix] = h[ix] * 0.69 + P[ix, 1] * 0.31
        z[ix] = z[ix] * 0.70 + P[ix, 2] * 0.30
    else:
        z[ix] -= 0.018
h += 0.009 * G((h - 1.811) / 0.073) * G((z - 0.13) / 0.146)
h += 0.019 * G((z - 0.182) / 0.066) * G((h - 1.796) / 0.085)
z += 0.022 * G((h - 1.777) / 0.055) * G((z - 0.227) / 0.078)
h -= 0.016 * G((z - 0.113) / 0.078) * S((h - 1.749) / 0.092)
z -= 0.013 * S((z - 0.247) / 0.052) * G((h - 1.772) / 0.037)
h -= 0.012 * G((z - 0.32) / 0.066) * S((h - 1.675) / 0.05)
x *= 1.0 + 0.04 * G((z + 0.211) / 0.168) * G((h - 1.683) / 0.165)
z += 0.014 * G((h - 1.752) / 0.049) * G((z - 0.26) / 0.102)
h -= 0.011 * G((h - 1.785) / 0.052) * G((z - 0.251) / 0.066)
x *= 1 - 0.074 * S((abs(x) - 0.114) / 0.084) * G((z + 0.269) / 0.119) * S((h - 1.43) / 0.13)
h += 0.015 * G((z - 0.121) / 0.112) * S((h - 1.752) / 0.071)


# Regulariza o bordo superior sobre a testa sem mudar a linha da raiz.
def crista(z, h):
    """Deslocamento do contorno superior em relação à curva suavizada."""
    u = np.linspace(0.075, 0.296, 156)
    a = np.maximum(0, np.minimum(155, np.rint((z - u[0]) * 155 / (u[-1] - u[0])).astype(int)))
    curva = np.zeros(len(u))
    np.maximum.at(curva, a, h)
    curva = maximum_filter1d(curva, 3)
    suave = gaussian_filter1d(curva, 9)
    return (
        np.interp(z, u, suave - curva)
        * S((h - np.interp(z, u, curva) + 0.065) / 0.058)
        * S((z - 0.089) / 0.034)
        * S((0.289 - z) / 0.038)
    )


h += crista(z, h)
h += 0.016 * G((z - 0.221) / 0.035) * G((h - 1.783) / 0.071)
h -= 0.01 * G((z - 0.26) / 0.035) * G((h - 1.768) / 0.046)
h += 0.016 * G((z - 0.034) / 0.18) * S((h - 1.779) / 0.083)
z += 0.012 * G((h - 1.71) / 0.049) * S((z - 0.189) / 0.059)
z -= 0.011 * S((1.32 - h) / 0.103) * G((z + 0.137) / 0.062)
x *= 1 - 0.081 * S((1.325 - h) / 0.091) * S((-z - 0.069) / 0.123)
# Arestas suaves no contorno da franja.
x *= 1 + 0.039 * G((z - 0.013) / 0.065) * G((h - 1.416) / 0.063)
h -= 0.014 * G((z + 0.011) / 0.049) * G((h - 1.444) / 0.069)
for g in m:
    if not g["nome"].startswith(("01", "02", "03", "04")):
        continue
    ix = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
    for campo in (x, h, z):
        v = campo[ix].reshape(105, 164)
        campo[ix] = gaussian_filter(v, (2.1, 4.6), mode=("wrap", "nearest")).ravel()
z -= 0.027 * S((z - 0.277) / 0.062)
z += 0.013 * G((h - 1.686) / 0.043) * S((z - 0.212) / 0.076)
h += 0.007 * G((z - 0.218) / 0.063) * G((h - 1.768) / 0.068)
# Abre a curva lateral até a borda superior da orelha.
x *= 1 + 0.009 * G((h - 1.442) / 0.078) * G((z - 0.015) / 0.069)
h -= 0.006 * G((h - 1.442) / 0.079) * G((z - 0.016) / 0.063)
z += 0.015 * G((h - 1.263) / 0.058) * G((z + 0.181) / 0.059)
# Atenua as pontas em que as faixas frontais se encontram.
h += 0.012 * G((h - 1.724) / 0.049) * G((z - 0.254) / 0.062)
z += 0.019 * G((h - 1.784) / 0.024) * G((z - 0.209) / 0.082)
h -= 0.013 * G((z - 0.178) / 0.033) * S((h - 1.77) / 0.057)
h += 0.008 * G((z + 0.124) / 0.124) * S((h - 1.726) / 0.073)
# O último anel da coroa faz a curva sobre a hélice da orelha.
sel = np.flatnonzero((ids >= coroa["i"]) & (ids < coroa["i"] + coroa["n"]))
fim = S((r - 123) / 29) * S((abs(x[sel]) - 0.168) / 0.053)
# A risca é assimétrica. A têmpora direita já recobre o alto da orelha.
fim *= np.where(x[sel] < 0, 0.13, 1.0)
u = z[sel]
h[sel] += fim * (
    0.023 * G((u - 0.065) / 0.035) * S((1.415 - h[sel]) / 0.05)
    - 0.042 * G((u + 0.055) / 0.043)
    - 0.012 * G((u - 0.003) / 0.033)
)
x[sel] *= 1 + fim * (0.015 * G((u + 0.053) / 0.052) - 0.024 * G((u - 0.036) / 0.062))
z[sel] -= fim * 0.008 * G((u - 0.032) / 0.04)
# Arredonda o recorte da costeleta em ambos os perfis.
h += 0.006 * S((1.381 - h) / 0.032) * G((z - 0.099) / 0.041)
# O arco lateral vem dos mesmos anéis da pose de perfil.
for g in m:
    if not g["nome"][:2].isdigit():
        continue
    i = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
    a = g["nome"][:2]
    k = 0.88 if a in ("01", "02") else 0.64
    z[i] += (P[i, 2] - z[i]) * k
    h[i] += (P[i, 1] - h[i]) * (0.58 if a in ("01", "02") else 0.23)
    if a in ("01", "02"):
        z[i] += 0.021 * S((z[i] - 0.183) / 0.094)
        x[i] += 0.039
    if a in ("05", "06", "07"):
        h[i] += 0.013
        z[i] -= 0.018
# Faz a coroa subir até a tangente da primeira onda.
h += 0.028 * G((z - 0.18) / 0.079) * G((h - 1.786) / 0.054)
z += 0.018 * G((h - 1.772) / 0.051) * G((z - 0.188) / 0.082)
# Continuidade da crista e da mecha esquerda.
h += 0.015 * G((z - 0.157) / 0.032) * G((h - 1.840) / 0.039)
h -= 0.026 * S((abs(x) - 0.103) / 0.125) * S((h - 1.739) / 0.076) * S((z - 0.023) / 0.12)
z -= 0.014 * S((z - 0.255) / 0.07)
h += 0.009 * G((h - 1.665) / 0.052) * G((z - 0.206) / 0.05)
k = S((0.17 - abs(x)) / 0.108) * S((z - 0.14) / 0.129)
x += 0.023 * k
h += 0.010 * G((h - 1.692) / 0.049) * k
# Reúne as pontas sem perder a volta inferior da onda.
for g in m:
    if g["nome"].startswith(("01", "02")):
        i = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        z[i] += 0.003 * G((h[i] - 1.719) / 0.042)
    if g["nome"].startswith(("05", "06", "07")):
        i = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        z[i] -= 0.006
        x[i] *= 0.96
    if g["nome"].startswith("Têmpora"):
        i = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        k = S((x[i] + z[i] - 0.342) / 0.119) * S((h[i] - 1.55) / 0.148)
        x[i] -= 0.037 * k
        z[i] -= 0.051 * k
        h[i] -= 0.016 * k
# Elimina o vinco no centro da onda frontal.
z += 0.013 * G((h - 1.698) / 0.054) * G((z - 0.279) / 0.041)
# Transição da curva frontal para o topo.
h += 0.013 * G((z - 0.248) / 0.04) * G((h - 1.773) / 0.046)
z -= 0.009 * G((h - 1.701) / 0.035) * S((z - 0.235) / 0.085)
# Devolve volume à ponta no encontro com a testa.
z += 0.009 * G((h - 1.689) / 0.029) * S((z - 0.248) / 0.064)
h -= 0.014 * G((h - 1.805) / 0.044) * G((z - 0.262) / 0.046)
h += 0.012 * G((h - 1.813) / 0.066) * G((z - 0.18) / 0.061)
# Faz a ponta da têmpora acompanhar a testa.
for g in m:
    if g["nome"].startswith(("05", "06")):
        i = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        z[i] += 0.018 * G((h[i] - 1.663) / 0.085)
    if g["nome"].startswith("Face"):
        f = slice(g["i"], g["i"] + g["n"])
        X, H, Z = p[f].T
        peso = G((X + 0.166) / 0.051) * G((H - 1.674) / 0.084) * S((Z - 0.116) / 0.074)
        c[f] = mist(c[f], np.minimum(c[f], [0.715, 0.256, 0.144]), peso)
        Z -= 0.008 * peso
    if g["nome"].startswith("Têmpora"):
        i = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        k = S((z[i] - x[i] - 0.339) / 0.117) * S((h[i] - 1.61) / 0.148)
        x[i] += 0.032 * k
        z[i] -= 0.034 * k
        h[i] -= 0.009 * k
# Arco entre o topete e a primeira mecha.
h -= 0.019 * G((z - 0.204) / 0.067) * S((h - 1.745) / 0.086)
h += 0.013 * G((z - 0.243) / 0.052) * G((h - 1.769) / 0.069)
z += 0.009 * G((h - 1.73) / 0.042) * S((z - 0.227) / 0.085)
# Arredonda a curva de retorno sobre a testa.
z += 0.011 * G((h - 1.705) / 0.029) * S((z - 0.204) / 0.085)
h += 0.009 * G((z - 0.16) / 0.037) * S((h - 1.75) / 0.073)
z -= 0.018 * G((x + 0.147) / 0.065) * G((h - 1.717) / 0.068) * S((z - 0.142) / 0.083)
x += 0.011 * G((x + 0.147) / 0.043) * G((h - 1.655) / 0.039) * S((z - 0.148) / 0.069)
# O cabelo fecha o espaço entre o contorno posterior da orelha e a nuca.
i = sel
k = S((r - 120) / 35) * S((-x[i] - 0.104) / 0.082) * G((z[i] + 0.134) / 0.046) * G((h[i] - 1.33) / 0.086)
z[i] += 0.042 * k
x[i] -= 0.012 * k
h[i] -= 0.012 * k
# Une a raiz esquerda ao retorno inferior sem alargar a silhueta.
k = G((h - 1.707) / 0.067) * G((z - 0.236) / 0.062) * S((-x + 0.027) / 0.143)
z += 0.028 * k
x -= 0.012 * k
h -= 0.007 * k
# Assenta a base da onda na risca, fazendo a ponta curta passar por baixo.
for g in m:
    if g["nome"].startswith(("01", "02", "07")):
        i = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        u = np.tile(np.linspace(0, 1, 164), 105)
        if g["nome"].startswith("07"):
            z[i] -= 0.024 * S((u - 0.41) / 0.21)
        else:
            k = G((u - 0.147) / 0.178)
            x[i] -= 0.032 * k
            z[i] += 0.047 * k
            h[i] -= 0.020 * k
# Suaviza a linha do cabelo entre a divisão e a têmpora.
k = G((x + 0.158) / 0.045) * G((h - 1.682) / 0.045) * S((z - 0.16) / 0.056)
x -= 0.012 * k
z -= 0.007 * k
z += 0.016 * G((x + 0.116) / 0.058) * G((h - 1.714) / 0.026) * S((z - 0.129) / 0.069)
z += 0.011 * G((z - 0.252) / 0.044) * G((h - 1.757) / 0.046)
p[ids] = np.stack([x, h, z], 1)
B, b, _ = amostrar("Costas", 0, 2, -1, np.stack([x * 0.965, (h - 1.17) * 0.952 + 1.181], 1))
L, acerto, xl = amostrar("Perfil", 2, 0, 1, np.stack([z * 0.975 - 0.003, (h - 1.17) * 0.981 + 1.179], 1))
C = c[ids]
# Na curva da franja a luz lateral termina na superfície que também é visível de frente.
lado = S((abs(x) - 0.025) / 0.167)
perfilamento = S((x + 0.05) / 0.101) * S((x - xl + 0.141) / 0.14)
lateral = acerto * S((h - 1.405) / 0.143) * np.maximum(lado, perfilamento)
lateral *= np.maximum(S((0.16 - z) / 0.101), S((h - 1.628) / 0.089) * S((0.276 - z) / 0.061))
# Preserva as sombras da raiz e o contorno da patilha.
lateral *= 1 - 0.985 * S((z - 0.048) / 0.055) * S((1.743 - h) / 0.124)
lateral *= 1 - 0.94 * S((-x - 0.083) / 0.081) * S((z - 0.012) / 0.116)
C *= 1 - 0.255 * (S((1.492 - h) / 0.14) * S((0.22 - z) / 0.12))[:, None]
for col, mask in [(L, lateral), (B, b * atras)]:
    luz = col[:, 0].clip(0.009, 0.72) ** 1.156 * 1.33
    pigmento = np.stack([luz, 0.438 * luz**1.06, 0.21 * luz**1.10], 1)
    C = mist(C, pigmento * 1.29, mask * 0.98)
for g in m:
    if g["nome"].startswith(("01", "02", "03", "04", "05", "06", "07")):
        ix = np.flatnonzero((ids >= g["i"]) & (ids < g["i"] + g["n"]))
        prim = c[ids[ix]]
        C[ix] = mist(C[ix], prim, 0.94 * S((z[ix] - 0.021) / 0.155))
C *= 1 + 0.142 * S((z - 0.087) / 0.137)[:, None]
# Recupera os meios-tons da costeleta.
C *= 1 - 0.194 * (G((h - 1.527) / 0.086) * G((z - 0.057) / 0.096))[:, None]
# Registra nos vértices as altas luzes e a oclusão do Cycles.
posterior = luz_cabelo("Costas", -x * 1.01, 1.164 + (h - 1.19) * 1.021)
perfil = luz_cabelo("Perfil", 0.009 * abs(x) - z, h - 0.009)
frontal = luz_cabelo("Frontal", x, h + 0.012 * S((h - 1.715) / 0.109))
faixa = S((h - 1.506) / 0.184)
frente = faixa * S((z - 0.066) / 0.126)
lateral = S((x - 0.082) / 0.104) * S((h - 1.554) / 0.134)
lateral = np.maximum(lateral, S((abs(x) - 0.062) / 0.122) * S((0.015 - z) / 0.14))
lateral *= 1 - S((z - 0.046) / 0.092) * S((1.736 - h) / 0.112)
lateral *= S((0.275 - z) / 0.071)
C = mist(C, perfil, lateral)
C = mist(C, frontal, frente * S((0.222 - x) / 0.094))
C = mist(C, posterior, S((-z - 0.113) / 0.127))
onda = S((x + 0.005) / 0.132) * S((z - 0.09) / 0.11) * S((h - 1.625) / 0.058)
onda *= S((0.326 - z) / 0.044)
C = mist(C, perfil, onda * 0.82)
C = mist(
    C,
    frontal,
    S((z - 0.082) / 0.092) * S((h - 1.635) / 0.101) * S((0.234 - x) / 0.098) * S((0.296 - z) / 0.054),
)
# Controle dos reflexos na raiz da franja.
C *= 1 - 0.35 * (G((x + 0.141) / 0.033) * G((h - 1.68) / 0.065) * S((z - 0.147) / 0.069))[:, None]
C = np.minimum(C, C[:, 0:1] * [1, 0.502, 0.244])
gravar(m, p, uv)
# As raízes recebem a sombra da onda.
k = G((x + 0.176) / 0.047) * G((h - 1.672) / 0.069) * S((z - 0.119) / 0.08)
C = mist(C, np.minimum(C, [0.329, 0.138, 0.068]), k)
# Acabamento da raiz do topete.
k = S((x - 0.008) / 0.093) * S((z - 0.174) / 0.060) * S((h - 1.622) / 0.060) * S((1.778 - h) / 0.076)
onda = luz_cabelo("Perfil", 0.009 * abs(x) - z * 0.945, h - 0.007)
C = mist(C, onda, 0.95 * k)
C = np.minimum(C, C[:, 0:1] * [1, 0.493, 0.225])
# Corrige a reflexão alaranjada da pele na curva de trás da orelha.
k = S((1.483 - h) / 0.106) * S((-z - 0.061) / 0.073) * S((0.264 + z) / 0.055)
castanho = np.minimum(C[:, 0], C[:, 1] * 2.60)
C = mist(C, np.stack([castanho, 0.421 * castanho, 0.201 * castanho], 1), k)
# Prolonga o reflexo do perfil até a dobra occipital.
k = S((abs(x) - 0.131) / 0.088) * S((-z - 0.101) / 0.111) * G((h - 1.608) / 0.152)
C = mist(C, perfil, 0.93 * k)
# A sombra na volta da franja é comum aos dois perfis.
k = S((0.041 - x) / 0.082) * S((z - 0.191) / 0.078) * G((h - 1.679) / 0.052)
C = mist(C, onda, 0.86 * k)
C *= 1 - 0.21 * k[:, None]
k = G((x + 0.128) / 0.058) * G((h - 1.68) / 0.077) * S((z - 0.155) / 0.071)
C = mist(C, np.minimum(C, [0.262, 0.118, 0.051]), 0.87 * k)
# Luz difusa na face inferior do topete.
k = S((0.045 - x) / 0.072) * S((z - 0.185) / 0.074) * G((h - 1.688) / 0.072)
C *= 1 - 0.26 * k[:, None]
C = np.minimum(C, C[:, 0:1] * [1, 0.49, 0.225])
# Interpola a iluminação entre as superfícies que se sobrepõem na crista.
k = S((z - 0.095) / 0.085) * S((h - 1.625) / 0.097) * S((0.244 - x) / 0.081) * S((0.326 - z) / 0.061)
C = mist(C, frontal, 0.9 * k)
k = S((x + 0.008) / 0.13) * G((z - 0.241) / 0.048) * G((h - 1.751) / 0.07)
C = mist(C, onda, 0.56 * k)
C = np.minimum(C, C[:, 0:1] * [1, 0.49, 0.225])
c[ids] = C
uv.tofile("fios.uv")
d["p"] = (p[:, [0, 2, 1]] * [1, -1, 1]).astype("f")
np.savez("Pente.npz", **d)
