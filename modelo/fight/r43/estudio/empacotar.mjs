import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fibra } from './fibra.mjs';
import fs from 'node:fs';
const [origem, saida, pasta = '../eximia-fight', percentual = '0.29'] = process.argv.slice(2);
const require = createRequire(resolve(pasta, 'package.json'));
const { Document, NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS, KHRMaterialsUnlit } = require('@gltf-transform/extensions');
const { meshopt } = require('@gltf-transform/functions');
const { MeshoptSimplifier: S, MeshoptEncoder: E } = require('meshoptimizer');
await Promise.all([S.ready, E.ready]);
const { partes, info } = JSON.parse(fs.readFileSync(origem + '.json'));
const b = fs.readFileSync(origem + '.bin');
const n = b.readUInt32LE(0),
  t = b.readUInt32LE(4);
const pos = new Float32Array(b.buffer, b.byteOffset + 8, n * 3),
  norm = new Float32Array(b.buffer, b.byteOffset + 8 + 12 * n, n * 3),
  rgb = new Float32Array(b.buffer, b.byteOffset + 8 + 24 * n, n * 3),
  idx = new Uint32Array(b.buffer, b.byteOffset + 8 + 36 * n, t * 3);
const geo = new Float32Array(n * 6);
for (let i = 0; i < n * 3; i++) {
  const v = 6 * Math.floor(i / 3) + (i % 3);
  geo[v] = norm[i];
  geo[v + 3] = Math.sqrt(Math.max(0, rgb[i]));
}
let j = 0,
  total = 0;
for (const p of partes) {
  const input = idx.subarray(j, j + 3 * p.t);
  const alvo = p.nome === 'face' ? +percentual : Math.min(1, Math.max(1200 / p.t, +percentual * 2.2));
  const [indices] =
    alvo >= 1
      ? [input]
      : S.simplifyWithAttributes(
          input,
          pos,
          3,
          geo,
          6,
          [0.003, 0.003, 0.003, 0.026, 0.026, 0.026],
          null,
          Math.floor(alvo * p.t) * 3,
          0.007,
          ['Permissive'],
        );
  idx.set(indices, total);
  total += indices.length;
  j += 3 * p.t;
}
const indices = idx.subarray(0, total);
const [remap, q] = S.compactMesh(indices);
function compactar(a) {
  const c = new Float32Array(q * 3);
  for (let v = 0; v < n; v++)
    if (remap[v] < q) for (let k = 0; k < 3; k++) c[remap[v] * 3 + k] = a[v * 3 + k];
  return c;
}
const d = new Document(),
  buf = d.createBuffer(),
  scene = d.createScene('Estúdio R43').setExtras(info);
d.getRoot().setDefaultScene(scene);
const attr = (array, type = 'VEC3') => d.createAccessor().setBuffer(buf).setType(type).setArray(array);
const mat = d
  .createMaterial('Cycles')
  .setDoubleSided(true)
  .setExtension('KHR_materials_unlit', d.createExtension(KHRMaterialsUnlit).createUnlit());
const fios = fs.readFileSync('fios.uv');
const uv = new Float32Array(fios.buffer, fios.byteOffset, n * 2);
const tecido = new Float32Array(q * 2);
for (let v = 0; v < n; v++)
  if (remap[v] < q) {
    tecido[remap[v] * 2] = uv[v * 2];
    tecido[remap[v] * 2 + 1] = uv[v * 2 + 1];
  }
mat.setBaseColorTexture(await fibra(d, require('sharp')));
const prim = d
  .createPrimitive()
  .setMaterial(mat)
  .setIndices(attr(indices, 'SCALAR'))
  .setAttribute('TEXCOORD_0', attr(tecido, 'VEC2'))
  .setAttribute('POSITION', attr(compactar(pos)))
  .setAttribute('COLOR_0', attr(compactar(rgb)));
scene.addChild(d.createNode(info.pose).setMesh(d.createMesh().addPrimitive(prim)));
await d.transform(meshopt({ encoder: E, level: 'high', quantizeColor: 12 }));
await new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': E })
  .write(saida, d);
console.log(info.pose, t, total / 3, fs.statSync(saida).size);
