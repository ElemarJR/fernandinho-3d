"""Reabre a R41 no Blender. Opcionalmente renderiza os oito marcadores."""

import os
import sys
from pathlib import Path

import bpy
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

from calibrar import recortes

arquivo = Path(sys.argv[1]).resolve()
dest = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
bpy.ops.wm.open_mainfile(filepath=str(arquivo))
s = bpy.context.scene
rig = s.objects["Fernandinho"]
assert len(rig.pose.bones) == 54
tracks = rig.animation_data.nla_tracks
assert len(tracks) == 20 and all(t.mute and len(t.strips) for t in tracks)
assert len(s.timeline_markers) == 8
sup = s.objects["Encaixe R40"]
assert sup.parent == rig and sup.parent_type == "BONE" and sup.parent_bone == "mixamorig:Head"
assert s.objects["Face · anéis de expressão"].parent == sup
assert len([o for o in s.objects if o.name.startswith(("Superior ", "Inferior "))]) == 24
assert not [i.name for i in bpy.data.images if i.source == "FILE" and i.users and not i.packed_file]
assert "Nuca · encaixe Fight" in s.objects["Coroa, costeletas e nuca"].data.shape_keys.key_blocks
assert not [o.name for o in s.objects if o.type == "MESH" and o.data.validate()]
s.render.resolution_x = s.render.resolution_y = int(os.getenv("SIZE", s.render.resolution_x))
s.cycles.samples = int(os.getenv("SPP", s.cycles.samples))
pegadas = bpy.data.collections["11 · Pegadas"].objects
assert len(pegadas) == 8
for o in pegadas:
    assert o.modifiers["Articulação"].object == rig
    me = o.data
    a = np.empty((len(me.edges), 2), "i")
    me.edges.foreach_get("vertices", a.ravel())
    g = coo_matrix((np.ones(len(a)), a.T), shape=(len(me.vertices),) * 2)
    assert connected_components(g, directed=False, return_labels=False) == 1, o.name
for j, n in enumerate(recortes):
    s.frame_set(1 + 20 * j)
    assert s.camera.name == n
    assert s.objects["calca"].hide_render == (j >= 4)
    assert (s.objects["Notebook"].scale.length > 0) == (j >= 4)
    assert all(np.isfinite(np.array(b.matrix)).all() for b in rig.pose.bones)
    assert all(np.isfinite(np.array(ob.matrix_world)).all() for ob in s.objects)
    assert abs(sup.matrix_world.determinant()) > 8
    assert sum(not o.hide_render for o in bpy.data.collections["11 · Pegadas"].objects) == (
        2 if j >= 4 else 0
    )
    for ob in bpy.data.collections["10 · Flexão e caimento"].objects:
        assert ob.hide_render == (j < 4)
        assert ob.modifiers["Articulação"].object == rig
    print("OK", s.frame_current, n, flush=True)
    if dest:
        dest.mkdir(exist_ok=True, parents=True)
        s.render.filepath = str(dest / (n + ".png"))
        bpy.ops.render.render(write_still=True)
