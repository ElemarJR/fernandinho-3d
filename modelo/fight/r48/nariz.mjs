import { S, ale } from './base.mjs';
// Superfície contínua da ponta e das duas asas, com a volta das narinas
// para dentro da base. A boca e o dorso continuam na malha da face.
export function ponta() {
  const P = [],
    I = [],
    C = [],
    n = 96,
    m = 58;
  const g = (d, w) => Math.exp(-((d / w) ** 2));
  for (let j = 0; j <= m; j++) {
    const an = Math.PI * (0.0001 + (0.9998 * j) / m),
      r = Math.sin(an),
      h = Math.cos(an);
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n,
        u = r * Math.cos(t),
        v = r * Math.sin(t),
        a = Math.abs(u);
      const asa = g(a - 0.73, 0.25),
        baixo = g(v + 0.53, 0.19) * g(a - 0.57, 0.19) * S(0.05, 0.48, h);
      const x = 0.076 * u,
        y = 1.333 + 0.041 * v + 0.024 * S(0, 1, v) + 0.008 * a * a + 0.004 * asa + 0.005 * baixo;
      const z =
        0.297 +
        0.071 * h -
        0.022 * S(0.24, 0.86, v) -
        0.034 * a * a +
        0.015 * asa -
        0.006 * baixo -
        0.005 * g(a - 0.58, 0.15) * g(v - 0.19, 0.6);
      P.push(x, y, z);
      const tom =
        0.53 * baixo + 0.18 * S(0.11, -0.83, v) + 0.105 * asa - 0.049 * g(u, 0.29) * g(v - 0.19, 0.34);
      const ruido = 6 * (ale(i + j * n) - 0.5);
      for (const [k, c] of [247, 158, 126].entries())
        C.push(((c * (1 - tom * [0.63, 1, 1.22][k]) + ruido) / 255) ** 2.2);
      C.push(S(0.06, 0.51, h) * S(0.977, 0.58, v) * S(0.99, 0.76, a));
      if (j < m) {
        const b = j * n + i,
          c = j * n + ((i + 1) % n);
        I.push(b, b + n, c, c, b + n, c + n);
      }
    }
  }
  const A = Float32Array.from(P);
  const alvos = {};
  for (const [e, y, z] of [
    ['neutro', -0.001, -0.105],
    ['susto', -0.009, -0.002],
    ['choque', 0, -0.004],
    ['carregar', 0.004, 0],
    ['desafio', -0.012, 0],
  ]) {
    alvos[e] = { P: A.map((_, i) => (i % 3 === 1 ? y : i % 3 === 2 ? z : 0)) };
  }
  return { P: A, C: Float32Array.from(C), I: Uint32Array.from(I), alvos };
}
