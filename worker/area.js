// Player "area" for the results-screen local rank ("#3 of 9 in Los Angeles today").
// Derived from Cloudflare's request.cf at /api/score time. Only the short label is stored (scores.area); never IPs or coordinates.
// Rules (deterministic, first match wins):
//   1. US: Nielsen DMA (cf.metroCode) of a big metro -> metro label. If metroCode is missing, a lat/long radius around the metro core.
//   2. Elsewhere: a few metros players have actually come from, by lat/long radius (Toronto, London, Delhi, ...).
//   3. US -> state name (cf.region); Canada -> province name.
//   4. Any other country -> country name ("the UK", "Poland").
//   5. Nothing usable -> null (the client hides the area line).

// label, US DMA codes, core lat/long, radius km (radius only used when metroCode is absent, or for non-US metros)
const US_METROS = [
  ['New York', [501], 40.7128, -74.006, 60],
  ['Los Angeles', [803], 34.0522, -118.2437, 70],
  ['San Francisco', [807], 37.6, -122.2, 70],
  ['Chicago', [602], 41.8781, -87.6298, 60],
  ['Dallas', [623], 32.8, -97.0, 60],
  ['Houston', [618], 29.7604, -95.3698, 60],
  ['Washington DC', [511], 38.9072, -77.0369, 50],
  ['Miami', [528], 25.9, -80.25, 60],
  ['Atlanta', [524], 33.749, -84.388, 60],
  ['Boston', [506], 42.3601, -71.0589, 50],
  ['Philadelphia', [504], 39.9526, -75.1652, 45],
  ['Phoenix', [753], 33.4484, -112.074, 60],
  ['Seattle', [819], 47.6062, -122.3321, 55],
  ['Denver', [751], 39.7392, -104.9903, 55],
  ['San Diego', [825], 32.7157, -117.1611, 45],
  ['Minneapolis', [613], 44.9778, -93.265, 50],
  ['Portland', [820], 45.5152, -122.6784, 45],
  ['Austin', [635], 30.2672, -97.7431, 45],
  ['Las Vegas', [839], 36.1699, -115.1398, 45],
  ['Salt Lake City', [770], 40.7608, -111.891, 50],
  ['Detroit', [505], 42.3314, -83.0458, 50],
];
const WORLD_METROS = [
  ['Toronto', 'CA', 43.6532, -79.3832, 55],
  ['Vancouver', 'CA', 49.2827, -123.1207, 45],
  ['Montreal', 'CA', 45.5019, -73.5674, 45],
  ['Calgary', 'CA', 51.0447, -114.0719, 40],
  ['Edmonton', 'CA', 53.5461, -113.4938, 40],
  ['London', 'GB', 51.5074, -0.1278, 50],
  ['Manchester', 'GB', 53.4808, -2.2426, 25],
  ['Delhi', 'IN', 28.6139, 77.209, 50],
  ['Mumbai', 'IN', 19.076, 72.8777, 45],
  ['Bengaluru', 'IN', 12.9716, 77.5946, 40],
  ['Sydney', 'AU', -33.8688, 151.2093, 60],
  ['Melbourne', 'AU', -37.8136, 144.9631, 60],
];
const DMA = new Map(US_METROS.flatMap(([label, dmas]) => dmas.map(d => [String(d), label])));
const COUNTRY_LABEL = { US: 'the US', GB: 'the UK', NL: 'the Netherlands', AE: 'the UAE', PH: 'the Philippines', CZ: 'Czechia',
  KR: 'South Korea', CD: 'DR Congo', DO: 'Dominican Rep.', BA: 'Bosnia', TT: 'Trinidad', HK: 'Hong Kong', TW: 'Taiwan', RU: 'Russia' };
const MAX_LABEL = 20;

const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : null; };
function km(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180, a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
const clean = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f<>]/g, '').trim() : '');
function countryName(cc) {
  if (COUNTRY_LABEL[cc]) return COUNTRY_LABEL[cc];
  try { const n = new Intl.DisplayNames(['en'], { type: 'region' }).of(cc); if (n && n !== cc && n.length <= MAX_LABEL) return n; } catch {}
  return null;
}

/** @param {object|undefined|null} cf request.cf  @returns {string|null} short area label */
export function areaFor(cf) {
  if (!cf || typeof cf !== 'object') return null;
  const cc = clean(cf.country).toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc) || cc === 'XX' || cc === 'T1') return null;
  const lat = num(cf.latitude), lon = num(cf.longitude);
  const near = (list) => {
    if (lat == null || lon == null) return null;
    let best = null, bd = Infinity;
    for (const m of list) { const d = km(lat, lon, m[2], m[3]); if (d <= m[4] && d < bd) { best = m[0]; bd = d; } }
    return best;
  };
  if (cc === 'US') {
    const metro = cf.metroCode != null && String(cf.metroCode).trim() !== '' ? DMA.get(String(cf.metroCode).trim()) : undefined;
    if (metro) return metro;
    if (cf.metroCode == null || String(cf.metroCode).trim() === '') { const m = near(US_METROS); if (m) return m; }
    const st = clean(cf.region);
    // 'New York' is the NYC metro label, so the rest of the state gets its own name (Buffalo -> 'New York State').
    if (st === 'New York') return 'New York State';
    if (st && st.length <= MAX_LABEL) return st;
    return countryName('US');
  }
  const m = near(WORLD_METROS.filter(x => x[1] === cc));
  if (m) return m;
  if (cc === 'CA') { const p = clean(cf.region); if (p && p.length <= MAX_LABEL) return p; }
  return countryName(cc);
}

/** Validate a stored label before echoing it (defensive; labels are produced by areaFor). */
export const isArea = (s) => typeof s === 'string' && s.length > 0 && s.length <= 32 && !/[<>\u0000-\u001f]/.test(s);
