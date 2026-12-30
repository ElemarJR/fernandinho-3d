import { pigmentos, pintar } from './pigmento.mjs';
// Unidades locais da prancha frontal. Y cresce do topo até o queixo, Z para a frente.
import { Quaternion, Vector3, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute } from 'three';
const { sin, cos, PI, abs, exp, sqrt, max, min } = Math;
const sat = (t) => min(1, max(0, t)),
  mix = (a, b, t) => a + (b - a) * t;
const G = (x, y = 0) => exp(-x * x - y * y),
  skin = [1, 0.414, 0.241];
const cor = (c, l) => c.map((v) => sat(v * l));
const tom = (c, d, t) => c.map((v, i) => mix(v, d[i], sat(t)));
function perfil(rows, y) {
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1][0] < y) i++;
  const a = rows[max(i - 1, 0)],
    b = rows[i],
    c = rows[i + 1],
    d = rows[min(i + 2, rows.length - 1)];
  const h = c[0] - b[0],
    t = sat((y - b[0]) / h);
  return b.slice(1).map((v, j) => {
    const k = j + 1;
    return (
      mix(v, c[k], t * t * (3 - 2 * t)) +
      h * t * (1 - t) * (((1 - t) * (c[k] - a[k])) / (c[0] - a[0]) - (t * (d[k] - v)) / (d[0] - b[0]))
    );
  });
}
// Largura, contorno anterior e occipital.
const crânio = [
  [12, 0.1, 0, 0],
  [21, 34, 41, -44],
  [40, 53, 61, -59],
  [65, 57, 69, -65],
  [88, 56, 73, -65],
  [103, 55, 67, -62],
  [120, 54, 70, -57],
  [137, 53, 72, -54],
  [150, 48, 70, -34],
  [161, 41, 79, -7],
  [171, 33, 83, 13],
  [178, 25, 82, 28],
  [182, 15, 77, 40],
  [184, 0.1, 61, 60],
];
function relevo(x, y) {
  const a = abs(x);
  const pele =
    7.1 * G((a - 30) / 17, (y - 120) / 12) +
    6 * G((a - 20) / 20, (y - 94) / 10) +
    4 * G(x / 13, (y - 98) / 8) -
    6 * G((a - 24) / 18, (y - 103) / 10) +
    14.4 * G(x / 9.8, (y - 112) / 22) +
    7 * G(x / 12, (y - 129) / 10) +
    5 * G((a - 10) / 7, (y - 130) / 5) -
    3 * G((a - 9) / 4, (y - 134) / 2) +
    4 * G(x / 22, (y - 143) / 6) +
    1 * G(x / 21, (y - 171) / 10) -
    2 * G((a - 31) / 8, (y - 136) / 7);
  // União suave da ponte, ponta e asas do nariz, na mesma superfície da face.
  const unir = (p, q, k) => max(p, q) + k * sat(1 - abs(p - q) / k) ** 2 * 0.25;
  const ponta =
    16.5 +
    8.78 * sqrt(max(0, 1 - (x / 12.1) ** 2 - ((y - 130) / 10.5) ** 2)) -
    15 * max(0, (x / 11.8) ** 2 + ((y - 130) / 10.5) ** 2 - 1);
  const asa = 21.06 - 5 * (((a - 10.82) / 6.63) ** 2 + ((y - 129.5) / 5.8) ** 2);
  return unir(unir(pele, ponta, 6), asa, 5) - 3.3 * G((a - 10) / 3.47, (y - 133) / 2.03);
}
function zface(x, y) {
  const [w, f, b] = perfil(crânio, y);
  return mix(b, f, 0.5) + (f - b) * 0.5 * sqrt(max(0, 1 - (x / w) ** 2)) + relevo(x, y);
}
function expressão(key, s) {
  const v = (k) => +(key === k || key === k + (s > 0 ? 'Left' : 'Right'));
  return {
    blink: v('eyeBlink'),
    wide: v('eyeWide'),
    sq: v('eyeSquint'),
    down: v('browDown'),
    up: v('browInnerUp'),
    out: v('browOuterUp'),
    smile: v('mouthSmile'),
    jaw: v('jawOpen'),
    frown: v('mouthFrown'),
    upper: v('mouthUpperUp'),
    lower: v('mouthLowerDown'),
    close: v('mouthClose'),
    puck: v('mouthPucker') + 0.6 * v('mouthFunnel'),
    puff: v('cheekPuff'),
    sneer: v('noseSneer'),
  };
}
// A metade superior do atlas recebe os traços das mechas projetados na coroa.
// A metade inferior acompanha a curva das pontas livres da franja.
const larguraAtlas = 512;
export async function reconstruir(doc, tipo) {
  const root = doc.getRoot(),
    skinRig = root.listSkins()[0],
    bone = (n) => skinRig.listJoints().findIndex((j) => j.getName().endsWith(':' + n));
  const head = bone('Head'),
    neck = bone('Neck'),
    alta = tipo === 'alta';
  const acc = (type, a, Type = Float32Array) =>
    doc.createAccessor().setType(type).setBuffer(root.listBuffers()[0]).setArray(new Type(a));
  for (const n of root.listNodes())
    if (/^(cilios|fios|dentes|olho_|gengiva)/.test(n.getName())) {
      for (const a of root.listAnimations())
        for (const c of a.listChannels()) if (c.getTargetNode() === n) c.dispose();
      n.dispose();
    }
  // A escala é comum a face, cabelo, orelhas e deslocamentos das expressões.
  const unidade = 0.0043,
    topo = 1.148 + 180 * unidade;
  function perfilFight([x, y, z, cor], cabelo) {
    const frente = sat((z + 16) / 58);
    // Preservar a largura frontal e recuperar o volume da nuca visto de perfil.
    const nuca = sat((-z - 6) / 63);
    const temporal = sat((122 - y) / 58) * sat(-z / 38);
    const maxilar = G((y - 147) / 26) * G((z + 6) / 35);
    return [
      x * (1.051 + 0.066 * G((y - 128) / 30) * frente - (cabelo ? 0 : 0.065 * maxilar)),
      y -
        (cabelo
          ? 3 * G((x - 22) / 27, (y - 25) / 22) +
            3 * G((x + 13) / 25, (y - 22) / 20) -
            2 * G((x + 38) / 18, (y - 21) / 26)
          : 4.6 * maxilar) -
        4.54 * G((y - 101) / 34) * frente -
        3.14 * G((y - 128) / 16) * sat((z - 70) / 25) +
        (cabelo ? -0.8 * sat((y - 89) / 56) * sat((-z + 3) / 38) + 2 * temporal : 0),
      (z + 8 * frente - 3 * maxilar + 4.58 * G(x / 17, (y - 127) / 12) * frente) * 0.951 - 4.87 * nuca,
      cor,
    ];
  }
  // Reforço suave da palma e do punho em torno do eixo do antebraço.
  for (const m of root.listMeshes()) {
    if (m.getName() === 'camisa') {
      for (const p of m.listPrimitives()) {
        const a = p.getAttribute('POSITION');
        for (let i = 0; i < a.getCount(); i++) {
          const [x, y, z] = a.getElement(i, []);
          const k = sat((0.93 - y) / 0.27);
          a.setElement(i, [x * (1 + 0.06 * k), y - 0.04 * k, z * (1 + 0.07 * k)]);
        }
      }
    }
    if (!m.getName().startsWith('braco_')) continue;
    for (const p of m.listPrimitives()) {
      const a = p.getAttribute('POSITION');
      for (let i = 0; i < a.getCount(); i++) {
        const [x, y, z] = a.getElement(i, []);
        const k = 0.35 * G((y - 0.645) / 0.115) + 0.22 * G((y - 0.528) / 0.078);
        const eixoZ = 0.049 - 0.075 * sat((y - 0.59) / 0.2);
        a.setElement(i, [
          x + (x - Math.sign(x) * 0.249) * k,
          y - 0.15 * max(0, 0.625 - y),
          z + (z - eixoZ) * k,
        ]);
      }
    }
  }
  // A pose de apresentação mantém as mãos afastadas e os pés apoiados.
  const repouso = root.listAnimations().find((a) => a.getName() === 'Parado');
  for (const canal of repouso.listChannels()) {
    const match = canal
      .getTargetNode()
      .getName()
      .match(/:(Left|Right)(Arm|ForeArm|UpLeg|Foot)$/);
    if (!match || canal.getTargetPath() !== 'rotation') continue;
    const angulo = { Arm: 0.205, ForeArm: 0.048, UpLeg: 0.063, Foot: -0.063 }[match[2]];
    const giro = new Quaternion().setFromAxisAngle(
      new Vector3(0, 0, 1),
      match[1] === 'Left' ? angulo : -angulo,
    );
    const sampler = canal.getSampler(),
      original = sampler.getOutput();
    const alvo = original.clone().setArray(original.getArray().slice());
    sampler.setOutput(alvo);
    for (let i = 0; i < alvo.getCount(); i++) {
      const q = new Quaternion().fromArray(alvo.getElement(i, []));
      alvo.setElement(i, q.multiply(giro).normalize().toArray());
    }
  }
  for (const canal of repouso.listChannels()) {
    if (
      canal.getTargetPath() !== 'translation' ||
      !/:(Left|Right)(ForeArm|Hand)$/.test(canal.getTargetNode().getName())
    )
      continue;
    const sampler = canal.getSampler(),
      dados = sampler.getOutput();
    sampler.setOutput(dados.clone().setArray(dados.getArray().map((x) => x * 1.085)));
  }
  for (const m of root.listMeshes()) {
    const nome = m.getName();
    if (!/^(camisa|botoes|gola|calca|tenis|sola|cadarco)/.test(nome)) continue;
    for (const parte of m.listPrimitives()) {
      const a = parte.getAttribute('POSITION');
      for (let i = 0; i < a.getCount(); i++) {
        const [x, y, z] = a.getElement(i, []);
        if (/^(tenis|sola|cadarco)/.test(nome)) {
          a.setElement(i, [x * 1.14, y * 1.22, z * 1.14]);
        } else if (nome === 'camisa') {
          a.setElement(i, [
            x * (1.02 + 0.1 * sat((1.02 - y) / 0.22)),
            y - 0.026 * sat((1 - y) / 0.235) + 0.013 * sat((y - 1.06) / 0.064),
            z * (1.103 - 0.108 * sat((0.695 - y) / 0.115)),
          ]);
        } else if (nome === 'botoes') {
          a.setElement(i, [x * 1.21, y + 0.007, z * 1.122]);
        } else if (nome === 'gola') {
          a.setElement(i, [x * 1.21, 1.222 + (y - 1.173) * 1.67, z * 1.22]);
        } else if (nome === 'calca') {
          a.setElement(i, [
            x * (1.07 - 0.2 * sat((y - 0.59) / 0.09)),
            y + 0.011 * sat((0.31 - y) / 0.15),
            z * (1.09 - 0.26 * sat((y - 0.59) / 0.09)),
          ]);
        }
      }
    }
  }
  const fonte = await pigmentos();
  async function montar(nome, desenhar) {
    const partes = [];
    const mesh = root.listMeshes().find((m) => m.getName() === nome),
      keys = nome === 'cabelo' ? ['arrepio'] : mesh.getExtras().targetNames || [];
    if (nome === 'cabelo') mesh.setExtras({ ...mesh.getExtras(), targetNames: keys }).setWeights([0]);
    const normais = [],
      indices = [],
      pos = [],
      rgb = [],
      joints = [],
      weights = [],
      deltas = keys.map(() => []);
    function grade(N, M, fn, invert = false, j = head, regiao = '') {
      const base = pos.length / 3;
      const pontos = [];
      const tipo = partes.length;
      const ilha = nome.startsWith('orelha')
        ? [4, 4, 123, 123]
        : nome === 'cabeca'
          ? [
              [4, 4, 180, 90],
              [4, 104, 1019, 525],
              [4, 540, 1019, 696],
              [195, 4, 627, 90],
              [4, 710, 201, 851],
              [212, 710, 402, 770],
              [212, 783, 402, 850],
              [414, 710, 758, 851],
              [4, 862, 201, 1018],
              [212, 862, 402, 932],
              [212, 945, 402, 1018],
              [414, 862, 758, 1018],
            ][tipo]
          : M === 138
            ? [4, 4, 1019, 689]
            : tipo > 5
              ? [4, 956, 1019, 1019]
              : [4, 700 + 64 * tipo, 1019, 753 + 64 * tipo];
      partes.push({ pontos, N, M, ilha, tipo, base });
      for (let b = 0; b <= M; b++)
        for (let a = 0; a <= N; a++) {
          const u = a / N,
            v = b / M,
            [x, y, z, c] = perfilFight(fn(u, v, ''), nome === 'cabelo');
          pontos.push(x, y, z);
          if (c.normal) normais.push([pos.length, c.normal]);
          pos.push(unidade * x, topo - unidade * y, unidade * z);
          rgb.push(...c);
          const peso = j === neck ? sat((y - 154) / 38) : 1;
          joints.push(j, head, 0, 0);
          weights.push(peso, 1 - peso, 0, 0);
          keys.forEach((k, i) => {
            let [X, Y, Z] = perfilFight(fn(u, v, k), nome === 'cabelo');
            if (k === 'arrepio' && tipo < 5) {
              X *= 0.57;
              Z *= 0.48;
              Y = 54 + Y * 0.55;
            }
            if (k === 'arrepio' && tipo === 5) {
              const base = sat((Y - 95) / 41) * sat((-Z + 2) / 35);
              Y -= 12 * base;
              Z += 6 * base;
              const f = sat((86 - Y) / 44) * sat((Z + 10) / 42);
              Z -= 20 * f;
              Y -= 11 * f;
            }
            deltas[i].push((X - x) * unidade, (y - Y) * unidade, (Z - z) * unidade);
          });
          if (a < N && b < M) {
            const p = base + b * (N + 1) + a,
              q = p + N + 1;
            indices.push(...(invert ? [p, p + 1, q, p + 1, q + 1, q] : [p, q, p + 1, p + 1, q, q + 1]));
          }
        }
      if (regiao) {
        // Redistribuir as arestas junto ao sorriso também nos alvos de animação.
        // Manter o contorno dos lábios fixo e a linha média livre de dobras.
        const passo = 3 * (N + 1);
        const inicio = base * 3;
        for (const campo of [pos, ...deltas]) {
          const tmp = new Float32Array(passo * (M + 1));
          for (let it = 0; it < 18; it++) {
            for (let j = 1; j < M; j++) {
              const y = regiao === 'superior' ? 12 + (134 * j) / M : 146 + (38 * j) / M;
              if (y < 121 || y > 179) continue;
              for (let i = Math.floor(0.32 * N); i <= 0.68 * N; i++) {
                const a = Math.abs((i / N - 0.5) * 10);
                const t = 0.83 * G((a - 1) / 0.39, (y - 151) / 16) + 0.36 * G(a / 0.62, (y - 148) / 6);
                for (let h = 0; h < 3; h++) {
                  const k = j * passo + 3 * i + h,
                    p = inicio + k;
                  tmp[k] =
                    t *
                    (0.25 * (campo[p - 3] + campo[p + 3] + campo[p - passo] + campo[p + passo]) - campo[p]);
                }
              }
            }
            for (let k = 0; k < tmp.length; k++) campo[inicio + k] += tmp[k];
          }
        }
      }
    }
    desenhar(grade);
    if (nome === 'cabelo') {
      arrepiar(grade);
      acabamentos(grade);
    }
    if (nome === 'cabeca') {
      // Avaliar a posição da pele com os controles da pose usada na ficha.
      for (const { pontos, base, tipo } of partes)
        if (tipo === 1 || tipo === 2) {
          const pesos = keys.map(
            (k) =>
              ({
                mouthSmile: 0.83,
                mouthUpperUp: 0.21,
                mouthLowerDown: 0.08,
                browDown: 0.88,
                eyeSquint: 0.19,
              })[k.replace(/(Left|Right)$/, '')] || 0,
          );
          for (let i = 0; i < pontos.length; i++) {
            const j = 3 * base + i;
            let x = pos[j];
            for (let l = 0; l < keys.length; l++) if (pesos[l]) x += pesos[l] * deltas[l][j];
            pontos[i] = (i % 3 === 1 ? topo - x : x) / unidade;
          }
        }
    }
    const geo = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(pos, 3))
      .setIndex(indices);
    geo.computeVertexNormals();
    for (const [offset, normal] of normais) normal.normalize().toArray(geo.attributes.normal.array, offset);
    const p = doc
      .createPrimitive()
      .setIndices(acc('SCALAR', indices, Uint32Array))
      .setAttribute('POSITION', acc('VEC3', pos))
      .setAttribute('NORMAL', acc('VEC3', geo.attributes.normal.array))
      .setAttribute('COLOR_0', acc('VEC3', rgb))
      .setAttribute('JOINTS_0', acc('VEC4', joints, Uint16Array))
      .setAttribute('WEIGHTS_0', acc('VEC4', weights))
      .setMaterial(
        doc
          .createMaterial(nome + 'Fight')
          .setMetallicFactor(0)
          .setRoughnessFactor(nome === 'cabeca' ? 0.78 : 0.68)
          .setDoubleSided(true),
      );
    if (nome === 'cabeca') p.setExtras({ retrato: { topo, unidade } });
    if (nome === 'cabeca') {
      const { uv, tex } = await pintar(doc, partes, [1024, 1024], fonte.rosto, 'fight_head');
      p.setAttribute('TEXCOORD_0', acc('VEC2', uv));
      p.getMaterial().setBaseColorTexture(tex).setRoughnessFactor(0.89);
      const a = p.getAttribute('COLOR_0').getArray();
      for (const { tipo, base, pontos } of partes) {
        for (let i = base * 3; i < base * 3 + pontos.length; i += 3) {
          const olho = tipo === 4 || tipo === 8,
            sobrancelha = tipo === 7 || tipo === 11;
          let s = 0.83 + 0.17 * a[i];
          if (tipo === 3) {
            const faixa = Math.floor((i / 3 - base) / (partes[tipo].N + 1)) / 64;
            s = faixa > 0.5 && faixa < 0.625 ? 0.128 : 0.998;
          } else if (olho) {
            const v = Math.floor((i / 3 - base) / 57) / 36;
            const x = ((i / 3 - base) % 57) / 28 - 1;
            s = 1.14 - 0.806 * G(v / 0.46) - 0.33 * x * x - 0.22 * G((v - 1) / 0.24);
          } else if (sobrancelha) s = 1.083;
          else if (tipo === 1 || tipo === 2) {
            const x = pontos[i - 3 * base],
              y = pontos[i - 3 * base + 1];
            const k = 0.902 - 0.57 * G((y - 126) / 15) * G(x / 23);
            const z = pontos[i - 3 * base + 2];
            const sombraQueixo =
              0.64 * G((y - 183) / 10) * sat((92 - z) / 38) + 0.24 * G((y - 158) / 18) * sat((45 - z) / 41);
            const costeleta = 0.41 * G((abs(x) - 51) / 12, (y - 77) / 37);
            const queixo = 0.318 * G((y - 179) / 10) * sat((z - 22) / 35);
            s = (1 + k * (a[i] - 1)) * (1 - sombraQueixo) * (1 - costeleta) * (1 - queixo);
            // Meia-luz no contorno da bochecha e na dobra acima da boca.
            const dobra = G((abs(x) - 30) / 12, (y - 137) / 11);
            s *= 1 - 0.133 * dobra * sat(z / 42) - 0.16 * G((y - 165) / 13) * sat((69 - z) / 55);
          } else {
            const t = Math.floor((i / 3 - base) / 57) / 8;
            s = (tipo === 0 ? 0.912 : 0.989) * a[i];
            if (tipo === 5 || tipo === 9) s *= 1 - 0.97 * G(t / 0.203);
            else if (tipo === 6 || tipo === 10) s *= 0.86 + 0.08 * t;
          }
          a[i] = s;
          a[i + 1] = s * 1.035;
          a[i + 2] = s * 1.09;
        }
      }
    }
    if (nome.startsWith('orelha')) {
      const { uv, tex } = await pintar(
        doc,
        partes,
        [128, 128],
        (x, y, z) => {
          const dy = clampY(y - 117);
          function clampY(t) {
            return min(20, max(-20, t));
          }
          const h = dy / 22;
          const sx =
            1307 - 10 * h + min(1, max(-1, (-z + 0.3 + 5 * h) / 19)) * 35 * sqrt(max(0.04, 1 - h * h));
          const sy = 235 + dy * 1.81;
          return [0, 1, 2].map((c) => fonte.f(sx, sy, c));
        },
        nome + '_orelha',
      );
      p.setAttribute('TEXCOORD_0', acc('VEC2', uv));
      p.getMaterial().setBaseColorTexture(tex).setRoughnessFactor(0.9);
    }
    if (nome === 'cabelo') {
      const { uv, tex } = await pintar(doc, partes, [1024, 1024], fonte.cabelo, 'fight_hair');
      p.setAttribute('TEXCOORD_0', acc('VEC2', uv));
      p.getMaterial().setBaseColorTexture(tex).setRoughnessFactor(0.96);
      const a = p.getAttribute('COLOR_0').getArray();
      for (let i = 0; i < a.length; i += 3) {
        const v = i / 3 >= partes[6].base ? 0.727 + 0.156 * a[i] : 0.493 + 0.432 * Math.min(1, a[i] * 2.56);
        a[i] = v * 1.194;
        a[i + 1] = v * 1.085;
        a[i + 2] = v * 0.986;
      }
    }
    for (const [i, d] of deltas.entries())
      p.addTarget(doc.createPrimitiveTarget(keys[i]).setAttribute('POSITION', acc('VEC3', d)));
    for (const old of mesh.listPrimitives()) mesh.removePrimitive(old);
    mesh.addPrimitive(p);
  }
  for (const lado of [-1, 1])
    await montar(lado > 0 ? 'orelha_E' : 'orelha_D', (grade) => {
      // Hélice, concha e lóbulo. O dorso fecha dentro da cabeça.
      grade(
        72,
        48,
        (u, v) => {
          const ang = 2 * PI * u,
            a = PI * (v - 0.5),
            t = sin(a),
            q = cos(a) * cos(ang),
            r = cos(a) * sin(ang);
          const casca =
            6.32 * r +
            1.42 * G((r - 0.46) / 0.22) -
            5.7 * G((q + 0.16) / 0.43, (t + 0.11) / 0.56) * sat(3 * r);
          const x = 57.4 + casca + 5.2 * q - 1.86 * t;
          const y = 121.73 + 23.35 * t;
          const z = 0.73 - 20.17 * q + 5.1 * t + 2.4 * r;
          return [lado * x, y, z, [1, 1.01, 1.04]];
        },
        lado < 0,
      );
    });
  await montar('cabeca', (grade) => {
    grade(
      36,
      6,
      (u, v) => [
        (32 - 10 * v - 13 * sat((v - 0.54) / 0.45) ** 2) * sin(2 * PI * u),
        143 + (85 + 3 * cos(2 * PI * u)) * v,
        (40 - 21 * v - 12 * sat((v - 0.5) / 0.48) ** 2) * cos(2 * PI * u) + 5 * v,
        cor(skin, 0.28 + 0.31 * v - 0.23 * sat((v - 0.5) / 0.36)),
      ],
      false,
      neck,
    );
    // A borda da abertura é compartilhada em coordenadas pelos lábios e pela arcada.
    const N = alta ? 400 : 240;
    function boca(t, v, key) {
      const a = min(1, abs(t)),
        e = expressão(key, t),
        p = a * a,
        r = (1 - p ** 4.4) ** 1.02;
      // O canto mais alto é o esquerdo do personagem. O arco inferior
      // acompanha a bochecha, conservando a altura dos dentes no perfil.
      const sorriso = e.smile * (1 + 0.144 * t);
      const x = sin(t * PI * 0.2) * (43.34 + 10.56 * e.smile + 5.21 * e.upper - 9 * e.puck);
      const centro =
        148.79 +
        e.wide * (-1.95 + 1.23 * p) -
        p * (0.845 + 0.155 * p) * (2.16 + 16.61 * sorriso - 8.13 * e.frown - 3.75 * e.jaw) -
        2.85 * e.jaw;
      const abertura = 1.07 + 6.14 * e.smile + 6.96 * e.upper + 5 * e.lower - 0.93 * e.close;
      const arco = v - 0.5 - 0.034 * sat((v - 0.565) / 0.034);
      const y =
        centro +
        (1.1 - v * 5.3) * e.wide * p * r +
        r *
          (arco * abertura +
            5.81 * e.smile * (arco + 0.5) * p +
            e.jaw *
              (v < 0.565
                ? -4.4 + 8 * v
                : v > 0.599
                  ? 17.82 + 0.81 * v
                  : (18.18519 * (v - 0.565)) / 0.034 + 0.12));
      const z =
        82.37 -
        20.44 * p -
        1.33 * p * p -
        9.2 * e.smile * p +
        3 * e.puck -
        2 * e.jaw * v * r -
        3.18 * sin(v * PI) * r * p;
      return [x, y, z];
    }
    for (const baixo of [0, 1])
      grade(
        N,
        (alta ? 2 : 1) * (baixo ? 32 : 94),
        (u, v, key) => {
          const t = (u - 0.5) * 2 * PI,
            y = baixo ? 146 + 38 * v : 12 + 134 * v,
            [w, f, b] = perfil(crânio, y);
          const scalp = sat((68 - y) / 30) ** 1.5;
          const x = w * sin(t) * (1 - 0.21 * scalp),
            a = abs(x),
            front = sat(cos(t) * 4);
          const e = expressão(key, x),
            cheek = front * G((a - 32) / 16, (y - 121) / 12),
            chin = sat((y - 143) / 25);
          const z = mix(b, f, 0.5 + 0.5 * cos(t)) * (1 - 0.18 * scalp) + front * relevo(x, y);
          const socket = G((a - 24) / 19, (y - 103) / 13),
            nose = G(x / 15, (y - 132) / 8);
          let c = tom(skin, [0.94, 0.175, 0.115], 0.44 * cheek + 0.47 * nose * front);
          c = cor(
            c,
            1 -
              front *
                (0.6 * socket +
                  0.19 * G((a - 31) / 9, (y - 136) / 8) +
                  0.3 * G(x / 16, (y - 136) / 3) +
                  0.19 * G(x / 22, (y - 160) / 5) +
                  0.36 * G(x / 42, (y - 45) / 20)),
          );
          c = cor(
            c,
            1 -
              0.42 * front * G((a - 13) / 5, (y - 120) / 14) -
              0.76 * front * G((a - 10) / 3.2, (y - 133) / 1.87),
          );
          c = cor(
            c,
            1 +
              front *
                (0.2 * G((a - 32) / 12, (y - 120) / 6) -
                  0.22 * G((a - 24) / 19, (y - 112) / 5) -
                  0.32 * G((a - 11) / 13, (y - 97) / 11) -
                  0.48 * G((a - 4) / 2.5, (y - 96) / 8) -
                  0.66 * G((x - 13) / 29, (y - 61) / 13) -
                  0.35 * G((a - 48) / 9, (y - 81) / 30)),
          );
          c = cor(
            c,
            1 +
              front *
                (0.33 * G((a - 31) / 14, (y - 120) / 6) -
                  0.2 * G((a - 30) / 11, (y - 132) / 6) -
                  0.265 * G((a - 16) / 5, (y - 132) / 4) -
                  0.14 * G((a - 27) / 9, (y - 113) / 4)),
          );
          // Transição da ponta para as asas do nariz e sombra inferior.
          const baseNariz = 136 - 3 * G((a - 13) / 6);
          c = cor(
            c,
            1 +
              front *
                (0.22 * G(x / 7, (y - 121) / 18) +
                  0.33 * G(x / 9, (y - 127) / 4) -
                  0.41 * G(x / 17, (y - baseNariz) / 2.4) -
                  0.23 * G((a - 9) / 4, (y - 117) / 10) -
                  0.31 * G((a - 16) / 2.9, (y - 130) / 4.9)),
          );
          const h = t / (PI * 0.2),
            d = abs(y - 146),
            borda = sat((abs(h) - 1) * 1.85),
            k = 1 - borda * borda * (3 - 2 * borda);
          const [X, Y, Z] = boca(h, baixo, key);
          const l = G(d / (baixo ? 15 - 3 * min(1, h * h) : 8 + 6 * min(1, h * h))) * k;
          const lip = G((d - 2.65) / 3.25) * sat((1.13 - abs(h)) * 5);
          c = cor(c, 1 - 0.19 * front * G((a - 16 - 0.5 * (y - 135)) / 3.3, (y - 138) / 10));
          c = tom(c, [0.91, 0.27, 0.2], (baixo ? 0.75 : 0.55) * lip);
          c = cor(
            c,
            (1 - 0.19 * abs(sin(t)) ** 4 - 0.65 * G((y - 164) / 19) * sat((52 - z) / 44)) *
              (1 - (baixo ? 0.265 : 0.713) * G(d / 2.3) * k - 0.485 * G((abs(h) - 1.006) / 0.154, d / 4.9)),
          );
          return [
            mix(x + Math.sign(x) * cheek * e.puff * 5, X, k * G(d / 16)),
            mix(
              y +
                11.8 * chin * e.jaw -
                1.2 * e.frown * chin * sat((z + 10) / 40) -
                5.3 * cheek * e.smile -
                3 * cheek * e.wide -
                2 * nose * e.sneer,
              Y + y - 146,
              k * sat(1 - d / (baixo ? 33 : 17 + 13 * min(1, h * h))),
            ),
            mix(
              z -
                3.65 * e.wide * front * G((a - 24) / 20, (y - 105) / 17) +
                cheek * (5.0 * e.smile + 5 * e.puff - 4.1 * e.wide) -
                chin * e.jaw * 3,
              Z,
              l,
            ) +
              (1 - exp(-d / 2.4)) *
                (((baixo ? 3.46 : 2.1) + e.jaw) * lip * G(h / 0.82) +
                  front * (baixo ? 2.25 * G(x / 22, (y - 152) / 8.1) : 0) -
                  2.23 * e.smile * G((abs(h) - 0.99) / 0.172, d / 6)),
            c,
          ];
        },
        false,
        head,
        baixo ? 'inferior' : 'superior',
      );
    grade(N / 2, 64, (u, faixa, key) => {
      // Vértices extras no vão entre os dentes mantêm o interior escuro ao abrir a boca.
      const v =
        faixa < 0.5
          ? 1.13 * faixa
          : faixa < 0.625
            ? 0.565 + (0.034 * (faixa - 0.5)) / 0.125
            : 0.599 + (0.401 * (faixa - 0.625)) / 0.375;
      const a = 2 * u - 1,
        [x, y, z] = boca(a, v, key);
      // Borda arredondada da arcada, sombra sob o lábio e recesso nos cantos.
      const p = a * a;
      const c = [1, 1, 1];
      // No susto, a boca entreaberta mostra sobretudo o interior.
      const e = expressão(key, a);
      const ocultar = e.wide * (1 - p ** 4.4) ** 1.02;
      const recuo = 0.58 * sin(PI * v) ** 0.65 + ocultar * 2.3 * sin(PI * v);
      return [x, y + ocultar * (v < 0.565 ? -0.22 * v : 0.25 * (1 - v)), z - (1 - p) * recuo, c];
    });
    for (const s of [-1, 1]) {
      // Redistribuir a superfície ao abrir os olhos preserva o diâmetro da íris.
      function olho(u, v, key) {
        const e = expressão(key, s),
          a = 2 * u - 1,
          // Redistribuição vertical para manter a íris redonda no susto.
          t = 2 * v - 1,
          b =
            t +
            e.wide *
              (-0.134 -
                0.47 * t +
                0.604 * max(0, (t - 0.76) / 0.24) ** 2 -
                0.336 * max(0, (-t - 0.88) / 0.12) ** 2),
          r = max(0, 1 - a * a) ** 0.485,
          x = s * (24.92 + a * 12.57 - e.wide * (4.43 + 1.88 * a) * r * r);
        const y =
          102.34 -
          e.wide * 0.92 -
          e.sq * 4.3 +
          1.5 * e.upper +
          r * (b * (9.22 - 8.74 * e.blink - 2 * e.sq) + e.wide * (2.95 * b - 0.06 * (1 - b * b))) +
          r *
            (-3.1 * e.blink * r +
              (e.down * (1.13 - a) * 2.68 + 1.04) * (1 - v) -
              e.sq * v * 3.52 -
              e.smile * v * 2.84);
        if (e.wide)
          return [
            x,
            y,
            max(
              zface(x, y) + 0.98,
              67.4 - 6.43 * a + 3.64 * sqrt(max(0, 1 - a * a)) * sqrt(max(0, 1 - b * b)) - 1.25 * b * b,
            ),
          ];
        const z = e.blink
          ? zface(x, y) + 1.48
          : max(
              zface(x, y) + 0.8,
              68.1 - 7 * a * a - 6.7 * a - 3 * b * b + 2.7 * G((a + 0.12) / 0.45, (b + 0.32) / 0.72),
            );
        return [x, y, z];
      }
      grade(
        56,
        36,
        (u, v, key) => {
          const a = 2 * u - 1,
            b = 2 * v - 1;
          const matiz = [1, 1, 1];
          matiz.normal = new Vector3(s * (a + 0.17), -0.55 * b, 1);
          return [...olho(u, v, key), matiz];
        },
        s < 0,
      );
      for (const baixo of [0, 1])
        grade(
          56,
          8,
          (u, v, key) => {
            const [x, y, z] = olho(u, baixo, key),
              r = sin(PI * u) ** 0.55;
            const Y = y + (baixo ? 1 : -1) * v * 6 * r;
            return [
              x,
              Y,
              mix(z, zface(x, Y) - 1, v) + (baixo ? 1.3 : 1.8) * sin(v * PI) * r,
              cor(skin, (baixo ? 1 : 0.87) - 0.52 * G(v / 0.22)),
            ];
          },
          s < 0 === !!baixo,
        );
      grade(
        32,
        12,
        (u, v, key) => {
          const e = expressão(key, s),
            a = 2 * PI * v,
            x = s * (3.87 + 39.45 * u),
            r = (0.12 + 0.88 * sin(PI * u) ** 0.45) * (5.41 - 2.34 * u);
          const y =
            96.64 -
            6.92 * sin(u * 2.64) +
            e.down * (5.62 - 6.89 * u + 0.62 * cos(PI * u)) -
            18 * e.up * (1 - u) -
            13 * e.out * u +
            cos(a) * r;
          return [
            x,
            y,
            zface(x, y) + 1.25 + sin(a) * r * 0.411,
            cor([0.225, 0.077, 0.025], 0.91 + 0.18 * cos(a * 4)),
          ];
        },
        s > 0,
      );
    }
  });
  await montar('cabelo', cabelo);
  sombrear(root);
}
// Projetar as mechas sobre um único volume radial, para não deixar bordas
// de interseção nas têmporas nem mudanças bruscas de normal entre as mechas.
function cabelo(grade) {
  const N = larguraAtlas,
    M = N / 2 + 4,
    passo = (2 * PI) / N,
    total = N * M;
  const raio = new Float32Array(total),
    valor = new Float32Array(total);
  const indice = (i, j) => ((i + N) % N) + N * min(M - 1, max(0, j));
  function projetar([x, y, z, c]) {
    const X = x / 64,
      Y = (85 - y) / 80,
      Z = (z + 3) / 77;
    const r = Math.hypot(X, Y, Z);
    return [Math.atan2(X, Z) / passo, Math.acos(max(-1, min(1, Y / r))) / passo, r, c[0]];
  }
  function triangulo(a, b, c) {
    const [x, y] = a;
    const dx = b[0] - x - N * Math.round((b[0] - x) / N);
    const ex = c[0] - x - N * Math.round((c[0] - x) / N);
    const dy = b[1] - y,
      ey = c[1] - y;
    const det = dx * ey - ex * dy;
    if (abs(det) < 1e-6) return;
    for (let j = Math.ceil(y + min(0, dy, ey)); j <= y + max(0, dy, ey); j++) {
      for (let i = Math.ceil(x + min(0, dx, ex)); i <= x + max(0, dx, ex); i++) {
        const u = ((i - x) * ey - (j - y) * ex) / det;
        const v = ((j - y) * dx - (i - x) * dy) / det;
        if (min(u, v, 1 - u - v) < -1e-6) continue;
        const r = (1 - u - v) * a[2] + u * b[2] + v * c[2],
          k = indice(i, j);
        if (r > raio[k]) {
          raio[k] = r;
          valor[k] = (1 - u - v) * a[3] + u * b[3] + v * c[3];
        }
      }
    }
  }
  pentear((n, m, fn) => {
    let anterior;
    for (let j = 0; j <= m; j++) {
      const linha = Array.from({ length: n + 1 }, (_, i) => projetar(fn(i / n, j / m)));
      if (j)
        for (let i = 0; i < n; i++) {
          triangulo(anterior[i], anterior[i + 1], linha[i]);
          triangulo(linha[i], linha[i + 1], anterior[i + 1]);
        }
      anterior = linha;
    }
  }, grade);
  const fim = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    for (let j = 1; j < M; j++) if (raio[indice(i, j)] > 0.885) fim[i] = j;
    for (let j = fim[i]; j >= 0; j--) {
      const k = indice(i, j);
      if (raio[k] < 0.6) {
        raio[k] = raio[k + N];
        valor[k] = valor[k + N];
      }
    }
  }
  const suavizar = (campo, ciclos) => {
    const tmp = campo.slice();
    for (let l = 0; l < ciclos; l++) {
      for (let i = 0; i < N; i++)
        for (let j = 0; j <= fim[i]; j++) {
          const k = indice(i, j);
          let soma = campo[k] * 2,
            count = 2;
          for (const h of [indice(i - 1, j), indice(i + 1, j), indice(i, j - 1), indice(i, j + 1)]) {
            if (!raio[h]) continue;
            soma += campo[h];
            count++;
          }
          tmp[k] = soma / count;
        }
      campo.set(tmp);
    }
  };
  suavizar(raio, 33);
  suavizar(valor, 5);
  // Suavizar a implantação de cabelo, prolongando a cor da raiz até a nuca.
  const altura = fim.slice();
  for (let i = 0; i < N; i++) {
    let soma = 0,
      peso = 0;
    const largura = cos(i * passo) < -0.15 ? 6 : 3.1;
    for (let n = -12; n <= 12; n++) {
      const w = G(n / largura);
      soma += fim[indice(i + n, 0)] * w;
      peso += w;
    }
    const costas = sat((-cos(i * passo) - 0.27) * 4);
    altura[i] = mix(soma / peso, ((121 + 30 * cos(i * passo) ** 2) * N) / 352, costas);
    const fimReal = fim[i];
    for (let j = fimReal + 1; j <= Math.ceil(altura[i]) + 1; j++) {
      const k = indice(i, j);
      raio[k] = max(0.9, raio[k - N] - 0.004);
      valor[k] = valor[k - N] * 0.99;
    }
  }
  const pico = raio.slice(0, N).reduce((a, b) => a + b, 0) / N;
  grade(N, 138, (u, v) => {
    const i = Math.round(u * N),
      t = i * passo;
    const h = altura[i % N],
      q = min(1, v / 0.965);
    const j = 90 * q + (h - 90) * q ** 2.3;
    const k = indice(i, Math.floor(j)),
      a = j * passo,
      f = j % 1;
    const ponta = sat((v - 0.951) / 0.049);
    const nuca = sat((-cos(t) - 0.26) * 5) * sat(((j * 352) / N - 107) / 20);
    const r =
      mix(mix(pico, mix(raio[k], raio[k + N], f), sat(j / 10)), 0.99, 0.67 * nuca) -
      (0.14 + 0.1 * sat(-cos(t) * 2)) * ponta ** 2;
    const x = 64 * r * sin(a) * sin(t),
      y = 85 - 80 * r * cos(a);
    const z = -3 + 77 * r * sin(a) * cos(t) + 1.8 * G((y - 118) / 10, (cos(t) - 0.31) / 0.15);
    const testa = G((x - 6) / 24, (y - 32) / 11) * sat(z / 42);
    const l =
      mix(mix(0.27, mix(valor[k], valor[k + N], f), sat(j / 6)), 0.33, 0.17 * testa) * (1 - 0.63 * ponta);
    const onda = y - 0.27 * x - 0.0027 * x * x + 3.2 * sin(t * 5 + a) + 2 * sin(a * 8 + t);
    const fios =
      (0.14 * sin(onda * 1.06) + 0.08 * sin(onda * 1.82 + t * 2) + 0.09 * cos(onda * 0.69 - t * 2)) *
      G((y - 34) / 29) *
      sat((z - 20) / 37);
    const raiz = 1 - 0.79 * G((x + 21) / 12, (y - 36) / 15) * sat(z / 30);
    const reflexo =
      G((y - 32 - 10 * sin(3 * t) - 6 * sin(t * 6)) / 8) +
      0.71 * G((y - 52 + 11 * sin(t * 4) + 6 * cos(t * 7)) / 7) +
      0.62 * G((y - 86) / 18, (cos(t) - 0.07) / 0.4);
    const risco = z + 0.81 * y + 7.2 * sin(y * 0.067 + t * 1.5) + 5 * cos(3 * t - a * 1.7);
    const sulco =
      (0.2 * sin(risco * 1.14) + 0.15 * cos(risco * 0.69 + t * 2) + 0.12 * sin(risco * 1.65)) *
      G((y - 67) / 44, (abs(x) - 55) / 14);
    const c = cor(
      [1, 0.365 + 0.063 * reflexo, 0.156 + 0.054 * reflexo],
      raiz *
        l *
        (1 + 0.8 * fios + 0.24 * sulco + 0.093 * sin(4.7 * t + 1.15 * cos(11 * a + 2 * t))) *
        (0.65 + 0.23 * G((y - 29) / 44) + 0.85 * reflexo),
    );
    const fundo = sat((-z - 18) / 46);
    const lateral = G((abs(x) - 54) / 18, (y - 66) / 35);
    const curva = lateral * (2.85 * sin(y * 0.11 + t * 3) + 1.4 * cos(t * 7 + y * 0.13));
    return [
      x +
        12 * sin((y - 87) / 32) * fundo * fundo +
        x *
          (0.039 * G((y - 113) / 13, (cos(t) - 0.32) / 0.14) +
            0.14 * G((y - 140) / 21) * sat((-z + 2) / 28) -
            0.152 * G((y - 120) / 17, (z + 1) / 16) -
            0.029 * G((y - 88) / 26) +
            0.062 * G((y - 45) / 25)),
      y +
        4.35 * G((abs(x) - 46) / 10, (y - 55) / 19) * sin(t * 9 + 1.11) +
        11.8 * G((y - 149) / 31) * sat((-z + 14) / 29) +
        curva,
      z +
        8 * fundo +
        20 * G((y - 147) / 22, (z + 23) / 22) -
        8 * G((y - 116) / 25, (z + 62) / 22) +
        4.43 * G((y - 123) / 9, (cos(t) - 0.34) / 0.14) -
        0.7 * G((y - 109) / 9, (cos(t) - 0.34) / 0.14) +
        curva * 0.6,
      c,
    ];
  });
}

