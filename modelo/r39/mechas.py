"""Volumes de transição na risca, atrás da orelha e na curva da franja."""

import numpy as np
from scipy.interpolate import CubicSpline
from oficina import cabelo, hair, fixed, drive, vistas, transform, sample, S, blend, tint, grid
from calibrar import rot
from refino import chaves

guias = {
    "perfil": [
        (16, 144, [(1257, 84), (1241, 123), (1256, 160), (1256, 204), (1264, 219)]),
        (13, 135, [(1256, 94), (1259, 141), (1273, 167), (1280, 202), (1275, 217)]),
        (10, 152, [(1238, 105), (1236, 142), (1247, 166), (1252, 192), (1254, 217)]),
        (18, 142, [(1239, 121), (1253, 155), (1259, 196), (1263, 221)]),
        (11, 149, [(1206, 83), (1237, 91), (1263, 106), (1294, 128)]),
    ],
    "tres": [
        (17, 167, [(806, 86), (811, 124), (826, 161), (828, 194), (837, 217)]),
        (11, 170, [(801, 93), (803, 127), (816, 163), (823, 199), (821, 215)]),
        (11, 174, [(652, 84), (634, 104), (624, 119), (632, 140)]),
    ],
    "216": [
        (5, 132, [(148, 89), (138, 112), (130, 132), (115, 151)]),
        (13, 129, [(99, 157), (104, 115), (128, 96), (143, 102)]),
    ],
    "susto": [
        (15, 175, [(217, 584), (233, 565), (258, 550), (283, 563), (309, 571)]),
        (13, 184, [(246, 550), (271, 553), (300, 567), (342, 575), (375, 565)]),
        (16, 175, [(243, 554), (269, 539), (301, 555), (345, 574), (379, 575)]),
        (10, 161, [(207, 605), (222, 582), (249, 558), (274, 562)]),
        (24, 130, [(189, 633), (207, 581), (229, 563), (249, 567), (276, 553)]),
        (13, 159, [(201, 610), (216, 578), (232, 559), (254, 554), (269, 546)]),
        (17, 158, [(208, 601), (223, 570), (250, 559), (279, 567), (298, 579)]),
    ],
    "neutra": [(15, 125, [(625, 641), (638, 588), (658, 563), (676, 552), (696, 552)])],
    "frente": [(21, 132, [(185, 175), (193, 118), (215, 88), (241, 82), (254, 90)])],
    "choque": [
        (27, 94, [(1240, 764), (1249, 798), (1240, 826), (1208, 861)]),
        (25, 99, [(1233, 774), (1251, 811), (1271, 826), (1306, 837), (1320, 855)]),
        (21, 123, [(1273, 698), (1302, 750), (1305, 792), (1333, 817), (1342, 838)]),
        (24, 139, [(1287, 689), (1316, 738), (1353, 779), (1364, 812), (1350, 850)]),
        (19, 152, [(1282, 674), (1322, 726), (1356, 766), (1408, 780), (1421, 798)]),
        (21, 166, [(1300, 662), (1344, 697), (1377, 723), (1424, 728), (1445, 757)]),
        (13, 143, [(1302, 684), (1351, 704), (1391, 727), (1429, 723), (1440, 702)]),
        (13, 141, [(1225, 770), (1243, 811), (1232, 839), (1219, 861)]),
        (12, 157, [(1208, 565), (1242, 552), (1307, 562), (1351, 532), (1371, 511), (1394, 516)]),
        (12, 161, [(1294, 664), (1328, 685), (1364, 704), (1392, 704), (1419, 696)]),
    ],
    "315": [
        (15, 131, [(234, 99), (224, 130), (225, 161), (244, 203), (249, 234)]),
        (18, 144, [(182, 107), (151, 118), (119, 125), (101, 115), (89, 100)]),
        (14, 158, [(172, 91), (148, 92), (121, 102), (99, 99), (97, 85)]),
        (21, 93, [(266, 63), (305, 89), (339, 129), (355, 171), (361, 214)]),
        (16, 91, [(220, 81), (267, 110), (304, 145), (336, 198), (347, 238)]),
    ],
    "589": [
        (23, 166, [(123, 46), (133, 68), (166, 77), (185, 92), (189, 118)]),
        (21, 151, [(115, 70), (141, 53), (180, 54), (221, 72), (252, 118)]),
        (8, 147, [(121, 76), (128, 99), (155, 117), (165, 145)]),
        (16, 104, [(238, 112), (233, 163), (222, 208), (218, 240), (225, 256)]),
        (21, 52, [(299, 66), (346, 100), (373, 144), (380, 200), (366, 260)]),
    ],
}


