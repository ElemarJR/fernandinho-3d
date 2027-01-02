// As correções de contato são relativas ao personagem, inclusive no laboratório.
import { apoioDaMao } from './palmas.js?v=r50c';
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z);
const Q = () => new T.Quaternion();
const suave = (v, a, b) => T.MathUtils.smoothstep(v, a, b);
export function contatos(g, base) {
  const raiz = g.scene,
    ossos = new Map(),
    salvo = new Map();
  raiz.traverse((o) => {
    if (o.isBone) ossos.set(o.name.replace(/^mixamorig:?/, ''), o);
  });
  const bind = new Map([...ossos].map(([n, o]) => [n, g.repouso.get(o)]));
  const pos = (o) => raiz.worldToLocal(o.getWorldPosition(V()));
  const rot = (o) => raiz.getWorldQuaternion(Q()).invert().multiply(o.getWorldQuaternion(Q()));
  const salvar = (o) => {
    if (!salvo.has(o)) salvo.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  };
  const palmas = [1, -1].map((s) => apoioDaMao(raiz, base, s));
  const mangas = [1, -1].map(() => {
    const perfil = [
      [0, -0.095],
      [0.066, -0.078],
      [0.097, -0.046],
      [0.109, 0.007],
      [0.107, 0.093],
      [0.098, 0.145],
      [0.103, 0.157],
      [0.101, 0.184],
      [0.096, 0.191],
      [0.087, 0.191],
      [0.073, 0.187],
      [0.067, 0.185],
      [0.049, 0.181],
      [0, 0.177],
    ];
    const geo = new T.LatheGeometry(
      perfil.map(([x, y]) => new T.Vector2(x, y)),
      48,
    );
    const mat = new T.MeshStandardMaterial({ color: 0x29283c, roughness: 0.95, side: T.DoubleSide });
    const m = new T.Mesh(geo, mat);
    m.visible = false;
    raiz.add(m);
    return m;
  });
  function restaurar() {
    for (const m of mangas) m.visible = false;
    for (const a of palmas) a.limpar();
    for (const [o, [p, q, s]] of salvo) {
      o.position.copy(p);
      o.quaternion.copy(q);
      o.scale.copy(s);
    }
    salvo.clear();
  }
  function colocar(o, p, q, w) {
    salvar(o);
    if (p) o.position.lerp(o.parent.worldToLocal(raiz.localToWorld(p.clone())), w);
    if (q) o.quaternion.slerp(rot(o.parent).invert().multiply(q), w);
  }
  function mover(n, p, w) {
    colocar(ossos.get(n), p, null, w);
  }
  function orientar(n, filho, destino, w) {
    const o = ossos.get(n),
      a = pos(o),
      u = pos(ossos.get(filho)).sub(a).normalize(),
      d = destino.clone().sub(a).normalize();
    colocar(o, null, Q().setFromUnitVectors(u, d).multiply(rot(o)), w);
    mover(filho, destino, w);
  }
  function girar(n, x, y, z, w) {
    const o = ossos.get(n);
    colocar(
      o,
      null,
      Q()
        .setFromEuler(new T.Euler(x, y, z))
        .multiply(rot(o)),
      w,
    );
  }
  const tela = base.getObjectByName('Vidro');
  if (tela) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d'),
      grad = ctx.createRadialGradient(256, 160, 6, 256, 160, 161);
    for (const [t, cor] of [
      [0, '#267486'],
      [0.33, '#16506a'],
      [1, '#1c2331'],
    ])
      grad.addColorStop(t, cor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 320);
    const mapa = new T.CanvasTexture(c);
    mapa.colorSpace = T.SRGBColorSpace;
    tela.geometry.computeBoundingBox();
    const box = tela.geometry.boundingBox,
      tam = box.getSize(V()),
      a = tela.geometry.attributes;
    for (let i = 0; i < a.position.count; i++)
      a.uv.setXY(i, (a.position.getZ(i) - box.min.z) / tam.z, (a.position.getY(i) - box.min.y) / tam.y);
    tela.material.map = mapa;
    tela.material.color.setScalar(1);
  }
  // Apoio do ponto mais baixo da sola já articulada.
  const solas = ['E', 'D'].map((s) => raiz.getObjectByName('sola_' + s));
  const v = V(),
    inv = new T.Matrix4();
  function assentar(w) {
    raiz.updateWorldMatrix(true, true);
    inv.copy(raiz.matrixWorld).invert();
    for (const [i, sola] of solas.entries()) {
      const n = (i ? 'Right' : 'Left') + 'Foot';
      let y = Infinity;
      const attr = sola.geometry.attributes.position;
      for (let j = 0; j < attr.count; j += 3) {
        sola.getVertexPosition(j, v).applyMatrix4(sola.matrixWorld).applyMatrix4(inv);
        y = Math.min(v.y, y);
      }
      mover(n, pos(ossos.get(n)).add(V(0, -y, 0)), w);
    }
  }
  function aplicar(n, t) {
    const transporte = n === 'Transporte';
    if (n === 'Parado' || transporte) {
      const w = transporte ? 1 : 1 - 0.35 * Math.sin(t * Math.PI) ** 2;
      for (const [k, o] of ossos) {
        if (!/Arm|Hand|Leg|Toe|Foot/.test(k)) continue;
        salvar(o);
        const [p, q] = bind.get(k);
        o.position.lerp(p, w);
        if (k === 'LeftArm' || k === 'RightArm') {
          const pai = rot(o.parent);
          const z = ((k === 'LeftArm' ? 1 : -1) * Math.PI) / 15;
          o.quaternion.slerp(
            pai
              .clone()
              .invert()
              .multiply(Q().setFromAxisAngle(V(0, 0, 1), z))
              .multiply(pai)
              .multiply(q),
            w,
          );
        } else o.quaternion.slerp(q, w);
      }
      if (transporte) {
        // X do computador aponta para a dobradiça, Z acompanha a largura.
        const l = V(0.78, 0.289, -0.55).normalize(),
          frente = V(0.54, 0, 0.84).projectOnPlane(l).normalize();
        const alto = frente.clone().cross(l).normalize();
        const m = new T.Matrix4().makeBasis(alto, frente, l);
        const tampa = base.getObjectByName('tampa');
        salvar(tampa);
        tampa.rotation.set(0, 0, Math.PI / 2);
        tampa.scale.setScalar(1);
        const alvo = V(0.194, 0.693, 0.161);
        for (const [nome, cotovelo, punho, direcao] of [
          ['Right', V(-0.178, 0.741, 0.236), V(-0.013, 0.844, 0.334), V(0.763, -0.566, -0.385)],
          ['Left', V(0.39, 0.862, 0.153), V(0.339, 0.657, 0.147), V(-0.42, -0.91, 0.109)],
        ]) {
          const mao = ossos.get(nome + 'Hand'),
            s = nome === 'Left' ? 1 : -1;
          const repouso = rot(mao);
          const vertical = direcao.clone().normalize().negate();
          const dorso = frente.clone().multiplyScalar(s).projectOnPlane(vertical).normalize();
          const lateral = dorso.clone().cross(vertical);
          const giro = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(dorso, vertical, lateral));
          orientar(nome + 'Arm', nome + 'ForeArm', cotovelo, 1);
          orientar(nome + 'ForeArm', nome + 'Hand', punho, 1);
          colocar(mao, punho, giro.multiply(repouso), 1);
        }
        colocar(base, alvo, Q().setFromRotationMatrix(m), 1);
        base.scale.setScalar(1.1);
        girar('Head', -0.029, -0.176, 0.026, 1);
        for (const [l, s] of [
          ['Left', 1],
          ['Right', -1],
        ]) {
          const pe = ossos.get(l + 'Foot'),
            q = rot(pe);
          orientar(l + 'UpLeg', l + 'Leg', pos(ossos.get(l + 'Leg')).add(V(-s * 0.045, 0, s * 0.036)), 1);
          orientar(l + 'Leg', l + 'Foot', V(s * 0.121, 0.096 + s * 0.009, s * 0.105), 1);
          colocar(
            pe,
            null,
            Q()
              .setFromAxisAngle(V(0, 1, 0), s * 0.13)
              .multiply(q),
            1,
          );
        }
        for (const a of palmas) a.moldar(false, 1, true);
        assentar(1);
      }
      return;
    }
    if (!['Janelas', 'Carregar', 'Defender'].includes(n)) return;
    const janela = n === 'Janelas',
      defesa = n === 'Defender';
    const w = janela
      ? suave(t, 0, 0.14) * (1 - suave(t, 0.4, 0.62))
      : defesa
        ? suave(t, 0, 0.19) * (1 - suave(t, 0.78, 0.99))
        : 1;
    if (!w) return;
    const p = pos(base),
      q = rot(base);
    if (janela) {
      mover('Hips', V(0, 0.35, -0.038), w);
      for (const [lado, s] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        const c = lado + 'UpLeg',
          j = lado + 'Leg',
          pe = lado + 'Foot',
          o = ossos.get(pe),
          r = rot(o);
        orientar(c, j, V(s > 0 ? 0.265 : -0.16, s > 0 ? 0.29 : 0.366, 0.175), w);
        orientar(j, pe, V(s > 0 ? 0.276 : -0.07, 0.092, s > 0 ? 0.034 : 0.069), w);
        colocar(
          o,
          null,
          Q()
            .setFromEuler(new T.Euler(s > 0 ? -0.05 : 0, s > 0 ? -0.96 : 0.29, 0))
            .multiply(r),
          w,
        );
      }
      mover('Spine2', V(0.02, 0.635, 0.188), w);
      girar('Spine2', 0, -0.077, -0.045, w);
      girar('Head', 0.005, -0.046, 0.09, w);
      for (const [l, s] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        mover(l + 'ForeArm', V(0.019 + 0.194 * s, 0.375, 0.262), w);
        const mao = ossos.get(l + 'Hand');
        colocar(
          mao,
          V(0.024 + s * 0.148, 0.149, 0.438),
          Q()
            .setFromEuler(new T.Euler(-0.14, -0.14 * s, -s * 0.34))
            .multiply(Q().setFromEuler(new T.Euler(-Math.PI / 2, (-s * Math.PI) / 2, Math.PI))),
          w,
        );
        for (const [k, o] of ossos) {
          if (!k.startsWith(l + 'Hand') || o === mao) continue;
          salvar(o);
          const q = bind.get(k)[1].clone();
          const grau = /Index1/.test(k) ? -0.18 : /Ring1/.test(k) ? 0.06 : /Pinky1/.test(k) ? 0.22 : 0;
          q.multiply(Q().setFromAxisAngle(V(1, 0, 0), s * grau));
          o.quaternion.slerp(q, w);
        }
      }
      colocar(base, V(0.024, 0.034, 0.604), Q().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2 + 0.039), w);
    } else if (defesa) {
      girar('Spine2', -0.075, 0, 0, w);
      const pp = pos(ossos.get('Hips'));
      mover('Hips', pp.add(V(0, 0.086, 0)), w);
      const apoio = ossos.get('LeftFoot'),
        anterior = rot(apoio);
      orientar('LeftUpLeg', 'LeftLeg', V(0.055, 0.321, -0.265), w);
      orientar('LeftLeg', 'LeftFoot', V(-0.024, 0.096, -0.524), w);
      colocar(apoio, null, anterior, w);
      girar('LeftFoot', -0.09, 0, 0, w);
      mover('RightLeg', V(-0.104, 0.382, 0.304), w);
      mover('RightFoot', V(-0.077, 0.086, 0.328), w);
      // Na volta ao repouso a tampa já abriu e os braços originais voltam a segurar a base.
      const volta = suave(Math.abs(base.getObjectByName('tampa').quaternion.z), 0.088, 0.706);
      const fechado = volta > 0.015;
      if (fechado)
        for (const [i, m] of mangas.entries()) {
          const lado = i ? 'Right' : 'Left';
          const local = pos(ossos.get(lado + 'Arm'));
          mover(lado + 'Arm', local.add(V(0, -0.053, 0.007)), w * volta);
          const a = pos(ossos.get(lado + 'Arm'));
          const eixo = i ? V(-0.084, 0.048, 0.27) : V(0.102, -0.042, 0.293);
          orientar(lado + 'Arm', lado + 'ForeArm', a.clone().addScaledVector(eixo, 0.63), w * volta);
          // Recolhe a manga de repouso por dentro da bainha durante a troca de braços.
          const fator = 1 - 0.34 * w * volta;
          ossos.get(lado + 'Arm').scale.multiplyScalar(fator);
          // Preserva a transformação global do antebraço e do notebook, filho da mão.
          const antebraco = ossos.get(lado + 'ForeArm');
          antebraco.scale.divideScalar(fator);
          antebraco.position.divideScalar(fator);
          m.visible = w > 0.1;
          const atual = pos(antebraco).sub(a).normalize();
          eixo
            .normalize()
            .lerp(atual, 1 - volta)
            .normalize();
          m.position.copy(a).addScaledVector(eixo, 0.042);
          m.quaternion.setFromUnitVectors(V(0, 1, 0), eixo.normalize());
          m.scale.setScalar(0.964 * suave(w, 0.1, 0.8) * suave(volta, 0, 0.045));
        }
      girar('Head', 0.075, 0, 0, w);
      if (fechado)
        colocar(
          base,
          p.add(V(0, -0.01 * volta, 0.007 * volta)),
          Q()
            .setFromAxisAngle(V(0, 1, 0), -0.1 * w * volta)
            .multiply(q),
          w,
        );
    } else {
      const quadril = ossos.get('Hips');
      mover('Hips', pos(quadril).add(V(0, 0.055, 0)), w);
      for (const l of ['Left', 'Right']) {
        const k = l + 'Foot',
          o = ossos.get(k),
          u = pos(o);
        u.y += l === 'Left' ? -0.003 : 0.005;
        u.z *= 0.884;
        const joelho = pos(ossos.get(l + 'Leg'));
        joelho.z *= 0.805;
        mover(l + 'Leg', joelho, w);
        mover(k, u, w);
      }
      girar('Spine', -0.22, 0, 0, w);
      girar('Spine2', -0.105, 0, 0, w);
      girar('Head', 0.178, 0.042, 0, w);
      colocar(
        base,
        p.add(V(0.008, 0.086, -0.023)),
        Q()
          .setFromAxisAngle(V(0, 1, 0), -0.132)
          .multiply(q),
        w,
      );
      base.scale.z *= 0.87;
      // O cotovelo segue a mão de apoio enquanto a base vira.
      const localBase = pos(base),
        orientacao = rot(base);
      // O computador é filho da mão esquerda. Os dois alvos precisam
      // ser medidos antes de resolver o braço que move essa mão.
      for (const [lado, s] of [
        ['Right', -1],
        ['Left', 1],
      ]) {
        const pulso = raiz.worldToLocal(base.localToWorld(V(0.109, -0.039, 0.28 * s)));
        const ombro = pos(ossos.get(lado + 'Arm'));
        const meio = ombro.lerp(pulso, 0.52).add(V(s * 0.016, -0.078, 0));
        orientar(lado + 'Arm', lado + 'ForeArm', meio, w);
        orientar(lado + 'ForeArm', lado + 'Hand', pulso, w);
      }
      colocar(base, localBase, orientacao, 1);
    }
    if (!defesa && w > 0.93)
      for (const [i, m] of mangas.entries()) {
        const l = i ? 'Right' : 'Left',
          a = pos(ossos.get(l + 'Arm')),
          eixo = pos(ossos.get(l + 'ForeArm'))
            .sub(a)
            .normalize();
        m.position.copy(a).addScaledVector(eixo, 0.018);
        m.quaternion.setFromUnitVectors(V(0, 1, 0), eixo);
        m.scale.setScalar((janela ? 0.842 : 0.966) * suave(w, 0.93, 0.99));
        m.visible = true;
      }
    assentar(w);
    if (!defesa) for (const a of palmas) a.moldar(janela, w);
  }
  return { restaurar, aplicar };
}
