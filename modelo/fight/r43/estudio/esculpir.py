import numpy as np

a = np.load("Frontal.npz")
p = a["p"].copy()
cor = a["cor"].copy()


def smooth(r):
    v = np.clip(r, 0, 1)
    return v * v * (3 - 2 * v)


i = 0
for nome, nv, nt in a["partes"]:
    j = i + int(nv)
    x, y, h = p[i:j].T
    z = -y
    if nome == "face":
        perfil = np.load("Perfil.npz")["p"][:j]
        peso = smooth((0.20 - z) / 0.21) * smooth((h - 1.19) / 0.23)
        # Recupera o volume da nuca e da testa, mantendo a distância entre as pálpebras.
        z += 0.22 * peso * (-perfil[:, 1] - z)
        # Curva contínua na região occipital.
        costas = np.load("Costas.npz")["p"][:j]
        nuca = smooth((-z - 0.065) / 0.11) * smooth((1.58 - h) / 0.28)
        fundo = costas
        x += nuca * 0.95 * (fundo[:, 0] - x)
        z += nuca * 0.90 * (-fundo[:, 1] - z)
        h += nuca * 0.84 * (fundo[:, 2] - h)
        z -= 0.042 * smooth((z - 0.08) / 0.19) * smooth((h - 1.18) / 0.13)
        h -= 0.012 * peso
        franja = smooth((h - 1.49) / 0.1) * smooth((z - 0.185) / 0.1) * smooth((1.86 - h) / 0.20)
        z -= 0.030 * franja
        z -= 0.092 * np.maximum(z - 0.295, 0) * smooth((h - 1.53) / 0.04)
        z += 0.020 * smooth((z - 0.08) / 0.18) * np.exp(-(((h - 1.56) / 0.085) ** 2))
        # A parte flexível da franja chega à testa.
        z[265000:] -= 0.041 * franja[265000:] * smooth((1.75 - h[265000:]) / 0.13)
        h -= 0.014 * smooth((1.37 - h) / 0.25) * smooth((0.235 - z) / 0.13)
        z += 0.012 * smooth((1.23 - h) / 0.11)
        # Reforça a linha inferior do maxilar entre a ponta do queixo e o pescoço.
        h -= 0.023 * smooth((1.29 - h) / 0.16) * smooth((0.215 - z) / 0.1)
        z += 0.010 * smooth((0.22 - z) / 0.06) * smooth((1.19 - h) / 0.1)
        h += 0.007 * smooth((1.118 - h) / 0.032)
        h -= 0.020 * smooth((0.165 - z) / 0.16) * smooth((1.31 - h) / 0.12)
        # Encurta a projeção do queixo e integra o lábio ao sulco inferior.
        z -= 0.030 * smooth((z - 0.07) / 0.145) * smooth((1.253 - h) / 0.078)
        z -= 0.017 * smooth((z - 0.202) / 0.074) * np.exp(-(((h - 1.212) / 0.021) ** 2))
        h += 0.012 * smooth((1.16 - h) / 0.063)
        # Terminação arredondada do cabelo sobre a base do crânio.
        h += 0.048 * smooth((1.29 - h) / 0.168) * smooth((-z - 0.125) / 0.138)
        z += 0.028 * smooth((1.29 - h) / 0.14) * smooth((-z - 0.13) / 0.087)
        y[:] = -z
    if nome == "Tom cervical":
        x *= 0.988
        y[:] = -1.02 * z + 0.011
        cor[i:j] = cor[i:j] * [1.15, 1.32, 1.46] + [0.023, 0.011, 0.006]
    if nome == "Nuca · transição":
        h += 0.021
        cor[i:j] = cor[i:j] * 0.72
    if nome == "gola":
        cor[i:j] = cor[i:j] * 1.25 + [0.003, 0.003, 0.007]
    if nome == "botao":
        y += 0.0035
        cor[i:j] *= 0.67
    if nome == "camisa":
        t = smooth((np.abs(x) - 0.16) / 0.087) * smooth((h - 0.77) / 0.077) * smooth((1.10 - h) / 0.095)
        x *= 1 - 0.007 * t
        y *= 1 - 0.012 * t
        v = smooth((0.81 - h) / 0.18)
        x *= 1 + 0.029 * v
        y *= 1 + 0.065 * v
        cor[i:j] = cor[i:j] + [0.0016, 0.0016, 0.0025]
    if nome in ("Tênis · Couro", "Sarja · movimento"):
        h += z * 0.148 * smooth((0.31 - h) / 0.15) - 0.027 * smooth((0.23 - h) / 0.138)
    i = j
np.savez("Livre.npz", **{**dict(a), "p": p, "cor": cor})
