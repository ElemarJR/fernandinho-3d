"""Correções da R40 em coordenadas locais. A unidade projetada corresponde a 1 px na folha."""

import numpy as np
from oficina import G, S, blend, cabelo, vistas, sample
from calibrar import rot
import cv2
from pathlib import Path
from refinamento import detalhes
from encaixe import calibrar, partes

with np.load(Path(__file__).with_name("cenas.npz")) as arq:
    mapas = {k: arq[k].astype("f") for k in arq.files}

with np.load(Path(__file__).with_name("detalhes.npz")) as arq:
    detalhe = {k: arq[k].astype("f") for k in arq.files}

with np.load(Path(__file__).with_name("ajustes.npz")) as arq:
    ajustes = {k: arq[k].astype("f") for k in arq.files}


def local(nome, x, y, banco=mapas):
    pts = np.stack([x, y], 1).astype("f") / 3
    pts = np.pad(pts, ((0, (-len(x)) % 128), (0, 0)), mode="edge").reshape(-1, 128, 2)

    def ler(grid):
        return cv2.remap(grid, pts, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).reshape(
            -1, grid.shape[2]
        )[: len(x)]

    tab = banco[nome]
    return ler(tab[:, :, :2]) / 9, ler(tab[:, :, 2:])


def fibra(nome, u, v, rgb):
    a, b = local(nome + "-tons", u, v, detalhe)
    tom = np.column_stack((a * 9, b[:, 0]))
    k = S((b[:, 1] - 45) / 156) * S((211 - tom[:, 0]) / 40)
    ganho = 0.77 + 0.23 * np.clip(rgb[:, 0] / 120, 0.5, 1.65)
    # Contraste das ondas grandes. A escala fina permanece nas fibras das mechas.
    eixo = np.array([127, 77, 47])
    densidade = 0.16 if nome == "589" else 0.1
    tons = (tom - eixo) * (1 + densidade) + eixo
    return blend(rgb, tons * ganho[:, None], (0.75 if nome != "216" else 0.59) * k)


def alisar(q, o, k, vezes):
    from scipy.sparse import csr_matrix

    n = len(q)
    arestas = o.data.edges
    el = np.empty(len(arestas) * 2, "i")
    arestas.foreach_get("vertices", el)
    a, b = el.reshape(-1, 2).T
    mat = csr_matrix((np.ones(len(a)), (a, b)), shape=(n, n))
    mat = mat + mat.T
    grau = np.maximum(np.asarray(mat.sum(1)), 1)
    for _ in range(vezes):
        q += (mat @ q / grau - q) * k[:, None] * 0.68


