import assert from 'node:assert/strict';
// Transferência para o espaço UV do personagem. A textura fica presa à malha e não depende da câmera.
import sharp from 'sharp';
const { min, max, abs, sin, cos, exp, PI, sqrt, floor } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t;
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
function scan(pontos, y) {
  let i = 1;
  while (i < pontos.length - 1 && pontos[i][0] < y) ++i;
  const a = pontos[i - 1],
    b = pontos[i];
  return mix(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0])));
}
async function fonte(file) {
  const {
    data,
    info: { width },
  } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return (x, y, c) => {
    const i = 3 * (floor(y) * width + floor(x)) + c,
      a = x - floor(x),
      b = y - floor(y),
      w = width * 3;
    return mix(mix(data[i], data[i + 3], a), mix(data[i + w], data[i + w + 3], a), b);
  };
}
// Recortar cada região antes da projeção evita que o fundo ou a testa apareçam na borda das mechas.
function amostra(f, poligono, escala = 1) {
  const busca = [];
  const inicio = Math.ceil(min(...poligono.map((p) => p[0])) + 2);
  const fim = Math.floor(max(...poligono.map((p) => p[0])) - 2);
  for (let x = inicio; x <= fim; x++) {
    const ys = [];
    for (let i = 0; i < poligono.length; i++) {
      const [x1, y1] = poligono[i],
        [x2, y2] = poligono[(i + 1) % poligono.length];
      if (x1 <= x !== x2 <= x) ys.push(mix(y1, y2, (x - x1) / (x2 - x1)));
    }
    ys.sort((a, b) => a - b);
    busca[x] = ys;
  }
  return (x, y) => {
    x = clamp(x, inicio, fim);
    const ys = busca[Math.round(x)];
    let yy = -1e6;
    for (let i = 0; i < ys.length - 1; i += 2) {
      const margem = min(3, (ys[i + 1] - ys[i]) * 0.48);
      const ponto = clamp(y, ys[i] + margem, ys[i + 1] - margem);
      if (abs(y - ponto) < abs(y - yy)) yy = ponto;
    }
    return [0, 1, 2].map((c) => f(x * escala, yy * escala, c));
  };
}
export async function pigmentos() {
  const f = await fonte('modelo/fight/expressoes.png'),
    costas = await fonte('modelo/fight/ficha.png');
  const testa = amostra(f, [
    [183, 132],
    [184, 111],
    [209, 76],
    [230, 59],
    [250, 57],
    [268, 36],
    [310, 23],
    [339, 22],
    [379, 34],
    [418, 69],
    [445, 113],
    [446, 149],
    [429, 157],
    [404, 117],
    [386, 108],
    [377, 139],
    [349, 159],
    [321, 161],
    [284, 146],
    [259, 118],
    [239, 96],
    [209, 118],
    [198, 146],
  ]);
  const lado = amostra(f, [
    [1124, 107],
    [1125, 85],
    [1167, 60],
    [1195, 34],
    [1237, 22],
    [1273, 22],
    [1300, 32],
    [1332, 50],
    [1364, 68],
    [1397, 110],
    [1406, 149],
    [1401, 198],
    [1371, 262],
    [1336, 306],
    [1306, 327],
    [1316, 279],
    [1342, 249],
    [1346, 205],
    [1327, 187],
    [1304, 190],
    [1274, 223],
    [1249, 217],
    [1256, 157],
    [1240, 114],
    [1211, 93],
    [1197, 88],
    [1181, 107],
    [1140, 113],
  ]);
  const tras = amostra(
    costas,
    [
      [733, 48],
      [747, 23],
      [767, 11],
      [794, 10],
      [813, 22],
      [824, 39],
      [821, 69],
      [808, 101],
      [795, 113],
      [773, 115],
      [752, 105],
      [738, 77],
    ],
    2172 / 900,
  );
  const raiz = amostra(f, [
    [179, 114],
    [193, 89],
    [220, 67],
    [242, 59],
    [237, 94],
    [209, 116],
    [201, 140],
    [206, 196],
    [190, 174],
  ]);
  function cabelo(x, y, z, tipo, u, v) {
    // As cinco mechas livres seguem a curva da onda, com UV longitudinal
    // próprio. Assim a textura não muda bruscamente ao virar sobre a têmpora.
    if (tipo > 5) {
      const ang = v * 2 * PI;
      const luz =
        0.45 +
        0.41 * sin(ang * 5 + u * 3 + sin(5 * u)) +
        0.258 * sin(ang * 11 + u * 8) +
        0.14 * sin(ang * 17 + sin(u * 7) * 2) +
        0.109 * sin(ang * 21 + u * 8);
      return [161, 103, 69].map((c, i) => c * (0.517 + 0.175 * u + 0.455 * luz + 0.12 * cos(u * 10 + 2 * v)));
    }
    if (tipo < 5 && tipo !== 2) {
      const w = sin(2 * PI * v),
        t = sin(PI * u);
      const sx = 246 + 136 * u + 2 * sin(6 * u) * w;
      const guia = scan(
        [
          [246, 90],
          [257, 93],
          [273, 103],
          [296, 120],
          [315, 135],
          [335, 142],
          [350, 143],
          [365, 139],
          [383, 127],
        ],
        sx,
      );
      const faixa = tipo === 0 ? -18 : tipo === 1 ? 1 : tipo === 3 ? -6 : 3;
      const sy = guia + (faixa - w * (tipo === 3 ? 20 : 6) + 1.8 * cos(7 * u + 2 * v)) * t;
      const fibra =
        1 +
        0.19 * sin(15 * w + 2.3 * u + sin(6 * u)) +
        0.126 * cos(28 * w + 5 * u) +
        0.071 * sin(43 * w + 6 * u);
      return [0, 1, 2].map((c) => f(sx, sy, c) * fibra * (0.902 + 0.147 * sin(u * PI * 3)));
    }
    const ax = abs(x);
    const front = smooth((z - 26) / 33) * smooth((58 - ax) / 17);
    const back = smooth((-z - 16) / 46);
    const tx = 313 + 1.84 * x - 0.02 * y - 0.028 * z,
      ty = 17 + 1.65 * y + 0.225 * z;
    const margem = scan(
      [
        [180, 126],
        [210, 102],
        [241, 91],
        [260, 109],
        [284, 139],
        [321, 154],
        [349, 152],
        [382, 122],
        [396, 101],
        [417, 117],
        [444, 140],
      ],
      tx,
    );
    const yy = min(ty, margem - 4) + 3 * clamp((ty - margem + 4) / 13);
    const a = tx < 244 && ty > 92 ? raiz(tx, yy) : testa(tx, yy);
    const faixa = smooth((z - 38) / 20) * smooth((47 - ax) / 13);
    const brilho = 1 - 0.13 * faixa * smooth((ty - 103) / 47);
    const zx = 1266 + 0.54 * ax - 1.87 * z;
    const zy = 18 + 1.83 * y;
    const inicio = scan(
      [
        [10, 1247],
        [44, 1208],
        [66, 1202],
        [86, 1229],
        [100, 1259],
        [118, 1270],
        [180, 1266],
        [217, 1278],
        [269, 1352],
        [320, 1323],
      ],
      zy,
    );
    const b = lado(max(inicio, zx + 6 + 47 * smooth((1305 - zx) / 120) * smooth((zy - 30) / 58)), zy);
    const c = tras(778 - 0.681 * x, 8 + 0.685 * y);
    return a.map(
      (q, i) =>
        brilho *
        mix(mix(b[i], q, front), c[i], back) *
        (1 + 0.023 * sin(1.14 * y - 0.53 * x + 2 * sin(0.15 * z + 0.05 * y))),
    );
  }
  // Referência frontal. Só pigmentamos pele com pele. Lábios, dentes, pálpebras
  // e sobrancelhas ocupam ilhas próprias para continuar acompanhando as expressões.
  function rosto(x, y, z, tipo, u, v) {
    const a = abs(x);
    const g = (x, y = 0) => exp(-x * x - y * y);
    const ruido = sin(x * 134.33 + y * 27.71 + z * 47.33) * 4937.53;
    const grao = (ruido - floor(ruido) - 0.5) * 12;
    if (tipo === 1 || tipo === 2) {
      const inferior = tipo === 2;
      const fx = 311 + 1.89 * x - 0.023 * y - 0.046 * z;
      const fy = 23.8 + 0.046 * x + 1.87 * y + 0.346 * z;
      // Restringir o mapeamento ao interior das bochechas e às asas do nariz.
      const h = abs(fx - 309);
      const alto = 242 + 11 * g((h - 49) / 20) - 53 * g(h / 14);
      const limite = 317 - 31 * (h / 64) ** 2;
      const op = smooth((z - 18) / 33) * smooth((86 - h) / 24) * smooth((377 - fy - 0.011 * h * h) / 22);
      const p = op * smooth((fy - alto) / 13) * smooth((inferior ? 381 - fy : limite - fy) / 8);
      const q = op * smooth((fy - 179) / 27) * smooth((199 - fy) / 10);
      const k =
        (inferior ? p * smooth((fy - (339 - 39 * (h / 60) ** 2)) / 12) : max(p, q)) *
        smooth((78 - h) / 23 + 0.21) *
        smooth((61 + abs(fy - 291) * 0.16 - h) / 24);
      const textura = [0, 1, 2].map((c) => f(clamp(fx, 217, 405), clamp(fy, 154, 381), c));
      const natural = [254, 174, 134];
      const dobra = g((a - 32) / 10, (y - 134) / 7);
      const labio = g((y - 155 + 0.012 * x * x) / 4, x / 23);
      const maca = g((a - 31) / 12, (y - 119) / 7);
      // Pigmentação das asas e narinas da vista neutra, sem incluir boca ou olhos.
      const nu = 746 + x * 1.84,
        nv = 502 + 1.805 * y + 0.075 * z;
      const limitePele = 766 - 0.0016 * (nu - 746) ** 2;
      const mascara =
        smooth((nv - 693) / 14) *
        smooth((limitePele - nv) / 9) *
        smooth((49 - a) / 15) *
        smooth((z - 36) / 25) *
        (inferior ? 0 : 1);
      return natural.map(
        (base, c) =>
          mix(
            mix(base, textura[c], k * 0.63),
            f(clamp(nu, 651, 837), clamp(nv, 635, 766), c),
            mascara * 0.6,
          ) +
          grao +
          4 * maca -
          (c === 0 ? 8 : 19) * dobra -
          (c === 0 ? 1 : 31) * labio,
      );
    }
    if (tipo === 3) {
      const t = 2 * u - 1;
      const faixa =
        v < 0.5
          ? 1.13 * v
          : v < 0.625
            ? 0.565 + (0.034 * (v - 0.5)) / 0.125
            : 0.599 + (0.401 * (v - 0.625)) / 0.375;
      const b = faixa < 0.58 ? faixa / 0.58 : (1 - faixa) / 0.42;
      const ang = (t + 0.03) * 4.9;
      const fracao = ang - floor(ang);
      const j = min(fracao, 1 - fracao);
      const dentes =
        (v > 0.502 && v < 0.622 ? 0 : 1) *
        clamp((0.865 - abs(t) - 0.24 * abs(2 * faixa - 1) ** 4) * 12) *
        smooth((b - 0.016 - 0.053 * g(j / 0.15)) / 0.079) *
        smooth((1 - b + 0.075) / 0.108);
      const div = 0.196 * g(j / 0.038) + 0.081 * g(j / 0.08) * b;
      const val = 0.872 - 0.072 * faixa - 0.27 * g(faixa / 0.22) - div * 0.46 - 0.074 * t * t;
      return [255, 248, 240].map((c, i) => mix([68, 15, 11][i], c * val, dentes));
    }
    if (tipo === 4 || tipo === 8) {
      const a = (u * 2 - 1) * 12.9 + 1.02,
        b = (v * 2 - 1) * 7.32 + 1.39;
      const d = Math.hypot(a, b),
        ang = Math.atan2(b, a);
      const pr = max(clamp((d - 5.62) * 2.9), smooth((0.095 - v) / 0.055));
      const iris = clamp((d - 3.26) * 3);
      const brilho = clamp((1.02 - Math.hypot(a + (tipo === 4 ? -1 : 1) * 1.6, b + 1.71)) * 2);
      return [247, 236, 230].map((base, i) => {
        const col = mix(
          [28, 19, 17][i],
          [104, 94, 91][i] + 8 * sin(45 * ang) - 36 * g((d - 5.2) / 0.56),
          iris,
        );
        return mix(mix(col, base, pr), 254, brilho);
      });
    }
    if (tipo === 7 || tipo === 11) {
      const ang = 2 * PI * v;
      const fio = sin(26 * cos(ang) + u * 9 + 3 * cos(6 * u)) * 0.55 + sin(48 * cos(ang) + 16 * u) * 0.45;
      const borda = smooth((abs(cos(ang)) - 0.36) / 0.61);
      const raiz = smooth((0.19 - u) / 0.23);
      return [85, 42, 27].map((b, i) =>
        mix(b + fio * 37, [247, 164, 125][i], clamp(0.04 + raiz * 0.16 + 0.48 * borda + 0.44 * u * u)),
      );
    }
    return [251, 170, 135].map((b) => b + grao);
  }
  return { cabelo, rosto, f };
}
// Cada retalho ocupa uma ilha retangular própria, com margem para filtragem e mipmaps.
export async function pintar(doc, partes, atlas, amostrar, nome) {
  const [W, H] = atlas;
  const data = Buffer.alloc(W * H * 3, 128);
  const uv = [];
  for (const {
    ilha: [x0, y0, x1, y1],
    pontos,
    N,
    M,
    tipo,
  } of partes) {
    const w = x1 - x0,
      h = y1 - y0;
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) uv.push((x0 + (w * i) / N + 0.5) / W, (y0 + (h * j) / M + 0.5) / H);
    if (nome === 'fight_hair' && tipo > 6) continue;
    const p = [0, 0, 0];
    for (let y = y0 - 4; y <= y1 + 4; y++) {
      const v = clamp((y - y0) / h),
        b = v * M,
        j = min(floor(b), M - 1);
      for (let x = x0 - 4; x <= x1 + 4; x++) {
        const u = clamp((x - x0) / w),
          a = u * N,
          i = min(floor(a), N - 1);
        const l = (N + 1) * 3,
          k = l * j + 3 * i;
        for (let c = 0; c < 3; c++)
          p[c] = mix(
            mix(pontos[k + c], pontos[k + c + 3], a - i),
            mix(pontos[k + l + c], pontos[k + l + c + 3], a - i),
            b - j,
          );
        const out = amostrar(p[0], p[1], p[2], tipo, u, v);
        assert.ok(out.every(Number.isFinite), nome);
        for (let c = 0; c < 3; c++) data[3 * (y * W + x) + c] = clamp(Math.round(out[c]), 0, 255);
      }
    }
  }
  const img = await sharp(data, { raw: { width: W, height: H, channels: 3 } })
    .png()
    .toBuffer();
  return { uv, tex: doc.createTexture(nome).setImage(img).setMimeType('image/png') };
}
