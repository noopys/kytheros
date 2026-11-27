// Unit tests for the results-screen area mapping (worker/area.js) and the area rank (via the Worker with an in-memory fake D1).
// No network. Usage: node tests/area-rank.mjs
import { build } from 'esbuild';
import { areaFor } from '../worker/area.js';

let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const eq = (cf, want, m) => { const got = areaFor(cf); check(got === want, `${m}: ${JSON.stringify(got)}${got === want ? '' : ' (want ' + JSON.stringify(want) + ')'}`); };

console.log('== area mapping ==');
eq({ country: 'US', region: 'California', regionCode: 'CA', city: 'Los Angeles', metroCode: '803', latitude: '34.05', longitude: '-118.24' }, 'Los Angeles', 'Los Angeles (DMA 803)');
eq({ country: 'US', region: 'California', city: 'Hawthorne', metroCode: '803', latitude: '33.92', longitude: '-118.35' }, 'Los Angeles', 'Hawthorne CA');
eq({ country: 'US', region: 'California', city: 'Oakland', metroCode: '807', latitude: '37.80', longitude: '-122.27' }, 'San Francisco', 'Oakland (DMA 807)');
eq({ country: 'US', region: 'California', city: 'Oakland', latitude: '37.80', longitude: '-122.27' }, 'San Francisco', 'Oakland with no metroCode (radius)');
eq({ country: 'US', region: 'Wyoming', regionCode: 'WY', city: 'Cheyenne', metroCode: '759', latitude: '41.14', longitude: '-104.82' }, 'Wyoming', 'Cheyenne WY');
eq({ country: 'US', region: 'Wyoming', city: 'Cheyenne', latitude: '41.14', longitude: '-104.82' }, 'Wyoming', 'Cheyenne WY with no metroCode (outside Denver radius)');
eq({ country: 'IN', region: 'National Capital Territory of Delhi', regionCode: 'DL', city: 'Delhi', latitude: '28.65', longitude: '77.23' }, 'Delhi', 'Delhi');
eq({ country: 'IN', region: 'Uttar Pradesh', city: 'Noida', latitude: '28.54', longitude: '77.39' }, 'Delhi', 'Noida -> Delhi area');
eq({ country: 'US', region: 'Montana', city: 'Lewistown', metroCode: '755', latitude: '47.06', longitude: '-109.43' }, 'Montana', 'small town in Montana');
eq({ country: 'US', region: 'Iowa', city: 'Ames', metroCode: '679', latitude: '42.03', longitude: '-93.62' }, 'Iowa', 'Ames IA');
eq({ country: 'US', region: 'Illinois', city: 'Champaign', metroCode: '648', latitude: '40.11', longitude: '-88.24' }, 'Illinois', 'Champaign IL (non-metro DMA in a metro state)');
eq({ country: 'US', region: 'New Jersey', city: 'Hoboken', metroCode: '501' }, 'New York', 'Hoboken NJ -> New York');
eq({ country: 'US', region: 'Colorado', city: 'Lakewood', metroCode: '751' }, 'Denver', 'Lakewood CO');
eq({ country: 'US' }, 'the US', 'US with nothing else');
eq({ country: 'US', region: 'New York', city: 'Buffalo', metroCode: '514' }, 'New York State', 'Buffalo NY -> New York State (not the NYC label)');
eq({ country: 'US', region: 'Washington', city: 'Spokane', metroCode: '881' }, 'Washington', 'Spokane WA -> Washington (distinct from Washington DC)');
eq({ country: 'CA', region: 'Ontario', city: 'Mississauga', latitude: '43.59', longitude: '-79.64' }, 'Toronto', 'Mississauga');
eq({ country: 'CA', region: 'Manitoba', city: 'Winnipeg', latitude: '49.90', longitude: '-97.14' }, 'Manitoba', 'Winnipeg -> province');
eq({ country: 'GB', region: 'England', city: 'Stockport', latitude: '53.41', longitude: '-2.16' }, 'Manchester', 'Stockport');
eq({ country: 'GB', region: 'England', city: 'Blackburn', latitude: '53.75', longitude: '-2.48' }, 'the UK', 'Blackburn -> the UK');
eq({ country: 'PL', city: 'Bydgoszcz', latitude: '53.12', longitude: '18.0' }, 'Poland', 'Poland');
eq({ country: 'XX' }, null, 'unknown country XX');
eq({ country: 'T1' }, null, 'Tor');
eq({}, null, 'empty cf');
eq(undefined, null, 'no cf at all');
eq(null, null, 'null cf');
for (const cc of ['US','CA','GB','PL','IN','PT','ZA','NL','LV','IT','BE','AR','DE','FR','BR','MX','AU','JP']) {
  const a = areaFor({ country: cc }); check(a && a.length <= 20, `${cc} -> ${a}`);
}
const longest = `#999 of 999 in ${'North Carolina'} today`; check(longest.length <= 40, 'longest state line fits: ' + longest);

