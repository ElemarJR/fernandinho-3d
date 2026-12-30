"""Coroa, costeletas, linha de implantação e forma dos dentes da arcada."""

import numpy as np
from oficina import S, G, blend, cabelo, vistas, sample


def detalhes(nome, obj, q, rgb):
    if nome not in ("perfil", "susto", "frente", "216", "tres", "589", "315", "choque"):
        return q, rgb
    cam = vistas[nome][0]

    x, y = (q[:, :2] * cam[2] + cam[:2]).T

    def g(cx, cy, w, h):
        return G((x - cx) / w, (y - cy) / h)

    def deslocar(dx, dy, k):
        q[:, 0] += k * dx / cam[2]
        q[:, 1] += k * dy / cam[2]

    se = obj.name.startswith
    if nome == "frente" and se(("Face", "Calota")):
        deslocar(0, 1.2, g(296, 375, 79, 26))
    if nome == "216" and cabelo in obj.users_collection:
        if se(("Coroa", "06", "07")):
            q[:, 2] -= 39 * g(145, 136, 41, 26)
            deslocar(0, -9, g(135, 136, 42, 22))
        if se(("01", "02")):
            deslocar(0, -5, g(209, 163, 43, 17))
    if nome == "216" and se(("Face", "Calota")):
        deslocar(0, 3, g(162, 379, 25, 32) + g(239, 379, 25, 32))
        deslocar(0, 2.5, g(202, 394, 24, 17))
        rgb *= 1 - 0.2 * g(201, 392, 86, 33)[:, None]
    if nome == "216" and se(("Superior", "Inferior")):
        rgb *= 1 - 0.17 * g(190, 325, 78, 24)[:, None]
    if nome == "choque":
        if se("Coroa"):
            q[:, 2] -= 21 * g(1272, 748, 34, 20)
            deslocar(4, -4, g(1280, 744, 28, 19))
        if se("Orelha · D"):
            deslocar(0, -4, g(1226, 790, 11, 9))
            q[:, 2] -= 5 * g(1227, 791, 16, 12)
        if se("Arrepio 18"):
            rgb = blend(
                rgb, sample(x, y), 0.40 * g(1300, 550, 56, 24) * S((196 - sample(x, y)[:, 0]) / 26)
            )
        if se("Superior"):
            t = np.arange(len(x)) // 19 / 20
            u = np.arange(len(x)) % 19 / 18
            contorno = 707 + 0.275 * (x - 1075) + 0.00154 * (x - 1094) ** 2
            ajuste = contorno - y - 0.46 * (2 * u - 1) ** 4
            deslocar(0, 1, np.clip(ajuste, -6, 5) * S((t - 0.74) / 0.25))
            rgb = blend(rgb, np.array([235, 218, 202]), 0.59 * S((t - 0.70) / 0.26))
        if se("Inferior"):
            deslocar(0, 2.5, g(1085, 742, 56, 19))
            rgb *= 1 + 0.12 * g(1085, 744, 59, 13)[:, None]
        if se(("Face", "Calota")):
            deslocar(-4, 4, g(1097, 810, 38, 32))
            rgb *= 1 - 0.18 * g(1162, 797, 91, 36)[:, None]
        if se("Orelha · D"):
            deslocar(3, 1, g(1248, 770, 45, 46))
        if se(("Arrepio", "Fio elétrico")):
            rgb *= 1 + 0.045 * g(1301, 530, 97, 76)[:, None]
            deslocar(-6, 6, g(1385, 775, 35, 23))
            deslocar(-2, -5, g(1441, 738, 26, 21))
            deslocar(6, 5, g(1291, 480, 22, 41))
            deslocar(0, -7, g(1318, 815, 64, 32))
    if nome == "tres" and se(("Calota", "Face")):
        deslocar(0, -3, g(701, 329, 19, 14))
    if nome == "589" and se("Sobrancelha"):
        deslocar(-1, -3, g(107, 178, 52, 57))
        rgb *= 0.79
    if nome == "315" and se(("Superior", "Inferior")):
        deslocar(1, 2, g(97, 298, 42, 16))
    if nome == "choque" and cabelo in obj.users_collection:
        rgb = blend(rgb, np.array([165, 103, 64]), 0.83 * g(1310, 521, 21, 26) * S((rgb[:, 0] - 161) / 42))
        if se("Coroa"):
            deslocar(-2, -5, g(1275, 741, 22, 10))
    if nome == "tres" and se("Orelha · D"):
        q[:, 2] -= 7 * g(844, 243, 19, 36)
        deslocar(3, 0, g(846, 248, 18, 19))
    if nome == "589" and se("Orelha · D"):
        deslocar(-2, 2, g(239, 307, 35, 25))
        deslocar(-1, -1, g(248, 271, 38, 14))
    if nome == "315" and se("Orelha · D"):
        deslocar(-3, 5, g(245, 304, 29, 22))
    if nome == "589" and se("Face"):
        rgb *= 1 - 0.18 * g(58, 274, 35, 8)[:, None]
    if nome == "315" and se("Orelha · D"):
        q[:, 2] -= 9 * g(249, 272, 21, 25)
    if nome == "susto":
        if cabelo in obj.users_collection:
            peso = S((x - 201) / 30) * S((352 - x) / 32) * S((y - 527) / 26)
            # A risca abre a testa acima da sobrancelha. A franja sobe na raiz.
            linha = np.interp(x, [202, 224, 242, 256, 284, 320, 355], [596, 568, 555, 558, 573, 582, 586])
            desvio = 3 * np.logaddexp(0, (y - linha) / 3)
            q[:, 1] -= peso * desvio * S((626 - y) / 30) / cam[2]
            if se("Coroa"):
                q[:, 2] -= 40 * peso
            deslocar(3, -2, g(277, 529, 41, 22))
            deslocar(-1, 6, g(369, 577, 19, 15))
        if se("Face"):
            rgb = blend(rgb, sample(x, y), 0.79 * g(262, 579, 39, 14))
        if se("Face"):
            deslocar(1, 3, g(346, 788, 28, 14))
            rgb *= 1 + 0.10 * g(307, 809, 59, 23)[:, None]
        if se("Cavidade"):
            rgb *= 1 - 0.21 * g(353, 782, 27, 17)[:, None]
        if se("Inferior"):
            deslocar(-3, 3, g(300, 785, 39, 9))
            q[:, 2] += 2.4
            deslocar(9, 4, g(354, 786, 22, 14))
    if nome == "choque" and se(("Arrepio", "Fio elétrico")):
        alvo = sample(x, y)
        k = S((alvo[:, 0] - alvo[:, 2] - 17) / 18) * S((220 - alvo[:, 0]) / 28)
        rgb = blend(rgb, alvo, 0.62 * k * g(1308, 570, 132, 65))
        rgb *= 1 - 0.07 * g(1325, 542, 111, 57)[:, None]
    if nome == "216" and se("Coroa"):
        q[:, 2] -= 49 * g(219, 153, 58, 31)
        deslocar(0, -18, g(215, 157, 51, 25))
    if nome == "216" and se(("01", "02")):
        deslocar(0, -2, g(225, 166, 32, 22))
        q[:, 2] -= 7 * g(225, 166, 36, 15)
    if nome == "589" and se(("Face", "Calota")):
        rgb *= 1 - 0.14 * g(138, 340, 97, 24)[:, None]
    if nome == "choque" and se("Superior"):
        u = np.arange(len(x)) % 19 / 18
        t = np.arange(len(x)) // 19 / 20
        deslocar(0, -0.85, (2 * u - 1) ** 4 * S((t - 0.8) / 0.2))
        rgb *= 1 - (0.065 * (2 * u - 1) ** 6 + 0.08 * S((t - 0.84) / 0.16))[:, None]
    if nome == "choque" and se("Orelha · D"):
        q[:, 2] -= 7 * g(1222, 785, 14, 17)
    if nome == "perfil" and se("Orelha · D"):
        q[:, 2] -= 5 * g(1297, 267, 27, 14)
        deslocar(1, 3, g(1303, 253, 26, 23))
    if nome == "frente" and se(("Superior", "Inferior")):
        t = np.arange(len(x)) % 19 / 18
        rgb *= 1 - 0.065 * (2 * t[:, None] - 1) ** 6
    if nome == "216" and se("Cavidade"):
        rgb = blend(rgb, np.array([112, 50, 39]), 0.64 * g(153, 318, 26, 10))
    if nome == "216" and se("Face"):
        rgb *= 1 + 0.11 * g(149, 317, 22, 11)[:, None]
    if nome == "589" and se("Sobrancelha"):
        deslocar(2, -2.2, g(110, 162, 40, 25))
        deslocar(-1, 2.1, g(131, 164, 12, 22))
    if nome == "589" and se(("01", "02", "06")):
        deslocar(0, -4, g(143, 111, 52, 19))
    if nome == "susto" and se("Pescoço"):
        rgb *= 1 - 0.22 * g(399, 826, 14, 49)[:, None]
    if nome == "choque" and se("Coroa"):
        deslocar(3, 4, g(1270, 727, 22, 14))
    if nome == "perfil":
        if cabelo in obj.users_collection:
            # Reduzir a espessura da coroa na costeleta. As fibras externas definem a borda.
            k = g(1255, 211, 38, 30)
            q[:, 2] -= 12 * k
            deslocar(2, -6, k)
            deslocar(4, -2, g(1238, 117, 25, 34))
            deslocar(1, 6, g(1209, 77, 27, 22))
            deslocar(-2, 1, g(1110, 86, 12, 21))
            if se("Coroa"):
                deslocar(-4, 2, g(1251, 209, 22, 19))
                q[:, 2] += 10 * g(1256, 211, 26, 19)
            deslocar(0, -7, g(1311, 191, 35, 18))
            rgb = blend(rgb, sample(x, y), 0.61 * g(1220, 95, 46, 22) * S((188 - sample(x, y)[:, 0]) / 52))
        if se(("Superior ", "Inferior ")):
            baixo = se("Inferior")
            n = int(obj.name.split()[1])
            u = np.arange(len(x)) % 19 / 18
            v = np.arange(len(x)) // 19 / 20
            if n > 0:
                limites = (
                    [1111, 1129, 1146, 1161, 1175, 1188, 1202]
                    if not baixo
                    else [1112, 1126, 1141, 1156, 1171, 1187, 1201]
                )
                xx = limites[n - 1] + (limites[n] - limites[n - 1]) * u
                xx += 0.38 * (u - 0.5) * (1 - v)
                fronteira = (
                    284.8 - 2.2 * G((xx - 1146) / 23) - 0.122 * (xx - 1112) - 0.00086 * (xx - 1112) ** 2
                )
                borda = 1.10 * (2 * u - 1) ** 4
                yy = fronteira + (0.24 + borda * 0.36 if baixo else -0.12 - borda)
                yy += (1 - v) * (14 if baixo else -32.5)
                q[:, 0] = (xx - cam[0]) / cam[2]
                q[:, 1] = (yy - cam[1]) / cam[2]
                q[:, 2] -= 10 * S((0.55 - v) / 0.42) * S((1144 - xx) / 23)
                q[:, 2] += 4.6 + 1.1 * np.sin(u * np.pi) - 2.6 * S((xx - 1169) / 19)
                cor = np.array([250, 234, 226])
                tom = (
                    0.83
                    + 0.136 * v
                    - 0.032 * (2 * u - 1) ** 6
                    - 0.104 * v**10
                    - 0.345 * S((xx - 1157) / 25)
                )
                rgb = blend(rgb, cor * tom[:, None], 0.87)
            else:
                q[:, 0] += 6 / cam[2]
                q[:, 2] -= 6
        if se("Face"):
            rgb *= 1 - (0.25 * g(1178, 254, 11, 11) + 0.12 * g(1159, 257, 21, 5))[:, None]
            deslocar(-3, -2, g(1183, 269, 11, 12))
            deslocar(-1, 1, g(1180, 247, 14, 8))
            deslocar(1, 4, g(1135, 337, 33, 18))
            deslocar(-1, -2, g(1098, 216, 23, 16))
        if se("Cavidade"):
            q[:, 2] -= 6 * g(1158, 260, 35, 15)
        if se("Face"):
            deslocar(-3, 0, g(1184, 257, 14, 15))
            deslocar(2, 0, g(1123, 245, 25, 17))
            rgb *= 1 - 0.1 * g(1177, 268, 14, 10)[:, None]
        if se("Coroa"):
            deslocar(6, -4, g(1249, 210, 22, 19))
            deslocar(0, 3, g(1322, 183, 34, 15))
        if se("Orelha · D"):
            deslocar(-1, 2, g(1314, 195, 39, 16))
        if se("Gola"):
            deslocar(-2, 8, g(1321, 346, 62, 24))
        if cabelo in obj.users_collection:
            deslocar(-9, 5, g(1242, 148, 22, 25))
            deslocar(-5, 4, g(1246, 202, 12, 24))
            deslocar(2, 5, g(1206, 92, 33, 17))
            rgb *= 1 + 0.13 * g(1357, 115, 33, 64)[:, None]
    return q, rgb
