"""Corretivos locais das expressões em espaço 3D. Só usados durante a construção."""

import cv2
import numpy as np
from scipy.interpolate import RBFInterpolator
from calibrar import rot
from oficina import sc, ctrl, poses, controles, drive, vistas, S, G, sample, cabelo, blend, tint
from acao import coordenadas
from marcos import ajustes
from lapidar import revisar
from acabamento import ajustar, acabamento, mandibula, unir

chaves = {
    "frente": "Sorriso",
    "tres": "Sorriso lateral",
    "perfil": "Sorriso amplo",
    "susto": "Susto",
    "choque": "Choque",
    "216": "Concentração",
    "315": "Defesa",
    "589": "Impulso",
}


def campo(nome):
    cam, centro = vistas[nome]
    a = np.array(ajustes[nome], float)
    f = RBFInterpolator(a[:, :2], a[:, 2:], smoothing=24)
    grid = np.arange(-300, 301, 2, dtype=float)
    uv = np.stack(np.meshgrid(grid, grid), -1) + centro
    tabela = f(uv.reshape(-1, 2)).reshape(uv.shape).astype("f")

    def avaliar(xy):
        q = (xy - centro + 300) / 2
        q = np.pad(q.astype("f"), ((0, (-len(q)) % 128), (0, 0)), mode="edge")
        return cv2.remap(
            tabela, q.reshape(-1, 128, 2), None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE
        ).reshape(-1, 2)[: len(xy)]

    return avaliar


# Resíduos médios de silhueta em nove faixas horizontais, da franja à mandíbula.
bordas = {
    "frente": (44, 331, [2, -2, -4, -1, 4, -1, -11, -6, 1], [2, 6, 6, 12, 11, 10, 8, 1, 2]),
    "neutra": (538, 797, [1, -11, -7, -11, -10, -7, -10, -9, -6], [-10, -12, -1, 6, 3, 0, 2, 5, 6]),
    "tres": (70, 300, [10, 1, -2, 0, -5, -2, -3, -3, -2], [-10, -4, -3, -4, -10, -13, -11, -5, 0]),
    "susto": (537, 791, [1, 6, 9, -3, -12, -6, 2, -4, -9], [2, -3, 2, 7, 8, 5, 1, -1, -4]),
    "choque": (516, 808, [-12, 2, 6, -4, -1, -2, -1, 1, 1], [5, 7, 4, 8, 8, -2, 8, 14, 6]),
}
globos = {}


def adaptar_iris(nome, o, p, m, cam):
    # Superfície do globo em coordenadas locais. Ajustar a calota sem achatá-la.
    direito = o.name.endswith("· D")
    if not direito and nome not in ("neutra", "susto", "tres", "frente"):
        return p
    alvo = {
        "315": (114.2, 208.7, 7.05, 10, -0.1),
        "perfil": (1150.7, 186, 5.4, 10.1, -0.08),
        "589": (106, 178, 5.5, 13.3, 0.49),
    }
    alvo.update(
        neutra=(791, 676, 10.7, 10.45, 0) if direito else (705, 676, 10.5, 10.6, 0),
        susto=(313.4, 651.5, 8.9, 9.9, 0.58) if direito else (246.2, 646.9, 9.1, 9.1, 0),
        tres=(726, 193, 9.3, 9.9, 0) if direito else (651.6, 199, 8.8, 9.1, -0.08),
        frente=(356.9, 222.9, 11.32, 11.25, 0) if direito else (257.5, 226.8, 11.29, 11.25, 0),
    )
    if nome not in alvo:
        return p
    t = p @ m.T
    if o.name.startswith("Globo"):
        globos[nome] = t.copy()
        return p
    if not o.name.startswith("Íris"):
        return p
    cx, cy, rx, ry, ang = alvo[nome]
    s = np.linspace(-np.pi / 2, np.pi / 2, 79)
    tx, ty = np.meshgrid(rx * np.sin(s), np.linspace(-ry, ry, 51))
    ty *= np.cos(s)
    q = np.c_[
        cx + tx.ravel() * np.cos(ang) - ty.ravel() * np.sin(ang),
        cy + tx.ravel() * np.sin(ang) + ty.ravel() * np.cos(ang),
    ]
    g = globos[nome]
    xy = g[:, :2] * cam[2] + cam[:2]

    def termos(x):
        a, b = (x - [cx, cy]).T / 20
        return np.stack((a * 0 + 1, a, b, a * b, a * a, b * b), -1)

    peso = np.exp(-np.sum(((xy - [cx, cy]) / 14) ** 2, axis=1))
    ajuste = np.linalg.lstsq(termos(xy) * peso[:, None], g[:, 2] * peso, rcond=None)[0]
    z = termos(q) @ ajuste + 1.18
    erro = g[:, 2] - termos(xy) @ ajuste
    local = np.sum(((xy - [cx, cy]) / [rx, ry]) ** 2, axis=1) < 1.1
    z += np.max(erro[local]) + 0.46
    # Distância livre entre a superfície da íris e a pálpebra.
    z -= {"315": 1.3, "perfil": 1.4, "neutra": 1.3}.get(nome, 0)
    return np.c_[(q - cam[:2]) / cam[2], z] @ m


