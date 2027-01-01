// Gera a R47: o modelo Original levado às proporções e ao rosto da ficha Fight. Não precisa do Blender.
// Uso, na raiz do eximia-fight: node personagens/fernandinho-3d/modelo/fight/r47/gerar.mjs
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { normais, S, limita, mix } from './base.mjs'; import { alisar, mirar } from './deforma.mjs'; import { moldar, SORRISO, EXPRESSOES } from './rosto.mjs'; import { foto, pontos, vazar, mistura, VISTA } from './pintura.mjs'; import { SOBR, sobrancelha, dentes, lingua, pintaOlho, OLHO } from './pecas.mjs'; import { curva, uni, sub, tam } from './base.mjs'; import * as cb from './cabelo.mjs'; import * as cp from './corpo.mjs'; import { tracar, relevo } from './mechas.mjs';
const aqui = path.dirname(fileURLToPath(import.meta.url)), exigir = createRequire(path.join(process.cwd(), 'package.json')), sharp = exigir('sharp');
const { NodeIO } = exigir('@gltf-transform/core'), { ALL_EXTENSIONS } = exigir('@gltf-transform/extensions'), { prune } = exigir('@gltf-transform/functions');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(path.join(aqui, '../../fernandinho_jogo.glb')), raiz = doc.getRoot(), buf = raiz.listBuffers()[0];
raiz.listAnimations().forEach((a) => a.dispose());
const no = (n) => raiz.listNodes().find((q) => q.getMesh() && q.getName() === n), prim = (n) => no(n).getMesh().listPrimitives()[0], pele = no('cabeca').getSkin(), osso = (n) => pele.listJoints().findIndex((o) => o.getName().replace(/^mixamorig[:_]?/, '') === n);
const bruto = async (arq) => { const r = await sharp(arq).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: r.data, W: r.info.width, H: r.info.height }; };
const dado = (tipo, a) => doc.createAccessor().setType(tipo).setBuffer(buf).setArray(a);
const textura = async (nome, T, W, H, q = 88) => doc.createTexture(nome).setMimeType('image/jpeg').setImage(await sharp(Buffer.from(T), { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: q, mozjpeg: true }).toBuffer());
const material = (nome, tex, cor) => { const m = doc.createMaterial(nome).setRoughnessFactor(0.7).setMetallicFactor(0); if (tex) m.setBaseColorTexture(tex); if (cor) m.setBaseColorFactor([...cor.map((c) => (c / 255) ** 2.2), 1]); return m; };
function misto(n, exp) { // malha do Original com uma expressão aplicada
  const p = prim(n), P = Float32Array.from(p.getAttribute('POSITION').getArray()), ns = no(n).getMesh().getExtras().targetNames || [];
  p.listTargets().forEach((t, i) => { const nome = t.getName() || ns[i], k = exp[nome] ?? exp[nome.replace(/(Left|Right)$/, '')]; if (!k) return; const D = t.getAttribute('POSITION').getArray(); for (let j = 0; j < P.length; j++) P[j] += k * D[j]; });
  return P;
}
const Icab = prim('cabeca').getIndices().getArray(), molda = moldar(misto('cabeca', SORRISO), Icab), passar = (P, f = molda) => { const Q = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) Q.set(f([P[i], P[i + 1], P[i + 2]]), i); return Q; };
const trocar = (n, Q) => { const p = prim(n); p.listTargets().forEach((t) => { p.removeTarget(t); t.dispose(); }); no(n).getMesh().setExtras({}).setWeights([]); p.getAttribute('POSITION').setArray(Q); p.getAttribute('NORMAL').setArray(normais(Q, p.getIndices().getArray())); };
const porAlvos = (p, alvos) => { for (const [n, a] of Object.entries(alvos)) { const t = doc.createPrimitiveTarget(n).setAttribute('POSITION', dado('VEC3', a.P)); if (a.N) t.setAttribute('NORMAL', dado('VEC3', a.N)); p.addTarget(t); } };
const nova = (nome, g, mat, joint = 'Head') => { const n = g.P.length / 3, J = new Uint16Array(4 * n), W = new Float32Array(4 * n); for (let i = 0; i < n; i++) { J[4 * i] = osso(joint); W[4 * i] = 1; } const p = doc.createPrimitive().setMaterial(mat).setIndices(dado('SCALAR', g.I)).setAttribute('POSITION', dado('VEC3', g.P)).setAttribute('NORMAL', dado('VEC3', g.N ?? normais(g.P, g.I))).setAttribute('JOINTS_0', dado('VEC4', J)).setAttribute('WEIGHTS_0', dado('VEC4', W)); if (g.C) p.setAttribute('COLOR_0', dado('VEC3', g.C)); if (g.UV) p.setAttribute('TEXCOORD_0', dado('VEC2', g.UV)); if (g.alvos) porAlvos(p, g.alvos); const q = doc.createNode(nome).setMesh(doc.createMesh(nome).addPrimitive(p)).setSkin(pele); if (g.alvos) q.getMesh().setExtras({ targetNames: Object.keys(g.alvos) }).setWeights(Object.keys(g.alvos).map(() => 0)); no('cabeca').getParentNode() ? no('cabeca').getParentNode().addChild(q) : raiz.listScenes()[0].addChild(q); };

// abertura da boca na ficha: [borda de baixo, borda de cima]
const boca = (x) => (x > 0.137 ? null : [curva([[1.2100], [1.2140], [1.2290], [1.2580], [1.3030]], x / 0.137)[0], curva([[1.2500], [1.2530], [1.2640], [1.2820], [1.3040]], x / 0.137)[0]]);

