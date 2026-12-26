// Traça caminhos no próprio aparelho, sobre a rede guardada em dados/ruas.json.
// Nenhum endereço de partida ou chegada sai daqui.
{
const KX = 111320 * Math.cos((15.79 * Math.PI) / 180), KY = 110600, F = 1e5;
// peso de cada metro: ciclovia, rua até 40, acima de 40, 80 ou mais (não usa), passagem até a ciclovia, Eixão do Lazer
// (o Eixão só entra quando a pessoa diz que ele está fechado para carros)
const PESO = { ciclovia: [1, 1.7, 5, 0, 2, 0.8], curto: [1, 1.05, 1.5, 0, 1.2, 1], calmo: [1, 1.3, 60, 0, 1.5, 0.8], auto: [1, 1.3, 60, 0, 1.5, 0.8] };
// autopropelido (patinete, monociclo e parecidos): além de fugir de via acima de 40, foge de piso ruim e de ladeira
const PISO_RUIM = 4, LADEIRA = 0.04;
const dist = (a, b) => Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY);

/** Abre o arquivo compacto. Trecho: [de, para, classe, mão única, metros, desenho]. */
function abrir({ n, e, h, nm, r }) {
  const N = [], T = []; let x = 0, y = 0, alt = 0;
  const H = h && h.map((v) => (alt += v)); // altitude de cada esquina, em metros
  for (let i = 0; i < n.length; i += 2) N.push([(x += n[i]) / F, (y += n[i + 1]) / F]);
  let a = 0;
  for (let i = 0; i < e.length;) {
    a += e[i]; const b = a + e[i + 1], c = e[i + 2], m = e[i + 3], q = e[i + 4]; i += 5;
    const l = [N[a]]; let u = Math.round(N[a][0] * F), w = Math.round(N[a][1] * F);
    for (let k = 0; k < q; k++, i += 2) l.push([(u += e[i]) / F, (w += e[i + 1]) / F]);
    l.push(N[b]); T.push([a, b, (c >> 1) & 7, c & 1, m, l, c >> 4, (nm && r && nm[r[T.length]]) || '']);
  }
  const V = N.map(() => []);
  T.forEach((t, i) => { if (t[2] === 3) return; V[t[0]].push(i); if (!t[3]) V[t[1]].push(i); });
  const semEixao = (i) => T[i][2] !== 5;
  // esquinas de onde dá para ir e voltar: evita começar num pedaço solto do mapa
  const anda = (de, viz) => { const o = new Uint8Array(N.length), f = [de]; o[de] = 1; while (f.length) { const k = f.pop(); for (const z of viz(k)) if (!o[z]) { o[z] = 1; f.push(z); } } return o; };
  const volta = N.map(() => []);
  T.forEach((t) => { if (t[2] === 3 || t[2] === 5) return; volta[t[1]].push(t[0]); if (!t[3]) volta[t[0]].push(t[1]); });
  const outro = (i, k) => (T[i][0] === k ? T[i][1] : T[i][0]);
  let melhor = null;
  for (let s = 0, vezes = 0; s < N.length && vezes < 12; s += Math.ceil(N.length / 12), vezes++) {
    const ida = anda(s, (k) => V[k].filter(semEixao).map((i) => outro(i, k))), vem = anda(s, (k) => volta[k]);
    let q = 0; const o = ida.map((v, i) => { const z = v & vem[i]; q += z; return z; });
    if (!melhor || q > melhor.q) melhor = { q, o };
  }
  return { N, T, V, H, ok: melhor.o, parte: melhor.q / N.length };
}

