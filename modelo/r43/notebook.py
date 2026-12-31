"""Notebook articulado com apoio, teclado, tela e dobradiça."""

import math

import bpy
from mathutils import Matrix, Vector


def material(n, c, metal=0, em=0):
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs[0].default_value = (*c, 1)
    b.inputs["Roughness"].default_value = 0.49
    b.inputs["Metallic"].default_value = metal
    b.inputs["Emission Color"].default_value = (*c, 1)
    b.inputs["Emission Strength"].default_value = em
    return m


def criar_notebook(c, criar):
    cinza = material("Alumínio", (0.56, 0.53, 0.57), 0.52)
    canto = material("Borda escura", (0.053, 0.045, 0.06), 0.28)
    grafite = material("Teclado", (0.04, 0.043, 0.06), 0.18)
    vidro = material("Vidro", (0.001, 0.008, 0.022), 0.04)
    vidro.node_tree.nodes.get("Principled BSDF").inputs["Specular IOR Level"].default_value = 0.06
    brilho = material("Indicador", (0.07, 0.93, 1), 0, 0.96)
    base = criar("Notebook", c)
    base.rotation_mode = "QUATERNION"
    tampa = criar("Dobradiça", c)
    tampa.parent = base
    tampa.location = (0, 0.244, 0.014)

    def caixa(nome, pos, tam, mat, pai=base, r=0.006):
        x, y, z = [v / 2 for v in tam]
        raio = min(x * 0.63, y * 0.72, 0.038 if x > 0.31 else 0.009)
        contorno = []
        for i, (sx, sy) in enumerate([(1, -1), (1, 1), (-1, 1), (-1, -1)]):
            for j in range(6):
                a = math.pi / 2 * (i - 1 + j / 5)
                contorno.append(
                    (sx * (x - raio) + raio * math.cos(a), sy * (y - raio) + raio * math.sin(a))
                )
        k = len(contorno)
        vs = [(u, v, z * d) for d in (-1, 1) for u, v in contorno]
        faces = [tuple(reversed(range(k))), tuple(range(k, 2 * k))] + [
            (i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)
        ]
        me = bpy.data.meshes.new(nome)
        me.from_pydata(vs, [], faces)
        me.update()
        ob = criar(nome, c, me)
        ob.location = pos
        ob.parent = pai
        me.materials.append(mat)
        bev = ob.modifiers.new("Cantos", "BEVEL")
        bev.width = r
        bev.segments = 4
        bev.harden_normals = True
        ob.modifiers.new("Normais", "WEIGHTED_NORMAL")
        return ob

    caixa("Chassi", (0, 0, -0.012), (0.779, 0.51, 0.029), cinza, r=0.016)
    caixa("Contorno", (0, 0, 0.006), (0.773, 0.505, 0.007), canto, r=0.003)
    caixa("Mesa", (0, 0, 0.010), (0.767, 0.501, 0.006), cinza, r=0.003)
    caixa("Pad", (0, -0.143, 0.013), (0.22, 0.123, 0.002), canto)
    caixa("Área de toque", (0, -0.143, 0.014), (0.216, 0.12, 0.002), cinza)
    for j in range(5):
        for k in range(13):
            if j == 0 and 4 <= k <= 8:
                continue
            caixa(
                "Tecla",
                ((k - 6) * 0.052, j * 0.051 - 0.021, 0.0155),
                (0.046, 0.043, 0.005),
                grafite,
                r=0.002,
            )
    caixa("Espaço", (0, -0.021, 0.0155), (0.25, 0.043, 0.005), grafite)
    for lado in [-1, 1]:
        for yc in [0.006, 0.093, 0.16]:
            caixa("Porta lateral", (lado * 0.389, yc, -0.012), (0.002, 0.05, 0.012), grafite, r=0.0009)
    caixa("Tampa", (0, -0.244, 0.019), (0.778, 0.51, 0.025), cinza, tampa, 0.014)
    caixa("Moldura", (0, -0.244, 0.003), (0.76, 0.495, 0.006), canto, tampa, 0.003)
    caixa("Tela", (0, -0.244, -0.001), (0.725, 0.457, 0.004), vidro, tampa, 0.002)
    for j in range(9):
        t = math.tau * j / 9
        o = caixa(
            "Luz",
            (0.079 * math.cos(t), -0.244 + 0.079 * math.sin(t), -0.004),
            (0.047, 0.020, 0.003),
            brilho,
            tampa,
            0.0025,
        )
        o.rotation_euler.z = t
    return base, tampa


def colocar(objs, n, rot, ponto, frame):
    base, tampa = objs
    tampa.scale = (1, 1.105 if n == "Carregar" else 1, 1)
    tampa.keyframe_insert(data_path="scale", frame=frame)
    conf = {
        "Janelas": ((325, 341, 108), (1, -0.03, 0.151), (0.15, 0.166, -1), 0, 0.983),
        "Defender": ((281, 478, -11), (0.684, 0.73, 0.01), (-0.085, 0.078, -1), 0, 1.14),
        "Carregar": ((726, 524, 3), (0.366, -0.009, 0.93), (0.90, 0.192, -0.36), -1.998, 0.97),
        "Apoio": ((853, 231, 42), (0.946, 0.324, -0.046), (-0.32, 0.923, -0.27), 0, 0.712),
    }
    if n in conf:
        centro, x, y, ang, esc = conf[n]
        x = Vector(x).normalized()
        z = x.cross(Vector(y)).normalized()
        y = z.cross(x)
        base.location = ponto(centro)
        base.rotation_quaternion = (rot @ Matrix((x, y, z)).transposed()).to_quaternion()
        base.scale = (esc,) * 3
        tampa.rotation_euler.x = ang
    else:
        base.location = (0, 0, -1)
        base.scale = (0,) * 3
    for prop in ("location", "rotation_quaternion", "scale"):
        base.keyframe_insert(data_path=prop, frame=frame)
    tampa.keyframe_insert(data_path="rotation_euler", frame=frame)
