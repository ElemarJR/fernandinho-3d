import { apoio } from './apoios.js?v=r50c';
import * as T from 'three';
// A tampa é rígida. O contato é calculado nas coordenadas da tampa
// depois da animação dos ossos e volta ao espaço de repouso da pele.
export function apoioDaMao(raiz, base, lado) {
  const mesh = raiz.getObjectByName('braco_' + (lado > 0 ? 'E' : 'D')),
    geo = mesh.geometry;
  const { position, skinIndex, skinWeight } = geo.attributes;
  const v = new T.Vector3(),
    temp = new T.Matrix4(),
    mat = new T.Matrix4(),
    mundo = new T.Matrix4(),
    local = new T.Matrix4();
  const inicial = new T.Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  const normais = new T.Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(geo.attributes.normal, i);
    normais.setXYZ(i, v.x, v.y, v.z);
  }
  geo.setAttribute('normal', normais.clone());
  const pontos = [];
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    inicial.setXYZ(i, v.x, v.y, v.z);
    let total = 0,
      polegar = 0;
    const juntas = [];
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.getComponent(i, k);
      if (!w) continue;
      const j = skinIndex.getComponent(i, k);
      juntas.push([j, w]);
      if (mesh.skeleton.bones[j].name.includes('HandThumb')) polegar += w;
      if (mesh.skeleton.bones[j].name.includes('Hand')) total += w;
    }
    if (total > 0.001) pontos.push({ i, juntas, total, polegar });
  }
  // Sombra de contato sobre o metal no apoio de Janelas.
  const lona = document.createElement('canvas');
  lona.width = 256;
  lona.height = 192;
  const ctx = lona.getContext('2d');
  function mancha(x, z, rx, rz, alpha) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(rx, rz);
    const cor = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    cor.addColorStop(0, 'rgba(63,33,29,' + alpha + ')');
    cor.addColorStop(1, 'rgba(63,33,29,0)');
    ctx.fillStyle = cor;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  mancha(142, 100, 126, 87, 0.65);
  for (const [x, z] of [
    [62, 94],
    [119, 71],
    [166, 86],
    [211, 109],
    [34, 132],
  ])
    mancha(x, z, 34, 44, 0.78);
  const sombra = new T.Mesh(
    new T.PlaneGeometry(0.272, 0.216),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(lona),
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.scale.x = lado;
  sombra.position.set(0.024 + 0.128 * lado, 0.078, 0.569);
  sombra.visible = false;
  raiz.add(sombra);
  const mesa = apoio(false, lado),
    carga = apoio(true);
  const sufixo = lado > 0 ? 'E' : 'D';
  mesa.name = 'janelas' + sufixo;
  carga.name = 'carregar' + sufixo;
  mesa.scale.x = carga.scale.z = lado;
  mesa.visible = carga.visible = false;
  mesa.position.x = 0.024;
  raiz.add(mesa);
  base.add(carga);
  const ombro = mesh.skeleton.bones.find((o) => o.name.endsWith((lado > 0 ? 'Left' : 'Right') + 'Arm'));
  let substituido = false;
  const atual = inicial.clone().setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', atual);
  let alterou = false;
  function limpar() {
    mesa.visible = carga.visible = sombra.visible = false;
    if (substituido) {
      mesh.visible = true;
      mesh.userData.apoiado = false;
      substituido = false;
    }
    if (!alterou) return;
    atual.array.set(inicial.array);
    atual.needsUpdate = true;
    geo.attributes.normal.array.set(normais.array);
    geo.attributes.normal.needsUpdate = true;
    alterou = false;
  }
  function moldar(janela, w, transporte = false) {
    if (w <= 0.45) return;
    raiz.updateWorldMatrix(true, true);
    base.updateWorldMatrix(true, true);
    mesh.skeleton.update();
    const sistema = janela ? raiz : base;
    local.copy(sistema.matrixWorld).invert();
    const k = T.MathUtils.smoothstep(w, 0.45, 0.95);
    if (!transporte) {
      if (k < 0.995) return;
      const alvo = janela ? mesa : carga;
      alvo.visible = true;
      alvo.scale.set(janela ? lado : 1, 1, janela ? 1 : lado);
      alvo.position.set(janela ? 0.024 - 0.003 * lado : lado < 0 ? 0.035 : 0, 0, 0);
      sombra.visible = janela;
      sombra.material.opacity = T.MathUtils.smoothstep(w, 0.93, 1);
      alvo.encaixar(alvo.worldToLocal(ombro.getWorldPosition(new T.Vector3())));
      mesh.visible = false;
      mesh.userData.apoiado = true;
      substituido = true;
      return;
    }
    const ss = mesh.skeleton.boneMatrices;
    for (const { i, juntas, total, polegar } of pontos) {
      mat.elements.fill(0);
      for (const [j, peso] of juntas) {
        for (let k = 0; k < 16; k++) mat.elements[k] += ss[16 * j + k] * peso;
      }
      mundo.multiplyMatrices(local, mat).multiply(mesh.bindMatrix);
      v.fromBufferAttribute(inicial, i).applyMatrix4(mundo);
      const a = v.x,
        b = v.y;
      // O Meshopt normaliza o espaço de cada malha. Os pesos do esqueleto
      // preservam o limite do punho mesmo quando o encaixe dos braços muda.
      const fator = k * T.MathUtils.smoothstep(total, 0.12, 0.83);
      // A palma toca a face externa da tampa. Na mão inferior, percorre
      // um semicírculo ao redor do chassi e retorna por baixo da base.
      const altura = b + polegar * (lado > 0 ? 0.041 : 0.067);
      const palma = Math.max(
        0.0305,
        0.044 + 0.013 * Math.tanh((altura - 0.064) / 0.026) + 0.22 * (altura - 0.064),
      );
      if (lado > 0) {
        const t = T.MathUtils.clamp((-a - 0.156) / 0.075, 0, 1),
          raio = 0.032 + Math.min(0.021, Math.max(0, palma - 0.031)),
          ang = Math.PI * t,
          x = -0.156 - 0.019 * Math.sin(ang * 0.5) - raio * Math.sin(ang) + Math.max(0, -a - 0.226) * 0.75,
          y = 0.004 + raio * Math.cos(ang);
        const u = T.MathUtils.smoothstep(-a, 0.154, 0.173);
        v.x = T.MathUtils.lerp(a, x, u * fator);
        v.y = T.MathUtils.lerp(b, T.MathUtils.lerp(palma, y, u), fator);
      } else {
        v.x -= 0.021 * fator * T.MathUtils.smoothstep(a, 0.132, 0.174);
        v.y = T.MathUtils.lerp(b, palma, fator);
      }
      v.applyMatrix4(temp.copy(mundo).invert());
      atual.setXYZ(i, v.x, v.y, v.z);
    }
    atual.needsUpdate = true;
    geo.computeVertexNormals();
    alterou = true;
  }
  return { limpar, moldar };
}
