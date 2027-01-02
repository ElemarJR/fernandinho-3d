// Coordenadas no espaço da cabeça, antes do skinning. As peças vizinhas
// partilham o mesmo campo de deslocamento em cada expressão.
import { S } from './base.mjs';
import { alisar } from './deforma.mjs';
const g = (x, r) => Math.exp(-((x / r) ** 2));
export function identidade(A, I, n, e) {
  const pele = n === 'cabeca',
    olho = n.startsWith('olho'),
    pal = n.startsWith('palpebra'),
    sobr = n.startsWith('sobrancelha'),
    dente = n.startsWith('dentes');
  const neutra = e === 'neutro',
    desafio = e === 'desafio',
    defesa = e === 'defesa',
    riso = ['frente', 'perfil', 'piscar', 'desafio', 'defesa', 'janelas'].includes(e);
  for (let i = 0; i < A.length; i += 3) {
    const x = A[i],
      a = Math.abs(x),
      s = Math.sign(x),
      y = A[i + 1],
      z = A[i + 2];
    const f = S(0.075, 0.196, z),
      b = (X, Y, rx, ry) => g(a - X, rx) * g(y - Y, ry);
    if (n.startsWith('orelha')) {
      if (!neutra) {
        A[i + 1] += 0.139 * (y - 1.376) - 0.032;
        A[i + 2] += 0.127 * (z + 0.065) + 0.009;
      }
      A[i] -= s * (0.006 + 0.011 * g(y - 1.293, 0.042) * S(-0.1, -0.012, z));
      continue;
    }
    if (pele) {
      // Continuidade da linha da mandíbula, garganta e têmporas.
      A[i + 2] += 0.014 * g(y - 1.059, 0.063) * g(z - 0.119, 0.061);
      A[i + 1] -= 0.012 * g(y - 1.083, 0.048) * g(z - 0.141, 0.058);
      A[i + 2] += 0.002 * b(0.145, 1.343, 0.067, 0.06) * f;
      A[i] += s * 0.007 * b(0.194, 1.425, 0.058, 0.078) * S(0.02, 0.138, z);
      if (neutra) {
        A[i] +=
          s *
          (0.008 * b(0.125, 1.192, 0.064, 0.065) * S(0.01, 0.138, z) +
            0.007 * g(y - 1.069, 0.075) * S(0.07, 0.145, a));
        A[i + 2] += 0.012 * b(0.087, 1.155, 0.055, 0.042) * f;
        A[i + 2] +=
          (-0.006 * g(y - 1.303, 0.024) + 0.013 * g(y - 1.224, 0.04) + 0.019 * g(y - 1.251, 0.024)) *
          g(a, 0.059) *
          f;
        A[i + 2] += 0.004 * b(0.041, 1.337, 0.02, 0.02) * f;
      }
      if (riso) {
        A[i] -= s * 0.012 * b(0.106, 1.119, 0.055, 0.055) * S(-0.012, 0.155, z);
        A[i + 2] += 0.007 * b(0.032, 1.136, 0.074, 0.05) * f;
        A[i + 2] += -0.004 * b(0.105, 1.32, 0.061, 0.044) * f;
        A[i + 2] -= 0.004 * b(0, 1.273, 0.061, 0.024) * S(0.211, 0.292, z);
        A[i + 2] += 0.003 * b(0.052, 1.344, 0.023, 0.027) * f;
        A[i + 2] -= 0.002 * b(0.068, 1.367, 0.02, 0.03) * f;
      }
    }
    if (e === 'susto' || e === 'carregar') {
      const susto = e === 'susto';
      if (pele) {
        A[i + 1] +=
          f *
          (0.008 * b(0.07, 1.219, 0.043, 0.054) -
            0.012 * b(0.104, 1.16, 0.036, 0.037) +
            0.009 * b(0.01, 1.105, 0.067, 0.042));
        A[i] += s * 0.012 * b(0.06, 1.215, 0.045, 0.047) * f;
        A[i + 2] += f * (0.014 * b(0.06, 1.085, 0.075, 0.063) - 0.008 * b(0.126, 1.317, 0.055, 0.033));
      }
      if (n === 'dentes_baixo') {
        A[i + 1] += susto ? 0.016 : -0.007;
        A[i + 2] += susto ? 0.006 : 0;
      }
      if (n === 'dentes_cima')
        A[i + 1] += (susto ? 0.005 : -0.008) + 0.009 * g(a, 0.029) + 0.006 * g(a - 0.054, 0.023);
      if (n === 'lingua') A[i + 1] -= 0.035;
      if (pele) {
        A[i + 1] +=
          f *
          (0.011 * b(0, 1.24, 0.053, 0.027) -
            0.014 * b(0.087, 1.246, 0.039, 0.036) +
            0.01 * b(0.091, 1.134, 0.04, 0.037));
        A[i + 2] -= 0.016 * b(0.027, 1.08, 0.077, 0.064) * f;
      }
      if (n === 'dentes_cima' && susto) A[i + 2] += 0.006;
      if (!susto && dente) {
        A[i + 1] += n === 'dentes_cima' ? 0.004 : -0.015;
        A[i + 2] -= 0.008;
      }
      if (olho) {
        A[i + 1] += susto ? 0.008 : 0.023;
        A[i + 2] += 0.006;
      }
      if (sobr) {
        A[i + 1] += 0.01 * g(a - 0.038, 0.05);
        A[i] += s * 0.014 * g(a - 0.04, 0.066);
      }
    }
    if (e === 'choque') {
      if (n === 'dentes_cima') {
        A[i + 1] += 0.016 + 0.013 * S(1.203, 1.258, y);
        A[i + 2] += 0.005 + 0.012 * S(1.204, 1.262, y);
      }
      if (n === 'lingua') {
        A[i + 1] += 0.012;
        A[i + 2] += 0.011;
      }
      if (sobr) A[i + 1] += 0.02 * g(a - 0.088, 0.073);
      if (pele) {
        A[i + 2] -= 0.011 * b(0.01, 1.115, 0.09, 0.06) * f;
        A[i + 1] -= 0.028 * b(0, 1.116, 0.111, 0.05) * f;
        A[i + 1] += 0.01 * b(0, 1.244, 0.106, 0.048) * f;
        A[i + 2] += 0.022 * b(0.054, 1.055, 0.093, 0.072) * g(z - 0.108, 0.083);
        A[i + 1] += -0.008 * b(0.111, 1.287, 0.043, 0.062) * f;
        A[i] += s * 0.01 * b(0.089, 1.195, 0.06, 0.062) * f;
      }
    }
    if (neutra && sobr) {
      A[i + 1] += 0.007 * g(a - 0.145, 0.035) - 0.004 * g(a - 0.062, 0.037) - 0.002 * s;
      A[i + 2] += 0.002 * g(a - 0.136, 0.057);
    }
    if (neutra && (pele || pal || olho)) {
      const orbita = b(0.109, 1.477, 0.058, 0.048) * f;
      A[i + 1] += orbita * (0.003 + (olho ? 0 : 0.14 * (y - 1.475)));
    }
    if (pele) {
      A[i + 2] -= 0.012 * g(y - 1.035, 0.039) * g(z - 0.131, 0.058);
      A[i + 1] += 0.008 * g(y - 1.078, 0.044) * g(z - 0.176, 0.06);
    }
    if (riso) {
      // O sorriso contrai os cantos e mostra só a faixa central da arcada.
      if (pele || dente || n === 'lingua') {
        const centro = 1.235 + 2.7 * a * a,
          w = f * S(0.184, 0.127, a) * g(y - centro, 0.088) * S(1.335, 1.288, y);
        const fecho = defesa ? 0.18 : desafio ? 0.25 : 0.115;
        A[i + 1] +=
          w *
          (-0.005 -
            (defesa ? 0.019 : 0.007) * S(0.036, 0.108, a) -
            0.001 * s * S(0.06, 0.124, a) -
            fecho * (y - centro));
        A[i] -= x * w * (desafio ? 0.058 : 0.018);
        if (dente) A[i + 2] += (defesa ? 0.002 : 0.001) * g(a - 0.092, 0.041);
        if (defesa) {
          A[i + 1] += w * (0.005 - 0.006 * S(0.05, 0.134, a));
          A[i + 2] += 0.009 * w * g(y - 1.18, 0.044);
        }
      }
      if (sobr) A[i + 1] -= 0.004 * g(a - 0.137, 0.055);
      if (pele || olho || pal || sobr) {
        const reg = S(1.361, 1.405, y) * S(1.577, 1.523, y) * S(0.006, 0.145, z);
        A[i + 1] += reg * (0.003 * g(a - 0.096, 0.064) - 0.005 * g(a - 0.159, 0.04));
        if (olho) A[i] -= 0.003 * s;
      }
      // Mesmo ajuste de inclinação no olho, boca, ponta nasal e pele.
      const giro = S(0.006, 0.167, z) * S(1.025, 1.124, y) * S(1.693, 1.533, y);
      A[i + 1] -= 0.037 * (z - 0.018) * giro;
      A[i + 2] += 0.037 * (y - 1.36) * giro;
    }
  }
  if (pele)
    alisar(
      A,
      I,
      (i) => {
        const x = Math.abs(A[i * 3]),
          y = A[i * 3 + 1],
          z = A[i * 3 + 2];
        return Math.max(
          (neutra ? 0.89 : 0) * g(y - 1.298, 0.066) * g(x, 0.048) * S(0.219, 0.274, z),
          0.81 * g(y - 1.129, 0.054) * S(0.046, 0.139, z),
          0.75 * g(y - 1.09, 0.05) * g(z - 0.127, 0.063),
          0.79 * g(x - 0.186, 0.031) * g(y - 1.242, 0.054) * g(z - 0.002, 0.055),
        );
      },
      24,
      0,
    );
}
