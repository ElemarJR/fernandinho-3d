import { apoio } from './apoios.js?v=r48';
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
    let total = 0;
    const juntas = [];
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.getComponent(i, k);
      if (!w) continue;
      const j = skinIndex.getComponent(i, k);
      juntas.push([j, w]);
      if (mesh.skeleton.bones[j].name.includes('Hand')) total += w;
    }
    if (total > 0.001) pontos.push({ i, juntas, total });
  }
  const mesa = apoio(false),
    carga = apoio(true);
  mesa.scale.x = carga.scale.z = lado;
  mesa.visible = carga.visible = false;
  mesa.position.x = 0.024;
  raiz.add(mesa);
  base.add(carga);
  const atual = inicial.clone().setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', atual);
  let alterou = false;
  function limpar() {
    mesa.visible = carga.visible = false;
    if (!alterou) return;
    atual.array.set(inicial.array);
    atual.needsUpdate = true;
    geo.attributes.normal.array.set(normais.array);
    geo.attributes.normal.needsUpdate = true;
    alterou = false;
  }
  function moldar(janela, w) {
    if (w <= 0.45) return;
    raiz.updateWorldMatrix(true, true);
    base.updateWorldMatrix(true, true);
    mesh.skeleton.update();
    const sistema = janela ? raiz : base;
    local.copy(sistema.matrixWorld).invert();
    const alvo = janela ? mesa : carga;
    alvo.visible = true;
    const k = T.MathUtils.smoothstep(w, 0.45, 0.95);
    alvo.scale.set(janela ? k * lado : k, k, janela ? k : k * lado);
    alvo.position.set(
      janela ? 0.024 + lado * (0.147 - 0.15 * k) : 0.105 * (1 - k) + 0.035 * k * (lado < 0 ? 1 : 0),
      (janela ? 0.14 : -0.034) * (1 - k),
      (janela ? 0.437 : lado * 0.281) * (1 - k),
    );
    const ss = mesh.skeleton.boneMatrices;
    for (const { i, juntas, total } of pontos) {
      mat.elements.fill(0);
      for (const [j, peso] of juntas) {
        for (let k = 0; k < 16; k++) mat.elements[k] += ss[16 * j + k] * peso;
      }
      mundo.multiplyMatrices(local, mat).multiply(mesh.bindMatrix);
      v.fromBufferAttribute(inicial, i).applyMatrix4(mundo);
      const a = v.x,
        b = v.y,
        c = v.z;
      // O Meshopt normaliza o espaço de cada malha. Os pesos do esqueleto
      // preservam o limite do punho mesmo quando o encaixe dos braços muda.
      const fator = k * T.MathUtils.smoothstep(total, 0.12, 0.83);
      if (janela) v.set(0.024 + 0.145 * lado, 0.152, 0.447);
      else v.set(0.13, -0.034, 0.278 * lado);
      v.set(
        T.MathUtils.lerp(a, v.x, fator),
        T.MathUtils.lerp(b, v.y, fator),
        T.MathUtils.lerp(c, v.z, fator),
      );
      v.applyMatrix4(temp.copy(mundo).invert());
      atual.setXYZ(i, v.x, v.y, v.z);
    }
    atual.needsUpdate = true;
    geo.computeVertexNormals();
    alterou = true;
  }
  return { limpar, moldar };
}