function pentear(grade, solta) {
  const castanho = [0.265, 0.098, 0.039];
  // Calota de apoio. A risca interrompe o volume acima da têmpora direita.
  grade(208, 80, (u, v) => {
    const t = 2 * PI * u,
      q = cos(t);
    const contorno = 1.79 - 0.96 * q + 0.095 * cos(3 * t) + 0.37 * G((q + 1) / 0.51);
    const costeleta = exp(-(((q - 0.221) / 0.156) ** 8));
    const a = mix(contorno, 2.198 - 0.235 * (q - 0.21), costeleta) * v;
    const w = t + sin(t) * (0.36 * sin(2.2 * a - 1.1) + 0.14 * sin(5 * a)) + 0.07 * cos(3 * t + 5 * a);
    const onda = cos(20 * w + 0.85 * sin(7 * w + a)) + 0.28 * sin(53 * w + a);
    const r = 1 + 0.014 * onda * sat((1 - v) * 9) - 0.155 * sat((v - 0.953) / 0.047);
    const x = 64 * sin(t) * sin(a) * r,
      y = 85 - 76 * cos(a) * r,
      z = -3 + 77 * q * sin(a) * r;
    const c = cor(castanho, (0.64 + 0.17 * onda + 0.11 * sin(3 * w)) * (0.265 + 1.18 * G((y - 42) / 49)));
    return [x, y, z, c];
  });

  // Seções elípticas tangentes à cabeça. A linha central segue a direção
  // do penteado, e a largura e o relevo variam independentemente.
  let ordem = 0;
  function mecha(pontos, largura, relevo, luz = 1, ponta = 1.12) {
    const linha = new CatmullRomCurve3(pontos.map((p) => new Vector3(...p)));
    const fase = ++ordem * 2.39996,
      n = 48,
      secoes = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        p = linha.getPointAt(u),
        t = linha.getTangentAt(u);
      const raio = new Vector3(p.x / 58, (p.y - 85) / 80, (p.z + 3) / 78).normalize();
      const lado = new Vector3().crossVectors(t, raio).normalize();
      const normal = new Vector3().crossVectors(lado, t);
      secoes.push({ p, lado, normal });
    }
    grade(
      n,
      88,
      (u, v) => {
        const { p, lado, normal } = secoes[Math.round(n * u)];
        const a = v * 2 * PI,
          f = sin(PI * u);
        const curva = 0.02 + 0.98 * f ** (0.57 + (ponta - 0.57) * u);
        const w = a + 0.23 * sin(5 * u + fase) + 0.26 * u + 0.15 * cos(2 * a + fase);
        const fios = cos(5 * w + fase) + 0.44 * sin(11 * w + u * 3) + 0.32 * sin(3 * w - 0.8);
        const h = cos(a) + 0.03 * fios;
        const P = p
          .clone()
          .addScaledVector(lado, sin(a) * largura * curva)
          .addScaledVector(normal, h * relevo * curva);
        const incid = G((u - 0.47 - 0.08 * sin(fase) + 0.05 * sin(a)) / 0.18);
        const brilho = 0.27 + 0.81 * G((P.y - 35) / 41) + 0.36 * G((P.y - 9) / 13);
        const reflexo = (0.29 + 0.76 * incid) * sat(0.5 + 0.46 * fios) ** 2;
        const detalhe = 0.21 * sin(11 * w - fase) + 0.14 * sin(18 * w + fase) + 0.16 * sin(31 * w + fase);
        const tom =
          (0.69 + 0.074 * fios + 0.082 * sin(3 * w + sin(5 * u)) + reflexo + detalhe) *
          (0.71 + 0.67 * sat(h + 0.1));
        const c = cor(castanho, luz * brilho * tom * (0.44 + 0.74 * f));
        return [P.x, P.y, P.z, c];
      },
      true,
    );
  }
  // Nuca e pequenos grupos que partem da coroa.
  for (const s of [-1, 1]) {
    const lado = (ps, ...resto) =>
      mecha(
        ps.map(([x, y, z]) => [x * s, y, z]),
        ...resto,
      );
    lado(
      [
        [8, 32, -36],
        [16, 23, -53],
        [26, 41, -66],
        [23, 78, -78],
        [11, 114, -69],
        [4, 134, -38],
      ],
      20,
      8,
      0.95,
    );
    lado(
      [
        [14, 31, -22],
        [28, 20, -39],
        [41, 34, -54],
        [47, 67, -59],
        [44, 103, -54],
        [20, 133, -38],
      ],
      17,
      8,
      1,
    );
    lado(
      [
        [18, 33, -32],
        [37, 33, -45],
        [53, 55, -46],
        [56, 85, -44],
        [45, 114, -44],
        [26, 129, -34],
      ],
      14,
      6,
      0.97,
    );
    lado(
      [
        [30, 40, -19],
        [43, 36, -32],
        [57, 66, -32],
        [61, 93, -26],
        [51, 114, -33],
        [39, 121, -28],
      ],
      13,
      5.5,
      0.93,
    );
    lado(
      [
        [36, 50, 30],
        [54, 57, 23],
        [63, 83, 9],
        [59, 102, -13],
        [46, 106, -24],
      ],
      12,
      5.4,
      0.82,
    );
    lado(
      [
        [46, 57, 20],
        [54, 78, 20],
        [59, 96, 12],
        [51, 111, 6],
      ],
      10,
      3.8,
      0.79,
    );
  }
  mecha(
    [
      [-32, 35, 22],
      [-18, 17, 8],
      [9, 10, -10],
      [30, 15, -33],
      [43, 36, -48],
      [48, 66, -46],
      [44, 95, -39],
    ],
    24,
    9,
    1,
  );
  mecha(
    [
      [-27, 36, 40],
      [-13, 18, 29],
      [13, 13, 15],
      [38, 21, -16],
      [52, 47, -40],
      [57, 78, -39],
      [44, 99, -24],
    ],
    21,
    10,
    1.24,
  );
  mecha(
    [
      [-24, 33, 46],
      [-5, 16, 43],
      [23, 18, 33],
      [47, 31, 7],
      [59, 60, -11],
      [60, 77, -20],
      [53, 99, -12],
    ],
    17,
    10,
    1.15,
  );
  mecha(
    [
      [-23, 39, 50],
      [-10, 24, 52],
      [14, 20, 53],
      [42, 31, 37],
      [56, 56, 16],
      [63, 82, -6],
      [52, 102, -16],
    ],
    16,
    9,
    1.26,
  );
  mecha(
    [
      [-25, 41, 49],
      [-12, 27, 62],
      [11, 31, 61],
      [38, 41, 47],
      [54, 57, 32],
      [61, 81, 8],
      [51, 98, -5],
    ],
    12,
    7.7,
    1.18,
  );
  mecha(
    [
      [-24, 39, 53],
      [-9, 28, 64],
      [9, 36, 64],
      [40, 42, 49],
      [55, 73, 24],
    ],
    7.8,
    5.61,
    1.32,
  );
  mecha(
    [
      [-19, 34, 46],
      [-4, 18, 54],
      [22, 22, 44],
      [46, 35, 26],
      [54, 61, -7],
    ],
    8,
    6.3,
    1.45,
  );
  // Raiz curta de um lado e onda solta do outro.
  mecha(
    [
      [-19, 43, 46],
      [-34, 34, 51],
      [-53, 43, 38],
      [-57, 68, 23],
      [-58, 91, 9],
      [-53, 112, 1],
    ],
    14,
    7,
    1.12,
  );
  mecha(
    [
      [-22, 40, 51],
      [-42, 38, 53],
      [-54, 55, 41],
      [-48, 68, 34],
    ],
    6,
    3,
    1.48,
  );
  // A onda principal faz parte do volume da coroa.
  mecha(
    [
      [-24, 36, 49],
      [-9, 24, 61],
      [12, 30, 65],
      [32, 35, 59],
      [47, 38, 42],
      [53, 51, 34],
    ],
    8.6,
    6.4,
    1.25,
  );
  mecha(
    [
      [-23, 40, 54],
      [-12, 34, 61],
      [6, 44, 64],
      [22, 47, 60],
      [40, 41, 47],
      [47, 58, 31],
    ],
    14,
    8,
    1.18,
  );
  mecha(
    [
      [-22, 39, 52],
      [-11, 34, 64],
      [5, 42, 65],
      [27, 46, 60],
      [44, 48, 44],
    ],
    9,
    5.1,
    1.31,
  );
  grade = solta;
  mecha(
    [
      [-27, 40, 55],
      [-19, 34, 67],
      [-9, 35, 72],
      [6, 42, 77],
      [24, 47, 71],
      [36, 43, 53],
    ],
    4.1,
    3.1,
    1.41,
  );
  mecha(
    [
      [-23, 40, 53],
      [-18, 35, 67],
      [-7, 44, 77],
      [9, 53, 78],
      [21, 55, 74],
      [36, 46, 51],
    ],
    1.7,
    1.34,
    1.43,
  );
  mecha(
    [
      [-25, 37, 52],
      [-42, 41, 57],
      [-50, 55, 51],
      [-52, 59, 41],
      [-53, 63, 37],
    ],
    1.43,
    1.31,
    1.38,
  );
  mecha(
    [
      [-30, 43, 49],
      [-18, 35, 67],
      [-2, 45, 73],
      [14, 51, 73],
      [32, 47, 61],
      [42, 32, 35],
    ],
    10.65,
    6.03,
    1.22,
  );
  mecha(
    [
      [-26, 44, 55],
      [-13, 44, 69],
      [4, 54, 73],
      [20, 57, 68],
      [35, 42, 48],
    ],
    2.6,
    2.15,
    1.32,
  );
}

