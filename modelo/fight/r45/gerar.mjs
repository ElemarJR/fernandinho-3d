// Gera a R45 a partir do GLB animado da R44: cabelo em mechas esculpidas, polo nova com gola e carcela, braços inteiros. Não precisa do Blender.
// Uso, na raiz do eximia-fight: node personagens/fernandinho-3d/modelo/fight/r45/gerar.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normais, limita, S, mix, som, sub, vez, esc, cruz, tam, uni, entre } from './base.mjs';
import { criarPolo, parteDaManga, MANGA } from './polo.mjs';
import { criarCabelo, fios, CENTRO } from './cabelo.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url)), jogo = path.resolve(process.argv[2] ?? process.cwd()), exigir = createRequire(path.join(jogo, 'package.json'));
const { NodeIO } = exigir('@gltf-transform/core'), { ALL_EXTENSIONS } = exigir('@gltf-transform/extensions'), { meshopt, prune } = exigir('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder } = exigir('meshoptimizer'), sharp = exigir('sharp');
const T = await import(pathToFileURL(path.join(jogo, 'node_modules/three/build/three.module.js')));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(path.join(aqui, '../r44/animado.glb')), raiz = doc.getRoot(), buf = raiz.listBuffers()[0];
const no = (nome) => raiz.listNodes().find((n) => n.getMesh()?.getName() === nome), ossos = no('cabeca').getSkin().listJoints(), osso = (n) => ossos.findIndex((o) => o.getName().replace(/^mixamorig[:_]?/, '') === n);

// posição de repouso de uma malha, em metros. As malhas do GLB são quantizadas e a escala mora no esqueleto
function repouso(nome) {
  const n = no(nome), s = n.getSkin(), M = new T.Matrix4().fromArray(s.listJoints()[0].getWorldMatrix()).multiply(new T.Matrix4().fromArray(s.getInverseBindMatrices().getElement(0, []))), p = n.getMesh().listPrimitives()[0], v = new T.Vector3(), e = [], A = p.getAttribute('POSITION'), P = new Float32Array(A.getCount() * 3), k = M.elements[0];
  for (let i = 0; i < A.getCount(); i++) v.fromArray(A.getElement(i, e)).applyMatrix4(M).toArray(P, 3 * i);
  return { n, p, P, k, M, alvo: (q) => { const a = p.listTargets()[n.getMesh().getExtras().targetNames.indexOf(q)].getAttribute('POSITION'), D = new Float32Array(P.length); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); for (let j = 0; j < 3; j++) D[3 * i + j] = e[j] * k; } return D; } };
}
// esqueleto sem escala, para as peças novas, que já estão em metros
const reto = doc.createSkin('reto').setSkeleton(no('cabeca').getSkin().getSkeleton());
for (const o of ossos) reto.addJoint(o);
reto.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setBuffer(buf).setArray(Float32Array.from(ossos.flatMap((o) => new T.Matrix4().fromArray(o.getWorldMatrix()).invert().toArray()))));
const dado = (tipo, a) => doc.createAccessor().setType(tipo).setBuffer(buf).setArray(a);
// troca a malha de um nó: g = {P, N, C, UV?, I, J, W, alvos?}
function trocar(nome, g, mat) {
  const n = no(nome), m = doc.createMesh(nome), p = doc.createPrimitive().setMaterial(mat ?? n.getMesh().listPrimitives()[0].getMaterial()).setIndices(dado('SCALAR', g.I));
  p.setAttribute('POSITION', dado('VEC3', g.P)).setAttribute('NORMAL', dado('VEC3', g.N)).setAttribute('COLOR_0', dado('VEC3', g.C)).setAttribute('JOINTS_0', dado('VEC4', g.J)).setAttribute('WEIGHTS_0', dado('VEC4', g.W));
  if (g.UV) p.setAttribute('TEXCOORD_0', dado('VEC2', g.UV));
  for (const [q, a] of Object.entries(g.alvos ?? {})) p.addTarget(doc.createPrimitiveTarget(q).setAttribute('POSITION', dado('VEC3', a.P)).setAttribute('NORMAL', dado('VEC3', a.N)));
  if (g.alvos) m.setExtras({ targetNames: Object.keys(g.alvos) }).setWeights(Object.keys(g.alvos).map(() => 0));
  const velha = n.getMesh(); n.setMesh(m.addPrimitive(p)).setSkin(reto); velha.dispose();
  console.log(nome, g.P.length / 3, 'vértices', g.I.length / 3, 'triângulos');
}
const preso = (n, i) => { const J = new Uint16Array(4 * n), W = new Float32Array(4 * n); for (let k = 0; k < n; k++) { J[4 * k] = i; W[4 * k] = 1; } return { J, W }; };

