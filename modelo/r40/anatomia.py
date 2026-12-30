"""Pele contínua da R40. Os índices da costura são os mesmos em todas as chaves."""

import bpy
import numpy as np
from scipy.ndimage import gaussian_filter1d
from acao import coordenadas
from oficina import sc, base, skin, drive, S, G, blend, transform
from refino import chaves
from encaixe import partes, ajustar_pele

ALT, LARG = 364, 569
N = ALT * LARG
ANEL = 144
FIM = 54
NOME = "Face · anéis de expressão"
PARTES = partes
nomes = {"neutra": "Repouso", **chaves}
idx = np.arange(N).reshape(ALT, LARG)


def janela(lado):
    # 22 colunas, 50 fileiras. Percorrer a partir de trás da orelha.
    col = 425 if lado == 1 else -9
    i = np.arange(ANEL)
    x = np.interp(i, [0, 25, 47, 97, 119, 144], [11, 11, -11, -11, 11, 11])
    y = np.interp(i, [0, 25, 47, 97, 119, 144], [0, 25, 25, -25, -25, 0])
    return idx[220 + y.astype(int), (col + lado * x.astype(int)) % LARG]


def quad(a, b):
    return np.stack((a, np.roll(a, -1, axis=-1), np.roll(b, -1, axis=-1), b), -1).reshape(-1, 4)


def topologia():
    i, j = np.indices((ALT - 1, LARG))
    valido = ~(
        ((i >= 132) & (i < 157) & (np.abs(j - 207.5) >= 44) & (np.abs(j - 207.5) < 140))
        | ((i >= 251) & (i < 271) & (np.abs(j - 207.5) < 120))
    )
    for c in [425, -9]:
        valido &= ~((i >= 195) & (i < 245) & ((j - c + 11) % LARG < 22))
    faces = [quad(idx[:-1], idx[1:])[valido.ravel(), ::-1]]
    fans = []
    for indice, sinal in enumerate([1, -1]):
        inicio = N + indice * (FIM * ANEL + 1)
        aneis = np.arange(inicio + 1, inicio + 1 + FIM * ANEL).reshape(-1, ANEL)
        aneis = np.vstack([aneis, janela(sinal)])
        f = quad(aneis[:-1], aneis[1:])
        fan = np.stack([np.full(ANEL, inicio), np.roll(aneis[0], -1), aneis[0]], 1)
        # No centro o vértice comum substitui os 145 pontos coincidentes.
        faces.append(f[:, ::sinal])
        fans.append(fan[:, ::sinal])
    # Fechar os dois polos do crânio.
    for j, anel in enumerate([idx[0], idx[-1, ::-1]]):
        fans.append(np.stack([np.full(LARG, N + 2 * (FIM * ANEL + 1) + j), anel, np.roll(anel, -1)], 1))
    return np.vstack(faces), np.vstack(fans)


def cilindro(a, b):
    a = a.reshape(ALT, 417, 3)
    b = b.reshape(ALT, 154, 3)
    p = np.concatenate([a, b[:, 1:-1]], axis=1)
    # Colocar as duas bordas na posição comum, dissipando a diferença pelo crânio.
    for lado, col in [(1, 416), (-1, 0)]:
        dif = a[:, col] - b[:, 0 if lado == 1 else -1]
        for j in range(1, 26):
            p[:, (col + lado * j) % LARG] += dif * S(1 - j / 26)
    return p


def suavizar(p, larg, altura):
    a = gaussian_filter1d(p, larg, axis=1, mode="wrap")
    return gaussian_filter1d(a, altura, axis=0, mode="nearest")


