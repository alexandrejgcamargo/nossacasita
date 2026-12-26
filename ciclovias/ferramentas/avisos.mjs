// Calcula onde a ciclovia pede atenção: cruzamentos com vias movimentadas,
// interrupções (acaba e continua adiante) e pontas (acaba sem continuação).
// Tudo sai do desenho do OpenStreetMap; ninguém conferiu na rua.
import { dentro } from './regras.mjs';

const MOVIMENTADA = /^(motorway|trunk|primary|secondary)(_link)?$/;
const JUNTA = 45; // metros: pistas da mesma avenida viram um aviso só
const VAO = 120; // metros: distância máxima para chamar de interrupção
const RAMAL = 60; // metros: pontas de ramais menores que isso são acessos, não fim de ciclovia

const KX = 111320 * Math.cos((15.79 * Math.PI) / 180), KY = 110600;
export const ll = (p) => [+(p[0] / KX).toFixed(5), +(p[1] / KY).toFixed(5)];
export const chave = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
export const xy = (p) => [p.lon * KX, p.lat * KY];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sim = (v) => v && v !== 'no';
const nivel = (t) => (t.layer ? +t.layer : sim(t.tunnel) ? -1 : sim(t.bridge) ? 1 : 0);

export function cruza(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], q = r[0] * s[1] - r[1] * s[0];
  if (!q) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / q, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / q;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * r[0], a[1] + t * r[1]] : null;
}
export function noSegmento(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy;
  const t = q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / q)) : 0;
  return [a[0] + t * dx, a[1] + t * dy];
}
export const segmentos = (l) => l.slice(1).map((p, i) => [l[i], p]);

/** @param ciclos vias já classificadas, na forma {t: etiquetas, g: geometria} */
export function avisos(elementos, ciclos) {
  const ruas = elementos.filter((e) => e.type === 'way' && e.geometry && MOVIMENTADA.test(e.tags?.highway || ''))
    .flatMap((e) => segmentos(e.geometry.filter(Boolean).map(xy)).map(([a, b]) => ({ a, b, t: e.tags, n: nivel(e.tags) })));
  const sinais = elementos.filter((e) => e.type === 'node' && (/traffic_signals/.test(e.tags?.highway || '') || e.tags?.crossing === 'traffic_signals')).map(xy);
  const vias = ciclos.map((c) => ({ ...c, l: c.g.map(xy), n: nivel(c.t) }));
  const batidas = (a, b, n) => ruas.flatMap((r) => {
    if (r.n !== n || Math.max(r.a[0], r.b[0]) < Math.min(a[0], b[0]) || Math.min(r.a[0], r.b[0]) > Math.max(a[0], b[0])) return [];
    const p = cruza(a, b, r.a, r.b);
    return p ? [{ p, t: r.t }] : [];
  });

  // 1. cruzamentos no mesmo nível
  const achados = vias.flatMap((v) => (/^(cycleway|path|footway|pedestrian)$/.test(v.t.highway) ? segmentos(v.l).flatMap(([a, b]) => batidas(a, b, v.n)) : []));

  // 2. pontas soltas da rede
  const grau = new Map(), pai = new Map();
  const raiz = (k) => { while (pai.get(k) !== k) k = pai.get(k); return k; };
  for (const v of vias) {
    v.l.forEach((p, i) => { const k = chave(p); grau.set(k, (grau.get(k) || 0) + (i && i < v.l.length - 1 ? 2 : 1)); if (!pai.has(k)) pai.set(k, k); });
    for (const [a, b] of segmentos(v.l)) pai.set(raiz(chave(a)), raiz(chave(b)));
  }
  const tamanho = new Map();
  for (const v of vias) { const k = raiz(chave(v.l[0])); tamanho.set(k, (tamanho.get(k) || 0) + segmentos(v.l).reduce((s, [a, b]) => s + dist(a, b), 0)); }
  const vizinhos = new Map();
  for (const v of vias) for (const [a, b] of segmentos(v.l)) for (const [x, y] of [[a, b], [b, a]]) { const k = chave(x); vizinhos.set(k, [...(vizinhos.get(k) || []), y]); }
  // comprimento do trecho até a próxima bifurcação
  const ramal = (p) => { let s = 0, de = null, em = p; for (;;) { const v = (vizinhos.get(chave(em)) || []).filter((q) => !de || chave(q) !== chave(de)); if (v.length !== 1) return v.length ? s : Infinity; s += dist(em, v[0]); de = em; em = v[0]; if (s > 1000) return s; } };

  const pontas = [];
  for (const v of vias) for (const p of [v.l[0], v.l.at(-1)]) if (grau.get(chave(p)) === 1) pontas.push({ p, v, r: raiz(chave(p)) });
  const vaos = [], fins = [];
  for (const e of pontas) {
    let m = null;
    for (const o of vias) for (const [a, b] of segmentos(o.l)) {
      if (raiz(chave(a)) === e.r) continue;
      const q = noSegmento(e.p, a, b), d = dist(e.p, q);
      if (!m || d < m.d) m = { d, q, o };
    }
    if (m && m.d < 15) continue; // encosta em outra: falha de desenho, não de rua
    if (m && m.d <= VAO) {
      const b = batidas(e.p, m.q, e.v.n);
      if (b.length) achados.push(...b.map((x) => ({ ...x, vao: true })));
      else vaos.push({ p: e.p, q: m.q, d: m.d });
    } else if (ramal(e.p) >= RAMAL && tamanho.get(e.r) >= 150) fins.push({ p: e.p });
  }

  // junta o que é o mesmo lugar
  const grupos = [];
  for (const x of achados) {
    const g = grupos.filter((g) => g.some((y) => dist(x.p, y.p) < JUNTA));
    const novo = [x, ...g.flat()];
    for (const v of g) grupos.splice(grupos.indexOf(v), 1);
    grupos.push(novo);
  }
  const saida = grupos.map((g) => {
    const m = [0, 1].map((i) => g.reduce((s, x) => s + x.p[i], 0) / g.length);
    const p = g.map((x) => x.p).sort((a, b) => dist(a, m) - dist(b, m))[0];
    // nome da via mais importante do grupo; alças de acesso só contam se não houver via principal
    const peso = (t) => ['motorway', 'trunk', 'primary', 'secondary'].indexOf(t.highway.replace('_link', '')) + (/_link$/.test(t.highway) ? 10 : 0);
    const menor = Math.min(...g.map((x) => peso(x.t)));
    const nomes = [...new Set(g.filter((x) => x.t.name && peso(x.t) === menor).map((x) => x.t.name))], v = Math.max(0, ...g.map((x) => parseInt(x.t.maxspeed) || 0));
    const so = g.every((x) => /_link$/.test(x.t.highway));
    return { k: 'cruza', c: ll(p), n: nomes.slice(0, 2).join(' e '), v, s: sinais.some((s) => g.some((x) => dist(s, x.p) < 25)), f: !so && (menor < 3 || v >= 60), a: so, i: g.every((x) => x.vao) };
  });
  const usados = [];
  for (const v of vaos.sort((a, b) => a.d - b.d)) {
    if (usados.some((u) => (dist(u.p, v.p) < 25 && dist(u.q, v.q) < 25) || (dist(u.p, v.q) < 25 && dist(u.q, v.p) < 25))) continue;
    usados.push(v);
    saida.push({ k: 'vao', c: ll(v.p), ate: ll(v.q), d: Math.max(10, Math.round(v.d / 10) * 10) });
  }
  for (const f of fins) saida.push({ k: 'fim', c: ll(f.p) });
  return saida.filter((x) => dentro(x.c));
}
