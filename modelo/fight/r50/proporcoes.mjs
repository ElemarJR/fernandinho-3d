// Correções no espaço comum das peças, antes da compressão. A posição final
// de cada expressão é calculada separadamente para preservar a articulação.
import { alisar } from './deforma.mjs';
import { S, normais, curva } from './base.mjs';
// Colunas da risca esquerda da têmpora à onda principal.
// Cada guia fixa a crista, a borda e o retorno ao couro cabeludo.
const risca = [
  [-250, 1550, 145, -233, 1486, 138, -215, 1486, 104],
  [-253, 1603, 169, -221, 1542, 164, -195, 1540, 116],
  [-252, 1651, 183, -213, 1602, 177, -183, 1599, 130],
  [-241, 1695, 194, -203, 1642, 198, -170, 1640, 141],
  [-218, 1721, 208, -194, 1684, 218, -184, 1666, 118],
  [-184, 1745, 222, -171, 1711, 240, -164, 1694, 121],
  [-144, 1755, 243, -140, 1726, 265, -136, 1706, 129],
  [-105, 1759, 274, -106, 1726, 289, -101, 1718, 127],
  [-66, 1752, 306, -64, 1704, 315, -59, 1663, 166],
  [-32, 1736, 321, -28, 1677, 318, -24, 1641, 188],
];
const g = (u, w) => Math.exp(-((u / w) ** 2));
export function ajustar(P, n, e) {
  const neutra = e === 'neutro',
    olho = n.startsWith('olho'),
    pele = n === 'cabeca';
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      a = Math.abs(x),
      s = Math.sign(x),
      y = P[i + 1],
      z = P[i + 2];
    if (n === 'cabelo') {
      P[i] *= 1 - 0.018 * g(y - 1.817, 0.042);
      P[i + 1] -= 0.033 * S(-0.064, -0.168, z) * S(1.34, 1.21, y);
      P[i + 2] -= 0.031 * S(0.14, 0.226, a) * S(0.008, 0.114, z) * S(1.639, 1.45, y);
      P[i + 2] += 0.018 * g(y - 1.69, 0.058) * S(0.156, 0.285, z);
      P[i] += s * 0.005 * g(y - 1.348, 0.053) * g(z - 0.036, 0.051);

      if (neutra) {
        P[i] *= 1 + 0.054 * S(1.36, 1.55, y);
        P[i + 1] += 0.049 * S(0.066, 0.258, z) * S(1.76, 1.565, y);
        P[i + 1] += 0.022 * g(x + 0.13, 0.063) * g(y - 1.671, 0.071) * S(0.133, 0.21, z);
        P[i + 1] -= 0.022 * g(x - 0.156, 0.029) * g(y - 1.627, 0.063) * S(0.118, 0.247, z);
        P[i] -= s * 0.028 * g(y - 1.718, 0.066) * S(0.173, 0.252, a);
        P[i + 1] -= 0.024 * g(x + 0.15, 0.028) * g(y - 1.79, 0.043);
        P[i + 1] += 0.004 * g(x - 0.075, 0.077) * g(y - 1.856, 0.037);
        P[i + 2] += 0.029 * g(y - 1.536, 0.108) * S(0.193, 0.242, a) * S(-0.04, 0.06, z);
        const temple = S(0.156, 0.234, a) * S(0.015, 0.14, z) * g(y - 1.546, 0.121);
        P[i] -= s * 0.017 * temple;
        P[i + 2] += 0.027 * temple;
        const fita = S(0.16, 0.238, a) * g(y - 1.511, 0.15);
        P[i] += s * (0.007 * fita + 0.006 * g(y - 1.408, 0.068) * S(0.133, 0.235, a));
        P[i + 1] -=
          0.019 * g(x + 0.192, 0.086) * g(y - 1.772, 0.059) +
          0.009 * g(x - 0.096, 0.078) * g(y - 1.86, 0.048);
        P[i + 1] += 0.004 * g(x - 0.01, 0.071) * g(y - 1.86, 0.051);
        P[i + 1] -= 0.011 * g(y - 1.74, 0.064) * S(0.06, 0.243, a);
        P[i + 1] += 0.007 * g(x + 0.101, 0.046) * g(y - 1.815, 0.041);
        P[i + 1] += 0.006 * g(x + 0.129, 0.058) * g(y - 1.666, 0.064) * S(0.16, 0.231, z);
        // Base da risca esquerda
        const raiz = g(x + 0.169, 0.063) * g(y - 1.702, 0.092) * S(-0.09, 0.02, z);
        P[i] -= 0.013 * raiz;
        P[i + 1] += 0.013 * raiz;
        const topete = g(x + 0.164, 0.052) * g(y - 1.67, 0.07) * S(0.074, 0.166, z);
        P[i + 1] -= 0.014 * topete;
        P[i + 2] += 0.023 * topete;
        P[i] -= 0.007 * topete;
        P[i + 2] += 0.012 * raiz;
        P[i] += s * 0.014 * S(0.198, 0.28, a) * g(y - 1.718, 0.054);
        P[i + 1] -= 0.006 * g(x - 0.175, 0.073) * g(y - 1.654, 0.053) * S(0.088, 0.209, z);
        P[i + 1] += 0.004 * g(x + 0.119, 0.064) * g(y - 1.657, 0.052) * S(0.117, 0.196, z);
        const borda = (i / 3) % 90;
        const volta = S(83, 89, borda) * S(1.51, 1.66, y) * S(0.018, 0.157, z);
        P[i] *= 1 - 0.13 * volta;
        P[i + 1] -= 0.022 * volta;
        P[i + 2] -= 0.095 * volta;
        const k = Math.floor(i / 270);
        if (k > 290 && k < 382) {
          const guia = curva(risca, (k - 290) / 92);
          const f = S(290, 308, k) * S(382, 361, k) * S(39, 71, borda);
          for (let l = 0; l < 3; l++) {
            const coords = [guia[l], guia[3 + l], guia[6 + l]];
            const v =
              borda < 69
                ? coords[0] + (coords[0] - coords[1]) * (69 - borda) * 0.043
                : borda < 84
                  ? coords[0] + ((coords[1] - coords[0]) * (borda - 69)) / 15
                  : coords[1] + (coords[2] - coords[1]) * S(84, 89, borda);
            const relevo =
              l === 2
                ? 0.014 * Math.sin(Math.PI * S(69, 84, borda))
                : l === 0
                  ? 0.012 * Math.sin(Math.PI * S(68, 87, borda))
                  : 0;
            // A dobra se fecha dentro da calota, inclusive na vista oposta.
            const interno = S(84, 89, borda) * S(301, 323, k) * S(371, 354, k);
            const visivel = S(71, 84, borda) * g(k - 334, 16);
            P[i + l] +=
              f *
              (v * 0.001 +
                relevo +
                visivel * [0.007, -0.003, 0.007][l] +
                interno * [0.041, -0.063, -0.063][l] -
                P[i + l]);
          }
        }
      }
      continue;
    }
    if (pele) {
      const pontaN = g(a, 0.057) * g(y - 1.323, 0.033) * S(0.27, 0.34, z);
      P[i + 2] += 0.022 * pontaN - 0.014 * g(a - 0.049, 0.025) * g(y - 1.307, 0.027) * S(0.282, 0.336, z);
      P[i + 1] += 0.006 * pontaN + 0.009 * g(a - 0.049, 0.028) * g(y - 1.3, 0.031) * S(0.25, 0.32, z);
      P[i] += s * 0.036 * g(y - 1.207, 0.094) * g(z + 0.083, 0.116) * S(0.04, 0.153, a);
      P[i + 1] -= 0.014 * g(y - 1.19, 0.094) * S(0.094, 0.192, a) * S(0.07, -0.023, z);
      P[i + 2] += 0.01 * g(y - 1.326, 0.024) * g(a - 0.051, 0.018) * S(0.238, 0.304, z);
      P[i + 2] -= 0.012 * g(y - 1.312, 0.053) * g(a, 0.039) * S(0.297, 0.346, z);
      const perfil = S(0.157, 0.285, z);
      // Apoio do lábio, columela e linha submandibular.
      P[i + 2] +=
        perfil *
        (-0.016 * g(y - 1.249, 0.014) * g(a, 0.081) +
          0.01 * g(y - 1.281, 0.021) * g(a, 0.062) -
          0.002 * g(y - 1.309, 0.023) * g(a, 0.036) +
          0.016 * g(y - 1.357, 0.042) * g(a - 0.045, 0.025));
      P[i + 1] += 0.014 * g(y - 1.085, 0.052) * S(0.078, 0.219, z) * (neutra ? 0.12 : 1);
      P[i + 2] += 0.011 * g(y - 1.117, 0.05) * g(a, 0.067) * perfil;
      P[i + 1] -= 0.018 * g(y - 1.101, 0.045) * g(z - 0.166, 0.055);
      const pesc = S(1.198, 1.033, y) * S(0.211, 0.12, z);
      P[i] += x * pesc * (0.083 + 0.088 * S(1.024, 1.086, y) + (neutra ? 0.22 : 0));
      const mandib = g(y - 1.2, 0.14) * S(0.069, 0.183, a);
      P[i] += s * (neutra ? 0.012 : 0.004) * mandib;
      P[i + 1] -= 0.002 * g(a - 0.09, 0.048) * g(y - 1.117, 0.055) * S(0.03, 0.15, z);
      P[i + 2] += 0.014 * g(a - 0.104, 0.067) * g(y - 1.139, 0.049) * S(0.05, 0.151, z);
    }
    if (pele) {
      P[i + 2] += 0.008 * g(y - 1.236, 0.076) * g(a - 0.114, 0.041) * S(0.096, 0.169, z);
      P[i + 2] -= 0.009 * S(1.16, 1.025, y) * S(0.216, 0.121, z);
      const frente = S(0.156, 0.275, z);
      const ponta = g(y - 1.318, 0.04) * g(a, 0.05) * frente;
      P[i + 1] -= 0.011 * ponta;
      P[i + 2] += 0.009 * ponta + 0.009 * g(a - 0.051, 0.019) * g(y - 1.334, 0.023) * frente;
      P[i + 2] += 0.01 * g(y - 1.28, 0.048) * g(a, 0.053) * frente;
      P[i + 2] -= 0.004 * g(y - 1.259, 0.017) * g(a, 0.071) * frente;
      P[i + 2] += 0.017 * g(y - 1.191, 0.041) * g(a, 0.057) * frente;
      P[i + 1] += 0.002 * g(y - 1.097, 0.057) * g(a, 0.062) * frente;
      P[i + 2] += 0.018 * g(y - 1.125, 0.05) * g(a, 0.075) * frente;
      P[i + 2] += 0.008 * g(y - 1.304, 0.062) * g(a - 0.148, 0.033) * S(0.08, 0.174, z);
    }
    if (pele) {
      const ponta = g(y - 1.327, 0.048) * g(a, 0.058),
        asa = g(y - 1.319, 0.029) * g(a - 0.054, 0.026);
      const volume =
        (neutra ? 0.294 : 0.286) + (neutra ? 0.071 : 0.063) * ponta + 0.032 * asa - 0.029 * (a / 0.086) ** 2;
      const w = 0.98 * S(0.248, 0.304, z) * S(1.267, 1.298, y) * S(1.396, 1.348, y) * S(0.091, 0.059, a);
      P[i + 2] += w * (volume - P[i + 2]);
      if (!neutra) {
        const labio = S(0.178, 0.291, z) * g(a, 0.072);
        P[i + 2] -= 0.006 * labio * g(y - 1.26, 0.016);
        P[i + 2] += 0.008 * labio * g(y - 1.28, 0.025);
        const sorriso = ['frente', 'perfil', 'piscar', 'desafio'].includes(e);
        if (sorriso) {
          const raio = S(0.24, 0.298, z) * g(a, 0.061);
          P[i + 2] +=
            raio * (-0.009 * g(y - 1.267, 0.017) - 0.01 * g(y - 1.201, 0.027) + 0.007 * g(y - 1.246, 0.01));
        }
        P[i + 1] += 0.004 * labio * g(y - 1.25, 0.015);
        P[i + 2] += 0.005 * labio * g(y - 1.207, 0.024);
        P[i + 1] += 0.006 * labio * g(y - 1.198, 0.014);
      }
    }
    if (e === 'susto' || e === 'carregar' || e === 'choque') {
      const susto = e === 'susto',
        carga = e === 'carregar';
      if (pele) {
        const b = S(0.105, 0.209, z);
        const peso = g(a - 0.093, 0.043) * g(y - 1.184, 0.072) * b;
        if (susto) {
          P[i + 1] +=
            b * (0.017 * g(y - 1.24, 0.03) * g(a, 0.088) + 0.008 * g(y - 1.121, 0.034) * g(a, 0.074));
          P[i + 1] -= 0.019 * peso;
          P[i] += s * 0.016 * g(y - 1.115, 0.069) * g(a - 0.067, 0.062) * b;
          P[i + 2] += 0.029 * g(y - 1.08, 0.057) * b;
          P[i + 2] -= 0.012 * g(y - 1.325, 0.044) * g(a, 0.06) * S(0.257, 0.302, z);
          P[i + 1] += 0.004 * g(y - 1.339, 0.041) * g(a, 0.057) * S(0.226, 0.307, z);
          P[i + 1] += 0.019 * g(a - 0.078, 0.024) * g(y - 1.235, 0.021) * b;
        } else if (carga) {
          P[i + 1] += 0.004 * g(y - 1.175, 0.072) * b;
          P[i + 1] -= 0.015 * g(a - 0.071, 0.041) * g(y - 1.247, 0.035) * b;
          P[i + 2] -= 0.024 * g(y - 1.155, 0.048) * b;
        } else {
          P[i + 2] += 0.024 * g(y - 1.074, 0.063) * b + 0.01 * g(y - 1.249, 0.027) * b;
          P[i + 2] += 0.014 * g(y - 1.026, 0.064) * b - 0.007 * g(y - 1.258, 0.023) * b;
          P[i + 1] += 0.01 * g(y - 1.15, 0.035) * b;
          P[i + 1] -= 0.034 * g(y - 1.066, 0.054) * S(0.083, 0.192, z);
          P[i + 2] += 0.027 * g(y - 1.093, 0.063) * S(0.141, 0.217, z);
          P[i + 1] -= 0.024 * g(y - 1.069, 0.066) * g(z - 0.128, 0.093);
          P[i + 2] -= 0.008 * g(y - 1.28, 0.019) * S(0.208, 0.294, z);
          P[i + 2] += 0.015 * g(y - 1.114, 0.052) * S(0.2, 0.264, z);
          P[i] += s * 0.022 * g(a - 0.066, 0.046) * g(y - 1.055, 0.067) * b;
          P[i + 1] -= 0.012 * g(y - 1.077, 0.042) * b;
          P[i + 1] += 0.019 * g(a - 0.071, 0.03) * g(y - 1.176, 0.047) * b;
          P[i + 1] -= 0.012 * g(y - 1.122, 0.041) * b;
          P[i] += s * 0.018 * g(a - 0.069, 0.067) * g(y - 1.115, 0.084) * b;
        }
        if (!carga) {
          P[i + 1] -= 0.012 * g(y - 1.078, 0.062) * b;
          P[i + 2] += (susto ? 0.022 : -0.011) * g(y - 1.068, 0.051) * b;
        }
      }
      if (susto || carga) {
        const o = g(a - 0.108, 0.071) * g(y - 1.434, 0.082) * S(0.105, 0.165, z);
        // A borda acompanha o globo também quando a órbita se expande.
        const palpebra = n.startsWith('palpebra');
        if (pele || olho || palpebra) {
          if (palpebra) P[i + 2] -= 0.015 + 0.017 * S(0.13, 0.17, a);
          if ((susto || carga) && pele) {
            const orbita = S(0.11, 0.179, z);
            P[i + 1] +=
              (0.007 + 0.014 * S(0.006, 0.035, Math.abs(a - 0.11))) *
              g(y - 1.465, 0.028) *
              g(a - 0.11, 0.052) *
              orbita;
            P[i + 1] -= 0.009 * g(y - 1.406, 0.023) * g(a - 0.11, 0.045) * orbita;
          }
          if (susto && olho) P[i + 2] += 0.001 * o;
          P[i + 1] += 0.36 * (y - 1.434) * o;
          P[i] += s * 0.29 * (a - 0.108) * o;
          if (olho) P[i + 2] -= 0.0005 * o;
        }
      }
    }
    if (e === 'defesa' || e === 'janelas') {
      if (pele) {
        if (e === 'defesa') {
          P[i + 1] += 0.007 * g(a - 0.109, 0.039) * g(y - 1.268, 0.055) * S(0.125, 0.211, z);
          P[i + 2] += 0.014 * g(y - 1.222, 0.038) * g(a, 0.079) * S(0.181, 0.261, z);
        }
        P[i + 1] -= (e === 'defesa' ? -0.002 : 0.009) * g(y - 1.26, 0.038) * S(0.173, 0.253, z);
        P[i + 2] += 0.006 * g(y - 1.361, 0.053) * S(0.075, 0.166, z);
      }
    }
    if (!neutra) {
      if (pele && ['desafio', 'frente', 'perfil', 'piscar'].includes(e)) {
        const canto = g(a - 0.117, 0.035) * g(y - 1.29, 0.046) * S(0.116, 0.203, z);
        P[i + 1] +=
          (0.008 + 0.005 * s) * canto - 0.005 * g(a, 0.046) * g(y - 1.25, 0.016) * S(0.215, 0.261, z);
        P[i] += s * 0.008 * canto;
        P[i + 2] -= 0.009 * canto;
        P[i + 2] += (0.015 + 0.008 * s) * g(a - 0.122, 0.051) * g(y - 1.37, 0.044) * S(0.086, 0.16, z);
      }
      if (e === 'desafio') {
        P[i + 1] += 0.024 * S(1.33, 1.4, y) * S(1.59, 1.5, y) * S(0.075, 0.17, z);
        if (olho) P[i + 1] += 0.004;
        if (pele) P[i + 1] -= 0.011 * g(y - 1.32, 0.047) * g(a, 0.05) * S(0.198, 0.29, z);
      }
      continue;
    }
    const face = pele ? S(0.036, 0.163, z) : 1;
    const orb = S(1.315, 1.404, y) * S(1.624, 1.511, y) * face;
    const campo = orb * S(0.22, 0.152, a);
    P[i + 1] += 0.036 * campo;
    P[i] += s * campo * S(0.003, 0.054, a) * (-0.009 + 0.141 * (a - 0.11));
    if (olho) {
      P[i] -= 0.0005 * s;
      P[i + 1] -= 0.0011;
      P[i + 2] += 0.0009;
      P[i] += 0.05 * s * (0.11 - a);
    }
    if (n.startsWith('sobrancelha')) {
      P[i + 1] -= 0.002 * g(a - 0.14, 0.078);
      P[i] -= s * 0.003;
      const v = ((i / 3) % 29) / 28 - 0.5;
      P[i + 1] += 0.006 * v * (1 - S(0.106, 0.181, a));
      P[i + 2] += 0.001;
    }
    if (n.startsWith('palpebra') || pele) {
      const orbe = g(a - 0.107, 0.077) * g(y - 1.425, 0.038) * S(0.132, 0.211, z);
      P[i + 1] -= 0.01 * orbe * S(1.442, 1.416, y);
      P[i + 2] += 0.003 * orbe;
      P[i + 1] += 0.006 * g(a - 0.137, 0.04) * g(y - 1.424, 0.021) * S(0.18, 0.225, z);
      P[i + 1] += 0.005 * g(a - 0.071, 0.04) * g(y - 1.441, 0.021) * S(0.18, 0.225, z);
      if (n.startsWith('palpebra')) {
        const u = ((i / 3) % 13) / 12;
        P[i + 2] -= 0.008 * (1 - u) * g(y - 1.418, 0.017);
        P[i + 2] -= 0.009 * g(a - 0.152, 0.014) * g(y - 1.427, 0.018);
      }
    }
    if (pele) {
      P[i] += x * (0.033 * g(y - 1.31, 0.219) * S(0.132, 0.205, a));
      P[i + 1] += (0.003 * g(y - 1.245, 0.036) - 0.003 * g(y - 1.33, 0.047)) * face;
      // Curva contínua do lóbulo à ponta do queixo.
      P[i] += s * (0.013 * g(y - 1.167, 0.088) + 0.005 * g(y - 1.226, 0.085)) * S(0.088, 0.175, a);
      P[i + 1] -= 0.006 * g(a - 0.096, 0.078) * g(y - 1.118, 0.065);
      P[i] -= 0.015 * x * g(y - 1.315, 0.097) * S(0.161, 0.22, a);
      P[i] -= 0.013 * x * g(y - 1.41, 0.07) * S(0.181, 0.225, a);
      P[i] += x * (0.224 * S(1.143, 1.067, y) - 0.041 * S(1.058, 0.986, y)) * S(0.242, 0.145, z);
      P[i] -= s * 0.017 * g(y - 1.187, 0.082) * S(0.12, 0.209, a);
      P[i] -= s * 0.007 * g(y - 1.129, 0.065) * S(0.101, 0.191, a);
      P[i + 1] -= 0.007 * g(a, 0.088) * g(y - 1.107, 0.065) * S(0.077, 0.176, z);
      P[i + 2] += 0.005 * g(a - 0.14, 0.06) * g(y - 1.16, 0.061) * S(0.01, 0.131, z);
      P[i] += 0.008 * S(1.312, 1.119, y);
      P[i] += x * 0.06 * S(1.17, 1.048, y) * S(0.208, 0.102, z);
      P[i + 1] -= 0.005 * g(a - 0.078, 0.044) * g(y - 1.118, 0.043) * S(0.102, 0.207, z);
      P[i + 2] += 0.011 * g(y - 1.115, 0.071) * S(0.187, 0.06, z) * S(-0.11, 0.085, z);
      P[i + 1] -= 0.022 * S(1.12, 1.035, y);
      P[i + 1] -= 0.032 * S(1.084, 1.019, y);
      P[i] *= 1 - 0.099 * S(1.083, 1.018, y);
      P[i + 2] -= 0.012 * S(1.085, 1.025, y) * S(0.04, 0.123, z);
      P[i + 1] += 0.007 * g(x + 0.151, 0.08) * g(y - 1.72, 0.061);
      P[i + 2] += 0.037 * g(x + 0.15, 0.079) * g(y - 1.66, 0.067) * S(0.06, 0.205, z);
      P[i + 2] -= 0.035 * g(y - 1.089, 0.042) * S(0.039, 0.164, z) * S(0.277, 0.159, z);
      P[i + 1] += 0.009 * g(y - 1.083, 0.053) * S(0.079, 0.169, z) * S(0.261, 0.19, z);
      P[i + 2] += 0.009 * g(y - 1.399, 0.017) * g(a - 0.111, 0.064) * S(0.184, 0.219, z);
      P[i + 1] -= 0.007 * g(a - 0.132, 0.041) * g(y - 1.145, 0.09) * S(0.052, 0.174, z);
      P[i + 2] += 0.002 * g(a - 0.114, 0.053) * g(y - 1.14, 0.066) * S(0.116, 0.205, z);
      P[i + 1] -= 0.001 * g(y - 1.411, 0.027) * g(a - 0.108, 0.048) * S(0.104, 0.188, z);
      P[i + 1] -= 0.01 * g(y - 1.094, 0.046) * S(0.133, 0.229, z);
      P[i + 2] += 0.013 * g(a - 0.075, 0.093) * g(y - 1.249, 0.063) * S(0.116, 0.225, z);
      // Relaxar o plano da bochecha.
      const bas = g(y - 1.25, 0.121) * S(0.111, 0.236, z);
      P[i + 2] +=
        bas * (0.011 * g(a - 0.104, 0.041) + 0.006 * g(a - 0.141, 0.043)) +
        0.006 * g(y - 1.31, 0.064) * g(a, 0.063) * face;
      P[i + 1] -= 0.001 * g(a - 0.104, 0.046) * g(y - 1.129, 0.066) * face;
    }
  }
}
// A pintura e a escultura usam a mesma silhueta final.
export function acabamentoCabelo(pos) {
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    const lateral = S(0.165, 0.235, Math.abs(x)) * S(1.61, 1.4, y);
    pos[i + 2] += 0.031 * lateral * S(-0.09, 0.03, z);
    pos[i + 1] += -0.013 * lateral * g(z - 0.022, 0.05);
    pos[i + 1] -= 0.004 * g(x - 0.081, 0.077) * g(y - 1.85, 0.031);
    pos[i + 1] += 0.019 * g(x + 0.129, 0.082) * g(y - 1.818, 0.058);
    pos[i + 2] -= 0.002 * g(y - 1.684, 0.059) * S(0.205, 0.296, z);
    pos[i + 2] += 0.028 * g(y - 1.639, 0.037) * S(0.212, 0.286, z);
    const topete = S(0.166, 0.281, z) * g(y - 1.691, 0.079);
    pos[i + 1] -= 0.01 * topete * g(x + 0.062, 0.083);
    pos[i + 2] += 0.011 * topete;
    // A franja retorna à têmpora em arco, com uma dobra sob a ponta.
    const t = S(0.139, 0.271, z) * g(y - 1.641, 0.06);
    pos[i + 1] += t * (0.031 * g(Math.abs(x) - 0.173, 0.066) - 0.005 * g(x - 0.059, 0.062));
    pos[i + 2] += t * (0.012 * g(x - 0.073, 0.095) - 0.026 * g(Math.abs(x) - 0.167, 0.051));
    const costeleta = S(0.175, 0.22, Math.abs(x)) * g(y - 1.379, 0.048) * g(z - 0.068, 0.06);
    pos[i + 1] -= 0.005 * costeleta;
    pos[i + 2] += 0.014 * costeleta;
    const base = S(0.165, 0.227, Math.abs(x)) * g(y - 1.37, 0.072) * g(z + 0.018, 0.059);
    pos[i + 1] -= 0.004 * base;
    pos[i + 2] += 0.01 * base;
    pos[i + 2] += 0.014 * S(-0.063, -0.214, z) * S(1.47, 1.19, y);
    pos[i + 2] += 0.023 * S(-0.193, -0.361, z) * g(y - 1.55, 0.182);
    // Pequeno relevo no sentido dos feixes, entre têmpora e nuca.
    const linha = y - 0.54 * z - 0.062 * Math.sin(9 * z + 0.6) + 0.014 * Math.sin(21 * y + 7 * z);
    const altura =
      (0.0026 * Math.sin(83 * linha) +
        0.0012 * Math.sin(144 * linha - 0.56) +
        0.0008 * Math.cos(249 * linha + 8 * y)) *
      S(0.159, 0.229, Math.abs(x)) *
      S(1.299, 1.52, y) *
      S(0.235, 0.117, z);
    pos[i] += Math.sign(x) * altura;
    pos[i + 2] += altura * z * 3;
    pos[i + 1] += altura * (y - 1.45) * 2;
    const arco = S(0.18, 0.295, z) * g(y - 1.672, 0.061);
    pos[i + 2] += 0.008 * arco;
    pos[i + 1] += 0.009 * arco * g(x - 0.034, 0.102);
    const nuca = S(-0.08, -0.2, z) * S(1.53, 1.2, y);
    pos[i + 2] += 0.052 * nuca - 0.012 * S(-0.15, -0.327, z) * S(1.31, 1.47, y);
    pos[i + 1] +=
      0.008 * nuca * Math.sin(52 * x + 21 * z) +
      0.006 * nuca * Math.sin(86 * x + 7 * z) +
      0.014 * g(x - 0.139, 0.069) * g(y - 1.798, 0.069);
    pos[i + 1] -= 0.014 * g(x + 0.161, 0.091) * g(y - 1.721, 0.058) * S(0.081, 0.169, z);
    pos[i + 2] += 0.011 * S(0.22, 0.31, z) * S(1.606, 1.68, y);
    pos[i] *= 1 - 0.032 * S(0.15, 0.28, Math.abs(x));
    pos[i + 1] -= 0.012 * S(0.158, 0.264, z) * S(1.793, 1.624, y);
    pos[i + 2] -= 0.006 * S(0.149, 0.284, z) * S(1.57, 1.677, y);
    pos[i + 2] -= 0.009 * S(-0.116, -0.288, z);
    const lado = g(x - 0.174, 0.055) * g(y - 1.663, 0.08) * S(0.084, 0.182, z);
    pos[i + 1] += 0.025 * lado;
    pos[i + 2] += 0.017 * lado;
    pos[i] += 0.012 * lado;
    pos[i + 1] -= 0.016 * g(y - 1.648, 0.042) * g(x - 0.154, 0.043);
    pos[i + 2] -= 0.005 * g(y - 1.663, 0.084) * g(x - 0.053, 0.104) * S(0.185, 0.312, z);
    pos[i + 1] -= 0.031 * S(-0.074, -0.176, z) * S(1.402, 1.14, y);
    pos[i + 1] -= 0.014 * g(y - 1.65, 0.042) * g(Math.abs(x) - 0.165, 0.035) * S(0.107, 0.197, z);
    pos[i] += Math.sign(x) * 0.016 * g(y - 1.371, 0.113) * S(-0.075, -0.163, z) * S(0.09, 0.18, Math.abs(x));
    pos[i + 2] += 0.027 * g(y - 1.214, 0.089) * g(z + 0.186, 0.103);
    pos[i + 1] += 0.011 * g(y - 1.376, 0.064) * S(0.15, 0.234, Math.abs(x)) * S(0.085, 0.022, z);
    pos[i + 1] += 0.015 * g(y - 1.776, 0.068) * g(x + 0.175, 0.071) * S(0.08, 0.22, z);
    pos[i + 1] += -0.003 * g(y - 1.405, 0.092) * S(0.19, 0.24, Math.abs(x));
  }
}
export function proporcoes(raiz, dado, doc) {
  for (const mesh of raiz.listMeshes()) {
    const nome = mesh.getName();
    if (!/^(cabeca|olho_|sobrancelha_|palpebra_|cabelo)/.test(nome)) continue;
    const p = mesh.listPrimitives()[0],
      pos = p.getAttribute('POSITION').getArray(),
      A = pos.slice(),
      nomes = mesh.getExtras().targetNames,
      I = p.getIndices().getArray();
    if (nome === 'cabelo') {
      p.addTarget(
        doc
          .createPrimitiveTarget('neutro')
          .setAttribute('NORMAL', dado('VEC3', new Float32Array(A.length)))
          .setAttribute('POSITION', dado('VEC3', new Float32Array(A.length))),
      );
      mesh.setExtras({ targetNames: [...nomes, 'neutro'] }).setWeights([0, 0]);
    }
    ajustar(pos, nome, nome === 'cabelo' ? 'neutro' : 'frente');
    if (nome === 'cabelo') acabamentoCabelo(pos);
    const N = p.getAttribute('NORMAL').getArray();
    N.set(normais(pos, I));
    p.listTargets().forEach((t, j) => {
      if (nome === 'cabelo' && mesh.getExtras().targetNames[j] === 'neutro') {
        const delta = t.getAttribute('POSITION').getArray();
        for (let i = 0; i < pos.length; i += 3) {
          const y = pos[i + 1],
            z = pos[i + 2],
            x = pos[i];
          delta[i + 1] =
            0.01 * S(1.56, 1.33, y) * S(0.19, 0.26, Math.abs(x)) -
            0.019 * g(x + 0.129, 0.042) * g(y - 1.71, 0.066) * S(0.12, 0.21, z);
        }
        const outro = normais(
          pos.map((v, i) => v + delta[i]),
          I,
        );
        t.getAttribute('NORMAL').setArray(outro.map((v, i) => v - N[i]));
        return;
      }
      const delta = t.getAttribute('POSITION').getArray();
      const Q = A.map((v, i) => v + delta[i]);
      const e = mesh.getExtras().targetNames[j];
      ajustar(Q, nome, e);
      if (nome === 'cabeca' && ['choque', 'susto', 'carregar'].includes(e))
        alisar(
          Q,
          I,
          (i) => {
            const a = Math.abs(Q[3 * i]),
              y = Q[3 * i + 1],
              z = Q[3 * i + 2];
            return Math.max(
              0.96 * g(a - 0.056, 0.082) * g(y - 1.31, 0.046) * S(0.195, 0.25, z),
              0.91 * g(y - 1.104, 0.085) * S(0.08, 0.164, z),
              0.95 * g(a - 0.09, 0.064) * g(y - 1.181, 0.053) * S(0.108, 0.188, z),
            );
          },
          36,
          -0.074,
        );
      if (nome === 'cabeca' && e === 'neutro') acabamento(Q, I);
      for (let i = 0; i < Q.length; i++) delta[i] = Q[i] - pos[i];
      const dn = t.getAttribute('NORMAL');
      if (dn) dn.setArray(normais(Q, I).map((v, i) => v - N[i]));
    });
  }
}

