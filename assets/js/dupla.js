import * as T from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { MeshoptDecoder } from './lib/meshopt_decoder.module.js';

const area=document.querySelector('#dupla');
const tela=area.querySelector('canvas'), aviso=area.querySelector('output');
const controle=id=>area.querySelector('#'+id);
const nome=area.dataset.nome, f=nome==='fernandinho';
const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
document.querySelector('#variante').textContent=window.versaoFight?'Fight':'Original';
for (const botao of document.querySelectorAll('#mexa [data-a]'))
  controle('gesto').add(new Option(botao.textContent,botao.dataset.a));
controle('gesto').value='Parado';
let visivel=false, rodando=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let tempo=0, angulo=0, dados, antes=0, pedido;
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);

async function carregar(fight) {
  const pasta=fight?'modelo/fight/':'modelo/';
  const [g,arma]=await Promise.all([
    fight===window.versaoFight ? window.modelo.then(b=>gltf.parseAsync(b.slice(0),'')) : gltf.loadAsync(pasta+nome+'_leve.glb'),
    gltf.loadAsync(pasta+(f?'laptop':'marcador')+'.glb')
  ]);
  const cena=new T.Scene(), luz=new T.DirectionalLight(0xfff0dc,fight&&f?1.87:1.55);
  luz.position.set(-2,4,4);
  const recorte=new T.DirectionalLight(0xa6cfff,2.1);
  recorte.position.set(2,3,-3);
  cena.add(g.scene,luz,recorte,new T.AmbientLight(0xffffff,fight&&f?2.11:2.28));
  const rostos=[];
  let mao;
  g.scene.traverse(o=>{
    if (o.isBone && (f?/LeftHand$/:/RightHand$/).test(o.name)) mao=o;
    if (o.morphTargetDictionary) rostos.push(o);
    if (!o.isMesh) return;
    o.frustumCulled=false;
    if(o.material.name==='oculos_lente') Object.assign(o.material,{depthWrite:false,transparent:true,opacity:.065});
    if(fight && /^dentes/.test(o.name)) o.material.emissive.setRGB(.23,.21,.19);
    if(o.material.name==='cabelo') Object.assign(o.material,{transparent:true,alphaTest:.04,side:T.DoubleSide});
  });
  mao.add(arma.scene);
  const corpo=new T.AnimationMixer(g.scene), acessorio=new T.AnimationMixer(arma.scene);
  let acao,objeto;
  function pose() {
    const n=controle('gesto').value;
    corpo.stopAllAction(); acessorio.stopAllAction();
    acao=corpo.clipAction(T.AnimationClip.findByName(g.animations,n)).reset().play();
    const clipe=T.AnimationClip.findByName(arma.animations,n);
    objeto=clipe && acessorio.clipAction(clipe).reset().play();
    arma.scene.visible=!['Acenar','Andar','Falar','Parado','Joinha'].includes(n);
  }
  pose();
  // A mesma fase de movimento nos dois lados, mesmo se a duração dos clipes mudar.
  const baseCabeca = new T.Quaternion();
  let inclinada=false;
  function quadro(t) {
    if(inclinada) cabeca.quaternion.copy(baseCabeca);
    inclinada=false;
    const fase=t%1;
    acao.time=fase*acao.getClip().duration; corpo.update(0);
    if(objeto){objeto.time=fase*objeto.getClip().duration; acessorio.update(0);}
    const expr=controle('humor').value;
    if(cabeca && fight && f && expr==='susto' && controle('gesto').value==='Parado'){
      baseCabeca.copy(cabeca.quaternion);
      cabeca.rotateX(-.135);
      inclinada=true;
    }
    for(const o of rostos) for(const [key,i] of Object.entries(o.morphTargetDictionary)) {
      if(expr==='sorriso'){
        const k=key.replace(/(Left|Right)$/,'');
        const sorriso = fight && f
          ? {mouthSmile:.83, mouthUpperUp:.21, mouthLowerDown:.08, jawOpen:0, browDown:.88, eyeSquint:.19}
          : {mouthSmile:1, mouthUpperUp:.62, jawOpen:.15, browDown:.7};
        if(fight && f || k in sorriso) o.morphTargetInfluences[i]=sorriso[k] ?? 0;
      }
      if(expr==='susto' && fight && f){
        const k=key.replace(/(Left|Right)$/,'');
        o.morphTargetInfluences[i]=({eyeWide:.83,browOuterUp:.02,browInnerUp:1.27,jawOpen:.805,mouthFrown:.58})[k]||0;
      } else if(expr==='susto' && /^(eyeWide|browOuterUp|browInnerUp|jawOpen)/.test(key)) o.morphTargetInfluences[i]=.8;
    }
  }
  const cabeca = g.scene.getObjectByName('mixamorigHead');
  function centro() {
    if (!cabeca) return new T.Vector3(0,fight?1.48:1.43,0);
    return cabeca.localToWorld(new T.Vector3(0, fight ? .31 : .225, 0));
  }
  return {cena,pose,quadro,centro, duracao:()=>acao.getClip().duration,altura:fight?(f?2.055:1.92):1.73};
}
let renderer;
function pedir() {
  if(visivel && dados && !pedido) pedido=requestAnimationFrame(pintar);
}
function pintar(agora) {
  pedido=0;
  if(!visivel) return;
  if(rodando && antes) tempo+=Math.min((agora-antes)/1000,.08)/dados[0].duracao();
  antes=agora;
  const w=Math.floor(tela.clientWidth/2),h=tela.clientHeight;
  if(!w || !h) return;
  const close=controle('detalhe').checked;
  if(tela.width!==Math.floor(2*w*renderer.getPixelRatio()) || tela.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(2*w,h,false);
  dados.forEach((d,i)=>{
    d.quadro(tempo);
    // Acompanha a cabeça durante saltos e agachamentos.
    const k=d.altura/2, centro=close ? d.centro() : new T.Vector3(0,k,0);
    const salta=/Saltar|SaltoLongo|Mergulho|Voadora/.test(controle('gesto').value);
    if(salta && !close) centro.y+=.44;
    const v=close ? Math.max(.55,.54*h/w) : Math.max(salta?1.78:1.16,.78*h/w);
    camera.top=v*k;camera.bottom=-camera.top;camera.right=camera.top*w/h;camera.left=-camera.right;
    camera.position.set(4*Math.sin(angulo),0,4*Math.cos(angulo)).add(centro);camera.lookAt(centro);camera.updateProjectionMatrix();
    renderer.setViewport(i*w,0,w,h);renderer.setScissor(i*w,0,w,h);renderer.render(d.cena,camera);
  });
  if(rodando) pedir();
}
function pausar() {controle('pausa').textContent=rodando?'Pausar':'Reproduzir';antes=0;pedir();}
controle('pausa').onclick=()=>{rodando=!rodando;pausar();};
controle('gesto').onchange=()=>{tempo=0;dados?.forEach(d=>d.pose());rodando=true;pausar();};
controle('humor').onchange=()=>{dados?.forEach(d=>d.pose());pedir();};
controle('detalhe').onchange=pedir;
controle('giro').oninput=e=>{angulo=+e.target.value*Math.PI/180;pedir();};
let inicio;
tela.onpointerdown=e=>{tela.setPointerCapture(e.pointerId);inicio=[e.clientX,angulo];};
tela.onpointermove=e=>{
  if(!tela.hasPointerCapture(e.pointerId)||!inicio) return;
  const a=inicio[1]+(e.clientX-inicio[0])*8/tela.clientWidth;
  angulo=Math.atan2(Math.sin(a),Math.cos(a));
  controle('giro').value=angulo*180/Math.PI;pedir();
};
new ResizeObserver(pedir).observe(tela);
new IntersectionObserver(async ([entrada])=>{
  visivel=entrada.isIntersecting;antes=0;
  if(!visivel) return;
  if(!renderer) try {
    renderer=new T.WebGLRenderer({canvas:tela,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)); renderer.setScissorTest(true);
    dados=await Promise.all([carregar(false),carregar(true)]);
    aviso.hidden=true; area.querySelector('fieldset').disabled=false;
    pausar();
  } catch(e) {console.error(e);aviso.textContent='Não foi possível abrir a comparação em 3D. As fichas estão disponíveis abaixo.';}
  pedir();
}).observe(tela);
