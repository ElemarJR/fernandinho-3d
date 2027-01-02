// Cabelo: o volume sai das silhuetas da ficha (frente e perfil), a borda segue a linha do cabelo dela, e as mechas vêm da imagem como cor e relevo.
import { S, mix, limita, normais, uni, sub, som, tam, vez } from './base.mjs';
export const C = [0, 1.5, -0.03],
  N = 384,
  M = 84,
  DOBRA = 5; // centro, colunas em volta, fileiras do alto até a borda
const FRENTE = [
  [-0.262, 1.36],
  [-0.273, 1.46],
  [-0.296, 1.579],
  [-0.293, 1.639],
  [-0.284, 1.715],
  [-0.243, 1.767],
  [-0.165, 1.808],
  [-0.095, 1.845],
  [0, 1.868],
  [0.1, 1.862],
  [0.187, 1.809],
  [0.256, 1.741],
  [0.293, 1.656],
  [0.296, 1.562],
  [0.278, 1.451],
  [0.262, 1.36],
];
const PERFIL = [
  [0.3, 1.5],
  [0.306, 1.58],
  [0.318, 1.63],
  [0.327, 1.69],
  [0.3, 1.745],
  [0.213, 1.809],
  [0.102, 1.848],
  [0, 1.866],
  [-0.085, 1.848],
  [-0.165, 1.812],
  [-0.239, 1.767],
  [-0.307, 1.698],
  [-0.366, 1.596],
  [-0.375, 1.52],
  [-0.354, 1.409],
  [-0.307, 1.324],
  [-0.247, 1.238],
  [-0.179, 1.174],
  [-0.125, 1.14],
];
// raio por ângulo, com curva suave entre os pontos
function anel(pts, c0) {
  const q = pts
    .map(([a, y]) => [Math.atan2(y - C[1], a - c0), Math.hypot(a - c0, y - C[1])])
    .map(([a, r]) => [a < -Math.PI / 2 - 0.9 ? a + 2 * Math.PI : a, r])
    .sort((a, b) => a[0] - b[0]);
  return (a) => {
    let s = 0,
      w = 0;
    if (a < -Math.PI / 2 - 0.9) a += 2 * Math.PI;
    for (let i = 0; i < q.length - 1; i++) {
      if (a >= q[i][0] && a <= q[i + 1][0]) {
        const t = (a - q[i][0]) / (q[i + 1][0] - q[i][0]),
          p = (k) => q[limita(k, 0, q.length - 1)][1],
          A = p(i - 1),
          B = p(i),
          D = p(i + 1),
          E = p(i + 2);
        return (
          0.5 * (2 * B + (D - A) * t + (2 * A - 5 * B + 4 * D - E) * t * t + (3 * B - A - 3 * D + E) * t ** 3)
        );
      }
    }
    return a < q[0][0] ? q[0][1] : q[q.length - 1][1];
  };
}
const rf = anel(FRENTE, 0),
  rp = anel(PERFIL, C[2]);
