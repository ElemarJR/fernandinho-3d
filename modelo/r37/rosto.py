import numpy as np
from numpy import cos, exp, pi, sin, sqrt
from numpy import maximum as mx
from numpy import minimum as mn

import oficina
from calibrar import proj
from oficina import (
    G,
    P,
    S,
    base,
    blend,
    boca,
    cams,
    clip,
    extra_shape,
    eyes,
    fixed,
    grid,
    group,
    hair,
    mix,
    neutral,
    olhos,
    sample,
    skin,
    surface,
    tint,
    white,
    xyz,
)

pose = None


# O meridiano de referência mede 104 mm entre o centro e a têmpora.
def limites(h, s):
    w = P(
        h,
        (13, 0),
        (27, 52),
        (58, 88),
        (95, 104),
        (146, 102),
        (182, 101),
        (214, 103),
        (237, 102),
        (257, 96),
        (286, 84),
        (307, 72),
        (325, 55),
        (336, 32),
        (339, 17),
        (340, 0),
    )
    fr = P(
        h,
        (13, -2),
        (27, 67),
        (58, 114),
        (99, 135),
        (145, 148),
        (163, 147),
        (178, 138),
        (198, 141),
        (220, 147),
        (247, 154),
        (263, 153),
        (280, 151),
        (293, 153),
        (316, 163),
        (327, 163),
        (335, 156),
        (339, 151),
        (340, 140),
    )
    bk = P(
        h,
        (13, -2),
        (27, -67),
        (62, -109),
        (110, -124),
        (170, -125),
        (207, -111),
        (255, -75),
        (280, -38),
        (302, 33),
        (320, 90),
        (335, 109),
        (340, 140),
    )
    return w, fr, bk


def bocaY(t, s):
    a = abs(t)
    if pose == "Susto":
        return 251.8 + 37.8 * a**3.91 + 5.78 * t, 39.52 * (1 - a**4.21) ** 0.75
    if pose == "Choque":
        return 250.4 - 3.7 * a * a + 3.1 * a**12, 51.5 * (1 - a**3.05) ** 0.586
    y = mix(267 - 3.71 * a * a, 254.78 - 24.1 * a**2.4 - 2.78 * t * a + 3.18 * a**38, s)
    # Vão entre as bordas da abertura oral
    return y, (1 - a**8.42) ** 0.51 * (0.66 + s * (12.13 + 14.43 * a**2.8 - 5.21 * S((a - 0.75) / 0.23)))


def olhoY(a, s):
    t = (a - 46) / 24.0
    r = mx(0, 1 - t * t) ** 0.473
    if pose == "Susto":
        return 171.9 - 21.72 * r + 3.98 * t, 171.9 + 16.64 * r + 3.8 * t
    if pose == "Choque":
        cy = 175 - 8.24 * r
        return cy - 0.45 * r, cy + 0.49 * r
    y = mix(173.97 - 0.92 * t, 171.67 - 4.59 * t + 1.43 * t * t, s)
    return y - r * mix(13.39, 10.47 - 1.75 * t + 1.91 * t * t, s), y + r * mix(
        12.06, 10.48 + 1.83 * t + 0.71 * t * t, s
    )


