// Gera a escultura do Estúdio na R44: a malha é a da R43 e o cabelo usa o atlas limpo da R44. Não precisa do Blender.
// Uso, na raiz do eximia-fight, depois do gerar.mjs da pasta acima:
// node personagens/fernandinho-3d/modelo/fight/r44/estudio/gerar.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const exigir = createRequire(path.join(path.resolve(process.argv[2] ?? process.cwd()), 'package.json'));
const { NodeIO } = exigir('@gltf-transform/core');
const { ALL_EXTENSIONS } = exigir('@gltf-transform/extensions');
const { MeshoptDecoder, MeshoptEncoder } = exigir('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const fibras = (doc) => doc.getRoot().listTextures().find((t) => t.getName() === 'Fibras');
const doc = await io.read(path.join(aqui, '../../r43/estudio/Livre.glb'));
const arena = await io.read(path.join(aqui, '../animado.glb'));

// O rosto e a roupa guardam a cor nos vértices e leem o canto branco do atlas, que a R44 preserva.
fibras(doc).setImage(fibras(arena).getImage());
const cena = doc.getRoot().getDefaultScene();
cena.setName('Estúdio R44').setExtras({ ...cena.getExtras(), revisao: 'R44', base: 'R43' });
const saida = path.join(aqui, 'Livre.glb');
await io.write(saida, doc);
console.log(saida, fs.statSync(saida).size);
