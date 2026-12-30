"""Confere regiões fixas de cada ação no recorte de 420 px usado na calibração."""

from pathlib import Path
import sys
import cv2
import numpy as np
from calibrar_cenas import referencia, opacidade, suavizar

regioes = {
    "315": [
        (115, 74, 280, 125),
        (230, 239, 304, 309),
        (75, 179, 156, 224),
        (40, 227, 103, 269),
        (59, 268, 147, 315),
    ],
    "589": [
        (132, 55, 300, 112),
        (211, 249, 293, 330),
        (87, 138, 159, 214),
        (20, 196, 83, 239),
        (32, 243, 101, 301),
    ],
    "216": [
        (110, 75, 286, 146),
        (306, 208, 332, 270),
        (114, 211, 285, 250),
        (160, 244, 238, 306),
        (135, 289, 278, 349),
    ],
}


def verificar_alfa(foto):
    """Sinaliza aberturas internas, inclusive a fresta sob o queixo da prévia H."""
    if foto.shape != (420, 420, 4):
        raise ValueError("A medição requer um render RGBA redimensionado para 420 × 420.")
    _, _, componentes, _ = cv2.connectedComponentsWithStats((foto[:, :, 3] < 128).astype("uint8"))
    return [
        tuple(map(int, (x, y, w, h)))
        for x, y, w, h, area in componentes[1:]
        if area >= 4 and x > 0 and y > 0 and x + w < 420 and y + h < 420
    ]


def analisar(pasta, renders):
    for nome, areas in regioes.items():
        vid = referencia(nome, pasta)
        alvo = opacidade(vid) > 0.5
        print(nome, "Cabelo · orelha · olhos · nariz · boca")
        for base in renders:
            foto = cv2.resize(
                cv2.imread(str(base / (nome + ".png")), -1), (420, 420), interpolation=cv2.INTER_AREA
            )
            delta = abs(suavizar(foto[:, :, :3].astype("f"), 2.3) - suavizar(vid, 1.1)).mean(axis=-1)
            erro = []
            for x, y, z, w in areas:
                s = np.s_[y:w, x:z]
                erro.append(round(float(delta[s][alvo[s]].mean()), 1))
            print(base, erro, "Aberturas", verificar_alfa(foto))


if __name__ == "__main__":
    analisar(Path(sys.argv[1]), list(map(Path, sys.argv[2:])))
