"""Monta um estudo de corpo inteiro a partir das cenas preservadas da R34 e da R40."""

import math
import os
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

import ajuste
import anatomia
import caimento
import contornos
import estudio
import gestos
import mangas
import notebook
import nuca
import punhos
import rostos
import solados
import tecido

raiz = Path(__file__).resolve().parent.parent
dest = Path(sys.argv[1]).resolve()
dest.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.open_mainfile(filepath=str(raiz / "r40/fernandinho-r40.blend"))
s = bpy.context.scene
cont = s.objects["Expressões"]
antigas = {}
for f in (1, 21, 41, 61, 81, 101, 121, 141, 161):
    s.frame_set(f)
    antigas[f] = (s.camera.matrix_world.to_3x3().copy(), dict(cont.items()))
cont.animation_data_clear()
s.timeline_markers.clear()
for o in list(s.objects):
    if o.type == "CAMERA" or o.name in ("Gola azul", "Pescoço"):
        bpy.data.objects.remove(o, do_unlink=True)


def grupo(n):
    c = bpy.data.collections.new(n)
    s.collection.children.link(c)
    return c


corpo = grupo("07 · Corpo Fight")
guias = grupo("08 · Estúdio de corpo inteiro")


def criar(n, c=guias, data=None):
    o = bpy.data.objects.new(n, data)
    c.objects.link(o)
    return o


suporte = criar("Encaixe R40", corpo)
suporte.empty_display_size = 0.06
for o in s.objects:
    if o.type == "MESH":
        o.parent = suporte
with bpy.data.libraries.load(str(raiz / "fight/fernandinho.blend"), link=False) as (a, b):
    b.objects = [
        n
        for n in a.objects
        if n.startswith(
            ("Fernandinho", "camisa", "gola", "braco", "calca", "sola", "cadarco", "tenis", "botoes")
        )
    ]
for obj in b.objects:
    corpo.objects.link(obj)
arm = s.objects["Fernandinho"]
arm.animation_data.action = None
for t in arm.animation_data.nla_tracks:
    t.mute = True
for o in corpo.objects:
    if o.type == "MESH":
        for m in o.modifiers:
            if m.type == "ARMATURE":
                m.use_deform_preserve_volume = True
        for m in o.data.materials:
            for node in m.node_tree.nodes:
                if node.type == "BSDF_PRINCIPLED":
                    node.inputs["Roughness"].default_value = 0.77
                    node.inputs["Specular IOR Level"].default_value = 0.18
pb = arm.pose.bones


def osso(n):
    return pb["mixamorig:" + n]


def atualizar():
    bpy.context.view_layer.update()


def girar(n, q):
    o = osso(n)
    m = o.matrix.copy()
    o.matrix = Matrix.Translation(m.translation) @ q.to_matrix().to_4x4() @ m.to_3x3().to_4x4()
    atualizar()


suporte.parent = arm
suporte.parent_type = "BONE"
suporte.parent_bone = "mixamorig:Head"
suporte.rotation_mode = "QUATERNION"


