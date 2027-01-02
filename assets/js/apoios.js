// Seções anatômicas de cada apoio. Milímetros no espaço da tampa ou do personagem.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z);
export function apoio(carga, lado = 1) {
  const p = [],
    cores = [],
    indices = [];
  let braco;
  const partes = [];
  function parte(fila, normal, unha = false) {
    const segmento = p.length === 0;
    const curva = new T.CatmullRomCurve3(fila.map(([x, y, z]) => V(x, y, z)));
    const raio = new T.CatmullRomCurve3(
      fila.map(([, , , r, h = r], i) => V(i, r, h)),
      false,
      'catmullrom',
    );
    const n = fila.length * 6,
      m = 24;
    const inicio = p.length / 3;
    if (segmento) braco = { n, m, fila };
    partes.push({ inicio, fim: inicio + (n + 1) * m });
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        d = curva.getTangent(u),
        q = curva.getPoint(u),
        r = raio.getPoint(u);
      const a = normal.clone().projectOnPlane(d).normalize(),
        b = d.clone().cross(a);
      for (let j = 0; j < m; j++) {
        const v = (j * 2 * Math.PI) / m,
          x = Math.cos(v),
          y = Math.sin(v);
        const pos = q
          .clone()
          .addScaledVector(a, x * r.y)
          .addScaledVector(b, y * r.z);
        // A polpa se achata no contato, sem atravessar a tampa.
        if (carga === true && (unha || (segmento && pos.x < 180)) && pos.z < 260.5) {
          // Não invade a mesa nem a parte inferior do chassi.
          pos.y = unha && normal.y > 0 ? Math.max(8.8, pos.y) : Math.min(-22.5, pos.y);
        }
        if (!carga) {
          const distal = T.MathUtils.smoothstep(pos.z, 432, 626);
          pos.x += distal * ((lado > 0 ? -1 : 1) * 9 - 0.032 * (pos.x - 103));
          pos.z += lado * (pos.x - 130) * 0.255 * distal;
          pos.y = 76.2 + Math.max(0, pos.y - 75.8);
        }
        p.push(pos.x * 0.001, pos.y * 0.001, pos.z * 0.001);
        const face = T.MathUtils.smoothstep(x, -0.86, 0.98);
        const sulco = 0.091 * Math.exp(-(((u - 0.36) / 0.12) ** 2)) * (1 - x * x);
        const clara = unha
          ? 0.108 * T.MathUtils.smoothstep(x, 0.48, 0.88) * Math.exp(-(((u - 0.765) / 0.108) ** 4))
          : 0;
        const l =
          (segmento ? 0.89 : 0.78) +
          (segmento ? 0.11 : 0.22) * face -
          sulco * (unha ? 1 : 0.25) -
          (unha ? 0.152 * (1 - x * x) * Math.sin(Math.PI * u) : 0) +
          0.77 * clara +
          0.008 * Math.sin(32 * i + 18 * j);
        if (carga === 'defesa') cores.push(0.89 * l, 0.342 * l + 0.11 * clara, 0.191 * l + 0.12 * clara);
        else
          cores.push(
            (0.86 + 0.042 * u) * l,
            (0.367 - 0.012 * u) * l + 0.21 * clara,
            0.217 * l + 0.27 * clara,
          );
        if (i === n) continue;
        const k = inicio + i * m + j,
          h = inicio + i * m + ((j + 1) % m);
        indices.push(k, h, k + m, h, h + m, k + m);
      }
    }
  }
  const up = V(0, 1, 0);
  if (carga === 'defesa') {
    // Uma palma na borda do teclado. O polegar encosta no verso
    // e os demais dedos viram sobre o tampo.
    const lateral = V(1, 0, 0);
    parte(
      [
        [102, -465, 12, 9],
        [129, -391, -31, 32, 34],
        [154, -326, -64, 42, 45],
        [173, -257, -82, 43, 47],
        [182, -182, -82, 41, 44],
        [188, -115, -68, 36, 40],
        [193, -72, -62, 37, 40],
        [198, -41, -62, 38, 44],
        [201, -29, -62, 33, 48],
        [205, 2, -62, 30, 58],
        [201, 21, -62, 27, 58],
        [195, 32, -62, 9, 43],
      ],
      lateral,
    );
    for (const [z, r, x] of [
      [-108, 13.6, 153],
      [-76, 14.4, 136],
      [-45, 13.8, 142],
      [-16, 12.3, 161],
    ]) {
      parte(
        [
          [204, -9, z, 7],
          [211, 10, z, r + 4, r + 4],
          [202, 28, z, r + 3],
          [183, 40 + (r - 14) * 1.3, z, r + 1.3, r + 1.5],
          [x + 10, 28 + r, z + 0.024 * (z + 45), r + 0.4, r + 0.35],
          [x, 29.4 + r, z, r * 0.88, r * 0.85],
          [x - 6, 29 + r, z, r * 0.57],
          [x - 8, 29 + r, z, 0.5],
        ],
        up,
        true,
      );
    }
    parte(
      [
        [204, -7, -62, 4],
        [201, -25, -52, 23, 30],
        [192, -31, -38, 23, 28],
        [175, -32, -20, 23, 28],
        [155, -35, -3, 19, 21],
        [141, -30, 7, 17, 18],
        [131, -30, 13, 14, 15],
        [121, -29, 17, 0.25],
      ],
      V(0, -1, 0),
      true,
    );
  } else if (!carga) {
    parte(
      [
        [177, 666, 296, 6],
        [183, 549, 278, 41, 42],
        [202, 468, 292, 56, 56],
        [196, 385, 308, 58, 58],
        [168, 317, 351, 57, 56],
        [157, 232, 395, 52, 49],
        [152, 184, 427, 47, 49],
        [147, 142, 454, 53, 62],
        [136, 116, 516, 40, 79],
        [137, 111, 548, 35, 72],
        [135, 108, 571, 4, 55],
      ],
      up,
    );
    for (const [x, dx, z, r] of [
      [86, -11, 632, 19],
      [119, -9, 647, 20],
      [158, 4, 637, 18.7],
      [192, 16, 611, 16],
    ]) {
      parte(
        [
          [x, 117, 508, 3],
          [x, 113, 535, r + 5],
          [x + dx * 0.24, 118 + (r - 19) * 1.1, 562, r + 2.5],
          [x + dx * 0.7, 107 + (r - 18), z - 34, r - 1.7],
          [x + dx, 75.4 + r, z - 17, r - 0.23],
          [x + dx, 75.4 + r, z - 7, r * 0.83],
          [x + dx, 76 + r, z - 1, r * 0.48],
          [x + dx, 77 + r, z + 3, 0.2],
        ],
        up,
        true,
      );
    }
    parte(
      [
        [122, 122, 451, 5],
        [98, 124, 483, 30],
        [72, 111, 513, 25],
        [47, 99, 540, 22],
        [20, 92, 551, 18],
        [10, 93, 555, 13],
        [4, 94, 557, 0.2],
      ],
      up,
      true,
    );
  } else {
    const frente = V(0, 0, 1);
    parte(
      [
        [607, -215, 213, 12],
        [526, -214, 226, 34, 39],
        [440, -213, 243, 43, 45],
        [348, -184, 267, 48, 51],
        [275, -125, 279, 47, 52],
        [196, -83, 280, 43, 45],
        [125, -52, 279, 38, 40],
        [84, -41, 280, 37, 40],
        [56, -31, 280, 42, 40],
        [24, -38, 268, 32, 35],
        [-5, -38, 259, 7, 16],
      ],
      frente,
    );
    parte(
      [
        [72, -26, 276, 5],
        [59, -3, 288, 28],
        [34, 15, 271, 20],
        [11, 23, 259, 16],
        [-10, 18, 246, 12],
        [-21, 17, 241, 0.2],
      ],
      up,
      true,
    );
    for (const [x, r, z] of [
      [9, 14, 161],
      [45, 15, 139],
      [83, 14, 162],
      [117, 12, 184],
    ]) {
      parte(
        [
          [x, -29, 287, 5],
          [x, -42, 272, r + 5],
          [x - 8, -42, 243, r + 1],
          [x - 14, -42, 210, r + 0.4],
          [x - 19, -22 - r, z + 15, r],
          [x - 20, -23 - r, z, 0.25],
        ],
        V(0, -1, 0),
        true,
      );
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight=mix(diffuseColor.rgb,outgoingLight,${carga === 'defesa' ? '.55' : '.59'});\n#include <opaque_fragment>`,
    );
  };
  const mesh = new T.Mesh(geo, mat);
  mesh.userData.partes = partes;
  {
    // Do ombro à mão, uma única superfície. A cada quadro a raiz
    // acompanha o osso e a extremidade segue as coordenadas do apoio.
    const { fila, m, n } = braco,
      P = geo.attributes.position;
    const base = P.array.slice(0, (n + 1) * m * 3);
    const origem = V(...fila[0]),
      ax = V(0, 0, 0);
    mesh.encaixar = (ombro) => {
      const delta = ombro.clone().multiplyScalar(1000).sub(origem);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const w = 1 - T.MathUtils.smoothstep(t, 0.012, 0.47);
        if (!w) break;
        for (let j = 0; j < m; j++) {
          const k = i * m + j;
          ax.fromArray(base, k * 3).addScaledVector(delta, 0.001 * w);
          P.setXYZ(k, ax.x, ax.y, ax.z);
        }
      }
      P.needsUpdate = true;
      geo.computeVertexNormals();
    };
    mesh.frustumCulled = false;
  }
  return mesh;
}
