import { mirar } from './deforma.mjs';
import { mix, S } from './base.mjs';

// A borda acompanha o globo por dentro e volta a entrar na pele por fora.
// Os três primeiros anéis formam o bordo úmido. Os demais fazem a dobra.
export function palpebra(lado, cab, I, olho, io, alvos, deltasOlho) {
  const n = 112,
    m = 12,
    C = [],
    indices = [];
  function construir(nome, rosto, globo) {
    const pele = mirar(rosto, I),
      iris = mirar(globo, io);
    const P = [];
    const neutro = nome === 'neutro',
      desafio = nome === 'desafio';
    const recolher = ['susto', 'choque', 'piscar'].includes(nome);
    for (let i = 0; i < n; i++) {
      const theta = (2 * Math.PI * i) / n,
        u = Math.cos(theta),
        v = Math.sin(theta);
      const cima = v > 0;
      const centro = 1.431 + u * (neutro ? 0.002 : 0.007);
      const abertura = cima ? (neutro ? 0.032 : desafio ? 0.016 : 0.021) : neutro ? 0.021 : 0.017;
      const x0 = lado * (0.111 + 0.044 * u);
      const y0 = centro + v * (abertura + (cima ? 0.004 * u : 0));
      const z0 = recolher
        ? 0.178
        : iris.frente(lado * Math.min(0.151, Math.abs(x0)), y0)[2] - Math.max(0, Math.abs(x0) - 0.151);
      const x1 = x0 + lado * (0.014 + 0.004 * S(-0.61, -1, u)) * u,
        y1 = y0 + 0.012 * v;
      const z1 = recolher ? 0.178 : pele.frente(x1, y1)[2];
      for (let j = 0; j <= m; j++) {
        const t = j / m;
        const x = mix(x0, x1, t * t),
          y = mix(y0, y1, t * t);
        const z =
          mix(z0, z1, t * t) +
          0.0051 * Math.sin(Math.PI * t) +
          0.003 * S(-0.72, -1, u) -
          0.0005 -
          0.005 * S(0.66, 1, t);
        P.push(x, y, recolher ? z - 0.092 : z);
        if (nome) continue;
        const k = mix(
          (cima ? 0.185 : 0.61) + (0.95 - (cima ? 0.185 : 0.61)) * S(0.3, 0.86, t),
          0.74,
          S(-0.68, -1, u),
        );
        C.push(k, k * (0.66 + 0.34 * t), k * (0.65 + 0.35 * t));
        if (j === m) continue;
        const a = i * (m + 1) + j,
          b = ((i + 1) % n) * (m + 1) + j;
        if (lado > 0) indices.push(a, a + 1, b, a + 1, b + 1, b);
        else indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    return Float32Array.from(P);
  }
  const P = construir('', cab, olho),
    alvosFinais = {};
  for (const [e, d] of Object.entries(alvos)) {
    const q = construir(
      e,
      cab.map((v, i) => v + d[i]),
      olho.map((v, i) => v + deltasOlho[e][i]),
    );
    alvosFinais[e] = { P: q.map((v, i) => v - P[i]) };
  }
  return { P, C: Float32Array.from(C), I: Uint32Array.from(indices), alvos: alvosFinais };
}
