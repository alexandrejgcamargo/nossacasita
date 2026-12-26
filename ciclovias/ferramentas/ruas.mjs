// Monta a rede usada para pintar as ruas e traçar caminhos: ruas, ciclovias e as passagens entre elas.
import { cruza, dist, noSegmento, segmentos, xy } from './avisos.mjs';

const RUA = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road|busway)(_link)?$/;
const FECHADA = ['no', 'private'];
const EIXAO = /^Eixo Rodoviário( Norte| Sul)?$/; // pistas do Eixão do Lazer: classe 5, fora do caminho comum
const RUIM = /^(unpaved|gravel|fine_gravel|dirt|earth|ground|grass|sand|mud|cobblestone|sett|unhewn_cobblestone|pebblestone|compacted)$/;
/** Sinais do trecho: 1 piso ruim para roda pequena, 2 sem iluminação segundo o mapa. */
const sinais = (t) => (RUIM.test(t.surface || '') || /^(bad|very_bad|horrible|very_horrible|impassable)$/.test(t.smoothness || '') ? 1 : 0) + (t.lit === 'no' ? 2 : 0);
const LIGA = 30; // metros: distância máxima entre uma esquina e a ciclovia ao lado dela

/** 1: até 40 km/h ou rua comum sem informação. 2: acima de 40, ou avenida sem informação. 3: 80 ou mais, só desenho. */
export function classe(t) {
  const v = parseInt(t.maxspeed) || 0, h = t.highway.replace('_link', '');
  if (h === 'motorway' || v >= 80 || (h === 'trunk' && !v && !/_link$/.test(t.highway))) return 3;
  if (v) return v > 40 ? 2 : 1;
  return ['trunk', 'primary', 'secondary'].includes(h) ? 2 : 1;
}
const mao = (t) => (t.oneway === '-1' ? -1 : ['yes', '1', 'true'].includes(t.oneway) || t.junction === 'roundabout' ? 1 : 0);
const sim = (v) => v && v !== 'no', nivel = (t) => (t.layer ? +t.layer : sim(t.tunnel) ? -1 : sim(t.bridge) ? 1 : 0);

function simplificar(l, tol = 2.5) {
  if (l.length < 3) return l;
  let m = 0, k = 0;
  for (let i = 1; i < l.length - 1; i++) { const d = dist(l[i], noSegmento(l[i], l[0], l.at(-1))); if (d > m) { m = d; k = i; } }
  return m <= tol ? [l[0], l.at(-1)] : [...simplificar(l.slice(0, k + 1), tol).slice(0, -1), ...simplificar(l.slice(k), tol)];
}
/** Índice em quadrados de 100 m para achar vizinhos sem comparar tudo com tudo. */
function grade() {
  const g = new Map(), c = (v) => Math.floor(v / 100);
  return {
    por(s) { for (let x = c(Math.min(s.a[0], s.b[0])); x <= c(Math.max(s.a[0], s.b[0])); x++) for (let y = c(Math.min(s.a[1], s.b[1])); y <= c(Math.max(s.a[1], s.b[1])); y++) { const k = x + ',' + y; (g.get(k) || g.set(k, []).get(k)).push(s); } },
    perto(a, b, r) { const o = new Set(); for (let x = c(Math.min(a[0], b[0]) - r); x <= c(Math.max(a[0], b[0]) + r); x++) for (let y = c(Math.min(a[1], b[1]) - r); y <= c(Math.max(a[1], b[1]) + r); y++) for (const s of g.get(x + ',' + y) || []) o.add(s); return o; },
  };
}

