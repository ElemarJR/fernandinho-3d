// Execute na raiz de fernandinho-3d com as dependências do eximia-fight.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const require = createRequire(resolve(process.argv[2] || '../eximia-fight', 'package.json'));
const { NodeIO } = require('@gltf-transform/core');
const { prune, dedup } = require('@gltf-transform/functions');
const io = new NodeIO();
const doc = await io.read('modelo/fight/fernandinho_jogo.glb');
const raiz = doc.getRoot();
for (const a of raiz.listAnimations()) {
  for (const c of a.listChannels()) {
    if (!c.getTargetNode().getName().startsWith('mixamorig:') || c.getTargetPath() === 'weights') c.dispose();
  }
}
for (const n of raiz.listNodes()) if (n.getMesh()) n.dispose();
await doc.transform(prune(), dedup());
if (raiz.listMeshes().length || raiz.listAnimations().length !== 20) throw Error('Catálogo inválido');
await io.write('modelo/fight/r43/movimentos.glb', doc);