def forma(h, y, s):
    w, fr, bk = limites(y, s)
    x = h * w / 104
    a = abs(x)
    co = sqrt(mx(0, 1 - (h / 104) ** 2))
    d = (bk + fr) * 0.5 + (fr - bk) * 0.5 * co**0.847
    d += 10 * G((a - 76) / 29, (y - 164) / 67) + 8 * G((a - 88) / 19, (y - 222) / 40)
    d += (12 + 2.1 * s) * G((a - 61) / 28, (y - 207 + 3 * s) / 18)
    d += 10 * G((a - 30) / 31, (y - 150 - 6.9 * s) / 15)
    d -= 3 * G((a - 43) / 28, (y - 171) / 17)
    d += 8.52 * G(x / 19, (y - 162) / 15)
    d += 32 * G(x / 19, (y - 206) / 34) + 10 * G(x / 19, (y - 224) / 20)

    # Ponta do nariz, asa e entalhe das narinas
    def unir(a, b, k=6):
        return mx(a, b) + k * 0.25 * clip(1 - abs(a - b) / k) ** 2

    q = (x / 22.1) ** 2 + ((y - 222.8) / 17.62) ** 2
    ponta = 175.27 + 18.56 * sqrt(mx(0, 1 - q)) - 42 * mx(0, q - 1)
    asa = 175.68 - 7.39 * (((a - 20.7) / 14.34) ** 2 + ((y - 221.4) / 10.7) ** 2)
    d = unir(unir(d, ponta), asa) - 2.26 * G((a - 17) / 5.3, (y - 230) / 3.4)
    d += 4 * G(x / 32, (y - 246) / 12)
    d -= (s * 1.64) * G((a - 48) / 19, (y - 224 - 0.34 * (a - 46)) / 5.6)
    d += 2.45 * G(x / 36, (y - 318) / 15)
    if pose == "Choque":
        d += 14.7 * G(x / 24, (y - 222) / 23) + 7 * G((a - 52) / 22, (y - 195) / 11)
        d += 6.21 * G(x / 44, (y - 307) / 29)
        d += 5.2 * G((a - 41) / 20, (y - 160) / 12)
    if pose == "Susto":
        d += 4.17 * G((a - 20) / 9, (y - 222) / 10)
    d += 2.25 * G((a - 59) / 13, (y - 236) / 15)
    d -= 2.7 * G((a - 36) / 11, (y - 229) / 6)
    return x, d


def canto(t, y, s):
    a = abs(t)
    if pose == "Susto":
        return t * 49.3, 161.4 - 24.2 * a * a
    if pose == "Choque":
        return t * 55.1, 165 - 35.3 * a * a
    return (
        t * (48.4 + s * (-3.1 + 8.24 * a**3.62 + 7.96 * a**16)),
        162 + 1.34 * s - (28 + 24.8 * s) * a**2.21 - 1.54 * s * t,
    )


def olhoD(h, y, s):
    a = abs(h)
    if pose == "Susto":
        return (
            110.4
            + sqrt(mx(46, 37.51**2 - (a - 40.26) ** 2 - (y - 172.1) ** 2))
            - 0.008 * mx(0, a - 48) ** 2
        )
    if pose == "Choque":
        return 143 - 8 * (a - 46) / 24
    esfera = (
        109.38 + sqrt(mx(42, 35.65**2 - (a - 39.35) ** 2 - (y - 172.5) ** 2)) - 0.012 * mx(0, a - 48) ** 2
    )
    return mix(
        esfera, 139.52 - 0.0152 * (a - 35) ** 2 - 0.037 * (y - 170) ** 2 - 0.45 * S((a - 52) / 14), s
    )


def pele(h, y, s):
    x, d = forma(h, y, s)
    a = abs(h)
    t = np.clip(h / 60, -1, 1)
    L, H = bocaY(t, s)
    dy = y - L - np.where(y >= L + H * 0.5, H, 0)
    ad = abs(dy)
    lado = S((86 - a) / 26)
    xx, dd = canto(t, y, s)
    xx = xx + np.sign(x) * mx(0, a - 60) * 0.824
    dd = dd - mx(0, a - 60) * 1.23
    dd -= s * (2.28 if pose != "Choque" else 5.3) * G((a - 59) / 9, (dy - 9) / 8) * S(ad / 6)
    x = mix(x, xx, lado * G(ad / 16))
    d = mix(d, dd, lado * G(ad / (12 + 10 * t * t)))
    d += lado * (1 - exp(-ad / 2.65)) * (5.17 - 0.53 * (dy > 0)) * G((ad - 4.7) / 4.83, t / 0.78)
    d -= s * 4.12 * G((a - 60) / 9, (y - 233) / 7) * S(ad / 4)
    d -= s * 14.2 * G((a - 62) / 17, (y - 254) / 16) * S(ad / 10)
    d -= s * 3.54 * G((a - 60) / 13, (y - 262) / 10) * S(ad / 8)
    d -= s * 4.12 * G((a - 71) / 14, (y - 246) / 10) * S(ad / 7)
    d += s * 3.47 * G(x / 44, (y - 295) / 25)
    u, v = olhoY(np.clip(a, 22, 70), s)
    e = np.where(y < (u + v) * 0.5, u, v)
    dist = abs(e - y)
    b = G((a - np.clip(a, 22, 70)) / 8)
    d = mix(d, olhoD(h, e, s) + 0.15, G(dist / 12) * b)
    d += 2.05 * G((dist - 2.7) / 2.14, (a - 46) / 25) * b
    # Parte externa das pálpebras segue os anéis do olho.
    x = mix(x, h, b * G(dist / 9))
    return xyz(x, y, d)


