"""Compara marcos e contornos dos renders de estudo com as pranchas em escala fixa."""

import sys
from pathlib import Path

import cv2
import numpy as np

recortes = {
    "Frente": (152, 195),
    "Tres": (441, 195),
    "Perfil": (721, 195),
    "Costas": (1014, 195),
    "Janelas": (335, 191),
    "Defender": (349, 575),
    "Carregar": (827, 570),
    "Apoio": (833, 185),
}
raiz = Path(__file__).resolve().parent
fundo = np.array([236, 227, 223], np.float32)


def amostras(n, pasta):
    cx, cy = recortes[n]
    corpo = cy == 195
    ficha = cv2.imread(str(raiz.parent / "fight" / ("ficha.png" if corpo else "poses.png")))
    fator = 1170 / ficha.shape[1]
    ref = cv2.warpAffine(
        ficha,
        np.float64([[fator, 0, 195 - cx], [0, fator, 195 - cy]]),
        (390, 390),
        flags=cv2.INTER_CUBIC,
        borderValue=tuple(map(float, fundo)),
    )
    if corpo:
        ref[:, :70] = ref[:, 320:] = fundo
    render = cv2.resize(
        cv2.imread(str(Path(pasta) / (n + ".png")), -1), (390, 390), interpolation=cv2.INTER_AREA
    )
    alpha = render[:, :, 3:] / 255
    vis = render[:, :, :3] * alpha + fundo * (1 - alpha)
    return ref.astype("f"), vis.astype("f"), alpha[:, :, 0]


def calcular(n, pasta):
    ref, vis, a = amostras(n, pasta)

    def cinza(z):
        gray = cv2.cvtColor(z.astype("uint8"), cv2.COLOR_BGR2GRAY)
        return cv2.GaussianBlur(gray, (0, 0), 1.15)

    f = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    f.setFinestScale(0)
    f.setPatchSize(13)
    f.setPatchStride(3)
    campo = f.calc(cinza(vis), cinza(ref), None)
    campo = cv2.GaussianBlur(campo, (0, 0), 5.4)
    campo *= np.minimum(1, 15 / (0.001 + np.linalg.norm(campo, axis=-1, keepdims=True)))
    coord = np.stack(np.meshgrid(np.arange(390), np.arange(390)), -1).astype("f")
    alvo = cv2.remap(ref, campo + coord, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    cor = cv2.GaussianBlur(np.clip(alvo - vis, -51, 51) * a[:, :, None], (0, 0), 3)
    return np.dstack((campo, cor[:, :, ::-1]))


if __name__ == "__main__":
    medidas = {}
    for n in recortes:
        m = calcular(n, sys.argv[1])
        medidas[n] = np.dstack((m[:, :, :2] * 7, m[:, :, 2:]))[::3, ::3].round().astype("i1")
    np.savez_compressed(sys.argv[2], **medidas)


def luz(pasta, saida):
    campos = {}
    for n in recortes:
        ref, vis, alpha = amostras(n, pasta)
        peso = cv2.erode(alpha.astype("f"), np.ones((5, 5), "f"))
        dif = (ref - vis)[:, :, ::-1].clip(-60, 60) * peso[:, :, None]
        suave = cv2.GaussianBlur(dif, (0, 0), 3.8)
        fino = cv2.GaussianBlur(dif, (0, 0), 1.1)
        campos[n] = (0.64 * fino + 0.28 * suave)[::2, ::2].round().astype("i1")
    np.savez_compressed(saida, **campos)
