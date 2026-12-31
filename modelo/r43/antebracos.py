"""Seções dos antebraços em unidades da ficha Fight."""

import numpy as np
from scipy.interpolate import PchipInterpolator


def repouso(pos, cor=None):
    """Afina o rádio e a ulna de forma gradual a partir do cotovelo."""
    x, y, z = pos.T
    eixo = PchipInterpolator(
        [200, 206, 217, 230, 244, 257, 264, 271],
        [
            [239, -6],
            [242, -7],
            [246.7, -10],
            [252.8, -10.3],
            [258.7, -8],
            [264.8, -4],
            [266, -3],
            [268.45, -2],
        ],
    )
    cx, cz = eixo(np.clip(y, 200, 271)).T
    largura, profundidade = PchipInterpolator(
        [200, 214, 220, 227, 234, 240, 248, 255, 259, 265, 271],
        [
            [0, 0],
            [-0.01, 0.041],
            [0.012, 0.062],
            [0.08, 0.069],
            [0.055, 0.055],
            [0.067, 0.065],
            [0.101, 0.106],
            [0.26, 0.124],
            [0.314, 0.104],
            [0.119, 0.025],
            [0, 0],
        ],
    )(np.clip(y, 200, 271)).T
    pulso = np.exp(-(((y - 256) / 10.2) ** 2))
    x += (cx - x) * largura + 1.08 * pulso
    z += (cz - z) * profundidade - 0.68 * pulso - 1.72 * np.exp(-(((y - 222) / 7.9) ** 2))
    if cor is not None:
        dobra = np.exp(-(((y - 225 + (x - cx) * 0.22) / 2.3) ** 2)) * np.clip((cx - x + 8) / 13, 0, 1)
        cor[:, :3] *= 1 - 0.28 * dobra[:, None]
        medial = np.clip((cx - x + 4) / 14, 0, 1)
        sombra = medial * (
            0.093 + 0.175 * np.exp(-(((y - 225) / 5.4) ** 2)) + 0.1 * np.exp(-(((y - 257) / 5) ** 2))
        )
        cor[:, :3] *= 1 - sombra[:, None]
        cor[:, :3] += np.exp(-(((y - 237) / 23) ** 2))[:, None] * [0, 0.026, 0.032]


def acao(pos, linha, n, i, cor):
    """Seções normais à direção do antebraço, preservando a pegada."""
    pulso = linha[-1, :2]
    d = pulso - linha[45, :2]
    d /= np.linalg.norm(d)
    normal = np.array([-d[1], d[0]])
    t = (pos[:, :2] - pulso) @ d
    guia = linha[:, :2] - pulso
    u = guia @ d
    if n == "Apoio" and i:
        # O cotovelo projeta-se sobre o bíceps. Isola o ramo do antebraço.
        u = u[50:]
        guia = guia[50:]
    ordem = np.argsort(u)
    centro = np.interp(t, u[ordem], (guia @ normal)[ordem])
    raio = (pos[:, :2] - pulso) @ normal - centro
    inicio, meio, fim, a, b = {
        "Janelas": (-85, -52, 11, 0.052, 0.084),
        "Apoio": (-45, -21, 25, 0.113, 0.18),
        "Defender": (-65, -38, 13, 0.061, 0.10),
        "Carregar": (-53, -29, 14, 0.102, 0.154),
    }[n]
    perfil = PchipInterpolator([inicio, meio, -5, 3, fim], [0, a, b, b * 0.89, 0])
    fator = perfil(np.clip(t, inicio, fim))
    if n == "Apoio" and i:
        fator *= np.clip((pos[:, 2] - 11) / 29, 0, 1)
    pos[:, :2] -= (fator * raio)[:, None] * normal
    if n == "Janelas":
        # Distribui o peso da palma sobre a tampa mantendo a altura de contato.
        x, y, z = pos.T
        contato = np.clip((z - 83) / 37, 0, 1)
        centro = 367 if not i else 304
        x += 0.104 * (x - centro) * contato
        y += 0.28 * np.clip(333 - y, 0, 15) * contato
    if n == "Janelas" and not i:
        pos[:, 0] += 2.1 * np.exp(-(((t + 32) / 30) ** 2))
    if n == "Carregar" and i:
        pos[:, 1] += 15.0 * np.exp(-(((t + 64) / 27) ** 2))
    if n == "Defender":
        pos[:, 1] += (7.0 if i else 6.6) * np.exp(-(((t + (42 if i else 35)) / (34 if i else 26)) ** 2))
    if n == "Apoio" and not i:
        pos[:, 0] += 1.1 * np.exp(-(((t + 4) / 9) ** 2))
    # Variação de tom entre o cotovelo, a base da mão e os dedos.
    junta = np.exp(-(((t + 2.5) / 6.7) ** 2))
    cotovelo = np.exp(-(((t - meio) / 5.5) ** 2))
    cor[:, :3] *= 1 - (0.09 * junta + 0.08 * cotovelo + 0.066 * np.clip((t - 3) / 26, 0, 1))[:, None]
