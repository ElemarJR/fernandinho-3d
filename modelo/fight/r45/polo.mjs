// Polo da R45: tronco e mangas costuradas no ombro, com gola dobrada, abertura em V, carcela, botões e barras. As medidas saem da ficha de frente e de perfil.
import { limita, S, mix, som, sub, vez, esc, cruz, tam, uni, entre, curva, normais } from './base.mjs';
const OMBRO = [0.166, 1.05, -0.026], COTOVELO = [0.241, 0.822, -0.03], LM = tam(sub(COTOVELO, OMBRO)), EIXO = uni(sub(COTOVELO, OMBRO)), FIM = 0.8;
export const MANGA = { OMBRO, EIXO, LM, FIM };
// altura, meia largura, frente e costas
const CORTES = [[0.55, 0.212, 0.180, 0.156], [0.60, 0.210, 0.182, 0.154], [0.68, 0.203, 0.186, 0.146], [0.76, 0.195, 0.186, 0.143], [0.85, 0.190, 0.180, 0.147], [0.93, 0.194, 0.163, 0.153], [1.0, 0.188, 0.137, 0.152], [1.05, 0.166, 0.112, 0.143], [1.085, 0.135, 0.096, 0.130], [1.115, 0.103, 0.082, 0.114], [1.15, 0.084, 0.068, 0.10]];
const corte = (y) => { let i = 1; while (i < CORTES.length - 1 && y > CORTES[i][0]) i++; const p = (k) => CORTES[limita(k, 0, CORTES.length - 1)], [a, b, c, d] = [p(i - 2), p(i - 1), p(i), p(i + 1)], f = limita((y - b[0]) / (c[0] - b[0])); return [1, 2, 3].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
const menor = (a, b, k) => { const h = limita(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); }, maior = (a, b, k) => -menor(-a, -b, k);
const NE = 2.35;
function tronco([x, y, z]) { const [a, f, c] = corte(y), b = z > 0 ? f : c, k = (Math.abs(x / a) ** NE + Math.abs(z / b) ** NE) ** (1 / NE); return (k - 1) * Math.min(a, b) * mix(1, 0.86, S(0.8, 1.4, k)); }
export function naManga(p) { const q = [Math.abs(p[0]), p[1], p[2]], d = sub(q, OMBRO), t = esc(d, EIXO), r = tam(som(d, EIXO, -t)); return { t: t / LM, r }; }
function manga(p) { const { t, r } = naManga(p), R = mix(0.079, 0.0685, S(-0.1, 0.8, t)) + 0.003 * S(0.6, 0.86, t); if (t < 0) return tam([r, t * LM * 0.9, 0]) - R; return r - R; }
// a manga nasce numa calota em volta da junta do ombro. Ao girar, a calota continua dentro do ombro do tronco e nada abre
const bola = ([x, y, z]) => tam(sub([Math.abs(x), y, z], OMBRO)) - 0.074, veste = (p) => menor(tronco(p), bola(p), 0.055);
export const parteDaManga = (p) => S(-0.42, 0.05, naManga(p).t);
// dobras do pano: na cintura, na axila e na altura do cotovelo
function dobras([x, y, z], dm) {
  const lado = Math.abs(x), c = S(0.86, 0.62, y) * S(0.55, 0.6, y);
  return 0.0022 * c * Math.sin(y * 74 + 3.2 * Math.sin(x * 9 + 0.6) + z * 7) + 0.0034 * Math.exp(-(((lado - 0.15) / 0.05) ** 2) - ((y - 0.9) / 0.075) ** 2) * Math.sin((y * 0.75 + lado) * 105) + 0.0028 * S(0.02, -0.01, dm) * Math.sin((y + lado * 0.5) * 95 + z * 22) * S(1.02, 0.94, y);
}
export function campo(p) {
  let d = veste(p) + dobras(p, 1);
  d = maior(d, 0.567 - p[1], 0.008); // barra de baixo
  d = maior(d, p[1] - 1.125, 0.01);
  // o V da gola
  const v = Math.max(Math.abs(p[0]) - 0.52 * (p[1] - 0.985) - 0.7 * Math.max(0, p[1] - 1.035), -p[2]); d = maior(d, -v, 0.004);
  return d;
}
const grad = (f, p, h = 0.0015) => uni([0, 1, 2].map((k) => { const a = [...p], b = [...p]; a[k] += h; b[k] -= h; return f(a) - f(b); }));

// superfície de um campo de distância (redes de superfície), com os vértices puxados para o zero exato
function superficie(f, a, b, h) {
  const n = [0, 1, 2].map((k) => Math.ceil((b[k] - a[k]) / h) + 1), id = (i, j, k) => (k * n[1] + j) * n[0] + i, V = new Float32Array(n[0] * n[1] * n[2]), em = (i, j, k) => [a[0] + i * h, a[1] + j * h, a[2] + k * h];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[id(i, j, k)] = f(em(i, j, k));
  const no = new Int32Array(V.length).fill(-1), P = [], I = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, s = [0, 0, 0]; const v = (x, y, z) => V[id(i + x, j + y, k + z)];
    for (const [p, q] of [[[0, 0, 0], [1, 0, 0]], [[0, 1, 0], [1, 1, 0]], [[0, 0, 1], [1, 0, 1]], [[0, 1, 1], [1, 1, 1]], [[0, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[0, 0, 1], [0, 1, 1]], [[1, 0, 1], [1, 1, 1]], [[0, 0, 0], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]]]) { const x = v(...p), y = v(...q); if (x < 0 === y < 0) continue; s = som(s, entre(p, q, x / (x - y))); c++; }
    if (!c) continue; let p = som(em(i, j, k), s, h / c); for (let r = 0; r < 3; r++) p = som(p, grad(f, p), -f(p) * 0.8); no[id(i, j, k)] = P.length; P.push(p);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const v0 = V[id(i, j, k)] < 0;
    for (const [dx, q] of [[[1, 0, 0], [[0, -1, -1], [0, 0, -1], [0, 0, 0], [0, -1, 0]]], [[0, 1, 0], [[-1, 0, -1], [-1, 0, 0], [0, 0, 0], [0, 0, -1]]], [[0, 0, 1], [[-1, -1, 0], [0, -1, 0], [0, 0, 0], [-1, 0, 0]]]]) {
      if (v0 === V[id(i + dx[0], j + dx[1], k + dx[2])] < 0) continue; const [A, B, C, D] = q.map((o) => no[id(i + o[0], j + o[1], k + o[2])]); if (v0) I.push(A, B, C, A, C, D); else I.push(A, C, B, A, D, C);
    }
  }
  return { P, I };
}
const LISO = 0.0155, AZUL = [LISO * 0.95, LISO * 0.97, LISO * 1.6];
const junta = () => { const g = { P: [], N: [], C: [], I: [] }; g.mais = (P, N, C, I) => { const b = g.P.length / 3; for (const p of P) g.P.push(...p); for (const n of N) g.N.push(...n); for (const c of C) g.C.push(...c); for (const i of I) g.I.push(i + b); }; g.fim = () => ({ P: Float32Array.from(g.P), N: Float32Array.from(g.N), C: Float32Array.from(g.C), I: Uint32Array.from(g.I) }); return g; };
const planas = (P, I) => { const n = normais(Float32Array.from(P.flat()), I); return P.map((_, i) => [n[3 * i], n[3 * i + 1], n[3 * i + 2]]); };
// fita sobre a superfície do pano: linhas é uma lista de colunas, cada coluna uma lista de pontos
const fita = (g, L, tons, fechada) => { const n = L[0].length, P = L.flat(), I = []; for (let i = 0; i < L.length - (fechada ? 0 : 1); i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = ((i + 1) % L.length) * n + j; I.push(a, b, a + 1, b, b + 1, a + 1); } g.mais(P, planas(P, I), L.flatMap((l) => l.map((_, j) => vez(AZUL, tons[j]))), I); };
const noPano = (p, h = 0) => { for (let r = 0; r < 6; r++) p = som(p, grad(campoLiso, p), -campoLiso(p)); return h ? som(p, grad(campoLiso, p), h) : p; };
const campoLiso = (p) => veste(p) + dobras(p, 1);

