// Regras próprias, escritas a partir do significado das etiquetas do OpenStreetMap
// (wiki.openstreetmap.org/wiki/Pt:Key:cycleway). Edite aqui para mudar a classificação.

// Contorno: Asa Norte, Asa Sul (com área central e Parque da Cidade) e Sudoeste, mais 10 km em todas as direções.
export const AREA = [[-48.0277,-15.8438],[-48.0297,-15.7976],[-48.0241,-15.7695],[-48.0139,-15.7462],[-47.9948,-15.7218],[-47.9943,-15.7172],[-47.9784,-15.685],[-47.9646,-15.6687],[-47.9473,-15.656],[-47.9274,-15.6476],[-47.898,-15.6433],[-47.8681,-15.6453],[-47.8429,-15.6521],[-47.8206,-15.6653],[-47.8029,-15.684],[-47.7798,-15.7187],[-47.7689,-15.7452],[-47.7673,-15.7701],[-47.7635,-15.7811],[-47.7618,-15.8038],[-47.766,-15.8262],[-47.7758,-15.8468],[-47.8036,-15.8765],[-47.8389,-15.9016],[-47.8761,-15.9218],[-47.8978,-15.9301],[-47.921,-15.9329],[-47.9529,-15.9304],[-47.9736,-15.923],[-47.9919,-15.9111],[-48.0068,-15.8953],[-48.0214,-15.8671],[-48.0277,-15.8438]];

export function dentro([x, y]) {
  let r = false;
  for (let i = 1; i < AREA.length; i++) {
    const [a, b] = AREA[i - 1], [c, d] = AREA[i];
    if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) r = !r;
  }
  return r;
}

const FECHADO = ['no', 'private'];

/** Devolve ciclovia, compartilhada, ciclofaixa, ciclorrota ou null (não entra no mapa). */
export function classificar(t) {
  if (!t.highway || ['construction', 'proposed'].includes(t.highway)) return null;
  if (FECHADO.includes(t.bicycle) || (FECHADO.includes(t.access) && t.bicycle !== 'designated')) return null;

  // Caminho próprio, fora da pista dos carros
  if (['cycleway', 'path', 'footway', 'pedestrian'].includes(t.highway)) {
    const feitoParaBicicleta = t.highway === 'cycleway' || t.bicycle === 'designated' || t.segregated === 'yes' || t.cycleway === 'track';
    if (!feitoParaBicicleta && !(t.bicycle === 'yes' && t.segregated === 'no')) return null;
    if (t.segregated === 'yes') return 'ciclovia';
    const divideComPedestre = t.segregated === 'no' || t.foot === 'designated' || t.highway !== 'cycleway';
    return divideComPedestre ? 'compartilhada' : 'ciclovia';
  }

  // Estrutura descrita na própria rua
  const lados = ['cycleway', 'cycleway:left', 'cycleway:right', 'cycleway:both'].map((k) => t[k]);
  const tem = (...v) => lados.some((x) => v.includes(x));
  if (tem('track', 'opposite_track')) return 'ciclovia';
  if (tem('lane', 'opposite_lane')) return 'ciclofaixa';
  if (tem('shared_lane', 'share_busway', 'opposite_share_busway') || t.cyclestreet === 'yes' || t.bicycle_road === 'yes') return 'ciclorrota';
  return null;
}

export function ponto(t) {
  if (t.shop === 'bicycle') return 'oficina';
  if (t.amenity === 'bicycle_parking') return 'bicicletario';
  if (t.amenity === 'bicycle_rental') return 'estacao';
  // pontos de apoio: ficam de fora os de uso restrito
  const restrito = ['private', 'customers', 'no'].includes(t.access);
  if (t.amenity === 'drinking_water' || (t.man_made === 'water_tap' && t.drinking_water === 'yes')) return restrito ? null : 'agua';
  if (t.amenity === 'toilets') return restrito ? null : 'banheiro';
  if (t.amenity === 'bicycle_repair_station' || t.amenity === 'compressed_air') return restrito ? null : 'conserto';
  if (t.railway === 'station' && t.station === 'subway') return 'metro';
  if (t.amenity === 'bus_station' && t.name && /^(Terminal|Rodoviária|Estação)/.test(t.name)) return 'terminal';
  return null;
}
