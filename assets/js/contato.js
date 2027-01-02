// As correções de contato são relativas ao personagem, inclusive no laboratório.
import { apoioDaMao } from './palmas.js?v=r48';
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
  const mangas = [1, -1].map((s) => {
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
    const ombro = new T.Mesh(new T.SphereGeometry(1, 32, 24), mat);
    ombro.scale.set(0.141, 0.102, 0.114);
    ombro.position.set(-s * 0.061, -0.039, 0);
    m.add(ombro);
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
    if (p) o.position.lerp(o.parent.worldToLocal(raiz.localToWorld(p)), w);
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
    if (n === 'Parado') {
      const w = 1 - 0.35 * Math.sin(t * Math.PI) ** 2;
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
      mover('Hips', V(0, 0.397, -0.038), w);
      for (const [lado, s] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        const c = lado + 'UpLeg',
          j = lado + 'Leg',
          pe = lado + 'Foot',
          o = ossos.get(pe),
          r = rot(o);
        orientar(c, j, V(s > 0 ? 0.277 : -0.162, s > 0 ? 0.29 : 0.366, 0.175), w);
        orientar(j, pe, V(s > 0 ? 0.329 : -0.143, 0.092, s > 0 ? 0.125 : 0.044), w);
        colocar(
          o,
          null,
          Q()
            .setFromEuler(new T.Euler(s > 0 ? -0.05 : 0, s > 0 ? -0.96 : 0, 0))
            .multiply(r),
          w,
        );
      }
      mover('Spine2', V(0.02, 0.635, 0.188), w);
      girar('Head', -0.06, 0, 0, w);
      for (const [l, s] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        mover(l + 'ForeArm', V(0.199 * s, 0.389, 0.29), w);
        const mao = ossos.get(l + 'Hand');
        colocar(
          mao,
          V(0.023 + s * 0.132, 0.139, 0.425),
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
      colocar(base, V(0.024, 0.034, 0.576), Q().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2), w);
    } else if (defesa) {
      for (const [i, m] of mangas.entries()) {
        const lado = i ? 'Right' : 'Left';
        const a = pos(ossos.get(lado + 'Arm')),
          b = pos(ossos.get(lado + 'ForeArm'));
        m.visible = w > 0.1;
        m.position.copy(a).add(V(0, 0.063 * w, 0.051));
        m.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize());
        m.scale.setScalar(1.04 * suave(w, 0.1, 0.8));
        const centro = pos(ossos.get(lado + 'Shoulder')).lerp(pos(ossos.get(lado + 'Arm')), 0.65);
        centro.add(V(0, -0.039, 0.099));
        m.children[0].position.copy(centro.sub(m.position).applyQuaternion(m.quaternion.clone().invert()));
      }
      const pp = pos(ossos.get('Hips'));
      mover('Hips', pp.add(V(0, 0.103, 0)), w);
      mover('LeftLeg', V(0.051, 0.318, -0.136), w);
      mover('LeftFoot', V(-0.024, 0.096, -0.458), w);
      girar('LeftFoot', 0.41, 0, 0, w);
      mover('RightLeg', V(-0.104, 0.391, 0.266), w);
      mover('RightFoot', V(-0.077, 0.086, 0.291), w);
      girar('Head', -0.068, 0, 0, w);
      colocar(base, p.add(V(0, 0.074, -0.029)), q, w);
    } else {
      const quadril = ossos.get('Hips');
      mover('Hips', pos(quadril).add(V(0, 0.02, 0)), w);
      for (const l of ['Left', 'Right']) {
        const k = l + 'Foot',
          o = ossos.get(k),
          u = pos(o);
        u.y += l === 'Left' ? -0.003 : 0.003;
        u.z *= 0.72;
        const joelho = pos(ossos.get(l + 'Leg'));
        joelho.z *= 0.82;
        mover(l + 'Leg', joelho, w);
        mover(k, u, w);
      }
      girar('Head', -0.047, 0.032, 0, w);
      const ponto = pos(ossos.get('LeftHand')).add(V(0.01, 0.009, -0.008));
      mover('LeftForeArm', pos(ossos.get('LeftForeArm')).add(V(-0.027, 0.059, 0.008)), w);
      mover('LeftHand', ponto, w);
      colocar(
        base,
        p.add(V(0.008, 0.034, 0.024)),
        Q()
          .setFromAxisAngle(V(0, 1, 0), -0.31)
          .multiply(q),
        w,
      );
      base.scale.z *= 0.92;
      mover('RightHand', pos(ossos.get('RightHand')).add(V(0.089, 0.018, 0.024)), w);
    }
    assentar(w);
    if (!defesa) for (const a of palmas) a.moldar(janela, w);
  }
  return { restaurar, aplicar };
}
