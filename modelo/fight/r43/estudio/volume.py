"""Ajuste da junção entre a primeira onda, a têmpora e a nuca."""

import numpy as np
from scipy.ndimage import gaussian_filter1d, minimum_filter1d


def S(a):
    t = np.clip(a, 0, 1)
    return t * t * (3 - 2 * t)


def G(x):
    return np.exp(-x * x)


def borda(x, h):
    bins = np.arange(-0.29, 0.291, 0.001)
    curva = np.full(len(bins), 2.0)
    np.minimum.at(curva, np.rint((x + 0.29) * 1000).astype(int).clip(0, len(bins) - 1), h)
    return bins, gaussian_filter1d(minimum_filter1d(curva, 9), 3)


def aproximar(p, m):
    ref = np.load("Costas.npz")["p"]
    frontal = np.load("Frontal.npz")["p"]
    perfil = np.load("Perfil.npz")["p"]
    for g in m:
        nome = g["nome"]
        sl = slice(g["i"], g["i"] + g["n"])
        x, h, z = p[sl].T
        if nome.startswith("Coroa"):
            u, base = borda(x, h)
            alvo = borda(ref[sl, 0], ref[sl, 2])[1]
            k = S((1.45 - h) / 0.183) * S((-z - 0.042) / 0.065) * S((0.265 - abs(x)) / 0.05)
            h += np.interp(x, u, alvo - base) * k
            z -= k * 0.018
        if nome.startswith(("Coroa", "Têmpora")):
            # O couro sob a onda não avança sobre a primeira mecha.
            k = S((x - 0.003) / 0.148) * S((z - 0.008) / 0.161)
            z -= k * (0.094 * G((h - 1.625) / 0.132) + 0.027 * G((h - 1.743) / 0.101))
            h += k * 0.023 * G((h - 1.68) / 0.074)
            z -= 0.065 * S((z - 0.172) / 0.123) * G((h - 1.739) / 0.078)
            h -= 0.026 * G((z - 0.165) / 0.083) * S((h - 1.74) / 0.098)
        if nome.startswith(("Têmpora", "Coroa")):
            k = S((x - 0.08) / 0.108) * G((z - 0.099) / 0.077) * G((h - 1.594) / 0.091)
            z -= 0.032 * k
            z += 0.019 * G((z - 0.178) / 0.084) * G((h - 1.727) / 0.094)
        if nome.startswith("Face"):
            k = G((h - 1.624) / 0.096) * S((z - 0.042) / 0.116)
            z += 0.014 * k
        if nome.startswith("Face"):
            # Abaixa a testa sob o retorno da onda.
            k = S((h - 1.585) / 0.103) * S((z - 0.048) / 0.126)
            x *= 1 - 0.106 * k
            z -= 0.043 * k
            h -= 0.046 * S((h - 1.723) / 0.089)
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((x - 0.074) / 0.105) * G((h - 1.568) / 0.147) * S((z + 0.024) / 0.069)
            z += k * (0.025 + 0.015 * G((h - 1.68) / 0.026))
            z -= 0.023 * G((h - 1.782) / 0.049) * G((z - 0.234) / 0.056)
            h -= 0.022 * G((z - 0.234) / 0.061) * S((h - 1.743) / 0.061)
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((x - 0.107) / 0.07) * S((z - 0.005) / 0.064) * G((h - 1.62) / 0.118)
            z += k * (0.018 + 0.017 * G((h - 1.652) / 0.037) - 0.021 * G((h - 1.607) / 0.054))
            k = S((-x - 0.018) / 0.127) * S((z - 0.085) / 0.082) * G((h - 1.666) / 0.12)
            z += 0.032 * k
        if nome.startswith("Raiz"):
            z -= 0.051 * S((z - 0.154) / 0.074)
            h -= 0.056 * S((h - 1.7) / 0.068)
        if nome.startswith("gola"):
            h -= 0.038 * S((h - 1.002) / 0.128) * S((0.045 - z) / 0.098)
        if nome.startswith("camisa"):
            h -= 0.029 * S((h - 1.015) / 0.118) * S((0.026 - z) / 0.118)
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((x - 0.087) / 0.099)
            limite = np.interp(
                h,
                [1.49, 1.515, 1.545, 1.592, 1.635, 1.665, 1.68, 1.705],
                [0.054, 0.059, 0.062, 0.055, 0.059, 0.068, 0.085, 0.178],
            )
            # Retira as quinas no limite da têmpora e mantém a extremidade coberta.
            peso = S((h - 1.464) / 0.078) * S((1.714 - h) / 0.038)
            z -= np.logaddexp(0, (z - limite) / 0.012) * 0.012 * k * peso
            x += 0.019 * k * peso * G((z - 0.041) / 0.029)
        if nome.startswith("Face"):
            k = S((x - 0.04) / 0.112) * S((h - 1.639) / 0.069) * S((z - 0.025) / 0.107)
            x -= 0.027 * k
        if nome.startswith("Face"):
            k = S((h - 1.644) / 0.048) * S((z - 0.05) / 0.061) * S((x - 0.01) / 0.092)
            x -= 0.044 * k
            z -= 0.021 * k
        if nome.startswith(("01", "02", "03", "04", "05", "06", "07", "08")):
            base = frontal[sl]
            x[:] = base[:, 0]
            h[:] = base[:, 2]
            z[:] = -0.772 * base[:, 1]
            if nome.startswith(("03", "04")):
                z -= 0.086 * S((x - 0.045) / 0.117)
            if nome.startswith(("01", "02")):
                z -= 0.081 * S((x - 0.072) / 0.097) * S((h - 1.624) / 0.05)
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((-x - 0.045) / 0.113) * S((z - 0.023) / 0.094)
            z -= k * 0.052
        if nome.startswith(("01", "02")):
            h += 0.012 * G((h - 1.619) / 0.057)
            z += 0.014 * G((h - 1.702) / 0.029) * S((z - 0.233) / 0.064)
            z -= 0.017 * G((h - 1.632) / 0.029) * S((z - 0.205) / 0.081)
            k = S((x - 0.055) / 0.076) * G((h - 1.676) / 0.044)
            x += 0.056 * k
            h += 0.014 * k
        if nome.startswith(("03", "04")):
            k = G((z - 0.163) / 0.066) * S((x - 0.02) / 0.075)
            h -= 0.016 * k * G((h - 1.702) / 0.052)
            x += 0.019 * k
        if nome.startswith("08"):
            h += 0.043
            z -= 0.031
        if nome.startswith(("Coroa", "Têmpora", "01", "02", "03", "04")):
            k = S((h - 1.729) / 0.036)
            limite = np.interp(
                h,
                [1.71, 1.73, 1.75, 1.77, 1.79, 1.81, 1.827, 1.84, 1.855, 1.88],
                [0.316, 0.304, 0.273, 0.252, 0.218, 0.166, 0.158, 0.139, 0.101, 0.037],
            )
            z -= np.logaddexp(0, (z - limite) / 0.014) * 0.014 * k
        if nome.startswith("Face"):
            k = S((h - 1.518) / 0.129) * S((z - 0.164) / 0.071)
            z += 0.005 * k
            h += 0.002 * S((h - 1.54) / 0.124) * S((z - 0.133) / 0.047)
        if nome.startswith(("01", "02")):
            u = np.tile(np.linspace(0, 1, 164), 105)
            k = S((u - 0.07) / 0.255)
            z += k * (-perfil[sl, 1] - z)
            h += k * (perfil[sl, 2] - h)
            x += k * (perfil[sl, 0] - x) * (0.79 - 0.47 * G((u - 0.64) / 0.158))
        if nome.startswith(("03", "04")):
            h += 0.011 * G((h - 1.674) / 0.031) * S((x - 0.024) / 0.096)
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((-x - 0.049) / 0.136) * S((z - 0.006) / 0.061) * G((h - 1.593) / 0.127)
            z -= 0.066 * k
        if nome.startswith("08"):
            h += 0.04
            z -= 0.059
        if nome.startswith("Raiz"):
            # Auxiliares de câmera, recolhidos no interior do crânio.
            p[sl] = [0, 1.55, 0] + 0.25 * (p[sl] - [0, 1.55, 0])
        if nome.startswith(("01", "02")):
            x += 0.75 * (base[:, 0] - x) * S((1.705 - h) / 0.061)
            x += 0.018 * G((h - 1.645) / 0.038) * G((z - 0.242) / 0.036)
            k = S((x - 0.094) / 0.068)
            h += 0.28 * k * (base[:, 2] - h)
            h += 0.004 * k
            z += 0.018 * G((z - 0.156) / 0.039)
        if nome.startswith(("03", "04")):
            k = S((x - 0.018) / 0.095) * G((h - 1.711) / 0.043) * G((z - 0.16) / 0.081)
            x += 0.046 * k
            h -= 0.012 * k
            z += 0.03 * k
        if nome.startswith("Face"):
            k = S((x - 0.022) / 0.079) * S((h - 1.629) / 0.068) * S((z - 0.119) / 0.088)
            x -= 0.028 * k
            z -= 0.009 * k
            z += 0.005 * G((h - 1.607) / 0.046) * S((z - 0.18) / 0.061)
        if nome.startswith(("05", "06", "07")):
            x[:] = base[:, 0]
            h[:] = base[:, 2] + 0.012
            z[:] = -0.655 * base[:, 1]
        if nome.startswith(("Têmpora", "Coroa")):
            k = S((-x - 0.082) / 0.077) * S((z + 0.006) / 0.049) * G((h - 1.612) / 0.098)
            z -= 0.026 * k
        if nome.startswith(("Coroa", "Têmpora", "03", "04", "05", "06", "07")):
            z -= 0.018 * G((h - 1.821) / 0.022) * G((z - 0.165) / 0.044)

        if nome.startswith(("01", "02")):
            # A superfície retorna para a raiz por baixo da onda.
            k = S((x - 0.124) / 0.076)
            h += 0.011 * k * G((h - 1.664) / 0.052)
        if nome.startswith("07"):
            h += 0.049
            z -= 0.068
        if nome.startswith(("01", "02")):
            x += 0.035 * G((h - 1.653) / 0.041) * G((z - 0.186) / 0.045)
            h -= 0.01 * G((h - 1.65) / 0.051) * G((z - 0.239) / 0.067)
            z += 0.004 * G((z - 0.294) / 0.032)
        if nome.startswith("Face"):
            k = S((z - 0.145) / 0.081) * S((h - 1.617) / 0.058)
            z -= 0.04 * k
            x -= 0.04 * S((x - 0.019) / 0.115) * S((z - 0.129) / 0.055) * G((h - 1.661) / 0.045)
            z -= 0.012 * G((h - 1.592) / 0.041) * S((z - 0.209) / 0.072)
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((x - 0.112) / 0.086) * G((z - 0.053) / 0.024)
            z += k * (0.011 - 0.006 * G((h - 1.591) / 0.027))
            z += 0.014 * G((h - 1.827) / 0.024) * G((z - 0.144) / 0.056)
        if nome.startswith(("01", "02")):
            # Contato das duas ondas nas vistas frontal e de perfil.
            k = S((x - 0.01) / 0.072)
            x += 0.86 * (base[:, 0] - x) * k
            h += 0.59 * (base[:, 2] - h) * k
            k = G((z - 0.196) / 0.046) * G((h - 1.664) / 0.042)
            z -= 0.025 * k
            x += 0.019 * k
            z += 0.015 * G((x + 0.031) / 0.078) * G((h - 1.71) / 0.035)
            z += 0.028 * S((-x + 0.028) / 0.108) * G((h - 1.706) / 0.047)
        if nome.startswith("Face"):
            k = G((h - 1.679) / 0.051) * G((z - 0.177) / 0.056)
            x -= 0.043 * k * S((x - 0.016) / 0.083)
            z -= 0.017 * G((h - 1.612) / 0.057) * S((-x + 0.026) / 0.088) * S((z - 0.164) / 0.066)
            z += 0.008 * S((z - 0.234) / 0.047) * G((h - 1.577) / 0.054)
        if nome.startswith(("03", "04")):
            k = G((h - 1.69) / 0.036) * G((z - 0.177) / 0.058)
            h -= 0.013 * k
        if nome.startswith(("05", "06")):
            x -= 0.017 * S((1.717 - h) / 0.061)
            z -= 0.068 * S((1.736 - h) / 0.084)
        if nome.startswith(("01", "02")):
            k = G((x + 0.021) / 0.071) * G((h - 1.696) / 0.048)
            z += 0.055 * k
            u = np.tile(np.linspace(0, 1, 164), 105)
            k = S((0.68 - u) / 0.29)
            h += 0.44 * k * (base[:, 2] - h)
            h -= 0.005 * G((z - 0.227) / 0.071) * G((h - 1.632) / 0.044)
            limite = np.interp(
                h,
                [1.605, 1.625, 1.645, 1.669, 1.695, 1.708, 1.722, 1.733, 1.743, 1.753, 1.775, 1.799],
                [0.244, 0.278, 0.30, 0.307, 0.315, 0.317, 0.314, 0.304, 0.28, 0.267, 0.249, 0.182],
            )
            z -= np.logaddexp(0, (z - limite) / 0.008) * 0.008
        if nome.startswith("Face"):
            z += 0.009 * G((h - 1.59) / 0.062) * S((z - 0.203) / 0.069)
            k = S((h - 1.62) / 0.041) * G((x + 0.016) / 0.062)
            z -= 0.035 * k
            h -= 0.017 * k
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((x - 0.15) / 0.114) * G((z - 0.053) / 0.035)
            z += k * (0.007 - 0.006 * G((h - 1.592) / 0.032))
        if nome.startswith(("01", "02")):
            k = G((h - 1.686) / 0.044) * G((x + 0.009) / 0.068)
            x -= 0.052 * k
            h -= 0.005 * G((h - 1.631) / 0.037) * G((z - 0.238) / 0.044)
            k = G((h - 1.664) / 0.029) * G((z - 0.166) / 0.051)
            z -= 0.008 * k
            h += 0.008 * G((h - 1.637) / 0.039) * G((z - 0.18) / 0.045)
            # É a mesma superfície nos dois lados da curva.
            malha = p[sl].reshape(105, 164, 3)
            malha += 0.91 * (gaussian_filter1d(malha, 2.8, axis=1) - malha)
        if nome.startswith("Face"):
            k = G((h - 1.601) / 0.043) * S((z - 0.227) / 0.047)
            z -= 0.012 * k
        if nome.startswith(("Têmpora", "Coroa")):
            k = G((h - 1.538) / 0.068) * G((z - 0.037) / 0.064) * S((x - 0.164) / 0.073)
            z += 0.011 * k
        if nome.startswith(("01", "02")):
            k = G((x + 0.056) / 0.055) * G((h - 1.711) / 0.032)
            x -= 0.026 * k
            h -= 0.011 * k
            z += 0.004 * G((z - 0.296) / 0.052) * G((h - 1.668) / 0.041)
            h -= 0.008 * G((z - 0.246) / 0.043) * G((h - 1.623) / 0.037)
        if nome.startswith(("Coroa", "Têmpora")):
            z += 0.008 * G((h - 1.826) / 0.027) * G((z - 0.154) / 0.05)
        if nome.startswith(("01", "02")):
            h += 0.01 * G((x + 0.059) / 0.049) * G((h - 1.662) / 0.026)
            z -= 0.007 * G((z - 0.286) / 0.051) * G((h - 1.648) / 0.031)
            k = G((h - 1.636) / 0.035) * G((z - 0.236) / 0.041)
            h -= 0.006 * k
            z += 0.006 * k
            malha = p[sl].reshape(105, 164, 3)
            malha += 0.85 * (gaussian_filter1d(malha, 2.3, axis=0, mode="wrap") - malha)
        if nome.startswith(("Coroa", "Têmpora")):
            k = S((x - 0.154) / 0.076) * G((h - 1.535) / 0.039) * G((z - 0.052) / 0.038)
            z -= 0.006 * k
        if nome.startswith(("03", "04", "Coroa")):
            # A crista cobre a volta da onda. Mantém a tela do couro cabeludo por baixo.
            k = G((x - 0.059) / 0.081) * G((h - 1.731) / 0.043) * S((z - 0.097) / 0.08)
            h -= 0.037 * k
            z += 0.028 * k
        if nome.startswith(("01", "02")):
            k = G((x - 0.061) / 0.062) * G((h - 1.703) / 0.029)
            h += 0.019 * k
            h += 0.011 * G((h - 1.616) / 0.032) * G((z - 0.272) / 0.029)
            z -= 0.013 * G((h - 1.617) / 0.035) * G((z - 0.271) / 0.024)
            z += 0.006 * G((h - 1.677) / 0.029) * G((z - 0.292) / 0.025)
            h -= 0.009 * G((z - 0.235) / 0.027) * G((h - 1.619) / 0.033)
        if nome.startswith("Face"):
            z += 0.013 * G((h - 1.602) / 0.041) * S((z - 0.221) / 0.043)
        if nome.startswith("Arrepio"):
            h -= 0.064 * S((h - 1.774) / 0.114)
        if nome.startswith(("01", "02")):
            k = G((h - 1.616) / 0.041) * G((z - 0.229) / 0.063)
            h += 0.014 * k
            x -= 0.034 * k * S((x - 0.058) / 0.075)
            x += 0.012 * k * S((0.064 - x) / 0.067)
            z += 0.012 * k
            h += 0.009 * G((x + 0.055) / 0.048) * G((h - 1.663) / 0.037)
        if nome.startswith("Face"):
            k = S((h - 1.576) / 0.033) * S((z - 0.172) / 0.063)
            z -= 0.008 * k
            z += 0.005 * G((h - 1.539) / 0.038) * S((z - 0.203) / 0.069)
        if nome.startswith(("Coroa", "Têmpora")):
            k = G((h - 1.612) / 0.076) * S((x - 0.174) / 0.079) * G((z - 0.065) / 0.052)
            z -= 0.009 * k
        if nome.startswith(("01", "02")):
            # A curva inferior acompanha a superfície de contato com a testa.
            k = S((1.667 - h) / 0.047)
            limite = np.interp(
                z,
                [0.12, 0.143, 0.16, 0.183, 0.203, 0.23, 0.248, 0.267, 0.277, 0.29, 0.31],
                [1.676, 1.675, 1.664, 1.649, 1.634, 1.617, 1.615, 1.626, 1.636, 1.643, 1.66],
            )
            h += k * np.logaddexp(0, (limite - h) / 0.005) * 0.005
            malha = p[sl].reshape(105, 164, 3)
            malha += 0.8 * (gaussian_filter1d(malha, 2.1, axis=1) - malha)
        if nome.startswith("Face"):
            z += 0.011 * G((h - 1.594) / 0.042) * S((z - 0.217) / 0.054)
        if nome.startswith("Coroa"):
            # Fecha o anel do polo, antes aberto na vertical.
            topo = p[sl].reshape(165, 441, 3)
            centro = topo[0].mean(0)
            centro[1] += 0.004
            topo[:9] += S(1 - np.arange(9) / 9)[:, None, None] * (centro - topo[:9])
        if nome.startswith("Face"):
            k = G((h - 1.646) / 0.031) * G((z - 0.188) / 0.062)
            h += 0.005 * k
            z += 0.003 * k
            z -= 0.015 * G((h - 1.565) / 0.067) * S((z - 0.211) / 0.058)
        if nome.startswith(("01", "02")):
            z -= 0.004 * G((h - 1.644) / 0.034) * G((z - 0.194) / 0.039)
            h -= 0.004 * G((h - 1.634) / 0.031) * G((z - 0.222) / 0.034)
            z += 0.01 * G((h - 1.619) / 0.023) * G((z - 0.237) / 0.025)