def transicao(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def proporcoes():
    for o in corpo.objects:
        if o.type != "MESH":
            continue
        me = o.data
        p = np.empty((len(me.vertices), 3), "f")
        me.vertices.foreach_get("co", p.ravel())
        x, y, z = p.T
        if o.name in ("gola", "camisa", "botoes", "braco_D", "braco_E"):
            z -= 0.016 * transicao((z - 0.64) / 0.24)
        if o.name == "camisa":
            x *= 1 + 0.07 * transicao((z - 0.62) / 0.16) * transicao((0.901 - z) / 0.11)
            x *= 1 - 0.037 * transicao((0.84 - z) / 0.21)
            z -= 0.014 * transicao((0.73 - z) / 0.14)
            y -= 0.012 * transicao((0.88 - z) / 0.28)
        if o.name == "gola":
            y -= 0.006 * transicao((y - 0.01) / 0.07)
            x *= 0.90
            z -= 0.060
            y *= 1.032
        if o.name.startswith("braco"):
            o.shape_key_add(name="Base")
            grosso = transicao((0.90 - z) / 0.13) * transicao((z - 0.57) / 0.11)
            x += grosso * 0.009 * np.tanh((x - 0.25 * np.sign(x)) * 40)
            y += grosso * 0.009 * np.tanh(y * 36)
            k = transicao((0.87 - z) / 0.28)
            x += np.sign(x) * k * 0.02
            z -= 0.049 * k
            x += np.sign(x) * 0.009 * k
            y -= 0.028 * k
        if o.name == "calca":
            x += 0.012 * np.tanh((abs(x) - 0.111) * 32) * np.sign(x) * transicao((0.57 - z) / 0.11)
            y += 0.012 * np.tanh((y - 0.01) * 30)
            ponta = transicao((0.26 - z) / 0.154)
            z -= 0.026 * ponta
            x += np.sign(x) * 0.006 * ponta
            y -= 0.012 * ponta
            x *= 1 - 0.117 * transicao((z - 0.49) / 0.10)
            y *= 1 - 0.17 * transicao((z - 0.47) / 0.10)
            z -= 0.019 * transicao((0.28 - z) / 0.18)
            x += np.sign(x) * 0.014 * transicao((0.55 - z) / 0.19)
            x += 0.011 * np.tanh((abs(x) - 0.126) * 24) * np.sign(x) * transicao((z - 0.16) / 0.23)
            barra = transicao((0.157 - z) / 0.061)
            x -= 0.11 * (x - 0.15 * np.sign(x)) * barra
            y -= 0.15 * (y - 0.01) * barra
            z += 0.83 * np.maximum(0.114 - z, 0)
        if o.name.startswith(("tenis", "sola", "cadarco")):
            x *= 1.22
            y -= 0.025
        if o.name.startswith("braco"):
            key = o.shape_key_add(name="Extensão em pé", from_mix=False)
            key.data.foreach_set("co", p.ravel())
        else:
            me.vertices.foreach_set("co", p.ravel())
            me.update()


proporcoes()


def manga():
    o = s.objects["camisa"]
    v = np.array([r.co[:] for r in o.data.vertices])
    o.shape_key_add(name="Base")
    repouso = o.shape_key_add(name="Cavas e barra", from_mix=False)
    base = v.copy()
    x, y, z = base.T
    # Remove a prega aguda na parte interna da manga.
    cava = (
        transicao((0.914 - z) / 0.079) * transicao((z - 0.78) / 0.044) * transicao((abs(x) - 0.161) / 0.04)
    )
    z += 0.027 * cava * transicao((0.26 - abs(x)) / 0.068)
    x += np.sign(x) * 0.002 * cava
    # Mantém a bainha junto à cintura e reduz o excesso acima dela.
    saliencia = transicao((abs(x) - 0.139) / 0.058) * np.exp(-(((z - 0.677) / 0.041) ** 2))
    x *= 1 - 0.035 * saliencia
    z += 0.006 * transicao((0.64 - z) / 0.069) * transicao((abs(x) - 0.144) / 0.051)
    # Deixa espaço para o assento sob a barra posterior.
    y += 0.011 * transicao((y - 0.001) / 0.079) * transicao((0.735 - z) / 0.133)
    repouso.data.foreach_set("co", base.astype("f").ravel())
    for fr in (1, 80, 81, 141):
        repouso.value = float(fr <= 80)
        repouso.keyframe_insert(data_path="value", frame=fr)
    k = o.shape_key_add(name="Mangas · flexão", from_mix=False)
    w = np.zeros(len(v))
    for p in o.data.vertices:
        w[p.index] = sum(
            g.weight for g in p.groups if o.vertex_groups[g.group].name.endswith(("LeftArm", "RightArm"))
        )
    # A manga do corpo se recolhe embaixo da manga flexionada.
    u = transicao((np.abs(v[:, 0]) - 0.172) / 0.064) * transicao((v[:, 2] - 0.74) / 0.09)
    v[:, 2] += u * 0.078 * transicao((1.03 - v[:, 2]) / 0.142)
    v[:, 1] *= 1 - u * 0.38
    v[:, 0] *= 1 - u * 0.11
    v[:, 0] *= 1 - 0.042 * w
    k.data.foreach_set("co", v.astype("f").ravel())
    for i, val in enumerate([0, 0, 0, 0, 1, 0.86, 0.95, 0.86]):
        k.value = val
        k.keyframe_insert(data_path="value", frame=1 + 20 * i)


manga()


def pescoco():
    nv, nu = 25, 80
    pts = []
    faces = []
    for j, t in enumerate(np.linspace(0, 1, nv)):
        r = 0.104 + 0.012 * (2 * t - 1) ** 2
        for k in range(nu):
            a = math.tau * k / nu
            pts.append((r * math.cos(a), -0.009 + 1.054 * r * math.sin(a), 1.048 + 0.35 * t))
            if j:
                i = (j - 1) * nu + k
                h = (j - 1) * nu + (k + 1) % nu
                faces.append((i, h, h + nu, i + nu))
    me = bpy.data.meshes.new("Transição cervical")
    me.from_pydata(pts, [], faces)
    me.update()
    for f in me.polygons:
        f.use_smooth = True
    pes = criar("Pescoço Fight", corpo, me)
    m = bpy.data.materials.new("Tom cervical")
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs[0].default_value = (0.68, 0.265, 0.114, 1)
    bs.inputs["Roughness"].default_value = 0.82
    ao = m.node_tree.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Color"].default_value = (0.63, 0.226, 0.102, 1)
    ao.inputs["Distance"].default_value = 0.14
    ao.samples = 8
    m.node_tree.links.new(ao.outputs[0], bs.inputs[0])
    me.materials.append(m)
    for n, centro in [("Spine2", 0), ("Neck", 0.36), ("Head", 1)]:
        g = pes.vertex_groups.new(name="mixamorig:" + n)
        for j, t in enumerate(np.linspace(0, 1, nv)):
            w = np.interp(t, [0, 0.36, 1], [int(centro == a) for a in (0, 0.36, 1)])
            g.add(list(range(j * nu, (j + 1) * nu)), float(w), "REPLACE")
    pes.parent = arm
    mod = pes.modifiers.new("Coluna cervical", "ARMATURE")
    mod.object = arm
    mod.use_deform_preserve_volume = True


pescoco()


def base():
    for o in pb:
        o.rotation_mode = "QUATERNION"
        o.matrix_basis = Matrix.Identity(4)
    atualizar()
    for side, k in [("Left", 1), ("Right", -1)]:
        girar(side + "Arm", Quaternion((0, 1, 0), -0.178 * k))
        girar(side + "ForeArm", Quaternion((0, 1, 0), -0.044 * k))


def orientacao(az, el=0):
    return Euler((math.pi / 2 - el, 0, az), "XYZ").to_matrix()


vistas = [("Frente", 21, 0), ("Tres", 41, 0.53), ("Perfil", 61, 1.562), ("Costas", 21, math.pi)]
laptop = notebook.criar_notebook(grupo("09 · Notebook articulado"), criar)
vistas.extend(
    [("Janelas", 121, 0.14), ("Defender", 141, 1.31), ("Carregar", 161, 1.41), ("Apoio", 41, 0.53)]
)


def fotografar(i, n, frame, az):
    s.frame_set(i)
    base()
    for br in ("braco_D", "braco_E"):
        k = s.objects[br].data.shape_keys.key_blocks[1]
        k.value = float(n not in gestos.fichas)
        k.keyframe_insert(data_path="value", frame=i)
    ref, controles = antigas[frame]
    if n in ("Frente", "Costas"):
        controles["Sorriso"] = 0.83
    for k, v in controles.items():
        cont[k] = v
        cont.keyframe_insert(data_path='["' + k + '"]', frame=i)
    cont.update_tag()
    rot = orientacao(az)
    orient = orientacao(0 if n == "Costas" else az) @ ref.transposed()
    centro = Vector((0, 0.022, 1.501))
    if n in ("Frente", "Costas"):
        orient = Matrix.Rotation(-0.085, 3, "X") @ orient
        centro.z = 1.505
    escala = (2.30, 2.29, 2.32)
    if n == "Perfil":
        orient = orientacao(1.48) @ ref.transposed()
        centro = Vector((0, 0.057, 1.475))
    if n == "Tres":
        centro = Vector((0, 0.025, 1.483))
    if n == "Costas":
        escala = (2.4, 2.29, 2.32)
    alvo = Vector((0, 0, 0.949))
    altura = 1.98
    ponto = None
    if n in gestos.fichas:
        rot = orientacao(az, gestos.fichas[n][2])
        alvo, altura, centro, escala, ponto = gestos.aplicar(n, arm, rot, atualizar)
        orient = rot @ ref.transposed()
        if n == "Apoio":
            orient = orientacao(0.53, 0.035) @ ref.transposed()
    notebook.colocar(laptop, n, rot, ponto, i)
    cam = criar(n, data=bpy.data.cameras.new(n))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = altura
    cam.matrix_world = rot.to_4x4()
    cam.location = alvo + rot @ Vector((0, 0, 5))
    cam.data.clip_end = 20
    s.timeline_markers.new(n, frame=i).camera = cam
    s.camera = cam
    atualizar()
    suporte.matrix_world = Matrix.LocRotScale(centro, orient.to_quaternion(), escala)
    for p in ["location", "rotation_quaternion", "scale"]:
        suporte.keyframe_insert(data_path=p, frame=i)
    for o in pb:
        o.rotation_mode = "QUATERNION"
        for p in ["location", "rotation_quaternion", "scale"]:
            o.keyframe_insert(data_path=p, frame=i)
    atualizar()
    print(n, "centro", suporte.matrix_world.translation[:], flush=True)


for j, item in enumerate(vistas):
    fotografar(1 + 20 * j, *item)
ajuste.instalar(s, corpo, criar, guias)
ajuste.instalar(s, corpo, criar, guias, suporte)
solados.instalar(s, grupo("12 · Tênis"), criar)
nuca.aplicar(s)
rostos.instalar(s, suporte)
estudio.montar(s, criar, guias)
for nome in ("camisa", "braco_D", "braco_E"):
    ob = s.objects[nome]
    uniao = ob.modifiers.new("Solda das costuras", "WELD")
    uniao.merge_threshold = 0.00005
    uniao.show_viewport = uniao.show_render = False
    ob = s.objects[nome]
    suav = ob.modifiers.new("Tecido e pele", "SMOOTH")
    suav.factor = 0.58
    for i in range(8):
        suav.iterations = 6 if i >= 4 else 4
        suav.keyframe_insert(data_path="iterations", frame=1 + 20 * i)
s.frame_start = 1
s.frame_end = 1 + 20 * (len(vistas) - 1)
s.frame_set(1)
s.render.resolution_x = s.render.resolution_y = int(os.getenv("SIZE", "550"))
s.cycles.use_denoising = True
s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.96, 0.94, 0.93, 1)
for obj in corpo.objects:
    if obj.type != "MESH" or obj.name.startswith("Apoio palmar"):
        continue
    for mat in obj.data.materials:
        tree = mat.node_tree
        node = next(nd for nd in tree.nodes if nd.type == "BSDF_PRINCIPLED")
        if node.inputs[0].links:
            tex = node.inputs[0].links[0].from_socket
            tree.links.new(tex, node.inputs["Emission Color"])
            node.inputs["Emission Strength"].default_value = (
                0.04
                if obj.name.startswith("braco")
                else (0.016 if obj.name in ("gola", "camisa") else 0.088)
            )

