"""Desvio médio absoluto das bordas externas no sistema de coordenadas da ficha."""

from pathlib import Path
import sys

import cv2
import numpy as np

VISTAS = [
    ("frente", 314, 206, 420, 44, 331),
    ("neutra", 752, 674, 420, 538, 797),
    ("perfil", 1246, 187, 420, 55, 323),
    ("tres", 755, 193, 420, 70, 300),
    ("susto", 317, 679, 420, 537, 791),
    ("choque", 1247, 660, 492, 516, 808),
]


def limites(mascara):
    assert mascara.any(axis=1).all(), "Há linhas vazias no recorte"
    return np.c_[mascara.argmax(1), mascara.shape[1] - 1 - mascara[:, ::-1].argmax(1)]


def medir(pasta):
    referencia = Path(__file__).resolve().parent.parent / "fight" / "expressoes.png"
    b, _, r = cv2.split(cv2.imread(str(referencia)).astype(float))
    for nome, cx, cy, w, top, fim in VISTAS:
        x, y = cx - w // 2, cy - w // 2
        alvo = limites((r - b > 18)[top:fim, x : x + w])
        imagem = cv2.imread(str(pasta / (nome + ".png")), cv2.IMREAD_UNCHANGED)
        if imagem is None or imagem.shape[2] != 4:
            raise ValueError(f"Falta um render RGBA para {nome}")
        alpha = cv2.resize(imagem, (w, w), interpolation=cv2.INTER_AREA)[top - y : fim - y, :, 3]
        erro = np.abs(alvo - limites(alpha > 128)).mean()
        print(f"{nome:8s} {erro:5.2f} px")


if __name__ == "__main__":
    for nome in sys.argv[1:] or ["."]:
        medir(Path(nome))