export function raio(d) {
  const h = Math.hypot(d[0], d[2]),
    e = Math.atan2(d[1], h),
    kx = h ? (d[0] / h) ** 2 : 0.5,
    a = rf(d[0] >= 0 ? e : Math.PI - e),
    b = rp(d[2] >= 0 ? e : Math.PI - e);
  return 1 / Math.sqrt(kx / a ** 2 + (1 - kx) / b ** 2);
}
// linha do cabelo, do meio da franja para a esquerda dele (x+), por trás, e de volta. [x, y, z, rente]: rente = 1 cola na pele, 0 fica solto
const LADO = [
  [0.211, 1.631, 0.124, 0.9],
  [0.215, 1.605, 0.145, 1],
  [0.223, 1.563, 0.159, 1],
  [0.231, 1.476, 0.105, 1],
  [0.237, 1.371, 0.101, 1],
  [0.237, 1.365, 0.054, 1],
  [0.228, 1.413, -0.016, 1],
  [0.226, 1.423, -0.066, 1],
  [0.222, 1.417, -0.108, 1],
  [0.214, 1.4, -0.118, 1],
  [0.205, 1.33, -0.122, 1],
  [0.185, 1.27, -0.122, 0.7],
  [0.15, 1.225, -0.122, 0.45],
  [0.075, 1.149, -0.123, 0.71],
];
const BORDA = [
  [0, 1.624, 0.3, 0],
  [0.045, 1.607, 0.3, 0],
  [0.085, 1.601, 0.29, 0],
  [0.12, 1.615, 0.286, 0],
  [0.152, 1.639, 0.263, 0],
  [0.184, 1.644, 0.206, 0.2],
  [0.201, 1.643, 0.152, 0.6],
  ...LADO,
  [0, 1.132, -0.123, 0.86],
  ...LADO.slice()
    .reverse()
    .map(([x, y, z, r]) => [-x, y, z, r]),
  [-0.208, 1.712, 0.1, 0.6],
  [-0.18, 1.725, 0.165, 0.3],
  [-0.14, 1.713, 0.215, 0],
  [-0.105, 1.696, 0.26, 0],
  [-0.068, 1.66, 0.285, 0],
  [-0.032, 1.64, 0.3, 0],
];
export function volume(pele) {
  // pele(dir): raio da cabeça sem cabelo
  const nb = BORDA.length,
    com = [0];
  for (let i = 0; i < nb; i++)
    com.push(com[i] + tam(sub(BORDA[(i + 1) % nb].slice(0, 3), BORDA[i].slice(0, 3))));
  const tot = com[nb],
    bd = [];
  for (let k = 0; k <= N; k++) {
    const s = ((k % N) / N) * tot;
    let i = 0;
    while (com[i + 1] < s) i++;
    const t = (s - com[i]) / (com[i + 1] - com[i]),
      p = (j) => BORDA[(j + nb) % nb],
      q = [0, 1, 2, 3].map((c) => {
        const [A, B, D, E] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]];
        return (
          0.5 *
          (2 * B +
            (D - A) * t +
            (2 * A - 5 * B + 4 * D - E) * t * t * 0.8 +
            (3 * B - A - 3 * D + E) * t ** 3 * 0.8 +
            0.2 * (2 * D - 2 * B - (D - A)) * t * t)
        );
      });
    bd.push({ d: uni(sub(q, C)), rente: limita(q[3]) });
  }
  // rumo e altura da borda em cada coluna. O rumo só avança, para as colunas não se cruzarem
  const az = [],
    el = [];
  let ant = -1;
  for (const { d } of bd) {
    let a = Math.atan2(d[0], d[2]);
    while (a < ant - 1) a += 2 * Math.PI;
    if (!az.length && a > 1) a -= 2 * Math.PI;
    a = az.length ? Math.max(a, ant + 0.0012) : a;
    az.push(a);
    ant = a;
    el.push(Math.asin(d[1]));
  }
  const fim = az[0] + 2 * Math.PI,
    sobra = (az[N] - az[0]) / (2 * Math.PI);
  for (let k = 0; k <= N; k++) az[k] = az[0] + (az[k] - az[0]) / sobra;
  el[N] = el[0];
  az[N] = fim;
  const P = new Float32Array(3 * (N + 1) * (M + DOBRA + 1)),
    UV = new Float32Array(2 * (N + 1) * (M + DOBRA + 1)),
    I = [],
    dir = (a, e) => [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
  for (let k = 0; k <= N; k++)
    for (let j = 0; j <= M + DOBRA; j++) {
      const { rente } = bd[k],
        t = Math.min(1, j / M),
        d = dir(mix(az[0] + (k / N) * 2 * Math.PI, az[k], S(0.25, 0.92, t)), mix(Math.PI / 2, el[k], t)),
        cheio = raio(d),
        base = pele(d);
      let dist = 9;
      for (let q = -36; q <= 36; q += 3) {
        const o = bd[(k + q + N) % N].d;
        dist = Math.min(dist, Math.acos(limita(d[0] * o[0] + d[1] * o[1] + d[2] * o[2], -1, 1)));
      }
      dist *= cheio;
      let r = mix(cheio, Math.min(cheio, base + 0.012 + 0.19 * dist), rente * (1 - S(0.005, 0.093, dist)));
      r = Math.max(r, base + 0.004);
      if (j > M) {
        const f = (j - M) / DOBRA;
        r = mix(r, Math.min(r, base - 0.012), Math.sin((f * Math.PI) / 2));
      }
      const i = k * (M + DOBRA + 1) + j,
        dd = j > M ? uni(som(d, sub([0, 1, 0], d), 0.012 * Math.sin(((j - M) / DOBRA) * Math.PI) * -0.4)) : d;
      P.set(som(C, dd, r), 3 * i);
      UV[2 * i] = (k + 0.0) / N;
      UV[2 * i + 1] = (Math.min(j, M) / M) * 0.985 + (j > M ? (0.012 * (j - M)) / DOBRA : 0) + 0.002;
    }
  const L = M + DOBRA + 1;
  for (let k = 0; k < N; k++)
    for (let j = 0; j < M + DOBRA; j++) {
      const a = k * L + j,
        b = a + L;
      if (j) I.push(a, a + 1, b);
      I.push(b, a + 1, b + 1);
    }
  return { P, UV, I: Uint32Array.from(I), L };
}