tecido.pintar(s, corpo)
for o in corpo.objects:
    if "Solda das costuras" in o.modifiers:
        mod = o.modifiers["Solda das costuras"]
        mod.show_viewport = mod.show_render = True
anatomia.instalar(s, suporte, criar, guias)
anatomia.mangas(s)


def ajustar_cintura(o, vezes=5, miolo=0.651, largura=0.117):
    faixa = o.vertex_groups.new(name="Caimento na cintura")
    z = np.asarray([v.co.z for v in o.data.vertices])
    pesos = np.rint(16 * np.exp(-(((z - miolo) / largura) ** 4)))
    for peso in np.unique(pesos):
        if peso > 0:
            faixa.add(np.flatnonzero(pesos == peso).tolist(), float(peso / 16), "REPLACE")
    suav = o.modifiers.new("Caimento da cintura", "SMOOTH")
    suav.vertex_group = faixa.name
    suav.factor = 0.64
    suav.iterations = vezes
    for fr in (1, 80, 81, 141):
        suav.show_viewport = suav.show_render = fr < 81
        for nome_prop in ("show_viewport", "show_render"):
            suav.keyframe_insert(data_path=nome_prop, frame=fr)


ajustar_cintura(s.objects["camisa"])
nuca.base_cranio(s, suporte, corpo, criar)
contornos.instalar(s, arm, criar, grupo("10 · Flexão e caimento"))
caimento.instalar(s, arm, criar, guias)
caimento.quadril(s, arm, criar, corpo)
grupo("11 · Pegadas")
punhos.unir(s, arm, criar)
mangas.instalar(s, arm, criar, grupo("13 · Mangas"))
s.cycles.samples = int(os.getenv("SPP", "6"))
s.render.threads_mode = "FIXED"
s.render.threads = 9
if "salvar" in sys.argv:
    texto = bpy.data.texts.get("Como explorar a cabeça") or bpy.data.texts.new("Fernandinho · R43")
    texto.clear()
    texto.name = "Fernandinho · R43"
    texto.write("""FERNANDINHO  /  ESTUDO DE CORPO INTEIRO  /  R43
Use os marcadores e F12 para ver o resultado no Cycles.
1 Frente      21 Três quartos     41 Perfil      61 Costas
81 Janelas    101 Defender        121 Carregar   141 Transporte

A cabeça segue mixamorig:Head por meio de Encaixe R40.
As chaves de Expressões controlam o rosto. O cabelo inclui uma chave de encaixe.
As malhas corretivas das ações usam o rig e chaves de forma.
A calça Sarja é compartilhada nas quatro vistas em pé. Há uma malha por ação.
O par Repouso atende as quatro vistas em pé. Cada ação tem um par de braços.
Os grupos Ponta identificam as cinco polpas para edição. Os punhos seguem
o esqueleto. Em repouso, edite Abertura da mão e Flexão das falanges.
As quatro ações têm pegadas fixas.
Os tênis compartilham a geometria e seguem os ossos dos pés.
Os 20 clipes da R34 permanecem silenciados no NLA.
Confira os oito quadros marcados. A interpolação entre poses ainda requer trabalho.
""")
    for tela in bpy.data.screens:
        for area in tela.areas:
            if area.type == "VIEW_3D":
                esp = area.spaces.active
                esp.overlay.show_overlays = False
                esp.region_3d.view_perspective = "CAMERA"
                esp.region_3d.view_camera_zoom = 5
                esp.region_3d.view_camera_offset = (0, 0)
                esp.clip_start = 0.001
    s.render.filepath = "//render-r43/"
    s.frame_set(1)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest / "fernandinho-r43.blend"), compress=True)
for j, (n, *_) in enumerate(vistas):
    if len(sys.argv) > 2 and n not in sys.argv and "tudo" not in sys.argv:
        continue
    s.frame_set(1 + 20 * j)
    s.render.filepath = str(dest / (n + ".png"))
    bpy.ops.render.render(write_still=True)
