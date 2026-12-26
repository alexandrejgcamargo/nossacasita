// Passeios sugeridos: pontos de passagem [lon, lat]; o caminho é achado sobre as ciclovias mapeadas.
// Troque `testado` para a data em que alguém pedalou o trajeto inteiro, por exemplo '2027-01-10'.
import { chave, dist, ll, xy, segmentos, noSegmento } from './avisos.mjs';

export const PASSEIOS = [
  { id: 'parque', n: 'Volta do Parque da Cidade', testado: '', km: [7, 13], por: [[-47.92508, -15.80992], [-47.9104, -15.80167], [-47.9006, -15.7911], [-47.8994, -15.7949], [-47.907, -15.80373], [-47.9164, -15.8041], [-47.9154, -15.8072], [-47.922, -15.81167], [-47.92508, -15.80992]] },
  { id: 'l1-sul', n: 'L1 Sul, da 202 à 216', testado: '', km: [4, 7], por: [[-47.88456, -15.80504], [-47.92312, -15.83708]] },
  { id: 'l2-sul', n: 'L2 Sul, da 402 à 416', testado: '', km: [4.5, 8], por: [[-47.8808, -15.80644], [-47.92136, -15.83956]] },
  { id: 'w1-norte', n: 'W1 Norte, da 116 à 102', testado: '', km: [4.5, 7], por: [[-47.89545, -15.73778], [-47.88432, -15.78321]] },
  { id: 'sudoeste', n: 'Sudoeste até o Parque da Cidade', testado: '', km: [2.5, 6], por: [[-47.92968, -15.78207], [-47.9332, -15.79811], [-47.92508, -15.80992]] },
];
const PULO = 25; // metros: emenda pequena entre pontas que quase se tocam

export function passeios(vias, avisos) {
  const nos = new Map(), liga = (a, b, d, v) => { nos.get(chave(a)).v.push([chave(b), d, v]); };
  const linhas = vias.map((v) => ({ v, l: v.g.map(xy) }));
  for (const { l } of linhas) for (const p of l) if (!nos.has(chave(p))) nos.set(chave(p), { p, v: [] });
  for (const { v, l } of linhas) for (const [a, b] of segmentos(l)) { const d = dist(a, b); liga(a, b, d, v); liga(b, a, d, v); }
  const todos = [...nos.values()];
  for (const n of todos) if (n.v.length === 1) for (const o of todos) { const d = dist(n.p, o.p); if (o !== n && d <= PULO && !n.v.some(([k]) => k === chave(o.p))) { liga(n.p, o.p, d * 3, null); liga(o.p, n.p, d * 3, null); } }
  const perto = (c) => { const p = xy({ lon: c[0], lat: c[1] }); return chave(todos.reduce((m, n) => (dist(n.p, p) < dist(m.p, p) ? n : m)).p); };
  function caminho(de, ate) {
    const d = new Map([[de, 0]]), antes = new Map(), fila = new Set([de]);
    while (fila.size) {
      let k = null; for (const x of fila) if (k === null || d.get(x) < d.get(k)) k = x;
      fila.delete(k); if (k === ate) break;
      for (const [o, c] of nos.get(k).v) { const s = d.get(k) + c; if (s < (d.get(o) ?? Infinity)) { d.set(o, s); antes.set(o, k); fila.add(o); } }
    }
    if (!d.has(ate)) return null;
    const r = [ate]; while (r[0] !== de) r.unshift(antes.get(r[0])); return r;
  }
  return PASSEIOS.flatMap((q) => {
    const pts = q.por.map(perto); let r = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const c = caminho(pts[i - 1], pts[i]); if (!c) { console.warn(`Passeio "${q.n}" ficou sem caminho e saiu da lista.`); return []; } r.push(...c.slice(1)); }
    const l = r.map((k) => nos.get(k).p), m = segmentos(l).reduce((s, [a, b]) => s + dist(a, b), 0);
    if (m < q.km[0] * 1000 || m > q.km[1] * 1000) { console.warn(`Passeio "${q.n}" mudou para ${(m / 1000).toFixed(1)} km e saiu da lista. Confira os pontos.`); return []; }
    const na = avisos.filter((a) => a.k !== 'fim' && segmentos(l).some(([a1, b1]) => { const p = xy({ lon: a.c[0], lat: a.c[1] }); return dist(p, noSegmento(p, a1, b1)) < 15; }));
    return [{ id: q.id, n: q.n, testado: q.testado, m: Math.round(m), x: na.filter((a) => a.k === 'cruza').length, s: na.filter((a) => a.k === 'cruza' && a.s).length, v: na.filter((a) => a.k === 'vao').length, volta: pts[0] === pts.at(-1), c: l.map(ll) }];
  });
}
