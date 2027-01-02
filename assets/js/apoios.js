// Seções anatômicas de cada apoio. Milímetros no espaço da tampa ou do personagem.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z);
export function apoio(carga) {
  const p = [],
    cores = [],
    indices = [];
  function parte(fila, normal, unha = false) {
    const curva = new T.CatmullRomCurve3(fila.map(([x, y, z]) => V(x, y, z)));
    const raio = new T.CatmullRomCurve3(
      fila.map(([, , , r, h = r], i) => V(i, r, h)),
      false,
      'catmullrom',
    );
    const n = fila.length * 6,
      m = 24;
    const inicio = p.length / 3;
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
        p.push(pos.x * 0.001, pos.y * 0.001, pos.z * 0.001);
        const face = T.MathUtils.smoothstep(x, -0.65, 0.86);
        const sulco = 0.152 * Math.exp(-(((u - 0.36) / 0.12) ** 2)) * (1 - x * x);
        const clara = unha
          ? 0.108 * T.MathUtils.smoothstep(x, 0.48, 0.88) * Math.exp(-(((u - 0.765) / 0.108) ** 4))
          : 0;
        const l =
          0.57 +
          0.43 * face -
          sulco * (unha ? 1 : 0.25) -
          (unha ? 0.19 * (1 - x * x) * Math.sin(Math.PI * u) : 0) +
          0.43 * clara +
          0.017 * Math.sin(32 * i + 18 * j);
        if (carga === 'defesa') cores.push(0.93 * l, 0.35 * l + 0.11 * clara, 0.164 * l + 0.12 * clara);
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
        [182, -135, -58, 8],
        [191, -98, -63, 27, 29],
        [194, -72, -62, 36, 40],
        [198, -41, -62, 38, 44],
        [201, -29, -62, 33, 48],
        [204, 2, -62, 31, 59],
        [201, 21, -62, 25, 58],
        [191, 34, -62, 10, 47],
      ],
      lateral,
    );
    for (const [z, r, x] of [
      [-105, 15, 146],
      [-76, 16, 136],
      [-46, 15, 139],
      [-20, 13, 151],
    ]) {
      parte(
        [
          [204, -9, z, 7],
          [211, 10, z, r + 5, r + 6],
          [202, 28, z, r + 3],
          [180, 41, z, r + 2, r + 4],
          [x + 9, 27 + r, z, r, r + 1.2],
          [x, 28 + r, z, r * 0.83, r + 0.2],
          [x - 6, 29 + r, z, 0.3],
        ],
        up,
        true,
      );
    }
    parte(
      [
        [205, -8, -62, 5],
        [202, -26, -53, 27, 35],
        [192, -34, -38, 24, 36],
        [175, -35, -20, 22, 29],
        [155, -35, -3, 19, 21],
        [141, -34, 10, 17, 18],
        [131, -33, 17, 14, 15],
        [124, -31, 21, 0.25],
      ],
      V(0, -1, 0),
      true,
    );
  } else if (!carga) {
    parte(
      [
        [155, 293, 359, 18],
        [155, 241, 389, 47, 43],
        [152, 187, 419, 48, 48],
        [147, 142, 454, 50, 59],
        [136, 114, 516, 40, 83],
        [138, 110, 548, 35, 78],
        [135, 108, 571, 4, 55],
      ],
      up,
    );
    for (const [x, dx, z, r] of [
      [86, -11, 632, 19],
      [121, -4, 647, 20],
      [158, 6, 637, 18.7],
      [192, 16, 611, 16],
    ]) {
      parte(
        [
          [x, 117, 508, 3],
          [x, 113, 535, r + 5],
          [x + dx * 0.33, 115, 563, r + 2],
          [x + dx * 0.68, 105, z - 31, r - 0.5],
          [x + dx, 74 + r, z - 14, r],
          [x + dx, 74 + r, z - 6, r * 0.86],
          [x + dx, 74 + r, z - 1, r * 0.56],
          [x + dx, 74 + r, z + 2, 0.35],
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
        [22, 95, 551, 17],
        [11, 95, 554, 12],
        [6, 95, 554, 0.2],
      ],
      up,
      true,
    );
  } else {
    const frente = V(0, 0, 1);
    parte(
      [
        [308, -113, 253, 10],
        [268, -97, 256, 32, 34],
        [237, -84, 263, 41, 43],
        [198, -67, 270, 48, 47],
        [148, -45, 274, 43, 44],
        [99, -35, 278, 39, 40],
        [56, -24, 277, 42, 42],
        [24, -27, 267, 36, 34],
        [-2, -33, 261, 10, 21],
      ],
      frente,
    );
    parte(
      [
        [72, -26, 276, 5],
        [56, -3, 282, 28],
        [34, 13, 270, 21],
        [13, 22, 254, 19],
        [1, 24, 237, 14],
        [-8, 23, 230, 0.2],
      ],
      up,
      true,
    );
    for (const [x, r, z] of [
      [18, 16, 148],
      [48, 17, 143],
      [79, 16, 159],
      [107, 14, 172],
    ]) {
      parte(
        [
          [x, -26, 297, 3],
          [x, -42, 272, r + 5],
          [x - 8, -44, 243, r + 4],
          [x - 17, -40, 202, r + 1],
          [x - 22, -22 - r, z + 15, r],
          [x - 23, -22 - r, z, 0.25],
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
      `outgoingLight=mix(diffuseColor.rgb,outgoingLight,${carga === 'defesa' ? '.65' : '.68'});\n#include <opaque_fragment>`,
    );
  };
  return new T.Mesh(geo, mat);
}
