// Server-side PostHog events (game_finished, game_started, question_answered, share_*, archive_unlocked).
// Runs the real Worker in-process against an in-memory SQLite (all migrations) with outbound fetch stubbed: nothing leaves the machine.
// Usage: node tests/server-events.mjs
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { puzzleNumber } from '../src/core.js';

const out = join(mkdtempSync(join(tmpdir(), 'srvev-')), 'worker.mjs');
await build({ entryPoints: [new URL('../worker/index.js', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'neutral', outfile: out, logLevel: 'error' });
const { default: worker } = await import(out);
const { default: DAYS } = await import('../worker/questions.json', { with: { type: 'json' } });
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };

// D1 shim over node:sqlite
const sqlite = new DatabaseSync(':memory:');
const mdir = new URL('../migrations/', import.meta.url).pathname;
for (const f of readdirSync(mdir).sort()) { try { sqlite.exec(readFileSync(mdir + f, 'utf8')); } catch (e) { console.log('migration', f, e.message); } }
const stmt = (sql) => { let args = []; const o = {
  bind(...a) { args = a; return o; },
  async run() { const r = sqlite.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
  async first() { return sqlite.prepare(sql).get(...args) || null; },
  async all() { return { results: sqlite.prepare(sql).all(...args) }; },
}; return o; };
const DB = { prepare: stmt };

let sent = []; let failPosthog = false;
globalThis.fetch = async (input, init = {}) => {
  sent.push({ url: String(input), body: init.body ? JSON.parse(init.body) : null });
  if (failPosthog) throw new Error('posthog down');
  return new Response('{"status":1}', { status: 200 });
};
const pending = [];
const ctx = { waitUntil(p) { pending.push(p); } };
const settle = async () => { await Promise.all(pending.splice(0)); };
const KEY = 'phc_testkey1234567890';
const env = { DB, ASSETS: { fetch: () => new Response('asset') }, POSTHOG_KEY: KEY };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const uidOf = (n) => `bbbbbbbb-0000-4000-8000-${String(n).padStart(12, '0')}`;
const call = (method, path, { uid, body, ip = '203.0.113.9', ua = UA, host = 'kytheros.app', e = env } = {}) =>
  worker.fetch(new Request(`https://${host}${path}`, { method, redirect: 'manual', body: body ? JSON.stringify(body) : undefined,
    headers: { 'content-type': 'application/json', 'user-agent': ua, ...(ip ? { 'cf-connecting-ip': ip } : {}), ...(uid ? { cookie: `uid=${uid}` } : {}) } }), e, ctx);
const evs = (name) => sent.filter((s) => s.body && s.body.event === name).map((s) => s.body);

const T = puzzleNumber(new Date());
const qs = DAYS[(T - 1) % DAYS.length];
const answers = qs.map((q) => q.a);
const A = uidOf(1), PA = 'srvtest-player-aaaaaaaaaaaa';

console.log('== daily finish ==');
sent = [];
let r = await call('POST', '/api/score', { uid: A, body: { day: T, playerId: PA, guesses: [1, 1, 1, 1, 1, 1], source: 'tiktok' } });
await settle();
check(r.status === 200, 'score saved (200)');
let fin = evs('game_finished');
check(fin.length === 1, 'one game_finished sent');
const f = fin[0] || {};
check(f.distinct_id === A && f.api_key === KEY, 'distinct_id = the uid cookie (same id the browser uses)');
check(f.properties?.game === 'kytheros' && f.properties?.day === T && f.properties?.mode === 'daily', 'game, day, mode=daily');
const row = sqlite.prepare('SELECT score FROM scores WHERE player_id = ?').get(PA);
check(f.properties?.score === row.score, `score matches the D1 row (${row.score})`);
check(typeof f.properties?.overs === 'number' && typeof f.properties?.exact === 'number', 'overs + exact like the old browser event');
check(f.properties?.$ip === '203.0.113.9' && f.properties?.$lib === 'kytheros-worker', 'client IP + $lib');
check(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(f.uuid || ''), 'deterministic uuid present');
check(sent[0].url === 'https://us.i.posthog.com/i/v0/e/', 'sent to the PostHog capture endpoint');

console.log('== replay / retry of the same score: no second finish ==');
sent = [];
r = await call('POST', '/api/score', { uid: A, body: { day: T, playerId: PA, guesses: [1, 1, 1, 1, 1, 1] } }); await settle();
check(r.status === 200 && evs('game_finished').length === 0, 'INSERT OR IGNORE hit: nothing sent');

console.log('== same row, same uuid (idempotent even if it were re-sent) ==');
sent = [];
sqlite.exec(`DELETE FROM scores WHERE player_id='${PA}'`);
await call('POST', '/api/score', { uid: A, body: { day: T, playerId: PA, guesses: [1, 1, 1, 1, 1, 1] } }); await settle();
check(evs('game_finished')[0]?.uuid === f.uuid, 'same day+player gives the same uuid');

console.log('== never slows or breaks saving ==');
sent = []; failPosthog = true;
r = await call('POST', '/api/score', { uid: uidOf(2), body: { day: T, playerId: 'srvtest-player-bbbbbbbbbbbb', guesses: answers } });
await settle().catch(() => {});
check(r.status === 200 && (await r.json()).total >= 1, 'PostHog failing: score still saved and 200');
check(sqlite.prepare("SELECT COUNT(*) n FROM scores WHERE player_id='srvtest-player-bbbbbbbbbbbb'").get().n === 1, 'row exists');
check(evs('game_finished')[0]?.properties.exact === 6, 'exact answers counted (6)');
failPosthog = false;
sent = []; // no ctx at all
r = await worker.fetch(new Request('https://kytheros.app/api/score', { method: 'POST', body: JSON.stringify({ day: T, playerId: 'srvtest-player-cccccccccccc', guesses: [1, 1, 1, 1, 1, 1] }), headers: { 'content-type': 'application/json', 'user-agent': UA, 'cf-connecting-ip': '203.0.113.9', cookie: `uid=${uidOf(3)}` } }), env, {});
check(r.status === 200, 'no waitUntil available: still 200');

console.log('== gating: nothing from local / non-live / no key ==');
for (const [label, opts] of [['no key', { e: { ...env, POSTHOG_KEY: '' } }], ['loopback ip', { ip: '127.0.0.1' }], ['no ip', { ip: null }], ['workers.dev host', { host: 'kytheros.madeofgame.workers.dev' }]]) {
  sent = [];
  await call('POST', '/api/score', { uid: uidOf(9), body: { day: T, playerId: 'srvtest-gate-' + label.replace(/\W/g, '') + '0000', guesses: [2, 2, 2, 2, 2, 2] }, ...opts }); await settle();
  check(sent.length === 0, `${label}: no event`);
}

console.log('== guesses: game_started once, question_answered per question ==');
sent = [];
for (let i = 0; i < 6; i++) await call('POST', '/api/guess', { uid: uidOf(4), body: { day: T, i, guess: answers[i] + (i === 1 ? 1 : 0) } });
await settle();
check(evs('game_started').length === 1 && evs('game_started')[0].properties.mode === 'daily', 'game_started once');
const qa = evs('question_answered');
check(qa.length === 6 && qa.map((e) => e.properties.question).join() === '1,2,3,4,5,6', 'question_answered 1..6');
check(qa[0].properties.exact === true && qa[1].properties.over === true && qa[0].properties.over === false, 'exact / over flags');
check(qa.every((e) => e.distinct_id === uidOf(4) && typeof e.properties.points === 'number'), 'uid + points');
sent = [];
r = await call('POST', '/api/fast-forward/guess', { uid: uidOf(4), body: { day: T, i: 0, guess: 5 } }); await settle();
check(sent.length === 0, 'fast-forward/preview guesses send nothing');

console.log('== share: created, clicked, link opened ==');
sent = [];
r = await call('POST', '/api/share', { uid: A, body: { day: T, playerId: PA, score: 123 } }); await settle();
const code = ((await r.json()).url || '').split('/s/')[1];
check(!!code && evs('share_created').length === 1 && evs('share_created')[0].properties.share_code === code, 'share_created for a new link');
sent = [];
await call('POST', '/api/share', { uid: A, body: { day: T, playerId: PA, score: 123 } }); await settle();
check(evs('share_created').length === 0, 'asking again for the same link is not a new share');
sent = [];
r = await call('POST', '/api/share/press', { uid: A, body: { day: T, code, outcome: 'copied', mode: 'daily', score: 321 } }); await settle();
const sc = evs('share_clicked')[0];
check(r.status === 204 && sc && sc.distinct_id === A && sc.properties.outcome === 'copied' && sc.properties.score === 321 && sc.properties.mode === 'daily', 'share_clicked with outcome, score, mode');
sent = [];
await call('POST', '/api/share/press', { uid: A, body: { day: T, outcome: 'nope' } }); await settle();
check(sent.length === 0, 'invalid press sends nothing');
sent = [];
const B = uidOf(5);
r = await call('GET', `/s/${code}`, { uid: B }); await settle();
const lo = evs('share_link_opened')[0];
check(r.status === 302 && lo && lo.distinct_id === B && lo.properties.share_code === code, 'share_link_opened for a real visitor');
sent = [];
await call('GET', `/s/${code}`, { uid: uidOf(6), ua: 'WhatsApp/2.23 A' }); await settle();
check(evs('share_link_opened').length === 0, 'link-preview bots are not a share_link_opened');
sent = [];
await call('GET', '/s/ZZZZZZ', { uid: B }); await settle();
check(evs('share_link_opened').length === 0, 'unknown code sends nothing');

console.log('== archive unlock + archive play ==');
sent = [];
// B opened A's link (above), so B finishing a daily game unlocks A (the sharer). A's share has to come from A's uid + a different visitor hash.
sqlite.prepare("UPDATE shares SET creator_hash = 'other' WHERE code = ?").run(code);
r = await call('POST', '/api/score', { uid: B, ip: '198.51.100.20', ua: UA + ' Other', body: { day: T, playerId: 'srvtest-player-dddddddddddd', guesses: [1, 1, 1, 1, 1, 1], clickShareCode: code } }); await settle();
const un = evs('archive_unlocked');
check(un.length === 1 && un[0].distinct_id === A && un[0].properties.by_code === code, 'archive_unlocked goes to the SHARER');
check(un[0] && un[0].properties.$ip === undefined && un[0].properties.$geoip_disable === true, "no finisher IP / geo on the sharer's event");
sent = [];
r = await call('GET', '/api/archive/status', { uid: A }); const st = await r.json();
check(st.unlocked === true, 'archive really unlocked for the sharer');
const past = T - 1;
await call('POST', '/api/archive/guess', { uid: A, body: { day: past, i: 0, guess: 5 } }); await settle();
check(evs('question_answered')[0]?.properties.mode === 'archive' && evs('game_started').length === 1, 'archive guess: mode archive');
sent = [];
r = await call('POST', '/api/archive/score', { uid: A, body: { day: past, playerId: PA, guesses: [1, 1, 1, 1, 1, 1] } }); await settle();
const af = evs('game_finished')[0];
check(r.status === 200 && af && af.properties.mode === 'archive' && af.properties.day === past && af.distinct_id === A, 'archive play: game_finished mode archive');
sent = [];
await call('POST', '/api/archive/score', { uid: A, body: { day: past, playerId: PA, guesses: [1, 1, 1, 1, 1, 1] } }); await settle();
check(evs('game_finished').length === 0, 'archive replay: nothing sent');

console.log('== visit_server still works ==');
sent = []; await call('GET', '/api/whoami', { uid: A }); await settle();
check(evs('visit_server').length === 1, 'visit_server unchanged');

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