// Choque: mechas em chama, como na ficha. Em repouso cada uma fica recolhida dentro do cabelo; o alvo arrepio as abre
export function chamas(pele) {
  const P = [],
    A = [],
    UV = [],
    I = [],
    NS = 32,
    L = 16,
    alea = (n) => {
      const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
      return x - Math.floor(x);
    };
  let c = 0;
  // Fileiras da franja até a nuca. A ponta de cada onda aponta
  // progressivamente para trás, com continuidade na vista lateral.
  const fileiras = [];
  for (const [x, comeco, fim, n] of [
    [0, 43, 185, 7],
    [0.48, 58, 182, 6],
    [-0.48, 58, 182, 6],
    [0.777, 84, 179, 5],
    [-0.777, 84, 179, 5],
    [0.34, 194, 218, 2],
    [-0.34, 194, 218, 2],
    [0.825, 121, 194, 4],
    [-0.825, 121, 194, 4],
  ]) {
    for (let k = 0; k < n; k++) fileiras.push([x, mix(comeco, fim, k / (n - 1))]);
  }
  for (const [i, [x, grau]] of fileiras.entries()) {
    const a = ((grau + (alea(i) - 0.5) * 6) * Math.PI) / 180,
      h = Math.sqrt(1 - x * x),
      d = [x, h * Math.sin(a), h * Math.cos(a)],
      r = Math.max(pele(d) - 0.052, raio(d) * 0.71),
      raizP = som(C, d, r),
      b = a + 0.13 + 0.131 * Math.abs(x) + 0.09 * (alea(i + 26) - 0.5),
      sai = uni([x * (0.69 + 0.28 * S(101, 174, grau)), Math.sin(b), Math.cos(b)]),
      lado = uni([1, -sai[0] * Math.sin(b), -sai[0] * Math.cos(b)]),
      up = [0, Math.cos(b), -Math.sin(b)];
    for (const faixa of [0]) {
      const comp =
          0.248 +
          0.071 * alea(i + 1) -
          0.045 * Math.abs(x) -
          0.117 * S(178, 214, grau) -
          0.029 * S(116, 188, grau) -
          Math.abs(faixa) * 0.058,
        onda = 0.027 + 0.013 * alea(i + 2),
        f0 = alea(i + 4) * 1.87,
        larg = 0.051 + 0.015 * alea(i + 5),
        base = P.length / 3,
        u0 = (((Math.atan2(d[0], d[2]) / (2 * Math.PI)) % 1) + 1) % 1,
        eixo = (t) => {
          const w = faixa * 0.017 * Math.sin(t * 2.8) + 0.021 * Math.sin(f0 * 1.9 + t * 6.54) * t;
          const q =
            onda *
              (1 - 0.18 * S(132, 185, grau)) *
              Math.sin(f0 + faixa * 0.19 + t * 7.22) *
              S(0.01, 0.39, t) +
            0.014 * Math.sin(2.9 * t) * t +
            0.039 * Math.sin(t * 11.9 + f0) * t * t * t;
          return som(som(som(raizP, sai, comp * t), lado, w), up, q);
        };
      for (let s = 0; s <= NS; s++) {
        const t = s / NS,
          p = eixo(t),
          T = uni(sub(eixo(Math.min(1, t + 0.02)), eixo(Math.max(0, t - 0.02)))),
          n1 = uni(sub(lado, vez(T, lado[0] * T[0] + lado[1] * T[1] + lado[2] * T[2]))),
          n2 = [T[1] * n1[2] - T[2] * n1[1], T[2] * n1[0] - T[0] * n1[2], T[0] * n1[1] - T[1] * n1[0]],
          g =
            larg *
              (faixa ? 0.42 : 1) *
              mix(1.29, 0.83, S(0.19, 0.9, t)) *
              (0.88 + 0.257 * Math.sin(Math.min(1, t * 1.7) * Math.PI)) *
              (1 - t ** 2.36) ** 1.23 *
              (1 - 0.1 * S(0.5, 1, t)) +
            0.00092;
        for (let k = 0; k <= L; k++) {
          const w = (k / L) * 2 * Math.PI,
            o = som(
              som(p, n1, Math.cos(w) * g * (1 + 0.074 * Math.cos(6 * w + 1.1 * t))),
              n2,
              Math.sin(w) * g * 0.66 * (0.96 + 0.04 * Math.cos(7 * w)),
            ),
            dentro = som(C, d, r * 0.8);
          P.push(...som(dentro, sub(o, dentro), 0.02));
          A.push(...o);
          UV.push(
            u0 + 0.012 * Math.cos(w) + (0.004 * k) / L,
            limita(0.63 - 0.49 * t + 0.03 * Math.sin(w), 0.02, 0.98),
          );
        }
      }
      for (let s = 0; s < NS; s++)
        for (let k = 0; k < L; k++) {
          const a = base + s * (L + 1) + k,
            b = a + L + 1;
          I.push(a, a + 1, b, a + 1, b + 1, b);
        }
      c++;
    }
  }
  return {
    P: Float32Array.from(P),
    A: Float32Array.from(A),
    UV: Float32Array.from(UV),
    I: Uint32Array.from(I),
    c,
  };
}

