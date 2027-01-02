// Guias sobre o volume existente. Cada linha segue a calota mesmo após
// deformações da silhueta. A distância angular interpola as amostras vizinhas.
import { curva, S, uni, cruz, sub, som, esc, ale } from './base.mjs';
import { C, N, M, DOBRA } from './cabelo.mjs';
export function ondas(cabelo, ref) {
  const d = [],
    r = [],
    P = [],
    I = [],
    Cores = [];
  for (let i = 0; i < N; i += 2)
    for (let j = 1; j <= M; j += 2) {
      const k = 3 * (i * (M + DOBRA + 1) + j),
        p = sub(cabelo.subarray(k, k + 3), C);
      d.push(uni(p));
      r.push(Math.hypot(...p));
    }
  function superficie(e) {
    let w = 0,
      s = 0;
    for (let i = 0; i < r.length; i++) {
      const v = esc(d[i], e) - 0.993;
      if (v > 0) {
        const a = v ** 3;
        w += a;
        s += a * r[i];
      }
    }
    return w ? s / w : 0;
  }
  const guias = [
    // A onda retorna da risca até a costeleta.
    [
      [-112, 1715, 223, 1],
      [-171, 1719, 210, 20],
      [-231, 1682, 173, 33],
      [-253, 1619, 132, 31],
      [-246, 1577, 110, 18],
      [-223, 1565, 104, 1],
    ],
    [
      [-103, 1723, 242, 1],
      [-152, 1754, 233, 19],
      [-220, 1741, 165, 31],
      [-268, 1660, 102, 26],
      [-279, 1575, 70, 18],
      [-241, 1452, 51, 1],
    ],
    [
      [-136, 1730, 206, 2],
      [-189, 1753, 121, 26],
      [-256, 1719, 60, 39],
      [-291, 1610, -28, 38],
      [-279, 1535, -58, 16],
      [-243, 1479, -110, 1],
    ],
    [
      [-114, 1717, 225, 1],
      [-68, 1727, 282, 26],
      [12, 1676, 298, 30],
      [109, 1654, 278, 29],
      [162, 1667, 237, 15],
      [177, 1613, 192, 1],
    ],
    [
      [-129, 1719, 209, 2],
      [-68, 1784, 244, 27],
      [46, 1769, 271, 40],
      [172, 1725, 201, 34],
      [238, 1685, 138, 19],
      [255, 1612, 82, 1],
    ],
    [
      [-119, 1735, 193, 1],
      [-38, 1820, 162, 30],
      [84, 1819, 149, 37],
      [204, 1754, 100, 39],
      [276, 1663, 45, 33],
      [284, 1547, -14, 15],
      [244, 1464, -110, 1],
    ],
    [
      [-105, 1762, 152, 1],
      [-38, 1840, 89, 25],
      [96, 1844, 44, 38],
      [215, 1762, -3, 43],
      [279, 1634, -97, 37],
      [255, 1505, -146, 9],
      [210, 1438, -171, 1],
    ],
    [
      [124, 1716, 231, 1],
      [201, 1695, 173, 20],
      [243, 1615, 131, 29],
      [266, 1555, 87, 29],
      [252, 1497, 50, 13],
      [222, 1414, 51, 1],
    ],
    [
      [154, 1685, 217, 1],
      [204, 1612, 172, 16],
      [233, 1550, 134, 26],
      [254, 1493, 98, 20],
      [245, 1418, 81, 1],
    ],
  ];
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const a = j / 4,
        k = s > 0 ? 1 : -1;
      guias.push([
        [-100, 1798, 56 - 55 * j, 1],
        [k * (32 + 42 * j), 1863 - 28 * j, -63 - 25 * j, 35],
        [k * (98 + 164 * a), 1778 - 51 * j, -202 + 10 * j, 43],
        [k * (79 + 179 * a), 1611 - 38 * j, -326 + 31 * j, 45],
        [k * (46 + 130 * a), 1442 - 23 * j, -335 + 24 * j, 35],
        [k * (11 + 33 * j), 1295 - 9 * j, -256 + 13 * j, 21],
        [k * (8 + 29 * j), 1158 + 13 * j, -141, 1],
      ]);
    }
  for (const [idx, linha] of guias.entries()) {
    if (idx === 3 || idx === 7) continue;
    const n = 66,
      m = 36,
      off = P.length / 3,
      pts = [],
      dirs = [],
      frente = idx < 9;
    for (let j = 0; j <= n; j++) {
      const v = curva(linha, j / n),
        u = uni(
          sub(
            v.slice(0, 3).map((x) => x * 0.001),
            C,
          ),
        );
      dirs.push(u);
      const raio = superficie(u);
      pts.push(
        som(
          C,
          u,
          raio ||
            Math.hypot(
              ...sub(
                v.slice(0, 3).map((x) => x * 0.001),
                C,
              ),
            ),
        ),
      );
    }
    for (let it = 0; it < 7; it++) {
      const old = pts.slice();
      for (let j = 1; j < n; j++)
        pts[j] = old[j].map((v, k) => (old[j - 1][k] + 2 * v + old[j + 1][k]) * 0.25);
    }
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        p = pts[j],
        e = dirs[j],
        a = uni(cruz(e, sub(pts[Math.min(n, j + 1)], pts[Math.max(0, j - 1)])));
      const w = 0.001 * curva(linha, t)[3],
        lift = S(0, 0.21, t) * S(1, 0.74, t);
      for (let i = 0; i <= m; i++) {
        const v = (2 * i) / m - 1,
          phase = 3.6 * v + idx * 29 + t * 3,
          fio = ale(i + idx * 117) * 2 - 1;
        const perfil = 1 - v * v,
          alto = perfil * (0.412 + 0.042 * Math.sin(phase * 3) + 0.026 * fio);
        const base = som(p, a, w * v);
        const h = w * alto - 0.006 - 0.022 * (1 - lift);
        P.push(...som(base, e, h));
        const tonalidade =
          (0.66 + 0.31 * perfil + 0.125 * Math.cos(phase) + 0.06 * Math.sin(phase * 4) + 0.068 * fio) *
          (0.94 + 0.13 * Math.cos(12 * t + idx)) *
          (0.72 + 0.28 * S(1.23, 1.73, p[1]));
        for (const c of [172, 111, 76]) Cores.push(((c * tonalidade) / 255) ** 2.2);
        Cores.push(
          (1 - S(0.095, 0.172, p[2]) * S(1.74, 1.65, p[1])) *
            lift *
            S(1, 0.55, Math.abs(v)) *
            (frente ? 0.37 : 0.32),
        );
        const o = off + j * (m + 1) + i;
        if (j < n && i < m) I.push(o, o + m + 1, o + 1, o + 1, o + m + 1, o + m + 2);
      }
    }
  }
  // A mecha principal tem uma seção fechada. Continua visível de lado
  // e faz a curva de volta à têmpora sem depender da textura frontal.
  for (const guia of [
    [
      [-161, 1656, 166, 2],
      [-98, 1722, 282, 41],
      [-20, 1691, 316, 47],
      [49, 1654, 323, 42],
      [107, 1663, 304, 32],
      [154, 1687, 264, 21],
      [175, 1635, 198, 0.3],
    ],
    [
      [-154, 1689, 172, 1],
      [-105, 1762, 201, 24],
      [-49, 1770, 247, 31],
      [36, 1740, 261, 32],
      [122, 1726, 246, 27],
      [199, 1705, 184, 22],
      [235, 1664, 131, 14],
      [252, 1595, 57, 1],
    ],
    [
      [-124, 1688, 220, 0.4],
      [-153, 1707, 213, 20],
      [-195, 1688, 193, 22],
      [-236, 1648, 136, 22],
      [-251, 1574, 106, 21],
      [-241, 1515, 84, 1],
    ],
  ]) {
    const inicio = P.length / 3,
      NF = 84,
      MF = 104;
    for (let i = 0; i <= NF; i++) {
      const t = i / NF,
        q = curva(guia, t),
        v = q.slice(0, 3),
        dir = uni(
          sub(
            curva(guia, Math.min(t + 0.001, 1)).slice(0, 3),
            curva(guia, Math.max(0, t - 0.001)).slice(0, 3),
          ),
        ),
        acima = uni(cruz([0, 0, 1], dir)),
        frente = uni(cruz(dir, acima));
      for (let j = 0; j < MF; j++) {
        const a = (2 * Math.PI * j) / MF,
          fase = a + 0.35 * Math.sin(5 * t) + 0.09 * Math.cos(4 * a + 3 * t),
          ond = Math.cos(7 * fase),
          fio = ale(300 + j) - 0.5,
          raio = q[3] * (1 + 0.027 * ond + 0.009 * fio),
          pt = som(som(v, acima, raio * Math.sin(a)), frente, 0.79 * raio * Math.cos(a));
        P.push(...pt.map((c) => 0.001 * c));
        const l =
          (0.93 + 0.075 * Math.sin(a) + 0.052 * ond + 0.108 * fio + 0.052 * Math.cos(16 * fase)) *
          (0.97 + 0.12 * Math.cos(15 * t));
        const u = 748.5 + 0.455 * pt[0],
          h = 501 + 0.454 * (1873 - pt[1]);
        const ler = (x, y, k) => ref.d[3 * (y * ref.W + x) + k],
          fx = Math.floor(u),
          fy = Math.floor(h);
        const cor = [0, 1, 2].map((k) => {
          const linha = (y) => ler(fx, y, k) * (fx + 1 - u) + ler(fx + 1, y, k) * (u - fx);
          return linha(fy) * (fy + 1 - h) + linha(fy + 1) * (h - fy);
        });
        const peso = S(33, 58, cor[0] - cor[2]) * S(224, 196, cor[0]) * 0.88;
        for (const [k, c] of [161, 99, 65].entries()) {
          const tom = (1 - peso) * c + peso * cor[k];
          Cores.push(((tom * l) / 255) ** 2.2);
        }
        Cores.push(S(0, 0.34, t) * S(1, 0.63, t) * (0.86 + 0.12 * fio));
        const k = inicio + i * MF + j,
          prox = inicio + i * MF + ((j + 1) % MF);
        if (i < NF) I.push(k, k + MF, prox, prox, k + MF, prox + MF);
      }
    }
  }
  return {
    P: Float32Array.from(P),
    I: Uint32Array.from(I),
    C: Float32Array.from(Cores),
    alvos: { arrepio: { P: Float32Array.from(P, (v, i) => (C[i % 3] - v) * 0.54) } },
  };
}
