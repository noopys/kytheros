// Proves the "first correct answer wins" guarantee rests on the dash_winners PRIMARY KEY, not on request timing:
// runs worker/dash.js against an in-memory SQLite D1 shim that yields between every statement, so concurrent
// answers all pass the "already won?" pre-check and collide on the winner INSERT.  node tests/dash-race.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { handleDash } from '../worker/dash.js';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../migrations/0003_dash.sql', import.meta.url), 'utf8'));
db.exec(readFileSync(new URL('../migrations/0006_dash_invites.sql', import.meta.url), 'utf8'));
db.exec(readFileSync(new URL('../migrations/0007_dash_range.sql', import.meta.url), 'utf8'));
db.exec(readFileSync(new URL('../migrations/0008_dash_tokens.sql', import.meta.url), 'utf8'));
db.exec(readFileSync(new URL('../migrations/0009_dash_link_opens.sql', import.meta.url), 'utf8'));
const tick = () => new Promise(r => setTimeout(r, Math.random() * 5));
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  async first() { await tick(); return db.prepare(sql).get(...args) ?? null; },
  async all() { await tick(); return { results: db.prepare(sql).all(...args) }; },
  async run() { await tick(); const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
});
const env = { SOURCES_KEY: 'k'.repeat(32), DB: { prepare: (sql) => stmt(sql), async batch(list) { for (const s of list) await s.run(); return []; } } };
const ctx = { waitUntil() {} };
const TOKS = {}; const p10 = (p) => String(p || '').replace(/\D/g, '').slice(-10);
const viaTok = (path, body) => (path === '/api/dash/answer' && body && body.phone && TOKS[p10(body.phone)] && !body.raw) ? (({ phone, ...rest }) => ({ ...rest, token: TOKS[p10(phone)] }))(body) : body;
const keepTok = (path, body, j) => { if (j && j.token && body && body.phone) TOKS[p10(body.phone)] = j.token; };
const call = async (path, body0, admin) => {
  const body = viaTok(path, body0);
  const url = new URL('https://kytheros.app' + path);
  const req = new Request(url, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(admin ? { 'x-dash-key': env.SOURCES_KEY } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const r = await handleDash(req, env, ctx, url); const out = { status: r.status, j: await r.json() }; keepTok(path, body0, out.j); return out;
};
let fails = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) fails++; };
const N = 12, phones = Array.from({ length: N }, (_, i) => `20255501${String(10 + i)}`);
for (const p of phones) await call('/api/dash/enroll', { phone: p, name: 'R' + p.slice(-2), consent: true });
const seed = (await call('/api/dash/admin', null, true)).j.drafts[0];
await call('/api/dash/admin/use', { id: seed.id }, true);
await call('/api/dash/admin/release', {}, true);
for (let round = 0; round < 5; round++) {
  db.exec('DELETE FROM dash_attempts; DELETE FROM dash_winners;');
  const res = (await Promise.all(phones.map((p, i) => call('/api/dash/answer', { phone: p, answer: 389, deviceId: `racedevice-${round}-${i}-000000` })))).map(r => r.j.result);
  const won = res.filter(r => r === 'won').length, taken = res.filter(r => r === 'taken').length;
  ok(won === 1 && db.prepare('SELECT COUNT(*) n FROM dash_winners').get().n === 1, `round ${round + 1}: ${N} concurrent correct answers -> ${won} won, ${taken} taken (collided on INSERT), ${N - won - taken} late`);
}
process.exitCode = fails ? 1 : 0;
