// Gera a R44 a partir do GLB animado da R43: cabelo sem cor de pele, mangas que cobrem o ombro,
// sobrancelhas aflitas no susto e a boca do choque sem riscos. Não precisa do Blender.
// Uso, na raiz do eximia-fight: node personagens/fernandinho-3d/modelo/fight/r44/gerar.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const jogo = path.resolve(process.argv[2] ?? process.cwd());
const exigir = createRequire(path.join(jogo, 'package.json'));
const { NodeIO } = exigir('@gltf-transform/core');
const { ALL_EXTENSIONS } = exigir('@gltf-transform/extensions');
const { meshopt } = exigir('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder } = exigir('meshoptimizer');
const sharp = exigir('sharp');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(path.join(aqui, '../r43/animado.glb'));
const raiz = doc.getRoot();
const malha = (nome) => raiz.listMeshes().find((m) => m.getName() === nome);
const S = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Expande um atributo para float, para poder editar sem perder precisão
function solto(acc) {
  const n = acc.getCount(),
    k = acc.getElementSize(),
    r = new Float32Array(n * k),
    v = [];
  for (let i = 0; i < n; i++) {
    acc.getElement(i, v);
    for (let j = 0; j < k; j++) r[i * k + j] = v[j];
  }
  acc.setNormalized(false).setArray(r);
  return r;
}
// Peças soltas da malha, na ordem em que foram empacotadas
function pecas(p) {
  const n = p.getAttribute('POSITION').getCount(),
    I = p.getIndices().getArray(),
    pai = Int32Array.from({ length: n }, (_, i) => i);
  const acha = (i) => {
    while (pai[i] !== i) i = pai[i] = pai[pai[i]];
    return i;
  };
  for (let i = 0; i < I.length; i += 3)
    for (const j of [1, 2]) {
      const a = acha(I[i]),
        b = acha(I[i + j]);
      if (a !== b) pai[Math.max(a, b)] = Math.min(a, b);
    }
  const r = new Map();
  for (let i = 0; i < n; i++) {
    const k = acha(i);
    if (!r.has(k)) r.set(k, []);
    r.get(k).push(i);
  }
  return [...r.values()];
}
const caixa = (P, ids) => {
  const a = [9, 9, 9],
    b = [-9, -9, -9];
  for (const i of ids)
    for (let k = 0; k < 3; k++) {
      a[k] = Math.min(a[k], P[3 * i + k]);
      b[k] = Math.max(b[k], P[3 * i + k]);
    }
  return { a, b, c: a.map((x, k) => (x + b[k]) / 2) };
};

// ---------------------------------------------------------------- cabeça
{
  const m = malha('cabeca'),
    p = m.listPrimitives()[0],
    P = solto(p.getAttribute('POSITION')),
    C = solto(p.getAttribute('COLOR_0')),
    n = P.length / 3;
  const nomes = m.getExtras().targetNames,
    alvo = (nome) => {
      const t = p.listTargets()[nomes.indexOf(nome)];
      return { pos: solto(t.getAttribute('POSITION')), cor: solto(t.getAttribute('COLOR_0')) };
    };
  const susto = alvo('susto'),
    choque = alvo('choque');
  // Matéria de cada vértice, para o jogo dar brilho ao olho e ao dente: 0 pele, .25 pelo, .5 dente, .75 olho, 1 íris
  const materia = new Float32Array(n * 2);
  const marca = (ids, k) => ids.forEach((i) => (materia[2 * i] = k));
  const lista = pecas(p).map((ids) => ({ ids, ...caixa(P, ids) }));
  const face = lista.reduce((a, b) => (a.ids.length > b.ids.length ? a : b));
  for (const q of lista) {
    if (q === face) continue;
    const alto = q.b[1] - q.a[1],
      larg = q.b[0] - q.a[0];
    q.sobrancelha = q.c[1] > 0.72 && larg > 0.15;
    q.iris = !q.sobrancelha && q.c[1] > 0.69 && larg < 0.06;
    q.globo = !q.sobrancelha && !q.iris && q.c[1] > 0.69 && larg > 0.1 && alto > 0.044 && q.c[1] < 0.705 && q.ids.reduce((s, i) => s + C[3 * i + 2], 0) / q.ids.length > 0.16;
    q.dente = q.c[1] < 0.6 && larg < 0.06;
    q.cavidade = q.c[1] < 0.6 && larg > 0.2;
    if (q.sobrancelha) marca(q.ids, 0.25);
    if (q.dente) marca(q.ids, 0.5);
    if (q.globo) marca(q.ids, 0.75);
    if (q.iris) marca(q.ids, 1);
  }
  const conta = (k) => lista.filter((q) => q[k]).length;
  console.log('cabeça: sobrancelhas', conta('sobrancelha'), 'íris', conta('iris'), 'globos', conta('globo'), 'dentes', conta('dente'));
  if (conta('sobrancelha') !== 2 || conta('iris') !== 2 || conta('globo') !== 2 || conta('dente') < 20) throw Error('Peças da cabeça não reconhecidas');

  // Susto da ficha: o lado de dentro das sobrancelhas sobe e o de fora desce
  // Profundidade da testa em (x, y), já na pose de susto, para o pelo acompanhar a pele
  const testa = face.ids.filter((i) => P[3 * i + 2] > 0.1 && P[3 * i + 1] > 0.66 && P[3 * i + 1] < 0.88)
    .map((i) => [0, 1, 2].map((k) => P[3 * i + k] + susto.pos[3 * i + k]));
  const fundo = (x, y) => {
    let s = 0, w = 0;
    for (const t of testa) {
      const d = (t[0] - x) ** 2 + (t[1] - y) ** 2;
      if (d > 0.0009) continue;
      const k = Math.exp(-d / 0.00009);
      s += t[2] * k;
      w += k;
    }
    return w ? s / w : null;
  };
  for (const q of lista.filter((q) => q.sobrancelha)) {
    const lado = Math.sign(q.c[0]),
      g = -lado * 0.5;
    let cx = 0, cy = 0;
    for (const i of q.ids) {
      cx += P[3 * i] + susto.pos[3 * i];
      cy += P[3 * i + 1] + susto.pos[3 * i + 1];
    }
    cx /= q.ids.length;
    cy /= q.ids.length;
    for (const i of q.ids) {
      const x = P[3 * i] + susto.pos[3 * i] - cx,
        y = P[3 * i + 1] + susto.pos[3 * i + 1] - cy,
        u = limita(0.5 - (lado * x) / 0.16), // 1 no lado do nariz
        arco = 0.012 * (1 - (2 * u - 1) ** 2);
      const X = cx + lado * 0.004 + x * Math.cos(g) - y * Math.sin(g),
        Y = cy + 0.006 + arco + x * Math.sin(g) + y * Math.cos(g),
        antes = fundo(cx + x, cy + y), depois = fundo(X, Y);
      susto.pos[3 * i] = X - P[3 * i];
      susto.pos[3 * i + 1] = Y - P[3 * i + 1];
      if (antes !== null && depois !== null) susto.pos[3 * i + 2] += depois - antes + 0.005;
    }
  }
  // A pele entre as sobrancelhas perde o vinco de raiva
  for (const i of face.ids) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
    if (z < 0.14) continue;
    const k = 0.85 * (1 - S(0.035, 0.085, Math.abs(x + 0.005))) * S(0.685, 0.715, y) * (1 - S(0.79, 0.83, y)),
      pele = [0.8, 0.36, 0.215];
    if (k > 0) for (let j = 0; j < 3; j++) {
      const atual = C[3 * i + j] + susto.cor[3 * i + j];
      susto.cor[3 * i + j] += (Math.max(atual, pele[j] * 0.93) - atual) * k;
    }
  }
  // No choque a cavidade escura passava dos lábios: encolhe para dentro da boca
  for (const q of lista.filter((q) => q.cavidade)) {
    let c = [0, 0, 0];
    for (const i of q.ids) for (let k = 0; k < 3; k++) c[k] += (P[3 * i + k] + choque.pos[3 * i + k]) / q.ids.length;
    for (const i of q.ids) {
      for (const [k, f] of [[0, 0.93], [1, 0.95]])
        choque.pos[3 * i + k] = c[k] + (P[3 * i + k] + choque.pos[3 * i + k] - c[k]) * f - P[3 * i + k];
      choque.pos[3 * i + 2] -= 0.012;
    }
  }
  p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setBuffer(raiz.listBuffers()[0]).setArray(materia));
}