// ---------------------------------------------------------------- cabelo
{
  const velho = repouso('cabelo'), cab = repouso('cabeca');
  // raio por direção, numa grade de 4 graus. q: que ponto do vão vale (o de fora ou o de dentro)
  const grade = (P, vale) => {
    const g = 4, W = 360 / g, H = 180 / g + 1, R = new Float32Array(W * H).fill(NaN);
    for (let i = 0; i < P.length; i += 3) { const d = sub([P[i], P[i + 1], P[i + 2]], CENTRO), r = tam(d); if (!vale(d, r)) continue; const x = ((Math.round((Math.atan2(d[0], d[2]) * 180) / Math.PI / g) % W) + W) % W, y = Math.round(((Math.asin(d[1] / r) * 180) / Math.PI + 90) / g), k = y * W + x; R[k] = Number.isNaN(R[k]) ? r : Math.max(R[k], r); }
    for (let n = 0; n < 60 && R.some(Number.isNaN); n++) { const q = R.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Number.isNaN(q[y * W + x])) { let s = 0, c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = q[limita(y + b, 0, H - 1) * W + ((x + a + W) % W)]; if (!Number.isNaN(v)) { s += v; c++; } } if (c) R[y * W + x] = s / c; } }
    for (let n = 0; n < 14; n++) { const q = R.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const w = a || b ? (a && b ? 0.5 : 1) : 2; s += w * q[limita(y + b, 0, H - 1) * W + ((x + a + W) % W)]; c += w; } R[y * W + x] = s / c; } }
    return (d) => { const X = (((Math.atan2(d[0], d[2]) * 180) / Math.PI / g) + W) % W, Y = limita(((Math.asin(limita(d[1], -1, 1)) * 180) / Math.PI + 90) / g, 0, H - 1.001), i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = (a, b) => R[b * W + ((a % W) + W) % W]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
  };
  const raio = grade(velho.P, () => true), pele = grade(cab.P, (d, r) => !(Math.abs(d[0]) > 0.235 && d[1] < 0.06 && d[2] < 0.03 && d[2] > -0.14)); // sem as orelhas
  const g = criarCabelo({ raio, pele }), n = g.P.length / 3;
  // os alvos do rosto mexem um pouco na cabeça: o cabelo novo segue o deslocamento do antigo, pelos vizinhos
  const alvos = { arrepio: g.arrepio }, am = []; for (let i = 0; i < velho.P.length / 3; i += 9) am.push(i);
  for (const q of ['defesa', 'janelas', 'susto', 'perfil']) {
    const D = velho.alvo(q), P = new Float32Array(3 * n), N = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { let s = [0, 0, 0], c = 1e-9; for (const j of am) { const d2 = (g.P[3 * i] - velho.P[3 * j]) ** 2 + (g.P[3 * i + 1] - velho.P[3 * j + 1]) ** 2 + (g.P[3 * i + 2] - velho.P[3 * j + 2]) ** 2; if (d2 > 0.03) continue; const w = Math.exp(-d2 / 0.0016) + 1e-6; c += w; for (let k = 0; k < 3; k++) s[k] += w * D[3 * j + k]; } for (let k = 0; k < 3; k++) P[3 * i + k] = s[k] / c; }
    alvos[q] = { P, N };
  }
  const f = fios(), img = await sharp(f.data, { raw: { width: f.W, height: f.H, channels: 3 } }).jpeg({ quality: 82, mozjpeg: true }).toBuffer(), mat = velho.p.getMaterial(), tx = mat.getBaseColorTexture().setImage(img).setMimeType('image/jpeg').setName('Fios');
  mat.getBaseColorTextureInfo().setWrapS(10497).setWrapT(10497).setTexCoord(0); console.log('fios:', img.length, 'bytes', tx.getSize());
  trocar('cabelo', { ...g, ...preso(n, osso('Head')), alvos });
}

