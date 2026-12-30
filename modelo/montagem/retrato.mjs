// Unidades locais da prancha frontal. Y cresce do topo até o queixo, Z para a frente.
import sharp from 'sharp';
import { Vector3, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute } from 'three';
const { sin, cos, PI, abs, exp, sqrt, max, min } = Math;
const sat = (t) => min(1, max(0, t)),
  mix = (a, b, t) => a + (b - a) * t;
const G = (x, y = 0) => exp(-x * x - y * y),
  skin = [0.95, 0.322, 0.19];
const cor = (c, l) => c.map((v) => sat(v * l));
const tom = (c, d, t) => c.map((v, i) => mix(v, d[i], sat(t)));
function perfil(rows, y) {
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1][0] < y) i++;
  const a = rows[max(i - 1, 0)],
    b = rows[i],
    c = rows[i + 1],
    d = rows[min(i + 2, rows.length - 1)];
  const h = c[0] - b[0],
    t = sat((y - b[0]) / h);
  return b.slice(1).map((v, j) => {
    const k = j + 1;
    return (
      mix(v, c[k], t * t * (3 - 2 * t)) +
      h * t * (1 - t) * (((1 - t) * (c[k] - a[k])) / (c[0] - a[0]) - (t * (d[k] - v)) / (d[0] - b[0]))
    );
  });
}
// Largura, contorno anterior e occipital.
const crânio = [
  [12, 0.1, 0, 0],
  [21, 34, 41, -44],
  [40, 53, 61, -59],
  [65, 57, 69, -65],
  [88, 56, 73, -65],
  [103, 55, 67, -62],
  [120, 54, 70, -57],
  [137, 51, 71, -54],
  [150, 47, 69, -42],
  [161, 40, 76, -18],
  [171, 32, 81, 5],
  [178, 25, 79, 25],
  [182, 17, 73, 36],
  [184, 0.1, 56, 55],
];
function relevo(x, y) {
  const a = abs(x);
  const pele =
    6 * G((a - 30) / 17, (y - 120) / 12) +
    8 * G((a - 20) / 20, (y - 94) / 8) +
    4 * G(x / 13, (y - 98) / 8) -
    6 * G((a - 24) / 18, (y - 103) / 10) +
    9 * G(x / 9, (y - 111) / 20) +
    7 * G(x / 12, (y - 129) / 10) +
    5 * G((a - 10) / 7, (y - 130) / 5) -
    3 * G((a - 9) / 4, (y - 134) / 2) +
    3 * G(x / 22, (y - 143) / 6) +
    1 * G(x / 21, (y - 171) / 10) -
    4 * G((a - 31) / 6, (y - 136) / 5);
  // União suave da ponte, ponta e asas do nariz, na mesma superfície da face.
  const unir = (p, q, k) => max(p, q) + k * sat(1 - abs(p - q) / k) ** 2 * 0.25;
  const ponta =
    13 +
    11 * sqrt(max(0, 1 - (x / 12.4) ** 2 - ((y - 131) / 8.1) ** 2)) -
    15 * max(0, (x / 12.4) ** 2 + ((y - 131) / 8.1) ** 2 - 1);
  const asa = 16 - 7 * (((a - 10) / 7) ** 2 + ((y - 132) / 6) ** 2);
  return unir(unir(pele, ponta, 7), asa, 7);
}
function zface(x, y) {
  const [w, f, b] = perfil(crânio, y);
  return mix(b, f, 0.5) + (f - b) * 0.5 * sqrt(max(0, 1 - (x / w) ** 2)) + relevo(x, y);
}
function expressão(key, s) {
  const v = (k) => +(key === k || key === k + (s > 0 ? 'Left' : 'Right'));
  return {
    blink: v('eyeBlink'),
    wide: v('eyeWide'),
    sq: v('eyeSquint'),
    down: v('browDown'),
    up: v('browInnerUp'),
    out: v('browOuterUp'),
    smile: v('mouthSmile'),
    jaw: v('jawOpen'),
    frown: v('mouthFrown'),
    upper: v('mouthUpperUp'),
    lower: v('mouthLowerDown'),
    close: v('mouthClose'),
    puck: v('mouthPucker') + 0.6 * v('mouthFunnel'),
    puff: v('cheekPuff'),
    sneer: v('noseSneer'),
  };
}
// Fios orientados ao longo das curvas. Uma textura compartilhada pelas mechas.
async function fios(doc) {
  const width = 512,
    height = 512,
    data = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width; i++)
    for (let j = 0; j < height; j++) {
      const u = i / width,
        t = (2 * PI * j) / height + 0.028 * sin(6 * u + (4 * PI * j) / height) + 0.06 * u;
      const f = cos(54 * t) + 0.7 * cos(102 * t + u * 3) + 0.42 * cos(147 * t) + 0.6 * cos(21 * t - 4 * u);
      const k = min(255, 222 + f * 18 + 9 * sin(7 * t + u * 4));
      data.fill(Math.round(k), 3 * (j * width + i), 3 * (j * width + i + 1));
    }
  const png = await sharp(data, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
  return doc.createTexture('fight_hair').setImage(png).setMimeType('image/png');
}
export async function reconstruir(doc, tipo) {
  const root = doc.getRoot(),
    skinRig = root.listSkins()[0],
    bone = (n) => skinRig.listJoints().findIndex((j) => j.getName().endsWith(':' + n));
  const head = bone('Head'),
    neck = bone('Neck'),
    alta = tipo === 'alta';
  const acc = (type, a, Type = Float32Array) =>
    doc.createAccessor().setType(type).setBuffer(root.listBuffers()[0]).setArray(new Type(a));
  for (const n of root.listNodes())
    if (/^(cilios|fios|dentes|olho_|gengiva)/.test(n.getName())) {
      for (const a of root.listAnimations())
        for (const c of a.listChannels()) if (c.getTargetNode() === n) c.dispose();
      n.dispose();
    }
  // A escala é comum a face, cabelo, orelhas e deslocamentos das expressões.
  const unidade = 0.00362, topo = 1.13 + 180 * unidade;
  function perfilFight([x, y, z, cor]) {
    const frente = sat((z + 16) / 58);
    const maxilar = G((y - 147) / 31) * G((z + 6) / 40);
    return [
      x * (1.006 + .081 * G((y - 116) / 46) * frente),
      y + maxilar * 5 - 4.4 * G((y - 102) / 33) * frente,
      z + 9 * frente - 4 * maxilar + 3 * G(x / 16, (y - 129) / 11) * frente,
      cor,
    ];
  }
  for (const m of root.listMeshes())
    if (m.getName().startsWith('orelha')) {
      for (const p of m.listPrimitives()) {
        const a = p.getAttribute('POSITION');
        for (let i = 0; i < a.getCount(); i++) {
          const [x, y, z] = a.getElement(i, []);
          a.setElement(i, [x * 1.16, topo - 126 * unidade + (y - 1.36) * 1.11, z * 1.44 + 0.039]);
        }
      }
    }
  // Reforço suave da palma e do punho em torno do eixo do antebraço.
  for (const m of root.listMeshes()) {
    if (m.getName() === 'camisa') {
      for (const p of m.listPrimitives()) {
        const a = p.getAttribute('POSITION');
        for (let i = 0; i < a.getCount(); i++) {
          const [x, y, z] = a.getElement(i, []);
          const k = sat((.93 - y) / .27);
          a.setElement(i, [x * (1 + .06 * k), y - .049 * k, z * (1 + .07 * k)]);
        }
      }
    }
    if (!m.getName().startsWith('braco_')) continue;
    for (const p of m.listPrimitives()) {
      const a = p.getAttribute('POSITION');
      for (let i = 0; i < a.getCount(); i++) {
        const [x, y, z] = a.getElement(i, []);
        const k = .35 * G((y - .645) / .115) + .22 * G((y - .528) / .078);
        const eixoZ = .049 - .075 * sat((y - .59) / .2);
        a.setElement(i, [x + (x - Math.sign(x) * .249) * k, y - .15 * max(0, .625 - y), z + (z - eixoZ) * k]);
      }
    }
  }
  function montar(nome, desenhar) {
    const mesh = root.listMeshes().find((m) => m.getName() === nome),
      keys = mesh.getExtras().targetNames || [];
    const normais = [],
      uv = [],
      indices = [],
      pos = [],
      rgb = [],
      joints = [],
      weights = [],
      deltas = keys.map(() => []);
    function grade(N, M, fn, invert = false, j = head) {
      const base = pos.length / 3;
      for (let b = 0; b <= M; b++)
        for (let a = 0; a <= N; a++) {
          const u = a / N,
            v = b / M,
            [x, y, z, c] = perfilFight(fn(u, v, ''));
          if (c.normal) normais.push([pos.length, c.normal]);
          pos.push(unidade * x, topo - unidade * y, unidade * z);
          rgb.push(...c);
          uv.push(...(c.uv || [u, v]));
          const peso = j === neck ? sat((y - 154) / 38) : 1;
          joints.push(j, head, 0, 0);
          weights.push(peso, 1 - peso, 0, 0);
          keys.forEach((k, i) => {
            const [X, Y, Z] = perfilFight(fn(u, v, k));
            deltas[i].push((X - x) * unidade, (y - Y) * unidade, (Z - z) * unidade);
          });
          if (a < N && b < M) {
            const p = base + b * (N + 1) + a,
              q = p + N + 1;
            indices.push(...(invert ? [p, p + 1, q, p + 1, q + 1, q] : [p, q, p + 1, p + 1, q, q + 1]));
          }
        }
    }
    desenhar(grade);
    const geo = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(pos, 3))
      .setIndex(indices);
    geo.computeVertexNormals();
    for (const [offset, normal] of normais) normal.normalize().toArray(geo.attributes.normal.array, offset);
    const p = doc
      .createPrimitive()
      .setIndices(acc('SCALAR', indices, Uint32Array))
      .setAttribute('POSITION', acc('VEC3', pos))
      .setAttribute('NORMAL', acc('VEC3', geo.attributes.normal.array))
      .setAttribute('COLOR_0', acc('VEC3', rgb))
      .setAttribute('JOINTS_0', acc('VEC4', joints, Uint16Array))
      .setAttribute('WEIGHTS_0', acc('VEC4', weights))
      .setMaterial(
        doc
          .createMaterial(nome + 'Fight')
          .setMetallicFactor(0)
          .setRoughnessFactor(nome === 'cabeca' ? 0.78 : 0.59)
          .setDoubleSided(true),
      );
    if (nome === 'cabeca') p.setExtras({ retrato: { topo, unidade } });
    if (nome === 'cabelo') p.setAttribute('TEXCOORD_0', acc('VEC2', uv));
    for (const [i, d] of deltas.entries())
      p.addTarget(doc.createPrimitiveTarget(keys[i]).setAttribute('POSITION', acc('VEC3', d)));
    for (const old of mesh.listPrimitives()) mesh.removePrimitive(old);
    mesh.addPrimitive(p);
  }
  montar('cabeca', (grade) => {
    grade(
      36,
      6,
      (u, v) => [
        (25 - 4 * v) * sin(2 * PI * u),
        143 + (49 - 4 * cos(2 * PI * u)) * v,
        (26 - 10 * v) * cos(2 * PI * u) + 5 * v,
        cor(skin, 0.49 + 0.24 * v),
      ],
      false,
      neck,
    );
    // A borda da abertura é compartilhada em coordenadas pelos lábios e pela arcada.
    const N = alta ? 400 : 240;
    function boca(t, v, key) {
      const a = min(1, abs(t)),
        e = expressão(key, t),
        p = a * a,
        r = (1 - p * p) ** 0.51;
      const x = sin(t * PI * 0.2) * (45 + 8 * e.smile - 9 * e.puck);
      const centro = 149 - (p * (.57 + .43 * p)) * (1 + 21.6 * e.smile - 6 * e.frown - 7 * e.jaw) - 4 * e.jaw;
      const abertura = 1.1 + 10.5 * e.smile + 4 * e.upper + 4 * e.lower - 0.85 * e.close;
      const arco = v - 0.5 - 0.045 * sat((v - 0.55) / 0.06);
      const y =
        centro +
        r *
          (arco * abertura +
            e.jaw *
              (v < 0.565 ? -8 + v : v > 0.599 ? 21 + v : (29 * (v - 0.565)) / 0.034 - 8 + v));
      const z = 79 - 42 * p + 6.5 * p * p + 3 * e.puck - 2 * e.jaw * v;
      return [x, y, z];
    }
    for (const baixo of [0, 1])
      grade(N, (alta ? 2 : 1) * (baixo ? 32 : 94), (u, v, key) => {
        const t = (u - 0.5) * 2 * PI,
          y = baixo ? 146 + 38 * v : 12 + 134 * v,
          [w, f, b] = perfil(crânio, y);
        const scalp = sat((68 - y) / 30) ** 1.5;
        const x = w * sin(t) * (1 - 0.21 * scalp),
          a = abs(x),
          front = sat(cos(t) * 4);
        const e = expressão(key, x),
          cheek = front * G((a - 32) / 16, (y - 121) / 12),
          chin = sat((y - 143) / 25);
        const z = mix(b, f, 0.5 + 0.5 * cos(t)) * (1 - 0.18 * scalp) + front * relevo(x, y);
        const socket = G((a - 24) / 19, (y - 103) / 13),
          nose = G(x / 15, (y - 132) / 8);
        let c = tom(skin, [0.94, 0.175, 0.115], 0.69 * cheek + 0.67 * nose * front);
        c = cor(
          c,
          1 -
            front *
              (0.87 * socket +
                0.36 * G((a - 31) / 8, (y - 136) / 7) +
                0.52 * G(x / 16, (y - 136) / 3) +
                0.19 * G(x / 22, (y - 160) / 5) +
                0.36 * G(x / 42, (y - 45) / 20)),
        );
        c = cor(
          c,
          1 -
            0.37 * front * G((a - 13) / 6, (y - 120) / 16) -
            0.9 * front * G((a - 9) / 3.2, (y - 136) / 2.1),
        );
        c = cor(
          c,
          1 +
            front *
              (0.2 * G((a - 32) / 12, (y - 120) / 6) -
                0.44 * G((a - 24) / 19, (y - 112) / 5) -
                0.26 * G((a - 11) / 13, (y - 97) / 11) -
                0.34 * G((a - 4) / 2, (y - 95) / 7) -
                0.39 * G((x - 13) / 27, (y - 60) / 12) -
                0.35 * G((a - 48) / 9, (y - 81) / 30)),
        );
        c = cor(
          c,
          1 +
            front *
              (0.28 * G((a - 30) / 13, (y - 120) / 5) -
                0.11 * G((a - 30) / 11, (y - 132) / 4) -
                0.24 * G((a - 16) / 5, (y - 132) / 4) -
                0.28 * G((a - 27) / 9, (y - 113) / 4)),
        );
        const h = t / (PI * 0.2),
          d = abs(y - 146),
          k = sat(1 - (abs(h) - 1) * 2.6);
        const [X, Y, Z] = boca(h, baixo, key);
        const l = G(d / (baixo ? 17 - 10 * min(1, h * h) : 7 + 4 * min(1, h * h))) * k;
        const lip = G((d - 1.7) / 3.3) * sat((1.09 - abs(h)) * 5);
        c = cor(c, 1 - 0.59 * front * G((a - 16 - 0.43 * (y - 135)) / 2.6, (y - 138) / 10));
        c = tom(c, [0.51, 0.132, 0.082], 0.73 * lip);
        c = cor(
          c,
          (1 - 0.36 * abs(sin(t)) ** 4) * (1 - 0.32 * G(d / 1.4) * k - 0.65 * G((abs(h) - 1) / 0.21, d / 9)),
        );
        return [
          mix(x + Math.sign(x) * cheek * e.puff * 5, X, l),
          mix(
            y + 9 * chin * e.jaw - 5 * cheek * e.smile - 3 * cheek * e.wide - 2 * nose * e.sneer,
            Y + y - 146,
            k * sat(1 - d / (baixo ? 33 : 17 + 13 * min(1, h * h))),
          ),
          mix(
            z -
              6 * e.wide * front * G((a - 24) / 20, (y - 105) / 17) +
              cheek * (6.5 * e.smile + 5 * e.puff - 4.1 * e.wide) -
              chin * e.jaw * 3,
            Z,
            l,
          ) +
            (1.90 + e.jaw) * lip +
            front * (baixo ? 3.7 * G(x / 24, (y - 155) / 6) : 0),
          c,
        ];
      });
    grade(N / 5, 64, (u, v, key) => {
      const a = 2 * u - 1,
        [x, y, z] = boca(a, v, key);
      let c = v > 0.4 && v < 0.7 ? [0.037, 0.01, 0.005] : [0.056, 0.014, 0.009];
      if (v > 0.115 + .08 * a ** 4 && v < 0.89 - .10 * a ** 4 && abs(a) < .96 && (v < 0.57 || v > 0.599))
        c = cor([1, 0.98, 0.92], 0.95 - 0.80 * a ** 4 - 0.082 * G(sin(PI * a * 4) / 0.23));
      const f = v < 0.55 ? v / 0.55 : v > 0.65 ? (1 - v) / 0.35 : 0.99;
      return [x, y, z - (1 - a * a) * (0.8 * sin(PI * v) ** 0.3), cor(c, 0.94 + 0.06 * f)];
    });
    for (const s of [-1, 1]) {
      // Redistribuir a superfície ao abrir os olhos preserva o diâmetro da íris.
      function olho(u, v, key) {
        const e = expressão(key, s),
          a = 2 * u - 1,
          b = 2 * v - 1,
          r = max(0, 1 - a * a) ** 0.47,
          x = s * (25.1 + a * 13.1 + 4.35 * e.wide * r - 1.2 * e.wide * (1 - b * b) * r);
        const y =
          105 +
          r *
            (b * (9.4 - 9.33 * e.blink - 2 * e.sq) + e.wide * (6.5 * b - 1.5 * (1 - b * b))) +
          r * (e.down * (1 - a) * 3.45 * (1 - v) - e.sq * v * 5.5 - e.smile * v * 5.4);
        if (e.wide)
          return [
            x,
            y,
            max(
              zface(x, y) - 4,
              66.8 - 8.25 * a + 6.8 * sqrt(max(0, 1 - a * a)) * sqrt(max(0, 1 - b * b)) - 1.2 * b * b,
            ),
          ];
        const z = e.blink
          ? zface(x, y) - 0.4
          : max(
              zface(x, y) + 0.8,
              68.5 - 10 * a * a - 7 * a - 3 * b * b + 2.7 * G((a + 0.12) / 0.45, (b + 0.32) / 0.72),
            );
        return [x, y, z];
      }
      grade(
        56,
        36,
        (u, v, key) => {
          const a = 2 * u - 1,
            b = 2 * v - 1;
          const d = Math.hypot(14 * a + .58, 8 * b + 1.91);
          let c = tom([1, 0.96, 0.93], [0.12, 0.185, 0.23], 6.78 - d);
          c = tom(c, [0.013, 0.009, 0.008], 4.65 - d);
          c = tom(c, [1, 1, 1], 1.65 - Math.hypot(14 * a + .58 + s * 1.6, 8 * b + 3.25));
          const matiz = cor(c, 0.98 - 0.68 * G(v / 0.23) - 0.25 * a * a - 0.26 * G((v - 1) / 0.25));
          matiz.normal = new Vector3(s * (a + 0.17), -0.55 * b, 1);
          return [...olho(u, v, key), matiz];
        },
        s < 0,
      );
      for (const baixo of [0, 1])
        grade(
          56,
          8,
          (u, v, key) => {
            const [x, y, z] = olho(u, baixo, key),
              r = sin(PI * u) ** 0.55;
            const Y = y + (baixo ? 1 : -1) * v * 6 * r;
            return [
              x,
              Y,
              mix(z, zface(x, Y) - 1, v) + (baixo ? 0.95 : 1.5) * sin(v * PI) * r,
              cor(skin, (baixo ? 0.68 : 0.65) - 0.55 * G(v / 0.2)),
            ];
          },
          s < 0 === !!baixo,
        );
      grade(
        32,
        12,
        (u, v, key) => {
          const e = expressão(key, s),
            a = 2 * PI * v,
            x = s * (6.8 + 36 * u),
            r = (0.06 + 0.94 * sin(PI * u) ** 0.37) * (5.15 - 2.9 * u);
          const y =
            100.5 -
            7 * sin(u * 2.5) +
            e.down * (8 - 13 * u + 1.5 * cos(PI * u)) -
            30 * e.up * (1 - u) -
            13 * e.out * u +
            cos(a) * r;
          return [
            x,
            y,
            zface(x, y) + 1.95 + sin(a) * r * .69,
            cor([0.165, 0.051, 0.017], 0.79 + 0.29 * cos(a * 4)),
          ];
        },
        s > 0,
      );
    }
  });
  montar('cabelo', cabelo);
  root
    .listMeshes()
    .find((m) => m.getName() === 'cabelo')
    .listPrimitives()[0]
    .getMaterial()
    .setBaseColorTexture(await fios(doc));
  sombrear(root);
}
function cabelo(grade) {
  const castanho = [0.275, 0.102, 0.038];
  grade(240, 84, (u, v) => {
    const t = 2 * PI * u,
      q = cos(t);
    const contorno =
      1.82 - q - 0.04 * q * q + 0.13 * cos(3 * t) + 0.04 * G(q / 0.2) + 0.39 * G((q + 1) / 0.49);
    const costeleta = exp(-(((q - 0.215) / 0.172) ** 8));
    const a = mix(contorno, 2.14 - 0.18 * (q - 0.215), costeleta) * v;
    const w =
      t +
      0.19 * sin(3.8 * a + t) +
      0.17 * cos(a * 3.1) +
      0.05 * sin(5 * t + a) +
      0.21 * sin(t) * G((a - 1.45) / 0.72);
    const fase = w * 17 + .86 * sin(w * 5 - 2 * a),
      onda = cos(fase) + 0.26 * cos(fase * 2) + 0.17 * cos(4 * fase + a);
    const r =
      1 +
      0.042 * onda * sat((1 - v) * 6) -
      0.16 * sat((v - 0.963) / 0.037) -
      0.039 * G((q - 0.32) / 0.26, (a - 1.89) / 0.47);
    const x = 64 * sin(t) * sin(a) * r,
      y = 84 - 81 * cos(a) * r,
      z = -5 + 80 * q * sin(a) * r;
    const c = cor(castanho, (0.78 + 0.24 * onda + 0.2 * sin(3 * w)) * (0.17 + 1.43 * G((y - 47) / 49)));
    c.uv = [v, w / PI];
    return [x, y, z, c];
  });
  function mecha(p, raio, l = 1) {
    const path = new CatmullRomCurve3(p.map((a) => new Vector3(...a))),
      n = 40;
    const { normals, binormals } = path.computeFrenetFrames(n, false);
    grade(
      n,
      40,
      (u, v) => {
        const a = v * 2 * PI,
          i = Math.round(u * n),
          onda = cos(4 * a + 3 * u) + 0.41 * cos(10 * a - 2 * u) + 0.25 * cos(19 * a + u);
        const r = raio * (0.015 + 0.985 * sin(u * PI) ** 0.77) * (1 + 0.029 * onda);
        const P = path
          .getPointAt(u)
          .addScaledVector(normals[i], r * cos(a))
          .addScaledVector(binormals[i], r * sin(a));
        return [
          P.x,
          P.y,
          P.z,
          cor(
            castanho,
            l *
              (0.84 + 0.32 * onda + 0.31 * sin(3 * a)) *
              (1 - 0.48 * u ** 3) *
              (0.56 + 1.31 * G((P.y - 48) / 45)),
          ),
        ];
      },
      true,
    );
  }
  mecha([[-44, 47, 37], [-26, 39, 71], [2, 50, 78], [28, 55, 75], [41, 44, 47]], 2.4, 1.29);
  mecha([[-27, 45, 39], [-15, 30, 67], [3, 31, 70], [29, 26, 56], [54, 45, 34], [55, 62, 4]], 4.2, .95);
  mecha([[-32, 36, 47], [-19, 38, 73], [-3, 57, 77], [22, 60, 76], [35, 44, 69]], 3.3, .81);
  mecha([[-31, 30, 49], [-43, 37, 62], [-56, 56, 44], [-42, 65, 31]], 3.5, 1.25);
  mecha([[-26, 30, 55], [-4, 24, 68], [18, 36, 72], [43, 36, 58], [52, 51, 38]], 4.6, 1.16);
  mecha(
    [
      [-24, 28, 38],
      [-7, 17, -17],
      [21, 40, -62],
      [7, 74, -78],
      [-9, 107, -71],
      [-12, 136, -31],
    ],
    14,
    1.08,
  );
  mecha(
    [
      [-18, 30, 15],
      [-22, 29, -42],
      [-30, 70, -70],
      [-21, 110, -65],
      [0, 150, -28],
    ],
    13,
    0.9,
  );
  mecha(
    [
      [-43, 78, 17],
      [-55, 60, 32],
      [-46, 39, 54],
      [-30, 35, 58],
      [-20, 42, 62],
    ],
    10,
  );
  mecha(
    [
      [-36, 43, 58],
      [-28, 25, 58],
      [-7, 17, 48],
      [25, 19, 41],
      [46, 36, 29],
      [51, 52, 14],
      [48, 63, 4],
      [31, 68, -6],
    ],
    13,
    1.3,
  );
  mecha(
    [
      [-31, 42, 53],
      [-16, 29, 63],
      [9, 32, 61],
      [38, 37, 49],
      [52, 57, 25],
      [48, 61, 13],
      [35, 71, 0],
    ],
    13,
    1.22,
  );
  mecha(
    [
      [-35, 45, 41],
      [-26, 37, 67],
      [-10, 39, 70],
      [13, 55, 76],
      [33, 49, 66],
      [46, 36, 40],
    ],
    8,
    1.24,
  );
}