// Sulco da repartição e fluxo das mechas laterais. A frente é x,y, com +z para fora.
export function risca(P) {
  const g = (d, w) => Math.exp(-((d / w) ** 2));
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      y = P[i + 1],
      z = P[i + 2],
      a = Math.abs(x);
    const t = S(-0.12, 0.06, z);
    const raiz = g(x + 0.132, 0.048) * S(1.66, 1.82, y);
    const lateral = g(x + 0.206, 0.062) * g(y - 1.761, 0.083);
    P[i + 1] -= t * (0.052 * raiz + 0.036 * lateral);
    P[i + 1] += 0.014 * t * g(x - 0.149, 0.039) * g(y - 1.625, 0.031);
    P[i + 1] -= 0.015 * g(y - 1.704, 0.047) * g(x + 0.192, 0.044) * S(0.067, 0.153, z);
    const curva = x + 0.141 - 0.21 * (y - 1.717);
    P[i + 2] +=
      S(0.014, 0.11, z) * (-0.021 * g(curva, 0.025) + 0.01 * g(curva + 0.034, 0.027)) * S(1.682, 1.749, y);
    P[i + 1] += 0.016 * g(x + 0.146, 0.036) * g(y - 1.7, 0.055) * S(0.08, 0.15, z);
    P[i + 1] += 0.013 * g(x - 0.126, 0.037) * g(y - 1.62, 0.042) * S(0.09, 0.18, z);
    P[i + 1] += 0.01 * t * g(x - 0.148, 0.03) * g(y - 1.614, 0.053);
    P[i + 1] += 0.007 * t * g(x + 0.141, 0.048) * g(y - 1.709, 0.036);
    const crista = x - 0.061 + 0.069 * Math.sin((y - 1.674) * 17);
    P[i + 2] -=
      S(-0.1, -0.187, z) * S(1.53, 1.703, y) * (0.018 * g(crista, 0.044) - 0.009 * g(crista + 0.067, 0.02));
    const fim = S(1.49, 1.39, y) * S(0.15, 0.202, a);
    P[i + 1] += fim * 0.016 * S(0.225, 0.253, a);
    P[i + 2] -= fim * 0.024 * S(1.435, 1.39, y);
    P[i] *=
      1 + 0.066 * S(0.036, -0.21, z) * S(1.349, 1.54, y) - 0.049 * g(y - 1.76, 0.084) * S(-0.09, -0.213, x);
    P[i + 2] += 0.038 * g(y - 1.17, 0.044) * g(z + 0.16, 0.096);
    P[i] *= 1 - 0.021 * g(y - 1.616, 0.104) * S(0.178, 0.27, a);
  }
}