def revisar(nome, o, p, camada):
    cam = vistas[nome][0]
    m = rot(cam)
    q = p @ m.T
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    h = cabelo in o.users_collection

    def g(x, y, w, t):
        return G((u - x) / w, (v - y) / t)

    def mover(dx, dy, x, y, w, t):
        k = g(x, y, w, t) / cam[2]
        q[:, 0] += dx * k
        q[:, 1] += dy * k

    nome_obj = o.name.startswith
    rgba = np.ones((len(p), 4), "f")
    a = o.data.color_attributes[camada]
    a.data.foreach_get("color_srgb", rgba.ravel())
    rgb = rgba[:, :3] * 255
    if nome == "frente":
        if not nome_obj("Íris"):
            mover(0, 0.41, 257, 240, 14, 7)
            mover(0, 0.83, 357, 237, 15, 6)
            mover(0.3, -0.8, 278, 235, 8, 6)
            mover(-0.3, -0.6, 337, 233, 7, 7)
        if nome_obj("Globo"):
            k = g(275, 234, 11, 7) + g(340, 231, 9, 7)
            rgb = blend(rgb, np.array([205, 178, 163]), 0.21 * k)
            rgb *= 1 + 0.078 * (g(255, 239, 14, 5) + g(356, 235, 15, 5))[:, None]
        if nome_obj("Pálpebra inferior"):
            rgb *= 1 + 0.055 * (g(256, 241, 21, 4) + g(358, 238, 22, 4))[:, None]
        if nome_obj("Globo"):
            rgb *= 1 - 0.29 * (g(277, 233, 8, 2.7) + g(337, 230, 7, 3.6))[:, None]
    if nome == "315":
        if h:
            mover(-6, -16, 110, 124, 35, 22)
            mover(-4, 8, 120, 67, 19, 14)
            mover(-5, -8, 195, 58, 69, 34)
            mover(-13, -13, 292, 62, 44, 29)
            mover(7, -3, 338, 103, 38, 24)
            mover(5, 0, 365, 183, 25, 60)
            mover(34, -12, 183, 124, 54, 38)
            mover(-3, -9, 212, 242, 33, 25)
            mover(-8, 2, 251, 250, 26, 14)
            rgb *= 1 - 0.16 * g(226, 203, 60, 65)[:, None]
        else:
            mover(-4, -3, 69, 198, 30, 19)
            mover(-7, 1, 71, 160, 23, 27)
            mover(-5, 1, 112, 209, 25, 17)
            mover(-6, 0, 139, 201, 18, 13)
            mover(1, -4, 76, 245, 29, 13)
            mover(-4, -2, 46, 266, 19, 12)
            mover(-1, -5, 84, 270, 22, 10)
            mover(-5, 1, 69, 287, 18, 12)
            mover(-4, -3, 131, 274, 13, 11)
            mover(-6, 2, 109, 287, 23, 11)
            mover(-4, 2, 121, 302, 18, 12)
            mover(-4, 0, 54, 324, 18, 27)
            if nome_obj("Orelha"):
                mover(1, -9, 275, 239, 45, 25)
                mover(4, -1, 240, 307, 27, 29)
                q[:, 2] += 9 * g(260, 237, 39, 20)
                rgb *= 1 - 0.24 * g(259, 263, 19, 14)[:, None]
            if nome_obj(("Face", "Calota")):
                rgb *= (
                    1
                    - (
                        0.14 * g(104, 207, 23, 15)
                        + 0.24 * g(125, 273, 19, 14)
                        + 0.28 * g(78, 264, 15, 6)
                        + 0.12 * g(230, 297, 32, 21)
                    )[:, None]
                )
            if nome_obj("Globo"):
                rgb *= 1 - 0.55 * g(102, 210, 15, 11)[:, None]
            if nome_obj("Superior"):
                mover(-2, -4, 132, 275, 20, 16)
            if nome_obj("Face"):
                mover(3, -1, 84, 196, 22, 22)
            if nome_obj("Gola"):
                mover(-1, 13, 115, 344, 82, 23)
    if nome == "589":
        if h:
            mover(-6, -9, 177, 54, 72, 26)
            mover(5, 5, 140, 83, 29, 24)
            mover(28, -3, 201, 123, 38, 39)
            mover(-5, -3, 200, 259, 26, 25)
            mover(-7, 3, 282, 62, 34, 18)
            mover(6, -3, 341, 99, 34, 32)
            mover(-7, 14, 304, 333, 69, 46)
            rgb *= 1 - 0.14 * g(244, 205, 51, 70)[:, None]
        else:
            mover(-6, 5, 109, 182, 43, 37)
            mover(-3, 6, 124, 151, 22, 21)
            mover(6, -1, 135, 184, 15, 24)
            mover(1, 5, 105, 204, 16, 10)
            mover(3, 0, 73, 168, 29, 32)
            mover(-11, -2, 25, 207, 28, 21)
            mover(-6, 3, 37, 237, 17, 15)
            mover(1, 5, 40, 264, 17, 13)
            mover(-4, -1, 82, 292, 17, 15)
            mover(-7, 5, 44, 327, 31, 30)
            if nome_obj("Orelha"):
                mover(-9, 6, 256, 287, 56, 44)
                mover(-4, 2, 218, 302, 17, 18)
                rgb *= 1 - (0.22 * g(241, 285, 23, 15) + 0.2 * g(230, 298, 12, 6))[:, None]
            if nome_obj(("Pescoço", "Face", "Calota")):
                rgb *= (
                    1
                    - (0.28 * g(116, 359, 83, 20) + 0.13 * g(183, 336, 62, 32) + 0.26 * g(64, 237, 12, 8))[
                        :, None
                    ]
                )
            if nome_obj("Gola"):
                mover(9, 9, 125, 392, 71, 23)
    if nome == "perfil":
        if h:
            mover(-8, -2, 1244, 137, 19, 34)
            mover(-5, -4, 1250, 214, 19, 24)
            mover(0, 4, 1268, 219, 12, 14)
        if nome_obj(("Superior", "Inferior")):
            mover(-3.5, 0, 1135, 275, 16, 28)
            rgb *= 1 - (0.23 * g(1208, 249, 10, 11) + 0.06 * g(1181, 271, 24, 6))[:, None]
        if nome_obj("Face"):
            rgb *= 1 - (0.10 * g(1185, 244, 10, 9) + 0.26 * g(1135, 240, 13, 5))[:, None]
        if nome_obj("Pescoço"):
            rgb *= 1 - 0.2 * g(1193, 344, 51, 16)[:, None]
    if nome == "choque":
        if nome_obj("Pescoço"):
            rgb *= 1 - (0.29 * g(1134, 815, 77, 30) + 0.24 * g(1184, 807, 45, 37))[:, None]
            mover(-2, 0, 1085, 848, 31, 29)
        if nome_obj(("Face", "Calota")):
            rgb *= 1 - 0.12 * g(1156, 808, 46, 17)[:, None]
        if nome_obj("Cavidade"):
            rgb += np.array([26, 18, 12]) * g(1113, 744, 26, 12)[:, None]
        if h:
            rgb *= 1 - 0.18 * g(1245, 828, 74, 39)[:, None]
            if nome_obj(("Arrepio", "Fio elétrico")):
                rgb *= 1 + (0.38 * S((u - 1310) / 65) * S((v - 683) / 62))[:, None]
            mover(0, -9, 1270, 847, 47, 17)
            mover(-7, -9, 1319, 843, 31, 20)
            mover(8, -7, 1350, 813, 32, 36)
        if nome_obj("Inferior"):
            mover(-1, 2, 1097, 749, 26, 10)
    if nome == "216":
        if h:
            mover(1, -9, 214, 154, 47, 20)
            rgb *= 1 + (0.14 * g(187, 80, 83, 50) - 0.18 * g(141, 105, 30, 26))[:, None]
        if nome_obj(("Face", "Calota")):
            rgb = blend(rgb, np.array([228, 142, 109]), 0.36 * g(129, 323, 27, 26))
            rgb *= (
                1
                - (0.23 * g(146, 301, 13, 12) + 0.23 * g(262, 292, 17, 13) + 0.14 * g(201, 385, 67, 19))[
                    :, None
                ]
            )
        if nome_obj("Gola"):
            rgb *= 0.63
            mover(-9, -6, 147, 350, 73, 43)
    if nome in mapas:
        x, y = (q[:, :2] * cam[2] + cam[:2]).T
        dif, cor = local(nome, x, y)
        k = S((q[:, 2] + 80) / 83) * S((392 - y) / 35)
        if nome == "315":
            k *= 1 - 0.78 * g(88, 285, 71, 29)
        if nome == "216":
            k *= 1 - 0.88 * g(194, 306, 117, 77)
        if nome == "589":
            k *= 1 - 0.6 * g(105, 179, 45, 45)
        if nome_obj(("Gola", "Pescoço")):
            k *= 0.14
        q[:, :2] += dif * (k * 0.79 / cam[2])[:, None]
        t = 0.85 if h else 0.76
        if nome_obj(("Íris", "Superior", "Inferior")):
            t = 0.34
        if nome_obj("Gola"):
            t = 0
        rgb += t * cor
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    pele = nome_obj(("Face", "Calota", "Pescoço"))
    if nome == "589":
        if nome_obj(("Face", "Calota")):
            limite = 361 - 0.0013 * (u - 71) ** 2
            q[:, 1] -= S((216 - u) / 35) * 4 * np.logaddexp(0, (v - limite) / 4) / cam[2]
            rgb *= (
                1
                - (0.25 * g(50, 230, 16, 6) + 0.13 * g(92, 259, 6, 23) + 0.10 * g(33, 227, 12, 4))[:, None]
            )
            rgb *= 1 + 0.13 * g(67, 350, 45, 19)[:, None]
        if nome_obj("Sobrancelha"):
            q[:, 2] += 15
            mover(-6, -3, 120, 150, 55, 34)
            rgb *= 0.70
        if nome_obj(("Superior", "Inferior")):
            mover(4, -4, 30, 277, 8, 7)
            rgb *= 1 - 0.38 * g(32, 277, 6, 6)[:, None]
        if nome_obj("Íris"):
            q[:, 2] += 0.5
        if nome_obj("Orelha"):
            rgb *= 1 - (0.24 * g(252, 280, 16, 7) + 0.15 * g(232, 299, 7, 11))[:, None]
        if not h:
            mover(-4, -4, 21, 207, 25, 14)
            mover(1, 3, 39, 223, 17, 13)
            mover(1, -3, 84, 292, 18, 13)
            mover(0, 3, 131, 203, 15, 12)
        else:
            mover(-3, -11, 147, 45, 63, 23)
            mover(9, 0, 388, 209, 24, 60)
    if nome == "315":
        if h:
            mover(-7, -4, 239, 239, 21, 14)
            mover(2, 3, 352, 134, 40, 54)
            mover(1, -8, 117, 128, 42, 23)
        if nome_obj("Orelha"):
            q[:, 2] += 10 * g(275, 242, 37, 24)
            rgb *= 1 - (0.22 * g(277, 249, 25, 10) + 0.18 * g(264, 276, 13, 26))[:, None]
            mover(0, 6, 270, 234, 46, 21)
        if nome_obj(("Face", "Calota")):
            rgb *= 1 - (0.14 * g(88, 261, 15, 5) + 0.12 * g(55, 266, 12, 6))[:, None]
        if not h:
            mover(-2, 4, 58, 241, 23, 11)
            mover(0, 3, 74, 259, 23, 22)
            mover(-3, -2, 134, 276, 17, 16)
            mover(-2, 0, 135, 210, 12, 14)
        if nome_obj("Gola"):
            mover(-4, 7, 127, 361, 77, 25)
        if nome_obj("Superior"):
            mover(0, -2, 113, 280, 35, 10)
    if nome == "216":
        if nome_obj(("Face", "Calota")):
            mover(6, -2, 119, 320, 21, 28)
            mover(2, 6, 206, 381, 41, 22)
            rgb *= 1 - (0.18 * g(143, 309, 18, 13) + 0.17 * g(261, 293, 17, 9))[:, None]
        if nome_obj("Gola"):
            q[:, 0] += (u - 210) * 0.26 / cam[2]
            q[:, 1] += 15 * S((v - 365) / 46) / cam[2]
            rgb *= 0.34 + 0.43 * S((u - 192) / 120)[:, None]
        if not h:
            mover(-4, -1, 151, 314, 15, 11)
            mover(5, 2, 254, 307, 19, 17)
            mover(0, 2, 206, 337, 49, 8)
        if h:
            mover(3, -7, 158, 137, 35, 11)
    if nome == "perfil":
        if h:
            q[:, 1] -= (
                S((u - 1228) / 12)
                * S((1291 - u) / 16)
                * 3
                * np.logaddexp(0, (v - 217 - 0.25 * (u - 1264)) / 3)
                / cam[2]
            )
        if nome_obj(("Superior", "Inferior")):
            rgb *= 1 - 0.21 * g(1171, 259, 26, 16)[:, None]
    if nome == "choque":
        if pele:
            alvo = sample(u, v)
            t = S((v - 757) / 43) * S((alvo[:, 0] - alvo[:, 2] - 32) / 48) * S((alvo[:, 0] - 89) / 45)
            rgb = blend(rgb, alvo, 0.85 * t)
        if h:
            t = S((v - 700) / 62) * S((u - 1230) / 51) * S((68 - (rgb[:, 0] - rgb[:, 2])) / 38)
            rgb = blend(rgb, np.array([107, 60, 34]), 0.76 * t)
        if nome_obj("Gola"):
            mover(-15, -15, 1090, 904, 48, 47)
    if nome in mapas and not nome_obj("Gola"):
        u, v = (q[:, :2] * cam[2] + cam[:2]).T
        ajuste, cor = local(nome, u, v, detalhe)
        peso = S((q[:, 2] + 55) / 65) * S((390 - v) / 31)
        if h:
            rgb = fibra(nome, u, v, rgb)
            peso *= 0.46
        elif nome_obj("Pescoço"):
            peso *= 0.12
        else:
            if nome_obj(("Superior", "Inferior", "Íris", "Globo")):
                cor *= 0.38
            rgb += cor * 0.75
        q[:, :2] += ajuste * (peso * 0.72 / cam[2])[:, None]
    if nome == "589":
        if nome_obj("Sobrancelha"):
            q[:, 2] -= 12
            mover(-1, -4, 113, 151, 50, 33)
        if nome_obj("Face"):
            rgb *= 1 - 0.23 * g(146, 105, 31, 17)[:, None]
        if h:
            mover(2, 6, 202, 116, 31, 22)
        if nome_obj(("Superior", "Inferior")):
            mover(-4, 0, 37, 273, 19, 14)
        if nome_obj("Gola"):
            mover(7, -9, 156, 400, 82, 42)
    if nome == "315":
        if nome_obj("Orelha"):
            rgb *= 1 + 0.16 * g(265, 270, 25, 20)[:, None]
        if nome_obj("Gola"):
            mover(0, -4, 154, 365, 80, 30)
    if nome == "216":
        if nome_obj("Pescoço"):
            rgb *= 0.12
        if nome_obj("Gola"):
            mover(0, -16, 278, 345, 106, 71)
    if nome == "choque":
        if nome_obj("Gola"):
            mover(10, 22, 1105, 893, 72, 56)
        if nome_obj("Pescoço"):
            mover(3, 0, 1074, 881, 41, 36)
        if nome_obj(("Arrepio", "Fio elétrico")):
            k = S((u - 1310) / 48) * S((v - 681) / 58)
            rgb *= 1 + (0.15 * k)[:, None]
    if nome == "frente":
        if nome_obj("Íris"):
            rgb *= 1.05
            rgb += np.array([56, 49, 46]) * (g(261, 223, 1.6, 1.9) + g(361, 219, 1.8, 2.1))[:, None]
        if nome_obj("Globo"):
            rgb *= 1 + 0.09 * (g(267, 233, 11, 6) + g(347, 231, 12, 7))[:, None]
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    if nome == "315":
        if nome_obj(("Superior", "Inferior", "Cavidade")):
            q[:, 0] -= 8 * S((106 - u) / 37) / cam[2]
            if nome_obj("Superior"):
                mover(0, 1.5, 107, 305, 25, 8)
            if nome_obj("Inferior"):
                mover(0, -1.7, 102, 308, 32, 8)
        if nome_obj("Face"):
            rgb *= 1 - (0.13 * g(111, 214, 17, 17) + 0.14 * g(112, 280, 33, 7))[:, None]
        if nome_obj("Globo"):
            rgb *= 1 - 0.37 * g(104, 210, 13, 11)[:, None]
        if h:
            mover(4, 4, 211, 126, 18, 23)
            mover(6, -6, 274, 72, 30, 31)
            mover(-3, -2, 104, 119, 24, 14)
        if nome_obj("Gola"):
            mover(-9, -9, 105, 375, 74, 42)
        if nome_obj("Pescoço"):
            rgb *= 0.77
        if nome_obj("Orelha"):
            mover(2, 2, 239, 284, 21, 34)
            rgb *= 1 - 0.15 * g(274, 254, 16, 10)[:, None]
    if nome == "589":
        if nome_obj(("Superior -", "Inferior -")):
            q[:, 0] += 14 / cam[2]
            q[:, 2] -= 9
        if nome_obj(("Superior", "Cavidade")):
            mover(-6, -1, 33, 275, 20, 16)
            if nome_obj("Superior"):
                rgb *= 0.89
        if nome_obj("Cavidade"):
            rgb *= 0.66
        if nome_obj("Sobrancelha"):
            q[:, 2] -= 4
            mover(-5, -4, 132, 139, 30, 20)
        if not h:
            mover(-4, 0, 119, 190, 24, 27)
            mover(-1, -2, 15, 204, 23, 14)
            mover(-7, -1, 37, 358, 50, 21)
            mover(-5, -1, 186, 373, 51, 29)
            mover(3, -2, 216, 326, 41, 31)
            mover(-3, 2, 278, 262, 38, 24)
            mover(4, 1, 92, 300, 13, 9)
        if nome_obj(("Calota", "Face", "Pescoço")):
            rgb *= 1 - (0.16 * g(107, 358, 79, 13) + 0.12 * g(76, 245, 16, 19))[:, None]
        if nome_obj("Gola"):
            mover(1, -7, 142, 406, 77, 29)
        if nome_obj("Globo"):
            rgb *= 1 - 0.33 * g(103, 166, 10, 15)[:, None]
        if nome_obj("Orelha"):
            rgb *= 1 - (0.14 * g(252, 272, 23, 10) + 0.18 * g(232, 299, 10, 5))[:, None]
        if h:
            mover(-5, 1, 226, 184, 32, 38)
            mover(-4, -2, 332, 80, 38, 25)
            mover(4, 1, 378, 144, 30, 35)
    if nome == "216":
        if nome_obj(("Face", "Calota")):
            mover(4, -2, 121, 322, 12, 23)
            rgb *= 1 - 0.17 * g(132, 301, 18, 18)[:, None]
        if nome_obj("Gola"):
            mover(12, 15, 313, 331, 53, 36)
            mover(3, -5, 134, 341, 40, 38)
            rgb *= 1 + 0.46 * g(321, 380, 36, 73)[:, None]
    if nome == "choque":
        if nome_obj(("Arrepio", "Fio elétrico")):
            baixo = S((u - 1260) / 40) * S((v - 693) / 48)
            rgb = blend(rgb, np.array([145, 88, 55]), baixo * S((rgb[:, 0] - 169) / 45) * 0.82)
            if nome_obj(
                (
                    "Arrepio 09",
                    "Arrepio 10",
                    "Arrepio 11",
                    "Arrepio 13",
                    "Arrepio 14",
                    "Fio elétrico 9 ",
                    "Fio elétrico 10 ",
                    "Fio elétrico 11 ",
                    "Fio elétrico 13 ",
                    "Fio elétrico 14 ",
                )
            ):
                k = S((u - 1270) / 95)
                q[:, 0] -= k * 33 / cam[2]
                q[:, 1] -= k * 20 / cam[2]
        if nome_obj("Coroa"):
            mover(-14, -12, 1328, 797, 86, 58)
        if nome_obj("Gola"):
            mover(-1, -12, 1211, 886, 48, 42)
        if nome_obj("Pescoço"):
            rgb = blend(rgb, np.array([233, 153, 115]), 0.7 * g(1144, 891, 37, 26))
    if nome == "perfil":
        if nome_obj("Coroa"):
            mover(-5, 3, 1253, 210, 17, 19)
            rgb *= 1 - 0.16 * g(1252, 210, 24, 34)[:, None]
        if nome_obj("Pescoço"):
            rgb *= 1 - 0.12 * g(1188, 334, 45, 18)[:, None]
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    if nome == "frente":
        if nome_obj("Íris"):
            rgb *= (
                1
                - (0.12 * g(258, 228, 18, 17) + 0.19 * g(257, 228, 6, 5) + 0.23 * g(357, 223, 6, 5))[
                    :, None
                ]
            )
            rgb += np.array([24, 23, 24]) * g(361, 230, 7, 5)[:, None]
        if nome_obj(("Pálpebra", "Globo", "Face")):
            rgb *= (
                1
                - (0.25 * g(236, 228, 4, 11) + 0.15 * g(279, 235, 5, 6) + 0.13 * g(334, 231, 6, 6))[
                    :, None
                ]
            )
        if nome_obj(("Face", "Calota")):
            mover(4, 1, 198, 301, 24, 41)
            mover(-4, 1, 425, 315, 18, 49)
            rgb *= 1 - (0.17 * g(246, 294, 10, 11) + 0.16 * g(377, 284, 9, 10))[:, None]
        if nome_obj(("Superior", "Inferior")):
            mover(-3, -2, 276, 317, 17, 13)
            mover(3, -1, 352, 310, 19, 16)
    if nome == "589":
        if nome_obj(("Face", "Calota")):
            mover(4, -3, 13, 208, 13, 8)
            mover(-4, 2, 22, 211, 11, 13)
            mover(-5, 1, 101, 142, 21, 18)
            mover(-2, -3, 88, 155, 12, 10)
            rgb = blend(rgb, np.array([244, 164, 134]), 0.74 * g(93, 299, 13, 9))
            rgb *= 1 - 0.15 * g(133, 130, 19, 12)[:, None]
        if nome_obj("Sobrancelha · D"):
            q[:, 2] += 11
            mover(1, -5, 130, 132, 34, 13)
            rgb *= 0.8
        if nome_obj("Cavidade"):
            mover(-4, 1, 32, 273, 18, 14)
        if nome_obj("Superior"):
            mover(0, -1, 39, 274, 17, 11)
        if not h:
            mover(2, 1, 118, 191, 30, 34)
    if nome == "315":
        if nome_obj(("Superior", "Inferior")):
            rgb *= 1 - (0.19 * g(65, 298, 13, 15) + 0.23 * g(138, 281, 9, 13))[:, None]
        if nome_obj("Orelha"):
            q[:, 2] += 5 * g(242, 269, 23, 28)
            mover(-6, -2, 245, 262, 17, 26)
        if nome_obj("Coroa"):
            mover(1, -4, 239, 261, 21, 19)
            q[:, 2] -= 6 * g(246, 263, 18, 24)
        if nome_obj("Face"):
            rgb *= 1 - 0.15 * g(117, 279, 28, 5)[:, None]
    if nome == "216":
        if nome_obj(("Superior", "Inferior")):
            mover(-7, -4, 164, 318, 16, 12)
        if nome_obj("Face"):
            mover(3, 0, 121, 316, 13, 16)
            mover(-3, 0, 132, 332, 12, 14)
        if nome_obj("Cavidade"):
            rgb = blend(rgb, np.array([98, 43, 32]), 0.7 * g(147, 308, 17, 15))
    if nome == "perfil":
        if nome_obj(("Superior", "Inferior")):
            rgb *= 1 + 0.12 * g(1174, 259, 19, 11)[:, None]
            mover(-2, -1, 1184, 259, 14, 17)
        if nome_obj("Face"):
            mover(3, 1, 1088, 224, 21, 12)
            mover(2, -2, 1111, 234, 20, 10)
    if nome == "tres":
        if nome_obj("Sobrancelha"):
            rgb *= 1.14
        if nome_obj("Orelha"):
            mover(-6, 0, 865, 240, 19, 36)
        if nome_obj(("Face", "Calota")):
            mover(0, -1, 687, 371, 39, 22)
    if nome == "susto":
        if nome_obj("Inferior"):
            mover(-1, -3, 314, 768, 55, 19)
        if nome_obj("Superior"):
            mover(-1, 2, 315, 721, 62, 22)
        if h:
            mover(0, 4, 308, 546, 47, 23)
    if nome == "neutra" and nome_obj(("Globo", "Face", "Pálpebra")):
        mover(0, -1.1, 704, 688, 27, 9)
        mover(0, -1.1, 790, 689, 26, 10)
    if nome == "choque":
        if nome_obj(("Superior", "Inferior")):
            rgb *= 1 - 0.12 * g(1138, 715, 13, 13)[:, None]
            mover(0, 4, 1087, 744, 40, 12)
        if nome_obj("Superior"):
            mover(-1, 2, 1097, 706, 34, 15)
        if nome_obj("Arrepio") or nome_obj("Fio elétrico"):
            rgb = blend(rgb, np.array([128, 77, 45]), 0.32 * S((v - 710) / 37) * S((u - 1250) / 57))
        if nome_obj("Pescoço"):
            mover(-5, 0, 1088, 834, 23, 22)
            rgb *= 1 - 0.1 * g(1140, 814, 55, 16)[:, None]
    # Um único deslocamento por região inclui pálpebras, lábio e arcada.
    # Manter as medidas da íris e o enquadramento da frontal.
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    x, y = vistas[nome][1]
    raio = 246 if nome == "choque" else 210
    d, cor = local(nome, u - x + raio, v - y + raio, ajustes)
    k = S((q[:, 2] + 75) / 90)
    if nome == "tres":
        k *= S((368 - v) / 48)
    if nome in mapas:
        k *= S((387 - v) / 40)
        if nome == "315":
            k *= 1 - 0.71 * g(76, 301, 38, 20)
        if nome == "589":
            k *= 1 - 0.45 * g(47, 274, 37, 20)
        if nome == "216":
            k *= 1 - 0.53 * g(122, 324, 22, 25)
        if nome_obj(("Gola", "Pescoço")):
            k *= 0.08
    else:
        d *= 0.9
        if nome == "frente":
            k *= S((168 - np.abs(u - 314)) / 44) * S((389 - v) / 49) * S((v - 22) / 38)
        if nome in ("frente", "neutra", "susto", "tres") and nome_obj("Íris"):
            d *= 0
        if nome == "frente" and nome_obj("Globo"):
            d *= 0.2
    q[:, :2] += d * (0.82 * k / cam[2])[:, None]
    if nome_obj("Íris"):
        cor *= 0.16
    if nome_obj(("Superior", "Inferior")):
        cor *= 0.48
    if nome_obj("Gola"):
        cor *= 0.17
    if h:
        cor *= 0.46
        if nome == "choque":
            cor *= 0.44
    rgb += 0.83 * cor * k[:, None]
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    if nome == "choque":
        if nome_obj(("Arrepio", "Fio elétrico")):
            indice = int(o.name.split(" · ")[0].split()[-1])
            if indice in (9, 10, 11, 12, 13, 14, 23, 24, 25, 29, 30, 32, 33):
                q[:, 0] -= 43 * S((u - 1280) / 110) / cam[2]
                q[:, 1] -= 32 * S((v - 715) / 98) / cam[2]
                q[:, 2] -= 25
        if nome_obj("Inferior"):
            mover(2, -3, 1090, 751, 48, 12)
        if nome_obj("Cavidade"):
            rgb = blend(rgb, np.array([236, 131, 115]), 0.8 * g(1103, 743, 24, 8))
    if nome == "589":
        if nome_obj(("Face", "Calota")):
            alisar(q, o, np.clip(g(21, 209, 21, 17) + g(94, 151, 25, 23), 0, 1), 8)
            mover(-4, 3, 19, 209, 15, 14)
            mover(-3, 0, 35, 248, 17, 12)
            rgb *= 1 - 0.12 * g(29, 243, 22, 9)[:, None]
        if nome_obj("Sobrancelha · D"):
            q[:, 2] -= 1.9
            mover(-6, 6, 142, 120, 22, 14)
            rgb = blend(rgb, np.array([129, 73, 47]), 0.73)
        if nome_obj(("Superior", "Cavidade")):
            mover(4, 0, 29, 273, 18, 16)
        if nome_obj("Cavidade"):
            mover(1, -1, 21, 289, 10, 9)

        if nome_obj("Pescoço"):
            rgb *= 1 - 0.18 * g(125, 364, 71, 12)[:, None]
    if nome == "315":
        if nome_obj(("Face", "Calota")):
            alisar(q, o, np.clip(g(46, 248, 19, 26) + g(70, 187, 33, 33) + g(64, 349, 45, 24), 0, 1), 8)
        if nome_obj(("Superior", "Inferior")):
            mover(-2, 0, 68, 301, 14, 16)
            rgb *= 1 - 0.15 * g(68, 302, 16, 16)[:, None]

    if nome == "216" and nome_obj(("Face", "Calota")):
        alisar(q, o, g(123, 324, 26, 30), 5)
        mover(1, 0, 119, 323, 18, 22)

    if nome == "frente" and nome_obj("Globo"):
        q[:, 2] += 1.2 * g(344, 227, 6, 4)
        rgb *= 1 - 0.22 * (g(345, 225, 9, 4) + g(269, 229, 10, 3))[:, None]
    if nome == "choque":
        if nome_obj("Orelha"):
            q[:, 2] += 12 * g(1286, 776, 28, 41)
        if nome_obj("Inferior"):
            mover(0, -4, 1078, 747, 39, 11)
            rgb *= 0.90
        if nome_obj("Superior"):
            mover(-1, 1, 1098, 706, 38, 14)
        if nome_obj(("Face", "Calota")):
            mover(-6, 0, 1089, 640, 24, 16)
            mover(-3, 1, 1065, 712, 21, 31)
            mover(5, -1, 1129, 593, 33, 17)
        if nome_obj("Fio elétrico"):
            rgb *= 0.89
    if nome == "315":
        if nome_obj(("Superior", "Inferior")):
            mover(-1.1, 0, 66, 296, 12, 18)
        if nome_obj("Sobrancelha · E"):
            q[:, 0] += 5 / cam[2]
        if h:
            mover(-5, -3, 245, 258, 28, 17)
            rgb *= 1 - 0.12 * g(248, 211, 57, 48)[:, None]
        if nome_obj("Face"):
            rgb *= 1 - 0.1 * g(108, 209, 24, 10)[:, None]
    if nome == "589":
        if nome_obj("Sobrancelha · D"):
            mover(-1, 8, 146, 126, 19, 19)
            rgb = blend(rgb, np.array([159, 93, 62]), 0.58)
        if nome_obj("Face"):
            rgb *= 1 - 0.13 * g(122, 153, 27, 6)[:, None]
        if nome_obj("Gola"):
            mover(2, -3, 118, 401, 89, 36)
        if nome_obj("Cavidade"):
            mover(2, -1, 17, 287, 11, 8)
        if h:
            rgb *= 1 - 0.084 * g(240, 195, 37, 63)[:, None]
    if nome == "perfil":
        mover(-3, 0, 1129, 137, 28, 42)
        mover(-4, 0, 1095, 218, 29, 22)
        mover(-2, 0, 1107, 283, 22, 22)
        if h:
            mover(5, 0, 1389, 99, 53, 56)
            mover(-2, 1, 1107, 72, 20, 18)
        if nome_obj(("Superior", "Inferior")):
            rgb *= 1 + 0.13 * g(1180, 259, 11, 13)[:, None]
    if nome == "neutra":
        mover(9, 0, 645, 541, 41, 20)
        mover(-2, 0, 619, 648, 24, 39)
        mover(2, 0, 879, 711, 26, 31)
    if nome == "tres":
        mover(-3, 0, 633, 183, 31, 14)
        mover(-2, 0, 611, 101, 15, 31)
    if nome == "susto":
        if h:
            mover(10, 3, 217, 542, 52, 28)
            mover(-2, 0, 197, 649, 20, 18)
    if nome == "perfil":
        if h:
            mover(1, 7, 1131, 112, 25, 12)
            mover(-1, 6, 1203, 84, 27, 15)
            rgb = blend(rgb, np.array([103, 60, 37]), 0.74 * g(1257, 210, 23, 23))
        if nome_obj(("Face", "Calota")):
            tom = sample(u, v)
            rgb = blend(rgb, tom, 0.88 * g(1246, 262, 34, 21))
            rgb *= 1 - 0.25 * g(1180, 245, 12, 14)[:, None]
        if nome_obj(("Superior", "Inferior")):
            mover(0, -2, 1183, 253, 15, 17)
            rgb *= 1 - 0.20 * g(1188, 242, 14, 12)[:, None]
        if nome_obj("Gola"):
            mover(-10, -8, 1310, 352, 76, 45)
    if nome == "589":
        if nome_obj("Sobrancelha · D"):
            q[:, 2] -= 4
            rgb = blend(rgb, np.array([184, 112, 81]), 0.62)
        if nome_obj("Orelha"):
            q[:, 2] += 5 * g(282, 269, 19, 19)
            mover(0, 4, 280, 270, 29, 14)
        if nome_obj("Face"):
            rgb *= 1 - 0.15 * g(41, 268, 18, 6)[:, None]
        if nome_obj(("Cavidade", "Superior")):
            mover(0, 2, 42, 270, 22, 9)
        if nome_obj("Gola"):
            mover(5, -5, 157, 405, 43, 14)
    if nome == "315":
        if nome_obj("Orelha"):
            q[:, 2] -= 7 * g(244, 269, 14, 27)
            rgb = blend(rgb, np.array([228, 142, 104]), 0.53 * g(244, 267, 13, 23))
        if nome_obj(("Face", "Calota")):
            rgb = blend(rgb, np.array([229, 144, 103]), 0.61 * g(246, 263, 13, 22))
        if nome_obj("Coroa"):
            mover(-3, -3, 243, 262, 25, 14)
        if nome_obj("Gola"):
            rgb *= 0.72
        if nome_obj("Globo"):
            rgb *= 1 - 0.23 * g(102, 207, 14, 12)[:, None]
        if nome_obj("Inferior"):
            mover(0, 1.2, 96, 310, 41, 10)
    if nome == "216":
        if nome_obj("Gola"):
            mover(0, 19, 338, 327, 42, 53)
            mover(0, -9, 309, 333, 20, 38)
        if nome_obj("Cavidade"):
            rgb = blend(rgb, np.array([116, 59, 38]), 0.81 * g(155, 313, 17, 11))
    if nome == "589":
        if nome_obj("Sobrancelha · D"):
            q[:, 2] -= 11
        if nome_obj("Face"):
            linha = 132 + 0.016 * (u - 131) ** 2
            rgb = blend(rgb, np.array([144, 77, 50]), 0.46 * G((v - linha) / 4, (u - 130) / 18))
            rgb = blend(rgb, np.array([201, 112, 90]), 0.73 * g(19, 286, 9, 6))
        if nome_obj("Cavidade"):
            mover(4, 2, 21, 286, 9, 7)
        if nome_obj("Calota"):
            mover(1, -3, 133, 354, 24, 15)
    if nome == "choque":
        if nome_obj("Inferior"):
            rgb = blend(rgb, np.array([233, 197, 188]), 0.39)
        if nome_obj("Cavidade"):
            rgb = blend(rgb, np.array([207, 110, 98]), 0.63 * g(1092, 739, 34, 9))
    if nome == "frente":
        if nome_obj("Inferior"):
            mover(0, -0.56, 313, 332, 46, 8)
        if nome_obj("Superior"):
            mover(0, 0.65, 312, 321, 48, 9)
        if nome_obj("Face"):
            rgb *= 1 - (0.1 * g(251, 296, 11, 7) + 0.12 * g(375, 285, 8, 8))[:, None]
    if nome == "susto":
        if h:
            mover(-2, 6, 282, 542, 39, 27)
        if nome_obj("Pescoço"):
            rgb *= 1 + 0.19 * g(330, 846, 61, 24)[:, None]
    if nome == "589" and nome_obj("Sobrancelha · D"):
        # Curva de expressão sob a franja, presa à testa nas duas pontas.
        coluna = np.arange(len(q)) % 141 / 140
        fila = np.arange(len(q)) // 141 / 22
        arco = np.sin(np.pi * coluna)
        q[:, 0] = (111 + 47 * coluna - cam[0]) / cam[2]
        q[:, 1] = (138 - 9 * arco + 6 * coluna + 10 * (fila - 0.5) * arco - cam[1]) / cam[2]
        q[:, 2] = 54 + 44 * coluna + 22 * arco
        rgb = blend(
            np.array([237, 155, 122]), np.array([129, 67, 40]), 0.81 * arco**0.5 * np.sin(np.pi * fila)
        )
    if nome_obj("Orelha · D") and nome in ("315", "589", "perfil", "choque", "tres"):
        # Relevo da hélice, anti-hélice e concha na face externa da orelha.
        cx, cy, rx, ry = {
            "589": (251, 289, 44, 36),
            "315": (268, 273, 37, 44),
            "perfil": (1308, 238, 38, 43),
            "choque": (1257, 767, 35, 31),
            "tres": (867, 234, 19, 39),
        }[nome]
        ex = (u - cx) / rx
        ey = (v - cy) / ry
        anel = np.hypot(ex + 0.24 * ey, ey)
        fora = S((q[:, 2] - np.quantile(q[:, 2], 0.19)) / 15)
        relevo = (
            4.8 * G((anel - 0.76) / 0.125)
            + 3.6 * G((ex + 0.30) / 0.23, (ey - 0.09) / 0.24)
            - 6.2 * G(ex / 0.46, (ey + 0.1) / 0.44)
        )
        q[:, 2] += fora * relevo
    if nome == "315":
        if nome_obj("Orelha"):
            q[:, 2] += 18 * g(256, 268, 24, 25)
        if nome_obj("Face"):
            q[:, 2] += 6 * g(238, 273, 19, 21)
        if nome_obj("Coroa"):
            q[:, 2] -= 12 * g(246, 262, 14, 13)
    if nome == "216":
        if nome_obj(("Superior", "Inferior")):
            mover(-5, -4, 149, 314, 16, 13)
        if nome_obj("Face"):
            mover(1, 0, 116, 328, 18, 26)
    if nome == "perfil" and nome_obj("Coroa"):
        q[:, 2] += 4 * g(1385, 80, 24, 20)
        mover(-2, 3, 1254, 212, 22, 11)
    if nome == "tres" and nome_obj("Calota"):
        mover(0, -9, 688, 366, 37, 22)
    if nome == "susto" and nome_obj("Inferior"):
        mover(0, -2, 308, 761, 49, 12)
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    # Costura entre rosto e calota na raiz da orelha. A diferença local de
    # profundidade em Defesa era de aproximadamente 14 unidades.
    if nome == "315":
        if nome_obj("Calota"):
            q[:, 2] += 14 * g(242, 268, 26, 22)
        if nome_obj(("Calota", "Face", "Orelha")):
            rgb = blend(rgb, np.array([233, 146, 109]), 0.83 * g(239, 270, 22, 17))
        if nome_obj("Face"):
            q[:, 2] -= 3 * g(243, 270, 19, 15)
        if nome_obj("Orelha"):
            mover(-4, -2, 250, 265, 14, 15)
        if h:
            mover(5, 6, 234, 251, 16, 15)
    if nome == "589":
        if nome_obj("Coroa"):
            q[:, 2] -= 9 * g(292, 270, 16, 17)
        if nome_obj("Calota"):
            q[:, 2] -= 7 * g(125, 351, 28, 16)
        if nome_obj("Face"):
            rgb *= 1 - 0.11 * g(95, 349, 65, 14)[:, None]
    if nome == "perfil":
        if nome_obj("Coroa"):
            q[:, 2] += 12 * g(1368, 80, 28, 29)
            rgb = blend(rgb, np.array([120, 72, 44]), 0.73 * g(1366, 81, 11, 11))
        if nome_obj("Calota"):
            q[:, 2] -= 11 * g(1368, 80, 28, 29)
        if nome_obj("Face"):
            mover(-4, -6, 1137, 121, 16, 16)
    if nome == "216":
        if nome_obj(("Inferior", "Superior")):
            mover(-3, 0, 162, 315, 21, 14)
            rgb = blend(rgb, np.array([153, 100, 79]), 0.65 * g(157, 315, 14, 10))
        if nome_obj("Cavidade"):
            q[:, 2] -= 2 * g(155, 314, 28, 19)
        if nome_obj("Face"):
            k = g(155, 314, 19, 17)
            q[:, 1] -= 0.42 * k * (v - 314 - 0.75 * (u - 155)) / cam[2]
            rgb = blend(rgb, np.array([150, 73, 56]), 0.46 * k)
        if nome_obj("Gola"):
            mover(-5, -4, 340, 345, 35, 34)
    if nome == "frente" and h:
        rgb = blend(rgb, np.array([119, 68, 40]), 0.59 * g(213, 110, 18, 32))
    if nome == "susto" and h:
        mover(4, -3, 208, 549, 37, 22)
    if nome == "589":
        if h:
            mover(6, 1, 228, 122, 29, 39)
            mover(-3, 0, 331, 80, 38, 19)
            rgb *= 1 - (0.14 * g(271, 170, 29, 56) + 0.12 * g(327, 210, 37, 62))[:, None]
        if nome_obj(("Face", "Calota", "Pescoço")):
            k = g(113, 356, 60, 17)
            tom = np.array([204, 120, 82]) - (S((v - 341) / 25)[:, None] * np.array([83, 65, 49]))
            rgb = blend(rgb, tom, 0.69 * k)
        if nome_obj("Face"):
            rgb *= 1 - 0.14 * g(41, 231, 22, 7)[:, None]
        if nome_obj("Gola"):
            mover(0, 7, 160, 396, 62, 20)
        if nome_obj("Globo"):
            rgb *= 1 - 0.14 * g(107, 159, 13, 13)[:, None]
    if nome == "315" and h:
        mover(0, 6, 101, 103, 34, 22)
        rgb *= 1 - 0.16 * g(222, 212, 42, 60)[:, None]
    if nome == "216":
        if h:
            rgb *= 1 - 0.21 * g(211, 139, 55, 19)[:, None]
        if nome_obj("Gola"):
            mover(-5, 2, 328, 350, 57, 40)
        if nome_obj(("Face", "Calota")):
            mover(-2, -2, 136, 340, 23, 18)
    if nome == "choque" and nome_obj(("Arrepio", "Fio elétrico")):
        k = S((u - 1210) / 27) * S((617 - v) / 33)
        rgb = blend(rgb, np.array([194, 132, 83]), 0.35 * k * S((v - 434) / 64))
    if nome == "perfil" and nome_obj("Coroa"):
        rgb = blend(rgb, np.array([123, 75, 45]), 0.77 * g(1364, 76, 18, 17))
    if nome == "315":
        if nome_obj(("Superior", "Inferior")):
            t = np.arange(len(u)) % 19 / 18
            rgb *= 1 - 0.081 * (2 * t[:, None] - 1) ** 6
        if nome_obj("Coroa"):
            mover(-3, 3, 222, 248, 12, 13)
        if nome_obj(("Face", "Calota")):
            mover(-2, 1, 43, 251, 19, 12)
    if nome == "589":
        if nome_obj(("Face", "Calota")):
            mover(-2, -2, 27, 203, 19, 9)
            mover(0, 0.6, 34, 255, 19, 12)
            rgb *= 1 - 0.13 * g(43, 269, 19, 8)[:, None]
        if nome_obj("Superior"):
            mover(-0.6, 0, 42, 271, 19, 12)
    if nome == "216":
        if nome_obj(("Face", "Calota")):
            mover(-1, 1, 139, 337, 26, 29)
        if h:
            mover(1, -5, 213, 148, 46, 19)
            rgb *= 1 + 0.12 * g(209, 124, 32, 8)[:, None]
    if nome == "choque":
        if nome_obj(("Arrepio", "Fio elétrico")):
            k = S((u - 1310) / 78) * S((v - 686) / 72)
            q[:, 0] -= k * 9 / cam[2]
            mover(4, 1, 1370, 516, 21, 23)
            mover(-3, 1, 1142, 533, 22, 27)
        if nome_obj("Superior"):
            # Limite contínuo ao longo da arcada da risada.
            t = np.arange(len(u)) // 19 / 20
            limite = 698 + 0.29 * (u - 1075) + 0.0015 * (u - 1092) ** 2
            q[:, 1] += np.clip(limite - v, -2, 2) * t**6 * 0.49 / cam[2]
            rgb *= 1 + 0.067 * t[:, None] ** 5
    if nome == "susto":
        if h:
            mover(7, 3, 213, 547, 47, 25)
            mover(3, 0, 440, 592, 38, 43)
        if nome_obj("Inferior"):
            mover(0, -1.6, 312, 765, 47, 19)
    if nome == "tres":
        if nome_obj("Orelha"):
            mover(-3, 1, 872, 231, 19, 32)
        if nome_obj("Sobrancelha"):
            rgb *= 1.09
    if nome == "perfil" and nome_obj(("Superior", "Inferior")):
        t = np.arange(len(u)) % 19 / 18
        rgb *= 1 - 0.085 * (2 * t[:, None] - 1) ** 6
    q, rgb = detalhes(nome, o, q, rgb)
    if o.name not in partes and o.name not in ("Pescoço", "Gola azul"):
        q, rgb = calibrar(nome, q, rgb, fio=h)
    rgba[:, :3] = np.clip(rgb / 255, 0, 1)
    a.data.foreach_set("color_srgb", rgba.ravel())
    return q @ m
