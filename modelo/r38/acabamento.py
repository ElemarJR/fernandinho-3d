"""Acabamento da R38. Modifica as malhas e cores por vértice durante a construção."""

from pathlib import Path
import cv2
import numpy as np
from oficina import vistas, S, G, sample, blend, cabelo
from calibrar import rot

with np.load(Path(__file__).with_name("correcoes.npz")) as arquivo:
    campos = {k: arquivo[k].astype("f") for k in arquivo.files}


def ajustar(nome, o, p):
    if nome not in campos:
        return p, None
    cam, centro = vistas[nome]
    m = rot(cam)
    q = p @ m.T
    uv = q[:, :2] * cam[2] + cam[:2]
    u, v = uv.T
    grid = (uv - centro + (246 if nome == "choque" else 210)) / 3
    grid = np.pad(grid.astype("f"), ((0, (-len(grid)) % 128), (0, 0)), mode="edge")

    def ler(a):
        return cv2.remap(
            a, grid.reshape(-1, 128, 2), None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE
        ).reshape(len(grid), -1)[: len(p)]

    d = ler(campos[nome][:, :, :2]) / 10
    cor = ler(campos[nome][:, :, 2:])
    peso = S((q[:, 2] + 85) / 85)
    if nome == "216":
        peso *= S((315 - v) / 18)
    d *= peso[:, None] * 0.93
    if nome in ("tres", "perfil", "susto"):
        d *= (0.97 - 0.62 * S((64 - q[:, 2]) / 50))[:, None]
    if nome == "216":
        d *= (1 - 0.92 * S((v - 248) / 33))[:, None]
    if nome in ("frente", "tres", "perfil"):
        xx, yy = {"frente": (310, 304), "tres": (699, 267), "perfil": (1192, 262)}[nome]
        d *= (1 - 0.73 * G((u - xx) / 103, (v - yy) / 33))[:, None]
    if nome == "216":
        d[:, 0] += (
            3.6 * G((u - 101) / 22, (v - 245) / 33)
            - 8.6 * G((u - 114) / 29, (v - 303) / 35)
            - 5 * G((u - 138) / 21, (v - 335) / 26)
        )
        d[:, 0] -= 6 * G((u - 282) / 35, (v - 350) / 29) + 6 * G((u - 335) / 21, (v - 250) / 24)
        d[:, 1] += 4 * G((u - 188) / 47, (v - 316) / 16) - 2 * G((u - 162) / 17, (v - 312) / 8)
    if nome == "frente":
        d[:, 0] -= np.sign(u - 314) * 3.1 * G((abs(u - 314) - 83) / 38, (v - 339) / 24)
        d[:, 1] -= 4 * G((u - 316) / 46, (v - 385) / 16)
    if nome == "tres":
        d[:, 0] += 2.8 * G((u - 656) / 27, (v - 317) / 23) - 3 * G((u - 854) / 23, (v - 311) / 18)
        d[:, 1] -= 3 * G((u - 677) / 52, (v - 362) / 22)
        d[:, 1] -= 1.6 * G((u - 748) / 21, (v - 175) / 9)
    if nome == "choque":
        d[:, 1] -= 6 * G((u - 1304) / 68, (v - 855) / 20)
        d[:, 1] += 4 * G((u - 1102) / 24, (v - 737) / 12)
    if o.name.startswith(("07 ·", "08 ·")) and nome not in ("choque", "perfil"):
        q[:, 2] -= 29
    if o.name.startswith("Calota"):
        if nome == "tres":
            d[:, 1] -= 18 * S((v - 325) / 42)
        if nome == "frente":
            d[:, 1] -= 16 * S((v - 330) / 44)
    if nome == "susto":
        d[:, 1] -= 3 * G((u - 306) / 43, (v - 852) / 22)
    if nome == "frente":
        d[:, 1] += 5 * G((u - 309) / 38, (v - 385) / 21)
        d[:, 0] += 2 * G((u - 366) / 12, (v - 301) / 9)
        d[:, 1] -= 2 * G((u - 270) / 16, (v - 310) / 14)
    if nome == "216":
        d[:, 1] -= 4 * G((u - 151) / 18, (v - 301) / 14)
        d[:, 0] += 4 * G((u - 164) / 26, (v - 316) / 15)
        d[:, 1] -= 4 * G((u - 196) / 51, (v - 325) / 17)
        d[:, 0] -= 5 * G((u - 214) / 47, (v - 383) / 30)
    if nome == "choque" and o.name.startswith("Arrepio"):
        d[:, 1] -= 8 * G((u - 1331) / 52, (v - 847) / 16)
    if nome == "perfil":
        d[:, 0] -= 2.8 * G((u - 1218) / 9, (v - 263) / 16)
        d[:, 1] += 2.3 * G((u - 1190) / 22, (v - 271) / 12)
        if o.name.startswith("Coroa"):
            d[:, 0] -= 6.5 * G((u - 1250) / 18, (v - 147) / 26)
            d[:, 1] -= 5 * G((u - 1251) / 18, (v - 224) / 15)
    if o.name == "Gola azul":
        # Recortar o decote com um V mais justo e arredondar a dobra externa.
        t, h = np.meshgrid(np.linspace(-np.pi, np.pi, 201), np.linspace(0, 1, 29))
        t, h = t.ravel(), h.ravel()
        c = np.cos(t)
        raio = 75 + 19 * np.sin(2.6 * h) + 6 * h
        y = 326 + 68 * h + 56 * np.exp(-((t / 0.88) ** 2)) - 10 * np.exp(-(((abs(t) - 1.63) / 0.77) ** 2))
        y += dict(neutra=18, frente=3, tres=12, perfil=6, susto=29, choque=72).get(nome, 0)
        if nome == "choque":
            y -= 42 * np.sin(t)
        if nome == "216":
            y -= 24 + 36 * np.exp(-((t / 0.92) ** 2))
        if nome == "frente":
            y -= 41 * np.exp(-((t / 0.92) ** 2))
            raio += 11 * np.cos(t)
        if nome == "perfil":
            y -= 9 * np.exp(-(((t - 2.4) / 0.66) ** 2))
        col = np.stack([raio * np.sin(t) + (2 if nome == "choque" else 0), y, 16 + c * (raio + 17)], 1)
        if nome == "216":
            col -= m[0] * 11
        if nome == "choque":
            col += m[0] * 44 + m[1] * 17
        if nome == "perfil":
            col += m[1] * 11
        return col, cor
    if o.name == "Pescoço":
        d *= 0.14
        if nome == "choque":
            d[:, 0] -= (22 - 19 * np.tanh((u - 1183) / 37)) * S((v - 735) / 83)
        if nome == "perfil":
            d[:, 0] += 6 * G((u - 1190) / 48, (v - 369) / 42)
        if nome in ("frente", "216"):
            d[:, 0] -= 0.12 * p[:, 0] * S((v - 294) / 51)
        if nome == "216":
            d[:, 0] -= 19 * S((v - 266) / 80)
        if nome == "susto":
            d[:, 0] += 4 * S((v - 807) / 34)
    if o.name.startswith("Orelha"):
        if nome == "perfil":
            d[:, 0] += 4 * G((u - 1274) / 16, (v - 263) / 24)
            d[:, 1] -= 5 * G((u - 1288) / 20, (v - 278) / 12)
        if nome == "choque":
            d[:, 0] -= 6 * G((u - 1230) / 23, (v - 788) / 27)
    if nome == "216":
        d[:, 0] += 6 * G((u - 116) / 28, (v - 298) / 21) - 6 * G((u - 134) / 33, (v - 325) / 30)
        d[:, 0] += 4 * G((u - 157) / 38, (v - 352) / 24) - 4 * G((u - 272) / 37, (v - 291) / 31)
        d[:, 1] += 4 * G((u - 197) / 59, (v - 316) / 16) - 3 * G((u - 186) / 70, (v - 382) / 25)
        d[:, 1] -= 3 * G((u - 163) / 14, (v - 310) / 9)
        d[:, 1] += 4 * G((u - 266) / 17, (v - 285) / 18)
    if nome == "perfil":
        d[:, 1] += 2.5 * G((u - 1215) / 17, (v - 253) / 15)
    if nome == "tres":
        d[:, 1] -= 2 * G((u - 699) / 43, (v - 266) / 10)
    if nome in ("frente", "tres", "perfil", "216") and o.name.startswith(("Superior", "Inferior")):
        # Recolher os molares que escapam pelo canto.
        if nome == "perfil":
            d[:, 0] -= 0.5 * S((u - 1175) / 42)
            d[:, 1] -= 2.5 * G((u - 1213) / 18, (v - 250) / 12)
        if nome == "tres":
            d[:, 0] -= 2.2 * S((u - 714) / 37)
            d[:, 1] -= 1.4 * G((u - 693) / 38, (v - 261) / 13)
        if nome == "frente":
            d[:, 0] -= np.sign(u - 309) * 1.8 * S((abs(u - 309) - 30) / 28)
            d[:, 1] -= 1.5 * G((u - 310) / 45, (v - 310) / 18)
    if nome == "susto" and o.name.startswith("Inferior"):
        d[:, 1] += 0.5
    if nome == "choque" and o.name.startswith("Superior"):
        d[:, 1] += 1 * S((u - 1100) / 51)
    if nome == "frente":
        d[:, 1] -= 0.097 * (v - 229) * G((abs(u - 308) - 51) / 27, (v - 229) / 17)
    if nome in ("tres", "perfil", "frente") and o.name.startswith(("Face", "Calota")):
        # Unir o plano inferior da mandíbula à curva contínua do queixo.
        a, b = (uv + d).T
        if nome == "tres":
            lim = 356 - 0.005 * (a - 699) ** 2
        if nome == "perfil":
            lim = 354 - 0.0026 * (a - 1128) ** 2
        if nome == "frente":
            lim = 392 - 0.0076 * (a - 315) ** 2
        limite = np.maximum(lim, {"tres": 315, "perfil": 308, "frente": 341}[nome])
        d[:, 1] -= 4 * np.logaddexp(0, (b - limite) / 4)
    if nome == "216":
        d[:, 1] += 3 * G((u - 166) / 14, (v - 309) / 12) - 2 * G((u - 150) / 11, (v - 303) / 15)
        d[:, 1] -= 2 * G((u - 212) / 27, (v - 326) / 9)
    if nome == "tres" and o.name.startswith("Sobrancelha"):
        d[:, 1] += 0.16 * (v - 176) * G((u - 720) / 45, (v - 175) / 18)
    if nome == "choque" and o.name.startswith("Coroa"):
        d[:, 1] -= 15 * S((v - 810) / 38)
    if nome == "frente":
        # A linha escura central na ficha fica em y=392. Aumentar a altura do
        # mento sem ampliar a testa ou deslocar as pupilas.
        d[:, 1] += 3.3 * G((u - 315) / 47, (v - 389) / 19)
        d[:, 1] += 3.1 * G((u - 328) / 57, (v - 15) / 19)
        d[:, 0] += 0.9 * G((u - 452) / 22, (v - 117) / 54)
        d[:, 0] -= 3 * G((u - 206) / 19, (v - 250) / 25)
        d[:, 0] += 2.5 * G((u - 192) / 15, (v - 210) / 22)
        d[:, 0] += 2.4 * G((u - 181) / 18, (v - 99) / 18)
        d[:, 0] += 3 * G((u - 382) / 19, (v - 339) / 19)
        d[:, 1] -= 1.6 * G((u - 357) / 20, (v - 310) / 16)
    if nome == "neutra":
        d[:, 0] += 1.5 * G((u - 624) / 28, (v - 663) / 32) - 1.6 * G((u - 622) / 20, (v - 590) / 53)
        d[:, 0] += 1.5 * G((u - 882) / 24, (v - 616) / 60)
        d[:, 1] -= 4 * G((u - 747) / 49, (v - 850) / 18)
        d[:, 1] -= 1 * G((u - 757) / 60, (v - 500) / 20)
    if nome == "perfil" and o.name.startswith(("Face", "Calota")):
        d[:, 1] += 2 * G((u - 1157) / 21, (v - 349) / 18)
    if nome == "216":
        d[:, 1] -= 2.2 * G((u - 160) / 19, (v - 302) / 16)
        d[:, 1] += 3 * G((u - 185) / 16, (v - 318) / 12)
        d[:, 0] += 3 * G((u - 193) / 56, (v - 373) / 24)
    if nome == "frente":
        a, b = (uv + d).T
        d[:, 1] += 4 * G((a - 316) / 57, (b - 388) / 25)
        d[:, 0] += 2.8 * G((a - 380) / 25, (b - 361) / 25) - 2.2 * G((a - 251) / 18, (b - 345) / 21)
    if nome == "216":
        a, b = (uv + d).T
        d[:, 1] += 9.4 * G((a - 156) / 23, (b - 304) / 22) + 3.8 * G((a - 201) / 40, (b - 326) / 14)
        d[:, 1] += 3 * G((a - 237) / 22, (b - 308) / 13)
        d[:, 0] -= 3.4 * G((a - 178) / 16, (b - 318) / 12)
        d[:, 1] -= 3.9 * G((a - 186) / 23, (b - 320) / 9) + 3.5 * G((a - 207) / 19, (b - 313) / 10)
        d[:, 1] -= 2.5 * G((a - 244) / 13, (b - 318) / 12)
        d[:, 1] += 2.3 * G((a - 152) / 15, (b - 303) / 17)
        if o.name.startswith(("Superior", "Inferior")):
            d[:, 0] -= 2.3 * S((a - 221) / 26)
    if nome == "216" and cabelo in o.users_collection:
        hill = G((u - 222) / 50, (v - 139) / 26)
        d[:, 1] -= 6 * hill
        d[:, 1] += 5 * G((u - 168) / 54, (v - 146) / 30)
    if nome == "216":
        a, b = (uv + d).T
        d[:, 1] += 2 * G((a - 150) / 15, (b - 309) / 18)
        d[:, 1] -= 4 * G((a - 178) / 11, (b - 324) / 10)
        d[:, 1] += 2 * G((a - 222) / 22, (b - 325) / 12)
    if nome == "216":
        a, b = (uv + d).T
        if o.name.startswith("Face"):
            # Guias contínuas medidas nos dois lábios de Janelas. Curva mais
            # fechada à esquerda, com a comissura direita mais elevada.
            from scipy.interpolate import PchipInterpolator

            alvos = [144, 157, 169, 181, 196, 210, 226, 240, 254, 266]
            cima = PchipInterpolator(alvos, [300, 311, 319, 324, 327, 326, 321, 312, 300, 291])
            baixo = PchipInterpolator(alvos, [300, 314, 326, 333, 336, 335, 330, 320, 306, 291])
            A = a.reshape(364, 417)
            B = b.reshape(364, 417)
            linhas = np.arange(364)[:, None]
            erros = []
            for i, alvo in [(251, cima), (271, baixo)]:
                erro = alvo(np.clip(A[i], 144, 266)) - B[i]
                erros.append(erro.clip(-9, 9))
            k = S((linhas - 251) / 20)
            g = G((linhas - np.clip(linhas, 251, 271)) / 19)
            g = g * S((np.arange(417) - 76) / 12) * S((340 - np.arange(417)) / 12)
            d[:, 1] += (g * ((1 - k) * erros[0] + k * erros[1])).ravel() * 0.94
        if o.name.startswith(("Superior", "Inferior")):
            d[:, 0] += -1.6 * S((a - 216) / 32) - 3.8 * S((193 - a) / 21)
            d[:, 1] -= 1.6 * G((a - 241) / 11, (b - 318) / 15)
        if o.name.startswith(("01 ·", "02 ·")):
            d[:, 1] -= 6 * G((a - 162) / 41, (b - 147) / 39)
    if nome == "frente":
        if o.name.startswith("Íris"):
            d.fill(0)
        else:
            a, b = (uv + d).T
            # Remodelar os cantos internos e ajustar a abertura entre as pálpebras.
            d[:, 0] -= 3.7 * G((a - 281) / 12, (b - 236) / 13) + 3.8 * G((a - 385) / 14, (b - 224) / 13)
            d[:, 0] += 2.6 * G((a - 335) / 11, (b - 232) / 13)
            d[:, 1] -= 3.9 * G((a - 274) / 16, (b - 242) / 9) + 1.1 * G((a - 254) / 16, (b - 242) / 8)
            d[:, 1] += 2.7 * G((a - 262) / 15, (b - 223) / 7) - 1.2 * G((a - 240) / 10, (b - 223) / 7)
            d[:, 1] -= 2.2 * G((a - 355) / 25, (b - 239) / 8) + 1.4 * G((a - 372) / 21, (b - 217) / 7)
            d[:, 1] += 1.4 * G((a - 345) / 13, (b - 223) / 8)
    if nome == "frente" and not o.name.startswith("Íris"):
        a, b = (uv + d).T
        d[:, 1] -= 0.82 * G((a - 262) / 15, (b - 225) / 6)
        d[:, 1] += 1.15 * G((a - 255) / 18, (b - 240) / 5)
        d[:, 0] += 2.4 * G((a - 277) / 9, (b - 232) / 6)
        d[:, 0] -= 2.1 * G((a - 339) / 9, (b - 232) / 7)
        d[:, 1] += 1.3 * G((a - 345) / 11, (b - 236) / 6)
        if o.name.startswith("Pálpebra superior"):
            q[:, 2] += 0.2 * G((abs(a - 307) - 36) / 14, (b - 230) / 9)
        if o.name.startswith("Globo"):
            q[:, 2] += 1.9 * G((abs(a - 307) - 35) / 11, (b - 230) / 7)
    if nome == "216":
        a, b = (uv + d).T
        d[:, 1] -= 4.7 * G((a - 208) / 30, (b - 394) / 16)
        d[:, 0] += np.tanh((a - 214) / 34) * 4 * G((a - 207) / 64, (b - 373) / 25)
    if nome == "choque":
        if o.name.startswith("Inferior"):
            d[:, 1] -= 2.6 * G((u - 1099) / 31, (v - 750) / 11)
        if o.name.startswith("Superior"):
            d[:, 1] += 1.4 * G((u - 1105) / 35, (v - 712) / 14)
        if o.name.startswith(("Arrepio", "Fio elétrico")):
            d[:, 1] -= 9 * G((u - 1326) / 62, (v - 848) / 18)
    if nome == "perfil" and o.name.startswith("Coroa"):
        d[:, 1] += 3.6 * G((u - 1264) / 17, (v - 217) / 20)
    if nome == "tres" and o.name.startswith("Superior"):
        d[:, 1] += 1.7 * G((u - 691) / 18, (v - 272) / 12)
    q[:, :2] += d / cam[2]
    return q @ m, cor * peso[:, None]


