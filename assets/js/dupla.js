import { contatos } from './contato.js?v=r50c';
import { notebookAnimado, defesa43 } from '../../modelo/fight/r50/notebook.js?v=r50c';
import * as T from 'three';
import { modelo, expressao43, vestir, REVISAO, PASTA } from './arena.js?v=r50c';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt_decoder.module.js';

const area = document.querySelector('#dupla');
const tela = area.querySelector('canvas'),
  aviso = area.querySelector('output');
const controle = (id) => area.querySelector('#' + id);
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const versaoAtiva = window.versaoFight ? 'Fight · Arena ' + REVISAO : 'Versão Original';
for (const label of document.querySelectorAll('#variante, #versao-capa')) label.textContent = versaoAtiva;
for (const botao of document.querySelectorAll('#mexa [data-a]'))
  controle('gesto').add(new Option(botao.textContent, botao.dataset.a));
controle('gesto').value = 'Parado';
let visivel = false,
  rodando = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let tempo = 0,
  angulo = 0,
  dados,
  antes = 0,
  pedido;
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);

// A escultura e a Arena usam as mesmas luzes.
function luzes(fight) {
  const luz = new T.DirectionalLight(0xfff0dc, fight ? 2.33 : 1.55);
  luz.position.set(fight ? 2.25 : -2, 4, 4);
  const recorte = new T.DirectionalLight(0xa6cfff, 2.1);
  recorte.position.set(2, 3, -3);
  const lista = [luz, recorte, new T.AmbientLight(0xffffff, fight ? 1.85 : 2.28)];
  if (fight) {
    const lateral = new T.DirectionalLight(0xf9e2d7, 0.72);
    lateral.position.set(-4, 1.2, 1.8);
    lista.push(lateral);
  }
  return lista;
}
async function carregar(fight) {
  if (!fight && !window.modelo) {
    window.modelo = fetch('modelo/fernandinho_leve.glb?v=dupla3')
      .then((response) => {
        if (!response.ok) throw Error('Falha ao baixar o Original');
        return response.arrayBuffer();
      })
      .catch((error) => {
        window.modelo = null;
        throw error;
      });
  }
  const pasta = fight ? 'modelo/fight/' : 'modelo/';
  const [g, arma] = await Promise.all([modelo(fight), gltf.loadAsync(pasta + 'laptop.glb')]);
  if (fight) notebookAnimado(T, arma);
  const cena = new T.Scene().add(g.scene, ...luzes(fight));
  const rostos = [];
  let mao;
  g.scene.traverse((o) => {
    if (o.isBone && /LeftHand$/.test(o.name)) mao = o;
    if (o.morphTargetDictionary) rostos.push(o);
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.material.name === 'oculos_lente')
      Object.assign(o.material, { depthWrite: false, transparent: true, opacity: 0.065 });

    if (o.material.name === 'cabelo')
      Object.assign(o.material, { transparent: true, alphaTest: 0.04, side: T.DoubleSide });
  });
  mao.add(arma.scene);
  const pegada = fight && defesa43(T, g, arma.scene.getObjectByName('laptop'));
  const apoio = fight ? contatos(g, arma.scene.getObjectByName('laptop')) : null;
  const corpo = new T.AnimationMixer(g.scene),
    acessorio = new T.AnimationMixer(arma.scene);
  const repouso = rostos.map((o) => o.morphTargetInfluences.slice());
  let acao, objeto;
  function pose(n = controle('gesto').value) {
    // Transporte é uma pose da Fight. O Original fica de pé no comparativo.
    const transporte = n === 'Transporte' && fight;
    if (n === 'Transporte') n = 'Parado';
    apoio?.restaurar();
    corpo.stopAllAction();
    acessorio.stopAllAction();
    // Os clipes sem curvas faciais também precisam descartar a expressão anterior.
    rostos.forEach((o, i) =>
      repouso[i].forEach((peso, j) => {
        o.morphTargetInfluences[j] = peso;
      }),
    );
    acao = corpo.clipAction(T.AnimationClip.findByName(g.animations, n)).reset().play();
    const clipe = T.AnimationClip.findByName(arma.animations, n);
    objeto = clipe && acessorio.clipAction(clipe).reset().play();
    arma.scene.visible = transporte || !['Acenar', 'Andar', 'Falar', 'Parado', 'Joinha'].includes(n);
  }
  pose();
  // A mesma fase de movimento nos dois lados, mesmo se a duração dos clipes mudar.
  const baseCabeca = new T.Quaternion();
  let inclinada = false;
  function quadro(t) {
    apoio?.restaurar();
    if (inclinada) cabeca.quaternion.copy(baseCabeca);
    inclinada = false;
    const fase = t % 1;
    acao.time = fase * acao.getClip().duration;
    corpo.update(0);
    if (objeto) {
      objeto.time = fase * objeto.getClip().duration;
      acessorio.update(0);
    }
    apoio?.aplicar(controle('gesto').value, fase);
    if (pegada) pegada(controle('gesto').value === 'Defender');
    const expr = estudio
      ? ''
      : controle('humor').value || (fight && controle('gesto').value === 'Parado' ? 'neutra' : '');
    if (
      cabeca &&
      fight &&
      ['susto', 'choque', 'sorriso'].includes(expr) &&
      controle('gesto').value === 'Parado'
    ) {
      baseCabeca.copy(cabeca.quaternion);
      if (expr === 'sorriso') {
        cabeca.rotateX(0.215);
        cabeca.rotateZ(0.068);
      } else {
        cabeca.rotateX(expr === 'choque' ? -0.65 : -0.256);
        cabeca.rotateY(expr === 'choque' ? 0.139 : 0.056);
      }
      inclinada = true;
    }
    if (fight) return expressao43(rostos, controle('gesto').value, expr, acao.time);
    for (const o of rostos)
      for (const [key, i] of Object.entries(o.morphTargetDictionary)) {
        if (key === 'arrepio') {
          o.morphTargetInfluences[i] = expr === 'choque' ? 1 : 0;
          continue;
        }
        if (expr === 'neutra' || expr === 'choque') {
          const k = key.replace(/(Left|Right)$/, '');
          const pose =
            expr === 'neutra'
              ? { browDown: 0.084, mouthClose: 1.047, eyeWide: 0, eyeSquint: 0.329 }
              : {
                  eyeBlink: 0.958,
                  jawOpen: 1.054,
                  mouthSmile: 0.93,
                  mouthUpperUp: 0.64,
                  mouthLowerDown: 0.11,
                  browOuterUp: 0.53,
                  browInnerUp: 0.65,
                };
          o.morphTargetInfluences[i] = pose[k] || 0;
        }
        if (expr === 'sorriso') {
          const k = key.replace(/(Left|Right)$/, '');
          const sorriso = { mouthSmile: 1, mouthUpperUp: 0.62, jawOpen: 0.15, browDown: 0.7 };
          if (k in sorriso) o.morphTargetInfluences[i] = sorriso[k];
        }
        if (expr === 'susto' && /^(eyeWide|browOuterUp|browInnerUp|jawOpen)/.test(key))
          o.morphTargetInfluences[i] = 0.8;
      }
  }
  const cabeca = g.scene.getObjectByName('mixamorigHead');
  function centro() {
    if (!cabeca) return new T.Vector3(0, fight ? 1.48 : 1.43, 0);
    return cabeca.localToWorld(new T.Vector3(0, fight ? 0.29 : 0.225, 0));
  }
  return {
    cena,
    pose,
    quadro,
    centro,
    revisao: g.scene.userData.revisao,
    duracao: () => acao.getClip().duration,
    altura: fight ? 1.91 : 1.73,
  };
}
let estudio = true,
  original,
  arena,
  escultura,
  solicitacao = 0;
