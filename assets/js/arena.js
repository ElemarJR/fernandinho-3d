// A arena publica a malha com o esqueleto e os alvos de expressão.
// O arquivo de movimentos contém apenas clipes esqueléticos, sem malhas.
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt_decoder.module.js';

// A revisão do Fight que o site mostra. Trocar de versão começa por aqui.
export const REVISAO = 'R50';
export const PASTA = `modelo/fight/${REVISAO.toLowerCase()}/`;

// As cores vêm pintadas pela ficha. A luz da página dá volume sem lavar o tom.
export function vestir(material) {
  const cabelo = /^(cabelo|ondas|franja)/.test(material.name);
  const tenis = material.name.startsWith('tenis');
  material.roughness = cabelo ? 0.69 : tenis ? 0.62 : material.name.startsWith('calca') ? 0.86 : 0.94;
  const luz =
    material.name === 'cabecaR50' ? 0.44 : material.name === 'olhoR50' ? 0.36 : cabelo ? 0.65 : 0.59;
  material.customProgramCacheKey = () => 'fight-r50-' + luz;
  if (material.name === 'ondasR50' || material.name === 'franjaR50') {
    material.depthWrite = false;
    material.alphaTest = 0.075;
  }
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight = mix(diffuseColor.rgb + totalEmissiveRadiance, outgoingLight, ${luz});
       #include <opaque_fragment>`,
    );
  };
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let arquivo, movimentos;
const ler = (bytes) => loader.parseAsync(bytes.slice(0), '');
export async function modelo(fight) {
  if (!fight) return ler(await window.modelo);
  arquivo ??= fetch(PASTA + 'animado.glb?v=3').then((r) => {
    if (!r.ok) throw Error('Falha ao baixar Fernandinho ' + REVISAO);
    return r.arrayBuffer();
  });
  movimentos ??= loader.loadAsync('modelo/fight/r43/movimentos.glb').then((g) => g.animations);
  const g = await ler(await arquivo);
  if (g.scene.userData.revisao !== REVISAO || g.scene.userData.luz !== 'Cycles')
    throw Error('Versão da arena incorreta');
  g.animations = await movimentos;
  g.repouso = new Map();
  g.scene.traverse((o) => {
    if (o.isMesh) vestir(o.material);
    if (o.isBone) g.repouso.set(o, [o.position.clone(), o.quaternion.clone()]);
  });
  return g;
}

export function expressao43(malhas, movimento, escolha, tempo) {
  const daPose = {
    Carregar: 'carregar',
    Atordoado: 'susto',
    Cair: 'choque',
    Janelas: 'janelas',
    Transporte: 'transporte',
    Defender: 'defesa',
    Tampada: 'defesa',
    Empurrar: 'defesa',
    Raio: 'defesa',
    Falar: 'falar',
  };
  const nome = escolha || daPose[movimento] || 'sorriso';
  const pesos =
    {
      sorriso: escolha === 'sorriso' && movimento === 'Parado' ? { desafio: 1 } : {},
      transporte: { neutro: 0.052 },
      neutra: { neutro: 1 },
      susto: { susto: 1 },
      carregar: { carregar: 1 },
      surpresa: { susto: 1 },
      choque: { choque: 1, arrepio: 1 },
      piscar: { piscar: 1 },
      defesa: { defesa: 0.96 },
      bravo: { janelas: 0.86 },
      janelas: { janelas: 0.86 },
      boca: { choque: 0.82 },
      o: { susto: 0.68 },
      falar: { susto: 0.24 + 0.22 * Math.sin(tempo * 19) },
    }[nome] || {};
  for (const o of malhas) {
    if (o.material?.name === 'sobrancelhaR50') o.material.opacity = nome === 'neutra' ? 0.76 : 1;
    if (o.material?.name === 'palpebraR50') o.material.color.setHex(nome === 'neutra' ? 0xb87155 : 0xcf866f);
    if (o.material?.name === 'cabeloR50') o.material.map.offset.x = nome === 'choque' ? 0.5 : 0;
    if (o.material?.name === 'cabecaR50') o.material.map.offset.x = nome === 'neutra' ? 0.5 : 0;
    for (const [k, i] of Object.entries(o.morphTargetDictionary)) o.morphTargetInfluences[i] = pesos[k] || 0;
  }
}
