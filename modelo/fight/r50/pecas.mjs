// Peças esculpidas aqui: sobrancelhas com volume, duas fileiras de dentes e a pintura da íris.
import { S, mix, limita, curva, normais, uni, cruz, sub, som } from './base.mjs';
export const SOBR = {
  eixo: [
    [0.012, 1.445],
    [0.055, 1.451],
    [0.108, 1.474],
    [0.149, 1.489],
    [0.174, 1.483],
    [0.189, 1.472],
  ],
  meia: [[0.005], [0.011], [0.0118], [0.01], [0.0055], [0.0008]],
};
// faixa que segue a testa, grossa no meio e fina na ponta. toca(x, y) devolve a altura da pele
export function sobrancelha(lado, toca, [dentro, fora] = [0, 0]) {
  const eixo = SOBR.eixo.map(([x, y], i) => {
    const t = i / (SOBR.eixo.length - 1);
    return [
      x,
      y +
        0.0015 +
        lado * (0.002 + 0.004 * t) +
        mix(dentro, fora, S(0, 0.95, t)) +
        0.025 * Math.abs(dentro) * Math.sin(Math.PI * t) * (dentro > 0.01 ? 1 : 0),
    ];
  });
  const N = 120,
    M = 28,
    P = [],
    I = [],
    C = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      a = curva(eixo, t),
      b = curva(eixo, Math.min(1, t + 0.01)),
      c0 = curva(eixo, Math.max(0, t - 0.01)),
      l = Math.max(0.0006, curva(SOBR.meia, t)[0] * Math.sqrt(S(-0.001, 0.053, t))),
      dx = b[0] - c0[0],
      dy = b[1] - c0[1],
      q = Math.hypot(dx, dy),
      n = [-dy / q, dx / q];
    for (let j = 0; j <= M; j++) {
      const v = (j / M) * 2 - 1,
        x = a[0] + n[0] * l * v,
        y = a[1] + n[1] * l * v,
        alto =
          0.0016 * Math.min(1, l / 0.01) * Math.sqrt(Math.max(0, 1 - v * v)) +
          0.00365 +
          0.004 * S(0.75, 0.32, t) +
          0.002 * Math.exp(-(((t - 0.44) / 0.24) ** 2 + ((v + 0.54) / 0.42) ** 2)),
        fio = 0.00015 * Math.sin(v * 13 + t * 9 + Math.sin(t * 31) * 0.8);
      P.push(
        lado * x,
        y,
        (toca(lado * x, y) * 2 + toca(lado * x, y + 0.004) + toca(lado * x, y - 0.004)) * 0.25 +
          alto +
          fio * (1 - v * v),
      );
      const k =
        1.16 +
        0.31 * v +
        0.125 * Math.sin(v * 34 - t * (123 - 81 * t) + Math.cos(t * 23 + v * 3)) +
        0.116 * Math.cos(t * 139 - v * 48 + 2 * Math.sin(t * 37 + v * 12));
      const ponta = S(0.71, 1, t) + S(0.24, 0, t),
        borda = S(0.47, 1, Math.abs(v));
      const pele = S(0.0, 1, Math.max(borda, ponta) + 0.085 * Math.cos(29 * v + 83 * t));
      C.push(
        mix(k * 0.217, 1.05, pele * (0.84 + 0.16 * v)),
        mix(k * 0.18, 0.91, pele * (0.84 + 0.16 * v)),
        mix(k * 0.18, 0.91, pele * (0.84 + 0.16 * v)),
        S(1, 0.29, Math.abs(v) + 0.121 * Math.sin(97 * t + v * 24 + 2 * Math.sin(t * 53))) *
          S(0.023, 0.22, t + 0.074 * Math.sin(22 * v + t * 44)) *
          S(0.98, 0.68, t + 0.033 * Math.sin(v * 32 + t * 45)),
      );
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j,
        b = a + M + 1;
      lado > 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b);
    }
  return { P: Float32Array.from(P), I: Uint32Array.from(I), C: Float32Array.from(C) };
}
const arco = (x, a = 0.127) =>
  0.114 + 0.18 * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)) - 0.004 * S(0.06, 0.1, x); // profundidade da arcada
