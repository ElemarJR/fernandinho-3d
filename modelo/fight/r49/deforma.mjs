// Deformação por pontos: leva cada ponto marcado do modelo Original ao lugar dele na ficha, e o resto da superfície acompanha sem quebrar.
export function resolver(A, B) {
  // Gauss com pivô; A: n×n, B: n×m
  const n = A.length,
    m = B[0].length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];
    [B[i], B[p]] = [B[p], B[i]];
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / A[i][i];
      if (!f) continue;
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      for (let c = 0; c < m; c++) B[r][c] -= f * B[i][c];
    }
  }
  for (let i = n - 1; i >= 0; i--)
    for (let c = 0; c < m; c++) {
      let s = B[i][c];
      for (let k = i + 1; k < n; k++) s -= A[i][k] * B[k][c];
      B[i][c] = s / A[i][i];
    }
  return B;
}
// pares: [[origem, destino], ...]. macio: folga em metros, para pontos vizinhos não brigarem
export function deformador(pares, macio = 0.0015) {
  const n = pares.length,
    d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
    A = [],
    B = [];
  for (let i = 0; i < n; i++) {
    const p = pares[i][0];
    A.push([...pares.map(([q], j) => (i === j ? -macio * (pares[i][2] ?? 1) : d(p, q))), 1, ...p]);
    B.push([...pares[i][1]]);
  }
  for (let k = 0; k < 4; k++) {
    A.push([...pares.map(([q]) => (k ? q[k - 1] : 1)), 0, 0, 0, 0]);
    B.push([0, 0, 0]);
  }
  const W = resolver(A, B);
  return (p) => {
    const r = [0, 0, 0];
    for (let j = 0; j < n; j++) {
      const f = d(p, pares[j][0]);
      for (let k = 0; k < 3; k++) r[k] += f * W[j][k];
    }
    for (let k = 0; k < 3; k++)
      r[k] += W[n][k] + p[0] * W[n + 1][k] + p[1] * W[n + 2][k] + p[2] * W[n + 3][k];
    return r;
  };
}
// ponto da superfície visto de frente em (x, y), ou de lado em (z, y)
export function mirar(P, I) {
  const lanca = (a, b, u, v, sinal) => {
    // Agrupar as faces por faixa vertical antes de projetar as sobrancelhas.
    const faixas = new Map();
    for (let t = 0; t < I.length; t += 3) {
      const y = [0, 1, 2].map((j) => P[I[t + j] * 3 + b]);
      for (
        let k = Math.floor(Math.min(...y) * 200 - 0.02);
        k <= Math.floor(Math.max(...y) * 200 + 0.02);
        k++
      ) {
        if (!faixas.has(k)) faixas.set(k, []);
        faixas.get(k).push(t);
      }
    }
    return (x, y) => {
      let m = null;
      for (const t of faixas.get(Math.floor(y * 200)) || []) {
        const [i, j, k] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3],
          x0 = P[i + a],
          y0 = P[i + b],
          x1 = P[j + a] - x0,
          y1 = P[j + b] - y0,
          x2 = P[k + a] - x0,
          y2 = P[k + b] - y0,
          D = x1 * y2 - x2 * y1;
        if (Math.abs(D) < 1e-14) continue;
        const X = x - x0,
          Y = y - y0,
          s = (X * y2 - x2 * Y) / D,
          q = (x1 * Y - X * y1) / D;
        if (s < -1e-4 || q < -1e-4 || s + q > 1.0002) continue;
        const w = P[i + u] + s * (P[j + u] - P[i + u]) + q * (P[k + u] - P[i + u]);
        if (m === null || w * sinal > m * sinal) m = w;
      }
      return m;
    };
  };
  const f = lanca(0, 1, 2, 0, 1),
    l = lanca(2, 1, 0, 0, 1);
  return {
    frente: (x, y) => {
      const z = f(x, y);
      if (z === null) throw Error(`sem superfície em ${x} ${y}`);
      return [x, y, z];
    },
    lado: (z, y) => {
      const x = l(z, y);
      if (x === null) throw Error(`sem lado em ${z} ${y}`);
      return [x, y, z];
    },
  };
}

// alisa a pele: tira os relevos miúdos do escaneamento e deixa a forma. peso(i) de 0 (não mexe) a 1
export function alisar(P, I, peso, voltas, retorno = -0.52) {
  const chave = new Map(),
    id = new Int32Array(P.length / 3);
  let n = 0; // vértices repetidos na costura da textura contam como um só
  for (let i = 0; i < id.length; i++) {
    const k = `${Math.round(P[3 * i] * 2e5)},${Math.round(P[3 * i + 1] * 2e5)},${Math.round(P[3 * i + 2] * 2e5)}`;
    if (!chave.has(k)) chave.set(k, n++);
    id[i] = chave.get(k);
  }
  const X = new Float64Array(3 * n),
    viz = Array.from({ length: n }, () => new Set()),
    w = new Float64Array(n),
    ar = new Map();
  for (let i = 0; i < id.length; i++) {
    X.set(P.subarray(3 * i, 3 * i + 3), 3 * id[i]);
    w[id[i]] = peso(i);
  }
  for (let t = 0; t < I.length; t += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      const u = id[I[t + a]],
        v = id[I[t + b]];
      if (u === v) continue;
      viz[u].add(v);
      viz[v].add(u);
      const k = u < v ? u * n + v : v * n + u;
      ar.set(k, (ar.get(k) || 0) + 1);
    }
  for (const [k, c] of ar)
    if (c === 1) {
      w[Math.floor(k / n)] = 0;
      w[k % n] = 0;
    } // a borda fica onde está
  for (let r = 0; r < voltas * 2; r++) {
    const f = r % 2 ? retorno : 0.5,
      Y = X.slice();
    for (let i = 0; i < n; i++) {
      if (!w[i]) continue;
      let s0 = 0,
        s1 = 0,
        s2 = 0,
        c = viz[i].size;
      for (const j of viz[i]) {
        s0 += X[3 * j];
        s1 += X[3 * j + 1];
        s2 += X[3 * j + 2];
      }
      const q = f * w[i];
      Y[3 * i] += q * (s0 / c - X[3 * i]);
      Y[3 * i + 1] += q * (s1 / c - X[3 * i + 1]);
      Y[3 * i + 2] += q * (s2 / c - X[3 * i + 2]);
    }
    X.set(Y);
  }
  for (let i = 0; i < id.length; i++) for (let k = 0; k < 3; k++) P[3 * i + k] = X[3 * id[i] + k];
}