// ---------------------------------------------------------------- mangas
{
  const m = malha('camisa'),
    p = m.listPrimitives()[0],
    P = solto(p.getAttribute('POSITION')),
    J = p.getAttribute('JOINTS_0').getArray().slice(),
    W = solto(p.getAttribute('WEIGHTS_0')),
    C = solto(p.getAttribute('COLOR_0')),
    kc = C.length / (P.length / 3);
  const skin = raiz.listNodes().find((o) => o.getMesh() === m).getSkin(),
    ossos = skin.listJoints().map((o) => o.getName().replace(/[:_]/g, '')),
    ibm = skin.getInverseBindMatrices();
  const { mat4, vec3 } = (() => {
    const inv = (a) => { // inversa de matriz afim 4x4, em colunas
      const [a0, a1, a2, , b0, b1, b2, , c0, c1, c2, , d0, d1, d2] = a,
        x = b1 * c2 - b2 * c1, y = b2 * c0 - b0 * c2, z = b0 * c1 - b1 * c0, d = a0 * x + a1 * y + a2 * z,
        M = [x, a2 * c1 - a1 * c2, a1 * b2 - a2 * b1, y, a0 * c2 - a2 * c0, a2 * b0 - a0 * b2, z, a1 * c0 - a0 * c1, a0 * b1 - a1 * b0].map((v) => v / d);
      return [0, 1, 2].map((k) => -(M[k] * d0 + M[3 + k] * d1 + M[6 + k] * d2));
    };
    return { mat4: inv, vec3: (a, b) => a.map((v, i) => v - b[i]) };
  })();
  const junta = (nome) => {
    const i = ossos.findIndex((o) => o.toLowerCase() === ('mixamorig' + nome).toLowerCase());
    if (i < 0) throw Error('Osso ausente: ' + nome);
    return { i, p: mat4(ibm.getElement(i, [])) };
  };
  // o braço afina debaixo do pano, para a pele não furar a dobra da manga
  const afinar = (lado, barra) => {
    for (const nome of ['braco_E', 'braco_D']) {
      const mb = malha(nome), pb = mb.listPrimitives()[0], sk = raiz.listNodes().find((o) => o.getMesh() === mb).getSkin(),
        js = sk.listJoints().map((o) => o.getName().replace(/[:_]/g, '').toLowerCase()), im = sk.getInverseBindMatrices(),
        onde = (n) => mat4(im.getElement(js.indexOf('mixamorig' + n.toLowerCase()), [])),
        a = onde(lado + 'Arm'), e = vec3(onde(lado + 'ForeArm'), a), l = Math.hypot(...e), w = e.map((v) => v / l), Q = solto(pb.getAttribute('POSITION'));
      const ju = pb.getAttribute('JOINTS_0').getArray(), pe = pb.getAttribute('WEIGHTS_0'), meu = js.indexOf('mixamorig' + lado.toLowerCase() + 'forearm');
      let peso = 0;
      for (let i = 0; i < ju.length; i++) if (ju[i] === meu) peso += pe.getElement((i / 4) | 0, [])[i % 4];
      if (peso < 100) continue; // este é o outro braço
      let n = 0;
      for (let i = 0; i < Q.length; i += 3) {
        const d = vec3([Q[i], Q[i + 1], Q[i + 2]], a), t = d.reduce((s, v, k) => s + v * w[k], 0), k = 1 - 0.3 * (1 - S(barra - 0.2, barra - 0.06, t / l));
        if (k > 0.999) continue;
        for (let j = 0; j < 3; j++) Q[i + j] = a[j] + w[j] * t + (d[j] - w[j] * t) * k;
        n++;
      }
      console.log(nome, 'afinado sob a manga:', n, 'de', Q.length / 3);
    }
  };
  // Debaixo do braço e na dobra da barra a luz gravada é quase preta. Com a manga esticada ou o braço erguido,
  // isso fica à mostra: a sombra passa a ser um tom mais escuro do tecido do tronco.
  {
    const luma = (o, i = 0) => 0.3 * o[i] + 0.55 * o[i + 1] + 0.15 * o[i + 2],
      tronco = pecas(p).sort((a, b) => b.length - a.length)[0].sort((a, b) => luma(C, kc * a) - luma(C, kc * b)),
      meio = tronco.slice((tronco.length * 0.5) | 0, (tronco.length * 0.8) | 0),
      pano = [0, 1, 2].map((j) => meio.reduce((s, i) => s + C[kc * i + j], 0) / meio.length);
    for (let i = 0; i < C.length; i += kc) {
      const y = luma(C, i) / luma(pano), f = 1 - S(0.35, 0.95, y);
      for (let j = 0; j < 3; j++) C[i + j] = C[i + j] * (1 - f) + pano[j] * (0.66 + 0.34 * Math.min(1, y)) * f;
    }
  }
  for (const lado of ['Left', 'Right']) {
    const braco = junta(lado + 'Arm'), ante = junta(lado + 'ForeArm'), eixo = vec3(ante.p, braco.p), L = Math.hypot(...eixo);
    const u = eixo.map((v) => v / L);
    let mudou = 0, barra = 0;
    for (const ids of pecas(p)) {
      if (ids.length > 2500) continue;
      const c = caixa(P, ids).c;
      if (Math.sign(c[0]) !== Math.sign(braco.p[0])) continue;
      for (const i of ids) {
        const d = vec3([P[3 * i], P[3 * i + 1], P[3 * i + 2]], braco.p), t = d.reduce((s, v, k) => s + v * u[k], 0) / L;
        const k = S(-0.05, 0.3, t); // da metade para a barra, a manga acompanha o braço
        if (k <= 0) continue;
        // a barra desce até o meio do braço, como na ficha
        for (let j = 0; j < 3; j++) P[3 * i + j] += u[j] * L * 0.16 * S(0.05, 0.4, t);
        barra = Math.max(barra, vec3([P[3 * i], P[3 * i + 1], P[3 * i + 2]], braco.p).reduce((s, v, j) => s + v * u[j], 0) / L);
        let achou = -1;
        for (let j = 0; j < 4; j++) if (J[4 * i + j] === braco.i && W[4 * i + j] > 0) achou = j;
        if (achou < 0) { achou = 3; J[4 * i + 3] = braco.i; W[4 * i + 3] = 0; }
        const outros = 1 - W[4 * i + achou];
        for (let j = 0; j < 4; j++) if (j !== achou) W[4 * i + j] *= 1 - k;
        W[4 * i + achou] = 1 - outros * (1 - k);
        const soma = W[4 * i] + W[4 * i + 1] + W[4 * i + 2] + W[4 * i + 3];
        for (let j = 0; j < 4; j++) W[4 * i + j] /= soma;
        mudou++;
      }
    }
    console.log('manga', lado, 'vértices presos ao braço:', mudou);
    afinar(lado, barra);
  }
  p.getAttribute('JOINTS_0').setArray(J);
}

