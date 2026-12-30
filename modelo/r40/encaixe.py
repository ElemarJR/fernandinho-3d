"""Ajustes locais do volume e da pigmentação após a integração das orelhas."""

from pathlib import Path
import numpy as np
from medir import VISTAS
from calibrar import rot
from oficina import vistas, S

with np.load(Path(__file__).with_name("encaixe.npz")) as dados:
    campos = {k: dados[k].astype("f") for k in dados}
with np.load(Path(__file__).with_name("contraste.npz")) as dados:
    contraste = {k: dados[k].astype("f") for k in dados}
origem = {n: (x - w / 2, y - w / 2) for n, x, y, w, *_ in VISTAS}
partes = ("Face · anéis de expressão", "Calota e mandíbula", "Orelha · D", "Orelha · E")


def calibrar(nome, q, rgb, pele=False, fio=False):
    from lapidar import local

    c = vistas[nome][0]
    xy = q[:, :2] * c[2] + c[:2]
    x, y = xy.T
    delta, tom = local(nome, *(xy - origem.get(nome, (0, 0))).T, campos)
    if not nome.isdigit():
        delta *= 0.9

    def g(a, b, w, h):
        return np.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2)

    # Evitar deslocar novamente a silhueta medida da frontal ou mudar a íris.
    fator = 0.69
    if nome in ("tres", "perfil"):
        fator = 0.47
    if nome == "frente":
        fator = 0.42 * S((y - 250) / 32) * S((363 - y) / 29) * S((422 - x) / 30) * S((x - 180) / 26)
    if nome == "choque":
        fator = 0.83
    if nome == "216":
        fator = 0.66
    if nome == "589":
        fator = 0.79
    if nome == "315":
        fator = 0.78
    q[:, :2] += delta * np.broadcast_to(fator, (len(x),))[:, None] / c[2]
    # Os extremos do recorte podem incluir o fundo da folha.
    peso = 0.82 if fio else 0.88
    if not nome.isdigit():
        peso = peso * S((origem[nome][1] + (492 if nome == "choque" else 420) - y) / 49)
        if fio:
            peso *= S((224 - rgb[:, 0]) / 47) * S((rgb[:, 0] - rgb[:, 2] - 5) / 17)
    rgb = rgb + tom * np.broadcast_to(peso, (len(x),))[:, None]
    if pele and nome == "216":
        rgb = rgb * (1 - 0.07 * g(222, 168, 29, 14)[:, None])
    if pele and nome == "choque":
        rgb = rgb * (1 - 0.15 * g(1209, 803, 33, 28)[:, None])
    if pele and nome == "perfil":
        rgb += 0.86 * g(1229, 185, 15, 46)[:, None] * ([209, 134, 96] - rgb)
        rgb *= 1 - 0.13 * g(1271, 257, 23, 15)[:, None]
        rgb *= 1 - (0.17 * g(1284, 273, 42, 14) + 0.14 * g(1232, 141, 14, 57))[:, None]
    if pele and nome == "susto":
        rgb *= 1 - 0.12 * g(247, 564, 46, 9)[:, None]
    # Segunda avaliação nas coordenadas da escultura ajustada.
    # O pigmento deve ficar na superfície frontal, mesmo ao orbitar.
    proj = q[:, :2] * c[2] + c[:2] - origem.get(nome, (0, 0))
    ajuste, luz = local(nome, *proj.T, contraste)
    limite = S((q[:, 2] + 12) / 68)
    if not nome.isdigit():
        limite *= S((origem[nome][1] + (492 if nome == "choque" else 420) - y) / 46)
    rgb += np.clip(luz, -40, 40) * (0.74 * limite[:, None])
    if nome.isdigit():
        q[:, :2] += ajuste * (0.54 * limite[:, None]) / c[2]
    if fio:
        frio = S((39 - rgb[:, 0] + rgb[:, 2]) / 35)
        if nome == "choque":
            k = g(1305, 531, 103, 51) + g(1278, 733, 28, 25)
            rgb += np.minimum(1, k * 2)[:, None] * frio[:, None] * ([154, 93, 53] - rgb)
        else:
            rgb += 0.87 * frio[:, None] * ([127, 77, 48] - rgb)
        if nome == "choque":
            # Conservar o castanho entre as duas ondas superiores.
            k = np.minimum(1, 1.55 * g(1313, 521, 28, 25) + 1.52 * g(1241, 517, 14, 33))
            ouro = np.array([166, 105, 65]) * (1 + 0.16 * np.sin(0.16 * x + 0.08 * y))[:, None]
            rgb += k[:, None] * 0.78 * (ouro - rgb)
        if nome == "perfil":
            rgb += 0.46 * g(1236, 133, 25, 35)[:, None] * ([126, 74, 48] - rgb)
    if nome == "216":
        # A costeleta sombreia a parte superior da orelha. Conservar o
        # lóbulo inferior à vista e a borda do cabelo atrás da têmpora.
        if pele:
            rgb *= 1 - 0.29 * g(328, 215, 10, 10)[:, None]
            q[:, 0] += 2.5 * g(329, 262, 16, 21) / c[2]
        if fio:
            q[:, 0] += 1.6 * g(322, 212, 10, 10) / c[2]
            q[:, 0] -= 1.1 * g(309, 234, 10, 12) / c[2]
            q[:, 1] -= 1.6 * g(314, 245, 9, 9) / c[2]
            rgb *= 1 + -0.078 * g(314, 227, 12, 12)[:, None]
    if not pele:
        q = esculpir(nome, q)
    return q, rgb