async function abrirEstudio() {
  const { scene: cena } = await gltf.loadAsync(PASTA + 'estudio/Livre.glb?v=3');
  const info = cena.userData;
  cena.traverse((o) => {
    if (o.isMesh) vestir(o.material);
  });
  cena.add(...luzes(true));
  if (info.pose !== 'Livre' || info.revisao !== REVISAO) throw Error('Escultura ausente: ' + REVISAO);
  return {
    cena,
    info,
    revisao: info.revisao,
    altura: 1.91,
    centro: () => new T.Vector3().fromArray(info.rosto),
    quadro() {},
  };
}
// A sombra usa a sola articulada e o chassi, no mesmo plano do piso.
// O mapa é compartilhado pelas duas cenas e não afeta o Original.
const sombras = new WeakMap();
let texturaPiso;
function atualizarPiso(cena, visivel) {
  if (!sombras.has(cena)) {
    if (!visivel) return;
    if (!texturaPiso) {
      const lona = document.createElement('canvas');
      lona.width = lona.height = 128;
      const ctx = lona.getContext('2d'),
        grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(0,0,0,.86)');
      grad.addColorStop(0.55, 'rgba(0,0,0,.49)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      texturaPiso = new T.CanvasTexture(lona);
    }
    const itens = [];
    for (const nome of ['sola_D', 'sola_E', 'Chassi']) {
      const alvo = cena.getObjectByName(nome);
      if (!alvo) continue;
      const sombra = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.MeshBasicMaterial({ map: texturaPiso, transparent: true, depthWrite: false }),
      );
      sombra.name = 'Contato_' + nome;
      sombra.rotation.x = -Math.PI / 2;
      cena.add(sombra);
      itens.push({ alvo, sombra });
    }
    sombras.set(cena, itens);
  }
  const v = new T.Vector3(),
    box = new T.Box3();
  for (const { sombra, alvo } of sombras.get(cena)) {
    sombra.visible = false;
    let raiz = alvo;
    while (raiz?.visible) raiz = raiz.parent;
    if (!visivel || raiz) continue;
    alvo.updateWorldMatrix(true, false);
    alvo.skeleton?.update();
    box.makeEmpty();
    for (let i = 0; i < alvo.geometry.attributes.position.count; i += 9) {
      alvo.getVertexPosition(i, v).applyMatrix4(alvo.matrixWorld);
      box.expandByPoint(v);
    }
    const altura = box.min.y;
    if (altura > 0.22) continue;
    box.getCenter(sombra.position);
    sombra.position.y = 0.0001;
    box.getSize(v);
    sombra.scale.set(v.x * 1.45 + 0.062, v.z * 1.42 + 0.051, 1);
    sombra.material.opacity = 0.48 * (1 - T.MathUtils.smoothstep(altura, 0, 0.22));
    sombra.visible = true;
  }
}
let renderer,
  modo = 'dupla',
  elevacao = 0,
  zoom = 1,
  rosto = false;