// ---------------------------------------------------------------- forma da cabeça
const cab = passar(misto('cabeca', SORRISO));
{ // longe de olho, nariz e boca a pele fica lisa como a da ficha
  const perto = (x, y, z) => { x = Math.abs(x); const e = (cx, cy, a, b) => Math.hypot((x - cx) / a, (y - cy) / b); return z < 0.05 ? 9 : Math.min(e(0.112, 1.437, 0.07, 0.04), e(0, 1.335, 0.08, 0.055), e(0.03, 1.243, 0.12, 0.044), e(0.11, 1.28, 0.05, 0.04)); };
  alisar(cab, Icab, (i) => S(0.95, 1.35, perto(cab[3 * i], cab[3 * i + 1], cab[3 * i + 2])), 60);
  alisar(cab, Icab, (i) => { const x = Math.abs(cab[3 * i]), y = cab[3 * i + 1], b = boca(x); return 1 - S(b ? b[0] - 0.034 : 1.235, b ? b[0] - 0.016 : 1.265, y); }, 260); // mandíbula e queixo lisos e redondos
  { // contorno do queixo e da mandíbula medido na ficha: meia largura de frente e avanço de perfil, por altura
    const LARG = [[1.085, 0.050], [1.100, 0.092], [1.115, 0.118], [1.130, 0.138], [1.150, 0.158], [1.175, 0.177], [1.200, 0.192], [1.230, 0.206]], FRENTE = [[1.085, 0.235], [1.100, 0.272], [1.115, 0.290], [1.130, 0.297], [1.150, 0.297], [1.175, 0.291], [1.200, 0.293], [1.230, 0.290]], em = (T, y) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; return mix(T[i][1], T[i + 1][1], limita((y - T[i][0]) / (T[i + 1][0] - T[i][0]))); }, z0 = 0.05, v = mirar(cab, Icab), D = new Float32Array(cab.length), teto = (x) => { const c = boca(x); return Math.min(c ? c[0] - 0.014 : 1.225, 1.225); };
    for (let i = 0; i < cab.length; i += 3) { const x = cab[i], y = cab[i + 1]; let z = cab[i + 2]; if (z < z0 - 0.01 || y > 1.24 || y < 1.08) continue;
      try { z = Math.max(z, v.frente(x, y)[2]); } catch { /* não há pele na frente */ } // o lado de dentro da boca anda junto com a pele que o cobre
      z -= z0; const r = Math.hypot(x, z), a = em(LARG, y), f = em(FRENTE, y) - z0, R = ((Math.abs(x) / r / a) ** 2.25 + (Math.max(0, z / r) / f) ** 2.25) ** (-1 / 2.25), lim = teto(Math.abs(x)), w = (1 - S(lim - 0.030, lim, y)) * S(1.082, 1.112, y) * S(0, 0.05, z), k = limita(R / r - 1, -0.16, 0.16) * w; D[i] = x * k; D[i + 2] = z * k; }
    alisar(cab, Icab, (i) => (cab[3 * i + 2] > -0.06 && cab[3 * i + 1] < 1.30 ? 1 : 0), 60, 0, D); // o empurrão se espalha, sem degrau
    for (let i = 0; i < cab.length; i++) cab[i] += D[i];
    alisar(cab, Icab, (i) => { const lim = teto(Math.abs(cab[3 * i])); return 1 - S(lim - 0.016, lim, cab[3 * i + 1]); }, 160);
    alisar(cab, Icab, (i) => { const x = Math.abs(cab[3 * i]), y = cab[3 * i + 1]; return S(0.045, 0.085, x) * S(1.07, 1.09, y) * (1 - S(1.19, 1.215, y)) * S(-0.05, 0.03, cab[3 * i + 2]); }, 30, 0); // e a dobra debaixo da mandíbula some
  }
  // do nariz ao lábio a pele desce reta
  alisar(cab, Icab, (i) => { const x = Math.abs(cab[3 * i]), y = cab[3 * i + 1], b = boca(x); return !b || cab[3 * i + 2] < 0.2 ? 0 : S(b[1] + 0.003, b[1] + 0.010, y) * (1 - S(1.284, 1.294, y)) * (1 - S(0.06, 0.1, x)); }, 22, 0);
  // narina rasa e asa redonda, sem dobra
  alisar(cab, Icab, (i) => { const x = Math.abs(cab[3 * i]), y = cab[3 * i + 1], z = cab[3 * i + 2]; return z < 0.235 ? 0 : S(0.084, 0.066, x) * S(1.272, 1.282, y) * S(1.345, 1.322, y); }, 90);
  // canto interno do olho sem prega
  alisar(cab, Icab, (i) => S(1.5, 0.9, Math.hypot((Math.abs(cab[3 * i]) - 0.050) / 0.014, (cab[3 * i + 1] - 1.424) / 0.016)) * (cab[3 * i + 2] > 0.18 ? 1 : 0), 40);
  // o lábio de cima da ficha é fino: a pele entre o nariz e a boca fica reta
  alisar(cab, Icab, (i) => { const x = Math.abs(cab[3 * i]), y = cab[3 * i + 1]; if (cab[3 * i + 2] < 0.17 || x > 0.125) return 0; const b = boca(x)[1]; return 0.9 * S(b + 0.004, b + 0.013, y) * (1 - S(b + 0.030, b + 0.045, y)) * (1 - S(0.095, 0.125, x)) * (x < 0.04 ? 1 - S(1.283, 1.292, y) : 1); }, 40);
  for (let volta = 0; volta < 2; volta++) { const v = mirar(cab, Icab), fundo = (x, y) => { try { return v.frente(x, y)[2]; } catch { return 0; } }, pts = [];
    for (let k = 0; k <= 22; k++) { const x = (k / 22) * 0.126, b = boca(x), meio = (b[0] + b[1]) / 2, casca = Math.max(fundo(x, b[1] + 0.022), fundo(x, b[0] - 0.022)) - 0.022, ache = (s) => { for (let d = 0; d < 0.045; d += 0.0005) if (fundo(x, meio + s * d) > casca) return meio + s * d; return null; }; pts.push([x, ache(-1), ache(1)]); }
    const em = (x, c) => { const i = limita(x / 0.126 * 22, 0, 21.999), a = pts[i | 0][c], b = pts[(i | 0) + 1][c]; return a === null || b === null ? null : mix(a, b, i % 1); };
    for (let i = 0; i < cab.length; i += 3) { const x = Math.abs(cab[i]), y = cab[i + 1]; if (x > 0.126 || cab[i + 2] < 0.15) continue; const b = boca(x), lo = em(x, 1), up = em(x, 2), fim = 1 - S(0.108, 0.126, x); if (up !== null && y > (lo ?? up - 0.02) * 0.5 + up * 0.5) cab[i + 1] += (b[1] - up) * Math.exp(-(((y - up) / 0.016) ** 2)) * fim; else if (lo !== null) cab[i + 1] += (b[0] - lo) * Math.exp(-(((y - lo) / 0.016) ** 2)) * fim; } }
}
// deslocamento de cada expressão em relação ao sorriso, já passado pela deformação
const girado = (P, [gx, gy]) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } const c = lo.map((v, k) => (v + hi[k]) / 2), Q = new Float32Array(P.length), a = gx * Math.PI / 180, e = -gy * Math.PI / 180; for (let i = 0; i < P.length; i += 3) { const x = P[i] - c[0], y = P[i + 1] - c[1], z = P[i + 2] - c[2], z1 = z * Math.cos(e) + y * Math.sin(e), y1 = y * Math.cos(e) - z * Math.sin(e); Q.set([c[0] + x * Math.cos(a) + z1 * Math.sin(a), c[1] + y1, c[2] + z1 * Math.cos(a) - x * Math.sin(a)], i); } return Q; };
const delta = (n) => { const base = passar(misto(n, SORRISO)), r = {}; for (const [e, m] of Object.entries(EXPRESSOES)) { let P = misto(n, m); if (/^olho/.test(n) && m.olhar) P = girado(P, m.olhar); P = passar(P); for (let i = 0; i < P.length; i++) P[i] -= base[i]; r[e] = P; } return r; };
const DX = Object.fromEntries(['cabeca', 'olho_D', 'olho_E', 'cilios'].map((n) => [n, delta(n)]));
const comAlvos = (n, D, comN) => { const p = prim(n), B = p.getAttribute('POSITION').getArray(), N0 = p.getAttribute('NORMAL').getArray(), I = p.getIndices().getArray(), al = {}; for (const [e, d] of Object.entries(D)) { let N; if (comN) { N = normais(B.map((v, i) => v + d[i]), I); for (let i = 0; i < N.length; i++) N[i] -= N0[i]; } al[e] = { P: d, N }; } porAlvos(p, al); no(n).getMesh().setExtras({ targetNames: Object.keys(al) }).setWeights(Object.keys(al).map(() => 0)); };
for (const [e, D] of Object.entries(DX.cabeca)) { // canto da boca caído; queixo e bochecha esticam sem enrugar
  const ca = EXPRESSOES[e].canto; if (ca) for (let i = 0; i < D.length; i += 3) { const x = Math.abs(cab[i] + D[i]), y = cab[i + 1] + D[i + 1]; if (cab[i + 2] > 0.05) { const w = Math.exp(-(((x - 0.088) / 0.034) ** 2)) * Math.exp(-(((y - 1.235) / 0.045) ** 2)); D[i + 1] += ca * w; D[i] += Math.sign(cab[i]) * 0.030 * w; D[i + 2] -= 0.030 * w; } }
  const av = EXPRESSOES[e].avanco; if (av) for (let i = 0; i < D.length; i += 3) { const x = Math.abs(cab[i]), y = cab[i + 1], c = boca(x), meio = c ? (c[0] + c[1]) / 2 : 1.26; if (cab[i + 2] < 0.02) continue; D[i + 2] += (y < meio ? av[1] * S(1.09, 1.14, y) : av[0] * (1 - S(meio + 0.02, meio + 0.07, y))) * (1 - S(0.05, 0.13, x)) * S(0.05, 0.2, cab[i + 2]); } // lábios para a frente: a boca aparece de perfil
  const Q = cab.map((q, i) => q + D[i]); alisar(Q, Icab, (i) => { const x = Math.abs(cab[3 * i]), y = cab[3 * i + 1]; if (cab[3 * i + 2] < 0.02) return 0; const c = boca(x); return c ? S(c[0] - 0.010, c[0] - 0.026, y) : S(1.30, 1.26, y); }, 50); for (let i = 0; i < D.length; i++) D[i] = Q[i] - cab[i];
}
trocar('cabeca', cab); comAlvos('cabeca', DX.cabeca, true);
for (const n of ['olho_D', 'olho_E', 'cilios']) { trocar(n, passar(misto(n, SORRISO))); comAlvos(n, DX[n]); }
for (const n of ['orelha_D', 'orelha_E']) { const s = n === 'orelha_E' ? 1 : -1, P = misto(n, {}); for (let i = 0; i < P.length; i += 3) { const x = P[i] * s, y = P[i + 1], z = P[i + 2]; P[i] = s * mix(0.206, 0.276, (x - 0.126) / 0.086); P[i + 1] = mix(1.246, 1.437, (y - 1.290) / 0.146); P[i + 2] = mix(-0.166, -0.034, (z + 0.116) / 0.106); } trocar(n, P); }
for (const n of ['dentes', 'gengiva']) no(n).dispose();
const vista = mirar(cab, Icab), toca = (x, y) => vista.frente(x, y)[2];