def ajustar_pele(nome, p, cor):
    m = rot(vistas[nome][0])
    q, rgb = calibrar(nome, p @ m.T, cor * 255, pele=True)
    # Atenuar a transferência nas laterais e no verso do rosto.
    # A profundidade é medida no espaço da câmera, antes da correção.
    profundidade = p @ m[2]
    k = S((profundidade + 27) / 85)
    if nome in ("frente", "neutra"):
        k = S((profundidade - 30) / 68)
    if nome == "216":
        # A face externa da orelha fica atrás do plano da bochecha.
        # Concentrar a correção local na raiz, sem afetar a nuca.
        c = vistas[nome][0]
        x, y = ((p @ m.T)[:, :2] * c[2] + c[:2]).T
        zona = np.exp(-(((x - 324) / 23) ** 2) - ((y - 242) / 46) ** 2) * S((profundidade + 110) / 60)
        k = np.maximum(k, zona)
        rgb -= np.exp(-(((x - 321) / 9) ** 2) - ((y - 233) / 12) ** 2)[:, None] * [21, 15, 22]
    cor = cor + k[:, None] * (rgb / 255 - cor)
    return esculpir(nome, (p + k[:, None] * (q @ m - p)) @ m.T) @ m, cor


# Centros em coordenadas da ficha, raios de influência e aumento lateral em px.
larguras = {
    "frente": [
        (218, 299, 42, 46, -4),
        (412, 293, 39, 42, 6.1),
        (190, 85, 32, 13, 3.8),
        (175, 120, 18, 25, 1.2),
        (237, 52, 22, 10, 4),
    ],
    "neutra": [
        (657, 785, 36, 31, -6),
        (844, 787, 38, 28, 5),
        (625, 588, 29, 37, -2),
        (871, 582, 29, 36, 2),
    ],
    "tres": [(620, 103, 22, 27, -2.3), (884, 102, 22, 32, 1.7), (631, 190, 16, 14, -1.6)],
    "perfil": [(1136, 63, 29, 16, -2.4), (1367, 69, 34, 26, 2.3), (1403, 121, 25, 29, 3.0)],
    "susto": [
        (198, 765, 33, 41, -5.5),
        (195, 581, 24, 31, -3.6),
        (415, 544, 23, 15, 3.1),
        (445, 608, 19, 22, 1.7),
    ],
    "choque": [
        (1114, 638, 23, 16, -3.9),
        (1152, 587, 15, 15, 2.8),
        (1152, 530, 21, 21, -1.9),
        (1372, 530, 27, 34, 3.5),
        (1437, 727, 22, 26, 2),
    ],
}


def esculpir(nome, q):
    c = vistas[nome][0]
    x, y = (q[:, :2] * c[2] + c[:2]).T
    for cx, cy, w, h, d in larguras.get(nome, []):
        if nome == "frente" and cy > 200:
            d = d * S((y - 246) / 32)
        q[:, 0] += d * np.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2) / c[2]
    return q