export function rede(elementos, ciclos) {
  const daCiclovia = new Set(ciclos.map((c) => c.g));
  const linhas = ciclos.map((c) => ({ t: c.t, l: c.g.map(xy), c: 0, m: RUA.test(c.t.highway) ? mao(c.t) : 0, n: nivel(c.t) }));
  for (const e of elementos) {
    const t = e.tags || {};
    if (e.type !== 'way' || !e.geometry || !RUA.test(t.highway || '') || daCiclovia.has(e.geometry)) continue;
    if (FECHADA.includes(t.access) && !['yes', 'designated', 'permissive'].includes(t.bicycle)) continue;
    const l = e.geometry.filter(Boolean).map(xy);
    if (l.length > 1) linhas.push({ t, l, ...(EIXAO.test(t.name || '') && t.highway === 'trunk' && !sim(t.tunnel) ? { c: 5, m: 0 } : { c: t.bicycle === 'no' ? 3 : classe(t), m: t['oneway:bicycle'] === 'no' ? 0 : mao(t) }), n: nivel(t) });
  }
  const chave = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  // alças que só servem para entrar no Eixão ou sair dele acompanham o Eixão
  const doEixao = new Set(linhas.filter((v) => v.c === 5).flatMap((v) => v.l.map(chave)));
  for (const v of linhas) if (v.c && v.c !== 5 && /_link$/.test(v.t.highway) && (doEixao.has(chave(v.l[0])) || doEixao.has(chave(v.l.at(-1))))) { v.c = 5; v.m = 0; }

  // cruzamento desenhado sem ponto em comum: abre um ponto nas duas linhas
  const g = grade(), novos = new Map();
  linhas.forEach((v) => { if (v.c) segmentos(v.l).forEach(([a, b], i) => g.por({ a, b, v, i })); });
  const abrir = (v, i, p) => { if (!novos.has(v)) novos.set(v, []); novos.get(v).push([i, p]); };
  for (const v of linhas) if (!v.c) segmentos(v.l).forEach(([a, b], i) => {
    for (const s of g.perto(a, b, 0)) {
      if (s.v.n !== v.n) continue;
      const p = cruza(a, b, s.a, s.b);
      if (p && [a, b, s.a, s.b].every((q) => dist(p, q) > 0.5)) { abrir(v, i, p); abrir(s.v, s.i, p); }
    }
  });
  for (const [v, x] of novos) v.l = v.l.flatMap((p, i) => [p, ...x.filter(([k]) => k === i).map(([, q]) => q).sort((q, r) => dist(p, q) - dist(p, r))]);

  const uso = new Map();
  for (const v of linhas) v.l.forEach((p, i) => uso.set(chave(p), (uso.get(chave(p)) || 0) + (i && i < v.l.length - 1 ? 1 : 2)));

  // passagens: da esquina ou do fim da rua até a ciclovia ao lado, sem atravessar via acima de 40
  const nosRua = new Map(), gc = grade();
  for (const v of linhas) if (v.c === 1 || v.c === 2) v.l.forEach((p, i) => { if (uso.get(chave(p)) > 1) nosRua.set(chave(p), { p, n: v.n }); });
  linhas.forEach((v) => { if (!v.c) segmentos(v.l).forEach(([a, b]) => gc.por({ a, b, v })); });
  const nosCiclo = new Set(linhas.filter((v) => !v.c).flatMap((v) => v.l.map(chave))), passagens = [];
  for (const [k, { p, n }] of nosRua) {
    if (nosCiclo.has(k)) continue;
    let m = null;
    for (const s of gc.perto(p, p, LIGA)) if (s.v.n === n) for (const q of s.v.l) { const d = dist(p, q); if (d <= LIGA && (!m || d < m.d)) m = { d, q }; }
    if (!m) continue;
    let livre = true;
    for (const s of g.perto(p, m.q, 0)) if (s.v.c > 1) { const x = cruza(p, m.q, s.a, s.b); if (x && dist(x, p) > 1) livre = false; }
    if (livre) { passagens.push({ l: [p, m.q], c: 4, m: 0 }); uso.set(chave(m.q), 9); uso.set(k, 9); }
  }

  // guarda só esquinas; o resto vira desenho do trecho
  const nos = new Map(), N = [], E = [], int = (p) => xyInt(p), nomes = [''], lugarDoNome = new Map([['', 0]]);
  // nome da rua de cada trecho, para dizer onde virar
  const nome = (t) => { const n = (t?.name || '').trim(); if (!lugarDoNome.has(n)) { lugarDoNome.set(n, nomes.length); nomes.push(n); } return lugarDoNome.get(n); };
  const no = (p) => { const k = chave(p); if (!nos.has(k)) { nos.set(k, N.length); N.push(int(p)); } return nos.get(k); };
  for (const v of [...linhas, ...passagens]) {
    let de = 0;
    for (let i = 1; i < v.l.length; i++) {
      if (i < v.l.length - 1 && uso.get(chave(v.l[i])) < 2) continue;
      const t = v.l.slice(de, i + 1); de = i;
      if (chave(t[0]) === chave(t.at(-1)) && t.length < 3) continue;
      const m = Math.round(segmentos(t).reduce((s, [a, b]) => s + dist(a, b), 0));
      const s = simplificar(v.m < 0 ? t.slice().reverse() : t);
      E.push([no(s[0]), no(s.at(-1)), v.c * 2 + (v.m ? 1 : 0) + 16 * (v.t ? sinais(v.t) : 0), m, s.slice(1, -1).map(int), nome(v.t)]);
    }
  }
  return { ...compactar(N, E), nm: nomes };
}
const KX = 111320 * Math.cos((15.79 * Math.PI) / 180), KY = 110600;
const xyInt = (p) => [Math.round((p[0] / KX) * 1e5), Math.round((p[1] / KY) * 1e5)];
/** Números inteiros (graus × 100 mil), sempre como diferença do ponto anterior. */
function compactar(N, E) {
  // esquinas vizinhas ficam com números próximos, e o arquivo encolhe
  const ordem = N.map((_, i) => i).sort((a, b) => Math.floor(N[a][0] / 300) - Math.floor(N[b][0] / 300) || N[a][1] - N[b][1]), para = [];
  ordem.forEach((v, i) => { para[v] = i; });
  let x = 0, y = 0; const n = [];
  for (const i of ordem) { n.push(N[i][0] - x, N[i][1] - y); [x, y] = N[i]; }
  let ant = 0; const e = [], r = [];
  for (const [a, b, c, m, meio, nome] of E.map((v) => [para[v[0]], para[v[1]], v[2], v[3], v[4], v[5]]).sort((p, q) => p[0] - q[0])) {
    e.push(a - ant, b - a, c, m, meio.length); ant = a; r.push(nome);
    let [u, w] = N[ordem[a]]; for (const [p, q] of meio) { e.push(p - u, q - w); u = p; w = q; }
  }
  return { n, e, r };
}
