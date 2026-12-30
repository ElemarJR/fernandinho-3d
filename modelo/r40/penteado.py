import cv2
import numpy as np
from numpy import cos, pi, sin, sqrt
from numpy import maximum as mx
from numpy import minimum as mn
from scipy.interpolate import CubicSpline

from calibrar import proj, rot
from oficina import (
    FICHA,
    G,
    P,
    S,
    blend,
    cabelo,
    cams,
    choque,
    clip,
    extra_shape,
    fixed,
    grid,
    hair,
    mix,
    ref,
    sample,
    tint,
    xyz,
)


def amostra(pontos):
    mask = cv2.fillPoly(np.zeros(ref.shape[:2], np.uint8), [np.array(pontos, "i")], 1)
    from scipy.ndimage import distance_transform_edt

    linha, coluna = distance_transform_edt(1 - mask, return_distances=False, return_indices=True)

    def res(x, y):
        x = x.clip(0, 1535)
        y = y.clip(0, 1023)
        i = y.astype(int)
        j = x.astype(int)
        c = sample(np.where(mask[i, j], x, coluna[i, j]), np.where(mask[i, j], y, linha[i, j]))
        return blend(
            np.array([126, 78, 49]), c, S((c[..., 0] - c[..., 2] - 7) / 19) * S((235 - c[..., 0]) / 24)
        )

    return res


testa = amostra(
    [
        (178, 111),
        (197, 77),
        (225, 59),
        (250, 57),
        (270, 38),
        (311, 23),
        (350, 25),
        (390, 38),
        (430, 79),
        (448, 116),
        (444, 174),
        (422, 215),
        (407, 139),
        (390, 111),
        (373, 148),
        (347, 163),
        (321, 161),
        (283, 143),
        (246, 94),
        (215, 104),
        (200, 153),
        (201, 192),
        (184, 162),
    ]
)
lateral = amostra(
    [
        (1122, 106),
        (1124, 83),
        (1180, 49),
        (1210, 29),
        (1251, 20),
        (1286, 24),
        (1334, 51),
        (1373, 80),
        (1405, 139),
        (1403, 192),
        (1381, 250),
        (1337, 304),
        (1308, 327),
        (1310, 281),
        (1340, 255),
        (1348, 220),
        (1338, 195),
        (1318, 189),
        (1297, 196),
        (1270, 221),
        (1249, 216),
        (1256, 164),
        (1242, 122),
        (1208, 82),
        (1177, 100),
        (1144, 116),
    ]
)
costas = cv2.imread(str(FICHA.with_name("ficha.png")))[:, :, ::-1].astype(float)


def posterior(x, y):
    # Horizontal e vertical calibradas com a vista posterior da ficha de corpo.
    Y = np.clip(18 + 0.814 * y, 26, 266)
    Y = mn(Y, 218 + 0.29 * mx(0, Y - 218))
    raio = P(
        Y, (26, 28), (41, 54), (75, 82), (104, 105), (135, 107), (170, 93), (212, 75), (249, 52), (266, 34)
    )
    X = 1879 - np.clip(0.783 * x, -raio, raio)
    cor = cv2.remap(costas, X.astype("f"), Y.astype("f"), cv2.INTER_LINEAR)
    return blend(
        np.array([91, 52, 32]), cor, S((cor[..., 0] - cor[..., 2] - 4) / 23) * S((224 - cor[..., 0]) / 25)
    )


def pigmento(p):
    x, y, z = np.moveaxis(p, -1, 0)
    a = abs(x)
    fx, fy = np.moveaxis(proj(p, cams[0]), -1, 0)
    px, py = np.moveaxis(proj(xyz(a, y, z), cams[2]), -1, 0)
    # Amostras da risca frontal e da lateral projetadas nas coordenadas de repouso
    fx = fx + 0.86 * mx(0, 193 - fx) - 0.86 * mx(0, fx - 426)
    f = testa(fx, fy)
    # Ramificar a textura antes da silhueta, fugindo da borda da imagem.
    px = px - 0.77 * mx(0, px - 1378) - S((py - 223) / 99) * S((px - 1334) / 60) * 18
    py = py - 0.64 * mx(0, py - 242)
    xx = px - 12 * S((px - 1368) / 32) + 0.4 * mx(0, py - 198)
    q = lateral(xx, py)
    q = blend(q, lateral(1355 + 9 * sin(y * 0.051 + x * 0.03), mn(235, py)), S((px - 1340) / 43))
    q = blend(q, posterior(x, y), S((-z - 42) / 57))
    c = blend(q, f, S((z - 24) / 49) * S((120 - a) / 41))
    i = y + 0.34 * x + 10 * sin(0.061 * z + 0.04 * x + 0.029 * y)
    k = 1 + 0.041 * sin(i * 1.55) + 0.023 * cos(i * 3.07) + 0.021 * sin(i * 5.3)
    return tint(c, k)


