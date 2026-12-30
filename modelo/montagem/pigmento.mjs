import assert from 'node:assert/strict';
// Transferência para o espaço UV do personagem. A textura fica presa à malha e não depende da câmera.
import sharp from 'sharp';
const { min, max, abs, sin, cos, exp, PI, floor } = Math;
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
        0.52 +
        0.41 * sin(ang * 5 + u * 3 + sin(5 * u)) +
        0.258 * sin(ang * 11 + u * 8) +
        0.14 * sin(ang * 17 + sin(u * 7) * 2) +
        0.187 * sin(ang * 21 + u * 8) +
        0.116 * cos(ang * 37 - 5 * u);
      return [161, 103, 69].map((c, i) => c * (0.352 + 0.481 * u + 0.59 * luz + 0.12 * cos(u * 10 + 2 * v)));
    }
    if (tipo === 2) {
      const sx = scan(
        [
          [0, 257],
          [0.25, 231],
          [0.61, 195],
          [0.79, 189],
          [1, 201],
        ],
        u,
      );
      const sy = scan(
        [
          [0, 87],
          [0.25, 82],
          [0.61, 102],
          [0.79, 125],
          [1, 137],
        ],
        u,
      );
      const fio = sin(2 * PI * v);
      return raiz(sx + 9 * fio * u, sy - 9 * fio * (1 - u)).map(
        (c) => c * (1 + 0.097 * sin(39 * fio + 3 * u) + 0.054 * cos(72 * fio - 2 * u)),
      );
    }
    if (tipo < 5) {
      // A franja ocupa um leque. O sentido longitudinal permanece contínuo
      // na superfície de cada onda, inclusive no retorno sobre a têmpora.
      const sx = clamp(310 + 1.944 * x, 242, 388);
      const baixo = scan(
        [
          [240, 101],
          [250, 111],
          [274, 145],
          [300, 165],
          [323, 173],
          [346, 171],
          [367, 160],
          [384, 139],
          [390, 116],
        ],
        sx,
      );
      const alto = scan(
        [
          [240, 70],
          [258, 72],
          [289, 75],
          [312, 80],
          [339, 95],
          [366, 100],
          [390, 94],
        ],
        sx,
      );
      const sy = clamp(9.3 + 1.916 * y + 0.37 * z, alto, baixo - 5);
      const fio = sin(PI * 2 * v);
      const ruge =
        1 + 0.078 * sin(35 * fio + 3 * u) + 0.052 * cos(66 * fio + 7 * u) + 0.07 * sin(98 * fio + 5 * u);
      const ref = scan(
        [
          [242, 94],
          [255, 96],
          [274, 106],
          [296, 126],
          [315, 138],
          [335, 143],
          [352, 142],
          [375, 132],
          [387, 123],
        ],
        sx,
      );
      const ondulada = clamp(
        ref - (tipo === 0 ? 16 : tipo === 3 ? 5 : 0) - fio * (tipo === 3 ? 18 : 4) * sin(u * PI),
        alto,
        baixo - 4,
      );
      const tom =
        tipo === 3
          ? clamp(ref - 1 - 25 * fio * sin(PI * u) ** 0.52, alto, baixo - 3)
          : mix(sy, ondulada, 0.21);
      const raiz = 1 - 0.192 * smooth((0.35 - u) / 0.23) - 0.13 * smooth((u - 0.83) / 0.17);
      return [0, 1, 2].map((i) => (f(sx, tom, i) * 1.19 - [145, 100, 60][i] * 0.19) * ruge * raiz);
    }
    const ax = abs(x);
    // Cada região é amostrada da vista que mais mostra a direção dos fios.
    // Combinar gradualmente as vistas evita esticar a risca sobre a costeleta.
    const frente = smooth((z - 18) / 24) * smooth((63 - ax) / 18);
    const costas = smooth((-z - 45) / 26);
    const tx = 314 + 1.934 * x - 0.034 * y - 0.052 * z,
      ty = 19 + 1.87 * y + 0.318 * z;
    const faixa = scan(
      [
        [174, 145],
        [202, 109],
        [242, 94],
        [266, 130],
        [292, 155],
        [333, 165],
        [357, 153],
        [383, 124],
        [403, 110],
        [425, 148],
        [444, 159],
      ],
      tx,
    );
    const a = tx < 241 && ty > 82 ? raiz(tx, min(ty, faixa)) : testa(tx, min(ty, faixa));
    const zx = 1254 + 0.49 * ax - 1.806 * z;
    const zy = 22 + 1.84 * y - 0.059 * ax;
    const limite = scan(
      [
        [16, 1205],
        [48, 1171],
        [72, 1201],
        [88, 1244],
        [102, 1259],
        [134, 1261],
        [160, 1266],
        [185, 1269],
        [203, 1268],
        [223, 1274],
        [251, 1348],
        [325, 1318],
      ],
      zy,
    );
    const raizLateral = smooth((zy - 67) / 45) * smooth((242 - zy) / 50);
    const xa = max(limite, zx + 38 * smooth((1301 - zx) / 105) * raizLateral);
    const curvaOrelha = smooth((zy - 166) / 36) * smooth((282 - zy) / 27) * smooth((xa - 1285) / 29);
    const b = lado(mix(xa, max(xa, 1355 + 0.19 * (xa - 1350)), curvaOrelha), zy);
    const c = tras(778 - 0.681 * x, 8 + 0.685 * y);
    const angulo = smooth((z - 5) / 21) * smooth((76 - z) / 31) * smooth((ax - 19) / 22);
    const sx = 766 + 1.54 * ax - 1.076 * z;
    const sy = 25 + 1.796 * y;
    const contorno = scan(
      [
        [20, 738],
        [39, 693],
        [72, 673],
        [85, 740],
        [95, 802],
        [124, 814],
        [162, 824],
        [206, 826],
        [221, 832],
      ],
      sy,
    );
    const lat = smooth((212 - sy) / 37) * angulo * smooth((875 - sx) / 21);
    const topo = scan(
      [
        [670, 64],
        [701, 43],
        [742, 28],
        [792, 33],
        [838, 53],
        [866, 80],
        [884, 114],
      ],
      sx,
    );
    const xx = clamp(max(contorno + 8, sx), 660, 881);
    const meia = [0, 1, 2].map((i) => f(xx, clamp(max(topo, sy), 28, 175), i));
    const fibra = 1 + 0.048 * sin(0.93 * y - 0.53 * x + 2 * sin(0.15 * z + 0.05 * y));
    return a.map((q, i) => {
      const tom = mix(mix(mix(b[i], q, frente), meia[i], lat), c[i], costas);
      return fibra * (1.132 * tom - 0.132 * [169, 117, 81][i]);
    });
  }
  // Referência frontal. Só pigmentamos pele com pele. Lábios, dentes, pálpebras
  // e sobrancelhas ocupam ilhas próprias para continuar acompanhando as expressões.
  function rosto(x, y, z, tipo, u, v) {
    const a = abs(x);
    const g = (x, y = 0) => exp(-x * x - y * y);
    const ruido = sin(x * 134.33 + y * 27.71 + z * 47.33) * 4937.53;
    const grao = (ruido - floor(ruido) - 0.5) * 17;
    if (tipo === 1 || tipo === 2) {
      const inferior = tipo === 2;
      // Projeção calibrada pela distância entre os olhos e a ponta do nariz.
      const fx = 314 + 1.931 * x - 0.031 * y - 0.059 * z;
      const fy = 16.9 + 1.881 * y + 0.38 * z - 0.042 * x;
      const h = abs(fx - 309);
      const emFrente = smooth((z - 13) / 32);
      const natural = [252, 171, 132];
      const dobra = g((a - 33) / 9, (y - 132) / 6);
      const inferiorOlho = scan(
        [
          [0, 206],
          [12, 225],
          [21, 239],
          [37, 246],
          [61, 245],
          [72, 236],
          [89, 226],
          [105, 245],
        ],
        h,
      );
      const linhaBoca = scan(
        [
          [0, 321],
          [16, 317],
          [28, 313],
          [49, 303],
          [66, 285],
          [89, 281],
        ],
        h,
      );
      const limite = scan(
        [
          [0, 383],
          [32, 379],
          [60, 352],
          [91, 316],
          [112, 268],
        ],
        h,
      );
      const acima = scan(
        [
          [0, 176],
          [28, 178],
          [50, 168],
          [79, 138],
          [90, 175],
        ],
        h,
      );
      const debaixo = smooth((fy - inferiorOlho) / 10) * smooth((limite - fy) / 17);
      const testa = smooth((fy - acima) / 17) * smooth((209 - fy) / 12);
      const ponte = smooth((18 - h) / 7) * smooth((fy - 182) / 25) * smooth((310 - fy) / 17);
      const zona = max(
        testa,
        ponte,
        debaixo * smooth((inferior ? fy - linhaBoca - 15 : linhaBoca - fy - 2) / 8),
      );
      const forca = emFrente * smooth((89 - h) / 32) * zona;
      const textura = [0, 1, 2].map((c) => f(clamp(fx, 212, 411), clamp(fy, 156, 382), c));
      const centro = abs(u - 0.5);
      const arco = centro / 0.1;
      const distancia = inferior ? 38 * v : 134 * (1 - v);
      const labios = g((distancia - 2.41) / (inferior ? 2.55 : 2), arco / 1.01);
      // A cor dos lábios segue a borda da boca, acima e abaixo dos dentes.
      const bocaX = clamp(311 + (u - 0.5) * 640, 234, 389);
      const bocaY = scan(
        inferior
          ? [
              [234, 290],
              [250, 290],
              [271, 310],
              [289, 331],
              [311, 336],
              [334, 331],
              [351, 317],
              [376, 286],
              [389, 284],
            ]
          : [
              [234, 290],
              [250, 290],
              [271, 306],
              [289, 318],
              [311, 321],
              [334, 316],
              [351, 307],
              [376, 283],
              [389, 284],
            ],
        bocaX,
      );
      const yM = bocaY + (inferior ? 1 : -1) * (3 + 1.73 * distancia);
      const perto = smooth((1.2 - arco) / 0.28) * smooth(((inferior ? 15 : 9.6) - distancia) / 7);
      return natural.map((base, i) => {
        // Separar a pele permanente da dobra que acompanha o sorriso.
        const boca = smooth((h - 24) / 27) * smooth((fy - 253) / 19);
        const k = inferior ? 0.23 * smooth((fy - 342) / 14) : 0.554 - 0.3 * boca;
        const ponte =
          smooth((y - 109) / 11) * smooth((140 - y) / 9) * smooth((22 - a) / 7) * smooth((z - 51) / 24);
        const nariz = f(746 + 1.75 * x, 738 + 1.85 * (y - 124) - 0.004 * x * x, i);
        const vinco = g((a - 25) / 11, (y - 110.4 + 0.022 * (a - 24) ** 2) / 1.69) * emFrente;
        const pele = mix(mix(base, textura[i], k * forca), nariz, ponte * 0.66) * (1 - 0.115 * vinco);
        const borda = f(bocaX, clamp(yM, 241, 375), i);
        const tom = mix(pele, borda, perto * (0.406 + 0.125 * smooth((arco - 0.27) / 0.43)));
        const contorno = g(distancia / 1.19) * smooth((1.11 - arco) / 0.18);
        return tom * (1 - 0.258 * contorno) + grao - (i === 0 ? 3 : 11) * dobra - (i === 0 ? 1 : 23) * labios;
      });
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
      // Incisivos mais largos no centro, com bordas arredondadas independentes.
      const a = abs(t + 0.006);
      const n = a * (4.05 + 1.22 * a * a);
      const j = abs(n - Math.round(n));
      const canto = 1 - smooth((abs(t) - 0.791 + 0.117 * abs(2 * faixa - 1) ** 4) / 0.123);
      const perto = clamp((v - 0.5) / 0.125);
      const dentro = v > 0.5 && v < 0.625;
      const interior = [46, 12, 7].map(
        (base, i) =>
          base * (1 - 0.77 * t * t) + [233, 98, 95][i] * g((perto - 0.865) / 0.267, (t - 0.08) / 0.523),
      );
      const esmalte = canto * smooth((b - 0.014) / 0.048) * smooth((1.078 - b - 0.127 * g(j / 0.09)) / 0.046);
      const divisao = 0.047 * g(j / 0.04) + 0.051 * g(j / 0.09) * b;
      const luz =
        0.843 -
        0.079 * g(faixa / 0.132) -
        divisao -
        0.042 * faixa +
        0.017 * t * t +
        0.021 * cos(6.28 * (j - 0.5));
      return [255, 242, 230].map((base, i) => mix(interior[i], base * luz, dentro ? 0 : esmalte));
    }
    if (tipo === 4 || tipo === 8) {
      const a = (u * 2 - 1) * 12.52 + 0.31;
      const b = (v * 2 - 1) * 5.4 + 2.23 + min(0, v - 0.21) * 21.7 - 0.099 * a;
      const d = Math.hypot(a, b);
      const iris = smooth((d - 5.94) / 0.384);
      const px = 705 + (tipo === 4 ? -1 : 1) * a * 1.85,
        py = 676 + b * 1.78;
      const brilho = 0.263 * g((a + (tipo === 4 ? -1 : 1) * 1.73) / 0.94, (b + 1.41) / 0.88);
      return [249, 237, 229].map((base, i) =>
        mix(mix(f(px, py, i), base - (13 * a * a) / 155, iris), 253, brilho),
      );
    }
    if (tipo === 7 || tipo === 11) {
      const ang = 2 * PI * v;
      // Os fios acompanham a curva da sobrancelha, inclusive ao franzir a testa.
      const x = 320 + 76 * u;
      const cy = scan(
        [
          [320, 230],
          [332, 226],
          [355, 216],
          [374, 207],
          [385, 205],
          [396, 208],
        ],
        x,
      );
      const q = cos(ang);
      const y = cy + q * (5.74 - 1.14 * u) + 0.34 * sin(u * 93 + q * 4.9);
      const borda = 0.49 * smooth((abs(q) - 0.21) / 0.79);
      return [241, 158, 119].map((base, i) =>
        mix(f(x, y, i), base, clamp(borda + 0.176 * u * u + 0.043 * cos(u * PI * 2))),
      );
    }
    if (tipo === 6 || tipo === 10) {
      const h = scan(
        [
          [0, 239],
          [0.37, 243],
          [0.68, 241],
          [1, 223],
        ],
        u,
      );
      return [0, 1, 2].map((i) =>
        mix(f(334 + 48 * u, h + 2.4 + 9.6 * v, i), [243, 156, 125][i], 0.22 + 0.72 * v),
      );
    }
    if (tipo === 5 || tipo === 9) return [184, 104, 72].map((b, i) => b + grao);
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
