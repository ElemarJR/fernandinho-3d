// Gera a R50: o modelo Original levado às proporções e ao rosto da ficha Fight. Não precisa do Blender.
// Uso, na raiz do eximia-fight: node personagens/fernandinho-3d/modelo/fight/r50/gerar.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normais, S, limita, mix } from './base.mjs';
import { alisar, mirar } from './deforma.mjs';
import { moldar, SORRISO, EXPRESSOES } from './rosto.mjs';
import { foto, pontos, vazar, mistura, VISTA } from './pintura.mjs';
import { SOBR, sobrancelha, dentes, lingua, pintaOlho, OLHO } from './pecas.mjs';
import { tingir } from './repouso.mjs';
import { ale, curva, uni, sub, tam } from './base.mjs';
import * as cb from './cabelo.mjs';
import * as cp from './corpo.mjs';
const aqui = path.dirname(fileURLToPath(import.meta.url)),
  exigir = createRequire(path.join(process.cwd(), 'package.json')),
  sharp = exigir('sharp');
const { NodeIO } = exigir('@gltf-transform/core'),
  { ALL_EXTENSIONS } = exigir('@gltf-transform/extensions'),
  { prune } = exigir('@gltf-transform/functions');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS),
  doc = await io.read(path.join(aqui, '../../fernandinho_jogo.glb')),
  raiz = doc.getRoot(),
  buf = raiz.listBuffers()[0];
raiz.listAnimations().forEach((a) => a.dispose());
const no = (n) => raiz.listNodes().find((q) => q.getMesh() && q.getName() === n),
  prim = (n) => no(n).getMesh().listPrimitives()[0],
  pele = no('cabeca').getSkin(),
  osso = (n) => pele.listJoints().findIndex((o) => o.getName().replace(/^mixamorig[:_]?/, '') === n);
const bruto = async (arq) => {
  const r = await sharp(arq).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { d: r.data, W: r.info.width, H: r.info.height };
};
const dado = (tipo, a) => doc.createAccessor().setType(tipo).setBuffer(buf).setArray(a);
const textura = async (nome, T, W, H, q = 88) =>
  doc
    .createTexture(nome)
    .setMimeType('image/jpeg')
    .setImage(
      await sharp(Buffer.from(T), { raw: { width: W, height: H, channels: 3 } })
        .jpeg({ quality: q, mozjpeg: true })
        .toBuffer(),
    );
const material = (nome, tex, cor) => {
  const m = doc.createMaterial(nome).setRoughnessFactor(0.7).setMetallicFactor(0);
  if (tex) m.setBaseColorTexture(tex);
  if (cor) m.setBaseColorFactor([...cor.map((c) => (c / 255) ** 2.2), 1]);
  return m;
};
function misto(n, exp) {
  // malha do Original com uma expressão aplicada
  const p = prim(n),
    P = Float32Array.from(p.getAttribute('POSITION').getArray()),
    ns = no(n).getMesh().getExtras().targetNames || [];
  p.listTargets().forEach((t, i) => {
    const nome = t.getName() || ns[i],
      k = exp[nome] ?? exp[nome.replace(/(Left|Right)$/, '')];
    if (!k) return;
    const D = t.getAttribute('POSITION').getArray();
    for (let j = 0; j < P.length; j++) P[j] += k * D[j];
  });
  return P;
}
const Icab = prim('cabeca').getIndices().getArray(),
  molda = moldar(misto('cabeca', SORRISO), Icab),
  passar = (P, f = molda) => {
    const Q = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) Q.set(f([P[i], P[i + 1], P[i + 2]]), i);
    return Q;
  };
const trocar = (n, Q) => {
  const p = prim(n);
  p.listTargets().forEach((t) => {
    p.removeTarget(t);
    t.dispose();
  });
  no(n).getMesh().setExtras({}).setWeights([]);
  p.getAttribute('POSITION').setArray(Q);
  p.getAttribute('NORMAL').setArray(normais(Q, p.getIndices().getArray()));
};
const porAlvos = (p, alvos) => {
  for (const [n, a] of Object.entries(alvos)) {
    const t = doc.createPrimitiveTarget(n).setAttribute('POSITION', dado('VEC3', a.P));
    if (a.N) t.setAttribute('NORMAL', dado('VEC3', a.N));
    p.addTarget(t);
  }
};
const nova = (nome, g, mat, joint = 'Head') => {
  if (g.I.some((i) => i >= g.P.length / 3) || !g.P.every(Number.isFinite))
    throw Error('Geometria inválida em ' + nome);
  const n = g.P.length / 3,
    J = new Uint16Array(4 * n),
    W = new Float32Array(4 * n);
  for (let i = 0; i < n; i++) {
    J[4 * i] = osso(joint);
    W[4 * i] = 1;
  }
  const p = doc
    .createPrimitive()
    .setMaterial(mat)
    .setIndices(dado('SCALAR', g.I))
    .setAttribute('POSITION', dado('VEC3', g.P))
    .setAttribute('NORMAL', dado('VEC3', g.N ?? normais(g.P, g.I)))
    .setAttribute('JOINTS_0', dado('VEC4', J))
    .setAttribute('WEIGHTS_0', dado('VEC4', W));
  if (g.C) p.setAttribute('COLOR_0', dado(g.C.length === (g.P.length / 3) * 4 ? 'VEC4' : 'VEC3', g.C));
  if (g.UV) p.setAttribute('TEXCOORD_0', dado('VEC2', g.UV));
  if (g.alvos) porAlvos(p, g.alvos);
  const q = doc.createNode(nome).setMesh(doc.createMesh(nome).addPrimitive(p)).setSkin(pele);
  if (g.alvos)
    q.getMesh()
      .setExtras({ targetNames: Object.keys(g.alvos) })
      .setWeights(Object.keys(g.alvos).map(() => 0));
  no('cabeca').getParentNode() ? no('cabeca').getParentNode().addChild(q) : raiz.listScenes()[0].addChild(q);
};

// abertura da boca na ficha: [borda de baixo, borda de cima]
const boca = (x) =>
  x > 0.137
    ? null
    : [
        curva([[1.211], [1.2145], [1.229], [1.258], [1.302]], x / 0.137)[0],
        curva([[1.2515], [1.2545], [1.264], [1.281], [1.302]], x / 0.137)[0],
      ];

// ---------------------------------------------------------------- forma da cabeça
const cab = passar(misto('cabeca', SORRISO));
{
  // longe de olho, nariz e boca a pele fica lisa como a da ficha
  const perto = (x, y, z) => {
    x = Math.abs(x);
    const e = (cx, cy, a, b) => Math.hypot((x - cx) / a, (y - cy) / b);
    return z < 0.05
      ? 9
      : Math.min(
          e(0.112, 1.437, 0.07, 0.04),
          e(0, 1.335, 0.08, 0.055),
          e(0.03, 1.243, 0.12, 0.044),
          e(0.11, 1.28, 0.05, 0.04),
        );
  };
  alisar(cab, Icab, (i) => S(0.95, 1.35, perto(cab[3 * i], cab[3 * i + 1], cab[3 * i + 2])), 60);
  alisar(cab, Icab, (i) => 1 - S(1.14, 1.19, cab[3 * i + 1]), 90); // mandíbula e queixo sem vinco
  // o lábio de cima da ficha é fino: a pele entre o nariz e a boca fica reta
  alisar(
    cab,
    Icab,
    (i) => {
      const x = Math.abs(cab[3 * i]),
        y = cab[3 * i + 1];
      if (cab[3 * i + 2] < 0.17 || x > 0.125) return 0;
      const b = boca(x)[1];
      return (
        0.9 *
        S(b + 0.004, b + 0.013, y) *
        (1 - S(b + 0.03, b + 0.045, y)) *
        (1 - S(0.095, 0.125, x)) *
        (x < 0.04 ? 1 - S(1.283, 1.292, y) : 1)
      );
    },
    40,
  );
}
// deslocamento de cada expressão em relação ao sorriso, já passado pela deformação
const girado = (P, [gx, gy]) => {
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (let i = 0; i < P.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], P[i]);
    hi[i % 3] = Math.max(hi[i % 3], P[i]);
  }
  const c = lo.map((v, k) => (v + hi[k]) / 2),
    Q = new Float32Array(P.length),
    a = (gx * Math.PI) / 180,
    e = (-gy * Math.PI) / 180;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] - c[0],
      y = P[i + 1] - c[1],
      z = P[i + 2] - c[2],
      z1 = z * Math.cos(e) + y * Math.sin(e),
      y1 = y * Math.cos(e) - z * Math.sin(e);
    Q.set(
      [c[0] + x * Math.cos(a) + z1 * Math.sin(a), c[1] + y1, c[2] + z1 * Math.cos(a) - x * Math.sin(a)],
      i,
    );
  }
  return Q;
};
const delta = (n) => {
  const base = passar(misto(n, SORRISO)),
    r = {};
  for (const [e, m] of Object.entries(EXPRESSOES)) {
    let P = misto(n, m);
    if (/^olho/.test(n) && m.olhar) P = girado(P, m.olhar);
    P = passar(P);
    for (let i = 0; i < P.length; i++) P[i] -= base[i];
    r[e] = P;
  }
  return r;
};
const DX = Object.fromEntries(['cabeca', 'olho_D', 'olho_E'].map((n) => [n, delta(n)]));
const comAlvos = (n, D, comN) => {
  const p = prim(n),
    B = p.getAttribute('POSITION').getArray(),
    N0 = p.getAttribute('NORMAL').getArray(),
    I = p.getIndices().getArray(),
    al = {};
  for (const [e, d] of Object.entries(D)) {
    let N;
    if (comN) {
      N = normais(
        B.map((v, i) => v + d[i]),
        I,
      );
      for (let i = 0; i < N.length; i++) N[i] -= N0[i];
    }
    al[e] = { P: d, N };
  }
  porAlvos(p, al);
  no(n)
    .getMesh()
    .setExtras({ targetNames: Object.keys(al) })
    .setWeights(Object.keys(al).map(() => 0));
};
for (const [e, D] of Object.entries(DX.cabeca)) {
  // canto da boca caído; queixo e bochecha esticam sem enrugar
  const ca = EXPRESSOES[e].canto;
  if (ca)
    for (let i = 0; i < D.length; i += 3) {
      const x = Math.abs(cab[i] + D[i]),
        y = cab[i + 1] + D[i + 1];
      if (cab[i + 2] > 0.05) {
        const w = Math.exp(-(((x - 0.088) / 0.034) ** 2)) * Math.exp(-(((y - 1.235) / 0.045) ** 2));
        D[i + 1] += ca * w;
        D[i] += Math.sign(cab[i]) * 0.03 * w;
      }
    }
  const Q = cab.map((q, i) => q + D[i]);
  alisar(
    Q,
    Icab,
    (i) => {
      const x = Math.abs(cab[3 * i]),
        y = cab[3 * i + 1];
      if (cab[3 * i + 2] < 0.02) return 0;
      const c = boca(x);
      return c ? S(c[0] - 0.01, c[0] - 0.026, y) : S(1.3, 1.26, y);
    },
    50,
  );
  for (let i = 0; i < D.length; i++) D[i] = Q[i] - cab[i];
}
import { expressar, pele as corPele } from './expressao.mjs';
expressar(cab, DX, Icab);
trocar('cabeca', cab);
comAlvos('cabeca', DX.cabeca, true);
for (const n of ['olho_D', 'olho_E']) {
  for (const e of ['choque', 'piscar']) {
    const d = DX[n][e];
    for (let i = 2; i < d.length; i += 3) d[i] -= 0.051;
  }
  trocar(n, passar(misto(n, SORRISO)));
  comAlvos(n, DX[n]);
}
for (const n of ['dentes', 'gengiva']) no(n).dispose();
const vista = mirar(cab, Icab),
  toca = (x, y) => vista.frente(x, y)[2];