def casca():
    u, v = grid(440, 164)
    t = (u - 0.5) * 2 * pi
    deg = abs(t) * 180 / pi
    fim = P(
        deg,
        (0, 76),
        (23, 69),
        (32, 62),
        (42, 72),
        (49, 98),
        (58, 114),
        (64, 203),
        (66, 204),
        (74, 209),
        (81, 194),
        (90, 168),
        (99, 172),
        (106, 221),
        (117, 270),
        (136, 303),
        (160, 302),
        (180, 293),
    )
    fim += 5 * sin(7 * t) + -4 * G((t + 0.82) / 0.35) - 14 * G((t - 0.71) / 0.21)
    final = np.arccos(np.clip((160 - fim) / 160, -1, 1))
    b = mn(1, v / 0.968) * final
    y = 160 - 160 * cos(b)
    raio = sin(b) ** 0.87
    # O topo assimétrico sobe à direita da risca. O contorno afunila junto à costeleta.
    corte = S((v - 0.952) / 0.048)
    lado = G((deg - 74) / 21, (y - 179) / 54)
    x = 126.4 * raio * sin(t)
    z = (155 + 30 * S((115 - y) / 67)) * raio * cos(t)
    onda = sin(0.095 * y + 0.029 * z + 0.7 * sin(t * 6)) + sin(0.069 * z + 0.044 * y)
    cost = G((deg - 90) / 45)
    solco = (0.92 * sin(0.192 * y + 0.137 * z + 2.4 * sin(3 * t)) + 0.51 * cos(0.37 * y + 0.26 * z)) * cost
    relevo = 1 + 0.011 * onda + 0.006 * solco - 0.106 * lado - 0.173 * corte
    x = x * relevo + 4.2 * G((y - 95) / 39) * sin(t) - 4.3 * G((t + 2.5) / 0.48, (y - 137) / 54)
    z = z * relevo - 2.1 + 29 * G((abs(t) - 1.31) / 0.28, (y - 188) / 34)
    z += (
        25 * S((-z - 34) / 94)
        + 13 * G((t + 0.67) / 0.48, (y - 66) / 26)
        + 7 * G((t - 0.68) / 0.47, (y - 62) / 30)
    )
    x += np.sign(x) * 4.3 * G((deg - 76) / 23, (y - 100) / 37)
    # Régua de profundidade posterior, com curva contínua na nuca.
    alvo = P(
        y,
        (0, -34),
        (15, -83),
        (48, -117),
        (81, -135),
        (124, -145),
        (163, -143),
        (209, -128),
        (268, -89),
        (306, -55),
        (330, -42),
    )
    z = mix(
        z,
        (alvo - 5.26 * G((y - 152) / 105)) * sqrt(mx(0.05, 1 - (x / 143) ** 2)),
        S((-z - 43) / 52) * 0.74,
    )
    y += (
        0.63 * onda
        + 12.3 * G((x + 60) / 38, (y - 45) / 49) * S((z + 15) / 58)
        - 8 * G((x - 22) / 48, (y - 57) / 35)
    )
    p = xyz(x, y, z)
    p[:, -1] = p[:, 0]
    c = pigmento(p)
    c = blend(c, np.array([99, 58, 34]), 0.64 * S((y - 241) / 46) * S((-z - 18) / 46))
    c = tint(c, 1 - 0.18 * corte + 0.014 * lado - 0.149 * S((-z - 25) / 75))
    c = blend(
        c,
        lateral(1258 + sin(t * 14) * 14 + 24 * S((y - 163) / 72), mn(209, y + 14)),
        0.77 * G((deg - 72) / 21, (y - 183) / 50),
    )
    c = tint(c, 1 + 0.09 * G((deg - 76) / 16, (y - 146) / 58))
    c = tint(
        c,
        1
        + (0.139 * sin(0.81 * z - 0.14 * y + 0.87 * sin(0.024 * y)) + 0.071 * sin(1.92 * z - 0.41 * y))
        * G((deg - 71) / 15, (y - 187) / 33),
    )
    fixed("Coroa, costeletas e nuca", cabelo, hair, p, c, True)


