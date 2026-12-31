"""Vincula a malha iluminada ao esqueleto da arena. Executar após mapear.py."""

import json
import sys
from pathlib import Path

import numpy as np

from simetria import simetria

origem, saida = map(Path, sys.argv[1:])
saida.mkdir(exist_ok=True)
(saida / "fibra.jpg").write_bytes(Path("fibra.jpg").read_bytes())
dados = json.loads((origem / "malhas.json").read_text())
ossos = dados["ossos"]
marcas = json.loads(Path("marcas.json").read_text())
pesos = np.load("pesos.npz")
A = pesos["mats"]
b = Path("Livre.bin").open("rb")
nv, nt = np.fromfile(b, "<u4", 2)
pos, normais, cores = np.fromfile(b, "<f4", int(nv) * 9).reshape(3, -1, 3)
tri = np.fromfile(b, "<u4").reshape(-1, 3)


def ler(nome):
    with Path(nome + ".bin").open("rb") as fp:
        assert tuple(np.fromfile(fp, "<u4", 2)) == (nv, nt)
        return np.fromfile(fp, "<f4", int(nv) * 9).reshape(3, -1, 3)


expressoes = {k: ler(n) for k, n in [("susto", "Susto"), ("neutro", "Repouso"), ("choque", "Choque")]}
simetria(expressoes["choque"], marcas)
simetria(expressoes["susto"], marcas)
frontal = np.load("Frontal.npz")["p"][:, [0, 2, 1]] * [1, 1, -1]
uv = np.fromfile("fios.uv", "<f4").reshape(-1, 2)
blocos = {}
with (origem / "malhas.bin").open("rb") as f:
    for p in dados["partes"]:
        v = p["n"]
        n = len(p["alvos"])
        xyz, nor, rgb = np.fromfile(f, "<f4", 9 * v).reshape(3, v, 3)
        w = np.fromfile(f, "<f4", 4 * v).reshape(v, 4)
        delta = np.fromfile(f, "<f4", 9 * n * v).reshape(n, 3, v, 3)
        ind = np.fromfile(f, "<u2", 4 * v).reshape(v, 4)
        f.seek(p["tri"] * 12, 1)
        blocos[p["obj"]] = (p, xyz, nor, rgb, w, ind, delta)
partes = []
f = (saida / "malhas.bin").open("wb")


