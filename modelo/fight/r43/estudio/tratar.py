"""Suaviza a amostragem do Cycles na superfície, sem misturar peças."""

import json
import sys
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix

origem = Path(sys.argv[1])
a = np.load(origem)
p = a["p"]
c = a["cor"]
tri = a["tri"]
n = a["n"]
assert np.isfinite(c).all()
partes = []
i = j = 0
for nome, nv, nt in a["partes"]:
    nv, nt = int(nv), int(nt)
    cor = c[i : i + nv]
    faces = tri[j : j + nt] - i
    assert faces.min() >= 0 and faces.max() < nv
    r = faces.ravel()
    s = faces[:, [1, 2, 0]].ravel()
    normais = n[i : i + nv]
    peso = np.clip((np.einsum("ij,ij->i", normais[r], normais[s]) - 0.16) * 1.5, 0.025, 1)
    if nome == "face":
        peso *= np.exp(-np.linalg.norm(cor[r] - cor[s], axis=1) * 6)
    matriz = coo_matrix((peso, (r, s)), shape=(nv, nv)).tocsr()
    matriz = matriz + matriz.T
    soma = np.array(matriz.sum(axis=1))
    passos = (
        1
        if nome == "face"
        else 6
        if nome in ["Tom cervical", "Sarja · movimento", "Pele · palma", "camisa"]
        else 4
    )
    for _ in range(passos):
        cor[:] = (matriz @ cor + cor * 1.8) / (soma + 1.8)
    if nome == "camisa":
        cor *= 1.08
    partes.append(dict(nome=nome, n=nv, t=nt))
    i += nv
    j += nt
cam = a["cam"]
angulo = np.arctan2(cam[0, 2], -cam[1, 2])
escala = float(a["escala"])
centro = cam[:3, 3] - cam[:3, 2] * np.linalg.norm(cam[:2, 3]) / np.linalg.norm(cam[:2, 2])


def gl(v):
    return v[:, [0, 2, 1]] * [1, 1, -1]


alvo = gl(centro.reshape(1, 3))[0]
head = gl(p[: int(a["partes"][0, 1])])
rosto = (head.min(0) + head.max(0)) / 2
info = dict(
    revisao="R43",
    pose=origem.stem,
    escala=escala,
    angulo=float(angulo),
    elevacao=float(np.arcsin(cam[2, 2])),
    alvo=alvo.tolist(),
    rosto=rosto.tolist(),
)
print(info)
origem.with_suffix(".json").write_text(json.dumps(dict(partes=partes, info=info)))
with origem.with_suffix(".bin").open("wb") as f:
    for v in [
        np.array([len(p), len(tri)], "<u4"),
        gl(p).astype("<f"),
        gl(n).astype("<f"),
        c.astype("<f"),
        tri.astype("<u4"),
    ]:
        v.tofile(f)
