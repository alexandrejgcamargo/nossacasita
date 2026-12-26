// Altitude de cada esquina da rede, em metros, lida dos Terrain Tiles (Mapzen, dados SRTM)
// hospedados no programa de dados abertos da AWS. Se o servidor falhar, a rede segue sem relevo.
import { inflateSync } from 'node:zlib';

const Z = 13, ENDERECO = (x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`;

/** Lê um PNG RGB ou RGBA de 8 bits, sem entrelaçamento. Devolve os pixels em RGB. */
export function png(b) {
  let p = 8, w, h, canais; const partes = [];
  while (p < b.length) {
    const n = b.readUInt32BE(p), tipo = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n);
    if (tipo === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); canais = { 2: 3, 6: 4 }[d[9]]; if (d[8] !== 8 || !canais || d[12]) throw new Error('PNG em formato inesperado'); }
    if (tipo === 'IDAT') partes.push(d);
    p += n + 12;
  }
  const r = inflateSync(Buffer.concat(partes)), linha = w * canais, o = Buffer.alloc(w * h * canais);
  for (let y = 0; y < h; y++) {
    const f = r[y * (linha + 1)], e = y * (linha + 1) + 1, s = y * linha;
    for (let i = 0; i < linha; i++) {
      const a = i >= canais ? o[s + i - canais] : 0, c = y ? o[s + i - linha] : 0, d = y && i >= canais ? o[s + i - linha - canais] : 0;
      const pa = Math.abs(c - d), pb = Math.abs(a - d), pc = Math.abs(a + c - 2 * d);
      o[s + i] = (r[e + i] + [0, a, c, (a + c) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? c : d][f]) & 255;
    }
  }
  return { w, h, canais, o };
}

/** Acrescenta `h` à rede: altitude de cada esquina, como diferença da anterior. */
export async function relevo(ruas) {
  const blocos = new Map();
  const bloco = async (x, y) => {
    const k = x + '/' + y;
    if (!blocos.has(k)) blocos.set(k, fetch(ENDERECO(x, y), { signal: AbortSignal.timeout(30000) }).then(async (r) => { if (!r.ok) throw new Error('relevo: resposta ' + r.status); return png(Buffer.from(await r.arrayBuffer())); }));
    return blocos.get(k);
  };
  const N = []; let lon = 0, lat = 0;
  for (let i = 0; i < ruas.n.length; i += 2) N.push([(lon += ruas.n[i]) / 1e5, (lat += ruas.n[i + 1]) / 1e5]);
  const lugar = ([x, y]) => { const n = 2 ** Z, s = Math.sin((y * Math.PI) / 180); return [((x + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
  // baixa primeiro os blocos necessários, poucos por vez
  const precisa = [...new Set(N.flatMap((p) => { const [x, y] = lugar(p).map((v) => v * 256 - 0.5); return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => Math.floor((x + a) / 256) + '/' + Math.floor((y + b) / 256)); }))];
  for (let i = 0; i < precisa.length; i += 8) await Promise.all(precisa.slice(i, i + 8).map((k) => bloco(...k.split('/').map(Number))));
  const ponto = async (px, py) => { const t = await bloco(Math.floor(px / 256), Math.floor(py / 256)), i = ((py & 255) * t.w + (px & 255)) * t.canais; return t.o[i] * 256 + t.o[i + 1] + t.o[i + 2] / 256 - 32768; };
  const h = []; let antes = 0;
  for (const p of N) {
    const [x, y] = lugar(p).map((v) => v * 256 - 0.5), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const [a, b, c, d] = await Promise.all([ponto(x0, y0), ponto(x0 + 1, y0), ponto(x0, y0 + 1), ponto(x0 + 1, y0 + 1)]);
    const v = Math.round(a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy);
    h.push(v - antes); antes = v;
  }
  if (antes < 800 || antes > 1400) throw new Error('relevo: altitude fora do esperado para Brasília');
  ruas.h = h;
  return precisa.length;
}
