"""Construção independente da cabeça de estudo no Blender."""

import os
import sys
from pathlib import Path

import bpy
import escultura
import cv2
import numpy as np
from mathutils import Matrix
from numpy import exp
from scipy.interpolate import PchipInterpolator

from calibrar import calibrar, rot

ROOT = Path(__file__).resolve().parent
DEST = Path(sys.argv[1]).resolve()
DEST.mkdir(exist_ok=True, parents=True)
FICHA = ROOT.parent / "fight" / "expressoes.png"
ref = cv2.imread(str(FICHA))[:, :, ::-1].astype(float)


def clip(v):
    return np.clip(v, 0, 1)


def S(v):
    t = clip(v)
    return t * t * (3 - 2 * t)


def mix(a, b, s):
    return a + (b - a) * s


def G(*v):
    return exp(-sum(i * i for i in v))


def P(x, *p):
    return PchipInterpolator(*np.array(p).T)(np.clip(x, p[0][0], p[-1][0]))


def sample(x, y):
    x, y = np.broadcast_arrays(x, y)
    ix = np.clip(x.astype(int), 0, 1534)
    iy = np.clip(y.astype(int), 0, 1022)
    a = (x - ix)[..., None]
    b = (y - iy)[..., None]
    return mix(mix(ref[iy, ix], ref[iy, ix + 1], a), mix(ref[iy + 1, ix], ref[iy + 1, ix + 1], a), b)


def xyz(x, y, d):
    return np.stack(np.broadcast_arrays(x, y, d), axis=-1)


def tint(rgb, k):
    return rgb * np.asarray(k)[..., None]


def blend(a, b, k):
    return mix(a, b, np.asarray(k)[..., None])


def grid(n, m):
    return np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 1, m + 1))


def transform(p):
    return np.stack([p[..., 0], -p[..., 2], 167 - p[..., 1]], axis=-1) * 0.001


def linear(rgb):
    a = np.clip(rgb / 255, 0, 1)
    return np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


cams, _ = calibrar()
neutral = np.array([750.0, 502.0, 1.012, 0.019, 0.011, -0.014])
# posição do centro da janela em pixels da ficha
vistas = {
    "frente": (cams[0], [314, 206]),
    "tres": (cams[1], [755, 193]),
    "perfil": (cams[2], [1246, 187]),
    "neutra": (neutral, [752, 674]),
}
# Refinamento da rotação depois do ajuste da articulação da mandíbula.
choque = np.array([1303.0, 564.0, 0.993, 0.839, -0.244, 0.466])
susto = np.array([319.0, 509.0, 1.04, 0.285, -0.185, 0.015])
vistas.update(susto=(susto, [317, 679]), choque=(choque, [1247, 660]))
# Câmeras de conferência do vídeo. O ponto de partida é a posição da cabeça na ficha.
vistas.update(
    {
        "216": (np.array([219.0, 49.0, 0.986, 0.127, 0.183, -0.074]), [210, 210]),
        "315": (np.array([213.0, 46.0, 0.982, 1.317, -0.054, 0.036]), [210, 210]),
        "589": (np.array([281.0, 63.0, 1.025, 1.413, -0.147, 0.345]), [210, 210]),
    }
)
poses = {
    "neutra": (0, 0, 0, 0),
    "frente": (1, 0, 0, 0),
    "tres": (1, 0, 0, 0),
    "perfil": (1, 0, 0, 0),
    "susto": (0, 1, 0, 1),
    "choque": (0, 0, 1, 0),
    "216": (1, 0, 0, 0),
    "315": (1, 0, 0, 0),
    "589": (0, 0.271, 0, 1),
}
poses = {n: (*v, int(n == "589")) for n, v in poses.items()}
controles = ["Sorriso", "Susto", "Choque", "Olhar alto", "Alerta"]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def group(n):
    g = bpy.data.collections.new(n)
    sc.collection.children.link(g)
    return g


base = group("01 · Escultura")
olhos = group("02 · Olhos e sobrancelhas")
boca = group("03 · Sorriso")
cabelo = group("04 · Penteado")
rig = group("05 · Controles e câmeras")
ctrl = bpy.data.objects.new("Expressões", None)
rig.objects.link(ctrl)
ctrl.empty_display_size = 0.025
ctrl.location = (0.2, 0, 0.04)
for prop in controles:
    ctrl[prop] = 0.0
    ctrl.id_properties_ui(prop).update(min=0.0, max=1.0)


