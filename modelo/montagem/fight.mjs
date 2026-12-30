// A malha e cada destino de expressão passam pela mesma transformação em repouso.
// Não há escala no osso da cabeça durante a reprodução.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const nome = 'fernandinho';
const F = nome === 'fernandinho';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const pasta = 'modelo/fight';
function conferir() {
  for (const linha of readFileSync(pasta+'/original.sha256','utf8').trim().split('\n')) {
    const [hash, arquivo] = linha.split('  ');
    assert.equal(createHash('sha256').update(readFileSync(arquivo)).digest('hex'),hash,arquivo);
  }
}
function smooth(a,b,x) {
  const k = Math.min(1,Math.max(0,(x-a)/(b-a)));
  return k*k*(3-2*k);
}
function esculpir([x,y,z]) {
  const base = F ? 1.14 : 1.247;
  // Transição entre o pescoço e a mandíbula. O apoio na gola fica fixo.
  const t = Math.max(smooth(base-.012,base+.097,y),smooth(.095,.155,z)*smooth(base-.05,base,y));
  const lado = Math.abs(x);
  const gauss = (a,b) => Math.exp(-a*a-b*b);
  const face = smooth(.06,.17,z);
  let X,Y,Z;
  if (F) {
    const maca = face*gauss((lado-.115)/.075,(y-1.335)/.075);
    const sorriso = face*gauss((lado-.078)/.057,(y-1.266)/.045);
    const nariz = smooth(.243,.296,z)*gauss(x/.05,(y-1.344)/.046);
    X=x*(1.40+.10*maca+.08*sorriso);
    // Arco do sorriso e volume acima dos cantos da boca (quadros 216 e 315).
    const labio=face*gauss(x/.035,(y-1.264)/.030);
    Y=base+(y-base)*1.34+.006*sorriso+.008*labio+.005*maca;
    Z=z*1.18+.017*maca-.016*nariz;
  } else {
    const testa = smooth(1.48,1.62,y);
    const nariz = face*gauss(x/.049,(y-1.422)/.036);
    X=x*(1.37+.065*testa+.09*nariz);
    Y=base+(y-base)*1.40;
    Z=z*1.28-.012*smooth(.22,.26,z)+.01*testa;
  }
  return [x+t*(X-x),y+t*(Y-y),z+t*(Z-z)];
}

