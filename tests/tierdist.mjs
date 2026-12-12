// "How players did" unit checks: tierPcts (sums to 100), worker/tierdist.js against a fake D1 + fake edge cache
// (first guess wins, own tier counted, 60 s cache, DIST_MIN, failures never throw), the backfill SQL, and src/tier-dist.js markup.
// Run: node tests/tierdist.mjs (also run by tests/day.mjs).
import { tierPcts, tierFor, DIST_MIN, TIER_ORDER, scoringVersionForDay } from '../src/core.js';
import { distFor, recordTier } from '../worker/tierdist.js';
import { backfillSql } from '../scripts/backfill-question-tiers.mjs';

const assert = (cond, msg) => { if (!cond) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('OK', msg); };
const sum = (o) => TIER_ORDER.reduce((a, k) => a + o[k], 0);

// ---- percentages
let p = tierPcts({ diamond: 38, platinum: 116, gold: 181, silver: 283, bronze: 154, bust: 512 });
assert(sum(p) === 100 && p.diamond === 3 && p.platinum === 9 && p.gold === 14 && p.silver === 22 && p.bronze === 12 && p.bust === 40, `1,284 players -> 3/9/14/22/12/40 (${TIER_ORDER.map((k) => p[k])})`);
p = tierPcts({ diamond: 1, platinum: 1, gold: 1, silver: 0, bronze: 0, bust: 0 }); assert(sum(p) === 100 && TIER_ORDER.every((k) => Number.isInteger(p[k])), 'thirds still sum to 100');
for (let t = 0; t < 200; t++) { const c = Object.fromEntries(TIER_ORDER.map((k) => [k, Math.floor(Math.random() * 50)])); if (sum(c) && sum(tierPcts(c)) !== 100) { assert(false, 'random counts sum to 100 ' + JSON.stringify(c)); break; } }
assert(sum(tierPcts({})) === 0 && sum(tierPcts({ diamond: 0 })) === 0, 'no players -> all zeros, no NaN');
assert(DIST_MIN === 20, 'DIST_MIN is 20');
assert(scoringVersionForDay(26) === 2 && scoringVersionForDay(27) === 3 && scoringVersionForDay(33) === 4, 'v2 until #26, v3 from #27, ranges from #33');
assert(tierFor(300, 800) === 'silver' && tierFor(800, 800) === 'diamond' && tierFor(1000, 800) === 'bust', 'tierFor is version independent (same tiers v2 and v3)');

// ---- fake D1 + fake caches.default
const makeDb = (fail = false) => { const rows = new Map(); return { rows, prepare(sql) { return { bind(...a) { return {
  async run() { if (fail) throw new Error('d1 down'); const k = a.slice(0, 3).join('|'); if (rows.has(k)) return { meta: { changes: 0 } }; rows.set(k, { day: a[0], q: a[1], tier: a[3] }); return { meta: { changes: 1 } }; },
  async all() { if (fail) throw new Error('d1 down'); const c = {}; for (const r of rows.values()) if (r.day === a[0] && r.q === a[1]) c[r.tier] = (c[r.tier] || 0) + 1; return { results: Object.entries(c).map(([tier, n]) => ({ tier, n })) }; },
}; } }; } }; };
const store = new Map(); let waits = [];
globalThis.caches = { default: { async match(req) { const r = store.get(req.url); return r ? new Response(r) : undefined; }, async put(req, res) { store.set(req.url, await res.text()); } } };
const ctx = { waitUntil: (pr) => waits.push(pr) };
const flush = async () => { await Promise.all(waits); waits = []; };

