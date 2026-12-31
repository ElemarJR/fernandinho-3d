"""Cor e brilho das fibras nas superfícies 3D da R43."""

import numpy as np
from PIL import Image, ImageFilter
from functools import lru_cache
from scipy.ndimage import label, distance_transform_edt, map_coordinates, gaussian_filter
from volume import S, G


@lru_cache(maxsize=5)
def mapa(vista):
    im = np.asarray(Image.open("Fios" + vista + ".png").convert("RGBA"))
    labels, n = label(im[:, :, 3] >= 225)
    dist, idx = distance_transform_edt(
        labels != 1 + np.argmax(np.bincount(labels.ravel())[1:]), return_indices=True
    )
    rgb = im[tuple(idx)][:, :, :3].astype("f")
    if vista in ("Frontal", "Perfil", "Tres"):
        suave = np.asarray(
            Image.fromarray(rgb.astype("B")).filter(ImageFilter.GaussianBlur(21)), dtype="f"
        )
        rgb += (suave - rgb) * S(dist / 35)[:, :, None]
    if vista == "Perfil":
        rgb += 0.18 * (rgb - gaussian_filter(rgb, (2.8, 2.8, 0)))
    if vista == "Costas":
        rgb += 1.48 * (rgb - gaussian_filter(rgb, (3.4, 3.4, 0)))
    return rgb


def luz(vista, u, v):
    im = mapa(vista)
    loc = (np.stack([1.51 - v, u]) / 0.94 + 0.5) * len(im) - 0.5
    return np.stack([map_coordinates(a, loc, order=1, mode="nearest") for a in im.transpose(2, 0, 1)], 2)


def pigmento(x, h, z):
    # Amostragem ortográfica com o mesmo ângulo do quadro 41.
    lateral = S((-x - 0.018) / 0.097) * S((z + 0.016) / 0.129) * G((h - 1.59) / 0.104)
    lat = luz("Perfil", 0.002 - z + 0.048 * lateral, h + 0.014 * lateral)
    frente = luz("Frontal", x, h)
    fundo = luz("Costas", -x, h)
    k = S((z + 0.039) / 0.097) * S((0.305 - np.abs(x)) / 0.046)
    pos = S((-z - 0.112) / 0.112) * S((0.333 - np.abs(x)) / 0.091)
    k = np.maximum(k, S((h - 1.838) / 0.041))
    k *= 1 - S((x - 0.205) / 0.053) * S((0.142 - z) / 0.1)
    pos *= 1 - 0.94 * S((np.abs(x) - 0.182) / 0.095) * S((h - 1.425) / 0.142)

    def acabamento(cor):
        cor = cor + (fundo - cor) * pos[:, :, None]
        return np.minimum(cor, cor[:, :, :1] * [1, 0.746, 0.527])

    # O quadro 21 usa azimute de 30,37 graus e mais profundidade na onda.
    obliqua = luz("Tres", 0.7071 * (x - z) + 0.041, h + 0.013)
    return (
        acabamento(lat + (frente - lat) * k[:, :, None]),
        acabamento(lat),
        acabamento(lat + (obliqua - lat) * k[:, :, None]),
    )


