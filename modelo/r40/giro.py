"""Conferência da pele com a mesma câmera orbitando o sorriso nas duas versões."""

import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix
from calibrar import rot


def fotografar(arquivo, pasta):
    pasta.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(arquivo.resolve()))
    sc = bpy.context.scene
    sc.frame_set(21)
    sc.render.resolution_x = sc.render.resolution_y = 460
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 8
    sc.cycles.samples = 6
    cam = sc.camera
    cam.data.ortho_scale = 0.395
    for a in (-96, -66, -35, 0, 35, 66, 96):
        m = rot([0, 0, 1, np.deg2rad(a), 0, 0])
        # Os eixos da oficina e do Blender diferem em orientação e unidade.
        e = np.array([[1, 0, 0], [0, 0, -1], [0, -1, 0]])
        mat = e @ m.T @ np.diag([1, -1, 1])
        cam.matrix_world = Matrix(mat.tolist()).to_4x4()
        cam.location = mat[:, 2] * 1.1 + np.array([0, -0.015, -0.008])
        sc.render.filepath = str((pasta / f"{a}.png").resolve())
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    fotografar(*map(Path, sys.argv[1:]))