console.log('== area rank (Worker + fake D1) ==');
// Minimal fake D1 that understands the handful of statements /api/score and /api/today use.
const rows = [];
const fakeDb = {
  prepare(sql) {
    const st = { args: [], bind(...a) { st.args = a; return st; },
      async run() {
        if (/^\s*INSERT OR IGNORE INTO scores/.test(sql)) {
          const [day, player_id, score, , , , , , , uid, area] = st.args;
          if (!rows.some(r => r.day === day && r.player_id === player_id)) rows.push({ day, player_id, score, uid, area });
        } else if (/^UPDATE scores SET area/.test(sql)) {
          const [day, pid, area] = st.args; const r = rows.find(r => r.day === day && r.player_id === pid && r.area == null); if (r) r.area = area;
        }
        return { meta: { changes: 1 } };
      },
      async first() {
        if (/SELECT score, area FROM scores WHERE day = \?1 AND player_id = \?2/.test(sql)) { const [d, p] = st.args; const r = rows.find(r => r.day === d && r.player_id === p); return r ? { score: r.score, area: r.area } : null; }
        if (/SUM\(CASE WHEN score > \?3/.test(sql)) { const [d, a, s] = st.args; const m = rows.filter(r => r.day === d && r.area === a); return { n: m.length, higher: m.filter(r => r.score > s).length }; }
        return null;
      },
      async all() {
        if (/GROUP BY score/.test(sql)) { const [d] = st.args; const m = new Map(); for (const r of rows.filter(r => r.day === d)) m.set(r.score, (m.get(r.score) || 0) + 1); return { results: [...m].sort((a, b) => a[0] - b[0]).map(([score, n]) => ({ score, n })) }; }
        return { results: [] };
      } };
    return st;
  },
};
const out = await build({ entryPoints: [new URL('../worker/index.js', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'neutral', write: false, loader: { '.json': 'json' } });
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const core = await import('../src/core.js');
const DAY = core.puzzleNumber(new Date());
const env = { DB: fakeDb, AREA_TEST_HOOK: '1', ASSETS: { fetch: () => new Response('') } };
const ctx = { waitUntil() {} };
const DAYS = (await import('../worker/questions.json', { with: { type: 'json' } })).default;
const answers = DAYS[(DAY - 1) % DAYS.length].map(q => q.a);
const LA = { country: 'US', region: 'California', metroCode: '803' }, WY = { country: 'US', region: 'Wyoming', metroCode: '759' };
async function post(pid, guesses, cf) {
  const r = await worker.fetch(new Request('http://127.0.0.1/api/score', { method: 'POST', headers: { 'content-type': 'application/json', 'x-test-cf': cf ? JSON.stringify(cf) : 'none' }, body: JSON.stringify({ day: DAY, playerId: pid, guesses }) }), env, ctx);
  return r.json();
}
const exact = answers, half = answers.map(a => Math.floor(a / 2)), zero = answers.map(() => 0);
const a = await post('arearank-test-aaaa1', half, LA);
check(a.area === 'Los Angeles' && a.areaPlace === 1 && a.areaTotal === 1, `first LA finisher #1 of 1 (${a.areaPlace}/${a.areaTotal} ${a.area})`);
const b = await post('arearank-test-bbbb2', exact, LA);
check(b.areaPlace === 1 && b.areaTotal === 2, `higher LA score is #1 of 2 (${b.areaPlace}/${b.areaTotal})`);
const c = await post('arearank-test-cccc3', zero, WY);
check(c.area === 'Wyoming' && c.areaPlace === 1 && c.areaTotal === 1 && c.place === 3 && c.total === 3, `Wyoming separate, global #3 of 3 (${c.area} ${c.areaPlace}/${c.areaTotal}, ${c.place}/${c.total})`);
const d = await post('arearank-test-dddd4', half, LA);
check(d.areaPlace === 2 && d.areaTotal === 3, `tie with LA half -> #2 of 3 (ties don't count as higher) (${d.areaPlace}/${d.areaTotal})`);
const e = await post('arearank-test-eeee5', half, null);
check(e.area === null && e.areaPlace === null && e.place != null, 'no cf -> no area, global rank still there');
const again = await post('arearank-test-aaaa1', half, WY);
check(again.area === 'Los Angeles', 'resubmit keeps the stored area');
const today = async (pid, cf, score) => (await worker.fetch(new Request(`http://127.0.0.1/api/today?day=${DAY}&score=${score}${pid ? '&playerId=' + pid : ''}`, { headers: { 'x-test-cf': cf ? JSON.stringify(cf) : 'none' } }), env, ctx)).json();
const t1 = await today('arearank-test-aaaa1', null, a.score);
check(t1.area === 'Los Angeles' && t1.areaPlace === 2 && t1.areaTotal === 3 && t1.total === 5, `reload (/api/today with playerId) shows stored area #${t1.areaPlace} of ${t1.areaTotal}`);
const t2 = await today(null, LA, a.score);
check(!('area' in t2) && t2.place != null, '/api/today without playerId keeps the old shape');
rows.push({ day: DAY, player_id: 'arearank-test-old66', score: 10, area: null });
const t3 = await today('arearank-test-old66', WY, 10);
check(t3.area === 'Wyoming' && t3.areaTotal === 2, `pre-area row gets its own label on reload (${t3.area} ${t3.areaPlace}/${t3.areaTotal})`);
const t4 = await today('arearank-test-nobody', LA, 100);
check(t4.area === null, 'unknown player -> area null');
// Hook is inert without AREA_TEST_HOOK.
const envProd = { ...env, AREA_TEST_HOOK: undefined };
const p = await (await worker.fetch(new Request('http://127.0.0.1/api/score', { method: 'POST', headers: { 'content-type': 'application/json', 'x-test-cf': JSON.stringify(LA) }, body: JSON.stringify({ day: DAY, playerId: 'arearank-test-ffff6', guesses: half }) }), envProd, ctx)).json();
check(p.area === null, 'x-test-cf header ignored when the hook var is not set');

console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
