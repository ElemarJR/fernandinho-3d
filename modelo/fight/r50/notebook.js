import { apoio } from '../../../assets/js/apoios.js?v=r50c';
// Medidas da R43 em notebook.py. O rig usa X na direção da dobradiça e Z na largura.
export function notebook(T, base, tampa, tela, brilho) {
  const K = 0.52 / 0.779;
  const metal = new T.MeshStandardMaterial({ color: 0x9c9ba7, metalness: 0.22, roughness: 0.41 });
  metal.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight = mix(diffuseColor.rgb, outgoingLight, .42);
       #include <opaque_fragment>`,
    );
  };
  const grafite = new T.MeshStandardMaterial({ color: 0x343444, roughness: 0.54 });
  const junta = new T.MeshStandardMaterial({ color: 0x414253, roughness: 0.6 });
  if (!base || !tampa) throw Error('O acessório não tem os eixos de animação da R43');
  for (const o of [...base.children]) if (o !== tampa) base.remove(o);
  tampa.clear();
  tampa.position.set(0.244 * K, 0.014 * K, 0);
  function peca(nome, pai, geom, mat, x, y, z) {
    const m = new T.Mesh(geom, mat);
    m.name = nome;
    m.position.set(x * K, y * K, z * K);
    m.castShadow = true;
    pai.add(m);
    return m;
  }
  function placa(nome, pai, larg, prof, esp, mat, x, y, bisel = 0.0015) {
    const b = Math.min(esp * 0.36, bisel),
      w = larg / 2 - b,
      h = prof / 2 - b;
    const r = Math.min(w * 0.35, h * 0.4, larg > 0.32 ? 0.045 : 0.009) - b;
    const s = new T.Shape();
    s.moveTo(-w + r, -h);
    for (let i = 0; i < 4; i++)
      s.absarc(
        (i === 0 || i === 1 ? 1 : -1) * (w - r),
        (i < 2 ? (i === 0 ? -1 : 1) : i === 2 ? 1 : -1) * (h - r),
        r,
        ((i - 1) * Math.PI) / 2,
        (i * Math.PI) / 2,
        false,
      );
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth: esp - 2 * b,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 3,
      curveSegments: 4,
    });
    g.translate(0, 0, b - esp / 2);
    g.scale(K, K, K);
    g.rotateY(-Math.PI / 2);
    if (pai === base) g.rotateZ(-Math.PI / 2);
    return peca(nome, pai, g, mat, x, y, 0);
  }
  placa('Chassi', base, 0.779, 0.51, 0.036, metal, 0, -0.0155, 0.012);
  placa('Contorno', base, 0.773, 0.505, 0.007, junta, 0, 0.006);
  placa('Mesa', base, 0.767, 0.501, 0.006, metal, 0, 0.01);
  placa('Pad', base, 0.231, 0.128, 0.002, junta, -0.143, 0.013);
  placa('Área de toque', base, 0.213, 0.114, 0.002, metal, -0.143, 0.014);
  const teclas = new T.InstancedMesh(new T.BoxGeometry(0.035 * K, 0.016 * K, 0.04 * K), grafite, 60);
  let n = 0;
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 13; i++) {
      if (j === 0 && i >= 4 && i <= 8) continue;
      teclas.setMatrixAt(
        n++,
        new T.Matrix4().makeTranslation((j * 0.051 - 0.021) * K, 0.02 * K, (i - 6) * 0.052 * K),
      );
    }
  teclas.name = 'Teclado';
  base.add(teclas);
  placa('Espaço', base, 0.25, 0.039, 0.014, grafite, -0.021, 0.02);
  const portas = new T.InstancedMesh(new T.BoxGeometry(0.064 * K, 0.017 * K, 0.007 * K), grafite, 6);
  n = 0;
  for (const lado of [-1, 1])
    for (const x of [0.006, 0.093, 0.16])
      portas.setMatrixAt(n++, new T.Matrix4().makeTranslation(x * K, -0.012 * K, lado * 0.389 * K));
  portas.name = 'Portas';
  base.add(portas);
  placa('Tampa', tampa, 0.778, 0.51, 0.025, metal, 0.019, 0.244, 0.009);
  placa('Moldura', tampa, 0.76, 0.495, 0.006, junta, 0.003, 0.244);
  placa('Vidro', tampa, 0.725, 0.457, 0.004, new T.MeshBasicMaterial({ color: 0x383d49 }), -0.001, 0.244);
  if (!tela) {
    const luz = new T.MeshBasicMaterial({ color: 0x67f5ff });
    for (let i = 0; i < 9; i++) {
      const a = (2 * Math.PI * i) / 9;
      const m = peca(
        'Indicador',
        tampa,
        new T.CapsuleGeometry(0.009 * K, 0.026 * K, 3, 6),
        luz,
        -0.006,
        0.244 + 0.079 * Math.sin(a),
        0.079 * Math.cos(a),
      );
      m.rotation.x = Math.PI / 2 - a;
    }
  } else {
    tela.position.set(-0.004 * K, 0.244 * K, 0);
    tela.scale.set((0.725 * K) / 0.47, (0.457 * K) / 0.305, 1);
    brilho.position.set(0.033 * K, 0.244 * K, 0);
    tampa.add(tela, brilho);
  }
}