export function acabamento(Q, I) {
  alisar(
    Q,
    I,
    (i) => {
      const a = Math.abs(Q[3 * i]),
        y = Q[3 * i + 1],
        z = Q[3 * i + 2];
      return Math.max(
        0.98 * g(a - 0.126, 0.062) * g(y - 1.286, 0.099) * S(0.044, 0.185, z),
        0.95 * g(y - 1.147, 0.059) * S(0.014, 0.181, z),
        0.95 * g(a - 0.054, 0.044) * g(y - 1.429, 0.043) * S(0.114, 0.245, z),
      );
    },
    38,
    -0.08,
  );

  alisar(
    Q,
    I,
    (i) => {
      const x = Q[3 * i],
        y = Q[3 * i + 1],
        z = Q[3 * i + 2];
      return 0.91 * g(y - 1.249, 0.046) * S(0.157, 0.087, Math.abs(x)) * S(0.157, 0.223, z);
    },
    34,
    -0.06,
  );
  alisar(
    Q,
    I,
    (i) => {
      const x = Q[3 * i],
        y = Q[3 * i + 1],
        z = Q[3 * i + 2];
      return Math.max(
        0.99 * S(1.196, 1.111, y) * S(0.06, 0.142, z),
        0.98 * g(y - 1.397, 0.026) * g(Math.abs(x) - 0.113, 0.058) * S(0.123, 0.209, z),
      );
    },
    46,
    -0.04,
  );
}