def tons(p, s):
    x, y, d = np.moveaxis(p, -1, 0)
    a = abs(x)
    key = cams[0] if s else neutral
    fx, fy = np.moveaxis(proj(p, key), -1, 0)
    fy -= s * 2.8 * G((a - 57) / 14, (y - 231) / 8)
    fy -= s * 7 * S((y - 263) / 77)
    skin0 = np.array([246, 166, 129])

    def safe(u, v):
        co = sample(u, v)
        k = S((co[..., 0] - co[..., 2] - 12) / 32) * S((co[..., 0] - 59) / 41)
        return blend(skin0, co, k)

    cor = safe(fx, fy)
    tx, ty = np.moveaxis(proj(xyz(a, y, d), cams[1]), -1, 0)
    q = safe(tx, ty)
    px, py = np.moveaxis(proj(xyz(a, y, d), cams[2]), -1, 0)
    r = safe(px, py)
    w = S((a - 42) / 41) * S((d - 51) / 50)
    if s:
        cor = blend(cor, q, w)
        cor = blend(cor, r, S((a - 75) / 24) * S((d - 28) / 51))
    cor = blend(skin0, cor, S((d - 61) / 38) * S((y - 59) / 42) * S((342 - y) / 12))
    top = (0.88 + 0.12 * S((y - 57) / 49)) * (1 - 0.24 * S((111 - d) / 102))
    cor = blend(cor, skin0, S((141 - y) / 20) * 0.98)
    cor = tint(cor, 1 - 0.25 * G((a - 16) / 6, (y - 229.9) / 2.86))
    cor = blend(cor, skin0, 0.99 * G((a - 66) / 17, (y - 232) / 10))
    cor = blend(cor, np.array([223, 137, 104]), s * 0.92 * G((a - 61) / 16, (y - 251) / 13))
    cor = tint(cor, 1 - 0.167 * G((a - 58) / 11, (y - 231) / 8) - 0.078 * G(x / 48, (y - 254) / 3) * s)
    cor = blend(cor, skin0, 0.37 * G((a - 61) / 9, (y - 224) / 3) * s)
    cor = blend(cor, np.array([235, 140, 116]), 0.24 * G(x / 41, (y - (272 if s else 269)) / 4))
    t = np.clip(x / 60, -1, 1)
    if s and not pose:
        pivo = np.linspace(-1, 1, 241)
        t = np.interp(x, canto(pivo, 0.0, 1)[0], pivo)
    borda, vao = bocaY(t, s)
    de = mn(abs(y - borda), abs(y - borda - vao))
    cor = blend(cor, np.array([188, 103, 77]), 0.42 * G(de / 2.74) * S((65 - a) / 14))
    cor = blend(cor, np.array([103, 53, 36]), 0.26 * G(de / 1.04) * S((64 - a) / 8))
    cor = blend(cor, skin0, 0.23 * G((a - 73) / 12, (y - 169) / 15))
    cor = blend(cor, np.array([192, 117, 87]), 0.56 * G((a - 46) / 24, (y - 166) / 6))
    cor = blend(cor, np.array([153, 60, 40]), 0.72 * s * G(de / 3.32, x / 60) * S((65 - a) / 8))
    cor = tint(cor, 1 - 0.05 * s * G((a - 59) / 9, (y - 230) / 5))
    cor = blend(
        cor,
        np.array([226, 122, 96]),
        s * 0.46 * G((y - borda - vao - 3.87) / 3.11, x / 42) * S((64 - a) / 13),
    )
    cor = blend(cor, np.array([234, 157, 123]), (1 - s) * 0.73 * G((a - 51) / 21, (y - 226) / 12))
    cor = tint(cor, 1 - 0.12 * G(x / 20, (y - 236) / 3.2) * s)
    cor = blend(cor, skin0, 1.0 * G((a - 68) / 25, (y - 219) / 21) * (1 - s))
    cor = tint(
        cor,
        1
        - 0.11 * G((a - 47) / 22, (y - 188 + (a - 47) ** 2 * 0.011) / 1.87)
        - 0.089 * G((a - 43) / 26, (y - 184) / 5),
    )
    if pose:
        cor = blend(skin0, cor, S((244 - y) / 12) * S((24 - a) / 12) * S((y - 183) / 19))
        if pose == "Susto":
            t = np.clip(x / 46, -1, 1)
            borda, vao = bocaY(t, s)
            de = mn(abs(y - borda), abs(y - borda - vao))
            nariz = safe(268 + 1.02 * x, 699 + 1.02 * (y - 220))
            cor = blend(cor, nariz, S((41 - a) / 15) * S((y - 181) / 32) * S((246 - y) / 8))
            cor = tint(cor, 1 - 0.094 * G((a - 32 - 0.42 * (y - 235)) / 5, (y - 246) / 18))
        else:
            cor = blend(cor, np.array([252, 175, 143]), S((y - 179) / 14) * S((238 - y) / 27))
        cor = tint(cor, 1 - 0.12 * G((a - 46) / 27, (y - 162) / 28))
        if pose == "Choque":
            cor = tint(
                cor,
                1
                + 0.086 * G((a - 45) / 27, (y - 180) / 7)
                + 0.114 * G((a - 56) / 24, (y - 201) / 15)
                - 0.118 * G((a - 37 - 0.38 * (y - 214)) / 4.6, (y - 224) / 19)
                - 0.138 * G((a - 50) / 24, (y - 182 + 0.007 * (a - 45) ** 2) / 1.86)
                - 0.084 * G((a - 57) / 22, (y - 187 + 0.009 * (a - 42) ** 2) / 1.43)
                - 0.23 * G((a - 20) / 11, (y - 230) / 4),
            )
            cor = blend(
                cor,
                safe(1097 + 1.24 * x, 659 + 1.01 * (y - 221)),
                0.8 * S((27 - a) / 16) * S((y - 194) / 20) * S((242 - y) / 10),
            )
        else:
            cor = tint(cor, 1 + 0.073 * G(x / 26, (y - 213) / 22) - 0.071 * G((a - 17) / 6, (y - 231) / 3))
            cor = blend(cor, np.array([180, 91, 60]), 0.42 * G((a - 19) / 7, (y - 230) / 3))
            cor = blend(cor, np.array([252, 173, 134]), 0.38 * G(x / 14, (y - 218) / 16))
        cor = tint(cor, 1 - 0.063 * G((a - 24) / 15, (y - 212) / 21))
        cor = tint(
            cor, 1 + 0.054 * G((a - 53) / 28, (y - 213) / 20) - 0.13 * G((a - 42) / 31, (y - 174) / 20)
        )
        cor = tint(
            cor,
            1
            - 0.12
            * G((a - 47) / 23, (y - (173 if pose == "Choque" else 190) + (a - 47) ** 2 * 0.012) / 1.77)
            - 0.16
            * G((a - 43) / 28, (y - (159 if pose == "Choque" else 147) + (a - 45) ** 2 * 0.016) / 1.91),
        )
        largura = 50 if pose == "Susto" else 61
        cor = blend(cor, np.array([186, 88, 68]), 0.69 * G(de / 3.1) * S((largura - a) / 8))
        cor = tint(cor, 1 - 0.21 * G(de / 1.31) * S((largura - a) / 8))
    if pose == "Choque":
        cor = tint(
            cor,
            1
            - 0.266 * G((a - 46) / 28, (y - 167 + 0.014 * (a - 46) ** 2) / 2.8)
            + 0.247 * G((a - 41) / 19, (y - 161 + 0.009 * (a - 46) ** 2) / 5),
        )
        cor = tint(
            cor,
            1
            - 0.14 * G((a - 36 - 0.64 * (y - 218)) / 3.9, (y - 232) / 16)
            + 0.071 * G((a - 54) / 22, (y - 221) / 29),
        )
        cor = blend(cor, np.array([241, 157, 119]), 0.87 * G((a - 58) / 14, (y - 246) / 14))
    # A amostragem da prancha termina antes da linha do pescoço.
    # Em ângulos rasantes a cor da mandíbula segue a profundidade do queixo.
    maxilar = S((y - 263) / 34) * S((a - 19) / 29) + S((y - 294) / 29)
    tom = tint(np.array([240, 155, 116]), 1 - 0.29 * S((a - 39) / 49) - 0.042 * S((y - 295) / 30))
    cor = blend(cor, tom, clip(maxilar))
    if pose:
        cor = tint(cor, 1 + 0.117 * G(x / 52, (y - 294) / 30) - 0.033 * G((a - 66) / 12, (y - 237) / 22))
    cor = tint(cor, 1 - 0.2 * G((x - 8) / 46, (y - 108 + 0.006 * (x - 9) ** 2) / 15))
    sombra = 1 - 0.34 * S((y - 301) / 28) * S((160 - d) / 31) - 0.11 * S((y - 328) / 12)
    return tint(cor, top * sombra)