def formar(pecas, cor=False):
    p = cilindro(*pecas[:2])
    i, j = np.indices(p.shape[:2])
    dist = np.minimum(np.abs(j - 416), np.minimum(j, LARG - j))
    costura = S((39 - dist) / 28)
    baixo = S((i - 280) / 56)
    lado = S((i - 153) / 54) * costura
    k = np.maximum(0.92 * lado, baixo * 0.95)
    k = np.maximum(k, 0.7 * S((12 - dist) / 8))
    # Distribuir a curvatura ao longo da face lateral e debaixo do mento.
    if cor:
        p = blend(p, suavizar(p, 9, 7), k * 0.86)
    else:
        p = blend(p, suavizar(p, 7, 5), k)
        p = blend(p, suavizar(p, 15, 5), np.maximum(0.43 * lado, 0.56 * baixo))
        p = blend(p, suavizar(p, 3, 1.5), 0.87 * k)
    extras = []
    for lado, peca in zip((1, -1), pecas[2:]):
        ear = peca.reshape(86, 145, 3)[:, :-1].copy()
        # Encaixar a concha, mantendo livre a borda externa da hélice.
        if not cor:
            ear = suavizar(ear, 1.9, 1.55)
            d = janela(lado)
            borda = p.reshape(-1, 3)[d]
            origem = ear[0].mean(0)
            desloc = origem - borda.mean(0)
            desloc[0] = 0
            desloc = np.clip(desloc * 0.63, -24, 24)
            c = 425 if lado == 1 else -9
            dj = (j - c + 284) % LARG - 284
            p += G(dj / 28, (i - 220) / 74)[..., None] * desloc
            # A parte visível precisa ficar à frente da pele adjacente.
            base_x = np.median(borda[:, 0] * lado)
            eixo = np.arange(86)[:, None] / 42.5
            ear[:, :, 0] += (
                lado
                * 2.0
                * np.logaddexp(0, (base_x + 0.75 - ear[:, :, 0] * lado) / 2.0)
                * S((1.18 - eixo) / 0.47)
            )
        raiz = p.reshape(-1, 3)[janela(lado)]
        if not cor:
            # Curva de transição da concha à bochecha, sem sulco na frente do lóbulo.
            a = np.arange(ANEL)[None, :] * 2 * np.pi / ANEL
            faixa_i = np.arange(len(ear))[:, None]
            ear[:, :, 0] += lado * G((faixa_i - 26) / 9) * (-3 * G((a - 2.5) / 0.75) + 1.5 * np.cos(a))
            ear[:, :, 0] -= lado * G((faixa_i - 17) / 7) * 2.4
            # Dissolver a raiz anterior da orelha no plano da bochecha.
            anterior = S((-np.cos(a) - 0.02) / 0.82) * S((faixa_i - 15) / 22)
            ear[:, :, 0] += 0.76 * anterior * (raiz[None, :, 0] - ear[:, :, 0])
            ear[:, :, 2] += 0.36 * anterior * (raiz[None, :, 2] - ear[:, :, 2])
        ponta = ear[41]
        t = np.arange(1, FIM - 41 + 1)[:, None, None] / (FIM - 40)
        faixa = ponta + (raiz - ponta) * t
        if not cor:
            faixa[:, :, 0] += lado * np.sin(np.pi * t[:, :, 0]) * (0.8 + 1 * np.cos(a))
        extras.extend([ear[0].mean(0, keepdims=True), ear[1:42].reshape(-1, 3), faixa.reshape(-1, 3)])
    return np.vstack([p.reshape(-1, 3), *extras, p[0].mean(0), p[-1].mean(0)])


def pontos(o, n):
    blocos = o.data.shape_keys.key_blocks
    a = coordenadas(blocos[0])

    def delta(k):
        return coordenadas(blocos[k]) - a if k in blocos else 0

    p = a + delta(nomes[n])
    if n in ("tres", "perfil", "216", "315"):
        p += delta("Sorriso")
    if n == "susto":
        p += delta("Olhar alto")
    if n == "589":
        p += delta("Olhar alto") + delta("Alerta") + 0.271 * delta("Susto")
    return p[:, [0, 2, 1]] * [1000, -1000, -1000] + [0, 167, 0]


def cores(o, k):
    a = o.data.color_attributes[k]
    rgb = np.empty((len(a.data), 4), "f")
    a.data.foreach_get("color_srgb", rgb.ravel())
    return rgb[:, :3]


def transicao(faces, ids):
    """Difusão pela vizinhança comum entre a concha e o osso temporal."""
    from scipy.sparse import coo_matrix

    v = faces.ravel()
    w = np.roll(faces, -1, axis=1).ravel()
    a = coo_matrix((np.ones(len(v)), (v, w)), shape=(ids.max() + 1,) * 2).tocsr()
    i, j = np.divmod(ids, LARG)
    dist = np.minimum(abs(j - 425), np.minimum(abs(j + 9), abs(j - LARG + 9)))
    peso = S((54 - dist) / 29) * S((86 - abs(i - 220)) / 42)
    for inicio in [N, N + FIM * ANEL + 1]:
        indice, v = np.divmod(ids - inicio - 1, ANEL)
        parte = (indice >= 0) & (indice < FIM)
        forca = S((indice - 20) / 16) * (0.33 + 0.67 * S((0.65 - np.cos(v * 2 * np.pi / ANEL)) / 1.0))
        peso[parte] = forca[parte]
    peso[ids >= N + 2 * (FIM * ANEL + 1)] = 0
    ativas = ids[peso > 0.001]
    peso = peso[peso > 0.001, None]
    sub = a[ativas, :].tocsr()
    indices = np.unique(np.r_[sub.indices, ativas])
    sub = sub[:, indices].tocsr()
    ix = np.searchsorted(indices, ativas)
    total = np.asarray(sub.sum(axis=1)).clip(1)

    def suavizar(pos, cor=False):
        bloco = pos[indices].copy()
        for _ in range(166 if cor else 305):
            bloco[ix] += (sub @ bloco / total - bloco[ix]) * peso * 0.72
        pos[ativas] = bloco[ix]
        return pos[ids]

    return suavizar


