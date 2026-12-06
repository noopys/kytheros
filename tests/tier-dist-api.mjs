// Local-only API check for "How players did" against `wrangler dev --local` (refuses any non-local BASE; never run against live).
// BASE=http://127.0.0.1:PORT node tests/tier-dist-api.mjs     (seeds fake players into the LOCAL D1 only; answers come from the local Worker)
import { puzzleNumber, tierFor, TIER_ORDER, DIST_MIN } from '../src/core.js';
const BASE = process.env.BASE || '';
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(BASE)) { console.error('FAIL BASE must be a local wrangler dev URL'); process.exit(2); }
const assert = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } else console.log('OK', m); };
const DAY = Number(process.env.DAY) || puzzleNumber(new Date());
const post = async (path, body) => { const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, j: await r.json().catch(() => null) }; };
const pid = (n) => `tdapi-test-player-${String(n).padStart(8, '0')}`;
const probe = await post('/api/guess', { day: DAY, i: 5, guess: 1, playerId: pid(0) });
const ans = probe.j.answer;
assert(probe.status === 200 && probe.j.dist === null, 'first player on a question: no breakdown yet (dist null), answer still returned');
for (let n = 1; n < DIST_MIN - 1; n++) { const r = await post('/api/guess', { day: DAY, i: 5, guess: n % 2 ? ans : 1, playerId: pid(n) }); if (r.j.dist) { assert(false, 'dist must stay null under ' + DIST_MIN); break; } }
const last = await post('/api/guess', { day: DAY, i: 5, guess: ans + 1, playerId: pid(DIST_MIN) });
const d = last.j.dist;
assert(d && d.n === DIST_MIN && TIER_ORDER.every((k) => Number.isInteger(d.pct[k])) && TIER_ORDER.reduce((a, k) => a + d.pct[k], 0) === 100, `player #${DIST_MIN} gets dist (n=${d?.n}) with whole percents summing to 100`);
assert(d.pct.bust > 0 && d.pct.diamond > 0 && last.j.tier === 'bust' && last.j.fact && last.j.src, 'own bust counted; fact + src still in the response');
const again = await post('/api/guess', { day: DAY, i: 5, guess: ans, playerId: pid(DIST_MIN) });
assert(again.j.dist && again.j.dist.n === DIST_MIN && again.j.tier === tierFor(ans, ans), 'same player guessing again is not counted twice');
const noId = await post('/api/guess', { day: DAY, i: 5, guess: 1 });
assert(noId.status === 200 && noId.j.dist && noId.j.dist.n === DIST_MIN, 'no playerId: still answers (shows others, records nothing)');
const badId = await post('/api/guess', { day: DAY, i: 5, guess: 1, playerId: "x'; DROP TABLE scores;--" });
assert(badId.status === 200 && badId.j.dist && badId.j.dist.n === DIST_MIN, 'malformed playerId is ignored, nothing recorded');
const other = await post('/api/guess', { day: DAY, i: 4, guess: 1, playerId: pid(1) });
assert(other.j.dist === null, 'another question has its own (empty) counts');
const bad = await post('/api/guess', { day: DAY + 5, i: 5, guess: 1, playerId: pid(1) });
assert(bad.status === 400, 'a closed day is rejected and records nothing');