def drive(obj, prop, name="Sorriso"):
    dr = obj.driver_add(prop).driver
    dr.type = "AVERAGE"
    v = dr.variables.new()
    v.type = "SINGLE_PROP"
    v.name = "peso"
    v.targets[0].id = ctrl
    v.targets[0].data_path = '["' + name + '"]'


def material(name, weight=0.21):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tr = mat.node_tree
    tr.nodes.clear()

    def node(k, x, y):
        n = tr.nodes.new("ShaderNode" + k)
        n.location = (x, y)
        return n

    def link(a, b):
        tr.links.new(a, b)

    out = node("OutputMaterial", 770, 0)
    sel = node("MixRGB", -300, 0)
    for i, n in enumerate(["Repouso", "Sorriso"]):
        co = node("VertexColor", -540, 100 - 210 * i)
        co.layer_name = n
        link(co.outputs[0], sel.inputs[i + 1])
    drive(sel.inputs[0], "default_value")
    for j, expres in enumerate(
        ["Susto", "Choque", "Sorriso lateral", "Sorriso amplo", "Defesa", "Impulso", "Concentração"]
    ):
        co = node("VertexColor", -540, -315 - j * 235)
        co.layer_name = expres
        proximo = node("MixRGB", -301 + j * 216, -263 - j * 204)
        link(sel.outputs[0], proximo.inputs[1])
        link(co.outputs[0], proximo.inputs[2])
        drive(
            proximo.inputs[0],
            "default_value",
            "Olhar alto" if expres == "Susto" and name == "Olhos" else expres,
        )
        sel = proximo
    if name == "Esmalte":
        claro = node("MixRGB", 149, -412)
        claro.blend_type = "MULTIPLY"
        claro.inputs[2].default_value = (1.205, 1.196, 1.202, 1.0)
        link(sel.outputs[0], claro.inputs[1])
        drive(claro.inputs[0], "default_value", "Sorriso amplo")
        sel = claro
    dif = node("BsdfDiffuse", 155, 120)
    link(sel.outputs[0], dif.inputs[0])
    em = node("Emission", 0, -110)
    link(sel.outputs[0], em.inputs[0])
    m = node("MixShader", 505, 0)
    m.inputs[0].default_value = weight
    link(em.outputs[0], m.inputs[1])
    link(dif.outputs[0], m.inputs[2])
    link(m.outputs[0], out.inputs[0])
    return mat


skin = material("Pele · cor de estúdio", 0.29)
white = material("Esmalte", 0.24)
hair = material("Castanho · fibra", 0.32)
eyes = material("Olhos", 0.17)
extra = None


