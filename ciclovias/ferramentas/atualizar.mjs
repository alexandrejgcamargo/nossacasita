// Baixa as ciclovias direto do OpenStreetMap e grava a cópia usada pelo mapa.
//   node ciclovias/ferramentas/atualizar.mjs                 baixa e grava
//   node ciclovias/ferramentas/atualizar.mjs exportado.json  usa um JSON salvo no overpass-turbo.eu
import { readFileSync, writeFileSync } from 'node:fs';
import { AREA, dentro, classificar, ponto } from './regras.mjs';
import { avisos } from './avisos.mjs';
import { passeios } from './passeios.mjs';
import { rede as montarRuas } from './ruas.mjs';
import { relevo } from './relevo.mjs';

const DESTINO = new URL('../dados/dados.js', import.meta.url);
const SERVIDOR = 'https://overpass-api.de/api/interpreter';
const xs = AREA.map((p) => p[0]), ys = AREA.map((p) => p[1]);
export const CONSULTA = `[out:json][timeout:180][bbox:${Math.min(...ys)},${Math.min(...xs)},${Math.max(...ys)},${Math.max(...xs)}];
(
  way[highway=cycleway];
  way[highway][~"^cycleway(:left|:right|:both)?$"~"^(track|lane|shared_lane|share_busway|opposite_track|opposite_lane|opposite_share_busway)$"];
  way[highway~"^(path|footway|pedestrian)$"][bicycle=designated];
  way[highway~"^(path|footway|pedestrian)$"][segregated];
  way[highway][cyclestreet=yes];
  way[highway][bicycle_road=yes];
);
out tags geom;
way[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road|busway)(_link)?$"][service!~"^(driveway|parking_aisle|drive-through)$"];
out tags geom;
node[highway~"traffic_signals"];
out;
node[crossing=traffic_signals];
out;
node[highway=crossing];
out;
nwr[amenity~"^(bicycle_parking|bicycle_rental)$"];
out tags center;
nwr[shop=bicycle];
out tags center;
nwr[amenity~"^(drinking_water|toilets|bicycle_repair_station|compressed_air)$"];
out tags center;
node[man_made=water_tap][drinking_water=yes];
out;
nwr[railway=station][station=subway];
out tags center;
wr[amenity=bus_station][name];
out tags center;
node[place~"^(neighbourhood|quarter)$"][name];
out;`;

const cinco = (n) => +n.toFixed(5);

export function converter(json) {
  const rede = [], vias = [], pontos = [], quadras = [], faixas = new Map();
  const visto = new Set();
  for (const e of json.elements) {
    const t = e.tags || {};
    if (e.type === 'way' && e.geometry) {
      const tipo = classificar(t), c = e.geometry.filter(Boolean).map((p) => [cinco(p.lon), cinco(p.lat)]);
      if (tipo && c.length > 1) rede.push({ t, g: e.geometry.filter(Boolean) });
      if (tipo && c.length > 1 && c.some(dentro)) vias.push({ type: 'Feature', properties: { t: tipo, n: t.name || '', s: t.surface || '', l: t.lit || '' }, geometry: { type: 'LineString', coordinates: c } });
      continue;
    }
    const lon = e.lon ?? e.center?.lon, lat = e.lat ?? e.center?.lat;
    if (lon == null || !dentro([lon, lat])) continue;
    // travessia de pedestres: [lon, lat, 1 se tem semáforo]; fica de fora a marcada como sem pintura
    if (t.highway === 'crossing' && !['unmarked', 'no'].includes(t.crossing) && t['crossing:markings'] !== 'no') { faixas.set(e.id, [cinco(lon), cinco(lat), +(t.crossing === 'traffic_signals' || t['crossing:signals'] === 'yes')]); continue; }
    const k = ponto(t);
    if (k && visto.has(e.type + e.id)) continue;
    if (k) visto.add(e.type + e.id);
    if (k) pontos.push({ type: 'Feature', properties: { k, n: t.name || '', v: t.capacity || '', ...(t.opening_hours && ['agua', 'banheiro', 'conserto', 'oficina'].includes(k) ? { h: t.opening_hours } : {}), ...(k === 'banheiro' && t.wheelchair === 'yes' ? { a: 1 } : {}), ...(k === 'conserto' && t.amenity === 'compressed_air' ? { ar: 1 } : {}) }, geometry: { type: 'Point', coordinates: [cinco(lon), cinco(lat)] } });
    else if (t.place && t.name) quadras.push([t.name, cinco(lon), cinco(lat)]);
  }
  // a rede inteira entra na conta, para a borda da área não parecer fim de ciclovia
  const av = avisos(json.elements, rede);
  return { data: (json.osm3s?.timestamp_osm_base || new Date().toISOString()).slice(0, 10), area: AREA, vias, pontos, quadras, faixas: [...faixas.values()], avisos: av, passeios: passeios(rede, av), ruas: montarRuas(json.elements, rede) };
}

export function gravar({ ruas, ...d }, destino = DESTINO) {
  let antes = null;
  try { antes = JSON.parse(readFileSync(destino, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch {}
  // Proteção: resposta vazia ou muito menor que a anterior não substitui a cópia boa.
  for (const k of ['vias', 'pontos', 'quadras', 'avisos']) {
    if (!d[k].length || (d[k].length < (antes?.[k]?.length ?? 0) * 0.5)) throw new Error(`"${k}" veio com ${d[k].length} itens (antes: ${antes?.[k]?.length ?? 0}). Cópia anterior mantida.`);
  }
  if (ruas.e.length < 100000) throw new Error('A rede de ruas veio pequena demais.');
  writeFileSync(destino, `/* © colaboradores do OpenStreetMap, licença ODbL: openstreetmap.org/copyright */\nwindow.DADOS=${JSON.stringify(d)};\n`);
  writeFileSync(new URL('ruas.json', destino), JSON.stringify(ruas));
  console.log(`Gravado: ${d.vias.length} vias, ${d.pontos.length} pontos, ${d.quadras.length} quadras, ${d.avisos.length} avisos, ${d.passeios.length} passeios (${d.data}).`);
}

const espera = (s) => new Promise((f) => setTimeout(f, s * 1000));

async function baixar() {
  const quem = process.env.GITHUB_REPOSITORY ? ` (+https://github.com/${process.env.GITHUB_REPOSITORY})` : '';
  for (let vez = 1; ; vez++) {
    let erro;
    try {
      const r = await fetch(SERVIDOR, { method: 'POST', headers: { 'User-Agent': 'mapa-ciclovias-plano-piloto/1.0' + quem, Accept: 'application/json' }, body: new URLSearchParams({ data: CONSULTA }), signal: AbortSignal.timeout(240000) });
      if (r.ok) { const j = await r.json(); if (!j.remark) return j; erro = j.remark; } else erro = `resposta ${r.status}`;
    } catch (e) { erro = e.message; }
    if (vez === 4) throw new Error(`O servidor do OpenStreetMap não atendeu (${erro}). Cópia anterior mantida.`);
    console.warn(`Tentativa ${vez}: ${erro}. Nova tentativa em ${vez * 60} s.`);
    await espera(vez * 60); // o servidor é público e às vezes está cheio
  }
}

if (process.argv[1]?.endsWith('atualizar.mjs')) {
  try {
    const d = converter(process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : await baixar());
    try { await relevo(d.ruas); } catch (e) { console.warn(`Sem relevo desta vez (${e.message}). O mapa não mostrará subidas.`); }
    gravar(d);
  } catch (e) { console.error(e.message); process.exit(1); }
}
