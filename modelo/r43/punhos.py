"""Une as pegadas aos braços e recupera os pesos da articulação."""

import bpy
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

import maos
from contornos import curvas
from falanges import detalhe
from gestos import fichas


def unir(s, arm, criar):
    grupo = bpy.data.collections["11 · Pegadas"]
    mat = maos.material()
    for nome in ("braco_D", "braco_E"):
        antigo = s.objects[nome]
        for prop in ("hide_render", "hide_viewport"):
            for k in (1, 80, 81, 141):
                setattr(antigo, prop, True)
                antigo.keyframe_insert(data_path=prop, frame=k)
    for j, n in enumerate(["Repouso", *fichas]):
        fr = 1 if j == 0 else 61 + j * 20
        s.frame_set(fr)
        for i, lado in enumerate(("Left", "Right")):
            v, faces, linha, pontas, cor = esculpir(s, arm, n, lado, i)
            me = bpy.data.meshes.new("Flexão · " + n + " · " + lado)
            me.from_pydata(v.tolist(), [], faces.tolist())
            me.update()
            obj = criar(me.name, grupo, me)
            obj.parent = arm
            for poly in me.polygons:
                poly.use_smooth = True
            me.materials.append(mat)
            attr = me.color_attributes.new("Tom da mão", "BYTE_COLOR", "POINT")
            attr.data.foreach_set("color", cor.astype("f").ravel())
            # Seleção local de cada falange distal para inspeção e escultura.
            for k, nome in enumerate(("Polegar", "Indicador", "Médio", "Anelar", "Mínimo")):
                ids = np.flatnonzero(pontas == k)
                assert len(ids) > 10, (n, lado, nome, len(ids))
                obj.vertex_groups.new(name="Ponta · " + nome).add(ids.tolist(), 1.0, "REPLACE")
            v = np.empty((len(me.vertices), 3), "f")
            me.vertices.foreach_get("co", v.ravel())
            u = cKDTree(linha).query(v)[1] / 68
            w = np.clip((u - 0.39) / 0.26, 0, 1)
            h = np.clip((u - 0.84) / 0.16, 0, 1)
            weights = np.stack((1 - w, w - h, h), axis=1)
            mats = []
            for index, sufixo in enumerate(["Arm", "ForeArm", "Hand"]):
                nome = "mixamorig:" + lado + sufixo
                b = arm.pose.bones[nome]
                mats.append(np.array(b.matrix @ b.bone.matrix_local.inverted()))
                grp = obj.vertex_groups.new(name=nome)
                for a in np.unique(weights[:, index]):
                    if a > 0:
                        grp.add(np.flatnonzero(weights[:, index] == a).tolist(), float(a), "REPLACE")
            inv = np.linalg.inv(np.einsum("ij,jkl->ikl", weights, np.array(mats)))
            pos = np.einsum("ijk,ik->ij", inv[:, :3, :3], v) + inv[:, :3, 3]
            me.vertices.foreach_set("co", pos.astype("f").ravel())
            me.update()
            if n == "Repouso":
                # Corrige a abertura do cotovelo no marcador em três quartos.
                s.frame_set(21)
                rot = np.array(arm.matrix_world.inverted() @ s.camera.matrix_world)[:3, :3]
                delta = np.array([5.41, -0.42, 0]) if lado == "Left" else np.array([2.24, 3.4, 0])
                desvio = np.clip((u - 0.22) / 0.72, 0, 1)
                alvo = pos + (rot @ delta) * desvio[:, None] * s.camera.data.ortho_scale / 390
                obj.shape_key_add(name="Base")
                chave = obj.shape_key_add(name="Abertura da mão", from_mix=False)
                chave.data.foreach_set("co", alvo.astype("f").ravel())
                for quadro in (1, 21, 41):
                    chave.value = float(quadro == 21)
                    chave.keyframe_insert(data_path="value", frame=quadro)
                s.frame_set(fr)
            mod = obj.modifiers.new("Articulação", "ARMATURE")
            mod.object = arm
            mod = obj.modifiers.new("Transição do pulso", "SMOOTH")
            mod.factor = 0.65
            mod.iterations = 3
            for k in (1, 80, 81, 100, 101, 120, 121, 140, 141):
                obj.hide_render = obj.hide_viewport = not (k < 81 if j == 0 else fr <= k < fr + 20)
                for prop in ("hide_render", "hide_viewport"):
                    obj.keyframe_insert(data_path=prop, frame=k)
    s.frame_set(1)