// ---------------------------------------------------------------- pele
const ficha = await bruto(path.join(aqui, '../ficha.png'));
const naSobr = (x, y) => { let m = 9; for (let i = 0; i <= 40; i++) { const a = curva(SOBR.eixo, i / 40); m = Math.min(m, Math.hypot(x - a[0], y - a[1])); } return m; };
const castanho = ([r, g, b]) => b / g < 0.70 || r < 120, fundo = ([r, , b]) => b > r * 0.93;
const frente = foto(ficha, 'frente', (u, v, c) => { const x = Math.abs(u + 0.004); if (fundo(c) || v < 1.075 || v > 1.64 || x > 0.218) return false; if (Math.hypot((x - 0.112) / 0.060, (v - 1.437) / 0.034) < 1) return false; if (naSobr(x, v) < 0.019) return false; const b = boca(x); if (b && v > b[0] - 0.005 && v < b[1] + 0.005) return false; return !((v > 1.50 || x > 0.195) && castanho(c)); });
const lado = foto(ficha, 'lado', (z, v, c) => { if (fundo(c) || v < 1.10 || v > 1.62 || z < -0.045 || z > 0.30) return false; if (z > 0.155 && v > 1.405 && v < 1.515) return false; if (z > 0.17 && v > 1.205 && v < 1.315) return false; return !((v > 1.33 && z < 0.08) || v > 1.5) || !castanho(c); });
const orelha = foto(ficha, 'lado', (z, v, c) => !fundo(c) && z < -0.030 && z > -0.170 && v > 1.24 && v < 1.442 && !(castanho(c) && c[0] < 135));
// vincos da ficha: [limites, pontos...], grossura, força e tom. Bravo entre as sobrancelhas, bolsa debaixo do olho, pés de galinha e o sulco do sorriso
const RUGAS = [
  [[[0, 0, 1.43, 1.53, 0.05], [0.023, 1.512], [0.013, 1.490], [0.012, 1.468], [0.019, 1.450]], 0.0042, 0.62, [176, 88, 62]],
  [[[0, 0, 1.37, 1.44, 0.19], [0.056, 1.412], [0.078, 1.3985], [0.107, 1.3935], [0.142, 1.4005], [0.166, 1.418]], 0.0042, 0.55, [188, 100, 72]],
  [[[0, 0, 1.40, 1.46, 0.22], [0.170, 1.437], [0.186, 1.432], [0.204, 1.433]], 0.0026, 0.35, [196, 112, 84]],
  [[[0, 0, 1.27, 1.37, 0.19], [0.078, 1.346], [0.115, 1.335], [0.148, 1.322], [0.158, 1.306], [0.155, 1.290]], 0.0055, 0.45, [190, 102, 74]],
];
const BASE = [240, 167, 134], n1024 = 1024;
{
  const W = n1024, H = W, T = new Float32Array(W * H * 3), cheio = new Uint8Array(W * H), UV = prim('cabeca').getAttribute('TEXCOORD_0').getArray(), N = prim('cabeca').getAttribute('NORMAL').getArray(), velha = await bruto(path.join(aqui, '../../montagem/tex_head.png'));
  // mapa do que se vê de frente, para separar o que está atrás do lábio e dentro do nariz
  const G = 400, Z = new Float32Array(G * G).fill(-9), gx = (x) => (x + 0.3) / 0.6 * G, gy = (y) => (y - 1.0) / 0.7 * G; { const a = new Float32Array(cab.length / 3 * 2); for (let i = 0; i < a.length / 2; i++) { a[2 * i] = gx(cab[3 * i]) / G; a[2 * i + 1] = gy(cab[3 * i + 1]) / G; } pontos(a, Icab, G, G, (x, y, t, w) => { const z = w.reduce((s, q, k) => s + q * cab[3 * Icab[t + k] + 2], 0), i = y * G + x; if (z > Z[i]) Z[i] = z; }); }
  pontos(UV, Icab, W, H, (x, y, t, w) => {
    const de = (A) => [0, 1, 2].map((k) => w.reduce((s, q, j) => s + q * A[3 * Icab[t + j] + k], 0)), p = de(cab), n = de(N), i = y * W + x, ax = Math.abs(p[0]); cheio[i] = 1;
    const tapado = Z[limita(Math.round(gy(p[1])), 0, G - 1) * G + limita(Math.round(gx(p[0])), 0, G - 1)] - p[2];
    const f1 = frente(ax - 0.004, p[1]), f2 = frente(-ax - 0.004, p[1]), l = lado(p[2], p[1]), fr = mistura(f1, f2, 0.5), kf = S(0.25, 0.72, n[2]) * S(1.085, 1.10, p[1]); let c = l; if (p[2] < -0.02) c = mistura(c, [226, 150, 116], S(-0.02, -0.12, p[2]));
    if (fr) c = mistura(c, fr, kf); c = mistura(c, BASE, 0.28);
    if (p[1] < 1.12 && p[2] < 0.13) c = mistura(c, [186, 114, 82], S(1.13, 1.07, p[1])); // pescoço na sombra do queixo
    if (ax < 0.13 && p[2] > 0.17) { const q = boca(ax), d = p[1] > (q[0] + q[1]) / 2 ? p[1] - q[1] : q[0] - p[1]; c = mistura(c, [214, 118, 98], 0.62 * (1 - S(0.003, p[1] > q[1] ? 0.0085 : 0.013, Math.abs(d))) * (1 - S(0.10, 0.13, ax))); } // lábio
    const b = boca(ax); // boca por dentro
    if (b && p[1] > b[0] - 0.02 && p[1] < b[1] + 0.012 && p[2] > 0.13) c = mistura(c, [96, 30, 30], S(0.010, 0.03, tapado));
    if (p[2] > 0.25 && p[1] < 1.325) c = mistura(c, [150, 74, 52], 0.55 * S(-0.35, -0.85, n[1]) * Math.exp(-(((ax - 0.032) / 0.020) ** 2))); // sombra da narina
    if (p[2] > 0.15) for (const [q, grosso, forca, tom] of RUGAS) { let m = 9, tt = 0; if (ax > q[0][4] || p[1] < q[0][2] || p[1] > q[0][3]) continue; for (let i = 0; i <= 36; i++) { const a = curva(q.slice(1), i / 36), d = Math.hypot(ax - a[0], p[1] - a[1]); if (d < m) { m = d; tt = i / 36; } } c = mistura(c, tom, forca * Math.exp(-((m / grosso) ** 2)) * Math.sin(Math.PI * limita(tt * 0.9 + 0.08)) ** 0.5); }
    const ui = x / W, vi = y / H; if (ui > 0.622 && vi < 0.31 && ui < 0.73) { const j = 3 * (Math.floor(vi * velha.H) * velha.W + Math.floor(ui * velha.W)); c = [velha.d[j], velha.d[j + 1], velha.d[j + 2]]; }
    T.set(c, 3 * i);
  });
  vazar(T, cheio, W, H); prim('cabeca').setMaterial(material('cabecaR47', await textura('Pele', T.map((v) => limita(v, 0, 255)), W, H)));
}
for (const n of ['orelha_D', 'orelha_E']) { const W = 256, H = 256, T = new Float32Array(W * H * 3), cheio = new Uint8Array(W * H), p = prim(n), UV = p.getAttribute('TEXCOORD_0').getArray(), P = p.getAttribute('POSITION').getArray(), I = p.getIndices().getArray(); pontos(UV, I, W, H, (x, y, t, w) => { const z = w.reduce((s, q, j) => s + q * P[3 * I[t + j] + 2], 0), v = w.reduce((s, q, j) => s + q * P[3 * I[t + j] + 1], 0), i = y * W + x; cheio[i] = 1; T.set(mistura(orelha(z, v) || BASE, BASE, 0.3), 3 * i); }); vazar(T, cheio, W, H); p.setMaterial(material(n + 'R47', await textura(n, T.map((v) => limita(v, 0, 255)), W, H))); }