def forma(nome, o, p, campo):
    cam = vistas[nome][0]
    m = rot(cam)
    t = p @ m.T
    xy = t[:, :2] * cam[2] + cam[:2]
    dif = campo(xy)
    if nome == "589":
        dif *= 0.49
    if nome == "216":
        dif *= 0.55
    # Garantir continuidade entre pele, dentes e borda da abertura oral.
    if o.name.startswith(("Gola", "Pescoço")):
        dif *= 0.28
    x, y = xy.T
    if nome == "perfil":
        dif[:, 1] -= 4.6 * G((x - 1104) / 21, (y - 221) / 10)
        dif[:, 1] += 3.6 * G((x - 1125) / 15, (y - 246) / 9)
        dif[:, 0] += 2.1 * G((x - 1121) / 12, (y - 236) / 11)
        dif[:, 1] += 3.4 * G((x - 1168) / 14, (y - 275) / 7)
    if nome == "frente":
        dif[:, 0] -= np.sign(x - 314) * 8 * G((abs(x - 314) - 66) / 26, (y - 368) / 24)
        dif[:, 1] -= 4 * G((x - 315) / 24, (y - 384) / 12)
        dif[:, 1] += 2.15 * G((x - 353) / 10, (y - 313) / 9)
        dif[:, 1] -= 1.56 * G((x - 294) / 16, (y - 321) / 6)
    if nome == "tres":
        dif[:, 0] += 3.5 * G((x - 710) / 18, (y - 240) / 12)
        dif[:, 1] -= 2.4 * G((x - 687) / 22, (y - 243) / 13)
    if o.name == "Gola azul":
        dif[:, 1] += 22
        dif[:, 0] += (210 - x if nome.isdigit() else vistas[nome][1][0] - x) * 0.08
    if nome == "frente":
        dif[:, 0] += 14 * G((x - 201) / 25, (y - 261) / 47) + 7 * G((x - 241) / 43, (y - 348) / 38)
        dif[:, 0] -= 6 * G((x - 410) / 22, (y - 307) / 26)
        dif[:, 1] -= 15 * G((x - 211) / 21, (y - 272) / 30)
        dif[:, 1] -= 9 * G((x - 424) / 21, (y - 267) / 26)
        dif[:, 1] -= 8 * G((x - 276) / 27, (y - 383) / 13)
        dif[:, 1] += 3 * G((x - 315) / 24, (y - 389) / 12)
        dif[:, 0] += 10 * G((x - 178) / 40, (y - 147) / 45)
        dif[:, 0] -= 7 * G((x - 453) / 38, (y - 139) / 40)
    if nome == "perfil":
        dif[:, 0] += 31 * G((x - 1123) / 60, (y - 79) / 38)
        dif[:, 1] += 12 * G((x - 1162) / 57, (y - 59) / 23)
        dif[:, 1] += 9 * G((x - 1270) / 71, (y - 49) / 35)
        dif[:, 0] += 4 * G((x - 1082) / 33, (y - 238) / 23)
        dif[:, 0] -= 6 * G((x - 1266) / 42, (y - 204) / 49)
        dif[:, 1] += 10 * G((x - 1239) / 47, (y - 310) / 35)
        dif[:, 1] += 6 * G((x - 1182) / 39, (y - 351) / 28)
        dif[:, 1] -= 5 * G((x - 1132) / 49, (y - 361) / 17)
        if o.name == "Pescoço":
            dif[:, 0] += 26 * G((x - 1170) / 45, (y - 390) / 65)
    if nome == "tres":
        dif[:, 0] += 6 * G((x - 637) / 23, (y - 240) / 30) + 5 * G((x - 666) / 24, (y - 335) / 29)
        dif[:, 1] += 6 * G((x - 714) / 34, (y - 360) / 29)
        dif[:, 0] -= 4 * G((x - 820) / 22, (y - 219) / 23)
        dif[:, 1] -= 7 * G((x - 824) / 35, (y - 222) / 23)
        if o.name == "Pescoço":
            dif[:, 0] += 17 * G((x - 701) / 43, (y - 372) / 71)
    if nome == "perfil":
        u, v = (xy + dif).T
        pele = o.name.startswith(("Face", "Calota"))
        if cabelo in o.users_collection:
            dif[:, 0] += (
                10 * G((u - 1115) / 43, (v - 101) / 29)
                + 10 * G((u - 1130) / 40, (v - 54) / 12)
                - 11 * G((u - 1372) / 51, (v - 290) / 51)
            )
            dif[:, 1] += 12 * G((u - 1348) / 62, (v - 39) / 44) - 6 * G((u - 1224) / 42, (v - 31) / 29)
            dif[:, 0] -= 6 * G((u - 1390) / 61, (v - 74) / 42)
            if o.name.startswith(("05", "06", "07")):
                dif[:, 1] += 22 * G((u - 1135) / 57, (v - 59) / 42)
        if o.name == "Pescoço":
            dif[:, 0] -= 16 + 3 * G((v - 331) / 28)
        if o.name.startswith("Orelha"):
            p = p + m[2] * 14.0
            dif[:, 0] -= 6.5
            dif[:, 1] -= 3.8
        if pele or o.name.startswith(
            ("Globo", "Íris", "Pálpebra", "Sobrancelha", "Inferior", "Superior", "Cavidade")
        ):
            dif[:, 0] -= 15.9 * G((u - 1110) / 22, (v - 211) / 20) + 4.5 * G(
                (u - 1110) / 12, (v - 184) / 13
            )
            dif[:, 0] -= 3 * G((u - 1084) / 17, (v - 230) / 8)
            dif[:, 0] += 4 * G((u - 1092) / 15, (v - 252) / 7)
            dif[:, 1] -= 1.5 * G((u - 1088) / 15, (v - 238) / 12)
            dif[:, 0] -= 12.5 * G((u - 1116) / 36, (v - 316) / 21)
            dif[:, 0] -= 6 * G((u - 1112) / 31, (v - 345) / 17)
            dif[:, 1] += 5 * G((u - 1119) / 24, (v - 348) / 10) - 9 * G((u - 1160) / 32, (v - 362) / 16)
            dif[:, 1] -= 6 * G((u - 1227) / 55, (v - 342) / 24)
            dif[:, 0] += 3.8 * G((u - 1111) / 11, (v - 282) / 6)
            dif[:, 1] += 0.21 * (v - 189) * G((u - 1160) / 29, (v - 188) / 18)
            dif[:, 0] += 4 * G((u - 1181) / 15, (v - 261) / 10)
    u, v = (xy + dif).T
    if nome == "perfil":
        if o.name.startswith("03"):
            dif[:, 0] += 17 * G((u - 1142) / 38, (v - 50) / 30)
            dif[:, 1] += 10 * G((u - 1141) / 37, (v - 50) / 20)
        if o.name.startswith("08"):
            dif[:, 1] -= 11 * S((v - 88) / 30)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 17 * G((u - 1287) / 39, (v - 176) / 64) + 9 * G((u - 1320) / 36, (v - 329) / 33)
        if o.name.startswith("Orelha"):
            dif[:, 0] += 5.5
            dif[:, 1] += 6.5
        if o.name == "Pescoço":
            dif[:, 0] += 4 * G((u - 1174) / 36, (v - 377) / 36)
        if o.name == "Gola azul":
            dif[:, 0] -= 24
        if o.name.startswith(
            ("Face", "Calota", "Pálpebra", "Globo", "Íris", "Cavidade", "Superior", "Inferior")
        ):
            dif[:, 0] -= 5.3 * G((u - 1116) / 18, (v - 199) / 11) + 3 * G((u - 1086) / 17, (v - 246) / 9)
            dif[:, 0] -= 3 * G((u - 1105) / 20, (v - 266) / 10)
            dif[:, 0] -= 3 * G((u - 1159) / 23, (v - 185) / 18)
            dif[:, 1] += 3.8 * G((u - 1128) / 32, (v - 354) / 18)
            dif[:, 1] += 3.2 * G((u - 1175) / 12, (v - 269) / 11)
            dif[:, 1] += -2.2 * G((u - 1176) / 23, (v - 247) / 10)
            dif[:, 1] += 2 * G((u - 1151) / 11, (v - 177) / 7)
            dif[:, 0] += 2 * G((u - 1104) / 21, (v - 348) / 12)
            dif[:, 0] -= 2 * G((u - 1093) / 27, (v - 222) / 7)
    if nome == "susto":
        if cabelo in o.users_collection:
            dif[:, 0] += 19 * G((u - 185) / 36, (v - 694) / 41)
        else:
            dif[:, 1] -= 1.6 * G((u - 263) / 34, (v - 782) / 11)
            dif[:, 1] += 2 * G((u - 272) / 30, (v - 744) / 11)
            dif[:, 0] += 2.8 * G((u - 213) / 31, (v - 652) / 23)
            dif[:, 1] += 2 * G((u - 247) / 29, (v - 646) / 21)
            dif[:, 1] += 1.5 * G((u - 313) / 24, (v - 642) / 20)
    if nome == "perfil":
        if cabelo in o.users_collection:
            dif[:, 1] += 7 * G((u - 1283) / 38, (v - 196) / 32) - 10 * G((u - 1152) / 20, (v - 69) / 20)
            dif[:, 0] -= 12 * G((u - 1321) / 34, (v - 318) / 34)
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 3
            p = p + m[2] * 4
        if o.name.startswith(("Face", "Calota")):
            dif[:, 0] -= 13 * G((u - 1305) / 33, (v - 280) / 26)
        if o.name == "Pescoço":
            dif[:, 0] += 6 * G((u - 1298) / 38, (v - 316) / 42)
        if o.name.startswith(("Face", "Calota", "Globo", "Íris", "Pálpebra")):
            dif[:, 0] += 2 * G((u - 1147) / 11, (v - 181) / 14)
            dif[:, 1] += 3 * G((u - 1172) / 14, (v - 178) / 16)
        if o.name.startswith(("Superior", "Inferior")):
            dif[:, 0] += 2.2 * G((u - 1115) / 13, (v - 280) / 13)
    if nome == "choque":
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 19 * G((u - 1271) / 28, (v - 673) / 42)
            dif[:, 1] -= 4 * G((u - 1234) / 49, (v - 745) / 27)
        if o.name.startswith("Orelha"):
            dif[:, 0] += 3
            dif[:, 1] -= 4
        if o.name == "Pescoço":
            dif[:, 0] += 43 * G((u - 1051) / 62, (v - 873) / 61)
            dif[:, 0] -= 12 * G((u - 1228) / 37, (v - 858) / 66)
        if o.name == "Gola azul":
            dif[:, 0] += 38
            dif[:, 1] -= 24
        if o.name.startswith(("Face", "Calota")):
            dif[:, 0] -= 13 * G((u - 1284) / 47, (v - 810) / 34)
            dif[:, 1] -= 10 * G((u - 1240) / 47, (v - 815) / 19)
    if nome == "perfil":
        if o.name.startswith("Superior"):
            dif[:, 1] -= 1.26 * G((u - 1165) / 23, (v - 252) / 11)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 10 * G((u - 1273) / 25, (v - 196) / 24)
            dif[:, 0] += 6 * G((u - 1254) / 17, (v - 219) / 11)
        if o.name.startswith("Calota"):
            dif[:, 1] -= 23 * G((u - 1320) / 38, (v - 269) / 33)
        if o.name.startswith("Orelha"):
            dif[:, 0] += 2.2
            p = p + m[2] * 3
    if nome == "susto":
        if cabelo in o.users_collection:
            dif[:, 0] -= 7 * G((u - 208) / 22, (v - 687) / 29)
            if o.name.startswith(("01", "02", "03")):
                dif[:, 1] += 8 * G((u - 321) / 78, (v - 566) / 29)
        if o.name.startswith("Íris"):
            dif[:, 0] += np.sign(u - 282) * 2.3
        if o.name.startswith("Inferior"):
            dif[:, 1] += 3 * S((abs(u - 271) - 21) / 22)
    if nome == "choque":
        if o.name.startswith(("Arrepio", "Fio")):
            dif[:, 1] -= 9 * G((u - 1201) / 17, (v - 588) / 16)
            dif[:, 1] += 4 * G((u - 1322) / 48, (v - 812) / 37)
        if o.name == "Gola azul":
            dif[:, 0] += 26
            dif[:, 1] += 18
        if o.name.startswith("Superior"):
            dif[:, 1] += 3.7 * S((v - 695) / 10)
        if o.name.startswith("Inferior"):
            dif[:, 1] += 3.1 * G((u - 1072) / 30, (v - 745) / 12)
    if nome == "315":
        dif[:, 0] += 10 * G((u - 63) / 26, (v - 202) / 21)
        dif[:, 1] += 0.23 * (v - 209) * G((u - 123) / 23, (v - 208) / 17)
        dif[:, 0] += 7 * G((u - 53) / 16, (v - 314) / 17)
        dif[:, 1] += 2 * G((u - 86) / 22, (v - 308) / 15)
        dif[:, 1] += 3 * G((u - 263) / 33, (v - 225) / 18)
        if o.name == "Gola azul":
            dif[:, 1] -= 40
        if cabelo in o.users_collection:
            dif[:, 0] += 6 * G((u - 102) / 37, (v - 124) / 18)
            dif[:, 1] -= 10 * G((u - 154) / 45, (v - 140) / 27)
            dif[:, 0] -= 14 * G((u - 353) / 35, (v - 84) / 26)
    if nome == "216":
        dif[:, 1] -= 1.5 * G((u - 200) / 14, (v - 338) / 9)
        dif[:, 1] += 6 * G((u - 221) / 47, (v - 337) / 24)
        dif[:, 1] += 3 * G((u - 157) / 23, (v - 234) / 29)
        dif[:, 0] += 6 * G((u - 164) / 38, (v - 343) / 30)
        dif[:, 0] += 7 * G((u - 102) / 37, (v - 147) / 50)
        if o.name == "Gola azul":
            dif[:, 1] -= 32
    if nome == "589":
        dif[:, 0] -= 5 * G((u - 51) / 26, (v - 183) / 30)
        dif[:, 1] += 10 * G((u - 48) / 34, (v - 186) / 14)
        dif[:, 1] -= 9 * G((u - 36) / 42, (v - 361) / 18)
        dif[:, 0] += 4 * G((u - 21) / 20, (v - 266) / 26)
        if o.name.startswith("Orelha"):
            dif[:, 0] += 10
        if cabelo in o.users_collection:
            dif[:, 0] += 17 * G((u - 192) / 25, (v - 222) / 49)
            dif[:, 1] += 13 * G((u - 230) / 44, (v - 248) / 42)
            dif[:, 0] += 10 * G((u - 112) / 32, (v - 82) / 24)
            dif[:, 1] += 12 * G((u - 143) / 41, (v - 84) / 22)
        if o.name == "Gola azul":
            dif[:, 1] -= 17
    if nome == "216":
        dif[:, 0] += 6 * G((u - 169) / 44, (v - 292) / 75)
        dif[:, 0] += 8 * G((u - 72) / 41, (v - 128) / 28)
        dif[:, 1] -= 2.4 * G((u - 200) / 16, (v - 322) / 19)
        dif[:, 1] -= 2.4 * G((u - 210) / 43, (v - 325) / 11)
        dif[:, 1] -= 6 * G((u - 230) / 59, (v - 168) / 36)
        dif[:, 0] += 6 * G((u - 146) / 30, (v - 329) / 28)
    if nome == "315":
        dif[:, 0] += 10 * G((u - 79) / 23, (v - 221) / 9)
        dif[:, 1] += 5 * G((u - 60) / 26, (v - 258) / 9)
        dif[:, 1] -= 4 * G((u - 81) / 40, (v - 293) / 11)
        dif[:, 1] -= 2.3 * G((u - 121) / 17, (v - 198) / 14)
        dif[:, 0] -= 4.7 * G((u - 116) / 20, (v - 212) / 19)
        if o.name.startswith("Orelha"):
            dif[:, 0] += 12 * G((v - 307) / 29)
            dif[:, 1] -= 4
        if cabelo in o.users_collection:
            dif[:, 1] -= 9 * G((u - 232) / 20, (v - 263) / 19)
            dif[:, 0] += 11 * G((u - 122) / 40, (v - 92) / 24)
            if o.name.startswith("08"):
                dif[:, 1] -= 18
        if o.name == "Gola azul":
            dif[:, 1] += 19
            dif[:, 0] -= 27
    if nome == "589":
        if o.name.startswith(("Face", "Íris", "Globo", "Pálpebra", "Sobrancelha")):
            dif[:, 0] += 2.5 * G((u - 136) / 23, (v - 172) / 24)
            dif[:, 1] -= 6 * G((u - 121) / 22, (v - 214) / 16)
            dif[:, 0] += 5 * G((u - 96) / 13, (v - 204) / 24)
            dif[:, 0] += 3 * G((u - 114) / 26, (v - 113) / 26)
            dif[:, 0] -= 8 * G((u - 67) / 23, (v - 231) / 12)
            if o.name.startswith("Sobrancelha"):
                dif[:, 1] -= 14
        if o.name.startswith("Orelha"):
            dif[:, 0] += 13 * G((u - 222) / 26, (v - 291) / 33)
            dif[:, 1] -= 5
        if cabelo in o.users_collection:
            dif[:, 1] += 9 * G((u - 255) / 31, (v - 254) / 25)
            dif[:, 0] += 10 * G((u - 209) / 21, (v - 161) / 21)
        if o.name == "Pescoço":
            dif[:, 0] += 19
    if nome == "589" and o.name.startswith("Sobrancelha"):
        # Arco compacto, acompanha a inclinação da cabeça.
        s = np.clip((abs(p[:, 0]) - 8) / 76, 0, 1)
        h = np.arange(len(p)) // 141
        dif[:, 0] = 121 + 49 * s - x
        dif[:, 1] = 134 - 19 * np.sin(s * 2.6) + 10 * s + 6 * h / max(h) - y
    if nome == "315":
        if o.name == "Gola azul":
            dif[:, 0] += 17
        dif[:, 1] += 11 * G((u - 117) / 32, (v - 99) / 31)
        dif[:, 1] += 8 * G((u - 300) / 43, (v - 74) / 33)
    if nome == "216":
        dif[:, 0] -= 6 * G((u - 157) / 33, (v - 312) / 37)
        dif[:, 1] += 3.1 * G((u - 223) / 28, (v - 326) / 16)
    u, v = (xy + dif).T
    if nome == "neutra":
        if o.name.startswith(("Face", "Íris", "Globo", "Pálpebra")):
            lado = np.sign(u - 748)
            dif[:, 1] -= 0.063 * (v - 677) * G((abs(u - 748) - 43) / 33, (v - 678) / 21)
            if o.name.startswith("Íris"):
                dif[:, 0] -= 1.65 * lado + 0.119 * (u - 748 - 45 * lado)
                dif[:, 1] -= 0.062 * (v - 676)
        dif[:, 0] += 7 * G((u - 615) / 35, (v - 595) / 43) - 3.8 * G((u - 887) / 36, (v - 598) / 31)
        dif[:, 0] += 6.1 * G((u - 634) / 30, (v - 771) / 38) - 4 * G((u - 854) / 34, (v - 770) / 31)
        dif[:, 1] -= 5.2 * G((u - 750) / 52, (v - 848) / 19)
        if o.name.startswith("Gola"):
            dif[:, 1] += 15
    if nome in ("frente", "neutra", "susto", "216") and cabelo in o.users_collection:
        if o.name.startswith(("07", "05", "06")):
            dif[:, 0] += 9
            dif[:, 1] += 3
        if o.name.startswith(("01", "02", "03")):
            if nome == "susto":
                dif[:, 1] += 9 * G((u - 284) / 81, (v - 560) / 36)
            if nome == "frente":
                dif[:, 1] += 7 * G((u - 255) / 51, (v - 115) / 42)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 9 * G((v - (555 if nome == "susto" else 116)) / 49)
    if nome in ("frente", "216"):
        c = 311 if nome == "frente" else 204
        dif[:, 1] += 3.1 * G((u - c + 39) / 13, (v - 303) / 10)
        dif[:, 0] -= np.sign(u - c) * 1.1 * G((abs(u - c) - 66) / 22, (v - 348) / 22)
        if nome == "frente":
            dif[:, 0] += 7 * G((u - 199) / 25, (v - 249) / 36)
            dif[:, 0] -= 6 * G((u - 419) / 25, (v - 270) / 38)
            if o.name == "Gola azul":
                dif[:, 1] -= 19
        else:
            dif[:, 1] -= 3.8 * G((u - 212) / 36, (v - 322) / 14)
            dif[:, 0] -= 6 * G((u - 83) / 30, (v - 174) / 32)
    if nome == "tres":
        if o.name.startswith("Coroa"):
            dif[:, 1] += 9 * G((u - 841) / 34, (v - 195) / 30)
        dif[:, 0] += 4 * G((u - 664) / 32, (v - 346) / 36)
        dif[:, 0] += 5 * G((u - 665) / 21, (v - 212) / 19)
    if nome == "perfil":
        dif[:, 0] -= 1.1 * G((u - 1149) / 7, (v - 196) / 7)
        dif[:, 1] += 0.82 * G((u - 1149) / 11, (v - 177) / 10)
        if o.name.startswith("Coroa"):
            dif[:, 1] -= 5 * G((u - 1258) / 20, (v - 227) / 19)
            dif[:, 0] -= 6 * G((u - 1250) / 32, (v - 156) / 48)
        if o.name.startswith("Têmpora"):
            dif[:, 0] -= 4
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 3
    if nome == "susto":
        if o.name.startswith("Inferior"):
            dif[:, 1] += 0.74
        if o.name.startswith("Superior"):
            dif[:, 1] += 0.0
        if o.name.startswith(("Globo", "Íris", "Pálpebra", "Face")):
            dif[:, 1] += 0.16 * (v - 659) * G((u - 237) / 23, (v - 658) / 25)
            dif[:, 0] += 3.1 * G((u - 217) / 11, (v - 649) / 26)
    u, v = (xy + dif).T
    if nome == "perfil":
        if o.name.startswith("Íris"):
            dif[:, 0] += 1.2
        if o.name.startswith(("Globo", "Íris", "Pálpebra", "Face")):
            dif[:, 0] -= 2 * G((u - 1149) / 7, (v - 188) / 6)
            dif[:, 1] -= 1.6 * G((u - 1149) / 10, (v - 196) / 6)
        if o.name.startswith(("Têmpora", "Coroa")):
            dif[:, 0] -= 5.7 * G((u - 1245) / 18, (v - 218) / 31)
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 3.4
    if nome in ("neutra", "frente", "susto", "216"):
        cx, cy = {"neutra": (675, 554), "frente": (235, 95), "susto": (231, 546), "216": (127, 112)}[nome]
        if cabelo in o.users_collection:
            if o.name.startswith(("05", "06", "07")):
                dif[:, 0] += 9.2 * G((u - cx) / 31, (v - cy) / 52)
                dif[:, 1] += 4
            if o.name.startswith("Coroa"):
                dif[:, 1] += 16 * G((u - cx) / 30, (v - cy) / 46)
            if o.name.startswith(("02", "01")):
                dif[:, 0] -= 9 * G((u - cx) / 31, (v - cy) / 53)
        if nome == "frente":
            dif[:, 0] += 5 * G((u - 221) / 29, (v - 310) / 23)
            dif[:, 0] += 6 * G((u - 342) / 28, (v - 373) / 29)
            dif[:, 1] += 5 * G((u - 247) / 40, (v - 326) / 38)
    if nome == "susto":
        if o.name.startswith("Coroa"):
            dif[:, 0] += 10 * G((u - 412) / 24, (v - 697) / 36)
    if nome == "choque":
        if o.name.startswith("Orelha"):
            dif[:, 1] += 4.8
        if o.name.startswith("Gola azul"):
            dif[:, 1] -= 14
        if o.name.startswith("Pescoço"):
            dif[:, 0] += 10 * G((u - 1077) / 36, (v - 898) / 17)
        if o.name.startswith("Coroa"):
            dif[:, 0] += 9 * G((u - 1228) / 20, (v - 830) / 25)
        if o.name.startswith("Superior"):
            dif[:, 1] -= 1.9 * G((v - 715) / 12)
        if o.name.startswith("Inferior"):
            dif[:, 1] += 2.8 * G((u - 1084) / 24, (v - 738) / 12)
        if o.name.startswith(("Arrepio", "Fio elétrico")):
            dif[:, 1] += 6 * G((u - 1328) / 40, (v - 813) / 24)
            dif[:, 1] -= 6 * G((u - 1201) / 16, (v - 583) / 10)
    if nome == "589":
        if o.name.startswith(("Face", "Íris", "Pálpebra", "Globo")):
            dif[:, 0] += 3 * G((u - 139) / 15, (v - 168) / 14)
            dif[:, 1] -= 3 * G((u - 134) / 15, (v - 156) / 8)
            dif[:, 1] += 4 * G((u - 104) / 18, (v - 207) / 12)
        dif[:, 0] -= 7 * G((u - 44) / 21, (v - 237) / 18)
        dif[:, 1] += 6 * G((u - 36) / 22, (v - 220) / 16)
        dif[:, 0] += 5 * G((u - 12) / 13, (v - 207) / 17)
        dif[:, 0] -= 5 * G((u - 29) / 31, (v - 275) / 14)
        dif[:, 1] -= 6 * G((u - 43) / 29, (v - 358) / 19)
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 4
        if cabelo in o.users_collection:
            dif[:, 1] += 13 * G((u - 167) / 48, (v - 40) / 20)
            dif[:, 0] -= 7 * G((u - 392) / 53, (v - 118) / 48)
    if nome == "315":
        if cabelo in o.users_collection:
            dif[:, 0] += 7 * G((u - 94) / 42, (v - 118) / 28)
            dif[:, 1] += 6 * G((u - 119) / 34, (v - 109) / 28)
        if o.name.startswith("Íris"):
            dif[:, 0] += 2.3
        if o.name.startswith(("Pálpebra", "Globo", "Face", "Íris")):
            dif[:, 0] -= 3 * G((u - 111) / 12, (v - 202) / 11)
            dif[:, 0] += 3 * G((u - 103) / 21, (v - 214) / 12)
        dif[:, 0] += 6 * G((u - 67) / 17, (v - 200) / 13)
        dif[:, 0] += 5 * G((u - 98) / 32, (v - 275) / 18)
    if nome in ("susto", "neutra", "frente", "216") and cabelo in o.users_collection:
        cx, cy = {"neutra": (656, 550), "frente": (218, 86), "susto": (239, 548), "216": (125, 108)}[nome]
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 12 * G((u - cx) / 44, (v - cy) / 30)
            dif[:, 1] -= 12 * G((u - cx) / 40, (v - cy) / 36)
        if o.name.startswith(("05", "06")):
            dif[:, 1] += 6 * G((u - cx) / 46, (v - cy) / 35)
        if nome == "susto" and o.name.startswith(("05", "06")):
            dif[:, 0] += 11
            dif[:, 1] += 7
    u, v = (xy + dif).T
    if nome in bordas:
        topo, fim, esq, dir = bordas[nome]
        h = (v - topo) / (fim - topo) * 9 - 0.5
        a = np.arange(9)
        if nome == "choque":
            limite_esq, r = 1142, 1347
        elif nome == "tres":
            limite_esq, r = 680, 828
        else:
            limite_esq, r = vistas[nome][1][0] + np.array([-79, 79])
        dif[:, 0] += np.interp(h, a, esq) * S((limite_esq + 25 - u) / 51) + np.interp(h, a, dir) * S(
            (u - r + 25) / 51
        )
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith(("Face", "Calota")):
            # A linha inferior do maxilar encontra o lóbulo antes da nuca.
            dif[:, 1] -= 38 * S((u - 161) / 97) * S((v - 238) / 83)
            dif[:, 0] -= 18 * S((v - 270) / 61) * S((u - 182) / 84)
        if o.name == "Pescoço":
            dif[:, 0] -= 33 * S((u - 142) / 96) * S((v - 238) / 94)
            dif[:, 0] -= 13 * G((u - 112) / 38, (v - 373) / 51)
        if o.name.startswith("Orelha"):
            p = p + 7 * m[2]
            dif[:, 0] -= 7 * G((u - 235) / 32, (v - 298) / 41)
            dif[:, 1] += 5 * G((v - 301) / 34)
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 7 * G((u - 267) / 49, (v - 344) / 57) + 9 * G((u - 297) / 42, (v - 297) / 43)
            dif[:, 1] += 23 * G((u - 276) / 42, (v - 326) / 32)
            p = p + m[2] * (17 * G((u - 283) / 44, (v - 305) / 64))[:, None]
        if o.name == "Gola azul":
            dif[:, 0] -= 23
            dif[:, 1] += 1
    if nome == "589" and o.name.startswith("Sobrancelha"):
        p = p - m[2] * 27
    if nome == "315":
        if o.name.startswith(("Têmpora", "Coroa")):
            dif[:, 1] += 12 * G((u - 225) / 28, (v - 244) / 22)
            dif[:, 0] -= 8 * G((u - 223) / 20, (v - 239) / 22)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 0] -= 4 * G((u - 47) / 16, (v - 267) / 10)
            dif[:, 1] += 3 * G((u - 47) / 25, (v - 269) / 9)
            dif[:, 1] -= 4 * G((u - 244) / 19, (v - 289) / 32)
        if o.name == "Pescoço":
            dif[:, 0] += 10 * G((u - 214) / 39, (v - 368) / 41)
        if o.name.startswith("Orelha"):
            dif[:, 0] += 7
    if nome == "589":
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] -= 37 * S((u - 131) / 98) * S((v - 242) / 98)
            dif[:, 0] -= 8 * G((u - 230) / 43, (v - 317) / 45)
        if o.name == "Pescoço":
            dif[:, 0] -= 32 * S((u - 120) / 109)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 17 * G((u - 296) / 54, (v - 340) / 42)
            dif[:, 0] -= 28 * G((u - 253) / 42, (v - 320) / 52)
            p = p + m[2] * (18 * G((u - 259) / 53, (v - 340) / 59))[:, None]
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 6
            p = p + m[2] * 6
        if o.name == "Gola azul":
            dif[:, 0] -= 15
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 34 * G((u - 242) / 32, (v - 362) / 36)
            dif[:, 1] -= 4 * G((u - 243) / 53, (v - 369) / 21)
            dif[:, 0] += 13 * G((u - 343) / 29, (v - 264) / 27)
        if o.name == "Pescoço":
            dif[:, 0] += 12 * G((u - 230) / 29, (v - 368) / 35)
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 5 * G((v - 305) / 31)
            dif[:, 0] += 7 * G((u - 237) / 18, (v - 300) / 22)
        if o.name == "Gola azul":
            dif[:, 0] += 12
        if cabelo in o.users_collection:
            dif[:, 0] -= 12 * G((u - 307) / 45, (v - 95) / 29)
            dif[:, 1] += 15 * G((u - 157) / 33, (v - 103) / 38)
            dif[:, 1] += 6 * G((u - 184) / 65, (v - 49) / 24)
            dif[:, 1] -= 6 * G((u - 114) / 36, (v - 104) / 30)
        dif[:, 0] += 5 * G((u - 110) / 24, (v - 211) / 12)
    if nome == "589":
        if o.name.startswith("Orelha"):
            dif[:, 0] += 17 * G((u - 202) / 29, (v - 297) / 34)
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 18 * G((u - 242) / 54, (v - 373) / 26)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 7 * G((u - 146) / 49, (v - 348) / 26)
    if nome == "216":
        dif[:, 1] -= 4 * G((u - 196) / 26, (v - 337) / 11)
        dif[:, 0] -= 5 * G((u - 240) / 27, (v - 327) / 18)
        dif[:, 1] += 10 * G((u - 249) / 36, (v - 121) / 39)
    if nome == "susto" and cabelo in o.users_collection:
        if o.name.startswith(("05", "06")):
            dif[:, 0] -= 11
            dif[:, 1] += 11 * G((u - 240) / 40, (v - 551) / 34)
        if o.name.startswith("07"):
            dif[:, 0] += 9
        if o.name.startswith("Coroa"):
            dif[:, 1] += 28 * G((u - 244) / 43, (v - 537) / 51)
    if nome == "tres":
        dif[:, 1] += 2.7 * G((u - 646) / 13, (v - 193) / 9)
        dif[:, 0] -= 4 * G((u - 646) / 9, (v - 199) / 14)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 8 * G((u - 843) / 16, (v - 214) / 23)
        if o.name.startswith(("Cavidade", "Superior")):
            p = p - m[2] * (8 * G((u - 664) / 11, (v - 271) / 7))[:, None]
    if nome == "choque":
        if o.name.startswith("Orelha"):
            p = p + m[2] * 5
        if o.name.startswith("Gola"):
            dif[:, 1] -= 6
        if o.name.startswith("Pescoço"):
            dif[:, 0] += 11 * G((u - 1087) / 30, (v - 886) / 53)
        if o.name.startswith("Superior"):
            # Reproduzir o arco contínuo e o arredondamento individual dos incisivos.
            t = np.arange(len(v)) // 19 / 20
            s = np.arange(len(v)) % 19 / 18
            alvo = 710 + 0.271 * (u - 1090) + 1.33 * G((s - 0.5) / 0.32)
            dif[:, 1] += S((t - 0.35) / 0.65) * (alvo - v) * 0.85
            p = p + m[2] * 1.8
        if o.name.startswith("Inferior"):
            dif[:, 1] += 3 * G((u - 1076) / 31, (v - 744) / 12)
    u, v = (xy + dif).T
    if nome == "315":
        dif[:, 0] += 7 * G((u - 78) / 16, (v - 193) / 11) - 7 * G((u - 92) / 24, (v - 228) / 16)
        dif[:, 1] += 5 * G((u - 84) / 34, (v - 190) / 13)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 0] += 6 * G((u - 229) / 27, (v - 289) / 28)
            dif[:, 1] += 4 * G((u - 196) / 30, (v - 318) / 29)
            dif[:, 1] -= 3 * G((u - 47) / 19, (v - 266) / 9)
            dif[:, 1] += 4 * G((u - 73) / 15, (v - 269) / 12)
            dif[:, 0] += 4 * G((u - 32) / 11, (v - 263) / 8)
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 9 * G((u - 247) / 33, (v - 291) / 37)
            dif[:, 1] += 4 * G((u - 255) / 28, (v - 308) / 15)
            p = p - m[2] * (10 * G((u - 239) / 24, (v - 285) / 26))[:, None]
        if o.name == "Pescoço":
            dif[:, 0] -= 5 * G((u - 243) / 26, (v - 329) / 28)
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 10 * G((u - 323) / 30, (v - 285) / 40)
    if nome == "589":
        dif[:, 0] += 5 * G((u - 99) / 14, (v - 208) / 11) - 5 * G((u - 134) / 13, (v - 154) / 12)
        dif[:, 1] += 4 * G((u - 100) / 21, (v - 209) / 11)
        if o.name.startswith("Orelha"):
            dif[:, 1] += 6
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] -= 4 * G((u - 67) / 18, (v - 230) / 9)
            dif[:, 0] -= 5 * G((u - 26) / 15, (v - 211) / 13)
    if nome == "216":
        dif[:, 1] -= 3.3 * G((u - 212) / 16, (v - 335) / 16)
        dif[:, 0] += (u - 206) * 0.135 * G((v - 360) / 31, (u - 206) / 94)
    if nome == "tres":
        dif[:, 1] -= 2.7 * G((u - 666) / 12, (v - 207) / 10)
    if nome == "susto" and o.name.startswith("Superior"):
        p = p + m[2] * 2.8
    u, v = (xy + dif).T
    if nome == "315":
        if cabelo in o.users_collection:
            dif[:, 0] -= 6 * G((u - 384) / 47, (v - 180) / 50) - 14 * G((u - 322) / 55, (v - 303) / 22)
            dif[:, 0] += 12 * G((u - 336) / 33, (v - 101) / 28)
            dif[:, 1] += 9 * G((u - 268) / 24, (v - 235) / 22) + 9 * G((u - 216) / 21, (v - 257) / 15)
            if o.name.startswith(("01", "02", "03", "08")):
                dif[:, 1] -= 18 * G((u - 125) / 50, (v - 107) / 29)
                dif[:, 0] -= 11 * G((u - 141) / 33, (v - 113) / 35)
        else:
            dif[:, 0] -= (12 * G((v - 165) / 41) + 8 * G((v - 218) / 21)) * G((u - 87) / 26)
            dif[:, 0] -= 7 * G((u - 62) / 16, (v - 235) / 10)
            dif[:, 0] += 4 * G((u - 35) / 14, (v - 261) / 13) + 11 * G((u - 46) / 17, (v - 272) / 7)
            dif[:, 0] += 5 * G((u - 58) / 21, (v - 309) / 26)
            dif[:, 0] -= 5 * G((u - 141) / 16, (v - 203) / 10)
            dif[:, 1] += 2.6 * G((u - 137) / 17, (v - 198) / 11)
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 4 * G((u - 245) / 20, (v - 301) / 21)
            dif[:, 1] -= 4 * G((u - 241) / 24, (v - 307) / 16)
            dif[:, 0] -= 6 * G((u - 265) / 22, (v - 248) / 22)
        if o.name == "Pescoço":
            dif[:, 0] += 5 * G((u - 246) / 19, (v - 310) / 26)
    if nome == "589":
        if cabelo in o.users_collection or o.name.startswith(("Face", "Calota")):
            dif[:, 0] -= 21 * G((u - 377) / 43, (v - 105) / 57) + 11 * G((u - 411) / 36, (v - 184) / 61)
            dif[:, 0] -= 7 * G((u - 139) / 29, (v - 76) / 31)
            dif[:, 1] += 7 * G((u - 161) / 48, (v - 68) / 38)
        if o.name.startswith(("Face", "Calota", "Sobrancelha")):
            dif[:, 0] -= (
                16 * G((u - 121) / 35, (v - 112) / 35)
                + 9 * G((u - 87) / 20, (v - 159) / 29)
                + 12 * G((u - 72) / 30, (v - 184) / 18)
            )
            dif[:, 0] += 5 * G((u - 17) / 17, (v - 224) / 11)
            dif[:, 0] += 7 * G((u - 8) / 19, (v - 335) / 20)
        dif[:, 1] -= 9 * G((u - 110) / 20, (v - 216) / 14)
        dif[:, 0] -= (
            8 * G((u - 130) / 15, (v - 201) / 16)
            + 5 * G((u - 140) / 11, (v - 179) / 19)
            + 6 * G((u - 106) / 11, (v - 207) / 13)
        )
        dif[:, 0] += 3 * G((u - 109) / 9, (v - 166) / 10)
    u, v = (xy + dif).T
    if nome == "315":
        if cabelo in o.users_collection:
            dif[:, 1] += 3 * G((u - 261) / 24, (v - 353) / 23)
            dif[:, 0] += 4 * G((u - 243) / 34, (v - 337) / 24)
            dif[:, 1] -= 15 * G((u - 126) / 41, (v - 91) / 26)
            dif[:, 1] += 14 * G((u - 258) / 46, (v - 43) / 25)
            dif[:, 0] += 3 * G((u - 236) / 25, (v - 248) / 27)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 3 * G((u - 199) / 32, (v - 319) / 19)
            dif[:, 0] += 4 * G((u - 236) / 32, (v - 300) / 21)
            dif[:, 0] -= 2 * G((u - 40) / 14, (v - 259) / 8)
            dif[:, 1] += 3 * G((u - 78) / 15, (v - 268) / 11)
        if o.name.startswith("Orelha"):
            dif[:, 1] += 6 * G((u - 276) / 26, (v - 230) / 15)
            dif[:, 0] -= 4 * G((u - 234) / 22, (v - 299) / 25)
        if o.name.startswith("Gola"):
            dif[:, 1] -= 9
            dif[:, 0] -= 14
    if nome == "589":
        if cabelo in o.users_collection:
            dif[:, 1] -= 14 * G((u - 291) / 68, (v - 357) / 37)
            dif[:, 0] += 5 * G((u - 398) / 33, (v - 246) / 54)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 0] -= 10 * G((u - 53) / 20, (v - 356) / 18)
            dif[:, 1] -= 6 * G((u - 110) / 45, (v - 357) / 29)
        if o.name.startswith("Gola"):
            dif[:, 1] += 15
        if o.name.startswith("Pescoço"):
            dif[:, 0] += 19 * G((u - 49) / 52, (v - 380) / 37)
    if nome == "choque":
        if o.name.startswith("Superior"):
            p = p - m[2] * (9 * G((u - 1156) / 10, (v - 706) / 11))[:, None]
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 6
        if o.name.startswith("Pescoço"):
            dif[:, 0] += 7
    if nome == "tres":
        dif[:, 0] -= 4 * G((u - 671) / 9, (v - 208) / 8)
        dif[:, 1] += 3 * G((u - 655) / 16, (v - 210) / 10)
        if o.name.startswith("Orelha"):
            p = p + m[2] * 6
        if o.name.startswith(("Coroa", "Têmpora")):
            dif[:, 0] -= 7 * G((u - 845) / 21, (v - 193) / 39)
    if nome == "susto":
        dif[:, 0] += 4 * G((u - 211) / 12, (v - 665) / 13)
        dif[:, 1] += 4 * G((u - 235) / 20, (v - 671) / 11) + 3 * G((u - 342) / 25, (v - 680) / 18)
        dif[:, 1] += 4 * G((u - 268) / 36, (v - 735) / 15)
    if nome == "216":
        dif[:, 1] -= 4 * G((u - 213) / 17, (v - 331) / 17)
        dif[:, 1] += 3 * G((u - 173) / 16, (v - 316) / 15)
    u, v = (xy + dif).T
    if nome == "315":
        if o.name == "Gola azul":
            dif[:, 0] += 18
            dif[:, 1] += 8 * G((u - 201) / 54, (v - 348) / 32) - 11 * G((u - 92) / 55, (v - 381) / 31)
            p = p + m[2] * 23
        if o.name == "Pescoço":
            dif[:, 0] -= 13 * G((u - 231) / 32, (v - 377) / 19)
        if cabelo in o.users_collection:
            dif[:, 0] -= 6 * G((u - 369) / 32, (v - 263) / 19)
            dif[:, 0] += 4 * G((u - 329) / 30, (v - 301) / 22)
            dif[:, 1] += 7 * G((u - 123) / 37, (v - 113) / 26)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 6 * G((u - 214) / 26, (v - 316) / 23)
        if o.name.startswith("Orelha"):
            dif[:, 0] += 4 * G((u - 248) / 28, (v - 272) / 20) - 5 * G((u - 312) / 23, (v - 259) / 32)
            dif[:, 1] += 4 * G((u - 239) / 15, (v - 305) / 14)
    if nome == "589":
        dif[:, 0] -= 2 * G((u - 104) / 10, (v - 202) / 12)
        dif[:, 1] -= 2 * G((u - 104) / 10, (v - 207) / 8)
        dif[:, 1] += 3 * G((u - 114) / 13, (v - 197) / 10)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] -= 5 * G((u - 41) / 27, (v - 201) / 12)
            dif[:, 0] -= 7 * G((u - 22) / 19, (v - 345) / 20)
            dif[:, 0] += 6 * G((u - 18) / 20, (v - 281) / 12)
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 4
    if nome == "216":
        # Suavizar as duas bordas do sorriso entre os caninos.
        xs = np.arange(177, 258, 4)
        sup = np.interp(
            u,
            xs,
            [
                314,
                315,
                318,
                319,
                320,
                320,
                320,
                319,
                319,
                319,
                319,
                318,
                318,
                316,
                314,
                312,
                309,
                306,
                303,
                299,
                296,
            ],
        )
        inf = np.interp(
            u,
            xs,
            [
                315,
                323,
                326,
                328,
                328,
                329,
                329,
                328,
                327,
                328,
                329,
                331,
                331,
                330,
                328,
                325,
                322,
                318,
                312,
                307,
                301,
            ],
        )
        prop = S((v - sup) / (inf - sup))
        ds = 320.8 - 0.009 * (u - 203) ** 2 - sup
        di = 333 - 0.012 * (u - 206) ** 2 - inf
        dif[:, 1] += (
            ((1 - prop) * ds + prop * di)
            * S((u - 172) / 14)
            * S((258 - u) / 16)
            * G((v - (sup + inf) * 0.5) / 21)
        )
    if nome == "tres":
        if o.name.startswith("Orelha"):
            p = p + m[2] * 8
        dif[:, 1] -= 3 * G((u - 654) / 15, (v - 213) / 10)
    if nome == "choque":
        if o.name.startswith("Gola"):
            dif[:, 1] += 17
        if o.name.startswith("Orelha"):
            p = p + m[2] * 8
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Orelha"):
            dif[:, 1] += 5 * G((u - 289) / 25, (v - 235) / 13) + 2 * G((u - 270) / 20, (v - 309) / 15)
            dif[:, 0] += 5 * G((u - 237) / 19, (v - 285) / 22)
            dif[:, 0] -= 5 * G((u - 238) / 18, (v - 302) / 15)
        if o.name.startswith("Gola"):
            dif[:, 0] -= 11
            dif[:, 1] += 10 * G((u - 230) / 53, (v - 365) / 25) - 10 * G((u - 100) / 47, (v - 375) / 28)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 6 * G((u - 251) / 27, (v - 244) / 15)
        if o.name.startswith(("01", "02")):
            dif[:, 1] += 14 * G((u - 110) / 32, (v - 82) / 27)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 3 * G((u - 151) / 66, (v - 346) / 24)
        dif[:, 1] -= 3 * G((u - 110) / 18, (v - 219) / 11)
    if nome == "589":
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 9 * G((u - 230) / 23, (v - 308) / 25)
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 11 * G((u - 213) / 26, (v - 251) / 36)
            dif[:, 1] += 7 * G((u - 225) / 28, (v - 257) / 33)
        if o.name == "Pescoço":
            dif[:, 0] -= 19 * G((u - 72) / 25, (v - 366) / 29)
        if o.name.startswith("Gola"):
            dif[:, 1] += 9
        dif[:, 1] += 5 * G((u - 29) / 45, (v - 345) / 19)
    if nome == "tres":
        if o.name.startswith("Orelha"):
            p = p - m[2] * (19 * G((u - 830) / 23, (v - 205) / 22))[:, None]
            dif[:, 1] += 5 * G((u - 850) / 23, (v - 178) / 15)
        if o.name.startswith("Coroa"):
            dif[:, 0] += 5 * G((u - 819) / 21, (v - 208) / 26)
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Orelha"):
            dif[:, 0] += 7 * G((u - 228) / 17, (v - 308) / 13) + 3 * G((u - 238) / 19, (v - 286) / 22)
            dif[:, 1] -= 4 * G((u - 232) / 14, (v - 311) / 15)
            dif[:, 1] += 3 * G((u - 254) / 15, (v - 312) / 10)
            dif[:, 1] += 6 * G((u - 289) / 31, (v - 232) / 12)
            dif[:, 0] -= 4 * G((u - 302) / 12, (v - 242) / 11)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 0] += 7 * G((u - 226) / 29, (v - 300) / 30)
        if o.name.startswith("Coroa"):
            dif[:, 0] += 8 * G((u - 232) / 19, (v - 254) / 21)
            dif[:, 1] -= 4 * G((u - 209) / 17, (v - 265) / 13)
        if o.name.startswith("Gola"):
            dif[:, 1] += 5
            dif[:, 0] += 9
    if nome == "589":
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 7 * G((u - 232) / 34, (v - 325) / 15)
            dif[:, 0] += 7 * G((u - 208) / 20, (v - 315) / 21)
        if cabelo in o.users_collection:
            dif[:, 1] += 8 * G((u - 176) / 45, (v - 54) / 32)
    if nome == "tres":
        if o.name.startswith("Orelha"):
            dif[:, 1] += 6 * G((u - 850) / 31, (v - 187) / 28)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 8 * G((u - 836) / 18, (v - 200) / 27)
    if nome == "susto":
        dif[:, 1] += 4 * G((u - 344) / 20, (v - 680) / 13) + 3 * G((u - 231) / 21, (v - 673) / 13)
        dif[:, 0] -= 3 * G((u - 319) / 11, (v - 766) / 20)
        dif[:, 0] += 4 * G((u - 225) / 15, (v - 770) / 22)
        dif[:, 1] += 3 * G((u - 280) / 39, (v - 775) / 18)
        if o.name.startswith("Superior"):
            dif[:, 1] += 3
        if o.name.startswith("Inferior"):
            dif[:, 1] += 3
        if o.name.startswith("Coroa"):
            dif[:, 1] += 14 * G((u - 235) / 26, (v - 563) / 27)
    if nome == "choque":
        if o.name.startswith("Arrepio"):
            dif[:, 0] -= 8 * G((u - 1405) / 35, (v - 742) / 21) + 9 * G((u - 1323) / 31, (v - 835) / 22)
        if o.name.startswith("Pescoço"):
            dif[:, 0] += 9 * G((u - 1091) / 37, (v - 886) / 50)
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Calota"):
            p = p - m[2] * (29 * G((u - 284) / 42, (v - 229) / 38))[:, None]
            dif[:, 1] += 16 * G((u - 284) / 44, (v - 231) / 30)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 3 * G((u - 284) / 31, (v - 232) / 27)
            p = p + m[2] * (3 * G((u - 285) / 31, (v - 229) / 18))[:, None]
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 6 * G((u - 248) / 16, (v - 300) / 18)
            dif[:, 1] -= 3 * G((u - 252) / 22, (v - 311) / 15)
        if o.name.startswith("Gola"):
            dif[:, 1] -= 6
        if o.name.startswith("Pescoço"):
            dif[:, 0] += 9 * G((u - 225) / 35, (v - 361) / 29)
    if nome == "tres":
        if o.name.startswith("Calota"):
            p = p - m[2] * (28 * G((u - 848) / 33, (v - 194) / 42))[:, None]
        if o.name.startswith("Coroa"):
            dif[:, 1] += 11 * G((u - 850) / 24, (v - 188) / 27)
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 5 * G((u - 855) / 22, (v - 190) / 19)
            p = p + m[2] * (10 * G((u - 838) / 25, (v - 216) / 25))[:, None]
    if nome == "susto":
        if o.name.startswith("Superior"):
            dif[:, 1] -= 2
        if o.name.startswith("Inferior"):
            dif[:, 1] -= 2
    if nome == "perfil" and o.name.startswith("Coroa"):
        dif[:, 1] += 6 * G((u - 1276) / 20, (v - 208) / 18)
    if nome in ("315", "589", "perfil", "tres", "choque", "susto") and o.name == "Orelha · D":
        # Hélix e anti-hélix acima da concha, em milímetros, no referencial da orelha.
        a = np.arange(len(p)) % 145 / 144 * 2 * np.pi
        b = np.arange(len(p)) // 145 / 85 * np.pi
        r = np.sin(b)
        q = r * np.cos(a)
        h = r * np.sin(a)
        curva = q - 0.16 * np.sin(5 * h)
        relevo = (
            3.1 * G((r - 0.78) / 0.11)
            - 6.7 * G((q + 0.03) / 0.42, (h + 0.12) / 0.48)
            + 3.5 * G((curva - 0.24) / 0.17, h / 0.45)
        )
        p = p + (relevo * S(np.cos(b) * 4))[:, None] * [1, 0, 0.12]
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Coroa"):
            dif[:, 1] -= 4 * G((u - 251) / 24, (v - 256) / 19)
        if o.name.startswith("Orelha"):
            p = p + m[2] * (8 * G((u - 273) / 29, (v - 247) / 17))[:, None]
            dif[:, 1] -= 4 * G((u - 274) / 21, (v - 247) / 13)
        if o.name.startswith("Gola"):
            dif[:, 0] -= 13
    if nome == "589":
        if o.name.startswith("Coroa"):
            dif[:, 1] -= 10 * G((u - 301) / 39, (v - 349) / 28)
            dif[:, 0] += 9 * G((u - 231) / 46, (v - 248) / 32)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 7 * G((u - 184) / 37, (v - 318) / 30)
        if o.name.startswith("Gola"):
            dif[:, 1] -= 5
    if nome == "216":
        dif[:, 1] += 2 * G((u - 196) / 25, (v - 333) / 17)
        dif[:, 1] -= 2 * G((u - 245) / 21, (v - 310) / 16)
    if nome == "susto":
        dif[:, 1] -= 3 * G((u - 267) / 29, (v - 735) / 19)
        if o.name.startswith(("Coroa", "06", "07")):
            dif[:, 1] -= 9 * G((u - 237) / 24, (v - 581) / 19)
    if nome == "frente" and o.name.startswith("Cavidade"):
        dif[:, 0] += 3.6 * G((u - 250) / 17, (v - 301) / 14)
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 5 * G((u - 280) / 22, (v - 242) / 15)
            dif[:, 1] += 2 * G((u - 258) / 22, (v - 308) / 14)
            dif[:, 0] -= 3 * G((u - 248) / 26, (v - 289) / 27)
        if o.name.startswith("Calota"):
            p = p - m[2] * (20 * G((u - 279) / 45, (v - 234) / 24))[:, None]
            dif[:, 1] += 9 * G((u - 279) / 43, (v - 235) / 23)
        if o.name.startswith("Coroa"):
            dif[:, 1] += 4 * G((u - 289) / 23, (v - 233) / 14)
            dif[:, 0] -= 6 * G((u - 221) / 28, (v - 259) / 15)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 6 * G((u - 205) / 28, (v - 315) / 21)
        if o.name.startswith("Gola"):
            dif[:, 1] -= 6 * G((u - 78) / 53, (v - 373) / 33)
    if nome == "589":
        if cabelo in o.users_collection:
            dif[:, 0] -= 9 * G((u - 141) / 23, (v - 82) / 27)
            dif[:, 1] += 8 * G((u - 155) / 46, (v - 70) / 38)
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 5 * G((u - 262) / 23, (v - 318) / 18)
        dif[:, 0] -= 2.5 * G((u - 105) / 10, (v - 201) / 10)
        dif[:, 1] -= 2 * G((u - 110) / 12, (v - 207) / 9)
    if nome == "perfil":
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 6 * G((u - 1267) / 36, (v - 280) / 39)
        if o.name.startswith("Coroa"):
            dif[:, 0] += 7 * G((u - 1268) / 15, (v - 218) / 22)
            dif[:, 1] -= 5 * G((u - 1253) / 26, (v - 219) / 17)
        if o.name.startswith("Superior"):
            dif[:, 1] += 1.6 * G((u - 1170) / 13, (v - 251) / 12)
        dif[:, 0] += 2 * G((u - 1090) / 8, (v - 239) / 7)
    if nome == "tres":
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 3 * G((u - 841) / 15, (v - 201) / 21)
            p = p - m[2] * (12 * G((u - 835) / 20, (v - 213) / 22))[:, None]
        if o.name.startswith("Coroa"):
            dif[:, 1] += 5 * G((u - 837) / 17, (v - 201) / 22)
        if o.name.startswith(("Superior", "Inferior")):
            dif[:, 1] -= 1.6 * G((u - 703) / 31, (v - 288) / 21)
    if nome == "susto":
        dif[:, 1] -= 4 * G((u - 326) / 15, (v - 780) / 13)
        dif[:, 0] -= 3 * G((u - 319) / 16, (v - 754) / 19)
        dif[:, 0] += 3 * G((u - 225) / 14, (v - 750) / 17)
        if o.name.startswith("Superior"):
            dif[:, 1] += 1.6
        if o.name.startswith("Inferior"):
            dif[:, 1] -= 1.2
    if nome == "choque" and o.name.startswith(("Arrepio", "Fio elétrico")):
        dif[:, 1] -= 8 * G((u - 1399) / 37, (v - 780) / 14)
        dif[:, 1] += 7 * G((u - 1363) / 28, (v - 808) / 18) + 6 * G((u - 1373) / 36, (v - 727) / 12)
        dif[:, 0] -= 8 * G((u - 1362) / 17, (v - 833) / 28)
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Coroa"):
            dif[:, 1] -= 3 * G((u - 229) / 27, (v - 264) / 16)
        if o.name.startswith("Orelha"):
            dif[:, 1] -= 2 * G((u - 279) / 27, (v - 244) / 16)
        if o.name.startswith(("Face", "Calota")):
            dif[:, 1] += 4 * G((u - 210) / 28, (v - 320) / 23)
    if nome == "589" and o.name.startswith(("Face", "Calota")):
        dif[:, 1] += 4 * G((u - 134) / 56, (v - 346) / 21)
        dif[:, 0] -= 3 * G((u - 59) / 18, (v - 189) / 11)
    if nome == "susto":
        dif[:, 1] += 3 * G((u - 239) / 14, (v - 735) / 15)
        dif[:, 0] += 3 * G((u - 225) / 16, (v - 780) / 15)
        dif[:, 1] += 2.3 * G((u - 302) / 15, (v - 737) / 13)
    if nome == "tres":
        if o.name.startswith("Orelha"):
            dif[:, 0] -= 5 * G((u - 854) / 24, (v - 218) / 20)
        if o.name.startswith("Coroa"):
            dif[:, 1] -= 3 * G((u - 837) / 19, (v - 207) / 23)
    if nome == "216":
        dif[:, 1] -= 2 * G((u - 210) / 27, (v - 331) / 21)
        dif[:, 1] += 0.6 * G((u - 178) / 15, (v - 321) / 19)
    u, v = (xy + dif).T
    if nome == "susto":
        # As comissuras da ficha ficam quase verticais e a arcada desce à direita.
        dif[:, 0] -= 6 * G((u - 240) / 18, (v - 752) / 20)
        dif[:, 0] += 7 * G((u - 306) / 19, (v - 755) / 20)
        dif[:, 1] -= 4 * G((u - 269) / 47, (v - 754) / 14)
        dif[:, 1] -= 2 * G((u - 310) / 23, (v - 759) / 17)
        dif[:, 1] += 3 * G((u - 309) / 20, (v - 785) / 12)
        if o.name.startswith("Inferior"):
            dif[:, 1] += 1.7 * S((u - 272) / 29)
        if o.name.startswith("Cavidade"):
            dif[:, 1] -= 1.7 * G((u - 226) / 9, (v - 782) / 11)
    if nome == "frente":
        dif[:, 1] -= 3.1 * G((u - 291) / 24, (v - 330) / 12)
        dif[:, 1] += 1.7 * G((u - 346) / 15, (v - 311) / 13)
        if o.name.startswith(("Superior", "Inferior")):
            dif[:, 0] -= 3 * G((u - 357) / 17, (v - 305) / 15)
    if nome == "589":
        dif[:, 0] += 3 * G((u - 136) / 14, (v - 172) / 26)
        if o.name.startswith("Coroa"):
            dif[:, 0] -= 9 * G((u - 214) / 15, (v - 254) / 14)
    if nome == "choque" and o.name.startswith("Superior"):
        dif[:, 1] += 3 * G((u - 1139) / 19, (v - 722) / 16)
    u, v = (xy + dif).T
    if nome == "315":
        if o.name.startswith("Calota"):
            dif[:, 0] -= 2 * G((u - 240) / 18, (v - 263) / 16)
        if o.name.startswith("Orelha"):
            p = p + m[2] * (4 * G((u - 238) / 25, (v - 264) / 19))[:, None]
        if o.name.startswith("Coroa"):
            dif[:, 1] -= 1 * G((u - 276) / 19, (v - 238) / 13)
    if nome == "589" and cabelo in o.users_collection:
        dif[:, 1] -= 10 * G((u - 162) / 14, (v - 100) / 16)
        dif[:, 0] += 5 * G((u - 180) / 16, (v - 53) / 20)
    if nome == "tres":
        dif[:, 0] += 3 * G((u - 637) / 12, (v - 202) / 13)
        dif[:, 1] -= 2.5 * G((u - 662) / 11, (v - 206) / 9)
        if o.name.startswith("Coroa"):
            dif[:, 0] += 4 * G((u - 826) / 17, (v - 208) / 23)
    u, v = (xy + dif).T
    if nome == "589" and cabelo in o.users_collection:
        dif[:, 0] += 5 * G((u - 130) / 39, (v - 74) / 25)
        dif[:, 1] -= 4 * G((u - 185) / 29, (v - 66) / 22)
    if nome == "315" and o.name.startswith("Coroa"):
        dif[:, 1] += 4.9 * G((u - 261) / 16, (v - 243) / 11)
    if nome == "589":
        u, v = (xy + dif).T
        dif[:, 0] += 0.14 * (u - 113) * G((u - 113) / 31, (v - 179) / 37)
        if cabelo in o.users_collection:
            dif[:, 1] -= 5 * G((u - 164) / 15, (v - 105) / 19)
    return adaptar_iris(nome, o, p + dif @ m[:2] / cam[2], m, cam)


