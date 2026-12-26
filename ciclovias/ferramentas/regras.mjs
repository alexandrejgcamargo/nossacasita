// Regras próprias, escritas a partir do significado das etiquetas do OpenStreetMap
// (wiki.openstreetmap.org/wiki/Pt:Key:cycleway). Edite aqui para mudar a classificação.

// Contorno aproximado: Asa Norte, Asa Sul (com área central e Parque da Cidade) e Sudoeste.
export const AREA = [[-47.892,-15.7335],[-47.880,-15.735],[-47.868,-15.752],[-47.860,-15.765],[-47.862,-15.785],[-47.855,-15.799],[-47.868,-15.811],[-47.885,-15.823],[-47.905,-15.834],[-47.921,-15.8425],[-47.931,-15.8425],[-47.935,-15.833],[-47.930,-15.822],[-47.937,-15.812],[-47.9365,-15.802],[-47.934,-15.793],[-47.929,-15.785],[-47.920,-15.781],[-47.912,-15.782],[-47.902,-15.778],[-47.903,-15.755],[-47.904,-15.740],[-47.900,-15.734],[-47.892,-15.7335]];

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
  return null;
}