casca()


def unit(p):
    return p / np.linalg.norm(p, axis=-1, keepdims=True).clip(1e-7)


def mecha(nome, pts, largura, h, seed, ponta=1.04):
    pts = np.array(pts)
    u, v = grid(163, 104)
    passos = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    curva = CubicSpline(passos / passos[-1], pts)
    p = curva(u)
    t = unit(curva(u, 1))
    n = unit((p - [0, 149, -6]) / [125, 154, 150])
    lat = unit(np.cross(t, n))
    normal = unit(np.cross(lat, t))
    ang = v * 2 * pi
    w = ang + 0.21 * sin(4.2 * u + seed) + 0.18 * cos(2 * ang + seed) + 0.28 * u
    fibra = 0.69 * sin(5 * w + seed) + 0.41 * sin(11 * w + u * 4) + 0.16 * cos(17 * w - 3 * u)
    raio = sin(pi * u) ** (0.52 + (ponta - 0.52) * u)
    p += (
        lat * (sin(ang) * largura * raio)[..., None]
        + normal * ((cos(ang) + 0.064 * fibra) * h * raio)[..., None]
    )
    if seed > 7:
        p[..., 0] *= 1.0 - 0.082 * G(u / 0.28) - 0.159 * S((u - 0.53) / 0.38)
        p[..., 2] -= 5 * G(u / 0.26)
    if seed in (0.73, 1.8, 1.3, 2.5):
        p[..., 1] -= (3.26 if seed != 2.5 else -0.33) * sin(u * pi) ** 0.68
    c = pigmento(p)
    if seed in (0.73, 1.8, 1.3):
        xx = np.clip(310 + 1.055 * p[..., 0], 243, 383)
        yy = P(xx, (243, 93), (261, 103), (289, 128), (320, 143), (348, 143), (369, 135), (383, 122))
        yy -= sin(ang) * (22 if seed == 0.73 else 5) * raio
        yy += 11 if seed == 1.8 else -3
        c = testa(xx, yy)
    if seed in (5.4, 4.5):
        c = testa(241 - 45 * sin(1.98 * u) + 6.8 * sin(ang), 79 + u**1.84 * 57 - 13 * sin(ang))
    if seed > 7:
        cor = lateral(1234 + 89 * u + 10 * sin(ang), 70 + 136 * u - 8 * sin(ang))
        c = tint(blend(c, cor, 0.51), 1.032 + 0.092 * sin(22 * w) + 0.052 * sin(11 * w + u * 4) - 0.09 * u)
    if seed == 4.5:
        c = tint(c, 1 - 0.34 * S((u - 0.45) / 0.39))
    if seed == 2.5:
        c = tint(np.array([154, 97, 62]), 1 + 0.155 * fibra + 0.092 * u)
    detalhe = 0.053 * sin(38 * w + seed) + 0.036 * cos(55 * w + u * 7) + 0.033 * sin(78 * w - 6 * u)
    c = tint(c, 1.054 + 0.078 * fibra + detalhe - 0.107 * G((u - 0.04) / 0.16))
    fixed(nome, cabelo, hair, p, c, True)


mecha(
    "01 · Onda da franja",
    [
        [-67, 60, 87],
        [-51, 55, 124],
        [-36, 60, 143],
        [-11, 77, 160],
        [15, 88, 159],
        [45, 84, 149],
        [63, 80, 141],
        [70, 65, 122],
    ],
    18.54,
    14.36,
    0.73,
)
mecha(
    "02 · Retorno inferior",
    [
        [-57, 50, 109],
        [-32, 70, 137],
        [-11, 91, 148],
        [17, 102, 155],
        [47, 96, 151],
        [66, 77, 135],
        [68, 63, 118],
    ],
    8.5,
    7.7,
    1.8,
)
mecha(
    "03 · Faixa superior",
    [
        [-59, 59, 103],
        [-37, 41, 128],
        [-7, 40, 139],
        [40, 52, 137],
        [75, 62, 116],
        [100, 80, 76],
        [115, 100, 36],
    ],
    20,
    11,
    3,
)
mecha(
    "04 · Crista",
    [[-64, 60, 91], [-31, 32, 94], [3, 28, 98], [45, 33, 95], [88, 51, 82], [106, 83, 61], [118, 112, 30]],
    21.5,
    13.3,
    4.43,
)
mecha(
    "05 · Esquerda",
    [[-54, 65, 126], [-68, 51, 121], [-91, 59, 109], [-107, 85, 90], [-112, 110, 66], [-102, 130, 46]],
    16.26,
    9.15,
    5.4,
)
mecha(
    "06 · Têmpora",
    [[-55, 58, 112], [-75, 62, 121], [-92, 80, 118], [-99, 94, 98], [-98, 97, 82], [-94, 106, 51]],
    12.2,
    9.5,
    4.5,
)
mecha(
    "07 · Ponta solta",
    [[-54, 51, 108], [-58, 64, 132], [-63, 91, 143], [-69, 99, 134], [-81, 105, 121]],
    3.7,
    1.97,
    2.5,
    1.35,
)
mecha(
    "08 · Ponta direita",
    [[41, 75, 142], [58, 80, 145], [67, 86, 141], [69, 98, 132], [65, 109, 120]],
    3.42,
    2.11,
    1.3,
    1.9,
)