// ---------------------------------------------------------------- polo, pescoço e braços
{
  // o peso do tronco vem da camisa antiga, que já dobra bem na cintura. O da manga cresce com a distância até o tronco
  const v = repouso('camisa'), VJ = v.p.getAttribute('JOINTS_0'), VW = v.p.getAttribute('WEIGHTS_0'), nomes = v.n.getSkin().listJoints().map((o) => o.getName().replace(/^mixamorig[:_]?/, '')), am = [], a = [], w = [];
  for (let i = 0; i < v.P.length / 3; i++) { VJ.getElement(i, a); VW.getElement(i, w); const m = {}; let s = 0; for (let k = 0; k < 4; k++) if (w[k] > 0.004 && !/Arm$/.test(nomes[a[k]])) { m[nomes[a[k]]] = (m[nomes[a[k]]] ?? 0) + w[k]; s += w[k]; } if (s > 0.6) am.push({ p: [v.P[3 * i], v.P[3 * i + 1], v.P[3 * i + 2]], m, s }); }
  const pesar = (P, braco = true) => {
    const n = P.length / 3, J = new Uint16Array(4 * n), W = new Float32Array(4 * n);
    for (let i = 0; i < n; i++) {
      const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]], m = {}; let s = 1e-9;
      for (const q of am) { const d = (p[0] - q.p[0]) ** 2 * 0.5 + (p[1] - q.p[1]) ** 2 * 1.6 + (p[2] - q.p[2]) ** 2 * 0.3; if (d > 0.012) continue; const k = Math.exp(-d / 0.0011) / q.s; s += k * q.s; for (const o in q.m) m[o] = (m[o] ?? 0) + k * q.m[o]; }
      for (const o in m) m[o] /= s;
      if (braco) { const k = parteDaManga(p); if (k > 0) { for (const o in m) m[o] *= 1 - k; m[p[0] > 0 ? 'LeftArm' : 'RightArm'] = k; } }
      const l = Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 4), t = l.reduce((x, y) => x + y[1], 0) || 1; if (!l.length) l.push(['Spine2', 1]);
      l.forEach(([o, x], k) => { J[4 * i + k] = osso(o); W[4 * i + k] = x / t; });
    }
    return { J, W };
  };
  const g = criarPolo();
  const une = (a, b) => { const n = a.P.length / 3, m = {}; for (const k of ['P', 'N', 'C', 'J', 'W']) { m[k] = new a[k].constructor(a[k].length + b[k].length); m[k].set(a[k]); m[k].set(b[k], a[k].length); } m.I = Uint32Array.from([...a.I, ...b.I.map((i) => i + n)]); return m; };
  trocar('camisa', une({ ...g.corpo, ...pesar(g.corpo.P, false) }, { ...g.mangas, ...pesar(g.mangas.P) })); trocar('gola', { ...g.acab, ...pesar(g.acab.P, false) }); trocar('botoes', { ...g.botoes, ...pesar(g.botoes.P, false) });
  // colo: preso ao peito embaixo e à cabeça em cima
  { const n = g.colo.P.length / 3, J = new Uint16Array(4 * n), W = new Float32Array(4 * n); for (let i = 0; i < n; i++) { const y = g.colo.P[3 * i + 1], k = S(1.03, 1.12, y), c = S(1.12, 1.24, y); [['Spine2', 1 - k], ['Neck', k * (1 - c)], ['Head', k * c]].forEach(([o, x], j) => { J[4 * i + j] = osso(o); W[4 * i + j] = x; }); } trocar('pescoco', { ...g.colo, J, W }); }
  // o braço volta a ter a grossura da ficha dentro e logo abaixo da manga
  for (const nome of ['braco_E', 'braco_D']) {
    const b = repouso(nome), A = b.p.getAttribute('POSITION'), Q = new Float32Array(b.P.length), M = b.M.clone().invert(), u = new T.Vector3(), l = Math.sign(b.P[0]), O = [MANGA.OMBRO[0] * l, MANGA.OMBRO[1], MANGA.OMBRO[2]], E = [MANGA.EIXO[0] * l, MANGA.EIXO[1], MANGA.EIXO[2]];
    const faixa = Array.from({ length: 16 }, () => ({ s: [0, 0, 0], r: 0, n: 0 })), f = (t) => limita(Math.floor(t * 12), 0, 15), D = [];
    for (let i = 0; i < b.P.length; i += 3) { const d = sub([b.P[i], b.P[i + 1], b.P[i + 2]], O), t = esc(d, E) / MANGA.LM, q = som(d, E, -t * MANGA.LM), x = faixa[f(t)]; D.push({ t, q }); x.s = som(x.s, q); x.n++; }
    for (const x of faixa) if (x.n) x.s = vez(x.s, 1 / x.n); D.forEach(({ t, q }) => { const x = faixa[f(t)]; x.r += tam(sub(q, x.s)) / (x.n || 1); });
    // dentro da manga o braço é um cilindro no eixo e gira com ela. O cotovelo só dobra depois da barra
    const J = b.p.getAttribute('JOINTS_0'), W = b.p.getAttribute('WEIGHTS_0'), js = b.n.getSkin().listJoints().map((o) => o.getName().replace(/^mixamorig[:_]?/, '')), iA = js.indexOf(l > 0 ? 'LeftArm' : 'RightArm'), jj = [], ww = [], NJ = new Uint16Array(4 * D.length), NW = new Float32Array(4 * D.length);
    D.forEach(({ t, q }, i) => {
      const x = faixa[f(t)], k = 1 - S(MANGA.FIM - 0.04, MANGA.FIM + 0.3, t), d = sub(q, x.s), r = tam(d) || 1e-6, e = mix(1, mix(0.018, 0.056, S(MANGA.FIM - 0.1, MANGA.FIM - 0.01, t)) / r, k), c = vez(x.s, 1 - k), p = som(som(O, E, t * MANGA.LM), som(c, d, e));
      u.fromArray(p).applyMatrix4(M).toArray(Q, 3 * i);
      J.getElement(i, jj); W.getElement(i, ww); const m = new Map(), z = 1 - S(MANGA.FIM - 0.02, MANGA.FIM + 0.2, t); for (let a = 0; a < 4; a++) if (ww[a]) m.set(jj[a], (m.get(jj[a]) ?? 0) + ww[a] * (1 - z)); m.set(iA, (m.get(iA) ?? 0) + z);
      [...m].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([a, w], h) => { NJ[4 * i + h] = a; NW[4 * i + h] = w; });
    });
    J.setArray(NJ); W.setNormalized(false).setArray(NW);
    A.setNormalized(false).setArray(Q);
  }
}

