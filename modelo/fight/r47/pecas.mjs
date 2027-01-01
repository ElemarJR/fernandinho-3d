// Peças esculpidas aqui: sobrancelhas com volume, duas fileiras de dentes e a pintura da íris.
import { S, mix, limita, curva, normais, uni, cruz, sub, som } from './base.mjs';
export const SOBR = { eixo: [[0.024, 1.4495], [0.062, 1.4615], [0.105, 1.4775], [0.150, 1.4945], [0.176, 1.489], [0.197, 1.470]], meia: [[0.0100], [0.0135], [0.0145], [0.0135], [0.0090], [0.0008]] };
// faixa que segue a testa, grossa no meio e fina na ponta. toca(x, y) devolve a altura da pele
export function sobrancelha(lado, toca, [dentro, fora] = [0, 0]) {
  const eixo = SOBR.eixo.map(([x, y], i) => { const t = i / (SOBR.eixo.length - 1); return [x, y + mix(dentro, fora, S(0, 0.95, t)) + 0.16 * Math.abs(dentro) * Math.sin(Math.PI * t) * (dentro > 0.01 ? 1 : 0)]; });
  const N = 44, M = 10, P = [], I = [], C = [];
  for (let i = 0; i <= N; i++) { const t = i / N, a = curva(eixo, t), b = curva(eixo, Math.min(1, t + 0.01)), c0 = curva(eixo, Math.max(0, t - 0.01)), l = Math.max(0.0006, curva(SOBR.meia, t)[0] * Math.sqrt(S(-0.02, 0.07, t))), dx = b[0] - c0[0], dy = b[1] - c0[1], q = Math.hypot(dx, dy), n = [-dy / q, dx / q];
    for (let j = 0; j <= M; j++) { const v = (j / M) * 2 - 1, x = a[0] + n[0] * l * v, y = a[1] + n[1] * l * v, alto = 0.0105 * Math.min(1, l / 0.010) * Math.sqrt(Math.max(0, 1 - v * v)) + 0.0022, fio = 0.0007 * Math.sin(v * 13 + t * 9 + Math.sin(t * 31) * 0.8); P.push(lado * x, y, Math.max(toca(lado * x, y), toca(lado * a[0], a[1]) - 0.0045 * Math.max(0, -v) - 0.012 * Math.max(0, v)) + alto + fio * (1 - v * v)); const k = 0.98 + 0.26 * v + 0.06 * Math.sin(v * 13 + t * 9); C.push(k, k, k); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; lado > 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); }
  return { P: Float32Array.from(P), I: Uint32Array.from(I), C: Float32Array.from(C) };
}
const arco = (x, a = 0.127) => 0.134 + 0.150 * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)) - 0.006 * S(0.06, 0.10, x); // profundidade da arcada
export const corte = (x) => 1.2165 + 3.7 * x * x; // onde as duas fileiras se encontram
export function dentes(cima) {
  const lado = 7, A = [], n = 160, P = [], I = [], C = []; let comp = [0]; const xs = []; // pontos com espaço igual ao longo do arco
  for (let i = 0; i <= 600; i++) { const t = (i / 600) * 1.45, x = 0.127 * Math.sin(t); xs.push([x, arco(x)]); if (i) comp.push(comp[i - 1] + Math.hypot(x - xs[i - 1][0], arco(x) - xs[i - 1][1])); }
  const total = comp[600], em = (s) => { let i = 1; while (i < 600 && comp[i] < s) i++; const f = (s - comp[i - 1]) / (comp[i] - comp[i - 1] || 1); return [mix(xs[i - 1][0], xs[i][0], f), mix(xs[i - 1][1], xs[i][1], f)]; };
  const larg = cima ? [1.12, 0.98, 1, 0.98, 0.95, 0.95, 0.95] : [0.82, 0.86, 0.98, 1.02, 1.05, 1.1, 1.1], soma = larg.reduce((a, b) => a + b), NX = 12, NY = 10, alt = cima ? 0.052 : 0.034;
  for (const s of [1, -1]) { let ini = 0; for (let d = 0; d < lado; d++) { const w = (larg[d] / soma) * total, base = P.length / 3;
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX, v = j / NY, [x, z] = em(ini + w * (0.002 + 0.996 * u)), [x1, z1] = em(Math.min(total, ini + w * u + 1e-4)), [xm] = em(ini + w * 0.5), nx = uni([-(z1 - z), 0, x1 - x]), fora = nx[2] < 0 ? -1 : 1;
      const eu = Math.abs(2 * u - 1), canto = 0.0012 * eu ** 8 , y = corte(mix(xm, x, 0.85)) + (cima ? 1 : -1) * (0.0004 + canto + v * alt), rec = -0.0026 * eu ** 7 - 0.0015 * (1 - v) ** 6 - (cima ? 0 : 0.0045); // a de baixo fica um pouco atrás
      P.push(s * (x + nx[0] * fora * rec), y, z + nx[2] * fora * rec); const k = (1 - 0.20 * eu ** 12) * (1 - 0.16 * (1 - v) ** 12) * (1 - 0.35 * S(0.085, 0.122, x)); C.push(k, k * 0.985, k * 0.965); }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = base + j * (NX + 1) + i, b = a + NX + 1, o = (s > 0) === cima; o ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
    ini += w; } }
  return { P: Float32Array.from(P), I: Uint32Array.from(I), C: Float32Array.from(C) };
}
// íris vista de frente, num quadrado de lado 2 (raio 1 = OLHO.quadro metros)
export const OLHO = { x: 0.108, y: 1.4375, quadro: 0.07, iris: 0.0252, pupila: 0.0128 };
export function pintaOlho(n) {
  const T = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = ((x + 0.5) / n) * 2 - 1, v = 1 - ((y + 0.5) / n) * 2, r = Math.hypot(u, v) * OLHO.quadro, a = Math.atan2(v, u), R = OLHO.iris, q = r / R; let c = [232, 229, 230];
    c = c.map((k, i) => k * (1 - [0.10, 0.14, 0.14][i] * S(1.0, 2.6, q)));
    const fio = 0.5 + 0.5 * Math.sin(a * 46 + 2.4 * Math.sin(a * 7)) * Math.sin(a * 29 + 1.3), baixo = 0.5 - 0.5 * Math.sin(a);
    let ir = [84, 98, 112].map((k, i) => k * (0.80 + 0.22 * fio * S(0.4, 0.8, q)) * (0.78 + 0.62 * baixo * S(0.42, 0.75, q))); ir = ir.map((k, i) => mix(k, [30, 36, 46][i], S(0.80, 0.98, q))); // aro escuro
    c = c.map((k, i) => mix(ir[i], k, S(0.985, 1.05, q)));
    c = c.map((k, i) => mix([10, 10, 13][i], k, S(OLHO.pupila * 0.94, OLHO.pupila * 1.10, r)));
    for (const [bx, by, br, f] of [[0.0065, 0.0075, 0.0048, 1], [-0.008, -0.009, 0.0022, 0.35]]) { const d = Math.hypot(u * OLHO.quadro - bx, v * OLHO.quadro - by); c = c.map((k) => mix(k, 255, f * (1 - S(br * 0.75, br, d)))); }
    for (let k = 0; k < 3; k++) T[3 * (y * n + x) + k] = limita(c[k], 0, 255);
  }
  return T;
}

export function lingua() { const N = 18, M = 9, P = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * 2 * Math.PI, e = (j / M - 0.5) * Math.PI, x = Math.cos(e) * Math.sin(a), y = Math.sin(e), z = Math.cos(e) * Math.cos(a); P.push(0.058 * x, 1.198 + 0.017 * y - 0.006 * Math.exp(-x * x * 40) * (y > 0 ? 1 : 0), 0.185 + 0.068 * z); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } return { P: Float32Array.from(P), I: Uint32Array.from(I) }; }
