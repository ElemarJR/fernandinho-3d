import { apoio } from './apoios.js?v=r49';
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
      antebraco = 0;
    const juntas = [];
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.getComponent(i, k);
      if (!w) continue;
      const j = skinIndex.getComponent(i, k);
      juntas.push([j, w]);
      if (mesh.skeleton.bones[j].name.includes('Hand')) total += w;
      if (mesh.skeleton.bones[j].name.endsWith('ForeArm')) antebraco += w;
    }
    if (total + antebraco > 0.001) pontos.push({ i, juntas, total, antebraco });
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
  mancha(142, 100, 118, 81, 0.47);
  for (const [x, z] of [
    [62, 94],
    [119, 71],
    [166, 86],
    [211, 109],
    [34, 132],
  ])
    mancha(x, z, 31, 39, 0.64);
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
    mesa.visible = carga.visible = sombra.visible = false;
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
    const alvo = janela ? mesa : carga;
    alvo.visible = !transporte;
    sombra.visible = janela && w > 0.93;
    sombra.material.opacity = T.MathUtils.smoothstep(w, 0.93, 1);
    const k = T.MathUtils.smoothstep(w, 0.45, 0.95);
    alvo.scale.set(janela ? k * lado : k, k, janela ? k : k * lado);
    alvo.position.set(
      janela ? 0.024 + lado * (0.147 - 0.15 * k) : 0.105 * (1 - k) + 0.035 * k * (lado < 0 ? 1 : 0),
      (janela ? 0.14 : -0.034) * (1 - k),
      (janela ? 0.437 : lado * 0.281) * (1 - k),
    );
    const ss = mesh.skeleton.boneMatrices;
    for (const { i, juntas, total, antebraco } of pontos) {
      if (transporte && total <= 0.001) continue;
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
      if (transporte) {
        // A espessura do tampo e a volta na borda são medidas no espaço do laptop.
        const curva = lado === 1 ? T.MathUtils.smoothstep(-a, 0.162, 0.202) : 0;
        if (lado < 0) v.x -= 0.017 * fator * T.MathUtils.smoothstep(a, 0.132, 0.174);
        const encosto = lado === 1 ? 0.073 : 0.056;
        const palma = Math.max(0.031, 0.049 + 0.013 * Math.tanh((b - encosto) / 0.028) + 0.2 * (b - encosto));
        v.y = T.MathUtils.lerp(b, palma - curva * 0.058, fator);
        v.x = T.MathUtils.lerp(v.x, Math.min(a, -0.185) + 0.006 * curva * curva, fator * curva);
        v.applyMatrix4(temp.copy(mundo).invert());
        atual.setXYZ(i, v.x, v.y, v.z);
        continue;
      }
      // O punho afunila na direção da palma já posicionada.
      const avancar = janela ? (0.31 - b) * 0.87 + 0.13 * (c - 0.36) : 0.323 - a;
      const uniao = k * T.MathUtils.smoothstep(avancar, 0.018, 0.137) * antebraco;

      const x = janela ? 0.024 + 0.153 * lado : a;
      const y = janela ? b : -0.043 - 0.423 * (a - 0.14);
      const z = janela ? 0.426 - 0.57 * (b - 0.183) : 0.271 * lado;
      if (janela) v.set(0.024 + 0.149 * lado, 0.172, 0.428);
      else v.set(0.119, -0.039, 0.277 * lado);
      v.set(
        T.MathUtils.lerp(T.MathUtils.lerp(a, x, uniao * 0.74), v.x, fator),
        T.MathUtils.lerp(T.MathUtils.lerp(b, y, uniao * 0.67), v.y, fator),
        T.MathUtils.lerp(T.MathUtils.lerp(c, z, uniao * 0.74), v.z, fator),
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
