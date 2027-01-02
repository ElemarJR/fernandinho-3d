// Corpo: roupa, tênis e braços do Original nas proporções da ficha. O esqueleto não muda, porque os golpes do jogo dependem dele.
import { deformador } from './deforma.mjs';
import { S, mix, limita, sub, som, esc, tam } from './base.mjs';
const espelho = (p) =>
  p.flatMap(([a, b, m]) =>
    Math.abs(a[0]) < 1e-6
      ? [[a, b, m]]
      : [
          [a, b, m],
          [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], m],
        ],
  );
export const polo = deformador(
  espelho([
    [
      [0, 0.642, 0.178],
      [0, 0.574, 0.188],
    ],
    [
      [0.185, 0.645, 0.02],
      [0.206, 0.588, 0.02],
    ],
    [
      [0, 0.638, -0.122],
      [0, 0.577, -0.134],
    ],
    [
      [0.12, 0.642, 0.15],
      [0.135, 0.578, 0.158],
    ],
    [
      [0.12, 0.64, -0.1],
      [0.135, 0.58, -0.108],
    ],
    [
      [0.165, 0.8, 0.02],
      [0.18, 0.785, 0.02],
    ],
    [
      [0, 0.8, 0.185],
      [0, 0.78, 0.193],
    ],
    [
      [0, 0.8, -0.115],
      [0, 0.79, -0.12],
    ],
    [
      [0, 0.957, 0.165],
      [0, 0.898, 0.186],
    ],
    [
      [0, 1.0, -0.133],
      [0, 0.98, -0.158],
    ],
    [
      [0.13, 1.135, -0.02],
      [0.142, 1.098, -0.02],
    ],
    [
      [0.25, 1.05, -0.02],
      [0.262, 1.018, -0.02],
    ],
    [
      [0.288, 0.925, -0.02],
      [0.312, 0.888, -0.015],
    ],
    [
      [0.17, 0.88, -0.02],
      [0.19, 0.836, -0.015],
    ],
    [
      [0.23, 0.905, 0.055],
      [0.252, 0.858, 0.066],
    ],
    [
      [0.23, 0.905, -0.1],
      [0.252, 0.862, -0.11],
    ],
    [
      [0.16, 0.92, 0.05],
      [0.176, 0.885, 0.055],
    ],
    [
      [0.145, 1.12, -0.02],
      [0.152, 1.09, -0.03],
    ],
    [
      [0.112, 1.172, -0.03],
      [0.126, 1.142, -0.045],
    ],
    [
      [0, 1.185, -0.106],
      [0, 1.158, -0.15],
    ],
    [
      [0, 1.137, -0.1],
      [0, 1.09, -0.152],
    ],
    [
      [0.09, 1.068, 0.1],
      [0.106, 1.016, 0.138],
    ],
    [
      [0, 1.062, 0.125],
      [0, 1.012, 0.16],
    ],
    [
      [0.06, 1.1, 0.09],
      [0.07, 1.058, 0.125],
    ],
  ]),
);
export const calca = deformador(
  espelho([
    [
      [0, 0.66, 0.165],
      [0, 0.6, 0.172],
    ],
    [
      [0.185, 0.64, 0.02],
      [0.196, 0.6, 0.02],
    ],
    [
      [0, 0.66, -0.11],
      [0, 0.61, -0.115],
    ],
    [
      [0, 0.552, 0.03],
      [0, 0.505, 0.03],
    ],
    [
      [0.182, 0.5, 0.0],
      [0.207, 0.45, 0.0],
    ],
    [
      [0.09, 0.5, 0.13],
      [0.108, 0.46, 0.14],
    ],
    [
      [0.09, 0.5, -0.1],
      [0.105, 0.46, -0.108],
    ],
    [
      [0.186, 0.32, -0.02],
      [0.216, 0.315, -0.015],
    ],
    [
      [0.033, 0.32, -0.02],
      [0.05, 0.3, -0.015],
    ],
    [
      [0.11, 0.32, 0.055],
      [0.135, 0.31, 0.078],
    ],
    [
      [0.11, 0.32, -0.105],
      [0.135, 0.31, -0.115],
    ],
    [
      [0.188, 0.16, -0.03],
      [0.232, 0.185, -0.022],
    ],
    [
      [0.056, 0.16, -0.03],
      [0.07, 0.175, -0.022],
    ],
    [
      [0.13, 0.125, 0.058],
      [0.152, 0.15, 0.092],
    ],
    [
      [0.125, 0.084, -0.104],
      [0.15, 0.108, -0.122],
    ],
    [
      [0.19, 0.095, -0.03],
      [0.23, 0.125, -0.022],
    ],
    [
      [0.06, 0.092, -0.03],
      [0.073, 0.118, -0.022],
    ],
  ]),
);
// barra dobrada: a faixa de baixo sai um pouco para fora. A bainha é mais alta na frente
export function barra(P, N) {
  for (let i = 0; i < P.length; i += 3) {
    const y0 = mix(0.108, 0.152, limita((P[i + 2] + 0.122) / 0.214)),
      a = P[i + 1] - y0,
      k = S(0.054, 0.049, a) * 0.007 - 0.003 * S(0.065, 0.055, a) * S(0.048, 0.055, a);
    const h = Math.hypot(N[i], N[i + 2]) || 1;
    P[i] += (N[i] / h) * k * Math.min(1, h * 1.5);
    P[i + 2] += (N[i + 2] / h) * k * Math.min(1, h * 1.5);
  }
}
export const tenis = ([x, y, z]) => {
  const s = Math.sign(x),
    a = Math.abs(x);
  return [
    s * (0.076 + ((a - 0.062) / 0.181) * 0.216 - 0.024 * S(0.141, 0.077, a) * S(0.066, 0.12, y)),
    y * (1.41 + 0.275 * S(0.107, 0.221, z) * S(0.026, 0.055, y)) +
      0.007 * S(0.065, 0.125, y) * S(0.132, 0.087, z) * S(0.195, 0.123, a) -
      0.014 * S(0.081, 0.119, y) * S(0.002, 0.065, z) * S(0.153, 0.095, z),
    mix(-0.12, 0.26, (z + 0.105) / 0.316),
  ];
};
// braço mais grosso em volta do osso e mão maior a partir do punho
export function braco(ossos, s) {
  const [o, c, p] = ['Arm', 'ForeArm', 'Hand'].map((n) => ossos((s > 0 ? 'Left' : 'Right') + n)),
    K = 1.28;
  return (v) => {
    const mao = S(0.04, -0.046, v[1] - p[1]);
    let a, b;
    if (v[1] > c[1]) [a, b] = [o, c];
    else [a, b] = [c, p];
    const d = sub(b, a),
      t = limita(esc(sub(v, a), d) / esc(d, d), 0, 1),
      e = som(a, d, t),
      g = mix(1.09, 1.265, S(0.98, 0.84, v[1])),
      g2 = mix(g, 1.32, S(0.74, 0.65, v[1])),
      fino = som(e, sub(v, e), g2),
      cheio = som(p, sub(v, p), K);
    const q = [0, 1, 2].map((k) => mix(fino[k], cheio[k], mao));
    const distal = S(0.88, 0.63, v[1]);
    q[1] -= 0.046 * distal;
    const topo = S(0.815, 0.971, v[1]);
    q[0] = mix(q[0], s * 0.222 + 0.5 * (q[0] - s * 0.218), topo);
    q[2] = mix(q[2], -0.029 + (q[2] + 0.029) * 0.56, topo);
    const pol = S(0.54, 0.469, q[1]) * S(0.061, 0.105, q[2]) * S(0.242, 0.19, s * q[0]);
    q[0] -= 0.002 * pol * s;
    q[0] += 0.008 * s * S(0.5, 0.431, q[1]) * S(0.094, 0.054, q[2]);
    q[0] -= 0.008 * s * S(0.477, 0.406, q[1]) * S(0.068, 0.019, q[2]);
    q[0] -= 0.012 * s * S(0.563, 0.612, v[1]) * S(0.7, 0.65, v[1]) * S(0.261, 0.225, s * q[0]);
    q[0] -= 0.014 * s * S(0.48, 0.42, q[1]) * S(0.227, 0.288, s * q[0]);
    q[0] += 0.01 * s * S(0.535, 0.65, v[1]) * S(0.741, 0.665, v[1]) * S(0.25, 0.285, s * q[0]);
    q[1] += 0.013 * pol;
    const dentro = S(0.728, 0.844, v[1]);
    q[0] = mix(q[0], s * 0.227 + 0.73 * (q[0] - s * 0.227), dentro);
    q[0] -= 0.004 * s * S(0.64, 0.783, v[1]) * S(0.844, 0.788, v[1]);
    q[0] += 0.052 * mao * (q[0] - p[0]);
    q[2] += 0.08 * mao * (q[2] - p[2]);
    const curva = Math.exp(-(((q[1] - 0.674) / 0.078) ** 2));
    q[0] +=
      curva * (0.029 * (q[0] - s * 0.24) - s * 0.002) +
      s * 0.009 * Math.exp(-(((q[1] - 0.553) / 0.082) ** 2));
    q[0] -= s * 0.008 * Math.exp(-(((q[1] - 0.62) / 0.067) ** 2)) * S(0.236, 0.299, s * q[0]);
    q[2] += 0.008 * Math.exp(-(((q[1] - 0.591) / 0.075) ** 2)) * S(0.05, 0.095, q[2]);
    q[2] += 0.031 * pol + 0.004 * curva - 0.018 * distal;
    q[0] -= s * 0.01 * S(0.573, 0.724, v[1]) * S(0.92, 0.853, v[1]);
    q[0] += 0.184 * (q[0] - s * 0.24) * Math.exp(-(((q[1] - 0.552) / 0.041) ** 2));
    q[1] += 0.016 * mao * S(0.037, -0.012, q[2]) - 0.006 * mao * Math.exp(-(((q[2] - 0.056) / 0.018) ** 2));
    q[0] += s * 0.008 * S(0.52, 0.443, q[1]) * S(0.026, -0.009, q[2]);
    q[0] -= s * 0.012 * S(0.497, 0.416, q[1]) * S(0.128, 0.06, q[2]);
    q[2] += 0.008 * S(0.51, 0.398, q[1]) * S(0.081, 0.002, q[2]);
    // Completar a face interna do bíceps na saída da manga.
    q[0] -= s * 0.019 * S(0.253, 0.183, s * q[0]) * S(0.696, 0.804, v[1]) * S(0.893, 0.827, v[1]);
    const cotovelo = Math.exp(-(((q[1] - 0.727) / 0.098) ** 2));
    q[0] += s * (0.019 * cotovelo + 0.009 * distal);
    q[2] -= 0.012 * cotovelo + 0.022 * distal - 0.015 * pol;
    q[1] += 0.008 * mao + 0.004 * s * distal;
    return q;
  };
}
export const MAO = 1.28;