def rings(h, s):
    a = abs(h)
    top, low = olhoY(np.clip(a, 22, 70), s)
    top = mix(top, 168.0 + 0 * h, S((22 - a) / 19))
    low = mix(low, 177.0 + 0 * h, S((22 - a) / 19))
    # Os anéis voltam a se encontrar nos cantos. Fora da órbita continuam até a têmpora.
    ext = mx(0, a - 70)
    inn = mx(0, 22 - a)
    top -= ext * 0.15 + inn * 0.19
    low += ext * 0.16 + inn * 0.19
    u, v = bocaY(np.clip(h / 60, -1, 1), s)
    ext = mx(0, a - 60)
    return [13.0 + 0 * h, top, low, u - 0.08 * ext, u + v + 0.19 * ext, 340.0 + 0 * h]


def construir():
    # Vértices compartilhados em todas as transições, salvo as aberturas dos olhos e da boca.
    hs = np.r_[-np.linspace(104, 70, 69)[:-1], np.arange(-70, 70, 0.5), np.linspace(70, 104, 69)]
    partes = []
    filtros = []
    for s in (0, 1):
        lim = rings(hs, s)
        rows = []
        for i, n in enumerate([132, 25, 94, 20, 92]):
            t = np.linspace(0, 1, n + 1)[:-1, None]
            if i == 0:
                t = 1 - (1 - t) ** 1.55
            if i == 4:
                t = t**1.4
            rows.append(mix(lim[i], lim[i + 1], t))
            if not s:
                mid = abs((hs[1:] + hs[:-1]) * 0.5)
                valid = (
                    ~((mid > 22) & (mid < 70))
                    if i == 1
                    else mid > 60
                    if i == 3
                    else np.ones_like(mid, dtype=bool)
                )
                filtros.extend([valid] * n)
        y = np.vstack(rows + [lim[-1]])
        h = np.broadcast_to(hs, y.shape)
        p = pele(h, y, s)
        p[..., 1] -= s * 6.8 * S((y - 286) / 54)
        partes.append((p, tons(p, s)))
    surface("Face · anéis de expressão", base, skin, partes, True, np.array(filtros))
    sets = []
    for s in (0, 1):
        edge = partes[s][0][:, -1]
        t = np.linspace(0, pi, 154)[None, :]
        y = edge[:, 1:2]
        w, f, b = limites(y + s * 6.37 * S((y - 286) / 46), s)
        p = xyz(w * cos(t), y, (f + b) / 2 - (f - b) * 0.5 * sin(t))
        p[:, 0] = partes[s][0][:, -1]
        p[:, -1] = partes[s][0][:, 0]
        co = tint(np.array([236, 155, 114]), 1 - 0.16 * sin(t) - 0.29 * S((y - 257) / 60))
        co = blend(co, partes[s][1][:, -1, None], S(1 - t / 0.48))
        co = blend(co, partes[s][1][:, 0, None], S(1 - (pi - t) / 0.39))
        sets.append((p, co))
    surface("Calota e mandíbula", base, skin, sets, True)


