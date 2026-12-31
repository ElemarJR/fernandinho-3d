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