def extra_shape(o, pos, cor, nome):
    me = o.data
    if not me.shape_keys:
        o.shape_key_add(name="Base")
    if nome == "Susto" and cabelo not in o.users_collection:
        pos = escultura.espanto(pos, susto)
        if o.name.startswith(("Face", "Sobrancelha", "Pálpebra", "Orelha")):
            c = pos @ rot(susto).T
            xx, yy = np.moveaxis(c[..., :2] * susto[2] + susto[:2], -1, 0)
            pintura = sample(xx, yy)
            r, g, b = np.moveaxis(pintura, -1, 0)
            k = S((r - b - 21) / 22) * S((r - 81) / 41) * S((xx - 197) / 19) * S((844 - yy) / 13)
            k *= S((c[..., 2] - 18) / 53) * S((yy - 590) / 20) * S((402 - xx) / 32) * S((xx - 213) / 21)
            k *= 1 - 0.61 * G((xx - 274) / 55, (yy - 757) / 23)
            cor = blend(cor, pintura, 0.898 * k)
    if nome == "Choque" and cabelo not in o.users_collection and o.name not in ("Pescoço", "Gola azul"):
        pos = escultura.risada(pos, choque)
        # Recuar a pálpebra fechada no lado oculto e posicionar a orelha sob a costeleta.
        m = rot(choque)
        if o.name.startswith(("Pálpebra", "Globo", "Íris")):
            pos = pos + S((-pos[..., 0] - 17) / 12)[..., None] * (m[0] * 4.9 - m[2] * 6)
        if o.name.startswith("Orelha"):
            pos = pos + S((pos[..., 0] - 40) / 16)[..., None] * (m[0] * 10.1 + m[1] * 1.4 + m[2] * 4.3)
        if o.name.startswith(("Face", "Pálpebra", "Íris", "Globo")):
            vis = pos @ m[:2].T * choque[2] + choque[:2]
            recuo = G((vis[..., 0] - 1113) / 7, (vis[..., 1] - 634) / 3.9)
            pos = pos + recuo[..., None] * (m[0] * 4.5 + m[1] * 1.6)
        if o.name.startswith(("Cavidade", "Superior", "Inferior")):
            c = pos @ rot(choque).T
            xx, yy = np.moveaxis(c[..., :2] * choque[2] + choque[:2], -1, 0)
            margem = S((1082 - xx + 0.34 * (713 - yy)) / 13) * S((yy - 677) / 19) * S((753 - yy) / 9)
            cor = blend(cor, np.array([226, 143, 107]), margem * 0.96)
            if o.name.startswith("Cavidade"):
                cor = blend(cor, np.array([211, 116, 108]), 0.84 * G((xx - 1112) / 29, (yy - 746) / 6))
        if o.name.startswith(("Face", "Pálpebra", "Sobrancelha", "Orelha")):
            c = pos @ rot(choque).T
            xx, yy = np.moveaxis(c[..., :2] * choque[2] + choque[:2], -1, 0)
            amostra = sample(xx, yy)
            r, g, b = np.moveaxis(amostra, -1, 0)
            k = S((r - b - 23) / 32) * S((r - 113) / 38) * S((c[..., 2] - 11) / 43)
            k *= S((xx - 1079) / 21) * S((1226 - xx) / 22) * S((796 - yy) / 36)
            k *= 1 - 0.93 * G((xx - 1115) / 45, (yy - 730) / 39)
            if o.name.startswith("Orelha"):
                k = (
                    0.48
                    * S((r - b - 23) / 32)
                    * S((r - 125) / 51)
                    * S((xx - 1220) / 16)
                    * S((797 - yy) / 11)
                )
            cor = blend(cor, amostra, k * 0.883)
            cor = tint(cor, 1 - 0.41 * G((xx - 1108) / 10, (yy - 665 - 0.26 * (xx - 1108)) / 3.3))
            cor = tint(
                cor,
                1
                + 0.055 * G((xx - 1148) / 76, (yy - 635) / 84)
                + 0.04 * G((xx - 1168) / 86, (yy - 743) / 54),
            )
    bloco = o.shape_key_add(name=nome, from_mix=False)
    pontos = transform(pos).astype("f").reshape(-1, 3)
    if nome == "Susto" and (
        o.name.startswith("Face") or o.name.startswith("Calota") or olhos in o.users_collection
    ):
        # Separar pálpebras, íris e testa da mandíbula. A transição acompanha os mesmos vértices.
        base = np.empty_like(pontos)
        me.vertices.foreach_get("co", base.ravel())
        peso = S((base[:, 2:3] * 1000 + 62) / 33)
        alto = o.shape_key_add(name="Olhar alto", from_mix=False)
        alto.data.foreach_set("co", (base + (pontos - base) * peso).astype("f").ravel())
        drive(alto, "value", "Olhar alto")
        pontos = base + (pontos - base) * (1 - peso)
    if nome == "Susto" and (olhos in o.users_collection or o.name.startswith(("Face", "Superior "))):
        # Correção local para a pose Carregar, com os olhos arregalados e a mandíbula quase fechada.
        origem = np.empty_like(pontos)
        me.vertices.foreach_get("co", origem.ravel())
        delta = np.zeros_like(pontos)
        if o.name.startswith("Superior "):
            delta[:, 1] = -0.0065
        else:
            x, y, z = pos.reshape(-1, 3).T
            w = G((np.abs(x) - 46) / 39, (y - 171) / 34) * S((z - 70) / 36)
            delta[:, 2] = -0.001 * (y - 171) * 0.68 * w
            delta[:, 1] = -0.0032 * w
            delta[:, 0] = 0.003 * np.sign(x) * w
            if o.name.startswith("Íris"):
                delta[:, 0] += 0.0148 * np.sign(x)
                delta[:, 1] += 0.00042 * (np.abs(x) - 36) + 0.00042
                delta[:, 2] -= 0.0024
        alerta = o.shape_key_add(name="Alerta", from_mix=False)
        alerta.data.foreach_set("co", (origem + delta).ravel())
        drive(alerta, "value", "Alerta")
    bloco.data.foreach_set("co", pontos.ravel())
    drive(bloco, "value", nome)
    rgba = np.ones((len(me.vertices), 4), "f")
    rgba[:, :3] = linear(np.broadcast_to(cor, pos.shape).reshape(-1, 3))
    me.color_attributes[nome].data.foreach_set("color", rgba.ravel())


