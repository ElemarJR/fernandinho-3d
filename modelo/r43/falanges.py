"""Eixos das falanges, volumes das articulações e pigmentação da mão."""

import numpy as np
from scipy.spatial import cKDTree


def unit(x):
    return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-6)


def base(n, lado, k):
    if n == "Repouso":
        return (
            (0.2 if lado == "Left" else -0.2, -0.24, 1) if k == 0 else (1 if lado == "Left" else -1, 0, 0)
        )
    if n == "Janelas":
        return (0, -1, 0.28)
    if n == "Carregar":
        return (0, -1, 0.34) if k == 0 else (0, 1, 0)
    if n == "Defender":
        return (0, 0, 1) if lado == "Left" else (-0.65, -0.69, 0)
    return (0, 0, 1)


def coordenadas(p, guia, cima):
    """Coordenadas locais com o dorso acompanhando a flexão, inclusive atrás da tampa."""
    eixo = guia[:, :3]
    d = np.diff(eixo, axis=0)
    eixo0 = unit(d)
    lateral = unit(np.cross(eixo0[0], cima))
    trans = [lateral]
    for t in eixo0[1:]:
        trans.append(unit(trans[-1] - t * np.dot(trans[-1], t)))
    normal = unit(np.cross(np.stack(trans), eixo0))
    delta = p[:, None, :] - eixo[:-1]
    frac = (delta * d).sum(-1) / (d * d).sum(-1)
    perto = delta - np.clip(frac, 0, 1)[:, :, None] * d
    r = guia[:-1, 3] + np.clip(frac, 0, 1) * np.diff(guia[:, 3])
    dist = np.linalg.norm(perto, axis=2)
    j = dist.argmin(1)
    i = np.arange(len(p))
    vet = perto[i, j]
    raio = r[i, j]
    fim = (p - eixo[-1]) @ eixo0[-1]
    u = (vet * np.asarray(trans)[j]).sum(1)
    altura = (vet * normal[j]).sum(1)
    return dist[i, j] / raio, altura / raio, u / raio, fim / guia[-1, 3], unit(vet), normal[-1], eixo0[-1]


def detalhe(n, lado, pos, caminhos, cor, livre):
    dedos = [np.asarray(g, float) for g in caminhos[2:]]
    ids = np.flatnonzero(cKDTree(np.vstack(dedos)[:, :3]).query(pos)[0] < 10)
    p = pos[ids]
    campos = [coordenadas(p, g, base(n, lado, i)) for i, g in enumerate(dedos)]
    dono = np.argmin([c[0] for c in campos], axis=0)
    for k, guia in enumerate(dedos):
        distancia, dorso, lateral, axial, radial, normal, tangente = campos[k]
        mask = (dono == k) & (distancia < 1.6)
        idx = ids[mask]
        v = p[mask]
        x = dorso[mask]
        teg = np.clip((x - 0.12) * 1.5, 0, 1)
        lado_palma = np.clip((-x - 0.17) * 1.4, 0, 1)
        # A articulação é mais larga no dorso. A prega fica do lado da flexão.
        volume = np.zeros(len(v))
        cor_local = np.zeros((len(v), 3))
        for j in range(1, len(guia) - 1):
            centro = guia[j, :3]
            raio = guia[j, 3]
            t = unit(guia[j + 1, :3] - guia[j - 1, :3])
            z = (v - centro) @ t / raio
            junto = np.exp(-((np.linalg.norm(v - centro, axis=1) / (1.38 * raio)) ** 4))
            curva = z + 0.10 * lateral[mask] ** 2
            relevo = np.exp(-((z / 0.62) ** 2)) * junto
            prega = np.exp(-((curva / 0.17) ** 2)) * junto
            volume += 0.67 * teg * relevo - 0.24 * lado_palma * prega
            cor_local -= prega[:, None] * (0.68 * teg + 0.9 * lado_palma)[:, None] * [0.14, 0.082, 0.042]
            cor_local += relevo[:, None] * teg[:, None] * [0.055, 0.033, 0.019]
        # Recorte curto da unha na falange distal e sombra muito discreta no contorno.
        ponta = guia[-1]
        w = (v - ponta[:3]) / ponta[3]
        xunha = w @ unit(np.cross(tangente, normal))
        yunha = w @ tangente
        zunha = w @ normal
        mascara = np.clip((zunha - 0.48) * 2.8, 0, 1)
        raio = (xunha / 0.565) ** 2 + ((yunha + 0.20) / 0.66) ** 2
        leito = np.exp(-(raio**2)) * mascara
        borda = np.exp(-(((raio - 1.04) / 0.38) ** 2)) * mascara
        volume += 0.09 * leito - 0.095 * borda
        cor_local += leito[:, None] * [0.049, 0.103, 0.081] - borda[:, None] * [0.038, 0.024, 0.015]
        cor[idx, :3] += cor_local
        pos[idx] += (volume * livre[idx])[:, None] * radial[mask]
    if n == "Repouso":
        x, y, z = pos.T
        dorsal = np.clip((abs(x - 195) - 73) / 4, 0, 1)
        centro = np.exp(-(((y - 277) / 5.6) ** 2)) * dorsal
        cor[:, :3] -= centro[:, None] * [0.086, 0.049, 0.023]
    np.clip(cor, 0, 1, out=cor)