// Oclusão local em repouso por projeções da malha, sem depender das luzes do visualizador.
function sombrear(root) {
  const partes = root
    .listMeshes()
    .filter((m) => ['cabeca', 'cabelo'].includes(m.getName()))
    .map((m) => m.listPrimitives()[0]);
  const vs = partes.map((p) => p.getAttribute('POSITION').getArray());
  const n = vs.reduce((n, v) => n + v.length / 3, 0),
    oclusao = new Float32Array(n),
    total = new Float32Array(n);
  const D = 384,
    mapa = new Float32Array(D * D),
    idx = new Int32Array(n),
    z = new Float32Array(n);
  for (let k = 0; k < 64; k++) {
    const a = k * 2.39996,
      b = (k + 0.5) / 32 - 1,
      r = sqrt(1 - b * b),
      sx = sin(a),
      cx = cos(a);
    mapa.fill(-Infinity);
    let j = 0;
    for (const pos of vs)
      for (let i = 0; i < pos.length; i += 3, j++) {
        const x = pos[i] * 335,
          y = (pos[i + 1] - 1.51) * 335,
          w = pos[i + 2] * 335;
        const q = x * sx + w * cx;
        const p = (idx[j] = Math.round(D / 2 + x * cx - w * sx) + D * Math.round(D / 2 + y * r - q * b));
        const d = (z[j] = q * r + y * b);
        for (let h = -D; h <= D; h += D)
          for (let l = -1; l <= 1; l++) mapa[p + h + l] = max(mapa[p + h + l], d);
      }
    j = 0;
    for (const parte of partes) {
      const norm = parte.getAttribute('NORMAL').getArray();
      for (let i = 0; i < norm.length; i += 3, j++) {
        const dot = abs((norm[i] * sx + norm[i + 2] * cx) * r + norm[i + 1] * b);
        const delta = mapa[idx[j]] - z[j];
        total[j] += dot;
        if (delta > 3) oclusao[j] += dot * sat(1 - (delta - 3) / 47);
      }
    }
  }
  let j = 0;
  for (const parte of partes) {
    const ehCabelo = parte.getMaterial().getName() === 'cabeloFight';
    const c = parte.getAttribute('COLOR_0').getArray();
    for (let i = 0; i < c.length; i += 3, j++) {
      const t = sat((oclusao[j] / (total[j] || 1)) * 1.0);
      c[i] *= 1 - (ehCabelo ? 0.21 : 0.27) * t;
      c[i + 1] *= 1 - (ehCabelo ? 0.22 : 0.34) * t;
      c[i + 2] *= 1 - (ehCabelo ? 0.26 : 0.4) * t;
    }
  }
}

