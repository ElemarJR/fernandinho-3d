// Cabelo da R45: mechas grossas e afiladas, que nascem na risca e seguem o caminho da ficha. Por baixo, uma calota escura fecha os vãos.
// Cada mecha é uma peça inteira. No arrepio ela se ergue pela raiz, em chama, como no choque da ficha.
import { limita, S, mix, som, sub, vez, esc, cruz, tam, uni, entre, ale, linear, curva, normais } from './base.mjs';
export const CENTRO = [0, 1.45, 0];
const G = Math.PI / 180, dir = ([az, el]) => [Math.sin(az * G) * Math.cos(el * G), Math.sin(el * G), Math.cos(az * G) * Math.cos(el * G)];

// Caminhos da ficha, em graus: azimute (0 é a testa, + é a esquerda dele) e elevação. A risca fica do lado direito dele.
const MEIO_NUCA = [[-175, 72], [163, 54], [-171, 26], [173, -12], [180, -62]]; // o S do redemoinho
const ESQUERDA = [ // da franja até o meio da nuca, passando pelo lado esquerdo. As laterais correm para trás
  [[-27, 51], [-13, 40], [4, 31], [21, 31], [37, 42]],
  [[-28, 56], [-8, 47], [13, 39], [34, 38], [56, 45]],
  [[-29, 62], [-2, 56], [28, 49], [56, 43], [82, 37]],
  [[-32, 68], [5, 65], [42, 57], [72, 47], [96, 31], [116, 8]],
  [[-36, 70], [15, 71], [64, 61], [97, 47], [119, 23], [130, -8], [135, -27]],
  [[-60, 77], [55, 79], [103, 65], [128, 45], [142, 14], [151, -20], [155, -45]],
  [[-115, 80], [112, 76], [140, 57], [152, 30], [165, -4], [167, -36], [173, -58]],
  MEIO_NUCA,
];
const DIREITA = [ // da têmpora direita até o meio da nuca
  [[-25, 45], [-37, 42], [-52, 36], [-67, 28], [-82, 17]],
  [[-26, 50], [-45, 50], [-67, 43], [-89, 28], [-107, 7]],
  [[-28, 57], [-55, 60], [-87, 51], [-111, 30], [-125, 2], [-130, -26]],
  [[-36, 66], [-75, 69], [-113, 56], [-135, 30], [-146, -4], [-152, -43]],
  [[-62, 75], [-118, 74], [-146, 53], [-152, 24], [-168, -12], [-171, -56]],
  MEIO_NUCA.map(([az, el]) => [az > 0 ? az - 360 : az, el]),
];
const TEMPORA = [ // mechas curtas que nascem na têmpora: costeleta, volta da orelha e lateral
  [[70, 46], [77, 33], [82, 16], [84, -1], [85, -13]],
  [[73, 50], [83, 38], [90, 19], [93, 1], [94, -12]],
  [[74, 54], [92, 42], [105, 26], [112, 12], [116, 3]],
  [[78, 58], [101, 46], [117, 26], [125, 2], [129, -26]],
], TEMPORA_D = TEMPORA.map((g) => g.map(([az, el], i) => [-az, el - (i ? 0 : 3)]));
const guia = (fam, u, t) => uni(curva(fam.map((g) => uni(curva(g.map(dir), t))), u / (fam.length - 1)));

// Borda do cabelo sobre a pele: elevação mínima em cada azimute
const BORDA = [[0, 52], [30, 52], [58, 49], [72, 38], [80, 14], [82, -12], [94, -12], [99, 3], [110, 5], [118, -8], [121, -30], [140, -48], [180, -57]];
export function borda(az) { const a = Math.abs(az); let i = 1; while (i < BORDA.length - 1 && a > BORDA[i][0]) i++; const [p, q] = [BORDA[i - 1], BORDA[i]]; return mix(p[1], q[1], S(0, 1, (a - p[0]) / (q[0] - p[0]))); }

// cores da ficha, da fenda entre as mechas ao topo iluminado
const FENDA = linear(0x2e1a10), MEIO = linear(0x7a4d33), CLARO = linear(0xc48d68), PONTA = linear(0xdcab84);

