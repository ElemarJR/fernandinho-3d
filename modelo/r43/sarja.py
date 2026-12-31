"""Calça esculpida como uma superfície fechada, com barra e costura no mesmo tecido."""

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes


def suave(a, b, k):
    return np.minimum(a, b) - np.maximum(k - abs(a - b), 0) ** 2 / (4 * k)


def curva(y, perfil):
    a = np.array(perfil)
    return PchipInterpolator(a[:, 0], a[:, 1:], axis=0)(np.clip(y, a[0, 0], a[-1, 0]))


def gauss(x, raio):
    return np.exp(-((x / raio) ** 2))


def pe():
    # Espaço da câmera frontal. As outras três câmeras compartilham esta geometria.
    passo = 1.02
    origem = np.array([141.0, 235.0, -37.0])
    x, y, z = [k.astype("f") * passo + a for k, a in zip(np.ogrid[:107, :134, :77], origem)]
    lado = np.sign(x - 195)
    u = abs(x - 195)
    base = curva(
        y,
        [
            (248, 19, 16, 1, 18),
            (260, 21, 18, 2, 23),
            (272, 22, 18.75, 3, 23.5),
            (281, 22.4, 19.1, 3.15, 23.8),
            (293, 23.35, 18.74, 2.7, 23.3),
            (308, 25, 17.2, 1.6, 20.2),
            (319, 27, 16.5, -1.2, 18.7),
            (330, 28.6, 16.5, -3.4, 19.4),
            (340, 29.7, 15.1, -4.1, 18.9),
            (345, 30, 15.5, -4.8, 19.2),
            (354, 30.5, 15.3, -4.7, 20.8),
        ],
    )
    centro, rx, cz, rz = np.moveaxis(base, -1, 0)
    a = u - centro
    b = z - cz
    phi = np.arctan2(b, a)
    # Tensão longitudinal na lateral e duas dobras diagonais sobre o tênis.
    queda = 355.53 + 0.026 * a - 0.182 * b + 0.59 * np.sin(3 * phi + 0.6 * lado)
    q = queda - y
    dobra = 1.13 * gauss(q - 3.25, 5.72) - 1.47 * gauss(q - 6.95, 1.2)
    dobra += (1.57 * gauss(q - 10.1 + 0.19 * a, 2.5) - 1.12 * gauss(q - 12.6 + 0.23 * a, 1.7)) * gauss(
        b - 11, 22
    )
    dobra += 1.06 * gauss(q - 14 - 0.35 * a, 2.7) * gauss(a + 6, 13)
    dobra += gauss(b - 13, 14) * (
        1.52 * gauss(q - 12 - 0.54 * b, 3.9) - 1.26 * gauss(q - 10 - 0.39 * b, 2.1)
    )
    joelho = y - 316 + lado * 2.5 + 0.32 * a + 0.14 * b
    dobra += (
        1.04 * gauss(joelho - 4, 4.5) - 1.2 * gauss(joelho, 2.6) + 0.89 * gauss(joelho + 5, 4.6)
    ) * gauss(a + 12, 17)
    dobra += 0.9 * gauss(y - 308, 6) * gauss(b - 19, 10)
    dobra -= 0.86 * gauss(y - 319 + 0.28 * a, 2.7) * gauss(b + 18, 14)
    dobra += gauss(y - 285 + 0.25 * a, 2.1) * 0.25 * gauss(a + 14, 14)

    costura = gauss(b + 0.21 * a, 1.02) * np.clip(a / 10, 0, 1)
    perna = 18 * ((abs(a / rx) ** 2.18 + abs(b / rz) ** 2.18) ** (1 / 2.18) - 1) - dobra + 0.39 * costura
    # O gancho se afunila entre as coxas e não depende de uma junção plana.
    # A sela do gancho é mais larga do que a distância entre as coxas.
    # A barra curva da pala fica tangente ao tecido da perna nas laterais.
    bacia = 23 * ((abs(u / 41.15) ** 2.48 + abs((z - 1.65) / 27.5) ** 2.23) ** (1 / 2.35) - 1)
    fundo = 282.55 - 0.0046 * u**2 + 0.52 * gauss(z + 12, 15)
    bacia = -suave(-bacia, fundo - y, 11.5)
    campo = suave(perna, bacia, 6.8)
    campo = -suave(-campo, q, 2.8)
    campo = -suave(-campo, y - 246, 3.2)
    campo = gaussian_filter(campo, 0.52)
    v, f, _, _ = marching_cubes(campo, 0, allow_degenerate=False)

    def ler(d):
        return map_coordinates(np.broadcast_to(d, campo.shape), v.T, order=1)

    pos = v * passo + origem
    xx, yy, zz = pos.T
    # A seção do cós é elíptica. As coxas só recuperam a largura depois da bainha.
    w = np.clip((273 - yy) / 12, 0, 1)
    xx[:] = 195 + (xx - 195) * (1 - 0.129 * w * w)
    zz[:] = 1 + (zz - 1) * (1 - 0.171 * w * w)
    t = abs(xx - 195)
    tras = np.clip(-zz / 14, 0, 1)
    frente = np.clip(zz / 14, 0, 1)
    zz += tras * (2.75 * np.clip((279 - yy) / 10, 0, 1) + 1.48 * gauss(yy - 277, 7))
    zz -= tras * gauss(t - 15, 14) * gauss(yy - 273, 5.3) * 1.78
    zz -= tras * gauss(t - 21, 11) * gauss(yy - 283, 5) * 1.76
    zz += frente * gauss(t - 19, 13) * gauss(yy - 283, 6) * 1.8
    xx[:] = 195 + (xx - 195) * (1 - 0.032 * tras * np.clip((276 - yy) / 10, 0, 1))
    zz += frente * gauss(yy - 269, 10) * 1.58
    curva_assento = yy - 282.7 + 0.0087 * t**2
    dobra = gauss(t - 13, 14) * (
        1.27 * gauss(curva_assento, 1.52) - 1.08 * gauss(curva_assento - 2.8, 1.7)
    )
    zz += (tras - 0.61 * frente) * dobra
    zz += 3.23 * frente * np.clip((yy - 333) / 16, 0, 1)
    zz += 0.72 * gauss(yy - 287 + 0.32 * t, 1.5) * frente * gauss(t - 13, 9)
    # A lateral passa gradualmente da bacia para a perna.
    zz += (tras - frente) * gauss(yy - 282, 3.3) * gauss(t - 12, 11) * 1.04
    yy += np.clip((yy - 335) / 16, 0, 1) * 1.25
    esquerda = np.clip((xx - 192) / 6, 0, 1)
    p = np.clip((281 - yy) / 15, 0, 1)
    k = np.clip((yy - 303) / 22, 0, 1)
    pesos = np.stack(
        [
            p,
            (1 - p) * esquerda * (1 - k),
            esquerda * k,
            (1 - p) * (1 - esquerda) * (1 - k),
            (1 - esquerda) * k,
        ],
        1,
    )
    luz = 1.02 - 0.123 * ler(costura) - 0.29 * gauss(ler(q) - 6.95, 1.38)
    luz -= 0.083 * gauss(yy - 268, 6)
    # Pesponto curvo da braguilha e junção do assento.
    meio = xx - 195
    linha = gauss(meio - 0.07 * (yy - 272), 1.07) * gauss(yy - 273, 11)
    linha += (
        0.74
        * gauss(meio - 4 + np.maximum(0, yy - 275) ** 2 * 0.23, 0.9)
        * gauss(yy - 272, 7)
        * np.clip(zz / 15, 0, 1)
    )
    zz -= np.sign(zz) * 0.48 * linha
    luz -= 0.37 * linha
    luz -= (
        0.205 * gauss(ler(q) - 12.6 + 0.23 * ler(a), 1.7) * gauss(ler(a) + 4, 12) * gauss(ler(b) - 13, 13)
    )
    luz -= 0.148 * gauss(curva_assento, 1.67) * gauss(t - 14, 13)
    luz += 0.13 * gauss(curva_assento - 2.76, 1.68) * gauss(t - 18, 13)
    luz -= 0.146 * gauss(yy - 286 + 0.31 * t, 1.54) * gauss(t - 12, 10) * frente
    luz -= 0.14 * gauss(yy - 286 + 0.19 * t, 1.67) * gauss(t - 13, 11) * tras
    luz += 0.65 * gauss(t - 7, 8) * gauss(yy - 289, 13) * np.clip(frente + 0.26, 0, 1)
    luz -= 0.087 * gauss(yy - 274, 7) * gauss(t - 19, 19)
    luz -= 0.173 * gauss(ler(q) - 10 - 0.39 * ler(b), 1.56) * gauss(ler(b) - 14, 14)
    luz -= 0.093 * gauss(yy - 329, 8) * gauss(ler(a) + 9, 10)
    luz -= 0.132 * gauss(yy - 312 + 0.27 * ler(a), 2.1) * gauss(ler(a) + 9, 10) * tras
    luz += 0.082 * gauss(yy - 316 + 0.19 * ler(a), 2.6) * gauss(ler(a) + 7, 10) * tras
    luz += 0.108 * gauss(curva_assento - 2.85, 1.92) * gauss(t - 14, 14)
    luz -= 0.08 * gauss(yy - 311 - 0.29 * ler(a), 2.6) * gauss(ler(a) + 7, 11)
    # Transição contínua do assento para a coxa nas laterais.
    from scipy.sparse import coo_matrix

    inicio = f.ravel()
    fim = f[:, [1, 2, 0]].ravel()
    viz = coo_matrix((np.ones(len(inicio)), (inicio, fim)), shape=(len(pos),) * 2).tocsr()
    contagem = np.asarray(viz.sum(axis=1))
    mascara = gauss(yy - 282.5, 5.8) * gauss(t - 20, 13) * np.clip(abs(zz) / 16, 0, 1)
    for _ in range(11):
        pos += 0.54 * mascara[:, None] * ((viz @ pos) / contagem - pos)
    xx += np.sign(xx - 195) * np.clip((t - 25) / 14, 0, 1) * gauss(yy - 321, 24) * 0.96
    return pos, f, pesos, luz


