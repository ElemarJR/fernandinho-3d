import { luzDosFios } from '../../modelo/fight/r43/fios.js';
// A arena publica a malha com o esqueleto e os alvos de expressão.
// O arquivo de movimentos contém apenas clipes esqueléticos, sem malhas.
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let arquivo, movimentos;
const ler = (bytes) => loader.parseAsync(bytes.slice(0), '');
export async function modelo(fight) {
  if (!fight) return ler(await window.modelo);
  arquivo ??= fetch('modelo/fight/r43/animado.glb?v=estudio43f').then((r) => {
    if (!r.ok) throw Error('Falha ao baixar Fernandinho R43');
    return r.arrayBuffer();
  });
  movimentos ??= loader.loadAsync('modelo/fight/r43/movimentos.glb').then((g) => g.animations);
  const g = await ler(await arquivo);
  if (g.scene.userData.revisao !== 'R43' || g.scene.userData.luz !== 'Cycles') throw Error('Versão da arena incorreta');
  g.animations = await movimentos;
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.material.roughness = 0.93;
    // A luz do Cycles acompanha os vértices durante a animação.
    o.material.onBeforeCompile = (shader) => {
      luzDosFios(shader);
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight = mix(diffuseColor.rgb + totalEmissiveRadiance, outgoingLight, .08);
         #include <opaque_fragment>`,
      );
    };
  });
  return g;
}

export function expressao43(malhas, movimento, escolha, tempo) {
  const daPose = {
    Carregar: 'susto',
    Atordoado: 'susto',
    Cair: 'choque',
    Janelas: 'janelas',
    Defender: 'defesa',
    Tampada: 'defesa',
    Empurrar: 'defesa',
    Raio: 'defesa',
    Falar: 'falar',
  };
  const nome = escolha || daPose[movimento] || 'sorriso';
  const pesos =
    {
      sorriso: {},
      neutra: { neutro: 1 },
      susto: { susto: 1 },
      surpresa: { susto: 1 },
      choque: { choque: 1, arrepio: 1 },
      piscar: { piscar: 1 },
      defesa: { defesa: 0.38 },
      bravo: { janelas: 0.56 },
      janelas: { janelas: 0.56 },
      boca: { choque: 0.82 },
      o: { susto: 0.68 },
      falar: { susto: 0.24 + 0.22 * Math.sin(tempo * 19) },
    }[nome] || {};
  for (const o of malhas)
    for (const [k, i] of Object.entries(o.morphTargetDictionary)) o.morphTargetInfluences[i] = pesos[k] || 0;
}