def olhos_3d():
    for side in [-1, 1]:
        nome = "E" if side < 0 else "D"

        def globo(a, y, s):
            return xyz(side * a, y, olhoD(a, y, s) - 0.05)

        u, v = grid(114, 57)
        a = 22 + 48 * u
        sets = []
        for s in (0, 1):
            t, b = olhoY(a, s)
            y = mix(t, b, v)
            p = globo(a, y, s)
            cor = tint(
                np.array([250, 240, 235]),
                0.97 - 0.43 * G(v / 0.478) - 0.17 * (2 * u - 1) ** 4 - 0.145 * G((v - 1) / 0.24),
            )
            if pose == "Choque":
                cor = np.array([89.0, 40.0, 26.0]) + 0 * p
            if pose == "Susto":
                cor = blend(cor, np.array([254, 243, 235]), 0.47)
            sets.append((p, cor))
        surface("Globo ocular · " + nome, olhos, eyes, sets, side > 0)
        # A calota colorida é limitada pelas duas pálpebras e segue o raio da esclera.
        u, v = grid(78, 50)
        sets = []
        for s in (0, 1):
            raio = 10.82 - s * 0.31
            centro = 42.58 + 3.78 * s
            cy = 171.58 - 3.11 * s
            if pose == "Susto":
                centro = 34.63
                cy = 162.29
                raio = 10.54
            a = centro + raio * sin((u - 0.5) * pi)
            t, b = olhoY(a, s)
            h = raio * cos((u - 0.5) * pi)
            y = mix(mx(cy - h, t + 0.16), mn(cy + h, b - 0.11), v)
            if pose == "Choque":
                y = mix(t, b, v)
            rx = (a - centro) / raio
            ry = (y - cy) / raio
            p = globo(a, y, s)
            p[..., 2] += 0.41 + (1.85 if pose == "Susto" else 0.46) * clip(1 - rx**2 - ry**2)
            r = sqrt(rx**2 + ry**2)
            cor = sample(704.7 + side * rx * 10, 675.7 + ry * 10)
            cor = blend(cor, np.array([64, 51, 46]), S((r - 0.85) / 0.15))
            cor = tint(cor, 1.052 - 0.092 * G((y - t) / 4))
            cor = blend(
                cor, np.array([251, 248, 237]), 0.55 * G((side * rx + 0.37) / 0.14, (ry + 0.36) / 0.135)
            )
            if pose == "Choque":
                cor = np.array([89.0, 40.0, 26.0]) + 0 * p
            sets.append((p, cor))
        surface("Íris e pupila · " + nome, olhos, eyes, sets, side > 0)
        u, v = grid(100, 16)
        for baixo in [False, True]:
            sets = []
            for s in (0, 1):
                h = 22 + 48 * u
                t, b = olhoY(h, s)
                y = (b if baixo else t) + (1 if baixo else -1) * v * (
                    4.5 + (5.7 if pose == "Susto" else 3) * sin(u * pi)
                )
                p = pele(side * h, y, s)
                p[..., 2] += (0.57 + sin(pi * v) * (2.44 if pose == "Susto" else 1.39)) * sin(
                    u * pi
                ) ** 0.32 - 0.53 * v * v
                c = tint(
                    np.array([209, 133, 102]) if baixo else np.array([178, 99, 74]),
                    1 - (0.16 if baixo else 0.57) * G(v / 0.23),
                )
                c = blend(c, tons(p, s), S((v - 0.17) / 0.83))
                sets.append((p, c))
            surface(
                ("Pálpebra inferior · " if baixo else "Pálpebra superior · ") + nome,
                olhos,
                skin,
                sets,
                baixo == (side > 0),
            )
        u, v = grid(140, 22)
        sets = []
        for s in (0, 1):
            h = side * (9 + 74 * u)
            meio = mix(
                160 - 9.2 * sin(2.52 * u) + 2.88 * cos(5.3 * u),
                170 - 16.29 * u - 5.56 * sin(u * pi) + 1.0 * sin(2 * u * pi),
                s,
            )
            if pose == "Susto":
                meio = 114.92 + 39 * u - 5.89 * sin(u * pi)
            if pose == "Choque":
                meio = 143 - 13.79 * sin(pi * u) + 15.2 * u
            y = meio + (v - 0.5) * (17 - 6 * u) * sin(pi * u) ** 0.46
            p = pele(h, y, s)
            p[..., 2] += sin(pi * v) * sin(pi * u) ** 0.43 * 2 - 0.16
            k = (v - 0.5) * 2
            fio = 1 + 0.095 * sin(43 * k + 39 * u) + 0.052 * cos(32 * k - 29 * u)
            c = blend(
                tons(p, s),
                np.array([106, 58, 38]),
                ((0.56 if pose else 0.71) - 0.24 * u) * sin(pi * v) ** 0.9 * sin(pi * u) ** 0.42,
            )
            if pose:
                c = blend(c, np.array([106, 57, 34]), 0.33 * sin(v * pi) ** 0.8 * sin(u * pi) ** 0.21)
            sets.append((p, tint(c, fio)))
        surface("Sobrancelha · " + nome, olhos, hair, sets, side > 0)