/** Ponto da rede mais perto de um lugar: trecho, posição nele e metros até lá. */
function encostar(R, p, limite = 400) {
  let m = null; const dx = limite / KX, dy = limite / KY;
  R.T.forEach((t, i) => {
    if (t[2] > 2 || !R.ok[t[0]] || !R.ok[t[1]]) return;
    const l = t[5]; let antes = 0;
    for (let k = 1; k < l.length; k++) {
      const a = l[k - 1], b = l[k], z = dist(a, b);
      if (Math.min(a[0], b[0]) - dx > p[0] || Math.max(a[0], b[0]) + dx < p[0] || Math.min(a[1], b[1]) - dy > p[1] || Math.max(a[1], b[1]) + dy < p[1]) { antes += z; continue; }
      const ux = (b[0] - a[0]) * KX, uy = (b[1] - a[1]) * KY, q = ux * ux + uy * uy;
      const s = q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * KX * ux + (p[1] - a[1]) * KY * uy) / q)) : 0;
      const c = [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])], d = dist(p, c);
      // prefere rua calma a avenida quando as duas estão quase à mesma distância
      const nota = d + (t[2] === 2 ? 25 : 0);
      if (d <= limite && (!m || nota < m.nota)) m = { i, k, c, d, nota, m: antes + s * z };
      antes += z;
    }
  });
  return m;
}
const pedaco = (t, x, y) => { // desenho do trecho entre duas posições em metros
  const l = t[5], o = []; let s = 0, vira = x > y; if (vira) [x, y] = [y, x];
  const em = (k, d) => { const a = l[k - 1], b = l[k], z = dist(a, b) || 1, f = Math.max(0, Math.min(1, (d - s) / z)); return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]; };
  for (let k = 1; k < l.length; k++) { const z = dist(l[k - 1], l[k]); if (s + z >= x && !o.length) o.push(em(k, x)); if (o.length && s > x && s < y) o.push(l[k - 1]); if (s + z >= y) { o.push(em(k, y)); break; } s += z; }
  if (o.length < 2) o.push(l.at(-1));
  return vira ? o.reverse() : o;
};
const inteiro = (t) => t[5].slice(1).reduce((s, p, k) => s + dist(t[5][k], p), 0);

/** Menor custo de `de` até `para`; sem `para`, até a primeira ciclovia. */
function caminho(R, de, para, modo = 'ciclovia', eixao = false) {
  const P = PESO[modo].map((v, c) => (c === 5 && !eixao ? 0 : v)), d = new Map(), veio = new Map(), f = [];
  const poe = (v) => { let i = f.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (f[p][0] <= v[0]) break; f[i] = f[p]; i = p; } f[i] = v; };
  const tira = () => { const r = f[0], v = f.pop(); if (f.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= f.length) break; if (c + 1 < f.length && f[c + 1][0] < f[c][0]) c++; if (f[c][0] >= v[0]) break; f[i] = f[c]; i = c; } f[i] = v; } return r; };
  const A = R.T[de.i], za = inteiro(A), fim = para && R.T[para.i], zf = fim && inteiro(fim);
  const montar = (p) => montarCom(R, p);
  if (!para && A[2] === 0) return { l: [de.c], partes: [], m: 0 };
  const chega = (k, s, via) => { if (s < (d.get(k) ?? Infinity)) { d.set(k, s); veio.set(k, via); poe([s, k]); } };
  if (para && de.i === para.i && (!A[3] || para.m >= de.m)) return montar([[A, de.m, para.m]]);
  chega(A[1], (za - de.m) * P[A[2]], { t: A, x: de.m, y: za });
  if (!A[3]) chega(A[0], de.m * P[A[2]], { t: A, x: de.m, y: 0 });
  while (f.length) {
    const [s, k] = tira(); if (s > d.get(k)) continue;
    if (k === 'fim') return montar(refaz('fim'));
    if (para) {
      if (k === fim[0]) chega('fim', s + para.m * P[fim[2]], { t: fim, x: 0, y: para.m, de: k });
      if (k === fim[1] && !fim[3]) chega('fim', s + (zf - para.m) * P[fim[2]], { t: fim, x: zf, y: para.m, de: k });
    } else if (R.V[k].some((i) => R.T[i][2] === 0)) return montar(refaz(k));
    for (const i of R.V[k]) {
      const t = R.T[i]; if (!P[t[2]]) continue;
      const vai = t[0] === k, z = inteiro(t), para2 = vai ? t[1] : t[0]; let w = P[t[2]];
      if (modo === 'auto') {
        if (t[6] & 1) w *= PISO_RUIM;
        if (R.H && t[4] >= 40) w *= 1 + 25 * Math.max(0, Math.min(0.15, (R.H[para2] - R.H[k]) / t[4]) - LADEIRA);
      }
      chega(para2, s + t[4] * w, { t, x: vai ? 0 : z, y: vai ? z : 0, de: k });
    }
  }
  return null;
  function refaz(k) { const o = []; while (k !== undefined) { const v = veio.get(k); o.unshift([v.t, v.x, v.y]); k = v.de; } return o; }
}
function montarCom(R, p) {
  const partes = [], l = [], perfil = [], nos = []; let m = 0, ruim = 0, escuro = 0;
  for (const [t, x, y] of p) {
    const g = pedaco(t, x, y), z = Math.abs(x - y), c = t[2] === 4 ? 1 : t[2] === 5 ? 3 : t[2];
    nos.push({ m, n: t[7], z }); // esquina em que começa cada trecho, com o nome da rua
    if (R.H) { const a = R.H[t[0]], b = R.H[t[1]], n = inteiro(t) || 1; perfil.push([m, a + ((b - a) * x) / n], [m + z, a + ((b - a) * y) / n]); }
    m += z; if (t[6] & 1) ruim += z; if (t[6] & 2) escuro += z;
    if (partes.at(-1)?.c === c) { partes.at(-1).m += z; partes.at(-1).l.push(...g.slice(1)); } else partes.push({ c, m: z, l: g });
    l.push(...(l.length ? g.slice(1) : g));
  }
  return { l, partes, nos, m, ruim, escuro, ...subidas(perfil) };
}
/** Subida acumulada e trecho mais íngreme. O relevo vem de satélite e tem ruído de prédios e árvores:
 *  a conta usa a média de 300 m em volta de cada ponto e ignora desníveis menores que 4 m. */