def surface(name, g, mat, pairs, reverse=False, mask=None):
    (a, col), (b, c) = pairs
    if extra:
        pos, cor = pairs[int(extra == "Choque")]
        o = bpy.data.objects[name]
        if extra == "Choque":
            pos = pos.copy()
            pos[..., 1] += 37.6 * S((pos[..., 1] - 255) / 78)
        elif extra == "Susto":
            pos = pos.copy()
            pos[..., 1] += 12.3 * S((pos[..., 1] - 265) / 58)
        extra_shape(o, pos, cor, extra)
        return o
    if g in (base, boca, olhos) and not name.startswith("Orelha"):
        b = escultura.sorriso(b)
    rows, cols = a.shape[:2]
    k = np.arange(rows * cols).reshape(rows, cols)[:-1, :-1]
    if mask is not None:
        k = k[mask]
    k = k.ravel()
    f = np.stack([k, k + 1, k + cols + 1, k + cols], axis=1)
    if reverse:
        f = f[:, ::-1]
    me = bpy.data.meshes.new(name)
    me.vertices.add(a.size // 3)
    me.vertices.foreach_set("co", transform(a).astype("f").ravel())
    me.loops.add(f.size)
    me.loops.foreach_set("vertex_index", f.astype("i").ravel())
    me.polygons.add(len(k))
    me.polygons.foreach_set("loop_start", np.arange(len(k), dtype="i") * 4)
    me.polygons.foreach_set("use_smooth", np.ones(len(k), bool))
    me.update()
    o = bpy.data.objects.new(name, me)
    g.objects.link(o)
    me.materials.append(mat)
    for nm, cor in [("Repouso", col), ("Sorriso", c), ("Susto", col), ("Choque", c)]:
        attr = me.color_attributes.new(name=nm, type="BYTE_COLOR", domain="POINT")
        rgba = np.ones((len(me.vertices), 4), "f")
        rgba[:, :3] = linear(np.broadcast_to(cor, a.shape).reshape(-1, 3))
        attr.data.foreach_set("color", rgba.ravel())
    if np.max(np.abs(b - a)) > 0.00001:
        o.shape_key_add(name="Base")
        key = o.shape_key_add(name="Sorriso")
        key.data.foreach_set("co", transform(b).astype("f").ravel())
        drive(key, "value")
    return o


def fixed(name, g, mat, p, c, rev=False):
    return surface(name, g, mat, [(p, c)] * 2, rev)


def camera(name, cam, centro):
    r = rot(cam)
    # Eixos locais da câmera em X, Y, profundidade e depois em coordenadas Blender.
    basis = np.array([[1, 0, 0], [0, 0, -1], [0, -1, 0.0]])
    orient = basis @ r.T @ np.diag([1, -1, 1])
    co = transform(r.T @ np.array([*((centro - cam[:2]) / cam[2]), 900.0]))
    data = bpy.data.cameras.new(name)
    o = bpy.data.objects.new(name, data)
    rig.objects.link(o)
    o.matrix_world = Matrix(orient.tolist()).to_4x4()
    o.location = co
    data.type = "ORTHO"
    data.ortho_scale = (0.492 if name == "choque" else 0.42) / cam[2]
    data.clip_start = 0.01
    data.display_size = 0.08
    return o


cameras = {name: camera(name, *info) for name, info in vistas.items()}
sc.world = bpy.data.worlds.new("Luz difusa")
sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.76, 0.76, 0.76, 1.0)
sun = bpy.data.lights.new("Luz de recorte", "SUN")
sun.energy = 1.26
sun.angle = 1.1
luz = bpy.data.objects.new(sun.name, sun)
rig.objects.link(luz)
luz.rotation_euler = (0.84, -0.37, -0.32)
sc.render.engine = "CYCLES"
sc.cycles.samples = int(os.getenv("SPP", "3"))
sc.cycles.max_bounces = 0
sc.cycles.use_denoising = False
sc.render.film_transparent = True
sc.view_settings.view_transform = "Standard"
sc.render.resolution_percentage = 100
sc.render.resolution_x = sc.render.resolution_y = int(os.getenv("SIZE", "540"))
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.threads_mode = "FIXED"
sc.render.threads = 7
bpy.context.preferences.filepaths.save_version = 0


def render(nomes):
    for nome in nomes:
        sc.camera = cameras[nome]
        for key, v in zip(controles, poses.get(nome, poses["frente"])):
            ctrl[key] = float(v)
        ctrl.update_tag()
        bpy.context.view_layer.update()
        sc.render.filepath = str(DEST / (nome + ".png"))
        bpy.ops.render.render(write_still=True)
