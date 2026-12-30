from continuidade import conferir, conferir_deformacoes
import os
import sys
from pathlib import Path

import bpy

p = Path(sys.argv[1]).resolve()
bpy.ops.wm.open_mainfile(filepath=str(p / "fernandinho-r40.blend"))
sc = bpy.context.scene
ctrl = sc.objects["Expressões"]
print(len(sc.objects), sum(len(o.data.polygons) for o in sc.objects if o.type == "MESH"))
conferir(sc.objects["Face · anéis de expressão"].data)
conferir_deformacoes(sc.objects["Face · anéis de expressão"].data)
assert len(sc.timeline_markers) == 9
assert len([o for o in sc.objects if o.name.startswith("Fio elétrico ")]) == 120
extras = {
    "Sorriso lateral": "tres",
    "Sorriso amplo": "perfil",
    "Concentração": "216",
    "Defesa": "315",
    "Impulso": "589",
}
assert set(ctrl.keys()) == {"Sorriso", "Susto", "Choque", "Olhar alto", "Alerta", *extras}
assert sc.objects.get("Coroa, costeletas e nuca")
assert sc.objects.get("01 · Onda da franja")
assert len([o for o in sc.objects if o.name.startswith("Arrepio ")]) == 54
assert len([o for o in sc.objects if o.name.startswith(("Superior ", "Inferior "))]) == 24
assert bpy.data.images["Ficha de expressões · Fight"].packed_file
assert not [o.name for o in sc.objects if o.type == "MESH" and o.data.validate(verbose=True)]
sc.render.resolution_x = sc.render.resolution_y = int(os.getenv("SIZE", "540"))
sc.cycles.samples = int(os.getenv("SPP", "5"))
sc.render.threads_mode = "FIXED"
sc.render.threads = 9
for i, n in enumerate(["neutra", "frente", "tres", "perfil", "susto", "choque", "216", "315", "589"]):
    sc.frame_set(1 + i * 20)
    shape = sc.objects["Face · anéis de expressão"].data.shape_keys
    print(sc.frame_current, n, sc.camera.name, [(k.name, k.value) for k in shape.key_blocks])
    assert n == sc.camera.name
    assert shape.key_blocks["Alerta"].value == float(n == "589")
    for k in ["Sorriso", "Susto", "Choque", "Olhar alto"]:
        target = (
            0.271
            if k == "Susto" and n == "589"
            else float(
                k.lower() == n
                or k == "Sorriso"
                and i in (1, 2, 3, 6, 7)
                or k == "Olhar alto"
                and n in ["susto", "589"]
            )
        )
        assert abs(shape.key_blocks[k].value - target) < 1e-5
    for k, pose in extras.items():
        assert shape.key_blocks[k].value == float(n == pose)
    for o in sc.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for key in o.data.shape_keys.key_blocks[1:]:
                assert abs(key.value - ctrl[key.name]) < 1e-5, (n, o.name, key.name)
    if len(sys.argv) > 2:
        sc.render.filepath = str(p / (n + ".png"))
        bpy.ops.render.render(write_still=True)