def sorriso():
    u, v = grid(184, 48)
    t = 2 * u - 1
    sets = []
    for s in (0, 1):
        y, h = bocaY(t, s)
        x, d = canto(t, y, s)
        p = xyz(x, y + v * h, d - 0.32 - (6.7 + 9.04 * s) * sin(v * pi) ** 0.32 * (1 - t**6) ** 0.51)
        ling = G(t / 0.69, (v - 0.811) / 0.187)
        if pose:
            altura = 0.70 if pose == "Choque" else 0.722
            ling = (0.43 if pose == "Choque" else 0.19) * G(
                (t - 0.28) / 0.43, (v - altura - 0.09 * t * t) / 0.127
            )
            p[..., 2] += ling * 2.51
        sets.append((p, xyz(54 + 12 * v + 196 * ling, 15 + 12 * v + 83 * ling, 8 + 10 * v + 82 * ling)))
    surface("Cavidade oral", boca, skin, sets, True)
    for baixo in [False, True]:
        # Um corpo por dente com abas para a face interna.
        limites = [0, 0.212, 0.391, 0.539, 0.692, 0.795, 0.966]
        if baixo:
            limites = [0, 0.152, 0.302, 0.463, 0.614, 0.775, 0.963]
        for lado in [-1, 1]:
            for i, (a, b) in enumerate(zip(limites, limites[1:])):
                u, v = grid(18, 20)
                sets = []
                for s in (0, 1):
                    fim = 0.582 + 0.048 * G((u - 0.5) / 0.45) + 0.013 * cos(7 * a)
                    if baixo:
                        fim = 0.645 - 0.019 * G((u - 0.5) / 0.45) + 0.006 * cos(7 * a)
                    t = lado * (a + (b - a) * u)
                    y, h = bocaY(t, s)
                    x, d = canto(t, y, s)
                    if s and not pose:
                        x *= 1 - 0.063 * abs(t) ** 2
                        d += 2.22 * abs(t) ** 3
                        # A bochecha cobre gradualmente os dentes laterais.
                        curvatura = S((abs(t) - 0.76) / 0.212)
                        x *= 1.0 - 0.041 * curvatura * (1 + cos(pi * v))
                        d -= 1.2 * curvatura
                    if pose == "Susto":
                        fim = (0.795 if baixo else 0.255) + (-0.036 if baixo else -0.068) * a
                    if pose == "Choque":
                        fim = (
                            (0.807 if baixo else 0.302)
                            + (0.105 if baixo else 0.161) * a
                            + (0.0 if baixo else 0.028 * (G((u - 0.5) / 0.45) - 0.5))
                        )
                    f = mix(-0.32 if not baixo else 1.18, fim, v)
                    curv = (0.59 if pose == "Choque" else 0.23) * abs(2 * u - 1) ** 4 + 0.33 * v**4
                    p = xyz(
                        x,
                        y + f * h,
                        d
                        - 3.02
                        - curv
                        - 8.9 * (1 - s) * (not pose)
                        + 0.63 * sin(pi * v)
                        - 1.72 * abs(t) ** 3,
                    )
                    c = tint(
                        np.array([255, 242, 232]),
                        (0.908 if pose == "Choque" else 0.779)
                        + 0.167 * v
                        - 0.184 * G(v / 0.48)
                        - (0.048 if pose == "Choque" else 0.049) * abs(2 * u - 1) ** 6
                        - 0.051 * a
                        - (0.137 if s and not pose else 0.122) * v**8
                        - 0.075 * S((abs(t) - 0.836) / 0.148),
                    )
                    if s and not pose:
                        canto_sombra = S((abs(t) - 0.813) / 0.178)
                        c = blend(c, np.array([68, 27, 16]), 0.63 * canto_sombra)
                    sets.append((p, c))
                surface(
                    ("Inferior " if baixo else "Superior ") + str(lado * (i + 1)),
                    boca,
                    white,
                    sets,
                    baixo != (lado > 0),
                )


