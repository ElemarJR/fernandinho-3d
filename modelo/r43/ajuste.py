"""Correções volumétricas do corpo, independentes da câmera ativa na cena."""

from pathlib import Path

import bpy
import cv2
import numpy as np
from mathutils import Vector

from calibrar import recortes


def instalar(s, corpo, criar, grupo, cab=None):
    pasta = Path(__file__).parent
    a = np.load(pasta / "corpo.npz")
    b = np.load(pasta / "detalhe.npz")
    t = bpy.data.lattices.new("Volumes do corpo")
    t.points_u = 61
    t.points_v = 75
    t.points_w = 3
    ob = criar("Encaixe craniano" if cab else "Correções de silhueta", grupo, t)
    ob.hide_render = True
    ob.hide_set(True)
    ob.rotation_mode = "QUATERNION"
    ob.shape_key_add(name="Base")
    coords = np.array([v.co_deform[:] for v in t.points])
    ix, iy = coords[:, 0] * 5.6 + 195, 195 - coords[:, 1] * 5.4

    def g(x, y, w, h):
        return np.exp(-(((ix - x) / w) ** 2) - ((iy - y) / h) ** 2)

    for i, n in enumerate(recortes):
        fr = 1 + i * 20
        s.frame_set(fr)
        cam = s.camera
        m = cam.matrix_world.to_3x3()
        ob.location = cam.location - m @ Vector((0, 0, 5))
        ob.rotation_quaternion = m.to_quaternion()
        unit = cam.data.ortho_scale / 390
        ob.scale = (unit * 5.6, unit * 5.4, 1.35)
        for prop in ["location", "rotation_quaternion", "scale"]:
            ob.keyframe_insert(data_path=prop, frame=fr)
        campo = a[n].astype("f")
        mapa = np.stack((ix, iy), 1).astype("f").reshape(-1, 1, 2) / 3
        mov = (
            cv2.remap(
                campo[:, :, :2], mapa, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
            ).reshape(-1, 2)
            / 7
        )
        alvos = coords.copy()
        fator = 0.79 * np.ones(len(coords))
        if n in ("Defender", "Carregar", "Apoio", "Janelas"):
            fator *= 0.34
        if n == "Carregar":
            fator *= 1 - 0.9 * g(264, 342, 54, 57)
        if n == "Janelas":
            fator *= 1 - 0.98 * g(190, 330, 105, 27)
        extra = (
            cv2.remap(
                b[n][:, :, :2].astype("f"), mapa, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
            ).reshape(-1, 2)
            / 7
        )
        if cab:
            fator = np.ones(len(ix)) * 0.84
            mov = extra
            if n == "Costas":
                mov[:, 1] += 3 * g(195, 138, 21, 15)
            if n == "Carregar":
                mov[:, 0] *= 0.45
        else:
            mov = mov * fator[:, None] + 0.86 * extra
            fator[:] = 1.0
            if n in ("Defender", "Carregar"):
                fator *= 1 - 0.85 * g(222, 351, 175, 26)
            if n == "Apoio":
                fator *= 1 - 0.76 * g(195, 338, 85, 31)
            if n == "Defender":
                fator *= 1 - 0.7 * g(139, 129, 46, 41)
        if not cab:
            if n in ("Frente", "Costas", "Perfil", "Tres"):
                fator *= 1 - 0.78 * np.clip((iy - 346) / 27, 0, 1)
            if n == "Apoio":
                mov[:, 0] += 8 * g(159, 300, 26, 46) - 6 * g(217, 305, 26, 46)
        rem = (
            cv2.remap(
                np.load(pasta / "gestual.npz")[n][:, :, :2].astype("f"),
                mapa,
                None,
                cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_REPLICATE,
            ).reshape(-1, 2)
            / 7
        )
        if cab or n in ("Frente", "Tres", "Perfil", "Costas"):
            mov += 0.83 * rem / np.maximum(fator, 0.35)[:, None]
        elif n == "Apoio":
            mov += 0.65 * rem
        if cab:
            if n == "Tres":
                mov[:, 1] += (
                    -2.8 * g(172, 130, 19, 7) + 1.0 * g(169, 141, 19, 7) - 1.1 * g(182, 99, 40, 14)
                )
                mov[:, 0] += (
                    1.2 * g(200, 120, 23, 31) - 2 * g(143, 111, 14, 27) - 1.5 * g(204, 152, 22, 20)
                )
                mov[:, 1] += 6 * g(189, 57, 28, 24) - 1.9 * g(202, 30, 25, 18)
            if n == "Perfil":
                mov[:, 0] += 2 * g(187, 122, 14, 17) - 2 * g(144, 115, 16, 10)
                mov[:, 1] -= 1 * g(224, 149, 26, 12)
        ensaio = (
            cv2.remap(
                np.load(pasta / "linhas.npz")[n][:, :, :2].astype("f"),
                mapa,
                None,
                cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_REPLICATE,
            ).reshape(-1, 2)
            / 7
        )
        if cab:
            mov += 0.89 * ensaio
            if n == "Tres":
                mov[:, 1] += 2 * g(170, 141, 13, 6) - 2 * g(182, 131, 13, 6)
            if n == "Perfil":
                mov[:, 0] -= 3 * g(231, 142, 17, 12)
        else:
            mov += 0.72 * ensaio
        fino = (
            cv2.remap(
                np.load(pasta / "refino.npz")[n][:, :, :2].astype("f"),
                mapa,
                None,
                cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_REPLICATE,
            ).reshape(-1, 2)
            / 7
        )
        mov += 0.7 * fino
        if cab:
            if n == "Tres":
                mov[:, 0] -= 2 * g(196, 123, 12, 10) + 3 * g(155, 152, 18, 16)
                mov[:, 1] += 2 * g(184, 134, 16, 10) - 2 * g(167, 155, 25, 12)
            if n == "Perfil":
                mov *= 1 - 0.75 * g(235, 137, 28, 25)[:, None]
                mov[:, 0] -= 3 * g(222, 146, 14, 12)
            if n == "Costas":
                mov[:, 0] += (ix - 195) * 0.055 * g(195, 104, 98, 20)
        if not cab:
            if n == "Perfil":
                mov[:, 1] += 4 * g(215, 158, 20, 13)
            if n == "Costas":
                mov[:, 1] += -0.4 * g(195, 159, 36, 15)
            if n == "Tres":
                mov[:, 1] += 3 * g(190, 159, 31, 12)
        else:
            if n == "Tres":
                mov[:, 1] -= 3.7 * g(169, 164, 17, 9)
                mov[:, 0] += 1 * g(158, 145, 11, 12)
                mov[:, 1] += 1.65 * g(185, 133, 12, 8) - 2.05 * g(183, 124, 13, 7)
            if n == "Carregar":
                mov[:, 1] += 6 * g(258, 157, 48, 13)
                mov[:, 0] -= 1.8 * g(226, 90, 13, 18)
                mov[:, 0] += 5.5 * g(205, 139, 12, 9)
                mov[:, 1] += 2 * g(208, 132, 12, 10)
            if n == "Costas":
                mov[:, 1] -= 5.2 * g(198, 144, 22, 12)
            if n == "Perfil":
                mov[:, 1] += 2.4 * g(180, 157, 15, 12)
                mov[:, 0] += 2 * g(186, 128, 8, 12)
            if n == "Frente":
                mov[:, 0] += (ix - 195) * 0.10 * g(195, 122, 46, 14)
                mov[:, 1] += (iy - 128) * 0.35 * g(195, 128, 24, 9)
            if n == "Tres":
                mov[:, 1] -= 1.8 * g(166, 166, 16, 10)
                mov[:, 0] += (ix - 172) * 0.15 * g(171, 152, 21, 13)
            if n == "Perfil":
                mov[:, 0] -= 3.5 * g(167, 121, 13, 10)
                mov[:, 1] -= 1.2 * g(163, 125, 10, 8)
        if cab and n == "Carregar":
            from scipy.ndimage import gaussian_filter

            for axis in [0, 1]:
                smooth = gaussian_filter(
                    mov[:, axis].reshape(t.points_w, t.points_v, t.points_u), (0, 1.6, 1.45)
                ).ravel()
                mov[:, axis] += (smooth - mov[:, axis]) * np.clip((252 - ix) / 32, 0, 1)
        if not cab and n in ("Perfil", "Tres", "Costas", "Frente"):
            from scipy.ndimage import gaussian_filter

            peso = np.exp(-(((iy - 264) / 25) ** 4))
            for eixo in range(2):
                regular = gaussian_filter(
                    mov[:, eixo].reshape(t.points_w, t.points_v, t.points_u), (0, 1.6, 2.25)
                ).ravel()
                mov[:, eixo] += 0.94 * peso * (regular - mov[:, eixo])
            if n == "Perfil":
                mov[:, 1] -= 1.3 * g(187, 270, 56, 12)
                mov[:, 1] += 1.37 * g(174, 265, 15, 21)
                mov[:, 0] -= 4.36 * g(226, 266, 22, 31)
                mov[:, 1] -= 2.4 * g(225, 270, 14, 17)
            if n == "Tres":
                mov[:, 0] -= 7.4 * g(237, 264, 17, 19) + 4.28 * g(157, 262, 21, 20)
                mov[:, 1] -= 1.31 * g(234, 266, 12, 21)
        alvos[:, :2] += mov * fator[:, None] / [5.6, -5.4]
        chave = ob.shape_key_add(name=n, from_mix=False)
        chave.data.foreach_set("co", alvos.astype("f").ravel())
        for f in (fr - 20, fr, fr + 20):
            if 1 <= f <= 141:
                chave.value = float(fr == f)
                chave.keyframe_insert(data_path="value", frame=f)
    for obj in cab.children if cab else corpo.objects:
        if obj.type != "MESH" or obj.name.startswith("Apoio palmar"):
            continue
        mod = obj.modifiers.new("Volume por gesto", "LATTICE")
        mod.object = ob
    s.frame_set(1)
