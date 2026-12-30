"""Verifica a conectividade e a orientação das faces na pele da cabeça."""

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


def conferir(me):
    n = len(me.vertices)
    v = np.empty(len(me.loops), dtype="i")
    me.loops.foreach_get("vertex_index", v)
    primeiros = np.empty(len(me.polygons), dtype="i")
    me.polygons.foreach_get("loop_start", primeiros)
    outro = np.roll(v, -1)
    outro[np.roll(primeiros, -1) - 1] = v[primeiros]
    a = coo_matrix((np.ones(len(v), "i"), (v, outro)), shape=(n, n)).tocsr()
    assert a.max() == 1 and not a.diagonal().any(), "Aresta repetida ou orientação inconsistente"
    grau = a + a.T
    assert connected_components(grau, directed=False, return_labels=False) == 1, "Pele desconectada"
    orla = grau == 1
    ids = orla.getnnz(axis=1)
    borda = ids > 0
    assert (ids[borda] == 2).all()
    _, grupo = connected_components(orla[borda][:, borda], directed=False)
    tamanhos = sorted(np.bincount(grupo).tolist())
    assert tamanhos == [242, 242, 520], tamanhos
    assert n - len(me.edges) + len(me.polygons) == -1
    print("Pele conectada. Contornos dos olhos e da boca", tamanhos)


def conferir_deformacoes(me):
    """Todas as expressões devem conservar o mesmo domínio de vértices."""
    chaves = me.shape_keys.key_blocks
    atributos = me.color_attributes
    assert len(chaves) == 11
    assert len(atributos) == 9
    pos = np.empty((len(me.vertices), 3), dtype="f")
    for k in chaves:
        assert len(k.data) == len(pos)
        k.data.foreach_get("co", pos.ravel())
        assert np.isfinite(pos).all(), k.name
    for a in atributos:
        assert a.domain == "POINT" and len(a.data) == len(pos), a.name
    print("Vértices, chaves de forma e camadas de pigmento", len(pos), len(chaves), len(atributos))