function subidas(bruto) {
  if (bruto.length < 2) return {};
  const total = bruto.at(-1)[0], em = (d) => { let k = 1; while (k < bruto.length - 1 && bruto[k][0] < d) k++; const [a, ha] = bruto[k - 1], [b, hb] = bruto[k]; return b > a ? ha + ((hb - ha) * (d - a)) / (b - a) : hb; };
  const passo = Math.max(25, total / 400), perfil = [];
  for (let d = 0; d <= total + 1; d += passo) { let s = 0, n = 0; for (let x = Math.max(0, d - 150); x <= Math.min(total, d + 150); x += 50) { s += em(x); n++; } perfil.push([Math.min(d, total), s / n]); }
  let sobe = 0, base = perfil[0][1], topo = base, pior = 0, min = base, max = base;
  for (const [, h] of perfil) {
    min = Math.min(min, h); max = Math.max(max, h);
    if (h > topo) topo = h;
    else if (topo - h >= 4) { if (topo - base >= 4) sobe += topo - base; base = topo = h; }
    if (h < base) base = topo = h;
  }
  if (topo - base >= 4) sobe += topo - base;
  const n = Math.ceil(200 / passo); // inclinação medida em trechos de uns 200 m
  for (let i = n; i < perfil.length; i++) pior = Math.max(pior, (perfil[i][1] - perfil[i - n][1]) / (perfil[i][0] - perfil[i - n][0]));
  return { perfil, sobe: Math.round(sobe), pior: Math.round(pior * 100), min: Math.round(min), max: Math.round(max) };
}
/** Ponto de uma linha mais perto de `p`: metros desde o começo e distância até a linha. Com `de` e `ate` (metros), só olha esse pedaço da linha; devolve null se o pedaço não existe. */
function aoLongo(l, p, de = -Infinity, ate = Infinity) {
  let m = null, s = 0;
  for (let k = 1; k < l.length; k++) {
    const a = l[k - 1], b = l[k], z = dist(a, b);
    if (s + z < de || s > ate) { s += z; continue; }
    const ux = (b[0] - a[0]) * KX, uy = (b[1] - a[1]) * KY, q = ux * ux + uy * uy;
    const f = q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * KX * ux + (p[1] - a[1]) * KY * uy) / q)) : 0;
    const d = dist(p, [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]);
    if (!m || d < m.d) m = { d, m: s + f * z };
    s += z;
  }
  return m;
}
globalThis.ROTAS = { abrir, encostar, caminho, aoLongo, dist };
}