export function ajustarPolo([x, y, z], nome) {
  const a = Math.abs(x),
    manga = S(0.156, 0.252, a) * S(0.72, 0.81, y);
  if (nome === 'camisa') {
    x -= Math.sign(x) * 0.026 * manga;
    const axila = S(0.158, 0.199, a) * S(0.282, 0.224, a) * S(0.784, 0.851, y) * S(0.97, 0.88, y);
    x -= Math.sign(x) * 0.003 * axila;
    y -= 0.013 * axila * S(0.781, 0.865, y);
    x +=
      Math.sign(x) * 0.024 * S(0.117, 0.169, a) * S(0.222, 0.179, a) * S(0.746, 0.84, y) * S(0.952, 0.889, y);
    y += 0.004 * S(0.9, 0.855, y) * S(0.74, 0.84, y) * S(0.154, 0.204, a) * S(0.27, 0.23, a);
    const costas = S(-0.023, -0.11, z);
    z += 0.013 * costas * S(0.58, 0.683, y) * S(0.816, 0.691, y) - 0.012 * costas * S(0.7, 0.829, y);
    x *= 1 - 0.047 * S(0.594, 0.676, y) * S(0.79, 0.691, y);
    y += (0.568 - y) * 0.47 * S(0.603, 0.568, y);
    const decote = S(0.124, 0.165, z) * S(0.082, 0.054, a) * S(0.951, 0.985, y);
    y += decote * (-0.009 - 0.092 * a);
    y -= 0.015 * S(0.093, 0.134, z) * S(0.091, 0.056, a) * S(0.985, 1.042, y);
    z +=
      decote * 0.004 +
      0.004 * S(0.142, 0.171, z) * S(0.86, 0.97, y) * S(0.032, 0.069, a) * S(0.138, 0.097, a);
    y -= manga * (0.024 - 0.015 * S(0.9, 0.98, y));
    z *= 1 + 0.025 * manga;
  } else if (nome === 'gola') {
    y -= 0.031 * S(0.06, 0.115, a) * S(0.038, 0.126, z);
    z += 0.01 * S(0.06, 0.14, z);
  } else {
    const alto = S(0.952, 0.976, y);
    y += 0.018 + 0.004 * alto;
    z += 0.012 - 0.008 * alto;
    x -= 0.035 * alto;
  }
  const ombro = S(0.804, 0.99, y) * S(0.29, 0.16, a);
  y -= 0.014 * ombro + 0.009 * S(0.885, 0.992, y) * S(0.074, 0.21, a);
  if (nome === 'botoes') {
    const inf = S(0.968, 0.945, y);
    z -= 0.012 * S(0.939, 0.98, y) - 0.009 * inf;
    x *= 1 + 0.31 * inf;
    y += 0.008 + 0.26 * inf * (y - 0.939);
  }
  if (nome === 'gola') {
    z += 0.003 * S(0.05, 0.123, z);
    y += 0.011 * S(0.07, 0.13, z);
    z += 0.014 * S(0.024, 0.12, z);
  }
  if (nome === 'camisa') {
    z += 0.028 * S(0.061, 0.161, z) * S(0.62, 0.77, y) * S(0.992, 0.898, y);
    y -= 0.002 * S(0.69, 0.59, y) * S(0.224, 0.02, a);
    y += (0.561 - y) * 0.22 * S(0.642, 0.564, y) * S(-0.03, -0.102, z);
  }
  return [x, y, z];
}
export function perna([x, y, z]) {
  const perna = S(0.51, 0.32, y),
    eixo = Math.sign(x) * 0.139;
  return [
    mix(x, eixo + 0.959 * (x - eixo), perna),
    y - 0.005 * S(0.32, 0.16, y),
    z -
      0.032 * S(-0.054, -0.116, z) * S(0.38, 0.473, y) * S(0.556, 0.493, y) +
      z * (0.08 * S(0.29, 0.125, y)),
  ];
}
// A barra acompanha a canela. A curva central sobe sobre a língua do tênis.
export function bainha(lado) {
  const P = [],
    I = [],
    C = [],
    n = 88;
  const perfil = [
    [0.001, -0.047, 0.54],
    [0.001, -0.012, 0.66],
    [0.0, -0.002, 0.85],
    [0.003, 0.002, 1],
    [0.011, 0.004, 1],
    [0.034, 0.003, 1],
    [0.04, 0.002, 0.98],
    [0.043, -0.001, 0.84],
    [0.042, -0.012, 0.87],
    [0.044, -0.014, 0.95],
    [0.052, -0.015, 0.99],
    [0.064, -0.024, 0.99],
    [0.081, -0.027, 0.98],
    [0.106, -0.038, 0.92],
    [0.117, -0.062, 0.9],
    [0.117, -0.084, 0.88],
  ];
  for (let j = 0; j < perfil.length; j++) {
    const [h, dr, luz] = perfil[j];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        f = Math.cos(a),
        s = Math.sin(a);
      P.push(
        lado * 0.147 + (0.087 + dr) * s,
        0.122 +
          0.86 * h +
          0.005 * S(0.041, 0.081, h) +
          0.011 * f -
          0.005 * lado * s +
          0.002 * Math.cos(2 * a) -
          0.009 * S(-0.25, -1, lado * s),
        -0.006 + (0.106 + dr * (dr < -0.005 ? 1.05 : 1)) * f,
      );
      C.push(luz, luz, luz);
      if (j > 0) {
        const u = (j - 1) * n + i,
          v = (j - 1) * n + ((i + 1) % n);
        I.push(u, v, u + n, v, v + n, u + n);
      }
    }
  }
  return { P: Float32Array.from(P), I: Uint32Array.from(I), C: Float32Array.from(C) };
}