def acabamento(nome, o, p, camada, cor):
    if cor is None:
        return
    attr = o.data.color_attributes[camada]
    rgba = np.ones((len(p), 4), "f")
    attr.data.foreach_get("color_srgb", rgba.ravel())
    rgb = rgba[:, :3] * 255
    cam = vistas[nome][0]
    q = p @ rot(cam).T
    u, v = (q[:, :2] * cam[2] + cam[:2]).T
    if o.name == "Pescoço" and nome != "216":
        tom = sample(u, v)
        r, g, b = tom.T
        k = S((r - b - 19) / 32) * S((r - 64) / 45) * S((q[:, 2] + 30) / 51)
        fim = {"choque": 836, "frente": 376, "neutra": 858, "tres": 344, "perfil": 339, "susto": 850}[nome]
        if nome == "choque":
            fim -= 0.31 * (u - 1154)
        k *= S((fim + 30 - v) / 37)
        rgb = blend(rgb, tom * 1.04, k * 0.95)
        if nome == "frente":
            rgb *= 1.0 - 0.105 * S((v - 314) / 59)[:, None]
        if nome == "choque":
            rgb = blend(rgb, np.array([241, 152, 113]), 0.88 * S((v - 809) / 51))
        if nome == "susto":
            rgb *= 1.0 - 0.27 * G((u - 293) / 68, (v - 848) / 18)[:, None]
    elif o.name == "Gola azul":
        if nome in ("frente", "216"):
            rgb *= 1.13
    else:
        coef = 0.64 if cabelo in o.users_collection else 0.47
        if nome == "216":
            coef = 0.75
        if nome == "216" and o.name.startswith("Pescoço"):
            rgb *= 0.41
        if nome == "216" and o.name.startswith("Face"):
            rgb *= 1 - 0.13 * G((u - 263) / 17, (v - 292) / 14)[:, None]
        if nome in ("perfil", "tres") and cabelo in o.users_collection:
            cor = np.clip(cor, -31, 14)
        if o.name.startswith(("Superior", "Inferior")):
            coef = 0.29
            rgb *= 1.061 if nome in ("tres", "perfil") else 0.99
            if o.name.startswith("Inferior") and nome in ("frente", "tres"):
                rgb *= 0.94
            if nome == "choque":
                rgb *= 0.96
            # Suavizar as separações verticais.
            if nome in ("tres", "perfil", "frente", "choque", "216"):
                rgb = blend(rgb, np.array([237, 222, 213]), (0.27 if nome != "perfil" else 0.22))
            if nome == "216":
                rgb *= 1.0 - 0.23 * S((u - 226) / 21)[:, None]
            if nome == "tres":
                rgb *= 0.925
        if o.name.startswith(("Face", "Calota")):
            if nome == "216":
                rgb *= np.array([1.0, 1.04, 1.08])
            if nome == "frente":
                rgb *= 1 - 0.115 * G((u - 311) / 69, (v - 391) / 14)[:, None]
                rgb *= 1 + 0.17 * G((u - 366) / 17, (v - 299) / 13)[:, None]
                rgb *= 1 - 0.14 * G((u - 266) / 21, (v - 310) / 22)[:, None]
            if nome == "choque":
                rgb *= 1 - 0.12 * G((u - 1162) / 61, (v - 807) / 29)[:, None]
        if nome == "choque" and o.name.startswith("Cavidade"):
            rgb += np.array([48, 28, 19]) * G((u - 1103) / 29, (v - 744) / 12)[:, None]
        if nome == "susto" and cabelo in o.users_collection:
            rgb = blend(
                rgb,
                np.array([134.0, 76.0, 43.0]),
                0.65 * S((rgb[:, 0] - 172) / 53) * G((u - 275) / 57, (v - 571) / 21),
            )
        if nome == "216" and o.name.startswith("Face"):
            rgb *= 1 - 0.14 * G((u - 143) / 14, (v - 304) / 15)[:, None]
            rgb = blend(rgb, np.array([179, 84, 63]), 0.32 * G((u - 140) / 15, (v - 300) / 14))
            rgb *= 1 - 0.16 * G((u - 202) / 42, (v - 283) / 18)[:, None]
        if nome == "216" and cabelo in o.users_collection:
            rgb *= 1 + 0.11 * G((u - 178) / 127, (v - 99) / 51)[:, None]
            rgb *= 1 - 0.18 * G((u - 215) / 35, (v - 155) / 17)[:, None]
        if nome == "perfil" and cabelo in o.users_collection:
            a = sample(u, v)
            rgb = blend(rgb, a * 1.04, G((u - 1251) / 27, (v - 168) / 55) * S((181 - a[:, 0]) / 40))
        if nome == "tres" and o.name.startswith("Sobrancelha"):
            rgb *= 0.91
        if nome == "216" and o.name.startswith("Face"):
            rgb *= 1 + 0.13 * G((u - 133) / 22, (v - 293) / 19)[:, None]
        if nome == "susto" and o.name.startswith("Globo"):
            rgb *= 1.018
        if nome in ("tres", "perfil", "frente", "216") and o.name.startswith("Superior"):
            rgb *= 1 - 0.18 * S((np.abs(p[:, 0]) - 35) / 26)[:, None]
        if nome == "choque" and cabelo in o.users_collection:
            rgb = blend(
                rgb, np.array([105.0, 60.0, 36.0]), 0.94 * S((v - 711) / 55) * S((rgb[:, 0] - 117) / 34)
            )
            rgb *= 1 + 0.07 * S((v - 790) / 45)[:, None]
        rgb += coef * cor
    if nome == "frente" and o.name.startswith(("Face", "Calota")):
        x, y, z = p.T
        k = S((abs(x) - 70) / 22) * S((y - 161) / 44) * S((z + 11) / 46)
        k = np.maximum(k, S((y - 265) / 42) * S((abs(x) - 24) / 33) * S((z + 4) / 74))
        k = np.maximum(k, S((y - 290) / 21) * S((151 - z) / 31))
        tom = np.array([237, 155, 113]) * (1 - 0.16 * S((y - 237) / 61) - 0.09 * S((77 - z) / 85))[:, None]
        rgb = blend(rgb, tom, 0.86 * k)
    if nome == "frente":
        if o.name.startswith("Íris"):
            dir = o.name.endswith("· D")
            cx, cy = (356.9, 222.9) if dir else (257.5, 226.8)
            x, y = u - cx, v - cy
            raio = np.hypot(x, y)
            tom = sample(u, v)
            rgba_iris = (
                np.array([79.0, 70.0, 68.0])
                * (0.93 + 0.15 * (2 * dir - 1) * x / 11 + 0.14 * y / 11)[:, None]
            )
            rgb = blend(rgba_iris, tom, 0.65 * S((114 - tom[:, 0]) / 36) * S((tom[:, 0] - 22) / 30))
            rgb = blend(rgb, np.array([54.0, 46.0, 44.0]), 0.60 * S((raio - 9.1) / 2.2))
            rgb = blend(rgb, np.array([29.0, 24.0, 20.0]), S((5.72 - raio) / 2.42))
            rgb = blend(rgb, np.array([230.0, 218.0, 208.0]), 0.45 * G((x - 4.72) / 1.0, (y + 1.5) / 1.28))
        if o.name.startswith(("Globo", "Pálpebra")):
            tom = sample(u, v)
            rgb = blend(rgb, tom * 1.03, 0.77 * S((tom[:, 0] - 60) / 51))
            if o.name.startswith("Globo"):
                rgb *= (
                    1 - 0.28 * (G((u - 278) / 9, (v - 234) / 8) + G((u - 338) / 9, (v - 233) / 8))[:, None]
                )
                rgb = blend(
                    rgb,
                    np.array([124, 66, 44]),
                    0.24 * (G((u - 277) / 4, (v - 234) / 6) + G((u - 339) / 5, (v - 233) / 5)),
                )
                rgb *= (
                    1
                    - 0.125
                    * (G((u - 240) / 9, (v - 230) / 13) + G((u - 359) / 22, (v - 235) / 9))[:, None]
                )
            if o.name.startswith("Pálpebra"):
                rgb = blend(
                    rgb,
                    np.array([104, 60, 41]),
                    0.69 * (G((u - 268) / 14, (v - 230) / 6) + G((u - 343) / 12, (v - 230) / 7)),
                )
    if nome == "216" and o.name.startswith("Face"):
        rgb *= 1 + 0.15 * G((u - 139) / 28, (v - 288) / 20)[:, None]
    if nome == "susto" and o.name.startswith(("Pálpebra inferior", "Globo")):
        rgb = blend(rgb, sample(u, v) * 1.03, 0.72 * S((v - 652) / 14))
    if nome == "tres" and o.name.startswith("Sobrancelha"):
        rgb *= 0.86
    if nome == "perfil" and o.name.startswith(("Superior", "Inferior")):
        rgb *= 1 - 0.15 * G((u - 1213) / 11, (v - 257) / 16)[:, None]
    rgba[:, :3] = np.clip(rgb / 255, 0, 1)
    attr.data.foreach_set("color_srgb", rgba.ravel())


