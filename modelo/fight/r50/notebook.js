import { apoio } from '../../../assets/js/apoios.js?v=r50';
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
  const grafite = new T.MeshStandardMaterial({ color: 0x373744, roughness: 0.7 });
  const junta = new T.MeshStandardMaterial({ color: 0x484655, roughness: 0.6 });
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
    const r = Math.min(w * 0.35, h * 0.4, larg > 0.32 ? 0.038 : 0.009) - b;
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
  placa('Pad', base, 0.22, 0.123, 0.002, junta, -0.143, 0.013);
  placa('Área de toque', base, 0.216, 0.12, 0.002, metal, -0.143, 0.014);
  const teclas = new T.InstancedMesh(new T.BoxGeometry(0.043 * K, 0.007 * K, 0.046 * K), grafite, 60);
  let n = 0;
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 13; i++) {
      if (j === 0 && i >= 4 && i <= 8) continue;
      teclas.setMatrixAt(
        n++,
        new T.Matrix4().makeTranslation((j * 0.051 - 0.021) * K, 0.0165 * K, (i - 6) * 0.052 * K),
      );
    }
  teclas.name = 'Teclado';
  base.add(teclas);
  placa('Espaço', base, 0.25, 0.043, 0.005, grafite, -0.021, 0.0155);
  const portas = new T.InstancedMesh(new T.BoxGeometry(0.05 * K, 0.012 * K, 0.003 * K), grafite, 6);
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
  const pose = gltf.scenes?.find((o) => o.name === 'Defender');
  if (!pose) return () => {};
  const pegada = pose.getObjectByName('Pegada');
  const ombros = pose.userData.ombros.map((p) => new T.Vector3(...p));
  const bracos = ['braco_E', 'braco_D'].map((n) => gltf.scene.getObjectByName(n));
  const juntas = ['Left', 'Right'].map((n) => gltf.scene.getObjectByName('mixamorig' + n + 'Arm'));
  const partida = !!dobradica;
  const tampa = dobradica ?? base.getObjectByName('tampa');
  const suporte = new T.Group();
  for (const filho of [...base.children]) suporte.add(filho);
  base.add(suporte);
  suporte.add(pegada);
  pegada.visible = false;
  pegada.frustumCulled = false;
  pegada.castShadow = true;
  pegada.material.vertexColors = true;
  pegada.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight = mix(diffuseColor.rgb, outgoingLight, .08);\n#include <opaque_fragment>',
    );
  };
  pegada.material.customProgramCacheKey = () => 'defender43';
  pegada.updateMatrix();
  const pos = pegada.geometry.attributes.position,
    w = pegada.geometry.attributes.uv;
  // Desfaz a quantização uma única vez. O TEXCOORD_0 da segunda cena
  // guarda as influências dos ombros esquerdo e direito, nulas nos dedos.
  const original = new T.Float32BufferAttribute(new Float32Array(pos.count * 3), 3);
  const v = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(pegada.matrix);
    const lado = Math.sign(v.x);
    const fator = T.MathUtils.smoothstep(v.y, -0.106, -0.042);
    v.lerp(new T.Vector3(lado * 0.197, -0.043, lado > 0 ? -0.062 : -0.101), fator);
    original.setXYZ(i, v.x, v.y, v.z);
  }
  const maos = [-1, 1].map((lado) => {
    const mao = apoio('defesa');
    mao.scale.x = lado;
    if (lado < 0) mao.position.z = -0.039;
    else {
      const p = mao.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        const f = T.MathUtils.smoothstep(y, 0.012, 0.046);
        p.setXYZ(
          i,
          x - 0.024 * f,
          y +
            f *
              (0.003 +
                0.012 * Math.exp(-(((x - 0.174) / 0.033) ** 2)) -
                0.01 * T.MathUtils.smoothstep(0.162 - x, 0, 0.045)),
          z * 0.91 - 0.007,
        );
      }
      mao.geometry.computeVertexNormals();
    }
    mao.visible = false;
    suporte.add(mao);
    return mao;
  });
  pegada.position.setScalar(0);
  pegada.scale.setScalar(1);
  const atributo = new T.Float32BufferAttribute(new Float32Array(pos.count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  pegada.geometry.setAttribute('position', atributo);
  const centro = new T.Vector3();
  const delta = ombros.map(() => new T.Vector3());
  const p = new T.Vector3();
  // A animação gravada e a simulação usam ângulos diferentes na defesa.
  return (ativo) => {
    const usar = !!ativo && Math.abs(tampa.quaternion.z) > 0.69;
    if (usar !== pegada.visible) {
      pegada.visible = usar;
      for (const m of maos) m.visible = usar;
      for (const o of bracos) o.visible = !usar;
      suporte.rotation.set(
        usar ? (partida ? -0.012 : -0.146) : 0,
        usar ? -Math.PI / 2 + 0.114 : 0,
        usar ? 0.134 : 0,
        'YXZ',
      );
      suporte.scale.setScalar(1);
      suporte.position.set(usar ? (partida ? -0.108 : -0.066) : 0, usar ? (partida ? -0.023 : 0.002) : 0, 0);
    }
    if (!usar) return;
    suporte.scale.set(1.64 / base.scale.z, 1.63 / base.scale.y, 1.63 / base.scale.x);
    suporte.updateWorldMatrix(true, false);
    for (const [i, j] of juntas.entries()) {
      j.getWorldPosition(delta[i]);
      suporte.worldToLocal(delta[i]).sub(ombros[i]);
    }
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(original, i)
        .addScaledVector(delta[0], w.getX(i))
        .addScaledVector(delta[1], w.getY(i));
      const inf = w.getX(i) + w.getY(i);
      if (inf > 0.15) {
        const lado = w.getX(i) > w.getY(i) ? 0 : 1;
        centro.copy(ombros[lado]).add(delta[lado]);
        p.lerp(centro, T.MathUtils.smoothstep(inf, 0.38, 0.95));
      }
      atributo.setXYZ(i, p.x, p.y, p.z);
    }
    atributo.needsUpdate = true;
  };
}