let env = { DB: makeDb() };
for (let i = 0; i < DIST_MIN - 1; i++) await recordTier(env, { day: 27, q: 4, playerId: 'seed-player-' + String(i).padStart(10, '0'), tier: 'silver' });
let d = await distFor(env, ctx, { day: 27, q: 4, playerId: 'me-player-0000000000', tier: 'diamond' }); await flush();
assert(d && d.n === DIST_MIN && sum(d.pct) === 100 && d.pct.silver === 95 && d.pct.diamond === 5, `19 others + me = ${DIST_MIN} players shows, my tier counted (${JSON.stringify(d)})`);
assert(await recordTier(env, { day: 27, q: 4, playerId: 'me-player-0000000000', tier: 'bust' }) === false && [...env.DB.rows.values()].filter((r) => r.tier === 'bust').length === 0, 'repeat guess by the same player is ignored (first wins)');
d = await distFor(env, ctx, { day: 27, q: 4, playerId: 'me-player-0000000000', tier: 'diamond' });
assert(d && d.n === DIST_MIN, 'a repeat does not count the player twice (cache or not)');
// cache: second player after the cache exists is added on top without a DB read
env.DB.rows.set('x', { day: 27, q: 4, tier: 'bust' });   // a row the 60 s cache has not seen
d = await distFor(env, ctx, { day: 27, q: 4, playerId: 'new-player-000000000', tier: 'gold' }); await flush();
assert(d.n === DIST_MIN + 1 && d.pct.gold >= 4 && d.pct.bust === 0, `cached counts reused for 60 s, new player added (n=${d.n})`);
store.clear();
d = await distFor(env, ctx, { day: 27, q: 4, playerId: 'new-player-000000000', tier: 'gold' });
assert(d.n === DIST_MIN + 2 && d.pct.bust > 0, 'after the cache expires the DB is read again');
// threshold
env = { DB: makeDb() }; store.clear();
for (let i = 0; i < 5; i++) await recordTier(env, { day: 27, q: 0, playerId: 'few-player-' + String(i).padStart(10, '0'), tier: 'gold' });
assert(await distFor(env, ctx, { day: 27, q: 0, playerId: 'few-player-0000000009', tier: 'gold' }) === null, 'under DIST_MIN players -> null (no block)');
// other question / day are separate
assert(await distFor(env, ctx, { day: 28, q: 0, playerId: null, tier: 'gold' }) === null, 'other day -> separate counts');
// failures
env = { DB: makeDb(true) }; store.clear();
assert(await distFor(env, ctx, { day: 27, q: 0, playerId: 'p-player-00000000000', tier: 'gold' }) === null, 'D1 failure -> null, no throw');
assert(await distFor({}, ctx, { day: 27, q: 0, playerId: 'p', tier: 'gold' }) === null, 'no DB binding -> null');
env = { DB: { prepare() { return { bind() { return { run: () => new Promise(() => {}), all: () => new Promise(() => {}) }; } }; } } };
const t0 = Date.now(); assert(await distFor(env, ctx, { day: 27, q: 0, playerId: 'p-player-00000000000', tier: 'gold' }) === null && Date.now() - t0 < 2500, 'a hung D1 never holds the answer back more than ~1.5 s');

// ---- backfill SQL (from scores.guesses via tierFor)
const answers = [5, 894, 12, 8, 800, 36];
const sql = backfillSql(27, answers, [{ player_id: 'pl-0000000000000001', guesses: '[5,900,6,8,300,40]', created_at: 1000 }, { player_id: "bad'id", guesses: '[1,2,3,4,5,6]', created_at: 1 }, { player_id: 'pl-0000000000000002', guesses: 'nope', created_at: 1 }]);
assert(sql.length === 6 && sql.every((s) => /^INSERT OR IGNORE INTO question_tiers/.test(s)), 'backfill: 6 inserts for 1 valid player (bad id and bad JSON skipped)');
assert(['diamond', 'bust', 'gold', 'diamond', 'silver', 'bust'].every((t, i) => sql[i].includes(`'${t}'`)), 'backfill tiers via tierFor: diamond, bust, gold, diamond, silver, bust');

// ---- client block (bundled with esbuild so the .css/.png imports resolve)
import { build } from 'esbuild';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const outFile = path.join(os.tmpdir(), `tier-dist-test-${process.pid}.mjs`);
await build({ entryPoints: [new URL('../src/tier-dist.js', import.meta.url).pathname], bundle: true, format: 'esm', outfile: outFile, loader: { '.css': 'empty', '.png': 'dataurl' }, logLevel: 'silent' });
const { distHtml: html } = await import(outFile); fs.unlinkSync(outFile);
const pct = { diamond: 3, platinum: 9, gold: 14, silver: 22, bronze: 12, bust: 40 };
const out = html({ n: 1284, pct }, 'silver');
assert((out.match(/class="td-c /g) || []).length === 6 && out.includes('1,284 players') && /td-silver mine/.test(out) && (out.match(/ mine/g) || []).length === 1, 'block: 6 columns, player count, own tier boxed once');
assert(html({ n: 1284, pct }, 'bust').includes('td-bust mine') && html({ n: 1284, pct }, 'diamond').includes('td-diamond mine'), 'block: Diamond and Bust boxed too');
assert(html(null, 'gold') === '' && html(undefined, 'gold') === '' && html({}, 'gold') === '' && html({ n: 5, pct }, 'gold') === '' && html({ n: 50, pct: { diamond: 1 } }, 'gold') === '' && html({ n: 50, pct: { ...pct, gold: NaN } }, 'gold') === '', 'block hidden for missing / old / partial / bad / under-threshold data');
