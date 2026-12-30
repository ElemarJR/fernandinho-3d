"""Exporta a variante de alta resolução, com texturas e ações, para edição no Blender."""
from pathlib import Path
import bpy

pasta = Path(__file__).resolve().parent
entrada, = pasta.glob('*_alta.glb')
saida = pasta / (entrada.name.split('_')[0] + '.blend')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.import_scene.gltf(filepath=str(entrada), bone_heuristic='BLENDER')
arm, = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
assert len(arm.data.bones) == 54
assert any(o.type=='MESH' and o.data.shape_keys for o in bpy.context.scene.objects)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(saida), compress=True)
print(saida.name, len(bpy.data.actions), 'ações')