const painel = tela.parentElement,
  deslocamento = new T.Vector3();
const vistas = area.querySelectorAll('[data-vista]');
const limitar = T.MathUtils.clamp;
function marcarVista(b) {
  for (const x of vistas) x.setAttribute('aria-pressed', x === b);
}
function mostrar(valor) {
  modo = painel.dataset.modo = valor;
  for (const b of area.querySelectorAll('[data-modelo]'))
    b.setAttribute('aria-pressed', b.dataset.modelo === valor);
  tela.setAttribute(
    'aria-label',
    {
      original: 'Original',
      fight: 'Fight ' + REVISAO,
      dupla: `Original à esquerda e Fight ${REVISAO} à direita`,
    }[valor],
  );
  const lab = controle('lab');
  if (lab) lab.href = 'laboratorio.html?versao=' + (modo === 'original' ? 'original' : 'fight') + '#mexa';
  pedir();
}
const params = new URLSearchParams(location.search);
const inicial = params.get('modelo') || (controle('lab') && params.get('versao'));
if (['original', 'fight'].includes(inicial)) mostrar(inicial);
for (const b of area.querySelectorAll('[data-modelo]'))
  b.onclick = () => {
    mostrar(b.dataset.modelo);
    const url = new URL(location.href);
    if (controle('lab')) url.searchParams.delete('versao');
    if (modo === 'dupla') url.searchParams.delete('modelo');
    else url.searchParams.set('modelo', modo);
    url.hash = 'dupla';
    history.replaceState(history.state, '', url);
  };