// Cada cacho usa seções perpendiculares à curva central. A origem fica
// dentro da coroa nas duas posições e a ponta muda de direção ao se soltar.
function arrepiar(grade) {
  const cima = new Vector3(0, -1, 0);
  for (let f = 0; f < 2; f++) {
    const n = f ? 13 : 23;
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * (i + f * 0.42)) / n;
      const dir = new Vector3(sin(a), 0, cos(a)),
        tan = new Vector3(cos(a), 0, -sin(a));
      const fase = i * 2.4 + f;
      const b = f ? 0.61 : 1.14 + 0.44 * sin(a * 0.5) - 0.19 * cos(3 * a);
      const ang = b - 1.06 * max(0, cos(a)) - 0.06;
      const d = dir.clone().multiplyScalar(sin(ang)).addScaledVector(cima, cos(ang));
      const p = dir.clone().multiplyScalar(cos(ang)).addScaledVector(cima, -sin(ang));
      const h = (f ? 89 : 81) * (1 + 0.12 * sin(5 * a + fase));
      const raio = (f ? 13.51 : 13.92) * (1 + 0.25 * cos(fase));
      const largura = i % 3 ? 1 : -1;
      const inicio = dir.clone().multiplyScalar(f ? 16 : 37);
      inicio.y = f ? 38 : 58 + 7 * sin(a / 2);
      const pontos = [
        [0, 0, 0],
        [0.26, -7, 1],
        [0.52, 4, 7],
        [0.77, -1, 11],
        [0.94, 4, 13],
        [1.017, 14, 15],
      ];
      const linha = new CatmullRomCurve3(
        pontos.map(([u, x, z]) =>
          inicio
            .clone()
            .addScaledVector(d, u * h)
            .addScaledVector(p, x * largura)
            .addScaledVector(tan, z * cos(fase) + 10 * u),
        ),
      );
      const N = 32;
      const secoes = Array.from({ length: N + 1 }, (_, j) => {
        const t = linha.getTangentAt(j / N),
          r = new Vector3().crossVectors(t, tan).normalize();
        return [linha.getPointAt(j / N), r, new Vector3().crossVectors(r, t)];
      });
      grade(
        N,
        28,
        (u, v, key) => {
          const t = 2 * PI * v;
          const [centro, r, s] = secoes[Math.round(u * N)];
          const size =
            raio *
            (0.025 + 0.975 * sat(u / 0.245) ** 0.73) *
            (1 - 0.997 * u ** 1.6) *
            (0.985 + 0.033 * sin(6 * t + fase + u * 4) + 0.02 * sin(10 * t - 3 * u));
          const pt = centro
            .clone()
            .addScaledVector(r, size * sin(t))
            .addScaledVector(s, size * cos(t));
          const k = key === 'arrepio' ? 1 : 0.31;
          const luz = 0.67 + 0.14 * sin(5 * t + fase) + 0.06 * cos(9 * t - 2 * u);
          return [pt.x * k, 82 + (pt.y - 82) * k, (pt.z - 29 * u) * k, [luz, luz, luz]];
        },
        true,
      );
    }
  }
}