// Os clipes foram gravados com uma tampa que parava dois graus antes de fechar.
export function notebookAnimado(T, acessorio) {
  const { scene, animations } = acessorio;
  notebook(T, scene.getObjectByName('laptop'), scene.getObjectByName('tampa'));
  const q = new T.Quaternion(),
    fechado = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2);
  for (const clip of animations) {
    for (const curva of clip.tracks) {
      if (curva.name !== 'tampa.quaternion') continue;
      for (let i = 0; i < curva.values.length; i += 4) {
        q.fromArray(curva.values, i);
        if (q.angleTo(fechado) < 0.055) fechado.toArray(curva.values, i);
      }
    }
    if (clip.name === 'Carregar')
      clip.tracks.push(
        new T.VectorKeyframeTrack('tampa.scale', [0, clip.duration], [1, 1.105, 1, 1, 1.105, 1]),
      );
  }
}

// No quadro fechado de Defender cada mão prende uma borda diferente da tampa.
export function defesa43(T, gltf, base, dobradica) {
  const bracos = ['braco_E', 'braco_D'].map((n) => gltf.scene.getObjectByName(n));
  const juntas = ['Left', 'Right'].map((n) => gltf.scene.getObjectByName('mixamorig' + n + 'Arm'));
  const partida = !!dobradica;
  const tampa = dobradica ?? base.getObjectByName('tampa');
  const suporte = new T.Group();
  for (const filho of [...base.children]) suporte.add(filho);
  base.add(suporte);
  const maos = [-1, 1].map((lado) => {
    const mao = apoio('defesa', lado);
    mao.name = lado < 0 ? 'defesaE' : 'defesaD';
    mao.castShadow = true;
    mao.scale.x = lado;
    if (lado < 0) mao.position.z = -0.036;
    mao.visible = false;
    suporte.add(mao);
    return mao;
  });
  // Quando a tampa abre, a pegada acompanha a mão do esqueleto.
  // Cada seção mantém o raio e gira com a tangente ao osso. As duas
  // mãos chegam aos punhos animados antes da troca de superfície.
  const encaixes = maos.map((mao, i) => {
    const osso = (n) => gltf.scene.getObjectByName('mixamorig' + (i ? 'Right' : 'Left') + n);
    const cadeias = [
      ['Arm', 'ForeArm', 'Hand', 'HandMiddle1'],
      ...['Pinky', 'Ring', 'Middle', 'Index', 'Thumb'].map((d) => [1, 2, 3, 4].map((k) => 'Hand' + d + k)),
    ].map((ns) => ns.map(osso).filter(Boolean));
    const p = mao.geometry.attributes.position,
      original = p.array.slice();
    const ax = new T.Vector3(),
      giro = new T.Quaternion(),
      inv = new T.Matrix4();
    const anel = mao.userData.amostrasPorAnel;
    const curvas = mao.userData.partes.map(({ inicio, fim }) => {
      const n = (fim - inicio) / anel;
      const centros = Array.from({ length: n }, (_, a) => {
        const c = new T.Vector3();
        for (let j = 0; j < anel; j++) c.add(ax.fromBufferAttribute(p, inicio + a * anel + j));
        return c.multiplyScalar(1 / anel);
      });
      return { inicio, centros, destinos: centros.map((c) => c.clone()) };
    });
    const tangente = (lista, a, v) =>
      v.subVectors(lista[Math.min(a + 1, lista.length - 1)], lista[Math.max(0, a - 1)]).normalize();
    const da = new T.Vector3(),
      para = new T.Vector3();
    let anterior = 0;
    return (k) => {
      if (anterior !== 0) p.array.set(original);
      anterior = k;
      mao.encaixar(mao.worldToLocal(juntas[i].getWorldPosition(ax)), k === 0);
      if (k === 0) return;
      inv.copy(mao.matrixWorld).invert();
      for (const [parte, { inicio, centros, destinos }] of curvas.entries()) {
        const pontos = cadeias[parte].map((b) => b.getWorldPosition(new T.Vector3()).applyMatrix4(inv));
        if (pontos.length < 2) continue;
        if (parte && pontos.length === 3) pontos.push(pontos[2].clone().lerp(pontos[1], -0.93));
        const alvo = new T.CatmullRomCurve3(pontos);
        for (const [a, d] of destinos.entries()) {
          const t = a / (centros.length - 1),
            u = parte
              ? t
              : t < 0.26
                ? t / (3 * 0.26)
                : t < 0.5
                  ? (1 + (t - 0.26) / 0.24) / 3
                  : (2 + (t - 0.5) / 0.5) / 3;
          d.set(0, 0, 0);
          for (let j = 0; j < anel; j++) d.add(ax.fromBufferAttribute(p, inicio + a * anel + j));
          d.multiplyScalar(1 / anel).lerp(alvo.getPoint(u), k);
          const arco = Math.sin(Math.PI * k) * T.MathUtils.smoothstep(parte ? 1 : t, 0.23, 0.5);
          d.z += (i ? 1 : -1) * arco * 0.061;
          d.y -= arco * 0.042;
          // Com a tampa aberta a mão prende a borda lateral. A dobra
          // digital começa na palma mesmo quando os eixos do clipe giram.
          const apoio = T.MathUtils.smoothstep(k, 0.154, 0.76);
          const lado = i ? 1 : -1;
          const centro = i ? -0.022 : 0.012;
          const borda = (z) => lado * z + (i ? 0 : 0.036);
          if (parte) {
            const desloc = (parte - 2.5) * 0.033;
            const u = T.MathUtils.smoothstep(t, 0.05, 0.68);
            const polegar = parte === 5;
            const x = centro + (polegar ? 0.046 - 0.081 * t : desloc - 0.014 * t);
            const y = polegar ? -0.037 + 0.059 * u : -0.046 + 0.011 * t;
            const z = polegar
              ? 0.272 + 0.008 * Math.sin(t * Math.PI) - 0.041 * t * t
              : 0.253 - (0.077 + 0.029 * Math.sin(parte * 0.67)) * t;
            d.lerp(ax.set(x, y, borda(z)), apoio);
          } else {
            const peso = apoio * T.MathUtils.smoothstep(t, 0.273, 0.56);
            const u = T.MathUtils.smoothstep(t, 0.47, 1);
            d.lerp(ax.set(centro + 0.081 * (1 - u), -0.059 + 0.011 * u, borda(0.271 - 0.051 * u)), peso);
          }
        }
        // Gira a seção original para a tangente da trajetória intermediária.
        // A interpolação direta dos vértices achatava o antebraço.
        for (const [a, d] of destinos.entries()) {
          giro.setFromUnitVectors(tangente(centros, a, da), tangente(destinos, a, para));
          for (let j = 0; j < anel; j++) {
            const l = inicio + a * anel + j;
            ax.fromArray(original, 3 * l)
              .sub(centros[a])
              .multiplyScalar(
                1 +
                  (parte === 0 ? 0.16 : parte === 5 ? 0.12 : 0.035) *
                    T.MathUtils.smoothstep(k, 0.33, 0.86) *
                    T.MathUtils.smoothstep(a / (centros.length - 1), 0.12, 0.51),
              )
              .applyQuaternion(giro)
              .add(d);
            p.setXYZ(l, ax.x, ax.y, ax.z);
          }
        }
      }
      p.needsUpdate = true;
      mao.geometry.computeVertexNormals();
    };
  });
  const ponto = new T.Vector3();
  let usando = false;
  let recolhido = true;
  // A animação gravada e a simulação usam ângulos diferentes na defesa.
  return (ativo) => {
    const peso = ativo ? T.MathUtils.smoothstep(Math.abs(tampa.quaternion.z), 0.51, 0.706) : 0;
    if (!ativo && recolhido) return;
    recolhido = !ativo;
    const soltar = ativo ? 1 - T.MathUtils.smoothstep(Math.abs(tampa.quaternion.z), 0.052, 0.681) : 1;
    const usar = soltar < 0.999;
    if (usar !== usando) {
      usando = usar;
      for (const m of maos) m.visible = usar;
      for (const o of bracos) o.visible = !usar && !o.userData.apoiado;
    }
    // Desfaz a orientação do suporte ao longo da abertura da dobradiça.
    suporte.rotation.set(
      peso * (partida ? -0.012 : -0.146),
      peso * (-Math.PI / 2 + 0.114),
      peso * 0.134,
      'YXZ',
    );
    suporte.position.set(peso * (partida ? -0.108 : -0.066), peso * (partida ? -0.023 : 0.002), 0);
    suporte.scale.setScalar(1);
    if (peso > 0)
      suporte.scale.lerp(ponto.set(1.64 / base.scale.z, 1.63 / base.scale.y, 1.63 / base.scale.x), peso);
    if (!usar) return;
    suporte.updateWorldMatrix(true, false);
    for (const encaixar of encaixes) encaixar(soltar);
  };
}
