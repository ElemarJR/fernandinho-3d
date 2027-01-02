import { curva, uni, sub, cruz, S, ale } from './base.mjs';
// Mechas da frente em milímetros. A largura e o relevo afunilam
// por trajetórias distintas no retorno da onda.
const ondas = [
  [
    [-127, 1687, 222, 2],
    [-87, 1700, 311, 26],
    [-28, 1670, 324, 32],
    [43, 1627, 318, 34],
    [105, 1620, 301, 22],
    [154, 1649, 213, 10],
    [158, 1669, 165, 0],
  ],
  [
    [-125, 1688, 232, 0],
    [-81, 1737, 293, 20],
    [-4, 1732, 314, 29],
    [79, 1701, 309, 24],
    [147, 1687, 228, 29],
    [218, 1671, 75, 1],
  ],
  [
    [-125, 1696, 215, 0],
    [-78, 1776, 252, 17],
    [-15, 1792, 238, 24],
    [98, 1769, 211, 23],
    [191, 1736, 208, 9],
    [218, 1692, 88, 0],
  ],
  [
    [-108, 1688, 206, 0],
    [-141, 1725, 250, 20],
    [-187, 1702, 203, 34],
    [-211, 1656, 160, 20],
    [-209, 1618, 119, 10],
    [-194, 1605, 92, 0],
  ],
  [
    [-121, 1701, 166, 0],
    [-134, 1680, 159, 9],
    [-163, 1644, 131, 6],
    [-174, 1622, 81, 0],
  ],
  [
    [-100, 1684, 283, 1],
    [-54, 1663, 295, 14],
    [27, 1611, 285, 14],
    [84, 1608, 275, 7],
    [123, 1627, 232, 0],
  ],
];
export function mechas(ficha) {
  const P = [],
    I = [],
    C = [],
    N = 80,
    M = 38;
  for (const [ind, linha] of ondas.entries()) {
    const base = P.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        c = curva(linha, t),
        d = uni(sub(curva(linha, t + 0.003).slice(0, 3), curva(linha, t - 0.003).slice(0, 3)));
      const b = uni(cruz([0, 0, 1], d)),
        n = cruz(d, b);
      for (let j = 0; j <= M; j++) {
        const f = j / M,
          o = 2 * Math.PI * f,
          u = Math.cos(o),
          v = Math.sin(o);
        const fibra =
          0.83 +
          0.1 * Math.sin(123 * f + 2 * t) +
          0.06 * Math.sin(330 * f + 5 * t) +
          0.07 * ale(j + ind * 80);
        for (let k = 0; k < 3; k++)
          P.push(
            (c[k] -
              (k === 2 ? (ind === 4 ? 19 : ind === 2 ? 46 : ind === 3 ? 23 : 12) * S(0, 0.4, t) : 0) +
              Math.max(0.08, c[3]) * (u * b[k] + 0.86 * v * n[k] * fibra)) *
              0.001,
          );
        const h =
          (0.27 + 0.77 * S(-0.2, 0.86, v)) *
          (0.49 + 0.52 * S(0, 0.42, t)) *
          (0.66 + 0.35 * Math.sin(3 * u + 1.7 * t + ind * 0.4) ** 2) *
          fibra *
          (0.92 + 0.18 * ale(j));
        const x = P.at(-3),
          y = P.at(-2),
          ix = Math.round(281 + x / 0.002705),
          iy = Math.round(710 - y / 0.002705);
        const off = (iy * ficha.W + ix) * 3,
          [r, g, az] = ficha.d.subarray(off, off + 3);
        const a = 0.83 * S(16, 39, r - az) * S(224, 176, r) * S(168, 136, g) * S(-0.18, 0.25, v);
        for (const [k, c] of [r, g, az].entries())
          C.push(h * [0.47, 0.193, 0.093][k] * (1 - a) + a * (c / 255) ** 2.2 * (0.78 + 0.45 * h));
        if (j < M && i < N) {
          const a = base + i * (M + 1) + j,
            l = a + M + 1;
          I.push(a, a + 1, l, l, a + 1, l + 1);
        }
      }
    }
  }
  const A = Float32Array.from(P),
    d = A.map((v, i) =>
      i % 3 === 0 ? v * 0.054 : i % 3 === 1 ? 0.057 * S(0.045, 0.23, A[i + 1]) * S(1.76, 1.576, v) : 0,
    );
  // As mechas do sorriso se recolhem na expressão de repouso.
  const neutro = A.map((v, i) => {
    const f = Math.floor(i / 3 / ((N + 1) * (M + 1)));
    if (f === 4) return i % 3 === 1 ? 0.01 : i % 3 === 2 ? -0.072 : -v * 0.15;
    return i % 3 === 2 ? -0.104 : i % 3 === 1 ? d[i] : -v * 0.2;
  });
  const choque = A.map((v, i) => (i % 3 === 2 ? -0.136 : i % 3 === 1 ? -0.05 : -v * 0.27));
  return {
    P: A,
    C: Float32Array.from(C),
    I: Uint32Array.from(I),
    alvos: { neutro: { P: neutro }, arrepio: { P: choque } },
  };
}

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