// Pequenas mechas acompanham as curvas principais e quebram a borda da franja.
function acabamentos(grade) {
  const grupos = [
    [
      [-25, 42, 51],
      [-16, 38, 68],
      [-7, 46, 77],
      [13, 57, 78],
      [27, 54, 70],
      [36, 42, 53],
    ],
    [
      [-27, 44, 50],
      [-21, 39, 65],
      [-6, 44, 78],
      [6, 50, 81],
      [23, 50, 74],
      [35, 44, 54],
    ],
    [
      [-29, 44, 51],
      [-24, 42, 64],
      [-27, 49, 70],
      [-31, 56, 68],
      [-34, 62, 62],
    ],
    [
      [-21, 41, 53],
      [-36, 39, 58],
      [-50, 53, 53],
      [-51, 62, 46],
      [-46, 68, 36],
    ],
    [
      [-24, 35, 49],
      [-9, 22, 61],
      [17, 28, 66],
      [38, 34, 58],
      [55, 48, 36],
      [62, 68, 16],
    ],
    [
      [-23, 45, 47],
      [-15, 47, 66],
      [1, 56, 73],
      [16, 62, 73],
      [29, 55, 65],
      [35, 43, 52],
    ],
  ];
  for (const [j, ps] of grupos.entries()) {
    for (let k = -1; k <= 1; k++) {
      const curva = new CatmullRomCurve3(
        ps.map(
          ([x, y, z], h) =>
            new Vector3(x + k * 0.4, y + k * (1 + 0.39 * cos(h * 2 + j)), z + 0.5 * cos(k + h)),
        ),
      );
      const quadros = curva.computeFrenetFrames(32, false);
      const pontos = curva.getSpacedPoints(32);
      grade(32, 6, (u, v, alvo) => {
        const i = Math.round(u * 32),
          a = 2 * PI * v;
        const r = (0.016 + 0.32 * sin(u * PI) ** 0.82) * (k === 0 ? 1 : 0.53);
        const p = pontos[i]
          .clone()
          .addScaledVector(quadros.normals[i], r * sin(a))
          .addScaledVector(quadros.binormals[i], r * cos(a));
        if (alvo === 'arrepio') p.lerp(new Vector3(0, 50, 0), 0.64);
        const tom = 0.6 + 0.32 * sin(j + 2 * k);
        return [p.x, p.y, p.z, [tom, tom, tom]];
      });
    }
  }
}
