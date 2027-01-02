import { S, ale } from './base.mjs';
// Superfície contínua da concha à hélice, com retorno arredondado
// por trás da orelha até o interior da cabeça.
export function auricula(s) {
  const P = [],
    I = [],
    C = [],
    D = [],
    n = 112,
    m = 76;
  const g = (d, w) => Math.exp(-((d / w) ** 2));
  for (let j = 0; j <= m; j++) {
    const a = (0.0001 + (0.9998 * j) / m) * Math.PI,
      r = Math.sin(a),
      h = Math.cos(a);
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n,
        u = r * Math.cos(t),
        v = r * Math.sin(t);
      const y = 1.348 + 0.088 * v + 0.005 * u;
      const z = -0.064 + 0.076 * u * (1 + 0.123 * v) - 0.024 * v;
      const face = S(-0.02, 0.46, h);
      const helix = g(r - 0.815, 0.169) * S(-0.78, -0.16, v);
      const cav = g(u - 0.14, 0.38) * g(v + 0.03, 0.355);
      const bordo = g(r - 0.614, 0.135) * S(-0.62, 0.16, v);
      const anti =
        g(u + 0.209 - 0.55 * Math.max(0, v), 0.14) * g(v - 0.105, 0.36) +
        g(u + 0.216 + 0.37 * v, 0.114) * g(v - 0.31, 0.25) * S(0.08, 0.35, v);
      const trago = g(u - 0.42, 0.17) * g(v + 0.12, 0.14);
      const lobo = g(v + 0.635, 0.297) * g(u, 0.54);
      const x =
        0.22 +
        0.04 * h -
        0.026 * u +
        0.011 * v +
        face * (0.021 * helix - 0.017 * cav - 0.007 * bordo + 0.018 * anti + 0.026 * trago + 0.019 * lobo);
      const uniao = g(v + 0.72, 0.33) * S(0.24, 0.87, h);
      P.push(s * (x - 0.009 * uniao), y + 0.006 * uniao, z + 0.009 * uniao);
      // Gira a concha em torno da inserção da orelha sem projetar o trago.
      const lateral = x - 0.22 - 0.023 * trago * face;
      D.push(
        s * (0.216 + 0.87 * lateral - 0.014 * u + 0.003 * v + 0.012 * g(v + 0.68, 0.31) - x),
        -0.004,
        0.016 + 0.28 * lateral - 0.003 * u,
      );
      const tom =
        face * (0.43 * cav + 0.23 * bordo + 0.008 * helix - 0.19 * anti - 0.193 * trago) +
        0.125 * S(0.22, -0.8, h) +
        0.085 * g(h + 0.31, 0.2) +
        0.067 * g(u - 0.78, 0.195) * g(v + 0.22, 0.59);
      const ruido = 7 * (ale(j * n + i) - 0.5);
      for (const [k, c] of [240, 158, 125].entries())
        C.push(((c * (1 - tom * [0.57, 1, 1.17][k]) + ruido) / 255) ** 2.2);
      if (j < m) {
        const b = j * n + i,
          c = j * n + ((i + 1) % n);
        if (s === 1) I.push(b, c, b + n, c, c + n, b + n);
        else I.push(b, b + n, c, c, b + n, c + n);
      }
    }
  }
  const repouso = Float32Array.from(D);
  return {
    P: Float32Array.from(P),
    alvos: { neutro: { P: repouso } },
    C: Float32Array.from(C),
    I: Uint32Array.from(I),
  };
}