def orelhas():
    for lado in [-1, 1]:
        u, v = grid(144, 85)
        a = u * 2 * pi
        r = sin(v * pi)
        q = r * cos(a)
        t = r * sin(a)
        y = 214.82 + 45.1 * t
        # Hélix, lóbulo e concha, com a face externa voltada levemente para a frente
        z = -0.1 - 36.6 * q + 9.05 * t
        relevo = (
            2.4 * G((r - 0.83) / 0.125)
            + 2.7 * G((t - 0.18) / 0.23, (q + 0.13) / 0.46)
            - 7 * G(q / 0.47, t / 0.46)
        )
        x = 91.24 + 24 * cos(v * pi) + 9.3 * q - 3.1 * t + relevo * S(cos(v * pi) * 5)
        p = xyz(x * lado, y, z)
        cx = 1312.3 + 32.4 * q - 10.28 * t
        cy = 234.54 + 39.24 * t
        cor = sample(cx, cy)
        cor = blend(np.array([221, 139, 105]), cor, S((cos(v * pi) + 0.17) / 0.38))
        o = fixed("Orelha · " + ("D" if lado > 0 else "E"), base, skin, p, cor, lado < 0)
        extra_shape(o, p, cor, "Susto")
        extra_shape(o, xyz((x + 4.1) * lado, y + 9, z + 24.4), cor, "Choque")