function girar(a, e) {
  angulo = Math.atan2(Math.sin(a), Math.cos(a));
  elevacao = limitar(e, -1.53, 1.53);
  if (controle('giro')) controle('giro').value = (angulo * 180) / Math.PI;
  marcarVista(null);
  pedir();
}
const fontes = area.querySelectorAll('[data-fonte]');
const controles = area.querySelector('fieldset');
async function trocar(fonte) {
  if (!renderer) return;
  const seq = ++solicitacao;
  const est = fonte === 'estudio';
  aviso.hidden = false;
  aviso.textContent = 'Carregando 3D…';
  try {
    const [base, fight] = await Promise.all([
      (original ??= carregar(false)),
      est ? (escultura ??= abrirEstudio()) : (arena ??= carregar(true)),
    ]);
    if (seq !== solicitacao) return;
    dados = [base, fight];
    estudio = est;
    painel.dataset.revisao = fight.revisao;
    painel.dataset.fonte = fonte;
    for (const x of fontes) x.setAttribute('aria-pressed', x.dataset.fonte === fonte);
    controles.hidden = est;
    controles.disabled = est;
    controle('baixarPose').hidden = !est;
    controle('versao3d').textContent = est ? 'FIGHT · ' + REVISAO : 'FIGHT · ARENA';
    if (est) base.pose('Parado');
    else dados.forEach((d) => d.pose());
    tempo = 0;
    aviso.hidden = true;
    pausar();
  } catch (e) {
    if (seq !== solicitacao) return;
    console.error(e);
    aviso.textContent = 'Falha ao abrir o 3D. Selecione o modo para tentar de novo.';
    if (est) escultura = null;
    else arena = null;
    if (!dados) original = null;
  }
}
for (const b of fontes)
  b.onclick = () => {
    const url = new URL(location.href);
    if (b.dataset.fonte === 'arena') url.searchParams.set('fonte', 'arena');
    else url.searchParams.delete('fonte');
    url.hash = 'dupla';
    history.replaceState(history.state, '', url);
    trocar(b.dataset.fonte);
  };
function enquadrar(b) {
  rosto = b.dataset.vista === 'rosto';
  painel.dataset.detail = rosto;
  zoom = 1;
  deslocamento.set(0, 0, 0);
  if (!rosto) girar((+b.dataset.graus * Math.PI) / 180, 0);
  marcarVista(b);
  pedir();
}
for (const b of vistas) b.onclick = () => enquadrar(b);
if (params.get('fonte') === 'arena' && params.get('movimento') === 'Transporte') {
  controle('gesto').value = 'Transporte';
  rodando = false;
  girar((Math.PI * 35) / 180, 0);
}
if (params.get('vista') === 'rosto') {
  const retrato = area.querySelector('[data-vista="rosto"]');
  if (retrato) enquadrar(retrato);
}
const expressaoInicial = params.get('expressao');
if (
  params.get('fonte') === 'arena' &&
  expressaoInicial &&
  Array.from(controle('humor').options).some((o) => o.value === expressaoInicial)
) {
  controle('humor').value = expressaoInicial;
  rodando = false;
}
function repor() {
  enquadrar(vistas[0]);
}
function ampliar(fator) {
  zoom = limitar(zoom * fator, 0.48, 6);
  pedir();
}
for (const b of area.querySelectorAll('[data-lente]'))
  b.onclick = () => {
    const op = b.dataset.lente;
    if (op === 'inicio') repor();
    else ampliar(op === 'mais' ? 1.25 : 0.8);
  };