def mandibula(nome, o, base, novo):
    if nome != "frente" or not o.name.startswith(("Face", "Calota")):
        return novo
    x, y, z = base.T
    peso = S((y - 271) / 43)
    p = base.copy()
    p[:, 1] -= 4.7 * S((y - 278) / 45)
    p[:, 2] -= 10.0 * G((y - 321) / 32) * S((z - 75) / 81)
    p[:, 0] *= 0.95
    # Arredondar as laterais sem estreitar o rosto visto de frente.
    lado = S((abs(x) - 64) / 31) * S((y - 169) / 52)
    v = blend(novo, p, np.maximum(lado * 0.8, peso))
    boca = G((abs(x) - 52) / 22, (y - 244) / 33)
    v = blend(v, novo, boca)
    cam = vistas[nome][0]
    m = rot(cam)
    a = v @ m.T
    uv = a[:, :2] * cam[2] + cam[:2]
    u, t = uv.T
    antigo = novo @ m.T
    a[:, 0] += (antigo[:, 0] - a[:, 0]) * S((302 - y) / 49) * 0.82
    a[:, 2] -= 6 * G((y - 223) / 19, x / 19)
    a[:, 2] -= 3 * G((y - 217) / 19, x / 24)
    a[:, 1] += 2.5 * G((t - 388) / 27, (u - 315) / 51)
    return a @ m