def acabamento(n, pos, normais, pesos, eixos, luz):
    """Faz o pesponto seguir a dobra de cada joelho no volume já articulado."""
    from scipy.interpolate import CubicSpline
    from scipy.spatial import cKDTree

    costuras = {
        "Janelas": [
            [(315, 250), (316, 270), (317, 291), (316, 317)],
            [(395, 253), (414, 267), (419, 292), (421, 308)],
        ],
        "Defender": [
            [(352, 643), (318, 654), (280, 666), (279, 686), (282, 718)],
            [(375, 671), (408, 693), (454, 718)],
        ],
        "Carregar": [
            [(812, 625), (801, 650), (783, 675), (782, 695), (782, 723)],
            [(849, 638), (852, 660), (860, 678), (878, 695), (899, 708)],
        ],
        "Apoio": [
            [(795, 247), (799, 276), (811, 305), (812, 326)],
            [(839, 273), (844, 290), (854, 312), (856, 337)],
        ],
    }
    desloc = np.zeros(len(pos))
    for j, linha in enumerate(eixos):
        contorno = np.array(costuras[n][1 - j], float)
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(contorno, axis=0), axis=1))]
        trilha = CubicSpline(d, contorno)(np.arange(0, d[-1], 0.34))
        dist = cKDTree(trilha).query(pos[:, :2])[0]
        w = np.clip(pesos[:, 1 + 2 * j : 3 + 2 * j].sum(1) * 1.3, 0, 1)
        sulco = gauss(dist, 1.03) * w * np.clip(normais[:, 2] * 2, 0, 1)
        desloc -= 0.23 * sulco
        luz -= 0.124 * sulco
        eixo = linha[-1, :3] - linha[-2, :3]
        eixo /= np.linalg.norm(eixo)
        t = -(pos - linha[-1, :3]) @ eixo
        u = (pos - linha[-1, :3]) @ np.array([eixo[1], -eixo[0], 0])
        q = t + 0.25 * u
        luz -= w * (0.145 * gauss(t - 6.8, 1.14) + 0.07 * gauss(q - 15, 1.63) * gauss(u + 7, 11))
        desloc += (
            w
            * gauss(u + 6, 15)
            * (1.15 * gauss(q - 12.1, 2.5) - 0.76 * gauss(q - 15, 1.8) + 0.43 * gauss(q - 18, 2.9))
        )
    x, y, z = pos.T
    if n == "Apoio":
        w = gauss(x - 838, 16) * gauss(y - 308, 28)
        x += w * (2.14 * gauss(y - 311, 11) - 0.74 * gauss(y - 295, 6))
        q = y - 317 + (x - 838) * 0.31
        desloc += w * (1.48 * gauss(q - 3, 3) - 1.27 * gauss(q, 2.16))
        luz -= 0.096 * w * gauss(q, 2.4)
    if n == "Defender":
        x -= 2.3 * gauss(y - 667, 11) * gauss(x - 260, 16)
        x += 0.65 * gauss(y - 693, 17) * gauss(x - 261, 12)
        y += 3.65 * gauss(x - 324, 27) * gauss(y - 681, 9)
        # Dos vincos curtos de tensão na perna esticada à prega sob o outro joelho.
        for cx, cy, bx, by in [(293, 677, -0.66, -1), (363, 674, 0.66, -1)]:
            q = y - cy + bx * (x - cx)
            w = gauss(x - cx, 10) * np.clip(normais[:, 2] * 2, 0, 1)
            luz -= 0.1 * w * gauss(q, 2.1)
            desloc += w * (1.2 * gauss(q - 3 * by, 2.7) - 1.06 * gauss(q, 2.2))
    if n == "Carregar":
        x += 2.9 * gauss(x - 867, 12) * gauss(y - 667, 17)
        y -= 2.2 * gauss(y - 691, 15) * gauss(x - 866, 17)
        for cx, cy, b in [(804, 673, -0.74), (861, 679, 0.83), (864, 684, 0.73)]:
            q = y - cy + b * (x - cx)
            w = 0.55 * gauss(x - cx, 8) * np.clip(normais[:, 2] * 2, 0, 1)
            luz -= 0.122 * w * gauss(q, 2)
            desloc += w * (1.5 * gauss(q - 3, 3) - 1.2 * gauss(q, 2.4))
    if n == "Janelas":
        x -= 1.9 * gauss(x - 428, 16) * gauss(y - 283, 19)
        y += 3 * gauss(x - 331, 16) * gauss(y - 276, 12) - 1.8 * gauss(x - 354, 10) * gauss(y - 276, 12)
        desloc -= 0.88 * gauss(y - 270 + (x - 335) * 0.64, 2.4) * gauss(x - 336, 13)
        luz -= 0.185 * gauss(x - 355 - (y - 258) * 0.66, 1.18) * gauss(y - 261, 21)
        luz -= 0.178 * gauss(y - 270 + (x - 335) * 0.64, 2.4) * gauss(x - 336, 13)
    return pos + normais * desloc[:, None], np.clip(luz, 0.25, 1.05)
