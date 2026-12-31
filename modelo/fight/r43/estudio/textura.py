"""Transfere os fios de alta frequência para as faixas UV das mechas."""

from functools import lru_cache
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from PIL import Image


def S(a):
    k = a.clip(0, 1)
    return k * k * (3 - 2 * k)


@lru_cache(maxsize=3)
def imagem(nome):
    im = np.asarray(Image.open("Luz" + nome + ".png").convert("RGBA"), dtype=np.float64) / 255.0
    idx = distance_transform_edt(im[:, :, 3] < 0.83, return_indices=True, return_distances=False)
    rgb = im[tuple(idx)][:, :, :3]
    # O relevo largo já está na cor de vértice.
    v = rgb[:, :, 0] * 0.58 + rgb[:, :, 1] * 0.42
    detalhe = (v - gaussian_filter(v, 10)) / (v + 0.14)
    return rgb, detalhe


def detalhe(nome, u, v):
    _, tex = imagem(nome)
    coord = (np.stack([1.51 - v, u]) / 0.94 + 0.5) * len(tex) - 0.5
    return map_coordinates(tex, coord, order=1, mode="nearest")


def gravar(m, p, uv):
    tam = 1600
    base = np.full((tam, tam), 255, np.uint8)
    uv[:] = 0
    # Faixa neutra para pele, roupa e objetos sem cabelo.
    j = 0
    for g in m:
        if g["nome"].startswith("Arrepio"):
            uv[g["i"] : g["i"] + g["n"]] = [0.5, 0.0125]
        if g["nome"].startswith("Coroa"):
            a, b = 165, 441
            top, left = 56, 12
            altura, largura = 732, 1576
        elif g["nome"][:2].isdigit() or g["nome"].startswith("Têmpora"):
            a, b = 105, 164
            top, left = 808 + (j // 5) * 200, 8 + (j % 5) * 320
            altura, largura = 184, 304
            j += 1
        else:
            continue
        sel = slice(g["i"], g["i"] + g["n"])
        Y, X = np.indices((a, b))
        uv[sel] = np.stack(
            [
                (left + 0.5 + X * (largura - 1) / (b - 1)) / tam,
                (top + 0.5 + Y * (altura - 1) / (a - 1)) / tam,
            ],
            -1,
        ).reshape(-1, 2)
        grid = np.mgrid[0 : a - 1 : complex(altura), 0 : b - 1 : complex(largura)]
        x, h, z = (map_coordinates(q.reshape(a, b), grid, order=1) for q in p[sel].T)
        posterior = S((-z - 0.106) / 0.137) * (
            1
            - S((abs(x) - 0.131) / 0.088)
            * S((-z - 0.101) / 0.111)
            * np.exp(-(((h - 1.608) / 0.152) ** 2))
        )
        frente = S((z - 0.02) / 0.18) * S((0.276 - np.abs(x)) / 0.14)
        luz = detalhe("Perfil", 0.009 * np.abs(x) - z, h - 0.005)
        luz += frente * (detalhe("Frontal", x, h + 0.012 * S((h - 1.715) / 0.109)) - luz)
        luz += posterior * (detalhe("Costas", -x * 1.01, 1.164 + (h - 1.19) * 1.021) - luz)
        mask = 1 - 0.94 * S((z + 0.018) / 0.089) * S((1.715 - h) / 0.095) * S((0.24 - z) / 0.073)
        mask *= 1 - 0.51 * S((z - 0.112) / 0.087)
        tx = np.rint(np.clip(229 + 184 * luz * mask, 183, 255)).astype(np.uint8)
        base[top - 7 : top + altura + 7, left - 7 : left + largura + 7] = np.pad(tx, 7, mode="edge")
    assert j == 20
    base[13:29, 790:810] = 229
    Image.fromarray(base).save("fibra.png")


def luz_cabelo(nome, u, v):
    rgb, _ = imagem(nome)
    coord = (np.stack([1.51 - v, u]) / 0.94 + 0.5) * len(rgb) - 0.5
    cor = np.stack([map_coordinates(rgb[:, :, i], coord, order=1, mode="nearest") for i in range(3)], 1)
    return np.where(cor < 0.04045, cor / 12.92, ((cor + 0.055) / 1.055) ** 2.4) / 0.78