// Oclusão local em repouso por projeções da malha, sem depender das luzes do visualizador.
function sombrear(root) {
  const partes = root
    .listMeshes()
    .filter((m) => ['cabeca', 'cabelo'].includes(m.getName()))
    .map((m) => m.listPrimitives()[0]);
  const vs = partes.map((p) => p.getAttribute('POSITION').getArray());
  const n = vs.reduce((n, v) => n + v.length / 3, 0),
    oclusao = new Float32Array(n),
    total = new Float32Array(n);
  const D = 384,
    mapa = new Float32Array(D * D),
    idx = new Int32Array(n),
    z = new Float32Array(n);
  for (let k = 0; k < 64; k++) {
    const a = k * 2.39996,
      b = (k + 0.5) / 32 - 1,
      r = sqrt(1 - b * b),
      sx = sin(a),
      cx = cos(a);
    mapa.fill(-Infinity);
    let j = 0;
    for (const pos of vs)
      for (let i = 0; i < pos.length; i += 3, j++) {
        const x = pos[i] * 335,
          y = (pos[i + 1] - 1.51) * 335,
          w = pos[i + 2] * 335;
        const q = x * sx + w * cx;
        const p = (idx[j] = Math.round(D / 2 + x * cx - w * sx) + D * Math.round(D / 2 + y * r - q * b));
        const d = (z[j] = q * r + y * b);
        for (let h = -D; h <= D; h += D)
          for (let l = -1; l <= 1; l++) mapa[p + h + l] = max(mapa[p + h + l], d);
      }
    j = 0;
    for (const parte of partes) {
      const norm = parte.getAttribute('NORMAL').getArray();
      for (let i = 0; i < norm.length; i += 3, j++) {
        const dot = abs((norm[i] * sx + norm[i + 2] * cx) * r + norm[i + 1] * b);
        const delta = mapa[idx[j]] - z[j];
        total[j] += dot;
        if (delta > 3) oclusao[j] += dot * sat(1 - (delta - 3) / 47);
      }
    }
  }
  let j = 0;
  for (const parte of partes) {
    const c = parte.getAttribute('COLOR_0').getArray();
    for (let i = 0; i < c.length; i += 3, j++) {
      const t = sat((oclusao[j] / (total[j] || 1)) * 1.0);
      c[i] *= 1 - 0.72 * t;
      c[i + 1] *= 1 - 0.84 * t;
      c[i + 2] *= 1 - 0.88 * t;
    }
  }
}