def cartilagem(p, ids):
    """Repor o relevo interno preservando o encaixe e o contorno livre."""
    for indice, lado in enumerate((1, -1)):
        centro = N + indice * (FIM * ANEL + 1)
        sel = (ids >= centro) & (ids <= centro + 41 * ANEL)
        setor = ids[sel] - centro
        raio = np.sin(np.ceil(setor / ANEL) * np.pi / 85)
        angulo = (setor - 1) * 2 * np.pi / ANEL
        x = raio * np.cos(angulo)
        y = raio * np.sin(angulo)
        # Sulco sob a hélice, fossa triangular, antélice e trago.
        relevo = (3.5 * G((raio - 0.795) / 0.102) - 3.5 * G((raio - 0.58) / 0.134)) * S((0.64 - y) / 0.51)
        relevo += 3.15 * G((x - 0.26 + 0.35 * y) / 0.18, (y + 0.03) / 0.44)
        relevo -= 6.4 * G((x + 0.11) / 0.29, (y + 0.01) / 0.32)
        relevo += 3.3 * G((x + 0.43) / 0.148, (y - 0.025) / 0.25)
        relevo += 1.95 * G((x + 0.055) / 0.41, (y - 0.40) / 0.14)
        p[sel, 0] += lado * relevo * S((0.98 - raio) / 0.14)
    return p


def instalar():
    orig = [sc.objects[n] for n in PARTES]
    quads, tris = topologia()
    ids, rev = np.unique(np.r_[quads.ravel(), tris.ravel()], return_inverse=True)
    me = bpy.data.meshes.new("Pele · malha contínua")
    me.vertices.add(len(ids))
    me.loops.add(rev.size)
    me.loops.foreach_set("vertex_index", rev.astype("i").ravel())
    me.polygons.add(len(quads) + len(tris))
    me.polygons.foreach_set(
        "loop_start", np.r_[np.arange(len(quads)) * 4, quads.size + np.arange(len(tris)) * 3].astype("i")
    )
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    unir = transicao(quads, ids)
    pos = {}
    for nome, k in nomes.items():
        p = unir(formar([pontos(o, nome) for o in orig]))
        cor = formar([cores(o, k) for o in orig], True)
        p, cor = ajustar_pele(nome, p, unir(cor, True))
        pos[nome] = transform(cartilagem(p, ids)).astype("f")
        attr = me.color_attributes.new(name=k, type="BYTE_COLOR", domain="POINT")
        rgba = np.ones((len(ids), 4), "f")
        rgba[:, :3] = np.clip(cor, 0, 1)
        attr.data.foreach_set("color_srgb", rgba.ravel())
    neutra = pos["neutra"]
    me.vertices.foreach_set("co", neutra.ravel())
    me.update()
    me.materials.append(skin)
    ob = bpy.data.objects.new("Cabeça", me)
    base.objects.link(ob)
    ob.shape_key_add(name="Base")

    def chave(k, d):
        key = ob.shape_key_add(name=k, from_mix=False)
        key.data.foreach_set("co", (neutra + d).astype("f").ravel())
        drive(key, "value", k)

    altas = S((neutra[:, 2:3] * 1000 + 62) / 33)
    olhar = (pos["susto"] - neutra) * altas
    alerta = (pos["589"] - neutra - olhar) * altas
    chave("Olhar alto", olhar)
    chave("Alerta", alerta)
    for n, k in chaves.items():
        dif = pos[n] - neutra
        if n in ("tres", "perfil", "216", "315"):
            dif -= pos["frente"] - neutra
        if n == "susto":
            dif -= olhar
        if n == "589":
            dif -= olhar + alerta + 0.271 * (pos["susto"] - neutra - olhar)
        chave(k, dif)
    for o in orig:
        old = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.meshes.remove(old)
    ob.name = NOME
    return ob
