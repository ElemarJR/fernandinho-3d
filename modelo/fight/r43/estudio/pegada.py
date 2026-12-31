"""Transfere o gesto Defender da R43 para os eixos da dobradiça da arena."""

import json
import sys
from pathlib import Path

import numpy as np


def unit(x):
    return x / np.linalg.norm(x)


def exportar(pasta):
    d = np.load("Defender.npz")
    assert d["partes"][-1, 0] == "Pele · palma"
    nv, nt = map(int, d["partes"][-1, 1:])
    cam = d["cam"]
    p = d["p"][-nv:]
    # Coordenadas da ficha em gestos.py, com o eixo vertical para cima.
    pontos = (p - cam[:3, 3]) @ cam[:3, :3] * 186 + [349, -575, 930]
    x = unit(np.array([0.684, 0.73, 0.01]))
    z = unit(np.cross(x, [-0.085, 0.078, -1]))
    y = np.cross(z, x)
    R = np.stack([y, z, x], 1)

    def local(v):
        return ((v - [281, -478, -11]) @ R) * (0.52 / 0.779 / 1.14 / 186)

    P = local(pontos)
    N = d["n"][-nv:] @ cam[:3, :3] @ R
    C = d["cor"][-nv:].copy()
    faces = d["tri"][-nt:] - np.uint32(len(d["p"]) - nv)
    assert faces.max() < nv
    from scipy.sparse import coo_matrix

    r = faces.ravel()
    s = faces[:, [1, 2, 0]].ravel()
    w = np.clip((np.sum(N[r] * N[s], axis=1) - 0.23) * 2, 0.01, 1)
    M = coo_matrix((w, (r, s)), shape=(nv, nv)).tocsr()
    M = M + M.T
    total = np.array(M.sum(axis=1))
    for _ in range(13):
        C = (M @ C + C * 1.8) / (total + 1.8)
    C *= 1 - 0.24 * np.exp(-(((C[:, 0:1] - 0.4) / 0.235) ** 2))
    C = np.clip(C * [1.11, 1.16, 1.17], 0, 1)
    # A palma e cada falange são rígidas em relação ao computador.
    # Do pulso ao bíceps a malha acompanha o deslocamento dos dois ombros.
    ombros = np.array([[380, -564, 31], [375, -553, -32]])
    lado = (pontos[:, 2] < 0).astype(int)
    A = np.clip((pontos[:, 0] - 294 + 12 * lado) / (ombros[lado, 0] - 294 + 12 * lado), 0, 1)
    movimento = A * (1 + 0.21 * (1 - A))
    # Sombra entre as falanges.
    C *= 1 - 0.35 * np.exp(-(((C[:, 0:1] - 0.42) / 0.27) ** 2))
    # As pontas da mão de trás seguem as guias de maos.py em Defender.
    u, v, _ = pontos.T
    sulco = np.zeros(nv)
    for cx, cy in [(261, 470.9), (255.6, 476.8), (250.2, 482.4)]:
        # Sulco a meia distância dos dois eixos vizinhos.
        a = (u - cx - v - cy + 2.4) * 0.707
        b = (u - cx + v + cy + 5.65) * 0.707
        sulco += np.exp(-((a / 10) ** 4) - (b / 1.45) ** 2)
    C *= 1 - 0.57 * (sulco * lado * np.clip((pontos[:, 2] + 75) / 11, 0, 1))[:, None]
    # O dorso do lado oposto tem três vales de profundidades diferentes.
    # O primeiro eixo percorre a falange e o segundo acompanha a borda do notebook.
    curso = (u - 261 - v - 470.9) * 0.70710678
    largura = (261 - u - v - 470.9) * 0.70710678
    dorso = np.clip((-pontos[:, 2] - 66) / 7, 0, 1)
    profundidade = np.zeros(nv)
    for eixo, ext, peso in [(4, 4.1, 0.32), (12, 4.5, 0.39), (20, 6.2, 1.16)]:
        delta = largura - eixo + 0.009 * curso**2
        vale = (
            np.exp(-((delta / (1.07 if eixo == 20 else 1.35)) ** 2) - ((curso - 1.7) / ext) ** 4) * dorso
        )
        profundidade += vale * peso
    pontos[:, 2] += 1.55 * profundidade
    C *= 1 - 0.55 * profundidade[:, None]
    C *= 1 - 0.129 * (np.exp(-(((curso - 1) / 10) ** 2) - ((largura - 12) / 17) ** 4) * dorso)[:, None]
    # Sombra de contato no dorso, que se prolonga até a base do dedo mínimo.
    arredondar = np.clip((-pontos[:, 2] - 59) / 10, 0, 1)
    dobra = largura - 20 + 0.49 * curso - 0.005 * curso**2
    halo = np.exp(-(((curso - 10) / 10) ** 2) - (dobra / 3.5) ** 2)
    contorno = np.clip(1 - np.abs(d["n"][-nv:] @ cam[:3, 2]), 0, 1)
    k = arredondar * np.exp(-(((curso - 7) / 26) ** 4) - ((largura - 11) / 25) ** 4)
    C *= 1 - ((0.25 * halo + 0.31 * contorno**1.3) * k)[:, None]
    C += (k * np.exp(-(((curso - 9) / 11) ** 2) - ((largura - 4) / 11) ** 2))[:, None] * [
        0.092,
        0.046,
        0.031,
    ]
    # Contato do indicador e do médio na borda proximal.
    distancia = 0.57 * (u - 265) + 0.82 * (v + 501)
    ponta = (1 - lado) * np.exp(-(((u - 265) / 8.6) ** 4) - ((v + 501) / 8.4) ** 4)
    ajuste = 0.89 * np.tanh(distancia / 1.7) * ponta
    pontos[:, 0] -= 0.57 * ajuste
    pontos[:, 1] -= 0.82 * ajuste
    # Contato do mínimo com a lateral do anelar.
    ajuste = (
        0.39
        * np.tanh((largura - 20) / 1.7)
        * lado
        * np.exp(-(((largura - 20) / 5) ** 4) - (curso / 5) ** 4)
    )
    pontos[:, 0] += 0.707 * ajuste
    pontos[:, 1] += 0.707 * ajuste
    C = np.clip(C, 0, 1)
    # Segue o eixo do antebraço até a manga.
    for i in (0, 1):
        q = lado == i
        u = pontos[q]
        curso = np.clip((u[:, 0] - 288) / 71, 0, 1)
        k = 0.12 * np.sin(np.pi * curso) ** 2
        H = u[:, 1]
        H += k * (
            np.interp(u[:, 0], [285, 318, 362], [-519, -550, -560] if i == 0 else [-496, -531, -550]) - H
        )
        u[:, 1] += 1.4 * np.sin(np.pi * curso) ** 2
        # A extremidade proximal termina no interior da manga mesmo no perfil oposto.
        encaixe = np.clip((A[q] - 0.59) / 0.359, 0, 1)
        encaixe = encaixe * encaixe * (3 - 2 * encaixe)
        P[q] = local(u) + 0.945 * encaixe[:, None] * (local(ombros[i]) - local(u))
    W = np.column_stack((movimento * (1 - lado), movimento * lado))
    with (pasta / "pegada.bin").open("wb") as f:
        for a in (P, N, C, W):
            a.astype("<f4").tofile(f)
        faces.astype("<u4").tofile(f)
    (pasta / "pegada.json").write_text(json.dumps(dict(n=nv, t=nt, ombros=local(ombros).tolist())))


if __name__ == "__main__":
    exportar(Path(sys.argv[1]))