// ---------------------------------------------------------------- calça: o cós cabe dentro da polo, e a barra dobrada da ficha
{
  const c = repouso('calca'), A = c.p.getAttribute('POSITION'), M = c.M.clone().invert(), v = new T.Vector3(), Q = new Float32Array(c.P.length);
  for (let i = 0; i < c.P.length; i += 3) { const y = c.P[i + 1], k = 1 - 0.2 * S(0.49, 0.575, y); v.set(c.P[i] * k, y, c.P[i + 2] * k).applyMatrix4(M).toArray(Q, i); }
  A.setNormalized(false).setArray(Q);
  // barra dobrada: um anel que acompanha o contorno da perna, somado à própria calça
  const JO = c.p.getAttribute('JOINTS_0'), WE = c.p.getAttribute('WEIGHTS_0'), CO = c.p.getAttribute('COLOR_0'), n0 = c.P.length / 3, P = [...c.P], C = [], I = [...c.p.getIndices().getArray()], N0 = c.p.getAttribute('NORMAL'), N = [], Js = [], Ws = [];
  for (let i = 0; i < n0; i++) { P[3 * i] = c.P[3 * i] * (1 - 0.2 * S(0.49, 0.575, c.P[3 * i + 1])); P[3 * i + 2] = c.P[3 * i + 2] * (1 - 0.2 * S(0.49, 0.575, c.P[3 * i + 1])); N.push(...N0.getElement(i, [])); C.push(...CO.getElement(i, []).slice(0, 3)); Js.push(...JO.getElement(i, [])); Ws.push(...WE.getElement(i, [])); }
  for (const l of [1, -1]) {
    const perna = []; for (let i = 0; i < n0; i++) if (P[3 * i] * l > 0.02 && P[3 * i + 1] < 0.215) perna.push(i);
    const cx = perna.reduce((q, i) => q + P[3 * i], 0) / perna.length, NA = 40, eixoZ = perna.reduce((q, i) => q + P[3 * i + 2], 0) / perna.length, raio = new Float32Array(NA), base = new Float32Array(NA).fill(9), cor = Array.from({ length: NA }, () => [0, 0, 0, 0]), vz = new Int32Array(NA).fill(-1);
    for (const i of perna) { const x = P[3 * i] - cx, z = P[3 * i + 2] - eixoZ, a = (Math.round(((Math.atan2(x, z) / Math.PI / 2 + 1) % 1) * NA)) % NA, r = Math.hypot(x, z); base[a] = Math.min(base[a], P[3 * i + 1]); if (P[3 * i + 1] < 0.185 && r > raio[a]) { raio[a] = r; vz[a] = i; } for (let k = 0; k < 3; k++) cor[a][k] += C[3 * i + k]; cor[a][3]++; }
    const liso = (v, q = 3) => { for (let z = 0; z < q; z++) { const o = v.slice(); for (let i = 0; i < NA; i++) v[i] = (o[(i + NA - 1) % NA] + 2 * o[i] + o[(i + 1) % NA]) / 4; } }; liso(raio); liso(base, 5);
    const perfil = [[0.064, -0.012, 0.6], [0.062, 0.003, 0.72], [0.057, 0.0075, 1], [0.03, 0.0095, 1.04], [0.007, 0.008, 1], [-0.001, 0.002, 0.8], [0.002, -0.008, 0.45], [0.02, -0.016, 0.3]], b0 = P.length / 3, np = perfil.length, R = [], Ri = [];
    for (let a = 0; a < NA; a++) for (const [h, o, tom] of perfil) { const g = (a / NA) * 2 * Math.PI, r = raio[a] + o, i = vz[a] < 0 ? perna[0] : vz[a]; const q = [cx + Math.sin(g) * r, base[a] + h, eixoZ + Math.cos(g) * r]; R.push(q); C.push(...vez([0.6, 0.41, 0.225], tom)); Js.push(...JO.getElement(i, [])); Ws.push(...WE.getElement(i, [])); }
    for (let a = 0; a < NA; a++) for (let j = 0; j < np - 1; j++) { const q = a * np + j, w = ((a + 1) % NA) * np + j; Ri.push(q, q + 1, w, w, q + 1, w + 1); }
    const nn = normais(Float32Array.from(R.flat()), Ri); for (const q of R) P.push(...q); N.push(...nn); I.push(...Ri.map((i) => i + b0));
  }
  // cáqui da ficha: menos pêssego
  for (let i = 0; i < 3 * n0; i += 3) { const y = 0.3 * C[i] + 0.55 * C[i + 1] + 0.15 * C[i + 2]; for (let k = 0; k < 3; k++) C[i + k] = mix(C[i + k], y * [1.42, 0.97, 0.53][k], 0.75); }
  const nJ = c.n.getSkin().listJoints().map((o) => ossos.indexOf(o)), J2 = Uint16Array.from(Js, (j) => nJ[j]);
  trocar('calca', { P: Float32Array.from(P), N: Float32Array.from(N), C: Float32Array.from(C), I: Uint32Array.from(I), J: J2, W: Float32Array.from(Ws) });
}

