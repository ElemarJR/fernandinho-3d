"""Chaves aditivas para o sorriso amplo e as três atitudes do vídeo, editáveis em qualquer ângulo."""

import numpy as np
import escultura
from calibrar import rot, proj
from oficina import sc, ctrl, poses, controles, drive, vistas


def coordenadas(bloco):
    xyz = np.empty((len(bloco.data), 3), "f")
    bloco.data.foreach_get("co", xyz.ravel())
    return xyz


def instalar():
    for nome, rotulo, marcos in [
        ("perfil", "Sorriso amplo", escultura.amplo),
        ("216", "Concentração", escultura.janelas),
        ("315", "Defesa", escultura.defesa),
        ("589", "Impulso", escultura.carregar),
    ]:
        ctrl[rotulo] = 0.0
        ctrl.id_properties_ui(rotulo).update(min=0.0, max=1.0)
        delta = escultura.movimento(vistas[nome][0], marcos)
        for o in sc.objects:
            if o.type != "MESH" or o.name.startswith(("Arrepio ", "Fio elétrico ")):
                continue
            if not o.data.shape_keys:
                o.shape_key_add(name="Base")
            keys = o.data.shape_keys.key_blocks
            base = coordenadas(keys[0])
            pos = base.copy()
            for k, v in zip(controles, poses[nome]):
                if v and k in keys:
                    pos += v * (coordenadas(keys[k]) - base)
            pontos = pos[:, [0, 2, 1]] * [1000, -1000, -1000] + [0, 167, 0]
            desloc = delta(pontos)[:, [0, 2, 1]] * [0.001, -0.001, -0.001]
            x, y, d = pontos.T

            def efeito(a, b, c, u, v):
                return np.exp(-(((a - b) / u) ** 2) - ((y - c) / v) ** 2)

            if nome == "perfil":
                # A extensão do sorriso é simétrica nos dois lados da arcada.
                equiv = pontos.copy()
                equiv[:, 0] = abs(x)
                ajuste = delta(equiv)
                peso = np.clip((d + 62) / 39, 0.0, 1.0) * np.clip((y - 113) / 46, 0.0, 1.0)
                if o.name.startswith(("Coroa", "Têmpora", "0", "Gola")):
                    peso *= 0
                desloc[:, 0] = 0.0
                desloc[:, 1] = -ajuste[:, 2] * 0.001 * peso
                desloc[:, 2] = -ajuste[:, 1] * 0.001 * peso
                sorriso = efeito(d, 144, 255, 37, 21) * np.exp(-((x / 48) ** 4))
                desloc[:, 2] -= 0.00039 * (y - 257) * sorriso
                desloc[:, 1] += 0.006 * efeito(d, 114, 240, 15, 11) - 0.001 * efeito(d, 107, 233, 13, 4)
                desloc[:, 2] += 0.0038 * efeito(d, 128, 169, 40, 26)
                if o.name.startswith("Íris"):
                    cam = vistas[nome][0]
                    # Fechar a largura da íris em perspectiva quando a bochecha sobe.
                    tela = proj(equiv + desloc[:, [0, 2, 1]] * [1000, -1000, -1000], cam)
                    desloc[:, 1] += 0.001 * (
                        1.1 - 0.265 * (tela[:, 0] - 1146) + 0.129 * (tela[:, 1] - 186)
                    )
                    desloc[:, 0] += 0.0017 * np.sign(x)
                    desloc[:, 2] -= 0.0011
                desloc[:, 2] += 0.0046 * efeito(d, 120, 236, 15, 8) - 0.005 * efeito(d, 117, 253, 22, 9)
                desloc[:, 1] += 0.009 * efeito(d, 170, 222, 13, 13) - 0.0052 * efeito(d, 184, 215, 15, 9)
                desloc[:, 0] += (
                    0.007 * np.sign(x) * efeito(abs(x), 24, 222, 10, 12) * np.clip((d - 149) / 13, 0, 1)
                )
                desloc[:, 2] += 0.0028 * efeito(d, 187, 227, 22, 22)
                desloc[:, 1] += 0.003 * efeito(d, 106, 238, 11, 6)
                desloc[:, 1] += 0.0022 * efeito(d, 113, 243, 11, 5)
                desloc[:, 1] -= 0.0027 * efeito(d, 160, 257, 7, 12)
                desloc[:, 2] += 0.0035 * efeito(d, 148, 273, 35, 34)
                desloc[:, 2] += 0.005 * efeito(d, 4, 240, 46, 45)
                desloc[:, 1] += 0.004 * efeito(d, 6, 227, 48, 33)
                if o.name.startswith(("Superior", "Inferior")):
                    desloc[:, 1] -= 0.0009 * sorriso
            elif nome == "315":
                desloc[:, 0] += 0.003 * np.sign(x) * efeito(abs(x), 47, 178, 21, 24)
                desloc[:, 2] -= 0.00041 * (y - 172) * efeito(abs(x), 47, 173, 29, 20) * (d > 94)
                desloc[:, 1] += 0.006 * efeito(d, 168, 325, 29, 20) - 0.006 * efeito(d, 24, 211, 48, 49)
                if o.name in ("Pescoço", "Gola azul"):
                    t = np.clip((y - 262) / 93, 0, 1)
                    desloc[:, 1] = desloc[:, 1] * (1 - t) - 0.008 * t
                    desloc[:, 2] = desloc[:, 2] * (1 - t) - 0.015 * t
            elif nome == "589":
                desloc[:, 1] += 0.006 * efeito(d, 193, 219, 19, 20)
                desloc[:, 2] -= 0.00034 * (y - 222) * efeito(d, 187, 222, 18, 17)
                # Ajustar os dois arcos ao globo. Usar o mesmo campo de deslocamento
                # na pele adjacente evita fissuras ao interpolar o movimento.
                if o.name.startswith(("Face", "Globo", "Pálpebra", "Íris")):
                    cam = vistas[nome][0]
                    m = rot(cam)
                    mov = desloc[:, [0, 2, 1]] * [1000, -1000, -1000]
                    xy = proj(pontos + mov, cam)
                    a = abs(x)
                    alvo = np.stack(
                        [
                            119 + 0.836 * (a - 49) - 0.394 * (y - 170),
                            179 + 0.168 * (a - 49) + 0.928 * (y - 170),
                        ],
                        -1,
                    )
                    w = (
                        np.clip((a - 19) / 10, 0, 1)
                        * np.clip((84 - a) / 13, 0, 1)
                        * np.clip((d - 97) / 25, 0, 1)
                        * np.clip((57 - abs(y - 171)) / 25, 0, 1)
                    )
                    w = w * w * (3.0 - 2.0 * w)
                    if o.name.startswith("Íris"):
                        alvo[:, 0] = 105.8 + 0.428 * (a - 51) - 0.189 * (y - 148)
                        alvo[:, 1] = 164.15 + 0.24 * (a - 51) + 0.633 * (y - 148)
                    dif = (alvo - xy) * 0.81
                    dif[x < 0] = [14.0, 0.0]
                    vetor = dif @ m[:2] / cam[2]
                    if o.name.startswith("Íris"):
                        vetor += m[2] * 2.03
                    desloc += vetor[:, [0, 2, 1]] * [0.001, -0.001, -0.001] * w[:, None]
                if o.name.startswith(("Coroa", "0", "Têmpora")):
                    desloc[:, 2] -= 0.005 * efeito(d, 88, 50, 40, 54)
                if o.name in ("Pescoço", "Gola azul"):
                    t = np.clip((y - 248) / 102, 0, 1)
                    desloc[:, 1] = desloc[:, 1] * (1 - t) - 0.016 * t
                    desloc[:, 2] = desloc[:, 2] * (1 - t) - 0.036 * t
            key = o.shape_key_add(name=rotulo, from_mix=False)
            key.data.foreach_set("co", (base + desloc).astype("f").ravel())
            drive(key, "value", rotulo)
        controles.append(rotulo)
        for n in poses:
            poses[n] = (*poses[n], int(n == nome))