def esculpir(s, arm, n, lado, i):
    """Gera uma única superfície do braço até as polpas e desconta o volume do computador."""
    if n == "Repouso":
        cx = cy = 195
        px = 390 / s.camera.data.ortho_scale
        lado_braco = np.asarray(
            [
                (239, 200, -6, 5),
                (242, 206, -7, 9.25),
                (246.7, 217, -10, 13.25),
                (252.8, 230, -10.3, 13.7),
                (258.7, 244, -8, 12.65),
                (264.8, 257, -4, 9.8),
            ],
            float,
        )
        if i:
            lado_braco[:, 0] = 390 - lado_braco[:, 0]
    else:
        (cx, cy), px, *_ = fichas[n]
        lado_braco = np.asarray(curvas[n][2 + i], float)
    palma, polegar, dedos = maos.forma(n, lado)
    lado_braco[-1, :] = palma[0]
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(lado_braco[:, :3], axis=0), axis=1))]
    linha = PchipInterpolator(d, lado_braco, axis=0)(np.linspace(0, d[-1], 69))
    caminhos = [linha[::4].tolist() + [linha[-1].tolist()], palma, polegar, *dedos]
    todos = np.vstack(caminhos)
    passo = 0.99
    origem = (todos[:, :3] - todos[:, 3:]).min(0) - 7
    tam = np.ceil(((todos[:, :3] + todos[:, 3:]).max(0) + 7 - origem) / passo).astype(int)
    campo = np.full(tam, 30.0, "f")
    falanges = []
    for j, linha0 in enumerate(caminhos):
        guia = np.asarray(linha0)
        baixo = np.maximum(
            0, np.floor(((guia[:, :3] - guia[:, 3:]).min(0) - origem - 6) / passo).astype(int)
        )
        alto = np.minimum(
            tam, np.ceil(((guia[:, :3] + guia[:, 3:]).max(0) - origem + 6) / passo).astype(int)
        )
        fatia = tuple(slice(a, b) for a, b in zip(baixo, alto))
        local = np.full(alto - baixo, 30.0, "f")
        for a, b in zip(guia, guia[1:]):
            ab = np.array([a, b])
            inicio = np.maximum(
                0, np.floor(((ab[:, :3] - ab[:, 3:]).min(0) - origem - 5) / passo).astype(int) - baixo
            )
            h = np.minimum(
                alto - baixo,
                np.ceil(((ab[:, :3] + ab[:, 3:]).max(0) - origem + 5) / passo).astype(int) - baixo,
            )
            sel = tuple(slice(v, w) for v, w in zip(inicio, h))
            g = [
                q.astype("f") * passo + origem[k] + baixo[k] * passo - a[k]
                for k, q in enumerate(np.ogrid[sel])
            ]
            delta = b[:3] - a[:3]
            t = np.clip(sum(u * v for u, v in zip(g, delta)) / max(delta @ delta, 0.001), 0, 1)
            r = a[3] + t * (b[3] - a[3])
            val = np.sqrt(sum((u - v * t) ** 2 for u, v in zip(g, delta))) - r
            np.minimum(local[sel], val, out=local[sel])
        if j >= 3:
            # A polpa é arredondada em cada ponta. As falanges vizinhas só se
            # fundem na região da palma, com uma pequena prega na raiz.
            local = gaussian_filter(local, 0.56)
            falanges.append((baixo, alto, local))
            continue
        k = [0.1, 7.5, 3.5][j]
        q = campo[fatia]
        q[:] = np.minimum(local, q) - np.maximum(k - np.abs(local - q), 0) ** 2 / (4 * k)
    campo = gaussian_filter(campo, 1.05)
    lo = np.min([x[0] for x in falanges], axis=0)
    hi = np.max([x[1] for x in falanges], axis=0)
    sel = tuple(slice(a, b) for a, b in zip(lo, hi))
    dedos = np.full((4, *(hi - lo)), 25.0, "f")
    for j, (baixo, alto, local) in enumerate(falanges):
        parte = tuple(slice(a, b) for a, b in zip(baixo - lo, alto - lo))
        dedos[j][parte] = local
    a, b = np.partition(dedos, 1, axis=0)[:2]
    # A bissetriz entre os dois dedos mais próximos recebe uma separação
    # estreita, sem cortar a malha da palma.
    # Uma fenda mais estreita que a amostragem forma pontes intermitentes.
    # Filtra a bissetriz antes de limitar a profundidade na raiz.
    sulco = 1.13 - (b - a) * 0.74
    juntas = np.maximum(a, np.minimum(sulco, a + 4.2))
    q = campo[sel]
    k = 3.8
    q[:] = np.minimum(q, juntas) - np.maximum(k - np.abs(q - juntas), 0) ** 2 / (4 * k)
    campo = gaussian_filter(campo, 0.50)
    # Distância assinada no referencial local do notebook.
    cam = s.camera.matrix_world
    if n != "Repouso":
        pos = np.argwhere(campo < 3)
        m = np.array(s.objects["Notebook"].matrix_world.inverted() @ cam)
        local = (pos * passo + origem - [cx, cy, 0]) * [1, -1, 1] / px - [0, 0, 5]
        pts = local @ m[:3, :3].T + m[:3, 3]
        topo = 0.015 if n == "Carregar" else 0.046
        diff = abs(pts - [0, 0, (topo - 0.026) / 2]) - [0.389, 0.254, (topo + 0.026) / 2]
        dist = (np.maximum(diff, 0) ** 2).sum(1) ** 0.5 + np.minimum(diff.max(1), 0)
        lim = -dist * px * s.objects["Notebook"].scale.x
        idx = tuple(pos.T)
        a = campo[idx]
        campo[idx] = np.maximum(a, lim - 0.12) + np.maximum(1.7 - np.abs(a - lim), 0) ** 2 / 6.8
    v, f, _, _ = marching_cubes(campo, 0, gradient_direction="descent", allow_degenerate=False)
    t = np.array(arm.matrix_world.inverted() @ cam)

    def converter(p):
        return ((p - [cx, cy, 0]) * [1, -1, 1] / px - [0, 0, 5]) @ t[:3, :3].T + t[:3, 3]

    # Descarta pequenas bolhas internas da discretização, nunca falanges.
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components

    ix = np.r_[f[:, 0], f[:, 1]]
    iy = np.r_[f[:, 1], f[:, 2]]
    count, labels = connected_components(
        coo_matrix((np.ones(len(ix)), (ix, iy)), shape=(len(v),) * 2), directed=False
    )
    if count > 1:
        mask = labels == np.argmax(np.bincount(labels))
        assert (~mask).sum() < 60, (n, lado, np.bincount(labels))
        v = v[mask]
        f = (mask.cumsum() - 1)[f[mask[f[:, 0]]]]
    # Superfície fechada e sem túneis entre falanges. Cada triângulo
    # compartilha três arestas, portanto V-E+F = V-F/2.
    assert len(v) - len(f) // 2 == 2, (n, lado, "ponte entre dedos")
    # Arredonda lateralmente os dedos depois de extrair a superfície.
    # O deslocamento é inferior à metade da célula de amostragem.
    from scipy.ndimage import map_coordinates

    pos = v * passo + origem
    centrais = np.vstack([serie[1:] for serie in caminhos[3:]])[:, :3]
    indices = np.flatnonzero(cKDTree(centrais).query(pos)[0] < 8)
    normais = np.stack([map_coordinates(t, v[indices].T, order=1) for t in np.gradient(campo)], axis=1)
    normais /= np.maximum(1e-6, np.linalg.norm(normais, axis=1, keepdims=True))
    livre = np.ones(len(pos))
    peso = {"Repouso": 0.5, "Janelas": 0.19, "Apoio": 0.42}.get(n, 0.35)
    if n != "Repouso":
        pts = ((pos[indices] - [cx, cy, 0]) * [1, -1, 1] / px - [0, 0, 5]) @ m[:3, :3].T + m[:3, 3]
        distancia = (abs(pts - [0, 0, (topo - 0.026) / 2]) - [0.389, 0.254, (topo + 0.026) / 2]).max(1)
        livre[:] = 0
        livre[indices] = np.clip(distancia * px * 0.4, 0, 1)
        normais *= livre[indices, None]
    if n == "Apoio" and lado == "Left":
        peso = 0.24
    pos[indices] += peso * normais
    if n == "Repouso":
        # Afina a eminência hipotenar e orienta as pontas para a palma.
        x, y, z = pos.T
        lateral = np.exp(-(((y - 270) / 10.5) ** 2)) * np.clip((-z - 6) / 8, 0, 1)
        z += 3.3 * lateral
        x -= (1 if lado == "Left" else -1) * 1.3 * lateral
        z += np.clip((y - 277) / 16, 0, 1) * 1.3
    pontas = np.array([c[-1] for c in caminhos[2:]])
    dist = np.linalg.norm(pos[:, None] - pontas[None, :, :3], axis=2) / pontas[None, :, 3]
    proxima = dist.argmin(1)
    proxima[dist.min(1) > 1.23] = -1
    # Em dedos dobrados uma esfera pode tocar também o dedo vizinho.
    # Mantém somente a ilha ligada à própria polpa.
    a, b = f.ravel(), f[:, [1, 2, 0]].ravel()
    g = coo_matrix((np.ones(len(a)), (a, b)), shape=(len(v),) * 2).tocsr()
    for indice in range(5):
        ids = np.flatnonzero(proxima == indice)
        count, labels = connected_components(g[ids][:, ids], directed=False)
        if count > 1:
            proxima[ids[labels != np.argmax(np.bincount(labels))]] = -1
    # Transição de cor na polpa e leito ungueal do polegar em repouso.
    cor = np.tile([0.913, 0.342, 0.163, 1.0], (len(pos), 1))
    # A luz da pele varia entre o dorso, as juntas e a ponta dos dedos.
    dobras = np.vstack([c[1:-1] for c in caminhos[2:]])
    d, k = cKDTree(dobras[:, :3]).query(pos)
    juntas = np.exp(-(((d / dobras[k, 3]) / 1.27) ** 4))
    cor[:, :3] -= juntas[:, None] * [0.086, 0.055, 0.018]
    if n == "Repouso":
        altura = pos[:, 1]
        tom = 0.08 * np.exp(-(((altura - 229) / 8) ** 2)) + 0.08 * np.exp(-(((altura - 259) / 5) ** 2))
        cor[:, :3] *= 1 - tom[:, None]
    calor = np.exp(-((dist.min(1) / 1.82) ** 4))
    cor[:, :3] -= calor[:, None] * [0.014, 0.048, 0.019]
    detalhe(n, lado, pos, caminhos, cor, livre)
    if n == "Repouso":
        # Flexão contínua da mão relaxada, com oposição do polegar.
        # O quinto metacarpo forma uma rampa até a borda do mínimo.
        x, y, z = pos.T
        sinal = 1 if lado == "Left" else -1
        u = (x - 195) * sinal
        w = np.clip((y - 243) / 29, 0, 1)
        w = w * w * (3 - 2 * w)
        polegar = w * np.clip((72 - u) / 6, 0, 1) * np.clip((z - 6) / 5, 0, 1)
        eminencia = np.exp(-(((y - 275) / 6.2) ** 2)) * np.clip((-z - 6) / 8, 0, 1)
        ponta = np.clip((y - 283) / 16, 0, 1)
        z += w * 1.45 + 0.92 * ponta**2 + 2.51 * polegar + 1.16 * eminencia
        lado_minimo = np.clip((-z - 2) / 8, 0, 1)
        z += lado_minimo * (
            2.23 * np.exp(-(((y - 282) / 4.65) ** 2)) - 2.35 * np.exp(-(((y - 270) / 6.2) ** 2))
        )
        # Aproxima suavemente as polpas mantendo a fenda da malha.
        d = pos - pontas[proxima, :3]
        contato = np.clip((y - 280) / 6, 0, 1) * np.clip((13 - z) / 3, 0, 1)
        z += 0.39 * contato * np.tanh(d[:, 2] * 1.3) * (proxima >= 1)
        z -= 0.18 * contato
        z -= 1.05 * ponta
        # O polegar se afasta do indicador. As falanges se alargam junto às articulações.
        x -= sinal * (2.48 * polegar + 0.76 * w * np.clip((u - 70) / 7, 0, 1))
        z += 0.47 * polegar
        z += 0.153 * contato * np.tanh(d[:, 2]) * np.clip((y - 281) / 6, 0, 1) * (proxima >= 1)
        u -= 68
        x += sinal * 1.25 * w * np.exp(-(((u - 12) / 4) ** 2))
        # Pequena borda de queratina em torno da unha do polegar.
        borda = ((u + 2.89) / 2.42) ** 2 + ((y - 280.6) / 2.39) ** 2
        cor[:, :3] += polegar[:, None] * np.exp(-(borda**2))[:, None] * [0.063, 0.095, 0.069]
        x += sinal * (1.62 * polegar - 1.21 * eminencia - 2.15 * ponta**2)
        y += 0.64 * w - 1.51 * polegar + 0.93 * ponta * np.clip((-z + 1) / 8, 0, 1)
        cor[:, :3] *= 1 - np.clip((y - 266) / 32, 0, 1)[:, None] * np.array([0.282, 0.34, 0.31])
        cor[:, :3] *= 1 - 0.085 * np.exp(-(((y - 280) / 4.1) ** 2))[:, None]
    return converter(pos), f, converter(linha[:, :3]), proxima, cor
