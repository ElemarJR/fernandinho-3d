// Gera a escultura do Estúdio: o modelo da arena em repouso, com os braços abertos como na ficha.
// Uso, na raiz do eximia-fight, depois do gerar.mjs da pasta acima:
// node personagens/fernandinho-3d/modelo/fight/r49/estudio/gerar.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ABRE = 12; // graus que cada braço se afasta do corpo
const aqui = path.dirname(fileURLToPath(import.meta.url));
const raizJogo = path.resolve(process.argv[2] ?? process.cwd());
const exigir = createRequire(path.join(raizJogo, 'package.json'));
const { NodeIO } = exigir('@gltf-transform/core');
const { ALL_EXTENSIONS } = exigir('@gltf-transform/extensions');
const { dequantize, meshopt, prune, unpartition } = exigir('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder } = exigir('meshoptimizer');
const T = await import(pathToFileURL(path.join(raizJogo, 'node_modules/three/build/three.module.js')));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(path.join(aqui, '../animado.glb'));
const raiz = doc.getRoot(),
  cena = raiz.getDefaultScene(),
  revisao = cena.getExtras().revisao;
for (const c of raiz.listScenes()) if (c !== cena) c.dispose();
await doc.transform(dequantize());

// abre os braços girando em torno do eixo que aponta para quem olha
const osso = (n) =>
  raiz.listNodes().find((o) => o.getName() === 'mixamorig' + n || o.getName() === 'mixamorig:' + n);
for (const [n, s] of [
  ['LeftArm', 1],
  ['RightArm', -1],
]) {
  const o = osso(n),
    pai = new T.Quaternion().fromArray(o.getParentNode().getWorldRotation());
  const giro = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), (s * ABRE * Math.PI) / 180);
  const q = pai
    .clone()
    .invert()
    .multiply(giro)
    .multiply(pai)
    .multiply(new T.Quaternion().fromArray(o.getRotation()));
  o.setRotation(q.toArray());
}

const caixa = new T.Box3(),
  v = new T.Vector3(),
  t = new T.Vector3(),
  m3 = new T.Matrix3();
for (const no of raiz.listNodes()) {
  const malha = no.getMesh(),
    pele = no.getSkin();
  if (!malha || !pele) continue;
  const inv = pele.getInverseBindMatrices().getArray();
  const M = pele
    .listJoints()
    .map((j, i) => new T.Matrix4().fromArray(j.getWorldMatrix()).multiply(new T.Matrix4().fromArray(inv, i * 16)));
  for (const p of malha.listPrimitives()) {
    const P = p.getAttribute('POSITION'),
      N = p.getAttribute('NORMAL'),
      J = p.getAttribute('JOINTS_0'),
      W = p.getAttribute('WEIGHTS_0');
    const a = new Float32Array(P.getCount() * 3),
      b = new Float32Array(a.length),
      j = [],
      w = [],
      e = [];
    const soma = new T.Matrix4();
    for (let i = 0; i < P.getCount(); i++) {
      J.getElement(i, j);
      W.getElement(i, w);
      const total = w.reduce((x, y) => x + y, 0) || 1;
      soma.elements.fill(0);
      for (let k = 0; k < 4; k++)
        if (w[k]) for (let c = 0; c < 16; c++) soma.elements[c] += (w[k] / total) * M[j[k]].elements[c];
      v.fromArray(P.getElement(i, e))
        .applyMatrix4(soma)
        .toArray(a, 3 * i);
      caixa.expandByPoint(v);
      t.fromArray(N.getElement(i, e))
        .applyMatrix3(m3.setFromMatrix4(soma))
        .normalize()
        .toArray(b, 3 * i);
    }
    P.setArray(a).setNormalized(false);
    N.setArray(b).setNormalized(false);
    p.setAttribute('JOINTS_0', null).setAttribute('WEIGHTS_0', null);
    for (const alvo of p.listTargets()) p.removeTarget(alvo);
  }
  malha.setExtras({}).setWeights([]);
  no.setSkin(null).setWeights([]).setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  cena.addChild(no);
}
for (const s of raiz.listSkins()) s.dispose();
const cabeca = new T.Vector3().fromArray(osso('Head').getWorldTranslation());
for (const no of raiz.listNodes()) if (!no.getMesh()) no.dispose();
for (const a of raiz.listAnimations()) a.dispose();
cena.setName('Estúdio ' + revisao).setExtras({
  revisao,
  pose: 'Livre',
  base: 'Original',
  alvo: [0, (caixa.max.y + caixa.min.y) / 2, 0],
  rosto: [0, cabeca.y + 0.29, 0],
});
await doc.transform(
  prune({ keepExtras: true }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  unpartition(),
);
const saida = path.join(aqui, 'Livre.glb');
await io.write(saida, doc);
console.log(
  saida,
  fs.statSync(saida).size,
  JSON.stringify(cena.getExtras()),
  caixa.min.toArray(),
  caixa.max.toArray(),
);