// ---------------------------------------------------------------- rosto
{
  const c = repouso('cabeca'), A = c.p.getAttribute('POSITION'), CO = c.p.getAttribute('COLOR_0'), M = c.M.clone().invert(), n = c.P.length / 3, kc = CO.getElementSize(), P = c.P, C = new Float32Array(n * kc), e = [], UV = c.p.getAttribute('TEXCOORD_0');
  for (let i = 0; i < n; i++) { CO.getElement(i, e); for (let k = 0; k < kc; k++) C[kc * i + k] = e[k]; }
  const pele = (i) => UV.getElement(i, e)[0] < 0.12;
  // vizinhança pela posição, para alisar sem abrir emendas
  const I = c.p.getIndices().getArray(), chave = (i) => [0, 1, 2].map((k) => Math.round(P[3 * i + k] * 4000)).join(), dono = new Map(), rep = new Int32Array(n); for (let i = 0; i < n; i++) { const k = chave(i); if (!dono.has(k)) dono.set(k, i); rep[i] = dono.get(k); }
  const viz = Array.from({ length: n }, () => new Set()); for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const x = rep[I[i + a]], y = rep[I[i + b]]; if (x !== y) { viz[x].add(y); viz[y].add(x); } }
  // têmporas e alto da testa: sai a sombra do cabelo antigo, que ficou gravada na pele, e o vinco da emenda
  const orelha = (x, y, z) => Math.abs(x) > 0.232 && y < 1.475 && y > 1.27 && z < 0.012, area = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; if (!pele(i) || orelha(x, y, z)) continue; area[i] = Math.max(S(0.165, 0.215, Math.abs(x)) * S(1.36, 1.42, y), S(1.585, 1.63, y)); }
  for (let r = 0; r < 30; r++) { const Q = P.slice(); for (let i = 0; i < n; i++) if (rep[i] === i && area[i] > 0 && viz[i].size > 3) { const s = [0, 0, 0]; for (const j of viz[i]) for (let k = 0; k < 3; k++) s[k] += Q[3 * j + k]; for (let k = 0; k < 3; k++) P[3 * i + k] = mix(Q[3 * i + k], s[k] / viz[i].size, 0.5 * area[i]); } for (let i = 0; i < n; i++) if (rep[i] !== i) for (let k = 0; k < 3; k++) P[3 * i + k] = P[3 * rep[i] + k]; }
  const tom = [0.80, 0.375, 0.225];
  for (let i = 0; i < n; i++) {
    if (!pele(i)) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], q = kc * i;
    const sombra = 1 - 0.1 * S(0.05, -0.1, z); for (let k = 0; k < 3; k++) C[q + k] = mix(C[q + k], tom[k] * sombra, area[i] * 0.94);
    // sombra roxa vira sombra de pele
    const r = C[q], esc2 = 1 - S(0.18, 0.5, r); C[q + 1] = mix(C[q + 1], Math.max(C[q + 1] * 0.9, r * 0.33), 0.7 * esc2 * (y > 1.33 ? 1 : 0)); C[q + 2] = mix(C[q + 2], Math.min(C[q + 2], r * 0.24), 0.7 * (y > 1.33 ? 1 : 0.3 * esc2));
  }
  // ponta de dentro da sobrancelha: era roxa
  for (let i = 0; i < n; i++) { const q = kc * i; if (Math.abs(P[3 * i]) < 0.06 && P[3 * i + 1] > 1.47 && P[3 * i + 1] < 1.6 && C[q] < 0.25 && C[q + 2] > 0.7 * C[q + 1]) { const l = (C[q] + C[q + 1] + C[q + 2]) / 3; C[q] = l * 1.75; C[q + 1] = l * 0.85; C[q + 2] = l * 0.5; } }
  // forma: de perfil o queixo e os dentes avançam, a boca fica um pouco menos larga e a orelha recua, como na ficha
  const Q = new Float32Array(3 * n), v = new T.Vector3();
  for (let i = 0; i < n; i++) {
    let x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
    const frente = S(-0.02, 0.17, z), baixo = S(1.335, 1.225, y); z += 0.05 * frente * baixo * (1 - 0.35 * S(1.2, 1.12, y));
    x *= 1 - 0.13 * (1 - S(0.12, 0.25, Math.abs(x))) * S(1.395, 1.34, y) * S(1.17, 1.24, y) * frente;
    z -= 0.035 * S(0.215, 0.25, Math.abs(P[3 * i])) * S(1.25, 1.3, y) * S(1.53, 1.48, y) * S(0.07, 0.0, P[3 * i + 2]);
    v.set(x, y, z).applyMatrix4(M).toArray(Q, 3 * i);
  }
  A.setNormalized(false).setArray(Q); CO.setNormalized(false).setArray(C);
  const N = c.p.getAttribute('NORMAL'), nv = normais(Q, I), so = new Map(); for (let i = 0; i < n; i++) { const s = so.get(rep[i]) ?? [0, 0, 0]; for (let k = 0; k < 3; k++) s[k] += nv[3 * i + k]; so.set(rep[i], s); }
  for (let r = 0; r < 8; r++) { const o = new Map([...so].map(([i, q]) => [i, uni(q)])); for (const [i, q] of o) { const k = r === 0 ? 0.4 : area[i]; if (k <= 0) continue; let s = [0, 0, 0]; for (const j of viz[i]) s = som(s, o.get(j)); so.set(i, entre(q, uni(s), 0.7 * k)); } }
  const N2 = new Float32Array(3 * n); for (let i = 0; i < n; i++) uni(so.get(rep[i])).forEach((q, k) => (N2[3 * i + k] = q)); N.setNormalized(false).setArray(N2);
}

const cena = raiz.getDefaultScene();
cena.setExtras({ ...cena.getExtras(), revisao: 'R45', base: 'R44' });
for (const m of raiz.listMaterials()) m.setName(m.getName().replace(/R44$/, 'R45'));
await doc.transform(prune({ keepExtras: true, keepLeaves: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const saida = path.join(aqui, 'animado.glb'); await io.write(saida, doc); console.log(saida, fs.statSync(saida).size);
