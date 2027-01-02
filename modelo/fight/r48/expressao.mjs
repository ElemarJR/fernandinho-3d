// Distâncias da superfície da R46, em metros, na vertical de cada olho.
// Uma coluna por centímetro, do canto interno para fora.
import { alisar } from './deforma.mjs';
import { S, mix, limita } from './base.mjs';
const bell = (x, r) => Math.exp(-((x / r) ** 2));
function linha(a, u) {
  const p = limita(u, 0, a.length - 1.001),
    i = Math.floor(p);
  return mix(a[i], a[i + 1], p - i) * 0.001;
}
const borda = [1419, 1418, 1417, 1415, 1415, 1419, 1422, 1426, 1434];
const superior = [1429, 1439, 1446, 1452, 1456, 1455, 1453, 1446, 1434];
const infRep = [1415, 1413, 1410, 1408, 1408, 1411, 1415, 1420, 1427];
const supRep = [1431, 1441, 1448, 1455, 1458, 1458, 1456, 1450, 1440];
const labio = [1240, 1241, 1245, 1250, 1254, 1257, 1261, 1262, 1267, 1272, 1278, 1285, 1292, 1298];
const inferior = [1212, 1213, 1214, 1215, 1218, 1223, 1228, 1233, 1241, 1248, 1259, 1269, 1281, 1292];
const baixo = [1208, 1209, 1211, 1212, 1214, 1217, 1220, 1222, 1227, 1232, 1237];
const alto = [1227, 1227, 1227, 1229, 1231, 1233, 1232, 1231, 1233, 1236, 1237];
export function forma(P, estado) {
  const neutra = estado === 'neutro';
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      a = Math.abs(x),
      y = P[i + 1],
      z = P[i + 2];
    if (y < 1.138) {
      const neck = S(1.135, 1.06, y);
      P[i] *= 1 - 0.081 * neck;
      P[i + 1] -= 0.047 * S(1.07, 1.008, y) * S(0.043, 0.102, z);
      P[i + 2] -= 0.024 * S(1.055, 1.007, y) * S(0.046, 0.105, z);
      P[i + 2] += S(0.047, 0.116, z) * S(1.099, 1.029, y) * (0.019 - 0.031 * S(0.01, 0.092, a));
    }
    if (z < -0.06) continue;
    if (
      a > 0.038 &&
      a < 0.19 &&
      y > 1.36 &&
      y < 1.52 &&
      !['piscar', 'choque', 'susto', 'carregar'].includes(estado)
    ) {
      const t = (a - 0.075) * 100,
        inf = linha(neutra ? infRep : borda, t),
        sup = linha(neutra ? supRep : superior, t);
      const u = limita((a - 0.111) / 0.049, -1, 1),
        arco = Math.sqrt(1 - u * u);
      const base = 1.431 + u * (neutra ? 0.002 : 0.007);
      const alvoInf = base - (neutra ? 0.021 : 0.018) * arco;
      const alvoSup = base + (neutra ? 0.034 : 0.022) * arco + 0.008 * u * arco;
      const k = S(0.054, 0.078, a) * S(0.17, 0.148, a) * S(0.135, 0.18, z);
      const w = S(inf + 0.0005, sup - 0.0005, y);
      const dy = mix(alvoInf - inf, alvoSup - sup, w);
      P[i + 1] += dy * k * S(0.044, 0.006, Math.abs(y - mix(inf, sup, w)));
      P[i + 2] += k * (0.0012 * bell(y - inf + 0.009, 0.008) - 0.0005 * bell(y - inf + 0.019, 0.005));
    }

    // Arredondar o queixo e unir a transição com a mandíbula.
    const maxilar = S(1.316, 1.17, y) * S(1.055, 1.115, y) * S(0.065, 0.19, a);
    P[i] *=
      1 - 0.05 * maxilar - 0.046 * S(1.19, 1.075, y) - 0.023 * bell(y - 1.59, 0.077) * S(0.138, 0.21, a);
    P[i + 1] += 0.003 * bell(a - 0.062, 0.031) * bell(y - 1.11, 0.05);
    P[i + 1] += 0.001 * bell(a - 0.12, 0.045) * bell(y - 1.129, 0.046);
    P[i + 2] -= 0.009 * bell(a - 0.113, 0.063) * bell(y - 1.149, 0.051);
    P[i + 1] -= 0.008 * bell(a - 0.074, 0.043) * bell(y - 1.11, 0.037);
    P[i + 2] += 0.013 * bell(a - 0.111, 0.052) * bell(y - 1.135, 0.065);
    // Base do nariz e asas.
    const nariz = S(0.261, 0.318, z) * S(1.276, 1.298, y) * S(1.397, 1.343, y);
    P[i] += Math.sign(x) * 0.004 * bell(a - 0.033, 0.023) * nariz;
    P[i + 1] += 0.009 * bell(a, 0.026) * bell(y - 1.297, 0.018) * S(0.28, 0.314, z);
    P[i + 2] += 0.011 * bell(a - 0.051, 0.02) * bell(y - 1.329, 0.026) * S(0.236, 0.292, z);
    P[i + 2] +=
      0.002 * bell(a, 0.035) * bell(y - 1.323, 0.023) * nariz +
      nariz * (0.008 * bell(a - 0.05, 0.021) * bell(y - 1.335, 0.024) + 0.0005 * bell(a, 0.028));
    P[i + 2] +=
      0.006 * bell(a - 0.145, 0.043) * bell(y - 1.347 + 0.36 * (a - 0.109), 0.019) * S(0.156, 0.219, z);
    P[i + 2] -= 0.011 * bell(a, 0.126) * bell(y - 1.125, 0.055) * S(0.174, 0.252, z) * S(1.195, 1.147, y);
    if (neutra) {
      const zona = S(0.163, 0.245, z) * S(0.183, 0.088, a) * S(1.16, 1.212, y) * S(1.38, 1.302, y);
      P[i + 1] += zona * (0.013 - 0.002 * bell(a, 0.052));
      P[i + 2] += zona * (0.009 * bell(a - 0.1, 0.057) * bell(y - 1.26, 0.053) - 0.006 * bell(a, 0.06));
      P[i + 2] -= 0.006 * bell(a - 0.126, 0.052) * bell(y - 1.331, 0.048);
    } else if (estado === 'frente' || estado === 'desafio' || estado === 'piscar' || estado === 'perfil') {
      // O lábio superior cobre os incisivos em arco e a borda inferior sobe um pouco.
      if (estado === 'desafio') {
        P[i + 1] -= 0.012 * bell(a, 0.054) * bell(y - 1.315, 0.034);
        P[i + 1] += 0.025 * bell(y - 1.09, 0.076);
      }
      const b = linha(labio, a * 100),
        q = linha(inferior, a * 100);
      const peso = S(0.14, 0.119, a) * S(0.158, 0.193, z);
      const assimetria = 0.005 * (x / 0.13) ** 3 * (estado === 'desafio' ? 1.7 : 1);
      P[i + 1] +=
        peso *
        ((1.252 + 2.48 * a * a - b) * bell(y - b, 0.016) +
          0.003 * bell(y - q, 0.012) +
          assimetria * bell(y - b, 0.029));
      P[i + 2] +=
        0.004 * bell(y - b, 0.01) * peso -
        0.012 * bell(a - 0.128, 0.011) * bell(y - 1.297, 0.011) +
        0.005 * bell(a - 0.147, 0.01) * bell(y - 1.292, 0.013) * S(0.145, 0.183, z);
    }
    if (neutra && a < 0.16 && y < 1.32 && z > 0.158) {
      const lo = linha(baixo, a * 100),
        hi = linha(alto, a * 100);
      const centro = 1.232 + 0.71 * a * a,
        k = S(0.122, 0.09, a) * S(0.168, 0.224, z);
      const w = S(lo + 0.0004, hi - 0.0004, y),
        d = y - mix(lo, hi, w);
      P[i + 1] += k * (centro - mix(lo, hi, w) + 0.0015 * (1 - 2 * w)) * S(0.045, 0.003, Math.abs(d));
      P[i + 2] += k * (0.004 * bell(d, 0.012) - 0.002 * bell(d, 0.003));
    }
  }
}
export function expressar(cab, DX, I) {
  const P = cab,
    ds = DX.cabeca;
  const base = P.slice();
  function suavizar(V, estado) {
    alisar(
      V,
      I,
      (i) => {
        const a = Math.abs(V[i * 3]),
          y = V[i * 3 + 1],
          z = V[i * 3 + 2];
        if (z < 0.14) return 0;
        const palma = bell(a - 0.108, 0.065) * bell(y - 1.436, 0.048);
        const nariz = bell(a - 0.024, 0.052) * bell(y - 1.314, 0.031);
        const boca = bell(a, 0.122) * bell(y - 1.232, 0.043);
        return Math.max(
          0.92 * bell(a - 0.092, 0.087) * bell(y - 1.131, 0.064),
          0.8 * palma,
          0.96 * nariz,
          (estado === 'neutro' ? 0.78 : 0.32) * boca,
        );
      },
      9,
      -0.03,
    );
  }
  forma(P, 'frente');
  suavizar(P, 'frente');
  for (const [nome, D] of Object.entries(ds)) {
    const Q = base.map((x, i) => x + D[i]);
    if (nome === 'neutro') {
      for (let i = 0; i < Q.length; i += 3) {
        const k =
          S(1.265, 1.3, base[i + 1]) * S(1.4, 1.355, base[i + 1]) * S(0.105, 0.061, Math.abs(base[i]));
        for (let j = i; j < i + 3; j++) Q[j] = mix(Q[j], base[j], k);
      }
    }
    forma(Q, nome);
    suavizar(Q, nome);
    if (nome === 'neutro') {
      // Repouso: relaxar a região nasolabial e a linha de contato dos lábios.
      for (let j = 0; j < Q.length; j += 3) {
        const a = Math.abs(Q[j]),
          y = Q[j + 1],
          z = Q[j + 2];
        const t = S(0.18, 0.235, z) * S(0.156, 0.102, a) * S(1.326, 1.273, y) * S(1.166, 1.21, y);
        const linea = 1.244 + 0.94 * a * a,
          dist = y - linea;
        Q[j + 1] -= 0.82 * t * dist * bell(dist, 0.012);
        Q[j + 2] = mix(z, 0.287 - 3.4 * a * a + 0.003 * bell(dist, 0.011), 0.91 * t);
      }
    }
    for (let i = 0; i < D.length; i++) D[i] = Q[i] - P[i];
  }
}
export function pele(c, p) {
  const [x, y, z] = p,
    a = Math.abs(x);
  if (z < 0.03) return c;
  const u = (a - 0.111) / 0.054;
  const arco = Math.sqrt(Math.max(0, 1 - u * u));
  const d = y - 1.431 - 0.007 * u + 0.018 * arco;
  const olho = bell(u, 0.99) * S(0.15, 0.192, z);
  const raiz = bell(a - 0.029, 0.007) * bell(y - 1.467, 0.022);
  const entre = bell(a, 0.028) * bell(y - 1.438, 0.004);
  const oclusao = bell(y - 1.44 - 0.29 * a, 0.019) * bell(a - 0.075, 0.077);
  const janela = S(1.36, 1.403, y) * S(1.45, 1.43, y) * olho;
  const sombra =
    0.12 * raiz +
    0.005 * entre +
    0.18 * oclusao +
    olho * (0.05 * bell(d + 0.017, 0.0035) - 0.074 * bell(d + 0.008, 0.006) + 0.07 * bell(d, 0.004));
  const ponta = bell(a - 0.052, 0.022) * bell(y - 1.325, 0.012);
  const asa = bell(a - 0.062, 0.011) * bell(y - 1.343, 0.017);
  const sulco = bell(a - 0.128, 0.011) * bell(y - 1.296, 0.011);
  const bordaLabio = 1.252 + 2.48 * a * a;
  const lab = linha(inferior, a * 100) + 0.003;
  const peso = S(0.144, 0.122, a) * S(0.161, 0.219, z);
  const dente = peso * (0.69 * bell(y - bordaLabio, 0.005) + 0.24 * bell(y - lab, 0.004));
  const labioInf = peso * bell(y - lab + 0.01, 0.009);
  const tom = [240, 168, 141];
  const maça = bell(a - 0.131, 0.052) * bell(y - 1.326, 0.046);
  return c.map((v, j) => {
    const cor = mix(v, tom[j], 0.35 * maça + 0.24 * bell(a, 0.05) * bell(y - 1.276, 0.032));
    const ruga = bell(y - 1.412 + 0.15 * (a - 0.16), 0.003) * bell(a - 0.173, 0.018);
    const grad =
      0.045 * bell(y - 1.325 + 3.6 * (a - 0.094) ** 2, 0.01) * bell(a - 0.115, 0.026) +
      0.182 * ruga +
      0.27 * bell(a - 0.041, 0.014) * bell(y - 1.309, 0.006) +
      0.025 * ponta +
      0.05 * asa +
      0.024 * bell(y - 1.3, 0.018) * bell(a, 0.046) +
      0.23 * sulco +
      0.09 * peso * bell(y - lab + 0.029, 0.01);
    const valor = mix(cor, [228, 126, 108][j], 0.26 * labioInf);
    const luz =
      S(0.03, 0.18, z) *
      (0.052 * bell(y - 1.303, 0.012) * bell(a, 0.024) +
        -0.063 * bell(y - 1.289, 0.015) * bell(a, 0.05) +
        0.16 * bell(y - 1.6 - 1.95 * (x - 0.07) ** 2, 0.019) * bell(x - 0.069, 0.096) +
        -0.033 * bell(y - 1.082, 0.069));
    return (
      (1 - luz) *
      mix(valor, [245, 170, 138][j], janela * 0.45) *
      (1 - (sombra + grad + dente) * [0.78, 1.13, 1.2][j]) *
      [0.997, 0.991, 0.987][j]
    );
  });
}