def pigmento(nome, o, p):
    if nome == "315":
        cam = vistas[nome][0]
        u, v = ((p @ rot(cam).T)[:, :2] * cam[2] + cam[:2]).T
        a = o.data.color_attributes["Defesa"]
        cor = np.ones((len(p), 4), "f")
        a.data.foreach_get("color_srgb", cor.ravel())
        rgb = cor[:, :3]
        if o.name.startswith(("Face", "Calota")):
            rgb *= (1 - 0.39 * S((v - 334 + 0.0023 * (u - 102) ** 2) / 25))[:, None]
        if o.name.startswith("Coroa"):
            rgb *= (1 - 0.56 * S((v - 221) / 101) - 0.19 * G((u - 228) / 53, (v - 234) / 38))[:, None]
        if o.name.startswith("Orelha"):
            rgb *= (
                1
                - 0.33 * G((u - 259) / 17, (v - 270) / 20)
                - 0.30 * G((u - 249) / 13, (v - 284) / 6)
                + 0.15 * G((u - 240) / 12, (v - 285) / 16)
            )[:, None]
        if o.name == "Pescoço":
            rgb *= (
                1
                + 0.49 * G((u - 217) / 25, (v - 310) / 19)
                + 0.14 * G((u - 212) / 81, (v - 355) / 33)
                + 0.46 * G((u - 231) / 40, (v - 287) / 31)
                - 0.19 * G((u - 162) / 54, (v - 352) / 15)
            )[:, None]
        if o.name.startswith(("Face", "Calota", "Pálpebra", "Sobrancelha")):
            rgb *= (
                1
                - 0.31 * G((u - 102) / 20, (v - 204 + 0.24 * (u - 102)) / 10)
                - 0.16 * G((u - 235) / 14, (v - 309) / 13)
            )[:, None]
        if o.name.startswith("Orelha"):
            rgb[:] = blend(rgb, np.array([0.88, 0.438, 0.30]), 0.43 * G((u - 260) / 38, (v - 277) / 27))
            rgb *= (
                1
                - 0.26 * G((u - 252) / 10, (v - 285 + 0.43 * (u - 252)) / 5)
                - 0.32 * G((u - 258) / 11, (v - 265) / 8)
            )[:, None]
        if o.name.startswith(("Face", "Orelha", "Calota", "Pescoço")):
            rgb *= [1.03, 0.983, 0.974]
        if o.name.startswith("Orelha"):
            # Usar o relevo cromático da concha na vista lateral da ficha.
            pele = sample(1309 + (u - 270) * 1.01, 234 + (v - 276) * 0.96) / 255
            rgb[:] = blend(
                rgb,
                pele * 1.033,
                0.96 * S((pele[:, 0] - 0.43) / 0.15) * S((v - 234) / 17) * S((314 - v) / 11),
            )
        if o.name.startswith("Orelha"):
            rgb *= (
                1
                - 0.24 * G((u - 256) / 8, (v - 270) / 8)
                - 0.16 * G((u - 260) / 9, (v - 290 + 0.5 * (u - 260)) / 4)
            )[:, None]
        if o.name.startswith(("Superior", "Inferior")):
            rgb[:] = blend(rgb, np.array([1, 0.97, 0.944]), 0.48)
        if o.name.startswith("Globo"):
            rgb[:] = blend(rgb, np.array([0.967, 0.955, 0.94]), 0.55)
        if o.name.startswith(("Sobrancelha", "Face", "Pálpebra")):
            rgb *= (1 - 0.19 * G((u - 114) / 21, (v - 199 + 0.32 * (u - 114)) / 6))[:, None]
        a.data.foreach_set("color_srgb", cor.ravel())
    if nome == "589":
        cam = vistas[nome][0]
        u, v = ((p @ rot(cam).T)[:, :2] * cam[2] + cam[:2]).T
        a = o.data.color_attributes["Impulso"]
        cor = np.ones((len(p), 4), "f")
        a.data.foreach_get("color_srgb", cor.ravel())
        rgb = cor[:, :3]
        if o.name.startswith(("Face", "Calota")):
            rgb *= (
                1
                - 0.34 * S((v - 334 + 0.0022 * (u - 105) ** 2) / 22)
                - 0.13 * G((u - 84 - 0.31 * (v - 252)) / 5, (v - 252) / 21)
            )[:, None]
            rgb[:] = blend(rgb, np.array([0.96, 0.628, 0.454]), 0.88 * G((u - 169) / 23, (v - 259) / 25))
        if o.name.startswith("Coroa"):
            rgb *= (1 - 0.52 * S((v - 177) / 147))[:, None]
        if o.name == "Pescoço":
            rgb *= (
                1 - 0.45 * G((u - 132) / 91, (v - 354) / 17) + 0.33 * G((u - 186) / 53, (v - 307) / 34)
            )[:, None]
        if o.name.startswith(("Face", "Orelha", "Calota", "Pescoço")):
            rgb *= [1.097, 1.009, 0.965]
        if o.name.startswith("Orelha"):
            pele = sample(1309 + (u - 251) * 1.01, 234 + (v - 290) * 1.17) / 255
            rgb[:] = blend(rgb, pele * 1.07, 0.85 * S((pele[:, 0] - 0.5) / 0.20))
        if o.name.startswith("Face"):
            rgb *= (1 - 0.36 * G((u - 48) / 12, (v - 228) / 5))[:, None]
        a.data.foreach_set("color_srgb", cor.ravel())
    if nome == "216":
        cam = vistas[nome][0]
        u, v = ((p @ rot(cam).T)[:, :2] * cam[2] + cam[:2]).T
        a = o.data.color_attributes["Concentração"]
        cor = np.ones((len(p), 4), "f")
        a.data.foreach_get("color_srgb", cor.ravel())
        if o.name.startswith(("Face", "Calota")):
            cor[:, :3] *= (
                1
                - 0.24 * G((abs(u - 201) - 75) / 32, (v - 282) / 20)
                - 0.14 * G((u - 165) / 64, (v - 343) / 28)
            )[:, None] * [1, 0.949, 0.957]
        if cabelo in o.users_collection:
            cor[:, :3] *= 0.89
        a.data.foreach_set("color_srgb", cor.ravel())
    if nome not in ("neutra", "frente", "tres", "perfil", "susto", "choque"):
        return
    cam = vistas[nome][0]
    t = p @ rot(cam).T
    u, v = (t[:, :2] * cam[2] + cam[:2]).T
    x, y, d = p.T
    a = o.data.color_attributes
    camada = chaves.get(nome, "Repouso")
    origem = "Sorriso" if nome in ("tres", "perfil") else camada
    rgba = np.ones((len(p), 4), "f")
    a[origem].data.foreach_get("color_srgb", rgba.ravel())
    rgb = rgba[:, :3] * 255
    tom = sample(u, v)
    r, g, b = tom.T
    luz = S((t[:, 2] + 10) / 60)
    if cabelo in o.users_collection:
        # Manter os pigmentos castanhos, descartando pele e fundo.
        k = S((r - b - 10) / 23) * S((229 - r) / 34)
        k *= S((t[:, 2] + 57) / 75)
        rgb = blend(rgb, tom * 1.068, 0.8 * k * S((215 - r) / 38))
    elif o.name.startswith(("Face", "Orelha", "Sobrancelha", "Pálpebra", "Calota")):
        k = S((r - b - 28) / 32) * S((r - 83) / 56) * luz
        if nome == "perfil":
            k *= 1 - 0.96 * G((u - 1280) / 41, (v - 230) / 47) if not o.name.startswith("Orelha") else 1.07
        if o.name.startswith("Orelha"):
            k = S((r - b - 24) / 38) * S((r - 129) / 42)
        rgb = blend(rgb, tom * 1.034, k * 0.91 * S((t[:, 2] + 6) / 60))
    elif o.name.startswith(("Inferior", "Superior")):
        k = S((52 - abs(r - b)) / 25) * S((r - 89) / 53)
        rgb = blend(rgb, tom * (0.962 if nome == "perfil" else 1.01), 0.79 * k)
    elif o.name.startswith("Globo"):
        rgb = blend(rgb, tom * 1.02, 0.85 * S((r - 130) / 50) * S((46 - abs(r - b)) / 29))
    if nome == "choque" and o.name == "Pescoço":
        rgb = tint(rgb, 1 + 0.16 * G((u - 1148) / 86, (v - 862) / 33))
    if nome == "perfil" and o.name.startswith("Orelha"):
        rgb = blend(rgb, tom * 1.035, 0.94 * S((r - 114) / 45) * S((r - b - 28) / 41))
    if nome == "perfil" and o.name.startswith("Face"):
        rgb = tint(rgb, 1 - 0.29 * G((u - 1110) / 10, (v - 246 + 0.126 * (u - 1110)) / 2.25))
    if nome == "perfil" and o.name == "Pescoço":
        rgb = tint(rgb, 1 + 0.29 * G((u - 1242) / 78, (v - 350) / 44))
    if o.name.startswith(("Superior", "Inferior")):
        arco = np.arange(len(p)) % 19 / 18
        rgb = tint(
            rgb,
            1
            - (0.071 if nome == "perfil" else 0.043 if nome == "choque" else 0.012)
            * abs(arco * 2 - 1) ** 7,
        )
    if nome == "susto" and o.name.startswith("Cavidade"):
        rgb = blend(rgb, np.array([142, 72, 58]), 0.52 * S((abs(u - 276) - 30) / 15))
    if nome == "perfil" and o.name.startswith("Cavidade"):
        rgb = blend(rgb, np.array([122, 62, 41]), 0.44)
    if nome == "tres" and o.name.startswith(("Cavidade", "Face")):
        rgb = blend(rgb, np.array([236, 153, 120]), 0.85 * G((u - 666) / 5, (v - 271) / 5))
    if nome in ("frente", "tres", "perfil", "susto") and o.name.startswith("Cavidade"):
        if nome == "frente":
            rgb = blend(rgb, np.array([163, 83, 63]), 0.55 * G((u - 256) / 17, (v - 301) / 10))
        if nome == "perfil":
            rgb = blend(rgb, np.array([142, 74, 49]), 0.43 * G((u - 1169) / 26, (v - 249) / 8))
    if nome in ("susto", "neutra", "choque") and o.name.startswith("Face"):
        for cx, cy in {
            "susto": [(285, 710), (251, 707)],
            "neutra": [(764, 740), (731, 740)],
            "choque": [(1109, 664)],
        }[nome]:
            rgb = tint(rgb, 1 - 0.26 * G((u - cx) / 7, (v - cy) / 2.8))
    if o.name.startswith("Globo"):
        rgb = tint(rgb, 1.02 - 0.17 * S((r - b - 17) / 38))
    if nome == "choque" and o.name.startswith(("Arrepio", "Fio elétrico")):
        rgb = blend(rgb, tom * 1.07, 0.52 * S((r - b - 7) / 16) * S((224 - r) / 27))
        rgb = blend(rgb, np.array([220, 185, 155]), 0.45 * S((19 - (r - b)) / 19))
    if nome == "perfil" and o.name.startswith("Superior"):
        rgb = tint(rgb, 1 - 0.065 * G((u - 1131) / 18, (v - 279) / 16))
    if nome == "tres" and o.name.startswith("Face"):
        rgb = blend(rgb, np.array([227, 139, 113]), 0.68 * G((u - 666) / 7, (v - 270) / 8))
    if nome in ("frente", "tres", "neutra", "susto") and o.name.startswith("Íris"):
        arco = np.linspace(-np.pi / 2, np.pi / 2, 79)
        h, k = np.meshgrid(np.sin(arco), np.linspace(-1, 1, 51))
        k *= np.cos(arco)
        pigmento = sample(705 + 10.6 * h.ravel(), 676 + 10.6 * k.ravel())
        rgb = blend(rgb, pigmento, 0.79)
    if nome in ("frente", "tres") and o.name.startswith(("Superior", "Inferior")):
        rgb = tint(rgb, 0.94 + 0.08 * S((1 - np.abs(arco * 2 - 1)) / 0.5))
    if nome == "frente" and o.name.startswith(("Superior", "Inferior")):
        rgb = tint(rgb, 0.974 - 0.13 * S((abs(u - 312) - 28) / 27))
    if nome == "tres" and o.name.startswith(("Face", "Cavidade", "Superior", "Inferior")):
        rgb = blend(rgb, np.array([225, 143, 113]), 0.99 * G((u - 658.7) / 5, (v - 268) / 5))
    if nome == "frente" and o.name.startswith(("Superior", "Inferior")):
        rgb = blend(rgb, np.array([218, 204, 188]), 0.52 * G((u - 313) / 41, (v - 337) / 17))
    if nome in ("frente", "tres", "perfil") and o.name.startswith(("Superior", "Inferior")):
        rgb = blend(rgb, np.array([228, 214, 202]), 0.42)
        rgb = tint(rgb, 1 - (0.06 if nome == "perfil" else 0.008) * abs(arco * 2 - 1) ** 6)
    if nome in ("frente", "tres", "perfil") and o.name.startswith("Globo"):
        rgb = blend(rgb, np.array([238, 224, 212]), 0.44)
    if nome == "perfil" and cabelo in o.users_collection:
        rgb = blend(rgb, np.array([105, 58, 34]), 0.75 * G((u - 1264) / 26, (v - 218) / 16))
    if nome == "perfil" and o.name.startswith(("Superior", "Inferior")):
        rgb = tint(
            rgb, 1 - 0.24 * G((u - 1165) / 21, (v - 254) / 14) - 0.04 * G((u - 1130) / 29, (v - 267) / 18)
        )
    if nome == "frente" and o.name.startswith("Cavidade"):
        rgb = blend(rgb, np.array([170, 89, 64]), 0.43 * G((u - 254) / 20, (v - 301) / 13))
    if nome == "frente" and o.name.startswith("Globo"):
        rgb = tint(rgb, 1 - 0.14 * G((u - 253) / 30, (v - 239) / 9))
    if nome == "susto" and o.name.startswith("Cavidade"):
        rgb = tint(rgb, 0.78)
    if nome == "choque" and o.name.startswith(("Fio elétrico", "Arrepio")):
        rgb = blend(rgb, np.array([219, 177, 145]), 0.69 * S((24 - r + b) / 26))
    if cabelo in o.users_collection and nome == "tres":
        rgb = blend(rgb, np.array([101, 56, 36]), 0.85 * G((u - 823) / 20, (v - 215) / 21))
    if nome == "susto" and o.name.startswith("Superior"):
        rgb = tint(rgb, 1.046)
    if nome == "susto" and o.name.startswith("Inferior"):
        rgb = tint(rgb, 1.023)
    if nome == "susto" and o.name.startswith("Globo"):
        rgb = blend(rgb, np.array([251, 234, 218]), 0.42)
    if nome in ("frente", "tres", "perfil") and o.name.startswith(("Superior", "Inferior")):
        t = np.arange(len(v)) // 19 / 20
        rgb = tint(rgb, 1 - (0.055 if nome == "frente" else 0.12) * S((t - 0.77) / 0.23))
    if nome == "perfil" and o.name.startswith(("Coroa", "Têmpora")):
        rgb = blend(rgb, np.array([100, 56, 33]), 0.86 * G((u - 1253) / 24, (v - 215) / 17))
    if nome == "perfil" and o.name == "Pescoço":
        rgb = tint(rgb, 1 + 0.36 * G((u - 1269) / 34, (v - 283) / 32))
    if nome == "perfil" and o.name.startswith(("Superior", "Inferior")):
        rgb = tint(rgb, 1.045 - 0.08 * G((u - 1170) / 12, (v - 245) / 7))
    if nome == "tres" and o.name.startswith(("Globo", "Pálpebra")):
        rgb = tint(rgb, 1 - 0.14 * G((u - 649) / 24, (v - 206) / 9))
    if nome == "frente" and o.name.startswith(("Superior", "Inferior")):
        rgb = tint(rgb, 1 - 0.056 * G((u - 286) / 30, (v - 329) / 10))
    if nome == "susto" and o.name.startswith("Superior"):
        rgb = blend(rgb, np.array([91, 48, 42]), 0.88 * S((abs(u - 271) - 28) / 14))
    if nome == "susto" and o.name.startswith("Inferior"):
        rgb = tint(rgb, 1 - 0.135 * S((abs(u - 269) - 31) / 16))
    if nome in ("tres", "frente") and o.name.startswith("Superior"):
        rgb = tint(rgb, 1 - 0.10 * S((np.arange(len(v)) // 19 / 20 - 0.9) / 0.1))
    if camada not in a:
        a.new(name=camada, type="BYTE_COLOR", domain="POINT")
    rgba[:, :3] = np.clip(rgb / 255, 0, 1)
    a[camada].data.foreach_set("color_srgb", rgba.ravel())


def acoes(o):
    # Isolar a pintura das ações antes dos ajustes da ficha.
    a = o.data.color_attributes
    n = len(o.data.vertices)
    for nome, k in [("315", "Defesa"), ("589", "Impulso"), ("216", "Concentração")]:
        cor = np.ones((n, 4), "f")
        fonte = (
            "Sorriso" if nome != "589" else ("Susto" if o.data.materials[0].name == "Olhos" else "Repouso")
        )
        a[fonte].data.foreach_get("color_srgb", cor.ravel())
        rgb = cor[:, :3]
        if cabelo in o.users_collection:
            rgb *= np.array([0.958, 0.942, 0.93])
            rgb[:] = 0.30 + (rgb - 0.30) * 1.16
        elif o.name.startswith(("Superior", "Inferior", "Globo")):
            rgb *= 1.096 if nome != "216" else 0.96
        elif o.name.startswith(("Face", "Calota", "Orelha", "Pescoço", "Pálpebra")):
            rgb *= np.array([1.002, 1.0, 1.0])
            if nome == "589":
                rgb[:] = 0.56 + (rgb - 0.56) * 0.85
            if nome == "315":
                rgb[:] = 0.51 + (rgb - 0.51) * 1.085
            if nome == "216":
                rgb[:] = 0.69 + (rgb - 0.69) * 1.17
        a.new(name=k, type="BYTE_COLOR", domain="POINT").data.foreach_set(
            "color_srgb", np.clip(cor, 0, 1).ravel()
        )


def criar(n):
    ctrl[n] = 0.0
    ctrl.id_properties_ui(n).update(min=0.0, max=1.0)
    controles.append(n)
    for nome in poses:
        poses[nome] = (*poses[nome], int(nome == "tres"))


def instalar():
    criar("Sorriso lateral")
    campos = {nome: campo(nome) for nome in ajustes}
    borda = {}
    for o in sc.objects:
        if o.type != "MESH":
            continue
        isolado = o.name.startswith(("Arrepio ", "Fio elétrico "))
        if not o.data.shape_keys:
            o.shape_key_add(name="Base")
        keys = o.data.shape_keys.key_blocks
        base = coordenadas(keys[0])
        orig = {key.name: coordenadas(key) - base for key in list(keys)[1:]}
        if not isolado:
            acoes(o)
        deltas = {}
        for nome in ["neutra", *chaves]:
            if isolado and nome != "choque":
                continue
            pos = base.copy()
            for k, v in zip(controles, poses[nome]):
                if v and k in orig:
                    pos += v * orig[k]
            p = pos[:, [0, 2, 1]] * [1000, -1000, -1000] + [0, 167, 0]
            novo = forma(nome, o, p, campos[nome]) if nome in campos else p
            novo, cor = ajustar(nome, o, novo)
            novo = mandibula(nome, o, p, novo)
            if nome == "frente" and o.name.startswith(("Face", "Calota")):
                borda[nome, o.name] = novo
            pigmento(nome, o, novo)
            acabamento(nome, o, novo, chaves.get(nome, "Repouso"), cor)
            novo = revisar(nome, o, novo, chaves.get(nome, "Repouso"))
            deltas[nome] = ((novo - p)[:, [0, 2, 1]] * [0.001, -0.001, -0.001]).astype("f")
        if not isolado:
            base += deltas["neutra"]
            o.data.vertices.foreach_set("co", base.ravel())
            keys[0].data.foreach_set("co", base.ravel())
        for nome, k in chaves.items():
            if nome not in deltas:
                continue
            dif = deltas[nome].copy()
            if not isolado:
                dif -= deltas["neutra"]
                if nome in ("tres", "perfil", "216", "315"):
                    dif -= deltas["frente"] - deltas["neutra"]
                if nome == "589":
                    dif -= 0.271 * (deltas["susto"] - deltas["neutra"])
            if k not in keys:
                if not dif.any():
                    continue
                key = o.shape_key_add(name=k, from_mix=False)
                drive(key, "value", k)
            keys[k].data.foreach_set("co", (base + orig.get(k, 0) + dif).ravel())
        for k in ("Olhar alto", "Alerta"):
            if k in orig:
                keys[k].data.foreach_set("co", (base + orig[k]).ravel())

    # As outras expressões que usam Sorriso recebem a compensação inversa.
    objetos = [sc.objects[k] for k in ("Face · anéis de expressão", "Calota e mandíbula")]
    malhas = [borda["frente", o.name] for o in objetos]
    antigas = [p.copy() for p in malhas]
    unir("frente", *malhas)
    for o, nova, antes in zip(objetos, malhas, antigas):
        mud = ((nova - antes)[:, [0, 2, 1]] * [0.001, -0.001, -0.001]).astype("f")
        ks = o.data.shape_keys.key_blocks
        for nome in ("Sorriso", "Sorriso lateral", "Sorriso amplo", "Defesa", "Concentração"):
            key = ks[nome]
            co = coordenadas(key) + (mud if nome == "Sorriso" else -mud)
            key.data.foreach_set("co", co.ravel())