def saida_malha(g):
    nome = g["nome"]
    i = g["i"]
    j = g["j"]
    v = g["n"]
    t = g["t"]
    P = pos[i : i + v]
    N = normais[i : i + v]
    C = cores[i : i + v]
    T = tri[j : j + t] - i
    assert T.max() < v, nome
    delta = []
    if g["grupo"] == "face":
        if nome not in blocos:
            return
        p, _, _, _, w, ind, morfos = blocos[nome]
        assert p["n"] == v, nome
        mat = A[ossos.index("mixamorig:Head")]
        X = (P - mat[:3, 3]) @ np.linalg.inv(mat[:3, :3]).T
        Y = N @ mat[:3, :3]
        Y /= np.maximum(np.linalg.norm(Y, axis=1, keepdims=True), 1e-8)
        for canal, (d, dn, dc) in zip(p["alvos"], morfos):
            chave = "choque" if canal == "arrepio" else canal
            if canal == "piscar":
                # Só a região orbital recebe as pálpebras fechadas.
                if not nome.startswith(("Face", "Globo", "Íris", "Pálpebra", "Sobrancelha")):
                    delta.extend((P * 0, P * 0, P * 0))
                    continue
                chave = "choque"
            if chave in expressoes:
                V, L, K = expressoes[chave][:, i : i + v]
                alvo = V + (P - frontal[i : i + v])
                if canal == "piscar":
                    x, h, z = frontal[i : i + v].T
                    a = (
                        np.clip((0.135 - abs(h - 1.449)) / 0.069, 0, 1)
                        * np.clip((0.225 - abs(x)) / 0.050, 0, 1)
                        * np.clip((z - 0.14) / 0.07, 0, 1)
                    )
                    a = (a * a * (3 - 2 * a))[:, None]
                    if nome.startswith("Sobrancelha"):
                        a[:] = 1
                    alvo = P + a * (V - [0, 0.006, 0.039] - P)
                    L = N + a * (L - N)
                    K = C + a * (K - C)
                if canal == "arrepio":
                    K = np.minimum(K, K[:, 0:1] * [1, 0.64, 0.42])
                    K = K * 0.87 + C * 0.13
                    if nome.startswith("Arrepio"):
                        K *= 1.38
                        alvo[:, 1] += 0.084 * np.clip((1.43 - alvo[:, 1]) / 0.20, 0, 1)
                    if nome.startswith("Coroa"):
                        alvo = P + 0.42 * (alvo - P)
                    if not nome.startswith("Arrepio"):
                        K = C
                if canal in ("susto", "neutro", "choque"):
                    if p["mesh"] == "cabelo":
                        delta.extend((P * 0, P * 0, P * 0))
                        continue
                    x, h, z = frontal[i : i + v].T

                    def smooth(a):
                        t = np.clip(a, 0, 1)
                        return t * t * (3 - 2 * t)

                    k = (
                        smooth((z - 0.035) / 0.145)
                        * smooth((1.73 - h) / 0.18)
                        * smooth((0.295 - abs(x)) / 0.075)
                    )[:, None]
                    if not nome.startswith("Face"):
                        k = np.ones_like(k)
                    if canal == "choque":
                        alvo = V.copy()
                        alvo[:, 2] -= 0.040 + 0.055 * smooth((1.22 - alvo[:, 1]) / 0.23)
                        alvo[:, 1] += 0.074 * smooth((1.28 - alvo[:, 1]) / 0.38)
                        if nome.startswith("Face"):
                            k *= smooth((0.215 - abs(x)) / 0.079)[:, None]
                        alvo[:, 2] -= 0.022 * np.exp(-(((alvo[:, 1] - 1.36) / 0.058) ** 2))
                        alvo[:, 1] += 0.027 * smooth((1.18 - alvo[:, 1]) / 0.15)
                        k *= 0.93
                    if canal == "susto":
                        alvo = V.copy()
                        alvo[:, 2] -= 0.031
                        k *= 0.82
                        if nome.startswith("Sobrancelha"):
                            alvo[:, 1] += 0.011
                            alvo[:, 2] += 0.009
                        if nome.startswith("Face"):
                            alvo[:, 1] += 0.009 * np.exp(-(((h - 1.53) / 0.042) ** 2))
                        if nome.startswith(("Globo", "Íris", "Pálpebra")):
                            k[:] = 1
                        if nome.startswith("Cavidade"):
                            alvo[:, 0] *= 0.91
                            alvo[:, 2] -= 0.004
                        if nome.startswith("Inferior"):
                            alvo[:, 2] -= 0.020
                            alvo[:, 1] += 0.006
                        if nome.startswith("Íris"):
                            alvo[:, 0] += 0.009 * np.sign(x)
                            alvo[:, 2] += 0.004
                        alvo[:, 1] += 0.061 * smooth((1.29 - h) / 0.20)
                    alvo = P + k * (alvo - P)
                    if canal == "susto" and nome.startswith(("Cavidade", "Superior", "Inferior")):
                        limite = 0.078
                        canto = smooth((abs(alvo[:, 0]) - limite) / 0.034)
                        alvo[:, 2] -= 0.021 * canto
                        alvo[:, 0] *= 1 - 0.079 * canto
                    K = C + k * (K - C)
                    L = N + k * (L - N)
                d = (alvo - P) @ np.linalg.inv(mat[:3, :3]).T
                y = L @ mat[:3, :3]
                y /= np.maximum(np.linalg.norm(y, axis=1, keepdims=True), 1e-8)
                delta.extend((d, y - Y, K - C))
                continue
            # Evita que ajustes de silhueta exclusivos de uma câmera deformem o giro.
            fator = {"perfil": 0.06, "defesa": 0.57, "janelas": 0.57}[canal]
            delta.extend((d * fator, dn * fator, np.clip(C + dc * fator, 0, 1) - C))
        limite = int(p["limite"] * (3.6 if p["mesh"] == "cabeca" else 2.0))
        if nome.startswith(("01", "02", "03", "04", "Coroa")):
            limite = int(limite * 1.6)
        if nome.startswith("Arrepio"):
            limite = 390
        p = {**p, "limite": min(t, limite), "tri": t}
    else:
        if nome == "Base occipital":
            mesh = "pescoco"
            limite = 400
        else:
            p = blocos[nome][0]
            mesh = p["mesh"]
            limite = p["limite"] * 2
        if nome.startswith("Tênis") or nome == "Base occipital":
            osso = (
                "Head"
                if nome == "Base occipital"
                else ("LeftFoot" if nome.endswith("E") else "RightFoot")
            )
            w = np.zeros((v, 4), "f")
            w[:, 0] = 1
            ind = np.zeros((v, 4), "<u2")
            ind[:, 0] = ossos.index("mixamorig:" + osso)
        elif nome.startswith("Flexão"):
            w, ind = blocos[nome][4:6]
        else:
            peso = pesos[nome]
            if nome.startswith("Sarja"):
                # A barra interna segue o calcanhar quando a sola deixa o chão.
                fole = np.clip((0.232 - blocos[nome][1][:, 1]) / 0.08, 0, 1)
                fole = fole * fole * (3 - 2 * fole)
                for lado in ("Left", "Right"):
                    perna = ossos.index("mixamorig:" + lado + "Leg")
                    pe = ossos.index("mixamorig:" + lado + "Foot")
                    parte = peso[:, perna] * fole
                    peso[:, perna] -= parte
                    peso[:, pe] += parte
            ind = np.argsort(-peso, axis=1)[:, :4]
            w = np.take_along_axis(peso, ind, axis=1)
            w /= w.sum(1, keepdims=True)
        matrizes = np.einsum("ijkm,ij->ikm", A[ind], w)
        inv = np.linalg.inv(matrizes)
        X = np.einsum("ijk,ik->ij", inv[:, :3, :3], P) + inv[:, :3, 3]
        Y = np.einsum("ikj,ik->ij", matrizes[:, :3, :3], N)
        Y /= np.maximum(1e-8, np.linalg.norm(Y, axis=1, keepdims=True))
        if nome.startswith("Flexão"):
            X = blocos[nome][1]
            C = C * [0.89, 0.95, 1.04] + [0.02, 0.007, 0.004]
        if nome.startswith("Tênis"):
            X = blocos[nome][1]
            C = 0.52 * C + 0.48 * blocos[nome][3]
        if nome.startswith("Sarja"):
            X = blocos[nome][1].copy()
            # A barra de sarja não pode passar do salto quando a perna inclina.
            X[:, 1] = np.maximum(X[:, 1], 0.117)
            C = np.maximum(C, [0.28, 0.16, 0.087])
        p = dict(mesh=mesh, obj=nome, n=v, tri=t, alvos=[], limite=min(limite, t))
        print(nome, X.min(0).round(2), X.max(0).round(2))
    if p["mesh"] == "cabelo":
        p["uv"] = True
    partes.append(p)
    for canal in (X, Y, C, w, *delta):
        np.asarray(canal, "<f4").tofile(f)
    ind.astype("<u2").tofile(f)
    T.astype("<u4").tofile(f)
    if p.get("uv"):
        uv[i : i + v].tofile(f)


for g in marcas:
    saida_malha(g)
f.close()
(saida / "malhas.json").write_text(json.dumps({**dados, "partes": partes, "luz": "Cycles"}))
