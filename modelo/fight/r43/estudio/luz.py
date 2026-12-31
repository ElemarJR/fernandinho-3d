"""Luz das mechas nas vistas ortográficas da R43. Mantém os outros objetos nas reflexões e nas sombras."""

import sys
import bpy
from pathlib import Path

bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
s = bpy.context.scene
s.render.resolution_x = s.render.resolution_y = 1408
s.render.resolution_percentage = 100
s.render.film_transparent = True
s.cycles.samples = 16
s.render.image_settings.file_format = "PNG"
s.render.image_settings.color_mode = "RGBA"
s.render.image_settings.color_depth = "8"
for o in s.objects:
    if o.type == "MESH" and not any(
        mat and mat.name.startswith("Castanho · fibra") for mat in o.data.materials
    ):
        o.visible_camera = False
for frame, nome in [(41, "Perfil"), (61, "Costas"), (1, "Frontal")]:
    s.frame_set(frame)
    cam = s.camera
    cam.data.ortho_scale = 0.94
    cam.location.z = 1.51
    s.render.filepath = str(Path("Luz" + nome + ".png").resolve())
    bpy.ops.render.render(write_still=True)
