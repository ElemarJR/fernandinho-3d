// Contas e atalhos usados pelas peças da R48. Tudo em metros, na pose de repouso, com o personagem olhando para +Z.
export const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const S = (a, b, x) => {
  const k = limita((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const mix = (a, b, k) => a + (b - a) * k;
export const som = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vez = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const tam = (a) => Math.hypot(a[0], a[1], a[2]);
export const uni = (a) => {
  const l = tam(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const entre = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const ale = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}; // sorteio fixo, igual em toda geração
export const linear = (hex) =>
  [16, 8, 0].map((s) => {
    const c = ((hex >> s) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
// curva que passa pelos pontos
export function curva(ps, t) {
  const n = ps.length - 1,
    x = limita(t) * n,
    i = Math.min(n - 1, x | 0),
    f = x - i,
    p = (k) => ps[limita(k, 0, n)],
    a = p(i - 1),
    b = p(i),
    c = p(i + 1),
    d = p(i + 2);
  return b.map(
    (_, k) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * f +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f),
  );
}
export function normais(P, I) {
  const N = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3],
      u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]],
      v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]],
      n = cruz(u, v);
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) N[i + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l;
    N[i + 1] /= l;
    N[i + 2] /= l;
  }
  return N;
}