def gravar(m, p, uv, c):
    tam = 2048
    base = np.full((3 * tam, tam, 3), 255, np.uint8)
    uv[:] = 0
    j = 0
    for g in m:
        sel = slice(g["i"], g["i"] + g["n"])
        nome = g["nome"]
        if nome.startswith("Arrepio"):
            uv[sel] = [1 / 3, 0.0035]
        if nome.startswith("Coroa"):
            a, b = 165, 441
            top, left = 48, 16
            altura, largura = 970, 2016
        elif nome[:2].isdigit() or nome.startswith("Têmpora"):
            a, b = 105, 164
            top, left = 1032 + (j // 5) * 254, 12 + (j % 5) * 409
            altura, largura = 230, 386
            j += 1
        else:
            continue
        y, x = np.indices((a, b))
        uv[sel] = np.stack(
            [
                (left + 0.5 + x * (largura - 1) / (b - 1)) / (tam * 1.5),
                (top + 0.5 + y * (altura - 1) / (a - 1)) / (tam * 2),
            ],
            -1,
        ).reshape(-1, 2)
        grid = np.mgrid[0 : a - 1 : complex(altura), 0 : b - 1 : complex(largura)].astype("f")
        campos = [map_coordinates(q.reshape(a, b).astype("f"), grid, order=1) for q in p[sel].T]
        for i, camada in enumerate(pigmento(*campos)):
            inicio = top + i * tam
            tx = np.rint(camada.clip(0, 255)).astype("B")
            base[inicio - 10 : inicio + altura + 10, left - 10 : left + largura + 10] = np.pad(
                tx, ((10, 10), (10, 10), (0, 0)), mode="edge"
            )
        c[sel] = 1
    assert j == 20
    for y in (0, tam, 2 * tam):
        base[y + 6 : y + 30, 995:1050] = 229
    # Duas regiões de 2048² e uma terceira girada em duas faixas de 1024.
    diagonal = base[2 * tam :]
    faixas = diagonal.reshape(2, tam // 2, tam, 3).transpose(0, 2, 1, 3).reshape(2 * tam, tam // 2, 3)
    Image.fromarray(np.concatenate([base[: 2 * tam], faixas], axis=1)).save(
        "fibra.jpg", quality=97, subsampling=0
    )


def iluminar_pele(m, p, c):
    g = m[0]
    assert g["nome"].startswith("Face")
    sl = slice(g["i"], g["i"] + g["n"])
    x, h, z = p[sl].T
    zona = S((h - 1.491) / 0.074) * S((z + 0.016) / 0.097) * S((np.abs(x) - 0.061) / 0.099)
    brilho = G((h - 1.645) / 0.028) * G((z - 0.133) / 0.019)
    sombra = (
        G((h - 1.698) / 0.044)
        + S((0.139 - z) / 0.087) * 0.72
        + 0.51 * S((z - 0.146) / 0.065) * S((h - 1.586) / 0.057)
    )
    cor = (
        np.array([0.999, 0.445, 0.276])
        + brilho[:, None] * [0.06, 0.206, 0.142]
        - sombra[:, None] * [0.46, 0.238, 0.158]
    )
    c[sl] += (cor - c[sl]) * zona[:, None]
    img = mapa("Pele")
    loc = (np.stack([1.51 - h, 0.009 * np.abs(x) - z]) / 0.94 + 0.5) * len(img) - 0.5
    rgb = np.stack([map_coordinates(a, loc, order=1, mode="nearest") for a in img.transpose(2, 0, 1)], 1)
    pele = ((rgb / 255 + 0.055) / 1.055) ** 2.4
    peso = (
        S((h - 1.496) / 0.063)
        * S((z - 0.071) / 0.047)
        * S((np.abs(x) - 0.036) / 0.083)
        * S((1.697 - h) / 0.032)
    )
    peso *= 1 - 0.55 * G((z - 0.19) / 0.051) * G((h - 1.643) / 0.039)
    c[sl] += (pele - c[sl]) * peso[:, None]
    limite = np.interp(
        x,
        [-0.23, -0.164, -0.102, -0.05, 0.023, 0.077, 0.115, 0.154, 0.185, 0.225],
        [1.593, 1.677, 1.709, 1.682, 1.63, 1.611, 1.623, 1.655, 1.68, 1.645],
    )
    sombra = S((h - limite + 0.068) / 0.099)
    alvo = np.array([1.0, 0.414, 0.246]) - sombra[:, None] * [0.55, 0.273, 0.161]
    peso = S((h - 1.529) / 0.055) * S((z - 0.123) / 0.081) * S((0.185 - abs(x)) / 0.082)
    c[sl] += (alvo - c[sl]) * peso[:, None]
    for g in m:
        if g["nome"].startswith(("Pescoço", "Base occipital")):
            sl = slice(g["i"], g["i"] + g["n"])
            x, h, z = p[sl].T
            c[sl] += S((-z - 0.026) / 0.061)[:, None] * [0.217, 0.079, 0.042]
    sl = slice(0, m[0]["n"])
    x, h, z = p[sl].T
    v = G((h - 1.636) / 0.022) * G((z - 0.131) / 0.017) * S((x - 0.087) / 0.092)
    c[sl] += v[:, None] * [0.16, 0.118, 0.081]
    k = S((x - 0.09) / 0.093) * G((h - 1.631) / 0.027) * G((z - 0.195) / 0.043)
    c[sl] -= k[:, None] * [0.077, 0.043, 0.027]
