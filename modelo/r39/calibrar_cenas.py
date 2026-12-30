"""Calibra as variações locais de volume e pigmento a partir das vistas de trabalho."""

from pathlib import Path
import cv2
import numpy as np

cenas = {"315": (608, 114, 159, 53, 425), "589": (626, 240, 104, 33, 443), "216": (489, 43, 198, 45, 464)}


def referencia(nome, pasta):
    x, y, h, t, altura = cenas[nome]
    k = altura * 420 / (540 * h)
    imagem = cv2.imread(str(pasta / (nome + ".png")))
    afim = np.float64([[k, 0, 210 - x * k], [0, k, t * 420 / 540 - y * k]])
    return cv2.warpAffine(imagem, afim, (420, 420), flags=cv2.INTER_CUBIC).astype("f")


def suavizar(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def opacidade(img):
    b, g, r = img.transpose(2, 0, 1)
    return np.clip((r - b + 6) / 26, 0, 1) * np.clip((r - 28) / 40, 0, 1)


def conferir(nome, quadros, render):
    video = referencia(nome, quadros)
    imagem = cv2.imread(str(render / (nome + ".png")), -1)
    imagem = cv2.resize(imagem, (420, 420), interpolation=cv2.INTER_AREA).astype("f")
    alvo = opacidade(video)
    y, x = np.indices(alvo.shape)
    alvo[
        (y > 395) | ((y < 120) & (x > 268) & (nome == "216")) | ((y < 173) & (x < 70) & (nome == "315"))
    ] = 0
    if nome == "315":
        alvo[(x < 85) & (y > 350)] = 0
    if nome == "589":
        alvo[(x < 45) & (y > 380)] = 0
    bg = np.array([170, 128, 120], "f")
    a = imagem[:, :, :3]
    b = video
    aa = imagem[:, :, 3:] / 255
    ab = alvo[:, :, None]

    def tom(i, o):
        return cv2.cvtColor(suavizar(i * o + bg * (1 - o), 1.8).astype("uint8"), cv2.COLOR_BGR2GRAY)

    f = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    f.setFinestScale(0)
    f.setPatchSize(12)
    f.setPatchStride(3)
    fluxo = f.calc(tom(a, aa), tom(b, ab), None)
    fluxo = suavizar(fluxo, 5)
    fluxo *= np.minimum(1, 13 / (0.01 + np.linalg.norm(fluxo, axis=2, keepdims=True)))
    uv = np.stack([x, y], -1).astype("f") + fluxo

    def mover(img):
        return cv2.remap(img, uv, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

    peso = mover(alvo) * (aa[:, :, 0] > 0.85)
    # Nas bordas, excluir reflexos do cenário e conservar a iluminação do material.
    diferenca = (mover(b) - suavizar(a, 1.7)).clip(-55, 55)
    cor = suavizar(diferenca * peso[:, :, None], 2.8) / (0.10 + suavizar(peso, 2.8)[:, :, None])
    return np.dstack([fluxo * 9, cor[:, :, ::-1]])[::3, ::3].round().astype("int8")


def detalhes(nome, quadros, previa):
    # Preservar as fibras esculpidas. Medir apenas as faixas largas de cor no cabelo.
    v = referencia(nome, quadros)
    w = opacidade(v)
    w *= np.clip((219 - v[:, :, 2]) / 44, 0, 1)
    soma = suavizar(w, 3.1)
    tom = suavizar(w[:, :, None] * v, 3.1) / (soma[:, :, None] + 1e-4)
    paleta = np.dstack([tom[:, :, ::-1], soma * 255])[::3, ::3].clip(0, 255).astype("uint8")
    return {nome: conferir(nome, quadros, previa), nome + "-tons": paleta}


def complementar(quadros, previa):
    campos = {}
    for n in cenas:
        campos.update(detalhes(n, quadros, previa))
    np.savez_compressed(Path(__file__).with_name("detalhes.npz"), **campos)


def refinar(quadros, base):
    from registrar import registrar

    destino = "ajustes.npz"
    registrar(base, quadros, destino)
    caminho = Path(__file__).with_name(destino)
    with np.load(caminho) as prev:
        dados = dict(prev)
    for n in cenas:
        dados[n] = conferir(n, quadros, base)
    np.savez_compressed(caminho, **dados)


if __name__ == "__main__":
    import sys

    pasta, poses = map(Path, sys.argv[1:3])
    np.savez_compressed(
        Path(__file__).with_name("cenas.npz"), **{n: conferir(n, pasta, poses) for n in cenas}
    )