function olhos(root) {
  const skin = root.listSkins()[0], inv = skin.getInverseBindMatrices();
  assert.equal(skin.listJoints().length,54);
  for (const [i,o] of skin.listJoints().entries()) {
    if (!/Eye$/.test(o.getName())) continue;
    const local = new Vector3(...esculpir(o.getWorldTranslation())).applyMatrix4(
      new Matrix4().fromArray(o.getParentNode().getWorldMatrix()).invert());
    const delta = local.clone().sub(new Vector3(...o.getTranslation()));
    o.setTranslation(local.toArray());
    inv.setElement(i,new Matrix4().fromArray(o.getWorldMatrix()).invert().toArray());
    for (const anim of root.listAnimations()) for (const ch of anim.listChannels()) {
      if (ch.getTargetNode()!==o || ch.getTargetPath()!=='translation') continue;
      const s=ch.getSampler(), out=s.getOutput().clone();
      s.setOutput(out);
      for (let j=0;j<out.getCount();j++) out.setElement(j,new Vector3(...out.getElement(j,[])).add(delta).toArray());
    }
  }
}
async function gerar(tipo) {
  const arquivo=nome+'_'+tipo+'.glb';
  const doc=await io.read('modelo/'+arquivo), root=doc.getRoot();
  const vistos=new Set();
  for (const m of root.listMeshes()) {
    if (!/^(cabeca|cabelo|fios|orelha|olho|oculos|palpebra|cilios|dentes|gengiva|lingua)/.test(m.getName())) continue;
    for (const p of m.listPrimitives()) {
      const pos=p.getAttribute('POSITION');
      if (vistos.has(pos)) continue;
      vistos.add(pos);
      const alvos=p.listTargets().map(a=>a.getAttribute('POSITION')).filter(Boolean);
      for(let i=0;i<pos.getCount();i++) {
        const v=pos.getElement(i,[]), novo=esculpir(v);
        for(const alvo of alvos) {
          const d=alvo.getElement(i,[]);
          if (!d.some(Boolean)) continue;
          const w=esculpir(v.map((x,k)=>x+d[k]));
          alvo.setElement(i,w.map((x,k)=>x-novo[k]));
        }
        pos.setElement(i,novo);
      }
    }
  }
  olhos(root); movimentos(doc);
  root.getDefaultScene().setExtras({variante:'fight'});
  await io.write(pasta+'/'+arquivo,doc);
}
conferir();
if (!process.argv.includes('--verificar')) {
  await gerar('jogo');
  await gerar('alta');
  execFileSync(process.execPath,['modelo/montagem/leve.mjs',pasta+'/'+nome+'_jogo.glb',pasta+'/'+nome+'_leve.glb'],{stdio:'inherit'});
}
for (const tipo of ['jogo','alta']) {
  const file=nome+'_'+tipo+'.glb';
  const orig=(await io.read('modelo/'+file)).getRoot(), novo=(await io.read(pasta+'/'+file)).getRoot();
  assert.deepEqual(novo.listAnimations().map(a=>a.getName()),orig.listAnimations().map(a=>a.getName()));
  assert.deepEqual(novo.listSkins()[0].listJoints().map(o=>o.getName()),orig.listSkins()[0].listJoints().map(o=>o.getName()));
  for(const m of novo.listMeshes()) assert.deepEqual(m.getExtras().targetNames,orig.listMeshes().find(o=>o.getName()===m.getName()).getExtras().targetNames);
  console.log(file,novo.listAnimations().length,'animações');
}
conferir();
// Grava as poses capturadas na simulação, inclusive extensão dos braços e expressões.
function movimentos(doc) {
  const root=doc.getRoot();
  const dados=JSON.parse(readFileSync(pasta+'/montagem/luta.json','utf8'));
  const nodes=new Map(root.listNodes().map(n=>[n.getName(),n]));
  const criar=(tipo,vs)=>doc.createAccessor().setBuffer(root.listBuffers()[0]).setType(tipo).setArray(Float32Array.from(vs.flat()));
  for (const a of root.listAnimations()) {
    const mov=dados.movimentos[a.getName()];
    if (!mov) continue;
    for (const c of a.listChannels()) c.dispose();
    for (const s of a.listSamplers()) s.dispose();
    const tempo=criar('SCALAR',Array.from({length:mov.quadros},(_,i)=>i/dados.fps));
    const zero=criar('SCALAR',[0]);
    function canal(node,path,tipo,vs) {
      assert.ok(node && (vs.length===1 || vs.length===mov.quadros));
      const sampler=doc.createAnimationSampler().setInput(vs.length===1 ? zero : tempo).setOutput(criar(tipo,vs));
      a.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(sampler));
    }
    for (const [osso,qs] of Object.entries(mov.ossos))
      canal(nodes.get(osso),'rotation','VEC4',qs.map(q=>q.map(v=>v/Math.hypot(...q))));
    canal(nodes.get('mixamorig:Hips'),'translation','VEC3',mov.quadril);
    for (const [osso,ps] of Object.entries(mov.posicoes)) canal(nodes.get(osso),'translation','VEC3',ps);
    for (const node of nodes.values()) {
      const keys=node.getMesh()?.getExtras().targetNames;
      if(keys?.length) canal(node,'weights','SCALAR',Array.from({length:mov.quadros},(_,i)=>keys.map(k=>mov.rosto[k]?.[i] ?? 0)));
    }
  }
  for(const acc of root.listAccessors()) if(acc.listParents().length===1) acc.dispose();
}
