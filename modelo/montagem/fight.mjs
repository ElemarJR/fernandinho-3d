import { reconstruir } from './retrato.mjs';
import { prune } from '@gltf-transform/functions';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const nome = 'fernandinho';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const pasta = 'modelo/fight';
function conferir() {
  for (const linha of readFileSync(pasta + '/original.sha256', 'utf8')
    .trim()
    .split('\n')) {
    const [hash, arquivo] = linha.split('  ');
    assert.equal(createHash('sha256').update(readFileSync(arquivo)).digest('hex'), hash, arquivo);
  }
}
async function gerar(tipo) {
  const arquivo = nome + '_' + tipo + '.glb';
  const doc = await io.read('modelo/' + arquivo),
    root = doc.getRoot();
  await reconstruir(doc, tipo);
  movimentos(doc);
  await doc.transform(prune({ keepLeaves: true, keepAttributes: true }));
  root.getDefaultScene().setExtras({ variante: 'fight' });
  await io.write(pasta + '/' + arquivo, doc);
}
conferir();
if (!process.argv.includes('--verificar')) {
  await gerar('jogo');
  if (process.argv.includes('--previa')) process.exit(0);
  await gerar('alta');
  execFileSync(
    process.execPath,
    ['modelo/montagem/leve.mjs', pasta + '/' + nome + '_jogo.glb', pasta + '/' + nome + '_leve.glb'],
    { stdio: 'inherit' },
  );
}
for (const tipo of ['jogo', 'alta']) {
  const file = nome + '_' + tipo + '.glb';
  const orig = (await io.read('modelo/' + file)).getRoot(),
    novo = (await io.read(pasta + '/' + file)).getRoot();
  assert.deepEqual(
    novo.listAnimations().map((a) => a.getName()),
    orig.listAnimations().map((a) => a.getName()),
  );
  assert.deepEqual(
    novo
      .listSkins()[0]
      .listJoints()
      .map((o) => o.getName()),
    orig
      .listSkins()[0]
      .listJoints()
      .map((o) => o.getName()),
  );
  for (const m of novo.listMeshes())
    assert.deepEqual(
      m.getExtras().targetNames,
      m.getName() === 'cabelo'
        ? ['arrepio']
        : orig
            .listMeshes()
            .find((o) => o.getName() === m.getName())
            .getExtras().targetNames,
    );
  // A extensão pode ser constante durante todo o clipe. Perdê-la separa as mãos do laptop.
  for (const nomeAcao of ['Defender', 'Carregar', 'Janelas']) {
    const acao = novo.listAnimations().find((a) => a.getName() === nomeAcao);
    const membros = ['LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm'];
    if (nomeAcao !== 'Janelas') membros.push('LeftLeg', 'LeftFoot');
    const posicoes = acao.listChannels().filter((c) => c.getTargetPath() === 'translation');
    for (const membro of membros) {
      const canal = posicoes.find((c) => c.getTargetNode().getName() === 'mixamorig:' + membro);
      assert.ok(canal, nomeAcao + ' / ' + membro);
      assert.ok(canal.getSampler().getOutput().getArray().every(Number.isFinite), membro);
    }
  }
  const face = novo.listMeshes().find((m) => m.getName() === 'cabeca');
  const p = face.listPrimitives()[0];
  assert.equal(p.listTargets().length, 26);
  for (const nomeMalha of ['cabeca', 'cabelo']) {
    const malha = novo.listMeshes().find((m) => m.getName() === nomeMalha);
    for (const parte of malha.listPrimitives()) {
      const n = parte.getAttribute('POSITION').getCount();
      const canais = ['POSITION', 'NORMAL', 'COLOR_0'];
      canais.push('TEXCOORD_0');
      assert.ok(parte.getMaterial().getBaseColorTexture(), nomeMalha);
      assert.ok(
        parte
          .getAttribute('TEXCOORD_0')
          .getArray()
          .every((k) => k >= 0 && k <= 1),
        nomeMalha,
      );
      if (nomeMalha === 'cabelo') {
        assert.equal(parte.listTargets().length, 1);
        assert.ok(
          parte
            .listTargets()[0]
            .getAttribute('POSITION')
            .getArray()
            .some((v) => Math.abs(v) > 0.1),
          'arrepio',
        );
      }
      for (const atributo of [
        ...canais.map((canal) => parte.getAttribute(canal)),
        ...parte.listTargets().map((alvo) => alvo.getAttribute('POSITION')),
      ]) {
        assert.equal(atributo.getCount(), n, nomeMalha);
        assert.ok(atributo.getArray().every(Number.isFinite), nomeMalha);
      }
    }
  }
  assert.deepEqual(
    p.listTargets().map((t) => t.getName()),
    face.getExtras().targetNames,
  );
  assert.equal(novo.getDefaultScene().getExtras().variante, 'fight');
  console.log(file, novo.listAnimations().length, 'animações');
}
conferir();
// Grava as poses capturadas na simulação, inclusive extensão dos braços e expressões.
function movimentos(doc) {
  const root = doc.getRoot();
  const dados = JSON.parse(readFileSync(pasta + '/montagem/luta.json', 'utf8'));
  const nodes = new Map(root.listNodes().map((n) => [n.getName(), n]));
  const criar = (tipo, vs) =>
    doc
      .createAccessor()
      .setBuffer(root.listBuffers()[0])
      .setType(tipo)
      .setArray(Float32Array.from(vs.flat()));
  for (const a of root.listAnimations()) {
    const mov = dados.movimentos[a.getName()];
    if (!mov) continue;
    for (const c of a.listChannels()) c.dispose();
    for (const s of a.listSamplers()) s.dispose();
    const tempo = criar(
      'SCALAR',
      Array.from({ length: mov.quadros }, (_, i) => i / dados.fps),
    );
    const zero = criar('SCALAR', [0]);
    function canal(node, path, tipo, vs) {
      assert.ok(node && (vs.length === 1 || vs.length === mov.quadros));
      const sampler = doc
        .createAnimationSampler()
        .setInput(vs.length === 1 ? zero : tempo)
        .setOutput(criar(tipo, vs));
      a.addSampler(sampler).addChannel(
        doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(sampler),
      );
    }
    for (const [osso, qs] of Object.entries(mov.ossos))
      canal(
        nodes.get(osso),
        'rotation',
        'VEC4',
        qs.map((q) => q.map((v) => v / Math.hypot(...q))),
      );
    canal(nodes.get('mixamorig:Hips'), 'translation', 'VEC3', mov.quadril);
    for (const [osso, ps] of Object.entries(mov.posicoes)) canal(nodes.get(osso), 'translation', 'VEC3', ps);
    for (const node of nodes.values()) {
      const keys = node.getMesh()?.getExtras().targetNames;
      if (keys?.length)
        canal(
          node,
          'weights',
          'SCALAR',
          Array.from({ length: mov.quadros }, (_, i) => keys.map((k) => mov.rosto[k]?.[i] ?? 0)),
        );
    }
  }
  for (const acc of root.listAccessors()) if (acc.listParents().length === 1) acc.dispose();
}
