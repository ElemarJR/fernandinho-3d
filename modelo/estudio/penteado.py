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
        (alvo - 16.2 * G((y - 152) / 105)) * sqrt(mx(0.05, 1 - (x / 143) ** 2)),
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
            a = xyz(x * (1 - 0.07 * k), y + 10 * k + 19 * f, z - 45 * f)
        elif o.name.startswith("Têmpora "):
            a = xyz(x * (0.81 + 0.19 * S((y - 131) / 65)), y + 9, z - 19)
        else:
            a = xyz(x * 0.52, 65 + y * 0.52, z * 0.39)
        cor = np.empty(len(me.vertices) * 4, "f")
        me.color_attributes["Sorriso"].data.foreach_get("color_srgb", cor)
        extra_shape(o, a, cor.reshape(-1, 4)[:, :3] * 215, "Choque")
    guias = [
        (16, 0, [(1211, 611), (1188, 566), (1156, 550), (1138, 535), (1125, 547)]),
        (17, 19, [(1218, 607), (1187, 564), (1167, 546), (1166, 519), (1175, 508)]),
        (21, 10, [(1233, 602), (1207, 550), (1209, 517), (1235, 489), (1241, 467), (1261, 456)]),
        (18, 26, [(1235, 600), (1236, 551), (1260, 520), (1279, 489), (1306, 472), (1325, 476)]),
        (
            22,
            27,
            [(1241, 609), (1261, 571), (1285, 555), (1306, 524), (1314, 493), (1333, 476), (1354, 478)],
        ),
        (22, 4, [(1286, 620), (1312, 560), (1354, 541), (1372, 513), (1395, 506)]),
        (19, -3, [(1304, 646), (1356, 590), (1390, 587), (1418, 551), (1438, 567)]),
        (24, 29, [(1301, 658), (1359, 607), (1387, 612), (1427, 585), (1442, 589)]),
        (23, 12, [(1316, 672), (1370, 644), (1401, 655), (1442, 635), (1464, 658)]),
        (21, 18, [(1298, 697), (1360, 678), (1403, 697), (1431, 676), (1457, 680)]),
        (22, 17, [(1300, 719), (1357, 721), (1392, 739), (1433, 714), (1444, 695)]),
        (21, 56, [(1281, 733), (1320, 751), (1364, 767), (1405, 750), (1437, 758)]),
        (17, 43, [(1261, 775), (1308, 759), (1349, 784), (1394, 788), (1414, 807)]),
        (21, 25, [(1255, 791), (1295, 787), (1334, 820), (1370, 815), (1401, 837)]),
        (19, 31, [(1230, 791), (1264, 829), (1310, 830), (1336, 855)]),
        (21, 28, [(1222, 793), (1238, 835), (1274, 848), (1291, 863)]),
        (13, 86, [(1193, 597), (1198, 556), (1228, 531), (1246, 506), (1266, 477)]),
        (21, 119, [(1232, 611), (1245, 566), (1288, 540), (1309, 503), (1328, 482), (1352, 482)]),
        (31, 120, [(1243, 618), (1263, 570), (1318, 556), (1356, 521), (1381, 509), (1401, 517)]),
        (25, 150, [(1248, 624), (1292, 592), (1337, 589), (1374, 557), (1407, 544)]),
        (26, 144, [(1256, 629), (1307, 617), (1356, 619), (1394, 605), (1417, 580), (1436, 582)]),
        (25, 149, [(1262, 636), (1310, 625), (1367, 653), (1404, 633), (1435, 624)]),
        (25, 164, [(1267, 655), (1303, 654), (1338, 690), (1378, 695), (1413, 711), (1426, 738)]),
        (22, 158, [(1260, 679), (1303, 692), (1342, 737), (1396, 734), (1430, 756)]),
        (25, 148, [(1270, 716), (1305, 715), (1346, 759), (1390, 777), (1412, 797)]),
        (19, 121, [(1274, 755), (1316, 750), (1346, 783), (1357, 830), (1372, 851)]),
    ]
    m = rot(choque)
    for j, (raio, depth, ps) in enumerate(guias):
        t = np.linspace(0, 1, len(ps))
        p = np.c_[(np.asarray(ps) - choque[:2]) / choque[2], depth + 14 * sin(t * 4.2 + j) - 27 * t] @ m
        p[0] = mix(p[0], [0, 83, 0], 0.304)
        u, v = grid(53, 39)
        linha = CubicSpline(t, p)
        pos = linha(u)
        d = unit(linha(u, 1))
        pos += m[0] * (4.2 * sin(7 * u + j) * sin(u * pi))[..., None]
        lat = unit(np.cross(d, m[2]))
        n = unit(np.cross(lat, d))
        a = 2 * pi * v
        w = a + 0.35 * u + 0.21 * sin(j + u * 6)
        g = sin(6 * w + j) + 0.44 * cos(14 * w + 2 * j) + 0.21 * sin(23 * w - 6 * u)
        r = raio * clip(u / 0.26) ** 0.68 * (1 - u**1.46) ** 1.48 * (1.55 + 0.116 * g)
        pos += lat * (sin(a) * r)[..., None] + n * (cos(a) * r * 0.89)[..., None]
        xx, yy = np.moveaxis(proj(pos, choque), -1, 0)
        co = sample(xx, yy)
        ok = S((co[..., 0] - co[..., 2] - 7) / 24) * S((219 - co[..., 0]) / 39)
        fibra = tint(np.array([151, 96, 59]), (0.77 + 0.097 * g + 0.31 * u + 0.11 * sin(u * 12 + j)))
        c = blend(fibra, co, ok * 0.83)
        c = tint(c, 1 + 0.054 * g + 0.072 * sin(29 * w) + 0.064 * cos(13 * w + 3 * u) + 0.25 * u)
        for lado in [1, -1] if j >= 16 else [1]:
            pp = pos * [lado, 1, 1]
            if lado < 0:
                pp = mix(pp, [0, 104, -24], 0.204 + 0.141 * u[..., None])
            ob = fixed(
                "Arrepio %02d · %s" % (j, "D" if lado > 0 else "E"),
                cabelo,
                hair,
                mix(pp, [0, 100, 0], 0.76),
                c,
                lado > 0,
            )
            extra_shape(ob, pp, c, "Choque")


arrepio()
