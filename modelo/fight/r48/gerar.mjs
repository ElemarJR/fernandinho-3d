// Gera a R48: o modelo Original levado às proporções e ao rosto da ficha Fight. Não precisa do Blender.
// Uso, na raiz do eximia-fight: node personagens/fernandinho-3d/modelo/fight/r48/gerar.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normais, S, limita, mix } from './base.mjs';
import { alisar, mirar } from './deforma.mjs';
import { moldar, SORRISO, EXPRESSOES } from './rosto.mjs';
import { foto, pontos, vazar, mistura, VISTA } from './pintura.mjs';
import { SOBR, sobrancelha, dentes, lingua, pintaOlho, OLHO } from './pecas.mjs';
import { tingir } from "./repouso.mjs";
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
  if (g.C) p.setAttribute('COLOR_0', dado(g.C.length===g.P.length/3*4?'VEC4':'VEC3', g.C));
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
    Q.set([c[0] + x * Math.cos(a) + z1 * Math.sin(a), c[1] + y1, c[2] + z1 * Math.cos(a) - x * Math.sin(a)], i);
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
    for (let i = 2; i < d.length; i += 3) d[i] -= 0.029;
  }
  trocar(n, passar(misto(n, SORRISO)));
  comAlvos(n, DX[n]);
}
for (const n of ['dentes', 'gengiva']) no(n).dispose();
const vista = mirar(cab, Icab),
  toca = (x, y) => vista.frente(x, y)[2];

