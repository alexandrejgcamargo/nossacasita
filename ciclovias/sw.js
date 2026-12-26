// O sw.js da casita vale para o site todo e guarda a última página aberta como cópia do app.
// Este arquivo vale só para /ciclovias/ e usa gavetas com nome próprio: nunca mexe na cópia da casita.
const PAGINA = 'ciclovias-pagina-v1', MAPA = 'ciclovias-mapa-v1', BAIXADO = 'ciclovias-baixado-v1', TETO = 700;
const BLOCO = /\/\d+\/\d+\/\d+\.\w+$/;
const FIXOS = ['./', 'rotas.js', 'dados/dados.js', 'dados/ruas.json', 'lib/maplibre-gl.js', 'lib/maplibre-gl.css', 'fontes/urbanist.woff2', 'fontes/reddit-sans.woff2', 'imagens/segurar.webp', 'imagens/longe.webp', 'imagens/avatar-xan.webp', 'imagens/avatar-isa.webp', 'imagens/autopropelido.webp', 'icone.svg', 'manifest.webmanifest'];

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(PAGINA).then((c) => Promise.allSettled(FIXOS.map((u) => c.add(u))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('ciclovias-') && k !== PAGINA && k !== MAPA && k !== BAIXADO).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));

/** Apaga os blocos de mapa mais antigos quando a gaveta passa do teto. */
async function aparar() { const c = await caches.open(MAPA), ks = (await c.keys()).filter((k) => BLOCO.test(new URL(k.url).pathname)); for (const k of ks.slice(0, Math.max(0, ks.length - TETO))) await c.delete(k); }
/** Sem rede, serve o mesmo bloco de uma versão anterior do mapa de base: o endereço muda a cada semana, o bairro não. */
async function antigo(u) {
  const fim = u.pathname.match(BLOCO)?.[0]; if (!fim) return null;
  for (const n of [BAIXADO, MAPA]) { const c = await caches.open(n); for (const k of await c.keys()) if (k.url.endsWith(fim) && new URL(k.url).pathname.split('/')[1] === u.pathname.split('/')[1]) return c.match(k); }
  return null;
}

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // a página e os dados: a rede primeiro, para a atualização chegar; sem rede, a cópia guardada
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(PAGINA).then((c) => c.put(u.pathname.endsWith('/') ? './' : r, y)); } return x; })
      .catch(async () => (await caches.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' && (await caches.match('./'))) || Response.error()));
    return;
  }
  // mapa de base (OpenFreeMap, dados abertos): guarda o que já foi visto. A imagem de satélite não é guardada.
  if (u.hostname === 'tiles.openfreemap.org') {
    e.respondWith(caches.open(MAPA).then(async (c) => {
      const bloco = BLOCO.test(u.pathname), tem = (await c.match(r)) || (await (await caches.open(BAIXADO)).match(r));
      if (tem && bloco) return tem; // bloco de mapa já visto não muda: nem pede de novo
      const busca = fetch(r).then((x) => { if (x.ok) { c.put(r, x.clone()); if (bloco) aparar(); } return x; });
      if (!tem) return bloco ? busca.catch(async (e) => (await antigo(u)) || Promise.reject(e)) : busca;
      busca.catch(() => {}); // estilo, letras e ícones: entrega o guardado e renova por trás
      return tem;
    }));
  }
});