def instalar():
    for nome, lista in guias.items():
        cam = vistas[nome][0]
        m = rot(cam)
        for j, (largura, d, pontos) in enumerate(lista):
            t, a = grid(72, 36)
            a *= np.pi * 2
            eixo = CubicSpline(np.linspace(0, 1, len(pontos)), pontos)
            tangent = eixo(t, 1)
            tangent /= np.linalg.norm(tangent, axis=-1, keepdims=True)
            normal = tangent[..., ::-1] * [-1, 1]
            tracos = np.sin(a * 8 + t * 3) + 0.47 * np.cos(17 * a - t * 5)
            r = largura * np.sin(t * np.pi) ** 0.69 * (1 + 0.057 * tracos)
            if nome == "choque":
                r *= 1.28 - 0.94 * S((t - 0.44) / 0.56)
            xy = eixo(t) + normal * (r * np.sin(a))[..., None]
            if nome == "choque":
                x, y = np.moveaxis(xy, -1, 0)
                k = S((x - 1312) / 90) * S((y - 701) / 60)
                xy += (
                    normal
                    * (k * (2.9 * np.sin(t * 11 + 0.4 * j) + 1.17 * np.sin(6 * a + t * 5)))[..., None]
                )
                xy[..., 0] -= 9 * k
            if nome == "susto":
                x, y = np.moveaxis(xy, -1, 0)
                xy[..., 0] += 11 * S((243 - x) / 29) * S((589 - y) / 48)
            z = d - 32 * np.cos(np.pi * t) ** 4 + r * np.cos(a) * 0.78
            p = np.concatenate([(xy - cam[:2]) / cam[2], z[..., None]], -1) @ m
            rgb = sample(*np.moveaxis(xy, -1, 0)) if not nome.isdigit() else np.zeros_like(p)
            if nome == "216":
                u, v = np.moveaxis(xy, -1, 0)
                rgb = sample(u + 100, v - 11)
            if nome == "315":
                u, v = np.moveaxis(xy, -1, 0)
                rgb = sample(u * 0.84 + 1037, v - 13)
            if nome == "589" and j < 3:
                u, v = np.moveaxis(xy, -1, 0)
                rgb = sample(1166 + (u - 157) * 0.92, 50 + (v - 60) * 0.8)
            red, green, blue = np.moveaxis(rgb, -1, 0)
            h = S((red - blue - 13) / 25) * S((220 - red) / 42)
            base = tint(np.array([125, 75, 44]), 1 + 0.24 * np.cos(a) + 0.13 * tracos)
            c = tint(blend(base, rgb * 1.06, h * 0.94), 1 + 0.044 * tracos + 0.06 * np.cos(31 * a))
            if nome == "choque":
                fibra = tint(np.array([142, 86, 54]), 0.62 + 0.64 * t + 0.045 * tracos)
                c = tint(blend(fibra, rgb, h * 0.98), 1 + 0.042 * tracos + 0.045 * np.sin(43 * a + 3 * t))
            if nome in ("315", "216", "589"):
                from lapidar import local, fibra

                zz = xy.reshape(-1, 2)
                _, cor = local(nome, *zz.T)
                c += 0.53 * cor.reshape(c.shape)
                if nome == "315" and j == 0:
                    c *= 0.61
                if nome == "589" and j in (3, 4):
                    c *= 0.71
                if nome == "589" and j == 2:
                    c *= 0.79
                c = fibra(nome, *zz.T, c.reshape(-1, 3)).reshape(c.shape)
                c = tint(c, 1 + 0.042 * tracos + 0.04 * np.sin(41 * a + 8 * t))
            miolo = p * 0.19 + [0, 80, 0]
            repouso = p if nome == "neutra" else miolo
            obj = fixed("Raiz · %s · %d" % (nome, j), cabelo, hair, repouso, c, True)
            obj.shape_key_add(name="Base")
            for k, v in chaves.items():
                delta = (p if k == nome else miolo) - repouso
                if k in ("perfil", "tres", "315", "216"):
                    delta -= (p if nome == "frente" else miolo) - repouso
                if k == "589":
                    delta -= 0.271 * ((p if nome == "susto" else miolo) - repouso)
                if not np.any(delta):
                    continue
                key = obj.shape_key_add(name=v, from_mix=False)
                key.data.foreach_set("co", transform(repouso + delta).astype("f").ravel())
                drive(key, "value", v)
            for chave in ("Sorriso lateral", "Sorriso amplo", "Concentração", "Defesa", "Impulso"):
                attr = obj.data.color_attributes.new(name=chave, type="BYTE_COLOR", domain="POINT")
                rgba = np.ones((len(attr.data), 4), "f")
                rgba[:, :3] = np.clip(c.reshape(-1, 3) / 255, 0, 1)
                attr.data.foreach_set("color_srgb", rgba.ravel())
