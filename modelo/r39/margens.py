"""Mede a frontal e a íris no Blender sem mudar o arquivo de trabalho."""

import sys
from pathlib import Path
import bpy
import cv2
import numpy as np

pasta = Path(sys.argv[1]).resolve()
bpy.ops.wm.open_mainfile(filepath=str(pasta / "fernandinho-r39.blend"))
sc = bpy.context.scene
for nome in ("Pescoço", "Gola azul"):
    sc.objects[nome].hide_render = True
sc.frame_set(21)
sc.render.resolution_x = sc.render.resolution_y = 840
sc.cycles.samples = 2
sc.render.filepath = str(pasta / "frontal-isolada.png")
bpy.ops.render.render(write_still=True)
a = cv2.imread(sc.render.filepath, cv2.IMREAD_UNCHANGED)
mask = cv2.resize(a, (420, 420), interpolation=cv2.INTER_AREA)[20:-20, 20:-20, 3] > 127
y, x = np.where(mask)
margens = np.array([x.min(), 379 - x.max(), y.min(), 379 - y.max()])
print("Margens em pixels (esquerda, direita, topo, base)", margens)
assert (abs(margens - [51, 52, 2, 4]) <= 2).all()
deps = bpy.context.evaluated_depsgraph_get()
cam = sc.camera.matrix_world.inverted()
for lado in ("E", "D"):
    obj = sc.objects["Íris e pupila · " + lado].evaluated_get(deps)
    mat = cam @ obj.matrix_world
    xy = np.array([(mat @ v.co)[:2] for v in obj.data.vertices]) * 420 / sc.camera.data.ortho_scale
    diametro = np.ptp(xy, axis=0)
    print("Íris", lado, "em pixels", diametro)
    assert (abs(diametro - 22.5) < 0.35).all()
