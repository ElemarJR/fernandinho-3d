import { mix, S } from './base.mjs';
// Cor da ficha de expressões registrada na pele neutra. A máscara preserva
// os globos independentes e evita o fundo nas bordas da mandíbula.
export function tingir(ref, original, [x, y, z], grao) {
  const a = Math.abs(x);
  if (y < 1.16) {
    const queixo = gola(y, x, z);
    original = original.map((c, k) => c * (1 - 0.134 * queixo));
  }
  if (z < 0.065 || a > 0.257 || y < 1.06 || y > 1.784) return original;
  const g = (u, r) => Math.exp(-((u / r) ** 2));
  const u = 748.5 + 437 * x,
    v = 501 + (1.873 - y) * 435;
  const col = Math.floor(u),
    lin = Math.floor(v);
  const obter = (i, j, c) => ref.d[3 * ((lin + j) * ref.W + col + i) + c];
  const borda = S(53, 82, obter(0, 0, 0) - obter(0, 0, 2));
  const margem = (y < 1.375 && a > 0.095) || a > 0.175 ? borda : 1;
  const olho = S(0.099, 0.074, Math.abs(a - 0.11)) * S(1.406, 1.445, y) * S(1.566, 1.532, y);
  const w = S(0.074, 0.169, z) * S(0.248, 0.226, a) * S(1.07, 1.103, y) * S(1.662, 1.599, y);
  return original.map((c, k) => {
    const amostra = mix(
      mix(obter(0, 0, k), obter(1, 0, k), u - col),
      mix(obter(0, 1, k), obter(1, 1, k), u - col),
      v - lin,
    );
    const esclera = g(a - 0.107, 0.056) * g(y - 1.48, 0.031);
    const bolsa = g(a - 0.115, 0.053) * g(y - 1.417, 0.018);
    const tinta = mix(
      amostra + bolsa * [15, 25, 23][k],
      [174, 100, 73][k],
      Math.min(1, 1.46 * esclera) * olho,
    );
    const peso = margem * w * (0.99 - 0.05 * olho) * S(0.155, 0.096, Math.abs(x) * S(1.248, 1.13, y));
    // Sombras suaves da franja e dos cílios na pele.
    const arco = 1.605 + 0.068 * g(x + 0.123, 0.075) + 0.016 * g(x - 0.137, 0.044);
    const temporal = g(a - 0.198, 0.034) * g(y - 1.57, 0.104);
    const sombra = (0.26 * S(arco - 0.021, arco + 0.046, y) + 0.22 * temporal) * S(1.78, 1.735, y);
    const orbital =
      0.091 * g(y - 1.458, 0.017) * g(a - 0.108, 0.058) + 0.024 * g(y - 1.444, 0.03) * g(a - 0.111, 0.071);
    return (
      mix(
        c,
        tinta +
          1.57 * grao +
          24 * g(y - 1.217, 0.007) * g(a, 0.053) -
          5 * g(y - 1.235, 0.006) * g(a, 0.086) +
          [3, 0, -2][k] * g(a - 0.139, 0.049) * g(y - 1.337, 0.052) -
          10 * g(a - 0.042, 0.014) * g(y - 1.311, 0.011) +
          6 * g(y - 1.232, 0.009) * g(a, 0.072),
        peso,
      ) *
      (1 - (orbital + sombra * [0.82, 1.1, 1.18][k]) * S(0.069, 0.166, z))
    );
  });
}

function gola(y, x, z) {
  return S(1.138, 1.068, y) * S(0.291, 0.194, z) * S(0.158, 0.04, Math.abs(x));
}