// ---------------------------------------------------------------- pele
const expressoes = await bruto(path.join(aqui, '../expressoes.png'));
const ficha = await bruto(path.join(aqui, '../ficha.png'));
const naSobr = (x, y) => {
  let m = 9;
  for (let i = 0; i <= 40; i++) {
    const a = curva(SOBR.eixo, i / 40);
    m = Math.min(m, Math.hypot(x - a[0], y - a[1]));
  }
  return m;
};
const castanho = ([r, g, b]) => b / g < 0.7 || r < 120,
  fundo = ([r, , b]) => b > r * 0.93;
const frente = foto(ficha, 'frente', (u, v, c) => {
  const x = Math.abs(u + 0.004);
  if (fundo(c) || v < 1.075 || v > 1.64 || x > 0.218) return false;
  if (Math.hypot((x - 0.112) / 0.06, (v - 1.437) / 0.034) < 1) return false;
  if (naSobr(x, v) < 0.019) return false;
  const b = boca(x);
  if (b && v > b[0] - 0.005 && v < b[1] + 0.005) return false;
  return !((v > 1.5 || x > 0.195) && castanho(c));
});
const lado = foto(ficha, 'lado', (z, v, c) => {
  if (fundo(c) || v < 1.1 || v > 1.62 || z < -0.045 || z > 0.3) return false;
  if (z > 0.155 && v > 1.405 && v < 1.515) return false;
  if (z > 0.17 && v > 1.205 && v < 1.315) return false;
  return !((v > 1.33 && z < 0.08) || v > 1.5) || !castanho(c);
});
const BASE = [240, 167, 134],
  n1024 = 1536;
{
  const W = n1024,
    H = W,
    T = new Float32Array(W * H * 3),
    cheio = new Uint8Array(W * H),
    UV = prim('cabeca').getAttribute('TEXCOORD_0').getArray(),
    N = prim('cabeca').getAttribute('NORMAL').getArray(),
    velha = await bruto(path.join(aqui, '../../montagem/tex_head.png'));
  // O segundo quadrante UV guarda a pele em repouso, sem os vincos de ataque.
  const ref = expressoes;
  const R = cab.map((v, i) => v + DX.cabeca.neutro[i]);
  ajustar(R, 'cabeca', 'neutro');
  acabamento(R, Icab);
  const repouso = new Float32Array(T.length);
  // mapa do que se vê de frente, para separar o que está atrás do lábio e dentro do nariz
  const G = 400,
    Z = new Float32Array(G * G).fill(-9),
    gx = (x) => ((x + 0.3) / 0.6) * G,
    gy = (y) => ((y - 1.0) / 0.7) * G;
  {
    const a = new Float32Array((cab.length / 3) * 2);
    for (let i = 0; i < a.length / 2; i++) {
      a[2 * i] = gx(cab[3 * i]) / G;
      a[2 * i + 1] = gy(cab[3 * i + 1]) / G;
    }
    pontos(a, Icab, G, G, (x, y, t, w) => {
      const z = w.reduce((s, q, k) => s + q * cab[3 * Icab[t + k] + 2], 0),
        i = y * G + x;
      if (z > Z[i]) Z[i] = z;
    });
  }
  pontos(UV, Icab, W, H, (x, y, t, w) => {
    const de = (A) => [0, 1, 2].map((k) => w.reduce((s, q, j) => s + q * A[3 * Icab[t + j] + k], 0)),
      p = de(cab),
      n = de(N),
      i = y * W + x,
      ax = Math.abs(p[0]);
    cheio[i] = 1;
    const tapado =
      Z[limita(Math.round(gy(p[1])), 0, G - 1) * G + limita(Math.round(gx(p[0])), 0, G - 1)] - p[2];
    const f1 = frente(ax - 0.004, p[1]),
      f2 = frente(-ax - 0.004, p[1]),
      l = lado(p[2], p[1]),
      fr = mistura(f1, f2, 0.5),
      kf = S(0.25, 0.72, n[2]) * S(1.085, 1.1, p[1]);
    let c = l;
    if (p[2] < -0.02) c = mistura(c, [226, 150, 116], S(-0.02, -0.12, p[2]));
    if (fr) c = mistura(c, fr, kf);
    c = mistura(c, BASE, 0.17);
    if (p[2] > 0.17 && p[1] < 1.34 && p[1] > 1.24)
      c = mistura(
        c,
        [242, 164, 134],
        0.62 * S(0.235, 0.31, p[2]) * S(1.335, 1.29, p[1]) * S(1.247, 1.273, p[1]),
      );

    c = mistura(
      c,
      [172, 94, 77],
      0.16 *
        S(0.246, 0.283, p[2]) *
        Math.exp(-(((p[1] - 1.3 - 3.8 * ax * ax) / 0.01) ** 2 + (ax / 0.047) ** 2)),
    );
    c = mistura(
      c,
      [232, 155, 131],
      0.7 * S(0.066, 0.14, ax) * S(1.268, 1.172, p[1]) * S(1.085, 1.136, p[1]) * S(0.05, 0.19, p[2]),
    );
    if (p[1] < 1.16) c = mistura(c, [214, 137, 97], S(1.16, 1.048, p[1]) * S(0.306, 0.108, p[2])); // pescoço na sombra do queixo
    if (ax < 0.13 && p[2] > 0.17) {
      const q = boca(ax),
        d = p[1] > (q[0] + q[1]) / 2 ? p[1] - q[1] : q[0] - p[1];
      c = mistura(
        c,
        [214, 118, 98],
        0.51 * (1 - S(0.003, p[1] > q[1] ? 0.0085 : 0.013, Math.abs(d))) * (1 - S(0.1, 0.13, ax)),
      );
    } // lábio
    const b = boca(ax); // boca por dentro
    if (b && p[1] > b[0] - 0.02 && p[1] < b[1] + 0.012 && p[2] > 0.13)
      c = mistura(c, [116, 45, 36], S(0.015, 0.039, tapado));
    if (ax < 0.07 && p[1] > 1.295 && p[1] < 1.345 && p[2] > 0.25)
      c = mistura(c, [112, 52, 38], 0.04 * S(0.002, 0.019, tapado)); // narina
    const ui = x / W,
      vi = y / H;
    if (ui > 0.622 && vi < 0.31 && ui < 0.73) {
      const j = 3 * (Math.floor(vi * velha.H) * velha.W + Math.floor(ui * velha.W));
      c = [velha.d[j], velha.d[j + 1], velha.d[j + 2]];
    }
    const grao = 14 * (ale(i) - 0.5);
    const cor = corPele(c, p).map((v, k) => {
      const dorso =
        S(0.237, 0.281, p[2]) * S(0.061, 0.026, ax) * S(1.324, 1.36, p[1]) * S(1.488, 1.425, p[1]);
      return mix(v, [243, 159, 129][k], 0.65 * dorso) + grao;
    });
    const altura = p[1],
      lateral = Math.abs(p[0]);
    const asa = Math.exp(-(((lateral - 0.045) / 0.019) ** 2 + ((altura - 1.305) / 0.012) ** 2));
    const oclusao =
      0.085 * asa + 0.071 * S(1.33, 1.299, altura) * S(1.277, 1.298, altura) * S(0.076, 0.031, lateral);
    const orbita =
      0.125 * Math.exp(-(((lateral - 0.032) / 0.018) ** 2 + ((altura - 1.46) / 0.031) ** 2)) +
      0.099 * Math.exp(-(((lateral - 0.107) / 0.073) ** 2 + ((altura - 1.445) / 0.039) ** 2));
    const sombra = (a, b, l, h) => Math.exp(-(((lateral - a) / l) ** 2 + ((altura - b) / h) ** 2));
    const relevo =
      0.236 * sombra(0.018, 1.478, 0.006, 0.034) -
      0.041 * sombra(0.005, 1.481, 0.006, 0.038) +
      0.166 * sombra(0.157, 1.419 + 0.16 * (lateral - 0.157), 0.018, 0.004) +
      0.126 * sombra(0.159, 1.407 - 0.11 * (lateral - 0.157), 0.021, 0.004) +
      0.143 * sombra(0.106, 1.402 + 2 * (lateral - 0.106) ** 2, 0.044, 0.006) +
      0.021 * sombra(0.12, 1.298, 0.044, 0.019) -
      0.028 * sombra(0.149, 1.347, 0.064, 0.065) -
      0.036 * sombra(0.005, 1.332, 0.029, 0.026) +
      0.083 * sombra(0.041, 1.306, 0.02, 0.012) +
      0.05 * sombra(0.024, 1.298, 0.042, 0.015) +
      0.043 * sombra(0.114, 1.406, 0.064, 0.022);
    T.set(
      cor.map((v, k) => v * (1 - (oclusao + orbita + relevo) * S(0.115, 0.21, p[2]) * [0.73, 1, 1.08][k])),
      3 * i,
    );
    repouso.set(tingir(ref, cor, de(R), grao), 3 * i);
  });
  vazar(repouso, cheio.slice(), W, H);
  vazar(T, cheio, W, H);
  const atlas = new Uint8Array(2 * T.length);
  for (let i = 0; i < T.length; i++) {
    const j = i + Math.floor(i / (W * 3)) * W * 3;
    atlas[j] = limita(T[i], 0, 255);
    atlas[j + W * 3] = limita(repouso[i], 0, 255);
  }
  for (let i = 0; i < UV.length; i += 2) UV[i] *= 0.5;
  prim('cabeca').setMaterial(material('cabecaR50', await textura('Pele', atlas, 2 * W, H, 94)));
}
import { ponta } from './nariz.mjs';
nova('ponta', ponta(), material('pontaR50', null, [255, 255, 255]).setAlphaMode('BLEND'));
import { auricula } from './orelha.mjs';
for (const [n, s] of [
  ['orelha_E', 1],
  ['orelha_D', -1],
]) {
  no(n).dispose();
  nova(n, auricula(s), material(n + 'R50', null, [255, 255, 255]));
}
// ---------------------------------------------------------------- olhos, sobrancelhas e dentes
const iris = material('olhoR50', await textura('Iris', pintaOlho(512), 512, 512, 92));
for (const n of ['olho_D', 'olho_E']) {
  const s = n === 'olho_E' ? 1 : -1,
    p = prim(n),
    P = p.getAttribute('POSITION').getArray(),
    UV = new Float32Array((P.length / 3) * 2);
  for (let i = 0; i < UV.length / 2; i++) {
    UV[2 * i] = limita(0.5 + (P[3 * i] - s * OLHO.x) / OLHO.quadro / 2, 0.01, 0.99);
    UV[2 * i + 1] = limita(0.5 - (P[3 * i + 1] - OLHO.y) / OLHO.quadro / 2, 0.01, 0.99);
  }
  p.getAttribute('TEXCOORD_0').setArray(UV);
  p.setMaterial(iris);
}
import { palpebra } from './palpebras.mjs';
no('cilios').dispose();
const tomPalpebra = material('palpebraR50', null, [207, 134, 111]);
for (const lado of ['D', 'E']) {
  const n = 'olho_' + lado;
  nova(
    'palpebra_' + lado,
    palpebra(
      lado === 'D' ? -1 : 1,
      cab,
      Icab,
      prim(n).getAttribute('POSITION').getArray(),
      prim(n).getIndices().getArray(),
      DX.cabeca,
      DX[n],
    ),
    tomPalpebra,
  );
}
const pelo = material('sobrancelhaR50', null, [203, 146, 111]).setAlphaMode('BLEND'); // a sobrancelha é refeita sobre a pele de cada expressão
const junto = (lado) => {
  const g = sobrancelha(lado, toca),
    al = {};
  for (const [e, D] of Object.entries(DX.cabeca)) {
    const v = mirar(
        cab.map((q, i) => q + D[i]),
        Icab,
      ),
      z = (x, y) => v.frente(x, y)[2];
    al[e] = { P: sobrancelha(lado, z, EXPRESSOES[e].sobr).P.map((q, i) => q - g.P[i]) };
  }
  return { ...g, alvos: al };
};
nova('sobrancelha_E', junto(1), pelo);
nova('sobrancelha_D', junto(-1), pelo);
const marfim = material('dentesR50', null, [225, 217, 210]);
// a fileira de baixo gira com a mandíbula: o ângulo vem do lábio de baixo. Com a boca quase fechada, as duas recuam
{
  let li = 0,
    m = 9;
  for (let j = 0; j < cab.length; j += 3) {
    const d = Math.hypot(cab[j], cab[j + 1] - 1.205, cab[j + 2] - 0.292);
    if (d < m) {
      m = d;
      li = j;
    }
  }
  const eixo = [0, 1.33, -0.02],
    raioL = cab[li + 2] - eixo[2],
    gira = (g, baixo, lingua = false) => {
      const al = {};
      for (const [e, D] of Object.entries(DX.cabeca)) {
        const q = EXPRESSOES[e].jawOpen ?? 0,
          ang = baixo ? Math.max(-0.02, -D[li + 1] / raioL) * (q ? 1 : 0.5) : 0,
          P = new Float32Array(g.P.length);
        for (let i = 0; i < P.length; i += 3) {
          const y = g.P[i + 1] - eixo[1],
            z = g.P[i + 2] - eixo[2];
          P[i + 1] = y * Math.cos(ang) - z * Math.sin(ang) - y;
          P[i + 2] = z * Math.cos(ang) + y * Math.sin(ang) - z;
          const [lx, rz] = EXPRESSOES[e].arcada ?? [1, 0];
          P[i] = g.P[i] * (lx - 1);
          P[i + 2] += rz;
          if (e === 'neutro') {
            P[i + 1] += baixo ? -0.046 : 0.047;
            P[i + 2] -= 0.04;
          }
          if (e === 'susto' || e === 'carregar') {
            const a = Math.abs(g.P[i]),
              b = e === 'carregar';
            P[i + 1] += (baixo ? 0.034 : -0.003) - (baixo ? 2.8 : 3.3) * a * a;
            if (baixo) P[i + 2] += b ? 0.005 : 0.022;
            if (!b) {
              P[i] *= 0.29;
              P[i + 2] += 0.017 * S(0.063, 0.11, a);
              P[i + 1] += (baixo ? -0.007 : 0.005) * S(0.06, 0.108, a);
            }
            if (b) P[i + 1] += baixo ? -0.014 : 0.003;
          }
          if (e === 'choque') {
            P[i + 1] += (lingua ? 0.05 : baixo ? 0.026 : 0.003) - 1.6 * g.P[i] ** 2;
            P[i + 2] += lingua ? 0.08 : baixo ? 0.032 : -0.008;
          }
        }
        al[e] = { P };
      }
      return { ...g, alvos: al };
    };
  nova('dentes_cima', gira(dentes(true), false), marfim);
  nova('dentes_baixo', gira(dentes(false), true), marfim);
  nova('lingua', gira(lingua(), true, true), material('linguaR50', null, [196, 92, 88]));
}
// ---------------------------------------------------------------- cabelo
{
  for (const n of ['cabelo', 'fios']) no(n).dispose();
  // raio da pele por direção, numa grade de 3 graus
  const g = 3,
    A = 360 / g,
    B = 180 / g + 1,
    R = new Float32Array(A * B);
  for (let i = 0; i < cab.length; i += 3) {
    const d = sub([cab[i], cab[i + 1], cab[i + 2]], cb.C),
      r = tam(d),
      x = ((Math.round((Math.atan2(d[0], d[2]) * 180) / Math.PI / g) % A) + A) % A,
      y = Math.round(((Math.asin(d[1] / r) * 180) / Math.PI + 90) / g);
    R[y * A + x] = Math.max(R[y * A + x], r);
  }
  for (let n = 0; n < 40; n++) {
    const q = R.slice();
    for (let y = 0; y < B; y++)
      for (let x = 0; x < A; x++)
        if (!q[y * A + x]) {
          let s = 0,
            c = 0;
          for (const [a, b] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const v = q[limita(y + b, 0, B - 1) * A + ((x + a + A) % A)];
            if (v) {
              s += v;
              c++;
            }
          }
          if (c) R[y * A + x] = s / c;
        }
  }
  for (let n = 0; n < 4; n++) {
    const q = R.slice();
    for (let y = 0; y < B; y++)
      for (let x = 0; x < A; x++)
        R[y * A + x] =
          (2 * q[y * A + x] +
            q[y * A + ((x + 1) % A)] +
            q[y * A + ((x + A - 1) % A)] +
            q[Math.min(B - 1, y + 1) * A + x] +
            q[Math.max(0, y - 1) * A + x]) /
          6;
  }
  const pele = (d) => {
    const X = ((Math.atan2(d[0], d[2]) * 180) / Math.PI / g + A) % A,
      Y = limita(((Math.asin(limita(d[1], -1, 1)) * 180) / Math.PI + 90) / g, 0, B - 1.001),
      i = X | 0,
      j = Y | 0,
      q = (a, b) => R[b * A + (a % A)];
    return mix(mix(q(i, j), q(i + 1, j), X - i), mix(q(i, j + 1), q(i + 1, j + 1), X - i), Y - j);
  };
  const h = cb.volume(pele);
  cb.risca(h.P);
  // cor: cada ponto olha a vista da ficha que o vê melhor. No alto, que ninguém vê de cima, a amostra desce um pouco para dentro da silhueta
  const pelo = (c) => !fundo(c) && c[0] < 238 && c[0] > c[2] * 1.2 && (c[0] < 135 || c[2] / c[1] < 0.712),
    q35 = (35 * Math.PI) / 180;
  const vf = foto(ficha, 'frente', (u, v, c) => pelo(c) && v > 1.36 && (v > 1.59 || Math.abs(u) > 0.216)),
    vl = foto(
      ficha,
      'lado',
      (z, v, c) =>
        pelo(c) &&
        v > 1.15 &&
        (z < 0.14 || v > 1.58) &&
        (v > 1.44 || z < -0.17 || z > -0.02 || v < 1.24) &&
        (z < -0.125 || v > 1.35),
    ),
    vm = foto(ficha, 'meio', (u, v, c) => pelo(c) && v > 1.15 && (v > 1.58 || u > 0.13)),
    vc = foto(ficha, 'costas', (x, v, c) => pelo(c) && v > 1.165 && Math.abs(x) < 0.02 + (v - 1.15) * 1.05);
  // faixas por volta da cabeça, em graus: frente, três quartos (só há do lado esquerdo dele), perfil e costas
  const faixa = (a, x, y, l = 9) => S(x - l, x + l, a) * (1 - S(y - l, y + l, a)),
    cosq = Math.cos(q35),
    senq = Math.sin(q35);
  const cor = (p) => {
    const d = sub(p, cb.C),
      hz = Math.hypot(d[0], d[2]),
      e = Math.atan2(d[1], hz),
      e2 = e < 0.85 ? e : 0.85 + (e - 0.85) * 0.6,
      r = cb.raio(uni(d)),
      dh = hz > 1e-6 ? [d[0] / hz, d[2] / hz] : [0, 1],
      q =
        e < 0.85
          ? p
          : [
              cb.C[0] + dh[0] * Math.cos(e2) * r,
              cb.C[1] + Math.sin(e2) * r * 0.985,
              cb.C[2] + dh[1] * Math.cos(e2) * r,
            ],
      z = (Math.atan2(d[0], d[2]) * 180) / Math.PI,
      a =
        Math.abs(z) +
        45 *
          (1 - S(1.66, 1.73, p[1])) *
          S(0.137, 0.236, Math.abs(p[0])) *
          (Math.abs(z) < 75 ? 1 : 0) *
          (1 - S(60, 75, Math.abs(z))),
      s = [0, 0, 0];
    let w = 1e-9;
    for (const [f, k, u] of [
      [vf, z > 0 ? 1 - S(9, 27, a) : 1 - S(34, 54, a), q[0]],
      [vm, z > 0 ? faixa(a, 18, 50) : 0, q[0] * cosq - q[2] * senq],
      [vl, z > 0 ? faixa(a, 50, 128) : S(34, 54, a) * (1 - S(119, 137, a)), q[2]],
      [vc, S(119, 137, a), q[0]],
    ]) {
      if (k < 0.003) continue;
      const c = f(u, q[1]);
      w += k;
      for (let t = 0; t < 3; t++) s[t] += k * c[t];
    }
    return s.map((x) => x / w);
  };
  let NN = normais(h.P, h.I);
  const W = 1536,
    H = 512,
    T = new Float32Array(W * H * 3),
    Lz = new Float32Array(W * H),
    pega = (A, k, j) => [0, 1, 2].map((c) => A[3 * (k * h.L + j) + c]);
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      const k = (x / W) * cb.N,
        j = limita((y / H - 0.002) / 0.985, 0, 1) * cb.M,
        a = Math.min(cb.N - 1, k | 0),
        b = Math.min(cb.M - 1, j | 0),
        f = k - a,
        l = j - b,
        bi = (A) => {
          const p = pega(A, a, b),
            q = pega(A, a + 1, b),
            r = pega(A, a, b + 1),
            t = pega(A, a + 1, b + 1);
          return p.map((v, c) => mix(mix(v, q[c], f), mix(r[c], t[c], f), l));
        };
      const pos = bi(h.P),
        c = cor(pos);
      // A franja é uma superfície contínua. Usar a mesma projeção nos dois lados da risca.
      const [px, py, pz] = pos,
        alpha = S(-0.039, 0.235, pz) * S(0.293, 0.168, Math.abs(px)) * S(1.35, 1.48, py);
      const u = px * 0.989,
        v = py + 0.002;
      const f0 = vf(u, v),
        f1 = vf(u + 0.006, v + 0.011),
        f2 = vf(u - 0.006, v - 0.011);
      const onda = v + 0.044 * Math.sin((u + 0.035) * 14);
      const fibra = (Math.sin(onda * 2140 + 14 * Math.sin(onda * 108)) + Math.sin(onda * 1230 + u * 29)) * 3;
      for (let j = 0; j < 3; j++)
        c[j] = mix(c[j], f0[j] + 0.48 * (f0[j] - (f1[j] + f2[j]) * 0.5) + fibra, alpha);
      const fx = 281 + u / 0.002705,
        fy = 710 - v / 0.002705;
      const texel = (x, y, j) => ficha.d[3 * (Math.floor(y) * ficha.W + Math.floor(x)) + j];
      if (alpha > 0.001 && fy >= 16 && fy < 200) {
        const cor = [0, 1, 2].map((j) =>
          mix(
            mix(texel(fx, fy, j), texel(fx + 1, fy, j), fx % 1),
            mix(texel(fx, fy + 1, j), texel(fx + 1, fy + 1, j), fx % 1),
            fy % 1,
          ),
        );
        const peso = S(18, 42, cor[0] - cor[2]) * S(230, 192, cor[0]) * S(164, 128, cor[1]);
        for (let j = 0; j < 3; j++)
          c[j] = mix(c[j], cor[j] + fibra, 0.91 * peso * alpha * S(0.301, 0.211, Math.abs(px)));
      }
      const lado = S(0.11, -0.071, pz),
        nuca = S(-0.13, -0.245, pz);
      const caminho = py + 0.55 * pz + 0.2 * Math.sin(pz * 5 + py * 3.5) + 0.1 * Math.cos(px * 12);
      const ondaN = px + 0.17 * Math.sin(py * 6 + px * 3.7);
      const luzFio = (q) =>
        0.045 * Math.sin(1640 * q + 2 * Math.sin(195 * q)) +
        0.05 * Math.sin(721 * q) +
        0.036 * Math.cos(382 * q);
      const t = py - 0.49 * pz + 0.41 * pz * pz;
      const riscas =
        0.115 * Math.sin(115 * t + 1.02 * Math.sin(t * 29)) +
        0.041 * Math.sin(291 * t + 4 * Math.sin(15 * t)) +
        0.054 * Math.cos(745 * t);
      const brilho = S(0.117, 0.232, Math.abs(px)) * S(1.802, 1.64, py) * S(0.219, 0.107, pz);
      const coroa = S(1.532, 1.778, py) * S(0.059, -0.149, pz);

      const perfil =
        S(0.077, 0.193, Math.abs(px)) * S(0.223, 0.046, pz) * S(-0.358, -0.197, pz) * S(1.393, 1.56, py);
      const fioLateral = vl(pz + 0.014, py - 0.006);
      const costas = vc(px, py + 0.004);
      const raiz = px - 0.061 + 0.069 * Math.sin((py - 1.674) * 17);
      const excesso = S(-0.106, -0.205, pz) * S(1.53, 1.703, py);
      const crista =
        0.22 * Math.exp(-((raiz / 0.043) ** 2)) -
        0.19 * Math.exp(-(((raiz + 0.064) / 0.022) ** 2)) +
        0.009 * Math.cos(raiz * 446) +
        0.009 * Math.cos(raiz * 1242);
      for (let j = 0; j < 3; j++) costas[j] *= 1 + crista * excesso;
      for (let j = 0; j < 3; j++) {
        c[j] = mix(c[j], fioLateral[j], perfil * 0.83);
        c[j] = mix(c[j], costas[j], S(-0.096, -0.212, pz));
      }
      const tras = S(-0.085, -0.198, pz);
      const mult =
        1 +
        (0.29 * brilho * riscas + 0.38 * lado * luzFio(caminho)) * (1 - S(-0.01, -0.136, pz)) +
        tras * (0.16 * luzFio(ondaN) + 0.013 * Math.sin(ondaN * 173)) * (1 - coroa);
      const vcostas = S(-0.109, -0.193, pz) * S(1.46, 1.72, py);
      const ix = Math.round(1881 - px / 0.002705),
        iy = Math.round(710 - py / 0.002705);
      const at = (iy * ficha.W + ix) * 3;
      if (vcostas > 0 && pelo(ficha.d.subarray(at, at + 3))) {
        for (let j = 0; j < 3; j++) c[j] = mix(c[j], ficha.d[at + j], vcostas * 0.88);
      }
      for (let j = 0; j < 3; j++) c[j] *= mult;
      c[1] = Math.max(c[1], c[0] * 0.565);
      c[2] = Math.min(Math.max(c[2], c[0] * 0.37), c[1] * 0.83);
      T.set(c, 3 * (y * W + x));
      Lz[y * W + x] = 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2];
    }
  {
    const q = Lz.slice();
    const soma = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) {
      let l = 0;
      for (let x = 0; x < W; x++) {
        l += q[y * W + x];
        soma[(y + 1) * (W + 1) + x + 1] = soma[y * (W + 1) + x + 1] + l;
      }
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const a = Math.max(0, x - 4),
          b = Math.min(W, x + 5),
          c = Math.max(0, y - 4),
          e = Math.min(H, y + 5),
          g = (yy, xx) => soma[yy * (W + 1) + xx];
        Lz[y * W + x] = (g(e, b) - g(c, b) - g(e, a) + g(c, a)) / ((b - a) * (e - c));
      }
  }
  // relevo: o que é mais claro que a vizinhança sobe, o sulco escuro desce
  const Q = h.P.slice(),
    lz = (k, j) =>
      Lz[
        limita(Math.round(((Math.min(j, cb.M) / cb.M) * 0.985 + 0.002) * H), 0, H - 1) * W +
          (((Math.round((k / cb.N) * W) % W) + W) % W)
      ],
    v0 = new Float32Array((cb.N + 1) * h.L);
  for (let k = 0; k <= cb.N; k++)
    for (let j = 0; j <= cb.M; j++) {
      let s = 0,
        w = 0;
      const raioK = Math.max(4, Math.round(9 / Math.max(0.25, Math.sin((j / cb.M) * 1.6))));
      for (let a = -raioK; a <= raioK; a += 2)
        for (let b = -8; b <= 8; b += 2) {
          const g = Math.exp(-(a * a) / (raioK * raioK * 0.5) - (b * b) / 32);
          if (j + b < 0) continue;
          s += g * lz(k + a, Math.min(cb.M, j + b));
          w += g;
        }
      v0[k * h.L + j] = limita((lz(k, j) - s / w) / 22, -1, 1);
    }
  for (let k = 0; k <= cb.N; k++)
    for (let j = 1; j <= cb.M; j++) {
      const i = k * h.L + j,
        a = 0.0026 * v0[i] * S(1, 16, j) * (0.23 + 0.77 * S(-0.23, -0.064, h.P[i * 3 + 2]));
      for (let c = 0; c < 3; c++) Q[3 * i + c] += NN[3 * i + c] * a;
    }
  alisar(Q, h.I, (i) => (i % h.L < cb.M - 1 ? 0.8 : 0), 9, -0.25);
  // Soldar o polo e a linha de fechamento da superfície depois de alisar.
  for (let j = 0; j < h.L; j++) {
    const a = 3 * j,
      b = 3 * (cb.N * h.L + j);
    for (let c = 0; c < 3; c++) Q[a + c] = Q[b + c] = (Q[a + c] + Q[b + c]) / 2;
  }
  for (let k = 0; k <= cb.N; k++) {
    const i = 3 * k * h.L;
    Q.set([0, 1.869, -0.03], i);
    for (let j = 1; j < 14; j++) {
      const l = i + 3 * j;
      Q[l + 1] = mix(1.869 - 1.66 * (Q[l] ** 2 + (Q[l + 2] + 0.03) ** 2), Q[l + 1], S(2, 13, j));
    }
  }
  NN = normais(Q, h.I);
  for (let j = 0; j < h.L; j++) {
    const a = 3 * j,
      b = 3 * (cb.N * h.L + j),
      n = uni([0, 1, 2].map((c) => NN[a + c] + NN[b + c]));
    NN.set(n, a);
    NN.set(n, b);
  }
  {
    const n = uni(NN.subarray(3, 6));
    for (let k = 0; k <= cb.N; k++) NN.set(n, 3 * k * h.L);
  }
  // as mechas do choque moram na mesma malha, recolhidas
  const ch = cb.chamas(pele),
    n0 = Q.length / 3,
    junta = (a, b) => {
      const r = new Float32Array(a.length + b.length);
      r.set(a);
      r.set(b, a.length);
      return r;
    },
    I2 = new Uint32Array(h.I.length + ch.I.length);
  I2.set(h.I);
  ch.I.forEach((v, i) => (I2[h.I.length + i] = v + n0));
  const aP = junta(
      new Float32Array(Q.length),
      ch.A.map((v, i) => v - ch.P[i]),
    ),
    nCh = normais(ch.A, ch.I),
    P2 = junta(Q, ch.P),
    zero = new Float32Array(P2.length);
  for (let i = 0; i < n0; i++) {
    const j = i % h.L;
    if (j > cb.M) continue;
    const o = 0.012 * v0[i] * S(4, 20, j) * S(cb.M, cb.M - 14, j);
    for (let c = 0; c < 3; c++) aP[3 * i + c] = NN[3 * i + c] * o;
    const fr = S(0.1, 0.24, Q[3 * i + 2]) * S(cb.M + 2, cb.M - 30, j);
    aP[3 * i + 1] += 0.095 * fr;
    aP[3 * i + 2] -= 0.101 * fr;
  }
  const neutro = Q.slice();
  ajustar(neutro, 'cabelo', 'neutro');
  const fiosFrente = franja(expressoes, mirar(neutro, h.I));
  const partida = fiosFrente.alvos.neutro.P;
  for (let i = 0; i < partida.length; i++) fiosFrente.P[i] += partida[i];
  for (let i = 0; i < partida.length; i += 3) {
    fiosFrente.P[i + 1] += 0.022 * S(1.69, 1.61, fiosFrente.P[i + 1]) - 0.008;
    fiosFrente.P[i + 2] -=
      0.032 + 0.087 * S(0.068, 0.136, Math.abs(fiosFrente.P[i])) * S(1.69, 1.605, fiosFrente.P[i + 1]);
  }
  fiosFrente.alvos = { arrepio: { P: partida.map((x) => -x) } };
  nova('franja', fiosFrente, material('franjaR50', null, [255, 255, 255]).setAlphaMode('BLEND'));
  const atlas = new Uint8Array(T.length * 2);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = 3 * (j * W + i),
        v = u + 3 * j * W;
      for (let l = 0; l < 3; l++) atlas[v + l] = atlas[v + l + 3 * W] = limita(T[u + l], 0, 255);
    }
  acabamentoCabelo(neutro);
  pontos(h.UV, h.I, W, H, (i, j, t, w) => {
    const [x, y, z] = [0, 1, 2].map((l) => w.reduce((s, f, k) => s + f * neutro[3 * h.I[t + k] + l], 0));
    if (z < -0.065) {
      const m = 3 * ((2 * j + 1) * W + i);
      const u = x + 0.061 * Math.sin((y - 1.15) * 11 + x * 13) + 0.23 * z;
      const luz =
        1 +
        0.026 * Math.sin(93 * u + 3 * Math.sin(34 * y)) +
        0.021 * Math.sin(223 * u + 11 * z + Math.sin(52 * y)) +
        0.034 * Math.sin(786 * u + 23 * z + 3 * Math.sin(53 * x + 61 * y)) +
        0.49 * S(1.55, 1.2, y);
      for (let l = 0; l < 3; l++)
        atlas[m + l] = limita(atlas[m + l] * (1 + (luz - 1) * S(-0.065, -0.21, z)), 0, 255);
      if (z < -0.092) return;
    }
    const lateral = S(0.168, 0.224, Math.abs(x)) * S(1.769, 1.641, y);
    const u = 748.5 + 455 * x + Math.sign(x) * lateral * 2,
      v = 501 + (1.873 - y) * 454;
    const off = (Math.round(v) * expressoes.W + Math.round(u)) * 3;
    const [r, g, b] = expressoes.d.subarray(off, off + 3);
    const peso =
      S(-0.018, 0.143, z) *
      S(11, 35, r - b) *
      S(246, 211, r) *
      S(183, 145, g) *
      (1 - 0.92 * S(0.226, 0.294, Math.abs(x)) * S(0.196, 0.029, z));
    const costeleta = S(0.133, 0.23, Math.abs(x)) * S(1.711, 1.57, y) * S(-0.112, 0.086, z);
    const a = 3 * ((2 * j + 1) * W + i);
    const divisao = S(280, 310, (i * cb.N) / W) * S(368, 350, (i * cb.N) / W) * S(0.55, 0.83, j / H);
    const interno = S(0.83, 0.99, j / H) * divisao;
    const penumbra = 1 - 0.09 * interno;
    const fase = (y - 0.54 * x) * 4200 + 3 * Math.sin(26 * y + 32 * x);
    const fios = 1 + 0.025 * Math.sin(fase) + 0.022 * Math.sin(0.43 * fase + 19 * x);
    const pele = S(157, 217, r) * S(95, 141, g) * divisao * S(1.743, 1.681, y);
    for (let l = 0; l < 3; l++) {
      const cor = mix(atlas[a + l] * (1 - 0.226 * costeleta), expressoes.d[off + l], peso);
      const raiz = S(296, 319, (i * cb.N) / W) * S(370, 345, (i * cb.N) / W) * S(0.974, 0.996, j / H);
      const fundo = [78, 42, 25][l] * fios;
      atlas[a + l] = mix(
        mix(cor, [107, 62, 37][l] * fios, Math.max(pele, 0.25 * interno)) * penumbra,
        fundo,
        raiz,
      );
      const uniao =
        S(0.127, 0.204, Math.abs(x)) * S(0.294, 0.19, z) * S(1.776, 1.643, y) * S(-0.086, 0.047, z);
      const eixo = y - 0.44 * z - 0.09 * Math.sin(9 * z) + 0.015 * Math.sin(11 * y + 3 * z);
      const ondas =
        1 +
        0.076 * Math.sin(85 * eixo + Math.sin(19 * z + 16 * y)) +
        0.053 * Math.sin(153 * eixo) +
        0.017 * Math.sin(930 * eixo + 8 * z) +
        0.014 * Math.sin(1415 * eixo + 4 * y);
      const base = [111, 65, 41][l] * fios * ondas * (1 + 0.32 * S(1.51, 1.729, y));
      const vista = vl(z * 0.965 - 0.003, y - 0.007)[l];
      const lado =
        S(0.128, 0.246, Math.abs(x)) * S(0.223, 0.11, z) * S(-0.327, -0.195, z) * S(1.366, 1.455, y);
      const faixa = S(0.104, 0.204, Math.abs(x)) * S(1.364, 1.497, y) * S(0.232, 0.13, z);
      const lateralPintada = mix(atlas[a + l], vista, Math.max(lado * 0.9, faixa * 0.79));
      const faseLateral = 104 * (y - 0.37 * z - 0.068 * Math.sin(12 * z + 2 * y)) + 0.81 * Math.sin(19 * y);
      const luz =
        1 +
        faixa *
          (0.043 * Math.cos(faseLateral) +
            0.027 * Math.sin(3 * faseLateral) +
            0.014 * Math.sin(16 * faseLateral));
      atlas[a + l] = limita(luz * mix(lateralPintada, base, uniao * 0.19), 0, 255);
    }
  });
  for (let j = 0; j < H; j++)
    for (let l = 0; l < 3; l++) {
      const a = 3 * (2 * j + 1) * W + l;
      const b = a + 3 * (W - 1);
      const media = (atlas[a + 18] + atlas[b - 18]) / 2;
      for (let i = 0; i < 6; i++) atlas[a + 3 * i] = atlas[b - 3 * i] = media;
    }
  // O arquivo avulso abre com a mesma textura que o visualizador.
  for (let j = 0; j < H; j++) {
    const k = 6 * j * W,
      v = 3 * W;
    const primeiro = atlas.slice(k, k + v);
    atlas.copyWithin(k, k + v, k + 2 * v);
    atlas.set(primeiro, k + v);
  }
  for (let i = 0; i < h.UV.length; i += 2) h.UV[i] = (0.002 + 0.996 * h.UV[i]) * 0.5;
  // O arrepio precisa de fios no sentido da curva de cada tufo. A
  // projeção da calota criava manchas nas pontas quando a mecha girava.
  const extra = 256,
    altura = H + extra;
  const cabelo = new Uint8Array(altura * 2 * W * 3);
  cabelo.set(atlas);
  for (let j = 0; j < extra; j++) {
    const t = j / extra;
    for (let i = 0; i < W; i++) {
      const v = i / W;
      const u = v + 0.004 * Math.sin(26 * v + 7 * t) + 0.003 * Math.cos(78 * v - 9 * t);
      const fio =
        0.105 * Math.sin(678 * u) + 0.06 * Math.cos(1810 * u) + 0.07 * (ale(Math.floor(u * W)) - 0.5);
      const tom = 1 + fio + 0.098 * Math.cos(115 * u - 3 * t) + 0.073 * Math.sin(12 * t + 28 * v);
      const k = 3 * (2 * W * (H + j) + i);
      for (const [c, b] of [158, 99, 65].entries())
        cabelo[k + c] = cabelo[k + 3 * W + c] = limita(tom * b, 0, 255);
    }
  }
  for (let i = 1; i < h.UV.length; i += 2) h.UV[i] *= (H - 2) / altura;
  for (let i = 0; i < ch.UV.length; i += 2) {
    const id = i / 2,
      mecha = Math.floor(id / (17 * 33)),
      u = (id % 17) / 16,
      t = (Math.floor(id / 17) % 33) / 32;
    ch.UV[i] = 0.5 * (0.02 + 0.67 * ale(mecha) + 0.3 * u);
    ch.UV[i + 1] = (H + 6 + t * (extra - 12)) / altura;
  }
  nova(
    'cabelo',
    {
      P: P2,
      I: I2,
      N: junta(NN, nCh),
      UV: junta(h.UV, ch.UV),
      C: junta(
        new Float32Array(Q.length).fill(1),
        ch.A.map((_, i) => {
          const id = Math.floor(i / 3),
            t = (Math.floor(id / 17) % 33) / 32,
            k = id % 17;
          const luz =
            0.48 + 0.87 * S(0.12, 0.8, t) + 0.16 * Math.cos(k * 2.23 + 3 * t) + 0.19 * Math.cos(k * 1.78);
          return luz * [1.02, 0.92, 0.85][i % 3];
        }),
      ),
      alvos: { arrepio: { P: aP, N: zero } },
    },
    material('cabeloR50', await textura('Cabelo', cabelo, W * 2, altura, 96)),
  );
}
import { franja } from './mechas.mjs';