def unir(nome, face, cr):
    # Unir a pele e o crânio pela borda comum e suavizar os anéis inferiores.
    from scipy.ndimage import gaussian_filter1d as filtro

    a, b = face.reshape(364, 417, 3), cr.reshape(364, 154, 3)
    p = np.concatenate([a, b[:, 1:-1]], axis=1)
    x, y, z = p.transpose(2, 0, 1)
    lado = S((abs(x) - 66) / 29) * S((y - 174) / 57)
    queixo = S((y - 277) / 26)
    ampl = filtro(p, 20, axis=1, mode="wrap")
    ampl = filtro(ampl, 3.5, axis=0, mode="nearest")
    w = np.maximum(queixo, lado * 0.83) * (1 - G((abs(x) - 57) / 22, (y - 247) / 31))
    k = blend(p, ampl, w)
    # Suavizar a passagem entre os anéis na parte posterior.
    suavizado = filtro(k, 37, axis=1, mode="wrap")
    k = blend(k, suavizado, queixo * 0.6)
    cam = vistas[nome][0]
    m = rot(cam)
    q = k @ m.T
    u, v = np.moveaxis(q[:, :, :2] * cam[2] + cam[:2], -1, 0)
    q[:, :, 0] += np.tanh((u - 315) / 40) * G((v - 316) / 43) * (6.2 + 2.7 * np.tanh((u - 315) / 43))
    q[:, :, 1] += 4.7 * G((v - 387) / 36)
    k = q @ m
    a[:] = k[:, :417]
    b[:, 1:-1] = k[:, 417:]
    b[:, 0] = a[:, -1]
    b[:, -1] = a[:, 0]
