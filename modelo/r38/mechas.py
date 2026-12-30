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
        (22, 96, [(1252, 761), (1260, 798), (1244, 831), (1216, 855)]),
        (21, 130, [(1263, 756), (1277, 792), (1298, 820), (1321, 852)]),
        (13, 112, [(1261, 763), (1263, 800), (1280, 828), (1302, 837)]),
        (21, 122, [(1230, 791), (1250, 816), (1290, 832), (1317, 843), (1320, 858)]),
        (16, 145, [(1280, 720), (1304, 762), (1350, 789), (1365, 808), (1351, 836)]),
        (12, 157, [(1208, 565), (1242, 552), (1307, 562), (1351, 532), (1371, 511), (1394, 516)]),
        (13, 166, [(1257, 651), (1289, 672), (1322, 712), (1377, 728), (1410, 718), (1440, 712)]),
    ],
    "315": [
        (18, 144, [(182, 107), (151, 118), (119, 125), (101, 115), (89, 100)]),
        (14, 158, [(172, 91), (148, 92), (121, 102), (99, 99), (97, 85)]),
    ],
    "589": [
        (17, 80, [(247, 115), (218, 83), (198, 69), (172, 62), (146, 78)]),
        (16, 123, [(228, 116), (229, 163), (222, 208), (218, 240), (225, 256)]),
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
            xy = eixo(t) + normal * (r * np.sin(a))[..., None]
            z = d - 32 * np.cos(np.pi * t) ** 4 + r * np.cos(a) * 0.78
            p = np.concatenate([(xy - cam[:2]) / cam[2], z[..., None]], -1) @ m
            rgb = sample(*np.moveaxis(xy, -1, 0)) if not nome.isdigit() else np.zeros_like(p)
            if nome == "216":
                u, v = np.moveaxis(xy, -1, 0)
                rgb = sample(u + 100, v - 11)
            if nome == "315":
                u, v = np.moveaxis(xy, -1, 0)
                rgb = sample(u * 0.84 + 1037, v - 13)
            if nome == "589" and j == 0:
                u, v = np.moveaxis(xy, -1, 0)
                rgb = sample(1166 + (u - 157) * 0.92, 50 + (v - 60) * 0.8)
            red, green, blue = np.moveaxis(rgb, -1, 0)
            h = S((red - blue - 13) / 25) * S((220 - red) / 42)
            base = tint(np.array([125, 75, 44]), 1 + 0.24 * np.cos(a) + 0.13 * tracos)
            c = tint(blend(base, rgb * 1.06, h * 0.94), 1 + 0.044 * tracos + 0.06 * np.cos(31 * a))
            if nome == "choque" and j <= 4:
                c = tint(c, 0.83)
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