// ---------------------------------------------------------------- corpo
{
  const pos = (n) => pele.listJoints()[osso(n)].getWorldTranslation(),
    forma = (n, f) => trocar(n, passar(misto(n, {}), f));
  for (const n of ['camisa', 'gola', 'botoes']) forma(n, (v) => cp.ajustarPolo(cp.polo(v), n));
  {
    const p = prim('camisa'),
      a = p.getAttribute('POSITION').getArray();
    alisar(
      a,
      p.getIndices().getArray(),
      (i) => {
        const x = Math.abs(a[i * 3]),
          y = a[i * 3 + 1];
        return S(0.128, 0.164, x) * S(0.277, 0.219, x) * S(0.738, 0.79, y) * S(0.972, 0.9, y);
      },
      45,
      -0.045,
    );
    trocar('camisa', a);
  }
  forma('calca', (v) => cp.perna(cp.calca(v)));
  {
    const p = prim('calca'),
      P = p.getAttribute('POSITION').getArray().slice();
    cp.barra(P, p.getAttribute('NORMAL').getArray());
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2];
      const barra = S(0.203, 0.136, y - 0.168 * z);
      P[i] -= 0.072 * barra * (x - 0.147 * Math.sign(x));
      P[i + 2] -= 0.147 * barra * (z + 0.005);
      P[i + 1] -= 0.007 * barra;
      const posterior = S(-0.046, -0.123, z),
        a = Math.abs(x);
      P[i + 2] +=
        posterior *
        (0.009 * Math.exp(-((x / 0.008) ** 2)) +
          0.006 * Math.exp(-(((y - 0.447 - 0.18 * a) / 0.012) ** 2)) -
          0.006 * Math.exp(-(((y - 0.485) / 0.032) ** 2)));
      P[i] += 0.006 * Math.sign(x) * S(0.285, 0.39, y) * S(0.48, 0.392, y) * S(0.059, 0.145, a);
      P[i + 2] -= 0.031 * S(-0.045, -0.141, z) * Math.exp(-(((y - 0.474) / 0.081) ** 2));
      P[i] *= 1 - 0.061 * S(0.431, 0.519, y) * S(0.62, 0.52, y) * S(0.135, 0.224, Math.abs(x));
      const k = 1 - 0.09 * S(0.565, 0.6, P[i + 1]);
      P[i] *= k;
      P[i + 2] = 0.03 + (P[i + 2] - 0.03) * k;
    }
    alisar(
      P,
      p.getIndices().getArray(),
      (i) => 0.95 * S(0.395, 0.472, P[3 * i + 1]) * S(0.62, 0.551, P[3 * i + 1]),
      42,
      -0.08,
    );
    /* o cós fica por dentro da polo */ trocar('calca', P);
  }
  for (const n of ['tenis', 'sola', 'cadarco'])
    for (const l of ['_D', '_E'])
      forma(n + l, (v) => {
        const [x, y, z] = cp.tenis(v);
        return [
          x,
          y +
            (n === 'cadarco' ? 0.011 : 0) +
            (n === 'sola' ? 0 : 0.011) * S(0.043, 0.106, y) * Math.exp(-(((z - 0.13) / 0.071) ** 2)),
          z,
        ];
      });
  for (const [n, s] of [
    ['braco_E', 1],
    ['braco_D', -1],
  ])
    forma(n, cp.braco(pos, s));
  for (const l of ['_E', '_D'])
    prim('cadarco' + l).setMaterial(material('cadarcoR50', null, [181, 175, 177]));
  // A parte interna da manga fecha o vão quando o braço se afasta.
  const cava = material('cavaR50', null, [42, 41, 60]).setDoubleSided(true);
  for (const [s, lado] of [
    [1, 'Left'],
    [-1, 'Right'],
  ]) {
    const n = 'cava_' + lado;
    nova(n, cp.cava(s), cava, 'Spine2');
    const pr = prim(n),
      posicao = pr.getAttribute('POSITION').getArray();
    for (let i = 0; i < posicao.length; i += 3) {
      const peso = 0.13 + 0.66 * S(0.151, 0.252, s * posicao[i]);
      pr.getAttribute('JOINTS_0').setElement(i / 3, [osso('Spine2'), osso(lado + 'Arm'), 0, 0]);
      pr.getAttribute('WEIGHTS_0').setElement(i / 3, [1 - peso, peso, 0, 0]);
    }
  }
  const vivo = material('decoteR50', null, [41, 42, 62]);
  for (const s of [-1, 1]) nova('vivo_' + s, cp.decote(s), vivo, 'Spine2');
  const barra = material('barraR50', null, [211, 177, 142]).setDoubleSided(true);
  for (const [lado, osso] of [
    [1, 'LeftLeg'],
    [-1, 'RightLeg'],
  ])
    nova('barra_' + osso, cp.bainha(lado), barra, osso);
  // Transferir os pesos da polo ao vivo da gola.
  function costurar(nome, tecido) {
    const p = prim(nome),
      q = prim(tecido);
    const A = p.getAttribute('POSITION').getArray(),
      B = q.getAttribute('POSITION').getArray();
    const J = p.getAttribute('JOINTS_0').getArray(),
      W = p.getAttribute('WEIGHTS_0').getArray();
    const ids = [],
      pesos = [];
    for (let i = 0; i < A.length; i += 3) {
      let dist = 0.04,
        idx = -1;
      for (let j = 0; j < B.length; j += 3) {
        const dd = (B[j] - A[i]) ** 2 + (B[j + 1] - A[i + 1]) ** 2 + (B[j + 2] - A[i + 2]) ** 2;
        if (dd < dist) {
          dist = dd;
          idx = j / 3;
        }
      }
      if (idx < 0) continue;
      J.set(q.getAttribute('JOINTS_0').getElement(idx, ids), (4 * i) / 3);
      W.set(q.getAttribute('WEIGHTS_0').getElement(idx, pesos), (4 * i) / 3);
    }
  }

  for (const s of [-1, 1]) costurar('vivo_' + s, 'camisa');
  // Assenta os botões na própria polo. O perfil da frente muda com a
  // altura da carcela, portanto os dois botões têm inclinações distintas.
  {
    const camisa = prim('camisa'),
      tecido = mirar(camisa.getAttribute('POSITION').getArray(), camisa.getIndices().getArray());
    const botoes = prim('botoes'),
      A = botoes.getAttribute('POSITION').getArray();
    for (const alta of [true, false]) {
      const centro = alta ? [-0.034, 0.963] : [0, 0.931];
      const pontos = [];
      for (let i = 0; i < A.length; i += 3) if (Boolean(A[i + 1] > 0.972) === alta) pontos.push(i);
      const eixo = [0, 1, 2].map((k) => pontos.reduce((s, i) => s + A[i + k], 0) / pontos.length);
      for (const i of pontos) {
        const dz = (A[i + 2] - eixo[2]) * 0.84;
        A[i] += centro[0] - eixo[0];
        A[i + 1] = centro[1] + (A[i + 1] - eixo[1]) * 1.16;
        A[i + 2] = tecido.frente(A[i], A[i + 1])[2] + dz + 0.0019;
      }
    }
    trocar('botoes', A);
    costurar('botoes', 'camisa');
  }
  // A ponta do indicador em repouso acompanha a curva do médio.
  for (const [n, s] of [
    ['braco_E', 1],
    ['braco_D', -1],
  ]) {
    const p = prim(n),
      A = p.getAttribute('POSITION').getArray(),
      ids = [],
      pesos = [];
    for (let i = 0; i < A.length; i += 3) {
      p.getAttribute('JOINTS_0').getElement(i / 3, ids);
      p.getAttribute('WEIGHTS_0').getElement(i / 3, pesos);
      for (let k = 0; k < 4; k++) {
        if (!pesos[k]) continue;
        const nome = pele.listJoints()[ids[k]].getName(),
          f = Number(nome.slice(-1));
        if (nome.includes('HandMiddle') || nome.includes('HandRing')) {
          A[i] += s * pesos[k] * [0, 0.001, 0.001, -0.007][f];
        }
        if (nome.includes('HandThumb')) {
          const curva = pesos[k] * [0, 0.1, 0.56, 1][f];
          A[i + 2] += -0.012 * curva;
          A[i + 1] -= 0.006 * curva;
          A[i] += -s * 0.009 * curva;
        }
        if (nome.includes('HandPinky')) {
          A[i + 2] -= pesos[k] * [0, 0.002, 0.007, 0.013][f];
          A[i] -= s * pesos[k] * [0, 0.001, 0.002, 0.004][f];
          A[i + 1] -= 0.004 * pesos[k] * S(1, 3, f);
        }
        if (nome.includes('HandRing')) A[i + 2] -= pesos[k] * [0, 0.001, 0.003, 0.004][f];
        if (!nome.includes('HandIndex')) continue;
        A[i] += s * pesos[k] * [0, 0.002, 0.006, 0.006][f];
        const w = pesos[k] * [0, 0.08, 0.42, 0.78][f];
        A[i + 2] += w * (0.063 - A[i + 2]) * 0.51;
        A[i + 1] -= w * (0.001 + 0.002 * Math.exp(-(((A[i + 2] - 0.117) / 0.022) ** 2)));
        A[i] += s * w * 0.006;
      }
    }
    alisar(A, p.getIndices().getArray(), (i) => 0.93 * S(0.72, 0.55, A[3 * i + 1]), 19, -0.11);
    // Repor a espessura das falanges depois de suavizar a superfície.
    const centros = new Map(),
      juntas = pele.listJoints();
    for (let passo = 0; passo < 2; passo++)
      for (let i = 0; i < A.length; i += 3) {
        p.getAttribute('JOINTS_0').getElement(i / 3, ids);
        p.getAttribute('WEIGHTS_0').getElement(i / 3, pesos);
        for (let j = 0; j < 4; j++) {
          const w = pesos[j],
            id = ids[j];
          if (!w || !juntas[id].getName().match(/Hand(Thumb|Index|Middle|Ring|Pinky)[123]$/)) continue;
          if (!centros.has(id)) centros.set(id, [0, 0, 0, 0]);
          const c = centros.get(id);
          if (!passo) {
            for (let h = 0; h < 3; h++) c[h] += w * A[i + h];
            c[3] += w;
          } else
            for (const h of [0, 2])
              A[i + h] +=
                (A[i + h] - c[h] / c[3]) * w * (juntas[id].getName().includes('Pinky') ? 0.27 : 0.15);
        }
      }
    trocar(n, A);
  }
  // Combinar a rotação do tornozelo e da canela na dobra inferior. Em
  // Defender, só seguir a canela faria a barra atravessar a sola.
  for (const n of ['calca', 'barra_LeftLeg', 'barra_RightLeg']) {
    const p = prim(n),
      P = p.getAttribute('POSITION').getArray();
    const J = p.getAttribute('JOINTS_0'),
      W = p.getAttribute('WEIGHTS_0');
    for (let i = 0; i < P.length; i += 3) {
      const lado = P[i] > 0 ? 'Left' : 'Right';
      const h = P[i + 1] - 0.15 * P[i + 2];
      if (h > 0.374) continue;
      const pe = 0.98 * S(0.284, 0.166, h);
      const coxa = (1 - pe) * S(0.213, 0.38, h);
      J.setElement(i / 3, [osso(lado + 'Leg'), osso(lado + 'Foot'), osso(lado + 'UpLeg'), 0]);
      W.setElement(i / 3, [1 - pe - coxa, pe, coxa, 0]);
    }
  }
  // Sombras rasas de contato sob os cadarços, sola, punho e manga.
  for (const n of [
    'calca',
    'sola_E',
    'sola_D',
    'tenis_E',
    'tenis_D',
    'braco_D',
    'braco_E',
    'botoes',
    'camisa',
  ]) {
    const p = prim(n),
      P = p.getAttribute('POSITION').getArray(),
      C = [];
    const g = (a, b) => Math.exp(-((a / b) ** 2));
    for (let i = 0; i < P.length; i += 3) {
      const a = Math.abs(P[i]),
        y = P[i + 1],
        z = P[i + 2];
      let k = 1;
      if (n.startsWith('braco')) {
        const sulcos = [-0.021, 0.018, 0.057].reduce((v, t) => v + g(z - t, 0.006), 0);
        k -= 0.22 * sulcos * S(0.537, 0.472, y) * S(0.405, 0.436, y);
      }
      if (n === 'calca')
        k -=
          0.66 * g(a, 0.007) * S(-0.03, -0.11, z) * S(0.437, 0.511, y) +
          0.16 * g(a - 0.208, 0.004) * S(0.48, 0.27, y) +
          0.24 * g(y - 0.458 - 0.28 * a, 0.013) * S(-0.03, -0.125, z);
      if (n.startsWith('sola')) k -= 0.69 * S(0.035, 0.045, y) + 0.16 * S(0.02, 0, y);
      if (n.startsWith('tenis')) {
        const fora = S(0.015, 0.062, Math.abs(a - 0.155));
        k -= fora * 0.026 * g(y - 0.051, 0.01);
      }
      if (n.startsWith('tenis'))
        k -=
          0.35 * g(y - 0.044, 0.006) +
          0.105 * S(0.08, 0.139, y) * S(0.144, 0.064, z) +
          0.15 * g(a - 0.184, 0.045) * g(z - 0.132, 0.066) * S(0.06, 0.096, y);
      if (n.startsWith('braco'))
        k -=
          0.009 * g(y - 0.564, 0.043) +
          0.3 * g(y - 0.83, 0.045) +
          0.12 * g(a - 0.195, 0.015) * g(y - 0.519, 0.017);
      if (n.startsWith('braco')) {
        const unha = Math.hypot((y - 0.423) / 0.018, (z - 0.131) / 0.016);
        k += S(0.217, 0.243, a) * (0.255 * S(1, 0.71, unha) - 0.25 * g(unha - 1, 0.19));
      }
      if (n === 'camisa') k -= 0.4 * g(y - 0.813 + 0.4 * (a - 0.29), 0.005) * S(0.193, 0.225, a);
      if (n === 'botoes') k = y > 0.952 ? 1.45 : 19.5;
      C.push(k, k, k);
    }
    p.setAttribute('COLOR_0', dado('VEC3', Float32Array.from(C)));
  }
  // dedos acompanham a mão maior: as juntas se afastam do punho na mesma medida
  for (const l of ['Left', 'Right']) {
    const anda = (o) =>
      o.listChildren().forEach((c) => {
        c.setTranslation(c.getTranslation().map((v) => v * cp.MAO));
        anda(c);
      });
    anda(pele.listJoints()[osso(l + 'Hand')]);
  }
  const T3 = await import(
    pathToFileURL(path.join(process.cwd(), 'node_modules/three/build/three.module.js'))
  );
  for (const k of raiz.listSkins())
    k.getInverseBindMatrices().setArray(
      Float32Array.from(
        k.listJoints().flatMap((o) => new T3.Matrix4().fromArray(o.getWorldMatrix()).invert().toArray()),
      ),
    );
  // tecido e pele com as cores da ficha: guarda a trama e as costuras, troca o tom médio
  for (const lado of ['D', 'E']) {
    const p = prim('tenis_' + lado),
      I = p.getIndices().getArray(),
      P = p.getAttribute('POSITION').getArray();
    const W = 768,
      H = 768,
      cor = new Uint8Array(W * H * 3).fill(235),
      mask = new Uint8Array(W * H);
    const g = (d, b) => Math.exp(-((d / b) ** 2));
    pontos(p.getAttribute('TEXCOORD_0').getArray(), I, W, H, (u, v, t, w) => {
      const [a, y, z] = [0, 1, 2].map((k) => w.reduce((s, f, j) => s + f * P[I[t + j] * 3 + k], 0));
      const fora = S(0.024, 0.067, Math.abs(Math.abs(a) - 0.159));
      const frente = g(z - 0.13 + 0.37 * (y - 0.055), 0.0021);
      const meio = g(z - 0.04 - 0.32 * (y - 0.057), 0.002);
      const talo = g(z + 0.052 + 0.83 * (y - 0.057), 0.0021);
      const tom =
        1 -
        (0.104 + 0.15 * Math.sin(y * 702) ** 2) * fora * (frente + 0.71 * meio + talo) +
        -0.201 * fora * S(-0.06, -0.081, z) * S(0.057, 0.104, y) -
        0.122 * g(y - 0.056, 0.002) -
        0.096 * S(0.076, 0.135, y) * S(0.15, 0.092, z);
      const i = v * W + u;
      mask[i] = 1;
      cor.set(
        [234, 230, 232].map((x) => x * tom),
        3 * i,
      );
    });
    vazar(cor, mask, W, H);
    p.setMaterial(material('tenis' + lado + 'R50', await textura('Paineis' + lado, cor, W, H, 95)));
  }
  const tons = {
      camisa: [[44, 43, 61], 1024, 0.58],
      gola: [[36, 37, 56], 512, 0.22],
      calca: [[226, 188, 146], 1024, 0.58],
      braco_D: [[235, 158, 124], 512, 0.68],

      sola_D: [[240, 236, 234], 512, 0.23],
    },
    feito = new Map();
  for (const [n, [tom, lado2, forca]] of Object.entries(tons)) {
    const m = prim(n).getMaterial(),
      t = m.getBaseColorTexture(),
      g = await sharp(Buffer.from(t.getImage())).removeAlpha().resize(lado2, lado2).raw().toBuffer(),
      UV = prim(n).getAttribute('TEXCOORD_0').getArray(),
      s = [0, 0, 0];
    let c = 0;
    pontos(UV, prim(n).getIndices().getArray(), lado2, lado2, (x, y) => {
      const i = 3 * (y * lado2 + x);
      c++;
      for (let k = 0; k < 3; k++) s[k] += g[i + k];
    });
    const o = new Uint8Array(g.length);
    for (let i = 0; i < g.length; i++) {
      const med = s[i % 3] / c;
      const fio = (ale(Math.floor(i / 3)) - 0.5) * (n === 'camisa' ? 17 : n === 'braco_D' ? 9 : 4);
      o[i] = limita(fio + tom[i % 3] * Math.max(0.12, 1 + forca * (g[i] / med - 1)), 0, 255);
    }
    m.setBaseColorTexture(await textura(n.replace(/_.$/, ''), o, lado2, lado2, 86)).setName(
      n.replace(/_.$/, '') + 'R50',
    );
  }
}
// ---------------------------------------------------------------- saída
const { meshopt, unpartition, dedup } = exigir('@gltf-transform/functions'),
  { MeshoptDecoder, MeshoptEncoder } = exigir('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
io.registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const cena = raiz.getDefaultScene() ?? raiz.listScenes()[0];
// Os três apoios são articulados pelo visualizador sobre o notebook.
// O GLB não precisa mais de uma segunda cena com a pegada antiga.
raiz.setDefaultScene(cena);
cena.setExtras({ variante: 'fight', revisao: 'R50', base: 'Original', luz: 'Cycles' });
// sai o que veio junto e nenhuma cena usa
{
  const usa = new Set();
  for (const c of raiz.listScenes()) c.traverse((n) => usa.add(n).add(n.getMesh()));
  for (const x of [...raiz.listNodes(), ...raiz.listMeshes()]) if (!usa.has(x)) x.dispose();
  const mats = new Set(raiz.listMeshes().flatMap((m) => m.listPrimitives().map((p) => p.getMaterial())));
  for (const m of raiz.listMaterials()) if (!mats.has(m)) m.dispose();
}
for (const n of raiz.listNodes()) if (n.getMesh()) n.getMesh().setName(n.getName());
for (const m of raiz.listMeshes())
  for (const p of m.listPrimitives()) {
    const M2 = p.getMaterial();
    if (m.getName() === 'botoes' && M2) M2.setName('botoesR50');
  }
import { ajustar, proporcoes, acabamento, acabamentoCabelo } from './proporcoes.mjs';
proporcoes(raiz, dado, doc);
import { perfil } from './perfil.mjs';
perfil(raiz);
import { ondas } from './ondas.mjs';
nova(
  'ondas',
  ondas(prim('cabelo').getAttribute('POSITION').getArray(), expressoes),
  material('ondasR50', null, [255, 255, 255]).setAlphaMode('BLEND').setDoubleSided(true),
);
// No retrato relaxado, os ombros e a gola acompanham a descida do tecido.
for (const m of raiz.listMeshes()) {
  if (!/^(camisa|gola|vivo_|botoes|braco_)/.test(m.getName())) continue;
  const p = m.listPrimitives()[0],
    A = p.getAttribute('POSITION').getArray();
  const D = A.map((v, i) =>
    i % 3 === 1
      ? -0.019 * S(0.857, 0.982, v) * S(0.254, 0.203, Math.abs(A[i - 1])) +
        (m.getName() === 'gola'
          ? -0.006 * S(0.087, 0.137, Math.abs(A[i - 1]))
          : 0.001 * S(0.91, 1.041, v) * S(0.115, 0.192, Math.abs(A[i - 1])))
      : 0,
  );
  if (m.getName().startsWith('braco_')) {
    for (let i = 0; i < A.length; i += 3) D[i + 1] = -0.04 * S(0.818, 0.931, A[i + 1]);
  }
  if (m.getName() === 'gola') {
    for (let i = 0; i < A.length; i += 3) {
      D[i] =
        0.194 * A[i] * S(0.075, 0.148, Math.abs(A[i])) * S(0.133, 0.049, A[i + 2]) * S(1.02, 1.089, A[i + 1]);
      D[i + 1] -= 0.022 * S(0.076, 0.151, A[i + 2]);
      D[i + 1] -= 0.002 * S(0.075, -0.006, A[i + 2]);
      // Mantém a borda inferior apoiada na costura da camisa.
      const alta = S(1.006, 1.074, A[i + 1]);
      D[i + 2] = (0.014 * alta - 0.006) * S(0.026, 0.131, A[i + 2]);
      D[i + 1] += (0.007 * alta - 0.005) * S(0.032, 0.149, Math.abs(A[i])) * S(-0.052, 0.086, A[i + 2]);
    }
  }
  for (let i = 0; i < A.length; i++) {
    const passo = D[i] * (m.getName() === 'gola' ? 0.48 : 0.52);
    A[i] += passo;
    D[i] -= passo;
  }
  p.getAttribute('NORMAL').setArray(normais(A, p.getIndices().getArray()));
  porAlvos(p, { neutro: { P: D } });
  m.setExtras({ targetNames: ['neutro'] }).setWeights([0]);
}
await doc.transform(
  dedup({ propertyTypes: ['Accessor', 'Texture'] }),
  prune({ keepExtras: true, keepLeaves: true, keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  unpartition(),
);
const saida = process.env.SAIDA || path.join(aqui, 'animado.glb');
await io.write(saida, doc);
console.log(
  saida,
  raiz
    .listMaterials()
    .map((m) => m.getName())
    .join(' '),
);