# As costeletas se dividem em uma mecha de apoio e fios mais finos na testa.
for lado in (-1, 1):

    def faixa(i, pontos, w, h):
        mecha("Têmpora %d · %d" % (i, lado), np.array(pontos) * [lado, 1, 1], w, h, 7 + i * 0.47, 1.46)

    faixa(
        1,
        [[72, 64, 76], [94, 92, 79], [102, 127, 71], [108, 146, 60], [110, 177, 47], [98, 191, 46]],
        16,
        7,
    )
    faixa(2, [[80, 76, 78], [99, 101, 86], [111, 133, 69], [116, 148, 47], [102, 164, 22]], 14, 6)
    faixa(3, [[74, 47, 99], [97, 65, 99], [113, 90, 77], [125, 124, 43], [105, 151, 20]], 14, 7)
    faixa(
        4,
        [[54, 25, 67], [86, 37, 65], [110, 64, 44], [126, 93, 26], [126, 145, -11], [100, 175, -34]],
        13,
        7,
    )
    faixa(5, [[73, 70, 73], [91, 91, 89], [99, 104, 86], [102, 120, 82], [106, 144, 58]], 3.6, 2)
    faixa(6, [[68, 58, 82], [85, 87, 91], [88, 104, 92], [100, 130, 82], [104, 141, 49]], 1.84, 1.63)