export const corte = (x) => 1.226 + 2.48 * x * x + 0.006 * S(0.076, 0.117, x); // onde as duas fileiras se encontram
export function dentes(cima) {
  const lado = 7,
    A = [],
    n = 160,
    P = [],
    I = [],
    C = [];
  let comp = [0];
  const xs = []; // pontos com espaço igual ao longo do arco
  for (let i = 0; i <= 600; i++) {
    const t = (i / 600) * 1.45,
      x = 0.127 * Math.sin(t);
    xs.push([x, arco(x)]);
    if (i) comp.push(comp[i - 1] + Math.hypot(x - xs[i - 1][0], arco(x) - xs[i - 1][1]));
  }
  const total = comp[600],
    em = (s) => {
      let i = 1;
      while (i < 600 && comp[i] < s) i++;
      const f = (s - comp[i - 1]) / (comp[i] - comp[i - 1] || 1);
      return [mix(xs[i - 1][0], xs[i][0], f), mix(xs[i - 1][1], xs[i][1], f)];
    };
  const larg = cima ? [1.12, 0.98, 1, 0.98, 0.95, 0.95, 0.95] : [0.82, 0.86, 0.98, 1.02, 1.05, 1.1, 1.1],
    soma = larg.reduce((a, b) => a + b),
    NX = 12,
    NY = 10,
    alt = cima ? 0.047 : 0.036;
  for (const s of [1, -1]) {
    let ini = 0;
    for (let d = 0; d < lado; d++) {
      const w = (larg[d] / soma) * total,
        base = P.length / 3;
      for (let j = 0; j <= NY; j++)
        for (let i = 0; i <= NX; i++) {
          const u = i / NX,
            v = j / NY,
            [x, z] = em(ini + w * (0.999 * u)),
            [x1, z1] = em(Math.min(total, ini + w * u + 1e-4)),
            [xm] = em(ini + w * 0.5),
            nx = uni([-(z1 - z), 0, x1 - x]),
            fora = nx[2] < 0 ? -1 : 1;
          const eu = Math.abs(2 * u - 1),
            canto = 0.00051 * eu ** 6,
            y = corte(mix(xm, x, 0.957)) + (cima ? 1 : -1) * (-0.00035 + canto + v * alt),
            rec = -0.0016 * eu ** 5 - 0.0016 * (1 - v) ** 6 - (cima ? 0 : 0.001); // a de baixo fica um pouco atrás
          P.push(
            s * (x + nx[0] * fora * rec),
            y,
            z +
              nx[2] * fora * rec +
              0.011 * (1 - S(0.08, 0.7, v)) * S(0.094, 0.039, x) -
              0.005 * v * v -
              0.009 * S(0.072, 0.115, x),
          );
          const k = (1 - 0.18 * eu ** 9) * (1 - 0.51 * (1 - v) ** 8) * (1 - 0.51 * S(0.072, 0.134, x));
          const luminosidade = k * (cima ? 1 - 0.56 * S(0.29, 0.83, v) : 0.691 - 0.112 * v);
          const oclusao = S(0.06, 0.136, x);
          C.push(
            luminosidade * (1 + 0.17 * oclusao),
            luminosidade * (0.98 - 0.09 * oclusao),
            luminosidade * (0.95 - 0.15 * oclusao),
          );
        }
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const a = base + j * (NX + 1) + i,
            b = a + NX + 1,
            o = s > 0 === cima;
          o ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1);
        }
      ini += w;
    }
  }
  return { P: Float32Array.from(P), I: Uint32Array.from(I), C: Float32Array.from(C) };
}
// íris vista de frente, num quadrado de lado 2 (raio 1 = OLHO.quadro metros)
export const OLHO = { x: 0.108, y: 1.4375, quadro: 0.07, iris: 0.024, pupila: 0.0106 };
export function pintaOlho(n) {
  const T = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = ((x + 0.5) / n) * 2 - 1,
        v = 1 - ((y + 0.5) / n) * 2,
        r = Math.hypot(u, v) * OLHO.quadro,
        a = Math.atan2(v, u),
        R = OLHO.iris,
        q = r / R;
      let c = [225, 215, 213].map((x) => x * (1 - 0.37 * S(-0.002, 0.033, v * OLHO.quadro)));
      c = c.map((k, i) => k * (1 - [0.13, 0.18, 0.2][i] * S(1.22, 2.39, q)));
      const fio = 0.5 + 0.5 * Math.sin(a * 46 + 2.4 * Math.sin(a * 7)) * Math.sin(a * 29 + 1.3),
        baixo = 0.5 - 0.5 * Math.sin(a);
      let ir = [94, 80, 72].map(
        (k, i) => k * (0.8 + 0.22 * fio * S(0.4, 0.8, q)) * (0.78 + 0.62 * baixo * S(0.42, 0.75, q)),
      );
      ir = ir.map((k, i) => mix(k, [57, 42, 40][i], S(0.9, 1.01, q))); // aro escuro
      c = c.map((k, i) => mix(ir[i], k, S(0.944, 1.079, q)));
      c = c.map((k, i) => mix([10, 10, 13][i], k, S(OLHO.pupila * 0.94, OLHO.pupila * 1.1, r)));
      for (const [bx, by, br, f] of [
        [0.0057, 0.0054, 0.0031, 0.81],
        [-0.008, -0.009, 0.0019, 0.21],
      ]) {
        const d = Math.hypot(u * OLHO.quadro - bx, v * OLHO.quadro - by);
        c = c.map((k) => mix(k, 255, f * (1 - S(br * 0.75, br, d))));
      }
      for (let k = 0; k < 3; k++) T[3 * (y * n + x) + k] = limita(c[k], 0, 255);
    }
  return T;
}

export function lingua() {
  const N = 18,
    M = 9,
    P = [],
    I = [];
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 2 * Math.PI,
        e = (j / M - 0.5) * Math.PI,
        x = Math.cos(e) * Math.sin(a),
        y = Math.sin(e),
        z = Math.cos(e) * Math.cos(a);
      P.push(
        0.058 * x,
        1.198 + 0.017 * y - 0.006 * Math.exp(-x * x * 40) * (y > 0 ? 1 : 0),
        0.185 + 0.068 * z,
      );
    }
  for (let j = 0; j < M; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i,
        b = a + N + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
    }
  return { P: Float32Array.from(P), I: Uint32Array.from(I) };
}