export function criarPolo() {
  // ---- corpo
  const corpo = junta(), s = superficie(campo, [-0.27, 0.55, -0.19], [0.27, 1.14, 0.225], 0.0112);
  corpo.mais(s.P, s.P.map((p) => grad(campo, p)), s.P.map((p) => {
    const dm = manga(p), ruga = dobras(p, 1), axila = Math.exp(-((dm / 0.03) ** 2)) * S(1.02, 0.94, p[1]) * S(0.86, 0.9, p[1]);
    return vez(AZUL, 1 - 0.5 * axila + 70 * ruga);
  }), s.I);
  // ---- mangas: calota, tubo com dobras e barra
  const mangas = junta(), anelDaManga = (l) => { const u = uni(cruz(EIXO, [0, 0, 1])), v = cruz(EIXO, u); return (a, t, R) => { const q = som(som(som(OMBRO, EIXO, t * LM), u, Math.cos(a) * R), v, Math.sin(a) * R); return [q[0] * l, q[1], q[2]]; }; };
  for (const l of [1, -1]) {
    const anel = anelDaManga(l), n = 44, L = [], fila = [];
    for (let i = 0; i <= 7; i++) { const g = (1 - i / 7) * 1.5; fila.push([(-Math.sin(g) * 0.079) / LM, 0.079 * Math.cos(g)]); }
    for (let i = 1; i <= 16; i++) { const t = (i / 16) * (FIM - 0.04); fila.push([t, mix(0.079, 0.0685, S(-0.1, 0.8, t))]); }
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI * l; L.push(fila.map(([t, R]) => { const p = anel(a, t, R); return anel(a, t, R + S(0, 0.25, t) * (dobras([p[0] * l, p[1], p[2]], -1) + 0.0016 * Math.sin(t * 21 + 2.4 * Math.sin(a * l + 0.7)))); })); }
    const m = fila.length, P = L.flat(), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % n) * m + j; I.push(a, b, a + 1, b, b + 1, a + 1); }
    mangas.mais(P, planas(P, I), P.map((p) => { const [x, y, z] = [p[0] * l, p[1], p[2]]; return vez(AZUL, 1 - 0.45 * Math.exp(-((tronco([x, y, z]) / 0.03) ** 2)) * S(1.0, 0.92, y) + 60 * dobras([x, y, z], -1)); }), I);
  }
  // ---- acabamentos: barra das mangas, barra de baixo e costura do ombro
  const acab = junta(), tubo = (n, f, tons, onde = acab) => { const L = []; for (let i = 0; i < n; i++) L.push(f((i / n) * 2 * Math.PI)); fita(onde, L, tons, true); };
  for (const l of [1, -1]) {
    const anel = anelDaManga(l), perfil = [[FIM - 0.135, 0.0665], [FIM - 0.128, 0.0705], [FIM - 0.118, 0.0738], [FIM - 0.02, 0.0752], [FIM + 0.004, 0.0735], [FIM + 0.01, 0.069], [FIM + 0.002, 0.063], [FIM - 0.05, 0.06]];
    tubo(40, (a) => perfil.map(([t, R]) => anel(a * l, t, R)), [0.5, 0.75, 1.05, 1.1, 1.1, 0.95, 0.6, 0.35], mangas);
  }
  tubo(96, (a) => { const base = (y, h) => { const [x, f, c] = corte(y), cs = Math.sin(a), sn = Math.cos(a), r = (Math.abs(cs / x) ** NE + Math.abs(sn / (sn > 0 ? f : c)) ** NE) ** (-1 / NE), p = [cs * r, y, sn * r], q = h > -0.004 ? noPano(p, h) : som(p, uni([p[0], 0, p[2]]), h); return [q[0], y, q[2]]; }; return [base(0.605, -0.002), base(0.602, 0.0016), base(0.598, 0.003), base(0.574, 0.0042), base(0.566, 0.0025), base(0.5635, -0.002), base(0.566, -0.009), base(0.6, -0.014)].reverse(); }, [0.35, 0.6, 0.9, 1.05, 1.1, 1.05, 0.8, 0.5]);
  // ---- carcela: tira com as duas bordas marcadas, do V até o peito
  { const L = []; for (const [x, h] of [[-0.021, -0.001], [-0.02, 0.003], [-0.0175, 0.0042], [-0.006, 0.0046], [0.006, 0.0046], [0.0175, 0.0042], [0.02, 0.003], [0.021, -0.001]]) { const c = []; for (let i = 0; i <= 12; i++) c.push(noPano([x, mix(0.893, 1.0, i / 12), 0.16], i === 0 ? -0.001 : h)); L.push(c); } const n = 13, P = L.flat(), I = []; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; I.push(a, b, a + 1, b, b + 1, a + 1); } acab.mais(P, planas(P, I), P.map((_, i) => vez(AZUL, i % n === 0 || i < n || i >= P.length - n ? 0.45 : 1.08)), I); }
  // ---- gola: pé por dentro, dobra em cima e aba virada para fora, que termina em ponta
  {
    const DOBRA = [[0.036, 1.036, 0.132], [0.056, 1.062, 0.118], [0.094, 1.112, 0.058], [0.106, 1.137, -0.02], [0.086, 1.150, -0.088], [0.046, 1.154, -0.118], [0, 1.155, -0.126]], ABA = [[0.104, 0.998, 0.16], [0.122, 1.042, 0.125], [0.146, 1.066, 0.062], [0.150, 1.080, -0.02], [0.125, 1.086, -0.105], [0.066, 1.082, -0.15], [0, 1.080, -0.16]];
    for (const l of [1, -1]) {
      const L = []; for (let i = 0; i <= 34; i++) {
        const t = i / 34, D = curva(DOBRA, t), Ab = noPano(curva(ABA, t), 0.005), fora = uni([D[0], 0, D[2] + 0.01]), meio = som(som(entre(D, Ab, 0.5), fora, 0.008), [0, 1, 0], 0.005), pe = som(som(D, fora, -0.007), [0, 1, 0], -0.045);
        const c = [pe, som(som(D, fora, -0.007), [0, 1, 0], -0.008), som(D, [0, 1, 0], 0.0005), som(som(D, fora, 0.006), [0, 1, 0], -0.0015), entre(som(D, fora, 0.009), meio, 0.55), meio, entre(meio, Ab, 0.55), som(Ab, [0, 1, 0], 0.003), Ab, som(som(Ab, fora, -0.006), [0, 1, 0], 0.001)];
        L.push(c.map((p) => [p[0] * l, p[1], p[2]])); }
      if (l > 0) L.reverse();
      fita(acab, L, [0.4, 0.75, 1.2, 1.25, 1.1, 1.05, 1.1, 1.2, 1.0, 0.4]);
      // fecha a ponta da frente
      const f = l > 0 ? L[L.length - 1] : L[0], I = []; for (let j = 1; j < f.length - 1; j++) l > 0 ? I.push(0, j, j + 1) : I.push(0, j + 1, j); acab.mais(f, planas(f, I), f.map(() => vez(AZUL, 1)), I);
    }
  }
  // ---- botões
  const bot = junta();
  for (const y of [0.968, 0.92]) {
    const c = noPano([0, y, 0.16], 0.0048), n = grad(campoLiso, c), u = uni(cruz([0, 1, 0], n)), v = cruz(n, u), P = [], C = [], I = [], R = [[0.0105, 0], [0.0108, 0.0022], [0.0095, 0.0038], [0.0076, 0.0036], [0.0066, 0.0026], [0, 0.0026]];
    for (const [r, h] of R) for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * Math.PI; P.push(som(som(som(c, u, Math.cos(a) * r), v, Math.sin(a) * r), n, h)); C.push(r > 0.007 ? [0.42, 0.42, 0.43] : [0.2, 0.2, 0.21]); }
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < 20; i++) { const a = j * 20 + i, b = j * 20 + ((i + 1) % 20); I.push(a, a + 20, b, b, a + 20, b + 20); }
    bot.mais(P, planas(P, I), C, I);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = som(som(som(c, u, x * 0.0024), v, z * 0.0024), n, 0.0031), F = [q]; for (let i = 0; i < 6; i++) F.push(som(som(q, u, Math.cos(i * 1.047) * 0.0011), v, Math.sin(i * 1.047) * 0.0011)); bot.mais(F, F.map(() => n), F.map(() => [0.01, 0.01, 0.015]), [0, 1, 2, 3, 4, 5].flatMap((i) => [0, ((i + 1) % 6) + 1, i + 1])); }
  }
  // ---- pescoço e colo, que aparecem no V
  const colo = junta();
  {
    const A = [[0.93, 0.13, 0.145, 0.1], [1.0, 0.13, 0.121, 0.11], [1.04, 0.112, 0.1, 0.108], [1.08, 0.1, 0.086, 0.106], [1.13, 0.096, 0.084, 0.108], [1.2, 0.1, 0.092, 0.112], [1.3, 0.108, 0.1, 0.118]], L = [];
    for (let i = 0; i < 44; i++) { const a = (i / 44) * 2 * Math.PI, c = []; for (let k = 0; k <= 22; k++) { const [y, x, f, t] = curva(A, k / 22), s2 = Math.sin(a), c2 = Math.cos(a), r = (Math.abs(s2 / x) ** 2.1 + Math.abs(c2 / (c2 > 0 ? f : t)) ** 2.1) ** (-1 / 2.1); c.push([s2 * r, y, c2 * r - 0.004]); } L.push(c); }
    const n = 23, P = L.flat(), I = []; for (let i = 0; i < 44; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = ((i + 1) % 44) * n + j; I.push(a, b, a + 1, b, b + 1, a + 1); }
    colo.mais(P, planas(P, I), P.map((p) => { const fr = S(-0.02, 0.1, p[2]), queixo = S(1.02, 1.14, p[1]); return vez([0.72, 0.31, 0.175], mix(0.62, 0.92, fr) * (1 - 0.42 * queixo * fr) * (1 - 0.3 * S(0.02, 0.07, Math.abs(p[0])) * (1 - queixo))); }), I);
  }
  return { corpo: corpo.fim(), mangas: mangas.fim(), acab: acab.fim(), botoes: bot.fim(), colo: colo.fim() };
}
