"""Desvio do contorno externo por linha, na escala de 1170 pixels da prancha."""

import sys

import numpy as np

from calibrar import amostras, recortes


def medir(n, pasta):
    ref, _, a = amostras(n, pasta)
    b, g, r = ref.transpose(2, 0, 1)
    alvo = (r - b > 2) | (ref.mean(axis=2) < 161)
    # Margem inferior excluída para não medir a sombra de estúdio.
    indices = range(22, 354)
    erros = []
    for y in indices:
        i = np.flatnonzero(alvo[y])
        j = np.flatnonzero(a[y] > 0.6)
        if min(len(i), len(j)) < 6:
            continue
        erros.append([y, abs(i[0] - j[0]), abs(i[-1] - j[-1])])
    e = np.asarray(erros)
    return len(e), np.mean(e[:, 1:]), np.percentile(e[:, 1:], 90)


if __name__ == "__main__":
    for n in list(recortes)[:4]:
        print(n, *(tuple(round(float(x), 2) for x in medir(n, f)) for f in sys.argv[1:]))


# De cima para baixo, da saída da manga até a junção com a mão.
secoes = {
    "Frente": (-0.41, [(245, 218), (251, 229), (256, 239), (261, 248), (265, 255)]),
    "Tres": (-0.22, [(247, 215), (256, 229), (260, 239), (264, 249), (266, 256)]),
    "Perfil": (0.08, [(205, 214), (206, 225), (205, 237), (205, 248), (201, 256)]),
    "Costas": (-0.41, [(246, 217), (251, 229), (257, 239), (261, 248), (265, 255)]),
}


def larguras(imagem, n):
    """Conta amostras contíguas de pele no segmento que inclui o centro."""
    rotacao, pontos = secoes[n]
    t = np.arange(-35, 36)
    medidas = []
    for x, y in pontos:
        cols = np.rint(x + np.cos(rotacao) * t).astype(int)
        rows = np.rint(y + np.sin(rotacao) * t).astype(int)
        b, g, r = imagem[rows, cols, :3].astype(float).T
        pele = (r - g > 36) & (r - b > 56)
        bordas = np.flatnonzero(np.diff(np.r_[False, pele, False])) - 35
        largura = next((int(b - a) for a, b in zip(bordas[::2], bordas[1::2]) if a <= 0 < b), None)
        medidas.append(largura)
    return medidas


if __name__ == "__main__":
    for n in secoes:
        ficha, *_ = amostras(n, sys.argv[1])
        print(n, "ficha", larguras(ficha, n))
        for pasta in sys.argv[1:]:
            print(n, pasta, larguras(amostras(n, pasta)[1], n))