// Vivo da gola. Os dois lados mergulham na carcela perto do botão alto.
export function decote(lado) {
  const P = [],
    C = [],
    I = [],
    n = 60,
    m = 12;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const t = i / n,
        u = j / m,
        x = 0.105 * t;
      const y = 0.984 + 0.058 * t - 0.019 * t * t;
      const z = 0.174 - 0.018 * t - 0.023 * t * t;
      P.push(
        lado * (x + 0.007 * u),
        y - u * 0.034,
        z + 0.004 * Math.sin(u * Math.PI) - 0.013 * u ** 3 - 0.039 * S(0.67, 1, t),
      );
      const k = 0.69 + 0.3 * Math.sin(u * Math.PI);
      C.push(k, k, k);
      if (i === n || j === m) continue;
      const a = i * (m + 1) + j,
        b = a + m + 1;
      if (lado > 0) I.push(a, a + 1, b, b, a + 1, b + 1);
      else I.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return { P: Float32Array.from(P), I: Uint32Array.from(I), C: Float32Array.from(C) };
}

// Reforço arredondado por dentro da costura entre a manga e o tronco.
export function cava(lado) {
  const P = [],
    I = [],
    n = 48,
    m = 32;
  for (let j = 0; j <= m; j++) {
    const t = (0.0001 + (0.9998 * j) / m) * Math.PI;
    for (let k = 0; k < n; k++) {
      const v = (k * Math.PI * 2) / n;
      const x = 0.182 + 0.05 * Math.cos(v) * Math.sin(t);
      P.push(
        lado * x,
        0.896 + 0.054 * Math.cos(t) + 0.36 * (x - 0.19),
        -0.012 + 0.039 * Math.sin(v) * Math.sin(t),
      );
      if (j === m) continue;
      const a = n * j + k,
        b = n * j + ((k + 1) % n);
      if (lado > 0) I.push(a, b, a + n, b, b + n, a + n);
      else I.push(a, a + n, b, b, a + n, b + n);
    }
  }
  return { P: Float32Array.from(P), I: Uint32Array.from(I) };
}