// raio(d): envelope de fora do cabelo na direção d. pele(d): raio da cabeça.
export function criarCabelo({ raio: bruto, pele }) {
  // medidas da ficha: meia largura, frente, costas e topo. O envelope não passa delas
  const menor = (a, b) => { const k = 0.035, h = limita(0.5 + (b - a) / (2 * k)); return mix(b, a, h) - k * h * (1 - h); };
  const raio = (d) => { let r = bruto(d) + 0.006; for (const [v, m] of [[Math.abs(d[0]), 0.312], [d[2], 0.325], [-d[2], 0.392], [d[1], 0.452]]) if (v > 0.05) r = menor(r, m / v); return r * (1 - 0.1 * S(0.12, 0.45, -d[0]) * S(0.35, 0.7, d[1]) * S(-0.5, 0.2, d[2])); }; // o lado da risca é mais baixo
  const nuca = (d) => S(-0.32, -0.55, d[2] / (Math.hypot(d[0], d[2]) || 1)); // 0 nos lados, 1 atrás: ali o cabelo não encosta no pescoço
  const P = [], A = [], C = [], UV = [], I = [];
  const ponto = (p, a, c, uv) => { P.push(...p); A.push(...a); C.push(...c); UV.push(...uv); return P.length / 3 - 1; };

  // ---- calota
  {
    const NA = 72, NE = 22, id = [];
    for (let j = 0; j <= NE; j++) for (let i = 0; i < NA; i++) {
      const az = -180 + (360 * i) / NA, b = borda(az), k = j / NE, el = mix(b, 90, k), d = dir([az, el]), r0 = pele(d), r1 = raio(d) - 0.034, rb = mix(r0 + 0.001, raio(d) - 0.05, nuca(d)),
        r = mix(rb, Math.max(r0 + 0.004, r1), S(0, 0.22, k)), fio = 0.8 + 0.4 * ale(i * 3.1), c = vez(entre(FENDA, MEIO, 0.75 * S(0, 0.5, k) + 0.2), fio), p = som(CENTRO, d, r);
      id.push(ponto(p, som(p, d, 0.012 * S(0.1, 0.4, k)), c, [i / 18, k * 2]));
    }
    for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = id[j * NA + i], b = id[j * NA + ((i + 1) % NA)], c = id[(j + 1) * NA + i], e = id[(j + 1) * NA + ((i + 1) % NA)]; I.push(a, b, c, b, e, c); }
  }

  // ---- mechas
  const TOPO = 11, BAIXO = 3, N = TOPO + BAIXO;
  let sem = 1;
  // caminho da mecha no arrepio: solta do couro no ponto dado e sobe em chama, para fora e para trás
  function chama(dm, R, voo, ANEIS) {
    const pm = som(CENTRO, dm, Math.max(pele(dm), raio(dm) - 0.05)), fora = uni(som(som(dm, [0, 0.5, -0.42], 0.62), [R[0] - 0.5, R[1] - 0.5, R[2] - 0.5], 0.42)),
      lat0 = uni(cruz(fora, Math.abs(fora[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), lat = vez(lat0, esc(cruz(lat0, fora), [dm[0], 0.2, dm[2]]) < 0 ? -1 : 1), cima = cruz(lat, fora), compr = (0.16 + 0.13 * R[3]) * voo, eixoA = [];
    for (let i = 0; i <= ANEIS; i++) { const t = i / ANEIS, w = Math.sin(t * 5.2 + R[2] * 6.28) - Math.sin(R[2] * 6.28); eixoA.push(som(som(som(pm, fora, t * compr), lat, w * 0.034 * t ** 0.8), cima, 0.03 * t * t + 0.012 * Math.cos(t * 4.4 + R[1] * 5))); }
    return { eixoA, lat, cima };
  }
  const pinta = (luz, t, R, y, tom) => { const claro = luz * mix(0.55, 1, S(0, 0.2, t)); return vez(entre(entre(FENDA, MEIO, S(0, 0.55, claro)), entre(CLARO, PONTA, S(0.4, 0.9, t)), S(0.45, 1, claro) * (0.66 + 0.34 * R[3])), (1 + tom + (R[1] - 0.5) * 0.2) * mix(0.38, 1.12, S(-0.24, 0.27, y - CENTRO[1]))); };
  // Gomos: mechas vizinhas dividem a mesma fronteira, então uma nunca atravessa a outra. cortes: fronteiras, em unidades de guia
  function gomos({ fam, cortes, fundo = 0.012, gordo = 0.3, tom = 0, voo = 1, curvas = 0.1, fase = 0, ponta = 0.16, cheio = 0.03, raiz: desce = 0.012, solta = 0 }) {
    const NT = 30, NS = 13;
    for (let k = 0; k + 1 < cortes.length; k++) {
      const s = sem++, R = [ale(s), ale(s + 0.31), ale(s + 0.57), ale(s + 0.83)], fim = mix(0.93, 1, R[2]), id = [], crista = (R[0] - 0.5) * 0.5, fr = (q, t) => cortes[q] + curvas * Math.sin(t * 5.4 + fase + q * 0.7) * S(0.05, 0.4, t) * (q === 0 || q === cortes.length - 1 ? 0 : 1);
      const { eixoA, cima } = chama(guia(fam, (cortes[k] + cortes[k + 1]) / 2, mix(0.35, 0.92, R[1])), R, voo, NT);
      for (let i = 0; i <= NT; i++) {
        const t = i / NT, tt = t * fim, a = fr(k, tt), b = fr(k + 1, tt), fecha = 1 - S(1 - ponta, 1, t) * 0.92, m = mix(a, b, 0.5 + crista * 0.3), A = guia(fam, a, tt), B = guia(fam, b, tt), larg = tam(sub(A, B)) * 0.38, H = Math.min(cheio, larg * gordo) * mix(0.55, 1, S(0, 0.25, t)) * mix(1, 0.35, S(0.75, 1, t));
        const tA = uni(sub(eixoA[Math.min(NT, i + 1)], eixoA[Math.max(0, i - 1)])), nA = uni(sub(cima, vez(tA, esc(cima, tA)))), bA = cruz(tA, nA), wA = 0.058 * mix(0.8, 1, S(0, 0.3, t)) * (1 - S(0.45, 1, t) * 0.97);
        for (let j = 0; j < NS; j++) {
          const x = -1 + (2 * j) / (NS - 1), xx = x * 1.04, uu = mix(m, mix(a, b, (xx + 1) / 2), fecha), d = guia(fam, uu, tt), z = (x - crista) / (1 + Math.abs(crista) * Math.sign(x - crista) * -Math.sign(crista || 1)), dorso = Math.max(0, 1 - Math.abs(z) ** 2.3) ** 0.8, fio = 0.09 * Math.cos(x * 8 + R[2] * 4 + t * 2.4), r0 = pele(d), fora = raio(d) - fundo - cheio * 0.8,
            pousa = S(0.66, 1, t), base = Math.max(r0 + 0.003, mix(mix(fora - (typeof desce === 'function' ? desce(uu) : desce), fora, S(0, 0.25, t)), mix(r0 + 0.005, fora - 0.016, Math.max(solta, nuca(d))), pousa * 0.92)), nasce = 1 - S(0, 0.085, t), r = Math.max(r0 + 0.002, base + H * dorso * (1 + fio) * (1 - nasce) - (Math.abs(x) > 0.99 ? 0.012 : 0) - 0.05 * nasce);
          const p = som(CENTRO, d, r), pa = som(som(eixoA[i], bA, (x * wA) / 2), nA, (dorso - 0.3) * wA * 0.36), luz = limita(dorso * (0.88 + 1.5 * fio) + 0.05);
          id.push(ponto(p, pa, pinta(luz, t, R, p[1], tom), [R[0] * 4 + x * mix(0.05, larg, 0.8) * 2.2, R[2] * 3 + t * 1.4]));
        }
      }
      for (let i = 0; i < NT; i++) for (let j = 0; j < NS - 1; j++) { const a = id[i * NS + j], b = id[i * NS + j + 1], c = id[(i + 1) * NS + j], e = id[(i + 1) * NS + j + 1]; if (sentido(a, b, c)) I.push(a, b, c, b, e, c); else I.push(a, c, b, b, c, e); }
    }
  }
  // a face olha sempre para fora da cabeça
  const sentido = (a, b, c) => { const q = (i) => P.slice(3 * i, 3 * i + 3), A = q(a); return esc(cruz(sub(q(b), A), sub(q(c), A)), sub(A, CENTRO)) > 0; };
  function mecha({ fam, u, larg, fundo = 0.006, ini = 0, fim = 1, grosso = 0.42, tomba = 0.3, tom = 0, solta = 0, voo = 1, onda = 0.006, pontuda = 1, ANEIS = 22, sobe }) {
    const s = sem++, R = [ale(s), ale(s + 0.31), ale(s + 0.57), ale(s + 0.83)], eixo = [];
    for (let i = 0; i <= ANEIS; i++) {
      const t = i / ANEIS, tt = mix(ini, fim, t), d = guia(fam, u, tt), r0 = pele(d), fora = raio(d) - fundo - larg * grosso * 0.72,
        alto = S(0, 0.3, t), pousa = (1 - solta) * S(0.62, 1, t),
        r = Math.max(r0 + 0.004, mix(mix(fora - 0.03, fora, alto), mix(r0 + 0.008, fora - 0.02, nuca(d)), pousa * 0.9));
      eixo.push(som(CENTRO, d, r));
    }
    const lados = eixo.map((p, i) => { const t = uni(sub(eixo[Math.min(ANEIS, i + 1)], eixo[Math.max(0, i - 1)])), n0 = uni(sub(p, CENTRO)), n = uni(som(n0, t, -esc(n0, t))); return { t, n, b: cruz(t, n) }; });
    for (let i = 0; i <= ANEIS; i++) { const w = Math.sin((i / ANEIS) * Math.PI * (1.6 + R[0]) + R[1] * 6.28) * onda * S(0, 0.3, i / ANEIS); eixo[i] = som(eixo[i], lados[i].b, w); }
    const { eixoA, lat, cima } = chama(guia(fam, u, mix(ini, fim, mix(0.3, 0.9, R[1]))), R, voo, ANEIS);
    const id = [];
    for (let i = 0; i <= ANEIS; i++) {
      const t = i / ANEIS, { n, b } = lados[i], w = larg * mix(0.06, 1, S(0, 0.26, t)) * (1 - pontuda * S(0.55, 1, t) ** 1.25 * 0.97) * (1 + 0.08 * Math.sin(t * 9 + R[0] * 6)), h = w * grosso * mix(0.8, 1, S(0, 0.4, t)),
        inc = tomba * (1 - 0.6 * S(0.6, 1, t)), nn = som(vez(n, Math.cos(inc)), b, Math.sin(inc)), bb = som(vez(b, Math.cos(inc)), n, -Math.sin(inc)),
        tA = uni(sub(eixoA[Math.min(ANEIS, i + 1)], eixoA[Math.max(0, i - 1)])), nA0 = uni(sub(cima, vez(tA, esc(cima, tA)))), bA = cruz(tA, nA0), wA = Math.min(w, larg) * mix(0.7, 0.62, t);
      for (let j = 0; j < N; j++) {
        let x, y, m;
        if (j < TOPO) { const q = j / (TOPO - 1); x = -Math.cos(q * Math.PI); m = Math.sin(q * Math.PI); y = m ** 0.75 * (1 + 0.1 * Math.cos(x * 7.2 + R[2] * 3 + t * 2)); } // dorso com dois ou três gomos
        else { const q = (j - TOPO + 1) / (BAIXO + 1); x = Math.cos(q * Math.PI); m = Math.sin(q * Math.PI); y = -0.45 * m; }
        const p = som(som(eixo[i], bb, (x * w) / 2), nn, y * h), a = som(som(eixoA[i], bA, (x * wA) / 2), nA0, y * wA * 0.4);
        const luz = limita(j < TOPO ? m ** 0.8 * (0.86 + 0.14 * Math.cos(x * 7.2 + R[2] * 3 + t * 2)) : 0.08);
        id.push(ponto(p, a, pinta(luz, t, R, sobe ?? eixo[i][1], tom), [R[0] * 4 + x * w * 2.4, R[2] * 3 + t * 1.4]));
      }
    }
    for (let i = 0; i < ANEIS; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N, a = id[i * N + j], b2 = id[i * N + k], c = id[(i + 1) * N + j], e = id[(i + 1) * N + k]; I.push(a, b2, c, b2, e, c); }
  }
  // de baixo para cima: têmporas, gomos dos lados e da nuca, mechas soltas que quebram a repetição e, por último, a franja
  for (const [fam, sinal, tem, cortes] of [[ESQUERDA, 1, TEMPORA, [1.8, 2.5, 3.05, 3.6, 4.15, 4.7, 5.25, 5.85, 6.4, 7]], [DIREITA, -1, TEMPORA_D, [0, 1.05, 1.75, 2.4, 2.9, 3.4, 3.9, 4.4, 5]]]) {
    gomos({ fam: tem, cortes: [-0.1, 1.35, 3], fundo: 0.016, tom: -0.1, voo: 0.7, curvas: 0.04, ponta: 0.07, cheio: 0.02, gordo: 0.24 });
    gomos({ fam, cortes, fundo: sinal > 0 ? -0.004 : 0.004, raiz: sinal > 0 ? 0.004 : 0.016, voo: 1.05, curvas: 0.15, fase: sinal > 0 ? 0.4 : 1.3, cheio: 0.034, gordo: 0.42 });
    for (const [u, ini, fim, larg] of sinal > 0 ? [[4.4, 0.2, 0.86, 0.11], [5.5, 0.16, 0.72, 0.12]] : [[2.3, 0.18, 0.8, 0.1], [3.4, 0.24, 0.84, 0.11]])
      mecha({ fam, u, ini, fim, larg, fundo: -0.012, grosso: 0.34, tomba: sinal * 0.12, tom: 0.08, voo: 1.2, onda: 0.016 });
    // escondidas sob a calota: só aparecem no arrepio, para a chama ficar cheia
    for (let k = 0; k < 22; k++) mecha({ fam, u: (k / 21) * (fam.length - 1), ini: 0.1, fim: 0.95, larg: 0.07, fundo: 0.05, voo: 0.85 + 0.5 * ale(k + 90), ANEIS: 12, sobe: 1.62, tom: 0.05 });
  }
  // franja: forro por baixo e três gomos em S que passam por cima da testa sem encostar nela
  for (const [u, larg, fundo, fim] of [[0.12, 0.1, 0.016, 0.93], [0.7, 0.12, 0.016, 0.95], [1.4, 0.13, 0.018, 0.95]]) mecha({ fam: ESQUERDA, u, larg, fundo, fim, tom: -0.2, solta: 1, tomba: 0.1, voo: 1.1, grosso: 0.36 });
  gomos({ fam: ESQUERDA, cortes: [-0.05, 0.55, 1.2, 1.9], fundo: -0.012, raiz: 0.006, voo: 1.2, curvas: 0.1, fase: 0.2, cheio: 0.036, gordo: 0.5, solta: 1, tom: 0.05 });
  for (const [u, ini, fim, larg] of [[0.5, 0.05, 0.9, 0.06], [1.5, 0.04, 0.95, 0.075]]) mecha({ fam: ESQUERDA, u, ini, fim, larg, fundo: -0.017, solta: 1, tomba: 0.12, voo: 1.2, grosso: 0.36, tom: 0.12, onda: 0.012 });
  const p = Float32Array.from(P), a = Float32Array.from(A), i = Uint32Array.from(I), n0 = normais(p, i), n1 = normais(a, i);
  return { P: p, N: n0, C: Float32Array.from(C, (x) => limita(x)), UV: Float32Array.from(UV), I: i, arrepio: { P: a.map((x, k) => x - p[k]), N: n1.map((x, k) => x - n0[k]) } };
}

// Fios finos, em cinza: multiplicam a cor da mecha. A imagem emenda nas quatro bordas.
export function fios(W = 512, H = 512) {
  const d = Buffer.alloc(W * H * 3), v = new Float32Array(W * H), o = [];
  for (let k = 0; k < 340; k++) o.push({ x: ale(k) * W, l: mix(0.7, 3.4, ale(k + 0.2) ** 2), f: (ale(k + 0.4) - 0.5) * 0.5, a: ale(k + 0.6) * 5, p: ale(k + 0.8) * 6.28, q: 1 + ((ale(k + 0.9) * 3) | 0) });
  for (let y = 0; y < H; y++) { const g = (y / H) * 2 * Math.PI; for (const s of o) { const cx = s.x + s.a * Math.sin(g + s.p), f = s.f * (0.6 + 0.4 * Math.sin(g * s.q + s.p * 2)); for (let i = -10; i <= 10; i++) { const X = Math.round(cx) + i, z = (X - cx) / s.l; v[y * W + ((X % W) + W) % W] += f * Math.exp(-z * z); } } }
  for (let i = 0; i < W * H; i++) { const x = limita(0.8 + v[i] * 0.26, 0.42, 1); d[3 * i] = d[3 * i + 1] = d[3 * i + 2] = Math.round(255 * x); }
  return { data: d, W, H };
}
