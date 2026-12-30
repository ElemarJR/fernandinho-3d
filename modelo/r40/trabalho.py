"""Gera o arquivo de trabalho nativo ou renderiza uma seleção de vistas."""

import sys

import bpy
import numpy as np

import penteado  # noqa: F401
import rosto  # noqa: F401
from oficina import DEST, FICHA, cameras, controles, ctrl, poses, render, sc

import acao
import refino
import mechas
import anatomia

acao.instalar()
refino.instalar()
mechas.instalar()
anatomia.instalar()
vistas = list(poses)


def salvar():
    # Passo de 0,0153 mm, menor que um décimo de pixel nas vistas de conferência.
    for o in sc.objects:
        if o.type != "MESH":
            continue
        for grupo in [o.data.vertices, *[k.data for k in o.data.shape_keys.key_blocks]]:
            valores = np.empty(3 * len(grupo), "f")
            grupo.foreach_get("co", valores)
            grupo.foreach_set("co", np.rint(valores * 65536) / 65536)
    sc.frame_start = 1
    sc.frame_end = 161
    for i, nome in enumerate(vistas):
        f = 1 + 20 * i
        marker = sc.timeline_markers.new(nome, frame=f)
        marker.camera = cameras[nome]
        for k, v in zip(controles, poses[nome]):
            ctrl[k] = float(v)
            ctrl.keyframe_insert(data_path='["' + k + '"]', frame=f)
    ctrl.update_tag()
    ctrl.select_set(True)
    bpy.context.view_layer.objects.active = ctrl
    sc.frame_set(21)
    sc.camera = cameras["frente"]
    sc.render.resolution_x = sc.render.resolution_y = 1080
    sc.cycles.samples = 24
    sc.render.threads_mode = "AUTO"
    sc.render.filepath = "//renders/fernandinho-"
    ref = bpy.data.images.load(str(FICHA))
    ref.name = "Ficha de expressões · Fight"
    ref.pack()
    ref.use_fake_user = True
    ref.filepath = "//expressoes.png"
    for o in sc.objects:
        if o.type == "MESH":
            o.data.color_attributes.active_color = o.data.color_attributes["Sorriso"]
    for screen in bpy.data.screens:
        for area in screen.areas:
            space = area.spaces.active
            if area.type == "VIEW_3D":
                space.overlay.show_overlays = False
                space.region_3d.view_perspective = "CAMERA"
                space.region_3d.view_distance = 0.6
                space.shading.type = "SOLID"
                space.shading.light = "FLAT"
                space.shading.color_type = "VERTEX"
                space.clip_start = 0.003
            if area.type == "PROPERTIES":
                space.context = "OBJECT"
    txt = bpy.data.texts.new("Como explorar a cabeça")
    txt.write("""Fernandinho Fight · R40
Use F12 para obter as cores e a luz de cada expressão.
A vista sólida exibe as cores do sorriso durante a edição.
1   Repouso
21  Sorriso frontal
41  Sorriso em três quartos
61  Perfil
81  Susto
101 Choque
121 Janelas · vídeo 216
141 Defender · vídeo 315
161 Carregar · vídeo 589
Selecione Expressões e abra Propriedades do objeto > Propriedades personalizadas.
Os dez controles são animados. Olhar alto complementa Susto e permite dosar a abertura da boca de forma independente.
Sorriso lateral complementa Sorriso em três quartos. Sorriso amplo complementa Sorriso no perfil. Concentração e Defesa complementam o Sorriso nos quadros 121 e 141.
Impulso, Alerta e Olhar alto usam valor 1 no quadro 161, junto de Susto em 0,271.
A ficha original está disponível no Editor de imagem.
""")
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(DEST / "fernandinho-r40.blend"), compress=True)


if __name__ == "__main__":
    if sys.argv[2:] == ["salvar"]:
        salvar()
    else:
        render(sys.argv[2:] or vistas)
