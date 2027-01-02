import { curva, uni, sub, cruz, S, ale } from './base.mjs';
// Mechas da risca e da ponta direita. Os anéis seguem a tangente,
// com seção achatada e ponta afilada em cada fio.
export function franja(ref, couro) {
  const P = [],
    Q = [],
    I = [],
    C = [];
  const linhas = [
    [
      [-124, 1751, 154, 1],
      [-144, 1733, 224, 9],
      [-139, 1715, 255, 6],
      [-148, 1686, 258, 4],
      [-166, 1659, 246, 2],
      [-182, 1646, 218, 0.1],
    ],
    [
      [84, 1718, 249, 0.1],
      [136, 1705, 276, 16],
      [163, 1689, 267, 18],
      [177, 1669, 256, 12],
      [180, 1650, 251, 5],
      [176, 1631, 241, 4],
      [168, 1620, 230, 0.1],
    ],
    [
      [156, 1703, 200, 1],
      [185, 1698, 203, 14],
      [208, 1665, 153, 17],
      [220, 1615, 132, 15],
      [227, 1558, 113, 7],
      [235, 1502, 73, 0.2],
    ],
  ];
  const n = 82,
    m = 32;
  for (const j of [2, 1, 0]) {
    const q = linhas[j];
    const off = P.length / 3;
    const alturas = [];
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = curva(q, i / n);
      let fundo = z;
      try {
        fundo = Math.max(z, couro.frente(x / 1000, y / 1000)[2] * 1000 + 2);
      } catch {}
      alturas.push(fundo);
    }
    for (let l = 0; l < 16; l++) {
      const a = alturas.slice();
      for (let i = 1; i < n; i++) alturas[i] = (a[i - 1] + a[i] * 2 + a[i + 1]) * 0.25;
    }
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        c = curva(q, t),
        d = uni(sub(curva(q, t + 0.002).slice(0, 3), curva(q, t - 0.002).slice(0, 3))),
        b = uni(cruz([0, 0, 1], d)),
        a = cruz(d, b);
      for (let k = 0; k <= m; k++) {
        c[2] = alturas[i];
        const v = (k * 2 * Math.PI) / m,
          f = Math.cos(v),
          h = Math.sin(v),
          r = c[3] * (0.98 + 0.04 * Math.sin(v * 9 + 3 * t));
        for (let l = 0; l < 3; l++) {
          const p = l === 0 ? c[0] * 0.0004 : l === 1 ? 1.65 : 0.054;
          P.push(p + 0.00005 * (b[l] * f + a[l] * h));
          Q.push(0.001 * (c[l] + r * (b[l] * f + 0.56 * a[l] * h)) - P.at(-1));
        }
        const val =
          (0.54 + 0.44 * S(-0.41, 0.9, h)) *
          (0.81 + 0.18 * Math.sin(5 * f + 6 * t) + 0.054 * Math.sin(19 * f + 7 * t) + 0.046 * ale(k)) *
          (j === 2 ? 0.82 : 1);
        const index =
          (Math.round(501 + 437 * (1.873 - Q.at(-2) - P.at(-2))) * ref.W +
            Math.round(748.5 + 437 * (Q.at(-3) + P.at(-3)))) *
          3;
        const tom = S(226, 177, ref.d[index]) * S(12, 39, ref.d[index] - ref.d[index + 2]);
        for (const [l, b] of [0.337, 0.121, 0.051].entries())
          C.push(b * val * (1 - tom) * 0.83 + tom * (ref.d[index + l] / 255) ** 2.2 * (0.84 + 0.29 * val));
        C.push(S(0, 0.29, t) * S(1, 0.6, t) * S(-0.17, 0.71, h) * (0.71 + 0.26 * tom));
        if (i < n && k < m) {
          const u = off + i * (m + 1) + k,
            v = u + m + 1;
          I.push(u, u + 1, v, v, u + 1, v + 1);
        }
      }
    }
  }
  return {
    P: Float32Array.from(P),
    C: Float32Array.from(C),
    I: Uint32Array.from(I),
    alvos: { neutro: { P: Float32Array.from(Q) } },
  };
}
