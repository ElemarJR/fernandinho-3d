"""Inspeção da passagem entre as costas e o perfil."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

arq = Path(sys.argv[1]).resolve()
dest = Path(sys.argv[2]).resolve()
dest.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.open_mainfile(filepath=str(arq))
s = bpy.context.scene
s.render.resolution_x = s.render.resolution_y = 540
s.cycles.samples = 10
s.frame_set(61)
cam = s.camera
m = cam.matrix_world.copy()
px = 390 / cam.data.ortho_scale
alvo = m @ Vector((0, -91 / px, -5))
cam.data.ortho_scale = 124 / px
for grau in [0, 30, 60, 90]:
    giro = m.to_3x3() @ Matrix.Rotation(math.radians(-grau), 3, "Y")
    cam.matrix_world = giro.to_4x4()
    cam.location = alvo + giro @ Vector((0, 0, 5))
    s.render.filepath = str(dest / f"giro-{grau}.png")
    bpy.ops.render.render(write_still=True)
