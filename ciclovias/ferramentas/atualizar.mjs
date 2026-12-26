// Temporário: baixa só estações e terminais.
import { writeFileSync } from 'node:fs';
const Q = `[out:json][timeout:90][bbox:-15.9344,-48.0297,-15.6433,-47.7477];
nwr[railway=station];out tags center;
nwr[public_transport=station];out tags center;
nwr[amenity=bus_station];out tags center;
nwr[railway=subway_entrance];out tags center;
nwr[amenity=drinking_water];out tags center;
nwr[amenity=toilets];out tags center;`;
for (let i = 0; i < 5; i++) {
  try {
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(Q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'mapa-ciclovias' } });
    if (!r.ok) throw Error(r.status);
    const t = await r.text(); JSON.parse(t); writeFileSync('bruto.json', t); console.log(t.length); process.exit(0);
  } catch (e) { console.log('falhou', e.message); await new Promise((f) => setTimeout(f, 45000)); }
}
process.exit(1);
