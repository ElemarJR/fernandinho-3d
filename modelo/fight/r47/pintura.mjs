// Pele: a cor vem da ficha, de frente e de lado, sem olho, boca, sobrancelha, cabelo e fundo. O que a ficha não mostra é completado com a pele vizinha.
import { limita, S, mix } from './base.mjs';
const K = 0.002705,
  CHAO = 710; // metros por pixel e linha do piso na ficha
export const VISTA = {
  frente: { cx: 281, s: 1 },
  lado: { cx: 1343, s: -1 },
  meio: { cx: 823, s: 1 },
  costas: { cx: 1881, s: -1 },
};
export function foto(img, vista, vale) {
  // recorte da ficha com os buracos preenchidos pela pele em volta, sem degrau
  const { W, H, d } = img,
    { cx, s } = VISTA[vista],
    x0 = cx - 200,
    w = 400,
    h = 400,
    ok = new Uint8Array(w * h),
    c = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x + x0;
      if (px < 0 || px >= W || y >= H) continue;
      const i = 3 * (y * W + px),
        cor = [d[i], d[i + 1], d[i + 2]];
      if (vale((px - cx) * K * s, (CHAO - y) * K, cor)) {
        ok[y * w + x] = 1;
        c.set(cor, 3 * (y * w + x));
      }
    }
  for (let r = 0; r < 2; r++) {
    const q = ok.slice();
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (q[i] && !(q[i - 1] && q[i + 1] && q[i - w] && q[i + w])) ok[i] = 0;
      }
  } // a beirada traz cor do vizinho
  const m = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < w * h; i++)
    if (ok[i]) {
      n++;
      for (let k = 0; k < 3; k++) m[k] += c[3 * i + k];
    }
  for (let i = 0; i < w * h; i++) if (!ok[i]) for (let k = 0; k < 3; k++) c[3 * i + k] = m[k] / n;
  const falta = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (!ok[y * w + x]) falta.push(y * w + x);
  for (let r = 0; r < 220; r++)
    for (const i of falta) {
      for (let k = 0; k < 3; k++) {
        const o = 3 * i + k,
          v = (c[o - 3] + c[o + 3] + c[o - 3 * w] + c[o + 3 * w]) / 4;
        c[o] += 1.85 * (v - c[o]);
      }
    }
  for (let r = 0; r < 2; r++) {
    const q = c.slice();
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++)
        for (let k = 0; k < 3; k++) {
          const o = 3 * (y * w + x) + k;
          c[o] =
            (4 * q[o] +
              2 * (q[o - 3] + q[o + 3] + q[o - 3 * w] + q[o + 3 * w]) +
              q[o - 3 - 3 * w] +
              q[o + 3 - 3 * w] +
              q[o - 3 + 3 * w] +
              q[o + 3 + 3 * w]) /
            16;
        }
  }
  return (u, v) => {
    const X = limita(u / K / s + cx - x0, 1, w - 2.001),
      Y = limita(CHAO - v / K, 1, h - 2.001),
      i = X | 0,
      j = Y | 0,
      fx = X - i,
      fy = Y - j;
    return [0, 1, 2].map((k) => {
      const o = 3 * (j * w + i) + k;
      return mix(mix(c[o], c[o + 3], fx), mix(c[o + 3 * w], c[o + 3 * w + 3], fx), fy);
    });
  };
}
// percorre os pontos da textura que a malha ocupa: f(x, y, triângulo, pesos)
export function pontos(UV, I, W, H, f) {
  for (let t = 0; t < I.length; t += 3) {
    const q = [0, 1, 2].map((k) => [UV[2 * I[t + k]] * W - 0.5, UV[2 * I[t + k] + 1] * H - 0.5]),
      [a, b, c] = q,
      D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(D) < 1e-9) continue;
    for (
      let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1])));
      y <= Math.min(H - 1, Math.max(a[1], b[1], c[1]));
      y++
    )
      for (
        let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0])));
        x <= Math.min(W - 1, Math.max(a[0], b[0], c[0]));
        x++
      ) {
        const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D,
          r = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D;
        if (s < -1e-3 || r < -1e-3 || s + r > 1.001) continue;
        f(x, y, t, [1 - s - r, s, r]);
      }
  }
}
export function vazar(T, cheio, W, H, n = 10) {
  // estende a borda para o filtro da textura não puxar o fundo
  for (let r = 0; r < n; r++) {
    const novo = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (cheio[i]) continue;
        const s = [0, 0, 0];
        let c = 0;
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const X = x + a,
            Y = y + b;
          if (X < 0 || Y < 0 || X >= W || Y >= H || !cheio[Y * W + X]) continue;
          const j = 3 * (Y * W + X);
          s[0] += T[j];
          s[1] += T[j + 1];
          s[2] += T[j + 2];
          c++;
        }
        if (c) novo.push([i, s.map((v) => v / c)]);
      }
    for (const [i, s] of novo) {
      T.set(s, 3 * i);
      cheio[i] = 1;
    }
  }
}
export const mistura = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