// ---------------------------------------------------------------- atlas do cabelo
{
  const tx = raiz.listTextures().find((t) => t.getName() === 'Fibras'),
    { data, info } = await sharp(tx.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
    original = Buffer.from(data),
    { width: W, height: H } = info,
    F = 8, w = W / F, h = H / F;
  // 1. onde a projeção pegou pele: tom rosado ou avermelhado, que o cabelo dele não tem
  const pele = new Float32Array(W * H), Y = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = data[3 * i] + 1, g = data[3 * i + 1], b = data[3 * i + 2];
    Y[i] = (0.3 * r + 0.55 * g + 0.15 * b) / 255;
    pele[i] = Math.max(1 - S(0.545, 0.605, g / r), (1 - S(0.695, 0.735, g / r)) * S(0.5, 0.55, b / r) * S(140, 178, r)) * S(60, 105, r);
  }
  // 2. claridade do cabelo em volta, sem contar a pele
  const num = new Float32Array(w * h), den = new Float32Array(w * h), masc = new Float32Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = ((y / F) | 0) * w + ((x / F) | 0), k = 1 - pele[y * W + x];
    num[j] += Y[y * W + x] * k; den[j] += k; masc[j] += pele[y * W + x];
  }
  const borra = (a, R) => {
    for (const [passo, n, m] of [[1, w, h], [w, h, w]]) {
      const t = new Float32Array(n);
      for (let k = 0; k < m; k++) {
        const o = passo === 1 ? k * w : k;
        let s = 0;
        for (let i = -R; i <= R; i++) s += a[o + limita(i, 0, n - 1) * passo];
        for (let i = 0; i < n; i++) { t[i] = s / (2 * R + 1); s += a[o + limita(i + R + 1, 0, n - 1) * passo] - a[o + limita(i - R, 0, n - 1) * passo]; }
        for (let i = 0; i < n; i++) a[o + i * passo] = t[i];
      }
    }
  };
  borra(masc, 2);
  for (let n = 0; n < 3; n++) { borra(num, 7); borra(den, 7); }
  const largo = (a, x, y) => { // leitura bilinear
    const X = limita(x / F - 0.5, 0, w - 1.001), Z = limita(y / F - 0.5, 0, h - 1.001), i = X | 0, j = Z | 0, u = X - i, v = Z - j, o = j * w + i;
    return (a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + w] * (1 - u) + a[o + w + 1] * u) * v;
  };
  // 3. castanho da ficha, da raiz ao fio iluminado
  const rampa = [[0, 26, 14, 8], [0.16, 58, 34, 20], [0.3, 105, 65, 39], [0.45, 153, 103, 65], [0.6, 193, 141, 94], [0.78, 229, 177, 124], [1, 248, 216, 172]];
  const tinge = (y, o) => { let k = 1; while (k < rampa.length - 1 && y > rampa[k][0]) k++; const a = rampa[k - 1], b = rampa[k], f = limita((y - a[0]) / (b[0] - a[0])); for (let j = 0; j < 3; j++) o[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * f; };
  const ale = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); },
    onda = (x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return ale(i) * (1 - s) + ale(i + 1) * s; };
  const cor = [0, 0, 0];
  let trocados = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, m = limita(Math.max(pele[i], (largo(masc, x, y) / (F * F)) * 1.5)),
      d = largo(den, x, y), perto = d > 1.5 ? largo(num, x, y) / d : 0.36;
    // fios desenhados no sentido da mecha. Na terceira leitura, o atlas está transposto
    const [a, b] = x < (W * 2) / 3 ? [x, y] : [y, x], v = a + 7 * Math.sin(b * 0.011) + 3 * Math.sin(b * 0.031 + a * 0.01),
      fio = (onda(v * 0.16) - 0.5) * 0.55 + (onda(v * 0.43 + 91) - 0.5) * 0.3 + (onda(v * 0.05 + 17) - 0.5) * 0.5;
    const alvo = Math.min(0.36, perto) * (0.9 + 0.62 * fio), base = (Y[i] + (Y[i] - perto) * 0.35) * (1 + 0.3 * fio);
    const claro = base * (1 - m) + alvo * m;
    tinge(claro > 0.4 ? 0.4 + (claro - 0.4) * 0.62 : claro, cor);
    if (m > 0.5) trocados++;
    const q = 0.72 + 0.28 * m; // fora das manchas, um pouco do tom original
    for (let j = 0; j < 3; j++) data[3 * i + j] = data[3 * i + j] * (1 - q) + cor[j] * q;
  }
  // Os cantos brancos e o quadrado cinza não são cabelo: rosto, roupa e fios do arrepio têm a cor nos vértices
  // e leem esses pontos para não mudar. Cada um existe nas três leituras. O canto atravessa a borda da imagem.
  const volta = (x0, x1, y0, y1) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = 3 * (((y + H) % H) * W + ((x + W) % W));
      original.copy(data, i, i, i + 3);
    }
  };
  const D = (W * 2) / 3;
  for (const [x, y] of [[0, 0], [0, H / 2], [D, 0]]) volta(x - 4, x + 8, y - 4, y + 6);
  for (const y of [0, H / 2]) volta(992, 1052, y, y + 32);
  volta(D, D + 32, 992, 1052);
  console.log('atlas:', ((100 * trocados) / (W * H)).toFixed(1) + '% era pele');
  tx.setImage(await sharp(data, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer());
}

const cena = raiz.getDefaultScene();
cena.setExtras({ ...cena.getExtras(), revisao: 'R44', base: 'R43' });
for (const m of raiz.listMaterials()) m.setName(m.getName().replace(/R43$/, 'R44'));
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const saida = path.join(aqui, 'animado.glb');
await io.write(saida, doc);
console.log(saida, fs.statSync(saida).size);
