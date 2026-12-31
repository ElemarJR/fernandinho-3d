import { readFileSync } from 'node:fs';

// O Estúdio lê o atlas recém-gerado. A Arena transporta uma cópia com o rig.
export function fibra(doc, arquivo = 'fibra.jpg') {
  return doc.createTexture('Fibras').setImage(readFileSync(arquivo)).setMimeType('image/jpeg');
}
