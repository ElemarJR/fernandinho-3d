import { identidade } from './identidade.mjs';
import { S, normais } from './base.mjs';
import { alisar } from './deforma.mjs';
const g = (x, w) => Math.exp(-((x / w) ** 2));
// A arcada, a pele e os olhos usam coordenadas em metros antes do skinning.
// Perfil sagital e três planos laterais, em mm. A tangente contínua
// evita o degrau entre a asa nasal, o filtro e o arco do lábio.
const planos = [
  [1247, 314, 306, 291, 263],
  [1264, 317, 310, 297, 269],
  [1276, 318, 311, 296, 270],
  [1290, 312, 308, 298, 273],
  [1303, 315, 311, 307, 275],
  [1313, 346, 335, 330, 283],
  [1331, 370, 361, 341, 295],
  [1348, 373, 363, 342, 290],
  [1365, 363, 345, 321, 282],
  [1390, 333, 317, 280, 261],
  [1421, 302, 283, 255, 240],
  [1444, 292, 277, 251, 220],
  [1460, 293, 286, 248, 207],
];
function interp(A, t) {
  const i = Math.max(0, Math.min(A.length - 2, Math.floor(t))),
    u = Math.min(1, Math.max(0, t - i)),
    a = A[i],
    b = A[i + 1],
    v = (b - (A[i - 1] ?? a)) * 0.5,
    w = ((A[i + 2] ?? b) - a) * 0.5;
  return a + (v + (3 * (b - a) - 2 * v - w + (2 * (a - b) + v + w) * u) * u) * u;
}
function profundidade(x, y) {
  let i = 0;
  while (i < planos.length - 2 && planos[i + 1][0] < 1000 * y) i++;
  const t = i + (y * 1000 - planos[i][0]) / (planos[i + 1][0] - planos[i][0]);
  return (
    0.001 *
    interp(
      [1, 2, 3, 4].map((j) =>
        interp(
          planos.map((v) => v[j]),
          t,
        ),
      ),
      x / 0.025,
    )
  );
}
function expressao(A, I, n, e) {
  const pele = n === 'cabeca',
    sobr = n.startsWith('sobrancelha'),
    olho = n.startsWith('olho'),
    pal = n.startsWith('palpebra'),
    dente = n.startsWith('dentes');
  const riso = ['frente', 'desafio', 'perfil', 'piscar', 'defesa', 'janelas'].includes(e);
  for (let i = 0; i < A.length; i += 3) {
    const x = A[i],
      y = A[i + 1],
      z = A[i + 2],
      a = Math.abs(x),
      s = Math.sign(x);
    if (e === 'neutro') {
      if (pele) A[i + 2] += 0.015 * g(a - 0.089, 0.044) * g(y - 1.139, 0.042) * S(0.085, 0.168, z);
      continue;
    }
    if (n.startsWith('orelha')) {
      A[i] -= s * 0.005;
      A[i + 1] += 0.033;
      A[i + 2] += 0.003;
    }
    if (n === 'ponta' && riso) {
      A[i + 2] += 0.005;
      A[i + 1] -= 0.012;
      A[i] *= 1.035;
    }
    if (e === 'susto' || e === 'carregar') {
      if (sobr) {
        A[i] += s * 0.009 * S(0.158, 0.053, a);
        A[i + 1] += 0.009 * S(0.159, 0.064, a) - 0.006 * g(a - 0.122, 0.034);
      }
      if (pele) {
        const peso = S(0.091, 0.201, z);
        A[i + 1] -=
          peso *
          (0.019 * g(a - 0.088, 0.041) * g(y - 1.192, 0.064) + 0.018 * g(y - 1.089, 0.052) * g(a, 0.101));
        A[i + 1] -= 0.013 * g(y - 1.249, 0.023) * g(a, 0.039) * peso;
        A[i + 2] += 0.017 * g(y - 1.286, 0.08) * g(a - 0.098, 0.04) * peso;
        A[i + 1] -= 0.002 * g(y - 1.404, 0.021) * g(a - 0.12, 0.04) * peso;
      }
      if (olho) {
        A[i + 2] += 0.003;
        A[i + 1] += e === 'susto' ? 0.005 : -0.006;
      }
      if (pal) A[i + 2] -= 0.024;
      if (pele) {
        A[i + 1] -= 0.007 * g(y - 1.145, 0.043) * g(a - 0.071, 0.036) * S(0.124, 0.196, z);
        A[i + 2] += 0.013 * g(y - 1.091, 0.047) * g(a - 0.069, 0.046) * S(0.14, 0.217, z);
      }
      if (n === 'dentes_baixo') A[i + 1] -= e === 'susto' ? 0.024 : 0.008;
      if (e === 'carregar' && pele) {
        A[i + 1] -= 0.009 * g(y - 1.235, 0.054) * g(a - 0.097, 0.036) * S(0.15, 0.208, z);
        A[i + 1] -= 0.009 * g(y - 1.13, 0.042) * S(0.135, 0.201, z);
      }
    }
    if (e === 'choque') {
      if (pele) {
        A[i + 2] -= 0.022 * g(y - 1.074, 0.063) * S(0.11, 0.217, z);
        A[i + 1] += 0.006 * g(y - 1.097, 0.057) * S(0.025, 0.144, z);
        A[i + 2] += 0.009 * g(y - 1.39, 0.062) * g(a - 0.119, 0.059) * S(0.113, 0.192, z);
      }
      if (pele) {
        A[i + 2] += 0.025 * g(y - 1.153, 0.057) * g(a, 0.102) * S(0.096, 0.21, z);
        A[i + 2] += 0.01 * g(y - 1.093, 0.046) * S(0.126, 0.226, z);
        A[i + 1] += 0.011 * g(y - 1.029, 0.058) * S(0.074, 0.19, z);
        A[i + 2] += 0.018 * g(y - 1.376, 0.057) * g(a - 0.13, 0.065) * S(0.118, 0.17, z);
      }
      if (n === 'dentes_baixo') A[i + 2] -= 0.046;
      if (pal) A[i + 2] += 0.011;
      if (pal || pele) A[i + 1] += 0.008 * g(y - 1.435, 0.023) * g(a - 0.105, 0.033) * S(0.098, 0.163, z);
      if (n === 'dentes_cima') {
        A[i + 1] -= 0.016;
        A[i + 2] += 0.007;
      }
    }
    if (e === 'choque' && pele) {
      const q = S(0.127, 0.235, z) * S(1.172, 1.107, y) * S(0.166, 0.062, a);
      A[i + 2] +=
        q * (-0.009 * g(y - 1.076, 0.03) + 0.001 * g(y - 1.107, 0.032) - 0.014 * g(y - 1.013, 0.034));
      A[i + 1] += q * (0.013 * g(y - 1.016, 0.046) + 0.005 * g(y - 1.109, 0.02));
      A[i + 2] += 0.023 * g(y - 1.347, 0.052) * g(a - 0.106, 0.052) * S(0.074, 0.162, z);
    }
    if (e === 'carregar' && pele) {
      A[i + 2] += 0.017 * g(y - 1.245, 0.023) * S(0.201, 0.271, z) * g(a, 0.065);
      A[i + 1] += 0.004 * g(y - 1.225, 0.029) * S(0.201, 0.271, z) * g(a, 0.063);
      A[i + 2] += 0.014 * g(y - 1.167, 0.034) * S(0.129, 0.21, z);
    }
    if (e === 'susto' && (pele || dente)) {
      const w = S(0.093, 0.18, z) * S(1.3, 1.231, y);
      A[i] -= s * 0.009 * g(a - 0.096, 0.051) * g(y - 1.186, 0.065) * w;
      A[i + 1] += w * (0.002 * g(y - 1.119, 0.062) * g(a, 0.063) - 0.003 * g(y - 1.235, 0.048) * g(a, 0.045));
      if (pele) A[i + 1] -= 0.012 * g(y - 1.04, 0.054) * S(0.139, 0.214, z);
      if (n === 'dentes_baixo') A[i + 1] -= 0.011;
    }
    if (!riso) continue;
    const frente = S(0.079, 0.214, z);
    if (pele) {
      const base = S(0.073, 0.192, z);
      const queixo = g(y - 1.119, 0.066) * g(a, 0.117) * base;
      A[i + 2] += 0.01 * queixo - 0.016 * g(y - 1.153, 0.041) * g(a - 0.123, 0.076) * base;
      A[i + 1] -=
        (e === 'desafio' ? 0.012 : 0.024) * queixo +
        0.013 * g(y - 1.18, 0.062) * g(a - 0.148, 0.067) * S(0.098, -0.02, z);
      A[i] -= s * 0.012 * g(y - 1.164, 0.082) * S(0.109, 0.21, a);
      A[i + 1] += 0.024 * g(y - 1.083, 0.05) * g(z - 0.139, 0.059);
      A[i + 2] -= 0.023 * g(y - 1.091, 0.052) * S(0.24, 0.117, z) * S(-0.01, 0.098, z);
      const asa = g(y - 1.323, 0.034) * g(a - 0.05, 0.025);
      A[i + 2] += (0.019 * asa + 0.014 * g(y - 1.332, 0.037) * g(a, 0.045)) * S(0.232, 0.308, z);
      A[i + 2] += 0.014 * g(y - 1.39, 0.064) * g(a, 0.038) * frente;
      A[i + 1] -= 0.005 * g(y - 1.32, 0.034) * g(a, 0.059) * frente;
      const canto = g(a - 0.115, 0.046) * g(y - 1.284, 0.042) * S(0.075, 0.174, z);
      A[i + 2] -= 0.015 * canto;
      A[i + 1] -= 0.002 * canto;
      A[i] += s * 0.005 * canto;
      A[i + 1] += (-0.004 * g(a, 0.039) - 0.004 * g(a - 0.059, 0.033)) * g(y - 1.255, 0.021) * frente;
      A[i + 2] -= 0.012 * g(y - 1.267, 0.022) * g(a, 0.073) * frente;
      A[i + 2] += 0.015 * g(y - 1.203, 0.021) * g(a, 0.079) * frente;
      A[i + 2] += 0.015 * g(y - 1.358, 0.074) * g(a - 0.137, 0.069) * S(0.089, 0.173, z);
    }
    if (pele || pal || olho || sobr) {
      const o = S(1.345, 1.407, y) * S(1.635, 1.54, y) * S(0.052, 0.16, z);
      A[i + 1] += 0.006 * o;
      if (pal || pele) A[i + 1] += 0.28 * (y - 1.433) * g(y - 1.431, 0.042) * g(a - 0.118, 0.057) * o;
      if (olho) {
        A[i + 2] += 0.003;
        A[i] -= 0.006 * s;
      }
      if ((e === 'desafio' || e === 'janelas') && (pele || pal))
        A[i + 1] += (0.012 * g(y - 1.41, 0.018) - 0.008 * g(y - 1.464, 0.014)) * o;
      if (sobr) {
        const v = ((i / 3) % 29) / 28 - 0.5;
        A[i + 1] += 0.006 * v - 0.005 * S(0.09, 0.04, a) + 0.005 * S(0.096, 0.166, a);
        A[i + 2] += 0.003;
      }
      if (pal) A[i + 2] -= 0.005 + 0.006 * S(0.126, 0.158, a);
    }
    if (dente) {
      A[i + 2] -= 0.008 * g(a, 0.055);
      A[i + 1] -= 0.012 * g(a, 0.064);
      A[i + 2] += 0.015 * S(0.067, 0.106, a) + 0.011 * S(0.094, 0.116, a);
    }
    // A linha da boca sobe menos bruscamente na vista lateral.
    if (pele || dente) {
      const arco = g(y - 1.275, 0.054) * S(0.068, 0.118, a) * S(0.075, 0.161, z);
      A[i + 1] -= 0.004 * arco;
      A[i + 2] -= 0.004 * arco;
    }
    // Inclina o plano facial sem mover a base do pescoço.
    const giro = S(0.042, 0.205, z) * S(1.046, 1.13, y) * S(1.664, 1.528, y);
    A[i + 1] += 0.051 * (z - 0.073) * giro;
    A[i + 2] -= 0.051 * (y - 1.366) * giro;
  }
  // A borda da boca acompanha o arco da bochecha, sem projetar os
  // molares através da pele. A compressão é diferente em cada reação.
  for (let i = 0; i < A.length; i += 3) {
    const a = Math.abs(A[i]),
      s = Math.sign(A[i]),
      y = A[i + 1],
      z = A[i + 2],
      frente = S(0.094, 0.21, z);
    if (riso && pele) {
      const canto = g(a - 0.094, 0.032) * g(y - 1.262, 0.038) * S(0.138, 0.231, z);
      const meio = 1.226 + 3.12 * a * a;
      A[i + 1] += 0.002 * Math.tanh((y - meio) / 0.014) * canto;
      A[i + 2] -= 0.005 * canto;
      A[i + 1] += 0.013 * g(a - 0.144, 0.048) * g(y - 1.345, 0.056) * frente;
      A[i + 2] += 0.013 * g(a - 0.147, 0.047) * g(y - 1.355, 0.052) * frente;
      A[i + 2] -= 0.008 * g(a, 0.049) * g(y - 1.254, 0.015) * S(0.217, 0.288, z);
    }
    if (riso && dente) {
      A[i] += s * 0.003 * S(0.068, 0.116, a) * S(0.253, 0.194, z);
      A[i + 2] -= 0.009 * S(0.057, 0.097, a);
    }
    if (e === 'susto' && pele) {
      A[i] += s * 0.014 * g(a - 0.084, 0.05) * g(y - 1.083, 0.059) * frente;
      A[i + 1] -= 0.019 * g(a - 0.108, 0.026) * g(y - 1.186, 0.052) * frente;
      A[i + 1] += 0.011 * g(a - 0.06, 0.029) * g(y - 1.235, 0.039) * frente;
    }
    if (e === 'carregar' && pele) {
      A[i + 2] -= 0.018 * g(y - 1.178, 0.019) * g(a, 0.089) * frente;
      A[i + 2] += 0.015 * g(y - 1.122, 0.047) * g(a, 0.091) * frente;
      A[i + 1] -= 0.007 * g(y - 1.179, 0.024) * g(a, 0.071) * frente;
      A[i + 2] += 0.008 * g(y - 1.248, 0.033) * g(a, 0.071) * frente;
      A[i + 2] -= 0.008 * g(y - 1.215, 0.016) * g(a, 0.045) * frente;
      A[i + 1] += 0.011 * g(y - 1.41, 0.032) * g(a - 0.107, 0.052) * frente * Math.tanh((y - 1.431) / 0.016);
    }
    if (e === 'choque' && pele) {
      A[i + 2] += 0.012 * g(y - 1.064, 0.041) * g(a, 0.106) * frente;
      A[i + 1] += 0.011 * g(y - 1.035, 0.052) * g(a, 0.153) * frente;
      A[i + 1] += 0.021 * g(y - 1.354, 0.051) * g(a - 0.125, 0.052) * frente;
      A[i + 2] += 0.012 * g(y - 1.161, 0.048) * g(a - 0.084, 0.034) * frente;
    }
    if (e === 'choque' && n === 'dentes_cima') A[i + 1] -= 0.012 * g(a, 0.074);
    if (e === 'neutro' && pele) {
      A[i + 1] -= 0.008 * g(a - 0.071, 0.067) * g(y - 1.134, 0.042) * frente;
      A[i + 2] += 0.008 * g(a - 0.081, 0.048) * g(y - 1.137, 0.056) * frente;
    }
  }
  if (pele && e === 'choque')
    alisar(A, I, (i) => 0.95 * S(1.17, 1.1, A[3 * i + 1]) * S(0.062, 0.177, A[3 * i + 2]), 39, 0);
  if (pele && e === 'susto')
    alisar(A, I, (i) => 0.78 * g(A[3 * i + 1] - 1.158, 0.089) * S(0.138, 0.233, A[3 * i + 2]), 13, 0);
  if (pele && e === 'carregar')
    alisar(A, I, (i) => 0.88 * g(A[3 * i + 1] - 1.157, 0.047) * S(0.144, 0.218, A[3 * i + 2]), 32, 0);
  if (pele && e === 'carregar')
    alisar(
      A,
      I,
      (i) => 0.9 * g(A[3 * i + 1] - 1.244, 0.025) * g(A[3 * i], 0.085) * S(0.188, 0.26, A[3 * i + 2]),
      18,
      0,
    );
  if (pele && riso)
    alisar(
      A,
      I,
      (i) => {
        const a = Math.abs(A[3 * i]),
          y = A[3 * i + 1],
          z = A[3 * i + 2];
        return Math.max(
          0.95 * g(y - 1.133, 0.073) * S(0.045, 0.15, z),
          0.96 * g(y - 1.349, 0.044) * g(a - 0.109, 0.079) * S(0.125, 0.199, z),
          0.92 * g(y - 1.32, 0.043) * g(a, 0.067) * S(0.26, 0.326, z),
        );
      },
      23,
      -0.04,
    );
  if (pele && riso)
    for (let i = 0; i < A.length; i += 3) {
      const a = Math.abs(A[i]),
        y = A[i + 1],
        z = A[i + 2];
      const w = S(0.217, 0.281, z) * S(1.235, 1.26, y) * S(1.466, 1.428, y) * S(0.084, 0.059, a);
      if (w > 0) A[i + 2] += w * (profundidade(a, y) - z + 0.018 * g(y - 1.337, 0.029) * g(a - 0.051, 0.019));
      A[i + 2] += 0.011 * g(y - 1.346, 0.072) * g(a - 0.151, 0.067) * S(0.083, 0.191, z);
      A[i + 2] -= 0.018 * g(y - 1.19, 0.032) * g(a, 0.067) * S(0.214, 0.29, z);
      A[i + 1] -=
        (e === 'janelas' ? 0.003 : e === 'desafio' ? 0.005 : 0.011) *
        g(y - 1.215, 0.028) *
        g(a, 0.113) *
        S(0.22, 0.29, z);
      A[i + 1] -= 0.014 * g(y - 1.111, 0.034) * g(z - 0.246, 0.06);
      A[i + 2] -= 0.018 * g(y - 1.096, 0.034) * g(z - 0.172, 0.053);
    }
  if (pele && riso)
    alisar(
      A,
      I,
      (i) => 0.97 * g(A[3 * i + 1] - 1.335, 0.042) * g(A[3 * i], 0.081) * S(0.215, 0.286, A[3 * i + 2]),
      42,
      -0.04,
    );
  // Dissipa o ressalto do dorso na transição para a glabela no sorriso inclinado.
  if (pele && e === 'desafio')
    alisar(
      A,
      I,
      (i) => 0.94 * g(A[3 * i + 1] - 1.401, 0.037) * g(A[3 * i], 0.044) * S(0.22, 0.263, A[3 * i + 2]),
      42,
      0,
    );
  // Arredonda a borda livre do lábio sem alisar a superfície dos dentes.
  if (pele && (riso || e === 'carregar')) {
    const nivel = riso ? 1.254 : 1.226;
    alisar(
      A,
      I,
      (i) => 0.89 * g(A[3 * i + 1] - nivel, 0.024) * g(A[3 * i], 0.063) * S(0.21, 0.284, A[3 * i + 2]),
      28,
      0,
    );
    for (let i = 0; i < A.length; i += 3) {
      const a = Math.abs(A[i]),
        y = A[i + 1],
        z = A[i + 2];
      const w = S(0.201, 0.291, z) * g(a, 0.062);
      A[i + 2] -= (riso ? 0.006 : 0.017) * w * g(y - nivel, 0.013);
      A[i + 2] += 0.006 * w * g(y - nivel - 0.021, 0.016);
      A[i + 1] += 0.005 * w * g(y - nivel, 0.014);
    }
  }
  if (riso)
    for (let i = 0; i < A.length; i += 3) {
      const y = A[i + 1],
        z = A[i + 2],
        w = S(1.006, 1.164, y) * S(1.71, 1.51, y);
      if (pele) {
        // A malha continua por trás da ponta, inclusive nos dois perfis.
        A[i + 2] -= 0.34 * S(1.288, 1.318, y) * S(1.38, 1.353, y) * Math.max(0, z - 0.344);
        A[i + 2] += 0.006 * g(y - 1.334, 0.026) * g(A[i], 0.043) * S(0.212, 0.313, z);
        A[i + 1] += (e === 'desafio' ? 0.006 : 0.005) * g(y - 1.098, 0.049) * S(0.079, 0.217, z);
      }
      A[i + 1] += 0.021 * w * z;
      A[i + 2] -= w * (0.021 * (y - 1.4) + 0.008 * S(0.16, 0.292, z));
    }
}
export function perfil(raiz) {
  for (const mesh of raiz.listMeshes()) {
    const n = mesh.getName();
    if (!/^(cabeca|sobrancelha_|olho_|palpebra_|dentes_|lingua|ponta|orelha_)/.test(n)) continue;
    const p = mesh.listPrimitives()[0],
      I = p.getIndices().getArray(),
      P = p.getAttribute('POSITION').getArray(),
      A = P.slice(),
      N = p.getAttribute('NORMAL').getArray();
    expressao(P, I, n, 'frente');
    identidade(P, I, n, 'frente');
    N.set(normais(P, I));
    p.listTargets().forEach((t, j) => {
      const D = t.getAttribute('POSITION').getArray(),
        Q = A.map((v, i) => v + D[i]);
      expressao(Q, I, n, mesh.getExtras().targetNames[j]);
      identidade(Q, I, n, mesh.getExtras().targetNames[j]);
      for (let i = 0; i < Q.length; i++) D[i] = Q[i] - P[i];
      const dn = t.getAttribute('NORMAL');
      if (dn) dn.setArray(normais(Q, I).map((v, i) => v - N[i]));
    });
  }
}
