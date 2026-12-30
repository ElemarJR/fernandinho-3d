import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [a, b] = process.argv.slice(2);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const d = await io.read(a);
await d.transform(dedup({ propertyTypes: ['Accessor', 'Texture'] }), weld());
for (const [pattern, l, quality] of [[/_head|_hair/, 2048, 84], [/_shirt|_pants|_arm|_eye|_upper|_sole|_orelha/, 1024, 86], [/_collar|_tooth|_but|_ton|_fio/, 512, 88]])
  await d.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', pattern, resize: [l, l], quality, effort: 90 }));
await d.transform(prune({ keepAttributes: false }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write(b, d);
for (const t of d.getRoot().listTextures()) console.log(t.getName(), t.getSize().join('x'), t.getImage().byteLength);
