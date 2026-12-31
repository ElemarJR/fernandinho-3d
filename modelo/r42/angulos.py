"""Inspeção lateral da pegada. A câmera de verificação é independente dos deformadores."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

from gestos import fichas

arq = Path(sys.argv[1]).resolve()
dest = Path(sys.argv[2]).resolve()
dest.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.open_mainfile(filepath=str(arq))
s = bpy.context.scene
s.render.resolution_x = s.render.resolution_y = 540
s.cycles.samples = 10
for i, (nome, (centro, px, *_)) in enumerate(fichas.items()):
    s.frame_set(81 + 20 * i)
    cam = s.camera
    m = cam.matrix_world.copy()
    x, y, z, tam, az, el = [
        (334, 318, 92, 162, 20, -29),
        (269, 496, 19, 158, -22, -10),
        (752, 510, 16, 198, 17, -21),
        (845, 230, 53, 156, 29, 9),
    ][i]
    ponto = m @ Vector(((x - centro[0]) / px, (centro[1] - y) / px, z / px - 5))
    giro = (
        m.to_3x3() @ Matrix.Rotation(math.radians(az), 3, "Y") @ Matrix.Rotation(math.radians(el), 3, "X")
    )
    cam.matrix_world = giro.to_4x4()
    cam.location = ponto + giro @ Vector((0, 0, 5))
    cam.data.ortho_scale = tam / px
    s.render.filepath = str(dest / ("angulo-" + nome + ".png"))
    bpy.ops.render.render(write_still=True)
