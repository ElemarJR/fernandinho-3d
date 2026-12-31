"""Marcos corporais das quatro ações. As posições estão em unidades da prancha de 1170, com profundidade positiva para o observador."""

from mathutils import Matrix, Vector

# centro do recorte, escala, elevação, topo do pescoço, quadril, direção do tronco e posição da cabeça
fichas = {
    "Janelas": ((335, 191), 230, 0.135, (348, 179, 7), (365, 225, -79), 0.875, (343, 115, 56), 2.29),
    "Defender": ((349, 575), 186, 0.025, (385, 553, 0), (346, 648, -12), -0.429, (402, 475, 0), 2.30),
    "Carregar": ((827, 570), 184, 0.055, (872, 543, -1), (832, 632, 0), -0.387, (899, 474, 8), 2.25),
    "Apoio": ((833, 185), 187, 0.035, (823, 155, 0), (822, 246, -3), 0.015, (823, 81, 0), 2.24),
}
# lado esquerdo do personagem primeiro
pernas = {
    "Janelas": [
        ((376, 249, -63), (405, 274, -21), (421, 312, -44), 0.02, 0),
        ((346, 249, -86), (318, 279, -45), (319, 310, -66), 0.30, 0),
    ],
    "Defender": [
        ((350, 654, 17), (404, 692, 20), (463, 724, 22), -0.42, 0),
        ((350, 649, -35), (283, 658, -30), (282, 729, -28), -0.23, 0),
    ],
    "Carregar": [
        ((834, 650, 18), (856, 686, 17), (901, 715, 17), 0.79, -0.53),
        ((812, 643, -30), (784, 677, -31), (785, 740, -30), -0.22, 0.39),
    ],
    "Apoio": [
        ((838, 247, 16), (836, 293, 24), (846, 338, 23), -0.26, 0),
        ((812, 243, -29), (811, 289, -30), (820, 333, -31), -0.59, 0),
    ],
}
bracos = {
    "Janelas": [
        ((396, 202, 25), (389, 265, 49), (373, 311, 76), (-0.31, -0.41, 1), (0, -1, -0.1)),
        ((302, 202, 20), (295, 268, 48), (301, 311, 76), (0.12, -0.41, 1), (0, -1, -0.1)),
    ],
    "Defender": [
        ((380, 564, 31), (318, 551, 66), (284, 507, 62), (-0.86, 0.38, -0.12), (-0.4, 0.25, -1)),
        ((375, 553, -32), (323, 536, -37), (268, 478, -73), (-0.65, -0.35, 0.4), (0.4, -0.28, 1)),
    ],
    "Carregar": [
        ((871, 558, 30), (819, 557, 64), (776, 539, 85), (-1, 0.18, 0.05), (0, 1, 0)),
        ((867, 549, -51), (823, 550, -46), (744, 526, -111), (-1, 0.14, -0.1), (0, 1, 0)),
    ],
    "Apoio": [
        ((854, 177, 36), (883, 204, 63), (874, 242, 67), (-0.45, -1, 0.2), (-0.6, 0.1, -0.75)),
        ((787, 179, -17), (776, 206, 38), (811, 214, 73), (0.8, -0.6, 0.16), (0, -0.1, -1)),
    ],
}


def aplicar(n, rig, cam, refresh):
    (cx, cy), px, elev, pesc, hips, ang, cab, esc = fichas[n]
    alvo = Vector((0, 0, 191 / px))

    def ponto(t):
        return alvo + cam @ Vector(((t[0] - cx) / px, (cy - t[1]) / px, t[2] / px))

    def osso(nome):
        return rig.pose.bones["mixamorig:" + nome]

    def mover(nome, pos, rot):
        b = osso(nome)
        b.matrix = Matrix.Translation(pos) @ rot.to_4x4() @ b.bone.matrix_local.to_3x3().to_4x4()
        refresh()

    def alinhar(nome, a, b):
        bone = osso(nome).bone
        r = (bone.tail_local - bone.head_local).rotation_difference(b - a)
        mover(nome, a, r.to_matrix())

    tronco = Matrix.Rotation(ang, 3, "X")
    origem = ponto(hips)
    vetor = ponto(pesc) - origem
    for nome in ["Hips", "Spine", "Spine1", "Spine2", "Neck"]:
        t = (osso(nome).bone.head_local.z - 0.608) / 0.496
        mover(nome, origem + vetor * t, tronco)
    centro = ponto(cab)
    alinhar("Head", ponto(pesc).lerp(centro, 0.30), centro)
    for indice, (side, sign) in enumerate([("Left", 1), ("Right", -1)]):
        a, b, c, virar, subir = pernas[n][indice]
        alinhar(side + "UpLeg", ponto(a), ponto(b))
        alinhar(side + "Leg", ponto(b), ponto(c))
        mover(side + "Foot", ponto(c), Matrix.Rotation(virar, 3, "Z") @ Matrix.Rotation(-subir, 3, "X"))
        a, b, c, direcao, palma = bracos[n][indice]
        a, b, c = map(ponto, (a, b, c))
        alinhar(side + "Shoulder", osso(side + "Shoulder").head.copy(), a)
        alinhar(side + "Arm", a, b)
        alinhar(side + "ForeArm", b, c)
        z = -(cam @ Vector(direcao)).normalized()
        x = -sign * (cam @ Vector(palma)).normalized()
        y = z.cross(x).normalized()
        x = y.cross(z)
        r = Matrix([x, y, z]).transposed()
        mover(side + "Hand", c, r)
        if n == "Janelas":
            for finger, abrir in [("Index", -0.26), ("Middle", -0.06), ("Ring", 0.12), ("Pinky", 0.24)]:
                target = r @ Vector((0.05, -abrir, -1))
                for i in (1, 2, 3):
                    chave = side + "Hand" + finger + str(i)
                    h = osso(chave).head.copy()
                    alinhar(chave, h, h + target)
    return alvo, 390 / px, centro, (esc, esc, esc), ponto