def arrepio():
    # As guias seguem a sexta expressão da ficha em planos de profundidade distintos.
    for o in list(cabelo.objects):
        me = o.data
        pos = np.empty(len(me.vertices) * 3, "f")
        me.vertices.foreach_get("co", pos)
        p = pos.reshape(-1, 3) * 1000
        x, y, z = p[:, 0], 167 - p[:, 2], -p[:, 1]
        if o.name.startswith("Coroa"):
            k = S((135 - y) / 74)
            f = S((z - 40) / 60) * k
            a = xyz(
                x * (1 - 0.07 * k),
                y + 10 * k + 19 * f + 33 * G((y - 178) / 60),
                z - 45 * f - 4 * G((y - 172) / 62, (z - 41) / 50),
            )
        elif o.name.startswith("Têmpora "):
            a = xyz(x * (0.81 + 0.19 * S((y - 131) / 65)), y + 9, z - 19)
        else:
            a = xyz(x * 0.52, 65 + y * 0.52, z * 0.39)
        cor = np.empty(len(me.vertices) * 4, "f")
        me.color_attributes["Sorriso"].data.foreach_get("color_srgb", cor)
        extra_shape(o, a, cor.reshape(-1, 4)[:, :3] * 215, "Choque")
    # Posição dos eixos na ficha. Cada camada recua na direção da nuca.
    guias = [
        (12, 2, [(1217, 629), (1180, 593), (1156, 575), (1146, 552), (1131, 542), (1126, 548)]),
        (16, 5, [(1220, 610), (1181, 574), (1162, 546), (1164, 518), (1182, 506)]),
        (
            28,
            17,
            [
                (1236, 606),
                (1206, 577),
                (1204, 539),
                (1221, 518),
                (1246, 504),
                (1251, 485),
                (1248, 467),
                (1264, 456),
            ],
        ),
        (24, 6, [(1245, 618), (1217, 574), (1232, 534), (1256, 510), (1255, 483), (1252, 467)]),
        (
            28,
            59,
            [(1254, 616), (1240, 563), (1257, 540), (1290, 515), (1299, 490), (1313, 475), (1342, 480)],
        ),
        (24, 13, [(1287, 621), (1313, 569), (1347, 547), (1361, 522), (1374, 512), (1399, 517)]),
        (23, 5, [(1302, 655), (1357, 603), (1399, 592), (1422, 579), (1431, 567), (1428, 558)]),
        (31, 17, [(1308, 656), (1352, 606), (1389, 604), (1414, 586), (1432, 582), (1445, 589)]),
        (
            22,
            14,
            [(1284, 684), (1337, 655), (1386, 666), (1412, 658), (1436, 644), (1453, 650), (1462, 663)],
        ),
        (29, 21, [(1283, 698), (1336, 673), (1372, 693), (1406, 712), (1428, 710), (1445, 701)]),
        (
            21,
            25,
            [(1256, 743), (1316, 715), (1352, 714), (1392, 730), (1429, 725), (1441, 714), (1442, 699)],
        ),
        (22, 41, [(1271, 746), (1309, 726), (1354, 745), (1395, 738), (1424, 740), (1440, 763)]),
        (
            21,
            64,
            [(1220, 760), (1276, 762), (1309, 779), (1341, 781), (1364, 804), (1366, 831), (1352, 851)],
        ),
        (23, 35, [(1211, 784), (1264, 786), (1294, 802), (1316, 830), (1342, 836), (1352, 851)]),
        (21, 19, [(1200, 795), (1233, 823), (1263, 839), (1301, 843), (1319, 858)]),
        (21, 31, [(1199, 779), (1210, 817), (1222, 843), (1247, 862)]),
        (17, 68, [(1199, 602), (1192, 564), (1200, 534), (1222, 511), (1244, 500)]),
        (21, 88, [(1236, 604), (1221, 563), (1242, 524), (1257, 508), (1255, 472)]),
        (
            32,
            118,
            [(1251, 613), (1257, 573), (1294, 557), (1334, 552), (1352, 536), (1369, 513), (1393, 512)],
        ),
        (21, 127, [(1249, 610), (1284, 580), (1317, 578), (1351, 574), (1375, 557), (1381, 539)]),
        (
            35,
            136,
            [(1255, 638), (1306, 608), (1356, 614), (1396, 615), (1411, 594), (1428, 580), (1441, 585)],
        ),
        (20, 130, [(1263, 649), (1312, 628), (1346, 633), (1382, 637), (1413, 630), (1429, 614)]),
        (
            31,
            158,
            [
                (1269, 655),
                (1299, 636),
                (1321, 645),
                (1350, 675),
                (1379, 673),
                (1412, 674),
                (1430, 650),
                (1448, 642),
                (1461, 653),
            ],
        ),
        (
            28,
            149,
            [(1264, 688), (1290, 678), (1319, 692), (1346, 723), (1385, 734), (1418, 723), (1438, 713)],
        ),
        (
            27,
            150,
            [(1250, 719), (1295, 716), (1326, 749), (1351, 766), (1382, 774), (1404, 784), (1416, 801)],
        ),
        (
            21,
            127,
            [(1259, 744), (1299, 747), (1323, 773), (1336, 797), (1355, 812), (1363, 834), (1353, 854)],
        ),
    ]
    # Mechas menores, com ondas em contrafase na raiz e na ponta.
    guias.extend(
        [
            (14, 86, [(1223, 596), (1192, 560), (1206, 528), (1234, 508), (1246, 479), (1242, 470)]),
            (17, 95, [(1230, 605), (1244, 559), (1284, 529), (1300, 505), (1316, 477), (1333, 474)]),
            (16, 151, [(1269, 668), (1292, 639), (1320, 665), (1351, 702), (1392, 706), (1410, 693)]),
            (17, 140, [(1264, 751), (1286, 780), (1314, 787), (1333, 811), (1349, 830)]),
            (21, 87, [(1211, 783), (1235, 816), (1260, 830), (1280, 839), (1298, 831)]),
            (15, 69, [(1273, 697), (1258, 668), (1275, 650), (1274, 625), (1263, 611)]),
        ]
    )
    guias.extend(
        [
            (22, 106, [(1214, 775), (1243, 813), (1265, 829), (1298, 838), (1321, 858)]),
            (17, 126, [(1272, 736), (1301, 774), (1330, 791), (1342, 822), (1344, 834)]),
            (18, 158, [(1242, 613), (1288, 621), (1304, 666), (1323, 692), (1358, 703)]),
        ]
    )
    m = rot(choque)
    for j, (raio, depth, ps) in enumerate(guias):
        if j in (11, 12, 13, 14, 15, 24, 25):
            ps = [
                (x, y + (9 if j in (11, 13, 14, 15) else 13) * np.sin(np.pi * i / (len(ps) - 1)))
                for i, (x, y) in enumerate(ps)
            ]
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ps, axis=0), axis=1) ** 0.65)]
        t = t / t[-1]
        p = np.c_[(np.asarray(ps) - choque[:2]) / choque[2], depth + 14 * sin(t * 4.2 + j) - 27 * t] @ m
        p[0] = mix(p[0], [0, 83, 0], 0.32)
        u, v = grid(84, 48)
        linha = CubicSpline(t, p)
        pos = linha(u)
        d = unit(linha(u, 1))
        pos += m[0] * ((2.1 + 1.5 * sin(j + 2)) * sin(9.7 * u + j) * sin(u * pi))[..., None]
        lat = unit(np.cross(d, m[2]))
        n = unit(np.cross(lat, d))
        a = 2 * pi * v
        w = a + 0.55 * u + 0.32 * sin(j + u * 6)
        g = sin(6 * w + j) + 0.44 * cos(14 * w + 2 * j) + 0.21 * sin(23 * w - 6 * u)
        r = (
            raio
            * clip(u / 0.32) ** 0.53
            * (1 - u**1.8) ** (1.25 + 0.22 * S((u - 0.62) / 0.26) + 0.114 * sin(j * 2))
            * (1.21 + 0.093 * g - 0.21 * S((u - 0.57) / 0.37))
        )
        pos += lat * (sin(a) * r)[..., None] + n * (cos(a) * r * 0.89)[..., None]
        xx, yy = np.moveaxis(proj(pos, choque), -1, 0)
        co = sample(xx, yy)
        ok = S((co[..., 0] - co[..., 2] - 7) / 24) * S((219 - co[..., 0]) / 39)
        fibra = tint(np.array([151, 96, 59]), (0.57 + 0.057 * g + 0.74 * u + 0.053 * sin(u * 12 + j)))
        c = blend(fibra, co, ok * 0.955)
        c = tint(
            c,
            1.008
            + 0.018 * g
            + 0.086 * sin(31 * w + 1.2 * u)
            + 0.066 * cos(47 * w - 4 * u)
            + 0.17 * u
            + 0.05 * G((yy - 533) / 65),
        )
        for lado in [1, -1] if j >= 16 else [1]:
            pp = pos * [lado, 1, 1]
            if lado < 0:
                pp = mix(pp, [0, 104, -24], 0.315 + 0.164 * u[..., None])
            ob = fixed(
                "Arrepio %02d · %s" % (j, "D" if lado > 0 else "E"),
                cabelo,
                hair,
                mix(pp, [0, 100, 0], 0.76),
                c,
                lado > 0,
            )
            extra_shape(ob, pp, c, "Choque")
        if j in (0, 3, 7, 16, 23):
            continue
        # Fios finos que se afastam da mecha até a ponta.
        for lado in (-1, 1, -2, 2):
            a0 = 12 if lado > 0 else 36
            centro = pos[a0, :]
            tv = np.linspace(0, 1, len(centro))[:, None]
            afastamento = (
                lado * (1.15 + 1.24 * sin(tv * 8 + j + (abs(lado) - 1) * 1.8)) * S((tv - 0.51) / 0.38)
            )
            centro = centro + lat[a0, :] * afastamento + d[a0, :] * (4.8 * cos(j * 2.4 + lado) * tv**5)
            nn = unit(np.gradient(centro, axis=0))
            nl = unit(np.cross(nn, m[2]))
            nv = unit(np.cross(nn, nl))
            ang = np.linspace(0, pi * 2, 7)[None, :, None]
            bias = nl[:, None] * sin(ang) + nv[:, None] * cos(ang)
            fio = (
                centro[:, None]
                + bias * ((0.46 if abs(lado) == 1 else 0.31) * sin(pi * tv) ** 0.44)[:, None]
            )
            pigmento = tint(c[a0, :, None], 1.05)
            fino = fixed(
                "Fio elétrico %d · %d" % (j, lado),
                cabelo,
                hair,
                mix(fio, [0, 100, 0], 0.76),
                pigmento,
                True,
            )
            extra_shape(fino, fio, pigmento, "Choque")


arrepio()