orelhas()

suporte = group("06 · Pescoço e gola removíveis")


def pescoco():
    u, v = grid(200, 90)
    t = (2 * u - 1) * pi
    y = 202 + 179 * v
    x = (65 + 11 * G((y - 246) / 42) + 11 * S((y - 324) / 58)) * sin(t)
    z = (
        16
        + (0.93 + cos(t) * 0.05) * cos(t) * (93 - 17 * S((y - 264) / 93) + 7 * S((y - 320) / 66))
        + 7 * S((y - 288) / 72)
    )
    cor = tint(
        np.array([240, 154, 111]),
        (0.53 + 0.48 * S((y - 272 - 30 * mx(0, cos(t))) / 77)) * (1 - 0.24 * (1 - cos(t)) * 0.5),
    )
    fixed("Pescoço", suporte, skin, xyz(x, y, z), cor, True)
    u, v = grid(200, 28)
    t = (2 * u - 1) * pi
    raio = 90 + 19 * v
    y = 328 + 75 * v + 47 * G(t / 0.74) - 17 * G((abs(t) - 1.77) / 0.73)
    z = 14 + cos(t) * (raio + 7)
    cor = tint(np.array([49, 48, 73]), 1 - 0.37 * v + 0.16 * cos(t * 4) + 0.11 * sin(pi * v))
    fixed("Gola azul", suporte, skin, xyz(raio * sin(t), y, z), cor, True)


pescoco()

for pose in [None, "Susto", "Choque"]:
    oficina.extra = pose
    construir()
    olhos_3d()
    sorriso()
oficina.extra = pose = None

# Na risada o crânio gira sobre o pescoço. Deslocar a gola para que não cubra o queixo.
for ob in suporte.objects:
    me = ob.data
    buf = np.empty(len(me.vertices) * 3, "f")
    me.vertices.foreach_get("co", buf)
    p = buf.reshape(-1, 3) * 1000
    x, y, z = p[:, 0], 167 - p[:, 2], -p[:, 1]
    t = S((y - 226) / 112)
    pos = xyz(x + 17 * t, y + 52 * t, z - 6 * t + 9 * G((y - 303) / 56))
    cores = np.empty(len(me.vertices) * 4, "f")
    me.color_attributes["Repouso"].data.foreach_get("color_srgb", cores)
    extra_shape(ob, pos, cores.reshape(-1, 4)[:, :3] * (335 + 6 * S((y - 247) / 71))[:, None], "Choque")