// ---------------------------------------------------------------- pele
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
  const ref=await bruto(path.join(aqui,'../expressoes.png'));
  const R=cab.map((v,i)=>v+DX.cabeca.neutro[i]);
  ajustar(R,'cabeca','neutro');
  const repouso=new Float32Array(T.length);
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
    const tapado = Z[limita(Math.round(gy(p[1])), 0, G - 1) * G + limita(Math.round(gx(p[0])), 0, G - 1)] - p[2];
    const f1 = frente(ax - 0.004, p[1]),
      f2 = frente(-ax - 0.004, p[1]),
      l = lado(p[2], p[1]),
      fr = mistura(f1, f2, 0.5),
      kf = S(0.25, 0.72, n[2]) * S(1.085, 1.1, p[1]);
    let c = l;
    if (p[2] < -0.02) c = mistura(c, [226, 150, 116], S(-0.02, -0.12, p[2]));
    if (fr) c = mistura(c, fr, kf);
    c = mistura(c, BASE, 0.17);
    if(p[2]>.17 && p[1]<1.34 && p[1]>1.24)
      c=mistura(c,[242,164,134],.62*S(.235,.31,p[2])*S(1.335,1.29,p[1])*S(1.247,1.273,p[1]));

    c = mistura(
      c,
      [172, 94, 77],
      0.16 * S(0.246, 0.283, p[2]) * Math.exp(-(((p[1] - 1.3 - 3.8 * ax * ax) / 0.01) ** 2 + (ax / 0.047) ** 2)),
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
        0.62 * (1 - S(0.003, p[1] > q[1] ? 0.0085 : 0.013, Math.abs(d))) * (1 - S(0.1, 0.13, ax)),
      );
    } // lábio
    const b = boca(ax); // boca por dentro
    if (b && p[1] > b[0] - 0.02 && p[1] < b[1] + 0.012 && p[2] > 0.13)
      c = mistura(c, [96, 30, 30], S(0.01, 0.03, tapado));
    if (ax < 0.07 && p[1] > 1.295 && p[1] < 1.345 && p[2] > 0.25)
      c = mistura(c, [112, 52, 38], 0.53 * S(0.002, 0.019, tapado)); // narina
    const ui = x / W,
      vi = y / H;
    if (ui > 0.622 && vi < 0.31 && ui < 0.73) {
      const j = 3 * (Math.floor(vi * velha.H) * velha.W + Math.floor(ui * velha.W));
      c = [velha.d[j], velha.d[j + 1], velha.d[j + 2]];
    }
    const grao=9*(ale(i)-.5);
    const cor=corPele(c,p).map(v=>v+grao);
    T.set(cor,3*i);
    repouso.set(tingir(ref,cor,de(R),grao),3*i);
  });
  vazar(repouso,cheio.slice(),W,H);
  vazar(T, cheio, W, H);
  const atlas=new Uint8Array(2*T.length);
  for(let i=0;i<T.length;i++){
   const j=i+Math.floor(i/(W*3))*W*3;
   atlas[j]=limita(T[i],0,255);
   atlas[j+W*3]=limita(repouso[i],0,255);
  }
  for(let i=0;i<UV.length;i+=2)UV[i]*=.5;
  prim('cabeca').setMaterial(
    material(
      'cabecaR48',
      await textura(
        'Pele',atlas,2*W,H,94,
      ),
    ),
  );
}
import {auricula} from './orelha.mjs';
for(const [n,s] of [['orelha_E',1],['orelha_D',-1]]){
 no(n).dispose();
 nova(n,auricula(s),material(n+'R48',null,[255,255,255]));
}
// ---------------------------------------------------------------- olhos, sobrancelhas e dentes
const iris = material('olhoR48', await textura('Iris', pintaOlho(512), 512, 512, 92));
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
const tomPalpebra = material('palpebraR48', null, [207, 134, 111]);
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
const pelo = material('sobrancelhaR48', null, [203, 146, 111]).setAlphaMode("BLEND"); // a sobrancelha é refeita sobre a pele de cada expressão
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
const marfim = material('dentesR48', null, [232, 226, 219]);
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
    gira = (g, baixo, lingua=false) => {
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
          if (e==='susto'||e==='carregar'){
            const a=Math.abs(g.P[i]),b=e==='carregar';
            P[i+1]+=(baixo?.034:-.003)-(baixo?2.8:3.3)*a*a;
            if(baixo)P[i+2]+=b?.005:.022;
            if(b) P[i+1]+=baixo?-.014:.003;
          }
          if(e==='choque'){
            P[i+1]+=(baixo?.024:.003)-1.6*g.P[i]**2;
            P[i+2]+=lingua?.092:baixo?.052:-.009;
          }
        }
        al[e] = { P };
      }
      return { ...g, alvos: al };
    };
  nova('dentes_cima', gira(dentes(true), false), marfim);
  nova('dentes_baixo', gira(dentes(false), true), marfim);
  nova('lingua', gira(lingua(), true,true), material('linguaR48', null, [196, 92, 88]));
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
        alpha = S(-0.039, 0.235, pz)*S(.293,.168,Math.abs(px)) * S(1.35, 1.48, py);
      const u = px * 0.989,
        v = py + 0.002;
      const f0 = vf(u, v),
        f1 = vf(u + 0.006, v + 0.011),
        f2 = vf(u - 0.006, v - 0.011);
      const onda = v + 0.044 * Math.sin((u + 0.035) * 14);
      const fibra = (Math.sin(onda * 2140 + 14 * Math.sin(onda * 108)) + Math.sin(onda * 1230 + u * 29)) * 3;
      for (let j = 0; j < 3; j++) c[j] = mix(c[j], f0[j] + 0.48 * (f0[j] - (f1[j] + f2[j]) * 0.5) + fibra, alpha);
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
      const lado=S(.11,-.071,pz),nuca=S(-.13,-.245,pz);
      const caminho=py+.55*pz+.2*Math.sin(pz*5+py*3.5)+.1*Math.cos(px*12);
      const ondaN=px+.17*Math.sin(py*6+px*3.7);
      const luzFio=(q)=>.045*Math.sin(1640*q+2*Math.sin(195*q))+.05*Math.sin(721*q)+.036*Math.cos(382*q);
      const t=py-.49*pz+.41*pz*pz;
      const riscas=.115*Math.sin(115*t+1.02*Math.sin(t*29))+.041*Math.sin(291*t+4*Math.sin(15*t))+.054*Math.cos(745*t);
      const brilho=S(.117,.232,Math.abs(px))*S(1.802,1.64,py)*S(.219,.107,pz);
      const mult=1+.48*brilho*riscas+.67*lado*mix(luzFio(caminho),luzFio(ondaN),nuca)+.072*nuca*Math.sin(ondaN*173);
      for(let j=0;j<3;j++) c[j]*=mult;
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
        a = 0.0026 * v0[i] * S(1, 16, j);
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
    aP[3 * i + 1] += 0.05 * fr;
    aP[3 * i + 2] -= 0.045 * fr;
  }
  nova(
    'cabelo',
    { P: P2, I: I2, N: junta(NN, nCh), UV: junta(h.UV, ch.UV), alvos: { arrepio: { P: aP } } },
    material(
      'cabeloR48',
      await textura(
        'Cabelo',
        T.map((v) => limita(v, 0, 255)),
        W,
        H,
        96,
      ),
    ),
  );
}
import { mechas } from './mechas.mjs';
nova('ondas',mechas(ficha), material('ondasR48',null,[255,255,255]));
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
        return S(0.132, 0.185, x) * S(0.281, 0.234, x) * S(0.774, 0.831, y) * S(0.972, 0.9, y);
      },
      16,
      -0.06,
    );
    trocar('camisa', a);
  }
  forma('calca', (v) => cp.perna(cp.calca(v)));
  {
    const p = prim('calca'),
      P = p.getAttribute('POSITION').getArray().slice();
    cp.barra(P, p.getAttribute('NORMAL').getArray());
    for (let i = 0; i < P.length; i += 3) {
      const x=P[i],y=P[i+1],z=P[i+2];
      P[i+2]-=.054*S(-.062,-.135,z)*S(.337,.5,y)*S(.59,.532,y);
      const k = 1 - 0.09 * S(0.565, 0.6, P[i + 1]);
      P[i] *= k;
      P[i + 2] = 0.03 + (P[i + 2] - 0.03) * k;
    }
    /* o cós fica por dentro da polo */ trocar('calca', P);
  }
  for (const n of ['tenis', 'sola', 'cadarco']) for (const l of ['_D', '_E']) forma(n + l, cp.tenis);
  for (const [n, s] of [
    ['braco_E', 1],
    ['braco_D', -1],
  ])
    forma(n, cp.braco(pos, s));
  for (const l of ['_E', '_D']) prim('cadarco' + l).setMaterial(material('cadarcoR48', null, [201, 195, 194]));
  const vivo = material('decoteR48', null, [41, 42, 62]);
  for (const s of [-1, 1]) nova('vivo_' + s, cp.decote(s), vivo, 'Spine2');
  const barra = material('barraR48', null, [202, 172, 139]);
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
          A[i] += s * pesos[k] * [0, 0.001, 0.004, 0.009][f];
        }
        if (!nome.includes('HandIndex')) continue;
        A[i] += s * pesos[k] * [0, 0.002, 0.006, 0.013][f];
        const w=pesos[k]*[0,.08,.42,.78][f];
        A[i+2]+=w*(.112-A[i+2])*.46;
        A[i+1]-=w*(.006+.009*Math.exp(-(((A[i+2]-.117)/.022)**2)));
        A[i]+=s*w*.011;
      }
    }
    alisar(A, p.getIndices().getArray(), (i) => 0.9 * S(0.68, 0.42, A[3 * i + 1]), 8, -0.14);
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
      const f = 0.85 * S(0.265, 0.147, P[i + 1]);
      if (!f) continue;
      J.setElement(i / 3, [osso(lado + 'Leg'), osso(lado + 'Foot'), 0, 0]);
      W.setElement(i / 3, [1 - f, f, 0, 0]);
    }
  }
  // Sombras rasas de contato sob os cadarços, sola, punho e manga.
  for (const n of ['calca', 'sola_E', 'sola_D', 'tenis_E', 'tenis_D', 'braco_D', 'braco_E', 'botoes', 'camisa']) {
    const p = prim(n),
      P = p.getAttribute('POSITION').getArray(),
      C = [];
    const g = (a, b) => Math.exp(-((a / b) ** 2));
    for (let i = 0; i < P.length; i += 3) {
      const a = Math.abs(P[i]),
        y = P[i + 1],
        z = P[i + 2];
      let k = 1;
      if(n==='calca') k-=.39*g(a,.006)*S(-.03,-.11,z)*S(.437,.511,y)+.068*g(y-.458-.28*a,.013)*S(-.03,-.125,z);
      if (n.startsWith('sola')) k -= 0.23 * S(0.043, 0.054, y);
      if(n.startsWith('tenis')){
        const fora=S(.035,.075,Math.abs(a-.155));
        k-=fora*(.36*g(z-.128+.31*(y-.053),.006)+.31*g(z-.016+.69*(y-.06),.005)+.27*g(y-.061,.003));
      }
      if (n.startsWith('tenis'))
        k -= 0.48 * g(y - 0.049, 0.008) + 0.09 * g(a - 0.184, 0.045) * g(z - 0.132, 0.066) * S(0.06, 0.096, y);
      if (n.startsWith('braco'))
        k -=
          0.21 * g(y - 0.564, 0.019) + 0.3 * g(y - 0.83, 0.045) + 0.12 * g(a - 0.195, 0.015) * g(y - 0.519, 0.017);
      if(n.startsWith('braco')){
        const unha=Math.hypot((y-.419)/.018,(z-.119)/.013);
        k+=S(.235,.256,a)*(.13*S(1,.68,unha)-.12*g(unha-1,.19));
      }
      if (n === 'camisa') k -= 0.4 * g(y - 0.813 + 0.4 * (a - 0.29), 0.005) * S(0.193, 0.225, a);
      if (n === 'botoes') k = y > 0.961 ? 0.68 : 5.4;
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
  const T3 = await import(pathToFileURL(path.join(process.cwd(), 'node_modules/three/build/three.module.js')));
  for (const k of raiz.listSkins())
    k.getInverseBindMatrices().setArray(
      Float32Array.from(
        k.listJoints().flatMap((o) => new T3.Matrix4().fromArray(o.getWorldMatrix()).invert().toArray()),
      ),
    );
  // tecido e pele com as cores da ficha: guarda a trama e as costuras, troca o tom médio
  const tons = {
      camisa: [[44, 43, 61], 1024, 0.58],
      gola: [[36, 37, 56], 512, 0.22],
      calca: [[226, 188, 146], 1024, 0.58],
      braco_D: [[235, 158, 124], 512, 0.68],
      tenis_D: [[222, 219, 224], 512, 1.12],
      sola_D: [[224, 216, 215], 512, 1.2],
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
      const fio=(ale(Math.floor(i/3))-.5)*(n==='camisa'?17:n==='braco_D'?9:4);
      o[i] = limita(fio+tom[i % 3] * Math.max(0.12, 1 + forca * (g[i] / med - 1)), 0, 255);
    }
    m.setBaseColorTexture(await textura(n.replace(/_.$/, ''), o, lado2, lado2, 86)).setName(
      n.replace(/_.$/, '') + 'R48',
    );
  }
}
// ---------------------------------------------------------------- saída
const { mergeDocuments, meshopt, unpartition, dedup } = exigir('@gltf-transform/functions'),
  { MeshoptDecoder, MeshoptEncoder } = exigir('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
io.registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const cena = raiz.getDefaultScene() ?? raiz.listScenes()[0];
{
  // a pegada do notebook na defesa vem da R44, com a pele nova
  const velho = await io.read(path.join(aqui, '../r44/animado.glb')),
    cenas = velho.getRoot().listScenes(),
    info = velho.getRoot().getDefaultScene().getExtras();
  velho.getRoot().getDefaultScene().dispose();
  void cenas;
  mergeDocuments(doc, velho);
  for (const m of raiz.listMaterials()) if (/R44$/.test(m.getName())) m.setName(m.getName().replace(/R44$/, 'R48'));
  raiz.setDefaultScene(cena);
  cena.setExtras({
    variante: 'fight',
    revisao: 'R48',
    base: 'Original',
    luz: 'Cycles',
    blendSha256: info.blendSha256,
  });
}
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
    if (m.getName() === 'botoes' && M2) M2.setName('botoesR48');
  }
import { ajustar, proporcoes } from "./proporcoes.mjs";
proporcoes(raiz,dado,doc);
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
