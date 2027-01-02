import { contatos } from './contato.js?v=r50c';
import { notebookAnimado, defesa43 } from '../../modelo/fight/r50/notebook.js?v=r50c';
// Um só canvas para a página inteira: a rolagem conduz a câmera na abertura,
// e o mesmo boneco passa para o laboratório quando ele aparece.
import * as THREE from "three";
import { GLTFLoader } from "./lib/GLTFLoader.js";
import { OrbitControls } from "./lib/OrbitControls.js";
import { RoomEnvironment } from "./lib/RoomEnvironment.js";
import { modelo, expressao43, REVISAO } from "./arena.js?v=r50c";

const um = (s) => document.querySelector(s),
  todos = (s) => [...document.querySelectorAll(s)];
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const arte = um("#arte"),
  abre = um(".abre"),
  lab = um("#palco"),
  capa = um(".montando"),
  espera = um(".espera"),
  estado = window.palco;
const calmo = matchMedia("(prefers-reduced-motion: reduce)");
const deitado = matchMedia(
  "(orientation: landscape) and (min-width: 741px), (orientation: landscape) and (max-height: 500px)",
);

// azimute, altura do alvo, distância, inclinação e deslocamento para a direita (fração da largura)
const PLANOS = {
  deitado: [
    [13, 0.9, 15.5, 3.7, 0.21],
    [22, 1.41, 5.9, 3, 0.2],
    [-10, 0.9, 15.5, 3.7, 0.21],
    [44, 1.12, 19.5, 7, 0.21],
  ],
  empe: [
    [0, 0.93, 14.2, 3.7, 0],
    [16, 1.45, 5.4, 3, 0],
    [-14, 0.93, 14.2, 3.7, 0],
    [36, 1.12, 18.5, 7, 0],
  ],
};
// Lente longa: quase sem perspectiva, como a ficha foi desenhada. As distâncias acima valem para 9 graus.
const LENTE = 2.4, ABERTURA = (2 * Math.atan(Math.tan((4.5 * Math.PI) / 180) / LENTE) * 180) / Math.PI;
const VISTAS = {
  frente: [0, 0.83, 14.2, 3.7],
  lado: [38, 0.83, 14.2, 3.7],
  golpe: [66, 0.83, 14.2, 3.7],
  perfil: [90, 0.83, 14.2, 1],
  costas: [180, 0.83, 14.2, 3.7],
  rosto: [0, 1.42, 5.6, 3.7],
  // de perto por outros lados: só os problemas conhecidos usam
  rostoLado: [38, 1.42, 5.6, 3.7],
  rostoPerfil: [90, 1.42, 5.6, 1],
  rostoCostas: [180, 1.42, 5.6, 3.7],
};
const LUTA = new Set(["Guarda", "Avancar", "Recuar", "Saltar", "Defender", "Tampada", "Empurrar", "Bicuda", "Enviar", "Janelas", "Raio", "Carregar", "Atordoado", "Cair", "Joinha", "Vencer"]);
// Velocidade do chão em cada movimento, em m/s, medida na gravação. Com três números: só entre os dois instantes.
const CHAO = { Andar: 0.99, Avancar: 2.58, Recuar: -2.19 };
// Movimentos que se leem melhor quase de lado
const DE_LADO = /Avancar|Recuar|Correr|Salto|Chute|Rasteira|Voadora|Bicuda|Tampada|Empurrar/;
// O que ele faz no capítulo "Em movimento", e por quantos segundos
const DESFILE = [["Andar", 3.4], ["Avancar", 2.5], ["Bicuda", 2.5], ["Joinha", 2.7]];
const EXPRESSOES = {
  sorriso: window.versaoFight ? { mouthSmileLeft:.76, mouthSmileRight:.76, browDownLeft:.8, browDownRight:.8, eyeSquintLeft:.16, eyeSquintRight:.16 } : { mouthSmileLeft: 1, mouthSmileRight: 1 },
  boca: { jawOpen: 1 },
  surpresa: window.versaoFight ? { eyeWideLeft:.71, eyeWideRight:.71, browInnerUp:.94, browOuterUpLeft:.55, browOuterUpRight:.55, jawOpen:.77, mouthFrownLeft:.68, mouthFrownRight:.68 } : { browInnerUp: 1, browOuterUpLeft: 0.6, browOuterUpRight: 0.6, eyeWideLeft: 1, eyeWideRight: 1, jawOpen: 0.42, mouthFunnel: 0.35 },
  bravo: { browDownLeft: 1, browDownRight: 1, eyeSquintLeft: 0.6, eyeSquintRight: 0.6, mouthClose: 1, mouthFrownLeft: 0.8, mouthFrownRight: 0.8 },
  o: { mouthFunnel: 1, jawOpen: 0.2 },
  piscar: { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
};

let desenho;
try {
  desenho = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch {
  window.modelo.catch(() => {}).then(() => window.falhou("Este navegador não abriu o 3D. Ative a aceleração gráfica e recarregue a página."));
}
if (desenho) iniciar();

function iniciar() {
  const tela = desenho.domElement;
  let modo = "pele", corteLab = 2.1, sorrisoAbertura = 0, meta = null, aceno = 0, acenoEm = 0, susto = 0, raioPronto = false, media = 16, nitidez = Math.min(devicePixelRatio, 2);
  desenho.setPixelRatio(nitidez);
  desenho.setClearColor(0, 0);
  desenho.shadowMap.enabled = true;
  desenho.shadowMap.type = THREE.PCFSoftShadowMap;

  const cena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(desenho);
  const reflexo = pm.fromScene(new RoomEnvironment(), 0.04).texture; // só para óculos, olhos, dentes e metal
  // A pintura já desconta esta luz: de frente, de lado e de costas a cor é a da ficha.
  // Por isso a luz acompanha a câmera, como no desenho.
  const luzes = new THREE.Group();
  const luz = new THREE.DirectionalLight(0xffffff, 0.33 * Math.PI);
  luz.position.set(-1.65, 4.21, 4.4);
  luz.castShadow = true;
  luz.shadow.mapSize.set(2048, 2048);
  luz.shadow.radius = 10;
  luz.shadow.intensity = 0.45;
  luz.shadow.normalBias = 0.035;
  luz.shadow.bias = -0.0004;
  Object.assign(luz.shadow.camera, { left: -1.3, right: 1.3, top: 2, bottom: -0.4, near: 1, far: 9 });
  luz.target.position.set(0, 0.8, 0);
  luzes.add(luz, luz.target);
  cena.add(luzes, new THREE.AmbientLight(0xffffff, 0.74 * Math.PI));

  // Raio X: a pele existe abaixo do corte, o fantasma acima dele.
  // O recorte é feito nos próprios efeitos: os planos de corte do three.js obrigam a compilar tudo duas vezes.
  const comum = { uCorte: { value: 3 }, uFaixa: { value: 0 }, uContorno: { value: 1 } };

  const fantasma = new THREE.ShaderMaterial({
    uniforms: comum,
    transparent: true,
    depthWrite: false,
    // brilho somado sobre um véu escuro, já com alfa multiplicado
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vN = normalize(transformedNormal); vV = -mvPosition.xyz; vY = (modelMatrix * vec4(transformed,1.)).y;
      }`,
    fragmentShader: `
      uniform float uCorte, uFaixa; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){
        if (vY < uCorte) discard;
        float f = 1. - abs(dot(normalize(vN), normalize(vV)));
        float a = .3;
        vec3 c = vec3(.004,.03,.15)*a + mix(vec3(.1,.35,1.), vec3(.62,.9,1.), f) * (.05 + .95*pow(f,2.2));
        c += vec3(.5,.9,1.) * uFaixa * exp(-abs(vY-uCorte)*55.);
        gl_FragColor = vec4(c, a);
      }`,
  });

  const desloca = { value: 0 };
  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uZ: desloca },
      vertexShader: "varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `
        varying vec2 v; uniform float uZ;
        void main(){
          vec2 g = (v + vec2(0., uZ)) / .42, w = fwidth(g);
          vec2 l = 1. - smoothstep(vec2(0.), w*1.4, abs(fract(g-.5)-.5));
          float d = length(v), some = smoothstep(3.6, .2, d);
          float linha = max(l.x, l.y) * some * .34 * clamp(1.4 - max(w.x,w.y)*2.2, 0., 1.);
          float poca = exp(-d*d*2.2) * .42;
          float a = max(linha, poca);
          gl_FragColor = vec4(mix(vec3(.38,.6,1.), vec3(.62,.8,1.), linha/(a+.001)), a);
          #include <colorspace_fragment>
        }`,
    }),
  );
  chao.position.y = -0.002;
  const redonda = sombraRedonda();
  cena.add(chao, sombra(), redonda);

  const camera = new THREE.PerspectiveCamera(ABERTURA, 1, 4, 140),
    cameraLab = new THREE.PerspectiveCamera(ABERTURA, 1, 4, 140),
    orbita = new OrbitControls(cameraLab, tela);
  Object.assign(orbita, { enableDamping: true, enablePan: true, enableZoom: true, minDistance: 3 * LENTE, maxDistance: 22 * LENTE, maxPolarAngle: Math.PI - .02, enabled: false });
  tela.style.touchAction = "pan-y";

  let personagem, pegada, apoio;
  let mixer, atual, lugar, corpo, quadril, maoEsquerda, laptop, mixerLaptop, acoesLaptop = {}, cabeca, pescoco, olhos = [], ossos;
  const acoes = {}, materiais = [], fantasmas = [], morfos = [], peso = {}, alvo = {};
  const mouse = { x: 0, y: 0, vivo: false }, olhar = { x: 0, y: 0 };
  const cam = { v: null };

  // De frente, de lado e de costas o boneco mostra o próprio desenho; entre elas vale a pintura costurada.
  // Tudo é projetado no repouso, então acompanha a pele quando ele se mexe.
  const VISTA = { pele_cabeca: "head", cabelo: "hair", pele_orelha: "orelha", olho: "rosto", dentes: "rosto", lingua: "rosto", palpebra: "", fios: "", camisa: "shirt", gola: "collar", calca: "pants", pele_bracos: "arm", tenis: "upper", sola: "sole" };
  const uVista = { value: new THREE.Vector3() }, uCorpo = { value: new THREE.Vector3() }, uOlho = { value: 0 }, uBoca = { value: 0 }, uPisca = { value: 0 }, desenhos = {}, cartoes = [], repousoInverso = new THREE.Matrix4();
  const repousoCabeca = new THREE.Quaternion(), repousoQuadril = new THREE.Quaternion(), giro = new THREE.Quaternion(), dir = new THREE.Vector3();
  // olho fechado: a pálpebra de cima estica muito, então ganha um tom próprio, liso, com um vinco leve
  const PALPEBRA = `
          { float r = 944. - vP.y*500., x = abs(vP.x*500. - .6) - 39.;
            float m = uPisca * step(.12, vP.z) * (1. - smoothstep(.7, 1.05, length(vec2((x+1.)/30., (r - 222.)/9.5)))) * (1. - smoothstep(230., 233.5, r));
            vec3 c = mix(vec3(.66,.285,.15), vec3(.89,.41,.245), smoothstep(212., 226., r));
            c *= 1. - .16*exp(-pow((r - 216. - x*x*.006)/1.1, 2.));
            diffuseColor.rgb = mix(diffuseColor.rgb, c, m); }`;
  function desenhoDe(n) {
    return (desenhos[n] ||= { tem: { value: 0 }, mapa: { value: null } });
  }
  async function carregarVistas() {
    const L = new THREE.TextureLoader();
    await Promise.all(["head", "hair", "orelha", "orelha_D", "rosto", "shirt", "collar", "pants", "arm", "upper", "sole"].map(async (n) => {
      const t = await L.loadAsync(`modelo/v_${n}.webp?v=0612`);
      if (Math.min(screen.width, screen.height) < 700 && t.image.width > 1024) {
        // no celular, metade da medida: a tela não mostra mais que isso
        const c = document.createElement("canvas");
        c.width = t.image.width / 2;
        c.height = t.image.height / 2;
        c.getContext("2d").drawImage(t.image, 0, 0, c.width, c.height);
        t.image = c;
      }
      Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, flipY: false });
      desenho.initTexture(t);
      desenhoDe(n).mapa.value = t;
    }));
    for (const n in desenhos) desenhos[n].tem.value = 1;
    // fios da borda do cabelo: um cartão por vista, escondido dentro da cabeça; só aparece o que passa do contorno
    const t = await L.loadAsync(window.pastaModelo + "v_fios.webp?v=0612");
    t.colorSpace = THREE.SRGBColorSpace;
    const p = [0, 1, 2];
    for (const i of p) {
      const g = new THREE.PlaneGeometry(0.57, 0.57), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 3);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }));
      m.position.set(0, 1.479, i === 1 ? -0.015 : i ? -0.04 : -0.06);
      m.rotation.y = i === 1 ? Math.PI / 2 : i ? Math.PI : 0;
      if (i === 1) m.position.z = (765 - 772.5) * 0.002;
      if (i === 2) m.position.x = (1225 - 1225.5) * 0.002;
      cartoes.push(m);
      const suporte = new THREE.Group();
      suporte.applyMatrix4(repousoInverso);
      suporte.add(m);
      cabeca.add(suporte);
    }
  }
  const degrau = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
  function olhando(osso, repouso, c, u) {
    dir.setFromMatrixPosition(osso.matrixWorld).sub(c.position).negate().normalize();
    osso.getWorldQuaternion(giro);
    dir.applyQuaternion(giro.invert()).applyQuaternion(repouso);
    const plano = degrau(0.93, 0.985, Math.sqrt(1 - dir.y * dir.y)), h = Math.hypot(dir.x, dir.z) || 1, x = dir.x / h, z = dir.z / h;
    u.value.set(degrau(0.93, 0.992, z), degrau(0.93, 0.992, Math.abs(x)), degrau(0.93, 0.992, -z)).multiplyScalar(plano);
  }
  function vistas(c) {
    if (!cabeca) return;
    olhando(cabeca, repousoCabeca, c, uVista);
    olhando(quadril, repousoQuadril, c, uCorpo);
    cartoes.forEach((m, i) => ((m.material.opacity = degrau(0.75, 1, uVista.value.getComponent(i))), (m.visible = m.material.opacity > 0.01 && comum.uCorte.value > 2)));
    let o = 0, b = 0, p = 0;
    for (const m of morfos)
      if (m.name === "cabeca" || m.parent?.name === "cabeca")
        for (const n in m.morphTargetDictionary) {
          const v = Math.abs(m.morphTargetInfluences[m.morphTargetDictionary[n]]);
          if (/^eyeBlink/.test(n)) p = Math.max(p, v);
          if (/^eye|browDown/.test(n)) o = Math.max(o, v);
          else if (/^(jaw|mouth)/.test(n)) b = Math.max(b, v);
        }
    uPisca.value = degrau(0.25, 0.8, p);
    uOlho.value = degrau(0.02, 0.22, o);
    uBoca.value = degrau(0.02, 0.2, b);
  }

  function sombra() {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    const px = 512 / 1.15, pz = 512 / 0.95;
    const sola = [[63,672],[72,663],[92,660],[113,666],[121,680],[120,700],[113,725],[103,750],[92,780],[80,805],[62,816],[44,814],[33,800],[32,780],[38,755],[45,730],[54,700]];
    for (const [borrao, a] of [[26, 0.6], [6, 0.9]]) {
      g.filter = `blur(${borrao}px)`;
      g.fillStyle = `rgba(58,40,32,${a})`;
      for (const s of [-1, 1]) {
        g.beginPath();
        sola.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](256 + s * x * 0.002 * px, 256 + ((765 - y) * 0.002 - 0.03) * pz));
        g.closePath();
        g.fill();
      }
    }
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.95),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.0065, 0.03);
    m.name = "sombra";
    return m;
  }

  // Na luta os pés saem do lugar: uma sombra só, embaixo do quadril, menor quanto mais alto ele estiver
  function sombraRedonda() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d"), d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 0.75], [0.45, 0.5], [1, 0]].forEach(([p, a]) => d.addColorStop(p, `rgba(58,40,32,${a})`));
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.005;
    return m;
  }

  // O laptop vem num arquivo separado, para ser filho da mão esquerda
  function pegarLaptop() {
    if (laptop) return;
    laptop = new THREE.Group();
    maoEsquerda.add(laptop);
    new GLTFLoader().loadAsync(window.pastaModelo + "laptop.glb?v=3").then((g) => {
      if (window.versaoFight) {
        notebookAnimado(THREE, g);
        apoio = contatos(personagem,g.scene.getObjectByName("laptop"));
        pegada = defesa43(THREE, personagem, g.scene.getObjectByName("laptop"));
      }
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.material.wireframe = modo === "malha";
        materiais.push(o.material);
      });
      laptop.add(g.scene);
      mixerLaptop = new THREE.AnimationMixer(g.scene);
      for (const c of g.animations) (acoesLaptop[c.name] = mixerLaptop.clipAction(c)).play();
    }).catch(() => {});
  }

  // A versão leve guarda as posições compactadas. Esta matriz devolve a medida original, em metros.
  function preparar(m, repouso) {
    if (window.versaoFight && /^dente/.test(m.name)) m.emissive.setRGB(.23,.21,.19);
    const lente = m.name === "oculos_lente";
    if (/metal|olho|dente|lingua|botao/.test(m.name)) Object.assign(m, { envMap: reflexo, envMapIntensity: m.name === "metal" ? 0.8 : /olho/.test(m.name) ? 0.1 : 0.3 });
    if (lente) Object.assign(m, { depthWrite: false, opacity: 0.07, roughness: 0.02, forceSinglePass: true });
    if (m.map) m.map.anisotropy = 8;
    if (m.normalMap) m.normalMap.anisotropy = 8;
    materiais.push(m);
    if (m.name === "cabelo") Object.assign(m, { transparent: true, alphaTest: 0.04, depthWrite: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3000 });
    const forca = lente ? 0 : /pele/.test(m.name) ? 0.24 : /cabelo|fios/.test(m.name) ? 0.2 : /oculos|metal/.test(m.name) ? 0.1 : /olho|dente|lingua|palpebra|botao/.test(m.name) ? 0 : /tenis/.test(m.name) ? 0.12 : 0.42;
    const anterior = m.onBeforeCompile;
    m.onBeforeCompile = (s, renderer) => {
      anterior.call(m, s, renderer);
      const tv = VISTA[m.name], dv = desenhoDe((tv || "rosto") + (tv === "orelha" ? m.userData.lado || "" : "")), doCorpo = /^(shirt|collar|pants|arm|upper|sole)$/.test(tv);
      Object.assign(s.uniforms, { uVista: doCorpo ? uCorpo : uVista, uOlho, uBoca, uPisca, uTem: dv.tem, uDesenho: dv.mapa }, comum, { uRepouso: { value: repouso }, uForca: { value: forca } });
      s.vertexShader = "varying vec3 vP; varying float vMundoY; uniform mat4 uRepouso;\n" + s.vertexShader
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = (uRepouso * vec4(position,1.)).xyz;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvMundoY = (modelMatrix*vec4(transformed,1.)).y;");
      s.fragmentShader = "varying vec3 vP; varying float vMundoY; uniform float uCorte, uFaixa, uContorno, uForca;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif (vMundoY > uCorte) discard;").replace(
        "#include <opaque_fragment>",
        `{ float f = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          outgoingLight += vec3(.16,.42,1.) * uContorno * uForca * smoothstep(.015,.12,diffuseColor.g+diffuseColor.b) * pow(f, 3.2) * smoothstep(-.35,.9, abs(normal.x) + normal.y*.6);
          outgoingLight += vec3(.4,.8,1.) * uFaixa * step(.001, uForca) * exp(-abs(vMundoY-uCorte)*70.); }
        #include <opaque_fragment>`,
      );
      if (window.versaoFight || tv === undefined) return;
      s.fragmentShader = "uniform vec3 uVista; uniform float uOlho, uBoca, uPisca, uTem; uniform sampler2D uDesenho;\n" + s.fragmentShader;
      if (tv === "rosto") {
        // olhos e dentes: o recorte da ficha entra já iluminado, pela posição no repouso
        const fica = m.name === "olho" ? "uOlho" : "uBoca";
        s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `{ vec2 r = vec2(0., (944. - vP.y*500. - 195.)/145.);
          vec2 f = vec2((305.5 + vP.x*500. - 235.)/145., r.y), l = vec2((765. - vP.z*500. - 615.)/145., r.y);
          float w = uTem*(1.-${fica});
          outgoingLight = mix(outgoingLight, texture2D(uDesenho, clamp(f,.004,.996)*vec2(.5,1.)).rgb, w*uVista.x);
          outgoingLight = mix(outgoingLight, texture2D(uDesenho, clamp(l,.004,.996)*vec2(.5,1.)+vec2(.5,0.)).rgb, w*uVista.y); }
        #include <opaque_fragment>`);
      } else if (tv === "") {
        // o cílio já está no desenho
        s.fragmentShader = s.fragmentShader.replace("void main() {", `void main() {\nif (uTem*${m.name === "fios" ? "max(uVista.z,max(uVista.x,uVista.y))" : "(1.-uOlho)*max(uVista.x,uVista.y)"} > .5) discard;`);
      } else {
        // a pintura de cada vista já traz a luz do desenho: entra no fim, no lugar da cor iluminada
        const olho = tv === "head" ? "(1.-(vP.y > 1.36 ? uOlho : uBoca)*(1.-c.a)/.7)" : "1.";
        // no cabelo a transparência das duas pinturas entra na conta, para a borda não manchar a testa no meio do giro
        const SOMA = tv === "hair" ? "pintado += vec4(c.rgb*c.a*k, k); opaco += c.a*k;" : "pintado += vec4(c.rgb*k, k);";
        s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
          float base = diffuseColor.a, opaco = 0.;
          vec4 pintado = vec4(0.);
          if (uTem > .5) { vec2 q = vMapUv*.5; vec4 c; float k;
            c = texture2D(uDesenho, q); k = uVista.x*${olho}; ${SOMA} 
            c = texture2D(uDesenho, q+vec2(.5,0.)); k = uVista.y*${olho}; ${SOMA} 
            c = texture2D(uDesenho, q+vec2(0.,.5)); k = uVista.z*${olho}; ${SOMA}  }${tv === "head" ? PALPEBRA : tv === "hair" ? "opaco += base*(1.-pintado.a); diffuseColor.a = opaco;" : ""}`)
          .replace("#include <opaque_fragment>", `outgoingLight = ${tv === "hair" ? "(outgoingLight*base*(1.-pintado.a) + pintado.rgb)/max(opaco, .001)" : "outgoingLight*(1.-pintado.a) + pintado.rgb"};
        #include <opaque_fragment>`);
      }
    };
    m.customProgramCacheKey = () => "fernand" + (VISTA[m.name] ?? "-") + (m.name === "fios" ? "f" : "") + (/olho/.test(m.name) ? "o" : "");
  }

  // Esqueleto em octaedros, com uma esfera em cada junta.
  function montarOssos(raiz) {
    const lista = [], topo = new THREE.Object3D(); // topo da cabeça, só para desenhar o osso
    raiz.traverse((o) => {
      if (!o.isBone) return;
      lista.push([o, null]);
      o.children.filter((c) => c.isBone && !/Eye$/.test(c.name)).forEach((f) => lista.push([o, f]));
      if (/Head$/.test(o.name)) lista.push([o, topo]);
    });
    const geo = new THREE.OctahedronGeometry(1, 0);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setXYZ(i, p.getX(i), y > 0.5 ? 1 : y < -0.5 ? 0 : 0.16, p.getZ(i));
    }
    const mat = (cor, opacity) => {
      const m = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity, depthTest: false, depthWrite: false });
      m.onBeforeCompile = (s) => {
        s.uniforms.uCorte = comum.uCorte;
        s.vertexShader = "varying float vMundoY;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvMundoY = (modelMatrix*instanceMatrix*vec4(transformed,1.)).y;");
        s.fragmentShader = "varying float vMundoY; uniform float uCorte;\n" + s.fragmentShader.replace("void main() {", "void main() {\nif (vMundoY < uCorte) discard;");
      };
      return m;
    };
    const nOssos = lista.filter((l) => l[1]).length, nJuntas = lista.length - nOssos;
    const hastes = new THREE.InstancedMesh(geo, mat(0x9fe9ff, 0.5), nOssos),
      fios = new THREE.InstancedMesh(geo, Object.assign(mat(0xffffff, 0.75), { wireframe: true }), nOssos),
      juntas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat(0xffffff, 1), nJuntas);
    const grupo = new THREE.Group();
    [hastes, fios, juntas].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 20 + i; grupo.add(m); });
    const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), cima = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), e = new THREE.Vector3();
    grupo.atualizar = () => {
      let i = 0, j = 0;
      for (const [o, f] of lista) {
        a.setFromMatrixPosition(o.matrixWorld);
        if (!f) {
          const mao = /Hand.+\d|Eye/.test(o.name) ? 0.0065 : 0.014;
          juntas.setMatrixAt(j++, M.compose(a, q.identity(), e.setScalar(mao)));
          continue;
        }
        if (f === topo) b.set(0, 0.42, 0).transformDirection(o.matrixWorld).multiplyScalar(0.42);
        else b.setFromMatrixPosition(f.matrixWorld).sub(a);
        const l = b.length(), r = Math.min(0.034, l * 0.13);
        q.setFromUnitVectors(cima, b.divideScalar(l || 1));
        M.compose(a, q, e.set(r, l, r));
        hastes.setMatrixAt(i, M);
        fios.setMatrixAt(i++, M);
      }
      [hastes, fios, juntas].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    };
    return grupo;
  }

  // O raio X é preparado em segundo plano, com o boneco já em cena.
  async function prepararRaioX(malhas, raiz) {
    for (const o of malhas) {
      if (o.material.name === "oculos_lente") continue;
      const f = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, fantasma) : new THREE.Mesh(o.geometry, fantasma);
      if (o.isSkinnedMesh) f.bind(o.skeleton, o.bindMatrix);
      if (o.morphTargetInfluences) {
        f.morphTargetInfluences = o.morphTargetInfluences;
        f.morphTargetDictionary = o.morphTargetDictionary;
      }
      f.frustumCulled = false;
      f.renderOrder = 10;
      f.visible = false;
      o.add(f);
      fantasmas.push(f);
    }
    ossos = montarOssos(raiz);
    ossos.visible = false;
    cena.add(ossos);
    ossos.atualizar();
    await desenho.compileAsync(cena, camera).catch(() => {});
    raioPronto = true;
    if (lugar === arte) {
      // já deixa o laboratório com uma imagem, para quem rolar até lá
      mudar(lab);
      mudar(arte);
    }
  }

  function tocar(nome, vezes) {
    const a = acoes[nome];
    if (!a || a === atual) return;
    a.reset().setLoop(vezes ? THREE.LoopOnce : THREE.LoopRepeat, vezes || Infinity);
    a.clampWhenFinished = true;
    a.play();
    if (atual) atual.crossFadeTo(a, 0.4, false);
    atual = a;
  }

  function vista(nome, ja) {
    const [az, y, d, el] = window.versaoFight && nome === "rosto" ? [0, 1.34, 6.8, 3.7] : VISTAS[nome];
    const estreito = Math.max(1, (/^rosto/.test(nome) ? 0.86 : nome === "golpe" ? 0.8 : 0.55) / cameraLab.aspect);
    const p = ponto(az, y, d * estreito, el);
    meta = { alvo: new THREE.Vector3(0, y, 0), p };
    if (ja) {
      orbita.target.copy(meta.alvo);
      cameraLab.position.copy(p);
      meta = null;
    }
    const botao = nome.replace(/^rosto(?=.)/, "").toLowerCase();
    todos("[data-v]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === botao));
  }
  addEventListener("ver", (e) => {
    cam.lab = true;
    if (e.detail) vista(e.detail, true);
  });
  function ponto(az, y, d, el) {
    d *= LENTE;
    az *= Math.PI / 180;
    el *= Math.PI / 180;
    return new THREE.Vector3(Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
  }

  function medir() {
    if (!lugar) return;
    const w = lugar.clientWidth, h = lugar.clientHeight;
    if (!w || !h) return;
    const c = lugar === lab ? cameraLab : camera;
    c.aspect = w / h;
    if (lugar === lab) c.setViewOffset(w, h, 0, 22, w, h); // sobe um pouco, por causa dos botões
    c.updateProjectionMatrix();
    desenho.setSize(w, h, true);
    if (!window.parado) quadro(0);
  }
  function mudar(novo) {
    if (lugar === novo) return;
    if (corpo && lugar) deixarRetrato();
    lugar = novo;
    const noLab = novo === lab;
    orbita.enabled = noLab;
    novo.prepend(tela);
    tela.style.pointerEvents = noLab ? "auto" : "none";
    tela.style.touchAction = noLab ? "none" : "pan-y";
    if (corpo) tocar(noLab ? um(".movimentos [aria-pressed=true]").dataset.a : animacaoDoCapitulo());
    medir();
    if (noLab && !cam.lab) {
      cam.lab = true;
      vista("frente", true);
    }
    if (corpo) quadro(0);
    novo.querySelector(".retrato")?.remove();
  }
  // Há um só boneco vivo. Onde ele não está, fica a última imagem dele.
  function deixarRetrato() {
    quadro(0);
    const c = document.createElement("canvas");
    c.className = "retrato";
    c.width = tela.width;
    c.height = tela.height;
    c.getContext("2d").drawImage(tela, 0, 0);
    lugar.querySelector(".retrato")?.remove();
    tela.after(c);
  }
  let desfile = 0;
  function animacaoDoCapitulo() {
    if (estado.capitulo !== 3) return "Parado";
    if (calmo.matches) return "Andar";
    pegarLaptop();
    let t = desfile % DESFILE.reduce((s, d) => s + d[1], 0);
    return DESFILE.find((d) => (t -= d[1]) < 0)[0];
  }

  const visivel = new Map([[arte, 0], [lab, 0]]);
  const vigia = new IntersectionObserver((es) => {
    es.forEach((e) => visivel.set(e.target, e.isIntersecting ? e.intersectionRect.height : 0));
    if (visivel.get(lab) > visivel.get(arte)) mudar(lab);
    else if (visivel.get(arte)) mudar(arte);
  }, { threshold: [0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1] });

  const vetor = new THREE.Vector3(), qm = new THREE.Quaternion(), qp = new THREE.Quaternion(), eu = new THREE.Euler();
  function girar(osso, yaw, pitch) {
    osso.parent.getWorldQuaternion(qp);
    qm.setFromEuler(eu.set(pitch, yaw, 0, "YXZ"));
    osso.quaternion.premultiply(qp.clone().invert().multiply(qm).multiply(qp));
    osso.updateMatrixWorld(true);
  }

  function quadro(dt) {
    if (!lugar) return;
    susto -= dt;
    const noLab = lugar === lab, passo = noLab ? 0 : estado.passo;
    const k = (v) => (dt ? 1 - Math.exp(-dt * v) : 1);
    let corte = corteLab;

    if (!noLab) {
      const P = deitado.matches ? PLANOS.deitado : PLANOS.empe, i = Math.min(2, Math.floor(passo)), t = smoothstep(passo - i, 0.18, 0.82);
      const v = P[i].map((a, n) => lerp(a, P[i + 1][n], t));
      if (!cam.v || calmo.matches) cam.v = v;
      else cam.v = cam.v.map((a, n) => lerp(a, v[n], k(9)));
      const [az, y, d, el, dx] = cam.v, w = lugar.clientWidth, h = lugar.clientHeight;
      const cabe = Math.max(1, (y > 1.2 ? 0.8 : 0.5) / (w / h));
      camera.position.copy(ponto(az, y, d * cabe, el));
      camera.lookAt(0, y, 0);
      camera.setViewOffset(w, h, -dx * w, 0, w, h);
      corte = passo < 2.3 ? lerp(2.05, -0.06, smoothstep(passo, 1.6, 2.02)) : lerp(-0.06, 2.05, smoothstep(passo, 2.36, 2.8));
      if (aceno && estado.capitulo !== acenoEm) aceno = 0;
      desfile = estado.capitulo === 3 ? desfile + dt : 0;
      if (corpo && !aceno) tocar(animacaoDoCapitulo());
      sorrisoAbertura = lerp(sorrisoAbertura, Math.abs(passo - 1) < 0.45 ? 0.85 : 0, k(5));
    } else {
      sorrisoAbertura = 0;
      const destino = modo === "raiox" ? -0.06 : 2.05;
      corteLab = calmo.matches ? destino : corteLab + clamp(destino - corteLab, -dt * 2.2, dt * 2.2);
      corte = corteLab;
      if (meta) {
        orbita.target.lerp(meta.alvo, k(7));
        cameraLab.position.lerp(meta.p, k(7));
        if (cameraLab.position.distanceTo(meta.p) < 0.01) meta = null;
      }
      orbita.update();
    }

    if (corpo) {
      // devolve a pose do relógio antes de somar expressão e olhar
      for (const m of morfos) if (m.base) m.base.forEach((v, i) => (m.morphTargetInfluences[i] = v));
      for (const o of olhos.concat(cabeca, pescoco)) if (o.base) o.quaternion.copy(o.base);
      apoio?.restaurar();
      mixer.update(dt);
      const quer = {};
      for (const e in EXPRESSOES) {
        peso[e] = lerp(peso[e] || 0, (noLab ? alvo[e] : susto > 0 && e === "surpresa") ? 1 : 0, k(10));
        const v = e === "sorriso" ? Math.max(peso[e], sorrisoAbertura) : peso[e];
        for (const n in EXPRESSOES[e]) quer[n] = Math.max(quer[n] || 0, v * EXPRESSOES[e][n]);
      }
      quer.jawOpen = Math.max(quer.jawOpen, sorrisoAbertura * (window.versaoFight ? 0.05 : 0.42));
      for (const m of morfos) {
        m.base = m.morphTargetInfluences.slice();
        for (const n in quer) {
          const i = m.morphTargetDictionary[n];
          if (i !== undefined) m.morphTargetInfluences[i] = Math.min(1, m.base[i] + quer[n]);
        }
      }
      if (window.versaoFight) {
        const escolha = noLab ? Object.keys(alvo).find(e => alvo[e]) : susto > 0 ? "susto" : "";
        expressao43(morfos, atual?.getClip().name, escolha, atual?.time || 0);
      }
      corpo.updateMatrixWorld(true);
      for (const o of olhos.concat(cabeca, pescoco)) (o.base ||= new THREE.Quaternion()).copy(o.quaternion);
      const segue = !noLab && mouse.vivo && !calmo.matches && passo < 2.6;
      let mx = 0, my = 0;
      if (segue) {
        const r = lugar.getBoundingClientRect();
        vetor.setFromMatrixPosition(cabeca.matrixWorld).project(camera);
        mx = clamp((mouse.x - (r.left + ((vetor.x + 1) / 2) * r.width)) / (innerWidth * 0.42), -1.3, 1.3);
        my = clamp((mouse.y - (r.top + ((1 - vetor.y) / 2) * r.height)) / (innerHeight * 0.55), -1, 1);
      }
      olhar.x = lerp(olhar.x, mx, k(6));
      olhar.y = lerp(olhar.y, my, k(6));
      const az = noLab ? 0 : (cam.v[0] * Math.PI) / 180 * (segue ? 0.55 : 0);
      if (!noLab) {
        girar(pescoco, olhar.x * 0.14 + az * 0.25, olhar.y * 0.06);
        girar(cabeca, olhar.x * 0.24 + az * 0.5, olhar.y * 0.13);
        olhos.forEach((o) => girar(o, olhar.x * 0.17, olhar.y * 0.09));
      }
      if (!raioPronto) corte = 2.05;
      const aberto = corte < 2;
      fantasmas.forEach((f) => (f.visible = aberto));
      if (ossos) ossos.visible = aberto;
      if (aberto) ossos.atualizar();
      const andando = acoes.Andar?.isRunning() ? acoes.Andar.getEffectiveWeight() : 0;
      for (const n in CHAO) {
        const a = acoes[n], c = CHAO[n];
        if (a?.isRunning() && (c.length === undefined || (a.time > c[1] && a.time < c[2]))) desloca.value += dt * (c[0] ?? c) * a.getEffectiveWeight();
      }
      let lutando = 0;
      for (const n of LUTA) if (acoes[n]?.isRunning()) lutando = Math.max(lutando, acoes[n].getEffectiveWeight());
      if (laptop) {
        // na joinha as duas mãos estão livres
        laptop.visible = lutando > 0.35 && !aberto && !(acoes.Joinha?.getEffectiveWeight() > 0.5 && acoes.Joinha.isRunning());
        // o laptop tem as próprias animações, com os mesmos nomes e a mesma duração
        for (const n in acoesLaptop) {
          const a = acoes[n], b = acoesLaptop[n], ligada = !!a?.isRunning();
          b.enabled = ligada;
          if (ligada) b.setEffectiveWeight(a.getEffectiveWeight()), b.time = a.time;
        }
        mixerLaptop?.update(0);
        if(atual) apoio?.aplicar(atual.getClip().name,atual.time / atual.getClip().duration);
        pegada?.(laptop.visible && acoes.Defender?.isRunning() && acoes.Defender.getEffectiveWeight() > .72);
      }
      vetor.setFromMatrixPosition(quadril.matrixWorld);
      redonda.position.set(vetor.x, 0.005, vetor.z);
      redonda.scale.setScalar(clamp(1.25 - Math.max(0, vetor.y - 0.6) * 0.7, 0.5, 1.25));
      redonda.material.opacity = lutando * clamp(1.1 - Math.max(0, vetor.y - 0.6), 0.3, 1);
      corpo.parent.getObjectByName("sombra").material.opacity = (1 - 0.55 * andando) * (1 - lutando);
    }
    if (corte > 2.04) corte = 9; // sem raio X, nada é cortado, nem no alto do salto
    comum.uCorte.value = corte;
    comum.uFaixa.value = smoothstep(corte, -0.05, 0.1) * (1 - smoothstep(corte, 1.92, 2.04));
    const olho = noLab ? cameraLab : camera;
    luzes.rotation.y = Math.atan2(olho.position.x, olho.position.z);
    vistas(olho);
    desenho.render(cena, olho);
  }

  const relogio = new THREE.Clock();
  function volta() {
    requestAnimationFrame(volta);
    const real = relogio.getDelta(), dt = Math.min(real, 0.05);
    if (window.parado || document.hidden || !lugar || !visivel.get(lugar)) return;
    quadro(dt);
    // Em máquina lenta, abre mão de nitidez para manter o movimento.
    media += (clamp(real * 1000, 0, 200) - media) * 0.04;
    if (corpo && media > 48 && nitidez > 1) {
      nitidez = Math.max(1, nitidez - 0.5);
      media = 16;
      desenho.setPixelRatio(nitidez);
      medir();
    }
  }

  // Interação
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    Object.assign(mouse, { x: e.clientX, y: e.clientY, vivo: true });
    abre.classList.toggle("sobre", lugar === arte && sobreEle(e));
  });
  document.addEventListener("pointerleave", () => (mouse.vivo = false));
  const sobreEle = (e) => {
    if (!corpo || e.target.closest?.("a,button") || !e.target.closest?.(".abre")) return false;
    const r = arte.getBoundingClientRect(), dx = cam.v?.[4] || 0;
    return e.clientY < r.bottom - r.height * 0.1 && Math.abs(e.clientX - (r.left + r.width * (0.5 + dx))) < r.height * 0.24;
  };
  abre.addEventListener("click", (e) => {
    if (lugar !== arte || !sobreEle(e)) return;
    if (estado.capitulo === 1) susto = 1.1;
    else if (estado.capitulo < 3) acenar();
  });
  function acenar() {
    if (aceno || !acoes.Acenar) return;
    aceno = 1;
    acenoEm = estado.capitulo;
    tocar("Acenar", 1);
  }

  orbita.addEventListener("start", () => {
    meta = null;
    cam.automatica = false;
    todos("[data-v]").forEach((b) => b.setAttribute("aria-pressed", false));
  });
  const marcar = (grupo, b) => todos(`${grupo} button`).forEach((x) => x.setAttribute("aria-pressed", x === b));
  um("#mexa").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !corpo) return;
    const d = b.dataset;
    if (d.v) {
      cam.automatica = false;
      vista(d.v, calmo.matches);
    }
    if (d.z) {
      const v = cameraLab.position.clone().sub(orbita.target);
      v.setLength(clamp(v.length() * (d.z < 0 ? 0.76 : 1.32), 3.4 * LENTE, 22 * LENTE));
      meta = { alvo: orbita.target.clone(), p: v.add(orbita.target) };
    }
    if (d.a) {
      marcar(".movimentos", b);
      tocar(d.a);
      if (LUTA.has(d.a)) {
        pegarLaptop();
        // o ângulo acompanha o golpe, até a pessoa girar por conta própria
        const angulo = DE_LADO.test(d.a) ? "golpe" : "lado";
        if (!cam.lutaVista || cam.automatica) vista(angulo, calmo.matches);
        cam.automatica ??= true;
        cam.lutaVista = true;
        const alto = /Saltar/.test(d.a);
        if (alto || /Cair|Vencer/.test(d.a)) {
          // abre o quadro, no mesmo ângulo, para caber o salto
          const v = meta ? meta.p.clone().sub(meta.alvo) : cameraLab.position.clone().sub(orbita.target), a = new THREE.Vector3(0, alto ? 1.3 : 1.06, 0);
          v.setLength(clamp((alto ? 22 : 18.5) * LENTE * Math.max(1, 0.55 / cameraLab.aspect), v.length(), 22 * LENTE));
          meta = { alvo: a, p: v.add(a) };
        }
      }
    }
    if (d.e) {
      const ligar = !alvo[d.e];
      todos("#expressoes button").forEach((x) => {
        const ligada = ligar && x === b;
        alvo[x.dataset.e] = ligada;
        x.setAttribute("aria-pressed", ligada);
      });
      if (ligar && !cam.rostoVisto) {
        cam.rostoVisto = true;
        vista("rosto", calmo.matches);
      }
    }
    if (d.m) {
      marcar("#modos", b);
      modo = d.m;
      materiais.forEach((m) => (m.wireframe = modo === "malha"));
    }
    if (b.id === "foto") {
      // só o boneco: sem malha do chão e sem o contorno azul do palco
      chao.visible = false;
      comum.uContorno.value = 0;
      quadro(0);
      chao.visible = true;
      comum.uContorno.value = 1;
      tela.toBlob((arquivo) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(arquivo);
        a.download = window.versaoFight ? `fernandinho-fight-${REVISAO.toLowerCase()}.png` : "fernandinho-original.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      });
    }
  });

  // Carga: pagina.js baixa o arquivo e cuida do aguarde
  vigia.observe(arte);
  vigia.observe(lab);
  const medidor = new ResizeObserver(medir);
  medidor.observe(arte);
  medidor.observe(lab);
  volta();
  modelo(window.versaoFight)
    .then(async (g) => {
      personagem = g;
      if (window.versaoFight) g.scene.scale.setScalar(0.90);
      const malhas = [], vistos = new Set();
      g.scene.traverse((o) => {
        if (o.isMesh) malhas.push(o);
        if (/Head$/.test(o.name)) cabeca = o;
        if (/Neck$/.test(o.name)) pescoco = o;
        if (/Hips$/.test(o.name)) quadril = o;
        if (/LeftHand$/.test(o.name)) maoEsquerda = o;
        if (/(Left|Right)Eye$/.test(o.name)) olhos.push(o);
      });
      g.scene.updateMatrixWorld(true);
      cabeca.getWorldQuaternion(repousoCabeca);
      quadril.getWorldQuaternion(repousoQuadril);
      repousoInverso.copy(cabeca.matrixWorld).invert();
      for (const o of malhas) {
        if (/^(olho_E|orelha_D)$/.test(o.name) || /^(olho_E|orelha_D)$/.test(o.parent.name)) (o.material = o.material.clone()).userData.lado = "_D"; // cada lado tem o seu desenho
        const m = o.material, vidro = m.name === "oculos_lente";
        o.frustumCulled = false;
        o.castShadow = !/oculos|metal/.test(m.name);
        o.receiveShadow = !vidro;
        if (!vistos.has(m)) {
          const osso = o.skeleton?.bones.indexOf(cabeca) ?? -1;
          preparar(m, osso < 0 ? new THREE.Matrix4() : new THREE.Matrix4().multiplyMatrices(cabeca.matrixWorld, o.skeleton.boneInverses[osso]).multiply(o.bindMatrix));
          vistos.add(m);
        }
        if (o.morphTargetDictionary) morfos.push(o);
      }
      cena.add(g.scene);
      mixer = new THREE.AnimationMixer(g.scene);
      mixer.addEventListener("finished", () => {
        aceno = 0;
        if (lugar === arte) tocar(animacaoDoCapitulo());
      });
      for (const c of g.animations) acoes[c.name] = mixer.clipAction(c);
      corpo = g.scene;
      capa.classList.add("quase");
      await desenho.compileAsync(cena, camera).catch(() => {});
      tocar(lugar === lab ? "Parado" : animacaoDoCapitulo());
      quadro(0);
      await new Promise((r) => setTimeout(r, calmo.matches ? 0 : 350)); // deixa o preenchimento chegar ao topo
      espera.remove();
      tela.classList.add("pronto");
      capa.classList.add("fora");
      setTimeout(() => capa.remove(), 900);
      const vistasProntas = window.versaoFight ? Promise.resolve() : carregarVistas().catch(() => {}); // chega depois, sem segurar a abertura
      setTimeout(() => prepararRaioX(malhas, g.scene), 700);
      if (lugar === arte && estado.passo < 0.4 && !calmo.matches) setTimeout(acenar, 900);
      const raiox = (liga) => {
        if (!raioPronto) return;
        fantasmas.forEach((f) => (f.visible = liga));
        ossos.visible = liga;
        if (liga) ossos.atualizar();
        comum.uCorte.value = liga ? -1 : 3;
      };
      window.boneco = { vistaZero: () => (uVista.value.set(0, 0, 0), uCorpo.value.set(0, 0, 0)), vistas, vistasProntas, luzes, LENTE, ABERTURA, raiox, corpo, get raioPronto() { return raioPronto; }, THREE, cena, camera, cameraLab, desenho, mixer, acoes, quadro, tocar, vista, orbita, cam, estado, comum, chao, acenar };
    })
    .catch((e) => {
      console.error(e);
      window.falhou("O modelo não carregou. Verifique a conexão e recarregue a página.");
    });
}
