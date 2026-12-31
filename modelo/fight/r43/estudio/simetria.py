"""Simetria das expressões no reticulado definido em r40/anatomia.py."""

import numpy as np
from scipy.ndimage import gaussian_filter1d

i, j = np.indices((364, 569))
valido = ~(
    ((i > 132) & (i < 157) & (np.abs(j - 208) > 44) & (np.abs(j - 208) < 140))
    | ((i > 251) & (i < 271) & (np.abs(j - 208) < 120))
)
for c in [425, -9]:
    valido &= ~((i > 195) & (i < 245) & ((j - c + 11) % 569 > 0) & ((j - c + 11) % 569 < 22))
a = np.full_like(j, -1)
a[valido] = np.arange(valido.sum())


def simetria(expr, marcas):
    p, n, c = expr

    def refletir(ids, pares):
        p[ids] = p[pares] * [-1, 1, 1]
        n[ids] = n[pares] * [-1, 1, 1]
        c[ids] = c[pares]

    # A grade da R40 fecha no dorso do crânio e perde vértices nas aberturas.
    assert valido.sum() == 195957
    faixa = valido & (j <= 416)
    # Interpola o eixo nas linhas que atravessam a abertura da boca.
    linhas = np.flatnonzero(valido[:, 208])
    x = np.interp(i[faixa], linhas, p[a[linhas, 208], 0])
    p[a[faixa], 0] -= x * np.exp(-(((j[faixa] - 208) / 98) ** 2))
    f = faixa & (j < 208)
    refletir(a[f], a[i[f], 416 - j[f]])

    def indices(nome):
        g = next(k for k in marcas if k["nome"] == nome)
        return np.arange(g["i"], g["i"] + g["n"])

    for prefixo in [
        "Globo ocular",
        "Íris e pupila",
        "Pálpebra superior",
        "Pálpebra inferior",
        "Sobrancelha",
    ]:
        refletir(indices(prefixo + " · E"), indices(prefixo + " · D"))
    for prefixo in ["Superior ", "Inferior "]:
        for k in range(1, 7):
            refletir(indices(prefixo + str(-k)), indices(prefixo + str(k)))
    boca = indices("Cavidade oral").reshape(49, 185)
    p[boca, 0] -= p[boca[:, 92:93], 0]
    refletir(boca[:, :92], boca[:, 184:92:-1])
    # Transição suave na linha central, inclusive entre as sobrancelhas.
    centro = a[:199, 208 - 18 : 208 + 19]
    fator = np.exp(-(((np.arange(37) - 18) / 10) ** 2))[None, :, None]
    c[centro] += (c[centro[:, 0:1]] - c[centro]) * fator * 0.84
    # Evita manchas simétricas da oclusão na glabela.
    centro = a[:170, 167:250]
    f = np.exp(-(((np.arange(83) - 41) / 23) ** 4))[None, :, None]
    c[centro] += (c[centro[:, 0:1]] - c[centro]) * f * 0.89
    # Arredondar a junção das duas metades sem deslocar as bordas dos olhos.
    for bloco in (a[:245, 166:251], a[271:350, 166:251]):
        for dados in (p, c):
            dados[bloco] = gaussian_filter1d(dados[bloco], 6, axis=1, mode="nearest")
