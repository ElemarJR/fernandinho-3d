"""Ajuste de feixe ortográfico com regularização anatômica. Unidade local próxima de 1 px."""

import numpy as np
from scipy.optimize import least_squares

# X para a direita, Y para baixo a partir do topo e D positivo para o nariz.
# Primeiro a estimativa 3D e depois a medição na ficha em cada câmera.
dados = {
    "nariz": [(0, 223, 192), (309, 300), (665, 251), (1079, 238)],
    "asa": [(28, 221, 170), (341, 288), (713, 247), (1135, 237)],
    "septo": [(0, 238, 168), (308, 312), (676, 267), (1104, 256)],
    "pupila": [(46, 170, 134), (356, 225), (726, 192), (1150, 187)],
    "outra pupila": [(-46, 170, 134), (257, 229), (652, 200), None],
    "lacrimal": [(23, 175, 138), (332, 236), (709, 202), (1145, 197)],
    "canto olho": [(71, 167, 117), (382, 222), (760, 192), (1177, 186)],
    "sobrancelha": [(12, 168, 154), (323, 230), (686, 194), (1122, 185)],
    "arco": [(68, 145, 126), (382, 202), (756, 166), (1173, 160)],
    "labio": [(0, 254, 163), (311, 322), (679, 282), (1105, 273)],
    "inferior": [(0, 273, 164), (312, 338), (681, 297), (1105, 292)],
    "sorriso": [(59, 232, 114), (377, 286), (758, 252), (1181, 247)],
    "sorriso E": [(-59, 234, 114), (250, 292), (657, 256), None],
    "queixo": [(0, 334, 148), (320, 391), (697, 362), (1113, 357)],
    "orelha": [(112, 215, -5), (433, 235), (865, 231), (1320, 226)],
    "lobulo": [(104, 252, 3), (427, 269), (851, 265), (1294, 277)],
    "costeleta": [(100, 209, 38), (420, 239), (826, 219), (1264, 225)],
    "raiz": [(-29, 57, 124), (242, 100), (650, 77), None],
    "franja": [(15, 105, 147), (328, 168), (692, 130), (1137, 117)],
}
init = np.array(
    [
        [317, 20, 1.057, 0.04, 0.21, -0.026],
        [756, 24, 1, 0.633, 0.01, -0.022],
        [1260, 18, 1, 1.29, -0.018, -0.02],
    ]
)


def rot(camera):
    x, y, s, a, b, c = camera
    return np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1.0]]) @ np.array(
        [
            [np.cos(a), 0, -np.sin(a)],
            [np.sin(a) * np.sin(b), np.cos(b), np.cos(a) * np.sin(b)],
            [np.sin(a) * np.cos(b), -np.sin(b), np.cos(a) * np.cos(b)],
        ]
    )


def proj(p, camera):
    x, y, s, *_ = camera
    return np.asarray(p) @ rot(camera)[:2].T * s + [x, y]


def calibrar():
    ini = np.array([d[0] for d in dados.values()])

    def parse(z):
        return z[:18].reshape(-1, 6), z[18:].reshape(-1, 3)

    def err(z):
        cams, p = parse(z)
        errors = [
            ((cams - init) / [5, 4, 0.014, 0.033, 0.029, 0.014]).ravel(),
            ((p - ini) / [3.5, 4, 6]).ravel(),
        ]
        for j, c in enumerate(cams):
            for q, d in zip(proj(p, c), dados.values()):
                if d[j + 1]:
                    errors.append((q - d[j + 1]) / 2.15)
        errors.append(p[3] - p[4] * [-1, 1, 1])
        return np.concatenate(errors)

    fit = least_squares(err, np.r_[init.ravel(), ini.ravel()], loss="soft_l1", max_nfev=70)
    cams, p = parse(fit.x)
    return cams, p


if __name__ == "__main__":
    cams, p = calibrar()
    print(cams)
    for name, pt in zip(dados, p):
        print(name, np.round(pt, 1), np.round([proj(pt, c) for c in cams]).astype(int).flatten())
