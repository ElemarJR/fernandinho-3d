"""Ajusta a pigmentação das expressões na escala de corpo inteiro."""

import cv2
import numpy as np

from calibrar import raiz
from nuca import faixa, projeção


def instalar(s, cab):
    medidas = np.load(raiz / "luz.npz")
    for f, n, canal in [
        (21, "Tres", "Sorriso lateral"),
        (41, "Perfil", "Sorriso amplo"),
        (1, "Frente", "Sorriso"),
        (81, "Janelas", "Concentração"),
        (101, "Defender", "Defesa"),
        (121, "Carregar", "Impulso"),
    ]:
        s.frame_set(f)
        campo = medidas[n].astype("f")
        for o in cab.children:
            if o.type != "MESH" or canal not in o.data.color_attributes:
                continue
            c = o.data.color_attributes[canal]
            p = projeção(s, o)
            if len(p) != len(c.data):
                continue
            peso = faixa((p[:, 2] + 4) / 29)
            if peso.max() < 0.01:
                continue
            cor = np.empty((len(p), 4), "f")
            c.data.foreach_get("color_srgb", cor.ravel())
            efeito = np.vstack(
                [
                    cv2.remap(
                        campo, chunk.reshape(-1, 1, 2).astype("f") / 2, None, cv2.INTER_LINEAR
                    ).reshape(-1, 3)
                    for chunk in np.array_split(p[:, :2], 1 + len(p) // 30000)
                ]
            )
            qual = o.name
            cor[:, :3] += (
                peso[:, None]
                * efeito
                / 255
                * (0.39 if qual.startswith(("Coroa", "Superior", "Inferior")) else 0.86)
            )
            if qual.startswith(("Superior", "Inferior")):
                # Sombreamento junto às duas bordas de cada dente.
                x = p[:, 0]
                q = (x - x.min()) / max(0.01, x.max() - x.min())
                cor[:, :3] *= (
                    1 - 0.114 * (np.exp(-((q / 0.083) ** 2)) + np.exp(-(((q - 1) / 0.083) ** 2)))
                )[:, None]
            if qual.startswith("Sobrancelha"):
                cor[:, :3] *= 0.88
            if qual.startswith("Íris"):
                cor[:, :3] *= [1.12, 1.19, 1.24]
            if qual.startswith(("Superior", "Inferior")):
                cor[:, :3] += np.array([-0.012, -0.01, -0.006])
            if n in ("Tres", "Perfil"):
                x, y, z = p.T
                pos = 219.0 - 0.19 * (y - 60) if n == "Tres" else 182.0 - 0.04 * (y - 60)
                temp = np.exp(-(((x - pos) / 5.8) ** 2) - ((y - 58) / 17) ** 2) * faixa((z - 4) / 21)
                limite = (
                    np.array([0.89, 0.58, 0.40])
                    if qual.startswith("Face")
                    else np.array([0.68, 0.406, 0.25])
                )
                cor[:, :3] -= np.maximum(0, cor[:, :3] - limite) * temp[:, None]
                if qual.startswith(("Superior", "Inferior")):
                    cor[:, :3] *= 1 - (0.21 if n == "Tres" else 0.36) * faixa(
                        (x[:, None] - (178 if n == "Tres" else 156)) / 14
                    )
            if n == "Carregar" and qual.startswith("Face"):
                x, y, z = p.T
                # Limita o reflexo ciano à luz ambiente, sem alterar dentes ou olhos.
                w = faixa((y - 103) / 15) * faixa((215 - x) / 17)
                rgb = cor[:, :3]
                tom = np.array([0.846, 0.526, 0.372])
                rgb[:] += w[:, None] * (tom - rgb) * 0.76
            if n == "Carregar" and qual == "Íris e pupila · D":
                key = o.shape_key_add(name="Rotação ocular · Carregar", from_mix=False)
                inv = np.linalg.inv(np.array(s.camera.matrix_world.inverted() @ o.matrix_world)[:3, :3])
                shift = np.stack(
                    (1.4 + 0.37 * (p[:, 0] - 230), np.full(len(p), 1.7), np.full(len(p), 2.5)), axis=1
                )
                xyz = (
                    np.array([a.co[:] for a in o.data.vertices])
                    + shift @ inv.T * s.camera.data.ortho_scale / 390
                )
                key.data.foreach_set("co", xyz.astype("f").ravel())
                for fr in (101, 121, 141):
                    key.value = float(fr == 121)
                    key.keyframe_insert(data_path="value", frame=fr)
            if n == "Carregar" and qual.startswith("Íris"):
                cor[:, :3] *= 0.45
            if qual.startswith("Raiz · tres") or qual.startswith("Raiz · perfil"):
                x, y, z = p.T
                fator = np.exp(-(((x - (219 if n == "Tres" else 182)) / 6) ** 2) - ((y - 60) / 16) ** 2)
                cor[:, :3] *= (1 - 0.24 * fator)[:, None]
            if n == "Carregar" and qual.startswith(("Globo ocular", "Íris")):
                x, y, z = p.T
                if qual.startswith("Globo"):
                    borda = faixa((230 - x) / 4) * faixa((y - 75) / 5) * faixa((98 - y) / 6)
                    cor[:, :3] *= (1 - 0.8 * borda)[:, None]
            c.data.foreach_set("color_srgb", cor.ravel())
    s.frame_set(1)
