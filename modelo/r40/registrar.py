"""Estima correções locais a partir de renders anteriores. Executar fora do Blender."""

import cv2
import numpy as np
from pathlib import Path
from medir import VISTAS


def blur(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def registrar(base, quadros, destino="correcoes.npz"):
    ficha = cv2.imread(str(Path(__file__).parent.parent / "fight/expressoes.png"))
    tab = {}
    for nome, x, y, w, *_ in [*VISTAS, ("216", 210, 210, 420)]:
        rgba = cv2.resize(
            cv2.imread(str(base / (nome + ".png")), -1), (w, w), interpolation=cv2.INTER_AREA
        ).astype("f")
        op = rgba[:, :, 3:] / 255
        bg = np.array([227, 217, 214], "f")
        a = rgba[:, :, :3] * op + bg * (1 - op)
        if nome == "216":
            k = 464 * 420 / 540 / 198
            b = cv2.warpAffine(
                cv2.imread(str(quadros / "216.png")),
                np.float64([[k, 0, 210 - 489 * k], [0, k, 35 - 43 * k]]),
                (w, w),
                flags=cv2.INTER_CUBIC,
            ).astype("f")
            mask = (b[:, :, 0] > b[:, :, 2] + 9) | (b[:, :, 2] < 27)
            mask[310:, :] = False
            b[mask] = bg
            a[315:] = bg
            b[315:] = bg
        else:
            b = cv2.getRectSubPix(ficha, (w, w), (x - 0.5, y - 0.5)).astype("f")
            if nome == "choque":
                b[:40] = bg
            if nome == "frente":
                b[:6] = bg

        def y8(i):
            return cv2.cvtColor(i.astype("uint8"), cv2.COLOR_BGR2GRAY)

        reg = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        reg.setFinestScale(0)
        reg.setPatchSize(10)
        reg.setPatchStride(3)
        f = reg.calc(y8(a), y8(b), None)
        f = blur(f, 3.0) * 0.8 + blur(f, 7) * 0.2
        f *= np.minimum(1, 12 / (0.001 + np.linalg.norm(f, axis=-1, keepdims=True)))
        uv = np.stack(np.meshgrid(np.arange(w), np.arange(w)), 2).astype("f")
        # É armazenado apenas o deslocamento e a diferença suavizada para os pigmentos.
        ref = cv2.remap(b, uv + f, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        dif = blur((ref - a).clip(-60, 60), 2.0)
        tab[nome] = np.dstack((f * 10, dif[:, :, ::-1]))[::3, ::3].round().astype("int8")
    np.savez_compressed(Path(__file__).with_name(destino), **tab)


if __name__ == "__main__":
    import sys

    registrar(*map(Path, sys.argv[1:]))