// ---------------------------------------------------------------- olhos, sobrancelhas e dentes
const iris = material('olhoR47', await textura('Iris', pintaOlho(512), 512, 512, 92));
for (const n of ['olho_D', 'olho_E']) { const s = n === 'olho_E' ? 1 : -1, p = prim(n), P = p.getAttribute('POSITION').getArray(), UV = new Float32Array(P.length / 3 * 2); for (let i = 0; i < UV.length / 2; i++) { UV[2 * i] = limita(0.5 + (P[3 * i] - s * OLHO.x) / OLHO.quadro / 2, 0.01, 0.99); UV[2 * i + 1] = limita(0.5 - (P[3 * i + 1] - OLHO.y) / OLHO.quadro / 2, 0.01, 0.99); } p.getAttribute('TEXCOORD_0').setArray(UV); p.setMaterial(iris); }
prim('cilios').setMaterial(material('ciliosR47', null, [70, 38, 28]));
const pelo = material('sobrancelhaR47', null, [128, 82, 54]); // a sobrancelha é refeita sobre a pele de cada expressão
const junto = (lado) => { const g = sobrancelha(lado, toca), al = {}; for (const [e, D] of Object.entries(DX.cabeca)) { const v = mirar(cab.map((q, i) => q + D[i]), Icab), z = (x, y) => v.frente(x, y)[2]; al[e] = { P: sobrancelha(lado, z, EXPRESSOES[e].sobr).P.map((q, i) => q - g.P[i]) }; } return { ...g, alvos: al }; };
nova('sobrancelha_E', junto(1), pelo); nova('sobrancelha_D', junto(-1), pelo);
const marfim = material('dentesR47', null, [250, 246, 240]); 
// a fileira de baixo gira com a mandíbula: o ângulo vem do lábio de baixo. Com a boca quase fechada, as duas recuam
{
  let li = 0, m = 9; for (let j = 0; j < cab.length; j += 3) { const d = Math.hypot(cab[j], cab[j + 1] - 1.205, cab[j + 2] - 0.292); if (d < m) { m = d; li = j; } }
  const eixo = [0, 1.33, -0.02], raioL = cab[li + 2] - eixo[2], gira = (g, baixo) => { const al = {}; for (const [e, D] of Object.entries(DX.cabeca)) { const q = EXPRESSOES[e].jawOpen ?? 0, ang = baixo ? Math.max(-0.02, -D[li + 1] / raioL) * (q ? 1 : 0.5) : 0, P = new Float32Array(g.P.length); for (let i = 0; i < P.length; i += 3) { const y = g.P[i + 1] - eixo[1], z = g.P[i + 2] - eixo[2]; P[i + 1] = y * Math.cos(ang) - z * Math.sin(ang) - y; P[i + 2] = z * Math.cos(ang) + y * Math.sin(ang) - z; const [lx, rz] = EXPRESSOES[e].arcada ?? [1, 0]; P[i] = g.P[i] * (lx - 1); P[i + 2] += rz + (baixo ? 0.8 * (EXPRESSOES[e].avanco?.[1] ?? 0) : 0); if (EXPRESSOES[e].canto) P[i + 1] -= 2.6 * g.P[i] ** 2; } al[e] = { P }; } return { ...g, alvos: al }; };
  nova('dentes_cima', gira(dentes(true), false), marfim); nova('dentes_baixo', gira(dentes(false), true), marfim); nova('lingua', gira(lingua(), true), material('linguaR47', null, [196, 92, 88]));
}
// ---------------------------------------------------------------- cabelo
{
  for (const n of ['cabelo', 'fios']) no(n).dispose();
  // raio da pele por direção, numa grade de 3 graus
  const g = 3, A = 360 / g, B = 180 / g + 1, R = new Float32Array(A * B); for (let i = 0; i < cab.length; i += 3) { const d = sub([cab[i], cab[i + 1], cab[i + 2]], cb.C), r = tam(d), x = ((Math.round((Math.atan2(d[0], d[2]) * 180) / Math.PI / g) % A) + A) % A, y = Math.round(((Math.asin(d[1] / r) * 180) / Math.PI + 90) / g); R[y * A + x] = Math.max(R[y * A + x], r); }
  for (let n = 0; n < 40; n++) { const q = R.slice(); for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) if (!q[y * A + x]) { let s = 0, c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = q[limita(y + b, 0, B - 1) * A + ((x + a + A) % A)]; if (v) { s += v; c++; } } if (c) R[y * A + x] = s / c; } }
  for (let n = 0; n < 4; n++) { const q = R.slice(); for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) R[y * A + x] = (2 * q[y * A + x] + q[y * A + ((x + 1) % A)] + q[y * A + ((x + A - 1) % A)] + q[Math.min(B - 1, y + 1) * A + x] + q[Math.max(0, y - 1) * A + x]) / 6; }
  const pele = (d) => { const X = (((Math.atan2(d[0], d[2]) * 180) / Math.PI / g) + A) % A, Y = limita(((Math.asin(limita(d[1], -1, 1)) * 180) / Math.PI + 90) / g, 0, B - 1.001), i = X | 0, j = Y | 0, q = (a, b) => R[b * A + (a % A)]; return mix(mix(q(i, j), q(i + 1, j), X - i), mix(q(i, j + 1), q(i + 1, j + 1), X - i), Y - j); };
  const h = cb.volume(pele);
  // cor: cada ponto olha a vista da ficha que o vê melhor. No alto, que ninguém vê de cima, a amostra desce um pouco para dentro da silhueta
  const pelo = (c) => !fundo(c) && c[0] < 238 && c[0] > c[2] * 1.2 && (c[0] < 135 || c[2] / c[1] < 0.712), q35 = 35 * Math.PI / 180;
  const vf = foto(ficha, 'frente', (u, v, c) => pelo(c) && v > 1.36 && (v > 1.59 || Math.abs(u) > 0.216)), vl = foto(ficha, 'lado', (z, v, c) => pelo(c) && v > 1.15 && (z < 0.05 || v > 1.60) && (v > 1.44 || z < -0.17 || z > -0.02 || v < 1.24) && (z < -0.125 || v > 1.35)), vm = foto(ficha, 'meio', (u, v, c) => pelo(c) && v > 1.15 && (v > 1.58 || u > 0.13)), vc = foto(ficha, 'costas', (x, v, c) => pelo(c) && v > 1.165 && Math.abs(x) < 0.02 + (v - 1.15) * 1.05);
  // faixas por volta da cabeça, em graus: frente, três quartos (só há do lado esquerdo dele), perfil e costas
  const faixa = (a, x, y, l = 9) => S(x - l, x + l, a) * (1 - S(y - l, y + l, a)), cosq = Math.cos(q35), senq = Math.sin(q35);
  const cor = (p) => { const d = sub(p, cb.C), hz = Math.hypot(d[0], d[2]), e = Math.atan2(d[1], hz), e2 = e < 0.85 ? e : 0.85 + (e - 0.85) * 0.6, r = cb.raio(uni(d)), dh = hz > 1e-6 ? [d[0] / hz, d[2] / hz] : [0, 1], q = e < 0.85 ? p : [cb.C[0] + dh[0] * Math.cos(e2) * r, cb.C[1] + Math.sin(e2) * r * 0.985, cb.C[2] + dh[1] * Math.cos(e2) * r], z = Math.atan2(d[0], d[2]) * 180 / Math.PI, a = Math.abs(z) + 45 * (1 - S(1.66, 1.73, p[1])) * S(0.165, 0.205, Math.abs(p[0])) * (Math.abs(z) < 75 ? 1 : 0) * (1 - S(60, 75, Math.abs(z))), s = [0, 0, 0]; let w = 1e-9;
    for (const [f, k, u] of [[vf, z > 0 ? 1 - S(9, 27, a) : 1 - S(34, 54, a), q[0]], [vm, z > 0 ? faixa(a, 18, 50) : 0, q[0] * cosq - q[2] * senq], [vl, z > 0 ? faixa(a, 50, 128) : S(34, 54, a) * (1 - S(119, 137, a)), q[2]], [vc, S(119, 137, a), q[0]]]) { if (k < 0.003) continue; const c = f(u, q[1]); w += k; for (let t = 0; t < 3; t++) s[t] += k * c[t]; } return s.map((x) => x / w); };
  // relevo e cor saem das mechas traçadas: a crista pega luz, o sulco fica escuro, e os fios correm no sentido da mecha
  const ms = tracar(), W = 1280, H = 1024, T = new Float32Array(W * H * 3), pega = (A, k, j) => [0, 1, 2].map((c) => A[3 * (k * h.L + j) + c]);
  let NN = normais(h.P, h.I); for (let j = 0; j < h.L; j++) { const a = 3 * j, b = 3 * (cb.N * h.L + j), n = uni([0, 1, 2].map((c) => NN[a + c] + NN[b + c])); NN.set(n, a); NN.set(n, b); } const Q = h.P.slice(), alt = new Float32Array((cb.N + 1) * h.L);
  for (let k = 0; k <= cb.N; k++) for (let j = 0; j <= cb.M; j++) { const i = k * h.L + j; alt[i] = relevo(ms, pega(h.P, k, j)).h; }
  for (let k = 0; k <= cb.N; k++) for (let j = 0; j < h.L; j++) { const i = k * h.L + j, a = (alt[k * h.L + Math.min(j, cb.M)] - 0.004) * mix(1, 0.55, S(cb.M - 12, cb.M, j)) * (1 - h.rente[k] * 0.92 * S(cb.M - 26, cb.M - 2, j)); const n = j ? NN.subarray(3 * i, 3 * i + 3) : uni(sub(pega(h.P, 0, 0), cb.C)); for (let c = 0; c < 3; c++) Q[3 * i + c] += n[c] * a; }
  { const ruido = (n) => { const x = Math.sin(n * 91.7 + 5.3) * 43758.5453; return x - Math.floor(x); }, liso = (x, sem) => { const i = Math.floor(x), f = x - i; return mix(ruido(i + sem * 57), ruido(i + 1 + sem * 57), f * f * (3 - 2 * f)); };
    const Hh = new Float32Array(W * H), R = new Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (x / W) * cb.N, j = limita((y / H - 0.002) / 0.985, 0, 1) * cb.M, a = Math.min(cb.N - 1, k | 0), b = Math.min(cb.M - 1, j | 0), f = k - a, l = j - b, p = pega(h.P, a, b), q = pega(h.P, a + 1, b), r = pega(h.P, a, b + 1), t = pega(h.P, a + 1, b + 1), c = p.map((v, n) => mix(mix(v, q[n], f), mix(r[n], t[n], f), l)), e = relevo(ms, c); const q0 = cor(c); q0[1] = limita(q0[1], q0[0] * 0.67, q0[0] * 0.76); q0[2] = limita(q0[2], q0[0] * 0.43, q0[1] * 0.68); e.cor = q0; R[y * W + x] = e; }
    for (let i = 0; i < W * H; i++) { const e = R[i], id = e.m ? e.m.id : 99, lado = limita(Math.abs(e.lado), 0, 1.5);
      const larga = liso(e.metros * 120 + 20 + 0.5 * Math.sin(e.s * 9 + id), id + 7), fio = 0.5 * liso(e.metros * 340 + 40, id) + 0.5 * liso(e.metros * 800 + 90 + 0.6 * Math.sin(e.s * 30), id + 3);
      const sombra = e.coberta ? mix(0.62, 1, S(-0.001, 0.014, e.folga)) : mix(0.84, 1, S(0, 0.0035, e.folga)); // a mecha de cima faz sombra na que passa por baixo
      const c0 = e.cor, k = sombra * (1 + 0.12 * (larga - 0.5) + 0.13 * (fio - 0.5)) * (0.94 + 0.12 * (1 - lado ** 2));
      const baixo = S(0.975, 0.99, ((i / W) | 0) / H) * (1 - 0.6 * h.rente[Math.min(cb.N, Math.round((i % W) / W * cb.N))]), r0 = c0[0] * k, r = r0 < 90 ? 52 + r0 * 0.42 : r0, esc = 1 - S(60, 130, r); // a sombra é marrom, não cinza
      const kk = r / c0[0], px = [r, mix(c0[1] * kk, Math.min(c0[1] * kk, r * 0.69), esc), mix(c0[2] * kk, Math.min(c0[2] * kk, r * 0.44), esc)]; for (let c = 0; c < 3; c++) T[3 * i + c] = mix(px[c], [84, 56, 35][c], baixo); } }
  alisar(Q, h.I, (i) => (i % h.L < cb.M - 1 ? 0.5 : 0), 2);
  NN = normais(Q, h.I); for (let j = 0; j < h.L; j++) { const a = 3 * j, b = 3 * (cb.N * h.L + j), n = uni([0, 1, 2].map((c) => NN[a + c] + NN[b + c])); NN.set(n, a); NN.set(n, b); } { const n = uni(NN.subarray(3, 6)); for (let k = 0; k <= cb.N; k++) NN.set(n, 3 * k * h.L); }
  // as mechas do choque moram na mesma malha, recolhidas
  const ch = cb.chamas(pele), n0 = Q.length / 3, junta = (a, b) => { const r = new Float32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; }, I2 = new Uint32Array(h.I.length + ch.I.length); I2.set(h.I); ch.I.forEach((v, i) => (I2[h.I.length + i] = v + n0));
  const aP = junta(new Float32Array(Q.length), ch.A.map((v, i) => v - ch.P[i])), nCh = normais(ch.A, ch.I), P2 = junta(Q, ch.P), zero = new Float32Array(P2.length);
  for (let i = 0; i < n0; i++) { const j = i % h.L; if (j > cb.M) continue; const o = 0.9 * alt[i] * S(4, 20, j) * S(cb.M, cb.M - 14, j); for (let c = 0; c < 3; c++) aP[3 * i + c] = NN[3 * i + c] * o; const fr = S(0.10, 0.24, Q[3 * i + 2]) * S(cb.M + 2, cb.M - 30, j); aP[3 * i + 1] += 0.050 * fr; aP[3 * i + 2] -= 0.045 * fr; }
  // faixa de baixo da textura: as mechas do choque, da raiz escura à ponta clara, com fios no comprido
  const F2 = 64, TT = new Float32Array(W * (H + F2) * 3); TT.set(T); for (let y = 0; y < F2; y++) for (let x = 0; x < W; x++) { const t2 = x / W, al2 = (n) => { const q = Math.sin(n * 91.7 + 5.3) * 43758.5453; return q - Math.floor(q); }, fio = 0.5 * al2((y % 60) + 3) + 0.5 * al2(((y % 60) >> 2) + 70), a = S(0, 0.45, t2), b = S(0.4, 1, t2), k = 0.84 + 0.32 * fio; [[74, 138, 186], [49, 93, 136], [31, 58, 90]].forEach(([r0, r1, r2], c) => (TT[3 * ((H + y) * W + x) + c] = mix(mix(r0, r1, a), r2, b) * k)); }
  for (let i = 1; i < h.UV.length; i += 2) h.UV[i] *= H / (H + F2); for (let i = 1; i < ch.UV.length; i += 2) ch.UV[i] = (H + 4 + 56 * ch.UV[i]) / (H + F2);
  nova('cabelo', { P: P2, I: I2, N: junta(NN, nCh), UV: junta(h.UV, ch.UV), alvos: { arrepio: { P: aP } } }, material('cabeloR47', await textura('Cabelo', TT.map((v) => limita(v, 0, 255)), W, H + F2, 90)));
}
// ---------------------------------------------------------------- corpo
{
  const pos = (n) => pele.listJoints()[osso(n)].getWorldTranslation(), forma = (n, f) => trocar(n, passar(misto(n, {}), f));
  for (const n of ['camisa', 'gola', 'botoes']) forma(n, cp.polo);
  { // tecido mais liso: sobram só as dobras largas da ficha. A manga atrás do braço fica sem serrilhado
    const p = prim('camisa'), P = p.getAttribute('POSITION').getArray().slice(), I = p.getIndices().getArray();
    alisar(P, I, (i) => { const x = Math.abs(P[3 * i]), y = P[3 * i + 1]; return Math.max(0.8 * S(0.60, 0.63, y) * (1 - S(0.86, 0.95, y)) * (1 - S(0.19, 0.21, x)), S(0.125, 0.145, x) * (1 - S(0.215, 0.240, x)) * S(0.80, 0.83, y) * (1 - S(0.95, 1.0, y))); }, 24, 0); trocar('camisa', P); }
  forma('calca', cp.calca); { const p = prim('calca'), P = p.getAttribute('POSITION').getArray().slice(), Ic = p.getIndices().getArray();
    alisar(P, Ic, (i) => S(0.135, 0.175, P[3 * i + 1] - 0.1 * limita(P[3 * i + 2] + 0.02, 0, 0.1)) * (1 - S(0.56, 0.60, P[3 * i + 1])), 30, 0); alisar(P, Ic, (i) => (P[3 * i + 1] < 0.18 ? 0.8 : 0), 20); trocar('calca', P);
    cp.barra(P, p.getAttribute('NORMAL').getArray()); for (let i = 0; i < P.length; i += 3) { const k = 1 - 0.09 * S(0.565, 0.60, P[i + 1]); P[i] *= k; P[i + 2] = 0.03 + (P[i + 2] - 0.03) * k; } /* o cós fica por dentro da polo */ trocar('calca', P); }
  for (const n of ['tenis', 'sola', 'cadarco']) for (const l of ['_D', '_E']) forma(n + l, cp.tenis);
  for (const [n, s] of [['braco_E', 1], ['braco_D', -1]]) forma(n, cp.braco(pos, s));
  // dedos acompanham a mão maior: as juntas se afastam do punho na mesma medida
  for (const l of ['Left', 'Right']) { const anda = (o) => o.listChildren().forEach((c) => { c.setTranslation(c.getTranslation().map((v) => v * cp.MAO)); anda(c); }); anda(pele.listJoints()[osso(l + 'Hand')]); }
  const T3 = await import(pathToFileURL(path.join(process.cwd(), 'node_modules/three/build/three.module.js'))); for (const k of raiz.listSkins()) k.getInverseBindMatrices().setArray(Float32Array.from(k.listJoints().flatMap((o) => new T3.Matrix4().fromArray(o.getWorldMatrix()).invert().toArray())));
  // tecido e pele com as cores da ficha: guarda a trama e as costuras, troca o tom médio
  const tons = { camisa: [[37, 38, 52], 1024, 0.75], gola: [[34, 35, 49], 512, 0.75], calca: [[200, 169, 134], 1024, 0.6], braco_D: [[240, 163, 126], 512, 0.55], tenis_D: [[238, 236, 238], 512, 1], sola_D: [[240, 238, 240], 512, 1] }, feito = new Map();
  for (const [n, [tom, lado2, forca]] of Object.entries(tons)) { const m = prim(n).getMaterial(), t = m.getBaseColorTexture(), g = await sharp(Buffer.from(t.getImage())).removeAlpha().resize(lado2, lado2).raw().toBuffer(), UV = prim(n).getAttribute('TEXCOORD_0').getArray(), s = [0, 0, 0]; let c = 0; pontos(UV, prim(n).getIndices().getArray(), lado2, lado2, (x, y) => { const i = 3 * (y * lado2 + x); c++; for (let k = 0; k < 3; k++) s[k] += g[i + k]; }); const o = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) { const med = s[i % 3] / c; o[i] = limita(tom[i % 3] * Math.max(0.12, 1 + forca * (g[i] / med - 1)), 0, 255); } m.setBaseColorTexture(await textura(n.replace(/_.$/, ''), o, lado2, lado2, 86)).setName(n.replace(/_.$/, '') + 'R47'); }
}
// ---------------------------------------------------------------- saída
const { mergeDocuments, meshopt, unpartition, dedup } = exigir('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder } = exigir('meshoptimizer'); await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]); io.registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const cena = raiz.getDefaultScene() ?? raiz.listScenes()[0];
{ // a pegada do notebook na defesa vem da R44, com a pele nova
  const velho = await io.read(path.join(aqui, '../r44/animado.glb')), cenas = velho.getRoot().listScenes(), info = velho.getRoot().getDefaultScene().getExtras(); velho.getRoot().getDefaultScene().dispose(); void cenas;
  mergeDocuments(doc, velho); for (const m of raiz.listMaterials()) if (/R44$/.test(m.getName())) m.setName(m.getName().replace(/R44$/, 'R47'));
  raiz.setDefaultScene(cena); cena.setExtras({ variante: 'fight', revisao: 'R47', base: 'Original', luz: 'Cycles', blendSha256: info.blendSha256 });
}
// sai o que veio junto e nenhuma cena usa
{ const usa = new Set(); for (const c of raiz.listScenes()) c.traverse((n) => usa.add(n).add(n.getMesh())); for (const x of [...raiz.listNodes(), ...raiz.listMeshes()]) if (!usa.has(x)) x.dispose(); const mats = new Set(raiz.listMeshes().flatMap((m) => m.listPrimitives().map((p) => p.getMaterial()))); for (const m of raiz.listMaterials()) if (!mats.has(m)) m.dispose(); }
for (const n of raiz.listNodes()) if (n.getMesh()) n.getMesh().setName(n.getName());
for (const m of raiz.listMeshes()) for (const p of m.listPrimitives()) { const M2 = p.getMaterial(); if (m.getName() === 'botoes' && M2) M2.setName('botoesR47'); }
await doc.transform(dedup({ propertyTypes: ['Accessor', 'Texture'] }), prune({ keepExtras: true, keepLeaves: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }), unpartition());
const saida = process.env.SAIDA || path.join(aqui, 'animado.glb'); await io.write(saida, doc); console.log(saida, raiz.listMaterials().map((m) => m.getName()).join(' '));