function pedir() {
  if (visivel && dados && !pedido) pedido = requestAnimationFrame(pintar);
}
function pintar(agora) {
  pedido = 0;
  if (!visivel) return;
  if (!estudio && rodando && antes) tempo += Math.min((agora - antes) / 1000, 0.08) / dados[0].duracao();
  antes = agora;
  const quantos = modo === 'dupla' ? 2 : 1;
  const w = Math.floor(tela.clientWidth / quantos),
    h = tela.clientHeight;
  if (!w || !h) return;
  if (
    tela.width !== Math.floor(quantos * w * renderer.getPixelRatio()) ||
    tela.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(quantos * w, h, false);
  const lista = quantos === 2 ? dados : [dados[modo === 'fight' ? 1 : 0]];
  lista.forEach((d, i) => {
    d.quadro(tempo);
    if (d === dados[1]) atualizarPiso(d.cena, !rosto && elevacao > 0.01);
    const k = d.altura / 2;
    const centro = rosto
      ? d.centro()
      : d.info
        ? new T.Vector3().fromArray(d.info.alvo)
        : new T.Vector3(0, k, 0);
    const salto = !estudio && controle('gesto').value === 'Saltar';
    if (salto && !rosto) centro.y += 0.44;
    const choque = !estudio && controle('humor').value === 'choque';
    if (choque) centro.y += 0.07;
    const v = rosto
      ? Math.max(0.565, (0.55 * h) / w) * (choque ? 1.21 : 1)
      : Math.max(salto ? 1.78 : 1.16, (0.68 * h) / w);
    const retratoNeutro =
      rosto &&
      d === dados[1] &&
      !estudio &&
      (controle('humor').value === 'neutra' ||
        (!controle('humor').value && controle('gesto').value === 'Parado'));
    camera.top = (v * k) / (zoom * (retratoNeutro ? 0.93 : 1));
    camera.bottom = -camera.top;
    camera.right = (camera.top * w) / h;
    camera.left = -camera.right;
    centro.addScaledVector(deslocamento, k);
    camera.position.setFromSphericalCoords(5, Math.PI / 2 - elevacao, angulo).add(centro);
    camera.lookAt(centro);
    camera.updateProjectionMatrix();
    renderer.setViewport(i * w, 0, w, h);
    renderer.setScissor(i * w, 0, w, h);
    renderer.render(d.cena, camera);
  });
  if (!estudio && rodando) pedir();
}
function pausar() {
  controle('pausa').textContent = rodando ? 'Pausar' : 'Reproduzir';
  antes = 0;
  pedir();
}
controle('pausa').onclick = () => {
  rodando = !rodando;
  pausar();
};
controle('gesto').onchange = () => {
  tempo = 0;
  dados.forEach((d) => d.pose());
  const url = new URL(location.href);
  if (controle('gesto').value === 'Transporte') {
    url.searchParams.set('movimento', 'Transporte');
    girar((Math.PI * 35) / 180, 0);
  } else url.searchParams.delete('movimento');
  history.replaceState(history.state, '', url);
  rodando = !['Parado', 'Transporte'].includes(controle('gesto').value);
  pausar();
};
controle('humor').onchange = () => {
  dados.forEach((d) => d.pose());
  pedir();
};
if (controle('giro')) controle('giro').oninput = (e) => girar((+e.target.value * Math.PI) / 180, elevacao);
const toques = new Map();
function gesto() {
  const [a, b] = toques.values();
  return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: Math.hypot(a.x - b.x, a.y - b.y) } : a;
}
tela.oncontextmenu = (e) => e.preventDefault();
tela.onpointerdown = (e) => {
  tela.setPointerCapture(e.pointerId);
  toques.set(e.pointerId, e);
};
tela.onlostpointercapture = tela.onpointerup = tela.onpointercancel = (e) => toques.delete(e.pointerId);
tela.onpointermove = (e) => {
  if (!toques.has(e.pointerId)) return;
  const a = gesto();
  toques.set(e.pointerId, e);
  const b = gesto();
  const dx = b.x - a.x,
    dy = b.y - a.y;
  if (toques.size > 1 || e.buttons === 2 || e.shiftKey) {
    if (a.r && b.r) ampliar(b.r / a.r);
    const passo = (2 * camera.top) / tela.clientHeight;
    deslocamento
      .add(new T.Vector3(-dx, dy, 0).applyQuaternion(camera.quaternion).multiplyScalar(passo))
      .clampLength(0, 2);
    pedir();
  } else girar(angulo - (dx * 6) / tela.clientWidth, elevacao + (dy * 4) / tela.clientHeight);
};
tela.addEventListener(
  'wheel',
  (e) => {
    if (controle('viewer') && !e.ctrlKey && !e.metaKey && !controle('viewer').classList.contains('amplo'))
      return;
    e.preventDefault();
    ampliar(Math.exp(-limitar(e.deltaY, -200, 200) * 0.002));
  },
  { passive: false },
);
tela.onkeydown = (e) => {
  const acao = {
    ArrowLeft: () => girar(angulo - 0.12, elevacao),
    ArrowRight: () => girar(angulo + 0.12, elevacao),
    ArrowUp: () => girar(angulo, elevacao + 0.12),
    ArrowDown: () => girar(angulo, elevacao - 0.12),
    '+': () => ampliar(1.2),
    '-': () => ampliar(1 / 1.2),
    Home: () => repor(),
  }[e.key];
  if (acao) {
    e.preventDefault();
    acao();
  }
};
new ResizeObserver(pedir).observe(tela);
new IntersectionObserver(async ([entrada]) => {
  visivel = entrada.isIntersecting;
  antes = 0;
  if (!visivel) return;
  if (!renderer)
    try {
      renderer = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setScissorTest(true);
      await trocar(params.get('fonte') === 'arena' ? 'arena' : 'estudio');
    } catch (e) {
      console.error(e);
      aviso.textContent = 'Não foi possível abrir a comparação em 3D. As fichas estão disponíveis abaixo.';
    }
  pedir();
}).observe(tela);
